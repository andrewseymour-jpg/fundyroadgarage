window.FRG = window.FRG || {};

/**
 * FRG.Rebuild: the engine rebuild, an exploded-view puzzle in the blueprint style.
 * Matches the single-cylinder, carbureted four-stroke engines students tear down in class (shown unbranded).
 *
 *   open(engineId, el, cv, onDone)   runs the rebuild for ENGINES[engineId] in side panel el and drawing cv.
 *                                    Progress is kept in FRG.Game.state.flags.rebuild, so the player can stop
 *                                    (to buy parts, say) and carry on later. onDone(scores) when the engine runs.
 *   ENGINES, PARTS                   the content
 *
 * How it plays:
 *   1. Teardown: drain the fuel and oil, then click each part on the drawing to take it off. A part can only come
 *      off when nothing is in its way; clicking one too early says what's in the way.
 *   2. Inspect: measure the piston ring end gap with feeler gauges and decide: reuse or replace.
 *   3. Reassembly: click parts in the tray to put them back. The timing marks (camshaft), the valve clearance
 *      (cylinder head) and the coil air gap (ignition coil) are set as those parts go on.
 *   4. Oil, fuel, pull the cord. If the timing marks weren't lined up, the engine won't run, and the game shows why.
 * Each part has a one-line label, and a small four-stroke picture shows the stroke where it does its work.
 * Grades: 3.10 (parts, order), 3.11 (measuring and setting), 3.12 (four strokes), 5.5 (oil), 6.6 (old oil).
 */
