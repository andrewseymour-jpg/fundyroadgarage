window.FRG = window.FRG || {};

/**
 * Drive and hydraulic jobs (Phase 5): mower belt, ATV chain, tractor clutch and PTO, spongy brakes, log splitter,
 * the garage's own hoist. Shorthand as in jobs-data.js (FRG.JobData.add). Draft content for the teacher to review.
 */
(function () {
  const add = FRG.JobData.add;

  /* ------------------------------------------------------------ riding mower won't move */
  add({
    id: "mowerBelt", title: "Riding mower won't move", machine: "mower", thing: "riding mower", pay: 50, level: 1,
    customers: ["coldwell", "melanson", "dot"], picture: "beltDrive",
    complaint: { worn: "The engine runs fine, but it barely creeps up the hill now. It squeals too.", off: "I hit a stump. The engine runs, but the mower won't go anywhere." },
    tags: { think: "3.14", test: "3.14", diag: "3.14", repair: "3.14", writeup: "3.10" },
    think: {
      tip: "The engine runs, but the power doesn't reach the wheels. What carries power from the engine to the wheels?",
      options: [["belt", "Drive belt", true], ["pulley", "Pulleys", true], ["tension", "Belt tensioner", "maybe"], ["spark", "Spark", false], ["fuel", "Fuel", false], ["battery", "Battery", false]]
    },
    tests: [
      { id: "look", label: "Look under the deck at the belt path", min: 5, cheap: true,
        says: { off: "The belt is hanging off the drive pulley.", _: "The belt is on all the pulleys." } },
      { id: "bend", label: "Take the belt off and bend it", min: 10, finds: ["worn"],
        says: { worn: "Deep cracks across the ribs, and the sides are shiny and hard.", _: "No cracks. The rubber is soft." },
        read: { pic: "beltRead", opts: { worn: { cracked: true }, _: { cracked: false } }, q: "Compare it with the good belt.",
          options: ["It looks like the good belt", "It's cracked and worn", "It's the wrong belt"], answer: { worn: 1, _: 0 } } },
      { id: "tension", label: "Check the tensioner spring", min: 5, cheap: true, says: "The spring pulls the idler pulley tight." },
      { id: "spark", label: "Spark tester", min: 10, says: "A bright blue spark." }
    ],
    testTip: "Follow the power from the engine to the wheels. Look before you take things apart.",
    diagnose: [["worn", "The drive belt is worn out"], ["off", "The belt came off the pulleys"], ["tension", "The tensioner spring is broken"], ["spark", "No spark"]],
    variants: [
      { id: "A", cause: "worn", think: "belt", part: "mowerBelt", waste: { scrap: 1 },
        repair: { title: "Replace the drive belt", tip: "Key out first. Take a photo or draw the belt path before the old belt comes off.",
          steps: ["Take out the key and pull the plug wire", "Draw the belt path", "Pull the tensioner back and slip off the old belt", "Route the new belt on every pulley", "Let the tensioner back", "Test drive it"] },
        writeup: { part: "belt", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.14", pic: "beltDrive", picOpts: { quiz: true }, q: "Why did a worn belt make it so slow up the hill?", options: ["The worn belt slips, so not all the turning gets to the wheels.", "A worn belt pulls on the engine and makes it weaker.", "A worn belt uses more gas, so the engine runs short of fuel halfway up the hill."],
          why: "A belt only works when it grips. When it slips, the engine spins but some of its power turns to heat and squeal." } },
      { id: "B", cause: "off", think: "belt", part: null,
        repair: { title: "Put the belt back on", tip: "Key out. Check the belt for damage before it goes back on.",
          steps: ["Take out the key and pull the plug wire", "Check the belt for cuts", "Pull the tensioner back", "Route the belt on every pulley", "Let the tensioner back", "Test drive it"] },
        writeup: { part: "belt", cond: "loose", action: "adjusted it" },
        question: { outcome: "3.4", pic: "beltDrive", picOpts: { quiz: true }, q: "Why is the pulley on the engine small and the one at the wheels big?", options: ["Small to big turns slower but with more force, so it can climb.", "So the belt fits in the box under the deck.", "Big pulleys are cheaper to make, and the size of a pulley doesn't change how it drives."],
          why: "Small driving big trades speed for torque. Slow and strong is what you want to push a heavy mower uphill." } }
    ]
  });

  /* ------------------------------------------------------------ ATV chain */
  add({
    id: "atvChain", title: "ATV chain clunks and jumps", machine: "atv", thing: "ATV", pay: 60, level: 1,
    customers: ["wade", "hiltz", "coldwell"], picture: "chainDrive",
    complaint: { loose: "It clunks when I take off, and the chain slapped off once on the trail.", sprocket: "It slips and clunks under power, even after I tightened the chain." },
    tags: { think: "3.14", test: "3.14", diag: "3.14", repair: "3.14", writeup: "3.10" },
    think: {
      tip: "Clunks and jumping when you give it gas: look at what carries the power to the back wheels.",
      options: [["chain", "Chain", true], ["sprocket", "Sprockets", true], ["tires", "Tires", "maybe"], ["brakes", "Brakes", "maybe"], ["battery", "Battery", false], ["coolant", "Coolant", false]]
    },
    tests: [
      { id: "slack", label: "Measure the chain slack", min: 5, cheap: true, finds: ["loose"],
        says: { loose: "The chain moves 60 mm up and down.", _: "The chain moves 30 mm up and down." },
        read: { pic: "chainRead", opts: { loose: { mm: 60 }, _: { mm: 30 } }, q: "Read the ruler. Is the slack in spec?",
          options: ["In spec", "Too loose", "Too tight"], answer: { loose: 1, _: 0 } } },
      { id: "teeth", label: "Look closely at the rear sprocket teeth", min: 5, cheap: true,
        says: { sprocket: "The teeth are worn into hooks, like shark fins.", _: "The teeth are even and square." } },
      { id: "tires", label: "Check the tire pressure", min: 5, cheap: true, says: "All four are at 4 PSI, the spec for this ATV." },
      { id: "brakes", label: "Check the brakes", min: 10, says: "They grab and let go fine." }
    ],
    testTip: "Measure first. A ruler tells you more than a guess.",
    diagnose: [["loose", "The chain is too loose"], ["sprocket", "The rear sprocket is worn out"], ["tires", "Low tires"], ["brakes", "The brakes drag"]],
    variants: [
      { id: "A", cause: "loose", think: "chain", part: "chainLube",
        repair: { title: "Adjust and oil the chain", tip: "Engine off and in neutral. Move both sides of the axle the same amount so the wheels stay straight.",
          steps: ["Turn off the engine and put it in neutral", "Loosen the axle nuts", "Turn the adjusters the same amount on both sides", "Measure the slack: 25 to 35 mm", "Tighten the axle nuts", "Oil the chain"] },
        writeup: { part: "chain", cond: "loose", action: "adjusted it" },
        question: { outcome: "3.14", pic: "chainDrive", q: "Why does a loose chain jump off?", options: ["It flaps, and when the power hits it climbs over the teeth.", "A loose chain gets heavier and drags itself off the teeth.", "The back tire rubs on it and slowly pushes it sideways off the sprocket."],
          why: "A chain has to wrap snugly around the sprocket so every tooth carries part of the pull." } },
      { id: "B", cause: "sprocket", think: "sprocket", part: "atvSprocket", waste: { scrap: 1 },
        repair: { title: "Replace the rear sprocket", tip: "A worn sprocket wears out a new chain fast. Check the front one too.",
          steps: ["Turn off the engine and put it in neutral", "Loosen the axle and slip off the chain", "Unbolt the old sprocket", "Bolt on the new sprocket, tightened in a star pattern", "Put on the chain and set the slack", "Test ride it"] },
        writeup: { part: "sprocket", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.4", pic: "chainDrive", q: "The rear sprocket has more teeth than the front. What does that do?", options: ["The wheel turns slower, but with more torque to climb.", "It makes the wheel turn faster than the engine, but weaker.", "Nothing. The extra teeth are only there to keep the chain from falling off."],
          why: "Small sprocket driving a big one: less speed, more torque. That's a gear ratio." } }
    ],
    words: { part: ["sprocket"] }
  });

  /* ------------------------------------------------------------ tractor */
  add({
    id: "tractorDrive", site: "farm", title: "Tractor problem", machine: "tractor", thing: "tractor", pay: 90, level: 3,
    customers: ["coldwell", "coldwell", "melanson"], picture: "clutchPto",
    complaint: { clutch: "The engine revs up, but the tractor hardly pulls the hay wagon. And there's a hot smell.", pin: "I hit a rock with the mower. Now the tractor runs, but the mower on the back won't turn." },
    tags: { think: "3.14", test: "3.14", diag: "3.14", repair: "3.14", writeup: "3.10" },
    think: {
      tip: "The engine runs fine. Follow the power: engine, clutch, gearbox, wheels, and the PTO shaft to the mower.",
      options: [["clutch", "Clutch", true], ["pto", "PTO shaft", true], ["gearbox", "Gearbox", "maybe"], ["tires", "Tires", "maybe"], ["spark", "Spark plug", false], ["battery", "Battery", false]]
    },
    tests: [
      { id: "free", label: "Check the clutch pedal free play", min: 5, cheap: true,
        says: { clutch: "There's no free play at all. The pedal is pressing on the clutch all the time.", _: "About 25 mm of free play, in spec." } },
      { id: "pull", label: "Pull test: hook up the wagon", min: 10,
        says: { clutch: "The engine revs up but the tractor barely moves.", _: "It pulls the wagon fine." } },
      { id: "pto", label: "Look at the PTO shaft where it joins", min: 5, cheap: true,
        says: { pin: "The two halves turn on their own: the pin between them is in two pieces.", _: "The shaft and pin are solid." },
        read: { pic: "shearRead", opts: { pin: { sheared: true }, _: { sheared: false } }, q: "Compare it with the good one.",
          options: ["The pin is whole", "The pin is broken", "The pin is missing its nut"], answer: { pin: 1, _: 0 } } },
      { id: "gear", label: "Drain and check the gearbox oil", min: 25, says: "Clean oil, at the right level. No metal bits." }
    ],
    testTip: "Look at the cheap things first: free play and the PTO shaft.",
    diagnose: [["clutch", "The clutch is slipping"], ["pin", "The PTO shear pin broke"], ["gear", "The gearbox is broken"], ["tires", "The tires are slipping"]],
    variants: [
      { id: "A", cause: "clutch", think: "clutch", part: "clutchCable",
        repair: { title: "Replace the clutch cable and set the free play", tip: "Engine off, park brake on. Set 25 mm of free play so the clutch can grab all the way.",
          steps: ["Engine off, park brake on", "Take the old cable off the pedal", "Take the old cable off the clutch arm", "Fit the new cable", "Set 25 mm of free play", "Test pull with the wagon"] },
        writeup: { part: "clutch", cond: "slipping", action: "adjusted it" },
        question: { outcome: "4.5", pic: "clutchPto", picOpts: { quiz: true }, q: "Where did that hot smell come from?", options: ["The slipping clutch rubs instead of grabbing. Rubbing makes heat.", "The engine was out of oil, so the metal parts got hot.", "The tires were spinning on the road and melting a little bit with every turn."],
          why: "When parts rub, friction changes motion energy into heat. A slipping clutch gets hot fast." } },
      { id: "B", cause: "pin", think: "pto", part: "shearPin",
        repair: { title: "Replace the shear pin", tip: "Engine off and PTO off before you touch the shaft. Use the right pin, never a bolt: it has to break.",
          steps: ["Turn off the PTO and the engine", "Take the key", "Knock out the broken pin pieces", "Line up the holes", "Fit the new shear pin and clip", "Start it and test the PTO"] },
        writeup: { part: "shear pin", cond: "broken", action: "replaced it" },
        question: { outcome: "3.4", pic: "shearRead", picOpts: { sheared: true }, q: "Why not just put a strong bolt in there?", options: ["The pin breaks on purpose when the blade hits something. A bolt wouldn't, so the gears would.", "A bolt would rust in there and seize the gears up.", "A bolt is heavier, so the mower shaft would turn slower and cut the grass badly."],
          why: "When the mower hits a rock, the torque jumps. The cheap pin breaks first so the expensive gearbox doesn't." } }
    ],
    words: { part: ["clutch", "shear pin"], cond: ["slipping"] }
  });

  /* ------------------------------------------------------------ spongy brakes */
  add({
    id: "spongyBrakes", title: "Brake pedal feels spongy", machine: "car", pay: 85, level: 2,
    customers: ["melanson", "pyke", "tobin"], sprites: ["carTeal", "carWhite", "carBlue"], picture: "brake",
    complaint: { air: "Since my cousin did my brakes, the pedal feels soft and goes way down.", leak: "The pedal sinks slowly to the floor, and there's a wet spot by my back tire." },
    tags: { think: "5.4", test: "5.4", diag: "5.4", repair: "5.4", writeup: "3.10" },
    think: {
      tip: "A soft pedal means the push isn't getting to the brakes. What carries the push?",
      options: [["fluid", "Brake fluid", true], ["lines", "Brake lines", true], ["caliper", "Calipers", true], ["pads", "Brake pads", "maybe"], ["battery", "Battery", false], ["spark", "Spark plugs", false]]
    },
    tests: [
      { id: "level", label: "Check the brake fluid level", min: 3, cheap: true, finds: ["leak"],
        says: { leak: "Below the MIN line.", _: "Right at the MAX line." },
        read: { pic: "dipRead", opts: { leak: { level: 0.1, what: "Brake fluid tank" }, _: { level: 0.85, what: "Brake fluid tank" } }, q: "Compare the fluid with the marks.",
          options: ["Full", "Low"], answer: { leak: 1, _: 0 } } },
      { id: "wheels", label: "Look at each wheel for wet spots", min: 10,
        says: { leak: "The back right caliper is wet with fluid.", _: "All four are dry." } },
      { id: "bleed", label: "Open a bleeder and watch the fluid", min: 10,
        says: { air: "Bubbles come out with the fluid.", _: "Clear fluid, no bubbles." } },
      { id: "pads", label: "Measure the pads", min: 15, says: "8 mm. Lots left." }
    ],
    testTip: "Brakes use fluid that can't be squeezed. Air can. Look for anything that lets fluid out or air in.",
    diagnose: [["air", "There's air in the brake lines"], ["leak", "A caliper is leaking"], ["pads", "The pads are worn"], ["battery", "The battery is low"]],
    variants: [
      { id: "A", cause: "air", think: "fluid", part: null,
        repair: { title: "Bleed the brakes", tip: "Start at the wheel farthest from the master cylinder. Never let the tank run dry, or you pull in more air.",
          steps: ["Fill the brake fluid tank", "Start at the back right wheel", "Helper pushes and holds the pedal", "Open the bleeder, then close it", "Repeat until no bubbles", "Do each wheel, then top up the tank", "Pump the pedal before you drive"] },
        writeup: { part: "brake fluid", cond: "full of air", action: "bled it" },
        question: { outcome: "5.4", pic: "brakeLines", picOpts: { air: true }, q: "Why does a little air make the pedal so soft?", options: ["Air squishes. Your push squeezes the air instead of moving the brakes.", "Air makes the fluid hot, and hot fluid gets thin.", "Air leaks out at the wheels and gets between the pads and the rotor, so they slip."],
          why: "Hydraulics work because liquid can't be squeezed. A bubble of air is a spring in the line." } },
      { id: "B", cause: "leak", think: "caliper", part: "caliperSeal", waste: { oil: 1 },
        repair: { title: "Rebuild the leaking caliper", tip: "Car on stands before the wheel comes off. Brake fluid eats paint: wipe spills right away.",
          steps: ["Lift the car and put it on stands", "Take off the wheel", "Clamp the brake hose", "Take off the caliper", "Put in the new seals", "Put it back and unclamp the hose", "Bleed the brakes and top up"] },
        writeup: { part: "caliper", cond: "leaking", action: "replaced it" },
        question: { outcome: "6.6", pic: "recycle", q: "What do you do with the old brake fluid?", options: ["Put it in the waste fluid drum for recycling. Never down a drain.", "Pour it on the gravel out back. It soaks in and goes away.", "Put the jug in the garbage with the lid on tight."],
          why: "Brake fluid poisons water and soil. It goes to a hazardous waste depot with the used oil." } }
    ],
    words: { part: ["caliper"] }
  });

  /* ------------------------------------------------------------ log splitter */
  add({
    id: "splitterWeak", site: "farmYard", title: "Log splitter won't split", machine: "splitter", thing: "log splitter", pay: 65, level: 3,
    customers: ["coldwell", "wade", "doucette"], picture: "splitter",
    complaint: { low: "The ram moves slow, then stalls halfway into a log. It whines.", hose: "It's pushing weak, and there's oil all over the trailer." },
    tags: { think: "5.4", test: "5.4", diag: "5.4", repair: "5.4", writeup: "3.10" },
    think: {
      tip: "The engine pushes oil, and the oil pushes the ram. Where could the oil be missing?",
      options: [["fluid", "Hydraulic fluid", true], ["hose", "Hoses", true], ["pump", "Pump", "maybe"], ["engine", "Engine", "maybe"], ["battery", "Battery", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "sight", label: "Check the fluid tank sight glass", min: 3, cheap: true, finds: ["low", "hose"],
        says: { low: "Below the low mark.", hose: "Below the low mark.", _: "" },
        read: { pic: "dipRead", opts: { _: { level: 0.12, what: "Hydraulic tank" } }, q: "Compare the fluid with the marks.",
          options: ["Full", "Low"], answer: 1 } },
      { id: "hoses", label: "Wipe the hoses clean, run it, and look", min: 10,
        says: { hose: "A fine spray of oil from a crack near a fitting.", _: "The hoses stay dry." } },
      { id: "gauge", label: "Put a pressure gauge on the pump", min: 20, finds: [],
        says: "2000 PSI. The spec is 2500 PSI." },
      { id: "engine", label: "Check the engine speed", min: 5, says: "It holds full speed." }
    ],
    testTip: "Low fluid: ask why it's low. Never feel for a hydraulic leak with your hand: use cardboard.",
    diagnose: [["low", "The fluid is just low"], ["hose", "A hose is leaking"], ["pump", "The pump is worn out"], ["engine", "The engine is weak"]],
    variants: [
      { id: "A", cause: "low", think: "fluid", part: "hydraulicOil", waste: { oil: 1 },
        repair: { title: "Top up the hydraulic fluid", tip: "Ram all the way in first, so the tank level reads right.",
          steps: ["Retract the ram all the way", "Turn off the engine", "Clean around the fill cap", "Fill to the full mark", "Run the ram in and out", "Check the level again"] },
        writeup: { part: "hydraulic fluid", cond: "low", action: "topped it up" },
        question: { outcome: "5.4", pic: "splitter", q: "How does a little engine split a big log?", options: ["The pump pushes oil on a big piston. The pressure adds up to a huge force.", "The engine has a second, bigger motor hidden inside.", "The wedge is so sharp that a small push from the engine is all it needs to go through."],
          why: "Pressure times area: a small pump pushing on a big piston makes a big force. That's hydraulics." } },
      { id: "B", cause: "hose", think: "hose", part: "hydraulicHose", waste: { oil: 1 },
        repair: { title: "Replace the leaking hose", tip: "Ram in, engine off, then move the lever back and forth to let off the pressure before you loosen anything.",
          steps: ["Retract the ram and turn off the engine", "Move the lever to let off the pressure", "Put a pan under the hose", "Unscrew the old hose", "Screw on the new hose", "Fill the tank and test for leaks with cardboard"] },
        writeup: { part: "hose", cond: "leaking", action: "replaced it" },
        question: { outcome: "6.6", pic: "recycle", q: "What about all the oil on the trailer?", options: ["Soak it up and take it with the used oil for recycling.", "Hose it into the ditch. The water thins it out so it's safe for the plants and fish.", "Leave it in the sun. Oil dries up like water does."],
          why: "Hydraulic oil hurts water and soil. Clean it up and send it with the used oil." } }
    ],
    words: { part: ["hydraulic fluid", "hose"] }
  });

  /* ------------------------------------------------------------ the garage's own hoist */
  add({
    id: "shopHoist", title: "The shop hoist won't go up", machine: "shop", thing: "hoist", pay: 40, level: 1,
    customers: ["shop"], picture: "lift",
    complaint: { low: "The hoist hums but it stops a little way up. We've got cars waiting. Can you sort it out?", breaker: "I push the UP button and nothing happens at all. No hum. Can you sort it out?" },
    tags: { think: "5.4", test: "1.2", diag: "5.4", repair: "5.4", writeup: "3.10" },
    think: {
      tip: "The motor turns the pump, and the pump pushes fluid. Hum or no hum tells you a lot.",
      options: [["fluid", "Hydraulic fluid", true], ["power", "Power to the motor", true], ["pump", "Pump", "maybe"], ["cylinder", "Cylinder", "maybe"], ["tires", "Tires", false], ["spark", "Spark", false]]
    },
    tests: [
      { id: "tank", label: "Check the fluid in the hoist tank", min: 3, cheap: true,
        says: { low: "Below the low mark. There's a drip under the cylinder seal.", _: "At the full mark." } },
      { id: "panel", label: "Look at the breaker panel", min: 3, cheap: true,
        says: { breaker: "The hoist breaker is in the middle position: it tripped.", _: "All the breakers are on." } },
      { id: "volts", label: "Multimeter on the motor wires (power on)", min: 10,
        says: { breaker: "0 volts.", _: "240 volts." } },
      { id: "cyl", label: "Take the cylinder apart", min: 60, says: "Hard to tell much. The seals look tired." , finds: [] }
    ],
    testTip: "Safety: nobody under the hoist while you test. Check the easy things first.",
    diagnose: [["low", "The fluid is low"], ["breaker", "The breaker tripped"], ["pump", "The pump is broken"], ["cylinder", "The cylinder is broken"]],
    variants: [
      { id: "A", cause: "low", think: "fluid", part: "hydraulicOil", waste: { oil: 1 },
        repair: { title: "Top up the hoist fluid", tip: "Lower the hoist all the way first. Note the drip at the seal for the boss.",
          steps: ["Lower the hoist all the way down", "Turn off the power", "Clean around the fill cap", "Fill to the full mark", "Turn the power on and lift with no car", "Check for leaks at the top"] },
        writeup: { part: "hydraulic fluid", cond: "low", action: "topped it up" },
        question: { outcome: "5.4", pic: "lift", q: "The pump is small. How can it lift a whole car?", options: ["The pump pushes fluid on a big piston. The pressure makes enough force to lift a car.", "The car is lighter with the engine off and the tank empty.", "A motor hidden in the post winds up a steel rope, like a crane does on a job site."],
          why: "Hydraulics multiply force: a small push on a small area becomes a big force on a big area." } },
      { id: "B", cause: "breaker", think: "power", part: null,
        repair: { title: "Reset the breaker", tip: "A breaker trips for a reason. Find out why before you reset it, or it'll trip again.",
          steps: ["Lower the hoist and clear the bay", "Unplug the air compressor that shares the circuit", "Turn the breaker all the way off", "Then turn it back on", "Lift with no car", "Run the compressor on its own circuit"] },
        writeup: { part: "breaker", cond: "tripped", action: "reset it" },
        question: { outcome: "1.1", pic: "breakerLoad", picOpts: { quiz: true }, q: "Why did the breaker trip?", options: ["The hoist and compressor ran at once. Too much current, so the breaker cut it to save the wires.", "Breakers trip on their own after the shop has been open all day, to give the wires a rest.", "The voltage got too low, and low voltage makes the breaker open."],
          why: "More things running means more current. The breaker opens the circuit before the wires get hot enough to start a fire." } }
    ],
    words: { part: ["breaker"], cond: ["tripped"], action: ["reset it"] }
  });
})();
