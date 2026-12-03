window.FRG = window.FRG || {};

/**
 * FRG.World: draws the town and keeps the player out of walls.
 *   init(canvas)          builds the ground picture and the object list (once)
 *   fit()                 matches the drawing size to the window: always 540 px tall inside, width by shape
 *   blocked(x, y)         true where nobody can stand (water, buildings, trees, fences...)
 *   move(p, dx, dy)       moves p by (dx, dy) tiles, sliding along walls
 *   nearestDoor(p)        the building whose door p is standing at, or null
 *   render(view)          one frame: ground, objects and people (back to front), then night and rain
 *
 * Speed: the ground is one cached picture and every object is a cached sprite, so a frame is mostly copying
 * pictures. The drawing size stays at 540 px tall (scaled up by the browser), which is what keeps Chromebooks smooth.
 */
FRG.World = (function () {
  const I = FRG.Iso, T = FRG.Town, N = T.N;
  let cv, ctx, ground, objs = [], solid = null, VW = 960, VH = 540;
  const GROUND = { grass: ["#86b86f", "#7fb068"], road: ["#5b6068", "#5b6068"], gravel: ["#b9b4a8", "#b2ada0"], plank: ["#9a7350", "#8d6847"], mud: ["#a5523a", "#9b4c35"], water: ["#3f7fa6", "#3b79a0"], sand: ["#d8c79a", "#d1c091"] };

  function buildGround() {
    const W = N * 2 * I.TW, H = N * 2 * I.TH + I.OY * 2;
    ground = document.createElement("canvas"); ground.width = W; ground.height = H;
    const c = ground.getContext("2d");
    c.fillStyle = GROUND.water[0]; c.fillRect(0, 0, W, H);
    // beyond the edge of town: dark woods inland, the bay along the bottom
    for (let y = -14; y < N + 14; y++) for (let x = -14; x < N + 14; x++) {
      if (x >= 0 && y >= 0 && x < N && y < N) continue;
      const [sx, sy] = I.toScreen(x, y);
      if (sx < -I.TW || sx > W + I.TW || sy < -I.TH * 2 || sy > H) continue;
      c.fillStyle = y >= 41 ? GROUND.water[(x + y) % 2] : (x * 5 + y * 3) % 4 ? "#4d7a43" : "#47723e";
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.lineTo(sx, sy + 2 * I.TH); c.lineTo(sx - I.TW, sy + I.TH); c.closePath(); c.fill();
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const g = T.ground(x, y), [sx, sy] = I.toScreen(x, y);
      const pair = GROUND[g] || GROUND.grass;
      c.fillStyle = pair[(x * 7 + y * 13) % 3 === 0 ? 1 : 0];
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + I.TW, sy + I.TH); c.lineTo(sx, sy + 2 * I.TH); c.lineTo(sx - I.TW, sy + I.TH); c.closePath(); c.fill();
      if (g === "plank") { c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 1; for (let k = 0.25; k < 1; k += 0.25) { const [a, b] = I.toScreen(x, y + k), [e, f] = I.toScreen(x + 1, y + k); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); } }
      if (g === "water" && (x * 3 + y * 5) % 7 === 0) { c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - 10, sy + 16); c.lineTo(sx + 6, sy + 16); c.stroke(); }
      if (g === "mud" && (x + y * 3) % 5 === 0) { c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.ellipse(sx, sy + 16, 9, 3, 0, 0, 7); c.fill(); }
    }
    // road centre lines
    c.fillStyle = "#e9e2d0";
    for (let y = 0; y <= 36; y += 2) if (!(y >= 19 && y <= 22) && !(y >= 34)) dash(c, 13, y + 0.2, 13, y + 0.8);
    for (let x = 0; x < N; x += 2) if (!(x >= 11 && x <= 14) && !(x >= 29 && x <= 32)) dash(c, x + 0.2, 21, x + 0.8, 21);
    for (let x = 5; x < 44; x += 2) if (!(x >= 11 && x <= 14) && !(x >= 29 && x <= 32)) dash(c, x + 0.2, 36, x + 0.8, 36);
  }
  function dash(c, x0, y0, x1, y1) {
    const [a, b] = I.toScreen(x0, y0), [e, f] = I.toScreen(x1, y1);
    c.strokeStyle = "#e9e2d0"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke();
  }

  function buildObjects() {
    objs = [];
    solid = new Uint8Array(N * N);
    const add = (sp, o) => {
      const s = FRG.Art.get(sp); if (!s) return;
      const w = o.w || s.w, d = o.d || s.d;
      objs.push({ s, x: o.x, y: o.y, x1: o.x + w, y1: o.y + d, key: o.x + w / 2 + o.y + d / 2, name: sp });
      if (o.block !== false) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const X = o.x + i, Y = o.y + j; if (X >= 0 && Y >= 0 && X < N && Y < N) solid[Y * N + X] = 1; }
    };
    T.BUILDINGS.forEach((b) => add(b.sprite, b));
    T.decor().forEach((o) => add(o.sprite, o));
    objs.sort((a, b) => a.key - b.key);
  }

  function blocked(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    if (X < 0 || Y < 0 || X >= N || Y >= N) return true;
    if (solid[Y * N + X]) return true;
    const g = T.ground(X, Y);
    return g === "water";
  }
  // a person is a small circle (radius 0.22 tiles): test its four sides
  const R = 0.22;
  const fits = (x, y) => !blocked(x - R, y - R) && !blocked(x + R, y - R) && !blocked(x - R, y + R) && !blocked(x + R, y + R);
  function move(p, dx, dy) {
    let moved = false;
    if (dx && fits(p.x + dx, p.y)) { p.x += dx; moved = true; }
    if (dy && fits(p.x, p.y + dy)) { p.y += dy; moved = true; }
    return moved;
  }
  function nearestDoor(p) {
    let best = null, bd = 0.95;
    T.BUILDINGS.forEach((b) => { const d = Math.hypot(p.x - b.door[0], p.y - b.door[1]); if (d < bd) { bd = d; best = b; } });
    return best;
  }
  const surface = (p) => { const g = T.ground(Math.floor(p.x), Math.floor(p.y)); return g === "road" ? "path" : g === "plank" ? "bridge" : g === "gravel" ? "cobble" : g === "sand" || g === "mud" ? "sand" : "grass"; };
  // distance to the bay, for the sound of the water
  const waterDist = (p) => Math.max(0, 41 - p.y);

  function fit() {
    if (!cv) return;
    const r = cv.parentElement.getBoundingClientRect();
    const ar = Math.max(4 / 3, Math.min(2.4, r.width / Math.max(1, r.height)));
    VH = 540; VW = Math.round(VH * ar);
    if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; }
  }

  function init(canvas) {
    cv = canvas; ctx = cv.getContext("2d", { alpha: false });
    buildGround(); buildObjects(); fit();
    window.addEventListener("resize", fit);
  }

  /* ---------------------------------------------------------------- drawing */
  let drops = [], dropMode = "";
  function rain(n) {
    if (dropMode !== String(n)) { dropMode = String(n); drops = []; for (let i = 0; i < n; i++) drops.push({ x: Math.random(), y: Math.random(), v: 0.8 + Math.random() * 0.6 }); }
  }
  let light = null;
  function nightAlpha(h) {
    if (h >= 7 && h < 18) return 0;
    if (h >= 18 && h < 21) return (h - 18) / 3 * 0.58;
    if (h >= 5 && h < 7) return (7 - h) / 2 * 0.58;
    return 0.58;
  }

  /** view: { people: [{x, y, frames, face, flip, step}], cam: {x, y}, hour, weather, gfx, dt } */
  function render(view) {
    const [cx, cy] = I.toScreen(view.cam.x, view.cam.y);
    let ox = Math.round(cx - VW / 2), oy = Math.round(cy - VH / 2 - 20);
    ox = Math.max(0, Math.min(ground.width - VW, ox)); oy = Math.max(0, Math.min(ground.height - VH, oy));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ground, ox, oy, VW, VH, 0, 0, VW, VH);
    ctx.setTransform(1, 0, 0, 1, -ox, -oy);

    // visible objects + people, then back to front
    const list = [], x0 = ox - 40, y0 = oy - 40, x1 = ox + VW + 40, y1 = oy + VH + 160;
    for (const o of objs) {
      const [sx, sy] = I.toScreen(o.x, o.y), X = sx - o.s.ax, Y = sy - o.s.ay;
      if (X > x1 || Y > y1 || X + o.s.cv.width < x0 || Y + o.s.cv.height < y0) continue;
      o.X = X; o.Y = Y; list.push(o);
    }
    for (const p of view.people) {
      const img = p.frames[p.face][p.step];
      const [sx, sy] = I.toScreen(p.x, p.y);
      list.push({ person: p, img, X: sx - img.width / 2, Y: sy - img.height + 4, x: p.x - 0.2, y: p.y - 0.2, x1: p.x + 0.2, y1: p.y + 0.2, key: p.x + p.y });
    }
    list.sort(order);
    for (const it of list) {
      if (it.person && it.person.flip) { ctx.save(); ctx.translate(it.X + it.img.width, it.Y); ctx.scale(-1, 1); ctx.drawImage(it.img, 0, 0); ctx.restore(); }
      else ctx.drawImage(it.img || it.s.cv, it.X, it.Y);
    }

    // night: a dark tint, with lamps and windows glowing on Full
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const na = nightAlpha(view.hour) + (view.weather === "Rain" ? 0.08 : view.weather === "Cloudy" ? 0.04 : 0);
    if (na > 0.01) {
      if (view.gfx === "full" && nightAlpha(view.hour) > 0.15) {
        if (!light || light.width !== VW || light.height !== VH) { light = document.createElement("canvas"); light.width = VW; light.height = VH; }
        const l = light.getContext("2d");
        l.globalCompositeOperation = "source-over"; l.clearRect(0, 0, VW, VH);
        l.fillStyle = `rgba(14,22,52,${na})`; l.fillRect(0, 0, VW, VH);
        l.globalCompositeOperation = "destination-out";
        const glows = [];
        for (const it of list) { const L = it.s && FRG.Art.lights[it.name]; if (L) for (const g of L) glows.push([it.X + g[0] - ox, it.Y + g[1] - oy, g[2]]); }
        for (const [gx, gy, r] of glows) { const gr = l.createRadialGradient(gx, gy, 2, gx, gy, r); gr.addColorStop(0, "rgba(0,0,0,.9)"); gr.addColorStop(1, "rgba(0,0,0,0)"); l.fillStyle = gr; l.fillRect(gx - r, gy - r, r * 2, r * 2); }
        ctx.drawImage(light, 0, 0);
        ctx.globalCompositeOperation = "lighter";
        for (const [gx, gy, r] of glows) { const gr = ctx.createRadialGradient(gx, gy, 1, gx, gy, r * 0.6); gr.addColorStop(0, "rgba(255,190,110,.35)"); gr.addColorStop(1, "rgba(255,190,110,0)"); ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2); }
        ctx.globalCompositeOperation = "source-over";
      } else { ctx.fillStyle = `rgba(14,22,52,${na})`; ctx.fillRect(0, 0, VW, VH); }
    }
    // rain
    const n = view.weather === "Rain" ? (view.gfx === "full" ? 420 : view.gfx === "lite" ? 140 : 0) : 0;
    rain(n);
    if (n) {
      const s = view.dt / 1000;
      ctx.strokeStyle = "rgba(215,230,250,.5)"; ctx.lineWidth = 1; ctx.beginPath();
      for (const r of drops) { r.y += r.v * s; r.x -= r.v * s * 0.12; if (r.y > 1) { r.y -= 1; r.x = Math.random(); } if (r.x < 0) r.x += 1; const x = r.x * VW, y = r.y * VH; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13); }
      ctx.stroke();
    }
    return list.length;
  }
  // back-to-front: if one footprint is entirely behind the other on an axis, it goes first; otherwise by centre
  function order(a, b) {
    const ab = a.x1 <= b.x + 0.001 || a.y1 <= b.y + 0.001, ba = b.x1 <= a.x + 0.001 || b.y1 <= a.y + 0.001;
    if (ab && !ba) return -1;
    if (ba && !ab) return 1;
    return a.key - b.key;
  }

  return { init, fit, render, blocked, move, nearestDoor, surface, waterDist, size: () => [VW, VH] };
})();
