window.FRG = window.FRG || {};

/**
 * FRG.Upgrades: things you buy for the garage with job money, from the "Shop plans" board on the office partition.
 *
 *   Each upgrade is drawn in the garage once you own it and does one small thing, read in one place:
 *     computer   Shop computer          one more work order on the desk (people book online)
 *     impact     Air tool cart           the repair step of a job takes 10 minutes, not 20
 *     washer     Parts washer            small-engine jobs pay $8 more (clean parts, a clean job)
 *     lounge     Customer bench          a $3 tip on every job (customers wait in comfort)
 *     heater     Radiant tube heater     the heater runs 40% less (it warms people and the floor, not the air)
 *     chest      Big tool chest          each test takes 5 minutes less (testMin())
 *     tires      Tire machine            car jobs pay $10 more (tip())
 *     welder     Welding cart            fixer-uppers sell for 15% more (flipBonus(), read by FRG.Flip)
 *     scanner    Scan tool               electrical jobs pay $10 more (tip())
 *     sign       Lit sign out front      one more work order (extraOrders(); drawn on the Fundy map)
 *     solar      Solar panels            the roof makes kWh each day, taken off the power bill (solarKwh(), read by FRG.Shop)
 *   The board also lists the two power upgrades sold at the electrical panel (FRG.Shop: LED lights, weatherstrip).
 *
 *   has(id), price(id), extraOrders(), repairMin(), tip(o), heatCut(), decor(), deskSprite(), open(), buy(id), give(id), clear()
 * Saved in state.upgrades (object of owned ids, default {} in freshState()).
 */
