window.FRG = window.FRG || {};

/**
 * FRG.EV: the electric car (Apprentice Level 3 on).
 *
 *   How you get it: at Level 3, Wade tows Ines Boudreau's electric hatchback to the garage. It won't wake up: its small
 *   12 V battery is flat (the big battery is fine). Fix it, and Ines, who is moving away, sells it to you.
 *   Driving: you get in at the car (Use), and drive it like the bikes (up = go, down = brake, left / right = steer).
 *   Letting off and braking use regenerative braking: the motor works as a generator and puts energy back.
 *   Energy: kWh per km grows with speed (air), with cold (the battery's chemistry slows down), and with the heater.
 *     The HUD shows the battery, the range left, and the power: orange when it uses energy, green for regen.
 *   Charging: park in front of the garage to plug in (Level 1, 1.4 kW, from the wall outlet; or Level 2, 7.2 kW, once
 *     you've had a charger installed). It charges while you work and overnight, on the shop's power bill.
 *     The fast chargers in the city: 50 kW, quick, but they cost more per kWh.
 *   Trips: quick travel between Fundy Road, the farm and the city. Pick the speed and the heater; the estimate
 *     isn't exact, so leave a little extra. Run out and Wade tows you home: $90 and the rest of the day.
 *   Roadside calls: some mornings someone is stuck somewhere. Drive out and fix it on the spot.
 *
 *   use()                the car (a spot that follows the car on each map)
 *   drive(d)             called by the game each frame while you drive: { dist, v0, v1, s, go } -> false if empty
 *   hud()                the riding HUD readout while you drive;  toggleHeat(), trips()
 *   update(dt), newDay(hours), onEnter(map), objective(), neededPart(), sprites(map), blocks(x, y)
 * Saved in state.story.ev: { stage, owned, kwh, map, x, y, h, heater, l2, call, weak12, had12 }.
 * Grades: 1.2, 1.28 (the 12 V battery), 4.5 (regen), 4.4 / 6.4 (kWh, charging, range), 1.1 (the charger's wire).
 */
