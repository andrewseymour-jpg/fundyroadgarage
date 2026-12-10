window.FRG = window.FRG || {};

/**
 * FRG.Dash: the big gauge cluster at the bottom middle of the screen, in your line of sight while you ride or drive
 * (the bicycle, the dirt bike, the electric car and the race car).
 *
 *   draw(d)   d = { kmh, dial: { v, min, max, red?, zero?, label, ticks, nums?, zones?: [[from, to, colour]] },
 *                   gear: "3", gearLabel, gears: ["1", "2", ...], gi (which pill is lit),
 *                   leds: 0..1 (the shift light), flash (all lit, blinking: shift now / rev limiter),
 *                   bar: { label, frac, low, sub } or null, hint, hintCol }
 *   hide()
 *
 * Drawn on its own small canvas, and only when something on it changes.
 */
FRG.Dash = (function () {
  const W = 440, H = 136;
  let cv = null, c = null, key = "", shown = false;
  function setup() {
    if (cv) return true;
    cv = document.getElementById("dash");
    if (!cv) return false;
    const r = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    cv.width = W * r; cv.height = H * r;
    c = cv.getContext("2d"); c.scale(r, r);
    return true;
  }
  function show(on) {
    if (on === shown || !setup()) return;
    shown = on;
    cv.classList.toggle("hidden", !on);
    document.body.classList.toggle("dash-on", on);
    if (!on) key = "";
  }
  const FONT = (px, w) => `${w || 800} ${px}px Archivo, system-ui, sans-serif`;
  function rr(x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  // the round dial: a 270 degree sweep from bottom left, over the top, to bottom right
  const A0 = Math.PI * 0.75, SWEEP = Math.PI * 1.5;
  function dial(d, gear, gearLabel) {
    const cx = 74, cy = 72, R = 52;
    const ang = (v) => A0 + Math.max(0, Math.min(1, (v - d.min) / (d.max - d.min))) * SWEEP;
    const arc = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(cx, cy, R, a, b); c.stroke(); };
    c.lineCap = "butt";
    arc(A0, A0 + SWEEP, "rgba(255,255,255,.12)", 9);
    for (const [a, b, col] of d.zones || []) arc(ang(a), ang(b), col, 9);
    if (d.red != null) arc(ang(d.red), A0 + SWEEP, "rgba(255,110,90,.55)", 9);
    // the filled part: from zero (or the start) to the value
    const z = ang(d.zero != null ? d.zero : d.min), v = ang(d.v);
    const hot = d.red != null && d.v >= d.red;
    const col = hot ? "#ff8f7a" : d.zero != null && d.v < d.zero ? "#7fe0a0" : d.fill || "#9ff0b8";
    if (Math.abs(v - z) > 0.01) arc(Math.min(z, v), Math.max(z, v), col, 9);
    // ticks and numbers
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.5;
    c.fillStyle = "rgba(243,239,230,.75)"; c.font = FONT(9, 600); c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i <= d.ticks; i++) {
      const a = A0 + SWEEP * i / d.ticks, ca = Math.cos(a), sa = Math.sin(a);
      c.beginPath(); c.moveTo(cx + ca * (R - 11), cy + sa * (R - 11)); c.lineTo(cx + ca * (R - 6), cy + sa * (R - 6)); c.stroke();
      if (d.nums) c.fillText(String(Math.round(d.min + (d.max - d.min) * i / d.ticks) / 1000), cx + ca * (R - 19), cy + sa * (R - 19));
    }
    // the needle, under the gear number
    const a = ang(d.v);
    c.strokeStyle = "#e8a33d"; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); c.lineTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)); c.stroke();
    c.fillStyle = "rgba(18,24,32,.95)"; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.fill();
    c.fillStyle = "#f3efe6"; c.font = FONT(34); c.fillText(gear, cx, cy + 2);
    c.fillStyle = "rgba(243,239,230,.7)"; c.font = FONT(10, 700); c.fillText(gearLabel || "GEAR", cx, cy + 40);
    c.fillText(d.label, cx, cy + 53);
  }

  function draw(d) {
    if (!setup()) return;
    show(true);
    const blink = d.flash ? (Math.floor(performance.now() / 120) % 2) : 0;
    const k = JSON.stringify([d.kmh, Math.round(d.dial.v * 100 / (d.dial.max - d.dial.min)), d.gear, d.gi, d.leds && Math.round(d.leds * 10), blink, d.bar && [d.bar.label, Math.round(d.bar.frac * 100), d.bar.sub], d.hint, d.gearLabel]);
    if (k === key) return; key = k;
    c.clearRect(0, 0, W, H);
    rr(1, 1, W - 2, H - 2, 16); c.fillStyle = "rgba(18,24,32,.86)"; c.fill();
    c.strokeStyle = "rgba(255,255,255,.1)"; c.lineWidth = 1; c.stroke();
    dial(d.dial, d.gear, d.gearLabel);

    // the shift light: ten lamps that fill up as the engine winds up; all of them blink when it's time to shift
    const mx = 222;
    if (d.leds != null) {
      for (let i = 0; i < 10; i++) {
        const lit = d.flash ? blink : d.leds * 10 > i + 0.5;
        const col = d.flash ? "#ff5a4a" : i < 5 ? "#6fe08f" : i < 8 ? "#ffd27a" : "#ff6b5a";
        c.fillStyle = lit ? col : "rgba(255,255,255,.1)";
        c.beginPath(); c.arc(mx - 63 + i * 14, 18, 4.5, 0, 7); c.fill();
      }
    }
    // the speed, big
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.fillStyle = "#f3efe6"; c.font = FONT(60); c.fillText(String(d.kmh), mx, 86);
    c.fillStyle = "rgba(243,239,230,.7)"; c.font = FONT(12, 700); c.fillText("km/h", mx, 104);

    // the gears, as a row of pills; the one you're in is lit
    const gx = 306, gw = 120, n = d.gears.length, pw = (gw - (n - 1) * 4) / n;
    c.font = FONT(13); c.textBaseline = "middle";
    d.gears.forEach((g, i) => {
      rr(gx + i * (pw + 4), 12, pw, 24, 6);
      c.fillStyle = i === d.gi ? "#e8a33d" : "rgba(255,255,255,.12)"; c.fill();
      c.fillStyle = i === d.gi ? "#1f2328" : "rgba(243,239,230,.8)"; c.fillText(g, gx + i * (pw + 4) + pw / 2, 25);
    });
    c.textAlign = "left"; c.fillStyle = "rgba(243,239,230,.8)"; c.font = FONT(12, 600);
    if (d.gearName) c.fillText(d.gearName, gx, 50);
    if (d.bar) {
      c.fillStyle = d.bar.low ? "#ff8f7a" : "#f3efe6"; c.font = FONT(13); c.fillText(d.bar.label, gx, 72);
      rr(gx, 82, gw, 8, 4); c.fillStyle = "rgba(255,255,255,.15)"; c.fill();
      if (d.bar.frac > 0) { rr(gx, 82, Math.max(8, gw * Math.min(1, d.bar.frac)), 8, 4); c.fillStyle = d.bar.low ? "#ff8f7a" : d.bar.col || "#e8a33d"; c.fill(); }
      if (d.bar.sub) { c.fillStyle = "rgba(243,239,230,.7)"; c.font = FONT(11, 600); c.fillText(d.bar.sub, gx, 102); }
    }
    // one short line of advice along the bottom
    if (d.hint) {
      c.textAlign = "center"; c.font = FONT(13); c.fillStyle = d.hintCol || "#c9d1d9";
      c.fillText(d.hint, 268, 122, 300);
    }
  }
  return { draw, hide: () => show(false), W, H };
})();
