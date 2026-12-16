window.FRG = window.FRG || {};

FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.fundy: the home town, Fundy Road. Ground tiles, buildings (with the spot in front of each door),
 * decoration, and the town's life (people walking, cars, gulls, a boat; see FRG.Life).
 *
 * Coordinates are tiles. x runs down-right on screen, y runs down-left. The Bay of Fundy is along the bottom
 * (high y), with red mud flats at low tide, a wharf and a lighthouse on the point.
 *
 * The town, north to south:
 *   - a ball field and the woods; houses along the lane (y 9-10)
 *   - Main Street (y 20-21): diner, parts store, town hall, fire hall, church; the park and library west of the trunk road
 *   - School Road (y 28-29): the school with its parking lot, the arena, the school field and the outdoor pool
 *   - Shore Road (y 35-36), the beach, the wharf and the lighthouse; west, it runs out to the shore trail and the farm
 * The old trunk road (x 12-13) runs the length of town past the garage, up to the closed logging road.
 *
 *   ground(x, y)  -> "grass" | "road" | "gravel" | "sidewalk" | "lawn" | "concrete" | "clay" | "pool" | "plank" | "mud" | "water" | "sand"
 *   BUILDINGS     -> { id, name, sprite, x, y, w, d, door: [x, y], desc, info? }   info: a place you can look at but not use yet
 *   decor()       -> [{ sprite, x, y, w, d, block }]
 */
