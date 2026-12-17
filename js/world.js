window.FRG = window.FRG || {};

/**
 * FRG.World: draws the current map and keeps people out of walls. One map is loaded at a time
 * (the home town, the garage inside, the city...), which keeps memory low on Chromebooks.
 *
 *   init(canvas)          sets up drawing
 *   load(id)              builds the map's ground picture, object list and collision grid (FRG.Maps[id])
 *   refresh()             rebuilds the object list (something appeared or went away)
 *   map()                 the loaded map's definition
 *   moveWet(p, dx, dy, r), floats(x, y, r)   the same for a boat: only open water
 *   blocked(x, y)         true where nobody can stand (water, walls, buildings, trees, fences...)
 *   move(p, dx, dy, r)    moves p by (dx, dy) tiles, sliding along walls; r = body radius in tiles
 *   nearest(p)            the closest thing to use: { kind: "door" | "spot" | "npc" | "exit", ref, label, verb } or null
 *   setDynamic(fn)        moving things that also block (cars): fn(x, y) -> true where they are
 *   objects()             this map's buildings and decor: { name (sprite), dx, dy (corner), x, y, x1, y1 (what blocks) }
 *   setParked(fn)         parked things that block (the electric car, the shop truck)
 *   render(view)          one frame: ground, objects and people (back to front), then night and rain
 *
 * Map definition (see maps-*.js): { id, name, W, H, outdoor, bg, topPad, ground(x, y), edge?(x, y), paint?(c, P, dash),
 *   buildings: [{ id, name, sprite, x, y, w, d, desc, enter?, verb? }], decor(): [{ sprite, x, y, w, d, block, when? }],
 *   spots: [{ id, x, y, label, verb, r?, when? }], npcs: [{ id, name, x, y, look, when? }], exits: [{ x, y, to, at, label }], spawn }
 *
 * Speed: the ground is one cached picture and every object is a cached sprite, so a frame is mostly copying
 * pictures. The drawing size stays at 540 px tall (scaled up by the browser), which keeps Chromebooks smooth.
 */
