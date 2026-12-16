window.FRG = window.FRG || {};

/**
 * FRG.Iso: the isometric projection and the helpers every sprite is drawn with.
 *
 * World positions are in tiles (x runs down-right on screen, y runs down-left). One tile is 64 x 32 px on screen.
 *   toScreen(x, y)      world tile position -> pixel position on the big world picture
 *   sprite(w, d, h, fn) draws an object once into its own small canvas and returns it for reuse every frame.
 *                       w, d = footprint in tiles; h = how tall it is in px. fn(c, P) draws it, where P(x, y, z)
 *                       turns a point in the object's own tiles (z = px up) into canvas pixels.
 *   box, roof, wall     shaded blocks, gabled roofs and flat rectangles on a wall, the pieces buildings are made of.
 *
 * Everything is drawn once into a cache: each frame only copies finished pictures, which keeps Chromebooks smooth.
 */
FRG.Iso = (function () {
  const TW = 32, TH = 16;          // half a tile's width and height on screen
  const N = 48;                    // the home town is N x N tiles
  // where tile (0, 0) sits on the current map's world picture; FRG.World sets it when a map loads
  let OX = N * TW, OY = 64;
  function setOrigin(ox, oy) { OX = ox; OY = oy; }

  const toScreen = (x, y) => [OX + (x - y) * TW, OY + (x + y) * TH];
  // screen pixel -> world tile (used for clicks later)
  const toWorld = (sx, sy) => { const a = (sx - OX) / TW, b = (sy - OY) / TH; return [(a + b) / 2, (b - a) / 2]; };
  // P for drawing straight onto the world picture: world tile (x, y) at z px up
  const worldP = (x, y, z) => { const [a, b] = toScreen(x, y); return [a, b - (z || 0)]; };

  // a colour made lighter (f > 1) or darker (f < 1); takes "#rrggbb" or "rgb(r,g,b)"
  function shade(col, f) {
    let r, g, b;
    if (col[0] === "#") { const n = parseInt(col.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
    else [r, g, b] = col.match(/[\d.]+/g).map(Number);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return `rgb(${ch(r)},${ch(g)},${ch(b)})`;
  }
  function poly(c, pts, fill) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  /** a sprite: footprint w x d tiles, h px tall. Returns { cv, ax, ay, w, d } where (ax, ay) is the
   *  canvas pixel of the footprint's back corner, tile (0, 0, 0). */
  // zScale: buildings are drawn taller than their numbers say (see FRG.Art.TALL), so a storey is taller than a person
  let zScale = 1;
  function setZScale(k) { zScale = k || 1; }
  function sprite(w, d, h, draw, opts) {
    const zs = (opts && opts.zs) || zScale;
    h = h * zs;
    const pad = 10, W = (w + d) * TW + pad * 2, H = (w + d) * TH + h + pad * 2;
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(W); cv.height = Math.ceil(H);
    const c = cv.getContext("2d");
    const ax = d * TW + pad, ay = h + pad;
    const P = (x, y, z) => [ax + (x - y) * TW, ay + (x + y) * TH - (z || 0) * zs];
    if (!(opts && opts.noShadow)) {
      c.globalAlpha = 0.2;
      poly(c, [P(0, 0, 0), P(w, 0, 0), P(w + 0.45, d + 0.25, 0), P(0.3, d + 0.35, 0)], "#000");
      c.globalAlpha = 1;
    }
    draw(c, P);
    return { cv, ax, ay, w, d };
  }

  /** a shaded block from (x, y, z) to (x + w, y + d, z + h); shows the left, right and top faces */
  // winter sprites (FRG.Art.snowy): tops of boxes and roofs are drawn snow-covered
  let snow = false;
  function setSnow(v) { snow = !!v; }
  const SNOW_TOP = "#eef2f6";
  function box(c, P, x, y, z, w, d, h, col) {
    poly(c, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], shade(col, 0.93));
    poly(c, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], shade(col, 0.78));
    poly(c, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], snow ? SNOW_TOP : shade(col, 1.07));
  }
  /** a gabled roof over a w x d block whose walls are z px tall; the ridge runs along x */
  // Drawn back to front: the far slope, anything on it (mid: a chimney), the gable end, the near slope, and last the
  // bits of both slopes that overhang past the gable (x from w to w + o), so the roof edge stays in front of the gable.
  function roof(c, P, w, d, z, rise, col, over, mid) {
    const o = over == null ? 0.12 : over, m = d / 2;
    const far = snow ? "#d5dde7" : shade(col, 0.8), near = snow ? "#f1f4f8" : col;
    poly(c, [P(-o, -o, z - 3), P(w + o, -o, z - 3), P(w + o, m, z + rise), P(-o, m, z + rise)], far);
    if (mid) mid();
    poly(c, [P(w, 0, z), P(w, d, z), P(w, m, z + rise)], "#d9cfb8");
    poly(c, [P(-o, m, z + rise), P(w + o, m, z + rise), P(w + o, d + o, z - 3), P(-o, d + o, z - 3)], near);
    if (o > 0) {
      poly(c, [P(w, -o, z - 3), P(w + o, -o, z - 3), P(w + o, m, z + rise), P(w, m, z + rise)], far);
      poly(c, [P(w, m, z + rise), P(w + o, m, z + rise), P(w + o, d + o, z - 3), P(w, d + o, z - 3)], near);
      // the gable's edge under the overhang, a thin shadow line
      c.save(); c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 1; c.beginPath();
      const a = P(w + 0.01, 0, z), b = P(w + 0.01, m, z + rise), e = P(w + 0.01, d, z);
      c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.stroke(); c.restore();
    }
    if (snow) poly(c, [P(-o, d + o, z - 3), P(w + o, d + o, z - 3), P(w + o, d + o, z - 6), P(-o, d + o, z - 6)], shade(col, 0.85));
  }
  /** a flat roof with a little parapet */
  function flatRoof(c, P, w, d, z, col) {
    poly(c, [P(0, 0, z), P(w, 0, z), P(w, d, z), P(0, d, z)], snow ? SNOW_TOP : shade(col, 1.05));
    poly(c, [P(0.12, 0.12, z), P(w - 0.12, 0.12, z), P(w - 0.12, d - 0.12, z), P(0.12, d - 0.12, z)], snow ? "#e1e7ee" : shade(col, 0.88));
  }
  /** a rectangle painted on the front-left wall (the face at y = d), from x0 to x1 and z0 to z1 */
  function wall(c, P, y, x0, x1, z0, z1, col) {
    poly(c, [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], col);
  }
  /** a rectangle on the front-right wall (the face at x = w) */
  function wallR(c, P, x, y0, y1, z0, z1, col) {
    poly(c, [P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], col);
  }
  /** a wheel: a circle r px across standing in the x-z plane (axis "x", a wall at y) or the y-z plane (axis "y"),
   *  projected point by point so it leans with the wall (and turns with "@y" sprites) */
  function disc(c, P, x, y, z, r, col, axis) {
    const t = r / 35.8;
    c.fillStyle = col; c.beginPath();
    for (let k = 0; k <= 20; k++) {
      const a = (k / 20) * Math.PI * 2, u = Math.cos(a) * t, h = Math.sin(a) * r;
      const q = axis === "y" ? P(x, y + u, z + h) : P(x + u, y, z + h);
      k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
    }
    c.closePath(); c.fill();
  }
  /** text lying flat on the front-left wall, centred at (x, y, z) */
  // words painted on a wall that faces +y, centred on (x, y, z). maxW: the sign's width in tiles; words that would run
  // past its edges are drawn smaller so they fit (with a little margin)
  const fitted = [];
  function wallText(c, P, x, y, z, text, font, col, maxW) {
    const [sx, sy] = P(x, y, z);
    c.save();
    c.setTransform(1, 0.5, 0, 1, sx, sy);
    c.font = font; c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle";
    if (maxW) { const room = maxW * TW * 0.86, w = c.measureText(text).width; if (w > room) { const k = room / w; c.scale(k, k); fitted.push([text, Math.round(k * 100)]); } }
    c.fillText(text, 0, 0);
    c.restore();
  }

  return { TW, TH, N, setZScale, setSnow, isSnow: () => snow, setOrigin, origin: () => [OX, OY], worldP, toScreen, toWorld, shade, poly, sprite, box, roof, flatRoof, wall, wallR, wallText, disc, fitted };
})();
