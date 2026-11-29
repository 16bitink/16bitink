# InkRoad dev diary

Raw material for dev-story shorts, posts and videos. Dewy the fennec fox (the owner on screen) tells how the game was built. Facts only: from the git log, the InkRoad docs and the build sessions of 2026-11-28 and 29. Pictures are in `games/inkroad/dev/diary/` (webp, 2.2 MB in all).

## What InkRoad is

Game #10. You are the road authority of a growing Gulf-style city. Five cities, ten years each. Saffron Bay is free, Old Harbour is next. You draw streets, junctions, parking and transit, and you watch real traffic: residents have daily routines, cars park, queue, turn round and honk.

- First commit: 2026-11-25 (`0e82ee15`). Planned release: Sunday 2026-11-29.
- The owner directs. AI agents build. The owner plays, screenshots a fault, says what is wrong in one sentence. A coordinator splits the work into rounds and agents do them.
- The look is painted art, not pixel art. Cars are real: real widths, 3.1 m lanes, a bicycle-model steering, Reeds-Shepp turning paths.
- The fennec engineer was first called Zaza. Zaza turned out to be cannabis slang, so he became Dewy on 2026-11-27.

## Failures

Date order. Each entry: saw, why, fix, owner's words, angle, commits.

### 1. "A building is in the way" on empty sand
- Date: 2026-11-25, first playtest.
- Saw: the game refused a road on open sand because a building was "in the way". Another road was forced onto the beach.
- Why: plots and beaches had no rules about who owns which land.
- Fix: reserved plots and beaches, a land rule set in the design doc ("Land: reserved plots and beaches").
- Owner: "A building is in the way."
- Angle: the very first playtest and the game was already arguing with the player over sand.
- Commits: `0e82ee15`.

### 2. Cars that vanish and cars that teleport
- Date: 2026-11-26 to 27.
- Saw: cars disappeared at their destination, shifted places when others left, parked unevenly, crossed both lanes diagonally into a forecourt.
- Why: parking was a trick, not a move. Nothing had a body or a slot.
- Fix: routines (school run, work, shop, dinner), a night loop, cars that always park in their own slot. Then a motion lab with 37 scenarios and tests that detect teleports and walls.
- Owner: "this still makes movements that are not possible for real cars… let's rebuild it, here are some more screenshots of impossible magic cars." Also: "check frame by frame how cars enter and leave the street, they still do magic."
- Angle: the owner asked for real days for the cars, so the cars had to stop cheating.
- Commits: `25e16018`, `d57f8dec`. Pictures: ![lab](../games/inkroad/dev/diary/owner-nov27-motion-lab-car-jumps-in-forecourt.webp) ![taxi](../games/inkroad/dev/diary/owner-nov27-motion-lab-taxi-overlaps.webp) ![uturn](../games/inkroad/dev/diary/owner-nov27-motion-lab-uturn-overlaps.webp)

### 3. Upkeep ate the budget
- Date: 2026-11-27.
- Saw: in his Saffron Bay year 2, road upkeep was more than half of the income.
- Why: every road cost money every season, whether or not anyone drove on it.
- Fix: no upkeep. Roads wear under wheels and you mend them by hand. People complain in proportion to how much a worn road is used. Months and paydays replaced 4 reward cycles a year.
- Owner: "what's Upkeep, I'm spending a lot on this. can we do it manual instead."
- Angle: a city game where the boring bill was the villain.
- Commits: `365147f7`, `f297f4fc`.

### 4. A physics-free "vehicle model" had to be invented
- Date: 2026-11-27 to 28 (motion rounds 1 to 8).
- Saw: even after fixes, thousands of frames of overlapping cars, jerks, wheels that snapped, cars too fast on curves.
- Why: cars were points sliding on lines. Real cars cannot turn on the spot.
- Fix: a kinematic bicycle model with limits, a feedback tracker, Reeds-Shepp paths ported from PythonRobotics. Phase A moved cars onto it, phase B moved parking and turning round, then one collision rule, then real widths and lanes.
- Owner: true proportion for everything. "nobody crosses two lanes moving backwards." Reversing is walking pace only.
- Angle: to park a pixel car you need robot-car maths.
- Commits: `6dea2101`, `4d516e89`, `36730b0f`, `39304676`, `7b58ddcc`, `89312e6e`, `8c3392dc`, `c2accefe`.

