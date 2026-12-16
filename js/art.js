window.FRG = window.FRG || {};

/**
 * FRG.Art: every picture in the town, drawn in code in the isometric style and cached.
 *   get(name)            a building, vehicle or decoration sprite (see FRG.Iso.sprite)
 *   lights               where each sprite has a light at night (lamps, windows), in its own pixels
 *
 * Palette: warm cream walls, barn red, harbour blue, amber, spruce green. Flat colours with simple light and shade.
 */
FRG.Art = (function () {
  const I = FRG.Iso;
  const { box, roof, flatRoof, wall, wallR, wallText, poly, shade } = I;
  const cache = {};
  const lights = {};      // name -> [[px, py, radius]] in the sprite's own canvas
  const FONT = (px, w) => `${w || 800} ${px}px Archivo, Arial, sans-serif`;
  const GLASS = "#9fc6d6", DARK = "#2a2f36";

  // windows on the front-left wall at height z0..z1, spread from x0 to x1
  function windowsL(c, P, y, xs, z0, z1, frame) {
    xs.forEach(([a, b]) => { if (frame) wall(c, P, y, a - 0.06, b + 0.06, z0 - 3, z1 + 3, frame); wall(c, P, y + 0.005, a, b, z0, z1, GLASS); });
  }
  function windowsR(c, P, x, ys, z0, z1, frame) {
    ys.forEach(([a, b]) => { if (frame) wallR(c, P, x, a - 0.06, b + 0.06, z0 - 3, z1 + 3, frame); wallR(c, P, x + 0.005, a, b, z0, z1, GLASS); });
  }
  function door(c, P, y, x0, x1, h, col) { wall(c, P, y, x0, x1, 0, h, col); wall(c, P, y + 0.006, x0 + 0.04, x1 - 0.04, h - 4, h - 1, shade(col, 1.3)); }
  const lightAt = (name, P, x, y, z, r) => { const [a, b] = P(x, y, z); (lights[name] = lights[name] || []).push([a, b, r]); };

  const MAKERS = {
    garage: () => I.sprite(6, 4, 132, (c, P) => {
      box(c, P, 0, 0, 0, 6, 4, 82, "#efe6d2");
      wall(c, P, 4.002, 0, 6, 0, 8, "#c9bfa8");
      // two bay doors and the office door
      [[0.35, 2.15], [2.5, 4.3]].forEach(([a, b], i) => {
        wall(c, P, 4.004, a - 0.06, b + 0.06, 0, 54, "#d8ceb6");
        wall(c, P, 4.006, a, b, 0, 50, i ? DARK : "#3f6e8c");
        if (!i) for (let z = 8; z < 50; z += 8) wall(c, P, 4.008, a, b, z, z + 2, "#5c8ba8");
      });
      door(c, P, 4.006, 4.75, 5.35, 38, "#6b4a2e");
      // the office door: a sign and a step, so it reads as the way in
      wall(c, P, 4.01, 4.6, 5.5, 41, 49, "#2f3b45"); wallText(c, P, 5.05, 4.012, 45, "OFFICE", FONT(6), "#f6d58e", 0.9);
      box(c, P, 4.65, 4, 0, 0.8, 0.3, 3, "#b9b4a8");
      windowsL(c, P, 4.006, [[5.45, 5.85]], 22, 40, "#d8ceb6");
      // sign over the bays, and a painted sign on the side facing the road
      wall(c, P, 4.01, 0.5, 4.2, 58, 72, "#2f3b45");
      wallText(c, P, 2.35, 4.012, 65, "FUNDY ROAD GARAGE", FONT(9.5), "#f6d58e", 3.7);
      windowsR(c, P, 6.005, [[0.6, 1.5], [2.4, 3.3]], 26, 46, "#d8ceb6");
      roof(c, P, 6, 4, 82, 34, "#c8553d");
      lightAt("garage", P, 4.75, 4.2, 44, 36);
    }),
    houseSmall: () => I.sprite(3, 2, 90, (c, P) => {
      box(c, P, 0, 0, 0, 3, 2, 42, "#e6dcc6");
      door(c, P, 2.006, 1.25, 1.75, 30, "#2f5d8c");
      windowsL(c, P, 2.006, [[0.35, 0.95], [2.05, 2.65]], 14, 30, "#fff");
      windowsR(c, P, 3.005, [[0.6, 1.4]], 14, 30, "#fff");
      roof(c, P, 3, 2, 42, 24, "#5c5f66");
      box(c, P, 2.2, 0.3, 50, 0.35, 0.35, 22, "#8a5a44");
      lightAt("houseSmall", P, 0.65, 2.1, 22, 26);
    }),
    houseA: () => house("houseA", "#f1e4c8", "#3f6e8c", "#2f7d6d"),
    houseB: () => house("houseB", "#dfe7ec", "#7a4a9a", "#a8324a"),
    houseC: () => house("houseC", "#f3d9c4", "#2f7d6d", "#2f5d8c"),
    diner: () => I.sprite(4, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 46, "#2f7d6d");
      wall(c, P, 3.004, 0, 4, 0, 10, "#e9e2d0");
      windowsL(c, P, 3.006, [[0.25, 1.65], [2.35, 3.75]], 12, 34, "#e9e2d0");
      door(c, P, 3.006, 1.8, 2.2, 34, "#e9e2d0");
      for (let k = 0; k < 8; k++) wall(c, P, 3.01, k * 0.5, k * 0.5 + 0.25, 36, 42, k % 2 ? "#c8553d" : "#f4efe4");
      flatRoof(c, P, 4, 3, 46, "#d9d2c2");
      box(c, P, 0.6, 2.6, 46, 2.8, 0.15, 18, "#f6d58e");
      wallText(c, P, 2, 2.76, 55, "TIDEWATER DINER", FONT(9.5), "#2f3b45", 2.8);
      lightAt("diner", P, 1, 3.1, 22, 40); lightAt("diner", P, 3, 3.1, 22, 40);
    }),
    parts: () => I.sprite(4, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 50, "#3f6e8c");
      windowsL(c, P, 3.006, [[0.25, 1.6], [2.4, 3.75]], 10, 34, "#e9e2d0");
      door(c, P, 3.006, 1.75, 2.25, 36, "#e9e2d0");
      flatRoof(c, P, 4, 3, 50, "#c9cdd2");
      box(c, P, 0.3, 2.65, 50, 3.4, 0.12, 18, "#e0a23b");
      wallText(c, P, 2, 2.78, 59, "BAYSIDE PARTS & SUPPLY", FONT(8.5), "#1f2328", 3.4);
      lightAt("parts", P, 1, 3.1, 22, 40); lightAt("parts", P, 3, 3.1, 22, 40);
    }),
    townhall: () => I.sprite(5, 4, 142, (c, P) => {
      box(c, P, 0, 0, 0, 5, 4, 64, "#a5493a");
      wall(c, P, 4.004, 0, 5, 0, 6, "#e9e2d0");
      windowsL(c, P, 4.006, [[0.4, 0.9], [1.3, 1.8], [3.2, 3.7], [4.1, 4.6]], 20, 46, "#f4efe4");
      wall(c, P, 4.006, 2.05, 2.95, 0, 48, "#f4efe4"); door(c, P, 4.01, 2.2, 2.8, 40, "#2f3b45");
      windowsR(c, P, 5.005, [[0.6, 1.2], [1.7, 2.3], [2.8, 3.4]], 20, 46, "#f4efe4");
      roof(c, P, 5, 4, 64, 30, "#3d4852");
      box(c, P, 2.1, 1.6, 88, 0.8, 0.8, 26, "#f4efe4");
      // the cupola's cap: its two faces toward you (the front one, y = 2.4, and the right one, x = 2.9)
      poly(c, [P(2.1, 2.4, 114), P(2.9, 2.4, 114), P(2.5, 2, 136)], "#3d4852");
      poly(c, [P(2.9, 1.6, 114), P(2.9, 2.4, 114), P(2.5, 2, 136)], shade("#3d4852", 0.8));
      wall(c, P, 4.01, 1.4, 3.6, 52, 62, "#f4efe4");
      wallText(c, P, 2.5, 4.012, 57, "TOWN HALL", FONT(9.5), "#2f3b45", 2.2);
      lightAt("townhall", P, 2.5, 4.2, 30, 44);
    }),
    firehall: () => I.sprite(4, 3, 90, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 56, "#b3261e");
      wall(c, P, 3.004, 0.4, 2.6, 0, 46, "#f4efe4"); wall(c, P, 3.006, 0.5, 2.5, 0, 42, "#9fb3c1");
      for (let z = 6; z < 42; z += 9) wall(c, P, 3.008, 0.5, 2.5, z, z + 2, "#7f95a5");
      door(c, P, 3.006, 3, 3.5, 36, "#f4efe4");
      flatRoof(c, P, 4, 3, 56, "#d9d2c2");
      wall(c, P, 3.01, 0.6, 2.4, 47, 55, "#f4efe4");
      wallText(c, P, 1.5, 3.012, 51, "FIRE HALL", FONT(8.5), "#b3261e", 1.8);
      lightAt("firehall", P, 3.25, 3.2, 40, 30);
    }),
    school: () => I.sprite(5, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 5, 3, 48, "#d9a453");
      windowsL(c, P, 3.006, [[0.3, 1.1], [1.4, 2.2], [3, 3.8], [4.1, 4.8]], 16, 36, "#f4efe4");
      door(c, P, 3.006, 2.35, 2.85, 36, "#2f5d8c");
      flatRoof(c, P, 5, 3, 48, "#c9bfa8");
      wall(c, P, 3.01, 1.8, 3.4, 39, 47, "#2f3b45");
      wallText(c, P, 2.6, 3.012, 43, "SCHOOL", FONT(8), "#f6d58e", 1.6);
    }),
    shed: () => I.sprite(2, 2, 70, (c, P) => {
      box(c, P, 0, 0, 0, 2, 2, 40, "#8a929c");
      for (let k = 0.2; k < 2; k += 0.3) wall(c, P, 2.004, k, k + 0.04, 0, 40, "#6b737c");
      door(c, P, 2.006, 0.7, 1.2, 30, "#c8553d");
      flatRoof(c, P, 2, 2, 40, "#6b737c");
      box(c, P, 0.1, 1.85, 40, 1.8, 0.1, 12, "#f6d58e");
      wallText(c, P, 1, 1.96, 46, "SALVAGE", FONT(8), "#2f3b45", 1.8);
      lightAt("shed", P, 0.95, 2.2, 32, 26);
    }),

    pine: () => I.sprite(1, 1, 86, (c, P) => { box(c, P, 0.42, 0.42, 0, 0.16, 0.16, 14, "#6b4a2e"); cone(c, P, 0.5, 0.5, 10, 84, 20, "#2f6b40"); }),
    mapleRed: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#c8553d"); }),
    mapleOrange: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#e0912f"); }),
    birch: () => I.sprite(1, 1, 70, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 30, "#efeae0"); blob(c, P, 0.5, 0.5, 46, 15, "#e9c84a"); }),
    // the same leafy trees in spring and summer (FRG.World picks them by season; the names above are the fall colours)
    mapleSpring: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#8cc45a"); }),
    blossom: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#e9a9c1"); speckle(c, P, 0.5, 0.5, 40, 15, ["#f8eef2", "#fbd3e2"], 14); }),
    mapleGreen: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#3f8a3a"); }),
    mapleGreen2: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#5a9a44"); }),
    birchGreen: () => I.sprite(1, 1, 70, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 30, "#efeae0"); blob(c, P, 0.5, 0.5, 46, 15, "#7fb24f"); }),
    bush: () => I.sprite(1, 1, 24, (c, P) => blob(c, P, 0.5, 0.5, 8, 13, "#3e8a3a")),
    rock: () => I.sprite(1, 1, 16, (c, P) => { box(c, P, 0.25, 0.3, 0, 0.5, 0.4, 11, "#9a958b"); }),
    lamp: () => I.sprite(1, 1, 70, (c, P) => {
      box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 60, "#3d4852");
      box(c, P, 0.35, 0.35, 58, 0.3, 0.3, 8, "#f6d58e");
      lightAt("lamp", P, 0.5, 0.5, 60, 70);
    }, { noShadow: true }),
    bench: () => I.sprite(1, 1, 20, (c, P) => { box(c, P, 0.1, 0.3, 8, 0.8, 0.35, 4, "#8a5a44"); box(c, P, 0.1, 0.3, 12, 0.8, 0.06, 10, "#8a5a44"); box(c, P, 0.15, 0.55, 0, 0.06, 0.06, 8, DARK); box(c, P, 0.8, 0.55, 0, 0.06, 0.06, 8, DARK); }),
    pump: () => I.sprite(1, 1, 48, (c, P) => {
      box(c, P, 0.15, 0.15, 0, 0.7, 0.7, 4, "#c9cdd2");
      box(c, P, 0.3, 0.3, 4, 0.4, 0.4, 38, "#c8553d");
      wall(c, P, 0.705, 0.35, 0.65, 24, 34, "#efe8d6");
      box(c, P, 0.28, 0.28, 42, 0.44, 0.44, 4, "#f6d58e");
    }),
    tires: () => I.sprite(1, 1, 26, (c, P) => tireStack(c, P, 3)),
    crates: () => I.sprite(1, 1, 32, (c, P) => { box(c, P, 0.1, 0.1, 0, 0.8, 0.8, 15, "#b98a4e"); box(c, P, 0.25, 0.25, 15, 0.5, 0.5, 13, "#c99a5e"); }),
    traps: () => I.sprite(1, 1, 22, (c, P) => { box(c, P, 0.15, 0.15, 0, 0.7, 0.55, 10, "#a8b56a"); box(c, P, 0.2, 0.25, 10, 0.6, 0.45, 9, "#c8553d"); }),
    fenceX: () => I.sprite(1, 1, 24, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 22, "#6b5a48"); box(c, P, 0, 0.48, 8, 1, 0.04, 3, "#8a7a68"); box(c, P, 0, 0.48, 17, 1, 0.04, 3, "#8a7a68"); }, { noShadow: true }),
    fenceY: () => I.sprite(1, 1, 24, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 22, "#6b5a48"); box(c, P, 0.48, 0, 8, 0.04, 1, 3, "#8a7a68"); box(c, P, 0.48, 0, 17, 0.04, 1, 3, "#8a7a68"); }, { noShadow: true }),
    truckYellow: () => pickup("#e0a23b"),
    carBlue: () => car("#3f6e8c"),
    carRed: () => car("#c8553d"),
    towTruck: () => I.sprite(2, 1, 50, (c, P) => { vehicle(c, P, "#e9e2d0", true); box(c, P, 1.3, 0.4, 20, 0.12, 0.12, 26, "#3d4852"); poly(c, [P(1.36, 0.46, 46), P(1.95, 0.46, 30), P(1.95, 0.5, 28), P(1.36, 0.5, 42)], "#3d4852"); }),
    bus: () => I.sprite(3, 1, 52, (c, P) => {
      box(c, P, 0, 0.05, 7, 3, 0.9, 34, "#f2b705");
      for (let k = 0; k < 5; k++) wall(c, P, 0.955, 0.25 + k * 0.52, 0.65 + k * 0.52, 26, 36, GLASS);
      wall(c, P, 0.956, 0, 3, 18, 20, DARK);
      flatRoof(c, P, 3, 0.95, 41, "#e0a800");
      wheels(c, P, [0.5, 2.4]);
    }),
    wreckRust: () => wreck("#9a5a3a"),
    wreckBlue: () => wreck("#5c7f9c"),
    wreckGreen: () => wreck("#5e7f5a"),
    // boats: the lobster boat MISS FUNDY, and others of different sizes, shapes and colours (boatMake below)
    boat: () => boatMake({}),
    boatBlue: () => boatMake({ W: 2.2, L: 3.6, hull: "#2f5d8c", trim: "#f4efe4", cabin: [1.2, 1.3, 26], name: "SEA SPRAY", nameCol: "#f4efe4" }),
    boatGreen: () => boatMake({ W: 1.8, L: 2.8, hull: "#4f7a45", trim: "#e9c84a", cabin: [0.6, 0.8, 20], name: "LUCKY 7", nameCol: "#f4efe4" }),
    boatSkiff: () => boatMake({ W: 1.1, L: 2.0, hull: "#d9772e", trim: "#6b4a2a", top: 13, cabin: null, motor: true, name: "" }),
    boatDory: () => boatMake({ W: 1.2, L: 2.4, hull: "#e8c547", trim: "#2f5d8c", top: 12, cabin: null, oars: true, name: "" }),
    boatSail: () => boatMake({ W: 1.4, L: 2.8, hull: "#f4efe4", trim: "#2b3f63", top: 15, cabin: null, sail: "#f8f5ee", name: "" }),
  };

  // a boat, bow toward +y (so "@y" sails along x). W: beam, L: length (tiles); hull and trim colours; top: the rail height (px);
  // cabin: [y from the stern, length, height] or null; name on the near side; motor (an outboard), oars, or a sail.
  function boatMake(o) {
    const W = o.W || 2, L = o.L || 3, top = o.top || 20, hull = o.hull || "#f4efe4", trim = o.trim || "#c8553d";
    const x0 = 0.1, x1 = W - 0.1, ys = L * 0.8, mid = W / 2, h = o.sail ? 110 : o.cabin ? top + o.cabin[2] + 14 : top + 16;
    return I.sprite(W, L, h, (c, P) => {
      poly(c, [P(x0, 0, 6), P(x1, 0, 6), P(x1, ys, 6), P(mid, L, 6), P(x0, ys, 6)], hull);
      poly(c, [P(x0, ys, 6), P(mid, L, 6), P(mid, L, top), P(x0, ys, top)], shade(hull, 0.94));
      poly(c, [P(x1, 0, 6), P(x1, ys, 6), P(mid, L, 6), P(mid, L, top), P(x1, ys, top), P(x1, 0, top)], shade(hull, 0.84));
      // a stripe of the trim colour along the waterline on the near sides
      poly(c, [P(x1, 0, 6), P(x1, ys, 6), P(mid, L, 6), P(mid, L, 9), P(x1, ys, 9), P(x1, 0, 9)], shade(trim, 0.85));
      poly(c, [P(x0, 0, top), P(x1, 0, top), P(x1, ys, top), P(mid, L, top), P(x0, ys, top)], o.cabin === null ? shade(hull, 0.55) : trim);
      if (o.cabin === null) poly(c, [P(x0 + 0.1, 0.1, top), P(x1 - 0.1, 0.1, top), P(x1 - 0.1, ys, top), P(mid, L - 0.25, top), P(x0 + 0.1, ys, top)], shade(trim, 0.9));
      if (o.cabin !== null) {
        const [cy, cl, ch] = o.cabin || [0.8, 1, 24], cx0 = W * 0.2, cw = W * 0.6;
        box(c, P, cx0, cy, top, cw, cl, ch, o.cabCol || "#f4efe4");
        wall(c, P, cy + cl + 0.005, cx0 + 0.1, cx0 + cw - 0.1, top + ch * 0.5, top + ch * 0.85, GLASS);
      }
      if (o.motor) { box(c, P, mid - 0.15, -0.12, top - 6, 0.3, 0.2, 14, "#2b2e33"); box(c, P, mid - 0.05, -0.08, 0, 0.1, 0.1, top - 6, "#3d4852"); }
      if (o.oars) for (const x of [x0 - 0.25, x1 + 0.05]) box(c, P, x, L * 0.35, top - 1, 0.2, 0.9, 1.5, "#a7743f");
      if (o.sail) {
        const my = L * 0.55;
        box(c, P, mid - 0.04, my - 0.04, top, 0.08, 0.08, 86, "#9aa1a8");
        poly(c, [P(mid, my, top + 10), P(mid, my, top + 84), P(mid, my - L * 0.5, top + 12)], o.sail);
        poly(c, [P(mid, my + 0.05, top + 18), P(mid, my + 0.05, top + 74), P(mid, my + L * 0.38, top + 16)], shade(o.sail, 0.9));
        box(c, P, mid - 0.03, my - L * 0.5, top + 10, 0.06, L * 0.5, 2, "#9aa1a8");
      }
      // the name along the hull's long side (the side facing +x), so it reads along the boat (and turns with "@y")
      const name = o.name == null ? "MISS FUNDY" : o.name;
      if (name) { const p0 = P(x1 + 0.005, L * 0.4, 13), p1 = P(x1 + 0.005, L * 0.73, 13); let dx = p1[0] - p0[0], dy = p1[1] - p0[1]; if (dx < 0) { dx = -dx; dy = -dy; }
        c.save(); c.setTransform(1, dy / dx, 0, 1, p0[0], p0[1]); c.font = FONT(7, 700); c.fillStyle = o.nameCol || "#2f3b45"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, 0, 0); c.restore(); }
    }, { noShadow: true });
  }
  function house(name, walls, roofCol, doorCol) {
    return I.sprite(3, 3, 96, (c, P) => {
      box(c, P, 0, 0, 0, 3, 3, 44, walls);
      door(c, P, 3.006, 1.25, 1.75, 32, doorCol);
      windowsL(c, P, 3.006, [[0.35, 0.95], [2.05, 2.65]], 16, 32, "#fff");
      windowsR(c, P, 3.005, [[0.5, 1.2], [1.8, 2.5]], 16, 32, "#fff");
      // the chimney stands on the far slope, so the near slope is drawn over its foot
      roof(c, P, 3, 3, 44, 30, roofCol, null, () => box(c, P, 2.2, 0.5, 48, 0.4, 0.4, 30, "#8a5a44"));
      lightAt(name, P, 0.65, 3.1, 24, 26); lightAt(name, P, 2.35, 3.1, 24, 26);
    });
  }
  function cone(c, P, x, y, z0, z1, r, col) {
    const [bx, by] = P(x, y, z0), [, ty] = P(x, y, z1);
    for (let k = 0; k < 3; k++) {
      const top = ty + k * 18, base = by - k * 14, rr = r - k * 3;
      c.fillStyle = col; c.beginPath(); c.moveTo(bx - rr, base); c.lineTo(bx, top); c.lineTo(bx + rr, base); c.closePath(); c.fill();
      c.fillStyle = shade(col, 1.25); c.beginPath(); c.moveTo(bx - rr, base); c.lineTo(bx, top); c.lineTo(bx - 2, base + 2); c.closePath(); c.fill();
    }
  }
  const green = (col) => { const n = parseInt(col.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return g > r && g > b; };
  // little dots over a tree's leaves (blossoms)
  function speckle(c, P, x, y, z, r, cols, n) {
    const [bx, by] = P(x, y, z);
    for (let k = 0; k < n; k++) { const a = k * 2.4, d = r * Math.sqrt((k + 0.5) / n); c.fillStyle = cols[k % cols.length]; c.fillRect(Math.round(bx - 1 + Math.cos(a) * d), Math.round(by - 4 + Math.sin(a) * d * 0.9), 2, 2); }
  }
  function blob(c, P, x, y, z, r, col) {
    const [bx, by] = P(x, y, z);
    // in winter the leaves are gone: bare grey-brown branches (green bushes and evergreens keep theirs)
    if (I.isSnow() && !green(col)) {
      c.strokeStyle = "#6e6258"; c.lineWidth = 2; c.lineCap = "round";
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; c.beginPath(); c.moveTo(bx, by + r * 0.6); c.lineTo(bx + Math.cos(a) * r, by - 2 + Math.sin(a) * r); c.stroke(); }
      c.fillStyle = "rgba(120,108,98,.35)"; c.beginPath(); c.arc(bx, by - 4, r - 3, 0, 7); c.fill();
      return;
    }
    c.fillStyle = shade(col, 0.82); c.beginPath(); c.arc(bx + 3, by - 2, r, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(bx - 1, by - 4, r - 2, 0, 7); c.fill();
    c.fillStyle = shade(col, 1.18); c.beginPath(); c.arc(bx - 6, by - 10, r * 0.45, 0, 7); c.fill();
  }
  // tires lying flat in a stack: each a short dark cylinder (tread on the side) with the hole in the middle
  function tireStack(c, P, n) {
    for (let k = 0; k < n; k++) {
      const [x, y] = P(0.5, 0.5, k * 7), rx = 12.5, ry = 6.25, h = 6.5;
      c.fillStyle = "#16181b"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); c.lineTo(x - rx, y - h); c.ellipse(x, y - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
      c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1;
      for (let a = 0.35; a < Math.PI; a += 0.42) { const px = x - Math.cos(a) * rx, py = y + Math.sin(a) * ry; c.beginPath(); c.moveTo(px, py - 1); c.lineTo(px, py - h + 1); c.stroke(); }
      c.fillStyle = "#2b2f35"; c.beginPath(); c.ellipse(x, y - h, rx, ry, 0, 0, 7); c.fill();
      c.fillStyle = "#3b4148"; c.beginPath(); c.ellipse(x, y - h, rx - 3, ry - 1.5, 0, 0, 7); c.fill();
      c.fillStyle = "#0f1113"; c.beginPath(); c.ellipse(x, y - h + 0.5, 5.5, 2.75, 0, 0, 7); c.fill();
    }
  }
  function wheels(c, P, xs) {
    xs.forEach((x) => { I.disc(c, P, x, 0.93, 7, 7.5, "#1b1e22"); I.disc(c, P, x, 0.94, 7, 7, "#22262b"); I.disc(c, P, x, 0.95, 7, 3.6, "#9aa1a8"); I.disc(c, P, x, 0.955, 7, 1.4, "#5d646c"); });
  }
  // a car or pickup seen side-on: a profile (u = 0 back .. 2 front, z px) pushed across the 1-tile width.
  // fwd: the front is at x = 2 (else at x = 0). Long hood, raked windshield, lights front and back, so the
  // way it faces is clear. Faces toward the camera only, far ones first.
  const AUTO = {
    car: { p: [[0.04, 6], [1.96, 6], [2, 12], [1.97, 18], [1.4, 20.5], [1.08, 31], [0.6, 31], [0.32, 21.5], [0.03, 20], [0, 13]],
      glass: [4, 6], head: 2, grille: 1, tail: 8, bump: 9, win: [[1.36, 22], [1.08, 29.5], [0.62, 29.5], [0.38, 22]], pillar: 0.86 },
    truck: { p: [[0.03, 6], [1.96, 6], [2, 13], [1.97, 20], [1.5, 22], [1.4, 34], [0.98, 34], [0.95, 21], [0.02, 21], [0, 13]],
      glass: [4, 6], head: 2, grille: 1, tail: 8, bump: 9, win: [[1.46, 23.5], [1.39, 32.5], [1.01, 32.5], [0.99, 23.5]], bed: [0.06, 0.9] },
    // a short hatchback: no trunk, the back glass drops almost straight down
    hatch: { p: [[0.14, 6], [1.96, 6], [2, 12], [1.97, 18], [1.45, 20.5], [1.12, 31], [0.34, 30.5], [0.16, 21], [0.12, 13]],
      glass: [4, 6], head: 2, grille: 1, tail: 7, bump: 8, win: [[1.41, 22], [1.12, 29.5], [0.38, 29.2], [0.22, 22]], pillar: 0.8 },
    // a minivan: a short nose, a tall roof all the way back, a big side window
    van: { p: [[0.04, 6], [1.96, 6], [2, 12], [1.97, 19], [1.78, 22], [1.46, 37], [0.1, 37], [0.02, 30], [0, 13]],
      glass: [4, 6], head: 2, grille: 1, tail: 7, bump: 8, win: [[1.62, 23.5], [1.44, 35], [0.16, 35], [0.1, 23.5]], pillar: 1.05 },
    // a station wagon: a car with the roof carried to the back
    wagon: { p: [[0.04, 6], [1.96, 6], [2, 12], [1.97, 18], [1.4, 20.5], [1.08, 31], [0.14, 30.5], [0.05, 21], [0, 13]],
      glass: [4, 6], head: 2, grille: 1, tail: 7, bump: 8, win: [[1.36, 22], [1.08, 29.5], [0.18, 29.2], [0.11, 22]], pillar: 0.86 }
  };
  const AUTO_H = { car: 36, truck: 40, hatch: 36, van: 44, wagon: 36 };
  // autoTurn: how much the car's +x end faces the camera (1 when it runs along x; set by turned() for a car at an angle)
  let autoTurn = 1;
  function auto(c, P, col, kind, fwd) {
    const K = AUTO[kind], X = (u) => (fwd ? u : 2 - u), y0 = 0.1, y1 = 0.9, pts = K.p, n = pts.length;
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    // far wheels, then the faces of the profile strip, far (small x) to near
    for (const u of [0.42, 1.58]) I.disc(c, P, X(u), 0.07, 7, 7.5, "#15181b");
    const faces = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], dX = X(b[0]) - X(a[0]), dZ = (b[1] - a[1]) / 45.25;
      // the profile runs counter-clockwise in (u, z); mirrored when the car faces -x
      let nx = fwd ? dZ : -dZ, nz = fwd ? -dX : dX; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
      if (nx * autoTurn + nz * 0.707 <= 0.01) continue;
      faces.push({ i, a, b, f: 0.78 * nx * nx + 1.07 * nz * nz + (nx < 0 ? 0.1 : 0), m: (X(a[0]) + X(b[0])) / 2 * Math.sign(autoTurn || 1) });
    }
    faces.sort((p, q) => p.m - q.m);
    for (const F of faces) {
      const { a, b, i } = F, Q = [P(X(a[0]), y0, a[1]), P(X(b[0]), y0, b[1]), P(X(b[0]), y1, b[1]), P(X(a[0]), y1, a[1])];
      poly(c, Q, shade(col, F.f));
      const at = (s, t) => { const lo = lerp(Q[0], Q[1], s), hi = lerp(Q[3], Q[2], s); return lerp(lo, hi, t); };
      if (K.glass.includes(i)) poly(c, [at(0.12, 0.07), at(0.88, 0.07), at(0.88, 0.93), at(0.12, 0.93)], i === K.glass[0] ? "#9cc0d2" : "#7fa3b8");
      if (i === K.head) for (const t of [0.08, 0.72]) poly(c, [at(0.15, t), at(0.65, t), at(0.65, t + 0.2), at(0.15, t + 0.2)], "#fbf0c4");
      if (i === K.grille) poly(c, [at(0.15, 0.3), at(0.85, 0.3), at(0.85, 0.7), at(0.15, 0.7)], "#2a2f36");
      if (i === K.tail) for (const t of [0.06, 0.76]) poly(c, [at(0.15, t), at(0.75, t), at(0.75, t + 0.18), at(0.15, t + 0.18)], "#c8553d");
      if (i === K.bump) poly(c, [at(0.2, 0.0), at(0.75, 0.0), at(0.75, 1), at(0.2, 1)], "#3a4048");
    }
    if (K.bed) {   // the open bed of a pickup: dark inside, with the far inner wall and the wall facing the camera
      const [u0, u1] = K.bed, a = X(u0), b = X(u1), xs = Math.min(a, b), xe = Math.max(a, b), yi = y0 + 0.07, yo = y1 - 0.07;
      poly(c, [P(xs, yi, 21), P(xe, yi, 21), P(xe, yo, 21), P(xs, yo, 21)], shade(col, 0.45));
      poly(c, [P(xs, yi, 21), P(xe, yi, 21), P(xe, yi, 14), P(xs, yi, 14)], shade(col, 0.72));
      poly(c, [P(xs, yi, 21), P(xs, yo, 21), P(xs, yo, 14), P(xs, yi, 14)], shade(col, 0.62));
      poly(c, [P(xs, yi, 14), P(xe, yi, 14), P(xe, yo, 14), P(xs, yo, 14)], shade(col, 0.5));
    }
    // the near side: the whole profile, then windows, a door line, the lights at the corners, wheels in dark arches
    poly(c, pts.map(([u, z]) => P(X(u), y1, z)), shade(col, 0.93));
    poly(c, K.win.map(([u, z]) => P(X(u), y1 + 0.001, z)), "#7fa3b8");
    if (K.pillar) wall(c, P, y1 + 0.002, Math.min(X(K.pillar), X(K.pillar + 0.06)), Math.max(X(K.pillar), X(K.pillar + 0.06)), 21, 31, shade(col, 0.93));
    c.strokeStyle = shade(col, 0.7); c.lineWidth = 1; c.beginPath();
    for (const u of K.pillar ? [0.9, 1.4] : [1.0, 1.45]) { const q0 = P(X(u), y1, 8), q1 = P(X(u), y1, 21); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); }
    c.stroke();
    const xf = X(2), xb = X(0), sf = fwd ? -1 : 1;
    wall(c, P, y1 + 0.003, Math.min(xf, xf + sf * 0.12), Math.max(xf, xf + sf * 0.12), 13, 17, "#fbf0c4");
    wall(c, P, y1 + 0.003, Math.min(xb, xb - sf * 0.08), Math.max(xb, xb - sf * 0.08), 14, 18, "#c8553d");
    for (const u of [0.42, 1.58]) I.disc(c, P, X(u), y1 + 0.004, 7, 9, shade(col, 0.45));
    wheels(c, P, [X(0.42), X(1.58)]);
  }
  function vehicle(c, P, col, truck) { auto(c, P, col, truck ? "truck" : "car", false); }
  function pickup(col) { return I.sprite(2, 1, 40, (c, P) => vehicle(c, P, col, true)); }
  function car(col) { return I.sprite(2, 1, 36, (c, P) => vehicle(c, P, col, false)); }
  // a junked car in the salvage yard: the same car shape, faded, rusted, the glass gone, sitting low on one flat tire
  function wreck(col) {
    return I.sprite(2, 1, 36, (c, P) => {
      auto(c, P, shade(col, 0.82), "car", false);
      // rust patches on the near side, the hood and the roof
      c.save(); c.globalAlpha = 0.7; c.fillStyle = "#7a3e1e";
      for (const [x, y, z, r] of [[0.3, 0.905, 6, 4.5], [0.95, 0.905, 4, 3.5], [1.6, 0.905, 8, 5], [1.25, 0.905, 11, 3], [0.55, 0.5, 18, 4], [1.15, 0.45, 27, 3.5]]) { const [a, b] = P(x, y, z); c.beginPath(); c.ellipse(a, b, r * 1.5, r, 0.45, 0, 7); c.fill(); }
      c.restore();
    });
  }


  // name + "@y" gives the same object turned to run along y instead of x (mirrored across the x = y line), e.g. a car
  // driving into a garage bay. Makers draw with FRG.Iso.sprite, so swapping its x and y while one is made is enough.
  // buildings: drawn 1.3 times taller than their numbers, so a storey and a door are taller than a person
  const TALL = new Set(["garage", "houseSmall", "houseA", "houseB", "houseC", "diner", "parts", "townhall", "firehall", "church", "library", "school",
    "arena", "shed", "lighthouse", "college", "terminal", "dealer", "dieselShop", "warehouse", "towerA", "towerB", "cafe", "barn",
    "pitGarage", "raceOffice", "dynoShed", "raceTower"]);
  const TALL_K = 1.3;
  // a car that faces +x (a "...F" sprite), drawn turned to heading th (tile radians, 32 steps): a town car swinging
  // out of its lane. The car is drawn through a turned P, its near side always the one toward the camera (a car looks
  // the same from either side), on a square footprint that fits it at any angle.
  function turned(name, th) {
    const q = ((Math.round(th / (Math.PI / 16)) % 32) + 32) % 32, key = name + "@t" + q;
    if (cache[key]) return cache[key];
    const m = MAKERS[name]; if (!m) return get(name);
    const t = q * Math.PI / 16, ux = Math.cos(t), uy = Math.sin(t);
    let vx = -uy, vy = ux; if (vx + vy < 0) { vx = -vx; vy = -vy; }
    const S = 2.4, orig = I.sprite;
    I.sprite = (w, d, h, fn, o) => orig(S, S, h, (c, P) => {
      const R = (x, y, z) => P(S / 2 + (x - w / 2) * ux + (y - d / 2) * vx, S / 2 + (x - w / 2) * uy + (y - d / 2) * vy, z);
      c.globalAlpha = 0.2; I.poly(c, [R(0, 0.05, 0), R(w, 0.05, 0), R(w, d + 0.1, 0), R(0, d + 0.1, 0)], "#000"); c.globalAlpha = 1;
      autoTurn = ux + uy;
      try { fn(c, R); } finally { autoTurn = 1; }
    }, Object.assign({}, o, { noShadow: true }));
    try { cache[key] = m(); } finally { I.sprite = orig; }
    cache[key].name = key;
    return cache[key];
  }
  function get(name) {
    if (!cache[name]) {
      const turned = name.endsWith("@y"), base = turned ? name.slice(0, -2) : name;
      const m = MAKERS[base]; if (!m) return null;
      I.setZScale(TALL.has(base) ? TALL_K : 1);
      if (turned) {
        const orig = I.sprite;
        I.sprite = (w, d, h, fn, o) => { const s = orig(d, w, h, (c, P) => fn(c, (x, y, z) => P(y, x, z)), o); return s; };
        try { cache[name] = m(); } finally { I.sprite = orig; }
      } else cache[name] = m();
      I.setZScale(1);
      cache[name].name = name;
    }
    return cache[name];
  }

  // the same sprite with snow on it: a white cap on every top edge (roofs, ledges, branches, car roofs)
  function snowy(name) {
    const key = name + "~snow";
    if (cache[key]) return cache[key];
    if (!get(name)) return null;
    // draw it again with snow on the roofs and tops, and the trees bare
    const plain = cache[name]; delete cache[name];
    I.setSnow(true);
    let s; try { s = get(name); } finally { I.setSnow(false); cache[name] = plain; }
    const cv = s.cv, c = cv.getContext("2d");
    if (cv.width && cv.height) {
      // then a white cap on every top edge that's at least 3 px thick (ledges, branches, signs; not wires)
      const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data, W = cv.width, H = cv.height;
      const solid = (x, y) => y >= 0 && y < H && d[(y * W + x) * 4 + 3] > 150;
      const mark = new Uint8Array(W * H);
      for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
        if (!solid(x, y) || solid(x, y - 1) || !solid(x, y + 2)) continue;
        for (let k = 0; k < 3 && solid(x, y + k); k++) mark[(y + k) * W + x] = k + 1;
      }
      for (let i = 0; i < W * H; i++) if (mark[i]) { const j = i * 4, v = mark[i] === 3 ? 220 : 245; d[j] = v; d[j + 1] = v + 3; d[j + 2] = Math.min(255, v + 9); }
      c.putImageData(img, 0, 0);
    }
    s.name = name;
    return (cache[key] = s);
  }

  return { get, turned, snowy, lights, MAKERS, TALL, TALL_K, h: { windowsL, windowsR, door, lightAt, vehicle, auto, AUTO_H, wheels, tireStack, blob, cone, FONT, GLASS, DARK } };
})();
