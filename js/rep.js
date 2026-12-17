window.FRG = window.FRG || {};

/**
 * FRG.Rep: the shop's reputation, shown as 0 to 5 stars on the HUD and the work-order desk.
 *
 *   Kept as a number from 0 to 100 in state.rep (default 50 = 2.5 stars; other code adds to it too: the featured
 *   job, town events, regulars' comebacks). After each job (afterJob()):
 *     good (tested, no hints, repair 70% or better)   +3 under 3 stars, +2 under 4, +1 from 4 (gain())
 *     ok                                               +1 under 3.5 stars, then 0
 *     poor (guessed, or the repair under 50%)          -2, and it comes back in 2 to 4 days (a comeback)
 *   A comeback (state.comebacks, for jobs that aren't a regular's machine; FRG.Regulars books its own) is the same
 *   customer and fault, says what went wrong, and pays nothing: the shop fixes its own mistake. When it comes back,
 *   another -3. Fixing it right the second time: +2.
 *   What stars do:
 *     under 1.5   one less work order on the desk (word gets around)
 *     4 or more   labour pays 10% more; a special request every 4 days (a job from the next level, paying 50% more)
 *     4.5 or more labour pays 20% more
 *
 *   stars(), starsHtml(), pay(base, o), orders(max), afterJob(o, a), note(o), newDay(), special(), book(o, why)
 */
FRG.Rep = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // what you'd call a customer: their first name, or a title and last name ("Chief Tobin")
  const callName = (n) => { const w = String(n || "").split(" "); return /^(Chief|Dr\.?|Mr\.?|Mrs\.?|Ms\.?|Rev\.?|Captain)$/.test(w[0]) && w.length > 2 ? w[0] + " " + w[w.length - 1] : w[0]; };
  const clamp = (n) => Math.max(0, Math.min(100, n));
  const rep = () => { const s = st(); if (typeof s.rep !== "number") s.rep = 50; return s.rep; };
  const stars = () => Math.round(rep() / 10) / 2;
  function add(n) { const s = st(), before = stars(); s.rep = clamp(rep() + n); return stars() - before; }

  // five little stars, drawn as SVG (no emoji): full, half or empty
  function starsHtml(size) {
    const n = stars(), px = size || 12;
    const one = (k) => {
      const f = n >= k ? 1 : n >= k - 0.5 ? 0.5 : 0, id = "rs" + k + Math.random().toString(36).slice(2, 6);
      return `<svg width="${px}" height="${px}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}"><stop offset="${f * 100}%" stop-color="#e0b23b"/><stop offset="${f * 100}%" stop-color="rgba(160,150,130,.55)"/></linearGradient></defs>
        <path fill="url(#${id})" d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z"/></svg>`;
    };
    return `<span class="rep-stars" title="Shop reputation: ${n} of 5 stars">${[1, 2, 3, 4, 5].map(one).join("")}</span>`;
  }

  /* ------------------------------------------------------------------ what stars do */
  function mult(o) {
    if (o && o.back) return 0;
    const n = stars();
    return (n >= 4.5 ? 1.2 : n >= 4 ? 1.1 : 1) * (o && o.special ? 1.5 : 1);
  }
  const pay = (base, o) => Math.round(base * mult(o));
  function orders(max) { return Math.max(1, max + (FRG.Upgrades ? FRG.Upgrades.extraOrders() : 0) - (stars() < 1.5 && max > 1 ? 1 : 0)); }

  /* ------------------------------------------------------------------ after a job */
  function quality(a) {
    if (FRG.Regulars && FRG.Regulars.quality) return FRG.Regulars.quality(a);
    const rs = a.rscore == null ? 1 : a.rscore;
    return a.guessed || rs < 0.5 ? "poor" : rs >= 0.7 ? "good" : "ok";
  }
  // why it came back: plain words for the student
  function whyBack(a) {
    if (a.guessed) return "Last time the fault was guessed, not found with a test. The real fault was still there.";
    return "Last time the repair had too many wrong clicks: wrong tools or wrong parts. It didn't hold.";
  }
  function list() { const s = st(); if (!Array.isArray(s.comebacks)) s.comebacks = []; return s.comebacks; }
  function book(o, why) {
    const d = st().dayCount + 2 + Math.floor(Math.random() * 3);
    list().push({ d, tpl: o.tpl, v: o.variant, customer: o.customer, sprite: o.sprite || null, why });
  }
  // a clean job earns less the higher the stars: easy to climb from the bottom, slow to reach the top
  function gain(clean) {
    const n = stars();
    if (clean) return n < 3 ? 3 : n < 4 ? 2 : 1;
    return n < 3.5 ? 1 : 0;
  }
  // returns { delta, html } for the "Job done" box
  function afterJob(o, a) {
    const q = quality(a), hinted = Object.keys(a.hints || {}).length > 0;
    const lines = [];
    let d;
    if (a.back) {
      d = q === "poor" ? -2 : 2;
      lines.push(q === "poor" ? "Still not right. The customer is not happy." : "You made it right this time. The customer tells their friends.");
    } else if (q === "poor") {
      d = -2;
      // a regular's machine books its own comeback (FRG.Regulars)
      if (!a.mach) { book(a, whyBack(a)); lines.push(`${a.guessed ? "You guessed instead of testing" : "The repair had too many wrong clicks"}, so ${esc(callName(o.cust.name))} will be back. A comeback pays nothing.`); }
    } else d = gain(q === "good" && !hinted);
    const ch = add(d);
    const word = ch > 0 ? "goes up" : ch < 0 ? "goes down" : d > 0 ? "is building" : "slips a little";
    if (!st().flags.repSeen && d !== 0) { st().flags.repSeen = true; lines.push("Every job changes your shop's reputation. Clean, tested work earns stars. More stars, better pay."); }
    return { delta: d, html: `<p class="item-meta rep-line">Reputation ${word}: ${starsHtml(13)}</p>` + lines.map((l) => `<p class="item-meta">${l}</p>`).join("") };
  }
  // a line for the work order: a comeback or a special request
  function note(o) {
    if (o.cb) return `<p class="wo-feat">Comeback: ${esc(o.cb)} This one pays nothing.</p>`;
    if (o.special) return `<p class="wo-feat">Special request: a harder job that pays 50% more. They asked for you because of your stars.</p>`;
    return "";
  }

  /* ------------------------------------------------------------------ each morning */
  function newDay() {
    const s = st(), J = FRG.Jobs.state(), L = list();
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i];
      if (s.dayCount < c.d) continue;
      L.splice(i, 1);
      if (!FRG.JobData.get(c.tpl)) continue;
      J.board.push(FRG.Jobs.makeOrder(c.tpl, c.v, { customer: c.customer, sprite: c.sprite, back: true, cb: c.why }));
      add(-3);
      if (FRG.Phone && FRG.Phone.text) FRG.Phone.text("ainsley", "A comeback is on the desk. The last fix didn't hold. Read the work order: it says what went wrong.", "comeback");
    }
  }
  // a special request: from 4 stars, every 4th day, a job from the next level
  function special(pick) {
    const s = st(), J = FRG.Jobs.state();
    if (stars() < 4 || s.dayCount % 4 || J.specialDay === s.dayCount) return;
    J.specialDay = s.dayCount;
    const t = pick((s.level || 0) + 1);
    if (t) J.board.push(FRG.Jobs.makeOrder(t.id, null, { special: true }));
  }

  return { stars, starsHtml, add, pay, mult, orders, afterJob, note, newDay, special, book, quality, list };
})();
