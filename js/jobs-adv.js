window.FRG = window.FRG || {};

/**
 * Apprentice Level 4 jobs: harder diagnosis, where two faults look alike and only the right test tells them apart.
 *   wheelBearing   humming that grows with speed: a worn wheel bearing, or cupped tires
 *   acNotCold      the air conditioning blows warm: low refrigerant from a leak, or the compressor clutch isn't engaging
 *   excavatorDrift a mini excavator's boom sinks: worn piston seals inside the cylinder, or a leaking hose
 *   transSlip      an automatic transmission slips: low, burnt fluid, or a clogged filter
 *   turboLoss      a diesel truck lost power and whistles: a split boost hose, or a clogged air filter
 *   powerWindow    a power window won't go up: a broken wire in the door hinge, or a dead motor
 * Shorthand as in jobs-data.js (FRG.JobData.add). Parts are added to FRG.JobData.PARTS here. Draft content for the teacher.
 */
(function () {
  const add = FRG.JobData.add;
  Object.assign(FRG.JobData.PARTS, {
    wheelBearing: { name: "Front wheel hub and bearing", cost: 85 },
    acSeal: { name: "AC line O-ring kit and refrigerant", cost: 45 },
    acRelay: { name: "AC compressor relay", cost: 14 },
    cylSeals: { name: "Hydraulic cylinder seal kit", cost: 60 },
    atfService: { name: "Transmission filter and fluid", cost: 55 },
    boostHose: { name: "Turbo boost hose and clamps", cost: 40 },
    truckAirFilter: { name: "Diesel truck air filter", cost: 35 },
    doorHarness: { name: "Door hinge wiring repair kit", cost: 18 },
    windowMotor: { name: "Power window motor", cost: 95 }
  });
  const CARS = ["carBlue", "carRed", "carWhite", "hatchSilver", "vanMaroon", "wagonGreen", "carNavy"];

  /* ------------------------------------------------------------ humming that grows with speed */
  add({
    id: "wheelBearing", title: "Humming noise that gets louder with speed", machine: "car", pay: 95, level: 4,
    customers: ["pyke", "rosie", "melanson"], sprites: CARS, picture: "wheelBearing",
    complaint: { bearing: "There's a hum, like a plane far away. Faster I go, louder it gets. It changes when I go round a corner.", tires: "A hum at highway speed, like driving on a rough road, even on new pavement. I feel it a bit in the wheel." },
    tags: { think: "5.6", test: "5.6", diag: "5.6", repair: "3.14", writeup: "3.10" },
    think: {
      tip: "A noise that follows road speed, not engine speed, comes from something that turns with the wheels.",
      options: [["bearing", "Wheel bearing", true], ["tires", "Tires", true], ["brakes", "Brakes", "maybe"], ["engine", "Engine", false], ["exhaust", "Exhaust", "maybe"], ["battery", "Battery", false]]
    },
    tests: [
      { id: "road", label: "Road test: gentle swerves left and right at 60 km/h", min: 15, finds: ["bearing"],
        says: { bearing: "The hum gets much louder in a left curve, and almost goes away in a right curve.", _: "The hum doesn't change in curves. It changes when the road surface changes." } },
      { id: "spin", label: "Lift it, spin each front wheel by hand and rock it", min: 10, finds: ["bearing"],
        says: { bearing: "The right front feels rough, like gravel inside, and it rocks a little.", _: "Both spin smooth and quiet. No play." } },
      { id: "tread", label: "Run your hand around the tire tread", min: 4, cheap: true, finds: ["tires"],
        says: { tires: "The tread has high and low patches all the way round, like scallops.", _: "The tread is even all the way round." } },
      { id: "revs", label: "Rev the engine standing still", min: 3, cheap: true, says: "No hum. Only the engine sound." }
    ],
    testTip: "First find out if it follows the engine or the wheels. Then swerve it on a road test and spin the wheels on the lift.",
    diagnose: [["bearing", "The right front wheel bearing is worn"], ["tires", "The tires are worn unevenly (cupped)"], ["brakes", "The brake pads are worn"], ["engine", "The engine has a bad knock"]],
    variants: [
      { id: "A", cause: "bearing", part: "wheelBearing", waste: { scrap: 1 },
        repair: { title: "Replace the right front hub and bearing", tip: "Never let the brake caliper hang by its hose: hang it with wire. Torque the axle nut to the spec.",
          steps: ["Loosen the wheel nuts with the car on the ground", "Lift the car and set it on stands", "Take off the wheel", "Take off the brake caliper and hang it with wire", "Unbolt the old hub and bearing", "Clean the knuckle and fit the new hub", "Torque the bolts and the axle nut to spec", "Put back the brake and the wheel", "Road test it"] },
        writeup: { part: "wheel bearing", cond: "worn out", action: "replaced it" },
        question: { outcome: "5.6", pic: "wheelBearing", picOpts: { quiz: true }, q: "A wheel bearing is packed with steel balls and grease. What is the grease for?",
          options: ["It keeps metal from rubbing on metal, so there is less friction and heat", "It makes the wheel heavy so it rolls straight", "It stops the tire from losing air"],
          why: "Grease keeps a thin film between the balls and the races. Without it, metal grinds on metal and wears out fast." } },
      { id: "B", cause: "tires", part: null,
        repair: { title: "Balance and rotate the tires", tip: "Tighten the nuts in a star pattern, then torque them. Set the pressures from the sticker in the door.",
          steps: ["Lift the car", "Take off all four wheels", "Balance each wheel on the balancer", "Swap the wheels front to back (rotate)", "Torque the nuts in a star pattern", "Set the tire pressures", "Road test it"] },
        writeup: { part: "tires", cond: "worn out", action: "adjusted it" },
        question: { outcome: "3.14", pic: "wheelNuts", q: "Why does a wheel that's out of balance wear the tire in patches?",
          options: ["The heavy spot makes the wheel bounce a little each turn, so the tread hits the road harder in some places", "The air inside moves to one side", "The brakes grab only one spot"],
          why: "A heavy spot hops the tire on every turn. The hard hits scrub patches of tread away." } }
    ],
    words: { part: ["wheel bearing", "tires"], cond: ["worn out"] }
  });

  /* ------------------------------------------------------------ the air conditioning blows warm */
  add({
    id: "acNotCold", title: "Air conditioning blows warm", machine: "car", pay: 90, level: 4,
    customers: ["hiltz", "dot", "pyke"], sprites: CARS, picture: "acSystem",
    complaint: { leak: "It used to be cold. Every week it got a bit warmer. Now it's just a fan.", clutch: "It was cold yesterday. Today, nothing. Just warm air. I don't hear the usual click when I turn it on." },
    tags: { think: "4.5", test: "1.28", diag: "4.5", repair: "4.5", writeup: "3.10" },
    think: {
      tip: "The AC moves heat with a gas that goes round a loop. The compressor pushes it. Is the gas there, and is the compressor turning?",
      options: [["leak", "Refrigerant is low", true], ["clutch", "Compressor clutch", true], ["fan", "Cabin fan", "maybe"], ["thermostat", "Thermostat", false], ["battery", "Battery", false], ["filter", "Cabin air filter", "maybe"]]
    },
    tests: [
      { id: "gauges", label: "Hook up the AC gauges and run it", min: 10, finds: ["leak"],
        says: { leak: "Both gauges read low.", _: "The low side is high and the high side is low: the compressor isn't pumping." },
        read: { pic: "acGauges", opts: { leak: { low: 10, high: 80 }, _: { low: 70, high: 80 } }, q: "Compare both gauges with the chart.",
          options: ["Both normal", "Both low", "Low side high, high side low"], answer: { leak: 1, _: 2 } } },
      { id: "clutch", label: "Watch the front of the compressor while someone turns the AC on", min: 3, cheap: true, finds: ["clutch"],
        says: { clutch: "The centre of the pulley never grabs. The belt spins the pulley, but the compressor stays still.", _: "Click: the centre grabs and spins with the pulley." } },
      { id: "dye", label: "Look for oily, dusty spots on the AC lines with a UV light", min: 15, finds: ["leak"],
        says: { leak: "A glowing green spot at an O-ring on the line behind the condenser.", _: "No glowing spots." } },
      { id: "fan", label: "Turn the cabin fan to each speed", min: 2, cheap: true, says: "The fan blows on every speed." }
    ],
    testTip: "Listen and watch the compressor first: it's quick. Then put gauges on to see if the gas is there.",
    diagnose: [["leak", "A leak let the refrigerant out"], ["clutch", "The compressor clutch isn't getting power (its relay)"], ["fan", "The cabin fan is broken"], ["filter", "The cabin air filter is clogged"]],
    variants: [
      { id: "A", cause: "leak", part: "acSeal",
        repair: { title: "Fix the leak and recharge the system", tip: "Refrigerant is never let out into the air: the machine catches it. Wear glasses: it can freeze skin.",
          steps: ["Put on safety glasses and gloves", "Catch what's left of the refrigerant in the recovery machine", "Replace the leaking O-ring", "Pull a vacuum and watch that it holds", "Charge the exact weight of refrigerant", "Check the gauges and the vent temperature"] },
        writeup: { part: "AC line", cond: "leaking", action: "replaced it" },
        question: { outcome: "4.5", pic: "acSystem", picOpts: { quiz: true }, q: "How can the AC make the air colder without burning anything?",
          options: ["It moves heat: the gas soaks up heat inside the car and gives it off outside", "It makes cold from electricity", "It blows in air from under the car"],
          why: "A liquid that boils takes in heat. The AC boils refrigerant in the dash, then squeezes it so it gives the heat off at the front of the car." } },
      { id: "B", cause: "clutch", part: "acRelay",
        repair: { title: "Test and replace the AC relay", tip: "Test before you buy: swap in a matching relay from the box, or check for power at the clutch with the meter.",
          steps: ["Find the AC relay in the fuse box", "Swap it with a matching relay and try the AC", "Check for 12 V at the clutch plug", "Put in the new relay", "Turn the AC on and watch the clutch grab"] },
        writeup: { part: "relay", cond: "broken", action: "replaced it" },
        question: { outcome: "1.27", pic: "startCircuit", q: "Why does the AC use a relay instead of sending the clutch's power through the dash switch?",
          options: ["The clutch draws a lot of current. A small switch tells the relay, and the relay switches the big current", "Relays make the air colder", "The switch is too far away"],
          why: "A small switch controls big power. The relay keeps heavy current out of thin wires and the dash switch." } }
    ],
    words: { part: ["AC line", "relay", "fan"], cond: ["leaking", "broken"] }
  });

  /* ------------------------------------------------------------ the mini excavator's boom sinks */
  add({
    id: "excavatorDrift", title: "Mini excavator: the boom sinks by itself", machine: "excavator", thing: "mini excavator", pay: 130, level: 4,
    customers: ["coldwell", "wade"], picture: "excavator",
    complaint: { seals: "I lift a rock and hold it, and the boom slowly sinks. There's no oil on the ground.", hose: "The boom sinks and it's slow to lift. There's oil on the tracks every morning." },
    tags: { think: "5.4", test: "5.4", diag: "5.4", repair: "5.4", writeup: "3.10" },
    think: {
      tip: "Oil trapped in the cylinder holds the boom up. Where could that oil be getting away?",
      options: [["seals", "Cylinder piston seals", true], ["hose", "A hose", true], ["pump", "The pump", "maybe"], ["engine", "The engine", false], ["tracks", "The tracks", false], ["fuel", "Fuel", false]]
    },
    tests: [
      { id: "drift", label: "Lift the boom, shut it off, and measure how far it sinks in 10 minutes", min: 15, finds: ["seals", "hose"],
        says: { seals: "It sank 60 mm.", hose: "It sank 45 mm.", _: "It sank 5 mm." },
        read: { pic: "driftRead", opts: { seals: { mm: 60 }, hose: { mm: 45 } }, q: "Compare the drop with the chart.", options: ["Less than the chart", "More than the chart"], answer: { seals: 1, hose: 1, _: 0 } } },
      { id: "look", label: "Wipe the hoses clean, run it, and look for fresh oil", min: 10, finds: ["hose"],
        says: { hose: "Oil seeps from a cracked hose by the boom cylinder.", _: "Dry. No fresh oil anywhere." } },
      { id: "level", label: "Check the hydraulic oil level", min: 3, cheap: true, finds: [],
        says: { hose: "Not full, but above the low mark.", _: "At the full mark." },
        read: { pic: "dipRead", opts: { hose: { level: 0.5, what: "Hydraulic tank" }, _: { level: 0.8, what: "Hydraulic tank" } }, q: "Compare the oil with the marks.", options: ["Between the marks", "Below the low mark"], answer: 0 } },
      { id: "fuel", label: "Check the fuel", min: 2, cheap: true, says: "Half a tank." }
    ],
    testTip: "Measure the drift first. Then look for oil outside: if it's not leaking out, it's leaking past something inside.",
    diagnose: [["seals", "The cylinder's piston seals are worn: oil slips past inside"], ["hose", "A hose is cracked and leaking oil"], ["pump", "The pump is worn"], ["engine", "The engine is weak"]],
    variants: [
      { id: "A", cause: "seals", part: "cylSeals", waste: { oil: 1 },
        repair: { title: "Reseal the boom cylinder", tip: "Rest the boom on the ground before you open anything. A raised boom holds pressure and can drop.",
          steps: ["Rest the bucket on the ground and shut it off", "Work the levers to let off the pressure", "Catch the oil and take the hoses off the cylinder", "Pull the cylinder and take out the piston", "Fit the new seals", "Put the cylinder back and bleed the air out", "Top up the oil and measure the drift again"] },
        writeup: { part: "cylinder seals", cond: "worn out", action: "replaced it" },
        question: { outcome: "5.4", pic: "excavator", picOpts: { quiz: true }, q: "No oil leaked out. So why did the boom sink?",
          options: ["Oil slipped past the worn seal from one side of the piston to the other, so the trapped oil couldn't hold the weight", "The oil got lighter", "The boom got heavier when it was cold"],
          why: "The boom stays up because oil can't escape from under the piston. A worn seal lets it leak past inside, so the boom sinks." } },
      { id: "B", cause: "hose", part: "hydraulicHose", waste: { oil: 1 },
        repair: { title: "Replace the cracked hose", tip: "Never feel for a hydraulic leak with your hand: a pinhole can push oil through skin. Use cardboard.",
          steps: ["Rest the bucket on the ground and shut it off", "Work the levers to let off the pressure", "Catch the oil and take off the cracked hose", "Fit the new hose and tighten it", "Top up the hydraulic oil", "Work the boom up and down and check for leaks"] },
        writeup: { part: "hydraulic hose", cond: "leaking", action: "replaced it" },
        question: { outcome: "5.4", pic: "excavator", picOpts: { quiz: true }, q: "Why use cardboard, not your hand, to find a hydraulic leak?",
          options: ["The oil is under very high pressure. A tiny jet can go right through skin", "Cardboard is cleaner", "Hands make the oil cold"],
          why: "Hydraulics work at huge pressure. A pinhole leak can inject oil into your hand, and that needs a hospital fast." } }
    ],
    words: { part: ["cylinder seals", "hydraulic hose", "pump"], cond: ["worn out", "leaking"] }
  });

  /* ------------------------------------------------------------ an automatic transmission slips */
  add({
    id: "transSlip", title: "Transmission slips when it shifts", machine: "car", pay: 100, level: 4,
    customers: ["melanson", "hiltz", "tobin"], sprites: CARS, picture: "autoTrans",
    complaint: { fluid: "When it shifts, the engine races for a second before it catches. It smells hot after a long drive.", filter: "It's slow to go into gear in the morning and slips when I pull away. It's worse when it's cold." },
    tags: { think: "3.14", test: "5.6", diag: "3.14", repair: "5.6", writeup: "3.10" },
    think: {
      tip: "An automatic picks each gear by squeezing clutches with fluid pressure. What would make the pressure low?",
      options: [["fluid", "Transmission fluid", true], ["filter", "Transmission filter", true], ["engine", "Engine", "maybe"], ["brakes", "Brakes", false], ["tires", "Tires", false], ["battery", "Battery", false]]
    },
    tests: [
      { id: "dip", label: "Check the transmission fluid: level, colour and smell (engine running, warm)", min: 6, cheap: true, finds: ["fluid"],
        says: { fluid: "Below the low mark, dark brown, and it smells burnt.", _: "Between the marks, red, and it smells like oil." },
        read: { pic: "dipRead", opts: { fluid: { level: 0.2, dark: true, what: "Transmission fluid" }, _: { level: 0.75, what: "Transmission fluid" } }, q: "Look at the level and colour. What do you see?",
          options: ["Full and red", "Low and dark"], answer: { fluid: 1, _: 0 } } },
      { id: "pan", label: "Drop the pan and look at the filter", min: 30, finds: ["filter"],
        says: { filter: "The filter screen is caked with grey sludge.", _: "A little fine grey dust. The filter is clean." } },
      { id: "scan", label: "Read the codes with the scan tool", min: 5, cheap: true, finds: [],
        says: "One code: transmission slip detected. It doesn't say why." },
      { id: "idle", label: "Listen to the engine at idle", min: 2, cheap: true, says: "Smooth." }
    ],
    testTip: "The fluid tells you a lot, and it's quick. The code only says it slips, not why.",
    diagnose: [["fluid", "The fluid is low and burnt"], ["filter", "The filter is clogged"], ["engine", "The engine is weak"], ["brakes", "The brakes are dragging"]],
    variants: [
      { id: "A", cause: "fluid", part: "atfService", waste: { oil: 2 },
        repair: { title: "Find the leak, then change the fluid", tip: "Use only the fluid type on the dipstick or in the book. The wrong fluid can ruin the clutches.",
          steps: ["Find the leak: a seeping cooler line fitting", "Tighten the fitting", "Drain the old fluid into a pan", "Fill with the right fluid", "Run it through every gear with your foot on the brake", "Check the level warm and top up", "Road test it"] },
        writeup: { part: "transmission fluid", cond: "low", action: "drained and refilled it" },
        question: { outcome: "5.6", pic: "autoTrans", picOpts: { quiz: true }, q: "Why does low fluid make an automatic transmission slip?",
          options: ["The fluid makes the pressure that squeezes the clutches. Too little fluid, too little squeeze", "The fluid is the fuel for the gears", "Low fluid makes the gears bigger"],
          why: "In an automatic, fluid does three jobs: it cools, it oils, and its pressure holds the clutches. Low fluid means low pressure, so they slip." } },
      { id: "B", cause: "filter", part: "atfService", waste: { oil: 2 },
        repair: { title: "Replace the filter and the fluid", tip: "Clean the pan and the magnet. A new gasket goes on dry, and bolts are snugged in a criss-cross.",
          steps: ["Drain the fluid into a pan", "Take off the pan", "Pull out the old filter", "Clean the pan and the magnet", "Fit the new filter and a new gasket", "Bolt the pan on in a criss-cross", "Fill, run it through the gears, and check the level"] },
        writeup: { part: "transmission filter", cond: "clogged", action: "replaced it" },
        question: { outcome: "3.14", pic: "autoTrans", picOpts: { quiz: true }, q: "Why is a clogged filter worse on a cold morning?",
          options: ["Cold fluid is thick, so even less of it gets through the clogged filter to the pump", "The filter shrinks in the cold", "Cold air gets into the gears"],
          why: "Cold oil is thicker and flows slower. A clogged filter starves the pump most when the fluid is thick." } }
    ],
    words: { part: ["transmission fluid", "transmission filter"], cond: ["low", "clogged"] }
  });

  /* ------------------------------------------------------------ a diesel lost power and whistles */
  add({
    id: "turboLoss", title: "Diesel truck lost power and whistles", machine: "car", thing: "truck", pay: 105, level: 4,
    customers: ["coldwell", "doucette", "wade"], sprites: ["truckYellow", "truckGrey"], picture: "turbo",
    complaint: { hose: "It has no power on hills now, and there's a loud whistle when I step on it. Some black smoke too.", filter: "It's been getting lazier for weeks. Black smoke when I step on it. We've had a dusty summer on the farm roads." },
    tags: { think: "4.5", test: "3.10", diag: "3.10", repair: "3.10", writeup: "3.10" },
    think: {
      tip: "Diesel power needs lots of air. The turbo squeezes extra air in. Where could the air be getting lost or blocked?",
      options: [["hose", "A boost hose", true], ["filter", "The air filter", true], ["turbo", "The turbo itself", "maybe"], ["glow", "Glow plugs", false], ["battery", "Battery", false], ["tires", "Tires", false]]
    },
    tests: [
      { id: "boost", label: "Watch the boost gauge on a full-throttle hill", min: 15, finds: ["hose", "filter"],
        says: { hose: "The boost only reaches 6 psi.", filter: "The boost only reaches 11 psi.", _: "The boost reaches 20 psi." },
        read: { pic: "boostRead", opts: { hose: { psi: 6 }, filter: { psi: 11 } }, q: "Compare the boost with the chart.", options: ["Normal", "Low"], answer: { hose: 1, filter: 1, _: 0 } } },
      { id: "hoses", label: "Squeeze and look at the boost hoses and clamps", min: 6, cheap: true, finds: ["hose"],
        says: { hose: "The hose into the intercooler is split along a fold, and oily.", _: "All the hoses are whole and the clamps are tight." } },
      { id: "filter", label: "Pull the air filter and hold it up to a light", min: 4, cheap: true, finds: ["filter"],
        says: { filter: "No light comes through. It's packed with dust.", _: "Light comes through. Only a little dust." },
        read: { pic: "filterRead", opts: { filter: { dirty: true }, _: { dirty: false } }, q: "Compare it with the good filter.", options: ["Clean enough", "Clogged"], answer: { filter: 1, _: 0 } } },
      { id: "glow", label: "Test the glow plugs", min: 15, says: "All the glow plugs test good." }
    ],
    testTip: "Boost tells you air is missing. Then find out where: a split hose, or a blocked filter.",
    diagnose: [["hose", "A boost hose is split, so the squeezed air escapes"], ["filter", "The air filter is clogged"], ["turbo", "The turbo is worn out"], ["glow", "The glow plugs are bad"]],
    variants: [
      { id: "A", cause: "hose", part: "boostHose",
        repair: { title: "Replace the split boost hose", tip: "Clean the oil off the pipe ends so the new hose grips. Line the clamps up where you can reach them.",
          steps: ["Let the engine cool", "Loosen the clamps and take off the split hose", "Clean the oil off the pipe ends", "Fit the new hose and line up the clamps", "Tighten the clamps to spec", "Road test and watch the boost"] },
        writeup: { part: "boost hose", cond: "leaking", action: "replaced it" },
        question: { outcome: "4.5", pic: "turbo", picOpts: { quiz: true }, q: "Where does a turbo get the power to squeeze air into the engine?",
          options: ["From the hot exhaust, which would go to waste. It spins a turbine on the same shaft as the air fan", "From the battery", "From the wind as you drive"],
          why: "Exhaust gas still has lots of heat and push. The turbine turns that waste energy into spin, and the compressor uses it to squeeze air in." } },
      { id: "B", cause: "filter", part: "truckAirFilter",
        repair: { title: "Replace the air filter and clean the box", tip: "Wipe the box out with a damp cloth. Never blow dust down into the intake.",
          steps: ["Open the air box", "Take out the old filter", "Wipe the dust out of the box with a damp cloth", "Fit the new filter so it seals all round", "Close the box and check the clips", "Road test and watch the boost"] },
        writeup: { part: "air filter", cond: "clogged", action: "replaced it" },
        question: { outcome: "3.10", pic: "turbo", picOpts: { quiz: true }, q: "Why does a clogged air filter make black smoke on a diesel?",
          options: ["Not enough air to burn all the fuel, so unburned fuel comes out as soot", "The filter turns the air black", "Dust burns in the engine"],
          why: "Fuel needs air to burn. With too little air, some fuel only half burns and leaves as black soot." } }
    ],
    words: { part: ["boost hose", "air filter", "turbo"], cond: ["leaking", "clogged"] }
  });

  /* ------------------------------------------------------------ a power window won't go up */
  add({
    id: "powerWindow", title: "Driver's window won't go up", machine: "car", pay: 85, level: 4,
    customers: ["rosie", "pyke", "dot"], sprites: CARS, picture: "windowCircuit",
    complaint: { wire: "The window works some days and not others. Sometimes it works if I open and close the door.", motor: "I press the switch and nothing happens. Last week it was slow and made a grinding noise." },
    tags: { think: "1.2", test: "1.28", diag: "1.2", repair: "1.2", writeup: "1.2" },
    think: {
      tip: "The power goes from the fuse, through the switch, along wires into the door, to the motor. Where could it stop?",
      options: [["wire", "A broken wire", true], ["motor", "The window motor", true], ["fuse", "The fuse", true], ["switch", "The switch", "maybe"], ["battery", "Battery", false], ["glass", "The glass", false]]
    },
    tests: [
      { id: "fuse", label: "Pull the window fuse and look", min: 4, cheap: true, finds: [],
        says: "The strip inside is whole.",
        read: { pic: "fuseRead", opts: { _: { blown: false } }, q: "Compare it with the good fuse.", options: ["It's good", "It's blown"], answer: 0 } },
      { id: "volts", label: "Take off the door panel and measure volts at the motor plug", min: 20, finds: ["wire", "motor"],
        says: { wire: "0.0 volts with the switch held up.", motor: "12.4 volts with the switch held up, but the motor doesn't turn.", _: "12.4 volts." },
        read: { pic: "motorVolts", opts: { wire: { v: 0 }, motor: { v: 12.4 } }, q: "The battery has 12.6 V. Is power getting to the motor?", options: ["Yes", "No"], answer: { wire: 1, motor: 0, _: 0 } } },
      { id: "hinge", label: "Pull back the rubber boot between the door and the body", min: 6, cheap: true, finds: ["wire"],
        says: { wire: "One wire is cracked through inside its insulation, right at the bend.", _: "The wires look good." } },
      { id: "other", label: "Try the other windows", min: 2, cheap: true, says: "The other windows all work." }
    ],
    testTip: "The fuse is quick. Then measure at the motor: power there means the motor; no power means the wiring before it.",
    diagnose: [["wire", "A wire is broken in the door hinge"], ["motor", "The window motor is dead"], ["fuse", "The fuse is blown"], ["switch", "The switch is broken"]],
    variants: [
      { id: "A", cause: "wire", part: "doorHarness",
        repair: { title: "Repair the broken wire in the door hinge", tip: "Battery negative off first. Stagger the joins so they don't make one fat lump in the boot.",
          steps: ["Take the negative battery cable off", "Pull back the boot and find the break", "Cut out the cracked piece", "Splice in new wire and crimp it", "Seal the join with heat-shrink tube", "Put the boot back", "Battery on, and test the window"] },
        writeup: { part: "wire", cond: "broken", action: "replaced it" },
        question: { outcome: "1.2", pic: "windowCircuit", picOpts: { quiz: true }, q: "Why did the window sometimes work when the door was opened and closed?",
          options: ["The broken wire ends touched in some door positions and made the circuit complete", "Opening the door charged the battery", "Cold air from outside fixed the motor"],
          why: "Current only flows in a complete circuit. The cracked wire touched only when the door was at certain angles." } },
      { id: "B", cause: "motor", part: "windowMotor", waste: { scrap: 1 },
        repair: { title: "Replace the window motor", tip: "Tape the glass up in the frame first, so it can't drop on your fingers.",
          steps: ["Take the negative battery cable off", "Take off the door panel", "Tape the glass up in the frame", "Unplug and unbolt the old motor", "Bolt in the new motor and plug it in", "Battery on, and run the window up and down", "Put the panel back"] },
        writeup: { part: "motor", cond: "broken", action: "replaced it" },
        question: { outcome: "1.28", pic: "motorVolts", picOpts: { v: 12.4 }, q: "The meter read 12.4 V at the motor's plug. Why does that tell you the motor is the problem?",
          options: ["Power gets all the way to the motor, so the wires and switch are fine. The motor isn't using it", "12.4 V is too much for a motor", "It means the battery is flat"],
          why: "If the right voltage reaches a part and it still doesn't work, the part itself is bad." } }
    ],
    words: { part: ["wire", "motor", "fuse", "switch"], cond: ["broken"] }
  });
})();
