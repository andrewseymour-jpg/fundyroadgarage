window.FRG = window.FRG || {};

/**
 * FRG.Rewards: small rewards that keep a player coming back without a grind (no streaks, nothing lost by stopping).
 *
 *   Next up (nextUp()): the "Job done" box shows the one or two goals closest to done, each with a bar: the training
 *     block (jobs left at this level), the next shop upgrade (money left), the next skill-wall tier, a collection-book
 *     section, the next milestone.
 *   Surprises (afterJob()): after a clean, tested job a happy customer sometimes leaves something: a thank-you card (pinned
 *     on the board in the office), a slice of pie (energy), a tip, or a spare part for the shelf. The chance grows with
 *     each clean job since the last one, so one comes along every few good jobs.
 *   Milestones: the first job (a framed dollar), 10, 25, 50 and 100 jobs. Each goes on the thank-you board for good,
 *     with a little money or reputation.
 *   The thank-you board stands on the office partition (decor(), spot "thanks" in map-garage.js).
 *
 *   afterJob(o, a, done), nextUp(), decor(), open(), state()
 * Saved in state.rewards: { cards: [{ who, line, d }], miles: { id: day }, since } (default {} in freshState()).
 */
FRG.Rewards = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function state() {
    const s = st();
    if (!s.rewards || typeof s.rewards !== "object") s.rewards = {};
    const r = s.rewards;
    if (!Array.isArray(r.cards)) r.cards = [];
    if (!r.miles || typeof r.miles !== "object") r.miles = {};
    if (typeof r.since !== "number") r.since = 0;
    return r;
  }

  const MILES = [
    { n: 1, id: "dollar", name: "The first dollar", text: "Mr. Ainsley frames the first dollar the shop made. It goes on the board in the office." },
    { n: 10, id: "m10", name: "10 jobs", text: "Ten jobs! Rosie sends a box of donuts over from the diner. A photo of the shop goes on the board.", cash: 20 },
    { n: 25, id: "m25", name: "25 jobs", text: "25 jobs. The town paper prints a story about the garage. Mr. Ainsley pins it up.", cash: 40, rep: 2 },
    { n: 50, id: "m50", name: "50 jobs", text: "50 jobs. The town gives the shop a plaque: Business of the Month.", cash: 75, rep: 3 },
    { n: 100, id: "m100", name: "100 jobs", text: "100 jobs. A brass plaque: Fundy Road Garage, 100 jobs done right.", cash: 150, rep: 3 }
  ];
  const LINES = ["Thank you! It runs like new.", "You explained it so I understood. Thanks!", "Best garage on the shore.", "Fixed right the first time. Thank you!",
    "My kids say thanks too.", "I'll tell all my friends.", "You saved me a lot of money.", "Thanks for being honest with me.", "It starts every time now. Thank you!",
    "Quick, careful work. Thank you."];

  /* ------------------------------------------------------------------ after a job */
  function afterJob(o, a, done) {
    const s = st(), r = state(), out = [];
    // milestones
    for (const m of MILES) {
      if (done < m.n || r.miles[m.id]) continue;
      r.miles[m.id] = s.dayCount;
      if (m.cash) s.cash += m.cash;
      if (m.rep && FRG.Rep) FRG.Rep.add(m.rep);
      out.push(`<p class="levelup">${esc(m.text)}${m.cash ? ` +$${m.cash}.` : ""}</p>`);
    }
    // a surprise from a happy customer: only after a clean, tested job (not a comeback)
    const q = FRG.Rep ? FRG.Rep.quality(a) : "good", hinted = Object.keys(o.hints || {}).length > 0;
    if (q === "good" && !hinted && !a.back && !a.guessed) {
      r.since += 1;
      const chance = 0.1 + 0.08 * r.since, roll = Math.random();
      if (roll < chance) {
        r.since = 0;
        const who = (o.cust && o.cust.name) || "The customer", w = who.split(" ");
        const first = /^(Chief|Dr\.?|Mr\.?|Mrs\.?|Ms\.?|Rev\.?|Captain)$/.test(w[0]) && w.length > 2 ? w[0] + " " + w[w.length - 1] : w[0];
        const pick = Math.random(), cheap = Object.entries(FRG.JobData.PARTS).filter(([, p]) => p.cost <= 15);
        if (pick < 0.4 && r.cards.length < 40) {
          const line = LINES[(r.cards.length * 7 + s.dayCount) % LINES.length];
          r.cards.push({ who, line, d: s.dayCount });
          out.push(`<p class="wo-feat">${esc(first)} left a thank-you card: "${esc(line)}" It's on the board in the office.</p>`);
        } else if (pick < 0.62) {
          const tip = 5 + Math.floor(Math.random() * 3) * 5;
          s.cash += tip;
          out.push(`<p class="wo-feat">${esc(first)} is so happy they leave an extra $${tip} tip.</p>`);
        } else if (pick < 0.82 || !cheap.length) {
          s.energy = Math.min(100, (s.energy || 0) + 30);
          out.push(`<p class="wo-feat">${esc(first)} brought you a slice of homemade pie. Energy +30.</p>`);
        } else {
          const [id, p] = cheap[Math.floor(Math.random() * cheap.length)];
          const inv = s.inv || (s.inv = {}); inv[id] = (inv[id] || 0) + 1;
          if (FRG.Book) FRG.Book.saw("p:" + id);
          out.push(`<p class="wo-feat">${esc(first)} had a spare ${esc(p.name.toLowerCase())} and left it for your shelf.</p>`);
        }
        if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh();
      }
    }
    return out.join("");
  }

  /* ------------------------------------------------------------------ next up */
  function goals() {
    const s = st(), out = [];
    const done = FRG.Jobs ? FRG.Jobs.state().done || 0 : 0;
    // the training block
    if ((s.level || 0) < 5) {
      if (s.blockDue) out.push({ f: 1, text: "Your training block is ready. Take the bus to the trades college." });
      else {
        const need = [3, 10, 15, 20, 20][s.level || 0], left = G().jobsToNext();
        if (left > 0) out.push({ f: (need - left) / need, text: `${left} more ${left === 1 ? "job" : "jobs"} to your next training block.` });
      }
    }
    // the next upgrade
    if (FRG.Upgrades) {
      const u = FRG.Upgrades.LIST.find((x) => !FRG.Upgrades.has(x.id));
      if (u) out.push(s.cash >= u.cost ? { f: 0.99, text: `You can buy the ${u.name} now (Shop plans board).` }
        : { f: Math.max(0, s.cash) / u.cost, text: `$${Math.ceil(u.cost - s.cash)} more for the ${u.name}.` });
    }
    // the skill wall: the system closest to its next tier
    if (FRG.Skills && FRG.Grades) {
      let best = null;
      for (const y of FRG.Grades.SYSTEMS) {
        const inf = FRG.Skills.info(y.id);
        if (!inf || !inf.next || !inf.count) continue;
        const n = FRG.Grades.TIERS[inf.tier || 0] ? FRG.Grades.TIERS[inf.tier || 0].n : 2, f = (n - inf.next.left) / n;
        if (!best || f > best.f) best = { f, text: `Skill wall: ${FRG.Grades.skillNext(inf, y)}` };
      }
      if (best) out.push(best);
    }
    // the collection book
    if (FRG.Book) {
      const c = FRG.Book.counts(), names = { m: "machines", p: "parts", f: "faults" };
      let best = null;
      for (const [k, v] of Object.entries(c)) { if (!v.of || v.got >= v.of) continue; const f = v.got / v.of; if (!best || f > best.f) best = { f, text: `Collection book: ${v.of - v.got} more ${names[k] || k} for a $${FRG.Book.REWARD} bonus.` }; }
      if (best) out.push(best);
    }
    // the next milestone
    const m = MILES.find((x) => done < x.n);
    if (m && m.n > 1) out.push({ f: done / m.n, text: `${m.n - done} more jobs to the ${m.n}-job milestone.` });
    return out;
  }
  function nextUp() {
    const g = goals().sort((a, b) => b.f - a.f).slice(0, 2);
    if (!g.length) return "";
    const bar = (f) => `<span class="nu-bar"><span style="width:${Math.round(Math.min(1, f) * 100)}%"></span></span>`;
    return `<div class="next-up"><b>Next up</b>${g.map((x) => `<div class="nu-row">${bar(x.f)}<span>${esc(x.text)}</span></div>`).join("")}</div>`;
  }

  /* ------------------------------------------------------------------ the thank-you board */
  const I = FRG.Iso, A = FRG.Art;
  function boardKey() { const r = state(); return `thanks_${Math.min(r.cards.length, 18)}_${MILES.map((m) => (r.miles[m.id] ? 1 : 0)).join("")}`; }
  function boardSprite() {
    const key = boardKey(), r = state();
    if (!A.MAKERS[key]) {
      const n = Math.min(r.cards.length, 18), got = MILES.map((m) => !!r.miles[m.id]);
      A.MAKERS[key] = () => I.sprite(0.1, 1.1, 60, (c, P) => {
        I.box(c, P, 0, 0.05, 20, 0.06, 0.06, 36, "#6b4a2a"); I.box(c, P, 0, 0.99, 20, 0.06, 0.06, 36, "#6b4a2a");
        I.wallR(c, P, 0.07, 0, 1.1, 30, 56, "#8a6a40");
        I.wallR(c, P, 0.072, 0.04, 1.06, 32, 54, "#c9a46a");                 // cork
        // the framed first dollar, top left, and the milestone pieces along the top
        if (got[0]) { I.wallR(c, P, 0.074, 0.08, 0.32, 45, 52.5, "#3a2a14"); I.wallR(c, P, 0.076, 0.1, 0.3, 46, 51.5, "#9fbf8a"); }
        const COL = ["#f4efe4", "#e9e2d0", "#b98a52", "#c9ced3", "#e0b23b"];
        for (let k = 1; k < MILES.length; k++) if (got[k]) I.wallR(c, P, 0.074, 0.36 + (k - 1) * 0.17, 0.5 + (k - 1) * 0.17, 45.5, 52, COL[k]);
        // the cards, pinned in rows
        const CARD = ["#f4efe4", "#f6d58e", "#9fc6d6", "#f2b8a8", "#cfe3b8"];
        for (let i = 0; i < n; i++) {
          const col = i % 6, row = Math.floor(i / 6), y = 0.1 + col * 0.155 + (row % 2) * 0.04, z = 41 - row * 4.2 + ((i * 7) % 3) * 0.4;
          I.wallR(c, P, 0.078, y, y + 0.12, z - 3.2, z, CARD[(i * 3) % CARD.length]);
          const [px, py] = P(0.08, y + 0.06, z - 0.4); c.fillStyle = "#c8553d"; c.fillRect(px - 0.5, py - 0.5, 1.5, 1.5);
        }
      }, { noShadow: true });
    }
    return key;
  }
  function decor() { return [{ sprite: boardSprite(), x: 9.25, y: 4.7, w: 0.1, d: 1.1, block: false }]; }
  function open() {
    const r = state();
    const miles = MILES.filter((m) => r.miles[m.id]);
    const cards = r.cards.slice().reverse();
    G().openModal("Thank-you board", `
      ${miles.length ? `<p><b>On the board:</b> ${miles.map((m) => esc(m.name)).join(", ")}.</p>` : "<p>An empty cork board. Mr. Ainsley: \"Do good work and it fills up.\"</p>"}
      ${cards.length ? cards.slice(0, 12).map((k) => `<div class="shop-row"><div><b>${esc(k.who)}</b><div class="item-meta">"${esc(k.line)}" (day ${k.d})</div></div></div>`).join("") : `<p class="item-meta">Happy customers sometimes leave a thank-you card after a clean, tested job.</p>`}
      ${cards.length > 12 ? `<p class="item-meta">And ${cards.length - 12} more cards.</p>` : ""}
      <div class="dialog-actions"><button class="btn btn-primary" id="tb-ok">Close</button></div>`);
    $("tb-ok").onclick = G().closeModal;
  }

  return { afterJob, nextUp, goals, decor, open, state, MILES };
})();