### 5. Drivers were too polite
- Date: 2026-11-28.
- Saw: everyone waited to let a car out of a parking spot.
- Why: the sim gave every driver the same kindness.
- Fix: courtesy depends on the city. Saffron Bay is 5%.
- Owner: "In the Middle East about 95% will not wait."
- Angle: "my game was too polite for the Gulf."
- Commits: `629cb498`, `c2accefe`. Docs: build.md "Courtesy by city".

### 6. "1 month of works" for a new avenue
- Date: 2026-11-28.
- Saw: a new avenue quoted 1 month of road works.
- Why: the number came from a fake test city's hard-coded quote.
- Fix: one rule for all works, counted in days. Works close the road. Night works keep it open.
- Owner: "all the roads done instantly, or at least fast, everything consistent."
- Angle: a bug that was a test dummy's price tag.
- Commits: `c72c3d07`.

### 7. The flow overlay cried wolf
- Date: 2026-11-28.
- Saw: one car turned into its house on an empty street and both directions turned red.
- Why: congestion was read per road, not per lane, and a lack of evidence counted as bad.
- Fix: per lane, and it leans green without evidence.
- Angle: one car, one house, whole street red.
- Commits: `c72c3d07`.

### 8. Bent streets, again (twice)
- Date: 2026-11-28.
- Saw: the advisor kept suggesting bent or diagonal streets.
- Why: the suggestion tool took any shape that fit the track or the ground.
- Fix: the advisor suggests straight streets first. Later the whole map moved to one grid.
- Owner: "it will be hard to construct a city around it."
- Angle: an AI that loved diagonals, a player who wanted a grid.
- Commits: `c9a1e2af`, `ad0b2ad5`.

### 9. One headlight
- Date: 2026-11-28.
- Saw: cars had one headlight at night.
- Why: a single lamp sprite.
- Fix: two headlamps per car.
- Angle: tiny but the owner noticed at once.
- Commits: `c9a1e2af`.

### 10. Money looked fake
- Date: 2026-11-28.
- Saw: the budget was 57, so a road cost about 57 parking payments. Coins on the review card.
- Why: the economy was in game tokens, not a world scale.
- Fix: a real-scale made-up note worth about $1, drawn as paper money. Reviews only report, controls moved to the Office.
- Owner: "it looks more serious."
- Angle: from 57 coins to 228K in paper notes, same game, new feeling.
- Commits: `3fc38827`, `fb0b45da`. Pictures: ![before](../games/inkroad/dev/diary/owner-nov27-money-is-coins-budget-57.webp) ![after](../games/inkroad/dev/diary/owner-nov28-night-review-paper-money.webp)

### 11. Roundabouts cost more than signals
- Date: 2026-11-28.
- Saw: the game made roundabouts the expensive choice.
- Why: the game did not model running costs, room or crashes.
- Fix: researched real practice. Roundabouts are cheaper to run, need land, and have fewer crashes. The game now models running costs, land and crashes in bad weather, and an advisor picks by measured traffic.
- Owner: keep real build costs, and make the choice right the way an engineer makes it.
- Angle: "the game said roundabouts are dearer; the real world said no."
- Commits: `75406a78`. Docs: build.md "Roundabout or signals".

### 12. Green-time sliders nobody understood
- Date: 2026-11-28.
- Saw: players could not use the signal sliders.
- Fix: a paid "Optimise timing" button. You pay an engineer, who uses Webster's method.
- Angle: replace a control panel with an engineer you can hire.
- Commits: `d08ab7cc`. Picture: ![sliders](../games/inkroad/dev/diary/owner-nov28-junction-12-arrows-and-green-sliders.webp)

