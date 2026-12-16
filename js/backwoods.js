window.FRG = window.FRG || {};

/**
 * FRG.Backwoods: the back country in the story.
 *
 *   The fire lookout: climb it and you look around from the top (a first-person view you turn with the arrows or by
 *     dragging). From Level 2, on a dry day (not winter, no rain), after Chief Tobin's "watch for smoke" text, a climb
 *     between 9 AM and 7 PM shows smoke. Spot it, read its bearing off the compass, then ride back to the garage and
 *     call it in on the fire phone (the desk) before the clock runs out. Late, the fire is bigger and the thanks smaller.
 *   The solar radio: after the fire, Tobin asks you to put a solar-powered radio in the tower (part solarKit).
 *   The old mine: after the storm (or from Level 4) orange water floods out of the mine into Mill Brook. Set up the
 *     shop generator and a pump outside (never go in), into a limestone pond (part pumpHose).
 *   Walt's boat: from Level 2 the wreck at Lighthouse Cove can be fixed (parts hullKit, outboardKit). Then it is a boat
 *     you drive (state.ride "boat", FRG.Game.rideBoat): tie up at the cove, the wharf or the lighthouse (LANDINGS),
 *     and go round the point between the back country and town (boat exits).
 *
 *   place(id)          the lookout, mine and cove spots (FRG.Places); true when handled here
 *   update(dt, p)      every frame: the fire clock, boat exits
 *   spots(map), sprites(map)   the landings and the fire phone; the boat tied up
 *   tieUp(), strand(), hopping()   the boat (FRG.Game)
 *   objective(), urgent(), neededPart()   added to FRG.Story's
 * Saved in state.story.back: { fire: { phase "call" | "done", left, late, day }, radio: { told, done },
 *   mine: { done, day }, boat: { fixed, at (a landing), been: { wharf, light } } }.
 * Names and lines are drafts for the teacher to review.
 */
