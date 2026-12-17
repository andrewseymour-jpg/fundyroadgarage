window.FRG = window.FRG || {};

/**
 * FRG.JobData: the work order templates, customers, parts and the 3C write-up word lists.
 *
 * Every job runs the same six steps (see jobs.js): complaint, think, test, diagnose + repair, write-up, customer question.
 * A template has variants (the actual cause); the variant decides test results, the right diagnosis, the part,
 * the repair minigame, the write-up answer and the customer question. Each step is tagged with an outcome.
 *
 * waste (on a template or a variant): what the job leaves for recycling, see FRG.Shop.
 *
 * Draft content: the teacher checks each template for accuracy before it goes to students.
 */
FRG.JobData = (function () {
  const CUSTOMERS = {
    coldwell: { name: "Gail Coldwell", who: "dairy farmer", look: { skin: "#e8b48a", hair: "#9a4a22", shirt: "#3d6b3a", pants: "#4a5a6a" } },
    doucette: { name: "Remy Doucette", who: "lobster fisher", look: { skin: "#c98e62", hair: "#1c1a1a", shirt: "#c9852b", pants: "#2a3440" } },
    pyke: { name: "Jordan Pyke", who: "has a first car", look: { skin: "#f2c9a5", hair: "#c9a24e", shirt: "#8c2f2f", pants: "#4a5a6a" } },
    melanson: { name: "Barb Melanson", who: "school bus driver", look: { skin: "#e8b48a", hair: "#8a8a8a", shirt: "#2f5d8c", pants: "#3a3a3a" } },
    hiltz: { name: "Stu Hiltz", who: "retired stock-car racer", look: { skin: "#f2c9a5", hair: "#8a8a8a", shirt: "#3a3a42", pants: "#5a4a36" } },
    hubley: { name: "Dale Hubley", who: "arena manager", look: { skin: "#f2c9a5", hair: "#5a3a22", shirt: "#2f5d8c", pants: "#2a3440" } },
    tobin: { name: "Chief Laura Tobin", who: "fire chief", look: { skin: "#7a4a2c", hair: "#1c1a1a", shirt: "#8c2f2f", pants: "#2a3440" } },
    rosie: { name: "Rosie LeBlanc", who: "runs the diner", look: { skin: "#f2c9a5", hair: "#7a2e1e", shirt: "#c94f4f", pants: "#3a3a3a" } },
    dot: { name: "Dot Fraser", who: "runs the parts store", look: { skin: "#e8b48a", hair: "#d9d4c8", shirt: "#2f6b5a", pants: "#3a3a3a" } },
    wade: { name: "Wade Comeau", who: "runs the salvage yard", look: { skin: "#c98e62", hair: "#3b2618", shirt: "#6b5a48", pants: "#2a3440", hat: "#c8553d" } },
    shop: { name: "Mr. Ainsley", who: "owns the garage", look: { skin: "#e8b48a", hair: "#8a8a8a", shirt: "#2f5d8c", pants: "#2a3440" } }
  };

  // what Bayside Parts sells (cost to the garage)
  const PARTS = {
    sparkPlug: { name: "Small-engine spark plug", cost: 4 },
    brakePads: { name: "Front brake pads (set)", cost: 38 },
    terminalKit: { name: "Battery terminal cleaning kit", cost: 6 },
    chainLube: { name: "Chain oil", cost: 5 },
    pistonRings: { name: "Piston rings (dirt bike)", cost: 24 },
    airFilter: { name: "Small-engine air filter", cost: 9 },
    mainJet: { name: "Carburetor jet and gasket kit", cost: 12 },
    starterRope: { name: "Starter rope and handle", cost: 7 },
    recoilSpring: { name: "Recoil starter spring", cost: 11 },
    impeller: { name: "Outboard water pump impeller", cost: 28 },
    mowerBelt: { name: "Mower drive belt", cost: 22 },
    atvSprocket: { name: "ATV rear sprocket", cost: 34 },
    clutchCable: { name: "Tractor clutch cable", cost: 26 },
    shearPin: { name: "PTO shear pin", cost: 3 },
    caliperSeal: { name: "Brake caliper rebuild kit", cost: 19 },
    hydraulicOil: { name: "Hydraulic oil (4 L)", cost: 24 },
    hydraulicHose: { name: "Hydraulic hose", cost: 31 },
    bulb: { name: "Headlight bulb", cost: 14 },
    fuse: { name: "Fuse (15 amp)", cost: 2 },
    relay: { name: "Starter relay", cost: 18 },
    groundStrap: { name: "Engine ground strap", cost: 12 },
    alternator: { name: "Rebuilt alternator", cost: 120 },
    serpBelt: { name: "Serpentine belt", cost: 30 },
    coolant: { name: "Coolant (4 L)", cost: 16 },
    thermostat: { name: "Thermostat and gasket", cost: 22 },
    plugWire: { name: "Spark plug wire", cost: 15 },
    carPlug: { name: "Car spark plug", cost: 9 },
    timingBelt: { name: "Timing belt kit", cost: 95 },
    engineOil: { name: "Engine oil (5 L) and filter", cost: 38 },
    glowPlug: { name: "Glow plug", cost: 24 },
    winterOil: { name: "0W-40 winter oil (6 L) and filter", cost: 52 },
    mixOil: { name: "Two-stroke oil (50:1)", cost: 6 },
    breaker: { name: "Circuit breaker (30 amp)", cost: 16 }
  };

  // 3C write-up: Cause = [part] + [condition], Correction = [action]
  const WRITEUP = {
    part: ["spark plug", "fuel", "air filter", "brake pads", "brake fluid", "battery", "battery terminal", "starter", "belt", "fuse", "oil", "coolant", "chain"],
    cond: ["fouled", "stale", "clogged", "worn out", "low", "drained", "corroded", "broken", "loose", "leaking", "stuck", "too tight"],
    action: ["replaced it", "drained and refilled it", "cleaned it", "charged it", "topped it up", "adjusted it", "tightened it", "bled it"]
  };

  const TEMPLATES = [
    /* ------------------------------------------------------------ small engine: no start */
    {
      id: "mowerNoStart", title: "Lawn mower won't start", machine: "mower", pay: 35, level: 0,
      customers: ["coldwell", "doucette", "hiltz"],
      picture: "mower",
      complaint: (v) => v.cause === "plug"
        ? "It ran fine last week. Now I pull and pull and it won't even cough."
        : "It sat in the shed all winter. Now it won't start, no matter how many times I pull.",
      tags: { think: "3.11", test: "3.11", diag: "3.11", repair: "3.11", writeup: "3.10" },
      think: {
        tip: "Every gas engine needs the same three things to run. Which three? Start with those.",
        options: [
          { id: "fuel", label: "Fuel", likely: true }, { id: "air", label: "Air", likely: true },
          { id: "spark", label: "Spark", likely: true }, { id: "compression", label: "Compression", likely: "maybe" },
          { id: "oil", label: "Oil", likely: "maybe" }, { id: "circuit", label: "Battery circuit", likely: false }
        ]
      },
      tests: [
        { id: "fuel", label: "Look at and smell the fuel", min: 5, cheap: true,
          result: (v) => v.cause === "fuel" ? "Dark, and it smells like old varnish." : "Pale and clear. It smells like gas.", finds: ["fuel"],
          read: { pic: "fuelRead", opts: (v) => ({ stale: v.cause === "fuel" }), q: "Compare the two jars. What about this mower's fuel?",
            options: ["It looks like fresh gas", "It's dark: it's stale", "It has water in it"], answer: (v) => (v.cause === "fuel" ? 1 : 0) } },
        { id: "spark", label: "Spark tester on the plug wire, then pull the cord", min: 10,
          result: (v) => v.cause === "plug" ? "No spark. The tester stays dark." : "A bright blue spark on every pull.", finds: ["plug"],
          read: { pic: "sparkRead", opts: (v) => ({ spark: v.cause !== "plug" }), q: "Compare the tester with the chart. What do you see?",
            options: ["A good spark", "No spark", "A weak spark"], answer: (v) => (v.cause === "plug" ? 1 : 0) } },
        { id: "plug", label: "Pull the spark plug and look at the tip", min: 5, cheap: true,
          result: (v) => v.cause === "plug" ? "The tip is black and wet." : "The tip is light tan and dry.", finds: ["plug"],
          read: { pic: "plugRead", opts: (v) => ({ fouled: v.cause === "plug" }), q: "Compare the tip with the chart. What does it look like?",
            options: ["Normal", "Fouled", "Worn"], answer: (v) => (v.cause === "plug" ? 1 : 0) } },
        { id: "air", label: "Check the air filter", min: 5, cheap: true, result: () => "A little dusty, but air flows through it fine." },
        { id: "oil", label: "Check the oil level", min: 3, cheap: true, result: () => "Full, and the oil is clean." },
        { id: "compression", label: "Compression test", min: 20, result: () => "125 PSI. The spec for this engine is 90 PSI or more." }
      ],
      testTip: "Do the quick, cheap checks first. A compression test takes a long time.",
      diagnose: {
        options: [
          { id: "plug", label: "The spark plug is fouled" }, { id: "fuel", label: "The fuel is stale" },
          { id: "air", label: "The air filter is clogged" }, { id: "compression", label: "The engine has low compression" },
          { id: "oil", label: "The oil is low" }
        ]
      },
      variants: [
        { id: "A", cause: "plug", part: "sparkPlug", waste: { scrap: 1 },
          repair: { type: "hands", scene: "plug", tip: "Pull the boot, not the wire. Gap the new plug to 0.76 mm (0.030 inch). Start it by hand so it can't cross-thread." },
          writeup: { part: "spark plug", cond: "fouled", action: "replaced it" },
          question: { outcome: "4.5", explore: "spark", q: "Why does the mower need a spark?",
            options: ["The spark lights the fuel and air. The burning gas pushes the piston.", "The spark charges the battery, and the battery turns the blade.", "The spark keeps the oil warm, so the engine can turn over when it's cold out."], answer: 0,
            why: "Burning fuel turns chemical energy into heat. The hot gas expands and pushes the piston: heat becomes motion." } },
        { id: "B", cause: "fuel", part: null, waste: { gas: 1 },
          repair: { type: "hands", scene: "fuel", tip: "Old fuel has to come out of the tank and the carburetor bowl, or the engine still gets the bad gas." },
          writeup: { part: "fuel", cond: "stale", action: "drained and refilled it" },
          question: { outcome: "4.4", explore: "spark", q: "Where does the mower's energy come from?",
            options: ["Chemical energy stored in the gas", "The spark plug makes it each time it fires", "The pull cord stores it when you pull"], answer: 0,
            why: "Gas stores chemical energy. When it burns, that energy is released as heat, then motion." } }
      ]
    },

    /* ------------------------------------------------------------ brakes: worn pads */
    {
      id: "brakePads", title: "Grinding brakes", machine: "car", pay: 80, level: 0, waste: { scrap: 1 },
      customers: ["pyke", "melanson", "tobin"], sprites: ["carRed", "carTeal", "carWhite"],
      picture: "brake",
      complaint: () => "When I stop it squeals. Now it makes a grinding sound too. It's kind of scary.",
      tags: { think: "5.4", test: "5.4", diag: "5.4", repair: "5.4", writeup: "5.4" },
      think: {
        tip: "Squeal then grinding when you stop usually means something in the brakes is wearing. Pick the parts that could make noise when braking.",
        options: [
          { id: "pads", label: "Brake pads", likely: true }, { id: "fluid", label: "Brake fluid", likely: "maybe" },
          { id: "rotor", label: "Brake rotor", likely: true }, { id: "tires", label: "Tires", likely: "maybe" },
          { id: "engine", label: "Engine", likely: false }, { id: "battery", label: "Battery", likely: false }
        ]
      },
      tests: [
        { id: "road", label: "Road test: drive and listen", min: 10, cheap: true, result: (v) => `Grinding from the ${v.side} wheel, only when you brake.` },
        { id: "pads", label: "Take off the wheel and measure the pads", min: 15,
          result: (v) => `${v.mm} mm of pad left on the inner pad.`, finds: ["pads"],
          read: { pic: "padRead", opts: (v) => ({ mm: v.mm }), q: "Read the ruler. How thick is the pad material?",
            options: (v) => [`${v.mm} mm`, "5 mm", "9 mm"], answer: () => 0 } },
        { id: "fluid", label: "Check the brake fluid level", min: 3, cheap: true, result: () => "A little below the MAX line. Worn pads let the caliper piston sit further out, so it holds more fluid." },
        { id: "rotor", label: "Look at the rotor", min: 5, cheap: true, result: () => "Light marks, but still smooth. It can be reused.",
          read: { pic: "rotorRead", opts: () => ({ kind: "light" }), q: "Compare the rotor with the chart. What should you do?",
            options: ["Replace it: grooves", "Reuse it", "Replace it: cracked"], answer: () => 1 } },
        { id: "tires", label: "Check the tire tread", min: 5, cheap: true, result: () => "Good tread on all four tires." },
        { id: "battery", label: "Test the battery", min: 5, result: () => "12.6 volts." }
      ],
      testTip: "Listen first, then look at the part you think is worn.",
      diagnose: {
        options: [
          { id: "pads", label: "The brake pads are worn out" }, { id: "fluid", label: "The brake fluid is low" },
          { id: "rotor", label: "The rotor is cracked" }, { id: "tires", label: "The tires are bald" }
        ]
      },
      variants: [
        { id: "A", cause: "pads", part: "brakePads", side: "front left", mm: 1,
          repair: { type: "hands", scene: "brake", tip: "Loosen the lug nuts on the ground. Lift, then a jack stand before the wheel comes off. Push the piston back before the new pads go in. Pump the pedal before you drive." },
          writeup: { part: "brake pads", cond: "worn out", action: "replaced it" },
          question: { outcome: "5.4", explore: "hydraulics", q: "How does a light push on the pedal squeeze the brakes so hard?",
            options: ["Fluid can't be squeezed, so it carries the push to a bigger piston that pushes harder.", "A small electric motor at each wheel does the squeezing for you, so your foot only turns it on.", "The tires grip the road harder, and that pushes the pads in."], answer: 0,
            why: "That's hydraulics: a small piston pushes fluid, and a bigger piston at the wheel turns it into a bigger force." } },
        { id: "B", cause: "pads", part: "brakePads", side: "front right", mm: 2,
          repair: null,
          writeup: { part: "brake pads", cond: "worn out", action: "replaced it" },
          question: { outcome: "4.4", pic: "brakeHeat", q: "Where does the car's moving energy go when you brake?",
            options: ["It turns into heat in the pads and rotors.", "It goes back into the engine as extra power.", "It disappears once the car stops."], answer: 0,
            why: "Energy doesn't disappear. Friction turns the car's motion energy into heat. That's why brakes get hot." } }
      ]
    },

    /* ------------------------------------------------------------ electrical: no crank */
    {
      id: "deadBattery", title: "Car won't start, just clicks", machine: "car", pay: 50, level: 0,
      customers: ["pyke", "hiltz", "doucette"], sprites: ["carBlue", "carWhite", "carRed"],
      picture: "battery",
      complaint: (v) => v.cause === "drained" ? "I turn the key and it just goes click-click-click. I think I left the dome light on last night." : "I turn the key and it just clicks. The battery's only a year old!",
      tags: { think: "1.2", test: "1.28", diag: "1.28", repair: "1.2", writeup: "1.1" },
      think: {
        tip: "It clicks but the engine doesn't turn. The starter needs a lot of electric current. Think about what feeds the starter.",
        options: [
          { id: "battery", label: "Battery", likely: true }, { id: "cables", label: "Battery cables", likely: true },
          { id: "starter", label: "Starter", likely: "maybe" }, { id: "fuel", label: "Fuel", likely: false },
          { id: "spark", label: "Spark", likely: false }, { id: "brakes", label: "Brakes", likely: false }
        ]
      },
      tests: [
        { id: "lights", label: "Turn on the headlights", min: 2, cheap: true,
          result: (v) => v.cause === "drained" ? "Very dim, and they go out when you turn the key." : "Bright at first, but they go out when you turn the key." },
        { id: "volts", label: "Multimeter: measure the battery voltage", min: 5, meter: true, finds: ["drained"],
          reading: (v) => (v.cause === "drained" ? 11.6 : 12.6),
          result: (v) => v.cause === "drained" ? "11.6 volts." : "12.6 volts.",
          read: { pic: "voltRead", opts: (v) => ({ v: v.cause === "drained" ? 11.6 : 12.6 }), q: "Use the chart. How charged is the battery?",
            options: ["Full", "About half", "Flat (empty)"], answer: (v) => (v.cause === "drained" ? 2 : 0) } },
        { id: "terminals", label: "Look at the battery terminals", min: 3, cheap: true, finds: ["corroded"],
          result: (v) => v.cause === "corroded" ? "White-green crust on the + terminal." : "Clean and tight.",
          read: { pic: "terminalsRead", opts: (v) => ({ crust: v.cause === "corroded" }), q: "Look at the terminals. What do you see?",
            options: ["Clean, shiny metal", "White-green crust", "A cracked battery case"], answer: (v) => (v.cause === "corroded" ? 1 : 0) } },
        { id: "starter", label: "Remove and bench-test the starter", min: 40, result: () => "The starter spins fine on the bench. It wasn't the starter." },
        { id: "fuel", label: "Check the fuel gauge", min: 2, result: () => "Half a tank." }
      ],
      testTip: "Quick checks first: the lights, the voltage and a look at the terminals. Pulling the starter takes a long time.",
      diagnose: {
        options: [
          { id: "drained", label: "The battery is drained" }, { id: "corroded", label: "The battery terminal is corroded" },
          { id: "starter", label: "The starter is broken" }, { id: "fuel", label: "It's out of fuel" }
        ]
      },
      variants: [
        { id: "A", cause: "drained", part: null,
          repair: { type: "hands", scene: "charge", tip: "Red clamp to positive first. Black clamp to bare metal on the engine. Plug in last, and unplug first." },
          writeup: { part: "battery", cond: "drained", action: "charged it" },
          question: { outcome: "1.1", explore: "circuit", q: "Why does a flat battery just click instead of starting the car?",
            options: ["The starter needs lots of current. A flat battery can only work the small click switch.", "The battery has gas in it, and the gas has to warm up first before it can push the starter around.", "The click means the engine is too cold to turn, so it waits."], answer: 0,
            why: "Voltage pushes current through the circuit. Low voltage means not enough current for the big starter motor." } },
        { id: "B", cause: "corroded", part: "terminalKit",
          repair: { type: "hands", scene: "terminals", tip: "Negative (black) cable off first, and back on last. That way your wrench can't make a short." },
          writeup: { part: "battery terminal", cond: "corroded", action: "cleaned it" },
          question: { outcome: "1.2", explore: "circuit", q: "The battery was full. Why did the crust on the terminal stop the car?",
            options: ["The crust adds resistance, so less current gets through.", "The crust slowly drains the gas out of the fuel line.", "The crust makes the battery heavy, so it can't push hard enough to start it."], answer: 0,
            why: "Current needs a complete, clean path. Crust is a bad conductor: it adds resistance and blocks the current." } }
      ]
    }
  ];

  /* Shorthand for the job files that add templates (jobs-small.js, jobs-drive.js, jobs-car.js):
   *   complaint: "text" or { cause: "text", _: "anything else" }
   *   think.options / diagnose: [id, label, likely]
   *   tests[].says: "text" or { cause: "text", _: "otherwise" }. finds = the causes named, unless finds is given.
   *   tests[].read: answer is a number or { cause: n, _: n }; opts is a function or { cause: {...}, _: {...} }
   *   variant.repair: { title, tip, steps: [...] } is an order game; question.answer defaults to 0 (options are shuffled)
   * The right diagnosis is the variant's cause; the right "think" pick is variant.think (or the cause). */
  const byCause = (m, dflt) => (v) => (m[v.cause] !== undefined ? m[v.cause] : m._ !== undefined ? m._ : dflt);
  const opt = (a) => (Array.isArray(a) ? { id: a[0], label: a[1], likely: a[2] } : a);
  function add(t) {
    if (typeof t.complaint !== "function") { const m = t.complaint; t.complaint = typeof m === "string" ? () => m : byCause(m, ""); }
    t.think.options = t.think.options.map(opt);
    t.diagnose = { options: (t.diagnose.options || t.diagnose).map(opt) };
    t.tests.forEach((x) => {
      if (x.says !== undefined) {
        const m = x.says;
        x.result = typeof m === "string" ? () => m : byCause(m, "");
        if (!x.finds && typeof m === "object") x.finds = Object.keys(m).filter((k) => k !== "_");
      }
      const R = x.read;
      if (R && typeof R.answer !== "function") { const a = R.answer; R.answer = typeof a === "number" ? () => a : byCause(a, 0); }
      if (R && R.opts && typeof R.opts !== "function") { const m = R.opts; R.opts = byCause(m, {}); }
    });
    t.variants.forEach((v) => {
      if (v.repair && v.repair.steps && !v.repair.type) v.repair.type = "order";
      if (v.question && v.question.answer === undefined) v.question.answer = 0;
    });
    TEMPLATES.push(t);
    return t;
  }

  return { CUSTOMERS, PARTS, WRITEUP, TEMPLATES, add, get: (id) => TEMPLATES.find((t) => t.id === id) };
})();
