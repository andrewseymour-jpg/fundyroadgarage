# Fundy Road Garage: notes for working on the code

- Plain JavaScript, no build step, no dependencies. Every file adds to the global `window.FRG` namespace and is loaded in order by `index.html`.
- When you change a file, bump its `?v=` number in `index.html` so school browsers don't use a stale copy.
- Players are students with low reading levels: keep in-game text short and plain. No emoji in the UI.
- Art is drawn in code (no image files). No pixel art: isometric for the world, blueprint style for teaching moments.
- Performance matters (school Chromebooks): the canvas is drawn at 540 px tall and scaled by CSS. Draw objects once into cached sprites (`FRG.Iso.sprite`) and copy them each frame; don't draw shapes per frame.
- Isometric coordinates: tiles, x runs down-right and y down-left on screen. `FRG.Iso.toScreen(x, y)`.
- Saves: `FRG.CloudSync` (Supabase `frg_*` functions, local fallback under `frg_save_v1_`). Anything added to `FRG.Game.state` is saved; give new fields a default in `freshState()` so old saves still load.
- Test with Playwright: start a new game, walk, check the console for errors, and take screenshots.
- Maps: one map is loaded at a time (`FRG.World.load(id)`), each defined in its own `js/map-*.js` file as `FRG.Maps[id]`. Move between them with `FRG.Game.goMap(id, [x, y])`.
- Characters are jointed figures in `js/people.js` (walk cycle tied to distance, so feet don't slide). Moving town life (walkers, cars, gulls, smoke) is `js/life.js`, set up by a map's `life` field.
- Repairs are hands-on scenes in `js/workshop.js` (steps are a tool plus a part, in a safe order); a job's repair names its scene. Tests can have a `read` picture so students judge the result themselves: don't let a picture or result text give the answer away.
- Job content lives in `js/jobs-data.js`; the step engine in `js/jobs.js` shouldn't need changes to add a job. Tag every step with an outcome so it counts in `FRG.Grades`.
- Placeholder names (mentor Mr. Ainsley, the city Mercer Falls, customers) and the job content are drafts for the teacher to review.
- Engine rebuilds are `FRG.Rebuild.open(engineId, ...)` in `js/rebuild.js` (parts, what must come off first, specs per engine in `ENGINES`). Progress is saved in `state.flags.rebuild`.
- The dirt bike: `state.ride === "dirt"` with `state.fuel` (litres). Back-country breakdowns are in `js/trail.js` (`FAULTS`).
- Townsfolk are `FRG.Cast` in `js/cast.js`: each has `where` (map, x, y, facing, from hour, to hour, weekdays), lines and three scenes. Check new spots aren't blocked at any hour. Friendship is saved in `state.friends`.
- Running the shop is `FRG.Shop` in `js/shop.js`: power (watts x hours, a bill every 7 days) in `state.power`, waste in `state.waste`. A job's `waste` field (template or variant) adds to the waste corner.
