window.FRG = window.FRG || {};

/**
 * Small-engine jobs (Phase 5): rough-running mower, generator that stops, pull cord, valve clearance, chainsaw, outboard.
 * Written in the shorthand described in jobs-data.js (FRG.JobData.add). Draft content for the teacher to review.
 */
(function () {
  const add = FRG.JobData.add;

  /* ------------------------------------------------------------ mower runs rough, black smoke */
  add({
    id: "mowerRough", title: "Mower runs rough and smokes", machine: "mower", pay: 40, level: 0,
    customers: ["rosie", "coldwell", "hiltz"], picture: "mower",
    complaint: { air: "It starts, but it runs rough and puffs black smoke. It sounds like it's choking.", choke: "It starts, then it chugs and blows black smoke, and it dies when it warms up." },
    tags: { think: "3.11", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
    think: {
      tip: "Black smoke means too much fuel for the air. What lets air in?",
      options: [["air", "Air filter", true], ["choke", "Choke", true], ["fuel", "Fuel", "maybe"], ["spark", "Spark", "maybe"], ["battery", "Battery", false], ["brakes", "Brakes", false]]
    },
    tests: [
      { id: "filter", label: "Pull out the air filter and hold it to the light", min: 5, cheap: true,
        says: { air: "Light hardly gets through it. It's packed with grass dust.", _: "Light comes through. It's only a little dusty." },
        read: { pic: "filterRead", opts: { air: { dirty: true }, _: { dirty: false } }, q: "Compare it with the good filter. What do you see?",
          options: ["Air can get through", "It's blocked with dirt", "It's soaked with oil"], answer: { air: 1, _: 0 } } },
      { id: "choke", label: "Watch the choke lever as the engine warms up", min: 5, cheap: true,
        says: { choke: "The lever moves, but the choke plate inside stays shut. It's stuck.", _: "The choke plate opens all the way, like it should." } },
      { id: "plug", label: "Pull the spark plug and look at it", min: 5, cheap: true, finds: [],
        says: "Black and sooty, from too much fuel. It's a sign, not the cause." },
      { id: "fuel", label: "Look at and smell the fuel", min: 5, cheap: true, says: "Fresh and clear." },
      { id: "compression", label: "Compression test", min: 20, says: "120 PSI. Good." }
    ],
    testTip: "Black smoke: too much fuel or not enough air. Check what lets the air in.",
    diagnose: [["air", "The air filter is clogged"], ["choke", "The choke is stuck shut"], ["fuel", "The fuel is stale"], ["compression", "Low compression"]],
    variants: [
      { id: "A", cause: "air", think: "air", part: "airFilter", waste: { scrap: 1 },
        repair: { title: "Replace the air filter", tip: "Clean the air box before the new filter goes in, so dirt doesn't fall into the engine.",
          steps: ["Turn the engine off and let it cool", "Take off the air filter cover", "Lift out the old filter", "Wipe out the air box", "Put in the new filter", "Put the cover back on and start it"] },
        writeup: { part: "air filter", cond: "clogged", action: "replaced it" },
        question: { outcome: "6.4", pic: "carb", q: "Will the new filter save me gas?", options: ["Yes. With enough air, the fuel burns fully, so less is wasted.", "No. The filter only changes how loud the engine is.", "Yes, because the new filter holds extra gas for later."],
          why: "A choked engine burns fuel badly and wastes it as black smoke. A clean filter lets it burn all of it." } },
      { id: "B", cause: "choke", think: "choke", part: null,
        repair: { title: "Free up the choke", tip: "Spray cleaner on the choke shaft, then work it back and forth. Don't force it with pliers.",
          steps: ["Turn the engine off and let it cool", "Take off the air filter cover and filter", "Spray carb cleaner on the choke shaft", "Work the choke open and shut until it moves freely", "Put the filter and cover back", "Start it and watch the choke open"] },
        writeup: { part: "choke", cond: "stuck", action: "cleaned it" },
        question: { outcome: "4.5", pic: "carb", q: "Why does a cold engine need the choke?", options: ["Cold fuel doesn't turn to vapour well, so the choke cuts air to make the mix richer.", "The choke heats the engine up so the oil can flow.", "The choke closes a valve so the oil can't leak out while the engine is still cold and stiff."],
          why: "Fuel has to be a vapour to burn. Cold, less of it turns to vapour, so the choke gives it extra fuel for the air. Once warm, it has to open." } }
    ],
    words: { part: ["choke"] }
  });

  /* ------------------------------------------------------------ generator stops after a few seconds */
  add({
    id: "generatorStops", title: "Generator starts, then stops", machine: "generator", thing: "generator", pay: 55, level: 1,
    customers: ["doucette", "tobin", "coldwell"], picture: "genset",
    complaint: { oil: "It starts on the first pull, runs two seconds, then just stops. Every time.", jet: "It starts, but it surges up and down, then dies. It sat since last winter's storm." },
    tags: { think: "3.11", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
    think: {
      tip: "It starts, so it has spark and some fuel. What would stop it on purpose, or starve it once it's running?",
      options: [["oil", "Oil level", true], ["jet", "Carburetor", true], ["spark", "Spark", "maybe"], ["fuel", "Fuel", "maybe"], ["outlet", "The outlets", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "dip", label: "Check the oil with the dipstick", min: 3, cheap: true,
        says: { oil: "The oil only wets the very tip of the stick.", _: "The oil is up to the full mark." },
        read: { pic: "dipRead", opts: { oil: { level: 0.05, what: "Engine oil" }, _: { level: 0.8, what: "Engine oil" } }, q: "Where is the oil, compared to the marks?",
          options: ["Between ADD and FULL", "Below ADD: low", "Above FULL: too much"], answer: { oil: 1, _: 0 } } },
      { id: "bowl", label: "Drain the carburetor bowl into a jar", min: 10,
        says: { jet: "A little gummy brown fuel dribbles out. There's varnish in the bowl.", _: "Clean fuel runs out." } },
      { id: "spark", label: "Spark tester on the plug wire", min: 10, says: "A bright blue spark." },
      { id: "load", label: "Plug in a work light and run it", min: 5, says: { oil: "It stops before you can turn the light on.", jet: "The light dims and brightens as the engine surges, then it dies.", _: "" }, finds: [] }
    ],
    testTip: "Many generators have a low-oil switch that shuts them off. Check the cheap things first.",
    diagnose: [["oil", "The oil is low, so the low-oil switch stops it"], ["jet", "The carburetor jet is clogged"], ["spark", "No spark"], ["outlet", "An outlet is broken"]],
    variants: [
      { id: "A", cause: "oil", part: null,
        repair: { title: "Top up the oil", tip: "Set it on level ground. Add a little at a time and check again: too much oil is bad too.",
          steps: ["Set the generator on level ground", "Wipe around the oil cap", "Pull the dipstick and wipe it", "Add oil a little at a time", "Check the dipstick again", "Start it and let it run"] },
        writeup: { part: "oil", cond: "low", action: "topped it up" },
        question: { outcome: "5.6", pic: "oilFilm", picOpts: { quiz: true }, q: "Why would it shut itself off just for low oil?", options: ["With no oil, metal rubs on metal and wrecks the engine fast.", "Low oil makes the power at the outlets too strong, and that could burn out whatever is plugged in.", "The switch saves gas when there isn't much oil to burn with it."],
          why: "Oil makes a thin film between moving parts. Without it, friction makes heat and wears the parts out in minutes." } },
      { id: "B", cause: "jet", part: "mainJet", waste: { gas: 1 },
        repair: { title: "Clean the carburetor", tip: "Fuel off and drained first. Lay the parts out in order. Never poke a jet with wire: it scratches it bigger.",
          steps: ["Turn the fuel valve off", "Drain the carburetor bowl into a jar", "Take the bowl off", "Take out the old jet", "Spray clean the passages", "Put in the new jet and gasket", "Put the bowl back and turn the fuel on"] },
        writeup: { part: "fuel", cond: "stale", action: "cleaned it" },
        question: { outcome: "4.4", pic: "genset", picOpts: { quiz: true }, q: "How does the generator make electricity?", options: ["The engine spins magnets past coils of wire. Motion turns into electricity.", "The gas already has electricity in it. The engine lets it out.", "The spark plug makes the power, and wires carry it to the outlets."],
          why: "Chemical energy in fuel becomes motion, and the generator turns motion into electrical energy." } }
    ],
    words: { part: ["carburetor"], cond: ["gummed up"] }
  });

  /* ------------------------------------------------------------ pull cord */
  add({
    id: "pullCord", title: "Pull cord won't work", machine: "mower", pay: 30, level: 0,
    customers: ["dot", "wade", "rosie"], picture: "recoil",
    complaint: { rope: "I pulled the cord and SNAP. The handle came off in my hand.", spring: "The cord pulls out fine, but it won't go back in. It just hangs there." },
    tags: { think: "3.10", test: "3.10", diag: "3.10", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "This is the pull starter, not the engine. What parts are inside it?",
      options: [["rope", "The rope", true], ["spring", "The spring", true], ["pulley", "The pulley", "maybe"], ["spark", "Spark", false], ["fuel", "Fuel", false], ["oil", "Oil", false]]
    },
    tests: [
      { id: "cover", label: "Take off the starter cover and look", min: 10, cheap: true,
        says: { rope: "The rope is frayed through and broken off at the pulley.", spring: "The rope is fine. When you turn the pulley, nothing pulls it back." } },
      { id: "turn", label: "Turn the pulley by hand", min: 3, cheap: true,
        says: { spring: "No pull-back at all. The spring has let go.", _: "The spring pulls it back hard." } },
      { id: "spark", label: "Spark tester on the plug wire", min: 10, says: "Can't test it: you can't spin the engine." , finds: [] }
    ],
    testTip: "Open it up and look. It's quicker than guessing.",
    diagnose: [["rope", "The rope is broken"], ["spring", "The recoil spring is broken"], ["spark", "No spark"], ["fuel", "No fuel"]],
    variants: [
      { id: "A", cause: "rope", part: "starterRope",
        repair: { title: "Put in a new rope", tip: "Wind the spring up first, then feed the rope through. Tie a tight knot, and melt the ends so they don't fray.",
          steps: ["Take off the starter cover", "Pull out the old rope pieces", "Wind the pulley up against the spring", "Feed the new rope through the hole", "Tie the knot and fit the handle", "Let the spring wind the rope in"] },
        writeup: { part: "rope", cond: "broken", action: "replaced it" },
        question: { outcome: "3.2", pic: "recoil", q: "Why doesn't my mower have a key start like my car?", options: ["A small engine starts with a little pull. A rope is lighter and cheaper than a battery.", "Batteries aren't allowed on mowers, because a spark near the gas tank could start a fire.", "A key needs a big engine to turn, and mowers are too small."],
          why: "Small engines are everywhere: mowers, saws, boats. A pull starter keeps them light and simple." } },
      { id: "B", cause: "spring", part: "recoilSpring", waste: { scrap: 1 },
        repair: { title: "Replace the recoil spring", tip: "Wear safety glasses: a wound-up spring can jump out. Keep it in its holder until it's in place.",
          steps: ["Put on safety glasses", "Take off the starter cover", "Take out the pulley", "Lift out the broken spring", "Drop in the new spring, still in its holder", "Put back the pulley and wind it up", "Put the cover back on"] },
        writeup: { part: "spring", cond: "broken", action: "replaced it" },
        question: { outcome: "4.4", pic: "recoil", picOpts: { quiz: true }, q: "Where does the energy come from to wind the rope back in?", options: ["From your pull. A spring stores it, then lets it go.", "From a small battery hidden inside the starter.", "From the gas: the engine winds the rope back up for you while it runs."],
          why: "A wound-up spring stores energy (stored, or potential, energy). It gives it back when it unwinds." } }
    ],
    words: { part: ["rope", "spring"] }
  });

  /* ------------------------------------------------------------ valve clearance */
  add({
    id: "valveClearance", title: "Engine ticks and is hard to start", machine: "generator", thing: "generator", pay: 70, level: 2,
    customers: ["tobin", "doucette", "hiltz"], picture: "valves",
    complaint: { tight: "It's hard to start now, and it seems weak. It used to start on one pull.", loose: "It runs, but there's a loud tick-tick-tick from the top of the engine." },
    tags: { think: "3.12", test: "3.10", diag: "3.12", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "Ticking or weak compression from the top of the engine: think about the parts that open and close for each stroke.",
      options: [["valves", "Valves", true], ["compression", "Compression", true], ["spark", "Spark", "maybe"], ["fuel", "Fuel", "maybe"], ["belt", "A belt", false], ["battery", "Battery", false]]
    },
    tests: [
      { id: "comp", label: "Compression test", min: 20,
        says: { tight: "70 PSI. The spec is 90 PSI or more.", _: "115 PSI. Good." }, finds: ["tight"] },
      { id: "feeler", label: "Take off the valve cover and check the clearance", min: 15, finds: ["tight", "loose"],
        says: { tight: "The thinnest gauge, 0.05 mm, is the one that fits.", loose: "Even a 0.30 mm gauge slides in loose." },
        read: { pic: "feelerRead", opts: { tight: { mm: 0.05 }, loose: { mm: 0.3 } }, q: "Compare it with the spec card. The clearance is...",
          options: ["Too tight", "Just right", "Too loose"], answer: { tight: 0, loose: 2 } } },
      { id: "spark", label: "Spark tester", min: 10, says: "A bright blue spark." },
      { id: "fuel", label: "Look at the fuel", min: 5, cheap: true, says: "Fresh and clean." }
    ],
    testTip: "Compare your measurements with the spec. The spec card says 0.10 to 0.15 mm.",
    diagnose: [["tight", "The valve clearance is too tight"], ["loose", "The valve clearance is too loose"], ["spark", "Weak spark"], ["fuel", "Bad fuel"]],
    variants: [
      { id: "A", cause: "tight", think: "valves", part: null,
        repair: { title: "Set the valve clearance", tip: "The piston must be at the top of the compression stroke: both valves closed. Then set it with the feeler gauge.",
          steps: ["Let the engine cool", "Take off the valve cover", "Turn the engine to the top of compression", "Loosen the lock nut", "Turn the adjuster until the 0.12 mm gauge drags lightly", "Tighten the lock nut and check again", "Put on the cover with a new gasket"] },
        writeup: { part: "valves", cond: "too tight", action: "adjusted it" },
        question: { outcome: "3.12", pic: "valves", q: "Why does a tight valve make it weak and hard to start?", options: ["The valve can't close all the way, so the squeeze leaks out.", "A tight valve makes too much spark, so the fuel burns early and pushes back on the piston.", "The valve stops the oil, so the engine runs dry."],
          why: "On the compression stroke both valves must seal. With no gap, the valve stays a bit open and the pressure leaks away." } },
      { id: "B", cause: "loose", think: "valves", part: null,
        repair: null,
        writeup: { part: "valves", cond: "loose", action: "adjusted it" },
        question: { outcome: "3.12", pic: "fourStroke", q: "What do the valves do in the four strokes?", options: ["Intake lets air and fuel in. Exhaust lets burnt gas out.", "They open and close to make the spark at just the right time on each stroke.", "They pump the oil up to the top of the engine."],
          why: "Intake: the intake valve is open. Compression and power: both shut. Exhaust: the exhaust valve is open." } }
    ],
    words: { part: ["valves"] }
  });

  /* ------------------------------------------------------------ chainsaw */
  add({
    id: "chainsawSmoke", title: "Chainsaw won't run right", machine: "chainsaw", thing: "chainsaw", pay: 45, level: 1,
    customers: ["coldwell", "wade", "hiltz"], picture: "chainsaw",
    complaint: { mix: "My nephew filled it up. Now it squeals, gets real hot, and quits.", flood: "I pulled it about forty times with the choke on. Now it won't start at all, and it smells like gas." },
    tags: { think: "3.12", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
    think: {
      tip: "A chainsaw is a two-stroke. It has no oil in the bottom: the oil comes in the fuel.",
      options: [["fuel", "Fuel mix", true], ["plug", "Spark plug", true], ["chain", "Chain", "maybe"], ["air", "Air filter", "maybe"], ["battery", "Battery", false], ["coolant", "Coolant", false]]
    },
    tests: [
      { id: "jar", label: "Pour some fuel in a clear jar", min: 5, cheap: true,
        says: { mix: "It's pale and clear, like plain gas. No tint at all.", _: "It's tinted green, like mixed saw gas." },
        read: { pic: "mixRead", opts: { mix: { mixed: false }, _: { mixed: true } }, q: "Compare it with the chart. Is there oil mixed in?",
          options: ["Yes, it's mixed", "No, it's plain gas", "It has water in it"], answer: { mix: 1, _: 0 } } },
      { id: "plug", label: "Pull the spark plug", min: 5, cheap: true,
        says: { flood: "It's dripping wet with gas.", _: "Dry and light brown." } },
      { id: "chain", label: "Check the chain tension", min: 3, cheap: true, says: "Snug on the bar. It pulls around by hand." },
      { id: "filter", label: "Check the air filter", min: 3, cheap: true, says: "A little sawdust. Fine." }
    ],
    testTip: "Two-strokes need the right fuel mix. Look at what's in the tank.",
    diagnose: [["mix", "The fuel has no oil mixed in"], ["flood", "The engine is flooded"], ["chain", "The chain is too tight"], ["air", "The air filter is clogged"]],
    variants: [
      { id: "A", cause: "mix", think: "fuel", part: "mixOil", waste: { gas: 1 },
        repair: { title: "Drain and refill with 50:1 mix", tip: "For 4 litres of gas at 50:1, add 80 mL of two-stroke oil. Shake the can before you pour.",
          steps: ["Let the saw cool down", "Drain the plain gas into a waste can", "Measure 80 mL of two-stroke oil", "Pour the oil into 4 L of fresh gas", "Shake the can to mix it", "Fill the saw and start it"] },
        writeup: { part: "fuel", cond: "wrong mix", action: "drained and refilled it" },
        question: { outcome: "5.6", pic: "twoStroke", q: "Why does a chainsaw need oil in its gas?", options: ["A two-stroke has no oil pan. Oil in the gas coats the parts.", "The oil makes the fuel burn hotter, so it has more power.", "The oil in the gas drips down onto the chain and bar to keep them greased while you cut."],
          why: "In a two-stroke, fuel goes through the crankcase. The oil in it coats the bearings and piston. Without it, friction ruins the engine." } },
      { id: "B", cause: "flood", think: "plug", part: null,
        repair: { title: "Clear the flooded engine", tip: "Choke OFF, throttle wide open, then pull. That blows the extra fuel out.",
          steps: ["Take out the spark plug", "Dry the plug", "Turn the choke off", "Pull the cord a few times to blow out fuel", "Put the plug back in", "Start with the choke off"] },
        writeup: { part: "spark plug", cond: "flooded", action: "cleaned it" },
        question: { outcome: "4.5", pic: "carb", q: "Why won't it start with too much gas?", options: ["Fuel needs the right amount of air. Too much fuel, and the spark can't light it.", "Extra gas soaks the battery wires, so the spark goes out before it can reach the plug.", "Gas on the pull rope makes it slip, so it can't spin fast."],
          why: "Burning needs fuel, air and heat in the right mix. A soaked plug and a mix that's too rich won't light." } }
    ],
    words: { cond: ["wrong mix", "flooded"] }
  });

  /* ------------------------------------------------------------ outboard overheating */
  add({
    id: "outboardHot", site: "wharf", title: "Outboard motor overheats", machine: "outboard", thing: "outboard motor", pay: 75, level: 2,
    customers: ["doucette", "wade", "tobin"], picture: "outboard",
    complaint: { intake: "The alarm beeps after ten minutes out on the water. I hit some kelp near the wharf.", impeller: "The alarm beeps and the little stream of water at the back stopped. It's an old motor." },
    tags: { think: "5.2", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
    think: {
      tip: "An outboard cools itself with sea water. What has to happen for water to move through it?",
      options: [["intake", "Water inlet", true], ["impeller", "Water pump", true], ["thermostat", "Thermostat", "maybe"], ["fuel", "Fuel", "maybe"], ["battery", "Battery", false], ["prop", "The propeller", false]]
    },
    tests: [
      { id: "tell", label: "Run it in the water: watch the telltale", min: 10, finds: [],
        says: { intake: "Only a weak dribble from the telltale.", impeller: "No stream at all from the telltale.", _: "" } },
      { id: "inlet", label: "Look at the water inlet screens", min: 5, cheap: true,
        says: { intake: "The screens are packed with kelp and weed.", _: "Clear." } },
      { id: "pump", label: "Take apart the lower unit and look at the impeller", min: 30,
        says: { impeller: "Three of the rubber vanes are torn off.", _: "The vanes are flexible and whole." },
        read: { pic: "impellerRead", opts: { impeller: { broken: true }, _: { broken: false } }, q: "Compare it with the good impeller.",
          options: ["It looks like the good one", "Some vanes are missing", "It's the wrong size"], answer: { impeller: 1, _: 0 } } },
      { id: "fuel", label: "Look at the fuel", min: 5, cheap: true, says: "Fresh and clean." }
    ],
    testTip: "Start outside the motor and work in. Taking apart the lower unit is a big job.",
    diagnose: [["intake", "The water inlet is blocked"], ["impeller", "The water pump impeller is broken"], ["fuel", "Bad fuel"], ["thermostat", "The thermostat is stuck"]],
    variants: [
      { id: "A", cause: "intake", part: null,
        repair: { title: "Clear the water inlet", tip: "Motor off and tilted up. Pull the weed out by hand, then flush it with a hose.",
          steps: ["Turn the motor off and take the key", "Tilt the motor up", "Pull the weed out of the screens", "Flush it with fresh water", "Run it in the water", "Check for a strong telltale stream"] },
        writeup: { part: "water inlet", cond: "clogged", action: "cleaned it" },
        question: { outcome: "5.2", pic: "outboard", q: "How does the water keep the motor cool?", options: ["Cold water flows past the engine, takes the heat and carries it out.", "The water sprays inside and puts out any fire.", "The water cools the fuel on its way in, so it burns less hot inside the engine."],
          why: "Heat moves from hot to cold. The pump keeps moving cold water in and hot water out, so the heat goes where it's not a problem." } },
      { id: "B", cause: "impeller", part: "impeller", waste: { scrap: 1 },
        repair: { title: "Replace the water pump impeller", tip: "Mark the gear position before you drop the lower unit. Twist the new impeller the same way it turns as it goes in.",
          steps: ["Take the key and pull the plug wire", "Mark and drop the lower unit", "Take off the pump housing", "Pull out the old impeller", "Grease and fit the new impeller", "Put the lower unit back on", "Run it in the water and check the telltale"] },
        writeup: { part: "impeller", cond: "worn out", action: "replaced it" },
        question: { outcome: "5.2", pic: "outboard", q: "Why did it get hot so fast with no water?", options: ["Burning fuel makes lots of heat. With no water to carry it off, it builds up.", "With no water, the fuel gets richer and burns hotter.", "The propeller rubs on the bottom of the tank, and the rubbing heats the whole motor up."],
          why: "Most of a fuel's energy turns into heat. The cooling system has to move that heat away all the time." } }
    ],
    words: { part: ["water inlet", "impeller"] }
  });
})();
