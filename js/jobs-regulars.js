window.FRG = window.FRG || {};

/**
 * Seasonal service jobs for the regulars' machines (FRG.Regulars). They are normal templates: the job balancer
 * can give them to anyone, and FRG.Regulars books them for a regular's own machine when it comes in for the season.
 * Teaching: some parts wear out by time or hours, not by how they look. Read the service history first.
 *
 * Draft content: the teacher checks each template for accuracy before it goes to students.
 */
(function () {
  const add = FRG.JobData.add, P = FRG.JobData.PARTS;
  P.gearOil = { name: "Lower unit gear oil and seal kit", cost: 18 };
  P.snowBelt = { name: "Snowblower drive belt", cost: 24 };
  P.augerPin = { name: "Auger shear pins (pair)", cost: 4 };
  P.fuelStab = { name: "Fuel stabilizer", cost: 8 };

  /* ------------------------------------------------------------ outboard: spring check */
  add({
    id: "outboardSpring", title: "Outboard: spring check before the season", machine: "outboard", thing: "outboard motor", pay: 60, level: 1,
    customers: ["doucette", "wade"], picture: "outboard",
    complaint: { impeller: "It sat in the shed all winter. Can you check it over before I put it on the boat?", gear: "Check it over before the season? I saw a little oil on the shed floor under the lower unit." },
    tags: { think: "3.11", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
    think: {
      tip: "A spring check: look at the parts that wear out with time and hours. Read the service history too.",
      options: [["impeller", "Water pump impeller", true], ["gear", "Lower unit gear oil", true], ["plug", "Spark plugs", "maybe"], ["fuel", "Old fuel", "maybe"], ["battery", "Battery", false], ["prop", "Paint on the propeller", false]]
    },
    tests: [
      { id: "records", label: "Read the service history and the hour meter", min: 3, cheap: true,
        says: { impeller: "The impeller is past its time. The book says a new one every 3 years or 300 hours.", _: "The impeller is not due yet. Nothing in the book is overdue." } },
      { id: "gear", label: "Drain a little gear oil from the lower unit", min: 10, finds: ["gear"],
        says: { gear: "It comes out milky, like coffee with cream.", _: "Clear and amber. No water in it." },
        read: { pic: "dipRead", opts: { gear: { level: 0.6, dark: true, what: "Gear oil" }, _: { level: 0.8, what: "Gear oil" } }, q: "What does the gear oil look like?",
          options: ["Clean", "Milky or dirty: water got in", "Too full"], answer: { gear: 1, _: 0 } } },
      { id: "pump", label: "Take apart the lower unit and look at the impeller", min: 30, finds: ["impeller"],
        says: { impeller: "The vanes are stiff and cracked at the base.", _: "The vanes are soft and whole." },
        read: { pic: "impellerRead", opts: { impeller: { broken: true }, _: { broken: false } }, q: "Compare it with the good impeller.",
          options: ["It looks like the good one", "It's worn and cracked", "It's the wrong size"], answer: { impeller: 1, _: 0 } } },
      { id: "plug", label: "Pull the spark plugs", min: 5, cheap: true, says: "Light tan. They look fine." }
    ],
    testTip: "Read the history first: it tells you which parts are due. Then check the cheap things before you take the lower unit apart.",
    diagnose: [["impeller", "The impeller is worn out (past its time)"], ["gear", "Water in the gear oil: a seal is leaking"], ["plug", "The spark plugs are fouled"], ["fuel", "The fuel is stale"]],
    variants: [
      { id: "A", cause: "impeller", part: "impeller", waste: { scrap: 1 },
        repair: { title: "Replace the water pump impeller", tip: "Mark the gear position before you drop the lower unit. Grease the new impeller and twist it the way it turns as it goes in.",
          steps: ["Take the key and pull the plug wires", "Mark and drop the lower unit", "Take off the pump housing", "Pull out the old impeller", "Grease and fit the new impeller", "Put the lower unit back on", "Run it in the water and check the telltale"] },
        writeup: { part: "impeller", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.11", pic: "impellerRead", picOpts: { broken: true }, q: "The old impeller still pumped a little. Why change it now?", options: ["Rubber gets stiff and cracks. If it fails out there, the motor cooks.", "A new impeller makes the boat faster, so it's worth it.", "The rules say impellers must be changed every spring, or the boat can't go in the water."],
          why: "Some parts wear by time, not by how they look. Changing it on schedule stops a breakdown far from the wharf." } },
      { id: "B", cause: "gear", part: "gearOil", waste: { oil: 1 },
        repair: { title: "Replace the seal and the gear oil", tip: "Fill gear oil from the bottom hole up, until it comes out the top hole. That pushes the air out.",
          steps: ["Take the key and pull the plug wires", "Drain the milky gear oil into a pan", "Pull the propeller", "Replace the leaking prop shaft seal", "Fill new gear oil from the bottom hole", "Put the plugs back in", "Put the old oil in the recycling drum"] },
        writeup: { part: "seal", cond: "leaking", action: "replaced it" },
        question: { outcome: "5.6", pic: "oilFilm", picOpts: { water: true, quiz: true }, q: "Why is water in the gear oil a problem?", options: ["Water doesn't keep a film between the gears, so they rub and rust.", "Water makes the gears too cold, so they shrink and slip.", "Water makes the gear oil heavier, so the motor sits low and drags in the water."],
          why: "Oil keeps a thin film between moving parts. Water breaks that film, so metal rubs on metal and rusts." } }
    ],
    words: { part: ["impeller", "seal", "gear oil"], cond: ["milky"] }
  });

  /* ------------------------------------------------------------ snowblower: fall check */
  add({
    id: "snowblowerFall", title: "Snowblower: check before winter", machine: "snowblower", thing: "snowblower", pay: 45, level: 1,
    customers: ["rosie", "melanson", "hiltz"], picture: "snowblower",
    complaint: { fuel: "It sat in the shed all summer. It starts, then it surges and dies.", pin: "Last storm the auger hit the newspaper box. The engine runs, but the auger won't turn.", belt: "Snow's coming. It still runs, but it throws snow weaker every year." },
    tags: { think: "3.14", test: "3.11", diag: "3.11", repair: "3.14", writeup: "3.10" },
    think: {
      tip: "The engine makes the power. A belt carries it to the auger, and shear pins hold the auger on. What does the history say?",
      options: [["fuel", "Old fuel", true], ["pin", "Auger shear pins", true], ["belt", "Drive belt", true], ["plug", "Spark plug", "maybe"], ["battery", "Battery", false], ["lights", "Headlight", false]]
    },
    tests: [
      { id: "records", label: "Read the service history", min: 3, cheap: true,
        says: { fuel: "Last spring it was put away with gas in it. No stabilizer.", belt: "The drive belt is over 3 years old. The book says check it every fall, change it every 3 years.", _: "Nothing in the book is overdue." } },
      { id: "fuel", label: "Look at and smell the fuel", min: 5, cheap: true, finds: ["fuel"],
        says: { fuel: "Dark, and it smells like old varnish.", _: "Pale and clear." },
        read: { pic: "fuelRead", opts: { fuel: { stale: true }, _: { stale: false } }, q: "Compare the two jars. What about this fuel?",
          options: ["It looks like fresh gas", "It's dark: it's stale", "It has water in it"], answer: { fuel: 1, _: 0 } } },
      { id: "pins", label: "Look at the auger shear pins", min: 5, cheap: true, finds: ["pin"],
        says: { pin: "One pin is snapped. The auger spins free on its shaft.", _: "Both pins are whole." },
        read: { pic: "shearRead", opts: { pin: { sheared: true }, _: { sheared: false } }, q: "Compare it with the good one.",
          options: ["The pin is whole", "The pin is broken", "The pin is missing its nut"], answer: { pin: 1, _: 0 } } },
      { id: "belt", label: "Take off the belt cover and look at the belt", min: 15, finds: ["belt"],
        says: { belt: "Shiny on the sides, with cracks across the back. It sits low in the pulley.", _: "No cracks. It sits right in the pulley." } }
    ],
    testTip: "The history and the quick looks first. The belt cover takes longer to get off.",
    diagnose: [["fuel", "The fuel is stale"], ["pin", "A shear pin broke"], ["belt", "The drive belt is worn out"], ["plug", "The spark plug is fouled"]],
    variants: [
      { id: "A", cause: "fuel", part: "fuelStab", waste: { gas: 1 },
        repair: { title: "Drain the old fuel and refill", tip: "Do it outside, engine cold. Old fuel has to come out of the tank and the carburetor bowl.",
          steps: ["Move it outside, engine cold", "Drain the tank into a gas can", "Drain the carburetor bowl", "Fill with fresh gas and stabilizer", "Start it and let it run", "Put the old gas in the waste can"] },
        writeup: { part: "fuel", cond: "stale", action: "drained and refilled it" },
        question: { outcome: "3.11", pic: "fuelJar", picOpts: { bad: true, what: "This machine" }, q: "How should it be put away next spring?", options: ["Add stabilizer and run it, or run it dry, so old gas can't gum it.", "Fill the tank with water so it can't rust inside.", "Leave the choke on all summer so dust and bugs can't get into the engine."],
          why: "Gas goes stale in a few months and leaves varnish in the carburetor. Stabilizer or an empty tank stops that." } },
      { id: "B", cause: "pin", part: "augerPin",
        repair: { title: "Replace the shear pin", tip: "Engine off and the plug wire pulled before your hands go near the auger. Use a real shear pin, never a bolt.",
          steps: ["Turn the engine off", "Pull the plug wire", "Knock out the broken pin", "Line up the holes in the auger and shaft", "Fit the new shear pin and clip", "Start it and test the auger"] },
        writeup: { part: "shear pin", cond: "broken", action: "replaced it" },
        question: { outcome: "3.14", pic: "snowblower", picOpts: { quiz: true }, q: "Why does the auger use a soft pin that can break?", options: ["It breaks first when the auger hits something, so the gearbox doesn't.", "A soft pin is cheaper, and it doesn't matter which part breaks.", "A soft pin is lighter, so the auger spins faster."],
          why: "The pin is the weak link on purpose. A $2 pin breaks instead of the gearbox." } },
      { id: "C", cause: "belt", part: "snowBelt", waste: { scrap: 1 },
        repair: { title: "Replace the drive belt", tip: "Pull the plug wire first. Note how the old belt runs around the pulleys before you take it off.",
          steps: ["Pull the plug wire", "Take off the belt cover", "Take a picture of how the belt runs", "Take off the old belt", "Fit the new belt the same way", "Check the tension and put the cover back", "Test it"] },
        writeup: { part: "belt", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.14", pic: "snowblower", q: "The belt was slipping. Why did it throw snow weaker?", options: ["A slipping belt doesn't carry all the engine's power to the auger.", "The engine got smaller as the belt wore down.", "The snow got heavier, and the belt had nothing to do with it."],
          why: "A belt only moves power if it grips. A worn belt slips, so some power turns into heat instead of turning the auger." } }
    ],
    words: { part: ["shear pin", "belt"], cond: ["stale", "worn out"] }
  });
})();
