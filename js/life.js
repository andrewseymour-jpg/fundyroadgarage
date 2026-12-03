window.FRG = window.FRG || {};

/**
 * FRG.Life: the town going about its day. People walking the sidewalks, kids on the field, cars driving their lanes,
 * a boat on the bay, gulls, and chimney smoke in the cold months. A map turns it on with `life` (see map-fundy.js).
 *
 *   update(dt, ctx)   moves everything; ctx: { player, hour, season, gfx }
 *   list()            what to draw this frame, in the same form as people for FRG.World.render
 *
 * Everything is a cached picture (FRG.People frames, FRG.Art sprites, two gull frames, one puff of smoke),
 * so a frame only copies pictures. Cars stop for the player and for the car ahead, and block the player like a wall.
 */
FRG.Life = (function () {
  let M = null, walkers = [], cars = [], boats = [], gulls = [], puffs = [], chimneys = [], out = [], smokeT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // cars: [facing -x, facing +x]; "@y" gives the same car along y
  const CARS = [["carBlue", "carBlueF"], ["carRed", "carRedF"], ["carWhite", "carWhiteF"], ["carTeal", "carTealF"], ["truckYellow", "truckYellowF"]];
  function carSprite(look, dx, dy) {
    const pair = CARS[look % CARS.length];
    const name = dx < 0 ? pair[0] : dx > 0 ? pair[1] : dy < 0 ? pair[0] + "@y" : pair[1] + "@y";
    return FRG.Art.get(name);
  }

  // two gull frames and a puff of smoke, drawn once
  let GULL = null, PUFF = null;
  function pictures() {
    if (GULL) return;
    GULL = [0, 1].map((f) => {
      const cv = document.createElement("canvas"); cv.width = 18; cv.height = 10;
      const c = cv.getContext("2d");
      c.strokeStyle = "#f4efe4"; c.lineWidth = 2; c.lineCap = "round";
      c.beginPath(); c.moveTo(1, f ? 2 : 6); c.quadraticCurveTo(5, f ? 1 : 3, 9, 6); c.quadraticCurveTo(13, f ? 1 : 3, 17, f ? 2 : 6); c.stroke();
      c.strokeStyle = "rgba(60,70,80,.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(1, f ? 2 : 6); c.lineTo(3, f ? 2 : 5); c.moveTo(17, f ? 2 : 6); c.lineTo(15, f ? 2 : 5); c.stroke();
      return cv;
    });
    PUFF = document.createElement("canvas"); PUFF.width = 20; PUFF.height = 20;
    const c = PUFF.getContext("2d"), g = c.createRadialGradient(10, 10, 1, 10, 10, 10);
    g.addColorStop(0, "rgba(225,228,232,.9)"); g.addColorStop(1, "rgba(225,228,232,0)");
    c.fillStyle = g; c.fillRect(0, 0, 20, 20);
  }

  /* ------------------------------------------------------------------ setting up a map */
  function load(map) {
    M = map; walkers = []; cars = []; boats = []; gulls = []; puffs = []; chimneys = [];
    const L = map && map.life;
    FRG.World.setDynamic(null);
    if (!L) return;
    pictures();
    const looks = map.looks || [{}];
    (L.walkers || []).forEach((w, i) => {
      const p = { def: w, look: FRG.People.walker(looks[w.look % looks.length]), x: 0, y: 0, dir: 1, phase: -1, wait: 0, seg: 0, fwd: true, t: 0 };
      if (w.path) {
        // start part way along the walk
        const lens = []; let total = 0;
        for (let k = 1; k < w.path.length; k++) { const l = Math.hypot(w.path[k][0] - w.path[k - 1][0], w.path[k][1] - w.path[k - 1][1]); lens.push(l); total += l; }
        let d = (w.start != null ? w.start : (i * 0.37) % 1) * total, k = 0;
        while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
        const a = w.path[k], b = w.path[k + 1], f = lens[k] ? d / lens[k] : 0;
        p.x = a[0] + (b[0] - a[0]) * f; p.y = a[1] + (b[1] - a[1]) * f; p.seg = k + 1;
      } else { const [x0, y0, x1, y1] = w.wander; p.x = rnd(x0, x1); p.y = rnd(y0, y1); p.tx = p.x; p.ty = p.y; }
      walkers.push(p);
    });
    (L.cars || []).forEach((c) => {
      const r = c.route, segs = [];
      let total = 0;
      const n = c.loop ? r.length : r.length - 1;
      for (let k = 0; k < n; k++) { const a = r[k], b = r[(k + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) }); total += l; }
      cars.push({ def: c, segs, total, d: (c.start || 0) * total, v: 3, wait: 0 });
    });
    (L.boats || []).forEach((b) => boats.push({ def: b, x: rnd(b.x0, b.x1), s: FRG.Art.get(b.sprite) }));
    (L.gulls || []).forEach(([x, y, r], i) => gulls.push({ cx: x, cy: y, r, a: i * 1.7, w: (i % 2 ? 1 : -1) * rnd(0.25, 0.45), lift: rnd(70, 120), f: 0 }));
    (L.chimneys || []).forEach((id) => {
      const b = (map.buildings || []).find((o) => o.id === id); if (!b) return;
      if (b.sprite === "houseSmall") chimneys.push([b.x + 2.375, b.y + 0.475, 74]);
      else chimneys.push([b.x + 2.4, b.y + 0.7, 80]);
    });
    FRG.World.setDynamic(carBlocks);
  }

  /* ------------------------------------------------------------------ cars */
  function carPos(c) {
    let d = ((c.d % c.total) + c.total) % c.total;
    for (const s of c.segs) {
      if (d <= s.l) { const f = s.l ? d / s.l : 0; return { x: s.a[0] + (s.b[0] - s.a[0]) * f, y: s.a[1] + (s.b[1] - s.a[1]) * f, dx: s.dx, dy: s.dy }; }
      d -= s.l;
    }
    const s = c.segs[c.segs.length - 1];
    return { x: s.b[0], y: s.b[1], dx: s.dx, dy: s.dy };
  }
  // the car's footprint, a little smaller than its sprite
  const rect = (c) => { const along = 0.9, side = 0.38; return c.dx ? [c.x - along, c.y - side, c.x + along, c.y + side] : [c.x - side, c.y - along, c.x + side, c.y + along]; };
  function carBlocks(x, y) {
    for (const c of cars) {
      if (!c.on || c.overPlayer) continue;
      const r = rect(c);
      if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) return true;
    }
    return false;
  }
  // is (x, y) in front of car c, within dist tiles, in its lane?
  function ahead(c, x, y, dist, half) {
    const rx = x - c.x, ry = y - c.y, along = rx * c.dx + ry * c.dy, side = Math.abs(rx * c.dy - ry * c.dx);
    return along > 0.2 && along < dist && side < (half || 0.6);
  }

  /* ------------------------------------------------------------------ update */
  function update(dt, ctx) {
    if (FRG.World.map() !== M) load(FRG.World.map());
    if (!M || !M.life) return;
    const s = dt / 1000, hour = ctx.hour, pl = ctx.player;
    const day = hour >= 6.5 && hour < 21.5;
    // people walking
    for (const p of walkers) {
      const w = p.def, hrs = w.hours || [6.5, 21.5];
      p.on = hour >= hrs[0] && hour < hrs[1];
      if (!p.on) continue;
      if (p.wait > 0) { p.wait -= s; p.phase = -1; continue; }
      let tx, ty;
      if (w.path) { tx = w.path[p.seg][0]; ty = w.path[p.seg][1]; }
      else { tx = p.tx; ty = p.ty; }
      const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy);
      const speed = (w.speed || 1) * (w.run ? 2.6 : 1);
      // step aside: stop if the player is right in front
      if (Math.hypot(pl.x - p.x, pl.y - p.y) < 0.7 && (pl.x - p.x) * dx + (pl.y - p.y) * dy > 0) { p.phase = -1; continue; }
      if (dist < 0.05) {
        if (w.path) {
          const last = w.path.length - 1;
          if (p.fwd && p.seg === last) { p.fwd = false; p.seg--; p.wait = w.pause != null ? w.pause : rnd(1, 4); }
          else if (!p.fwd && p.seg === 0) { p.fwd = true; p.seg++; p.wait = w.pause != null ? w.pause : rnd(1, 4); }
          else p.seg += p.fwd ? 1 : -1;
        } else {
          const [x0, y0, x1, y1] = w.wander; p.tx = rnd(x0, x1); p.ty = rnd(y0, y1);
          p.wait = w.run ? rnd(0, 1.2) : rnd(1, 5);
        }
        continue;
      }
      const step = Math.min(dist, speed * s);
      p.x += dx / dist * step; p.y += dy / dist * step;
      p.dir = FRG.People.dirOf(dx, dy, 8);
      p.run = !!w.run;
      p.phase = ((p.phase < 0 ? 0 : p.phase) + step / (p.run ? FRG.People.RUN_STRIDE : FRG.People.STRIDE)) % 1;
    }
    // cars: drive, stop for the player and for the car in front
    for (const c of cars) {
      c.on = day || !c.def.day;
      if (!c.on) continue;
      Object.assign(c, carPos(c));
      const r = rect(c);
      c.overPlayer = pl.x > r[0] - 0.25 && pl.x < r[2] + 0.25 && pl.y > r[1] - 0.25 && pl.y < r[3] + 0.25;
      let stop = c.overPlayer || ahead(c, pl.x, pl.y, 2.3, 0.75);
      if (!stop) for (const o of cars) if (o !== c && o.on && o.x != null && ahead(c, o.x, o.y, 2.6)) { stop = true; break; }
      if (stop) c.wait += s; else c.wait = 0;
      if (stop && c.wait > 5 && !c.overPlayer && !ahead(c, pl.x, pl.y, 2.3, 0.75)) stop = false;   // never stuck behind each other for long
      // slow down for corners
      let d = ((c.d % c.total) + c.total) % c.total, toCorner = 99;
      for (const sg of c.segs) { if (d <= sg.l) { toCorner = sg.l - d; break; } d -= sg.l; }
      const want = stop ? 0 : c.def.loop && toCorner < 1.5 ? 1.6 : 3.4;
      c.v += Math.max(-9 * s, Math.min(3 * s, want - c.v));
      c.d += c.v * s;
      if (!c.def.loop && c.d >= c.total) c.d -= c.total;
      Object.assign(c, carPos(c));
    }
    for (const b of boats) { b.x += b.def.speed * s; if (b.x > b.def.x1) b.x = b.def.x0; }
    for (const g of gulls) { g.a += g.w * s; g.f += s * 3.2; }
    // chimney smoke when it's cold
    const smoky = ctx.gfx !== "off" && ctx.season !== "Summer";
    if (smoky) {
      smokeT -= s;
      if (smokeT <= 0) { smokeT = 0.5; for (const [x, y, z] of chimneys) puffs.push({ x, y, z, t: 0, drift: rnd(0.15, 0.35) }); }
    }
    for (const p of puffs) { p.t += s; }
    puffs = puffs.filter((p) => p.t < 3.2);
  }

  /* ------------------------------------------------------------------ drawing list */
  function list() {
    out.length = 0;
    if (!M || !M.life) return out;
    const FY = FRG.People.FOOT_Y;
    for (const p of walkers) if (p.on) out.push({ x: p.x, y: p.y, img: p.look.frame(p.dir, p.phase, p.run), footY: FY, r: 0.2 });
    for (const c of cars) {
      if (!c.on || c.x == null) continue;
      const sp = carSprite(c.def.look, c.dx, c.dy);
      const fade = Math.min(1, Math.max(0, Math.min(c.x + 1, M.W + 1 - c.x)) / 2);
      if (fade <= 0) continue;
      out.push({ s: sp, x: c.x - sp.w / 2, y: c.y - sp.d / 2, alpha: fade < 1 ? fade : null });
    }
    for (const b of boats) out.push({ s: b.s, x: b.x, y: b.def.y - b.s.d / 2, alpha: Math.min(1, Math.max(0, Math.min(b.x + 3, M.W - b.x) / 3)) });
    for (const g of gulls) {
      const x = g.cx + Math.cos(g.a) * g.r, y = g.cy + Math.sin(g.a) * g.r * 0.6;
      out.push({ x, y, img: GULL[Math.floor(g.f) % 2], footY: 0, lift: g.lift + Math.sin(g.f * 0.7) * 6, top: true });
    }
    for (const p of puffs) out.push({ x: p.x + p.t * p.drift, y: p.y - p.t * p.drift * 0.4, img: PUFF, footY: 10, lift: p.z + p.t * 14, alpha: 0.55 * (1 - p.t / 3.2), top: true });
    return out;
  }

  return { load, update, list, map: () => M };
})();
