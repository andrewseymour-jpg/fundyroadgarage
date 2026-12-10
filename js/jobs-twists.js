window.FRG = window.FRG || {};

/**
 * Extra variants for the featured job of the day (FRG.Featured, js/featured.js). They reuse a template's
 * tests, diagnosis and repair, and only come up as a featured job:
 *   only: "second"   second opinion: the last shop fixed the obvious part and it didn't help (v.said is the complaint)
 *   only: "old"      old-timer: an older machine (v.old is its year) with a classic fault
 * Each has its own customer question, tagged with an outcome so it counts in FRG.Grades.
 * The cause must be one the template's tests can find. Draft content for the teacher to review.
 */
(function () {
  const D = FRG.JobData;
  // copy a variant's repair, part, write-up and waste, then change what's given
  function like(tplId, baseId, extra) {
    const t = D.get(tplId); if (!t) return;
    const base = t.variants.find((v) => v.id === baseId);
    const v = Object.assign({}, base, extra);
    if (v.repair && v.repair.steps && !v.repair.type) v.repair.type = "order";
    if (v.question && v.question.answer === undefined) v.question.answer = 0;
    t.variants.push(v);
  }

  /* ------------------------------------------------------------ second opinion */
  like("mowerNoStart", "B", { id: "S", only: "second",
    said: "The last shop put in a new spark plug. I pull and pull, and it still won't start.",
    question: { outcome: "3.11", pic: "fuelJar", picOpts: { bad: true, what: "This machine" }, q: "The last shop changed the plug. Why didn't that fix it?",
      options: ["They didn't test first. The plug was fine; the old gas was the problem.", "New plugs take a week to work.", "The new plug was the wrong colour."],
      why: "Test before you fix. A test shows which part is bad, so the customer doesn't pay for a guess." } });

  like("deadBattery", "B", { id: "S", only: "second",
    said: "The last shop sold me a brand new battery. It still just clicks!",
    question: { outcome: "1.1", explore: "circuit", q: "The new battery is full. Why does the car still just click?",
      options: ["Crust on the terminal adds resistance, so not enough current gets through.", "New batteries need a week to charge.", "The starter only likes the old battery."],
      why: "Resistance cuts the current. Clean metal on metal lets the full current flow to the starter." } });

  like("lightOut", "B", { id: "S", only: "second",
    said: "The last shop put in two new headlight bulbs. Both lights are still out.",
    question: { outcome: "1.2", pic: "lightCircuit", q: "Two new bulbs, and still no light. Why?",
      options: ["Both lights share one fuse. When it blows, it opens the circuit to both.", "The bulbs were too bright.", "Headlights only work in the daytime."],
      why: "One break in a shared part of the circuit stops the current to everything after it." } });

  like("overheat", "B", { id: "S", only: "second",
    said: "The last shop topped up the coolant. It still goes into the red, and the heater blows cold.",
    question: { outcome: "5.2", pic: "cooling", q: "The coolant is full. Why does it still overheat?",
      options: ["The stuck thermostat blocks the way to the radiator, so the heat can't get out.", "There is too much coolant now.", "The coolant is the wrong colour."],
      why: "Coolant only helps if it moves. It has to carry the heat to the radiator, where the air takes it away." } });

  /* ------------------------------------------------------------ old-timers */
  like("mowerNoStart", "B", { id: "O", only: "old", old: 1979,
    said: "It's my grandfather's 1979 mower. It sat in the barn for years. Now it won't start.",
    question: { outcome: "3.11", pic: "fuelRead", picOpts: { stale: true }, q: "Why won't gas that sat for years burn well?",
      options: ["The parts of gas that light easily dry off over time. What's left is thick and gummy.", "Gas gets stronger with age.", "Old gas turns into oil."],
      why: "Gas goes stale. Use fresh gas, and drain the tank before a machine sits for a long time." } });

  like("generatorStops", "B", { id: "O", only: "old", old: 1977,
    said: "This old 1977 generator was my dad's. It starts, surges up and down, then dies.",
    question: { outcome: "3.11", pic: "carb", q: "What does the jet in the carburetor do?",
      options: ["It's a tiny hole that lets just the right amount of fuel mix with the air.", "It cools the engine.", "It makes the spark."],
      why: "The jet meters the fuel. Varnish from old gas makes the hole smaller, so the engine starves." } });

  like("chainsawSmoke", "A", { id: "O", only: "old", old: 1981,
    said: "It's an old 1981 saw. I filled it with gas from the truck. Now it squeals, gets hot and quits.",
    question: { outcome: "3.12", pic: "twoStroke", q: "Old two-stroke saws leave a cloud of blue smoke. Where does the smoke come from?",
      options: ["The oil mixed in the gas burns along with the fuel.", "The chain is cutting too fast.", "Water in the air filter."],
      why: "In a two-stroke the oil rides in with the fuel and burns with it. A four-stroke keeps its oil in a pan, away from the fire." } });

  like("tractorDrive", "B", { id: "O", only: "old", old: 1966,
    said: "The old 1966 tractor hit a stump with the mower. The engine runs, but the mower won't turn.",
    question: { outcome: "3.14", pic: "clutchPto", q: "The engine spins much faster than the mower shaft needs. What slows it down?",
      options: ["Gears: a small gear turns a bigger one. It turns slower, but with more force.", "The clutch slips a little all the time.", "The shear pin bends."],
      why: "Gears trade speed for torque. A small gear driving a big one turns slower but pushes harder." } });
})();
