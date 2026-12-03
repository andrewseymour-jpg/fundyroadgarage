window.FRG = window.FRG || {};

FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.fundy: the home town, Fundy Road. Ground tiles, buildings (with the spot in front of each door) and decoration.
 * Sprites come from FRG.Art; FRG.World draws and collides with what is listed here.
 *
 * Coordinates are tiles. x runs down-right on screen, y runs down-left. The Bay of Fundy is along the bottom
 * (high y), with red mud flats at low tide and a wharf.
 *
 *   ground(x, y)  -> "grass" | "road" | "gravel" | "plank" | "mud" | "water" | "sand"
 *   BUILDINGS     -> { id, name, sprite, x, y, w, d, door: [x, y], desc }
 *   decor()       -> [{ sprite, x, y, w, d, block }] (trees, lamps, fences, junk cars...)
 */
FRG.Maps.fundy = (function () {
  const N = 48;

  // roads: the old trunk road (x 12-13) runs the length of town; Main Street (y 20-21) crosses it;
  // Wharf Road (x 30-31) runs down to the shore; Shore Road (y 35-36) follows the bay; a lane (y 9-10) behind Main Street
  function isRoad(x, y) {
    if ((x === 12 || x === 13) && y <= 36) return true;
    if ((y === 20 || y === 21) && x >= 0) return true;
    if ((x === 30 || x === 31) && y >= 21 && y <= 36) return true;
    if ((y === 35 || y === 36) && x >= 4 && x <= 44) return true;
    if ((y === 9 || y === 10) && x >= 14 && x <= 40) return true;
    return false;
  }
  function ground(x, y) {
    if (x < 0 || y < 0 || x >= N || y >= N) return "water";
    if ((x === 30 || x === 31) && y >= 37 && y <= 45) return "plank";           // the wharf
    if (y >= 41) return "water";
    if (y >= 38) return "mud";                                                 // Fundy red mud at low tide
    if (y === 37) return "sand";
    if (isRoad(x, y)) return "road";
    if (x >= 3 && x <= 11 && y >= 22 && y <= 30) return "gravel";              // the garage lot
    if (x >= 36 && x <= 46 && y >= 23 && y <= 33) return "gravel";             // salvage yard
    if (x >= 15 && x <= 39 && y >= 18 && y <= 19) return "gravel";             // Main Street sidewalk
    return "grass";
  }

  const BUILDINGS = [
    { id: "garage", name: "Fundy Road Garage", sprite: "garage", x: 4, y: 22, w: 6, d: 4, enter: "garage", desc: "Your great-uncle's garage. The bays are full of junk, and something sits under a tarp in the back." },
    { id: "home", name: "Your House", sprite: "houseSmall", x: 5, y: 31, w: 3, d: 2, desc: "A small house behind the garage. Somewhere to sleep." },
    { id: "mentor", name: "The Old Partner's House", sprite: "houseB", x: 15, y: 25, w: 3, d: 3, desc: "Your great-uncle's old business partner lives here. They used to be a Red Seal technician." },
    { id: "diner", name: "Tidewater Diner", sprite: "diner", x: 16, y: 14, w: 4, d: 3, desc: "Breakfast all day and the best gossip in town." },
    { id: "parts", name: "Bayside Parts & Supply", sprite: "parts", x: 22, y: 14, w: 4, d: 3, desc: "Parts, tools and shop equipment, and an owner who loves to explain what each part does." },
    { id: "townhall", name: "Town Hall", sprite: "townhall", x: 27, y: 13, w: 5, d: 4, desc: "Council meets here. The fleet contract for the plow, the school bus and the fire truck is decided here." },
    { id: "firehall", name: "Fire Hall", sprite: "firehall", x: 34, y: 14, w: 4, d: 3, desc: "Home of the town's only fire truck." },
    { id: "school", name: "School", sprite: "school", x: 19, y: 27, w: 5, d: 3, desc: "The school bus parks out back." },
    { id: "salvage", name: "Salvage Yard Office", sprite: "shed", x: 37, y: 24, w: 2, d: 2, desc: "Used parts from wrecks, and the town's tow truck." },
    { id: "houseA1", name: "A neighbour's house", sprite: "houseA", x: 16, y: 5, w: 3, d: 3 },
    { id: "houseA2", name: "A neighbour's house", sprite: "houseC", x: 21, y: 5, w: 3, d: 3 },
    { id: "houseA3", name: "A neighbour's house", sprite: "houseB", x: 26, y: 5, w: 3, d: 3 },
    { id: "houseA4", name: "A neighbour's house", sprite: "houseA", x: 31, y: 5, w: 3, d: 3 },
    { id: "houseA5", name: "A neighbour's house", sprite: "houseC", x: 36, y: 5, w: 3, d: 3 },
    { id: "houseS1", name: "A neighbour's house", sprite: "houseC", x: 24, y: 31, w: 3, d: 2 },
    { id: "houseS2", name: "A neighbour's house", sprite: "houseA", x: 33, y: 29, w: 3, d: 3 }
  ];
  BUILDINGS.forEach((b) => { b.door = [b.x + b.w / 2, b.y + b.d + 0.55]; });
  const BUS_STOP = [17, 22], TRAILHEAD = [12.5, 0.9];

  // a small seeded random, so the town is the same for everyone
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

  function decor() {
    const out = [], R = rng(2026);
    const taken = new Set();
    const key = (x, y) => x + "," + y;
    BUILDINGS.forEach((b) => { for (let i = -1; i <= b.w; i++) for (let j = -1; j <= b.d + 1; j++) taken.add(key(b.x + i, b.y + j)); });
    const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < (w || 1); i++) for (let j = 0; j < (d || 1); j++) taken.add(key(x + i, y + j)); };
    const free = (x, y) => !taken.has(key(x, y)) && ground(x, y) === "grass";

    // the bus shelter on Main Street, and the end of the trunk road where the old logging road starts
    put("busStop", BUS_STOP[0], BUS_STOP[1]);
    put("gateX", 12, 0, 2, 1);
    // the garage lot: pumps by the road, a parked pickup, tires and crates
    put("pump", 10, 27); put("pump", 10, 29);
    put("truckYellow", 7, 28, 2, 1); put("tires", 4, 27); put("crates", 4, 29); put("tires", 9, 22);
    // street lamps along Main Street and the trunk road
    for (let x = 15; x <= 39; x += 4) put("lamp", x, 18, 1, 1);
    for (let y = 2; y <= 33; y += 5) if (!taken.has(key(11, y)) && ground(11, y) !== "road") put("lamp", 11, y, 1, 1);
    put("bench", 18, 18, 1, 1, false); put("bench", 29, 18, 1, 1, false);
    // parked cars on Main Street's sidewalk edge and at the school
    put("carBlue", 24, 18, 2, 1); put("carRed", 36, 18, 2, 1); put("bus", 20, 31, 3, 1);
    // salvage yard: a fence around it and rows of wrecks
    for (let x = 36; x <= 46; x++) { put("fenceX", x, 23, 1, 1); put("fenceX", x, 33, 1, 1); }
    for (let y = 24; y <= 32; y++) { if (y !== 27 && y !== 28) put("fenceY", 36, y, 1, 1); put("fenceY", 46, y, 1, 1); }
    const wrecks = ["wreckRust", "wreckBlue", "wreckGreen"];
    for (let y = 27; y <= 31; y += 2) for (let x = 39; x <= 44; x += 3) if (R() < 0.85) put(wrecks[Math.floor(R() * 3)], x, y, 2, 1);
    put("tires", 44, 25); put("tires", 45, 25); put("towTruck", 40, 25, 2, 1);
    // the wharf: a lobster boat tied up, lobster traps
    put("boat", 32, 41, 2, 3, true); put("traps", 29, 38); put("traps", 29, 39);
    // a forest along the top and left edges, and trees scattered on the grass
    for (let y = 0; y < 37; y++) for (let x = 0; x < N; x++) {
      if (!free(x, y)) continue;
      const edge = x < 3 || y < 3 || x > 44;
      const p = edge ? 0.55 : 0.07;
      if (R() < p) {
        const r = R();
        put(r < 0.45 ? "pine" : r < 0.65 ? "mapleRed" : r < 0.82 ? "mapleOrange" : r < 0.92 ? "birch" : "bush", x, y, 1, 1, r < 0.92);
      } else if (!edge && R() < 0.025) put("rock", x, y, 1, 1, true);
    }
    return out;
  }

  function paint(c, P, dash) {
    for (let y = 0; y <= 36; y += 2) if (!(y >= 19 && y <= 22) && !(y >= 34)) dash(c, 13, y + 0.2, 13, y + 0.8);
    for (let x = 0; x < N; x += 2) if (!(x >= 11 && x <= 14) && !(x >= 29 && x <= 32)) dash(c, x + 0.2, 21, x + 0.8, 21);
    for (let x = 5; x < 44; x += 2) if (!(x >= 11 && x <= 14) && !(x >= 29 && x <= 32)) dash(c, x + 0.2, 36, x + 0.8, 36);
    for (let y = 22; y < 35; y += 2) dash(c, 31, y + 0.2, 31, y + 0.8);
  }

  return {
    id: "fundy", name: "Fundy Road", W: N, H: N, outdoor: true, bg: "#47723e",
    ground, edge: (x, y) => (y >= 41 ? "water" : "woods"), paint, isRoad,
    buildings: BUILDINGS, decor,
    spots: [
      { id: "busStop", x: BUS_STOP[0] + 0.5, y: BUS_STOP[1] - 0.45, r: 1.4, label: "Bus stop", verb: "check the bus times" },
      { id: "trailhead", x: TRAILHEAD[0], y: TRAILHEAD[1] + 0.6, r: 1.4, label: "Old logging road", verb: "look" }
    ],
    npcs: [],
    exits: [],
    spawn: [12.5, 26.5],
    waterDist: (p) => Math.max(0, 41 - p.y)
  };
})();
