window.FRG = window.FRG || {};

/**
 * More teaching drawings (added to FRG.Blueprint with add()), for questions that had no picture of their own:
 *   fourStroke   the four strokes, one small cylinder each
 *   timingBelt   crank and cam pulleys, and why the belt matters
 *   fuelSystem   tank, float and gauge, pump, filter, engine
 *   oilCold      thick and thin oil poured in the cold (the W number)
 *   recycle      shop waste and where it goes
 *   perPerson    one bus or twenty cars for forty people
 *   airBrake     a truck's air brakes: compressor, tank, brake chamber
 *   dualTires    two tires side by side on a heavy axle
 *   wheelNuts    tightening wheel nuts in a star pattern
 *   blockHeater  an engine plugged in overnight: the heater in the coolant
 * opts.quiz (fourStroke, oilCold, recycle, blockHeater): leave out the words that would answer the question.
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
  // a toothed pulley or sprocket
  const cog = (c, x, y, r, n, col) => { c.save(); c.strokeStyle = col || INK; c.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, rr = i % 4 < 2 ? r + 3 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.stroke(); c.restore(); circ(c, x, y, 3); };
  // a small car, side view, about 40 x 18
  const car = (c, x, y, col) => { line(c, [[x, y + 12], [x, y + 6], [x + 8, y + 6], [x + 13, y], [x + 28, y], [x + 33, y + 6], [x + 40, y + 6], [x + 40, y + 12], [x, y + 12]], col || INK, 1.5); circ(c, x + 9, y + 13, 3, col || INK); circ(c, x + 31, y + 13, 3, col || INK); };

  const DRAW = {
    fourStroke(c, o) {
      const quiz = o && o.quiz;
      title(c, "The four strokes");
      txt(c, "One power push every two turns", 250, 26, SOFT);
      const S = [["1. Intake", "Piston goes down. Intake valve open: air and fuel come in.", 1, 0, 0.8, "down"],
        ["2. Compression", "Both valves shut. Piston goes up and squeezes the mix.", 0, 0, 0.15, "up"],
        ["3. Power", "Spark! The burning gas pushes the piston down.", 0, 0, 0.8, "down"],
        ["4. Exhaust", "Exhaust valve open. Piston pushes the burnt gas out.", 0, 1, 0.15, "up"]];
      S.forEach(([name, say, inOpen, exOpen, pos, dir], i) => {
        const x = 22 + i * 84, top = 58, w = 64, h = 76;
        line(c, [[x, top], [x, top + h]], INK, 2); line(c, [[x + w, top], [x + w, top + h]], INK, 2); line(c, [[x, top], [x + w, top]], INK, 2);
        // valves: a line down from the head, lower when open
        const v = (vx, open, col) => { const d = open ? 8 : 0; line(c, [[vx, top - 10], [vx, top + 2 + d]], col, 2); line(c, [[vx - 7, top + 2 + d], [vx + 7, top + 2 + d]], col, 3); };
        v(x + 16, inOpen, inOpen ? OK : SOFT); v(x + w - 16, exOpen, exOpen ? BAD : SOFT);
        if (i === 2) { line(c, [[x + w / 2, top - 8], [x + w / 2, top + 4]], HOT, 2); c.save(); c.fillStyle = "rgba(255,210,122,.4)"; c.fillRect(x + 2, top + 2, w - 4, 10 + pos * 40); c.restore(); }
        if (i === 1) { c.save(); c.fillStyle = "rgba(159,240,184,.25)"; c.fillRect(x + 2, top + 2, w - 4, 6 + pos * 40); c.restore(); }
        const py = top + 8 + pos * 40;
        rect(c, x + 4, py, w - 8, 16); line(c, [[x + w / 2, py + 16], [x + w / 2, top + h + 6]], INK, 3);
        arrow(c, x + w + 8, dir === "down" ? top + 26 : top + 56, x + w + 8, dir === "down" ? top + 56 : top + 26, SOFT, 1.5);
        txt(c, quiz ? String(i + 1) : name, x + w / 2, 156, HOT, quiz ? 16 : null);
        if (quiz) return;
        c.save(); c.font = "600 9.5px Archivo, Arial"; c.fillStyle = INK; c.textAlign = "center";
        const words = say.split(" "), lines = []; let cur = "";
        for (const wd of words) { const t = cur ? cur + " " + wd : wd; if (c.measureText(t).width > 76 && cur) { lines.push(cur); cur = wd; } else cur = t; }
        lines.push(cur); lines.forEach((l, k) => c.fillText(l, x + w / 2, 170 + k * 11)); c.restore();
      });
      txt(c, "in", 38, 44, OK); txt(c, "out", 70, 44, BAD);
    },
    timingBelt(c) {
      title(c, "The timing belt");
      cog(c, 110, 72, 22, 14); cog(c, 230, 72, 22, 14); cog(c, 170, 170, 11, 7);
      // the belt: over both cam pulleys, down to the crank
      line(c, [[110, 47], [230, 47]], HOT, 3); line(c, [[86, 72], [158, 168]], HOT, 3); line(c, [[254, 72], [182, 168]], HOT, 3);
      circ(c, 227, 124, 7, SOFT);
      // a valve under each cam, and a piston under the crank
      for (const x of [110, 230]) { line(c, [[x, 98], [x, 120]], SOFT, 2); line(c, [[x - 8, 120], [x + 8, 120]], SOFT, 3); }
      tag(c, "Cam pulleys: open the valves, at half the crank's speed", 256, 92, 246, 86, INK, 92);
      tag(c, "Crank pulley: turned by the pistons", 16, 196, 160, 176, INK, 140);
      tag(c, "Timing belt: keeps the valves and pistons in step", 16, 112, 100, 120, HOT, 90);
      tag(c, "Tensioner", 244, 138, 232, 128);
      tag(c, "If it snaps, the valves can hit the pistons", 220, 196, 182, 176, BAD, 130);
    },
    fuelSystem(c) {
      title(c, "Fuel system: from the tank to the engine");
      rect(c, 26, 120, 100, 60);                                              // tank
      fillR(c, 28, 150, 96, 28, "rgba(255,236,150,.35)");
      line(c, [[60, 120], [60, 140], [86, 150]], SOFT, 2); circ(c, 90, 151, 5, SOFT);   // float on its arm
      rect(c, 36, 152, 16, 20, HOT);                                          // pump in the tank
      line(c, [[44, 152], [44, 104], [160, 104]], INK, 2);                    // fuel line
      rect(c, 160, 96, 34, 16, HOT);                                          // filter
      line(c, [[194, 104], [256, 104]], INK, 2); rect(c, 256, 76, 76, 60);    // engine
      for (const x of [272, 296, 320]) line(c, [[x, 76], [x, 66]], INK, 2);
      // the gauge on the dash, wired to the float
      circ(c, 92, 64, 16); line(c, [[92, 64], [82, 54]], INK, 2); txt(c, "E", 70, 90, BAD); txt(c, "F", 114, 90, OK);
      line(c, [[60, 120], [60, 96], [78, 76]], SOFT, 1);
      tag(c, "Gauge", 16, 52, 76, 60);
      tag(c, "Float and sender: tell the gauge how full", 140, 196, 92, 156, INK, 150);
      tag(c, "Pump", 16, 196, 40, 172);
      tag(c, "Filter: catches dirt and rust", 150, 70, 176, 96, HOT, 100);
      tag(c, "Engine: injectors or a carburetor", 254, 160, 290, 136, INK, 90);
    },
    oilCold(c, o) {
      title(c, "Oil in the cold");
      // a thermometer
      rect(c, 318, 92, 12, 80); circ(c, 324, 180, 11); fillR(c, 320, 156, 8, 22, "rgba(127,180,216,.9)"); txt(c, "-20 C", 324, 84, SOFT);
      // two bottles tipped over a pan: thick oil barely moves, thin oil pours
      const quiz = !!(o && o.quiz);
      // quiz: both bottles tipped, no result shown (that would answer the question)
      const pour = (x, name, thin) => {
        if (quiz) { c.save(); c.translate(x, 92); c.rotate(-0.9); rect(c, -20, -24, 40, 48); rect(c, -7, -34, 14, 10); c.restore(); line(c, [[x - 6, 176], [x + 56, 176], [x + 50, 186], [x, 186], [x - 6, 176]], INK, 1.5); txt(c, name.split(":")[0], x + 24, 204, INK); return; }
        c.save(); c.translate(x, 92); c.rotate(-0.9); rect(c, -20, -24, 40, 48); rect(c, -7, -34, 14, 10); c.restore();
        if (thin) line(c, [[x + 20, 92], [x + 26, 120], [x + 26, 168]], HOT, 3);
        else { c.save(); c.fillStyle = "rgba(214,170,70,.85)"; c.beginPath(); c.ellipse(x + 22, 104, 6, 10, 0, 0, 7); c.fill(); c.restore(); }
        line(c, [[x - 6, 176], [x + 56, 176], [x + 50, 186], [x, 186], [x - 6, 176]], INK, 1.5);
        if (thin) fillR(c, x, 177, 50, 8, "rgba(214,170,70,.6)");
        txt(c, name, x + 24, 204, thin ? OK : BAD);
      };
      pour(50, "SAE 30: thick as syrup", false);
      pour(190, "5W-30: still pours", true);
      if (!quiz) txt(c, "W means winter. A lower W stays thinner in the cold.", 180, 50, INK);
    },
    recycle(c, o) {
      title(c, "Shop waste: where it goes");
      const item = (x, y, name, draw) => { draw(x, y); txt(c, name, x, y + 38, INK); };
      item(56, 70, "Used oil", (x, y) => { rect(c, x - 14, y - 16, 28, 36); rect(c, x - 4, y - 24, 8, 8); fillR(c, x - 12, y, 24, 18, "rgba(30,24,18,.7)"); });
      item(136, 70, "Oil filters", (x, y) => { rect(c, x - 13, y - 14, 26, 32); line(c, [[x - 13, y - 6], [x + 13, y - 6]], SOFT, 1); });
      item(216, 70, "Batteries", (x, y) => { rect(c, x - 20, y - 10, 40, 28); rect(c, x - 14, y - 16, 6, 6); rect(c, x + 8, y - 16, 6, 6); });
      item(300, 70, "Tires", (x, y) => { circ(c, x, y + 2, 20); circ(c, x, y + 2, 9); });
      item(96, 136, "Coolant", (x, y) => { rect(c, x - 13, y - 16, 26, 34); fillR(c, x - 11, y - 2, 22, 18, "rgba(159,240,184,.5)"); });
      item(176, 136, "Scrap metal", (x, y) => { line(c, [[x - 18, y + 14], [x - 6, y - 12], [x + 4, y + 6], [x + 18, y - 10]], INK, 3); });
      item(256, 136, "Old gas", (x, y) => { rect(c, x - 13, y - 16, 26, 34); fillR(c, x - 11, y, 22, 16, "rgba(190,110,30,.7)"); });
      if (o && o.quiz) return;
      txt(c, "None of it goes in the trash, down a drain or on the ground.", 180, 194, HOT);
      txt(c, "A depot or the parts store takes it back.", 180, 210, INK);
    },
    perPerson(c) {
      title(c, "Forty people: one bus or twenty cars");
      // the bus with its windows full
      line(c, [[24, 120], [24, 70], [150, 70], [158, 90], [158, 120], [24, 120]], INK, 2);
      for (let k = 0; k < 7; k++) { rect(c, 30 + k * 16, 78, 12, 12); circ(c, 36 + k * 16, 86, 2.5, null, INK); }
      circ(c, 50, 122, 8); circ(c, 132, 122, 8);
      txt(c, "1 bus: about 40 L", 90, 150, INK); txt(c, "about 1 L for each person", 90, 166, OK);
      // twenty cars
      for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) car(c, 186 + k * 32, 60 + r * 22, SOFT);
      txt(c, "20 cars: about 160 L", 266, 166, INK); txt(c, "about 4 L for each person", 266, 182, BAD);
      txt(c, "(the same 100 km trip)", 180, 206, SOFT);
    },
    airBrake(c) {
      title(c, "Air brakes on a bus or truck");
      rect(c, 20, 70, 60, 40); txt(c, "engine", 50, 94, SOFT);
      circ(c, 104, 90, 14, HOT);                                             // compressor
      line(c, [[80, 90], [90, 90]], INK, 3);
      line(c, [[118, 90], [150, 90]], INK, 2); rect(c, 150, 74, 80, 32); txt(c, "air tank", 190, 94, SOFT);
      line(c, [[230, 90], [256, 90], [256, 140]], INK, 2);
      rect(c, 240, 140, 34, 46); line(c, [[240, 164], [274, 164]], HOT, 2);   // brake chamber, the diaphragm
      line(c, [[274, 172], [312, 172]], INK, 4); circ(c, 320, 172, 10);     // pushrod to the brake
      line(c, [[150, 150], [150, 132], [168, 132]], SOFT, 2); rect(c, 168, 126, 24, 12); line(c, [[192, 132], [240, 150]], SOFT, 2);
      tag(c, "Compressor: the engine pumps air", 40, 52, 104, 76, HOT, 120);
      tag(c, "Pedal valve: lets air to the brakes", 40, 168, 160, 138, INK, 100);
      tag(c, "Brake chamber: air pushes the brake on", 196, 46, 258, 140, HOT, 130);
      tag(c, "The hiss: used air let out", 290, 120, 272, 145, INK, 60);
    },
    dualTires(c) {
      title(c, "Two tires side by side");
      line(c, [[40, 120], [320, 120]], INK, 5);                              // the axle
      for (const x of [40, 72, 288, 320]) { rect(c, x - 14, 76, 28, 88); for (let y = 82; y < 160; y += 10) line(c, [[x - 12, y], [x + 12, y]], SOFT, 1); }
      rect(c, 110, 50, 140, 40);                                             // the load
      txt(c, "heavy load", 180, 74, SOFT);
      for (const x of [56, 304]) { arrow(c, x, 40, x, 70, HOT); }
      txt(c, "The weight is shared by four tires, not two.", 180, 188, INK);
      txt(c, "If one goes flat, the one beside it still holds the load.", 180, 206, HOT);
    },
    wheelNuts(c) {
      title(c, "Wheel nuts: tighten in a star");
      circ(c, 110, 125, 70); circ(c, 110, 125, 18);
      const pts = []; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * (Math.PI * 2 / 5); pts.push([110 + Math.cos(a) * 44, 125 + Math.sin(a) * 44]); }
      const order = [0, 2, 4, 1, 3];
      c.save(); c.setLineDash([4, 4]); line(c, order.concat([0]).map((i) => pts[i]), HOT, 1.5); c.restore();
      order.forEach((i, n) => { circ(c, pts[i][0], pts[i][1], 9, INK, "#1d4f86"); txt(c, String(n + 1), pts[i][0], pts[i][1] + 4, HOT); });
      tag(c, "Go across, a little at a time. The wheel pulls on flat and even.", 200, 70, 154, 125, INK, 140);
      tag(c, "Loosen the nuts while the tire is on the ground. Then jack it up.", 200, 150, 176, 160, HOT, 140);
    }
  };
  DRAW.blockHeater = function (c, o) {
    title(c, "Plugged in for the night");
    rect(c, 70, 60, 150, 110);                                             // the engine block
    for (const x of [100, 145, 190]) circ(c, x, 100, 16);                  // cylinders
    c.save(); c.setLineDash([5, 4]); rect(c, 80, 70, 130, 90, SOFT); c.restore();   // coolant around them
    rect(c, 82, 138, 34, 14, HOT);                                         // the heater element
    for (let k = 0; k < 4; k++) line(c, [[87 + k * 8, 141], [91 + k * 8, 149]], HOT, 1.5);
    line(c, [[82, 145], [40, 145], [40, 190], [300, 190], [300, 150]], INK, 2);   // the cord
    rect(c, 288, 120, 24, 30); line(c, [[296, 128], [296, 136]], INK, 2); line(c, [[304, 128], [304, 136]], INK, 2);   // the plug outlet
    tag(c, "Heater element, in the coolant", 236, 62, 116, 140, HOT, 110);
    tag(c, "Cord to the wall", 236, 106, 296, 122, INK, 60);
    txt(c, "Coolant", 145, 130, SOFT);
    if (!o.quiz) txt(c, "Warm coolant keeps the oil thin, so the engine starts.", 180, 210, INK);
  };
  for (const [k, fn] of Object.entries(DRAW)) B.add(k, fn);
})();
