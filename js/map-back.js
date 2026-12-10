window.FRG = window.FRG || {};

FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.back: the back country, past the gate at the top of the trunk road. Only the dirt bike gets you here.
 *
 * Old logging roads (dirt, with mud holes) wind through thick woods to three places:
 *   - the lookout on the hill (north-west): a fire tower with a view over the bay
 *   - the old mine (north-east): a boarded-up entrance, an ore cart, tailings
 *   - Lighthouse Cove (east): a beach with an old wreck, where the logging road meets the bay
 * Off the road, rock and mud slow you down, and the trees are thick. The road out (south) goes back to Fundy Road.
 */
FRG.Maps.back = (function () {
  const N = 48;
  // the logging roads, as lines (tile centres); anything within ROAD_W of a line is dirt road
  const ROADS = [
    [[24.5, 48], [24.5, 35], [21, 27], [20.5, 19], [15, 13], [10, 9.5]],
    [[20.8, 23], [27, 18.5], [33, 15.5], [38.5, 12.5]],
    [[24.5, 35], [31, 36.5], [37, 37.5], [40, 38.5]]
  ];
  const ROAD_W = 0.95;
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  function roadDist(x, y) {
    let d = 99;
    for (const r of ROADS) for (let i = 1; i < r.length; i++) d = Math.min(d, distSeg(x, y, r[i - 1], r[i]));
    return d;
  }
  // dirt jumps on the roads: [road, segment, how far along it, kind, kick]. A log jump turns across the road.
  // Hit one fast on the dirt bike and you fly (FRG.Game); kick > 1 throws you higher.
  const JUMPS = [[0, 0, 0.42, "logJump", 1.25], [0, 2, 0.85, "jumpMound", 1], [0, 4, 0.4, "jumpMound", 1], [1, 0, 0.5, "logJump", 1], [1, 2, 0.4, "jumpMound", 1.1], [2, 0, 0.45, "jumpMound", 1]]
    .map(([r, i, t, kind, kick]) => {
      const a = ROADS[r][i], b = ROADS[r][i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
      return { x: a[0] + dx * t, y: a[1] + dy * t, r: 0.55, kick, sprite: kind === "logJump" && Math.abs(dy) > Math.abs(dx) ? "logJump@y" : kind };
    });
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const MUD = [[22.3, 30.5, 1.6], [17.2, 15.4, 1.4], [29.5, 17.4, 1.2], [33.5, 37, 1.1]];
  function ground(x, y) {
    if (x < 0 || y < 0 || x >= N || y >= N) return "woods";
    const cx = x + 0.5, cy = y + 0.5;
    // Lighthouse Cove: the bay in the corner, a beach around it
    const bay = Math.hypot(cx - 50, cy - 46);
    if (bay < 9.5) return "water";
    if (bay < 12) return "sand";
    // the beaver pond
    const pond = Math.hypot((cx - 31) / 1.4, cy - 26);
    if (pond < 2.3) return "water";
    if (pond < 3.2) return "mud";
    for (const [mx, my, r] of MUD) if (Math.hypot(cx - mx, cy - my) < r) return "mud";
    if (roadDist(cx, cy) < ROAD_W) return "dirt";
    // the lookout hill: a rocky clearing; the mine yard: rock and tailings
    if (inBox(x, y, 4, 3, 12, 10)) return (x * 7 + y * 3) % 5 === 0 ? "rock" : "grass";
    if (inBox(x, y, 34, 6, 43, 14)) return (x + y) % 3 === 0 ? "rock" : "gravel";
    if (inBox(x, y, 11, 21, 15, 26)) return "rock";                      // a rocky ridge, a shortcut for the brave
    return "grass";
  }
  const near = (x, y, px, py, r) => Math.hypot(x + 0.5 - px, y + 0.5 - py) < r;

  // the fire tower and the mine entrance (decor, with spots in front)
  const PLACES = [["lookout", 6, 4, 2, 2], ["mineEntrance", 37, 7, 3, 2]];

  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  function decor() {
    const out = [], R = rng(1898), taken = new Set();
    const key = (x, y) => x + "," + y;
    const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < (w || 1); i++) for (let j = 0; j < (d || 1); j++) taken.add(key(Math.floor(x) + i, Math.floor(y) + j)); };
    // keep clear: the roads' edges, the clearings, the spots
    const clear = (x, y) => roadDist(x + 0.5, y + 0.5) < 1.9 || near(x, y, 8, 8, 3.5) || near(x, y, 7, 5, 2.3) || near(x, y, 38.5, 11, 3.5) || near(x, y, 40, 39.5, 3) || near(x, y, 24.5, 45, 2.5) || near(x, y, 14.5, 32.5, 2.5);
    PLACES.forEach(([sp, x, y, w, d]) => put(sp, x, y, w, d));
    put("oreCart", 35, 10); put("boulder", 41, 11); put("boulder", 42, 9); put("logPile", 34, 12, 2, 1);
    put("trailSign", 22, 23); put("trailSign", 25, 36); put("trailSign", 23, 44);
    put("wreckBoat", 40.6, 40, 3, 2);
    for (const j of JUMPS) out.push({ sprite: j.sprite, x: j.x - 0.5, y: j.y - 0.5, w: 1, d: 1, block: false });
    put("campfire", 14, 32, 1, 1, false); put("logPile", 15, 33, 2, 1); put("stump", 13, 31);
    for (const [x, y] of [[5, 9], [11, 4], [11, 6], [4, 6]]) put("boulder", x, y);
    for (const [x, y] of [[12, 22], [14, 24], [13, 25]]) put("boulder", x, y);
    // thick woods, thinning near the roads; stumps where they logged
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (taken.has(key(x, y)) || clear(x, y)) continue;
      const g = ground(x, y);
      if (g !== "grass") { if (g === "rock" && R() < 0.06) put("boulder", x, y); continue; }
      const r = R();
      if (r < 0.62) { const k = R(); put(k < 0.6 ? "pine" : k < 0.75 ? "birch" : k < 0.88 ? "mapleRed" : "mapleOrange", x, y); }
      else if (r < 0.66) put("stump", x, y, 1, 1, false);
      else if (r < 0.7) put("bush", x, y, 1, 1, false);
    }
    return out;
  }

  function paint(c, P) {
    // tire ruts along the roads
    c.strokeStyle = "rgba(70,45,25,.25)"; c.lineWidth = 1.5;
    for (const r of ROADS) for (const off of [-0.35, 0.35]) {
      c.beginPath();
      r.forEach(([x, y], i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; const [px, py] = P(x - dy / l * off, y + dx / l * off); i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.stroke();
    }
  }

  return {
    id: "back", name: "The Back Country", W: N, H: N, outdoor: true, bg: "#3f6b39",
    ground, edge: (x, y) => { const b = Math.hypot(x + 0.5 - 50, y + 0.5 - 46); return b < 9.5 ? "water" : b < 12 ? "sand" : "woods"; }, paint, buildings: [], decor,
    life: { gulls: [[44, 42, 2.6], [40, 45, 2]] },
    jumps: JUMPS,
    spots: [
      { id: "lookout", x: 8.2, y: 8.2, r: 1.4, label: "Fire lookout", verb: "climb up" },
      { id: "mine", x: 38.5, y: 10.6, r: 1.4, label: "The old mine", verb: "look" },
      { id: "cove", x: 39.4, y: 38.6, r: 1.6, label: "Lighthouse Cove", verb: "look" },
      { id: "campfire", x: 14.6, y: 31.4, r: 1.2, label: "Old fire ring", verb: "rest" }
    ],
    npcs: [],
    exits: [{ x: 24.5, y: 47.2, r: 1.2, to: "fundy", at: [12.5, 3], h: Math.PI / 2, road: "log", from: "back", label: "Fundy Road", verb: "ride back to town" }],
    spawn: [24.5, 45.8],
    waterDist: (p) => Math.max(0, Math.hypot(p.x - 50, p.y - 46) - 9.5)
  };
})();
