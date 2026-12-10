window.FRG = window.FRG || {};

/**
 * FRG.Race: racing at Mercer Falls Speedway (Phase 8). The physics are in FRG.RaceSim (js/race-sim.js);
 * this file is the game side: the sponsorship, the car, parts and tuning, the dyno, the series, the race itself
 * (HUD, camera, sprites) and the debrief.
 *
 *   How it opens: Level 2 and the class engine rebuilt. Dot (Bayside Parts) offers a $600 race fund. Wade (salvage
 *   yard) sells a tired hatchback for $250 of it. The car lives in the first pit garage at the speedway.
 *   Every part bought with the fund asks one question the first time (graded, weight 0.5, job "race").
 *   Series: Novice Cup -> Club Series -> the Fundy 100. Points 10/7/5/3/2/1; prize money goes into the race fund.
 *   Doing well brings more sponsor money (Dot after a podium, Valley Motors after the Novice Cup).
 *
 *   offerRow(), offer(back)      Dot's offer (a row in the parts counter)
 *   carRow(), buyCar(back)       the car (a row in the salvage yard office)
 *   pit(), office(), dyno(), look(), carLabel()   the speedway's spots
 *   active(), update(dt, input), sprites(map), focus(), rpm(), retire()   the game loop while racing
 *   objective(map)               the goal line
 * Saved in state.race (a default in freshState; race() fills in the rest).
 */
