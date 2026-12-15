# Fundy Road Garage

A browser game for Nova Scotia's **Energy, Power and Transportation Technology 11**. You inherit an old garage in a small Bay of Fundy town and work your way from helper, through four apprenticeship levels, to Red Seal technician. Along the way you learn how engines, fuel, electrical, braking, steering and drivetrain systems work, at a basic level.

It runs in any modern browser with no install and no build step, and is designed to stay smooth on school Chromebooks.

## Status

**Phase 2:** the first playable slice.

- **The garage:** walk inside, meet your mentor, take work orders from the desk and do the job in bay 1
- **Three jobs**, each with two versions: a lawn mower that won't start (spark plug or stale fuel), grinding brakes (worn pads), and a car that just clicks (drained battery or corroded terminal)
- **Every job has seven steps:** complaint, think, test, diagnose, repair, write-up (the 3 Cs: concern, cause, correction) and a question from the customer. The tests use shop tools, including a multimeter. Each step has a blueprint drawing.
- **Parts** from Bayside Parts go on the garage's account and get paid off when the customer pays
- **Grades:** each step counts toward an EPT 11 outcome. Percents are recent-weighted, so improvement shows. Hints cost a little credit. The logbook (L) shows each skill once there are 3 attempts.
- **Getting around:** rebuild a bicycle from a salvage-yard frame (B to ride; it uses energy), or take the bus (timetable, $3 fare) to the city of Mercer Falls
- **The trades college** in Mercer Falls: after enough jobs, a training block of 5 questions moves you up an apprentice level (3 of 5 to pass)
- **Energy:** walking, riding and working use it. Food at the diner and café (labelled in kJ) refuels you, and sleep restores it.

**Phase 2b (feedback round):**

- **Hands-on repairs:** pick a tool, then click the part, in a safe order (for example, brakes: loosen the lug nuts, jack, jack stand, wheel off, caliper, pads, push the piston back, new pads, and so on). Wrong tools and wrong parts get a specific message, and a pulse shows the part after two misses.
- **Read it yourself:** tests show a picture and a reference chart (plug colours, pad thickness, volts, terminals, fuel) and the student decides; the result no longer gives the answer away
- **Explainers you can play with** before some questions: two gear setups side by side, a hydraulic press, a battery circuit, a diesel and a spark engine
- **A clearer spark plug gap game:** a gauge bar with the target band, tap closed or pry open, then check with the feeler gauge
- **Movement:** characters are jointed 3D figures with walk cycles that plant their feet (no more floating); walking speeds up and slows down; the bike has steering, momentum, coasting, braking, three gears (Q and R) and slows on grass and gravel; the camera follows smoothly
- **The garage inside matches the outside:** you come in by the office door beside the bays, and the bay doors, the office door and the exit are where they are on the building
- **The town:** a real layout (Main Street, School Road, Shore Road), a school with its lot, buses and a playing field, a park with a pond, playground and gazebo, a library, a ball field, the arena, an outdoor pool, a church and a lighthouse. People walk the sidewalks, kids play on the field, cars drive and stop for you, a boat crosses the bay, gulls circle, and chimneys smoke in the cold months.

**Phase 3 (engine rebuild):**

- **The class engine rebuild** (Apprentice Level 1, the small-engine stand in the garage): a single-cylinder, carbureted four-stroke like the one in class. Drain the gas and oil, then take it apart from the outside in on an exploded-view blueprint. Every part gets a one-line label and shows which of the four strokes it works in. Parts go back on in the reverse order.
- **Measuring:** the piston ring end gap with feeler blades (in spec or worn out), the valve clearance and the coil air gap (set with the adjuster, check with the blade)
- **Timing marks:** line up the dots on the crankshaft and camshaft gears. If they're off, the engine won't run, and a picture shows why (the exhaust valve is open on the power stroke).
- **Fill and start:** pick the right oil (used oil goes to recycling), add gas, pull the cord, and answer a question about the strokes
- **The dirt bike** under the second tarp in bay 2: rebuild its engine (the rings are worn, so buy new ones), then the chassis (chain slack, chain oil, tires, spark plug gap), buy gas and start it. V gets on and off. It has a throttle, four gears, a rev counter and a gas tank; gas costs $1.65/L at Bayside Parts, which also sells a spare 2 L can.
- **The back country:** past the gate at the top of the trunk road, old logging roads with mud holes lead to a fire lookout, an old mine and Lighthouse Cove. From the second trip on, the bike can break down out there (empty float bowl, fouled plug, chain off): test first, then fix it.

**Phase 4 (town and cast):**

