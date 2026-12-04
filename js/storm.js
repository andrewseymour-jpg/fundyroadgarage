window.FRG = window.FRG || {};

/**
 * FRG.Storm: the winter storm, the story's climax (near the end of Apprentice Level 3).
 *
 *   It comes the morning after you're ready: Level 3 with 10 jobs done at that level (or Level 4), at least 2 fleet
 *   jobs for the town, and your own electric car. Overnight a nor'easter drops 60 cm of snow and the power goes out.
 *   Four things have to keep running, each a short hands-on task:
 *     the plow (fire hall): gelled diesel in the cold, then the gear for pushing snow up the hill (3.12, 3.11, 3.4)
 *     the ambulance (fire hall): a weak battery in the cold, a safe boost, is it charging? (1.28, 1.2, 4.4)
 *     the garage (the panel): your electric car powers it; pick what to run under 3,600 W; how long will it last? (6.4, 4.4)
 *     the dairy (the barn, after the plow clears the road): the generator for the milking machines (5.6, 3.11, 3.2)
 *   Then council meets at the town hall and votes to keep the fleet work local. The end card shows your year so far;
 *   play goes on toward the Red Seal, and fleet jobs pay a bonus.
 *
 *   newDay(), active(), outage(), roadsOpen(), canGo(map), dark(map), objective(), place(id), morning()
 * Saved in state.story.storm: { day, tasks: { plow, ambulance, power, dairy }, told, done, doneDay }.
 */
