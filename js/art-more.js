window.FRG = window.FRG || {};

/**
 * More isometric sprites, added to FRG.Art: the inside of the garage, the city's buildings, the bus stop,
 * the bicycle, and riders. Same rules as art.js: drawn once in code, cached, flat colours with simple shade.
 *   FRG.Art.rider(look)  frames of a person on the bicycle: { front: [3], back: [3] }
 */
(function () {
  const I = FRG.Iso, A = FRG.Art, M = A.MAKERS;
  const { box, roof, flatRoof, wall, wallR, wallText, poly, shade } = I;
  const { windowsL, windowsR, door, lightAt, vehicle, wheels, blob, cone, FONT, GLASS, DARK } = A.h;

  function car(col) { return () => I.sprite(2, 1, 36, (c, P) => vehicle(c, P, col, false)); }
  // a flat sign standing on the ground, facing the viewer's left
  function bigSign(c, P, x, y, z, w, text, bg, fg, size) {
    wall(c, P, y, x - w / 2, x + w / 2, z, z + 14, bg);
    wallText(c, P, x, y + 0.002, z + 7, text, FONT(size || 9), fg);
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
      wall(c, P, 0.55, 0.6, 1.4, 4, 13, "#f6d58e"); wallText(c, P, 1, 0.552, 8.5, "ROAD CLOSED", FONT(5.5), "#1f2328");
    }),

    /* ---------------------------------------------------- inside the garage */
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
      wallText(c, P, 4, 5.016, 81, "TRADES COLLEGE", FONT(11), "#f6d58e");
      lightAt("college", P, 4, 5.2, 30, 56);
    }),
    terminal: () => I.sprite(5, 3, 80, (c, P) => {
      box(c, P, 0, 0, 0, 5, 3, 40, "#d9d2c2");
      windowsL(c, P, 3.006, [[0.3, 2.2], [2.8, 4.7]], 6, 32, null);
      door(c, P, 3.008, 2.25, 2.75, 32, "#2f5d8c");
      flatRoof(c, P, 5, 3, 40, "#8a929c");
      poly(c, [P(-0.2, 3, 44), P(5.2, 3, 44), P(5.2, 3.9, 38), P(-0.2, 3.9, 38)], "#2f5d8c");   // canopy
      wall(c, P, 3.01, 1.2, 3.8, 42, 52, "#2f5d8c"); wallText(c, P, 2.5, 3.012, 47, "BUS TERMINAL", FONT(8), "#f4efe4");
      lightAt("terminal", P, 2.5, 3.5, 34, 50);
    }),
    dealer: () => I.sprite(6, 4, 80, (c, P) => {
      box(c, P, 0, 0, 0, 6, 4, 46, "#e9edf0");
      wall(c, P, 4.006, 0.2, 5.8, 0, 38, GLASS);
      for (let k = 1; k < 6; k++) wall(c, P, 4.008, k - 0.02, k + 0.02, 0, 38, "#e9edf0");
      windowsR(c, P, 6.005, [[0.3, 3.7]], 4, 38, null);
      flatRoof(c, P, 6, 4, 46, "#c9cdd2");
      box(c, P, 0, 3.8, 46, 6, 0.2, 12, "#c8553d");
      wallText(c, P, 3, 4.002, 52, "VALLEY MOTORS", FONT(10), "#f4efe4");
      lightAt("dealer", P, 1.5, 4.2, 20, 48); lightAt("dealer", P, 4.5, 4.2, 20, 48);
    }),
    dieselShop: () => I.sprite(6, 4, 100, (c, P) => {
      box(c, P, 0, 0, 0, 6, 4, 62, "#5d6b78");
      for (const [a, b] of [[0.3, 2.3], [2.7, 4.7]]) { wall(c, P, 4.006, a, b, 0, 50, "#b9b4a8"); for (let z = 6; z < 50; z += 8) wall(c, P, 4.008, a, b, z, z + 2, "#8f8a80"); }
      door(c, P, 4.006, 5.1, 5.6, 36, "#f6d58e");
      flatRoof(c, P, 6, 4, 62, "#3d4852");
      wall(c, P, 4.01, 0.4, 5.6, 52, 60, "#f6d58e");
      wallText(c, P, 3, 4.012, 56, "MERCER DIESEL & HEAVY", FONT(8), "#1f2328");
      lightAt("dieselShop", P, 5.35, 4.2, 40, 34);
    }),
    warehouse: () => I.sprite(5, 4, 90, (c, P) => {
      box(c, P, 0, 0, 0, 5, 4, 56, "#8a929c");
      for (let k = 0.25; k < 5; k += 0.25) wall(c, P, 4.004, k, k + 0.03, 0, 56, "#7a828c");
      wall(c, P, 4.006, 0.5, 2.5, 0, 40, "#5d636b"); door(c, P, 4.006, 3.5, 4, 32, "#e0a23b");
      flatRoof(c, P, 5, 4, 56, "#6b737c");
      wall(c, P, 4.01, 0.4, 4.6, 44, 53, "#e0a23b"); wallText(c, P, 2.5, 4.012, 48.5, "PARTS WAREHOUSE", FONT(8), "#1f2328");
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
    tractor: () => I.sprite(2, 1, 50, (c, P) => {
      box(c, P, 0.1, 0.25, 12, 1.2, 0.5, 14, "#2f7d4a");
      box(c, P, 1.1, 0.2, 10, 0.8, 0.6, 30, "#2f7d4a"); wall(c, P, 0.802, 1.15, 1.85, 24, 38, GLASS);
      box(c, P, 0.3, 0.35, 26, 0.1, 0.1, 12, DARK);
      for (const [x, r] of [[0.4, 7], [1.5, 12]]) { const [a, b] = P(x, 0.85, r); c.fillStyle = "#22262b"; c.beginPath(); c.ellipse(a, b, r * 0.8, r, 0, 0, 7); c.fill(); c.fillStyle = "#e0a23b"; c.beginPath(); c.ellipse(a, b, r * 0.3, r * 0.38, 0, 0, 7); c.fill(); }
    })
  });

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

  /* ---------------------------------------------------- a person riding the bicycle */
  const rcache = {};
  A.rider = function (look) {
    const k = JSON.stringify(look || {});
    if (rcache[k]) return rcache[k];
    const base = A.person(look);
    const make = (back, f) => {
      const cv = document.createElement("canvas"); cv.width = 44; cv.height = 56;
      const c = cv.getContext("2d");
      c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(22, 51, 17, 4, 0, 0, 7); c.fill();
      // wheels on a diagonal: down-right when riding toward the camera, up-right when riding away
      const wA = back ? [10, 50] : [10, 44], wB = back ? [34, 44] : [34, 50];
      const drawWheels = () => { c.strokeStyle = "#22262b"; c.lineWidth = 2.5; for (const [a, b] of [wA, wB]) { c.beginPath(); c.ellipse(a, b, 6.5, 5.5, 0, 0, 7); c.stroke(); } };
      const drawFrame = () => { c.strokeStyle = "#2f7d6d"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(wA[0], wA[1]); c.lineTo(22, 44); c.lineTo(wB[0], wB[1]); c.moveTo(22, 44); c.lineTo(20, 34); c.stroke(); };
      if (back) { drawWheels(); drawFrame(); }
      // the rider, sitting: torso and head from the walking frame, legs cut short
      const src = base[back ? "back" : "front"][0];
      c.drawImage(src, 0, 0, 28, 31, 8, 6, 28, 31);
      const pants = (look && look.pants) || "#2a3440";
      c.fillStyle = pants;
      const up = f === 1 ? 2 : f === 2 ? -2 : 0;
      c.beginPath(); c.roundRect(14, 35, 5, 9 - up, 2); c.fill(); c.beginPath(); c.roundRect(24, 35, 5, 9 + up, 2); c.fill();
      if (!back) { drawFrame(); drawWheels(); }
      return cv;
    };
    return (rcache[k] = { front: [0, 1, 2].map((f) => make(false, f)), back: [0, 1, 2].map((f) => make(true, f)) });
  };
})();
