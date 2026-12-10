window.FRG = window.FRG || {};

/**
 * FRG.Life: the town going about its day. People walking the sidewalks, kids on the field, cars driving their lanes,
 * a boat on the bay, gulls, and chimney smoke in the cold months. A map turns it on with `life` (see map-fundy.js).
 *
 *   update(dt, ctx)   moves everything; ctx: { player, riding, hour, season, gfx }
 *   list()            what to draw this frame, in the same form as people for FRG.World.render
 *
 * Everything is a cached picture (FRG.People frames, FRG.Art sprites, two gull frames, one puff of smoke),
 * so a frame only copies pictures. Cars stop for the player and for the car ahead, and block the player like a wall.
 */
FRG.Life = (function () {
  // a place to wander to inside box [x0, y0, x1, y1]: open ground, reached in a straight line without walking
  // through a bench, a tree or the swings (from p, if given). Gives up and stays put after a few tries.
  function pick(box, p) {
    const [x0, y0, x1, y1] = box, W = FRG.World;
    const clear = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay); for (let t = 0; t <= l; t += 0.2) if (W.blocked(ax + (bx - ax) * t / (l || 1), ay + (by - ay) * t / (l || 1))) return false; return !W.blocked(bx, by); };
    for (let k = 0; k < 16; k++) { const x = rnd(x0, x1), y = rnd(y0, y1); if (p ? clear(p.x, p.y, x, y) : !W.blocked(x, y)) return [x, y]; }
    return p ? [p.x, p.y] : [(x0 + x1) / 2, (y0 + y1) / 2];
  }
  let M = null, walkers = [], cars = [], boats = [], gulls = [], puffs = [], chimneys = [], games = [], birds = [], out = [], smokeT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // cars: [facing -x, facing +x]; "@y" gives the same car along y
  const CARS = ["carBlue", "hatchSilver", "vanMaroon", "carRed", "wagonGreen", "truckYellow", "hatchOrange", "carWhite", "vanSky", "carNavy",
    "wagonBeige", "hatchPlum", "truckGrey", "carBlack", "vanWhite", "carTeal", "hatchYellow", "wagonMaroon"].map((n) => [n, n + "F"]);
  function carSprite(look, dx, dy) {
    const pair = CARS[look % CARS.length];
    const name = dx < 0 ? pair[0] : dx > 0 ? pair[1] : dy < 0 ? pair[0] + "@y" : pair[1] + "@y";
    return FRG.Art.get(name);
  }

  // two gull frames and a puff of smoke, drawn once
  let GULL = null, PUFF = null, BALL = null, BASEBALL = null, BSHADOW = null, BIRD = null;
  function pictures() {
    if (GULL) return;
    // a songbird (a robin: brown back, orange breast): sitting, hopping and flying, facing right; flipped for left
    BIRD = [0, 1, 2, 3].map((f) => {
      const cv = document.createElement("canvas"); cv.width = 12; cv.height = 10; const c = cv.getContext("2d");
      const flip = f % 2 === 1, fr = f >> 1;
      if (flip) { c.translate(12, 0); c.scale(-1, 1); }
      if (fr === 0) {
        c.fillStyle = "#5a4636"; c.beginPath(); c.ellipse(5, 6, 3.6, 2.4, -0.2, 0, 7); c.fill();
        c.fillStyle = "#d9773a"; c.beginPath(); c.ellipse(6.4, 6.8, 2, 1.6, 0, 0, 7); c.fill();
        c.fillStyle = "#3a2e26"; c.beginPath(); c.arc(8.4, 4.4, 1.7, 0, 7); c.fill(); c.fillRect(1, 5, 2, 1.2);
        c.fillStyle = "#e0a23b"; c.fillRect(10, 4.2, 1.4, 0.8); c.fillStyle = "#3a2e26"; c.fillRect(5, 8.4, 0.8, 1.6); c.fillRect(6.4, 8.4, 0.8, 1.6);
      } else {
        c.fillStyle = "#5a4636"; c.beginPath(); c.ellipse(6, 6, 3.4, 2, 0, 0, 7); c.fill();
        c.fillStyle = "#d9773a"; c.beginPath(); c.ellipse(6.6, 6.8, 1.8, 1.2, 0, 0, 7); c.fill();
        c.strokeStyle = "#4a3a2e"; c.lineWidth = 1.6; c.lineCap = "round"; c.beginPath(); c.moveTo(1, 2); c.lineTo(5, 5.5); c.lineTo(9, 1.5); c.stroke();
        c.fillStyle = "#e0a23b"; c.fillRect(9.4, 5.4, 1.4, 0.8);
      }
      return cv;
    });
    // a soccer ball, a baseball and a small shadow for a ball in the air
    const dot = (r, fill, marks) => { const cv = document.createElement("canvas"); cv.width = cv.height = r * 2 + 2; const c = cv.getContext("2d"); c.fillStyle = fill; c.beginPath(); c.arc(r + 1, r + 1, r, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 0.8; c.stroke(); if (marks) marks(c, r + 1); return cv; };
    BALL = dot(3.2, "#f6f4ee", (c, m) => { c.fillStyle = "#22262b"; c.beginPath(); c.arc(m, m, 1.2, 0, 7); c.fill(); c.fillRect(m - 2.6, m - 2, 1.2, 1.2); c.fillRect(m + 1.4, m + 0.8, 1.2, 1.2); });
    BASEBALL = dot(2, "#f6f4ee", (c, m) => { c.strokeStyle = "#c8553d"; c.lineWidth = 0.6; c.beginPath(); c.arc(m - 2, m, 1.6, -0.9, 0.9); c.stroke(); });
    BSHADOW = document.createElement("canvas"); BSHADOW.width = 8; BSHADOW.height = 4;
    { const c = BSHADOW.getContext("2d"); c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(4, 2, 3.5, 1.6, 0, 0, 7); c.fill(); }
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
    M = map; walkers = []; cars = []; boats = []; gulls = []; puffs = []; chimneys = []; games = []; birds = [];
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
      } else { const t = pick(w.wander, null); p.x = t[0]; p.y = t[1]; p.tx = p.x; p.ty = p.y; }
      walkers.push(p);
    });
    (L.cars || []).forEach((c) => {
      const r = c.route, segs = [];
      let total = 0;
      const n = c.loop ? r.length : r.length - 1;
      for (let k = 0; k < n; k++) { const a = r[k], b = r[(k + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) }); total += l; }
      cars.push({ def: c, segs, total, d: (c.start || 0) * total, v: 3, wait: 0, look: c.look || 0 });
    });
    // a boat lane can list several boats (sprites): each pass across the bay is a different one
    const boatPick = (b) => FRG.Art.get(b.sprites ? b.sprites[Math.floor(Math.random() * b.sprites.length)] : b.sprite);
    (L.boats || []).forEach((b) => boats.push({ def: b, x: rnd(b.x0, b.x1), s: boatPick(b), pick: boatPick }));
    (L.gulls || []).forEach(([x, y, r], i) => gulls.push({ cx: x, cy: y, r, a: i * 1.7, w: (i % 2 ? 1 : -1) * rnd(0.25, 0.45), lift: rnd(70, 120), f: 0 }));
    (L.chimneys || []).forEach((id) => {
      const b = (map.buildings || []).find((o) => o.id === id); if (!b) return;
      if (b.sprite === "houseSmall") chimneys.push([b.x + 2.375, b.y + 0.475, 74]);
      else chimneys.push([b.x + 2.4, b.y + 0.7, 80]);
    });
    // games: a soccer ball the field walkers chase (soccer), or two people playing catch (catch)
    (L.games || []).forEach((g) => {
      if (g.kind === "soccer") games.push({ def: g, x: (g.box[0] + g.box[2]) / 2, y: (g.box[1] + g.box[3]) / 2, vx: 0, vy: 0 });
      else if (g.kind === "catch") games.push({ def: g, t: 0, from: 0, hold: 1, people: g.at.map((q, i) => ({ look: FRG.People.walker(looks[g.looks[i] % looks.length]), x: q[0], y: q[1], dir: FRG.People.dirOf(g.at[1 - i][0] - q[0], g.at[1 - i][1] - q[1], 8) })) });
    });
    // songbirds on the grass in spring and summer (they fly off if you come close)
    if (map.outdoor) for (let i = 0; i < 7; i++) { const b = { x: 0, y: 0, t: rnd(0, 3), fly: 0, face: Math.random() < 0.5 ? 1 : -1, lift: 0 }; perch(b); birds.push(b); }
    FRG.World.setDynamic(carBlocks);
  }
  // a random spot on the grass for a bird
  function perch(b) {
    for (let k = 0; k < 40; k++) {
      const x = rnd(1, M.W - 1), y = rnd(1, M.H - 1), g = M.ground(Math.floor(x), Math.floor(y));
      if ((g === "grass" || g === "lawn") && !FRG.World.blocked(x, y)) { b.x = x; b.y = y; b.fly = 0; b.lift = 0; b.hide = false; return; }
    }
    b.hide = true;
  }
  function updateBirds(s, ctx) {
    const on = (ctx.season === "Spring" || ctx.season === "Summer") && ctx.hour >= 6 && ctx.hour < 20;
    for (const b of birds) {
      b.on = on && !b.hide;
      if (!b.on) continue;
      if (b.fly > 0) {
        // up and away, then land somewhere else
        b.fly += s; b.x += b.face * 2.4 * s; b.y -= 1.2 * s; b.lift += 40 * s;
        if (b.fly > 3) perch(b);
        continue;
      }
      if (Math.hypot(ctx.player.x - b.x, ctx.player.y - b.y) < 1.8) { b.fly = 0.01; b.face = ctx.player.x - ctx.player.y < b.x - b.y ? 1 : -1; continue; }
      // peck and hop about
      b.t -= s;
      if (b.t <= 0) { b.t = rnd(0.6, 2.4); if (Math.random() < 0.5) { const d = rnd(-0.35, 0.35); b.x += d; b.y += rnd(-0.2, 0.2); b.face = d > 0 ? 1 : -1; b.hop = 0.25; } }
      if (b.hop > 0) b.hop -= s;
    }
  }
  const soccer = () => games.find((g) => g.def.kind === "soccer");
  function updateGames(s, hour, storm, pl, riding) {
    for (const g of games) {
      const hrs = g.def.hours || [8, 19];
      g.on = !storm && hour >= hrs[0] && hour < hrs[1];
      if (!g.on) continue;
      if (g.def.kind === "soccer") {
        // the ball rolls and slows; it bounces back in off the edges of the field
        const [x0, y0, x1, y1] = g.def.box;
        g.x += g.vx * s; g.y += g.vy * s;
        const f = Math.exp(-1.1 * s); g.vx *= f; g.vy *= f;
        if (g.x < x0 || g.x > x1) { g.vx = -g.vx * 0.6; g.x = Math.max(x0, Math.min(x1, g.x)); }
        if (g.y < y0 || g.y > y1) { g.vy = -g.vy * 0.6; g.y = Math.max(y0, Math.min(y1, g.y)); }
        g.spin = (g.spin || 0) + Math.hypot(g.vx, g.vy) * s;
        // the player kicks it by running into it (or rides into it): it shoots off the way you were going
        const pvx = riding ? Math.cos(pl.h) * pl.v : pl.vx || 0, pvy = riding ? Math.sin(pl.h) * pl.v : pl.vy || 0, ps = Math.hypot(pvx, pvy);
        if ((g.kick -= s) <= 0 && ps > 0.5 && Math.hypot(pl.x - g.x, pl.y - g.y) < 0.38 && (g.x - pl.x) * pvx + (g.y - pl.y) * pvy > 0) {
          const k = Math.min(7, 1.6 + ps * 1.3);
          g.vx = pvx / ps * k + rnd(-0.4, 0.4); g.vy = pvy / ps * k + rnd(-0.4, 0.4); g.kick = 0.4;
          if (FRG.Audio) FRG.Audio.sfx("land");
        }
      } else {
        // catch: the ball flies in an arc from one to the other, is held a moment, and goes back
        if (g.hold > 0) { g.hold -= s; if (g.hold <= 0) g.t = 0; continue; }
        g.t += s / 1.1;
        if (g.t >= 1) { g.from = 1 - g.from; g.hold = 0.6 + Math.random() * 1.2; }
      }
    }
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
  let selfCar = null;   // the car looking for room to pull aside doesn't block itself
  function carBlocks(x, y) {
    for (const c of cars) {
      if (!c.on || c.overPlayer || c === selfCar) continue;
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

  // the car on its route, moved sideways by c.off (+ = to its left on the map, along (-dy, dx))
  function place(c) { Object.assign(c, carPos(c)); if (c.off) { c.x -= c.dy * c.off; c.y += c.dx * c.off; } }
  // how far car c could move sideways (side +1 or -1) and stay on the road, clear of walls and other cars
  function room(c, side) {
    const ground = (x, y) => M.ground(Math.floor(x), Math.floor(y)) === "road";
    let ok = 0;
    selfCar = c;
    for (let k = 0.1; k <= 0.91; k += 0.1) {
      const o = (c.off || 0) + side * k, x = c.x - c.dy * (o - (c.off || 0)), y = c.y + c.dx * (o - (c.off || 0));
      const r = rect({ x, y, dx: c.dx, dy: c.dy });
      const pts = [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]], [(r[0] + r[2]) / 2, r[1]], [(r[0] + r[2]) / 2, r[3]], [r[0], (r[1] + r[3]) / 2], [r[2], (r[1] + r[3]) / 2]];
      if (pts.some(([px, py]) => !ground(px, py) || FRG.World.blocked(px, py))) break;
      ok = o;
    }
    selfCar = null;
    return ok;
  }
  /* A player driving (bike, dirt bike or car) toward a car: the car sees where you'll be in the next couple of
     seconds. If you'd pass close, it picks a spot to one side (whichever leaves you the most room) and drives
     there like a car: nose first, or backing up out of your way if you're coming at it. Then back into its lane. */
  function dodge(c, pl, s, riding) {
    let threat = false, lat = 0;
    if (riding && Math.abs(pl.v) > 1.2) {
      const pvx = Math.cos(pl.h) * pl.v, pvy = Math.sin(pl.h) * pl.v;
      const rx = pl.x - c.x, ry = pl.y - c.y, vx = pvx - c.dx * c.v, vy = pvy - c.dy * c.v, vv = vx * vx + vy * vy;
      if (vv > 0.01 && rx * rx + ry * ry < 900) {
        const t = Math.max(0, Math.min(2.8, -(rx * vx + ry * vy) / vv)), qx = rx + vx * t, qy = ry + vy * t;
        if (Math.hypot(qx, qy) < 1.4 && (t > 0 || Math.hypot(rx, ry) < 2)) {
          threat = true;
          lat = qx * -c.dy + qy * c.dx;   // where you'll be, to the car's left (+) or right (-)
        }
      }
    }
    if (threat) {
      c.dodgeT = 1.2;
      // only look for a new spot when needed (the player switched sides, or no spot yet)
      if (c.offWant == null || Math.sign(lat - c.offWant) !== Math.sign(c.offSide || 0)) {
        const a = room(c, 1), b = room(c, -1);
        c.offWant = Math.abs(lat - a) >= Math.abs(lat - b) ? a : b;
        c.offSide = Math.sign(lat - c.offWant) || 1;
      }
    } else if ((c.dodgeT -= s) <= 0) { c.offWant = null; c.offSide = 0; }
    c.plAhead = (pl.x - c.x) * c.dx + (pl.y - c.y) * c.dy > 0;
    return threat;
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
      // in a thunderstorm nobody plays on the open field: the players go home
      p.on = hour >= hrs[0] && hour < hrs[1] && !(ctx.weather === "Thunderstorm" && w.chase);
      if (!p.on) continue;
      if (p.wait > 0) { p.wait -= s; p.phase = -1; continue; }
      let tx, ty;
      const ball = w.chase && soccer();
      if (ball && ball.on) {
        // run at the ball (from your own side of it); close enough and it's a kick toward the other goal
        const goal = w.chase > 0 ? ball.def.box[2] + 0.6 : ball.def.box[0] - 0.6;
        tx = ball.x - Math.sign(goal - ball.x) * 0.3; ty = ball.y + (w.chase > 0 ? 0.15 : -0.15);
        if (Math.hypot(ball.x - p.x, ball.y - p.y) < 0.45 && Math.hypot(ball.vx, ball.vy) < 2.2) {
          const gy = (ball.def.box[1] + ball.def.box[3]) / 2 + rnd(-1.2, 1.2), dx = goal - ball.x, dy = gy - ball.y, l = Math.hypot(dx, dy) || 1, k = rnd(2.4, 4.2);
          ball.vx = dx / l * k + rnd(-0.6, 0.6); ball.vy = dy / l * k + rnd(-0.6, 0.6);
          p.wait = rnd(0.2, 0.7); p.phase = -1; continue;
        }
      } else if (w.path) { tx = w.path[p.seg][0]; ty = w.path[p.seg][1]; }
      else { tx = p.tx; ty = p.ty; }
      const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy);
      const speed = (w.speed || 1) * (w.run ? 2.6 : 1);
      // step aside: stop if the player is right in front
      if (Math.hypot(pl.x - p.x, pl.y - p.y) < 0.7 && (pl.x - p.x) * dx + (pl.y - p.y) * dy > 0) { p.phase = -1; continue; }
      if (dist < 0.05) {
        if (ball && ball.on) { p.phase = -1; continue; }
        if (w.path) {
          const last = w.path.length - 1;
          if (p.fwd && p.seg === last) { p.fwd = false; p.seg--; p.wait = w.pause != null ? w.pause : rnd(1, 4); }
          else if (!p.fwd && p.seg === 0) { p.fwd = true; p.seg++; p.wait = w.pause != null ? w.pause : rnd(1, 4); }
          else p.seg += p.fwd ? 1 : -1;
        } else {
          const t = pick(w.wander, p); p.tx = t[0]; p.ty = t[1];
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
    // from 8 pm to 6 am the streets go quiet: cars that go round the block stay home, and cars passing through
    // come by a tenth as often (each pass, a long gap off the map). About 90% less traffic.
    const late = hour >= 20 || hour < 6;
    for (const c of cars) {
      if (c.rest > 0) { c.rest -= s; if (!late) c.rest = 0; c.on = false; continue; }
      c.on = late ? !c.def.loop && !c.def.day : day || !c.def.day;
      if (!c.on) continue;
      place(c);
      const r = rect(c);
      c.overPlayer = pl.x > r[0] - 0.25 && pl.x < r[2] + 0.25 && pl.y > r[1] - 0.25 && pl.y < r[3] + 0.25;
      const dodging = dodge(c, pl, s, ctx.riding);
      let stop = c.overPlayer || dodging || ahead(c, pl.x, pl.y, 2.3, 0.75);
      if (!stop) for (const o of cars) if (o !== c && o.on && o.x != null && ahead(c, o.x, o.y, 2.6)) { stop = true; break; }
      if (stop) c.wait += s; else c.wait = 0;
      if (stop && c.wait > 5 && !c.overPlayer && !dodging && !ahead(c, pl.x, pl.y, 2.3, 0.75)) stop = false;   // never stuck behind each other for long
      // slow down for corners
      let d = ((c.d % c.total) + c.total) % c.total, toCorner = 99, last = false;
      for (let k = 0; k < c.segs.length; k++) { const sg = c.segs[k]; if (d <= sg.l) { toCorner = sg.l - d; last = k === c.segs.length - 1; break; } d -= sg.l; }
      const top = c.def.speed || 3.4;
      let want = stop ? 0 : (c.def.loop || !last) && toCorner < 1 + top * 0.35 ? 1.6 : top;
      // where it wants to be across the road: the spot it picked to let you by, else its lane (when that's clear again)
      let goal = c.offWant == null ? 0 : c.offWant;
      if (c.offWant == null && Math.abs(c.off || 0) > 0.05) { const r = room(c, -Math.sign(c.off)); if (Math.abs(r - c.off) < 0.05) goal = c.off; }
      const gap = goal - (c.off || 0);
      if (dodging) {
        // still getting there: keep rolling and swerve (slowing down); if it's already stopped and you're coming at it,
        // back away; once there: wait
        want = Math.abs(gap) > 0.06 ? (c.plAhead && c.v < 0.6 ? -1.3 : Math.min(Math.max(c.v, 1.5), 2.2)) : 0;
        if (want < 0) for (const o of cars) if (o !== c && o.on && o.x != null && ahead({ x: c.x, y: c.y, dx: -c.dx, dy: -c.dy }, o.x, o.y, 2.6)) { want = 0; break; }
      } else if (Math.abs(c.off || 0) > 0.3) want = Math.min(want, 2.2);   // easing back into the lane
      const speeding = Math.abs(want) > Math.abs(c.v) && (Math.sign(want) === Math.sign(c.v) || !c.v);
      c.v += Math.max(-(speeding ? 3 : 9) * s, Math.min((speeding ? 3 : 9) * s, want - c.v));
      // steering: the nose turns (not too fast, not too far) so the car drifts toward its goal as it rolls;
      // it can only move sideways by rolling, never by sliding
      const av = Math.abs(c.v), latWant = Math.max(-1.4, Math.min(1.4, gap * 2.4)), amax = 0.5 - 0.06 * Math.min(av, 3.4);
      const aWant = av < 0.05 ? (c.a || 0) : Math.asin(Math.max(-Math.sin(amax), Math.min(Math.sin(amax), latWant / av))) * Math.sign(c.v);
      c.a = (c.a || 0) + Math.max(-1.8 * s, Math.min(1.8 * s, aWant - (c.a || 0)));
      if (Math.abs(c.a) < 0.002 && !gap) c.a = 0;
      c.off = (c.off || 0) + c.v * Math.sin(c.a) * s;
      if (Math.abs(c.off) < 0.01 && !goal && Math.abs(c.a) < 0.03) { c.off = 0; c.a = 0; }
      c.d += c.v * Math.cos(c.a) * s;
      // a car passing through: the next one along is a different car
      if (!c.def.loop && c.d >= c.total) { c.d -= c.total; c.off = 0; c.a = 0; c.offWant = null; c.look = Math.floor(Math.random() * CARS.length); if (late) { c.rest = c.total / top * 9; c.on = false; continue; } }
      place(c);
    }
    updateGames(s, hour, ctx.weather === "Thunderstorm", pl, ctx.riding);
    updateBirds(s, ctx);
    for (const b of boats) { b.x += b.def.speed * s; if (b.x > b.def.x1) { b.x = b.def.x0; b.s = b.pick(b.def); } }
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
    // a new map and no update yet (a race skips update): don't draw the last map's people here
    if (FRG.World.map() !== M) load(FRG.World.map());
    if (!M || !M.life) return out;
    const FY = FRG.People.FOOT_Y;
    for (const p of walkers) if (p.on) out.push({ x: p.x, y: p.y, img: p.look.frame(p.dir, p.phase, p.run), footY: FY, r: 0.2 });
    for (const c of cars) {
      if (!c.on || c.x == null) continue;
      const sp = c.a ? FRG.Art.turned(CARS[c.look % CARS.length][1], Math.atan2(c.dy, c.dx) + c.a) : carSprite(c.look, c.dx, c.dy);
      const fade = Math.min(1, Math.max(0, Math.min(c.x + 1, M.W + 1 - c.x, c.y + 1, M.H + 1 - c.y)) / 2);
      if (fade <= 0) continue;
      out.push({ s: sp, x: c.x - sp.w / 2, y: c.y - sp.d / 2, alpha: fade < 1 ? fade : null, beam: (() => { const h = Math.atan2(c.dy, c.dx) + (c.a || 0); return { x: c.x + Math.cos(h) * 1.0, y: c.y + Math.sin(h) * 1.0, h, k: fade, z: 15, two: 0.27 }; })() });
    }
    for (const b of birds) {
      if (!b.on) continue;
      const f = (b.fly > 0 ? 2 : 0) + (b.face < 0 ? 1 : 0);
      out.push({ x: b.x, y: b.y, img: BIRD[f], footY: 0, r: 0.05, lift: b.lift + (b.hop > 0 ? 3 : 0), top: b.fly > 0.4 });
    }
    for (const g of games) {
      if (!g.on) continue;
      if (g.def.kind === "soccer") out.push({ x: g.x, y: g.y, img: BALL, footY: 1, r: 0.1 });
      else {
        for (const q of g.people) out.push({ x: q.x, y: q.y, img: q.look.frame(q.dir, -1, false), footY: FY, r: 0.2 });
        const a = g.def.at[g.from], b = g.def.at[1 - g.from], t = g.hold > 0 ? 0 : g.t;
        const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        out.push({ x, y, img: BSHADOW, footY: 2, r: 0.05 });
        out.push({ x, y, img: BASEBALL, footY: 0, r: 0.05, lift: 24 + Math.sin(Math.PI * t) * 30 });
      }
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
