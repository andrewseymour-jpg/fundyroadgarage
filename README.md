# Fundy Road Garage

A browser game for Nova Scotia's **Energy, Power and Transportation Technology 11**. You inherit an old garage in a small Bay of Fundy town and work your way from helper, through four apprenticeship levels, to Red Seal technician. Along the way you learn how engines, fuel, electrical, braking, steering and drivetrain systems work, at a basic level.

It runs in any modern browser with no install and no build step, and is designed to stay smooth on school Chromebooks.

## Status

**Phase 1 (this version):** the shared engine and an empty, walkable town.

- Sign in with class code, name and a 4-digit PIN; recent logins and "keep me signed in" on shared computers
- Cloud saves (Supabase) with a local fallback, autosave every 30 seconds locally and every 3 minutes to the cloud
- Isometric town: the garage, your house, the diner, the parts store, town hall, fire hall, school, salvage yard and the wharf
- Clock (1 game minute per real second), days, seasons starting in Autumn, daily weather, night lighting
- Settings: graphics mode (Full / Lite / No Effects) and rebindable keys
- Sound effects and generated music

Buildings can't be entered yet. Jobs, diagnosis, the engine rebuild, grading and the teacher dashboard come in later phases (see the design document).

## Playing

Open `index.html`, or host the folder on GitHub Pages.

| Action | Keys |
| --- | --- |
| Walk | W A S D or arrow keys (touch screens get a d-pad) |
| Run | Hold Shift |
| Go in / talk | E or Enter |
| Menu | Esc |
| Mute | M |

## Cloud saves

Saves use the `frg_*` tables and functions in Supabase, kept separate from Blomidon Millworks. To turn them on:

1. Open `sql/supabase-secure.sql`, change the school setup code from `CHANGE-ME`, and run it in the Supabase SQL editor.
2. Optionally run `sql/supabase-daily.sql`.

Until then the game saves on the computer it's played on.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | Page layout, HUD, dialogs, sign-in screen |
| `js/game.js` | Game state, clock, player, menus, sign-in and autosave |
| `js/world.js` | Draws the town (cached ground and sprites, depth sorting, night, rain) and handles collisions |
| `js/town.js` | Town layout: ground tiles, buildings and decoration |
| `js/art.js` | Every building, tree, vehicle and person, drawn in code |
| `js/iso.js` | Isometric projection and drawing helpers |
| `js/settings.js`, `js/audio.js`, `js/music.js` | Settings, sound effects, music |
| `js/cloud-sync.js`, `js/login-memory.js` | Saving and recent logins |
| `tools/perf-test.html` | Chromebook performance test |
