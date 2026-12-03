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
- Job content lives in `js/jobs-data.js`; the step engine in `js/jobs.js` shouldn't need changes to add a job. Tag every step with an outcome so it counts in `FRG.Grades`.
- Placeholder names (mentor Mr. Ainsley, the city Mercer Falls, customers) and the job content are drafts for the teacher to review.
