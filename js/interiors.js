window.FRG = window.FRG || {};

/**
 * FRG.Interiors (Phase 9): the inside of every building. Each room is its own small map, FRG.Maps["in_" + id],
 * built by room(spec) the same way as the garage (map-garage.js): two painted back walls (y = 0 and x = 0) with
 * windows and signs, a low cut-away front wall (y = H) with the door in it, and a low right wall (x = W).
 * Inside, 1 tile is about 1 metre. Walking out of the door puts you back outside the building's door.
 * The old door handlers (the diner menu, the parts counter, sleep, the library...) now sit on a spot inside.
 *
 *   ROOMS              id -> spec
 *   outside(mapId)     the outdoor map a room is in ("in_diner" -> "fundy"); other maps are returned as they are
 *   building(mapId)    the outdoor building a room belongs to
 *
 * spec: { from, b (building id on that map), W, H, door (x of the front door), floor, zones: [[kind, x0, y0, x1, y1]],
 *   wall, wall2, base, win: [[side, a, b]], signs: [{ s, a, b, z0, z1, col, lines, tc, size }], doors: [[side, a]],
 *   decor: [[sprite, x, y, w, d, block?]], spots: [{ id, x, y, r, label, verb, use }], npcs: [{ id, name, x, y, dir, look, lines }] }
 * side: "b" the back wall (y = 0, x from a to b), "l" the left wall (x = 0, y from a to b).
 * Names, lines and signs are drafts for the teacher to review.
 */
