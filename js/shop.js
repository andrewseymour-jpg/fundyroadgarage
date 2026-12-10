window.FRG = window.FRG || {};

/**
 * FRG.Shop: running the garage, outside of the jobs.
 *
 *   The power bill (6.4, 4.5): every day the shop is open 8 to 5. The lights, the air compressor, the heater,
 *     the battery charger and the coffee maker use power: watts x hours = watt-hours (1000 Wh = 1 kWh).
 *     A bill comes every 7 days. The panel on the back wall shows this week so far and sells upgrades:
 *     LED shop lights and weatherstrip for the bay doors. Finding the air leak cuts the compressor's running time.
 *   Daily chore: drain the water out of the air compressor's tank (it rusts the tank and makes it run longer).
 *   Waste (6.6): jobs and rebuilds leave used oil, old gas, batteries, tires and scrap. It piles up in the waste
 *     corner until you take it to the salvage yard and sort it into the right bins (recycle()).
 *
 *   endDay()        called by the game before a new day: adds the day's power use, and makes a bill on day 7
 *   jobDone(o)      a finished job: its waste, and extra compressor or charger time
 *   addWaste(w)     { oil, gas, batteries, tires, scrap }
 *   addUse(id, kWh) power used outside open hours (the electric car charging), added to this week's bill
 *   panel(), compressor(), wasteCorner(), recycle(back), billDue(), showBill()
 * Saved in state.power and state.waste (both get defaults here, so old saves load).
 */
