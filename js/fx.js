window.FRG = window.FRG || {};

/**
 * FRG.Fx: little things that make riding and driving feel alive. Nothing here changes the game, only how it looks.
 *
 *   puff(x, y, o)        dust, mud, snow or tyre smoke at a tile spot: o = { col, n, size, up, spread, life, back: [vx, vy] }
 *   update(dt)           moves the puffs
 *   sprites()            the puffs, as items for FRG.World.render's people list
 *   skid(x0, y0, x1, y1, col, w)   a skid mark painted onto this visit's ground (gone when you leave the map)
 *   shake(px)            a short camera jolt (a hard landing, a crash); offset(dt) gives this frame's [dx, dy]
 *   shadow(z)            a soft round shadow for something in the air (smaller and fainter the higher it is)
 *
 * Puffs are copies of a few cached round pictures, and there are never many (Lite: fewer, No Effects: none).
 */
FRG.Fx = (function () {
  const imgs = {};
  // a soft round puff of one colour, cached by colour and size
  function puffImg(col, r) {
    const key = col + r;
    if (imgs[key]) return imgs[key];
    const cv = document.createElement("canvas"); cv.width = cv.height = r * 2 + 2;
    const c = cv.getContext("2d"), g = c.createRadialGradient(r + 1, r + 1, 0, r + 1, r + 1, r);
    g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.beginPath(); c.arc(r + 1, r + 1, r, 0, 7); c.fill();
    return (imgs[key] = cv);
  }
  const shadows = [];
  function shadow(z) {
    const i = Math.max(0, Math.min(5, Math.floor(z / 14)));
    if (!shadows[i]) {
      const w = 36 - i * 3, h = 14 - i, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const c = cv.getContext("2d"); c.fillStyle = `rgba(0,0,0,${0.45 - i * 0.05})`; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); c.fill();
      shadows[i] = cv;
    }
    return shadows[i];
  }

  const max = () => { const g = FRG.Settings ? FRG.Settings.gfx() : "full"; return g === "off" ? 0 : g === "lite" ? 26 : 70; };
  let list = [];
  function puff(x, y, o) {
    o = o || {};
    const cap = max();
    for (let i = 0; i < (o.n || 1); i++) {
      if (list.length >= cap) list.shift();
      if (!cap) return;
      const a = Math.random() * Math.PI * 2, sp = (o.spread == null ? 0.8 : o.spread) * (0.4 + Math.random() * 0.6);
      const b = o.back || [0, 0];
      list.push({ x: x + (Math.random() - 0.5) * 0.2, y: y + (Math.random() - 0.5) * 0.2, z: o.z || 2,
        vx: Math.cos(a) * sp + b[0], vy: Math.sin(a) * sp + b[1], vz: (o.up == null ? 14 : o.up) * (0.6 + Math.random() * 0.6),
        t: 0, life: (o.life || 0.7) * (0.75 + Math.random() * 0.5), r: Math.max(2, Math.round((o.size || 5) * (0.7 + Math.random() * 0.6))), col: o.col || "rgba(170,140,100,.55)", grav: o.grav || 0 });
    }
  }
  function update(dt) {
    const s = dt / 1000;
    for (const p of list) {
      p.t += s; p.x += p.vx * s; p.y += p.vy * s; p.z = Math.max(0, p.z + p.vz * s);
      p.vz -= p.grav * s; p.vx *= Math.pow(0.15, s); p.vy *= Math.pow(0.15, s);
    }
    list = list.filter((p) => p.t < p.life);
    if (shakeK > 0.05) shakeK *= Math.pow(0.002, s); else shakeK = 0;
  }
  function sprites() {
    return list.map((p) => {
      const k = p.t / p.life, grow = p.grav ? 1 : 1 + k * 1.2;     // dust spreads as it fades; mud drops don't
      const img = puffImg(p.col, Math.round(p.r * grow));
      return { x: p.x, y: p.y, img, footY: img.height / 2, lift: p.z, r: 0.05, alpha: Math.max(0, 1 - k) };
    });
  }
  function clear() { list = []; }

  // skid marks: painted straight onto the ground picture, so they cost nothing to draw again
  function skid(x0, y0, x1, y1, col, w) {
    if (!FRG.World.decal) return;
    FRG.World.decal((c, S) => {
      const [a, b] = S(x0, y0), [e, f] = S(x1, y1);
      c.strokeStyle = col; c.lineWidth = w || 2.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke();
    });
  }

  let shakeK = 0;
  function shake(px) { shakeK = Math.max(shakeK, Math.min(12, px)); }
  function offset() {
    if (!shakeK) return null;
    return [(Math.random() - 0.5) * 2 * shakeK, (Math.random() - 0.5) * 2 * shakeK];
  }

  return { puff, update, sprites, clear, skid, shake, offset, shadow };
})();
