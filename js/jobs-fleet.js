window.FRG = window.FRG || {};

/**
 * Fleet and electric car jobs (Phase 6, Apprentice Level 3): the town's plow, the school bus and the fire truck
 * (they count toward the council's fleet vote, see FRG.Story.FLEET), and an electric car's winter range.
 * Shorthand as in jobs-data.js (FRG.JobData.add). Draft content for the teacher to review.
 */
(function () {
  const add = FRG.JobData.add;

  /* ------------------------------------------------------------ the plow: blade won't lift */
  add({
    id: "plowLift", title: "Town plow: the blade won't lift", machine: "plow", thing: "plow truck", pay: 120, level: 3,
    customers: ["tobin"], picture: "plowLift",
    complaint: { hose: "The blade goes down fine, but it barely comes back up. There's a pink puddle under the truck.", fuse: "Nothing. The blade won't move at all, up or down. I can't hear the pump." },
    tags: { think: "5.4", test: "1.28", diag: "5.4", repair: "5.4", writeup: "3.10" },
    think: {
      tip: "An electric motor runs a pump. The pump pushes oil to a cylinder that lifts the blade. Where could that chain break?",
      options: [["hose", "Hydraulic hose or oil", true], ["fuse", "The pump motor's fuse", true], ["cylinder", "The lift cylinder", "maybe"], ["battery", "Battery", "maybe"], ["tires", "Tires", false], ["spark", "Spark plugs", false]]
    },
    tests: [
      { id: "level", label: "Check the hydraulic oil in the pump's tank", min: 5, cheap: true, finds: ["hose"],
        says: { hose: "Way down. And the hose to the cylinder is wet with pink oil.", _: "Full and clean." },
        read: { pic: "dipRead", opts: { hose: { level: 0.15, what: "Hydraulic oil" }, _: { level: 0.85, what: "Hydraulic oil" } }, q: "Look at the level. What do you see?",
          options: ["It's full", "It's low"], answer: { hose: 1, _: 0 } } },
      { id: "fuse", label: "Pull the plow pump's fuse and look", min: 5, cheap: true, finds: ["fuse"],
        says: { fuse: "The strip inside is melted.", _: "The strip is whole." },
        read: { pic: "fuseRead", opts: { fuse: { blown: true }, _: { blown: false } }, q: "Compare it with the good fuse.", options: ["It's good", "It's blown"], answer: { fuse: 1, _: 0 } } },
      { id: "listen", label: "Listen at the pump while someone works the control", min: 3, cheap: true,
        says: { fuse: "Silence. The motor doesn't run.", _: "The motor whines." }, finds: [] },
      { id: "battery", label: "Test the battery", min: 5, says: "12.6 volts. Full." }
    ],
    testTip: "Start with what's quick: the oil level, the fuse, and a listen at the pump.",
    diagnose: [["hose", "A hose is leaking, so the oil is low"], ["fuse", "The pump's fuse blew"], ["cylinder", "The lift cylinder is broken"], ["battery", "The battery is dead"]],
    variants: [
      { id: "A", cause: "hose", part: "hydraulicHose", waste: { oil: 1 },
        repair: { title: "Replace the leaking hose", tip: "Blade down on the floor first. Never work on a hose with a raised blade: it holds pressure and the blade can drop.",
          steps: ["Lower the blade to the floor", "Shut off the truck", "Catch the oil in a pan", "Take off the leaking hose", "Fit the new hose and tighten it", "Fill the tank with hydraulic oil", "Raise and lower the blade a few times", "Check the level and look for leaks"] },
        writeup: { part: "hydraulic hose", cond: "leaking", action: "replaced it" },
        question: { outcome: "5.4", pic: "plowLift", q: "A little electric pump lifts a heavy steel blade. How?", options: ["Oil can't be squeezed, so a small push on a big piston makes a big force.", "The blade is mostly hollow, so it's lighter than it looks.", "A big spring does most of the lifting. The little pump only helps it at the very top."],
          why: "That's hydraulics. Pressure on a bigger piston makes a bigger force." } },
      { id: "B", cause: "fuse", part: "fuse",
        repair: { title: "Find out why it blew, then replace the fuse", tip: "Same amp number. Look for a rubbed-through wire first, or the new fuse blows too.",
          steps: ["Turn the truck off", "Check the pump's wires for a rubbed spot", "Tape and tie the wire away from the frame", "Put in a new fuse with the same amp number", "Turn it on and try the blade"] },
        writeup: { part: "fuse", cond: "blown", action: "replaced it" },
        question: { outcome: "1.1", pic: "lightCircuit", q: "Why put in the same amp fuse, not a bigger one?", options: ["The fuse protects the wire. A bigger one lets too much current heat it.", "A bigger fuse doesn't fit in the slot.", "The same fuse lasts longer, and a bigger one costs more at the parts store and blows more often."],
          why: "A fuse is matched to its wire. It melts before the wire gets hot enough to burn." } }
    ],
    words: { part: ["hydraulic hose", "fuse"], cond: ["leaking", "blown"] }
  });

  /* ------------------------------------------------------------ the school bus: no heat */
  add({
    id: "busHeat", site: "schoolLot", title: "School bus: no heat in the back", machine: "bus", thing: "school bus", pay: 110, level: 3,
    customers: ["melanson"], picture: "cooling",
    complaint: { thermostat: "The kids in the back can see their breath. The temperature gauge never gets past the bottom.", coolant: "No heat at all, and the gauge goes high on the hill. Something smells sweet." },
    tags: { think: "5.2", test: "5.2", diag: "5.2", repair: "5.2", writeup: "3.10" },
    think: {
      tip: "The heaters use the engine's hot coolant. If the coolant isn't hot, or isn't getting there, there's no heat.",
      options: [["thermostat", "Thermostat", true], ["coolant", "Coolant", true], ["fan", "Heater fan", "maybe"], ["pump", "Water pump", "maybe"], ["battery", "Battery", false], ["brakes", "Brakes", false]]
    },
    tests: [
      { id: "tank", label: "Check the coolant tank (engine cold)", min: 5, cheap: true, finds: ["coolant"],
        says: { coolant: "Below the MIN line.", _: "Between MIN and MAX." },
        read: { pic: "coolantRead", opts: { coolant: { level: 0.12 }, _: { level: 0.6 } }, q: "Compare it with the marks.", options: ["Between MIN and MAX", "Below MIN", "Above MAX"], answer: { coolant: 1, _: 0 } } },
      { id: "hoses", label: "Drive it 15 minutes, then feel the radiator hoses", min: 20, finds: ["thermostat"],
        says: { thermostat: "Both lukewarm, 55 C and 50 C. The engine never warms up.", _: "Top 95 C, bottom 80 C." },
        read: { pic: "hoseTemp", opts: { thermostat: { top: 55, bottom: 50 }, _: { top: 95, bottom: 80 } }, q: "Is the engine getting up to its normal heat?",
          options: ["Yes, it's hot", "No, it stays lukewarm"], answer: { thermostat: 1, _: 0 } } },
      { id: "fan", label: "Turn on the heater fans", min: 2, cheap: true, says: "All the fans blow. The air is cool." },
      { id: "battery", label: "Test the battery", min: 5, says: "12.6 volts." }
    ],
    testTip: "Check the coolant cold. Then warm it up and see if the engine gets to its normal heat.",
    diagnose: [["thermostat", "The thermostat is stuck open"], ["coolant", "The coolant is low"], ["fan", "The heater fans are broken"], ["pump", "The water pump is bad"]],
    variants: [
      { id: "A", cause: "thermostat", part: "thermostat", waste: { scrap: 1 },
        repair: { title: "Replace the stuck-open thermostat", tip: "Engine cold, and catch the coolant. The spring end goes toward the engine.",
          steps: ["Let the engine cool", "Drain some coolant into a pan", "Unbolt the thermostat housing", "Take out the old thermostat", "Put in the new one with a new gasket", "Refill the coolant", "Warm it up and check the heat"] },
        writeup: { part: "thermostat", cond: "stuck", action: "replaced it" },
        question: { outcome: "4.5", pic: "cooling", picOpts: { quiz: true }, q: "Where does the heat for the bus heaters come from?", options: ["Waste heat from the engine, carried by the coolant", "A big electric heater under the seats", "Friction in the tires, piped in through the floor"],
          why: "Burning fuel makes more heat than motion. The heater takes some of that waste heat and puts it to use." } },
      { id: "B", cause: "coolant", part: "coolant",
        repair: { title: "Fix the leak and refill the coolant", tip: "Engine cold. Coolant is poison but tastes sweet: clean up every drop.",
          steps: ["Let the engine cool", "Find the leak: a loose clamp at the heater hose", "Tighten the clamp", "Fill the tank to between MIN and MAX", "Run it with the heaters on to push the air out", "Top it up and check for leaks"] },
        writeup: { part: "coolant", cond: "low", action: "topped it up" },
        question: { outcome: "5.2", pic: "cooling", picOpts: { quiz: true }, q: "Why does low coolant mean no heat in the back of the bus?", options: ["The heaters are up high. When it's low, air collects there, not hot coolant.", "Coolant is the fuel the heaters burn to make heat.", "The heater fans need coolant to spin, so they stop when the coolant runs low."],
          why: "Coolant carries the heat to the heater cores. Air in the system means nothing hot gets there." } }
    ],
    words: { part: ["thermostat", "coolant"] }
  });

  /* ------------------------------------------------------------ the fire truck: batteries flat in the morning */
  add({
    id: "fireDrain", site: "firehall", title: "Fire truck: batteries are flat in the morning", machine: "fire", thing: "fire truck", pay: 120, level: 3,
    customers: ["tobin"], picture: "charging",
    complaint: { draw: "Twice this week the truck was dead in the morning. It runs fine once we boost it.", alternator: "The batteries keep going flat, and the battery light flickers on the way to calls." },
    tags: { think: "1.2", test: "1.28", diag: "1.1", repair: "1.2", writeup: "1.2" },
    think: {
      tip: "Flat in the morning means something drained it overnight, or it never got charged. What fills the battery, and what could empty it?",
      options: [["draw", "Something left on (a drain)", true], ["alternator", "Alternator", true], ["battery", "Old batteries", "maybe"], ["starter", "Starter", false], ["fuel", "Fuel", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "charge", label: "Multimeter on the batteries, engine running", min: 5, finds: ["alternator"],
        says: { alternator: "12.3 volts with the engine running.", _: "14.2 volts with the engine running." },
        read: { pic: "chargeRead", opts: { alternator: { v: 12.3 }, _: { v: 14.2 } }, q: "Engine running. Is the alternator charging?", options: ["Yes, it's charging", "No, it isn't charging"], answer: { alternator: 1, _: 0 } } },
      { id: "draw", label: "Multimeter on amps, in the battery cable, everything off", min: 15, finds: ["draw"],
        says: { draw: "0.9 amps, with everything off. It should be under 0.05.", _: "0.03 amps. Normal." } },
      { id: "fuses", label: "Pull fuses one at a time while watching the amps", min: 15,
        says: { draw: "Pulling the radio charger fuse drops it to 0.03 amps.", _: "Nothing changes much." }, finds: [] },
      { id: "load", label: "Load test the batteries", min: 10, says: "They pass. The batteries are fine once they're full." }
    ],
    testTip: "Check charging with the engine running. Then measure what drains it with everything off.",
    diagnose: [["draw", "Something stays on and drains the batteries"], ["alternator", "The alternator isn't charging"], ["battery", "The batteries are worn out"], ["starter", "The starter is bad"]],
    variants: [
      { id: "A", cause: "draw", part: "relay",
        repair: { title: "Wire the radio charger so it shuts off with the truck", tip: "Disconnect the battery before you work on the wiring.",
          steps: ["Disconnect the negative battery cable", "Find the radio charger's power wire", "Wire it through a relay that's on only when the key is on", "Reconnect the battery", "Measure the amps with everything off again"] },
        writeup: { part: "relay", cond: "stuck", action: "replaced it" },
        question: { outcome: "1.1", pic: "ampHours", picOpts: { quiz: true }, q: "0.9 amps is small. Why did it flatten big truck batteries?", options: ["It runs all night. 0.9 A for 14 hours is about 13 amp-hours.", "Amps don't matter. Only volts can flatten a battery.", "It's too much voltage, and that slowly hurts the battery cells over a few weeks."],
          why: "Current times time is how much charge you take out. A small current for a long time empties a battery." } },
      { id: "B", cause: "alternator", part: "alternator", waste: { scrap: 1 },
        repair: { title: "Replace the alternator", tip: "Battery off first. Take a picture of the belt path before the belt comes off.",
          steps: ["Disconnect the negative battery cable", "Take a picture of the belt path", "Release the tensioner and take off the belt", "Unplug and unbolt the old alternator", "Bolt in the new one and plug it in", "Put the belt back on, the same way", "Reconnect the battery and check for 14 volts running"] },
        writeup: { part: "alternator", cond: "broken", action: "replaced it" },
        question: { outcome: "4.5", pic: "charging", picOpts: { quiz: true }, q: "Where does the alternator get its energy from?", options: ["The engine turns it with the belt", "The battery, which charges it back up as you drive", "Sunlight on the truck's roof, through a small panel"],
          why: "The engine burns fuel, the belt turns the alternator, and it makes electricity. Energy changes form." } }
    ],
    words: { part: ["relay", "alternator"], cond: ["stuck", "broken"] }
  });

  /* ------------------------------------------------------------ electric car: winter range */
  add({
    id: "evRange", title: "Electric car: the range dropped", machine: "car", pay: 60, level: 3,
    customers: ["pyke", "rosie", "dot"], sprites: ["carTeal", "carWhite"], picture: "evSystem",
    complaint: { tires: "Last month I got 300 km on a charge. Now it's more like 200. It's not even that cold yet.", cold: "Since it got cold, I lose a third of my range. Is the battery dying?" },
    tags: { think: "6.4", test: "6.4", diag: "6.4", repair: "6.4", writeup: "6.4" },
    think: {
      tip: "Range is energy in the battery divided by energy used per km. What makes a car use more per km?",
      options: [["tires", "Tire pressure", true], ["cold", "Cold weather and the heater", true], ["battery", "A worn-out battery", "maybe"], ["brakes", "A brake dragging", "maybe"], ["oil", "Engine oil", false], ["spark", "Spark plugs", false]]
    },
    tests: [
      { id: "tires", label: "Check the tire pressure", min: 5, cheap: true, finds: ["tires"],
        says: { tires: "22 psi in all four. The door sticker says 38.", _: "38 psi in all four, right on the sticker." } },
      { id: "health", label: "Scan tool: battery health", min: 10, says: "Battery health 93%. Normal for its age.", finds: [] },
      { id: "heater", label: "Look at the trip screen: what used the energy?", min: 5, cheap: true, finds: ["cold"],
        says: { cold: "Climate: 31% of the energy this week. Heater set to 26 C, fan on high.", _: "Climate: 6% of the energy this week." } },
      { id: "brakes", label: "Lift it and spin each wheel", min: 10, says: "They all spin freely. No brake drag." }
    ],
    testTip: "Quick checks first: tire pressure and the trip screen. Then the battery's health.",
    diagnose: [["tires", "The tires are low"], ["cold", "It's the cold and the heater, nothing is broken"], ["battery", "The battery is worn out"], ["brakes", "A brake is dragging"]],
    variants: [
      { id: "A", cause: "tires", part: null,
        repair: { title: "Set the tire pressure", tip: "Use the number on the driver's door sticker, not the number on the tire. Check them cold.",
          steps: ["Read the pressure on the door sticker", "Check each tire cold with a gauge", "Fill each one to the sticker number", "Check the spare or the repair kit", "Reset the tire pressure light"] },
        writeup: { part: "tires", cond: "low", action: "adjusted it" },
        question: { outcome: "6.4", pic: "tireSquash", picOpts: { quiz: true }, q: "Why do soft tires cut the range?", options: ["Soft tires squash as they roll, so it takes more energy", "Soft tires are heavier, so the car weighs more", "Each bump in the road drains a little power from the battery pack"],
          why: "That's rolling resistance. Firm tires roll easier, so every km uses less energy." } },
      { id: "B", cause: "cold", part: null,
        repair: { title: "Show them how to get more range in winter", tip: "Nothing is broken. Help them use less energy for heat.",
          steps: ["Keep it plugged in at night", "Set a departure time so it warms up while still plugged in", "Use the seat heaters, and turn the cabin heat down", "Keep the tires at the right pressure", "Drive a bit slower on the highway"] },
        writeup: { part: "battery", cond: "cold", action: "adjusted it" },
        question: { outcome: "4.4", pic: "evCold", picOpts: { quiz: true }, q: "Why does the same battery give less range in the cold?", options: ["The battery slows in the cold, and heating the cabin uses a lot", "Cold air is thicker, so the car can't push through it", "Snow sitting on the car drains power out of the battery overnight"],
          why: "A battery stores chemical energy, and cold slows the reaction. Gas cars use waste heat for the heater; an electric car has to use battery energy." } }
    ],
    words: { part: ["tires", "battery"], cond: ["low", "cold"] }
  });

  /* ------------------------------------------------------------ the arena's ice resurfacer (worked on at the arena) */
  add({
    id: "iceResurfacer", site: "arena", title: "Arena: the ice resurfacer leaves bad ice", machine: "resurfacer", thing: "ice resurfacer", pay: 85, level: 2,
    customers: ["hubley"], picture: "resurfacer",
    complaint: { blade: "It leaves snow behind, and the ice is still rough after a flood. The kids keep tripping.", spreader: "After a flood there are dry white stripes on the ice. Some of it is smooth, some isn't." },
    tags: { think: "5.2", test: "3.10", diag: "3.10", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "It does two things: a blade shaves the ice, then warm water floods it. Which part does each job?",
      options: [["blade", "The shaving blade", true], ["spreader", "The water spreader", true], ["hydraulic", "Hydraulics that lower the blade", "maybe"], ["battery", "Battery", "maybe"], ["tires", "Tires", false], ["horn", "The horn", false]]
    },
    tests: [
      { id: "pass", label: "Watch it make a pass on the ice", min: 10, cheap: true, finds: [],
        says: { blade: "It leaves a ridge of snow, and the ice is still rough.", spreader: "Smooth in some strips, dry and white in others." } },
      { id: "blade", label: "Lock it out, then feel the blade edge (gloves on)", min: 5, cheap: true,
        says: { blade: "Rounded and nicked. It slides right over a fingernail.", _: "Sharp and straight. It catches on a fingernail." } },
      { id: "spreader", label: "Look at the water spreader holes", min: 5, cheap: true,
        says: { spreader: "Half the little holes are blocked with white crust.", _: "Every hole runs freely." } },
      { id: "battery", label: "Check the battery charge", min: 3, cheap: true, says: "Full. It charged overnight." },
      { id: "oil", label: "Check the hydraulic oil", min: 3, cheap: true, says: "Full and clean." }
    ],
    testTip: "Watch it work first. Then look at the part that does that job.",
    diagnose: [["blade", "The blade is dull"], ["spreader", "The water spreader is clogged"], ["battery", "The battery is low"], ["hydraulic", "The hydraulic oil is low"]],
    variants: [
      { id: "A", cause: "blade", part: null, waste: { scrap: 1 },
        repair: { title: "Change the blade", tip: "Key out first: the blade is sharp enough to cut to the bone. Swap in the arena's spare sharp blade.",
          steps: ["Park it and take the key", "Put on cut-proof gloves", "Raise the conditioner and block it", "Unbolt the dull blade", "Bolt in the sharp blade", "Set the blade height", "Make a test pass"] },
        writeup: { part: "blade", cond: "dull", action: "replaced it" },
        question: { outcome: "6.4", pic: "resurfacer", picOpts: { quiz: true }, q: "Why do arenas use battery resurfacers now?",
          options: ["No exhaust. An engine indoors fills the air with carbon monoxide.", "The battery keeps the machine cold, so the ice freezes faster.", "A battery machine is so smooth on the ice that it never needs a sharp blade at all."],
          why: "An engine's exhaust has carbon monoxide, a gas you can't see or smell. Indoors it builds up. A battery machine makes none." } },
      { id: "B", cause: "spreader", part: null,
        repair: { title: "Clean the water spreader", tip: "Key out. Soak the crust off with vinegar. Never poke the holes bigger.",
          steps: ["Park it and take the key", "Shut the water valve", "Take off the spreader bar", "Soak it in vinegar", "Clear each hole with a thin wire", "Put the bar back on", "Make a test flood"] },
        writeup: { part: "water spreader", cond: "clogged", action: "cleaned it" },
        question: { outcome: "5.2", pic: "resurfacer", q: "The water goes on warm. How does it turn back into ice?",
          options: ["Cold pipes under the floor take the heat out, and it goes outside.", "The arena fans blow the heat up and out the roof.", "Warm water can't freeze. It just sits on top of the ice until it dries off by morning."],
          why: "Heat moves from warm to cold. Cold brine in the pipes carries the heat away to the plant outside." } }
    ],
    words: { part: ["blade", "water spreader"], cond: ["dull"] }
  });
})();
