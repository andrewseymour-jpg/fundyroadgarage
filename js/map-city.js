window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.city: the city, an hour away by bus. Fictional; the name is a placeholder (see CITY_NAME).
 * The trade college is the heart of it: apprentices come here for training blocks and level-up exams.
 * Also: the bus terminal, a car dealership, a diesel and heavy equipment shop, a parts warehouse and EV fast chargers.
 */
FRG.Maps.city = (function () {
  const W = 40, H = 36;
  const CITY_NAME = "Mercer Falls";
  // avenues run along y (x = 10-12, 26-28), streets along x (y = 10-12, 23-25): three tiles wide, room for a car
  const road = (x, y) => (x >= 10 && x <= 12) || (x >= 26 && x <= 28) || (y >= 10 && y <= 12) || (y >= 23 && y <= 25);
  const side = (x, y) => x === 9 || x === 13 || x === 25 || x === 29 || y === 9 || y === 13 || y === 22 || y === 26;
  function ground(x, y) {
    if (road(x, y)) return "road";
    if (side(x, y)) return "sidewalk";
    if (x >= 15 && x <= 23 && y >= 15 && y <= 20) return "lawn";      // the college quad
    if (x >= 14 && x <= 24 && y >= 14 && y <= 21) return "brick";
    if (x >= 30 && x <= 38 && y >= 14 && y <= 21) return "concrete";   // dealership lot
    if (x >= 30 && x <= 38 && y >= 27 && y <= 34) return "concrete";   // diesel shop yard
    if (x >= 1 && x <= 8 && y >= 27 && y <= 34) return "concrete";     // warehouse yard
    if (x >= 14 && x <= 24 && y >= 27 && y <= 33) return "concrete";   // bus terminal
    if (x >= 1 && x <= 8 && y >= 14 && y <= 21) return "concrete";     // chargers
    return "grass";
  }
  function paint(c, P, dash) {
    for (let y = 0; y < H; y += 2) for (const x of [11.5, 27.5]) if (!(y >= 8 && y <= 13) && !(y >= 21 && y <= 26)) dash(c, x, y + 0.2, x, y + 0.8);
    for (let x = 0; x < W; x += 2) for (const y of [11.5, 24.5]) if (!(x >= 8 && x <= 13) && !(x >= 24 && x <= 29)) dash(c, x + 0.2, y, x + 0.8, y);
    // parking bays at the terminal and the charger lot
    for (let x = 14; x <= 23; x += 3) dash(c, x, 31, x, 33, "#f2f0ea");
    for (let y = 14; y <= 20; y += 2) dash(c, 6, y, 8, y, "#7fd0a0");
  }

  const BUILDINGS = [
    { id: "college", name: `${CITY_NAME} Trades College`, sprite: "college", x: 15, y: 3, w: 8, d: 5, desc: "Apprentices from all over the province come here for their training blocks and exams." },
    { id: "terminal", name: "Bus Terminal", sprite: "terminal", x: 14, y: 27, w: 5, d: 3, verb: "check the bus times", desc: "Buses to Fundy Road and the rest of the valley." },
    { id: "dealer", name: "Valley Motors", sprite: "dealer", x: 30, y: 14, w: 6, d: 4, desc: "New and used cars, and a service department with every scan tool you can think of." },
    { id: "diesel", name: "Mercer Diesel & Heavy", sprite: "dieselShop", x: 30, y: 27, w: 6, d: 4, desc: "Buses, tractors and fishing boat engines. Big engines, big wrenches." },
    { id: "warehouse", name: "Parts Warehouse", sprite: "warehouse", x: 2, y: 27, w: 5, d: 4, desc: "Where Bayside Parts gets its stock. Garages can order here for less." },
    { id: "towerA", name: "Apartments", sprite: "towerA", x: 2, y: 2, w: 3, d: 3 },
    { id: "towerB", name: "Offices", sprite: "towerB", x: 30, y: 2, w: 3, d: 3 },
    { id: "towerC", name: "Apartments", sprite: "towerA", x: 34, y: 3, w: 3, d: 3 },
    { id: "cafe", name: "Corner Cafe", sprite: "cafe", x: 2, y: 14, w: 3, d: 2, desc: "Coffee and sandwiches." }
  ];
  BUILDINGS.forEach((b) => { b.door = [b.x + b.w / 2, b.y + b.d + 0.55]; });

  function decor() {
    const out = [];
    const put = (sprite, x, y, w, d, block) => out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false });
    // the quad: trees around a lawn, benches
    for (const [x, y] of [[14, 14], [23, 14], [14, 20], [23, 20], [18, 14], [19, 20]]) put("mapleRed", x, y);
    put("bench", 17, 17, 1, 1, false); put("bench", 20, 17, 1, 1, false);
    put("flag", 18, 9, 1, 1);
    put("signBoard", 37, 8, 1, 1);
    // chargers and EVs waiting
    for (const y of [14, 16, 18, 20]) put("evCharger", 5, y);
    put("wagonBeige", 6.2, 15, 2, 1); put("carTeal", 6.2, 19, 2, 1);
    // dealership lot
    for (const [x, y, s] of [[30.4, 19, "hatchSilver"], [34.5, 19, "carBlue"], [37, 15, "vanWhite"], [37, 17, "carMaroon"]]) put(s, x, y, 2, 1);
    // diesel yard: a bus in for service and a tractor
    put("bus@y", 36.6, 27.6, 1, 3); put("tractor", 35.4, 33, 2, 1);
    // warehouse pallets
    put("crates", 3, 32); put("crates", 5, 32); put("crates", 7, 33);
    // street lamps
    for (const x of [3, 7, 15, 19, 23, 31, 35]) { put("lamp", x, 9); put("lamp", x, 26); }
    for (const y of [3, 7, 16, 19, 29, 33]) { put("lamp", 13, y); put("lamp", 29, y); }
    // trees along the edges
    for (let x = 0; x < W; x += 3) { if (!road(x, 0) && !side(x, 0)) put(x % 2 ? "pine" : "mapleOrange", x, 0); if (!road(x, H - 1) && !side(x, H - 1)) put("pine", x, H - 1); }
    for (let y = 2; y < H - 1; y += 3) { if (!road(0, y) && !side(0, y) && ground(0, y) === "grass") put("pine", 0, y); if (!road(W - 1, y) && !side(W - 1, y) && ground(W - 1, y) === "grass") put("birch", W - 1, y); }
    return out;
  }

  // people on the sidewalks (clear of the lamps) and traffic around the college block (lane centres, right-hand side)
  const LIFE = {
    walkers: [
      { look: 0, path: [[13.5, 13.5], [25.5, 13.5]], speed: 1.0 },
      { look: 3, path: [[25.5, 13.5], [25.5, 22.5], [14.5, 22.5]], speed: 0.9, start: 0.3 },
      { look: 5, path: [[1.5, 22.5], [9.5, 22.5]], speed: 1.1, start: 0.5 },
      { look: 1, path: [[30.5, 22.5], [38.5, 22.5]], speed: 0.9, start: 0.7 },
      { look: 6, path: [[9.5, 13.5], [9.5, 22.5]], speed: 0.8, start: 0.2 },
      { look: 2, path: [[14.5, 22.5], [24.5, 22.5]], speed: 1.0, start: 0.8, hours: [7.5, 18] }
    ],
    cars: [
      { route: [[12.25, 12.25], [26.75, 12.25], [26.75, 23.75], [12.25, 23.75]], loop: true, look: 1, start: 0 },
      { route: [[28.25, 10.75], [10.75, 10.75], [10.75, 25.25], [28.25, 25.25]], loop: true, look: 3, start: 0.4 },
      { route: [[28.25, 10.75], [10.75, 10.75], [10.75, 25.25], [28.25, 25.25]], loop: true, look: 0, start: 0.85, day: true }
    ]
  };

  return {
    id: "city", name: CITY_NAME, W, H, outdoor: true, bg: "#5f8f4e",
    ground, edge: () => "grass", paint, buildings: BUILDINGS, decor, life: LIFE, looks: FRG.Maps.fundy && FRG.Maps.fundy.looks,
    spots: [],
    npcs: [],
    // Speedway Road: the east end of the north street leads out to Mercer Falls Speedway
    exits: [{ x: 39.4, y: 11.5, r: 1.4, to: "speedway", at: [2.5, 59.5], label: "Mercer Falls Speedway", verb: "go to the speedway" },
      { x: 0.6, y: 24.5, r: 1.5, road: "hwy", from: "city", label: "Route 2", verb: "drive to Fundy Road", when: () => FRG.Game.state.riding && FRG.Game.state.ride === "ev" }],
    spawn: [16.5, 31.6]
  };
})();