### 13. The junction view had 12 arrows
- Date: 2026-11-28.
- Saw: a crossroads drew up to 12 crossing arrows. "Too complex."
- Fix: one chip per approach, and only the worst turn is shown.
- Angle: from a plate of spaghetti to four chips.
- Commits: `3476dac7`. Pictures: ![chips](../games/inkroad/dev/diary/agent-junction-one-chip-per-approach.webp) ![worst](../games/inkroad/dev/diary/agent-junction-worst-turn-only.webp)

### 14. Painted arrows lied
- Date: 2026-11-28.
- Saw: lane arrows said "straight only" at a crossroads where cars turned left and right.
- Why: paint and sim had two lane rules.
- Fix: one shared lane-use rule drives both.
- Angle: the road lied and the cars did not listen.
- Commits: `bbb26048`. Picture: ![arrows](../games/inkroad/dev/diary/owner-nov28-lane-arrows-straight-only-at-crossroads.webp)

### 15. Tap selected the whole stroke
- Date: 2026-11-28.
- Saw: tapping a road selected everything you once drew, not the stretch between junctions.
- Fix: selection runs from junction to junction. You can rebuild just part, for example an avenue on top of three blocks of a street. Very short rebuilds are refused.
- Owner: "Selection should work from junction to junction."
- Commits: `7ee5cb9b`. Pictures: ![select](../games/inkroad/dev/diary/agent-select-junction-to-junction.webp) ![avenue](../games/inkroad/dev/diary/agent-avenue-on-part-of-a-street.webp)

### 16. The gridlock hunt (rounds 9 to 11)
- Date: 2026-11-28 to 29.
- Saw: Saffron year 1 locked up. Each fix revealed the next lock. A deadlock guard now plays three seeds and flags any junction where nobody passes for 60 s.
- Locks, in order:
  - A lorry whose stop sat 0.5 px past where it could ever arrive. It stood forever and the queue double-parked one by one.
  - A polite driver waited 97 s for a car that never came out, because the patience timer never started.
  - A car reversed 530 px at walking pace and held everyone for 80 s.
  - Taxis were pushed into a junction box.
  - A van waited 91 s for lane room it was holding itself.
- Fix: stops clamped to the standing gap, nobody gives up in a junction mouth, reverse capped at 150 px, patience timed correctly. A starved give-way now noses in lane by lane.
- Agent note: one agent rebased a test by 2% and wrote the reason down (the "nose-in" rule working).
- Angle: five bugs, each hid behind the last.
- Commits: `8f7c76a9`, `53404362`.

### 17. "You don't relate yourself to the city" (the big one)
- Date: 2026-11-28 to 29.
- Saw: Saffron Bay was a fixed map. The city was the designer's, not the player's.
- Why: blocks opened on fixed years.
- Fix: Saffron Bay became an empty desert with a port under construction and a highway. Works lorries wear tracks in the sand that you can pave. The city grows on the streets you build. The launch date (Sunday 2026-11-29) was moved for it.
- Owner: "you don't relate yourself to the city at all when you play."
- Angle: delete the map you built and start from sand.
- Commits: `492f8969`, `ad0b2ad5`. Docs: design.md "Saffron Bay grows on your streets". Pictures: ![start](../games/inkroad/dev/diary/owner-nov29-empty-desert-start.webp) ![track](../games/inkroad/dev/diary/agent-lorries-wear-a-track.webp) ![ghost](../games/inkroad/dev/diary/agent-street-ghost-follows-the-track.webp)

### 18. The port art, one fault after another
- Date: 2026-11-29.
- Faults and fixes, in order:
  - Port drawn inland, water on the wrong side (the sea is north). Redrawn facing north on the real shore.
  - It brought its own painted water over the real sea. Water cut out of the picture.
  - Buses drove under the picture and vanished, then were drawn on top of its rebar and site offices. A one-way works yard.
  - A flat yard cast a big slab shadow as if floating. Flat lots cast none.
  - The bus park was "a piece of sand with trees"; buses parked on trees; white lines on sand. Owner: "you can't draw on sand like that."
  - The owner simplified: "they can just park on sand near the construction." Then a bus drove into the sea and through palms. Solid ground rules added (water, rock, lots).
  - The yard became a one-way loop. Owner: "nobody parks like this on an empty field."
  - The camp existed though the workers came by bus every day. The camp became a step of the chain of needs.
  - Lorries drove into the port and vanished. Now they unload at a delivery spot in sight.
  - The sand under a sprite was a different colour from the map's.
  - Owner: "construction should be built from small moving parts, not a single image."
