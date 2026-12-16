window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * The roads between places, for when you have something to ride or drive (FRG.Roads takes you onto them).
 * You can't get off or out on these maps: ride on to the other end.
 *
 *   hwy     Route 2: Fundy Road (east end of Main Street) to Mercer Falls. The car only. Past a lake, fields and a farm.
 *   shore   Shore Road to Coldwell Dairy: a paved country road (any ride) and a gravel trail along the bay (bikes).
 *           A creek runs down to the bay under two bridges.
 *   log     The old logging road to the back country: the dirt bike only. Packed dirt, jumps and a stony ford.
 *
 * Each map is built from a spec by corridor(): ways (smooth winding curves through control points, see smooth()),
 * water, fields and scenery. Map fields used elsewhere:
 *   transit: true             no getting off (FRG.Game) and exits you ride into carry you through
 *   rides                     what can use the road
 *   scale                     real km per km you ride here: gas, charge (FRG.EV) go by the real distance
 *   minPerTile                extra game minutes per tile, so the whole trip takes about as long as the real one
 *   starts[from][ride]        where you start: [x, y, heading]
 *   tangent(x, y, h)          the road's direction near (x, y), the way closest to heading h (the car's lane help)
 */
(function () {
  const I = FRG.Iso, A = FRG.Art;
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  const lineDist = (x, y, pts) => { let d = 99; for (let i = 1; i < pts.length; i++) d = Math.min(d, distSeg(x, y, pts[i - 1], pts[i])); return d; };
  const length = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  // a smooth winding line through control points (Catmull-Rom), as short straight pieces. The first and last
  // control points only set the direction at the ends (put them off the map, in line with the road's ends).
  function smooth(C, step) {
    const out = [];
    for (let i = 1; i < C.length - 2; i++) {
      const [p0, p1, p2, p3] = [C[i - 1], C[i], C[i + 1], C[i + 2]];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (step || 0.6)));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(C[C.length - 2].slice());
    return out;
  }
  // the lane on the right of a path (off tiles to the side), run on past both ends so cars come and go out of sight
  function lane(pts, off, ext) {
    const n = pts.length;
    const out = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [p[0] - dy / l * off, p[1] + dx / l * off];
    });
    const e = (p, q, k) => { const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * k, p[1] + dy / l * k]; };
    out.unshift(e(out[0], out[1], ext)); out.push(e(out[n], out[n - 1], ext));
    return out;
  }
  // dashed centre line along a path
  function centre(c, pts, dash, col) {
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < l; t += 0.1) { const s = (run + t) % 2; if (s < 0.1 && run + t > 1.5) { const f0 = t / l, f1 = Math.min(1, (t + 0.6) / l); dash(c, a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, col); } }
      run += l;
    }
  }

  // a green road sign with white words (flat to the screen, so the words read)
  function sign(name, lines) {
    A.MAKERS[name] = () => I.sprite(1, 1, 64, (c, P) => {
      for (const y of [0.3, 0.7]) { const a = P(0.5, y, 0), b = P(0.5, y, 44); c.strokeStyle = "#6c737b"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      const [mx, my] = P(0.5, 0.5, 52), w = 58, h = 12 + lines.length * 11;
      c.fillStyle = "#2f6e4a"; c.fillRect(mx - w / 2, my - h / 2, w, h);
      c.strokeStyle = "#e9efe9"; c.lineWidth = 1.5; c.strokeRect(mx - w / 2 + 2, my - h / 2 + 2, w - 4, h - 4);
      c.fillStyle = "#f4f7f4"; c.font = "700 9px Archivo, Arial"; c.textAlign = "center";
      // long words are drawn narrower so they stay inside the white border
      lines.forEach((t, i) => { const tw = c.measureText(t).width, k = Math.min(1, (w - 10) / tw); c.save(); c.translate(mx, my - h / 2 + 15 + i * 11); c.scale(k, 1); c.fillText(t, 0, 0); c.restore(); });
    });
  }
  sign("signCity", ["Mercer Falls", "40 km"]);
  sign("signFundy", ["Fundy Road", "40 km"]);
  sign("signDairy", ["Coldwell", "Dairy"]);
  sign("signTown", ["Fundy Road", "6 km"]);
  sign("signBack", ["Logging road", "Use at own risk"]);

  /* ------------------------------------------------------------------ the builder */
  function corridor(S) {
    const N = S.N, R = rng(S.seed), G = new Array(N * N);
    // ground, worked out once (it's asked for on every step you take)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      let g = S.base ? S.base(x, y) : null;
      const water = g === "water";
      for (const w of S.ways) {
        const d = lineDist(cx, cy, w.pts);
        if (d < w.half) { g = water ? "plank" : (w.rough ? w.rough(x, y) : null) || w.g; break; }
        if (w.shoulder && d < w.half + 1 && !water && g !== w.g) g = w.shoulder;
      }
      if (!g) for (const f of S.fields || []) if (x >= f[0] && x <= f[2] && y >= f[1] && y <= f[3]) { g = f[4]; break; }
      G[y * N + x] = g || "grass";
    }
    const ground = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? "woods" : G[y * N + x]);
    const near = (x, y) => { let d = 99; for (const w of S.ways) d = Math.min(d, lineDist(x + 0.5, y + 0.5, w.pts) - w.half); return d; };

    function decor() {
      const out = [], taken = new Set(), key = (x, y) => x + "," + y;
      const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < Math.ceil(w || 1); i++) for (let j = 0; j < Math.ceil(d || 1); j++) taken.add(key(Math.floor(x) + i, Math.floor(y) + j)); };
      if (S.decor) S.decor(put, ground);
      // woods: thick away from the road, thin beside it; nothing on the road or its verge
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (taken.has(key(x, y)) || ground(x, y) !== "grass") continue;
        const d = near(x, y);
        if (d < 1.4) continue;
        const p = d < 3 ? S.trees * 0.35 : S.trees;
        const r = R();
        if (r < p) { const k = R(); put(k < S.pine ? "pine" : k < S.pine + 0.15 ? "birch" : k < S.pine + 0.3 ? "mapleRed" : k < S.pine + 0.42 ? "mapleOrange" : "bush", x, y, 1, 1, k < S.pine + 0.42); }
        else if (r < p + 0.02) put(R() < 0.5 ? "rock" : "stump", x, y, 1, 1, false);
      }
      return out;
    }
    const main = S.ways[0].pts, L = length(main);
    // the direction of the nearest piece of road, turned to be closest to heading h
    function tangent(x, y, h) {
      let best = 99, ang = null;
      for (const w of S.ways) for (let i = 1; i < w.pts.length; i++) {
        const d = distSeg(x, y, w.pts[i - 1], w.pts[i]);
        if (d < best) { best = d; ang = Math.atan2(w.pts[i][1] - w.pts[i - 1][1], w.pts[i][0] - w.pts[i - 1][0]); }
      }
      if (ang == null || best > 3) return null;
      let dd = Math.atan2(Math.sin(ang - h), Math.cos(ang - h));
      return Math.abs(dd) > Math.PI / 2 ? ang + Math.PI : ang;
    }
    const M = {
      id: S.id, name: S.name, W: N, H: N, outdoor: true, bg: S.bg || "#3f6b39",
      ground, edge: S.edge || (() => "woods"), paint: S.paint ? (c, P, dash) => S.paint(c, P, dash, lane) : null,
      buildings: [], decor, life: S.life || {}, looks: S.looks,
      spots: [], npcs: [], exits: S.exits, spawn: S.spawn,
      transit: true, rides: S.rides, scale: S.km / (L * 0.05), minPerTile: S.minutes / L, starts: {},
      stopMsg: S.stopMsg, waterDist: S.waterDist, tangent, ways: S.ways
    };
    // where you start: [way, "a" (its first end) or "b", tiles in from the end, sideways (+ = the right lane)]
    for (const [from, rides] of Object.entries(S.starts)) {
      M.starts[from] = {};
      for (const [ride, [wi, end, dist, off]] of Object.entries(rides)) {
        const pts = end === "a" ? S.ways[wi].pts : S.ways[wi].pts.slice().reverse();
        let k = 1, left = dist;
        while (k < pts.length - 1 && Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) < left) { left -= Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); k++; }
        const a = pts[k - 1], b = pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
        M.starts[from][ride] = [a[0] + ux * left - uy * off, a[1] + uy * left + ux * off, Math.atan2(uy, ux)];
      }
    }
    const first = Object.values(Object.values(M.starts)[0])[0];
    M.spawn = [first[0], first[1]];
    FRG.Maps[S.id] = M;
    return M;
  }

  /* ------------------------------------------------------------------ Route 2 */
  // a four-tile road (a wide lane each way) with a gravel shoulder, winding past fields, a farm and a lake
  const HWY = smooth([[-4, 48], [0, 48], [7, 48], [14, 44], [16, 37], [11, 31], [7, 24], [9, 16], [16, 10], [25, 8], [33, 10], [37, 16], [37, 23], [42, 28], [48, 32], [50, 38], [53, 43], [56, 44], [60, 44]]);
  const LAKE = (x, y) => Math.hypot((x + 0.5 - 27) / 6.5, (y + 0.5 - 36) / 5);
  corridor({
    id: "hwy", name: "Route 2", N: 56, seed: 4040, trees: 0.42, pine: 0.5, bg: "#47723e",
    ways: [{ pts: HWY, half: 1.6, g: "road", shoulder: "gravel" }],
    base: (x, y) => { const k = LAKE(x, y); return k < 1 ? "water" : k < 1.18 ? "sand" : null; },
    fields: [[22, 15, 31, 21, "lawn"], [1, 36, 8, 42, "hay"], [38, 35, 44, 42, "hay"], [15, 19, 20, 27, "hay"], [40, 13, 46, 19, "gravel"]],
    decor: (put) => {
      // fences round the pasture, and the herd
      for (let x = 21; x <= 32; x++) { put("fenceX", x, 14, 1, 1); put("fenceX", x, 22, 1, 1); }
      for (let y = 15; y <= 21; y++) { put("fenceY", 21, y, 1, 1); put("fenceY", 32, y, 1, 1); }
      for (const [x, y] of [[23, 16], [26, 18], [29, 16], [24, 20], [30, 20]]) put("cow" + (x % 2 ? "" : "@y"), x, y);
      for (const [x, y] of [[2, 37], [6, 38], [3, 41], [40, 36], [43, 38], [41, 41], [16, 21], [19, 25]]) put("hayBale", x, y);
      // a farm by the road, and a lake with reeds
      put("barn", 41, 14, 4, 3); put("silo", 45, 14); put("tractor", 41, 18, 2, 1);
      for (const [x, y] of [[21, 34], [21, 37], [33, 33], [32, 39], [26, 41]]) put("reeds", x, y, 1, 1, false);
      put("signCity", 3, 44); put("signFundy", 52, 47);
    },
    paint: (c, P, dash) => centre(c, HWY, dash, "#e9c84a"),
    life: { birds: true },
    rides: ["ev"], km: 40, minutes: 22,
    stopMsg: "No stopping on the highway. Drive on to Mercer Falls or back to Fundy Road.",
    exits: [
      { x: 0.6, y: 48, r: 1.8, to: "fundy", at: [44.5, 20], h: Math.PI, label: "Fundy Road", verb: "drive into town" },
      { x: 55.4, y: 43.9, r: 1.8, to: "city", at: [3, 25.2], h: 0, label: "Mercer Falls", verb: "drive into the city" }
    ],
    starts: { fundy: { ev: [0, "a", 2.6, 1] }, city: { ev: [0, "b", 2.6, 1] } }
  });

  /* ------------------------------------------------------------------ Shore Road and the shore trail */
  const SROAD = smooth([[48, 29], [44, 29], [38, 28], [34, 24], [33, 18], [28, 15], [22, 12], [16, 11], [12, 14], [11, 20], [7, 24], [2, 25], [0, 25], [-4, 25]]);
  const STRAIL = smooth([[48, 34.5], [44, 34.5], [36, 33.8], [28, 34.5], [20, 33.5], [12, 32.8], [6, 31], [2, 29.5], [0, 29.5], [-4, 29.5]]);
  corridor({
    id: "shore", name: "Shore Road", N: 44, seed: 606, trees: 0.4, pine: 0.45, bg: "#47723e",
    ways: [{ pts: SROAD, half: 1.6, g: "road", shoulder: "gravel" }, { pts: STRAIL, half: 1.05, g: "gravel" }],
    base: (x, y) => (y >= 39 ? "water" : y >= 37 ? "mud" : y === 36 ? "sand" : x === 28 ? "water" : null),
    edge: (x, y) => (y >= 39 ? "water" : "woods"),
    fields: [[16, 16, 21, 22, "hay"], [37, 8, 42, 16, "lawn"], [26, 22, 30, 26, "hay"], [38, 18, 43, 24, "lawn"]],
    decor: (put) => {
      for (let x = 37; x <= 42; x++) { put("fenceX", x, 7, 1, 1); put("fenceX", x, 17, 1, 1); }
      for (let y = 8; y <= 16; y++) put("fenceY", 36, y, 1, 1);
      for (const [x, y] of [[37, 9], [40, 11], [38, 14], [41, 15]]) put("cow" + (x % 2 ? "" : "@y"), x, y);
      for (const [x, y] of [[17, 17], [19, 20], [20, 17], [27, 23], [29, 25]]) put("hayBale", x, y);
      put("houseC", 39, 19, 3, 3); put("appleTree", 43, 20); put("appleTree", 43, 23);
      for (let x = 1; x < 43; x += 3) if (x !== 28) put("reeds", x, 36, 1, 1, false);
      put("bench", 24, 36, 1, 1, false); put("rock", 12, 36, 1, 1, false); put("rock", 36, 36, 1, 1, false);
      put("signDairy", 40, 25); put("signTown", 2, 21); put("trailSign", 41, 32);
    },
    paint: (c, P, dash) => centre(c, SROAD, dash, "#e9c84a"),
    life: { gulls: [[10, 41, 3], [24, 42, 2.6], [36, 40, 2.2]], boats: [{ sprites: ["boatBlue@y", "boatGreen@y", "boat@y", "boatSail@y"], y: 42.5, x0: -4, x1: 48, speed: 0.5 }], birds: true },
    rides: ["ev", "bike", "dirt"], km: 6, minutes: 6,
    stopMsg: "Keep going. You can stop at the farm or back in town.",
    exits: [
      { x: 43.4, y: 29, r: 1.8, to: "fundy", at: [3, 36.5], h: 0, label: "Fundy Road", verb: "ride into town" },
      { x: 43.4, y: 34.5, r: 1.4, to: "fundy", at: [3, 36.5], h: 0, label: "Fundy Road", verb: "ride into town" },
      { x: 0.6, y: 25, r: 1.8, to: "farm", at: [32.6, 22.5], h: Math.PI, label: "Coldwell Dairy", verb: "ride to the farm" },
      { x: 0.6, y: 29.5, r: 1.4, to: "farm", at: [32.6, 22.5], h: Math.PI, label: "Coldwell Dairy", verb: "ride to the farm" }
    ],
    starts: {
      fundy: { ev: [0, "a", 2.6, 1], bike: [1, "a", 2.4, 0], dirt: [1, "a", 2.4, 0], walk: [1, "a", 2.4, 0] },
      farm: { ev: [0, "b", 2.6, 1], bike: [1, "b", 2.4, 0], dirt: [1, "b", 2.4, 0], walk: [1, "b", 2.4, 0] }
    },
    waterDist: (p) => Math.max(0, 39 - p.y)
  });

  /* ------------------------------------------------------------------ the old logging road */
  const LOG = smooth([[22.5, 48], [22.5, 44], [21, 38], [16, 34], [13, 28], [8, 25], [6, 19], [9, 15], [16, 14.5], [19, 8], [25, 6], [30, 9], [31, 15], [35, 19], [39, 14], [38.5, 6], [38.5, 0], [38.5, -4]]);
  // no mud holes or loose rock on the road itself: it's an easy run up to the jumps (rough ground is off the road)
  corridor({
    id: "log", name: "The Old Logging Road", N: 44, seed: 1901, trees: 0.66, pine: 0.62,
    ways: [{ pts: LOG, half: 1.1, g: "dirt" }],
    base: (x, y) => (y === 11 ? "water" : null),
    decor: (put, ground) => {
      put("signBack", 24, 41);
      for (const [x, y] of [[19, 31], [3, 27], [21, 14], [26, 15]]) put("logPile", x, y, 2, 1);
      for (const [x, y] of [[17, 27], [2, 17], [27, 2], [36, 23], [25, 37]]) put("boulder", x, y);
      for (let x = 0; x < 44; x += 2) if (ground(x, 10) === "grass") put("reeds", x, 10, 1, 1, false);
    },
    // tire ruts along the road
    paint: (c, P) => {
      c.strokeStyle = "rgba(70,45,25,.25)"; c.lineWidth = 1.5;
      for (const off of [-0.35, 0.35]) { c.beginPath(); lane(LOG, off, 0).forEach(([x, y], i) => { const [px, py] = P(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); }
    },
    life: { birds: true },
    rides: ["dirt"], km: 8, minutes: 10,
    stopMsg: "Not here: it's a long walk back. Ride on to the back country or back to town.",
    exits: [
      { x: 22.5, y: 43.4, r: 1.3, to: "fundy", at: [12.5, 3], h: Math.PI / 2, label: "Fundy Road", verb: "ride into town" },
      { x: 38.5, y: 0.6, r: 1.3, to: "back", at: [24.5, 45], h: -Math.PI / 2, label: "The back country", verb: "ride on" }
    ],
    starts: { fundy: { dirt: [0, "a", 2.4, 0] }, back: { dirt: [0, "b", 2.4, 0] } }
  });
  // the stream turns to a ford where the road crosses it (not a bridge)
  const LM = FRG.Maps.log, lg = LM.ground;
  // dirt jumps along the logging road (see FRG.Maps.back): x, y, sprite, kick
  LM.jumps = [[18.6, 36.2, "logJump@y", 1], [12.5, 14.8, "logJump", 1], [27.5, 7.6, "jumpMound", 1], [38.7, 10.5, "logJump@y", 1.2]]
    .map(([x, y, sprite, kick]) => ({ x, y, r: 0.55, sprite, kick }));
  const ld = LM.decor;
  LM.decor = () => ld().concat(LM.jumps.map((j) => ({ sprite: j.sprite, x: j.x - 0.5, y: j.y - 0.5, w: 1, d: 1, block: false })));
  LM.ground = (x, y) => { const g = lg(x, y); return g === "plank" ? "gravel" : g; };
})();

