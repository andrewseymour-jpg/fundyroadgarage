window.FRG = window.FRG || {};

/**
 * FRG.Jobs: work orders. The board on the garage desk, the job in bay 1, and the six steps of every job:
 *   1 Complaint  2 Think (what could cause it)  3 Test (with shop tools; each costs shop time)
 *   4 Diagnose + Repair (a short minigame)  5 Write-up (3C sentence builder)  6 Customer question
 * Each step records evidence for its outcome (FRG.Grades). Mistakes cost a little time, never progress.
 *
 * Help by level: Helper and Level 1 see the mentor's tip at every step; from Level 2 the tip is behind the
 * Hint button. Using Hint marks that step as hinted (75% credit).
 *
 *   current()          the job in bay 1 (merged with its template), or null
 *   openBoard()        the work order board
 *   work()             open the job in bay 1 at the step it's on
 *   refill()           top up the board (each morning); the job balancer favours the weakest outcomes
 *   orderGame(el, steps, onDone), questionGame(el, q, onDone)   minigames, reused by the bike rebuild
 */
FRG.Jobs = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, D = FRG.JobData;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (id) => document.getElementById(id);
  const MENTOR = "Mr. Ainsley";
  const STEPS = ["complaint", "think", "test", "diagnose", "repair", "writeup", "question"];
  const STEP_NAMES = ["Complaint", "Think", "Test", "Diagnose", "Repair", "Write-up", "Question"];
  // which Think option matches each cause
  const THINK_FOR = { plug: "spark", fuel: "fuel", pads: "pads", drained: "battery", corroded: "cables" };

  function jobsState() {
    const s = st();
    if (!s.jobs) s.jobs = { board: [], active: null, seq: 0, done: 0 };
    return s.jobs;
  }
  // a small seeded random so a job's details are stable once made
  const rnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const pick = (arr, n) => arr[Math.floor(rnd(n) * arr.length) % arr.length];
  function shuffled(arr, seed) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(seed + i) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ------------------------------------------------------------------ the board */
  // extra: fields that override the usual ones (a regular's machine: { customer, mach, sprite, back }, see FRG.Regulars)
  function makeOrder(tplId, variantId, extra) {
    const J = jobsState();
    const n = ++J.seq + st().dayCount * 31;
    const t = D.get(tplId);
    // variants marked only (second opinion, old-timer) come up only as a featured job (FRG.Featured)
    const v = variantId ? t.variants.find((x) => x.id === variantId) : pick(t.variants.filter((x) => !x.only), n);
    const order = { id: "WO" + (100 + J.seq), tpl: t.id, variant: v.id, customer: pick(t.customers, n + 3), sprite: t.sprites ? pick(t.sprites, n + 5) : null, step: "complaint", think: [], tests: [], hints: {}, tries: {}, day: st().dayCount };
    if (extra) for (const k of Object.keys(extra)) if (extra[k] != null) order[k] = extra[k];
    return order;
  }
  // the job balancer: templates whose outcomes have the least evidence come up most
  // lvl: pick from this level instead of the player's (a special request, FRG.Rep)
  function chooseTemplate(exclude, lvl) {
    const s = st(), at = lvl == null ? (s.level || 0) : lvl;
    const ev = s.evidence || {}, focus = FRG.Grades.settings().focus;
    let best = null, bestScore = -1e9;
    // variety: the last few jobs you did are less likely to come straight back
    const recent = (s.log || []).slice(-4).map((l) => l.tpl).filter(Boolean);
    D.TEMPLATES.forEach((t, i) => {
      if (exclude.includes(t.id) || (t.level || 0) - (FRG.Skills ? FRG.Skills.early(t.id) : 0) > at || (lvl != null && (t.level || 0) !== lvl)) return;
      const tags = Object.values(t.tags).concat(t.variants.map((v) => v.question.outcome));
      const n = tags.reduce((a, o) => a + (ev[o] ? ev[o].n : 0), 0) / tags.length;
      const avg = tags.reduce((a, o) => a + (ev[o] ? ev[o].avg : 0), 0) / tags.length;
      // the teacher's unit focus adds weight on top
      const inFocus = focus.length ? tags.filter((o) => focus.includes(FRG.Grades.area(o))).length / tags.length : 0;
      const score = -n * 0.6 - avg * 2 + rnd(s.dayCount * 7 + i) * 1.5 + inFocus * 3 - recent.filter((r) => r === t.id).length * 1.5;
      if (score > bestScore) { bestScore = score; best = t; }
    });
    return lvl != null ? best : best || D.TEMPLATES[0];
  }
  function refill() {
    const J = jobsState(), s = st();
    // reputation and the shop computer change how many orders come in (FRG.Rep, FRG.Upgrades)
    const max = FRG.Rep ? FRG.Rep.orders(s.level === 0 ? 1 : 2) : s.level === 0 ? 1 : 2;
    if (J.done === 0 && !J.active && !J.board.length) { J.board.push(makeOrder("mowerNoStart", "A")); return; }
    // the story can ask for a job (the town's fleet work at Level 3)
    const want = (FRG.Story && FRG.Story.wantJob()) || (FRG.Events && FRG.Events.wantJob());
    if (want && J.board.length < max && !J.board.some((o) => o.tpl === want) && !(J.active && J.active.tpl === want)) J.board.push(makeOrder(want));
    while (J.board.filter((o) => !o.feat && !o.special).length < max) {
      const t = chooseTemplate(J.board.map((o) => o.tpl).concat(J.active ? [J.active.tpl] : []));
      J.board.push(makeOrder(t.id));
    }
    // the featured job of the day (one extra order on the desk), and a special request from 4 stars
    if (FRG.Featured) FRG.Featured.morning();
    if (FRG.Rep && J.done > 0) FRG.Rep.special((lv) => chooseTemplate(J.board.map((o) => o.tpl), lv));
  }
  // what the customer says (a featured job can change it)
  const said = (f) => (f.cb ? `It's back. ${f.t.complaint(f.v)}` : FRG.Featured ? FRG.Featured.complaint(f) : f.v.said || f.t.complaint(f.v));
  const twist = (f) => (FRG.Featured && f.feat ? FRG.Featured : null);
  function full(o) {
    if (!o) return null;
    const t = D.get(o.tpl), v = t.variants.find((x) => x.id === o.variant);
    return Object.assign({}, o, { t, v, title: t.title, machine: t.machine, cust: D.CUSTOMERS[o.customer], mname: o.mach && FRG.Regulars ? FRG.Regulars.name(o.mach) : "" });
  }
  const current = () => full(jobsState().active);

  // a job done where the machine is (FRG.Onsite), not in bay 1
  const onsite = (f) => (FRG.Onsite ? FRG.Onsite.site(f) : null);
  const where = (f) => (FRG.Onsite ? FRG.Onsite.where(f) : "bay 1");

  function openBoard() {
    refill();
    const J = jobsState();
    const rows = J.board.map((o, i) => { const f = full(o), X = twist(f); return `
      <div class="wo-card ${X ? "feat" : ""}">
        <div>${X ? `<div class="wo-feat">Today's job &middot; ${esc(X.badge(o))}</div>` : ""}<b>${esc(f.title)}</b><div class="item-meta">${esc(f.cust.name)}, ${esc(f.cust.who)} &middot; pays $${FRG.Rep ? FRG.Rep.pay(f.t.pay, o) : f.t.pay}</div>
        <div class="wo-quote">"${esc(said(f))}"</div>${onsite(f) ? `<div class="item-meta">You do this job at ${esc(where(f))}.</div>` : ""}${FRG.Regulars ? FRG.Regulars.boardLine(o) : ""}${FRG.Rep ? FRG.Rep.note(o) : ""}</div>
        <button class="btn btn-primary btn-sm" data-take="${i}" ${J.active ? "disabled" : ""}>Take this job</button>
      </div>`; }).join("");
    const act = current();
    G().openModal("Work orders", `
      ${act ? `<p class="wo-active">${onsite(act) ? `At ${esc(where(act))}` : "In bay 1"}: <b>${esc(act.title)}</b> for ${esc(act.cust.name)}. Finish it before taking another.</p>` : ""}
      ${FRG.Rep ? `<p class="item-meta">Shop reputation: ${FRG.Rep.starsHtml(14)}</p>` : ""}
      ${rows || `<p>No new work orders. More come in each morning.</p>`}
      <p class="item-meta">Jobs finished: ${J.done}</p>
      <div class="dialog-actions">${act && !onsite(act) ? `<button class="btn btn-primary" id="wo-go">Work on the job in bay 1</button>` : ""}<button class="btn" id="wo-close">Close</button></div>`);
    document.querySelectorAll("[data-take]").forEach((b) => (b.onclick = () => {
      const o = J.board.splice(Number(b.dataset.take), 1)[0];
      J.active = o;
      if (FRG.World.map().id === "garage") FRG.World.refresh();
      const fo = full(o);
      const what = fo.mname || `${fo.cust.name}'s ${fo.t.thing || (fo.t.machine === "car" ? "car" : fo.t.machine)}`;
      G().toast(onsite(fo) ? `Go to ${where(fo)} to work on ${what}.` : `${what} is in bay 1.`, "good");
      G().closeModal();
      G().objectiveChanged();
    }));
    $("wo-close").onclick = G().closeModal;
    if ($("wo-go")) $("wo-go").onclick = work;
  }

  /* ------------------------------------------------------------------ the work order screen */
  let o = null;   // the full job being worked on
  const tipShown = () => st().level <= 1;
  function rec(outcome, score, weight, step) { FRG.Grades.record(outcome, score, weight, { hinted: !!o.hints[step], job: o.tpl, step }); }

  function frame(body, step, opts) {
    opts = opts || {};
    const i = STEPS.indexOf(step);
    const stepper = STEP_NAMES.map((n, k) => `<span class="${k < i ? "done" : k === i ? "now" : ""}">${k + 1}. ${n}</span>`).join("");
    const tip = opts.tip ? (tipShown() || o.hints[step]
      ? `<div class="mentor"><b>${MENTOR}:</b> ${esc(opts.tip)}</div>`
      : `<div class="mentor-hint"><button class="btn btn-sm" id="wo-hint">Ask ${MENTOR} for a hint</button></div>`) : "";
    G().openModal(`${o.id}: ${o.title}${twist(o) ? ` (${twist(o).tag(o)})` : ""}`, `
      <div class="wo">
        <div class="wo-steps">${stepper}</div>
        <div class="wo-main">
          <div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas><div class="item-meta" id="bp-cap"></div></div>
          <div class="wo-side">${body}</div>
        </div>
        ${tip}
      </div>`, { wide: true });
    if ($("wo-hint")) $("wo-hint").onclick = () => {
      o.hints[step] = true; jobsState().active.hints[step] = true;
      if (opts.onHint) { opts.onHint(); const box = $("wo-hint").parentElement; box.className = "mentor"; box.innerHTML = `<b>${MENTOR}:</b> ${esc(opts.tip)}`; }
      else show();
    };
    picture(opts.picture || o.t.picture, opts.pictureOpts);
  }
  // a regular's machine: its service history (FRG.Regulars), folded away after the complaint step
  const hist = (closed) => (FRG.Regulars && o && o.mach ? FRG.Regulars.historyHtml(o, closed) : "");
  function picture(key, extra, cap) { const cv = $("bp"); if (cv) FRG.Blueprint.draw(cv, key, extra); if ($("bp-cap")) $("bp-cap").textContent = cap || ""; }
  function save() { Object.assign(jobsState().active, { step: o.step, think: o.think, thinkMsg: o.thinkMsg, thinkGood: o.thinkGood, tests: o.tests, hints: o.hints, tries: o.tries, diag: o.diag, repaired: o.repaired }); }
  function go(step) { o.step = step; save(); show(); }

  function work() {
    const a = current();
    if (!a) { G().toast("There's no job in bay 1. Check the work orders on the desk."); return; }
    const S = onsite(a);
    if (S && FRG.World.map().id !== S.map) { G().toast(`This job is at ${where(a)}. Follow the arrow.`); return; }
    o = a;
    show();
  }
  function show() {
    switch (o.step) {
      case "complaint": return stepComplaint();
      case "think": return stepThink();
      case "test": return stepTest();
      case "diagnose": return stepDiagnose();
      case "repair": return stepRepair();
      case "writeup": return stepWriteup();
      case "question": return stepQuestion();
    }
  }

  function stepComplaint() {
    frame(`
      <p class="wo-who"><b>${esc(o.cust.name)}</b>, ${esc(o.cust.who)}</p>
      <p class="wo-quote big">"${esc(said(o))}"</p>
      ${twist(o) ? `<p class="wo-feat">${esc(twist(o).note(o))}</p>` : ""}
      ${FRG.Rep ? FRG.Rep.note(o) : ""}
      <p class="item-meta">This is the <b>concern</b>: the problem in the customer's own words.</p>
      ${hist(false)}
      <div class="dialog-actions"><button class="btn btn-primary" id="s-next">Start the job</button></div>`, "complaint");
    $("s-next").onclick = () => go("think");
  }

  function stepThink() {
    const T = o.t.think;
    const sel = new Set(o.think);
    frame(`
      <p><b>What could cause this?</b> Pick up to 3.</p>
      <div class="chips">${T.options.map((x) => `<button class="chip ${sel.has(x.id) ? "on" : ""} ${o.hints.think && x.likely === true ? "hinted" : ""}" data-c="${x.id}">${esc(x.label)}</button>`).join("")}</div>
      ${hist(true)}
      <p class="wo-feedback" id="s-fb"></p>
      <div class="dialog-actions"><button class="btn btn-primary" id="s-next" ${sel.size ? "" : "disabled"}>Done</button></div>`, "think", { tip: T.tip });
    document.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.c;
      if (sel.has(id)) sel.delete(id); else if (sel.size < 3) sel.add(id);
      o.think = [...sel]; save(); stepThink();
    }));
    $("s-next").onclick = () => {
      const want = o.v.think || THINK_FOR[o.v.cause] || o.v.cause;
      const unlikely = o.think.filter((id) => (T.options.find((x) => x.id === id) || {}).likely === false).length;
      const score = Math.max(0, Math.min(1, (o.think.includes(want) ? 1 : 0.4) - 0.3 * unlikely));
      rec(o.t.tags.think, score, o.feat === "mystery" ? 0.5 : 1, "think");   // a mystery's complaint says little
      const bad = o.think.filter((id) => (T.options.find((x) => x.id === id) || {}).likely === false).map((id) => T.options.find((x) => x.id === id).label);
      // shown at the top of the test step (a toast is easy to miss)
      o.thinkMsg = score >= 0.99 ? "Good thinking. Now test them." : bad.length ? `${bad.join(" and ")} probably isn't it. ${T.tip}` : "Keep those in mind while you test.";
      o.thinkGood = score >= 0.99;
      go("test");
    };
  }

  function stepTest() {
    const tests = o.t.tests;
    const done = new Set(o.tests);
    const log = o.tests.map((id) => { const t = tests.find((x) => x.id === id); return `<li><b>${esc(t.label)}:</b> ${esc(t.result(o.v))}</li>`; }).join("");
    const need = FRG.Featured ? FRG.Featured.minTests(o) : 1;
    const lastPic = [...o.tests].reverse().map((id) => tests.find((x) => x.id === id)).find((t) => t && t.picture);
    frame(`
      ${o.thinkMsg && !o.tests.length ? `<p class="wo-feedback ${o.thinkGood ? "good" : ""}">${esc(o.thinkMsg)}</p>` : ""}
      <p><b>Run tests.</b> Each one takes shop time.</p>
      <div class="test-list">${tests.map((t) => `<button class="test-btn ${done.has(t.id) ? "done" : ""} ${o.hints.test && t.finds && t.finds.includes(o.v.cause) ? "hinted" : ""}" data-t="${t.id}" ${done.has(t.id) ? "disabled" : ""}><span>${esc(t.label)}</span><span class="mins">${t.min} min</span></button>`).join("")}</div>
      <ul class="test-log">${log || `<li class="item-meta">No tests yet.</li>`}</ul>
      ${hist(true)}
      ${need > 1 && o.tests.length < need ? `<p class="wo-feat">Mystery job: run at least ${need} tests before you decide.</p>` : ""}
      <div class="dialog-actions"><button class="btn btn-primary" id="s-next" ${o.tests.length >= need ? "" : "disabled"}>I know what's wrong</button></div>`, "test",
      { tip: o.t.testTip, picture: lastPic ? lastPic.picture(o.v) : o.t.picture });
    document.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => {
      const t = tests.find((x) => x.id === b.dataset.t);
      const finish = () => { G().addMinutes(FRG.Upgrades ? FRG.Upgrades.testMin(t.min) : t.min); o.tests.push(t.id); save(); stepTest(); };
      const read = () => (t.read ? readTest(t, finish) : finish());
      if (t.meter) meterGame(t, read); else read();
    }));
    $("s-next").onclick = () => go("diagnose");
  }

  // look at what the test shows (with a chart or a ruler) and decide what it means
  function readTest(t, done) {
    const R = t.read;
    frame(`<p><b>${esc(t.label)}</b></p><div id="mini"></div>`, "test", { tip: "Look closely and compare. What does it tell you?", picture: R.pic, pictureOpts: R.opts ? R.opts(o.v) : {} });
    const opts = typeof R.options === "function" ? R.options(o.v) : R.options;
    questionGame($("mini"), { q: R.q, options: opts, answer: R.answer(o.v), why: "You see: " + t.result(o.v) }, (right) => {
      rec(o.t.tags.test, right ? 1 : 0, 0.5, "test");
      done();
    }, false, o.tests.length + 11);
  }

  function testScore() {
    const tests = o.t.tests;
    const found = o.tests.some((id) => { const t = tests.find((x) => x.id === id); return t.finds && t.finds.includes(o.v.cause); });
    if (!found) return { score: 0.2, guessed: true };
    let s = 1, free = FRG.Featured ? FRG.Featured.freeTests(o) : 0;   // a mystery job needs an extra test, so one is free
    o.tests.forEach((id) => { const t = tests.find((x) => x.id === id); if (t.finds && t.finds.includes(o.v.cause)) return; if (free > 0) { free--; return; } s -= t.min >= 15 ? 0.3 : 0.1; });
    return { score: Math.max(0.4, s), guessed: false };
  }

  function stepDiagnose() {
    const opts = shuffled(o.t.diagnose.options, (parseInt(String(o.id).replace(/\D/g, ""), 10) || 1) * 11 + 5);
    const removed = o.hints.diagnose ? opts.filter((x) => x.id !== o.v.cause).slice(0, 2).map((x) => x.id) : [];
    frame(`
      <p><b>What's wrong?</b></p>
      <div class="pick-list">${opts.map((x) => `<button class="pick" data-d="${x.id}" ${removed.includes(x.id) ? "disabled" : ""}>${esc(x.label)}</button>`).join("")}</div>
      <ul class="test-log">${o.tests.map((id) => { const t = o.t.tests.find((x) => x.id === id); return `<li><b>${esc(t.label)}:</b> ${esc(t.result(o.v))}</li>`; }).join("")}</ul>
      <p class="wo-feedback" id="s-fb"></p>`, "diagnose", { tip: "Read your test results. Which one showed something wrong?" });
    document.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
      const right = b.dataset.d === o.v.cause;
      o.tries.diagnose = (o.tries.diagnose || 0) + 1;
      if (!right) {
        b.disabled = true; b.classList.add("wrong");
        $("s-fb").textContent = "Your test results don't show that. Look again at what each test found.";
        G().addMinutes(5); save();
        return;
      }
      const ts = testScore();
      rec(o.t.tags.test, ts.score, 1, "test");
      rec(o.t.tags.diag, o.tries.diagnose === 1 ? 1 : 0.4, 1, "diagnose");
      jobsState().active.guessed = ts.guessed;
      if (ts.guessed) G().toast("You found it, but none of your tests showed it. Test before you fix, or customers pay for guesses.", "bad");
      go("repair");
    }));
  }

  function stepRepair() {
    const part = o.v.part;
    const R = o.v.repair || o.t.variants[0].repair;
    const inv = st().inv || (st().inv = {});
    if (part && !inv[part]) {
      frame(`
        <p><b>${esc(R.title)}</b></p>
        <p>You need a part: <b>${esc(D.PARTS[part].name)}</b>.</p>
        <p>Get one at Bayside Parts &amp; Supply on Main Street (open 8 to 5). They'll put it on the garage's account.</p>
        <div class="dialog-actions"><button class="btn btn-primary" id="s-close">OK</button></div>`, "repair");
      $("s-close").onclick = G().closeModal;
      G().objectiveChanged();
      return;
    }
    const done = (score) => {
      if (part) { inv[part] -= 1; if (!inv[part]) delete inv[part]; }
      jobsState().active.rscore = score;
      if (R.type !== "hands") G().toast(`Repair score: ${Math.round(score * 100)}%.`, score >= 0.8 ? "good" : score < 0.5 ? "bad" : "");
      rec(o.t.tags.repair, score, 0.5, "repair");
      G().addMinutes(FRG.Upgrades ? FRG.Upgrades.repairMin() : 20);
      G().useEnergy(4);
      go("writeup");
    };
    if (R.type === "hands") {
      let ctl = null;
      frame(`<div id="mini"></div>`, "repair", { tip: R.tip, picture: o.t.picture, onHint: () => ctl && ctl.showSteps() });
      ctl = FRG.Workshop.hands($("mini"), $("bp"), R.scene, {
        show: tipShown() || !!o.hints.repair, mm: o.v.mm,
        // wrong clicks are kept on the order, so closing and opening the repair again doesn't wipe them
        miss0: jobsState().active.hmiss || 0, onMiss: (n) => { jobsState().active.hmiss = n; },
        game: (name, el, cb) => gapGame(el, { target: 0.76 }, cb)
      }, done);
      return;
    }
    frame(`<p><b>${esc(R.title)}</b></p><div id="mini"></div>`, "repair", { tip: R.tip, picture: R.type === "gap" ? "gap" : o.t.picture });
    if (R.type === "gap") gapGame($("mini"), R, done);
    else orderGame($("mini"), R.steps, done, o.id.length * 7 + jobsState().seq);
  }

  // the drop-down lists for this job: every answer this template can have, plus distractors from the shared lists
  function wordsFor(o) {
    const out = {};
    for (const k of ["part", "cond", "action"]) {
      const mine = [...new Set(o.t.variants.map((v) => v.writeup[k]).concat((o.t.words && o.t.words[k]) || []))];
      const others = shuffled(D.WRITEUP[k].filter((w) => !mine.includes(w)), o.id.length * 3 + k.length);
      out[k] = shuffled(mine.concat(others.slice(0, Math.max(2, 7 - mine.length))), jobsState().seq + k.length).sort();
    }
    return out;
  }
  // "The brake pads were", "The belt was"
  const be = (part) => /[^su]s$/.test(part || "") && part !== "gas" ? "were" : "was";
  function stepWriteup() {
    const W = wordsFor(o), ans = o.v.writeup;
    const sel = (id, list, hintVal) => `<select id="${id}"><option value="">choose...</option>${list.map((x) => `<option ${o.hints.writeup && x === hintVal ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`;
    frame(`
      <p><b>Write it up</b> on the work order: the 3 Cs.</p>
      <div class="threec">
        <div><span class="c">Concern</span> ${esc(said(o))}</div>
        <div><span class="c">Cause</span> The ${sel("w-part", W.part, ans.part)} <span id="w-be">${be(o.hints.writeup ? ans.part : "")}</span> ${sel("w-cond", W.cond, ans.cond)}.</div>
        <div><span class="c">Correction</span> I ${sel("w-act", W.action, ans.action)}.</div>
      </div>
      <label class="wo-note">Anything else to add? Your teacher reads this. (You can skip it.)<textarea id="w-note" maxlength="200" rows="2"></textarea></label>
      <p class="wo-feedback" id="s-fb"></p>
      <div class="dialog-actions"><button class="btn btn-primary" id="s-next">Sign the work order</button></div>`, "writeup",
      { tip: "Write what was wrong (the cause) and what you did about it (the correction). Keep it short." });
    $("w-part").onchange = () => { $("w-be").textContent = be($("w-part").value); };
    $("s-next").onclick = () => {
      const p = $("w-part").value, c = $("w-cond").value, a = $("w-act").value;
      if (!p || !c || !a) { $("s-fb").textContent = "Fill in all three blanks."; return; }
      const cause = p === ans.part && c === ans.cond ? 1 : p === ans.part || c === ans.cond ? 0.5 : 0;
      const corr = a === ans.action ? 1 : 0;
      rec(o.t.tags.writeup, cause, 1, "writeup");
      rec(o.t.tags.writeup, corr, 1, "writeup");
      const A = jobsState().active;
      A.writeup = `The ${p} ${be(p)} ${c}. I ${a}.`;
      A.wscore = Math.round((cause + corr) * 50);
      A.extra = ($("w-note").value || "").replace(/\s+/g, " ").trim().slice(0, 200);
      if (cause + corr < 2) G().toast(`The work order should say: the ${ans.part} ${be(ans.part)} ${ans.cond}, and I ${ans.action}.`);
      go("question");
    };
  }

  function stepQuestion() {
    const Q = o.v.question;
    frame(`<p><b>${esc(o.cust.name)} asks:</b></p><div id="mini"></div>`, "question", { tip: "Explain it in plain words. Think about what you saw in this job." });
    questionGame($("mini"), Q, (right) => {
      rec(Q.outcome, right ? 1 : 0, 1, "question");
      finish();
    }, !!o.hints.question, jobsState().seq);
  }

  function finish() {
    const s = st(), J = jobsState(), a = J.active;
    const partCost = o.v.part ? D.PARTS[o.v.part].cost : 0;
    // a comeback pays nothing: the shop fixes its own mistake (FRG.Rep). Reputation can raise the labour.
    const billed = a.back ? 0 : Math.round(partCost * 1.3), labour = FRG.Rep ? FRG.Rep.pay(o.t.pay, a) : a.back ? 0 : o.t.pay;
    let pay = labour + billed;
    let cut = 0;
    if (a.guessed) { cut = pay - Math.round(pay * 0.8); pay -= cut; }
    // a regular's machine: the service history, comebacks, tips and perks
    const reg = FRG.Regulars ? FRG.Regulars.finish(o, a, pay) : null;
    if (reg) pay = reg.pay;
    // the skill wall: newly earned tiers, and a tip from customers who heard you're good at this kind of job
    const up = FRG.Skills ? FRG.Skills.check() : [];
    const tip = FRG.Skills && !a.guessed ? FRG.Skills.tip(o.tpl) : { amount: 0 };
    pay += tip.amount;
    // upgrades: the customer bench, the parts washer (FRG.Upgrades)
    const ut = FRG.Upgrades && !a.back ? FRG.Upgrades.tip(o) : { amount: 0, why: [] };
    pay += ut.amount;
    const fb = FRG.Featured ? FRG.Featured.finish(a) : null;   // today's job: bonus, friendship, reputation
    if (fb) pay += fb.cash;
    s.cash += pay + (reg ? reg.tip : 0);
    let paid = 0;
    // the account takes what it can, but always leaves bus fare ($3)
    if (s.owed > 0) { paid = Math.max(0, Math.min(s.owed, s.cash - 3)); s.cash -= paid; s.owed -= paid; }
    J.done += 1; J.active = null;
    if (FRG.Cast) FRG.Cast.jobDone(a.customer);
    if (FRG.Shop) FRG.Shop.jobDone(o);
    if (FRG.Story) FRG.Story.jobDone(o);
    s.levelJobs = (s.levelJobs || 0) + 1;
    s.log = s.log || [];
    const L = FRG.Library, libBefore = L ? L.ENTRIES.filter(L.unlocked).map((e) => e.id) : [];
    // the teacher's record of the job: real date, level, the write-up and how it scored, tests used, tested or guessed
    s.log.push({ d: s.dayCount, rd: FRG.Grades.today(), lv: s.level || 0, wo: o.id, tpl: o.tpl, v: o.variant, sp: o.sprite || undefined, job: o.title, who: o.cust.name,
      note: a.writeup || "", ws: a.wscore, out: o.t.tags.writeup, extra: a.extra || "", tests: (a.tests || []).length,
      guessed: !!a.guessed, hints: Object.keys(o.hints).length });
    if (s.log.length > 400) s.log.shift();
    const rp = FRG.Rep ? FRG.Rep.afterJob(o, a) : null;
    const rw = FRG.Rewards ? FRG.Rewards.afterJob(o, a, J.done) : "";   // milestones and a happy customer's surprise
    refill();
    if (FRG.World.map().id === "garage") FRG.World.refresh();
    const lvl = G().checkLevel();
    const bookNew = FRG.Book ? FRG.Book.jobDone(o) : [];
    const libNew = L ? L.ENTRIES.filter((e) => L.unlocked(e) && !libBefore.includes(e.id)).map((e) => e.name) : [];
    G().openModal(`Job done (${J.done} so far)`, `
      <p>${a.back ? `<b>${esc(o.cust.name)}</b> pays nothing: it was a comeback.` : `<b>${esc(o.cust.name)}</b> pays <b>$${pay}</b>${billed || cut || tip.amount || ut.amount || (fb && fb.cash) || labour !== o.t.pay ? ` ($${labour} labour${billed ? ` + $${billed} parts` : ""}${tip.amount + ut.amount ? ` + $${tip.amount + ut.amount} tip` : ""}${fb && fb.cash ? ` + $${fb.cash} bonus` : ""}${cut ? ` - $${cut} for guessing` : ""})` : ""}.`}${a.guessed && !a.back ? " You get less when the fix is a guess." : ""}${paid ? ` $${paid} of it pays down the Bayside Parts account.` : ""}</p>
      ${labour > o.t.pay && !a.back ? `<p class="item-meta">${a.special ? "A special request pays more" : "Your stars mean better pay"}: $${labour} instead of $${o.t.pay}.</p>` : ""}
      ${ut.amount ? `<p class="item-meta">Tip from ${esc(ut.why.join(" and "))}: $${ut.amount}.</p>` : ""}
      ${reg ? reg.html : ""}
      ${rp ? rp.html : ""}
      ${tip.amount ? `<p class="item-meta">The tip is for your ${esc(FRG.Skills.tierName(FRG.Skills.tier(tip.sys.id)))} ${esc(tip.sys.name.toLowerCase())} skill.</p>` : ""}
      ${up.map((u) => `<p class="levelup">New on the skill wall: ${esc(u.sys.tool)}, ${esc(FRG.Grades.TIERS[u.tier - 1].name)} (${esc(u.sys.name)}).</p>`).join("")}
      ${fb ? `<p class="wo-feat">${esc(fb.text)}</p>` : ""}
      ${lvl ? `<p class="levelup">${esc(lvl)}</p>` : ""}
      ${bookNew.length || libNew.length ? `<p class="item-meta">New: ${[bookNew.length ? `${bookNew.length} in your collection book` : "", libNew.length ? `${esc(libNew.join(", "))} in the library` : ""].filter(Boolean).join(", ")}.</p>` : ""}
      ${rw}
      ${FRG.Rewards ? FRG.Rewards.nextUp() : ""}
      <div class="dialog-actions"><button class="btn btn-primary" id="s-ok">${a.guessed || (a.rscore != null && a.rscore < 0.5) ? "OK" : "Great"}</button></div>`);
    $("s-ok").onclick = () => { G().closeModal(); G().objectiveChanged(); };
    if (reg && FRG.Regulars.bind) FRG.Regulars.bind();
    if (FRG.Audio) FRG.Audio.sfx("coin");
    G().save(true);
  }

  /* ------------------------------------------------------------------ minigames */
  // tap the steps in the right order
  function orderGame(el, steps, onDone, seed) {
    let next = 0, mistakes = 0;
    const mixed = shuffled(steps.map((s, i) => ({ s, i })), seed || 1);
    const render = () => {
      el.innerHTML = `
        <p class="item-meta">Tap the steps in the order you'd do them.</p>
        <ol class="order-done">${steps.slice(0, next).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <div class="pick-list">${mixed.filter((m) => m.i >= next).map((m) => `<button class="pick" data-i="${m.i}">${esc(m.s)}</button>`).join("")}</div>
        <p class="wo-feedback" id="og-fb"></p>`;
      el.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => {
        if (Number(b.dataset.i) === next) { next++; if (FRG.Audio) FRG.Audio.sfx("click"); if (next >= steps.length) { onDone(mistakes === 0 ? 1 : mistakes === 1 ? 0.7 : mistakes === 2 ? 0.5 : 0.3); return; } render(); }
        else { mistakes++; b.classList.add("wrong"); if (FRG.Audio) FRG.Audio.sfx("bad"); el.querySelector("#og-fb").textContent = "Not yet. What has to happen first?"; }
      }));
    };
    render();
  }

  // set the gap: pry the side electrode open or tap it closed until the 0.76 mm feeler gauge slides in with a light drag
  function gapGame(el, R, onDone) {
    const target = (R && R.target) || 0.76;
    // checking is how you measure, so checks are free; only turning the wrong way after the gauge told you counts
    let mm = 0.5, checks = 0, seen = false, told = 0, wrongWay = 0;
    // told: the way the gauge said to go (1 open, -1 closed), until the next turn; seen: the gauge just went in, so the drawing shows what it found
    const LO = target - 0.05, HI = target + 0.05;
    const draw = () => {
      picture("gap", { mm, target, blind: !seen });
    };
    el.innerHTML = `
      <p><b>Set the gap on the new spark plug.</b></p>
      <p>Goal: the <b>${target.toFixed(2)} mm</b> feeler gauge slides into the gap with a light drag.</p>
      <div class="gap-ctrl">
        <button class="btn" id="g-in">Tap it closed a little</button>
        <button class="btn" id="g-out">Pry it open a little</button>
      </div>
      <div class="dialog-actions"><button class="btn btn-primary" id="g-check">Check with the feeler gauge</button></div>
      <p class="wo-feedback" id="g-fb"></p>`;
    const set = (d) => { if (told && Math.sign(d) === -told) wrongWay++; told = 0; mm = Math.max(0.3, Math.min(1.2, Math.round((mm + d) * 100) / 100)); seen = false; draw(); el.querySelector("#g-fb").textContent = ""; };
    el.querySelector("#g-in").onclick = () => set(-0.05);
    el.querySelector("#g-out").onclick = () => set(0.05);
    el.querySelector("#g-check").onclick = () => {
      checks++; seen = true; draw();
      if (mm >= LO && mm <= HI) { if (FRG.Audio) FRG.Audio.sfx("good"); onDone(wrongWay === 0 ? 1 : wrongWay <= 2 ? 0.7 : 0.5); }
      else { told = mm < LO ? 1 : -1; if (FRG.Audio) FRG.Audio.sfx("bad"); el.querySelector("#g-fb").textContent = mm < LO ? "The gauge won't go in. The gap is too small: pry it open." : "The gauge flops around. The gap is too wide: tap it closed."; }
    };
    setTimeout(draw, 0);
  }

  // set the dial and the probes, then read
  function meterGame(test, onDone) {
    let dial = "OFF", red = "none", black = "none", tries = 0;
    const back = () => { o.step = "test"; stepTest(); };
    const render = (reading, msg) => {
      frame(`
        <p><b>${esc(test.label)}</b></p>
        <p class="item-meta">Set the dial, put the probes on, then read the screen.</p>
        <div class="meter-row"><span>Dial</span>${["OFF", "V DC", "V AC", "A", "OHM"].map((d) => `<button class="chip ${dial === d ? "on" : ""}" data-dial="${d}">${d}</button>`).join("")}</div>
        <div class="meter-row"><span>Red probe</span>${[["pos", "+ terminal"], ["neg", "- terminal"]].map(([k, l]) => `<button class="chip ${red === k ? "on" : ""}" data-red="${k}">${l}</button>`).join("")}</div>
        <div class="meter-row"><span>Black probe</span>${[["pos", "+ terminal"], ["neg", "- terminal"]].map(([k, l]) => `<button class="chip ${black === k ? "on" : ""}" data-black="${k}">${l}</button>`).join("")}</div>
        <p class="wo-feedback" id="m-fb">${esc(msg || "")}</p>
        <div class="dialog-actions"><button class="btn" id="m-back">Back</button><button class="btn btn-primary" id="m-read">Read the meter</button></div>`, "test",
        { tip: "For battery voltage: dial on V DC (direct current). Red probe on +, black probe on -.", picture: "meter" });
      picture("meter", { dial, red, black, reading });
      document.querySelectorAll("[data-dial]").forEach((b) => (b.onclick = () => { dial = b.dataset.dial; render(); }));
      document.querySelectorAll("[data-red]").forEach((b) => (b.onclick = () => { red = b.dataset.red; if (black === red) black = "none"; render(); }));
      document.querySelectorAll("[data-black]").forEach((b) => (b.onclick = () => { black = b.dataset.black; if (red === black) red = "none"; render(); }));
      $("m-back").onclick = back;
      $("m-read").onclick = () => {
        tries++;
        const v = test.reading(o.v);
        if (red === "none" || black === "none") return render(null, "Both probes need to touch the battery.");
        if (dial === "OFF") return render(null, "The meter is off. Turn the dial first.");
        if (dial === "A") return render("FUSE", "Never measure amps across a battery: that's a short circuit. The meter's fuse just blew. Use V DC.");
        if (dial === "OHM") return render("OL", "Ohms is for resistance, and only with the power off. Use V DC for a battery.");
        if (dial === "V AC") return render("0.0", "A car battery makes direct current (DC), not AC. Try V DC.");
        if (red === "neg") return render("-" + v.toFixed(1), "The reading is negative: the probes are backwards. Red goes on +.");
        render(v.toFixed(1));
        rec("1.28", tries === 1 ? 1 : tries === 2 ? 0.6 : 0.3, 1, "meter");
        setTimeout(onDone, 900);
      };
    };
    render();
  }

  // a question with three answers; wrong answers show why
  function questionGame(el, Q, onDone, hinted, seed) {
    const opts = shuffled(Q.options.map((t, i) => ({ t, i })), seed || 3);
    const drop = hinted ? opts.find((x) => x.i !== Q.answer).i : -1;
    const cv = $("bp"), explore = Q.explore && cv && FRG.Workshop && FRG.Workshop.EXPLORERS[Q.explore];
    el.innerHTML = `
      ${explore ? `<p class="item-meta">Try it on the drawing first:</p><div id="xp"></div>` : ""}
      ${!explore && Q.pic && cv ? `<p class="item-meta">Look at the drawing.</p>` : ""}
      <p class="wo-quote big">"${esc(Q.q)}"</p>
      <div class="pick-list">${opts.map((x) => `<button class="pick" data-a="${x.i}" ${x.i === drop ? "disabled" : ""}>${esc(x.t)}</button>`).join("")}</div>
      <p class="wo-feedback" id="q-fb"></p>`;
    if (explore) FRG.Workshop.explore(cv, Q.explore, el.querySelector("#xp"), true);
    else if (Q.pic && cv) FRG.Blueprint.draw(cv, Q.pic, Q.picOpts || {});
    el.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
      const right = Number(b.dataset.a) === Q.answer;
      // Q.retry: a wrong answer doesn't show the right one (the student comes back and tries again later)
      el.querySelectorAll("[data-a]").forEach((x) => { x.disabled = true; if (Number(x.dataset.a) === Q.answer && (right || !Q.retry)) x.classList.add("right"); });
      if (!right) b.classList.add("wrong");
      if (FRG.Audio) FRG.Audio.sfx(right ? "good" : "bad");
      el.querySelector("#q-fb").innerHTML = right ? `<b>Right.</b> ${esc(Q.why)}` : Q.retry ? `<b>Not quite.</b> ${esc(Q.retry)}` : `<b>Not quite.</b> ${esc(Q.why)}`;
      const btn = document.createElement("div"); btn.className = "dialog-actions"; btn.innerHTML = `<button class="btn btn-primary">Next</button>`;
      el.appendChild(btn); btn.firstChild.onclick = () => onDone(right);
    }));
  }

  return { current, openBoard, work, refill, orderGame, questionGame, gapGame, full, makeOrder, state: jobsState };
})();
