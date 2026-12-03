window.FRG = window.FRG || {};

/**
 * FRG.Game: the game state, the clock, the player, maps, riding, energy, the HUD, menus and sign-in.
 *
 *   state                        everything that gets saved (cloud + this device)
 *   openModal(t, html, {wide})   the one dialog box (Settings, work orders and shops use it)
 *   toast(msg, kind)             a short message at the bottom of the screen
 *   goMap(id, [x, y])            load another map (the garage inside, the city...)
 *   addMinutes(m), useEnergy(n), sleep()
 *   objective()                  the player's next goal, in one plain sentence (shown on the HUD)
 *   checkLevel(), jobsToNext()   levels are counted in jobs; each ends with a training block at the college
 */
FRG.Game = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const SEASONS = ["Autumn", "Winter", "Spring", "Summer"];
  const DAYS_PER_SEASON = 14;
  const LEVELS = ["Helper", "Apprentice Level 1", "Apprentice Level 2", "Apprentice Level 3", "Apprentice Level 4", "Red Seal Technician"];
  const LEVEL_JOBS = [3, 10, 15, 20, 20];      // jobs to finish at each level before its training block

  function freshState() {
    return {
      v: 2,
      classCode: "", shopName: "", pin: "",
      level: 0, levelTitle: LEVELS[0], levelJobs: 0, blockDue: 0,
      cash: 40, owed: 0, rep: 50, energy: 100,
      dayCount: 1, season: "Autumn", timeMin: 7 * 60, weather: "Sunny",
      appearance: { skin: "#e8b48a", hair: "#3b2618", shirt: "#2f5d8c", pants: "#2a3440" },
      map: "fundy", pos: null, riding: false,
      inv: {}, flags: {}, jobs: null, evidence: {}, log: [],
      savedAt: 0
    };
  }
  let state = freshState();
  let playing = false;

  /* ------------------------------------------------------------ weather */
  function rollWeather(day, season) {
    const s = (day * 9301 + 49297) % 233280, r = s / 233280;
    const table = { Autumn: [["Sunny", .35], ["Cloudy", .3], ["Rain", .25], ["Breezy", .1]], Winter: [["Sunny", .3], ["Cloudy", .45], ["Breezy", .25]], Spring: [["Sunny", .35], ["Cloudy", .25], ["Rain", .3], ["Breezy", .1]], Summer: [["Sunny", .6], ["Cloudy", .2], ["Rain", .12], ["Breezy", .08]] }[season];
    let acc = 0; for (const [w, p] of table) { acc += p; if (r < acc) return w; }
    return "Sunny";
  }
  const WEATHER_ICON = { Sunny: "☀", Cloudy: "☁", Rain: "☂", Breezy: "≋" };

  /* ------------------------------------------------------------ maps and the player */
  const player = { x: 0, y: 0, face: "front", flip: false, step: 0, walk: 0, frames: null, img: null };
  function placePlayer(pos) {
    const M = FRG.World.map();
    let p = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) ? pos : { x: M.spawn[0], y: M.spawn[1] };
    // never leave the player stuck inside something: step outward to the nearest open spot
    if (FRG.World.blocked(p.x, p.y)) {
      search: for (let r = 1; r < 12; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        const x = Math.floor(p.x) + i + 0.5, y = Math.floor(p.y) + j + 0.5;
        if (!FRG.World.blocked(x, y)) { p = { x, y }; break search; }
      }
    }
    player.x = p.x; player.y = p.y;
  }
  function refreshLook() { player.frames = state.riding ? FRG.Art.rider(state.appearance) : FRG.Art.person(state.appearance); player.r = state.riding ? 0.3 : 0.2; player.footY = state.riding ? 6 : 4; }
  function goMap(id, at) {
    const fade = $("fade"); fade.classList.add("on");
    if (!FRG.Maps[id].outdoor && state.riding) state.riding = false;
    state.map = id;
    FRG.World.load(id);
    placePlayer(at ? { x: at[0], y: at[1] } : null);
    refreshLook(); near = null; npcPeople = null;
    if (FRG.Audio) FRG.Audio.sfx("door");
    setTimeout(() => fade.classList.remove("on"), 60);
    objectiveChanged();
  }
  function takeBikeOut() {
    closeModal();
    goMap("fundy", [7, 26.9]);
    state.riding = true; refreshLook();
    toast(`On the bike. Press ${FRG.Settings.keyLabel("ride")} to get off.`, "good");
  }
  function toggleRide() {
    if (!state.flags.bikeBuilt) return;
    if (!FRG.World.map().outdoor) { toast("Take the bike outside first."); return; }
    if (!state.riding && state.energy < 3) { toast("You're too tired to pedal. Eat something first.", "bad"); return; }
    state.riding = !state.riding; refreshLook();
    if (state.riding && FRG.World.blocked(player.x, player.y)) { state.riding = false; refreshLook(); }
  }
  // people standing in the current map (the mentor...)
  let npcPeople = null;
  function npcs() {
    if (!npcPeople) npcPeople = (FRG.World.map().npcs || []).map((n) => ({ x: n.x, y: n.y, face: "front", flip: !!n.flip, step: 0, frames: FRG.Art.person(n.look), when: n.when }));
    return npcPeople.filter((n) => !n.when || n.when());
  }

  const held = new Set();
  const pad = { up: false, down: false, left: false, right: false };
  const ARROWS = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right" };
  function dirHeld(id) { return pad[id] || held.has(FRG.Settings.key(id)) || [...held].some((k) => ARROWS[k] === id); }

  // screen-relative movement: "up" on screen is tile direction (-1, -1)
  function movePlayer(dt) {
    let sx = 0, sy = 0;
    if (dirHeld("up")) sy -= 1; if (dirHeld("down")) sy += 1; if (dirHeld("left")) sx -= 1; if (dirHeld("right")) sx += 1;
    if (!sx && !sy) { player.step = 0; player.walk = 0; useEnergy(0.003 * dt / 1000 * 60 / 60); return false; }
    const len = Math.hypot(sx, sy); sx /= len; sy /= len;
    // screen (sx, sy) -> tiles: x - y = sx * 2, x + y = sy * 2 (a tile is twice as wide as tall)
    let dx = sx + sy, dy = sy - sx;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const tired = state.energy <= 0;
    if (tired && state.riding) { state.riding = false; refreshLook(); toast("You're out of energy. Eat something at the diner.", "bad"); }
    const sprint = held.has(FRG.Settings.key("sprint")) && !tired;
    const speed = (state.riding ? (sprint ? 10 : 7.5) : tired ? 2.4 : sprint ? 6.2 : 3.6) * dt / 1000;
    // energy per real second: riding and hurrying use more
    useEnergy((state.riding ? (sprint ? 0.05 : 0.03) : sprint ? 0.025 : 0.01) * dt / 1000);
    const moved = FRG.World.move(player, dx * speed, dy * speed, player.r);
    player.face = sy < 0 ? "back" : "front";
    player.flip = sy < 0 ? sx > 0 : sx < 0;
    if (moved) {
      player.walk += dt * (sprint ? 1.6 : 1) * (state.riding ? 0.8 : 1);
      const ns = [1, 0, 2, 0][Math.floor(player.walk / 140) % 4];
      if (!state.riding && ns !== player.step && ns !== 0 && FRG.Audio) FRG.Audio.step(FRG.World.surface(player));
      player.step = ns;
    } else player.step = 0;
    return moved;
  }
  function useEnergy(n) { state.energy = Math.max(0, Math.min(100, state.energy - n)); }
  function addMinutes(m) { state.timeMin += m; }

  /* ------------------------------------------------------------ goals and levels */
  function jobsToNext() { return Math.max(0, (LEVEL_JOBS[state.level] || 0) - (state.levelJobs || 0)); }
  function checkLevel() {
    if (state.level >= 5 || state.blockDue || jobsToNext() > 0) return "";
    state.blockDue = state.level + 1;
    return `Your training block for ${LEVELS[state.level + 1]} is open at the trades college in ${FRG.Maps.city.name}. Take the bus from Main Street.`;
  }
  function objective() {
    const J = FRG.Jobs.state(), a = FRG.Jobs.current(), f = state.flags || {}, inv = state.inv || {}, map = state.map;
    if (state.blockDue) return map === "city" ? "Go to the trades college for your training block." : `Take the bus to ${FRG.Maps.city.name} for your training block at the trades college.`;
    if (a && a.v.part && a.step === "repair" && !inv[a.v.part]) return `Buy a part at Bayside Parts: ${FRG.JobData.PARTS[a.v.part].name}.`;
    if (a) return `Finish the job in bay 1: ${a.title}.`;
    if (map === "city") return "Take the bus back to Fundy Road from the terminal.";
    if (f.bikeFrame && !f.bikeBuilt) return inv.chainLube ? "Rebuild the bike on the workbench in the garage." : "Buy bike chain oil at Bayside Parts.";
    if (J.board.length || J.done === 0) return J.done === 0 && map !== "garage" ? "Go into your garage and check the work orders on the desk." : "Take a job from the work orders on the garage desk.";
    if (J.done >= 1 && !f.bikeFrame) return "Buy the old bike frame at the salvage yard, or wait for new work tomorrow.";
    return "New work orders come in each morning. Eat, rest, or explore.";
  }
  let objKey = "";
  function objectiveChanged() { objKey = ""; }
  function updateObjective() {
    if (!playing) return;
    const t = objective();
    if (t !== objKey) { objKey = t; $("hud-goal").textContent = t; }
  }

  /* ------------------------------------------------------------ HUD + messages */
  function clock(t) {
    const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60 / 10) * 10;
    return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  let hudKey = "";
  function updateHUD() {
    const k = [Math.floor(state.timeMin / 10), state.dayCount, state.weather, state.cash, state.level, state.shopName, Math.round(state.energy), state.map].join("|");
    if (k === hudKey) return; hudKey = k;
    const dayIn = (state.dayCount - 1) % DAYS_PER_SEASON + 1;
    $("hud-time").textContent = clock(state.timeMin);
    $("hud-day").textContent = `${state.season}, day ${dayIn}`;
    $("hud-weather").textContent = `${WEATHER_ICON[state.weather] || ""} ${state.weather}`;
    $("hud-cash").textContent = "$" + Math.floor(state.cash);
    $("hud-level").textContent = state.levelTitle;
    $("hud-name").textContent = state.shopName;
    $("hud-place").textContent = FRG.World.map().name;
    const e = Math.round(state.energy);
    $("hud-energy-fill").style.width = e + "%";
    $("hud-energy-fill").className = e < 20 ? "low" : e < 45 ? "mid" : "";
    $("hud-energy-num").textContent = e + "%";
  }
  let toastTimer = 0;
  function toast(msg, kind) {
    const t = $("toast"); t.textContent = msg; t.className = "toast show " + (kind || "");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = "toast"; }, 4800);
    if (FRG.Audio && kind === "good") FRG.Audio.sfx("good");
  }
  function openModal(title, html, opts) {
    $("modal-title").textContent = title; $("modal-body").innerHTML = html;
    $("modal").classList.remove("hidden");
    $("modal").querySelector(".modal").classList.toggle("wide", !!(opts && opts.wide));
    $("modal-body").scrollTop = 0;
  }
  function closeModal() { $("modal").classList.add("hidden"); $("modal-body").innerHTML = ""; }
  const modalOpen = () => !$("modal").classList.contains("hidden") || !$("creator-modal").classList.contains("hidden");

  /* ------------------------------------------------------------ using things */
  let near = null, nearKey = "";
  function updateBanner() {
    const n = FRG.World.nearest(player);
    const k = n ? n.kind + n.label + n.verb : "";
    if (k === nearKey) { near = n; return; }
    near = n; nearKey = k;
    const el = $("interact");
    if (!n) { el.classList.add("hidden"); return; }
    el.innerHTML = `<b>${esc(n.label)}</b> <span class="kbd">${esc(FRG.Settings.keyLabel("interact"))}</span> ${esc(n.verb)}`;
    el.classList.remove("hidden");
  }
  function interact() {
    if (!near) return;
    const n = near;
    if (n.kind === "exit") { goMap(n.ref.to, n.ref.at); return; }
    if (n.kind === "door" && n.ref.enter) { goMap(n.ref.enter); return; }
    if (FRG.Audio) FRG.Audio.sfx(n.kind === "npc" ? "talk" : "click");
    if (n.kind === "door") FRG.Places.door(n.ref);
    else if (n.kind === "spot") FRG.Places.spot(n.ref);
    else if (n.kind === "npc") FRG.Places.npc(n.ref);
  }
  function openPause() {
    openModal("Paused", `<div class="pause-list">
        <button class="btn btn-primary" id="p-resume">Resume</button>
        <button class="btn" id="p-log">Logbook</button>
        <button class="btn" id="p-settings">Settings</button>
        <button class="btn" id="p-save">Save now</button>
        <button class="btn" id="p-out">Sign out</button>
      </div><p class="item-meta" id="p-note"></p>`);
    $("p-resume").onclick = closeModal;
    $("p-log").onclick = () => FRG.Places.logbook();
    $("p-settings").onclick = () => FRG.Settings.open(openPause);
    $("p-save").onclick = async () => { $("p-note").textContent = "Saving..."; const r = await save(true); $("p-note").textContent = r && r.mode === "cloud" ? "Saved to the cloud." : r && r.error ? r.error : "Saved on this computer."; };
    $("p-out").onclick = async () => { $("p-note").textContent = "Saving..."; await save(true); location.reload(); };
  }

  /* ------------------------------------------------------------ saving */
  let lastCloudSig = "", autosaveOn = false;
  const sig = () => JSON.stringify([state.level, state.cash, state.dayCount, state.map, Math.round(player.x), Math.round(player.y), state.jobs && state.jobs.done, state.jobs && state.jobs.active && state.jobs.active.step]);
  function stamp() { state.pos = { x: +player.x.toFixed(2), y: +player.y.toFixed(2) }; state.levelTitle = LEVELS[state.level] || LEVELS[0]; }
  async function save(cloud) {
    if (!playing) return null;
    stamp();
    if (!cloud) { FRG.CloudSync.saveLocal(state); return { mode: "local" }; }
    lastCloudSig = sig();
    const r = await FRG.CloudSync.saveToCloud(state);
    if (r && r.error) toast(r.error, "bad");
    return r;
  }
  function startAutosave() {
    if (autosaveOn) return; autosaveOn = true;
    lastCloudSig = sig();
    setInterval(() => save(false), 30000);
    setInterval(() => { if (sig() !== lastCloudSig) save(true); }, 180000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(true); });
    window.addEventListener("pagehide", () => save(false));
  }

  /* ------------------------------------------------------------ the clock */
  function tick(dtMs) {
    // one game minute per real second; the day ends at 2 AM (you pass out and wake at home)
    state.timeMin += dtMs / 1000;
    if (state.timeMin >= 26 * 60) newDay(true);
  }
  function newDay(passedOut) {
    state.dayCount += 1;
    state.season = SEASONS[Math.floor((state.dayCount - 1) / DAYS_PER_SEASON) % 4];
    state.weather = rollWeather(state.dayCount, state.season);
    state.timeMin = 7 * 60;
    FRG.Jobs.refill();
    const h = FRG.Maps.fundy.buildings.find((b) => b.id === "home");
    if (passedOut) {
      state.energy = Math.max(state.energy, 50);
      goMap("fundy", [h.door[0], h.door[1] + 0.3]);
      toast("You were up too late and woke up at home, still tired.", "");
    }
    save(true);
  }
  function sleep() {
    const h = FRG.Maps.fundy.buildings.find((b) => b.id === "home");
    // sleeping after midnight is still "tonight"
    if (state.timeMin < 24 * 60) state.timeMin = 24 * 60;
    state.energy = 100;
    if (FRG.Audio) FRG.Audio.sfx("sleep");
    newDay(false);
    goMap("fundy", [h.door[0], h.door[1] + 0.3]);
    toast(`Good morning! ${state.season}, day ${(state.dayCount - 1) % DAYS_PER_SEASON + 1}. ${state.weather}.`, "good");
  }
  const hour = () => (state.timeMin / 60) % 24;

  /* ------------------------------------------------------------ main loop */
  let last = 0, fpsT = 0, fpsN = 0, fps = 0;
  function frame(t) {
    const dt = Math.min(50, last ? t - last : 16); last = t;
    if (playing && !modalOpen()) {
      tick(dt);
      movePlayer(dt);
      updateBanner();
    }
    const people = player.frames ? [player].concat(playing ? npcs() : []) : [];
    FRG.World.render({ people, cam: { x: player.x, y: player.y }, hour: hour(), weather: state.weather, gfx: FRG.Settings.gfx(), dt });
    if (playing) { updateHUD(); updateObjective(); }
    if (FRG.Audio && playing) FRG.Audio.update({ hour: hour(), season: state.season, weather: state.weather, waterDist: FRG.World.waterDist(player), inside: !FRG.World.map().outdoor });
    fpsN++; if (t - fpsT > 1000) { fps = fpsN; fpsN = 0; fpsT = t; }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ input */
  function onKey(e) {
    const k = (e.key || "").toLowerCase();
    if (FRG.Settings.isCapturing && FRG.Settings.isCapturing()) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (k === "escape") {
      if (!$("modal").classList.contains("hidden")) { closeModal(); e.preventDefault(); return; }
      if (playing && !modalOpen()) { openPause(); e.preventDefault(); }
      return;
    }
    if (!playing || modalOpen()) return;
    if (FRG.Settings.is("interact", e) || k === "enter") { interact(); e.preventDefault(); return; }
    if (FRG.Settings.is("ride", e)) { toggleRide(); return; }
    if (FRG.Settings.is("logbook", e)) { FRG.Places.logbook(); return; }
    if (FRG.Settings.is("mute", e) && FRG.Audio) { FRG.Audio.setMuted(!FRG.Audio.isMuted()); toast(FRG.Audio.isMuted() ? "Sound off" : "Sound on"); return; }
    held.add(k);
    if (ARROWS[k] || FRG.Settings.actionFor(k)) e.preventDefault();
  }
  function setupInput() {
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", (e) => { held.delete((e.key || "").toLowerCase()); if (e.key === "Shift") held.delete("shift"); });
    window.addEventListener("blur", () => { held.clear(); Object.keys(pad).forEach((k) => (pad[k] = false)); });
    document.querySelectorAll("[data-pad]").forEach((b) => {
      const id = b.dataset.pad;
      const on = (e) => { e.preventDefault(); if (id === "use") interact(); else if (id === "ride") toggleRide(); else pad[id] = true; };
      const off = (e) => { e.preventDefault(); if (pad[id] != null) pad[id] = false; };
      b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
    });
    $("btn-menu").onclick = () => { if (playing && !modalOpen()) openPause(); };
    $("btn-log").onclick = () => { if (playing && !modalOpen()) FRG.Places.logbook(); };
    $("modal-close").onclick = closeModal;
  }

  /* ------------------------------------------------------------ sign-in screen */
  const LOOKS = {
    skin: [["#f2c9a5", "Light"], ["#e8b48a", "Fair"], ["#c98e62", "Medium"], ["#a06a44", "Tan"], ["#7a4a2c", "Brown"], ["#4f2f1d", "Dark"]],
    hair: [["#3b2618", "Brown"], ["#1c1a1a", "Black"], ["#c9a24e", "Blond"], ["#9a4a22", "Red"], ["#8a8a8a", "Grey"], ["#5a3a7a", "Purple"]],
    shirt: [["#2f5d8c", "Blue coveralls"], ["#3d6b3a", "Green coveralls"], ["#8c2f2f", "Red coveralls"], ["#3a3a42", "Charcoal coveralls"], ["#c9852b", "Orange coveralls"]],
    pants: [["#2a3440", "Navy"], ["#3a3a3a", "Black"], ["#5a4a36", "Brown"], ["#4a5a6a", "Denim"]]
  };
  function setupLogin() {
    const Mem = FRG.LoginMemory, statusEl = $("login-status"), startBtn = $("btn-start");
    Object.keys(LOOKS).forEach((k) => { $("pick-" + k).innerHTML = LOOKS[k].map(([v, n]) => `<option value="${v}">${n}</option>`).join(""); $("pick-" + k).value = state.appearance[k]; });
    const fail = (msg, focusId) => { statusEl.className = "login-status bad"; statusEl.textContent = msg; startBtn.disabled = false; if (focusId) $(focusId).focus(); };
    const say = (msg, cls) => { statusEl.className = "login-status " + (cls || ""); statusEl.textContent = msg; };

    const pv = $("preview-canvas"), pc = pv.getContext("2d");
    function drawPreview() {
      Object.keys(LOOKS).forEach((k) => (state.appearance[k] = $("pick-" + k).value));
      const f = FRG.Art.person(state.appearance).front[0];
      pc.clearRect(0, 0, pv.width, pv.height);
      pc.fillStyle = "#b9b4a8"; pc.beginPath(); pc.ellipse(pv.width / 2, pv.height - 22, 54, 16, 0, 0, 7); pc.fill();
      pc.imageSmoothingEnabled = true;
      pc.drawImage(f, pv.width / 2 - 42, pv.height - 22 - 138, 84, 150);
    }
    Object.keys(LOOKS).forEach((k) => $("pick-" + k).addEventListener("change", drawPreview));
    drawPreview();
    function setAppearance(ap) {
      if (!ap) return;
      Object.keys(LOOKS).forEach((k) => { const sel = $("pick-" + k); if (ap[k] && [...sel.options].some((o) => o.value === ap[k])) sel.value = ap[k]; });
      drawPreview();
    }

    startBtn.onclick = async () => {
      startBtn.disabled = true;
      if (FRG.Audio) FRG.Audio.init();
      const classCode = $("input-class-code").value.trim().toUpperCase() || "EPT11";
      const shopName = $("input-name").value.trim();
      const pin = $("input-pin").value.trim();
      if (!shopName) { fail("Type your name (the one you'll use all year).", "input-name"); return; }
      const remembered = Mem.find(classCode, shopName);
      const pinHash = !pin && remembered && remembered.pinHash ? remembered.pinHash : null;
      if (!pin && !pinHash) { fail("Enter your 4-digit PIN.", "input-pin"); return; }
      say("Opening the garage...");
      let isNew = false;
      const look = Object.assign({}, state.appearance);
      try {
        const result = await FRG.CloudSync.loadFromCloud(classCode, shopName, pin, pinHash);
        if (result && result.error) {
          if (pinHash) { Mem.forgetPin(classCode, shopName); renderRecents(); fail("Please type your PIN to sign in again.", "input-pin"); return; }
          fail(result.error, "input-pin"); return;
        }
        const attemptKey = `${classCode}|${shopName}`.toLowerCase();
        if (result && result.unreachable && startBtn.dataset.offlineOk !== attemptKey) {
          say("Couldn't reach the save server, so we can't check for an existing save. Check your connection and try again, or click Start again to play offline (progress is kept on this computer).", "warn");
          startBtn.dataset.offlineOk = attemptKey; startBtn.disabled = false; return;
        }
        if (result && result.state) {
          state = Object.assign(freshState(), result.state);
          toast(`Welcome back, ${state.shopName}!`, "good");
          if (result.newerLocal) FRG.CloudSync.saveToCloud(state);
        } else {
          if (pinHash) { Mem.forgetPin(classCode, shopName); renderRecents(); fail("Please type your PIN to sign in again.", "input-pin"); return; }
          if (!/^\d{4}$/.test(pin)) { fail("New player: choose a PIN of exactly 4 numbers, and remember it.", "input-pin"); return; }
          state = freshState();
          state.appearance = look;
          state.classCode = classCode; state.shopName = shopName; state.pin = pin;
          state.weather = rollWeather(1, "Autumn");
          isNew = true;
          await FRG.CloudSync.saveToCloud(state);
        }
      } catch (err) {
        console.error(err);
        state.classCode = classCode; state.shopName = shopName; state.pin = pin;
      }
      Mem.remember(state.classCode, state.shopName, { appearance: state.appearance, pinHash: ($("input-remember").checked || !!pinHash) ? FRG.CloudSync.pinHashOf(state) : null });
      $("input-pin").value = "";
      if (!FRG.Maps[state.map]) state.map = "fundy";
      if (!state.flags) state.flags = {};
      if (!state.inv) state.inv = {};
      if (!FRG.Maps[state.map].outdoor) state.riding = false;
      FRG.World.load(state.map);
      refreshLook();
      placePlayer(state.pos);
      FRG.Jobs.refill();
      playing = true;
      startAutosave();
      $("creator-modal").classList.add("hidden");
      $("hud").classList.remove("hidden");
      startBtn.disabled = false;
      hudKey = ""; updateHUD(); objectiveChanged();
      if (isNew) {
        openModal("Fundy Road Garage", `<p>Your great-uncle has left you his old garage on the Fundy shore. The bays are full of junk, the sign is peeling, and the town still needs someone to fix its cars.</p>
          <p>Walk with <span class="kbd">W A S D</span> or the arrow keys, hold <span class="kbd">Shift</span> to hurry, and press <span class="kbd">E</span> to go in, talk or use things.</p>
          <p>Your goal is always at the top of the screen. Start by going into the garage.</p>
          <div class="dialog-actions"><button class="btn btn-primary" id="m-ok">Let's go</button></div>`);
        $("m-ok").onclick = closeModal; $("m-ok").focus();
      }
    };
    ["input-class-code", "input-name", "input-pin"].forEach((id) => $(id).addEventListener("keydown", (e) => { if (e.key === "Enter" && !startBtn.disabled) { e.preventDefault(); startBtn.click(); } }));

    function renderRecents() {
      const box = $("recent-logins"), items = Mem.list();
      if (!items.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
      box.classList.remove("hidden");
      box.innerHTML = `<h3>Welcome back! Pick your name:</h3><div class="recent-list">${items.map((e, i) => `
        <div class="recent-item">
          <button type="button" class="recent-pick" data-ri="${i}"><span class="rp-name">${esc(e.name)}</span><span class="rp-meta">${esc(e.code)}${e.pinHash ? " · signed in" : ""}</span></button>
          <button type="button" class="recent-forget" data-rf="${i}" title="Remove from this computer" aria-label="Remove ${esc(e.name)} from this computer">×</button>
        </div>`).join("")}</div><p class="recent-or">Someone else? Fill in the form below.</p>`;
      box.querySelectorAll("[data-ri]").forEach((b) => (b.onclick = () => {
        const e = items[Number(b.dataset.ri)];
        $("input-class-code").value = e.code; $("input-name").value = e.name; $("input-pin").value = "";
        setAppearance(e.appearance); say("");
        if (e.pinHash) startBtn.click();
        else { say(`Hi ${e.name}! Type your PIN and press Enter.`); $("input-pin").focus(); }
      }));
      box.querySelectorAll("[data-rf]").forEach((b) => (b.onclick = () => { const e = items[Number(b.dataset.rf)]; Mem.remove(e.code, e.name); renderRecents(); }));
    }
    renderRecents();
    const lastLogin = Mem.list()[0];
    if (lastLogin && !$("input-class-code").value) $("input-class-code").value = lastLogin.code;
    $("btn-login-settings").onclick = () => { $("creator-modal").classList.add("hidden"); FRG.Settings.open(() => { closeModal(); $("creator-modal").classList.remove("hidden"); }); };
  }

  function start() {
    const missing = ["Iso", "Maps", "Art", "World", "Settings", "CloudSync", "LoginMemory", "Audio", "Jobs", "Places", "Grades", "Blueprint"].filter((m) => !FRG[m]);
    if (missing.length) { $("login-status").textContent = "Missing game file(s): " + missing.join(", "); return; }
    FRG.World.init($("game-canvas"));
    FRG.World.load("fundy");
    placePlayer(null);
    setupInput();
    setupLogin();
    FRG.Settings.onChange(() => { nearKey = ""; });
    requestAnimationFrame(frame);
  }

  return {
    get state() { return state; },
    get player() { return player; },
    fps: () => fps,
    start, toast, openModal, closeModal, save, newDay, sleep, goMap, takeBikeOut, addMinutes, useEnergy,
    objective, objectiveChanged, checkLevel, jobsToNext, LEVELS
  };
})();

window.addEventListener("DOMContentLoaded", () => FRG.Game.start());
