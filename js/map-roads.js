window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * The roads between places, for when you have something to ride or drive (FRG.Roads takes you onto them).
 * You can't get off or out on these maps: ride on to the other end.
 *
 *   hwy     Route 2: Fundy Road (east end of Main Street) to Mercer Falls. The car only. Past a lake, fields and a farm.
 *   shore   Shore Road to Coldwell Dairy: a paved country road (any ride) and a gravel trail along the bay (bikes).
 *           A creek runs down to the bay under two bridges.
 *   log     The old logging road to the back country: the dirt bike only. Mud holes, rock and three stream crossings.
 *
 * Each map is built from a spec by corridor(): ways (straight pieces along x or y, so cars and signs line up with the
 * tiles), water, fields and scenery. Map fields used elsewhere:
 *   transit: true             no getting off (FRG.Game) and exits you ride into carry you through
 *   rides                     what can use the road
 *   scale                     real km per km you ride here: gas, charge (FRG.EV) go by the real distance
 *   minPerTile                extra game minutes per tile, so the whole trip takes about as long as the real one
 *   starts[from][ride]        where you start: [x, y, heading]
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
  // the lane on the right of a path along x and y: each corner moves by both segments' sideways step
  function lane(pts, off, ext) {
    const n = pts.length, dir = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    const out = pts.map((p, i) => {
      const d1 = i > 0 ? dir(pts[i - 1], p) : null, d2 = i < n - 1 ? dir(p, pts[i + 1]) : null;
      let x = p[0], y = p[1];
      for (const d of [d1, d2]) if (d) { x += -d[1] * off; y += d[0] * off; }
      if (d1 && d2 && d1[0] === d2[0] && d1[1] === d2[1]) { x -= -d1[1] * off; y -= d1[0] * off; }
      return [x, y];
    });
    // run on past both ends, off the map, so cars come and go out of sight
    const d0 = dir(pts[0], pts[1]), dn = dir(pts[n - 2], pts[n - 1]);
    out[0] = [out[0][0] - d0[0] * ext, out[0][1] - d0[1] * ext];
    out[n - 1] = [out[n - 1][0] + dn[0] * ext, out[n - 1][1] + dn[1] * ext];
    return out;
  }

  // a green road sign with white words (flat to the screen, so the words read)
  function sign(name, lines) {
    A.MAKERS[name] = () => I.sprite(1, 1, 64, (c, P) => {
      for (const y of [0.3, 0.7]) { const a = P(0.5, y, 0), b = P(0.5, y, 44); c.strokeStyle = "#6c737b"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      const [mx, my] = P(0.5, 0.5, 52), w = 58, h = 12 + lines.length * 11;
      c.fillStyle = "#2f6e4a"; c.fillRect(mx - w / 2, my - h / 2, w, h);
      c.strokeStyle = "#e9efe9"; c.lineWidth = 1.5; c.strokeRect(mx - w / 2 + 2, my - h / 2 + 2, w - 4, h - 4);
      c.fillStyle = "#f4f7f4"; c.font = "700 9px Archivo, Arial"; c.textAlign = "center";
      lines.forEach((t, i) => c.fillText(t, mx, my - h / 2 + 15 + i * 11));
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
        if (w.shoulder && d < w.half + 0.9 && !water && g !== w.g) g = w.shoulder;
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
    const M = {
      id: S.id, name: S.name, W: N, H: N, outdoor: true, bg: S.bg || "#3f6b39",
      ground, edge: S.edge || (() => "woods"), paint: S.paint ? (c, P, dash) => S.paint(c, P, dash, lane) : null,
      buildings: [], decor, life: S.life || {}, looks: S.looks,
      spots: [], npcs: [], exits: S.exits, spawn: S.spawn,
      transit: true, rides: S.rides, scale: S.km / (L * 0.05), minPerTile: S.minutes / L, starts: S.starts,
      stopMsg: S.stopMsg, waterDist: S.waterDist
    };
    FRG.Maps[S.id] = M;
    return M;
  }

  /* ------------------------------------------------------------------ Route 2 */
  // the centre line runs on tile edges, so the road is two lanes wide (one each way)
  const HWY = [[0, 48], [14, 48], [14, 36], [6, 36], [6, 20], [20, 20], [20, 8], [36, 8], [36, 26], [48, 26], [48, 44], [56, 44]];
  const LAKE = (x, y) => Math.hypot((x + 0.5 - 27) / 6.5, (y + 0.5 - 36) / 5);
  corridor({
    id: "hwy", name: "Route 2", N: 56, seed: 4040, trees: 0.42, pine: 0.5, bg: "#47723e",
    ways: [{ pts: HWY, half: 1, g: "road", shoulder: "gravel" }],
    base: (x, y) => { const k = LAKE(x, y); return k < 1 ? "water" : k < 1.18 ? "sand" : null; },
    fields: [[22, 11, 33, 17, "lawn"], [1, 38, 11, 45, "hay"], [39, 29, 46, 40, "hay"], [9, 23, 17, 33, "lawn"]],
    decor: (put) => {
      // fences round the pasture, and the herd
      for (let x = 22; x <= 33; x++) { put("fenceX", x, 10, 1, 1); put("fenceX", x, 18, 1, 1); }
      for (let y = 11; y <= 17; y++) { put("fenceY", 21, y, 1, 1); put("fenceY", 34, y, 1, 1); }
      for (const [x, y] of [[24, 12], [27, 14], [30, 12], [25, 16], [32, 15]]) put("cow" + (x % 2 ? "" : "@y"), x, y);
      for (const [x, y] of [[3, 40], [7, 39], [5, 43], [9, 42], [41, 31], [44, 34], [42, 38]]) put("hayBale", x, y);
      // a farm by the road, and a lake with reeds
      put("barn", 40, 20, 4, 3); put("silo", 44, 20); put("tractor", 39, 24, 2, 1);
      for (const [x, y] of [[21, 34], [21, 37], [33, 33], [32, 39], [26, 41]]) put("reeds", x, y, 1, 1, false);
      // power poles along the road past the farm, and the signs
      for (const x of [38, 42, 46]) put("pole@y", x, 23, 1, 1);
      put("signCity", 3, 46); put("signFundy", 52, 46);
    },
    paint: (c, P, dash) => {
      // the yellow centre line, broken at the corners
      for (let i = 1; i < HWY.length; i++) {
        const a = HWY[i - 1], b = HWY[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = 1.6; t < L - 1.6; t += 2) { const f0 = t / L, f1 = (t + 0.6) / L; dash(c, a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, "#e9c84a"); }
      }
    },
    life: {
      cars: [
        { route: lane(HWY, 0.5, 3), look: 2, start: 0.1, speed: 6 },
        { route: lane(HWY, 0.5, 3), look: 4, start: 0.6, speed: 6, day: true },
        { route: lane(HWY.slice().reverse(), 0.5, 3), look: 0, start: 0.3, speed: 6 },
        { route: lane(HWY.slice().reverse(), 0.5, 3), look: 3, start: 0.8, speed: 6, day: true }
      ],
      birds: true
    },
    rides: ["ev"], km: 40, minutes: 22,
    stopMsg: "No stopping on the highway. Drive on to Mercer Falls or back to Fundy Road.",
    exits: [
      { x: 0.6, y: 48, r: 1.5, to: "fundy", at: [44.5, 20.5], h: Math.PI, label: "Fundy Road", verb: "drive into town" },
      { x: 55.4, y: 44, r: 1.5, to: "city", at: [3, 24.5], h: 0, label: "Mercer Falls", verb: "drive into the city" }
    ],
    starts: { fundy: { ev: [2.6, 48.5, 0] }, city: { ev: [53.4, 43.5, Math.PI] } },
    spawn: [2.6, 48.5]
  });

  /* ------------------------------------------------------------------ Shore Road and the shore trail */
  const SROAD = [[44, 30], [34, 30], [34, 20], [24, 20], [24, 12], [12, 12], [12, 26], [0, 26]];
  const STRAIL = [[44, 33.5], [32.5, 33.5], [32.5, 34.5], [18.5, 34.5], [18.5, 32.5], [6.5, 32.5], [6.5, 29.5], [0, 29.5]];
  corridor({
    id: "shore", name: "Shore Road", N: 44, seed: 606, trees: 0.4, pine: 0.45, bg: "#47723e",
    ways: [{ pts: SROAD, half: 1, g: "road", shoulder: "gravel" }, { pts: STRAIL, half: 0.6, g: "gravel" }],
    base: (x, y) => (y >= 39 ? "water" : y >= 37 ? "mud" : y === 36 ? "sand" : x === 28 ? "water" : null),
    edge: (x, y) => (y >= 39 ? "water" : "woods"),
    fields: [[14, 14, 22, 18, "hay"], [36, 8, 42, 17, "lawn"], [26, 22, 32, 28, "hay"]],
    decor: (put) => {
      for (let x = 36; x <= 42; x++) { put("fenceX", x, 7, 1, 1); put("fenceX", x, 18, 1, 1); }
      for (let y = 8; y <= 17; y++) put("fenceY", 35, y, 1, 1);
      for (const [x, y] of [[37, 9], [40, 11], [38, 14], [41, 16]]) put("cow" + (x % 2 ? "" : "@y"), x, y);
      for (const [x, y] of [[15, 15], [18, 17], [21, 15], [27, 23], [30, 26]]) put("hayBale", x, y);
      put("houseC", 37, 22, 3, 3); put("appleTree", 41, 23); put("appleTree", 41, 26);
      for (let x = 1; x < 43; x += 3) if (x !== 28) put("reeds", x, 35, 1, 1, false);
      put("bench", 24, 35, 1, 1, false); put("rock", 12, 36, 1, 1, false); put("rock", 36, 36, 1, 1, false);
      put("signDairy", 41, 28); put("signTown", 2, 24); put("trailSign", 41, 32);
    },
    paint: (c, P, dash) => {
      for (let i = 1; i < SROAD.length; i++) {
        const a = SROAD[i - 1], b = SROAD[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = 1.6; t < L - 1.6; t += 2) { const f0 = t / L, f1 = (t + 0.6) / L; dash(c, a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, "#e9c84a"); }
      }
    },
    life: {
      cars: [{ route: lane(SROAD, 0.5, 3), look: 1, start: 0.4, speed: 4.5, day: true }],
      gulls: [[10, 41, 3], [24, 42, 2.6], [36, 40, 2.2]], boats: [{ sprite: "boat@y", y: 42.5, x0: -4, x1: 48, speed: 0.5 }], birds: true
    },
    rides: ["ev", "bike", "dirt"], km: 6, minutes: 6,
    stopMsg: "Keep going. You can stop at the farm or back in town.",
    exits: [
      { x: 43.4, y: 30, r: 1.5, to: "fundy", at: [3, 35.5], h: 0, label: "Fundy Road", verb: "ride into town" },
      { x: 43.4, y: 33.5, r: 1.2, to: "fundy", at: [3, 35.5], h: 0, label: "Fundy Road", verb: "ride into town" },
      { x: 0.6, y: 26, r: 1.5, to: "farm", at: [32.6, 22.5], h: Math.PI, label: "Coldwell Dairy", verb: "ride to the farm" },
      { x: 0.6, y: 29.5, r: 1.2, to: "farm", at: [32.6, 22.5], h: Math.PI, label: "Coldwell Dairy", verb: "ride to the farm" }
    ],
    starts: {
      fundy: { ev: [41.5, 29.5, Math.PI], bike: [41.5, 33.5, Math.PI], dirt: [41.5, 33.5, Math.PI] },
      farm: { ev: [2.5, 26.5, 0], bike: [2.5, 29.5, 0], dirt: [2.5, 29.5, 0] }
    },
    spawn: [41.5, 33.5],
    waterDist: (p) => Math.max(0, 39 - p.y)
  });

  /* ------------------------------------------------------------------ the old logging road */
  const LOG = [[22.5, 44], [22.5, 36.5], [14.5, 36.5], [14.5, 26.5], [6.5, 26.5], [6.5, 16.5], [18.5, 16.5], [18.5, 8.5], [30.5, 8.5], [30.5, 20.5], [38.5, 20.5], [38.5, 0]];
  const MUDS = [[14.5, 31, 1.3], [6.5, 21, 1.2], [24, 8.5, 1.1], [34, 20.5, 1.2]];
  corridor({
    id: "log", name: "The Old Logging Road", N: 44, seed: 1901, trees: 0.66, pine: 0.62,
    ways: [{ pts: LOG, half: 0.75, g: "dirt", rough: (x, y) => {
      for (const [mx, my, r] of MUDS) if (Math.hypot(x + 0.5 - mx, y + 0.5 - my) < r) return "mud";
      return (x * 7 + y * 13) % 9 === 0 ? "rock" : null;
    } }],
    base: (x, y) => (y === 12 ? "water" : null),
    decor: (put, ground) => {
      put("signBack", 24, 41);
      for (const [x, y] of [[16, 33], [9, 24], [21, 14], [33, 17]]) put("logPile", x, y, 2, 1);
      for (const [x, y] of [[12, 30], [4, 19], [27, 6], [36, 23], [20, 39]]) put("boulder", x, y);
      for (let x = 0; x < 44; x += 2) if (ground(x, 11) === "grass") put("reeds", x, 11, 1, 1, false);
    },
    // the stream crossings are fords: shallow, muddy, slow
    paint: (c, P) => {
      c.strokeStyle = "rgba(70,45,25,.25)"; c.lineWidth = 1.5;
      for (const off of [-0.3, 0.3]) { c.beginPath(); LOG.forEach(([x, y], i) => { const a = LOG[Math.max(0, i - 1)], b = LOG[Math.min(LOG.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; const [px, py] = P(x - dy / l * off, y + dx / l * off); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); }
    },
    life: { birds: true },
    rides: ["dirt"], km: 8, minutes: 10,
    stopMsg: "Not here: it's a long walk back. Ride on to the back country or back to town.",
    exits: [
      { x: 22.5, y: 43.4, r: 1.3, to: "fundy", at: [12.5, 3], h: Math.PI / 2, label: "Fundy Road", verb: "ride into town" },
      { x: 38.5, y: 0.6, r: 1.3, to: "back", at: [24.5, 45], h: -Math.PI / 2, label: "The back country", verb: "ride on" }
    ],
    starts: { fundy: { dirt: [22.5, 41.8, -Math.PI / 2] }, back: { dirt: [38.5, 2.4, Math.PI / 2] } },
    spawn: [22.5, 41.8]
  });
  // the stream turns to a ford where the road crosses it (not a bridge)
  const LM = FRG.Maps.log, lg = LM.ground;
  LM.ground = (x, y) => { const g = lg(x, y); return g === "plank" ? "mud" : g; };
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
    if (!r) { if (ex.to) return false; G().toast(NO[id].walk || "Too far to walk."); return true; }
    if (!FRG.Maps[id].rides.includes(r)) { G().toast(NO[id][r] || "You can't take that this way."); return true; }
    if (FRG.Storm && FRG.Storm.active() && !FRG.Storm.roadsOpen()) { G().toast("The road is snowed in. The plow has to go through first.", "bad"); return true; }
    go(id, ex.from);
    return true;
  }
  function go(id, from) {
    const M = FRG.Maps[id], s = (M.starts[from] || {})[ride()] || [M.spawn[0], M.spawn[1], 0];
    G().goMap(id, [s[0], s[1]]);
    G().player.h = s[2];
    G().toast(`${M.name}. No stopping here: ride on to the end.`);
  }
  function stuck() {
    const M = FRG.World.map();
    if (!M || !M.transit) return false;
    G().toast(M.stopMsg || "No stopping here.");
    return true;
  }
  return { take, go, allowed, stuck };
})();
