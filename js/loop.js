window.FRG = window.FRG || {};

/**
 * FRG.Loop: a lap of town after 8 pm, when the streets are quiet (FRG.Life cuts the traffic). On the bicycle or the
 * dirt bike: start on the trunk road by the garage, ride up to the lane, along it and down the east dirt paths,
 * then back along Shore Road. Either way round. The best lap for each bike is saved.
 *   update(dt, player)   every frame (FRG.Game)
 * Saved in state.loop: { best: { bike, dirt }, laps, told (the day you were told about it) }.
 */
FRG.Loop = (function () {
  const G = () => FRG.Game, st = () => FRG.Game.state;
  // checkpoints around town, in order (tile centres; each is about a road wide)
  const CP = [[12.5, 25], [12.5, 10], [28, 9.5], [44.5, 12], [45, 20.5], [46.5, 28], [40, 35.5], [22, 35.5], [12.5, 33.5]];
  const R = 2.3;
  let run = null, inStart = false;
  const L = () => { const s = st(); if (!s.loop || typeof s.loop !== "object") s.loop = {}; if (!s.loop.best) s.loop.best = {}; return s.loop; };
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const at = (p, i) => Math.hypot(p.x - CP[i][0], p.y - CP[i][1]) < R;
  function update(dt, p) {
    const s = st(), h = (s.timeMin / 60) % 24, late = h >= 20 || h < 2;
    const on = late && s.map === "fundy" && s.riding && (s.ride === "bike" || s.ride === "dirt");
    if (!on) { if (run) { run = null; if (s.map === "fundy") G().toast("Lap stopped."); } inStart = false; return; }
    const l = L();
    if (l.told !== s.dayCount) { l.told = s.dayCount; G().toast("The streets are quiet. Ride a lap of town: start on the road by the garage."); }
    const here = at(p, 0);
    if (run) {
      run.t += dt / 1000;
      if (run.t > 600) { run = null; G().toast("Lap stopped: too long."); return; }
      const next = run.order[run.i];
      if (next === 0 ? here && !inStart : at(p, next)) {
        run.i++;
        if (next === 0) return finish(l, s.ride);
        if (FRG.Audio) FRG.Audio.sfx("click");
        G().toast(`Checkpoint ${run.i} of ${CP.length} · ${fmt(run.t)}`);
      } else if (run.i === 0 && at(p, CP.length - 1)) {
        // going the other way round
        run.order = [CP.length - 1].concat(CP.slice(1, -1).map((_, k) => CP.length - 2 - k), [0]); run.i = 1;
        G().toast(`Checkpoint 1 of ${CP.length} · ${fmt(run.t)}`);
      }
    } else if (here && !inStart) {
      run = { t: 0, i: 0, order: CP.map((_, k) => k + 1).slice(0, -1).concat([0]), ride: s.ride };
      const b = l.best[s.ride];
      G().toast(`Lap started. Through the gears!${b ? ` Best: ${fmt(b)}` : ""}`);
    }
    inStart = here;
  }
  function finish(l, ride) {
    const t = run.t, b = l.best[ride];
    run = null;
    l.laps = (l.laps || 0) + 1;
    if (!b || t < b) { l.best[ride] = Math.round(t * 10) / 10; G().toast(`Lap: ${fmt(t)}. ${b ? "A new best!" : "Your first lap."}`, "good"); }
    else G().toast(`Lap: ${fmt(t)}. Best: ${fmt(b)}.`);
    inStart = true;
  }
  return { update, CP, running: () => !!run };
})();
