window.FRG = window.FRG || {};

/**
 * FRG.Book: the collection book, a tab beside the tech library (FRG.Library) at the Fundy Shore Library.
 * Three sections fill in the first time the player meets something:
 *   Machines  every `machine` in the job data (cars by their sprite), plus the fix-and-flip machines (FRG.Flip.KINDS)
 *   Parts     everything Bayside Parts sells (FRG.JobData.PARTS, story parts included)
 *   Faults    each job's causes (variants with the same cause are one fault), flip faults and trail breakdowns
 * Ids: "m:<machine or car sprite>", "p:<part>", "f:<template>:<cause>", "f:flip:<kind>:<n>", "f:trail:<id>".
 *
 *   saw(ids, quiet)      mark entries found (toast unless quiet); returns the names that were new
 *   jobDone(o)           a finished work order: its machine or car, its fault and its part
 *   flipFixed(kind, n), trailFixed(id)
 *   sync()               back-fill once per save from state.log, state.inv, state.flip and the trail count
 *   open(section), show(id), counts(), catalog()
 * Saved in state.book: { got: { id: game day }, paid: { section: 1 }, filled: true once back-filled }.
 * Completing a section pays REWARD once. Text and descriptions are drafts for the teacher to review.
 */
FRG.Book = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const B = FRG.Blueprint, D = FRG.JobData;
  const REWARD = 25;
  const SECTIONS = [["m", "Machines"], ["p", "Parts"], ["f", "Faults"]];

  /* ------------------------------------------------------------------ content */
  // machines and cars: name, the iso sprite for the card, a blueprint drawing (if one fits), a line about it, where it comes from
  const MACHINES = {
    mower: ["Lawn mower", "mowerStand", "mower", "A small gas engine spins a blade. Push mowers and riding mowers both come in.", "Comes in on your very first job."],
    carBlue: ["Blue car", "carBlue", null, "A small family car. Most car jobs come in on one like this.", "Comes in on a car job."],
    carRed: ["Red car", "carRed", null, "A family car. Brakes, battery and lights all get worn here.", "Comes in on a car job."],
    carWhite: ["White car", "carWhite", null, "A family car. Some of the town's electric cars are white too.", "Comes in on a car job."],
    carTeal: ["Teal car", "carTeal", null, "A family car. It comes in for brakes, lights and more.", "Comes in on a car job."],
    hatchSilver: ["Silver hatchback", "hatchSilver", null, "A small car with a big back door instead of a trunk.", "Comes in on a car job."],
    hatchOrange: ["Orange hatchback", "hatchOrange", null, "Short and light. Easy on gas, easy to park.", "Comes in on a car job."],
    vanMaroon: ["Maroon minivan", "vanMaroon", null, "Seats for seven. A school-run van works hard every day.", "Comes in on a car job."],
    wagonGreen: ["Green station wagon", "wagonGreen", null, "A car with the roof carried to the back, for dogs and groceries.", "Comes in on a car job."],
    carNavy: ["Navy car", "carNavy", null, "A family car with a lot of kilometres on it.", "Comes in on a car job."],
    truckGrey: ["Grey diesel pickup", "truckGrey", "turbo", "A work truck with a turbo diesel. It needs lots of clean air.", "Comes in on a job at Apprentice Level 4."],
    excavator: ["Mini excavator", "excavator", "excavator", "Digs with hydraulics: a pump pushes oil into cylinders that move the boom.", "Comes in on a farm or salvage yard job at Apprentice Level 4."],
    truckYellow: ["Diesel pickup", "truckYellow", "glow", "A diesel truck. Diesels light their fuel with heat, not a spark.", "Comes in on a cold-morning job at Apprentice Level 3."],
    generator: ["Generator", "gensetStand", "genset", "A small engine turns a generator. It makes power when the lines are down.", "Comes in on a job at Apprentice Level 1."],
    chainsaw: ["Chainsaw", "sawStand", "chainsaw", "A two-stroke engine. Its oil is mixed into the gas.", "Comes in on a job at Apprentice Level 1. Wade sells broken ones too."],
    outboard: ["Outboard motor", "outboardStand", "outboard", "A boat motor that clamps on the back. Sea water cools it.", "A lobster fisher brings one in at Apprentice Level 2. Wade sells them too."],
    atv: ["ATV", "atv", "chainDrive", "Four wheels and a chain to the back axle. Farms and trails use them.", "Comes in on a farm or trail job at Apprentice Level 1."],
    tractor: ["Farm tractor", "tractor", "clutchPto", "Slow and strong. The PTO shaft runs farm tools off the engine.", "Comes in on a farm job at Apprentice Level 3."],
    splitter: ["Log splitter", "splitter", "splitter", "A hydraulic ram pushes a log into a wedge.", "Comes in at Apprentice Level 3, when people cut firewood."],
    shop: ["Shop hoist", "liftPost", "lift", "Lifts a car so you can work under it. It runs on hydraulic oil.", "Your own garage's lift breaks at Apprentice Level 1."],
    plow: ["Town plow truck", "plowTruck", "plowLift", "A big truck with a hydraulic blade for clearing snow.", "The town brings it in at Apprentice Level 3."],
    bus: ["School bus", "bus", "bus", "A big diesel bus. Its heater uses hot coolant from the engine.", "The town brings it in at Apprentice Level 3."],
    fire: ["Fire truck", "fireTruck", "charging", "It must start every time. Its batteries and alternator matter a lot.", "You work on it at the fire hall, from Apprentice Level 3."],
    resurfacer: ["Ice resurfacer", "resurfacer", "resurfacer", "Shaves the ice, then floods it with warm water. Battery powered, so no exhaust indoors.", "The arena calls you in at Apprentice Level 2."],
    snowblower: ["Snowblower", "snowblowerIn", "snowblower", "An auger throws snow out a chute. A belt carries the engine's power.", null],
    bike: ["Kid's bike", "bikeIn", "bikeGears", "Pedals turn a chain. Gears trade speed for an easier push.", null]
  };
  // parts: a drawing (if one fits) and a line about it
  const PARTS = {
    solarKit: ["solarRadio", "A panel charges a battery all day. The battery runs a radio day and night."],
    pumpHose: ["minePump", "A wide hose with a strainer on the end, so the pump only sucks up water."],
    hullKit: ["boatHull", "New planks, copper nails that won't rust in salt water, and caulking for the seams."],
    outboardKit: ["outboard", "A new water pump impeller, a spark plug and fuel line for an old outboard."],
    sparkPlug: ["plugGood", "Makes the spark that lights the fuel in a small engine."],
    wheelBearing: ["wheelBearing", "Steel balls in grease let the wheel spin with little friction."],
    acSeal: ["acSystem", "New O-rings stop the leak, then the system is filled by weight."],
    acRelay: ["startCircuit", "A small switch inside lets the dash switch control the big compressor clutch."],
    cylSeals: ["excavator", "Rubber seals on the piston keep the oil on one side, so the boom holds."],
    atfService: ["autoTrans", "The fluid cools, oils and works the clutches. The filter keeps it clean."],
    boostHose: ["turbo", "Carries the squeezed air from the turbo to the engine."],
    truckAirFilter: ["filterRead", "A big diesel breathes a lot of air. The filter keeps the dust out."],
    doorHarness: ["windowCircuit", "New wire and seals for where the wires bend in the door hinge."],
    windowMotor: ["windowCircuit", "Turns the regulator that lifts the window glass."],
    brakePads: ["padsWorn", "Pads squeeze the rotor to stop the wheel. They wear thin."],
    terminalKit: ["terminalClean", "A wire brush and spray to clean crust off battery posts."],
    chainLube: ["chainDrive", "Oil for a chain. A dry chain wears fast and can jump off."],
    pistonRings: ["fourStroke", "Rings seal the gap between the piston and the cylinder."],
    airFilter: ["carb", "Keeps dust out of the engine. A clogged one makes it run rich."],
    mainJet: ["carb", "The jet lets fuel into the carburetor. Its tiny hole can plug up."],
    starterRope: ["recoil", "The rope you pull to start a small engine."],
    recoilSpring: ["recoil", "Winds the pull rope back in after you pull it."],
    impeller: ["outboard", "A rubber pump wheel that pushes cooling water through an outboard."],
    mowerBelt: ["beltDrive", "Carries power from the engine to a riding mower's wheels."],
    atvSprocket: ["chainDrive", "The toothed wheel the chain drives. Worn teeth look like hooks."],
    clutchCable: ["clutchPto", "Connects the clutch pedal to the clutch."],
    shearPin: ["clutchPto", "A soft pin that breaks on purpose to save the gearbox."],
    caliperSeal: ["brake", "New seals for a brake caliper that leaks fluid."],
    hydraulicOil: ["splitter", "The oil that carries the push in hoists, splitters and plows."],
    hydraulicHose: ["plowLift", "A strong hose that holds hydraulic oil under high pressure."],
    bulb: ["lightCircuit", "Makes the light. The thin wire inside can burn out."],
    fuse: ["lightCircuit", "Melts and opens the circuit if too much current flows."],
    relay: ["startCircuit", "Lets a small current switch a big one, like for the starter."],
    groundStrap: ["startCircuit", "The wire that gives current a path back to the battery."],
    alternator: ["charging", "Charges the battery while the engine runs."],
    serpBelt: ["beltDrive", "One long belt that turns the alternator, pumps and more."],
    coolant: ["cooling", "Carries heat from the engine to the radiator. Poison to pets."],
    thermostat: ["cooling", "A valve that stays shut until the engine is warm."],
    plugWire: ["ignition", "Carries high voltage from the coil to the spark plug."],
    carPlug: ["gap", "A car's spark plug. Its gap must match the spec."],
    timingBelt: ["timingBelt", "Keeps the valves and pistons moving in step."],
    engineOil: ["dipRead", "Oil and a new filter for an oil change."],
    glowPlug: ["glow", "Heats a diesel's cylinder so it starts in the cold."],
    winterOil: ["oilCold", "0W oil stays thin in the cold so a diesel can turn over."],
    mixOil: ["twoStroke", "Mixed into the gas for a two-stroke engine: 50 parts gas to 1 part oil."],
    breaker: ["lightCircuit", "Like a fuse, but you can reset it after it trips."],
    truckBattery: ["battery", "A big 12 volt battery for a truck."],
    brakeShoes: ["brake", "Curved shoes press out on a drum to stop the wheel."],
    fuelFilter: ["fuelRead", "Catches dirt and rust before they reach the engine."],
    radHose: ["cooling", "Rubber hoses carry coolant to and from the radiator."],
    pointsKit: ["ignition", "Old engines use points to time the spark. They wear out."],
    headKit: ["fourStroke", "Seals the head to the engine block. Comes with a new exhaust valve."],
    ev12v: ["ev", "An electric car still has a small 12 volt battery to wake it up."]
  };
  const PART_HINT = { chainLube: "Sold at Bayside Parts. Your old bike frame needs it.", pistonRings: "Sold at Bayside Parts. The dirt bike rebuild needs them.", solarKit: "Sold at Bayside Parts. The fire lookout's radio needs it.", pumpHose: "Sold at Bayside Parts. The flooded old mine needs it.", hullKit: "Sold at Bayside Parts. Walt's old boat needs it.", outboardKit: "Sold at Bayside Parts. Walt's old boat needs it." };
  const TRAIL = { bowl: "Dirt bike: fuel valve off", plug: "Dirt bike: soaked spark plug", chain: "Dirt bike: chain off" };
  const TRAIL_PIC = { bowl: "carb", plug: "plugFouled", chain: "chainDrive" };

  /* ------------------------------------------------------------------ the catalogue */
  let CAT = null;
  const lvName = (lv) => (lv ? G().LEVELS[lv] : "");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function catalog() {
    if (CAT) return CAT;
    const T = D.TEMPLATES, list = [], ids = new Set();
    const put = (e) => { if (!ids.has(e.id)) { ids.add(e.id); list.push(e); } return list.find((x) => x.id === e.id); };
    const flipK = (FRG.Flip && FRG.Flip.KINDS) || {}, flipF = (FRG.Flip && FRG.Flip.FAULTS) || {};
    const best = (k) => { const w = flipK[k].want; return Object.keys(w).sort((a, b) => w[b] - w[a])[0].toLowerCase(); };
    const flipHint = (k) => `Wade sells broken ones at the salvage yard. They sell best in ${best(k) === "autumn" ? "the fall" : best(k)}.`;
    const machine = (key, t) => {
      const M = MACHINES[key] || [cap(key), null, null, "", null];
      const jobHint = M[4] || (t ? `Comes in on a job like "${t.title}".` : "");
      return put({ id: "m:" + key, sec: "m", name: M[0], sprite: M[1], pic: M[2], text: M[3], hint: jobHint || (flipK[key] ? flipHint(key) : "") });
    };
    // machines: job data first (cars by their sprite), then flip machines that no job brings in
    T.forEach((t) => {
      if (t.machine === "car" && t.sprites) t.sprites.forEach((sp) => machine(sp, t));
      else machine(t.machine, t);
    });
    Object.keys(flipK).forEach((k) => machine(k, null));
    // parts: the whole Bayside catalogue
    Object.keys(D.PARTS).forEach((id) => {
      const P = PARTS[id] || [null, ""];
      const t = T.find((x) => x.variants.some((v) => v.part === id));
      const hint = PART_HINT[id] || (t ? `Sold at Bayside Parts. A job like "${t.title}" needs it.` : "Sold at Bayside Parts. One of Walt's old vehicles needs it.");
      put({ id: "p:" + id, sec: "p", name: D.PARTS[id].name, pic: P[0], text: P[1], hint });
    });
    // faults: one per cause in each job
    T.forEach((t) => {
      const lv = t.level || 0;
      t.variants.forEach((v) => {
        const id = `f:${t.id}:${v.cause}`; if (ids.has(id)) return;
        const opt = t.diagnose.options.find((o) => o.id === v.cause);
        const read = t.tests.find((x) => x.read && x.finds && x.finds.includes(v.cause));
        let pic = t.picture, opts = {};
        if (read) { pic = read.read.pic; try { opts = read.read.opts ? read.read.opts(v) : {}; } catch (e) { opts = {}; } }
        else if (v.question && v.question.pic) pic = v.question.pic;
        const w = v.writeup;
        put({ id, sec: "f", name: opt ? opt.label : cap(v.cause), job: t.title, pic, opts,
          fix: w ? `The ${w.part} ${/[^su]s$/.test(w.part) ? "were" : "was"} ${w.cond}. I ${w.action}.` : "", text: (v.question && v.question.why) || "",
          hint: `Turns up on "${t.title}" jobs${lv ? ` at ${lvName(lv)}` : ""}.` });
      });
    });
    Object.keys(flipF).forEach((k) => flipF[k].forEach((fl, n) => {
      const q = fl.steps.find((x) => x.q) || {}, o = fl.steps.find((x) => x.order) || {};
      put({ id: `f:flip:${k}:${n}`, sec: "f", name: `${flipK[k].name}: ${fl.tag.replace(/\.$/, "")}`, job: "Fix and flip", pic: q.pic || flipK[k].pic, opts: q.opts || {},
        fix: o.steps ? o.steps.join(", then ").toLowerCase().replace(/^./, (c) => c.toUpperCase()) + "." : "", text: q.why || "",
        hint: `A fixer-upper ${flipK[k].name.toLowerCase()} from Wade's salvage yard.` });
    }));
    const TF = (FRG.Trail && FRG.Trail.FAULTS) || {};
    Object.keys(TF).forEach((k) => {
      const right = TF[k].fixes.find((x) => x[1]) || [];
      put({ id: "f:trail:" + k, sec: "f", name: TRAIL[k] || cap(k), job: "Back-country breakdown", pic: TRAIL_PIC[k], opts: {},
        fix: right[0] ? right[0] + "." : "", text: right[2] || "", hint: "Your dirt bike breaks down in the back country." });
    });
    list.forEach((e) => { if (e.pic && !B.has(e.pic)) e.pic = null; });
    return (CAT = list);
  }

  /* ------------------------------------------------------------------ the save */
  function book() {
    const s = st();
    if (!s.book || typeof s.book !== "object") s.book = {};
    const b = s.book; if (!b.got) b.got = {}; if (!b.paid) b.paid = {};
    return b;
  }
  const has = (id) => !!book().got[id];
  function counts() {
    const out = {};
    SECTIONS.forEach(([k]) => { const all = catalog().filter((e) => e.sec === k); out[k] = { got: all.filter((e) => has(e.id)).length, of: all.length }; });
    return out;
  }
  function rewards(quiet) {
    const b = book(), c = counts();
    SECTIONS.forEach(([k, name]) => {
      if (b.paid[k] || !c[k].of || c[k].got < c[k].of) return;
      b.paid[k] = 1; st().cash += REWARD;
      if (FRG.Audio && !quiet) FRG.Audio.sfx("heart");
      G().toast(`Collection book: every ${name.toLowerCase().replace(/s$/, "")} found! Mr. Ainsley gives you $${REWARD}.`, "good");
    });
  }
  // mark entries found; returns the names that are new
  function saw(ids, quiet) {
    const b = book(), day = st().dayCount || 1, names = [];
    [].concat(ids).forEach((id) => {
      if (!id || b.got[id]) return;
      const e = catalog().find((x) => x.id === id); if (!e) return;
      b.got[id] = day; names.push(e.name);
    });
    if (names.length && !quiet) G().toast(`New in your collection book: ${names.join(", ")}.`, "good");
    if (names.length) rewards(quiet);
    return names;
  }

  // a small seeded random, the same one FRG.Jobs uses to pick a car's colour
  const rnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  function jobIds(t, cause, sprite, part) {
    const out = [];
    if (t.machine === "car" && t.sprites) out.push("m:" + (t.sprites.includes(sprite) ? sprite : t.sprites[0]));
    else out.push("m:" + t.machine);
    if (cause) out.push(`f:${t.id}:${cause}`);
    if (part) out.push("p:" + part);
    return out;
  }
  function jobDone(o) { return saw(jobIds(o.t, o.v.cause, o.sprite, o.v.part), true); }
  const flipFixed = (kind, n) => saw(["m:" + kind, `f:flip:${kind}:${n}`]);
  const trailFixed = (id) => saw("f:trail:" + id);

  // back-fill from what an older save already holds (once per save)
  function backfill() {
    const s = st(), T = D.TEMPLATES, ids = [];
    (s.log || []).forEach((l) => {
      const t = (l.tpl && D.get(l.tpl)) || T.find((x) => x.title === l.job); if (!t) return;
      let v = l.v && t.variants.find((x) => x.id === l.v);
      if (!v) v = t.variants.find((x) => x.writeup && l.note && (l.note.includes(`The ${x.writeup.part} was ${x.writeup.cond}`) || l.note.includes(`The ${x.writeup.part} were ${x.writeup.cond}`)));
      if (!v && new Set(t.variants.map((x) => x.cause)).size === 1) v = t.variants[0];
      // old entries don't say which car: work it out the way the board picked it
      let sp = l.sp;
      if (!sp && t.sprites && l.wo) { const seq = Number(String(l.wo).replace(/\D/g, "")) - 100; sp = t.sprites[Math.floor(rnd(seq + (l.d || 1) * 31 + 5) * t.sprites.length) % t.sprites.length]; }
      ids.push(...jobIds(t, v && v.cause, sp, v && v.part));
    });
    Object.keys(s.inv || {}).forEach((k) => { if (D.PARTS[k]) ids.push("p:" + k); });
    const f = s.flags || {};
    if (f.bikeBuilt) ids.push("p:chainLube");
    if ((s.log || []).some((l) => l.job === "Dirt bike engine rebuild")) ids.push("p:pistonRings");
    const p = s.flip && s.flip.p;
    if (p && (p.stage === "fixed" || p.stage === "listed")) ids.push("m:" + p.kind, `f:flip:${p.kind}:${p.fault}`);
    const order = ["bowl", "chain", "plug"];
    for (let i = 0; i < Math.min(f.trailFaults || 0, order.length); i++) ids.push("f:trail:" + order[i]);
    return ids;
  }
  function sync() {
    const b = book();
    if (b.filled) return [];
    b.filled = true;
    return saw(backfill(), true);
  }

  /* ------------------------------------------------------------------ drawing the cards */
  function drawSprite(cv, name, dark) {
    const A = FRG.Art; let sp = null;
    try { sp = A && A.get(name); } catch (e) { sp = null; }
    if (!sp || !sp.cv) return false;
    const c = cv.getContext("2d"), k = Math.min(cv.width / sp.cv.width, cv.height / sp.cv.height) * 0.92;
    const w = sp.cv.width * k, h = sp.cv.height * k, x = (cv.width - w) / 2, y = (cv.height - h) / 2;
    c.clearRect(0, 0, cv.width, cv.height);
    c.drawImage(sp.cv, x, y, w, h);
    if (dark) { c.globalCompositeOperation = "source-in"; c.fillStyle = "#b9b2a3"; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = "source-over"; }
    return true;
  }
  function drawPic(cv, e) {
    if (e.pic) { try { B.draw(cv, e.pic, e.opts || {}); return true; } catch (err) { /* a drawing that needs options: leave it plain */ } }
    return false;
  }

  /* ------------------------------------------------------------------ the view */
  const tabs = (on) => `<div class="bk-tabs"><button class="chip ${on === "lib" ? "on" : ""}" id="bk-lib">Tech library</button><button class="chip ${on === "book" ? "on" : ""}" id="bk-book">Collection book</button></div>`;
  function bindTabs() {
    if ($("bk-lib")) $("bk-lib").onclick = () => FRG.Library.open();
    if ($("bk-book")) $("bk-book").onclick = () => open();
  }
  let sec = "m";
  function open(which) {
    sync();
    if (which) sec = which;
    const c = counts(), all = catalog().filter((e) => e.sec === sec), name = SECTIONS.find(([k]) => k === sec)[1];
    const card = (e) => {
      if (has(e.id)) return `<button class="bk-card" data-bk="${esc(e.id)}"><canvas class="bk-thumb" data-th="${esc(e.id)}" width="216" height="132"></canvas><b>${esc(e.name)}</b></button>`;
      const shape = e.sec === "m" && e.sprite ? `<canvas class="bk-thumb" data-sil="${esc(e.id)}" width="216" height="132"></canvas>` : `<div class="bk-blank">?</div>`;
      return `<div class="bk-card blank">${shape}<b>Not found yet</b><span>${esc(e.hint)}</span></div>`;
    };
    G().openModal("Tech library", `${tabs("book")}
      <p>Everything you find goes in your book. Fill a whole page and Mr. Ainsley gives you $${REWARD}.</p>
      <div class="bk-secs">${SECTIONS.map(([k, n]) => `<button class="chip ${k === sec ? "on" : ""}" data-sec="${k}">${n}: ${c[k].got} of ${c[k].of}</button>`).join("")}</div>
      <p class="bk-count"><b>${name}: ${c[sec].got} of ${c[sec].of}</b>${book().paid[sec] ? ` <span class="tag">Page done</span>` : ""}</p>
      <div class="bk-grid">${all.map(card).join("")}</div>
      <div class="dialog-actions"><button class="btn" id="bk-ok">Done</button></div>`, { wide: true });
    bindTabs();
    document.querySelectorAll("[data-sec]").forEach((b) => (b.onclick = () => open(b.dataset.sec)));
    document.querySelectorAll("[data-bk]").forEach((b) => (b.onclick = () => show(b.dataset.bk)));
    const byId = (id) => catalog().find((x) => x.id === id);
    document.querySelectorAll("canvas[data-th]").forEach((cv) => { const e = byId(cv.dataset.th); if (!(e.sec === "m" && e.sprite && drawSprite(cv, e.sprite))) if (!drawPic(cv, e)) cv.classList.add("plain"); });
    document.querySelectorAll("canvas[data-sil]").forEach((cv) => drawSprite(cv, byId(cv.dataset.sil).sprite, true));
    $("bk-ok").onclick = G().closeModal;
  }
  function show(id) {
    const e = catalog().find((x) => x.id === id); if (!e || !has(id)) return;
    const big = !!e.pic;
    G().openModal(e.name, `${tabs("book")}
      <div class="wo"><div class="wo-main">
        <div class="wo-pic"><canvas id="bk-pic" width="720" height="440"></canvas></div>
        <div class="wo-side">
          ${e.job ? `<p class="item-meta">${esc(e.job)}</p>` : ""}
          <ul class="lib-lines">${e.text ? `<li>${esc(e.text)}</li>` : ""}${e.fix ? `<li><b>Fix:</b> ${esc(e.fix)}</li>` : ""}</ul>
          <p class="item-meta">Found on day ${book().got[id]}.</p>
        </div>
      </div></div>
      <div class="dialog-actions"><button class="btn" id="bk-back">Back to the book</button></div>`, { wide: true });
    bindTabs();
    const cv = $("bk-pic");
    if (!(big && drawPic(cv, e)) && !(e.sprite && drawSprite(cv, e.sprite))) cv.classList.add("plain");
    $("bk-back").onclick = () => open();
  }

  // tester: find everything, or start an empty book
  function fill() { saw(catalog().map((e) => e.id), true); book().filled = true; }
  function clear() { st().book = { got: {}, paid: {}, filled: true }; }
  function refill() { st().book = { got: {}, paid: book().paid }; return sync(); }

  return { saw, jobDone, flipFixed, trailFixed, sync, open, show, counts, catalog, has, fill, clear, refill, REWARD, MACHINES, PARTS };
})();
