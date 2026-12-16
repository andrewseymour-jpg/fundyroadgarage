window.FRG = window.FRG || {};

FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.farm: out past the west end of Shore Road. The shore trail runs along the bay, and a farm lane
 * climbs to Coldwell Dairy: a red barn and a silo, the farmhouse, a pasture of cows, an apple orchard and a hay field.
 * Gail Coldwell (FRG.Cast) works here most of the day. Walk out, or ride the bicycle.
 *
 * Coordinates are tiles: x runs down-right, y down-left. The bay is along the bottom (high y), like in town.
 */
FRG.Maps.farm = (function () {
  const W = 36, H = 30;
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  function ground(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return "water";
    if (y >= 27) return "water";
    if (y >= 25) return "mud";                                   // the red mud flats
    if (y === 24) return "sand";
    // Shore Road comes in from the east and ends where it meets the farm lane (a T, not a square end in the grass)
    if (inBox(x, y, 22, 21, 35, 22)) return "road";              // the end of Shore Road
    if (inBox(x, y, 20, 14, 21, 22)) return "dirt";              // the farm lane, down to the road
    if (y === 22 && x < 20) return "gravel";                     // the shore trail, on west from the lane
    if (inBox(x, y, 10, 5, 24, 13)) return "gravel";             // the farmyard
    if (inBox(x, y, 1, 3, 8, 14)) return "lawn";                 // the pasture
    if (inBox(x, y, 23, 15, 33, 19)) return "hay";               // the hay field
    return "grass";
  }

  const BUILDINGS = [
    { id: "farmhouse", name: "Coldwell Farmhouse", sprite: "houseA", x: 19, y: 4, w: 3, d: 3, info: true, desc: "Gail's farmhouse. Boots by the door, and a dog asleep on the step." }
  ];
  BUILDINGS.forEach((b) => { if (!b.door) b.door = [b.x + b.w / 2, b.y + b.d + 0.55]; });

  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  function decor() {
    const out = [], R = rng(1907), taken = new Set();
    const key = (x, y) => x + "," + y;
    BUILDINGS.forEach((b) => { for (let i = -1; i <= b.w; i++) for (let j = -1; j <= b.d + 1; j++) taken.add(key(b.x + i, b.y + j)); });
    const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < Math.ceil(w || 1); i++) for (let j = 0; j < Math.ceil(d || 1); j++) taken.add(key(Math.floor(x) + i, Math.floor(y) + j)); };
    // the barn and silo, machines in the yard
    put("barn", 11, 4, 4, 3); put("silo", 15, 4);
    put("tractor", 12, 11, 2, 1); put("milkTruck", 16, 11, 3, 1);
    put("tires", 23, 6); put("crates", 23, 7); put("logPile", 10, 12, 2, 1);
    // the pasture: a fence with a gate toward the yard, and the herd
    for (let x = 1; x <= 8; x++) { put("fenceX", x, 2, 1, 1); put("fenceX", x, 15, 1, 1); }
    for (let y = 3; y <= 14; y++) { put("fenceY", 0, y, 1, 1); if (y !== 9 && y !== 10) put("fenceY", 9, y, 1, 1); }
    for (const [x, y] of [[2, 4], [5, 5], [3, 8], [6, 9], [2, 12], [7, 13], [4, 11]]) put("cow" + (x % 2 ? "" : "@y"), x, y);
    // the orchard
    for (let y = 4; y <= 11; y += 2) for (let x = 25; x <= 32; x += 2) put("appleTree", x + (y % 4 ? 1 : 0), y);
    // round bales in the hay field
    for (const [x, y] of [[24, 16], [27, 15], [29, 18], [31, 16], [25, 18], [33, 17]]) put("hayBale", x, y);
    // the shore trail: a bench, rocks, a sign
    put("bench", 8, 21, 1, 1, false); put("bench", 17, 21, 1, 1, false);
    put("trailSign", 18.6, 21); put("rock", 5, 24); put("rock", 13, 24); put("rock", 26, 24);
    for (let x = 0; x < 28; x += 3) put("reeds", x, 23, 1, 1, false);
    put("pole@y", 30, 20); put("pole@y", 24, 20);
    // woods along the top and left, and trees around the edges of the fields
    for (let y = 0; y < 22; y++) for (let x = 0; x < W; x++) {
      if (taken.has(key(x, y)) || ground(x, y) !== "grass") continue;
      const edge = y < 3 || x < 1 || x > 33;
      if (R() < (edge ? 0.6 : 0.12)) { const r = R(); put(r < 0.45 ? "pine" : r < 0.65 ? "mapleRed" : r < 0.82 ? "mapleOrange" : r < 0.92 ? "birch" : "bush", x, y, 1, 1, r < 0.92); }
    }
    return out;
  }

  function paint(c, P) {
    // tracks in the farm lane, and the furrows of the hay field
    c.strokeStyle = "rgba(70,45,25,.22)"; c.lineWidth = 1.5;
    for (const off of [-0.3, 0.3]) { const a = P(21 + off, 21.9), b = P(21 + off, 13.6); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.strokeStyle = "rgba(140,110,50,.25)"; c.lineWidth = 1;
    for (let y = 15.3; y < 20; y += 0.5) { const a = P(23, y), b = P(34, y); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    // the road's centre line, stopping short of the lane, and a stop line where it ends
    c.strokeStyle = "#e9c84a"; c.lineWidth = 2; c.setLineDash([10, 10]);
    { const a = P(23.2, 22), b = P(36, 22); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.setLineDash([]); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3;
    { const a = P(22.5, 21), b = P(22.5, 23); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  }

  const LOOKS = [{ skin: "#c68e63", hair: "#2a1d14", shirt: "#5a6b3a", pants: "#3a3a3a", hat: "#e0b23b" }, { skin: "#f1c9a5", hair: "#a8452b", shirt: "#3f6e8c", pants: "#5a4a3a" }];
  return {
    id: "farm", name: "Coldwell Dairy & the Shore Trail", W, H, outdoor: true, bg: "#47723e",
    ground, edge: (x, y) => (y >= 27 ? "water" : "woods"), paint,
    buildings: BUILDINGS, decor, looks: LOOKS,
    life: {
      walkers: [
        { look: 0, wander: [10.5, 8.5, 23.5, 10.5], hours: [6, 19] },
        { look: 1, path: [[1, 22.5], [27, 22.5]], speed: 1.0 }
      ],
      gulls: [[10, 26, 3], [24, 27, 2.6], [30, 28, 2]]
    },
    spots: [
      { id: "barnLook", x: 13, y: 7.9, r: 1.3, label: "The barn", verb: "look" },
      { id: "orchard", x: 24.4, y: 8.5, r: 1.5, label: "Apple orchard", verb: () => (FRG.Cast.perk("coldwell") ? "pick an apple" : "look") },
      { id: "shoreBench", x: 8.5, y: 21.7, r: 1.2, label: "Shore trail", verb: "look at the bay" }
    ],
    npcs: [],
    exits: [{ x: 35.4, y: 22.5, r: 1.2, to: "fundy", at: [3, 36.5], h: 0, road: "shore", from: "farm", label: "Fundy Road", verb: "go back to town" }],
    spawn: [33.5, 22.5],
    waterDist: (p) => Math.max(0, 27 - p.y)
  };
})();
