window.FRG = window.FRG || {};
FRG.Maps = FRG.Maps || {};

/**
 * FRG.Regatta: the boat, how it moves, and the buoy course out in the bay.
 *
 *   step(b, I, s, move, k)   one step of boat physics, for Walt's boat (FRG.Game.rideBoat) and the computer boats.
 *       b: { x, y, h, bx, by, w, thr, helm } (bx, by: velocity over the water, tiles/s; w: how fast it turns, rad/s;
 *       thr: the outboard's push -0.5..1, which takes a moment to build; helm: where the tiller is).
 *       I: { go, brake, steer -1..1 }. move(dx, dy) moves it (stops at the shore). k: engine strength (1 = Walt's).
 *     A boat is pushed from the back. The outboard swings to steer, so the push turns the stern and the stern swings
 *     out: with no throttle it hardly turns. The hull slides sideways in a turn until the water lines it up again,
 *     and with nothing to brake it with it glides a long way: to stop, put it in reverse.
 *   The bay (FRG.Maps.bay): open water south of town. Drive Walt's boat off the south edge of town (fundy, y > 47)
 *   and you are out in it; drive off its north edge to go back. A course of yellow buoys (MARKS) runs round two
 *   islands from a start line by the committee boat (spot "regatta"). A race: 3 laps against two computer boats,
 *   after a 3-2-1 count. Round each buoy in order (come within MARK_R of it), then cross the line. The next buoy shows
 *   on the goal arrow, and the stopwatch shows time, lap, buoy, place and your best (#regatta-watch).
 *   update(dt, p), spots(map), sprites(map), objective()   (called through FRG.Backwoods)
 * Saved in state.story.back.regatta: { races, wins, best (seconds) }.
 */
