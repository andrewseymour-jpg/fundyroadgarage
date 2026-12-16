window.FRG = window.FRG || {};

/**
 * FRG.Grades: evidence and percents per curriculum outcome (EPT 11, NS 2015).
 *
 *   record(outcome, score, weight, meta)   score 0..1; weight 1 (full), 0.5 (half), 0.25 (quarter); meta: { hinted, job, step }
 *                                          A hinted answer counts 75% of an unhinted one.
 *   percent(outcome)                       0..100, or null until there are 3 attempts ("not enough evidence")
 *   list()                                 every outcome with its percent and attempt count, for the logbook
 *
 * Recent-weighted: each new attempt counts 60% and everything before it 40% (scaled down for half and quarter
 * weight evidence), so improvement shows. Stored in FRG.Game.state.evidence: { "3.11": { n, avg, last: [...] } }.
 *
 * For the teacher dashboard every attempt is also kept in state.events as a short array (see EV below), with the
 * real date and the level, so the dashboard can recompute grades with the class's weighting and target level.
 *   compute(events, opts)   pure: { [outcome]: { pct, n, enrich: { pct, n } } } (used by the dashboard)
 *   settings()              the class settings from the teacher (state.classSet): weight, target, focus, practice
 *   skills(events, opts)    pure: the skill wall (SYSTEMS, TIERS) from the same events: { [system]: { tier, runs, count, next } }
 *                           A run is one work order (its events up to the customer question) or, for a system made of
 *                           outcomes, one task (the events of one job name on one game day). Its score is the weighted
 *                           mean of its events; it is clean when no answer in it used a hint.
 *   skillNext(info, sys)    the next tier in plain words ("3 more brake jobs scored 80% or better, with no hints.")
 *   today()                 the real date, "YYYY-MM-DD"
 */
