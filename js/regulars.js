window.FRG = window.FRG || {};

/**
 * FRG.Regulars: townsfolk (FRG.Cast) who bring the same machines back every year, at a fitting time of year.
 *
 *   MACHINES       each regular's machine: owner (a Cast id), name, meter (h or km, start, per year), when it comes in
 *                  (due: [season, day of season]), the service book (parts: life in days and/or hours or km, and the
 *                  job that does it), the other jobs it can need (jobs: [tpl, variant, part?]), seed history, perk.
 *   newDay()       (FRG.Game) texts the owner's "it's coming in" two days ahead, then puts the work order on the board.
 *                  A job done badly (guessed, or a poor repair) comes back a few days later and pays nothing (the shop fixes its own mistake).
 *   finish(o, a, pay)   (FRG.Jobs) writes the service history; returns the pay, a tip and lines for the "Job done" box.
 *   historyHtml(o), boardLine(o)   the history on the work order: what was done, when, how well, at what hours or km.
 *   visit(id), clear(id), list()   for the tester.
 *
 * Which job comes in: a part past its life in the service book first (time or hours/km). Otherwise any job the
 * machine can need, except one whose part was done well and is still inside its life. Templates over the
 * player's level are left out; if nothing fits, the machine skips that visit.
 * Friendship: a regular's job counts like any job (+8, FRG.Cast.jobDone); done well, +4 more. From 2 hearts a
 * good job earns a tip; from 3 hearts, once a year, their perk (a lead on a flip, a spare part, a part at cost).
 * Saved in state.machines[id]: { hist: [{ d, what, q, use, tpl, v, back }], parts: { key: { d, use, q } }, done: [keys],
 *   plan, back: { d, tpl, v }, perkYear }, and state.regulars: { atCost }.
 * A year is 4 seasons of 14 days (FRG.Game). Draft content: names, texts and intervals are for the teacher to review.
 */