- Angle: ten faults, ten screenshots, one wall of sand.
- Commits: `ad0b2ad5`, `ee7924b0`, `f86287c9`, `0b335be7`, `25642333`. Pictures: ![wrong side](../games/inkroad/dev/diary/owner-nov29-port-drawn-with-sea-on-wrong-side.webp) ![slab](../games/inkroad/dev/diary/owner-nov29-port-painted-water-and-slab-shadow.webp) ![buses](../games/inkroad/dev/diary/owner-nov29-buses-over-the-port-picture.webp) ![sea](../games/inkroad/dev/diary/owner-nov29-bus-parked-on-the-sea-edge.webp) ![camp night](../games/inkroad/dev/diary/owner-nov29-camp-and-buses-at-night.webp) ![yard](../games/inkroad/dev/diary/owner-nov29-camp-yard-lorries-and-buses-day.webp) ![fixed](../games/inkroad/dev/diary/agent-port-on-the-real-coast.webp)

### 19. The clock: lorries on the sand at midnight
- Date: 2026-11-29.
- Saw: works vehicles still on the sand at midnight.
- Why: crossing the desert took a lorry 4 to 5 game hours, and a game hour is 5 to 9 real seconds. The yard manoeuvres cost another 1 to 3 hours each.
- Fix: sand pace 40 km/h (a graded track), bus drop in 0.6 s, a timetable (buses 5:36 to 6:36, lorries 5:30 to 10:30).
- Open at the time: the last lorry still left about 23:30.
- Angle: an hour is 5 seconds, the lorry did not know.
- Commits: `0b335be7`.

### 20. The highway hits the beach and the port
- Date: 2026-11-29.
- Saw: the highway was too close to the beach (no room for beach parking later), then "the highway still hits the port".
- Fix: highway kept clear of the beach; a street built with room beside it to widen later; no gridlock at the port street.
- Commits: `3a34a8e6`, `550cd5ca`.

### 21. "We are making a simulation, not just an animation"
- Date: 2026-11-29.
- Saw: vehicles drove to places and did nothing. A lorry vanished into the port.
- Fix: every vehicle carries something and changes something. A construction model: recipes for villas, malls and the port, mixers, tippers and flatbeds, progress earned from deliveries.
- Owner: "We need a good construction simulation, flexible enough for other construction: buildings, houses, shopping centres."
- Angle: the owner's one sentence became a model.
- Commits: `90fb83d8`, `5ed6ed15`, `2aa6a107`, `25642333` (docs).

### 22. Behind the scenes: agents ran out of room
- Date: 2026-11-28 to 29.
- Saw: five AI build agents in a row ran out of context mid-job.
- Fix: the coordinator split the work into narrow rounds. Parallel agents disturbed each other's measurements (so numbers were taken in frozen copies). The coordinator once sent a stray "ignore" message to an agent that had already finished.
- Angle: the AI team had its own bad days.

### 23. The port that grew (fixes stacking up)
- Date: 2026-11-29.
- Saw: the port works became a huge 6×8 block with a stretched picture. Then the highway still ran straight into it.
- Why: two of the owner's requests, each right on its own, stacked up. First, move the port north so no beach shows in front of it. Then, move the highway south, 4 cells clear of the beach, for beach parking. The coordinator told the build agent to make the port lot deeper so its gate stayed on the highway's row, and wrote "its picture may stretch". On top of that, the owner's saved game still held the old highway, so the road ran through the port's new position even after the fix.
- Fix: saves now carry a layout edition; a save from an older desert layout restarts the city (fb63775d). The port goes back to its natural size on the water, and the gap becomes its landside entrance (access road, gatehouse, lorry holding area), as at Jebel Ali and Khalifa Port.
- Owner: "why port became so big at some point?" / "the road is still going right into construction".
- Angle: two good fixes make one bad port. And the bug that wasn't in the code but in the save.
- Commits: 3a34a8e6, fb63775d.

