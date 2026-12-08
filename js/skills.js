window.FRG = window.FRG || {};

/**
 * FRG.Skills: the skill wall in the garage. Mastery made visible.
 *
 * Systems and tiers are in FRG.Grades (SYSTEMS, TIERS, skills()), worked out from state.events, so the teacher
 * dashboard shows the same tiers. A tier is earned by clean work orders (no hints) at a good score:
 * Bronze 2 jobs at 70%+, Silver 4 at 80%+, Gold 6 at 90%+. Each system has a tool: its outline is painted on the
 * pegboard by the back window, and the tool hangs there from Bronze; three pips under it show the tier.
 *
 *   tier(id)          0..3: the best of the tier from the events and the one saved in state.skills (so tiers
 *                     earned long ago stay when old events are trimmed)
 *   check()           saves newly earned tiers and returns them [{ sys, tier }] (FRG.Jobs.finish shows them)
 *   tip(tpl)          { amount, sys } the customer's tip for a job of a system you have a tier in ($5, $10, $15)
 *   early(tpl)        1 when Silver or better lets that job come up one level early (jobs up to Level 2 only)
 *   wallSprite()      the pegboard sprite for the garage map (cached per set of tiers)
 *   drawTool(c, id, earned)   a tool, about 20 x 26 px, centred on (0, 0) (also used in the panel)
 *   open()            the panel: each system, its tier, what the next tier needs, the reward, the jobs that train it
 *   setTest(id, n)    the tester: show a tier without earning it (not saved)
 * Saved in state.skills: { [system]: tier }.
 */