- **The people of Fundy Road:** nine townsfolk with daily routines (where they are depends on the hour and the weekday, shown on the HUD): Rosie at the diner, Dot at the parts store, Wade at the salvage yard, Gail the dairy farmer, Remy the lobster fisher, Jordan with a first car, Barb the bus driver, Stu the retired racer and Chief Tobin. Talk once a day and do jobs for them to get to know them. Each has a three-scene friendship story; some scenes ask a question (careers, two-strokes, gears, saving fuel), and some give a perk: 10% off parts, a free morning coffee, more for recycling, apples at the farm. The logbook lists the people you know.
- **The diner:** Rosie's gossip (hints about the town and its story) and a daily special
- **Recycling:** jobs and rebuilds leave used oil, old gas, batteries, tires and scrap in the garage's waste corner, on top of the junk your great-uncle left. At the salvage yard, sort each into the right bin (some pay a little).
- **The shop's power bill:** the lights, the air compressor, the heater and the coffee maker use power every open day (watts x hours = kWh). A bill comes every 7 days. The panel on the garage wall shows what uses the most, and sells LED lights and weatherstrip. Find the compressor's air leak with soapy water, and drain its tank each morning.
- **The shore trail and Coldwell Dairy:** Shore Road now runs west to a new map with a trail along the bay, a barn and silo, a pasture of cows, an orchard and a hay field

**Phase 5 (content):**

- **22 jobs with 44 faults** (19 new jobs), opening up by level. Small engines: a mower that runs rough (air filter, stuck choke), a pull cord (rope, recoil spring), a generator that stops (low-oil shutoff, clogged jet), a chainsaw (no oil in the mix, flooded), valve clearance (tight, loose) and an outboard that overheats (weed in the inlet, broken impeller). Drive and hydraulics: a riding mower belt, an ATV chain and sprocket, a tractor clutch and PTO shear pin, spongy brakes (air, leaking caliper), a log splitter and the garage's own hoist. Cars and trucks: a headlight (bulb, fuse), no crank (relay, ground strap), the battery light (alternator, belt), overheating (coolant, thermostat), a misfire (plug wire, fouled plug), a service check (oil, timing belt) and a diesel that won't start cold (glow plug, summer oil).
- **New tests to read yourself:** air filters, dipsticks and sight glasses, fuses, bulbs, belts, coolant tanks, chain slack on a ruler, valve clearance with feeler gauges, an impeller, a shear pin, hose temperatures, charging voltage, plug wire resistance and saw fuel in a jar
- **Each machine shows on the lift in bay 1:** a generator, a chainsaw, an outboard in a test tank, an ATV, a tractor, a log splitter, and the cars and the diesel truck
- **Training blocks by level:** each block has its own bank of questions about that level's jobs, plus one from the level before. Every question has a blueprint picture to read (meters, rulers, gauges, circuits).
- **The tech library** at the Fundy Shore Library: 15 short, picture-first topics (gas engines, two-strokes, diesels, carburetors, ignition, cooling, oil, belts and chains, transmissions, differentials, hydraulics, circuits, starting and charging, hybrids and EVs). Topics open as you do related jobs. Each ends with questions to look up and a list of your own jobs on that system.
- **Bayside Parts** shows the part you need first; the rest of the catalogue folds away

**Phase 6 (story):**

- **The pickup and the tapes:** under the big tarp in bay 2 is your great-uncle Walt's old pickup. Fix it one system at a time as you level up: the battery, the drum brakes, the fuel (stale gas, the filter), the cooling (a cracked hose), the ignition (points) and, at Level 3, the head gasket with no hints. Each system has its own read-it-yourself picture. A shoebox in the cab holds six cassette tapes of Walt talking about the town's machines (with an optional voice); each opens as a system gets fixed. Once it runs, the shop truck drives you to the farm or the city (it burns about 0.13 L of gas a km).
- **The town arc:** a quick-lube chain at the highway exit wants the town's fleet work (Chief Tobin warns you at Level 2). At Level 3 the town's own trucks start coming to you: the plow's lift, the school bus heater and the fire truck's pump drain.
- **The electric car:** Ines Boudreau's car is towed in dead with a half-full battery. Find the flat 12 V battery, then buy the car. Drive it with the arrow keys (down brakes and gets energy back by regen). The battery meter shows kWh, the range, and what speed and the heater cost. Plan trips at 80 or 100 km/h with the heater on or off; run out and you pay for a tow. Charge from a wall plug overnight, install a Level 2 charger, or fast charge in the city. The cold weakens the 12 V battery, and roadside calls pay $45.
- **The winter storm:** a snowstorm cuts the town's power. Thaw the plow's gelled diesel and pick the right gear, get the ambulance ready, power the garage from the car's battery (pick what to run under 3,600 W, then work out the hours), and keep the dairy's milking machines going. Then the town council decides about the garage.

