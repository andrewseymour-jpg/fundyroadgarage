window.FRG = window.FRG || {};

/**
 * FRG.Blocks: the training-block questions at the trades college, one bank per level.
 * Each question has a blueprint picture (pic + picOpts) or a hands-on explorer (explore), so it can be answered
 * by looking, not only by reading. pick(level, seed) gives 5 mixed questions from that level's bank (plus a couple
 * from the level before, so old skills come back). Draft content for the teacher to review.
 */
FRG.Blocks = (function () {
  const Q = (outcome, pic, q, options, why, picOpts) => ({ outcome, pic, picOpts, q, options, answer: 0, why });
  const BANKS = {
    // Helper -> Apprentice Level 1: what an engine needs, brakes, batteries
    1: [
      Q("3.11", "mower", "An engine needs three things to run. Which three?", ["Fuel, air and a spark", "Oil, water and a battery", "Gas, tires and a key"], "Fuel and air burn when the spark lights them."),
      Q("3.12", "fourStroke", "What are the four strokes of an engine, in order?", ["Intake, compression, power, exhaust", "Power, intake, exhaust, compression", "Spark, fuel, air, smoke"], "Suck in, squeeze, bang, blow out.", { quiz: true }),
      Q("4.5", "airPump", "In an engine, the fuel's energy changes into...", ["Heat, then motion", "Light, then sound", "Electricity, then oil"], "Burning makes heat; hot gas pushes the piston: motion."),
      Q("5.4", "brake", "Why do brakes use fluid in the lines?", ["Fluid can't be squeezed, so it passes the push along", "Fluid flows past the brakes to keep them cool when you stop hard", "Fluid fills the gaps so the brakes stay quiet"], "Liquid doesn't squash, so a push at one end comes out the other."),
      Q("1.28", "meter", "To measure a car battery's voltage, set the multimeter to...", ["V DC", "A (amps)", "OHM"], "A battery makes direct current. Volts DC, red on +, black on -.", { dial: "V DC", red: "pos", black: "neg", reading: "12.6" }),
      Q("1.28", "voltRead", "Use the chart. This battery reads 11.6 volts. It is...", ["Flat (empty)", "Full and ready to go", "About half full"], "12.6 V is full. Below about 12 V, the battery is flat.", { v: 11.6 }),
      Q("1.2", "lightCircuit", "A bulb only lights when...", ["There is a complete loop from + back to -", "The wire touches the + side, where the power is", "The battery is turned so + points at the bulb"], "Current needs a complete circuit."),
      Q("3.11", "gap", "The feeler gauge won't fit in the plug gap. What do you do?", ["Pry the side electrode open a little", "Tap it closed", "Use a thinner gauge and call it good"], "Too tight: open it up until the gauge slides with a light drag.", { mm: 0.6 }),
      Q("6.6", "recycle", "Where does an old car battery go?", ["Back to the parts store or a depot for recycling", "In the garbage, with the lid taped shut", "Buried in the back yard, far away from any water"], "Batteries have lead and acid. Almost all of a car battery can be recycled.", { quiz: true })
    ],
    // Level 1 -> 2: gears, belts and chains, oil, small engines at work
    2: [
      Q("3.14", "plowGear", "A small gear turns a big gear. The big gear turns...", ["Slower, but with more force", "Faster, and with more force", "At the same speed, with less force"], "Trade speed for force: that's how low gears climb hills."),
      Q("3.14", "beltDrive", "Why does a worn belt squeal?", ["It slips on the pulley instead of gripping", "It's too new and still stiff from the box", "The pulley is too cold to turn easily"], "A belt only carries power when it grips. Slipping makes heat and noise."),
      Q("3.14", "chainRead", "Read the ruler. The chain slack is 60 mm. The spec is 25 to 35 mm. It's...", ["Too loose", "In spec", "Too tight"], "60 mm is far past 35 mm. A loose chain can jump off.", { mm: 60 }),
      Q("3.4", "chainDrive", "Why is the rear sprocket bigger than the front one?", ["The wheel turns slower but with more torque", "It makes the wheel spin faster than the engine", "So the chain is longer and lasts more seasons"], "Small driving big gives more torque: the twisting force to get moving."),
      Q("5.6", "dipRead", "What does engine oil do?", ["Cuts friction so parts don't wear out", "Mixes in so the fuel burns hotter", "Keeps the battery charged up overnight"], "Less friction means less wear and less wasted energy.", { level: 0.75, what: "Engine oil" }),
      Q("3.12", "twoStroke", "A chainsaw is a two-stroke. Where does its oil go?", ["Mixed in with the gas", "In an oil pan at the bottom", "It doesn't use oil"], "Two-strokes run on a gas and oil mix, like 50:1."),
      Q("3.12", "mixRead", "A 50:1 mix means 50 parts gas to 1 part oil. How much oil for 1 litre (1000 mL) of gas?", ["20 mL", "50 mL", "100 mL"], "1000 divided by 50 is 20. So 20 mL of oil.", { mixed: true }),
      Q("3.2", "genset", "Which of these uses a small engine?", ["A generator", "A kitchen toaster", "A ten-speed bicycle"], "Generators, mowers, chainsaws and outboards all use small engines."),
      Q("4.4", "genset", "A generator changes...", ["Motion into electricity", "Electricity into gas", "Heat into water"], "The engine spins magnets past wire. Motion becomes electrical energy.")
    ],
    // Level 2 -> 3: hydraulics, cooling, charging, valves
    3: [
      Q("5.4", "splitter", "How does a small engine split a big log?", ["The pump pushes fluid on a big piston, and the force adds up", "The engine swings a heavy hammer at it over and over", "The wedge is so sharp it slides right in with no force"], "Pressure on a bigger area makes a bigger force: hydraulics."),
      Q("5.4", "brake", "Why does air in the brake lines make the pedal soft?", ["Air squishes, so the push doesn't all get through", "Air is heavier than fluid, so the pedal sinks to the floor", "Air makes the pads damp and slippery on the rotor"], "Liquid won't squeeze; air will. Bleed the air out."),
      Q("5.2", "cooling", "What moves the engine's heat to the radiator?", ["Coolant, pushed by the water pump", "The oil, pushed by the oil filter", "Hot exhaust, through the tail pipe"], "The coolant carries heat away from the engine and the radiator lets it out to the air."),
      Q("5.2", "hoseTemp", "Warm engine: top hose 110 C, bottom hose 30 C. What's wrong?", ["The thermostat is stuck shut", "Nothing, that's normal for a warm engine", "The engine oil is low and thin"], "Hot coolant isn't getting through the radiator: the thermostat isn't opening.", { top: 110, bottom: 30 }),
      Q("1.1", "chargeRead", "Engine running, the meter reads 12.1 V. Use the chart.", ["It isn't charging", "It's charging well", "It's charging too much"], "A charging system shows about 13.8 to 14.7 volts with the engine running.", { v: 12.1 }),
      Q("4.4", "charging", "The alternator turns...", ["Motion into electricity", "Electricity into motion", "Fuel into oil"], "The belt spins it, and it makes current to charge the battery."),
      Q("3.12", "valves", "On the compression stroke, the valves are...", ["Both closed", "Both open", "Only the exhaust valve open"], "Both valves seal so the piston can squeeze the mix."),
      Q("3.10", "feelerRead", "The 0.05 mm gauge is the one that fits. The spec is 0.10 to 0.15 mm. The clearance is...", ["Too tight", "Just right", "Too loose"], "0.05 mm is less than 0.10 mm. Too tight, so the valve may not close.", { mm: 0.05 }),
      Q("6.6", "splitter", "Hydraulic oil leaked on the ground. What do you do?", ["Soak it up and send it with the used oil", "Hose it away so the water thins it out", "Cover it with dirt so nobody slips on it, and leave it"], "Oil hurts water and soil. Clean it up and recycle it.")
    ],
    // Level 3 -> 4: electrical circuits, relays, ignition, diesels
    4: [
      Q("1.1", "lightCircuit", "Voltage is...", ["The push that moves current through a circuit", "How much a battery can hold in total, all at once", "How fast the current moves along a wire, in metres a second"], "Voltage pushes; current flows; resistance slows it."),
      Q("1.1", "fuseRead", "Why does a fuse blow?", ["Too much current flowed", "Water got inside it", "It got old and wore thin"], "A fuse melts on purpose to protect the wires.", { blown: true }),
      Q("1.27", "startCircuit", "Why does a car use a starter relay?", ["A small current from the key switches the big starter current", "It saves gas by starting the car faster on cold mornings", "It stops the starter from making noise when you turn the key"], "A small switch controls big power."),
      Q("1.2", "startCircuit", "A bad ground strap stops the car because...", ["The current can't get back to the battery", "It lets the gas drain back to the tank", "It makes the starter spin far too fast"], "Every circuit is a loop. The ground is the way back."),
      Q("1.28", "ohmRead", "A plug wire reads OL on the meter. That means...", ["It's open: broken inside", "It's perfect", "It's overloaded with current"], "OL means no path. The spark can't get to the plug.", { ohms: null }),
      Q("3.12", "bus", "How does a diesel engine light its fuel?", ["It squeezes air until it's hot enough", "With a spark plug", "With a battery heater on every piston"], "Squeezing air heats it. A diesel squeezes it so much the fuel lights by itself."),
      Q("3.12", "glow", "A glow plug helps a diesel...", ["Start on a cold morning", "Go faster on the highway", "Use less oil"], "Cold metal steals the heat of compression. The glow plug adds heat until it's warm."),
      Q("5.5", "oilCold", "In winter, a 0W oil is better than a 15W oil because...", ["It stays thinner in the cold", "It's thicker, so it sticks", "It weighs nothing"], "The lower the W number, the better the oil flows when it's cold.", { quiz: true }),
      Q("6.4", "perPerson", "A full bus carries 40 people. Which uses less fuel for each person?", ["The full bus", "40 people each driving a car", "They're the same"], "One engine moving 40 people beats 40 engines.")
    ],
    // Level 4 -> Red Seal: putting it all together
    5: [
      Q("3.11", "mower", "A customer says 'it won't start'. What do you do first?", ["Ask questions and do quick, cheap tests", "Replace the spark plug, it's usually that", "Order the parts it might need right away"], "Listen, think, test, then fix. Guessing costs the customer money."),
      Q("3.10", "timingBelt", "Why change a timing belt by kilometres, even if it looks fine?", ["It can snap without warning, and the valves can hit the pistons", "It changes colour when it's done, so you'd see it if it were bad", "A new one gives the engine a lot more power and better gas mileage"], "Some parts wear on the inside. The service book says when."),
      Q("4.5", "ignition", "One cylinder isn't firing. Where does its fuel's energy go?", ["Out the exhaust, wasted", "Into the battery, to charge it", "Into the other cylinders instead"], "Unburnt fuel is wasted energy and pollution."),
      Q("5.2", "outboard", "An outboard's telltale stream stops. What's the risk?", ["The engine overheats: no water is carrying the heat away", "None: the stream is only there so people see the motor is on", "The fuel line freezes up and the motor stalls out on the water"], "Water carries the heat out. No flow, no cooling."),
      Q("5.4", "lift", "The shop hoist lifts a whole car with a small pump because...", ["Pressure on the big lift piston makes a huge force", "Cars are a lot lighter than they look, once the engine is off", "A big motor hides under the shop floor and does the lifting"], "That's hydraulics: small push, small area; big force, big area."),
      Q("1.27", "startCircuit", "You push a small button and the big hoist motor runs. That's...", ["A small switch controlling big power", "A short circuit somewhere in the wiring", "Hydraulic fluid pushing the button back"], "The button switches a relay (contactor) that carries the motor's big current."),
      Q("6.4", "filterRead", "A clean air filter can...", ["Save fuel", "Make more oil", "Charge the battery"], "With enough air, fuel burns fully, and less is wasted.", { dirty: false }),
      Q("6.6", "recycle", "Which of these can be recycled at a depot?", ["Oil, batteries, tires and scrap metal", "Only the old tires, and nothing else from the shop", "Nothing: garage waste all goes in the trash bin"], "Almost everything that leaves a garage can be recycled.", { quiz: true }),
      Q("7.1", "service", "Which is a Red Seal trade in Nova Scotia?", ["Automotive service technician", "Video game tester", "Lifeguard at a public pool"], "Red Seal trades include automotive service, heavy-duty equipment, truck and transport, and more.")
    ]
  };

  // 5 questions for this block: 4 from its own bank and 1 from the level before, in a stable mixed order
  // avoid: question texts from the last try, left out when the bank has enough others (a retake isn't a memory test)
  function pick(level, seed, avoid) {
    const mix = (arr, s) => arr.map((q, i) => ({ q, k: Math.sin(s + i * 7.1) })).sort((a, b) => a.k - b.k).map((x) => x.q);
    const fresh = (arr, n) => { const f = arr.filter((q) => !(avoid || []).includes(q.q)); return f.length >= n ? f : arr; };
    const own = mix(fresh(BANKS[level] || BANKS[1], 4), seed).slice(0, 4);
    const back = mix(fresh(BANKS[level - 1] || BANKS[2], 1), seed + 3).slice(0, 1);
    return mix(own.concat(back), seed + 9);
  }
  return { BANKS, pick };
})();
