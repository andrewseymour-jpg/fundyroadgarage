window.FRG = window.FRG || {};

/**
 * FRG.Flip: evening projects. Fix and flip.
 *
 *   Wade's salvage yard has a couple of broken machines for sale (new stock every 3 days). Buy one and it goes on
 *   your workbench in the garage. The garage's work comes first: you can only work on your own project after 5 pm.
 *   Fixing it is a short scene (FRG.Story.run): what's wrong, a question, then the repair in a safe order.
 *   Then post it on the swap board on Main Street (by the library). Someone buys it overnight.
 *   The price: what the machine is worth, times how much people want it this season (mowers in spring,
 *   snowblowers in fall), times how well you fixed it (first-try answers).
 *
 *   salvageRows(), bindSalvage(back)   Wade's office
 *   bench()                            the project on the workbench (a garage spot)
 *   board()                            the swap board (a Fundy Road spot)
 *   garageDecor(), project(), newDay()
 * Saved in state.flip: { taken: { id: 1 }, p: { kind, fault, paid, scores, stage: "bought" | "fixed" | "listed", price }, sold, earned }.
 * Grades: job "flip", outcomes per fault (3.10, 3.11, 3.12, 3.14, 4.5, 5.5, 5.6, 6.6).
 */
FRG.Flip = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const OPEN = 17;   // projects wait until the shop's day is done
  const hour = () => (st().timeMin % (24 * 60)) / 60;
  const evening = () => hour() >= OPEN || hour() < 3;

  // what each machine is worth fixed, what Wade wants for it broken, and how much people want it each season
  const KINDS = {
    mower: { name: "Lawn mower", worth: 140, buy: 25, pic: "mower", sprite: "flipMower", want: { Spring: 1.4, Summer: 1.2, Autumn: 0.7, Winter: 0.5 } },
    snowblower: { name: "Snowblower", worth: 260, buy: 45, pic: "snowblower", sprite: "snowblowerIn", want: { Spring: 0.6, Summer: 0.4, Autumn: 1.3, Winter: 1.5 } },
    outboard: { name: "Outboard motor", worth: 320, buy: 60, pic: "outboard", sprite: "outboardIn", want: { Spring: 1.3, Summer: 1.3, Autumn: 0.8, Winter: 0.5 } },
    chainsaw: { name: "Chainsaw", worth: 150, buy: 30, pic: "chainsaw", sprite: "flipSaw", want: { Spring: 0.9, Summer: 0.8, Autumn: 1.4, Winter: 1.1 } },
    bike: { name: "Kid's bike", worth: 70, buy: 10, pic: "bikeGears", sprite: "bikeIn", want: { Spring: 1.4, Summer: 1.2, Autumn: 0.8, Winter: 0.5 } }
  };
  // two faults for each machine: what you see, a question, the repair in a safe order, and the parts it costs
  const FAULTS = {
    mower: [
      { tag: "Sat all winter. Won't start.", cost: 8, steps: [
        { text: "<p>It sat in a shed all winter. You pull and pull. Nothing. The gas in the tank is dark and smells like varnish.</p>", pic: "fuelRead", opts: { stale: true } },
        { pic: "carb", q: "What's the most likely problem?", options: ["Old gas has gummed up the carburetor", "The blade is dull", "The wheels are loose"], outcome: "3.11",
          why: "Gas goes stale in a few months. It leaves a sticky varnish that blocks the tiny holes in the carburetor." },
        { pic: "carb", order: "Fix it safely", steps: ["Pull the spark plug wire off", "Drain the old gas into a gas can", "Clean the carburetor jet", "Fill with fresh gas and start it"], outcome: "3.11",
          tip: "Plug wire off before you work on it, so it can't start by surprise." }] },
      { tag: "Starts, smokes black, dies.", cost: 6, steps: [
        { text: "<p>It starts, coughs out black smoke, and dies. You pull the spark plug. The tip is black and wet.</p>", pic: "plugFouled" },
        { pic: "plugFouled", q: "What does a black, wet plug tip tell you?", options: ["Too much fuel and not enough air", "The engine is too clean", "The oil is too thin"], outcome: "3.11",
          why: "Black and wet means it's running rich: too much fuel for the air. A clogged air filter is a common cause." },
        { pic: "plugGood", order: "Fix it", steps: ["Let the engine cool", "Clean the air filter", "Put in a new spark plug, gapped right", "Start it and listen"], outcome: "3.11",
          tip: "A hot engine burns. Let it cool first." }] }
    ],
    snowblower: [
      { tag: "Runs, but the auger squeals and crawls.", cost: 18, steps: [
        { text: "<p>The engine runs fine. The auger turns slowly and squeals. There's a burnt rubber smell.</p>", pic: "snowblower" },
        { pic: "snowblower", q: "What most likely needs fixing?", options: ["A worn, stretched drive belt", "The gas cap", "The headlight"], outcome: "3.14",
          why: "A stretched belt slips on the pulley and squeals. It can't carry the engine's power to the auger." },
        { pic: "snowblower", order: "Fix it safely", steps: ["Turn off the engine and pull the plug wire", "Take off the belt cover", "Swap in the new belt", "Put the cover back on"], outcome: "3.14",
          tip: "Never reach near a belt or auger with the engine running." }] },
      { tag: "Hard to start when it's cold.", cost: 9, steps: [
        { text: "<p>On a cold morning it barely turns over. The oil in it says SAE 30. It's thick as syrup.</p>", pic: "snowblower" },
        { pic: "oilCold", opts: { quiz: true }, q: "Which oil is better for a snowblower in winter?", options: ["5W-30: it stays thin in the cold", "SAE 30: thick is always better", "No oil: it's cold anyway"], outcome: "5.5",
          why: "Thick oil gets even thicker in the cold, so the engine is hard to turn. A 5W oil flows when it's cold." },
        { pic: "oilCold", order: "Change the oil", steps: ["Run it a minute to warm the oil", "Drain the old oil into a pan", "Fill with winter oil to the line", "Take the old oil to recycling"], outcome: "6.6",
          tip: "Warm oil drains faster. Old oil goes to recycling, never down a drain." }] }
    ],
    outboard: [
      { tag: "Overheats. No water from the tell-tale.", cost: 25, steps: [
        { text: "<p>You run it in a test tank. It gets hot fast. No water comes out of the little tell-tale hole.</p>", pic: "outboard" },
        { pic: "outboard", q: "What part do you replace?", options: ["The water pump impeller", "The propeller", "The fuel tank"], outcome: "3.11",
          why: "The rubber impeller pumps cooling water through the engine. When it cracks, no water flows and the engine overheats." },
        { pic: "impellerRead", opts: { broken: true }, order: "Fix it", steps: ["Take the lower unit off", "Slide out the old impeller", "Grease and fit the new impeller", "Test it in a tank of water"], outcome: "3.11" }] },
      { tag: "Smokes a lot. The plug is oily.", cost: 10, steps: [
        { text: "<p>Blue smoke everywhere, and an oily plug. The owner mixed the gas 25 to 1. The sticker says 50 to 1.</p>", pic: "twoStroke" },
        { pic: "twoStroke", q: "What does a 25:1 mix mean for this motor?", options: ["Twice as much oil as it needs", "No oil at all", "Half the oil it needs"], outcome: "3.12",
          why: "50:1 is 50 parts gas to 1 part oil. 25:1 has twice the oil, so it smokes and fouls the plug." },
        { pic: "twoStroke", order: "Fix it", steps: ["Drain the old fuel mix", "Mix fresh fuel at 50 to 1", "Put in a new spark plug", "Run it and check the smoke"], outcome: "3.12" }] }
    ],
    chainsaw: [
      { tag: "Makes dust, not chips. Smokes at the bar.", cost: 12, steps: [
        { text: "<p>It cuts slowly, makes fine dust instead of chips, and smokes where the chain runs on the bar.</p>", pic: "chainsaw" },
        { pic: "chainsaw", q: "What's wrong?", options: ["The chain is dull and the bar is dry", "The engine is too big", "The fuel is too fresh"], outcome: "5.6",
          why: "A sharp chain throws chips. Dust and smoke mean a dull chain rubbing on a dry bar. Bar oil cuts the friction." },
        { pic: "chainsaw", order: "Fix it safely", steps: ["Put on gloves and set the chain brake", "File each cutter the same way", "Fill the bar oil tank", "Check the chain tension"], outcome: "5.6",
          tip: "Gloves on. Chain brake on. The cutters are sharp even when it's off." }] },
      { tag: "The pull cord snapped.", cost: 7, steps: [
        { text: "<p>The pull cord is snapped off. Inside the cover, a coiled spring is supposed to pull the cord back in.</p>", pic: "recoil" },
        { pic: "recoil", q: "The part with the spring that pulls the cord back in is called...", options: ["The recoil starter", "The muffler", "The carburetor"], outcome: "3.10",
          why: "The recoil starter: you pull the rope to spin the engine, and its spring winds the rope back in." },
        { pic: "recoil", order: "Fix it", steps: ["Take off the starter cover", "Wind the spring a few turns", "Thread the new rope and knot it", "Put the cover back and test"], outcome: "3.10" }] }
    ],
    bike: [
      { tag: "The chain skips.", cost: 10, steps: [
        { text: "<p>When you pedal hard, the chain jumps on the back gears with a clunk.</p>", pic: "bikeGears" },
        { pic: "bikeGears", q: "What's most likely worn?", options: ["The chain is stretched", "The seat is too low", "The bell is broken"], outcome: "3.14",
          why: "A chain stretches as it wears. It no longer fits the teeth, so it skips under load." },
        { pic: "bikeGears", order: "Fix it", steps: ["Flip the bike over", "Take off the old chain with a chain tool", "Fit a new chain, the same length", "Oil the chain and test the gears"], outcome: "3.14" }] },
      { tag: "The brakes barely stop it.", cost: 8, steps: [
        { text: "<p>You squeeze the brakes and the bike just keeps rolling. The pads are worn smooth.</p>", pic: "brakeHeat" },
        { pic: "brakeHeat", q: "When you brake, where does the bike's moving energy go?", options: ["It turns into heat in the pads", "Back into your legs", "It just disappears"], outcome: "4.5",
          why: "Brakes work by friction. They turn moving energy into heat. Worn pads can't grip, so you can't stop." },
        { pic: "brakeHeat", order: "Fix it", steps: ["Loosen the brake pad bolt", "Fit new pads, lined up with the rim", "Tighten the cable", "Squeeze the lever and test"], outcome: "4.5" }] }
    ]
  };

  const F = () => { const s = st(); if (!s.flip || typeof s.flip !== "object") s.flip = {}; const f = s.flip; if (!f.taken) f.taken = {}; return f; };
  const project = () => F().p || null;
  const season = () => st().season || "Spring";
  const price = (p) => { const K = KINDS[p.kind], sc = p.scores && p.scores.length ? p.scores.reduce((a, b) => a + b, 0) / p.scores.length : 1; return Math.max(5, Math.round((K.worth * K.want[season()] * (0.65 + 0.35 * sc) * (FRG.Upgrades ? FRG.Upgrades.flipBonus() : 1)) / 5) * 5); };
  const wantWord = (k) => { const w = KINDS[k].want[season()]; return w >= 1.3 ? "selling fast" : w >= 1 ? "selling well" : w >= 0.7 ? "slow to sell" : "hard to sell"; };

  // Wade's stock: two machines, new every 3 days (the same for everyone on the same day)
  function stock() {
    const win = Math.floor((st().dayCount - 1) / 3), keys = Object.keys(KINDS), out = [];
    for (let i = 0; i < 2; i++) {
      const r = (win * 7919 + i * 104729 + 13) % 997, kind = keys[(r + i * 2) % keys.length], fault = (r >> 3) % 2;
      if (out.some((o) => o.kind === kind)) continue;
      const K = KINDS[kind];
      out.push({ id: win + ":" + i, kind, fault, cost: K.buy + ((r % 3) - 1) * 5 });
    }
    return out.filter((o) => !F().taken[o.id]);
  }
  function salvageRows() {
    const p = project(), s = st();
    let h = `<h3 class="set-h">Fixer-uppers</h3><p class="item-meta">Wade: "Folks dump broken stuff here. Fix it up after work and sell it. Some of my best customers started that way."</p>`;
    if (p) return h + `<p class="item-meta">Your bench already has a ${esc(KINDS[p.kind].name.toLowerCase())} on it. Finish that one first.</p>`;
    const list = stock();
    if (!list.length) return h + `<p class="item-meta">Nothing left this week. New stock comes in every few days.</p>`;
    return h + list.map((o) => { const K = KINDS[o.kind], fl = FAULTS[o.kind][o.fault];
      return `<div class="shop-row"><div><b>${esc(K.name)}</b><div class="item-meta">${esc(fl.tag)} Fixed, it's worth about $${K.worth}. Right now: ${wantWord(o.kind)}.</div></div><button class="btn btn-sm" data-flip="${esc(o.id)}" ${s.cash < o.cost ? "disabled" : ""}>$${o.cost}</button></div>`; }).join("");
  }
  function bindSalvage(back) {
    document.querySelectorAll("[data-flip]").forEach((b) => (b.onclick = () => {
      const o = stock().find((x) => x.id === b.dataset.flip), s = st();
      if (!o || s.cash < o.cost || project()) return;
      s.cash -= o.cost; F().taken[o.id] = 1;
      F().p = { kind: o.kind, fault: o.fault, paid: o.cost, scores: [], stage: "bought" };
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast(`${KINDS[o.kind].name}: Wade drops it at your garage. It's on your workbench. Work on it after 5 pm.`, "good");
      G().objectiveChanged(); G().save(true);
      if (back) back();
    }));
  }

  // the project on your workbench
  function bench() {
    const p = project(); if (!p) return;
    const K = KINDS[p.kind], fl = FAULTS[p.kind][p.fault];
    if (p.stage === "fixed") return FRG.Places.info(K.name, `<p>It runs like new. Post it on the <b>swap board</b> on Main Street, by the library.</p>`);
    if (p.stage === "listed") return FRG.Places.info(K.name, `<p>It's on the swap board. Someone will come for it tonight.</p>`);
    if (!evening()) return FRG.Places.info(K.name, `<p>${esc(fl.tag)}</p><p>The garage's work comes first. Your own projects wait until after 5 pm.</p>`);
    const s = st();
    if (s.cash < fl.cost) return FRG.Places.info(K.name, `<p>The parts for this fix cost $${fl.cost}. You have $${Math.floor(s.cash)}.</p>`);
    G().openModal(K.name, `<p>${esc(fl.tag)}</p><p class="item-meta">Parts for the fix: $${fl.cost}. It takes about half an hour.</p>
      <div class="dialog-actions"><button class="btn" id="f-no">Not now</button><button class="btn btn-primary" id="f-go">Fix it</button></div>`);
    $("f-no").onclick = G().closeModal;
    $("f-go").onclick = () => {
      if (!(st().story && st().story.prog && st().story.prog["flip"])) { s.cash -= fl.cost; p.parts = fl.cost; p.scores = []; }
      FRG.Story.run(K.name, "flip", fl.steps, () => {
        p.stage = "fixed";
        if (FRG.Audio) FRG.Audio.sfx("good");
        if (FRG.Book) FRG.Book.flipFixed(p.kind, p.fault);
        G().openModal(K.name, `<p class="wo-quote big">It runs!</p><p>Now post it on the swap board on Main Street, by the library. Right now ${esc(K.name.toLowerCase())}s are ${wantWord(p.kind)}.</p>
          <div class="dialog-actions"><button class="btn btn-primary" id="f-ok">OK</button></div>`);
        $("f-ok").onclick = G().closeModal;
      }, { job: "flip", pic: K.pic, minutes: 10, score: (v) => p.scores.push(v) });
    };
  }

  // the swap board: post what you fixed; it sells overnight
  function board() {
    const p = project(), f = F();
    const past = f.sold ? `<p class="item-meta">You've sold ${f.sold} fixer-upper${f.sold > 1 ? "s" : ""} for $${Math.round(f.earned || 0)} in all.</p>` : "";
    const demand = Object.keys(KINDS).map((k) => `<li>${esc(KINDS[k].name)}: ${wantWord(k)}</li>`).join("");
    if (!p || p.stage === "bought") return FRG.Places.info("Fundy Road swap board", `<p>Cards pinned up: a crib for sale, a lost cat, firewood by the cord.</p>
      <p>This ${esc(season().toLowerCase())}:</p><ul>${demand}</ul>${p ? `<p class="item-meta">Fix the ${esc(KINDS[p.kind].name.toLowerCase())} on your bench first (after 5 pm).</p>` : `<p class="item-meta">Wade at the salvage yard sells broken machines cheap. Fix one up and sell it here.</p>`}${past}`);
    if (p.stage === "listed") return FRG.Places.info("Fundy Road swap board", `<p>Your card is up: ${esc(KINDS[p.kind].name)}, $${p.price}. Someone will buy it overnight.</p>${past}`);
    const K = KINDS[p.kind], pr = price(p), cost = p.paid + (p.parts || 0);
    G().openModal("Fundy Road swap board", `<p>Post a card for your ${esc(K.name.toLowerCase())}.</p>
      <p>This ${esc(season().toLowerCase())}, ${esc(K.name.toLowerCase())}s are <b>${wantWord(p.kind)}</b>. You can ask <b>$${pr}</b>.</p>
      <p class="item-meta">You spent $${cost} on it, so you'd make $${pr - cost}. A careful repair (right the first time) sells for more.</p>${past}
      <div class="dialog-actions"><button class="btn" id="f-no">Not yet</button><button class="btn btn-primary" id="f-post">Post it for $${pr}</button></div>`);
    $("f-no").onclick = G().closeModal;
    $("f-post").onclick = () => { p.stage = "listed"; p.price = pr; G().closeModal(); G().toast("Card posted. Someone will come for it tonight.", "good"); G().save(true); };
  }
  // overnight: a listed machine sells
  function newDay() {
    const p = project(), f = F();
    if (!p || p.stage !== "listed") return;
    st().cash += p.price; f.sold = (f.sold || 0) + 1; f.earned = (f.earned || 0) + p.price - p.paid - (p.parts || 0);
    const name = KINDS[p.kind].name.toLowerCase(), pr = p.price;
    delete f.p;
    setTimeout(() => G().toast(`Someone bought your ${name} for $${pr}. The cash is in your pocket.`, "good"), 1600);
  }

  // what's on the bench in the garage, and the spot to use it
  const AT = { x: 2.3, y: 1.15 };
  function garageDecor() {
    const p = project(); if (!p || p.stage === "listed") return [];
    const K = KINDS[p.kind], wide = p.kind === "bike";
    return [{ sprite: K.sprite, x: wide ? 2.2 : AT.x, y: AT.y, w: wide ? 2 : 1, d: 1, block: false }];
  }
  const spot = { id: "flip", x: 3.1, y: 2.3, r: 0.9, when: () => !!project() && project().stage !== "listed",
    label: () => (project() ? KINDS[project().kind].name : ""), verb: () => { const p = project(); return !p ? "" : p.stage === "fixed" ? "look" : evening() ? "fix it" : "fix it after 5 pm"; }, use: bench };
  const boardSpot = { id: "swap", x: 10.5, y: 13.4, r: 1.2, label: "Swap board", verb: () => (project() && project().stage === "fixed" ? "sell what you fixed" : "read"), use: board };

  // small machines for the bench (the big ones in map-garage's BAY are for the lift)
  const I = FRG.Iso, A = FRG.Art;
  Object.assign(A.MAKERS, {
    flipMower: () => I.sprite(1, 1, 40, (c, P) => {
      I.box(c, P, 0.15, 0.2, 3, 0.7, 0.62, 8, "#c8553d"); I.box(c, P, 0.3, 0.3, 11, 0.4, 0.4, 12, "#3d4852"); I.box(c, P, 0.35, 0.35, 23, 0.3, 0.3, 3, "#c8553d");
      for (const [x, y] of [[0.2, 0.82], [0.8, 0.82]]) I.disc(c, P, x, y, 3, 3.2, "#22262b");
      c.strokeStyle = "#22262b"; c.lineWidth = 2; const a = P(0.15, 0.3, 10), b = P(-0.15, 0.3, 30), d = P(-0.15, 0.7, 30), e = P(0.15, 0.7, 10); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke();
    }),
    flipSaw: () => I.sprite(1, 1, 24, (c, P) => { I.box(c, P, 0.2, 0.35, 0, 0.35, 0.3, 10, "#e0742b"); I.box(c, P, 0.25, 0.4, 10, 0.25, 0.2, 3, "#3d4852"); I.box(c, P, 0.55, 0.45, 3, 0.4, 0.1, 3, "#8a929c"); })
  });

  // hook the spots into their maps
  if (FRG.Maps.garage) FRG.Maps.garage.spots.push(spot);
  if (FRG.Maps.fundy) FRG.Maps.fundy.spots.push(boardSpot);

  return { KINDS, FAULTS, salvageRows, bindSalvage, bench, board, newDay, garageDecor, project, evening };
})();
