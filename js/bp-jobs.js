window.FRG = window.FRG || {};

/**
 * Blueprint drawings for the Phase 5 jobs (added to FRG.Blueprint with add()).
 *
 * opts.quiz (genset, recoil, beltDrive, clutchPto, lightCircuit, startCircuit, charging, cooling, glow): leave out the
 *   words that would answer the question beside the picture.
 * Machine pictures (a job's `picture`): genset, chainsaw, outboard, recoil, valves, beltDrive, chainDrive, clutchPto,
 *   splitter, lift, plowLift, lightCircuit, startCircuit, charging, cooling, ignition, service, glow, resurfacer (quiz).
 * Read pictures (a test's `read.pic`: the student compares and decides; the picture never names the answer):
 *   filterRead { dirty }, dipRead { level 0..1, dark, what }, fuseRead { blown }, bulbRead { broken }, beltRead { cracked },
 *   coolantRead { level }, chainRead { mm }, feelerRead { mm }, impellerRead { broken }, shearRead { sheared },
 *   hoseTemp { top, bottom }, chargeRead { v }, ohmRead { ohms }, mixRead { mixed }
 */
(function () {
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT, BAD, OK } = B.kit;
  const txt = (c, t, x, y, col, size, align) => { c.save(); c.font = `${size ? 800 : 600} ${size || 12}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = align || "center"; c.fillText(t, x, y); c.restore(); };
  const fillR = (c, x, y, w, h, col) => { c.save(); c.fillStyle = col; c.fillRect(x, y, w, h); c.restore(); };
  // two panels: the reference on the left, this machine's part on the right
  function compare(c, t, leftName) {
    title(c, t);
    c.save(); c.strokeStyle = SOFT; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(180, 40); c.lineTo(180, 205); c.stroke(); c.restore();
    txt(c, leftName || "Chart: good", 95, 46, SOFT); txt(c, "This machine", 270, 46, HOT);
  }
  const gear = (c, x, y, r, n, col) => { c.save(); c.strokeStyle = col || INK; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r : r + 5; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.stroke(); c.restore(); circ(c, x, y, 4); };

  const DRAW = {
    /* ------------------------------------------------ machines */
    genset(c, o) {
      const q = o && o.quiz;
      title(c, "Generator: an engine turns a generator");
      rect(c, 40, 70, 110, 80); rect(c, 60, 50, 70, 20); rect(c, 160, 80, 90, 60); rect(c, 260, 95, 60, 30);
      line(c, [[150, 110], [160, 110]], INK, 4);
      tag(c, "Gas engine", 60, 168, 95, 150);
      tag(c, q ? "Generator" : "Generator: spins magnets past wire", 175, 172, 205, 140, HOT, 120);
      tag(c, "Outlets", 280, 72, 290, 95);
      tag(c, "Low-oil switch", 16, 200, 52, 145, HOT);
      tag(c, "Carburetor", 170, 55, 140, 95);
    },
    chainsaw(c) {
      title(c, "Chainsaw: a two-stroke engine");
      rect(c, 40, 80, 110, 70); rect(c, 60, 60, 60, 20);
      line(c, [[150, 100], [320, 100], [330, 115], [320, 130], [150, 130]]);
      for (let x = 160; x < 320; x += 12) line(c, [[x, 98], [x + 6, 94]], SOFT, 1.5);
      tag(c, "Gas + oil mix (50:1)", 16, 45, 80, 62, HOT);
      tag(c, "Spark plug", 170, 62, 140, 84);
      tag(c, "Bar and chain", 230, 160, 250, 130);
      tag(c, "Air filter", 16, 185, 70, 150);
      tag(c, "Choke", 120, 185, 130, 148);
    },
    outboard(c) {
      title(c, "Outboard motor: cooled by sea water");
      rect(c, 130, 40, 90, 55); rect(c, 160, 95, 30, 90); rect(c, 150, 185, 50, 14);
      circ(c, 175, 160, 9, HOT);
      line(c, [[175, 151], [175, 100]], HOT, 1.5); line(c, [[222, 70], [250, 70]], HOT, 1.5);
      c.save(); c.strokeStyle = "rgba(127,180,216,.7)"; c.lineWidth = 1; for (let x = 20; x < 340; x += 16) { c.beginPath(); c.moveTo(x, 130); c.quadraticCurveTo(x + 4, 126, x + 8, 130); c.stroke(); } c.restore();
      tag(c, "Powerhead (engine)", 16, 60, 130, 65, INK, 100);
      tag(c, "Water pump", 230, 155, 184, 160, HOT);
      tag(c, "Water inlet", 230, 195, 200, 192);
      tag(c, "Telltale: a stream of water shows it's pumping", 256, 72, 250, 70, HOT, 92);
    },
    resurfacer(c, o) {
      const q = o && o.quiz;
      title(c, "Ice resurfacer (side view)");
      c.save(); c.strokeStyle = "rgba(127,180,216,.8)"; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 186); c.lineTo(344, 186); c.stroke(); c.restore();
      rect(c, 120, 92, 150, 62); rect(c, 150, 52, 110, 40, SOFT); line(c, [[270, 92], [296, 110], [296, 154], [270, 154]]);
      circ(c, 150, 168, 17); circ(c, 250, 168, 17);
      rect(c, 78, 140, 42, 40); line(c, [[82, 182], [114, 182]], HOT, 3);
      line(c, [[96, 150], [96, 110], [170, 60]], SOFT, 1.5);
      line(c, [[78, 176], [40, 184], [78, 184]], OK, 2);
      rect(c, 196, 120, 40, 26, SOFT); rect(c, 286, 64, 10, 28);
      tag(c, "Snow tank: shaved ice is pushed up here", 16, 50, 170, 70, INK, 120);
      tag(c, "Blade shaves the top of the ice", 16, 118, 98, 182, HOT, 64);
      tag(c, "Water spreader", 16, 206, 56, 182, OK);
      tag(c, q ? "Battery" : "Battery: no exhaust indoors", 250, 200, 216, 140, INK, 100);
      tag(c, "Warm water tank", 290, 40, 232, 100, INK, 60);
    },
    recoil(c, o) {
      const q = o && o.quiz;
      title(c, "Pull starter (recoil)");
      circ(c, 160, 115, 60); circ(c, 160, 115, 30, SOFT);
      c.save(); c.strokeStyle = HOT; c.beginPath(); for (let a = 0; a < 18; a += 0.2) { const r = 6 + a * 1.3; c.lineTo(160 + Math.cos(a) * r, 115 + Math.sin(a) * r); } c.stroke(); c.restore();
      line(c, [[220, 115], [300, 115]], INK, 2); rect(c, 300, 105, 30, 20);
      tag(c, q ? "Spring" : "Spring: winds the rope back in", 16, 52, 150, 108, HOT, 90);
      tag(c, "Rope", 250, 95, 260, 115);
      tag(c, "Pulley", 16, 190, 118, 150);
      tag(c, "Handle", 290, 150, 315, 125);
    },
    valves(c) {
      title(c, "Valves and valve clearance");
      rect(c, 90, 140, 100, 60); line(c, [[140, 80], [140, 140]], INK, 3); line(c, [[118, 145], [162, 145]], INK, 4);
      line(c, [[90, 70], [200, 60]], INK, 4); circ(c, 145, 66, 5);
      line(c, [[200, 60], [200, 110]], INK, 3);
      rect(c, 130, 76, 20, 3, HOT);
      tag(c, "Rocker arm", 220, 45, 175, 63);
      tag(c, "Clearance: a tiny gap, measured with a feeler gauge", 220, 82, 150, 77, HOT, 125);
      tag(c, "Valve: lets air in or gas out", 220, 125, 143, 122, INK, 125);
      tag(c, "Pushrod (the cam moves it)", 220, 162, 200, 106, INK, 125);
      tag(c, "Cylinder", 16, 175, 90, 172);
    },
    beltDrive(c, o) {
      const q = o && o.quiz;
      title(c, "Belts and pulleys");
      circ(c, 80, 118, 22); circ(c, 80, 118, 4); circ(c, 255, 118, 48); circ(c, 255, 118, 5); circ(c, 170, 170, 10, HOT);
      line(c, [[78, 96], [250, 70]]); line(c, [[80, 140], [163, 162]]); line(c, [[178, 163], [252, 166]]);
      tag(c, "Drive pulley: on the engine", 16, 60, 70, 100, INK, 90);
      tag(c, "Driven pulley: turns the wheels or blades", 232, 196, 268, 162, INK, 110);
      tag(c, "Tensioner keeps it tight", 130, 200, 170, 180, HOT, 90);
      if (!q) txt(c, "Small turns big: slower, more torque", 255, 52, SOFT);
    },
    chainDrive(c) {
      title(c, "Chain drive and chain slack");
      gear(c, 80, 120, 20, 12); gear(c, 270, 120, 42, 24);
      line(c, [[80, 98], [270, 75]]); c.save(); c.beginPath(); c.moveTo(80, 142); c.quadraticCurveTo(175, 172, 270, 167); c.stroke(); c.restore();
      line(c, [[175, 160], [175, 182]], HOT, 1.5); line(c, [[168, 160], [182, 160]], HOT); line(c, [[168, 182], [182, 182]], HOT);
      tag(c, "Front sprocket (engine)", 16, 60, 72, 100);
      tag(c, "Rear sprocket (wheel)", 228, 48, 262, 75);
      tag(c, "Slack: how far the chain moves up and down", 190, 198, 182, 182, HOT, 150);
    },
    clutchPto(c, o) {
      const q = o && o.quiz;
      title(c, "Tractor: clutch and PTO");
      rect(c, 30, 80, 80, 60); rect(c, 120, 90, 40, 40); rect(c, 170, 95, 60, 30);
      line(c, [[230, 110], [320, 110]], INK, 5); rect(c, 280, 102, 6, 16, HOT);
      line(c, [[140, 90], [140, 50], [170, 40]], SOFT, 2);
      tag(c, "Engine", 40, 165, 70, 140);
      tag(c, q ? "Clutch" : "Clutch: grabs to connect the engine", 100, 176, 140, 130, HOT, 110);
      tag(c, "Gearbox", 215, 150, 200, 125);
      tag(c, "PTO shaft turns the mower or baler", 245, 75, 300, 110, INK, 100);
      tag(c, q ? "Shear pin" : "Shear pin: breaks on purpose to save the gears", 240, 192, 283, 118, HOT, 108);
      tag(c, "Clutch cable", 180, 42, 170, 40);
    },
    splitter(c) {
      title(c, "Log splitter: hydraulics");
      rect(c, 30, 60, 60, 50); rect(c, 30, 120, 60, 40); rect(c, 120, 130, 40, 30);
      rect(c, 190, 120, 90, 24); line(c, [[280, 132], [320, 132]], INK, 4); line(c, [[320, 110], [335, 132], [320, 154]], HOT);
      line(c, [[90, 140], [120, 145]], SOFT, 3); line(c, [[160, 140], [190, 132]], SOFT, 3);
      tag(c, "Engine", 110, 70, 90, 80);
      tag(c, "Fluid tank", 16, 185, 50, 160);
      tag(c, "Pump + valve", 110, 185, 140, 160);
      tag(c, "Cylinder: fluid pushes the ram", 190, 92, 235, 120, HOT);
      tag(c, "Wedge", 290, 180, 325, 140);
    },
    lift(c, o) {
      const plow = o && o.plow;
      title(c, plow ? "Plow lift: a pump pushes fluid" : "Shop hoist: a pump pushes fluid");
      rect(c, 40, 140, 60, 50); circ(c, 70, 120, 16);
      if (plow) {
        // the blade on an arm, lifted by a cylinder pushing up at an angle
        line(c, [[190, 190], [300, 110]], INK, 4); circ(c, 190, 190, 4);
        line(c, [[300, 70], [330, 110], [300, 160]], INK, 5);
        rect(c, 215, 150, 50, 14); line(c, [[265, 157], [275, 128]], INK, 4);
        line(c, [[100, 170], [215, 157]], SOFT, 3);
        tag(c, "Cylinder pushes the arm up", 200, 92, 240, 150, INK, 90);
        tag(c, "Blade", 300, 186, 312, 150);
      } else {
        rect(c, 230, 70, 20, 120); rect(c, 220, 60, 40, 10);
        line(c, [[100, 170], [230, 170]], SOFT, 3);
        tag(c, "Lift cylinder", 262, 110, 250, 110);
      }
      line(c, [[20, 60], [50, 60], [70, 104]], HOT, 1.5);
      tag(c, "Electric motor + pump", 105, 115, 86, 120, INK, 90);
      tag(c, "Fluid tank", 110, 196, 100, 180);
      tag(c, "Power: a fuse or breaker", 60, 46, 35, 60, HOT);
    },
    plowLift(c) { DRAW.lift(c, { plow: true }); },
    lightCircuit(c, o) {
      const q = o && o.quiz;
      title(c, "A headlight circuit");
      rect(c, 30, 90, 60, 50); txt(c, "+", 45, 84); txt(c, "-", 76, 84);
      line(c, [[45, 90], [45, 60], [130, 60]]); rect(c, 130, 52, 30, 16, HOT); line(c, [[160, 60], [220, 60]]);
      line(c, [[220, 60], [235, 48]]); line(c, [[245, 60], [290, 60]]); circ(c, 300, 80, 14); line(c, [[300, 94], [300, 180], [76, 180], [76, 140]]);
      tag(c, "Battery", 16, 158, 40, 140);
      tag(c, q ? "Fuse" : "Fuse: melts if too much current flows", 105, 100, 145, 68, HOT, 110);
      tag(c, "Switch", 250, 38, 232, 50);
      tag(c, "Bulb", 320, 112, 305, 92);
      tag(c, "Ground: back to the battery", 120, 198, 200, 180);
    },
    startCircuit(c, o) {
      const q = o && o.quiz;
      title(c, "Starting circuit");
      rect(c, 30, 110, 60, 45); line(c, [[45, 110], [45, 70], [250, 70]], INK, 4);
      rect(c, 140, 120, 40, 30, HOT); rect(c, 250, 55, 70, 40);
      line(c, [[120, 180], [140, 140]], SOFT); line(c, [[180, 135], [215, 135], [215, 70]], SOFT);
      line(c, [[76, 155], [76, 195], [285, 195], [285, 95]], INK, 3);
      tag(c, "Battery", 16, 170, 40, 155);
      tag(c, q ? "Key switch" : "Key switch: small current", 128, 178, 120, 180, INK, 110);
      tag(c, q ? "Relay" : "Relay: small switch for big power", 100, 95, 160, 120, HOT, 110);
      tag(c, "Starter motor", 230, 40, 285, 55);
      tag(c, "Ground strap", 230, 208, 240, 195, HOT);
    },
    charging(c, o) {
      const q = o && o.quiz;
      title(c, "Charging: the alternator");
      circ(c, 90, 130, 40); circ(c, 230, 100, 26); line(c, [[90, 90], [230, 74]]); line(c, [[90, 170], [230, 126]]);
      rect(c, 270, 150, 60, 40); line(c, [[256, 100], [300, 100], [300, 150]], HOT, 2);
      tag(c, "Crank pulley (engine)", 16, 60, 70, 95);
      tag(c, q ? "Alternator" : "Alternator: makes current", 150, 45, 225, 76, HOT);
      tag(c, "Belt", 140, 175, 160, 149);
      tag(c, "Battery", 222, 168, 270, 170);
      txt(c, "Running: 13.8 to 14.7 V", 250, 206, HOT);
    },
    cooling(c, o) {
      const q = o && o.quiz;
      title(c, "Cooling system");
      rect(c, 30, 60, 50, 130); for (let y = 70; y < 185; y += 10) line(c, [[34, y], [76, y]], SOFT, 1);
      rect(c, 180, 90, 100, 80); rect(c, 160, 70, 24, 18, HOT); circ(c, 200, 180, 12);
      line(c, [[80, 70], [160, 78]], INK, 3); line(c, [[80, 180], [188, 182]], INK, 3);
      rect(c, 95, 38, 30, 20); line(c, [[110, 58], [80, 64]], SOFT);
      rect(c, 300, 46, 34, 22, HOT); line(c, [[262, 90], [262, 57], [300, 57]], SOFT, 2); line(c, [[334, 62], [340, 62], [340, 120], [280, 120]], SOFT, 2);
      tag(c, q ? "Heater core" : "Heater core: warms the cab", 236, 32, 300, 50, HOT, 100);
      tag(c, "Radiator", 90, 202, 55, 190);
      tag(c, "Overflow tank", 135, 44, 125, 46);
      tag(c, q ? "Thermostat" : "Thermostat: opens when hot", 92, 120, 168, 88, HOT, 76);
      tag(c, "Engine", 210, 130, 230, 140);
      tag(c, "Water pump", 225, 200, 210, 186);
    },
    ignition(c) {
      title(c, "Ignition: coil, wires, plugs");
      rect(c, 40, 50, 60, 40, HOT);
      for (let k = 0; k < 4; k++) { const x = 160 + k * 45; line(c, [[100, 70], [x, 120]], k === 2 ? HOT : INK, 2); rect(c, x - 6, 120, 12, 30); }
      rect(c, 140, 150, 170, 50);
      tag(c, "Coil: makes high voltage", 16, 120, 60, 90, HOT, 110);
      tag(c, "Plug wires", 250, 60, 225, 105);
      tag(c, "Spark plugs, one per cylinder", 16, 180, 154, 135, INK, 115);
    },
    service(c) {
      title(c, "Under the hood: a service check");
      rect(c, 60, 80, 200, 100); rect(c, 270, 80, 50, 40);
      line(c, [[130, 80], [130, 50]], HOT, 3); circ(c, 130, 46, 5);
      rect(c, 70, 90, 30, 80, SOFT);
      txt(c, "Engine", 180, 135, SOFT);
      tag(c, "Dipstick: oil level and colour", 150, 46, 134, 48, HOT);
      tag(c, "Timing belt under this cover", 16, 200, 85, 170, HOT, 200);
      tag(c, "Coolant tank", 275, 140, 295, 120);
    },
    glow(c, o) {
      const q = o && o.quiz;
      title(c, "Diesel cold start: glow plugs");
      rect(c, 120, 50, 90, 120); rect(c, 125, 120, 80, 40);
      line(c, [[230, 70], [180, 90]], HOT, 4);
      c.save(); c.fillStyle = "rgba(255,143,122,.45)"; c.beginPath(); c.arc(178, 92, 6, 0, 7); c.fill(); c.restore();
      line(c, [[165, 160], [165, 200]], INK, 4);
      tag(c, q ? "Glow plug" : "Glow plug: heats the air on cold mornings", 236, 80, 230, 70, HOT, 110);
      tag(c, q ? "Air in the cylinder" : "Squeezed air gets hot: no spark plug", 16, 80, 140, 90, INK, 95);
      tag(c, "Thick cold oil makes the engine hard to turn", 16, 185, 165, 175, INK, 140);
    },

    /* ------------------------------------------------ read pictures */
    filterRead(c, o) {
      compare(c, "Air filter: hold it up to the light");
      const f = (x, dirty) => { rect(c, x, 70, 120, 100); for (let k = 0; k < 10; k++) line(c, [[x + 8 + k * 11, 74], [x + 8 + k * 11, 166]], SOFT, 1); if (dirty) fillR(c, x + 2, 72, 116, 96, "rgba(40,30,20,.62)"); else fillR(c, x + 2, 72, 116, 96, "rgba(255,240,200,.18)"); };
      f(35, false); f(210, !!o.dirty);
      txt(c, "Light shines through", 95, 190, SOFT);
    },
    dipRead(c, o) {
      if (/tank/i.test(o.what || "")) {
        compare(c, o.what, "The marks");
        const tank = (x, lvl) => { rect(c, x - 35, 60, 70, 130); line(c, [[x - 42, 95], [x + 42, 95]], OK, 1.5); line(c, [[x - 42, 150], [x + 42, 150]], BAD, 1.5); if (lvl != null) fillR(c, x - 33, 190 - lvl * 130, 66, lvl * 130 - 2, o.dark ? "rgba(30,24,18,.8)" : "rgba(214,170,70,.6)"); };
        tank(95, null); txt(c, "MAX", 140, 95, OK, null, "left"); txt(c, "MIN", 140, 150, BAD, null, "left");
        tank(270, o.level == null ? 0.8 : o.level);
        return;
      }
      compare(c, o.what || "Dipstick", "The marks");
      const lvl = o.level == null ? 0.8 : o.level, col = o.dark ? "rgba(30,24,18,.9)" : "rgba(214,170,70,.85)";
      rect(c, 90, 60, 10, 140); line(c, [[84, 90], [106, 90]], OK); line(c, [[84, 150], [106, 150]], BAD); txt(c, "FULL", 140, 90, OK, null, "left"); txt(c, "ADD", 140, 150, BAD, null, "left");
      rect(c, 265, 60, 10, 140);
      const top = 200 - lvl * 140;
      fillR(c, 266, top, 8, 200 - top, col);
      line(c, [[259, 90], [281, 90]], SOFT); line(c, [[259, 150], [281, 150]], SOFT);
    },
    fuseRead(c, o) {
      compare(c, "Fuse: look at the metal strip");
      const fz = (x, blown) => {
        rect(c, x, 80, 60, 70); rect(c, x + 6, 150, 12, 30); rect(c, x + 42, 150, 12, 30);
        if (blown) { line(c, [[x + 12, 150], [x + 12, 122], [x + 24, 110]], INK, 2); line(c, [[x + 36, 112], [x + 48, 122], [x + 48, 150]], INK, 2); fillR(c, x + 22, 100, 18, 14, "rgba(30,24,18,.6)"); }
        else line(c, [[x + 12, 150], [x + 12, 115], [x + 30, 100], [x + 48, 115], [x + 48, 150]], INK, 2);
        txt(c, "15", x + 30, 92, HOT);
      };
      fz(65, false); fz(240, !!o.blown);
    },
    bulbRead(c, o) {
      compare(c, "Bulb: look at the thin wire inside");
      const b = (x, broken) => {
        circ(c, x, 105, 40); rect(c, x - 16, 145, 32, 30);
        line(c, [[x - 12, 145], [x - 12, 110]], SOFT); line(c, [[x + 12, 145], [x + 12, 110]], SOFT);
        c.save(); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath();
        if (broken) { c.moveTo(x - 12, 110); c.lineTo(x - 6, 104); c.lineTo(x - 3, 108); c.moveTo(x + 4, 100); c.lineTo(x + 8, 106); c.lineTo(x + 12, 110); }
        else { c.moveTo(x - 12, 110); for (let k = 0; k < 6; k++) c.lineTo(x - 10 + k * 4, k % 2 ? 100 : 108); c.lineTo(x + 12, 110); }
        c.stroke(); c.restore();
      };
      b(95, false); b(270, !!o.broken);
    },
    beltRead(c, o) {
      compare(c, "Belt: bend it and look at the ribs");
      const belt = (x, cracked) => {
        c.save(); c.beginPath(); c.arc(x, 150, 60, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(x, 150, 46, Math.PI, 0); c.stroke(); c.restore();
        for (let a = 0.15; a < 1; a += 0.1) { const t = Math.PI + a * Math.PI; line(c, [[x + Math.cos(t) * 46, 150 + Math.sin(t) * 46], [x + Math.cos(t) * 60, 150 + Math.sin(t) * 60]], SOFT, 1); }
        if (cracked) for (let a = 0.2; a < 0.95; a += 0.07) { const t = Math.PI + a * Math.PI; line(c, [[x + Math.cos(t) * 52, 150 + Math.sin(t) * 52], [x + Math.cos(t + 0.05) * 60, 150 + Math.sin(t + 0.05) * 60]], BAD, 1.5); }
      };
      belt(95, false); belt(270, !!o.cracked);
    },
    coolantRead(c, o) {
      compare(c, "Overflow tank (engine cold)", "The marks");
      const tank = (x, lvl) => { rect(c, x - 35, 60, 70, 130); line(c, [[x - 42, 95], [x + 42, 95]], OK, 1.5); line(c, [[x - 42, 150], [x + 42, 150]], BAD, 1.5); if (lvl != null) fillR(c, x - 33, 190 - lvl * 130, 66, lvl * 130 - 2, "rgba(159,240,184,.45)"); };
      tank(95, null); txt(c, "MAX", 140, 95, OK, null, "left"); txt(c, "MIN", 140, 150, BAD, null, "left");
      tank(270, o.level == null ? 0.6 : o.level);
    },
    chainRead(c, o) {
      title(c, "Chain slack: push the chain up and down");
      const mm = o.mm || 30;
      line(c, [[40, 80], [320, 80]], INK, 3);                                             // pushed up
      c.save(); c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(214, 80 + mm * 3.2, 320, 80); c.setLineDash([4, 4]); c.stroke(); c.restore();   // pushed down
      rect(c, 190, 60, 14, 140); for (let k = 0; k <= 12; k++) line(c, [[204, 80 + k * 8], [k % 2 ? 210 : 216, 80 + k * 8]], INK, 1);
      for (let k = 2; k <= 12; k += 2) txt(c, String(k * 5), 232, 84 + k * 8, SOFT, null, "left");
      line(c, [[150, 80], [200, 80]], HOT, 1.5); line(c, [[150, 80 + mm * 1.6], [200, 80 + mm * 1.6]], HOT, 1.5);
      txt(c, "Spec: 25 to 35 mm", 280, 200, HOT);
    },
    feelerRead(c, o) {
      title(c, "Valve clearance: which gauge fits?");
      const mm = o.mm || 0.12, g = 5 + mm * 60, y0 = 84, top = y0 + g;
      // the rocker arm on its pivot, the pushrod on one end, the valve stem under the other
      line(c, [[96, 78], [250, 78]], INK, 9); circ(c, 175, 78, 6, null, "#1d4f86"); circ(c, 175, 78, 6);
      line(c, [[240, 84], [240, 186]], INK, 4);
      line(c, [[110, top], [110, 182]], INK, 5);
      c.save(); c.strokeStyle = SOFT; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 10; k++) c.lineTo(110 + (k % 2 ? 11 : -11), top + 22 + k * 6); c.stroke(); c.restore();
      line(c, [[92, 186], [128, 186]], INK, 4);
      // the feeler gauge blade, slid into the gap from the left
      c.save(); c.fillStyle = "rgba(255,210,122,.55)"; c.fillRect(40, y0, 84, g); c.restore(); rect(c, 40, y0, 84, g, HOT);
      tag(c, "Rocker arm", 190, 52, 210, 74);
      tag(c, "Pushrod", 254, 140, 242, 140);
      tag(c, "Valve stem and spring", 130, 172, 112, 160, INK, 80);
      tag(c, "The gauge that fits in the gap", 16, 120, 60, y0 + g, HOT, 90);
      txt(c, mm.toFixed(2) + " mm", 300, 104, HOT, 20);
      txt(c, "Spec card: 0.10 to 0.15 mm", 270, 205, SOFT);
    },
    impellerRead(c, o) {
      compare(c, "Water pump impeller");
      const imp = (x, broken) => {
        circ(c, x, 125, 50); circ(c, x, 125, 14);
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, bad = broken && (k === 1 || k === 2 || k === 5); const L = bad ? 22 : 36; line(c, [[x + Math.cos(a) * 14, 125 + Math.sin(a) * 14], [x + Math.cos(a + 0.3) * L, 125 + Math.sin(a + 0.3) * L]], INK, 4); }
      };
      imp(95, false); imp(270, !!o.broken);
    },
    shearRead(c, o) {
      compare(c, "Shear pin: look where the shafts join");
      const shaft = (x, sheared) => {
        rect(c, x - 60, 110, 55, 24); rect(c, x + 5, 110, 55, 24); rect(c, x - 10, 104, 20, 36);
        if (sheared) { line(c, [[x - 3, 90], [x - 3, 120]], INK, 3); line(c, [[x + 3, 126], [x + 3, 156]], INK, 3); }
        else line(c, [[x, 90], [x, 156]], INK, 3);
      };
      shaft(95, false); shaft(270, !!o.sheared);
    },
    hoseTemp(c, o) {
      title(c, "Engine warm: hose temperatures");
      rect(c, 30, 70, 50, 120); rect(c, 230, 85, 100, 90);
      line(c, [[80, 82], [230, 100]], INK, 4); line(c, [[80, 178], [230, 160]], INK, 4);
      const tag = (x, y, t, name) => { rect(c, x - 32, y - 13, 64, 26, HOT); txt(c, t + " C", x, y + 1, HOT); txt(c, name, x + 40, y + 1, SOFT, null, "left"); };
      tag(125, 60, o.top || 90, "Top hose"); tag(125, 202, o.bottom || 75, "Bottom hose");
      txt(c, "Radiator", 55, 206, SOFT); txt(c, "Engine", 280, 130, SOFT);
    },
    chargeRead(c, o) {
      title(c, "Engine running: battery voltage");
      rect(c, 40, 60, 110, 80); rect(c, 50, 70, 90, 34);
      txt(c, (o.v || 14.2).toFixed(1), 95, 92, HOT, 22);
      const rows = [["over 14.7 V", "too high"], ["13.8 to 14.7 V", "charging"], ["under 13.8 V", "not charging"]];
      rows.forEach(([a, b], i) => { txt(c, a, 165, 80 + i * 28, INK, null, "left"); txt(c, b, 265, 80 + i * 28, SOFT, null, "left"); });
      txt(c, "Chart", 165, 52, SOFT, null, "left");
    },
    ohmRead(c, o) {
      title(c, "Plug wire resistance (power off)");
      rect(c, 40, 60, 110, 80); rect(c, 50, 70, 90, 34);
      txt(c, o.ohms == null ? "OL" : (o.ohms / 1000).toFixed(1) + " k", 95, 92, HOT, 20);
      line(c, [[170, 100], [320, 100]], INK, 3); circ(c, 170, 100, 5); circ(c, 320, 100, 5);
      txt(c, "Spec: 3 to 12 k ohms", 245, 140, SOFT);
    },
    mixRead(c, o) {
      compare(c, "Saw fuel in a clear jar", "Chart: 50:1 mix");
      const jar = (x, tint) => { rect(c, x - 30, 70, 60, 110); fillR(c, x - 28, 100, 56, 78, tint); };
      jar(95, "rgba(120,200,170,.45)"); jar(270, o.mixed ? "rgba(120,200,170,.45)" : "rgba(255,240,200,.25)");
      txt(c, "Mixed oil tints the gas", 95, 198, SOFT);
    }
  };
  Object.keys(DRAW).forEach((k) => B.add(k, DRAW[k]));
})();