FRG.Upgrades = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // most cost a few days of jobs, so there's always a next thing to save for
  const LIST = [
    { id: "lounge", name: "Customer bench", cost: 150, does: "Customers wait in comfort. A $3 tip on every job." },
    { id: "impact", name: "Air tool cart", cost: 180, does: "An impact gun and an air hose reel. A repair takes 10 minutes, not 20." },
    { id: "washer", name: "Parts washer", cost: 220, does: "Clean parts make a clean job. Small-engine jobs pay $8 more." },
    { id: "computer", name: "Shop computer", cost: 300, does: "People can book online. One more work order on the desk." },
    { id: "heater", name: "Radiant tube heater", cost: 350, does: "It warms people and the floor, not the air. The heater runs 40% less in the cold." },
    { id: "chest", name: "Big tool chest", cost: 450, does: "Every tool in one place. Each test takes 5 minutes less." },
    { id: "tires", name: "Tire machine", cost: 600, does: "Change and balance tires in the shop. Car jobs pay $10 more." },
    { id: "welder", name: "Welding cart", cost: 750, does: "Fix cracked frames and brackets. Fixer-uppers sell for 15% more." },
    { id: "scanner", name: "Scan tool", cost: 900, does: "It reads the car's computer. Electrical jobs pay $10 more." },
    { id: "sign", name: "Lit sign out front", cost: 1200, does: "People see the shop from the road, day and night. One more work order." },
    { id: "solar", name: "Solar panels", cost: 1800, does: "Panels on the roof make power from sunlight. Less to pay on the power bill." }
  ];
  const ELEC = (FRG.Grades && FRG.Grades.SYSTEMS || []).find((y) => y.id === "electrical");
  const SMALL = (FRG.Grades && FRG.Grades.SYSTEMS || []).find((y) => y.id === "small");

  const own = () => { const s = st(); if (!s.upgrades) s.upgrades = {}; return s.upgrades; };
  const has = (id) => !!own()[id];
  const get = (id) => LIST.find((u) => u.id === id);
  const price = (id) => (get(id) || {}).cost || 0;

  /* ------------------------------------------------------------------ effects (read by jobs, shop and the garage) */
  const extraOrders = () => (has("computer") ? 1 : 0) + (has("sign") ? 1 : 0);
  const repairMin = () => (has("impact") ? 10 : 20);
  const testMin = (m) => (has("chest") ? Math.max(5, m - 5) : m);
  const flipBonus = () => (has("welder") ? 1.15 : 1);
  // kWh the roof panels make in a day, by season (a small 4 kW array in Nova Scotia)
  const solarKwh = (season) => (has("solar") ? ({ Summer: 18, Spring: 13, Autumn: 9, Winter: 5 })[season] || 10 : 0);
  const heatCut = () => (has("heater") ? 0.6 : 1);
  // the tip a finished job gets from the upgrades: { amount, why }
  function tip(o) {
    let amount = 0; const why = [];
    if (has("lounge")) { amount += 3; why.push("the customer bench"); }
    if (has("washer") && SMALL && SMALL.jobs.includes(o.tpl)) { amount += 8; why.push("the parts washer"); }
    if (has("tires") && o.t && o.t.machine === "car") { amount += 10; why.push("the tire machine"); }
    if (has("scanner") && ELEC && ELEC.jobs.includes(o.tpl)) { amount += 10; why.push("the scan tool"); }
    return { amount, why };
  }

  /* ------------------------------------------------------------------ art */
  const I = FRG.Iso, A = FRG.Art, M = A.MAKERS, box = I.box, DARK = "#2a2f36";
  // the air tool cart: red rolling cart, hose reel on the side, an impact gun on top
  M.upImpact = () => I.sprite(0.6, 0.6, 46, (c, P) => {
    for (const [x, y] of [[0.08, 0.08], [0.44, 0.08], [0.08, 0.44], [0.44, 0.44]]) box(c, P, x, y, 0, 0.08, 0.08, 3, DARK);
    box(c, P, 0.04, 0.04, 3, 0.52, 0.52, 22, "#b3261e");
    for (let z = 8; z < 24; z += 7) I.wallR(c, P, 0.562, 0.1, 0.5, z, z + 1.2, "#d9d2c2");
    box(c, P, 0.02, 0.02, 25, 0.56, 0.56, 2, "#3d4852");
    // the hose reel on the near side, with yellow hose
    c.fillStyle = "#e0b23b"; c.strokeStyle = "#7a5a10"; c.lineWidth = 1;
    { const [x, y] = P(0.3, 0.6, 14); c.beginPath(); c.ellipse(x, y, 7, 6, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#3d4852"; c.beginPath(); c.ellipse(x, y, 2.5, 2, 0, 0, 7); c.fill(); }
    // the impact gun: a grey body, black handle, a socket
    box(c, P, 0.15, 0.2, 27, 0.32, 0.12, 6, "#6b7480");
    box(c, P, 0.2, 0.22, 27, 0.08, 0.08, 0, DARK);
    box(c, P, 0.47, 0.23, 28, 0.06, 0.06, 4, "#c9ced3");
    box(c, P, 0.18, 0.22, 33, 0.1, 0.08, 8, DARK);
  });
  // the parts washer: a red sink on a drum, lid up, a tap
  M.upWasher = () => I.sprite(0.8, 0.8, 60, (c, P) => {
    box(c, P, 0.15, 0.15, 0, 0.5, 0.5, 22, "#3f6e8c");                       // the solvent drum
    box(c, P, 0.15, 0.15, 6, 0.5, 0.5, 1.2, "#2e5670"); box(c, P, 0.15, 0.15, 16, 0.5, 0.5, 1.2, "#2e5670");
    box(c, P, 0.04, 0.04, 22, 0.72, 0.72, 10, "#c8553d");                    // the sink
    box(c, P, 0.1, 0.1, 31.5, 0.6, 0.6, 0.6, "#4b5862");                     // the dirty solvent inside
    box(c, P, 0.04, 0.02, 32, 0.72, 0.04, 22, "#b3261e");                    // the lid, standing up at the back
    box(c, P, 0.5, 0.12, 32, 0.05, 0.05, 12, "#9aa1a8");                     // the tap
    box(c, P, 0.5, 0.12, 43, 0.05, 0.2, 2, "#9aa1a8");
    I.wallR(c, P, 0.762, 0.2, 0.6, 24, 30, "#f6d58e");
    I.wallText(c, P, 0.762, 0.4, 27, "PARTS", "800 5px Archivo, Arial", "#1f2328", 0.4);
  });
  // the customer bench, with a small table and magazines
  M.upLounge = () => I.sprite(0.6, 1.2, 40, (c, P) => {
    for (const y of [0.05, 0.72]) box(c, P, 0.1, y, 0, 0.4, 0.08, 12, DARK);
    box(c, P, 0.05, 0, 12, 0.5, 0.82, 4, "#a7743f");                         // the seat
    box(c, P, 0.02, 0, 16, 0.1, 0.82, 16, "#8a5a30");                        // the back
    box(c, P, 0.1, 0.9, 0, 0.4, 0.28, 13, "#6b737c");                        // the side table
    box(c, P, 0.15, 0.95, 13, 0.22, 0.14, 1, "#4a90c2"); box(c, P, 0.2, 0.98, 14, 0.2, 0.13, 1, "#e9c84a");
  });
  // the radiant tube heater, high on the left wall: a long tube under a shiny reflector
  M.upHeater = () => I.sprite(0.5, 3, 96, (c, P) => {
    for (const y of [0.3, 2.6]) box(c, P, 0, y, 82, 0.3, 0.06, 10, "#6b7480");   // wall brackets
    box(c, P, 0.05, 0.1, 84, 0.4, 2.8, 4, "#c9ced3");                        // the reflector
    box(c, P, 0.15, 0.15, 81, 0.18, 2.7, 3, "#c8553d");                      // the tube (warm)
    box(c, P, 0.1, 2.75, 78, 0.3, 0.25, 10, "#3d4852");                      // the burner box
  }, { noShadow: true });
  // the work-order desk with the shop computer on it
  M.deskWpc = () => {
    const base = A.get("deskW");
    return I.sprite(1, 2, 64, (c, P) => {
      const [ox, oy] = P(0, 0, 0);
      c.drawImage(base.cv, ox - base.ax, oy - base.ay);
      box(c, P, 0.45, 0.85, 29, 0.2, 0.2, 2, DARK);                          // the stand
      box(c, P, 0.52, 0.9, 31, 0.06, 0.1, 6, DARK);
      box(c, P, 0.5, 0.65, 37, 0.08, 0.6, 18, "#1f2328");                    // the screen, its back to you
      I.wallR(c, P, 0.582, 0.68, 1.22, 39, 53, "#2b3440");
      box(c, P, 0.15, 0.75, 29, 0.2, 0.5, 1.5, "#3d4852");                   // the keyboard
    }, { noShadow: true });
  };

  // the big tool chest: a tall red roll cab with a top box, drawers lined in silver
  M.upChest = () => I.sprite(0.7, 1.1, 70, (c, P) => {
    for (const [x, y] of [[0.05, 0.05], [0.55, 0.05], [0.05, 0.95], [0.55, 0.95]]) box(c, P, x, y, 0, 0.1, 0.1, 3, DARK);
    box(c, P, 0.02, 0.02, 3, 0.66, 1.06, 30, "#b3261e");
    box(c, P, 0.08, 0.08, 33, 0.54, 0.94, 18, "#c8352a");                     // the top box
    box(c, P, 0.06, 0.06, 51, 0.58, 0.98, 2.5, "#8e1d16");                    // its lid
    for (let z = 7; z < 32; z += 5) I.wallR(c, P, 0.682, 0.08, 1.0, z, z + 0.9, "#d9d2c2");
    for (let z = 37; z < 50; z += 4.5) I.wallR(c, P, 0.622, 0.14, 0.96, z, z + 0.8, "#d9d2c2");
    box(c, P, 0.2, 0.3, 54, 0.22, 0.4, 3, "#3d4852");                         // a tray of sockets on top
  });
  // the tire machine: a turntable on a grey body, the bead arm, and a balancer beside it
  M.upTires = () => I.sprite(0.8, 0.8, 64, (c, P) => {
    box(c, P, 0.05, 0.05, 0, 0.5, 0.55, 18, "#5c6670");
    box(c, P, 0.05, 0.05, 18, 0.5, 0.55, 2, "#3d4852");
    c.fillStyle = "#c9ced3"; { const [x, y] = P(0.3, 0.32, 21); c.beginPath(); c.ellipse(x, y, 9, 5, 0, 0, 7); c.fill(); }
    c.fillStyle = "#1f2328"; { const [x, y] = P(0.3, 0.32, 24); c.beginPath(); c.ellipse(x, y, 11, 6.5, 0, 0, 7); c.fill(); c.fillStyle = "#8a929b"; c.beginPath(); c.ellipse(x, y - 1, 5, 3, 0, 0, 7); c.fill(); }
    box(c, P, 0.04, 0.45, 18, 0.08, 0.08, 30, "#e0b23b");                     // the post and the arm
    box(c, P, 0.04, 0.2, 46, 0.08, 0.33, 3, "#e0b23b");
    box(c, P, 0.6, 0.55, 0, 0.18, 0.2, 14, "#3f6e8c");                        // the balancer
    box(c, P, 0.58, 0.55, 14, 0.22, 0.22, 3, "#2e5670");
  });
  // the welding cart: a blue welder on a cart, a gas bottle chained at the back, the leads hung up
  M.upWelder = () => I.sprite(0.6, 0.6, 72, (c, P) => {
    for (const [x, y] of [[0.05, 0.08], [0.45, 0.08], [0.05, 0.45], [0.45, 0.45]]) box(c, P, x, y, 0, 0.08, 0.08, 3, DARK);
    box(c, P, 0.04, 0.04, 3, 0.52, 0.52, 3, "#3d4852");
    box(c, P, 0.04, 0.04, 14, 0.52, 0.52, 2, "#3d4852");
    box(c, P, 0.1, 0.12, 16, 0.4, 0.34, 14, "#2f6db5");                       // the welder
    I.wallR(c, P, 0.502, 0.18, 0.4, 20, 27, "#1f2328");
    box(c, P, 0.06, 0.08, 3, 0.18, 0.18, 46, "#4f7d4a");                      // the gas bottle
    box(c, P, 0.11, 0.13, 49, 0.08, 0.08, 4, "#9aa1a8");
    c.strokeStyle = "#1f2328"; c.lineWidth = 1.5;
    { const [x, y] = P(0.56, 0.3, 24); c.beginPath(); c.ellipse(x + 2, y + 6, 3, 6, 0, 0, 7); c.stroke(); }
  });
  // the scan tool: a tablet on a little stand cart, its cable coiled
  M.upScanner = () => I.sprite(0.5, 0.5, 60, (c, P) => {
    box(c, P, 0.1, 0.1, 0, 0.3, 0.3, 2, DARK);
    box(c, P, 0.22, 0.22, 2, 0.06, 0.06, 30, "#6b7480");
    box(c, P, 0.12, 0.08, 32, 0.28, 0.36, 2, "#3d4852");
    box(c, P, 0.2, 0.06, 34, 0.06, 0.4, 16, "#1f2328");                       // the tablet, tipped up
    I.wallR(c, P, 0.262, 0.09, 0.43, 36, 48, "#58b0c9");
    I.wallR(c, P, 0.264, 0.13, 0.25, 40, 42, "#e0b23b");
    c.strokeStyle = "#1f2328"; c.lineWidth = 1.2;
    { const [x, y] = P(0.25, 0.25, 18); c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, 7); c.stroke(); }
  });
  // the solar inverter on the back wall: it turns the panels' power into house power (the panels are on the roof)
  M.upSolar = () => I.sprite(0.6, 0.1, 80, (c, P) => {
    box(c, P, 0, 0, 40, 0.5, 0.06, 26, "#e6e8ea");
    I.wall(c, P, 0.062, 0.08, 0.42, 50, 58, "#2b3440");                       // the little screen
    I.wall(c, P, 0.062, 0.1, 0.16, 61, 63, "#3a8f5a");                         // the green light: making power
    box(c, P, 0.22, 0, 66, 0.06, 0.06, 14, "#9aa1a8");                        // the conduit up to the roof
  }, { noShadow: true });
  // the lit sign by the road (on the Fundy map, map-fundy.js): a box sign on two posts
  M.upSign = () => I.sprite(0.4, 1.6, 96, (c, P) => {
    for (const y of [0.15, 1.35]) box(c, P, 0.15, y, 0, 0.1, 0.1, 50, "#3d4852");
    box(c, P, 0.1, 0, 50, 0.2, 1.6, 26, "#1f2328");
    I.wallR(c, P, 0.302, 0.06, 1.54, 53, 73, "#f6e7b0");
    I.wallText(c, P, 0.302, 0.8, 68, "FUNDY ROAD", "800 6px Archivo, Arial", "#b3261e", 1.4);
    I.wallText(c, P, 0.302, 0.8, 59, "GARAGE  OPEN", "800 5px Archivo, Arial", "#1f2328", 1.4);
    box(c, P, 0.05, 0.05, 0, 0.3, 1.5, 2, "#7a6a4a");                          // a little bed of stones
  });

  // the pieces in the garage (map-garage.js adds these to its decor)
  function decor() {
    return [
      { sprite: "upImpact", x: 3.4, y: 1.15, w: 0.6, d: 0.6, when: () => has("impact") },
      { sprite: "upWasher", x: 0.05, y: 2.05, w: 0.8, d: 0.8, when: () => has("washer") },
      { sprite: "upLounge", x: 9.15, y: 7.0, w: 0.6, d: 1.2, when: () => has("lounge") },   // clear of the office door
      { sprite: "upHeater", x: 0, y: 4.2, w: 0.5, d: 3, block: false, when: () => has("heater") },
      { sprite: "upTires", x: 11.1, y: 1.3, w: 0.8, d: 0.8, when: () => has("tires") },
      { sprite: "upChest", x: 11.2, y: 2.5, w: 0.7, d: 1.1, when: () => has("chest") },
      { sprite: "upWelder", x: 4.35, y: 8.05, w: 0.6, d: 0.6, when: () => has("welder") },
      { sprite: "upScanner", x: 4.05, y: 3.6, w: 0.5, d: 0.5, when: () => has("scanner") },
      { sprite: "upSolar", x: 9.0, y: 0, w: 0.6, d: 0.1, block: false, when: () => has("solar") },
      { sprite: "upBoard", x: 9.25, y: 6.0, w: 0.1, d: 0.95, block: false }
    ];
  }
  const deskSprite = () => (has("computer") ? "deskWpc" : "deskW");
  // the "Shop plans" board, standing on the office partition
  M.upBoard = () => I.sprite(0.1, 0.95, 56, (c, P) => {
    box(c, P, 0, 0.05, 20, 0.06, 0.06, 32, "#6b4a2a"); box(c, P, 0, 0.84, 20, 0.06, 0.06, 32, "#6b4a2a");
    I.wallR(c, P, 0.07, 0, 0.95, 30, 52, "#b98a52");
    I.wallR(c, P, 0.072, 0.06, 0.89, 32, 50, "#d9b98a");
    for (const [y, z, col] of [[0.12, 40, "#f4efe4"], [0.42, 36, "#9fc6d6"], [0.62, 41, "#f6d58e"]]) I.wallR(c, P, 0.074, y, y + 0.22, z, z + 7, col);
    I.wallText(c, P, 0.074, 0.48, 49, "SHOP PLANS", "800 4.5px Archivo, Arial", "#3a2a14", 0.85);
  });

  /* ------------------------------------------------------------------ the board */
  function open() {
    const s = st(), Pw = FRG.Shop ? FRG.Shop.power() : {};
    const row = (u) => `<div class="shop-row"><div><b>${esc(u.name)}</b><div class="item-meta">${esc(u.does)}</div></div>
      ${has(u.id) ? `<span class="up-own">In the shop</span>` : `<button class="btn btn-sm" data-up="${u.id}" ${s.cash < u.cost ? "disabled" : ""}>$${u.cost}</button>`}</div>`;
    const next = LIST.find((u) => !has(u.id));
    G().openModal("Shop plans", `
      <p>Things to make the garage better. Pay for them with job money. You have <b>$${Math.floor(s.cash)}</b>.</p>
      ${LIST.map(row).join("")}
      <h3 class="set-h">At the electrical panel</h3>
      <div class="shop-row"><div><b>LED shop lights</b><div class="item-meta">Same light, much less power.</div></div><span class="up-own">${Pw.led ? "In the shop" : "Buy at the panel"}</span></div>
      <div class="shop-row"><div><b>Weatherstrip the bay doors</b><div class="item-meta">Stops cold drafts, so the heater runs less.</div></div><span class="up-own">${Pw.strip ? "In the shop" : "Buy at the panel"}</span></div>
      ${next && s.cash < next.cost ? `<p class="item-meta">Next: ${esc(next.name)}. About ${Math.ceil((next.cost - s.cash) / 55)} more jobs.</p>` : ""}
      <div class="dialog-actions"><button class="btn btn-primary" id="up-ok">Close</button></div>`);
    $("up-ok").onclick = G().closeModal;
    document.querySelectorAll("[data-up]").forEach((b) => (b.onclick = () => buy(b.dataset.up)));
  }
  function buy(id) {
    const s = st(), u = get(id);
    if (!u || has(id) || s.cash < u.cost) return;
    s.cash -= u.cost; own()[id] = s.dayCount;
    if (FRG.Audio) FRG.Audio.sfx("coin");
    if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh();
    G().closeModal();
    G().toast(`${u.name} is in the shop. ${u.does}`, "good");
    G().save(true);
  }
  // the tester
  function give(id) { own()[id] = st().dayCount; if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh(); }
  function clear(id) { if (id) delete own()[id]; else st().upgrades = {}; if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh(); }

  return { LIST, has, price, extraOrders, repairMin, testMin, flipBonus, solarKwh, heatCut, tip, decor, deskSprite, open, buy, give, clear, any: () => Object.keys(own()).length > 0 };
})();
