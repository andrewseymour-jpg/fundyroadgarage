window.FRG = window.FRG || {};

/**
 * FRG.Places: what happens when you use a door, a spot or talk to someone.
 *   door(b), spot(s), npc(n)   called by the game when you press Use
 *   logbook()                  your level, jobs and skills (outcome percents)
 *   BUS                        the timetable
 *
 * Fundy Road: your house (sleep), the diner (food = energy, labelled in kJ), Bayside Parts (parts on account),
 * the salvage yard (the bike frame), the bus stop. The garage: work orders, bay 1, the workbench, the tarps.
 * The city: the trade college (training blocks = level ups), the bus terminal, the cafe.
 */
FRG.Places = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, D = FRG.JobData;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const MENTOR = "Mr. Ainsley";
  const clock = (m) => { const h = Math.floor(m / 60) % 24, mm = Math.round(m % 60); return `${(h % 12) || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const msg = (title, html, after) => {
    G().openModal(title, `${html}<div class="dialog-actions"><button class="btn btn-primary" id="p-ok">OK</button></div>`);
    $("p-ok").onclick = () => { G().closeModal(); if (after) after(); }; $("p-ok").focus();
  };
  const flags = () => st().flags || (st().flags = {});

  /* ------------------------------------------------------------------ food and sleep */
  const MENUS = {
    diner: { title: "Tidewater Diner", items: [["Coffee and a muffin", 4, 1400], ["Fish chowder and a roll", 9, 2300], ["Breakfast plate", 11, 3400], ["Lobster roll and fries", 16, 3800]] },
    cafe: { title: "Corner Cafe", items: [["Tea and a cookie", 3, 900], ["Ham sandwich", 7, 2100], ["Soup and sandwich", 10, 3000]] }
  };
  // 1 point of energy is about 75 kJ for this game's purposes
  const GOSSIP = [
    "Wade at the salvage yard pays for old batteries. Your great-uncle left a few, I bet.",
    "Stu's been telling everyone about the Fundy 100 again.",
    "Gail says her tractor's been smoking. Black smoke, like tar.",
    "Chief Tobin's at council every Tuesday about the fleet contract.",
    "Jordan's car made a noise like a goose this morning.",
    "Remy says lobster prices are up. Good year for the wharf.",
    "The quick-lube at the highway put up a big new sign. Nobody likes it.",
    "Barb says the bus heater's acting up. Cold mornings.",
    "Your garage used to sell gas, you know. Forty cents a litre, back then.",
    "Mrs. Doucet's snowblower is broken again. She could use a hand.",
    "Jean-Luc's always fussing over that outboard. Knock on his door sometime.",
    "Mr. LeBlanc's car wouldn't start this morning. Battery, I bet."
  ];
  function food(id) {
    const M = MENUS[id], s = st(), f = flags();
    const diner = id === "diner", special = diner ? s.dayCount % M.items.length : -1;
    const price = (i) => (i === special ? M.items[i][1] - 2 : M.items[i][1]);
    const coffee = diner && FRG.Cast.perk("rosie") && f.coffeeDay !== s.dayCount;
    const rows = M.items.map(([n, p, kj], i) => `<div class="shop-row ${i === special ? "need" : ""}"><div><b>${esc(n)}</b>${i === special ? ` <span class="tag">Today's special</span>` : ""}<div class="item-meta">${kj.toLocaleString()} kJ of food energy</div></div><button class="btn btn-sm" data-f="${i}" ${s.cash < price(i) ? "disabled" : ""}>$${price(i)}</button></div>`).join("");
    G().openModal(M.title, `
      ${diner ? `<p class="wo-quote">Rosie: "${esc(GOSSIP[(s.dayCount * 5) % GOSSIP.length])}"</p>` : ""}
      <p>Your energy: <b>${Math.round(s.energy)}%</b>. Food is your fuel: walking, riding and working all use it.</p>
      ${coffee ? `<div class="shop-row need"><div><b>Coffee, on Rosie</b><div class="item-meta">1,000 kJ. Free, once a day.</div></div><button class="btn btn-sm" id="p-coffee">Free</button></div>` : ""}
      ${rows}
      <p class="item-meta">kJ = kilojoules, a measure of energy. A busy day uses about 10,000 kJ.</p>
      <div class="dialog-actions">${diner ? `<button class="btn" id="p-talk">Talk to Rosie</button>` : ""}<button class="btn" id="p-ok">Done</button></div>`);
    if ($("p-talk")) $("p-talk").onclick = () => FRG.Cast.talk("rosie", () => food(id));
    if ($("p-coffee")) $("p-coffee").onclick = () => {
      if (s.energy >= 99) { G().toast("You're too full for anything more."); return; }
      f.coffeeDay = s.dayCount; s.energy = Math.min(100, s.energy + 1000 / 75); G().addMinutes(10);
      G().toast("Coffee: +1,000 kJ. Thanks, Rosie.", "good"); food(id);
    };
    document.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
      const [n, , kj] = M.items[Number(b.dataset.f)], p = price(Number(b.dataset.f));
      if (s.cash < p) return;
      if (s.energy >= 99) { G().toast("You're too full to eat any more."); return; }
      s.cash -= p; s.energy = Math.min(100, s.energy + kj / 75);
      G().addMinutes(20);
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast(`${n}: +${kj.toLocaleString()} kJ.`, "good");
      food(id);
    }));
    $("p-ok").onclick = G().closeModal;
  }
  function home() {
    const s = st(), h = (s.timeMin / 60) % 24, late = h >= 19 || h < 5;
    G().openModal("Your house", `
      <p>A small, quiet house behind the garage.</p>
      <p>${late ? "It's getting late. Sleeping restores your energy and starts a new day." : "It's a bit early to sleep, but you can if you're worn out."}</p>
      <div class="dialog-actions"><button class="btn" id="p-no">Not yet</button><button class="btn btn-primary" id="p-sleep">Sleep until morning</button></div>`);
    $("p-no").onclick = G().closeModal;
    $("p-sleep").onclick = () => { G().closeModal(); G().sleep(); };
  }

  /* ------------------------------------------------------------------ parts and salvage */
  function parts() {
    const s = st(), inv = s.inv || (s.inv = {});
    const need = FRG.Jobs.current();
    const jobPart = need && need.v.part, storyPart = FRG.Story && FRG.Story.neededPart();
    // your own projects: the bicycle, then the dirt bike's rings, chain oil and plug
    const f0 = flags(), rb = f0.rebuild, has = (id) => (inv[id] || 0) > 0;
    const ownPart = f0.bikeFrame && !f0.bikeBuilt && !has("chainLube") ? "chainLube"
      : rb && rb.engine === "dirtBike" && rb.phase === "wait" && !has("pistonRings") ? "pistonRings"
      : f0.dirtEngine && !f0.dirtChassis ? (!has("chainLube") ? "chainLube" : !has("sparkPlug") ? "sparkPlug" : null) : null;
    const needPart = [jobPart, storyPart, ownPart].find((id) => id && D.PARTS[id]) || null;
    const ACCOUNT_MAX = 250;
    const off = FRG.Regulars ? FRG.Regulars.partPrice(FRG.Cast.perk("dot") ? 0.9 : 1) : FRG.Cast.perk("dot") ? 0.9 : 1, cost = (id) => Math.round(D.PARTS[id].cost * off * 100) / 100;
    // the part for the job in bay 1 first, then what's on the shelf; the rest of the catalogue folds away
    const row = ([id, p]) => `<div class="shop-row ${id === needPart ? "need" : ""}"><div><b>${esc(p.name)}</b><div class="item-meta">On the shelf at the garage: ${inv[id] || 0}${id === needPart ? (id === jobPart ? " &middot; needed for the job in bay 1" : " &middot; needed for your project") : ""}</div></div><button class="btn btn-sm" data-p="${id}">Buy $${cost(id)}</button></div>`;
    const all = Object.entries(D.PARTS), top = all.filter(([id]) => id === needPart || inv[id]).sort(([a], [b]) => (a === needPart ? -1 : b === needPart ? 1 : 0));
    const rest = all.filter((e) => !top.includes(e));
    const rows = top.map(row).join("") + `<details class="catalog"${top.length ? "" : " open"}><summary>All parts (${rest.length})</summary>${rest.map(row).join("")}</details>`;
    const f = flags(), gasNeed = Math.max(0, G().TANK - (s.fuel || 0)), gasCost = Math.ceil(gasNeed * G().GAS_PRICE * 100) / 100;
    const gas = f.dirtFound ? `<h3 class="set-h">Gas (cash only)</h3>
      <div class="shop-row"><div><b>Fill the dirt bike's tank</b><div class="item-meta">${(s.fuel || 0).toFixed(1)} of ${G().TANK} L now &middot; $${G().GAS_PRICE.toFixed(2)} a litre</div></div><button class="btn btn-sm" id="p-gas" ${gasNeed < 0.1 || s.cash < gasCost ? "disabled" : ""}>$${gasCost.toFixed(2)}</button></div>
      <div class="shop-row"><div><b>Spare gas can, 2 L</b><div class="item-meta">Carried with you. Used if you run dry. You have ${inv.gasCan || 0}.</div></div><button class="btn btn-sm" id="p-can" ${s.cash < 4 || (inv.gasCan || 0) >= 2 ? "disabled" : ""}>$4.00</button></div>` : "";
    // Dot keeps the store 8 to 5 (open early, so a new student's first job doesn't wait) (FRG.Cast: she's out front just before and after). The gas pump is self-serve.
    const hr = s.timeMin / 60;
    if (hr < 8 || hr >= 17) {
      G().openModal("Bayside Parts & Supply", `
        <p><b>Closed.</b> A sign on the counter: "Open 8 to 5. ${hr < 8 ? "Back at 8" : "Back tomorrow"}. Dot."</p>
        ${gas ? gas.replace("Gas (cash only)", "Gas pump (self-serve, cash)") : ""}
        <div class="dialog-actions"><button class="btn" id="p-ok">Done</button></div>`);
    } else
    G().openModal("Bayside Parts & Supply", `
      <p>Dot: "Parts go on the garage's account. You pay me when your customer pays you."${off <= 0.7 ? ` <span class="tag">At Dot's cost: ${(st().regulars || {}).atCost} more parts</span>` : off < 1 ? ` <span class="tag">10% off for you</span>` : ""}</p>
      ${FRG.Race ? FRG.Race.offerRow() : ""}
      ${rows}
      ${gas}
      <p class="item-meta">Garage account owed: <b>$${Math.round((s.owed || 0) * 100) / 100}</b> (limit $${ACCOUNT_MAX})</p>
      <div class="dialog-actions"><button class="btn" id="p-talk">Talk to Dot</button><button class="btn" id="p-ok">Done</button></div>`);
    if ($("p-talk")) $("p-talk").onclick = () => FRG.Cast.talk("dot", parts);
    if ($("p-race")) $("p-race").onclick = () => FRG.Race.offer(parts);
    if ($("p-gas")) $("p-gas").onclick = () => {
      if (s.cash < gasCost) return;
      s.cash = Math.round((s.cash - gasCost) * 100) / 100; s.fuel = G().TANK;
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast(`Tank full: ${gasNeed.toFixed(1)} L for $${gasCost.toFixed(2)}.`, "good"); G().objectiveChanged(); parts();
    };
    if ($("p-can")) $("p-can").onclick = () => {
      if (s.cash < 4) return;
      s.cash -= 4; inv.gasCan = (inv.gasCan || 0) + 1;
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast("Spare gas can: 2 L.", "good"); parts();
    };
    document.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.p;
      // the account has a limit: past it, only the part a job or project needs goes on it
      if (id !== needPart && (s.owed || 0) + cost(id) > ACCOUNT_MAX) { G().toast(`Dot: "The account is at its limit ($${ACCOUNT_MAX}). Pay some off first."`, "bad"); return; }
      inv[id] = (inv[id] || 0) + 1; s.owed = Math.round(((s.owed || 0) + cost(id)) * 100) / 100;
      if (FRG.Regulars && off <= 0.7) FRG.Regulars.usePartPrice();
      if (FRG.Audio) FRG.Audio.sfx("coin");
      // one toast: the purchase, and the collection book if it's new there
      const isNew = FRG.Book ? FRG.Book.saw("p:" + id, true).length > 0 : false;
      G().toast(`Bought: ${D.PARTS[id].name}, on the account.${isNew ? " New in your collection book." : ""}`, "good");
      G().objectiveChanged();
      parts();
    }));
    $("p-ok").onclick = G().closeModal;
  }
  function salvage() {
    const s = st(), f = flags();
    let body = `<p>Wade: "Cars, parts, scrap. Used oil, old batteries and tires come here too: we send them off to be recycled."</p>`;
    const kinds = FRG.Shop.wasteCount();
    body += kinds ? `<div class="shop-row need"><div><b>Drop off the garage's waste</b><div class="item-meta">${kinds} kind${kinds > 1 ? "s" : ""} of waste in the waste corner. Sort it into the right bins.</div></div><button class="btn btn-sm" id="p-recycle">Sort it</button></div>` : `<p class="item-meta">Your waste corner is empty.</p>`;
    let btn = "";
    if (!f.bikeFrame) {
      body += `<div class="shop-row"><div><b>Old bicycle frame</b><div class="item-meta">Rusty but straight. Needs a chain, air and a tune-up.</div></div><button class="btn btn-sm" id="p-frame" ${s.cash < 12 ? "disabled" : ""}>$12</button></div>`;
    } else body += `<p class="item-meta">${f.bikeBuilt ? "How's that bike riding?" : "Fix that frame up on your workbench."}</p>`;
    if (FRG.Flip) body += FRG.Flip.salvageRows();
    if (FRG.Race) body += FRG.Race.carRow();
    G().openModal("Salvage Yard Office", body + `<div class="dialog-actions">${btn}<button class="btn" id="p-talk">Talk to Wade</button><button class="btn" id="p-ok">Done</button></div>`);
    $("p-talk").onclick = () => FRG.Cast.talk("wade", salvage);
    if (FRG.Flip) FRG.Flip.bindSalvage(salvage);
    if ($("p-racecar")) $("p-racecar").onclick = () => FRG.Race.buyCar(salvage);
    if ($("p-recycle")) $("p-recycle").onclick = () => { flags().recycled = true; FRG.Shop.recycle(salvage); };
    if ($("p-frame")) $("p-frame").onclick = () => {
      if (s.cash < 12) return;
      s.cash -= 12; f.bikeFrame = true;
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().closeModal();
      msg("Old bicycle frame", `<p>You carry the frame back to the garage and put it by the workbench.</p><p>It needs <b>chain oil</b> from Bayside Parts, then you can rebuild it on the bench.</p>`, () => G().objectiveChanged());
    };
    $("p-ok").onclick = G().closeModal;
  }

  /* ------------------------------------------------------------------ the bike rebuild */
  function bench() {
    const s = st(), f = flags(), inv = s.inv || (s.inv = {});
    if (!f.bikeFrame || f.bikeBuilt) { msg("Workbench", `<p>Your great-uncle's bench. Every tool has an outline painted on the pegboard, so you can see what's missing.</p>`); return; }
    if (!inv.chainLube) { msg("The bike frame", `<p>The chain is dry and rusty. Get <b>bike chain oil</b> at Bayside Parts first.</p>`, () => G().objectiveChanged()); return; }
    G().openModal("Rebuild the bicycle", `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side"><div id="mini"></div></div></div>
      <div class="mentor"><b>${MENTOR}:</b> Chain first, then air, then brakes. Oil the chain last so it doesn't pick up grit while you work.</div></div>`, { wide: true });
    FRG.Workshop.hands($("mini"), $("bp"), "bike", { show: s.level <= 1 }, (score) => {
      FRG.Grades.record("3.14", score, 0.5, { job: "bike", step: "repair" });
      FRG.Grades.record("5.6", 1, 0.25, { job: "bike", step: "oil" });
      FRG.Jobs.questionGame($("mini"), { explore: "gears", q: "You're riding up a steep hill. Which gears make pedalling easier?",
        options: ["A small front gear and a big back gear", "A big front gear and a small back gear", "Gears don't change how hard it is"], answer: 0,
        why: "A small gear turning a big gear is slower but stronger. You get more turning force (torque) for the hill, but you go slower." }, (right) => {
        FRG.Grades.record("3.14", right ? 1 : 0, 1, { job: "bike", step: "question" });
        inv.chainLube -= 1; if (!inv.chainLube) delete inv.chainLube;
        f.bikeBuilt = true;
        if (!G().state.bikes) G().state.bikes = {};
        G().addMinutes(40);
        FRG.World.refresh();
        msg("Your bicycle", `<p>It rolls! It's parked outside, by the garage door. Walk up to it and press <span class="kbd">${esc(FRG.Settings.keyLabel("ride"))}</span> to get on and off.</p>
          <p>Gears: <span class="kbd">${esc(FRG.Settings.keyLabel("gearDown"))}</span> for a lower gear (easy starts, hills, grass) and <span class="kbd">${esc(FRG.Settings.keyLabel("gearUp"))}</span> for a higher gear (fast on the road).</p>
          <p>Pedalling uses your energy. Eat to refuel.</p>`, () => G().objectiveChanged());
      }, false, 5);
    });
  }

  /* ------------------------------------------------------------------ the engine stand and the dirt bike (Phase 3) */
  const workArea = (mentorSays) => `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side"><div id="mini"></div></div></div>
      ${mentorSays ? `<div class="mentor"><b>${MENTOR}:</b> ${mentorSays}</div>` : ""}</div>`;
  function engineStand() {
    const s = st(), f = flags();
    if (s.level < 1) return msg("Small-engine stand", `<p>A small engine bolted to a stand: one cylinder, a pull cord, a carburetor. The same kind you take apart in class.</p><p class="item-meta">${MENTOR}: "Once you're registered as an apprentice, we'll take one apart together."</p>`);
    if (f.classRebuild && !f.rebuild) {
      G().openModal("Small-engine stand", `<p>You rebuilt this engine. It runs like new.</p><p>Want to take it apart again for practice? Practice counts in your logbook.</p>
        <div class="dialog-actions"><button class="btn" id="p-no">Not now</button><button class="btn btn-primary" id="p-go">Rebuild it again</button></div>`);
      $("p-no").onclick = G().closeModal; $("p-go").onclick = () => runRebuild("classEngine");
      return;
    }
    runRebuild("classEngine");
  }
  function runRebuild(id) {
    const f = flags(), first = id === "classEngine" ? !f.classRebuild : !f.dirtEngine;
    if (f.rebuild && f.rebuild.engine && f.rebuild.engine !== id) return msg("One engine at a time", `<p>You're part way through the ${f.rebuild.engine === "dirtBike" ? "dirt bike's engine" : "class engine"}. Finish that one first.</p>`);
    G().openModal(id === "classEngine" ? "Engine rebuild" : "The dirt bike's engine", workArea(id === "classEngine"
      ? (first ? "Drain it, then take it apart from the outside in. Lay every part out in order: the last part off is the first part back on." : "Your turn. No hints this time unless you get stuck.")
      : "Same kind of engine as the class one. You know this. Measure everything: an old engine hides worn parts."), { wide: true });
    const R = FRG.Rebuild.ENGINES[id];
    R.guide = id === "classEngine" && first;
    FRG.Rebuild.open(id, $("mini"), $("bp"), () => {
      G().addMinutes(90);
      FRG.Shop.addWaste(id === "classEngine" ? { oil: 0.6, gas: 0.5 } : { oil: 1, gas: 1.5, scrap: 1 });
      (st().log || (st().log = [])).push({ job: id === "classEngine" ? "Class engine rebuild" : "Dirt bike engine rebuild", who: MENTOR, d: st().dayCount, note: "" });
      if (id === "classEngine") {
        const was = f.classRebuild; f.classRebuild = true;
        msg("Engine rebuilt", was ? `<p>Faster every time. That's how it gets into your hands.</p>` :
          `<p>${MENTOR} signs your logbook.</p><p>"You just did what every apprentice does in their first year. Now look under that small tarp in bay 2. Same kind of engine, just bigger."</p>`, () => G().objectiveChanged());
      } else {
        f.dirtEngine = true;
        msg("The engine runs", `<p>The old trail bike's engine runs smooth. New rings, timing on the marks, valves set.</p><p>Next: the chain, the tires and the spark plug. Then gas.</p>`, () => { G().objectiveChanged(); dirtBike(); });
      }
    });
  }
  function dirtBike() {
    const s = st(), f = flags(), inv = s.inv || (s.inv = {});
    if (f.dirtReady && !G().bikeInGarage("dirt")) return msg("Your dirt bike", "<p>It isn't here. It's still where you left it.</p>");
    if (f.dirtReady) {
      G().openModal("Your dirt bike", `<p>Gas: <b>${(s.fuel || 0).toFixed(1)} L</b> of ${G().TANK} L.</p><p>Helmet on. Ride it out?</p>
        <div class="dialog-actions"><button class="btn" id="p-no">Not now</button><button class="btn btn-primary" id="p-go">Ride it out</button></div>`);
      $("p-no").onclick = G().closeModal; $("p-go").onclick = () => G().takeBikeOut("dirt");
      return;
    }
    if (!f.dirtFound) {
      if (!f.classRebuild) return msg("Under the tarps", `<p>A big tarp covers your great-uncle's old pickup. Under a smaller tarp beside it, you can see the shape of a dirt bike.</p>
        <p class="item-meta">${MENTOR}: "${s.level < 1 ? "Those can wait. Get some jobs under your belt first." : "That bike has the same kind of engine as the one on the stand. Learn on the stand first."}"</p>`);
      f.dirtFound = true; FRG.World.refresh();
      return msg("Under the small tarp", `<p>You pull the tarp off. Dust everywhere. It's a little red trail bike: one cylinder, a carburetor, knobby tires.</p>
        <p>${MENTOR}: "Your great-uncle rode that up the old logging road every fall. The engine's tired, the chain is dry, and the plug is probably done. Fix it up and the back country is yours."</p>`, () => { G().objectiveChanged(); dirtBike(); });
    }
    const items = [
      { done: !!f.dirtEngine, name: "Rebuild the engine", note: f.rebuild && f.rebuild.engine === "dirtBike" ? "in progress" : "on the stand, like the class engine", act: "engine" },
      { done: !!f.dirtChassis, name: "Chain, tires and spark plug", note: "needs chain oil and a spark plug from Bayside Parts", act: "chassis" },
      { done: (s.fuel || 0) > 0, name: "Gas in the tank", note: "Bayside Parts sells gas", act: null },
      { done: false, name: "Start it up", note: "", act: "start" }
    ];
    const ready = items.slice(0, 3).every((i) => i.done);
    G().openModal("Restore the dirt bike", `<ul class="restore-list">${items.map((i) => `<li class="${i.done ? "done" : ""}"><span><b>${esc(i.name)}</b>${i.note && !i.done ? `<br><span class="item-meta">${esc(i.note)}</span>` : ""}</span>
        ${i.done ? "&#10003;" : i.act === "start" ? `<button class="btn btn-sm btn-primary" data-act="start" ${ready ? "" : "disabled"}>Start it</button>` : i.act ? `<button class="btn btn-sm" data-act="${i.act}">Work on it</button>` : ""}</li>`).join("")}</ul>
      <div class="dialog-actions"><button class="btn" id="p-ok">Close</button></div>`);
    $("p-ok").onclick = G().closeModal;
    document.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => {
      const a = b.dataset.act;
      if (a === "engine") return runRebuild("dirtBike");
      if (a === "chassis") return dirtChassis();
      if (a === "start") return firstRide();
    }));
  }
  function dirtChassis() {
    const s = st(), f = flags(), inv = s.inv || (s.inv = {});
    const miss = [!inv.chainLube && "chain oil", !inv.sparkPlug && "a small-engine spark plug"].filter(Boolean);
    if (miss.length) return msg("Chain, tires and spark plug", `<p>You need ${miss.join(" and ")} from Bayside Parts first.</p>`, () => G().objectiveChanged());
    G().openModal("Chain, tires and spark plug", workArea("Chain first: slack, then tighten, then oil. Tires low for the trail. Then a new plug."), { wide: true });
    FRG.Workshop.hands($("mini"), $("bp"), "dirtbike", { show: false, game: (name, el, cb) => FRG.Jobs.gapGame(el, { target: 0.76 }, cb) }, (score) => {
      FRG.Grades.record("3.14", score, 0.5, { job: "dirt bike", step: "chain" });
      FRG.Grades.record("3.11", score, 0.5, { job: "dirt bike", step: "plug" });
      FRG.Jobs.questionGame($("mini"), { explore: "gears", q: "The dirt bike has a small sprocket on the engine and a big one on the back wheel. Why?",
        options: ["So the wheel turns slower but with more force, for climbing", "So the wheel turns faster than the engine", "To make the chain last longer"], answer: 0,
        why: "A small gear turning a big gear is slower but stronger. The engine spins fast; the back wheel gets more turning force (torque) to climb hills." }, (right) => {
        FRG.Grades.record("3.14", right ? 1 : 0, 1, { job: "dirt bike", step: "question" });
        FRG.Grades.record("3.4", right ? 1 : 0.3, 0.5, { job: "dirt bike", step: "question" });
        ["chainLube", "sparkPlug"].forEach((k) => { inv[k] -= 1; if (!inv[k]) delete inv[k]; });
        f.dirtChassis = true; G().addMinutes(40); G().objectiveChanged();
        dirtBike();
      }, false, 6);
    });
  }
  function firstRide() {
    const f = flags();
    f.dirtReady = true; FRG.World.refresh(); G().objectiveChanged();
    if (FRG.Audio) FRG.Audio.sfx("good");
    msg("It starts!", `<p>Choke on, two pulls on the kick-starter, and the old bike coughs to life. Choke off. It settles into a steady thump.</p>
      <p>Press <span class="kbd">${esc(FRG.Settings.keyLabel("moto"))}</span> outside to get on and off. Up for gas, down to brake, left and right to steer.</p>
      <p>Gears: <span class="kbd">${esc(FRG.Settings.keyLabel("gearDown"))}</span> down, <span class="kbd">${esc(FRG.Settings.keyLabel("gearUp"))}</span> up. Low gears pull hard; high gears go fast.</p>
      <p>Watch the gas. The old logging road past the gate at the top of the trunk road is open to you now.</p>`, () => dirtBike());
  }
  function trailhead() {
    const s = st(), f = flags();
    if (s.riding && s.ride === "dirt") return FRG.Roads.go("log", "fundy");
    if (f.dirtReady) return msg("Old logging road", `<p>Washed out and rough, but your dirt bike can handle it. Get on it (<span class="kbd">${esc(FRG.Settings.keyLabel("moto"))}</span>) and ride through the gap beside the gate.</p>`);
    return msg("Old logging road", `<p>The road past the gate is washed out and rough: rocks, mud and roots. Too far and too rough to walk or pedal.</p><p class="item-meta">You'd need something with an engine and knobby tires.</p>`);
  }

  /* ------------------------------------------------------------------ the bus */
  const BUS = { fundy: [8 * 60, 12 * 60, 16 * 60], city: [10 * 60 + 30, 14 * 60 + 30, 18 * 60 + 30], ride: 45, fare: 3 };
  function bus(from) {
    if (FRG.Storm && FRG.Storm.active()) return msg("No buses today", "<p>The highway is closed for the storm. No buses until it's plowed.</p>");
    const s = st(), to = from === "fundy" ? "city" : "fundy";
    const toName = FRG.Maps[to].name;
    const now = s.timeMin % (24 * 60);
    const next = BUS[from].find((t) => t >= now - 2);
    const times = BUS[from].map((t) => `<span class="${t === next ? "now" : t < now ? "gone" : ""}">${clock(t)}</span>`).join(" ");
    let body = `<p><b>Bus to ${esc(toName)}</b> &middot; fare $${BUS.fare} &middot; about ${BUS.ride} minutes</p><p class="timetable">${times}</p>`;
    let actions = `<button class="btn" id="p-no">Not now</button>`;
    if (next == null) body += `<p>The last bus has gone. The first bus tomorrow leaves at ${clock(BUS[from][0])}.</p>`;
    else if (s.cash < BUS.fare) body += `<p>You need $${BUS.fare} for the fare.</p>`;
    else actions += `<button class="btn btn-primary" id="p-ride">${next - now > 3 ? `Wait for the ${clock(next)} bus` : "Get on the bus"}</button>`;
    G().openModal(from === "fundy" ? "Bus stop" : "Bus Terminal", body + `<div class="dialog-actions">${actions}</div>`);
    $("p-no").onclick = G().closeModal;
    if ($("p-ride")) $("p-ride").onclick = () => {
      s.cash -= BUS.fare;
      s.timeMin += Math.max(0, next - now);
      rideBus(from, to);
    };
  }
  const BUS_QS = [
    { outcome: "6.4", pic: "perPerson", q: "A full bus carries 40 people. Which uses less fuel for each person?", options: ["The full bus", "40 people each driving a car", "They use the same"], answer: 0,
      why: "One big engine moving 40 people uses far less fuel per person than 40 car engines." },
    { outcome: "3.12", explore: "diesel", q: "This bus has a diesel engine. What does a diesel NOT have?", options: ["Spark plugs", "Pistons", "Fuel"], answer: 0,
      why: "A diesel squeezes air so hard it gets hot enough to light the fuel by itself. No spark needed." },
    { outcome: "4.4", pic: "airBrake", q: "The bus stops with a loud hiss. What kind of brakes does a big bus use?", options: ["Air brakes", "Bicycle brakes", "No brakes, just the engine"], answer: 0,
      why: "Big buses and trucks push their brakes on with air pressure. The hiss is air let out after a stop." },
    { outcome: "5.2", pic: "blockHeater", picOpts: { quiz: true }, q: "It's minus 25 out. The driver plugged the bus in all night. Why?", options: ["A block heater keeps the engine warm so it starts", "To charge a big electric motor", "To keep the seats warm"], answer: 0,
      why: "A cold diesel is hard to start. A block heater warms the engine coolant overnight." },
    { outcome: "3.14", pic: "dualTires", q: "The back of the bus has two tires on each side, side by side. Why?", options: ["To carry more weight", "To look cool", "So a flat doesn't matter"], answer: 0,
      why: "Two tires share the load. The back axle carries most of the weight of a full bus." }
  ];
  function rideBus(from, to) {
    const s = st();
    s.busRides = (s.busRides || 0) + 1;
    const Q = BUS_QS[s.busRides % BUS_QS.length];
    G().openModal("On the bus", `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div>
      <div class="wo-side"><p>The bus rumbles along the shore road. The driver says it's a diesel.</p><div id="mini"></div></div></div></div>`, { wide: true });
    FRG.Blueprint.draw($("bp"), Q.pic || "bus", Q.picOpts || {});
    // the driver likes a passenger who knows engines: a right answer gets your fare back; a wrong one, and you were
    // so busy thinking about it you missed your stop (to the end of the line and back: half an hour)
    FRG.Jobs.questionGame($("mini"), Q, (right) => {
      FRG.Grades.record(Q.outcome, right ? 1 : 0, 0.25, { job: "bus", step: "ride" });
      s.timeMin += BUS.ride + (right ? 0 : 30);
      if (right) s.cash += BUS.fare;
      G().closeModal();
      G().goMap(to, FRG.Maps[to].busAt || FRG.Maps[to].spawn);
      if (right) G().toast(`"You know your engines." The driver gives you your $${BUS.fare} back. You arrive in ${FRG.Maps[to].name}.`, "good");
      else G().toast(`You were thinking so hard you missed your stop. 30 minutes late to ${FRG.Maps[to].name}.`, "bad");
    }, false, s.busRides);
  }

  /* ------------------------------------------------------------------ the trade college */
  // the questions come from FRG.Blocks (js/blocks.js): a bank per level, each question with a picture
  function college() {
    const s = st();
    const due = s.blockDue;
    if (!due) {
      const need = G().jobsToNext();
      msg(`${FRG.Maps.city.name} Trades College`, `
        <p>Apprentices from all over Nova Scotia come here for training blocks: a few weeks of school between work.</p>
        ${s.level >= 5 ? "<p>You're a Red Seal technician. Congratulations!</p>" : `<p>Your next training block opens after <b>${need}</b> more job${need === 1 ? "" : "s"}.</p>`}
        <p class="item-meta">Careers board: automotive service technician, heavy-duty equipment technician, truck and transport mechanic, small engine technician, motorcycle technician, marine mechanic. All are Red Seal or provincial trades in Nova Scotia.</p>`);
      FRG.Grades.record("7.1", 1, 0.25, { job: "college", step: "careers" });
      return;
    }
    const title = G().LEVELS[due];
    const seed = s.dayCount * 13 + due + (s.blockTry || 0) * 101;
    const qs = FRG.Blocks.pick(due, seed, s.blockLast);
    let i = 0, right = 0;
    const ask = () => {
      G().openModal(`Training block: ${title}`, `<div class="wo"><div class="wo-steps">${qs.map((_, k) => `<span class="${k < i ? "done" : k === i ? "now" : ""}">${k + 1}</span>`).join("")}</div><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side" id="mini"></div></div></div>`, { wide: true });
      FRG.Jobs.questionGame($("mini"), qs[i], (ok) => {
        FRG.Grades.record(qs[i].outcome, ok ? 1 : 0, 1, { job: "block" + due, step: "q" + i });
        if (ok) right++;
        i++;
        if (i < qs.length) ask(); else done();
      }, false, seed + i);
    };
    const PASS = 3;
    const done = () => {
      if (right < PASS) {
        s.timeMin += 120;
        s.blockTry = (s.blockTry || 0) + 1; s.blockLast = qs.map((q) => q.q);   // the next try asks other questions
        G().objectiveChanged();
        msg("Training block: not yet", `<p>You got <b>${right} of ${qs.length}</b>. You need ${PASS} to pass.</p>
          <p>Read the "why" under each answer: the questions come from the jobs you've done. Look in your logbook, then try again. Next time the questions are different.</p>`);
        G().save(true);
        return;
      }
      s.level = due; s.levelTitle = title; s.levelJobs = 0; s.blockDue = 0; s.blockTry = 0; s.blockLast = [];
      s.timeMin += 120;
      G().objectiveChanged();
      if (FRG.Audio) FRG.Audio.sfx("heart");
      msg("Training block done", `<p>You got <b>${right} of ${qs.length}</b>.</p><p class="levelup">You are now: ${esc(title)}</p>
        <p>${due === 1 ? `${MENTOR} will still show you each step, but now you copy. Head back to Fundy Road: there's work waiting.` : due >= 5 ? `That was the last block. With your Red Seal, you can work as a technician anywhere in Canada.</p>
        <p>${MENTOR}: "Your great-uncle would be proud. The garage is yours now, all the way. Keep the lights on."` : "Less help from here on: hints are there when you ask."}</p>`);
      G().save(true);
    };
    G().openModal(`${FRG.Maps.city.name} Trades College`, `<p>"You're here for your training block? Good. Five questions, mostly about the jobs you've been doing. Take your time."</p>
      <div class="dialog-actions"><button class="btn" id="p-no">Later</button><button class="btn btn-primary" id="p-go">Start</button></div>`);
    $("p-no").onclick = G().closeModal; $("p-go").onclick = ask;
  }

  /* ------------------------------------------------------------------ the mentor and the logbook */
  function mentor() {
    const s = st();
    const line = G().objective();
    G().openModal(MENTOR, `
      <p>"${esc(mentorLine(s))}"</p>
      <p class="item-meta">Your next goal: ${esc(line)}</p>
      <div class="dialog-actions"><button class="btn" id="p-log">Open my logbook</button><button class="btn btn-primary" id="p-ok">Thanks</button></div>`);
    $("p-ok").onclick = G().closeModal; $("p-log").onclick = logbook;
  }
  function mentorLine(s) {
    const J = FRG.Jobs.state(), f = flags(), a = FRG.Jobs.current();
    if (s.blockDue) return `You've done the work. Now you need your training block at the trades college in ${FRG.Maps.city.name}. The bus stops on Main Street.`;
    if (a && a.v.part && a.step === "repair" && !(s.inv || {})[a.v.part]) return `You'll need a part for that. Bayside Parts will put it on the account.`;
    if (a) return `Take your time with ${a.cust.name}'s job. Test before you replace anything. Guessing costs the customer money.`;
    if (J.done === 0) return "Your great-uncle would be glad to see the lights on in here. There's a work order on the desk. Let's start with something small.";
    if (J.done >= 1 && !f.bikeFrame) return "You'll wear out your boots walking everywhere. The salvage yard has an old bike frame, cheap.";
    if (s.level === 0) return `Every job you finish goes in your logbook. Three jobs and you can register as an apprentice.`;
    if (!f.classRebuild) return "You're an apprentice now. Come take that engine on the stand apart with me. Same as you do in class.";
    if (!f.dirtFound) return "Go pull the small tarp off in bay 2. I think you're ready for it.";
    if (!f.dirtReady) return "That old bike won't fix itself. Engine first, then the chain, tires and plug, then gas.";
    if (!f.backVisited) return "Take the dirt bike up the old logging road. Your great-uncle loved the lookout.";
    if (FRG.Shop.wasteCount() && !f.recycled) return "That junk in the waste corner has been there since your great-uncle's day. Wade at the salvage yard takes it, and pays for some of it.";
    const P = FRG.Shop.power();
    if (P.drained !== s.dayCount) return "Drain the water out of the compressor tank every morning. Two minutes. Saves a tank.";
    if (P.leak && P.bills >= 1) return "Hear that compressor kick on? Nobody's using air. There's a leak. Soapy water will find it.";
    return "A good technician tests first, fixes second, and writes it up so the next person understands.";
  }
  function logbook() {
    const s = st(), J = FRG.Jobs.state();
    const rows = FRG.Grades.list().filter((o) => o.n > 0 || o.core).map((o) => `
      <div class="skill"><div class="skill-name">${esc(o.name)} <span class="item-meta">(${o.id})</span></div>
      <div class="skill-bar">${o.pct == null ? `<span class="item-meta">${o.n ? `${o.n} of 3 tries` : "not started"}</span>` : `<i style="width:${o.pct}%"></i><b>${o.pct}%</b>`}</div></div>`).join("");
    const people = FRG.Cast.list().map((p) => `<div class="person"><div><b>${esc(p.name)}</b> <span class="item-meta">${esc(p.role)} &middot; ${esc(FRG.Cast.whereNow(p.id))}</span>${p.perk ? `<div class="item-meta">${esc(p.perk)}</div>` : ""}</div>${FRG.Cast.pips(p.hearts)}</div>`).join("");
    const recent = (s.log || []).slice(-5).reverse().map((l) => `<li><b>${esc(l.job)}</b> for ${esc(l.who)} &middot; day ${l.d}${l.note ? ` &middot; "${esc(l.note)}"` : ""}</li>`).join("");
    G().openModal("Logbook", `
      <p><b>${esc(s.levelTitle)}</b> &middot; jobs finished: ${J.done}${s.level < 5 ? ` &middot; next level after ${G().jobsToNext()} more` : ""}</p>
      <h3 class="set-h">Skills</h3>
      <div class="skills">${rows}</div>
      <p class="item-meta">A skill shows a percent after 3 tries. Recent work counts most.</p>
      ${recent ? `<h3 class="set-h">Recent jobs</h3><ul class="test-log">${recent}</ul>` : ""}
      ${people ? `<h3 class="set-h">People</h3><div class="people">${people}</div><p class="item-meta">Talk to people once a day, and do good work for them, to get to know them.</p>` : ""}
      <div class="dialog-actions"><button class="btn btn-primary" id="p-ok">Close</button></div>`);
    $("p-ok").onclick = G().closeModal;
  }

  /* ------------------------------------------------------------------ dispatch */
  function door(b) {
    switch (b.id) {
      case "home": return home();
      case "diner": return food("diner");
      case "cafe": return food("cafe");
      case "parts": return parts();
      case "salvage": return salvage();
      case "mentor": return msg(b.name, `<p>Nobody answers. ${MENTOR} spends the days at the garage.</p>`);
      case "college": return college();
      case "library": return FRG.Library.open();
      case "terminal": return bus("city");
      case "firehall": case "townhall": if (FRG.Storm && FRG.Storm.place(b.id)) return; break;
    }
    msg(b.name, `<p>${esc(b.desc || "Nobody answers the door.")}</p>`);
  }
  function spot(s) {
    const f = flags();
    if (s.use) return s.use();
    switch (s.id) {
      case "busStop": return bus("fundy");
      case "trailhead": return trailhead();
      case "engineStand": return engineStand();
      case "panel": if (FRG.Storm && FRG.Storm.place("panel")) return; return FRG.Shop.panel();
      case "compressor": return FRG.Shop.compressor();
      case "waste": return FRG.Shop.wasteCorner();
      case "orchard": return orchard();
      case "barnLook": if (FRG.Storm && FRG.Storm.place("barn")) return; if (FRG.Events && FRG.Events.place("barnLook")) return; return msg("Coldwell Dairy", "<p>Sixty cows, a milking parlour and a hayloft. The barn smells like hay and diesel.</p>");
      case "shoreBench": return msg("Shore trail", `<p>${G().state.timeMin / 60 % 24 < 12 ? "The tide is out. Red mud flats stretch for a kilometre." : "The tide is coming in fast. Twice a day, the bay fills and empties."} Gulls everywhere.</p>`);
      case "lookout": case "mine": case "cove": case "campfire": if (FRG.Backwoods && FRG.Backwoods.place(s.id)) return; return FRG.Trail.place(s.id);
      case "pool": return msg("Outdoor pool", st().season === "Summer" ? "<p>Open 1 to 8 every day. Lessons in the morning.</p>" : "<p>Closed for the season. The water is covered for the winter.</p>");
      case "ballField": return msg("Ball field", "<p>The town team plays here on summer nights. Somebody left a glove on the bench.</p>");
      case "desk": return FRG.Jobs.openBoard();
      case "bay": if (FRG.Onsite && FRG.Onsite.site(FRG.Jobs.current())) return msg("Bay 1", `<p>Empty. Your job is at ${esc(FRG.Onsite.where(FRG.Jobs.current()))}.</p>`);
        return FRG.Jobs.current() ? FRG.Jobs.work() : msg("Bay 1", "<p>Empty. Take a job from the work orders on the desk.</p>");
      case "bench": return bench();
      case "shelf": {
        const inv = st().inv || {};
        const items = Object.entries(inv).filter(([id, n]) => n > 0 && (D.PARTS[id] || id === "gasCan")).map(([id, n]) => `<li>${esc(id === "gasCan" ? "Spare gas can (2 L)" : D.PARTS[id].name)} &times; ${n}</li>`).join("");
        return msg("Parts shelf", items ? `<ul class="test-log">${items}</ul>` : "<p>Empty, apart from some very old fan belts.</p>");
      }
      case "tarps": return dirtBike();
      case "bike": return G().takeBikeOut();
    }
  }
  function orchard() {
    const s = st(), f = flags();
    if (!FRG.Cast.perk("coldwell")) return msg("Orchard", "<p>Old apple trees, heavy with fruit. They're Gail's. Better ask first.</p>");
    if (f.appleDay === s.dayCount) return msg("Orchard", "<p>You already had some apples today.</p>");
    f.appleDay = s.dayCount; s.energy = Math.min(100, s.energy + 8); G().addMinutes(10);
    msg("Orchard", "<p>You pick a couple of apples. Crunchy and sour. (+600 kJ)</p>");
  }
  // people in a room (FRG.Interiors) have a few lines each: a different one each time you talk
  const said = {};
  function npc(n) {
    if (n.id === "mentor") return mentor();
    if (n.cast) return FRG.Cast.talk(n.id);
    if (n.use) return n.use();
    const L = n.lines || ["Hi there."], i = (said[n.id] = ((said[n.id] == null ? st().dayCount || 0 : said[n.id] + 1)) % L.length);
    msg(n.name, `<p class="wo-quote big">"${esc(L[i])}"</p>`);
  }

  return { door, spot, npc, logbook, BUS, BUS_QS, info: msg };
})();
