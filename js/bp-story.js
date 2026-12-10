window.FRG = window.FRG || {};

/**
 * Blueprint drawings for the story (Phase 6): the pickup, the electric car and the storm.
 *
 * Read pictures (the student compares and decides; the picture never names the answer):
 *   shoeRead { mm }        a drum brake shoe's lining next to the new / minimum chart
 *   fuelJar { bad, diesel } a jar of fuel from the tank next to fresh fuel (gone bad / gelled in the cold)
 *   hoseRead { cracked }   a radiator hose next to a good one
 *   pointsRead { mm }      the ignition points gap, with the feeler gauge that fits
 *   compRead { psi }       a compression test: one gauge per cylinder
 * Teaching pictures: headBolts (a cylinder head on the block), evSystem (pack, inverter, motor, 12 V battery),
 *   regen (the motor works as a generator when you slow down), v2l (the car's battery powers the garage),
 *   plowGear (low gear vs high gear on a hill), dieselGel (why diesel turns to jelly in the cold).
 */
(function () {
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT, BAD, OK } = B.kit;
  const txt = (c, t, x, y, col, size, align) => { c.save(); c.font = `${size ? 800 : 600} ${size || 12}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = align || "center"; c.fillText(t, x, y); c.restore(); };
  const fillR = (c, x, y, w, h, col) => { c.save(); c.fillStyle = col; c.fillRect(x, y, w, h); c.restore(); };
  function compare(c, t, leftName, rightName) {
    title(c, t);
    c.save(); c.strokeStyle = SOFT; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(180, 40); c.lineTo(180, 205); c.stroke(); c.restore();
    txt(c, leftName || "Chart: good", 95, 46, SOFT); txt(c, rightName || "This truck", 270, 46, HOT);
  }
  const arrow = (c, x0, y0, x1, y1, col) => {
    line(c, [[x0, y0], [x1, y1]], col || HOT, 2);
    const a = Math.atan2(y1 - y0, x1 - x0);
    line(c, [[x1 - Math.cos(a - 0.5) * 8, y1 - Math.sin(a - 0.5) * 8], [x1, y1], [x1 - Math.cos(a + 0.5) * 8, y1 - Math.sin(a + 0.5) * 8]], col || HOT, 2);
  };

  const DRAW = {
    /* ------------------------------------------------ the pickup: read it yourself */
    shoeRead(c, o) {
      compare(c, "Drum brake shoe: lining thickness", "The chart");
      const shoe = (x, mm, chart) => {
        // the steel shoe (an arc) with its lining on the outside
        c.save(); c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.arc(x, 200, 90, Math.PI * 1.22, Math.PI * 1.78); c.stroke(); c.restore();
        c.save(); c.lineWidth = Math.max(1.5, mm * 3.2); c.strokeStyle = HOT; c.beginPath(); c.arc(x, 200, 92 + mm * 1.6, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); c.restore();
        if (chart) {
          c.save(); c.setLineDash([3, 3]); c.strokeStyle = BAD; c.lineWidth = 1; c.beginPath(); c.arc(x, 200, 92 + 1.5 * 3.2, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); c.restore();
        }
      };
      shoe(95, 5, true); shoe(270, o.mm == null ? 4 : o.mm, false);
      tag(c, "New: 5 mm", 16, 165, 60, 125);
      tag(c, "Minimum: 1.5 mm", 104, 165, 130, 116, BAD, 70);
      tag(c, "Lining", 290, 165, 290, 112);
      txt(c, (o.mm == null ? 4 : o.mm).toFixed(1) + " mm", 270, 200, HOT, 14);
    },
    fuelJar(c, o) {
      compare(c, o.diesel ? "Diesel from the tank, at -25 C" : "Gas from the tank", o.diesel ? "Diesel, warm" : "Fresh gas", o.what);
      const jar = (x, fill, top, layer) => {
        line(c, [[x - 34, 70], [x - 34, 190], [x + 34, 190], [x + 34, 70]], INK, 2);
        rect(c, x - 38, 62, 76, 8);
        fillR(c, x - 32, 190 - top, 64, top - (layer ? 26 : 0), fill);
        if (layer) fillR(c, x - 32, 164, 64, 24, layer);
      };
      if (o.diesel) {
        jar(95, "rgba(255,230,160,.35)", 100);
        jar(270, o.bad ? "rgba(240,240,235,.75)" : "rgba(255,230,160,.35)", 100);
        if (o.bad) for (let k = 0; k < 26; k++) circ(c, 244 + (k * 17) % 54, 98 + (k * 23) % 86, 2.5, null, "rgba(255,255,255,.9)");
        tag(c, "Clear, pours easily", 40, 205, 95, 175, INK, 120);
        tag(c, "Tip the jar and look", 214, 205, 270, 180, HOT, 130);
      } else {
        jar(95, "rgba(255,210,122,.4)", 100);
        jar(270, o.bad ? "rgba(120,70,30,.75)" : "rgba(255,210,122,.4)", 100, o.bad ? "rgba(140,190,230,.5)" : null);
        tag(c, "Clear, light amber", 40, 205, 95, 175, INK, 120);
        tag(c, "Smell it, look at it", 214, 205, 270, 175, HOT, 130);
      }
    },
    hoseRead(c, o) {
      compare(c, "Radiator hose: squeeze it", "A good hose");
      const hose = (x, bad) => {
        c.save(); c.lineWidth = 26; c.strokeStyle = "rgba(234,242,251,.18)"; c.beginPath(); c.moveTo(x - 60, 90); c.quadraticCurveTo(x, 70, x + 10, 130); c.quadraticCurveTo(x + 20, 180, x + 60, 175); c.stroke(); c.restore();
        c.save(); c.lineWidth = 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(x - 60, 78); c.quadraticCurveTo(x - 2, 58, x + 22, 128); c.quadraticCurveTo(x + 30, 168, x + 60, 163); c.moveTo(x - 60, 102); c.quadraticCurveTo(x - 14, 84, x - 2, 132); c.quadraticCurveTo(x + 8, 190, x + 60, 187); c.stroke(); c.restore();
        rect(c, x - 64, 74, 8, 32); rect(c, x + 56, 159, 8, 32);
        if (bad) {
          for (let k = 0; k < 7; k++) line(c, [[x - 6 + k * 3, 104 + k * 7], [x + 6 + k * 3, 100 + k * 7]], BAD, 1.5);
          c.save(); c.strokeStyle = BAD; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + 18, 150, 16, 10, 0.9, 0, 7); c.stroke(); c.restore();
        }
      };
      hose(95, false); hose(270, !!o.cracked);
      tag(c, "Firm, springs back", 16, 205, 70, 92, INK, 120);
      tag(c, "Feel it, look close", 206, 205, 262, 120, HOT, 130);
    },
    pointsRead(c, o) {
      title(c, "Ignition points: the gap when fully open");
      const mm = o.mm == null ? 0.45 : o.mm, g = 4 + mm * 40, y = 132;
      // the cam (6 lobes), with a lobe pushing the rubbing block up
      c.save(); c.beginPath(); for (let k = 0; k <= 90; k++) { const a = (k / 90) * Math.PI * 2, r = 30 + 7 * Math.pow(Math.cos(3 * (a + Math.PI / 2)), 8); c.lineTo(90 + Math.cos(a) * r, 190 + Math.sin(a) * r - 30); } c.stroke(); c.restore();
      circ(c, 90, 160, 5);
      // the moving arm: rubbing block on the cam, the contact at the other end, pivot on the right
      rect(c, 82, y - 8 + 10, 16, 10, HOT);
      line(c, [[90, y + 2], [300, y + 2]], INK, 4); circ(c, 300, y + 2, 6);
      rect(c, 196, y - 6, 20, 6);                                     // moving contact
      rect(c, 196, y - 12 - g, 20, 6); line(c, [[206, y - 12 - g], [206, 62]], INK, 3); line(c, [[190, 62], [222, 62]], INK, 3);   // fixed contact, screwed down
      // the feeler gauge in the gap
      c.save(); c.fillStyle = "rgba(255,210,122,.55)"; c.fillRect(170, y - 6 - g, 80, g); c.restore(); rect(c, 170, y - 6 - g, 80, g, HOT);
      tag(c, "Rubbing block on top of a lobe: points fully open", 16, 60, 90, y + 2, INK, 120);
      tag(c, "The gauge that fits in the gap", 256, 92, 250, y - 6 - g / 2, HOT, 90);
      tag(c, "Pivot", 300, 168, 300, y + 8);
      txt(c, mm.toFixed(2) + " mm", 220, 180, HOT, 20);
      txt(c, "Spec card: 0.40 to 0.50 mm", 220, 205, SOFT);
    },
    compRead(c, o) {
      title(c, "Compression test: one cylinder at a time");
      const psi = o.psi || [150, 148, 152, 149, 151, 150];
      psi.forEach((p, i) => {
        const x = 40 + i * 56, y = 118;
        circ(c, x, y, 22);
        for (let k = 0; k <= 4; k++) { const a = Math.PI * (0.8 + k * 0.35); line(c, [[x + Math.cos(a) * 18, y + Math.sin(a) * 18], [x + Math.cos(a) * 22, y + Math.sin(a) * 22]], SOFT, 1); }
        const a = Math.PI * (0.8 + (p / 200) * 1.4);
        line(c, [[x, y], [x + Math.cos(a) * 17, y + Math.sin(a) * 17]], HOT, 2);
        txt(c, String(p), x, y + 40, HOT, 13);
        txt(c, "Cyl " + (i + 1), x, y - 34, INK);
      });
      txt(c, "psi (pounds per square inch)", 180, 182, SOFT);
      txt(c, "Healthy: all six within 10% of each other", 180, 202, SOFT);
    },

    /* ------------------------------------------------ the pickup: teaching */
    headBolts(c) {
      title(c, "The cylinder head on the block");
      rect(c, 40, 70, 280, 50);                                      // head, seen from above
      for (let k = 0; k < 7; k++) { circ(c, 62 + k * 39, 80, 5); circ(c, 62 + k * 39, 110, 5); }
      rect(c, 40, 130, 280, 6, HOT);                                 // the gasket (side view)
      rect(c, 40, 136, 280, 44);
      tag(c, "Head bolts (14)", 16, 50, 62, 75);
      tag(c, "Head gasket: seals the gap", 200, 196, 220, 134, HOT, 140);
      tag(c, "Block", 16, 196, 60, 170);
    },

    /* ------------------------------------------------ the electric car */
    evSystem(c) {
      title(c, "Electric car: where the energy goes");
      rect(c, 50, 150, 220, 34, HOT);                                // battery pack under the floor
      rect(c, 270, 70, 44, 30);                                      // inverter
      circ(c, 300, 140, 20);                                         // motor
      rect(c, 70, 76, 34, 24);                                       // 12 V battery
      rect(c, 26, 102, 16, 16);                                      // charge port
      line(c, [[270, 160], [292, 160], [292, 100]], HOT, 2);
      line(c, [[292, 100], [292, 120]], INK, 2);
      line(c, [[42, 110], [60, 110], [60, 150]], INK, 2);
      rect(c, 150, 78, 44, 22); line(c, [[104, 88], [150, 88]], SOFT, 1.5); line(c, [[194, 88], [270, 88]], SOFT, 1.5);
      txt(c, "computers", 172, 72, SOFT);
      tag(c, "Battery pack: about 350 V", 60, 202, 120, 184, HOT, 160);
      tag(c, "Inverter: DC to AC for the motor", 196, 52, 280, 70, INK, 160);
      tag(c, "Motor", 236, 135, 282, 140);
      tag(c, "12 V battery: wakes the car's computers", 112, 126, 88, 100, INK, 150);
      tag(c, "Charge port", 16, 60, 34, 102);
    },
    regen(c) {
      title(c, "Regenerative braking");
      circ(c, 90, 120, 34); circ(c, 90, 120, 8);
      txt(c, "MOTOR", 90, 172, INK);
      rect(c, 220, 96, 100, 48, HOT); txt(c, "BATTERY", 270, 121, HOT);
      arrow(c, 136, 108, 214, 108, SOFT); txt(c, "Driving: battery turns the motor", 180, 74, SOFT);
      arrow(c, 214, 134, 136, 134, OK);
      tag(c, "Slowing down: the wheels turn the motor. It works as a generator and charges the battery.", 150, 186, 176, 134, OK, 196);
    },
    v2l(c) {
      title(c, "The car's battery powers the garage");
      rect(c, 26, 120, 100, 40); circ(c, 46, 164, 10); circ(c, 106, 164, 10);
      rect(c, 40, 128, 70, 18, HOT);
      rect(c, 160, 104, 40, 40);
      rect(c, 246, 70, 80, 110);
      line(c, [[126, 136], [160, 124]], HOT, 2); line(c, [[200, 124], [246, 124]], INK, 2);
      tag(c, "Battery: 30 kWh stored", 16, 196, 70, 146, HOT, 120);
      tag(c, "Inverter: up to 3,600 W out", 146, 60, 180, 104, INK, 120);
      tag(c, "Garage: lights, heater, chargers", 248, 196, 286, 180, INK, 100);
      txt(c, "kWh / kW = hours", 76, 100, SOFT);
    },

    /* ------------------------------------------------ the storm */
    plowGear(c) {
      title(c, "Gears: torque vs speed");
      const gearPair = (x, small, big, lbl) => {
        const g = (cx, cy, r, n) => { c.save(); c.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, rr = (i % 4 < 2) ? r + 4 : r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.stroke(); c.restore(); circ(c, cx, cy, 3); circ(c, cx, cy, r * 0.55, SOFT); };
        g(x + small, 110, small, Math.round(small / 2.6)); g(x + small * 2 + big + 4, 110, big, Math.round(big / 2.6));
        txt(c, lbl, x + (small + big) / 2, 168, HOT);
      };
      gearPair(40, 14, 40, "Low gear");
      gearPair(220, 30, 26, "High gear");
      tag(c, "Engine side", 16, 60, 40, 96, SOFT);
      tag(c, "Wheel side", 116, 60, 116, 70, SOFT);
      txt(c, "Small turns big:", 67, 186, INK); txt(c, "slow but strong", 67, 200, INK);
      txt(c, "Big turns small:", 251, 186, INK); txt(c, "fast but weak", 251, 200, INK);
    },
    dieselGel(c) {
      title(c, "Diesel in the cold");
      line(c, [[60, 60], [60, 180]], INK, 2);
      for (let k = 0; k <= 4; k++) { line(c, [[56, 60 + k * 30], [64, 60 + k * 30]], INK, 1); txt(c, (10 - k * 10) + " C", 30, 64 + k * 30, SOFT); }
      fillR(c, 90, 60, 230, 60, "rgba(255,230,160,.18)"); txt(c, "Liquid: flows to the engine", 205, 90, INK);
      fillR(c, 90, 120, 230, 60, "rgba(240,240,235,.25)"); txt(c, "Wax crystals form and plug the filter", 205, 150, HOT);
      tag(c, "Winter diesel and anti-gel keep it liquid colder", 90, 200, 205, 182, OK, 230);
    }
  };
  for (const [k, fn] of Object.entries(DRAW)) B.add(k, fn);
})();
