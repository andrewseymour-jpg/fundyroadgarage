window.FRG = window.FRG || {};

/**
 * FRG.Dashboard: the teacher dashboard (teacher.html).
 *
 * Reads every student's save for a class (FRG.CloudSync.fetchClassSaves after teacherLogin) and works out, in the
 * browser, everything the teacher sees:
 *   Class      percent per outcome across the class (weakest first) and per unit
 *   Students   level, hours, last played, tested vs guessed, hint use; click a student for the detail
 *   Write-ups  every 3C write-up and optional note, filterable by outcome and student
 *   Skill wall each student's tier per system (FRG.Grades.skills, the same rule the game uses), in the student list,
 *              the student detail and the class view
 *   Skills     Mr. Ainsley's skills check (FRG.Assess): start, Level 3 and Red Seal scores per area, next to the
 *              student's in-game accuracy in the same areas (student list and detail, gradebook CSV)
 *   Flags      low accuracy, heavy guessing, not playing for 5+ class days, Level 1 rebuild not done
 *   Settings   target level, recent-attempt weight, unit focus, practice blocks, class days off
 *   Export     gradebook CSV and raw events CSV
 * Grades come from FRG.Grades.compute(save.events, settings), so a change to the weighting or target applies to
 * past work too. Old saves without events fall back to the in-game percents.
 */
