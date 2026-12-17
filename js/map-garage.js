window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.garage: inside Fundy Road Garage, laid out to match the outside (twice the size: 1 outside tile = 2 here).
 *
 *   The front of the building (the side with the two bay doors and the office door, facing the road) is the
 *   bottom-left edge of this map, cut away to a low wall so you can see in. You come in and go out by the
 *   office door, bottom right, the same door you use outside.
 *     Bay 1 (left, behind the blue roll-up door): today's customer machine, on the lift.
 *     Bay 2 (middle, the open door): the pickup and the dirt bike under tarps.
 *     The office corner (right, by the door): the work order desk, a filing cabinet, the coffee, the "Shop plans"
 *     board on the partition (upgrades, FRG.Upgrades: what you've bought shows up around the garage).
 *     Back wall: the workbench and tool chest behind bay 1, the air compressor, the skill wall. Left wall: the parts shelf.
 * What appears here depends on the game state (FRG.Game.state): the current job, the bike frame, the bike.
 */
FRG.Maps.garage = (function () {
  const W = 12, H = 9;
  // the openings in the front wall (y = H), in x: they line up with the doors on the outside of the building
  const BAY1 = [0.7, 4.3], BAY2 = [5, 8.6], DOOR = [9.5, 10.7];
  const S = () => (FRG.Game && FRG.Game.state) || {};
  const job = () => (FRG.Jobs ? FRG.Jobs.current() : null);
  const I = FRG.Iso, A = FRG.Art;
  const uncovered = () => !!(FRG.Story && FRG.Story.uncovered());
  const restored = () => !!(FRG.Story && FRG.Story.uncovered() && FRG.Story.restored());
  const truckOut = () => !!(FRG.Story && FRG.Story.story().truckAt);

  // low cut-away wall pieces, so the front walls hide nothing but still show where the doors are
  const WALL = "#d9cfb8", WALL_TOP = "#a99f88", WALL_R = "#c9bfa8";
  function lowWall(len, alongY) {
    const key = "gwall_" + len + (alongY ? "y" : "x");
    if (!A.MAKERS[key]) A.MAKERS[key] = () => I.sprite(alongY ? 0.25 : len, alongY ? len : 0.25, 22, (c, P) => {
      I.box(c, P, 0, 0, 0, alongY ? 0.25 : len, alongY ? len : 0.25, 16, alongY ? WALL_R : WALL);
      I.box(c, P, 0, 0, 16, alongY ? 0.25 : len, alongY ? len : 0.25, 3, WALL_TOP);
    }, { noShadow: true });
    return key;
  }
  function post(h) {
    const key = "gpost_" + h;
    if (!A.MAKERS[key]) A.MAKERS[key] = () => I.sprite(0.3, 0.3, h + 4, (c, P) => { I.box(c, P, 0, 0, 0, 0.3, 0.3, h, "#b9ae96"); }, { noShadow: true });
    return key;
  }

  const ground = () => "concrete";
  function paint(c, P) {
    const fill = (pts, col) => I.poly(c, pts.map(([x, y, z]) => P(x, y, z || 0)), col);
    const line = (x0, y0, x1, y1, col, w) => { const [a, b] = P(x0, y0), [e, f] = P(x1, y1); c.strokeStyle = col || "#e0b23b"; c.lineWidth = w || 3; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
    // the office corner has a tile floor
    fill([[9, 4.6], [W - 0.25, 4.6], [W - 0.25, H], [9, H]], "#cfc9bc");
    for (let x = 9.5; x < W; x += 0.5) line(x, 4.6, x, H, "rgba(0,0,0,.06)", 1);
    for (let y = 5.1; y < H; y += 0.5) line(9, y, W, y, "rgba(0,0,0,.06)", 1);
    // daylight through the open door of bay 2 and the office door
    fill([[BAY2[0], H - 2.2], [BAY2[1], H - 2.2], [BAY2[1], H], [BAY2[0], H]], "rgba(255,240,200,.16)");
    fill([[DOOR[0], H - 1.2], [DOOR[1], H - 1.2], [DOOR[1], H], [DOOR[0], H]], "rgba(255,240,200,.18)");
    // bay lines: each bay is a box painted on the floor, from its door to the back
    const box = (x0, x1, y0) => { line(x0, y0, x0, H - 0.1); line(x1, y0, x1, H - 0.1); line(x0, y0, x1, y0); };
    box(BAY1[0] + 0.1, BAY1[1] - 0.1, 2.2); box(BAY2[0] + 0.1, BAY2[1] - 0.1, 1.6);
    // painted words in the bays, and an arrow to the door
    const word = (x, y, t, size) => { c.save(); const [px, py] = P(x, y); c.setTransform(1, 0.5, -1, 0.5, px, py); c.fillStyle = "rgba(224,178,59,.75)"; c.font = `800 ${size || 20}px Archivo, Arial`; c.textAlign = "center"; c.fillText(t, 0, 0); c.restore(); };
    word(2.5, H - 0.9, "BAY 1"); word(6.8, H - 0.9, "BAY 2");
    word(10.1, H - 1.9, "EXIT", 14);
    // the door mat
    fill([[DOOR[0] + 0.1, H - 0.9], [DOOR[1] - 0.1, H - 0.9], [DOOR[1] - 0.1, H - 0.1], [DOOR[0] + 0.1, H - 0.1]], "#4a3a30");
    // oil stain under the lift
    c.fillStyle = "rgba(30,30,30,.18)"; const [ox, oy] = P(2.6, 5.4); c.beginPath(); c.ellipse(ox, oy, 26, 11, 0, 0, 7); c.fill();

    // the two back walls: along y = 0 (back right) and x = 0 (back left)
    const h = 96;
    fill([[0, 0, 0], [W, 0, 0], [W, 0, h], [0, 0, h]], "#d9cfb8");
    fill([[0, 0, 0], [0, H, 0], [0, H, h], [0, 0, h]], "#e6dcc6");
    fill([[0, 0, 0], [W, 0, 0], [W, 0, 18], [0, 0, 18]], "#8f9aa5");
    fill([[0, 0, 0], [0, H, 0], [0, H, 18], [0, 0, 18]], "#9aa5b0");
    // windows: one on the back wall (the skill wall hangs where the other was, see FRG.Skills), one on the left
    for (const [a, b] of [[8.4, 10.4]]) { fill([[a, 0, 38], [b, 0, 38], [b, 0, 70], [a, 0, 70]], "#9fc6d6"); fill([[(a + b) / 2 - 0.05, 0, 38], [(a + b) / 2 + 0.05, 0, 38], [(a + b) / 2 + 0.05, 0, 70], [(a + b) / 2 - 0.05, 0, 70]], "#d9cfb8"); }
    fill([[0, 5, 38], [0, 7, 38], [0, 7, 70], [0, 5, 70]], "#9fc6d6");
    // pegboard above the workbench, with tool outlines
    fill([[0.8, 0, 30], [3.4, 0, 30], [3.4, 0, 78], [0.8, 0, 78]], "#c8b48a");
    for (let k = 0; k < 7; k++) { const x = 1 + k * 0.33; fill([[x, 0, 50 + (k % 2) * 8], [x + 0.12, 0, 50 + (k % 2) * 8], [x + 0.12, 0, 70], [x, 0, 70]], ["#c8553d", "#3f6e8c", "#6b7480"][k % 3]); }
    // the electrical panel, between the windows, with its conduit up to the ceiling
    fill([[7.55, 0, 30], [8.25, 0, 30], [8.25, 0, 64], [7.55, 0, 64]], "#7d8791");
    fill([[7.62, 0, 33], [8.18, 0, 33], [8.18, 0, 61], [7.62, 0, 61]], "#9aa4ad");
    for (let k = 0; k < 5; k++) fill([[7.7, 0, 37 + k * 4.6], [8.1, 0, 37 + k * 4.6], [8.1, 0, 39.6 + k * 4.6], [7.7, 0, 39.6 + k * 4.6]], "#3d4852");
    fill([[7.86, 0, 64], [7.94, 0, 64], [7.94, 0, 96], [7.86, 0, 96]], "#8f9aa5");
    // posters: the four strokes, and a safety sign
    fill([[0, 1.4, 44], [0, 3.8, 44], [0, 3.8, 82], [0, 1.4, 82]], "#1f4e79");
    c.save(); { const [px, py] = P(0, 2.6, 66); c.setTransform(1, -0.5, 0, 1, px, py); } c.fillStyle = "#e8f1f8"; c.font = "700 6px Archivo, Arial"; c.textAlign = "center";
    c.fillText("THE FOUR STROKES", 0, -10); c.fillText("1 INTAKE   2 COMPRESSION", 0, 0); c.fillText("3 POWER   4 EXHAUST", 0, 9); c.restore();
    fill([[10.6, 0, 40], [11.6, 0, 40], [11.6, 0, 62], [10.6, 0, 62]], "#f6d58e");
    c.save(); { const [px, py] = P(11.1, 0, 52); c.setTransform(1, 0.5, 0, 1, px, py); } c.fillStyle = "#1f2328"; c.font = "800 6px Archivo, Arial"; c.textAlign = "center"; c.fillText("SAFETY", 0, -2); c.fillText("GLASSES ON", 0, 6); c.restore();
    // the edge of the floor (where the front walls are cut away)
    fill([[0, H, 0], [W, H, 0], [W, H, -10], [0, H, -10]], "#5d636b");
    fill([[W, 0, 0], [W, H, 0], [W, H, -10], [W, 0, -10]], "#4c525a");
  }

  // the customer's machine on the lift: small engines sit on a stand, vehicles on the lift (turned to run along y)
  const BAY = {
    mower: ["mowerStand", 1.6, 4.2, 2, 2], generator: ["gensetStand", 1.6, 4.2, 2, 2], chainsaw: ["sawStand", 1.6, 4.2, 2, 2],
    outboard: ["outboardStand", 1.6, 4.2, 2, 2], atv: ["atv@y", 2, 3.8, 1, 2], tractor: ["tractor@y", 2, 3.8, 1, 2], splitter: ["splitter@y", 2, 3.8, 1, 2], snowblower: ["snowblowerIn", 2.1, 4.7, 1, 1],
    plow: ["plowTruck@y", 2, 3.1, 1, 3], bus: ["bus@y", 2, 3.1, 1, 3], fire: ["fireTruck@y", 2, 3.1, 1, 3], excavator: ["excavator@y", 1.9, 3.6, 1, 2],
    resurfacer: ["resurfacer@y", 2, 3.8, 1, 2]
  };
  function bayMachine(j, carSprite) {
    if (!j || (FRG.Onsite && FRG.Onsite.site(j))) return [];
    const b = j.machine === "car" ? [carSprite, 2, 3.8, 1, 2] : BAY[j.machine];
    return b ? [{ sprite: b[0], x: b[1], y: b[2], w: b[3], d: b[4] }] : [];
  }
  function decor() {
    const st = S(), f = st.flags || {};
    const j = job();
    const carSprite = ((j && j.sprite) || "carBlue") + "@y";
    const pieces = [
      // front wall (y = H): wall, bay 1 door, wall, bay 2 door, wall, office door, wall
      { sprite: lowWall(0.7, false), x: 0, y: H - 0.25, w: 0.7, d: 0.25 },
      { sprite: lowWall(0.7, false), x: BAY1[1], y: H - 0.25, w: 0.7, d: 0.25 },
      { sprite: lowWall(0.9, false), x: BAY2[1], y: H - 0.25, w: 0.9, d: 0.25 },
      { sprite: lowWall(1.3, false), x: DOOR[1], y: H - 0.25, w: 1.3, d: 0.25 },
      // door posts, a little taller, so the openings read as doors
      ...[BAY1[0], BAY1[1], BAY2[0], BAY2[1], DOOR[0], DOOR[1]].map((x) => ({ sprite: post(30), x: x - 0.15, y: H - 0.3, w: 0.3, d: 0.3 })),
      // right wall (x = W)
      { sprite: lowWall(H - 0.25, true), x: W - 0.25, y: 0, w: 0.25, d: H - 0.25 },
      // a low partition between bay 2 and the office
      { sprite: lowWall(2.4, true), x: 9, y: 4.6, w: 0.25, d: 2.4 },
      // bay 1: the lift, and the customer's machine on it
      { sprite: "liftPost", x: 1.1, y: 4.6, w: 0.4, d: 0.4 },
      { sprite: "liftPost", x: 3.5, y: 4.6, w: 0.4, d: 0.4 },
      ...bayMachine(j, carSprite),
      // back wall: workbench and tool chest behind bay 1, compressor
      { sprite: "workbench", x: 0.8, y: 0, w: 2, d: 1 },
      { sprite: "toolChest@y", x: 3.2, y: 0, w: 1, d: 1 },
      { sprite: "compressor", x: 4.4, y: 0.1, w: 1, d: 1 },
      // the skill wall: a pegboard with a tool for each skill you have earned (FRG.Skills)
      ...(FRG.Skills ? [{ sprite: FRG.Skills.wallSprite(), x: 4.7, y: 0, w: 2.7, d: 0.08, block: false, flat: true }] : []),
      ...(FRG.Flip ? FRG.Flip.garageDecor() : []),
      { sprite: "bikeFrame", x: 1.4, y: 1.15, w: 1, d: 1, block: false, when: () => f.bikeFrame && !f.bikeBuilt },
      // left wall: parts shelf, oil drum, battery charger
      { sprite: "shelfY", x: 0, y: 4.4, w: 1, d: 3 },
      { sprite: "oilDrum", x: 0, y: 7.6, w: 1, d: 1 },
      { sprite: "charger", x: 0, y: 3.2, w: 1, d: 1 },
      // bay 2: the old pickup and the dirt bike under tarps, nose out toward the door
      { sprite: "tarpTruck@y", x: 5.7, y: 1.6, w: 2, d: 3, when: () => !uncovered() },
      { sprite: "truckOldF@y", x: 6.2, y: 2.4, w: 1, d: 2, when: () => uncovered() && !restored() },
      { sprite: "truckOliveF@y", x: 6.2, y: 2.4, w: 1, d: 2, when: () => restored() && !truckOut() },
      { sprite: "tarpBike@y", x: 7.9, y: 2, w: 1, d: 1, when: () => !f.dirtFound },
      { sprite: "dirtBike@y", x: 7.85, y: 1.6, w: 1, d: 2, block: false, when: () => f.dirtFound && FRG.Game.bikeInGarage("dirt") },
      { sprite: "tires", x: 11, y: 0.2, w: 1, d: 1 },
      // the small-engine stand (Apprentice Level 1)
      { sprite: "engineStand", x: 9.6, y: 1.2, w: 1, d: 1 },
      // office corner
      { sprite: FRG.Upgrades ? FRG.Upgrades.deskSprite() : "deskW", x: 10.75, y: 4.8, w: 1, d: 2 },
      // upgrades you've bought, and the "Shop plans" board (FRG.Upgrades)
      ...(FRG.Upgrades ? FRG.Upgrades.decor() : []),
      // the thank-you board: cards from happy customers and the shop's milestones (FRG.Rewards)
      ...(FRG.Rewards ? FRG.Rewards.decor() : []),
      { sprite: "fileCabinetW", x: 10.75, y: 6.9, w: 1, d: 1 },
      { sprite: "coffee", x: 10.75, y: 7.9, w: 1, d: 1 }
    ];
    return pieces;
  }

  return {
    id: "garage", name: "Fundy Road Garage", W, H, outdoor: false, bg: "#1b2027", topPad: 130,
    ground, paint, buildings: [], decor,
    spots: [
      { id: "bay", x: 2.6, y: 6.6, r: 1.8, label: () => { const j = job(); return j ? j.title : "Bay 1"; }, verb: () => (job() ? "work on it" : "look") },
      { id: "desk", x: 10.3, y: 5.8, r: 1.1, label: "Work orders", verb: "check the work orders" },
      { id: "bench", x: 1.8, y: 1.6, r: 1.2, label: "Workbench", verb: () => (S().flags && S().flags.bikeFrame && !S().flags.bikeBuilt ? "rebuild the bike" : "look") },
      { id: "shelf", x: 1.4, y: 5.9, r: 1.1, label: "Parts shelf", verb: "look" },
      { id: "pickup", x: 6.6, y: 5.5, r: 1.2, label: () => (restored() ? "The shop truck" : uncovered() ? "The old pickup" : "Under the big tarp"), verb: () => (restored() ? "drive somewhere" : uncovered() ? "work on it" : "look"),
        when: () => !truckOut(), use: () => FRG.Story.pickup() },
      { id: "tarps", x: 8.5, y: 4.3, r: 1.0, label: () => (S().flags && S().flags.dirtFound ? "The dirt bike" : "Under the small tarp"), verb: () => { const f = S().flags || {}; return f.dirtReady ? "ride it out" : f.dirtFound ? "work on it" : "look"; } },
      { id: "engineStand", x: 10.1, y: 2.75, r: 1.1, label: "Small-engine stand", verb: "work on the engine" },
      { id: "panel", x: 8.3, y: 0.85, r: 0.8, label: "Electrical panel", verb: () => (FRG.Shop.billDue() ? "pay the power bill" : "check the power use") },
      { id: "compressor", x: 4.9, y: 1.45, r: 0.8, label: "Air compressor", verb: () => (FRG.Shop.power().drained === S().dayCount ? "look" : "drain the tank") },
      { id: "skills", x: 6.05, y: 1.0, r: 0.9, label: "Skill wall", verb: "look", use: () => FRG.Skills.open() },
      { id: "waste", x: 1.25, y: 8.1, r: 0.9, label: "Waste corner", verb: "look" },
      { id: "plans", x: 9.5, y: 6.5, r: 0.35, label: "Shop plans", verb: "look at upgrades", use: () => FRG.Upgrades.open() },
      { id: "thanks", x: 9.5, y: 5.25, r: 0.35, label: "Thank-you board", verb: "read the cards", use: () => FRG.Rewards.open() }
    ],
    npcs: [
      // at the garage by day; evenings he's at home (in_mentor, 7 to 11 pm)
      { id: "mentor", name: "Mr. Ainsley", x: 4.6, y: 5.2, dir: 3, look: { skin: "#d9a27c", hair: "#c9c9c9", shirt: "#5a6b3a", pants: "#3a3a3a" },
        when: () => { const h = ((S().timeMin || 0) / 60) % 24; return h >= 6 && h < 19; } }
    ],
    // the goal arrow goes round the office partition (x 9 to 9.25, y 4.6 to 7), by whichever end is nearer
    guideVia: (p, t) => {
      if ((p.x < 9.125) === (t.x < 9.125)) return null;
      const y = p.y + (t.y - p.y) * (9.125 - p.x) / (t.x - p.x);   // where the straight way meets the partition's line
      if (y < 4.4 || y > 7.2) return null;
      const left = p.x < 9.125, endY = p.y < 5.8 ? 3.9 : 7.7;
      if (p.y > 7.05 || p.y < 4.55) return [left ? 9.7 : 8.55, endY];   // past its end: now cross over
      return [left ? 8.75 : 9.5, endY];
    },
    // the office door, the same one you came in by
    exits: [{ x: 10.1, y: 8.75, r: 0.9, to: "fundy", at: [9.05, 26.8], label: "Outside", verb: "go outside" }],
    spawn: [10.1, 8.1]
  };
})();