FRG.Backwoods = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const B = () => { const S = FRG.Story.story(); if (!S.back || typeof S.back !== "object") S.back = {}; return S.back; };
  const flags = () => st().flags || (st().flags = {});
  const seen = (id) => (flags().backSeen || []).includes(id);
  const hour = () => (st().timeMin / 60) % 24;
  const inv = () => st().inv || (st().inv = {});
  const BOAT = "the Marguerite";
  const FIRE_AT = 42;                 // the smoke's bearing from the tower, degrees (north-east)
  const FIRE_TIME = 180;              // seconds to get to the fire phone (the clock stops while a window is open)

  Object.assign(FRG.JobData.PARTS, {
    solarKit: { name: "Solar radio kit: panel, charge controller, battery", cost: 60 },
    pumpHose: { name: "Pump hose and strainer (10 m)", cost: 28 },
    hullKit: { name: "Boat planks, copper nails and caulking", cost: 40 },
    outboardKit: { name: "Outboard kit: impeller, spark plug, fuel line", cost: 32 }
  });

  /* ======================================================================= when things are ready */
  const fireDone = () => !!(B().fire && B().fire.phase === "done");
  const calling = () => !!(B().fire && B().fire.phase === "call");
  function fireReady() {
    const s = st();
    return !B().fire && (s.level || 0) >= 2 && !!flags().dirtReady && seen("lookout") && s.season !== "Winter"
      && ["Sunny", "Cloudy", "Breezy"].includes(s.weather) && hour() >= 9 && hour() < 19 && !(FRG.Storm && FRG.Storm.active());
  }
  const watchTold = () => (st().level || 0) >= 2 && !!flags().dirtReady && seen("lookout") && !B().fire;
  const radioOpen = () => fireDone() && !(B().radio && B().radio.done);
  const mineOpen = () => { const S = FRG.Story.story(); return ((S.storm && S.storm.done) || (st().level || 0) >= 4) && seen("mine") && !(B().mine && B().mine.done); };
  const boatOpen = () => (st().level || 0) >= 2 && seen("cove") && !(B().boat && B().boat.fixed);
  const boat = () => B().boat || null;
  const fixed = () => !!(boat() && boat().fixed);

  /* ======================================================================= the lookout: the view from the top */
  // a wide picture of all the way round (6 px a degree), drawn once each time you climb; you see 120 degrees of it
  const PPD = 6, PW = 360 * PPD, PH = 360, VW = 720, HZ = 196;
  const wrapDeg = (d) => ((d % 360) + 360) % 360;
  const xOf = (deg) => wrapDeg(deg) * PPD;
  // bumpy hills that join up all the way round (whole numbers of waves round the circle)
  const noise = (x, k) => { const t = (x / PW) * Math.PI * 2, n = (f) => Math.max(1, Math.round(f * k)); return Math.sin(t * n(3.8) + 1.3) * 0.5 + Math.sin(t * n(9.3) + 4.1) * 0.3 + Math.sin(t * n(21)) * 0.2; };
  const around = (x, w, fn) => { fn(x); if (x < w) fn(x + PW); if (x > PW - w) fn(x - PW); };
  function skyCols(h) {
    if (h < 5 || h >= 21) return ["#0d1630", "#1f2c52"];
    if (h < 7) return ["#3a4f86", "#f2a76a"];
    if (h >= 18.5) return ["#3d4f8a", "#f29a5c"];
    return ["#6fb1e2", "#d9eefa"];
  }
  function seasonCols(season) {
    if (season === "Winter") return { far: "#9aaab8", mid: "#6f8390", near: "#2f4a3c", snow: true, leaf: [] };
    if (season === "Autumn") return { far: "#7f97a8", mid: "#5d7458", near: "#2f5236", leaf: ["#c8642f", "#e0a23b", "#b8432f", "#8c9b3a"] };
    if (season === "Spring") return { far: "#86a3b4", mid: "#6a8f5e", near: "#35603c", leaf: ["#9cc46a", "#b7d98a", "#e9c6d8"] };
    return { far: "#7f9fb2", mid: "#5f8a4f", near: "#2e5a34", leaf: ["#4f8a3f", "#6aa04f"] };
  }
  let pano = null, panoKey = "";
  function buildPano() {
    const s = st(), h = hour(), key = [s.season, Math.floor(h * 2), B().radio && B().radio.done, B().mine && B().mine.done].join("|");
    if (pano && key === panoKey) return pano;
    panoKey = key;
    const cv = pano || document.createElement("canvas"); cv.width = PW; cv.height = PH;
    const c = cv.getContext("2d"), col = seasonCols(s.season), night = h < 6 || h >= 20.5, [sk0, sk1] = skyCols(h);
    const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, sk0); g.addColorStop(1, sk1);
    c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    if (night) { c.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 260; i++) { const x = (i * 977) % PW, y = (i * 613) % (HZ - 40); c.fillRect(x, y, 1.5, 1.5); } }
    // a few soft clouds by day
    if (!night) { c.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 14; i++) { const y = 40 + (i * 53) % 80; around((i * 331) % PW, 120, (x) => { c.beginPath(); c.ellipse(x, y, 60 + (i % 4) * 18, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 30, y - 8, 34, 12, 0, 0, 7); c.fill(); }); } }
    const ridge = (base, amp, k, fill, snow) => {
      c.fillStyle = fill; c.beginPath(); c.moveTo(0, PH);
      for (let x = 0; x <= PW; x += 8) c.lineTo(x, base - amp * noise(x, k));
      c.lineTo(PW, PH); c.closePath(); c.fill();
      if (snow) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= PW; x += 8) { const y = base - amp * noise(x, k); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    };
    // far hills across the bay
    ridge(HZ - 8, 14, 0.7, col.far, col.snow);
    // the Bay of Fundy, to the south (about 110 to 250 degrees): water down to the near shore
    const bay0 = xOf(108), bay1 = xOf(252);
    const wg = c.createLinearGradient(0, HZ - 6, 0, HZ + 34); wg.addColorStop(0, night ? "#1c2c48" : "#7fb2d6"); wg.addColorStop(1, night ? "#233a5c" : "#4d86b0");
    c.fillStyle = wg; c.beginPath(); c.moveTo(bay0, HZ + 30);
    c.bezierCurveTo(bay0 + 80, HZ - 4, bay1 - 80, HZ - 4, bay1, HZ + 30); c.lineTo(bay1, HZ + 40); c.lineTo(bay0, HZ + 40); c.closePath(); c.fill();
    // mid ridges (the back country)
    c.fillStyle = col.mid; c.beginPath(); c.moveTo(0, PH);
    for (let x = 0; x <= PW; x += 8) { const inBay = x > bay0 + 40 && x < bay1 - 40; c.lineTo(x, (inBay ? HZ + 30 : HZ + 6) - 12 * noise(x, 1.6)); }
    c.lineTo(PW, PH); c.closePath(); c.fill();
    // the town on the near shore, about due south
    const tx = xOf(186), ty = HZ + 26;
    const house = (x, w, hgt, wall, roof) => { c.fillStyle = wall; c.fillRect(x, ty - hgt, w, hgt); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 2, ty - hgt); c.lineTo(x + w / 2, ty - hgt - w * 0.45); c.lineTo(x + w + 2, ty - hgt); c.closePath(); c.fill(); };
    [[-70, 10, 7, "#e7dcc6", "#8c3b2e"], [-52, 12, 8, "#c8553d", "#4a3a34"], [-34, 9, 6, "#f1ede3", "#3f5d78"], [-18, 14, 9, "#e0a23b", "#5a4036"], [6, 11, 8, "#9fb4c4", "#4a3a34"], [24, 16, 9, "#e7dcc6", "#8c3b2e"], [46, 10, 7, "#f1ede3", "#2f5d8c"], [62, 12, 8, "#c94f4f", "#3d3d3d"]]
      .forEach(([dx, w, hh, a, b]) => house(tx + dx, w, hh, a, b));
    c.fillStyle = "#f4f1ea"; c.fillRect(tx - 4, ty - 26, 6, 26); c.beginPath(); c.moveTo(tx - 5, ty - 26); c.lineTo(tx - 1, ty - 40); c.lineTo(tx + 3, ty - 26); c.fill();   // the church steeple
    // the wharf, and the lighthouse on its point (south-east)
    c.fillStyle = "#7a6450"; c.fillRect(xOf(176), ty + 1, 3, 10);
    const lx = xOf(152), ly = HZ + 24;
    c.fillStyle = "#6a8f5e"; c.beginPath(); c.ellipse(lx, ly + 2, 26, 5, 0, 0, 7); c.fill();
    c.fillStyle = "#f4f1ea"; c.beginPath(); c.moveTo(lx - 5, ly); c.lineTo(lx - 3, ly - 30); c.lineTo(lx + 3, ly - 30); c.lineTo(lx + 5, ly); c.fill();
    c.fillStyle = "#c8553d"; c.fillRect(lx - 4, ly - 36, 8, 6); c.fillRect(lx - 3, ly - 18, 6, 4);
    if (night) { const lg = c.createRadialGradient(lx, ly - 33, 0, lx, ly - 33, 40); lg.addColorStop(0, "rgba(255,240,180,.9)"); lg.addColorStop(1, "rgba(255,240,180,0)"); c.fillStyle = lg; c.fillRect(lx - 40, ly - 73, 80, 80); }
    // farm fields to the south-west, and the city far off to the west
    for (let i = 0; i < 6; i++) { c.fillStyle = s.season === "Winter" ? ["#e9eef2", "#dfe6ec"][i % 2] : ["#c9b45e", "#8fae5a", "#b59b4a", "#7f9f4a", "#d1c07a", "#9cb86a"][i]; c.save(); c.translate(xOf(214) + i * 22, HZ + 18 + (i % 2) * 6); c.transform(1, 0, -0.6, 1, 0, 0); c.fillRect(0, 0, 20, 6); c.restore(); }
    { const cx = xOf(262); c.fillStyle = night ? "#2a3550" : "#8d99a8"; [[0, 22], [9, 34], [18, 26], [27, 40], [36, 20], [45, 30]].forEach(([dx, hh]) => c.fillRect(cx + dx, HZ - 2 - hh * 0.6, 7, hh * 0.6)); }
    // the old mine to the east: a grey heap of tailings and a headframe on the hill
    { const mx = xOf(96), my = HZ + 14;
      c.fillStyle = "#8d8a84"; c.beginPath(); c.moveTo(mx - 40, my + 6); c.quadraticCurveTo(mx - 10, my - 16, mx + 26, my + 6); c.fill();
      c.strokeStyle = "#5e5244"; c.lineWidth = 2; c.beginPath(); c.moveTo(mx - 6, my); c.lineTo(mx + 2, my - 28); c.lineTo(mx + 10, my); c.moveTo(mx - 2, my - 14); c.lineTo(mx + 6, my - 14); c.stroke();
      if (B().mine && B().mine.done) { c.fillStyle = "#4d86b0"; c.beginPath(); c.ellipse(mx + 30, my + 8, 12, 3, 0, 0, 7); c.fill(); } }
    // the near woods all the way round: pointed firs, with leafy trees mixed in
    for (let i = 0; i < 700; i++) {
      const x0 = (i * 157.3) % PW, base = HZ + 40 + ((i * 37) % 60) + (i % 3) * 10, hh = 26 + ((i * 13) % 30);
      const leafy = (i % 5 === 0 || i % 7 === 0) && col.leaf.length;
      around(x0, 30, (x) => {
        if (leafy) { c.fillStyle = col.leaf[i % col.leaf.length]; c.beginPath(); c.ellipse(x, base - hh * 0.55, hh * 0.38, hh * 0.45, 0, 0, 7); c.fill(); return; }
        c.fillStyle = shade(col.near, 0.85 + ((i * 7) % 30) / 100);
        c.beginPath(); c.moveTo(x - hh * 0.28, base); c.lineTo(x, base - hh); c.lineTo(x + hh * 0.28, base); c.closePath(); c.fill();
        if (col.snow) { c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.moveTo(x - hh * 0.1, base - hh * 0.62); c.lineTo(x, base - hh); c.lineTo(x + hh * 0.1, base - hh * 0.62); c.closePath(); c.fill(); }
      });
    }
    if (night) { c.fillStyle = "rgba(10,16,40,.35)"; c.fillRect(0, HZ - 30, PW, PH); }
    // names of the places you can see
    c.font = "700 12px Archivo, Arial"; c.textAlign = "center";
    [[186, "Fundy Road"], [152, "Fundy Point Light"], [96, "The old mine"], [262, "Mercer Falls"], [226, "Coldwell farm"]].forEach(([d, t]) => {
      const x = xOf(d), y = HZ + 52; c.fillStyle = "rgba(20,28,38,.6)"; const w = c.measureText(t).width + 10; c.fillRect(x - w / 2, y - 10, w, 15); c.fillStyle = "#f4f1ea"; c.fillText(t, x, y + 1);
    });
    pano = cv;
    return cv;
  }
  const shade = (hex, f) => (FRG.Iso && FRG.Iso.shade ? FRG.Iso.shade(hex, f) : hex);

  let view = null;   // { yaw, smoke: bool, raf, drag }
  function drawView() {
    const cv = $("lk-view"); if (!cv || !view) return false;
    const c = cv.getContext("2d"), p = buildPano(), left = (view.yaw - 60) * PPD;
    for (const off of [-PW, 0, PW]) c.drawImage(p, off - wrapDeg(left / PPD) * PPD, 0);
    // the smoke: puffs rising from a ridge and drifting with the wind
    if (view.smoke) {
      const t = performance.now() / 1000, sx = ((((FIRE_AT - view.yaw + 540) % 360) - 180) + 60) * PPD, base = HZ + 8, grow = B().fire && B().fire.late ? 1.8 : 1;
      if (sx > -100 && sx < VW + 100) {
        c.fillStyle = "rgba(255,140,40,.8)"; c.beginPath(); c.ellipse(sx, base, 6 * grow, 2.5, 0, 0, 7); c.fill();
        for (let i = 0; i < 22; i++) {
          const k = ((t * 0.18 + i / 22) % 1), r = (6 + k * 26) * grow, y = base - k * 150 * grow, x = sx + k * k * 60 + Math.sin(t + i) * 3;
          c.fillStyle = `rgba(${130 - k * 30},${128 - k * 30},${124 - k * 30},${0.55 * (1 - k)})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        }
      }
    }
    // the compass along the top
    c.fillStyle = "rgba(20,28,38,.78)"; c.fillRect(0, 0, VW, 30);
    c.strokeStyle = "#f4f1ea"; c.fillStyle = "#f4f1ea"; c.textAlign = "center"; c.lineWidth = 1;
    const NAMES = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
    for (let d = Math.floor(view.yaw - 60); d <= view.yaw + 60; d++) {
      const dd = wrapDeg(d); if (dd % 5) continue;
      const x = (d - (view.yaw - 60)) * PPD;
      c.beginPath(); c.moveTo(x, 30); c.lineTo(x, dd % 15 ? 26 : 22); c.stroke();
      if (NAMES[dd] != null) { c.font = "800 13px Archivo, Arial"; c.fillStyle = "#ffd27a"; c.fillText(NAMES[dd], x, 14); c.fillStyle = "#f4f1ea"; }
      else if (dd % 15 === 0) { c.font = "600 10px Archivo, Arial"; c.fillText(String(dd), x, 15); }
    }
    c.fillStyle = "#ffd27a"; c.beginPath(); c.moveTo(VW / 2 - 6, 30); c.lineTo(VW / 2 + 6, 30); c.lineTo(VW / 2, 38); c.fill();
    c.font = "700 11px Archivo, Arial"; c.fillText(`${Math.round(wrapDeg(view.yaw))}°`, VW / 2, 50);
    // the tower's railing in front of you
    c.fillStyle = "#6b5442"; c.fillRect(0, PH - 46, VW, 10); c.fillRect(0, PH - 14, VW, 14);
    for (let x = 30; x < VW; x += 120) c.fillRect(x, PH - 46, 10, 46);
    return true;
  }
  function loop() {
    if (!view) return;
    const k = view.keys;
    if (k.left) view.yaw -= 1.6; if (k.right) view.yaw += 1.6;
    view.yaw = wrapDeg(view.yaw);
    if (!drawView()) { closeView(); return; }
    view.raf = requestAnimationFrame(loop);
  }
  function onKey(e) {
    if (!view) return;
    const k = e.key.toLowerCase(), dir = k === "arrowleft" || k === "a" ? "left" : k === "arrowright" || k === "d" ? "right" : null;
    if (dir) { view.keys[dir] = e.type === "keydown"; e.preventDefault(); e.stopPropagation(); }
  }
  function closeView() {
    if (!view) return;
    cancelAnimationFrame(view.raf);
    document.removeEventListener("keydown", onKey, true); document.removeEventListener("keyup", onKey, true);
    view = null;
  }
  function openView(first) {
    closeView();
    const s = st(), fire = fireReady() || calling();
    const radioOk = B().radio && B().radio.done;
    const note = calling() ? "The smoke is still there. Get to the fire phone at the garage!"
      : first ? "You climb the ladder to the top. The whole bay is below you. Turn with the arrow keys, or drag the view."
      : radioOk ? "The solar radio on the shelf hums. The battery is full." : "The wind hums in the windows. Turn with the arrow keys, or drag the view.";
    G().openModal("Fire lookout", `<div class="lk"><canvas id="lk-view" width="${VW}" height="${PH}"></canvas>
      <p class="lk-note" id="lk-note">${esc(note)}</p>
      <div class="lk-ask" id="lk-ask"></div>
      <div class="dialog-actions"><button class="btn" id="lk-l">&lt; Turn left</button><button class="btn" id="lk-r">Turn right &gt;</button>
        <button class="btn" id="lk-smoke">I see smoke!</button><button class="btn btn-primary" id="lk-down">Climb down</button></div></div>`, { wide: true });
    view = { yaw: 200, smoke: fire, keys: {}, raf: 0 };
    document.addEventListener("keydown", onKey, true); document.addEventListener("keyup", onKey, true);
    const hold = (id, dir) => { const b = $(id); b.onpointerdown = () => (view.keys[dir] = true); b.onpointerup = b.onpointerleave = () => view && (view.keys[dir] = false); };
    hold("lk-l", "left"); hold("lk-r", "right");
    const cv = $("lk-view");
    cv.onpointerdown = (e) => { view.drag = e.clientX; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (view && view.drag != null) { const sc = VW / cv.getBoundingClientRect().width; view.yaw -= ((e.clientX - view.drag) * sc) / PPD; view.drag = e.clientX; } };
    cv.onpointerup = () => { if (view) view.drag = null; };
    $("lk-down").onclick = () => { closeView(); G().closeModal(); G().objectiveChanged(); };
    const close = $("modal-close"), oldClose = close.onclick;
    close.onclick = () => { close.onclick = oldClose; closeView(); G().closeModal(); };
    $("lk-smoke").onclick = () => {
      if (!view) return;
      const off = Math.abs(((FIRE_AT - view.yaw + 540) % 360) - 180);
      if (!view.smoke || calling()) { $("lk-note").textContent = view.smoke ? "You already know where it is. Get to the fire phone!" : "Just haze over the hills. No smoke today."; return; }
      if (off > 14) { $("lk-note").textContent = "Nothing there. Turn and look all the way round."; return; }
      spotted();
    };
    if (FRG.Audio) FRG.Audio.sfx("door");
    view.raf = requestAnimationFrame(loop);
    if (fire && !calling() && FRG.Audio) FRG.Audio.sfx("bad");
  }
  // you found the smoke: read its bearing, then off you go
  function spotted() {
    view.yaw = FIRE_AT; view.keys = {};
    $("lk-smoke").disabled = true;
    $("lk-note").innerHTML = "<b>Smoke!</b> A grey column, rising from the woods. A forest fire, just starting.";
    const opts = [["About 45 degrees: north-east", 1], ["About 135 degrees: south-east", 0], ["About 270 degrees: west", 0]];
    const ask = $("lk-ask");
    ask.innerHTML = `<p><b>Read the compass at the top. Which way is the smoke from the tower?</b></p><div class="pick-list">${opts.map(([t, ok], i) => `<button class="pick" data-b="${i}">${esc(t)}</button>`).join("")}</div>`;
    ask.querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => {
      if (!opts[Number(b.dataset.b)][1]) { b.classList.add("wrong"); $("lk-note").textContent = "Look again: the smoke is under the letters on the compass. 0 is north, 90 is east."; return; }
      b.classList.add("right");
      B().fire = { phase: "call", left: FIRE_TIME, late: false, day: st().dayCount };
      ask.innerHTML = `<p>The tower radio is dead, and there's no signal up here. The garage has the <b>fire phone</b>, a straight line to the fire hall.</p>
        <p class="levelup">Get back to the garage and call it in. Hurry!</p>`;
      $("lk-down").textContent = "Climb down and go";
      G().objectiveChanged(); G().save(true);
      if (FRG.Audio) FRG.Audio.sfx("whoosh");
    }));
  }

  /* ======================================================================= the fire phone */
  function fireCall() {
    const f = B().fire;
    FRG.Story.run("The fire phone", "fire_call", [
      { text: `<p>You grab the red phone by the desk. It rings once.</p><p class="wo-quote big">"Fire hall, Tobin."</p>`, pic: "compass" },
      { pic: "compass", q: "Tobin: \"Where is it? Give me a direction from the fire lookout.\"", options: ["North-east of the tower, about 45 degrees", "South, out over the bay", "West, toward the farms"], answer: 0,
        why: "You read it off the compass at the top of the tower: 45 degrees, north-east. A bearing from a known place is how lookouts find a fire on the map." },
      { pic: "compass", q: "Tobin: \"What does the smoke look like?\"", options: ["A grey column from the woods, getting bigger", "Black smoke, like a car fire", "I didn't really look"], answer: 0,
        why: "Grey or white smoke from the trees means wood and leaves burning. Telling them helps them send the right crew." },
      { text: f && f.late
        ? `<p class="wo-quote big">"Got it. It's big already. Sending everyone, and calling for the water bomber."</p><p>The crews fight it all afternoon. It burns 40 hectares before they hold it. Nobody is hurt.</p>`
        : `<p class="wo-quote big">"Got it. I'm sending the brush truck up the logging road now."</p><p>The crew reaches it while it's still small: less than half a hectare. They have it out by supper.</p>`,
        pic: "compass", btn: "Hang up" }
    ], () => {
      const late = !!(B().fire && B().fire.late), s = st();
      B().fire = { phase: "done", late, day: s.dayCount };
      s.cash += late ? 60 : 150; s.rep = Math.min(100, (s.rep || 50) + (late ? 2 : 5));
      if (FRG.Cast && FRG.Cast.add) FRG.Cast.add("tobin", late ? 4 : 10);
      hideClock();
      G().toast(late ? "The fire is out. The town pays you $60 for the call." : "The fire is out! The town pays you $150. Your reputation goes up.", "good");
      B().radio = { told: true };
      FRG.Story.whenFree(() => FRG.Story.msg("Chief Tobin", `<p class="wo-quote big">"${late ? "We got it, in the end." : "You caught that one early. That saved a lot of woods."}"</p>
        <p class="wo-quote big">"If the radio in that tower worked, you could have called from the top. Could you power it with the sun? Bayside Parts has a solar kit."</p>`), 1500);
    }, { job: "fire call", pic: "compass", minutes: 5, lead: "The fire phone" });
  }
  // the clock on screen while you race to the phone
  function clockEl() {
    let el = $("fire-watch");
    if (!el) { el = document.createElement("div"); el.id = "fire-watch"; el.className = "lap-watch alarm hidden"; const hud = $("hud"); (hud && hud.parentNode || document.body).appendChild(el); }
    return el;
  }
  let shown = "";
  function showClock() {
    const f = B().fire, el = clockEl(), t = Math.max(0, Math.ceil(f.left));
    const k = f.late ? "late" : t;
    if (k === shown) return; shown = k;
    el.classList.remove("hidden");
    el.innerHTML = f.late ? `<div class="lw-label">Forest fire</div><div class="lw-time">Growing</div><div class="lw-sub">Call it in on the fire phone at the garage</div>`
      : `<div class="lw-label">Call in the fire</div><div class="lw-time">${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}</div><div class="lw-sub">Fire phone: the desk in the garage</div>`;
  }
  function hideClock() { const el = $("fire-watch"); if (el) el.classList.add("hidden"); shown = ""; }

  /* ======================================================================= the solar radio, the mine, the boat */
  function radio() {
    FRG.Story.run("A radio for the tower", "lookout_radio", [
      { text: `<p>The old radio sits on a shelf in the cab. No power up here for years.</p><p>The plan: a solar panel charges a battery all day. The battery runs the radio day and night.</p>`, pic: "solarRadio" },
      { part: "solarKit", pic: "solarRadio" },
      { pic: "solarRadio", opts: { quiz: true }, q: "A solar panel changes...", options: ["Light into electricity", "Heat into light", "Electricity into fuel"], outcome: "4.4",
        why: "Sunlight hits the panel and makes a DC current. No moving parts, no fuel." },
      { order: "Wire it up safely", outcome: "1.2", pic: "solarRadio", tip: "Battery first, so the controller knows what it's charging. The panel last, and covered.",
        steps: ["Cover the panel so it makes no power", "Mount the panel facing south, in the sun", "Battery to the charge controller, with a fuse by the battery", "Panel to the charge controller", "Radio to the controller's load side", "Uncover the panel and check the volts"] },
      { pic: "solarRadio", opts: { quiz: true }, q: "Why is the fuse right beside the battery?", options: ["If a wire shorts, it blows before the wire can burn", "It makes the radio louder", "It stores extra power"], outcome: "1.1",
        why: "A battery can push a huge current into a short. The fuse at the battery protects the whole wire." },
      { pic: "solarRadio", opts: { quiz: true }, q: "The panel makes 50 W for 5 hours of sun: 250 Wh a day. The radio uses 10 W for 12 hours. Is that enough?", options: ["Yes: the radio needs 120 Wh, so there's power left over", "No: it needs twice as much", "Only on cloudy days"], outcome: "6.4",
        why: "10 W x 12 h = 120 Wh. 250 Wh in, 120 Wh out: the battery fills up, even with a cloudy day or two." },
      { read: "voltRead", opts: { v: 12.7 }, q: "After a sunny day you check the battery. Use the chart.", options: ["Full", "About half", "Flat"], outcome: "1.28",
        why: "12.6 V or more is a full 12 V battery." }
    ], () => {
      const s = st();
      B().radio = { told: true, done: true, day: s.dayCount };
      s.cash += 80; s.rep = Math.min(100, (s.rep || 50) + 2);
      if (FRG.Cast && FRG.Cast.add) FRG.Cast.add("tobin", 5);
      refreshDecor();
      G().toast("The tower radio works! Chief Tobin pays you $80.", "good");
    }, { job: "lookout radio", pic: "solarRadio", minutes: 20 });
  }
  function mine() {
    FRG.Story.run("The old mine", "mine_pump", [
      { text: `<p>Water pours out under the boards across the mine entrance. It's bright orange, and it runs down into Mill Brook.</p>
        <p><b>Old mines have bad air and loose rock. You never go in.</b> Everything happens outside.</p>`, pic: "minePump" },
      { pic: "minePump", q: "Why is the water orange?", options: ["Iron in the rock rusts and washes out with the water", "Someone spilled paint in the mine", "It's only mud from the storm"],
        why: "Water and air in an old mine rust the iron in the rock. The water turns orange and a little acid. Fish can't live in it." },
      { part: "pumpHose", pic: "minePump" },
      { order: "Set up the generator and pump", outcome: "3.11", pic: "minePump", tip: "The generator stays outside and downwind. Fuel it cold. Prime the pump before it runs.",
        steps: ["Park the generator outside, downwind of the entrance", "Check the oil", "Fill the tank with the engine cold", "Lay the hose from the water to the pond", "Prime the pump with water", "Start the generator, then switch on the pump"] },
      { pic: "minePump", q: "Why does the generator sit well away from the mine entrance?", options: ["Its exhaust has carbon monoxide, which can collect in low places", "It's too loud for the mine", "So it stays dry"],
        why: "Carbon monoxide has no smell and no colour. It can fill a low spot or a tunnel. Keep engines outside and away." },
      { pic: "minePump", q: "The pump lifts the water up to the pond. To move more water with the same pump, use...", options: ["A wider hose: less friction", "A longer, thinner hose", "No hose at all"], outcome: "5.4",
        why: "Water rubbing on the inside of a hose loses push. A wider hose has less friction for the same flow." },
      { pic: "minePump", opts: { quiz: true }, q: "The pond has crushed limestone in the bottom. Why?", options: ["Limestone cancels the acid, so the iron settles out", "It makes the pond look nice", "It keeps the frogs out"],
        why: "Limestone neutralizes acid. The water slows down in the pond, the iron settles to the bottom, and cleaner water flows on." }
    ], () => {
      const s = st();
      B().mine = { done: true, day: s.dayCount };
      s.cash += 120; s.rep = Math.min(100, (s.rep || 50) + 3);
      if (FRG.Cast && FRG.Cast.add) FRG.Cast.add("tobin", 5);
      refreshDecor();
      G().toast("The pump is running. The town pays you $120.", "good");
    }, { job: "mine pump", pic: "minePump", minutes: 30 });
  }
  function fixBoat() {
    FRG.Story.run(`Walt's boat`, "cove_boat", [
      { text: `<p>Painted on the stern: <b>MARGUERITE</b>. Mr. Ainsley told you: this was Walt's boat.</p><p>Planks are stove in on one side, and the old outboard has sat for years. Let's get her floating.</p>`, pic: "boatHull" },
      { part: "hullKit", pic: "boatHull" },
      { order: "Fix the hull", pic: "boatHull", tip: "Take the bad wood out first. The new planks have to fit tight before you caulk.",
        steps: ["Pull out the broken planks", "Cut new planks to fit", "Fasten them with copper nails", "Caulk the seams", "Paint the hull"] },
      { part: "outboardKit", pic: "outboard" },
      { read: "impellerRead", opts: { broken: true }, q: "You take the old water pump apart. Compare the impeller with a good one.", options: ["Vanes are broken off: put in the new impeller", "It's fine, put it back", "Glue the vanes back on"], outcome: "5.2",
        why: "The rubber vanes push sea water up to cool the engine. With broken vanes it overheats. A new one is in your kit." },
      { pic: "outboard", q: "This outboard is a two-stroke. What goes in its tank?", options: ["Gas with two-stroke oil mixed in, 50:1", "Plain gas", "Diesel"], outcome: "3.12",
        why: "A two-stroke has no oil pan. The oil in the fuel oils the engine as it runs." },
      { order: "Test it safely", outcome: "3.11", pic: "outboard", tip: "Never run an outboard out of water: the pump burns up in seconds.",
        steps: ["Clamp it on with the leg in the water", "Fresh fuel mix in the tank", "Squeeze the bulb to prime it", "Choke on, then pull to start", "Check water squirts out the tell-tale", "Shut it off"] },
      { pic: "boatHull", opts: { quiz: true }, q: "At low tide the water is far down the beach. When do you launch?", options: ["At high tide, when the water comes up to the boat", "At low tide", "Any time"],
        why: "Fundy tides rise and fall more than 10 m. At high tide the water comes right up to her, and she floats off." }
    ], () => {
      B().boat = { fixed: true, at: "cove", been: {} };
      refreshDecor();
      G().toast(`${BOAT} floats again! Walk up to her to get in.`, "good");
      if (FRG.Audio) FRG.Audio.sfx("heart");
    }, { job: "walt's boat", pic: "boatHull", minutes: 30 });
  }

  /* ======================================================================= places (FRG.Places) */
  function markSeen(id) {
    const f = flags(), list = f.backSeen || (f.backSeen = []);
    if (list.includes(id)) return false;
    list.push(id); G().objectiveChanged();
    return true;
  }
  function offer(title, html, go, label) {
    G().openModal(title, `${html}<div class="dialog-actions"><button class="btn" id="bw-no">Not now</button><button class="btn btn-primary" id="bw-go">${esc(label || "Start")}</button></div>`);
    $("bw-no").onclick = G().closeModal; $("bw-go").onclick = go;
  }
  function place(id) {
    if (id === "lookout") {
      const first = markSeen("lookout");
      if (B().radio && B().radio.told && !B().radio.done && !calling()) {
        offer("Fire lookout", `<p>Chief Tobin wants the tower radio working, on solar power.</p>`, () => radio(), "Work on the radio");
        // the view is still there, after
        $("bw-no").textContent = "Just look around"; $("bw-no").onclick = () => openView(first);
        return true;
      }
      openView(first);
      return true;
    }
    if (id === "mine" && mineOpen()) {
      markSeen("mine");
      offer("The old mine", `<p>Orange water is flooding out of the old mine into Mill Brook. Chief Tobin asked you to pump it into a settling pond.</p>`, () => mine(), "Set up the pump");
      return true;
    }
    if (id === "cove" && boatOpen()) {
      offer("Lighthouse Cove", `<p>The old wreck is Walt's boat. With new planks and a tuned-up outboard, she could float again.</p>`, () => fixBoat(), "Fix the boat");
      return true;
    }
    return false;
  }

  /* ======================================================================= the boat */
  const LANDINGS = {
    cove: { map: "back", moor: [43.4, 43.6, 0.35], land: [40.4, 41.6], at: [41.7, 42.5], name: "Lighthouse Cove" },
    wharf: { map: "fundy", moor: [32.6, 45.5, Math.PI / 2], land: [31.0, 44.6], at: [31.9, 45.1], name: "The wharf" },
    light: { map: "fundy", moor: [42.6, 42.0, 0], land: [42.6, 40.5], at: [42.6, 41.3], name: "Fundy Point Light" }
  };
  // round the point: from the cove's open water to the east end of the bay in town, and back
  // You go round only by driving right up to the map's edge at the bottom of the screen (edges: "x" the x = 48 edge,
  // "y" the y = 48 edge; band: [from, to] along that edge), heading out: never just by passing near the corner.
  const ROUTES = [
    { map: "back", x: 47.2, y: 46.6, r: 1.2, edges: ["x", "y"], band: [36, 48], to: "fundy", at: [45.6, 45.6], h: Math.PI, label: "Round the point", verb: "head for town" },
    { map: "fundy", x: 47.4, y: 44.2, r: 1.2, edges: ["x"], band: [41.5, 46.8], to: "back", at: [45.4, 45.2], h: -2.4, label: "Round the point", verb: "head for Lighthouse Cove" }
  ];
  const EDGE = 47.15;
  // the boat is pushing against one of the route's edges, heading out of the map
  const atEdge = (r, p) => r.edges.some((e) => {
    const out = e === "x" ? p.x > EDGE && Math.cos(p.h) > 0.15 : p.y > EDGE && Math.sin(p.h) > 0.15;
    const along = e === "x" ? p.y : p.x;
    return out && along >= r.band[0] && along <= r.band[1];
  });
  const onBoat = () => st().riding && st().ride === "boat";
  ROUTES.forEach((r) => { const M = FRG.Maps[r.map]; M.exits = (M.exits || []).concat([Object.assign({ when: onBoat }, r)]); });
  let hop = false;
  const hopping = () => hop;
  // take the boat to the next map (an exit: { to, at, h }), still moving at speed sp along heading h
  function sail(ex, sp) {
    const v = sp == null ? Math.max(1.5, Math.hypot(G().player.bx || 0, G().player.by || 0)) : sp;
    hop = true; try { G().goMap(ex.to, ex.at); } finally { hop = false; }
    const pl = G().player, h = ex.h != null ? ex.h : pl.h;
    G().refreshLook();
    pl.h = h; pl.v = v; pl.bx = Math.cos(h) * v; pl.by = Math.sin(h) * v; pl.w = 0;
  }
  function board(k) {
    const L = LANDINGS[k], s = st(), p = G().player;
    s.riding = true; s.ride = "boat";
    p.x = L.moor[0]; p.y = L.moor[1]; p.h = L.moor[2]; p.v = 0; p.vx = p.vy = 0; p.bx = p.by = p.w = p.thr = p.helm = 0;
    G().refreshLook(); p.h = L.moor[2]; p.v = 0; G().updateBikeHud(true);
    boat().at = null;
    p.troll = false;
    G().toast(`Up to go, down to slow and back up, left and right to steer. ${FRG.Settings.keyLabel("gearUp")} to troll (go slow). Tie up at the cove, the wharf or the lighthouse.`, "good");
    if (FRG.Audio) FRG.Audio.sfx("shift");
  }
  function tieUpAt(k) {
    const L = LANDINGS[k], s = st(), p = G().player, b = boat();
    s.riding = false; p.v = 0; p.troll = false;
    b.at = k;
    p.x = L.land[0]; p.y = L.land[1];
    G().refreshLook(); G().updateBikeHud(true);
    const first = !b.been[k]; b.been[k] = true;
    G().toast(first && k === "wharf" ? "You tie up at the wharf. The fishermen stop to look at Walt's old boat." : first && k === "light" ? "You tie up below the lighthouse. Nobody has landed here by boat in years." : `Tied up: ${L.name}.`, "good");
    if (first && k !== "cove") { s.rep = Math.min(100, (s.rep || 50) + 1); }
    G().objectiveChanged(); G().save(true);
  }
  function tieUp() {
    const s = st(), p = G().player;
    for (const [k, L] of Object.entries(LANDINGS)) if (L.map === s.map && Math.hypot(p.x - L.at[0], p.y - L.at[1]) < 2.2) { tieUpAt(k); return; }
    G().toast("You can tie up at Lighthouse Cove, the wharf or the lighthouse.");
  }
  // leaving the map some other way (asleep, a fade): the boat goes back to where you last tied up
  function strand() { const b = boat(); if (b && !b.at) b.at = b.last || "cove"; }
  function spots(map) {
    const out = [];
    if (fixed()) {
      for (const [k, L] of Object.entries(LANDINGS)) {
        if (L.map !== map) continue;
        if (onBoat()) out.push({ id: "land_" + k, boat: true, x: L.at[0], y: L.at[1], r: 2.0, label: L.name, verb: "tie up and go ashore", use: () => tieUpAt(k) });
        else if (!st().riding && boat().at === k) out.push({ id: "boat_" + k, x: L.at[0], y: L.at[1], r: 1.6, label: "Walt's boat", verb: "get in", use: () => board(k) });
      }
    }
    if (FRG.Regatta) out.push(...FRG.Regatta.spots(map));
    if (map === "garage" && calling()) out.push({ id: "firePhone", x: 10.1, y: 5.8, r: 1.3, label: "Fire phone", verb: "call in the fire", use: fireCall });
    return out;
  }
  function sprites(map) { return mySprites(map).concat(FRG.Regatta ? FRG.Regatta.sprites(map) : []); }
  function mySprites(map) {
    const b = boat();
    if (!b || !b.fixed || !b.at || onBoat()) return [];
    const L = LANDINGS[b.at];
    if (L.map !== map) return [];
    const bob = Math.sin(performance.now() / 700) * 0.02;
    return [{ x: L.moor[0], y: L.moor[1] + bob, img: FRG.People.boat(null).frame(FRG.People.dirOf(Math.cos(L.moor[2]), Math.sin(L.moor[2]), 16)), footY: FRG.People.BOAT_FOOT_Y }];
  }
  // the work-orders desk steps aside while the fire phone is ringing (the phone sits on it)
  { const desk = (FRG.Maps.garage.spots || []).find((sp) => sp.id === "desk"); if (desk) { const was = desk.when; desk.when = () => !calling() && (!was || was()); } }

  /* ======================================================================= every frame */
  function update(dt, p) {
    const f = B().fire;
    if (f && f.phase === "call") {
      if (!G().modalOpen() && !f.late) {
        f.left -= dt / 1000;
        if (f.left <= 0) { f.late = true; f.left = 0; G().toast("You can see the smoke from town now. It's spreading. Get to the fire phone!", "bad"); G().save(true); }
      }
      showClock();
    } else if (shown !== "") hideClock();
    // the boat: going round the point needs no key
    if (onBoat()) {
      const b = boat(); if (b) b.last = b.last || "cove";
      for (const r of ROUTES) {
        if (r.map !== st().map || !atEdge(r, p) || p.v < 0.3) continue;
        sail(r, 2.5);
        break;
      }
      for (const [k, L] of Object.entries(LANDINGS)) if (L.map === st().map && Math.hypot(p.x - L.at[0], p.y - L.at[1]) < 2.2 && b) b.last = k;
    }
    if (FRG.Regatta) FRG.Regatta.update(dt, p);
  }

  /* ======================================================================= goals */
  function urgent() {
    if (calling()) return st().map === "garage" ? "Forest fire! Call it in on the fire phone by the desk." : "Forest fire! Get to the garage and call it in on the fire phone.";
    return "";
  }
  function objective() {
    const i = inv();
    if (radioOpen() && B().radio && B().radio.told) return i.solarKit || FRG.Story.story().prog.lookout_radio > 1 ? "Set up the solar radio at the fire lookout in the back country." : "Buy a solar radio kit at Bayside Parts for the fire lookout.";
    if (mineOpen()) return i.pumpHose || FRG.Story.story().prog.mine_pump > 2 ? "Set up the pump at the old mine in the back country." : "The old mine is flooding. Buy a pump hose at Bayside Parts.";
    const pr = FRG.Story.story().prog.cove_boat;
    if (boatOpen() && pr != null) {
      if (pr <= 1 && !i.hullKit) return "Buy boat planks and caulking at Bayside Parts for Walt's boat.";
      if (pr === 3 && !i.outboardKit) return "Buy an outboard kit at Bayside Parts for Walt's boat.";
      return "Fix Walt's boat at Lighthouse Cove.";
    }
    const b = boat();
    if (b && b.fixed && !(b.been && b.been.wharf)) return "Take Walt's boat round the point to the wharf in town.";
    if (b && b.fixed && !(b.been && b.been.light)) return "Take Walt's boat out to the lighthouse.";
    const race = FRG.Regatta ? FRG.Regatta.objective() : "";
    if (race) return race;
    if (fireReady() && seen("lookout")) return "Chief Tobin asked you to watch for smoke. Climb the fire lookout in the back country.";
    return "";
  }
  function neededPart() {
    const i = inv(), pr = FRG.Story.story().prog;
    if (radioOpen() && B().radio && B().radio.told && !i.solarKit && !(pr.lookout_radio > 1)) return "solarKit";
    if (mineOpen() && !i.pumpHose && !(pr.mine_pump > 2)) return "pumpHose";
    if (boatOpen() && pr.cove_boat != null) { if (pr.cove_boat <= 1 && !i.hullKit) return "hullKit"; if (pr.cove_boat === 3 && !i.outboardKit) return "outboardKit"; }
    return null;
  }
  // into FRG.Story's goals: the fire call is urgent; a task under way comes before the story's; others after it
  {
    const S = FRG.Story, oUrg = S.urgent, oObj = S.objective, oPart = S.neededPart;
    S.urgent = () => urgent() || oUrg();
    S.objective = () => {
      const mine = objective(), pr = S.story().prog;
      const going = mine && (neededPart() || pr.lookout_radio != null || pr.mine_pump != null || pr.cove_boat != null || /boat round|boat out|Boat race|buoy course/.test(mine));
      return (going ? mine : "") || oObj() || mine;
    };
    S.neededPart = () => oPart() || neededPart();
  }
  // the arrow (FRG.Guide)
  if (FRG.Guide) FRG.Guide.RULES.unshift(
    [/Forest fire/i, () => ({ map: "garage", spot: "firePhone" })],
    [/solar radio at the fire lookout|watch for smoke/i, () => ({ map: "back", spot: "lookout" })],
    [/pump at the old mine/i, () => ({ map: "back", spot: "mine" })],
    [/Fix Walt's boat/i, () => ({ map: "back", spot: "cove" })],
    [/Walt's boat round the point/i, () => (onBoat() ? (st().map === "back" ? { map: "back", at: [47.2, 46.6] } : { map: "fundy", at: LANDINGS.wharf.at }) : { map: LANDINGS[boat().at || "cove"].map, at: LANDINGS[boat().at || "cove"].at })],
    [/Walt's boat out to the lighthouse/i, () => (onBoat() ? (st().map === "back" ? { map: "back", at: [47.2, 46.6] } : { map: "fundy", at: LANDINGS.light.at }) : { map: LANDINGS[boat().at || "cove"].map, at: LANDINGS[boat().at || "cove"].at })]
  );

  /* ======================================================================= phone texts */
  if (FRG.Phone) {
    const M = FRG.Phone.MSGS;
    M.push(
      { id: "fireWatch", from: "chief", when: () => watchTold(), text: () => "Fire season. If you ride up to the old fire lookout, watch for smoke. The tower radio's dead, so if you see any, get back and call it in on the fire phone at your garage." },
      { id: "radioAsk", from: "chief", when: () => radioOpen(), text: () => "About that tower radio: a solar panel and a battery would run it. Bayside Parts has a kit." },
      { id: "waltBoat", from: "ainsley", when: () => boatOpen(), text: () => `That wreck at Lighthouse Cove? That was Walt's boat, ${BOAT}. I bet you could get her floating again.` },
      { id: "boatDone", from: "ainsley", when: () => fixed(), text: () => `Walt would be proud. Take ${BOAT} round the point to the wharf, and out to the lighthouse.` },
      { id: "mineFlood", from: "chief", when: () => mineOpen(), text: () => "The storm flooded the old mine. Orange water is running into Mill Brook. Can you pump it into a pond? Bring a generator. Do NOT go inside the mine." },
      { id: "mineClear", from: "chief", when: () => !!(B().mine && B().mine.done && st().dayCount >= B().mine.day + 2), text: () => "Mill Brook is running clear again. The trout are back. Thank you." }
    );
  }

  /* ======================================================================= decor: the radio's panel, the pump and pond, no more wreck */
  const backDecor = FRG.Maps.back.decor;
  FRG.Maps.back.decor = function () {
    let out = backDecor.call(this);
    if (!st() || !st().story) return out;
    if (fixed()) out = out.filter((o) => o.sprite !== "wreckBoat");
    if (B().radio && B().radio.done) out.push({ sprite: "solarMast", x: 9.3, y: 4.4, w: 1, d: 1, block: true });
    if (B().mine && B().mine.done) { out.push({ sprite: "gensetStand", x: 40.0, y: 7.8, w: 2, d: 2, block: true }); out.push({ sprite: "minePond", x: 39.6, y: 12.0, w: 2, d: 2, block: true }); }
    return out;
  };
  function refreshDecor() { if (st().map === "back") FRG.World.refresh(); }

  /* ======================================================================= art: sprites and drawings */
  {
    const I = FRG.Iso, A = FRG.Art.MAKERS, { box, poly } = I;
    Object.assign(A, {
      // a solar panel on a post, tilted to the sun, with a grey box for the battery
      solarMast: () => I.sprite(1, 1, 60, (c, P) => {
        box(c, P, 0.45, 0.45, 0, 0.1, 0.1, 40, "#6b6f74");
        box(c, P, 0.25, 0.55, 0, 0.4, 0.3, 14, "#8d949b");
        poly(c, [P(0.05, 0.1, 40), P(0.95, 0.1, 40), P(0.95, 0.9, 54), P(0.05, 0.9, 54)], "#22406b");
        c.strokeStyle = "rgba(180,210,240,.6)"; c.lineWidth = 1;
        for (const t of [0.33, 0.66]) { const a = P(0.05 + 0.9 * t, 0.1, 40), b = P(0.05 + 0.9 * t, 0.9, 54); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      }),
      // the settling pond: a shallow pool with a rim of crushed limestone
      minePond: () => I.sprite(2, 2, 6, (c, P) => {
        const ring = (r, z) => { const out = []; for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; out.push(P(1 + Math.cos(a) * r, 1 + Math.sin(a) * r * 0.8, z)); } return out; };
        poly(c, ring(0.95, 2), "#d9d4c8"); poly(c, ring(0.78, 1), "#b8743e"); poly(c, ring(0.6, 1), "#6f8f9e");
      }, { noShadow: true })
    });
    const BP = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT, BAD, OK } = BP.kit;
    const txt = (c, t, x, y, col, size) => { c.save(); c.font = `700 ${size || 11}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = "center"; c.fillText(t, x, y); c.restore(); };
    BP.add("compass", (c) => {
      title(c, "Bearings: degrees from north");
      circ(c, 180, 122, 78); circ(c, 180, 122, 3, null, INK);
      for (let d = 0; d < 360; d += 15) { const a = (d - 90) * Math.PI / 180, r0 = d % 45 ? 72 : 64; line(c, [[180 + Math.cos(a) * r0, 122 + Math.sin(a) * r0], [180 + Math.cos(a) * 78, 122 + Math.sin(a) * 78]], d % 45 ? SOFT : INK, d % 45 ? 1 : 2); }
      [["N", 0, HOT], ["E", 90], ["S", 180], ["W", 270]].forEach(([t, d, col]) => { const a = (d - 90) * Math.PI / 180; txt(c, t, 180 + Math.cos(a) * 52, 126 + Math.sin(a) * 52, col || INK, 14); });
      [["0", 0], ["90", 90], ["180", 180], ["270", 270]].forEach(([t, d]) => { const a = (d - 90) * Math.PI / 180; txt(c, t, 180 + Math.cos(a) * 92, 126 + Math.sin(a) * 92, SOFT, 10); });
      tag(c, "The lookout tower is in the middle. Turn clockwise from north.", 270, 60, 205, 70, INK, 85);
    });
    BP.add("solarRadio", (c, o) => {
      title(c, "A solar radio");
      // panel, controller, battery with fuse, radio
      rect(c, 26, 46, 80, 48); line(c, [[52, 46], [52, 94]], SOFT, 1); line(c, [[79, 46], [79, 94]], SOFT, 1);
      rect(c, 150, 110, 60, 40, HOT); txt(c, "CHARGE", 180, 126, HOT, 9); txt(c, "CONTROLLER", 180, 138, HOT, 9);
      rect(c, 40, 150, 70, 44); txt(c, "+  -", 75, 160, INK, 10);
      rect(c, 262, 112, 66, 40);
      line(c, [[106, 70], [180, 70], [180, 110]], INK, 2);
      line(c, [[110, 172], [130, 172]], INK, 2); rect(c, 130, 167, 12, 10, BAD); line(c, [[142, 172], [180, 172], [180, 150]], INK, 2);
      line(c, [[210, 130], [262, 130]], INK, 2);
      tag(c, "Solar panel", 26, 36, 66, 46, INK, 90);
      tag(c, "Battery, 12 V", 28, 206, 60, 194, INK, 100);
      tag(c, o.quiz ? "Fuse" : "Fuse, close to the battery", 150, 196, 136, 177, BAD, 110);
      tag(c, "Radio", 278, 100, 295, 112, INK, 60);
      if (!o.quiz) tag(c, "Light in, electricity out", 120, 36, 106, 60, OK, 120);
    });
    BP.add("minePump", (c, o) => {
      title(c, "Pumping the mine water");
      // the hill and the boarded entrance
      line(c, [[16, 150], [70, 70], [140, 70], [150, 150]], INK, 2);
      rect(c, 84, 110, 36, 40); for (let y = 116; y < 150; y += 8) line(c, [[84, y], [120, y]], SOFT, 1);
      // orange water and the hose
      line(c, [[120, 150], [200, 150]], "#e0894a", 5);
      line(c, [[150, 150], [168, 126], [250, 126], [262, 150]], INK, 3);
      rect(c, 196, 116, 26, 18, HOT);
      // the generator, away from the entrance
      rect(c, 220, 60, 44, 30); line(c, [[242, 90], [210, 125]], HOT, 1.5);
      // the pond
      c.save(); c.beginPath(); c.ellipse(300, 170, 44, 14, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.restore();
      tag(c, "Boarded up: never go in", 22, 196, 100, 150, BAD, 110);
      tag(c, "Pump", 186, 100, 209, 116, HOT, 40);
      tag(c, "Generator", 276, 52, 262, 64, INK, 70);
      tag(c, o.quiz ? "Settling pond" : "Settling pond, limestone bottom", 250, 204, 300, 182, OK, 105);
    });
    BP.add("boatHull", (c, o) => {
      title(c, "A wooden boat");
      line(c, [[40, 90], [300, 90], [330, 70]], INK, 2);
      line(c, [[40, 90], [56, 150], [280, 150], [330, 70]], INK, 2);
      for (const y of [106, 122, 138]) line(c, [[46 + (y - 90) * 0.25, y], [292 - (y - 90) * 0.4, y]], SOFT, 1);
      if (!o.quiz) { c.save(); c.fillStyle = "rgba(255,143,122,.35)"; c.fillRect(120, 104, 56, 30); c.restore(); tag(c, "Broken planks", 186, 186, 150, 134, BAD, 120); }
      rect(c, 22, 70, 16, 70); line(c, [[30, 140], [30, 176]], INK, 3);
      tag(c, "Outboard on the stern", 26, 44, 30, 70, INK, 120);
      line(c, [[14, 176], [346, 176]], o.quiz ? SOFT : "#7fb2d6", 1.5);
      tag(c, o.quiz ? "Water" : "Waterline", 270, 196, 300, 176, SOFT, 80);
    });
  }

  /* ======================================================================= the tester (index.html?test) */
  function status() {
    const b = B(), f = b.fire;
    return `Fire: ${f ? f.phase + (f.late ? " (late)" : "") : fireReady() ? "ready now" : "not yet"} · Radio: ${b.radio ? (b.radio.done ? "done" : "asked") : "no"} · Mine: ${b.mine && b.mine.done ? "pumped" : mineOpen() ? "flooding" : "not yet"} · Boat: ${b.boat && b.boat.fixed ? "fixed, at " + (b.boat.at || "sea") : boatOpen() ? "ready to fix" : "not yet"}`;
  }
  function test(k) {
    const s = st(), f = flags(), S = FRG.Story.story(), list = f.backSeen || (f.backSeen = []);
    const see = (...ids) => ids.forEach((i) => list.includes(i) || list.push(i));
    if (k === "reset") { delete S.back; ["lookout_radio", "mine_pump", "cove_boat", "fire_call"].forEach((i) => delete S.prog[i]); if (onBoat()) { s.riding = false; G().refreshLook(); } hideClock(); refreshDecor(); G().objectiveChanged(); return; }
    s.level = Math.max(s.level || 0, 2); ["bikeFrame", "bikeBuilt", "classRebuild", "dirtFound", "dirtEngine", "dirtChassis", "dirtReady", "backVisited"].forEach((k) => (f[k] = true)); see("lookout", "mine", "cove");
    if (k === "fire") { delete B().fire; if (s.season === "Winter") s.season = "Autumn"; s.weather = "Sunny"; if (hour() < 9 || hour() >= 19) s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + 10 * 60; G().goMap("back", [8.2, 9.6]); }
    if (k === "call") { B().fire = { phase: "call", left: FIRE_TIME, late: false, day: s.dayCount }; }
    if (k === "radio") { B().fire = { phase: "done", day: s.dayCount }; B().radio = { told: true }; G().goMap("back", [8.2, 9.6]); }
    if (k === "mine") { s.level = Math.max(s.level, 4); delete B().mine; G().goMap("back", [38.5, 12]); }
    if (k === "boat") { delete B().boat; delete S.prog.cove_boat; G().goMap("back", [39.6, 39.4]); }
    if (k === "fixed") { B().boat = { fixed: true, at: "cove", been: {} }; G().goMap("back", [40.4, 41.6]); }
    refreshDecor(); G().objectiveChanged();
  }

  return { status, test, place, update, spots, sprites, tieUp, strand, hopping, sail, onBoat, objective, urgent, neededPart, LANDINGS, ROUTES, fireReady, calling,
    openView, fireCall, radio, mine, fixBoat, board, B };
})();