## Progress worth showing

### The chain of needs (real city order)
Research found the order a new Gulf port city grows in. Workers' first need is karak chai: a tea van at the site gate, then a petrol station with a cafeteria. Then camp shops, a mosque, staff housing, the port opening, the souk of cheap imports, families, schools, hotels and the mall. Sources named in the docs: Jebel Ali, Ruwais, Duqm and Abu Dhabi planning standards. Tapping a building says why it opened ("Opened because 240 lorry drivers pass every morning").
- Angle: the first building in the city is a tea van. (It was the owner's joke, and it is true.)
- Commits: `da8d6bf2`, `7c21ae30`, `492f8969`. Docs: design.md, `inkroad-growth-research.md`.

### Desert to city, before and after
Empty sand, a highway and a port under construction. Lorries wear a track. The track becomes a street. Villas grow along it. Pictures: ![1](../games/inkroad/dev/diary/agent-desert-first-morning.webp) ![2](../games/inkroad/dev/diary/agent-lorries-wear-a-track.webp) ![3](../games/inkroad/dev/diary/agent-villas-grow-along-your-street.webp) ![camp](../games/inkroad/dev/diary/agent-camp-opposite-port-gate.webp)

### Real economy
From a 57-coin budget to a made-up note worth about $1. Monthly paydays. Manual repairs instead of upkeep. The night books split Running from Works (`34a27209`).

### The motion lab
37 scenarios running the real city code, rule checks, a ratchet test, a replay page, and a deadlock guard. Overlap frames were measured every round (for example Saffron Y3 from 4812 to 676 in round 5). Dev entry: `docs/inkroad-motion-lab.md`.
- Angle: a lab where tiny cars are put on trial.

### The construction model
Recipes for villas, malls and the port. Mixers, tippers and flatbeds. Progress comes from deliveries, not from a timer. A site is a kit of moving parts, not one picture. A research doc records two scales (time, and one drawn lorry standing for five loads).

### The physics-engine question
The owner asked whether a physics engine already does all this. The answer: physics engines fix collisions after they happen (cars would slide), traffic simulators do not run in a browser, and navmeshes are for walkers. The plan: one shared obstacle world plus the car planner self-driving cars use (Hybrid A*).
- Angle: "why not just use physics?" and the real answer.

### The port's entrance road, taken out
We built the port its own entrance road: a gatehouse, check-in lanes and a planted loop. The owner took it out: "it's something we will need to build." Now the player builds it, a straight street from their first one to the terminal's gate, and until then the port's people bump across the sand.

### Junctions you can read
Per-lane flow colours, one chip per approach, painted arrows that match the sim, an engineer who optimises timing, and a roundabout versus signals choice decided like a real engineer.

## Visuals

All in `games/inkroad/dev/diary/`. Owner fault screenshots start `owner-`; agent shots start `agent-`.

| File | Date | Use |
|---|---|---|
| owner-nov27-money-is-coins-budget-57 | 11-27 | money before |
| owner-nov28-night-review-paper-money | 11-28 | money after |
| owner-nov27-motion-lab-* (3) | 11-27 | red circles on car jumps and overlaps |
| owner-nov28-junction-12-arrows-and-green-sliders | 11-28 | too many arrows, sliders |
| owner-nov28-lane-arrows-straight-only-at-crossroads | 11-28 | painted arrows fault |
| owner-nov29-* (8) | 11-29 | the port art faults and the empty desert start |
| agent-* (12) | 11-28/29 | after shots: tracks, streets, yard, junction view, selection |

Not available as screenshots: the single headlight, the "1 month of works" quote, the red flow overlay, the gridlock traces.