FRG.EV = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const CAP = 34, HOME_KW = 1.4, L2_KW = 7.2, FAST_KW = 50, FAST_PRICE = 0.45, L2_COST = 450, TOW = 90, BUY = 400;
  const COLOR = "#2f7d6d", OWNER = "Ines Boudreau";
  const PARK = { fundy: [8.2, 28.8, 0], farm: [30.6, 22.6, Math.PI], city: [7.5, 17.5, Math.PI] };
  const CHARGERS = { city: [5.5, 17.5] };
  const SEASON = { Winter: 1.25, Autumn: 1.08, Spring: 1.08, Summer: 1 };
  const HEAT_KW = { Winter: 3, Autumn: 1.5, Spring: 1.5, Summer: 0.6 };
  const KM = { "farm|fundy": 6, "city|fundy": 40, "city|farm": 46 };
  const PLACES = { fundy: "Fundy Road", farm: "Coldwell Dairy", city: FRG.Maps.city.name };
  const tripKm = (a, b) => KM[[a, b].sort().join("|")] || 0;

  function ev() { const S = FRG.Story.story(); return S.ev || null; }
  const owned = () => { const e = ev(); return !!(e && e.owned); };
  const driving = () => st().riding && st().ride === "ev";
  const season = () => st().season || "Autumn";
  const perKm = (kmh) => (0.11 + 0.000006 * kmh * kmh) * SEASON[season()];
  const heatKw = () => { const e = ev(); return e && e.heater ? HEAT_KW[season()] : 0; };
  const pct = () => Math.round(ev().kwh / CAP * 100);
  const rangeKm = (kmh) => Math.max(0, Math.floor(ev().kwh / (perKm(kmh || 60) + heatKw() / (kmh || 60))));
  const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
  function plugged() {
    const e = ev();
    if (!owned() || driving() || e.map !== "fundy" || !near([e.x, e.y], PARK.fundy, 3)) return false;
    return !(FRG.Storm && FRG.Storm.outage());
  }
  const rate = () => (ev().l2 ? L2_KW : HOME_KW);
  function addCharge(kwh, billed) {
    const e = ev(), add = Math.max(0, Math.min(CAP - e.kwh, kwh));
    e.kwh += add;
    if (billed && add > 0 && FRG.Shop.addUse) FRG.Shop.addUse("ev", add);
    return add;
  }
  function park(map, x, y, h) { const e = ev(); Object.assign(e, { map, x, y, h }); }

  /* ------------------------------------------------------------------ driving */
  const KE = 0.00026;           // kWh of moving energy per (tile/s)^2 for a small car
  let meterKw = 0, regenOn = false;
  function drive(d) {
    const e = ev(); if (!e) return true;
    const kmh = Math.abs(d.v1) * 4;
    let use = d.dist * 0.05 * perKm(kmh) + heatKw() * d.s / 60;
    let back = 0;
    if (!d.go && Math.abs(d.v1) < Math.abs(d.v0)) back = 0.6 * KE * (d.v0 * d.v0 - d.v1 * d.v1);
    e.kwh = Math.max(0, e.kwh - use + back);
    e.used = (e.used || 0) + use; e.regen = (e.regen || 0) + back;
    const kw = d.s > 0 ? (use - back) / (d.s / 60) : 0;
    meterKw += (kw - meterKw) * Math.min(1, d.s * 6);
    regenOn = back > use * 0.5 && back > 0;
    if (e.kwh <= 0) { setTimeout(() => outOfCharge(), 50); return false; }
    return true;
  }
  function hud(player) {
    const e = ev(), kmh = Math.round(Math.abs(player.v) * 4), p = pct();
    const kw = Math.round(meterKw * 10) / 10, use = Math.max(0, Math.min(100, kw / 40 * 100)), gen = Math.max(0, Math.min(100, -kw / 20 * 100));
    return `<div><b>${kmh} km/h</b><div class="item-meta">${regenOn ? "Regen: charging the battery" : kw > 0.3 ? "Using power" : "Rolling"}</div>
        <div class="evmeter"><i class="gen" style="width:${gen / 2}%"></i><i class="use" style="width:${use / 2}%"></i></div><div class="item-meta">${kw > 0 ? kw.toFixed(1) + " kW out" : (-kw).toFixed(1) + " kW back in"}</div></div>
      <div class="fuel"><b>Battery ${p}%</b><div class="fuel-bar"><i style="width:${p}%" class="${p < 15 ? "low" : ""}"></i></div><div class="item-meta">${e.kwh.toFixed(1)} kWh &middot; about ${rangeKm(50)} km &middot; heater ${e.heater ? "on" : "off"}</div></div>`;
  }
  const hudKey = (player) => [Math.round(Math.abs(player.v) * 4), Math.round(meterKw * 5), regenOn, Math.round(ev().kwh * 10), ev().heater].join("|");
  function toggleHeat() { const e = ev(); if (!e) return; e.heater = !e.heater; G().toast(e.heater ? `Heater on: about ${HEAT_KW[season()]} kW.` : "Heater off. Longer range, colder toes.", ""); }
  function outOfCharge() {
    if (!driving()) return;
    G().exitCar(true);
    G().openModal("Out of charge", `<p>The battery's empty. The car coasts to a stop, and nothing you do makes it go.</p>
      <p>You call Wade. He tows it back to the garage. <b>$${TOW}</b>, and the rest of the day is gone.</p>
      <p class="item-meta">Next time, check the range before you go, and leave some extra. Cold and the heater use more.</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="e-ok">Call the tow</button></div>`);
    $("e-ok").onclick = () => tow();
  }
  function tow() {
    const s = st(), e = ev();
    if (s.cash >= TOW) s.cash -= TOW; else { s.owed = (s.owed || 0) + (TOW - s.cash); s.cash = 0; }
    s.timeMin = Math.max(s.timeMin, 18 * 60);
    e.tows = (e.tows || 0) + 1;
    park("fundy", ...PARK.fundy); e.kwh = Math.max(e.kwh, 0.5);
    G().closeModal();
    G().goMap("fundy", [PARK.fundy[0] + 2.4, PARK.fundy[1] - 0.2]);
    G().toast("Towed home. Park in front of the garage, and it charges.", "bad");
  }

  /* ------------------------------------------------------------------ the car (on the map) */
  function use() {
    const e = ev();
    if (!e) return;
    if (!e.owned) return e.stage === "offer" ? offer() : inesCar();
    if (e.weak12) return weak12();
    const s = st(), here = e.map;
    const fast = here === "city" && near([e.x, e.y], CHARGERS.city, 4);
    const charge = plugged() ? `<p class="item-meta">Plugged in at the garage: ${rate()} kW (${e.l2 ? "Level 2 charger" : "Level 1, the wall outlet"}). ${e.kwh >= CAP - 0.05 ? "Full." : `Full in about ${((CAP - e.kwh) / rate()).toFixed(1)} hours.`}</p>`
      : e.map === "fundy" && FRG.Storm && FRG.Storm.outage() ? `<p class="item-meta">The power's out. Nothing can charge right now.</p>`
      : `<p class="item-meta">Not plugged in. Park in front of the garage to charge${fast ? ", or use the fast charger here" : ""}.</p>`;
    G().openModal("Your electric car", `
      <div class="fuel"><b>Battery ${pct()}%</b> &middot; ${e.kwh.toFixed(1)} of ${CAP} kWh<div class="fuel-bar"><i style="width:${pct()}%"></i></div>
      <div class="item-meta">About ${rangeKm(50)} km in town today (${esc(season().toLowerCase())}, heater ${e.heater ? "on" : "off"}).</div></div>
      ${charge}
      <div class="dialog-actions">
        ${here === "fundy" && near([e.x, e.y], PARK.fundy, 3) && !e.l2 ? `<button class="btn" id="e-l2">Level 2 charger ($${L2_COST})</button>` : ""}
        ${fast ? `<button class="btn" id="e-fast">Fast charge</button>` : ""}
        <button class="btn" id="e-trip">Trip</button>
        <button class="btn btn-primary" id="e-drive" ${e.kwh <= 0.05 ? "disabled" : ""}>Drive</button>
        <button class="btn" id="e-no">Close</button></div>`);
    $("e-no").onclick = G().closeModal;
    $("e-drive").onclick = () => { G().closeModal(); G().enterCar(e.x, e.y, e.h); G().toast("Up to go, down to brake (and regen). Left and right to steer. Use to get out.", "good"); };
    $("e-trip").onclick = trips;
    if ($("e-l2")) $("e-l2").onclick = installL2;
    if ($("e-fast")) $("e-fast").onclick = fastCharge;
    void s;
  }

  // quick travel: pick the speed and the heater; it shows an estimate
  function trips() {
    const e = ev(), s = st(), from = e.map;
    if (FRG.Storm && FRG.Storm.active() && !FRG.Storm.roadsOpen()) return note("Snowed in", "<p>The roads are buried. Nobody can drive anywhere until the plow is running.</p>");
    let speed = 80;
    const est = (d) => { const k = tripKm(from, d); return k * perKm(speed) * (d === "city" || from === "city" ? 1.06 : 1) + heatKw() * k / speed; };
    const render = () => {
      const rows = ["fundy", "farm", "city"].filter((d) => d !== from).map((d) => {
        const k = tripKm(from, d), kwh = est(d), min = Math.round(k / speed * 60 + 4), ok = kwh <= e.kwh, close = ok && kwh > e.kwh * 0.85;
        return `<div class="shop-row ${close ? "need" : ""}"><div><b>${esc(PLACES[d])}</b><div class="item-meta">${k} km &middot; ${min} minutes &middot; about ${kwh.toFixed(1)} kWh${close ? " &middot; cutting it close" : ""}${ok ? "" : " &middot; not enough charge"}</div></div><button class="btn btn-sm" data-d="${d}" ${ok ? "" : "disabled"}>Go</button></div>`;
      }).join("");
      G().openModal("Take a trip", `
        <p>Battery: <b>${e.kwh.toFixed(1)} kWh</b> (${pct()}%). It's ${esc(season().toLowerCase())}.</p>
        <div class="seg"><span>Highway speed:</span><button class="btn btn-sm ${speed === 80 ? "btn-primary" : ""}" data-s="80">80 km/h</button><button class="btn btn-sm ${speed === 100 ? "btn-primary" : ""}" data-s="100">100 km/h</button>
          <span>Heater:</span><button class="btn btn-sm ${e.heater ? "btn-primary" : ""}" data-h="1">On</button><button class="btn btn-sm ${e.heater ? "" : "btn-primary"}" data-h="0">Off</button></div>
        ${rows}
        <p class="item-meta">Faster means more air to push, so more kWh per km. The heater uses power the whole trip. The estimate can be off: hills and wind.</p>
        <div class="dialog-actions"><button class="btn" id="e-no">Not now</button></div>`);
      $("e-no").onclick = G().closeModal;
      document.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { speed = Number(b.dataset.s); render(); }));
      document.querySelectorAll("[data-h]").forEach((b) => (b.onclick = () => { e.heater = b.dataset.h === "1"; render(); }));
      document.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => go(b.dataset.d)));
    };
    const go = (d) => {
      const k = tripKm(from, d), guess = est(d), real = guess * (0.97 + Math.random() * 0.15);
      G().closeModal();
      if (driving()) G().exitCar(true);
      if (real > e.kwh) {
        const got = Math.round(k * e.kwh / real);
        e.kwh = 0;
        G().addMinutes(Math.round(got / speed * 60));
        return note("Out of charge", `<p>${got} km down the road, the battery runs out. The estimate was about ${guess.toFixed(1)} kWh, but the trip needed ${real.toFixed(1)}.</p><p>Wade comes with the tow truck: <b>$${TOW}</b> and the rest of the day.</p>`, tow);
      }
      e.kwh -= real;
      G().addMinutes(Math.round(k / speed * 60 + 4));
      park(d, ...PARK[d]);
      G().goMap(d, [PARK[d][0], PARK[d][1]]);
      G().enterCar(...PARK[d]);
      if (FRG.Audio) FRG.Audio.sfx("door");
      G().toast(`${k} km to ${PLACES[d]}: ${real.toFixed(1)} kWh, ${(real / k).toFixed(2)} kWh per km. ${pct()}% left.`, "good");
      G().objectiveChanged();
    };
    render();
  }

  function fastCharge() {
    const e = ev(), s = st();
    const to80 = Math.max(0, CAP * 0.8 - e.kwh), slow = Math.max(0, CAP - Math.max(e.kwh, CAP * 0.8));
    const opts = [["To 80%", to80, to80 / FAST_KW], ["To 100%", to80 + slow, to80 / FAST_KW + slow / 11]].filter((o) => o[1] > 0.2);
    G().openModal("Fast charger", `<p>A ${FAST_KW} kW fast charger. <b>$${FAST_PRICE.toFixed(2)} a kWh</b> (the garage pays about $${FRG.Shop.PRICE.toFixed(2)}).</p>
      <p class="item-meta">Fast charging slows way down above 80%, to keep the battery from getting too hot.</p>
      ${opts.map(([n, kwh, h], i) => `<div class="shop-row"><div><b>${n}</b><div class="item-meta">${kwh.toFixed(1)} kWh &middot; ${Math.round(h * 60)} minutes</div></div><button class="btn btn-sm" data-c="${i}" ${s.cash < kwh * FAST_PRICE ? "disabled" : ""}>$${(kwh * FAST_PRICE).toFixed(2)}</button></div>`).join("") || "<p>The battery is already full.</p>"}
      <div class="dialog-actions"><button class="btn" id="e-no">Back</button></div>`);
    $("e-no").onclick = use;
    document.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => {
      const [, kwh, h] = opts[Number(b.dataset.c)];
      s.cash = Math.round((s.cash - kwh * FAST_PRICE) * 100) / 100;
      addCharge(kwh, false); G().addMinutes(Math.round(h * 60));
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast(`Charged ${kwh.toFixed(1)} kWh in ${Math.round(h * 60)} minutes.`, "good");
      use();
    }));
  }

  function installL2() {
    const s = st(), e = ev();
    if (s.cash < L2_COST) return note("Level 2 charger", `<p>A Level 2 charger, wire, breaker and the electrician: <b>$${L2_COST}</b>. You have $${Math.floor(s.cash)}.</p>`, use);
    G().openModal("Level 2 charger", `<p>A wall charger by the bay door: 240 volts, 7.2 kW. That's about 5 times faster than the wall outlet.</p>
      <p>Charger, heavy wire, a 40 amp breaker and a licensed electrician: <b>$${L2_COST}</b>.</p>
      <div class="dialog-actions"><button class="btn" id="e-no">Not now</button><button class="btn btn-primary" id="e-yes">Pay $${L2_COST}</button></div>`);
    $("e-no").onclick = use;
    $("e-yes").onclick = () => {
      s.cash -= L2_COST;
      FRG.Story.run("Installing the charger", "ev_l2", [
        { text: "<p>Pat Gaudet, the electrician, comes by. In Nova Scotia, wiring like this is a licensed electrician's job. You help, and you watch.</p>", pic: "evSystem" },
        { q: "Pat runs wire as thick as your finger. Why so thick for a car charger?", options: ["More current needs a thicker wire, or the wire gets hot", "Thick wire looks better", "Thin wire is too quiet"], outcome: "1.1",
          why: "The charger pulls about 30 amps for hours. Too thin a wire has too much resistance: it heats up and can start a fire." },
        { order: "Install the charger", outcome: "1.2", tip: "The power is off at the main before anyone touches the panel.",
          steps: ["Turn off the main breaker and test that it's dead", "Mount the charger by the bay door", "Run the heavy wire to the panel", "Fit a 40 amp breaker", "Connect the wires and close the panel", "Turn the main back on", "Plug in the car and watch it start charging"] },
        { q: "Level 2 adds 7.2 kW. About how long to put 36 kWh into the battery?", options: ["About 5 hours", "About 36 hours", "About 1 hour"], outcome: "4.4",
          why: "kWh divided by kW gives hours: 36 / 7.2 = 5 hours. The wall outlet (1.4 kW) would take about 26 hours." }
      ], () => { e.l2 = true; G().toast("Level 2 charger installed. Park in front of the garage to charge.", "good"); }, { job: "EV charger", pic: "evSystem" });
    };
  }

  /* ------------------------------------------------------------------ how you get it: Ines's car */
  function onEnter(map) {
    const S = FRG.Story.story(), s = st();
    if (map === "garage" && !S.ev && s.level >= 3) {
      S.ev = { stage: "towed", owned: false, kwh: 15, map: "fundy", x: PARK.fundy[0], y: PARK.fundy[1], h: PARK.fundy[2], heater: true, l2: false };
      FRG.Story.whenFree(() => {
        if (FRG.Audio) FRG.Audio.sfx("talk");
        note("A tow outside", `<p>Wade's tow truck backs up to the garage and lowers a small electric hatchback onto the gravel.</p>
          <p class="wo-quote big">"${OWNER}'s car. Won't even turn on. No lights, nothing. Says the big battery's half full. The dealer in the city can't see it till March."</p>
          <p class="item-meta">It's parked outside, in front of the garage.</p>`);
      }, 500);
    }
  }
  function inesCar() {
    FRG.Story.run(`${OWNER}'s electric car`, "ev_ines", [
      { text: `<p>${OWNER} shows up in a winter coat. "It was fine last night. This morning, nothing. Not even the door handles."</p><p>An electric car has two batteries: the big one that drives the motor, and a small 12 volt one.</p>`, pic: "evSystem" },
      { pic: "evSystem", q: "The big battery is half full, but nothing lights up. What does the car need to wake up?", options: ["Its small 12 V battery: it runs the computers that switch on the big battery", "Gasoline", "A spark plug"], outcome: "1.2",
        why: "The big battery is locked off until the car's computers wake up and close its switches. The computers run on the small 12 V battery." },
      { read: "voltRead", opts: { v: 10.9 }, q: "You test the 12 V battery. Use the chart. How charged is it?", options: ["Full", "About half", "Flat (empty)"], answer: 2, outcome: "1.28",
        why: "10.9 volts is flat, and it won't hold a charge. Small 12 V batteries in electric cars wear out like any other." },
      { part: "ev12v" },
      { order: "Replace the 12 V battery", outcome: "1.2", tip: "Same rule as any car: negative off first, and on last.",
        steps: ["Make sure the car is off, with the key fob away from it", "Open the front trunk", "Take the black (-) cable off first", "Take the red (+) cable off", "Lift out the old battery", "Set in the new one and clamp it down", "Red (+) on first, black (-) on last", "Push the start button"] },
      { pic: "regen", q: `${OWNER} asks: "Why does my range go UP when I drive down the hill into town?"`, options: ["Slowing down turns the motor into a generator, and it charges the battery", "The battery cools off going downhill", "Going downhill fills the battery with air"], outcome: "4.5",
        why: "That's regenerative braking. The wheels turn the motor, the motor makes electricity, and some of the moving energy goes back into the battery.",
        after: () => FRG.Shop.addWaste({ batteries: 1 }) }
    ], () => {
      const e = ev(), s = st(), pay = 80 + Math.round(FRG.JobData.PARTS.ev12v.cost * 1.3);
      s.cash += pay; e.stage = "offer";
      (s.log || (s.log = [])).push({ d: s.dayCount, job: "Electric car won't wake up", who: OWNER, note: "12 V battery flat. Replaced it." });
      if (FRG.Audio) FRG.Audio.sfx("coin");
      note("It wakes up", `<p>The dash lights up. ${OWNER} pays <b>$${pay}</b>.</p>
        <p class="wo-quote big">"Can I tell you something? I'm moving to Halifax next week. The new job comes with a car. Do you want this one? <b>$${BUY}</b>. The big battery still has about 85% of its health."</p>
        <p class="item-meta">You can buy it any time: use the car outside the garage.</p>`, () => G().objectiveChanged());
    }, { job: "EV 12 V battery", pic: "evSystem" });
  }
  function offer() {
    const s = st(), e = ev();
    G().openModal(`${OWNER}'s electric car`, `<p>A small electric hatchback. Battery ${pct()}%. The big battery still has about 85% of its health: about ${CAP} kWh you can use.</p>
      <p>${OWNER} wants <b>$${BUY}</b>. You have $${Math.floor(s.cash)}.</p>
      <ul class="test-log"><li>Drive it around town and out to the farm.</li><li>Quick trips to ${esc(FRG.Maps.city.name)}, any time.</li><li>Roadside calls: get paid to help people who are stuck.</li></ul>
      <div class="dialog-actions"><button class="btn" id="e-no">Not now</button><button class="btn btn-primary" id="e-buy" ${s.cash < BUY ? "disabled" : ""}>Buy it: $${BUY}</button></div>`);
    $("e-no").onclick = () => { e.passed = true; G().closeModal(); G().objectiveChanged(); };
    $("e-buy").onclick = () => {
      s.cash -= BUY; e.owned = true; e.stage = "owned"; e.heater = s.season === "Winter";
      if (FRG.Audio) FRG.Audio.sfx("heart");
      note("Your electric car", `<p>${OWNER} hands you the key fob. "Look after it."</p>
        <p>Park it in front of the garage and it charges from the wall outlet. Watch the battery: cold weather, speed and the heater all use more.</p>`, () => G().objectiveChanged());
    };
  }
  // a cold morning: your own car's 12 V battery is weak
  function weak12() {
    const e = ev();
    FRG.Story.run("Your car won't wake up", "ev_weak12", [
      { read: "voltRead", opts: { v: 11.7 }, q: "A cold morning, and your car is dead. You test the 12 V battery. How charged is it?", options: ["Full", "About half", "Flat (empty)"], answer: 2, outcome: "1.28",
        why: "11.7 volts: flat. The big battery is fine, but without the 12 V battery nothing can switch it on." },
      { order: "Charge the 12 V battery", outcome: "1.2", tip: "Plug the charger in last, and unplug it first.",
        steps: ["Car off", "Red clamp on the battery's + terminal", "Black clamp on a bare metal ground point", "Plug in the charger and set it to 12 V", "Wait until it says full", "Unplug the charger first, then take off the clamps"] },
      { q: "Why did the small battery go flat on a cold night?", options: ["Cold slows the chemistry inside, so it can give less", "Snow leaked into it", "The big battery drained it on purpose"], outcome: "4.4",
        why: "A battery stores chemical energy. In the cold the reaction slows down, so the same battery gives less." }
    ], () => { e.weak12 = false; e.had12 = true; G().toast("It wakes up. Back on the road.", "good"); }, { job: "EV 12 V battery", pic: "evSystem", minutes: 15 });
  }

  /* ------------------------------------------------------------------ roadside calls */
  const CALLS = {
    fundy: { x: 37.5, y: 34, where: "on Shore Road, past the salvage yard" },
    farm: { x: 22.5, y: 22.1, where: "by the Coldwell farm gate" },
    city: { x: 19.6, y: 27.1, where: `on a side street in ${FRG.Maps.city.name}` }
  };
  const FAULTS = {
    flat: { say: "A flat tire. And I've never changed one.", steps: [
      { order: "Put on the spare", outcome: "3.10", tip: "Loosen the nuts while the wheel is still on the ground, so it can't spin.",
        steps: ["Park well off the road with the hazard lights on", "Loosen the lug nuts a little, wheel still on the ground", "Jack it up at the jack point", "Take off the flat", "Put on the spare", "Snug the nuts, lower it, then tighten in a star pattern", "Check the spare's air pressure"] },
      { q: "Why tighten the nuts in a star pattern?", options: ["It pulls the wheel on evenly", "It's faster", "It stops rust"], outcome: "3.10", why: "Going across, a bit at a time, seats the wheel flat. One side first can leave it crooked and loose." }] },
    battery: { say: "It just goes click-click-click.", steps: [
      { read: "voltRead", opts: { v: 11.5 }, q: "You test the battery. Use the chart. How charged is it?", options: ["Full", "About half", "Flat (empty)"], answer: 2, outcome: "1.28", why: "11.5 volts: flat. Not enough current for the starter." },
      { order: "Boost it with your jump pack", outcome: "1.2", tip: "The last clamp goes on bare metal, away from the battery. Batteries can give off gas that a spark can light.",
        steps: ["Both ignitions off", "Red clamp on the dead battery's +", "Black clamp on bare metal on the engine, away from the battery", "Turn on the jump pack", "Start the car", "Take the clamps off in reverse order"] }] },
    gas: { say: "It sputtered and died on the hill. The gauge says a quarter tank!", steps: [
      { q: "The gauge says 1/4, it ran rough, then quit going uphill. What do you check first?", options: ["If there's really gas: the gauge could be stuck", "The tires", "The radio fuse"], outcome: "3.11",
        why: "Tap the gauge and it drops to empty. The float in the tank is stuck. Going uphill, the last bit of gas ran away from the pickup." },
      { order: "Get it going", outcome: "3.11", tip: "Engine off and no smoking while you pour gas.",
        steps: ["Engine off, hazard lights on", "Pour in the gas can with a funnel", "Turn the key on and off a few times to prime the pump", "Start it", "Tell them to fill up and get the gauge fixed"] }] }
  };
  function newDay(hours) {
    const e = ev(); if (!e) return;
    if (plugged()) { const got = addCharge(rate() * Math.max(0, hours || 0), true); if (got > 0.5) e.night = got; }
    e.call = null;
    if (e.owned && !(FRG.Storm && FRG.Storm.active())) {
      if (st().season === "Winter" && !e.had12 && !e.weak12 && Math.random() < 0.4) e.weak12 = true;
      else if (Math.random() < 0.35) {
        const maps = Object.keys(CALLS), map = maps[Math.floor(Math.random() * maps.length)], f = Object.keys(FAULTS)[Math.floor(Math.random() * 3)];
        const who = ["pyke", "hiltz", "doucette", "rosie", "melanson"][Math.floor(Math.random() * 5)];
        e.call = { map, fault: f, who };
      }
    }
  }
  function roadside() {
    const e = ev(), c = e.call; if (!c) return;
    const C = FRG.JobData.CUSTOMERS[c.who], F = FAULTS[c.fault];
    FRG.Story.run(`Roadside call: ${C.name}`, "call_" + st().dayCount, [{ text: `<p class="wo-quote big">"${esc(F.say)}"</p>` }].concat(F.steps), () => {
      const s = st(); s.cash += 45; e.call = null;
      if (FRG.Cast) FRG.Cast.jobDone(c.who);
      (s.log || (s.log = [])).push({ d: s.dayCount, job: "Roadside call", who: C.name, note: "" });
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast(`${C.name} pays $45. "You're a lifesaver."`, "good");
    }, { job: "roadside call", pic: c.fault === "battery" ? "battery" : c.fault === "flat" ? "wheelNuts" : "fuelSystem", minutes: 10 });
  }

  /* ------------------------------------------------------------------ the world: drawing, blocking, spots */
  function sprites(map) {
    const e = ev(), out = [];
    if (e && e.map === map && !driving() && (e.owned || e.stage)) {
      const img = FRG.People.car(COLOR).frame(FRG.People.dirOf(Math.cos(e.h), Math.sin(e.h), 16));
      out.push({ x: e.x, y: e.y, img, footY: FRG.People.CAR_FOOT_Y, r: 0.6 });
    }
    if (e && e.call && e.call.map === map) { const C = CALLS[map]; out.push({ x: C.x, y: C.y, s: FRG.Art.get("carBlue") }); }
    return out;
  }
  function blocks(x, y) {
    const e = ev(), map = st().map;
    if (e && e.map === map && !driving() && (e.owned || e.stage)) {
      const dx = x - e.x, dy = y - e.y, c = Math.cos(e.h), n = Math.sin(e.h);
      if (Math.abs(dx * c + dy * n) < 0.85 && Math.abs(-dx * n + dy * c) < 0.38) return true;
    }
    if (e && e.call && e.call.map === map) { const C = CALLS[map]; if (x > C.x && x < C.x + 2 && y > C.y && y < C.y + 1) return true; }
    return FRG.Story.truckBlocks(map, x, y);
  }
  function addSpots() {
    for (const map of ["fundy", "farm", "city"]) {
      const M = FRG.Maps[map]; M.spots = M.spots || [];
      M.spots.push({
        id: "evCar", r: 1.6,
        get x() { const e = ev(); return e ? e.x : -99; }, get y() { const e = ev(); return e ? e.y : -99; },
        label: () => (owned() ? `Your electric car (${pct()}%)` : `${OWNER}'s electric car`),
        verb: () => (!owned() ? (ev().stage === "offer" ? "look" : "work on it") : "use"),
        when: () => { const e = ev(); return !!e && e.map === map && !driving() && (e.owned || !!e.stage); },
        use
      });
      M.spots.push({
        id: "evCall", r: 1.8, x: CALLS[map].x + 1, y: CALLS[map].y + 1.6,
        label: () => { const e = ev(); return e && e.call ? `${FRG.JobData.CUSTOMERS[e.call.who].name}'s car` : ""; }, verb: "help",
        when: () => { const e = ev(); return !!e && !!e.call && e.call.map === map && !driving(); },
        use: roadside
      });
      if (FRG.Story.TRUCK_AT[map]) {
        const at = FRG.Story.TRUCK_AT[map];
        M.spots.push({ id: "myTruck", r: 1.5, x: at[0] + 1, y: at[1] + 1.5, label: "The shop truck", verb: "drive somewhere",
          when: () => FRG.Story.story().truckAt === map, use: FRG.Story.truckTrips });
      }
    }
  }
  addSpots();

  function update(dt) {
    const e = ev(); if (!e || !owned()) return;
    if (plugged() && e.kwh < CAP) addCharge(rate() * dt / 1000 / 60, true);
  }

  /* ------------------------------------------------------------------ goals */
  function objective() {
    const e = ev(), s = st();
    if (!e) return "";
    if (e.stage === "towed") return (s.inv || {}).ev12v || !(FRG.Story.story().prog.ev_ines >= 3) ? `Look at ${OWNER}'s electric car, parked in front of the garage.` : `Buy a 12 V battery at Bayside Parts for ${OWNER}'s car.`;
    if (e.stage === "offer" && !e.owned && s.cash >= BUY && !e.passed) return `${OWNER} is selling the electric car for $${BUY}. It's in front of the garage.`;
    if (e.weak12) return "Your electric car won't wake up. Check its 12 V battery.";
    if (e.call) return `Roadside call: ${FRG.JobData.CUSTOMERS[e.call.who].name} is stuck ${CALLS[e.call.map].where}. Take the electric car.`;
    return "";
  }
  function neededPart() {
    const e = ev();
    if (e && e.stage === "towed" && FRG.Story.story().prog.ev_ines >= 3 && !(st().inv || {}).ev12v) return "ev12v";
    return null;
  }
  function note(title, html, after) {
    G().openModal(title, `${html}<div class="dialog-actions"><button class="btn btn-primary" id="e-ok">OK</button></div>`);
    $("e-ok").onclick = () => { G().closeModal(); if (after) after(); };
  }

  return {
    use, drive, hud, hudKey, toggleHeat, trips, update, newDay, onEnter, objective, neededPart, sprites, blocks, park,
    owned, plugged, tow, COLOR, CAP, PARK, perKm, rangeKm, ev, addCharge,
    // for the dash: the power meter (kW out, or back in when negative), regen on, battery %, range
    meter: () => ({ kw: meterKw, regen: regenOn, pct: pct(), km: rangeKm(50) })
  };
})();
