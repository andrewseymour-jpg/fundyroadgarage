window.FRG = window.FRG || {};

/**
 * FRG.Art: every picture in the town, drawn in code in the isometric style and cached.
 *   get(name)            a building, vehicle or decoration sprite (see FRG.Iso.sprite)
 *   person(appearance)   a character's frames: { front: [idle, stepA, stepB], back: [...] }, each a canvas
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
      windowsL(c, P, 4.006, [[5.45, 5.85]], 22, 40, "#d8ceb6");
      // sign over the bays, and a painted sign on the side facing the road
      wall(c, P, 4.01, 0.5, 4.2, 58, 72, "#2f3b45");
      wallText(c, P, 2.35, 4.012, 65, "FUNDY ROAD GARAGE", FONT(9.5), "#f6d58e");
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
      wallText(c, P, 2, 2.76, 55, "TIDEWATER DINER", FONT(9.5), "#2f3b45");
      lightAt("diner", P, 1, 3.1, 22, 40); lightAt("diner", P, 3, 3.1, 22, 40);
    }),
    parts: () => I.sprite(4, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 50, "#3f6e8c");
      windowsL(c, P, 3.006, [[0.25, 1.6], [2.4, 3.75]], 10, 34, "#e9e2d0");
      door(c, P, 3.006, 1.75, 2.25, 36, "#e9e2d0");
      flatRoof(c, P, 4, 3, 50, "#c9cdd2");
      box(c, P, 0.3, 2.65, 50, 3.4, 0.12, 18, "#e0a23b");
      wallText(c, P, 2, 2.78, 59, "BAYSIDE PARTS & SUPPLY", FONT(8.5), "#1f2328");
      lightAt("parts", P, 1, 3.1, 22, 40); lightAt("parts", P, 3, 3.1, 22, 40);
    }),
    townhall: () => I.sprite(5, 4, 130, (c, P) => {
      box(c, P, 0, 0, 0, 5, 4, 64, "#a5493a");
      wall(c, P, 4.004, 0, 5, 0, 6, "#e9e2d0");
      windowsL(c, P, 4.006, [[0.4, 0.9], [1.3, 1.8], [3.2, 3.7], [4.1, 4.6]], 20, 46, "#f4efe4");
      wall(c, P, 4.006, 2.05, 2.95, 0, 48, "#f4efe4"); door(c, P, 4.01, 2.2, 2.8, 40, "#2f3b45");
      windowsR(c, P, 5.005, [[0.6, 1.2], [1.7, 2.3], [2.8, 3.4]], 20, 46, "#f4efe4");
      roof(c, P, 5, 4, 64, 30, "#3d4852");
      box(c, P, 2.1, 1.6, 88, 0.8, 0.8, 26, "#f4efe4");
      poly(c, [P(2.1, 1.6, 114), P(2.9, 1.6, 114), P(2.5, 2, 136)], "#3d4852");
      poly(c, [P(2.9, 1.6, 114), P(2.9, 2.4, 114), P(2.5, 2, 136)], shade("#3d4852", 0.8));
      wall(c, P, 4.01, 1.4, 3.6, 52, 62, "#f4efe4");
      wallText(c, P, 2.5, 4.012, 57, "TOWN HALL", FONT(9.5), "#2f3b45");
      lightAt("townhall", P, 2.5, 4.2, 30, 44);
    }),
    firehall: () => I.sprite(4, 3, 90, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 56, "#b3261e");
      wall(c, P, 3.004, 0.4, 2.6, 0, 46, "#f4efe4"); wall(c, P, 3.006, 0.5, 2.5, 0, 42, "#9fb3c1");
      for (let z = 6; z < 42; z += 9) wall(c, P, 3.008, 0.5, 2.5, z, z + 2, "#7f95a5");
      door(c, P, 3.006, 3, 3.5, 36, "#f4efe4");
      flatRoof(c, P, 4, 3, 56, "#d9d2c2");
      wall(c, P, 3.01, 0.6, 2.4, 47, 55, "#f4efe4");
      wallText(c, P, 1.5, 3.012, 51, "FIRE HALL", FONT(8.5), "#b3261e");
      lightAt("firehall", P, 3.25, 3.2, 40, 30);
    }),
    school: () => I.sprite(5, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 5, 3, 48, "#d9a453");
      windowsL(c, P, 3.006, [[0.3, 1.1], [1.4, 2.2], [3, 3.8], [4.1, 4.8]], 16, 36, "#f4efe4");
      door(c, P, 3.006, 2.35, 2.85, 36, "#2f5d8c");
      flatRoof(c, P, 5, 3, 48, "#c9bfa8");
      wall(c, P, 3.01, 1.8, 3.4, 39, 47, "#2f3b45");
      wallText(c, P, 2.6, 3.012, 43, "SCHOOL", FONT(8), "#f6d58e");
    }),
    shed: () => I.sprite(2, 2, 70, (c, P) => {
      box(c, P, 0, 0, 0, 2, 2, 40, "#8a929c");
      for (let k = 0.2; k < 2; k += 0.3) wall(c, P, 2.004, k, k + 0.04, 0, 40, "#6b737c");
      door(c, P, 2.006, 0.7, 1.2, 30, "#c8553d");
      flatRoof(c, P, 2, 2, 40, "#6b737c");
      box(c, P, 0.1, 1.85, 40, 1.8, 0.1, 12, "#f6d58e");
      wallText(c, P, 1, 1.96, 46, "SALVAGE", FONT(8), "#2f3b45");
      lightAt("shed", P, 0.95, 2.2, 32, 26);
    }),

    pine: () => I.sprite(1, 1, 86, (c, P) => { box(c, P, 0.42, 0.42, 0, 0.16, 0.16, 14, "#6b4a2e"); cone(c, P, 0.5, 0.5, 10, 84, 20, "#2f6b40"); }),
    mapleRed: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#c8553d"); }),
    mapleOrange: () => I.sprite(1, 1, 64, (c, P) => { box(c, P, 0.43, 0.43, 0, 0.14, 0.14, 22, "#6b4a2e"); blob(c, P, 0.5, 0.5, 40, 19, "#e0912f"); }),
    birch: () => I.sprite(1, 1, 70, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 30, "#efeae0"); blob(c, P, 0.5, 0.5, 46, 15, "#e9c84a"); }),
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
    tires: () => I.sprite(1, 1, 26, (c, P) => { for (let k = 0; k < 3; k++) { const [x, y] = P(0.5, 0.5, k * 7); c.fillStyle = "#24282d"; c.beginPath(); c.ellipse(x, y - 4, 13, 6.5, 0, 0, 7); c.fill(); c.fillStyle = "#454b52"; c.beginPath(); c.ellipse(x, y - 4, 5, 2.5, 0, 0, 7); c.fill(); } }),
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
    boat: () => I.sprite(2, 3, 50, (c, P) => {
      poly(c, [P(0.1, 0, 6), P(1.9, 0, 6), P(1.9, 2.4, 6), P(1, 3, 6), P(0.1, 2.4, 6)], "#f4efe4");
      poly(c, [P(0.1, 2.4, 6), P(1, 3, 6), P(1, 3, 20), P(0.1, 2.4, 20)], "#e8e2d4");
      poly(c, [P(1.9, 0, 6), P(1.9, 2.4, 6), P(1, 3, 6), P(1, 3, 20), P(1.9, 2.4, 20), P(1.9, 0, 20)], "#d6d0c2");
      poly(c, [P(0.1, 0, 20), P(1.9, 0, 20), P(1.9, 2.4, 20), P(1, 3, 20), P(0.1, 2.4, 20)], "#c8553d");
      box(c, P, 0.4, 0.8, 20, 1.2, 1, 24, "#f4efe4"); wall(c, P, 1.805, 0.5, 1.5, 32, 40, GLASS);
      wallText(c, P, 1, 1.82, 13, "MISS FUNDY", FONT(7, 700), "#2f3b45");
    }, { noShadow: true })
  };

  function house(name, walls, roofCol, doorCol) {
    return I.sprite(3, 3, 96, (c, P) => {
      box(c, P, 0, 0, 0, 3, 3, 44, walls);
      door(c, P, 3.006, 1.25, 1.75, 32, doorCol);
      windowsL(c, P, 3.006, [[0.35, 0.95], [2.05, 2.65]], 16, 32, "#fff");
      windowsR(c, P, 3.005, [[0.5, 1.2], [1.8, 2.5]], 16, 32, "#fff");
      roof(c, P, 3, 3, 44, 30, roofCol);
      box(c, P, 2.2, 0.5, 52, 0.4, 0.4, 26, "#8a5a44");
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
  function blob(c, P, x, y, z, r, col) {
    const [bx, by] = P(x, y, z);
    c.fillStyle = shade(col, 0.82); c.beginPath(); c.arc(bx + 3, by - 2, r, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(bx - 1, by - 4, r - 2, 0, 7); c.fill();
    c.fillStyle = shade(col, 1.18); c.beginPath(); c.arc(bx - 6, by - 10, r * 0.45, 0, 7); c.fill();
  }
  function wheels(c, P, xs) {
    xs.forEach((x) => { const [a, b] = P(x, 0.97, 7); c.fillStyle = "#22262b"; c.beginPath(); c.ellipse(a, b, 6.5, 7.5, 0, 0, 7); c.fill(); c.fillStyle = "#9aa1a8"; c.beginPath(); c.ellipse(a, b, 2.5, 3, 0, 0, 7); c.fill(); });
  }
  function vehicle(c, P, col, truck) {
    box(c, P, 0, 0.08, 7, 2, 0.84, 13, col);
    box(c, P, 0, 0.12, 20, truck ? 0.85 : 1.25, 0.76, 12, col);
    wall(c, P, 0.885, 0.08, truck ? 0.75 : 1.15, 22, 30, GLASS);
    wallR(c, P, truck ? 0.855 : 1.255, 0.2, 0.8, 22, 30, GLASS);
    wall(c, P, 0.925, 0, 0.12, 12, 16, "#f6d58e");
    wheels(c, P, [0.4, 1.6]);
  }
  function pickup(col) { return I.sprite(2, 1, 40, (c, P) => vehicle(c, P, col, true)); }
  function car(col) { return I.sprite(2, 1, 36, (c, P) => vehicle(c, P, col, false)); }
  function wreck(col) {
    return I.sprite(2, 1, 32, (c, P) => {
      box(c, P, 0.05, 0.1, 2, 1.9, 0.8, 12, shade(col, 0.85));
      box(c, P, 0.4, 0.15, 14, 1, 0.7, 10, shade(col, 0.75));
      wall(c, P, 0.855, 0.5, 1.3, 15, 22, "#3d4852");
      c.globalAlpha = 0.35; wall(c, P, 0.91, 0.2, 0.9, 4, 12, "#7a3e1e"); c.globalAlpha = 1;
    });
  }

  function get(name) {
    if (!cache[name]) { const m = MAKERS[name]; if (!m) return null; cache[name] = m(); cache[name].name = name; }
    return cache[name];
  }

  /* ------------------------------------------------------------ characters */
  const pcache = {};
  function person(ap) {
    ap = ap || {};
    const k = [ap.skin, ap.hair, ap.shirt, ap.pants].join("|");
    if (pcache[k]) return pcache[k];
    const skin = ap.skin || "#e8b48a", hair = ap.hair || "#3b2618", shirt = ap.shirt || "#2f5d8c", pants = ap.pants || "#2a3440";
    const R = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const make = (back, f) => {
      const cv = document.createElement("canvas"); cv.width = 28; cv.height = 50;
      const c = cv.getContext("2d");
      c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(14, 46, 9, 3.5, 0, 0, 7); c.fill();
      const la = f === 1 ? -2 : f === 2 ? 2 : 0;           // legs swing
      R(c, 8.5, 29 + Math.max(0, la), 5, 14 - Math.abs(la), 2, pants); R(c, 14.5, 29 + Math.max(0, -la), 5, 14 - Math.abs(la), 2, pants);
      R(c, 7.5, 41 + Math.max(0, la), 6.5, 3.5, 1.6, "#1e1e24"); R(c, 14, 41 + Math.max(0, -la), 6.5, 3.5, 1.6, "#1e1e24");
      R(c, 4.5, 18 + (la > 0 ? 1 : 0), 4, 12, 2, shade(shirt, 0.88)); R(c, 19.5, 18 + (la < 0 ? 1 : 0), 4, 12, 2, shade(shirt, 0.88));
      R(c, 7, 16.5, 14, 15.5, 4, shirt);
      R(c, 7, 28.5, 14, 3, 1.5, shade(shirt, 0.78));
      c.fillStyle = skin; c.beginPath(); c.arc(6.5, 30.5 + (la > 0 ? 1 : 0), 2, 0, 7); c.arc(21.5, 30.5 + (la < 0 ? 1 : 0), 2, 0, 7); c.fill();
      if (!back) R(c, 9, 20, 4.5, 2.4, 1, "#f4efe4");      // name patch
      R(c, 12, 14, 4, 4, 1, shade(skin, 0.9));            // neck
      c.fillStyle = skin; c.beginPath(); c.arc(14, 9.5, 6.5, 0, 7); c.fill();
      c.fillStyle = hair;
      if (back) { c.beginPath(); c.arc(14, 9, 6.9, 0, 7); c.fill(); }
      else {
        c.beginPath(); c.arc(14, 8.6, 6.9, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(21.5, 6, 20.6, 12); c.lineTo(19, 8.5); c.lineTo(9, 8.5); c.lineTo(7.4, 12); c.quadraticCurveTo(6.5, 6, 7.2, 7); c.fill();
        c.fillStyle = "#1e1e24"; c.beginPath(); c.arc(11.6, 11, 1.1, 0, 7); c.arc(16.4, 11, 1.1, 0, 7); c.fill();
      }
      return cv;
    };
    return (pcache[k] = { front: [0, 1, 2].map((f) => make(false, f)), back: [0, 1, 2].map((f) => make(true, f)) });
  }

  return { get, person, lights, MAKERS, h: { windowsL, windowsR, door, lightAt, vehicle, wheels, blob, cone, FONT, GLASS, DARK } };
})();
