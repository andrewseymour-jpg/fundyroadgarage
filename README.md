# Fundy Road Garage

A browser game for Nova Scotia's **Energy, Power and Transportation Technology 11**. You inherit an old garage in a small Bay of Fundy town and work your way from helper, through four apprenticeship levels, to Red Seal technician. Along the way you learn how engines, fuel, electrical, braking, steering and drivetrain systems work, at a basic level.

It runs in any modern browser with no install and no build step, and is designed to stay smooth on school Chromebooks.

## Status

**Phase 2 (this version):** the first playable slice.

- **The garage:** walk inside, meet your mentor, take work orders from the desk and do the job in bay 1
- **Three jobs**, each with two versions: a lawn mower that won't start (spark plug or stale fuel), grinding brakes (worn pads), and a car that just clicks (drained battery or corroded terminal)
- **Every job has seven steps:** complaint, think, test, diagnose, repair, write-up (the 3 Cs: concern, cause, correction) and a question from the customer. The tests use shop tools, including a multimeter. Each step has a blueprint drawing.
- **Parts** from Bayside Parts go on the garage's account and get paid off when the customer pays
- **Grades:** each step counts toward an EPT 11 outcome. Percents are recent-weighted, so improvement shows. Hints cost a little credit. The logbook (L) shows each skill once there are 3 attempts.
- **Getting around:** rebuild a bicycle from a salvage-yard frame (B to ride; it uses energy), or take the bus (timetable, $3 fare) to the city of Mercer Falls
- **The trades college** in Mercer Falls: after enough jobs, a training block of 5 questions moves you up an apprentice level (3 of 5 to pass)
- **Energy:** walking, riding and working use it. Food at the diner and café (labelled in kJ) refuels you, and sleep restores it.

Still to come: the shore trail and farm country for the bike, the dirt bike, the engine rebuild, more jobs, the electric car and the teacher dashboard (see the design document).

**Placeholders to review:** the mentor's name (Mr. Ainsley), the city's name (Mercer Falls) and the customer names. The job content (tests, repair steps, questions) is a first draft and needs a teacher's accuracy check before students use it.

## Playing

Open `index.html`, or host the folder on GitHub Pages.

| Action | Keys |
| --- | --- |
| Walk | W A S D or arrow keys (touch screens get a d-pad) |
| Run | Hold Shift |
| Go in / talk / use | E or Enter |
| Get on or off the bike | B |
| Logbook | L |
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
| `js/world.js` | Loads one map at a time and draws it (cached ground and sprites, depth sorting, night, rain); collisions and "what's nearby" |
| `js/map-fundy.js`, `js/map-garage.js`, `js/map-city.js` | The maps: Fundy Road, inside the garage, and Mercer Falls |
| `js/art.js`, `js/art-more.js` | Every building, tree, vehicle, prop and person, drawn in code |
| `js/jobs-data.js` | The job content: customers, parts, the three jobs and their versions |
| `js/jobs.js` | Work orders, the seven job steps and the minigames (order steps, spark plug gap, multimeter) |
| `js/blueprint.js` | Blueprint teaching drawings |
| `js/grades.js` | Outcomes and recent-weighted percents |
| `js/places.js` | Shops, food, home, the bus, the college, the bike rebuild, the mentor and the logbook |
| `js/iso.js` | Isometric projection and drawing helpers |
| `js/settings.js`, `js/audio.js`, `js/music.js` | Settings, sound effects, music |
| `js/cloud-sync.js`, `js/login-memory.js` | Saving and recent logins |
| `tools/perf-test.html` | Chromebook performance test |
