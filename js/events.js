window.FRG = window.FRG || {};

/**
 * FRG.Events: one big town event for each level (the storm, FRG.Storm, is Level 3's).
 *
 *   Level 1  The Fall Fair (summer or fall, at the ball field): the small-engine fix-off, Gail's old tractor for
 *            the tractor pull, the food tent's generator. Judging at 4 PM; a ribbon for the garage.
 *   Level 2  Setting Day (fall or winter, on the wharf): lobster season opens at dawn, and three outboards must be
 *            ready by 10 PM: two-stroke fuel mix, a water pump impeller, gear oil and a shear pin.
 *   Level 4  Haying (spring or summer, at Coldwell Dairy): rain by 5 PM. The tractor's loader hydraulics, the
 *            baler's PTO shear bolt and chain, and the hay elevator's belt.
 *   Level 5  Blizzard warning (fall or winter): a blizzard hits at 6 PM. The school's snowblowers, the plow truck and
 *            the fire hall's standby generator. Afterwards the town is snowed in.
 *
 * How one runs: once you're ready (the level, two jobs into it, the right season, nothing else going on, two quiet
 * days since the last event) it's set for the next morning and a text tells you. On the day: a morning card, a goal
 * for each task (in any order), a deadline. Tasks are FRG.Story.run scenes with graded steps (job "event <id>").
 * When the tasks are done, or the deadline passes, the payoff: thanks from the townsfolk (FRG.Cast thanks lines),
 * money, and something that stays in town (a sign, a banner, a new kind of customer: wantJob()).
 *
 *   newDay(), update(dt), objective(), place(id), sprites are map decor (see below)
 *   start(id, today), reset(id)      the tester
 *   status(id)                       "" | "soon" | "today" | "done"
 *   snowedIn()                       the morning after the blizzard (FRG.World draws the town in winter)
 *   wantJob()                        a template the board should get today (a new customer from an event)
 *   DEFS                             the events and their tasks (the tester lists their questions)
 * Saved in state.story.events: { id: { day, tasks: { taskId: score 0..1 }, told, late, done, doneDay, prize } }.
 * Names, lines and content are drafts for the teacher to review.
 */