FRG.Regatta = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const B = () => FRG.Backwoods.B();
  const R = () => { const b = B(); if (!b.regatta || typeof b.regatta !== "object") b.regatta = { races: 0, wins: 0, best: null }; return b.regatta; };
  const onBoat = () => !!(st() && st().riding && st().ride === "boat");
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ======================================================================= the physics */
  const PUSH = 2.5;                 // full throttle, tiles/s each second
  const TROLL = 0.2;                // the trolling gear (T): the outboard putts along by itself at this much throttle
  function step(b, I, s, move, k) {
    k = k || 1;
    const want = I.go ? 1 : I.brake ? -0.5 : I.troll ? TROLL : 0;
    b.thr = (b.thr || 0) + (want - (b.thr || 0)) * Math.min(1, s * 5);              // the outboard spools up
    b.helm = (b.helm || 0) + (clamp(I.steer || 0, -1, 1) - (b.helm || 0)) * Math.min(1, s * 9);
    const d = b.helm * 0.7, F = b.thr * PUSH * k;                                   // outboard angle, push
    const fx = Math.cos(b.h), fy = Math.sin(b.h), nx = -fy, ny = fx;
    let vx = b.bx || 0, vy = b.by || 0;
    let vf = vx * fx + vy * fy, vl = vx * nx + vy * ny;
    vf += F * Math.cos(d) * s;
    vl -= F * Math.sin(d) * s * 0.3;               // the push on the stern shoves it out of the turn
    // turning: mostly from the push at the stern (even a putt turns it well); a little from water running past the
    // turned motor, so it still answers the tiller coasting
    const spin = (Math.abs(F) * 1.5 + Math.min(Math.abs(F), 0.5) * 4) * Math.sign(F || 1) * Math.sin(d) + vf * d * 0.4;
    const sp = Math.hypot(vx, vy);
    b.w = (b.w || 0) + (spin - (b.w || 0) * 2.8 + (Math.random() - 0.5) * 0.2 * Math.min(1, sp / 3)) * s;
    b.h = wrap(b.h + b.w * s);
    // the water: it glides a long way ahead, and slides sideways a while before the hull bites
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), (0.32 + 0.05 * vf * vf) * s);
    vl *= Math.exp(-(2.4 + 0.12 * Math.abs(vf)) * s);
    b.bx = vf * fx + vl * nx; b.by = vf * fy + vl * ny;
    b.v = vf;
    const x0 = b.x, y0 = b.y, want2 = Math.hypot(b.bx, b.by) * s;
    move(b.bx * s, b.by * s);
    const moved = Math.hypot(b.x - x0, b.y - y0);
    let hit = 0;
    if (want2 > 0.004 && moved < want2 * 0.5) {                                     // ran into the shore or the wharf
      hit = Math.hypot(b.bx, b.by);
      b.bx *= -0.15; b.by *= -0.15; b.w *= 0.4; b.v = 0;
    }
    return { moved, hit };
  }
  // a computer boat's hands on the tiller: aim at (tx, ty)
  function pilot(b, tx, ty) {
    const err = wrap(Math.atan2(ty - b.y, tx - b.x) - b.h);
    const sp = Math.hypot(b.bx || 0, b.by || 0);
    return { go: Math.abs(err) < 2.4 || sp < 1.5, brake: Math.abs(err) > 2.4 && sp > 2.5, steer: clamp(err * 2.2 - (b.w || 0) * 0.6, -1, 1) };
  }

  /* ======================================================================= the bay */
  const N = 44;
  const ISLES = [[20, 23, 3.4], [38, 12, 3], [39, 39, 3.4], [5, 40, 2.6], [4, 9, 2.4]];        // x, y, radius (rock, sand edge)
  const LINE = { y: 10, x0: 17.5, x1: 26.5 };                                      // the start and finish line
  const MARKS = [[34, 26], [22, 38], [7, 25], [14, 5]];                             // round them in order, then the line
  const MARK_R = 3.2, LAPS = 3;
  const GRID = [[19.5, 7.6], [22, 7.6], [24.5, 7.6]];                               // you, then the two others
  function isle(x, y) { for (const [ix, iy, r] of ISLES) { const d = Math.hypot(x - ix, y - iy); if (d < r - 0.9) return "rock"; if (d < r) return "sand"; } return null; }
  function ground(x, y) {
    if (x < 0 || y < 0 || x >= N || y >= N) return "water";
    return isle(x + 0.5, y + 0.5) || "water";
  }
  function decor() {
    const out = [], put = (sprite, x, y, w, d, block) => out.push({ sprite, x, y, w: w || 1, d: d || 1, block: block !== false });
    put("startBuoy", LINE.x0 - 0.5, LINE.y - 0.5, 1, 1, false); put("startBuoy", LINE.x1 - 0.5, LINE.y - 0.5, 1, 1, false);
    MARKS.forEach(([x, y]) => put("raceBuoy", x - 0.5, y - 0.5, 1, 1, false));
    put("boat", 27.5, 8.2, 2, 3);                                                    // the committee boat
    // the islands: a few spruce on the rock, a boulder on the sand
    let n = 0;
    for (const [ix, iy, r] of ISLES) for (let a = 0; a < 6.28; a += 1.1) {
      const rr = (r - 1.6) * ((n++ % 3) / 3 + 0.3), x = Math.floor(ix + Math.cos(a) * rr), y = Math.floor(iy + Math.sin(a) * rr);
      if (isle(x + 0.5, y + 0.5) === "rock" && !out.some((o) => o.x === x && o.y === y)) put(n % 4 ? "pine" : "boulder", x, y);
    }
    // channel buoys on the way back to town
    put("buoyRed", 9.5, 1.5, 1, 1, false); put("buoyGreen", 33.5, 1.5, 1, 1, false);
    return out;
  }
  function paint(c, P) {
    // the start line: a dotted line on the water between the two start buoys
    c.save(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.setLineDash([6, 6]);
    const a = P(LINE.x0, LINE.y), b = P(LINE.x1, LINE.y); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore();
  }
  FRG.Maps.bay = {
    id: "bay", name: "The Bay", W: N, H: N, outdoor: true, bg: "#3d77a3",
    ground, edge: () => "water", paint, buildings: [], decor,
    life: { gulls: [[30, 18, 3], [12, 32, 2.5], [22, 6, 2.2]] },
    spots: [],
    npcs: [],
    exits: [{ x: 22, y: 0.9, r: 2, to: "fundy", at: [22, 46.4], h: -Math.PI / 2, when: onBoat, label: "Fundy Road", verb: "head back to the wharf" }],
    spawn: [22, 3],
    waterDist: () => 0
  };
  // out of town: the south edge of the bay in town
  FRG.Maps.fundy.exits = (FRG.Maps.fundy.exits || []).concat([{ x: 22, y: 47.3, r: 2, to: "bay", at: [22, 1.6], h: Math.PI / 2, when: onBoat, label: "The bay", verb: "head out to the buoys" }]);

  /* ======================================================================= art: buoys */
  {
    const I = FRG.Iso, A = FRG.Art.MAKERS;
    const buoy = (body, band, h, flag) => () => I.sprite(1, 1, h + (flag ? 16 : 0), (c, P) => {
      const [cx, cy] = P(0.5, 0.5, 0);
      c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(cx, cy, 12, 6, 0, 0, 7); c.fill();
      const r = 8;
      c.fillStyle = body; c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx - r * 0.55, cy - h); c.lineTo(cx + r * 0.55, cy - h); c.lineTo(cx + r, cy); c.ellipse(cx, cy, r, r * 0.45, 0, 0, Math.PI); c.fill();
      c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.moveTo(cx + 1, cy + 3.5); c.lineTo(cx + r * 0.55, cy - h); c.lineTo(cx + r, cy); c.ellipse(cx, cy, r, r * 0.45, 0, 0, Math.PI / 2); c.fill();
      if (band) { c.fillStyle = band; c.fillRect(cx - r * 0.75, cy - h * 0.55, r * 1.5, h * 0.18); }
      c.fillStyle = body; c.beginPath(); c.ellipse(cx, cy - h, r * 0.55, r * 0.25, 0, 0, 7); c.fill();
      if (flag) {
        c.strokeStyle = "#2a2f36"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy - h); c.lineTo(cx, cy - h - 16); c.stroke();
        c.fillStyle = flag; c.beginPath(); c.moveTo(cx, cy - h - 16); c.lineTo(cx + 10, cy - h - 12.5); c.lineTo(cx, cy - h - 9); c.fill();
      }
    }, { noShadow: true });
    Object.assign(A, {
      raceBuoy: buoy("#f2c230", "#2a2f36", 22, "#e2533d"),
      startBuoy: buoy("#ee7d2f", "#ffffff", 18, "#2f7dc8"),
      buoyRed: buoy("#c94f4f", null, 16),
      buoyGreen: buoy("#3f8f5a", null, 16)
    });
  }

  /* ======================================================================= the race */
  const RIVALS = [
    { name: "Remy", look: { skin: "#c68e62", hair: "#2a1d15", shirt: "#2f7dc8", pants: "#3a3f47" }, paint: { hull: "#2f5d8c", stripe: "#f2c230", transom: "#24496d" }, k: 0.95 },
    { name: "Jo", look: { skin: "#f0c8a0", hair: "#b8543a", shirt: "#3f8f5a", pants: "#4a3a34" }, paint: { hull: "#f2c230", stripe: "#2a2f36", transom: "#d8a920" }, k: 0.91 }
  ];
  let race = null;   // { phase "count" | "go" | "done", t, boats: [{ me?, x, y, h, bx, by, w, mark, lap, done, time, name }], ... }
  const lapsDone = (b) => b.lap * MARKS.length + b.mark;
  const target = (b) => (b.mark < MARKS.length ? MARKS[b.mark] : [(LINE.x0 + LINE.x1) / 2, LINE.y + 1.5]);
  // the computer boats aim a little outside each buoy, so they round it rather than hit it
  function aimFor(b, i) {
    if (b.mark >= MARKS.length) return [(LINE.x0 + LINE.x1) / 2 + (i - 1) * 1.6, LINE.y + 2];
    const [mx, my] = MARKS[b.mark], [px, py] = b.mark ? MARKS[b.mark - 1] : [(LINE.x0 + LINE.x1) / 2, LINE.y];
    const nx = MARKS[(b.mark + 1) % MARKS.length], ox = mx * 2 - (px + nx[0]) / 2, oy = my * 2 - (py + nx[1]) / 2;
    const l = Math.hypot(ox - mx, oy - my) || 1;
    return [mx + ((ox - mx) / l) * 1.8, my + ((oy - my) / l) * 1.8];
  }
  function start() {
    const p = G().player;
    G().closeModal();
    const mk = (x, y, extra) => Object.assign({ x, y, h: Math.PI / 2, bx: 0, by: 0, w: 0, thr: 0, helm: 0, mark: 0, lap: 0, done: false, time: 0, crossed: false }, extra);
    race = { phase: "count", t: 3.2, clock: 0, boats: [mk(GRID[0][0], GRID[0][1], { me: true, name: "You" })].concat(RIVALS.map((r, i) => mk(GRID[i + 1][0], GRID[i + 1][1], { rival: r, name: r.name }))) };
    p.x = GRID[0][0]; p.y = GRID[0][1]; p.h = Math.PI / 2; p.bx = p.by = p.w = p.thr = p.helm = 0; p.v = 0;
    G().refreshLook(); p.h = Math.PI / 2;
    G().objectiveChanged();
    if (FRG.Audio) FRG.Audio.sfx("click");
  }
  function quit(msg) { race = null; hideWatch(); G().objectiveChanged(); if (msg) G().toast(msg); }
  // during the count, everybody holds on the line (FRG.Game.rideBoat asks)
  function hold(p) {
    if (!race || race.phase !== "count" || st().map !== "bay") return false;
    p.x = GRID[0][0]; p.y = GRID[0][1]; p.h = Math.PI / 2; p.bx = p.by = p.w = 0; p.v = 0;
    return true;
  }
  // a boat crossed the line going south (into the course)
  const crossed = (y0, y1, x) => y0 < LINE.y && y1 >= LINE.y && x > LINE.x0 - 0.5 && x < LINE.x1 + 0.5;
  function advance(b, x0, y0) {
    if (b.done) return;
    if (b.mark < MARKS.length) {
      const [mx, my] = MARKS[b.mark];
      if (Math.hypot(b.x - mx, b.y - my) < MARK_R) { b.mark += 1; if (b.me) { if (FRG.Audio) FRG.Audio.sfx("good"); G().objectiveChanged(); } }
    } else if (crossed(y0, b.y, b.x)) {
      b.lap += 1; b.mark = 0;
      if (b.lap >= LAPS) { b.done = true; b.time = race.clock; b.place = race.boats.filter((o) => o.done).length; if (b.me) finish(); }
      else if (b.me) { if (FRG.Audio) FRG.Audio.sfx("whoosh"); G().toast(`Lap ${b.lap + 1} of ${LAPS}. Round the buoys again!`); G().objectiveChanged(); }
    }
  }
  function placeOf(me) {
    const score = (b) => (b.done ? 1000 - b.place : lapsDone(b) * 10 - Math.hypot(b.x - target(b)[0], b.y - target(b)[1]) / 10);
    return 1 + race.boats.filter((b) => b !== me && score(b) > score(me)).length;
  }
  function finish() {
    const me = race.boats[0], r = R(), first = !r.wins, place = me.place, t = me.time;
    race.phase = "done";
    r.races = (r.races || 0) + 1;
    const best = r.best == null || t < r.best; if (best) r.best = t;
    let prize = 0;
    if (place === 1) { r.wins = (r.wins || 0) + 1; prize = first ? 40 : 15; st().cash += prize; st().rep = Math.min(100, (st().rep || 50) + (first ? 2 : 0)); }
    if (FRG.Audio) FRG.Audio.sfx(place === 1 ? "heart" : "good");
    G().save(true);
    const name = ["1st", "2nd", "3rd"][place - 1] || place + "th";
    setTimeout(() => {
      G().openModal("Boat race", `<p class="levelup">You finished ${name}!</p>
        <p>Time: <b>${fmt(t)}</b>${best ? " (your best)" : ` &middot; Best: ${fmt(r.best)}`}</p>
        ${place === 1 ? `<p>The committee boat honks three times.${prize ? ` Prize: $${prize}.` : ""}</p>` : `<p>${place === 2 ? "So close." : "Keep at it."} Tip: let off the throttle before a buoy, turn, then open it up again.</p>`}
        <div class="dialog-actions"><button class="btn" id="rg-done">Done</button><button class="btn btn-primary" id="rg-again">Race again</button></div>`);
      $("rg-done").onclick = () => { G().closeModal(); quit(); };
      $("rg-again").onclick = () => start();
    }, 900);
  }
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

  /* ======================================================================= every frame (from FRG.Backwoods.update) */
  let fromY = null;
  function update(dt, p) {
    const s = Math.min(0.05, dt / 1000), map = st().map;
    // out of town to the bay, and back: the whole edge, no key
    if (onBoat() && map === "fundy" && p.y > 47.0 && Math.sin(p.h) > 0.2 && (p.v || 0) > 0.6) FRG.Backwoods.sail({ to: "bay", at: [clamp(p.x, 3, N - 3), 1.6], h: p.h });
    else if (onBoat() && map === "bay" && p.y < 0.9 && Math.sin(p.h) < -0.2 && (p.v || 0) > 0.6) { if (race) quit("You left the race."); FRG.Backwoods.sail({ to: "fundy", at: [clamp(p.x, 4, 44), 46.4], h: p.h }); }
    if (!race) return;
    if (map !== "bay" || !onBoat()) { quit(); return; }
    if (G().modalOpen() && race.phase !== "done") { watch(); return; }
    if (race.phase === "count") {
      race.t -= s;
      const n = Math.ceil(race.t);
      if (n !== race.beep && n <= 3 && n >= 1) { race.beep = n; if (FRG.Audio) FRG.Audio.sfx("click"); }
      if (race.t <= 0) { race.phase = "go"; if (FRG.Audio) FRG.Audio.sfx("whoosh"); }
      watch(); return;
    }
    if (race.phase === "go") race.clock += s;
    // you: your boat is the player; keep the race's copy in step
    const me = race.boats[0];
    const y0 = me.y; me.x = p.x; me.y = p.y;
    advance(me, me.x, fromY == null ? y0 : fromY); fromY = me.y;
    // them
    race.boats.forEach((b, i) => {
      if (b.me) return;
      const [tx, ty] = b.done ? [b.x + Math.cos(b.h) * 4, b.y + Math.sin(b.h) * 4] : aimFor(b, i);
      const I = b.done ? { go: false, brake: false, steer: 0 } : pilot(b, tx, ty);
      const by0 = b.y;
      step(b, I, s, (dx, dy) => { const nx = b.x + dx, ny = b.y + dy; if (FRG.World.floats(nx, ny, 0.5)) { b.x = nx; b.y = ny; } }, b.rival.k);
      advance(b, b.x, by0);
      if (FRG.Fx && Math.hypot(b.bx, b.by) > 1 && (b.wake = (b.wake || 0) - s) <= 0) {
        b.wake = 0.12;
        const c = Math.cos(b.h), n = Math.sin(b.h);
        FRG.Fx.puff(b.x - c * 1.15, b.y - n * 1.15, { col: "rgba(255,255,255,.7)", size: 4 + Math.hypot(b.bx, b.by) * 0.5, up: 2, spread: 0.35, life: 1 });
      }
    });
    // the boats bump each other apart
    for (let i = 0; i < race.boats.length; i++) for (let j = i + 1; j < race.boats.length; j++) {
      const a = race.boats[i], b = race.boats[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 0.01 && d < 1.1) {
        const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, push = (1.1 - d) / 2;
        if (!a.me) { a.x -= ux * push; a.y -= uy * push; } else { p.bx = (p.bx || 0) - ux * 0.6; p.by = (p.by || 0) - uy * 0.6; }
        if (!b.me) { b.x += ux * push; b.y += uy * push; } else { p.bx = (p.bx || 0) + ux * 0.6; p.by = (p.by || 0) + uy * 0.6; }
      }
    }
    watch();
  }

  /* ======================================================================= the stopwatch */
  function watchEl() {
    let el = $("regatta-watch");
    if (!el) { el = document.createElement("div"); el.id = "regatta-watch"; el.className = "lap-watch hidden"; const hud = $("hud"); (hud && hud.parentNode || document.body).appendChild(el); }
    return el;
  }
  let wkey = "";
  function watch() {
    const el = watchEl(), me = race.boats[0], r = R();
    let html;
    if (race.phase === "count") html = `<div class="lw-label">Boat race</div><div class="lw-time">${Math.max(1, Math.ceil(race.t))}</div><div class="lw-sub">Get ready...</div>`;
    else if (race.phase === "done") html = `<div class="lw-label">Finished</div><div class="lw-time">${fmt(me.time)}</div><div class="lw-sub">${["1st", "2nd", "3rd"][me.place - 1]} place</div>`;
    else {
      const what = me.mark < MARKS.length ? `Buoy ${me.mark + 1} of ${MARKS.length}` : "Back to the line";
      html = `<div class="lw-label">Boat race &middot; Lap ${Math.min(LAPS, me.lap + 1)} of ${LAPS}</div><div class="lw-time">${race.clock < 0.6 ? "GO!" : fmt(race.clock)}</div>
        <div class="lw-sub">${what} &middot; ${["1st", "2nd", "3rd"][placeOf(me) - 1]}${r.best != null ? ` &middot; Best ${fmt(r.best)}` : ""}</div>`;
    }
    if (html === wkey) return;
    wkey = html; el.innerHTML = html; el.classList.remove("hidden");
  }
  function hideWatch() { const el = $("regatta-watch"); if (el) el.classList.add("hidden"); wkey = ""; fromY = null; }

  /* ======================================================================= spots, sprites, goals */
  function spots(map) {
    if (map !== "bay" || !onBoat() || race) return [];
    return [{ id: "regatta", boat: true, x: 26.4, y: 9.6, r: 2.8, label: "Committee boat", verb: "race the buoy course", use: offer }];
  }
  function offer() {
    const r = R();
    G().openModal("Boat race", `<p>Three laps round the yellow buoys, in order, then back across the line. Remy and Jo are waiting at the start.</p>
      <p class="item-meta">The arrow shows the next buoy. Your boat is pushed from the back: ease off before a buoy, swing the stern round, then open the throttle.</p>
      ${r.best != null ? `<p>Your best: <b>${fmt(r.best)}</b> &middot; Wins: ${r.wins || 0}</p>` : ""}
      <div class="dialog-actions"><button class="btn" id="rg-no">Not now</button><button class="btn btn-primary" id="rg-go">Start the race</button></div>`);
    $("rg-no").onclick = G().closeModal; $("rg-go").onclick = start;
  }
  function sprites(map) {
    if (!race || map !== "bay") return [];
    const D = FRG.People.dirOf;
    return race.boats.filter((b) => !b.me).map((b) => ({ x: b.x, y: b.y, img: FRG.People.boat(b.rival.look, b.rival.paint).frame(D(Math.cos(b.h), Math.sin(b.h), 16)), footY: FRG.People.BOAT_FOOT_Y }));
  }
  function objective() {
    if (race && race.phase !== "done" && st().map === "bay") {
      const me = race.boats[0];
      return me.mark < MARKS.length ? `Boat race: round yellow buoy ${me.mark + 1} of ${MARKS.length}.` : "Boat race: cross the line by the committee boat!";
    }
    const b = B().boat, r = R();
    if (b && b.fixed && b.been && b.been.light && !r.races) return st().map === "bay" ? "Race the buoy course: drive up to the committee boat." : "Drive Walt's boat south into the bay and race the buoy course.";
    return "";
  }
  function guide() {
    const map = st().map;
    if (race && map === "bay") { const me = race.boats[0], [x, y] = target(me); return { map: "bay", at: [x, y], live: true }; }
    if (map === "bay") return { map: "bay", at: [26.6, 9.4] };
    if (onBoat()) return map === "fundy" ? { map: "fundy", at: [22, 47.2] } : { map: "back", at: [47.2, 46.6] };
    const L = FRG.Backwoods.LANDINGS[(B().boat && B().boat.at) || "wharf"];
    return { map: L.map, at: L.at };
  }
  if (FRG.Guide) FRG.Guide.RULES.unshift([/Boat race|buoy course/i, guide]);
  if (FRG.Phone) FRG.Phone.MSGS.push({ id: "regatta", from: "ainsley", when: () => !!(B().boat && B().boat.fixed && B().boat.been && B().boat.been.light), text: () => "The yacht club put the race buoys out in the bay. Drive Walt's boat south, out past the wharf. The Comeau kids race there every evening." });

  // the tester: put you on the boat at the start
  function test() {
    const S = FRG.Story.story(); S.back = S.back || {};
    S.back.boat = Object.assign(S.back.boat || {}, { fixed: true, at: null, been: { wharf: true, light: true } });
    const s = st(); s.riding = true; s.ride = "boat";
    FRG.Backwoods.sail({ to: "bay", at: [25.4, 11.8], h: -Math.PI / 2 }, 0);
  }

  return { step, pilot, update, spots, sprites, objective, hold, start, quit, test, racing: () => !!race, MARKS, LINE, ISLES };
})();