FRG.Maps.fundy = (function () {
  const N = 48;

  function isRoad(x, y) {
    // every road is three tiles wide, so a car has room
    if (x >= 11 && x <= 13 && y <= 37) return true;                      // the trunk road
    if (y >= 19 && y <= 21) return true;                                 // Main Street
    if (y >= 9 && y <= 11 && x >= 14 && x <= 40) return true;            // the lane
    if (y >= 28 && y <= 30 && x >= 14 && x <= 36) return true;           // School Road (it ends at the salvage yard gate)
    if (x >= 29 && x <= 31 && y >= 21 && y <= 37) return true;           // Wharf Road
    if (y >= 35 && y <= 37 && x >= 0 && x <= 47) return true;            // Shore Road (west, it runs on to the farms)
    return false;
  }
  const inBox = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  // dirt paths on the east side, where no road joins the streets: the end of the lane down to Main Street, and down
  // past the salvage yard to Shore Road. With the trunk road they make a loop around town.
  const isPath = (x, y) => (inBox(x, y, 41, 9, 45, 11) || inBox(x, y, 44, 11, 45, 19) || inBox(x, y, 46, 22, 47, 34));
  function ground(x, y) {
    if (x < 0 || y < 0 || x >= N || y >= N) return "water";
    if ((x === 30 || x === 31) && y >= 38 && y <= 45) return "plank";            // the wharf
    if (inBox(x, y, 40, 38, 45, 40)) return y === 38 || x === 40 || x === 45 ? "sand" : "grass";   // the lighthouse point
    if (y >= 41) return "water";
    if (isRoad(x, y)) return "road";
    if (y >= 39) return "mud";                                                     // Fundy red mud at low tide
    if (y === 38) return "sand";
    if (isPath(x, y)) return "dirt";
    if (inBox(x, y, 3, 10, 5, 11)) return "water";                                 // the duck pond in the park
    if (inBox(x, y, 3, 18, 44, 18) || inBox(x, y, 14, 22, 28, 22)) return "sidewalk";  // Main Street sidewalks
    if (x === 6 && inBox(x, y, 6, 10, 6, 17)) return "sidewalk";                   // park paths
    if (y === 13 && inBox(x, y, 7, 13, 11, 13)) return "sidewalk";
    if (inBox(x, y, 3, 22, 11, 30)) return "gravel";                               // the garage lot
    if (inBox(x, y, 36, 23, 45, 33)) return "gravel";                              // salvage yard
    if (inBox(x, y, 21, 23, 24, 27)) return "concrete";                            // school parking lot
    if (inBox(x, y, 24, 31, 28, 34)) return inBox(x, y, 26, 32, 27, 33) ? "pool" : "concrete";   // the outdoor pool
    if (inBox(x, y, 15, 31, 23, 34)) return "lawn";                                // the school field
    if (inBox(x, y, 3, 3, 10, 8)) return inBox(x, y, 4, 4, 7, 7) ? "clay" : "lawn";   // the ball field
    if (inBox(x, y, 3, 10, 11, 17)) return "lawn";                                 // the park
    return "grass";
  }

  const BUILDINGS = [
    { id: "garage", name: "Fundy Road Garage", sprite: "garage", x: 4, y: 22, w: 6, d: 4, enter: "garage", door: [9.05, 26.55], desc: "Your great-uncle's garage. The bays are full of junk, and something sits under a tarp in the back." },
    { id: "home", name: "Your House", sprite: "houseSmall", x: 5, y: 31, w: 3, d: 2, desc: "A small house behind the garage. Somewhere to sleep." },
    { id: "mentor", name: "The Old Partner's House", sprite: "houseB", x: 25, y: 23, w: 3, d: 3, desc: "Your great-uncle's old business partner lives here. They used to be a Red Seal technician." },
    { id: "diner", name: "Tidewater Diner", sprite: "diner", x: 16, y: 14, w: 4, d: 3, out: [18.4, 17.75], desc: "Breakfast all day and the best gossip in town." },
    { id: "parts", name: "Bayside Parts & Supply", sprite: "parts", x: 22, y: 14, w: 4, d: 3, desc: "Parts, tools and shop equipment, and an owner who loves to explain what each part does." },
    { id: "townhall", name: "Town Hall", sprite: "townhall", x: 27, y: 13, w: 5, d: 4, desc: "Council meets here. The fleet contract for the plow, the school bus and the fire truck is decided here." },
    { id: "firehall", name: "Fire Hall", sprite: "firehall", x: 34, y: 14, w: 4, d: 3, desc: "Home of the town's only fire truck." },
    { id: "church", name: "St. Mary's Church", sprite: "church", x: 41, y: 13, w: 3, d: 4, door: [42.5, 17.8], info: true, desc: "The bell still rings on Sundays. The hall downstairs hosts the bean supper." },
    { id: "library", name: "Fundy Shore Library", sprite: "library", x: 8, y: 15, w: 3, d: 3, info: true, desc: "Free books, free Wi-Fi, and a shelf of old repair manuals nobody else reads.", verb: "read the tech library" },
    { id: "school", name: "Fundy Shore School", sprite: "school", x: 15, y: 23, w: 6, d: 4, door: [17.15, 27.55], info: true, desc: "Grades primary to 12. The bus parks in the lot. Your EPT class meets in the shop at the back of the gym." },
    { id: "arena", name: "Fundy Arena", sprite: "arena", x: 32, y: 23, w: 4, d: 4, info: true, desc: "Public skating on Saturdays and minor hockey all winter. The ice plant hums all day." },
    { id: "salvage", name: "Salvage Yard Office", sprite: "shed", x: 37, y: 24, w: 2, d: 2, desc: "Used parts from wrecks, and the town's tow truck." },
    { id: "lighthouse", name: "Fundy Point Light", sprite: "lighthouse", x: 42, y: 38, w: 2, d: 2, out: [42.6, 40.45], info: true, desc: "Built in 1898. The light still turns every night for the boats coming home." },
    { id: "houseA1", name: "Mrs. Doucet's house", sprite: "houseA", x: 16, y: 5, w: 3, d: 3 },
    { id: "houseA2", name: "Mr. LeBlanc's house", sprite: "houseC", x: 21, y: 5, w: 3, d: 3 },
    { id: "houseA3", name: "Jean-Luc's house", sprite: "houseB", x: 26, y: 5, w: 3, d: 3 },
    { id: "houseA4", name: "The Arsenault house", sprite: "houseA", x: 31, y: 5, w: 3, d: 3 },
    { id: "houseA5", name: "Abby's house", sprite: "houseC", x: 36, y: 5, w: 3, d: 3 },
    { id: "houseS2", name: "Mr. Nkemelu's house", sprite: "houseA", x: 32, y: 31, w: 3, d: 3 }
  ];
  BUILDINGS.forEach((b) => { if (!b.door) b.door = [b.x + b.w / 2, b.y + b.d + 0.55]; });
  const BUS_STOP = [17, 18], TRAILHEAD = [12.5, 0.9];

  // a small seeded random, so the town is the same for everyone
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

  // power lines between poles, cut into one-tile pieces so each piece sorts in depth with what's around it (one long
  // sprite was drawn over or under whole buildings). Pieces run along y; "@y" turns them to run along x.
  // poles: tile offsets of the poles along the line; returns [{ sprite, at }] with at = the tile offset of each piece
  function wires(poles) {
    const out = [];
    for (let i = 1; i < poles.length; i++) {
      const a = poles[i - 1], L = poles[i] - a;
      for (let k = 0; k <= L; k++) {
        const name = "wire_" + L + "_" + k;
        if (!FRG.Art.MAKERS[name]) FRG.Art.MAKERS[name] = () => FRG.Iso.sprite(1, 1, 90, (c, P) => {
          c.strokeStyle = "rgba(30,34,40,.75)"; c.lineWidth = 1;
          for (const x of [0.22, 0.82]) {
            c.beginPath(); let on = false;
            for (let q = 0; q <= 10; q++) {
              const ly = q / 10, sp = (k + ly - 0.5) / L;
              if (sp < 0 || sp > 1) continue;
              const z = 86 - L * 1.2 * 4 * sp * (1 - sp), pt = P(x, ly, z);
              on ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1]); on = true;
            }
            c.stroke();
          }
        }, { noShadow: true });
        out.push({ sprite: name, at: a + k });
      }
    }
    return out;
  }

  function decor() {
    const out = [], R = rng(2026);
    const taken = new Set();
    const key = (x, y) => x + "," + y;
    BUILDINGS.forEach((b) => { for (let i = -1; i <= b.w; i++) for (let j = -1; j <= b.d + 1; j++) taken.add(key(b.x + i, b.y + j)); });
    const put = (sprite, x, y, w, d, block) => { out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false }); for (let i = 0; i < Math.ceil(w || 1); i++) for (let j = 0; j < Math.ceil(d || 1); j++) taken.add(key(Math.floor(x) + i, Math.floor(y) + j)); };
    const free = (x, y) => !taken.has(key(x, y)) && ground(x, y) === "grass";

    // the bus shelter on Main Street, and the end of the trunk road where the old logging road starts
    put("busStop", BUS_STOP[0], BUS_STOP[1]);
    put("gateX", 11.5, 0, 2, 1);
    put("trailSign", 1, 34);                     // the shore trail, out to the farms
    // the garage lot: pumps by the road, a parked pickup, tires and crates
    put("pump", 3, 27); put("pump", 3, 29);
    put("truckYellow", 4.2, 29.4, 2, 1); put("tires", 3, 23); put("crates", 3, 24.6); put("tires", 10.1, 22.3);   // against the garage's side wall, on the ground (not on the building)
    // the lit sign by the road, once bought (FRG.Upgrades)
    out.push({ sprite: "upSign", x: 10.4, y: 28.2, w: 0.4, d: 1.6, when: () => FRG.Upgrades && FRG.Upgrades.has("sign") });
    // street lamps and hydrants along Main Street
    for (let x = 15; x <= 43; x += 4) put("lamp", x, 18, 1, 1);
    put("hydrant", 21, 18); put("hydrant", 33, 18); put("hydrant", 22, 22);   // (not at 14, 22: hidden behind the school, you bumped into it)
    put("bench", 18, 18, 1, 1, false); put("bench", 29, 18, 1, 1, false);
    put("flowers", 20, 18, 1, 1, false); put("flowers", 26, 18, 1, 1, false); put("flowers", 38, 17, 1, 1, false);
    // parked cars on Main Street

    // power poles and wires along the trunk road and Shore Road
    const TRUNK = [2, 8, 14, 24, 32], SHORE = [8, 14, 21, 35, 43];
    TRUNK.forEach((y) => put("pole", 10, y, 1, 1));   // (not at 26: right beside the office door, you walked into it)
    for (const w of wires(TRUNK)) out.push({ sprite: w.sprite, x: 10, y: w.at, w: 1, d: 1, block: false });
    SHORE.forEach((x) => put("pole@y", x, 34, 1, 1));
    for (const w of wires(SHORE)) out.push({ sprite: w.sprite + "@y", x: w.at, y: 34, w: 1, d: 1, block: false });

    // the ball field: backstop, bleachers, a bench for the dugout
    put("backstop", 3, 3, 2, 2, false); out[out.length - 1].walls = [[0, 0, 0.25, 2], [0, 0, 2, 0.25]]; put("bleachers", 6, 2, 2, 1); put("bench", 3, 6, 1, 1, false);
    // the park: duck pond, playground, gazebo, picnic tables, benches, flowers, lamps
    // the playground: sand under it (flat), the swing frame and slide block only where they stand, so you can walk
    // up to the swings and the slide (FRG.Play)
    put("sandPit", 3, 14, 3, 3, false); out[out.length - 1].flat = true;
    put("playground", 3, 14, 3, 3); out[out.length - 1].walls = [[0.22, 0.35, 0.38, 1.05], [1.92, 0.35, 2.08, 1.05], [1.85, 1.75, 2.65, 3.0]]; put("gazebo", 7, 10, 2, 2);
    // the gazebo: only its posts and rails block (benches inside, a gap in the front rail to walk in)
    out[out.length - 1].walls = [[0.12, 0.12, 0.28, 0.28], [1.72, 0.12, 1.88, 0.28], [0.12, 1.72, 0.28, 1.88], [1.72, 1.72, 1.88, 1.88],
      [0.12, 1.7, 0.72, 1.82], [1.28, 1.7, 1.88, 1.82], [1.7, 0.12, 1.82, 1.88]];
    for (const [x, y] of [[3, 12], [5, 12], [4, 12]]) put("reeds", x, y, 1, 1, false);
    put("bench", 5, 13, 1, 1, false); put("bench", 9, 12, 1, 1, false);
    put("picnic", 9, 11); put("picnic", 10, 14); put("flowers", 7, 14, 1, 1, false); put("flowers", 7, 17, 1, 1, false);
    put("lamp", 7, 13, 1, 1); put("signBoard", 10, 12, 1, 1);
    put("mapleRed", 3, 17); put("mapleOrange", 10, 10); put("birch", 4, 13, 1, 1, false);
    // the school: buses and cars in the lot, the field with its goals
    put("bus@y", 21, 23, 1, 3); put("vanSky@y", 23, 24, 1, 2); put("hatchRedF@y", 24, 23, 1, 2);
    put("goalY", 15, 32, 1, 2); put("goalY", 23, 32, 1, 2); put("bleachersBack", 18, 34, 2, 1);
    put("flag", 14, 26); put("bench", 14, 24, 1, 1, false);
    // the pool: a low fence with a gate on School Road, and a lifeguard chair
    for (let x = 24; x <= 28; x++) { if (x !== 25) put("fenceLowX", x, 31, 1, 1); put("fenceLowX", x, 34, 1, 1); }
    for (let y = 32; y <= 33; y++) { put("fenceLowY", 24, y, 1, 1); put("fenceLowY", 28, y, 1, 1); }
    put("lifeguard", 25, 33);
    // the arena
    put("flowers", 36, 27, 1, 1, false);
    // salvage yard: a fence around it (the gate faces School Road) and rows of wrecks
    for (let x = 36; x <= 45; x++) { put("fenceX", x, 23, 1, 1); put("fenceX", x, 33, 1, 1); }
    for (let y = 24; y <= 32; y++) { if (y < 28 || y > 30) put("fenceY", 36, y, 1, 1); put("fenceY", 45, y, 1, 1); }
    const wrecks = ["wreckRust", "wreckBlue", "wreckGreen"];
    for (let y = 27; y <= 31; y += 2) for (let x = 39; x <= 44; x += 3) if (R() < 0.85) put(wrecks[Math.floor(R() * 3)], x, y, 2, 1);
    put("tires", 43, 25); put("tires", 44, 25); put("towTruck", 40, 25, 2, 1);
    // the shore: the wharf with a boat and traps, picnic tables, the lighthouse point
    put("boat", 32, 41, 2, 3, true); put("traps", 29, 39); put("traps", 29, 40);
    put("boatSkiff", 28.8, 42.2, 1.1, 2, true);  // a skiff tied up on the other side of the wharf
    put("picnic", 20, 38); put("picnic", 24, 38); put("bench", 36, 38, 1, 1, false);
    for (const [x, y] of [[44, 40], [45, 39], [40, 39]]) put("rock", x, y);
    // a forest along the top and left edges, and trees scattered on the grass
    for (let y = 0; y < 38; y++) for (let x = 0; x < N; x++) {
      if (!free(x, y) || isRoad(x, y)) continue;
      const edge = x < 3 || (y < 3 && x > 10) || x > 44;
      const p = edge ? 0.55 : 0.08;
      if (R() < p) {
        const r = R();
        put(r < 0.45 ? "pine" : r < 0.65 ? "mapleRed" : r < 0.82 ? "mapleOrange" : r < 0.92 ? "birch" : "bush", x, y, 1, 1, r < 0.92);
      } else if (!edge && R() < 0.03) put(R() < 0.5 ? "rock" : "flowers", x, y, 1, 1, false);
    }
    return out;
  }

  // road markings and lines painted on the ground (drawn once into the ground picture)
  function paint(c, P, dash) {
    const W = "#e9e2d0", Y = "#e9c84a";
    const line = (x0, y0, x1, y1, col, w) => { const [a, b] = P(x0, y0), [e, f] = P(x1, y1); c.strokeStyle = col; c.lineWidth = w || 2; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
    const near = (v, lo, hi) => v >= lo && v <= hi;
    // centre lines, broken at the crossings
    for (let y = 0; y <= 36; y += 2) if (!near(y, 18, 22) && !near(y, 27, 31) && y < 34) dash(c, 12.5, y + 0.2, 12.5, y + 0.8, Y);
    for (let x = 0; x < N; x += 2) if (!near(x, 10, 14) && !near(x, 28, 32)) dash(c, x + 0.2, 20.5, x + 0.8, 20.5, Y);
    for (let x = 1; x < 47; x += 2) if (!near(x, 10, 14) && !near(x, 28, 32)) dash(c, x + 0.2, 36.5, x + 0.8, 36.5);
    for (let x = 15; x < 36; x += 2) if (!near(x, 28, 32)) dash(c, x + 0.2, 29.5, x + 0.8, 29.5);
    for (let x = 15; x < 40; x += 2) dash(c, x + 0.2, 10.5, x + 0.8, 10.5);
    for (let y = 22; y < 35; y += 2) if (!near(y, 27, 31)) dash(c, 30.5, y + 0.2, 30.5, y + 0.8, Y);
    // crosswalks at the corner of Main Street and the trunk road, and in front of the school
    for (let k = 0.15; k < 3; k += 0.3) { line(14.15, 19 + k, 14.85, 19 + k, W, 3); line(11 + k, 18.15, 11 + k, 18.85, W, 3); line(17.4 + k * 0.4, 28.1, 17.4 + k * 0.4, 30.9, W, 3); }
    // school parking stalls and the bus lane
    for (let x = 22; x <= 25; x++) line(x, 23.1, x, 25.6, W, 1.5);
    c.font = "800 14px Archivo, Arial"; c.fillStyle = "rgba(233,226,208,.8)"; c.save(); const [bx, by] = P(21.5, 26.6); c.setTransform(1, 0.5, -1, 0.5, bx, by); c.textAlign = "center"; c.fillText("BUS", 0, 0); c.restore();
    // the school field: border, half way line and centre circle
    const fl = [[15.3, 31.3], [23.7, 31.3], [23.7, 34.7], [15.3, 34.7]];
    for (let i = 0; i < 4; i++) line(fl[i][0], fl[i][1], fl[(i + 1) % 4][0], fl[(i + 1) % 4][1], "rgba(255,255,255,.75)", 2);
    line(19.5, 31.3, 19.5, 34.7, "rgba(255,255,255,.75)", 2);
    c.beginPath(); for (let a = 0; a <= 6.3; a += 0.2) { const [px, py] = P(19.5 + Math.cos(a) * 1.1, 33 + Math.sin(a) * 1.1); a ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    // the ball field: base paths, foul lines and bases
    const home = [4.5, 4.5], b1 = [7.2, 4.5], b2 = [7.2, 7.2], b3 = [4.5, 7.2];
    line(home[0], home[1], 10.8, home[1], "rgba(255,255,255,.8)", 2); line(home[0], home[1], home[0], 8.8, "rgba(255,255,255,.8)", 2);
    c.fillStyle = "#86b86f"; c.beginPath(); [[5.3, 5.3], [6.6, 5.3], [6.6, 6.6], [5.3, 6.6]].forEach(([x, y], i) => { const [px, py] = P(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.fill();
    for (const [x, y] of [home, b1, b2, b3]) { const [px, py] = P(x, y); c.fillStyle = "#f4efe4"; c.fillRect(px - 4, py - 2, 8, 4); }
    // the pool: lane ropes and a darker deep end
    c.fillStyle = "rgba(20,60,110,.18)"; c.beginPath(); [[26, 33], [28, 33], [28, 34], [26, 34]].forEach(([x, y], i) => { const [px, py] = P(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.fill();
    for (const x of [26.67, 27.33]) line(x, 32.1, x, 33.9, "rgba(255,255,255,.6)", 1.5);
    // the path out to the lighthouse
    for (let k = 0; k < 4; k++) { const [px, py] = P(43 + (k % 2) * 0.3, 37.9 + k * 0.35); c.fillStyle = "#c9c3b5"; c.beginPath(); c.ellipse(px, py, 7, 3.5, 0, 0, 7); c.fill(); }
  }

  // looks for the townsfolk
  const LOOKS = [
    { skin: "#e8b48a", hair: "#6b4a2e", shirt: "#c8553d", pants: "#2a3440" },
    { skin: "#8d5a3b", hair: "#1f1a17", shirt: "#e0a23b", pants: "#3a3a3a" },
    { skin: "#f1c9a5", hair: "#c9c9c9", shirt: "#3f6e8c", pants: "#5a4a3a" },
    { skin: "#c68e63", hair: "#2a1d14", shirt: "#2f7d6d", pants: "#2a3440" },
    { skin: "#e8b48a", hair: "#e0b04a", shirt: "#7a4a9a", pants: "#3f6e8c" },
    { skin: "#5e3c28", hair: "#1f1a17", shirt: "#f4efe4", pants: "#2a3440" },
    { skin: "#f1c9a5", hair: "#a8452b", shirt: "#5a6b3a", pants: "#3a3a3a" }
  ];
  const LIFE = {
    // ping-pong walks along paths, or wandering inside a box; hours: when they are out
    walkers: [
      { look: 0, path: [[19.5, 18.9], [43.5, 18.9]], speed: 1.1 },
      { look: 1, path: [[43, 18.1], [19.5, 18.1]], speed: 1.0, start: 0.4 },
      { look: 2, path: [[14.6, 27.6], [28.6, 27.6]], speed: 0.9 },
      { look: 3, path: [[5, 38.5], [19.4, 38.5]], speed: 1.0 },
      { look: 6, path: [[30.6, 38.4], [30.9, 44.2]], speed: 0.7, pause: 6 },
      { look: 4, path: [[6.5, 17.6], [6.5, 13.85], [11.5, 13.85]], speed: 1.0 },
      { look: 5, path: [[14.5, 8.55], [40, 8.55]], speed: 1.1, start: 0.6 },
      { look: 2, path: [[22.5, 22.5], [29.4, 22.5]], speed: 0.9, start: 0.2 },
      // a pick-up soccer game: two on each side, chasing the ball (see games)
      { look: 1, wander: [16, 31.6, 22.6, 34.4], run: true, hours: [8, 19], chase: 1 },
      { look: 4, wander: [16, 31.6, 22.6, 34.4], run: true, hours: [8, 19], chase: -1 },
      { look: 6, wander: [16, 31.6, 22.6, 34.4], run: true, hours: [15, 19], chase: 1, speed: 0.85 },
      { look: 2, wander: [16, 31.6, 22.6, 34.4], run: true, hours: [15, 19], chase: -1, speed: 0.9 },
      { look: 0, wander: [2.6, 13.2, 7.2, 17.2], hours: [8, 20] }
    ],
    // cars drive in their lane (lane centres), turning at each corner; "wrap" cars drive off one edge and come back on the other
    cars: [
      { route: [[13.25, 21.25], [29.75, 21.25], [29.75, 35.75], [13.25, 35.75]], loop: true, look: 0, start: 0 },
      { route: [[13.25, 21.25], [29.75, 21.25], [29.75, 35.75], [13.25, 35.75]], loop: true, look: 4, start: 0.5 },
      { route: [[49, 19.75], [-2, 19.75]], look: 2, start: 0.1 },
      { route: [[-2, 21.25], [49, 21.25]], look: 3, start: 0.65 },
      { route: [[49, 19.75], [-2, 19.75]], look: 1, start: 0.7, day: true }
    ],
    // the soccer ball on the school field, and a game of catch on the ball diamond
    games: [{ kind: "soccer", box: [15.8, 31.8, 22.8, 34.2], hours: [8, 19] },
      { kind: "catch", at: [[5.2, 6.6], [8.2, 4.4]], looks: [3, 7], hours: [9, 19] }],
    boats: [{ sprites: ["boat@y", "boatBlue@y", "boatGreen@y", "boatSail@y"], y: 44.2, x0: -4, x1: 52, speed: 0.55 },
      { sprites: ["boatSkiff@y", "boatDory@y", "boatSail@y"], y: 46.4, x0: -30, x1: 52, speed: 0.8 }],
    gulls: [[22, 41, 3], [36, 39, 2.4], [8, 42, 3.5], [44, 43, 2.6], [28, 45, 2]],
    // chimneys: [house id, x, y, height in px] for winter smoke
    chimneys: ["houseA1", "houseA2", "houseA3", "houseA4", "houseA5", "houseS2", "mentor", "home"]
  };

  return {
    id: "fundy", name: "Fundy Road", W: N, H: N, outdoor: true, bg: "#47723e",
    ground, edge: (x, y) => (y >= 41 ? "water" : "woods"), paint, isRoad,
    buildings: BUILDINGS, decor, life: LIFE, looks: LOOKS,
    // sit on the end of the wharf, legs over the water (FRG.Play): walk out to the end
    seats: [[30.6, 45.9, Math.PI / 2, 0, 30.6, 45.75, Math.PI / 2], [31.4, 45.9, Math.PI / 2, 0, 31.4, 45.75, Math.PI / 2]],
    spots: [
      { id: "busStop", x: BUS_STOP[0] + 0.5, y: BUS_STOP[1] + 1.2, r: 1.4, label: "Bus stop", verb: "check the bus times" },
      { id: "trailhead", x: TRAILHEAD[0], y: TRAILHEAD[1] + 0.6, r: 1.4, label: "Old logging road", verb: "look", when: () => !(FRG.Game.state.riding && FRG.Game.state.ride === "dirt") },
      { id: "pool", x: 25.5, y: 30.6, r: 1.1, label: "Outdoor pool", verb: "look" },
      { id: "ballField", x: 8.5, y: 9.2, r: 1.4, label: "Ball field", verb: "look" }
    ],
    npcs: [],
    // west: Shore Road out to the farms (on foot, straight there; riding, along the road). East: Route 2, by car
    exits: [{ x: 0.6, y: 36.5, r: 1.4, to: "farm", at: [32.6, 22.5], h: Math.PI, road: "shore", from: "fundy", label: "Shore Road", verb: "go out to the farms" },
      { x: TRAILHEAD[0], y: TRAILHEAD[1] + 0.6, r: 1.4, road: "log", from: "fundy", label: "Old logging road", verb: "ride up the logging road", when: () => FRG.Game.state.riding && FRG.Game.state.ride === "dirt" },
      { x: 47.4, y: 20.5, r: 1.5, road: "hwy", from: "fundy", label: "Route 2", verb: "drive to Mercer Falls", when: () => FRG.Game.state.riding && FRG.Game.state.ride === "ev" }],
    spawn: [10.2, 27.3],                         // a new game starts on the garage lot, by the door
    busAt: [BUS_STOP[0] + 0.5, BUS_STOP[1] + 1.2], // the bus lets you off at the stop
    waterDist: (p) => Math.max(0, 41 - p.y)
  };
})();
