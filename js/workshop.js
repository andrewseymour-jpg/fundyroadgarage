window.FRG = window.FRG || {};

/**
 * FRG.Workshop: hands-on repairs and interactive explainers, drawn in the blueprint style.
 *
 *   hands(el, cv, sceneId, opts, onDone)   a repair done on the drawing: pick a tool, then click the part.
 *                                         Steps must be done in a safe order; doing one early explains why not.
 *                                         opts: { show: show the next step in words (Helper and Level 1),
 *                                                 game(name, el, done): runs an embedded minigame (the spark plug gap),
 *                                                 mm: pad thickness for the brake job }
 *                                         onDone(score 0..1)
 *   explore(cv, id, el, quiz)             an interactive picture (gears, hydraulics, circuit, diesel, spark) with
 *                                         its controls in el. Returns a stop() function.
 *   SCENES, EXPLORERS                     the content (each scene: title, tools, steps, parts(stage), draw(c, stage, t))
 *
 * Also adds the "read it yourself" test pictures to FRG.Blueprint: plugRead, fuelRead, padRead, voltRead,
 * terminalsRead, sparkRead, rotorRead. These show what a tech would see, with a reference chart, and no answer.
 */
FRG.Workshop = (function () {
  const B = FRG.Blueprint, K = B.kit;
  const { INK, SOFT, HOT, BAD, OK } = K;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const line = K.line, rect = K.rect, circ = K.circ, label = K.label, title = K.title;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  function fillRect(c, x, y, w, h, fill, stroke) { c.save(); if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (stroke !== null) { c.strokeStyle = stroke || INK; c.strokeRect(x, y, w, h); } c.restore(); }
  function poly(c, pts, fill, stroke, w) { c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke !== null) { c.strokeStyle = stroke || INK; c.lineWidth = w || 2; c.stroke(); } c.restore(); }
  function txt(c, t, x, y, o) { o = o || {}; c.save(); c.fillStyle = o.col || INK; c.font = `${o.w || 600} ${o.size || 12}px Archivo, Arial, sans-serif`; c.textAlign = o.align || "center"; c.textBaseline = "middle"; c.fillText(t, x, y); c.restore(); }
  function arrow(c, x0, y0, x1, y1, col, w) {
    line(c, [[x0, y0], [x1, y1]], col, w || 2);
    const a = Math.atan2(y1 - y0, x1 - x0), h = 7 + (w || 2);
    poly(c, [[x1, y1], [x1 - Math.cos(a - 0.45) * h, y1 - Math.sin(a - 0.45) * h], [x1 - Math.cos(a + 0.45) * h, y1 - Math.sin(a + 0.45) * h]], col || INK, null);
  }
  function nut(c, x, y, col) { c.save(); c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6); } c.closePath(); c.fillStyle = col || INK; c.fill(); c.restore(); }
  // a stage value that moves from its old value to its new one while the last step animates
  const at = (st, t, from, n, a, b) => (st > n ? b : st === n ? lerp(a, b, ease(t)) : a);

  /* ======================================================================= the repairs */
  const SCENES = {};

  /* ---------------------------------------------------------- brake pads */
  SCENES.brake = {
    title: "Replace the brake pads",
    tools: [["lug", "Lug wrench"], ["jack", "Floor jack"], ["stand", "Jack stand"], ["hands", "Hands"], ["wrench", "Wrench"], ["clamp", "C-clamp"], ["pads", "New pads"], ["torque", "Torque wrench"]],
    steps: [
      { tool: "lug", part: "nuts", alt: ["wheel"], say: "Loosen the lug nuts (don't take them off yet).", done: "Lug nuts loose. They stay on for now." },
      { tool: "jack", part: "jackPoint", say: "Lift the car with the floor jack at the jack point.", done: "The car is up.", before: "Loosen the lug nuts first, while the tire is on the ground. In the air, the wheel just spins." },
      { tool: "stand", part: "standPoint", say: "Put a jack stand under the frame.", done: "Jack stand set. Now it's safe to take the wheel off.", before: "Lift the car with the jack first." },
      { tool: "hands", altTool: ["lug"], part: "wheel", alt: ["nuts"], say: "Take the lug nuts off and pull the wheel.", done: "Wheel off. There's the rotor and the caliper.", before: "Put a jack stand under the car first. Never trust a jack alone." },
      { tool: "wrench", part: "caliper", say: "Unbolt the caliper and swing it up.", done: "Caliper swung up. Hang it, don't let it pull on the brake hose.", before: "Take the wheel off first." },
      { tool: "hands", part: "pads", say: "Take out the old pads.", done: (o) => `Old pads out. Only ${o.mm || 1} mm left: metal was grinding on the rotor.`, before: "Unbolt the caliper and swing it up first." },
      { tool: "clamp", part: "piston", alt: ["caliper"], say: "Push the caliper piston back in with the C-clamp.", done: "Piston pushed back. Now there's room for thick new pads.", before: "Take the old pads out first." },
      { tool: "pads", part: "pads", say: "Put in the new pads.", done: "New pads in: 10 mm thick.", before: "Push the caliper piston back first, or the thick new pads won't fit." },
      { tool: "wrench", part: "caliper", say: "Swing the caliper down and bolt it on.", done: "Caliper bolted on.", before: "Put the new pads in first." },
      { tool: "hands", altTool: ["lug"], part: "wheelOff", alt: ["rotor"], say: "Put the wheel back on and snug the nuts.", done: "Wheel on, nuts snug.", before: "Bolt the caliper back on first." },
      { tool: "jack", part: "jackPoint", say: "Take the stand out and lower the car.", done: "Car down on its wheels.", before: "Finish the brakes and put the wheel back on first." },
      { tool: "torque", part: "nuts", alt: ["wheel"], say: "Tighten the lug nuts with the torque wrench.", done: "Tightened to spec, in a star pattern.", before: "Lower the car first. On the ground the wheel can't spin while you tighten." },
      { tool: "hands", part: "pedal", say: "Pump the brake pedal until it's firm.", done: "The pedal is firm. Always do this before you drive.", before: "Tighten the lug nuts first." }
    ],
    geo(st, t) {
      const L = 24 * (st < 1 ? 0 : st === 2 ? ease(t) : st >= 2 && st < 11 ? 1 : st === 11 ? 1 - ease(t) : 0);
      const wc = [120, 156 - L];
      const wheelOn = st < 4 || st >= 10;
      const calUp = st >= 5 && st < 9;
      const cal = st === 5 ? [lerp(wc[0] + 24, wc[0] + 12, ease(t)), lerp(wc[1] - 22, wc[1] - 62, ease(t))] : st === 9 ? [lerp(wc[0] + 12, wc[0] + 24, ease(t)), lerp(wc[1] - 62, wc[1] - 22, ease(t))] : calUp ? [wc[0] + 12, wc[1] - 62] : [wc[0] + 24, wc[1] - 22];
      return { L, wc, wheelOn, calUp, cal };
    },
    parts(st) {
      const g = this.geo(st, 1), P = [];
      if (g.wheelOn) { P.push({ id: "nuts", name: "Lug nuts", x: g.wc[0], y: g.wc[1], r: 16 }); P.push({ id: "wheel", name: "Wheel", x: g.wc[0], y: g.wc[1], r: 40 }); }
      else {
        P.push({ id: "wheelOff", name: "Wheel (off the car)", x: 50, y: 188, r: 26 });
        P.push({ id: "caliper", name: "Caliper", x: g.cal[0], y: g.cal[1], r: 15 });
        P.push({ id: "rotor", name: "Rotor", x: g.wc[0] - 10, y: g.wc[1] + 10, r: 22 });
        if (g.calUp) { P.push({ id: "pads", name: "Pad slots in the bracket", x: g.wc[0] + 24, y: g.wc[1] - 18, r: 10 }); P.push({ id: "piston", name: "Caliper piston", x: g.cal[0], y: g.cal[1] + 17, r: 10 }); }
      }
      P.push({ id: "jackPoint", name: "Jack point", x: 212, y: 147 - g.L, r: 11 });
      P.push({ id: "standPoint", name: "Frame (for a jack stand)", x: 248, y: 147 - g.L, r: 11 });
      P.push({ id: "pedal", name: "Brake pedal", x: 318, y: 48, r: 18 });
      return P;
    },
    draw(c, st, t, o) {
      const g = this.geo(st, t), L = g.L, [wx, wy] = g.wc;
      line(c, [[10, 196], [350, 196]], SOFT, 1.5);
      // the car's front corner
      c.save(); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath();
      c.moveTo(18, 140 - L); c.lineTo(18, 112 - L); c.lineTo(60, 100 - L); c.lineTo(180, 94 - L); c.lineTo(228, 58 - L); c.lineTo(350, 58 - L);
      c.moveTo(18, 140 - L); c.lineTo(72, 140 - L); c.arc(wx, wy, 48, Math.PI, 0); c.lineTo(350, 140 - L); c.stroke(); c.restore();
      fillRect(c, 205, 140 - L, 14, 5, "rgba(255,255,255,.25)", INK); fillRect(c, 241, 140 - L, 14, 5, "rgba(255,255,255,.25)", INK);
      // jack and stand
      const jackOn = st >= 2 && st < 11 || (st === 11 && t < 0.9) || (st === 2);
      if (jackOn) { const top = 145 - L; poly(c, [[190, 196], [290, 196], [290, 184], [190, 184]], "rgba(255,210,122,.15)", HOT); line(c, [[200, 184], [212, top + 4]], HOT, 4); fillRect(c, 204, top, 16, 4, HOT, null); line(c, [[290, 190], [335, 172]], HOT, 3); }
      if (st >= 3 && st < 11) { const a = st === 3 ? ease(t) : 1; c.save(); c.globalAlpha = a; line(c, [[236, 196], [248, 146 - L], [260, 196]], OK, 3); line(c, [[240, 180], [256, 180]], OK, 2); c.restore(); }
      // wheel, or the brake parts behind it
      if (g.wheelOn) {
        const slide = st === 10 ? ease(t) : 1;
        const cx = lerp(50, wx, slide), cy = lerp(188, wy, slide);
        circ(c, cx, cy, 38); circ(c, cx, cy, 24, SOFT);
        const tight = st >= 12, loose = st >= 1;
        for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 - Math.PI / 2; nut(c, cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, tight ? OK : loose ? HOT : INK); }
        if (st === 1 && t < 1) arrow(c, cx + 20, cy - 26, cx + 30, cy - 12, HOT, 2);
      } else {
        const off = st === 4 ? ease(t) : 1;
        const cx = lerp(wx, 50, off), cy = lerp(wy, 188, off);
        if (off < 1) { circ(c, cx, cy, 38); circ(c, cx, cy, 24, SOFT); }
        else { c.save(); c.beginPath(); c.ellipse(50, 188, 36, 8, 0, 0, 7); c.strokeStyle = INK; c.stroke(); c.beginPath(); c.ellipse(50, 188, 22, 5, 0, 0, 7); c.strokeStyle = SOFT; c.stroke(); c.restore(); }
        // rotor and hub
        circ(c, wx, wy, 32); circ(c, wx, wy, 10);
        for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 - Math.PI / 2; circ(c, wx + Math.cos(a) * 6, wy + Math.sin(a) * 6, 1.5, null, INK); }
        // the bracket and pads
        const bx = wx + 24, by = wy - 18;
        rect(c, bx - 8, by - 12, 16, 24, SOFT);
        const padsIn = st < 6 ? "old" : st === 6 ? (t < 0.5 ? "old" : null) : st >= 8 ? "new" : null;
        if (padsIn === "old" && g.calUp) { fillRect(c, bx - 6, by - 10, 3, 20, BAD, null); fillRect(c, bx + 3, by - 10, 3, 20, BAD, null); }
        if (padsIn === "new" && (g.calUp || st === 8)) { fillRect(c, bx - 7, by - 10, 5, 20, OK, null); fillRect(c, bx + 2, by - 10, 5, 20, OK, null); }
        if (st >= 6) { txt(c, "old pads", 160, 180, { col: BAD, size: 10 }); fillRect(c, 140, 188, 18, 3, BAD, null); fillRect(c, 162, 188, 18, 3, BAD, null); }
        // caliper (with its hose), and the piston
        const [kx, ky] = g.cal;
        line(c, [[kx + 8, ky - 10], [kx + 40, ky - 40], [kx + 70, ky - 44]], SOFT, 2);
        poly(c, [[kx - 13, ky - 14], [kx + 13, ky - 14], [kx + 13, ky + 14], [kx - 13, ky + 14]], "rgba(29,79,134,.9)", INK);
        if (g.calUp || st === 5) { const out = st < 7 ? 6 : st === 7 ? lerp(6, 0, ease(t)) : 0; fillRect(c, kx - 6, ky + 14, 12, out + 1, "rgba(234,242,251,.35)", INK); }
        if (st === 7 && t < 1) { line(c, [[kx - 18, ky - 18], [kx - 18, ky + 26], [kx, ky + 26]], HOT, 3); }
      }
      // pedal inset
      rect(c, 290, 14, 58, 66, SOFT); txt(c, "PEDAL", 319, 24, { size: 9, col: SOFT });
      const push = st === 13 ? Math.abs(Math.sin(t * Math.PI * 3)) : 0;
      line(c, [[330, 34], [318 - push * 8, 62]], INK, 3); fillRect(c, 308 - push * 8, 60, 18, 5, INK, null);
      if (st >= 13 && t >= 1) txt(c, "firm", 319, 74, { size: 10, col: OK });
    }
  };

  /* ---------------------------------------------------------- battery terminals */
  SCENES.terminals = {
    title: "Clean the battery terminals",
    tools: [["wrench", "Wrench"], ["brush", "Wire brush"], ["soda", "Baking soda + water"], ["hands", "Hands"]],
    steps: [
      { tool: "wrench", part: "neg", say: "Take the negative (-) cable off first.", done: "Negative off. Now a wrench touching metal can't make a spark." },
      { tool: "wrench", part: "pos", say: "Take the positive (+) cable off.", done: "Positive off.", before: "Stop: take the negative (-) cable off first. If your wrench touches the car's metal while on +, it makes a short." },
      { tool: "brush", part: "posPost", say: "Scrub the crust off the + post and clamp.", done: "Crust scrubbed off. Shiny metal again.", before: "Take the cable off the post first." },
      { tool: "soda", part: "top", say: "Wash the battery top with baking soda and water, then dry it.", done: "It fizzed: the soda cleans up battery acid. Rinsed and dried.", before: "Scrub the crust off first." },
      { tool: "wrench", part: "pos", say: "Put the positive (+) cable back on.", done: "Positive on and tight.", before: "Clean and dry everything first." },
      { tool: "wrench", part: "neg", say: "Put the negative (-) cable back on last.", done: "Negative on last. Done.", before: "Positive goes back on first. Negative goes on last." }
    ],
    clamps(st, t) {
      const neg = st === 1 ? [lerp(220, 290, ease(t)), lerp(80, 46, ease(t))] : st === 6 ? [lerp(290, 220, ease(t)), lerp(46, 80, ease(t))] : st >= 1 && st < 6 ? [290, 46] : [220, 80];
      const pos = st === 2 ? [lerp(140, 70, ease(t)), lerp(80, 46, ease(t))] : st === 5 ? [lerp(70, 140, ease(t)), lerp(46, 80, ease(t))] : st >= 2 && st < 5 ? [70, 46] : [140, 80];
      return { neg, pos };
    },
    parts(st) {
      const k = this.clamps(st, 1), P = [];
      P.push({ id: "neg", name: "Negative (-) cable clamp", x: k.neg[0], y: k.neg[1], r: 13 });
      P.push({ id: "pos", name: "Positive (+) cable clamp", x: k.pos[0], y: k.pos[1], r: 13 });
      if (st >= 2 && st < 5) P.push({ id: "posPost", name: "Positive (+) post", x: 140, y: 82, r: 10 });
      if (st >= 1 && st < 6) P.push({ id: "negPost", name: "Negative (-) post", x: 220, y: 82, r: 10 });
      P.push({ id: "top", name: "Battery top", x: 180, y: 140, r: 42 });
      return P;
    },
    draw(c, st, t) {
      rect(c, 100, 90, 160, 100); txt(c, "12 V", 180, 150, { size: 18, w: 800, col: SOFT });
      fillRect(c, 132, 78, 16, 12, "rgba(234,242,251,.2)", INK); fillRect(c, 212, 78, 16, 12, "rgba(234,242,251,.2)", INK);
      txt(c, "+", 140, 104, { size: 16, w: 800 }); txt(c, "\u2013", 220, 104, { size: 16, w: 800 });
      // crust on the + post until it's scrubbed
      const crust = st < 3 ? 1 : st === 3 ? 1 - ease(t) : 0;
      if (crust > 0) { c.save(); c.globalAlpha = crust; c.fillStyle = "rgba(190,255,220,.75)"; for (let k = 0; k < 12; k++) { c.beginPath(); c.arc(128 + (k * 11) % 28, 70 + (k * 7) % 20, 3 + (k % 3), 0, 7); c.fill(); } c.restore(); }
      if (st === 4 && t < 1) { c.save(); c.fillStyle = "rgba(255,255,255,.6)"; for (let k = 0; k < 18; k++) { c.beginPath(); c.arc(110 + (k * 37) % 140, 96 + ((k * 13 + t * 60) % 30), 2 + (k % 2), 0, 7); c.fill(); } c.restore(); }
      if (st >= 3) { txt(c, "shiny", 140, 64, { size: 9, col: OK }); }
      const k = this.clamps(st, t);
      const clamp = (p, col, anchor) => { line(c, [[p[0], p[1] - 6], [anchor[0], anchor[1]]], col, 5); fillRect(c, p[0] - 12, p[1] - 7, 24, 12, "rgba(29,79,134,.95)", INK); circ(c, p[0] + 8, p[1] - 1, 2.5, null, INK); };
      clamp(k.pos, BAD, [40, 20]); clamp(k.neg, "#c5d0db", [330, 20]);
      txt(c, "+ cable", 52, 14, { size: 10, col: BAD, align: "left" }); txt(c, "\u2013 cable", 312, 14, { size: 10, col: "#c5d0db", align: "right" });
    }
  };

  /* ---------------------------------------------------------- charging a battery */
  SCENES.charge = {
    title: "Charge the battery",
    tools: [["red", "Red clamp"], ["black", "Black clamp"], ["hands", "Hands"]],
    steps: [
      { tool: "red", part: "posPost", say: "Put the red clamp on the positive (+) post.", done: "Red on positive.", wrong: { negPost: "Red is positive. It goes on the + post." } },
      { tool: "black", part: "engine", say: "Put the black clamp on bare metal on the engine.", done: "Black on the engine block: that's ground.", wrong: { negPost: "Close! But clamp black to bare metal away from the battery. A charging battery gives off gas a spark could light.", posPost: "Black is negative. Never on the + post." }, before: "Red clamp first." },
      { tool: "hands", part: "dial", say: "Set the charger to 12 V.", done: "Set to 12 V, the same as the battery.", before: "Put both clamps on first." },
      { tool: "hands", part: "outlet", say: "Plug the charger in.", done: "Plugged in. It's charging.", before: "Clamps on and the dial set first. Power goes on last." },
      { tool: "hands", part: "screen", say: "Watch the screen until the battery is full.", done: "12.6 V: full.", before: "Plug the charger in first.", slow: true },
      { tool: "hands", part: "outlet", say: "Unplug the charger.", done: "Unplugged. Power off before the clamps come off.", before: "Wait until it's charged. Watch the screen." },
      { tool: "hands", part: "blackClamp", say: "Take the black clamp off.", done: "Black off.", before: "Unplug the charger first." },
      { tool: "hands", part: "redClamp", say: "Take the red clamp off.", done: "Red off. Done.", before: "Black clamp off first, then red." }
    ],
    parts(st) {
      const P = [{ id: "posPost", name: "Positive (+) post", x: 140, y: 92, r: 10 }, { id: "negPost", name: "Negative (-) post", x: 200, y: 92, r: 10 },
        { id: "engine", name: "Engine block (bare metal)", x: 296, y: 132, r: 40 }, { id: "dial", name: "Charger dial", x: 56, y: 150, r: 11 },
        { id: "outlet", name: "Wall outlet", x: 34, y: 40, r: 16 }, { id: "screen", name: "Charger screen", x: 56, y: 176, r: 12 }];
      if (st >= 1 && st < 8) P.push({ id: "redClamp", name: "Red clamp", x: 140, y: 86, r: 8 });
      if (st >= 2 && st < 7) P.push({ id: "blackClamp", name: "Black clamp", x: 268, y: 112, r: 9 });
      return P;
    },
    draw(c, st, t) {
      rect(c, 110, 100, 120, 80); txt(c, "12 V", 170, 146, { size: 16, w: 800, col: SOFT });
      fillRect(c, 133, 88, 14, 12, "rgba(234,242,251,.2)", INK); fillRect(c, 193, 88, 14, 12, "rgba(234,242,251,.2)", INK);
      txt(c, "+", 140, 112, { size: 14, w: 800 }); txt(c, "\u2013", 200, 112, { size: 14, w: 800 });
      // engine block
      rect(c, 256, 72, 84, 118); for (let y = 84; y < 186; y += 12) line(c, [[256, y], [340, y]], SOFT, 1); txt(c, "ENGINE", 298, 64, { size: 9, col: SOFT });
      // charger, dial, screen
      rect(c, 20, 130, 72, 60); circ(c, 56, 150, 9);
      const dialA = st >= 3 ? -0.6 : st === 2 ? lerp(-2.2, -0.6, ease(t)) : -2.2;
      line(c, [[56, 150], [56 + Math.cos(dialA) * 8, 150 + Math.sin(dialA) * 8]], HOT, 2);
      txt(c, "6V", 38, 140, { size: 8, col: SOFT }); txt(c, "12V", 76, 140, { size: 8, col: st >= 3 ? HOT : SOFT });
      fillRect(c, 34, 168, 44, 16, "rgba(0,0,0,.25)", SOFT);
      const v = st < 4 ? null : st === 4 ? 11.6 : st === 5 ? lerp(11.6, 12.6, t) : st === 6 ? 12.6 : null;
      if (v) txt(c, v.toFixed(1) + " V", 56, 176, { size: 11, w: 800, col: v >= 12.55 ? OK : HOT });
      txt(c, "CHARGER", 56, 124, { size: 9, col: SOFT });
      // the plug: dangling, or in the wall
      rect(c, 22, 26, 24, 28, SOFT); txt(c, "OUTLET", 34, 18, { size: 8, col: SOFT });
      const plugged = st >= 4 && st < 6 || (st === 4) || (st === 6 && t < 0.5);
      const pp = plugged ? [34, 40] : [70, 104];
      line(c, [[30, 130], [30, 100], [pp[0], pp[1] + 6]], SOFT, 2); fillRect(c, pp[0] - 5, pp[1] - 5, 10, 12, INK, null);
      if (st >= 4 && st < 6) { c.save(); c.globalAlpha = 0.5 + 0.5 * Math.sin(Date.now() / 200); txt(c, "charging", 56, 202, { size: 9, col: HOT }); c.restore(); }
      // the clamps on their leads
      const red = st >= 1 && st < 8 ? (st === 1 ? [lerp(100, 140, ease(t)), lerp(200, 86, ease(t))] : [140, 86]) : (st === 8 ? [lerp(140, 100, ease(t)), lerp(86, 200, ease(t))] : [100, 200]);
      const blk = st >= 2 && st < 7 ? (st === 2 ? [lerp(112, 268, ease(t)), lerp(206, 112, ease(t))] : [268, 112]) : (st === 7 ? [lerp(268, 112, ease(t)), lerp(112, 206, ease(t))] : [112, 206]);
      c.save(); c.lineWidth = 2; c.strokeStyle = BAD; c.beginPath(); c.moveTo(92, 140); c.quadraticCurveTo(120, 210, red[0], red[1]); c.stroke();
      c.strokeStyle = "#c5d0db"; c.beginPath(); c.moveTo(92, 160); c.quadraticCurveTo(160, 220, blk[0], blk[1]); c.stroke(); c.restore();
      poly(c, [[red[0] - 6, red[1] - 6], [red[0] + 6, red[1] - 6], [red[0] + 3, red[1] + 5], [red[0] - 3, red[1] + 5]], BAD, null);
      poly(c, [[blk[0] - 6, blk[1] - 6], [blk[0] + 6, blk[1] - 6], [blk[0] + 3, blk[1] + 5], [blk[0] - 3, blk[1] + 5]], "#c5d0db", null);
    }
  };

  /* ---------------------------------------------------------- mower: stale fuel */
  function mowerBody(c) {
    rect(c, 60, 150, 220, 22); circ(c, 86, 184, 12); circ(c, 254, 184, 12);
    line(c, [[60, 150], [22, 52]]); line(c, [[22, 52], [14, 48]], INK, 3);
    rect(c, 130, 92, 90, 58); for (let y = 102; y < 146; y += 9) line(c, [[130, y], [150, y]], SOFT, 1);
    rect(c, 104, 98, 24, 26, SOFT); txt(c, "air", 116, 111, { size: 8, col: SOFT });
  }
  SCENES.fuel = {
    title: "Replace the stale fuel",
    tools: [["siphon", "Siphon pump"], ["wrench", "Wrench"], ["gas", "Fresh gas"], ["hands", "Hands"]],
    steps: [
      { tool: "siphon", part: "cap", say: "Siphon the old fuel out of the tank into a gas can.", done: "Old fuel out of the tank." },
      { tool: "wrench", part: "drain", say: "Open the drain screw on the carburetor bowl.", done: "The carburetor bowl had old fuel too. Drained.", before: "Empty the tank first." },
      { tool: "gas", part: "cap", say: "Fill the tank with fresh gas.", done: "Fresh gas in.", before: "Get ALL the old fuel out first: the tank and the carburetor bowl." },
      { tool: "hands", part: "bulb", say: "Push the primer bulb 3 times.", done: "Primed: fuel is in the carburetor.", before: "Put fresh gas in first." },
      { tool: "hands", part: "cord", say: "Pull the cord.", done: "It starts! Chemical energy in the fuel becomes motion.", before: "There's no good fuel in the engine yet." },
      { tool: "hands", part: "oldCan", say: "Label the old fuel for the hazardous waste depot.", done: "Labelled. Never pour fuel on the ground or down a drain.", before: "Get the mower running first." }
    ],
    parts(st) {
      const P = [{ id: "cap", name: "Fuel tank cap", x: 166, y: 64, r: 10 }, { id: "drain", name: "Carburetor bowl drain screw", x: 236, y: 148, r: 8 },
        { id: "bulb", name: "Primer bulb", x: 234, y: 104, r: 7 }, { id: "cord", name: "Pull cord handle", x: 34, y: 92, r: 11 },
        { id: "plug", name: "Spark plug", x: 128, y: 82, r: 7 }, { id: "air", name: "Air filter", x: 116, y: 111, r: 12 }];
      if (st >= 1) P.push({ id: "oldCan", name: "Gas can of old fuel", x: 312, y: 174, r: 18 });
      return P;
    },
    draw(c, st, t) {
      mowerBody(c);
      // tank, with the fuel level showing
      rect(c, 140, 70, 52, 22); fillRect(c, 160, 58, 12, 12, null, INK);
      const lvl = st < 1 ? 1 : st === 1 ? 1 - ease(t) : st === 3 ? ease(t) : st >= 3 ? 1 : 0;
      const stale = st < 3;
      if (lvl > 0) fillRect(c, 141, 91 - 20 * lvl, 50, 20 * lvl, stale ? "rgba(201,138,42,.8)" : "rgba(255,236,150,.7)", null);
      // carburetor, bowl, primer bulb, plug
      rect(c, 222, 98, 26, 20); rect(c, 226, 118, 20, 18); circ(c, 236, 148, 3, null, INK); circ(c, 234, 104, 5);
      line(c, [[180, 92], [222, 108]], SOFT, 1.5);
      if (st === 2 && t < 1) for (let k = 0; k < 3; k++) circ(c, 236, 156 + ((t * 40 + k * 10) % 30), 2, null, "rgba(201,138,42,.9)");
      if (st === 4 && t < 1) { const sq = Math.abs(Math.sin(t * Math.PI * 3)); circ(c, 234, 104, 5 - sq * 2, null, HOT); }
      fillRect(c, 122, 78, 12, 8, null, INK);
      // pull cord
      const pull = st === 5 && t < 0.5 ? t * 2 : 0;
      line(c, [[150, 96], [34 - pull * 20, 92 + pull * 10]], SOFT, 1); fillRect(c, 26 - pull * 20, 88 + pull * 10, 16, 8, INK, null);
      if (st >= 5 && t >= 0.4 || st > 5) { c.save(); c.fillStyle = "rgba(234,242,251,.35)"; const now = Date.now() / 300; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(210 + k * 10 + (now * 6 + k * 7) % 12, 82 - k * 9 - (now * 8) % 10, 5 + k * 2, 0, 7); c.fill(); } c.restore(); txt(c, "running", 250, 70, { size: 11, w: 800, col: OK }); }
      // the gas can of old fuel
      if (st >= 1) {
        const a = st === 1 ? ease(t) : 1;
        c.save(); c.globalAlpha = a; poly(c, [[296, 196], [328, 196], [328, 158], [306, 150], [296, 158]], "rgba(201,138,42,.35)", BAD); c.restore();
        txt(c, st >= 6 ? "HAZ. WASTE" : "old fuel", 312, 206, { size: 9, col: st >= 6 ? OK : BAD });
      }
    }
  };

  /* ---------------------------------------------------------- mower: spark plug */
  SCENES.plug = {
    title: "Replace the spark plug",
    tools: [["hands", "Hands"], ["socket", "Plug socket"], ["gap", "Gap tool"]],
    steps: [
      { tool: "hands", part: "boot", say: "Pull the wire's boot off the plug.", done: "Wire off. Pull on the boot, not the wire." },
      { tool: "socket", part: "plug", say: "Take the old plug out with the plug socket.", done: "Old plug out: black and wet with soot.", before: "Take the wire off first." },
      { tool: "gap", part: "newPlug", say: "Set the gap on the new plug.", game: "gap", done: "Gap set to 0.76 mm.", before: "Take the old plug out first." },
      { tool: "socket", altTool: ["hands"], part: "hole", alt: ["newPlug"], say: "Put the new plug in.", done: "Started by hand so it can't cross-thread, then snugged with the socket.", before: "Set the gap on the new plug first." },
      { tool: "hands", part: "bootAside", say: "Push the wire's boot back on.", done: "Wire on. It clicked.", before: "Put the new plug in first." },
      { tool: "hands", part: "cord", say: "Pull the cord.", done: "It starts!", before: "Put the wire back on the plug first." }
    ],
    parts(st) {
      const P = [{ id: "cord", name: "Pull cord handle", x: 40, y: 120, r: 11 }];
      if (st < 1) P.push({ id: "boot", name: "Spark plug wire boot", x: 180, y: 34, r: 11 });
      if (st >= 1 && st < 5) P.push({ id: "bootAside", name: "Spark plug wire boot", x: 120, y: 34, r: 11 });
      if (st < 2 || st >= 4) P.push({ id: "plug", name: "Spark plug", x: 180, y: 56, r: 11 });
      if (st >= 2 && st < 4) P.push({ id: "hole", name: "Spark plug hole", x: 180, y: 72, r: 10 });
      if (st < 4) P.push({ id: "newPlug", name: "New spark plug", x: 300, y: 168, r: 18 });
      P.push({ id: "fins", name: "Cylinder head", x: 180, y: 120, r: 30 });
      return P;
    },
    draw(c, st, t) {
      // cylinder head with cooling fins
      rect(c, 120, 74, 120, 90); for (let y = 84; y < 160; y += 10) line(c, [[120, y], [240, y]], SOFT, 1);
      txt(c, "ENGINE", 180, 176, { size: 9, col: SOFT });
      // the plug in its hole
      const plugIn = st < 2 || st >= 4;
      const rise = st === 2 && t < 1 ? ease(t) * 30 : st === 4 ? (1 - ease(t)) * 30 : 0;
      if (plugIn || rise) {
        const y = 70 - rise;
        fillRect(c, 172, y - 34, 16, 12, null, INK); poly(c, [[170, y - 22], [190, y - 22], [188, y - 6], [172, y - 6]], null, INK); fillRect(c, 166, y - 6, 28, 8, null, INK);
        if (st === 4 || st > 4) txt(c, "new", 206, y - 16, { size: 9, col: OK });
      } else fillRect(c, 172, 68, 16, 6, "rgba(0,0,0,.35)", SOFT);
      // the boot and wire
      const bx = st === 1 ? lerp(180, 120, ease(t)) : st === 5 ? lerp(120, 180, ease(t)) : st >= 1 && st < 5 ? 120 : 180;
      line(c, [[60, 40], [bx - 6, 30]], SOFT, 3); fillRect(c, bx - 7, 24, 14, 20, "rgba(26,26,30,.9)", INK);
      // old and new plugs on the bench
      line(c, [[250, 190], [350, 190]], SOFT, 1);
      if (st >= 2) { c.save(); c.translate(60, 182); c.rotate(-Math.PI / 2); c.scale(0.5, 0.5); K.plug(c, 0, 0, true); c.restore(); txt(c, "old", 60, 204, { size: 9, col: BAD }); }
      if (st < 4) { c.save(); c.translate(300, 172); c.rotate(-Math.PI / 2); c.scale(0.55, 0.55); K.plug(c, 0, 0, false, st >= 3 ? 16.7 : 6); c.restore(); txt(c, st >= 3 ? "new, gapped" : "new plug", 300, 204, { size: 9, col: st >= 3 ? OK : INK }); }
      // pull cord, and running
      line(c, [[120, 120], [40, 120]], SOFT, 1); fillRect(c, 30, 116, 18, 8, INK, null);
      if (st >= 6) { c.save(); c.fillStyle = "rgba(234,242,251,.35)"; const now = Date.now() / 300; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(250 + k * 10 + (now * 6 + k * 7) % 12, 90 - k * 9 - (now * 8) % 10, 5 + k * 2, 0, 7); c.fill(); } c.restore(); txt(c, "running", 290, 60, { size: 11, w: 800, col: OK }); }
    }
  };

  /* ---------------------------------------------------------- the bicycle */
  SCENES.bike = {
    title: "Rebuild the bicycle",
    tools: [["hands", "Hands"], ["pump", "Pump"], ["allen", "Allen key"], ["oil", "Chain oil"]],
    steps: [
      { tool: "hands", part: "chain", say: "Put the chain on the front and back gears.", done: "Chain on." },
      { tool: "pump", part: "rear", say: "Pump up the back tire.", done: "50 PSI: the number printed on the tire's side." },
      { tool: "pump", part: "front", say: "Pump up the front tire.", done: "50 PSI. Both tires are hard now." },
      { tool: "allen", part: "brake", say: "Adjust the brake so the pads grab the rim.", done: "The brake pads grab the rim now." },
      { tool: "oil", part: "chain", say: "Oil the chain.", done: "Oiled last, so it doesn't pick up grit while you work.", before: "Oil the chain last, so it doesn't pick up grit while you work." }
    ],
    parts(st) {
      return [{ id: "chain", name: "Chain", x: 126, y: 168, r: 13 }, { id: "rear", name: "Back tire", x: 50, y: 172, r: 16 }, { id: "front", name: "Front tire", x: 308, y: 172, r: 16 },
        { id: "brake", name: "Front brake", x: 262, y: 96, r: 10 }, { id: "seat", name: "Seat", x: 140, y: 62, r: 11 }, { id: "bars", name: "Handlebars", x: 246, y: 58, r: 11 }];
    },
    draw(c, st, t) {
      line(c, [[10, 200], [350, 200]], SOFT, 1);
      const tire = (x, flat) => { if (flat > 0.02) { c.save(); c.beginPath(); c.ellipse(x, 150 + flat * 3, 50 + flat * 3, 50 - flat * 3, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.restore(); } else circ(c, x, 150, 50); circ(c, x, 150, 44, SOFT); };
      tire(90, st < 2 ? 1 : st === 2 ? 1 - ease(t) : 0); tire(270, st < 3 ? 1 : st === 3 ? 1 - ease(t) : 0);
      // frame
      line(c, [[90, 150], [160, 152], [140, 70], [90, 150]]); line(c, [[140, 70], [252, 74], [160, 152]]); line(c, [[252, 74], [270, 150]]); line(c, [[248, 74], [240, 54], [256, 54]]);
      fillRect(c, 128, 62, 26, 6, INK, null);
      // gears and chain
      circ(c, 160, 152, 16); circ(c, 90, 150, 7);
      if (st < 1) { c.save(); c.strokeStyle = SOFT; c.lineWidth = 2; c.beginPath(); c.moveTo(90, 157); c.quadraticCurveTo(130, 200, 150, 186); c.quadraticCurveTo(170, 176, 150, 168); c.stroke(); c.restore(); }
      else { const col = st >= 5 ? HOT : INK; line(c, [[90, 143], [160, 136]], col, 2); line(c, [[90, 157], [160, 168]], col, 2); }
      // brake: pads away from the rim until adjusted
      const gap = st < 4 ? 8 : st === 4 ? 8 * (1 - ease(t)) : 0;
      fillRect(c, 256, 100 - 3 - gap * 0, 12, 6, st >= 4 ? OK : INK, null); line(c, [[262, 100], [262, 86 - gap]], INK, 2);
      if (gap > 1) txt(c, "loose", 290, 92, { size: 9, col: BAD });
      // pressure gauge while pumping
      if ((st === 2 || st === 3) && t < 1) { circ(c, st === 2 ? 50 : 310, 60, 16); const a = -2.4 + 3.4 * ease(t); line(c, [[st === 2 ? 50 : 310, 60], [(st === 2 ? 50 : 310) + Math.cos(a) * 12, 60 + Math.sin(a) * 12]], HOT, 2); txt(c, "PSI", st === 2 ? 50 : 310, 84, { size: 8, col: SOFT }); }
      if (st >= 5 && st === 5 && t < 1) for (let k = 0; k < 4; k++) circ(c, 110 + k * 12, 140 + ((t * 30 + k * 6) % 14), 1.8, null, HOT);
    }
  };

  /* ---------------------------------------------------------- the dirt bike: chain, tires, spark plug */
  SCENES.dirtbike = {
    title: "Get the dirt bike road-ready",
    tools: [["wrench", "Wrench"], ["hands", "Hands"], ["oil", "Chain oil"], ["pump", "Pump and gauge"], ["socket", "Plug socket"], ["plug", "New spark plug"]],
    steps: [
      { tool: "wrench", part: "axle", say: "Loosen the rear axle nut.", done: "Axle nut loose. Now the back wheel can slide back a little." },
      { tool: "hands", part: "adjuster", say: "Turn the chain adjuster to take up the slack.", done: "About 3 cm of up-and-down play. Too tight wears out the chain and sprockets; too loose and it jumps off.", before: "Loosen the axle nut first, or the wheel can't move." },
      { tool: "wrench", part: "axle", say: "Tighten the axle nut.", done: "Axle tight. The wheel is straight and the chain is right.", before: "Adjust the chain first." },
      { tool: "oil", part: "chain", say: "Oil the chain.", done: "Chain oiled. A dry chain wastes power as friction and wears out fast.", before: "Set the chain slack and tighten the axle first." },
      { tool: "pump", part: "rear", say: "Pump up the back tire.", done: "15 PSI. Trail tires run soft so the knobs grip the dirt." },
      { tool: "pump", part: "front", say: "Pump up the front tire.", done: "15 PSI." },
      { tool: "socket", part: "plug", say: "Take out the old spark plug.", done: "The old plug is black and sooty: fouled from years of sitting." },
      { tool: "plug", part: "plug", say: "Gap the new plug and put it in.", game: "gap", done: "New plug in, gapped and snug.", before: "Take the old plug out first." }
    ],
    parts() {
      return [{ id: "axle", name: "Rear axle nut", x: 80, y: 150, r: 7 }, { id: "adjuster", name: "Chain adjuster", x: 48, y: 150, r: 8 }, { id: "chain", name: "Chain", x: 128, y: 172, r: 12 },
        { id: "rear", name: "Back tire", x: 80, y: 197, r: 12 }, { id: "front", name: "Front tire", x: 286, y: 197, r: 12 }, { id: "plug", name: "Spark plug", x: 190, y: 98, r: 8 },
        { id: "tank", name: "Gas tank", x: 210, y: 76, r: 12 }, { id: "seat", name: "Seat", x: 140, y: 74, r: 12 }, { id: "engine", name: "Engine", x: 180, y: 140, r: 16 }];
    },
    draw(c, st, t) {
      line(c, [[10, 208], [350, 208]], SOFT, 1);
      const tire = (x, flat) => { c.save(); c.beginPath(); c.ellipse(x, 160 + flat * 3, 46 + flat * 3, 46 - flat * 3, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.restore();
        for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10; fillRect(c, x + Math.cos(a) * (47 + flat * 2) - 1.5, 160 + flat * 3 + Math.sin(a) * (47 - flat * 2) - 1.5, 3, 3, INK, null); }
        circ(c, x, 160, 36, SOFT); };
      const slack = st < 2 ? 1 : st === 2 ? 1 - ease(t) : 0;
      const ax = 80;
      tire(ax, st < 5 ? 1 : st === 5 ? 1 - ease(t) : 0); tire(286, st < 6 ? 1 : st === 6 ? 1 - ease(t) : 0);
      // swingarm, frame, forks
      line(c, [[ax, 160], [160, 150]], INK, 3); line(c, [[160, 150], [200, 110], [252, 82]], INK, 3); line(c, [[252, 82], [286, 160]], INK, 3);
      line(c, [[150, 150], [120, 96], [124, 82]], INK, 2);
      // engine, with a finned cylinder and the spark plug on top
      fillRect(c, 160, 124, 42, 34, null, INK); for (let k = 0; k < 4; k++) line(c, [[176, 108 + k * 5], [202, 104 + k * 5]], SOFT, 1.5);
      line(c, [[176, 124], [180, 102], [202, 98], [204, 122]], INK, 2);
      if (st < 7) line(c, [[190, 102], [190, 92]], INK, 4);
      else if (st >= 8) line(c, [[190, 102], [190, 92]], OK, 4);
      else { line(c, [[300, 40], [300, 52]], BAD, 4); txt(c, "old plug: fouled", 300, 62, { size: 9, col: BAD }); }
      // tank, seat, fenders, bars
      poly(c, [[186, 66], [236, 70], [228, 86], [190, 84]], null, INK); poly(c, [[104, 72], [184, 70], [186, 80], [110, 82]], null, INK);
      line(c, [[30, 112], [100, 92]], INK, 2); line(c, [[262, 118], [318, 118]], INK, 2); line(c, [[248, 82], [240, 60], [262, 58]], INK, 2);
      // the sprockets and chain: sags until it's adjusted
      circ(c, ax, 160, 16); circ(c, 168, 152, 7);
      const col = st >= 4 ? HOT : INK, sag = 6 + slack * 14;
      line(c, [[ax, 144], [168, 145]], col, 2);
      c.save(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, 176); c.quadraticCurveTo(124, 176 + sag, 168, 159); c.stroke(); c.restore();
      if (slack > 0.05) txt(c, "loose chain", 124, 196 + slack * 4, { size: 9, col: BAD });
      // the axle nut and the adjuster
      nut(c, ax, 160, st >= 1 && st < 3 ? BAD : INK); fillRect(c, 40, 156, 16, 8, null, INK);
      if (st === 4 && t < 1) for (let k = 0; k < 4; k++) circ(c, 100 + k * 14, 150 + ((t * 30 + k * 6) % 14), 1.8, null, HOT);
      if ((st === 5 || st === 6) && t < 1) { const gx = st === 5 ? 40 : 320; circ(c, gx, 60, 16); const a = -2.4 + 1.6 * ease(t); line(c, [[gx, 60], [gx + Math.cos(a) * 12, 60 + Math.sin(a) * 12]], HOT, 2); txt(c, "15 PSI", gx, 84, { size: 8, col: SOFT }); }
    }
  };

  /* ======================================================================= the hands-on game */
  function hands(el, cv, id, opts, onDone) {
    const S = SCENES[id];
    opts = opts || {};
    const MAX_MISS = 5;
    let st = 0, tool = null, mistakes = opts.miss0 || 0, stepMiss = 0, anim = 1, animMs = 450, hover = null, mouse = null, busy = false, gaming = false, raf = 0, msg = "", msgCls = "";
    const stepOf = () => S.steps[st];
    const toolName = (tid) => (S.tools.find((x) => x[0] === tid) || [tid, tid])[1];
    function render() {
      const step = stepOf();
      const showSay = step && (opts.show || stepMiss >= 2);
      el.innerHTML = `
        <p><b>${esc(S.title)}</b> <span class="item-meta">step ${Math.min(st + 1, S.steps.length)} of ${S.steps.length}</span></p>
        <p class="hands-ask">${step ? (showSay ? `Next: <b>${esc(step.say)}</b> ` : "What's next? ") + "Pick a tool, then click the part on the drawing." : ""}</p>
        ${step ? `<p class="item-meta">Wrong clicks: ${mistakes}. More than ${MAX_MISS} and the job may come back.</p>` : ""}
        <div class="tool-tray">${S.tools.map(([tid, name]) => `<button class="chip ${tool === tid ? "on" : ""} ${stepMiss >= 2 && step && step.tool === tid ? "hinted" : ""}" data-tool="${tid}">${esc(name)}</button>`).join("")}</div>
        <p class="wo-feedback ${msgCls}" id="h-fb">${esc(msg)}</p>`;
      el.querySelectorAll("[data-tool]").forEach((b) => (b.onclick = () => { tool = b.dataset.tool; msg = ""; render(); }));
    }
    function paint() {
      if (!document.body.contains(cv)) { cancelAnimationFrame(raf); return; }
      if (gaming) { raf = requestAnimationFrame(paint); return; }    // a minigame is using the drawing
      const c = K.base(cv);
      S.draw(c, st, anim, opts);
      // hover: show the part's name, so students learn what things are called
      hover = mouse ? partAtXY(mouse[0], mouse[1]) : null;
      if (hover) {
        c.save(); c.setLineDash([4, 3]); c.strokeStyle = HOT; c.lineWidth = 1.5; c.beginPath(); c.arc(hover.x, hover.y, hover.r + 2, 0, 7); c.stroke(); c.restore();
        c.save(); c.font = "700 11px Archivo, Arial"; const w = c.measureText(hover.name).width + 10;
        let lx = hover.x + hover.r + 6; if (lx + w > 356) lx = hover.x - hover.r - 6 - w; lx = Math.max(4, lx);
        c.fillStyle = "rgba(15,40,70,.9)"; c.fillRect(lx, hover.y - 9, w, 18); c.fillStyle = HOT; c.textBaseline = "middle"; c.fillText(hover.name, lx + 5, hover.y); c.restore();
      }
      // after two misses on a step, the part pulses
      const step = stepOf();
      if (step && stepMiss >= 2) { const p = S.parts(st).find((q) => q.id === step.part); if (p) { const k = 0.5 + 0.5 * Math.sin(Date.now() / 180); c.save(); c.strokeStyle = `rgba(255,210,122,${0.4 + 0.6 * k})`; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, p.y, p.r + 4 + k * 3, 0, 7); c.stroke(); c.restore(); } }
      if (anim < 1) anim = Math.min(1, anim + 16 / animMs);
      raf = requestAnimationFrame(paint);
    }
    function toXY(e) {
      const r = cv.getBoundingClientRect();
      return B.toDrawing(cv, (e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height);
    }
    function partAt(e) { const [x, y] = toXY(e); return partAtXY(x, y); }
    function partAtXY(x, y) {
      const hits = S.parts(st).filter((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 2).sort((a, b) => a.r - b.r);
      return hits[0] || null;
    }
    cv.onmousemove = (e) => { mouse = toXY(e); hover = partAtXY(mouse[0], mouse[1]); cv.style.cursor = hover ? "pointer" : "default"; };
    cv.onmouseleave = () => { mouse = null; hover = null; };
    cv.onclick = (e) => {
      if (busy || st >= S.steps.length) return;
      const p = partAt(e); if (!p) return;
      const step = stepOf();
      if (!tool) { say("Pick a tool first.", "bad"); return; }
      if ((tool === step.tool || (step.altTool && step.altTool.includes(tool))) && (p.id === step.part || (step.alt && step.alt.includes(p.id)))) return success(step);
      // a wrong try: say why, as specifically as we can
      mistakes++; stepMiss++; if (opts.onMiss) opts.onMiss(mistakes);
      if (FRG.Audio) FRG.Audio.sfx("bad");
      const later = S.steps.findIndex((s, i) => i > st && s.tool === tool && s.part === p.id);
      if (later >= 0) say("Not yet. " + (S.steps[later].before || "Something has to happen first."), "bad");
      else if (step.wrong && step.wrong[p.id] && tool === step.tool) say(step.wrong[p.id], "bad");
      else if (p.id === step.part) say(`Right part. Wrong tool: the ${toolName(tool).toLowerCase()} won't do it.`, "bad");
      else if (tool === step.tool) say(`Right tool. That's the ${p.name.toLowerCase()}, though.`, "bad");
      else say(`That's not the next step.`, "bad");
      render();
    };
    function say(m, cls) { msg = m; msgCls = cls || ""; const f = el.querySelector("#h-fb"); if (f) { f.textContent = m; f.className = "wo-feedback " + msgCls; } }
    function success(step) {
      const go = () => {
        st++; stepMiss = 0; tool = null; anim = 0; animMs = step.slow ? 1600 : 450;
        if (FRG.Audio) FRG.Audio.sfx("click");
        msg = typeof step.done === "function" ? step.done(opts) : step.done || "Done."; msgCls = "good";
        if (st >= S.steps.length) {
          busy = true; render();
          const score = mistakes === 0 ? 1 : mistakes <= 2 ? 0.8 : mistakes <= MAX_MISS ? 0.6 : 0.4;   // under 0.5 books a comeback
          const fin = document.createElement("div");
          fin.innerHTML = `<p class="wo-score ${score < 0.5 ? "bad" : score >= 0.8 ? "good" : ""}">Repair score: <b>${Math.round(score * 100)}%</b> (${mistakes} wrong click${mistakes === 1 ? "" : "s"}).${score < 0.5 ? " Too many wrong clicks: this one may come back." : ""}</p>
            <div class="dialog-actions"><button class="btn btn-primary" id="h-next">Next</button></div>`;
          el.appendChild(fin); el.querySelector("#h-next").onclick = () => { cancelAnimationFrame(raf); onDone(score); };
          return;
        }
        render();
      };
      if (step.game && opts.game) {
        busy = true; gaming = true;
        const box = document.createElement("div"); box.className = "hands-game"; el.innerHTML = ""; el.appendChild(box);
        opts.game(step.game, box, (gs) => { busy = false; gaming = false; if (gs < 1) { mistakes += gs >= 0.7 ? 1 : 2; if (opts.onMiss) opts.onMiss(mistakes); } go(); });
        return;
      }
      go();
    }
    render(); paint();
    return { stop: () => cancelAnimationFrame(raf), showSteps: () => { opts.show = true; if (!busy) render(); } };
  }

  /* ======================================================================= explainers */
  const EXPLORERS = {};

  // two gear setups side by side: turn the pedals once and count the back wheel's turns
  EXPLORERS.gears = {
    controls: `<button class="btn btn-primary btn-sm" data-x="turn">Turn the pedals once</button>`,
    init: () => ({ a: 0, going: false, turns: 0 }),
    on(s, act) { if (act === "turn" && !s.going) { s.going = true; s.a = 0; } },
    step(s, dt) { if (s.going) { s.a += dt / 1600 * Math.PI * 2; if (s.a >= Math.PI * 2) { s.a = Math.PI * 2; s.going = false; s.turns++; } } },
    draw(c, s) {
      title(c, "Gears: same pedalling, different result");
      const sets = [{ x: 92, f: 14, b: 26, name: "Small front, big back" }, { x: 272, f: 26, b: 10, name: "Big front, small back" }];
      sets.forEach((g, i) => {
        const ratio = g.f / g.b, fx = g.x - 50, bx = g.x + 30, y = 120;
        circ(c, bx, y, 44, SOFT);                                     // the back wheel
        const wa = s.a * ratio;
        line(c, [[bx, y], [bx + Math.cos(wa - Math.PI / 2) * 44, y + Math.sin(wa - Math.PI / 2) * 44]], HOT, 3);
        circ(c, fx, y, g.f); circ(c, bx, y, g.b);
        line(c, [[fx, y - g.f], [bx, y - g.b]], INK, 1.5); line(c, [[fx, y + g.f], [bx, y + g.b]], INK, 1.5);
        const ca = s.a - Math.PI / 2;
        line(c, [[fx, y], [fx + Math.cos(ca) * 22, y + Math.sin(ca) * 22]], INK, 3); circ(c, fx + Math.cos(ca) * 22, y + Math.sin(ca) * 22, 4, null, INK);
        txt(c, g.name, g.x, 50, { size: 11, w: 800 });
        const wheelTurns = (s.a / (Math.PI * 2)) * ratio;
        txt(c, `back wheel: ${wheelTurns.toFixed(1)} turns`, g.x, 184, { size: 11, col: HOT });
        if (s.turns > 0 && !s.going) txt(c, i === 0 ? "easy to push, but slow" : "hard to push, but fast", g.x, 202, { size: 11, w: 800, col: i === 0 ? OK : BAD });
      });
      line(c, [[182, 44], [182, 206]], SOFT, 1);
    }
  };

  // a small piston pushes fluid into a big one: the force gets bigger
  EXPLORERS.hydraulics = {
    controls: `<label class="explore-range">Push the pedal <input type="range" min="0" max="100" value="0" data-x="push"></label>`,
    init: () => ({ p: 0 }),
    on(s, act, v) { if (act === "push") s.p = v / 100; },
    step() {},
    draw(c, s) {
      title(c, "Hydraulics: small push, big squeeze");
      const y = 130, smallW = 16, bigW = 48, travel = 70 * s.p, bigTravel = travel * (smallW * smallW) / (bigW * bigW);
      // tube full of fluid
      fillRect(c, 60, y - smallW / 2, 220, smallW, "rgba(255,210,122,.3)", null);
      fillRect(c, 280, y - bigW / 2, 40, bigW, "rgba(255,210,122,.3)", null);
      line(c, [[40, y - smallW / 2], [280, y - smallW / 2], [280, y - bigW / 2], [330, y - bigW / 2]]);
      line(c, [[40, y + smallW / 2], [280, y + smallW / 2], [280, y + bigW / 2], [330, y + bigW / 2]]);
      // small piston (left) and big piston (right)
      const sx = 60 + travel; fillRect(c, sx - 8, y - smallW / 2 + 1, 8, smallW - 2, INK, null);
      const bx = 300 + bigTravel; fillRect(c, bx, y - bigW / 2 + 1, 10, bigW - 2, INK, null);
      arrow(c, sx - 40, y, sx - 10, y, HOT, 2);
      const big = 1 + 8 * s.p;
      arrow(c, bx + 14, y, bx + 14 + 14 + 24 * s.p, y, OK, 2 + big);
      txt(c, "Your push", sx - 26, y - 22, { size: 10 }); txt(c, s.p > 0 ? `${Math.round(10 * s.p)} N` : "0 N", sx - 26, y + 22, { size: 10, col: HOT });
      const out = Math.round(10 * s.p * (bigW * bigW) / (smallW * smallW));
      txt(c, "Squeeze on the pads", 292, 82, { size: 10 }); txt(c, `${out} N`, 304, 182, { size: 12, w: 800, col: OK });
      if (!s.quiz) txt(c, "Fluid can't be squeezed, so the push travels through it.", 180, 204, { size: 10, col: SOFT });
      if (!s.quiz) txt(c, "The big piston moves less, but pushes 9 times harder.", 180, 64, { size: 10, col: SOFT });
    }
  };

  // battery, starter motor and a terminal: change the battery and the crust, watch the current
  EXPLORERS.circuit = {
    controls: `<button class="btn btn-sm" data-x="batt">Battery: full</button> <button class="btn btn-sm" data-x="crust">Terminal: clean</button> <button class="btn btn-primary btn-sm" data-x="key">Turn the key</button>`,
    init: () => ({ full: true, crust: false, on: 0, flow: 0, spin: 0 }),
    on(s, act, v, el) {
      if (act === "batt") s.full = !s.full;
      if (act === "crust") s.crust = !s.crust;
      if (act === "key") s.on = 1.8;
      const b = el.querySelector('[data-x="batt"]'), k = el.querySelector('[data-x="crust"]');
      if (b) b.textContent = "Battery: " + (s.full ? "full" : "flat"); if (k) k.textContent = "Terminal: " + (s.crust ? "crusty" : "clean");
    },
    amps: (s) => (!s.full ? 30 : s.crust ? 20 : 160),
    step(s, dt) { if (s.on > 0) { s.on -= dt / 1000; const a = this.amps(s); s.flow += dt * a / 4000; s.spin += dt * (a > 100 ? a / 6000 : 0); } },
    draw(c, s) {
      title(c, "Current needs a full, clean circuit");
      rect(c, 40, 100, 80, 56); txt(c, s.full ? "12.6 V" : "11.6 V", 80, 128, { size: 13, w: 800, col: s.full ? OK : BAD });
      fillRect(c, 52, 92, 12, 8, null, INK); fillRect(c, 96, 92, 12, 8, null, INK);
      if (s.crust) { c.save(); c.fillStyle = "rgba(190,255,220,.75)"; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(52 + (k * 5) % 14, 84 + (k * 3) % 8, 3, 0, 7); c.fill(); } c.restore(); }
      // the loop: + to starter, starter to ground, back to -
      const path = [[58, 92], [58, 50], [270, 50], [270, 100], [270, 160], [270, 190], [102, 190], [102, 100]];
      line(c, path, SOFT, 2);
      circ(c, 270, 128, 26); txt(c, "M", 270, 128, { size: 16, w: 800 }); txt(c, "starter", 316, 128, { size: 10, col: SOFT });
      const a = this.amps(s);
      if (s.on > 0) {
        // current: dots along the loop, faster with more amps
        const segs = []; let total = 0; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); total += d; }
        for (let k = 0; k < 14; k++) {
          let d = ((s.flow * 40 + k * total / 14) % total), i = 0; while (d > segs[i]) { d -= segs[i]; i++; }
          const p0 = path[i], p1 = path[i + 1], f = d / segs[i];
          circ(c, lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f), 2.5, null, HOT);
        }
        const sp = s.spin; line(c, [[270, 128], [270 + Math.cos(sp) * 18, 128 + Math.sin(sp) * 18]], HOT, 3);
        txt(c, a > 100 ? "The engine turns over!" : "click... click...", 180, 76, { size: 13, w: 800, col: a > 100 ? OK : BAD });
      }
      fillRect(c, 150, 166, 70, 20, "rgba(0,0,0,.25)", SOFT); txt(c, s.on > 0 ? `${a} A` : "0 A", 185, 176, { size: 12, w: 800, col: HOT }); txt(c, "current", 185, 204, { size: 10, col: SOFT });
    }
  };

  // squeeze air hard and it gets hot enough to light diesel fuel; gas engines use a spark instead
  function engineExplorer(diesel) {
    return {
      controls: `<button class="btn btn-primary btn-sm" data-x="go">${diesel ? "Squeeze the air" : "Squeeze, then spark"}</button>`,
      init: () => ({ t: 0, going: false }),
      on(s, act) { if (act === "go" && !s.going) { s.going = true; s.t = 0; } },
      step(s, dt) { if (s.going) { s.t += dt / 2600; if (s.t >= 1) { s.t = 1; s.going = false; } } },
      draw(c, s) {
        title(c, diesel ? "Diesel engine: squeeze the air" : "Gas engine: squeeze the air and fuel");
        const t = s.t, up = t < 0.5 ? ease(t / 0.5) : t < 0.6 ? 1 : 1 - ease((t - 0.6) / 0.4);
        const top = 60, bottom = 160, py = lerp(bottom, top + 30, up);
        rect(c, 130, top, 80, bottom - top + 30);
        const hot = t > 0.5 && t < 0.75;
        fillRect(c, 131, top + 1, 78, py - top - 1, hot ? "rgba(255,160,90,.55)" : `rgba(255,210,122,${0.05 + 0.3 * up})`, null);
        fillRect(c, 132, py, 76, 18, "rgba(234,242,251,.85)", null); line(c, [[170, py + 18], [170, py + 50]], INK, 4);
        if (diesel) { fillRect(c, 160, top - 12, 20, 12, null, INK); txt(c, "injector", 230, top - 6, { size: 10, align: "left", col: SOFT }); }
        else { fillRect(c, 164, top - 16, 12, 16, null, INK); txt(c, "spark plug", 230, top - 6, { size: 10, align: "left", col: SOFT }); if (t > 0.5 && t < 0.56) { c.save(); c.strokeStyle = "#bfe3ff"; c.lineWidth = 2; c.beginPath(); c.moveTo(166, top + 2); c.lineTo(172, top + 8); c.lineTo(168, top + 12); c.stroke(); c.restore(); } }
        const temp = Math.round(20 + (diesel ? 530 : 300) * up);
        txt(c, `air: ${t > 0.5 && t < 0.75 ? (diesel ? "fuel lights itself!" : "spark lights the fuel!") : temp + " \u00b0C"}`, 290, 110, { size: 12, w: 800, col: hot ? BAD : HOT });
        if (t > 0.6) txt(c, s.quiz ? "POWER" : "the hot gas pushes the piston down: POWER", 180, 206, { size: 11, w: 800, col: OK });
        else if (!s.quiz) txt(c, diesel ? "Squeezing air very hard makes it very hot." : "Squeezed fuel and air need a spark to burn.", 180, 206, { size: 11, col: SOFT });
      }
    };
  }
  EXPLORERS.diesel = engineExplorer(true);
  EXPLORERS.spark = engineExplorer(false);

  // quiz: it sits beside a question, so leave out the words that would answer it
  function explore(cv, id, el, quiz) {
    const X = EXPLORERS[id]; if (!X) return () => {};
    const s = X.init(); s.quiz = !!quiz;
    el.innerHTML = `<div class="explore-ctrl">${X.controls}</div>`;
    el.querySelectorAll("[data-x]").forEach((b) => {
      const ev = b.tagName === "INPUT" ? "input" : "click";
      b.addEventListener(ev, () => X.on(s, b.dataset.x, Number(b.value), el));
    });
    let last = performance.now(), raf = 0;
    const loop = (now) => {
      if (!document.body.contains(cv)) return;
      const dt = Math.min(50, now - last); last = now;
      X.step(s, dt);
      X.draw(K.base(cv), s);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }

  /* ======================================================================= read-it-yourself test pictures */
  B.add("plugRead", (c, o) => {
    title(c, "The spark plug tip, and the chart");
    c.save(); c.translate(80, 100); c.scale(0.9, 0.9); K.plug(c, 0, 0, !!o.fouled); c.restore();
    txt(c, "from this mower", 80, 196, { size: 11, w: 800, col: HOT });
    line(c, [[160, 40], [160, 206]], SOFT, 1);
    txt(c, "CHART", 260, 44, { size: 10, w: 800, col: SOFT });
    const rows = [["Normal", "tan or grey, dry", "#d8b98a", 6], ["Fouled", "black, wet soot", "#1a1d22", 6], ["Worn", "rounded, wide gap", "#d8b98a", 13]];
    rows.forEach(([n, d, col, g], i) => {
      const y = 76 + i * 50;
      line(c, [[186, y - 10], [186, y]], INK, 3); line(c, [[194, y - 10], [196, y + g - 4], [186, y + g - 4]], INK, 3);
      c.save(); c.fillStyle = col; c.globalAlpha = col === "#1a1d22" ? 0.85 : 0.6; c.beginPath(); c.ellipse(189, y - 2, 9, 6, 0, 0, 7); c.fill(); c.restore();
      txt(c, n, 214, y - 8, { align: "left", w: 800 }); txt(c, d, 214, y + 8, { align: "left", size: 11, col: SOFT });
    });
  });
  B.add("fuelRead", (c, o) => {
    title(c, "Fuel: a fresh sample, and this mower's");
    const jar = (x, col, name) => { poly(c, [[x - 30, 70], [x + 30, 70], [x + 30, 180], [x - 30, 180]], null, INK); fillRect(c, x - 29, 100, 58, 79, col, null); fillRect(c, x - 22, 60, 44, 10, null, INK); txt(c, name, x, 198, { size: 11, w: 800 }); };
    jar(110, "rgba(255,236,150,.6)", "fresh gas");
    jar(250, o.stale ? "rgba(190,110,30,.85)" : "rgba(255,236,150,.6)", "from this mower");
    txt(c, "Fresh gas is clear and pale. Old gas goes dark and smells like varnish.", 180, 42, { size: 10, col: SOFT });
  });
  B.add("padRead", (c, o) => {
    title(c, "Brake pad, with a ruler");
    const mm = o.mm || 1, px = 9;   // 9 px per mm
    fillRect(c, 90, 70, 180, 14, "rgba(234,242,251,.2)", INK); txt(c, "metal backing plate", 180, 60, { size: 10, col: SOFT });
    fillRect(c, 90, 84, 180, mm * px, "rgba(255,210,122,.5)", INK); txt(c, "pad material", 290, 84 + mm * px / 2, { size: 10, align: "left", col: SOFT });
    // ruler, 0 at the backing plate
    line(c, [[70, 84], [70, 84 + 11 * px]], INK, 2);
    for (let k = 0; k <= 10; k++) { line(c, [[70, 84 + k * px], [k % 5 === 0 ? 56 : 62, 84 + k * px]], INK, 1); if (k % 5 === 0) txt(c, k + " mm", 42, 84 + k * px, { size: 9 }); }
    c.save(); c.strokeStyle = SOFT; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(70, 84 + mm * px); c.lineTo(90, 84 + mm * px); c.stroke(); c.restore();
    rect(c, 230, 150, 112, 46, SOFT); txt(c, "New: 10 mm", 286, 164, { size: 11 }); txt(c, "Replace under 3 mm", 286, 182, { size: 11, col: HOT });
  });
  B.add("voltRead", (c, o) => {
    title(c, "Battery voltage chart");
    fillRect(c, 26, 54, 110, 44, "rgba(0,0,0,.25)", SOFT); txt(c, (o.v || 12.6).toFixed(1) + " V", 81, 76, { size: 22, w: 800, col: HOT });
    txt(c, "your reading", 81, 110, { size: 10, col: SOFT });
    const rows = [["12.6 V or more", "full"], ["12.4 V", "3/4 full"], ["12.2 V", "half"], ["12.0 V", "1/4"], ["11.9 V or less", "flat"]];
    rows.forEach(([a, b], i) => { const y = 54 + i * 30; rect(c, 160, y - 12, 180, 26, SOFT); fillRect(c, 166, y - 6, 50 * (1 - i / 4.5), 14, `rgba(159,240,184,${0.7 - i * 0.12})`, null); txt(c, a, 226, y + 1, { align: "left", size: 11 }); txt(c, b, 334, y + 1, { align: "right", size: 11, w: 800 }); });
  });
  B.add("terminalsRead", (c, o) => {
    title(c, "The battery terminals");
    rect(c, 100, 90, 160, 100); fillRect(c, 132, 78, 16, 12, null, INK); fillRect(c, 212, 78, 16, 12, null, INK);
    txt(c, "+", 140, 104, { size: 16, w: 800 }); txt(c, "\u2013", 220, 104, { size: 16, w: 800 });
    // the cable clamps on the posts
    fillRect(c, 126, 70, 28, 10, "rgba(234,242,251,.15)", INK); fillRect(c, 206, 70, 28, 10, "rgba(234,242,251,.15)", INK);
    line(c, [[126, 75], [70, 75], [60, 60]], "#ff8f7a", 3); line(c, [[234, 75], [290, 75], [300, 60]], INK, 3);
    if (o.crust) { c.save(); c.fillStyle = "rgba(190,255,220,.75)"; for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(126 + (k * 11) % 30, 68 + (k * 7) % 22, 3 + (k % 3), 0, 7); c.fill(); } c.restore(); }
  });
  B.add("sparkRead", (c, o) => {
    title(c, "Spark tester, and the chart");
    // the plug wire, the tester's window, and the plug
    line(c, [[30, 70], [70, 96]], SOFT, 3); fillRect(c, 62, 90, 22, 14, "rgba(26,26,30,.9)", INK);
    rect(c, 84, 84, 50, 26); line(c, [[134, 97], [150, 97]], INK, 3); fillRect(c, 150, 88, 12, 18, null, INK);
    if (o.spark) { c.save(); c.strokeStyle = "#bfe3ff"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(94, 97); c.lineTo(104, 90); c.lineTo(112, 102); c.lineTo(124, 94); c.stroke(); c.restore(); c.save(); c.fillStyle = "rgba(150,200,255,.25)"; c.fillRect(85, 85, 48, 24); c.restore(); }
    txt(c, "tester window", 109, 122, { size: 10, col: SOFT });
    txt(c, "this mower, pulling the cord", 96, 160, { size: 11, w: 800, col: HOT });
    line(c, [[200, 40], [200, 206]], SOFT, 1);
    txt(c, "CHART", 280, 44, { size: 10, w: 800, col: SOFT });
    [["Bright blue", "good spark", "#bfe3ff"], ["Weak orange", "weak spark", "#ffb070"], ["Dark", "no spark", null]].forEach(([n, d, col], i) => {
      const y = 78 + i * 46; rect(c, 214, y - 10, 30, 20, SOFT);
      if (col) { c.save(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(218, y); c.lineTo(226, y - 6); c.lineTo(232, y + 5); c.lineTo(240, y - 3); c.stroke(); c.restore(); }
      txt(c, n, 252, y - 7, { align: "left", w: 800 }); txt(c, d, 252, y + 9, { align: "left", size: 11, col: SOFT });
    });
  });
  B.add("rotorRead", (c, o) => {
    title(c, "This rotor, and the chart");
    const disc = (x, y, r, kind) => {
      circ(c, x, y, r); circ(c, x, y, r * 0.4);
      if (kind === "light") for (let k = 0; k < 3; k++) { c.save(); c.strokeStyle = "rgba(234,242,251,.25)"; c.beginPath(); c.arc(x, y, r * (0.6 + k * 0.12), 0, 7); c.stroke(); c.restore(); }
      if (kind === "grooves") for (let k = 0; k < 4; k++) circ(c, x, y, r * (0.55 + k * 0.11), INK);
      if (kind === "crack") line(c, [[x + r * 0.42, y - 2], [x + r * 0.7, y - 8], [x + r * 0.98, y - 4]], BAD, 2);
    };
    disc(92, 118, 56, o.kind || "light");
    txt(c, "from this car", 92, 196, { size: 11, w: 800, col: HOT });
    line(c, [[176, 40], [176, 206]], SOFT, 1);
    txt(c, "CHART", 262, 44, { size: 10, w: 800, col: SOFT });
    [["Smooth, light marks", "reuse it", "light"], ["Deep grooves", "replace it", "grooves"], ["Cracked", "replace it", "crack"]].forEach(([n, d, k], i) => {
      const y = 78 + i * 46; disc(204, y, 18, k);
      txt(c, n, 230, y - 7, { align: "left", w: 800 }); txt(c, d, 230, y + 9, { align: "left", size: 11, col: SOFT });
    });
  });

  return { hands, explore, SCENES, EXPLORERS };
})();
