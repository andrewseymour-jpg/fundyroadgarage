window.FRG = window.FRG || {};

/**
 * Blueprint drawings for racing (Phase 8): what each part of the race car changes, and why.
 *   finalDrive   a small gear driving a big one (higher ratio: more push, less top speed)
 *   powerWeight  the same engine in a heavy car and a light car
 *   tyreGrip     tread vs a slick, dry and wet
 *   brakeHeat    motion energy -> heat in the rotor
 *   downforce    a wing: air pushes down (grip) and back (drag)
 *   airPump      the engine as an air pump: air and fuel in, exhaust out
 *   springs      a car leaning in a corner on soft springs vs stiff
 *   dyno { pts: [[rpm, W]], redline, noPeak }   power and torque against rpm (a read picture: noPeak hides the answer)
 */
(function () {
  const B = FRG.Blueprint, { line, rect, circ, tag, title, INK, SOFT, HOT, BAD, OK } = B.kit;
  const txt = (c, t, x, y, col, size, align) => { c.save(); c.font = `${size ? 800 : 600} ${size || 12}px Archivo, Arial`; c.fillStyle = col || INK; c.textAlign = align || "center"; c.fillText(t, x, y); c.restore(); };
  const arrow = (c, x0, y0, x1, y1, col, w) => {
    line(c, [[x0, y0], [x1, y1]], col || HOT, w || 2);
    const a = Math.atan2(y1 - y0, x1 - x0);
    line(c, [[x1 - Math.cos(a - 0.5) * 8, y1 - Math.sin(a - 0.5) * 8], [x1, y1], [x1 - Math.cos(a + 0.5) * 8, y1 - Math.sin(a + 0.5) * 8]], col || HOT, w || 2);
  };
  function gear(c, x, y, r, teeth, col) {
    c.save(); c.strokeStyle = col || INK; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : r + 5;
      const a2 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
      if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      if (i < teeth * 2) c.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
    }
    c.stroke(); c.restore();
    circ(c, x, y, 4, col || INK);
  }
  // a side view of a little hatchback: x = left of the body, y = ground line
  function car(c, x, y, s, col) {
    s = s || 1; col = col || INK;
    line(c, [[x, y - 14 * s], [x, y - 30 * s], [x + 22 * s, y - 32 * s], [x + 38 * s, y - 52 * s], [x + 82 * s, y - 52 * s], [x + 100 * s, y - 34 * s], [x + 118 * s, y - 30 * s], [x + 118 * s, y - 14 * s]], col);
    line(c, [[x + 30 * s, y - 14 * s], [x + 88 * s, y - 14 * s]], col);
    circ(c, x + 22 * s, y - 12 * s, 12 * s, col); circ(c, x + 96 * s, y - 12 * s, 12 * s, col);
    line(c, [[x + 42 * s, y - 34 * s], [x + 46 * s, y - 48 * s], [x + 78 * s, y - 48 * s], [x + 90 * s, y - 34 * s], [x + 42 * s, y - 34 * s]], SOFT, 1);
  }

  const DRAW = {
    finalDrive(c) {
      title(c, "Final drive: a small gear turns a big one");
      gear(c, 110, 104, 22, 9);
      gear(c, 196, 104, 58, 23);
      arrow(c, 86, 68, 104, 64, HOT); arrow(c, 236, 42, 252, 56, OK);
      tag(c, "Pinion: turned by the gearbox", 16, 150, 104, 124, INK, 90);
      tag(c, "Ring gear: turns the wheels", 270, 116, 250, 112, INK, 80);
      txt(c, "Ratio = teeth on the ring / teeth on the pinion", 180, 184, HOT);
      txt(c, "Higher ratio: more push, lower top speed", 180, 200, SOFT);
    },
    powerWeight(c) {
      title(c, "Power for each kilogram");
      car(c, 24, 150, 1, INK);
      for (let i = 0; i < 4; i++) rect(c, 54 + i * 14, 106, 12, 10, BAD);
      car(c, 210, 150, 1, INK);
      txt(c, "60 kW, 1100 kg", 84, 172, INK); txt(c, "60 kW, 900 kg", 270, 172, OK);
      tag(c, "Extra weight: seats, spare tire, carpet", 24, 70, 70, 104, BAD, 150);
      txt(c, "Same push, less mass: more speed gained each second", 180, 200, HOT);
    },
    tyreGrip(c) {
      title(c, "Tread or slick?");
      const tyre = (x, tread, wet) => {
        rect(c, x - 40, 70, 80, 90);
        if (tread) for (let i = 0; i < 6; i++) line(c, [[x - 30, 80 + i * 14], [x - 10, 88 + i * 14], [x + 10, 80 + i * 14], [x + 30, 88 + i * 14]], SOFT, 1.5);
        line(c, [[x - 60, 162], [x + 60, 162]], INK, 2);
        if (wet) { c.save(); c.fillStyle = "rgba(120,180,255,.35)"; c.fillRect(x - 60, 156, 120, 6); c.restore(); }
      };
      tyre(90, true, true); tyre(270, false, true);
      tag(c, "Grooves push the water out", 16, 192, 72, 150, OK, 130);
      tag(c, "No grooves: rides on the water", 200, 192, 262, 158, BAD, 140);
      txt(c, "Dry road: a slick has more rubber on the road", 180, 46, HOT);
    },
    brakeHeat(c) {
      title(c, "Brakes turn motion into heat");
      circ(c, 130, 120, 62); circ(c, 130, 120, 20, SOFT);
      for (let i = 0; i < 5; i++) circ(c, 130 + Math.cos(i * 1.257) * 12, 120 + Math.sin(i * 1.257) * 12, 2, SOFT);
      rect(c, 172, 82, 22, 76, HOT);
      for (let i = 0; i < 3; i++) line(c, [[214 + i * 14, 140], [208 + i * 14, 120], [216 + i * 14, 100], [210 + i * 14, 80]], BAD, 1.5);
      tag(c, "Rotor: spins with the wheel", 16, 196, 90, 168, INK, 150);
      tag(c, "Pads squeeze the rotor", 230, 180, 190, 150, HOT, 110);
      tag(c, "Heat. Too much and the brakes fade", 260, 60, 246, 86, BAD, 90);
    },
    downforce(c) {
      title(c, "A wing: grip and drag");
      car(c, 60, 170, 1.3, INK);
      line(c, [[180, 98], [222, 92]], HOT, 4); line(c, [[192, 98], [192, 112]], INK, 1.5); line(c, [[212, 95], [212, 110]], INK, 1.5);
      for (let i = 0; i < 3; i++) arrow(c, 250 + i * 6, 76 + i * 8, 232, 86 + i * 6, SOFT, 1.5);
      arrow(c, 202, 60, 202, 84, OK, 2.5);
      arrow(c, 170, 74, 142, 74, BAD, 2.5);
      tag(c, "Air pushes the car down: more grip", 214, 42, 204, 60, OK, 130);
      tag(c, "Drag holds the car back", 30, 60, 142, 74, BAD, 90);
      txt(c, "Worth it on fast corners; it costs speed on straights", 180, 205, SOFT);
    },
    airPump(c) {
      title(c, "An engine is an air pump");
      rect(c, 140, 70, 80, 110); rect(c, 150, 120, 60, 30, SOFT);
      line(c, [[180, 150], [180, 190]], SOFT, 2);
      line(c, [[60, 80], [150, 80]], INK); line(c, [[60, 96], [150, 96]], INK);
      line(c, [[210, 80], [300, 80]], INK); line(c, [[210, 96], [300, 96]], INK);
      arrow(c, 70, 88, 130, 88, OK); arrow(c, 230, 88, 292, 88, BAD);
      tag(c, "Air and fuel in", 24, 120, 96, 92, OK, 90);
      tag(c, "Exhaust out", 250, 120, 270, 92, BAD, 90);
      tag(c, "Piston: the bang pushes it down", 236, 160, 208, 136, HOT, 110);
      txt(c, "More air in and out = more fuel burned = more power", 180, 206, HOT);
    },
    springs(c) {
      title(c, "Springs in a corner");
      const body = (x, lean, col) => {
        c.save(); c.translate(x, 110); c.rotate(lean); rect(c, -60, -30, 120, 40, col); c.restore();
        circ(c, x - 46, 150, 16); circ(c, x + 46, 150, 16);
        const coil = (cx, top) => { const pts = []; for (let i = 0; i <= 8; i++) pts.push([cx + (i % 2 ? 6 : -6), top + (134 - top) * (i / 8)]); line(c, pts, SOFT, 1.5); };
        coil(x - 46, 120 - lean * 60); coil(x + 46, 120 + lean * 60);
      };
      body(95, 0.16, BAD); body(270, 0.04, OK);
      txt(c, "Soft: leans, tires roll over", 95, 186, BAD); txt(c, "Stiff: stays flat, tires grip", 270, 186, OK);
      txt(c, "A squeezed spring stores energy", 180, 206, SOFT);
    },
    dyno(c, o) {
      title(c, "Dyno: power and torque");
      const pts = o.pts || [], red = o.redline || 6200;
      const X = (r) => 50 + ((r - 1000) / (red - 1000 + 200)) * 270, maxP = Math.max(1, ...pts.map((p) => p[1]));
      const tq = pts.map(([r, p]) => [r, p / (2 * Math.PI * r / 60)]), maxT = Math.max(1, ...tq.map((p) => p[1]));
      const Y = (v, m) => 186 - (v / m) * 130;
      line(c, [[50, 40], [50, 186], [330, 186]], INK, 1.5);
      for (let r = 1000; r <= red; r += 1000) { line(c, [[X(r), 186], [X(r), 190]], SOFT, 1); txt(c, String(r / 1000), X(r), 198, SOFT); }
      txt(c, "rpm (x 1000)", 290, 210, SOFT);
      line(c, [[X(red), 50], [X(red), 186]], BAD, 1);
      txt(c, "Redline", X(red) - 4, 140, BAD, null, "right");
      if (pts.length) {
        line(c, tq.map(([r, t]) => [X(r), Y(t, maxT * 1.15)]), OK, 2);
        line(c, pts.map(([r, p]) => [X(r), Y(p, maxP * 1.05)]), HOT, 2.5);
        const pk = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
        tag(c, "Power", 62, 76, X(pk[0] - 1200), Y(Sim(pk[0] - 1200, pts), maxP * 1.05), HOT, 60);
        const t0 = tq[Math.floor(tq.length * 0.75)];
        tag(c, "Torque (the twist)", 210, 172, X(t0[0]), Y(t0[1], maxT * 1.15), OK, 80);
        if (!o.noPeak) tag(c, `Most power: ${(pk[1] / 1000).toFixed(0)} kW at ${Math.round(pk[0] / 100) * 100} rpm`, 110, 44, X(pk[0]), Y(pk[1], maxP * 1.05), HOT, 130);
      }
    }
  };
  // the power at an rpm, read back off the dyno points
  function Sim(r, pts) { let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - r) < Math.abs(best[0] - r)) best = p; return best[1]; }
  for (const [k, fn] of Object.entries(DRAW)) B.add(k, fn);
})();
