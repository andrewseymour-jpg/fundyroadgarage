window.FRG = window.FRG || {};

/**
 * FRG.Library: the tech library at the Fundy Shore Library. Short, picture-first entries on how machines work.
 *
 *   open()        the shelf: every entry, locked ones say which job opens them
 *   show(id)      one entry: a blueprint picture (or a hands-on explorer), a few short lines,
 *                 "look it up" research questions, and the student's own jobs on that system (from state.log)
 *   unlocked(e)   an entry opens when you've finished one of its jobs (or reached its level, or always)
 *
 * Adds drawings to FRG.Blueprint: carb, twoStroke, transmission, differential, hybrid, ev.
 * Draft content for the teacher to review.
 */
FRG.Library = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ------------------------------------------------ drawings for the library */
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT } = B.kit;
  const txt = (c, t, x, y, col) => { c.save(); c.fillStyle = col || INK; c.textAlign = "center"; c.fillText(t, x, y); c.restore(); };
  B.add("carb", (c) => {
    title(c, "Carburetor: mixes fuel and air");
    line(c, [[30, 90], [330, 90]]); line(c, [[30, 140], [130, 140], [160, 120], [200, 120], [230, 140], [330, 140]]);
    rect(c, 140, 160, 80, 40); line(c, [[180, 160], [180, 124]], HOT, 2);
    line(c, [[70, 92], [70, 138]], INK, 3); line(c, [[290, 100], [300, 132]], INK, 3);
    for (let x = 40; x < 120; x += 20) line(c, [[x, 115], [x + 12, 115], [x + 8, 111]], SOFT, 1.5);
    tag(c, "Air in", 20, 62, 50, 112);
    tag(c, "Choke", 40, 172, 70, 138);
    tag(c, "Venturi: air speeds up and pulls fuel in", 110, 60, 180, 120, HOT, 150);
    tag(c, "Float bowl of fuel", 232, 190, 220, 182);
    tag(c, "Throttle", 280, 165, 298, 130);
  });
  B.add("twoStroke", (c) => {
    title(c, "Two-stroke vs four-stroke");
    rect(c, 40, 55, 100, 85); rect(c, 50, 92, 80, 26); line(c, [[90, 118], [90, 152]], INK, 3); rect(c, 40, 140, 100, 24, SOFT);
    line(c, [[40, 80], [30, 80]], HOT, 3); line(c, [[140, 72], [150, 72]], HOT, 3);
    rect(c, 220, 55, 100, 85); rect(c, 230, 92, 80, 26); line(c, [[270, 118], [270, 160]], INK, 3);
    line(c, [[245, 55], [245, 44]], HOT, 3); line(c, [[295, 55], [295, 44]], HOT, 3);
    txt(c, "Ports in the wall, no valves", 90, 44, SOFT); txt(c, "Valves on top", 270, 37, SOFT);
    txt(c, "Oil in the gas", 90, 176, SOFT);
    txt(c, "Power every turn", 90, 192, INK); txt(c, "Power every 2nd turn", 270, 192, INK);
    txt(c, "TWO-STROKE", 90, 207, HOT); txt(c, "FOUR-STROKE", 270, 207, HOT);
  });
  B.add("transmission", (c) => {
    title(c, "Transmission: picking a gear");
    line(c, [[30, 90], [330, 90]], INK, 3); line(c, [[30, 165], [330, 165]], INK, 3);
    [[80, 20, 30], [160, 26, 22], [240, 32, 14]].forEach(([x, a, b]) => { circ(c, x, 90, a); circ(c, x, 165, b); });
    rect(c, 190, 80, 18, 20, HOT);
    tag(c, "From the engine", 16, 56, 30, 90);
    tag(c, "To the wheels", 270, 192, 320, 165);
    tag(c, "The shifter slides a collar to lock one gear pair", 110, 42, 199, 80, HOT, 150);
    txt(c, "Low gear: small drives big = more torque", 140, 207, SOFT);
  });
  B.add("differential", (c) => {
    title(c, "Differential: wheels at different speeds");
    circ(c, 180, 115, 40); line(c, [[180, 45], [180, 75]], INK, 4);
    line(c, [[30, 115], [140, 115]], INK, 4); line(c, [[220, 115], [330, 115]], INK, 4);
    rect(c, 20, 90, 14, 50); rect(c, 326, 90, 14, 50);
    circ(c, 165, 115, 8, HOT); circ(c, 195, 115, 8, HOT);
    tag(c, "Drive shaft from the gearbox", 195, 50, 180, 58);
    tag(c, "Spider gears let one side turn faster", 205, 178, 195, 123, HOT, 140);
    tag(c, "The outside wheel goes farther in a turn", 16, 180, 27, 140, INK, 130);
  });
  B.add("hybrid", (c) => {
    title(c, "Hybrid: an engine and a motor");
    rect(c, 30, 70, 80, 60); rect(c, 140, 75, 60, 50, HOT); rect(c, 230, 150, 100, 40); circ(c, 300, 90, 25);
    line(c, [[110, 100], [140, 100]], INK, 4); line(c, [[200, 100], [275, 95]], INK, 4); line(c, [[170, 125], [250, 150]], SOFT, 2);
    tag(c, "Gas engine", 30, 148, 70, 130);
    tag(c, "Electric motor", 140, 52, 170, 75, HOT);
    tag(c, "Battery pack", 248, 206, 280, 190);
    tag(c, "Wheels", 290, 50, 300, 65);
    txt(c, "Braking charges the battery", 110, 190, SOFT);
  });
  B.add("ev", (c) => {
    title(c, "Electric vehicle: no engine at all");
    rect(c, 40, 140, 280, 40); for (let x = 50; x < 320; x += 30) line(c, [[x, 142], [x, 178]], SOFT, 1);
    rect(c, 260, 70, 60, 50, HOT); rect(c, 40, 90, 20, 16);
    line(c, [[260, 95], [200, 95]], HOT, 2); rect(c, 160, 80, 40, 30);
    tag(c, "Battery pack under the floor", 40, 200, 120, 180);
    tag(c, "Electric motor", 250, 50, 290, 70, HOT);
    tag(c, "Inverter: DC from the battery to AC for the motor", 80, 55, 180, 80, INK, 150);
    tag(c, "Charging port", 70, 98, 60, 98);
    txt(c, "High voltage: orange cables. Trained techs only.", 180, 128, HOT);
  });

  /* ------------------------------------------------ the entries */
  const E = (id, name, pic, lines, research, jobs, more) => Object.assign({ id, name, pic, lines, research, jobs }, more || {});
  const ENTRIES = [
    E("gas", "The gas engine", "fourStroke", [
      "A gas engine burns fuel and air inside a cylinder.",
      "A spark lights the mix. The hot gas pushes the piston down.",
      "Four strokes: intake, compression, power, exhaust.",
      "The crankshaft turns the up-and-down push into turning."
    ], ["Find three machines at home or school with a gas engine.", "How many cylinders does a family car usually have?"],
    ["mowerNoStart", "mowerRough", "generatorStops", "valveClearance", "misfire", "serviceCheck"], { always: true, explore: "spark" }),
    E("twoStroke", "Two-stroke engines", "twoStroke", [
      "A two-stroke fires once every turn, not every second turn.",
      "No valves: the piston opens and closes ports in the wall.",
      "The oil is mixed into the gas, so they smoke a little.",
      "Light and strong for their size: saws, trimmers, some dirt bikes."
    ], ["Why are many two-strokes being replaced by four-strokes or batteries?", "What does 50:1 mean on a fuel can?"], ["chainsawSmoke"]),
    E("diesel", "The diesel engine", "bus", [
      "A diesel has no spark plugs.",
      "It squeezes air so hard the air gets hot, then sprays in fuel.",
      "The fuel lights by itself from the heat.",
      "Diesels are strong at low speed: trucks, tractors, buses, boats."
    ], ["Why do diesels need glow plugs in a Nova Scotia winter?", "Find out what a diesel fishing boat uses for fuel per day."], ["dieselCold"], { always: true, explore: "diesel" }),
    E("carb", "Carburetors", "carb", [
      "The carburetor mixes fuel with air.",
      "Air speeds up through a narrow spot and pulls fuel in.",
      "The choke cuts the air for cold starts.",
      "Old fuel turns to varnish and plugs the tiny holes."
    ], ["Newer cars use fuel injection instead. What does an injector do?", "Why should you drain the fuel before storing a mower?"], ["generatorStops", "mowerRough", "mowerNoStart"]),
    E("ignition", "Spark and ignition", "ignition", [
      "The coil turns 12 volts into thousands of volts.",
      "The spark jumps the plug gap and lights the fuel.",
      "A broken wire or a fouled plug means no spark: a misfire.",
      "The gap matters: check the spec and use a feeler gauge."
    ], ["What gap does your family's car or mower plug need?", "What does a scan tool code like P0303 tell you?"], ["misfire", "mowerNoStart"]),
    E("cooling", "Cooling systems", "cooling", [
      "Burning fuel makes far more heat than motion.",
      "Coolant carries heat from the engine to the radiator.",
      "The thermostat stays shut until the engine is warm.",
      "Outboards and many boats cool with sea water."
    ], ["Why is coolant poison to pets, and how do you clean up a spill?", "What does an air-cooled engine use instead of coolant?"], ["overheat", "outboardHot"]),
    E("oil", "Oil and friction", "dipRead", [
      "Oil makes a thin film between moving parts.",
      "Less friction means less heat and less wear.",
      "Oil gets dirty and thin with use, so it gets changed.",
      "The W in 5W-30 is for winter: lower stays thinner in the cold."
    ], ["How often does the owner's manual say to change the oil in a family car?", "Where can you take used oil near you?"], ["serviceCheck", "generatorStops", "dieselCold"], { picOpts: { level: 0.75, what: "Engine oil" } }),
    E("belts", "Belts, chains and pulleys", "beltDrive", [
      "Belts and chains carry turning from one shaft to another.",
      "A small pulley or sprocket turning a big one: slower, more torque.",
      "Belts must be tight enough to grip. Chains need a little slack.",
      "Worn belts crack and squeal. Worn sprockets look like hooks."
    ], ["Count the teeth on a bike's front and back sprockets. What is the ratio?", "What does a car's serpentine belt turn?"], ["mowerBelt", "atvChain", "batteryLight"], { explore: "gears" }),
    E("trans", "Transmissions", "transmission", [
      "An engine works best in a narrow range of speeds.",
      "Gears let the wheels go slow and strong, or fast.",
      "A clutch connects and disconnects the engine.",
      "Automatics shift by themselves, using fluid pressure."
    ], ["How many gears does a big truck have? Why so many?", "What is a CVT?"], ["tractorDrive", "atvChain", "mowerBelt"]),
    E("diff", "Differentials", "differential", [
      "In a turn, the outside wheel goes farther than the inside one.",
      "The differential lets the two wheels turn at different speeds.",
      "It also turns the drive 90 degrees, from the shaft to the axles.",
      "Some tractors and trucks can lock it for mud and snow."
    ], ["Why does a locked differential make turning hard on pavement?", "Find a picture of the inside of a differential."], ["tractorDrive", "atvChain"]),
    E("hydraulics", "Hydraulics and brakes", "brake", [
      "Liquids can't be squeezed, so they pass a push along.",
      "A small piston pushing a big piston makes a bigger force.",
      "Brakes, hoists, log splitters and loaders all use this.",
      "Air in the lines squishes. Bleed it out."
    ], ["Find a machine at a farm or job site that uses hydraulics.", "Why does brake fluid get changed every few years?"], ["brakePads", "spongyBrakes", "splitterWeak", "shopHoist"], { explore: "hydraulics" }),
    E("circuits", "Electric circuits", "lightCircuit", [
      "Voltage pushes. Current flows. Resistance slows it.",
      "Current needs a complete loop, back to the battery.",
      "A fuse melts if too much current flows.",
      "A relay lets a small current switch a big one."
    ], ["What's the difference between a fuse and a circuit breaker?", "What do the colours on car wires mean?"], ["deadBattery", "lightOut", "noCrank", "shopHoist"], { explore: "circuit" }),
    E("charging", "Starting and charging", "charging", [
      "The battery gives a big burst of current to the starter.",
      "Once running, the alternator charges the battery.",
      "Running voltage should be about 13.8 to 14.7 volts.",
      "The battery light means it isn't charging."
    ], ["How long does a car battery usually last in Nova Scotia?", "Why are batteries weaker on cold mornings?"], ["deadBattery", "noCrank", "batteryLight"]),
    E("hybrid", "Hybrids", "hybrid", [
      "A hybrid has a gas engine and an electric motor.",
      "The motor helps at low speed, where engines waste the most fuel.",
      "Braking runs the motor as a generator: it charges the battery.",
      "Hybrids still need oil changes, coolant and brakes."
    ], ["Why do hybrid brake pads often last longer?", "Find a hybrid for sale. How much fuel does it use per 100 km?"], [], { level: 2 }),
    E("ev", "Electric vehicles", "ev", [
      "An EV has a big battery and an electric motor. No engine.",
      "No oil changes, spark plugs or exhaust.",
      "Orange cables are high voltage: only trained techs touch them.",
      "EVs still need tires, brakes, suspension and coolant for the battery."
    ], ["Where is the nearest public EV charger to you?", "What training do techs need to work on EVs in Canada?"], [], { level: 3 })
  ];

  const done = () => { const s = st(), T = FRG.JobData.TEMPLATES; return (s.log || []).map((l) => Object.assign({ tpl: l.tpl || (T.find((t) => t.title === l.job) || {}).id }, l)); };
  function unlocked(e) {
    if (e.always) return true;
    if (e.level != null) return (st().level || 0) >= e.level;
    const mine = new Set(done().map((l) => l.tpl));
    return e.jobs.some((j) => mine.has(j));
  }
  const jobName = (id) => (FRG.JobData.get(id) || { title: id }).title;
  function hint(e) {
    if (e.level != null) return `Opens at ${G().LEVELS[e.level]}.`;
    return `Opens after a job like: ${jobName(e.jobs[0])}.`;
  }

  // the shelf: books face-out on wooden shelves, each cover with its title and a small copy of its drawing.
  // Locked books stand spine-out, greyed, with what opens them.
  const COVERS = ["#2f5d8c", "#8c2f2f", "#2f7d6d", "#7a4d3a", "#5a4a8c", "#c27a1e", "#3d4852", "#6b8e3a"];
  function open() {
    const n = ENTRIES.filter(unlocked).length;
    G().openModal("Tech library", `
      <div class="bk-tabs"><button class="chip on" id="bk-lib">Tech library</button><button class="chip" id="bk-book">Collection book</button></div>
      <p>Old repair manuals and how-it-works books. <b>${n} of ${ENTRIES.length}</b> books open. Jobs open more. Pick a book.</p>
      <div class="lib-shelf">${ENTRIES.map((e, i) => unlocked(e)
        ? `<button class="lib-book" data-e="${e.id}" style="--cover:${COVERS[i % COVERS.length]}"><canvas class="lib-thumb" data-pic="${e.id}" width="216" height="132"></canvas><b>${esc(e.name)}</b><i class="lib-band"></i></button>`
        : `<button class="lib-book spine" disabled title="${esc(hint(e))}"><b>${esc(e.name)}</b><span>${esc(hint(e))}</span></button>`).join("")}</div>
      <div class="dialog-actions"><button class="btn" id="lib-ok">Done</button></div>`, { wide: true });
    document.querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => show(b.dataset.e)));
    document.querySelectorAll("canvas[data-pic]").forEach((cv) => { const e = ENTRIES.find((x) => x.id === cv.dataset.pic); try { B.draw(cv, e.pic, e.picOpts || {}); } catch (err) { /* a drawing that needs options: leave the cover plain */ } });
    $("lib-ok").onclick = G().closeModal;
    if (FRG.Book) $("bk-book").onclick = () => FRG.Book.open(); else $("bk-book").remove();
  }

  function show(id) {
    const e = ENTRIES.find((x) => x.id === id); if (!e) return;
    const mine = done().filter((l) => e.jobs.includes(l.tpl)).slice(-6).reverse();
    const s = st(); s.flags = s.flags || {}; const seen = s.flags.libSeen || (s.flags.libSeen = []);
    if (!seen.includes(id)) seen.push(id);
    const xp = e.explore && FRG.Workshop && FRG.Workshop.EXPLORERS[e.explore];
    G().openModal(e.name, `
      <div class="wo"><div class="wo-main">
        <div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas>${xp ? `<div id="xp"></div>` : ""}</div>
        <div class="wo-side">
          <ul class="lib-lines">${e.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
          <h3 class="set-h">Look it up</h3>
          <ol class="lib-research">${e.research.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
          <h3 class="set-h">Your jobs on this</h3>
          ${mine.length ? `<ul class="test-log">${mine.map((l) => `<li><b>Day ${l.d}, ${esc(l.job)}</b> for ${esc(l.who)}${l.note ? `: ${esc(l.note)}` : ""}</li>`).join("")}</ul>` : `<p class="item-meta">None yet. ${e.jobs.length ? `Jobs like "${esc(jobName(e.jobs[0]))}" use this.` : "These come to Fundy Road later."}</p>`}
        </div>
      </div></div>
      <div class="dialog-actions"><button class="btn" id="lib-back">Back to the shelf</button></div>`, { wide: true });
    const cv = $("bp");
    if (xp) { $("xp").innerHTML = `<p class="item-meta">Try it on the drawing:</p><div id="xp-in"></div>`; FRG.Workshop.explore(cv, e.explore, $("xp-in")); }
    else B.draw(cv, e.pic, e.picOpts || {});
    $("lib-back").onclick = open;
  }

  return { ENTRIES, open, show, unlocked };
})();
