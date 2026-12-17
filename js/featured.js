window.FRG = window.FRG || {};

/**
 * FRG.Featured: the featured work order of the day. Each morning (after the first job) one new order on the desk
 * is marked as today's job, with a twist that fits it and a bonus:
 *   rush     finish by a set hour today for the bonus (late still pays the normal amount)
 *   mystery  the complaint is vague: at least 2 tests before you decide (one extra test is free in the score)
 *   second   "the last shop couldn't fix it": a harder variant (only: "second", js/jobs-twists.js)
 *   old      an old machine with a classic fault (only: "old", js/jobs-twists.js)
 * Every twist also adds a little friendship with the customer and reputation. No streaks: a day you skip just
 * has no featured job; yesterday's untaken one leaves the desk when today's comes in. A featured job in bay 1
 * keeps its twist until it's done.
 *   morning()        pick today's job (called from FRG.Jobs.refill(); once per game day, stable once picked)
 *   force(twist)     the tester: replace today's job with one of that twist
 *   complaint(f), tag(o), badge(o), note(o), minTests(o), finish(a), hud(), phoneText()
 * Saved in state.featured: { day, wo, twist, tpl, done }. The order itself carries feat, featDay and due (rush).
 */
FRG.Featured = (function () {
  const st = () => FRG.Game.state, D = FRG.JobData;
  const TWISTS = {
    rush: { name: "Rush job", frac: 0.5 },
    mystery: { name: "Mystery job", frac: 0.5 },
    second: { name: "Second opinion", frac: 0.6 },
    old: { name: "Old-timer", frac: 0.5 }
  };
  const rnd = (n) => { const x = Math.sin(n * 78.233 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const F = () => { const s = st(); if (!s.featured || typeof s.featured !== "object") s.featured = {}; return s.featured; };
  const hourText = (h) => `${(h % 12) || 12} ${h < 12 ? "AM" : "PM"}`;
  const thing = (t) => t.thing || (t.machine === "car" ? "car" : t.machine);

  // can this template take this twist?
  function fits(t, twist) {
    const normal = t.variants.filter((v) => !v.only);
    if (twist === "rush") return normal.length > 0;
    if (twist === "second" || twist === "old") return t.variants.some((v) => v.only === twist);
    // mystery: two or more causes, and a test that finds each one
    const causes = [...new Set(normal.map((v) => v.cause))];
    return causes.length >= 2 && causes.every((c) => t.tests.some((x) => x.finds && x.finds.includes(c)));
  }

  function bonusFor(o) {
    const t = D.get(o.tpl), T = TWISTS[o.feat];
    return t && T ? Math.max(10, Math.round((t.pay * T.frac) / 5) * 5) : 0;
  }

  function make(tplId, twist, seed) {
    const t = D.get(tplId), s = st();
    const special = t.variants.filter((v) => v.only === twist);
    const vid = special.length ? special[Math.floor(rnd(seed + 3) * special.length)].id : null;
    const o = FRG.Jobs.makeOrder(tplId, vid);
    o.feat = twist; o.featDay = s.dayCount;
    if (twist === "rush") o.due = 13 + Math.floor(rnd(seed + 5) * 3);   // 1, 2 or 3 PM
    return o;
  }

  // put a featured order on the desk for today; yesterday's untaken one leaves
  function place(o) {
    const J = FRG.Jobs.state(), f = F();
    J.board = J.board.filter((x) => !x.feat);
    J.board.unshift(o);
    Object.assign(f, { day: st().dayCount, wo: o.id, twist: o.feat, tpl: o.tpl, done: false });
  }

  function candidates(twist) {
    const s = st(), J = FRG.Jobs.state();
    const busy = J.board.filter((o) => !o.feat).map((o) => o.tpl).concat(J.active ? [J.active.tpl] : []);
    return D.TEMPLATES.filter((t) => (t.level || 0) <= (s.level || 0) && !busy.includes(t.id) && t.customers.length && fits(t, twist));
  }

  function morning() {
    const s = st(), J = FRG.Jobs.state(), f = F();
    if (f.day === s.dayCount) return;
    if (!J.done) return;   // the first job is the tutorial
    const seed = s.dayCount * 131 + (s.level || 0) * 17;
    const order = Object.keys(TWISTS);
    // start with a twist picked from the day, then try the others if no job fits it
    const first = Math.floor(rnd(seed) * order.length);
    for (let k = 0; k < order.length; k++) {
      const twist = order[(first + k) % order.length], list = candidates(twist);
      if (!list.length) continue;
      const t = list[Math.floor(rnd(seed + 1) * list.length)];
      place(make(t.id, twist, seed));
      return;
    }
    f.day = s.dayCount;   // nothing fits today (very rare): no featured job
  }

  // the tester: a featured job with this twist, now
  function force(twist, tplId) {
    const s = st(), seed = s.dayCount * 131 + Math.floor(Math.random() * 1000);
    const list = tplId ? [D.get(tplId)] : candidates(twist);
    if (!list.length || !list[0]) return null;
    const t = list[Math.floor(Math.random() * list.length)];
    if (!fits(t, twist)) return null;
    const o = make(t.id, twist, seed);
    place(o);
    return o;
  }

  const isToday = (o) => !!o && !!o.feat;
  const tag = (o) => (o && TWISTS[o.feat] ? TWISTS[o.feat].name : "");

  // what the customer says
  function complaint(f) {
    if (f.feat === "mystery") return `Something's not right with my ${thing(f.t)}. I can't really say what. Can you find out?`;
    return f.v.said || f.t.complaint(f.v);
  }
  // one line on the desk card: the twist and the bonus
  function badge(o) {
    const b = bonusFor(o);
    if (o.feat === "rush") return `Rush job: done by ${hourText(o.due)} today for a $${b} bonus.`;
    if (o.feat === "mystery") return `Mystery job: test well to find it. Bonus $${b}.`;
    if (o.feat === "second") return `Second opinion: the last shop couldn't fix it. Bonus $${b}.`;
    if (o.feat === "old") return `Old-timer: an old machine. Bonus $${b}.`;
    return "";
  }
  // under the complaint, on the work order
  function note(o) {
    if (o.feat === "rush") return `Rush job. Finish by ${hourText(o.due)} for the bonus.`;
    if (o.feat === "mystery") return "Mystery job. The customer can't say much. Run at least 2 tests before you decide.";
    if (o.feat === "second") return "Second opinion. The last shop already tried. Don't trust their guess: test it yourself.";
    if (o.feat === "old") return `Old-timer. This one was built in ${o.v.old || "the old days"}. Old machines have classic faults.`;
    return "";
  }
  const minTests = (o) => (o && o.feat === "mystery" ? 2 : 1);
  const freeTests = (o) => (o && o.feat === "mystery" ? 1 : 0);

  // at the end of the job: the bonus, a little friendship and reputation. Returns { cash, text } or null.
  function finish(a) {
    if (!a || !a.feat) return null;
    const s = st(), f = F(), b = bonusFor(a);
    if (f.wo === a.id) f.done = true;
    let cash = b, text = `${TWISTS[a.feat].name} bonus: $${b}.`;
    if (a.feat === "rush" && !(s.dayCount === a.featDay && s.timeMin / 60 < a.due)) { cash = 0; text = "Not in time for the rush bonus, but it still pays the normal amount."; }
    if (!a.guessed && a.rscore != null && a.rscore < 0.5) { cash = 0; text = `No ${TWISTS[a.feat].name.toLowerCase()} bonus: the repair had too many wrong clicks.`; }
    if (a.guessed) { cash = 0; text = a.feat === "mystery" ? "No mystery bonus: your tests didn't show the fault." : `No ${TWISTS[a.feat].name.toLowerCase()} bonus: the fix was a guess.`; }
    if (cash) {
      if (FRG.Cast) FRG.Cast.add(a.customer, 4);
      s.rep = Math.max(0, Math.min(100, (s.rep || 50) + 1));
    }
    return { cash, text };
  }

  // the featured order today, on the desk or in bay 1
  function todayOrder() {
    const s = st(), f = F(), J = FRG.Jobs.state();
    if (f.day !== s.dayCount || f.done || !f.wo) return null;
    if (J.active && J.active.id === f.wo) return J.active;
    return J.board.find((o) => o.id === f.wo) || null;
  }
  function hud() {
    const o = todayOrder(); if (!o) return "";
    const t = D.get(o.tpl), late = o.feat === "rush" && st().timeMin / 60 >= o.due;
    return `Today's job: ${tag(o)}, ${t.title}${o.feat === "rush" ? (late ? " (time's up)" : ` by ${hourText(o.due)}`) : ""}`;
  }
  function phoneText() {
    const o = todayOrder(); if (!o) return "";
    const f = FRG.Jobs.full(o), b = bonusFor(o);
    const why = { rush: `It's a rush. Finish by ${hourText(o.due)}.`, mystery: "They can't say what's wrong. Test well.",
      second: "The last shop couldn't fix it.", old: `It's an old one, from ${f.v.old}.` }[o.feat];
    return `Today's job is on the desk: ${f.title}, for ${f.cust.name}. ${why} Bonus $${b}.`;
  }

  return { TWISTS, morning, force, fits, complaint, tag, badge, note, minTests, freeTests, finish, hud, phoneText, todayOrder, bonusFor, isToday, state: F };
})();
