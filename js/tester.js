window.FRG = window.FRG || {};

/**
 * FRG.Tester: a panel for the teacher (and for development) to jump around the game and try any question or
 * mission. There when the page is opened as index.html?test, or after clicking your name (top left) 5 times and
 * typing the class's teacher PIN. It does nothing otherwise. With ?test, once a game is signed in to a class the
 * panel asks for the teacher PIN before it opens, and the Questions tab (every answer) always needs it.
 *
 *   Safety: by default answers are NOT graded and nothing is saved (local or cloud), so a test never changes a
 *     student's record. Two switches at the top turn grading and saving back on. Answers given while testing are
 *     listed in the panel instead.
 *   Go to:      every map, with its doors, spots, people and exits. "Go" stands you there; "Open" uses it.
 *   World:      time of day, next day, weather, season, level, cash, energy.
 *   Progress:   presets (new game, Level 1, Level 2, racing ready, Red Seal), every flag as a checkbox, and the
 *     collection book (fill it, clear it, or back-fill it again from the job log). The town events
 *     (FRG.Events): start one today (stands you at the right map), set it for tomorrow, or reset it.
 *   Jobs:       every job and fault: put it in bay 1 and open it. Today's featured job: force each twist, start it.
 *   Regulars:   the regulars' machines (FRG.Regulars): next visit, what's due, history. Book a visit or a comeback now,
 *     put it straight in bay 1, or clear a machine's history.
 *   Shop:       reputation (FRG.Rep: set the stars, book a comeback, a special request now) and upgrades
 *     (FRG.Upgrades: give money, own or clear each one, then look at the garage), and the thank-you board (FRG.Rewards).
 *   Questions:  every job, training block, townsfolk and racing question. Try one (with its picture), or show the
 *     answers to review the content.
 *   Skills:     the skill wall: each system's tier and progress; show a tier (not saved), or add a clean job's
 *     events (only in this game, not saved unless saving is on) to earn tiers the real way.
 *   Racing:     add to the race fund, open the pit, office and dyno, and let the computer drive your car.
 *   State:      the whole save as JSON, to copy or edit.
 */
