window.FRG = window.FRG || {};

/**
 * More isometric sprites, added to FRG.Art: the inside of the garage, the city's buildings, the bus stop,
 * the bicycle, and riders. Same rules as art.js: drawn once in code, cached, flat colours with simple shade.
 */
(function () {
  const I = FRG.Iso, A = FRG.Art, M = A.MAKERS;
  const { box, roof, flatRoof, wall, wallR, wallText, poly, shade } = I;
  const { windowsL, windowsR, door, lightAt, vehicle, wheels, blob, cone, FONT, GLASS, DARK } = A.h;

  function car(col) { return () => I.sprite(2, 1, 36, (c, P) => vehicle(c, P, col, false)); }
  // a flat sign standing on the ground, facing the viewer's left
  function bigSign(c, P, x, y, z, w, text, bg, fg, size) {
    wall(c, P, y, x - w / 2, x + w / 2, z, z + 14, bg);
    wallText(c, P, x, y + 0.002, z + 7, text, FONT(size || 9), fg, w);
  }

  Object.assign(M, {
    /* ---------------------------------------------------- Fundy Road additions */
    busStop: () => I.sprite(1, 1, 56, (c, P) => {
      box(c, P, 0.1, 0.15, 0, 0.8, 0.06, 44, "#3d4852");
      poly(c, [P(0.1, 0.2, 10), P(0.9, 0.2, 10), P(0.9, 0.2, 42), P(0.1, 0.2, 42)], "rgba(170,210,230,.55)");
      box(c, P, 0.05, 0.1, 44, 0.9, 0.7, 4, "#2f5d8c");
      box(c, P, 0.2, 0.45, 6, 0.6, 0.25, 3, "#8a5a44");
      box(c, P, 0.88, 0.8, 0, 0.06, 0.06, 52, "#3d4852");
      wallR(c, P, 0.95, 0.66, 0.96, 40, 52, "#2f5d8c"); wallR(c, P, 0.952, 0.71, 0.91, 43, 49, "#f4efe4");
    }),
    gateX: () => I.sprite(2, 1, 30, (c, P) => {
      box(c, P, 0.05, 0.45, 0, 0.1, 0.1, 26, "#6b5a48"); box(c, P, 1.85, 0.45, 0, 0.1, 0.1, 26, "#6b5a48");
      box(c, P, 0.05, 0.47, 18, 1.9, 0.05, 5, "#c8553d");
      for (let k = 0; k < 4; k++) box(c, P, 0.25 + k * 0.45, 0.46, 18, 0.2, 0.07, 5, "#f4efe4");
      wall(c, P, 0.55, 0.45, 1.55, 1, 17, "#f6d58e"); wallText(c, P, 1, 0.552, 12.5, "ROAD", FONT(6.5), "#1f2328", 1.1); wallText(c, P, 1, 0.552, 5.5, "CLOSED", FONT(6.5), "#1f2328", 1.1);
    }),

    /* ---------------------------------------------------- inside the garage */
    liftPost: () => I.sprite(0.4, 0.4, 84, (c, P) => {
      box(c, P, 0, 0, 0, 0.4, 0.4, 3, "#3d4852");
      box(c, P, 0.08, 0.08, 3, 0.24, 0.24, 72, "#e0b23b");
      box(c, P, 0.04, 0.04, 75, 0.32, 0.32, 4, "#3d4852");
      box(c, P, 0.1, 0.3, 14, 0.2, 0.5, 3, "#9aa1a8");
    }),
    compressor: () => I.sprite(1, 1, 44, (c, P) => {
      box(c, P, 0.1, 0.25, 6, 0.8, 0.5, 18, "#c8553d");
      box(c, P, 0.3, 0.3, 24, 0.4, 0.4, 10, "#3d4852");
      box(c, P, 0.15, 0.3, 0, 0.1, 0.1, 6, DARK); box(c, P, 0.75, 0.6, 0, 0.1, 0.1, 6, DARK);
      c.strokeStyle = "#1e1e24"; c.lineWidth = 2; c.beginPath(); const a = P(0.9, 0.5, 20), b = P(1.1, 0.9, 4); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0] + 10, a[1], b[0], b[1]); c.stroke();
    }),
    fileCabinet: () => I.sprite(1, 1, 50, (c, P) => {
      box(c, P, 0.15, 0.15, 0, 0.7, 0.7, 40, "#6b7480");
      for (let k = 0; k < 3; k++) { wallR(c, P, 0.852, 0.25, 0.75, 4 + k * 12, 14 + k * 12, "#7d8691"); wallR(c, P, 0.854, 0.42, 0.58, 10 + k * 12, 12 + k * 12, "#c9ced3"); }
    }),
    coffee: () => I.sprite(1, 1, 46, (c, P) => {
      box(c, P, 0.1, 0.15, 0, 0.8, 0.7, 28, "#a7743f");
      box(c, P, 0.25, 0.25, 28, 0.35, 0.35, 12, "#2a2a2e");
      box(c, P, 0.65, 0.35, 28, 0.15, 0.15, 6, "#f4efe4");
    }),
    workbench: () => I.sprite(2, 1, 54, (c, P) => {
      box(c, P, 0.05, 0.15, 0, 0.1, 0.1, 22, DARK); box(c, P, 1.85, 0.15, 0, 0.1, 0.1, 22, DARK);
      box(c, P, 0.05, 0.75, 0, 0.1, 0.1, 22, DARK); box(c, P, 1.85, 0.75, 0, 0.1, 0.1, 22, DARK);
      box(c, P, 0, 0.1, 22, 2, 0.8, 5, "#a7743f");
      box(c, P, 0.1, 0.05, 27, 1.8, 0.08, 26, "#c8b48a");                                   // pegboard
      for (let k = 0; k < 6; k++) box(c, P, 0.2 + k * 0.28, 0.12, 36 + (k % 2) * 6, 0.08, 0.03, 10, ["#c8553d", "#3f6e8c", "#9aa1a8"][k % 3]);
      box(c, P, 1.3, 0.35, 27, 0.4, 0.25, 6, "#3d4852");                                    // vise
    }),
    toolChest: () => I.sprite(1, 1, 46, (c, P) => {
      box(c, P, 0.1, 0.15, 0, 0.8, 0.7, 40, "#b3261e");
      for (let z = 8; z < 40; z += 8) wallR(c, P, 0.902, 0.2, 0.8, z, z + 1.5, "#d9d2c2");
      box(c, P, 0.1, 0.15, 40, 0.8, 0.7, 2, "#3d4852");
    }),
    shelfY: () => I.sprite(1, 3, 70, (c, P) => {
      for (const y of [0.05, 2.9]) box(c, P, 0.1, y, 0, 0.6, 0.06, 66, "#6b737c");
      for (const z of [4, 24, 44, 64]) box(c, P, 0.1, 0.05, z, 0.6, 2.9, 3, "#8a929c");
      const cols = ["#c8553d", "#e0a23b", "#3f6e8c", "#2f7d6d", "#efe8d6"];
      for (let k = 0; k < 14; k++) { const z = [7, 27, 47][k % 3], y = 0.2 + (k * 0.41) % 2.6; box(c, P, 0.2, y, z, 0.4, 0.3, 8 + (k % 3) * 3, cols[k % 5]); }
    }),
    desk: () => I.sprite(2, 1, 50, (c, P) => {
      box(c, P, 0, 0.1, 0, 2, 0.8, 26, "#6b737c");
      box(c, P, 0, 0.1, 26, 2, 0.8, 3, "#8a929c");
      box(c, P, 0.2, 0.3, 29, 0.5, 0.35, 4, "#f4efe4");                                     // work orders
      box(c, P, 0.24, 0.33, 33, 0.42, 0.3, 1, "#e9c84a");
      box(c, P, 1.2, 0.3, 29, 0.35, 0.25, 6, DARK);                                         // phone
      box(c, P, 0.1, 0.05, 29, 1.8, 0.06, 20, "#c8b48a");                                   // board
      for (let k = 0; k < 4; k++) box(c, P, 0.25 + k * 0.42, 0.1, 33 + (k % 2) * 4, 0.3, 0.02, 10, ["#f6d58e", "#f4efe4", "#9fd3b0", "#f4efe4"][k]);
    }),
    // the desk turned to face -x (against a right-hand wall): you see the back of its board
    deskW: () => I.sprite(1, 2, 50, (c, P) => {
      box(c, P, 0.1, 0, 0, 0.8, 2, 26, "#6b737c");
      box(c, P, 0.1, 0, 26, 0.8, 2, 3, "#8a929c");
      box(c, P, 0.35, 0.2, 29, 0.35, 0.5, 4, "#f4efe4"); box(c, P, 0.38, 0.24, 33, 0.3, 0.42, 1, "#e9c84a");   // work orders
      box(c, P, 0.4, 1.2, 29, 0.25, 0.35, 6, DARK);                                                            // phone
      box(c, P, 0.89, 0.1, 29, 0.06, 1.8, 20, "#a99878");                                                      // the back of the board
    }),
    // a file cabinet turned to face -x: its drawers are on the far side
    fileCabinetW: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.15, 0.15, 0, 0.7, 0.7, 40, "#6b7480"); box(c, P, 0.15, 0.15, 40, 0.7, 0.7, 1, "#7d8691"); }),
    tarpTruck: () => I.sprite(3, 2, 64, (c, P) => {
      const t = "#6f7f5a";
      poly(c, [P(0, 0.2, 0), P(3, 0.2, 0), P(3, 1.8, 0), P(0, 1.8, 0)], "rgba(0,0,0,.15)");
      box(c, P, 0.1, 0.25, 6, 2.8, 1.5, 22, t);
      box(c, P, 0.2, 0.35, 28, 1.3, 1.3, 22, shade(t, 1.06));
      poly(c, [P(1.5, 0.35, 50), P(1.5, 1.65, 50), P(2.2, 1.75, 28), P(2.2, 0.25, 28)], shade(t, 0.9));
      for (let k = 0; k < 5; k++) wall(c, P, 1.755, 0.3 + k * 0.6, 0.34 + k * 0.6, 6, 28, shade(t, 0.8));
      wheels(c, P, [0.5, 2.5]);
    }),
    tarpBike: () => I.sprite(1, 2, 40, (c, P) => {
      const t = "#3f5d7a";
      box(c, P, 0.15, 0.2, 4, 0.7, 1.6, 18, t);
      box(c, P, 0.2, 0.5, 22, 0.6, 0.8, 10, shade(t, 1.08));
      wallR(c, P, 0.855, 0.3, 1.7, 4, 6, shade(t, 0.7));
    }),
    oilDrum: () => I.sprite(1, 1, 40, (c, P) => {
      const [x, y] = P(0.5, 0.5, 0);
      c.fillStyle = "#2f5d8c"; c.fillRect(x - 13, y - 34, 26, 34);
      c.fillStyle = "#264c73"; c.beginPath(); c.ellipse(x, y, 13, 6.5, 0, 0, Math.PI); c.fill();
      c.fillStyle = "#3f6e8c"; c.beginPath(); c.ellipse(x, y - 34, 13, 6.5, 0, 0, 7); c.fill();
      c.fillStyle = "#f6d58e"; c.fillRect(x - 13, y - 22, 26, 6);
      c.fillStyle = "#1f2328"; c.font = FONT(5); c.textAlign = "center"; c.fillText("USED OIL", x, y - 17.5);
    }),
    charger: () => I.sprite(1, 1, 34, (c, P) => {
      box(c, P, 0.2, 0.25, 4, 0.6, 0.5, 22, "#e0a23b");
      wall(c, P, 0.752, 0.3, 0.7, 12, 22, DARK); wall(c, P, 0.754, 0.35, 0.5, 15, 20, "#9fd3b0");
      const [a, b] = P(0.3, 0.8, 6), [e, f] = P(0.7, 0.9, 2);
      c.strokeStyle = "#c8553d"; c.lineWidth = 2; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a, f + 6, e, f); c.stroke();
    }),
    mowerStand: () => I.sprite(2, 2, 40, (c, P) => {
      box(c, P, 0.2, 0.2, 0, 1.6, 1.6, 10, "#5d636b");                                     // stand
      box(c, P, 0.35, 0.45, 10, 1.3, 1.1, 8, "#c8553d");                                    // deck
      box(c, P, 0.7, 0.65, 18, 0.6, 0.6, 12, "#3d4852");                                    // engine
      box(c, P, 0.75, 0.7, 30, 0.5, 0.5, 4, "#c8553d");
      box(c, P, 1.35, 0.8, 24, 0.12, 0.12, 5, "#efe8d6");                                   // plug
      poly(c, [P(0.3, 1.5, 18), P(0.35, 1.5, 18), P(-0.15, 1.9, 40), P(-0.2, 1.9, 40)], DARK); // handle
      poly(c, [P(0.3, 0.6, 18), P(0.35, 0.6, 18), P(-0.15, 1.0, 40), P(-0.2, 1.0, 40)], DARK);
    }),
    bikeFrame: () => I.sprite(1, 1, 24, (c, P) => {
      const [a, b] = P(0.15, 0.5, 10), [e, f] = P(0.85, 0.5, 10), [g, h] = P(0.5, 0.5, 20);
      c.strokeStyle = "#2f7d6d"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a, b); c.lineTo(g, h); c.lineTo(e, f); c.lineTo(a, b); c.stroke();
      c.strokeStyle = "#5d636b"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(a, b + 3, 7, 4, 0, 0, 7); c.stroke();
    }, { noShadow: true }),
    bicycle: () => I.sprite(1, 1, 30, (c, P) => bike(c, P, "#2f7d6d")),

    /* ---------------------------------------------------- the city */
    college: () => I.sprite(8, 5, 170, (c, P) => {
      box(c, P, 0, 0, 0, 8, 5, 92, "#a85f48");
      for (let z = 14; z < 90; z += 26) windowsL(c, P, 5.006, [[0.4, 1.1], [1.5, 2.2], [5.8, 6.5], [6.9, 7.6]], z, z + 16, "#efe6d2");
      for (let z = 14; z < 90; z += 26) windowsR(c, P, 8.005, [[0.4, 1.1], [1.5, 2.2], [2.8, 3.5], [3.9, 4.6]], z, z + 16, "#efe6d2");
      wall(c, P, 5.006, 2.8, 5.2, 0, 70, "#efe6d2");                                         // entrance block
      wall(c, P, 5.01, 3.2, 4.8, 0, 40, GLASS); wall(c, P, 5.012, 3.98, 4.02, 0, 40, "#efe6d2");
      flatRoof(c, P, 8, 5, 92, "#6b737c");
      box(c, P, 3.2, 1.6, 92, 1.6, 1.6, 40, "#a85f48"); flatRoof(c, P, 1.6, 1.6, 0, "#a85f48");   // clock tower
      box(c, P, 3.1, 1.5, 132, 1.8, 1.8, 4, "#6b737c");
      const [cx, cy] = P(4, 3.2, 112); c.fillStyle = "#f4efe4"; c.beginPath(); c.ellipse(cx, cy, 9, 7, 0.45, 0, 7); c.fill();
      c.strokeStyle = DARK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 5); c.moveTo(cx, cy); c.lineTo(cx + 4, cy + 1); c.stroke();
      wall(c, P, 5.014, 1.7, 6.3, 74, 88, "#1f4e79");
      wallText(c, P, 4, 5.016, 81, "TRADES COLLEGE", FONT(11), "#f6d58e", 4.6);
      lightAt("college", P, 4, 5.2, 30, 56);
    }),
    terminal: () => I.sprite(5, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 5, 3, 40, "#d9d2c2");
      windowsL(c, P, 3.006, [[0.3, 2.2], [2.8, 4.7]], 6, 32, null);
      door(c, P, 3.008, 2.25, 2.75, 32, "#2f5d8c");
      flatRoof(c, P, 5, 3, 40, "#8a929c");
      poly(c, [P(-0.2, 3, 44), P(5.2, 3, 44), P(5.2, 3.9, 38), P(-0.2, 3.9, 38)], "#2f5d8c");   // canopy
      wall(c, P, 3.01, 1.2, 3.8, 42, 52, "#2f5d8c"); wallText(c, P, 2.5, 3.012, 47, "BUS TERMINAL", FONT(8), "#f4efe4", 2.6);
      lightAt("terminal", P, 2.5, 3.5, 34, 50);
    }),
    dealer: () => I.sprite(6, 4, 80, (c, P) => {
      box(c, P, 0, 0, 0, 6, 4, 46, "#e9edf0");
      wall(c, P, 4.006, 0.2, 5.8, 0, 38, GLASS);
      for (let k = 1; k < 6; k++) wall(c, P, 4.008, k - 0.02, k + 0.02, 0, 38, "#e9edf0");
      windowsR(c, P, 6.005, [[0.3, 3.7]], 4, 38, null);
      flatRoof(c, P, 6, 4, 46, "#c9cdd2");
      box(c, P, 0, 3.8, 46, 6, 0.2, 12, "#c8553d");
      wallText(c, P, 3, 4.002, 52, "VALLEY MOTORS", FONT(10), "#f4efe4", 6);
      lightAt("dealer", P, 1.5, 4.2, 20, 48); lightAt("dealer", P, 4.5, 4.2, 20, 48);
    }),
    dieselShop: () => I.sprite(6, 4, 100, (c, P) => {
      box(c, P, 0, 0, 0, 6, 4, 62, "#5d6b78");
      for (const [a, b] of [[0.3, 2.3], [2.7, 4.7]]) { wall(c, P, 4.006, a, b, 0, 50, "#b9b4a8"); for (let z = 6; z < 50; z += 8) wall(c, P, 4.008, a, b, z, z + 2, "#8f8a80"); }
      door(c, P, 4.006, 5.1, 5.6, 36, "#f6d58e");
      flatRoof(c, P, 6, 4, 62, "#3d4852");
      wall(c, P, 4.01, 0.4, 5.6, 52, 60, "#f6d58e");
      wallText(c, P, 3, 4.012, 56, "MERCER DIESEL & HEAVY", FONT(8), "#1f2328", 5.2);
      lightAt("dieselShop", P, 5.35, 4.2, 40, 34);
    }),
    warehouse: () => I.sprite(5, 4, 90, (c, P) => {
      box(c, P, 0, 0, 0, 5, 4, 56, "#8a929c");
      for (let k = 0.25; k < 5; k += 0.25) wall(c, P, 4.004, k, k + 0.03, 0, 56, "#7a828c");
      wall(c, P, 4.006, 0.5, 2.5, 0, 40, "#5d636b"); door(c, P, 4.006, 3.5, 4, 32, "#e0a23b");
      flatRoof(c, P, 5, 4, 56, "#6b737c");
      wall(c, P, 4.01, 0.4, 4.6, 44, 53, "#e0a23b"); wallText(c, P, 2.5, 4.012, 48.5, "PARTS WAREHOUSE", FONT(8), "#1f2328", 4.2);
      lightAt("warehouse", P, 3.75, 4.2, 36, 34);
    }),
    towerA: () => tower("towerA", "#c9a27a", 150),
    towerB: () => tower("towerB", "#8fa3b3", 190),
    cafe: () => I.sprite(3, 2, 70, (c, P) => {
      box(c, P, 0, 0, 0, 3, 2, 40, "#f3d9c4");
      windowsL(c, P, 2.006, [[0.3, 1.2], [1.9, 2.7]], 8, 30, "#8a5a44");
      door(c, P, 2.006, 1.35, 1.75, 30, "#8a5a44");
      flatRoof(c, P, 3, 2, 40, "#c9bfa8");
      for (let k = 0; k < 6; k++) poly(c, [P(k * 0.5, 2, 34), P(k * 0.5 + 0.5, 2, 34), P(k * 0.5 + 0.5, 2.5, 26), P(k * 0.5, 2.5, 26)], k % 2 ? "#2f7d6d" : "#f4efe4");
      lightAt("cafe", P, 0.75, 2.1, 20, 34); lightAt("cafe", P, 2.3, 2.1, 20, 34);
    }),
    flag: () => I.sprite(1, 1, 90, (c, P) => {
      box(c, P, 0.47, 0.47, 0, 0.06, 0.06, 86, "#d9d2c2");
      poly(c, [P(0.5, 0.5, 84), P(1.2, 0.5, 80), P(1.2, 0.5, 64), P(0.5, 0.5, 68)], "#1f4e79");
      poly(c, [P(0.5, 0.5, 76.5), P(1.2, 0.5, 72.5), P(1.2, 0.5, 71), P(0.5, 0.5, 75)], "#f4efe4");
    }, { noShadow: true }),
    evCharger: () => I.sprite(1, 1, 44, (c, P) => {
      box(c, P, 0.3, 0.35, 0, 0.4, 0.3, 40, "#e9edf0");
      wall(c, P, 0.652, 0.35, 0.65, 22, 34, DARK); wall(c, P, 0.654, 0.4, 0.6, 26, 31, "#7fd0a0");
      box(c, P, 0.3, 0.35, 40, 0.4, 0.3, 3, "#2f7d6d");
      lightAt("evCharger", P, 0.5, 0.65, 28, 18);
    }),
    carWhite: car("#e9edf0"),
    carTeal: car("#2f7d6d"),
    // a mini excavator: rubber tracks, a turning cab, the boom and stick reaching forward (+x) with the bucket down
    excavator: () => I.sprite(2, 1, 62, (c, P) => {
      box(c, P, 0.05, 0.1, 0, 1.3, 0.22, 9, "#2a2f36"); box(c, P, 0.05, 0.68, 0, 1.3, 0.22, 9, "#2a2f36");   // tracks
      box(c, P, 0.15, 0.2, 9, 1.1, 0.6, 4, "#3d4852");
      box(c, P, 0.1, 0.15, 13, 0.9, 0.7, 12, "#e0a23b");                                                  // the body
      box(c, P, 0.15, 0.2, 25, 0.55, 0.55, 22, "#2a2f36"); wall(c, P, 0.752, 0.2, 0.66, 30, 44, GLASS);     // the cab
      box(c, P, 0.15, 0.2, 47, 0.58, 0.58, 2, "#e0a23b");
      poly(c, [P(0.95, 0.45, 20), P(1.45, 0.45, 44), P(1.45, 0.55, 44), P(0.95, 0.55, 20)], "#c9852b");  // boom
      poly(c, [P(0.95, 0.45, 26), P(1.45, 0.45, 50), P(1.45, 0.45, 44), P(0.95, 0.45, 20)], "#e0a23b");
      box(c, P, 1.4, 0.44, 12, 0.1, 0.12, 36, "#e0a23b");                                                  // stick
      box(c, P, 1.08, 0.46, 24, 0.22, 0.08, 6, "#c9ced3");                                                 // boom cylinder
      poly(c, [P(1.38, 0.38, 2), P(1.72, 0.38, 2), P(1.66, 0.38, 14), P(1.42, 0.38, 14)], "#3d4852");    // bucket
      poly(c, [P(1.38, 0.62, 2), P(1.72, 0.62, 2), P(1.66, 0.62, 14), P(1.42, 0.62, 14)], "#4c525a");
      poly(c, [P(1.38, 0.38, 2), P(1.72, 0.38, 2), P(1.72, 0.62, 2), P(1.38, 0.62, 2)], "#2a2f36");
    }),
    tractor: () => I.sprite(2, 1, 50, (c, P) => {
      box(c, P, 0.1, 0.25, 12, 1.2, 0.5, 14, "#2f7d4a");
      box(c, P, 1.1, 0.2, 10, 0.8, 0.6, 30, "#2f7d4a"); wall(c, P, 0.802, 1.15, 1.85, 24, 38, GLASS);
      box(c, P, 0.3, 0.35, 26, 0.1, 0.1, 12, DARK);
      for (const [x, r] of [[0.4, 7], [1.5, 12]]) { const [a, b] = P(x, 0.85, r); c.fillStyle = "#22262b"; c.beginPath(); c.ellipse(a, b, r * 0.8, r, 0, 0, 7); c.fill(); c.fillStyle = "#e0a23b"; c.beginPath(); c.ellipse(a, b, r * 0.3, r * 0.38, 0, 0, 7); c.fill(); }
    })
  });

  // more cars, so the town's traffic isn't all the same four: body kinds x paint colours, each made on first use.
  // "<kind><Colour>" faces -x, "<kind><Colour>F" faces +x, e.g. hatchSilver, vanMaroonF, wagonGreen, carNavyF.
  const PAINT = { Blue: "#3f6e8c", Red: "#c8553d", White: "#e9edf0", Teal: "#2f7d6d", Silver: "#b8bec4", Maroon: "#7a2e35", Navy: "#2b3f63",
    Green: "#4f7a45", Black: "#2b2e33", Orange: "#d9772e", Sky: "#7fb0cf", Beige: "#d8c9a3", Yellow: "#e8c547", Plum: "#6a4a72" };
  for (const kind of ["car", "hatch", "van", "wagon"]) for (const [name, col] of Object.entries(PAINT)) {
    const h = A.h.AUTO_H[kind];
    if (!M[kind + name]) M[kind + name] = () => I.sprite(2, 1, h, (c, P) => A.h.auto(c, P, col, kind, false));
    if (!M[kind + name + "F"]) M[kind + name + "F"] = () => I.sprite(2, 1, h, (c, P) => A.h.auto(c, P, col, kind, true));
  }

  /* ---------------------------------------------------- the town: community places, life, details */
  // a car or pickup facing +x (the parked ones in art.js face -x); "@y" turns either one to run along y
  function carFwd(col, truck) { return () => I.sprite(2, 1, truck ? 40 : 36, (c, P) => A.h.auto(c, P, col, truck ? "truck" : "car", true)); }
  // a pointed spire or steeple
  function spire(c, P, x, y, s, z0, z1, col) {
    poly(c, [P(x - s, y + s, z0), P(x + s, y + s, z0), P(x, y, z1)], shade(col, 0.95));
    poly(c, [P(x + s, y - s, z0), P(x + s, y + s, z0), P(x, y, z1)], shade(col, 0.75));
  }
  // a small round shape seen in the iso view (a ball, a stone, a light)
  function dot(c, P, x, y, z, r, col) { const [a, b] = P(x, y, z); c.fillStyle = col; c.beginPath(); c.ellipse(a, b, r, r * 0.8, 0, 0, 7); c.fill(); }
  // shingle lines on a gabled roof made with I.roof (ridge along x)
  function shingles(c, P, w, d, z, rise, n) {
    c.strokeStyle = "rgba(0,0,0,.12)"; c.lineWidth = 1;
    for (let k = 1; k < n; k++) { const t = k / n, y = d / 2 + (d / 2 + 0.12) * t, zz = z + rise - (rise + 3) * t; const [a, b] = P(-0.12, y, zz), [e, f] = P(w + 0.12, y, zz); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); }
  }

  Object.assign(M, {
    carBlueF: carFwd("#3f6e8c"), carRedF: carFwd("#c8553d"), carWhiteF: carFwd("#e9edf0"),
    carTealF: carFwd("#2f7d6d"), truckYellowF: carFwd("#e0a23b", true), truckGreyF: carFwd("#8a929c", true),
    truckGrey: () => I.sprite(2, 1, 40, (c, P) => A.h.auto(c, P, "#8a929c", "truck", false)),
    // Walt's pickup: as found (faded, rusty, flat tires) and restored (the shop truck)
    truckOliveF: carFwd("#5f7f4a", true),
    // rust patches on the near side, drawn through the sprite's own P so they stay on the door and fenders when the
    // truck is turned ("@y" in bay 2)
    truckOldF: () => I.sprite(2, 1, 40, (c, P) => {
      A.h.auto(c, P, "#7d8a6a", "truck", true);
      c.globalAlpha = 0.55;
      for (const [x, z, w] of [[0.3, 9, 0.25], [1.1, 14, 0.18], [1.6, 8, 0.3]]) wall(c, P, 0.906, x, x + w, z, z + 5, "#8a4a26");
      c.globalAlpha = 1;
    }),
    // the town's trucks, for the fleet jobs in bay 1 (front at x = 0, like the parked cars)
    plowTruck: () => I.sprite(3, 1, 50, (c, P) => {
      box(c, P, 0.15, 0.1, 6, 2.85, 0.8, 8, "#2a2f36");
      box(c, P, 0.3, 0.1, 14, 0.8, 0.8, 26, "#e0742b");
      wall(c, P, 0.905, 0.38, 1.0, 28, 37, GLASS); wallR(c, P, 0.305, 0.2, 0.8, 28, 37, GLASS);
      box(c, P, 1.2, 0.08, 14, 1.75, 0.84, 18, "#c8632b");
      box(c, P, 0.0, 0.0, 3, 0.16, 1, 18, "#e0b23b");
      box(c, P, 0.5, 0.35, 40, 0.3, 0.3, 4, "#e0a23b");
      wheels(c, P, [0.7, 2.4]);
    }),
    fireTruck: () => I.sprite(3, 1, 52, (c, P) => {
      box(c, P, 0, 0.08, 6, 3, 0.84, 26, "#c8302c");
      box(c, P, 0, 0.1, 32, 0.9, 0.8, 8, "#c8302c");
      wall(c, P, 0.925, 0.06, 0.8, 22, 30, GLASS); wallR(c, P, 0.005, 0.2, 0.8, 22, 30, GLASS);
      for (let k = 0; k < 4; k++) wall(c, P, 0.925, 1.05 + k * 0.48, 1.45 + k * 0.48, 10, 26, "#b02a26");
      wall(c, P, 0.926, 0, 3, 13, 15, "#f4efe4");
      box(c, P, 1.0, 0.3, 32, 1.9, 0.4, 3, "#c9cdd2");
      for (let k = 0; k < 8; k++) box(c, P, 1.05 + k * 0.23, 0.3, 35, 0.04, 0.4, 2, "#c9cdd2");
      box(c, P, 0.3, 0.3, 40, 0.3, 0.4, 3, "#e05050");
      wheels(c, P, [0.5, 2.4]);
    }),

    church: () => I.sprite(3, 4, 170, (c, P) => {
      box(c, P, 0, 0, 0, 3, 4, 50, "#f4efe4");
      for (let k = 0.15; k < 4; k += 0.28) wallR(c, P, 3.003, k, k + 0.02, 0, 50, "#e2dccf");
      windowsR(c, P, 3.005, [[0.5, 0.8], [1.4, 1.7], [2.3, 2.6]], 16, 38, "#cfc8b8");
      // the gable faces the street: a steep roof along y
      poly(c, [P(0, 4.1, 50), P(1.5, 4.1, 86), P(1.5, -0.1, 86), P(0, -0.1, 50)], "#3d4852");
      poly(c, [P(1.5, 4.1, 86), P(3.1, 4.1, 50), P(3.1, -0.1, 50), P(1.5, -0.1, 86)], "#4a5560");
      poly(c, [P(0, 4, 50), P(3, 4, 50), P(1.5, 4, 84)], "#ece6d8");
      // the bell tower at the front, with its spire
      box(c, P, 0.9, 3.1, 0, 1.2, 1.1, 104, "#f4efe4");
      door(c, P, 4.206, 1.2, 1.8, 34, "#8a3a2e");
      wall(c, P, 4.206, 1.3, 1.7, 52, 70, "#6b4a2e"); wallR(c, P, 2.105, 3.4, 3.9, 74, 92, "#3d4852");
      spire(c, P, 1.5, 3.65, 0.62, 104, 166, "#3d4852");
      box(c, P, 1.47, 3.62, 164, 0.06, 0.06, 6, "#e0b23b");
      lightAt("church", P, 1.5, 4.3, 30, 30);
    }),
    library: () => I.sprite(3, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 3, 3, 46, "#b0705a");
      for (let z = 6; z < 46; z += 6) { wall(c, P, 3.003, 0, 3, z, z + 0.8, "rgba(0,0,0,.08)"); wallR(c, P, 3.003, 0, 3, z, z + 0.8, "rgba(0,0,0,.08)"); }
      windowsL(c, P, 3.006, [[0.25, 0.9], [2.1, 2.75]], 12, 34, "#f4efe4");
      windowsR(c, P, 3.005, [[0.4, 1.1], [1.9, 2.6]], 12, 34, "#f4efe4");
      box(c, P, 1.05, 3, 0, 0.9, 0.35, 3, "#c9c3b5");
      [1.12, 1.82].forEach((x) => box(c, P, x, 3.12, 3, 0.08, 0.08, 36, "#f4efe4"));
      door(c, P, 3.006, 1.28, 1.72, 30, "#2f5d8c");
      flatRoof(c, P, 3, 3, 46, "#5c5f66");
      wall(c, P, 3.01, 0.7, 2.3, 37, 44, "#f4efe4"); wallText(c, P, 1.5, 3.012, 40.5, "LIBRARY", FONT(7), "#6b3a2e", 1.6);
      lightAt("library", P, 1.5, 3.2, 24, 32);
    }),
    arena: () => I.sprite(4, 4, 96, (c, P) => {
      box(c, P, 0, 0, 0, 4, 4, 40, "#5c7f9c");
      for (let k = 0.3; k < 4; k += 0.3) { wall(c, P, 4.003, k, k + 0.03, 0, 40, "#4f7290"); wallR(c, P, 4.003, k, k + 0.03, 0, 40, "#4f7290"); }
      // a curved roof along x (the arched roof every small-town rink has)
      for (let i = 0; i < 8; i++) {
        const a0 = Math.PI * i / 8, a1 = Math.PI * (i + 1) / 8, y0 = 2 - 2.1 * Math.cos(a0), y1 = 2 - 2.1 * Math.cos(a1), z0 = 40 + 34 * Math.sin(a0), z1 = 40 + 34 * Math.sin(a1);
        poly(c, [P(-0.1, y0, z0), P(4.1, y0, z0), P(4.1, y1, z1), P(-0.1, y1, z1)], shade("#c9cdd2", 0.8 + 0.3 * (i / 8)));
      }
      poly(c, (() => { const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; pts.push(P(4.1, 2 - 2.1 * Math.cos(a), 40 + 34 * Math.sin(a))); } return pts; })(), "#e9edf0");
      wall(c, P, 4.006, 1.4, 2.6, 0, 30, "#3d4852"); wall(c, P, 4.008, 1.5, 2.5, 0, 27, GLASS);
      wall(c, P, 4.01, 0.6, 3.4, 32, 40, "#f4efe4"); wallText(c, P, 2, 4.012, 36, "FUNDY ARENA", FONT(7.5), "#1f4e79", 2.8);
      lightAt("arena", P, 2, 4.2, 26, 40);
    }),
    lighthouse: () => I.sprite(2, 2, 168, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 1.8, 1.8, 8, "#9a958b");
      const ring = (z, r, col) => { const [a, b] = P(1, 1, z); c.fillStyle = col; c.beginPath(); c.ellipse(a, b, r * 32, r * 16, 0, 0, 7); c.fill(); };
      // a tapering tower: red and white bands
      for (let z = 8; z < 128; z += 2) { const r = 0.62 - (z - 8) * 0.0018, red = Math.floor((z - 8) / 30) % 2 === 1; const [a, b] = P(1, 1, z); c.fillStyle = shade(red ? "#c8553d" : "#f4efe4", 0.9); c.fillRect(a - r * 32, b - 2, r * 64, 2); c.fillStyle = shade(red ? "#c8553d" : "#f4efe4", 1.05); c.fillRect(a - r * 32, b - 2, r * 30, 2); }
      ring(128, 0.6, "#3d4852");
      const [a, b] = P(1, 1, 132); c.fillStyle = "#f6d58e"; c.fillRect(a - 10, b - 14, 20, 14); c.fillStyle = "#3d4852"; c.fillRect(a - 1, b - 14, 2, 14);
      const [e, f] = P(1, 1, 146); c.fillStyle = "#c8553d"; c.beginPath(); c.moveTo(e - 14, f + 2); c.lineTo(e, f - 14); c.lineTo(e + 14, f + 2); c.closePath(); c.fill();
      door(c, P, 1.63, 0.8, 1.2, 22, "#2f3b45");
      lightAt("lighthouse", P, 1, 1, 139, 90);
    }),
    playground: () => I.sprite(3, 3, 60, (c, P) => {
      // swings: an A-frame along x (the seats and chains are drawn by FRG.Play, so they can swing)
      const leg = (x, y) => { c.strokeStyle = "#c8553d"; c.lineWidth = 3; const [a, b] = P(x, y - 0.3, 0), [e, f] = P(x, y, 44), [g, h] = P(x, y + 0.3, 0); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.lineTo(g, h); c.stroke(); };
      leg(0.3, 0.7); leg(2.0, 0.7); box(c, P, 0.3, 0.68, 42, 1.7, 0.05, 3, "#c8553d");
      // the slide: a ladder tower and a yellow chute
      box(c, P, 1.9, 1.8, 0, 0.7, 0.7, 26, "#2f7d6d"); box(c, P, 1.85, 1.75, 26, 0.8, 0.8, 3, "#e0a23b");
      poly(c, [P(1.95, 2.5, 26), P(2.55, 2.5, 26), P(2.55, 3.0, 2), P(1.95, 3.0, 2)], "#e0a23b");
      poly(c, [P(1.95, 2.5, 26), P(1.95, 3.0, 2), P(1.95, 3.0, 6), P(1.95, 2.5, 30)], "#c8901f");
      box(c, P, 2.1, 1.95, 29, 0.3, 0.3, 14, "#c8553d"); spire(c, P, 2.25, 2.1, 0.3, 43, 56, "#c8553d");
      // a sandbox corner
      box(c, P, 0.3, 2, 0, 1.1, 0.8, 3, "#8a5a44"); poly(c, [P(0.38, 2.08, 3), P(1.32, 2.08, 3), P(1.32, 2.72, 3), P(0.38, 2.72, 3)], "#efe0b0");
    }, { noShadow: true }),
    // the sand under the playground, flat on the ground
    sandPit: () => I.sprite(3, 3, 2, (c, P) => { poly(c, [P(0, 0, 0), P(3, 0, 0), P(3, 3, 0), P(0, 3, 0)], "#d8c79a"); }, { noShadow: true }),
    gazebo: () => I.sprite(2, 2, 70, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 1.8, 1.8, 4, "#c9bfa8");
      [[0.2, 0.2], [1.8, 0.2], [0.2, 1.8], [1.8, 1.8]].forEach(([x, y]) => box(c, P, x - 0.05, y - 0.05, 4, 0.1, 0.1, 34, "#f4efe4"));
      // benches along the two back walls (sit on them: FRG.Play), drawn before the posts and rails in front
      box(c, P, 0.3, 0.22, 7, 1.4, 0.28, 4, "#a8784e"); box(c, P, 0.22, 0.6, 7, 0.28, 1.15, 4, "#a8784e");
      // the rails on the two near sides, with a gap in the front one to walk in
      box(c, P, 0.15, 1.75, 10, 0.55, 0.05, 2, "#f4efe4"); box(c, P, 1.3, 1.75, 10, 0.55, 0.05, 2, "#f4efe4"); box(c, P, 1.75, 0.15, 10, 0.05, 1.7, 2, "#f4efe4");
      poly(c, [P(-0.05, 2.05, 38), P(2.05, 2.05, 38), P(1, 1, 62)], "#2f7d6d");
      poly(c, [P(2.05, -0.05, 38), P(2.05, 2.05, 38), P(1, 1, 62)], shade("#2f7d6d", 0.8));
      box(c, P, 0.97, 0.97, 62, 0.06, 0.06, 5, "#e0b23b");
    }),
    goalY: () => I.sprite(1, 2, 30, (c, P) => {
      c.strokeStyle = "#f4efe4"; c.lineWidth = 2.5;
      const a = P(0.5, 0.2, 0), b = P(0.5, 0.2, 22), d = P(0.5, 1.8, 22), e = P(0.5, 1.8, 0);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke();
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
      for (let k = 0.2; k <= 1.8; k += 0.2) { const p = P(0.5, k, 22), q = P(0.1, k, 0); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
    }, { noShadow: true }),
    backstop: () => I.sprite(2, 2, 44, (c, P) => {
      c.strokeStyle = "rgba(60,64,70,.8)"; c.lineWidth = 1.5;
      const pts = [[0.1, 1.9], [0.1, 0.1], [1.9, 0.1]];
      for (let i = 0; i < 2; i++) for (let k = 0; k <= 8; k++) { const t = k / 8, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; const [a, b] = P(x, y, 0), [e, f] = P(x, y, 40); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); }
      for (let z = 4; z <= 40; z += 6) { c.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y, z); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); }
    }, { noShadow: true }),
    // bleachers: three rows of seats stepping up away from the field; "bleachers" face +y, "bleachersBack" face -y
    bleachers: () => bleachers(true),
    bleachersBack: () => bleachers(false),
    lifeguard: () => I.sprite(1, 1, 60, (c, P) => {
      [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([x, y]) => box(c, P, x - 0.04, y - 0.04, 0, 0.08, 0.08, 36, "#f4efe4"));
      box(c, P, 0.2, 0.2, 36, 0.6, 0.6, 3, "#f4efe4"); box(c, P, 0.2, 0.2, 39, 0.06, 0.6, 12, "#f4efe4");
      poly(c, [P(0.1, 0.1, 56), P(0.9, 0.1, 56), P(0.9, 0.9, 56), P(0.1, 0.9, 56)], "#c8553d");
      box(c, P, 0.48, 0.48, 39, 0.04, 0.04, 17, "#3d4852");
    }, { noShadow: true }),
    fenceLowX: () => I.sprite(1, 1, 16, (c, P) => { box(c, P, 0.47, 0.45, 0, 0.06, 0.06, 14, "#e9edf0"); box(c, P, 0, 0.47, 11, 1, 0.03, 2, "#e9edf0"); box(c, P, 0, 0.47, 5, 1, 0.03, 2, "#e9edf0"); }, { noShadow: true }),
    fenceLowY: () => I.sprite(1, 1, 16, (c, P) => { box(c, P, 0.45, 0.47, 0, 0.06, 0.06, 14, "#e9edf0"); box(c, P, 0.47, 0, 11, 0.03, 1, 2, "#e9edf0"); box(c, P, 0.47, 0, 5, 0.03, 1, 2, "#e9edf0"); }, { noShadow: true }),
    pole: () => I.sprite(1, 1, 96, (c, P) => {
      box(c, P, 0.46, 0.46, 0, 0.08, 0.08, 88, "#7a5a3e");
      box(c, P, 0.15, 0.47, 80, 0.7, 0.05, 3, "#6b4a2e");
      [0.2, 0.8].forEach((x) => box(c, P, x, 0.47, 83, 0.04, 0.04, 4, "#cfd6dc"));
      box(c, P, 0.53, 0.38, 62, 0.16, 0.16, 12, "#8a929c");
    }, { noShadow: true }),
    hydrant: () => I.sprite(1, 1, 22, (c, P) => { box(c, P, 0.4, 0.4, 0, 0.2, 0.2, 14, "#c8553d"); box(c, P, 0.33, 0.45, 8, 0.34, 0.1, 3, "#c8553d"); box(c, P, 0.38, 0.38, 14, 0.24, 0.24, 3, "#e0b23b"); }),
    picnic: () => I.sprite(1, 1, 22, (c, P) => {
      box(c, P, 0.15, 0.25, 12, 0.7, 0.5, 2, "#a8784e");
      box(c, P, 0.15, 0.08, 6, 0.7, 0.14, 2, "#a8784e"); box(c, P, 0.15, 0.78, 6, 0.7, 0.14, 2, "#a8784e");
      [0.2, 0.75].forEach((x) => box(c, P, x, 0.45, 0, 0.05, 0.1, 12, "#8a5a44"));
    }),
    flowers: () => I.sprite(1, 1, 10, (c, P) => {
      const cols = ["#e0912f", "#f4efe4", "#c8553d", "#7a4a9a", "#e9c84a"];
      for (let k = 0; k < 9; k++) { const x = 0.15 + ((k * 37) % 70) / 100, y = 0.15 + ((k * 53) % 70) / 100; dot(c, P, x, y, 2, 3.2, "#3e7a36"); dot(c, P, x, y, 4, 1.8, cols[k % cols.length]); }
    }, { noShadow: true }),
    reeds: () => I.sprite(1, 1, 18, (c, P) => {
      c.strokeStyle = "#5e7f3a"; c.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) { const [a, b] = P(0.2 + (k * 0.09), 0.3 + ((k * 3) % 5) * 0.1, 0); c.beginPath(); c.moveTo(a, b); c.lineTo(a + (k % 3) - 1, b - 12 - (k % 4) * 2); c.stroke(); }
    }, { noShadow: true }),
    signBoard: () => I.sprite(1, 1, 40, (c, P) => {
      box(c, P, 0.2, 0.45, 0, 0.06, 0.06, 22, "#6b4a2e"); box(c, P, 0.74, 0.45, 0, 0.06, 0.06, 22, "#6b4a2e");
      box(c, P, 0.12, 0.42, 18, 0.76, 0.1, 18, "#2f7d6d"); wall(c, P, 0.525, 0.18, 0.82, 22, 32, "#f4efe4");
    })
  });
  /* ---------------------------------------------------- Phase 3: the engine stand, the dirt bike, the back country */
  Object.assign(M, {
    // a small engine bolted to a stand, ready to take apart
    engineStand: () => I.sprite(1, 1, 48, (c, P) => {
      [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].forEach(([x, y]) => box(c, P, x - 0.03, y - 0.03, 0, 0.06, 0.06, 18, "#3d4852"));
      box(c, P, 0.15, 0.15, 18, 0.7, 0.7, 2, "#3d4852");
      box(c, P, 0.25, 0.25, 20, 0.5, 0.45, 12, "#8a929c");                       // the crankcase
      box(c, P, 0.35, 0.3, 32, 0.25, 0.3, 10, "#9aa1a8");                        // the cylinder
      for (let z = 34; z < 42; z += 3) box(c, P, 0.33, 0.28, z, 0.29, 0.34, 1, "#6b737c");
      box(c, P, 0.2, 0.55, 26, 0.6, 0.3, 9, "#c8553d");                          // the tank
      box(c, P, 0.62, 0.3, 22, 0.15, 0.2, 10, "#2a2f36");                        // the shroud and pull cord
    }),
    // the restored trail bike, parked on its stand (front toward -x)
    dirtBike: () => I.sprite(2, 1, 44, (c, P) => {
      const tire = (x) => { I.disc(c, P, x, 0.55, 10, 10, "#1e2226"); I.disc(c, P, x, 0.56, 10, 6.5, "#2c3137"); I.disc(c, P, x, 0.57, 10, 3, "#9aa1a8"); };
      tire(0.35); tire(1.65);
      box(c, P, 0.75, 0.42, 9, 0.5, 0.26, 12, "#6b7480");                       // engine
      box(c, P, 0.5, 0.45, 24, 0.55, 0.2, 5, "#c8553d");                         // tank
      box(c, P, 1.0, 0.46, 26, 0.75, 0.18, 3, "#2a2a2e");                        // seat
      box(c, P, 1.65, 0.44, 22, 0.4, 0.22, 3, "#c8553d");                        // rear fender
      box(c, P, 0.05, 0.44, 18, 0.45, 0.22, 3, "#c8553d");                       // front fender
      const f0 = P(0.35, 0.55, 10), f1 = P(0.5, 0.55, 32); c.strokeStyle = "#9aa1a8"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(f0[0], f0[1]); c.lineTo(f1[0], f1[1]); c.stroke();
      box(c, P, 0.45, 0.25, 32, 0.08, 0.6, 2, "#2a2a2e");                        // bars
    }),
    // the back country
    mineEntrance: () => I.sprite(3, 2, 80, (c, P) => {
      poly(c, [P(0, 2, 0), P(3, 2, 0), P(3, 0, 60), P(0, 0, 60)], "#7a6a58");
      poly(c, [P(3, 2, 0), P(3, 0, 0), P(3, 0, 60)], "#5e5244");
      poly(c, [P(0.9, 2.01, 0), P(2.1, 2.01, 0), P(2.1, 2.01, 30), P(0.9, 2.01, 30)], "#14171a");
      box(c, P, 0.75, 1.9, 0, 0.15, 0.15, 34, "#8a5a3a"); box(c, P, 2.1, 1.9, 0, 0.15, 0.15, 34, "#8a5a3a"); box(c, P, 0.7, 1.9, 32, 1.6, 0.18, 5, "#8a5a3a");
      wall(c, P, 2.06, 0.8, 2.2, 38, 56, "#f6d58e"); wallText(c, P, 1.5, 2.065, 51, "DANGER", FONT(7), "#b3261e", 1.4); wallText(c, P, 1.5, 2.065, 43, "KEEP OUT", FONT(6.5), "#b3261e", 1.4);
    }, { noShadow: true }),
    oreCart: () => I.sprite(1, 1, 26, (c, P) => {
      box(c, P, 0.2, 0.25, 6, 0.6, 0.5, 12, "#8a4a2e");
      for (const x of [0.3, 0.7]) { const [a, b] = P(x, 0.75, 4); c.fillStyle = "#2a2f36"; c.beginPath(); c.arc(a, b, 3.5, 0, 7); c.fill(); }
      box(c, P, 0, 0.45, 0, 1, 0.05, 1, "#5e5244"); box(c, P, 0, 0.7, 0, 1, 0.05, 1, "#5e5244");
    }),
    lookout: () => I.sprite(2, 2, 120, (c, P) => {
      [[0.2, 0.2], [1.8, 0.2], [0.2, 1.8], [1.8, 1.8]].forEach(([x, y]) => box(c, P, x - 0.06, y - 0.06, 0, 0.12, 0.12, 80, "#8a6a48"));
      for (let z = 20; z < 80; z += 30) { box(c, P, 0.15, 1.75, z, 1.7, 0.05, 2, "#8a6a48"); box(c, P, 1.75, 0.15, z, 0.05, 1.7, 2, "#8a6a48"); }
      box(c, P, 0, 0, 80, 2, 2, 4, "#a8845e");
      box(c, P, 0, 1.92, 84, 2, 0.08, 14, "#a8845e"); box(c, P, 1.92, 0, 84, 0.08, 2, 14, "#a8845e");
      poly(c, [P(-0.1, -0.1, 108), P(2.1, -0.1, 108), P(2.1, 2.1, 108), P(-0.1, 2.1, 108)], "#5c5f66");
      [[0.05, 0.05], [1.95, 0.05], [0.05, 1.95], [1.95, 1.95]].forEach(([x, y]) => box(c, P, x - 0.04, y - 0.04, 84, 0.08, 0.08, 24, "#8a6a48"));
      // a ladder
      for (let z = 6; z < 80; z += 8) box(c, P, 0.7, 2.0, z, 0.6, 0.04, 1.5, "#6b4a2e");
    }),
    // a cut stump: a short round trunk, the pale cut face on top with rings, a couple of roots
    stump: () => I.sprite(1, 1, 16, (c, P) => {
      const [x, y] = P(0.5, 0.5, 0), r = 7, h = 9;
      c.fillStyle = "#6b4a2e"; c.beginPath(); c.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI); c.lineTo(x - r, y - h); c.ellipse(x, y - h, r, r * 0.5, 0, Math.PI, 0, true); c.closePath(); c.fill();
      c.fillStyle = "#7d5838"; c.fillRect(x - r, y - h, r * 0.6, h);
      for (const [dx, dy] of [[-8, 2], [7, 3]]) { c.fillStyle = "#6b4a2e"; c.beginPath(); c.ellipse(x + dx * 0.8, y + dy * 0.5, 4, 1.8, dx < 0 ? -0.4 : 0.4, 0, 7); c.fill(); }
      c.fillStyle = "#d9b98a"; c.beginPath(); c.ellipse(x, y - h, r, r * 0.5, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(138,90,58,.6)"; c.lineWidth = 0.8; for (const k of [0.65, 0.35]) { c.beginPath(); c.ellipse(x, y - h, r * k, r * 0.5 * k, 0, 0, 7); c.stroke(); }
    }),
    // cut logs stacked along x: three on the bottom, two, then one; the cut ends face the camera (+x)
    logPile: () => I.sprite(2, 1, 30, (c, P) => {
      const R = 5.2;
      const log = (y, z) => {
        const a = P(0.12, y, z + R), b = P(1.86, y, z + R);
        c.lineCap = "butt"; c.strokeStyle = "#5e3f28"; c.lineWidth = R * 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.strokeStyle = "#7d5838"; c.lineWidth = R * 0.9; c.beginPath(); c.moveTo(a[0], a[1] - R * 0.45); c.lineTo(b[0], b[1] - R * 0.45); c.stroke();
        c.fillStyle = "#d9b98a"; c.beginPath(); c.ellipse(b[0], b[1], R * 0.62, R, 0.5, 0, 7); c.fill();
        c.strokeStyle = "rgba(138,90,58,.7)"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(b[0], b[1], R * 0.3, R * 0.5, 0.5, 0, 7); c.stroke();
      };
      // far rows first: small y, then low z
      const L = [[0.22, 0], [0.5, 0], [0.78, 0], [0.36, R * 1.7], [0.64, R * 1.7], [0.5, R * 3.4]];
      L.sort((p, q) => p[1] - q[1] || p[0] - q[0]).forEach(([y, z]) => log(y, z));
    }),
    // a rounded grey boulder: lit top, shaded right side, a crack
    boulder: () => I.sprite(1, 1, 30, (c, P) => {
      const [x, y] = P(0.5, 0.5, 0);
      const shape = (k, dy) => { c.beginPath(); c.moveTo(x - 15 * k, y + dy); c.bezierCurveTo(x - 17 * k, y - 10 * k + dy, x - 8 * k, y - 22 * k + dy, x + 2 * k, y - 21 * k + dy); c.bezierCurveTo(x + 13 * k, y - 20 * k + dy, x + 17 * k, y - 8 * k + dy, x + 15 * k, y + dy); c.bezierCurveTo(x + 8 * k, y + 6 * k + dy, x - 8 * k, y + 6 * k + dy, x - 15 * k, y + dy); c.closePath(); };
      shape(1, 0); c.fillStyle = "#7e7a72"; c.fill();
      c.save(); shape(1, 0); c.clip(); c.fillStyle = "#9a968d"; c.beginPath(); c.ellipse(x - 4, y - 14, 13, 9, -0.3, 0, 7); c.fill(); c.fillStyle = "#6c6860"; c.beginPath(); c.ellipse(x + 13, y + 1, 9, 12, 0, 0, 7); c.fill(); c.restore();
      c.strokeStyle = "rgba(60,58,54,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 3, y - 18); c.lineTo(x + 1, y - 11); c.lineTo(x + 5, y - 6); c.stroke();
    }),
    // an old wooden fishing boat left on the beach: a deep hull, weathered paint, planks stove in so the ribs show,
    // the stem post up at the bow and a broken mast in the sand. The bow points at +x.
    wreckBoat: () => I.sprite(3, 2, 46, (c, P) => {
      const N = 14, X0 = 0.25, X1 = 2.95;
      // u = 0 (stern) .. 1 (bow): half-beam narrows to the bow; the rail rises at the bow (sheer)
      const beam = (u) => 0.5 * (u < 0.7 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.3) ** 2)));
      const xs = (u) => X0 + (X1 - X0) * u, zr = (u) => 22 + 10 * u * u, zk = (u) => (u > 0.85 ? (u - 0.85) / 0.15 * 22 : 0);
      const rail = (side, f) => { const out = []; for (let k = 0; k <= N; k++) { const u = k / N; out.push(P(xs(u), 1 + side * beam(u) * (f || 1), zr(u))); } return out; };
      const keel = () => { const out = []; for (let k = 0; k <= N; k++) { const u = k / N; out.push(P(xs(u), 1, zk(u))); } return out; };
      const path = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
      // shadow on the sand
      c.globalAlpha = 0.2; poly(c, [P(0.2, 0.55, 0), P(2.4, 0.5, 0), P(3.1, 1.1, 0), P(2.4, 1.85, 0), P(0.2, 1.8, 0)], "#000"); c.globalAlpha = 1;
      // the inside, seen over the near rail: dark wood, ribs, a thwart (seat)
      path(rail(-1).concat(rail(1).reverse())); c.closePath(); c.fillStyle = "#3e3128"; c.fill();
      for (let k = 1; k < 10; k++) { const u = k / 11, a = P(xs(u), 1 - beam(u), zr(u)), m = P(xs(u), 1, 4), b = P(xs(u), 1 + beam(u), zr(u)); c.strokeStyle = "#6b5442"; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke(); }
      box(c, P, xs(0.45), 0.55, 14, 0.12, 0.9, 3, "#7a6450");
      // the stern board (transom), the end you can see at the back
      poly(c, [P(X0, 0.5, 22), P(X0, 1.5, 22), P(X0, 1, 0)], "#9aa3a8");
      // the near side, outside: weathered blue-grey planks, red bottom paint at the keel
      const top = rail(1), bot = keel();
      path(top.concat(bot.slice().reverse())); c.closePath(); c.fillStyle = "#8d9ba3"; c.fill();
      const mid = (t) => { const out = []; for (let k = 0; k <= N; k++) { const u = k / N; const zz = zk(u) + (zr(u) - zk(u)) * t; out.push(P(xs(u), 1 + beam(u) * t, zz)); } return out; };
      path(mid(0.3).concat(bot.slice().reverse())); c.closePath(); c.fillStyle = "#9c4a38"; c.fill();
      c.strokeStyle = "rgba(40,40,45,.35)"; c.lineWidth = 1; for (const t of [0.3, 0.5, 0.7, 0.85]) { path(mid(t)); c.stroke(); }
      // planks stove in: a hole with ribs behind it
      const q = (u, t) => P(xs(u), 1 + beam(u) * t, zk(u) + (zr(u) - zk(u)) * t);
      poly(c, [q(0.32, 0.42), q(0.5, 0.36), q(0.55, 0.72), q(0.4, 0.86), q(0.3, 0.7)], "#2c231c");
      for (const u of [0.38, 0.47]) { const a = q(u, 0.4), b = q(u, 0.82); c.strokeStyle = "#6b5442"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      // the rail cap and the stem post at the bow
      c.strokeStyle = "#5e4a3a"; c.lineWidth = 2.5; path(rail(1)); c.stroke(); path(rail(-1)); c.stroke();
      const s0 = P(X1, 1, 22), s1 = P(X1 + 0.04, 1, 40); c.lineWidth = 3; c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke();
      // the broken mast in the sand beside it
      const m0 = P(1.0, 1.75, 4), m1 = P(2.3, 1.95, 0); c.strokeStyle = "#7a6450"; c.lineWidth = 3.5; c.lineCap = "round"; c.beginPath(); c.moveTo(m0[0], m0[1]); c.lineTo(m1[0], m1[1]); c.stroke(); c.lineCap = "butt";
    }, { noShadow: true }),
    campfire: () => I.sprite(1, 1, 16, (c, P) => {
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; box(c, P, 0.45 + Math.cos(a) * 0.3, 0.45 + Math.sin(a) * 0.3, 0, 0.1, 0.1, 4, "#8f8b82"); }
      box(c, P, 0.35, 0.45, 2, 0.3, 0.06, 3, "#3a2a20"); box(c, P, 0.45, 0.35, 2, 0.06, 0.3, 3, "#3a2a20");
    }, { noShadow: true }),
    trailSign: () => I.sprite(1, 1, 40, (c, P) => {
      box(c, P, 0.46, 0.46, 0, 0.08, 0.08, 34, "#6b4a2e");
      box(c, P, 0.1, 0.45, 24, 0.8, 0.08, 10, "#2f6b40");
    })
  });

  // the school gets a bigger, more real building: two storeys, a flag, a covered entrance and a gym
  M.school = () => I.sprite(6, 4, 104, (c, P) => {
    // the two-storey classroom block first (it's further back on the right), then the lower gym beside it
    box(c, P, 0, 0.6, 0, 3.7, 3.4, 64, "#c8553d");
    for (let z = 4; z < 64; z += 5) wall(c, P, 4.003, 0, 3.7, z, z + 0.8, "rgba(0,0,0,.07)");
    windowsL(c, P, 4.006, [[0.25, 0.8], [1.05, 1.6], [2.4, 2.95], [3.15, 3.55]], 10, 24, "#f4efe4");
    windowsL(c, P, 4.006, [[0.25, 0.8], [1.05, 1.6], [1.85, 2.4], [2.6, 3.15]], 36, 52, "#f4efe4");
    // its flat roof, just over the block (not past its back wall)
    poly(c, [P(0, 0.6, 64), P(3.7, 0.6, 64), P(3.7, 4, 64), P(0, 4, 64)], I.isSnow() ? "#eef2f6" : shade("#6b737c", 1.05));
    poly(c, [P(0.12, 0.72, 64), P(3.58, 0.72, 64), P(3.58, 3.88, 64), P(0.12, 3.88, 64)], I.isSnow() ? "#e1e7ee" : shade("#6b737c", 0.88));
    box(c, P, 3.7, 0, 0, 2.3, 4, 52, "#c9bfa8");
    for (let k = 0.4; k < 4; k += 0.5) wallR(c, P, 6.003, k, k + 0.03, 0, 52, "#b9af98");
    wall(c, P, 4.003, 3.9, 5.8, 36, 48, "#b9af98"); wallText(c, P, 4.85, 4.005, 42, "GYM", FONT(8), "#2f3b45", 1.9);
    poly(c, [P(3.82, 0.12, 52), P(5.88, 0.12, 52), P(5.88, 3.88, 52), P(3.82, 3.88, 52)], I.isSnow() ? "#e1e7ee" : shade("#8a929c", 0.88));
    door(c, P, 4.006, 1.85, 2.45, 20, "#2f5d8c");
    // the entrance canopy: above the door, sloping down from the wall to two posts at its front corners
    [1.62, 2.62].forEach((x) => box(c, P, x, 4.3, 0, 0.06, 0.06, 31, "#2f3b45"));
    const cx0 = 1.55, cx1 = 2.75, cy1 = 4.42, zb = 34, zf = 31;
    poly(c, [P(cx0, cy1, zf), P(cx1, cy1, zf), P(cx1, cy1, zf - 3), P(cx0, cy1, zf - 3)], "#26303a");                  // front edge
    poly(c, [P(cx1, 4, zb), P(cx1, cy1, zf), P(cx1, cy1, zf - 3), P(cx1, 4, zb - 3)], "#1f2830");                     // side edge
    poly(c, [P(cx0, 4, zb), P(cx1, 4, zb), P(cx1, cy1, zf), P(cx0, cy1, zf)], I.isSnow() ? "#eef2f6" : "#3d4852");    // the top
    wall(c, P, 4.01, 0.5, 3.2, 54, 62, "#f4efe4"); wallText(c, P, 1.85, 4.012, 58, "FUNDY SHORE SCHOOL", FONT(6.5), "#1f4e79", 2.7);
    lightAt("school", P, 2.15, 4.4, 20, 36);
  });

  function bleachers(faceY) {
    return I.sprite(2, 1, 34, (c, P) => {
      for (let i = 0; i < 3; i++) {
        const y = 0.08 + i * 0.28, z = 6 + (faceY ? 2 - i : i) * 8;   // back rows first
        [0.12, 1.0, 1.82].forEach((x) => box(c, P, x, y + 0.1, 0, 0.05, 0.05, z, "#8a929c"));
        box(c, P, 0.05, y, z, 1.9, 0.26, 2.5, i % 2 ? "#c9cdd2" : "#b9bec4");
      }
    });
  }
  function tower(name, col, h) {
    return I.sprite(3, 3, h + 10, (c, P) => {
      box(c, P, 0, 0, 0, 3, 3, h, col);
      for (let z = 12; z < h - 10; z += 22) { windowsL(c, P, 3.006, [[0.3, 0.9], [1.2, 1.8], [2.1, 2.7]], z, z + 13, null); windowsR(c, P, 3.005, [[0.3, 0.9], [1.2, 1.8], [2.1, 2.7]], z, z + 13, null); }
      flatRoof(c, P, 3, 3, h, shade(col, 0.8));
      for (let z = 12; z < h - 10; z += 44) { lightAt(name, P, 0.6, 3.1, z + 6, 18); lightAt(name, P, 2.4, 3.1, z + 6, 18); }
    });
  }
  // a bicycle lying along x: two wheels, a frame, a seat and bars
  function bike(c, P, col) {
    const w1 = P(0.15, 0.55, 8), w2 = P(0.85, 0.55, 8);
    c.strokeStyle = "#22262b"; c.lineWidth = 2;
    for (const [a, b] of [w1, w2]) { c.beginPath(); c.ellipse(a, b, 8, 7, 0, 0, 7); c.stroke(); }
    const seat = P(0.35, 0.55, 20), bars = P(0.8, 0.55, 22), crank = P(0.45, 0.55, 8);
    c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath();
    c.moveTo(w1[0], w1[1]); c.lineTo(crank[0], crank[1]); c.lineTo(seat[0], seat[1]); c.lineTo(w1[0], w1[1]);
    c.moveTo(crank[0], crank[1]); c.lineTo(bars[0], bars[1] + 4); c.lineTo(seat[0], seat[1] + 2);
    c.moveTo(bars[0], bars[1] + 4); c.lineTo(w2[0], w2[1]); c.stroke();
    c.fillStyle = DARK; c.fillRect(seat[0] - 4, seat[1] - 2, 8, 3); c.fillRect(bars[0] - 1, bars[1] - 3, 7, 2.5);
  }

  /* ---------------------------------------------------- the farm and the shore trail (Phase 4) */
  // a cylinder standing on the ground, centred in its tile(s): body, then a lit top
  function cyl(c, P, cx, cy, r, z0, h, col) {
    const [x0, y0] = P(cx, cy, z0), [, y1] = P(cx, cy, z0 + h), rx = r * 32 * 1.41, ry = rx / 2;
    c.fillStyle = shade(col, 0.85); c.beginPath(); c.ellipse(x0, y0, rx, ry, 0, 0, Math.PI); c.lineTo(x0 - rx, y1); c.ellipse(x0, y1, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
    const g = c.createLinearGradient(x0 - rx, 0, x0 + rx, 0); g.addColorStop(0, shade(col, 1.08)); g.addColorStop(0.6, shade(col, 0.92)); g.addColorStop(1, shade(col, 0.72));
    c.fillStyle = g; c.fillRect(x0 - rx, y1, rx * 2, y0 - y1);
    c.beginPath(); c.ellipse(x0, y0, rx, ry, 0, 0, Math.PI); c.fill();
    return [x0, y1, rx, ry];
  }
  Object.assign(M, {
    barn: () => I.sprite(4, 3, 120, (c, P) => {
      box(c, P, 0, 0, 0, 4, 3, 50, "#a8382c");
      for (let k = 0.25; k < 4; k += 0.35) wall(c, P, 3.004, k, k + 0.03, 0, 50, "#8c2f25");
      for (let k = 0.25; k < 3; k += 0.35) wallR(c, P, 4.004, k, k + 0.03, 0, 50, "#7a2a22");
      // the big doors, with white X braces
      wall(c, P, 3.006, 1.2, 2.8, 0, 38, "#8c2f25");
      c.strokeStyle = "#f4efe4"; c.lineWidth = 2;
      for (const [a, b] of [[1.2, 2], [2, 2.8]]) { const p1 = P(a, 3.008, 0), p2 = P(b, 3.008, 38), p3 = P(a, 3.008, 38), p4 = P(b, 3.008, 0); c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.moveTo(p3[0], p3[1]); c.lineTo(p4[0], p4[1]); c.stroke(); const q = [P(a, 3.008, 0), P(b, 3.008, 0), P(b, 3.008, 38), P(a, 3.008, 38)]; c.beginPath(); q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); }
      wall(c, P, 3.006, 1.7, 2.3, 42, 50, "#f4efe4");                 // the hayloft door
      roof(c, P, 4, 3, 50, 44, "#4a4f57", 0.18);
      windowsR(c, P, 4.006, [[0.6, 1.1], [1.9, 2.4]], 16, 28, "#f4efe4");
    }),
    silo: () => I.sprite(1, 1, 150, (c, P) => {
      const [x, y, rx, ry] = cyl(c, P, 0.5, 0.5, 0.42, 0, 120, "#b9bec4");
      for (let z = 14; z < 120; z += 16) { const [, yy] = P(0.5, 0.5, z); c.strokeStyle = "rgba(60,70,80,.25)"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, yy, rx, ry, 0, 0, Math.PI); c.stroke(); }
      c.fillStyle = "#8c9198"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
      c.fillStyle = "#6b737c"; c.beginPath(); c.moveTo(x - rx, y); c.quadraticCurveTo(x, y - 34, x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); c.fill();
    }),
    cow: () => I.sprite(1, 1, 30, (c, P) => {
      // body along x, black and white, head toward +x
      box(c, P, 0.15, 0.38, 9, 0.62, 0.26, 11, "#f4efe4");
      box(c, P, 0.3, 0.38, 13, 0.2, 0.265, 7, "#22262b"); box(c, P, 0.56, 0.38, 9, 0.12, 0.265, 9, "#22262b");
      for (const [x, y] of [[0.18, 0.4], [0.18, 0.58], [0.68, 0.4], [0.68, 0.58]]) box(c, P, x, y, 0, 0.06, 0.06, 9, "#e6dcc6");
      box(c, P, 0.77, 0.42, 14, 0.18, 0.18, 8, "#22262b"); box(c, P, 0.9, 0.44, 13, 0.08, 0.14, 4, "#e8a0a0");
    }),
    hayBale: () => I.sprite(1, 1, 30, (c, P) => {
      const [x, y, rx, ry] = cyl(c, P, 0.5, 0.5, 0.36, 0, 18, "#d9b45e");
      c.fillStyle = "#c9a24e"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(120,90,40,.5)"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, rx * 0.6, ry * 0.6, 0, 0, 7); c.ellipse(x, y, rx * 0.25, ry * 0.25, 0, 0, 7); c.stroke();
    }),
    appleTree: () => I.sprite(1, 1, 64, (c, P) => {
      box(c, P, 0.42, 0.42, 0, 0.16, 0.16, 22, "#6b4a32");
      const [x, y] = P(0.5, 0.5, 36);
      c.fillStyle = "#4f8a3c"; c.beginPath(); c.ellipse(x, y, 22, 17, 0, 0, 7); c.fill();
      c.fillStyle = "#5f9c48"; c.beginPath(); c.ellipse(x - 5, y - 5, 14, 10, 0, 0, 7); c.fill();
      c.fillStyle = "#c8553d"; for (const [a, b] of [[-10, 2], [6, -6], [12, 5], [-3, 9], [0, -10], [-14, -6]]) { c.beginPath(); c.arc(x + a, y + b, 2.2, 0, 7); c.fill(); }
    }),
    // the orchard in spring (white blossom) and summer (green apples)
    appleBlossom: () => I.sprite(1, 1, 64, (c, P) => {
      box(c, P, 0.42, 0.42, 0, 0.16, 0.16, 22, "#6b4a32");
      const [x, y] = P(0.5, 0.5, 36);
      c.fillStyle = "#6fa850"; c.beginPath(); c.ellipse(x, y, 22, 17, 0, 0, 7); c.fill();
      c.fillStyle = "#f6eef0"; for (let k = 0; k < 16; k++) { const a = k * 2.4, d = 17 * Math.sqrt((k + 0.5) / 16); c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.75), 2, 2); }
    }),
    appleGreen: () => I.sprite(1, 1, 64, (c, P) => {
      box(c, P, 0.42, 0.42, 0, 0.16, 0.16, 22, "#6b4a32");
      const [x, y] = P(0.5, 0.5, 36);
      c.fillStyle = "#3f7e34"; c.beginPath(); c.ellipse(x, y, 22, 17, 0, 0, 7); c.fill();
      c.fillStyle = "#4f8f40"; c.beginPath(); c.ellipse(x - 5, y - 5, 14, 10, 0, 0, 7); c.fill();
      c.fillStyle = "#9cc45a"; for (const [a, b] of [[-10, 2], [6, -6], [12, 5], [-3, 9]]) { c.beginPath(); c.arc(x + a, y + b, 1.8, 0, 7); c.fill(); }
    }),
    milkTruck: () => I.sprite(3, 1, 54, (c, P) => {
      box(c, P, 0.05, 0.3, 6, 2.9, 0.5, 4, "#3d4852");                                   // the frame
      box(c, P, 0.1, 0.16, 10, 2.0, 0.7, 26, "#c9cdd2");                                 // the steel milk tank
      box(c, P, 0.1, 0.16, 30, 2.0, 0.7, 4, "#e6e9ec");
      wall(c, P, 0.862, 0.3, 1.9, 18, 21, "#2f5d8c"); wallText(c, P, 1.1, 0.864, 25, "FRESH MILK", FONT(6), "#2f5d8c", 1.9);
      box(c, P, 2.2, 0.12, 8, 0.75, 0.76, 30, "#f4efe4"); wall(c, P, 0.882, 2.3, 2.9, 22, 34, GLASS);   // the cab
      for (const a of [0.4, 1.6, 2.6]) { const [u, v] = P(a, 0.88, 6); c.fillStyle = "#22262b"; c.beginPath(); c.ellipse(u, v, 6, 7, 0, 0, 7); c.fill(); }
    })
  });

  /* ---------------------------------------------------- customer machines on the bay 1 lift (Phase 5 jobs) */
  function stand(c, P) { box(c, P, 0.2, 0.2, 0, 1.6, 1.6, 10, "#5d636b"); }
  function tire(c, P, x, y, r) { I.disc(c, P, x, y, r, r, "#22262b"); I.disc(c, P, x, y + 0.01, r, r * 0.38, "#9aa1a8"); }
  Object.assign(M, {
    gensetStand: () => I.sprite(2, 2, 44, (c, P) => {
      stand(c, P);
      box(c, P, 0.4, 0.45, 10, 1.2, 0.9, 3, "#3d4852");                                    // frame rails
      box(c, P, 0.5, 0.55, 13, 0.55, 0.7, 13, "#3d4852");                                   // engine
      box(c, P, 1.05, 0.6, 13, 0.45, 0.6, 11, "#9aa1a8");                                   // alternator end
      wall(c, P, 1.202, 1.15, 1.4, 16, 20, "#22262b");                                      // the outlets
      box(c, P, 0.5, 0.55, 26, 1.0, 0.7, 8, "#e0b23b");                                     // the tank on top
      box(c, P, 0.7, 0.8, 34, 0.12, 0.12, 2, "#22262b");
    }),
    sawStand: () => I.sprite(2, 2, 34, (c, P) => {
      stand(c, P);
      box(c, P, 0.45, 0.7, 10, 0.55, 0.45, 9, "#e07a2b");                                   // the body
      box(c, P, 0.5, 0.72, 19, 0.4, 0.4, 2, "#22262b");                                     // top handle
      box(c, P, 1.0, 0.86, 12, 0.85, 0.12, 3, "#c9cdd2");                                   // the bar
      box(c, P, 0.98, 0.84, 11, 0.9, 0.16, 1, "#3d4852");                                   // the chain
    }),
    outboardStand: () => I.sprite(2, 2, 70, (c, P) => {
      box(c, P, 0.3, 0.5, 0, 1.3, 1.1, 22, "#2f5d8c");                                       // test tank of water
      box(c, P, 0.32, 0.52, 22, 1.26, 1.06, 0.5, "#7fb4d8");
      box(c, P, 0.85, 0.95, 18, 0.18, 0.18, 22, "#3d4852");                                 // the leg, into the water
      box(c, P, 0.7, 0.85, 40, 0.5, 0.4, 16, "#e9edf0");                                    // the cowl
      box(c, P, 0.72, 0.87, 54, 0.46, 0.36, 3, "#c8553d");
      box(c, P, 0.35, 0.95, 44, 0.35, 0.08, 3, "#22262b");                                  // the tiller
    }),
    atv: () => I.sprite(2, 1, 36, (c, P) => {
      box(c, P, 0.3, 0.25, 8, 1.4, 0.5, 6, "#3d4852");                                      // frame
      box(c, P, 0.2, 0.18, 14, 0.5, 0.64, 6, "#8c2f2f"); box(c, P, 1.3, 0.18, 14, 0.5, 0.64, 6, "#8c2f2f"); // racks/fenders
      box(c, P, 0.75, 0.32, 14, 0.55, 0.36, 8, "#22262b");                                  // seat
      box(c, P, 1.25, 0.2, 24, 0.06, 0.6, 2, "#22262b");                                    // handlebar
      for (const x of [0.4, 1.6]) tire(c, P, x, 0.92, 8);
    }),
    splitter: () => I.sprite(2, 1, 34, (c, P) => {
      box(c, P, 0.05, 0.42, 6, 1.9, 0.16, 6, "#2f7d4a");                                    // the beam
      box(c, P, 1.55, 0.3, 12, 0.25, 0.4, 14, "#c9cdd2");                                   // the wedge
      box(c, P, 0.15, 0.36, 12, 0.7, 0.26, 8, "#c9cdd2");                                   // the ram cylinder
      box(c, P, 0.2, 0.05, 6, 0.55, 0.3, 12, "#3d4852"); box(c, P, 0.25, 0.1, 18, 0.4, 0.2, 4, "#e0b23b");   // engine + tank
      tire(c, P, 0.5, 0.95, 6);
    })
  });


  /* ---------------------------------------------------- Mercer Falls Speedway */
  Object.assign(M, {
    // a row of pit garages: roll-up doors facing the paddock (+y)
    pitGarage: () => I.sprite(8, 2.5, 66, (c, P) => {
      box(c, P, 0, 0, 0, 8, 2.5, 40, "#d9dde2");
      for (let k = 0; k < 4; k++) { const x0 = 0.25 + k * 1.95; wall(c, P, 2.506, x0, x0 + 1.55, 0, 30, "#5d6b78"); for (let z = 4; z < 30; z += 5) wall(c, P, 2.508, x0, x0 + 1.55, z, z + 1, "#4c5865"); }
      flatRoof(c, P, 8, 2.5, 40, "#b9bec4");
      box(c, P, 0, 2.35, 40, 8, 0.15, 8, "#c8443a");
      wallText(c, P, 4, 2.502, 35, "PIT", FONT(7), "#f4efe4");
    }),
    raceOffice: () => I.sprite(4, 2.5, 74, (c, P) => {
      box(c, P, 0, 0, 0, 4, 2.5, 34, "#f2f0ea");
      windowsL(c, P, 2.506, [[0.3, 1.4], [2.6, 3.7]], 9, 26, "#3d4852");
      door(c, P, 2.506, 1.75, 2.25, 26, "#c8443a");
      flatRoof(c, P, 4, 2.5, 34, "#c9cdd2");
      // a chequered band and the sign
      for (let k = 0; k < 16; k++) wall(c, P, 2.508, k * 0.25, k * 0.25 + 0.25, 34, 37, k % 2 ? "#1d2226" : "#f2f0ea");
      wall(c, P, 2.51, 0.4, 3.6, 40, 52, "#1d2226"); wallText(c, P, 2, 2.512, 46, "RACE OFFICE", FONT(8), "#f6d58e", 3.2);
      box(c, P, 1.85, 1.1, 34, 0.08, 0.08, 18, "#3d4852");
      lightAt("raceOffice", P, 2, 2.7, 24, 30);
    }),
    dynoShed: () => I.sprite(3, 2.5, 60, (c, P) => {
      box(c, P, 0, 0, 0, 3, 2.5, 36, "#5d6b78");
      wall(c, P, 2.506, 0.3, 2.2, 0, 28, "#2b323b");
      box(c, P, 0.5, 1.6, 0, 1.4, 0.9, 3, "#8a929c");
      flatRoof(c, P, 3, 2.5, 36, "#3d4852");
      wall(c, P, 2.51, 0.3, 2.7, 29, 35, "#e0b23b"); wallText(c, P, 1.5, 2.512, 32, "DYNO", FONT(6), "#1f2328", 2.4);
    }),
    // the grandstand: six rows stepping up away from the track (the track is at +y), with a roof
    grandstand: () => I.sprite(8, 3, 92, (c, P) => {
      box(c, P, 0, 0, 0, 8, 0.2, 70, "#8a929c");
      for (let i = 5; i >= 0; i--) {            // back (high) rows first, so the front rows draw over them
        const y = 0.2 + (5 - i) * 0.45, z = 4 + i * 9;
        box(c, P, 0, y, 0, 8, 0.45, z + 3, i % 2 ? "#c9cdd2" : "#b9bec4");
        for (let k = 0; k < 16; k++) if (((k * 7 + i * 3) % 5) < 3) {
          const col = ["#c8443a", "#2f5d8c", "#e0b23b", "#3f7a4a", "#f2f0ea"][(k + i) % 5];
          box(c, P, 0.18 + k * 0.48, y + 0.1, z + 3, 0.24, 0.2, 9, col);
          box(c, P, 0.22 + k * 0.48, y + 0.14, z + 12, 0.16, 0.12, 5, "#e8b48a");
        }
      }
      for (const x of [0.1, 3.9, 7.8]) box(c, P, x, 0.05, 0, 0.1, 0.1, 74, "#5d6b78");
      poly(c, [P(-0.1, -0.1, 76), P(8.1, -0.1, 76), P(8.1, 1.6, 72), P(-0.1, 1.6, 72)], "#3d4852");
    }),
    raceTower: () => I.sprite(2, 2, 110, (c, P) => {
      box(c, P, 0.4, 0.4, 0, 1.2, 1.2, 64, "#d9dde2");
      box(c, P, 0, 0, 64, 2, 2, 26, "#3d4852");
      wall(c, P, 2.006, 0.15, 1.85, 68, 86, GLASS); wallR(c, P, 2.006, 0.15, 1.85, 68, 86, GLASS);
      flatRoof(c, P, 2, 2, 90, "#c8443a");
      box(c, P, 0.95, 0.95, 90, 0.1, 0.1, 16, "#3d4852");
    }),

    /* ---------------------------------------------------- dirt jumps on the trails (FRG.Maps.back, the logging road) */
    // a packed dirt mound you can hit from either way: a tyre rut over the top and a few stones
    jumpMound: () => I.sprite(1, 1, 22, (c, P) => {
      const [x, y] = P(0.5, 0.5, 0), snow = I.isSnow();
      const dome = () => { c.beginPath(); c.moveTo(x - 30, y + 1); c.bezierCurveTo(x - 23, y - 21, x + 23, y - 21, x + 30, y + 1); c.bezierCurveTo(x + 18, y + 11, x - 18, y + 11, x - 30, y + 1); c.closePath(); };
      dome(); c.fillStyle = "#7a5534"; c.fill();
      c.save(); dome(); c.clip();
      c.fillStyle = snow ? "#eef2f6" : "#9c714a"; c.beginPath(); c.ellipse(x - 4, y - 7, 20, 7, -0.1, 0, 7); c.fill();
      c.fillStyle = snow ? "#d6dee8" : "#6a4a2e"; c.beginPath(); c.ellipse(x + 14, y + 3, 14, 8, 0, 0, 7); c.fill();
      c.restore();
      c.strokeStyle = snow ? "rgba(140,150,165,.6)" : "rgba(70,45,25,.55)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 23, y - 3); c.quadraticCurveTo(x, y - 16, x + 23, y - 3); c.stroke();
      c.fillStyle = "#8f8a80"; for (const [dx, dy] of [[-17, 4], [11, 6], [19, -1]]) { c.beginPath(); c.ellipse(x + dx, y + dy, 2.4, 1.6, 0, 0, 7); c.fill(); }
    }),
    // a log laid across the trail (along y) with dirt banked up on both sides, so it works from either way
    logJump: () => I.sprite(1, 1, 22, (c, P) => {
      const snow = I.isSnow(), top = snow ? "#eef2f6" : "#9a7048", top2 = snow ? "#e1e7ee" : "#86603c";
      poly(c, [P(0.02, 0.1, 0), P(0.5, 0.1, 9), P(0.5, 0.9, 9), P(0.02, 0.9, 0)], top);
      const R = 5.5, a = P(0.5, 0.02, 7 + R * 0.4), b = P(0.5, 0.98, 7 + R * 0.4);
      c.lineCap = "butt"; c.strokeStyle = "#5e3f28"; c.lineWidth = R * 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      c.strokeStyle = "#7d5838"; c.lineWidth = R * 0.8; c.beginPath(); c.moveTo(a[0], a[1] - R * 0.5); c.lineTo(b[0], b[1] - R * 0.5); c.stroke();
      c.fillStyle = "#d9b98a"; c.beginPath(); c.ellipse(b[0], b[1], R * 0.62, R, 0.5, 0, 7); c.fill();
      poly(c, [P(0.5, 0.1, 9), P(0.98, 0.1, 0), P(0.98, 0.9, 0), P(0.5, 0.9, 9)], top2);
      poly(c, [P(0.02, 0.9, 0), P(0.5, 0.9, 9), P(0.98, 0.9, 0)], snow ? "#cfd8e2" : "#6e4e30");
      c.strokeStyle = snow ? "rgba(140,150,165,.5)" : "rgba(60,40,22,.45)"; c.lineWidth = 1.5;
      for (const y of [0.35, 0.65]) { const p = P(0.98, y, 0), q = P(0.5, y, 9); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
    })
  });

})();
