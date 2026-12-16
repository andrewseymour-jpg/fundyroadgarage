window.FRG = window.FRG || {};

/**
 * FRG.People: characters and the bicycle, drawn as small 3D figures and cached.
 *
 * Every pose is a jointed figure (hips, knees, feet, shoulders, hands, head) placed in 3D and projected onto the
 * isometric view, so a character can face 8 ways and its feet stay planted while it walks.
 *
 *   walker(look)            { frame(dir, phase, run) -> canvas }   dir 0..7 (world heading in 45-degree steps,
 *                           0 = +x, down-right on screen); phase 0..1 through one walk cycle (two steps); phase < 0 = standing
 *   cyclist(look)           { frame(dir16, pedal) -> canvas }      dir 0..15; pedal 0..1 through one crank turn
 *   moto(look)              { frame(dir16, spin) -> canvas }       the dirt bike; spin 0..1 through a wheel turn
 *   boat(look, paint)       { frame(dir16) -> canvas }             the cove boat with you at the tiller (look null: empty;
 *                                                                  paint { hull, stripe, transom } for other boats)
 *   car(colour, opt)        { frame(dir16) -> canvas }             the electric car; opt { stripe, spoiler } for race cars
 *   sitter(look)            { frame(dir), swing(a) }               sitting on a seat; on a swing turned a radians
 *   FOOT_Y, BIKE_FOOT_Y     how far below the canvas bottom-centre the ground point is (for FRG.World.render footY)
 *   dirOf(dx, dy, n)        a world direction -> the nearest of n headings
 *   STRIDE, RUN_STRIDE      tiles travelled in one walk cycle, so animation matches speed
 *   WHEEL                   tiles travelled in one turn of the bike wheel
 */
