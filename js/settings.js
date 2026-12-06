window.FRG = window.FRG || {};

/**
 * FRG.Settings: per-device options, kept in localStorage (so a slow Chromebook keeps its own choice no matter
 * who signs in on it).
 *   Graphics:  "full" (rain, lit windows and street lamps at night), "lite" (lighter rain, simple night tint),
 *              "off" (no rain, simple night tint).
 *   Keys:      rebindable movement and action keys. Esc, Tab, Enter, Space and the arrow keys stay fixed.
 * open(onBack) shows the settings window (from the pause menu).
 */
FRG.Settings = (function () {
  const KEY = "frg_settings";
  const ACTIONS = [
    { id: "up", label: "Walk up", def: "w" },
    { id: "left", label: "Walk left", def: "a" },
    { id: "down", label: "Walk down", def: "s" },
    { id: "right", label: "Walk right", def: "d" },
    { id: "sprint", label: "Hurry (hold)", def: "shift" },
    { id: "interact", label: "Use / talk / enter", def: "e" },
    { id: "ride", label: "Get on / off the bike", def: "b" },
    { id: "moto", label: "Get on / off the dirt bike", def: "v" },
    { id: "gearDown", label: "Bike: lower gear", def: "q" },
    { id: "gearUp", label: "Bike: higher gear", def: "r" },
    { id: "logbook", label: "Logbook", def: "l" },
    { id: "phone", label: "Phone", def: "p" },
    { id: "mute", label: "Mute sound", def: "m" }
  ];
  const RESERVED = new Set(["escape", "tab", "enter", " ", "+", "=", "-", "_", "arrowup", "arrowdown", "arrowleft", "arrowright", "control", "alt", "meta", "capslock", "os"]);
  const GFX = [
    { id: "full", label: "Full", desc: "Everything on: rain, night lighting with glowing windows and street lamps." },
    { id: "lite", label: "Lite", desc: "Lighter on Chromebooks: lighter rain and simpler night lighting." },
    { id: "off", label: "No Effects", desc: "Fastest: no rain and the simplest night lighting. Just the game." }
  ];

  const cros = /CrOS/.test((typeof navigator !== "undefined" && navigator.userAgent) || "");
  let data = { gfx: cros ? "lite" : "full", keys: {} };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v === "object") {
      if (GFX.some((g) => g.id === v.gfx)) data.gfx = v.gfx;
      if (v.keys && typeof v.keys === "object") data.keys = v.keys;
    }
  } catch (e) { /* private mode or bad data: defaults */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };

  const listeners = [];
  const changed = () => listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } });

  const key = (id) => { const k = data.keys[id]; if (k) return k; const a = ACTIONS.find((x) => x.id === id); return a ? a.def : ""; };
  const actionFor = (k) => { k = String(k || "").toLowerCase(); const a = ACTIONS.find((x) => key(x.id) === k); return a ? a.id : null; };
  const is = (id, e) => !!e && typeof e.key === "string" && e.key.toLowerCase() === key(id);
  const NAMES = { " ": "Space", shift: "Shift", arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→", backspace: "Backspace", delete: "Del", home: "Home", end: "End", pageup: "PgUp", pagedown: "PgDn", insert: "Ins" };
  const label = (k) => NAMES[k] || (k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1));

  function setKey(id, k) {
    k = String(k || "").toLowerCase();
    if (!k || RESERVED.has(k)) return false;
    const other = actionFor(k);
    if (other && other !== id) data.keys[other] = key(id);       // swap, so no two actions share a key
    data.keys[id] = k;
    save(); changed();
    return true;
  }
  function resetKeys() { data.keys = {}; save(); changed(); }
  function setGfx(m) { if (!GFX.some((g) => g.id === m) || m === data.gfx) return; data.gfx = m; save(); changed(); }

  /* ------------------------------------------------------------------ the settings window */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let capture = null;   // { id, btn } while waiting for a key press
  function stopCapture() {
    if (!capture) return;
    window.removeEventListener("keydown", onCaptureKey, true);
    capture = null;
  }
  function onCaptureKey(e) {
    if (!capture) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const k = e.key.toLowerCase(), id = capture.id;
    stopCapture();
    const say = (t) => { const n = document.getElementById("set-note"); if (n) n.textContent = t; };
    if (k === "escape") { render(); return; }
    if (RESERVED.has(k)) { render(); say(`${label(k)} is kept for menus or walking. Pick another key.`); return; }
    const other = actionFor(k);
    setKey(id, k);
    render();
    if (other && other !== id) say(`Swapped: "${ACTIONS.find((a) => a.id === other).label}" is now ${label(key(other))}.`);
  }

  let backFn = null;
  function html() {
    const g = GFX.map((o) => `<button type="button" class="gfx-opt ${data.gfx === o.id ? "btn-primary active" : "btn"}" data-gfx="${o.id}" aria-pressed="${data.gfx === o.id}"><strong>${o.label}</strong><span>${esc(o.desc)}</span></button>`).join("");
    const rows = ACTIONS.map((a) => `<div class="bind-row"><span>${esc(a.label)}</span><button type="button" class="btn btn-sm bind-btn" data-bind="${a.id}">${esc(label(key(a.id)))}</button></div>`).join("");
    return `<h3 class="set-h">Graphics</h3>
      <div class="gfx-opts">${g}</div>
      <p class="item-meta">Saved on this computer. If the game feels slow or choppy, try Lite, then No Effects.</p>
      ${FRG.World && FRG.World.zoomStep ? `<div class="bind-row"><span>Camera zoom (or the mouse wheel, or + and -)</span><span><button type="button" class="btn btn-sm" id="set-zout">Out</button> <b id="set-zoom">${Math.round(FRG.World.zoomStep(0) * 100)}%</b> <button type="button" class="btn btn-sm" id="set-zin">In</button></span></div>` : ""}
      <h3 class="set-h">Keys</h3>
      <p class="item-meta">Click a key, then press the new key for it (Esc cancels). Esc, Tab, Enter, Space and the arrow keys can't be changed.</p>
      <p class="item-meta set-note" id="set-note" aria-live="polite"></p>
      <div class="bind-grid">${rows}</div>
      <div class="dialog-actions" style="flex-wrap:wrap;gap:6px">
        <button type="button" class="btn-primary" id="set-back">${backFn ? "Back" : "Done"}</button>
        <button type="button" class="btn btn-sm" id="set-reset">Reset keys</button>
      </div>`;
  }
  function render() {
    const body = document.getElementById("modal-body");
    if (!body || !document.getElementById("set-back")) return;
    body.innerHTML = html();
    wire();
  }
  function wire() {
    const body = document.getElementById("modal-body");
    body.querySelectorAll("[data-gfx]").forEach((b) => { b.onclick = () => { setGfx(b.dataset.gfx); render(); }; });
    for (const [id, d] of [["set-zout", -1], ["set-zin", 1]]) { const b = document.getElementById(id); if (b) b.onclick = () => { document.getElementById("set-zoom").textContent = Math.round(FRG.World.zoomStep(d) * 100) + "%"; }; }
    body.querySelectorAll("[data-bind]").forEach((b) => {
      b.onclick = () => {
        stopCapture();
        body.querySelectorAll("[data-bind]").forEach((x) => x.classList.remove("listening"));
        capture = { id: b.dataset.bind };
        b.classList.add("listening"); b.textContent = "Press a key…";
        window.addEventListener("keydown", onCaptureKey, true);
      };
    });
    document.getElementById("set-reset").onclick = () => { stopCapture(); resetKeys(); render(); };
    document.getElementById("set-back").onclick = () => { stopCapture(); if (backFn) backFn(); else if (FRG.Game) FRG.Game.closeModal(); };
  }
  function open(onBack) {
    stopCapture();
    backFn = onBack || null;
    if (!FRG.Game || !FRG.Game.openModal) return;
    FRG.Game.openModal("Settings", html());
    wire();
  }
  // a capture left running when the window closes some other way
  document.addEventListener("click", (e) => { if (capture && !(e.target.closest && e.target.closest("[data-bind]"))) { stopCapture(); render(); } }, true);

  return {
    ACTIONS, GFX,
    gfx: () => data.gfx,
    full: () => data.gfx === "full",
    lite: () => data.gfx === "lite",
    off: () => data.gfx === "off",
    setGfx, key, setKey, resetKeys, is, actionFor, label,
    keyLabel: (id) => label(key(id)),
    onChange: (f) => listeners.push(f),
    open,
    isCapturing: () => !!capture
  };
})();