/**
 * FRG.Roads: getting onto the roads between places.
 *   take(exit)    an exit with a road ({ road, from }): on something that can use it, starts you on the road;
 *                 on foot it lets an exit with a "to" work as before. Returns true if it dealt with it.
 *   allowed(id)   can what you're on use this road?
 *   stuck()       true (and a message) on a road, where you can't get off
 */
FRG.Roads = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state;
  const ride = () => (st().riding ? st().ride : null);
  const NO = {
    hwy: { walk: "Route 2 to Mercer Falls. It's an hour away: take the bus from Main Street.", bike: "Bikes aren't allowed on the highway. Take the bus.", dirt: "Your dirt bike isn't road legal. Take the bus." },
    log: { walk: "Too rough and too far to walk.", bike: "Too rough for a bicycle. You need the dirt bike.", ev: "Way too rough for a car." },
    shore: {}
  };
  const allowed = (id) => { const r = ride(); return !!r && FRG.Maps[id].rides.includes(r); };
  function take(ex) {
    const id = ex.road, r = ride();
    // on foot: a road you can walk (it has a walking start, like the shore trail) takes you along it too
    if (!r) {
      if (FRG.Maps[id].starts[ex.from] && FRG.Maps[id].starts[ex.from].walk) { go(id, ex.from); return true; }
      if (ex.to) return false; G().toast(NO[id].walk || "Too far to walk."); return true;
    }
    if (!FRG.Maps[id].rides.includes(r)) { G().toast(NO[id][r] || "You can't take that this way."); return true; }
    if (FRG.Storm && FRG.Storm.active() && !FRG.Storm.roadsOpen()) { G().toast("The road is snowed in. The plow has to go through first.", "bad"); return true; }
    go(id, ex.from);
    return true;
  }
  function go(id, from) {
    const M = FRG.Maps[id], s = (M.starts[from] || {})[ride() || "walk"] || [M.spawn[0], M.spawn[1], 0];
    G().goMap(id, [s[0], s[1]]);
    G().player.h = s[2];
    G().toast(ride() ? `${M.name}. No stopping here: ride on to the end.` : `${M.name}. Follow the trail along the shore.`);
  }
  function stuck() {
    const M = FRG.World.map();
    if (!M || !M.transit) return false;
    G().toast(M.stopMsg || "No stopping here.");
    return true;
  }
  return { take, go, allowed, stuck };
})();