FRG.Dashboard = (function () {
  const G = FRG.Grades, C = FRG.CloudSync, E = G.EV;
  const LEVELS = ["Helper", "Apprentice Level 1", "Apprentice Level 2", "Apprentice Level 3", "Apprentice Level 4", "Red Seal Technician"];
  const LOW = 50;                 // an outcome under this percent is flagged
  const AWAY_DAYS = 5;            // class days without playing before a flag
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let code = "", mode = "", saves = [], students = [], set = G.settings({}), offDays = [], tab = "class", detail = null;
  const filters = { outcome: "", student: "", notes: false };

  /* ------------------------------------------------------------------ working out each student */
  const dateOf = (ms) => (ms ? G.today(new Date(ms)) : "");
  function classDaysSince(last, today) {
    // class days strictly between the last day played and today: weekdays that aren't days off
    if (!last) return null;
    let n = 0;
    const d = new Date(last + "T12:00:00"), end = new Date(today + "T12:00:00");
    d.setDate(d.getDate() + 1);
    while (d < end && n < 400) {
      const wd = d.getDay(), iso = G.today(d);
      if (wd !== 0 && wd !== 6 && !offDays.includes(iso)) n++;
      d.setDate(d.getDate() + 1);
    }
    return n;
  }
  function analyse(s) {
    const events = Array.isArray(s.events) ? s.events : [];
    let grades;
    if (events.length) grades = G.compute(events, set);
    else {                       // a save from before the dashboard: use the in-game running percents
      grades = {};
      for (const [k, e] of Object.entries(s.evidence || {})) grades[k] = { pct: e.n >= 3 ? Math.round(e.avg * 100) : null, n: e.n, enrich: { pct: null, n: 0 } };
    }
    const outPct = (id) => (grades[id] ? grades[id].pct : null);
    const units = {}; G.UNITS.forEach((u) => (units[u] = G.meanOf(G.OUTCOMES.filter((o) => G.unitOf(o.id) === u).map((o) => outPct(o.id)))));
    const areas = {}; G.AREAS.forEach((a) => (areas[a] = G.meanOf(G.OUTCOMES.filter((o) => o.area === a).map((o) => outPct(o.id)))));
    const play = s.play || {};
    const playDates = Object.keys(play).filter((d) => play[d] >= 30).sort();
    const secs = Object.values(play).reduce((a, b) => a + b, 0);
    const last = playDates[playDates.length - 1] || dateOf(Date.parse(s._updated || "") || s.savedAt || 0);
    const jobs = (s.log || []).filter((l) => l.tpl);
    const guessed = jobs.filter((l) => l.guessed).length;
    const hinted = events.filter((e) => e[E.hinted]).length;
    const f = s.flags || {};
    // the skill wall: from the events, or the tier saved in the game when that is higher (old events are trimmed)
    const sk = G.skills(events, set), kept = s.skills && typeof s.skills === "object" ? s.skills : {};
    const skills = {}; G.SYSTEMS.forEach((y) => { const t = Math.max(sk[y.id].tier, Number(kept[y.id]) || 0); skills[y.id] = Object.assign({}, sk[y.id], { shown: t }); });
    const st = {
      name: s.shopName || "(no name)", save: s, level: s.level || 0, grades, units, areas,
      overall: G.meanOf(G.OUTCOMES.map((o) => outPct(o.id))),
      hours: secs / 3600, hasPlay: secs > 0, last, away: classDaysSince(last, G.today()),
      jobs, guessed, tested: jobs.length - guessed, hinted, events, hintRate: events.length ? hinted / events.length : null,
      rebuild: !!f.classRebuild, play, writeups: jobs.filter((l) => l.note), skills
    };
    st.check = checkOf(s);
    st.flags = flagsFor(st);
    return st;
  }
  // Mr. Ainsley's skills check (FRG.Assess): the starting baseline, then the same questions at Level 3 and Red Seal
  const A = FRG.Assess, CHECKS = ["pre", "mid", "post"];
  function checkOf(s) {
    if (!A) return null;
    const a = s.assess && typeof s.assess === "object" ? s.assess : {}, out = { any: false };
    CHECKS.forEach((k) => {
      const r = a[k] && typeof a[k] === "object" && a[k].ans && typeof a[k].ans === "object" ? a[k] : null;
      out[k] = r ? { score: A.total(r), n: Object.keys(r.ans).filter((id) => A.byId(id)).length, unsure: A.unsure(r), areas: A.scores(r), game: r.game || null, day: r.day, at: String(r.at || "").slice(0, 10) } : null;
      if (r) out.any = true;
    });
    out.now = A.gameScores(s.events);
    return out;
  }
  function checkCell(c) {
    if (!c || !c.any) return `<span class="none">not taken</span>`;
    const parts = CHECKS.map((k) => (c[k] ? `${c[k].score}/${c[k].n}` : "-"));
    const first = c.pre || c.mid, last = c.post || c.mid;
    const gain = first && last && first !== last ? last.score - first.score : null;
    return `${parts.join(" &rarr; ")}${gain == null ? "" : ` <span class="tag ${gain > 0 ? "good" : gain < 0 ? "bad" : ""}">${gain >= 0 ? "+" : ""}${gain}</span>`}`;
  }
  function checkCard(c) {
    if (!A) return "";
    if (!c || !c.any) return `<div class="card"><h2>Skills check</h2><p class="dim">Not taken yet. Mr. Ainsley asks ten questions when a new player starts, then the same ten at Apprentice Level 3 and at Red Seal. Nothing is marked in the game.</p></div>`;
    const cell = (r, id) => (r ? `${r.areas[id].ok}/${r.areas[id].n}` : `<span class="none">-</span>`);
    const game = (g, id) => (g && g[id] && g[id].pct != null ? `${g[id].pct}%` : `<span class="none">-</span>`);
    return `<div class="card"><h2>Skills check</h2><p class="help">Ten questions, two per area, the same each time. Answers are never marked in the game. "In the game" is the student's accuracy on graded answers in that area.</p>
      <div class="scroll"><table><tr><th>Area</th>${CHECKS.map((k) => `<th class="num">${esc(A.KINDS[k])}${c[k] ? `<div class="dim">${esc(c[k].at || "day " + c[k].day)}</div>` : ""}</th>`).join("")}<th class="num">In the game, now</th></tr>
        ${A.AREAS.map((ar) => `<tr><td><b>${esc(ar.name)}</b></td>${CHECKS.map((k) => `<td class="num">${cell(c[k], ar.id)}</td>`).join("")}<td class="num">${game(c.now, ar.id)}</td></tr>`).join("")}
        <tr><td><b>Total right</b></td>${CHECKS.map((k) => `<td class="num"><b>${c[k] ? `${c[k].score}/${c[k].n}` : "-"}</b></td>`).join("")}<td></td></tr>
        <tr><td>"I'm not sure"</td>${CHECKS.map((k) => `<td class="num">${c[k] ? c[k].unsure : "-"}</td>`).join("")}<td></td></tr>
      </table></div></div>`;
  }
  function flagsFor(st) {
    const out = [];
    const low = G.OUTCOMES.filter((o) => st.grades[o.id] && st.grades[o.id].pct != null && st.grades[o.id].pct < LOW);
    if (low.length) out.push({ kind: "low", n: low.length, text: `Low accuracy: ${low.map((o) => `${o.id} (${st.grades[o.id].pct}%)`).join(", ")}` });
    const recent = st.jobs.slice(-10), g = recent.filter((l) => l.guessed).length;
    if (recent.length >= 5 && g / recent.length >= 0.3) out.push({ kind: "guess", text: `Heavy guessing: ${g} of the last ${recent.length} jobs fixed without a test that showed the fault` });
    if (st.away != null && st.away >= AWAY_DAYS) out.push({ kind: "away", text: `Not playing: ${st.away} class days since ${st.last}` });
    if (!st.rebuild && st.level >= 1) out.push({ kind: "rebuild", text: "Level 1 rebuild not done" });
    return out;
  }

  /* ------------------------------------------------------------------ small pieces */
  function pctCell(p, n) {
    if (p == null) return `<span class="none">${n ? `not enough (${n})` : "none yet"}</span>`;
    const cls = p < LOW ? "low" : p < 70 ? "mid" : "";
    return `<span class="pct"><b>${p}%</b><span class="bar"><i class="${cls}" style="width:${p}%"></i></span></span>`;
  }
  const TIER_SHORT = ["-", "B", "S", "G"];
  const tierTag = (t) => (t ? `<span class="tag tier t${t}">${esc(G.TIERS[t - 1].name)}</span>` : `<span class="none">-</span>`);
  // the student list: one letter per system that has a tier (B, S, G), e.g. "Brakes S"
  const skillTags = (s) => { const on = G.SYSTEMS.filter((y) => s.skills[y.id].shown);
    return on.length ? on.map((y) => `<span class="tag tier t${s.skills[y.id].shown}" title="${esc(y.name)}: ${esc(G.TIERS[s.skills[y.id].shown - 1].name)}">${esc(y.name.split(" ")[0])} ${TIER_SHORT[s.skills[y.id].shown]}</span>`).join("") : `<span class="none">none yet</span>`; };
  const hrs = (h) => (h >= 10 ? h.toFixed(0) : h.toFixed(1)) + " h";
  const lvlName = (n) => LEVELS[n] || "Level " + n;
  const lvlShort = (n) => (n === 0 ? "Helper" : n === 5 ? "Red Seal" : "Level " + n);
  function status(msg, good) { const el = $("dash-status"); el.textContent = msg || ""; el.className = "status" + (good ? " good" : ""); }

  /* ------------------------------------------------------------------ views */
  function viewClass() {
    const N = students.length;
    if (!N) return `<div class="card"><h2>No students yet</h2><p>Students join by typing the class code <b>${esc(code)}</b> on the game's sign-in screen.</p></div>`;
    const avgLevel = students.reduce((a, s) => a + s.level, 0) / N;
    const withHours = students.filter((s) => s.hasPlay);
    const avgHours = withHours.length ? withHours.reduce((a, s) => a + s.hours, 0) / withHours.length : null;
    const flagged = students.filter((s) => s.flags.length).length;
    const ready = students.filter((s) => s.rebuild).length;
    const rows = G.OUTCOMES.map((o) => {
      const have = students.map((s) => s.grades[o.id]).filter((g) => g && g.pct != null);
      const ex = students.map((s) => s.grades[o.id]).filter((g) => g && g.enrich.pct != null);
      return { o, avg: G.meanOf(have.map((g) => g.pct)), n: have.length, ex: G.meanOf(ex.map((g) => g.enrich.pct)), exN: ex.length };
    }).sort((a, b) => (a.avg == null) - (b.avg == null) || (a.avg - b.avg) || a.o.id.localeCompare(b.o.id, undefined, { numeric: true }));
    const weakest = rows.find((r) => r.avg != null);
    const units = G.UNITS.map((u) => ({ u, avg: G.meanOf(students.map((s) => s.units[u])), n: students.filter((s) => s.units[u] != null).length,
      outs: G.OUTCOMES.filter((o) => G.unitOf(o.id) === u).map((o) => o.id).join(", ") }));
    return `
      <div class="stats">
        <div class="stat"><b>${N}</b><span>students</span></div>
        <div class="stat"><b>${avgLevel.toFixed(1)}</b><span>average level (0 Helper, 5 Red Seal)</span></div>
        <div class="stat"><b>${avgHours == null ? "-" : hrs(avgHours)}</b><span>average time played</span></div>
        <div class="stat"><b>${ready} of ${N}</b><span>did the Level 1 rebuild</span></div>
        <div class="stat"><b>${flagged}</b><span>students with flags</span></div>
      </div>
      ${weakest ? `<p class="help">Class average ${weakest.avg}% on ${esc(weakest.o.id)} ${esc(weakest.o.name.toLowerCase())}: the weakest outcome so far.</p>` : ""}
      <div class="card"><h2>By outcome, weakest first</h2>
        <p class="help">The class average counts students with at least 3 attempts. Grades use work up to ${esc(lvlName(set.target))} (the target level); work above it is enrichment.</p>
        <div class="scroll"><table>
          <tr><th>Outcome</th><th>What it covers</th><th>Area</th><th>Class average</th><th class="num">Students graded</th><th>Enrichment</th></tr>
          ${rows.map((r) => `<tr><td><b>${esc(r.o.id)}</b></td><td>${esc(r.o.name)}${r.o.core ? "" : ` <span class="tag">supporting</span>`}</td><td>${esc(r.o.area)}</td>
            <td>${pctCell(r.avg, 0)}</td><td class="num">${r.n} of ${N}</td><td>${r.ex == null ? `<span class="none">-</span>` : `${r.ex}% <span class="dim small">(${r.exN})</span>`}</td></tr>`).join("")}
        </table></div>
      </div>
      <div class="card"><h2>Skill wall</h2>
        <p class="help">Students per tier in each system. A tier needs clean jobs (no hints): Bronze ${G.TIERS[0].n} at ${G.TIERS[0].min}%+, Silver ${G.TIERS[1].n} at ${G.TIERS[1].min}%+, Gold ${G.TIERS[2].n} at ${G.TIERS[2].min}%+.</p>
        <table><tr><th>System</th><th class="num">None</th><th class="num">Bronze</th><th class="num">Silver</th><th class="num">Gold</th></tr>
          ${G.SYSTEMS.map((y) => `<tr><td><b>${esc(y.name)}</b> <span class="dim small">${esc(y.tool)}</span></td>${[0, 1, 2, 3].map((t) => `<td class="num">${students.filter((s) => s.skills[y.id].shown === t).length}</td>`).join("")}</tr>`).join("")}
        </table>
      </div>
      <div class="card"><h2>By unit</h2>
        <p class="help">A student's unit percent is the mean of their outcome percents in that unit.</p>
        <table><tr><th>Unit</th><th>Outcomes</th><th>Class average</th><th class="num">Students graded</th></tr>
          ${units.map((r) => `<tr><td><b>${esc(r.u)}</b></td><td>${esc(r.outs)}</td><td>${pctCell(r.avg, 0)}</td><td class="num">${r.n} of ${N}</td></tr>`).join("")}
        </table>
      </div>`;
  }

  function viewStudents() {
    if (detail) return viewStudent(students.find((s) => s.name === detail));
    if (!students.length) return `<div class="card"><p>No students yet.</p></div>`;
    return `<div class="card"><h2>Students</h2><p class="help">Click a student for their detail.</p><div class="scroll"><table>
      <tr><th>Student</th><th>Level</th><th class="num">Time</th><th>Last played</th><th class="num">Jobs</th><th class="num">Tested / guessed</th><th class="num">Hinted answers</th><th>Overall</th><th>Skills check<div class="dim">start &rarr; L3 &rarr; Red Seal</div></th><th>Skill wall</th><th>Flags</th></tr>
      ${students.map((s) => `<tr class="click" data-st="${esc(s.name)}"><td><b>${esc(s.name)}</b></td><td>${esc(lvlShort(s.level))}</td>
        <td class="num">${s.hasPlay ? hrs(s.hours) : "-"}</td><td>${esc(s.last || "-")}</td><td class="num">${s.jobs.length}</td>
        <td class="num">${s.tested} / ${s.guessed}</td><td class="num">${s.hintRate == null ? "-" : Math.round(s.hintRate * 100) + "%"}</td>
        <td>${pctCell(s.overall, 0)}</td><td>${checkCell(s.check)}</td><td>${skillTags(s)}</td><td>${s.flags.map((f) => `<span class="tag bad">${esc(f.kind === "low" ? `low (${f.n})` : f.kind === "guess" ? "guessing" : f.kind === "away" ? "away" : "rebuild")}</span>`).join("")}</td></tr>`).join("")}
    </table></div></div>`;
  }

  function viewStudent(s) {
    if (!s) { detail = null; return viewStudents(); }
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(G.today(d)); }
    const maxS = Math.max(600, ...days.map((d) => s.play[d] || 0));
    const outRows = G.OUTCOMES.map((o) => { const g = s.grades[o.id] || { pct: null, n: 0, enrich: { pct: null, n: 0 } };
      return `<tr><td><b>${esc(o.id)}</b></td><td>${esc(o.name)}</td><td>${pctCell(g.pct, g.n)}</td><td class="num">${g.n}</td><td>${g.enrich.n ? (g.enrich.pct == null ? `<span class="none">${g.enrich.n} so far</span>` : g.enrich.pct + "%") : `<span class="none">-</span>`}</td></tr>`; }).join("");
    const jobs = s.jobs.slice(-25).reverse();
    return `<button class="btn btn-sm back" id="st-back">All students</button>
      <div class="stats">
        <div class="stat"><b>${esc(s.name)}</b><span>${esc(lvlName(s.level))}</span></div>
        <div class="stat"><b>${s.hasPlay ? hrs(s.hours) : "-"}</b><span>time played${s.last ? `, last ${esc(s.last)}` : ""}</span></div>
        <div class="stat"><b>${s.tested} / ${s.guessed}</b><span>jobs tested, then fixed / guessed</span></div>
        <div class="stat"><b>${s.hintRate == null ? "-" : Math.round(s.hintRate * 100) + "%"}</b><span>answers with a hint (${s.hinted})</span></div>
        <div class="stat"><b>${s.rebuild ? "Done" : "Not yet"}</b><span>Level 1 engine rebuild</span></div>
      </div>
      ${s.flags.length ? `<div class="card"><h2>Flags</h2>${s.flags.map((f) => `<div>${esc(f.text)}</div>`).join("")}</div>` : ""}
      <div class="cols">
        <div class="card"><h2>By outcome</h2><div class="scroll"><table><tr><th>Outcome</th><th></th><th>Grade</th><th class="num">Tries</th><th>Enrichment</th></tr>${outRows}</table></div></div>
        <div>
          <div class="card"><h2>By unit</h2><table><tr><th>Unit</th><th>Grade</th></tr>${G.UNITS.map((u) => `<tr><td>${esc(u)}</td><td>${pctCell(s.units[u], 0)}</td></tr>`).join("")}</table></div>
          <div class="card"><h2>Time played, last 14 days</h2>
            <div class="days">${days.map((d) => `<div title="${esc(d)}: ${Math.round((s.play[d] || 0) / 60)} min" style="height:${Math.round(((s.play[d] || 0) / maxS) * 100)}%"></div>`).join("")}</div>
            <div class="days-labels">${days.map((d) => `<span>${esc(d.slice(8))}</span>`).join("")}</div>
          </div>
        </div>
      </div>
      ${checkCard(s.check)}
      <div class="card"><h2>Skill wall</h2><div class="scroll"><table><tr><th>System</th><th>Tier</th><th class="num">Jobs done</th><th class="num">Clean at 70 / 80 / 90%</th><th>Next tier</th></tr>
        ${G.SYSTEMS.map((y) => { const k = s.skills[y.id], t = k.shown;
          const next = t >= 3 ? "Top tier" : G.skillNext({ next: { left: Math.max(1, G.TIERS[t].n - k.count[t]), min: G.TIERS[t].min } }, y);
          return `<tr><td><b>${esc(y.name)}</b></td><td>${tierTag(t)}</td><td class="num">${k.runs}</td><td class="num">${k.count.join(" / ")}</td><td>${esc(next)}</td></tr>`; }).join("")}
      </table></div></div>
      <div class="card"><h2>Recent jobs</h2>${jobs.length ? `<div class="scroll"><table><tr><th>Date</th><th>Job</th><th>Write-up</th><th class="num">Write-up score</th><th>Diagnosis</th><th class="num">Hints</th></tr>
        ${jobs.map((l) => `<tr><td>${esc(l.rd || "day " + l.d)}</td><td>${esc(l.job)}</td><td>${esc(l.note)}${l.extra ? `<div class="note">"${esc(l.extra)}"</div>` : ""}</td>
          <td class="num">${l.ws == null ? "-" : l.ws + "%"}</td><td>${l.guessed ? `<span class="tag bad">guessed</span>` : `<span class="tag good">tested</span>`}</td><td class="num">${l.hints || 0}</td></tr>`).join("")}</table></div>` : `<p class="dim">No jobs yet.</p>`}</div>`;
  }

  function viewWriteups() {
    const all = [];
    students.forEach((s) => s.writeups.forEach((l) => all.push({ s: s.name, l })));
    const list = all.filter((x) => (!filters.outcome || x.l.out === filters.outcome) && (!filters.student || x.s === filters.student) && (!filters.notes || x.l.extra))
      .sort((a, b) => String(b.l.rd || "").localeCompare(String(a.l.rd || "")) || (b.l.d || 0) - (a.l.d || 0));
    const outs = G.OUTCOMES.filter((o) => all.some((x) => x.l.out === o.id));
    return `<div class="card"><h2>Write-ups</h2>
      <p class="help">Every 3C write-up (cause and correction) and any note the student added. Write-ups from before this version have no outcome, date or score.</p>
      <div class="row">
        <label>Outcome<select id="f-out"><option value="">All outcomes</option>${outs.map((o) => `<option value="${esc(o.id)}" ${filters.outcome === o.id ? "selected" : ""}>${esc(o.id)} ${esc(o.name)}</option>`).join("")}</select></label>
        <label>Student<select id="f-st"><option value="">All students</option>${students.map((s) => `<option ${filters.student === s.name ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
        <label class="check"><input type="checkbox" id="f-notes" ${filters.notes ? "checked" : ""}> Only ones with a note</label>
        <span class="dim">${list.length > 200 ? `newest 200 of ${list.length}` : `${list.length} shown`}</span>
      </div>
      ${list.length ? `<div class="scroll"><table><tr><th>Date</th><th>Student</th><th>Job</th><th>Outcome</th><th>Write-up</th><th class="num">Score</th></tr>
        ${list.slice(0, 200).map((x) => `<tr><td>${esc(x.l.rd || "day " + x.l.d)}</td><td>${esc(x.s)}</td><td>${esc(x.l.job)}</td><td>${esc(x.l.out || "")}</td>
          <td>${esc(x.l.note)}${x.l.extra ? `<div class="note">"${esc(x.l.extra)}"</div>` : ""}</td><td class="num">${x.l.ws == null ? "-" : x.l.ws + "%"}</td></tr>`).join("")}</table></div>` : `<p class="dim">No write-ups match.</p>`}
    </div>`;
  }

  function viewFlags() {
    const kinds = [
      ["low", "Low accuracy on an outcome", `Under ${LOW}% with at least 3 attempts.`],
      ["guess", "Heavy guessing", "3 or more of the last 10 jobs (and at least 30%) fixed without a test that showed the fault."],
      ["away", "Not playing", `${AWAY_DAYS} or more class days (weekdays that aren't days off) since they last played.`],
      ["rebuild", "Level 1 rebuild not done", "At Level 1 or above, but hasn't rebuilt the class engine in the game."]
    ];
    const cards = kinds.map(([k, title, help]) => {
      const who = students.filter((s) => s.flags.some((f) => f.kind === k));
      return `<div class="card"><h2>${esc(title)} <span class="dim small">(${who.length})</span></h2><p class="help">${esc(help)}</p>
        ${who.length ? `<table>${who.map((s) => `<tr class="click" data-st="${esc(s.name)}"><td><b>${esc(s.name)}</b></td><td>${esc(s.flags.find((f) => f.kind === k).text)}</td></tr>`).join("")}</table>` : `<p class="dim">Nobody.</p>`}</div>`;
    }).join("");
    const ready = students.filter((s) => s.rebuild), notYet = students.filter((s) => !s.rebuild);
    return `${cards}<div class="card"><h2>Rebuild pre-lab</h2><p class="help">Who has done the in-game rebuild, before the real engine teardown.</p>
      <div class="cols"><div><h3>Ready (${ready.length})</h3>${ready.map((s) => `<span class="tag good">${esc(s.name)}</span>`).join(" ") || `<span class="dim">Nobody yet.</span>`}</div>
      <div><h3>Not yet (${notYet.length})</h3>${notYet.map((s) => `<span class="tag">${esc(s.name)} <span class="dim">${esc(lvlShort(s.level))}</span></span>`).join(" ") || `<span class="dim">Nobody.</span>`}</div></div></div>`;
  }

  function viewSettings() {
    return `<div class="card"><h2>Grading</h2>
        <label>Target level<select id="s-target">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${set.target === n ? "selected" : ""}>Up to ${esc(lvlName(n))}${n === 2 ? " (default, about 13 hours)" : ""}</option>`).join("")}</select></label>
        <p class="help">Work done at or below this level counts toward grades. Work above it shows as enrichment.</p>
        <label>Recent-attempt weight<select id="s-weight">${[0.4, 0.5, 0.6, 0.7, 0.8].map((w) => `<option value="${w}" ${Math.abs(set.weight - w) < 0.01 ? "selected" : ""}>${Math.round(w * 100)}% new, ${Math.round((1 - w) * 100)}% before${w === 0.6 ? " (default)" : ""}</option>`).join("")}</select></label>
        <p class="help">How much each new attempt counts against everything before it. Higher means improvement shows faster.</p>
      </div>
      <div class="card"><h2>Unit focus</h2><p class="help">Work orders from these areas come up more often, so the game follows your lessons. Leave all unticked for an even mix.</p>
        ${G.AREAS.map((a) => `<label class="check"><input type="checkbox" class="s-focus" value="${esc(a)}" ${set.focus.includes(a) ? "checked" : ""}> ${esc(a)} <span class="dim small">(${esc(G.OUTCOMES.filter((o) => o.area === a).map((o) => o.id).join(", "))})</span></label>`).join("")}
      </div>
      <div class="card"><h2>Training blocks</h2><p class="help">A practice block still moves the student up a level, but its questions don't count toward grades.</p>
        ${[1, 2, 3, 4, 5].map((n) => `<label class="check"><input type="checkbox" class="s-practice" value="${n}" ${set.practice.includes(n) ? "checked" : ""}> The block for ${esc(lvlName(n))} is practice</label>`).join("")}
      </div>
      <div class="card"><h2>Racing</h2><p class="help">Students who reach the speedway post their best lap time. The shared board shows the shop name, class code and lap time from every class that allows it.</p>
        <label class="check"><input type="checkbox" id="s-race" ${set.raceBoard ? "checked" : ""}> Show this class on the shared race board</label>
      </div>
      <div class="card"><h2>Class days off</h2><p class="help">Weekends are always off. Add holidays, storm days and PD days, one date per line (YYYY-MM-DD). Used for the "not playing" flag.</p>
        <textarea id="s-off" rows="5" placeholder="2026-12-21">${esc(offDays.join("\n"))}</textarea>
      </div>
      <button class="btn btn-primary" id="s-save">Save settings</button>
      <p class="help">Students get new settings the next time they sign in.</p>`;
  }

  function viewExport() {
    return `<div class="card"><h2>Gradebook</h2><p class="help">One row per student: level, time, each outcome's percent and each unit's percent (blank means not enough evidence yet). Uses the target level and weight in Settings.</p>
        <button class="btn btn-primary" id="x-grades">Download gradebook CSV</button></div>
      <div class="card"><h2>Raw events</h2><p class="help">Every graded answer: student, date, game day, level, outcome, score, weight, hinted, job, step, and whether it counts toward the grade.</p>
        <button class="btn" id="x-events">Download events CSV</button></div>
      <div class="card"><h2>Write-ups</h2><p class="help">Every job's write-up and note.</p>
        <button class="btn" id="x-writeups">Download write-ups CSV</button></div>
      ${A ? `<div class="card"><h2>Skills check answers</h2><p class="help">Every answer from Mr. Ainsley's skills check: student, which check, question, area, the answer picked, and whether it was right, wrong or "not sure".</p>
        <button class="btn" id="x-checks">Download skills check CSV</button></div>` : ""}`;
  }

  /* ------------------------------------------------------------------ CSV */
  function csvCell(v) {
    let t = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;          // don't let a spreadsheet run a name as a formula
    return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  }
  function download(name, rows) {
    const blob = new Blob(["﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const stamp = () => G.today();
  function gradebookRows() {
    const head = ["Student", "Level", "Hours", "Last played", "Jobs", "Tested", "Guessed", "Overall %"]
      .concat(G.OUTCOMES.map((o) => o.id + " %"), G.UNITS.map((u) => u + " %"), G.SYSTEMS.map((y) => y.name + " tier"),
        A ? CHECKS.map((k) => `Skills check: ${A.KINDS[k]} (of 10)`) : []);
    return [head].concat(students.map((s) => [s.name, lvlName(s.level), s.hasPlay ? s.hours.toFixed(1) : "", s.last || "", s.jobs.length, s.tested, s.guessed, s.overall == null ? "" : s.overall]
      .concat(G.OUTCOMES.map((o) => (s.grades[o.id] && s.grades[o.id].pct != null ? s.grades[o.id].pct : "")), G.UNITS.map((u) => (s.units[u] == null ? "" : s.units[u])), G.SYSTEMS.map((y) => (s.skills[y.id].shown ? G.TIERS[s.skills[y.id].shown - 1].name : "")),
        A ? CHECKS.map((k) => (s.check && s.check[k] ? s.check[k].score : "")) : [])));
  }
  function eventRows() {
    const rows = [["Student", "Date", "Game day", "Level", "Outcome", "Score %", "Weight", "Hinted", "Job", "Step", "Counts"]];
    students.forEach((s) => s.events.forEach((e) => {
      const practice = G.blockLevel(e[E.job]) > 0 && set.practice.includes(G.blockLevel(e[E.job]));
      rows.push([s.name, e[E.date], e[E.day], e[E.level], e[E.outcome], e[E.score], e[E.weight], e[E.hinted] ? "yes" : "no", e[E.job], e[E.step],
        practice ? "practice" : e[E.level] <= set.target ? "grade" : "enrichment"]);
    }));
    return rows;
  }
  function checkRows() {
    const rows = [["Student", "Check", "Date", "Game day", "Level", "Question", "Area", "Outcome", "Answer picked", "Result"]];
    students.forEach((s) => {
      const a = s.save.assess && typeof s.save.assess === "object" ? s.save.assess : {};
      CHECKS.forEach((k) => {
        const r = a[k]; if (!r || !r.ans || typeof r.ans !== "object") return;
        Object.keys(r.ans).forEach((id) => {
          const q = A.byId(id); if (!q) return;
          const p = Number(r.ans[id]);
          rows.push([s.name, A.KINDS[k], String(r.at || "").slice(0, 10), r.day == null ? "" : r.day, r.level == null ? "" : r.level, q.q, A.AREAS.find((x) => x.id === q.area).name, q.out || "",
            p === -1 ? A.NOT_SURE : q.o[p] == null ? "" : q.o[p], p === 0 ? "right" : p === -1 ? "not sure" : "wrong"]);
        });
      });
    });
    return rows;
  }
  function writeupRows() {
    const rows = [["Student", "Date", "Game day", "Level", "Job", "Outcome", "Write-up", "Score %", "Note", "Diagnosis", "Hints"]];
    students.forEach((s) => s.writeups.forEach((l) => rows.push([s.name, l.rd || "", l.d, l.lv == null ? "" : l.lv, l.job, l.out || "", l.note, l.ws == null ? "" : l.ws, l.extra || "", l.guessed ? "guessed" : "tested", l.hints || 0])));
    return rows;
  }

  /* ------------------------------------------------------------------ wiring */
  function render() {
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const nf = students.filter((s) => s.flags.length).length, fb = document.querySelector('#tabs [data-tab="flags"]');
    fb.innerHTML = "Flags" + (nf ? ` <span class="n">${nf}</span>` : "");
    const v = $("view");
    v.innerHTML = tab === "class" ? viewClass() : tab === "students" ? viewStudents() : tab === "writeups" ? viewWriteups()
      : tab === "flags" ? viewFlags() : tab === "settings" ? viewSettings() : viewExport();
    v.querySelectorAll("[data-st]").forEach((r) => (r.onclick = () => { detail = r.dataset.st; tab = "students"; render(); window.scrollTo(0, 0); }));
    if ($("st-back")) $("st-back").onclick = () => { detail = null; render(); };
    if ($("f-out")) $("f-out").onchange = (e) => { filters.outcome = e.target.value; render(); };
    if ($("f-notes")) $("f-notes").onchange = (e) => { filters.notes = e.target.checked; render(); };
    if ($("f-st")) $("f-st").onchange = (e) => { filters.student = e.target.value; render(); };
    if ($("s-save")) $("s-save").onclick = saveSettings;
    if ($("x-grades")) $("x-grades").onclick = () => download(`${code}-gradebook-${stamp()}.csv`, gradebookRows());
    if ($("x-events")) $("x-events").onclick = () => download(`${code}-events-${stamp()}.csv`, eventRows());
    if ($("x-checks")) $("x-checks").onclick = () => download(`${code}-skills-check-${stamp()}.csv`, checkRows());
    if ($("x-writeups")) $("x-writeups").onclick = () => download(`${code}-writeups-${stamp()}.csv`, writeupRows());
  }
  function rebuild() {
    students = saves.map(analyse).sort((a, b) => a.name.localeCompare(b.name));
  }

  async function saveSettings() {
    const next = {
      target: Number($("s-target").value), weight: Number($("s-weight").value),
      focus: [...document.querySelectorAll(".s-focus:checked")].map((x) => x.value),
      practice: [...document.querySelectorAll(".s-practice:checked")].map((x) => Number(x.value)),
      raceBoard: $("s-race").checked
    };
    const raw = $("s-off").value.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
    const bad = raw.filter((x) => !/^\d{4}-\d{2}-\d{2}$/.test(x) || isNaN(Date.parse(x)));
    if (bad.length) { status(`Not a date (use YYYY-MM-DD): ${bad.slice(0, 3).join(", ")}`); return; }
    status("Saving...");
    const r1 = await C.setClassSettings(code, next);
    const r2 = await C.setClassOff(code, [...new Set(raw)].sort());
    if (r1.ok) { set = G.settings(next); }
    if (r2.ok) offDays = r2.off || offDays;
    rebuild(); render();
    if (r1.ok && r2.ok) status(r1.mode === "local" ? "Saved on this computer." : "Saved. Grades on this page now use the new settings.", true);
    else status((r1.error || r2.error) + (r1.ok ? " (Grading settings were saved.)" : ""));
  }

  async function load() {
    status("Loading the class...");
    const [r, info] = await Promise.all([C.fetchClassSaves(code), C.classInfo(code)]);
    saves = r.saves || []; mode = r.mode;
    set = G.settings(info.settings || {}); offDays = info.off || [];
    $("mode-badge").textContent = mode === "cloud" ? "cloud saves" : "this computer only";
    $("mode-badge").className = "badge" + (mode === "cloud" ? "" : " local");
    rebuild(); render();
    status(r.warning ? "Showing saves on this computer only: " + r.warning : `${saves.length} student${saves.length === 1 ? "" : "s"} loaded.`, !r.warning);
  }

  async function signIn() {
    const c = $("t-code").value.trim().toUpperCase(), pin = $("t-pin").value, setup = $("t-setup").value;
    const out = $("signin-status");
    if (!c) { out.textContent = "Enter the class code."; return; }
    out.className = "status"; out.textContent = "Signing in...";
    $("btn-signin").disabled = true;
    const r = await C.teacherLogin(c, pin, setup);
    $("btn-signin").disabled = false;
    if (!r.ok) { out.textContent = r.error; if (r.needSetupCode) $("setup-row").classList.remove("hidden"); return; }
    code = c; $("t-pin").value = ""; $("t-setup").value = "";
    try { sessionStorage.setItem("frg_teacher_code", c); } catch (e) {}
    $("signin").classList.add("hidden"); $("dash").classList.remove("hidden"); $("top-right").classList.remove("hidden");
    $("class-label").textContent = "Class " + c;
    tab = "class"; detail = null;
    if (r.created) status("New class created.", true);
    await load();
  }

  function init() {
    try { const c = sessionStorage.getItem("frg_teacher_code"); if (c) $("t-code").value = c; } catch (e) {}
    $("btn-signin").onclick = signIn;
    ["t-code", "t-pin", "t-setup"].forEach((id) => $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") signIn(); }));
    document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; detail = null; status(""); render(); }));
    $("btn-refresh").onclick = load;
    $("btn-signout").onclick = () => location.reload();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  return { analyse, classDaysSince, gradebookRows, eventRows, _state: () => ({ students, set, offDays, mode }) };
})();
