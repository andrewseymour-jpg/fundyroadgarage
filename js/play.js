window.FRG = window.FRG || {};

/**
 * FRG.Play: things in the world you use just by walking up to them. No key: players learn to walk up and try.
 *
 *   Sit: walk into the front of a bench, picnic table, the bleachers, the bus shelter or the lifeguard chair. Any
 *        arrow key gets you up again (back where you came from).
 *   Swing: walk onto a swing seat in the park playground. It swings higher and higher; an arrow key hops you off
 *        (the swing keeps going a while on its own).
 *   Slide: walk into the back of the slide tower: up the ladder and down the chute.
 *   Thoughts: walk up to some things (the old pumps, lobster traps, a wreck...) and a short thought shows over you.
 *
 *   hold(s, input, player, riding)   called each frame before walking; true = the player is busy here (don't walk)
 *   sprites(mapId)                   the swings, for FRG.World.render
 *   draw()                           the thought over the player's head (after the world is drawn)
 *
 * Seats and lines are found from the decor on the map by sprite name (SEATS, THOUGHTS), so a new bench anywhere
 * works by itself. Seat spots are from the object's corner, in tiles; z is the seat's height (px).
 */
FRG.Play = (function () {
  const W = () => FRG.World, U = Math.PI / 2;
  // [x, y, face, z, tx, ty, go, under]: sit at (x, y) facing `face` (radians), seat z px up; you get there by walking
  // into (tx, ty) heading `go` (default: backing into it from in front; a picnic bench you step into from behind).
  // under: a seat under a roof (the gazebo), so you're drawn in order (seen faintly through the roof), not on top.
  // A map can list its own seats too (M.seats, in map tiles): the end of the wharf.
  const SEATS = {
    bench: [[0.5, 0.5, U, 12, 0.5, 0.62]],
    picnic: [[0.5, 0.15, U, 8, 0.5, -0.25, U], [0.5, 0.85, -U, 8, 0.5, 1.25, -U]],
    bleachers: [[0.5, 0.49, U, 16, 0.5, 1.22], [1.5, 0.49, U, 16, 1.5, 1.22]],
    bleachersBack: [[0.5, 0.49, -U, 16, 0.5, -0.22], [1.5, 0.49, -U, 16, 1.5, -0.22]],
    busStop: [[0.5, 0.58, U, 9, 0.5, 1.1]],
    lifeguard: [[0.5, 0.5, 0, 39, 1.12, 0.5]],
    // the gazebo: benches along its two back walls, in through the gap in the front rail
    gazebo: [[0.65, 0.38, U, 11, 0.65, 0.5, -U, true], [1.35, 0.38, U, 11, 1.35, 0.5, -U, true],
      [0.38, 0.95, 0, 11, 0.5, 0.95, Math.PI, true], [0.38, 1.5, 0, 11, 0.5, 1.5, Math.PI, true]]
  };
  // the playground (from its corner): two swings, and the slide (climb from the back, slide out the front)
  const SWINGS = [[0.95, 0.7], [1.65, 0.7]], SLIDE = { at: [2.25, 1.5], top: [2.25, 2.12], end: [2.25, 3.3], z: 27 };
  // a short thought when you walk up to these (by sprite name); a function gets the season
  const THOUGHTS = {
    pump: "Old gas pumps. Gas was 40 cents a litre, once.",
    hydrant: "A fire hydrant. Nobody parks here.",
    traps: "Lobster traps. They smell like the sea.",
    wreckRust: "Rusty. Some good parts in there, maybe.",
    wreckBlue: "No engine. No wheels. Still blue.",
    wreckGreen: "Somebody loved this car once.",
    towTruck: "Wade's tow truck. Big hook.",
    boat: "A lobster boat, tied up for the day.",
    boatSkiff: "A little skiff. Oars inside.",
    tires: "Old tires. They go to recycling, not the dump.",
    flowers: (sea) => (sea === "Winter" ? "The flowers are asleep under the snow." : "Somebody looks after these."),
    goalY: "Nobody in goal. Easy shot.",
    tractor: "Big tires. Big diesel engine.",
    cow: "The cow looks at you. You look at the cow.",
    hayBale: "Smells like summer.",
    appleTree: (sea) => (sea === "Fall" ? "Apples! Too high to reach." : sea === "Spring" ? "Apple blossoms. Bees everywhere." : "An apple tree."),
    campfire: "Cold ashes. Someone camped here.",
    oreCart: "An old ore cart from the mine. Heavy.",
    reeds: "Something in the reeds goes plop.",
    milkTruck: "The milk truck. It comes every second day.",
    evCharger: "A car charger. Plug in, wait, go.",
    backstop: "Batter up.",
    wreckBoat: "This boat won't float again.",
    logPile: "Logs, cut and stacked to dry.",
    gazebo: "Bands play here in the summer."
  };

  const sitLook = () => FRG.People.sitter(FRG.Game.state.appearance);
  let M = null, seats = [], playgrounds = [], swings = [], props = [], seen = {}, mode = null, cur = null, thought = null, gap = 0;
  function scan() {
    M = W().map(); seats = []; playgrounds = []; swings = []; props = []; seen = {}; mode = null; cur = null; thought = null;
    const addSeat = ([x, y, face, z, tx, ty, go, under], ox, oy) => seats.push({ x: ox + x, y: oy + y, face, z, tx: ox + tx, ty: oy + ty, go: go == null ? face + Math.PI : go, under: !!under });
    for (const q of M.seats || []) addSeat(q, 0, 0);
    for (const o of W().objects()) {
      const name = o.name, base = name.replace("@y", "");
      if (SEATS[name]) for (const q of SEATS[name]) addSeat(q, o.dx, o.dy);
      if (name === "playground") {
        playgrounds.push({ x: o.dx, y: o.dy });
        for (const [x, y] of SWINGS) swings.push({ x: o.dx + x, y: o.dy + y, a: 0, amp: 0, ph: 0, me: false });
      }
      if (THOUGHTS[base]) props.push({ key: base + "@" + o.dx + "," + o.dy, base, x: (o.x + o.x1) / 2, y: (o.y + o.y1) / 2, r: Math.max(o.x1 - o.x, o.y1 - o.y) / 2 + 0.5 });
    }
  }
  function clearPose(p) { p.seat = 0; p.top = false; p.footY = FRG.People.FOOT_Y; }
  function stand(p, at) {
    if (at && !W().blocked(at[0], at[1])) { p.x = at[0]; p.y = at[1]; }
    else if (cur && cur.back) { p.x = cur.back[0]; p.y = cur.back[1]; }
    if (cur) (cur.swing || cur).cool = true;   // walk away before it catches you again
    mode = null; clearPose(p);
  }

  function hold(s, input, p, riding) {
    if (W().map() !== M) { scan(); clearPose(p); }
    if (gap > 0) gap -= s;
    if (thought && (thought.t -= s) <= 0) thought = null;
    for (const w of swings) if (!w.me) { w.amp *= Math.exp(-0.35 * s); w.ph += s * Math.PI * 2 / 2.3; w.a = w.amp * Math.sin(w.ph); }
    if (riding) { if (mode) { mode = null; clearPose(p); } return false; }
    const look = sitLook();
    if (mode === "sit") {
      if (input) { stand(p); return false; }
      p.img = look.frame(FRG.People.dirOf(Math.cos(cur.face), Math.sin(cur.face), 8)); p.seat = cur.z - 11; p.footY = FRG.People.SIT_FOOT_Y; p.top = !cur.under;
      return true;
    }
    if (mode === "swing") {
      const w = cur.swing;
      w.amp = Math.min(0.62, w.amp + 0.12 * s); w.ph += s * Math.PI * 2 / 2.3; w.a = w.amp * Math.sin(w.ph);
      if (input) { w.me = false; stand(p, [w.x + input[0] * 0.5, w.y + input[1] * 0.5]); return false; }
      p.x = w.x; p.y = w.y; p.img = look.swing(w.a); p.seat = 0; p.footY = FRG.People.SIT_FOOT_Y; p.top = false;
      return true;
    }
    if (mode === "slide") {
      cur.t += s;
      const g = cur.pg, t = cur.t, S = SLIDE;
      if (t < 0.9) {   // up the ladder
        const f = t / 0.9;
        p.x = g.x + S.at[0]; p.y = g.y + S.at[1] + (S.top[1] - S.at[1]) * f; p.seat = S.z * f; p.top = true;
        p.img = FRG.People.walker(FRG.Game.state.appearance).frame(2, (t * 2.2) % 1); p.footY = FRG.People.FOOT_Y;
      } else if (t < 1.15) { p.img = look.frame(2); p.footY = FRG.People.SIT_FOOT_Y; p.seat = S.z - 9; }
      else if (t < 1.7) {   // down the chute, faster at the bottom
        const f = Math.pow((t - 1.15) / 0.55, 1.6);
        p.x = g.x + S.top[0]; p.y = g.y + S.top[1] + (S.end[1] - S.top[1]) * f; p.seat = (S.z - 9) * (1 - f) - 2 * f;
        p.img = look.frame(2); p.footY = FRG.People.SIT_FOOT_Y;
      } else { p.x = g.x + S.end[0]; p.y = g.y + S.end[1]; p.dir = 2; mode = null; clearPose(p); return false; }
      return true;
    }

    // walking: is the player walking into something?
    // which way you're going: the arrow you hold (walking into a table stops you, but you're still pushing)
    const vx = input ? input[0] * 2.8 : p.vx || 0, vy = input ? input[1] * 2.8 : p.vy || 0, sp = Math.hypot(vx, vy);
    for (const st of seats) {
      const d = Math.hypot(p.x - st.tx, p.y - st.ty);
      if (st.cool) { if (d > 0.75) st.cool = false; continue; }
      // walking into it the right way (not just past it)
      if (d < 0.38 && sp > 0.3 && (vx * Math.cos(st.go) + vy * Math.sin(st.go)) > 0.4 * sp) {
        cur = st; st.back = [p.x, p.y]; mode = "sit"; p.x = st.x; p.y = st.y;
        if (FRG.Audio) FRG.Audio.step("bridge");
        return hold(0, null, p, false);
      }
    }
    for (const w of swings) {
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (w.cool) { if (d > 0.7) w.cool = false; continue; }
      if (d < 0.28 && sp > 0.3) { cur = { swing: w, back: [p.x, p.y] }; w.me = true; mode = "swing"; return hold(0, null, p, false); }
    }
    for (const g of playgrounds) {
      const d = Math.hypot(p.x - (g.x + SLIDE.at[0]), p.y - (g.y + SLIDE.at[1]));
      if (d < 0.32 && vy > 0.4 && vy > Math.abs(vx)) { cur = { pg: g, t: 0 }; mode = "slide"; return hold(0, null, p, false); }
    }
    // a thought, now and then, when you walk right up to something
    if (gap <= 0 && sp > 0.2) {
      const now = performance.now();
      for (const o of props) {
        if (Math.hypot(p.x - o.x, p.y - o.y) > o.r || (seen[o.key] && now - seen[o.key] < 45000)) continue;
        const L = THOUGHTS[o.base], text = typeof L === "function" ? L(FRG.Game.state.season) : L;
        seen[o.key] = now; thought = { text, t: 3 }; gap = 6;
        break;
      }
    }
    return false;
  }

  function sprites(mapId) {
    if (!M || M.id !== mapId) return [];
    const empty = FRG.People.sitter(null);
    return swings.filter((w) => !w.me).map((w) => ({ x: w.x, y: w.y, img: empty.swing(w.a), footY: FRG.People.SIT_FOOT_Y, r: 0.15 }));
  }

  // the thought: a small rounded box over your head
  function draw() {
    if (!thought) return;
    const c = W().ctx(), p = FRG.Game.player, [x, y] = W().pix(p.x, p.y, 58 + (p.seat || 0));
    c.save();
    c.globalAlpha = Math.min(1, thought.t / 0.4);
    c.font = "600 13px Archivo, sans-serif";
    const w = c.measureText(thought.text).width + 16, h = 24, bx = Math.round(x - w / 2), by = Math.round(y - h);
    c.fillStyle = "rgba(250,248,240,.94)"; c.strokeStyle = "rgba(40,46,54,.5)"; c.lineWidth = 1;
    c.beginPath(); c.roundRect(bx, by, w, h, 8); c.fill(); c.stroke();
    c.beginPath(); c.arc(x - 4, by + h + 5, 3, 0, 7); c.arc(x - 8, by + h + 11, 2, 0, 7); c.fill();
    c.fillStyle = "#24292f"; c.textBaseline = "middle"; c.fillText(thought.text, bx + 8, by + h / 2 + 1);
    c.restore();
  }

  return { hold, sprites, draw, SEATS, THOUGHTS, busy: () => !!mode };
})();
