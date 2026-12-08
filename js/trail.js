window.FRG = window.FRG || {};

/**
 * FRG.Trail: the back country on the dirt bike. Your own bike breaks down out there, using the same idea as a
 * customer job: a symptom, tests you choose, then a fix. Fixed on the spot, then you ride on.
 *
 *   update(dt, player)   called every frame; counts trips and distance, and starts a breakdown now and then
 *                        (never on the first trip: that one is just for fun)
 *   place(id)            the places to find: the lookout, the mine, the cove, the old fire ring
 *   FAULTS               the breakdowns (empty float bowl, fouled plug, chain off)
 * Grades: 3.11 (troubleshooting), 3.14 (chains), 4.5 / 3.10 where the fix explains the system.
 */
FRG.Trail = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const flags = () => st().flags || (st().flags = {});

  const TESTS = {
    gauge: "Look at the gas gauge",
    spark: "Pull the plug and check for spark",
    bowl: "Open the drain on the carburetor's float bowl",
    chain: "Look at the chain",
    tires: "Check the tires"
  };
  const FAULTS = {
    bowl: {
      say: "The engine sputters, then stops. It turns over, but it won't start.",
      results: { gauge: "The tank has plenty of gas.", spark: "A strong blue spark.", bowl: "Nothing comes out. The float bowl is empty.", chain: "The chain looks fine.", tires: "Both tires are fine." },
      finds: "bowl", outcome: "3.10",
      fixes: [
        ["Check the fuel valve under the tank", true, "The fuel valve got knocked to OFF on the rough road. You turn it ON, wait for the bowl to fill, and it starts. Gas flows from the tank, through the valve, into the float bowl, then into the engine."],
        ["Clean the spark plug", false, "The spark was already strong. That wasn't it."],
        ["Push it home", false, "Don't give up yet. You haven't found the problem."]
      ]
    },
    plug: {
      say: "The engine coughs and misses. It has no power, and black smoke puffs out of the pipe.",
      results: { gauge: "The tank has plenty of gas.", spark: "A weak orange spark. The plug tip is wet and black.", bowl: "Gas comes out. The carburetor is getting fuel.", chain: "The chain looks fine.", tires: "Both tires are fine." },
      finds: "spark", outcome: "3.11",
      fixes: [
        ["Dry the plug, clean it and re-gap it", true, "It runs smooth again. You left the choke on: too much fuel, not enough air. That soaks the plug in fuel and it fouls."],
        ["Fill up the tank", false, "The tank already has plenty of gas."],
        ["Tighten the chain", false, "The chain was fine. That won't fix a misfire."]
      ]
    },
    chain: {
      say: "Clank! The engine revs, but the bike rolls to a stop.",
      results: { gauge: "The tank has plenty of gas.", spark: "A strong blue spark.", bowl: "Gas comes out. The carburetor is getting fuel.", chain: "The chain came off the back sprocket. It's loose and dry.", tires: "Both tires are fine." },
      finds: "chain", outcome: "3.14",
      fixes: [
        ["Put the chain back on, set the slack, oil it", true, "Back on, 3 cm of slack, oiled. The chain carries the engine's power to the back wheel. Without it, the engine just revs."],
        ["Clean the carburetor", false, "The engine runs fine. The power isn't reaching the wheel."],
        ["Pump up the tires", false, "The tires were fine."]
      ]
    }
  };
  const ORDER = ["bowl", "chain", "plug"];

  /* ------------------------------------------------------------------ trips and triggers */
  let lastMap = "", dist = 0, at = 0, armed = false, lx = 0, ly = 0;
  function update(dt, player) {
    const s = st(), map = s.map, f = flags();
    if (map !== lastMap) {
      if (map === "back") {
        f.backTrips = (f.backTrips || 0) + 1; f.backVisited = true;
        dist = 0; armed = f.backTrips >= 2 && Math.random() < 0.75; at = 50 + Math.random() * 110;
      }
      lastMap = map; lx = player.x; ly = player.y;
      return;
    }
    if (map !== "back" || !armed || !s.riding || s.ride !== "dirt") { lx = player.x; ly = player.y; return; }
    dist += Math.hypot(player.x - lx, player.y - ly); lx = player.x; ly = player.y;
    if (dist > at && player.v > 2) { armed = false; breakdown(player); }
  }

  function breakdown(player) {
    const f = flags(), id = ORDER[(f.trailFaults || 0) % ORDER.length];
    f.trailFaults = (f.trailFaults || 0) + 1;
    player.v = 0;
    const F = FAULTS[id];
    const done = [];
    let fixTries = 0;
    const render = (fb, cls) => {
      G().openModal("Breakdown!", `
        <p class="wo-quote big">${esc(F.say)}</p>
        <p>You're a long way from the garage. Test first, then fix it.</p>
        <div class="tool-tray">${Object.entries(TESTS).map(([k, n]) => `<button class="chip ${done.includes(k) ? "on" : ""}" data-t="${k}" ${done.includes(k) ? "disabled" : ""}>${esc(n)}</button>`).join("")}</div>
        ${done.length ? `<ul class="test-log">${done.map((k) => `<li><b>${esc(TESTS[k])}:</b> ${esc(F.results[k])}</li>`).join("")}</ul>` : ""}
        ${done.length ? `<p><b>What will you do?</b></p><div class="pick-list">${F.fixes.map(([n], i) => `<button class="pick" data-f="${i}">${esc(n)}</button>`).join("")}</div>` : ""}
        <p class="wo-feedback ${cls || ""}">${esc(fb || "")}</p>`);
      document.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { done.push(b.dataset.t); G().addMinutes(5); if (FRG.Audio) FRG.Audio.sfx("click"); render(); }));
      document.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
        const [, right, why] = F.fixes[Number(b.dataset.f)];
        fixTries++;
        if (!right) { G().addMinutes(10); if (FRG.Audio) FRG.Audio.sfx("bad"); return render(why, "bad"); }
        const found = done.includes(F.finds);
        const extra = done.filter((k) => k !== F.finds).length;
        const score = (found ? 1 : 0.5) * (fixTries === 1 ? 1 : fixTries === 2 ? 0.7 : 0.5) * (extra <= 2 ? 1 : 0.85);
        FRG.Grades.record("3.11", score, 1, { job: "trail breakdown", step: id });
        if (FRG.Book) FRG.Book.trailFixed(id);
        FRG.Grades.record(F.outcome, found ? 1 : 0.6, 0.5, { job: "trail breakdown", step: id });
        if (FRG.Audio) FRG.Audio.sfx("good");
        G().addMinutes(15);
        G().openModal("Fixed", `<p>${esc(why)}</p>${found ? "" : `<p class="item-meta">Next time, test first: the right test points straight at the problem.</p>`}
          <div class="dialog-actions"><button class="btn btn-primary" id="tb-ok">Ride on</button></div>`);
        $("tb-ok").onclick = G().closeModal;
      }));
    };
    if (FRG.Audio) FRG.Audio.sfx("bad");
    render();
  }

  /* ------------------------------------------------------------------ the places */
  const PLACES = {
    lookout: ["Fire lookout", "You climb the ladder to the top. The whole bay is below you: the wharf, the lighthouse, the red mud flats. Twice a day the tide comes in over all of it. The Bay of Fundy has the highest tides in the world."],
    mine: ["The old mine", "An old copper mine, closed long ago. The entrance is boarded up. Old mines can have bad air and falling rock: never go in."],
    cove: ["Lighthouse Cove", "The logging road ends at a little beach. An old wreck sits in the sand. Across the water, you can see the Fundy Point Light."],
    campfire: ["Old fire ring", ""]
  };
  function place(id) {
    const s = st(), f = flags();
    const [title, text] = PLACES[id];
    if (id === "campfire") {
      const rested = f.restDay === s.dayCount;
      if (!rested) { f.restDay = s.dayCount; s.energy = Math.min(100, s.energy + 10); G().addMinutes(30); }
      return G().openModal(title, `<p>${rested ? "You already rested here today." : "You sit on a log for a while and listen to the woods. You feel better. (+10 energy)"}</p><div class="dialog-actions"><button class="btn btn-primary" id="tb-ok">OK</button></div>`), ($("tb-ok").onclick = G().closeModal);
    }
    const seen = f.backSeen || (f.backSeen = []);
    const first = !seen.includes(id);
    if (first) seen.push(id);
    const all = first && ["lookout", "mine", "cove"].every((k) => seen.includes(k));
    G().openModal(title, `<p>${esc(text)}</p>${all ? `<p><b>You found all three places in the back country.</b></p>` : ""}<div class="dialog-actions"><button class="btn btn-primary" id="tb-ok">OK</button></div>`);
    $("tb-ok").onclick = () => { G().closeModal(); G().objectiveChanged(); };
    if (first && FRG.Audio) FRG.Audio.sfx(all ? "heart" : "good");
  }

  return { update, place, breakdown, FAULTS };
})();
