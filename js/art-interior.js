window.FRG = window.FRG || {};

/**
 * Furniture and fittings for the insides of buildings (Phase 9), added to FRG.Art. Inside, 1 tile is about 1 metre.
 * Heights in px: a table 22, a counter 28, a chair seat 12 (back 28), a fridge 52, tall shelves 64. People are about
 * 40 px tall (FRG.People.K). Each sprite faces the viewer; "@y" turns one to run along y (FRG.Art.get).
 * Sized makers (counters, shelves, pews) make their key on first use: FRG.ArtIn.counter(3) -> "counter_3".
 */
FRG.ArtIn = (function () {
  const I = FRG.Iso, A = FRG.Art, M = A.MAKERS;
  const { box, wall, wallR, poly, shade } = I;
  const DARK = "#2a2f36", WOOD = "#a7743f", WOOD_D = "#7d5530", STEEL = "#8a929c", WHITE = "#eeeae0";
  const legs = (c, P, x, y, w, d, h, col) => { for (const [a, b] of [[x, y], [x + w - 0.07, y], [x, y + d - 0.07], [x + w - 0.07, y + d - 0.07]]) box(c, P, a, b, 0, 0.07, 0.07, h, col || DARK); };
  const make = (key, fn) => { if (!M[key]) M[key] = fn; return key; };

  Object.assign(M, {
    tableSq: () => I.sprite(1, 1, 30, (c, P) => { legs(c, P, 0.15, 0.15, 0.7, 0.7, 20, WOOD_D); box(c, P, 0.1, 0.1, 20, 0.8, 0.8, 3, WOOD); }),
    tableRound: () => I.sprite(1, 1, 30, (c, P) => {
      box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 20, DARK);
      const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; pts.push(P(0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42, 22)); } poly(c, pts, "#efe8d6");
    }),
    tableLong: () => I.sprite(2, 1, 30, (c, P) => { legs(c, P, 0.15, 0.15, 1.7, 0.7, 20, WOOD_D); box(c, P, 0.1, 0.1, 20, 1.8, 0.8, 3, WOOD); }),
    chair: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#c8553d"); box(c, P, 0.28, 0.28, 13, 0.44, 0.06, 15, "#c8553d"); }),
    chairB: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#3f6e8c"); box(c, P, 0.28, 0.28, 13, 0.06, 0.44, 15, "#3f6e8c"); }),
    stool: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.46, 0.46, 0, 0.08, 0.08, 18, STEEL); box(c, P, 0.3, 0.3, 18, 0.4, 0.4, 3, "#c8553d"); }),
    sofa: () => I.sprite(2, 1, 34, (c, P) => {
      box(c, P, 0.1, 0.15, 0, 1.8, 0.75, 10, "#5a7d8c"); box(c, P, 0.1, 0.1, 10, 1.8, 0.2, 14, "#4e6f7d");
      box(c, P, 0.05, 0.15, 0, 0.18, 0.75, 16, "#4e6f7d"); box(c, P, 1.77, 0.15, 0, 0.18, 0.75, 16, "#4e6f7d");
      box(c, P, 0.3, 0.35, 10, 0.65, 0.5, 3, "#6b8e9c"); box(c, P, 1.05, 0.35, 10, 0.65, 0.5, 3, "#6b8e9c");
    }),
    armchair: () => I.sprite(1, 1, 34, (c, P) => {
      box(c, P, 0.12, 0.15, 0, 0.76, 0.72, 10, "#8c5a44"); box(c, P, 0.12, 0.12, 10, 0.76, 0.2, 14, "#7a4d3a");
      box(c, P, 0.08, 0.15, 0, 0.14, 0.72, 16, "#7a4d3a"); box(c, P, 0.8, 0.15, 0, 0.14, 0.72, 16, "#7a4d3a");
    }),
    bed: () => I.sprite(2, 1, 32, (c, P) => {
      box(c, P, 0.05, 0.05, 0, 0.12, 0.9, 24, WOOD_D);
      box(c, P, 0.1, 0.1, 0, 1.85, 0.8, 10, WOOD); box(c, P, 0.15, 0.12, 10, 1.75, 0.76, 4, WHITE);
      box(c, P, 0.2, 0.2, 14, 0.4, 0.6, 3, "#f8f5ee"); box(c, P, 0.7, 0.1, 13, 1.25, 0.8, 3, "#2f5d8c");
    }),
    tv: () => I.sprite(1, 1, 44, (c, P) => { box(c, P, 0.15, 0.3, 0, 0.7, 0.4, 14, WOOD_D); box(c, P, 0.2, 0.45, 14, 0.6, 0.08, 22, DARK); wall(c, P, 0.531, 0.24, 0.76, 17, 34, "#30465a"); }),
    fridge: () => I.sprite(1, 1, 60, (c, P) => { box(c, P, 0.1, 0.1, 0, 0.8, 0.75, 52, "#e8e6e0"); wall(c, P, 0.853, 0.12, 0.88, 34, 35, "#b9b6ae"); wall(c, P, 0.853, 0.75, 0.8, 38, 46, STEEL); wall(c, P, 0.853, 0.75, 0.8, 14, 28, STEEL); }),
    stove: () => I.sprite(1, 1, 36, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 0.8, 0.75, 28, "#e8e6e0"); wall(c, P, 0.853, 0.2, 0.8, 6, 20, DARK);
      for (const [a, b] of [[0.3, 0.3], [0.65, 0.3], [0.3, 0.6], [0.65, 0.6]]) box(c, P, a - 0.1, b - 0.1, 28, 0.2, 0.2, 1, "#3d4852");
    }),
    sink: () => I.sprite(1, 1, 40, (c, P) => { box(c, P, 0, 0.1, 0, 1, 0.75, 28, "#d9cfb8"); box(c, P, 0.2, 0.25, 28, 0.6, 0.45, 1, "#a8b4bf"); box(c, P, 0.48, 0.12, 28, 0.06, 0.06, 9, STEEL); }),
    bookshelf: () => I.sprite(1, 1, 70, (c, P) => {
      box(c, P, 0.05, 0.1, 0, 0.9, 0.4, 64, WOOD_D);
      const cols = ["#c8553d", "#2f5d8c", "#e0a23b", "#2f7d6d", "#7a4d3a", "#efe8d6"];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) wall(c, P, 0.505, 0.1 + k * 0.12, 0.2 + k * 0.12, 4 + r * 15, 14 + r * 15 - (k % 3), cols[(k + r * 2) % 6]);
    }),
    plant: () => I.sprite(1, 1, 44, (c, P) => {
      box(c, P, 0.35, 0.35, 0, 0.3, 0.3, 10, "#b0705a");
      c.fillStyle = "#3e8a3a"; for (const [a, b, r] of [[0, -22, 9], [-6, -16, 7], [7, -17, 7], [0, -30, 6]]) { const [x, y] = P(0.5, 0.5, 10); c.beginPath(); c.arc(x + a, y + b, r, 0, 7); c.fill(); }
    }),
    lampIn: () => I.sprite(1, 1, 60, (c, P) => { box(c, P, 0.4, 0.4, 0, 0.2, 0.2, 2, DARK); box(c, P, 0.48, 0.48, 2, 0.04, 0.04, 40, DARK); box(c, P, 0.35, 0.35, 42, 0.3, 0.3, 10, "#f6d58e"); }),
    schoolDesk: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.2, 0.15, 0.6, 0.4, 18, STEEL); box(c, P, 0.15, 0.1, 18, 0.7, 0.5, 2, "#d9b47a"); legs(c, P, 0.3, 0.62, 0.4, 0.3, 10, STEEL); box(c, P, 0.28, 0.6, 10, 0.44, 0.34, 2, "#3f6e8c"); box(c, P, 0.28, 0.9, 12, 0.44, 0.05, 12, "#3f6e8c"); }),
    lockers: () => I.sprite(2, 1, 60, (c, P) => { box(c, P, 0, 0.1, 0, 2, 0.5, 54, "#3f6e8c"); for (let k = 1; k < 5; k++) wall(c, P, 0.605, k * 0.4 - 0.01, k * 0.4 + 0.01, 0, 54, "#2f5466"); for (let k = 0; k < 5; k++) wall(c, P, 0.606, k * 0.4 + 0.1, k * 0.4 + 0.3, 40, 44, "#2f5466"); }),
    pew: () => I.sprite(3, 1, 34, (c, P) => { box(c, P, 0.05, 0.3, 0, 2.9, 0.4, 11, WOOD_D); box(c, P, 0.05, 0.25, 11, 2.9, 0.42, 2, WOOD); box(c, P, 0.05, 0.62, 11, 2.9, 0.08, 16, WOOD_D); box(c, P, 0, 0.25, 0, 0.08, 0.45, 20, WOOD_D); box(c, P, 2.92, 0.25, 0, 0.08, 0.45, 20, WOOD_D); }),
    altar: () => I.sprite(2, 1, 50, (c, P) => { box(c, P, 0.1, 0.15, 0, 1.8, 0.7, 26, "#efe8d6"); box(c, P, 0.05, 0.1, 26, 1.9, 0.8, 3, "#c9a96a"); box(c, P, 0.9, 0.45, 29, 0.06, 0.06, 14, "#e0b23b"); box(c, P, 0.3, 0.4, 29, 0.08, 0.08, 9, "#f8f5ee"); box(c, P, 1.6, 0.4, 29, 0.08, 0.08, 9, "#f8f5ee"); }),
    bleachersIn: () => I.sprite(3, 2, 40, (c, P) => { for (let k = 0; k < 3; k++) box(c, P, 0, k * 0.6, 0, 3, 0.6, 30 - k * 10, k % 2 ? "#8a929c" : "#9aa1a8"); }),
    computer: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.1, 0.15, 0.8, 0.7, 20, STEEL); box(c, P, 0.05, 0.1, 20, 0.9, 0.8, 2, "#e8e6e0"); box(c, P, 0.3, 0.3, 22, 0.4, 0.06, 16, DARK); wall(c, P, 0.361, 0.33, 0.67, 25, 36, "#4f7fa6"); box(c, P, 0.3, 0.5, 22, 0.4, 0.2, 1, "#c9ced3"); }),
    waterCooler: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.3, 0.3, 0, 0.4, 0.4, 26, "#e8e6e0"); box(c, P, 0.33, 0.33, 26, 0.34, 0.34, 16, "#9fc6d6"); }),
    hoseRack: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.2, 0.1, 0, 0.6, 0.2, 44, "#8c2f2f"); for (let k = 0; k < 4; k++) box(c, P, 0.15, 0.25, 8 + k * 9, 0.7, 0.3, 6, "#e0b23b"); }),
    gearRack: () => I.sprite(2, 1, 56, (c, P) => { box(c, P, 0, 0.1, 0, 2, 0.15, 50, STEEL); for (let k = 0; k < 4; k++) { box(c, P, 0.15 + k * 0.47, 0.25, 12, 0.36, 0.25, 26, "#c9a24a"); box(c, P, 0.2 + k * 0.47, 0.28, 40, 0.26, 0.22, 8, k % 2 ? "#c8553d" : DARK); box(c, P, 0.18 + k * 0.47, 0.3, 0, 0.3, 0.2, 8, DARK); } }),
    register: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.25, 0.3, 0, 0.5, 0.4, 8, DARK); box(c, P, 0.3, 0.35, 8, 0.4, 0.1, 6, "#4f7fa6"); }),
    pieCase: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.1, 0.15, 0, 0.8, 0.7, 26, "#e8e6e0"); box(c, P, 0.12, 0.17, 26, 0.76, 0.66, 16, "rgba(190,225,240,.55)"); for (const z of [28, 35]) box(c, P, 0.3, 0.35, z, 0.4, 0.3, 3, "#d9a453"); }),
    coffeeMaker: () => I.sprite(1, 1, 40, (c, P) => { box(c, P, 0.25, 0.3, 0, 0.45, 0.4, 20, DARK); box(c, P, 0.33, 0.36, 4, 0.22, 0.22, 8, "#7a4d3a"); }),
    crate: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.12, 0.12, 0, 0.76, 0.76, 22, "#c9a46a"); wall(c, P, 0.882, 0.15, 0.85, 10, 12, "#a5844f"); }),
    tireStack: () => I.sprite(1, 1, 40, (c, P) => { for (let k = 0; k < 4; k++) box(c, P, 0.2, 0.2, k * 8, 0.6, 0.6, 7, k % 2 ? "#2a2a2e" : "#33343a"); }),
    dynoRollers: () => I.sprite(2, 3, 20, (c, P) => { box(c, P, 0.1, 0.2, 0, 1.8, 2.6, 4, "#4c525a"); for (const y of [0.6, 2.2]) box(c, P, 0.3, y - 0.18, 4, 1.4, 0.36, 4, "#c9ced3"); }),
    spiralStair: () => I.sprite(2, 2, 110, (c, P) => {
      box(c, P, 0.92, 0.92, 0, 0.16, 0.16, 104, STEEL);
      for (let k = 0; k < 14; k++) { const a = k * 0.55, x = 1 + Math.cos(a) * 0.55, y = 1 + Math.sin(a) * 0.55; box(c, P, x - 0.25, y - 0.25, 6 + k * 7, 0.5, 0.5, 2, "#9aa1a8"); }
    }),
    lens: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.3, 0.3, 0, 0.4, 0.4, 16, "#3d4852"); box(c, P, 0.2, 0.2, 16, 0.6, 0.6, 22, "rgba(246,213,142,.85)"); box(c, P, 0.25, 0.25, 38, 0.5, 0.5, 4, "#8c2f2f"); }),
    rope: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.1, 0.1, 0, 0.06, 0.06, 18, "#c9a24a"); box(c, P, 0.84, 0.1, 0, 0.06, 0.06, 18, "#c9a24a"); box(c, P, 0.12, 0.12, 15, 0.76, 0.03, 2, "#8c2f2f"); }),
    podium: () => I.sprite(1, 1, 40, (c, P) => { box(c, P, 0.25, 0.25, 0, 0.5, 0.45, 28, WOOD); box(c, P, 0.22, 0.2, 28, 0.56, 0.5, 3, WOOD_D); }),
    flagIn: () => I.sprite(1, 1, 76, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 70, "#c9a24a"); wall(c, P, 0.5, 0.55, 1.05, 44, 66, "#c8553d"); wall(c, P, 0.501, 0.7, 0.9, 49, 61, "#f8f5ee"); }),
    engineDisplay: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.2, 0.2, 0.6, 0.6, 14, "#c8553d"); box(c, P, 0.2, 0.25, 14, 0.6, 0.5, 14, "#6b737c"); box(c, P, 0.3, 0.3, 28, 0.4, 0.4, 7, "#3d4852"); })
  });

  // sized pieces (made once per size)
  const counter = (n, col, top) => make(`counter_${n}_${col || ""}`, () => I.sprite(n, 1, 40, (c, P) => { box(c, P, 0, 0.15, 0, n, 0.7, 26, col || "#8c5a44"); box(c, P, -0.02, 0.1, 26, n + 0.04, 0.8, 3, top || "#d9cfb8"); }));
  const shelf = (n, col) => make(`shelf_${n}_${col || ""}`, () => I.sprite(n, 1, 72, (c, P) => {
    for (const x of [0.03, n - 0.09]) box(c, P, x, 0.15, 0, 0.06, 0.6, 64, col || "#6b737c");
    for (const z of [3, 22, 41, 60]) box(c, P, 0.03, 0.15, z, n - 0.06, 0.6, 3, col || "#8a929c");
    const cols = ["#c8553d", "#e0a23b", "#3f6e8c", "#2f7d6d", "#efe8d6", "#7a4d3a"];
    for (let k = 0; k < n * 6; k++) { const z = [6, 25, 44][k % 3], x = 0.1 + ((k * 0.37) % (n - 0.4)); box(c, P, x, 0.25, z, 0.28, 0.35, 8 + (k % 3) * 3, cols[k % 6]); }
  }));
  const booksRow = (n) => make(`books_${n}`, () => I.sprite(n, 1, 72, (c, P) => {
    box(c, P, 0, 0.2, 0, n, 0.5, 64, "#7d5530");
    const cols = ["#c8553d", "#2f5d8c", "#e0a23b", "#2f7d6d", "#7a4d3a", "#efe8d6"];
    for (let r = 0; r < 4; r++) for (let k = 0; k < n * 8; k++) wall(c, P, 0.705, k * 0.125 + 0.02, k * 0.125 + 0.11, 4 + r * 15, 14 + r * 15 - (k % 3), cols[(k * 7 + r * 3) % 6]);
  }));
  const booth = () => make("booth", () => I.sprite(2, 2, 40, (c, P) => {
    box(c, P, 0.1, 0.05, 0, 1.8, 0.45, 12, "#c8553d"); box(c, P, 0.1, 0.05, 12, 1.8, 0.12, 16, "#b0402c");
    box(c, P, 0.95, 0.65, 0, 0.1, 0.1, 22, DARK); box(c, P, 0.25, 0.6, 22, 1.5, 0.75, 3, "#efe8d6");
    box(c, P, 0.1, 1.5, 0, 1.8, 0.45, 12, "#c8553d"); box(c, P, 0.1, 1.83, 12, 1.8, 0.12, 16, "#b0402c");
  }));
  // a low wall for the cut-away front of a room, and a door post
  const lowWall = (len, alongY, col, top) => make(`iwall_${len}_${alongY ? "y" : "x"}_${col}`, () => I.sprite(alongY ? 0.25 : len, alongY ? len : 0.25, 22, (c, P) => {
    box(c, P, 0, 0, 0, alongY ? 0.25 : len, alongY ? len : 0.25, 16, col);
    box(c, P, 0, 0, 16, alongY ? 0.25 : len, alongY ? len : 0.25, 3, top || shade(col, 0.8));
  }, { noShadow: true }));
  const post = (col) => make(`ipost_${col}`, () => I.sprite(0.3, 0.3, 34, (c, P) => box(c, P, 0, 0, 0, 0.3, 0.3, 30, col), { noShadow: true }));

  return { counter, shelf, booksRow, booth, lowWall, post };
})();
