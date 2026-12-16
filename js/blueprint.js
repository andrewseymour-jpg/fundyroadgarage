window.FRG = window.FRG || {};

/**
 * FRG.Blueprint: teaching pictures in the blueprint style (white lines on blue, labelled parts).
 * The blueprint look always means "this is how it works".
 *
 *   draw(canvas, key, opts)   draws picture `key` to fit the canvas. Keys: mower, plugGood, plugFouled, gap,
 *                             brake, padsWorn, battery, terminalClean, terminalCrust, meter, bus, bikeGears
 *   opts: gap { mm }, meter { dial, red, black, reading }
 */
FRG.Blueprint = (function () {
  const BG = "#1d4f86", GRID = "rgba(255,255,255,.09)", INK = "#eaf2fb", SOFT = "rgba(234,242,251,.55)", HOT = "#ffd27a", BAD = "#ff8f7a", OK = "#9ff0b8";

  function base(cv) {
    const c = cv.getContext("2d"), W = cv.width, H = cv.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = BG; c.fillRect(0, 0, W, H);
    c.strokeStyle = GRID; c.lineWidth = 1;
    for (let x = 0; x < W; x += 16) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); c.stroke(); }
    for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); c.stroke(); }
    c.strokeStyle = SOFT; c.strokeRect(6.5, 6.5, W - 13, H - 13);
    // drawings are made for 360 x 220 and scaled to fit
    const s = Math.min(W / 360, H / 220);
    c.setTransform(s, 0, 0, s, (W - 360 * s) / 2, (H - 220 * s) / 2);
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 2; c.lineJoin = "round"; c.lineCap = "round";
    c.font = "600 12px Archivo, Arial, sans-serif"; c.textBaseline = "middle";
    return c;
  }
  const line = (c, pts, col, w) => { c.save(); if (col) c.strokeStyle = col; if (w) c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); c.restore(); };
  const rect = (c, x, y, w, h, col) => { c.save(); if (col) c.strokeStyle = col; c.strokeRect(x, y, w, h); c.restore(); };
  const circ = (c, x, y, r, col, fill) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (col !== null) { if (col) c.strokeStyle = col; c.stroke(); } c.restore(); };
  // text that wraps to fit the drawing (lines centred on y)
  function fitText(c, text, x, y, align, maxW) {
    const words = String(text).split(" "), lines = [];
    let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    c.textAlign = align;
    lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * 14));
  }
  // a label with a leader line to the part
  function label(c, text, tx, ty, px, py, col) {
    c.save(); c.strokeStyle = SOFT; c.lineWidth = 1; c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(px, py); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
    c.fillStyle = col || INK;
    const right = tx < px;
    fitText(c, text, tx + (right ? -4 : 4), ty, right ? "right" : "left", right ? tx - 16 : 344 - tx);
    c.restore();
    circ(c, px, py, 2.5, null, col || INK);
  }
  // a left-aligned label (wraps to maxW) with a leader line from the part to the nearest side of the text
  function tag(c, text, tx, ty, px, py, col, maxW) {
    c.save(); c.font = "600 11px Archivo, Arial, sans-serif";
    const W = maxW || Math.min(150, 348 - tx), words = String(text).split(" "), lines = [];
    let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > W && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    const w = Math.max(...lines.map((l) => c.measureText(l).width)), h = lines.length * 13, top = ty - h / 2;
    const ex = px < tx ? tx - 3 : px > tx + w ? tx + w + 3 : px, ey = ex === px ? (py < ty ? top - 2 : top + h + 2) : ty;
    c.strokeStyle = SOFT; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(px, py); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    c.fillStyle = col || INK; c.textAlign = "left";
    lines.forEach((l, i) => c.fillText(l, tx, top + 6.5 + i * 13));
    c.restore();
    circ(c, px, py, 2.5, null, col || INK);
  }
  const title = (c, t) => { c.save(); c.font = "800 13px Archivo, Arial, sans-serif"; c.fillStyle = HOT; c.textAlign = "left"; c.fillText(t.toUpperCase(), 16, 22); c.restore(); };

  function plug(c, x, y, fouled, gapPx) {
    // body: terminal, insulator, hex, threads, electrodes
    rect(c, x - 5, y - 70, 10, 14);
    line(c, [[x - 9, y - 56], [x + 9, y - 56], [x + 7, y - 20], [x - 7, y - 20], [x - 9, y - 56]]);
    for (let k = 0; k < 3; k++) line(c, [[x - 8, y - 50 + k * 8], [x + 8, y - 50 + k * 8]], SOFT, 1);
    line(c, [[x - 15, y - 20], [x + 15, y - 20], [x + 15, y - 6], [x - 15, y - 6], [x - 15, y - 20]]);
    for (let k = 0; k < 5; k++) line(c, [[x - 10, y - 4 + k * 5], [x + 10, y - 1 + k * 5]], INK, 1.5);
    line(c, [[x - 10, y - 6], [x - 10, y + 22]]); line(c, [[x + 10, y - 6], [x + 10, y + 22]]);
    // centre electrode and the hooked side electrode
    const g = gapPx == null ? 10 : gapPx;
    line(c, [[x, y + 22], [x, y + 30]], INK, 3);
    line(c, [[x + 10, y + 22], [x + 14, y + 30 + g], [x - 4, y + 30 + g]], INK, 3);
    if (fouled) { c.save(); c.fillStyle = "rgba(15,20,30,.75)"; c.beginPath(); c.ellipse(x + 2, y + 28, 16, 10, 0, 0, 7); c.fill(); c.restore(); }
    return y + 30;   // bottom of the centre electrode
  }

  const D = {
    mower(c) {
      title(c, "Small engine: what it needs to run");
      rect(c, 120, 70, 90, 70); rect(c, 135, 50, 60, 20);                          // engine + shroud
      rect(c, 70, 150, 200, 22);                                                    // deck
      circ(c, 85, 182, 10); circ(c, 255, 182, 10);
      line(c, [[70, 150], [30, 70]]); line(c, [[30, 70], [22, 66]]);                // handle
      rect(c, 212, 92, 14, 8);                                                      // plug
      rect(c, 92, 84, 26, 30);                                                      // air filter
      rect(c, 140, 38, 40, 12);                                                     // tank
      label(c, "SPARK", 300, 70, 226, 96, HOT);
      label(c, "AIR", 50, 105, 92, 99, HOT);
      label(c, "FUEL", 300, 40, 180, 44, HOT);
      label(c, "Piston inside: compression", 230, 130, 165, 115);
    },
    plugGood(c) { title(c, "Spark plug: normal"); plug(c, 180, 110, false); label(c, "Light tan tip: burning cleanly", 230, 180, 186, 140, OK); },
    plugFouled(c) { title(c, "Spark plug: fouled"); plug(c, 180, 110, true); label(c, "Black, wet soot: no spark can jump", 225, 180, 190, 138, BAD); },
    gap(c, o) {
      title(c, "Setting the gap");
      const mm = o && o.mm != null ? o.mm : 0.5, px = 4 + mm * 22;
      const bottom = plug(c, 150, 90, false, px);
      // feeler gauge blade
      const g = (o && o.target) || 0.76, t = g * 22, lo = g - 0.05, hi = g + 0.05;
      // blind: the hands-on game, before the gauge goes in. Then the drawing shows no size and no verdict (the gauge tells you).
      const blind = o && o.blind;
      c.save(); c.fillStyle = blind ? "rgba(255,255,255,.12)" : mm < lo ? "rgba(255,143,122,.35)" : mm > hi ? "rgba(255,210,122,.25)" : "rgba(159,240,184,.35)";
      c.fillRect(130, bottom + px / 2 - t / 2, 120, t); c.restore();
      rect(c, 130, bottom + px / 2 - t / 2, 120, t, SOFT);
      c.fillStyle = INK;
      fitText(c, g.toFixed(2) + " mm feeler gauge", 256, bottom + px / 2, "left", 90);
      if (blind) return;
      c.font = "800 22px Archivo, Arial"; c.fillStyle = HOT; c.textAlign = "left"; c.fillText(mm.toFixed(2) + " mm", 30, 190);
      c.font = "600 12px Archivo, Arial"; c.fillStyle = INK;
      fitText(c, mm < lo ? "Too tight: the gauge won't fit" : mm > hi ? "Too wide: the gauge is loose" : "Just right: slides with a light drag", 140, 190, "left", 200);
    },
    brake(c) {
      title(c, "Disc brake: hydraulics");
      rect(c, 30, 120, 60, 24); line(c, [[60, 120], [60, 80], [40, 60]], INK, 3);    // pedal + master cylinder
      label(c, "Pedal", 84, 52, 42, 62);
      label(c, "Small piston", 64, 182, 60, 144);
      line(c, [[90, 132], [230, 132]], HOT, 3);                                    // brake line
      label(c, "Brake fluid", 164, 162, 160, 132, HOT);
      circ(c, 280, 120, 60); circ(c, 280, 120, 16);                                // rotor
      rect(c, 228, 95, 26, 50);                                                    // caliper
      rect(c, 254, 100, 6, 40, HOT);                                               // pad
      label(c, "Big piston + pad", 230, 60, 241, 98);
      label(c, "Rotor", 300, 200, 315, 160);
    },
    padsWorn(c) {
      title(c, "Brake pads: new vs worn");
      rect(c, 60, 70, 100, 18); rect(c, 60, 88, 100, 50, HOT); c.fillStyle = INK; c.textAlign = "center"; c.fillText("NEW: 10 mm", 110, 160);
      rect(c, 200, 70, 100, 18); rect(c, 200, 88, 100, 5, BAD); c.fillText("WORN: 1-2 mm", 250, 160);
      label(c, "Metal backing plate", 250, 40, 250, 79);
      line(c, [[200, 96], [300, 96]], BAD, 1); c.fillStyle = BAD; c.fillText("Metal on metal = grinding", 250, 185);
    },
    battery(c) {
      title(c, "Starting circuit");
      rect(c, 40, 80, 90, 60); c.textAlign = "center"; c.fillText("12 V", 85, 110);
      rect(c, 55, 70, 14, 10); rect(c, 101, 70, 14, 10);
      c.fillText("+", 62, 60); c.fillText("-", 108, 60);
      line(c, [[62, 70], [62, 40], [250, 40], [250, 80]], HOT, 3);
      rect(c, 230, 80, 60, 40); c.fillText("STARTER", 260, 100);
      line(c, [[108, 70], [108, 50], [180, 50], [180, 170], [260, 170], [260, 120]], INK, 2);
      label(c, "Ground", 300, 185, 220, 170);
      line(c, [[160, 40], [175, 30]], INK, 2); circ(c, 160, 40, 3, null, INK); circ(c, 182, 40, 3, null, INK);
      label(c, "Key switch + relay", 190, 70, 170, 38);
      c.fillStyle = SOFT; c.fillText("Current flows in a loop: + to starter to ground and back to -", 180, 205);
    },
    terminalClean(c) { title(c, "Battery terminal: clean"); rect(c, 130, 80, 100, 60); rect(c, 160, 60, 40, 20); label(c, "Shiny metal: current flows", 250, 50, 190, 65, OK); },
    terminalCrust(c) {
      title(c, "Battery terminal: corroded"); rect(c, 130, 80, 100, 60); rect(c, 160, 60, 40, 20);
      c.save(); c.fillStyle = "rgba(170,255,210,.55)"; for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(158 + (k * 13) % 46, 58 + (k * 7) % 22, 5 + (k % 3), 0, 7); c.fill(); } c.restore();
      label(c, "Crust adds resistance", 250, 45, 196, 62, BAD);
    },
    meter(c, o) {
      title(c, "Multimeter");
      o = o || {};
      rect(c, 30, 40, 110, 160); rect(c, 42, 52, 86, 34);
      c.save(); c.font = "800 22px Archivo, Arial"; c.textAlign = "right"; c.fillStyle = o.reading ? HOT : SOFT; c.fillText(o.reading || "-- --", 124, 70); c.restore();
      circ(c, 85, 140, 30);
      const DIALS = ["OFF", "V DC", "V AC", "A", "OHM"], ang = { OFF: -2.4, "V DC": -1.2, "V AC": 0, A: 1.2, OHM: 2.4 };
      const a = ang[o.dial || "OFF"] - Math.PI / 2;
      line(c, [[85, 140], [85 + Math.cos(a) * 26, 140 + Math.sin(a) * 26]], HOT, 3);
      c.font = "600 9px Archivo, Arial"; c.textAlign = "center";
      DIALS.forEach((d) => { const b = ang[d] - Math.PI / 2; c.fillStyle = d === o.dial ? HOT : SOFT; c.fillText(d, 85 + Math.cos(b) * 44, 140 + Math.sin(b) * 40); });
      c.font = "600 12px Archivo, Arial";
      // battery with + and -
      rect(c, 220, 110, 100, 60); rect(c, 235, 100, 14, 10); rect(c, 291, 100, 14, 10);
      c.fillStyle = INK; c.fillText("-", 242, 90); c.fillText("+", 298, 90);
      const spot = { neg: [242, 100], pos: [298, 100], none: null };
      const lead = (from, where, col) => { const p = spot[where || "none"]; if (!p) { line(c, [from, [from[0] + 30, 205]], col, 2); return; } line(c, [from, [p[0], p[1] - 4]], col, 2); circ(c, p[0], p[1] - 4, 4, null, col); };
      lead([70, 200], o.black, "#c5d0db"); lead([100, 200], o.red, BAD);
    },
    bus(c) {
      title(c, "Diesel: no spark plug");
      rect(c, 120, 40, 70, 110); rect(c, 125, 110, 60, 30, INK);
      c.save(); c.fillStyle = "rgba(255,210,122,.35)"; c.fillRect(126, 50, 58, 58); c.restore();
      rect(c, 149, 33, 12, 10); line(c, [[155, 43], [155, 50]], INK, 3);
      for (const dx of [-14, -6, 6, 14]) line(c, [[155, 52], [155 + dx, 70]], HOT, 1.5);
      line(c, [[155, 140], [155, 190]], INK, 4);
      label(c, "Air squeezed very hard gets HOT", 210, 95, 175, 95, HOT);
      label(c, "Injector: sprays in fuel, and it lights by itself", 210, 46, 162, 38, HOT);
      label(c, "Piston", 60, 125, 125, 125);
    },
    bikeGears(c) {
      title(c, "Gears on a bike");
      circ(c, 110, 120, 44); circ(c, 260, 120, 18);
      line(c, [[110, 76], [260, 102]], INK, 2); line(c, [[110, 164], [260, 138]], INK, 2);
      label(c, "Big front gear", 60, 50, 90, 82);
      label(c, "Small back gear", 300, 60, 268, 104);
      c.fillStyle = HOT; c.textAlign = "center";
      c.fillText("Big front + small back = fast, but harder to pedal", 180, 195);
    }
  };

  function draw(cv, key, opts) { const c = base(cv); if (D[key]) D[key](c, opts || {}); return c; }
  // canvas pixel -> drawing coordinates (the drawings are made for 360 x 220)
  function toDrawing(cv, px, py) { const s = Math.min(cv.width / 360, cv.height / 220); return [(px - (cv.width - 360 * s) / 2) / s, (py - (cv.height - 220 * s) / 2) / s]; }
  // other files add drawings with add(key, fn) and draw with the same kit
  const add = (key, fn) => { D[key] = fn; };
  const kit = { base, line, rect, circ, label, tag, title, fitText, plug, BG, INK, SOFT, HOT, BAD, OK };
  return { draw, has: (k) => !!D[k], add, kit, toDrawing };
})();