FRG.Interiors = (function () {
  const I = FRG.Iso, AI = FRG.ArtIn;
  const P_ = () => FRG.Places, G = () => FRG.Game, st = () => FRG.Game.state;
  const say = (title, html) => P_().info(title, html);
  const inB = (mapId, id) => FRG.Maps[mapId].buildings.find((b) => b.id === id);
  const useDoor = (mapId, id) => () => P_().door(inB(mapId, id), true);
  const hour = () => (st().timeMin / 60) % 24;
  const LOOK = {
    a: { skin: "#f0c8a0", hair: "#4a3020", shirt: "#3f6e8c", pants: "#2f3640" },
    b: { skin: "#c68c5c", hair: "#1f1a17", shirt: "#c8553d", pants: "#3a3a3a" },
    c: { skin: "#8d5a3b", hair: "#1f1a17", shirt: "#2f7d6d", pants: "#2f3640" },
    d: { skin: "#f2d2b6", hair: "#d9d4c8", shirt: "#7a4d8c", pants: "#4a4a4a" },
    e: { skin: "#e0b088", hair: "#a0522d", shirt: "#e0a23b", pants: "#2f3640" },
    f: { skin: "#a86f48", hair: "#3a2a20", shirt: "#5a6b3a", pants: "#3a3a3a" }
  };

  /* ------------------------------------------------------------------ floors and walls */
  const FLOOR = { wood: "floor", tile: "tile", check: "tile", carpet: "floor", concrete: "concrete", ice: "tile", lino: "tile", rug: "floor" };
  function floor(c, P, kind, x0, y0, x1, y1, col) {
    const fill = (pts, f) => I.poly(c, pts.map(([x, y]) => P(x, y, 0)), f);
    const line = (a, b, e, f, s, w) => { const [p, q] = P(a, b), [r, t] = P(e, f); c.strokeStyle = s; c.lineWidth = w || 1; c.beginPath(); c.moveTo(p, q); c.lineTo(r, t); c.stroke(); };
    const quad = (a, b, e, f, s) => fill([[a, b], [e, b], [e, f], [a, f]], s);
    if (kind === "wood") {
      quad(x0, y0, x1, y1, col || "#a8805a");
      for (let y = y0 + 0.34, r = 0; y < y1; y += 0.34, r++) {
        line(x0, y, x1, y, "rgba(60,35,15,.28)");
        for (let x = x0 + ((r * 1.37) % 1.6) + 0.4; x < x1; x += 1.8) line(x, y - 0.34, x, y, "rgba(60,35,15,.22)");
      }
    } else if (kind === "check" || kind === "lino" || kind === "tile") {
      const [a, b] = col || (kind === "check" ? ["#efe9dc", "#3a434d"] : kind === "lino" ? ["#cdd6d2", "#bcc7c2"] : ["#dcd6c8", "#cec7b6"]);
      const n = kind === "check" ? 1 : 1;
      for (let y = y0; y < y1; y += n) for (let x = x0; x < x1; x += n) quad(x, y, Math.min(x1, x + n), Math.min(y1, y + n), (Math.floor(x) + Math.floor(y)) % 2 ? b : a);
    } else if (kind === "carpet" || kind === "rug") {
      quad(x0, y0, x1, y1, col || "#7d4a52");
      if (kind === "rug") quad(x0 + 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, "rgba(255,255,255,.12)");
      else for (let y = y0 + 0.5; y < y1; y += 1) line(x0, y, x1, y, "rgba(0,0,0,.06)");
    } else if (kind === "concrete") {
      quad(x0, y0, x1, y1, col || "#a9adb2");
      for (let x = x0 + 3; x < x1; x += 3) line(x, y0, x, y1, "rgba(0,0,0,.1)");
      for (let y = y0 + 3; y < y1; y += 3) line(x0, y, x1, y, "rgba(0,0,0,.1)");
      c.fillStyle = "rgba(30,30,30,.12)";
      for (let k = 0; k < (x1 - x0) * (y1 - y0) / 18; k++) { const [px, py] = P(x0 + ((k * 3.7) % (x1 - x0)), y0 + ((k * 2.3) % (y1 - y0))); c.beginPath(); c.ellipse(px, py, 14, 5, 0, 0, 7); c.fill(); }
    } else if (kind === "ice") {
      quad(x0, y0, x1, y1, "#e9f3f6");
      const mx = (x0 + x1) / 2;
      line(mx, y0, mx, y1, "rgba(200,60,60,.7)", 3);
      for (const x of [x0 + (x1 - x0) * 0.3, x0 + (x1 - x0) * 0.7]) line(x, y0, x, y1, "rgba(60,90,200,.6)", 3);
      const [cx, cy] = P(mx, (y0 + y1) / 2); c.strokeStyle = "rgba(60,90,200,.6)"; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, 40, 20, 0, 0, 7); c.stroke();
    }
  }
  // text painted on a wall: "b" walls run down-right, "l" walls run down-left
  // w, h: the sign's size (tiles along the wall, px up it); lines that don't fit are drawn smaller
  function wallText(c, P, s, x, z, lines, col, size, w, h) {
    c.save();
    const [px, py] = s === "b" ? P(x, 0, z) : P(0, x, z);
    c.setTransform(1, s === "b" ? 0.5 : -0.5, 0, 1, px, py);
    c.fillStyle = col || "#1f2328"; c.font = `800 ${size || 7}px Archivo, Arial`; c.textAlign = "center";
    const n = lines.length, lh = (size || 7) + 3;
    if (w) {
      const wide = Math.max(...lines.map((t) => c.measureText(t).width)), k = Math.min(1, (w * I.TW * 0.86) / wide, h ? (h - 3) / (n * lh - 3) : 1);
      if (k < 1) { c.scale(k, k); I.fitted.push([lines.join(" / "), Math.round(k * 100)]); }
    }
    lines.forEach((t, i) => c.fillText(t, 0, (i - (n - 1) / 2) * lh + (size || 7) / 3));
    c.restore();
  }

  function room(id, s) {
    const W = s.W, H = s.H, dx = s.door, h = s.h || 100;
    const wallCol = s.wall || "#e6dcc6", wall2 = s.wall2 || I.shade(wallCol, 1.06), base = s.base || I.shade(wallCol, 0.62);
    const lowCol = s.low || I.shade(wallCol, 0.95);
    function paint(c, P) {
      const fill = (pts, col) => I.poly(c, pts.map(([x, y, z]) => P(x, y, z || 0)), col);
      const face = (side, a, b, z0, z1, col) => fill(side === "b" ? [[a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1]] : [[0, a, z0], [0, b, z0], [0, b, z1], [0, a, z1]], col);
      floor(c, P, s.floor || "wood", 0, 0, W, H, s.floorCol);
      for (const [k, x0, y0, x1, y1, col] of s.zones || []) floor(c, P, k, x0, y0, x1, y1, col);
      // the door mat and daylight through the door
      fill([[dx - 0.6, H - 1.3], [dx + 0.6, H - 1.3], [dx + 0.6, H], [dx - 0.6, H]], "rgba(255,240,200,.16)");
      fill([[dx - 0.5, H - 0.9], [dx + 0.5, H - 0.9], [dx + 0.5, H - 0.1], [dx - 0.5, H - 0.1]], "#4a3a30");
      // the back walls, a baseboard and a trim along the top
      face("b", 0, W, 0, h, wallCol); face("l", 0, H, 0, h, wall2);
      if (s.wainscot) { face("b", 0, W, 0, 34, s.wainscot); face("l", 0, H, 0, 34, I.shade(s.wainscot, 1.06)); }
      face("b", 0, W, 0, 8, base); face("l", 0, H, 0, 8, I.shade(base, 1.08));
      face("b", 0, W, h - 4, h, base); face("l", 0, H, h - 4, h, I.shade(base, 1.08));
      for (const [side, a, b, z0, z1, glass] of s.win || []) {
        const lo = z0 || 36, hi = z1 || 72;
        face(side, a - 0.08, b + 0.08, lo - 3, hi + 3, "#f4f1ea");
        face(side, a, b, lo, hi, glass || "#9fc6d6");
        face(side, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, lo, hi, "#f4f1ea");
        face(side, a, b, (lo + hi) / 2 - 1.5, (lo + hi) / 2 + 1.5, "#f4f1ea");
      }
      for (const [side, a, col] of s.doors || []) {
        face(side, a - 0.45, a + 0.45, 0, 62, I.shade(col || "#8c5a44", 0.8));
        face(side, a - 0.38, a + 0.38, 0, 58, col || "#8c5a44");
        face(side, a + 0.22, a + 0.3, 28, 32, "#e0b23b");
      }
      for (const g of s.signs || []) {
        if (g.col) face(g.s, g.a, g.b, g.z0, g.z1, g.col);
        if (g.frame) { face(g.s, g.a, g.b, g.z0, g.z0 + 2, g.frame); face(g.s, g.a, g.b, g.z1 - 2, g.z1, g.frame); }
        if (g.lines) wallText(c, P, g.s, (g.a + g.b) / 2, (g.z0 + g.z1) / 2, g.lines, g.tc, g.size, g.b - g.a, g.z1 - g.z0 - (g.frame ? 4 : 0));
      }
      if (s.paint) s.paint(c, P, fill, face);
      // the edge of the floor where the front walls are cut away
      fill([[0, H, 0], [W, H, 0], [W, H, -10], [0, H, -10]], "#5d636b");
      fill([[W, 0, 0], [W, H, 0], [W, H, -10], [W, 0, -10]], "#4c525a");
    }
    function decor() {
      const out = [];
      const put = (sprite, x, y, w, d, block) => out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false });
      // the front wall with the door gap, and the right wall
      if (dx - 0.6 > 0.05) put(AI.lowWall(Math.round((dx - 0.6) * 100) / 100, false, lowCol), 0, H - 0.25, dx - 0.6, 0.25);
      const r0 = dx + 0.6, rl = Math.round((W - 0.25 - r0) * 100) / 100;
      if (rl > 0.05) put(AI.lowWall(rl, false, lowCol), r0, H - 0.25, rl, 0.25);
      put(AI.post(I.shade(lowCol, 0.85)), dx - 0.75, H - 0.3, 0.3, 0.3); put(AI.post(I.shade(lowCol, 0.85)), dx + 0.45, H - 0.3, 0.3, 0.3);
      put(AI.lowWall(H, true, I.shade(lowCol, 0.94)), W - 0.25, 0, 0.25, H);
      for (const d of s.decor || []) { if (typeof d === "function") { const r = d(); if (r) put(...r); } else put(...d); }
      return out;
    }
    const from = FRG.Maps[s.from], b = inB(s.from, s.b);
    const door = b.door || [b.x + b.w / 2, b.y + b.d + 0.55];
    b.enter = "in_" + id; delete b.verb; delete b.info;
    return {
      id: "in_" + id, name: b.name, W, H, outdoor: false, hours: s.hours || null, asleep: !!s.asleep, bg: "#1b2027", topPad: 140, inside: s.from, building: s.b,
      ground: () => FLOOR[s.floor || "wood"], paint, buildings: [], decor,
      // ice zones are slippery (the game reads this when you walk)
      ice: (s.zones || []).some((z) => z[0] === "ice") ? (x, y) => (s.zones || []).some(([k, x0, y0, x1, y1]) => k === "ice" && x >= x0 && x < x1 && y >= y0 && y < y1) : null,
      spots: s.spots || [],
      npcs: (s.npcs || []).map((n) => Object.assign({ dir: 1, look: LOOK.a }, n)),
      exits: [{ x: dx, y: H - 0.4, r: 0.9, to: s.from, at: b.out || [door[0], door[1] + 0.3], label: from.name === b.name ? "Outside" : "Outside", verb: "go outside" }],
      spawn: [dx, H - 1.1]
    };
  }

  /* ------------------------------------------------------------------ helpers for room contents */
  // a row of chairs around a table: t = [x, y] of a 1 x 1 table
  const seats = (x, y, n) => [["chair", x, y - 0.8, 1, 1, false], ["chairN", x, y + 0.8, 1, 1, false], ...(n > 2 ? [["chairB", x - 0.8, y, 1, 1, false], ["chairW", x + 0.8, y, 1, 1, false]] : [])];
  // a house: the same 8 x 7 shell, but each one laid out its own way (v.layout) and with its owner's things (v.extra)
  //   0: kitchen across the back right, living room by the window (the original)
  //   1: kitchen down the left wall, a fireplace and sofa at the back, the table by the door
  //   2: open plan: a studio with the bed in the back corner, a desk, a kitchen on the right
  //   3: a family house: kitchen at the back left, the living room at the back right, kids' things by the door
  // each house's own sofa and armchair: a size and colour picked from its look, so no two living rooms match
  const PAL = ["blue", "green", "mustard", "red", "grey", "leather", "plum", "cream", "rust"];
  const hashOf = (str) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
  const sofaFor = (v, sizes, face, x, y) => () => {
    const h = hashOf(v.wall + v.rug + v.wains), n = v.sofaN || sizes[h % sizes.length], along = face === "S" || face === "N";
    return [AI.sofa(n, face, v.sofa || PAL[h % PAL.length]), x, y, along ? n : 1, along ? 1 : n];
  };
  const chairFor = (v, face, x, y) => () => [AI.sofa(1, face, v.chair || PAL[(hashOf(v.rug + v.wall) >> 4) % PAL.length]), x, y, 1, 1];
  const LAYOUTS = [
    (v) => ({
      zones: [["lino", 4.5, 0, 7.75, 2.6, v.tiles], ["rug", 1, 3, 4, 5.4, v.rug]],
      win: [["b", 1.2, 2.6], ["l", 3.2, 4.8]],
      decor: [
        ["fridge", 4.6, 0, 1, 1], [v.kit ? "sink" : "stove", 5.6, 0, 1, 1], [v.kit ? "stove" : "sink", 6.6, 0, 1, 1],
        ["tableSq", 5.6, 3.6, 1, 1], ["chair", 5.6, 2.8, 1, 1, false], ["chairB", 4.8, 3.6, 1, 1, false], ["chairW", 6.4, 3.6, 1, 1, false],
        sofaFor(v, [1.6, 2, 2.3], "S", 1, 0.1), ["tv@y", 0.1, 3.3, 1, 1], chairFor(v, "W", 2.6, 3.3), ["plant", 3.4, 0.1, 1, 1], ["bookshelf@y", 0, 1.1, 1, 1]]
    }),
    (v) => ({
      zones: [["lino", 0, 0, 1.6, 4.6, v.tiles], ["rug", 3.4, 1.4, 6.6, 3.6, v.rug]],
      win: [["b", 1.2, 2.4], ["l", 5, 6.2]],
      decor: [
        ["fridge@y", 0, 0.2, 1, 1], ["stove@y", 0, 1.2, 1, 1], ["sink@y", 0, 2.2, 1, 1], ["plant", 0.1, 3.4, 1, 1],
        ["fireplace", 3.9, 0, 2, 1], chairFor(v, "E", 2.7, 1.2), sofaFor(v, [2, 2.6, 1.6], "N", 4, 3.2), ["lampIn", 6.9, 0.1, 1, 1, false],
        ["tableRound", 2.9, 4.3, 1, 1], ["chairB", 2.1, 4.3, 1, 1, false], ["chairW", 3.7, 4.3, 1, 1, false], ["bookshelf", 2.6, 0, 1, 1]]
    }),
    (v) => ({
      zones: [["lino", 5.4, 0, 7.75, 4.2, v.tiles], ["rug", 0.6, 0.6, 3.4, 2.6, v.rug]],
      win: [["b", 3.6, 4.8], ["l", 3.6, 5]],
      decor: [
        ["bed", 0.3, 0.2, 2, 1], ["lampIn", 2.4, 0, 1, 1, false], ["deskHome", 3.6, 0.1, 1, 1], ["chairN", 3.6, 0.9, 1, 1, false],
        ["fridge", 6.75, 0, 1, 1], ["stove", 5.7, 0, 1, 1], ["sink", 4.65, 0, 1, 1], ["tableSq", 5.9, 2.8, 1, 1], ["chair", 5.9, 2, 1, 1, false], ["chairN", 5.9, 3.6, 1, 1, false],
        chairFor(v, "W", 1.5, 4.4), ["tv@y", 0, 4.4, 1, 1], ["plant", 7, 5.6, 1, 1]]
    }),
    (v) => ({
      zones: [["lino", 0, 0, 3.6, 2.2, v.tiles], ["rug", 4.4, 1.6, 7.4, 4, v.rug]],
      win: [["b", 4.6, 6], ["l", 3, 4.4]],
      decor: [
        ["fridge", 0.1, 0, 1, 1], ["stove", 1.1, 0, 1, 1], ["sink", 2.1, 0, 1, 1], ["washer", 3.1, 0, 1, 1],
        ["tableLong", 0.6, 2.6, 2, 1], ["chair", 0.9, 1.8, 1, 1, false], ["chair", 1.9, 1.8, 1, 1, false], ["chairN", 0.9, 3.4, 1, 1, false], ["chairN", 1.9, 3.4, 1, 1, false],
        sofaFor(v, [2, 1.6], "S", 4.8, 0.1), ["tvN", 5.4, 4.2, 1, 1], chairFor(v, "W", 6.6, 2.3), ["toyBox", 4, 5.6, 1, 1], ["plant", 6.9, 0.1, 1, 1]]
    })
  ];
  const house = (from, b, v) => {
    const L = LAYOUTS[v.layout || 0](v);
    return {
      from, b, W: 8, H: 7, door: 2.4, floor: "wood", wall: v.wall, wainscot: v.wains,
      zones: L.zones, win: L.win,
      signs: [{ s: "b", a: 3.1, b: 3.9, z0: 48, z1: 68, col: v.pic || "#6f8fa6", frame: "#7d5530" }, { s: "l", a: 1.2, b: 2.2, z0: 50, z1: 66, col: "#c9a46a", frame: "#7d5530" }].concat(v.signs || []),
      decor: L.decor.concat(v.extra || []),
      spots: v.spots || [], npcs: v.npcs || [],
      // people's homes are locked at night: you can't walk into a house at 1 AM
      hours: v.hours || [7, 22], asleep: true
    };
  };
  const neighbour = (name, look, x, y, lines, from, to) => ({ id: "n_" + name, name, x, y, dir: 1, look, lines, when: () => hour() >= (from || 7) && hour() < (to || 22) });

  /* ------------------------------------------------------------------ the rooms */
  const ROOMS = {
    // ---------------------------------------------------------------- Fundy Road
    home: {
      from: "fundy", b: "home", W: 8, H: 6, door: 3, floor: "wood", wall: "#e9dfc8", wainscot: "#b9a37f",
      zones: [["lino", 4.4, 0, 7.75, 2.4], ["rug", 0.4, 2.6, 3.4, 4.8, "#5f7f6a"]],
      win: [["b", 2.6, 3.8], ["l", 2.6, 4]],
      signs: [{ s: "b", a: 0.9, b: 2.2, z0: 50, z1: 78, col: "#d9b47a", frame: "#7d5530", lines: ["WALT'S", "GARAGE", "1962"], tc: "#5a3a20", size: 5 },
        { s: "l", a: 4.6, b: 5.4, z0: 50, z1: 68, col: "#c8d8c0", frame: "#7d5530" }],
      decor: [["bed", 0.1, 0.1, 2, 1], ["lampIn", 2.2, 0, 1, 1, false], ["fridge", 4.5, 0, 1, 1], ["stove", 5.5, 0, 1, 1], ["sink", 6.5, 0, 1, 1],
        ["tableRound", 5.6, 3.4, 1, 1], ["chairB", 4.8, 3.4, 1, 1, false], ["chair", 5.6, 2.6, 1, 1, false],
        ["armchairW", 2.4, 3.2, 1, 1], ["tv@y", 0, 3.2, 1, 1], ["crate", 0, 4.9, 1, 1]],
      spots: [
        { id: "bed", x: 1.1, y: 1.6, r: 1.1, label: "Your bed", verb: "sleep", use: useDoor("fundy", "home") },
        { id: "fridge", x: 5, y: 1.4, r: 0.9, label: "Fridge", verb: "look", use: () => say("Fridge", "<p>Milk, mustard and half a lemon. Time to eat at the diner.</p>") },
        { id: "photo", x: 1.6, y: 1.9, r: 0.7, label: "Old sign", verb: "look", use: () => say("Walt's Garage", "<p>Your great-uncle's first sign, from 1962. It hung over the garage door for forty years.</p>") }
      ]
    },
    mentor: house("fundy", "mentor", {
      hours: [7, 23],
      wall: "#e2e6d8", wains: "#8c9a7a", rug: "#7a4d3a",
      extra: [["engineDisplay", 2.5, 1.3, 1, 1]],
      spots: [{ id: "cert", x: 3.4, y: 1.2, r: 0.9, label: "Framed certificate", verb: "look", use: () => say("Red Seal certificate", `<p>Automotive Service Technician. Red Seal.</p><p>A Red Seal lets a tradesperson work anywhere in Canada. You get it after an apprenticeship and a national exam.</p>`) },
        { id: "engine", x: 3.1, y: 2.6, r: 0.9, label: "Engine on a stand", verb: "look", use: () => say("A small engine", "<p>Cut in half so you can see inside: the piston, the valves, the crankshaft. Mr. Ainsley used it to teach.</p>") }],
      npcs: [{ id: "n_ainsley", name: "Mr. Ainsley", x: 2.6, y: 5.3, look: { skin: "#d9a27c", hair: "#c9c9c9", shirt: "#5a6b3a", pants: "#3a3a3a" },
        lines: ["Evenings are for the crossword. Days are for the garage.", "Your great-uncle sat right there. Talked engines till midnight."], when: () => hour() >= 19 && hour() < 23 }]
    }),
    diner: {
      from: "fundy", b: "diner", W: 11, H: 8, door: 5, floor: "check", wall: "#f2e6cf", wainscot: "#c8553d",
      win: [["l", 1, 3], ["l", 4.2, 6.2], ["b", 0.6, 2.2]],
      signs: [{ s: "b", a: 3, b: 6.6, z0: 48, z1: 90, col: "#2a2f36", frame: "#c9a96a", lines: ["MENU", "CHOWDER  9", "BREAKFAST  11", "LOBSTER ROLL  16"], tc: "#f4f1ea", size: 6 },
        { s: "b", a: 7.4, b: 10, z0: 66, z1: 84, col: "#c8553d", lines: ["TIDEWATER DINER"], tc: "#f4f1ea", size: 8 },
        { s: "l", a: 6.5, b: 7.6, z0: 42, z1: 70, col: "#e0b23b", frame: "#7d5530", lines: ["PIE", "OF THE", "DAY"], tc: "#5a3a20", size: 5 }],
      decor: [() => [AI.counter(6), 3.6, 1.2, 6, 1], ["coffeeMaker", 3.2, 0, 1, 1], ["pieCase", 4.4, 0, 1, 1], ["fridge", 5.6, 0, 1, 1], ["stove", 6.6, 0, 1, 1], ["sink", 7.6, 0, 1, 1],
        ["register", 8.6, 1.2, 1, 1, false],
        ["stool", 3.8, 2.3, 1, 1, false], ["stool", 4.9, 2.3, 1, 1, false], ["stool", 6, 2.3, 1, 1, false], ["stool", 7.1, 2.3, 1, 1, false], ["stool", 8.2, 2.3, 1, 1, false],
        () => [AI.booth(), 0.1, 0.4, 2, 2], () => [AI.booth(), 0.1, 3.2, 2, 2],
        ["tableSq", 4.5, 4.6, 1, 1], ...seats(4.5, 4.6, 4).map((s) => s), ["tableSq", 8, 4.6, 1, 1], ...seats(8, 4.6, 4), ["plant", 10, 6.6, 1, 1]],
      spots: [{ id: "counter", x: 5.6, y: 3, r: 1.4, label: "The counter", verb: "order food", use: useDoor("fundy", "diner") }],
      npcs: [neighbour("Gerry", LOOK.f, 2.55, 1.5, ["Lobster prices are up. Good year.", "My boat's motor is older than you.", "Remy and I fished together for thirty years."], 7, 11)]
    },
    parts: {
      from: "fundy", b: "parts", W: 11, H: 8, door: 6, floor: "lino", wall: "#e8e4da",
      win: [["l", 4.4, 6.6]],
      signs: [{ s: "b", a: 0.6, b: 4, z0: 70, z1: 86, col: "#2f6b5a", lines: ["BAYSIDE PARTS & SUPPLY"], tc: "#f4f1ea", size: 7 },
        { s: "b", a: 8.2, b: 9.8, z0: 46, z1: 74, col: "#f6d58e", frame: "#2a2f36", lines: ["ASK DOT", "WHAT IT", "DOES"], tc: "#1f2328", size: 5 }],
      decor: [() => [AI.shelf(3, null, "oil", 1, "OIL"), 0.4, 0, 3, 1], () => [AI.shelf(3, "#5d7a6e", "filters", 2, "FILTERS"), 4.2, 0, 3, 1],
        () => [AI.shelf(3, "#7d8791", "belts", 3) + "@y", 0, 1.4, 1, 3],
        () => [AI.shelf(3, null, "plugs", 4, "PLUGS"), 3, 3.4, 3, 1], () => [AI.shelf(3, "#6b5a48", "batteries", 5, "BATTERIES"), 3, 5.4, 3, 1],
        () => [AI.counter(3, "#2f6b5a") + "@y", 8.2, 2, 1, 3], ["register", 8.2, 3, 1, 1, false], ["engineDisplay", 9.6, 6, 1, 1], ["tireStack", 0.2, 5.6, 1, 1], ["tireStack", 1.2, 5.6, 1, 1], ["oilDrum", 9.6, 0.2, 1, 1]],
      spots: [{ id: "counter", x: 7.5, y: 3.5, r: 1.3, label: "Parts counter", verb: "buy parts", use: useDoor("fundy", "parts") },
        { id: "display", x: 9.5, y: 5.6, r: 0.9, label: "Engine display", verb: "look", use: () => say("Display engine", "<p>A small engine with a clear cover. Pull the cord slowly and watch the valves open and close.</p>") }]
    },
    townhall: {
      from: "fundy", b: "townhall", W: 12, H: 9, door: 6, floor: "wood", wall: "#efe8d6", wainscot: "#8c5a44",
      zones: [["carpet", 2, 0.4, 10, 4.2, "#2f4f6e"]],
      win: [["l", 1.5, 3.5], ["l", 5, 7], ["b", 0.6, 2], ["b", 10, 11.4]],
      signs: [{ s: "b", a: 3.5, b: 8.5, z0: 72, z1: 88, col: "#2f4f6e", lines: ["TOWN OF FUNDY ROAD  COUNCIL"], tc: "#f4f1ea", size: 7 },
        { s: "b", a: 4.6, b: 5.6, z0: 44, z1: 64, col: "#c9a46a", frame: "#7d5530" }, { s: "b", a: 6.4, b: 7.4, z0: 44, z1: 64, col: "#a8b89a", frame: "#7d5530" },
        { s: "l", a: 7.6, b: 8.6, z0: 38, z1: 64, col: "#c9a46a", frame: "#7d5530", lines: ["NOTICES"], tc: "#5a3a20", size: 5 }],
      decor: [["tableLong", 3, 1.6, 2, 1], ["tableLong", 5, 1.6, 2, 1], ["tableLong", 7, 1.6, 2, 1],
        ["chair", 3.5, 0.8, 1, 1, false], ["chair", 4.7, 0.8, 1, 1, false], ["chair", 5.9, 0.8, 1, 1, false], ["chair", 7.1, 0.8, 1, 1, false], ["chair", 8.3, 0.8, 1, 1, false],
        ["podium", 6, 4.6, 1, 1], ["flagIn", 10.4, 0.2, 1, 1], ["flagIn", 1.2, 0.2, 1, 1],
        ["pew", 1.5, 6, 3, 1], ["pew", 7.5, 6, 3, 1], ["waterCooler", 0.1, 7.8, 1, 1]],
      spots: [{ id: "council", x: 6, y: 3.4, r: 1.5, label: "Council table", verb: "look", use: () => { if (FRG.Storm && FRG.Storm.place("townhall")) return; say("Council table", "<p>Council meets Tuesday nights. Anyone can come and speak.</p><p>The fleet contract for the plow, the bus and the fire truck is voted on here.</p>"); } },
        { id: "notices", x: 0.9, y: 8, r: 0.9, label: "Notice board", verb: "read", use: () => say("Notice board", "<p>Bean supper at St. Mary's, Saturday 5 PM.</p><p>Public skate Saturdays at the arena.</p><p>Plow drivers wanted for the winter.</p>") }],
      npcs: [neighbour("Clerk Joan", LOOK.d, 10.4, 3.6, ["Permits, dog licences, tax bills. All me.", "Council's on Tuesday. Bring a snack. It runs long."], 9, 17)]
    },
    firehall: {
      from: "fundy", b: "firehall", W: 11, H: 8, door: 8.6, floor: "concrete", wall: "#e2ddd2", wainscot: "#8c2f2f",
      win: [["b", 7.6, 9.8]],
      signs: [{ s: "b", a: 0.6, b: 6.4, z0: 76, z1: 90, col: "#8c2f2f", lines: ["FUNDY ROAD VOLUNTEER FIRE DEPARTMENT"], tc: "#f4f1ea", size: 6 },
        { s: "l", a: 0.9, b: 2.5, z0: 42, z1: 70, col: "#f6d58e", frame: "#2a2f36", lines: ["CHECK", "THE TRUCK", "EVERY DAY"], tc: "#1f2328", size: 5 }],
      decor: [["fireTruck@y", 2, 1, 2, 4], ["hoseRack@y", 0, 3, 1, 1], ["gearRack@y", 0, 4.4, 1, 2], ["toolChest@y", 5.2, 0, 1, 1],
        ["desk", 8, 0.3, 2, 1], ["chairN", 8.6, 1.3, 1, 1, false], ["fileCabinet@y", 10, 0.2, 1, 1], ["tableLong", 7.6, 4.2, 2, 1], ...seats(8.1, 4.6, 2), ["coffee", 10, 3, 1, 1]],
      spots: [{ id: "truck", x: 4.6, y: 3.2, r: 1.4, label: "The fire truck", verb: "look", use: () => { if (FRG.Storm && FRG.Storm.place("firehall")) return; say("Engine 1", "<p>The town's only fire truck. The crew checks the pump, the lights and the tires every day.</p><p>Every litre of water it carries weighs one kilogram.</p>"); } }]
    },
    church: {
      from: "fundy", b: "church", W: 8, H: 11, door: 4, floor: "wood", wall: "#f0ebe0", h: 112,
      zones: [["carpet", 3.2, 0, 4.8, 11, "#8c2f2f"], ["carpet", 1.4, 0.3, 6.6, 2.2, "#8c2f2f"]],
      win: [["l", 3, 4.4, 40, 88, "#c9a6d6"], ["l", 6, 7.4, 40, 88, "#a6c6d6"], ["l", 9, 10, 40, 80, "#d6c6a6"]],
      signs: [{ s: "b", a: 3.6, b: 4.4, z0: 52, z1: 100, col: "#c9a96a" }, { s: "b", a: 3, b: 5, z0: 82, z1: 88, col: "#c9a96a" }],
      decor: [["altar", 3, 0.6, 2, 1], ["pew", 0.4, 3.2, 3, 1], ["pew", 4.6, 3.2, 3, 1], ["pew", 0.4, 5, 3, 1], ["pew", 4.6, 5, 3, 1], ["pew", 0.4, 6.8, 3, 1], ["pew", 4.6, 6.8, 3, 1],
        ["plant", 1.2, 0.4, 1, 1], ["plant", 5.8, 0.4, 1, 1]],
      spots: [{ id: "altar", x: 4, y: 2.4, r: 1.2, label: "The front", verb: "look", use: () => say("St. Mary's Church", "<p>Quiet. The windows throw coloured light on the floor.</p><p>The bean supper is in the hall downstairs on Saturday.</p>") }]
    },
    library: {
      from: "fundy", b: "library", W: 9, H: 8, door: 4.5, floor: "carpet", floorCol: "#5f7f6a", wall: "#efe6d2",
      win: [["l", 2.4, 4.4], ["b", 6.2, 7.6]],
      signs: [{ s: "b", a: 0.8, b: 3.8, z0: 76, z1: 88, col: "#2f5d8c", lines: ["REPAIR MANUALS"], tc: "#f4f1ea", size: 6 }, { s: "l", a: 5.4, b: 7, z0: 62, z1 : 76, col: "#e0a23b", lines: ["QUIET PLEASE"], tc: "#1f2328", size: 5 }],
      decor: [() => [AI.booksRow(3), 0.6, 0, 3, 1], () => [AI.booksRow(2), 3.8, 0, 2, 1], () => [AI.booksRow(2) + "@y", 0, 5, 1, 2],
        ["tableLong", 3, 3.4, 2, 1], ["chair", 3.3, 2.6, 1, 1, false], ["chair", 4.3, 2.6, 1, 1, false],
        ["computer", 6.4, 3.4, 1, 1], ["chairN", 6.4, 4.2, 1, 1, false], ["computer", 7.6, 3.4, 1, 1], ["chairN", 7.6, 4.2, 1, 1, false],
        () => [AI.counter(2, "#7d5530"), 6, 5.6, 2, 1], ["armchairE", 0.3, 2.6, 1, 1], ["plant", 8.2, 0.2, 1, 1]],
      spots: [{ id: "manuals", x: 2.1, y: 1.6, r: 1.2, label: "Tech library", verb: "read the manuals", use: useDoor("fundy", "library") },
        { id: "computers", x: 7, y: 4.8, r: 0.9, label: "Computers", verb: "look", use: () => say("Library computers", "<p>Free Wi-Fi. Somebody left a search open: \"how to bleed brakes\".</p>") }],
      npcs: [neighbour("Mrs. Comeau", LOOK.d, 7, 7, ["Repair manuals are on the back wall. Nobody else reads them.", "Books are free. Late fees are not."], 9, 18)]
    },
    school: {
      // locked at night: open 7 AM to 6 PM (a building with no hours is always open)
      hours: [7, 18],
      from: "fundy", b: "school", W: 14, H: 9, door: 4.2, floor: "lino", wall: "#e8eef0", wainscot: "#3f6e8c",
      zones: [["concrete", 9.2, 0, 14, 9]],
      win: [["b", 1, 3], ["b", 4, 6], ["l", 2, 4]],
      signs: [{ s: "b", a: 0.4, b: 7.2, z0: 46, z1: 50, col: "#c9a46a" },
        { s: "l", a: 4.8, b: 7.8, z0: 40, z1: 72, col: "#2f4a3a", frame: "#8c5a44", lines: ["EPT 11", "FOUR STROKES:", "SUCK SQUEEZE", "BANG BLOW"], tc: "#e8f1e8", size: 5 },
        { s: "b", a: 9.6, b: 13, z0: 72, z1: 86, col: "#e0a23b", lines: ["EPT SHOP"], tc: "#1f2328", size: 7 },
        { s: "b", a: 10.2, b: 11.4, z0: 44, z1: 62, col: "#f6d58e", frame: "#2a2f36", lines: ["SAFETY", "GLASSES"], tc: "#1f2328", size: 5 }],
      decor: [...[[1.6, 2], [3.2, 2], [4.8, 2], [1.6, 3.6], [3.2, 3.6], [4.8, 3.6], [1.6, 5.2], [3.2, 5.2], [4.8, 5.2]].map(([x, y]) => ["schoolDesk", x, y, 1, 1]),
        ["desk", 6.4, 0.3, 2, 1], () => [AI.lowWall(5, true, "#c9d3cf"), 8.8, 0, 0.25, 5],
        ["lockers@y", 0, 0.1, 1, 2], ["workbench", 9.4, 0, 2, 1], ["engineStand", 12, 0.6, 1, 1], ["engineStand", 12, 2.4, 1, 1], ["toolChest", 9.6, 4, 1, 1], ["mowerStand", 11, 4.6, 2, 2]],
      spots: [{ id: "board", x: 1.1, y: 6.2, r: 1.2, label: "Chalkboard", verb: "read", use: () => say("The chalkboard", "<p>Four strokes: intake, compression, power, exhaust.</p><p>Or, the way the class remembers it: suck, squeeze, bang, blow.</p>") },
        { id: "shop", x: 11.4, y: 3.4, r: 1.5, label: "EPT shop", verb: "look", use: () => say("The EPT shop", "<p>Two engine stands and a lawn mower with no blade. Your class takes small engines apart here.</p><p>Safety glasses on before you touch anything.</p>") }],
      npcs: [neighbour("Ms. Pictou", LOOK.c, 7, 1.8, ["Look at the board. That's the test, right there.", "Clean your bench before you go. Every time."], 8, 16)]
    },
    arena: {
      from: "fundy", b: "arena", W: 12, H: 10, door: 6, floor: "concrete", wall: "#dfe3e6", h: 110,
      zones: [["ice", 1, 1, 9, 6.2]],
      win: [["b", 9.6, 11.4, 60, 90]],
      signs: [{ s: "b", a: 1.4, b: 7.2, z0: 80, z1: 96, col: "#2f5d8c", lines: ["FUNDY ARENA  HOME OF THE TIDE"], tc: "#f4f1ea", size: 7 },
        { s: "l", a: 7.2, b: 9.2, z0: 52, z1: 72, col: "#f6d58e", frame: "#2a2f36", lines: ["PUBLIC SKATE", "SATURDAY 1-3"], tc: "#1f2328", size: 5 }],
      // the boards all the way round the rink, with a gate on the right side to step onto the ice
      decor: [() => [AI.lowWall(8.4, false, "#f4f1ea"), 0.8, 0.8, 8.4, 0.2], () => [AI.lowWall(8, false, "#f4f1ea"), 1, 6.2, 8, 0.2], () => [AI.lowWall(4, true, "#f4f1ea"), 9, 1, 0.2, 4], () => [AI.lowWall(5.4, true, "#f4f1ea"), 0.8, 1, 0.2, 5.4],
        ["bleachersIn", 1.4, 7.6, 3, 2], ["bleachersIn", 7.4, 7.6, 3, 2], ["waterCooler", 11, 0.2, 1, 1], ["tireStack", 10.2, 0.2, 1, 1], ["resurfacer@y", 10.2, 1.4, 1, 2]],
      spots: [{ id: "rink", x: 9.6, y: 5.6, r: 1.3, label: "The ice", verb: "look", use: () => say("The ice plant", `<p>The hum is the ice plant. It pumps cold brine through pipes under the floor and keeps the ice frozen, even in summer.</p><p>It works like a fridge: it moves heat out of the ice and dumps it outside.</p>`) }]
    },
    salvage: {
      from: "fundy", b: "salvage", W: 6, H: 5, door: 3, floor: "concrete", wall: "#c9c1ae",
      win: [["b", 3.4, 4.8]],
      signs: [{ s: "b", a: 0.4, b: 2.8, z0: 66, z1: 82, col: "#5a6b3a", lines: ["WADE'S SALVAGE"], tc: "#f4f1ea", size: 6 }, { s: "l", a: 1, b: 2.2, z0: 46, z1: 64, col: "#c8553d", lines: ["WE BUY", "BATTERIES"], tc: "#f4f1ea", size: 5 }],
      decor: [["desk", 0.6, 0.2, 2, 1], ["chairN", 1.2, 1.1, 1, 1, false], ["fileCabinet@y", 2.8, 0, 1, 1], ["tireStack", 4.8, 0.2, 1, 1], ["tireStack", 4.8, 1.2, 1, 1], ["crate", 0, 3.2, 1, 1], ["engineDisplay", 4.6, 3.2, 1, 1]],
      spots: [{ id: "counter", x: 1.6, y: 2, r: 1.2, label: "Wade's desk", verb: "do business", use: useDoor("fundy", "salvage") }]
    },
    lighthouse: {
      from: "fundy", b: "lighthouse", W: 6, H: 6, door: 3, floor: "check", floorCol: ["#d9d4c8", "#8c2f2f"], wall: "#f4f1ea", h: 120,
      win: [["b", 3.6, 4.6, 50, 80], ["l", 3.4, 4.4, 50, 80]],
      signs: [{ s: "l", a: 1, b: 2.4, z0: 50, z1: 70, col: "#c9a46a", frame: "#7d5530", lines: ["BUILT", "1898"], tc: "#5a3a20", size: 6 }],
      decor: [["spiralStair", 0.2, 0.2, 2, 2], ["lens", 4.4, 2.6, 1, 1], ["rope", 4, 3.4, 1, 1, false], ["tableSq", 2.6, 0.2, 1, 1]],
      spots: [{ id: "lens", x: 4.6, y: 4.3, r: 1, label: "The old lens", verb: "look", use: () => say("The lens", "<p>Rings of glass bend the light from one lamp into one strong beam. Ships can see it 30 km out.</p><p>The light turns once every 10 seconds. That's how boats know which lighthouse it is.</p>") },
        { id: "log", x: 3.1, y: 1.5, r: 0.8, label: "Keeper's log", verb: "read", use: () => say("Keeper's log, 1931", "<p>\"Fog all day. Ran the horn 14 hours. Wound the clockwork twice. Kerosene low.\"</p>") }]
    },
    // each neighbour's house has its own layout and things; each neighbour has a small errand (FRG.Errands)
    houseA1: house("fundy", "houseA1", { layout: 1, wall: "#efe2cf", rug: "#6b5a8c", tiles: ["#e8dcc8", "#d8cbb4"],
      extra: [["knitting", 1.8, 1.3, 1, 1, false], ["snowblowerIn", 6.6, 5, 1, 1]],
      npcs: [neighbour("Mrs. Doucet", LOOK.d, 3.6, 2.6, ["My snowblower makes a terrible noise. Remember me when you're a mechanic.", "Want a cookie? They're oatmeal."])] }),
    houseA2: house("fundy", "houseA2", { layout: 2, wall: "#e2e9ef", rug: "#8c5a44", tiles: ["#d6dde2", "#c6cfd5"],
      extra: [["piano@y", 0, 2.2, 1, 2]],
      npcs: [neighbour("Mr. LeBlanc", LOOK.a, 4.6, 3.6, ["I play piano at the church on Sundays. Badly, but loudly.", "Forty years I drove that car. Never once checked the oil myself."])] }),
    houseA3: house("fundy", "houseA3", { layout: 0, wall: "#efe6d0", wains: "#9a8a6a", rug: "#3f6e8c",
      extra: [["outboardIn", 3.6, 5.6, 1, 1], ["rods@y", 0, 2.2, 1, 1], ["fishTank@y", 0, 4.5, 1, 1]],
      npcs: [neighbour("Jean-Luc", LOOK.b, 6.2, 5.2, ["I fix boats. Outboards, mostly. Salt water eats everything.", "Rinse your engine with fresh water after the sea. Every time."])] }),
    houseA4: house("fundy", "houseA4", { layout: 3, wall: "#f0e4e4", rug: "#5f7f6a", tiles: ["#e2d6d6", "#d2c4c4"],
      npcs: [neighbour("Mrs. Arsenault", LOOK.f, 3.6, 4.8, ["Three kids, two dogs, one lawn tractor. Never a quiet day.", "I do my own oil changes. My dad taught me."])] }),
    houseA5: house("fundy", "houseA5", { layout: 2, wall: "#e6efe2", rug: "#7a4d3a", tiles: ["#dfe6d8", "#cfd8c6"],
      extra: [["bikeIn", 4.3, 5.6, 2, 1]],
      signs: [{ s: "l", a: 3.8, b: 4.8, z0: 40, z1: 62, col: "#c8553d", frame: "#2a2f36", lines: ["MOTO", "X"], tc: "#f4f1ea", size: 6 }],
      npcs: [neighbour("Abby", LOOK.e, 2.4, 3.6, ["I'm saving up for a dirt bike. Two more summers of babysitting.", "My brother's car has a check engine light. He put tape over it."])] }),
    houseS2: house("fundy", "houseS2", { layout: 1, wall: "#ece4d6", rug: "#8c2f2f", tiles: ["#e6ddd0", "#d6ccbd"],
      extra: [["heatPumpIn", 6, 0, 2, 1, false], ["plant", 7, 5.6, 1, 1], ["plant", 0.1, 5.6, 1, 1]],
      npcs: [neighbour("Mr. Nkemelu", LOOK.c, 5.4, 4.9, ["Heat pump went in last fall. Power bill went down by a third.", "A heat pump moves heat. It doesn't make it. Clever, eh?"])] }),

    // ---------------------------------------------------------------- the farm
    farmhouse: house("farm", "farmhouse", { hours: [5, 22], wall: "#efe6cf", wains: "#8c5a44", rug: "#6b8e3a",
      extra: [["crate", 0.1, 6, 1, 1]],
      spots: [{ id: "boots", x: 1.2, y: 6.1, r: 0.8, label: "Boots by the door", verb: "look", use: () => say("Boots", "<p>Six pairs of rubber boots. All of them muddy. A farm starts at 5 in the morning.</p>") }] }),

    // ---------------------------------------------------------------- the city
    college: {
      from: "city", b: "college", W: 14, H: 10, door: 7, floor: "lino", wall: "#e6eaee", wainscot: "#2f4f6e",
      zones: [["check", 4.5, 4.5, 9.5, 10, ["#dcd6c8", "#2f4f6e"]]],
      win: [["b", 0.8, 3], ["b", 10.4, 12.6], ["l", 6, 8]],
      signs: [{ s: "b", a: 4, b: 10, z0: 76, z1: 92, col: "#2f4f6e", lines: ["MERCER FALLS TRADES COLLEGE"], tc: "#f4f1ea", size: 7 },
        { s: "b", a: 5.2, b: 8.8, z0: 38, z1: 72, col: "#f4f1ea", frame: "#2a2f36", lines: ["RED SEAL", "APPRENTICE", "TRAINING BLOCKS"], tc: "#2f4f6e", size: 6 },
        { s: "l", a: 1, b: 4.6, z0: 36, z1: 70, col: "#2f4a3a", frame: "#8c5a44", lines: ["TORQUE =", "FORCE x DISTANCE"], tc: "#e8f1e8", size: 6 }],
      decor: [() => [AI.counter(4, "#2f4f6e"), 5, 2.4, 4, 1], ["computerN", 5.2, 1.2, 1, 1], ["computerN", 7.6, 1.2, 1, 1],
        ...[[1.4, 1.6], [2.8, 1.6], [1.4, 3.2], [2.8, 3.2]].map(([x, y]) => ["schoolDesk", x, y, 1, 1]),
        ["engineStand", 11, 1, 1, 1], ["engineStand", 12.4, 1, 1, 1], ["workbench", 11, 3.4, 2, 1], ["liftPost", 11.4, 6, 0.4, 0.4], ["liftPost", 12.8, 6, 0.4, 0.4],
        () => [AI.sofa(2.3, "N", "grey"), 0.6, 7.6, 2.3, 1], ["plant", 3, 8.6, 1, 1], ["waterCooler", 13, 8.4, 1, 1]],
      spots: [{ id: "frontDesk", x: 7, y: 4.2, r: 1.4, label: "Front desk", verb: "training blocks and exams", use: useDoor("city", "college") }],
      npcs: [neighbour("Instructor Haddad", LOOK.b, 11.8, 4.8, ["Read the question twice. Then read the gauge twice.", "Every Red Seal tech started right where you are."], 8, 17)]
    },
    terminal: {
      from: "city", b: "terminal", W: 11, H: 7, door: 5.5, floor: "tile", wall: "#e9e5dc",
      win: [["l", 1, 3], ["l", 4, 6]],
      signs: [{ s: "b", a: 3.6, b: 7.4, z0: 46, z1: 90, col: "#2a2f36", frame: "#8a929c", lines: ["DEPARTURES", "FUNDY ROAD  8:00", "FUNDY ROAD  12:00", "FUNDY ROAD  17:00"], tc: "#f6d58e", size: 6 },
        { s: "b", a: 8, b: 10.4, z0: 70, z1: 84, col: "#c8553d", lines: ["TICKETS"], tc: "#f4f1ea", size: 7 }],
      decor: [() => [AI.counter(3, "#5d6b78"), 7.8, 1, 3, 1], ["register", 8.8, 1, 1, 1, false], ["pew", 1, 3.2, 3, 1], ["pew", 4.6, 3.2, 3, 1], ["pew", 1, 5, 3, 1], ["waterCooler", 0.1, 0.2, 1, 1], ["plant", 2.6, 0.1, 1, 1]],
      spots: [{ id: "tickets", x: 9.2, y: 2.6, r: 1.3, label: "Ticket counter", verb: "check the bus times", use: useDoor("city", "terminal") }]
    },
    dealer: {
      from: "city", b: "dealer", W: 13, H: 9, door: 6.5, floor: "tile", floorCol: ["#eef0f2", "#e2e5e8"], wall: "#f2f4f6",
      win: [["l", 1, 4, 20, 86], ["l", 5, 8, 20, 86]],
      signs: [{ s: "b", a: 1, b: 6, z0: 76, z1: 92, col: "#2f5d8c", lines: ["VALLEY MOTORS"], tc: "#f4f1ea", size: 8 }, { s: "b", a: 8.4, b: 12.4, z0: 70, z1: 84, col: "#2a2f36", lines: ["SERVICE"], tc: "#f6d58e", size: 7 }],
      decor: [["carBlue", 1.6, 2, 2, 1], ["carRed", 1.6, 5, 2, 1], ["desk", 5.4, 1, 2, 1], ["chairN", 5.9, 2, 1, 1, false], ["chairN", 6.6, 2, 1, 1, false],
        () => [AI.counter(4, "#2f5d8c"), 8.6, 2, 4, 1], ["computerN", 9, 0.6, 1, 1], ["computerN", 11.2, 0.6, 1, 1], () => [AI.sofa(1.6, "N", "leather"), 9.6, 5.6, 1.6, 1], ["plant", 12, 7.6, 1, 1], ["coffeeMaker", 7.6, 0.2, 1, 1]],
      spots: [{ id: "service", x: 10.6, y: 3.6, r: 1.4, label: "Service desk", verb: "look", use: () => say("Service desk", "<p>A wall of scan tools. A new car has more than 50 computers in it, all talking to each other.</p><p>The scan tool plugs into a socket under the dash and reads their trouble codes.</p>") }],
      npcs: [neighbour("Sales: Kim", LOOK.e, 4.6, 4.2, ["Just looking? Take your time.", "This one's a hybrid. The gas engine and the electric motor take turns."], 9, 18)]
    },
    diesel: {
      from: "city", b: "diesel", W: 13, H: 9, door: 10.5, floor: "concrete", wall: "#d9d4c8", wainscot: "#5d6b78",
      win: [["b", 8.6, 10.4], ["b", 11, 12.4]],
      signs: [{ s: "b", a: 0.8, b: 7.6, z0: 78, z1: 92, col: "#e0a23b", lines: ["MERCER DIESEL & HEAVY"], tc: "#1f2328", size: 7 },
        { s: "l", a: 6.1, b: 8.1, z0: 42, z1: 70, col: "#f6d58e", frame: "#2a2f36", lines: ["DIESEL:", "NO SPARK PLUGS.", "HEAT IGNITES"], tc: "#1f2328", size: 5 }],
      decor: [["bus@y", 1.4, 1, 1, 3], ["tractor@y", 4.6, 1.6, 1, 2], ["liftPost", 1, 4.4, 0.4, 0.4], ["liftPost", 3, 4.4, 0.4, 0.4],
        ["workbench", 8.6, 0, 2, 1], ["toolChest@y", 10.8, 0, 1, 1], ["oilDrum", 12, 0.2, 1, 1], ["oilDrum", 12, 1.2, 1, 1], ["tireStack", 6.6, 6.8, 1, 1], ["tireStack", 7.6, 6.8, 1, 1], ["engineDisplay", 9.6, 4, 1, 1]],
      spots: [{ id: "engine", x: 10.1, y: 5.4, r: 1, label: "Diesel engine", verb: "look", use: () => say("A diesel engine", "<p>A diesel squeezes air so hard it gets hot enough to light the fuel. No spark plugs.</p><p>That's why diesels are so heavy: everything has to hold that pressure.</p>") }],
      npcs: [neighbour("Big Lou", LOOK.f, 7, 4.6, ["Torque wrench, not your arm. These bolts have a number.", "A bus engine goes a million kilometres if you change the oil."], 7, 17)]
    },
    warehouse: {
      from: "city", b: "warehouse", W: 12, H: 9, door: 8, floor: "concrete", wall: "#d6d2c8", h: 112,
      win: [["b", 9, 11, 70, 96]],
      signs: [{ s: "b", a: 0.6, b: 6, z0: 86, z1: 100, col: "#3f6e8c", lines: ["PARTS WAREHOUSE"], tc: "#f4f1ea", size: 7 }],
      decor: [() => [AI.shelf(4, null, "boxes", 11), 0.4, 0, 4, 1], () => [AI.shelf(4, null, "boxes", 12), 4.6, 0, 4, 1], () => [AI.shelf(4, "#c8553d", "filters", 13), 1, 2.4, 4, 1],
        () => [AI.shelf(4, "#c8553d", "oil", 14), 1, 4.4, 4, 1], () => [AI.shelf(4, null, "boxes", 15), 6, 2.4, 4, 1], () => [AI.shelf(4, "#c8553d", "batteries", 16), 6, 4.4, 4, 1],
        ["crate", 0.2, 6.8, 1, 1], ["crate", 1.2, 6.8, 1, 1], ["crate", 0.7, 7.6, 1, 1], ["tireStack", 10.6, 0.2, 1, 1], () => [AI.counter(2, "#5d6b78"), 9.6, 6, 2, 1], ["computer", 10, 7, 1, 1, false]],
      spots: [{ id: "desk", x: 10.4, y: 5.4, r: 1.2, label: "Order desk", verb: "look", use: () => say("Order desk", "<p>Garages order here in bulk for less. Dot at Bayside Parts gets her stock from here.</p><p>Every part has a number. The number is what you order, not the name.</p>") }]
    },
    towerA: {
      from: "city", b: "towerA", W: 8, H: 6, door: 4, floor: "tile", wall: "#e6e0d6",
      signs: [{ s: "b", a: 0.6, b: 3, z0: 30, z1: 64, col: "#8a929c", frame: "#5d6b78" }, { s: "b", a: 4.6, b: 5.6, z0: 0, z1: 66, col: "#b9bec4", frame: "#8a929c" }, { s: "b", a: 4.6, b: 5.6, z0: 70, z1: 78, col: "#2a2f36", lines: ["OUT OF ORDER"], tc: "#f6d58e", size: 4 }],
      decor: [["plant", 7, 0.2, 1, 1], () => [AI.sofa(2, "E", "mustard"), 0.1, 2, 1, 2], ["lampIn", 0.1, 4.2, 1, 1, false]],
      spots: [{ id: "lift", x: 5.1, y: 1.1, r: 1, label: "Elevator", verb: "look", use: () => say("Elevator", "<p>Out of order. A sign says the repair tech comes Thursday.</p><p>Elevator mechanic is a trade too, and it pays well.</p>") }],
      npcs: [neighbour("Mr. Osei", LOOK.c, 2.6, 3.6, ["Six floors and the elevator's out. Good exercise, I guess."])]
    },
    towerB: {
      from: "city", b: "towerB", W: 8, H: 6, door: 4, floor: "tile", floorCol: ["#d8dde2", "#ccd2d8"], wall: "#eef0f2",
      win: [["l", 1, 3, 20, 80]],
      signs: [{ s: "b", a: 1, b: 4, z0: 70, z1: 84, col: "#2a2f36", lines: ["OFFICES  FLOORS 2-9"], tc: "#f4f1ea", size: 5 }],
      decor: [() => [AI.counter(3, "#5d6b78"), 3.6, 1.2, 3, 1], ["computerN", 4.2, 0.2, 1, 1], ["waterCooler", 7, 0.2, 1, 1], ["plant", 0.1, 0.2, 1, 1], ["armchairE", 0.3, 4, 1, 1]],
      spots: [], npcs: [neighbour("Reception", LOOK.a, 3, 1.8, ["Sign in, please. Who are you here to see?", "Nobody fixes the photocopier. Could you look at it? Kidding."], 8, 17)]
    },
    towerC: {
      from: "city", b: "towerC", W: 8, H: 6, door: 4, floor: "tile", floorCol: ["#e6dccf", "#d9cfc0"], wall: "#ece6dc",
      signs: [{ s: "b", a: 0.6, b: 3, z0: 30, z1: 64, col: "#8a929c", frame: "#5d6b78" }, { s: "b", a: 4.6, b: 5.6, z0: 0, z1: 66, col: "#b9bec4", frame: "#8a929c" }],
      decor: [["plant", 7, 0.2, 1, 1], ["bookshelf@y", 0, 2, 1, 1], () => [AI.sofa(1, "E", "red"), 0.3, 3.4, 1, 1], ["tireStack", 7, 4, 1, 1]],
      spots: [{ id: "bikes", x: 6.6, y: 4.6, r: 1, label: "Bike room", verb: "look", use: () => say("Bike room", "<p>Three bikes with flat tires. A pump on the wall, with no head. Nobody's fixed it in years.</p>") }]
    },
    cafe: {
      from: "city", b: "cafe", W: 8, H: 6, door: 4, floor: "wood", floorCol: "#8c6a4c", wall: "#efe0c8", wainscot: "#2f7d6d",
      win: [["l", 1, 3], ["b", 5.6, 7]],
      signs: [{ s: "b", a: 0.6, b: 4.6, z0: 50, z1: 92, col: "#2a2f36", frame: "#c9a96a", lines: ["CORNER CAFE", "TEA  3", "SANDWICH  7", "SOUP  10"], tc: "#f4f1ea", size: 6 }],
      decor: [() => [AI.counter(4, "#2f7d6d"), 0.8, 1, 4, 1], ["coffeeMaker", 1, 0, 1, 1], ["pieCase", 2.4, 0, 1, 1], ["tableRound", 5.6, 2.6, 1, 1], ["chairB", 4.8, 2.6, 1, 1, false], ["chairW", 6.4, 2.6, 1, 1, false],
        ["tableRound", 1.6, 4, 1, 1], ["chairB", 0.8, 4, 1, 1, false], ["plant", 7, 4.6, 1, 1]],
      spots: [{ id: "counter", x: 2.8, y: 2.6, r: 1.3, label: "The counter", verb: "order food", use: useDoor("city", "cafe") }]
    },

    // ---------------------------------------------------------------- the speedway
    pit: {
      from: "speedway", b: "pitGarage", W: 14, H: 6, door: 2, floor: "concrete", floorCol: "#b4b8bd", wall: "#e2e5e8", wainscot: "#c8553d",
      signs: [{ s: "b", a: 3, b: 9, z0: 76, z1: 90, col: "#2a2f36", lines: ["PIT GARAGE 1"], tc: "#f6d58e", size: 7 },
        { s: "b", a: 9.6, b: 12.4, z0: 32, z1: 80, col: "#f4f1ea", frame: "#2a2f36", lines: ["SETUP SHEET", "TIRES", "GEARING", "BRAKES", "SPRINGS"], tc: "#2a2f36", size: 5 }],
      decor: [["workbench", 0.4, 0, 2, 1], ["toolChest@y", 2.6, 0, 1, 1], ["tireStack", 4, 0.2, 1, 1], ["tireStack", 5, 0.2, 1, 1], ["tireStack", 4, 1.2, 1, 1],
        ["engineStand", 7, 1, 1, 1], ["liftPost", 6.4, 3.2, 0.4, 0.4], ["liftPost", 9.4, 3.2, 0.4, 0.4], ["oilDrum", 13, 0.2, 1, 1], ["compressor", 0, 3, 1, 1]],
      spots: [{ id: "setup", x: 11, y: 1.6, r: 1.5, label: () => (FRG.Race ? FRG.Race.carLabel() : "Your race car"), verb: "plan the setup", use: () => FRG.Race.pit() }]
    },
    raceOffice: {
      from: "speedway", b: "raceOffice", W: 9, H: 6, door: 4.5, floor: "tile", wall: "#f2f0ea",
      win: [["l", 1, 2.6], ["l", 3.4, 5]],
      signs: [{ s: "b", a: 0.6, b: 4.4, z0: 44, z1: 86, col: "#2a2f36", frame: "#c8553d", lines: ["RESULTS", "LAP RECORDS", "SERIES POINTS"], tc: "#f6d58e", size: 6 },
        { s: "b", a: 5.4, b: 8, z0: 70, z1: 84, col: "#c8553d", lines: ["RACE OFFICE"], tc: "#f4f1ea", size: 7 }],
      decor: [() => [AI.counter(3, "#c8553d"), 5.4, 1.2, 3, 1], ["computerN", 6, 0.1, 1, 1], ["fileCabinet@y", 8, 0.1, 1, 1], ["flagIn", 4.6, 0.1, 1, 1], ["tableSq", 1.4, 3.4, 1, 1], ["chair", 1.4, 2.6, 1, 1, false]],
      spots: [{ id: "office", x: 6.9, y: 2.8, r: 1.4, label: "Race office", verb: "sign up and see results", use: () => FRG.Race.office() }],
      npcs: [neighbour("Race steward", LOOK.b, 4.8, 2, ["Sign up at the counter. Bring a helmet.", "Blue flag means let the faster car by."], 8, 20)]
    },
    dyno: {
      from: "speedway", b: "dynoShed", W: 7, H: 6, door: 3, floor: "concrete", floorCol: "#9aa1a8", wall: "#c9ced3",
      signs: [{ s: "b", a: 0.4, b: 3, z0: 70, z1: 84, col: "#2a2f36", lines: ["DYNO"], tc: "#f6d58e", size: 7 }, { s: "l", a: 0.6, b: 2.4, z0: 40, z1: 66, col: "#1f2328", frame: "#8a929c", lines: ["POWER", "TORQUE"], tc: "#e0a23b", size: 6 }],
      decor: [["dynoRollers", 2.4, 0.4, 2, 3], ["computer", 5.4, 0.2, 1, 1], ["toolChest", 0, 3.2, 1, 1]],
      spots: [{ id: "dyno", x: 3.4, y: 4.1, r: 1.3, label: "Dyno", verb: "test your engine's power", use: () => FRG.Race.dyno() }]
    }
  };

  // the speedway's paddock buildings become real buildings with doors
  (function speedway() {
    const S = FRG.Maps.speedway;
    S.buildings = [
      { id: "pitGarage", name: "Pit garage", sprite: "pitGarage", x: 4, y: 53, w: 8, d: 2.5, door: [5, 56.05] },
      { id: "raceOffice", name: "Race office", sprite: "raceOffice", x: 25, y: 53, w: 4, d: 2.5, door: [27, 56.05] },
      { id: "dynoShed", name: "Dyno shed", sprite: "dynoShed", x: 32, y: 53, w: 3, d: 2.5, door: [33.25, 56.05] }
    ];
    const old = S.decor;
    S.decor = () => old().filter((o) => !["pitGarage", "raceOffice", "dynoShed"].includes(o.sprite) || (o.sprite === "pitGarage" && o.x > 10));
    S.spots = S.spots.filter((s) => s.id !== "raceOffice" && s.id !== "dyno");
  })();

  for (const [id, s] of Object.entries(ROOMS)) FRG.Maps["in_" + id] = room(id, s);

  const outside = (mapId) => (FRG.Maps[mapId] && FRG.Maps[mapId].inside) || mapId;
  const building = (mapId) => { const M = FRG.Maps[mapId]; return M && M.inside ? inB(M.inside, M.building) : null; };
  // shut(mapId): why you can't go in right now (a plain sentence), or null. A room's hours are [open, close] in hours.
  function shut(mapId) {
    const M = FRG.Maps[mapId]; if (!M || !M.hours) return null;
    const [a, b] = M.hours, h = hour();
    if (h >= a && h < b) return null;
    const t = (x) => (x === 12 ? "12 noon" : x > 12 ? (x - 12) + " PM" : x + " AM");
    if (M.asleep) return `The lights are off and nobody answers. Come back after ${t(a)}.`;
    return `${M.name} is locked. It's open ${t(a)} to ${t(b)}.`;
  }
  return { ROOMS, outside, building, LOOK, shut };
})();
