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
  // seats inside: chairs, stools, sofas and armchairs (any size and facing), pews, school desks, the arena bleachers.
  // A face letter: S toward +y, E +x, N -y, W -x. Seats you sit on facing the way you walked (stools) have `any`.
  const FACE = { S: U, E: 0, N: -U, W: Math.PI };
  function sofaSeats(n, f) {
    const out = [], k = Math.max(1, Math.round(n)), z = 13;
    for (let i = 0; i < k; i++) {
      const a = (i + 0.5) * n / k;
      out.push(f === "S" ? [a, 0.6, U, z, a, 1.2] : f === "N" ? [a, 0.4, -U, z, a, -0.2] : f === "E" ? [0.6, a, 0, z, 1.2, a] : [0.4, a, Math.PI, z, -0.2, a]);
    }
    return out;
  }
  function indoorSeats(base) {
    if (base === "chair") return [[0.5, 0.5, U, 13, 0.5, 0.5, null, false, "axis"]];
    if (base === "chairN") return [[0.5, 0.5, -U, 13, 0.5, 0.5, null, false, "axis"]];
    if (base === "chairB") return [[0.5, 0.5, 0, 13, 0.5, 0.5, null, false, "axis"]];
    if (base === "chairW") return [[0.5, 0.5, Math.PI, 13, 0.5, 0.5, null, false, "axis"]];
    if (base === "stool") return [[0.5, 0.5, U, 21, 0.5, 0.5, null, false, "any"]];
    if (base === "pew") return [0.5, 1.5, 2.5].map((x) => [x, 0.45, -U, 13, x, -0.2]);
    if (base === "schoolDesk") return [[0.5, 0.77, -U, 12, 0.5, 1.2, -U]];
    if (base === "bleachersIn") return [0.5, 1.5, 2.5].map((x) => [x, 0.3, -U, 10, x, -0.25]);
    let m = /^(sofa|armchair)([SENW]?)$/.exec(base);
    if (m) return sofaSeats(m[1] === "sofa" ? 2 : 1, m[2] || "S");
    m = /^sofa_([\d.]+)_([SENW])_/.exec(base);
    if (m) return sofaSeats(Number(m[1]), m[2]);
    return null;
  }
  // a seat list for a decor sprite name; "@y" turns it (mirrored across x = y, like the sprite)
  function seatsOf(name) {
    const turned = name.endsWith("@y"), base = turned ? name.slice(0, -2) : name;
    const list = SEATS[base] || indoorSeats(base);
    if (!list || !turned) return list;
    const flip = (a) => (a == null ? a : U - a);
    return list.map(([x, y, face, z, tx, ty, go, under, any]) => [y, x, flip(face), z, ty, tx, flip(go), under, any]);
  }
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
    resurfacer: "The ice machine. It shaves, then floods.",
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
  let M = null, tvs = [], seats = [], playgrounds = [], swings = [], props = [], seen = {}, mode = null, cur = null, thought = null, gap = 0;
  function scan() {
    M = W().map(); seats = []; playgrounds = []; swings = []; props = []; seen = {}; mode = null; cur = null; thought = null;
    const addSeat = ([x, y, face, z, tx, ty, go, under, any], ox, oy) => seats.push({ x: ox + x, y: oy + y, face, z, tx: ox + tx, ty: oy + ty, go: go == null ? face + Math.PI : go, under: !!under, any: any || null });
    for (const q of M.seats || []) addSeat(q, 0, 0);
    tvs = [];
    for (const o of W().objects()) {
      const name = o.name, base = name.replace("@y", "");
      const sl = seatsOf(name);
      if (sl) for (const q of sl) addSeat(q, o.dx, o.dy);
      if (base === "tv" || base === "tvN") tvs.push(tvFor(o, name));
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

  function sitOn(st, p, face) {
    cur = st; st.back = [p.x, p.y]; mode = "sit"; p.x = st.x; p.y = st.y;
    if (face != null) st.face = face;
    if (FRG.Audio) FRG.Audio.step("bridge");
    hold(0, null, p, false); cur.ready = false;
    return true;
  }
  function swingOn(w, p) { cur = { swing: w, back: [p.x, p.y] }; w.me = true; w.amp = Math.max(w.amp, 0.15); mode = "swing"; hold(0, null, p, false); cur.ready = false; return true; }
  // the use key with nothing else near: sit on the nearest seat or swing in reach
  function use(p) {
    if (mode || !M || W().map() !== M) return false;
    let best = null, bd = 1.1;
    for (const st of seats) { const d = Math.min(Math.hypot(p.x - st.x, p.y - st.y), Math.hypot(p.x - st.tx, p.y - st.ty)); if (d < bd) { bd = d; best = st; } }
    for (const w of swings) { const d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; best = w; } }
    if (!best) return false;
    if (best.amp != null) swingOn(best, p); else sitOn(best, p, best.any === "any" ? Math.atan2(best.y - p.y, best.x - p.x) : null);
    return true;
  }

  function hold(s, input, p, riding) {
    if (W().map() !== M) { scan(); clearPose(p); }
    if (gap > 0) gap -= s;
    if (thought && (thought.t -= s) <= 0) thought = null;
    for (const w of swings) if (!w.me) { w.amp *= Math.exp(-0.35 * s); w.ph += s * Math.PI * 2 / 2.3; w.a = w.amp * Math.sin(w.ph); }
    if (riding) { if (mode) { mode = null; clearPose(p); } return false; }
    const look = sitLook();
    // you sat down by walking in: let go of the arrow first, then any arrow gets you up again
    if ((mode === "sit" || mode === "swing") && !input) cur.ready = true;
    if (mode === "sit") {
      if (input && cur.ready) { stand(p); return false; }
      p.img = look.frame(FRG.People.dirOf(Math.cos(cur.face), Math.sin(cur.face), 8)); p.seat = cur.z - 11; p.footY = FRG.People.SIT_FOOT_Y; p.top = !cur.under;
      return true;
    }
    if (mode === "swing") {
      const w = cur.swing;
      if (cur.loop == null) {
        // higher and higher the longer you stay on: pumping gets easier as it gets going
        w.amp += (0.07 + w.amp * 0.05) * s; w.ph += s * Math.PI * 2 / 2.3;
        const was = w.a; w.a = w.amp * Math.sin(w.ph);
        if (w.amp > 1.25 && !cur.warned) { cur.warned = true; thought = { text: "Whoa, this is getting high!", t: 2.6 }; }
        // high enough, at the top of a forward swing: right over the bar
        if (w.amp > 2.5 && w.a > 2.2 && w.a >= was) { cur.loop = 0; if (FRG.Audio) FRG.Audio.sfx("whoosh"); }
        if (input && cur.ready) { w.me = false; stand(p, [w.x + input[0] * 0.5, w.y + input[1] * 0.5]); return false; }
      } else {
        // all the way round, then off you go at the bottom of the next forward swing
        cur.loop += s; w.a += s * 6.2;
        if (w.a >= Math.PI * 2 + 0.55) {
          w.me = false; w.amp = 1.1; w.ph = Math.asin(Math.min(1, 0.5)); w.a = 0.55;
          const land = [w.x, w.y + 2.6];
          for (let k = 2.6; k > 0.6; k -= 0.2) { land[1] = w.y + k; if (!W().blocked(land[0], land[1])) break; }
          cur = { toss: { x0: w.x, y0: w.y, x1: land[0], y1: land[1], t: 0, T: 0.75 }, swing: w }; mode = "toss";
          thought = { text: "Over the top! Wheee!", t: 2.6 };
          return hold(0, null, p, false);
        }
      }
      const a = ((w.a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      p.x = w.x; p.y = w.y; p.img = look.swing(a); p.seat = 0; p.footY = FRG.People.SIT_FOOT_Y; p.top = false;
      return true;
    }
    if (mode === "toss") {
      // flying off the swing: an arc out in front, a bump, and back on your feet
      const T = cur.toss; T.t += s;
      const f = Math.min(1, T.t / T.T);
      p.x = T.x0 + (T.x1 - T.x0) * f; p.y = T.y0 + (T.y1 - T.y0) * f; p.seat = 22 + Math.sin(f * Math.PI) * 34 - 22 * f;
      p.img = look.frame(2); p.footY = FRG.People.SIT_FOOT_Y; p.top = false;
      if (f >= 1) {
        if (FRG.Audio) FRG.Audio.sfx("land");
        cur.swing.cool = true; mode = null; clearPose(p); p.dir = 2; p.vx = p.vy = 0;
        return false;
      }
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
      // (a stool: walk onto it from any side and you sit facing the way you were going)
      // (a chair you can walk through: step onto it from in front or from behind, along the way it faces)
      const along = Math.abs(vx * Math.cos(st.face) + vy * Math.sin(st.face));
      const ok = st.any === "any" ? d < 0.4 && sp > 0.3 : st.any === "axis" ? d < 0.33 && sp > 0.3 && along > 0.7 * sp : d < 0.55 && sp > 0.3 && (vx * Math.cos(st.go) + vy * Math.sin(st.go)) > 0.25 * sp;
      if (ok) return sitOn(st, p, st.any === "any" ? Math.atan2(vy, vx) : null);
    }
    for (const w of swings) {
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (w.cool) { if (d > 0.7) w.cool = false; continue; }
      if (d < 0.45 && sp > 0.3) return swingOn(w, p);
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

  /* ---------------------------------------------------------------- TVs
     Any TV can be turned on (a spot by it, FRG.World's extra spots). Each time it comes on it picks a channel:
     hockey, soccer, basketball, racing or a police show. The picture is a small sprite at the TV's corner, drawn
     once per frame of the show (6 frames each, played at 5 a second) and copied, sorted just after the TV. */
  const SHOWS = [
    { id: "hockey", name: "Hockey night", line: "Hockey! It's tied in the third period." },
    { id: "soccer", name: "Soccer", line: "Soccer. Nobody has scored yet." },
    { id: "basketball", name: "Basketball", line: "Basketball. Swish!" },
    { id: "racing", name: "Racing", line: "Stock car racing. Ten laps to go." },
    { id: "police", name: "Police show", line: "A police show. Somebody stole a lobster boat." }
  ];
  const tvOn = {};   // key -> show index, while the game runs (TVs are off when you come back)
  function tvFor(o, name) {
    // the screen faces +y ("tv"), +x ("tv@y"), or away from you ("tvN": you see the back, but the room glows)
    const turned = name.endsWith("@y"), back = name.startsWith("tvN");
    return { key: M.id + ":" + o.dx + "," + o.dy, x: o.dx, y: o.dy, turned, back,
      fx: o.dx + 0.5 + (turned ? (back ? -0.9 : 0.9) : 0), fy: o.dy + 0.5 + (turned ? 0 : (back ? -0.9 : 0.9)) };
  }
  function spots(mapId) {
    if (!M || M.id !== mapId) return [];
    return tvs.map((t) => ({ id: "tv_" + t.key, x: t.fx, y: t.fy, r: 1.0, label: "TV", verb: () => (tvOn[t.key] != null ? "turn off" : "turn on"),
      use: () => {
        if (tvOn[t.key] != null) { delete tvOn[t.key]; thought = { text: "Click. Off.", t: 1.6 }; return; }
        const i = Math.floor(Math.random() * SHOWS.length); tvOn[t.key] = i;
        thought = { text: SHOWS[i].line, t: 3 };
        if (FRG.Audio) FRG.Audio.sfx("click");
      } }));
  }
  // one frame of a show, painted in a 40 x 26 box (the screen), f = 0..5
  function paintShow(c, id, f) {
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    const t = f / 6;
    if (id === "hockey") {
      R(0, 0, 40, 26, "#eef6fa"); R(19, 0, 2, 26, "#d9534f"); R(9, 0, 1, 26, "#3f6fc8"); R(30, 0, 1, 26, "#3f6fc8");
      c.strokeStyle = "#d9534f"; c.lineWidth = 1; c.beginPath(); c.arc(20, 13, 5, 0, 7); c.stroke();
      const px = 8 + 24 * t;
      [[px - 4, 10], [px + 3, 16], [px + 9, 8]].forEach(([x, y], k) => dot(x, y + Math.sin(f + k) * 1.5, 2, k === 1 ? "#c8553d" : "#2f5d8c"));
      dot(px + 6, 13, 0.9, "#111");
    } else if (id === "soccer") {
      for (let k = 0; k < 5; k++) R(k * 8, 0, 8, 26, k % 2 ? "#4f9a4a" : "#5aa853");
      c.strokeStyle = "#fff"; c.lineWidth = 0.8; c.strokeRect(1, 1, 38, 24); c.beginPath(); c.moveTo(20, 1); c.lineTo(20, 25); c.stroke();
      c.beginPath(); c.arc(20, 13, 4, 0, 7); c.stroke();
      const bx = 30 - 20 * t;
      [[bx + 3, 9], [bx - 5, 15], [bx + 8, 17]].forEach(([x, y], k) => dot(x, y + Math.cos(f + k) * 1.2, 1.8, k === 2 ? "#e0a23b" : "#2f5d8c"));
      dot(bx, 13, 1.1, "#fff");
    } else if (id === "basketball") {
      R(0, 0, 40, 26, "#d9a566"); R(0, 0, 40, 6, "#3a434d"); c.strokeStyle = "#fff"; c.lineWidth = 0.8;
      c.beginPath(); c.arc(36, 15, 7, Math.PI / 2, Math.PI * 1.5); c.stroke(); R(37, 9, 1, 6, "#fff"); R(34, 11, 3, 1, "#d9534f");
      const bx = 10 + 22 * t, by = 18 - Math.sin(t * Math.PI) * 10;
      [[8 + 6 * t, 17], [14 + 8 * t, 20], [22 + 5 * t, 15]].forEach(([x, y], k) => { R(x - 1.5, y - 5, 3, 5, k === 1 ? "#2f5d8c" : "#c8553d"); dot(x, y - 6, 1.3, "#7a4d3a"); });
      dot(bx, by, 1.4, "#e07a2b");
    } else if (id === "racing") {
      R(0, 0, 40, 26, "#5aa853"); R(0, 7, 40, 13, "#5d636b"); for (let k = 0; k < 5; k++) R(((k * 10 - f * 4) % 40 + 40) % 40, 13, 5, 1, "#f2f2f2");
      [["#d9534f", 4, 9], ["#3f6fc8", 14, 14], ["#e0a23b", 24, 10]].forEach(([col, x, y], k) => { const cx = (x + f * (3 + k)) % 44 - 4; R(cx, y, 7, 3, col); R(cx + 2, y - 1, 3, 1, "#1e2328"); });
    } else {
      // a police show: night street, a car with flashing lights, two people talking
      R(0, 0, 40, 26, "#1d2740"); R(0, 18, 40, 8, "#2b2f38"); R(4, 4, 8, 14, "#2c3a55"); R(28, 2, 9, 16, "#2c3a55");
      for (let k = 0; k < 6; k++) R(5 + (k % 2) * 4, 6 + Math.floor(k / 2) * 4, 2, 2, "#e8c96a");
      R(14, 15, 14, 5, "#e9edf0"); R(17, 13, 8, 2, "#e9edf0"); R(18, 12, 3, 1, f % 2 ? "#e0453b" : "#3b6fe0"); R(21, 12, 3, 1, f % 2 ? "#3b6fe0" : "#e0453b");
      dot(32, 15, 1.5, "#e0b088"); R(31, 16.5, 3, 5, "#2f3640"); dot(36, 15, 1.5, "#8d5a3b"); R(35, 16.5, 3, 5, "#5a6b3a");
      c.fillStyle = f % 2 ? "rgba(224,69,59,.14)" : "rgba(59,111,224,.14)"; c.fillRect(0, 0, 40, 26);
    }
    // the score or channel strip
    R(1, 22, 14, 3, "rgba(20,24,30,.8)"); c.fillStyle = "#fff"; c.font = "bold 3px Arial"; c.fillText(id === "police" ? "CH 4" : "LIVE", 2, 24.4);
  }
  function screenSprite(id, f, turned) {
    const key = "tvShow_" + id + "_" + f + (turned ? "_y" : "");
    const A = FRG.Art;
    if (!A.MAKERS[key]) A.MAKERS[key] = () => FRG.Iso.sprite(1, 1, 44, (c, P) => {
      // the screen: y = 0.531, x 0.24..0.76 (or turned: x = 0.531, y 0.76..0.24 so the picture still reads left to right)
      const at = (u, z) => (turned ? P(0.531, 0.76 - u * 0.52, z) : P(0.24 + u * 0.52, 0.531, z));
      const o = at(0, 34), ex = at(1, 34), ey = at(0, 17);
      c.save(); c.transform((ex[0] - o[0]) / 40, (ex[1] - o[1]) / 40, (ey[0] - o[0]) / 26, (ey[1] - o[1]) / 26, o[0], o[1]);
      c.beginPath(); c.rect(0, 0, 40, 26); c.clip(); paintShow(c, id, f);
      c.restore();
    }, { noShadow: true });
    return A.get(key);
  }

  function sprites(mapId) {
    if (!M || M.id !== mapId) return [];
    const empty = FRG.People.sitter(null);
    const out = swings.filter((w) => !w.me).map((w) => ({ x: w.x, y: w.y, img: empty.swing(Math.max(-3.1, Math.min(3.1, w.a))), footY: FRG.People.SIT_FOOT_Y, r: 0.15 }));
    const f = Math.floor(performance.now() / 200) % 6;
    for (const t of tvs) {
      const i = tvOn[t.key]; if (i == null || t.back) continue;
      // at the TV's corner, a hair nearer so it sorts just after the TV
      out.push({ x: t.x + 0.002, y: t.y + 0.002, s: screenSprite(SHOWS[i].id, f, t.turned) });
    }
    return out;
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

  return { hold, sprites, draw, use, spots, SEATS, THOUGHTS, busy: () => !!mode };
})();