FRG.Skills = (function () {
  const Gr = FRG.Grades, G = () => FRG.Game, st = () => FRG.Game.state;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const TIP = [0, 5, 10, 15];
  const TIER_COL = ["", "#b0743a", "#c3cad1", "#e0b23b"];
  const SHADOW = "rgba(70,50,25,.32)";
  let test = {}, cache = { n: -1, out: null };

  function computed() {
    const ev = st().events || [];
    const key = ev.length + "|" + (ev.length ? ev[ev.length - 1].join(",") : "");
    if (cache.key !== key) cache = { key, out: Gr.skills(ev) };
    return cache.out;
  }
  const saved = () => { const s = st(); if (!s.skills || typeof s.skills !== "object") s.skills = {}; return s.skills; };
  function earned(id) { const c = computed()[id]; return Math.max(saved()[id] || 0, c ? c.tier : 0); }
  const tier = (id) => (test[id] != null ? test[id] : earned(id));
  const info = (id) => computed()[id];
  const sysOf = (tpl) => Gr.SYSTEMS.find((y) => y.id === Gr.SYS_OF[tpl]);
  function check() {
    const sv = saved(), out = [];
    for (const y of Gr.SYSTEMS) {
      const t = earned(y.id);
      if (t > (sv[y.id] || 0)) { for (let k = (sv[y.id] || 0) + 1; k <= t; k++) out.push({ sys: y, tier: k }); sv[y.id] = t; }
    }
    return out;
  }
  function tip(tpl) { const y = sysOf(tpl); return y ? { amount: TIP[tier(y.id)] || 0, sys: y } : { amount: 0 }; }
  function early(tpl) {
    const y = sysOf(tpl), t = FRG.JobData.get(tpl);
    return y && t && (t.level || 0) >= 1 && (t.level || 0) <= 2 && tier(y.id) >= 2 ? 1 : 0;
  }
  const any = () => Gr.SYSTEMS.some((y) => tier(y.id) > 0);
  const tierName = (n) => (n ? Gr.TIERS[n - 1].name : "No tool yet");

  // tiers earned away from a work order (recycling, power): a short message when you're free
  let wait = 3000;
  function update(dt) {
    if ((wait -= dt) > 0) return;
    wait = 3000;
    if (!$("modal").classList.contains("hidden")) return;
    const up = check();
    if (up.length) {
      const u = up[up.length - 1];
      G().toast(`New on the skill wall: ${u.sys.tool}, ${Gr.TIERS[u.tier - 1].name}.`, "good");
      if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh();
    }
  }

  /* ------------------------------------------------------------------ the tools, drawn upright in a 20 x 26 box */
  function drawTool(c, id, earned) {
    const k = (col) => (earned ? col : SHADOW);
    const rect = (x, y, w, h, col) => { c.fillStyle = k(col); c.fillRect(x, y, w, h); };
    const circ = (x, y, r, col) => { c.fillStyle = k(col); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    const ell = (x, y, rx, ry, col) => { c.fillStyle = k(col); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    const line = (pts, col, w) => { c.strokeStyle = k(col); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    // the hook it hangs from
    rect(-0.8, -13, 1.6, 2.5, "#6b7480");
    switch (id) {
      case "small":       // feeler gauge: a fan of thin steel blades
        for (let i = 0; i < 5; i++) {
          c.save(); c.translate(0, 8); c.rotate((-34 + i * 17) * Math.PI / 180);
          rect(-1.2, -18, 2.4, 18, ["#c9d0d6", "#b5bdc4", "#d6dce1", "#aeb6bd", "#c9d0d6"][i]); c.restore();
        }
        circ(0, 8, 3, "#3d4852"); circ(0, 8, 1.2, "#9aa1a8");
        break;
      case "electrical":  // multimeter: yellow case, screen, dial, two leads
        line([[-3, 9], [-6, 12], [-4, 13]], "#b3261e", 1.4); line([[3, 9], [6, 12], [4, 13]], "#1f2328", 1.4);
        rect(-7, -10, 14, 20, "#e0b23b"); rect(-5.5, -8.5, 11, 5.5, "#a8c8a0");
        circ(0, 3, 3.8, "#2a2a2e"); line([[0, 3], [1.8, 0.8]], "#e8e8e8", 1);
        break;
      case "brakes":      // torque wrench: square head, long bar, red grip
        rect(-1.6, -9, 3.2, 19, "#9aa1a8"); circ(0, -9, 3.6, "#6b7480"); rect(-1, -10, 2, 2, "#2a2a2e");
        rect(-2.2, 5, 4.4, 8, "#c8553d"); for (let y = -4; y < 4; y += 2) rect(-1.6, y, 1.6, 0.6, "#3d4852");
        break;
      case "hydraulics":  // pressure gauge on a hose
        line([[0, 4], [2, 9], [-2, 12], [1, 13]], "#2a2a2e", 2.2);
        circ(0, -3, 7.5, "#3d4852"); circ(0, -3, 6, "#f4efe4");
        line([[0, -3], [3.5, -6]], "#b3261e", 1.2); circ(0, -3, 1, "#2a2a2e");
        break;
      case "drivetrain":  // gear puller: yoke, centre screw, two hooked arms
        rect(-1, -11, 2, 22, "#9aa1a8"); rect(-9, -7, 18, 3.5, "#c8553d");
        line([[-8, -4], [-7, 9], [-4, 10]], "#6b7480", 2); line([[8, -4], [7, 9], [4, 10]], "#6b7480", 2);
        rect(-3, -12, 6, 2, "#3d4852");
        break;
      case "cooling":     // coolant tester: rubber bulb on a clear tube with a float
        ell(0, -7, 4.5, 5, "#2a2a2e"); rect(-2.6, -3, 5.2, 14, earned ? "rgba(159,214,230,.85)" : SHADOW);
        rect(-1, 1, 2, 6, "#e0b23b"); rect(-0.7, 11, 1.4, 3, "#3d4852");
        break;
      case "engines":     // mechanic's stethoscope: ear tubes, a long hose, a steel probe
        line([[-5, -11], [-4, -5], [0, -2]], "#3d4852", 1.6); line([[5, -11], [4, -5], [0, -2]], "#3d4852", 1.6);
        circ(-5, -11, 1.4, "#1f2328"); circ(5, -11, 1.4, "#1f2328");
        line([[0, -2], [-4, 3], [1, 7]], "#1f2328", 1.8); rect(0.3, 6, 1.4, 7, "#c9d0d6"); circ(1, 13, 1.8, "#9aa1a8");
        break;
      case "safety":      // safety glasses
        line([[-9, -1], [-10, 5]], "#2a2a2e", 1.4); line([[9, -1], [10, 5]], "#2a2a2e", 1.4);
        ell(-4.6, 0, 4.4, 3.6, "#2a2a2e"); ell(4.6, 0, 4.4, 3.6, "#2a2a2e");
        ell(-4.6, 0, 3.4, 2.6, earned ? "#a9d9e6" : SHADOW); ell(4.6, 0, 3.4, 2.6, earned ? "#a9d9e6" : SHADOW);
        rect(-1.4, -1.2, 2.8, 1.4, "#2a2a2e");
        break;
    }
  }
  // three pips: filled up to the tier
  function pips(c, t, y) {
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(-6 + i * 6, y, 2.2, 0, 7);
      if (i < t) { c.fillStyle = TIER_COL[i + 1]; c.fill(); }
      else { c.strokeStyle = "rgba(70,50,25,.45)"; c.lineWidth = 0.8; c.stroke(); }
    }
  }

  /* ------------------------------------------------------------------ the pegboard sprite */
  const W = 2.7, D = 0.08, Z0 = 14, Z1 = 94;
  function wallKey() { return "skillWall_" + Gr.SYSTEMS.map((y) => tier(y.id)).join(""); }
  function wallSprite() {
    const key = wallKey(), I = FRG.Iso, A = FRG.Art;
    if (!A.MAKERS[key]) {
      const tiers = Gr.SYSTEMS.map((y) => tier(y.id));
      A.MAKERS[key] = () => I.sprite(W, D, Z1 + 4, (c, P) => {
        I.box(c, P, 0, 0, Z0, W, D, Z1 - Z0, "#c8b48a");
        I.box(c, P, 0, 0, Z1 - 2, W, D + 0.02, 3, "#8a6a40");
        // the holes in the board
        c.fillStyle = "rgba(80,60,30,.25)";
        for (let x = 0.08; x < W; x += 0.125) for (let z = Z0 + 4; z < Z1 - 12; z += 4) { const [px, py] = P(x, D, z); c.fillRect(px, py, 1, 1); }
        I.wallText(c, P, W / 2, D, Z1 - 7, "SKILL WALL", "800 7px Archivo, Arial", "#5a4220", W);
        Gr.SYSTEMS.forEach((y, i) => {
          const col = i % 4, row = Math.floor(i / 4);
          const [sx, sy] = P(0.34 + col * 0.675, D, row ? 33 : 68);
          c.save(); c.setTransform(1, 0.5, 0, 1, sx, sy); c.scale(0.92, 0.92);
          drawTool(c, y.id, tiers[i] > 0); pips(c, tiers[i], 17);
          c.restore();
        });
      }, { noShadow: true });
    }
    return key;
  }

  /* ------------------------------------------------------------------ the panel */
  function open() {
    const lvl = st().level || 0;
    const rows = Gr.SYSTEMS.map((y) => {
      const t = tier(y.id), inf = info(y.id);
      // the next tier after the one shown (a saved tier can be ahead of what the kept events give)
      const next = t >= 3 ? "Top tier. You have mastered it." : Gr.skillNext({ next: { left: Math.max(1, Gr.TIERS[t].n - inf.count[t]), min: Gr.TIERS[t].min } }, y);
      const reward = !t ? "" : `Reward: $${TIP[t]} tip on these ${y.jobs ? "jobs" : "tasks"}.${t >= 2 && y.jobs ? " Some of them come up one level early." : ""}`;
      const jobs = y.jobs ? y.jobs.map((id) => { const T = FRG.JobData.get(id); if (!T) return ""; const later = (T.level || 0) - early(id) > lvl;
        return `<span class="sk-job${later ? " later" : ""}">${esc(T.title)}${later ? " (later)" : ""}</span>`; }).join("")
        : `<span class="sk-job">Recycling at the salvage yard</span><span class="sk-job">Saving power in the shop</span><span class="sk-job">Draining oil the right way</span>`;
      return `<div class="sk-row"><canvas class="sk-tool" data-tool="${y.id}" data-t="${t}" width="64" height="76"></canvas>
        <div><div><b>${esc(y.name)}</b> <span class="sk-tier t${t}">${esc(tierName(t))}</span> <span class="item-meta">${esc(y.tool)}</span></div>
        <div class="sk-next">Next: ${esc(next)}</div>
        ${reward ? `<div class="item-meta">${esc(reward)}</div>` : ""}
        <div class="sk-jobs">${jobs}</div></div></div>`;
    }).join("");
    G().openModal("Skill wall", `
      <p>Each tool shows a skill you have shown, not just tried. Bronze: ${Gr.TIERS[0].n} jobs at ${Gr.TIERS[0].min}%. Silver: ${Gr.TIERS[1].n} at ${Gr.TIERS[1].min}%. Gold: ${Gr.TIERS[2].n} at ${Gr.TIERS[2].min}%. Jobs where you used a hint don't count.</p>
      <div class="sk-list">${rows}</div>
      <div class="dialog-actions"><button class="btn btn-primary" id="sk-ok">Close</button></div>`, { wide: true });
    document.querySelectorAll("canvas.sk-tool").forEach((cv) => {
      const c = cv.getContext("2d"), t = Number(cv.dataset.t);
      c.setTransform(2.4, 0, 0, 2.4, 32, 34); drawTool(c, cv.dataset.tool, t > 0); pips(c, t, 16);
    });
    $("sk-ok").onclick = G().closeModal;
  }

  function setTest(id, n) { if (n == null) delete test[id]; else test[id] = n; if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh(); }
  const clearTest = () => { test = {}; if (FRG.World.map() && FRG.World.map().id === "garage") FRG.World.refresh(); };

  return { TIP, tier, info, check, tip, early, any, tierName, update, drawTool, wallSprite, wallKey, open, setTest, clearTest, testing: () => Object.keys(test).length > 0 };
})();
