window.FRG = window.FRG || {};

/**
 * FRG.Assess: Mr. Ainsley's skills check, a baseline to measure learning against.
 *
 *   start   the first time a Helper signs in (before the welcome card): ten quick questions, two from each of five
 *           areas, picked at random from the pool below. Nothing is marked right or wrong on screen; there is always
 *           an "I'm not sure" answer. Answers are only saved, for the teacher dashboard.
 *   middle  the morning after you reach Apprentice Level 3: the SAME ten questions (answers shuffled again).
 *   end     the morning after you reach Red Seal: the same ten again.
 * A save that never took the start check (an old save past Helper) still gets the middle and end checks.
 *
 * Save: state.assess = { qs: [id], pre|mid|post: { day, level, at, ans: { id: pick (0 = right, -1 = not sure, else
 * wrong) }, score, game } }. game is the in-game accuracy per area at that moment (from state.events), so the
 * dashboard can set "what they knew", "what they did in the game" and "what they know now" side by side.
 *
 *   due(s)            "pre" | "mid" | "post" | ""
 *   run(kind, then)   show a check; then() runs after it (or after "Later")
 *   scores(rec)       { [area]: { ok, n } } for one check
 *   gameScores(events) { [area]: { pct, n } }: in-game accuracy from graded events (FRG.Grades.EV)
 * Also loaded by teacher.html, so nothing at the top level may need the game. Draft questions for the teacher.
 */
