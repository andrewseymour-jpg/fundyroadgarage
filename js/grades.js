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
 */
FRG.Grades = (function () {
  const OUTCOMES = [
    { id: "3.10", name: "Engine parts and systems", core: true },
    { id: "3.11", name: "Small-engine service and troubleshooting", core: true },
    { id: "3.12", name: "The four strokes; 2-stroke vs 4-stroke; gas vs diesel", core: true },
    { id: "3.2", name: "Where small engines are used", core: false },
    { id: "3.14", name: "Gears, belts and chains", core: true },
    { id: "3.4", name: "Torque vs speed", core: false },
    { id: "4.4", name: "Forms of energy", core: true },
    { id: "4.5", name: "Energy changes form: fuel to heat to motion", core: true },
    { id: "5.2", name: "Moving energy where it's needed", core: false },
    { id: "5.6", name: "Oil cuts friction", core: true },
    { id: "5.5", name: "Thick vs thin oil", core: false },
    { id: "5.4", name: "Hydraulics: a small push becomes a big force", core: true },
    { id: "1.1", name: "Voltage, current and resistance", core: true },
    { id: "1.2", name: "A complete circuit", core: true },
    { id: "1.28", name: "Using a multimeter", core: true },
    { id: "1.27", name: "A small switch controls big power", core: false },
    { id: "6.4", name: "Saving fuel and energy", core: false },
    { id: "6.6", name: "Recycling oil, batteries and tires", core: false },
    { id: "7.1", name: "Trades careers in Nova Scotia", core: false }
  ];
  const NEW_WEIGHT = 0.6;
  const st = () => FRG.Game.state;

  function record(outcome, score, weight, meta) {
    const s = st(); if (!s) return;
    s.evidence = s.evidence || {};
    const w = weight == null ? 1 : weight;
    let v = Math.max(0, Math.min(1, Number(score) || 0));
    if (meta && meta.hinted) v *= 0.75;
    const e = s.evidence[outcome] || (s.evidence[outcome] = { n: 0, avg: 0, last: [] });
    const a = (NEW_WEIGHT * w) / (NEW_WEIGHT * w + (1 - NEW_WEIGHT));
    e.avg = e.n === 0 ? v : e.avg + a * (v - e.avg);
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

  return { OUTCOMES, record, percent, attempts, list, name };
})();
