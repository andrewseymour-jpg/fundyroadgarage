window.FRG = window.FRG || {};

/**
 * FRG.Demo: a version for people trying the game before buying it. Open index.html?demo (or demo.html).
 * No class code, no PIN, nothing sent to the save server and nothing saved: every visit starts fresh.
 * Skips Mr. Ainsley's skills check, hides the teacher links and adds a "Demo tour" window that opens repair jobs
 * and puts you in each vehicle (the vehicle set-up follows jumpIn() in tester.js).
 * Without ?demo this file does nothing.
 */
FRG.Demo = (function () {
  const on = /[?&]demo\b/.test(location.search);
  if (!on) return { on: false };

  // ---- no server, no saves ----
  const C = FRG.CloudSync;
  if (C) {
    C.isConfigured = () => false;
    C.saveToCloud = async () => ({ ok: true, mode: "demo" });
    C.saveLocal = () => ({ ok: true, mode: "demo" });
    C.loadFromCloud = async () => ({ state: null });
    C.classInfo = async () => ({ now: null, off: [], settings: null });
    C.teacherCheck = async () => ({ ok: false, error: "Teacher tools are not part of the demo." });
    C.raceBoard = async () => [
      { name: "Riley M.", cls: "EPT11", best: 61.8, car: "" },
      { name: "Sam D.", cls: "EPT11", best: 64.2, car: "" },
      { name: "Jordan K.", cls: "EPT12", best: 67.5, car: "" }
    ];
  }
  if (FRG.LoginMemory) Object.assign(FRG.LoginMemory, { remember() {}, forgetPin() {}, list: () => [], find: () => null });
  if (FRG.Assess) FRG.Assess.due = () => "";

  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);

  // ---- the sign-in screen: one button ----
  function setupStart() {
    document.title = "Fundy Road Garage (Demo)";
    $("input-class-code").value = "DEMO";
    $("input-pin").value = "0000";
    $("input-name").value = "Demo Mechanic";
    ["input-class-code", "input-pin", "input-remember"].forEach((id) => { const l = $(id).closest("label"); if (l) l.style.display = "none"; });
    const nameLabel = $("input-name").closest("label");
    if (nameLabel && nameLabel.firstChild) nameLabel.firstChild.textContent = "Your name";
    $("recent-logins").classList.add("hidden");
    const teacher = document.querySelector(".login-teacher"); if (teacher) teacher.style.display = "none";
    const kick = document.querySelector(".login-kicker"); if (kick) kick.textContent += " (Demo)";
    const btn = $("btn-start");
    btn.textContent = "Play the demo";
    const note = document.createElement("p");
    note.className = "login-status";
    note.innerHTML = "<b>Demo version.</b> No sign-in needed. Progress is not saved: reload the page to start over.";
    btn.parentNode.insertBefore(note, btn);
    // sign-in clears the PIN: put it back so the button always works
    btn.addEventListener("click", () => setTimeout(() => { $("input-pin").value = "0000"; }, 0), true);
    const login = $("creator-modal");
    new MutationObserver(() => { if (login.classList.contains("hidden")) addTourButton(); }).observe(login, { attributes: true, attributeFilter: ["class"] });
  }

  // ---- getting into things ----
  const busy = () => (FRG.Race && FRG.Race.active() ? (G().toast("Stop the race first (Esc)."), true) : false);
  function getOff() {
    const s = st(); if (!s.riding) return;
    if (s.ride === "ev") G().exitCar(true);
    else if (s.ride === "boat") {
      const bw = FRG.Backwoods, bt = bw.B().boat; s.riding = false; bw.strand();
      const L = bw.LANDINGS[(bt && bt.at) || "wharf"]; if (bt) bt.at = bt.at || "wharf"; G().goMap(L.map, L.land);
    } else { s.riding = false; delete s.bikes[s.ride]; }
  }
  function ready() { if (busy()) return false; getOff(); G().closeModal(); return true; }
  function done() { G().objectiveChanged(); FRG.World.refresh(); }

  // a repair: put the job in bay 1 with its part on the shelf, go to the garage and open it
  function job(tid, vid) {
    if (!ready()) return;
    const J = FRG.Jobs.state(), order = FRG.Jobs.makeOrder(tid, vid);
    J.board = J.board.filter((o) => o.id !== order.id);
    J.active = order;
    const cur = FRG.Jobs.current();
    if (cur && cur.v.part) { const inv = st().inv || (st().inv = {}); inv[cur.v.part] = Math.max(1, inv[cur.v.part] || 0); }
    if (st().map !== "garage") G().goMap("garage"); else FRG.World.refresh();
    G().objectiveChanged();
    setTimeout(() => FRG.Jobs.work(), 150);
  }

  function ride(k) {
    if (!ready()) return;
    const s = st(), f = s.flags || (s.flags = {}), bk = s.bikes || (s.bikes = {}), S = FRG.Story.story();
    if (k === "bike") { f.bikeFrame = f.bikeBuilt = true; delete bk.bike; G().takeBikeOut("bike"); }
    else if (k === "dirt") { ["dirtFound", "dirtEngine", "dirtChassis", "dirtReady"].forEach((x) => (f[x] = true)); delete bk.dirt; s.fuel = G().TANK; G().takeBikeOut("dirt"); }
    else if (k === "ev") {
      const P = FRG.EV.PARK.fundy;
      if (!S.ev) S.ev = { heater: s.season === "Winter", l2: false };
      Object.assign(S.ev, { stage: "owned", owned: true, kwh: FRG.EV.CAP, weak12: false, map: "fundy", x: P[0], y: P[1], h: P[2] });
      G().goMap("fundy", [P[0], P[1] + 1.2]); G().enterCar(P[0], P[1], P[2]);
    } else if (k === "boat") {
      const bw = FRG.Backwoods, L = bw.LANDINGS.wharf, b = S.back && typeof S.back === "object" ? S.back : (S.back = {});
      b.boat = Object.assign(b.boat || {}, { fixed: true, been: Object.assign({ wharf: true, light: true }, b.boat && b.boat.been) });
      b.boat.at = "wharf"; G().goMap(L.map, L.land); bw.board("wharf");
    } else if (k === "regatta") FRG.Regatta.test();
    else if (k === "race") {
      if (FRG.Race) FRG.Race.objective(s.map);
      const R = s.race || (s.race = {});
      Object.assign(R, { sponsor: 1, car: 1, sponsors: R.sponsors && R.sponsors.length ? R.sponsors : ["Bayside Parts"] }); R.fund = Math.max(1000, R.fund || 0);
      const h = (s.timeMin % 1440) / 60; if (h < 9 || h > 19) s.timeMin = Math.floor(s.timeMin / 1440) * 1440 + 11 * 60;
      G().goMap("speedway", [9, 58.6]); setTimeout(() => FRG.Race.pit(), 120);
    }
    done();
  }

  const TOUR = [
    ["Fix something", "Find the fault with a test, then repair it step by step.", [
      ["Lawn mower won't start", "Small engines", () => job("mowerNoStart", "A")],
      ["Grinding brakes", "Brakes", () => job("brakePads", "A")],
      ["Car won't start, just clicks", "Electrical", () => job("deadBattery", "B")],
      ["Chainsaw won't run right", "Two-stroke engines", () => job("chainsawSmoke", "A")],
      ["Car is overheating", "Cooling system", () => job("overheat", "B")]
    ]],
    ["Drive something", "Arrow keys or WASD to drive. Press E to get out of the car.", [
      ["Bicycle", "Ride around town", () => ride("bike")],
      ["Dirt bike", "Full tank, take it to the back roads", () => ride("dirt")],
      ["Electric car", "Drive the shore road", () => ride("ev")],
      ["Walt's boat", "Leave from the wharf", () => ride("boat")],
      ["Buoy race", "Race two boats round the bay", () => ride("regatta")],
      ["Race car", "The pit at the speedway", () => ride("race")]
    ]],
    ["Around town", "", [
      ["The garage", "Your shop and work orders", () => { if (ready()) { G().goMap("garage"); done(); } }],
      ["Main Street", "Shops and townsfolk", () => { if (ready()) { G().goMap("fundy"); done(); } }],
      ["Phone", "Texts from the town", () => { G().closeModal(); FRG.Phone.open(); }],
      ["Add $500", "For parts and fuel", () => { st().cash = (st().cash || 0) + 500; G().toast("+$500", "good"); }]
    ]]
  ];

  function openTour() {
    if (FRG.Race && FRG.Race.active()) { G().toast("Stop the race first (Esc)."); return; }
    const html = `<p>This is the demo. Walk with <span class="kbd">W A S D</span> or the arrow keys and press <span class="kbd">E</span> to use things, or pick something to try. Nothing is saved.</p>` +
      TOUR.map(([head, what, items], gi) => `<h3 class="demo-h">${head}</h3>${what ? `<p class="demo-sub">${what}</p>` : ""}<div class="demo-grid">${items.map(([name, sub], i) =>
        `<button class="btn demo-pick" data-demo="${gi}.${i}"><b>${name}</b><span>${sub}</span></button>`).join("")}</div>`).join("") +
      `<div class="dialog-actions"><button class="btn btn-primary" id="demo-close">Keep playing</button></div>`;
    G().openModal("Demo tour", html);
    $("demo-close").onclick = () => G().closeModal();
    document.querySelectorAll("[data-demo]").forEach((b) => (b.onclick = () => {
      const [gi, i] = b.dataset.demo.split(".").map(Number);
      try { TOUR[gi][2][i][2](); } catch (e) { console.warn("[Demo]", e); G().toast("That part isn't ready yet."); }
    }));
  }

  let added = false;
  function addTourButton() {
    if (added) return;
    added = true;
    const css = document.createElement("style");
    css.textContent = `
      #demo-box { position: fixed; left: 10px; bottom: 10px; z-index: 40; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
      #demo-tour-btn { font-size: 15px; padding: 7px 14px; }
      #demo-ribbon { background: rgba(20,24,30,.8); color: #e8edf2; font: bold 12px sans-serif; padding: 3px 8px; border-radius: 5px; pointer-events: none; }
      .demo-h { margin: 12px 0 2px; } .demo-sub { margin: 0 0 6px; font-size: 13px; opacity: .8; }
      .demo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 6px; }
      .demo-pick { display: flex; flex-direction: column; align-items: flex-start; text-align: left; padding: 8px 10px; }
      .demo-pick span { font-size: 12px; font-weight: normal; opacity: .8; margin-top: 2px; }`;
    document.head.appendChild(css);
    const box = document.createElement("div"); box.id = "demo-box";
    const b = document.createElement("button");
    b.id = "demo-tour-btn"; b.className = "btn btn-primary"; b.textContent = "Demo tour";
    b.onclick = () => { b.blur(); openTour(); };
    const r = document.createElement("div"); r.id = "demo-ribbon"; r.textContent = "Demo: progress is not saved";
    box.append(b, r);
    document.body.appendChild(box);
  }

  window.addEventListener("DOMContentLoaded", setupStart);
  return { on: true, openTour, job, ride };
})();
