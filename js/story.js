window.FRG = window.FRG || {};

/**
 * FRG.Story: the story of the garage (Phase 6).
 *
 *   The pickup: your great-uncle Walt's old half-ton sits in bay 2. You bring it back one system at a time, as you
 *     get better: battery, brakes, fuel, cooling, ignition, and last the engine ("all of it, no help"). Each system
 *     is a short hands-on task (look closely, buy the part, do the steps in a safe order, answer a question).
 *   The tapes: Walt left a shoebox of cassette tapes in the glovebox. Fixing a system turns up the next one: him
 *     talking while he worked, about the garage, the gas lineups, the first diesel tractors, the last train, the
 *     highway, and you. The player reads them (and can have them read aloud). Each tape has one question.
 *   The shop truck: once the pickup runs, it drives you to the farm or the city for the price of the gas.
 *   The town arc: Chief Tobin warns you about the quick-lube chain at the highway (Level 2). Fleet jobs (the plow,
 *     the school bus, the fire truck) count toward the council's vote. The storm (FRG.Storm) settles it.
 *
 *   run(title, id, steps, onDone)   a task in the work area: steps are { read | q | order | part | text }; progress
 *                                    is kept in state.story.prog[id] so the player can stop and come back
 *   pickup()                         the pickup in bay 2 (garage spot "pickup")
 *   objective(), urgent()            HUD goals (urgent ones come before the job in bay 1)
 *   onEnter(mapId), newDay(hours), jobDone(order)   called by the game and the jobs
 *   neededPart()                     a part the story is waiting on (Bayside Parts highlights it)
 *   tapes(), playTape(i)             the shoebox
 *   The town events (FRG.Events): the fall fair, Setting Day, haying and the blizzard warning (one for each level).
 * Saved in state.story: { pickup: { uncovered, done: [] }, tapes: [], prog: {}, arc: {}, fleet, ev, storm, events }.
 * Draft content (names, dates, lines) for the teacher to review.
 */