FRG.Rebuild = (function () {
  const B = FRG.Blueprint, K = B.kit;
  const { INK, SOFT, HOT, BAD, OK, BG } = K;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const line = K.line, circ = K.circ;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  function box(c, x, y, w, h, fill, stroke, r) {
    c.save(); c.beginPath();
    if (r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    else c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== null) { c.strokeStyle = stroke || INK; c.lineWidth = 2; c.stroke(); }
    c.restore();
  }
  function txt(c, t, x, y, o) { o = o || {}; c.save(); c.fillStyle = o.col || INK; c.font = `${o.w || 600} ${o.size || 12}px Archivo, Arial, sans-serif`; c.textAlign = o.align || "center"; c.textBaseline = "middle"; c.fillText(t, x, y); c.restore(); }
  const COVER = "rgba(29,79,134,.92)";   // a part's face: the blueprint blue, so it hides what's behind it

  /* ======================================================================= the parts */
  // off: what has to come off first (what's in the way). Reassembly is the other way round.
  // box: where it sits on the drawing (for clicks and for fitting it into the tray). z: drawing order.
  // stroke: the stroke it does its work in, for the four-stroke picture.
  const PARTS = {
    fuel: { name: "Fuel valve", does: "Turn the fuel off and drain the tank into a gas can.", drain: true, box: [171, 32, 14, 12], z: 9 },
    oil: { name: "Oil drain plug", does: "Drain the old oil into a pan. Used oil goes to recycling, never down a drain.", drain: true, box: [84, 180, 14, 12], z: 9 },
    tank: { name: "Fuel tank", does: "Holds the gas. Gravity feeds it down to the carburetor.", off: ["fuel"], box: [70, 10, 112, 24], z: 8, stroke: 0 },
    filter: { name: "Air filter", does: "Cleans the air before it goes into the engine. Dirt wears out the cylinder.", off: [], box: [172, 44, 26, 30], z: 7, stroke: 0 },
    carb: { name: "Carburetor", does: "Mixes fuel into the air in the right amount: about 15 parts air to 1 part fuel.", off: ["filter", "tank"], box: [146, 50, 26, 34], z: 6, stroke: 0 },
    recoil: { name: "Recoil starter", does: "The pull cord. It spins the crankshaft to start the engine.", off: [], box: [38, 112, 32, 32], z: 8 },
    shroud: { name: "Shroud", does: "A cover that guides air from the flywheel fins over the cylinder to cool it.", off: ["recoil"], box: [20, 86, 74, 92], z: 7 },
    coil: { name: "Ignition coil", does: "When the flywheel magnet passes, it makes the high voltage for the spark.", off: ["shroud"], box: [62, 94, 24, 18], z: 5, stroke: 2 },
    flywheel: { name: "Flywheel", does: "A heavy wheel with a magnet. It keeps the engine turning between power strokes.", off: ["coil"], box: [26, 112, 56, 56], z: 4, stroke: 2 },
    vcover: { name: "Valve cover", does: "Keeps the oil in and the dirt out of the rocker arms.", off: ["tank"], box: [100, 36, 40, 12], z: 6 },
    head: { name: "Cylinder head", does: "Holds the valves and the spark plug. It closes the top of the cylinder.", off: ["vcover", "carb"], box: [94, 47, 52, 16], z: 5, stroke: 1 },
    case: { name: "Crankcase cover", does: "The side of the engine's case. It holds the oil in.", off: ["oil"], box: [84, 116, 90, 62], z: 4 },
    cam: { name: "Camshaft", does: "Its bumps (lobes) push the valves open at the right time.", off: ["case"], box: [142, 118, 22, 22], z: 3, stroke: 3 },
    piston: { name: "Piston and rod", does: "Burning fuel pushes the piston down. The rod turns the crankshaft.", off: ["case", "head"], box: [102, 70, 36, 40], z: 2, stroke: 2 },
    crank: { name: "Crankshaft", does: "Turns the piston's up-and-down into spinning, to drive the blade or the wheel.", off: ["cam", "piston", "flywheel"], box: [100, 130, 40, 40], z: 1, stroke: 2 }
  };
  const ORDER = ["fuel", "oil", "tank", "filter", "carb", "recoil", "shroud", "coil", "flywheel", "vcover", "head", "case", "cam", "piston", "crank"];
  const SOLID = ORDER.filter((id) => !PARTS[id].drain);
  const STROKES = ["Intake", "Compression", "Power", "Exhaust"];
  const STROKE_SAY = ["The piston goes down and pulls in fuel and air.", "The piston goes up and squeezes the mix.", "The spark lights the mix. It burns and pushes the piston down.", "The piston goes up and pushes the burnt gas out."];
  // what goes on top of what: installing p needs every part u whose `off` lists p
  const under = (p) => SOLID.filter((u) => (PARTS[u].off || []).includes(p));

  const ENGINES = {
    classEngine: {
      title: "Rebuild the class engine", job: "class engine",
      intro: "The same kind of engine you take apart in class: one cylinder, a carburetor, a pull cord.",
      ring: 0.30, valve: { start: 0.35, spec: 0.15 }, air: { start: 0.55, spec: 0.30 }, guide: true
    },
    dirtBike: {
      title: "Rebuild the dirt bike engine", job: "dirt bike engine",
      intro: "Your great-uncle's old trail bike. The same kind of engine as the class one, just bigger.",
      ring: 0.85, worn: true, needPart: "pistonRings", valve: { start: 0.45, spec: 0.10 }, air: { start: 0.6, spec: 0.30 }, guide: false
    }
  };
  const RING = { lo: 0.25, hi: 0.40, limit: 0.75 };
  const BLADES = [0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.65, 0.85, 1.00];

  /* ======================================================================= the drawing */
  // each part draws itself where it sits in the engine; a = crank angle (radians), for the moving parts
  const DRAW = {
    fuel(c) { box(c, 172, 33, 12, 10, COVER); line(c, [[178, 33], [178, 43]], INK, 2); line(c, [[174, 38], [182, 38]], HOT, 2.5); },
    oil(c) { c.save(); c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(91 + Math.cos(a) * 6, 186 + Math.sin(a) * 6); } c.closePath(); c.fillStyle = COVER; c.fill(); c.strokeStyle = HOT; c.lineWidth = 2; c.stroke(); c.restore(); },
    tank(c) { box(c, 70, 10, 112, 24, COVER, INK, 8); box(c, 118, 4, 16, 7, COVER, INK, 2); txt(c, "FUEL", 100, 22, { size: 9, col: SOFT, w: 800 }); line(c, [[178, 30], [178, 34]], INK, 2); },
    filter(c) { box(c, 172, 44, 26, 30, COVER, INK, 4); for (let k = 0; k < 5; k++) line(c, [[176 + k * 4.5, 50], [176 + k * 4.5, 68]], SOFT, 1.2); },
    carb(c) {
      box(c, 146, 50, 26, 20, COVER); box(c, 150, 70, 18, 12, COVER, INK, 3);
      line(c, [[146, 60], [140, 60]], INK, 3); circ(c, 159, 60, 5, SOFT); line(c, [[155, 56], [163, 64]], SOFT, 1.5);
      line(c, [[166, 52], [178, 40]], SOFT, 1.5);                                // the fuel line up to the tank
    },
    recoil(c) { circ(c, 54, 128, 15, INK, COVER); circ(c, 54, 128, 7, SOFT); line(c, [[44, 118], [34, 104]], SOFT, 1.5); box(c, 28, 96, 12, 8, HOT, null, 3); },
    shroud(c) { box(c, 20, 86, 74, 92, COVER, INK, 16); for (let k = 0; k < 4; k++) line(c, [[78, 100 + k * 18], [88, 100 + k * 18]], SOFT, 1.5); },
    coil(c) { box(c, 62, 94, 24, 18, COVER); line(c, [[66, 98], [82, 98]], SOFT, 1); line(c, [[66, 103], [82, 103]], SOFT, 1); line(c, [[86, 98], [98, 72], [104, 60]], HOT, 1.5); },
    flywheel(c, a) {
      circ(c, 54, 140, 27, INK, COVER);
      for (let k = 0; k < 12; k++) { const t = a + k * Math.PI / 6; line(c, [[54 + Math.cos(t) * 17, 140 + Math.sin(t) * 17], [54 + Math.cos(t) * 25, 140 + Math.sin(t) * 25]], SOFT, 1.5); }
      const m = a - Math.PI / 2; box(c, 54 + Math.cos(m) * 21 - 4, 140 + Math.sin(m) * 21 - 4, 8, 8, BAD, null);   // the magnet
      circ(c, 54, 140, 5, INK);
      line(c, [[59, 140], [100, 150]], SOFT, 2);                                 // the end of the crankshaft
    },
    vcover(c) { box(c, 100, 36, 40, 12, COVER, INK, 4); txt(c, "", 120, 42); line(c, [[106, 42], [134, 42]], SOFT, 1); },
    head(c) {
      box(c, 94, 47, 52, 16, COVER);
      for (let k = 0; k < 4; k++) line(c, [[96, 50 + k * 3.5], [144, 50 + k * 3.5]], SOFT, 0.8);     // cooling fins
      // the spark plug, and the two valves with their rocker arms
      line(c, [[120, 47], [120, 38]], INK, 3); box(c, 117, 32, 6, 7, COVER, INK, 1);
      [[108, "in"], [132, "ex"]].forEach(([x]) => { line(c, [[x, 47], [x, 64]], INK, 1.5); line(c, [[x - 4, 64], [x + 4, 64]], INK, 2); line(c, [[x - 6, 45], [x + 7, 49]], SOFT, 2); });
    },
    case(c) { box(c, 84, 116, 90, 62, COVER, INK, 10); [[92, 124], [166, 124], [92, 170], [166, 170], [129, 120]].forEach(([x, y]) => circ(c, x, y, 2.5, null, INK)); txt(c, "", 128, 150); },
    cam(c, a, o) {
      const ca = -a / 2 + (o && o.camOff || 0);   // the cam turns once for every two turns of the crank
      circ(c, 153, 129, 10, INK, COVER);
      for (let k = 0; k < 16; k++) { const t = ca + k * Math.PI / 8; line(c, [[153 + Math.cos(t) * 10, 129 + Math.sin(t) * 10], [153 + Math.cos(t) * 12.5, 129 + Math.sin(t) * 12.5]], INK, 1.3); }
      const lb = ca - Math.PI / 2; circ(c, 153 + Math.cos(lb) * 5, 129 + Math.sin(lb) * 5, 3, null, SOFT);
      circ(c, 153 + Math.cos(ca + Math.PI) * 7, 129 + Math.sin(ca + Math.PI) * 7, 1.8, null, HOT);   // its timing mark
    },
    piston(c, a) {
      const pinY = 150 + Math.sin(a - Math.PI / 2) * 9, pinX = 120 + Math.cos(a - Math.PI / 2) * 9;
      const top = 70 + (pinY - 141) * 1.0;
      box(c, 103, top, 34, 22, COVER);
      for (let k = 0; k < 3; k++) line(c, [[103, top + 4 + k * 3.5], [137, top + 4 + k * 3.5]], SOFT, 1);
      line(c, [[120, top + 16], [pinX, pinY]], INK, 4);
    },
    crank(c, a) {
      circ(c, 120, 150, 18, INK, COVER);
      const t = a - Math.PI / 2;
      circ(c, 120 + Math.cos(t + Math.PI) * 10, 150 + Math.sin(t + Math.PI) * 10, 7, SOFT);    // the counterweight
      circ(c, 120 + Math.cos(t) * 9, 150 + Math.sin(t) * 9, 3.5, null, INK);
      for (let k = 0; k < 20; k++) { const g = -a + k * Math.PI / 10; line(c, [[120 + Math.cos(g) * 5, 150 + Math.sin(g) * 5], [120 + Math.cos(g) * 7, 150 + Math.sin(g) * 7]], INK, 1); }
      circ(c, 120 + Math.cos(-a) * 3, 150 + Math.sin(-a) * 3, 1.6, null, HOT);   // its timing mark
    }
  };
  // the block: the cylinder and the crankcase that never come off
  function block(c, st) {
    line(c, [[100, 62], [100, 114]], INK, 2); line(c, [[140, 62], [140, 114]], INK, 2);
    for (let k = 0; k < 5; k++) { line(c, [[92, 68 + k * 9], [100, 68 + k * 9]], SOFT, 1.5); line(c, [[140, 68 + k * 9], [148, 68 + k * 9]], SOFT, 1.5); }
    box(c, 80, 112, 98, 72, null, INK, 12);
    line(c, [[148, 120], [146, 62]], SOFT, 1); line(c, [[156, 120], [150, 62]], SOFT, 1);     // pushrods
    if (st && !st.drained.oil) { c.save(); c.globalAlpha = 0.18; c.fillStyle = HOT; c.fillRect(82, 168, 94, 14); c.restore(); }
  }
  function drawEngine(c, st, a, o) {
    block(c, st);
    const list = SOLID.filter((id) => st.on.includes(id) || (st.anim && st.anim.id === id && st.anim.dir === "off")).sort((p, q) => PARTS[p].z - PARTS[q].z);
    for (const id of list) {
      if (st.anim && st.anim.id === id) continue;
      DRAW[id](c, a, o);
    }
    for (const id of ["fuel", "oil"]) DRAW[id](c, a, o);
    if (!st.drained.fuel && st.on.includes("tank")) { c.save(); c.globalAlpha = 0.2; c.fillStyle = HOT; c.fillRect(73, 20, 106, 12); c.restore(); }
  }

  /* ---------------------------------------------------------- the tray */
  const SLOT = (i) => [246 + (i % 3) * 44, 54 + Math.floor(i / 3) * 34];
  function slotOf(id) { return SLOT(SOLID.indexOf(id)); }
  function drawInSlot(c, id, cx, cy, scale, a, o) {
    const [x, y, w, h] = PARTS[id].box;
    const s = scale != null ? scale : Math.min(36 / w, 26 / h, 0.9);
    c.save(); c.translate(cx, cy); c.scale(s, s); c.translate(-(x + w / 2), -(y + h / 2));
    DRAW[id](c, a || 0, o);
    c.restore();
  }
  function drawTray(c, st, hover) {
    txt(c, st.phase === "build" ? "PARTS TO PUT BACK" : "PARTS OFF", 290, 32, { size: 10, w: 800, col: HOT });
    for (let i = 0; i < SOLID.length; i++) {
      const [x, y] = SLOT(i), id = SOLID[i];
      c.save(); c.setLineDash([3, 3]); c.strokeStyle = "rgba(234,242,251,.25)"; c.lineWidth = 1; c.strokeRect(x - 20, y - 15, 40, 30); c.restore();
      if (!st.on.includes(id) && !(st.anim && st.anim.id === id)) {
        if (hover === id) { c.save(); c.fillStyle = "rgba(255,210,122,.18)"; c.fillRect(x - 20, y - 15, 40, 30); c.restore(); }
        drawInSlot(c, id, x, y);
      }
    }
  }
  function partBoxOnEngine(id) { const [x, y, w, h] = PARTS[id].box; return [x, y, w, h]; }

  /* ---------------------------------------------------------- a small four-stroke picture */
  function strokePicture(cv, t, stroke, partName) {
    const c = cv.getContext("2d"), W = cv.width, H = cv.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = BG; c.fillRect(0, 0, W, H);
    const cyc = (t / 4000) % 1, sIdx = Math.floor(cyc * 4), a = cyc * Math.PI * 4;   // two crank turns per cycle
    const pos = (1 - Math.cos(a)) / 2;                       // 0 at the top, 1 at the bottom
    const cx = 60, top = 26, bore = 34;
    c.strokeStyle = INK; c.lineWidth = 2;
    c.strokeRect(cx - bore / 2, top, bore, 64);
    const py = top + 6 + pos * 34;
    // the gas in the cylinder
    const gas = ["rgba(255,210,122,.45)", "rgba(255,210,122,.75)", "rgba(255,143,122,.8)", "rgba(200,200,200,.45)"][sIdx];
    c.fillStyle = gas; c.fillRect(cx - bore / 2 + 1, top + 1, bore - 2, py - top - 1);
    c.fillStyle = "#2a5e95"; c.fillRect(cx - bore / 2 + 2, py, bore - 4, 14); c.strokeRect(cx - bore / 2 + 2, py, bore - 4, 14);
    // the valves: intake opens on intake, exhaust on exhaust
    const vin = sIdx === 0 ? 5 : 0, vex = sIdx === 3 ? 5 : 0;
    c.beginPath(); c.moveTo(cx - 9, top - 12); c.lineTo(cx - 9, top + vin); c.moveTo(cx - 14, top + vin); c.lineTo(cx - 4, top + vin);
    c.moveTo(cx + 9, top - 12); c.lineTo(cx + 9, top + vex); c.moveTo(cx + 4, top + vex); c.lineTo(cx + 14, top + vex); c.stroke();
    c.font = "700 9px Archivo, Arial"; c.fillStyle = SOFT; c.textAlign = "center";
    c.fillText("in", cx - 9, top - 16); c.fillText("out", cx + 9, top - 16);
    if (sIdx === 2 && cyc * 4 - 2 < 0.15) { c.fillStyle = HOT; c.beginPath(); c.arc(cx, top + 4, 5, 0, 7); c.fill(); }
    // the stroke names, with this one lit
    c.textAlign = "left";
    STROKES.forEach((n, i) => { c.font = `${i === sIdx ? 800 : 600} 11px Archivo, Arial`; c.fillStyle = i === sIdx ? HOT : SOFT; c.fillText(`${i + 1}. ${n}`, 102, 30 + i * 16); });
    c.font = "600 10px Archivo, Arial"; c.fillStyle = INK;
    if (stroke != null && partName) {
      c.fillStyle = stroke === sIdx ? OK : SOFT;
      c.fillText(`${partName}: works on stroke ${stroke + 1}`, 8, H - 10);
    } else { c.fillStyle = SOFT; c.fillText(STROKE_SAY[sIdx], 8, H - 10); }
  }

  /* ======================================================================= the rebuild */
  const st0 = () => ({ engine: "", phase: "tear", on: SOLID.slice(), drained: { fuel: false, oil: false }, miss: { tear: 0, build: 0 }, scores: {}, timingOk: null, rings: "", oilPick: "" });
  function saved() { const f = FRG.Game.state.flags; return f.rebuild; }

  function open(engineId, el, cv, onDone, opts) {
    const E = ENGINES[engineId]; opts = opts || {};
    const f = FRG.Game.state.flags;
    if (!f.rebuild || f.rebuild.engine !== engineId) f.rebuild = Object.assign(st0(), { engine: engineId });
    const st = f.rebuild;
    let hover = null, raf = 0, msg = "", cls = "", lastPart = null, stepMiss = 0, busy = false, scene = null, t0 = performance.now();
    const guide = E.guide;
    const strokeCv = document.createElement("canvas"); strokeCv.width = 300; strokeCv.height = 110; strokeCv.className = "stroke-pic";

    function nextTear() { return ORDER.find((id) => (PARTS[id].drain ? !st.drained[id] : st.on.includes(id) && (PARTS[id].off || []).every((q) => PARTS[q].drain ? st.drained[q] : !st.on.includes(q)))); }
    function nextBuild() { return SOLID.slice().reverse().find((id) => !st.on.includes(id) && under(id).every((u) => st.on.includes(u))); }
    function save() { if (FRG.Game.save) FRG.Game.save(); }

    /* ------------- the side panel */
    function render() {
      const offN = SOLID.filter((id) => !st.on.includes(id)).length;
      let ask = "", body = "";
      const nx = st.phase === "tear" ? nextTear() : st.phase === "build" ? nextBuild() : null;
      const show = nx && (guide || stepMiss >= 2);
      if (st.phase === "tear") ask = show ? `Next: <b>${PARTS[nx].drain ? "drain at the " : "take off the "}${esc(PARTS[nx].name.toLowerCase())}</b>.` : "What comes off next? Click the part on the drawing.";
      if (st.phase === "build") ask = show ? `Next: <b>put the ${esc(PARTS[nx].name.toLowerCase())} back on</b>.` : "What goes back on first? Click a part in the tray.";
      if (st.phase === "inspect") { ask = "Clean the parts, then measure the piston rings."; body = `<div class="dialog-actions"><button class="btn btn-primary" id="r-ring">Measure the ring end gap</button></div>`; }
      if (st.phase === "fill") { ask = "All back together. Now oil and fuel."; body = oilFuelHtml(); }
      if (st.phase === "start") { ask = "Moment of truth."; body = `<div class="dialog-actions"><button class="btn btn-primary" id="r-pull">Pull the cord</button></div>`; }
      if (st.phase === "wait") { ask = `You need new <b>piston rings</b> from Bayside Parts before it can go back together.`; body = (FRG.Game.state.inv || {})[E.needPart] ? `<div class="dialog-actions"><button class="btn btn-primary" id="r-rings">Fit the new rings</button></div>` : `<p class="item-meta">Your progress is saved. Come back with the rings.</p>`; }
      const info = lastPart ? `<div class="part-info"><b>${esc(PARTS[lastPart].name)}</b>: ${esc(PARTS[lastPart].does)}</div>` : `<div class="part-info item-meta">${esc(E.intro)}</div>`;
      el.innerHTML = `
        <p><b>${esc(E.title)}</b> <span class="item-meta">${st.phase === "tear" ? `teardown: ${offN} of ${SOLID.length} off` : st.phase === "build" ? `reassembly: ${SOLID.length - offN} of ${SOLID.length} on` : ""}</span></p>
        <p class="hands-ask">${ask}</p>
        ${info}
        <div id="r-stroke"></div>
        ${body}
        <p class="wo-feedback ${cls}" id="r-fb">${esc(msg)}</p>`;
      el.querySelector("#r-stroke").appendChild(strokeCv);
      const b = (id, fn) => { const x = el.querySelector("#" + id); if (x) x.onclick = fn; };
      b("r-ring", ringGame);
      b("r-pull", pull);
      b("r-rings", () => { FRG.Game.state.inv[E.needPart] -= 1; if (!FRG.Game.state.inv[E.needPart]) delete FRG.Game.state.inv[E.needPart]; st.phase = "build"; say("New rings on the piston. Now put it all back together.", "good"); save(); render(); });
      el.querySelectorAll("[data-oil]").forEach((x) => (x.onclick = () => pickOil(x.dataset.oil)));
      b("r-fuel", () => { st.fuelIn = true; if (FRG.Audio) FRG.Audio.sfx("click"); if (st.oilPick) { st.phase = "start"; } save(); render(); });
    }
    function say(m, c) { msg = m; cls = c || ""; const x = el.querySelector("#r-fb"); if (x) { x.textContent = m; x.className = "wo-feedback " + cls; } }

    function oilFuelHtml() {
      const s = FRG.Game.state, cold = s.season === "Winter" || s.season === "Autumn";
      return `
        ${st.oilPick ? `<p>Oil: <b>${esc(st.oilPick)}</b> &#10003;</p>` : `<p>Which oil goes in? It's ${esc(s.season.toLowerCase())}${cold ? ", and the mornings are cold" : ""}.</p>
        <div class="pick-list">
          <button class="pick" data-oil="10W-30">10W-30: thin when cold, thicker when hot</button>
          <button class="pick" data-oil="SAE 30">SAE 30: one thickness, for warm weather</button>
          <button class="pick" data-oil="drain pan">The old oil from the drain pan</button>
        </div>`}
        ${st.fuelIn ? `<p>Fuel: <b>fresh gas</b> &#10003;</p>` : `<div class="dialog-actions"><button class="btn" id="r-fuel">Add fresh gas</button></div>`}`;
    }
    function pickOil(k) {
      const s = FRG.Game.state, cold = s.season !== "Summer";
      if (k === "drain pan") { say("No: used oil is dirty and worn out. It goes to the recycling depot at the salvage yard.", "bad"); FRG.Grades.record("6.6", 0, 0.5, { job: E.job, step: "oil" }); if (FRG.Audio) FRG.Audio.sfx("bad"); return; }
      const right = cold ? k === "10W-30" : true;
      FRG.Grades.record("5.5", right ? 1 : 0.4, 0.5, { job: E.job, step: "oil" });
      FRG.Grades.record("6.6", 1, 0.25, { job: E.job, step: "oil" });
      st.oilPick = k;
      msg = right ? (cold ? "Good pick. Thin oil flows fast on a cold start, so the engine is protected sooner." : "Fine for warm weather.") : "It'll work, but SAE 30 is thick when cold. On a cold morning it's slow to reach the parts. 10W-30 is better now.";
      cls = right ? "good" : "bad";
      if (st.fuelIn) st.phase = "start";
      save(); render();
    }

    /* ------------- clicking */
    function where(e) { const r = cv.getBoundingClientRect(); return B.toDrawing(cv, (e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); }
    const inBox = (x, y, b, pad) => x >= b[0] - (pad || 0) && x <= b[0] + b[2] + (pad || 0) && y >= b[1] - (pad || 0) && y <= b[1] + b[3] + (pad || 0);
    function hitEngine(x, y) {
      // the top-most part under the pointer (drain points first, they're small)
      for (const id of ["fuel", "oil"]) if (inBox(x, y, PARTS[id].box, 3)) return id;
      const on = SOLID.filter((id) => st.on.includes(id)).sort((p, q) => PARTS[q].z - PARTS[p].z);
      return on.find((id) => inBox(x, y, PARTS[id].box)) || null;
    }
    function hitTray(x, y) {
      for (const id of SOLID) { if (st.on.includes(id)) continue; const [sx, sy] = slotOf(id); if (Math.abs(x - sx) <= 20 && Math.abs(y - sy) <= 15) return id; }
      return null;
    }
    cv.onmousemove = (e) => {
      if (scene) return;
      const [x, y] = where(e);
      hover = st.phase === "tear" ? hitEngine(x, y) : st.phase === "build" ? (hitTray(x, y) || hitEngine(x, y)) : null;
      cv.style.cursor = hover ? "pointer" : "default";
    };
    cv.onmouseleave = () => { hover = null; };
    cv.onclick = (e) => {
      if (busy || scene) { if (scene && scene.click) scene.click(where(e)); return; }
      const [x, y] = where(e);
      if (st.phase === "tear") { const id = hitEngine(x, y); if (id) tearOff(id); }
      else if (st.phase === "build") { const id = hitTray(x, y); if (id) putOn(id); else if (hitEngine(x, y)) say("That part's already on. Pick a part from the tray.", ""); }
    };
    function miss(text) { st.miss[st.phase] = (st.miss[st.phase] || 0) + 1; stepMiss++; if (FRG.Audio) FRG.Audio.sfx("bad"); say(text, "bad"); save(); render(); }
    function tearOff(id) {
      const P = PARTS[id];
      if (P.drain) {
        if (st.drained[id]) return say("Already drained.", "");
        st.drained[id] = true; lastPart = id; stepMiss = 0; if (FRG.Audio) FRG.Audio.sfx("click");
        say(id === "fuel" ? "Fuel drained into the gas can." : "Oil drained into the pan. It goes to recycling.", "good");
        save(); render(); return;
      }
      const block = (P.off || []).filter((q) => PARTS[q].drain ? !st.drained[q] : st.on.includes(q));
      if (block.length) {
        const q = block[0];
        return miss(PARTS[q].drain ? `Not yet. ${q === "fuel" ? "Drain the fuel first, or it spills everywhere." : "Drain the oil first, or it pours out when the cover comes off."}` : `Not yet. The ${PARTS[q].name.toLowerCase()} is in the way. Take it off first.`);
      }
      stepMiss = 0; lastPart = id;
      move(id, "off", () => {
        st.on = st.on.filter((q) => q !== id);
        if (!st.on.length) { st.phase = "inspect"; say("All apart. Every part is clean and laid out in order: that makes reassembly easy.", "good"); }
        else say(`${P.name}: off.`, "good");
        save(); render();
      });
    }
    function putOn(id) {
      const P = PARTS[id];
      const need = under(id).filter((u) => !st.on.includes(u));
      if (need.length) return miss(`Not yet. The ${PARTS[need[0]].name.toLowerCase()} has to go on before the ${P.name.toLowerCase()}.`);
      stepMiss = 0; lastPart = id;
      move(id, "on", () => {
        st.on.push(id);
        const after = () => {
          if (st.on.length === SOLID.length) { st.phase = "fill"; say("Every part is back on.", "good"); }
          else say(`${P.name}: on.`, "good");
          save(); render();
        };
        if (id === "cam") return timingGame(after);
        if (id === "head") return adjustGame("valve", after);
        if (id === "coil") return adjustGame("air", after);
        after();
      });
    }
    function move(id, dir, done) {
      busy = true; if (FRG.Audio) FRG.Audio.sfx("click");
      st.anim = { id, dir, t: 0 };
      const step = () => { st.anim.t += 1 / 22; if (st.anim.t >= 1) { st.anim = null; busy = false; done(); } else requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }

    /* ------------- the measuring and setting games (drawn on the big picture) */
    function ringGame() {
      let tries = 0, found = null;
      scene = { draw: (c) => drawRing(c, found) };
      const blades = BLADES.map((v) => `<button class="chip" data-b="${v}">${v.toFixed(2)}</button>`).join("");
      el.innerHTML = `
        <p><b>Measure the ring end gap</b></p>
        <p>Push the ring into the cylinder. Slide feeler blades into the gap in the ring until one slides in with a light drag.</p>
        <div class="tool-tray">${blades}</div>
        <p class="item-meta">Spec: ${RING.lo.toFixed(2)} to ${RING.hi.toFixed(2)} mm. Over ${RING.limit.toFixed(2)} mm, the ring is worn out.</p>
        <p class="wo-feedback" id="r-fb"></p>
        <div id="r-decide"></div>`;
      el.querySelectorAll("[data-b]").forEach((x) => (x.onclick = () => {
        const v = Number(x.dataset.b), g = E.ring; tries++;
        const fb = el.querySelector("#r-fb");
        if (v < g - 0.06) { fb.textContent = `${v.toFixed(2)} mm: it slides in with no drag at all. The gap is bigger. Try a thicker blade.`; fb.className = "wo-feedback"; }
        else if (v > g + 0.06) { fb.textContent = `${v.toFixed(2)} mm: it won't go in. The gap is smaller. Try a thinner blade.`; fb.className = "wo-feedback"; }
        else {
          found = v; fb.textContent = `${v.toFixed(2)} mm: a light drag. The gap is about ${v.toFixed(2)} mm.`; fb.className = "wo-feedback good";
          if (FRG.Audio) FRG.Audio.sfx("good");
          el.querySelector("#r-decide").innerHTML = `<p>Is this ring OK?</p><div class="pick-list">
            <button class="pick" data-d="ok">In spec: clean it and use it again</button>
            <button class="pick" data-d="worn">Worn out: replace the rings</button></div>`;
          el.querySelectorAll("[data-d]").forEach((d) => (d.onclick = () => decide(d.dataset.d, tries)));
        }
      }));
    }
    function decide(pick, tries) {
      const worn = E.ring > RING.limit, right = (pick === "worn") === worn;
      const mScore = tries <= 3 ? 1 : tries <= 5 ? 0.8 : 0.6;
      FRG.Grades.record("3.11", right ? mScore : 0.2, 1, { job: E.job, step: "rings" });
      st.rings = pick;
      if (!right) {
        if (FRG.Audio) FRG.Audio.sfx("bad");
        const fb = el.querySelector("#r-fb");
        fb.className = "wo-feedback bad";
        fb.textContent = worn ? `Look again: ${E.ring.toFixed(2)} mm is more than the ${RING.limit.toFixed(2)} mm limit. Worn rings let gas leak past: low compression, oil burning, hard starts.` : `${E.ring.toFixed(2)} mm is inside the spec. These rings are fine. Replacing good parts costs the customer money.`;
        el.querySelectorAll("[data-d]").forEach((d) => (d.disabled = true));
        const nx = document.createElement("div"); nx.className = "dialog-actions"; nx.innerHTML = `<button class="btn btn-primary">OK</button>`;
        el.appendChild(nx); nx.firstChild.onclick = () => finishInspect(worn);
        return;
      }
      if (FRG.Audio) FRG.Audio.sfx("good");
      finishInspect(worn);
    }
    function finishInspect(worn) {
      scene = null;
      if (worn) {
        st.phase = "wait";
        msg = "The rings are worn out. They need replacing before the engine goes back together."; cls = "bad";
        const inv = FRG.Game.state.inv || {};
        if (inv[E.needPart]) { msg = "Good thing you have new rings on the shelf."; cls = "good"; }
      } else { st.phase = "build"; msg = "Rings are good. Now reassemble: last part off is the first part on."; cls = "good"; }
      save(); render();
    }
    function drawRing(c, found) {
      K.title(c, "Ring end gap");
      circ(c, 120, 120, 70, SOFT);                       // the cylinder, from above
      c.save(); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(120, 120, 64, -Math.PI / 2 + 0.12, Math.PI * 1.5 - 0.12); c.stroke(); c.restore();
      line(c, [[112, 40], [120, 20]], HOT, 3); line(c, [[128, 40], [120, 20]], HOT, 1);
      K.label(c, "the gap in the ring", 190, 34, 120, 56, HOT);
      txt(c, found ? `measured: ${found.toFixed(2)} mm` : "slide blades into the gap", 290, 120, { size: 12, w: 800, col: found ? OK : SOFT });
      txt(c, `spec: ${RING.lo.toFixed(2)}-${RING.hi.toFixed(2)} mm`, 290, 140, { size: 11, col: SOFT });
      txt(c, `worn: over ${RING.limit.toFixed(2)} mm`, 290, 156, { size: 11, col: SOFT });
    }

    // set a gap with an adjuster, then check it with the spec blade
    function adjustGame(kind, done) {
      const V = kind === "valve" ? E.valve : E.air;
      let mm = V.start, checks = 0, blade = null;
      const T = kind === "valve"
        ? { title: "Set the valve clearance", what: `The gap between the rocker arm and the valve stem should be <b>${V.spec.toFixed(2)} mm</b>. Turn the rocker nut.`, tight: "Turn the nut in (smaller gap)", loose: "Turn the nut out (bigger gap)", why: "Too small and the valve can't close all the way. Too big and it clatters and opens late." }
        : { title: "Set the coil air gap", what: `The gap between the coil and the flywheel magnet should be <b>${V.spec.toFixed(2)} mm</b>. Slide the coil.`, tight: "Slide the coil closer", loose: "Slide the coil away", why: "Too big a gap and the spark is weak. Too small and the magnet hits the coil." };
      scene = { draw: (c) => drawAdjust(c, kind, mm, blade, V.spec) };
      el.innerHTML = `
        <p><b>${T.title}</b></p>
        <p>${T.what}</p>
        <div class="gap-ctrl"><button class="btn" id="a-in">${T.tight}</button><button class="btn" id="a-out">${T.loose}</button></div>
        <p class="item-meta">Then check it: pick a feeler blade.</p>
        <div class="tool-tray">${[0.05, 0.10, 0.15, 0.20, 0.30, 0.40].map((v) => `<button class="chip" data-b="${v}">${v.toFixed(2)}</button>`).join("")}</div>
        <p class="wo-feedback" id="a-fb"></p>`;
      const fb = el.querySelector("#a-fb");
      const set = (d) => { mm = Math.max(0.02, Math.min(0.8, Math.round((mm + d) * 100) / 100)); blade = null; fb.textContent = ""; fb.className = "wo-feedback"; };
      el.querySelector("#a-in").onclick = () => set(-0.05);
      el.querySelector("#a-out").onclick = () => set(0.05);
      el.querySelectorAll("[data-b]").forEach((x) => (x.onclick = () => {
        blade = Number(x.dataset.b); checks++;
        const d = blade - mm;
        if (Math.abs(d) <= 0.025) {
          if (Math.abs(blade - V.spec) < 0.01) {
            if (FRG.Audio) FRG.Audio.sfx("good");
            FRG.Grades.record("3.11", checks <= 2 ? 1 : checks <= 4 ? 0.8 : 0.6, 0.5, { job: E.job, step: kind });
            fb.className = "wo-feedback good"; fb.textContent = `The ${V.spec.toFixed(2)} mm blade slides in with a light drag. Set. ${T.why}`;
            const nx = document.createElement("div"); nx.className = "dialog-actions"; nx.innerHTML = `<button class="btn btn-primary">Next</button>`;
            el.appendChild(nx); nx.firstChild.onclick = () => { scene = null; done(); };
            el.querySelectorAll("button:not(.btn-primary)").forEach((b) => (b.disabled = true));
          } else { fb.className = "wo-feedback"; fb.textContent = `The ${blade.toFixed(2)} mm blade slides in with a light drag, so the gap is ${blade.toFixed(2)} mm. The spec is ${V.spec.toFixed(2)} mm.`; }
        } else if (d < 0) { fb.className = "wo-feedback"; fb.textContent = `The ${blade.toFixed(2)} mm blade slides in loose. The gap is bigger than ${blade.toFixed(2)} mm.`; }
        else { fb.className = "wo-feedback"; fb.textContent = `The ${blade.toFixed(2)} mm blade won't fit. The gap is smaller than ${blade.toFixed(2)} mm.`; }
      }));
    }
    function drawAdjust(c, kind, mm, blade, spec) {
      K.title(c, kind === "valve" ? "Valve clearance" : "Coil air gap");
      const gpx = mm * 90;   // zoomed in a lot
      if (kind === "valve") {
        // the valve stem (bottom) and the rocker arm tip (top), with the gap between
        box(c, 150, 120, 24, 80, null, INK); txt(c, "valve stem", 162, 206, { size: 10, col: SOFT });
        const ry = 120 - gpx;
        c.save(); c.beginPath(); c.moveTo(80, ry - 26); c.lineTo(230, ry - 26); c.lineTo(230, ry - 10); c.lineTo(176, ry); c.lineTo(146, ry); c.lineTo(80, ry - 10); c.closePath(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.restore();
        txt(c, "rocker arm", 110, ry - 34, { size: 10, col: SOFT });
        if (blade) box(c, 120, 120 - blade * 90 / 2 - 1, 90, Math.max(2, blade * 90 / 2 * 2 * 0.5), "rgba(255,210,122,.6)", null);
        line(c, [[250, ry], [250, 120]], HOT, 1.5); txt(c, `gap ${mm.toFixed(2)} mm`, 300, (ry + 120) / 2, { size: 12, w: 800, col: Math.abs(mm - spec) <= 0.025 ? OK : HOT });
      } else {
        // the flywheel rim (bottom) and the coil legs (top)
        c.save(); c.beginPath(); c.arc(170, 330, 200, -Math.PI * 0.68, -Math.PI * 0.32); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.restore();
        box(c, 150, 120, 40, 12, BAD, null); txt(c, "magnet", 170, 145, { size: 10, col: SOFT });
        const cy = 120 - gpx;
        box(c, 120, cy - 60, 100, 40, null, INK); box(c, 126, cy - 20, 18, 20, null, INK); box(c, 196, cy - 20, 18, 20, null, INK);
        txt(c, "ignition coil", 170, cy - 40, { size: 11, col: SOFT });
        line(c, [[240, cy], [240, 120]], HOT, 1.5); txt(c, `gap ${mm.toFixed(2)} mm`, 292, (cy + 120) / 2, { size: 12, w: 800, col: Math.abs(mm - spec) <= 0.025 ? OK : HOT });
        if (blade) box(c, 110, 120 - Math.min(gpx, blade * 90) - 1, 120, 2.5, "rgba(255,210,122,.8)", null);
      }
      txt(c, `spec: ${spec.toFixed(2)} mm`, 300, 196, { size: 11, col: SOFT });
    }

    // line up the dot on the crankshaft gear with the dot on the camshaft gear, then drop the cam in
    function timingGame(done) {
      let crank = (2 + Math.floor(Math.random() * 8)) * (Math.PI / 6), tries = 0;
      scene = { draw: (c) => drawTiming(c, crank) };
      el.innerHTML = `
        <p><b>Line up the timing marks</b></p>
        <p>The crankshaft gear has a dot. The camshaft gear has a dot. Turn the crankshaft until its dot points at the camshaft, then put the camshaft in with the dots facing each other.</p>
        <div class="gap-ctrl"><button class="btn" id="t-l">Turn the crank back</button><button class="btn" id="t-r">Turn the crank forward</button></div>
        <div class="dialog-actions"><button class="btn btn-primary" id="t-drop">Put the camshaft in</button></div>
        <p class="wo-feedback" id="t-fb"></p>`;
      el.querySelector("#t-l").onclick = () => { crank -= Math.PI / 6; };
      el.querySelector("#t-r").onclick = () => { crank += Math.PI / 6; };
      el.querySelector("#t-drop").onclick = () => {
        tries++;
        const k = ((Math.round(crank / (Math.PI / 6)) % 12) + 12) % 12;
        st.timingOk = k === 0;
        scene = null;
        FRG.Grades.record("3.10", st.timingOk ? 1 : 0, 0.5, { job: E.job, step: "timing" });
        if (FRG.Audio) FRG.Audio.sfx("click");
        done();
      };
    }
    function drawTiming(c, crank) {
      K.title(c, "Timing marks");
      const cx = 120, cy = 140, r1 = 28, kx = 120 + 28 + 44, ky = 140 - 0, r2 = 44;
      // crank gear (small) and cam gear (twice as big: it turns once for every two crank turns)
      circ(c, cx, cy, r1, INK);
      for (let k = 0; k < 16; k++) { const t = crank + k * Math.PI / 8; line(c, [[cx + Math.cos(t) * r1, cy + Math.sin(t) * r1], [cx + Math.cos(t) * (r1 + 5), cy + Math.sin(t) * (r1 + 5)]], INK, 2); }
      const dm = [cx + Math.cos(crank) * (r1 - 8), cy + Math.sin(crank) * (r1 - 8)];
      circ(c, dm[0], dm[1], 4, null, HOT);
      txt(c, "crankshaft gear", cx, cy + r1 + 18, { size: 10, col: SOFT });
      c.save(); c.setLineDash([4, 4]); circ(c, kx + 6, ky, r2, SOFT); c.restore();
      circ(c, kx + 6 + Math.cos(Math.PI) * (r2 - 8), ky, 4, null, HOT);
      txt(c, "camshaft goes here", kx + 6, ky + r2 + 14, { size: 10, col: SOFT });
      const lined = ((Math.round(crank / (Math.PI / 6)) % 12) + 12) % 12 === 0;
      txt(c, lined ? "the dots face each other" : "the dots don't line up yet", 180, 40, { size: 12, w: 800, col: lined ? OK : HOT });
    }

    /* ------------- the first start */
    function pull() {
      busy = true;
      if (!st.timingOk) {
        let t = 0; scene = { draw: (c, now) => drawEngineView(c, now, t) };
        if (FRG.Audio) FRG.Audio.sfx("bad");
        say("Pop... bang... it won't run.", "bad");
        setTimeout(() => {
          scene = { draw: (c) => drawWhyTiming(c) };
          el.innerHTML = `<p><b>It won't run</b></p>
            <p>The timing marks weren't lined up when the camshaft went in. Now the valves open at the wrong time: the spark fires while a valve is open, so the burning gas escapes instead of pushing the piston.</p>
            <p>Take the crankcase cover off, lift the camshaft out, and line up the dots.</p>
            <div class="dialog-actions"><button class="btn btn-primary" id="r-fix">Fix the timing</button></div>`;
          el.querySelector("#r-fix").onclick = () => { busy = false; FRG.Grades.record("3.10", 0.3, 0.5, { job: E.job, step: "timing" }); timingGame(() => { busy = false; st.phase = "start"; save(); render(); say("Timing fixed. Try the cord again.", "good"); }); };
        }, 1400);
        return;
      }
      if (FRG.Audio) { FRG.Audio.sfx("good"); }
      st.phase = "done"; st.runAt = performance.now();
      scene = { draw: (c, now) => drawEngineView(c, now, 1) };
      const sc = { tear: st.miss.tear || 0, build: st.miss.build || 0 };
      const pscore = (m) => (m === 0 ? 1 : m <= 2 ? 0.85 : m <= 4 ? 0.7 : 0.5);
      FRG.Grades.record("3.10", pscore(sc.tear), 1, { job: E.job, step: "teardown" });
      FRG.Grades.record("3.10", pscore(sc.build), 1, { job: E.job, step: "reassembly" });
      save();
      el.innerHTML = `<p><b>It runs!</b></p><p>Listen to it: suck, squeeze, bang, blow, hundreds of times a minute.</p>
        <div id="r-q"></div>`;
      FRG.Jobs.questionGame(el.querySelector("#r-q"), {
        q: "Which stroke turns the fuel's energy into motion?",
        options: ["Power: the burning mix pushes the piston down", "Intake: fuel and air come in", "Exhaust: the burnt gas goes out"], answer: 0,
        why: "Only the power stroke pushes. The flywheel's spin carries the engine through the other three strokes."
      }, (right) => {
        FRG.Grades.record("3.12", right ? 1 : 0, 1, { job: E.job, step: "question" });
        FRG.Grades.record("4.5", right ? 1 : 0.5, 0.5, { job: E.job, step: "question" });
        cancelAnimationFrame(raf);
        f.rebuild = null;
        onDone({ misses: sc });
      }, false, 4);
    }
    function drawEngineView(c, now, running) {
      const shake = running ? Math.sin(now / 18) * 1.2 : Math.sin(now / 50) * 0.6;
      c.save(); c.translate(shake, 0);
      drawEngine(c, st, running ? now / 40 : now / 300, {});
      c.restore();
      if (running) for (let k = 0; k < 4; k++) { const p = ((now / 600 + k / 4) % 1); c.save(); c.globalAlpha = (1 - p) * 0.5; circ(c, 200 + p * 40, 70 - p * 30, 4 + p * 8, null, "rgba(234,242,251,.6)"); c.restore(); }
      K.title(c, running ? "It runs!" : "Pull...");
    }
    function drawWhyTiming(c) {
      K.title(c, "Why it won't run");
      // a cylinder at the power stroke with the exhaust valve open: the flame escapes
      line(c, [[100, 60], [100, 170]], INK); line(c, [[160, 60], [160, 170]], INK); line(c, [[100, 60], [160, 60]], INK);
      box(c, 102, 120, 56, 28, "#2a5e95");
      c.save(); c.globalAlpha = 0.6; c.fillStyle = BAD; c.fillRect(102, 62, 56, 56); c.restore();
      line(c, [[148, 40], [148, 70]], INK, 2); line(c, [[140, 70], [156, 70]], INK, 3);
      for (let k = 0; k < 3; k++) line(c, [[156 + k * 6, 66 - k * 4], [176 + k * 10, 40 - k * 6]], BAD, 2);
      K.label(c, "exhaust valve open during the power stroke", 190, 110, 152, 72, BAD);
      K.label(c, "the push leaks out, so the piston barely moves", 190, 150, 140, 134, SOFT);
    }

    /* ------------- drawing loop */
    function paint(now) {
      if (!document.body.contains(cv)) { cancelAnimationFrame(raf); return; }
      const c = K.base(cv);
      if (scene) scene.draw(c, now);
      else {
        const a = 0;
        drawEngine(c, st, a, {});
        drawTray(c, st, st.phase === "build" ? hover : null);
        // the part moving to or from the tray
        if (st.anim) {
          const id = st.anim.id, [x, y, w, h] = PARTS[id].box, [sx, sy] = slotOf(id);
          const t = ease(st.anim.dir === "off" ? st.anim.t : 1 - st.anim.t);
          const s1 = Math.min(36 / w, 26 / h, 0.9);
          drawInSlot(c, id, lerp(x + w / 2, sx, t), lerp(y + h / 2, sy, t) - Math.sin(t * Math.PI) * 18, lerp(1, s1, t), 0);
        }
        // hover: the part's name
        if (hover && !st.anim) {
          const onEngine = st.on.includes(hover) || PARTS[hover].drain;
          const [bx, by, bw, bh] = onEngine ? PARTS[hover].box : (() => { const [sx, sy] = slotOf(hover); return [sx - 20, sy - 15, 40, 30]; })();
          c.save(); c.setLineDash([4, 3]); c.strokeStyle = HOT; c.lineWidth = 1.5; c.strokeRect(bx - 2, by - 2, bw + 4, bh + 4); c.restore();
          const name = PARTS[hover].name;
          c.save(); c.font = "700 11px Archivo, Arial"; const tw = c.measureText(name).width + 10; const lx = Math.min(350 - tw, Math.max(6, bx + bw / 2 - tw / 2)), ly = Math.max(14, by - 12);
          c.fillStyle = "rgba(15,40,70,.92)"; c.fillRect(lx, ly - 9, tw, 18); c.fillStyle = HOT; c.textBaseline = "middle"; c.fillText(name, lx + 5, ly); c.restore();
        }
        // after two misses (or in guided mode), the next part pulses
        const nx = st.phase === "tear" ? nextTear() : st.phase === "build" ? nextBuild() : null;
        if (nx && (guide || stepMiss >= 2) && !st.anim) {
          const k = 0.5 + 0.5 * Math.sin(now / 180);
          const [bx, by, bw, bh] = st.phase === "build" ? (() => { const [sx, sy] = slotOf(nx); return [sx - 20, sy - 15, 40, 30]; })() : PARTS[nx].box;
          c.save(); c.strokeStyle = `rgba(255,210,122,${0.35 + 0.6 * k})`; c.lineWidth = 2.5; c.strokeRect(bx - 4 - k * 2, by - 4 - k * 2, bw + 8 + k * 4, bh + 8 + k * 4); c.restore();
        }
      }
      strokePicture(strokeCv, now - t0, lastPart ? PARTS[lastPart].stroke : null, lastPart && PARTS[lastPart].stroke != null ? PARTS[lastPart].name : null);
      raf = requestAnimationFrame(paint);
    }
    render(); raf = requestAnimationFrame(paint);
    return { stop: () => cancelAnimationFrame(raf), state: st };
  }

  return { open, ENGINES, PARTS, ORDER };
})();
