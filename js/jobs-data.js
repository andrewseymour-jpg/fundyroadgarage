window.FRG = window.FRG || {};

/**
 * FRG.JobData: the work order templates, customers, parts and the 3C write-up word lists.
 *
 * Every job runs the same six steps (see jobs.js): complaint, think, test, diagnose + repair, write-up, customer question.
 * A template has variants (the actual cause); the variant decides test results, the right diagnosis, the part,
 * the repair minigame, the write-up answer and the customer question. Each step is tagged with an outcome.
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
    tobin: { name: "Chief Laura Tobin", who: "fire chief", look: { skin: "#7a4a2c", hair: "#1c1a1a", shirt: "#8c2f2f", pants: "#2a3440" } }
  };

  // what Bayside Parts sells (cost to the garage)
  const PARTS = {
    sparkPlug: { name: "Small-engine spark plug", cost: 4 },
    brakePads: { name: "Front brake pads (set)", cost: 38 },
    terminalKit: { name: "Battery terminal cleaning kit", cost: 6 },
    chainLube: { name: "Bike chain oil", cost: 5 }
  };

  // 3C write-up: Cause = [part] + [condition], Correction = [action]
  const WRITEUP = {
    part: ["spark plug", "fuel", "air filter", "brake pads", "brake fluid", "battery", "battery terminal", "starter"],
    cond: ["fouled", "stale", "clogged", "worn out", "low", "drained", "corroded", "broken"],
    action: ["replaced it", "drained and refilled it", "cleaned it", "charged it", "topped it up", "adjusted it"]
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
        tip: "An engine needs three things to run: fuel, air and a spark. Start with those.",
        options: [
          { id: "fuel", label: "Fuel", likely: true }, { id: "air", label: "Air", likely: true },
          { id: "spark", label: "Spark", likely: true }, { id: "compression", label: "Compression", likely: "maybe" },
          { id: "oil", label: "Oil", likely: "maybe" }, { id: "circuit", label: "Battery circuit", likely: false }
        ]
      },
      tests: [
        { id: "fuel", label: "Look at and smell the fuel", min: 5, cheap: true,
          result: (v) => v.cause === "fuel" ? "Dark yellow. It smells like old varnish, not gas. This fuel sat all winter." : "Clear, and it smells like fresh gas.", finds: ["fuel"] },
        { id: "spark", label: "Spark tester on the plug wire, then pull the cord", min: 10,
          result: (v) => v.cause === "plug" ? "No spark. The tester stays dark." : "A bright blue spark on every pull.", finds: ["plug"] },
        { id: "plug", label: "Pull the spark plug and look at the tip", min: 5, cheap: true,
          result: (v) => v.cause === "plug" ? "The tip is black and wet with soot. That's a fouled plug." : "The tip is light tan. That looks normal.", finds: ["plug"], picture: (v) => v.cause === "plug" ? "plugFouled" : "plugGood" },
        { id: "air", label: "Check the air filter", min: 5, cheap: true, result: () => "A little dusty, but air flows through it fine." },
        { id: "oil", label: "Check the oil level", min: 3, cheap: true, result: () => "Full, and the oil is clean." },
        { id: "compression", label: "Compression test", min: 20, result: () => "Good compression. The piston, rings and valves are sealing." }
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
        { id: "A", cause: "plug", part: "sparkPlug",
          repair: { type: "gap", title: "Gap the new spark plug", target: 0.76, unit: "mm", tip: "Small engines like this one use a 0.76 mm gap (0.030 inch). Bend the side electrode until the feeler gauge just slides through." },
          writeup: { part: "spark plug", cond: "fouled", action: "replaced it" },
          question: { outcome: "4.5", q: "Why does the mower need a spark?",
            options: ["The spark lights the fuel and air, and the burning gas pushes the piston down.", "The spark charges up the mower's battery.", "The spark keeps the oil warm so it flows."], answer: 0,
            why: "Burning fuel turns chemical energy into heat. The hot gas expands and pushes the piston: heat becomes motion." } },
        { id: "B", cause: "fuel", part: null,
          repair: { type: "order", title: "Replace the stale fuel", tip: "Old fuel has to come out of the tank and the carburetor bowl, or the engine still gets the bad gas.",
            steps: ["Drain the old fuel into a gas can", "Drain the carburetor float bowl", "Fill the tank with fresh fuel", "Prime the engine and pull the cord", "Take the old fuel to hazardous waste"] },
          writeup: { part: "fuel", cond: "stale", action: "drained and refilled it" },
          question: { outcome: "4.4", q: "Where does the mower's energy come from?",
            options: ["Chemical energy stored in the gas", "The spark plug makes it", "The pull cord stores it"], answer: 0,
            why: "Gas stores chemical energy. When it burns, that energy is released as heat, then motion." } }
      ]
    },

    /* ------------------------------------------------------------ brakes: worn pads */
    {
      id: "brakePads", title: "Grinding brakes", machine: "car", pay: 80, level: 0,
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
          result: (v) => `The inner pad has ${v.mm} mm left. New pads are 10 mm. Under 3 mm needs new pads.`, finds: ["pads"], picture: () => "padsWorn" },
        { id: "fluid", label: "Check the brake fluid level", min: 3, cheap: true, result: () => "A little low. That's normal with worn pads: the caliper piston sits further out and holds more fluid." },
        { id: "rotor", label: "Look at the rotor", min: 5, cheap: true, result: () => "Light marks, but still smooth. It can be reused." },
        { id: "tires", label: "Check the tire tread", min: 5, cheap: true, result: () => "Good tread on all four tires." },
        { id: "battery", label: "Test the battery", min: 5, result: () => "12.6 volts. The battery is fine." }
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
          repair: { type: "order", title: "Replace the brake pads", tip: "Loosen the lug nuts while the wheel is still on the ground. Then the car goes up and onto a stand before the wheel comes off. Pump the pedal before you drive.",
            steps: ["Loosen the lug nuts", "Jack up the car and set a jack stand", "Take off the wheel", "Unbolt the caliper and swing it up", "Swap the old pads for new ones", "Push the caliper piston back in", "Bolt the caliper and put the wheel back on", "Pump the brake pedal before driving"] },
          writeup: { part: "brake pads", cond: "worn out", action: "replaced it" },
          question: { outcome: "5.4", q: "How does a light push on the pedal squeeze the brakes so hard?",
            options: ["The pedal pushes brake fluid. Fluid can't be squeezed, so the push moves to a bigger piston at the wheel and gets stronger.", "A motor in each wheel does the squeezing.", "The tires grip the road harder."], answer: 0,
            why: "That's hydraulics: a small piston pushes fluid, and a bigger piston at the wheel turns it into a bigger force." } },
        { id: "B", cause: "pads", part: "brakePads", side: "front right", mm: 2,
          repair: null,
          writeup: { part: "brake pads", cond: "worn out", action: "replaced it" },
          question: { outcome: "4.4", q: "Where does the car's moving energy go when you brake?",
            options: ["It turns into heat in the pads and rotors.", "It goes back into the gas tank.", "It disappears."], answer: 0,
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
          result: (v) => v.cause === "drained" ? "11.6 volts. A full battery reads about 12.6 V. This one is drained." : "12.6 volts. The battery itself is full." },
        { id: "terminals", label: "Look at the battery terminals", min: 3, cheap: true, finds: ["corroded"],
          result: (v) => v.cause === "corroded" ? "White-green crust all over the positive terminal." : "Clean and tight.", picture: (v) => v.cause === "corroded" ? "terminalCrust" : "terminalClean" },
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
          repair: { type: "order", title: "Charge the battery", tip: "Red clamp to positive first. Black clamp to a bare metal ground. Plug the charger in last.",
            steps: ["Connect the red clamp to the positive (+) terminal", "Connect the black clamp to bare metal on the engine", "Plug in the charger and set it to 12 V", "Charge until the meter reads about 12.6 V", "Unplug the charger, then remove the clamps"] },
          writeup: { part: "battery", cond: "drained", action: "charged it" },
          question: { outcome: "1.1", q: "Why does a flat battery just click instead of starting the car?",
            options: ["The starter needs a lot of current. A flat battery can't push enough, so only the small click switch works.", "The battery is full of gas.", "The click means the engine is too cold."], answer: 0,
            why: "Voltage pushes current through the circuit. Low voltage means not enough current for the big starter motor." } },
        { id: "B", cause: "corroded", part: "terminalKit",
          repair: { type: "order", title: "Clean the battery terminals", tip: "Take the negative (black) cable off first, and put it back on last. That way your wrench can't make a short.",
            steps: ["Take the negative (-) cable off first", "Take the positive (+) cable off", "Scrub the posts with baking soda and a wire brush", "Rinse and dry them", "Put the positive (+) cable back on", "Put the negative (-) cable back on last"] },
          writeup: { part: "battery terminal", cond: "corroded", action: "cleaned it" },
          question: { outcome: "1.2", q: "The battery was full. Why did the crust on the terminal stop the car?",
            options: ["The crust adds resistance, so less current gets through the circuit.", "The crust drains the gas tank.", "The crust makes the battery heavier."], answer: 0,
            why: "Current needs a complete, clean path. Crust is a bad conductor: it adds resistance and blocks the current." } }
      ]
    }
  ];

  return { CUSTOMERS, PARTS, WRITEUP, TEMPLATES, get: (id) => TEMPLATES.find((t) => t.id === id) };
})();