FRG.Tester = (function () {
  let on = /[?&#]test\b/.test(location.search + location.hash);
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const opt = { grade: false, save: false };
  let trusted = false;   // the teacher PIN was typed: only then can the panel save or count grades (?test alone can't)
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
      if (opt.grade && trusted) return record.apply(this, arguments);
    };
    C.saveToCloud = function () { return opt.save && trusted ? saveCloud.apply(this, arguments) : Promise.resolve({ ok: true, mode: "local" }); };
    C.saveLocal = function () { if (opt.save && trusted) return saveLocal.apply(this, arguments); };
  }

  /* ------------------------------------------------------------------ the panel */
  let el = null, tab = "go", mapSel = null, qSrc = "jobs", showAns = false;
  const panelOpen = () => el && !el.classList.contains("hidden");
  const TABS = [["go", "Go to"], ["world", "World"], ["progress", "Progress"], ["jobs", "Jobs"], ["regulars", "Regulars"], ["shop", "Shop"], ["questions", "Questions"], ["rides", "Vehicles"], ["phone", "Phone"], ["skills", "Skills"], ["race", "Racing"], ["state", "State"]];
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
  // signed in to a class without the teacher PIN: the panel would show that student's save (and today's answers), so ask first
  const needPin = () => !trusted && !!(st() && st().classCode);
  function toggle(force) {
    const show = force == null ? !panelOpen() : force;
    if (show && needPin()) { if (!(G().modalOpen && G().modalOpen())) askPin(); return; }
    el.classList.toggle("hidden", !show);
    document.body.classList.toggle("tester-open", show);
    if (show) render();
  }
  function render() {
    if (needPin()) { toggle(false); return; }   // signed in to a class while the panel was open
    const playing = !!(st() && st().shopName && FRG.World.map());
    el.innerHTML = `<div class="t-head"><b>Tester</b><button class="t-x" id="t-close">Close (F2)</button></div>
      <div class="t-safe">
        ${trusted ? `<label><input type="checkbox" id="t-grade" ${opt.grade ? "checked" : ""}> Count answers in grades</label>
        <label><input type="checkbox" id="t-save" ${opt.save ? "checked" : ""}> Save progress</label>`
        : `<span class="t-dim">Nothing is graded or saved.</span> <button class="t-b" id="t-pin">Teacher PIN to save</button>`}
      </div>
      ${!playing ? `<p class="t-note">Sign in first (any name), or <button class="t-b" id="t-quick">Quick start as "Tester"</button></p>` : ""}
      <div class="t-tabs">${TABS.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${n}</button>`).join("")}</div>
      <div class="t-body" id="t-body"></div>
      <div class="t-log"><b>Answers while testing</b> <span class="t-dim">(${opt.grade ? "graded" : "not graded"})</span><div id="t-log"></div></div>`;
    $("t-close").onclick = () => toggle(false);
    if ($("t-grade")) $("t-grade").onchange = (e) => { opt.grade = e.target.checked; render(); };
    if ($("t-save")) $("t-save").onchange = (e) => { opt.save = e.target.checked; };
    if ($("t-pin")) $("t-pin").onclick = () => {
      if (!st() || !st().classCode) { G().toast("Sign in with a class code first.", "bad"); return; }
      toggle(false); askPin();
    };
    if ($("t-quick")) $("t-quick").onclick = quickStart;
    el.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));
    renderLog();
    if (!playing) { $("t-body").innerHTML = `<p class="t-dim">The tools need a game running.</p>`; return; }
    ({ go: tabGo, world: tabWorld, progress: tabProgress, jobs: tabJobs, regulars: tabRegulars, shop: tabShop, questions: tabQuestions, rides: tabRides, phone: tabPhone, skills: tabSkills, race: tabRace, state: tabState })[tab]($("t-body"));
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
  // racing set up: sponsor, car, a race fund (FRG.Race.objective() fills the race save's defaults first, or they'd wipe these)
  function raceReady(tried) {
    if (FRG.Race) FRG.Race.objective(st().map);
    const R = st().race || (st().race = {});
    Object.assign(R, { sponsor: 1, car: 1, sponsors: R.sponsors && R.sponsors.length ? R.sponsors : ["Bayside Parts"] }); R.fund = Math.max(1000, R.fund || 0);
    if (tried) R.laps = Math.max(1, R.laps || 0);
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

  /* ------------------------------------------------------------------ Rides: the bicycle, the dirt bike, the electric car */
  function getOff() {
    const s = st(); if (!s.riding) return;
    if (s.ride === "ev") G().exitCar(true);
    else if (s.ride === "boat") {
      // tie the boat up at the landing it came from and put you ashore there
      const bw = FRG.Backwoods, bt = bw.B().boat; s.riding = false; bw.strand();
      const L = bw.LANDINGS[(bt && bt.at) || "wharf"]; if (bt) bt.at = bt.at || "wharf"; G().goMap(L.map, L.land);
    }
    else { s.riding = false; delete s.bikes[s.ride]; }
  }
  // the phone: send any text now, clear them, and see where the goal arrow points
  function tabPhone(b) {
    const s = st(), p = s.phone || (s.phone = {}), got = (id) => (p.got || []).some((g) => g[0] === id), T = FRG.Guide.target();
    b.innerHTML = `<p class="t-dim">Texts come one at a time, when their reason is true (about 25 s apart). Send any now to check the words.</p>
      <div class="t-dim">Goal: ${esc(G().objective())}<br>Arrow: ${T ? `${esc(FRG.World.map().id)} at ${T.x.toFixed(1)}, ${T.y.toFixed(1)}${T.exit ? " (the way out)" : ""}` : "none"} &middot; ${p.arrows === false ? "arrows off" : "arrows on"}</div>
      <h4>Texts</h4><div>${FRG.Phone.MSGS.map((m) => `<button class="t-b" data-ph="${m.id}">${got(m.id) ? "&#10003; " : ""}${esc(m.id)}</button>`).join("")}</div>
      <div><button class="t-b" id="ph-open">Open the phone</button><button class="t-b" id="ph-clear">Clear all texts</button><button class="t-b" id="ph-arr">Arrows on / off</button></div>`;
    b.querySelectorAll("[data-ph]").forEach((x) => (x.onclick = () => { FRG.Phone.send(x.dataset.ph); render(); }));
    $("ph-open").onclick = () => { toggle(false); FRG.Phone.open(); };
    $("ph-clear").onclick = () => { s.phone = { got: [], read: 0, init: 1, arrows: p.arrows }; FRG.Phone.badge(); render(); };
    $("ph-arr").onclick = () => { p.arrows = p.arrows === false; render(); };
  }
  function tabRides(b) {
    const s = st(), f = s.flags || (s.flags = {}), bk = s.bikes || (s.bikes = {}), S = FRG.Story.story(), e = S.ev, P = FRG.EV.PARK.fundy;
    const where = (k) => (s.riding && s.ride === k ? "riding it" : bk[k] ? `parked at ${FRG.Maps[bk[k].map] ? FRG.Maps[bk[k].map].name : bk[k].map}` : "in the garage");
    const evLine = !e ? "not in the game yet (comes at Level 3)" : !e.owned ? `Ines's car, stage "${esc(e.stage)}"` : `yours, ${Math.round((e.kwh / FRG.EV.CAP) * 100)}%${s.riding && s.ride === "ev" ? ", driving" : ""}${e.weak12 ? ", weak 12 V battery" : ""}`;
    const VEH = [["bike", "Bicycle"], ["dirt", "Dirt bike"], ["ev", "Electric car"], ["boatWharf", "Boat at the wharf"], ["boatCove", "Boat at the cove"], ["boatLight", "Boat at the lighthouse"], ["boatBay", "Boat at the race buoys"], ["truck", "Shop truck (trips)"], ["race", "Race car (pit garage)"]];
    b.innerHTML = `<h4>Jump in</h4>
      <p class="t-dim">Puts you in the vehicle right away, ready to drive. It unlocks that vehicle if you don't have it yet.</p>
      <div>${VEH.map(([k, n]) => `<button class="t-b" data-veh="${k}">${n}</button>`).join("")}</div>
      <div><button class="t-b" id="r-all">Complete all quests and events</button></div>
      <p class="t-dim">Get each ride without playing the story, then test it. Keys: bicycle ${esc(FRG.Settings.keyLabel("ride"))}, dirt bike ${esc(FRG.Settings.keyLabel("moto"))}, car: Use to get in and out.</p>
      <h4>Bicycle</h4><div class="t-dim">${f.bikeBuilt ? where("bike") : "not built yet"}</div>
      <div><button class="t-b" id="r-bike">Ride the bicycle now</button></div>
      <h4>Dirt bike</h4><div class="t-dim">${f.dirtReady ? `${where("dirt")}, gas ${(s.fuel || 0).toFixed(1)} of ${G().TANK} L` : "not fixed yet"}</div>
      <div><button class="t-b" id="r-dirt">Ride it now (full tank)</button><button class="t-b" id="r-back">Ride it in the back country</button><button class="t-b" id="r-fuel">Fill the tank</button><button class="t-b" id="r-empty">Almost empty tank</button></div>
      <div><button class="t-b" id="r-break" ${s.riding && s.ride === "dirt" ? "" : "disabled"}>Break down now</button> <span class="t-dim">(while riding it)</span></div>
      <div><button class="t-b" id="r-dirtgarage">Put it back in the garage</button><button class="t-b" id="r-dirtstory">Reset to the start of its story</button></div>
      <h4>Electric car</h4><div class="t-dim">${evLine}</div>
      <div><button class="t-b" id="r-ev">Drive it now (full battery)</button><button class="t-b" id="r-evown">Own it, parked at the garage</button></div>
      <div><button class="t-b" id="r-evfull">Full battery</button><button class="t-b" id="r-evlow">Battery at 10%</button><button class="t-b" id="r-ev12">Weak 12 V battery</button></div>
      <div><button class="t-b" id="r-evstory">Start its story (the tow, Level 3)</button></div>
      <h4>Roads and the town loop</h4>
      <div><button class="t-b" id="r-hwy">Drive Route 2 (car)</button><button class="t-b" id="r-shore">Shore trail (bike)</button><button class="t-b" id="r-shoreev">Shore Road (car)</button><button class="t-b" id="r-log">Logging road (dirt bike)</button></div>
      <div><button class="t-b" id="r-loop">Town loop at 8 pm (bike)</button><button class="t-b" id="r-loopd">Town loop at 8 pm (dirt bike)</button></div>
      <div class="t-dim">Best laps: bicycle ${s.loop && s.loop.best && s.loop.best.bike ? s.loop.best.bike + " s" : "none"}, dirt bike ${s.loop && s.loop.best && s.loop.best.dirt ? s.loop.best.dirt + " s" : "none"}</div>
      <div><button class="t-b" id="r-off">Get off / out</button></div>`;
    const done = (msg) => { G().objectiveChanged(); FRG.World.refresh(); if (msg) G().toast(msg, "good"); render(); };
    const dirtOwned = () => { ["dirtFound", "dirtEngine", "dirtChassis", "dirtReady"].forEach((k) => (f[k] = true)); };
    const evOwned = () => {
      if (!S.ev) S.ev = { heater: s.season === "Winter", l2: false };
      Object.assign(S.ev, { stage: "owned", owned: true, kwh: FRG.EV.CAP, weak12: false });
      if (!(s.riding && s.ride === "ev")) Object.assign(S.ev, { map: "fundy", x: P[0], y: P[1], h: P[2] });
    };
    const boatAt = (k) => {
      const bw = FRG.Backwoods, L = bw.LANDINGS[k], bkS = S.back && typeof S.back === "object" ? S.back : (S.back = {});
      bkS.boat = Object.assign(bkS.boat || {}, { fixed: true, been: Object.assign({ wharf: true, light: true }, bkS.boat && bkS.boat.been) });
      bkS.boat.at = k; G().goMap(L.map, L.land); bw.board(k);
    };
    const jumpIn = (k) => {
      if (busy()) return; getOff(); afterJump();
      if (k === "bike") { f.bikeFrame = f.bikeBuilt = true; delete bk.bike; G().takeBikeOut("bike"); }
      else if (k === "dirt") { dirtOwned(); delete bk.dirt; s.fuel = G().TANK; G().takeBikeOut("dirt"); }
      else if (k === "ev") { evOwned(); G().goMap("fundy", [P[0], P[1] + 1.2]); G().enterCar(P[0], P[1], P[2]); }
      else if (k === "boatWharf") boatAt("wharf");
      else if (k === "boatCove") boatAt("cove");
      else if (k === "boatLight") boatAt("light");
      else if (k === "boatBay") FRG.Regatta.test();
      else if (k === "truck") {
        const pk = S.pickup; pk.uncovered = true; pk.done = FRG.Story.SYSTEMS.map((x) => x.id);
        FRG.Story.TAPES.forEach((_, i) => S.tapes.includes(i) || S.tapes.push(i)); S.truckAt = null;
        G().goMap("garage", FRG.Maps.garage.spawn); setTimeout(() => FRG.Story.truckTrips(), 120);
      } else if (k === "race") {
        raceReady();
        if (closedNow()) s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + 11 * 60;
        G().goMap("speedway", [9, 58.6]); setTimeout(() => FRG.Race.pit(), 120);
      }
      G().objectiveChanged(); FRG.World.refresh(); render();
    };
    b.querySelectorAll("[data-veh]").forEach((x) => (x.onclick = () => jumpIn(x.dataset.veh)));
    $("r-all").onclick = completeAll;
    $("r-bike").onclick = () => { if (busy()) return; getOff(); f.bikeFrame = f.bikeBuilt = true; delete bk.bike; afterJump(); G().takeBikeOut("bike"); render(); };
    $("r-dirt").onclick = () => { if (busy()) return; getOff(); dirtOwned(); delete bk.dirt; s.fuel = G().TANK; afterJump(); G().takeBikeOut("dirt"); render(); };
    $("r-back").onclick = () => { if (busy()) return; getOff(); dirtOwned(); delete bk.dirt; s.fuel = G().TANK; afterJump(); G().takeBikeOut("dirt"); G().goMap("back", FRG.Maps.back.spawn); render(); };
    $("r-fuel").onclick = () => { s.fuel = G().TANK; done("Tank full."); };
    $("r-empty").onclick = () => { s.fuel = 0.2; done("Tank almost empty."); };
    $("r-break").onclick = () => { if (s.riding && s.ride === "dirt") FRG.Trail.breakdown(G().player); };
    $("r-dirtgarage").onclick = () => { if (s.riding && s.ride === "dirt") getOff(); delete bk.dirt; done("The dirt bike is back in bay 2."); };
    $("r-dirtstory").onclick = () => { if (s.riding && s.ride === "dirt") getOff(); delete bk.dirt; ["dirtFound", "dirtEngine", "dirtChassis", "dirtReady"].forEach((k) => delete f[k]); if (f.rebuild && f.rebuild.engine === "dirtBike") delete f.rebuild; done("The dirt bike is under its tarp again."); };
    $("r-ev").onclick = () => { if (busy()) return; getOff(); evOwned(); afterJump(); G().goMap("fundy", [P[0], P[1] + 1.2]); G().enterCar(P[0], P[1], P[2]); render(); };
    $("r-evown").onclick = () => { if (s.riding && s.ride === "ev") getOff(); evOwned(); done("The electric car is yours. It's in front of the garage."); };
    $("r-evfull").onclick = () => { if (S.ev) { S.ev.kwh = FRG.EV.CAP; done("Battery full."); } };
    $("r-evlow").onclick = () => { if (S.ev) { S.ev.kwh = FRG.EV.CAP * 0.1; done("Battery at 10%."); } };
    $("r-ev12").onclick = () => { if (S.ev && S.ev.owned) { if (s.riding && s.ride === "ev") getOff(); S.ev.weak12 = true; done("Weak 12 V battery: use the car to start that scene."); } };
    $("r-evstory").onclick = () => {
      if (busy()) return; getOff(); delete S.ev; delete S.prog.ev_weak12;
      if (s.level < 3) { s.level = 3; s.levelTitle = G().LEVELS[3]; }
      afterJump(); G().goMap("fundy", [9.05, 27.6]); G().goMap("garage", FRG.Maps.garage.spawn); render();
    };
    $("r-off").onclick = () => { getOff(); done(); };
    // put you on a road with the right ride; the 8 pm loop starts by the garage, facing up the trunk road
    const onRoad = (road, ride) => {
      if (busy()) return; getOff(); afterJump();
      if (ride === "ev") { evOwned(); G().goMap("fundy", [P[0], P[1] + 1.2]); G().enterCar(P[0], P[1], P[2]); }
      else { if (ride === "dirt") { dirtOwned(); s.fuel = G().TANK; } else f.bikeFrame = f.bikeBuilt = true; delete bk[ride]; G().takeBikeOut(ride); }
      FRG.Roads.go(road, "fundy"); render();
    };
    $("r-hwy").onclick = () => onRoad("hwy", "ev");
    $("r-shore").onclick = () => onRoad("shore", "bike");
    $("r-shoreev").onclick = () => onRoad("shore", "ev");
    $("r-log").onclick = () => onRoad("log", "dirt");
    const loop = (ride) => {
      if (busy()) return; getOff(); afterJump();
      if (ride === "dirt") { dirtOwned(); s.fuel = G().TANK; } else f.bikeFrame = f.bikeBuilt = true;
      delete bk[ride]; G().takeBikeOut(ride);
      s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + 20 * 60 + 5;
      G().goMap("fundy", [12.5, 28.5]); G().player.h = -Math.PI / 2; render();
    };
    $("r-loop").onclick = () => loop("bike");
    $("r-loopd").onclick = () => loop("dirt");
  }

  /* ------------------------------------------------------------------ Progress */
  const STORY_FLAGS = ["bikeFrame", "bikeBuilt", "classRebuild", "dirtFound", "dirtEngine", "dirtChassis", "dirtReady", "backVisited", "recycled"];
  const PRESETS = {
    "New game": { level: 0, flags: [], done: 0 },
    "Level 1, bike built": { level: 1, flags: ["bikeFrame", "bikeBuilt"], done: 3 },
    "Level 2, engines done": { level: 2, flags: STORY_FLAGS, done: 13, fuel: true },
    "Level 3": { level: 3, flags: STORY_FLAGS, done: 28, fuel: true },
    "Level 4": { level: 4, flags: STORY_FLAGS, done: 48, fuel: true },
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
    if (P.race) raceReady();
    G().objectiveChanged();
    G().toast(`Progress set: ${name}.`, "good");
    render();
  }
  // every quest and event finished, so every vehicle is yours: Red Seal, the bikes, the pickup (shop truck), the electric
  // car, the storm, the town events, the back country (Walt's boat), the errands, every townsperson's scenes, racing
  function completeAll() {
    if (busy()) return;
    getOff();
    const s = st(), f = s.flags || (s.flags = {}), S = FRG.Story.story(), now = s.dayCount, ago = Math.max(1, now - 3);
    STORY_FLAGS.forEach((k) => (f[k] = true));
    f.backSeen = ["lookout", "cove", "mine"];
    delete f.rebuild;
    if (FRG.Errands) { const E = f.errands || (f.errands = {}); Object.keys(FRG.Errands.LIST).forEach((k) => (E[k] = 1)); }
    if ((s.level || 0) < 5) { s.level = 5; s.levelTitle = G().LEVELS[5]; }
    s.blockDue = 0; s.fuel = G().TANK;
    const J = FRG.Jobs.state(); J.done = Math.max(J.done || 0, 70);
    S.pickup.uncovered = true; S.pickup.done = FRG.Story.SYSTEMS.map((x) => x.id); S.tapes = FRG.Story.TAPES.map((_, i) => i);
    S.arc.lube = S.arc.lube || ago; S.fleet = Math.max(S.fleet || 0, 3);
    const P = FRG.EV.PARK.fundy, e = S.ev || (S.ev = { heater: false, l2: false });
    Object.assign(e, { stage: "owned", owned: true, kwh: FRG.EV.CAP, weak12: false });
    if (!e.map) Object.assign(e, { map: "fundy", x: P[0], y: P[1], h: P[2] });
    S.storm = { day: ago, tasks: { plow: 1, ambulance: 1, power: 1, dairy: 1 }, told: true, done: true, doneDay: ago };
    if (FRG.Events) FRG.Events.DEFS.forEach((d) => {
      const t = {}; d.tasks.forEach((x) => (t[x.id] = 1));
      S.events[d.id] = { day: ago, tasks: t, told: true, done: true, doneDay: ago, prize: d.id === "fair" ? 1 : undefined };
    });
    const bk = S.back && typeof S.back === "object" ? S.back : (S.back = {});
    bk.fire = { phase: "done", day: ago }; bk.radio = { told: true, done: true }; bk.mine = { done: true, day: ago };
    bk.boat = { fixed: true, at: (bk.boat && bk.boat.at) || "wharf", been: { wharf: true, light: true } };
    bk.regatta = Object.assign({ races: 0, wins: 0, best: null }, bk.regatta);
    if (!bk.regatta.wins) Object.assign(bk.regatta, { races: Math.max(1, bk.regatta.races), wins: 1 });
    for (const id of Object.keys(FRG.Cast.PEOPLE)) {
      const fr = s.friends || (s.friends = {}), r = fr[id] || (fr[id] = { pts: 0, day: 0, seen: 0 });
      Object.assign(r, { pts: 50, seen: 3, met: true });
    }
    raceReady(true);
    afterJump(); FRG.World.refresh();
    G().toast("Everything is done: all quests, events and vehicles.", "good");
    render();
  }
  function tabProgress(b) {
    const f = st().flags || {};
    const keys = [...new Set(STORY_FLAGS.concat(Object.keys(f).filter((k) => typeof f[k] === "boolean")))];
    b.innerHTML = `<p class="t-dim">Presets set the level and the main story flags. The goal line on screen shows what's next.</p>
      <div>${Object.keys(PRESETS).map((n) => `<button class="t-b" data-p="${esc(n)}">${esc(n)}</button>`).join("")}</div>
      <div><button class="t-b" id="t-all"><b>Complete all quests and events</b></button> <span class="t-dim">(Red Seal, every vehicle unlocked)</span></div>
      ${FRG.Book ? `<h4>Collection book</h4>
      <p class="t-dim">${Object.entries(FRG.Book.counts()).map(([k, c]) => `${({ m: "Machines", p: "Parts", f: "Faults" })[k]} ${c.got}/${c.of}`).join(", ")}</p>
      <div><button class="t-b" id="t-bk-fill">Fill all</button><button class="t-b" id="t-bk-clear">Clear</button><button class="t-b" id="t-bk-re">Back-fill from log</button><button class="t-b" id="t-bk-open">Open</button></div>` : ""}
      ${FRG.Assess ? `<h4>Mr. Ainsley's skills check</h4>
      <p class="t-dim">${Object.entries(FRG.Assess.KINDS).map(([k, n]) => { const r = (st().assess || {})[k]; return `${n}: ${r ? `${r.score}/${Object.keys(r.ans).length} (${FRG.Assess.unsure(r)} not sure)` : "not taken"}`; }).join(" &middot; ")}. Due now: ${esc(FRG.Assess.due() || "none")}.</p>
      <div>${Object.entries(FRG.Assess.KINDS).map(([k, n]) => `<button class="t-b" data-as="${k}">Run ${esc(n.toLowerCase())}</button>`).join("")}<button class="t-b" id="t-as-clear">Clear</button></div>` : ""}
      ${FRG.Backwoods ? `<h4>Back country</h4>
      <p class="t-dim">${esc(FRG.Backwoods.status())}</p>
      <div>${[["fire", "Fire at the lookout"], ["call", "Start the fire call"], ["radio", "Radio task"], ["mine", "Mine flooding"], ["boat", "Boat to fix"], ["fixed", "Boat fixed, at the cove"], ["regatta", "Boat race (bay)"], ["reset", "Reset"]].map(([k, n]) => `<button class="t-b" data-bw="${k}">${n}</button>`).join("")}</div>` : ""}
      <h4>Flags</h4>
      <div class="t-flags">${keys.map((k) => `<label><input type="checkbox" data-f="${k}" ${f[k] ? "checked" : ""}> ${k}</label>`).join("")}</div>
      <h4>Town events</h4>
      <div class="t-list">${FRG.Events ? FRG.Events.DEFS.map((d) => `<div class="t-row"><span class="t-name">${esc(d.title)}</span> <span class="t-dim">L${d.level} &middot; ${esc(d.seasons.join("/"))} &middot; ${esc(FRG.Events.status(d.id) || "not yet")}</span><span class="t-acts"><button class="t-b" data-ev="${d.id}|today">Start today</button><button class="t-b" data-ev="${d.id}|tomorrow">Tomorrow</button><button class="t-b" data-ev="${d.id}|reset">Reset</button></span></div>`).join("") : ""}</div>
      <p class="t-dim">Start today sets it on now (8 AM) and takes you there. Tomorrow sends the text; sleep to start it. Reset clears it.</p>
      <h4>Townsfolk friendship</h4>
      <div class="t-list">${Object.entries(FRG.Cast.PEOPLE).map(([id, P]) => `<div class="t-row"><span class="t-name">${esc(P.name)}</span> <span class="t-dim">${FRG.Cast.hearts(id)} hearts</span><span class="t-acts"><button class="t-b" data-talk="${id}">Talk</button><button class="t-b" data-friend="${id}">+ Friend</button></span></div>`).join("")}</div>
      <p class="t-dim">Talking runs their next scene. "+ Friend" adds a heart, so their next scene is ready.</p>`;
    b.querySelectorAll("[data-p]").forEach((x) => (x.onclick = () => preset(x.dataset.p)));
    $("t-all").onclick = completeAll;
    if ($("t-bk-fill")) {
      $("t-bk-fill").onclick = () => { FRG.Book.fill(); G().toast("Collection book filled."); render(); };
      $("t-bk-clear").onclick = () => { FRG.Book.clear(); G().toast("Collection book cleared."); render(); };
      $("t-bk-re").onclick = () => { const n = FRG.Book.refill(); G().toast(`Back-filled ${n.length} entries from the save.`); render(); };
      $("t-bk-open").onclick = () => { afterJump(); FRG.Book.open(); };
    }
    b.querySelectorAll("[data-as]").forEach((x) => (x.onclick = () => { if (!busy()) { afterJump(); FRG.Assess.run(x.dataset.as); } }));
    b.querySelectorAll("[data-bw]").forEach((x) => (x.onclick = () => { if (busy()) return; afterJump(); if (x.dataset.bw === "regatta") FRG.Regatta.test(); else FRG.Backwoods.test(x.dataset.bw); render(); }));
    if ($("t-as-clear")) $("t-as-clear").onclick = () => { st().assess = {}; G().toast("Skills check cleared."); render(); };
    b.querySelectorAll("[data-f]").forEach((x) => (x.onchange = () => { const fl = st().flags; if (x.checked) fl[x.dataset.f] = true; else delete fl[x.dataset.f]; G().objectiveChanged(); }));
    b.querySelectorAll("[data-ev]").forEach((x) => (x.onclick = () => {
      if (busy()) return;
      const [id, when] = x.dataset.ev.split("|");
      if (when === "reset") { FRG.Events.reset(id); G().toast("Event reset."); render(); return; }
      const d = FRG.Events.start(id, when);
      if (when === "today") { const t = d.tasks[0]; getOff(); afterJump(); G().goMap(t.map, [t.at[0], t.at[1] + 1.2]); }
      G().toast(when === "today" ? `${d.title}: on now.` : `${d.title}: tomorrow.`, "good"); render();
    }));
    b.querySelectorAll("[data-talk]").forEach((x) => (x.onclick = () => { if (!busy()) FRG.Cast.talk(x.dataset.talk); }));
    b.querySelectorAll("[data-friend]").forEach((x) => (x.onclick = () => {
      FRG.Cast.add(x.dataset.friend, 10);
      G().toast(`${FRG.Cast.PEOPLE[x.dataset.friend].name}: friendship up.`); render();
    }));
  }

  /* ------------------------------------------------------------------ Skills (the skill wall) */
  // the events of one clean work order of that system, as FRG.Jobs would record them
  function fakeJob(sys, score) {
    const s = st(), Gr = FRG.Grades, y = Gr.SYSTEMS.find((q) => q.id === sys);
    const job = y.jobs ? y.jobs[0] : "recycling", out = y.jobs ? Object.values(FRG.JobData.get(job).tags) : y.outcomes;
    const steps = y.jobs ? ["think", "test", "diagnose", "repair", "writeup", "question"] : ["sort"];
    s.events = s.events || [];
    steps.forEach((step, i) => s.events.push([Gr.today(), y.jobs ? s.dayCount : s.dayCount + s.events.length, s.level || 0, out[i % out.length], score, 1, 0, job, step]));
  }
  function tabSkills(b) {
    const Gr = FRG.Grades, S = FRG.Skills;
    b.innerHTML = `<p class="t-dim">Tiers come from the events (clean jobs: no hints). "Show" sets what the wall shows, not saved. "+ Job" adds one clean job's events at that score (the real way; saved only if saving is on).</p>
      <p><button class="t-b" id="t-skwall">Go to the wall</button><button class="t-b" id="t-skopen">Open the panel</button><button class="t-b" id="t-skreal">Show real tiers</button></p>
      <div class="t-list">${Gr.SYSTEMS.map((y) => { const inf = S.info(y.id);
        return `<div class="t-row"><span class="t-name"><b>${esc(y.name)}</b> <span class="t-dim">${esc(S.tierName(S.tier(y.id)))}${S.tier(y.id) !== inf.tier ? ` (events give ${inf.tier}, saved ${st().skills[y.id] || 0})` : ""}<br>
          ${inf.runs} runs; clean at 70/80/90%: ${inf.count.join(" / ")}. Next: ${esc(Gr.skillNext(inf, y))}</span></span>
          <span class="t-acts">${[0, 1, 2, 3].map((n) => `<button class="t-b" data-skt="${y.id}|${n}">${n}</button>`).join("")}<button class="t-b" data-skj="${y.id}|95">+ Job 95</button><button class="t-b" data-skj="${y.id}|60">+ Job 60</button></span></div>`; }).join("")}</div>`;
    $("t-skwall").onclick = () => { if (busy()) return; jump("garage", [6.05, 1.3]); };
    $("t-skopen").onclick = () => { if (!busy()) S.open(); };
    $("t-skreal").onclick = () => { S.clearTest(); render(); };
    b.querySelectorAll("[data-skt]").forEach((x) => (x.onclick = () => { const [id, n] = x.dataset.skt.split("|"); S.setTest(id, Number(n)); render(); }));
    b.querySelectorAll("[data-skj]").forEach((x) => (x.onclick = () => {
      const [id, sc] = x.dataset.skj.split("|"); fakeJob(id, Number(sc));
      const up = S.check(); if (up.length) G().toast(`New on the skill wall: ${up.map((u) => u.sys.tool + " " + Gr.TIERS[u.tier - 1].name).join(", ")}.`, "good");
      if (FRG.World.map().id === "garage") FRG.World.refresh();
      render();
    }));
  }

  /* ------------------------------------------------------------------ Jobs */
  function tabJobs(b) {
    const T = FRG.JobData.TEMPLATES, a = FRG.Jobs.current();
    b.innerHTML = `${a ? `<p>In bay 1: <b>${esc(a.title)}</b> (${esc(a.v.id)}), step ${esc(a.step)}. <button class="t-b" id="t-work">Open it</button><button class="t-b" id="t-clear">Clear bay 1</button></p>` : ""}
      <p class="t-dim">Start puts the job in bay 1 (replacing what's there), takes you to the garage and opens it. A new job also needs its part from Bayside Parts: tick "free parts" to have it on the shelf.</p>
      <label><input type="checkbox" id="t-parts" checked> Free parts (put the job's part on the shelf)</label>
      ${featBox()}
      <div class="t-list">${T.map((t) => `<div class="t-row t-job"><span class="t-name"><b>${esc(t.title)}</b> <span class="t-dim">L${t.level || 0} ${esc(t.machine || "")}</span></span>
        <span class="t-acts">${t.variants.map((v) => `<button class="t-b" data-job="${t.id}|${v.id}" title="${esc(v.diag || v.id)}">${esc(v.id)}</button>`).join("")}</span></div>`).join("")}</div>`;
    if ($("t-work")) $("t-work").onclick = () => { afterJump(); FRG.Jobs.work(); };
    if ($("t-clear")) $("t-clear").onclick = () => { FRG.Jobs.state().active = null; if (FRG.World.map().id === "garage") FRG.World.refresh(); G().objectiveChanged(); render(); };
    featWire(b);
    b.querySelectorAll("[data-job]").forEach((x) => (x.onclick = () => {
      if (busy()) return;
      const [tid, vid] = x.dataset.job.split("|");
      startJob(FRG.Jobs.makeOrder(tid, vid));
    }));
  }
  // put an order in bay 1 (or its site), go there and open it
  function startJob(order) {
    const J = FRG.Jobs.state();
    J.board = J.board.filter((o) => o.id !== order.id);
    J.active = order;
    const job = FRG.Jobs.current();
    if ($("t-parts").checked && job.v.part) { const inv = st().inv || (st().inv = {}); inv[job.v.part] = Math.max(1, inv[job.v.part] || 0); }
    afterJump();
    // a job done on site (FRG.Onsite): go to its work spot instead
    const S = FRG.Onsite && FRG.Onsite.site(job), to = S ? S.map : "garage";
    if (st().map !== to) G().goMap(to, S ? [S.at[0], S.at[1] + 0.6] : undefined);
    else FRG.World.refresh();
    setTimeout(() => FRG.Jobs.work(), 150);
    render();
  }
  // today's featured job (FRG.Featured)
  function featBox() {
    const Fe = FRG.Featured; if (!Fe) return "";
    const o = Fe.todayOrder(), f = Fe.state();
    return `<h4>Today's featured job</h4>
      <div class="t-dim">${o ? `${esc(o.id)}: <b>${esc(FRG.JobData.get(o.tpl).title)}</b> (${esc(Fe.tag(o))}, variant ${esc(o.variant)}${o.due ? `, by ${o.due}:00` : ""}), ${FRG.Jobs.state().active === o ? "in bay 1" : "on the desk"}` : f.done && f.day === st().dayCount ? "Done today." : "None today (it starts after the first job)."}</div>
      <div>${Object.entries(Fe.TWISTS).map(([k, T]) => `<button class="t-b" data-feat="${k}">${esc(T.name)}</button>`).join("")}<span class="t-dim"> puts a new one on the desk</span></div>
      <div><button class="t-b" id="t-fstart" ${o && FRG.Jobs.state().active !== o ? "" : "disabled"}>Start it in bay 1</button><button class="t-b" id="t-ftext" ${o ? "" : "disabled"}>Text about it</button><button class="t-b" id="t-flate">Clock to 4 PM</button><button class="t-b" id="t-fday">Pick again (as a new morning)</button></div>`;
  }
  function featWire(b) {
    const Fe = FRG.Featured; if (!Fe) return;
    b.querySelectorAll("[data-feat]").forEach((x) => (x.onclick = () => {
      const J = FRG.Jobs.state(); if (!J.done) J.done = 1;
      const o = Fe.force(x.dataset.feat);
      G().toast(o ? `Featured: ${Fe.tag(o)}, ${FRG.JobData.get(o.tpl).title}.` : "No job at this level fits that twist. Raise the level.");
      G().objectiveChanged(); render();
    }));
    if ($("t-fstart")) $("t-fstart").onclick = () => { if (!busy()) { const o = Fe.todayOrder(); if (o) startJob(o); } };
    if ($("t-ftext")) $("t-ftext").onclick = () => { FRG.Phone.send("featured"); };
    $("t-flate").onclick = () => { const s = st(); s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + 16 * 60; render(); };
    $("t-fday").onclick = () => { const J = FRG.Jobs.state(); if (!J.done) J.done = 1; Fe.state().day = 0; Fe.morning(); G().objectiveChanged(); render(); };
  }

  /* ------------------------------------------------------------------ Regulars */
  /* ------------------------------------------------------------------ Shop: reputation and upgrades */
  function tabShop(b) {
    const Rp = FRG.Rep, U = FRG.Upgrades, s = st(), J = FRG.Jobs.state();
    b.innerHTML = `<h4>Reputation</h4>
      <div class="t-dim">${s.rep} of 100 = ${Rp.stars()} stars. Labour pays x${Rp.mult({}).toFixed(1)}. Comebacks waiting: ${Rp.list().map((c) => `${esc(c.tpl)} ${esc(c.v)} (day ${c.d})`).join(", ") || "none"}.</div>
      <div>${[0, 1, 1.5, 2.5, 3.5, 4, 4.5, 5].map((n) => `<button class="t-b" data-rs="${n}">${n} stars</button>`).join("")}</div>
      <div><button class="t-b" id="sh-cb">Book a comeback (first desk order) for tomorrow</button><button class="t-b" id="sh-cbnow">Comebacks arrive now</button><button class="t-b" id="sh-sp">Special request now</button></div>
      <h4>Upgrades</h4>
      <div class="t-dim">Cash: $${Math.floor(s.cash)}</div>
      <div><button class="t-b" id="sh-cash">+$500 cash</button><button class="t-b" id="sh-all">Own them all</button><button class="t-b" id="sh-none">Clear them all</button><button class="t-b" id="sh-open">Open the Shop plans board</button></div>
      <div class="t-list">${U.LIST.map((u) => `<div class="t-row"><span class="t-name"><b>${esc(u.name)}</b> <span class="t-dim">$${u.cost} &middot; ${esc(u.does)}</span></span>
        <span class="t-acts">${U.has(u.id) ? `<button class="t-b" data-uc="${u.id}">Remove</button>` : `<button class="t-b" data-ug="${u.id}">Own it</button>`}</span></div>`).join("")}</div>
      <h4>Rewards (thank-you board)</h4>
      <div class="t-dim">Cards: ${FRG.Rewards.state().cards.length}. Milestones: ${Object.keys(FRG.Rewards.state().miles).join(", ") || "none"}. Clean jobs since the last surprise: ${FRG.Rewards.state().since}.</div>
      <div><button class="t-b" id="sh-card">Add a thank-you card</button><button class="t-b" id="sh-miles">All milestones</button><button class="t-b" id="sh-rwclear">Clear the board</button><button class="t-b" id="sh-next">Show "Next up"</button></div>`;
    $("sh-card").onclick = () => { const R = FRG.Rewards.state(); R.cards.push({ who: "Test Customer", line: "Thank you! It runs like new.", d: s.dayCount }); if (FRG.World.map().id === "garage") FRG.World.refresh(); render(); };
    $("sh-miles").onclick = () => { const R = FRG.Rewards.state(); FRG.Rewards.MILES.forEach((m) => (R.miles[m.id] = s.dayCount)); if (FRG.World.map().id === "garage") FRG.World.refresh(); render(); };
    $("sh-rwclear").onclick = () => { st().rewards = {}; if (FRG.World.map().id === "garage") FRG.World.refresh(); render(); };
    $("sh-next").onclick = () => { if (!busy()) G().openModal("Next up", FRG.Rewards.nextUp() || "<p>Nothing.</p>"); };
    b.querySelectorAll("[data-rs]").forEach((x) => (x.onclick = () => { s.rep = Number(x.dataset.rs) * 20; G().objectiveChanged(); render(); }));
    $("sh-cb").onclick = () => {
      const o = J.board.find((x) => !x.mach && !x.back) || J.active;
      if (!o) return G().toast("No work order to use.");
      Rp.book(o, "Last time the fault was guessed, not found with a test. The real fault was still there.");
      Rp.list()[Rp.list().length - 1].d = s.dayCount + 1; render();
    };
    $("sh-cbnow").onclick = () => { Rp.list().forEach((c) => (c.d = s.dayCount)); Rp.newDay(); if (FRG.World.map().id === "garage") FRG.World.refresh(); render(); };
    $("sh-sp").onclick = () => {
      const keep = s.rep; if (Rp.stars() < 4) s.rep = 80;
      const t = FRG.JobData.TEMPLATES.filter((x) => (x.level || 0) === (s.level || 0) + 1);
      if (!t.length) { s.rep = keep; return G().toast("No job at the next level."); }
      J.board.push(FRG.Jobs.makeOrder(t[Math.floor(Math.random() * t.length)].id, null, { special: true }));
      G().toast("A special request is on the desk."); render();
    };
    $("sh-cash").onclick = () => { s.cash += 500; render(); };
    $("sh-all").onclick = () => { U.LIST.forEach((u) => U.give(u.id)); render(); };
    $("sh-none").onclick = () => { U.clear(); render(); };
    $("sh-open").onclick = () => { if (!busy()) U.open(); };
    b.querySelectorAll("[data-ug]").forEach((x) => (x.onclick = () => { U.give(x.dataset.ug); render(); }));
    b.querySelectorAll("[data-uc]").forEach((x) => (x.onclick = () => { U.clear(x.dataset.uc); render(); }));
  }

  function tabRegulars(b) {
    const R = FRG.Regulars, L = R.list(), J = FRG.Jobs.state();
    b.innerHTML = `<p class="t-dim">Each regular's machine comes in at its time of year (a text 2 days ahead). A job done badly comes back in 3 to 5 days. "Visit" puts a work order on the board; "To bay 1" puts it straight in bay 1 (with free parts).</p>
      <div><button class="t-b" id="rg-morning">Run the morning check now</button> <span class="t-dim">Day ${st().dayCount}, ${esc(st().season)}. Jobs done: ${J.done || 0}${(J.done || 0) < 1 ? " (regulars start after the first job)" : ""}</span></div>
      <div class="t-list">${L.map((m) => `<div class="t-row t-job"><span class="t-name"><b>${esc(m.name)}</b> <span class="t-dim">${esc(FRG.Cast.PEOPLE[m.owner].name)}, ${FRG.Cast.hearts(m.owner)} hearts &middot; ${esc(m.use)} &middot; next: ${esc(m.nextText)}${m.due.length ? ` &middot; due: ${esc(m.due.join(", "))}` : ""}${m.back ? ` &middot; comes back day ${m.back.d}` : ""}${m.inShop ? " &middot; <b>in the shop</b>" : ""}</span>
          <details><summary class="t-dim">History (${m.hist.length})</summary>${m.hist.map((h) => `<div class="t-dim">Day ${h.d} (${esc(R.when(h.d))}): ${esc(h.what)} [${esc(h.q)}${h.back ? ", came back" : ""}]${h.tpl ? ` ${esc(h.tpl)} ${esc(h.v)}` : ""}</div>`).join("")}</details></span>
        <span class="t-acts"><button class="t-b" data-rv="${m.id}">Visit</button><button class="t-b" data-rb="${m.id}">Comeback</button><button class="t-b" data-rw="${m.id}">To bay 1</button><button class="t-b" data-rc="${m.id}">Clear history</button></span></div>`).join("")}</div>`;
    $("rg-morning").onclick = () => { R.newDay(); render(); };
    b.querySelectorAll("[data-rv]").forEach((x) => (x.onclick = () => { R.visit(x.dataset.rv); render(); }));
    b.querySelectorAll("[data-rb]").forEach((x) => (x.onclick = () => { R.visit(x.dataset.rb, true); render(); }));
    b.querySelectorAll("[data-rc]").forEach((x) => (x.onclick = () => { R.clear(x.dataset.rc); G().toast("History cleared (the old shop records come back)."); render(); }));
    b.querySelectorAll("[data-rw]").forEach((x) => (x.onclick = () => {
      if (busy()) return;
      const id = x.dataset.rw;
      if (J.active && J.active.mach === id) { afterJump(); FRG.Jobs.work(); return; }
      let i = J.board.findIndex((o) => o.mach === id);
      if (i < 0 && R.visit(id)) i = J.board.length - 1;
      if (i < 0) return;
      J.active = J.board.splice(i, 1)[0];
      const job = FRG.Jobs.current();
      if (job.v.part) { const inv = st().inv || (st().inv = {}); inv[job.v.part] = Math.max(1, inv[job.v.part] || 0); }
      afterJump();
      if (st().map !== "garage") G().goMap("garage"); else FRG.World.refresh();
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
    else if (src === "bus") FRG.Places.BUS_QS.forEach((Q, i) => out.push({ from: `Bus ride ${i + 1}`, Q: Object.assign({ pic: Q.pic || "bus" }, Q) }));
    else if (src === "flip" && FRG.Flip) Object.entries(FRG.Flip.FAULTS).forEach(([k, list]) => list.forEach((fl) => fl.steps.forEach((st, i) => st.q && out.push({ from: `Fix and flip: ${FRG.Flip.KINDS[k].name}, ${fl.tag}`, Q: Object.assign({ pic: FRG.Flip.KINDS[k].pic }, st) }))));
    else if (src === "events" && FRG.Events) FRG.Events.DEFS.forEach((d) => d.tasks.forEach((t) => t.steps.forEach((s) => s.q && out.push({ from: `${d.title}: ${t.title}`, Q: Object.assign({}, s, { pic: s.read || s.pic, picOpts: s.opts, answer: s.answer || 0 }) }))));
    else if (src === "assess" && FRG.Assess) FRG.Assess.POOL.forEach((q) => out.push({ from: `Skills check: ${FRG.Assess.AREAS.find((a) => a.id === q.area).name}`, Q: { outcome: q.out || "", pic: q.pic, picOpts: q.picOpts, q: q.q, options: q.o, answer: 0, why: "Baseline question: not marked in the game." } }));
    else if (src === "errands" && FRG.Errands) Object.values(FRG.Errands.LIST).forEach((E) => E.steps.forEach((st, i) => st.q && out.push({ from: `${E.title}, step ${i + 1}`, Q: st })));
    return out;
  }
  function tabQuestions(b) {
    // the question banks hold every answer: teachers only
    if (!trusted) { b.innerHTML = `<p class="t-dim">The question banks and their answers need the teacher PIN. Sign in with your class code, then press "Teacher PIN to save".</p>`; return; }
    const srcs = [["jobs", "Jobs"]].concat(Object.keys(FRG.Blocks.BANKS).map((k) => ["block" + k, `Training block ${k}`]), [["assess", "Skills check"], ["cast", "Townsfolk"], ["race", "Racing"], ["events", "Town events"], ["errands", "Neighbours' errands"], ["bus", "Bus rides"], ["flip", "Fix and flip"]]);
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
    $("t-rready").onclick = () => { raceReady(); render(); };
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

  /* ------------------------------------------------------------------ the hidden way in, for teachers
     Click your name (top left) 5 times quickly, then type the class's teacher PIN: the one set when the class code
     was made on the teacher dashboard (checked by FRG.CloudSync.teacherCheck, with the same lockout). Then the panel
     works as with ?test (nothing graded or saved) until the page is reloaded. */
  function enable() {
    if (on) return;
    on = true; guard(); build(); document.body.classList.add("testing");
  }
  function askPin(err) {
    const code = String((st() && st().classCode) || "").toUpperCase().trim();
    G().openModal("Teacher test panel", `<p>Teachers only. Type the teacher PIN for class <b>${esc(code)}</b>: the one you set when you made the class code.</p>
      <p><input id="tp-pin" type="password" maxlength="24" autocomplete="off" style="width:100%;max-width:240px"></p>
      <p class="item-meta" id="tp-err" style="color:#9b2c1f;min-height:1.2em">${esc(err || "")}</p>
      <div class="dialog-actions"><button class="btn" id="tp-no">Cancel</button><button class="btn btn-primary" id="tp-go">Unlock</button></div>`);
    const inp = $("tp-pin"), go = $("tp-go");
    $("tp-no").onclick = () => G().closeModal();
    const submit = async () => {
      if (go.disabled) return;
      go.disabled = true; $("tp-err").textContent = "Checking...";
      let r; try { r = await FRG.CloudSync.teacherCheck(code, inp.value); } catch (e) { r = { ok: false, error: e.message }; }
      if (!$("tp-pin")) return;                       // the window was closed while checking
      if (!r.ok) { askPin(r.error || "That didn't work."); return; }
      const was = on;
      trusted = true; G().closeModal(); enable(); toggle(true);
      G().toast(was ? "PIN checked. The panel can save and count grades now." : "Test panel on. Nothing you do is graded or saved until you reload the page.", "good");
    };
    go.onclick = submit;
    ["keydown", "keyup"].forEach((t) => inp.addEventListener(t, (e) => { e.stopPropagation(); if (t === "keydown" && e.key === "Enter") { e.preventDefault(); submit(); } }));
    setTimeout(() => inp.focus(), 0);
  }
  let clicks = [];
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest("#hud-name")) return;
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 2500); clicks.push(now);
    if (clicks.length < 5) return;
    clicks = [];
    if (on) { toggle(true); return; }
    if (G().modalOpen && G().modalOpen()) return;
    askPin();
  });

  return { get on() { return on; }, open: () => on && toggle(true), enable, opt };
})();