FRG.People = (function () {
  const PX = 45.25;                 // px of horizontal distance per tile, seen side-on
  const WALK_PHASES = 8, BIKE_PHASES = 8;
  // people (and bikes) are drawn at K of their size in the world, to match the buildings; strides shrink with them
  // so the feet don't slide. Cars are drawn full size (they already match).
  const K = 0.74;
  const STRIDE = 1.06 * K, RUN_STRIDE = 1.32 * K;
  const WHEEL = ((2 * Math.PI * 9) / PX) * K;
  const small = (cv) => { cv.actorK = K; return cv; };

  const shade = (hex, f) => FRG.Iso.shade(hex, f);
  const dirOf = (dx, dy, n) => { const a = Math.atan2(dy, dx); return ((Math.round(a / (2 * Math.PI / n)) % n) + n) % n; };

  // a projector for a figure facing heading h, with the ground point at canvas (ax, ay)
  function projector(h, ax, ay) {
    const fx = Math.cos(h), fy = Math.sin(h), lx = -fy, ly = fx;
    // local (u forward px, v sideways px, z up px) -> canvas px
    const P = (u, v, z) => { const x = (fx * u + lx * v) / PX, y = (fy * u + ly * v) / PX; return [ax + (x - y) * 32, ay + (x + y) * 16 - z]; };
    // how close a sideways offset is to the camera (the camera looks toward -x -y)
    const nearSide = Math.sign(lx + ly) || 1;
    // is the face toward the camera?
    const facing = fx + fy;
    // the heading as a 2D screen direction
    const sd = [(fx - fy) * 32, (fx + fy) * 16]; const sl = Math.hypot(sd[0], sd[1]) || 1;
    // how far across the screen a sideways step goes (1 = straight across): wide-set eyes when face-on
    const sideX = ((lx - ly) * 32) / 45.25;
    return { P, nearSide, facing, sdir: [sd[0] / sl, sd[1] / sl], sideX };
  }
  function seg(c, a, b, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  function seg3(c, a, b, d, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
  // a knee (or elbow) between two points in the (u, z) plane, bending toward +u (or -u)
  function joint(a, b, L, bend) {
    const du = b.u - a.u, dz = b.z - a.z, d = Math.hypot(du, dz) || 0.001;
    const h = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2)));
    // perpendicular to the a->b line in the (u, z) plane
    let pu = -dz / d, pz = du / d;
    if (pu * bend < 0) { pu = -pu; pz = -pz; }
    return { u: (a.u + b.u) / 2 + pu * h, v: (a.v + b.v) / 2, z: (a.z + b.z) / 2 + pz * h };
  }

  function head(c, T, hc, look, r) {
    const skin = look.skin || "#e8b48a", hair = look.hair || "#3b2618";
    const [x, y] = hc;
    c.fillStyle = skin; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    // hair: a cap on top, and the back half of the head
    const [sx, sy] = T.sdir;
    c.save(); c.beginPath(); c.arc(x, y, r + 0.4, 0, 7); c.clip();
    c.fillStyle = hair;
    c.fillRect(x - r - 1, y - r - 1, 2 * r + 2, r * 0.75 + 1);           // top cap
    // back of the head: the half away from where the face points
    c.beginPath();
    const bx = -sx, by = -sy * 0.5, len = Math.hypot(bx, by) || 1, nx = bx / len, ny = by / len;
    const ox = x + nx * r * (T.facing > -0.45 ? 0.55 : -0.2), oy = y + ny * r * (T.facing > -0.45 ? 0.55 : -0.2);
    c.arc(ox, oy - 1, r * (T.facing > -0.45 ? 0.9 : 1.2), 0, 7); c.fill();
    c.restore();
    if (look.hat) {
      // a cap or toque: a dome over the top of the head, with a brim toward the face
      c.fillStyle = look.hat;
      c.beginPath(); c.ellipse(x, y - r * 0.3, r + 1, r * 0.85, 0, Math.PI, 0); c.fill();
      c.fillRect(x - r - 1, y - r * 0.32, 2 * r + 2, 1.6);
      if (T.facing > -0.45) { c.beginPath(); c.ellipse(x + sx * r * 0.6, y - r * 0.25 + sy * r * 0.2, r * 0.75, 1.4, 0, 0, 7); c.fill(); }
    }
    if (T.facing > -0.45) {
      // eyes, toward the face direction: always level (the same height), spaced by how much of the face we see
      const ex = x + sx * r * 0.5, ey = y + 1.3;
      const side = Math.abs(T.sideX);                  // 0 = seen side-on, 1 = face-on
      const spread = r * 0.42 * side;
      c.fillStyle = "#1e1e24";
      c.beginPath();
      if (spread < 1.1) c.arc(ex + sx * 0.6, ey, 1.05, 0, 7);   // side-on: just the near eye
      else { c.arc(ex - spread, ey, 1.05, 0, 7); c.arc(ex + spread, ey, 1.05, 0, 7); }
      c.fill();
    }
  }

  /* ------------------------------------------------------------------ walking */
  // S: drawn S times bigger (the sign-in preview), so it stays sharp instead of being stretched
  function drawWalker(look, dir, phase, run, S) {
    const W = 40, H = 60, AX = 20, AY = 54;
    S = S || 1;
    const cv = document.createElement("canvas"); cv.width = W * S; cv.height = H * S;
    const c = cv.getContext("2d");
    if (S !== 1) c.scale(S, S);
    const h = dir * Math.PI / 4;
    const T = projector(h, AX, AY);
    const shirt = look.shirt || "#2f5d8c", pants = look.pants || "#2a3440", skin = look.skin || "#e8b48a", shoe = "#1e1e24";
    // shadow
    c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(AX, AY, 9, 3.6, 0, 0, 7); c.fill();

    const standing = phase < 0;
    const a = standing ? 0 : phase * Math.PI * 2;
    const s = Math.sin(a), cs = Math.cos(a);
    const reach = run ? 13 : 10;
    const bob = standing ? 0 : Math.abs(cs) * (run ? 2.2 : 1.3) - (run ? 1.2 : 0.6);
    const lean = run ? 3 : 1;
    const hipZ = 22 + bob, shZ = 36 + bob, headZ = 43 + bob;
    const legs = [-1, 1].map((side) => {
      const sw = side * s;                                   // + = this foot forward
      const lift = standing ? 0 : Math.max(0, side * cs) * (run ? 5 : 3.2);   // the swinging foot is up
      const hip = { u: lean * 0.3, v: side * 3.2, z: hipZ };
      const foot = { u: sw * reach, v: side * 2.6, z: lift };
      const knee = joint(hip, foot, 11.6, 1);
      return { side, hip, foot, knee };
    });
    const arms = [-1, 1].map((side) => {
      const sw = -side * s;
      const sh = { u: lean, v: side * 6, z: shZ };
      const hand = { u: sw * (run ? 8 : 5.5) + (run ? 2 : 0), v: side * 6.6, z: (run ? 25 : 22) + Math.abs(sw) * (run ? 3 : 1) };
      const el = joint(sh, hand, 7.5, -1);
      return { side, sh, hand, el };
    });
    const pt = (q) => T.P(q.u, q.v, q.z);
    const far = (side) => side !== T.nearSide;
    const drawLeg = (L) => { seg3(c, pt(L.hip), pt(L.knee), pt(L.foot), 5, far(L.side) ? shade(pants, 0.82) : pants);
      const f = pt(L.foot), toe = T.P(L.foot.u + 3, L.foot.v, L.foot.z); seg(c, f, toe, 4, shoe); };
    const drawArm = (A) => { seg3(c, pt(A.sh), pt(A.el), pt(A.hand), 4, far(A.side) ? shade(shirt, 0.78) : shade(shirt, 0.92));
      c.fillStyle = skin; const hp = pt(A.hand); c.beginPath(); c.arc(hp[0], hp[1], 2, 0, 7); c.fill(); };

    legs.filter((L) => far(L.side)).forEach(drawLeg);
    arms.filter((A) => far(A.side)).forEach(drawArm);
    legs.filter((L) => !far(L.side)).forEach(drawLeg);
    // torso: a thick rounded block from hips to shoulders
    const hipC = T.P(lean * 0.3, 0, hipZ + 2), shC = T.P(lean, 0, shZ - 1);
    seg(c, hipC, shC, 13, shirt);
    const belt = T.P(lean * 0.3, 0, hipZ + 1); seg(c, [belt[0] - 5, belt[1]], [belt[0] + 5, belt[1]], 2.4, shade(shirt, 0.75));
    if (T.facing > 0.1) { const np = T.P(lean + 3, -2.5 * T.nearSide, shZ - 5); c.fillStyle = "#f4efe4"; c.fillRect(np[0] - 2, np[1] - 1, 4, 2.2); }
    // neck and head
    const nk = T.P(lean, 0, shZ + 1); c.fillStyle = shade(skin, 0.9); c.fillRect(nk[0] - 2, nk[1] - 3, 4, 4);
    head(c, T, T.P(lean + 0.6, 0, headZ + 4), look, 6.4);
    arms.filter((A) => !far(A.side)).forEach(drawArm);
    return small(cv);
  }

  const wcache = {};
  function walker(look) {
    look = look || {};
    const k = [look.skin, look.hair, look.shirt, look.pants, look.hat].join("|");
    if (wcache[k]) return wcache[k];
    const frames = {};
    const frame = (dir, phase, run) => {
      const n = phase < 0 ? -1 : Math.floor(((phase % 1) + 1) % 1 * WALK_PHASES);
      const key = dir + ":" + n + ":" + (run && n >= 0 ? 1 : 0);
      return frames[key] || (frames[key] = drawWalker(look, dir, n < 0 ? -1 : n / WALK_PHASES, run && n >= 0));
    };
    return (wcache[k] = { frame });
  }

  /* ------------------------------------------------------------------ the bicycle */
  function drawCyclist(look, dir, pedal, empty) {
    const W = 72, H = 76, AX = 36, AY = 62;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const h = dir * Math.PI / 8;
    const T = projector(h, AX, AY);
    const shirt = look.shirt || "#2f5d8c", pants = look.pants || "#2a3440", skin = look.skin || "#e8b48a";
    const FRAME = "#2f7d6d", TIRE = "#22262b", METAL = "#9aa1a8";
    const P = T.P;
    c.fillStyle = "rgba(0,0,0,.2)";
    { const a = P(-22, 0, 0), b = P(22, 0, 0); c.beginPath(); c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(8, Math.abs(b[0] - a[0]) / 2 + 6), Math.max(3.5, Math.abs(b[1] - a[1]) / 2 + 3), 0, 0, 7); c.fill(); }
    const R = 9, rear = -15, front = 15, crank = -2;
    const wheel = (u0, v) => {
      c.strokeStyle = TIRE; c.lineWidth = 2.4; c.beginPath();
      for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2; const p = P(u0 + Math.cos(t) * R, v, R + Math.sin(t) * R); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      c.stroke();
      c.strokeStyle = "rgba(200,205,210,.55)"; c.lineWidth = 0.8; c.beginPath();
      const rot = -pedal * Math.PI * 2 * 1.7;
      for (let k = 0; k < 3; k++) { const t = rot + k * Math.PI / 3; const p1 = P(u0 + Math.cos(t) * R, v, R + Math.sin(t) * R), p2 = P(u0 - Math.cos(t) * R, v, R - Math.sin(t) * R); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); }
      c.stroke();
    };
    const pa = -pedal * Math.PI * 2;   // the crank turns forward: the top pedal moves toward the front wheel
    const pedalAt = (side) => { const t = pa + (side > 0 ? 0 : Math.PI); return { u: crank + Math.cos(t) * 5, v: side * 3.5, z: R + Math.sin(t) * 5 }; };
    const seat = { u: -7, z: 27 }, bars = { u: 12, z: 31 }, headTube = { u: 11, z: 24 };
    const hipZ = 30, shoulder = { u: 5, z: 44 }, headC = { u: 8, z: 52 };
    const far = (side) => side !== T.nearSide;
    const pt = (q, v) => P(q.u, v == null ? (q.v || 0) : v, q.z);
    const leg = (side) => {
      const hip = { u: -6, v: side * 3, z: hipZ }, foot = pedalAt(side);
      const knee = joint(hip, foot, 13, 1);
      seg3(c, pt(hip), pt(knee), pt(foot), 5, far(side) ? shade(pants, 0.82) : pants);
      seg(c, pt(foot), P(foot.u + 3, foot.v, foot.z), 4, "#1e1e24");
    };
    const arm = (side) => {
      const sh = { u: shoulder.u, v: side * 6, z: shoulder.z }, hand = { u: bars.u, v: side * 7, z: bars.z + 1 };
      const el = joint(sh, hand, 9, 1);
      seg3(c, pt(sh), pt(el), pt(hand), 4, far(side) ? shade(shirt, 0.78) : shade(shirt, 0.92));
      c.fillStyle = skin; const hp = pt(hand); c.beginPath(); c.arc(hp[0], hp[1], 2, 0, 7); c.fill();
    };
    const crankArm = (side) => { const p = pedalAt(side); seg(c, P(crank, side * 2, R), pt(p), 1.8, METAL); };
    const sideStuff = (side) => { crankArm(side); if (!empty) leg(side); };

    // far side first, then the bike, then the near side
    const fs = -T.nearSide, ns = T.nearSide;
    wheel(rear, 0); wheel(front, 0);
    sideStuff(fs); if (!empty) arm(fs);
    // frame
    c.strokeStyle = FRAME; c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
    const rh = P(rear, 0, R), ch = P(crank, 0, R), st = P(seat.u + 1, 0, seat.z - 3), ht = P(headTube.u, 0, headTube.z), fh = P(front, 0, R);
    c.moveTo(rh[0], rh[1]); c.lineTo(ch[0], ch[1]); c.lineTo(st[0], st[1]); c.lineTo(rh[0], rh[1]);
    c.moveTo(st[0], st[1]); c.lineTo(ht[0], ht[1]); c.lineTo(ch[0], ch[1]);
    c.moveTo(ht[0], ht[1]); c.lineTo(fh[0], fh[1]); c.stroke();
    { const cr = P(crank, 0, R); c.fillStyle = METAL; c.beginPath(); c.arc(cr[0], cr[1], 2.6, 0, 7); c.fill(); }
    seg(c, P(seat.u - 3, 0, seat.z), P(seat.u + 3, 0, seat.z), 3.5, "#2a2a2e");
    seg(c, ht, P(bars.u, 0, bars.z), 2.2, METAL);
    seg(c, P(bars.u, -7, bars.z), P(bars.u, 7, bars.z), 2.2, "#2a2a2e");
    if (empty) { sideStuff(ns); return small(cv); }
    // the rider's body
    const hipC = P(-6, 0, hipZ + 1), shC = pt(shoulder, 0);
    seg(c, hipC, shC, 12, shirt);
    const nk = P(shoulder.u + 1, 0, shoulder.z + 2); c.fillStyle = shade(skin, 0.9); c.fillRect(nk[0] - 2, nk[1] - 3, 4, 4);
    head(c, T, pt(headC, 0), look, 6.4);
    sideStuff(ns); arm(ns);
    return small(cv);
  }

  const ccache = {};
  function cyclist(look) {
    look = look || {};
    const k = [look.skin, look.hair, look.shirt, look.pants].join("|");
    if (ccache[k]) return ccache[k];
    const frames = {};
    const frame = (dir, pedal) => {
      const n = Math.floor(((pedal % 1) + 1) % 1 * BIKE_PHASES);
      const key = dir + ":" + n;
      return frames[key] || (frames[key] = drawCyclist(look, dir, n / BIKE_PHASES));
    };
    return (ccache[k] = { frame });
  }

  /* ------------------------------------------------------------------ the dirt bike */
  // a small trail bike: knobby tires, a single-cylinder engine, a long seat. The rider wears a helmet.
  function drawMoto(look, dir, spin, empty) {
    const W = 80, H = 80, AX = 40, AY = 64;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const T = projector(dir * Math.PI / 8, AX, AY), P = T.P;
    const shirt = look.shirt || "#2f5d8c", pants = look.pants || "#2a3440", skin = look.skin || "#e8b48a";
    const RED = "#c8553d", DARKM = "#2a2f36", METAL = "#9aa1a8", TIRE = "#1e2226";
    c.fillStyle = "rgba(0,0,0,.22)";
    { const a = P(-24, 0, 0), b = P(24, 0, 0); c.beginPath(); c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(9, Math.abs(b[0] - a[0]) / 2 + 7), Math.max(4, Math.abs(b[1] - a[1]) / 2 + 3.5), 0, 0, 7); c.fill(); }
    const R = 10, rear = -18, front = 19;
    const wheel = (u0) => {
      c.strokeStyle = TIRE; c.lineWidth = 3.6; c.beginPath();
      for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2; const p = P(u0 + Math.cos(t) * R, 0, R + Math.sin(t) * R); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      c.stroke();
      // knobs, turning with the wheel
      c.fillStyle = TIRE;
      for (let k = 0; k < 10; k++) { const t = -spin * Math.PI * 2 + k * Math.PI / 5; const p = P(u0 + Math.cos(t) * (R + 1.6), 0, R + Math.sin(t) * (R + 1.6)); c.fillRect(p[0] - 1, p[1] - 1, 2, 2); }
      const hub = P(u0, 0, R); c.fillStyle = METAL; c.beginPath(); c.arc(hub[0], hub[1], 2.2, 0, 7); c.fill();
    };
    const far = (side) => side !== T.nearSide;
    const pt = (q) => P(q.u, q.v || 0, q.z);
    const hipZ = 33, shoulder = { u: 2, z: 47 }, bars = { u: 13, z: 37 };
    const leg = (side) => {
      const hip = { u: -6, v: side * 3.5, z: hipZ }, foot = { u: -2, v: side * 6, z: 15 };
      const knee = joint(hip, foot, 11, 1); knee.v = side * 6.5;
      seg3(c, pt(hip), pt(knee), pt(foot), 5.5, far(side) ? shade(pants, 0.82) : pants);
      seg(c, pt(foot), P(foot.u + 4, foot.v, foot.z), 4.5, "#1e1e24");
    };
    const arm = (side) => {
      const sh = { u: shoulder.u, v: side * 6, z: shoulder.z }, hand = { u: bars.u, v: side * 8, z: bars.z + 1 };
      const el = joint(sh, hand, 9, -1); el.v = side * 8;
      seg3(c, pt(sh), pt(el), pt(hand), 4, far(side) ? shade(shirt, 0.78) : shade(shirt, 0.92));
      c.fillStyle = "#1e1e24"; const hp = pt(hand); c.beginPath(); c.arc(hp[0], hp[1], 2.2, 0, 7); c.fill();   // gloves
    };
    const fs = -T.nearSide, ns = T.nearSide;
    wheel(rear); wheel(front);
    if (!empty) { leg(fs); arm(fs); }
    // frame, swingarm, forks
    seg(c, P(rear, 0, R), P(-2, 0, 14), 3, DARKM);                                  // swingarm
    seg3(c, P(-2, 0, 14), P(8, 0, 26), P(14, 0, 33), 3, DARKM);                     // frame down to the head tube
    seg(c, P(14, 0, 34), P(front, 0, R), 3, METAL);                                 // forks
    // the engine: a block with a finned cylinder
    { const e0 = P(-6, 0, 8), e1 = P(6, 0, 22); c.fillStyle = "#6b7480"; c.beginPath(); const pts = [P(-7, 0, 9), P(5, 0, 9), P(7, 0, 20), P(-5, 0, 22)]; pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); void e0; void e1;
      for (let k = 0; k < 3; k++) seg(c, P(-3 + k * 3, 0, 18), P(-1 + k * 3, 0, 25), 1.4, "#8a929c"); }
    seg(c, P(4, 0, 12), P(-12, -3 * T.nearSide, 20), 2.4, "#555b62");             // exhaust pipe
    // plastics: rear fender and seat, tank, front fender, number plate
    seg(c, P(-24, 0, 24), P(-8, 0, 29), 3.5, RED);
    seg(c, P(-14, 0, 31), P(0, 0, 31), 4.5, "#2a2a2e");
    seg(c, P(0, 0, 30), P(10, 0, 31), 6.5, RED);
    seg(c, P(14, 0, 22), P(25, 0, 20), 3, RED);
    seg(c, P(14, -5, 36), P(14, 5, 36), 2.5, "#2a2a2e"); seg(c, P(15, 0, 34), P(bars.u, 0, bars.z), 2.2, METAL);
    if (empty) return small(cv);
    // the rider, leaning forward
    const hipC = P(-6, 0, hipZ + 1), shC = pt(shoulder);
    seg(c, hipC, shC, 12, shirt);
    const nk = P(shoulder.u + 1, 0, shoulder.z + 2); c.fillStyle = shade(skin, 0.9); c.fillRect(nk[0] - 2, nk[1] - 3, 4, 4);
    // a helmet: round, with a visor toward the front
    const hc = P(shoulder.u + 3, 0, shoulder.z + 9);
    c.fillStyle = "#f4efe4"; c.beginPath(); c.arc(hc[0], hc[1], 7.4, 0, 7); c.fill();
    c.fillStyle = RED; c.beginPath(); c.arc(hc[0], hc[1], 7.4, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    if (T.facing > -0.4) { const [sx, sy] = T.sdir; c.fillStyle = "#2a2f36"; c.beginPath(); c.ellipse(hc[0] + sx * 3.4, hc[1] + 1 + sy * 1.5, 4, 2.4, Math.atan2(sy, sx) * 0.3, 0, 7); c.fill(); }
    leg(ns); arm(ns);
    return small(cv);
  }
  const mcache = {};
  function moto(look) {
    look = look || {};
    const k = [look.skin, look.shirt, look.pants].join("|");
    if (mcache[k]) return mcache[k];
    const frames = {};
    const frame = (dir, spin) => {
      const n = Math.floor(((spin % 1) + 1) % 1 * 4);
      const key = dir + ":" + n;
      return frames[key] || (frames[key] = drawMoto(look, dir, n / 4));
    };
    return (mcache[k] = { frame });
  }

  // a bike left standing where you got off (no rider): kind "bike" or "dirt", 16 headings
  const pcache = {};
  function parked(kind, dir) { const k = kind + dir; return pcache[k] || (pcache[k] = kind === "dirt" ? drawMoto({}, dir, 0, true) : drawCyclist({}, dir, 0, true)); }

  /* ------------------------------------------------------------------ the electric car */
  // a small hatchback seen from any of 16 headings: oriented boxes (body, cabin) with the faces toward the camera drawn
  function drawCar(col, dir, opt) {
    opt = opt || {};
    const W = 140, H = 96, AX = 70, AY = 66;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const T = projector(dir * Math.PI / 8, AX, AY), P = T.P, h = dir * Math.PI / 8;
    const fx = Math.cos(h), fy = Math.sin(h), lx = -fy, ly = fx;
    const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); };
    // a box from u0..u1 (forward), v0..v1 (sideways), z0..z1 (up); top inset makes the cabin taper
    function box(u0, u1, v0, v1, z0, z1, colr, inset, glass, plain) {
      const t = inset || 0;
      const B = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], Tp = [[u0 + t, v0 + t * 0.5], [u1 - t * 1.4, v0 + t * 0.5], [u1 - t * 1.4, v1 - t * 0.5], [u0 + t, v1 - t * 0.5]];
      // faces: front (+u), back (-u), right (+v), left (-v), with their outward normals in tile space
      const faces = [[1, 2, fx, fy, "front"], [3, 0, -fx, -fy, "back"], [2, 3, lx, ly, "side"], [0, 1, -lx, -ly, "side"]];
      for (const [a, b, nx, ny, kind] of faces) {
        if (nx + ny <= 0.001) continue;
        const f = 0.8 + 0.16 * ((ny - nx + 2) / 4);
        const q = [P(B[a][0], B[a][1], z0), P(B[b][0], B[b][1], z0), P(Tp[b][0], Tp[b][1], z1), P(Tp[a][0], Tp[a][1], z1)];
        poly(q, shade(colr, f));
        if (glass) {
          const m = (p0, p1, k) => [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
          const lo0 = m(q[0], q[3], 0.18), lo1 = m(q[1], q[2], 0.18), hi0 = m(q[0], q[3], 0.85), hi1 = m(q[1], q[2], 0.85);
          poly([m(lo0, lo1, 0.08), m(lo0, lo1, 0.92), m(hi0, hi1, 0.92), m(hi0, hi1, 0.08)], kind === "side" ? "#7fa3b8" : "#9cc0d2");
        }
        if (kind === "front" && !glass && !plain) { poly([P(u1, v0 + 11, z0 + 3), P(u1, v1 - 11, z0 + 3), P(u1, v1 - 11, z0 + 9), P(u1, v0 + 11, z0 + 9)], "#2a2f36"); poly([P(u1, v0 + 3, z0 + 6), P(u1, v0 + 9, z0 + 6), P(u1, v0 + 9, z0 + 10), P(u1, v0 + 3, z0 + 10)], "#f6e7b0"); poly([P(u1, v1 - 9, z0 + 6), P(u1, v1 - 3, z0 + 6), P(u1, v1 - 3, z0 + 10), P(u1, v1 - 9, z0 + 10)], "#f6e7b0"); }
        if (kind === "back" && !glass && plain !== "all") { poly([P(u0, v0 + 3, z0 + 7), P(u0, v0 + 9, z0 + 7), P(u0, v0 + 9, z0 + 10), P(u0, v0 + 3, z0 + 10)], "#c8553d"); poly([P(u0, v1 - 9, z0 + 7), P(u0, v1 - 3, z0 + 7), P(u0, v1 - 3, z0 + 10), P(u0, v1 - 9, z0 + 10)], "#c8553d"); }
      }
      poly(Tp.map(([u, v]) => P(u, v, z1)), shade(colr, 1.06));
    }
    if (opt.stripe) return raceCar(c, cv, P, T, fx, fy, lx, ly, box, poly, col, opt);
    const L = 40, Wd = 17;
    // shadow
    c.fillStyle = "rgba(0,0,0,.22)"; { const pts = [[-L - 2, -Wd - 2], [L + 2, -Wd - 2], [L + 2, Wd + 2], [-L - 2, Wd + 2]].map(([u, v]) => P(u, v, 0)); c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); }
    // wheels: dark blocks at the corners, mostly hidden by the body
    for (const u of [-L + 11, L - 11]) for (const v of [-Wd + 1, Wd - 5]) box(u - 7, u + 7, v, v + 4, 0, 13, "#1e2226");
    box(-L, L, -Wd, Wd, 5, 18, col);                                   // body
    box(-L + 4, L - 20, -Wd + 1, Wd - 1, 18, 30, col, 5, true);       // cabin with windows, set back behind a hood
    return cv;
  }

  // a race car: low and wide, a wedge nose with a splitter, fat tyres outside the body, a stripe, a number and maybe
  // a wing. The pieces are drawn far to near (the camera looks toward -x -y), so nothing pokes through.
  function raceCar(c, cv, P, T, fx, fy, lx, ly, box, poly, col, opt) {
    const L = 42, Wd = 18, DARK = "#1e2226", toward = fx + fy, near = T.nearSide;
    const strip = (u0, u1, z) => { const sv = 4.5; poly([P(u0, -sv, z), P(u1, -sv, z), P(u1, sv, z), P(u0, sv, z)], opt.stripe); };
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); [[-L - 3, -Wd - 3], [L + 4, -Wd - 3], [L + 4, Wd + 3], [-L - 3, Wd + 3]].map(([u, v]) => P(u, v, 0)).forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill();
    const wheels = (side) => { for (const u of [-L + 12, L - 13]) { const v0 = side > 0 ? Wd - 5 : -Wd - 1; box(u - 7.5, u + 7.5, v0, v0 + 6, 0, 12, DARK, 0, false, "all");
      // the rim, on the outside face of a near wheel
      if (side === near) { const vo = side > 0 ? v0 + 6 : v0; poly([P(u - 4.5, vo, 3), P(u + 4.5, vo, 3), P(u + 4.5, vo, 10), P(u - 4.5, vo, 10)], "#9aa3ad"); poly([P(u - 1.5, vo, 5.5), P(u + 1.5, vo, 5.5), P(u + 1.5, vo, 7.5), P(u - 1.5, vo, 7.5)], "#545c66"); } } };
    const main = () => {
      box(-L, L - 16, -Wd, Wd, 4, 15, col, 0, false, "front"); strip(-L, L - 16, 15.2);
      { const v0 = near > 0 ? Wd - 0.5 : -Wd - 0.8; box(-L + 10, L - 18, v0, v0 + 1.3, 3, 6, DARK, 0, false, "all"); }   // the near side skirt
      // the number board on the near side
      const vs = near * (Wd + 0.7), q0 = P(-9, vs, 6.5), q1 = P(5, vs, 6.5), q2 = P(5, vs, 13.5), q3 = P(-9, vs, 13.5);
      poly([q0, q1, q2, q3], "#f4f1ea");
      if (opt.num != null) { let du = [(q1[0] - q0[0]) / 14, (q1[1] - q0[1]) / 14]; if (du[0] < 0) du = [-du[0], -du[1]]; c.save(); c.setTransform(du[0], du[1], 0, 1, (q0[0] + q1[0]) / 2, q0[1] + (q1[1] - q0[1]) / 2 - 1.6); c.fillStyle = "#1d2226"; c.font = "800 7px Archivo, sans-serif"; c.textAlign = "center"; c.fillText(String(opt.num), 0, 0); c.restore(); }
    };
    const nose = () => {
      box(L - 16, L, -Wd + 1, Wd - 1, 4, 12.5, col, 0, false, "all"); strip(L - 16, L, 12.7);
      box(L - 1, L + 4, -Wd, Wd, 1.5, 4, DARK, 0, false, "all");                                     // splitter
      if (toward > 0) { const v = Wd - 6; for (const s of [-1, 1]) poly([P(L + 0.1, s * v - 2.5, 7), P(L + 0.1, s * v + 2.5, 7), P(L + 0.1, s * v + 2.5, 10), P(L + 0.1, s * v - 2.5, 10)], "#f6e7b0"); }
    };
    const cabin = () => { box(-L + 13, L - 26, -Wd + 3, Wd - 3, 15, 26, col, 5, true); strip(-L + 18, L - 33, 26.2); };
    const wing = () => { if (!opt.spoiler) return; for (const v of [-Wd + 5, Wd - 7]) box(-L + 1, -L + 3, v, v + 2, 15, 24, DARK, 0, false, "all"); box(-L - 2, -L + 5, -Wd - 1, Wd + 1, 24, 26.5, opt.stripe, 0, false, "all"); };
    wheels(-near);
    if (toward >= 0) { main(); wheels(near); wing(); cabin(); nose(); }
    else { nose(); main(); wheels(near); cabin(); wing(); }
    return cv;
  }

  /* ------------------------------------------------------------------ sitting and swinging */
  // sitting on a seat about 11 px up (world), feet on the ground, hands on the knees. swing: a swing seat hung from a
  // bar 42 px up, turned a radians about the bar (+ = swung forward); the chains and seat are drawn too, and with no
  // look it's just the empty swing.
  // tall enough for a swing that goes right over the bar (FRG.Play)
  const SIT_W = 100, SIT_H = 168, SIT_AX = 50, SIT_AY = 154;
  function drawSitter(look, dir, swing, a) {
    const cv = document.createElement("canvas"); cv.width = SIT_W; cv.height = SIT_H;
    const c = cv.getContext("2d");
    const T = projector(dir * Math.PI / 4, SIT_AX, SIT_AY);
    const Hs = swing ? 16 : 15, Zp = 57, ca = Math.cos(a || 0), sa = Math.sin(a || 0);
    // turned about the bar when swinging
    const R = swing ? (u, v, z) => T.P(u * ca - (z - Zp) * sa, v, Zp + u * sa + (z - Zp) * ca) : T.P;
    const pt = (q) => R(q.u, q.v, q.z);
    const far = (side) => side !== T.nearSide;
    // shadow (on the ground, under where the seat is)
    { const g = swing ? T.P((Zp - Hs) * sa, 0, 0) : T.P(0, 0, 0); c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(g[0], g[1], 9, 3.6, 0, 0, 7); c.fill(); }
    const chain = (side) => { const p0 = T.P(0, side * 8, Zp), p1 = R(0, side * 8, Hs); seg(c, p0, p1, 1.2, "#3d4852"); };
    const seat = () => { const q = [R(-5, -8, Hs), R(5, -8, Hs), R(5, 8, Hs), R(-5, 8, Hs)]; c.fillStyle = "#2f3b45"; c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
    if (swing) chain(-T.nearSide);
    if (!look) { seat(); chain(T.nearSide); return small(cv); }
    const shirt = look.shirt || "#2f5d8c", pants = look.pants || "#2a3440", skin = look.skin || "#e8b48a", shoe = "#1e1e24";
    const hipZ = Hs + 3, shZ = Hs + 17, headZ = Hs + 24;
    const legs = [-1, 1].map((side) => {
      const hip = { u: -2, v: side * 3.2, z: hipZ }, knee = { u: 9, v: side * 3.4, z: hipZ + 1 };
      const foot = swing ? { u: 13 + (a > 0 ? 3 : 0), v: side * 3, z: hipZ - 9 } : { u: 11, v: side * 3, z: 0.5 };
      return { side, hip, knee, foot };
    });
    const arms = [-1, 1].map((side) => {
      const sh = { u: -3, v: side * 6, z: shZ };
      const hand = swing ? { u: 0, v: side * 7.5, z: shZ - 4 } : { u: 8, v: side * 5, z: hipZ + 3 };
      return { side, sh, hand, el: joint(sh, hand, 7.5, swing ? -1 : 1) };
    });
    const drawLeg = (L) => { seg3(c, pt(L.hip), pt(L.knee), pt(L.foot), 5, far(L.side) ? shade(pants, 0.82) : pants);
      const f = pt(L.foot); seg(c, f, R(L.foot.u + 3, L.foot.v, L.foot.z), 4, shoe); };
    const drawArm = (A) => { seg3(c, pt(A.sh), pt(A.el), pt(A.hand), 4, far(A.side) ? shade(shirt, 0.78) : shade(shirt, 0.92));
      c.fillStyle = skin; const hp = pt(A.hand); c.beginPath(); c.arc(hp[0], hp[1], 2, 0, 7); c.fill(); };
    if (swing) seat();
    legs.filter((L) => far(L.side)).forEach(drawLeg);
    arms.filter((A) => far(A.side)).forEach(drawArm);
    seg(c, R(-2, 0, hipZ + 1), R(-3, 0, shZ - 1), 13, shirt);
    legs.filter((L) => !far(L.side)).forEach(drawLeg);
    const nk = R(-3, 0, shZ + 1); c.fillStyle = shade(skin, 0.9); c.fillRect(nk[0] - 2, nk[1] - 3, 4, 4);
    head(c, T, R(-2.4, 0, headZ + 4), look, 6.4);
    arms.filter((A) => !far(A.side)).forEach(drawArm);
    if (swing) chain(T.nearSide);
    return small(cv);
  }
  const scache = {};
  // sitter(look): { frame(dir) } sitting; { swing(a) } on a swing facing +y (look null: the empty swing)
  function sitter(look) {
    const k = look ? [look.skin, look.hair, look.shirt, look.pants, look.hat].join("|") : "-";
    if (scache[k]) return scache[k];
    const frames = {};
    return (scache[k] = {
      frame: (dir) => frames["s" + dir] || (frames["s" + dir] = drawSitter(look, dir, false, 0)),
      swing: (a) => { const n = Math.round(a / 0.05); return frames["w" + n] || (frames["w" + n] = drawSitter(look, 2, true, n * 0.05)); }
    });
  }

  const kcache = {};
  function car(col, opt) {
    col = col || "#e9edf0";
    const k = col + "|" + (opt ? [opt.stripe || "", opt.spoiler ? 1 : 0, opt.num == null ? "" : opt.num].join("|") : "");
    if (kcache[k]) return kcache[k];
    const frames = {};
    return (kcache[k] = { frame: (dir) => frames[dir] || (frames[dir] = drawCar(col, dir, opt)) });
  }

  // the cove boat (FRG.Backwoods): a small wooden boat with an outboard on the stern, you sitting at the tiller.
  // Bow toward the heading. Drawn full size (about 2.3 tiles long); the rider is a sitter drawn at K inside it.
  const BW = 170, BH = 130, BAX = 85, BAY = 88;
  function drawBoat(look, dir, paint) {
    const HULL = (paint && paint.hull) || "#e9eef2", STRIPE = (paint && paint.stripe) || "#b8432f", TRANSOM = (paint && paint.transom) || "#d5dde3";
    const cv = document.createElement("canvas"); cv.width = BW; cv.height = BH;
    const c = cv.getContext("2d");
    const h = dir * Math.PI / 8, T = projector(h, BAX, BAY), P = T.P, fx = Math.cos(h), fy = Math.sin(h);
    const L = 52, Wd = 17, N = 12;
    const half = (u) => (u <= L * 0.2 ? Wd * (u < -L * 0.8 ? 0.88 + 0.12 * (u + L) / (L * 0.2) : 1) : Wd * Math.sqrt(Math.max(0, 1 - ((u - L * 0.2) / (L * 0.8)) ** 2)));
    const railZ = (u) => 13 + (u > 0 ? 7 * (u / L) ** 2 : 0);
    const us = []; for (let k = 0; k <= N; k++) us.push(-L + (2 * L * k) / N);
    const side = (sd, z, f) => us.map((u) => P(u, sd * half(u) * (f || 1), z == null ? railZ(u) : z));
    const fillPts = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); };
    const strokePts = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
    const near = T.nearSide, sternNear = -(fx + fy) > 0;
    // a light ring of water around the hull
    fillPts(side(1, 0, 1.25).concat(side(-1, 0, 1.25).reverse()), "rgba(255,255,255,.22)");
    const motor = () => {
      const u0 = -L - 3;
      fillPts([P(u0, -1.5, 1), P(u0 - 3, -1.5, 1), P(u0 - 3, 1.5, 14), P(u0, 1.5, 14)], "#4a535c");          // the leg
      const cowl = (dz) => [[u0 - 1, -5], [u0 - 12, -5], [u0 - 12, 5], [u0 - 1, 5]].map(([u, v]) => P(u, v, dz));
      const lo = cowl(14), hi = cowl(27);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; fillPts([lo[i], lo[j], hi[j], hi[i]], i % 2 ? "#a8432f" : "#c8553d"); }
      fillPts(hi, "#d7664c");
      strokePts([P(u0 - 1, 0, 22), P(u0 + 12, 0, 20)], "#2a2f36", 2);                                         // the tiller
    };
    if (!sternNear) motor();
    // the inside: rail opening, floor, a seat across the middle
    fillPts(side(1).concat(side(-1).reverse()), "#6b5442");
    fillPts(side(1, 4, 0.78).concat(side(-1, 4, 0.78).reverse()), "#8a6e55");
    { const q = [P(-4, -Wd + 2, 10), P(4, -Wd + 2, 10), P(4, Wd - 2, 10), P(-4, Wd - 2, 10)]; fillPts(q, "#9c7b5e"); }
    if (look) {
      const fr = sitter(look).frame(((Math.round(dir / 2) % 8) + 8) % 8), at = P(-L + 17, 0, 3), k = K;
      c.drawImage(fr, at[0] - SIT_AX * k, at[1] - SIT_AY * k, SIT_W * k, SIT_H * k);
    }
    // the near side, outside: white planks, a red stripe at the water
    fillPts(side(near).concat(side(near, 1, 0.92).reverse()), HULL);
    fillPts(side(near, 5, 0.97).concat(side(near, 1, 0.92).reverse()), STRIPE);
    c.strokeStyle = "rgba(40,50,60,.25)"; c.lineWidth = 1; strokePts(side(near, 9, 0.99), "rgba(40,50,60,.25)", 1);
    if (sternNear) { fillPts([P(-L, -half(-L), railZ(-L)), P(-L, half(-L), railZ(-L)), P(-L, half(-L) * 0.9, 1), P(-L, -half(-L) * 0.9, 1)], TRANSOM); motor(); }
    strokePts(side(1), "#5e4a3a", 2.5); strokePts(side(-1), "#5e4a3a", 2.5);
    return cv;
  }
  const bcache = {};
  function boat(look, paint) {
    const k = (look ? [look.skin, look.hair, look.shirt, look.pants].join("|") : "empty") + (paint ? "|" + paint.hull + paint.stripe : "");
    if (bcache[k]) return bcache[k];
    const frames = {};
    return (bcache[k] = { frame: (dir) => frames[dir] || (frames[dir] = drawBoat(look, dir, paint)) });
  }

  const portrait = (look, S) => drawWalker(look || {}, 1, -1, false, S || 3);   // a big sharp standing figure
  return { K, walker, portrait, sitter, boat, BOAT_FOOT_Y: BH - BAY, SIT_FOOT_Y: SIT_H - SIT_AY, cyclist, moto, parked, car, CAR_FOOT_Y: 96 - 66, MOTO_FOOT_Y: 80 - 64, dirOf, STRIDE, RUN_STRIDE, WHEEL, FOOT_Y: 60 - 54, BIKE_FOOT_Y: 76 - 62 };
})();
