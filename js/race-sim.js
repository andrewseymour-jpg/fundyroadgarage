window.FRG = window.FRG || {};

/**
 * FRG.RaceSim: the physics of a race, with no drawing (FRG.Race draws it and runs the menus).
 *
 *   spec(setup)          a car's numbers (mass, power, gears, grip, drag, downforce, brakes) from its parts
 *   start(track, cars, opts)   a new race: cars = [{ id, name, col, spec, ai: { skill } | null }], opts { laps, wet, reverse }
 *   step(race, dt, input)      move everything on; input { go, brake, steer } for the player's car (ai: null)
 *   powerAt(spec, rpm)   engine power (W) at an rpm, for the dyno
 *
 * Units: positions in tiles (1 tile = track.M metres), speed in m/s, forces in N. The car is front-wheel drive with
 * a 3-speed gearbox that shifts itself; the final drive ratio (spec.fd) is the gearing the player tunes.
 * Grip: a corner needs v^2 / R of sideways push; the tyres give mu x (g + downforce / mass). Ask for more and the
 * car runs wide and scrubs speed. Brakes turn speed into heat; past their heat limit they fade.
 */
FRG.RaceSim = (function () {
  const G = 9.81, RHO = 1.2;
  const GEARS = [3.4, 2.3, 1.6];
  const RW = 0.3, REDLINE = 5600;
  const CIRC = 2 * Math.PI * RW;

  /* ------------------------------------------------------------------ a car's numbers */
  // setup: { power: +fraction, mass: -kg, tyres: "street"|"sport"|"slick", susp: +fraction, brake: { cap, force },
  //          spoiler: bool, fd: final drive ratio, oil: +fraction }
  const TYRES = { street: { mu: 1.08, wet: 0.78 }, sport: { mu: 1.22, wet: 0.76 }, slick: { mu: 1.38, wet: 0.5 } };
  function spec(set) {
    set = set || {};
    const t = TYRES[set.tyres] || TYRES.street;
    return {
      mass: 1080 - (set.mass || 0),
      power: 56000 * (1 + (set.power || 0)),
      fd: set.fd || 4.2,
      mu: t.mu * (1 + (set.susp || 0)), wetK: t.wet,
      cda: 0.72 + (set.spoiler ? 0.07 : 0),
      df: set.spoiler ? 0.55 : 0,                      // downforce, N per (m/s)^2
      brakeF: 9000 * (1 + ((set.brake && set.brake.force) || 0)),
      brakeCap: 1.6e6 * (1 + ((set.brake && set.brake.cap) || 0)),
      tyres: set.tyres || "street"
    };
  }
  // engine power at an rpm (0..1 of the most): torque peaks in the middle of the range, so power (torque x rpm)
  // peaks near 85% of the redline and falls off low down
  const tq = (r) => 1 - 2.2 * (r - 0.64) * (r - 0.64);
  const PEAK = (() => { let m = 0; for (let r = 0; r <= 1; r += 0.005) m = Math.max(m, r * tq(r)); return m; })();
  function curve(r) { return Math.max(0.08, (r * tq(r)) / PEAK); }
  const powerAt = (s, rpm) => s.power * curve(Math.min(rpm, REDLINE) / REDLINE);
  const rpmAt = (v, gear, fd) => (Math.abs(v) / CIRC) * 60 * GEARS[gear] * fd;
  // the best gear at a speed: the most power without going past the redline
  function bestGear(v, fd) {
    let g = 0, best = -1;
    for (let k = 0; k < GEARS.length; k++) { const r = rpmAt(v, k, fd); if (r > REDLINE) continue; const p = curve(Math.max(r, 2400) / REDLINE); if (p > best + 0.01) { best = p; g = k; } }
    if (best < 0) return { gear: GEARS.length - 1, limit: true };
    return { gear: g, limit: false };
  }
  const topSpeed = (fd) => (REDLINE / 60 / (GEARS[GEARS.length - 1] * fd)) * CIRC;   // m/s at the rev limiter

  /* ------------------------------------------------------------------ a race */
  function start(track, cars, opts) {
    const T = track, N = T.N, o = Object.assign({ laps: 4, wet: false }, opts || {});
    const race = { T, laps: o.laps, wet: !!o.wet, time: 0, go: 0, countdown: o.countdown == null ? 3 : o.countdown, cars: [], done: false, order: [] };
    cars.forEach((c, g) => {
      const back = 6 + g * 5, i = (N - back) % N, side = g % 2 ? 1 : -1;
      const p = T.pts[i], n = T.nrm[i];
      race.cars.push(Object.assign({
        x: p[0] + n[0] * side * 1.0, y: p[1] + n[1] * side * 1.0, h: T.dir[i], v: 0, steer: 0, gear: 0, rpm: 1100,
        prog: -back, idx: i, lap: 0, lapStart: 0, laps: [], best: null, finished: false, finishT: null,
        heat: 0, lane: side * 0.7, limit: false, slide: false, off: false, fade: 1,
        tel: { limiter: 0, slide: 0, off: 0, fade: 0, top: 0, wall: 0 }
      }, c));
    });
    return race;
  }

  // how fast the steering can turn the nose (rad/s) at a speed: quick when slow, and at speed just past what the
  // tyres can follow (gw, the turn rate grip allows), so a held key turns tight and the front leads; brake while
  // turning (x1.5) to step the tail out for a drift
  const steerMax = (sp, gw) => Math.min(3.8, 56 / (sp + 9), gw == null ? 9 : gw * 1.2 + 0.3);
  const FRONT = 0.38;   // tiles from the middle of the car to the front wheels
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function lateral(race, c) {
    const s = c.spec, mu = s.mu * (race.wet ? s.wetK : 1) * (c.off ? 0.55 : 1);
    return { mu, alat: mu * (G + (s.df * c.v * c.v) / s.mass) };
  }

  // the computer drivers: aim along the track (inside of the corner a little), and brake for what's coming
  function aiInput(race, c) {
    const T = race.T, N = T.N, s = c.spec, k = (c.ai || c.auto).skill;
    const look = Math.round((2.2 + Math.max(0, c.v) / T.M * 0.32) / T.STEP);
    const j = (c.idx + look) % N, cj = T.curv[(c.idx + look + 4) % N];
    const inside = Math.sign(cj) * 1.0 * Math.min(1, Math.abs(cj) / 0.09);   // a left turn (curv < 0) is on the left
    // move over to pass a slower car just ahead
    let lane = c.lane;
    for (const o of race.cars) {
      if (o === c || o.finished) continue;
      const ahead = ((o.prog - c.prog) % N + N) % N;
      if (ahead > 0.5 && ahead < 6 / T.STEP && o.v < c.v + 1.5) {
        const latO = T.near(o.x, o.y, o.idx).lat, latC = T.near(c.x, c.y, c.idx).lat;
        if (Math.abs(latO - latC) < 1.2) lane = latO > 0 ? -1.3 : 1.3;
      }
    }
    c.lane += (lane - c.lane) * 0.05;
    const off = Math.max(-1.6, Math.min(1.6, inside * 0.8 + c.lane * 0.6));
    const tx = T.pts[j][0] + T.nrm[j][0] * off, ty = T.pts[j][1] + T.nrm[j][1] * off;
    let d = Math.atan2(ty - c.y, tx - c.x) - c.h;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    // turn as fast as the heading error asks, but no harder than the tyres can take
    const Lc = lateral(race, c), sp = Math.max(1, Math.abs(c.v)), maxW = steerMax(sp, Lc.alat / sp);
    const cap = Math.min(maxW, (1.1 * Lc.alat) / sp);
    const steer = Math.max(-cap, Math.min(cap, d * 3.2)) / maxW;
    // the fastest safe speed now, given every corner in the next 40 tiles and how hard the car can brake
    const L = lateral(race, c), aBr = Math.min(s.brakeF * c.fade / s.mass, L.mu * G) * 0.92 * k;
    let allow = 99;
    for (let q = 2; q < 80; q += 2) {
      const cv = Math.abs(T.curv[(c.idx + q) % N]);
      if (cv < 0.004) continue;
      const R = T.M * Math.max(1, 1 / cv - 1.1), vc = Math.sqrt(k * k * L.mu * (G + (s.df * 400) / s.mass) * R);   // the inside line is tighter than the centre
      const dist = q * T.STEP * T.M;
      allow = Math.min(allow, Math.sqrt(vc * vc + 2 * aBr * dist));
    }
    return { go: c.v < allow - 0.4, brake: c.v > allow + 0.6, steer, part: c.v < allow ? 1 : 0 };
  }

  function stepCar(race, c, inp, dt) {
    const T = race.T, s = c.spec, M = T.M;
    if (race.countdown > 0) { c.v = 0; c.rpm = inp.go && !c.ai ? 4200 : 1100; return; }   // on the grid: held on the brakes, no rolling
    if (c.finished) inp = { go: false, brake: c.v > 12, steer: 0 };
    // where is the car: on the track, on the kerb, or off in the sand
    const nr = T.near(c.x, c.y, c.idx);
    c.idx = nr.i;
    c.off = nr.d > T.HALF + 0.5;
    const L = lateral(race, c);
    // the engine: the best gear for this speed, power through the tyres
    const bg = bestGear(c.v, s.fd);
    c.gear = bg.gear; c.limit = bg.limit && inp.go;
    c.rpm = Math.max(1100, Math.min(REDLINE + 150, rpmAt(c.v, c.gear, s.fd)));
    if (c.v < 6 && inp.go) c.rpm = Math.max(c.rpm, 3200);
    let F = 0;
    if (inp.go && !bg.limit) {
      F = powerAt(s, Math.max(c.rpm, 2400)) / Math.max(c.v, 3);
      F = Math.min(F, L.mu * (s.mass * G * 0.62 + s.df * c.v * c.v * 0.5));
    }
    const drag = 0.5 * RHO * s.cda * c.v * c.v * Math.sign(c.v);
    const roll = (0.015 + (c.off ? 0.22 : 0)) * s.mass * G * Math.sign(c.v);
    let B = 0;
    if (inp.brake && c.v > 0.3) {
      B = Math.min(s.brakeF * c.fade, L.mu * (s.mass * G + s.df * c.v * c.v));
      c.heat += (B * c.v * dt) / s.brakeCap;
    }
    c.heat -= c.heat * dt / 25;
    c.fade = c.heat > 1 ? Math.max(0.55, 1 - (c.heat - 1) * 0.5) : 1;
    let a = (F - drag - roll - B) / s.mass;
    if (inp.brake && c.v <= 0.3 && !c.finished) a = -2.5;               // stopped and holding brake: back up slowly
    c.v += a * dt;
    if (!inp.brake && Math.abs(c.v) < 0.2 && !inp.go) c.v = 0;
    c.v = Math.max(-3, c.v);
    // steering: the wheel turns the nose right away, pivoting on the front wheels (the tail swings, the nose leads).
    // Within grip the path snaps to the nose quickly, like a race car on sticky tyres. Ask for more than the grip and
    // the car slides (a slip angle between nose and path), which scrubs speed: a drift you can hold and steer out of.
    c.steer += ((inp.steer || 0) - c.steer) * Math.min(1, dt * 18);
    const sp = Math.abs(c.v), back = c.v < 0;
    if (c.vh == null || sp < 0.5 || back) c.vh = c.h;
    const gripW = sp > 0.5 ? L.alat / sp : 99;
    // the front tyres give up too as the slide grows (a steady drift, not a spin); brake while turning to throw the
    // tail out on purpose (the weight moves onto the front tyres)
    const into = Math.max(0, Math.min(1, (wrap(c.h - c.vh) * Math.sign(c.steer)) / 0.55));
    const dh = c.steer * steerMax(sp, gripW) * (1 - 0.4 * into) * (inp.brake && sp > 8 ? 1.5 : 1) * (back ? -1 : 1) * dt;
    if (sp > 0.5 && !back) {                       // pivot on the front axle: the rear swings out, not the nose
      c.x += (Math.cos(c.h) - Math.cos(c.h + dh)) * FRONT; c.y += (Math.sin(c.h) - Math.sin(c.h + dh)) * FRONT;
    }
    c.h += dh;
    let slip = wrap(c.h - c.vh);
    // the tyres pull the path round toward the nose: hard while gripping, a little less once sliding
    const sliding = Math.abs(slip) > 0.16;
    const pull = Math.min(Math.abs(slip) * 14, gripW * (sliding ? 1.06 : 1.18));
    const turn = Math.sign(slip) * Math.min(Math.abs(slip), pull * dt);
    c.vh += turn; slip -= turn;
    // no spinning out: the nose never gets more than 0.6 rad from the path
    if (Math.abs(slip) > 0.6) { c.h = c.vh + Math.sign(slip) * 0.6; slip = Math.sign(slip) * 0.6; }
    c.slip = slip;
    c.slide = sp > 3 && Math.abs(slip) > 0.3;   // a real slide (the warning and the debrief); small slips just scrub a little
    if (sp > 3 && Math.abs(slip) > 0.16) c.v -= Math.min(5, (Math.abs(slip) - 0.16) * 10) * dt;
    c.x += (Math.cos(c.vh) * c.v * dt) / M;
    c.y += (Math.sin(c.vh) * c.v * dt) / M;
    // the tyre wall: well off the track, you hit it
    const n2 = T.near(c.x, c.y, c.idx);
    const wall = T.HALF + 5.0;
    if (n2.d > wall) {
      const p = T.pts[n2.i], k = wall / n2.d;
      c.x = p[0] + (c.x - p[0]) * k; c.y = p[1] + (c.y - p[1]) * k;
      if (c.v > 4) c.tel.wall++;
      c.v *= 0.35;
      c.hitWall = true;
    }
    // progress round the lap: count it only while near the track, so cutting across the infield gains nothing
    const N = T.N;
    let d = n2.i - (((c.prog % N) + N) % N);
    if (d > N / 2) d -= N; if (d < -N / 2) d += N;
    if (n2.d < T.HALF + 2.5) c.prog += Math.max(-4, Math.min(4, d));
    const lap = Math.floor(c.prog / N);
    if (lap > c.lap) {
      const lt = race.time - c.lapStart;
      if (c.lap >= 1 || c.prog >= N) { c.laps.push(lt); if (c.best == null || lt < c.best) c.best = lt; }
      c.lap = lap; c.lapStart = race.time;
      if (c.lap >= race.laps && !c.finished) { c.finished = true; c.finishT = race.time; race.order.push(c.id); }
    }
    // the debrief's numbers, for the player
    if (race.countdown <= 0 && !c.finished) {
      if (c.limit) c.tel.limiter += dt;
      if (c.slide) c.tel.slide += dt;
      if (c.off) c.tel.off += dt;
      if (c.fade < 0.9) c.tel.fade += dt;
      c.tel.top = Math.max(c.tel.top, c.v);
    }
  }

  // cars bump each other: push apart, and the one behind loses a little speed
  function collide(race) {
    const cs = race.cars, R = 0.62;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 2 * R || d < 1e-4) continue;
      const push = (2 * R - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const back = a.prog < b.prog ? a : b;
      back.v *= 0.97;
      if (!a.ai || !b.ai) race.contact = (race.contact || 0) + 1;
    }
  }

  function step(race, dt, input) {
    if (race.done) return;
    const sub = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / sub;
    for (let k = 0; k < sub; k++) {
      if (race.countdown > 0) { race.countdown -= h; if (race.countdown <= 0) { race.time = 0; race.cars.forEach((c) => (c.lapStart = 0)); } }
      else race.time += h;
      for (const c of race.cars) stepCar(race, c, c.ai || c.auto ? aiInput(race, c) : (input || {}), h);   // c.auto: a computer driver in your car (tests)
      collide(race);
    }
    // standings: finished cars in order, then by distance
    race.standing = race.cars.slice().sort((a, b) => (a.finished && b.finished ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.prog - a.prog));
    const me = race.cars.find((c) => !c.ai);
    if (me && me.finished && !race.done) {
      // once you finish, the others' times are worked out from how far they had to go
      race.cars.forEach((c) => {
        if (c.finished) return;
        const left = race.laps * race.T.N - c.prog, pace = Math.max(8, c.v) / race.T.M / race.T.STEP;
        c.finishT = race.time + left / pace; c.finished = true; c.est = true;
      });
      race.standing = race.cars.slice().sort((a, b) => a.finishT - b.finishT);
      race.done = true;
    }
  }

  return { spec, start, step, powerAt, rpmAt, bestGear, topSpeed, GEARS, REDLINE, TYRES };
})();
