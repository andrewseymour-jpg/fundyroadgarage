window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.speedway: Mercer Falls Speedway, east of the city. A short paved road course with a long front straight,
 * a sweeper, a hairpin and a set of esses. The paddock (your pit stall, the race office, the dyno) is along the
 * bottom, outside the front straight, so you never cross the track on foot. The grandstand is in the infield.
 *
 * The track is a smooth closed centre line (TRACK.pts, about every half tile), drawn into the ground picture by
 * paint(). FRG.Race drives on it: TRACK.near(x, y, hint) finds the closest point, TRACK.curv[i] is the curvature
 * there. 1 tile = 3 m on this map (TRACK.M).
 */
FRG.Maps.speedway = (function () {
  const W = 64, H = 62;
  const HALF = 2.4;            // half the track width, in tiles (about 14 m wide)
  const KERB = 0.45;

  // the centre line, clockwise on the screen: the front straight runs along y = 46, toward +x
  const CTRL = [
    [12, 46], [20, 46], [28, 46], [36, 46], [44, 46], [50, 46],   // the front straight
    [55, 44], [57, 39],                                          // turn 1
    [57, 33], [57, 27], [57, 21], [57, 16],                      // the back straight
    [56, 10.5], [52, 7], [47.5, 7.5], [45, 11],                  // turn 2: the hairpin
    [45, 15], [45, 19],
    [43, 23], [38.5, 24.5],                                      // turn 3
    [33, 24.5], [28, 24.5],
    [24, 23], [22, 19],                                          // turn 4
    [22, 15],
    [20, 10.5], [15, 9], [10, 10.5],                             // turn 5
    [7.5, 15], [7, 21], [7, 27], [7, 33],                        // the west side
    [8, 39], [10, 43.5]                                          // the last corner onto the straight
  ];

  /* ------------------------------------------------------------------ the centre line */
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
  }
  const raw = [];
  for (let i = 0; i < CTRL.length; i++) {
    const p0 = CTRL[(i - 1 + CTRL.length) % CTRL.length], p1 = CTRL[i], p2 = CTRL[(i + 1) % CTRL.length], p3 = CTRL[(i + 2) % CTRL.length];
    for (let t = 0; t < 1; t += 0.02) raw.push(catmull(p0, p1, p2, p3, t));
  }
  // resample evenly, every STEP tiles
  const STEP = 0.5, pts = [];
  {
    let carry = 0;
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i], b = raw[(i + 1) % raw.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let d = carry;
      while (d < L) { const k = d / L; pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); d += STEP; }
      carry = d - L;
    }
  }
  // start the lap at the start/finish line, two thirds of the way down the front straight
  {
    let best = 0, bd = 1e9;
    pts.forEach((p, i) => { const d = Math.hypot(p[0] - 34, p[1] - 46); if (d < bd) { bd = d; best = i; } });
    pts.push(...pts.splice(0, best));
  }
  const N = pts.length;
  const at = (i) => pts[((i % N) + N) % N];
  const dir = pts.map((p, i) => { const q = at(i + 1), r = at(i - 1); const a = Math.atan2(q[1] - r[1], q[0] - r[0]); return a; });
  const nrm = dir.map((a) => [-Math.sin(a), Math.cos(a)]);      // points to the right of travel (on screen)
  // signed curvature (1/tiles), smoothed: positive turns right
  const curv = pts.map((p, i) => { let d = dir[(i + 3) % N] - dir[(i - 3 + N) % N]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d / (6 * STEP); });

  // the nearest centre-line point; with a hint (the last index), only look nearby
  function near(x, y, hint) {
    let best = 0, bd = 1e9;
    const scan = (i0, i1) => { for (let i = i0; i <= i1; i++) { const p = at(i), d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = ((i % N) + N) % N; } } };
    if (hint != null) scan(hint - 24, hint + 24); else scan(0, N - 1);
    const p = pts[best], n = nrm[best];
    const lat = (x - p[0]) * n[0] + (y - p[1]) * n[1];
    return { i: best, d: Math.sqrt(bd), lat };
  }

  // a tile grid of the distance to the track, for the ground colours and for placing scenery
  const dist = new Float32Array(W * H).fill(99);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let bd = 1e9; for (const p of pts) { const d = (p[0] - x - 0.5) ** 2 + (p[1] - y - 0.5) ** 2; if (d < bd) bd = d; }
    dist[y * W + x] = Math.sqrt(bd);
  }
  const dAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 99 : dist[y * W + x]);

  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  function ground(x, y) {
    if (inBox(x, y, 0, 59, 63, 60)) return "road";                // the road in from the city
    if (inBox(x, y, 0, 53, 46, 61)) return "concrete";            // the paddock
    if (dAt(x, y) < HALF + 0.2) return "road";                   // under the painted track
    if (dAt(x, y) < HALF + 3.2) return "sand";                    // run-off
    if (inBox(x, y, 18, 34, 40, 38)) return "concrete";           // under the grandstand
    return "grass";
  }

  /* ------------------------------------------------------------------ painting the track into the ground */
  function paint(c, P) {
    const edge = (off) => pts.map((p, i) => [p[0] + nrm[i][0] * off, p[1] + nrm[i][1] * off]);
    const path = (list) => { list.forEach((q, i) => { const s = P(q[0], q[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.closePath(); };
    const outerK = edge(HALF + KERB), innerK = edge(-HALF - KERB), outer = edge(HALF), inner = edge(-HALF);
    // kerbs (red and white blocks) on the corners only, under the asphalt
    for (let i = 0; i < N; i++) {
      if (Math.abs(curv[i]) < 0.03) continue;
      const side = curv[i] > 0 ? -1 : 1;                           // the inside of the corner
      for (const s of [side, -side]) {
        const A = s > 0 ? outerK : innerK, j = (i + 1) % N;
        c.fillStyle = Math.floor(i / 2) % 2 ? "#f2f0ea" : "#c8443a";
        c.beginPath(); path([A[i], A[j], pts[j], pts[i]]); c.fill();
      }
    }
    // the asphalt: the ring between the two edges
    c.fillStyle = "#4b5058"; c.beginPath(); path(outer); path(inner.slice().reverse()); c.fill("evenodd");
    // a few darker patches and the rubbered-in line through the corners
    c.fillStyle = "rgba(0,0,0,.07)";
    for (let i = 0; i < N; i += 11) { const s = P(pts[i][0] + nrm[i][0] * ((i % 3) - 1), pts[i][1] + nrm[i][1] * ((i % 3) - 1)); c.beginPath(); c.ellipse(s[0], s[1], 14, 5, 0, 0, 7); c.fill(); }
    // white edge lines
    c.strokeStyle = "rgba(242,240,234,.85)"; c.lineWidth = 2;
    for (const e of [edge(HALF - 0.12), edge(-HALF + 0.12)]) { c.beginPath(); path(e); c.stroke(); }
    // the start/finish line: a chequered strip across the track
    {
      const p = pts[0], n = nrm[0], t = [Math.cos(dir[0]), Math.sin(dir[0])];
      for (let k = 0; k < 12; k++) for (let r = 0; r < 2; r++) {
        const a = -HALF + (k * 2 * HALF) / 12, b = a + (2 * HALF) / 12, u0 = r * 0.3, u1 = u0 + 0.3;
        const q = (u, v) => [p[0] + t[0] * u + n[0] * v, p[1] + t[1] * u + n[1] * v];
        c.fillStyle = (k + r) % 2 ? "#1d2226" : "#f2f0ea"; c.beginPath(); path([q(u0, a), q(u1, a), q(u1, b), q(u0, b)]); c.fill();
      }
    }
    // the starting grid: short white marks behind the line, in two rows
    c.strokeStyle = "#f2f0ea"; c.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      const i = (N - 6 - g * 5) % N, side = g % 2 ? 1 : -1, p = pts[i], n = nrm[i], t = [Math.cos(dir[i]), Math.sin(dir[i])];
      const a = P(p[0] + n[0] * side * 0.4 + t[0] * 0.7, p[1] + n[1] * side * 0.4 + t[1] * 0.7), b = P(p[0] + n[0] * side * 1.6 + t[0] * 0.7, p[1] + n[1] * side * 1.6 + t[1] * 0.7);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }
    // the paddock: pit stall lines
    c.strokeStyle = "rgba(242,240,234,.7)"; c.lineWidth = 2;
    for (let x = 5; x <= 21; x += 4) { const a = P(x, 55.8), b = P(x, 57.8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  }

  /* ------------------------------------------------------------------ scenery */
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  function decor() {
    const out = [], R = rng(4471), taken = new Set();
    const key = (x, y) => x + "," + y;
    const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < Math.ceil(w || 1); i++) for (let j = 0; j < Math.ceil(d || 1); j++) taken.add(key(Math.floor(x) + i, Math.floor(y) + j)); };
    // the paddock: pit garages, the race office, the dyno shed, the tower
    put("pitGarage", 4, 53, 8, 2.5); put("pitGarage", 13, 53, 8, 2.5);
    put("raceOffice", 25, 53, 4, 2.5); put("dynoShed", 32, 53, 3, 2.5);
    put("tires", 1, 54); put("crates", 2, 55); put("oilDrum", 36, 54); put("tires", 38, 54); put("crates", 42, 55);
    // the fence between the run-off and the paddock, with flags
    for (let x = 0; x <= 43; x++) put("fenceLowX", x, 52, 1, 1);
    for (const x of [6, 15, 24, 33, 42]) put("flag", x + 0.5, 51.2, 1, 1);
    // the grandstand in the infield, facing the front straight
    put("grandstand", 20, 35, 8, 3); put("grandstand", 30, 35, 8, 3);
    put("raceTower", 40, 35, 2, 2);
    // tyre walls on the outside of the fast corners
    for (let i = 0; i < N; i += 3) {
      if (Math.abs(curv[i]) < 0.05) continue;
      const s = curv[i] > 0 ? -1 : 1, p = pts[i], n = nrm[i];
      const x = p[0] + n[0] * s * (HALF + 4.2), y = p[1] + n[1] * s * (HALF + 4.2);
      if (x < 1 || y < 1 || x > W - 2 || y > 51 || taken.has(key(Math.floor(x), Math.floor(y))) || dAt(Math.floor(x), Math.floor(y)) < HALF + 3.4) continue;
      put("tires", Math.floor(x), Math.floor(y));
    }
    // trees around the outside and in the infield, away from the track
    for (let y = 0; y < 52; y++) for (let x = 0; x < W; x++) {
      if (taken.has(key(x, y)) || ground(x, y) !== "grass" || dAt(x, y) < HALF + 5) continue;
      const edgeZone = y < 3 || x < 2 || x > W - 4;
      if (R() < (edgeZone ? 0.55 : 0.07)) { const r = R(); put(r < 0.5 ? "pine" : r < 0.7 ? "mapleRed" : r < 0.85 ? "birch" : "bush", x, y, 1, 1, r < 0.85); }
    }
    for (const x of [3, 11, 19, 27, 35, 43, 51, 59]) put("lamp", x, 61);
    for (let x = 47; x < W; x += 2) if (R() < 0.6) put(R() < 0.5 ? "pine" : "birch", x, 54 + Math.floor(R() * 4));
    return out;
  }

  const TRACK = { pts, N, dir, nrm, curv, near, HALF, STEP, M: 4, dAt };

  return {
    id: "speedway", name: "Mercer Falls Speedway", W, H, outdoor: true, bg: "#5f8f4e",
    ground, edge: (x, y) => (y >= 59 && y <= 60 ? "road" : "woods"), paint,
    buildings: [],
    decor,
    track: TRACK,
    spots: [
      { id: "raceCar", x: 8.4, y: 58, r: 1.6, label: () => (FRG.Race ? FRG.Race.carLabel() : "Your race car"), verb: "work on it", use: () => FRG.Race.pit() },
      { id: "raceOffice", x: 27, y: 56.2, r: 1.3, label: "Race office", verb: "sign up and see results", use: () => FRG.Race.office() },
      { id: "dyno", x: 33.5, y: 56.2, r: 1.3, label: "Dyno", verb: "test your engine's power", use: () => FRG.Race.dyno() },
      { id: "grandstand", x: 28.5, y: 38.8, r: 2, label: "Grandstand", verb: "look", use: () => FRG.Race.look() }
    ],
    npcs: [],
    exits: [{ x: 0.6, y: 59.5, r: 1.2, to: "city", at: [37.6, 11.5], label: "Mercer Falls", verb: "go back to the city" }],
    spawn: [2.5, 59.5],
    life: { walkers: [], gulls: [] }
  };
})();
