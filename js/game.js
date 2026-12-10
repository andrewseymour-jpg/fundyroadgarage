window.FRG = window.FRG || {};

/**
 * FRG.Game: the game state, the clock, the player, maps, riding, energy, the HUD, menus and sign-in.
 *
 *   state                        everything that gets saved (cloud + this device)
 *   openModal(t, html, {wide})   the one dialog box (Settings, work orders and shops use it)
 *   toast(msg, kind)             a short message at the bottom of the screen
 *   goMap(id, [x, y])            load another map (the garage inside, the city...)
 *   addMinutes(m), useEnergy(n), sleep()
 *   objective()                  the player's next goal, in one plain sentence (shown on the HUD)
 *   checkLevel(), jobsToNext()   levels are counted in jobs; each ends with a training block at the college
 */
FRG.Game = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const SEASONS = ["Autumn", "Winter", "Spring", "Summer"];
  const DAYS_PER_SEASON = 14;
  const LEVELS = ["Helper", "Apprentice Level 1", "Apprentice Level 2", "Apprentice Level 3", "Apprentice Level 4", "Red Seal Technician"];
  const LEVEL_JOBS = [3, 10, 15, 20, 20];      // jobs to finish at each level before its training block

  function freshState() {
    return {
      v: 2,
      classCode: "", shopName: "", pin: "",
      level: 0, levelTitle: LEVELS[0], levelJobs: 0, blockDue: 0,
      cash: 40, owed: 0, rep: 50, energy: 100,
      dayCount: 1, season: "Autumn", timeMin: 7 * 60, weather: "Sunny",
      appearance: { skin: "#e8b48a", hair: "#3b2618", shirt: "#2f5d8c", pants: "#2a3440" },
      map: "fundy", pos: null, riding: false, ride: "bike", fuel: 0, motoTiles: 0, motoFuel: 0,
      inv: {}, flags: {}, friends: {}, waste: {}, power: null, jobs: null, evidence: {}, log: [], story: {},
      events: [], play: {}, classSet: {}, race: {}, bikes: {}, flip: {}, loop: {}, phone: {}, machines: {}, regulars: {}, skills: {}, featured: {}, book: {}, upgrades: {}, comebacks: [], rewards: {},
      savedAt: 0
    };
  }
  let state = freshState();
  let playing = false;

  /* ------------------------------------------------------------ weather */
  function rollWeather(day, season) {
    const s = (day * 9301 + 49297) % 233280, r = s / 233280;
    const table = { Autumn: [["Sunny", .35], ["Cloudy", .3], ["Rain", .25], ["Breezy", .1]], Winter: [["Sunny", .25], ["Cloudy", .35], ["Snow", .2], ["Breezy", .2]], Spring: [["Sunny", .35], ["Cloudy", .25], ["Rain", .22], ["Thunderstorm", .08], ["Breezy", .1]], Summer: [["Sunny", .52], ["Cloudy", .2], ["Rain", .1], ["Thunderstorm", .1], ["Breezy", .08]] }[season];
    let acc = 0; for (const [w, p] of table) { acc += p; if (r < acc) return w; }
    return "Sunny";
  }
  const WEATHER_ICON = { Sunny: "☀", Cloudy: "☁", Rain: "☂", Thunderstorm: "☈", Breezy: "≋", Snow: "❅" };
  // lightning: a flash now and then in a thunderstorm, and the thunder after it (1 s for every 340 m away)
  let boltT = 4000, warnedStorm = -1;
  function lightning(dt) {
    if (state.weather !== "Thunderstorm") return;
    if ((boltT -= dt) > 0) return;
    boltT = 7000 + Math.random() * 16000;
    const km = 0.4 + Math.random() * 3;
    FRG.World.flash(km < 1.2 ? 1 : 0.6);
    if (FRG.Audio && FRG.Audio.thunder) FRG.Audio.thunder(km / 0.34, km < 1.2);
    if (warnedStorm !== state.dayCount && FRG.World.map().outdoor) { warnedStorm = state.dayCount; toast("Thunder! Lightning hits tall things and open ground. Stay away from lone trees and the water. Inside is safest."); }
  }

  /* ------------------------------------------------------------ maps and the player */
  // vx, vy: walking velocity (tiles/s); h, v: the bike's heading (radians) and speed; phase: walk cycle; pedal: crank turn
  const player = { ghost: true, x: 0, y: 0, vx: 0, vy: 0, dir: 1, phase: -1, run: false, h: Math.PI / 4, v: 0, gear: 1, pedal: 0, img: null, r: 0.2, footY: 6 };
  const cam = { x: 0, y: 0, snap: true };
  function placePlayer(pos) {
    const M = FRG.World.map();
    let p = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) ? pos : { x: M.spawn[0], y: M.spawn[1] };
    // never leave the player stuck inside something: step outward to the nearest open spot
    if (FRG.World.blocked(p.x, p.y)) {
      search: for (let r = 1; r < 12; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        const x = Math.floor(p.x) + i + 0.5, y = Math.floor(p.y) + j + 0.5;
        if (!FRG.World.blocked(x, y)) { p = { x, y }; break search; }
      }
    }
    player.x = p.x; player.y = p.y;
  }
  const onMoto = () => state.riding && state.ride === "dirt";
  const onCar = () => state.riding && state.ride === "ev";
  function refreshLook() {
    player.look = !state.riding ? FRG.People.walker(state.appearance) : onCar() ? FRG.People.car(FRG.EV.COLOR) : onMoto() ? FRG.People.moto(state.appearance) : FRG.People.cyclist(state.appearance);
    player.r = onCar() ? 0.42 : state.riding ? 0.3 : 0.2; player.footY = !state.riding ? FRG.People.FOOT_Y : onCar() ? FRG.People.CAR_FOOT_Y : onMoto() ? FRG.People.MOTO_FOOT_Y : FRG.People.BIKE_FOOT_Y;
    if (onMoto()) player.gear = Math.min(player.gear, MGEARS.length - 1); else if (state.riding) player.gear = Math.min(player.gear, GEARS.length - 1);
    if (state.riding) { player.h = Math.atan2(player.vy, player.vx) || [0, 1, 2, 3, 4, 5, 6, 7][player.dir] * Math.PI / 4; player.v = Math.hypot(player.vx, player.vy); }
    else { player.vx = Math.cos(player.h) * player.v * 0.3; player.vy = Math.sin(player.h) * player.v * 0.3; player.dir = FRG.People.dirOf(Math.cos(player.h), Math.sin(player.h), 8); player.v = 0; }
    setPlayerImg();
    updateBikeHud();
  }
  function setPlayerImg() {
    player.img = state.riding ? player.look.frame(FRG.People.dirOf(Math.cos(player.h), Math.sin(player.h), 16), onMoto() ? player.spin : player.pedal) : player.look.frame(player.dir, player.phase, player.run);
  }
  /* the electric car: get in where it's parked; get out and it stays where you leave it */
  function enterCar(x, y, h) {
    state.riding = true; state.ride = "ev";
    player.x = x; player.y = y; player.vx = player.vy = 0;
    refreshLook();
    player.h = h || 0; player.v = 0;
    setPlayerImg(); updateBikeHud(true);
  }
  function exitCar(silent) {
    if (!onCar()) return;
    const cx = player.x, cy = player.y, h = player.h;
    FRG.EV.park(state.map, cx, cy, h);
    state.riding = false; player.v = 0;
    refreshLook();
    // step out beside the car: one side, the other side, then behind or in front
    const c = Math.cos(h), n = Math.sin(h), free = (x, y) => [[0, 0], [-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].every(([a, b]) => !FRG.World.blocked(x + a, y + b));
    out: for (const [dx, dy] of [[n, -c], [-n, c], [-c, -n], [c, n]]) for (const d of [0.75, 1.1, 1.5]) {
      const x = cx + dx * d, y = cy + dy * d;
      if (free(x, y)) { player.x = x; player.y = y; break out; }
    }
    player.dir = FRG.People.dirOf(Math.cos(h), Math.sin(h), 8);
    setPlayerImg(); updateBikeHud(true);
    if (!silent) toast("Parked.");
  }
  /* the bicycle and the dirt bike stay where you get off: state.bikes[kind] = { map, x, y, h }; none = in the garage */
  const bikes = () => state.bikes || (state.bikes = {});
  function parkRide(kind) { if (kind === "bike" || kind === "dirt") bikes()[kind] = { map: state.map, x: player.x, y: player.y, h: player.h || 0 }; }
  // step to the side of the bike, so you're standing beside it, not on it
  function stepOff() {
    const h = player.h || 0, nx = -Math.sin(h), ny = Math.cos(h);
    for (const d of [0.55, -0.55, 0.8, -0.8]) { const x = player.x + nx * d, y = player.y + ny * d; if (!FRG.World.blocked(x, y)) { player.x = x; player.y = y; return; } }
  }
  const bikeInGarage = (kind) => !bikes()[kind] && !(state.riding && state.ride === kind);
  // the bicycle never goes inside: it lives outside the garage's office door, next to the front of the building
  const BIKE_HOME = { map: "fundy", x: 8.3, y: 26.9, h: Math.PI / 2 };
  function bikeHome() { if (state.flags && state.flags.bikeBuilt && !bikes().bike && !(state.riding && state.ride === "bike")) bikes().bike = Object.assign({}, BIKE_HOME); }
  // parked bikes on this map: drawn like people, and you can get on with Use
  function parkedBikes(mapId) {
    const out = [];
    for (const kind of ["bike", "dirt"]) {
      const b = bikes()[kind];
      if (b && b.map === mapId) out.push({ x: b.x, y: b.y, img: FRG.People.parked(kind, FRG.People.dirOf(Math.cos(b.h || 0), Math.sin(b.h || 0), 16)), footY: kind === "dirt" ? FRG.People.MOTO_FOOT_Y : FRG.People.BIKE_FOOT_Y });
    }
    return out;
  }
  function bikeSpots(mapId) {
    const out = [];
    for (const kind of ["bike", "dirt"]) {
      const b = bikes()[kind];
      if (b && b.map === mapId && !state.riding) out.push({ id: "parked_" + kind, x: b.x, y: b.y, r: 1.2, label: kind === "dirt" ? "Your dirt bike" : "Your bicycle", verb: "get on", use: () => toggleRide(kind) });
    }
    return out;
  }
  function goMap(id, at) {
    const fade = $("fade"); fade.classList.add("on");
    if (!FRG.Maps[id].outdoor && state.riding) {
      if (onCar()) exitCar(true);
      // ride into the garage and the bike goes in with you; anywhere else it stays outside the door
      else if (id === "garage" && state.ride === "dirt") delete bikes()[state.ride];
      else if (id === "garage") bikes().bike = Object.assign({}, BIKE_HOME);
      else {
        // leave it beside the door, not on it
        parkRide(state.ride);
        const k = bikes()[state.ride];
        for (const [dx, dy] of [[0.8, 0], [-0.8, 0], [0.8, 0.5], [-0.8, 0.5]]) if (!FRG.World.blocked(k.x + dx, k.y + dy)) { k.x += dx; k.y += dy; break; }
      }
      state.riding = false;
    }
    state.map = id;
    bikeHome();
    FRG.World.load(id);
    placePlayer(at ? { x: at[0], y: at[1] } : null);
    player.vx = player.vy = player.v = 0; player.phase = -1; cam.snap = true;
    refreshLook(); near = null; npcPeople = null;
    if (FRG.Audio) FRG.Audio.sfx("door");
    setTimeout(() => fade.classList.remove("on"), 60);
    objectiveChanged();
    if (FRG.Story) FRG.Story.onEnter(id);
  }
  function takeBikeOut(kind) {
    closeModal();
    goMap("fundy", [9.05, 27]);
    state.riding = true; state.ride = kind === "dirt" ? "dirt" : "bike"; delete bikes()[state.ride]; player.gear = 0; refreshLook();
    const key = FRG.Settings.keyLabel(kind === "dirt" ? "moto" : "ride");
    toast(`${kind === "dirt" ? "On the dirt bike" : "On the bike"}. Up to go, down to brake, left and right to steer. ${key} to get off.`, "good");
  }
  // B: the bicycle. V: the dirt bike. The same key gets you off again.
  function toggleRide(kind) {
    kind = kind || "bike";
    if (onCar()) { toast(`Press ${FRG.Settings.keyLabel("interact")} to get out of the car.`); return; }
    if (state.riding && FRG.Roads && FRG.Roads.stuck()) return;
    if (state.riding) {
      const was = state.ride;
      // hop off any time: you stop, and the bike stays standing where you left it
      player.v = 0; player.vx = 0; player.vy = 0;
      parkRide(was); stepOff();
      state.riding = false; refreshLook();
      if (was === kind) return;
    }
    if (kind === "bike" && !state.flags.bikeBuilt) { if (state.flags.dirtReady) toast(`Your dirt bike is on ${FRG.Settings.keyLabel("moto")}.`); return; }
    if (kind === "dirt" && !state.flags.dirtReady) { if (state.flags.bikeBuilt) toast(`Your bicycle is on ${FRG.Settings.keyLabel("ride")}.`); return; }
    if (!FRG.World.map().outdoor) { toast(kind === "dirt" ? "Take the dirt bike outside first." : "Take the bike outside first."); return; }
    const b = bikes()[kind], name = kind === "dirt" ? "The dirt bike" : "Your bicycle";
    if (!b) { toast(`${name} is in the garage.`); return; }
    if (b.map !== state.map) { toast(`${name} is at ${FRG.Maps[b.map] ? FRG.Maps[b.map].name : "another place"}.`); return; }
    if (Math.hypot(b.x - player.x, b.y - player.y) > 1.6) { toast(`${name} is over there. Walk to it first.`); return; }
    if (kind === "bike" && state.energy < 3) { toast("You're too tired to pedal. Eat something first.", "bad"); return; }
    const was = { x: player.x, y: player.y };
    player.x = b.x; player.y = b.y; player.h = b.h || 0;
    state.riding = true; state.ride = kind; player.gear = 0; refreshLook();
    if (FRG.World.blocked(player.x, player.y)) { state.riding = false; player.x = was.x; player.y = was.y; refreshLook(); return; }
    delete bikes()[kind];
    if (kind === "dirt" && state.fuel <= 0) toast("The tank is empty. Buy gas at Bayside Parts.", "bad");
  }
  // people standing in the current map (the mentor...)
  let npcPeople = null, npcKey = "";
  function npcs() {
    const id = FRG.World.map().id, k = FRG.Cast.key(id);
    if (k !== npcKey) { npcKey = k; npcPeople = null; }
    if (!npcPeople) npcPeople = (FRG.World.map().npcs || []).concat(FRG.Cast.here(id)).map((n) => ({ x: n.x, y: n.y, img: FRG.People.walker(n.look).frame(n.dir == null ? 1 : n.dir, -1), footY: FRG.People.FOOT_Y, when: n.when }));
    return npcPeople.filter((n) => !n.when || n.when());
  }

  const held = new Set();
  const pad = { up: false, down: false, left: false, right: false };
  const ARROWS = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right" };
  function dirHeld(id) { return pad[id] || held.has(FRG.Settings.key(id)) || [...held].some((k) => ARROWS[k] === id); }

  // screen-relative movement: "up" on screen is tile direction (-1, -1)
  function inputDir() {
    let sx = 0, sy = 0;
    if (dirHeld("up")) sy -= 1; if (dirHeld("down")) sy += 1; if (dirHeld("left")) sx -= 1; if (dirHeld("right")) sx += 1;
    if (!sx && !sy) return null;
    // screen (sx, sy) -> tiles: x - y = sx * 2, x + y = sy * 2 (a tile is twice as wide as tall)
    let dx = sx + sy, dy = sy - sx;
    const dl = Math.hypot(dx, dy) || 1;
    return [dx / dl, dy / dl];
  }
  const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
  function movePlayer(dt) {
    const s = dt / 1000;
    const tired = state.energy <= 0;
    if (tired && state.riding && !onMoto() && !onCar() && !FRG.World.map().transit) { parkRide(state.ride); stepOff(); state.riding = false; refreshLook(); toast("You're out of energy. Eat something at the diner.", "bad"); }
    const x0 = player.x, y0 = player.y;
    const moved = !state.riding ? walk(s, tired) : onCar() ? rideCar(s) : onMoto() ? rideMoto(s) : rideBike(s);
    const M = FRG.World.map();
    if (M.transit) state.timeMin += Math.hypot(player.x - x0, player.y - y0) * M.minPerTile;
    setPlayerImg();
    return moved;
  }
  function walk(s, tired) {
    const d = inputDir();
    const sprint = !!d && held.has(FRG.Settings.key("sprint")) && !tired;
    const top = tired ? 1.8 : sprint ? 4.4 : 2.8;
    // speed up and slow down quickly, but not instantly: feet need a moment to start and stop
    const tx = d ? d[0] * top : 0, ty = d ? d[1] * top : 0;
    // on ice you glide: slow to get going, slower to stop
    const M = FRG.World.map(), ice = !state.riding && M.ice && M.ice(player.x, player.y);
    const rate = (ice ? (d ? 2.4 : 0.9) : d ? 16 : 22) * s;
    player.vx = approach(player.vx, tx, rate); player.vy = approach(player.vy, ty, rate);
    const x0 = player.x, y0 = player.y;
    const how = FRG.World.move(player, player.vx * s, player.vy * s, player.r);
    const mx = player.x - x0, my = player.y - y0, dist = Math.hypot(mx, my);
    // walking into a wall: don't keep the speed (but sliding round a corner keeps it)
    if (how !== "nudge") {
      if (Math.abs(mx) < Math.abs(player.vx * s) * 0.5) player.vx = 0;
      if (Math.abs(my) < Math.abs(player.vy * s) * 0.5) player.vy = 0;
    }
    if (d) player.dir = FRG.People.dirOf(d[0], d[1], 8);
    const speed = dist / (s || 1);
    if (ice && speed > 0.25 && !d) player.phase = -1;   // gliding: feet still
    else if (speed > 0.25) {
      player.run = speed > 3.4;
      const before = player.phase < 0 ? 0 : player.phase;
      player.phase = (before + dist / (player.run ? FRG.People.RUN_STRIDE : FRG.People.STRIDE)) % 1;
      // a footstep each time a foot lands (twice a cycle)
      if (Math.floor(before * 2) !== Math.floor(player.phase * 2) && FRG.Audio) FRG.Audio.step(FRG.World.surface(player));
    } else player.phase = -1;
    useEnergy((sprint ? 0.025 : d ? 0.01 : 0.0008) * s);
    player.h = Math.atan2(player.vy, player.vx) || player.dir * Math.PI / 4;
    return dist > 0;
  }

  /* Vehicle controls (bike and dirt bike): up = go (pedal / throttle), down = brake, then back up slowly once stopped,
     left / right = steer. Steering turns the heading evenly on screen (not in tile space), slower at speed. */
  function vehicleInput() {
    return { go: dirHeld("up"), brake: dirHeld("down"), steer: (dirHeld("right") ? 1 : 0) - (dirHeld("left") ? 1 : 0) };
  }
  function steer(s, dir, rate) {
    if (!dir) return;
    // tile heading -> screen angle (a tile is twice as wide as tall), turn, then back to tiles
    const c = Math.cos(player.h), n = Math.sin(player.h);
    const a = Math.atan2((c + n) / 2, c - n) + dir * rate * s;
    const sx = Math.cos(a), sy = Math.sin(a);
    player.h = Math.atan2(sy - sx / 2, sx / 2 + sy);
  }
  // brake to a stop; once stopped, holding brake rolls you slowly backward
  function brakeOrBack(s, hard) {
    if (player.v > 0.05) player.v = Math.max(0, player.v - hard * s);
    else player.v = Math.max(-1, player.v - 3 * s);
  }

  /* the bicycle: it has a heading and a speed. It steers toward the direction you hold, rolls on when you let go,
     and brakes if you hold the opposite way. Gears: low starts quickly but tops out slow; high is the reverse. */
  const GEARS = [
    { name: "Low", ratio: 1.0, push: 7, top: 5.5 },
    { name: "Middle", ratio: 1.8, push: 4.8, top: 8.5 },
    { name: "High", ratio: 2.6, push: 3.1, top: 11.5 }
  ];
  // rolling resistance by surface: smooth pavement is easiest, grass and sand drag
  const ROLL = { road: [0.35, 1], concrete: [0.4, 1], sidewalk: [0.45, 0.95], plank: [0.5, 0.95], tile: [0.4, 1], floor: [0.45, 1], gravel: [1.6, 0.7], grass: [2.6, 0.5], lawn: [2.6, 0.5], mud: [4, 0.35], sand: [4, 0.35], brick: [0.6, 0.9] };
  let bumpT = 0;
  function rideBike(s) {
    const I = vehicleInput(), G = GEARS[player.gear];
    const surf = FRG.World.groundAt(player) || "road";
    const [roll, topF] = ROLL[surf] || [1.8, 0.85];
    const top = G.top * topF;
    steer(s, I.steer, player.v < 1 ? 3.2 : 3 - 1 * Math.min(1, player.v / 11));
    let pedalling = false;
    if (I.brake) brakeOrBack(s, 12);
    else if (I.go) {
      if (player.v < 0) player.v = Math.min(0, player.v + 6 * s);
      else { pedalling = true; if (player.v < top) player.v = Math.min(top, player.v + G.push * (1 - player.v / (top + 0.5)) * s); }
    }
    // rolling resistance and air slow you down when you stop pedalling; above the gear's top speed you can't pedal faster
    if (player.v > 0) player.v = Math.max(0, player.v - (roll + 0.025 * player.v * player.v) * s * (pedalling ? 0.3 : 1));
    else if (!I.brake) player.v = Math.min(0, player.v + 4 * s);
    if (player.v > top && pedalling) player.v = Math.max(top, player.v - 2 * s);
    const vx = Math.cos(player.h) * player.v, vy = Math.sin(player.h) * player.v;
    const x0 = player.x, y0 = player.y;
    FRG.World.move(player, vx * s, vy * s, player.r);
    const dist = Math.hypot(player.x - x0, player.y - y0);
    // hitting something: you lose most of your speed
    if (player.v > 0.5 && dist < player.v * s * 0.6) {
      if (player.v > 3 && bumpT <= 0) { if (FRG.Audio) FRG.Audio.sfx("bad"); bumpT = 0.8; }
      player.v = Math.min(player.v, dist / (s || 1) + 0.3) * 0.6;
    }
    bumpT -= s;
    // the cranks only turn when you pedal (the back wheel freewheels when you coast)
    if (pedalling) player.pedal = (player.pedal + dist / (FRG.People.WHEEL * G.ratio)) % 1;
    player.cadence = pedalling ? dist / s / (FRG.People.WHEEL * G.ratio) : 0;
    useEnergy((pedalling ? 0.012 + 0.006 * G.push * Math.min(1, roll) + 0.02 * player.v / 11 : 0.001) * s);
    updateBikeHud();
    return dist > 0;
  }
  /* the dirt bike: hold a direction for throttle. Four gears: low gears pull hard but top out slow. Too high a gear
     at low speed lugs the engine; too low a gear at speed makes it scream. It burns gas by the distance and the load,
     and it rides rough ground far better than the bicycle. Out of gas, you can only push it. */
  const MGEARS = [
    { name: "1st", push: 10, top: 4.6 },
    { name: "2nd", push: 7.2, top: 7.6 },
    { name: "3rd", push: 5.2, top: 10.6 },
    { name: "4th", push: 3.8, top: 13.6 }
  ];
  const MROLL = { road: [0.4, 1], concrete: [0.4, 1], sidewalk: [0.5, 0.95], plank: [0.6, 0.9], tile: [0.5, 1], floor: [0.5, 1], brick: [0.6, 0.9],
    gravel: [0.9, 0.92], dirt: [0.8, 0.95], grass: [1.2, 0.85], lawn: [1.2, 0.85], rock: [1.8, 0.7], mud: [2.4, 0.6], sand: [2.2, 0.6] };
  const GAS_PRICE = 1.65, TANK = 6, KM_PER_TILE = 0.05;
  function rideMoto(s) {
    const I = vehicleInput(), G = MGEARS[player.gear] || MGEARS[0];
    const surf = FRG.World.groundAt(player) || "road";
    const [roll, topF] = MROLL[surf] || [1, 0.85];
    const gas = state.fuel > 0;
    const top = gas ? G.top * topF : 1.6;
    steer(s, I.steer, player.v < 1 ? 3 : 2.8 - 1 * Math.min(1, player.v / 13));
    let throttle = 0;
    if (I.brake) brakeOrBack(s, 15);
    else if (I.go) {
      if (player.v < 0) player.v = Math.min(0, player.v + 6 * s);
      else {
        throttle = 1;
        let push = gas ? G.push : 2.5;
        if (gas && player.gear >= 2 && player.v < MGEARS[player.gear].top * 0.3) push *= 0.3;   // lugging
        if (player.v < top) player.v = Math.min(top, player.v + push * (1 - player.v / (top + 0.5)) * s);
      }
    }
    // rolling resistance, air, and the engine holding you back when you let off the gas
    if (player.v > 0) player.v = Math.max(0, player.v - (roll + 0.015 * player.v * player.v + (throttle ? 0 : gas ? 2 : 0.6)) * s * (throttle ? 0.4 : 1));
    else if (!I.brake) player.v = Math.min(0, player.v + 4 * s);
    if (player.v > top && throttle) player.v = Math.max(top, player.v - 3 * s);
    const vx = Math.cos(player.h) * player.v, vy = Math.sin(player.h) * player.v;
    const x0 = player.x, y0 = player.y;
    FRG.World.move(player, vx * s, vy * s, player.r);
    const dist = Math.hypot(player.x - x0, player.y - y0);
    if (player.v > 0.5 && dist < player.v * s * 0.6) {
      if (player.v > 3 && bumpT <= 0) { if (FRG.Audio) FRG.Audio.sfx("bad"); bumpT = 0.8; }
      player.v = Math.min(player.v, dist / (s || 1) + 0.3) * 0.5;
    }
    bumpT -= s;
    player.spin = ((player.spin || 0) + dist / (2 * Math.PI * 10 / 45.25)) % 1;
    // engine speed follows the wheel through the gear; it idles when stopped
    const load = Math.abs(player.v) / G.top;
    player.rpm = gas ? Math.max(1400, Math.min(9800, 1400 + 8000 * load + (throttle && player.v < 0.5 ? 1200 : 0))) : 0;
    player.throttle = throttle;
    // gas: a little to idle, more per tile under load and at high revs
    if (gas) {
      const use = 0.00003 * s + dist * (FRG.World.map().scale || 1) * (0.0011 + 0.0016 * throttle * (player.rpm / 9000));
      state.fuel = Math.max(0, state.fuel - use); state.motoFuel = (state.motoFuel || 0) + use;
      if (state.fuel <= 0) outOfGas();
    }
    state.motoTiles = (state.motoTiles || 0) + dist;
    useEnergy(0.0008 * s);
    updateBikeHud();
    return dist > 0;
  }
  /* the electric car: one gear, quick off the line. Letting off slows you down on its own (regen braking: the motor
     turns the car's motion back into charge);
     braking slows you hard and puts more back in the battery (FRG.EV.drive does the energy). It can't turn standing still. */
  const CROLL = { road: [0.3, 1], concrete: [0.3, 1], sidewalk: [0.4, 0.8], tile: [0.3, 1], floor: [0.3, 1], brick: [0.5, 0.85], plank: [0.6, 0.6],
    gravel: [0.8, 0.7], dirt: [0.9, 0.6], grass: [1.6, 0.45], lawn: [1.6, 0.45], rock: [2.4, 0.35], mud: [3, 0.3], sand: [3, 0.3] };
  const REGEN = 3.2;   // speed lost each second when you let off: 3.2 tiles/s, about 13 km/h a second
  const ASSIST = { road: 1, concrete: 1, gravel: 1, dirt: 1, plank: 1, brick: 1 };
  function rideCar(s) {
    const I = vehicleInput();
    const surf = FRG.World.groundAt(player) || "road";
    const [roll, topF] = CROLL[surf] || [1.5, 0.5];
    const top = 12.5 * topF * (state.weather === "Snow" ? 0.75 : 1);
    const v0 = player.v;
    const turn = Math.min(1, Math.abs(player.v) / 2) * (2.4 - 0.9 * Math.min(1, Math.abs(player.v) / 12));
    steer(s, I.steer * (player.v < 0 ? -1 : 1), turn);
    // lane help: on a road, with the wheel straight, the car settles back in line with the road (in town roads run
    // along x or y; out of town it follows the curve), so a small wobble doesn't end in the ditch
    if (!I.steer && Math.abs(player.v) > 1.5 && ASSIST[surf]) {
      const q = Math.PI / 2, M = FRG.World.map(), t = M.tangent ? M.tangent(player.x, player.y, player.h) : null;
      const want = t != null ? t : Math.round(player.h / q) * q;
      let d = want - player.h; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 0.5) player.h += d * Math.min(1, s * 3);
    }
    let go = false;
    if (I.brake) { if (player.v > 0.05) player.v = Math.max(0, player.v - 14 * s); else player.v = Math.max(-2.5, player.v - 4 * s); }
    else if (I.go) {
      if (player.v < 0) player.v = Math.min(0, player.v + 10 * s);
      else { go = true; if (player.v < top) player.v = Math.min(top, player.v + 7 * (1 - player.v / (top + 1)) * s); }
    }
    // off the accelerator the motor works as a generator (regen): it pulls the car down steadily, about as hard as
    // a light brake, and fades out at a crawl so you roll gently to a stop. (The brake pedal is harder still.)
    const regen = go || I.brake ? 0 : REGEN * Math.min(1, player.v / 1.5);
    if (player.v > 0) player.v = Math.max(0, player.v - (roll + 0.012 * player.v * player.v) * s * (go ? 0.4 : 1) - regen * s);
    else if (player.v < 0 && !I.brake) player.v = Math.min(0, player.v + 4 * s);
    if (player.v > top && go) player.v = Math.max(top, player.v - 3 * s);
    const vx = Math.cos(player.h) * player.v, vy = Math.sin(player.h) * player.v;
    const x0 = player.x, y0 = player.y;
    FRG.World.move(player, vx * s, vy * s, player.r);
    const dist = Math.hypot(player.x - x0, player.y - y0);
    let bumped = false;
    if (Math.abs(player.v) > 0.5 && dist < Math.abs(player.v) * s * 0.6) {
      if (Math.abs(player.v) > 3 && bumpT <= 0) { if (FRG.Audio) FRG.Audio.sfx("bad"); bumpT = 0.8; }
      player.v = Math.sign(player.v) * Math.min(Math.abs(player.v), dist / (s || 1) + 0.3) * 0.4; bumped = true;
    }
    bumpT -= s;
    if (!FRG.EV.drive({ dist: dist * (FRG.World.map().scale || 1), v0: Math.abs(v0), v1: bumped ? Math.abs(v0) : Math.abs(player.v), s, go })) player.v = 0;
    useEnergy(0.0005 * s);
    updateBikeHud();
    return dist > 0;
  }
  function outOfGas() {
    const inv = state.inv || (state.inv = {});
    if (inv.gasCan > 0) {
      inv.gasCan -= 1; if (!inv.gasCan) delete inv.gasCan;
      state.fuel = 2;
      toast("Out of gas! You pour in your spare 2 L can.", "bad");
      return;
    }
    toast("Out of gas. You'll have to push it. Bayside Parts sells gas.", "bad");
  }
  function shiftGear(n) {
    if (!state.riding) return;
    const max = (onMoto() ? MGEARS : GEARS).length - 1;
    const g = Math.max(0, Math.min(max, player.gear + n));
    if (g === player.gear) return;
    player.gear = g;
    if (FRG.Audio) FRG.Audio.sfx("click");
    updateBikeHud(true);
  }
  let bikeKey = "";
  // the readout changes every frame; the "get off" button stays put so it can be clicked
  function hudBox(el) {
    let info = el.querySelector(".hb-info");
    const kind = state.ride, label = onCar() ? `Get out (${FRG.Settings.keyLabel("interact")})` : `Get off (${FRG.Settings.keyLabel(onMoto() ? "moto" : "ride")})`;
    if (!info || el.dataset.kind !== kind) {
      el.dataset.kind = kind;
      el.innerHTML = `<div class="hb-info"></div>${kind === "ev" ? `<button class="btn btn-sm" data-heat="1">Heater</button><button class="btn btn-sm" data-trip="1">Trip</button>` : ""}<button class="btn btn-sm" data-off="1"></button>`;
      info = el.querySelector(".hb-info");
      el.querySelector("[data-off]").onclick = (e) => { e.currentTarget.blur(); if (onCar()) { if (!FRG.Roads.stuck()) exitCar(); } else if (state.riding) toggleRide(state.ride); };
      if (kind === "ev") {
        el.querySelector("[data-heat]").onclick = (e) => { e.currentTarget.blur(); FRG.EV.toggleHeat(); updateBikeHud(true); };
        el.querySelector("[data-trip]").onclick = (e) => { e.currentTarget.blur(); if (FRG.World.map().transit) { toast("Drive on: you're on the road already."); return; } if (Math.abs(player.v) > 0.5) { toast("Stop the car first."); return; } FRG.EV.trips(); };
      }
    }
    const btn = el.querySelector("[data-off]"); if (btn.textContent !== label) btn.textContent = label;
    return info;
  }
  function updateBikeHud(force) {
    const el = $("hud-bike"); if (!el) return;
    document.body.classList.toggle("riding", !!state.riding);
    if (!state.riding) { if (bikeKey !== "off") { el.classList.add("hidden"); bikeKey = "off"; } return; }
    if (onMoto()) return motoHud(el, force);
    if (onCar()) {
      const k = FRG.EV.hudKey(player);
      if (k === bikeKey && !force) return; bikeKey = k;
      el.classList.remove("hidden");
      hudBox(el).innerHTML = FRG.EV.hud(player);
      return;
    }
    const kmh = Math.round(Math.abs(player.v) * 2.2);
    const surf = FRG.World.groundAt(player) || "road";
    const feel = !player.cadence ? "coasting" : player.cadence > 2.2 ? "legs spinning fast" : player.cadence < 1.1 && player.v < GEARS[player.gear].top * 0.6 ? "pushing hard" : "pedalling";
    const k = [player.gear, kmh, feel, surf].join("|");
    if (k === bikeKey && !force) return; bikeKey = k;
    el.classList.remove("hidden");
    hudBox(el).innerHTML = `<div class="gears">${GEARS.map((g, i) => `<span class="${i === player.gear ? "on" : ""}">${i + 1}</span>`).join("")}</div>
      <div><b>${kmh} km/h</b> &middot; ${GEARS[player.gear].name} gear<div class="item-meta">${feel}${ROLL[surf] && ROLL[surf][0] > 2 ? ` &middot; ${surf}: hard to roll on` : ""}</div></div>`;
  }
  function motoHud(el, force) {
    const G = MGEARS[player.gear], kmh = Math.round(Math.abs(player.v) * 4), rpm = player.rpm || 0;
    const feel = !state.fuel ? "out of gas: pushing" : player.throttle && player.gear >= 2 && player.v < G.top * 0.3 ? "lugging: shift down (Q)" : rpm > 9200 ? "engine screaming: shift up (R)" : !player.throttle ? (player.v > 0.5 ? "coasting" : "idling") : "pulling";
    const kmLeft = Math.round(state.fuel / 0.04);
    const k = [player.gear, kmh, Math.round(rpm / 500), feel, state.fuel.toFixed(1)].join("|");
    if (k === bikeKey && !force) return; bikeKey = k;
    el.classList.remove("hidden");
    hudBox(el).innerHTML = `<div class="gears">${MGEARS.map((g, i) => `<span class="${i === player.gear ? "on" : ""}">${i + 1}</span>`).join("")}</div>
      <div><b>${kmh} km/h</b> &middot; ${Math.round(rpm / 100) * 100} rpm<div class="rpm"><i style="width:${Math.min(100, rpm / 100)}%" class="${rpm > 9200 ? "hot" : ""}"></i></div><div class="item-meta">${feel}</div></div>
      <div class="fuel"><b>Gas ${state.fuel.toFixed(1)} L</b><div class="fuel-bar"><i style="width:${Math.min(100, state.fuel / TANK * 100)}%" class="${state.fuel < 1 ? "low" : ""}"></i></div><div class="item-meta">about ${kmLeft} km left</div></div>`;
  }
  function useEnergy(n) { state.energy = Math.max(0, Math.min(100, state.energy - n)); }
  function addMinutes(m) { state.timeMin += m; }

  /* ------------------------------------------------------------ goals and levels */
  function jobsToNext() { return Math.max(0, (LEVEL_JOBS[state.level] || 0) - (state.levelJobs || 0)); }
  function checkLevel() {
    if (state.level >= 5 || state.blockDue || jobsToNext() > 0) return "";
    state.blockDue = state.level + 1;
    return `Your training block for ${LEVELS[state.level + 1]} is open at the trades college in ${FRG.Maps.city.name}. Take the bus from Main Street.`;
  }
  function objective() {
    const J = FRG.Jobs.state(), a = FRG.Jobs.current(), f = state.flags || {}, inv = state.inv || {}, map = FRG.Interiors ? FRG.Interiors.outside(state.map) : state.map;
    if (state.blockDue) return map === "city" ? "Go to the trades college for your training block." : `Take the bus to ${FRG.Maps.city.name} for your training block at the trades college.`;
    const urgent = FRG.Story ? FRG.Story.urgent() : "";
    if (urgent) return urgent;
    if (a && a.v.part && a.step === "repair" && !inv[a.v.part]) return `Buy a part at Bayside Parts: ${FRG.JobData.PARTS[a.v.part].name}.`;
    if (a) return `Finish the job in bay 1: ${a.title}.`;
    if (map === "city") return "Take the bus back to Fundy Road from the terminal.";
    if (f.bikeFrame && !f.bikeBuilt) return inv.chainLube ? "Rebuild the bike on the workbench in the garage." : "Buy bike chain oil at Bayside Parts.";
    // Phase 3: the class engine, then the dirt bike, then the back country
    if (state.level >= 1) {
      const rb = f.rebuild;
      if (rb && rb.engine === "dirtBike" && rb.phase === "wait" && !inv.pistonRings) return "Buy piston rings for the dirt bike at Bayside Parts.";
      if (!f.classRebuild) return "Rebuild the engine on the small-engine stand in the garage.";
      if (!f.dirtFound) return "Look under the small tarp in bay 2 of the garage.";
      if (!f.dirtEngine) return "Rebuild the dirt bike's engine (bay 2 of the garage).";
      if (!f.dirtChassis) return inv.chainLube && inv.sparkPlug ? "Fix the dirt bike's chain, tires and spark plug (bay 2)." : "Buy chain oil and a spark plug at Bayside Parts for the dirt bike.";
      if (!f.dirtReady) return (state.fuel || 0) > 0 ? "Start the dirt bike (bay 2 of the garage)." : "Buy gas for the dirt bike at Bayside Parts.";
      if (!f.backVisited) return map === "back" ? "Explore: find the lookout, the cove and the old mine." : "Ride the dirt bike up the old logging road, past the gate at the top of the trunk road.";
      if (map === "back" && !(f.backSeen && f.backSeen.length >= 3)) return "Explore: find the lookout, the cove and the old mine.";
    }
    const story = FRG.Story ? FRG.Story.objective() : "";
    if (story) return story;
    // racing (Phase 8): at the speedway, or while the car is still being set up
    const race = FRG.Race ? FRG.Race.objective(map) : "";
    if (race && (map === "speedway" || !FRG.Race.started())) return race;
    if (J.board.length || J.done === 0) return J.done === 0 && map !== "garage" ? "Go into your garage and check the work orders on the desk." : "Take a job from the work orders on the garage desk.";
    if (J.done >= 1 && !f.bikeFrame) return "Buy the old bike frame at the salvage yard, or wait for new work tomorrow.";
    if (J.done >= 2 && !f.recycled && FRG.Shop.wasteCount()) return "Take the garage's old oil, batteries and tires to the salvage yard to be recycled.";
    if (FRG.Shop.billDue()) return "The shop's power bill came. Pay it from the panel in the garage.";
    return "New work orders come in each morning. Eat, rest, or explore.";
  }
  let objKey = "";
  function objectiveChanged() { objKey = ""; }
  function updateObjective() {
    if (!playing) return;
    const t = objective();
    if (t !== objKey) { objKey = t; $("hud-goal").textContent = t; }
  }

  /* ------------------------------------------------------------ HUD + messages */
  function clock(t) {
    const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60 / 10) * 10;
    return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  let hudKey = "";
  function updateHUD() {
    const feat = FRG.Featured ? FRG.Featured.hud() : "";
    const k = [Math.floor(state.timeMin / 10), state.dayCount, state.weather, state.cash, state.level, state.shopName, Math.round(state.energy), state.map, feat, state.rep].join("|");
    if (k === hudKey) return; hudKey = k;
    const dayIn = (state.dayCount - 1) % DAYS_PER_SEASON + 1;
    $("hud-time").textContent = clock(state.timeMin);
    $("hud-day").textContent = `${FRG.Cast.DAYS[(state.dayCount - 1) % 7].slice(0, 3)} · ${state.season}, day ${dayIn}`;
    $("hud-weather").textContent = `${WEATHER_ICON[state.weather] || ""} ${state.weather}`;
    $("hud-cash").textContent = "$" + Math.floor(state.cash);
    $("hud-level").textContent = state.levelTitle;
    $("hud-name").textContent = state.shopName;
    if (FRG.Rep) $("hud-rep").innerHTML = FRG.Rep.starsHtml(11);
    $("hud-place").textContent = FRG.World.map().name;
    $("hud-feat").textContent = feat; $("hud-feat").classList.toggle("hidden", !feat);
    const e = Math.round(state.energy);
    $("hud-energy-fill").style.width = e + "%";
    $("hud-energy-fill").className = e < 20 ? "low" : e < 45 ? "mid" : "";
    $("hud-energy-num").textContent = e + "%";
  }
  let toastTimer = 0;
  function toast(msg, kind) {
    const t = $("toast"); t.textContent = msg; t.className = "toast show " + (kind || "");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = "toast"; }, 4800);
    if (FRG.Audio && kind === "good") FRG.Audio.sfx("good");
  }
  function openModal(title, html, opts) {
    $("modal-title").textContent = title; $("modal-body").innerHTML = html;
    $("modal").classList.remove("hidden");
    $("modal").querySelector(".modal").classList.toggle("wide", !!(opts && opts.wide));
    $("modal-body").scrollTop = 0;
  }
  function closeModal() { $("modal").classList.add("hidden"); $("modal-body").innerHTML = ""; }
  const modalOpen = () => !$("modal").classList.contains("hidden") || !$("creator-modal").classList.contains("hidden");

  /* ------------------------------------------------------------ using things */
  let near = null, nearKey = "";
  function updateBanner() {
    const n = FRG.World.nearest(player);
    const k = n ? n.kind + n.label + n.verb : "";
    if (k === nearKey) { near = n; return; }
    near = n; nearKey = k;
    const el = $("interact");
    if (!n) { el.classList.add("hidden"); return; }
    el.innerHTML = `<b>${esc(n.label)}</b> <span class="kbd">${esc(FRG.Settings.keyLabel("interact"))}</span> ${esc(n.verb)}`;
    el.classList.remove("hidden");
  }
  function interact() {
    const n = near;
    if (n && n.kind === "exit" && n.ref.road && FRG.Roads.take(n.ref)) return;
    if (n && n.kind === "exit" && FRG.Storm && !FRG.Storm.canGo(n.ref.to)) { toast("The road is snowed in. The plow has to go through first.", "bad"); return; }
    // in the car: drive through to the next map, or park and get out (then use whatever is here)
    if (onCar()) {
      if (n && n.kind === "exit") { goExit(n.ref); return; }
      if (FRG.Roads.stuck()) return;
      exitCar(!!n);
      if (!n || n.kind === "spot" && n.ref.id === "evCar") return;
    }
    if (!n) return;
    if (n.kind === "exit") { goExit(n.ref); return; }
    if (n.kind === "door" && n.ref.enter) { goMap(n.ref.enter); return; }
    if (FRG.Audio) FRG.Audio.sfx(n.kind === "npc" ? "talk" : "click");
    if (n.kind === "door") FRG.Places.door(n.ref);
    else if (n.kind === "spot") FRG.Places.spot(n.ref);
    else if (n.kind === "npc") FRG.Places.npc(n.ref);
  }
  function goExit(ex) { goMap(ex.to, ex.at); if (ex.h != null) player.h = ex.h; }
  // riding into an exit you can ride through (the ends of a road, the start of one) takes you through: no key needed
  function autoExit() {
    const n = near;
    if (!state.riding || !n || n.kind !== "exit" || Math.abs(player.v) < 0.8) return;
    const M = FRG.World.map();
    if (M.transit) { goExit(n.ref); return; }
    if (n.ref.road && FRG.Roads.allowed(n.ref.road) && Math.hypot(player.x - n.ref.x, player.y - n.ref.y) < (n.ref.r || 1) * 0.8) interact();
  }
  function openPause() {
    openModal("Paused", `<div class="pause-list">
        <button class="btn btn-primary" id="p-resume">Resume</button>
        <button class="btn" id="p-log">Logbook</button>
        <button class="btn" id="p-settings">Settings</button>
        <button class="btn" id="p-save">Save now</button>
        <button class="btn" id="p-out">Sign out</button>
      </div><p class="item-meta" id="p-note"></p>`);
    $("p-resume").onclick = closeModal;
    $("p-log").onclick = () => FRG.Places.logbook();
    $("p-settings").onclick = () => FRG.Settings.open(openPause);
    $("p-save").onclick = async () => { $("p-note").textContent = "Saving..."; const r = await save(true); $("p-note").textContent = r && r.mode === "cloud" ? "Saved to the cloud." : r && r.error ? r.error : "Saved on this computer."; };
    $("p-out").onclick = async () => { $("p-note").textContent = "Saving..."; await save(true); location.reload(); };
  }

  /* ------------------------------------------------------------ saving */
  let lastCloudSig = "", autosaveOn = false;
  const sig = () => JSON.stringify([state.level, state.cash, state.dayCount, state.map, Math.round(player.x), Math.round(player.y), state.jobs && state.jobs.done, state.jobs && state.jobs.active && state.jobs.active.step]);
  function stamp() { state.pos = { x: +player.x.toFixed(2), y: +player.y.toFixed(2) }; state.levelTitle = LEVELS[state.level] || LEVELS[0]; }
  async function save(cloud) {
    if (!playing) return null;
    stamp();
    if (!cloud) { FRG.CloudSync.saveLocal(state); return { mode: "local" }; }
    lastCloudSig = sig();
    const r = await FRG.CloudSync.saveToCloud(state);
    if (r && r.error) toast(r.error, "bad");
    return r;
  }
  function startAutosave() {
    if (autosaveOn) return; autosaveOn = true;
    lastCloudSig = sig();
    setInterval(() => save(false), 30000);
    setInterval(() => { if (sig() !== lastCloudSig) save(true); }, 180000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(true); });
    window.addEventListener("pagehide", () => save(false));
  }

  /* ------------------------------------------------------------ the clock */
  function tick(dtMs) {
    // one game minute per real second; the day ends at 2 AM (you pass out and wake at home)
    state.timeMin += dtMs / 1000;
    if (state.timeMin >= 26 * 60) newDay(true);
  }
  /* the teacher's class settings (weighting, target level, unit focus, practice blocks), fetched at sign-in.
     Kept in the save, so the game still follows them offline. */
  function loadClassSettings() {
    const code = state.classCode;
    FRG.CloudSync.classInfo(code).then((info) => {
      if (!playing || state.classCode !== code || !info || !info.settings) return;
      state.classSet = info.settings;
    }).catch(() => {});
  }
  function newDay(passedOut) {
    const night = Math.max(0, (31 * 60 - state.timeMin) / 60);
    if (onCar()) exitCar(true);
    FRG.Shop.endDay();
    state.dayCount += 1;
    state.season = SEASONS[Math.floor((state.dayCount - 1) / DAYS_PER_SEASON) % 4];
    state.weather = rollWeather(state.dayCount, state.season);
    state.timeMin = 7 * 60;
    if (FRG.Regulars) FRG.Regulars.newDay();
    if (FRG.Rep) FRG.Rep.newDay();
    FRG.Jobs.refill();
    if (FRG.Story) FRG.Story.newDay(night);
    if (FRG.Flip) FRG.Flip.newDay();
    const h = FRG.Maps.fundy.buildings.find((b) => b.id === "home");
    if (passedOut) {
      state.energy = Math.max(state.energy, 50);
      goMap("fundy", [h.door[0], h.door[1] + 0.3]);
      toast("You were up too late and woke up at home, still tired.", "");
    }
    setTimeout(() => { if (modalOpen()) return; if (FRG.Storm && FRG.Storm.active() && !FRG.Story.story().storm.told) FRG.Storm.morning(); else if (FRG.Shop.billDue()) FRG.Shop.showBill(); }, 900);
    save(true);
  }
  function sleep() {
    const h = FRG.Maps.fundy.buildings.find((b) => b.id === "home");
    // sleeping after midnight is still "tonight"
    if (state.timeMin < 24 * 60) state.timeMin = 24 * 60;
    state.energy = 100;
    if (FRG.Audio) FRG.Audio.sfx("sleep");
    newDay(false);
    goMap("fundy", [h.door[0], h.door[1] + 0.3]);
    const ev = FRG.EV && FRG.EV.ev(), night = ev && ev.night;
    if (ev) ev.night = 0;
    toast(`Good morning! ${state.season}, day ${(state.dayCount - 1) % DAYS_PER_SEASON + 1}. ${state.weather}.${night ? ` The car charged ${night.toFixed(1)} kWh overnight.` : ""}`, "good");
  }
  const hour = () => (state.timeMin / 60) % 24;

  /* ------------------------------------------------------------ main loop */
  let last = 0, fpsT = 0, fpsN = 0, fps = 0;
  /* play time for the teacher: seconds per real date, counted while the game is open, visible and in use
     (a key, click or touch in the last 2 minutes), including time in job screens */
  let lastInput = 0;
  function countPlay(dt) {
    if (!playing || document.hidden || performance.now() - lastInput > 120000) return;
    const p = state.play || (state.play = {}), d = FRG.Grades.today();
    p[d] = (p[d] || 0) + dt / 1000;
  }
  function frame(t) {
    const dt = Math.min(50, last ? t - last : 16); last = t;
    countPlay(dt);
    const racing = playing && FRG.Race && FRG.Race.active();
    if (racing && !modalOpen()) FRG.Race.update(dt, vehicleInput());
    else if (playing && !modalOpen()) {
      tick(dt);
      FRG.Life.update(dt, { player, hour: hour(), season: state.season, weather: state.weather, gfx: FRG.Settings.gfx() });
      FRG.Trail.update(dt, player);
      if (FRG.EV) FRG.EV.update(dt);
      lightning(dt);
      movePlayer(dt);
      updateBanner();
      autoExit();
      if (FRG.Loop) FRG.Loop.update(dt, player);
      if (FRG.Phone) FRG.Phone.update(dt);
      if (FRG.Skills) FRG.Skills.update(dt);
      if (FRG.Events) FRG.Events.update(dt);
    }
    const mapId = FRG.World.map().id;
    const raceCars = playing && FRG.Race ? FRG.Race.sprites(mapId) : [];
    const people = racing ? raceCars.concat(FRG.Life.list())
      : player.img ? [player].concat(playing ? npcs().concat(parkedBikes(mapId), FRG.Life.list(), FRG.EV ? FRG.EV.sprites(mapId) : [], FRG.Story ? FRG.Story.sprites(mapId) : [], raceCars) : []) : [];
    // the camera follows smoothly, looking a little ahead when you move fast (in a race: your race car)
    const fo = racing ? FRG.Race.focus() : null;
    const vx = fo ? fo.vx : state.riding ? Math.cos(player.h) * player.v : player.vx, vy = fo ? fo.vy : state.riding ? Math.sin(player.h) * player.v : player.vy;
    const tx = (fo ? fo.x : player.x) + vx * 0.28, ty = (fo ? fo.y : player.y) + vy * 0.28;
    if (cam.snap) { cam.x = tx; cam.y = ty; cam.snap = false; }
    else { const k = 1 - Math.exp(-dt / 140); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; }
    FRG.World.render({ people, cam, hour: hour(), weather: state.weather, season: state.season, dark: playing && FRG.Storm ? FRG.Storm.dark(mapId) : 0, gfx: FRG.Settings.gfx(), dt });
    if (playing && !racing && FRG.Guide) FRG.Guide.draw(dt);
    if (playing) { updateHUD(); updateObjective(); }
    if (FRG.Audio && FRG.Audio.squeal) FRG.Audio.squeal(racing && !modalOpen() ? FRG.Race.squeal() : 0);
    if (FRG.Audio && playing) FRG.Audio.engine(modalOpen() ? 0 : racing ? FRG.Race.rpm() * 2 : FRG.Race && FRG.Race.dynoRpm() ? FRG.Race.dynoRpm() * 2 : onMoto() ? player.rpm || 0 : 0);
    if (FRG.Audio && playing) FRG.Audio.update({ hour: hour(), season: state.season, weather: state.weather, waterDist: FRG.World.waterDist(player), inside: !FRG.World.map().outdoor });
    fpsN++; if (t - fpsT > 1000) { fps = fpsN; fpsN = 0; fpsT = t; }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ input */
  function onKey(e) {
    const k = (e.key || "").toLowerCase();
    if (FRG.Settings.isCapturing && FRG.Settings.isCapturing()) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (k === "escape") {
      if (!$("modal").classList.contains("hidden")) { closeModal(); e.preventDefault(); return; }
      if (playing && !modalOpen()) { if (FRG.Race && FRG.Race.active()) FRG.Race.retire(); else openPause(); e.preventDefault(); }
      return;
    }
    if (!playing || modalOpen()) return;
    // zoom the camera in and out (the mouse wheel does the same)
    if (k === "+" || k === "=" || k === "-" || k === "_") { FRG.World.zoomStep(k === "-" || k === "_" ? -1 : 1); e.preventDefault(); return; }
    if (FRG.Race && FRG.Race.active()) { held.add(k); if (ARROWS[k] || FRG.Settings.actionFor(k)) e.preventDefault(); return; }
    if (FRG.Settings.is("interact", e) || k === "enter") { interact(); e.preventDefault(); return; }
    if (FRG.Settings.is("ride", e)) { toggleRide("bike"); return; }
    if (FRG.Settings.is("moto", e)) { toggleRide("dirt"); return; }
    if (FRG.Settings.is("gearDown", e)) { shiftGear(-1); return; }
    if (FRG.Settings.is("gearUp", e)) { shiftGear(1); return; }
    if (FRG.Settings.is("logbook", e)) { FRG.Places.logbook(); return; }
    if (FRG.Settings.is("phone", e) && FRG.Phone) { FRG.Phone.open(); return; }
    if (FRG.Settings.is("mute", e) && FRG.Audio) { FRG.Audio.setMuted(!FRG.Audio.isMuted()); toast(FRG.Audio.isMuted() ? "Sound off" : "Sound on"); return; }
    held.add(k);
    if (ARROWS[k] || FRG.Settings.actionFor(k)) e.preventDefault();
  }
  function setupInput() {
    window.addEventListener("keydown", onKey);
    ["keydown", "pointerdown", "touchstart"].forEach((ev) => window.addEventListener(ev, () => { lastInput = performance.now(); }, { capture: true, passive: true }));
    window.addEventListener("keyup", (e) => { held.delete((e.key || "").toLowerCase()); if (e.key === "Shift") held.delete("shift"); });
    window.addEventListener("blur", () => { held.clear(); Object.keys(pad).forEach((k) => (pad[k] = false)); });
    document.querySelectorAll("[data-pad]").forEach((b) => {
      const id = b.dataset.pad;
      const on = (e) => { e.preventDefault(); if (FRG.Race && FRG.Race.active() && pad[id] == null) return; if (id === "use") interact(); else if (id === "ride") toggleRide("bike"); else if (id === "moto") toggleRide("dirt"); else if (id === "gdown") shiftGear(-1); else if (id === "gup") shiftGear(1); else pad[id] = true; };
      const off = (e) => { e.preventDefault(); if (pad[id] != null) pad[id] = false; };
      b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
    });
    $("btn-menu").onclick = () => { if (playing && !modalOpen()) { if (FRG.Race && FRG.Race.active()) FRG.Race.retire(); else openPause(); } };
    $("btn-log").onclick = () => { if (playing && !modalOpen()) FRG.Places.logbook(); };
    $("modal-close").onclick = closeModal;
  }

  /* ------------------------------------------------------------ sign-in screen */
  const LOOKS = {
    skin: [["#f2c9a5", "Light"], ["#e8b48a", "Fair"], ["#c98e62", "Medium"], ["#a06a44", "Tan"], ["#7a4a2c", "Brown"], ["#4f2f1d", "Dark"]],
    hair: [["#3b2618", "Brown"], ["#1c1a1a", "Black"], ["#c9a24e", "Blond"], ["#9a4a22", "Red"], ["#8a8a8a", "Grey"], ["#5a3a7a", "Purple"]],
    shirt: [["#2f5d8c", "Blue coveralls"], ["#3d6b3a", "Green coveralls"], ["#8c2f2f", "Red coveralls"], ["#3a3a42", "Charcoal coveralls"], ["#c9852b", "Orange coveralls"]],
    pants: [["#2a3440", "Navy"], ["#3a3a3a", "Black"], ["#5a4a36", "Brown"], ["#4a5a6a", "Denim"]]
  };
  function setupLogin() {
    const Mem = FRG.LoginMemory, statusEl = $("login-status"), startBtn = $("btn-start");
    Object.keys(LOOKS).forEach((k) => { $("pick-" + k).innerHTML = LOOKS[k].map(([v, n]) => `<option value="${v}">${n}</option>`).join(""); $("pick-" + k).value = state.appearance[k]; });
    const fail = (msg, focusId) => { statusEl.className = "login-status bad"; statusEl.textContent = msg; startBtn.disabled = false; if (focusId) $(focusId).focus(); };
    const say = (msg, cls) => { statusEl.className = "login-status " + (cls || ""); statusEl.textContent = msg; };

    const pv = $("preview-canvas"), pc = pv.getContext("2d");
    function drawPreview() {
      Object.keys(LOOKS).forEach((k) => (state.appearance[k] = $("pick-" + k).value));
      const f = FRG.People.walker(state.appearance).frame(1, -1);
      pc.clearRect(0, 0, pv.width, pv.height);
      pc.fillStyle = "#b9b4a8"; pc.beginPath(); pc.ellipse(pv.width / 2, pv.height - 22, 54, 16, 0, 0, 7); pc.fill();
      pc.imageSmoothingEnabled = true;
      // the figure's feet are 6 px above its canvas bottom; draw it 3x
      pc.drawImage(f, pv.width / 2 - f.width * 1.5, pv.height - 22 - (f.height - 6) * 3, f.width * 3, f.height * 3);
    }
    Object.keys(LOOKS).forEach((k) => $("pick-" + k).addEventListener("change", drawPreview));
    drawPreview();
    function setAppearance(ap) {
      if (!ap) return;
      Object.keys(LOOKS).forEach((k) => { const sel = $("pick-" + k); if (ap[k] && [...sel.options].some((o) => o.value === ap[k])) sel.value = ap[k]; });
      drawPreview();
    }

    startBtn.onclick = async () => {
      startBtn.disabled = true;
      if (FRG.Audio) FRG.Audio.init();
      const classCode = $("input-class-code").value.trim().toUpperCase() || "EPT11";
      const shopName = $("input-name").value.trim();
      const pin = $("input-pin").value.trim();
      if (!shopName) { fail("Type your name (the one you'll use all year).", "input-name"); return; }
      const remembered = Mem.find(classCode, shopName);
      const pinHash = !pin && remembered && remembered.pinHash ? remembered.pinHash : null;
      if (!pin && !pinHash) { fail("Enter your 4-digit PIN.", "input-pin"); return; }
      say("Opening the garage...");
      let isNew = false;
      const look = Object.assign({}, state.appearance);
      try {
        const result = await FRG.CloudSync.loadFromCloud(classCode, shopName, pin, pinHash);
        if (result && result.error) {
          if (pinHash) { Mem.forgetPin(classCode, shopName); renderRecents(); fail("Please type your PIN to sign in again.", "input-pin"); return; }
          fail(result.error, "input-pin"); return;
        }
        const attemptKey = `${classCode}|${shopName}`.toLowerCase();
        if (result && result.unreachable && startBtn.dataset.offlineOk !== attemptKey) {
          say("Couldn't reach the save server, so we can't check for an existing save. Check your connection and try again, or click Start again to play offline (progress is kept on this computer).", "warn");
          startBtn.dataset.offlineOk = attemptKey; startBtn.disabled = false; return;
        }
        if (result && result.state) {
          state = Object.assign(freshState(), result.state);
          toast(`Welcome back, ${state.shopName}!`, "good");
          if (result.newerLocal) FRG.CloudSync.saveToCloud(state);
        } else {
          if (pinHash) { Mem.forgetPin(classCode, shopName); renderRecents(); fail("Please type your PIN to sign in again.", "input-pin"); return; }
          if (!/^\d{4}$/.test(pin)) { fail("New player: choose a PIN of exactly 4 numbers, and remember it.", "input-pin"); return; }
          state = freshState();
          state.appearance = look;
          state.classCode = classCode; state.shopName = shopName; state.pin = pin;
          state.weather = rollWeather(1, "Autumn");
          isNew = true;
          await FRG.CloudSync.saveToCloud(state);
        }
      } catch (err) {
        console.error(err);
        state.classCode = classCode; state.shopName = shopName; state.pin = pin;
      }
      Mem.remember(state.classCode, state.shopName, { appearance: state.appearance, pinHash: ($("input-remember").checked || !!pinHash) ? FRG.CloudSync.pinHashOf(state) : null });
      $("input-pin").value = "";
      if (!FRG.Maps[state.map]) state.map = "fundy";
      if (FRG.Maps[state.map].transit) { const ex = FRG.Maps[state.map].exits[0]; state.map = ex.to; state.pos = { x: ex.at[0], y: ex.at[1] }; }
      if (!state.flags) state.flags = {};
      if (!state.inv) state.inv = {};
      if (!FRG.Maps[state.map].outdoor) state.riding = false;
      if (state.riding && state.ride === "ev" && !(FRG.EV && FRG.EV.owned())) state.riding = false;
      bikeHome();
      FRG.World.load(state.map);
      refreshLook();
      placePlayer(state.pos);
      loadClassSettings();
      FRG.Jobs.refill();
      if (FRG.Book) FRG.Book.sync();
      lastInput = performance.now();
      playing = true;
      startAutosave();
      $("creator-modal").classList.add("hidden");
      $("hud").classList.remove("hidden");
      startBtn.disabled = false;
      hudKey = ""; updateHUD(); objectiveChanged();
      if (FRG.Phone) FRG.Phone.reset();
      if (isNew) {
        openModal("Fundy Road Garage", `<p>Your great-uncle has left you his old garage on the Fundy shore. The bays are full of junk, the sign is peeling, and the town still needs someone to fix its cars.</p>
          <p>Walk with <span class="kbd">W A S D</span> or the arrow keys, hold <span class="kbd">Shift</span> to hurry, and press <span class="kbd">E</span> to go in, talk or use things.</p>
          <p>Your goal is always at the top of the screen. Start by going into the garage.</p>
          <div class="dialog-actions"><button class="btn btn-primary" id="m-ok">Let's go</button></div>`);
        $("m-ok").onclick = closeModal; $("m-ok").focus();
      }
    };
    ["input-class-code", "input-name", "input-pin"].forEach((id) => $(id).addEventListener("keydown", (e) => { if (e.key === "Enter" && !startBtn.disabled) { e.preventDefault(); startBtn.click(); } }));

    function renderRecents() {
      const box = $("recent-logins"), items = Mem.list();
      if (!items.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
      box.classList.remove("hidden");
      box.innerHTML = `<h3>Welcome back! Pick your name:</h3><div class="recent-list">${items.map((e, i) => `
        <div class="recent-item">
          <button type="button" class="recent-pick" data-ri="${i}"><span class="rp-name">${esc(e.name)}</span><span class="rp-meta">${esc(e.code)}${e.pinHash ? " · signed in" : ""}</span></button>
          <button type="button" class="recent-forget" data-rf="${i}" title="Remove from this computer" aria-label="Remove ${esc(e.name)} from this computer">×</button>
        </div>`).join("")}</div><p class="recent-or">Someone else? Fill in the form below.</p>`;
      box.querySelectorAll("[data-ri]").forEach((b) => (b.onclick = () => {
        const e = items[Number(b.dataset.ri)];
        $("input-class-code").value = e.code; $("input-name").value = e.name; $("input-pin").value = "";
        setAppearance(e.appearance); say("");
        if (e.pinHash) startBtn.click();
        else { say(`Hi ${e.name}! Type your PIN and press Enter.`); $("input-pin").focus(); }
      }));
      box.querySelectorAll("[data-rf]").forEach((b) => (b.onclick = () => { const e = items[Number(b.dataset.rf)]; Mem.remove(e.code, e.name); renderRecents(); }));
    }
    renderRecents();
    const lastLogin = Mem.list()[0];
    if (lastLogin && !$("input-class-code").value) $("input-class-code").value = lastLogin.code;
    $("btn-login-settings").onclick = () => { $("creator-modal").classList.add("hidden"); FRG.Settings.open(() => { closeModal(); $("creator-modal").classList.remove("hidden"); }); };
  }

  function start() {
    const missing = ["Iso", "Maps", "Art", "World", "Settings", "CloudSync", "LoginMemory", "Audio", "Jobs", "Places", "Grades", "Blueprint"].filter((m) => !FRG[m]);
    if (missing.length) { $("login-status").textContent = "Missing game file(s): " + missing.join(", "); return; }
    FRG.World.init($("game-canvas"));
    FRG.World.setParked((x, y) => playing && !!FRG.EV && FRG.EV.blocks(x, y));
    FRG.World.setExtraSpots((id) => (playing ? bikeSpots(id) : []));
    FRG.World.load("fundy");
    placePlayer(null);
    setupInput();
    if (FRG.Phone) FRG.Phone.init();
    setupLogin();
    FRG.Settings.onChange(() => { nearKey = ""; });
    requestAnimationFrame(frame);
  }

  return {
    get state() { return state; },
    get player() { return player; },
    fps: () => fps,
    bikeInGarage, start, toast, openModal, closeModal, save, newDay, sleep, goMap, takeBikeOut, enterCar, exitCar, addMinutes, useEnergy, GAS_PRICE, TANK, KM_PER_TILE,
    objective, objectiveChanged, checkLevel, jobsToNext, LEVELS
  };
})();

window.addEventListener("DOMContentLoaded", () => FRG.Game.start());
