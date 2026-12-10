window.FRG = window.FRG || {};

/**
 * Blueprint drawings for the Apprentice Level 4 jobs (js/jobs-adv.js), added to FRG.Blueprint with add().
 *
 * Machine pictures (a job's `picture`, and the questions that ask about them):
 *   wheelBearing   a wheel hub cut in half: races, steel balls, grease, seal
 *   acSystem       the air conditioning loop: compressor, condenser, expansion valve, evaporator
 *   excavator      a mini excavator's boom: pump, control valve, hoses, the boom cylinder and its piston seals
 *   autoTrans      an automatic transmission: torque converter, clutch packs, gears, fluid pump, filter, cooler
 *   turbo          a diesel's turbocharger: turbine, shaft, compressor, intercooler and the hoses between
 *   windowCircuit  a power window: fuse, switch, the wires through the door hinge, the motor and regulator
 * Read pictures (the student compares and decides; the picture never names the answer):
 *   acGauges { low, high }  driftRead { mm }  boostRead { psi }  motorVolts { v }
 * opts.quiz: leave out the words that would answer the question beside it.
 */
(function () {
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT, BAD, OK } = B.kit;
  const txt = (c, t, x, y, col, size, align) => { c.save(); c.font = `${size ? 800 : 600} ${size || 12}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = align || "center"; c.fillText(t, x, y); c.restore(); };
  const fillR = (c, x, y, w, h, col) => { c.save(); c.fillStyle = col; c.fillRect(x, y, w, h); c.restore(); };
  const arrow = (c, x0, y0, x1, y1, col, w) => {
    line(c, [[x0, y0], [x1, y1]], col || HOT, w || 2);
    const a = Math.atan2(y1 - y0, x1 - x0);
    line(c, [[x1 - Math.cos(a - 0.5) * 7, y1 - Math.sin(a - 0.5) * 7], [x1, y1], [x1 - Math.cos(a + 0.5) * 7, y1 - Math.sin(a + 0.5) * 7]], col || HOT, w || 2);
  };
  function compare(c, t, leftName, rightName) {
    title(c, t);
    c.save(); c.strokeStyle = SOFT; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(180, 40); c.lineTo(180, 205); c.stroke(); c.restore();
    txt(c, leftName || "Chart: normal", 95, 46, SOFT); txt(c, rightName || "This machine", 270, 46, HOT);
  }
  // a round gauge: value v on a scale 0..max, with an optional green band [a, b]
  function dial(c, x, y, r, v, max, band, unit, col) {
    c.save(); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
    const ang = (q) => Math.PI * 0.8 + (Math.max(0, Math.min(max, q)) / max) * Math.PI * 1.4;
    if (band) { c.strokeStyle = OK; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r - 5, ang(band[0]), ang(band[1])); c.stroke(); }
    c.lineWidth = 1; c.strokeStyle = SOFT;
    for (let k = 0; k <= 4; k++) { const a = ang((max * k) / 4); c.beginPath(); c.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); c.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)); c.stroke(); }
    c.restore();
    if (v != null) { const a = ang(v); line(c, [[x, y], [x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)]], col || HOT, 3); }
    circ(c, x, y, 3, null, INK);
    txt(c, v == null ? "-" : `${v} ${unit}`, x, y + r * 0.55, col || HOT, 13);
    txt(c, "0", x - r * 0.62, y + r * 0.78, SOFT); txt(c, String(max), x + r * 0.62, y + r * 0.78, SOFT);
  }

  const DRAW = {
    /* ------------------------------------------------ machines */
    wheelBearing(c, o) {
      const q = o && o.quiz;
      title(c, "A wheel bearing, cut in half");
      // the wheel and tire, then the hub
      rect(c, 26, 40, 34, 160); line(c, [[60, 60], [96, 60]], SOFT, 1); line(c, [[60, 180], [96, 180]], SOFT, 1);
      rect(c, 96, 70, 30, 100);                                              // the hub flange
      rect(c, 126, 96, 120, 48);                                             // the bearing housing (outer race)
      rect(c, 126, 108, 120, 24, SOFT);                                      // the inner race and axle
      line(c, [[246, 120], [330, 120]], INK, 6);                             // the axle shaft
      c.save(); c.fillStyle = "rgba(255,210,122,.25)"; c.fillRect(128, 98, 116, 9); c.fillRect(128, 133, 116, 9); c.restore();
      for (let k = 0; k < 7; k++) { circ(c, 140 + k * 16, 102.5, 4.5, INK); circ(c, 140 + k * 16, 137.5, 4.5, INK); }
      line(c, [[240, 96], [240, 108]], OK, 3); line(c, [[240, 132], [240, 144]], OK, 3);
      for (const y of [86, 154]) line(c, [[96, y], [70, y]], INK, 3);         // wheel studs
      tag(c, q ? "Steel balls" : "Steel balls roll, so nothing slides", 150, 66, 156, 98, HOT, 120);
      tag(c, q ? "Grease" : "Grease: keeps metal off metal", 160, 178, 172, 140, HOT, 130);
      tag(c, "Seal: keeps dirt and water out", 262, 82, 241, 100, OK, 90);
      tag(c, "Hub (the wheel bolts on here)", 66, 198, 108, 168, INK, 150);
      tag(c, "Axle", 300, 140, 300, 122);
    },
    acSystem(c, o) {
      const q = o && o.quiz;
      title(c, "Air conditioning: moving heat out of the car");
      rect(c, 40, 130, 60, 40);                                              // compressor (engine)
      rect(c, 40, 50, 80, 50);                                               // condenser (front of car)
      for (let k = 0; k < 6; k++) line(c, [[46 + k * 12, 54], [46 + k * 12, 96]], SOFT, 1);
      rect(c, 240, 60, 80, 50);                                              // evaporator (in the dash)
      for (let k = 0; k < 6; k++) line(c, [[246 + k * 12, 64], [246 + k * 12, 106]], SOFT, 1);
      circ(c, 190, 80, 8);                                                   // expansion valve
      line(c, [[120, 75], [182, 80]], BAD, 3); line(c, [[198, 80], [240, 85]], "#9fd3ff", 3);
      line(c, [[280, 110], [280, 150], [100, 150]], "#9fd3ff", 3); line(c, [[70, 130], [70, 100]], BAD, 3);
      for (let k = 0; k < 3; k++) arrow(c, 18, 60 + k * 14, 36, 60 + k * 14, BAD, 1.5);
      for (let k = 0; k < 3; k++) arrow(c, 326, 66 + k * 14, 344, 66 + k * 14, "#9fd3ff", 1.5);
      tag(c, "Compressor: squeezes the gas", 108, 176, 90, 168, INK, 140);
      tag(c, q ? "Condenser" : "Condenser: heat goes out to the air outside", 128, 40, 100, 52, BAD, 150);
      tag(c, q ? "Evaporator" : "Evaporator: the liquid boils and soaks up heat from the cabin air", 214, 132, 280, 106, "#9fd3ff", 130);
      tag(c, "Expansion valve", 160, 104, 190, 88, HOT, 90);
    },
    excavator(c, o) {
      const q = o && o.quiz;
      title(c, "Mini excavator: hydraulics lift the boom");
      rect(c, 30, 140, 100, 40); rect(c, 40, 100, 60, 40);                    // tracks and cab
      line(c, [[100, 120], [190, 60], [280, 90], [300, 160]], INK, 5);        // boom, stick, bucket
      line(c, [[300, 160], [320, 170], [310, 186], [290, 176], [300, 160]], INK, 2);
      // the boom cylinder, cut open
      rect(c, 108, 96, 50, 16, HOT); line(c, [[158, 104], [182, 82]], INK, 4);
      line(c, [[140, 97], [140, 111]], OK, 3);                                // the piston and its seal
      c.save(); c.fillStyle = "rgba(255,210,122,.3)"; c.fillRect(109, 97, 30, 14); c.restore();
      rect(c, 52, 150, 26, 18); rect(c, 84, 150, 26, 18);                     // pump and control valve
      line(c, [[96, 150], [116, 112]], HOT, 2); line(c, [[104, 150], [152, 112]], SOFT, 2);
      tag(c, "Pump", 18, 196, 64, 168);
      tag(c, "Control valve", 96, 200, 98, 168);
      tag(c, "Boom cylinder", 120, 60, 130, 96, HOT, 90);
      tag(c, q ? "Piston seal" : "Piston seal: holds the oil on one side, so the boom stays up", 200, 120, 141, 104, OK, 140);
      tag(c, "Hoses carry oil to each end", 212, 160, 140, 130, INK, 110);
    },
    autoTrans(c, o) {
      const q = o && o.quiz;
      title(c, "Automatic transmission");
      circ(c, 70, 110, 40); circ(c, 70, 110, 22, SOFT);                       // torque converter
      rect(c, 120, 70, 70, 80);                                               // clutch packs
      for (let k = 0; k < 7; k++) line(c, [[130 + k * 9, 76], [130 + k * 9, 144]], k % 2 ? HOT : INK, 2);
      rect(c, 200, 75, 60, 70); circ(c, 230, 110, 20); circ(c, 230, 110, 7);  // planetary gears
      line(c, [[260, 110], [330, 110]], INK, 6);                              // output shaft
      rect(c, 120, 166, 140, 20);                                             // pan and filter
      c.save(); c.fillStyle = "rgba(255,143,122,.35)"; c.fillRect(122, 176, 136, 9); c.restore();
      line(c, [[260, 176], [310, 176], [310, 150]], BAD, 2);                  // cooler line
      tag(c, "Torque converter: fluid couples the engine", 20, 176, 60, 140, INK, 100);
      tag(c, q ? "Clutch packs" : "Clutch packs: fluid pressure squeezes them to pick each gear", 112, 40, 150, 70, HOT, 150);
      tag(c, "Gears", 236, 60, 230, 90);
      tag(c, q ? "Fluid and filter" : "Fluid: it cools, oils and works the clutches", 268, 196, 230, 182, BAD, 90);
      tag(c, "To the cooler", 282, 140, 310, 152, SOFT, 70);
    },
    turbo(c, o) {
      const q = o && o.quiz;
      title(c, "Turbo: exhaust spins a fan");
      rect(c, 40, 90, 90, 80);                                                // engine
      circ(c, 190, 80, 24, BAD); circ(c, 280, 80, 24, "#9fd3ff");             // turbine and compressor housings
      line(c, [[214, 80], [256, 80]], INK, 4);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; line(c, [[190, 80], [190 + Math.cos(a) * 16, 80 + Math.sin(a) * 16]], BAD, 1.5); line(c, [[280, 80], [280 + Math.cos(a) * 16, 80 + Math.sin(a) * 16]], "#9fd3ff", 1.5); }
      arrow(c, 120, 100, 168, 86, BAD); arrow(c, 190, 56, 190, 30, BAD);      // hot exhaust in and out
      arrow(c, 330, 50, 296, 66, SOFT);                                       // fresh air in
      rect(c, 240, 140, 80, 30); for (let k = 0; k < 6; k++) line(c, [[248 + k * 12, 142], [248 + k * 12, 168]], SOFT, 1);
      line(c, [[280, 104], [280, 140]], "#9fd3ff", 3); line(c, [[240, 155], [130, 140]], "#9fd3ff", 3);
      rect(c, 186, 144, 12, 12, HOT);                                         // a hose clamp on the boost hose
      tag(c, "Turbine: spun by hot exhaust", 30, 46, 172, 70, BAD, 130);
      tag(c, q ? "Compressor" : "Compressor: squeezes more air into the engine", 230, 116, 266, 98, "#9fd3ff", 120);
      tag(c, q ? "Intercooler" : "Intercooler: cools the squeezed air", 250, 190, 280, 170, INK, 100);
      tag(c, "Boost hose and clamp", 150, 186, 192, 156, HOT, 90);
      tag(c, "Engine", 54, 186, 80, 170);
    },
    windowCircuit(c, o) {
      const q = o && o.quiz;
      title(c, "Power window circuit");
      rect(c, 26, 60, 40, 28); txt(c, "+", 38, 54); txt(c, "-", 56, 54);      // battery
      rect(c, 96, 66, 26, 14, HOT);                                           // fuse
      rect(c, 150, 60, 36, 26);                                               // switch
      line(c, [[66, 74], [96, 73]]); line(c, [[122, 73], [150, 73]]); line(c, [[186, 73], [222, 73]]);
      c.save(); c.strokeStyle = SOFT; c.setLineDash([4, 3]); c.strokeRect(222, 50, 26, 48); c.restore();   // the door hinge boot
      line(c, [[222, 70], [248, 76], [222, 82], [248, 88]], INK, 1.5);
      line(c, [[248, 73], [290, 73], [290, 120]]);
      circ(c, 290, 134, 14); rect(c, 250, 160, 90, 10); line(c, [[290, 148], [295, 160]], INK, 3);   // motor and regulator
      line(c, [[290, 120], [282, 122]]);
      tag(c, "Battery", 20, 110, 46, 88);
      tag(c, "Fuse", 98, 104, 109, 80, HOT);
      tag(c, "Switch", 152, 104, 168, 86);
      tag(c, q ? "Door hinge" : "Door hinge: the wires bend every time the door opens", 186, 30, 235, 50, SOFT, 150);
      tag(c, "Motor", 312, 120, 304, 134);
      tag(c, "Regulator lifts the glass", 220, 190, 280, 170, INK, 130);
    },

    /* ------------------------------------------------ read pictures */
    acGauges(c, o) {
      compare(c, "AC gauges, engine running, AC on max", "Chart: normal", "This car");
      dial(c, 55, 115, 34, 35, 100, [25, 45], "psi", OK); dial(c, 135, 115, 34, 200, 400, [150, 250], "psi", OK);
      dial(c, 230, 115, 34, o.low == null ? 35 : o.low, 100, null, "psi"); dial(c, 310, 115, 34, o.high == null ? 200 : o.high, 400, null, "psi");
      for (const [x, t] of [[55, "Low side"], [135, "High side"], [230, "Low side"], [310, "High side"]]) txt(c, t, x, 172, SOFT);
    },
    driftRead(c, o) {
      compare(c, "Boom held up, engine off, 10 minutes", "Chart: most it should drop", "This machine");
      const ruler = (x, mm, col) => { rect(c, x - 10, 60, 20, 130); for (let k = 0; k <= 10; k++) line(c, [[x - 10, 60 + k * 13], [x - (k % 5 ? 4 : 0), 60 + k * 13]], SOFT, 1);
        const y = 60 + Math.min(130, mm * 1.3); line(c, [[x - 24, 60], [x + 24, 60]], SOFT, 1); line(c, [[x - 24, y], [x + 24, y]], col, 3); txt(c, `${mm} mm`, x + 50, y, col, 13); };
      ruler(80, 20, OK); ruler(250, o.mm == null ? 10 : o.mm, HOT);
    },
    boostRead(c, o) {
      compare(c, "Boost gauge, full throttle, going up a hill", "Chart: normal", "This truck");
      dial(c, 95, 120, 46, 20, 30, [18, 22], "psi", OK);
      dial(c, 270, 120, 46, o.psi == null ? 20 : o.psi, 30, null, "psi");
    },
    motorVolts(c, o) {
      title(c, "Volts at the motor, switch held UP");
      rect(c, 40, 60, 110, 80); rect(c, 50, 70, 90, 34);
      txt(c, (o.v == null ? 12.4 : o.v).toFixed(1), 95, 92, HOT, 22); txt(c, "V DC", 95, 124, SOFT);
      rect(c, 230, 80, 60, 40); circ(c, 260, 100, 12);
      line(c, [[80, 140], [80, 170], [240, 170], [240, 120]], BAD, 2); line(c, [[110, 140], [110, 160], [280, 160], [280, 120]], "#c5d0db", 2);
      txt(c, "Battery: 12.6 V", 260, 196, SOFT);
    }
  };
  for (const [k, fn] of Object.entries(DRAW)) B.add(k, fn);
})();