FRG.World = (function () {
  const I = FRG.Iso;
  let cv, ctx, ground, objs = [], solid = null, VW = 960, VH = 540, M = null;
  const GROUND = {
    grass: ["#86b86f", "#7fb068"], road: ["#5b6068", "#5b6068"], gravel: ["#b9b4a8", "#b2ada0"], plank: ["#9a7350", "#8d6847"],
    mud: ["#a5523a", "#9b4c35"], water: ["#3f7fa6", "#3b79a0"], sand: ["#d8c79a", "#d1c091"], woods: ["#4d7a43", "#47723e"],
    concrete: ["#a9adb2", "#a3a7ac"], tile: ["#d9d4c8", "#cfc9bc"], floor: ["#8f7a62", "#88735b"], lawn: ["#7cb066", "#76a860"],
    sidewalk: ["#c4c0b6", "#bdb9ae"], brick: ["#b0705a", "#a86a54"], wall: ["#2b323b", "#2b323b"],
    pool: ["#5fb8d6", "#5ab3d1"], clay: ["#c98b5e", "#c28559"], dirt: ["#a3794f", "#9c734a"], rock: ["#9a958b", "#928d83"], hay: ["#c9b56e", "#c2ae67"]
  };
  // winter: the same ground under snow. Roads and paths are plowed; water stays open
  const SNOW = {
    grass: ["#eef2f6", "#e6ecf2"], lawn: ["#eef2f6", "#e8eef4"], sand: ["#e9edf1", "#e2e8ee"], mud: ["#e4e8ec", "#dde3e9"], dirt: ["#e6eaee", "#dfe5eb"],
    clay: ["#e8ecf0", "#e1e7ed"], hay: ["#ecf0f4", "#e5ebf1"], rock: ["#dfe4ea", "#d6dce3"], woods: ["#a8bab2", "#a1b4ac"],
    gravel: ["#d2d6db", "#cbd0d5"], sidewalk: ["#d6dade", "#cfd4d8"], road: ["#666b73", "#636870"]
  };
  let winter = false;   // the ground and the sprites on it were built for winter
  const snowedIn = () => !!(FRG.Events && FRG.Game && FRG.Game.state && FRG.Game.state.story && FRG.Events.snowedIn());
  const isWinter = () => !!(M && M.outdoor && FRG.Game && FRG.Game.state && (FRG.Game.state.season === "Winter" || snowedIn()));
  // the season the outdoor picture was built for: leafy trees change colour, flowers in spring, leaves on the ground in fall
  let builtSeason = "";
  const seasonNow = () => (M && M.outdoor && FRG.Game && FRG.Game.state ? (FRG.Game.state.season || "") + (snowedIn() ? "+snow" : "") : "");
  const SEASONAL = {
    Spring: { mapleRed: "mapleSpring", mapleOrange: "blossom", birch: "birchGreen", appleTree: "appleBlossom" },
    Summer: { mapleRed: "mapleGreen", mapleOrange: "mapleGreen2", birch: "birchGreen", appleTree: "appleGreen" }
  };
  const seasonal = (sp) => { const t = SEASONAL[builtSeason]; return (t && t[sp]) || sp; };
  const BLOCKS = new Set(["water", "woods", "wall", "pool"]);
  const Q = 4;   // collision cells per tile
  let dynamic = null;   // moving things that block too (cars): fn(x, y) -> true
  let parked = null;
  let extraSpots = null;   // spots that come and go with the game (a bike you left somewhere): fn(mapId) -> [spot]    // things the story parks (your electric car, the shop truck): fn(x, y) -> true

  function tile(c, x, y, col) {
    const [sx, sy] = I.toScreen(x, y);
    c.fillStyle = col; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.lineTo(sx, sy + 2 * I.TH); c.lineTo(sx - I.TW, sy + I.TH); c.closePath(); c.fill();
    return [sx, sy];
  }
  const dash = (c, x0, y0, x1, y1, col) => {
    const [a, b] = I.toScreen(x0, y0), [e, f] = I.toScreen(x1, y1);
    c.strokeStyle = col || "#e9e2d0"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke();
  };

  function buildGround() {
    const topPad = M.topPad || 64;
    // the picture is the map's bounding box; corners outside the diamond show the map's "outside" (woods, bay...)
    const W = (M.W + M.H) * I.TW, H = (M.W + M.H) * I.TH + topPad + 64;
    I.setOrigin(M.H * I.TW, topPad);
    ground = document.createElement("canvas"); ground.width = W; ground.height = H;
    const c = ground.getContext("2d");
    c.fillStyle = M.bg || GROUND.water[0]; c.fillRect(0, 0, W, H);
    const R = Math.max(M.W, M.H);
    for (let y = -R; y < M.H + R; y++) for (let x = -R; x < M.W + R; x++) {
      const inside = x >= 0 && y >= 0 && x < M.W && y < M.H;
      const [sx, sy] = I.toScreen(x, y);
      if (sx < -I.TW || sx > W + I.TW || sy < -I.TH * 2 || sy > H) continue;
      const g = inside ? M.ground(x, y) : (M.edge ? M.edge(x, y) : null);
      if (!g) continue;
      const pair = (winter && SNOW[g]) || GROUND[g] || GROUND.grass;
      tile(c, x, y, pair[(x * 7 + y * 13) % 3 === 0 ? 1 : 0]);
      if (g === "plank") { c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 1; for (let k = 0.25; k < 1; k += 0.25) { const [a, b] = I.toScreen(x, y + k), [e, f] = I.toScreen(x + 1, y + k); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); } }
      if (g === "water" && (x * 3 + y * 5) % 7 === 0) { c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - 10, sy + 16); c.lineTo(sx + 6, sy + 16); c.stroke(); }
      if (g === "mud" && (x + y * 3) % 5 === 0) { c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.ellipse(sx, sy + 16, 9, 3, 0, 0, 7); c.fill(); }
      if (g === "concrete" && (x * 11 + y * 5) % 13 === 0) { c.fillStyle = "rgba(40,40,40,.12)"; c.beginPath(); c.ellipse(sx + 4, sy + 17, 11, 4, 0, 0, 7); c.fill(); }
      if (winter && SNOW[g]) {
        // a few soft drifts and footprints of shadow in the snow
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        if (g !== "road" && h % 5 === 0) { c.fillStyle = "rgba(150,170,200,.14)"; c.beginPath(); c.ellipse(sx + (h >> 4) % 12 - 6, sy + 16, 13, 4, 0, 0, 7); c.fill(); }
        if (g === "road" && h % 4 === 0) { c.fillStyle = "rgba(235,240,246,.35)"; c.beginPath(); c.ellipse(sx + (h >> 3) % 14 - 7, sy + 15, 9, 3, 0, 0, 7); c.fill(); }
        continue;
      }
      if (g === "grass" || g === "lawn") {
        // tufts, a few flowers and clover patches, the same every time
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        c.strokeStyle = "rgba(40,80,30,.28)"; c.lineWidth = 1; c.beginPath();
        for (let k = 0; k < 3; k++) { const tx = sx - 14 + ((h >> (k * 5)) % 28), ty = sy + 8 + ((h >> (k * 4 + 2)) % 16); c.moveTo(tx, ty); c.lineTo(tx - 1, ty - 4); c.moveTo(tx + 2, ty); c.lineTo(tx + 3, ty - 3); }
        c.stroke();
        if (g === "grass" && h % 9 === 0) { c.fillStyle = h % 2 ? "rgba(244,239,228,.85)" : "rgba(233,200,74,.85)"; for (let k = 0; k < 3; k++) c.fillRect(sx - 8 + ((h >> (k * 3)) % 16), sy + 10 + ((h >> (k * 3 + 1)) % 10), 2, 2); }
        if (g === "grass" && h % 7 === 1) { c.fillStyle = "rgba(60,110,50,.18)"; c.beginPath(); c.ellipse(sx + ((h >> 3) % 10) - 5, sy + 16, 12, 5, 0, 0, 7); c.fill(); }
        // the season on the grass: blossoms and new flowers in spring, a few in summer, fallen leaves in the fall
        if (g === "grass" && builtSeason === "Spring" && h % 4 === 2) { const cols = ["rgba(240,170,200,.9)", "rgba(250,248,240,.9)", "rgba(240,210,80,.9)", "rgba(150,120,210,.85)"]; for (let k = 0; k < 4; k++) { c.fillStyle = cols[(h >> k) % 4]; c.fillRect(sx - 12 + ((h >> (k * 4)) % 24), sy + 8 + ((h >> (k * 3 + 2)) % 14), 2, 2); } }
        if (g === "grass" && builtSeason === "Summer" && h % 6 === 3) { c.fillStyle = h % 2 ? "rgba(250,248,240,.85)" : "rgba(240,210,80,.85)"; for (let k = 0; k < 2; k++) c.fillRect(sx - 10 + ((h >> (k * 4)) % 20), sy + 9 + ((h >> (k * 3)) % 12), 2, 2); }
        if ((g === "grass" || g === "lawn") && builtSeason === "Autumn" && h % 3 !== 0) { const cols = ["#c8553d", "#e0912f", "#e9c84a", "#a8452b"]; for (let k = 0; k < (h % 5) + 2; k++) { c.fillStyle = cols[(h >> (k + 1)) % 4]; const lx = sx - 14 + ((h >> (k * 3)) % 28), ly = sy + 7 + ((h >> (k * 2 + 1)) % 18); c.beginPath(); c.ellipse(lx, ly, 2.2, 1.2, (k % 3) * 0.9, 0, 7); c.fill(); } }
        if (g === "lawn" && x % 2 === 0) { c.fillStyle = "rgba(255,255,255,.05)"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.lineTo(sx, sy + 2 * I.TH); c.lineTo(sx - I.TW, sy + I.TH); c.closePath(); c.fill(); }
      }
      if (g === "sidewalk") { c.strokeStyle = "rgba(0,0,0,.1)"; c.lineWidth = 1; c.beginPath(); c.moveTo(sx - I.TW, sy + I.TH); c.lineTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.stroke(); }
      if (g === "pool") { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 8, sy + 14 + (x % 2) * 4); c.quadraticCurveTo(sx, sy + 10 + (x % 2) * 4, sx + 8, sy + 14 + (x % 2) * 4); c.stroke(); }
      if (g === "dirt" && (x * 3 + y * 7) % 4 === 0) { c.fillStyle = "rgba(60,40,20,.2)"; c.fillRect(sx - 8 + (x % 4) * 4, sy + 12 + (y % 3) * 3, 3, 2); c.fillRect(sx + 6, sy + 20 - (x % 3) * 2, 2, 2); }
      if (g === "rock") { c.fillStyle = "rgba(60,60,60,.22)"; c.beginPath(); c.ellipse(sx - 6 + (x % 3) * 5, sy + 14 + (y % 2) * 4, 7, 3, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(sx + 4, sy + 10, 5, 2); }
      if (g === "sand" && (x * 5 + y * 3) % 4 === 0) { c.fillStyle = "rgba(120,90,50,.18)"; c.fillRect(sx - 6 + (x % 3) * 4, sy + 14, 2, 2); c.fillRect(sx + 4, sy + 19 - (y % 3) * 2, 2, 2); }
      if (g === "road" && (x * 13 + y * 7) % 11 === 0) { c.fillStyle = "rgba(0,0,0,.08)"; c.beginPath(); c.ellipse(sx + (x % 3) * 4 - 4, sy + 16, 10, 3.5, 0, 0, 7); c.fill(); }
      if (g === "tile") { c.strokeStyle = "rgba(0,0,0,.08)"; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.lineTo(sx, sy + 2 * I.TH); c.stroke(); }
    }
    if (M.paint) M.paint(c, I.worldP, dash);
    if (winter) snowOver(c, W, H);
  }

  // green the map painted on top of the ground (lawns, fields, verges) goes white too
  function snowOver(c, W, H) {
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (g - Math.max(r, b) > 12) { const v = 228 + Math.max(-14, Math.min(10, (g - 170) * 0.2)); d[i] = v; d[i + 1] = v + 4; d[i + 2] = v + 9; }
    }
    c.putImageData(img, 0, 0);
  }
  // a dark mark painted into the ground picture (tyre marks): stays until the map is loaded again
  function mark(x, y, a) {
    if (!ground) return;
    const c = ground.getContext("2d"), [sx, sy] = I.toScreen(x, y);
    c.fillStyle = `rgba(25,25,28,${a || 0.12})`; c.beginPath(); c.ellipse(sx, sy + I.TH, 3.5, 2, 0, 0, 7); c.fill();
  }
  // half the size (tiles) of what really blocks, for things smaller than their tile (the rest you can walk past)
  const CORE = { pine: 0.25, mapleRed: 0.25, mapleOrange: 0.25, birch: 0.25, appleTree: 0.25, bush: 0.375, rock: 0.375, boulder: 0.375,
    stump: 0.25, lamp: 0.125, pole: 0.125, hydrant: 0.125, flag: 0.125, trailSign: 0.125, signBoard: 0.25, pump: 0.25, oilDrum: 0.25,
    tires: 0.375, crates: 0.375, traps: 0.375, evCharger: 0.25, charger: 0.25, busStop: 0.375, campfire: 0.25, hayBale: 0.375, liftPost: 0.125 };
  const FLAT = { dynoRollers: 1 };
  function buildObjects() {
    objs = [];
    // collisions are kept on a grid 4 times finer than the tiles, so thin walls and doorways work
    solid = new Uint8Array(M.W * Q * M.H * Q);
    const add = (sp, o) => {
      const s = winter ? FRG.Art.snowy(sp) : FRG.Art.get(seasonal(sp)); if (!s) { console.warn("no sprite", sp); return; }
      const w = o.w || s.w, d = o.d || s.d;
      // small things (a tree trunk, a lamp post) block only their middle, not the whole tile they stand on, and are
      // sorted by that middle too, so you can walk round in front of or behind them; (dx, dy) is where the picture goes
      const base = sp.replace("@y", ""), core = CORE[base];
      let x0 = o.x, y0 = o.y, x1 = o.x + w, y1 = o.y + d;
      if (core && w <= 1.01 && d <= 1.01) { const cx = o.x + w / 2, cy = o.y + d / 2; x0 = cx - core; x1 = cx + core; y0 = cy - core; y1 = cy + core; }
      // flat things on the floor (a rolling road) go under anything that stands on them; so does o.flat (a board on the back wall)
      if (FLAT[base] || o.flat) objs.push({ s, dx: o.x, dy: o.y, x: o.x, y: o.y, x1: o.x, y1: o.y, key: -1e6, name: sp });
      else objs.push({ s, dx: o.x, dy: o.y, x: x0, y: y0, x1, y1, key: o.x + w / 2 + o.y + d / 2, name: sp });
      // o.walls: thin boxes [x0, y0, x1, y1] (from the object's corner) that block instead of the whole box: an L of fence
      if (o.walls) o.walls.forEach(([a, b, e, f]) => {
        for (let Y = Math.floor((o.y + b) * Q); Y < Math.ceil((o.y + f) * Q); Y++) for (let X = Math.floor((o.x + a) * Q); X < Math.ceil((o.x + e) * Q); X++) if (X >= 0 && Y >= 0 && X < M.W * Q && Y < M.H * Q) solid[Y * M.W * Q + X] = 1;
      });
      else if (o.block !== false) {
        const bx0 = Math.max(0, Math.floor(x0 * Q + 0.01)), by0 = Math.max(0, Math.floor(y0 * Q + 0.01));
        const bx1 = Math.min(M.W * Q, Math.ceil(x1 * Q - 0.01)), by1 = Math.min(M.H * Q, Math.ceil(y1 * Q - 0.01));
        for (let Y = by0; Y < by1; Y++) for (let X = bx0; X < bx1; X++) solid[Y * M.W * Q + X] = 1;
      }
    };
    (M.buildings || []).forEach((b) => add(b.sprite, b));
    (M.decor ? M.decor() : []).forEach((o) => { if (!o.when || o.when()) add(o.sprite, o); });
    objs.sort((a, b) => a.key - b.key);
  }

  function load(id) {
    M = FRG.Maps[id];
    if (!M) throw new Error("No map " + id);
    (M.buildings || []).forEach((b) => { if (!b.door) b.door = [b.x + b.w / 2, b.y + b.d + 0.55]; });
    winter = isWinter(); builtSeason = seasonNow();
    buildGround(); buildObjects(); fit();
    fogs = deadEnds(M);
    return M;
  }
  /* fog over the roads that lead nowhere: a road that runs into the map's edge with no exit near it gets a bank of
     fog where it leaves, so the roads you can really take (exits) are the clear ones. Found once per map. */
  let fogs = [], fogImg = null;
  function deadEnds(M) {
    if (!M.outdoor || M.inside || M.transit || !M.ground) return [];
    const W = M.W, H = M.H, out = [], road = (x, y) => { try { return M.ground(x, y) === "road"; } catch (e) { return false; } };
    // each side: [length, the border tile i, the way out (dx, dy)]
    const sides = [[W, (i) => [i, 0], [0, -1]], [W, (i) => [i, H - 1], [0, 1]], [H, (i) => [0, i], [-1, 0]], [H, (i) => [W - 1, i], [1, 0]]];
    for (const [n, at, [dx, dy]] of sides) {
      let run = null;
      for (let i = 0; i <= n; i++) {
        if (i < n && road(...at(i))) { if (run) run[1] = i; else run = [i, i]; continue; }
        if (!run) continue;
        const [cx, cy] = at((run[0] + run[1]) / 2), len = run[1] - run[0] + 1;
        run = null;
        if (len > 6) continue;                                   // a road running along the edge, not off it
        const x = cx + 0.5 + dx * 0.6, y = cy + 0.5 + dy * 0.6;
        // an exit near it clears it, but only while you can take that exit (Route 2 is for the car: on foot it's fog)
        const ex = (M.exits || []).filter((e) => Math.hypot(e.x - x, e.y - y) < 5);
        if (ex.length && ex.every((e) => !e.when)) continue;
        out.push({ x, y, ph: (cx * 7 + cy * 3) % 6, ex, a: null });
      }
    }
    return out;
  }
  // one soft bank of fog, drawn once: overlapping puffs, flattened to lie along the ground
  function fogSprite() {
    if (fogImg) return fogImg;
    const w = 440, h = 250, c0 = document.createElement("canvas"); c0.width = w; c0.height = h;
    const c = c0.getContext("2d");
    const puffs = [[0, 0, 150, 0.6], [-95, 18, 105, 0.5], [95, 18, 105, 0.5], [-45, -30, 100, 0.45], [55, -28, 100, 0.45], [-150, 40, 70, 0.35], [150, 40, 70, 0.35], [0, 45, 110, 0.4]];
    for (const [px, py, r, a] of puffs) {
      c.save(); c.translate(w / 2 + px, h / 2 + py); c.scale(1, 0.62);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(236,240,244,${a})`); g.addColorStop(0.55, `rgba(232,237,242,${a * 0.6})`); g.addColorStop(1, "rgba(230,235,240,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
    }
    return (fogImg = c0);
  }
  // sorted in with everything else, so a building in front still hides it
  function fogItems(t) {
    if (!fogs.length) return [];
    const img = fogSprite(), out = [];
    for (const f of fogs) {
      // fades out while one of its exits is open to you (in the car at Route 2), and back in when it isn't
      const want = f.ex.some((e) => { try { return !e.when || e.when(); } catch (err) { return false; } }) ? 0 : 1;
      f.a = f.a == null ? want : f.a + Math.max(-0.04, Math.min(0.04, want - f.a));
      if (f.a < 0.02) continue;
      const [sx, sy] = I.toScreen(f.x, f.y), drift = Math.sin(t / 2400 + f.ph) * 8;
      out.push({ img, person: f.a < 1 ? { alpha: f.a } : null, X: Math.round(sx - img.width / 2 + drift), Y: Math.round(sy - img.height / 2 - 18), x: f.x - 0.05, y: f.y - 0.05, x1: f.x + 0.05, y1: f.y + 0.05, key: f.x + f.y });
    }
    return out;
  }
  function refresh() { if (M) buildObjects(); }

  function blocked(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    if (X < 0 || Y < 0 || X >= M.W || Y >= M.H) return true;
    if (solid[Math.floor(y * Q) * M.W * Q + Math.floor(x * Q)]) return true;
    if (dynamic && dynamic(x, y)) return true;
    if (parked && parked(x, y)) return true;
    return BLOCKS.has(M.ground(X, Y));
  }
  // a boat (FRG.Backwoods): only open water, and nothing solid on it (moored boats, the wharf)
  function dry(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    if (X < 0 || Y < 0 || X >= M.W || Y >= M.H) return true;
    if (solid[Math.floor(y * Q) * M.W * Q + Math.floor(x * Q)]) return true;
    return M.ground(X, Y) !== "water";
  }
  const floats = (x, y, R) => !dry(x - R, y - R) && !dry(x + R, y - R) && !dry(x - R, y + R) && !dry(x + R, y + R);
  function moveWet(p, dx, dy, r) {
    const R = r || 0.4;
    let moved = false;
    if (dx && floats(p.x + dx, p.y, R)) { p.x += dx; moved = true; }
    if (dy && floats(p.x, p.y + dy, R)) { p.y += dy; moved = true; }
    return moved;
  }
  // the corners, the edge midpoints and the centre: samples closer than one grid cell (1/4 tile), so a thin wall
  // (like the office partition) can't slip between them
  const fits = (x, y, R) => !blocked(x - R, y - R) && !blocked(x + R, y - R) && !blocked(x - R, y + R) && !blocked(x + R, y + R)
    && !blocked(x, y - R) && !blocked(x, y + R) && !blocked(x - R, y) && !blocked(x + R, y) && !blocked(x, y);
  function move(p, dx, dy, r) {
    const R = r || 0.22;
    let moved = false;
    if (dx) { if (fits(p.x + dx, p.y, R)) { p.x += dx; moved = true; } else if (!dy) moved = nudge(p, 0, dx, R); }
    if (dy) { if (fits(p.x, p.y + dy, R)) { p.y += dy; moved = true; } else if (!dx) moved = nudge(p, 1, dy, R); }
    return moved;
  }
  // walking straight into the edge of a corner: if the way is open a little to one side, slide that way
  // (axis 0: going along x, slide in y; axis 1: going along y, slide in x). Returns "nudge" so the walk keeps its speed.
  function nudge(p, axis, d, R) {
    const step = Math.max(Math.abs(d), 0.03);
    for (const sgn of [1, -1]) {
      for (let off = 0.1; off <= 0.4; off += 0.1) {
        const ox = axis === 1 ? sgn * off : 0, oy = axis === 0 ? sgn * off : 0;
        if (!fits(p.x + ox, p.y + oy, R)) break;               // the side way is blocked too
        if (fits(p.x + ox + (axis === 0 ? d : 0), p.y + oy + (axis === 1 ? d : 0), R)) {
          const nx = p.x + (axis === 1 ? sgn * Math.min(step, off) : 0), ny = p.y + (axis === 0 ? sgn * Math.min(step, off) : 0);
          if (fits(nx, ny, R)) { p.x = nx; p.y = ny; return "nudge"; }
        }
      }
    }
    return false;
  }
  const val = (v) => (typeof v === "function" ? v() : v);
  function nearest(p) {
    let best = null, bd = 1e9;
    const consider = (x, y, r, item) => { const d = Math.hypot(p.x - x, p.y - y); if (d < r && d < bd) { bd = d; best = item; } };
    (M.buildings || []).forEach((b) => consider(b.door[0], b.door[1], 0.95, { kind: "door", ref: b, label: b.name, verb: val(b.verb) || "go in" }));
    (M.spots || []).concat(extraSpots ? extraSpots(M.id) : []).forEach((s) => { if (!s.when || s.when()) consider(s.x, s.y, s.r || 1.1, { kind: "spot", ref: s, label: val(s.label), verb: val(s.verb) || "use" }); });
    (M.npcs || []).concat(FRG.Cast ? FRG.Cast.here(M.id) : []).forEach((n) => { if (!n.when || n.when()) consider(n.x, n.y, 1.3, { kind: "npc", ref: n, label: n.name, verb: "talk" }); });
    (M.exits || []).forEach((e) => (!e.when || e.when()) && consider(e.x, e.y, e.r || 1, { kind: "exit", ref: e, label: e.label, verb: e.verb || "go" }));
    return best;
  }
  const groundAt = (p) => M.ground(Math.floor(p.x), Math.floor(p.y));
  const surface = (p) => { const g = groundAt(p); return g === "road" || g === "sidewalk" ? "path" : g === "plank" ? "bridge" : g === "gravel" || g === "brick" || g === "rock" ? "cobble" : g === "sand" || g === "mud" || g === "dirt" ? "sand" : g === "concrete" || g === "tile" || g === "floor" ? "floor" : "grass"; };
  const waterDist = (p) => (M.waterDist ? M.waterDist(p) : 99);

  function fit() {
    if (!cv) return;
    const r = cv.parentElement.getBoundingClientRect();
    const ar = Math.max(4 / 3, Math.min(2.4, r.width / Math.max(1, r.height)));
    VH = 540; VW = Math.round(VH * ar);
    if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; }
  }
  function init(canvas) {
    cv = canvas; ctx = cv.getContext("2d", { alpha: false });
    fit();
    cv.addEventListener("wheel", (e) => { if (!M) return; e.preventDefault(); zoomStep(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    window.addEventListener("resize", fit);
  }

  /* ---------------------------------------------------------------- drawing */
  let drops = [], dropMode = "";
  function rain(n, snow) {
    const mode = n + (snow ? "s" : "r");
    if (dropMode !== mode) { dropMode = mode; drops = []; for (let i = 0; i < n; i++) drops.push({ x: Math.random(), y: Math.random(), v: snow ? 0.06 + Math.random() * 0.08 : 0.8 + Math.random() * 0.6, p: Math.random() * 6.3 }); }
  }
  let light = null;
  // the camera zoom (mouse wheel, + and -): 0.75 to 1.75, kept on this computer
  const ZOOMS = [0.75, 1, 1.25, 1.5, 1.75];
  let zoomWant = (() => { try { const v = Number(localStorage.getItem("frg_zoom")); return ZOOMS.includes(v) ? v : 1; } catch (e) { return 1; } })(), zoom = zoomWant;
  function zoomStep(d) {
    const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoomWant) + d));
    zoomWant = ZOOMS[i]; try { localStorage.setItem("frg_zoom", String(zoomWant)); } catch (e) { /* private mode */ }
    return zoomWant;
  }
  function nightAlpha(h) {
    if (h >= 7 && h < 18) return 0;
    if (h >= 18 && h < 21) return (h - 18) / 3 * 0.58;
    if (h >= 5 && h < 7) return (7 - h) / 2 * 0.58;
    return 0.58;
  }

  /** view: { people: [{x, y, frames, face, flip, step, img?, r?}], cam: {x, y}, hour, weather, gfx, dt } */
  // where the last frame was drawn from: pix(x, y, lift) gives a tile's place on the canvas (FRG.Guide draws arrows)
  const vp = { ox: 0, oy: 0, z: 1 };
  function pix(x, y, lift) { const [sx, sy] = I.toScreen(x, y); return [(sx - vp.ox) * vp.z, (sy - (lift || 0) - vp.oy) * vp.z]; }
  function render(view) {
    // the season turned while you're out: rebuild the ground and the sprites once
    if (M.outdoor && seasonNow() !== builtSeason) { winter = isWinter(); builtSeason = seasonNow(); buildGround(); buildObjects(); }
    // zoom: the world is drawn z times bigger, so the view covers VW / z by VH / z world pixels
    zoom += (zoomWant - zoom) * Math.min(1, (view.dt || 16) / 90);
    if (Math.abs(zoom - zoomWant) < 0.004) zoom = zoomWant;
    // zk: the camera pulls back a little at speed (FRG.Game); shake: a short jolt in px (a hard landing, a crash)
    const z = zoom * (view.zk || 1), vw = VW / z, vh = VH / z;
    const [cx, cy] = I.toScreen(view.cam.x, view.cam.y);
    let ox = cx - vw / 2, oy = cy - vh / 2 - 20 / z;
    ox = ground.width <= vw ? (ground.width - vw) / 2 : Math.max(0, Math.min(ground.width - vw, ox));
    oy = ground.height <= vh ? (ground.height - vh) / 2 : Math.max(0, Math.min(ground.height - vh, oy));
    if (view.shake) { ox += view.shake[0]; oy += view.shake[1]; }
    ox = Math.round(ox * z) / z; oy = Math.round(oy * z) / z;
    vp.ox = ox; vp.oy = oy; vp.z = z;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ground.width <= vw || ground.height <= vh) { ctx.fillStyle = M.bg || "#1b2027"; ctx.fillRect(0, 0, VW, VH); }
    ctx.imageSmoothingEnabled = z !== 1;
    ctx.setTransform(z, 0, 0, z, -ox * z, -oy * z);
    ctx.drawImage(ground, 0, 0);

    // visible objects + people, then back to front
    const list = [], x0 = ox - 40, y0 = oy - 40, x1 = ox + vw + 40, y1 = oy + vh + 160;
    for (const o of objs) {
      const [sx, sy] = I.toScreen(o.dx, o.dy), X = sx - o.s.ax, Y = sy - o.s.ay;
      if (X > x1 || Y > y1 || X + o.s.cv.width < x0 || Y + o.s.cv.height < y0) continue;
      o.X = X; o.Y = Y; list.push(o);
    }
    // people, and other moving things: { s } a sprite at its corner (x, y) (cars, boats); { lift } px off the ground;
    // { alpha } see-through; { top } drawn over everything (birds, smoke)
    const over = [];
    for (const p of view.people) {
      const [sx, sy] = I.toScreen(p.x, p.y);
      let it;
      if (p.s) it = { person: p, img: p.s.cv, X: Math.round(sx - p.s.ax), Y: Math.round(sy - p.s.ay), x: p.x, y: p.y, x1: p.x + p.s.w, y1: p.y + p.s.d, key: p.x + p.s.w / 2 + p.y + p.s.d / 2 };
      else {
        const img = p.img || p.frames[p.face][p.step], r = p.r || 0.2, k = img.actorK || 1;   // people are drawn smaller (FRG.People.K)
        it = { person: p, img, k, X: Math.round(sx - img.width * k / 2), Y: Math.round(sy - (img.height - (p.footY || 4)) * k - (p.lift || 0)), x: p.x - r, y: p.y - r, x1: p.x + r, y1: p.y + r, key: p.x + p.y };
      }
      if (it.X > x1 || it.Y > y1 || it.X + it.img.width < x0 || it.Y + it.img.height < y0) continue;
      (p.top ? over : list).push(it);
    }
    for (const it of fogItems(performance.now())) if (!(it.X > x1 || it.Y > y1 || it.X + it.img.width < x0 || it.Y + it.img.height < y0)) list.push(it);
    const drawn = depthSort(list);
    for (const it of drawn.concat(over)) {
      const p = it.person;
      if (p && p.alpha != null) ctx.globalAlpha = p.alpha;
      const k = it.k || 1;
      if (p && p.tilt) {   // a bike in the air: turned about its wheels' contact point (nose up off a jump)
        const w = it.img.width * k, h = it.img.height * k, bx = it.X + w / 2, by = it.Y + h - (p.footY || 4) * k;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(p.tilt); ctx.drawImage(it.img, -w / 2, -(h - (p.footY || 4) * k), w, h); ctx.restore();
      }
      else if (p && p.flip) { ctx.save(); ctx.translate(it.X + it.img.width * k, it.Y); ctx.scale(-1, 1); ctx.drawImage(it.img, 0, 0, it.img.width * k, it.img.height * k); ctx.restore(); }
      else if (k !== 1) ctx.drawImage(it.img, it.X, it.Y, it.img.width * k, it.img.height * k);
      else ctx.drawImage(it.img || it.s.cv, it.X, it.Y);
      if (p && p.alpha != null) ctx.globalAlpha = 1;
    }

    // the player, faintly, on top of everything: you can still see yourself behind a building
    const me = list.find((it) => it.person && it.person.ghost);
    if (me) { ctx.globalAlpha = 0.32; ctx.drawImage(me.img, me.X, me.Y, me.img.width * (me.k || 1), me.img.height * (me.k || 1)); ctx.globalAlpha = 1; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // the power is out (the storm): dark, with a little light around you
    if (view.dark) {
      const me2 = view.people[0], [px, py] = me2 ? I.toScreen(me2.x, me2.y) : [ox + vw / 2, oy + vh / 2];
      const g = ctx.createRadialGradient((px - ox) * z, (py - oy - 20) * z, 30 * z, (px - ox) * z, (py - oy - 20) * z, 260 * z);
      g.addColorStop(0, `rgba(8,12,24,${view.dark * 0.35})`); g.addColorStop(1, `rgba(8,12,24,${view.dark})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    if (!M.outdoor) { if (bolt > 0.01) { ctx.fillStyle = `rgba(235,240,255,${(bolt * 0.12).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); bolt *= Math.pow(0.0025, view.dt / 1000); } return list.length; }
    // snow on the ground: a pale cover in winter, thicker when it's snowing
    const cover = view.weather === "Snow" ? 0.14 : 0;
    if (cover) { ctx.fillStyle = `rgba(236,242,250,${cover})`; ctx.fillRect(0, 0, VW, VH); }
    // night: a dark tint, with lamps and windows glowing on Full
    const storm = view.weather === "Thunderstorm", wet = view.weather === "Rain" || storm;
    const na = nightAlpha(view.hour) + (storm ? 0.16 : wet || view.weather === "Snow" ? 0.08 : view.weather === "Cloudy" ? 0.04 : 0);
    if (na > 0.01) {
      // headlights (on Full and Lite): anything drawn can carry beam { x, y, h, k }, a lamp at tile (x, y) aimed at heading h
      const beams = view.gfx !== "off" && nightAlpha(view.hour) > 0.15 ? view.people.map((p) => p.beam).filter((b) => b && isFinite(b.x + b.y + b.h)) : [];
      const lamps = view.gfx === "full" && nightAlpha(view.hour) > 0.15;
      if (lamps || beams.length) {
        if (!light || light.width !== VW || light.height !== VH) { light = document.createElement("canvas"); light.width = VW; light.height = VH; }
        const l = light.getContext("2d");
        l.globalCompositeOperation = "source-over"; l.clearRect(0, 0, VW, VH);
        l.fillStyle = `rgba(14,22,52,${na})`; l.fillRect(0, 0, VW, VH);
        l.globalCompositeOperation = "destination-out";
        const glows = [];
        if (lamps) for (const it of list) { const L = it.s && FRG.Art.lights[it.name]; if (L) for (const g of L) glows.push([(it.X + g[0] - ox) * z, (it.Y + g[1] - oy) * z, g[2] * z]); }
        for (const [gx, gy, r] of glows) { const gr = l.createRadialGradient(gx, gy, 2, gx, gy, r); gr.addColorStop(0, "rgba(0,0,0,.9)"); gr.addColorStop(1, "rgba(0,0,0,0)"); l.fillStyle = gr; l.fillRect(gx - r, gy - r, r * 2, r * 2); }
        for (const b of beams) beam(l, b, "rgba(0,0,0,.85)", z);
        ctx.drawImage(light, 0, 0);
        ctx.globalCompositeOperation = "lighter";
        for (const [gx, gy, r] of glows) { const gr = ctx.createRadialGradient(gx, gy, 1, gx, gy, r * 0.6); gr.addColorStop(0, "rgba(255,190,110,.35)"); gr.addColorStop(1, "rgba(255,190,110,0)"); ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2); }
        for (const b of beams) beam(ctx, b, "rgba(255,244,214,.22)", z);
        ctx.globalCompositeOperation = "source-over";
      } else { ctx.fillStyle = `rgba(14,22,52,${na})`; ctx.fillRect(0, 0, VW, VH); }
    }
    const snow = view.weather === "Snow";
    const n = wet ? (view.gfx === "full" ? (storm ? 620 : 420) : view.gfx === "lite" ? (storm ? 200 : 140) : 0) : snow ? (view.gfx === "full" ? 260 : view.gfx === "lite" ? 100 : 0) : 0;
    rain(n, snow);
    if (n && snow) {
      const s = view.dt / 1000;
      ctx.fillStyle = "rgba(250,252,255,.85)";
      for (const r of drops) { r.y += r.v * s; r.p += s * 1.3; if (r.y > 1) { r.y -= 1; r.x = Math.random(); } const x = (r.x + Math.sin(r.p) * 0.012 + 1) % 1 * VW, y = r.y * VH; ctx.fillRect(x, y, r.v > 0.11 ? 3 : 2, r.v > 0.11 ? 3 : 2); }
    } else if (n) {
      const s = view.dt / 1000;
      ctx.strokeStyle = "rgba(215,230,250,.5)"; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of drops) { r.y += r.v * s; r.x -= r.v * s * 0.12; if (r.y > 1) { r.y -= 1; r.x = Math.random(); } if (r.x < 0) r.x += 1; const x = r.x * VW, y = r.y * VH; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13); }
      ctx.stroke();
    }
    // a lightning flash: the whole sky lights up white for a moment
    if (bolt > 0.01) { ctx.fillStyle = `rgba(235,240,255,${(bolt * 0.55).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); bolt *= Math.pow(0.0025, view.dt / 1000); }
    return list.length;
  }
  // a headlight: a cone of light on the ground ahead (drawn in tile space, so it lies flat in the iso view), and the
  // lamps themselves as small bright spots. b: { x, y } the front of the vehicle on the ground, h heading, k size,
  // z the lamps' height (px), two: half the gap between two lamps (tiles; none = one lamp). The cone fades in a
  // little ahead of the lamps, so it never seems to shine out of the body; the lamps show only from the front.
  function beam(c, b, col, z) {
    // driving away from the camera, the body stands up between you and the road ahead: start the cone past it,
    // so it lights the road, not the roof
    const away = Math.max(0, -(Math.cos(b.h) + Math.sin(b.h)) / Math.SQRT2), push = away * 0.9 * (b.two ? 1 : 0.6);
    const [sx, sy] = pix(b.x + Math.cos(b.h) * push, b.y + Math.sin(b.h) * push), k = b.k || 1, len = 5.5 * k, w = 0.5 + 1.7 * k;
    const fade = (f) => col.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * f).toFixed(3) + ")");
    c.save();
    c.setTransform(I.TW * z, I.TH * z, -I.TW * z, I.TH * z, sx, sy);   // tile x -> down-right, tile y -> down-left
    c.rotate(b.h);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, len);
    gr.addColorStop(0, fade(0)); gr.addColorStop(0.1, fade(0.5)); gr.addColorStop(0.28, col); gr.addColorStop(0.6, fade(0.5)); gr.addColorStop(1, fade(0));
    c.fillStyle = gr;
    const s0 = (b.two || 0.1) * 1.2;
    c.beginPath(); c.moveTo(0, -s0); c.lineTo(len, -w); c.quadraticCurveTo(len * 1.12, 0, len, w); c.lineTo(0, s0); c.closePath(); c.fill();
    c.restore();
    const hl = b.hq != null ? b.hq : b.h;   // the lamps turn with the picture (16 steps), the light with the heading
    if (Math.cos(hl) + Math.sin(hl) < -0.25) return;   // facing away: the lamps are on the far side
    const nx = -Math.sin(hl), ny = Math.cos(hl), r = 6 * Math.min(1, k + 0.3) * z;
    for (const sd of b.two ? [-1, 1] : [0]) {
      const [lx, ly] = pix(b.x + nx * sd * (b.two || 0), b.y + ny * sd * (b.two || 0), b.z || 10);
      const g = c.createRadialGradient(lx, ly, 0, lx, ly, r);
      g.addColorStop(0, col); g.addColorStop(1, fade(0));
      c.fillStyle = g; c.fillRect(lx - r, ly - r, r * 2, r * 2);
    }
  }
  let bolt = 0;
  function flash(k) { bolt = Math.max(bolt, k || 1); }
  // back-to-front: if one footprint is entirely behind the other on an axis, it goes first; otherwise by centre
  function order(a, b) {
    const ab = a.x1 <= b.x + 0.001 || a.y1 <= b.y + 0.001, ba = b.x1 <= a.x + 0.001 || b.y1 <= a.y + 0.001;
    if (ab && !ba) return -1;
    if (ba && !ab) return 1;
    return a.key - b.key;
  }
  // back to front. order() is only right for two things that overlap on screen, and it isn't transitive, so a plain
  // sort can put a person in front of a sofa they are behind. Instead: start from the x + y order, link each pair whose
  // pictures overlap by order(), and draw anything only after everything it must be drawn over.
  function depthSort(list) {
    const n = list.length; list.sort((a, b) => a.key - b.key);
    const R = list.map((it) => { const k = it.k || 1, img = it.img || it.s.cv; return [it.X, it.Y, it.X + img.width * k, it.Y + img.height * k]; });
    const after = list.map(() => []), need = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const a = R[i];
      for (let j = i + 1; j < n; j++) {
        const b = R[j];
        if (a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3]) continue;
        if (order(list[i], list[j]) <= 0) { after[i].push(j); need[j]++; } else { after[j].push(i); need[i]++; }
      }
    }
    // take the earliest (in x + y order) item that is free to draw; a loop (rare) is broken the same way
    const out = [], done = new Uint8Array(n);
    let lo = 0;
    while (out.length < n) {
      while (done[lo]) lo++;
      let i = lo;
      while (i < n && (done[i] || need[i] > 0)) i++;
      if (i >= n) i = lo;
      done[i] = 1; out.push(list[i]);
      for (const j of after[i]) need[j]--;
    }
    return out;
  }

  // draw straight onto this visit's ground picture (skid marks): fn(c, toScreen). Gone when the map is loaded again.
  function decal(fn) { if (ground) fn(ground.getContext("2d"), I.toScreen); }

  return { init, load, refresh, flash, decal, map: () => M, objects: () => objs, setDynamic: (fn) => { dynamic = fn; }, setParked: (fn) => { parked = fn; }, mark, setExtraSpots: (fn) => { extraSpots = fn; }, fit, render, blocked, move, moveWet, floats, nearest, surface, groundAt, waterDist, size: () => [VW, VH], zoomStep, zoom: () => zoom, pix, ctx: () => ctx, fogs: () => fogs };
})();