FRG.Race = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const Sim = () => FRG.RaceSim, T = () => FRG.Maps.speedway.track;
  const MY_COL = "#e8a33d", MY_STRIPE = "#1d2733", NUMBER = 27;
  const kmh = (v) => Math.round(Math.abs(v) * 3.6);
  const secs = (t) => (t == null ? "-" : t >= 60 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}` : t.toFixed(2));

  /* ------------------------------------------------------------------ state */
  function race() {
    const s = st();
    if (!s.race || typeof s.race !== "object") s.race = {};
    const r = s.race;
    if (!r.parts) Object.assign(r, { sponsor: 0, car: 0, fund: 0, parts: {}, fd: 4.2, tyres: "street", wing: false, series: {}, champs: [], sponsors: [], races: 0, laps: 0, best: null, lastDay: 0, qs: {} });
    return r;
  }
  const unlocked = () => (st().level || 0) >= 2 && !!(st().flags || {}).classRebuild;
  const fund = (n) => { const r = race(); r.fund = Math.round((r.fund + n) * 100) / 100; };

  /* ------------------------------------------------------------------ parts: what each one changes, and why */
  const PARTS = [
    { id: "tuneup", name: "Spark plugs, wires and air filter", cost: 60, set: { power: 0.06 }, pic: "ignition",
      why: "A strong spark and clean air: every bit of fuel burns.",
      Q: { outcome: "3.11", q: "A worn spark plug gives a weak spark. What happens?", options: ["Some fuel doesn't burn, so less power", "The engine makes more power", "Nothing changes"], answer: 0,
        why: "A weak spark doesn't light all the fuel. Unburnt fuel is lost power (and goes out the exhaust)." } },
    { id: "intake", name: "Cold air intake and free-flow exhaust", cost: 180, set: { power: 0.14 }, pic: "airPump",
      why: "An engine is an air pump. More air in and out means more fuel can burn.",
      Q: { outcome: "3.10", q: "Why does letting more air into the engine make more power?", options: ["More air lets it burn more fuel each stroke", "Air cools the tires", "Air makes the car lighter"], answer: 0,
        why: "Fuel needs air to burn. More air in each intake stroke means more fuel can burn, and a bigger push on the piston." } },
    { id: "rings", name: "Rebuild: new rings, head work", cost: 260, set: { power: 0.2 }, pic: "fourStroke",
      why: "Worn rings leak. New rings seal, so the squeeze and the bang stay on the piston.",
      Q: { outcome: "3.12", q: "New piston rings seal better. Which stroke needs that tight seal the most?", options: ["Compression", "Exhaust", "Intake"], answer: 0,
        why: "On the compression stroke the piston squeezes the mix. Leaky rings let it escape, so the bang is weaker." } },
    { id: "oil", name: "Thin synthetic oil", cost: 40, set: { power: 0.03 }, pic: "service",
      why: "Less drag inside the engine. A little more power reaches the wheels.",
      Q: { outcome: "5.5", q: "Why can a thinner oil free up a little power?", options: ["Thin oil has less drag on moving parts", "Thin oil burns hotter", "Thin oil weighs more"], answer: 0,
        why: "Thick oil is harder to push around. Thin oil (the right grade for the engine) wastes less power to drag." } },
    { id: "strip", name: "Take out the back seat, carpet and spare tire", cost: 0, set: { mass: 90 }, pic: "powerWeight",
      why: "Free speed. A lighter car speeds up, turns and stops better.",
      Q: { outcome: "4.5", q: "Same engine, but the car is 90 kg lighter. What happens?", options: ["It speeds up faster", "It speeds up slower", "Nothing changes"], answer: 0,
        why: "The same push moves less mass, so the car gains speed faster. Lighter cars also stop and turn better." } },
    { id: "light", name: "Light wheels and a racing seat", cost: 150, set: { mass: 60 }, pic: "powerWeight",
      why: "Another 60 kg gone. Light wheels also spin up faster.",
      Q: { outcome: "4.5", q: "Which car has more power for each kilogram it carries?", options: ["60 kW, 900 kg", "60 kW, 1100 kg", "They are the same"], answer: 0,
        why: "Divide power by weight. The lighter car has more power per kilogram, so it's quicker." } },
    { id: "sport", name: "Sport tires", cost: 160, tyres: "sport", pic: "tyreGrip",
      why: "Softer rubber grips better. Faster in the corners.",
      Q: { outcome: "5.6", q: "The grip between a tire and the road is a kind of what?", options: ["Friction", "Magnetism", "Air drag"], answer: 0,
        why: "Grip is friction. Oil cuts friction in an engine; in a tire you want as much as you can get." } },
    { id: "slick", name: "Racing slicks", cost: 280, tyres: "slick", pic: "tyreGrip",
      why: "No tread, all rubber on the road. Best grip in the dry.",
      Q: { outcome: "5.6", q: "Slicks have no tread. When are they a bad idea?", options: ["In the rain", "On a hot day", "On a long straight"], answer: 0,
        why: "Tread pushes water out of the way. In the rain a slick floats on the water and loses its grip." } },
    { id: "springs", name: "Stiff springs and shocks", cost: 200, set: { susp: 0.06 }, pic: "springs",
      why: "The car leans less, so the tires stay flat on the road and grip more.",
      Q: { outcome: "4.4", q: "A spring is squeezed in a corner. What kind of energy does it store?", options: ["Stored (potential) energy", "Light energy", "Sound energy"], answer: 0,
        why: "A squeezed spring stores energy and gives it back when it opens. Shocks turn that bounce into a little heat." } },
    { id: "brakes", name: "Bigger brake rotors and pads", cost: 190, set: { brake: { force: 0.25, cap: 0.8 } }, pic: "brakeHeat",
      why: "Brake later and harder, lap after lap, without fading.",
      Q: { outcome: "4.5", q: "Brakes slow the car down. Where does the car's motion energy go?", options: ["It turns into heat", "It turns into fuel", "It goes back into the engine"], answer: 0,
        why: "Brakes turn motion into heat. Bigger rotors hold more heat, so they don't fade lap after lap." } },
    { id: "fluid", name: "High-temperature brake fluid", cost: 35, set: { brake: { cap: 0.35 } }, pic: "brakeHeat",
      why: "Hot fluid can boil. This kind boils at a higher temperature.",
      Q: { outcome: "5.4", q: "Brake fluid boils and makes gas bubbles. Why is that bad?", options: ["Gas squeezes, so the pedal goes soft", "Bubbles add grip", "It makes the fluid heavier"], answer: 0,
        why: "Hydraulics work because liquid doesn't squeeze. Gas does, so the push never reaches the brakes." } },
    { id: "wing", name: "Rear wing", cost: 120, wing: true, pic: "downforce",
      why: "Air pushes the car down for more grip at speed. It adds drag too.",
      Q: { outcome: "6.4", q: "A wing pushes the car down for grip. What does it cost you?", options: ["More air drag: lower top speed, more fuel", "Nothing at all", "Less grip in corners"], answer: 0,
        why: "Pushing air around takes energy. A wing adds grip in fast corners but slows you on the straights." } }
  ];
  const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));
  const FD_Q = { outcome: "3.14", q: "You change to a higher final drive number (shorter gearing). What happens?", options: ["Quicker pickup, lower top speed", "Higher top speed, slower pickup", "Nothing changes"], answer: 0, pic: "finalDrive",
    why: "A shorter gear turns the wheels slower for each turn of the engine: more push, but the engine hits its limit at a lower speed." };

  // the setup the physics uses, from what's installed
  function setup(r) {
    r = r || race();
    const set = { power: 0, mass: 0, susp: 0, brake: { force: 0, cap: 0 }, tyres: r.tyres, fd: r.fd, spoiler: !!(r.parts.wing && r.wing) };
    for (const p of PARTS) {
      if (!r.parts[p.id] || !p.set) continue;
      for (const [k, v] of Object.entries(p.set)) {
        if (k === "brake") { set.brake.force += v.force || 0; set.brake.cap += v.cap || 0; } else set[k] += v;
      }
    }
    return set;
  }
  const mySpec = () => Sim().spec(setup());

  /* ------------------------------------------------------------------ the series */
  const SERIES = [
    { id: "novice", name: "Novice Cup", rounds: 3, laps: 3, fee: 30, prize: [150, 90, 60, 30], field: 3, skill: [0.72, 0.82], car: {} },
    { id: "club", name: "Club Series", rounds: 4, laps: 4, fee: 50, prize: [300, 180, 120, 60, 30, 0], field: 5, skill: [0.8, 0.9],
      car: { power: 0.2, mass: 60, tyres: "sport", susp: 0.03 }, needs: "novice" },
    { id: "f100", name: "The Fundy 100", rounds: 1, laps: 8, fee: 80, prize: [900, 500, 300, 150, 80, 40, 0, 0], field: 7, skill: [0.86, 0.95],
      car: { power: 0.4, mass: 130, tyres: "slick", susp: 0.06, brake: { force: 0.25, cap: 1 } }, needs: "club" }
  ];
  const POINTS = [10, 7, 5, 3, 2, 1];
  // placeholder drivers: drafts for the teacher
  const DRIVERS = [
    ["Jo Comeau", "#3d7fd9"], ["Ray Melanson", "#c43d3d"], ["Kim Doucette", "#3fa35b"], ["Sam Pothier", "#8b5cc7"],
    ["Lee Hatt", "#e2e2e2"], ["Max Boutilier", "#2b2b2b"], ["Ali Whynot", "#d9c13d"]
  ];
  const seriesState = (id) => { const r = race(); return r.series[id] || (r.series[id] = { round: 0, pts: {}, done: false }); };
  const openSeries = (S) => !S.needs || race().champs.includes(S.needs) || (seriesState(S.needs).done && seriesState(S.needs).podium);
  const current = () => SERIES.find((S) => openSeries(S) && !seriesState(S.id).done) || null;

  /* ------------------------------------------------------------------ the sponsorship (Bayside Parts, salvage yard) */
  function offerRow() {
    if (!unlocked() || race().sponsor) return "";
    return `<div class="shop-row need"><div><b>Dot has an offer for you</b><div class="item-meta">Something about the speedway in ${esc(FRG.Maps.city.name)}.</div></div><button class="btn btn-sm" id="p-race">Listen</button></div>`;
  }
  function offer(back) {
    G().openModal("Dot's offer", `
      <p>Dot: "I hear you rebuilt that engine at the garage. Neat work. Bayside Parts used to sponsor a car at the ${esc(FRG.Maps.city.name)} Speedway. I want our name back out there."</p>
      <p>"I'll put <b>$600</b> in a race fund. Buy a cheap car, fix it up and race it. Spend it on what makes the car faster, not on shiny paint. Do well and I'll put in more."</p>
      <p class="item-meta">Wade at the salvage yard usually has an old car or two.</p>
      <div class="dialog-actions"><button class="btn" id="r-no">Not now</button><button class="btn btn-primary" id="r-yes">Deal</button></div>`);
    $("r-no").onclick = back || G().closeModal;
    $("r-yes").onclick = () => {
      const r = race(); r.sponsor = 1; r.fund = 600; r.sponsors = ["Bayside Parts"];
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().toast("Race fund: $600 from Bayside Parts.", "good"); G().objectiveChanged();
      (back || G().closeModal)();
    };
  }
  const CAR_COST = 250;
  function carRow() {
    const r = race();
    if (!r.sponsor || r.car) return "";
    return `<div class="shop-row need"><div><b>Old hatchback for the track</b><div class="item-meta">Small 4-cylinder, 3-speed automatic. It runs. Paid from the race fund ($${Math.floor(r.fund)}).</div></div><button class="btn btn-sm" id="p-racecar" ${r.fund < CAR_COST ? "disabled" : ""}>$${CAR_COST}</button></div>`;
  }
  function buyCar(back) {
    const r = race();
    if (r.car || r.fund < CAR_COST) return;
    fund(-CAR_COST); r.car = 1;
    if (FRG.Audio) FRG.Audio.sfx("coin");
    G().openModal("Your race car", `<p>Wade: "Runs fine. Don't ask about the rust. I'll tow it to the speedway for you."</p>
      <p>Your car is in the first pit garage at the ${esc(FRG.Maps.city.name)} Speedway, at the north end of the city. It gets number <b>${NUMBER}</b>.</p>
      <p class="item-meta">Race fund left: $${Math.floor(r.fund)}.</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="r-ok">OK</button></div>`);
    $("r-ok").onclick = () => { G().objectiveChanged(); (back || G().closeModal)(); };
  }

  /* ------------------------------------------------------------------ asking a question the first time a part goes in */
  // A wrong answer: no part this time, and a short wait before trying again (the first try is the one that's graded)
  const WAIT_S = 30;
  const waitLeft = (key) => { const w = (race().qWait || {})[key]; return w ? Math.max(0, Math.ceil((w - Date.now()) / 1000)) : 0; };
  function ask(title, Q, pic, key, onDone, back) {
    const r = race();
    if (r.qs[key]) { onDone(); return; }
    const left = waitLeft(key);
    if (left) { G().toast(`Not yet. Read up and try again in ${left} s.`, "bad"); return; }
    G().openModal(title, `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div><div class="wo-side"><div id="mini"></div></div></div></div>`, { wide: true });
    FRG.Blueprint.draw($("bp"), pic || Q.pic || "finalDrive", Q.picOpts || {});
    const tries = r.qTry || (r.qTry = {});
    FRG.Jobs.questionGame($("mini"), Object.assign({ retry: `No part this time. Study the drawing and try again in ${WAIT_S} seconds.` }, Q), (right) => {
      if (!tries[key]) FRG.Grades.record(Q.outcome, right ? 1 : 0, 0.5, { job: "race", step: key });
      tries[key] = (tries[key] || 0) + 1;
      if (right) { r.qs[key] = 1; onDone(); return; }
      (r.qWait || (r.qWait = {}))[key] = Date.now() + WAIT_S * 1000;
      (back || pit)();
    }, false, Object.keys(r.qs).length + 2 + (tries[key] || 0));
  }

  /* ------------------------------------------------------------------ the pit garage */
  const closed = () => {
    const s = st(), h = (s.timeMin / 60) % 24;
    if (s.weather === "Snow") return "The track is closed today: snow.";
    if (s.weather === "Thunderstorm") return "The track is closed: lightning in the area. It's not safe out in the open.";
    if (h < 9 || h >= 19) return "The track is open 9 AM to 7 PM.";
    return "";
  };
  function carLabel() { return race().car ? `Car ${NUMBER}` : "Pit garage"; }
  function statLine(sp) {
    return `<div class="race-stats">
      <span><b>${Math.round(sp.power / 1000)} kW</b> power</span>
      <span><b>${Math.round(sp.mass)} kg</b></span>
      <span><b>${(sp.power / sp.mass).toFixed(0)} W/kg</b></span>
      <span><b>${sp.tyres}</b> tires</span>
      <span>Top speed in 3rd: <b>${kmh(Sim().topSpeed(sp.fd))} km/h</b></span>
    </div>`;
  }
  function pit() {
    const r = race();
    if (!r.car) {
      G().openModal("Pit garage", `<p>An empty pit garage. ${r.sponsor ? "Your race car will go here. Wade at the salvage yard in Fundy Road has one." : "Racing costs money: a car, parts, entry fees. You'd need a sponsor."}</p>
        <div class="dialog-actions"><button class="btn btn-primary" id="r-ok">OK</button></div>`);
      $("r-ok").onclick = G().closeModal;
      return;
    }
    const sp = mySpec(), shut = closed(), S = current(), ss = S && seriesState(S.id);
    const raced = r.lastDay === st().dayCount;
    const owned = ["street"].concat(r.parts.sport ? ["sport"] : [], r.parts.slick ? ["slick"] : []);
    const partRow = (p) => {
      const have = r.parts[p.id];
      return `<div class="shop-row ${have ? "" : ""}"><div><b>${esc(p.name)}</b><div class="item-meta">${esc(p.why)}</div></div>${have ? `<span class="tag good">Fitted</span>` : waitLeft(p.id) ? `<span class="tag">Try again soon</span>` : `<button class="btn btn-sm" data-buy="${p.id}" ${r.fund < p.cost ? "disabled" : ""}>${p.cost ? "$" + p.cost : "Free"}</button>`}</div>`;
    };
    G().openModal(`Car ${NUMBER}: pit garage`, `
      <p>Race fund: <b>$${Math.floor(r.fund)}</b> <span class="item-meta">(${esc(r.sponsors.join(", ") || "no sponsors")})</span></p>
      ${statLine(sp)}
      <h3 class="set-h">Drive</h3>
      ${shut ? `<p class="item-meta">${shut}</p>` : ""}
      <div class="dialog-actions left">
        <button class="btn" id="r-practice" ${shut ? "disabled" : ""}>Practice: 3 laps alone</button>
        ${S ? `<button class="btn btn-primary" id="r-race" ${shut || raced || r.fund < S.fee ? "disabled" : ""}>${esc(S.name)}, round ${ss.round + 1} of ${S.rounds} ($${S.fee})</button>` : ""}
      </div>
      ${S && raced ? `<p class="item-meta">One race a day. Come back tomorrow for the next round.</p>` : S && r.fund < S.fee ? `<p class="item-meta">Not enough in the race fund for the entry fee. You can add your own money below.</p>` : ""}
      ${st().weather === "Rain" ? `<p class="item-meta">It's raining: the track is wet. Less grip for everyone.</p>` : ""}
      <h3 class="set-h">Gearing</h3>
      <div class="shop-row"><div><b>Final drive: ${r.fd.toFixed(1)}</b><div class="item-meta">Higher number: quicker pickup, lower top speed. Lower number: the opposite.</div></div>
        <div><button class="btn btn-sm" id="r-fd-" ${r.fd <= 3.01 ? "disabled" : ""}>Lower</button> <button class="btn btn-sm" id="r-fd+" ${r.fd >= 5.39 ? "disabled" : ""}>Higher</button></div></div>
      <h3 class="set-h">Tires${r.parts.wing ? " and wing" : ""}</h3>
      <div class="dialog-actions left">${owned.map((t) => `<button class="btn btn-sm ${t === r.tyres ? "btn-primary" : ""}" data-tyre="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}
        ${r.parts.wing ? `<button class="btn btn-sm ${r.wing ? "btn-primary" : ""}" id="r-wing">Wing ${r.wing ? "on" : "off"}</button>` : ""}</div>
      <h3 class="set-h">Parts (paid from the race fund)</h3>
      ${PARTS.map(partRow).join("")}
      <h3 class="set-h">Your own money</h3>
      <div class="shop-row"><div><b>Put $50 of your cash into the race fund</b><div class="item-meta">You have $${Math.floor(st().cash)}.</div></div><button class="btn btn-sm" id="r-add" ${st().cash < 50 ? "disabled" : ""}>Add $50</button></div>
      <div class="dialog-actions"><button class="btn" id="r-board">Lap times</button><button class="btn" id="r-ok">Done</button></div>`, { wide: true });
    $("r-ok").onclick = G().closeModal;
    $("r-board").onclick = () => board(pit);
    $("r-practice").onclick = () => go("practice");
    if ($("r-race")) $("r-race").onclick = () => go("race", S);
    const fd = (d) => {
      const apply = () => { r.fd = Math.round(Math.max(3.0, Math.min(5.4, r.fd + d)) * 10) / 10; pit(); };
      if (!r.qs.fd) ask("Gearing", FD_Q, "finalDrive", "fd", apply); else apply();
    };
    $("r-fd-").onclick = () => fd(-0.2); $("r-fd+").onclick = () => fd(0.2);
    document.querySelectorAll("[data-tyre]").forEach((b) => (b.onclick = () => { r.tyres = b.dataset.tyre; pit(); }));
    if ($("r-wing")) $("r-wing").onclick = () => { r.wing = !r.wing; pit(); };
    $("r-add").onclick = () => { const s = st(); if (s.cash < 50) return; s.cash -= 50; fund(50); if (FRG.Audio) FRG.Audio.sfx("coin"); pit(); };
    document.querySelectorAll("[data-buy]").forEach((b) => (b.onclick = () => install(b.dataset.buy)));
  }
  function install(id) {
    const r = race(), p = PART[id];
    if (!p || r.parts[id] || r.fund < p.cost) return;
    ask(p.name, p.Q, p.pic, id, () => {
      fund(-p.cost); r.parts[id] = true;
      if (p.tyres) r.tyres = p.tyres;
      if (p.wing) r.wing = true;
      G().addMinutes(p.cost ? 40 : 25); G().useEnergy(3);
      if (FRG.Audio) FRG.Audio.sfx("good");
      G().toast(`${p.name}: fitted.`, "good");
      pit();
    });
  }

  /* ------------------------------------------------------------------ the dyno: power and torque at each rpm */
  function dyno() {
    const r = race();
    if (!r.car) { G().openModal("Dyno shed", `<p>A rolling road: drive a car onto the rollers and it measures the power at the wheels. Bring a car.</p><div class="dialog-actions"><button class="btn btn-primary" id="r-ok">OK</button></div>`); $("r-ok").onclick = G().closeModal; return; }
    const sp = mySpec(), pts = [];
    for (let rpm = 1500; rpm <= Sim().REDLINE; rpm += 100) pts.push([rpm, Sim().powerAt(sp, rpm)]);
    const peak = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
    // the run: the car on the rollers, flat out up to the redline for a few seconds, then the chart
    const runThen = (next) => {
      G().closeModal();
      const t0 = performance.now(), DUR = 3600;
      dynoRun = { rpm: 1100 };
      const tick = () => {
        const t = (performance.now() - t0) / DUR;
        if (t >= 1) { dynoRun = null; next(); return; }
        // three gears: the revs climb, drop at each shift, and climb again
        const g = Math.min(2, Math.floor(t * 3)), k = t * 3 - g;
        dynoRun.rpm = 1500 + (Sim().REDLINE - 1500) * (g === 0 ? k : 0.45 + 0.55 * k);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const show = () => {
      G().openModal("Dyno shed", `<div class="wo"><div class="wo-main"><div class="wo-pic"><canvas id="bp" width="720" height="440"></canvas></div>
        <div class="wo-side"><p>Car ${NUMBER} on the rollers, flat out through the gears.</p>
        <p>Most power: <b>${(peak[1] / 1000).toFixed(0)} kW</b> at <b>${Math.round(peak[0] / 100) * 100} rpm</b>.</p>
        <p class="item-meta">Torque is the twist. Power is torque times how fast it turns. The engine makes the most power before the redline, so the gearing should keep it near there.</p>
        <div class="dialog-actions"><button class="btn" id="r-ok">Done</button></div></div></div></div>`, { wide: true });
      FRG.Blueprint.draw($("bp"), "dyno", { power: sp.power, redline: Sim().REDLINE, pts });
      $("r-ok").onclick = G().closeModal;
    };
    if (r.qs.dyno) { G().addMinutes(15); runThen(show); return; }
    // the first run: read the chart yourself
    const near = Math.round(peak[0] / 500) * 500;
    runThen(() => ask("Dyno shed", { outcome: "3.4", q: "Read the power line. At about what rpm is the power highest?", options: [`About ${near} rpm`, `About ${Sim().REDLINE} rpm (the redline)`, "About 2000 rpm"], answer: 0,
      why: "The power line peaks before the redline and drops after. Shift and gear the car to stay near the peak.", picOpts: { power: sp.power, redline: Sim().REDLINE, pts, noPeak: true } }, "dyno", "dyno", () => { G().addMinutes(15); show(); }, G().closeModal));
  }

  /* ------------------------------------------------------------------ the office: series, sponsors, lap times */
  function office() {
    const r = race(), s = st();
    const rows = SERIES.map((S) => {
      const ss = seriesState(S.id), open = openSeries(S);
      const pts = ss.pts.me || 0;
      const status = ss.done ? (r.champs.includes(S.id) ? "Champion!" : `Finished: ${pts} points`) : !open ? `Opens when you finish on the podium in the ${SERIES.find((x) => x.id === S.needs).name}` : `Round ${ss.round + 1} of ${S.rounds} next. Your points: ${pts}`;
      return `<div class="shop-row ${open && !ss.done ? "need" : ""}"><div><b>${esc(S.name)}</b><div class="item-meta">${S.rounds} round${S.rounds > 1 ? "s" : ""}, ${S.laps} laps, ${S.field + 1} cars. Entry $${S.fee}. Win: $${S.prize[0]}.</div><div class="item-meta">${status}</div></div></div>`;
    }).join("");
    const S = current(), ss = S && seriesState(S.id);
    const table = S && ss.round ? `<h3 class="set-h">${esc(S.name)} points</h3><table class="race-table">${Object.entries(ss.pts).sort((a, b) => b[1] - a[1]).map(([k, v], i) => `<tr${k === "me" ? ' class="me"' : ""}><td>${i + 1}</td><td>${esc(k === "me" ? s.shopName || "You" : k)}</td><td class="num">${v}</td></tr>`).join("")}</table>` : "";
    G().openModal("Race office", `
      <p>Bev Langille runs the office: "Sign up at the pit with your car. One race a day. Snow closes the track. Rain makes it slick."</p>
      ${rows}${table}
      <p class="item-meta">Sponsors: ${esc(r.sponsors.join(", ") || "none yet")}. Race fund: $${Math.floor(r.fund || 0)}.</p>
      <div class="dialog-actions"><button class="btn" id="r-board">Lap times</button><button class="btn" id="r-ok">Done</button></div>`);
    $("r-ok").onclick = G().closeModal;
    $("r-board").onclick = () => board(office);
  }
  function board(back) {
    const r = race(), s = st();
    G().openModal("Lap times", `<p>Your best lap: <b>${secs(r.best)}</b>${r.bestCar ? ` <span class="item-meta">(${esc(r.bestCar)})</span>` : ""}</p>
      <h3 class="set-h">Shared board: every class</h3><div id="r-shared"><p class="item-meta">Loading...</p></div>
      <div class="dialog-actions"><button class="btn btn-primary" id="r-ok">Back</button></div>`);
    $("r-ok").onclick = back || G().closeModal;
    const show = (list) => {
      const el = $("r-shared"); if (!el) return;
      if (!list || !list.length) { el.innerHTML = `<p class="item-meta">No lap times yet${FRG.CloudSync.isConfigured() ? "" : " (the shared board needs the class to be online)"}.</p>`; return; }
      el.innerHTML = `<table class="race-table">${list.slice(0, 15).map((x, i) => `<tr${x.name === s.shopName && x.cls === s.classCode ? ' class="me"' : ""}><td>${i + 1}</td><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td class="num">${secs(Number(x.best))}</td></tr>`).join("")}</table>`;
    };
    if (!FRG.Grades.settings().raceBoard) { $("r-shared").innerHTML = `<p class="item-meta">Your teacher has turned off the shared board for this class.</p>`; return; }
    (FRG.CloudSync.raceBoard ? FRG.CloudSync.raceBoard() : Promise.resolve([])).then(show).catch(() => show([]));
  }
  function look() {
    const L = Math.round(T().N * T().STEP * T().M);
    G().openModal(`${FRG.Maps.city.name} Speedway`, `<p>A ${L} m paved road course: a long front straight, a hairpin at the far end and a fast sweeper onto the back straight.</p>
      <p>${race().car ? "Your pit is the first garage on the left." : unlocked() ? "Bayside Parts used to sponsor a car here. Dot might know something." : "Someday, maybe. You'd need a car, a sponsor and a lot more know-how."}</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="r-ok">OK</button></div>`);
    $("r-ok").onclick = G().closeModal;
  }

  /* ------------------------------------------------------------------ a race */
  let live = null;
  const active = () => !!live;
  function go(mode, S) {
    const r = race(), s = st();
    if (closed()) return;
    const me = { id: "me", name: s.shopName || "You", col: MY_COL, opt: { stripe: MY_STRIPE, spoiler: !!(r.parts.wing && r.wing), num: NUMBER }, spec: mySpec(), ai: null };
    let cars = [me], laps = 3;
    if (mode === "race") {
      if (r.lastDay === s.dayCount || r.fund < S.fee) return;
      fund(-S.fee);
      const ss = seriesState(S.id);
      laps = S.laps;
      const ai = [];
      // the same drivers all season, each a little faster or slower; the grid order changes each round
      for (let i = 0; i < S.field; i++) {
        const [name, col] = DRIVERS[i];
        const k = S.skill[0] + (S.skill[1] - S.skill[0]) * (S.field > 1 ? i / (S.field - 1) : 0.5);
        ai.push({ id: name, name, col, opt: { stripe: col === "#e2e2e2" ? "#c43d3d" : "#f4f1ea", num: [4, 11, 8, 15, 3, 62, 19][i] }, spec: Sim().spec(Object.assign({ fd: 4.2 }, S.car)), ai: { skill: k } });
      }
      for (let i = 0; i < ss.round; i++) ai.push(ai.shift());
      // you start at the back: pass them on the track
      cars = ai.concat([me]);
      r.lastDay = s.dayCount;
    }
    // the race is drawn on the speedway: from the pit garage's setup sheet, step out to the track first
    if (FRG.World.map().id !== "speedway") G().goMap("speedway", [8.4, 58.8]);
    const sim = Sim().start(T(), cars, { laps, wet: s.weather === "Rain", countdown: 3 });
    live = { sim, mode, S, me: sim.cars.find((c) => !c.ai), endT: 0, hudK: "", minimap: null };
    G().closeModal();
    document.body.classList.add("racing");
    buildHud();
    if (FRG.Audio) FRG.Audio.sfx("click");
  }
  function update(dt, input) {
    if (!live) return;
    const sim = live.sim;
    if (!sim.done) {
      Sim().step(sim, dt / 1000, input);
      // tyre marks where any car slides, from both rear wheels
      for (const c of sim.cars) {
        const sl = Math.abs(c.slip || 0);
        if (sl < 0.12 || Math.abs(c.v) < 5 || c.off) continue;
        const bx = c.x - Math.cos(c.h) * 0.3, by = c.y - Math.sin(c.h) * 0.3, nx = -Math.sin(c.h) * 0.22, ny = Math.cos(c.h) * 0.22;
        FRG.World.mark(bx + nx, by + ny, Math.min(0.3, sl * 0.9)); FRG.World.mark(bx - nx, by - ny, Math.min(0.3, sl * 0.9));
      }
    }
    else {
      // after the flag: everyone rolls to a stop, then the results
      for (const c of sim.cars) { c.v *= Math.pow(0.4, dt / 1000); c.x += Math.cos(c.h) * c.v * dt / 1000 / T().M; c.y += Math.sin(c.h) * c.v * dt / 1000 / T().M; }
      live.endT += dt;
      if (live.endT > 1600) return finish(false);
    }
    hud();
  }
  function retire() {
    if (!live) return;
    G().openModal("Stop racing?", `<p>${live.mode === "race" ? "If you stop now, you get no points and the entry fee is gone." : "Stop the practice and go back to the pit?"}</p>
      <div class="dialog-actions"><button class="btn" id="r-stop">Stop</button><button class="btn btn-primary" id="r-keep">Keep going</button></div>`);
    $("r-keep").onclick = G().closeModal;
    $("r-stop").onclick = () => finish(true);
  }

  // what the numbers say about the drive (the debrief)
  function tips(me, sim) {
    const t = me.tel, out = [], set = setup(), sp = me.spec;
    if (sim.wet && sp.tyres === "slick") out.push("Slicks in the rain: no tread to push the water away. Street tires grip better when it's wet.");
    if (t.limiter > 1.5) out.push(`Your engine hit the rev limiter for ${t.limiter.toFixed(1)} s on the straights. A lower final drive number lets the car go faster before it runs out of revs.`);
    else if (t.top < Sim().topSpeed(sp.fd) * 0.82 && sp.fd < 4.6) out.push(`Your top speed was ${kmh(t.top)} km/h, well short of what 3rd gear allows (${kmh(Sim().topSpeed(sp.fd))}). A higher final drive number would pull harder out of the corners.`);
    if (t.wall) out.push(`You hit the tire wall ${t.wall} time${t.wall > 1 ? "s" : ""}. Brake in a straight line before the corner, then turn.`);
    if (t.off > 3) out.push(`${t.off.toFixed(0)} s off the track. Sand and grass slow the car down a lot.`);
    if (t.slide > 8) out.push(`The tires slid for ${t.slide.toFixed(0)} s. Too fast for the grip: brake earlier${set.tyres === "street" ? ", or buy better tires" : ""}${set.susp ? "" : " or stiffer springs"}.`);
    if (t.fade > 1) out.push(`Your brakes got too hot and faded for ${t.fade.toFixed(0)} s. Bigger brakes or better brake fluid hold up longer.`);
    if (!out.length) out.push(set.power < 0.2 ? "Clean drive. The car needs more power now: the engine is an air pump, so help it breathe." : set.mass < 100 ? "Clean drive. A lighter car gets more out of the same engine." : "Clean, fast drive. Keep the car on the track and the laps will come down.");
    return out.slice(0, 3);
  }
  function finish(retired) {
    if (!live) return;
    const { sim, mode, S, me } = live, r = race(), s = st();
    live = null;
    document.body.classList.remove("racing");
    const el = $("race-hud"); if (el) el.classList.add("hidden");
    if (FRG.Dash) FRG.Dash.hide();
    if (FRG.Audio) FRG.Audio.engine(0);
    r.races += mode === "race" ? 1 : 0; r.laps += me.laps.length;
    G().addMinutes(15 + me.laps.length * 3); G().useEnergy(4 + me.laps.length);
    const bestNow = me.best != null && !retired;
    let newBest = false;
    if (bestNow && (r.best == null || me.best < r.best)) { r.best = Math.round(me.best * 1000) / 1000; r.bestCar = describe(); newBest = true; }
    let head = "", extra = "";
    const order = (sim.standing || sim.cars).filter(Boolean);
    if (mode === "race" && !retired) {
      const pos = order.indexOf(me) + 1, ss = seriesState(S.id);
      order.forEach((c, i) => { const k = c.ai ? c.name : "me"; ss.pts[k] = (ss.pts[k] || 0) + (POINTS[i] || 0); });
      const prize = S.prize[pos - 1] || 0;
      fund(prize);
      ss.round += 1;
      if (pos <= 3) ss.podium = true;
      head = `<p class="race-pos">${pos === 1 ? "You won!" : `You finished ${ord(pos)} of ${order.length}.`}</p><p>+${POINTS[pos - 1] || 0} points${prize ? `, $${prize} prize money into the race fund` : ""}.</p>`;
      // sponsors notice results
      if (pos <= 3 && !r.dotBonus) { r.dotBonus = 1; fund(250); extra += `<p class="good-note">Dot saw the podium: "That's my sticker on the hood!" She adds <b>$250</b> to the race fund.</p>`; }
      if (ss.round >= S.rounds) {
        ss.done = true;
        const champ = Object.entries(ss.pts).sort((a, b) => b[1] - a[1])[0][0] === "me";
        if (champ) r.champs.push(S.id);
        extra += `<p><b>${esc(S.name)} over.</b> ${champ ? "You are the champion!" : `You scored ${ss.pts.me || 0} points.`}</p>`;
        if (S.id === "novice" && (champ || ss.podium) && !r.sponsors.includes("Valley Motors")) { r.sponsors.push("Valley Motors"); fund(500); extra += `<p class="good-note">Valley Motors calls: they want their name on your car too. <b>$500</b> into the race fund.</p>`; }
        if (S.id === "f100" && champ) extra += `<p class="good-note">Stu Hiltz won the Fundy 100 in 1987. Now you have too.</p>`;
        const nx = SERIES.find((x) => x.needs === S.id);
        if (nx && openSeries(nx)) extra += `<p>The ${esc(nx.name)} is open to you now.</p>`;
      }
    } else if (retired) head = `<p class="race-pos">${mode === "race" ? "You stopped. No points this time." : "Practice over."}</p>`;
    else head = `<p class="race-pos">Practice: ${me.laps.length} laps.</p>`;
    const lapsTxt = me.laps.length ? me.laps.map((t, i) => `<span class="tag ${t === me.best ? "good" : ""}">Lap ${i + 1}: ${secs(t)}</span>`).join(" ") : `<span class="item-meta">No full laps.</span>`;
    const table = mode === "race" && !retired ? `<table class="race-table"><tr><th></th><th>Driver</th><th class="num">Time</th><th class="num">Best lap</th></tr>${order.map((c, i) => `<tr${c === me ? ' class="me"' : ""}><td>${i + 1}</td><td>${esc(c === me ? s.shopName || "You" : c.name)}</td><td class="num">${secs(c.finishT)}</td><td class="num">${secs(c.best)}</td></tr>`).join("")}</table>` : "";
    G().openModal(mode === "race" ? `${S.name}: results` : "Practice", `${head}${extra}${table}
      <p>${lapsTxt}</p>
      <p>Best lap: <b>${secs(me.best)}</b>${newBest ? ` <span class="tag good">Your fastest ever</span>` : r.best != null ? ` <span class="item-meta">(your record: ${secs(r.best)})</span>` : ""} &middot; Top speed: <b>${kmh(me.tel.top)} km/h</b></p>
      <h3 class="set-h">Debrief</h3><ul class="race-tips">${tips(me, sim).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <div class="dialog-actions"><button class="btn" id="r-ok">Done</button><button class="btn btn-primary" id="r-pit">Back to the pit</button></div>`);
    $("r-ok").onclick = G().closeModal; $("r-pit").onclick = pit;
    G().objectiveChanged();
    G().save(true);
  }
  const ord = (n) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
  function describe() {
    const sp = mySpec();
    return `${Math.round(sp.power / 1000)} kW, ${Math.round(sp.mass)} kg, ${sp.tyres}`;
  }

  /* ------------------------------------------------------------------ the HUD while racing */
  function buildHud() {
    let el = $("race-hud");
    if (!el) {
      el = document.createElement("div"); el.id = "race-hud"; el.className = "race-hud";
      ($("hud") && $("hud").parentNode || document.body).appendChild(el);
    }
    el.classList.remove("hidden");
    el.innerHTML = `<div class="rh-card"><div class="rh-big" id="rh-pos"></div><div id="rh-lap"></div><div id="rh-time"></div><div id="rh-best" class="item-meta"></div></div>
      <canvas class="rh-map" id="rh-map" width="150" height="120"></canvas>
      <div class="rh-count hidden" id="rh-count"></div>
      <div class="rh-help">Arrows: drive &middot; Esc: stop</div>`;
    live.minimap = mapBase();
    live.hudK = "";
  }
  // the minimap: the track drawn once (in screen space, like the world), cars as dots each frame
  function project(x, y) { return [x - y, (x + y) / 2]; }
  function mapBase() {
    const t = T(), pts = t.pts.map(([x, y]) => project(x, y));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min(136 / (x1 - x0), 106 / (y1 - y0)), ox = 75 - (x0 + x1) / 2 * k, oy = 60 - (y0 + y1) / 2 * k;
    const cv = document.createElement("canvas"); cv.width = 150; cv.height = 120;
    const c = cv.getContext("2d");
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x * k + ox, y * k + oy) : c.moveTo(x * k + ox, y * k + oy))); c.closePath(); c.stroke();
    const [sx, sy] = pts[0]; c.fillStyle = "#fff"; c.fillRect(sx * k + ox - 1, sy * k + oy - 5, 2, 10);
    return { cv, at: (x, y) => { const [a, b] = project(x, y); return [a * k + ox, b * k + oy]; } };
  }
  function hud() {
    if (!live) return;
    const { sim, me } = live;
    const pos = (sim.standing || sim.cars).indexOf(me) + 1, n = sim.cars.length;
    const lapNow = Math.min(sim.laps, Math.max(1, me.lap + 1));
    const lt = sim.countdown > 0 ? 0 : sim.time - me.lapStart;
    const k = [pos, lapNow, Math.floor(lt * 10), kmh(me.v), me.gear, Math.round(me.rpm / 100), me.limit, me.slide, me.off, me.fade < 0.9, Math.ceil(sim.countdown)].join("|");
    // the minimap moves every frame
    const mc = $("rh-map");
    if (mc && live.minimap) {
      const c = mc.getContext("2d"); c.clearRect(0, 0, 150, 120); c.drawImage(live.minimap.cv, 0, 0);
      for (const car of sim.cars) { const [x, y] = live.minimap.at(car.x, car.y); c.fillStyle = car === me ? MY_COL : car.col; c.beginPath(); c.arc(x, y, car === me ? 4 : 3, 0, 7); c.fill(); if (car === me) { c.strokeStyle = "#1d2733"; c.lineWidth = 1.5; c.stroke(); } }
    }
    // speed, gear and revs on the big dash at the bottom (FRG.Dash): the shift light fills as the engine winds up
    if (FRG.Dash) {
      const RL = Sim().REDLINE, warn = me.limit ? "Rev limiter" : me.fade < 0.9 ? "Brakes fading" : me.off ? "Off the track" : me.slide ? "Sliding" : "";
      FRG.Dash.draw({ kmh: kmh(me.v), dial: { v: me.rpm, min: 0, max: 6000, red: RL * 0.95, ticks: 6, nums: true, label: "RPM x1000" },
        gear: me.v < -0.2 ? "R" : String(me.gear + 1), gears: Sim().GEARS.map((g, i) => String(i + 1)), gi: me.gear, gearName: `${Math.round(me.rpm / 100) * 100} rpm`,
        leds: Math.max(0, Math.min(1, (me.rpm - 2600) / (RL * 0.95 - 2600))), flash: !!me.limit || me.rpm > RL * 0.95,
        bar: null, hint: warn, hintCol: me.limit || me.off ? "#ff8f7a" : "#ffd27a" });
    }
    if (k === live.hudK) return; live.hudK = k;
    $("rh-pos").textContent = n > 1 ? `P${pos} / ${n}` : "Practice";
    $("rh-lap").textContent = me.finished ? "Finished" : `Lap ${lapNow} of ${sim.laps}`;
    $("rh-time").textContent = secs(lt);
    $("rh-best").textContent = me.best != null ? `Best ${secs(me.best)}` : "";
    const cd = $("rh-count");
    if (sim.countdown > 0) { cd.classList.remove("hidden"); cd.textContent = String(Math.ceil(sim.countdown)); }
    else if (sim.time < 0.8) { cd.classList.remove("hidden"); cd.textContent = "GO"; }
    else cd.classList.add("hidden");
  }

  /* ------------------------------------------------------------------ drawing and the camera */
  const PARK = { x: 7.4, y: 57.6, h: Math.PI * 0.5 };   // in the stall, clear of the garage wall
  function carImg(col, opt, h) { return FRG.People.car(col, opt).frame(FRG.People.dirOf(Math.cos(h), Math.sin(h), 16)); }
  // the dyno shed: your car sits on the rollers (and shakes while it runs)
  let dynoRun = null;
  const DYNO_AT = { x: 3.4, y: 1.8, h: Math.PI * 0.5 };
  function sprites(map) {
    if (map === "in_dyno") {
      const r = race();
      if (!r.car) return [];
      const j = dynoRun ? (Math.random() - 0.5) * 0.03 : 0;
      return [{ x: DYNO_AT.x + j, y: DYNO_AT.y - j, img: carImg(MY_COL, { stripe: MY_STRIPE, spoiler: !!(r.parts.wing && r.wing), num: NUMBER }, DYNO_AT.h), footY: FRG.People.CAR_FOOT_Y, r: 0.6, lift: 4 }];
    }
    if (map !== "speedway") return [];
    if (live) return live.sim.cars.map((c) => ({ x: c.x, y: c.y, img: carImg(c.col, c.opt, c.h), footY: FRG.People.CAR_FOOT_Y, r: 0.6 }));
    const r = race();
    if (!r.car) return [];
    return [{ x: PARK.x, y: PARK.y, img: carImg(MY_COL, { stripe: MY_STRIPE, spoiler: !!(r.parts.wing && r.wing), num: NUMBER }, PARK.h), footY: FRG.People.CAR_FOOT_Y, r: 0.6 }];
  }
  function focus() {
    if (!live) return null;
    const c = live.me, M = T().M;
    const h = c.vh == null ? c.h : c.vh; return { x: c.x, y: c.y, vx: Math.cos(h) * c.v / M, vy: Math.sin(h) * c.v / M };
  }
  const rpm = () => (live && !live.me.finished ? live.me.rpm : 0);

  /* ------------------------------------------------------------------ the goal line */
  function objective(map) {
    if (!unlocked()) return "";
    const r = race();
    if (!r.sponsor) return "Dot at Bayside Parts has an offer for you.";
    if (!r.car) return "Buy a cheap race car at the salvage yard with Dot's race fund.";
    if (!r.laps) return map === "speedway" ? "Open your car in the pit garage and try some practice laps." : `Your race car is at the ${FRG.Maps.city.name} Speedway, at the north end of the city.`;
    if (map !== "speedway") return "";
    const S = current();
    if (!S) return "You've raced every series. Chase your best lap time.";
    return r.lastDay === st().dayCount ? "One race a day. Tune the car or practice." : `Race day: ${S.name}, round ${seriesState(S.id).round + 1}. Sign up at your pit.`;
  }
  const started = () => { const r = race(); return !!(r.car && r.laps); };

  // how hard your tyres are sliding, 0 to 1 (for the squeal)
  function squeal() {
    if (!live || live.sim.done) return 0;
    const me = live.me;
    return me && Math.abs(me.v) > 4 ? Math.max(0, (Math.abs(me.slip || 0) - 0.1) * 2.5) : 0;
  }
  return { dynoRpm: () => (dynoRun ? dynoRun.rpm : 0), squeal, offerRow, offer, carRow, buyCar, pit, office, dyno, look, carLabel, active, update, retire, sprites, focus, rpm, objective, started, setup, PARTS, SERIES, _live: () => live };
})();