FRG.Regulars = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, D = () => FRG.JobData;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SEASONS = ["Autumn", "Winter", "Spring", "Summer"], SD = 14, YEAR = 56;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const rnd = (n) => { const x = Math.sin(n * 78.233) * 43758.5453; return x - Math.floor(x); };

  const MACHINES = {
    remyOutboard: {
      owner: "doucette", name: "Remy's outboard", what: "25 hp two-stroke outboard", machine: "outboard",
      unit: "h", start: 380, perYear: 110, due: [["Spring", 3]],
      ask: (day) => `The outboard's coming out of the shed ${day}. Can you look at it first?`,
      parts: { impeller: { name: "Water pump impeller", days: 168, use: 300, job: ["outboardSpring", "A"] },
        seal: { name: "Gear oil", use: 100 } },
      jobs: [["outboardSpring", "B", "seal"], ["outboardHot", "A"], ["outboardHot", "B", "impeller"]],
      seed: [[-112, "New water pump impeller", "impeller"], [-60, "Changed the gear oil", "seal"]],
      perk: { kind: "flip", flip: "outboard", price: 30, say: "My cousin has an old outboard he wants gone. $30 and it's yours. Fix it up and sell it in the spring." }
    },
    gailTractor: {
      owner: "coldwell", name: "Gail's tractor", what: "diesel farm tractor", machine: "tractor",
      unit: "h", start: 2400, perYear: 300, due: [["Summer", 4]],
      ask: (day) => `Haying starts ${day}. Can the tractor come in first? I can't lose a day in the field.`,
      parts: { clutch: { name: "Clutch cable and free play", use: 600, job: ["tractorDrive", "A"] } },
      jobs: [["tractorDrive", "B"]],
      seed: [[-60, "New clutch cable, free play set", "clutch"]],
      perk: { kind: "part", part: "shearPin", n: 3, say: "Here, I bought too many shear pins. Keep them on your shelf." }
    },
    gailSplitter: {
      owner: "coldwell", name: "Gail's log splitter", what: "gas log splitter", machine: "splitter",
      unit: "h", start: 140, perYear: 30, due: [["Autumn", 9]],
      ask: (day) => `Wood season. The log splitter comes in ${day}, if that's OK.`,
      parts: { hose: { name: "Hydraulic hoses", days: 280, job: ["splitterWeak", "B"] } },
      jobs: [["splitterWeak", "A"]],
      seed: [[-150, "New hydraulic hose", "hose"]]
    },
    jordanCar: {
      owner: "pyke", name: "Jordan's car", what: "small car, 15 years old", machine: "car", sprite: "carRed",
      unit: "km", start: 151000, perYear: 12000, due: [["Autumn", 4], ["Spring", 6]],
      ask: (day) => `Can I bring my car in ${day}? It's time for its check. I think.`,
      parts: { oil: { name: "Engine oil and filter", use: 8000, days: 56, job: ["serviceCheck", "A"] },
        pads: { name: "Front brake pads", use: 40000, job: ["brakePads", "A"] } },
      jobs: [["deadBattery", "A"], ["deadBattery", "B"], ["lightOut", "A"], ["lightOut", "B"], ["misfire", "A"], ["misfire", "B"], ["spongyBrakes", "A"]],
      seed: [[-200, "New front brake pads", "pads"], [-30, "Changed the oil and filter", "oil"]],
      perk: { kind: "cash", cash: 20, say: "I did a summer of blueberries again. Here's a little extra. You keep my car alive." }
    },
    rosieSnow: {
      owner: "rosie", name: "Rosie's snowblower", what: "two-stage snowblower", machine: "snowblower",
      unit: "h", start: 60, perYear: 25, due: [["Autumn", 12]],
      ask: (day) => `Snow's coming. Can the diner's snowblower come in ${day}? I have to clear the lot by six.`,
      parts: { belt: { name: "Drive belt", days: 168, job: ["snowblowerFall", "C"] } },
      jobs: [["snowblowerFall", "A"], ["snowblowerFall", "B"]],
      seed: [[-150, "New drive belt", "belt"], [-24, "Put away for the summer. Gas left in the tank.", null]],
      perk: { kind: "cash", cash: 15, say: "The fire crew left a big tip this morning. I'm passing some on. You earned it." }
    },
    rosieMower: {
      owner: "rosie", name: "Rosie's lawn mower", what: "push mower", machine: "mower",
      unit: "h", start: 90, perYear: 20, due: [["Summer", 2]],
      ask: (day) => `The grass behind the diner is a jungle. Can the mower come in ${day}?`,
      parts: { plug: { name: "Spark plug", days: 56, use: 25, job: ["mowerNoStart", "A"] }, air: { name: "Air filter", days: 56, use: 25, job: ["mowerRough", "A"] } },
      jobs: [["mowerNoStart", "B"], ["mowerRough", "B"], ["pullCord", "A"], ["pullCord", "B"]],
      seed: [[-40, "New spark plug and air filter", "plug"], [-40, "", "air"]]
    },
    barbVan: {
      owner: "melanson", name: "Barb's minivan", what: "family minivan", machine: "car", sprite: "vanMaroon",
      unit: "km", start: 128000, perYear: 22000, due: [["Winter", 3]],
      ask: (day) => `Before the roads get bad: can my van come in ${day}? I drive the grandkids in it.`,
      parts: { timing: { name: "Timing belt", use: 150000, job: ["serviceCheck", "B"] } },
      jobs: [["overheat", "A"], ["overheat", "B"], ["spongyBrakes", "A"], ["spongyBrakes", "B"], ["batteryLight", "A"], ["batteryLight", "B"]],
      seed: [[-560, "Bought new. Factory timing belt.", "timing", 0]],
      perk: { kind: "flip", flip: "snowblower", price: 35, say: "My neighbour's snowblower died. He'd sell it cheap: $35. You could fix it and flip it." }
    },
    dotVan: {
      owner: "dot", name: "Dot's parts van", what: "delivery van", machine: "car", sprite: "carWhite",
      unit: "km", start: 210000, perYear: 30000, due: [["Winter", 8], ["Summer", 8]],
      ask: (day) => `The parts van needs its turn ${day}. I'll bring it over myself.`,
      parts: { pads: { name: "Front brake pads", use: 40000, job: ["brakePads", "B"] } },
      jobs: [["lightOut", "A"], ["lightOut", "B"], ["deadBattery", "B"], ["misfire", "B"], ["batteryLight", "B"], ["noCrank", "A"]],
      seed: [[-40, "New front brake pads", "pads"]],
      perk: { kind: "atCost", n: 2, say: "You look after my van, I look after you. Your next two parts are at my cost." }
    }
  };
  const BOOK_WINDOW = 7;   // a visit can still be booked up to a week after its day (an old save, or a busy week)

  /* ------------------------------------------------------------------ time and meters */
  const year = (d) => Math.floor((d - 1) / YEAR);
  const seasonOf = (d) => SEASONS[((Math.floor((d - 1) / SD) % 4) + 4) % 4];
  const dueDay = (y, due) => y * YEAR + SEASONS.indexOf(due[0]) * SD + due[1];
  const useAt = (M, d) => { const u = M.start + (M.perYear * (d - 1)) / YEAR; return M.unit === "km" ? Math.max(0, Math.round(u / 100) * 100) : Math.max(0, Math.round(u)); };
  const fmtUse = (M, u) => (M.unit === "km" ? `${String(u).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} km` : `${u} h`);
  const WEEKDAY = (d) => FRG.Cast.DAYS[(d - 1) % 7];
  function when(d) {
    const day = st().dayCount, ago = day - d, sea = seasonOf(d).toLowerCase(), same = seasonOf(d) === seasonOf(day);
    if (ago <= 0) return "Today";
    if (ago < SD && same) return `Earlier this ${sea}`;
    if (ago < YEAR || (same && ago < YEAR + SD)) return `Last ${sea}`;
    const y = Math.round(ago / YEAR);
    return `${cap(sea)}, ${y <= 1 ? "a year" : y + " years"} ago`;
  }
  function interval(P, M) {
    const bits = [];
    if (P.days) bits.push(P.days % YEAR === 0 ? `${P.days / YEAR === 1 ? "every year" : `every ${P.days / YEAR} years`}` : `every ${Math.round(P.days / YEAR * 10) / 10} years`);
    if (P.use) bits.push(`every ${fmtUse(M, P.use)}`);
    return bits.join(" or ");
  }

  /* ------------------------------------------------------------------ saved records */
  const S = () => { const s = st(); if (!s.machines || typeof s.machines !== "object") s.machines = {}; if (!s.regulars || typeof s.regulars !== "object") s.regulars = {}; return s; };
  function rec(id) {
    const all = S().machines;
    if (all[id]) return all[id];
    const M = MACHINES[id], r = { hist: [], parts: {}, done: [] };
    // the old shop records: what Mr. Ainsley's books say was done before you came
    (M.seed || []).forEach(([d, what, part, at]) => {
      const day = 1 + d, use = at != null ? at : useAt(M, day);
      if (what) r.hist.push({ d: day, what, q: "old", use });
      if (part) r.parts[part] = { d: day, use, q: "old" };
    });
    return (all[id] = r);
  }
  const ready = () => { const J = FRG.Jobs.state(); return (J.done || 0) >= 1; };   // not before the first job
  const inShop = (id) => { const J = FRG.Jobs.state(); return J.board.some((o) => o.mach === id) || !!(J.active && J.active.mach === id); };
  const levelOk = (tpl) => { const t = D().get(tpl); return !!t && (t.level || 0) <= (st().level || 0); };

  // is a part past its life (or was it done badly)?
  function overdue(id, k) {
    const M = MACHINES[id], P = M.parts[k], r = rec(id).parts[k], d = st().dayCount;
    if (!r) return true;
    if (r.q === "poor") return true;
    return !!((P.days && d - r.d >= P.days) || (P.use && useAt(M, d) - r.use >= P.use));
  }
  // what comes in on this visit: { tpl, v }, or null if nothing fits the player's level
  function choose(id, seed) {
    const M = MACHINES[id];
    for (const k of Object.keys(M.parts)) {
      const P = M.parts[k];
      if (P.job && overdue(id, k) && levelOk(P.job[0])) return { tpl: P.job[0], v: P.job[1], part: k };
    }
    const pool = M.jobs.filter(([tpl, , part]) => levelOk(tpl) && !(part && !overdue(id, part)));
    if (!pool.length) return null;
    const [tpl, v] = pool[Math.floor(rnd(seed) * pool.length) % pool.length];
    return { tpl, v };
  }
  // the part a finished job looks after (so the service book knows when it was done)
  function partFor(M, tpl, v) {
    for (const [k, P] of Object.entries(M.parts)) if (P.job && P.job[0] === tpl && P.job[1] === v) return k;
    const j = M.jobs.find((x) => x[0] === tpl && x[1] === v);
    return j && j[2] ? j[2] : null;
  }

  /* ------------------------------------------------------------------ booking */
  function text(id, msg) { const M = MACHINES[id]; if (FRG.Phone && FRG.Phone.text) FRG.Phone.text(M.owner, msg, "reg_" + id); }
  function book(id, plan, back) {
    const M = MACHINES[id], J = FRG.Jobs.state();
    const o = FRG.Jobs.makeOrder(plan.tpl, plan.v, { customer: M.owner, mach: id, sprite: M.sprite || null, back: !!back });
    J.board.push(o);
    if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh();
    G().objectiveChanged();
    return o;
  }
  // each morning (FRG.Game.newDay): comebacks, texts two days ahead, then the visit
  function newDay() {
    if (!st() || !ready()) return;
    const day = st().dayCount;
    let booked = 0;
    for (const [id, M] of Object.entries(MACHINES)) {
      const r = rec(id);
      if (r.back && day >= r.back.d) {
        if (inShop(id)) continue;
        if (levelOk(r.back.tpl)) {
          book(id, { tpl: r.back.tpl, v: r.back.v }, true);
          text(id, `${M.name.replace(/^\w+'s /, "The ")} is acting up again. Same as before. Can you take another look?`);
          st().rep = Math.max(0, (st().rep || 50) - 3);
          booked++;
        }
        r.back = null;
        continue;
      }
      const y = year(day);
      for (let i = 0; i < M.due.length; i++) for (const yy of [y, y + 1]) {
        const dd = dueDay(yy, M.due[i]), k = yy + ":" + i;
        if (r.done.includes(k) || day < dd - 2 || day > dd + BOOK_WINDOW) continue;
        if (!r.plan || r.plan.k !== k) {
          const plan = choose(id, dd * 13 + i + id.length);
          if (!plan) { r.done.push(k); continue; }
          r.plan = Object.assign({ k }, plan);
          if (day < dd) text(id, M.ask(WEEKDAY(dd)));
        }
        if (day >= dd && !inShop(id) && booked < 1) {
          book(id, r.plan);
          r.done.push(k); if (r.done.length > 8) r.done.shift();
          r.plan = null;
          booked++;
        }
      }
    }
  }
  // the tester: book a visit now (comeback = the last job again)
  function visit(id, back) {
    const r = rec(id), M = MACHINES[id];
    if (inShop(id)) { G().toast(`${M.name} is already in.`); return null; }
    const last = r.hist.filter((h) => h.tpl).slice(-1)[0];
    const plan = back && last ? { tpl: last.tpl, v: last.v } : choose(id, st().dayCount * 7 + id.length);
    if (!plan) { G().toast(`Nothing fits your level for ${M.name}.`); return null; }
    text(id, back ? `${M.name.replace(/^\w+'s /, "The ")} is acting up again. Can you take another look?` : M.ask("today"));
    return book(id, plan, !!back);
  }
  function clear(id) { delete S().machines[id]; }

  /* ------------------------------------------------------------------ the work order */
  const Q_WORDS = { good: "done well", ok: "done", poor: "guessed or rushed", old: "old shop records" };
  function historyHtml(o, closed) {
    if (!o || !o.mach || !MACHINES[o.mach]) return "";
    const M = MACHINES[o.mach], r = rec(o.mach), d = st().dayCount;
    const rows = r.hist.slice(-5).reverse().map((h) => `<li><b>${esc(when(h.d))}</b> (${esc(fmtUse(M, h.use))}): ${esc(h.what)} <span class="item-meta">${esc(Q_WORDS[h.q] || "")}${h.back ? ", came back" : ""}</span></li>`).join("");
    const book = Object.values(M.parts).map((P) => `<li>${esc(P.name)}: ${esc(interval(P, M))}</li>`).join("");
    return `<details class="wo-hist"${closed ? "" : " open"}><summary>Service history: ${esc(M.name)}</summary>
      <p class="item-meta">${esc(cap(M.what))}. ${M.unit === "km" ? "Odometer" : "Hour meter"} today: <b>${esc(fmtUse(M, useAt(M, d)))}</b></p>
      ${o.back ? `<p class="wo-back">Back again: the last job didn't hold.</p>` : ""}
      <ul class="hist-list">${rows || `<li class="item-meta">No records yet.</li>`}</ul>
      ${book ? `<p class="item-meta">The service book says:</p><ul class="hist-list">${book}</ul>` : ""}
    </details>`;
  }
  function boardLine(o) {
    if (!o || !o.mach || !MACHINES[o.mach]) return "";
    const M = MACHINES[o.mach], last = rec(o.mach).hist.slice(-1)[0];
    return `<div class="wo-reg"><span class="tag">Regular</span> ${esc(M.name)}${o.back ? " &middot; <b>back again</b> (no pay)" : ""}${last ? ` &middot; ${esc(when(last.d))}: ${esc(last.what.toLowerCase())}` : ""}</div>`;
  }
  const name = (id) => (MACHINES[id] ? MACHINES[id].name : "");

  /* ------------------------------------------------------------------ finishing a regular's job */
  // a short line for the history, from the write-up answer: "Replaced the impeller"
  function phrase(v) {
    const w = v.writeup || {};
    return cap(String(w.action || "worked on it").replace(/\bit\b/, `the ${w.part || "machine"}`));
  }
  function quality(a) {
    const rs = a.rscore == null ? 1 : a.rscore, tries = (a.tries && a.tries.diagnose) || 1;
    if (a.guessed || rs < 0.5) return "poor";
    return rs >= 0.7 && tries === 1 ? "good" : "ok";
  }
  function finish(o, a, pay) {
    if (!a || !a.mach || !MACHINES[a.mach]) return null;
    const id = a.mach, M = MACHINES[id], r = rec(id), d = st().dayCount, q = quality(a);
    r.hist.push({ d, what: phrase(o.v), q, use: useAt(M, d), tpl: o.tpl, v: o.variant, back: !!a.back });
    if (r.hist.length > 12) r.hist.shift();
    const k = partFor(M, o.tpl, o.variant);
    if (k) r.parts[k] = { d, use: useAt(M, d), q };
    lead = null;
    const lines = [], who = FRG.Cast.PEOPLE[M.owner], first = who ? who.name.replace(/^Chief /, "").split(" ")[0] : "They";
    let out = a.back ? 0 : pay, tip = 0;
    if (a.back) lines.push(`It came back, so you fixed it again for free. Comebacks cost the shop.`);
    // done badly: it comes back in a few days
    if (q === "poor") { r.back = { d: d + 3 + Math.floor(rnd(d + id.length) * 3), tpl: o.tpl, v: o.variant }; lines.push(`The service book says: ${Q_WORDS.poor}. If it isn't right, ${first} will be back.`); }
    else lines.push(`Written in the service book for ${M.name}.`);
    if (q === "good") {
      FRG.Cast.add(M.owner, 4);
      const h = FRG.Cast.hearts(M.owner);
      if (h >= 2) { tip = 5 * h; lines.push(`${first} leaves a $${tip} tip for good work.`); }
      if (h >= 3 && M.perk && r.perkYear !== year(d)) {
        const p = perk(id, M, first);
        if (p) { r.perkYear = year(d); lines.push(p); }
      }
    }
    return { pay: out, tip, html: lines.map((l) => `<p class="item-meta">${l}</p>`).join("") };
  }
  // a regular's thank-you (once a year, from 3 hearts, after good work). Returns the line for the "Job done" box.
  function perk(id, M, first) {
    const P = M.perk, s = st(), say = `${esc(first)}: "${esc(P.say)}"`;
    if (P.kind === "cash") { s.cash += P.cash; return `${say} (+$${P.cash})`; }
    if (P.kind === "part") { const inv = s.inv || (s.inv = {}); inv[P.part] = (inv[P.part] || 0) + P.n; return `${say} (${P.n} x ${esc(D().PARTS[P.part].name)} on your shelf)`; }
    if (P.kind === "atCost") { S().regulars.atCost = (S().regulars.atCost || 0) + P.n; return `${say} (next ${P.n} parts at Bayside: 30% off)`; }
    if (P.kind === "flip" && FRG.Flip) {
      const f = s.flip || (s.flip = {});
      if (f.p) return "";
      lead = { kind: P.flip, price: P.price };
      return `${say} <button class="btn btn-sm" id="reg-lead">Buy it for $${P.price}</button>`;
    }
    return "";
  }
  // the "Job done" box is open: wire up the flip lead's button (FRG.Jobs)
  let lead = null;
  function bind() {
    const b = document.getElementById("reg-lead"), L = lead;
    lead = null;
    if (!b || !L) return;
    b.onclick = () => {
      const s = st(), f = s.flip || (s.flip = {});
      if (f.p) { G().toast("Your workbench already has a project on it."); return; }
      if (s.cash < L.price) { G().toast(`You need $${L.price}.`); return; }
      s.cash -= L.price;
      f.p = { kind: L.kind, fault: Math.floor(rnd(s.dayCount) * 2), paid: L.price, scores: [], stage: "bought" };
      b.disabled = true; b.textContent = "Bought";
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast("It's on your workbench in the garage. Work on it after 5 pm.", "good");
      G().objectiveChanged();
    };
  }
  // Dot's "part at cost": Bayside's price for the next parts (FRG.Places)
  function partPrice(off) { return (S().regulars.atCost || 0) > 0 ? Math.min(off, 0.7) : off; }
  function usePartPrice() { const R = S().regulars; if (R.atCost > 0) R.atCost -= 1; }

  /* ------------------------------------------------------------------ for the tester and the logbook */
  function list() {
    const d = st().dayCount;
    return Object.entries(MACHINES).map(([id, M]) => {
      const r = rec(id), y = year(d);
      const next = M.due.map((due) => { const a = dueDay(y, due); return a + BOOK_WINDOW >= d ? a : dueDay(y + 1, due); }).sort((a, b) => a - b)[0];
      return { id, name: M.name, owner: M.owner, unit: M.unit, use: fmtUse(M, useAt(M, d)), next, nextText: `${seasonOf(next)}, day ${(next - 1) % SD + 1} (${WEEKDAY(next)})`,
        hist: r.hist, back: r.back, inShop: inShop(id), due: Object.keys(M.parts).filter((k) => overdue(id, k)).map((k) => M.parts[k].name) };
    });
  }

  return { MACHINES, newDay, finish, bind, historyHtml, boardLine, name, visit, clear, list, rec, choose, useAt, when, partPrice, usePartPrice, quality };
})();
