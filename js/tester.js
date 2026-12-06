window.FRG = window.FRG || {};

/**
 * FRG.Tester: a panel for the teacher (and for development) to jump around the game and try any question or
 * mission. Only there when the page is opened as index.html?test. It does nothing otherwise.
 *
 *   Safety: by default answers are NOT graded and nothing is saved (local or cloud), so a test never changes a
 *     student's record. Two switches at the top turn grading and saving back on. Answers given while testing are
 *     listed in the panel instead.
 *   Go to:      every map, with its doors, spots, people and exits. "Go" stands you there; "Open" uses it.
 *   World:      time of day, next day, weather, season, level, cash, energy.
 *   Progress:   presets (new game, Level 1, Level 2, racing ready, Red Seal) and every flag as a checkbox.
 *   Jobs:       every job and fault: put it in bay 1 and open it.
 *   Questions:  every job, training block, townsfolk and racing question. Try one (with its picture), or show the
 *     answers to review the content.
 *   Racing:     add to the race fund, open the pit, office and dyno, and let the computer drive your car.
 *   State:      the whole save as JSON, to copy or edit.
 */
FRG.Tester = (function () {
  const on = /[?&#]test\b/.test(location.search + location.hash);
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const opt = { grade: false, save: false };
  const answers = [];

  /* ------------------------------------------------------------------ safety: no grades, no saves */
  // a game window opened from the panel: tuck the panel away so it doesn't cover the window
  function watchModal() {
    const m = $("modal"); if (!m) return;
    new MutationObserver(() => { if (!m.classList.contains("hidden") && panelOpen() && Date.now() - lastClick < 1500) toggle(false); })
      .observe(m, { attributes: true, attributeFilter: ["class"] });
  }
  let lastClick = 0;
  function guard() {
    const Gr = FRG.Grades, C = FRG.CloudSync;
    const record = Gr.record, saveCloud = C.saveToCloud, saveLocal = C.saveLocal;
    Gr.record = function (outcome, score, weight, meta) {
      answers.unshift({ outcome, score: Math.round((Number(score) || 0) * 100), job: (meta && meta.job) || "", step: (meta && meta.step) || "", graded: opt.grade });
      if (answers.length > 40) answers.pop();
      if (panelOpen()) renderLog();
      if (opt.grade) return record.apply(this, arguments);
    };
    C.saveToCloud = function () { return opt.save ? saveCloud.apply(this, arguments) : Promise.resolve({ ok: true, mode: "local" }); };
    C.saveLocal = function () { if (opt.save) return saveLocal.apply(this, arguments); };
  }

  /* ------------------------------------------------------------------ the panel */
  let el = null, tab = "go", mapSel = null, qSrc = "jobs", showAns = false;
  const panelOpen = () => el && !el.classList.contains("hidden");
  const TABS = [["go", "Go to"], ["world", "World"], ["progress", "Progress"], ["jobs", "Jobs"], ["questions", "Questions"], ["race", "Racing"], ["state", "State"]];
  function build() {
    const btn = document.createElement("button");
    btn.id = "tester-btn"; btn.className = "tester-btn"; btn.textContent = "Tester";
    btn.onclick = () => toggle();
    document.body.appendChild(btn);
    el = document.createElement("div");
    el.id = "tester"; el.className = "tester hidden";
    document.body.appendChild(el);
    window.addEventListener("keydown", (e) => { if (e.key === "F2") { toggle(); e.preventDefault(); } });
    // stop the game from treating typing in the panel as moves
    ["keydown", "keyup"].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    el.addEventListener("click", () => { lastClick = Date.now(); }, true);
    watchModal();
  }
  function toggle(force) {
    const show = force == null ? !panelOpen() : force;
    el.classList.toggle("hidden", !show);
    document.body.classList.toggle("tester-open", show);
    if (show) render();
  }
  function render() {
    const playing = !!(st() && st().shopName && FRG.World.map());
    el.innerHTML = `<div class="t-head"><b>Tester</b><button class="t-x" id="t-close">Close (F2)</button></div>
      <div class="t-safe">
        <label><input type="checkbox" id="t-grade" ${opt.grade ? "checked" : ""}> Count answers in grades</label>
        <label><input type="checkbox" id="t-save" ${opt.save ? "checked" : ""}> Save progress</label>
      </div>
      ${!playing ? `<p class="t-note">Sign in first (any name), or <button class="t-b" id="t-quick">Quick start as "Tester"</button></p>` : ""}
      <div class="t-tabs">${TABS.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${n}</button>`).join("")}</div>
      <div class="t-body" id="t-body"></div>
      <div class="t-log"><b>Answers while testing</b> <span class="t-dim">(${opt.grade ? "graded" : "not graded"})</span><div id="t-log"></div></div>`;
    $("t-close").onclick = () => toggle(false);
    $("t-grade").onchange = (e) => { opt.grade = e.target.checked; render(); };
    $("t-save").onchange = (e) => { opt.save = e.target.checked; };
    if ($("t-quick")) $("t-quick").onclick = quickStart;
    el.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));
    renderLog();
    if (!playing && tab !== "questions") { $("t-body").innerHTML = `<p class="t-dim">Most tools need a game running. The Questions tab works now.</p>`; return; }
    ({ go: tabGo, world: tabWorld, progress: tabProgress, jobs: tabJobs, questions: tabQuestions, race: tabRace, state: tabState })[tab]($("t-body"));
  }
  function renderLog() {
    const L = $("t-log"); if (!L) return;
    L.innerHTML = answers.length ? answers.slice(0, 8).map((a) => `<div class="t-row"><span class="${a.score >= 100 ? "t-good" : a.score > 0 ? "" : "t-bad"}">${a.score}%</span> ${esc(a.outcome)} <span class="t-dim">${esc(a.job)} ${esc(a.step)}</span></div>`).join("") : `<div class="t-dim">None yet.</div>`;
  }
  function quickStart() {
    const set = (id, v) => { const i = $(id); if (i) i.value = v; };
    set("input-class-code", "TEST"); set("input-name", "Tester"); set("input-pin", "0000");
    const b = $("btn-start"); if (!b) return;
    b.click();
    // a new name asks for a look first: press Start again on that screen
    setTimeout(() => { const b2 = $("btn-start"); if (b2 && !(st() && st().shopName)) b2.click(); setTimeout(() => { if (document.getElementById("m-ok")) $("m-ok").click(); lastClick = 0; toggle(true); }, 600); }, 400);
  }
  const busy = () => (FRG.Race && FRG.Race.active() ? (G().toast("Stop the race first (Esc)."), true) : false);
  const afterJump = () => { G().closeModal(); G().objectiveChanged(); };

  /* ------------------------------------------------------------------ Go to */
  function places(id) {
    const M = FRG.Maps[id], out = [];
    (M.buildings || []).forEach((b) => b.door && out.push({ kind: "Door", name: b.name, at: [b.door[0], b.door[1] + 0.4], open: () => (b.enter ? G().goMap(b.enter) : FRG.Places.door(b)) }));
    (M.spots || []).forEach((s) => out.push({ kind: "Spot", name: typeof s.label === "function" ? s.label() : s.label || s.id, at: [s.x, s.y], open: () => FRG.Places.spot(s) }));
    (M.npcs || []).forEach((n) => out.push({ kind: "Person", name: n.name, at: [n.x + 0.8, n.y + 0.8], open: () => FRG.Places.npc(n) }));
    for (const [pid, P] of Object.entries(FRG.Cast.PEOPLE)) P.where.forEach((w) => {
      if (w[0] !== id) return;
      const days = w[6] ? " " + w[6].map((d) => FRG.Cast.DAYS[d].slice(0, 2)).join("") : "";
      out.push({ kind: "Person", name: `${P.name} (${w[4]}-${w[5]}h${days})`, at: [w[1] + 0.8, w[2] + 0.8], hour: w[4], days: w[6], open: () => FRG.Cast.talk(pid) });
    });
    (M.exits || []).forEach((e) => out.push({ kind: "Exit", name: `${e.label} (to ${FRG.Maps[e.to] ? FRG.Maps[e.to].name : e.to})`, at: [e.x, e.y], open: () => G().goMap(e.to, e.at) }));
    return out;
  }
  function jump(id, at, hour, days) {
    if (busy()) return;
    if (hour != null) { const s = st(), h = (s.timeMin / 60) % 24; if (h < hour || h >= hour + 1) s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + (hour + 0.25) * 60; }
    if (days && !days.includes(FRG.Cast.weekday())) { const s = st(); while (!days.includes(FRG.Cast.weekday())) s.dayCount += 1; }
    afterJump();
    G().goMap(id, at);
  }
  // rooms (FRG.Interiors) are listed as "Inside: name", with the building id when several share a name
  const mapName = (k) => { const M = FRG.Maps[k]; if (!M.inside) return M.name; const twin = Object.values(FRG.Maps).filter((o) => o.inside && o.name === M.name).length > 1; return `Inside: ${M.name}${twin ? ` (${M.building})` : ""}`; };
  function tabGo(b) {
    const ids = Object.keys(FRG.Maps);
    mapSel = mapSel || st().map;
    const list = places(mapSel);
    b.innerHTML = `<label class="t-lab">Map <select id="t-map">${ids.map((k) => `<option value="${k}" ${k === mapSel ? "selected" : ""}>${esc(mapName(k))}</option>`).join("")}</select></label>
      <button class="t-b" id="t-spawn">Go to the start of this map</button>
      <div class="t-list">${list.map((p, i) => `<div class="t-row"><span class="t-kind">${p.kind}</span> <span class="t-name">${esc(p.name)}</span><span class="t-acts"><button class="t-b" data-go="${i}">Go</button><button class="t-b" data-open="${i}">Open</button></span></div>`).join("")}</div>
      <p class="t-dim">Going to a person also sets the time (and day) they're there.</p>`;
    $("t-map").onchange = (e) => { mapSel = e.target.value; render(); };
    $("t-spawn").onclick = () => jump(mapSel, FRG.Maps[mapSel].spawn);
    b.querySelectorAll("[data-go]").forEach((x) => (x.onclick = () => { const p = list[x.dataset.go]; jump(mapSel, p.at, p.hour, p.days); }));
    b.querySelectorAll("[data-open]").forEach((x) => (x.onclick = () => {
      const p = list[x.dataset.open];
      jump(mapSel, p.at, p.hour, p.days);
      setTimeout(() => p.open(), 120);
    }));
  }

  /* ------------------------------------------------------------------ World */
  function tabWorld(b) {
    const s = st();
    const W = ["Sunny", "Cloudy", "Rain", "Thunderstorm", "Breezy", "Snow"], SEA = ["Autumn", "Winter", "Spring", "Summer"];
    b.innerHTML = `<div class="t-grid">
      <div>Time: <b>${Math.floor((s.timeMin / 60) % 24)}:${String(Math.floor(s.timeMin % 60)).padStart(2, "0")}</b>, ${FRG.Cast.DAYS[(s.dayCount - 1) % 7]}, day ${s.dayCount}</div>
      <div>${[7, 9, 12, 15, 18, 21].map((h) => `<button class="t-b" data-h="${h}">${h}:00</button>`).join("")}</div>
      <div><button class="t-b" id="t-day">Next morning (a new day)</button></div>
      <label class="t-lab">Weather <select id="t-wx">${W.map((w) => `<option ${w === s.weather ? "selected" : ""}>${w}</option>`).join("")}</select></label>
      <label class="t-lab">Season <select id="t-sea">${SEA.map((w) => `<option ${w === s.season ? "selected" : ""}>${w}</option>`).join("")}</select></label>
      <label class="t-lab">Level <select id="t-lvl">${G().LEVELS.map((n, i) => `<option value="${i}" ${i === s.level ? "selected" : ""}>${i}: ${esc(n)}</option>`).join("")}</select></label>
      <div><button class="t-b" id="t-cash">+$100 cash</button><button class="t-b" id="t-energy">Full energy</button><button class="t-b" id="t-owed">Clear parts account</button></div>
      <div><button class="t-b" id="t-block">Make this level's training block due</button></div>
    </div>`;
    b.querySelectorAll("[data-h]").forEach((x) => (x.onclick = () => { s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + Number(x.dataset.h) * 60; render(); }));
    $("t-day").onclick = () => { if (busy()) return; G().closeModal(); G().newDay(false); render(); };
    $("t-wx").onchange = (e) => { s.weather = e.target.value; };
    $("t-sea").onchange = (e) => { s.season = e.target.value; };
    $("t-lvl").onchange = (e) => { s.level = Number(e.target.value); s.levelTitle = G().LEVELS[s.level]; s.blockDue = 0; G().objectiveChanged(); render(); };
    $("t-cash").onclick = () => { s.cash += 100; };
    $("t-energy").onclick = () => { s.energy = 100; };
    $("t-owed").onclick = () => { s.owed = 0; };
    $("t-block").onclick = () => { if (s.level >= 5) return; s.blockDue = s.level + 1; G().objectiveChanged(); G().toast(`Training block ${s.blockDue} is due. The trades college is in the city.`); };
  }

  /* ------------------------------------------------------------------ Progress */
  const STORY_FLAGS = ["bikeFrame", "bikeBuilt", "classRebuild", "dirtFound", "dirtEngine", "dirtChassis", "dirtReady", "backVisited", "recycled"];
  const PRESETS = {
    "New game": { level: 0, flags: [], done: 0 },
    "Level 1, bike built": { level: 1, flags: ["bikeFrame", "bikeBuilt"], done: 3 },
    "Level 2, engines done": { level: 2, flags: STORY_FLAGS, done: 13, fuel: true },
    "Level 3": { level: 3, flags: STORY_FLAGS, done: 28, fuel: true },
    "Racing ready (Level 2)": { level: 2, flags: STORY_FLAGS, done: 13, fuel: true, race: true },
    "Red Seal (Level 5)": { level: 5, flags: STORY_FLAGS, done: 70, fuel: true }
  };
  function preset(name) {
    const P = PRESETS[name], s = st(), f = s.flags || (s.flags = {});
    STORY_FLAGS.forEach((k) => delete f[k]);
    P.flags.forEach((k) => (f[k] = true));
    if (P.flags.includes("backVisited")) f.backSeen = ["lookout", "cove", "mine"];
    if (!P.flags.length) { delete f.rebuild; delete f.errands; }
    s.level = P.level; s.levelTitle = G().LEVELS[P.level]; s.blockDue = 0; s.levelJobs = 0;
    const J = FRG.Jobs.state(); J.done = P.done;
    if (P.fuel) s.fuel = G().TANK;
    if (P.race) Object.assign(s.race, { sponsor: 1, car: 1, fund: Math.max(1000, s.race.fund || 0), sponsors: ["Bayside Parts"] });
    G().objectiveChanged();
    G().toast(`Progress set: ${name}.`, "good");
    render();
  }
  function tabProgress(b) {
    const f = st().flags || {};
    const keys = [...new Set(STORY_FLAGS.concat(Object.keys(f).filter((k) => typeof f[k] === "boolean")))];
    b.innerHTML = `<p class="t-dim">Presets set the level and the main story flags. The goal line on screen shows what's next.</p>
      <div>${Object.keys(PRESETS).map((n) => `<button class="t-b" data-p="${esc(n)}">${esc(n)}</button>`).join("")}</div>
      <h4>Flags</h4>
      <div class="t-flags">${keys.map((k) => `<label><input type="checkbox" data-f="${k}" ${f[k] ? "checked" : ""}> ${k}</label>`).join("")}</div>
      <h4>Townsfolk friendship</h4>
      <div class="t-list">${Object.entries(FRG.Cast.PEOPLE).map(([id, P]) => `<div class="t-row"><span class="t-name">${esc(P.name)}</span> <span class="t-dim">${FRG.Cast.hearts(id)} hearts</span><span class="t-acts"><button class="t-b" data-talk="${id}">Talk</button><button class="t-b" data-friend="${id}">+ Friend</button></span></div>`).join("")}</div>
      <p class="t-dim">Talking runs their next scene. "+ Friend" adds a heart, so their next scene is ready.</p>`;
    b.querySelectorAll("[data-p]").forEach((x) => (x.onclick = () => preset(x.dataset.p)));
    b.querySelectorAll("[data-f]").forEach((x) => (x.onchange = () => { const fl = st().flags; if (x.checked) fl[x.dataset.f] = true; else delete fl[x.dataset.f]; G().objectiveChanged(); }));
    b.querySelectorAll("[data-talk]").forEach((x) => (x.onclick = () => { if (!busy()) FRG.Cast.talk(x.dataset.talk); }));
    b.querySelectorAll("[data-friend]").forEach((x) => (x.onclick = () => {
      FRG.Cast.add(x.dataset.friend, 10);
      G().toast(`${FRG.Cast.PEOPLE[x.dataset.friend].name}: friendship up.`); render();
    }));
  }

  /* ------------------------------------------------------------------ Jobs */
  function tabJobs(b) {
    const T = FRG.JobData.TEMPLATES, a = FRG.Jobs.current();
    b.innerHTML = `${a ? `<p>In bay 1: <b>${esc(a.title)}</b> (${esc(a.v.id)}), step ${esc(a.step)}. <button class="t-b" id="t-work">Open it</button><button class="t-b" id="t-clear">Clear bay 1</button></p>` : ""}
      <p class="t-dim">Start puts the job in bay 1 (replacing what's there), takes you to the garage and opens it. A new job also needs its part from Bayside Parts: tick "free parts" to have it on the shelf.</p>
      <label><input type="checkbox" id="t-parts" checked> Free parts (put the job's part on the shelf)</label>
      <div class="t-list">${T.map((t) => `<div class="t-row t-job"><span class="t-name"><b>${esc(t.title)}</b> <span class="t-dim">L${t.level || 0} ${esc(t.machine || "")}</span></span>
        <span class="t-acts">${t.variants.map((v) => `<button class="t-b" data-job="${t.id}|${v.id}" title="${esc(v.diag || v.id)}">${esc(v.id)}</button>`).join("")}</span></div>`).join("")}</div>`;
    if ($("t-work")) $("t-work").onclick = () => { afterJump(); FRG.Jobs.work(); };
    if ($("t-clear")) $("t-clear").onclick = () => { FRG.Jobs.state().active = null; if (FRG.World.map().id === "garage") FRG.World.refresh(); G().objectiveChanged(); render(); };
    b.querySelectorAll("[data-job]").forEach((x) => (x.onclick = () => {
      if (busy()) return;
      const [tid, vid] = x.dataset.job.split("|");
      const J = FRG.Jobs.state();
      J.active = FRG.Jobs.makeOrder(tid, vid);
      const job = FRG.Jobs.current();
      if ($("t-parts").checked && job.v.part) { const inv = st().inv || (st().inv = {}); inv[job.v.part] = Math.max(1, inv[job.v.part] || 0); }
      afterJump();
      if (st().map !== "garage") G().goMap("garage");
      else FRG.World.refresh();
      setTimeout(() => FRG.Jobs.work(), 150);
      render();
    }));
  }

  /* ------------------------------------------------------------------ Questions */
  function questions(src) {
    const out = [];
    if (src === "jobs") FRG.JobData.TEMPLATES.forEach((t) => t.variants.forEach((v) => v.question && out.push({ from: `${t.title} (${v.id})`, Q: v.question })));
    else if (src.startsWith("block")) (FRG.Blocks.BANKS[src.slice(5)] || []).forEach((Q, i) => out.push({ from: `Block ${src.slice(5)}, question ${i + 1}`, Q }));
    else if (src === "cast") Object.values(FRG.Cast.PEOPLE).forEach((P) => (P.scenes || []).forEach((sc, i) => sc.q && out.push({ from: `${P.name}, scene ${i + 1}`, Q: sc.q })));
    else if (src === "race" && FRG.Race) FRG.Race.PARTS.forEach((p) => out.push({ from: `Racing: ${p.name}`, Q: Object.assign({ pic: p.pic }, p.Q) }));
    else if (src === "bus") FRG.Places.BUS_QS.forEach((Q, i) => out.push({ from: `Bus ride ${i + 1}`, Q: Object.assign({ pic: "bus" }, Q) }));
    else if (src === "flip" && FRG.Flip) Object.entries(FRG.Flip.FAULTS).forEach(([k, list]) => list.forEach((fl) => fl.steps.forEach((st, i) => st.q && out.push({ from: `Fix and flip: ${FRG.Flip.KINDS[k].name}, ${fl.tag}`, Q: Object.assign({ pic: FRG.Flip.KINDS[k].pic }, st) }))));
    else if (src === "errands" && FRG.Errands) Object.values(FRG.Errands.LIST).forEach((E) => E.steps.forEach((st, i) => st.q && out.push({ from: `${E.title}, step ${i + 1}`, Q: st })));
    return out;
  }
  function tabQuestions(b) {
    const srcs = [["jobs", "Jobs"]].concat(Object.keys(FRG.Blocks.BANKS).map((k) => ["block" + k, `Training block ${k}`]), [["cast", "Townsfolk"], ["race", "Racing"], ["errands", "Neighbours' errands"], ["bus", "Bus rides"], ["flip", "Fix and flip"]]);
    const list = questions(qSrc);
    b.innerHTML = `<label class="t-lab">From <select id="t-src">${srcs.map(([k, n]) => `<option value="${k}" ${k === qSrc ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label><input type="checkbox" id="t-ans" ${showAns ? "checked" : ""}> Show the answers (to review the content)</label>
      <p class="t-dim">${list.length} questions. "Try" opens it the way a student sees it, with its picture.</p>
      <div class="t-list">${list.map(({ from, Q }, i) => `<div class="t-q"><div><span class="t-kind">${esc(Q.outcome || "")}</span> <span class="t-dim">${esc(from)}${Q.pic ? " &middot; pic: " + esc(Q.pic) : Q.explore ? " &middot; explore: " + esc(Q.explore) : ""}</span></div>
        <div class="t-name">${esc(Q.q)}</div>
        ${showAns ? `<ol class="t-opts">${Q.options.map((o, k) => `<li class="${k === Q.answer ? "t-good" : ""}">${esc(o)}${k === Q.answer ? " (answer)" : ""}</li>`).join("")}</ol><div class="t-dim">Why: ${esc(Q.why)}</div>` : ""}
        <button class="t-b" data-q="${i}">Try</button></div>`).join("")}</div>`;
    $("t-src").onchange = (e) => { qSrc = e.target.value; render(); };
    $("t-ans").onchange = (e) => { showAns = e.target.checked; render(); };
    b.querySelectorAll("[data-q]").forEach((x) => (x.onclick = () => tryQ(list[x.dataset.q])));
  }
  function tryQ({ from, Q }) {
    G().openModal(`Test: ${from}`, `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side"><div id="mini"></div></div></div></div>`, { wide: true });
    if (!Q.pic && !Q.explore) FRG.Blueprint.draw($("bp"), "mower", {});
    FRG.Jobs.questionGame($("mini"), Q, (right) => {
      FRG.Grades.record(Q.outcome || "", right ? 1 : 0, 0.0001, { job: "tester", step: "q" });
      G().closeModal();
    }, false, Math.floor(Math.random() * 50) + 1);
  }

  /* ------------------------------------------------------------------ Racing */
  function tabRace(b) {
    if (!FRG.Race) { b.innerHTML = "<p>No racing in this version.</p>"; return; }
    const r = st().race || {};
    b.innerHTML = `<p>Race fund: <b>$${Math.floor(r.fund || 0)}</b> &middot; sponsor ${r.sponsor ? "yes" : "no"} &middot; car ${r.car ? "yes" : "no"} &middot; best lap ${r.best ? r.best.toFixed(2) : "-"}</p>
      <div><button class="t-b" id="t-rready">Sponsor + car + $1000</button><button class="t-b" id="t-rfund">+$500 race fund</button><button class="t-b" id="t-rday">Allow another race today</button></div>
      <div><button class="t-b" data-r="pit">Pit garage</button><button class="t-b" data-r="office">Race office</button><button class="t-b" data-r="dyno">Dyno</button><button class="t-b" data-r="offer">Dot's offer</button></div>
      <div><button class="t-b" id="t-auto">Computer drives my car (in a race)</button></div>
      <div><button class="t-b" id="t-rqs">Ask the part questions again</button><button class="t-b" id="t-rreset">Reset racing</button></div>`;
    const R = () => st().race;
    $("t-rready").onclick = () => { Object.assign(R(), { sponsor: 1, car: 1, sponsors: R().sponsors && R().sponsors.length ? R().sponsors : ["Bayside Parts"] }); R().fund = Math.max(1000, R().fund || 0); render(); };
    $("t-rfund").onclick = () => { R().fund = (R().fund || 0) + 500; render(); };
    $("t-rday").onclick = () => { R().lastDay = 0; G().toast("You can race again today."); };
    $("t-rqs").onclick = () => { R().qs = {}; G().toast("Part questions will be asked again."); };
    $("t-rreset").onclick = () => { if (!confirm("Clear all racing progress in this game?")) return; st().race = {}; G().objectiveChanged(); render(); };
    $("t-auto").onclick = () => { const L = FRG.Race._live && FRG.Race._live(); if (!L) { G().toast("Start a race or practice first."); return; } L.me.auto = L.me.auto ? null : { skill: 0.92 }; G().toast(L.me.auto ? "The computer is driving." : "You're driving."); };
    b.querySelectorAll("[data-r]").forEach((x) => (x.onclick = () => {
      if (busy()) return;
      const k = x.dataset.r;
      if (k === "offer") { if (st().map !== "fundy") jump("fundy", FRG.Maps.fundy.spawn); setTimeout(() => FRG.Race.offer(), 120); return; }
      if (st().map !== "speedway") jump("speedway", [9, 58.6]);
      if (closedNow()) st().timeMin = Math.floor(st().timeMin / 1440) * 1440 + 11 * 60;
      setTimeout(() => FRG.Race[k](), 120);
    }));
  }
  const closedNow = () => { const h = (st().timeMin / 60) % 24; return h < 9 || h >= 19; };

  /* ------------------------------------------------------------------ State */
  function tabState(b) {
    b.innerHTML = `<p class="t-dim">The whole save. Edit and press Apply to change anything (for example a story stage). Careful: a typo can break the game until you reload.</p>
      <textarea id="t-json" spellcheck="false">${esc(JSON.stringify(st(), null, 1))}</textarea>
      <div><button class="t-b" id="t-apply">Apply</button><button class="t-b" id="t-copy">Copy</button><button class="t-b" id="t-reload">Reload</button></div>`;
    $("t-reload").onclick = () => render();
    $("t-copy").onclick = () => { $("t-json").select(); try { navigator.clipboard.writeText($("t-json").value); } catch (e) {} };
    $("t-apply").onclick = () => {
      let obj; try { obj = JSON.parse($("t-json").value); } catch (e) { alert("That isn't valid JSON: " + e.message); return; }
      const s = st(); Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, obj);
      G().objectiveChanged(); G().goMap(s.map || "fundy", s.pos ? [s.pos.x, s.pos.y] : null); G().toast("State applied.", "good");
    };
  }

  if (on) window.addEventListener("DOMContentLoaded", () => { guard(); build(); document.body.classList.add("testing"); });
  return { on, open: () => on && toggle(true), opt };
})();
