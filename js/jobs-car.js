window.FRG = window.FRG || {};

/**
 * Car and truck jobs (Phase 5): headlight out, no crank, battery light, overheating, misfire, service check,
 * diesel cold start. Shorthand as in jobs-data.js (FRG.JobData.add). Draft content for the teacher to review.
 */
(function () {
  const add = FRG.JobData.add;
  const CARS = ["carBlue", "carRed", "carWhite", "carTeal", "hatchSilver", "vanMaroon", "wagonGreen", "carNavy", "hatchOrange"];

  /* ------------------------------------------------------------ headlight out */
  add({
    id: "lightOut", title: "Headlight is out", machine: "car", pay: 35, level: 0,
    customers: ["pyke", "rosie", "dot"], sprites: CARS, picture: "lightCircuit",
    complaint: { bulb: "My left headlight is out. The right one works fine.", fuse: "Both headlights went out at once on the way home. It was scary." },
    tags: { think: "1.2", test: "1.28", diag: "1.2", repair: "1.2", writeup: "1.2" },
    think: {
      tip: "A bulb only lights with a complete circuit: battery, fuse, switch, bulb, and back to ground. One light out, or both?",
      options: [["bulb", "Bulb", true], ["fuse", "Fuse", true], ["switch", "Headlight switch", "maybe"], ["battery", "Battery", "maybe"], ["fuel", "Fuel", false], ["brakes", "Brakes", false]]
    },
    tests: [
      { id: "fuse", label: "Pull the headlight fuse and look", min: 5, cheap: true, finds: ["fuse"],
        says: { fuse: "The metal strip inside is melted in the middle.", _: "The metal strip is whole." },
        read: { pic: "fuseRead", opts: { fuse: { blown: true }, _: { blown: false } }, q: "Compare it with the good fuse.",
          options: ["It's good", "It's blown"], answer: { fuse: 1, _: 0 } } },
      { id: "bulb", label: "Take out the bulb and look at it", min: 10, finds: ["bulb"],
        says: { bulb: "The thin wire inside is broken in two.", _: "The thin wire is whole." },
        read: { pic: "bulbRead", opts: { bulb: { broken: true }, _: { broken: false } }, q: "Compare it with the good bulb.",
          options: ["It's good", "The wire inside is broken"], answer: { bulb: 1, _: 0 } } },
      { id: "volts", label: "Multimeter at the bulb plug, lights on", min: 5,
        says: { fuse: "0 volts at the plug.", _: "12.4 volts at the plug." }, finds: [] },
      { id: "battery", label: "Test the battery", min: 5, says: "12.6 volts. Full." }
    ],
    testTip: "If one light is out, look at that bulb. If both went out at once, look at what they share.",
    diagnose: [["bulb", "The bulb burned out"], ["fuse", "The fuse blew"], ["switch", "The switch is broken"], ["battery", "The battery is dead"]],
    variants: [
      { id: "A", cause: "bulb", part: "bulb", waste: { scrap: 1 },
        repair: { title: "Replace the headlight bulb", tip: "Lights off. Don't touch the glass of a new bulb: skin oil makes hot spots and it burns out early.",
          steps: ["Turn the lights off", "Unplug the bulb", "Twist out the old bulb", "Hold the new bulb by its base", "Twist it in and plug it in", "Test the lights"] },
        writeup: { part: "bulb", cond: "burned out", action: "replaced it" },
        question: { outcome: "1.2", pic: "bulbRead", picOpts: { broken: true }, q: "The battery is fine. Why doesn't the bulb light?", options: ["The thin wire inside broke. That opens the circuit, so no current can flow.", "The bulb ran out of light. Bulbs only hold so much.", "The battery is fine, but its power doesn't reach the left side of the car."],
          why: "Current needs a complete loop. A broken filament is a gap in the loop: an open circuit." } },
      { id: "B", cause: "fuse", part: "fuse",
        repair: { title: "Replace the fuse", tip: "Use the same amp number. A bigger fuse won't protect the wires.",
          steps: ["Turn the key and lights off", "Find the headlight fuse on the chart", "Pull it with the fuse puller", "Check the amp number", "Push in a new fuse with the same number", "Test both lights"] },
        writeup: { part: "fuse", cond: "blown", action: "replaced it" },
        question: { outcome: "1.1", pic: "fuseRead", picOpts: { blown: true }, q: "Why did the fuse blow?", options: ["Too much current flowed. It melted on purpose to save the wires.", "Fuses wear out every year, so it was time for a new one.", "The fuse ran out of the electricity stored in it, so the light went dark too."],
          why: "A fuse is a weak link. If the current gets too high, it melts and opens the circuit before the wires overheat." } }
    ],
    words: { part: ["bulb"], cond: ["burned out", "blown"] }
  });

  /* ------------------------------------------------------------ no crank, battery good */
  add({
    id: "noCrank", title: "Car won't crank, battery is good", machine: "car", pay: 70, level: 2,
    customers: ["hiltz", "tobin", "doucette"], sprites: CARS, picture: "startCircuit",
    complaint: { relay: "I turn the key and nothing. The lights and the radio work, so it's not the battery.", ground: "It cranks slow, or not at all. The battery's brand new." },
    tags: { think: "1.27", test: "1.28", diag: "1.2", repair: "1.2", writeup: "3.10" },
    think: {
      tip: "The battery is good. The key sends a small current to a relay, and the relay sends big current to the starter. Then it all comes back through the ground.",
      options: [["relay", "Starter relay", true], ["ground", "Ground strap", true], ["starter", "Starter", "maybe"], ["battery", "Battery", "maybe"], ["fuel", "Fuel", false], ["spark", "Spark", false]]
    },
    tests: [
      { id: "battery", label: "Test the battery voltage", min: 5, says: "12.6 volts. Full.", finds: [] },
      { id: "click", label: "Listen at the relay while a helper turns the key", min: 5, cheap: true,
        says: { relay: "No click from the relay.", _: "The relay clicks." } },
      { id: "swap", label: "Swap the starter relay with the horn relay", min: 5, cheap: true,
        says: { relay: "Now it cranks! And the horn doesn't work.", _: "No change." } },
      { id: "drop", label: "Multimeter: volts across the ground strap while cranking", min: 10,
        says: { ground: "1.8 volts across the strap. It should be under 0.3.", _: "0.1 volts. Good." } },
      { id: "starter", label: "Remove and bench-test the starter", min: 40, says: "It spins fine on the bench." }
    ],
    testTip: "Swapping a matching relay is a quick test. Pulling the starter is a long one.",
    diagnose: [["relay", "The starter relay is bad"], ["ground", "The ground strap is corroded"], ["starter", "The starter is broken"], ["battery", "The battery is dead"]],
    variants: [
      { id: "A", cause: "relay", part: "relay",
        repair: { title: "Replace the starter relay", tip: "Key off. Line the pins up and push it straight in.",
          steps: ["Turn the key off", "Open the fuse box", "Pull out the old relay", "Line up the new relay's pins", "Push it in all the way", "Put the horn relay back", "Start the car"] },
        writeup: { part: "relay", cond: "broken", action: "replaced it" },
        question: { outcome: "1.27", pic: "startCircuit", picOpts: { quiz: true }, q: "Why use a relay? Why not wire the key right to the starter?", options: ["The starter needs huge current. A tiny current from the key switches it.", "A relay makes the battery last longer by slowing the current down on its way to the starter.", "The key switch is plastic, so no electricity can go through it."],
          why: "A small switch controls big power: the key's small current closes the relay, and the relay carries the big starter current." } },
      { id: "B", cause: "ground", part: "groundStrap", waste: { scrap: 1 },
        repair: { title: "Replace the ground strap", tip: "Negative battery cable off first. Clean the bolt spots to bare metal.",
          steps: ["Take the negative battery cable off", "Unbolt the old ground strap", "Clean both spots to bare metal", "Bolt on the new strap", "Put the negative cable back on", "Start the car"] },
        writeup: { part: "ground strap", cond: "corroded", action: "replaced it" },
        question: { outcome: "1.2", pic: "startCircuit", picOpts: { quiz: true }, q: "The wire on the + side is fine. Why does the ground strap matter?", options: ["Current has to get back to the battery. A bad ground breaks the circuit.", "The ground strap keeps the car safe if lightning hits it.", "The ground strap only matters for the radio and the lights, not for starting the engine."],
          why: "Every circuit is a loop. The car's metal body and the ground strap are the return path to the battery." } }
    ],
    words: { part: ["relay", "ground strap"] }
  });

  /* ------------------------------------------------------------ battery light on */
  add({
    id: "batteryLight", title: "Battery light is on", machine: "car", pay: 75, level: 2,
    customers: ["melanson", "pyke", "rosie"], sprites: CARS, picture: "charging",
    complaint: { alt: "The battery light came on, and now the car died twice. I got a jump both times.", belt: "The battery light is on and there was a loud squeal when I started it this morning." },
    tags: { think: "1.1", test: "1.28", diag: "1.1", repair: "1.1", writeup: "3.10" },
    think: {
      tip: "The battery light means the battery isn't being charged. What charges it, and what turns that?",
      options: [["alternator", "Alternator", true], ["belt", "Belt", true], ["battery", "Battery", "maybe"], ["cables", "Cables", "maybe"], ["fuel", "Fuel", false], ["brakes", "Brakes", false]]
    },
    tests: [
      { id: "run", label: "Multimeter on the battery, engine running", min: 5,
        says: { _: "12.1 volts with the engine running." }, finds: [],
        read: { pic: "chargeRead", opts: { _: { v: 12.1 } }, q: "Use the chart. Is it charging?",
          options: ["Yes, it's charging", "No, it's not charging", "It's charging too much"], answer: 1 } },
      { id: "belt", label: "Look at the belt", min: 5, cheap: true, finds: ["belt"],
        says: { belt: "Deep cracks across the ribs, and it slips on the alternator pulley.", _: "Tight, with no cracks." },
        read: { pic: "beltRead", opts: { belt: { cracked: true }, _: { cracked: false } }, q: "Compare it with the good belt.",
          options: ["It's good", "It's cracked"], answer: { belt: 1, _: 0 } } },
      { id: "bench", label: "Bench-test the alternator at Bayside Parts", min: 30,
        says: { alt: "It fails: it puts out almost nothing.", _: "It passes." } },
      { id: "battery", label: "Load-test the battery", min: 10, says: "It holds up fine once it's charged." }
    ],
    testTip: "A meter on the running engine tells you if it's charging. Then find out why not.",
    diagnose: [["alt", "The alternator is bad"], ["belt", "The belt is worn and slipping"], ["battery", "The battery is bad"], ["cables", "A cable is loose"]],
    variants: [
      { id: "A", cause: "alt", think: "alternator", part: "alternator", waste: { scrap: 1 },
        repair: { title: "Replace the alternator", tip: "Negative cable off first. The big wire on the back is always live.",
          steps: ["Take the negative battery cable off", "Release the belt tension", "Unplug and unbolt the old alternator", "Bolt in the new alternator", "Put the belt on and set the tension", "Negative cable on", "Check for 13.8 to 14.7 volts running"] },
        writeup: { part: "alternator", cond: "broken", action: "replaced it" },
        question: { outcome: "4.4", pic: "charging", picOpts: { quiz: true }, q: "What does the alternator do?", options: ["The engine turns it, and it makes electricity to charge the battery.", "It stores extra gas and feeds it to the engine.", "It blows air on the battery to keep it cool, so the battery lasts more years."],
          why: "An alternator changes motion (mechanical energy) into electrical energy, like a small generator." } },
      { id: "B", cause: "belt", think: "belt", part: "serpBelt", waste: { scrap: 1 },
        repair: { title: "Replace the belt", tip: "Draw the belt path first. Every pulley, every rib lined up.",
          steps: ["Engine off, key out", "Draw the belt path", "Release the tensioner and take off the old belt", "Route the new belt on every pulley", "Let the tensioner back", "Check for 13.8 to 14.7 volts running"] },
        writeup: { part: "belt", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.14", pic: "beltRead", picOpts: { cracked: true }, q: "How can a belt stop the battery from charging?", options: ["The belt turns the alternator. If it slips, it spins too slow to make power.", "The belt carries electricity from the engine to the battery.", "The belt holds the battery in place, so it can't shake loose and touch the cables."],
          why: "Belts and pulleys move turning power from the engine to other parts, like the alternator and water pump." } }
    ],
    words: { part: ["alternator"] }
  });

  /* ------------------------------------------------------------ overheating */
  add({
    id: "overheat", title: "Car is overheating", machine: "car", pay: 80, level: 2,
    customers: ["tobin", "hiltz", "melanson"], sprites: CARS, picture: "cooling",
    complaint: { coolant: "The temperature needle goes up into the red. I smell something sweet.", thermostat: "The needle climbs into the red after ten minutes, and the heater blows cold air." },
    tags: { think: "5.2", test: "5.2", diag: "5.2", repair: "5.2", writeup: "3.10" },
    think: {
      tip: "The cooling system moves heat from the engine to the radiator. What stops the heat from moving?",
      options: [["coolant", "Coolant", true], ["thermostat", "Thermostat", true], ["pump", "Water pump", "maybe"], ["radiator", "Radiator", "maybe"], ["battery", "Battery", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "tank", label: "Check the coolant in the overflow tank (engine cold)", min: 5, cheap: true, finds: ["coolant"],
        says: { coolant: "Below the MIN line. There's a green crust on a hose clamp.", _: "Between MIN and MAX." },
        read: { pic: "coolantRead", opts: { coolant: { level: 0.15 }, _: { level: 0.6 } }, q: "Compare it with the marks.",
          options: ["Between MIN and MAX", "Below MIN", "Above MAX"], answer: { coolant: 1, _: 0 } } },
      { id: "hoses", label: "Warm it up: check the top and bottom hose temperature", min: 15, finds: ["thermostat"],
        says: { thermostat: "Top hose 110 C, bottom hose 30 C.", _: "Top hose 95 C, bottom hose 80 C." },
        read: { pic: "hoseTemp", opts: { thermostat: { top: 110, bottom: 30 }, _: { top: 95, bottom: 80 } }, q: "Is hot coolant getting through the radiator?",
          options: ["Yes: both hoses are hot", "No: the bottom hose stays cold"], answer: { thermostat: 1, _: 0 } } },
      { id: "fan", label: "Watch the fan", min: 5, cheap: true, says: "It comes on when the engine gets hot." },
      { id: "pump", label: "Check the water pump for leaks and play", min: 10, says: "Tight and dry." }
    ],
    testTip: "Never open a hot radiator cap: the coolant can boil out and burn you. Check the tank cold.",
    diagnose: [["coolant", "The coolant is low"], ["thermostat", "The thermostat is stuck shut"], ["pump", "The water pump is bad"], ["fan", "The fan doesn't work"]],
    variants: [
      { id: "A", cause: "coolant", think: "coolant", part: "coolant",
        repair: { title: "Fix the leak and top up the coolant", tip: "Engine cold only. Coolant is sweet but poison: wipe up every drop so pets don't drink it.",
          steps: ["Let the engine cool", "Tighten the leaking hose clamp", "Open the overflow tank cap", "Fill to between MIN and MAX", "Run the engine with the heater on", "Check for leaks and top up"] },
        writeup: { part: "coolant", cond: "low", action: "topped it up" },
        question: { outcome: "5.2", pic: "coolantRead", picOpts: { level: 0.12 }, q: "Why does low coolant make it overheat?", options: ["Coolant carries heat to the radiator. With less of it, the heat stays in.", "Coolant is a fuel. With less of it, the engine runs lean and hot.", "Coolant mixes with the oil to keep it thick, so it can't protect the engine when it's low."],
          why: "The cooling system moves heat to where the air can take it away: the radiator." } },
      { id: "B", cause: "thermostat", think: "thermostat", part: "thermostat", waste: { scrap: 1 },
        repair: { title: "Replace the thermostat", tip: "Engine cold. Catch the coolant in a pan. The spring side faces the engine.",
          steps: ["Let the engine cool", "Drain some coolant into a pan", "Unbolt the thermostat housing", "Take out the old thermostat", "Put in the new one, spring toward the engine, with a new gasket", "Refill the coolant", "Warm it up and feel both hoses"] },
        writeup: { part: "thermostat", cond: "stuck", action: "replaced it" },
        question: { outcome: "5.2", pic: "cooling", picOpts: { quiz: true }, q: "Why have a thermostat at all?", options: ["It stays shut until the engine is warm, then opens to the radiator. Warm fast, never too hot.", "It keeps the heater cold in summer so the cab stays cool.", "It stores extra coolant inside it for when the engine runs low, and lets it out a bit at a time."],
          why: "A thermostat is a valve that opens with heat. It keeps the engine at the right temperature." } }
    ],
    words: { part: ["thermostat"] }
  });

  /* ------------------------------------------------------------ misfire */
  add({
    id: "misfire", title: "Engine shakes and the check engine light flashes", machine: "car", pay: 70, level: 2,
    customers: ["pyke", "hiltz", "wade"], sprites: CARS, picture: "ignition",
    complaint: { wire: "It shakes at stoplights and the check engine light blinks. The wires are the old ones.", plug: "It stumbles when I speed up, and the engine light blinks. It's never had a tune-up." },
    tags: { think: "3.10", test: "1.28", diag: "3.10", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "One cylinder isn't firing. Each one needs a spark at the right time. Follow the spark from the coil.",
      options: [["wire", "Plug wire", true], ["plug", "Spark plug", true], ["coil", "Coil", "maybe"], ["fuel", "Fuel", "maybe"], ["brakes", "Brakes", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "scan", label: "Scan tool: read the code", min: 5, cheap: true, finds: [], says: "Code P0303: cylinder 3 misfire." },
      { id: "ohm", label: "Multimeter: resistance of the cylinder 3 plug wire", min: 10, finds: ["wire"],
        says: { wire: "OL on the meter: no path through the wire.", _: "6.2 k ohms." },
        read: { pic: "ohmRead", opts: { wire: { ohms: null }, _: { ohms: 6200 } }, q: "Compare it with the spec.",
          options: ["In spec", "Open: broken inside"], answer: { wire: 1, _: 0 } } },
      { id: "plug", label: "Pull the cylinder 3 spark plug", min: 10, finds: ["plug"],
        says: { plug: "The tip is black with soot, and the gap is 1.6 mm.", _: "Light tan, and gapped right." },
        read: { pic: "plugRead", opts: { plug: { fouled: true }, _: { fouled: false } }, q: "Compare the tip with the chart.",
          options: ["Normal", "Fouled", "Oily"], answer: { plug: 1, _: 0 } } },
      { id: "fuel", label: "Fuel pressure test", min: 20, says: "In spec." }
    ],
    testTip: "The code tells you which cylinder. Test that cylinder's wire and plug.",
    diagnose: [["wire", "The plug wire is broken inside"], ["plug", "The spark plug is fouled"], ["coil", "The coil is bad"], ["fuel", "Low fuel pressure"]],
    variants: [
      { id: "A", cause: "wire", think: "wire", part: "plugWire", waste: { scrap: 1 },
        repair: { title: "Replace the plug wire", tip: "Engine off. Change one wire at a time so the firing order stays right. Twist the boot, don't yank the wire.",
          steps: ["Turn the engine off", "Twist and pull the boot off the plug", "Unclip the wire from the coil", "Fit the new wire at the coil", "Push the boot on until it clicks", "Clear the code and test drive"] },
        writeup: { part: "plug wire", cond: "broken", action: "replaced it" },
        question: { outcome: "1.1", pic: "ohmRead", picOpts: { ohms: null }, q: "The meter said OL. What does that mean?", options: ["Open line: the wire is broken inside, so no current gets through.", "Overloaded: too much current is going through the wire for the meter to read it.", "Old Lightbulb: the meter thinks it's testing a bulb."],
          why: "OL means the path is open. With no path, the high voltage can't reach the plug, so that cylinder doesn't fire." } },
      { id: "B", cause: "plug", think: "plug", part: "carPlug",
        repair: { type: "gap", target: 1.0, title: "Gap the new spark plug to 1.0 mm", tip: "Car plugs are gapped wider than mower plugs. Check the spec: this one is 1.0 mm." },
        writeup: { part: "spark plug", cond: "fouled", action: "replaced it" },
        question: { outcome: "4.5", pic: "deadCylinder", q: "Why does a bad plug make the car shake?", options: ["That cylinder doesn't burn its fuel, so it doesn't push. The push is uneven.", "The bad plug is too heavy, so the engine is out of balance.", "The bad plug sends a shock through the frame down to the wheels, and they shake."],
          why: "Each cylinder turns fuel into heat and push. One missing push makes the engine run lumpy, and the unburnt fuel is wasted." } }
    ],
    words: { part: ["plug wire"] }
  });

  /* ------------------------------------------------------------ service check */
  add({
    id: "serviceCheck", title: "Service check before a long trip", machine: "car", pay: 60, level: 1,
    customers: ["melanson", "rosie", "tobin"], sprites: CARS, picture: "service",
    complaint: { oil: "I'm driving to Halifax next week. Can you give it a once-over?", timing: "We bought this car used. Can you check it over? It has 160 000 km on it." },
    tags: { think: "3.10", test: "3.10", diag: "3.10", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "A service check: look at the fluids and the parts that wear out by time or kilometres.",
      options: [["oil", "Engine oil", true], ["timing", "Timing belt", true], ["coolant", "Coolant", "maybe"], ["tires", "Tires", "maybe"], ["spark", "Spark", false], ["fuse", "Fuses", false]]
    },
    tests: [
      { id: "dip", label: "Pull the dipstick", min: 3, cheap: true, finds: ["oil"],
        says: { oil: "Just at the ADD mark, and black as tar.", _: "Near FULL, and a light brown colour." },
        read: { pic: "dipRead", opts: { oil: { level: 0.2, dark: true, what: "Engine oil" }, _: { level: 0.75, what: "Engine oil" } }, q: "Look at the level and the colour.",
          options: ["Good level and clean", "Low and dirty", "Too full"], answer: { oil: 1, _: 0 } } },
      { id: "records", label: "Read the service sticker and records", min: 5, cheap: true,
        says: { timing: "No record of a timing belt. The book says change it at 150 000 km.", _: "Timing belt changed at 140 000 km. It has 152 000 now." } },
      { id: "tires", label: "Check the tire tread and pressure", min: 10, says: "Good tread. Pressure set to the door sticker." },
      { id: "coolant", label: "Check the coolant", min: 3, cheap: true, says: "Full and clean." }
    ],
    testTip: "Fluids first, then the records. Some parts wear by time, not by how they look.",
    diagnose: [["oil", "The oil is low and dirty"], ["timing", "The timing belt is overdue"], ["tires", "The tires are worn"], ["coolant", "The coolant is low"]],
    variants: [
      { id: "A", cause: "oil", think: "oil", part: "engineOil", waste: { oil: 1 },
        repair: { title: "Change the oil and filter", tip: "Warm oil drains better. Put a little oil on the new filter's rubber ring. Hand-tight only.",
          steps: ["Warm the engine a little, then turn it off", "Lift the car and put it on stands", "Drain the old oil into the pan", "Put the drain plug back in", "Change the filter", "Fill with new oil and check the dipstick", "Put the old oil in the recycling drum"] },
        writeup: { part: "oil", cond: "dirty", action: "changed it" },
        question: { outcome: "5.6", pic: "dipRead", picOpts: { level: 0.75, dark: true, what: "Engine oil" }, q: "Why change oil that's still in there?", options: ["Old oil gets dirty and thin, so it stops protecting the parts.", "Oil gets used up. The level drops, so you add new oil.", "New oil makes the car faster, so it uses less gas and you save money at the pump."],
          why: "Oil keeps a film between moving parts to cut friction. Dirty, worn-out oil can't do that job well." } },
      { id: "B", cause: "timing", think: "timing", part: "timingBelt", waste: { scrap: 1 },
        repair: { title: "Replace the timing belt", tip: "Line up the timing marks before the old belt comes off, and check them again before you start it.",
          steps: ["Negative battery cable off", "Take off the timing cover", "Turn the engine until the marks line up", "Release the tensioner and take off the old belt", "Put on the new belt with the marks still lined up", "Set the tension and turn it by hand twice", "Check the marks, then put it back together"] },
        writeup: { part: "timing belt", cond: "worn out", action: "replaced it" },
        question: { outcome: "3.12", pic: "timingBelt", q: "What does the timing belt do?", options: ["It turns the camshaft, so the valves open at the right time.", "It turns the wheels when the car is in gear.", "It turns the alternator so the battery stays charged up while you drive around."],
          why: "The valves must open and close in step with the piston: intake, compression, power, exhaust. The belt keeps them in time." } }
    ],
    words: { part: ["timing belt"], cond: ["dirty"], action: ["changed it"] }
  });

  /* ------------------------------------------------------------ diesel won't start cold */
  add({
    id: "dieselCold", title: "Diesel truck won't start on cold mornings", machine: "car", thing: "truck", pay: 85, level: 3,
    customers: ["doucette", "coldwell", "wade"], sprites: ["truckYellow"], picture: "glow",
    complaint: { glow: "On cold mornings it cranks and cranks and blows white smoke. Once it's warm, it starts fine.", oil: "When it's minus twenty it turns over so slow. It sounds like it's stuck in mud." },
    tags: { think: "3.12", test: "3.12", diag: "3.12", repair: "3.12", writeup: "3.10" },
    think: {
      tip: "A diesel has no spark. It lights its fuel by squeezing air until it's hot. What helps when the engine is cold?",
      options: [["glow", "Glow plugs", true], ["oil", "Engine oil", true], ["battery", "Battery", "maybe"], ["fuel", "Fuel", "maybe"], ["spark", "Spark plugs", false], ["choke", "Choke", false]]
    },
    tests: [
      { id: "ohm", label: "Multimeter: resistance of each glow plug", min: 15,
        says: { glow: "Three read 1 ohm. Number 2 reads OL.", _: "All four read about 1 ohm." } },
      { id: "speed", label: "Watch the cranking speed on a cold morning", min: 10, cheap: true,
        says: { oil: "It cranks very slowly.", _: "It cranks at a normal speed." } },
      { id: "oil", label: "Check the oil on the dipstick and the service sticker", min: 5, cheap: true,
        says: { oil: "Thick and slow to drip. The sticker says 15W-40.", _: "Thin and runny when cold. The sticker says 0W-40." } },
      { id: "battery", label: "Load-test the batteries", min: 10, says: "Both pass." }
    ],
    testTip: "Glow plugs are tested with ohms, power off. A broken one reads OL.",
    diagnose: [["glow", "A glow plug is burned out"], ["oil", "The oil is too thick for winter"], ["battery", "The batteries are weak"], ["spark", "A spark plug is fouled"]],
    variants: [
      { id: "A", cause: "glow", part: "glowPlug",
        repair: { title: "Replace the glow plug", tip: "Engine cold. Glow plugs are thin: use a deep socket and turn gently so it doesn't snap.",
          steps: ["Negative battery cable off", "Unplug the glow plug wire", "Unscrew the old glow plug gently", "Put a little anti-seize on the new one", "Screw it in by hand, then snug it", "Plug the wire back and reconnect the battery"] },
        writeup: { part: "glow plug", cond: "burned out", action: "replaced it" },
        question: { outcome: "3.12", pic: "glow", picOpts: { quiz: true }, q: "Why does a diesel need glow plugs but no spark plugs?", options: ["Squeezed air gets hot enough to light diesel. A cold engine steals that heat; the glow plug adds some.", "Glow plugs make sparks, just smaller ones than spark plugs.", "Glow plugs warm up the cab for the driver on cold days, so the windows don't frost over before the engine is warm."],
          why: "A diesel lights its fuel with the heat of compression. Cold metal soaks up that heat; the glow plug helps until it's warm." } },
      { id: "B", cause: "oil", part: "winterOil", waste: { oil: 1 },
        repair: { title: "Change to winter oil", tip: "Drain it warm. 0W oil stays thin in the cold so the engine can turn over.",
          steps: ["Warm the engine, then turn it off", "Drain the old oil into the pan", "Change the filter", "Fill with 0W-40", "Check the level on the dipstick", "Put the old oil in the recycling drum"] },
        writeup: { part: "oil", cond: "too thick", action: "changed it" },
        question: { outcome: "5.5", pic: "oilCold", picOpts: { quiz: true }, q: "What does the 0W in 0W-40 mean?", options: ["A winter rating: the lower it is, the thinner it stays in the cold.", "It has zero weight, so it's the lightest oil you can buy.", "It's only for days when it's exactly zero degrees, and you change it when it warms up."],
          why: "Cold makes oil thick. Thick oil is hard to push, so the engine cranks slowly. Winter oil stays thinner when cold." } }
    ],
    words: { part: ["glow plug"], cond: ["burned out", "too thick"], action: ["changed it"] }
  });
})();
