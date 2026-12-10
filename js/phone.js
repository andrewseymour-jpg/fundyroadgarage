window.FRG = window.FRG || {};

/**
 * FRG.Phone: your cell phone. People in town text you about jobs, things to try, and what opens up later.
 * A text pops up at the top right; the Phone button (or P) shows them all, what to do next, what's coming later,
 * and the map arrows switch (FRG.Guide).
 *   update(dt)     every frame while playing (FRG.Game): sends the next text whose `when` is true
 *   open()         the phone
 *   send(id)       send one text now (the tester)
 *   text(from, msg, id)   queue a one-off text (a regular's "my machine is coming in", FRG.Regulars); sent like the others
 *   MSGS           [{ id, from, when(c), text(c) }]   c = { s, J, f, lvl, hr, ... } (see ctx())
 * Saved in state.phone: { got: [[id, day, minute, text, from]], read (how many seen), arrows (false = off), init, queue: [[id, from, text]] }.
 * Names and texts are drafts for the teacher to review.
 */
FRG.Phone = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const P = () => { const s = st(); if (!s.phone || typeof s.phone !== "object") s.phone = {}; const p = s.phone; if (!Array.isArray(p.got)) p.got = []; if (p.read == null) p.read = 0; return p; };
  const key = (id) => (FRG.Settings ? FRG.Settings.keyLabel(id) : id.toUpperCase());

  // who can text you: a colour for the little circle with their first letter
  const WHO = {
    ainsley: { name: "Mr. Ainsley", col: "#5a6b3a" },
    wade: { name: "Wade (salvage)", col: "#8c6a3b" },
    dot: { name: "Dot (Bayside Parts)", col: "#c8553d" },
    ines: { name: "Ines Boudreau", col: "#2f7d6d" },
    chief: { name: "Chief Tobin", col: "#8c2f2f" },
    power: { name: "Fundy Power", col: "#3f6e8c" },
    diner: { name: "Tidewater Diner", col: "#e0a23b" },
    college: { name: "Trades College", col: "#2f4f6e" },
    // the regulars (FRG.Regulars): Cast ids
    doucette: { name: "Remy Doucette", col: "#c9852b" },
    coldwell: { name: "Gail Coldwell", col: "#3d6b3a" },
    pyke: { name: "Jordan Pyke", col: "#8c2f2f" },
    rosie: { name: "Rosie (Tidewater Diner)", col: "#c94f4f" },
    melanson: { name: "Barb Melanson", col: "#2f5d8c" }
  };

  function ctx() {
    const s = st(), J = FRG.Jobs.state(), f = s.flags || {}, S = FRG.Story ? FRG.Story.story() : {};
    return { s, J, f, done: J.done || 0, lvl: s.level || 0, hr: (s.timeMin / 60) % 24, ev: S.ev, map: FRG.Interiors ? FRG.Interiors.outside(s.map) : s.map,
      bike: !!f.bikeBuilt, dirt: !!f.dirtReady, city: FRG.Maps.city.name };
  }
  const raceOpen = (c) => c.lvl >= 2 && !!c.f.classRebuild;
  const evSoon = (id) => !!(FRG.Events && FRG.Events.soon(id));

  // in the order they're checked; one text at a time, a little apart
  const MSGS = [
    { id: "hello", from: "ainsley", when: (c) => c.s.dayCount >= 1, text: () => "Welcome to the garage! The work orders are on the desk inside. Pick a job. I'll help you through it." },
    { id: "arrows", from: "ainsley", when: (c) => c.s.dayCount >= 1, text: () => "Not sure where to go? Follow the orange arrow. It shows your next step." },
    { id: "firstJob", from: "ainsley", when: (c) => c.done >= 1, text: (c) => `Good work on your first job! Finish ${G().jobsToNext()} more and you can take your first training block in ${c.city}.` },
    { id: "bikeFrame", from: "wade", when: (c) => c.done >= 1 && !c.f.bikeFrame, text: () => "Hey, it's Wade at the salvage yard. I've got an old bike frame here. Fix it up and you can ride around town." },
    { id: "park", from: "ainsley", when: (c) => c.s.dayCount >= 2 && c.hr >= 12 && c.hr < 18, text: () => "Take a break now and then. Sit on a bench, kick the ball on the school field, try the swings in the park. Just walk up to things." },
    { id: "diner", from: "diner", when: (c) => c.s.energy < 30, text: () => "Running low? A hot meal gives you energy. We're on Main Street." },
    { id: "library", from: "ainsley", when: (c) => c.done >= 2, text: () => "The library on Main Street has repair manuals. A new one opens each time you do a new kind of job." },
    { id: "book", from: "ainsley", when: (c) => c.done >= 3, text: () => "The library has a collection book now. Every machine, part and fault you find goes in it. Fill a page for a $25 bonus." },
    { id: "waste", from: "wade", when: (c) => c.done >= 2 && FRG.Shop.wasteCount() > 0, text: () => "Old oil, batteries and tires can't go in the trash. Bring them to me. I recycle them." },
    { id: "flip", from: "wade", when: (c) => c.done >= 2 && c.hr >= 17 && c.hr < 23, text: () => "After 5 pm, try fix and flip. Buy a broken machine from me, fix it on your workbench, sell it for more." },
    { id: "bike", from: "ainsley", when: (c) => c.bike, text: () => `The bike's ready! Press ${key("ride")} to get on and off. It stays where you park it.` },
    { id: "loop", from: "ainsley", when: (c) => (c.bike || c.dirt) && (c.hr >= 20 || c.hr < 2), text: () => "The streets are quiet after 8 pm. Ride a lap of town. Start on the road by the garage and try to beat your time." },
    { id: "jumps", from: "wade", when: (c) => c.dirt && c.f.backVisited, text: () => "Some kids built dirt jumps on the logging road and out in the back country. Hit them fast to fly. Land straight or you lose speed. And brake hard on dirt for a big skid!" },
    { id: "block", from: "college", when: (c) => !!c.s.blockDue, text: (c) => `Your training block is ready. Take the bus from Main Street to ${c.city}. Come to the trades college.` },
    { id: "lvl1", from: "ainsley", when: (c) => c.lvl >= 1, text: () => "Apprentice! Next, rebuild the class engine on the small-engine stand. And there's something under the small tarp in bay 2..." },
    { id: "dirt", from: "ainsley", when: (c) => c.dirt, text: () => `The dirt bike runs! Press ${key("moto")}. Ride it up the old logging road at the top of the trunk road. Watch your gas.` },
    { id: "raceTease", from: "dot", when: (c) => c.lvl >= 1 && !raceOpen(c), text: () => "Bayside Parts used to sponsor a race car. Reach Level 2 and rebuild the class engine. Then come see me." },
    { id: "race", from: "dot", when: (c) => raceOpen(c), text: () => "You're ready. I have an offer for you. Come to the parts counter." },
    { id: "evTease", from: "ainsley", when: (c) => c.lvl >= 2, text: () => "Electric cars are coming to town. At Level 3, someone may need your help with one." },
    { id: "evTow", from: "ines", when: (c) => !!c.ev, text: () => "Hi, it's Ines. My electric car is at your garage. It won't even turn on. Can you look at it?" },
    { id: "evSell", from: "ines", when: (c) => c.ev && c.ev.stage === "offer" && !c.ev.owned, text: () => "Thank you! I'm getting a new car. Do you want to buy mine? It's in front of the garage." },
    { id: "evOwn", from: "ainsley", when: (c) => c.ev && c.ev.owned, text: (c) => `Your own car! Take Route 2 to ${c.city}. Keep an eye on the battery.` },
    { id: "storm", from: "chief", when: () => !!(FRG.Storm && FRG.Storm.active()), text: () => "Big storm! The plow won't start and the ambulance is dead. Can you come to the fire hall?" },
    { id: "regulars", from: "ainsley", when: (c) => c.done >= 2, text: () => "Some folks bring the same machine back every year. Read its service history on the work order. It often tells you what's due." },
    { id: "skillWall", from: "ainsley", when: (c) => c.done >= 2, text: () => "See the tool outlines on the pegboard by the compressor? That's the skill wall. Do clean jobs, no hints, and you earn the tools." },
    // shop reputation and upgrades (FRG.Rep, FRG.Upgrades)
    { id: "rep", from: "ainsley", when: (c) => !!c.f.repSeen, text: () => "People talk. Clean jobs with a test first earn the shop stars. See them under your name, top left. More stars, better pay." },
    { id: "plans", from: "ainsley", when: (c) => c.done >= 3, text: () => "See the Shop plans board by my desk? Save your job money for upgrades. Each one helps the shop a little." },
    { id: "special", from: "ainsley", when: () => !!(FRG.Rep && FRG.Rep.stars() >= 4), text: () => "Four stars! Now people ask for you by name. Watch the desk for special requests. They're harder, and they pay more." },
    { id: "skillTool", from: "ainsley", when: () => !!(FRG.Skills && FRG.Skills.any()), text: () => "Your first tool is on the skill wall! Customers hear about it, so they tip a bit more. Look at the wall to see what's next." },
    // the featured job of the day (FRG.Featured): once each morning there is one
    { id: "featured", from: "ainsley", repeat: true, when: (c) => !!(FRG.Featured && FRG.Featured.todayOrder()) && c.hr < 20, text: () => FRG.Featured.phoneText() },
    // the town events (FRG.Events): a tease well ahead, and a text the day before
    { id: "fairTease", from: "rosie", when: (c) => c.done >= 2 && c.lvl < 1, text: () => "The Fall Fair has a small-engine fix-off! Reach Apprentice Level 1 and you can enter. Fairs run in summer and fall." },
    { id: "fairSoon", from: "rosie", when: () => evSoon("fair"), text: () => "The Fall Fair is tomorrow at the ball field! The fix-off, the tractor pull, and my chowder tent. Come early." },
    { id: "lobsterTease", from: "doucette", when: (c) => c.lvl >= 1 && c.lvl < 2, text: () => "Lobster season opens in the fall. Every outboard on the wharf will need a look. Reach Level 2 and I'll call you." },
    { id: "lobsterSoon", from: "doucette", when: () => evSoon("lobster"), text: () => "Season opens the day after tomorrow at dawn. Tomorrow every outboard has to be ready. Come to the wharf in the morning?" },
    { id: "hayTease", from: "coldwell", when: (c) => c.lvl >= 3 && c.lvl < 4, text: () => "When the hay's ready in spring or summer, I'll need a mechanic for a long day. Reach Level 4 and that's you." },
    { id: "haySoon", from: "coldwell", when: () => evSoon("hay"), text: () => "Hay's dry tomorrow and rain's coming after. Big day. Come out to the farm in the morning." },
    { id: "blizzardTease", from: "chief", when: (c) => c.lvl >= 4 && c.lvl < 5, text: () => "Get your Red Seal and I'll call you first when a big storm is coming. Fall and winter are storm season." },
    { id: "blizzardSoon", from: "chief", when: () => evSoon("blizzard"), text: () => "Blizzard warning for tomorrow night. Come by the fire hall in the morning. I have a list." },
    { id: "bill", from: "power", when: () => FRG.Shop.billDue(), repeat: true, text: () => "Your power bill is ready. Pay it from the panel in the garage." }
  ];

  // what's still locked, and how to open it (the phone's "Coming later")
  function later(c) {
    const out = [];
    if (!c.bike) out.push(["Bicycle", c.f.bikeFrame ? "Fix the bike frame on the workbench." : FRG.Jobs.state().done ? "Wade at the salvage yard has an old bike frame." : "Finish a job, then see Wade at the salvage yard."]);
    if (c.lvl < 1) { const n = G().jobsToNext(); out.push(["Training in the city", c.s.blockDue || !n ? "Take the bus to the trades college." : `Finish ${n} more job${n === 1 ? "" : "s"}.`]); }
    if (!c.dirt) out.push(["Dirt bike", c.lvl < 1 ? "Reach Apprentice Level 1." : "Rebuild it in bay 2."]);
    if (!c.f.backVisited) out.push(["The back country", "Ride the dirt bike up the old logging road."]);
    if (!raceOpen(c)) out.push(["Racing", "Reach Level 2 and rebuild the class engine."]);
    if (!(c.ev && c.ev.owned)) out.push(["Electric car", c.lvl < 3 ? "Reach Level 3." : "Help Ines with her car."]);
    if (FRG.Rep && FRG.Rep.stars() < 4) out.push(["Special requests", "Reach 4 stars of reputation. Test before you fix, and don't guess."]);
    if (FRG.Upgrades && FRG.Upgrades.LIST.some((u) => !FRG.Upgrades.has(u.id))) out.push(["Shop upgrades", "Save job money. The Shop plans board is by the desk in the garage."]);
    if (FRG.Skills && FRG.Grades.SYSTEMS.some((y) => FRG.Skills.tier(y.id) < 3)) out.push(["Skill wall tools", "Do clean jobs, no hints. Look at the wall in the garage to see what each tool needs."]);
    if (FRG.Events) FRG.Events.DEFS.forEach((d) => {
      const s = FRG.Events.status(d.id);
      if (s === "done" || s === "today") return;
      const when = d.seasons.join(" or ").toLowerCase().replace("autumn", "fall");
      out.push([d.title, s === "soon" ? "Tomorrow!" : c.lvl < d.level ? `Reach ${G().LEVELS[d.level]}. It happens in ${when}.` : `It happens in ${when}.`]);
    });
    if (c.lvl < 5) out.push(["Red Seal", "Keep working and finish every training block."]);
    return out;
  }

  /* ------------------------------------------------------------------ sending */
  let wait = 4000, popTimer = 0;
  const got = (id) => P().got.some((g) => g[0] === id);
  function deliver(m, c, quiet) {
    const p = P(), s = st();
    p.got.push([m.id, s.dayCount, Math.floor(s.timeMin % 1440), m.text(c), m.from]);
    if (p.got.length > 60) { p.got.splice(0, p.got.length - 60); p.read = Math.min(p.read, p.got.length); }
    if (quiet) { p.read = p.got.length; return; }
    if (FRG.Audio) FRG.Audio.sfx("phone");
    pop(m, p.got[p.got.length - 1][3]);
    badge();
  }
  function update(dt) {
    const p = P();
    // an old save: what already happened goes in quietly, so you don't get a pile of texts at once
    if (!p.init) {
      p.init = 1;
      const c = ctx();
      if (c.done > 0) for (const m of MSGS) if (!m.repeat && m.id !== "storm" && !/Soon$/.test(m.id) && m.when(c)) deliver(m, c, true);
    }
    if ((wait -= dt) > 0) return;
    wait = 1500;
    if (FRG.Race && FRG.Race.active()) return;
    // a queued one-off text (a regular) goes first
    if (Array.isArray(P().queue) && P().queue.length) {
      const [id, from, t] = P().queue.shift();
      deliver({ id, from, text: () => t }, null);
      wait = 25000;
      return;
    }
    const c = ctx();
    for (const m of MSGS) {
      if (m.repeat ? recent(m.id) : got(m.id)) continue;
      if (!m.when(c)) continue;
      deliver(m, c);
      wait = 25000;   // the next one comes a little later
      return;
    }
  }
  // a text that can come again (the power bill): once a day at most, and not while the last one is unread
  const recent = (id) => P().got.some((g) => g[0] === id && g[1] === st().dayCount);

  function badge() {
    const p = P(), n = p.got.length - p.read, b = $("phone-badge");
    if (!b) return;
    b.textContent = n > 9 ? "9+" : String(n);
    b.classList.toggle("hidden", n <= 0);
  }
  function pop(m, text) {
    const el = $("phone-pop"), w = WHO[m.from] || WHO.ainsley;
    if (!el) return;
    el.innerHTML = `<span class="ph-dot" style="background:${w.col}">${esc(w.name[0])}</span><div><b>${esc(w.name)}</b><div>${esc(text)}</div></div>`;
    el.classList.remove("hidden"); el.classList.add("show");
    clearTimeout(popTimer);
    popTimer = setTimeout(() => el.classList.remove("show"), 7000);
  }
  function clock(t) { const h = Math.floor(t / 60) % 24, mm = t % 60; return `${(h % 12) || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; }

  /* ------------------------------------------------------------------ the phone screen */
  function open() {
    const p = P(), c = ctx();
    const unread = p.got.length - p.read;
    const texts = p.got.slice().reverse().map((g, i) => {
      const m = MSGS.find((x) => x.id === g[0]), w = WHO[g[4] || (m ? m.from : "ainsley")] || WHO.ainsley;
      return `<div class="ph-msg${i < unread ? " new" : ""}"><span class="ph-dot" style="background:${w.col}">${esc(w.name[0])}</span>
        <div><div class="ph-head"><b>${esc(w.name)}</b><span class="item-meta">Day ${g[1]}, ${clock(g[2])}</span></div><div>${esc(g[3] || (m ? m.text(c) : ""))}</div></div></div>`;
    }).join("") || `<p class="item-meta">No texts yet.</p>`;
    const soon = later(c).map(([what, how]) => `<li><b>${esc(what)}</b> <span class="tag">Locked</span><br><span class="item-meta">${esc(how)}</span></li>`).join("");
    G().openModal("Phone", `
      <div class="ph-next"><span class="item-meta">Next step</span><div><b>${esc(G().objective())}</b></div></div>
      <h3 class="ph-h">Texts</h3><div class="ph-list">${texts}</div>
      ${soon ? `<h3 class="ph-h">Coming later</h3><ul class="ph-later">${soon}</ul>` : ""}
      <label class="ph-set"><input type="checkbox" id="ph-arrows" ${p.arrows === false ? "" : "checked"}> Show the arrow to my next step</label>`);
    p.read = p.got.length; badge();
    const box = $("ph-arrows");
    if (box) box.onchange = () => { P().arrows = box.checked; };
  }
  function text(from, msg, id) { const p = P(); if (!Array.isArray(p.queue)) p.queue = []; p.queue.push([id || "text", from, msg]); if (p.queue.length > 6) p.queue.shift(); }
  function send(id) { const m = MSGS.find((x) => x.id === id); if (m) { deliver(m, ctx()); } }
  function init() {
    const b = $("btn-phone");
    if (b) b.onclick = () => { const el = $("modal"); if (el && el.classList.contains("hidden")) open(); };
    const el = $("phone-pop");
    if (el) el.onclick = () => { el.classList.remove("show"); const m = $("modal"); if (m && m.classList.contains("hidden")) open(); };
  }
  // after loading a game: the badge, and a short wait before the first text
  function reset() { wait = 4000; badge(); const el = $("phone-pop"); if (el) el.classList.remove("show"); }
  return { update, open, send, text, init, reset, badge, MSGS, WHO, later };
})();
