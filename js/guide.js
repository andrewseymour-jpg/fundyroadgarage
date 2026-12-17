window.FRG = window.FRG || {};

/**
 * FRG.Guide: an arrow that shows where to go for the goal on the HUD (FRG.Game.objective()).
 * The goal's words are matched to a place (RULES). If the place is on another map, the arrow points at the way
 * there first: the door out, the building's door, the bus stop, the road out of town.
 * A bouncing arrow sits over the place when you can see it; at the edge of the screen it points the way.
 *   target()        { map, x, y, r } where the arrow points now (null = no arrow)
 *   draw(dt)        every frame, after FRG.World.render (FRG.Game)
 * Turned off with state.phone.arrows === false (the phone's settings).
 */
FRG.Guide = (function () {
  const st = () => FRG.Game.state, f = () => st().flags || {};
  const ride = () => (st().riding ? st().ride : "");
  // the garage is its own map, but it works like a room in town
  const parentOf = (m) => (m === "garage" ? "fundy" : (FRG.Maps[m] && FRG.Maps[m].inside) || null);
  const buildingOf = (m) => (m === "garage" ? "garage" : FRG.Maps[m] && FRG.Maps[m].building);
  const outer = (m) => parentOf(m) || m;

  // what the goal says -> where it is: { map, spot } (a spot id), { map } (the room's first spot), { map, at: [x, y] }
  const backNext = () => { const seen = f().backSeen || []; return ["lookout", "cove", "mine"].find((k) => seen.indexOf(k) < 0) || "lookout"; };
  const evAt = () => { const e = FRG.EV && FRG.EV.ev(); return e ? { map: e.map, spot: "evCar", at: [e.x + 1, e.y + 1.5] } : { map: "fundy", at: [8.2, 30] }; };
  const RULES = [
    // the town events (FRG.Events): these come first, as their goals mention the fire hall, a generator, the barn
    [/fix-off/i, () => ({ map: "fundy", spot: "ev_fixoff" })],
    [/tractor pull/i, () => ({ map: "fundy", spot: "ev_pull" })],
    [/Rosie's food tent/i, () => ({ map: "fundy", spot: "ev_food" })],
    [/judges' stand/i, () => ({ map: "fundy", spot: "evJudge" })],
    [/Remy's outboard/i, () => ({ map: "fundy", spot: "ev_mix" })],
    [/Jean-Luc's outboard/i, () => ({ map: "fundy", spot: "ev_pump" })],
    [/end of the wharf/i, () => ({ map: "fundy", spot: "ev_gear" })],
    [/they leave at dawn|sleep it out/i, () => ({ map: "fundy", at: [6.5, 33.9] })],
    [/loader won't lift/i, () => ({ map: "farm", spot: "ev_loader" })],
    [/baler stopped/i, () => ({ map: "farm", spot: "ev_baler" })],
    [/hay elevator/i, () => ({ map: "farm", spot: "ev_elevator" })],
    [/See Gail at the barn/i, () => ({ map: "farm", spot: "barnLook" })],
    [/snowblowers/i, () => ({ map: "fundy", spot: "ev_blowers" })],
    [/plow truck/i, () => ({ map: "fundy", spot: "ev_plow" })],
    [/standby generator/i, () => ({ map: "fundy", spot: "ev_standby" })],
    [/training block|trades college/i, () => ({ map: "in_college" })],
    [/bus back to Fundy Road|terminal/i, () => ({ map: "in_terminal" })],
    [/Bayside Parts|Dot at/i, () => ({ map: "in_parts", spot: "counter" })],
    [/salvage yard|old oil, batteries/i, () => ({ map: "in_salvage", spot: "counter" })],
    [/work orders/i, () => ({ map: "garage", spot: "desk" })],
    [/bay 1/i, () => ({ map: "garage", spot: "bay" })],
    [/small tarp|dirt bike's engine|dirt bike's chain|Start the dirt bike|\(bay 2\)/i, () => ({ map: "garage", spot: "tarps" })],
    [/big tarp|pickup in bay 2/i, () => ({ map: "garage", spot: "pickup" })],
    [/workbench/i, () => ({ map: "garage", spot: "bench" })],
    [/small-engine stand/i, () => ({ map: "garage", spot: "engineStand" })],
    [/park your electric car in front/i, () => ({ map: "fundy", at: [8.2, 30] })],
    [/electrical panel|power bill/i, () => ({ map: "garage", spot: "panel" })],
    [/Roadside call/i, () => { const e = FRG.EV.ev(), c = e && e.call; return c ? { map: c.map, spot: "evCall" } : null; }],
    [/electric car|12 V battery/i, evAt],
    [/fire hall|ambulance/i, () => ({ map: "in_firehall" })],
    [/town hall/i, () => ({ map: "in_townhall" })],
    [/generator|Coldwell Dairy/i, () => ({ map: "farm", spot: "barnLook" })],
    [/logging road/i, () => ({ map: "back", spot: "lookout" })],
    [/lookout, the cove/i, () => ({ map: "back", spot: backNext() })],
    [/pit garage|Sign up at your pit|Race day/i, () => ({ map: "in_pit" })],
    [/Speedway/i, () => ({ map: "in_pit" })]
  ];

  function spotOn(mapId, id) {
    const here = FRG.World.map();
    const lists = [mapId === here.id ? here.spots : null, FRG.Maps[mapId] && FRG.Maps[mapId].spots].filter(Boolean);
    for (const L of lists) for (const s of L) if (s.id === id && (!s.when || s.when())) return s;
    return null;
  }
  function doorOf(mapId, bId) {
    const b = (FRG.Maps[mapId].buildings || []).find((q) => q.id === bId);
    if (!b) return null;
    const d = b.door || [b.x + b.w / 2, b.y + b.d + 0.55];
    return [d[0], d[1] + 0.3];
  }
  const exitTo = (M, to, test) => (M.exits || []).find((e) => e.to === to && (!e.when || e.when()) && (!test || test(e)));
  const ex = (e) => (e ? { x: e.x, y: e.y, r: e.r || 1.2, exit: true } : null);
  const sp = (s) => (s ? { x: s.x, y: s.y, r: s.r || 1.2 } : null);

  // the next place to go on this map, on the way to map `goal`
  function hop(cur, goal) {
    const M = FRG.Maps[cur];
    if (!M) return null;
    // inside a room: out the door
    if (parentOf(cur)) return ex(M.exits[0]);
    // the room you want is in this map: its door
    if (parentOf(goal) === cur) { const d = doorOf(cur, buildingOf(goal)); return d ? { x: d[0], y: d[1], r: 1.2 } : null; }
    const dest = outer(goal);
    if (M.transit) return ex(exitTo(M, dest) || exitTo(M, "fundy") || M.exits[0]);
    const direct = exitTo(M, dest);
    if (direct) return ex(direct);
    if (cur === "fundy") {
      if (dest === "city" || dest === "speedway") return ride() === "ev" ? ex(exitTo(M, "hwy")) || sp(spotOn("fundy", "busStop")) : sp(spotOn("fundy", "busStop"));
      if (dest === "back") return ex(exitTo(M, "log")) || sp(spotOn("fundy", "trailhead"));
      if (dest === "farm") return ex(exitTo(M, "shore")) || { x: 1.2, y: 36.5, r: 1.5 };
    }
    if (cur === "city") {
      if (dest === "speedway") return ex(exitTo(M, "speedway"));
      if (ride() === "ev") return ex(exitTo(M, "hwy"));
      const d = doorOf("city", "terminal"); return d ? { x: d[0], y: d[1], r: 1.2 } : null;
    }
    return ex(exitTo(M, "city") || exitTo(M, "fundy") || M.exits[0]);
  }

  // a map can steer the arrow round a wall on the way to a place on the same map: guideVia(player, target) -> [x, y] or null
  function target() {
    const T = rawTarget(), M = FRG.World.map();
    if (!T || !M || !M.guideVia) return T;
    const v = M.guideVia(FRG.Game.player, T);
    return v ? { x: v[0], y: v[1], r: 0.6, via: true } : T;
  }
  let cacheKey = "", cacheT = null;
  function rawTarget() {
    const s = st();
    if (!s || (s.phone && s.phone.arrows === false)) return null;
    const goal = FRG.Game.objective(), cur = FRG.World.map().id;
    const key = goal + "|" + cur + "|" + ride() + "|" + (f().backSeen || []).length;
    if (key === cacheKey && cacheT !== undefined && !(cacheT && cacheT.live)) return cacheT;
    cacheKey = key; cacheT = null;
    const rule = RULES.find(([re]) => re.test(goal));
    let t = rule ? rule[1]() : null;
    if (t && FRG.Maps[t.map]) {
      if (t.map === cur) {
        const s1 = t.spot ? spotOn(cur, t.spot) : t.at ? null : (FRG.Maps[cur].spots || [])[0];
        cacheT = s1 ? { x: s1.x, y: s1.y, r: s1.r || 1.2, live: t.spot === "evCar" || t.spot === "evCall" } : t.at ? { x: t.at[0], y: t.at[1], r: 1.5 } : null;
        // a spot that comes and goes (the electric car): look again next frame
        if (!cacheT && (t.spot === "evCar" || t.spot === "evCall")) cacheT = t.at ? { x: t.at[0], y: t.at[1], r: 1.5, live: true } : null;
      } else cacheT = hop(cur, t.map);
    }
    return cacheT;
  }

  /* ------------------------------------------------------------------ drawing (one arrow sprite, drawn once) */
  let arrow = null;
  function sprite() {
    if (arrow) return arrow;
    const c = document.createElement("canvas"); c.width = 46; c.height = 40;
    const g = c.getContext("2d"); g.scale(1.35, 1.35);
    // points down: a fat chevron, dark outline, orange fill
    const path = () => { g.beginPath(); g.moveTo(17, 27); g.lineTo(31, 11); g.lineTo(23, 11); g.lineTo(23, 3); g.lineTo(11, 3); g.lineTo(11, 11); g.lineTo(3, 11); g.closePath(); };
    path(); g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "rgba(20,24,30,.85)"; g.stroke();
    path(); g.fillStyle = "#ffb12e"; g.fill();
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(12, 4, 4, 9);
    arrow = c; return c;
  }
  let t0 = 0;
  function draw(dt) {
    const T = target();
    if (!T) return;
    const p = FRG.Game.player, ctx = FRG.World.ctx(), [VW, VH] = FRG.World.size();
    if (!T.via && Math.hypot(p.x - T.x, p.y - T.y) < (T.r || 1.2) * 0.9) return;   // you're there: the prompt takes over
    t0 += dt || 16;
    const img = sprite(), z = FRG.World.zoom();
    const [sx, sy] = FRG.World.pix(T.x, T.y, 46);
    const bob = Math.sin(t0 / 220) * 5;
    const pad = 26, top = 84;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (sx > pad && sx < VW - pad && sy > top && sy < VH - pad) {
      // on screen: bob over the place, with a soft ring on the ground
      const [gx, gy] = FRG.World.pix(T.x, T.y, 0);
      ctx.strokeStyle = "rgba(255,177,46,.8)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(gx, gy, 16 * z, 8 * z, 0, 0, 7); ctx.stroke();
      ctx.drawImage(img, Math.round(sx - img.width / 2), Math.round(sy - img.height + bob));
      return;
    }
    // off screen: at the edge, pointing the way
    const cx = VW / 2, cy = VH / 2, dx = sx - cx, dy = sy - cy;
    const k = Math.min((VW / 2 - pad) / Math.max(1, Math.abs(dx)), (VH / 2 - pad - (dy < 0 ? top - pad : 0)) / Math.max(1, Math.abs(dy)));
    const ex = cx + dx * k, ey = cy + dy * k, a = Math.atan2(dy, dx) - Math.PI / 2;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.translate(0, bob * 0.6);
    ctx.drawImage(img, -img.width / 2, -img.height + 6); ctx.restore();
  }
  return { target, draw, RULES };
})();