**Phase 7 (teacher dashboard):**

- **The dashboard** is `teacher.html` (a "Teacher dashboard" link is on the game's sign-in screen). Sign in with the class code and a teacher PIN; a new class code needs the school setup code once.
- **Class:** each outcome's class average, weakest first, and each unit's; how many students have enough evidence; enrichment work above the target level shown separately
- **Students:** level, time played, last played, jobs, tested vs guessed, hint use and an overall percent. Click a student for their outcomes and units, time played over the last 14 days and recent jobs with their write-ups.
- **Write-ups:** every 3C write-up and the optional note, filtered by outcome, by student, or only the ones with a note
- **Flags:** low accuracy on an outcome (under 50%), heavy guessing, not playing for 5 or more class days, and the Level 1 rebuild not done, plus a rebuild pre-lab list of who's ready
- **Settings:** the target level (default Level 2), the recent-attempt weight (default 60%), a unit focus that brings up more work orders from chosen areas, practice training blocks, and class days off. Grades on the dashboard are recomputed from every attempt, so new settings apply to past work too; the game picks them up when a student next signs in.
- **Exports:** a gradebook CSV (percent per outcome and unit), a raw events CSV and a write-ups CSV
- **In the game:** every graded answer is now kept with its date and level, play time is counted per day (only while the student is active), the job log keeps the write-up score and tests used, and the write-up has an optional note box. Saves from before this version still show their in-game percents.

**Phase 8 (racing sponsorship):**

- **The speedway:** a new map at the north end of the city (an exit by the trades college): a 700 m road course with a front straight, a hairpin and a fast sweeper, pit garages, the race office, a dyno shed, grandstands and a timing tower.
- **The sponsorship:** at Level 2, once the class engine is rebuilt, Dot at Bayside Parts offers a $600 race fund. Wade at the salvage yard sells a tired hatchback for $250 of it, and it lives in your pit garage. Stu Hiltz, the retired racer, watches from the stands on weekends.
- **Building the car:** twelve parts paid from the race fund, each with a one-line reason and a drawing: plugs and filter, intake and exhaust, new rings, thin oil (power); stripping the interior, light wheels (weight); sport tires and slicks (grip); stiff springs, bigger brakes, high-temperature brake fluid and a rear wing. The first time each goes in, the student answers a question about why it works (graded, outcomes 3.10, 3.11, 3.12, 3.14, 3.4, 4.4, 4.5, 5.4, 5.5, 5.6 and 6.4).
- **Tuning:** the final drive ratio (a higher number pulls harder, a lower one goes faster before the rev limiter), tire choice (slicks are fast in the dry and poor in the rain) and the wing on or off. The dyno draws the power and torque curves; the first run asks the student to read where the power peaks.
- **Racing:** arrow keys to drive (go, brake and reverse, steer); the car shifts itself. Practice laps alone, or race the Novice Cup (3 rounds), then the Club Series (4 rounds, faster cars) and the Fundy 100. Points 10/7/5/3/2/1, prize money goes into the race fund, and more sponsor money comes with a podium (Dot) and the Novice Cup (Valley Motors). One race a day, the track is open 9 to 7, snow closes it and rain makes it wet. Esc stops a race.
- **The debrief:** after each run the game reads the car's numbers and says what to change: time on the rev limiter (lower the final drive), never reaching the top of 3rd (raise it), sliding (brake earlier, more grip), time off the track, brake fade, slicks in the rain.
- **Lap board:** each student's best lap, and a shared board of the fastest laps from every class (`sql/supabase-race.sql`, run once). A teacher can take their class off the shared board on the dashboard (Settings, Racing).
- The physics (`js/race-sim.js`) are simple but real: power and gearing through a 3-speed automatic, air drag, rolling resistance, tire grip (friction x weight, plus downforce), brake heat and fade.

**Phase 9 (inside the buildings):**

- **Every building can be entered:** 31 rooms across Fundy Road, the farm, Mercer Falls and the speedway. Walk up to a door and press Use to go in; walk back out the door to leave, and you come out where you went in.
- **What used to be a menu at the door is now a place inside:** order at the diner or cafe counter, buy parts at Dot's counter, sleep in your bed at home, read the repair manuals at the library, sign up at the college front desk, check bus times at the terminal ticket counter, do business at Wade's desk. At the speedway the pit garage, race office and dyno shed are real buildings now, with the car setup, sign-up and dyno inside.
- **Things to look at:** the arena's ice plant (how it moves heat), the lighthouse lens (bending light into a beam), the fire truck, a Red Seal certificate, a cut-away engine, the dealer's scan tools, a diesel engine, the school's EPT shop and chalkboard. Short, plain text.
- **People inside:** Rosie works the diner (7 to 8 PM, with a break at 2) and Dot the parts counter (9 to 5). New people with a line or two each: neighbours, the town clerk, the librarian, the EPT teacher, a college instructor, a car salesperson, a diesel mechanic and more. Some are only home at certain hours.
- **Scale:** people and bikes are drawn smaller (0.74 x) and buildings taller (1.3 x), so a person is shorter than a door and the school looks like a school.

**Feedback round 1 (this version):**

- **Bikes stay where you leave them:** get off the bicycle or the dirt bike and it stands there, on any map. Walk back to it and press B (or V), or Use, to get on. Ride into a building and it waits beside the door; ride into the garage and it goes inside with you.
- **Winter has snow:** the ground is white (roads and paths plowed), roofs, cars and ledges have snow on top, and the maples and birches are bare. It changes the morning the season turns.
- **Racing handles better:** the wheel turns the car's nose right away, and the car's path follows as fast as the tires allow. Push too hard and it slides wide and loses speed instead of refusing to turn. Tire squeal and skid marks show when you're at the limit. The computer drivers got the same handling, so the series is as hard as before.

Still to come: the class pilot.

**Placeholders to review:** the mentor's name (Mr. Ainsley), the city's name (Mercer Falls), Walt and the tapes, Ines Boudreau, Pat Gaudet the electrician, the quick-lube chain, the storm and the council, the townsfolk's names, lines and friendship scenes, the customer names, and at the speedway Bev Langille (race office), Valley Motors and the drivers (Jo Comeau, Ray Melanson, Kim Doucette, Sam Pothier, Lee Hatt, Max Boutilier, Ali Whynot), and the people inside buildings (Remy, Clerk Joan, Mrs. Comeau, Ms. Pictou, Mrs. Doucet, Jean-Luc, Abby, Mr. Nkemelu, Instructor Haddad, Kim, Big Lou, Mr. Osei) and the signs and facts on their walls. The job content (tests, repair steps, questions) is a first draft and needs a teacher's accuracy check before students use it.

## Playing

Open `index.html`, or host the folder on GitHub Pages.

| Action | Keys |
| --- | --- |
| Walk | W A S D or arrow keys (touch screens get a d-pad) |
| Run | Hold Shift |
| Go in / talk / use | E or Enter |
| Get on or off the bike | B (any time, or the Get off button) |
| Get on or off the dirt bike | V (any time, or the Get off button) |
| On a bike: go / brake (back up when stopped) / steer | Up / Down / Left and Right |
| Racing: go / brake (back up when stopped) / steer | Up / Down / Left and Right (Esc stops the race) |
| Gears, bike or dirt bike (down / up) | Q / R |
| Logbook | L |
| Menu | Esc |
| Mute | M |

## Testing the game (teacher tester)

There are two ways in:

- **In any game:** click your name in the top left corner 5 times quickly, then type the class's teacher PIN (the one you set when you made the class code on the teacher dashboard). Too many wrong PINs lock it for 10 minutes, the same as the dashboard. It stays open until the page is reloaded; press F2 or click your name 5 times again to show it.
- **With a link:** open `index.html?test` (for example `https://<your-site>/index.html?test`). A red **Tester** button appears (or press F2).

By default nothing you do while testing is graded or saved, so you can sign in with any name, or press **Quick start as "Tester"**. Two switches at the top turn grading and saving back on. If you opened it in a student's game, reload the page before the student plays again: until then their progress isn't saved.

- **Go to:** every map with its doors, spots, people and exits. **Go** stands you there; **Open** uses it right away. Going to a person also sets the time and day they're there.
- **World:** time of day, next morning, weather, season, level, +$100, full energy, make a training block due.
- **Progress:** presets (new game, Level 1, Level 2 with the engines done, Level 3, racing ready, Red Seal), every story flag as a checkbox, and townsfolk friendship (talk, or add a heart to reach the next scene).
- **Jobs:** every job and every fault in it. **Start** puts it in bay 1, puts its part on the shelf and opens it.
- **Questions:** every question from the jobs, the training blocks, the townsfolk and racing. **Show the answers** lists each with its answer and the reason, for reviewing the content; **Try** opens it the way a student sees it, with its picture.
- **Racing:** sponsor, car and race fund, another race today, open the pit, office and dyno, and let the computer drive your car.
- **State:** the whole save as text, to copy or edit (for example to jump to a story stage).

The answers you give while testing are listed at the bottom of the panel. Without `?test` the game has no tester.

## Cloud saves

Saves use the `frg_*` tables and functions in Supabase, kept separate from Blomidon Millworks. To turn them on:

1. Open `sql/supabase-secure.sql`, change the school setup code from `CHANGE-ME`, and run it in the Supabase SQL editor.
2. Optionally run `sql/supabase-daily.sql`.
3. For the teacher dashboard's settings (target level, weighting, unit focus, practice blocks, days off), run `sql/supabase-dashboard.sql`. Until then the dashboard still shows the class, but settings stay on the computer they were saved on.
4. For the shared race board (fastest laps across classes), run `sql/supabase-race.sql`. Until then the game shows lap times saved on that computer.

Until then the game saves on the computer it's played on.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | Page layout, HUD, dialogs, sign-in screen |
| `js/game.js` | Game state, clock, player, menus, sign-in and autosave |
| `js/world.js` | Loads one map at a time and draws it (cached ground and sprites, depth sorting, night, rain); collisions and "what's nearby" |
| `js/life.js` | The town's life: people walking, cars, a boat, gulls, chimney smoke |
| `js/people.js` | Characters and the bike as jointed 3D figures, drawn once per pose and cached |
| `js/map-fundy.js`, `js/map-garage.js`, `js/map-city.js`, `js/map-back.js`, `js/map-farm.js`, `js/map-speedway.js` | The maps: Fundy Road, inside the garage, Mercer Falls, the back country, the shore trail and farm, and the speedway (its track centre line is used by the race physics) |
| `js/race-sim.js` | Race physics and computer drivers: engine power and gearing, drag, tire grip, brakes and heat, laps |
| `js/race.js` | Racing in the game: the sponsorship, the pit garage (parts, tuning), the dyno, the race office and series, the race HUD and the debrief |
| `js/bp-race.js` | Blueprint drawings for racing: final drive, power for each kilogram, tires, brake heat, the wing, the air pump, springs, the dyno chart |
| `js/art.js`, `js/art-more.js`, `js/art-interior.js` | Every building, tree, vehicle and prop, drawn in code; furniture for the rooms inside |
| `js/interiors.js` | The inside of every building: a room builder (floors, walls, windows, signs, the cut-away front wall) and the 31 rooms, their spots and people |
| `js/jobs-data.js` | Customers, parts, the write-up words, the first three jobs, and `add()`, the shorthand the other job files use |
| `js/jobs-small.js`, `js/jobs-drive.js`, `js/jobs-car.js` | The other jobs: small engines, drive and hydraulics, cars and trucks |
| `js/bp-jobs.js` | Blueprint drawings for those jobs and their read-it-yourself tests |
| `js/blocks.js` | The training-block questions, a bank per level |
| `js/library.js` | The tech library: topics, drawings, research questions and your jobs |
| `js/jobs.js` | Work orders, the seven job steps and the minigames (spark plug gap, multimeter, reading test pictures) |
| `js/workshop.js` | Hands-on repairs (tool, then part) and the explainers you can play with |
| `js/rebuild.js` | The engine rebuild: exploded view, measuring, timing marks, first start |
| `js/trail.js` | Back-country breakdowns and the places to find |
| `js/cast.js` | The townsfolk: routines, everyday lines, friendship scenes and perks |
| `js/shop.js` | Running the garage: the power bill, the compressor chores, waste and recycling |
| `js/story.js` | The story: the pickup, the tapes, the shop truck, the town's fleet jobs and the quick-lube scene |
| `js/ev.js` | The electric car: driving energy, regen, the heater, trips, charging, the tow and roadside calls |
| `js/storm.js` | The winter storm: the four tasks, the council and the ending |
| `js/jobs-fleet.js`, `js/bp-story.js` | The town's fleet jobs; drawings for the story |
| `js/blueprint.js` | Blueprint teaching drawings |
| `js/grades.js` | Outcomes, areas and units; recent-weighted percents; every attempt kept for the dashboard |
| `js/places.js` | Shops, food, home, the bus, the college, the bike rebuild, the mentor and the logbook |
| `js/iso.js` | Isometric projection and drawing helpers |
| `js/settings.js`, `js/audio.js`, `js/music.js` | Settings, sound effects, music |
| `js/cloud-sync.js`, `js/login-memory.js` | Saving and recent logins; teacher sign-in, class saves and class settings |
| `teacher.html`, `dashboard.css`, `js/dashboard.js` | The teacher dashboard |
| `tools/perf-test.html` | Chromebook performance test |
