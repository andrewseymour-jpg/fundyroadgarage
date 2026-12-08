window.FRG = window.FRG || {};

/**
 * FRG.Cast: the people of Fundy Road. Each has a daily routine (where they stand, by hour and weekday),
 * a few everyday lines, and a short friendship story told in three scenes as you get to know them.
 *
 *   here(mapId)        the people standing on this map right now, as npc entries for FRG.World / FRG.Game
 *   talk(id, back)     talk to someone: an everyday line, or the next scene of their story when it's due
 *   jobDone(custId)    a finished job for someone counts toward the friendship
 *   perk(id)           true once their scene that gives a perk has been seen (parts discount, free coffee...)
 *   hearts(id), list() for the logbook;  weekday()
 *
 * Friendship: talking (once a day) +3, a job for them +8. A heart every 10 points, up to 5.
 * Scenes come at 1, 2 and 3 hearts. Some scenes ask a question, graded like a job's customer question.
 * Saved in state.friends: { id: { pts, day, seen } }.
 * thanks: { eventId: line } is what they say after a town event (FRG.Events): in its payoff scene (thanks(eventId)),
 * and as their everyday line for three days after.
 *
 * Draft content: names, lines and scenes are placeholders for the teacher to review.
 */
FRG.Cast = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const WEEKDAYS = [0, 1, 2, 3, 4], WEEKEND = [5, 6];

  // where: [map, x, y, facing (0-7), from hour, to hour, days?]
  const PEOPLE = {
    rosie: {
      name: "Rosie LeBlanc", role: "Owns the Tidewater Diner",
      look: { skin: "#f2c9a5", hair: "#7a2e1e", shirt: "#c94f4f", pants: "#3a3a3a" },
      where: [["fundy", 16.4, 18.5, 1, 6, 7], ["fundy", 16.4, 18.5, 1, 14, 15], ["in_diner", 10.1, 1.7, 1, 7, 14], ["in_diner", 10.1, 1.7, 1, 15, 20]],
      inside: "the diner",
      lines: [
        "Coffee's on. It's always on.",
        "A coffee and a muffin is about 1,400 kJ. Walking for an hour uses about 1,000.",
        "Fish chowder fixes most things. Not engines, though.",
        "Busy morning. The whole fire crew came in for breakfast.",
        "If you're tired, eat first. Then work. Not the other way round."
      ],
      scenes: [
        { say: "My dad opened this diner in 1971. Your great-uncle fixed the first walk-in cooler we ever had. We paid him in pie for a year." },
        { say: "Come by in the morning. Your first coffee of the day is on me.", perk: "A free coffee at the diner every morning." },
        { say: "Some days I think about selling. Then the regulars come in, and I don't. A town needs a place to sit down together.",
          q: { q: "Rosie's walk-in cooler stops getting cold. Which trade fixes it?", options: ["Refrigeration and air conditioning mechanic", "Plumber", "Carpenter"], answer: 0, outcome: "7.1",
            why: "Refrigeration mechanics fix coolers, freezers, heat pumps and air conditioners. It's a Red Seal trade." } }
      ],
      thanks: { fair: "Four hundred bowls of chowder, and the power never cut out once. You saved my fair.", blizzard: "The fire hall crew ate breakfast here this morning, warm and dry. Coffee is on me." }
    },
    dot: {
      name: "Dot Fraser", role: "Runs Bayside Parts & Supply",
      look: { skin: "#e8b48a", hair: "#d9d4c8", shirt: "#2f6b5a", pants: "#3a3a3a" },
      where: [["fundy", 22.6, 18.5, 1, 8, 9], ["fundy", 22.6, 18.5, 1, 17, 18], ["in_parts", 9.7, 3.4, 1, 9, 17]],
      inside: "the parts store",
      lines: [
        "Need a part? I've probably got it. If not, I can get it by Thursday.",
        "A spark plug is just a gap for a spark to jump. That's the whole job.",
        "The customer pays for the parts, plus a bit for your time getting them.",
        "Chain oil on a chain, not motor oil. Motor oil flings right off.",
        "Brake pads have a little metal tab. When the pad gets thin, it squeals to warn you."
      ],
      scenes: [
        { say: "Your great-uncle ran an account here for forty years. Never missed a payment. Not once." },
        { say: "Folks drive out to the highway store, then come back here when they need the right part. You're a regular now. Ten percent off parts for you.", perk: "10% off parts at Bayside Parts." },
        { say: "I started on this counter at sixteen. Now I order parts for half the garages on the shore. You have to know how everything fits together.",
          q: { q: "Dot finds and orders the right part for each machine. What is her trade called?", options: ["Partsperson", "Machinist", "Engineer"], answer: 0, outcome: "7.1",
            why: "A partsperson knows which part fits which machine, and keeps the shelves stocked. It's a Red Seal trade." } }
      ],
      thanks: { fair: "I was a fix-off judge for years. Fastest hands I've seen in a long time.", lobster: "Every fisher on the shore was in for parts today. They all said your name." }
    },
    wade: {
      name: "Wade Comeau", role: "Salvage yard and tow truck",
      look: { skin: "#c98e62", hair: "#3b2618", shirt: "#6b5a48", pants: "#2a3440", hat: "#c8553d" },
      where: [["fundy", 39.4, 26.3, 1, 8, 17]],
      lines: [
        "Old oil, old batteries, old tires. Bring them here. Don't dump them.",
        "One litre of used oil can spoil a million litres of water. That's why it comes here.",
        "A car battery is mostly lead and acid. Nearly all of it gets made into new batteries.",
        "The tow truck has a winch: a small motor and a big drum. Slow, but it can pull a truck out of a ditch.",
        "Wrecks are full of good parts. The trick is knowing which ones."
      ],
      scenes: [
        { say: "People think a salvage yard is a dump. It's not. Almost every part of a car gets used again: the metal, the battery, the oil, even the tires." },
        { say: "You bring your waste here sorted right, and I'll pay you more for it. Saves me the work.", perk: "More money for recycling at the salvage yard." },
        { say: "Last winter I towed nine cars out of the ditch on the highway hill. Most had bald tires.",
          q: { q: "The garage has a pile of old tires. Where should they go?", options: ["To a tire recycler, to be made into mats and play surfaces", "In the garbage", "Burn them out back"], answer: 0, outcome: "6.6",
            why: "Nova Scotia recycles old tires. They're shredded and made into things like mats and play surfaces. Burning them makes toxic smoke." } }
      ],
      thanks: { blizzard: "No cars in the ditch last night. Plowed roads, slow drivers. A quiet night for a tow truck." }
    },
    coldwell: {
      name: "Gail Coldwell", role: "Dairy farmer",
      look: { skin: "#e8b48a", hair: "#9a4a22", shirt: "#3d6b3a", pants: "#4a5a6a", hat: "#2f5d8c" },
      where: [["farm", 17.5, 9.6, 1, 6, 19], ["fundy", 40.6, 18.6, 1, 10, 12, [6]]],
      lines: [
        "Cows don't take days off, so I don't either.",
        "Sixty cows, milked twice a day. The milking machine runs on a vacuum pump.",
        "The tractor's a diesel. No spark plug. It squeezes the air so hard that the fuel lights by itself.",
        "The log splitter is hydraulics: a small pump makes a big push.",
        "Mud season's coming. Everything I own will be red with Fundy mud."
      ],
      scenes: [
        { say: "My grandmother started this farm with four cows and a horse. Now the barn has a computer that tracks every cow's milk." },
        { say: "Take a few apples from the orchard whenever you come by. You look like you skip lunch.", perk: "Apples at the farm: a little energy once a day." },
        { say: "This farm has more engines than your garage: the tractor, the milk pump, the generator, the water pump, the log splitter.",
          q: { q: "Which of these on a farm usually runs on a small gas engine?", options: ["The log splitter", "The barn roof", "The silo"], answer: 0, outcome: "3.2",
            why: "Log splitters, water pumps and generators often run on small engines, like the one you rebuilt." } }
      ],
      thanks: { fair: "Grandpa's tractor pulled farther than it has in years. And nobody flipped over.", hay: "That hay feeds sixty cows all winter. You made it happen before the rain." }
    },
    doucette: {
      name: "Remy Doucette", role: "Lobster fisher",
      look: { skin: "#c98e62", hair: "#1c1a1a", shirt: "#c9852b", pants: "#2a3440", hat: "#c8553d" },
      where: [["fundy", 30.5, 39.6, 2, 5, 13], ["fundy", 27.6, 38.4, 1, 13, 18]],
      lines: [
        "Up at four, home by one. That's fishing.",
        "My boat has a diesel. Big, slow, and it never quits.",
        "The tide here goes up and down about twelve metres. Tie your boat with a long rope.",
        "Lobster season opens late in the fall. Cold work.",
        "Salt water eats everything. Rinse your engine with fresh water."
      ],
      scenes: [
        { say: "My father fished out of this wharf, and his father too. The boats changed. The tides didn't." },
        { say: "My little outboard is a two-stroke. The oil goes right in the gas. Your dirt bike is a four-stroke: it keeps its oil in the bottom.",
          q: { q: "What's different about a two-stroke engine?", options: ["Its oil is mixed into the gas", "It has no spark plug", "It runs on diesel"], answer: 0, outcome: "3.12",
            why: "A two-stroke gets its oil from the gas mix and fires every turn. A four-stroke keeps its oil in the crankcase." } },
        { say: "Boat mechanics are always short-handed on this shore. Every spring, every engine on the wharf needs work. Think about it." }
      ],
      thanks: { lobster: "Every trap went in the water on time. Setting Day is the most important day of my year. Thank you." }
    },
    pyke: {
      name: "Jordan Pyke", role: "Has a first car",
      look: { skin: "#f2c9a5", hair: "#c9a24e", shirt: "#8c2f2f", pants: "#4a5a6a" },
      where: [["fundy", 16.2, 27.6, 1, 8, 15, WEEKDAYS], ["fundy", 8.6, 7.6, 1, 15, 20, WEEKDAYS], ["fundy", 7.6, 12.6, 1, 10, 18, WEEKEND]],
      lines: [
        "My car is older than me. It has character.",
        "Gas is so expensive. I try to drive less.",
        "My mom says check the oil every time I fill up. I mostly remember.",
        "I'm saving for winter tires. They cost a lot.",
        "Is it bad if the check-engine light is on? Asking for a friend."
      ],
      scenes: [
        { say: "I bought my car with two summers of raking blueberries. It's not pretty, but it's mine." },
        { say: "I tried your tips: tires pumped up, junk out of the trunk, easy on the gas. I'm getting way more kilometres out of a tank!",
          q: { q: "Which saves the most gas?", options: ["Speeding up gently and keeping the tires full", "Warming the car up for 20 minutes", "Driving with a full trunk"], answer: 0, outcome: "6.4",
            why: "Hard starts and soft tires waste fuel. Extra weight does too. A modern car only needs a minute to warm up." } },
        { say: "I'm thinking about a trade after school. Like you. You learn on the job and get paid while you train. That's not weird, right?" }
      ],
      thanks: { hay: "I stacked bales all day. My arms are dead. Best summer job ever." }
    },
    melanson: {
      name: "Barb Melanson", role: "School bus driver",
      look: { skin: "#e8b48a", hair: "#8a8a8a", shirt: "#2f5d8c", pants: "#3a3a3a" },
      where: [["fundy", 22.5, 25.4, 1, 7, 9, WEEKDAYS], ["fundy", 22.5, 25.4, 1, 14, 16, WEEKDAYS], ["fundy", 34.8, 27.4, 1, 10, 16, [5]]],
      lines: [
        "Forty-two kids, one bus, zero excuses.",
        "The bus is a diesel. I walk around it every morning: lights, tires, brakes.",
        "The bus has air brakes. If the air leaks out, the brakes go ON, not off. Smart.",
        "Snow days are the best and worst days.",
        "Twenty years on this route. Same potholes."
      ],
      scenes: [
        { say: "Every morning I check the bus before a single kid gets on. Lights, tires, mirrors, brakes. Ten minutes. It saves lives." },
        { say: "A bus burns more fuel than a car. But it carries forty kids.",
          q: { q: "Forty kids ride one bus instead of twenty cars. What happens to the fuel used for each kid?", options: ["It goes way down", "It stays the same", "It goes up"], answer: 0, outcome: "6.4",
            why: "One bus uses more fuel than one car, but much less than twenty cars. Sharing a ride saves energy." } },
        { say: "Council might hire one shop to look after the bus, the plow and the fire truck. Keep doing good work. People notice." }
      ],
      thanks: { blizzard: "I drove the plow at 4 AM. That blade went up and down like butter. School opens tomorrow." }
    },
    hiltz: {
      name: "Stu Hiltz", role: "Retired stock-car racer",
      look: { skin: "#f2c9a5", hair: "#8a8a8a", shirt: "#3a3a42", pants: "#5a4a36", hat: "#e0b23b" },
      where: [["speedway", 30.2, 39.4, 1, 10, 17, [5, 6]], ["fundy", 18.5, 18.5, 1, 9, 12, [0, 1, 2, 3, 4]], ["fundy", 10.3, 25.6, 3, 14, 17, [0, 1, 2, 3, 4]]],
      lines: [
        "In my day we raced on dirt, and we liked it.",
        "Low gear to pull, high gear to fly. That's all you need to know about gears.",
        "Torque gets you moving. Horsepower keeps you going.",
        "Never trust a car that's too clean.",
        "I won the Fundy 100 in 1987. Ask me about it. Actually, don't. I'll tell you anyway.",
        "Weekends, you'll find me at the speedway. Somebody has to tell those kids they're braking too late."
      ],
      scenes: [
        { say: "Raced stock cars for twenty years. Crashed eleven of them. Your great-uncle rebuilt every one." },
        { say: "Out of a slow corner, you want a low gear. The small gear turns the big one: slower, but more push.",
          q: { q: "Coming out of a slow corner, a racer wants the most push. Which gear?", options: ["A low gear", "A high gear", "Neutral"], answer: 0, outcome: "3.4",
            why: "A low gear trades speed for torque, so the car pulls hard from slow. High gears are for top speed." } },
        { say: "A friend of mine runs a speedway in the city. Always looking for young people who can fix a car and drive it. Keep that in mind." }
      ],
      thanks: { fair: "Low gear, chain on the drawbar. That's how we pulled in the old days too." }
    },
    tobin: {
      name: "Chief Laura Tobin", role: "Fire chief and council chair",
      look: { skin: "#7a4a2c", hair: "#1c1a1a", shirt: "#8c2f2f", pants: "#2a3440" },
      where: [["fundy", 34.4, 18.5, 1, 8, 17], ["fundy", 30.8, 18.5, 1, 18, 20, [1]]],
      lines: [
        "The pumper truck has to start on the first try. Every time.",
        "We test the truck's pump every Monday.",
        "Council meets Tuesday nights. Bring a coffee. It runs long.",
        "A fire needs heat, fuel and oxygen. Take one away, and it goes out.",
        "Volunteers run this department. Most of them have day jobs."
      ],
      scenes: [
        { say: "Most of my crew are volunteers: a farmer, two fishers, a teacher. When the pager goes off, they drop everything." },
        { say: "The fire pump runs off the truck's engine. The engine turns the pump, and the pump moves the water.",
          q: { q: "The truck's engine turns the water pump. What does the pump do with that energy?", options: ["Moves water, under pressure", "Heats the cab", "Charges the radio"], answer: 0, outcome: "5.2",
            why: "The engine spins the pump, and the pump pushes water through the hose. The energy goes where it's needed." } },
        { say: "The quick-lube chain at the highway wants the town's fleet work. I'd rather keep it here. Show me what you can do, and I'll speak up at council." }
      ],
      thanks: { blizzard: "This time we were ready. The whole town saw it. I'm putting up a banner." }
    }
  };
  const PERK_SCENE = 2;   // the second scene gives the perk (where there is one)

  /* ------------------------------------------------------------------ friendship */
  const friends = () => st().friends || (st().friends = {});
  const rec = (id) => friends()[id] || (friends()[id] = { pts: 0, day: 0, seen: 0 });
  const hearts = (id) => Math.min(5, Math.floor(rec(id).pts / 10));
  const perk = (id) => !!st().friends && !!st().friends[id] && st().friends[id].seen >= PERK_SCENE && !!PEOPLE[id].scenes[PERK_SCENE - 1].perk;
  const weekday = () => (st().dayCount - 1) % 7;
  function add(id, n) {
    if (!PEOPLE[id]) return;
    const r = rec(id), before = hearts(id);
    r.pts = Math.min(50, r.pts + n);
    if (hearts(id) > before) G().toast(`You and ${PEOPLE[id].name} are getting to know each other.`, "good");
  }
  function jobDone(custId) { if (PEOPLE[custId]) add(custId, 8); }

  const pips = (n) => `<span class="pips" title="${n} of 5">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;

  function talk(id, back) {
    const P = PEOPLE[id], r = rec(id), s = st();
    if (!P) return;
    const first = !r.met;
    r.met = true;
    if (r.day !== s.dayCount) { r.day = s.dayCount; add(id, 3); }
    const due = r.seen < 3 && hearts(id) >= r.seen + 1 ? P.scenes[r.seen] : null;
    const done = () => { G().closeModal(); if (back) back(); G().objectiveChanged(); };
    const head = `<p class="cast-who">${esc(P.role)} ${pips(hearts(id))}</p>`;
    if (!due) {
      const fresh = recentEvent(P);
      const line = first ? `Hi. I'm ${P.name.replace(/^Chief /, "")}. You must be the one who opened up the old garage.` : fresh || P.lines[(s.dayCount * 7 + id.length * 3) % P.lines.length];
      G().openModal(P.name, `${head}<p class="wo-quote big">"${esc(line)}"</p>
        <div class="dialog-actions"><button class="btn btn-primary" id="c-ok">${back ? "Back" : "Bye"}</button></div>`);
      $("c-ok").onclick = done; $("c-ok").focus();
      return;
    }
    r.seen += 1;
    G().addMinutes(10);
    if (FRG.Audio) FRG.Audio.sfx("heart");
    G().openModal(P.name, `${head}<p class="wo-quote big">"${esc(due.say)}"</p>
      ${due.perk ? `<p class="perk"><b>New:</b> ${esc(due.perk)}</p>` : ""}
      <div id="c-q"></div>
      <div class="dialog-actions" id="c-act"><button class="btn btn-primary" id="c-ok">${back ? "Back" : "Bye"}</button></div>`);
    $("c-ok").onclick = done;
    if (due.q) {
      $("c-act").classList.add("hidden");
      FRG.Jobs.questionGame($("c-q"), due.q, (right) => {
        FRG.Grades.record(due.q.outcome, right ? 1 : 0, 0.5, { job: "talk", step: id });
        done();
      }, false, s.dayCount + r.seen);
    }
  }

  /* ------------------------------------------------------------------ after a town event (FRG.Events) */
  // their thanks for an event finished in the last three days
  function recentEvent(P) {
    if (!P.thanks || !FRG.Events) return "";
    const s = st();
    for (const [evId, line] of Object.entries(P.thanks)) {
      const e = FRG.Events.ev(evId);
      if (e && e.done && s.dayCount - (e.doneDay || 0) <= 3) return line;
    }
    return "";
  }
  // everyone who has something to say about this event, for its payoff
  const thanks = (evId) => Object.values(PEOPLE).filter((P) => P.thanks && P.thanks[evId]).map((P) => ({ name: P.name, line: P.thanks[evId] }));

  /* ------------------------------------------------------------------ where everyone is */
  const cache = {};
  function here(mapId) {
    if (!st() || !st().dayCount) return [];
    const h = ((st().timeMin / 60) % 24), wd = weekday(), out = [];
    for (const [id, P] of Object.entries(PEOPLE)) {
      const i = P.where.findIndex(([m, , , , from, to, days]) => m === mapId && h >= from && h < to && (!days || days.includes(wd)));
      if (i < 0) continue;
      const [, x, y, dir] = P.where[i], k = id + ":" + i;
      out.push(cache[k] || (cache[k] = { id, name: P.name, x, y, dir, look: P.look, cast: true }));
    }
    return out;
  }
  // a key that changes when anyone moves (so the game redraws its cached people)
  const key = (mapId) => here(mapId).map((n) => n.id + n.x + n.y).join("|");

  function list() {
    return Object.entries(PEOPLE).filter(([id]) => st().friends && st().friends[id] && st().friends[id].met)
      .map(([id, P]) => ({ id, name: P.name, role: P.role, hearts: hearts(id), seen: rec(id).seen, perk: perk(id) ? P.scenes[PERK_SCENE - 1].perk : "" }));
  }
  // where to find someone right now, in words (for the logbook)
  function whereNow(id) {
    const P = PEOPLE[id], h = (st().timeMin / 60) % 24, wd = weekday();
    const w = P.where.find(([, , , , from, to, days]) => h >= from && h < to && (!days || days.includes(wd)));
    if (w && FRG.Maps[w[0]] && FRG.Maps[w[0]].inside) return `in ${P.inside || FRG.Maps[w[0]].name}`;
    if (w) return w[0] === "farm" ? "at the farm" : w[0] === "speedway" ? "at the speedway" : "out in town";
    return P.inside ? `in ${P.inside}` : "not around right now";
  }

  return { PEOPLE, DAYS, here, key, talk, jobDone, perk, hearts, list, weekday, whereNow, pips, add, thanks };
})();