FRG.Shop = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = (n) => "$" + n.toFixed(2);
  const PRICE = 0.19, BASE = 11, OPEN_H = 9;

  /* ------------------------------------------------------------------ state */
  function power() {
    const s = st();
    if (!s.power) s.power = { week: {}, days: 0, led: false, leak: true, strip: false, drained: 0, carry: 0, bill: null, bills: 0, asked: 0 };
    return s.power;
  }
  function waste() {
    const s = st();
    if (!s.waste) s.waste = {};
    // the junk your great-uncle left behind: the first trip to the salvage yard
    if (!s.waste.init) Object.assign(s.waste, { init: true, oil: 12, batteries: 2, tires: 4, scrap: 3, gas: 0 });
    return s.waste;
  }
  function addWaste(w) {
    const W = waste();
    for (const [k, n] of Object.entries(w || {})) W[k] = Math.round(((W[k] || 0) + n) * 10) / 10;
  }

  /* ------------------------------------------------------------------ power */
  // the devices: watts, and hours per open day (worked out from the shop's state and the season)
  function devices() {
    const P = power(), s = st();
    // the radiant tube heater (FRG.Upgrades) warms people and the floor, not the air: it runs less
    const heatDuty = (s.season === "Winter" ? (P.strip ? 0.3 : 0.55) : s.season === "Summer" ? 0 : (P.strip ? 0.1 : 0.2)) * (FRG.Upgrades ? FRG.Upgrades.heatCut() : 1);
    const stale = P.drained && s.dayCount - P.drained > 2;
    return [
      { id: "lights", name: P.led ? "LED shop lights (8 x 18 W)" : "Old shop lights (8 x 150 W)", w: P.led ? 144 : 1200, h: OPEN_H },
      { id: "compressor", name: "Air compressor", w: 1500, h: (P.leak ? 1.2 : 0.4) * (stale ? 1.15 : 1) },
      { id: "heater", name: FRG.Upgrades && FRG.Upgrades.has("heater") ? "Radiant tube heater" : "Space heater", w: 1500, h: OPEN_H * heatDuty },
      { id: "coffee", name: "Coffee maker", w: 900, h: 0.3 }
    ];
  }
  const NAMES = { lights: "Shop lights", compressor: "Air compressor", heater: "Space heater", coffee: "Coffee maker", charger: "Battery charger", ev: "Electric car charging", solar: "Solar panels (made)" };
  // power used outside the open hours (charging the electric car), in kWh, on this week's bill
  function addUse(id, kwh) { const P = power(); P.week[id] = (P.week[id] || 0) + kwh; }
  function endDay() {
    const P = power();
    for (const d of devices()) P.week[d.id] = (P.week[d.id] || 0) + d.w * d.h / 1000;
    // solar panels on the roof (FRG.Upgrades): what they make comes off the bill
    const sun = FRG.Upgrades ? FRG.Upgrades.solarKwh(st().season) : 0;
    if (sun) P.week.solar = (P.week.solar || 0) - sun * ({ Cloudy: 0.5, Rain: 0.25, Snow: 0.25, Thunderstorm: 0.25 }[st().weather] || 1);
    P.days += 1;
    if (P.days >= 7) {
      const rows = Object.entries(P.week).map(([id, kwh]) => ({ id, kwh: Math.round(kwh * 10) / 10 }));
      const kwh = Math.max(0, rows.reduce((a, r) => a + r.kwh, 0));
      P.bill = { rows, kwh: Math.round(kwh * 10) / 10, cost: Math.round((kwh * PRICE + BASE + (P.carry || 0)) * 100) / 100, carry: P.carry || 0, led: P.led };
      P.week = {}; P.days = 0; P.carry = 0;
    }
  }
  function jobDone(o) {
    const P = power(), t = o.t || {}, v = o.v || {};
    // a job runs the air tools; a battery job runs the charger
    P.week.compressor = (P.week.compressor || 0) + 1.5 * 0.25;
    if (t.id === "deadBattery") P.week.charger = (P.week.charger || 0) + 0.12 * 4;
    addWaste(v.waste || t.waste);
  }
  const billDue = () => !!power().bill;

  function showBill(after) {
    const P = power(), B = P.bill, s = st();
    if (!B) return after && after();
    const top = B.rows.slice().sort((a, b) => b.kwh - a.kwh);
    const rows = B.rows.map((r) => `<tr><td>${esc(NAMES[r.id] || r.id)}</td><td>${r.kwh.toFixed(1)} kWh</td><td>${money(r.kwh * PRICE)}</td></tr>`).join("");
    const ask = P.asked < 3;
    G().openModal("The shop's power bill", `
      <p>Nova Scotia Power, for the last 7 days. Power costs <b>${Math.round(PRICE * 100)} cents a kWh</b>.</p>
      <table class="bill"><tr><th>What used it</th><th>Energy</th><th>Cost</th></tr>${rows}
        <tr><td>Basic charge (meter and lines)</td><td></td><td>${money(BASE)}</td></tr>
        ${B.carry ? `<tr><td>Not paid last time</td><td></td><td>${money(B.carry)}</td></tr>` : ""}
        <tr class="total"><td>Total</td><td>${B.kwh.toFixed(1)} kWh</td><td>${money(B.cost)}</td></tr></table>
      <p class="item-meta">1 kWh = 1,000 watts for 1 hour. The panel on the garage's back wall shows what uses the most.</p>
      <div id="b-q"></div>
      <div class="dialog-actions ${ask ? "hidden" : ""}" id="b-act"><button class="btn btn-primary" id="b-pay">Pay ${money(B.cost)}</button></div>`);
    const pay = () => {
      const paid = Math.min(s.cash, B.cost);
      s.cash = Math.round((s.cash - paid) * 100) / 100;
      P.carry = Math.round((B.cost - paid) * 100) / 100; P.bill = null; P.bills += 1;
      if (FRG.Audio) FRG.Audio.sfx("coin");
      G().closeModal();
      G().toast(P.carry ? `You paid ${money(paid)}. ${money(P.carry)} goes on the next bill.` : `Power bill paid: ${money(paid)}.`, P.carry ? "bad" : "");
      if (after) after();
    };
    $("b-pay").onclick = pay;
    if (ask) {
      const opts = shuffle(top.slice(0, 3).map((r) => NAMES[r.id] || r.id), s.dayCount);
      const Q = { q: "Which used the most energy this week?", options: opts, answer: opts.indexOf(NAMES[top[0].id] || top[0].id), outcome: "6.4",
        why: `The ${(NAMES[top[0].id] || top[0].id).toLowerCase()}: ${top[0].kwh.toFixed(1)} kWh. Cut that first and the bill drops the most.` };
      FRG.Jobs.questionGame($("b-q"), Q, (right) => { FRG.Grades.record("6.4", right ? 1 : 0, 0.5, { job: "power bill", step: "bill" }); P.asked += 1; $("b-act").classList.remove("hidden"); }, false, s.dayCount);
    }
  }
  function shuffle(a, seed) { const r = a.slice(); let x = seed * 9301 + 49297; for (let i = r.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor((x / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  // the panel on the back wall: this week so far, and upgrades
  function panel() {
    const P = power(), s = st();
    if (P.bill) return showBill(panel);
    const rows = devices().map((d) => `<tr><td>${esc(d.name)}</td><td>${d.w.toLocaleString()} W</td><td>${d.h.toFixed(1)} h</td><td>${(d.w * d.h / 1000).toFixed(1)} kWh</td></tr>`).join("");
    const so = Object.values(P.week).reduce((a, b) => a + b, 0);
    G().openModal("Electrical panel", `
      <p>Each day the shop is open 8 to 5. Here's what one day uses:</p>
      <table class="bill"><tr><th>Device</th><th>Power</th><th>Runs</th><th>Energy</th></tr>${rows}</table>
      <p class="item-meta">Watts x hours = watt-hours. 1,000 watt-hours = 1 kWh. This week so far: <b>${so.toFixed(1)} kWh</b> (day ${P.days} of 7).</p>
      <h3 class="set-h">Upgrades</h3>
      <div class="shop-row"><div><b>LED shop lights</b><div class="item-meta">${P.led ? "Done. Same light, much less power." : "8 lights, 18 W each instead of 150 W."}</div></div>${P.led ? "" : `<button class="btn btn-sm" id="u-led" ${s.cash < 48 ? "disabled" : ""}>$48</button>`}</div>
      <div class="shop-row"><div><b>Weatherstrip the bay doors</b><div class="item-meta">${P.strip ? "Done. The heater runs less." : "Stops cold drafts, so the heater runs less."}</div></div>${P.strip ? "" : `<button class="btn btn-sm" id="u-strip" ${s.cash < 20 ? "disabled" : ""}>$20</button>`}</div>
      <div class="shop-row"><div><b>Air leak</b><div class="item-meta">${P.leak ? "The compressor kicks on even when nobody's using air. Check it at the compressor." : "Fixed. The compressor only runs when you use air."}</div></div></div>
      <div id="u-q"></div>
      <div class="dialog-actions" id="u-act"><button class="btn btn-primary" id="u-ok">Close</button></div>`);
    $("u-ok").onclick = G().closeModal;
    if ($("u-led")) $("u-led").onclick = () => {
      if (s.cash < 48) return;
      $("u-act").classList.add("hidden");
      FRG.Jobs.questionGame($("u-q"), { q: "The old 150 W lights get hot to touch. Where does most of their energy go?", options: ["Heat", "Light", "Sound"], answer: 0, outcome: "4.5",
        why: "Old bulbs turn most of their electrical energy into heat, not light. LEDs turn more of it into light, so they need far less power." }, (right) => {
        FRG.Grades.record("4.5", right ? 1 : 0, 0.5, { job: "shop power", step: "led" });
        s.cash -= 48; P.led = true;
        const save = (1200 - 144) * OPEN_H * 7 / 1000;
        if (FRG.Audio) FRG.Audio.sfx("coin");
        G().toast(`LED lights in. They save about ${save.toFixed(0)} kWh a week (${money(save * PRICE)}).`, "good");
        panel();
      }, false, s.dayCount);
    };
    if ($("u-strip")) $("u-strip").onclick = () => {
      if (s.cash < 20) return;
      s.cash -= 20; P.strip = true;
      if (FRG.Audio) FRG.Audio.sfx("coin");
      FRG.Grades.record("6.4", 1, 0.25, { job: "shop power", step: "weatherstrip" });
      G().toast("Weatherstrip on. Less heat leaks out under the doors.", "good"); panel();
    };
  }

  /* ------------------------------------------------------------------ the compressor: daily drain, the air leak */
  function compressor() {
    const P = power(), s = st();
    const drained = P.drained === s.dayCount;
    G().openModal("Air compressor", `
      <p>It squeezes air into the tank. The air tools, the tire pump and the lift all run on it.</p>
      <div class="pick-list">
        <button class="pick" id="k-drain" ${drained ? "disabled" : ""}>${drained ? "Tank drained today" : "Drain the water from the tank (daily)"}</button>
        ${P.leak ? `<button class="pick" id="k-leak">Find the air leak</button>` : ""}
      </div>
      <p class="wo-feedback" id="k-fb"></p>
      <div class="dialog-actions"><button class="btn btn-primary" id="k-ok">Done</button></div>`);
    $("k-ok").onclick = G().closeModal;
    if ($("k-drain")) $("k-drain").onclick = () => {
      if (drained) return;
      const first = !P.drained;
      P.drained = s.dayCount; G().addMinutes(2);
      if (FRG.Audio) FRG.Audio.sfx("click");
      $("k-drain").disabled = true; $("k-drain").textContent = "Tank drained today";
      $("k-fb").className = "wo-feedback good";
      $("k-fb").textContent = first ? "You open the valve under the tank. Rusty water spits out, then air. Squeezed air can't hold its water, so it drips into the tank. Drain it every day, or the tank rusts from the inside." : "A little water spits out. Done.";
    };
    if ($("k-leak")) $("k-leak").onclick = leakHunt;
  }
  function leakHunt() {
    const P = power();
    const SPOTS = [["hose", "The hose reel", "No bubbles."], ["coupler", "The quick coupler on the hose", "Bubbles foam up around it. Air is leaking here."], ["valve", "The drain valve under the tank", "No bubbles. It's closed tight."], ["gauge", "The pressure gauge fitting", "No bubbles."]];
    const tried = [];
    const render = (fb, cls) => {
      G().openModal("Find the air leak", `
        <p>With the tank full and nobody using air, the compressor still kicks on every few minutes. Air is getting out somewhere.</p>
        <p>Brush soapy water on a fitting. Leaking air blows bubbles.</p>
        <div class="tool-tray">${SPOTS.map(([id, n]) => `<button class="chip ${tried.includes(id) ? "on" : ""}" data-l="${id}">${esc(n)}</button>`).join("")}</div>
        ${tried.length ? `<ul class="test-log">${tried.map((id) => { const S = SPOTS.find((x) => x[0] === id); return `<li><b>${esc(S[1])}:</b> ${esc(S[2])}</li>`; }).join("")}</ul>` : ""}
        ${tried.includes("coupler") ? `<div class="dialog-actions"><button class="btn btn-primary" id="l-fix">Replace the coupler's O-ring</button></div>` : ""}
        <p class="wo-feedback ${cls || ""}">${esc(fb || "")}</p>`);
      document.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => { if (!tried.includes(b.dataset.l)) tried.push(b.dataset.l); G().addMinutes(2); render(); }));
      if ($("l-fix")) $("l-fix").onclick = () => {
        P.leak = false; G().addMinutes(10);
        FRG.Grades.record("6.4", tried.length <= 2 ? 1 : 0.8, 0.5, { job: "shop power", step: "air leak" });
        if (FRG.Audio) FRG.Audio.sfx("good");
        G().openModal("Leak fixed", `<p>A new O-ring, and the bubbles stop. Now the compressor only runs when you use air: about 1.2 hours a day down to 0.4.</p>
          <p>That's about ${((1.2 - 0.4) * 1.5 * 7).toFixed(1)} kWh a week saved. A small leak wastes a lot of energy.</p>
          <div class="dialog-actions"><button class="btn btn-primary" id="l-ok">Good</button></div>`);
        $("l-ok").onclick = G().closeModal;
      };
    };
    render();
  }

  /* ------------------------------------------------------------------ waste and recycling */
  const KINDS = {
    oil: { name: "Used oil", unit: "L", bin: "oil", pay: 0.05 },
    gas: { name: "Old gas", unit: "L", bin: "haz", pay: 0 },
    batteries: { name: "Old car batteries", unit: "", bin: "battery", pay: 6 },
    tires: { name: "Old tires", unit: "", bin: "tire", pay: 0 },
    scrap: { name: "Scrap metal parts", unit: "", bin: "scrap", pay: 2 }
  };
  const BINS = [
    ["oil", "Used oil tank"], ["battery", "Battery rack"], ["tire", "Tire pile"], ["scrap", "Scrap metal bin"], ["haz", "Hazardous waste (fuels)"], ["trash", "Garbage"]
  ];
  const WHY = {
    oil: "Used oil goes in the oil tank. It gets cleaned and made into new oil or burned for heat.",
    gas: "Old gas is a hazardous waste. It goes to the hazardous waste depot, never down a drain.",
    batteries: "Batteries go on the rack. The lead and plastic become new batteries.",
    tires: "Tires go on the tire pile. They're shredded into mats and play surfaces.",
    scrap: "Steel and iron go in the scrap bin. They get melted into new steel."
  };
  const amount = (k, n) => (KINDS[k].unit ? `${n} ${KINDS[k].unit}` : `${n}`);
  function wasteList() {
    const W = waste();
    return Object.keys(KINDS).filter((k) => (W[k] || 0) > 0);
  }
  function wasteCorner() {
    const W = waste(), list = wasteList();
    G().openModal("Waste corner", `
      <p>Used oil drum, an old battery shelf, and a pile of junk. ${list.length ? "Take it to the salvage yard to be recycled." : "All clear. Nice."}</p>
      ${list.length ? `<ul class="test-log">${list.map((k) => `<li><b>${esc(KINDS[k].name)}:</b> ${amount(k, W[k])}</li>`).join("")}</ul>` : ""}
      <p class="item-meta">Used oil drum: ${W.oil || 0} of 50 L.</p>
      <div class="dialog-actions"><button class="btn btn-primary" id="w-ok">OK</button></div>`);
    $("w-ok").onclick = G().closeModal;
  }
  // at the salvage yard: sort each kind of waste into the right bin
  function recycle(back) {
    const W = waste(), s = st(), list = wasteList();
    if (!list.length) return back && back();
    const bonus = FRG.Cast && FRG.Cast.perk("wade") ? 1.5 : 1;
    let pick = null, firstTry = 0, tries = 0, earned = 0;
    const left = list.slice(), miss = {};
    const render = (fb, cls) => {
      G().openModal("Recycling", `
        <p>Pick something from the garage's waste, then pick the bin it goes in.</p>
        <div class="tool-tray">${left.map((k) => `<button class="chip ${pick === k ? "on" : ""}" data-w="${k}">${esc(KINDS[k].name)} (${amount(k, W[k])})</button>`).join("")}</div>
        <div class="bins">${BINS.map(([id, n]) => `<button class="bin" data-bin="${id}" ${pick ? "" : "disabled"}>${esc(n)}</button>`).join("")}</div>
        <p class="wo-feedback ${cls || ""}">${esc(fb || "")}</p>
        ${earned ? `<p class="item-meta">Wade pays you ${money(earned)} so far.</p>` : ""}`);
      document.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => { pick = b.dataset.w; render(fb, cls); }));
      document.querySelectorAll("[data-bin]").forEach((b) => (b.onclick = () => {
        if (!pick) return;
        const K = KINDS[pick];
        if (b.dataset.bin !== K.bin) {
          miss[pick] = true; tries++;
          if (FRG.Audio) FRG.Audio.sfx("bad");
          return render(b.dataset.bin === "trash" ? `Not in the garbage. ${WHY[pick]}` : `Not that bin. ${WHY[pick]}`, "bad");
        }
        tries++; if (!miss[pick]) firstTry++;
        const pay = Math.round(K.pay * W[pick] * bonus * 100) / 100;
        earned += pay; s.cash = Math.round((s.cash + pay) * 100) / 100;
        const done = pick; W[done] = 0; left.splice(left.indexOf(done), 1); pick = null;
        if (FRG.Audio) FRG.Audio.sfx(pay ? "coin" : "click");
        if (left.length) return render(`Right. ${WHY[done]}`, "good");
        G().addMinutes(20);
        const score = firstTry / list.length;
        FRG.Grades.record("6.6", score, 0.5, { job: "recycling", step: "sort" });
        G().openModal("Recycling", `<p>All sorted. ${WHY[done]}</p>
          <p>Wade pays you <b>${money(earned)}</b>${bonus > 1 ? " (with his extra for sorting it right)" : ""}. Oil and tires don't pay much, but they're not sitting in your garage, or in the ground.</p>
          <div class="dialog-actions"><button class="btn btn-primary" id="r-ok">Good</button></div>`);
        $("r-ok").onclick = () => { G().closeModal(); if (back) back(); G().objectiveChanged(); };
      }));
    };
    render();
  }
  const wasteCount = () => wasteList().length;

  return { addUse, endDay, jobDone, addWaste, billDue, showBill, panel, compressor, wasteCorner, recycle, waste, power, wasteCount, devices, PRICE };
})();
