window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * FRG.Maps.garage: inside Fundy Road Garage. The front wall is cut away so you can see in.
 *   Bay 1 (left): today's customer machine.   Bay 2 (back right): the pickup and the dirt bike under tarps.
 *   Workbench and tool chest on the back wall, the parts shelf on the left wall, the work order desk by the door.
 * What appears here depends on the game state (FRG.Game.state): the current job, the bike frame, the bike.
 */
FRG.Maps.garage = (function () {
  const W = 12, H = 9;
  const S = () => (FRG.Game && FRG.Game.state) || {};
  const job = () => (FRG.Jobs ? FRG.Jobs.current() : null);

  const ground = () => "concrete";
  function paint(c, P) {
    const I = FRG.Iso;
    // bay lines
    const line = (x0, y0, x1, y1) => { const [a, b] = P(x0, y0), [e, f] = P(x1, y1); c.strokeStyle = "#e0b23b"; c.lineWidth = 3; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
    line(0.6, 0.4, 0.6, 6.2); line(4.6, 0.4, 4.6, 6.2); line(6.9, 1.2, 6.9, 4.6); line(11.6, 1.2, 11.6, 4.6);
    // the two back walls: along y = 0 (back right) and x = 0 (back left)
    const h = 96;
    I.poly(c, [P(0, 0, 0), P(W, 0, 0), P(W, 0, h), P(0, 0, h)], "#d9cfb8");
    I.poly(c, [P(0, 0, 0), P(0, H, 0), P(0, H, h), P(0, 0, h)], "#e6dcc6");
    // wainscot, bay doors (closed, from inside) and a window
    I.poly(c, [P(0, 0, 0), P(W, 0, 0), P(W, 0, 18), P(0, 0, 18)], "#8f9aa5");
    I.poly(c, [P(0, 0, 0), P(0, H, 0), P(0, H, 18), P(0, 0, 18)], "#9aa5b0");
    for (const [a, b] of [[1, 4.6], [7, 10.8]]) {
      I.poly(c, [P(a, 0, 0), P(b, 0, 0), P(b, 0, 72), P(a, 0, 72)], "#5c8ba8");
      for (let z = 9; z < 72; z += 9) I.poly(c, [P(a, 0, z), P(b, 0, z), P(b, 0, z + 2), P(a, 0, z + 2)], "#7fa6be");
    }
    I.poly(c, [P(0, 2, 34), P(0, 4, 34), P(0, 4, 66), P(0, 2, 66)], "#9fc6d6");
    I.poly(c, [P(0, 2.95, 34), P(0, 3.05, 34), P(0, 3.05, 66), P(0, 2.95, 66)], "#e6dcc6");
    // posters: the four strokes, and a calendar
    I.poly(c, [P(0, 5.5, 40), P(0, 7.9, 40), P(0, 7.9, 74), P(0, 5.5, 74)], "#1f4e79");
    c.save(); const [px, py] = P(0, 6.7, 57); c.setTransform(1, -0.5, 0, 1, px, py); c.fillStyle = "#e8f1f8"; c.font = "700 6px Archivo, Arial"; c.textAlign = "center"; c.fillText("1 INTAKE", 0, -9); c.fillText("2 COMPRESSION", 0, 0); c.fillText("3 POWER", 0, 9); c.fillText("4 EXHAUST", 0, 18); c.restore();
    // edge of the floor at the front (the cut-away wall)
    I.poly(c, [P(0, H, 0), P(W, H, 0), P(W, H, -10), P(0, H, -10)], "#5d636b");
    I.poly(c, [P(W, 0, 0), P(W, H, 0), P(W, H, -10), P(W, 0, -10)], "#4c525a");
  }

  function decor() {
    const st = S();
    const j = job();
    return [
      { sprite: "workbench", x: 4.8, y: 0, w: 2, d: 1 },
      { sprite: "toolChest", x: 11, y: 0, w: 1, d: 1 },
      { sprite: "shelfY", x: 0, y: 1, w: 1, d: 3 },
      { sprite: "desk", x: 9, y: 7, w: 2, d: 1 },
      { sprite: "tarpTruck", x: 7.2, y: 1, w: 3, d: 2 },
      { sprite: "tarpBike", x: 10.6, y: 1, w: 1, d: 2 },
      { sprite: "tires", x: 11, y: 4, w: 1, d: 1 },
      { sprite: "oilDrum", x: 0, y: 5, w: 1, d: 1 },
      { sprite: "charger", x: 0, y: 6, w: 1, d: 1 },
      { sprite: "mowerStand", x: 2, y: 2, w: 2, d: 2, when: () => !!j && j.machine === "mower" },
      { sprite: (j && j.sprite) || "carBlue", x: 1.6, y: 2.6, w: 2, d: 1, when: () => !!j && j.machine === "car" },
      { sprite: "bikeFrame", x: 5.4, y: 1.15, w: 1, d: 1, block: false, when: () => !!st.flags && st.flags.bikeFrame && !st.flags.bikeBuilt },
      { sprite: "bicycle", x: 4.2, y: 7.3, w: 1, d: 1, block: false, when: () => !!st.flags && st.flags.bikeBuilt && !st.riding }
    ];
  }

  return {
    id: "garage", name: "Fundy Road Garage", W, H, outdoor: false, bg: "#1b2027", topPad: 130,
    ground, paint, buildings: [], decor,
    spots: [
      { id: "bay", x: 2.8, y: 4.6, r: 1.6, label: () => { const j = job(); return j ? j.title : "Bay 1"; }, verb: () => (job() ? "work on it" : "look") },
      { id: "desk", x: 10, y: 6.6, r: 1.3, label: "Work orders", verb: "check the work orders" },
      { id: "bench", x: 5.8, y: 1.6, r: 1.2, label: "Workbench", verb: () => (S().flags && S().flags.bikeFrame && !S().flags.bikeBuilt ? "rebuild the bike" : "look") },
      { id: "shelf", x: 1.5, y: 2.5, r: 1.1, label: "Parts shelf", verb: "look" },
      { id: "tarps", x: 9.2, y: 3.6, r: 1.5, label: "Under the tarps", verb: "look" },
      { id: "bike", x: 4.7, y: 7.8, r: 1, label: "Your bicycle", verb: "take it outside", when: () => !!S().flags && S().flags.bikeBuilt && !S().riding }
    ],
    npcs: [
      { id: "mentor", name: "Mr. Ainsley", x: 5.7, y: 3.4, look: { skin: "#d9a27c", hair: "#c9c9c9", shirt: "#5a6b3a", pants: "#3a3a3a" } }
    ],
    exits: [{ x: 3, y: 8.45, r: 1.2, to: "fundy", at: [7, 26.7], label: "Outside", verb: "go outside" }],
    spawn: [3, 7.8]
  };
})();