FRG.Events = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const all = () => { const S = FRG.Story.story(); if (!S.events || typeof S.events !== "object") S.events = {}; return S.events; };
  const ev = (id) => all()[id] || null;
  const clock = (h) => `${(h % 12) || 12} ${h < 12 || h === 24 ? "AM" : "PM"}`;

  /* ================================================================== drawings (parts named, answers not) */
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT } = B.kit;
  const txt = (c, t, x, y, col, size, align) => { c.save(); c.font = `${size ? 800 : 600} ${size || 12}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = align || "center"; c.fillText(t, x, y); c.restore(); };
  const fillR = (c, x, y, w, h, col) => { c.save(); c.fillStyle = col; c.fillRect(x, y, w, h); c.restore(); };
  const split = (c, t, a, b) => {
    title(c, t);
    c.save(); c.strokeStyle = SOFT; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(180, 40); c.lineTo(180, 205); c.stroke(); c.restore();
    txt(c, a, 95, 46, SOFT); txt(c, b, 270, 46, HOT);
  };
  // gear oil drained from an outboard's lower unit, next to good gear oil
  B.add("gearOilRead", (c, o) => {
    split(c, "Gear oil from the lower unit, in a jar", "Good gear oil", "This motor");
    const jar = (x, milky) => {
      rect(c, x - 32, 70, 64, 112);
      fillR(c, x - 30, 98, 60, 82, milky ? "rgba(226,214,188,.85)" : "rgba(150,96,40,.75)");
      if (milky) { c.save(); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - 24, 112 + k * 16); c.quadraticCurveTo(x, 104 + k * 16, x + 24, 114 + k * 16); c.stroke(); } c.restore(); }
    };
    jar(95, false); jar(270, !!o.milky);
    txt(c, "Hold it up to the light", 180, 204, SOFT);
  });
  // two ways to hook a pulling sled to a tractor (A and B), the student decides which is safe
  B.add("hitchRead", (c) => {
    title(c, "Two ways to hook up the sled");
    const tractor = (x, high, lab) => {
      circ(c, x + 70, 150, 30); circ(c, x + 10, 162, 16);
      rect(c, x - 4, 112, 66, 30); rect(c, x + 46, 84, 34, 34);
      const hy = high ? 118 : 172, hx = x + 102;
      line(c, [[x + 78, hy], [hx, hy]], INK, 4);
      line(c, [[hx, hy], [hx + 62, 186]], HOT, 2.5);
      rect(c, hx + 58, 178, 26, 14, SOFT);
      txt(c, lab, x + 40, 64, HOT, 18);
      line(c, [[x - 20, 192], [x + 160, 192]], SOFT, 1);
    };
    tractor(18, false, "A"); tractor(196, true, "B");
    tag(c, "Chain to the sled", 290, 205, 300, 168, HOT, 70);
  });
  // a generator wired to a building, with the street's power line and a line crew
  B.add("transferSwitch", (c) => {
    title(c, "Standby generator at the fire hall");
    rect(c, 30, 120, 70, 50); circ(c, 52, 145, 10);
    rect(c, 150, 105, 44, 60); line(c, [[162, 120], [182, 140]], HOT, 3);
    rect(c, 240, 80, 100, 90);
    line(c, [[100, 145], [150, 145]], INK, 3); line(c, [[194, 135], [240, 135]], INK, 3);
    line(c, [[172, 105], [172, 50], [330, 50]], INK, 2);
    line(c, [[330, 40], [330, 80]], INK, 3); circ(c, 318, 38, 5); line(c, [[318, 43], [318, 60]], INK, 2);
    tag(c, "Generator", 24, 190, 60, 170);
    tag(c, "Transfer switch", 120, 196, 168, 165, HOT, 90);
    tag(c, "Fire hall panel", 250, 190, 290, 170);
    tag(c, "Power line from the street", 196, 72, 230, 50, INK, 110);
    tag(c, "Line crew", 268, 30, 314, 40, SOFT, 50);
  });
  // a pinhole leak in a hydraulic hose
  B.add("hydroLeak", (c) => {
    title(c, "A leak in a hydraulic hose");
    c.save(); c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.moveTo(30, 150); c.bezierCurveTo(120, 60, 220, 200, 330, 110); c.stroke(); c.restore();
    c.save(); c.lineWidth = 8; c.strokeStyle = "#1d4f86"; c.beginPath(); c.moveTo(30, 150); c.bezierCurveTo(120, 60, 220, 200, 330, 110); c.stroke(); c.restore();
    c.save(); c.strokeStyle = HOT; c.lineWidth = 1; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(176, 136); c.lineTo(200 + k * 4, 70 - k * 3); c.stroke(); } c.restore();
    tag(c, "Fine spray you can hardly see", 216, 38, 206, 68, HOT, 110);
    tag(c, "Oil inside: 2,500 PSI", 40, 196, 90, 120, INK, 120);
  });
  // a big banner, for the payoff scenes
  B.add("eventBanner", (c, o) => {
    title(c, o.sub || "");
    line(c, [[40, 40], [40, 200]], INK, 4); line(c, [[320, 40], [320, 200]], INK, 4);
    c.save(); c.fillStyle = "rgba(255,177,46,.18)"; c.beginPath(); c.moveTo(48, 70); c.quadraticCurveTo(180, 82, 312, 70); c.lineTo(312, 140); c.quadraticCurveTo(180, 152, 48, 140); c.closePath(); c.fill(); c.strokeStyle = HOT; c.lineWidth = 2; c.stroke(); c.restore();
    txt(c, o.text || "", 180, 116, HOT, o.text && o.text.length > 18 ? 16 : 22);
  });

  /* ================================================================== town art: drawn once, winter too */
  const I = FRG.Iso, A = FRG.Art, M = A.MAKERS, { box, roof, wall, wallText, poly, shade } = I;
  const FONT = (px) => `800 ${px}px Archivo, Arial, sans-serif`;
  M.fairTent = () => I.sprite(2, 2, 66, (c, P) => {
    box(c, P, 0.1, 0.1, 0, 1.8, 1.8, 30, "#f4efe4");
    for (let k = 0; k < 6; k++) wall(c, P, 1.904, 0.1 + k * 0.3, 0.25 + k * 0.3, 0, 30, "#c8553d");
    wall(c, P, 1.906, 0.7, 1.3, 0, 24, "#3a2f2a");
    c.save(); c.translate(0, 0); roof(c, P, 2, 2, 30, 30, "#c8553d", 0.05); c.restore();
    box(c, P, 0.97, 0.97, 60, 0.06, 0.06, 10, "#5a4a3a");
    poly(c, [P(1, 1, 70), P(1.4, 1, 66), P(1, 1, 62)], "#e0b23b");
  });
  M.baler = () => I.sprite(2, 1, 40, (c, P) => {
    box(c, P, 0.2, 0.15, 6, 1.5, 0.7, 26, "#b8402e");
    box(c, P, 1.55, 0.25, 6, 0.4, 0.5, 14, "#3d4852");
    box(c, P, 0.05, 0.3, 4, 0.2, 0.4, 6, "#3d4852");
    I.disc(c, P, 0.6, 0.86, 10, 10, "#2a2f36"); I.disc(c, P, 1.3, 0.86, 10, 10, "#2a2f36");
    wall(c, P, 0.852, 0.3, 1.6, 26, 29, "#e0b23b");
  });
  M.elevator = () => I.sprite(1, 2, 80, (c, P) => {
    box(c, P, 0.3, 1.6, 0, 0.4, 0.3, 14, "#5a6b3a");
    poly(c, [P(0.35, 1.8, 14), P(0.65, 1.8, 14), P(0.65, 0.1, 74), P(0.35, 0.1, 74)], "#8a929c");
    poly(c, [P(0.4, 1.75, 16), P(0.6, 1.75, 16), P(0.6, 0.15, 76), P(0.4, 0.15, 76)], "#3d4852");
    box(c, P, 0.38, 0.9, 40, 0.24, 0.3, 10, "#d9b45e");
  });
  M.baleStack = () => I.sprite(1, 1, 40, (c, P) => {
    for (const [x, y, z] of [[0.08, 0.1, 0], [0.08, 0.55, 0], [0.5, 0.1, 0], [0.5, 0.55, 0], [0.28, 0.3, 14]]) box(c, P, x, y, z, 0.42, 0.4, 14, "#d9b45e");
  });
  // a cloth sign on two posts, along x ("@y" turns it). Key: banner_<id> (see BANNERS)
  const BANNERS = {
    fair: [["FUNDY SHORE", "FALL FAIR"], "#2f5d8c"],
    wharf: [["OUTBOARDS?", "FUNDY ROAD GARAGE"], "#2f7d6d"],
    thanks: [["THANK YOU", "FUNDY ROAD GARAGE"], "#8c2f2f"],
    lobster: [["SETTING DAY"], "#c8553d"]
  };
  Object.keys(BANNERS).forEach((k) => {
    M["banner_" + k] = () => I.sprite(3, 1, 52, (c, P) => {
      for (const x of [0.12, 2.82]) box(c, P, x, 0.45, 0, 0.06, 0.06, 50, "#6b5a48");
      const L = BANNERS[k][0];
      wall(c, P, 0.5, 0.18, 2.82, 26, 50, BANNERS[k][1]);
      wall(c, P, 0.502, 0.22, 2.78, 27, 28, "rgba(255,255,255,.35)");
      L.forEach((t, i) => wallText(c, P, 1.5, 0.504, L.length === 1 ? 38 : 44 - i * 11, t, FONT(L.length === 1 ? 11 : 9), "#f4efe4", 2.6));
    }, { noShadow: true });
  });
  // the ribbon sign by the garage: the fair prize (1st, 2nd or 3rd)
  ["1ST", "2ND", "3RD"].forEach((p, i) => {
    M["ribbon" + (i + 1)] = () => I.sprite(1, 1, 50, (c, P) => {
      box(c, P, 0.47, 0.47, 0, 0.06, 0.06, 26, "#6b5a48");
      box(c, P, 0.15, 0.45, 24, 0.7, 0.06, 22, "#f4efe4");
      wallText(c, P, 0.5, 0.512, 40, "FIX-OFF", FONT(5), "#2a2f36", 0.62);
      const col = ["#c8553d", "#2f5d8c", "#e9e2d0"][i];
      const [x, y] = P(0.5, 0.52, 30);
      c.fillStyle = col; c.beginPath(); c.arc(x, y - 1, 4.2, 0, 7); c.fill();
      c.fillStyle = "#e0b23b"; c.font = FONT(4); c.textAlign = "center"; c.fillText(p, x, y + 0.5);
    }, { noShadow: true });
  });

  /* ================================================================== the events */
  // a task: { id, map, at: [x, y], label, verb, goal (the objective sentence), title, pic, steps }
  const DEFS = [
    {
      id: "fair", level: 1, seasons: ["Summer", "Autumn"], deadline: 16, title: "The Fall Fair", short: "Fall fair",
      host: "rosie", pic: "mower", banner: "FUNDY SHORE FALL FAIR",
      morning: `<p class="wo-quote big">The Fundy Shore Fall Fair is on at the ball field. Tents, pie, the 4-H calves, and a small-engine fix-off.</p>
        <p>Rosie: "Three things need you today. The fix-off, Gail's old tractor for the tractor pull, and the generator for my food tent."</p>
        <p class="item-meta">The judging is at 4 PM.</p>`,
      wrap: { at: "evJudge", goal: "Fall fair: go to the judges' stand at the ball field for the prizes." },
      tasks: [
        { id: "fixoff", map: "fundy", at: [9.8, 6.0], label: "Fix-off tent", verb: "enter the fix-off", goal: "Fall fair: enter the small-engine fix-off in the fair tent at the ball field.",
          title: "The small-engine fix-off", pic: "mower", steps: [
            { text: "<p>Three teams, three mowers, one clock. Each mower has a problem. First one running wins.</p><p>Yours cranks, but it won't start.</p>", pic: "mower" },
            { read: "filterRead", opts: { dirty: true }, q: "You pull the air filter. Hold it up to the light. Can it go back in?", options: ["No, it's plugged: put in a new one", "Yes, it's fine"], answer: 0, outcome: "3.11",
              why: "Hardly any light comes through. A plugged filter chokes the engine: too much fuel, not enough air." },
            { read: "fuelJar", opts: { bad: true }, q: "Now the gas. Compare it with fresh gas. Can it stay?", options: ["No, it's old: drain it", "Yes, it's fine"], answer: 0, outcome: "3.11",
              why: "Old gas goes dark and gummy. It won't light well, and it plugs the carburetor." },
            { order: "Get it running, safely and fast", outcome: "3.11", tip: "Plug wire off first, so it can't start while your hands are in it.",
              steps: ["Pull the spark plug wire off", "Put in a new air filter", "Drain the old gas into a gas can", "Fill with fresh gas", "Put the spark plug wire back on", "Prime, choke, and pull"] },
            { pic: "fourStroke", opts: { quiz: true }, q: "It starts! The judge asks: on which stroke does the engine make its push?", options: ["Power: the burning fuel pushes the piston down", "Intake", "Exhaust"], outcome: "3.12",
              why: "Intake, compression, power, exhaust. Only the power stroke pushes. The others get ready for it." }
          ] },
        { id: "pull", map: "fundy", at: [5.6, 8.0], label: "Gail's old tractor", verb: "get it ready", goal: "Fall fair: help Gail get her old tractor ready for the tractor pull.",
          title: "The antique tractor pull", pic: "plowGear", steps: [
            { text: "<p>Gail Coldwell entered her grandfather's 1952 tractor in the antique pull. The tractor drags a heavy sled as far as it can.</p><p>\"Last year we spun the wheels and went nowhere. And Dad hooked the chain way up high. I don't think that was right.\"</p>", pic: "hitchRead" },
            { read: "hitchRead", q: "The sled hooks to the tractor with a chain. Which way is safe?", options: ["A: low, on the drawbar", "B: high, above the back axle"], answer: 0, outcome: "3.4",
              why: "Hooked high, a hard pull can lift the front and flip the tractor over backwards onto the driver. Low on the drawbar keeps the front down." },
            { pic: "plowGear", q: "Which gear for the pull?", options: ["A low gear: slower, but more torque", "Top gear, for speed", "Whatever gear it's in"], outcome: "3.4",
              why: "Low gear trades speed for torque. The pull is slow and heavy. Torque is what moves the sled." },
            { pic: "beltDrive", q: "The fan belt on the old tractor is loose. What happens if you pull hard with a loose belt?", options: ["It slips: the fan and the generator slow down, and the engine can overheat", "Nothing, belts don't matter", "The tractor goes faster"], outcome: "3.14",
              why: "A loose belt slips on its pulleys. The fan can't cool the engine, and a working tractor makes a lot of heat." }
          ] },
        { id: "food", map: "fundy", at: [7.6, 9.3], label: "Food tent generator", verb: "check it", goal: "Fall fair: the generator for Rosie's food tent needs a look.",
          title: "Power for the food tent", pic: "genset", steps: [
            { text: "<p>Rosie's chowder booth runs on a borrowed generator: 2,000 watts. \"It keeps cutting out. And there's a line of hungry people.\"</p>", pic: "genset" },
            { read: "dipRead", opts: { level: 0.15, what: "Generator oil" }, q: "Check the oil first. What do you see?", options: ["It's low: add oil", "It's full"], answer: 0, outcome: "5.6",
              why: "The oil is way down. The low-oil switch shuts the engine off to save it. Oil keeps metal parts from grinding." },
            { pic: "genset", q: "Rosie wants the 1,500 W kettle, the 800 W coffee urn and 100 W of lights on at once. The generator gives 2,000 W. What happens?", options: ["Too much: 2,400 W. The breaker trips.", "It works fine", "The food cooks faster"], outcome: "4.4",
              why: "Add the watts: 1,500 + 800 + 100 = 2,400 W. That's more than 2,000 W. Run the kettle and the urn at different times." },
            { pic: "genset", q: "The extension cord says 15 A at 120 V. How many watts can it carry?", options: ["1,800 W", "135 W", "15,000 W"], outcome: "1.1",
              why: "Watts = volts x amps. 120 x 15 = 1,800 W. More than that and the cord gets hot." }
          ] }
      ],
      payoff: (e, d) => {
        const sc = score(e, d), place = !done(e, d).length ? 0 : sc >= 0.85 ? 1 : sc >= 0.6 ? 2 : 3;
        e.prize = place;
        const cash = [0, 60, 40, 25][place];
        return {
          pic: "eventBanner", opts: { text: place ? `FIX-OFF: ${["", "1ST", "2ND", "3RD"][place]} PRIZE` : "FUNDY SHORE FAIR", sub: "The judges' stand" },
          lead: place ? `<p>The judges add up the scores. Third... second... </p><p class="wo-quote big">"${["", "First prize", "Second prize", "Third prize"][place]} in the small-engine fix-off: Fundy Road Garage!"</p>`
            : "<p>The fix-off is over without you. Still, the fair was a good day.</p>",
          cash, rep: place === 1 ? 6 : 3, friends: { rosie: 8, coldwell: 8 }, keep: place ? `A ${["", "first", "second", "third"][place]} prize ribbon sign by the garage. The fair committee will bring you their generators.` : "",
          job: "generatorStops", every: 4
        };
      }
    },
    {
      id: "lobster", level: 2, seasons: ["Autumn", "Winter"], deadline: 22, title: "Setting Day", short: "Setting Day",
      host: "doucette", pic: "outboard", banner: "SETTING DAY",
      morning: `<p class="wo-quote big">Lobster season opens tomorrow at dawn. Setting Day: every boat on the shore heads out at once, loaded with traps.</p>
        <p>Remy Doucette: "Three outboards on the wharf need you before tonight. If a motor quits out there, it's a long, cold row home."</p>
        <p class="item-meta">Have them ready by 10 PM.</p>`,
      wrap: { home: true, goal: "Setting Day: the boats are ready. Get some sleep: they leave at dawn." },
      tasks: [
        { id: "mix", map: "fundy", at: [30.4, 41.4], label: "Remy's outboard", verb: "check it", goal: "Setting Day: Remy's outboard won't run right. It's on the wharf.",
          title: "Remy's outboard", pic: "outboard", steps: [
            { text: "<p>Remy's skiff has a small two-stroke outboard. \"It ran all summer. Now it smokes, then it dies. My nephew filled the tank.\"</p>", pic: "outboard" },
            { read: "mixRead", opts: { mixed: false }, q: "You pour some fuel from the tank into a clear jar. Compare it with the chart. Is it mixed?", options: ["No: it's plain gas, no oil", "Yes: it's mixed right"], answer: 0, outcome: "3.12",
              why: "Two-stroke oil tints the gas. This is clear. With no oil in the gas, a two-stroke has nothing keeping its insides from wearing." },
            { pic: "outboard", q: "The can says 50:1. How much oil goes in 5 litres (5,000 mL) of gas?", options: ["100 mL", "50 mL", "500 mL"], outcome: "3.11",
              why: "50:1 means 50 parts gas to 1 part oil. 5,000 / 50 = 100 mL." },
            { order: "Drain it and mix fresh fuel", outcome: "3.11", tip: "Do it on the wharf, not in the boat, with a rag and a pan for spills.",
              steps: ["Drain the tank into a gas can", "Pour the two-stroke oil into a clean can", "Add the gas", "Cap it and shake it", "Mark the can: MIX 50:1", "Fill the tank and pump the primer bulb"] }
          ] },
        { id: "pump", map: "fundy", at: [31.6, 42.8], label: "Jean-Luc's boat", verb: "look at the motor", goal: "Setting Day: Jean-Luc's outboard runs hot. His boat is on the wharf.",
          title: "Jean-Luc's outboard", pic: "outboard", steps: [
            { text: "<p>Jean-Luc has twelve motors to look at tonight, and his own runs hot. \"The little stream of water out the side is gone.\"</p><p>That stream is the telltale. It shows the water pump is moving cooling water.</p>", pic: "outboard" },
            { read: "impellerRead", opts: { broken: true }, q: "You take off the lower unit and pull out the water pump impeller. Compare it. Can it go back in?", options: ["No: the blades are broken", "Yes, it's fine"], answer: 0, outcome: "5.2",
              why: "Some blades are torn off. It can't push the water up to cool the engine. And the bits can block the water passages." },
            { order: "Put in a new impeller", outcome: "3.11", tip: "The blades all bend the same way as it turns in. Grease helps.",
              steps: ["Take off the lower unit", "Pull out the old impeller and find the broken bits", "Grease the new impeller", "Turn the shaft so the blades bend the right way as it goes in", "Bolt the lower unit back on", "Run it in a tank of water and check the telltale"] },
            { pic: "outboard", q: "Why do you rinse an outboard with fresh water after every trip in the sea?", options: ["Salt water eats metal and blocks the water passages", "To make it shiny", "Fresh water makes it faster"], outcome: "5.2",
              why: "Salt corrodes metal and leaves crust in the cooling passages. Then the engine can't get rid of its heat." }
          ] },
        { id: "gear", map: "fundy", at: [30.9, 44.6], label: "The last boat", verb: "look at the motor", goal: "Setting Day: the last boat at the end of the wharf won't move. Check its motor.",
          title: "The boat that won't go", pic: "outboard", steps: [
            { text: "<p>The engine on the last boat runs fine. But in gear, the propeller just spins and the boat sits still.</p>", pic: "outboard" },
            { read: "shearRead", opts: { sheared: true }, q: "You take the propeller off. Look at the shear pin where the shafts join.", options: ["It's broken: put in a new shear pin", "It's fine"], answer: 0, outcome: "3.14",
              why: "The pin is in two pieces. The shaft turns, but the prop doesn't. The prop must have hit a rock." },
            { pic: "outboard", q: "Why use a soft shear pin, and not a hard steel bolt?", options: ["It breaks on purpose when the prop hits something, and saves the gears", "Bolts are too expensive", "It makes the boat faster"], outcome: "3.14",
              why: "The pin is the weak link. A broken pin costs a dollar. Broken gears in the lower unit cost hundreds." },
            { read: "gearOilRead", opts: { milky: true }, q: "While you're there, you drain the gear oil from the lower unit. Compare. What does it tell you?", options: ["Water is getting in: a seal is leaking", "It's fine", "It needs thicker oil"], answer: 0, outcome: "5.6",
              why: "Milky gear oil has water mixed in. Water doesn't keep the gears apart like oil does. Put in new seals and fresh gear oil." }
          ] }
      ],
      payoff: (e, d) => {
        const n = done(e, d).length;
        return {
          pic: "eventBanner", opts: { text: "SETTING DAY", sub: "6 AM on the wharf" },
          lead: `<p>Six in the morning. The wharf is full: trucks, traps stacked high, families in rain jackets. At the signal, the boats head out one after another.</p>
            ${n === d.tasks.length ? "<p>Every motor fires on the first pull.</p>" : `<p>${n ? `${n} of the motors you looked at run great.` : "Nobody looked at the motors."} One boat has to be towed out by a cousin.</p>`}`,
          cash: 30 * n + 15, rep: n === d.tasks.length ? 5 : 2, friends: { doucette: 10 }, energy: 15, extra: "Remy hands you a bag of lobster for later.",
          keep: n ? "A sign at the head of the wharf: \"Outboards? Fundy Road Garage.\" Fishers will bring you their motors." : "",
          job: "outboardHot", every: 3
        };
      }
    },
    {
      id: "hay", level: 4, seasons: ["Spring", "Summer"], deadline: 17, title: "Haying", short: "Haying",
      host: "coldwell", pic: "tractor", banner: "",
      morning: `<p class="wo-quote big">Gail Coldwell calls at 6 AM. "The hay's dry and rain's coming by 5 o'clock. Two days of work in one."</p>
        <p>"The tractor, the baler and the hay elevator all have to hold up. And they've all got problems. Can you come out to the farm?"</p>
        <p class="item-meta">The rain comes at 5 PM.</p>`,
      wrap: { at: "barnLook", goal: "Haying: the last load is in. See Gail at the barn." },
      tasks: [
        { id: "loader", map: "farm", at: [13.2, 12.6], label: "The tractor", verb: "look at the loader", goal: "Haying: the tractor's loader won't lift. It's in the farmyard.",
          title: "The tractor's loader", pic: "lift", steps: [
            { text: "<p>The loader on the front of the tractor lifts the round bales onto the wagon. Today it barely lifts at all, and there's oil on the ground.</p>", pic: "lift" },
            { read: "dipRead", opts: { level: 0.1, what: "Hydraulic oil tank" }, q: "Check the hydraulic oil. Compare it with the marks.", options: ["It's low: oil is leaking out somewhere", "It's full"], answer: 0, outcome: "5.4",
              why: "Way under the low mark. Hydraulics push with oil. Not enough oil means not enough push, and it's going somewhere." },
            { read: "hydroLeak", q: "One hose is wet. How do you find the exact leak?", options: ["Pass a piece of cardboard along the hose", "Run your hand along the hose", "Put your face close and look"], answer: 0, outcome: "5.4",
              why: "Oil at 2,500 PSI can shoot through skin from a pinhole. That's a trip to the hospital. Cardboard shows the spray safely." },
            { order: "Replace the leaking hose", outcome: "5.4", tip: "Let the pressure out first. A loader up in the air is stored energy.",
              steps: ["Lower the loader to the ground", "Shut off the tractor", "Move the levers back and forth to let the pressure out", "Loosen the fittings with a rag around them", "Put in the new hose", "Top up the hydraulic oil", "Run it and check for leaks with cardboard"] }
          ] },
        { id: "baler", map: "farm", at: [28.4, 17.7], label: "The baler", verb: "look at it", goal: "Haying: the baler stopped in the hay field.",
          title: "The baler", pic: "clutchPto", steps: [
            { text: "<p>The tractor's PTO shaft spins the baler. With a bang, the baler stopped. The tractor still runs.</p>", pic: "clutchPto" },
            { read: "shearRead", opts: { sheared: true }, q: "Look where the PTO shaft joins the baler. What happened?", options: ["The shear bolt broke", "Nothing's wrong there"], answer: 0, outcome: "3.14",
              why: "The shear bolt snapped, so the shaft turns and the baler doesn't. Something jammed the pickup." },
            { order: "PTO safety: fix the jam and the shear bolt", outcome: "3.14", tip: "A PTO shaft can grab a sleeve and pull you in faster than you can let go.",
              steps: ["Turn off the PTO", "Shut off the engine and take the key", "Wait until everything stops turning", "Pull the jammed hay out of the pickup", "Put in a new shear bolt of the same grade", "Everyone stands clear, then start the PTO slowly"] },
            { read: "chainRead", opts: { mm: 55 }, q: "While it's stopped, check a drive chain on the baler. Is the slack right?", options: ["Too loose: tighten it", "In spec", "Too tight"], answer: 0, outcome: "3.14",
              why: "About 55 mm. The spec is 25 to 35 mm. A loose chain jumps its sprocket and wears fast." }
          ] },
        { id: "elevator", map: "farm", at: [10.6, 8.4], label: "The hay elevator", verb: "look at it", goal: "Haying: the hay elevator at the barn is slipping.",
          title: "The hay elevator", pic: "beltDrive", steps: [
            { text: "<p>The hay elevator carries the bales up into the loft. An electric motor turns it with a belt. The motor hums, but the bales stop halfway up.</p>", pic: "beltDrive" },
            { read: "beltRead", opts: { cracked: true }, q: "Shut it off and unplug it. Look at the belt. Can it stay?", options: ["No: put in a new belt", "Yes, it's fine"], answer: 0, outcome: "3.14",
              why: "Deep cracks across the ribs. It's glazed and slipping, and it could snap." },
            { pic: "beltDrive", q: "The new belt still slips when the elevator is full. What fixes it?", options: ["Tighten the belt to the right tension", "Spray oil on the belt", "Run the motor faster"], outcome: "3.14",
              why: "A belt drives by grip. Too loose and it slips. Never oil a belt: that makes it slip more." },
            { pic: "beltDrive", q: "The elevator lifts a bale up to the loft. Where does the motor's energy go?", options: ["Electricity turns into motion, and the bale gets stored energy up high", "It disappears", "Into the hay as food"], outcome: "4.5",
              why: "Electrical energy becomes motion. Lifting the bale stores energy in it by height, and some energy turns to heat." }
          ] }
      ],
      payoff: (e, d) => {
        const n = done(e, d).length;
        return {
          pic: "eventBanner", opts: { text: "HAY'S IN", sub: "Coldwell Dairy" },
          lead: n === d.tasks.length ? "<p>The last load rolls into the barn as the first drops hit the roof. Gail closes the big door and leans on it, laughing.</p>"
            : `<p>The rain came before it was all in. ${n ? "Most of the hay made it, wet on top." : "Gail got some in by hand."} "We'll manage. We always do."</p>`,
          cash: 40 * n + 20, rep: n === d.tasks.length ? 5 : 2, friends: { coldwell: 10, pyke: 5 }, energy: 10, extra: "Gail sends you home with fresh milk and an apple pie.",
          keep: n ? "Bales stacked by the barn all year. Gail will send you her farm machines." : "",
          job: "tractorDrive", every: 4
        };
      }
    },
    {
      id: "blizzard", level: 5, seasons: ["Autumn", "Winter"], deadline: 18, title: "Blizzard warning", short: "Blizzard warning",
      host: "tobin", pic: "plowLift", banner: "",
      morning: `<p class="wo-quote big">A blizzard warning: 50 cm of snow and wind up to 90 km/h, starting at 6 tonight.</p>
        <p>Chief Tobin: "Last time we got caught. Not this time. Three things on my list, and you're the one to do them."</p>
        <p class="item-meta">Get them ready before 6 PM.</p>`,
      wrap: { home: true, goal: "Blizzard: everything that could be done is done. Go home and sleep it out." },
      tasks: [
        { id: "blowers", map: "fundy", at: [22.7, 27.3], label: "School snowblowers", verb: "get them ready", goal: "Blizzard warning: the school's snowblowers have to run before 6 PM.",
          title: "The school's snowblowers", pic: "snowblower", steps: [
            { text: "<p>The school has two snowblowers for the walks and the bus loop. They've sat in the shed since last winter.</p>", pic: "snowblower" },
            { read: "fuelJar", opts: { bad: true }, q: "You drain some gas from one. Compare it with fresh gas.", options: ["It's old: drain it all", "It's fine"], answer: 0, outcome: "3.11",
              why: "A year in the tank turns gas dark and gummy. It plugs the tiny holes in the carburetor." },
            { read: "shearRead", opts: { sheared: true }, q: "The auger on the other one won't turn. Look at the shear pin.", options: ["Broken: put in a new one", "It's fine"], answer: 0, outcome: "3.14",
              why: "Broken in two. Somebody hit a chunk of ice last year. The pin broke to save the gearbox." },
            { order: "Get both snowblowers ready", outcome: "3.11", tip: "Never clear a jam with your hand, even with the engine off. Use the clearing tool.",
              steps: ["Drain the old gas", "Fresh gas with fuel stabilizer", "New shear pins in the auger", "Check the oil", "Start each one and run it for 5 minutes"] }
          ] },
        { id: "plow", map: "fundy", at: [38.7, 17.4], label: "The plow truck", verb: "get it ready", goal: "Blizzard warning: get the plow truck ready. It's beside the fire hall.",
          title: "The plow truck", pic: "plowLift", steps: [
            { text: "<p>The plow blade goes on the front of the town truck for winter. It lifts and turns with hydraulics.</p>", pic: "plowLift" },
            { read: "dipRead", opts: { level: 0.2, what: "Plow hydraulic tank" }, q: "Check the plow's hydraulic fluid. Compare it with the marks.", options: ["It's low: top it up", "It's full"], answer: 0, outcome: "5.4",
              why: "It's under the low mark. With too little fluid the pump sucks air, and the blade drops or won't lift." },
            { order: "Hook up the plow", outcome: "5.4", tip: "Nobody stands under or in front of the blade while it moves.",
              steps: ["Drive the truck up to the plow frame", "Pin the frame to the truck", "Connect the hydraulic lines and the lights", "Top up the hydraulic fluid", "Raise and lower the blade a few times to push out the air", "Check the plow lights work"] },
            { pic: "plowLift", q: "A small pump pushes on the fluid. How can it lift a heavy steel blade?", options: ["The pressure pushes on a bigger piston, so the force is bigger", "The fluid is very light", "The truck's battery lifts it"], outcome: "5.4",
              why: "Same pressure, bigger area, more force. That's hydraulics: a small push becomes a big one." }
          ] },
        { id: "standby", map: "fundy", at: [33.0, 17.0], label: "Standby generator", verb: "check it", goal: "Blizzard warning: the fire hall's standby generator needs a check.",
          title: "The standby generator", pic: "transferSwitch", steps: [
            { text: "<p>When the power goes out, this generator keeps the fire hall running: the radios, the heat, the big doors.</p>", pic: "transferSwitch" },
            { read: "dipRead", opts: { level: 0.85, dark: true, what: "Generator oil" }, q: "Check the oil.", options: ["The level is fine, but it's black: change it", "It's fine, leave it", "It's low: add oil"], answer: 0, outcome: "5.6",
              why: "It's full, but black and dirty. Dirty oil doesn't protect the engine. Change it before a long run in a storm." },
            { pic: "transferSwitch", q: "The generator connects through a transfer switch. Why does it need one?", options: ["So its power can't flow back out on the street lines and hurt the line crew", "To make the power stronger", "To start the engine"], outcome: "1.2",
              why: "The switch picks one source: the street or the generator, never both. Without it, power could run backward up the lines to people fixing them." },
            { pic: "blockHeater", opts: { quiz: true }, q: "Why plug in the generator's block heater tonight?", options: ["A warm engine starts easier, and its oil flows right away", "To charge the battery", "To melt the snow on the roof"], outcome: "5.5",
              why: "Cold oil is thick and slow. A block heater keeps the engine warm, so it starts on the first try when the power fails." }
          ] }
      ],
      payoff: (e, d) => {
        const n = done(e, d).length, miss = d.tasks.filter((t) => !(t.id in e.tasks)).map((t) => t.id);
        const lines = { blowers: "The school walks stayed buried: no snowblowers.", plow: "The plow got going late. Main Street was shut till noon.", standby: "The fire hall was dark for two hours." };
        return {
          pic: "eventBanner", opts: { text: n ? "THANK YOU, FUNDY ROAD" : "DIGGING OUT", sub: "The morning after" },
          lead: `<p>The blizzard roared all night. This morning the town is buried: drifts to the windows, cars just white lumps.</p>
            ${miss.length ? `<p>${miss.map((k) => lines[k]).join(" ")}</p>` : "<p>The plow was out by 5 AM. The fire hall had power all night. The school walks are clear.</p>"}`,
          cash: 50 * n + 25, rep: n === d.tasks.length ? 6 : 2, friends: { tobin: 10, melanson: 8 },
          keep: n ? "A banner beside the fire hall: \"Thank you, Fundy Road Garage.\"" : "",
          snow: true
        };
      }
    }
  ];
  const def = (id) => DEFS.find((d) => d.id === id);
  const done = (e, d) => d.tasks.filter((t) => t.id in e.tasks);
  function score(e, d) { return d.tasks.reduce((a, t) => a + (e.tasks[t.id] || 0), 0) / d.tasks.length; }

  /* ================================================================== when they happen */
  const hourNow = () => st().timeMin / 60;
  const lvlOk = (d) => { const s = st(); return (s.level || 0) > d.level || ((s.level || 0) === d.level && (s.levelJobs || 0) >= 2); };
  const busy = () => !!(FRG.Storm && FRG.Storm.active()) || DEFS.some((d) => { const e = ev(d.id); return e && !e.done; });
  const quietDays = () => { const days = DEFS.map((d) => ev(d.id)).filter((e) => e && e.done).map((e) => e.doneDay || 0); return days.length ? st().dayCount - Math.max(...days) : 99; };
  // the event that's on today (or yesterday's, still waiting for its payoff)
  function current() { return DEFS.find((d) => { const e = ev(d.id); return e && !e.done && e.day <= st().dayCount; }) || null; }
  function today() { const d = current(); return d && ev(d.id).day === st().dayCount ? d : null; }
  function status(id) { const e = ev(id); if (!e) return ""; if (e.done) return "done"; return e.day > st().dayCount ? "soon" : "today"; }
  const soon = (id) => status(id) === "soon";
  const late = (d) => !!ev(d.id).late || hourNow() >= d.deadline;
  const finished = (d) => done(ev(d.id), d).length === d.tasks.length;

  function newDay() {
    const s = st();
    // a scheduled day the storm took: move it back a day
    DEFS.forEach((d) => { const e = ev(d.id); if (e && !e.done && e.day === s.dayCount && FRG.Storm && FRG.Storm.active()) e.day += 1; });
    if (busy() || quietDays() < 2) return;
    const d = DEFS.find((x) => !ev(x.id) && lvlOk(x) && x.seasons.includes(s.season));
    if (d) all()[d.id] = { day: s.dayCount + 1, tasks: {} };
  }
  function snowedIn() {
    const e = ev("blizzard");
    return !!e && !!e.hit && st().dayCount <= e.hit + 1;
  }

  /* ================================================================== every frame (no window open) */
  let wait = 0;
  function update(dt) {
    if ((wait -= dt) > 0) return;
    wait = 500;
    const d = current();
    if (!d) return;
    const e = ev(d.id), s = st();
    // a day late (slept through the end): the payoff comes this morning
    if (e.day < s.dayCount) { payoff(d); wait = 30000; return; }   // closed without finishing: ask again in a while
    if (!e.told) { morning(d); return; }
    if (!e.late && hourNow() >= d.deadline) {
      e.late = true;
      if (d.id === "blizzard") { s.weather = "Snow"; e.hit = s.dayCount; FRG.World.refresh(); }
      if (!finished(d)) G().toast(d.id === "blizzard" ? "6 PM: the blizzard is here." : `It's ${clock(d.deadline)}. Time's up for ${d.short.toLowerCase()}.`, "bad");
      G().objectiveChanged();
    }
  }
  function morning(d) {
    const e = ev(d.id);
    e.told = true;
    if (FRG.Audio) FRG.Audio.sfx(d.id === "blizzard" ? "bad" : "phone");
    G().openModal(d.title, `${d.morning}
      <ul class="test-log">${d.tasks.map((t) => `<li>${esc(t.title)}</li>`).join("")}</ul>
      <div class="dialog-actions"><button class="btn btn-primary" id="e-ok">Let's go</button></div>`);
    $("e-ok").onclick = () => { G().closeModal(); G().objectiveChanged(); FRG.World.refresh(); };
  }

  /* ================================================================== the tasks */
  function runTask(d, t) {
    const e = ev(d.id);
    if (t.id in e.tasks) return FRG.Story.msg(t.title, "<p>Done. It's ready.</p>");
    if (late(d)) return FRG.Story.msg(t.title, `<p>It's past ${clock(d.deadline)}. Too late for this one.</p>`);
    let pts = 0, n = 0;
    const key = "ev_" + d.id + "_" + t.id;
    // a restart after leaving halfway counts only the steps done now
    FRG.Story.run(t.title, key, t.steps, () => {
      e.tasks[t.id] = n ? Math.round((pts / n) * 100) / 100 : 1;
      const left = d.tasks.filter((x) => !(x.id in e.tasks)).length;
      G().toast(left ? `${t.title}: done. ${left} to go.` : `${d.short}: all done!`, "good");
      G().useEnergy && G().useEnergy(4);
    }, { job: "event " + d.id, pic: t.pic, minutes: 15, score: (sc) => { pts += sc; n += 1; } });
  }

  /* ================================================================== the payoff */
  function payoff(d) {
    const e = ev(d.id);
    if (e.done) return;
    const P = d.payoff(e, d);
    // skipped it altogether: no thanks, no reputation or friendship for it
    const none = !Object.keys(e.tasks || {}).length;
    if (none) { P.rep = 0; P.friends = null; P.cash = 0; P.extra = ""; P.energy = 0; }
    const host = FRG.Cast.PEOPLE[d.host], all3 = FRG.Cast.thanks(d.id);
    const thanks = all3.filter((q) => host && q.name === host.name).concat(all3.filter((q) => !host || q.name !== host.name)).slice(0, 3);
    const quotes = thanks.map((q) => `<p><b>${esc(q.name)}:</b> <span class="wo-quote">"${esc(q.line)}"</span></p>`).join("");
    const steps = [
      { text: P.lead, pic: P.pic, opts: P.opts },
      { text: quotes || "<p>People stop you on the street all day to say thanks.</p>", pic: P.pic, opts: P.opts },
      { q: "A town needs people who can fix things. Which of these is a Red Seal trade you could train for here?", pic: P.pic, opts: P.opts,
        options: [d.id === "lobster" ? "Marine service technician" : d.id === "hay" ? "Agricultural equipment technician" : d.id === "blizzard" ? "Heavy equipment technician" : "Outdoor power equipment technician", "Weather forecaster", "Lobster"],
        outcome: "7.1", why: "It's a skilled trade: you learn on the job, get paid while you train, and take blocks at a trades college." },
      { text: `<p>${P.cash ? `<b>+$${P.cash}</b> from the town. ` : ""}${P.extra ? esc(P.extra) : ""}</p>${P.keep ? `<p class="perk"><b>New:</b> ${esc(P.keep)}</p>` : ""}`, pic: P.pic, opts: P.opts, btn: "Finish" }
    ];
    if (!P.cash && !P.keep && !P.extra) steps.pop();
    if (none) steps.splice(1, 1);
    FRG.Story.run(d.title, "ev_" + d.id + "_payoff", steps, () => {
      const s = st();
      e.done = true; e.doneDay = s.dayCount;
      if (P.job && P.keep) { e.job = P.job; e.every = P.every || 4; }
      s.cash = Math.round((s.cash + (P.cash || 0)) * 100) / 100;
      s.rep = Math.max(0, Math.min(100, (s.rep || 50) + (P.rep || 0)));
      if (P.energy) s.energy = Math.min(100, s.energy + P.energy);
      Object.entries(P.friends || {}).forEach(([id, n]) => FRG.Cast.add(id, n));
      if (P.snow) { if (!e.hit) e.hit = s.dayCount - 1; s.weather = "Cloudy"; }
      (s.log || (s.log = [])).push({ d: s.dayCount, job: d.title, who: "the town", note: "" });
      // tidy up tasks left halfway
      d.tasks.forEach((t) => delete FRG.Story.story().prog["ev_" + d.id + "_" + t.id]);
      if (FRG.Audio) FRG.Audio.sfx("heart");
      FRG.World.refresh();
    }, { job: "event " + d.id, pic: P.pic, minutes: 10 });
  }
  // a payoff the morning after (Setting Day, the blizzard): sleeping ends the day; the payoff comes in update()
  function place(id) {
    const d = current();
    if (!d) return false;
    if (d.wrap.at === id && (finished(d) || late(d))) { payoff(d); return true; }
    return false;
  }

  /* ================================================================== goals */
  function objective() {
    const d = current();
    if (!d) return "";
    const e = ev(d.id);
    if (e.day < st().dayCount || !e.told) return "";
    if (finished(d) || late(d)) return d.wrap.goal;
    const t = d.tasks.find((x) => !(x.id in e.tasks));
    return t ? t.goal : d.wrap.goal;
  }
  // a new customer from an event: every few days the board gets one of their jobs
  function wantJob() {
    const s = st();
    for (const d of DEFS) {
      const e = ev(d.id);
      if (e && e.done && e.job && (s.dayCount - e.doneDay) > 0 && (s.dayCount - e.doneDay) % e.every === 0) {
        const t = FRG.JobData.get(e.job);
        if (t && (t.level || 0) <= (s.level || 0)) return e.job;
      }
    }
    return null;
  }

  /* ================================================================== the tester */
  function start(id, when) {
    const d = def(id), s = st();
    DEFS.forEach((x) => { const e = ev(x.id); if (e && !e.done) delete all()[x.id]; });
    all()[id] = { day: s.dayCount + (when === "tomorrow" ? 1 : 0), tasks: {} };
    if (when !== "tomorrow") s.timeMin = Math.max(Math.floor(s.timeMin / 1440) * 1440 + 8 * 60, Math.min(s.timeMin, Math.floor(s.timeMin / 1440) * 1440 + 9 * 60));
    Object.keys(FRG.Story.story().prog).filter((k) => k.startsWith("ev_" + id)).forEach((k) => delete FRG.Story.story().prog[k]);
    G().objectiveChanged(); FRG.World.refresh();
    return d;
  }
  function reset(id) { delete all()[id]; Object.keys(FRG.Story.story().prog).filter((k) => k.startsWith("ev_" + id)).forEach((k) => delete FRG.Story.story().prog[k]); G().objectiveChanged(); FRG.World.refresh(); }

  /* ================================================================== the maps: spots for the tasks, decor */
  const showing = (id) => { const e = st() && st().story ? ev(id) : null; return !!e && !e.done && e.day === st().dayCount && !!e.told; };
  const kept = (id) => { const e = st() && st().story ? ev(id) : null; return !!e && !!e.done; };
  const keptPrize = (n) => { const e = st() && st().story ? ev("fair") : null; return !!e && e.done && e.prize === n; };
  DEFS.forEach((d) => d.tasks.forEach((t) => {
    const M = FRG.Maps[t.map];
    M.spots.push({ id: "ev_" + t.id, x: t.at[0], y: t.at[1], r: 1.1, label: t.label, verb: t.verb,
      when: () => showing(d.id) && !(t.id in ev(d.id).tasks) && !late(d), use: () => runTask(d, t) });
  }));
  FRG.Maps.fundy.spots.push({ id: "evJudge", x: 7.0, y: 3.8, r: 1.2, label: "Judges' stand", verb: "hear the results",
    when: () => showing("fair") && (finished(def("fair")) || late(def("fair"))), use: () => place("evJudge") });
  // the ball field spot steps aside while the fair is on (the food tent is there)
  const bf = FRG.Maps.fundy.spots.find((s) => s.id === "ballField");
  if (bf) bf.when = () => !showing("fair");

  // decor that comes and goes: [map, when, items]. Clutter (trees, rocks) under an item is cleared while it shows
  const CLEAR = new Set(["pine", "mapleRed", "mapleOrange", "birch", "bush", "rock", "flowers"]);
  const DECOR = [
    ["fundy", () => showing("fair"), [["fairTent", 8.8, 3.4, 2, 2], ["fairTent", 8.8, 6.4, 2, 2], ["tractor", 4.6, 6.6, 2, 1], ["banner_fair", 3.2, 8.9, 3, 1, false], ["gensetStand", 6.4, 7.0, 2, 2]]],
    ["fundy", () => keptPrize(1), [["ribbon1", 10.3, 28.2, 1, 1, false]]],
    ["fundy", () => keptPrize(2), [["ribbon2", 10.3, 28.2, 1, 1, false]]],
    ["fundy", () => keptPrize(3), [["ribbon3", 10.3, 28.2, 1, 1, false]]],
    ["fundy", () => showing("lobster"), [["boat", 28, 41.2, 2, 3], ["boat", 28, 44.4, 2, 3], ["traps", 32, 38, 1, 1, false], ["traps", 33, 38, 1, 1, false], ["traps", 28, 38, 1, 1, false], ["banner_lobster", 26.6, 37.9, 3, 1, false]]],
    ["fundy", () => kept("lobster") && done(ev("lobster"), def("lobster")).length > 0, [["banner_wharf", 32.2, 37.9, 3, 1, false]]],
    ["farm", () => showing("hay"), [["baler", 28.2, 16.2, 2, 1], ["elevator", 10.0, 5.6, 1, 2]]],
    ["farm", () => kept("hay") && done(ev("hay"), def("hay")).length > 0, [["baleStack", 16.1, 4.2, 1, 1], ["baleStack", 16.1, 5.3, 1, 1]]],
    ["fundy", () => showing("blizzard"), [["plowTruck@y", 38.2, 13.9, 1, 3], ["gensetStand", 32.1, 14.4, 2, 2], ["snowblowerIn", 22.1, 26.1, 1, 1, false], ["snowblowerIn", 23.1, 26.1, 1, 1, false]]],
    ["fundy", () => kept("blizzard") && done(ev("blizzard"), def("blizzard")).length > 0, [["banner_thanks", 36.6, 21.95, 3, 1, false]]]
  ];
  const overlaps = (o, [, x, y, w, d]) => o.x < x + w && o.x + (o.w || 1) > x && o.y < y + d && o.y + (o.d || 1) > y;
  ["fundy", "farm"].forEach((mapId) => {
    const M = FRG.Maps[mapId], base = M.decor;
    M.decor = function () {
      let out = base.call(M);
      if (!st() || !st().story) return out;
      for (const [m, when, items] of DECOR) {
        if (m !== mapId || !when()) continue;
        out = out.filter((o) => !(CLEAR.has(o.sprite) && items.some((it) => overlaps(o, it))));
        items.forEach(([sprite, x, y, w, d, block]) => out.push({ sprite, x, y, w, d, block: block !== false }));
      }
      return out;
    };
  });

  return { DEFS, newDay, update, objective, place, status, soon, start, reset, snowedIn, wantJob, current, today, ev };
})();