FRG.Assess = (function () {
  const AREAS = [
    { id: "engine", name: "Engines", outcomes: ["3.10", "3.11", "3.12", "3.2", "4.5"] },
    { id: "power", name: "Gears, belts and chains", outcomes: ["3.14", "3.4"] },
    { id: "elec", name: "Electricity", outcomes: ["1.1", "1.2", "1.28", "1.27", "4.4"] },
    { id: "fluid", name: "Oil and hydraulics", outcomes: ["5.6", "5.5", "5.4", "5.2"] },
    { id: "safe", name: "Safety and waste", outcomes: ["6.4", "6.6", "7.1"] }
  ];
  const PER = 2;
  const NOT_SURE = "I'm not sure";
  const KINDS = { pre: "Starting", mid: "Halfway", post: "Red Seal" };

  // the pool: the right answer is always option 0 (shown shuffled). pic is a FRG.Blueprint drawing that shows what
  // the question asks about, chosen (with picOpts) so its labels don't give the answer away.
  const Q = (id, area, out, pic, picOpts, q, o) => ({ id, area, out, pic, picOpts, q, o });
  const POOL = [
    Q("e1", "engine", "3.12", "fourStroke", { quiz: true }, "An engine has four strokes. Which one makes the engine turn?", ["Power", "Intake", "Compression", "Exhaust"]),
    Q("e2", "engine", "3.11", "airPump", null, "What three things does an engine need to run?", ["Fuel, air and a spark", "Oil, water and a battery", "Gas, coolant and a belt"]),
    Q("e3", "engine", "3.12", "fourStroke", { quiz: true }, "On which stroke are both valves shut while the piston squeezes the fuel and air?", ["Compression stroke", "Intake stroke", "Exhaust stroke", "Power stroke"]),
    Q("e4", "engine", "4.5", "airPump", null, "When fuel burns in an engine, its energy turns into...", ["Heat, then motion", "Light, then sound", "Electricity, then oil"]),
    Q("p1", "power", "3.14", "chainDrive", null, "This chain hangs too loose. What can happen?", ["It can jump off the sprocket", "The bike rides smoother and faster", "Nothing: a loose chain lasts longer"]),
    Q("p2", "power", "3.14", "beltDrive", null, "A belt squeals when the engine speeds up. What is most likely wrong?", ["It is slipping: loose or worn", "It is too new", "The engine has too much oil"]),
    Q("p3", "power", "3.4", "finalDrive", null, "The small gear has 10 teeth. The big gear has 40. How many times does the small gear turn for one turn of the big gear?", ["4", "10", "40", "Once"]),
    Q("p4", "power", "3.14", "chainRead", { mm: 60 }, "The chain moves 60 mm. The spec is 25 to 35 mm. The chain is...", ["Too loose", "Just right", "Too tight"]),
    Q("l1", "elec", "1.1", "fuseRead", { blown: true }, "This fuse is blown. What makes a fuse blow?", ["Too much current", "It got wet", "The battery is full"]),
    Q("l2", "elec", "1.28", "meter", { dial: "OFF" }, "To check a car battery's voltage, turn the dial to...", ["V DC", "V AC", "A (amps)", "OHM"]),
    Q("l3", "elec", "1.2", "lightCircuit", null, "Someone turns the switch off. Why does the bulb go dark?", ["The loop is broken, so no current flows", "The switch drains the battery empty", "The switch makes the fuse too cold"]),
    Q("l4", "elec", "4.4", "genset", null, "A generator changes...", ["Motion into electricity", "Electricity into gas", "Heat into water"]),
    Q("f1", "fluid", "5.6", "dipRead", { level: 0.1, what: "Engine oil" }, "Read the dipstick. What should you do?", ["Add oil", "Nothing: it's full", "Drain some oil out"]),
    Q("f2", "fluid", "5.4", "brake", null, "Why do brakes use fluid in the lines?", ["Fluid can't be squeezed, so the push gets through", "Fluid keeps the brakes cool and quiet when you stop hard", "Fluid is lighter than steel rods, so the car uses less gas"]),
    Q("f3", "fluid", "5.5", "oilCold", { quiz: true }, "It's -20 C outside. Which oil lets the engine turn over easiest?", ["5W-30", "SAE 30", "They're the same"]),
    Q("f4", "fluid", "5.4", "splitter", null, "How can a small engine split a big log?", ["Its pump pushes fluid on a big piston, so the force adds up", "The engine swings a big hammer at the log again and again", "The wedge is sharp enough to slide in with hardly any push"]),
    Q("s1", "safe", "6.6", "recycle", { quiz: true }, "Where does used engine oil go?", ["To a depot to be recycled", "Down the drain with lots of water", "In the garbage, in a closed jug"]),
    Q("s2", "safe", "6.6", "recycle", { quiz: true }, "Where does an old car battery go?", ["Back to a depot or parts store to be recycled", "In the garbage, with the lid taped shut", "Buried out back, far away from the well"]),
    Q("s3", "safe", null, "lift", null, "The hoist lifts a car. Before you walk under it, you...", ["Check the safety locks are on", "Leave the motor running to hold it up", "Shake the car to see if it's steady"]),
    Q("s4", "safe", null, "terminalCrust", null, "You clean crusty battery terminals. What do you wear?", ["Safety glasses and gloves", "Nothing special, just be careful", "Sunglasses and a jacket"])
  ];
  const byId = (id) => POOL.find((q) => q.id === id);

  /* ------------------------------------------------------------------ scoring (no game needed) */
  function scores(rec) {
    const out = {}; AREAS.forEach((a) => (out[a.id] = { ok: 0, n: 0 }));
    if (!rec || !rec.ans) return out;
    Object.keys(rec.ans).forEach((id) => { const q = byId(id); if (!q) return; out[q.area].n++; if (rec.ans[id] === 0) out[q.area].ok++; });
    return out;
  }
  const total = (rec) => (rec && rec.ans ? Object.keys(rec.ans).filter((id) => byId(id) && rec.ans[id] === 0).length : 0);
  const unsure = (rec) => (rec && rec.ans ? Object.keys(rec.ans).filter((id) => rec.ans[id] === -1).length : 0);
  const AREA_OF = {}; AREAS.forEach((a) => a.outcomes.forEach((o) => (AREA_OF[o] = a.id)));
  // in-game accuracy per area: the weighted mean of every graded answer (events are [date, day, level, outcome, score, weight, ...])
  function gameScores(events) {
    const sum = {}; AREAS.forEach((a) => (sum[a.id] = { s: 0, w: 0, n: 0 }));
    (Array.isArray(events) ? events : []).forEach((e) => {
      if (!Array.isArray(e)) return;
      const a = AREA_OF[e[3]], w = Number(e[5]) || 0; if (!a || !w) return;
      sum[a].s += (Number(e[4]) || 0) * w; sum[a].w += w; sum[a].n++;
    });
    const out = {}; AREAS.forEach((a) => { const x = sum[a.id]; out[a.id] = { pct: x.w ? Math.round(x.s / x.w) : null, n: x.n }; });
    return out;
  }

  /* ------------------------------------------------------------------ in the game */
  const G = () => FRG.Game, st = () => FRG.Game && FRG.Game.state;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rec = (s) => { if (!s.assess || typeof s.assess !== "object") s.assess = {}; return s.assess; };
  function pick() {
    const out = [];
    AREAS.forEach((a) => shuffle(POOL.filter((q) => q.area === a.id)).slice(0, PER).forEach((q) => out.push(q.id)));
    return shuffle(out);
  }

  function due(s) {
    s = s || st(); if (!s) return "";
    const a = s.assess || {}, lv = s.level || 0;
    if (lv >= 5) return a.post ? "" : "post";
    if (lv >= 3) return a.mid ? "" : "mid";
    if (lv === 0 && !a.pre) return "pre";
    return "";
  }

  const INTRO = {
    pre: `<p>"Before you start, humour an old mechanic. Ten quick questions: engines, gears, electricity, oil, and safety."</p>
      <p>"I won't tell you if you're right. Nobody is marking you. It just shows where you're starting from. If you don't know, pick <b>${NOT_SURE}</b>. An honest 'don't know' beats a lucky guess."</p>`,
    mid: `<p>"Apprentice Level 3! Remember my ten questions from your first day? Let's do them again and see how far you've come."</p>
      <p>"Same deal: no marks, and <b>${NOT_SURE}</b> is fine."</p>`,
    post: `<p>"A Red Seal technician. Before you go off and run this place, one last thing: my ten questions, one more time."</p>
      <p>"No marks. Just answer what you know."</p>`
  };

  /* run(kind, then): the intro card, then the questions. "Later" (or the close button) skips it for now: it comes
     back two game days later (snoozed()). */
  function run(kind, then) {
    const s = st(); if (!s || !KINDS[kind]) { if (then) then(); return; }
    const a = rec(s);
    let finished = false;
    const close = $("modal-close"), oldClose = close.onclick;
    const end = () => { if (finished) return; finished = true; close.onclick = oldClose; G().closeModal(); if (then) then(); };
    // "Later": don't ask again for two game days (a student who skipped it isn't asked every single morning)
    const later = () => { a.snooze = (s.dayCount || 1) + 2; end(); };
    close.onclick = later;
    G().openModal("Mr. Ainsley's skills check", `${INTRO[kind]}
      <div class="dialog-actions"><button class="btn" id="as-later">Later</button><button class="btn btn-primary" id="as-go">Start</button></div>`);
    $("as-later").onclick = later;
    $("as-go").onclick = () => {
      const ids = a.qs && a.qs.length && a.qs.every(byId) ? a.qs : pick();
      const ans = {};
      let i = 0;
      const ask = () => {
        const q = byId(ids[i]);
        const opts = shuffle(q.o.map((t, k) => ({ t, k }))).concat([{ t: NOT_SURE, k: -1 }]);
        G().openModal("Mr. Ainsley's skills check", `<div class="wo">
          <div class="wo-steps">${ids.map((_, k) => `<span class="${k < i ? "done" : k === i ? "now" : ""}">${k + 1}</span>`).join("")}</div>
          <div class="wo-main"><div class="wo-pic"><canvas id="as-bp" width="720" height="440"></canvas></div>
          <div class="wo-side"><p class="item-meta">Look at the drawing.</p><p class="wo-quote big">"${esc(q.q)}"</p>
            <div class="pick-list">${opts.map((o) => `<button class="pick${o.k < 0 ? " as-unsure" : ""}" data-k="${o.k}">${esc(o.t)}</button>`).join("")}</div>
            <div class="dialog-actions"><button class="btn btn-primary" id="as-next" disabled>${i + 1 < ids.length ? "Next" : "Finish"}</button></div></div></div></div>`, { wide: true });
        if (FRG.Blueprint) FRG.Blueprint.draw($("as-bp"), q.pic, q.picOpts || {});
        let chosen = null;
        const next = $("as-next");
        document.querySelectorAll("#modal-body [data-k]").forEach((b) => (b.onclick = () => {
          document.querySelectorAll("#modal-body [data-k]").forEach((x) => x.classList.remove("chosen"));
          b.classList.add("chosen"); chosen = Number(b.dataset.k); next.disabled = false; next.focus();
        }));
        next.onclick = () => {
          if (chosen == null) return;
          ans[q.id] = chosen;
          if (FRG.Audio) FRG.Audio.sfx("click");
          i++;
          if (i < ids.length) { ask(); return; }
          a.qs = ids;
          a[kind] = { day: s.dayCount, level: s.level || 0, at: new Date().toISOString(), ans, score: 0, game: kind === "pre" ? null : gameScores(s.events) };
          a[kind].score = total(a[kind]);
          G().save(true);
          G().openModal("Mr. Ainsley's skills check", `<p>"${kind === "pre" ? "Thanks. That's all I needed. We'll try them again later on and see what you've learned." : kind === "mid" ? "Thanks. You're coming along. We'll do them one last time when you get your Red Seal." : "Thanks. Your teacher can see how far you've come. I'm proud of you."}"</p>
            <div class="dialog-actions"><button class="btn btn-primary" id="as-done">${kind === "pre" ? "Let's go" : "Back to work"}</button></div>`);
          $("as-done").onclick = end; $("as-done").focus();
        };
      };
      ask();
    };
    $("as-go").focus();
  }

  // snoozed(): the student said Later recently, so the morning card waits (due() still reports it, for the dashboard)
  const snoozed = (s) => { s = s || st(); return !!(s && s.assess && s.assess.snooze && (s.dayCount || 1) < s.assess.snooze); };
  return { AREAS, POOL, KINDS, NOT_SURE, byId, due, snoozed, run, scores, total, unsure, gameScores, pick };
})();