FRG.Grades = (function () {
  const OUTCOMES = [
    { id: "3.10", name: "Engine parts and systems", core: true, area: "Engines" },
    { id: "3.11", name: "Small-engine service and troubleshooting", core: true, area: "Engines" },
    { id: "3.12", name: "The four strokes; 2-stroke vs 4-stroke; gas vs diesel", core: true, area: "Engines" },
    { id: "3.2", name: "Where small engines are used", core: false, area: "Engines" },
    { id: "3.14", name: "Gears, belts and chains", core: true, area: "Moving power" },
    { id: "3.4", name: "Torque vs speed", core: false, area: "Moving power" },
    { id: "4.4", name: "Forms of energy", core: true, area: "Energy" },
    { id: "4.5", name: "Energy changes form: fuel to heat to motion", core: true, area: "Energy" },
    { id: "5.2", name: "Moving energy where it's needed", core: false, area: "Energy" },
    { id: "5.6", name: "Oil cuts friction", core: true, area: "Oil and fluids" },
    { id: "5.5", name: "Thick vs thin oil", core: false, area: "Oil and fluids" },
    { id: "5.4", name: "Hydraulics: a small push becomes a big force", core: true, area: "Hydraulics" },
    { id: "1.1", name: "Voltage, current and resistance", core: true, area: "Electricity" },
    { id: "1.2", name: "A complete circuit", core: true, area: "Electricity" },
    { id: "1.28", name: "Using a multimeter", core: true, area: "Electricity" },
    { id: "1.27", name: "A small switch controls big power", core: false, area: "Electricity" },
    { id: "6.4", name: "Saving fuel and energy", core: false, area: "Environment" },
    { id: "6.6", name: "Recycling oil, batteries and tires", core: false, area: "Environment" },
    { id: "7.1", name: "Trades careers in Nova Scotia", core: false, area: "Careers" }
  ];
  const AREAS = [...new Set(OUTCOMES.map((o) => o.area))];
  const unitOf = (id) => "Unit " + String(id).split(".")[0];
  const UNITS = [...new Set(OUTCOMES.map((o) => unitOf(o.id)))].sort();
  const DEFAULTS = { weight: 0.6, target: 2, focus: [], practice: [] };
  const MAX_EVENTS = 4000;
  // one event: [real date, game day, level, outcome, score 0-100 (after the hint cut), weight, hinted 0/1, job, step]
  const EV = { date: 0, day: 1, level: 2, outcome: 3, score: 4, weight: 5, hinted: 6, job: 7, step: 8 };
  const st = () => FRG.Game && FRG.Game.state;
  const pad = (n) => String(n).padStart(2, "0");
  function today(d) { d = d || new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function settings(raw) {
    const c = raw || (st() && st().classSet) || {}, out = Object.assign({}, DEFAULTS);
    const w = Number(c.weight); if (w >= 0.3 && w <= 0.9) out.weight = w;
    const t = Number(c.target); if (Number.isInteger(t) && t >= 1 && t <= 5) out.target = t;
    if (Array.isArray(c.focus)) out.focus = c.focus.filter((a) => AREAS.includes(a));
    if (Array.isArray(c.practice)) out.practice = c.practice.map(Number).filter((n) => n >= 1 && n <= 5);
    out.raceBoard = c.raceBoard !== false;                    // show this class on the shared race board (Phase 8)
    return out;
  }
  // a training block question ("block3") counts as practice when the teacher marked that block as practice
  const blockLevel = (job) => { const m = /^block(\d)$/.exec(job || ""); return m ? Number(m[1]) : 0; };
  const isPractice = (job, set) => { const b = blockLevel(job); return b > 0 && set.practice.includes(b); };

  // the running average: a new attempt counts `nw` (scaled down for half and quarter weight evidence)
  function blend(avg, n, v, w, nw) { const a = (nw * w) / (nw * w + (1 - nw)); return n === 0 ? v : avg + a * (v - avg); }

  function record(outcome, score, weight, meta) {
    const s = st(); if (!s) return;
    s.evidence = s.evidence || {};
    const w = weight == null ? 1 : weight;
    let v = Math.max(0, Math.min(1, Number(score) || 0));
    if (meta && meta.hinted) v *= 0.75;
    const set = settings(), job = (meta && meta.job) || "";
    s.events = s.events || [];
    s.events.push([today(), s.dayCount, s.level || 0, outcome, Math.round(v * 100), w, meta && meta.hinted ? 1 : 0, String(job).slice(0, 30), String((meta && meta.step) || "").slice(0, 20)]);
    if (s.events.length > MAX_EVENTS) s.events.splice(0, s.events.length - MAX_EVENTS);
    if (isPractice(job, set)) return;                        // a practice block: kept for the teacher, not graded
    const e = s.evidence[outcome] || (s.evidence[outcome] = { n: 0, avg: 0, last: [] });
    e.avg = blend(e.avg, e.n, v, w, set.weight);
    e.n += 1;
    e.last.push({ s: Math.round(v * 100), w, d: s.dayCount, j: meta && meta.job || "", st: meta && meta.step || "", h: meta && meta.hinted ? 1 : 0 });
    if (e.last.length > 20) e.last.shift();
  }
  function percent(outcome) {
    const e = st() && st().evidence && st().evidence[outcome];
    return e && e.n >= 3 ? Math.round(e.avg * 100) : null;
  }
  function attempts(outcome) { const e = st() && st().evidence && st().evidence[outcome]; return e ? e.n : 0; }
  function list() { return OUTCOMES.map((o) => Object.assign({}, o, { pct: percent(o.id), n: attempts(o.id) })); }
  const name = (id) => (OUTCOMES.find((o) => o.id === id) || { name: id }).name;
  const area = (id) => (OUTCOMES.find((o) => o.id === id) || { area: "" }).area;

  /* The dashboard's grades, from the events: evidence up to the target level counts toward the grade; work
     above it is enrichment, shown separately. Practice blocks don't count. Percents need 3 attempts. */
  function compute(events, set) {
    set = settings(set);
    const acc = {};
    for (const e of events || []) {
      if (isPractice(e[EV.job], set)) continue;
      const k = e[EV.outcome], r = acc[k] || (acc[k] = { g: { n: 0, avg: 0 }, x: { n: 0, avg: 0 } });
      const b = (e[EV.level] || 0) <= set.target ? r.g : r.x;
      b.avg = blend(b.avg, b.n, (e[EV.score] || 0) / 100, e[EV.weight] == null ? 1 : e[EV.weight], set.weight);
      b.n += 1;
    }
    const out = {};
    for (const [k, r] of Object.entries(acc)) {
      out[k] = { pct: r.g.n >= 3 ? Math.round(r.g.avg * 100) : null, n: r.g.n, enrich: { pct: r.x.n >= 3 ? Math.round(r.x.avg * 100) : null, n: r.x.n } };
    }
    return out;
  }
  /* The skill wall: work orders grouped into systems; each system has three tiers, earned by clean runs (no hints)
     at a good score. The game hangs a tool on the garage wall for each (FRG.Skills); the dashboard shows the same. */
  const SYSTEMS = [
    { id: "small", name: "Small engines", tool: "Feeler gauge", word: "small-engine jobs",
      jobs: ["mowerNoStart", "mowerRough", "pullCord", "generatorStops", "chainsawSmoke", "valveClearance", "outboardHot", "outboardSpring", "snowblowerFall", "iceResurfacer"] },
    { id: "electrical", name: "Electrical", tool: "Multimeter", word: "electrical jobs",
      jobs: ["lightOut", "deadBattery", "noCrank", "batteryLight", "fireDrain", "evRange", "powerWindow"] },
    { id: "brakes", name: "Brakes", tool: "Torque wrench", word: "brake jobs", jobs: ["brakePads", "spongyBrakes"] },
    { id: "hydraulics", name: "Hydraulics", tool: "Pressure gauge", word: "hydraulic jobs", jobs: ["shopHoist", "splitterWeak", "plowLift", "excavatorDrift"] },
    { id: "drivetrain", name: "Drivetrain", tool: "Gear puller", word: "drivetrain jobs", jobs: ["mowerBelt", "atvChain", "tractorDrive", "wheelBearing", "transSlip"] },
    { id: "cooling", name: "Cooling", tool: "Coolant tester", word: "cooling jobs", jobs: ["overheat", "busHeat", "acNotCold"] },
    { id: "engines", name: "Car engines and diesel", tool: "Stethoscope", word: "car engine jobs", jobs: ["misfire", "serviceCheck", "dieselCold", "turboLoss"] },
    { id: "safety", name: "Safety and waste", tool: "Safety glasses", word: "recycling and power tasks", outcomes: ["6.6", "6.4"] }
  ];
  const TIERS = [{ name: "Bronze", n: 2, min: 70 }, { name: "Silver", n: 4, min: 80 }, { name: "Gold", n: 6, min: 90 }];
  const SYS_OF = {}; SYSTEMS.forEach((y) => (y.jobs || []).forEach((j) => (SYS_OF[j] = y.id)));
  function skills(events, set) {
    set = settings(set);
    const runs = {}, open = {}, tasks = {};
    SYSTEMS.forEach((y) => (runs[y.id] = []));
    const add = (r, e) => { const w = e[EV.weight] == null ? 1 : e[EV.weight]; r.sum += (e[EV.score] || 0) * w; r.w += w; if (e[EV.hinted]) r.hinted = true; };
    const done = (id, r) => { if (r.w > 0) runs[id].push({ score: Math.round(r.sum / r.w), clean: !r.hinted }); };
    for (const e of events || []) {
      const job = e[EV.job] || "";
      if (isPractice(job, set)) continue;
      const sys = SYS_OF[job];
      if (sys) {
        const r = open[job] || (open[job] = { sum: 0, w: 0, hinted: false });
        add(r, e);
        if (e[EV.step] === "question") { done(sys, r); delete open[job]; }
        continue;
      }
      for (const y of SYSTEMS) if (y.outcomes && y.outcomes.includes(e[EV.outcome])) {
        const k = y.id + "|" + job + "|" + e[EV.day], r = tasks[k] || (tasks[k] = { sys: y.id, sum: 0, w: 0, hinted: false });
        add(r, e);
      }
    }
    Object.values(tasks).forEach((r) => done(r.sys, r));
    const out = {};
    for (const y of SYSTEMS) {
      const R = runs[y.id], count = TIERS.map((t) => R.filter((r) => r.clean && r.score >= t.min).length);
      let tier = 0; while (tier < TIERS.length && count[tier] >= TIERS[tier].n) tier++;
      out[y.id] = { tier, runs: R.length, count, next: tier < TIERS.length ? { tier: tier + 1, left: TIERS[tier].n - count[tier], min: TIERS[tier].min } : null };
    }
    return out;
  }
  function skillNext(info, sys) {
    if (!info || !info.next) return "Top tier. You have mastered it.";
    const n = info.next.left;
    return `${n} more ${n === 1 ? sys.word.replace(/jobs$/, "job").replace(/tasks$/, "task") : sys.word} scored ${info.next.min}% or better, with no hints.`;
  }

  // a mean of outcome percents (each outcome counts the same), or null
  function meanOf(pcts) { const v = pcts.filter((p) => p != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }

  return { OUTCOMES, AREAS, UNITS, EV, DEFAULTS, SYSTEMS, TIERS, SYS_OF, skills, skillNext, record, percent, attempts, list, name, area, unitOf, settings, today, compute, meanOf, blockLevel };
})();
