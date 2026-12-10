window.FRG = window.FRG || {};

/**
 * FRG.Errands: a reason to knock on the neighbours' doors. Each neighbour in Fundy Road has one small problem
 * (a snowblower, an outboard, a dead car battery...). Talk to them inside their house and they ask for a hand:
 * a short scene (FRG.Story.run) with a graded question or a safe-order step, and a small reward.
 *
 *   LIST                     key -> { house, who, title, pic, pay, energy?, ask, steps, thanks }
 *   pending(key), done(key)  is it still waiting / finished (state.flags.errands[key] = 1 when done)
 *   waiting()                how many are still waiting (the diner's gossip mentions one)
 * The outdoor door of a house with a waiting errand says so ("go in: someone needs a hand").
 * Names, lines and content are drafts for the teacher to review.
 */
FRG.Errands = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ------------------------------------------------------------------ two drawings (parts named, answers not) */
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT } = B.kit;
  const txt = (c, t, x, y, col) => { c.save(); c.font = "600 12px Archivo, Arial"; c.fillStyle = col || INK; c.textAlign = "center"; c.fillText(t, x, y); c.restore(); };
  B.add("snowblower", (c, o) => {
    title(c, "A snowblower, from the side");
    // the auger housing at the front, with the auger (a spiral) on its shaft
    c.save(); c.beginPath(); c.moveTo(130, 110); c.lineTo(40, 110); c.quadraticCurveTo(28, 150, 40, 190); c.lineTo(130, 190); c.stroke(); c.restore();
    line(c, [[60, 92], [60, 110]], INK, 2); line(c, [[52, 78], [80, 92]], INK, 2);          // the chute
    c.save(); c.strokeStyle = SOFT; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 80; k++) { const t = k / 80, x = 48 + t * 78; c.lineTo(x, 150 + Math.sin(t * Math.PI * 6) * 32); } c.stroke(); c.restore();
    line(c, [[44, 150], [150, 150]], INK, 4);                            // the auger shaft
    for (const x of [70, 110]) circ(c, x, 150, 4, HOT);                   // shear bolts
    rect(c, 150, 136, 30, 28);                                            // the gearbox
    rect(c, 170, 62, 80, 46); circ(c, 230, 120, 9); circ(c, 190, 150, 11);   // engine, its pulley, the auger pulley
    line(c, [[230, 108], [230, 111]], INK, 2);
    line(c, [[224, 127], [184, 158]], INK, 2); line(c, [[238, 125], [199, 144]], INK, 2);     // the belt
    circ(c, 230, 186, 18);                                                // wheel
    line(c, [[250, 100], [320, 54]], INK, 3); line(c, [[316, 50], [334, 62]], INK, 3);       // handle
    txt(c, "engine", 210, 88, SOFT);
    tag(c, "Belt: drives the auger", 270, 128, 236, 128, INK, 80);
    tag(c, "Auger", 16, 206, 70, 178);
    tag(c, "Gearbox", 132, 206, 165, 164);
    tag(c, o && o.quiz ? "Shear bolts" : "Shear bolts: break on purpose to save the gearbox", 96, 44, 110, 146, HOT, 150);
  });
  B.add("heatPump", (c) => {
    title(c, "A heat pump in a house");
    line(c, [[30, 110], [120, 50], [210, 110]]); rect(c, 40, 110, 160, 90);   // the house
    rect(c, 70, 125, 70, 22);                                                 // indoor unit on the wall
    rect(c, 250, 150, 70, 50); circ(c, 285, 175, 18);                         // outdoor unit with its fan
    line(c, [[140, 132], [230, 132], [230, 160], [250, 160]], HOT, 2);         // the two pipes
    line(c, [[140, 141], [222, 141], [222, 190], [250, 190]], SOFT, 2);
    line(c, [[320, 160], [340, 160], [340, 90]], INK, 1.5);                    // the power line in
    tag(c, "Indoor unit", 58, 165, 100, 147);
    tag(c, "Outdoor unit: a fan and a compressor", 220, 60, 285, 150, INK, 110);
    tag(c, "Pipes with refrigerant", 240, 212, 236, 176, HOT);
    tag(c, "Electricity in", 300, 40, 340, 90);
  });

  /* ------------------------------------------------------------------ the errands */
  const LIST = {
    doucet: { house: "houseA1", who: "n_Mrs. Doucet", title: "Mrs. Doucet's snowblower", pic: "snowblower", pay: 20, energy: 8,
      ask: "My snowblower ate a newspaper. The engine still runs, but the auger won't turn. Could you look?",
      steps: [
        { text: "<p>Out in her shed. The engine starts and runs fine. The auger in front doesn't spin at all.</p>" },
        { pic: "snowblower", q: "The engine runs, but the auger stopped after it hit something. What most likely broke?", options: ["A shear pin: a soft bolt that snaps to save the gearbox", "The spark plug", "The gas tank"], answer: 0, outcome: "3.14",
          why: "Shear pins are made to break first. A cheap pin snaps so the gearbox and the auger don't." },
        { order: "Fix it safely", steps: ["Turn the engine off", "Pull the spark plug wire off", "Clear the jam with a stick, not your hand", "Line up the holes and put in a new shear pin"], outcome: "3.11",
          tip: "Engine off and plug wire off before your hands go near the auger." }
      ],
      thanks: "There she goes! Here's $20, and a bag of oatmeal cookies for the road." },
    jeanluc: { house: "houseA3", who: "n_Jean-Luc", title: "Jean-Luc's outboard", pic: "outboard", pay: 25,
      ask: "Ran my outboard in the bay all morning. Can you help me look after her before she sits for the winter?",
      steps: [
        { text: "<p>The outboard is on a stand in his yard, with a garden hose and a pair of flush muffs.</p>" },
        { pic: "outboard", q: "Why flush an outboard with fresh water after it's been in the sea?", options: ["Salt water corrodes (eats) the metal inside", "Fresh water makes it go faster", "To fill the gas tank"], answer: 0, outcome: "3.11",
          why: "Salt left inside dries into crystals and eats aluminum. Fresh water rinses it out." },
        { q: "While it runs on the hose, no water comes out of the little tell-tale hole. What does that mean?", options: ["The water pump isn't moving cooling water", "Everything is fine", "The gas tank is empty"], answer: 0, outcome: "3.11", pic: "cooling",
          why: "The tell-tale shows water is flowing through the engine. No water: check the impeller before it overheats." }
      ],
      thanks: "Good eye. That impeller was cracked. Here's $25. Salt water eats everything, eh?" },
    abby: { house: "houseA5", who: "n_Abby", title: "Abby's dirt bike plan", pic: "twoStroke", pay: 10,
      ask: "I found two used dirt bikes for sale. One's a two-stroke, one's a four-stroke. Can you help me pick?",
      steps: [
        { text: "<p>Abby shows you two ads on her phone. She's saved up most of the money.</p>" },
        { pic: "twoStroke", q: "On a two-stroke engine, how does the oil get to the moving parts?", options: ["It's mixed into the gas", "Through an oil filter, like a car", "It doesn't need oil"], answer: 0, outcome: "3.12",
          why: "A two-stroke burns its oil with the fuel. Forget the mix and the engine seizes." },
        { q: "One ad says the chain is very tight, with no slack at all. Is that good?", options: ["No: a chain needs a little slack, or it wears fast", "Yes: tighter is always better", "It doesn't matter"], answer: 0, outcome: "3.14", pic: "chainDrive",
          why: "The swingarm moves as the bike bounces. A chain with no slack gets yanked tight and wears out the sprockets." }
      ],
      thanks: "Okay, the four-stroke, and I'll check the chain. Here's $10 from my babysitting jar!" },
    nkemelu: { house: "houseS2", who: "n_Mr. Nkemelu", title: "Mr. Nkemelu's heat pump", pic: "heatPump", pay: 20,
      ask: "My nephew says a heat pump can't work in winter. I say he's wrong. Settle it for us?",
      steps: [
        { text: "<p>The outdoor unit hums beside the house. Inside, warm air blows from the unit on the wall.</p>" },
        { pic: "heatPump", q: "It's 0 degrees outside. Where does a heat pump get the heat it brings inside?", options: ["From the outside air: even cold air has some heat", "It burns oil", "From the electric wires only"], answer: 0, outcome: "5.2",
          why: "The refrigerant is colder than the outside air, so it soaks up heat, then the pump squeezes it and lets it out inside." },
        { pic: "heatPump", q: "It uses 1 kWh of electricity to bring in about 3 kWh of heat. Why does that cut the power bill?", options: ["It moves heat instead of making it", "It turns the lights off", "It only runs at night"], answer: 0, outcome: "6.4",
          why: "A baseboard heater turns 1 kWh into 1 kWh of heat. Moving heat is cheaper than making it." }
      ],
      thanks: "Ha! Told him. Here's $20 for settling it." },
    leblanc: { house: "houseA2", who: "n_Mr. LeBlanc", title: "Mr. LeBlanc's car won't start", pic: "battery", pay: 20,
      ask: "My car won't start. The dome light is dim and it just clicks. My son left his truck here with jumper cables.",
      steps: [
        { pic: "battery", q: "The dome light is dim and the starter only clicks. What's most likely?", options: ["A weak battery", "No windshield washer fluid", "A flat tire"], answer: 0, outcome: "1.1",
          why: "The starter needs a big current. A weak battery can light a bulb a little, but it can't spin the starter." },
        { order: "Connect the jumper cables in a safe order", steps: ["Red clamp on the dead battery +", "Other red clamp on the good battery +", "Black clamp on the good battery -", "Last black clamp on bare metal on the dead car, away from the battery"], outcome: "1.2",
          tip: "Red to red first. The last clamp can spark, so keep it away from the battery." }
      ],
      thanks: "She started! Thank you. Here's $20. I'll get the battery tested at your garage." },
    arsenault: { house: "houseA4", who: "n_Mrs. Arsenault", title: "Mrs. Arsenault's old oil", pic: "recycle", pay: 15,
      ask: "I changed the oil in my lawn tractor. Now I have a jug of old oil and a filter. What do I do with them?",
      steps: [
        { pic: "recycle", opts: { quiz: true }, q: "Where should used oil and oil filters go?", options: ["Back to a store or depot that recycles them", "Down the storm drain", "On the gravel driveway"], answer: 0, outcome: "6.6",
          why: "Used oil gets cleaned and used again. Parts stores and depots in Nova Scotia take it for free." },
        { pic: "recycle", q: "Why does it matter where one jug of oil goes?", options: ["A little oil can spoil a lot of water", "Oil is good for the soil", "It doesn't matter"], answer: 0, outcome: "6.6",
          why: "One litre of oil can make a million litres of water unfit to drink." }
      ],
      thanks: "Bayside Parts takes it? Easy. Here's $15 for the advice." }
  };

  const state = () => { const s = st(); s.flags = s.flags || {}; return s.flags.errands || (s.flags.errands = {}); };
  const done = (k) => !!state()[k];
  const pending = (k) => !done(k);
  const waiting = () => Object.keys(LIST).filter(pending).length;
  const npcOf = (E) => (FRG.Maps["in_" + E.house].npcs || []).find((n) => n.id === E.who);

  function start(k) {
    const E = LIST[k];
    FRG.Story.run(E.title, "errand_" + k, E.steps, () => {
      state()[k] = 1;
      const s = st(); s.cash += E.pay; if (E.energy) s.energy = Math.min(100, s.energy + E.energy);
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().openModal(npcOf(E).name, `<p class="wo-quote big">"${esc(E.thanks)}"</p><p class="item-meta">+$${E.pay}${E.energy ? ", and a little energy" : ""}.</p>
        <div class="dialog-actions"><button class="btn btn-primary" id="e-ok">You're welcome</button></div>`);
      $("e-ok").onclick = G().closeModal;
    }, { job: "errand", pic: E.pic });
  }
  // talking to a neighbour: the request if it's still waiting, otherwise their everyday lines
  function talk(k, n) {
    const E = LIST[k];
    if (done(k)) { const L = n.lines || ["Hi there."]; n._i = ((n._i == null ? st().dayCount : n._i + 1)) % L.length; FRG.Places.info(n.name, `<p class="wo-quote big">"${esc(L[n._i])}"</p>`); return; }
    G().openModal(n.name, `<p class="wo-quote big">"${esc(E.ask)}"</p>
      <div class="dialog-actions"><button class="btn" id="e-no">Not now</button><button class="btn btn-primary" id="e-yes">Help out</button></div>`);
    $("e-no").onclick = G().closeModal;
    $("e-yes").onclick = () => start(k);
  }

  // hook the neighbours and their front doors up
  for (const [k, E] of Object.entries(LIST)) {
    const n = npcOf(E);
    if (!n) { console.warn("errand: no neighbour", k); continue; }
    n.use = () => talk(k, n);
    const b = FRG.Maps.fundy.buildings.find((x) => x.id === E.house);
    if (b) b.verb = () => (pending(k) ? "go in: someone needs a hand" : "go in");
  }

  return { LIST, done, pending, waiting, start };
})();