FRG.Storm = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const S = () => FRG.Story.story();
  const storm = () => S().storm || null;
  const active = () => { const m = storm(); return !!m && !m.done; };
  const tasks = () => storm().tasks;
  const outage = () => active();
  const roadsOpen = () => !active() || !!tasks().plow;
  const canGo = (map) => map !== "farm" || roadsOpen();
  const dark = (map) => (map === "garage" && active() && !tasks().power ? 0.6 : 0);
  const INVERTER = 3600;

  function ready() {
    const s = st();
    const lvl = s.level >= 4 || (s.level === 3 && (s.levelJobs || 0) >= 10);
    return lvl && S().fleet >= 2 && FRG.EV.owned();
  }
  function newDay() {
    const m = storm();
    if (!m && ready()) S().storm = { day: st().dayCount, tasks: {}, told: false };
    if (active()) st().weather = "Snow";
  }
  // the morning it hits
  function morning() {
    const m = storm(); if (!active() || m.told) return;
    m.told = true;
    if (FRG.Audio) FRG.Audio.sfx("bad");
    G().openModal("The storm", `<p class="wo-quote big">A nor'easter came in overnight. Sixty centimetres of snow, and wind off the bay all night.</p>
      <p><b>The power is out across the whole shore.</b> The highway is closed. No buses.</p>
      <p>Your phone buzzes. Chief Tobin: "The plow won't start, and the ambulance is dead in the bay. Can you get down to the fire hall? And Gail's got sixty cows that need milking."</p>
      <p class="item-meta">The garage is dark and cold. Your electric car's battery could help with that.</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="w-ok">Boots on</button></div>`);
    $("w-ok").onclick = () => { G().closeModal(); G().objectiveChanged(); };
  }

  /* ------------------------------------------------------------------ the tasks */
  function plow() {
    FRG.Story.run("The town plow", "storm_plow", [
      { text: `<p>Barb Melanson drives the plow in winter. "It cranks and cranks, but it won't fire. It's minus 25 out here."</p><p>The plow has a big diesel engine.</p>`, pic: "dieselGel" },
      { read: "fuelJar", opts: { diesel: true, bad: true }, q: "You drain some diesel from the plow's tank into a jar. Compare it with warm diesel. What's wrong?", options: ["It's gelled: wax in the fuel froze into crystals", "Nothing, it's fine", "Somebody filled it with gas"], answer: 0, outcome: "3.12",
        why: "Diesel has wax in it. In deep cold the wax turns into crystals and the fuel goes cloudy and thick. It plugs the fuel filter." },
      { order: "Get the plow running", outcome: "3.11", tip: "Warm it first. A new filter just plugs again if the fuel is still cold.",
        steps: ["Plug in the block heater", "Warm the fuel filter and the fuel lines", "Put in a new fuel filter", "Add anti-gel to the tank", "Bleed the air out of the fuel lines", "Start it and let it warm up"] },
      { pic: "plowGear", q: "Barb has to push heavy, wet snow up Church Hill. Which gear?", options: ["A low gear: slower, but more torque to push", "Top gear: faster is stronger", "Neutral, and let it coast"], outcome: "3.4",
        why: "Low gear trades speed for torque. A small gear turning a big one is slow, but it pushes hard. That's what you need for a heavy load uphill." }
    ], () => { tasks().plow = true; G().toast("The plow is out. The roads are opening up.", "good"); }, { job: "storm plow", pic: "dieselGel", minutes: 20 });
  }
  function ambulance() {
    FRG.Story.run("The ambulance", "storm_amb", [
      { text: "<p>The ambulance has been sitting in the cold bay with the power out. The paramedic turns the key: rrr... rrr... click.</p>", pic: "battery" },
      { read: "voltRead", opts: { v: 11.6 }, q: "You test the battery. Use the chart. How charged is it?", options: ["Full", "About half", "Flat (empty)"], answer: 2, outcome: "1.28",
        why: "11.6 volts is flat. Not enough to spin a big engine in the cold." },
      { order: "Boost it safely from the fire truck", outcome: "1.2", tip: "The last clamp goes on bare metal on the dead engine, away from the battery. A spark near a battery can light the gas it gives off.",
        steps: ["Both vehicles off", "Red clamp on the dead battery's +", "Other red clamp on the good battery's +", "Black clamp on the good battery's -", "Last black clamp on bare metal on the dead engine", "Start the fire truck, then the ambulance", "Take the clamps off in reverse order"] },
      { read: "chargeRead", opts: { v: 14.2 }, q: "It's running. You put the meter on the battery. Is the alternator charging it?", options: ["Yes, it's charging", "No, it isn't charging"], answer: 0, outcome: "1.28",
        why: "About 13.8 to 14.5 volts with the engine running means the alternator is charging. 12.6 or less would mean it isn't." },
      { q: "Why was the battery so weak this morning?", options: ["Cold slows the chemistry inside the battery, so it gives less current", "Snow drained the electricity out", "The ambulance was too heavy"], outcome: "4.4",
        why: "A battery stores chemical energy. At minus 25 it can give maybe half of what it gives on a warm day, just when a cold engine needs the most." }
    ], () => { tasks().ambulance = true; G().toast("The ambulance is ready to roll.", "good"); }, { job: "storm ambulance", pic: "battery", minutes: 15 });
  }
  function dairy() {
    FRG.Story.run("Coldwell Dairy", "storm_dairy", [
      { text: `<p>Gail Coldwell meets you at the barn in a headlamp. "Sixty cows, and they need milking twice a day, storm or no storm. The milking machines need power. The generator won't go."</p>`, pic: "genset" },
      { read: "dipRead", opts: { level: 0.1, dark: false, what: "Generator oil" }, q: "Check the oil before you start it. What do you see?", options: ["It's full", "It's low: add oil first"], answer: 1, outcome: "5.6",
        why: "The oil is way down. The low-oil switch stops the engine to save it. Oil keeps the moving parts from grinding on each other." },
      { order: "Start the generator safely", outcome: "3.11", tip: "Generators go outside, never in the barn. The exhaust has carbon monoxide.",
        steps: ["Set it up outside, away from doors and windows", "Top up the oil", "Fill it with fuel", "Choke on, then pull to start", "Ease the choke off as it warms up", "Switch the barn to the generator, then turn on the milking machines"] },
      { q: "Why must a generator never run inside the barn or the garage?", options: ["Its exhaust has carbon monoxide, a poison gas you can't see or smell", "It's too loud", "It might get snow on it"], outcome: "3.2",
        why: "Burning fuel makes carbon monoxide. Indoors it builds up fast and can kill people and animals. Generators run outside." }
    ], () => { tasks().dairy = true; G().toast("The milking machines hum. Sixty happy cows.", "good"); }, { job: "storm generator", pic: "genset", minutes: 20 });
  }
  function power() {
    const e = FRG.EV.ev();
    if (!e || !e.owned || e.map !== "fundy" || Math.hypot(e.x - FRG.EV.PARK.fundy[0], e.y - FRG.EV.PARK.fundy[1]) > 3) {
      return FRG.Story.msg("No power", `<p>The panel is dead. The heater is off, and the garage is getting cold.</p><p>Your electric car can power the garage. Park it in front of the garage first.</p>`);
    }
    if (e.kwh < 8) return FRG.Story.msg("Not enough charge", `<p>The car has only ${e.kwh.toFixed(1)} kWh. That won't last long. With the power out, the fast chargers in ${esc(FRG.Maps.city.name)} are the only place to charge.</p>`);
    const P = FRG.Shop.power();
    const LOADS = [
      { id: "lights", name: P.led ? "LED shop lights" : "Old shop lights", w: P.led ? 144 : 1200, need: true },
      { id: "heater", name: "Space heater", w: 1500, need: true },
      { id: "charger", name: "Battery charger (the ambulance's spare batteries)", w: 600, need: true },
      { id: "radio", name: "Radio (the storm news)", w: 25 },
      { id: "compressor", name: "Air compressor", w: 1500 },
      { id: "coffee", name: "Coffee maker", w: 900 }
    ];
    FRG.Story.run("Power from the car", "storm_power", [
      { text: "<p>Your car has a big battery and an inverter. Plug the garage into the car, and it can run the shop for hours.</p><p>But the inverter can only give out 3,600 watts at once. Pick what to run.</p>", pic: "v2l" },
      { pic: "v2l", game: (el, cv, done) => {
        const on = new Set(["lights"]);
        let tries = 0;
        const render = (fb, cls) => {
          const total = LOADS.filter((l) => on.has(l.id)).reduce((a, l) => a + l.w, 0);
          el.innerHTML = `<p><b>What will you run?</b> The crew needs light, heat and the battery charger.</p>
            ${LOADS.map((l) => `<label class="shop-row"><span><input type="checkbox" data-l="${l.id}" ${on.has(l.id) ? "checked" : ""}> ${esc(l.name)}</span><b>${l.w.toLocaleString()} W</b></label>`).join("")}
            <p>Total: <b class="${total > INVERTER ? "bad" : ""}">${total.toLocaleString()} W</b> of ${INVERTER.toLocaleString()} W</p>
            <div class="dialog-actions"><button class="btn btn-primary" id="w-on">Switch on</button></div><p class="wo-feedback ${cls || ""}">${esc(fb || "")}</p>`;
          el.querySelectorAll("[data-l]").forEach((x) => (x.onchange = () => { if (x.checked) on.add(x.dataset.l); else on.delete(x.dataset.l); render(); }));
          el.querySelector("#w-on").onclick = () => {
            tries++;
            if (total > INVERTER) { if (FRG.Audio) FRG.Audio.sfx("bad"); return render(`Click. The inverter shuts off: ${total.toLocaleString()} W is more than it can give. Take something off.`, "bad"); }
            const miss = LOADS.filter((l) => l.need && !on.has(l.id));
            if (miss.length) return render(`It runs, but the crew still needs: ${miss.map((l) => l.name.toLowerCase()).join(", ")}.`, "bad");
            if (FRG.Audio) FRG.Audio.sfx("good");
            done(tries === 1 ? 1 : tries === 2 ? 0.7 : 0.5);
          };
        };
        render();
      }, outcome: "6.4" },
      { pic: "v2l", q: "The car has 30 kWh left. The garage is using about 3 kW. About how long can it run?", options: ["About 10 hours", "About 3 hours", "About 90 hours"], outcome: "4.4",
        why: "kWh divided by kW gives hours: 30 / 3 = 10 hours. Turning off what you don't need makes it last longer." }
    ], () => {
      tasks().power = true; e.kwh = Math.max(2, e.kwh - 8);
      G().toast("The garage lights come on. The heater ticks. Warm hands.", "good");
    }, { job: "storm power", pic: "v2l", minutes: 15 });
  }
  function council() {
    const s = st();
    FRG.Story.run("Council meets", "storm_council", [
      { text: "<p>Town hall is packed. Folding chairs, wet boots, a coffee urn running off the fire hall's generator.</p><p>Chief Tobin stands up.</p>", pic: "v2l" },
      { text: `<p class="wo-quote big">"The power was out for fourteen hours. The plow ran. The ambulance ran. The Coldwell cows got milked, and the fire hall had heat and light."</p>
        <p class="wo-quote big">"All of it because somebody in this town knew how to fix things, and was here to do it. That's what the fleet contract is for."</p>`, pic: "v2l" },
      { q: "Councillor Hiltz asks you: \"The quick-lube chain is cheaper. Why should the town pay a bit more to keep the work here?\"", options: ["Someone local can come at 3 in the morning in a storm, and the money stays in town", "Because the quick-lube is ugly", "Because nobody else can fix a plow"], outcome: "7.1",
        why: "A local shop is close, it knows the trucks, and it shows up when it matters. And the money and the jobs stay in town." },
      { text: "<p>The vote: five to nothing. <b>The town's fleet work stays on Fundy Road.</b></p><p>People clap. Rosie hugs you. Somebody's kid asks if they can see the electric car.</p>", btn: "Finish" }
    ], () => {
      const m = storm(); m.done = true; m.doneDay = s.dayCount;
      s.weather = "Cloudy";
      ending();
    }, { job: "council", pic: "v2l", minutes: 60 });
  }
  function ending() {
    const s = st(), J = FRG.Jobs.state(), heard = FRG.Story.story().tapes.length;
    if (FRG.Audio) FRG.Audio.sfx("heart");
    G().openModal("Fundy Road Garage", `<div class="ending">
      <p class="wo-quote big">You kept the town running.</p>
      <ul class="test-log">
        <li><b>${s.dayCount}</b> days on Fundy Road</li>
        <li><b>${J.done}</b> jobs finished</li>
        <li><b>${heard}</b> of ${FRG.Story.TAPES.length} of ${"Walt"}'s tapes found</li>
        <li>${esc(s.levelTitle)}</li>
      </ul>
      <p>The fleet contract is yours: every fleet job pays a bonus now.</p>
      <p>The story isn't over. There's still the Red Seal exam ahead${FRG.Story.restored() ? "" : `, and ${"Walt"}'s pickup to finish`}.</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="w-ok">Keep playing</button></div></div>`);
    $("w-ok").onclick = () => { G().closeModal(); G().objectiveChanged(); G().save(true); };
  }

  /* ------------------------------------------------------------------ where things happen */
  function place(id) {
    if (!active()) return false;
    const T = tasks();
    if (id === "firehall") {
      if (T.plow && T.ambulance) { FRG.Story.msg("Fire hall", "<p>The plow is out, and the ambulance is warm and ready. The crew waves you off.</p>"); return true; }
      G().openModal("Fire hall", `<p>Running on a small generator. Wet gear everywhere. Chief Tobin points at two trucks.</p>
        <div class="pick-list">
          <button class="pick" id="w-plow" ${T.plow ? "disabled" : ""}>The plow${T.plow ? ": running" : ": won't start"}</button>
          <button class="pick" id="w-amb" ${T.ambulance ? "disabled" : ""}>The ambulance${T.ambulance ? ": ready" : ": dead battery"}</button>
        </div><div class="dialog-actions"><button class="btn" id="w-no">Back</button></div>`);
      $("w-no").onclick = G().closeModal;
      $("w-plow").onclick = plow; $("w-amb").onclick = ambulance;
      return true;
    }
    if (id === "barn" && !T.dairy) { dairy(); return true; }
    if (id === "panel" && !T.power) { power(); return true; }
    if (id === "townhall") {
      const left = ["plow", "ambulance", "power", "dairy"].filter((k) => !T[k]);
      if (left.length) { FRG.Story.msg("Town hall", "<p>Dark and locked. Chief Tobin's note on the door: \"Council meets once everything's running.\"</p>"); return true; }
      council(); return true;
    }
    return false;
  }
  function objective() {
    if (!active()) return "";
    const T = tasks(), map = st().map;
    if (!T.plow) return "Storm: the town plow won't start. Go to the fire hall on Main Street.";
    if (!T.ambulance) return "Storm: the ambulance is dead in its bay at the fire hall.";
    if (!T.power) return FRG.EV.ev() && FRG.EV.ev().map === "fundy" && Math.hypot(FRG.EV.ev().x - FRG.EV.PARK.fundy[0], FRG.EV.ev().y - FRG.EV.PARK.fundy[1]) <= 3
      ? "Storm: power the garage from your car. Use the electrical panel." : "Storm: park your electric car in front of the garage, then use the electrical panel.";
    if (!T.dairy) return map === "farm" ? "Storm: get Gail's generator going. It's at the barn." : "Storm: the road's plowed. Get out to Coldwell Dairy: the cows need milking.";
    return "Storm: everything's running. Council is meeting at the town hall.";
  }

  return { newDay, morning, active, outage, roadsOpen, canGo, dark, objective, place, ready, ending };
})();