FRG.Story = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const MENTOR = "Mr. Ainsley", UNCLE = "Walt";
  const PARTS = {
    truckBattery: { name: "Truck battery (12 V)", cost: 95 },
    brakeShoes: { name: "Rear drum brake shoes (set)", cost: 42 },
    fuelFilter: { name: "Inline fuel filter", cost: 8 },
    radHose: { name: "Radiator hoses (pair) and clamps", cost: 36 },
    pointsKit: { name: "Points, condenser, cap and rotor", cost: 34 },
    headKit: { name: "Head gasket set and exhaust valve", cost: 110 },
    ev12v: { name: "12 V battery (small, for an electric car)", cost: 85 }
  };
  Object.assign(FRG.JobData.PARTS, PARTS);

  function story() {
    const s = st();
    if (!s.story) s.story = {};
    const S = s.story;
    if (!S.pickup) S.pickup = { uncovered: false, done: [] };
    if (!S.tapes) S.tapes = [];
    if (!S.prog) S.prog = {};
    if (!S.arc) S.arc = {};
    if (S.fleet == null) S.fleet = 0;
    if (!S.events || typeof S.events !== "object") S.events = {};
    return S;
  }
  const jobsDone = () => (FRG.Jobs.state().done || 0);
  const level = () => st().level || 0;

  /* ======================================================================= the work area and the step runner */
  const workArea = (lead) => `${lead ? `<p class="item-meta">${lead}</p>` : ""}<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side"><div id="mini"></div></div></div></div>`;
  /* steps:
   *   { read: pic, opts, q, options, answer, why, outcome }   look at a picture and decide (answer is an index)
   *   { q, options, answer, why, outcome, pic?, opts? }      a question
   *   { order: title, steps, outcome, tip? }                 put the steps in a safe order
   *   { part: id }                                          wait until the part is on the shelf, then use it
   *   { text: html, pic?, opts?, btn? }                      a page to read
   *   { game: fn(el, cv, done(score)) , outcome }            a custom mini game
   *   any step can have after() (runs once it's passed)
   * Help: tips show below Level 2 unless the task says noHelp. */
  function run(title, id, steps, onDone, opts) {
    opts = opts || {};
    const S = story();
    const help = !opts.noHelp && level() < 2;
    const rec = (o, sc, w, step) => { if (o) FRG.Grades.record(o, sc, w == null ? 1 : w, { job: opts.job || title, step }); if (opts.score) opts.score(sc); };
    G().openModal(title, workArea(opts.lead), { wide: true });
    const cv = $("bp"), el = $("mini");
    const next = () => { S.prog[id] = (S.prog[id] || 0) + 1; G().addMinutes(opts.minutes || 10); show(); };
    const pass = (step) => { if (step.after) step.after(); next(); };
    const head = (i) => `<p class="item-meta">Step ${i + 1} of ${steps.length}</p>`;
    function show() {
      const i = S.prog[id] || 0;
      if (i >= steps.length) { delete S.prog[id]; G().closeModal(); if (onDone) onDone(); G().objectiveChanged(); G().save(true); return; }
      const step = steps[i];
      if (step.pic) FRG.Blueprint.draw(cv, step.pic, step.opts || {});
      if (step.text != null) {
        if (!step.pic) FRG.Blueprint.draw(cv, opts.pic || "mower", {});
        el.innerHTML = `${head(i)}${step.text}<div class="dialog-actions"><button class="btn btn-primary" id="s-next">${esc(step.btn || "Next")}</button></div>`;
        $("s-next").onclick = () => pass(step);
        return;
      }
      if (step.part) {
        const inv = st().inv || (st().inv = {}), P = FRG.JobData.PARTS[step.part];
        if (!step.pic) FRG.Blueprint.draw(cv, opts.pic || "mower", {});
        if (!inv[step.part]) {
          el.innerHTML = `${head(i)}<p>You need a part: <b>${esc(P.name)}</b>.</p><p>Bayside Parts on Main Street has it. Your progress is saved.</p>
            <div class="dialog-actions"><button class="btn btn-primary" id="s-close">OK</button></div>`;
          $("s-close").onclick = () => { G().closeModal(); G().objectiveChanged(); };
          return;
        }
        el.innerHTML = `${head(i)}<p>You take the <b>${esc(P.name)}</b> off the shelf.</p><div class="dialog-actions"><button class="btn btn-primary" id="s-next">Next</button></div>`;
        $("s-next").onclick = () => { inv[step.part] -= 1; if (!inv[step.part]) delete inv[step.part]; pass(step); };
        return;
      }
      if (step.order) {
        if (!step.pic) FRG.Blueprint.draw(cv, opts.pic || "mower", {});
        el.innerHTML = `${head(i)}<p><b>${esc(step.order)}</b></p>${help && step.tip ? `<p class="item-meta">${esc(MENTOR)}: "${esc(step.tip)}"</p>` : ""}<div id="s-game"></div>`;
        FRG.Jobs.orderGame($("s-game"), step.steps, (score) => { rec(step.outcome, score, 1, "order"); if (FRG.Audio) FRG.Audio.sfx("good"); pass(step); }, (S.prog[id] || 0) + 7 + st().dayCount);
        return;
      }
      if (step.game) {
        el.innerHTML = `${head(i)}<div id="s-game"></div>`;
        step.game($("s-game"), cv, (score) => { rec(step.outcome, score, 1, "game"); pass(step); });
        return;
      }
      // a read or a question: both use the jobs' question game (wrong answers show why)
      const Q = { q: step.q, options: step.options, answer: step.answer || 0, why: step.why || "", pic: step.read || step.pic, picOpts: step.opts };
      el.innerHTML = `${head(i)}<div id="s-game"></div>`;
      if (step.read) FRG.Blueprint.draw(cv, step.read, step.opts || {});
      FRG.Jobs.questionGame($("s-game"), Q, (right) => { rec(step.outcome, right ? 1 : 0.2, step.read ? 1 : 0.5, step.read ? "read" : "question"); pass(step); }, false, st().dayCount + i);
    }
    show();
  }

  /* ======================================================================= the tapes */
  // { title, lines, q } ; the q is asked the first time you hear it
  const TAPES = [
    { title: "Side A: Is this thing on?", lines: [
      "Is this thing on? Okay. The red light's on.",
      `My name's ${UNCLE}. I opened this garage in 1962.`,
      "Back then we pumped gas, fixed tractors and patched tires. Whatever came up the road.",
      "I talk while I work. These tapes keep me company.",
      "If somebody's listening someday, maybe it's family. Maybe it's you.",
      "This old truck? I bought her new. She's carried every tool in this shop.",
      "Fix her one piece at a time. She'll teach you, same as she taught me."],
      q: { q: `${UNCLE} fixed tractors too. Which trade fixes farm machines?`, options: ["Agricultural equipment technician", "Electrician", "Baker"], why: "Agricultural equipment technicians fix tractors, combines and milking equipment. It's a Red Seal trade, and farms need them.", outcome: "7.1" } },
    { title: "The gas lineups", lines: [
      "1973. Countries far away cut back the oil they sold. The price of gas shot up.",
      "People lined up at my pumps before sunrise. Some days we ran dry by noon.",
      "Folks traded big cars for small ones. I spent that winter tuning engines to sip less.",
      "A clean air filter, the right tire pressure, a good tune-up. It all saves gas.",
      "Then in 1979, it happened all over again.",
      "The lesson? Don't waste fuel. You never know when it'll get dear."],
      q: { q: "Which of these saves fuel?", options: ["Keeping the tires at the right pressure", "Idling the engine for an hour to warm it up", "Driving with a clogged air filter"], why: "Soft tires roll harder, so the engine works more. Idling burns fuel and goes nowhere.", outcome: "6.4" } },
    { title: "The first diesel tractors", lines: [
      "The Coldwells bought the first diesel tractor on the shore. 1958, I think. I was just a kid.",
      "No spark plugs! Everybody thought it was broken.",
      "A diesel squeezes the air so hard it gets hot. Hot enough to light the fuel when it sprays in.",
      "More pull, less fuel. Ten years later, every farm had one.",
      "But in the deep cold, diesel turns to jelly. Winter fuel and a block heater. Remember that."],
      q: { q: "How does a diesel engine light its fuel?", options: ["Squeezing the air makes it hot enough to light the fuel", "With a spark plug", "With a pilot light, like a furnace"], why: "Diesels are compression ignition: squeeze air hard and it gets very hot. The fuel lights as it sprays in.", outcome: "3.12" } },
    { title: "The last train", lines: [
      "The train used to stop right here in Fundy Road. Twice a day.",
      "Apples, lumber and fish went out. Mail and new tractors came in.",
      "In 1990 they closed the line. Trucks took the freight.",
      "My shop got busier. Trucks need fixing. But the station men lost their jobs, and the hotel closed.",
      "A train can move a tonne of freight with a lot less fuel than a truck.",
      "Some things you can't fix with a wrench. You can only remember them."],
      q: { q: "Why does a train use less fuel per tonne than trucks do?", options: ["Steel wheels on rails roll easily, and one engine pulls many cars", "Trains are lighter than trucks", "Trains run downhill all the time"], why: "Very little rolling resistance, and one engine for a whole line of cars. That's why rail is so efficient.", outcome: "6.4" } },
    { title: "The highway", lines: [
      "When the new highway went in, the traffic stopped coming down Main Street.",
      "Big chain stores went up at the exit. Quick and cheap, and the money leaves town.",
      "Here's what I learned. People come back to someone they trust.",
      "Fix it right. Explain it plain. Charge it fair.",
      "A town that keeps its work local keeps its people."],
      q: { q: `Why did ${UNCLE} think local repair work matters?`, options: ["The money and the jobs stay in the town", "It's always the cheapest", "It's the law"], why: "A local garage hires local people and spends its money in town. Skilled trades keep small towns going.", outcome: "7.1" } },
    { title: "The last tape", lines: [
      "If you're hearing this one, you got her running. All of it. On your own.",
      "I wasn't sure I'd finish her myself. My hands aren't what they were.",
      "Someday you'll fix electric trucks. Don't be scared of them. A motor's a motor.",
      "Whatever runs this town, somebody has to keep it running.",
      "Thanks for listening. The shop's yours now. Turn the sign on."],
      q: { q: "A gas engine and an electric motor both turn wheels. Where does each get its energy?", options: ["Gas: burning fuel. Electric: a battery.", "Both burn gas", "Both get it from the tires"], why: "Fuel stores chemical energy that burns into heat and motion. A battery stores chemical energy that comes out as electricity.", outcome: "4.5" } }
  ];
  const tapes = () => story().tapes.slice();

  // the cassette, drawn warm (it's an object from his life, not a blueprint); the reels turn while it plays
  function drawCassette(cv, t, label) {
    const c = cv.getContext("2d"), W = cv.width, H = cv.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    const s = Math.min(W / 360, H / 200); c.setTransform(s, 0, 0, s, (W - 360 * s) / 2, (H - 200 * s) / 2);
    const rr = (x, y, w, h, r, fill) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = fill; c.fill(); };
    rr(20, 14, 320, 172, 12, "#2b2d31");
    rr(40, 28, 280, 92, 6, "#efe3c4");
    c.fillStyle = "#c8553d"; c.fillRect(40, 44, 280, 6);
    c.fillStyle = "#3a3226"; c.font = "italic 600 15px Georgia, serif"; c.textAlign = "center"; c.fillText(label, 180, 76);
    c.font = "600 11px Georgia, serif"; c.fillStyle = "#7a6a52"; c.fillText(`${UNCLE}: shop tapes`, 180, 100);
    rr(110, 128, 140, 44, 6, "#141518");
    for (const [x, full] of [[146, 0.5 + 0.4 * Math.sin(t * 0.0003)], [214, 0.9 - 0.4 * Math.sin(t * 0.0003)]]) {
      c.fillStyle = "#5a4636"; c.beginPath(); c.arc(x, 150, 8 + full * 10, 0, 7); c.fill();
      c.fillStyle = "#e8e2d4"; c.beginPath(); c.arc(x, 150, 7, 0, 7); c.fill();
      c.strokeStyle = "#2b2d31"; c.lineWidth = 2;
      for (let k = 0; k < 6; k++) { const a = t * 0.004 + k * Math.PI / 3; c.beginPath(); c.moveTo(x, 150); c.lineTo(x + Math.cos(a) * 6, 150 + Math.sin(a) * 6); c.stroke(); }
    }
    c.fillStyle = "#4a4d55"; for (const x of [60, 300]) { c.beginPath(); c.arc(x, 162, 5, 0, 7); c.fill(); }
  }
  const voiceOn = () => localStorage.getItem("frg_tape_voice") !== "off" && "speechSynthesis" in window && !(FRG.Audio && FRG.Audio.isMuted && FRG.Audio.isMuted());
  function speak(text, onEnd) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.92; u.pitch = 0.75; u.lang = "en-CA";
      u.onend = onEnd; u.onerror = onEnd;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { onEnd(); }
  }
  function playTape(i, onDone) {
    const T = TAPES[i], S = story(), first = !S.tapes.includes(i);
    let line = 0, raf = 0, timer = 0, stopped = false;
    G().openModal(`Tape ${i + 1}: ${T.title}`, `<div class="tape"><canvas id="tape-cv" width="540" height="300"></canvas>
      <div class="tape-lines" id="tape-lines"></div>
      <div id="tape-q"></div>
      <div class="dialog-actions" id="tape-act"><button class="btn" id="tape-voice"></button><button class="btn" id="tape-skip">Next line</button><button class="btn btn-primary" id="tape-stop">Stop</button></div></div>`);
    const cv = $("tape-cv");
    const anim = (t) => { if (stopped || !document.body.contains(cv)) return; drawCassette(cv, t, T.title); raf = requestAnimationFrame(anim); };
    raf = requestAnimationFrame(anim);
    const end = () => { stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); try { speechSynthesis.cancel(); } catch (e) { /* none */ } };
    const setVoiceBtn = () => { $("tape-voice").textContent = voiceOn() ? "Voice: on" : "Voice: off"; };
    setVoiceBtn();
    $("tape-voice").onclick = () => { localStorage.setItem("frg_tape_voice", voiceOn() ? "off" : "on"); setVoiceBtn(); if (!voiceOn()) try { speechSynthesis.cancel(); } catch (e) { /* none */ } };
    const finish = () => {
      end();
      if (!S.tapes.includes(i)) S.tapes.push(i);
      $("tape-act").innerHTML = "";
      if (first && T.q) {
        FRG.Jobs.questionGame($("tape-q"), T.q, (right) => {
          FRG.Grades.record(T.q.outcome, right ? 1 : 0, 0.5, { job: "tape", step: "tape " + (i + 1) });
          G().closeModal(); G().objectiveChanged(); if (onDone) onDone();
        }, false, i + 11);
      } else {
        $("tape-act").innerHTML = `<button class="btn btn-primary" id="tape-ok">Done</button>`;
        $("tape-ok").onclick = () => { G().closeModal(); if (onDone) onDone(); };
      }
    };
    // one line at a time; tok makes sure only the newest line can move the tape on (voices don't always say "done")
    let tok = 0;
    const say = () => {
      if (stopped) return;
      clearTimeout(timer);
      if (line >= T.lines.length) return finish();
      const box = $("tape-lines"); if (!box) return end();
      const my = ++tok, txt = T.lines[line]; line++;
      const p = document.createElement("p"); p.textContent = txt; box.appendChild(p); box.scrollTop = box.scrollHeight;
      const adv = (d) => { if (my !== tok || stopped) return; tok++; clearTimeout(timer); timer = setTimeout(say, d); };
      if (voiceOn()) { speak(txt, () => adv(350)); timer = setTimeout(() => adv(0), 2500 + txt.length * 80); }
      else timer = setTimeout(() => adv(0), 1600 + txt.length * 38);
    };
    $("tape-skip").onclick = () => { tok++; try { speechSynthesis.cancel(); } catch (e) { /* none */ } say(); };
    $("tape-stop").onclick = () => { end(); if (line >= T.lines.length || !first) { G().closeModal(); if (onDone) onDone(); } else { G().closeModal(); G().toast("The tape is still in the player. Come back to the pickup to hear the rest."); } };
    const close = $("modal-close"), oldClose = close.onclick;
    close.onclick = () => { end(); close.onclick = oldClose; G().closeModal(); };
    if (FRG.Audio) FRG.Audio.sfx("click");
    timer = setTimeout(say, 700);
  }

  /* ======================================================================= the pickup */
  const SYSTEMS = [
    { id: "battery", name: "Battery and cables", gate: { done: 2 }, part: "truckBattery", pic: "battery",
      intro: "Nothing works without the battery. It's been sitting for years.",
      steps: [
        { read: "voltRead", opts: { v: 10.4 }, q: "You put a meter on the old battery. Use the chart. How charged is it?", options: ["Full", "About half", "Flat (empty)"], answer: 2, outcome: "1.28",
          why: "Flat. You leave it on the charger all night, and it still won't come up. It sat dead too long. It needs a new one." },
        { part: "truckBattery" },
        { order: "Put in the new battery", outcome: "1.2", tip: "Negative off first and on last, so your wrench can't make a short to the body.",
          steps: ["Turn the key off", "Take the black (-) cable off first", "Take the red (+) cable off", "Undo the hold-down and lift out the old battery", "Set the new battery in and clamp it down", "Red (+) cable on first", "Black (-) cable on last"] },
        { pic: "recycle", opts: { quiz: true }, q: "What happens to the old battery?", options: ["It goes to the salvage yard to be recycled", "It goes in the garbage", "It goes in the woods behind the shop"], outcome: "6.6",
          why: "The lead and the acid get recycled. Almost all of an old car battery is used again.", after: () => FRG.Shop.addWaste({ batteries: 1 }) }
      ] },
    { id: "brakes", name: "Brakes", gate: { level: 1, done: 5 }, part: "brakeShoes", pic: "brake",
      intro: "She has power now. Before she rolls anywhere, she has to stop. Old trucks have drum brakes in the back.",
      steps: [
        { read: "shoeRead", opts: { mm: 0.8 }, q: "You pull a back drum. Compare the shoe with the chart. Can it go back in?", options: ["Yes, there's plenty left", "No, it's below the minimum"], answer: 1, outcome: "3.11",
          why: "0.8 mm is under the 1.5 mm minimum. Next comes metal on metal, and a ruined drum." },
        { part: "brakeShoes" },
        { order: "Replace the back brake shoes", outcome: "5.4", tip: "Jack stands before you take a wheel off. Never work under a car held up by just the jack.",
          steps: ["Loosen the lug nuts", "Jack it up and set the jack stands", "Take off the wheel and the drum", "Take a photo, then take off the springs and old shoes", "Fit the new shoes and springs", "Adjust the shoes so the drum just slides on", "Drum and wheel on, tighten the lug nuts", "Pump the pedal before you drive"] },
        { pic: "brake", q: "How does your foot on the pedal push the shoes so hard?", options: ["Brake fluid carries the push, and a bigger piston makes it stronger", "A spring under the seat", "The tires push the shoes"], outcome: "5.4",
          why: "That's hydraulics. Fluid can't be squeezed, so the push moves through the lines and grows at the bigger pistons." }
      ] },
    { id: "fuel", name: "Fuel system", gate: { level: 1, done: 9 }, part: "fuelFilter", pic: "fuelSystem",
      intro: "Time for fuel. Gas that sits for years goes bad.",
      steps: [
        { read: "fuelJar", opts: { bad: true }, q: "You drain a jar from the tank. Compare it with fresh gas. Can it be used?", options: ["Yes, it's fine", "No, it's gone bad"], answer: 1, outcome: "3.11",
          why: "Old gas goes dark and gummy (varnish), and water sinks to the bottom. It would plug the filter and the carburetor." },
        { part: "fuelFilter" },
        { order: "Clean out the fuel system", outcome: "3.10", tip: "Gas fumes catch fire easily. Work outside, and nothing that can spark.",
          steps: ["Move it outside, away from sparks and flames", "Drain the old gas into a gas can", "Flush out the tank", "Put in a new fuel filter", "Clean the carburetor", "Fill up with fresh gas", "Check for leaks"] },
        { pic: "recycle", opts: { quiz: true }, q: "Where does the old gas go?", options: ["The hazardous waste drop-off at the salvage yard", "Down the storm drain", "On the burn pile"], outcome: "6.6",
          why: "Old fuel is hazardous waste. A storm drain goes straight to the bay.", after: () => FRG.Shop.addWaste({ gas: 3 }) }
      ] },
    { id: "cooling", name: "Cooling system", gate: { level: 2, done: 15 }, part: "radHose", pic: "cooling",
      intro: "A running engine makes a lot of heat. The cooling system carries it away to the radiator.",
      steps: [
        { read: "hoseRead", opts: { cracked: true }, q: "You squeeze the top radiator hose. Compare it with a good one. Can it stay?", options: ["Yes, it's fine", "No, replace it"], answer: 1, outcome: "3.11",
          why: "Cracks and a soft bulge mean it's about to burst. Then hot coolant goes everywhere and the engine cooks." },
        { part: "radHose" },
        { order: "New hoses, fresh coolant", outcome: "5.2", tip: "Never open a hot radiator. The coolant is under pressure and can burn you.",
          steps: ["Let the engine cool down all the way", "Drain the coolant into a pan", "Loosen the clamps and pull off the old hoses", "Fit the new hoses and tighten the clamps", "Fill it with coolant mixed half and half with water", "Run it with the cap off to let the air out", "Top it up and check for leaks"] },
        { pic: "cooling", q: "Where does the engine's heat go?", options: ["The coolant carries it to the radiator, and air takes it away", "It turns into fuel", "It stays in the engine"], outcome: "5.2",
          why: "The pump moves hot coolant to the radiator. Air blowing through the radiator carries the heat away.", after: () => FRG.Shop.addWaste({ oil: 0.5 }) }
      ] },
    { id: "ignition", name: "Ignition", gate: { level: 2, done: 21 }, part: "pointsKit", pic: "ignition",
      intro: "No computer in this truck. A set of points, a little switch inside the distributor, times every spark.",
      steps: [
        { read: "pointsRead", opts: { mm: 0.2 }, q: "Use the spec card. Is the points gap right?", options: ["Too small", "In spec", "Too wide"], answer: 0, outcome: "1.28",
          why: "0.20 mm is under the 0.40 to 0.50 mm spec. A small gap gives a weak, late spark." },
        { part: "pointsKit" },
        { order: "New points, cap and rotor", outcome: "3.10", tip: "Set the gap with the rubbing block right on top of a cam lobe, where the points open the most.",
          steps: ["Disconnect the battery", "Take off the distributor cap and rotor", "Put in the new points and condenser", "Turn the engine until the rubbing block sits on a lobe", "Set the gap with the feeler gauge", "Put on the new rotor and cap", "Check the timing with a timing light"] },
        { pic: "ignition", q: "The points are a small switch. What do they switch?", options: ["The small current through the coil. The coil turns it into a big spark.", "The headlights", "The fuel pump"], outcome: "1.27",
          why: "A small switch controls a big result: when the points open, the coil's magnetic field collapses and makes thousands of volts." }
      ] },
    { id: "engine", name: "Engine", gate: { level: 3, done: 30 }, part: "headKit", pic: "headBolts", noHelp: true,
      intro: `The last one. ${UNCLE}'s tag on the engine says: "Down on one cylinder. All of it, no help."`,
      steps: [
        { read: "compRead", opts: { psi: [150, 148, 152, 96, 150, 149] }, q: "You test the compression. Which cylinder has a problem?", options: ["Cylinder 4", "Cylinder 1", "Cylinder 6", "None, they're all good"], answer: 0, outcome: "3.11",
          why: "96 is far below the others, which are about 150. Something in cylinder 4 is leaking." },
        { q: "You squirt a little oil into cylinder 4 and test again. It still reads 98. What's leaking?", options: ["A valve. Oil seals the rings, and it didn't help, so it's not the rings.", "The piston rings", "The spark plug"], outcome: "3.10",
          why: "Oil seals worn rings for a moment, so the reading jumps if it's the rings. It didn't, so the leak is a valve (or the head gasket)." },
        { part: "headKit" },
        { order: "Valve job: the head comes off", outcome: "3.10",
          steps: ["Disconnect the battery", "Drain the coolant", "Take off the intake and exhaust manifolds", "Loosen the head bolts in the pattern", "Lift off the head", "Replace the burnt valve and lap its seat", "Clean both faces and lay a new head gasket", "Torque the head bolts in the pattern", "Set the valve clearance", "Refill the oil and the coolant"] },
        { pic: "headBolts", q: "Why do head bolts get tightened in a pattern, from the middle out?", options: ["So the head clamps down evenly and the gasket seals", "It's faster", "So the bolts don't rust"], outcome: "3.10",
          why: "Tightening from the middle out, a little at a time, pulls the head down flat. Uneven bolts can warp the head and leak." },
        { pic: "fourStroke", opts: { quiz: true }, q: "On which stroke was the leaky valve losing power?", options: ["Compression: the mix leaked out instead of being squeezed", "Exhaust", "Intake"], outcome: "3.12",
          why: "On the compression stroke both valves should be shut tight. A burnt valve lets the mix leak out, so there's less push on the power stroke." }
      ] }
  ];
  const pk = () => story().pickup;
  const sysDone = (id) => pk().done.includes(id);
  const gateOk = (g) => jobsDone() >= (g.done || 0) && level() >= (g.level || 0);
  const nextSys = () => SYSTEMS.find((x) => !sysDone(x.id));
  const restored = () => pk().done.length >= SYSTEMS.length;
  function gateSay(g) {
    if (level() < (g.level || 0)) return `when you reach ${G().LEVELS[g.level]}`;
    return `after ${g.done - jobsDone()} more job${g.done - jobsDone() === 1 ? "" : "s"}`;
  }

  function pickup() {
    const P = pk(), sys = nextSys();
    if (!P.uncovered) {
      if (!gateOk(SYSTEMS[0].gate)) {
        return msg("Under the big tarp", `<p>A big tarp covers your great-uncle's old pickup.</p><p class="item-meta">${MENTOR}: "${UNCLE}'s truck. Get a couple of jobs under your belt first. Then we'll look."</p>`);
      }
      P.uncovered = true; FRG.World.refresh();
      return msg("Under the big tarp", `<p>You pull the tarp off. Dust, mouse nests, flat tires. A green half-ton pickup, older than your parents.</p>
        <p>${MENTOR}: "${UNCLE} bought her new. Six cylinders, a carburetor, points ignition. No computer anywhere. You'll learn more from her than from any book."</p>
        <p>In the glovebox there's a shoebox. Cassette tapes, labelled in pencil.</p>`, () => { G().objectiveChanged(); pickup(); });
    }
    const rows = SYSTEMS.map((x, i) => {
      const done = sysDone(x.id), now = x === sys, open = now && gateOk(x.gate), going = story().prog["pk_" + x.id] > 0;
      return `<li class="${done ? "done" : ""}"><span><b>${i + 1}. ${esc(x.name)}</b>${now && !open ? `<br><span class="item-meta">Ready ${esc(gateSay(x.gate))}</span>` : ""}${now && open && going ? `<br><span class="item-meta">in progress</span>` : ""}</span>
        ${done ? "&#10003;" : open ? `<button class="btn btn-sm btn-primary" data-sys="${x.id}">Work on it</button>` : ""}</li>`;
    }).join("");
    const heard = story().tapes.length;
    G().openModal(restored() ? `${UNCLE}'s truck` : `${UNCLE}'s pickup`, `
      ${restored() ? `<p>She runs like the day ${UNCLE} bought her. She's your shop truck now.</p>` : `<p>One system at a time. Each fix turns up another tape in the shoebox.</p>`}
      <ul class="restore-list">${rows}</ul>
      <div class="dialog-actions">${heard ? `<button class="btn" id="p-tapes">Tapes (${heard} of ${TAPES.length})</button>` : ""}${restored() ? `<button class="btn btn-primary" id="p-drive">Drive somewhere</button>` : ""}<button class="btn" id="p-ok">Close</button></div>`);
    $("p-ok").onclick = G().closeModal;
    if ($("p-tapes")) $("p-tapes").onclick = shoebox;
    if ($("p-drive")) $("p-drive").onclick = truckTrips;
    document.querySelectorAll("[data-sys]").forEach((b) => (b.onclick = () => workOn(SYSTEMS.find((x) => x.id === b.dataset.sys))));
  }
  function workOn(x) {
    const i = SYSTEMS.indexOf(x);
    // the intro page is step 0, so saved progress (state.story.prog) counts it too
    const all = [{ text: `<p>${esc(x.intro)}</p>`, pic: x.pic }].concat(x.steps);
    run(`${UNCLE}'s pickup: ${x.name.toLowerCase()}`, "pk_" + x.id, all, () => {
      pk().done.push(x.id);
      G().addMinutes(60);
      const last = restored();
      (st().log || (st().log = [])).push({ d: st().dayCount, job: `Pickup: ${x.name.toLowerCase()}`, who: UNCLE, note: "" });
      const after = () => playTape(i, () => { if (last) FRG.World.refresh(); G().objectiveChanged(); });
      if (last) {
        FRG.World.refresh();
        if (FRG.Audio) FRG.Audio.sfx("heart");
        msg("She runs!", `<p>You turn the key. The starter turns, she coughs once, and all six cylinders catch. A deep, even idle.</p>
          <p>${MENTOR} wipes a sleeve across both eyes and blames the exhaust. "${UNCLE} would be proud. She's your shop truck now."</p>
          <p>Something is taped under the seat: the last tape.</p>`, after);
      } else msg("Fixed", `<p>The ${esc(x.name.toLowerCase())} ${x.id === "brakes" ? "are" : "is"} done.</p><p>In the shoebox, the next tape: <b>${esc(TAPES[i].title)}</b>. You put it in the old tape player on the bench.</p>`, after);
    }, { noHelp: x.noHelp, pic: x.pic, job: "pickup", minutes: 15 });
  }
  function shoebox() {
    const heard = story().tapes.slice().sort((a, b) => a - b);
    G().openModal("The shoebox", `<p>${UNCLE}'s tapes. Pick one to play.</p><div class="pick-list">${heard.map((i) => `<button class="pick" data-t="${i}">Tape ${i + 1}: ${esc(TAPES[i].title)}</button>`).join("")}</div>
      <div class="dialog-actions"><button class="btn" id="p-back">Back</button></div>`);
    $("p-back").onclick = pickup;
    document.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => playTape(Number(b.dataset.t), shoebox)));
  }

  /* ------------------------------------------------------------------ the shop truck: quick trips for the price of gas */
  const PLACES = { fundy: "the garage", farm: "Coldwell Dairy", city: FRG.Maps.city.name };
  const KM = { "fundy|farm": 6, "city|fundy": 40, "city|farm": 46 };
  const km = (a, b) => KM[[a, b].sort().join("|")] || 0;
  const TRUCK_AT = { farm: [26.6, 22.1], city: [1.3, 17.1] };
  const L_PER_KM = 0.13;
  function truckTrips() {
    const s = st(), here = s.map === "garage" ? "fundy" : s.map;
    if (FRG.Storm && FRG.Storm.active() && !FRG.Storm.roadsOpen()) return msg("Snowed in", "<p>The roads are buried. Nobody's driving anywhere until the plow is running.</p>");
    const dests = ["fundy", "farm", "city"].filter((d) => d !== here);
    const rows = dests.map((d) => {
      const k = km(here, d), L = k * L_PER_KM, cost = Math.round(L * G().GAS_PRICE * 100) / 100, min = Math.round(k / 70 * 60 + 5);
      return `<div class="shop-row"><div><b>${esc(PLACES[d])}</b><div class="item-meta">${k} km &middot; about ${L.toFixed(1)} L of gas &middot; ${min} minutes</div></div><button class="btn btn-sm" data-d="${d}" ${s.cash < cost ? "disabled" : ""}>$${cost.toFixed(2)}</button></div>`;
    }).join("");
    G().openModal("The shop truck", `<p>Where to? The truck burns about ${L_PER_KM * 100} L of gas every 100 km.</p>${rows}
      <div class="dialog-actions"><button class="btn" id="p-ok">Not now</button></div>`);
    $("p-ok").onclick = G().closeModal;
    document.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
      const d = b.dataset.d, k = km(here, d), cost = Math.round(k * L_PER_KM * G().GAS_PRICE * 100) / 100;
      s.cash = Math.round((s.cash - cost) * 100) / 100;
      G().addMinutes(Math.round(k / 70 * 60 + 5));
      story().truckAt = d === "fundy" ? null : d;
      G().closeModal();
      if (FRG.Audio) FRG.Audio.sfx("door");
      if (d === "fundy") { G().goMap("garage", [6.6, 5.6]); FRG.World.refresh(); }
      else G().goMap(d, [TRUCK_AT[d][0] + 1, TRUCK_AT[d][1] + 1.6]);
      G().toast(`${k} km in the shop truck. $${cost.toFixed(2)} of gas.`, "good");
    }));
  }

  /* ======================================================================= the town arc */
  const FLEET = ["plowLift", "busHeat", "fireDrain"];
  function jobDone(o) {
    const S = story();
    if (o && FLEET.includes(o.tpl)) {
      S.fleet += 1;
      if (S.storm && S.storm.done) { st().cash += 15; G().toast("Fleet contract: +$15 on this job.", "good"); }
      else G().toast(`Fleet work for the town: ${S.fleet} done. Council is watching.`, "good");
    }
  }
  // the board keeps one fleet job on it at Level 3 until the town has seen enough of your work
  function wantJob() {
    const S = story();
    if (level() < 3 || S.fleet >= 3 || (S.storm && S.storm.done)) return null;
    return FLEET[S.fleet % FLEET.length];
  }
  function onEnter(map) {
    const S = story(), s = st();
    if (map !== "garage") return;
    if (!S.arc.lube && level() >= 2 && jobsDone() >= 15) {
      S.arc.lube = s.dayCount;
      whenFree(() => {
        if (FRG.Audio) FRG.Audio.sfx("talk");
        msg("Chief Tobin stops by", `<p class="cast-who">Fire chief and council chair</p>
          <p class="wo-quote big">"Got a minute? The quick-lube chain out at the highway exit wants the town's fleet work. The plow, the school bus, the fire truck."</p>
          <p class="wo-quote big">"They're cheap, and they're fast. But when the plow breaks at 3 in the morning, they're closed, and they're forty minutes away."</p>
          <p class="wo-quote big">"Council votes after the winter. Do good work on our trucks, and I'll make the case for keeping it here."</p>
          <p class="item-meta">From ${esc(G().LEVELS[3])}, fleet jobs come in: the plow, the school bus and the fire truck.</p>`);
      }, 400);
    }
    if (FRG.EV) FRG.EV.onEnter(map);
  }
  function newDay(hours) {
    if (FRG.EV) FRG.EV.newDay(hours);
    if (FRG.Storm) FRG.Storm.newDay();
    if (FRG.Events) FRG.Events.newDay();
  }

  /* ======================================================================= goals */
  function neededPart() {
    const sys = nextSys(), S = story();
    if (sys && pk().uncovered && gateOk(sys.gate) && S.prog["pk_" + sys.id] != null) {
      const i = S.prog["pk_" + sys.id], step = [{}].concat(sys.steps)[i];
      if (step && step.part && !(st().inv || {})[step.part]) return step.part;
    }
    return FRG.EV ? FRG.EV.neededPart() : null;
  }
  function urgent() {
    return (FRG.Storm ? FRG.Storm.objective() : "") || (FRG.Events ? FRG.Events.objective() : "");
  }
  function objective() {
    const ev = FRG.EV ? FRG.EV.objective() : "";
    if (ev) return ev;
    const sys = nextSys();
    if (!sys) return "";
    if (!pk().uncovered) return gateOk(SYSTEMS[0].gate) ? "Look under the big tarp in bay 2 of the garage." : "";
    if (!gateOk(sys.gate)) return "";
    const need = neededPart();
    if (need && FRG.JobData.PARTS[need] && PARTS[need]) return `Buy a part for the pickup at Bayside Parts: ${PARTS[need].name}.`;
    return `Work on ${UNCLE}'s pickup in bay 2: the ${sys.name.toLowerCase()}.`;
  }

  /* ======================================================================= drawing the shop truck on other maps */
  function sprites(map) {
    const at = TRUCK_AT[map];
    if (!at || story().truckAt !== map) return [];
    return [{ x: at[0], y: at[1], s: FRG.Art.get("truckOliveF") }];
  }
  function truckBlocks(map, x, y) {
    const at = TRUCK_AT[map];
    return !!at && story().truckAt === map && x > at[0] && x < at[0] + 2 && y > at[1] && y < at[1] + 1;
  }

  /* ======================================================================= small helpers */
  // a scene that comes to you (someone stops by): wait until no other window is open, so it never covers a job
  function whenFree(fn, ms) {
    const busy = () => !$("modal").classList.contains("hidden") || !$("creator-modal").classList.contains("hidden");
    const tryIt = () => { if (busy()) setTimeout(tryIt, 1500); else fn(); };
    setTimeout(tryIt, ms || 400);
  }
  function msg(title, html, after) {
    G().openModal(title, `${html}<div class="dialog-actions"><button class="btn btn-primary" id="s-ok">OK</button></div>`);
    $("s-ok").onclick = () => { G().closeModal(); if (after) after(); };
    $("s-ok").focus();
  }

  return {
    run, msg, whenFree, pickup, playTape, shoebox, tapes, TAPES, SYSTEMS, PARTS, FLEET, story, restored,
    objective, urgent, neededPart, onEnter, newDay, jobDone, wantJob, sprites, truckBlocks, truckTrips, TRUCK_AT,
    uncovered: () => !!(st() && st().story && st().story.pickup && st().story.pickup.uncovered)
  };
})();
