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

  // an armchair (n = 1) or sofa (n = 2): a back the full width, arms in front of it, the seat between the arms.
  // Built in (a = across, b = back to front) and turned to face S/E/N/W; drawn far to near so no part paints over a nearer one.
  const SOFA = ["#5a7d8c", "#4e6f7d", "#6b8e9c"], ARM = ["#8c5a44", "#7a4d3a", "#9c6a52"];
  function seat(n, face, cols) {
    const [cSeat, cFrame, cCush] = cols, along = face === "S" || face === "N";
    return () => I.sprite(along ? n : 1, along ? 1 : n, 34, (c, P) => {
      const W = n, a0 = 0.06, a1 = W - 0.06, b0 = 0.1, bk = 0.3, b1 = 0.9, arm = 0.16;
      // (a, b) rectangle -> (x, y, w, d) for this facing; b runs from the back (b0) to the front (b1)
      const R = (pa, pb, wa, db) => face === "S" ? [pa, pb, wa, db] : face === "N" ? [pa, 1 - pb - db, wa, db]
        : face === "E" ? [pb, pa, db, wa] : [1 - pb - db, pa, db, wa];
      const B = (pa, pb, wa, db, z, h, col) => { const [x, y, w, d] = R(pa, pb, wa, db); box(c, P, x, y, z, w, d, h, col); };
      const back = () => B(a0, b0, a1 - a0, bk - b0, 0, 25, cFrame);
      // arm 0 is at small a: far for S, N (small x) and for E, W (small y)
      const armAt = (k) => B(k ? a1 - arm : a0, bk, arm, b1 - bk, 0, 16, cFrame);
      const cushions = () => { B(a0 + arm, bk, a1 - a0 - 2 * arm, b1 - bk, 0, 10, cSeat);
        const nc = Math.max(1, Math.round(n)), cw = (a1 - a0 - 2 * arm) / nc; for (let k = 0; k < nc; k++) B(a0 + arm + k * cw + 0.04, bk + 0.04, cw - 0.08, b1 - bk - 0.1, 10, 3, cCush); };
      if (face === "S" || face === "E") { back(); armAt(0); cushions(); armAt(1); }
      else { armAt(0); cushions(); armAt(1); back(); }
    });
  }

  Object.assign(M, {
    // ---- things that make one house different from the next (Phase 11)
    fireplace: () => I.sprite(2, 1, 70, (c, P) => {
      box(c, P, 0.1, 0.05, 0, 1.8, 0.45, 40, "#a8604a");                                    // the brick front
      for (let z = 6; z < 40; z += 6) wall(c, P, 0.505, 0.1, 1.9, z, z + 0.7, "rgba(0,0,0,.12)");
      wall(c, P, 0.506, 0.55, 1.45, 2, 22, "#2a2522"); wall(c, P, 0.507, 0.7, 1.3, 3, 10, "#e0822f"); wall(c, P, 0.508, 0.85, 1.15, 3, 15, "#f3c24a");
      box(c, P, 0.0, 0.0, 40, 2, 0.55, 4, WOOD_D);                                         // the mantel
      box(c, P, 0.3, 0.15, 44, 0.12, 0.12, 9, "#c9a24a"); box(c, P, 1.5, 0.15, 44, 0.25, 0.1, 12, "#5a7d8c");
    }),
    piano: () => I.sprite(2, 1, 56, (c, P) => {
      box(c, P, 0.1, 0.05, 0, 1.8, 0.5, 46, "#2a2522");
      box(c, P, 0.1, 0.55, 22, 1.8, 0.22, 4, "#2a2522"); wall(c, P, 0.771, 0.15, 1.85, 24, 26, "#f4f1ea");
      for (let k = 0; k < 14; k++) wall(c, P, 0.772, 0.2 + k * 0.12, 0.25 + k * 0.12, 24.8, 26, "#1a1a1a");
    }),
    fishTank: () => I.sprite(1, 1, 50, (c, P) => {
      box(c, P, 0.1, 0.25, 0, 0.8, 0.5, 20, WOOD_D);
      box(c, P, 0.12, 0.27, 20, 0.76, 0.46, 18, "rgba(120,190,220,.75)");
      wall(c, P, 0.731, 0.3, 0.4, 26, 28, "#e0822f"); wall(c, P, 0.731, 0.6, 0.68, 30, 32, "#e9c84a"); wall(c, P, 0.731, 0.2, 0.8, 20, 22, "#c9b48a");
    }),
    heatPumpIn: () => I.sprite(2, 1, 70, (c, P) => { box(c, P, 0.2, 0.02, 48, 1.6, 0.25, 12, "#f4f2ee"); wall(c, P, 0.271, 0.3, 1.7, 49, 51, "#c9ced3"); }, { noShadow: true }),
    washer: () => I.sprite(1, 1, 40, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 0.8, 0.75, 30, "#eeeae0");
      const [x, y] = P(0.5, 0.853, 15); c.fillStyle = "#9aa1a8"; c.beginPath(); c.ellipse(x - 1, y, 8, 8.5, 0, 0, 7); c.fill(); c.fillStyle = "#c9dbe4"; c.beginPath(); c.ellipse(x - 1, y, 5.5, 6, 0, 0, 7); c.fill();
    }),
    toyBox: () => I.sprite(1, 1, 26, (c, P) => { box(c, P, 0.15, 0.2, 0, 0.7, 0.55, 12, "#e0a23b"); box(c, P, 0.3, 0.3, 12, 0.22, 0.22, 6, "#c8553d"); box(c, P, 0.55, 0.4, 12, 0.18, 0.18, 9, "#2f7d6d"); }),
    bikeIn: () => I.sprite(2, 1, 34, (c, P) => {
      const wheel = (x) => { c.strokeStyle = "#22262b"; c.lineWidth = 2.2; c.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2, q = P(x + Math.cos(a) * 0.28, 0.5, 9 + Math.sin(a) * 9); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); };
      wheel(0.45); wheel(1.55);
      c.strokeStyle = "#c8553d"; c.lineWidth = 2.4; c.beginPath(); for (const [x, z] of [[0.45, 9], [0.95, 9], [1.35, 22], [0.8, 22], [0.45, 9]]) { const q = P(x, 0.5, z); c.lineTo(q[0], q[1]); } c.stroke();
      c.beginPath(); { const a = P(1.35, 0.5, 22), b = P(1.55, 0.5, 9), d = P(1.3, 0.5, 27); c.moveTo(b[0], b[1]); c.lineTo(a[0], a[1]); c.lineTo(d[0], d[1]); } c.stroke();
      box(c, P, 0.72, 0.42, 24, 0.22, 0.16, 2, "#22262b");
    }),
    rods: () => I.sprite(1, 1, 70, (c, P) => {
      c.strokeStyle = "#3d4852"; c.lineWidth = 1.4; for (const [x, t] of [[0.2, 0.05], [0.4, 0.15], [0.6, 0.08]]) { const a = P(x, 0.3, 2), b = P(x + t, 0.08, 66); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      box(c, P, 0.1, 0.2, 0, 0.7, 0.3, 6, WOOD_D);
    }),
    outboardIn: () => I.sprite(1, 1, 60, (c, P) => {
      box(c, P, 0.2, 0.2, 0, 0.6, 0.6, 16, STEEL);                                          // the stand
      box(c, P, 0.42, 0.45, 16, 0.14, 0.14, 20, "#3d4852");                                 // the leg
      box(c, P, 0.3, 0.3, 34, 0.42, 0.4, 16, "#e9edf0"); box(c, P, 0.32, 0.32, 48, 0.38, 0.36, 3, "#c8553d");
    }),
    snowblowerIn: () => I.sprite(1, 1, 40, (c, P) => {
      box(c, P, 0.1, 0.45, 0, 0.8, 0.45, 14, "#c8553d"); box(c, P, 0.3, 0.2, 14, 0.4, 0.4, 12, "#3d4852");
      c.strokeStyle = "#22262b"; c.lineWidth = 2; { const a = P(0.3, 0.1, 18), b = P(0.25, 0.0, 34), d = P(0.75, 0.0, 34); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
    }),
    knitting: () => I.sprite(1, 1, 20, (c, P) => { box(c, P, 0.25, 0.25, 0, 0.5, 0.5, 10, "#b98a4e"); for (const [x, y, col] of [[0.4, 0.4, "#c8553d"], [0.6, 0.45, "#5a7d8c"], [0.48, 0.6, "#e9c84a"]]) { const [a, b] = P(x, y, 12); c.fillStyle = col; c.beginPath(); c.arc(a, b, 3.5, 0, 7); c.fill(); } }),
    deskHome: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.1, 0.15, 0.8, 0.6, 20, WOOD_D); box(c, P, 0.05, 0.1, 20, 0.9, 0.7, 2, WOOD); box(c, P, 0.3, 0.2, 22, 0.4, 0.06, 14, DARK); wall(c, P, 0.261, 0.33, 0.67, 24, 34, "#4f7fa6"); }),
    tableSq: () => I.sprite(1, 1, 30, (c, P) => { legs(c, P, 0.15, 0.15, 0.7, 0.7, 20, WOOD_D); box(c, P, 0.1, 0.1, 20, 0.8, 0.8, 3, WOOD); }),
    tableRound: () => I.sprite(1, 1, 30, (c, P) => {
      box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 20, DARK);
      const pts = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; pts.push(P(0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42, 22)); } poly(c, pts, "#efe8d6");
    }),
    tableLong: () => I.sprite(2, 1, 30, (c, P) => { legs(c, P, 0.15, 0.15, 1.7, 0.7, 20, WOOD_D); box(c, P, 0.1, 0.1, 20, 1.8, 0.8, 3, WOOD); }),
    chair: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#c8553d"); box(c, P, 0.28, 0.28, 13, 0.44, 0.06, 15, "#c8553d"); }),
    chairB: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#3f6e8c"); box(c, P, 0.28, 0.28, 13, 0.06, 0.44, 15, "#3f6e8c"); }),
    // the same chairs turned round: chairN faces -y (its back on the near side), chairW faces -x
    chairN: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#c8553d"); box(c, P, 0.28, 0.66, 13, 0.44, 0.06, 15, "#c8553d"); }),
    chairW: () => I.sprite(1, 1, 34, (c, P) => { legs(c, P, 0.3, 0.3, 0.4, 0.4, 11, DARK); box(c, P, 0.28, 0.28, 11, 0.44, 0.44, 2, "#3f6e8c"); box(c, P, 0.66, 0.28, 13, 0.06, 0.44, 15, "#3f6e8c"); }),
    stool: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.46, 0.46, 0, 0.08, 0.08, 18, STEEL); box(c, P, 0.3, 0.3, 18, 0.4, 0.4, 3, "#c8553d"); }),
    // seats in four facings (S: toward +y, E: toward +x, N: toward -y, W: toward -x), n places wide; see seat() below
    sofa: seat(2, "S", SOFA), sofaE: seat(2, "E", SOFA), sofaN: seat(2, "N", SOFA), sofaW: seat(2, "W", SOFA),
    armchair: seat(1, "S", ARM), armchairE: seat(1, "E", ARM), armchairN: seat(1, "N", ARM), armchairW: seat(1, "W", ARM),
    bed: () => I.sprite(2, 1, 32, (c, P) => {
      box(c, P, 0.05, 0.05, 0, 0.12, 0.9, 24, WOOD_D);
      box(c, P, 0.1, 0.1, 0, 1.85, 0.8, 10, WOOD); box(c, P, 0.15, 0.12, 10, 1.75, 0.76, 4, WHITE);
      box(c, P, 0.2, 0.2, 14, 0.4, 0.6, 3, "#f8f5ee"); box(c, P, 0.7, 0.1, 13, 1.25, 0.8, 3, "#2f5d8c");
    }),
    tv: () => I.sprite(1, 1, 44, (c, P) => { box(c, P, 0.15, 0.3, 0, 0.7, 0.4, 14, WOOD_D); box(c, P, 0.2, 0.45, 14, 0.6, 0.08, 22, DARK); wall(c, P, 0.531, 0.24, 0.76, 17, 34, "#30465a"); }),
    // a TV seen from behind (its screen faces -y); "tvN@y" faces -x
    tvN: () => I.sprite(1, 1, 44, (c, P) => { box(c, P, 0.15, 0.3, 0, 0.7, 0.4, 14, WOOD_D); box(c, P, 0.2, 0.45, 14, 0.6, 0.08, 22, DARK); box(c, P, 0.36, 0.53, 19, 0.28, 0.06, 12, "#3a4048"); }),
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
    // stands that face -y (toward a rink or court behind them): the low row in front of the play, rising away from it
    bleachersIn: () => I.sprite(3, 2, 40, (c, P) => { for (let k = 0; k < 3; k++) box(c, P, 0, k * 0.6, 0, 3, 0.6, 10 + k * 10, k % 2 ? "#8a929c" : "#9aa1a8"); }),
    computer: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.1, 0.15, 0.8, 0.7, 20, STEEL); box(c, P, 0.05, 0.1, 20, 0.9, 0.8, 2, "#e8e6e0"); box(c, P, 0.3, 0.3, 22, 0.4, 0.06, 16, DARK); wall(c, P, 0.361, 0.33, 0.67, 25, 36, "#4f7fa6"); box(c, P, 0.3, 0.5, 22, 0.4, 0.2, 1, "#c9ced3"); }),
    waterCooler: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.3, 0.3, 0, 0.4, 0.4, 26, "#e8e6e0"); box(c, P, 0.33, 0.33, 26, 0.34, 0.34, 16, "#9fc6d6"); }),
    // a computer desk seen from the visitor's side: the screen faces -y (staff behind a counter); "@y" faces -x
    computerN: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.1, 0.15, 0.8, 0.7, 20, STEEL); box(c, P, 0.05, 0.1, 20, 0.9, 0.8, 2, "#e8e6e0"); box(c, P, 0.3, 0.3, 22, 0.4, 0.2, 1, "#c9ced3"); box(c, P, 0.3, 0.6, 22, 0.4, 0.06, 16, DARK); box(c, P, 0.42, 0.66, 26, 0.16, 0.05, 7, "#3a4048"); }),
    hoseRack: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.2, 0.1, 0, 0.6, 0.2, 44, "#8c2f2f"); for (let k = 0; k < 4; k++) box(c, P, 0.15, 0.25, 8 + k * 9, 0.7, 0.3, 6, "#e0b23b"); }),
    gearRack: () => I.sprite(2, 1, 56, (c, P) => { box(c, P, 0, 0.1, 0, 2, 0.15, 50, STEEL); for (let k = 0; k < 4; k++) { box(c, P, 0.15 + k * 0.47, 0.25, 12, 0.36, 0.25, 26, "#c9a24a"); box(c, P, 0.2 + k * 0.47, 0.28, 40, 0.26, 0.22, 8, k % 2 ? "#c8553d" : DARK); box(c, P, 0.18 + k * 0.47, 0.3, 0, 0.3, 0.2, 8, DARK); } }),
    register: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.25, 0.3, 0, 0.5, 0.4, 8, DARK); box(c, P, 0.3, 0.35, 8, 0.4, 0.1, 6, "#4f7fa6"); }),
    pieCase: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.1, 0.15, 0, 0.8, 0.7, 26, "#e8e6e0"); box(c, P, 0.12, 0.17, 26, 0.76, 0.66, 16, "rgba(190,225,240,.55)"); for (const z of [28, 35]) box(c, P, 0.3, 0.35, z, 0.4, 0.3, 3, "#d9a453"); }),
    coffeeMaker: () => I.sprite(1, 1, 40, (c, P) => { box(c, P, 0.25, 0.3, 0, 0.45, 0.4, 20, DARK); box(c, P, 0.33, 0.36, 4, 0.22, 0.22, 8, "#7a4d3a"); }),
    crate: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.12, 0.12, 0, 0.76, 0.76, 22, "#c9a46a"); wall(c, P, 0.882, 0.15, 0.85, 10, 12, "#a5844f"); }),
    tireStack: () => I.sprite(1, 1, 40, (c, P) => FRG.Art.h.tireStack(c, P, 4)),
    // a rolling road: two pairs of steel rollers, as far apart as a car's wheels, set in a pit with yellow edges
    dynoRollers: () => I.sprite(2, 3, 20, (c, P) => {
      box(c, P, 0.1, 0.2, 0, 1.8, 2.6, 4, "#4c525a");
      for (const y of [0.7, 2.1]) { box(c, P, 0.12, y - 0.26, 0.5, 1.76, 0.52, 3, "#22262b"); box(c, P, 0.15, y - 0.2, 4, 1.7, 0.18, 2.5, "#c9ced3"); box(c, P, 0.15, y + 0.02, 4, 1.7, 0.18, 2.5, "#aeb4bb"); }
      for (const x of [0.1, 1.86]) box(c, P, x, 0.2, 4, 0.04, 2.6, 0.6, "#e0b23b");
    }),
    spiralStair: () => I.sprite(2, 2, 110, (c, P) => {
      box(c, P, 0.92, 0.92, 0, 0.16, 0.16, 104, STEEL);
      for (let k = 0; k < 14; k++) { const a = k * 0.55, x = 1 + Math.cos(a) * 0.55, y = 1 + Math.sin(a) * 0.55; box(c, P, x - 0.25, y - 0.25, 6 + k * 7, 0.5, 0.5, 2, "#9aa1a8"); }
    }),
    lens: () => I.sprite(1, 1, 50, (c, P) => { box(c, P, 0.3, 0.3, 0, 0.4, 0.4, 16, "#3d4852"); box(c, P, 0.2, 0.2, 16, 0.6, 0.6, 22, "rgba(246,213,142,.85)"); box(c, P, 0.25, 0.25, 38, 0.5, 0.5, 4, "#8c2f2f"); }),
    rope: () => I.sprite(1, 1, 30, (c, P) => { box(c, P, 0.1, 0.1, 0, 0.06, 0.06, 18, "#c9a24a"); box(c, P, 0.84, 0.1, 0, 0.06, 0.06, 18, "#c9a24a"); box(c, P, 0.12, 0.12, 15, 0.76, 0.03, 2, "#8c2f2f"); }),
    podium: () => I.sprite(1, 1, 40, (c, P) => { box(c, P, 0.25, 0.25, 0, 0.5, 0.45, 28, WOOD); box(c, P, 0.22, 0.2, 28, 0.56, 0.5, 3, WOOD_D); }),
    flagIn: () => I.sprite(1, 1, 76, (c, P) => { box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 70, "#c9a24a"); wall(c, P, 0.5, 0.55, 1.05, 44, 66, "#c8553d"); wall(c, P, 0.501, 0.7, 0.9, 49, 61, "#f8f5ee"); }),
    // the arena's ice resurfacer, along x with the driver at the front (x = 2): a battery machine (no exhaust indoors).
    // The blue snow tank on top, the conditioner (the blade box) at the back, the water towel trailing behind it.
    resurfacer: () => I.sprite(2, 1, 50, (c, P) => {
      for (const x of [0.5, 1.55]) I.disc(c, P, x, 0.1, 7, 7, "#15181b");
      box(c, P, 0.02, 0.1, 0, 0.16, 0.8, 4, "#5d6b78");                          // the water towel, on the ice
      box(c, P, 0.1, 0.08, 3, 0.26, 0.84, 12, "#8a929c");                        // the conditioner (blade inside)
      box(c, P, 0.3, 0.12, 5, 1.65, 0.76, 18, "#eeeae0");                        // the body
      wall(c, P, 0.885, 0.36, 1.9, 10, 13, "#2f5d8c");                           // a stripe
      box(c, P, 0.34, 0.14, 23, 1.0, 0.72, 16, "#3f6e8c");                       // the snow tank
      box(c, P, 0.34, 0.14, 39, 1.0, 0.72, 2, "#35607c");
      box(c, P, 1.45, 0.32, 23, 0.34, 0.36, 4, "#2a2f36"); box(c, P, 1.45, 0.32, 27, 0.08, 0.36, 10, "#2a2f36");   // the seat
      box(c, P, 1.86, 0.46, 23, 0.06, 0.08, 10, DARK); box(c, P, 1.78, 0.36, 33, 0.14, 0.28, 2, DARK);              // the wheel
      wall(c, P, 0.885, 0.5, 1.2, 15, 21, "#e0b23b");                            // the battery hatch
      for (const x of [0.5, 1.55]) { I.disc(c, P, x, 0.9, 7, 9, "#3a4048"); I.disc(c, P, x, 0.92, 7, 7, "#15181b"); I.disc(c, P, x, 0.93, 7, 3, "#8a929c"); }
    }),
    engineDisplay: () => I.sprite(1, 1, 44, (c, P) => { legs(c, P, 0.2, 0.2, 0.6, 0.6, 14, "#c8553d"); box(c, P, 0.2, 0.25, 14, 0.6, 0.5, 14, "#6b737c"); box(c, P, 0.3, 0.3, 28, 0.4, 0.4, 7, "#3d4852"); })
  });

  // sized pieces (made once per size)
  // a sofa or armchair in any size (n tiles wide: 1 armchair, 1.6 loveseat, 2 sofa, 2.6 big sofa), facing and colour
  const PALS = { blue: SOFA, rust: ARM, green: ["#5f7f4a", "#4f6b3d", "#6f8f5a"], mustard: ["#c9a24a", "#a8853a", "#d9b45a"],
    red: ["#a8483a", "#8c3a2f", "#b85a4a"], grey: ["#8a929c", "#6b737c", "#9aa1a8"], leather: ["#6b4430", "#523323", "#7d5238"],
    plum: ["#6a4a72", "#573b5e", "#7a5a82"], cream: ["#d9cfb8", "#b9ad94", "#e6dcc6"] };
  const sofa = (n, face, pal) => make(`sofa_${n}_${face}_${pal}`, seat(n, face, PALS[pal] || SOFA));
  const counter = (n, col, top) => make(`counter_${n}_${col || ""}`, () => I.sprite(n, 1, 40, (c, P) => { box(c, P, 0, 0.15, 0, n, 0.7, 26, col || "#8c5a44"); box(c, P, -0.02, 0.1, 26, n + 0.04, 0.8, 3, top || "#d9cfb8"); }));
  // store shelves. kind picks what's on them (each laid out with its own seed, so no two shelves look alike):
  //   boxes, oil (bottles and jugs), filters, belts (hanging loops), plugs (rows of small boxes), batteries, or mixed (default).
  //   label: a header board on top (only for shelves that face +y: "@y" would turn the words the wrong way).
  const rng = (seed) => { let x = (seed * 7919 + 13) % 233280; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };
  const BROWN = ["#c9a46a", "#b98a4e", "#d9b98a", "#a8834f"], BRAND = ["#c8553d", "#2f5d8c", "#e0a23b", "#2f7d6d", "#1f2328", "#7a2e35", "#efe8d6"];
  const LEVELS = [6, 25, 44];
  const STOCK = {
    boxes(c, P, n, r, levels) {
      for (const z of levels || LEVELS) for (let x = 0.12; x < n - 0.25;) {
        const w = 0.22 + r() * 0.34; if (r() < 0.12) { x += w; continue; }
        const ww = Math.min(w, n - 0.12 - x), h = 6 + r() * 10, y = 0.2 + r() * 0.12, d = 0.32 + r() * 0.1, col = BROWN[Math.floor(r() * 4)];
        box(c, P, x, y, z, ww, d, h, col);
        if (r() < 0.7) wall(c, P, y + d + 0.003, x + ww * 0.15, x + ww * 0.7, z + h * 0.35, z + h * 0.7, r() < 0.5 ? "#efe8d6" : BRAND[Math.floor(r() * 4)]);
        x += ww + 0.03;
      }
    },
    oil(c, P, n, r) {
      LEVELS.forEach((z, lv) => {
        for (let x = 0.12; x < n - 0.2;) {
          const col = BRAND[Math.floor(r() * BRAND.length)], k = 3 + Math.floor(r() * 4), jug = lv === 0;
          for (let i = 0; i < k && x < n - 0.2; i++) {
            const w = jug ? 0.22 : 0.11, h = jug ? 13 : 9 + (r() < 0.3 ? 2 : 0);
            box(c, P, x, 0.3, z, w, jug ? 0.3 : 0.14, h, col);
            box(c, P, x + w * 0.3, 0.33, z + h, w * 0.4, 0.07, 1.6, jug ? "#3d4852" : "#e9e2d0");
            wall(c, P, (jug ? 0.6 : 0.44) + 0.003, x + 0.02, x + w - 0.02, z + h * 0.3, z + h * 0.6, "#efe8d6");
            x += w + 0.015;
          }
          x += 0.08 + r() * 0.12;
        }
      });
    },
    filters(c, P, n, r) {
      for (const z of LEVELS) for (let x = 0.14; x < n - 0.25;) {
        const col = ["#2f5d8c", "#d9772e", "#efe8d6", "#1f2328", "#c8553d"][Math.floor(r() * 5)], big = r() < 0.35, w = big ? 0.24 : 0.16, h = big ? 8 : 6;
        const stack = r() < 0.4 ? 2 : 1;
        for (let k = 0; k < stack; k++) { box(c, P, x, 0.3, z + k * h, w, w, h - 0.6, col); box(c, P, x + 0.04, 0.34, z + k * h + h - 0.6, w - 0.08, w - 0.08, 0.6, "#9aa1a8"); }
        x += w + 0.04 + (r() < 0.15 ? 0.25 : 0);
      }
    },
    belts(c, P, n, r) {
      box(c, P, 0.05, 0.16, 6, n - 0.1, 0.04, 54, "#c9b48a");                // a pegboard back
      for (const z of [42, 22]) for (let x = 0.2; x < n - 0.2; x += 0.22 + r() * 0.12) {
        const [hx, hy] = P(x, 0.25, z + 16), rr = 3 + r() * 4;
        box(c, P, x - 0.01, 0.2, z + 16, 0.02, 0.12, 1, "#6b7480");        // the hook
        c.strokeStyle = r() < 0.2 ? "#4a3a2a" : "#1f2328"; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(hx, hy + rr * 1.4, rr * 0.8, rr * 1.4, 0.3, 0, 7); c.stroke();
      }
      for (let x = 0.15; x < n - 0.35; x += 0.4 + r() * 0.2) box(c, P, x, 0.3, 6, 0.3, 0.3, 4 + r() * 3, BROWN[Math.floor(r() * 4)]);
    },
    plugs(c, P, n, r) {
      for (const z of LEVELS) for (let x = 0.12; x < n - 0.2;) {
        const col = BRAND[Math.floor(r() * 6)], k = 4 + Math.floor(r() * 6);
        for (let i = 0; i < k && x < n - 0.15; i++) { box(c, P, x, 0.32, z, 0.07, 0.12, 4.5, col); box(c, P, x, 0.32, z + 4.5, 0.07, 0.12, 0.8, "#efe8d6"); x += 0.085; }
        if (r() < 0.5) { box(c, P, x + 0.02, 0.28, z, 0.18, 0.25, 10, "#e9e2d0"); wall(c, P, 0.533, x + 0.05, x + 0.17, z + 4, z + 8, col); x += 0.22; }
        x += 0.06;
      }
    },
    batteries(c, P, n, r) {
      [6, 25].forEach((z) => { for (let x = 0.14; x < n - 0.36; x += 0.36 + r() * 0.06) {
        box(c, P, x, 0.25, z, 0.3, 0.38, 10, "#2a2f36"); wall(c, P, 0.633, x + 0.04, x + 0.26, z + 3, z + 7, ["#c8553d", "#e0a23b", "#2f5d8c"][Math.floor(r() * 3)]);
        box(c, P, x + 0.04, 0.32, z + 10, 0.05, 0.05, 2, "#c8553d"); box(c, P, x + 0.21, 0.32, z + 10, 0.05, 0.05, 2, "#1f2328");
      } });
      STOCK.boxes(c, P, n, r, [44]);
    },
    mixed(c, P, n, r) {
      const cols = ["#c8553d", "#e0a23b", "#3f6e8c", "#2f7d6d", "#efe8d6", "#7a4d3a"];
      for (const z of LEVELS) for (let x = 0.1; x < n - 0.35;) {
        const w = 0.18 + r() * 0.2, h = 5 + r() * 9; if (r() < 0.1) { x += w; continue; }
        box(c, P, x, 0.22 + r() * 0.1, z, w, 0.3 + r() * 0.08, h, cols[Math.floor(r() * 6)]); x += w + 0.03;
      }
    }
  };
  const shelf = (n, col, kind, seed, label) => make(`shelf_${n}_${col || ""}_${kind || ""}_${seed || 0}_${label || ""}`, () => I.sprite(n, 1, label ? 84 : 72, (c, P) => {
    box(c, P, 0.03, 0.12, 0, n - 0.06, 0.04, 63, shade(col || "#8a929c", 0.8));          // the back panel
    for (const x of [0.03, n - 0.09]) box(c, P, x, 0.15, 0, 0.06, 0.6, 64, col || "#6b737c");
    for (const z of [3, 22, 41, 60]) box(c, P, 0.03, 0.15, z, n - 0.06, 0.6, 3, col || "#8a929c");
    (STOCK[kind] || STOCK.mixed)(c, P, n, rng((seed || 1) * 31 + n * 7 + (kind || "").length * 101));
    if (label) {
      box(c, P, n * 0.2, 0.4, 63, n * 0.6, 0.06, 12, "#2f6b5a");
      I.wallText(c, P, n * 0.5, 0.463, 69, label, "800 6px Archivo, Arial", "#f4f1ea", n * 0.55);
    }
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

  return { counter, shelf, booksRow, booth, lowWall, post, sofa, PALS };
})();
