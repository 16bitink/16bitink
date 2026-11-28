# InkRoad: how it is built

The build contract. Read [inkroad-design.md](inkroad-design.md) for the game; this page wins where they differ. Release: Sunday, November 29, 2026, with Saffron Bay (free) and Old Harbour (paid), ten years each. Every city counts its own years from 1 (the owner, November 28: a city may get more years later); the site's level ids still run on (`levelNumber`, city 2 year 3 = 13) for stats only.

Package `games/inkroad`, branch `feat/inkroad`, port 5181, Phaser 4 + TypeScript, pnpm through `corepack pnpm`. Copy conventions from `games/inkbrick` (host, dev page, lab, saves, audio). **Never commit, stash, checkout or restore; other agents work in the same tree.** Touch only your own folders; ask the coordinator for a contract change (`src/sim/types.ts`, `trafficTypes.ts`, `constants.ts`), except that adding optional fields is fine.

## The launch cut

A year has four seasons; a season is one drawn day: a workday of 120 s (`DAY`) and a weekend of 62 s (`WEEKEND`). A year has 12 months, three a season, each ending on a payday (`PAYDAYS` in `src/city/clock.ts`; see "Months and paydays" below). Speeds 0, 1, 2, 4. Build while paused.

| In for Sunday | After |
|---|---|
| Street, avenue, boulevard, highway; remove; one-way | Reversible lanes, speed limits, turn bans |
| Yield, roundabout, signal, smart signal, green split | – |
| Flyover and underpass for one movement | Free interchanges |
| Kerb bays, surface / multi / underground / park-and-ride car parks, permits, inspectors | Robot garages |
| Toll gates with peak prices | Caps |
| Bus, bus lane, tram (Old Harbour), metro, boat (Old Harbour) | On-demand bus |
| Zone charge with a vote, squares (Old Harbour) | – |
| Approval, letters, replaced, retry any year; plates; techs; commissions; plate auction; float | Stay in Office (endless), Daily Jam, time-lapse |
| Growth, Master Plan, habits, expectations; events | Cities 3–5 |

## Who owns what

| Part | Folder | Notes |
|---|---|---|
| Traffic | `src/sim` | Network values, cars, junctions, routing, measurement. Contract: `trafficTypes.ts` |
| City | `src/city`, `content/`, `dev/lab.*` | Implements `CityView` (`types.ts`): commands, demand, mode choice, parking, transit, money, approval, growth, years, bots, saves |
| View | `src/render`, `src/scenes` | Phaser: ground bake, cars, buildings, decks, tools and ghosts, arrows, overlays, camera |
| UI | `src/ui`, `src/app`, `src/audio` | DOM: menu, city map, HUD, cards, review, replaced; flow, saves, sound |
| Art | `src/art` | Painted pictures and their manifest |

## Simulation rules

- Deterministic: seeded rng (`src/sim/rng.ts`), fixed `STEP`, no `Math.random`, no `Date`. The same seed and commands give the same city.
- The hot loop uses typed arrays and mutates them (that is fine here); the network and everything in `CityView` outside `cars` are immutable values.
- A lane is a queue; cars follow the Intelligent Driver Model; they enter a junction only if their exit has room. Keep driving on the right.
- Roundabouts must show their real weakness: one heavy movement starves the next entry. Signals must waste time when one side is empty. A flyover removes its movement from the junction.
- 700 cars at 10 steps a second must take under 3 ms per step on this laptop (a phone is about 4× slower).
- Nothing may lock up for good: a car stuck `GIVE_UP` seconds leaves and counts as lost.

## Money and balance

Money is paper notes, one about a US dollar (November 28; the design's "Real money" has the table and the sources). **One money table per city**: `src/city/defs/saffronMoney.ts`, `content/<city>/money.ts` (`CityMoney` in `sim/types.ts`), read through `src/city/economy.ts`:

- `prices`, `ranges` (min, max, step): what the signs say, in notes. Parking steps 0.5, fines 25, tolls 0.5, fares 0.5 (Seven Hills 0.25), zone 1; one step a month (`desk.ts` checks the step with `onStep`).
- `feel`: notes that feel like one coin of the old game, per stream. **Drivers, approval and the bots still work in coins** (`feltPrices`): at each city's start prices everything they do is exactly what it was. Their own numbers (COST, SHARE, SPREAD, OUTRAGE, PAY_SCORE, FINE_FEAR, bots' FAIR) are not money and did not change.
- `wages`: the level of running money against Saffron Bay. Takings: a drawn car's felt coin banks `RUN_NOTES` (4,000) times `wages` times its stream's share (a drawn car and a drawn day stand for many trips on many days). Wages, upkeep, line running costs, the debt limit, the bailout, the purse rule, commissions, the plate auction and beach shares are written in Saffron Bay's notes in `tune.ts` and scaled by `wagesOf`.
- `works`: building prices against the base prices (`sim/constants.ts` ROADS and CONTROL_COST, `tune.ts` PARKS, TRANSIT, FLYOVER, BRIDGE_PER_CELL, ...). `priced()` scales every building quote; refunds use `worksOf`. Land is `land` a cell (`landAt`), not scaled.
- `budget`: the running budget a month, by year (paid each payday, `settle.ts`). `capital`: the capital grant, by year, paid in `beginYear` as the `capital` line of the books. `c.capital` counts what is left of it: building, land and repairs draw it down first, and `purseLimit` adds it, so unspent capital carries over.
- **Display**: `money()` in `economy.ts` (also `num` in `ui/format.ts`): 1.5, 950, 4,800, 12.5K, 450K, 1.8M, 24M. City texts that print amounts use it.
- **Saves**: version 3. A version 2 save (coins) is brought up once in `saveMoney.ts`: money, books and commissions times `RUN_NOTES × wages`, prices times their stream's `feel` on the city's steps, the purse's fractions dropped, no capital left.
- **Checking a change**: the affordability print (a dev script: per city and year the grants and the prices of the year's new tools). Each year's new tool must be reachable with the year's grant and what the years before could save; change the grant or the budget, not the real prices.

## The projection (the angle)

- Plan (x, y, z) is drawn at `(x, y * TILT - z * RISE)`. `TILT` and `RISE` live in `src/render/projection.ts` and nowhere else; chosen: **about 60 degrees, TILT 0.87, RISE 0.5** ([reference](inkroad/style-reference.png), which is also the colour and calm to match: quiet sand, clean grey roads, wide pale kerbs, cars fairly large).
- Everything flat (ground, roads, cars, arrows) sits in one container with `scaleY = TILT`, drawn in plan. Buildings, decks and trees are drawn upright on top, sorted by their south edge.
- **Build mode:** with a tool in hand, buildings fade to footprints.

## The grid

Roads run through vertices: vertex (gx, gy) is world (gx * 40, gy * 40), and `map[gy][gx]` is that vertex's terrain, drawn as the 40 x 40 square centred on it. Lots and car parks are corner based: world rect = gx * 40, gy * 40, w * 40, h * 40 (`lotRect()` in `src/city/geometry.ts`). Roads stay at least a cell from every lot edge, so `blocked(cell)` is true for gx <= x <= gx + w and gy <= y <= gy + h. All gates exist from year 1.

## Lots and pictures

Art is made per **plot of 2 x 2 cells** (80 x 80 plan px), so any lot of even width and height fills with plots (a 4 x 4 home lot = four plots; the view picks a variant per plot from the lot's id). `home`, `shops`, `office` work this way, levels 1 to 4. Level 1 villas, 2 apartments (3 floors), 3 mid-rise (6), 4 tower (drawn at most 130 px above its footprint's south edge).
Whole-lot pictures have fixed sizes in cells: market 4 x 3, school 4 x 3, hospital 4 x 3, mall 6 x 4, stadium 6 x 5, port 6 x 3, fair 6 x 5, landmark 4 x 3; parks and squares are painted ground of any size. Car parks: lot 3 x 2 (and 4 x 3 for `ride`), multi 2 x 2, under 2 x 2.
A picture is drawn at 2x (a 2 x 2 plot is 160 px wide), anchored at the bottom centre of its footprint's south edge, trimmed to its alpha. Leave at least half a cell of sand between a lot and a road's kerb.

## Style

Pen and ink with watercolour. Painted textures and sprites, generated; code may lay them out (roads are painted ribbons) but never invent flat vector art for what the player looks at. Until the art lands, use quiet flat colours from the palette and keep every picture behind the manifest (`src/art/manifest.ts`) so it can be swapped.

Red means jammed and nothing else. Text: Caveat for hand notes, a plain readable face for numbers. Phones: [mobile-playbook.md](mobile-playbook.md), play held sideways.

## Code rules

Files under 400 lines, functions under 50, no magic numbers (constants), errors handled, `npx tsc --noEmit` clean, vitest tests for sim and city (80% lines there). No em dashes or en dashes in player-facing text; names use plain A–Z letters.

## Routines, parking and the night (the owner, November 26)

The owner: "adding routines to each car in the game, residents should go from place to place (drop kids in the school, go to work, go to grocery after work, relax somewhere on the weekend). We also need a day and night loop. The cars should not disappear, they should park in some spots (on parking, they might decide to park illegally on a small street if there is no parking, they might park on the sand near the beach, just like in real life)."

This section is the build of [Routines](inkroad-design.md#routines-residents-live-real-days-the-owner-november-25); numbers come from [inkroad-routines.md](inkroad-routines.md).

**The clock.** A season is a workday, a short night, then a weekend day, all in phase `day`; the review card comes at the weekend's night. Inside the city the clock runs on through the season (the weekend's plan is timed after the workday), `CityView.clock` counts from 0 in each drawn day, `dayKind` and `dayLength` say which, and `{ t: 'weekend' }` is emitted when it starts. `hour` is 0..24 and wraps: the workday's evening has room for dinner, the small hours (00:00 to 06:00, 16 s, long enough for an evening queue to drain at the day's pace) bring everyone home by road, and the next season's dawn follows the review. Workday `PERIODS` start points stay; `HOURS` may change. Year 1's first spring workday stays the guided one: same jam, same place (the guide tests prove it).

**Households.** Every open home block holds households for good (stable ids from lot id and index, a resident name and animal, one or two grown-ups, perhaps a child at school or nursery, zero, one or two cars, petrol or electric, a tank). Each has fixed places: job (a lot, or a gate for the out-of-town share), school or nursery, favourite shop, restaurant, weekend places. They change only when a place closes or moves. One drawn household stands for about a dozen real ones, as a drawn car stands for `TRIPS_PER_CAR` trips. Their number per block is tuned so a day's car trips stay near today's, and the bots' years stay where they are.

**A day is a chain.** Each household that goes out has a day of stops: home, school (drop-off), work, shop on the way home, home, restaurant, home; a weekend of late mornings, beach, park, `fun`, mall, visits and a meal out. Times come from the city's `RoutineProfile` (a plain nine to five when absent). A car with a driver goes from stop to stop and parks at each; whoever left the car at home goes by bus, on foot or by taxi, and the car stays home. Under a fifth of a tank, the next hop stops at a petrol station on the way (four pumps a station; a longer queue stands on the road and `fuel` shows it). People from out of town, through traffic, lorries and buses stay as they are: in by a gate, out by a gate.

**Cars never vanish.** Every household car is always either on the road or standing in one place (`CityView.parking`), all season and from one season to the next. At night they are at home, or near it. A year start and a loaded save put every car at home. Where a car stands, in the order a driver tries:
- its own space: home driveways, a block's forecourt, a car park, kerb bays (paid where priced);
- `street`: along a small street (type `street`) with no bays near the place, not allowed: inspectors fine it by day, not at night; it does not block the lane;
- `sand`: by a public beach when beach parking is full: free, a worse Parking score, and the beach's Streets points fall when the sand fills;
- `double`: in the lane, blocking it for `DOUBLE_PARK_SECONDS`, then the car stays on the shoulder as before until its driver leaves.
A spot that disappears (a road removed, a kerb taken away) moves its cars to the nearest place, never off the map.

**The view.** `parking` lists each place with its cars (uid, tint, kind, household, and for road places `s` and `side`). A household's car keeps its tint all season, so the player can see the same car leave home and park at the office. The renderer lays out the slots: driveways and forecourts along the lot edge that faces its road, kerb and street cars along the road edge outside the paved width, sand cars on the beach sand by the road, double-parked cars in the outer lane; multi-storey and underground car parks show none.

**Who builds what (Nov 26).** Engine (Opus): `src/city` (not `src/city/defs`). Renderer (Sonnet): `src/render`, `src/scenes`, `dev/fakeCity.ts`. Content (Sonnet): `RoutineProfile` for every city, and the nursery, petrol, restaurant and fun lots in Saffron Bay and Old Harbour (`src/city/defs`, `content/`). Later: a home's residents and a car's whole day in the UI.

## Plots: no sand in front of a gate (the owner, November 26)

The owner, on Palm Row: "if the small bottom plot belongs to the same owner, they left a piece of sand next to their door; if somebody else buys that plot they will block the door. There is space for 4 villas here, not 2, or 2 big ones that take both plots." Every building picture has its gate in the south wall, so a second row of plots would face the first row's back wall. The owner chose **2 big ones**:

- Where a home lot's block (between Council roads) is deep enough for two rows of plots, the lot fills the depth (h = 4) with `garden: true`: the plot pictures stand in the north two rows, and the south two rows are the lot's own front garden (painted ground, palms, a path to each gate) down to the road.
- A garden lot counts only its built half (`areaOf` for homes, so residents, trips, spaces and population stay as they were): no balance change.
- A lot whose road is only behind it, with open sand in front, is left as it is (the player's road decides that side).
- The front garden is painted art, not code (owner, November 26: the code-drawn walls and fountains read far below the map): one `b-<set>-garden1-0..3` picture (2 x 2, open north edge, side walls, front wall with a centred gate, a straight path between the villa's gate and its own) stands under each plot column, an upright sorted by the lot's south edge, and fades with the plots in build mode. `gardenLayout.ts` keeps the wall and gate lines the pictures paint (parking keeps the gates clear).

## Parking manoeuvres: own spaces, no teleports (the owner, November 26)

The owner: "when cars leave parking, other cars shift; they should stay in their places, parkings usually have gaps. Where there is no parking drawn, cars stop unevenly and take more space than in a proper parking. Entering and exiting parking should have proper animation: cars never teleport, they enter the parking spot. They might block traffic while entering a spot, for example parallel parking, and they wait for a gap in the road to exit."

- **Own space.** The city gives each parked car a `slot` in its place when it parks (the first free one near where it came in, with some chance of any free one, so gaps appear) and keeps it until the car leaves. Nobody moves up. `ParkingView.slots` is how many the place has.
- **Unmarked places are uneven.** `street` and `sand` have fewer slots per length than kerb bays (about two bay lengths a car), each slot with its own fixed offset, angle and gap; the city's capacity there matches what is drawn.
- **Road places drive to their slot.** A car parking at the kerb or on a street drives to its slot's `s` (not the place's middle), stops in the outer lane and parallel parks: the lane is held (car state 4) for the manoeuvre (about 3 s), so cars behind wait. Leaving, it waits for a gap in the lane at that point, then pulls out (about 2 s, lane held), then drives off.
- **Off-road places turn in.** Driveways, forecourts and car parks: the car slows and turns in at the access (lane held for the turn, about 0.6 s), then drives the short way to its bay off the road; leaving, it drives to the access, waits for a gap, turns out. Multi-storey and underground car parks: it drives into the entrance.
- **The view animates every move** from the `{ t: 'park' }` event: in from the lane pose to the slot, out from the slot to the lane pose, along a believable path (an S for parallel parking, a turn then a straight for bays), over `seconds`. A car never appears or disappears in a place: it arrives by road, or leaves by road. Cars in state 4 are drawn only by the parked-car layer.
- **Balance.** Kerb bays and street parking now slow the lane while cars park, as the design table always said ("cheap, slows the lane"). Re-check the bots; if a city tips, tune the manoeuvre seconds, not the tests.

## City layout: every gate on its street (the owner, November 26)

The owner, on screenshots of a nursery and petrol station facing open sand with their road behind them, and a staggered villa block whose top row backs onto its road: "the plots are still random." Every building picture has its gate in the south wall, so the layout rule is:

- **A lot's road runs along its south edge**, one cell out (the driveway strip where its cars park). Its driveway (`access`) is on that road only; a road behind or beside a lot does not serve it.
- **The Council builds each lot's front street**, opening no later than the lot (the owner chose this). The player builds what links districts: avenues, junctions, bridges, flyovers, transit, parking.
- **A block holds one row.** Between two east-west streets there is one row of lots (2 deep, or a 4-deep garden lot), all gates on the south street. No lot backs onto another lot's gate; no stacked rows.
- **Rows line up.** Lots in a row share their south edge and tile the frontage between cross streets in whole plots, touching or with a deliberate gap of at least one plot (a park, a square). No stagger, no slivers of sand.
- Big pictures (market, school, mall, port, hospital, stadium, fair) follow the same rule.
- Done for Saffron Bay and Old Harbour for Sunday; Twin Isles, Seven Hills and Cross Rivers after launch.
- **Checked.** A city with `frontStreets: true` (Saffron Bay, Old Harbour) is held to this by `src/city/validateLayout.ts`, part of `cityProblems`: each lot needs Council street vertices on its front row past every gate (x gx+1 to gx+w-1, one cell out), open by its year; nothing in its south strip or behind it in the same block; side-by-side lots share a south edge unless a street, wall or water parts them; no 1-cell sand between neighbours or before a cross street. `node dev/layout.mjs <city> [--year n]` prints the map as text with every problem.
- **Driveways.** In such a city a lot's driveway is only on the road in front of it (`nearestAccess(..., front)`); beach plots and car parks keep any side. A plot moved out of a player's road needs a road (or a Council street of its year) along its new south edge.
- **What it cost.** Frontage is the limit: blocks between the first year's streets (rows 18, 24, 30) hold one row, so Saffron's lots fill nearly every front street and some sit away from their old districts (Stapler Offices in the south east, Salt Flats by the market, the stadium in the north west, the fair in the west sands). Sand for car parks is mostly behind the rows and on plots more than two years ahead.
- **Why trips rose (November 27).** Same households and stops, but the bus lines a beginner draws are named by lots (Acacia Gardens, Pepper Market, Blueprint Offices; Tide Row, Far Shore Offices, Creek Villas, Pepper Market), and the re-layout had put Acacia Gardens beside the market and Creek Villas in the south, so those lines ran from the market to the market. Summer workday riders fell from 73 to 17 (Y6) and 110 to 29 (Y7); those people drove. Moved back toward their districts: Acacia Gardens to (23, 27), Creek Villas to (31, 15) on the main street by the creek (Reed Court and Little Park take Acacia's old row), Almond Flats beside the hospital at (17, 32) (Cumin Court to the west), Coffee Ring Cafe beside the offices at (11, 21). The stadium's street (row 31) now reaches column 12, a second way out on event days.
- **The bots' map, redrawn (November 27).** `src/city/bots/atlas.ts` and the beginner's own lines now follow the new map, each line running one way through what it was meant to serve (homes in the middle, shops and jobs at the ends). Saffron: line 1 is Blueprint Offices > Acacia Gardens > Pepper Market (the offices are west of Palm Town now, not north of the market), line 4 is Stapler Offices > The Great Mall > Almond Flats > Saltbush Street > Cumin Court (east to west along the south), line 5 and the second metro end at Ink Offices (the office on row 8's west end, where Blueprint used to be); road ideas (34, 8) > (45, 8) became (36, 8) > (45, 8). Old Harbour: North Hospital > Tar Street > Compass House > Chart Offices and Harbour School > Rudder Flats > Captains Row > Herring Market (both lots swapped sides), the beginner's third line likewise; road idea (14, 12) > (14, 7) became (14, 15) > (14, 7), from the row 15 street to row 7 (row 12 is houses now). Lots: Stamp Office and Pepper Pot Cafe swapped (the office back beside the main crossroads at (23, 15), on line 3's row 18), Carpet Market (year 2) moved east of Pepper Market to (27, 9) and Salt Flats (year 8) took its place at (17, 10): the sand east of the markets is then within a car park's reach of the full market in year 2 (the advisor's car park answer). A fun lot must be 3 x 2, and the gap by Creek Beach at (31, 32) is 2 cells and in the beach bays' way, so it stays empty.
- **Measured against the old map (November 27).** The old Saffron and Harbour layouts, played under today's engine, do no better than the new ones (Saffron: nobody Y3 x3, beginner Y6 x3, planner end x3; Harbour: nobody Y4 x3, beginner Y6/Y4/Y4, planner end x3). The fall from the November 26 targets came with the routine and parking work, not the layout.
- **Kerbside, not doors.** Taxis stop at the kerb in front of the gate (3 s to drop, 4 s to pick up) and drive to the nearest map gate; a ride home by taxi is fetched from that gate first (`src/city/kerbside.ts`). Lorries park in a lot's front strip or at the kerb like any car, or stop in the lane when everything is full. A car that gives up in a jam pulls onto the shoulder where it is: a household's is driven home from there, anybody else's drives off to a gate. Only a resident whose car is not a drawn household car still goes into its own garage, and a household car out of town still comes out of its home's door.
- **Neighbours and long vehicles.** A slot next to a car that is turning in or driving off is chosen last, and a car waits to pull out only while a touching neighbour on its own row is moving where it would move (`clearToLeave` in `src/city/slots.ts`, from the sweeps in `src/sim/slotGeometry.ts`: a bay car keeps its column, a kerb or forecourt car its length plus the swing past it, a car park's cars share the aisle); it retries on the normal cadence. The renderer's draw-time hold stays as the last safeguard, and a held-back car catches up gently. Vans and lorries take their slot and the next on their row (`ParkedCar.span`) and stand between the two; a lone slot never takes one, and lorries never use car parks.
- **One source of truth for spaces (November 27).** `src/sim/slotGeometry.ts` (pure, no Phaser) lays out every home, forecourt, surface car park and beach: the city's capacity is exactly its drawn slots (`Spot.layout`, `spaces` never more) and the renderer draws exactly those slots. Pitches hold a car with a visible gap. A two-row car park keeps a gate lane clear in its near row; a car drives through the gate, along the aisle and backs into its bay (`aisleRoute`), at `AISLE_SPEED`. `test/parking-drawable.test.ts` checks every listed car is drawn and no two bodies overlap, spans included.

## Car motion rules (the owner, November 27)

The owner, on screenshots of cars crossing both lanes diagonally into a forecourt and through a taxi: "this still makes movements that are not possible for real cars… let's rebuild it, here are some more screenshots of impossible magic cars".

The rules (kinematic bicycle model, IDM, SUMO practice), in plan px: the drawn car is 16 px = 4.5 m, so 1 m = 3.56 px (`src/sim/kinematics.ts`).
1. A car moves only along its heading, forward or in reverse: no sideways slip (test: heading within 0.1 rad of each frame's move).
2. Heading changes only while moving; radius never under `R_MIN` = 5.2 m = 18.5 px (test: 90% of it).
3. Reverse only inside a parking move, at walking pace: 1.5 m/s = 5.3 px/s, played at `GAME_PACE` (below).
4. Speed on a curve at most √(a·R), a = 3 m/s² = 10.7 px/s², played at `GAME_PACE`² (the sim's own corner rule, `TURN.lateral` 100 px/s²).
5. Pulling over (a kerbside stop, double parking, a pump queue) is a forward S, not a slide.
6. Turning across the oncoming lane waits for a 3 s gap and holds that lane while crossing.
7. No two bodies overlap, moving, manoeuvring or parked.
8. Into and out of a space along arcs of at least R_MIN and straights, gears explicit: back into a kerb space with an S from a point ahead of it, line up on a bay's column and go straight in, square to the kerb.
9. Drive on the right; turns start and end in the proper lane.
10. Reversing is slow (the owner, phase B): every reverse leg at walking pace at most, REVERSE_MAX = 1.5 m/s at the game's pace (6.65 px/s), accelerating and stopping within the jerk limit. Planned at 94% of it, because the body's middle swings a little faster than the rear axle on a bend. Lab rule `reverse too fast`, limit REVERSE_MAX (2% sampling slack).
11. Never reverse across a lane of traffic (the owner, phase B: "nobody crosses two lanes moving backwards"). A reverse leg stays off the road (a space, a driveway, a forecourt, an aisle, the kerb) or in the lanes on its own side, up to the inner edge of the outermost lane (2 px of paint). So a far-side space is entered nose first, forward across the road after a 3 s gap; a car leaving a driveway for the far direction backs into the near lane only, stops, then crosses forward with a gap; kerb parking backs in from its own lane. The exception is turning round on the road (a three-point turn at a dead end, or on a street where the free spaces are across it): there reversing across the road is the move itself, so the driver waits until the road is clear both ways (3 s each) and walks it. Lab rule `reverses across a lane` (a reversing body reaching past the inner edge of the outermost lane on its side; turns of over 130 degrees excepted).
12. Parking speeds (the owner, phase B), real values at the game's pace: turning in at a gate, driveway, forecourt or kerb space at most 15 km/h; car-park aisles and lot accesses at most 10 km/h (every move is driven at 9 km/h, `REAL_LIMITS.manoeuvre`); the last straight into a space at 5 km/h (`creep`); reverse 1.5 m/s. The car brakes in its own lane first (the sim's approach to a stop is capped at 15 px/s, `DRIVEWAY.speed`), and the cars behind keep back (`PARK_ROOM`). Sources: car parks are commonly signed 5 to 10 mph (8 to 16 km/h); a driveway turn at 15 km/h is the low-speed turning speed of road design guides (AASHTO's 10 to 15 mph for tight turns, rounded down for a 5 m radius); 5 km/h and 1.5 m/s are walking pace. Lab rule `too fast while parking`: once a manoeuvring car has left its lane line, forward over 15 km/h (5 km/h within 6 px of its space).
13. No loops, ever: a planned path may turn at most 1.5 x its net heading change + 110 degrees (room for a parallel park's S), unless the move is meant to turn the car round; a goal within 45 degrees of the heading and ahead is reached by a forward S only (no cusp, no reversing); the planner prices gear changes, total turning and every swing of the wheels, so a longer, gentler path beats a short, twisty one. Lab rule `loops` per move.
14. Collision-free by construction: every move is planned against the real ground of its place and against every standing body (parked cars where they are drawn, cars queued or stopped on the road). A pull-out waits until its own lane is clear of bodies along the stretch it sweeps and every car coming could stop short of it comfortably, and (across the road or turning round) for a 3 s gap the other way; the lanes it crosses are held while its body is in them. A way out that does not fit waits and looks again (once a second, 12 times) before taking the best there is.
15. Double parking and stops on the road: the car stops in its lane, a little toward the kerb at most (the paved edge, never the parked row); a stop just ahead on its line is not a manoeuvre (it simply comes to rest), and it leaves forward along its lane, never turning round where it stands. A car a few px off its line (3 px sideways, 6 px along, 0.15 rad) is no move either.
16. A driver parks on the kerb of its own direction: routed to a kerb space it is reached in the lanes on its side; when every free space is on the far kerb it goes round (with no way round in reach, it turns round on the road as in rule 11) and parks from that side.
17. One collision rule (phase B, round 3): every move played off the lanes (into or out of a space, a building's mouth, a stop on the road, a turn round on the road) is checked over time, body box against body box, against every other move under way, a car waiting at the lane edge (its pose and its way into the lane) and every parked body. A move that would touch one waits, is planned again or goes another way (a stop on the road stops past it; a car with no way into its space puts it in its building); it is never drawn through it, however long it waits (`src/sim/sweeps.ts`, docs/inkroad-vehicle-model.md "round 3").
18. Moving cars treat those moves as bodies: a driver stops short of a move's body where it is, and of where a move on the road will still pass; a pull-out never starts in front of a car that could not stop for it; followers of a car turning round keep their gap to its whole sweep. A car stopped in its lane is a body exactly where it is drawn (it is its own stand-in); a stop on the road never backs up.
19. No wrong-way driving: lab rule `drives against traffic` (a moving car lined up with a road, away from junctions, facing against the lane it is in).
20. A car never waits forever to turn round (the owner, round 5). At a dead end a car waiting to turn round reserves the turn it will make: pull-outs keep out of it and followers keep their gap to its whole sweep. When it truly cannot turn (12 s of looks), it reverses out at walking pace along its own lane to the junction and on into another road there, as real drivers do (`src/sim/turning.ts` `reverseOut`; docs/inkroad-vehicle-model.md "Round 5").
21. Overtaking a stopped car: followers stop behind it with their gap; on multi-lane roads they stop room enough back to pull out and change lane from a crawl or a stand (round 7, `drive.ts` `standsAhead`, `PASS_ROOM`); on a street (to build) when the oncoming lane has a gap long enough for the pass (GAP_ACCEPT, with the obstacle's length) they pull out with a smooth S, pass with clearance and return; never through.
22. Car-park aisles (built November 28): gate → aisle at 10 km/h at most → nose first into the bay; leaving, reverse into the aisle at walking pace, then forward to the gate. Bays face away from the aisle; a move is planned in two stages through a waypoint on the aisle, on the gate, gate lane, aisle and that bay's column only (`src/city/aislePlan.ts`, `moveGround.ts` `aisleRects`), never through a loop. Public beaches the same: a sand track from a gate (along the road with a spur, or away from it, whichever holds more cars), loose bays nose in either side, no lorries. Multi-storey and underground mouths: forward in, forward out. The renderer paints the bays and aisle from the same layout (`src/render/ground/carParkPaint.ts`).
23. One car, one state (round 6): a moving car is its vehicle (rear axle, heading, speed, wheel angle, acceleration); the IDM commands an acceleration inside the car's limits and its progress on the lane is read off where it is. Nothing stops a car dead: a stop it cannot make is braked for at its most and it stands where it comes to rest (past a line if it must); on amber a driver too close to stop goes on. Drivers look as far ahead as they need to stop gently; a lane change needs room for the faster car to brake comfortably plus a third of a headway, and waits while the car ahead or beside is in its way (docs/inkroad-vehicle-model.md "Round 6").
24. A move starts where the car is drawn (round 7): from its last drawn frame and the rear axle's speed at the end of that frame, never from a rounded pose or a mean speed (no jerk where a move joins).
25. A gate is turned into in one move (round 7): the driver aims a turn's radius plus a short stop before a car park's gate and is down to walking pace there, slowing on the turn into its road already where the lane is short; it never brakes past the gate and backs up along the lane.
26. Crossing the far lanes (round 7, changed in round 8): the far lanes are held only once the car sets off into its gap, where its body crosses them (never before: see rule 33), and a lane that cannot be held yet is held as soon as it can; a home bay across the road is driven into nose first.
27. A car that must turn round while it is still driving brakes to a stand on its line, waits for its gap and turns from there (round 7).
28. Leaving a bay square to the road (round 8): it backs out only into its near lane (a quarter turn, its nose towards its way), stops, then drives forward, across the far lane with a gap if its way is that side. An off-road space (home, forecourt, car park, beach) is never a "turn round", so the reverse rule always holds there (`src/city/movePlan.ts` `turnsRoundAt`). On a one-way road a car going to its left kerb keeps to the left lane (`Access.left`, `CarStore.destLeft`) and backs in from the lane beside its space.
29. Mouths (round 8): a multi-storey's or underground's mouth is fixed by its access, and turned into like a gate (a turn's radius before it, at walking pace): forward in, hidden for the stay, forward out; no backing along the lane.
30. Junction conflicts are geometry (round 8): two turns conflict where the bodies driven along them would ever touch (body box against body box along the actual clothoid turns, `src/sim/turnSweeps.ts`), with two tables: a car's body, and the widest bus or lorry for pairs only a wide body makes touch (two cars may turn side by side, never a bus beside anything).
31. No slot on a turn path (round 8): a kerb, street or off-road slot a turning bus or lorry would sweep is never offered (`src/city/slotTurns.ts`).
32. Short lanes and long bodies (round 8): a gate spawn needs room for the drawn bodies, never in front of a body still reaching back over the lane's end, and enters in the lane its first turn needs; a car stopping at a line keeps clear of a car whose long body still reaches back over it (`path.ts` `lineTails`); on a bend a wide body and the car in the next lane do not drive side by side (`src/sim/bendBeside.ts`).
33. Courtesy by city (the owner, November 28: "when a car leaves a parking spot (or enters the road) cars on both sides wait. They should not… In the Middle East about 95% will not wait"). See "Courtesy by city" below.
34. Nobody stands in a running lane for good (round 9, the coordinator's gridlock). A car standing in its lane (double-parked, a delivery, a taxi, a move into its space that did not fit, a driver who gave up) drives on after 40 s of clock (`src/city/laneStands.ts` `STAND_MOST`): its stay ends (its next leg or home), a household car with nothing planned drives home to another space, anybody else's to the nearest gate; a taxi with nobody to take drives off too, deadheading or not. Setting off, it drives straight off along its lane when its S back to the line keeps meeting a body or a move (12 looks, or 5 for moves), its own lane counts as held (its stand-in: the cars behind are queued for it, not traffic to wait for), and when its way is behind it and no turn round fits for 12 looks (or no gap both ways for 20 s), it drives on the way it faces to the nearest gate ahead (`awayIfStuck`). A stand-in steps aside for the spawn and goes back exactly where it stood if the car cannot set off yet (`traffic.lift` / `settle`; a put-back by access could find no room and leave the car unprotected). A stop on the road is never in the junction mouth behind it (`kerbside.ts` `clearOfMouthBehind`). Guard: `test/standers.test.ts`, Saffron Bay and Old Harbour year 1, do-nothing bot and planner.
35. No stand in a junction's mouth, no wait on a stander for good (round 11). A driver never gives up first at a line or just out of a junction (`src/sim/motion.ts` `atMouth`); a stop pushed on past standing cars into the mouth ahead comes to rest where the car stopped (`kerbside.ts` `stopClear`); a car drawn standing in the carriageway counts as standing in its lane (it drives off or on); a car that cannot turn round where the road goes on takes another way, backs out of a dead end along 150 px at most, and after 12 s no longer keeps its turn free. Guard: `test/deadlocks.test.ts`, Saffron Bay years 1–3 and Old Harbour years 1–2, planner, seeds 1–3 (docs/inkroad-vehicle-model.md "Round 11").

### Courtesy by city (the owner, November 28)

- **Nobody waits in advance.** Road cars never slow for a car waiting to pull out of a space, a driveway, a gate or a side road. They brake only for a body that has entered their lane, by the IDM. A pull-out into its near lane holds no other lane; a car crossing the far lanes holds them only once it sets off into its gap. Gone: the far lanes held 2.5 s before a crossing car went (`HOLD_EARLY`), the forced go after 12 s at the edge with the traffic stopped by its hold (`CROSS_PATIENCE`), and the 8 s cap on a pull-in's wait (`GAP_WAIT_MAX` is now 30 s of looking, never a forced hold).
- **Courtesy is each driver's draw.** When a car waits to come out, each driver coming decides once (seeded by the two cars, so the same run every time), with the city's share, to stop and let it out. A courteous driver who sees it far enough ahead to stop at ease stops short of where it comes out (`src/sim/letOut.ts`); nobody else slows. At yield junctions and on a green left turn the old let-through after `YIELD.courtesy` / `SIGNAL.courtesy` is now the same draw for each driver it would go in front of (`grant.ts` `letThrough`).
- **Impatience, not holds.** A waiting driver takes a smaller gap the longer it waits (from 4 s, smallest at 16 s): any car coming that can still brake for it, at a braking growing from the planned 8 px/s² (2.2 m/s²) to a firm 14 px/s² (3.9 m/s² played) with a 1 s to 0.7 s reaction; never one that would need an emergency stop, never an overlap (`src/sim/courtesy.ts` `mayGoBefore`, `crossing.ts` `gapAcross`, `laneClear`; at junctions `grant.ts` `noseIn`).

| City | Like | Drivers who let a car out |
|---|---|---|
| Saffron Bay | Dubai, Abu Dhabi | 5% |
| Old Harbour | Stockholm, Milan, Oslo | 20% |
| Twin Isles | Singapore, Hong Kong | 15% |
| Seven Hills | Istanbul, Bogota | 5% |
| Cross Rivers | US cities | 20% |

The table is `COURTESY_BY_CITY` in `src/sim/courtesy.ts` (by city id; the motion lab uses Saffron's 5%). Sources: a Dublin observation found about 1 in 5 drivers let others in; a London junction study found 31% yielding (Poulter et al., University of Greenwich 2026). Lab scenario `drive.pullout.busy`.

**Step 2 phase A (November 27): moving cars are the vehicle model.** Every moving car is drawn by the kinematic bicycle of docs/inkroad-vehicle-model.md (`src/sim/drawn.ts`, frames in `CarsView.frames`, played by `drawnPose.ts`); junction and ring turns are clothoid turns at a car's planned radius, the sim's speeds stay inside the model's limits (accel 2.5, brake 3.5 m/s², jerk 3 m/s³, curve and steering caps per track). The season test holds moving cars to the vehicle invariants (`test/vehicle/frameRules.ts`); manoeuvres and three-point turns keep the rules below until phase B. The glide described next is gone.

**Step 2 phase B (November 28): parking and turning round are the vehicle model.** Every move into or out of a space, a building's mouth, a stop on the road, and every turn round on the road is planned with Reeds–Shepp on the place's real ground and played once by the tracker (docs/inkroad-vehicle-model.md "Step 2, phase B"); the city holds the lane for the part the body is in it, the view draws those frames, and the car stands where the move ended. Rules 10 to 16 above are the owner's for this phase; the fixed holds, `PLANNED_TIMES`, `HONEST_SWINGS`, `ROAD_STOPS`, the kerb swing and the drawn-path code below are gone (the paragraphs below are history).

**How it is built.** `src/sim/drivePath.ts` (Dubins CSC words, arcs, straights, gears, a path played backwards), `src/sim/parkPaths.ts` (the moves: kerb S, bay column, a bay along its road, car park gate and aisle, double parking, a mouth, a three-point turn where no U fits), `src/sim/parkMove.ts` (`planMove`, paces and the time each gear leg takes). The renderer (`manoeuvrePath.ts`, pure `manoeuvreCore.ts`) draws exactly that path, heading on its tangent. Moving cars glide between sim steps along a Hermite curve whose tangents are the two headings (`glide.ts`), so no step shows a slide. Forecourt cars all face the way the near lane runs (`slotGeometry.ts`): from that lane a car backs in with an S, from the far lane it swings round forward.

**How it is tested.** `test/motion.test.ts` (with `motion-helpers.ts`) plays the teleport test's three seasons and samples every drawn car at 6 frames a sim step through the renderer's own pure code, counting each rule. It is a ratchet (counts may not rise; `MOTION_STRICT=1` wants zero). `MOTION_LOG=n MOTION_RULE=slip` prints the cases; `MOTION_PLAN=1` compares the city's seconds with the drawn plan's. Where and in which situation: the motion lab (docs/inkroad-motion-lab.md, `npm run motion`, dev/motion.html), tiny scripted scenarios through the same code.

| Rule (Saffron Y3 / Y6 / Old Harbour Y4) | before | after |
|---|---|---|
| slip, manoeuvring | 5097 / 12105 / 12879 | 1 / 4 / 0 |
| too tight, manoeuvring | 2609 / 5757 / 5704 | 21 / 64 / 30 |
| turns in place, manoeuvring | 126 / 324 / 275 | 5 / 27 / 15 |
| slip, moving | 4283 / 10762 / 6840 | 265 / 103 / 205 |
| too fast on a curve, moving (played pace) | 16050 / 71766 / 28002 (at real pace) | 365 / 1824 / 850 |
| too tight, moving (junction corners) | 8436 / 22428 / 15000 | 8319 / 25089 / 15983 |
| reverse too fast + jumps, manoeuvring | 3328 / 7798 / 6854 (reverse) | 6543 / 16940 / 14965 |
| bodies overlap, manoeuvring / moving | 61, 124 / 277, 583 / 512, 290 | 132, 136 / 607, 1013 / 1495, 365 |
| cuts across without a gap | 41 / 339 / 385 | 77 / 560 / 792 |

**Round 2 (November 27): in the code, switched off until the bots are rebalanced.**
- `GAME_PACE` 1.25 is measured, not picked: a street's free speed is 62 px/s against a real 50 km/h street (49.4 px/s). An avenue gives 1.35, a highway 1.15. Manoeuvres play at this pace: reverse 6.7 px/s, forward 17.5 px/s on an R_MIN arc.
- `PLANNED_TIMES` (`src/city/manoeuvre.ts`) is off. When on, the lane is held only while the body is in it (`roadSplit`, `src/sim/parkMove.ts`), and the off-road part runs unheld. It also does these:
  - Off-road arrivals stop by their slot's column.
  - Kerb cars stop and pull out an S ahead of their slot.
  - Double-parking and door moves are timed from their paths.
  - Pull-outs hold as long as the real spawn pose needs (`holdLonger`).
  - A car turning across the road waits for a 2.4 s gap (3 s real) and holds the far lanes (`src/sim/crossing.ts`).
  With it on, the drawn path's own pace is kept, but the paths are long and the holds with them:
  - home bays: 13 s held, about 110 px of path;
  - forecourts: 8 to 9 s held;
  - leaving a street space: 10 s held;
  - double parking: 25 s of drive, three-point turns when it leaves the other way.
  The beginner bot falls from year 7 to year 3; neither the crossing waits nor the door holds cause this. Next: shorter paths (pull-out direction for double parking, forecourt aim), then switch it on.
- `ROOMY_CORNERS` (`src/sim/netCore.ts`, with `FILLET` 15 in `roadShape.ts`) is off. It grows a junction until a right turn is an R_MIN arc: too tight (moving) in Saffron year 3 falls from 6.3k to 4.2k. Its cost: the do-nothing city is lost in year 3 and the beginner bot ends in year 6.
- Fixed in the engine: forecourt cars alternate their facing again (facing all one way lost the do-nothing city in year 3). The far-lane case uses a three-point turn (`kTurn`).
- A kerb pull-out S is now 2 driveway lengths long, and a redirect slide stretches with its offset.

| Rule (Saffron Y3 / Y6 / Old Harbour Y4), final with both switches off | count |
|---|---|
| slip, manoeuvring | 13 / 23 / 16 |
| too tight, manoeuvring | 77 / 151 / 166 |
| turns in place, manoeuvring | 10 / 36 / 23 |
| reverse too fast + jumps, manoeuvring (the city's short holds) | 6935 / 18121 / 18231 |
| too fast on a curve, manoeuvring | 1547 / 4589 / 3728 |
| slip, moving | 274 / 107 / 202 |
| too tight, moving | 8195 / 24655 / 15950 |
| too fast on a curve, moving (at 1.25 pace; the sim corners at 100 px/s²) | 12758 / 56848 / 20917 |
| bodies overlap, manoeuvring / moving | 167, 142 / 570, 1014 / 1537, 346 |
| cuts across without a gap | 83 / 558 / 1123 |

**Fix round 1 (November 27): behaviour bugs, proven in the motion lab (docs/inkroad-motion-lab.md).**
- Buses (on, the default): a bus never turns round on the road. `turnBack` (a slide into the other lane, drawn as 226 frames of reversing) is gone from `src/sim/services.ts`; when a stop has no way on, the bus drives to the nearest gate ahead and turns round beyond the map edge (`GATE_TURN` 6 s hidden, the same vehicle), then comes back in. A long vehicle's stop is never past the point its front can reach (`src/sim/motion.ts` `plan`), so a bus by a big junction still arrives. drive.bus.stop: 692 violations to PASS (defaults), and PASS with the switches on.
- `GAP_ACCEPT` (`src/sim/switches.ts`), separate from PLANNED_TIMES, off for now:
  - A left turn at a junction waits for 3 s real (`LEFT_GAP` 2.4 s) before every oncoming car, not only the first of its lane (`oncomingGap`, `src/sim/grant.ts`). At equal priority, straight-ahead traffic goes before an oncoming left turner (it used to stop at its line for him by ticket order).
  - Turning into or out of a place across the far lanes waits for the gap and holds them with the fixed times too (`src/city/manoeuvre.ts`). The look sees past the junction behind (`arrivals`, `src/sim/crossing.ts`). A car that waited still stays as long (`crossWait`).
  - A kerb slot on a two-way road is aimed at, and left from, in the lanes on its side (`Access.dir`, `runsWith` in `src/sim/routes.ts`, `destDir`). Where no way round exists (`reachableTo`), it falls back to either way, as before.
  - Its cost, Saffron seed 1: nobody is lost in year 3, not 4. The beginner falls from year 7 to 6, greedy from 4 to 3, and the planner from 2.3 to 1.7 plates a year. The do-nothing city sits on a knife edge between years 3 and 4, so it waits for the rebalance with the other two.
- Left (lab): the dead-end turnaround (the lone car double-parks, then a squeezed three-point turn), the jam give-up (no shoulder), the pull-outs (reverse out of kerb stops), bodies through bodies, and the shapes of standing cars (forecourt parallel, van across slots). park.forecourt.far-lane now stands in its lane until B passes, but `firstManoeuvre` counts that stand as the turn. park.kerb.far-side has no way round in its map: side streets end at gates, and U-turns are only at dead ends and rings.

**Fix round 1b (November 27, unfinished: the motion ratchet and the season test are red, see the last bullet).**
- Root cause found for taxis, jam give-ups, pump queues and double parking (`double` spots): the sim draws a car arriving at a destination slid `DRIVEWAY.slide` (13 px) toward the kerb, while the double pose was the middle of the lane, at the same point: the drawn path went sideways (a spin of loops in 1 s, the taxi's ghost at the kerb) both in and out. Now (`ROAD_STOPS`, new in `src/sim/switches.ts`, off, in the lab's 'on' set): `stopOnRoad` (`src/city/kerbside.ts`) records where the car really stands (`Standing.lat`, `ParkedCar.lat`, `doublePose`/`doubleSlots`): a taxi or a driver who gave up on the shoulder line, a double-parked car or pump queue in its lane, with a forward S ahead when it has to move across; its lane block is where it is drawn; it leaves the way it faces (`facing`, `Access.dir`) to the nearest gate ahead (`nearestGate` with a heading); a car facing away from its way on turns round timed by its drawn path.
- Bare kerbs (`street`): a new `pullover` mode (`src/sim/parkMove.ts`, `pullIn` in `parkPaths.ts`) stops behind the space and pulls in with a forward S; kerb and street cars join the lane ahead of their slot (`aheadOf`, now with the true sideways distance, one-way streets and room before the junction) and leave with a straight forward S (`plainS`), never overshooting and backing up. One-way kerbs face the way the street runs.
- Lab, ROAD_STOPS on with the other three: drive.jam.giveup and park.taxi.drop meet every behaviour expectation (only the generic arrival swerve and squeezed fixed moves stay); park.street.unmarked and park.kerb.one-way meet theirs; park.taxi.pick still turns round (it arrives facing away from its rider's way: a three-point turn is real driving, the expectation asks for forward only).
- Red when this round stopped: some per-rule counts rose in the 'on' set (KNOWN not lowered yet), park.street.unmarked rose 135 to 153 with every switch off (an ungated change in the street path, not found), and `test/motion.test.ts` is over its ceilings (was not run before this round, so it may have been red already). Left: the dead end (needs a real turnaround: `kTurn`'s three 60-degree arcs end where they began on a narrow street), forecourt square-to-kerb, the van across two slots, the far-lane `firstManoeuvre` check, the catalogue generator (`npm run motion -- table`).
- Fixed after 1b: with every switch off the game is again exactly as before 1b (`test/motion.test.ts` green, every lab defaults count equal to KNOWN). The ungated change was `modeOf` in `src/render/cars/parkingSlots.ts`: gating `pullover` had dropped `street` from `parallel`, so bare-kerb cars were drawn as bays. `aheadOf`'s new sideways distance, one-way direction and junction room now run only with ROAD_STOPS (PLANNED_TIMES alone is as before). With ROAD_STOPS a car stopped facing a dead end keeps either lane (`facing`, src/city/manoeuvre.ts): drive.deadend.turn 421 to 165 (122 before 1b). park.taxi.pick's expectation is now 'pulled out forward or turned round with a three-point turn at walking pace' (no way round in its map). Still red in the 'on' set: park.kerb.one-way 160 (121), park.street.unmarked 30 (29), park.taxi.drop 53 (50), drive.deadend.turn 165 (122): each is the moving car's curve speed on the new forward S or lane change. `npm run motion -- table` prints the lab catalogue.

## Real widths, real lanes (the owner, November 28)

Everything is in true proportion: a lane is 11 px = 3.1 m (`LANE`, `src/sim/constants.ts`), so a street is 22 px, an avenue 44, a boulevard 72 and an eight-lane highway 92, more than two cells. Bodies are real widths without mirrors (`WIDTH_M`, `src/sim/vehicleSize.ts`): a car 1.8 m (6.4 px), a van 2.0, a tow truck 2.2, a school bus 2.5, a bus or lorry 2.55, a tram 2.65; lengths stay drawn a little long (a car 16 px = 4.5 m). Pictures are baked at those proportions (`dev/art/build_vehicles.py`). Spaces keep the old count (`COUNT_WID`, `src/sim/slotGeometry.ts`). No lot may stand on a road's paved width (`src/city/validateRoadRoom.ts`): gate highways are one cell where a longer one would reach the lots beside it. docs/inkroad-vehicle-model.md "Real widths and real lanes".

## Driveways and turning round (the owner, November 27)

The owner: "check frame by frame how cars enter and leave the street, they still do magic, they might do very fast rounds around places they need to enter. check how they do U turn". Found by sampling every drawn car of a Saffron year-3 season through the renderer's code: 159 swings of 150 degrees or more, most in a fifth of a second.

- **Parking moves that turn the car round** (a space facing against the lane: a U backing across the road, a three-point turn out of a slot, a double-parking loop) are played inside the fixed 0.3 to 1 s holds: 150 to 160 degrees in 0.2 s at 85 to 150 px/s, a 256 px double-parking loop in 0.7 s. `HONEST_SWINGS` (`src/sim/switches.ts`, off) gives a move whose drawn path turns more than 2 rad (`SWING`, `honestTimes` in `src/city/moveTimes.ts`, and building mouths in `src/city/door.ts`) its path's own time. On, the season test's jumps fall 4322 to 577 and reverse too fast 2613 to 1278 (Saffron year 3), but a trip's seconds include the pull-out, so the Saffron planner's Trips bar falls from 68 to 22 in year 1 and it is lost in year 3: a scoring decision (count the manoeuvre outside the trip, or in its free time) before it can be on.
- **Dead ends**: the U was one Bezier between the two lanes, a 4 px radius at 30 px/s. Now `turnRound` (`src/sim/parkPaths.ts`, track built in `src/sim/nodeBuild.ts`): a forward U where the lanes lie 2 R_MIN apart, else a three-point turn at walking pace, one car at a time (`grant.ts`), stopping at each change of gear (`Track.cusps`, `motion.ts`). The track is sampled every 0.05 px: at walking pace a 4 px track makes the drawn glide wobble (heading against chord).
- **Sideways slides** (lane changes, redirects, pull-outs) are never shorter than an R_MIN S of their offset (`slideLength`, `src/sim/kinematics.ts`). The kerb swing before a stop (`DRIVEWAY.length` 26 px, a 9 px radius) stays: at 40 px a swing that starts mid-step jumps 10 px (test/sim.traffic.test.ts driveways).
- Lab: `test/motion/scenarios.turns.ts` (eight scenarios, `roundsAtPace`). Season test with the switches off, Saffron year 3: too tight (moving) 8195 to 7338; turns in place (moving) rose 24 to 313 (cars creeping behind a three-point turn, the glide's heading against a tiny move).
- Left: the fast rounds by default (HONEST_SWINGS off); the roundabout is driven at 48 px/s on a 19 px ring (√(a·R) allows 22); the far-lane driveway does not wait for oncoming cars; double parking's path loops with ROAD_STOPS off (the 13 px kerb slide against the lane middle); PLANNED_TIMES on drops the planner's Trips bar from 66 to 16 in year 1.

## Difficulty after the realism work (November 27)

The owner kept all the realism (drawn capacity only, the lane holds, nothing vanishes) and asked for the game's own difficulty back. Measured on Saffron Bay seed 1, each mechanism switched off alone in a scratch copy (all bots, years 1 to 10; planner = its mean approval in years 4 to 10, 52 before this pass):

| Mechanism | What it costs | Switched off |
|---|---|---|
| Weekend trips | Weekend car trips scored about 25 points under workday ones (ratio 2.2 to 2.8 against 1.7; for nobody in year 1, 3.3 to 4.8): the workday's evening queue was still on the road after a 4 s night | Planner 63, nobody lasts to Y7, beginner to Y10. The largest share |
| Staying home | Carless grown-ups (one car, two adults) stay home from shops, dinners and visits: weight 10 to 15 a season against 1 to 6 before, at 6 points | Planner +4, nobody Y5, beginner Y6 |
| Sand and street parking | Scored as double parking (22) | Parking bar +8 in year 1, approval within noise |
| Lane holds (park in and out, turns) | Slower lanes | Approval +1 to +3 in some years, within noise |

**The night.** A busy junction passes about one car a second (one car in the box at a time; at 22, 18 a car every 1 s through the night). The planner's evening queue at the workday's close is 0 to 32 cars (Saffron, years 1 to 8, typically under 20); nobody's is 18 to 35. The night between the workday and the weekend is now 16 s (00:00 to 06:00, `WEEKEND_PERIODS.am` 4 to 16, `WEEKEND` 50 to 62, weekend `HOURS` start 24, 30, 30), the shortest that drains a planned city's evening before dawn at the day's pace; a 10 or 13 s night left the queues as they were, and 12 s cost the Saffron planner 5 points. Nobody's and a failing beginner's queues still do not drain by morning: their weekend starts in their own jam, as it should. A time-lapsed night (more road steps per drawn step) drained everything but made cars move and park several times a drawn step, which `teleports.test.ts` rejects; dropped. A Council back lane at column 33 and splitting row 30 off column 22 did not help the beginner and the lane broke the layout rule at Cardamom Kitchen; dropped, the map is unchanged.

Each scoring change, switched off alone on top of the 16 s night (seeds 1 to 3, both cities):

| Constant | Old | New | Reason | Measured on top of the night |
|---|---|---|---|---|
| `TRIP_FELT` (new, `tune.ts`; `feltOf` in `score.ts`) | every trip 1 | work 1, school 1.2, shop, visit and event 0.5, through and lorries 1 | The design: "a late school run hurts Trips most, a missed dinner least". People value time on shopping, visits and days out at under half of commuting time (UK WebTAG values of time). Weighs trips and trips not made in the Trips bar only; ratios, habits and lot tallies are unchanged | Saffron planner 58.3 without, 60.7 with; approvals 1 to 3 points higher across bots |
| `PARK_SCORE.sand` (new) | 22 (as double parking) | 60 | The sand by a beach is free and allowed, "a worse Parking score" than a bay (the design); a desert town takes it as normal | With `street`: Harbour nobody Y3 x3 without, Y5/Y3/Y4 with; Saffron planner 58.4 without |
| `PARK_SCORE.street` (new) | 22 | 40 | Not allowed, but out of the lane; its fine is felt in Cost when it comes, so here it is a nuisance, not a blocked lane | (with `sand`) |
| `START_EXPECT` | 1.35 | 1.42 | Residents count a trip from their own space to the next: pulling out (waiting for a gap, the manoeuvre) measured 0.07 of the free-flow drive on workdays (Saffron, years 1 to 6) | Saffron planner 55.3 without (the planner test fails); Harbour beginner Y6/Y4/Y4 without, Y9/Y4/Y5 with |
| `EXPECT_RANGE` | 1.12 to 1.4 | 1.19 to 1.47 | The same 0.07 | (with `START_EXPECT`) |

Lab after (seeds 1 / 2 / 3; end = reached year 10's end; targets in brackets): Saffron nobody Y3/Y3/Y3 (Y4/Y3/Y6), beginner Y6/Y6/Y7 (end/end/Y7), planner end x3 (seed 1 years 4 to 10 at 60.7), greedy Y4/Y4/Y5 (Y4/Y4/Y5); Old Harbour nobody Y5/Y3/Y4 (Y4 x3), beginner Y9/Y4/Y5 (Y9/end/end), planner end x3, greedy Y4/Y3/Y4 (Y4 x3). Still short: Saffron's nobody is lost a year early and its beginner does not reach the end (its years 6 to 9 lose Trips at column 22's junctions, the night no longer the cause).

**What sends the cars through (22, 18) (November 27, second pass).** Saffron, nobody, seed 1, year 1, every leg that entered the road classed by which arm of (22, 18) its two ends lie on (row 18 west or east, column 22 and the streets north or south of row 18). Legs that need the crossroads on workdays: 120 a season now, 114 under the pre-week engine (+5%), from the same 47 commutes, a little more shopping (53 against 32 a year through it) and dinners, visits and evening shopping that start after 16:00 (about 50 a season starting at t 90 to 130, against 25). The pre-week count of 83 a day was low because that engine took every car still on the road off the map at the workday's end: about 30 cars stood on the crossroads' arms at t 110 (39 at the evening peak) and never crossed. Today they cross in the night and the weekend (127 a season), with the weekend's own trips (about 22 a season) and taxis going to and from their base at a map gate (78 workday legs a year, 40 of them through the crossroads, and every map gate is on row 18 or column 22). The evening peak on the arms is lower now (30 cars against 39). So the crossroads is not chosen by more routes; it is the only way between the city's quarters: in years 1 to 3 the south (rows 24, 30 and 35) reaches anything else only by column 22.

| Change | Reason | Measured (seeds 1 / 2 / 3) |
|---|---|---|
| `scoreTrip` and `scoreLost` skip a taxi's empty run to or from its base (`src/city/score.ts`) | The design says such a run "is not judged, paid or remembered"; `completeTrip` already skipped it, but `endDay`'s late legs and give-ups scored it (Saffron: 4 to 5 weight a season at 0 to 3 points, years 5 to 7) | Saffron nobody year 1 46 to 48; Harbour nobody Y5/Y3/Y4 to Y4/Y3/Y4, beginner Y9/Y4/Y5 to Y10/Y5/end |
| Not in the map (measured, held back): row 24 run on to (36, 24) and a street joining it to row 18 at (36, 18), both from year 1 | The south's second way out: with every lot on its front street, rows 24 and 30 met the rest of the city only at column 22. The new street runs along the creek past Stapler Offices' plot, its row-24 piece is that plot's front street, and the school, Creek Villas and the east gate are then reached without (22, 18). Held back because at column 36 it fails the advisor's jammed-crossroads test, a night test (a shop visitor still standing) and a command test; at column 35 the street touches Stapler Offices' plot | Saffron nobody Y3/Y3/Y3 to Y4/Y5/Y3, beginner Y6/Y6/Y7 to Y7/Y6/Y7, planner end x3 (seed 1 years 4 to 10 at 60.9), greedy Y4/Y4/Y5 to Y4/Y5/Y3 |

Tried and dropped (seed 1 to 3, nobody and beginner): Saffron school runs by car 0.7 to 0.6 (its own note says 60 percent), dinners out 0.45 to 0.3, both: within noise. A lane at column 33 from row 24 to row 30: nobody Y6/Y5/Y3 (too easy for the year 4 or 5 test), beginner no better, and the layout check calls the gap behind Mint Row a sliver. Column 36 north of row 18 opening in year 4 instead of 6: beginner no better. Still short: the Saffron beginner falls in year 6 (approval 48 to 50 in year 5, 35 to 41 in year 6) on every map tried; year 6 adds the port's lorries, two football days, the flyover works and a jump in trips (workday trips 304 to 393).


## Road works close the road (the owner, November 27)

The owner: "we got roadworks stuck there after upgrading to avenue and the cars moving through it. if there are roadworks cars should not be able to pass."

- **Closed.** A road with `works > 0` and no `nightWorks` is closed to cars (`closedForWorks`, `src/sim/roadGeom.ts`). Its links are marked `closed` (`src/sim/world.ts`) and no turn into one is built into a junction's options, so routing goes round it; no trip starts or ends on it (`startLinks` and the fields' seeds skip it, `src/sim/routes.ts`). Junction works stay as they were: slowed, not closed.
- **Cars already on it** drive on and off it (its own lanes keep their way out, `src/sim/relocate.ts`); a car at the line about to turn in asks again; a trip that ended on it ends on the nearest open road. Nobody new enters. In a jam the last can take a while to leave.
- **Driveways.** A block keeps its drawn driveway, gate and spaces (`Lot.access`). While that road is dug, its cars come and go by an open road within reach on any side (`tripAccess`, `src/city/places.ts`, cached per network); with none it is cut off by car: no car trips, its parked cars stay. Places on a closed road are not chosen for parking (`spotsNear`, `roughSpot`). Everything reopens when the works end.
- **Buses** drive round and skip stops on a closed road (`openAt`, `src/sim/services.ts`); the drawn line is unchanged.
- **Night works** keep the road open by day, so it is drawn without diggings or cones. The quote says which (`Quote.closes`): "3 months of road works, road closed, open in September" or "by night, road open" (months since the change below).
- Bots (Saffron seed 1): planner years 4 to 10 at 59.0 (58.4 before), beginner still lost in year 7. A front-street block cut off for a whole season cost the planner a point (57.5) until the any-side fallback came in.

## Months and paydays (the owner, November 27)

The owner: "change the reward cycles to months, it will be much more manageable, 4 reward cycles per year is too low." One drawn day a season and the game's length stay; the day settles three times.

- **Calendar.** `City.month` is 0..2 within the season (`CityView.month` is 0..11 in the year, 0 = March). The season is still the day: weather, routines, happenings, art, the review card, letters and the year review.
- **Paydays** at season clock 60 (after the morning peak), 120 (the workday's midnight) and 182 (the season's end, `settleSeason`). The first two run `settleMonth` from `stepDay`; the day goes on.
- **Money.** Each payday pays `monthPart` of the season's car parks, transit, staff and interest and of the grant (three parts that add up to the season's sum). `City.ledger` is this month's books, `City.books` the last three months (at a review, the season's; the review card shows them with tonight's spending). Purse limit, float price, the beach's thin books and the bots read the three months together, so a season's totals are what they were. `forecast` is a month: "+7 next month".
- **Approval.** `City.opening` holds the dawn's bars and approval. Payday k moves them k/3 of the old day's step from there, toward the day so far (`reportDay`, the special rules' bends in, their side effects undone). The last payday is the old step exactly. One-off jumps (ribbons, the freeway dip, the zone vote, the beach) go through `bump`, which moves the opening too.
- **Works** run on the clock since "Roads wear, repairs by hand" below (`Road.worksEnd`, `TransitLine.ends`, `Project.ends`). Counted in paydays still: a burst pipe (to the season's end), the old freeway's digs (its pieces become parks at night) and works in saves from before.
- **Commissions** count months (`monthsLeft`, `endsMonth`) but are judged at the review, where their day's numbers are. The zone vote and the minibus protest stay in seasons: both are decided at the review.
- **Saves** are version 2 (`month`, `books`). A save in a day keeps its paydays: it restarts at dawn with the dawn's approval, gives back what drivers paid, and skips the paydays already had. A version 1 save loads at the start of its season (a review's at its end), works and deadlines ×3, its last season's books spread over three months (`src/city/saveUpgrade.ts`).
- Test: `test/months.test.ts` (12 paydays a year at the three points; Saffron years 1 to 4 and Harbour and Rivers year 2 end each season exactly where they did with one payday; saves).

## Roads wear, repairs by hand, works on the clock (the owner, November 27)

The owner: "the economy is too scarce ... what's Upkeep, I'm spending a lot on this. can we do it manual instead: if a street is broken I need to repair it, if I don't do it in time people complain, but people complain based on how frequently the road is used." In his Saffron Bay year 2 upkeep was 27 of 51 coming in a season. Then: road works last one fixed month, and make the game easier.

- **No road upkeep.** `upkeepCost` is gone; roads cost nothing a month. Car parks keep their running cost (`PARKS[kind].upkeep`, 2 to 9 a season), booked as `parks` ("Car parks"). Mending is its own line, `repairs` ("Repairs"), spent by `repair` and `replace`. `forecast` no longer takes upkeep off. Old saves' books say `upkeep`; `booksOf` (`src/city/save.ts`) moves it to `parks`, so the save version stays 2.
- **Use.** `RoadStats.cars` (`src/sim/measure.ts`): cars that drove onto a road this season (live), or the last season's at night. `c.measures.roads` keeps the season's at its night.
- **Wear in every city** (`src/city/rules/ageing.ts`, `WEAR`). At the season's night each road on the ground not under works loses `season + perCar × cars per lane` (a lane's share: a wide road spreads them). `normal` 0.006 + 0.00045 a car: Saffron Bay's busiest streets carry about 90 cars a lane a season and reach 60 of 100 in about 9 seasons (year 3); the quietest tenth (about 5) are still at 70 after ten years. `old` (Cross Rivers, `rules.ageing`): 0.012 + 0.0005, bridges ×1.4, its roads start worn (`ground.ts`), bridges under 22 carry no lorries. Saffron's roads start new, so year 1 (the tutorial) has nothing worn. Under 70 a road is slow (`wornFactor`, now in every city, down to half speed on a ruin; `shapeNet` keeps link speeds following condition); under 45 holes come, by flow, as before.
- **Complaints follow use.** `wornStreets`: `AGE.streets` (35) × Σ (cars × hurt) / Σ cars, hurt = (0.7 − condition) / 0.7: the share of the season's driving on worn roads, weighted by how bad. A worn road nobody drives costs nothing. `busyWorn` lists the roads by their part (last season's cars): residents complain about those of 0.3 points or more ("The road by Palm Row is all holes", kind `worn`; `pothole` lines too), Dewy names the worst ("Road by X is crumbling and busy: repair it", `problems.ts`), and `SpecialView.ageing` (now in every city) carries `cars` and `hurt` for the panel and the bots.
- **Repair** everywhere: from under 85, five days of works (closed, or open by day with night works), as new after (Cross Rivers: +0.35 up to 85, and Replace, one month). Price `newPrice × 0.4 × (0.6 + wear) × night rate`: a 10-cell street at 50 of 100 costs about 18 coins (inflation on top), a busy avenue about twice that; mending every road of the town would cost many times the busy few (`test/repairs.test.ts`). Widening a road gives it a new surface.
- **UI.** Road panel (`ageingBlock`, `src/ui/panels/special.ts`): Good (80+) / Worn / Poor / Broken (under 40) with a bar, "Busy and worn: people are complaining" with its Streets cost, Repair with its price and "5 days of road works, road closed". The Condition map is the Repairs map in every city (`flow.ts`): colour by condition, faint where nobody drives.
- **Works on the clock.** `MONTH_SECONDS` = a season / 3 (60.7 s), `cityTime` (`src/city/clock.ts`) = season seconds since the city's first dawn (between days it stands at the next dawn, so works begun at a review start with the next day). `roadDig` and `worksEnd` (`commands/shared.ts`) set `Road.worksEnd`, `Project.ends`, `TransitLine.ends`; `tickWorks` (once a second, `run.ts`) and every payday open what is due there and then ('opened', cones go, ribbons). Lengths are in the one table below (`WORKS` in `city/tune.ts`, days; stored as fractions of a month, `DAYS_PER_MONTH` = 30). `Quote.opens` = `monthAt(end)` (the text names a month only for a month-long job). The road panel counts the days left from `worksEnd`. A save keeps the end on the city's clock: a day saved half way restarts at dawn and its works end at the same moment of the season as they would have.

### Road works (one rule, the owner, November 28: "all the roads done instantly, or at least fast, everything consistent")

A day of works is `MONTH_SECONDS / 30` (about 2 s of clock), so 5 days are about 10 s. Every road or junction job is the same shape: pay, the road is dug up and closed (not by night: then it stays open by day), painted with works, and it reopens at `worksEnd`.

| Job | Length | Closes? |
|---|---|---|
| New road (every piece it makes), widen/upgrade, repair, one-way on/off, bus lane on/off | 5 days | the road |
| Remove road, street into a square | 5 days, then the road goes (a `Job` in `City.jobs`, `src/city/crews.ts`; the refund comes at the end) | the road |
| Junction control change (roundabout, signals, smart) | 5 days | the roads that meet there (the box is shut by shutting its arms); where that would cut a block or a map gate off (`cutsOff`), it stays open with the junction's `works` (slow speed) and says so |
| Burst pipe (`run.ts` `startDay`) | 5 days | the road |
| Flyover / underpass | 1 month | nothing: the deck is built beside the road |
| Replace a road (Cross Rivers), freeway to boulevard | 1 month (the freeway counts in paydays, as before) | the road |
| Tram 6, metro 9, boat 3 months | unchanged: not road jobs | |

- **Night crews** (`precast`) halve a road job (5 days to 3, a month to half a month; `jobMonths`); they no longer make upgrades instant. Transit lines and the freeway keep their old rounding.
- **No second job** on a road or junction under works ("Men with shovels are here already").
- Old saves: a road saved with `works` in months and a `worksEnd` opens at that end; `City.jobs` is optional in a save.
- Junction works have no paint of their own: the arms carry the works paint.
- **Easier** (the owner): `EXPECT_RANGE` max 1.47 → 1.55, and from the end of year 5 0.1 more a year (`expectMax`, a big city gets used to its traffic); `STREETS.project` 2.5 → 1.5 (flyover dust); `FUMES.lorriesMax` 8 → 5 (the port's lorries). The Council grant is unchanged: removing upkeep alone doubles a careful player's spare money.
- **Doing nothing must lose** (follow-up, after the motion work): with wear and complaints from 60 the nobody bot lived to year 6 on seed 1. Complaints and the slowdown now start at 70 (`AGE.worn`, `WORN.from`) and a ruin drives at half speed (floor 0.62 → 0.5): untended busy roads cost Trips as well as Streets. Seeds 1 / 2 / 3: nobody Y4 / Y3 / Y6, beginner end / Y7 / Y8, planner end ×3, greedy Y5 ×3.
- **Months test.** `City.oncePaid` (tests only) pays a season's bills and moves approval once, at its night, and keeps one page of books: `months.test.ts` plays each city both ways and compares them, instead of numbers recorded before months.
- **Bots.** The planner mends up to 3 busy worn roads a review (0.2 points or more, keeping its reserve); the beginner mends the one Dewy names (0.3 or more, keeping 30). Rule moves offer repairs only of roads worn enough to mend, Replace only in Cross Rivers.

## The junction table, rebased (phase C, November 28)

The real vehicle model (real widths, accelerations, turns at about 16 px/s, lane holds for parking) roughly halved every junction's capacity, and no number in `src/sim/tune.ts` wins it back: the headway from 1.1 s down to 0.3 s adds 0.04 cars/s, signal timings (cycle 14 to 32 s, amber, red, left gaps, the amber sneak) move a street signal by under 0.05. The limit is the time each car spends in a box that real turns made bigger and slower. So the table is rebased (`dev/captable.ts` `LOAD`, `test/sim.capacity.test.ts`): cars a second through one four-arm crossroads, every arm full (`node dev/simbench.mjs cap`).

| Junction | Designed (old cars) | Measured at HEAD c2accefe | Rebased (now) | Why |
|---|---|---|---|---|
| Street yield | 0.62 | 0.42 | 0.38 | Courtesy by city: nobody stops to let a give-way car out, it waits for a real gap |
| Street roundabout | 1.05 | 0.60 | 0.62 | Physical entries and ring: a real single-lane roundabout with every arm loaded takes about this |
| Street signal | 1.00 | 0.53 | 0.46 | One lane each way, left turners in it; real single-lane signals with permissive lefts lose the same |
| Street smart | 1.12 | 0.49 | 0.47 | Same ceiling as signals (the design); it wins on waits, not on a full junction |
| Avenue yield | 0.65 | 0.45 | 0.51 | As the street one |
| Avenue roundabout | 1.22 | 0.60 | 0.63 | As the street one |
| Avenue signal | 1.75 | 0.66 | 0.67 | |
| Avenue smart | 1.90 | 0.67 | 0.70 | `SIGNAL.smartMin` 2.6 to 4 s (a real minimum green) |

Loads rebased with it (about 0.55 of the old): one left turn dominating 1.4 to 0.6 cars/s, a calm hour 0.7 to 0.4. Heavy-left rows at 0.6: roundabout 0.44, signal (split 0.6) 0.40, smart 0.39. Calm waits at 0.4: roundabout 4 to 5 s ("hardly waits" was under 2: slowing to 16 px/s for the ring counts as waiting), smart 3 to 13 s against a fixed signal's 21 (smart must stay under 0.6 of it). The split still matters (0.68 against 0.4: a third of the wait). A flyover for the heavy left still beats every street control: 0.59 to 0.61 cars/s (all that is offered; "over 1.1" rebased to "over 0.55"), its wait under half.

Orderings kept: on avenues smart ≥ signal > roundabout > yield; a flyover beats every control; yield waits badly, the split matters. **Not kept: roundabout ≈ signal on streets.** A street roundabout now carries about a third more than street signals (real single-lane roundabouts do beat signals with permissive left turns); getting signals back level needs a protected left phase or left-turn pockets (`signals.ts`, `nodeBuild.ts`), not a number. Waiting for round 8's courtesy change: the yield rows, the yield and fixed-signal calm waits (kept on the old loads), `sim.starve`, and `sim.traffic` "a heavy movement starves the next roundabout entry" (a light flow now waits 3.9 s for the ring's slowdown, the test wants under 3).

Tests rebased with the table: `sim.swap` "the grade turns green" (the jam 1.3 to 0.75 cars/s, after the swap 0.5 to 0.25, the day 140 to 180 s: a roundabout drains about 0.5 cars/s); `sim.features` "a breakdown on an avenue" (cars still arrive while it stands, at least half as many as with no breakdown, where it wanted two in 28 s).

**Trip time is not manoeuvre time** (`src/city/legs.ts` `movedSeconds`, `Leg.moved`). A trip's seconds leave out the car's own played moves (out of its space to the lane edge and into the lane, or out of a building's mouth): driving, not delay. Waiting for a gap still counts. The move into the space at the end was never counted (the trip ends where the car leaves the lane). In Saffron year 1 these moves were 13 to 18 s of a 45 to 65 s trip.

**A drive is judged against a real car's free drive** (`driveSeconds`, `src/city/modes.ts`; `Leg.drive`, used by `scoreTrip`). A lone car on Saffron Bay's empty roads (years 1, 4, 8: 150 to 170 trips each, one car every 12 s) drives d / 27.7 + 17 s for a crow's distance d (the traffic's own estimate agrees, 0.88 to 0.99), 1.9 times the planning formula (d × 1.25 / 54 + 3, made for the old cars), so an empty town scored as a jam. Drives are judged by d × 1.25 / 35 + 16; walks and rides keep the old yardstick, and households still plan their day by it (changing that moved the routines, the guide's jam and the parked-car view).

**Trips with no car are not made** (`adopt`, `src/city/demand.ts`). A trip from home that is not a household's day (a swim, a match, the guided day) takes a free car of that home; with none it stood at its door 40 s and was lost (since commit a4627094 a car only leaves from a space or a recorded garage): about 30 of 95 car trips a Saffron season, at the lost-trip weight. Now it is not made. (Any free car, not only the right kind, made the tutorial's jam too big to clear: kept to the kind.)

**Where the city still fails (not a number).** Saffron Bay year 1 jams by its second season for every bot: 60 to 120 cars stay on the map all day, few trips arrive. Found with probes (season by season, junction by junction):
- Cars that stand in a lane for good: a car that gave up (stuck `GIVE_UP` 60 s) pulls over into a `double` spot (`pullOver`, `kerbside.ts`) and is parked with `park(uid, Infinity)`; a deadhead taxi off a drop-off waits there to pull out; a car whose way into its space does not fit is kept in the lane (`keepAtRoad`, `manoeuvre.ts`). Their pull-outs need their own lane clear behind them, and the next standing car is in it: a row of them never leaves. 20 to 50 such cars by the end of Saffron year 1 (5 deadhead taxis in a row on L27 by the (30, 42) roundabout lock the planner's year 2: 120 s waits, 5 cars a season through).
- Parking moves on the main roads hold the lane 8 to 20 s each (L10, the west gate road into (30, 28)).
- Cutting demand by 35% (households 0.46 to 0.3, gate traffic ×0.6) did not stop the jam forming and moved approval 3 to 7 points, so demand is unchanged.

Lab (Saffron seeds 1 / 2 / 3, year reached; HEAD c2accefe → now): see the table in the phase C report; all bots are still lost in year 3, year-1 approval 23 → 27 to 34.

## Flow overlay: per lane, honest congestion (the owner, November 28)
The overlay paints each lane of each direction on its own, along its own lane centre (`laneOffset`), so a jam in one direction, one lane or one junction approach shows only there. Measured in `games/inkroad/src/sim/laneMeasure.ts` (`LaneStats`, `city.laneStats(road)`); the road-level `roadStats` (approval, speed tolls, advisor, bots) is derived from the lanes, so those rules still read one number per road.
- **What counts:** only cars really driving the lane. Left out: parked/double-parked/broken-down/manoeuvring cars, cars finishing their trip on that link (slowing into a space, driveway or gate), cars slowing in the last 60 px for their junction, and cars stopped for less than 16 s (one other signal phase: a normal red). A car held 16 s or more on the link counts, so a real queue appears, a red light does not.
- **Level of service** (speed ratio of those cars against free speed, smoothed over 9 s): >= 0.7 green, 0.4-0.7 amber, under 0.4 red.
- **No overreacting:** a lane with under ~3 cars, or without a queue of ~3 crawling cars (or ~4 slow cars), floors at amber (0.45), fading in and out smoothly. One car turning into its house on a quiet street can never turn it red.
- **Drawing:** one strip per lane, width by that lane's share of the direction's flow. At far zoom (far > 0.5, phones included) a direction is one strip: its worst lane's colour, all its lanes' flow. The road panel shows one speed per direction (named by compass) and each lane when a direction has more than one.
- Night shows the last day's mean per lane. Tests: `test/flow-lanes.test.ts`.

## Phase C, part 2: where approval went (November 28, on c72c3d07)

Measured with a probe on every scored trip (Saffron seed 1, the nobody bot, year 1; points lost from the Trips bar's day mean, by cause; the bar is that mean stretched):

| Season | Trips mean | Lost to slow road trips | Lost to staying home | Lost to give-ups | Trips mean after |
|---|---|---|---|---|---|
| Spring | 67 | 3 | 26 (32 stayed) | 4 | 76 |
| Summer | 47 | 21 | 29 (33) | 3 | 63 |
| Autumn | 42 | 16 | 40 (62) | 3 | 59 |
| Winter | 41 | 17 | 35 (38) | 8 | 57 |

Staying home was the largest cause: 15 to 30 work, school and shopping trips a season chose `stay`, because a car's minutes are its real (slower) drive while staying home is weighed by the planning time. Weighing staying home by the real drive brought the cars back onto the road, jammed year 1 harder (summer mean 47 to 37) and broke the guide's "clear" step and a parked-car view test, so it is not done; a trip not made scores 30 instead of 6 (`STAYED_SCORE`). Slow road trips: a car's ratio against the real free drive is 1.36 at the first dawn. Changes (`src/city/tune.ts`): `START_EXPECT` 1.42 to 1.6, `EXPECT_RANGE` 1.19–1.55 to 1.37–1.73, `TRIP_CURVE` softer (a quarter late 40 to 64 points), `TRIPS_STRETCH` from 36 ×1.8 to 30 ×1.6. Demand is unchanged: cutting it by a third took the tutorial's jam away (the advisor's and the guide's first morning).

Tests rebased: `sim.capacity` yield rows (above) and calm waits (yield over 9 s and twice a roundabout's; fixed lights 3 to 15 s at 0.3 cars/s); `sim.starve` avenue and boulevard rings stand up to 36 s (26 and 32 measured: nobody on a wide ring lets an entry in now); `advisor` reads the first morning at 70 s, where the jam now is (it was 44 s); Seven Hills' express test has no roundabout at (6, 16) (its ring cannot grow round an avenue's real lanes: Goat Terrace is on its corner) and waits out each job's road works.

Faults found (motion or behaviour, not tuned around):
- **A give-way entry never gets out.** `sim.starve` "so does a street giving way to a bigger road": a street meeting an avenue with 60 + 60 cars a minute lets 0 cars out of the side street in 110 s, and still 0 at 33 + 33 (1.1 cars/s two ways, where a real side road gets several hundred an hour). Patience (`PATIENCE` 0.4 to 0.2) changes nothing: the gap rule is in `grant.ts` / `letOut.ts`.
- **A taxi stands on a roundabout exit for good.** Saffron seed 2, the planner to year 5: from summer about t 100 a taxi stands on exit `X53:0` at s 42 of the (30, 10) roundabout, `stuck` climbing past 500 s, never giving up; that exit's users queue (the lab: 56 s waits, 3 cars a season).
- **A planner's roundabout locks.** Saffron seed 1, the planner's year 1, then year 2's summer at t 70: the roundabout at (17, 28) (ring R47, entries E97 and E98) has a car stuck over 20 s on every arm and on the ring (R47:A48:5); 30 give-ups a season follow, and the planner's year 2 falls to 25.
- **A car leaves a space before its move into it ends** (`parking-manoeuvres` "tells every move…", when more cars drive: out at 16.10 s, its in-move ends at 16.68 s).
- **Beach visitors stay away** (`beach` "summer fills the shore"): of 14 summer trips to the Pearl, 13 stay home: out-of-town cars weigh the drive and the car park at 186 to 258 minutes against 115 to 180 for staying away, carless locals a taxi at 125 to 224 against 74 to 110. Not tuned: it is the staying-home weighing above.
- **Roundabouts the bots build make year 1 worse than doing nothing.** Saffron seed 1, the beginner's year 1: it puts roundabouts at (30, 42) and (17, 28); its Trips bar falls 69, 32, 22, 17 over the seasons (19 s waits at (30, 42)) where the nobody bot's stays at 45 to 76. With the lock above, this is why the beginner and the planner do worse than nobody.

Lab after (year reached; end = year 10's end): Saffron nobody Y4/Y4/Y4, beginner Y3/Y3/Y6, planner Y7/Y3/Y6, greedy Y4/Y4/Y4; Old Harbour nobody Y4/Y4/Y3, beginner Y8/Y5/Y6, planner Y6/end/Y4, greedy Y4/Y3/Y4. Before (c72c3d07): every bot lost in year 3, year-1 approval 25 to 37.

## The Office (November 28)

- **Reviews report, the Office controls.** `src/ui/cards/review.ts` shows books, approval, complaints, the goal line and Next season (plus an Office button, and one quiet "Prices and policies are in the Office." line on the first review of a session). `yearEnd.ts` keeps the verdict, plate auction, technology and licences. Everything that sets something lives in `src/ui/office.ts` (the panel: its own element in the play root, z-index above cards, `.office` in `css/hud.ts` and `css/phone.ts`) and `src/ui/officeParts.ts` (prices, speed-toll limit, policies, commissions, zone vote, float). Click actions are `src/ui/deskActs.ts`, shared by nobody else now. The rail button is in `Tray` (`data-act=office`, NEW ribbon when an offered commission has not been seen).
- **Commands open all day.** `prices`, `policies`, `commission`, `float`, `vote`, `tollLimit` have no phase check (the desk is still shut in `replaced` and `cityDone`). `licences` and `tech` stay year-end.
- **Price pace: one step a month per price.** `City.priceBase` is now refreshed at every payday (`run.ts`, after `settleMonth`) as well as at the review; `priceLimits` allow base plus or minus one step, so a price that moved this month cannot move on until the next payday (stepping back to the base is allowed). The refusal text is `PACE_WHY` ("One step a month: next change after the payday"); the Office reads it to say which prices wait.
- **Guide and advisor.** Scripts that pointed at review controls are now day steps (stage 0) that look at `[data-act=office]` until the Office is open, then at the control. The advisor's "night" answers are `{ t: 'office', sel }`: it opens the Office and points at the control.
- **Bots** still set prices at the review (their move lists check `phase === 'review'`); nothing changed for them. Monthly paydays only refresh the base, so their outcomes did not move.

## Roundabout or signals (November 28)

The owner: keep real build costs, and make the choice right the way an engineer makes it. Delay and capacity were already in the sim (the junction table above: a street roundabout carries about a third more than street signals). Added: running costs, room, crashes, and the advisor's rule.

**Figures** (US dollars a year, one intersection; a note is about a dollar; estimates marked):

| What | Figure | Source |
|---|---|---|
| Signal power | about 3,000 | FHWA Roundabouts: An Informational Guide (FHWA-RD-00-067), 3.7.3.2 |
| Signal controller and detector upkeep | 400 to 1,200 | ITS JPO cost database (itskrs.its.dot.gov); NCDOT memo about 1,000 with loops, reviews and power |
| Retiming | 2,500 to 3,100 every 3 to 5 years | ITS JPO cost database |
| New controller | about 13,500, every 10 years | ITS JPO cost database; FHWA-RD-00-067 2.1.7: a signal lasts about 10 years, a roundabout about 25 |
| Signals in the game | 6,000 a year: **500 a month** | the sum, rounded |
| Adaptive (smart) signals | about 10,000 a year O&M (ITS JPO, 2026 estimate for AI adaptive control); install 8,000 to 65,000 | ITS JPO; FHWA ASCT overview |
| Smart signals in the game | **850 a month** | |
| Roundabout upkeep | no power or timing; landscaping, signs and markings a little dearer than at signals (FHWA 3.7.3.2); lighting similar | FHWA-RD-00-067 2.1.7, 3.7.3.2 |
| Roundabout in the game | **125 a month** (1,500 a year, an estimate) | |
| Inscribed circle diameter | mini 13 to 25 m, urban compact 25 to 30 m, urban single-lane 30 to 40 m, urban double-lane 45 to 55 m | FHWA-RD-00-067 Exhibit 6-19 |
| | compact 28 to 36 m | UK DMRB CD 116 |
| Crashes after conversion | single-lane rings -51% all, -73% injury; two-lane -29% all, -31% injury (11 US sites) | FHWA-RD-00-067 Exhibit 2-1 |
| | -35 to -47% all crashes, -72 to -80% injury crashes; Persaud 2001 (24 sites): -38% all, -76% injury, about -90% fatal and incapacitating | IIHS roundabouts topic page |

**Running costs** (`src/city/junctionCosts.ts`): `CONTROL_RUN` notes a month at base wages, scaled by the city's `wages` (`wagesOf`). Paid every payday on their own lines of the books, **Signals** and **Roundabouts** (`Ledger.costs.signals`, `.rings`; old saves read 0 for both). The quote carries `monthly`; the junction panel shows "Then 500 a month to run" under each control, "Runs at" under the one standing, and the land part of a ring's price. In Saffron Bay a few junctions cost a few hundred a month against a 60K budget: small, as in life, but every month, and they show on the books.

**Room** (`src/city/commands/ringRoom.ts`): the sim's own ring (`ringOuter` plus the widest pavement; the sim's geometry is unchanged) is sampled every 4 px; what lies off the crossroads' arms (asphalt and pavement) is new land, bought at the city's land price at the junction (`landAt`). The sim's street ring is 22 m across (25 m with its pavement), an avenue's two-lane ring 36 m: smaller than a real single-lane ring, so the land is small (Saffron year 1: 13K of a 813K quote, about a third of a cell). Any sampled point on water, rock, old walls ('h'), a park or a beach refuses the ring and names it ("No room for a circle: the water is in the way"), flashing the cell; buildings and car parks were already refused (`blockedFootprint`), as were circles inside the old quarter and junctions too close together (`roundaboutFits`).

**Crashes** (`src/city/crashes.ts`): the game had no junction crashes (only breakdowns, swans and potholes counted). Now, on a day of bad weather (`c.weather.speed` under 1: rain, fog, snow, sandstorm), each junction of three arms or more rolls once a second: `0.004 x (1 - speed) / 0.3 x busy x share`, busy = its arms' mean flow over 12 (at most 2, as the pothole roll), share = 0.49 for a single-lane ring, 0.71 for a two-lane ring, 1 otherwise (Exhibit 2-1, all crashes: the game's crash is a bent bumper). At most 2 a day (`c.weather.crashes`). A crash counts in `stats.crashes` (Streets, `STREETS.crash` 4 points each), leaves a `crash` sore (a resident's "Bent bumper near ..."), and shows an incident marker. Saffron Bay's first bad weather is year 3's sandstorm. Not tuned: the balance pass decides the rate.

**The rule** (`src/guide/advisor/junctionPick.ts`, pure): from the junction's measured movements (`inflow`): one side over 52% of the cars → signals ("Most cars come from the west: signals give that road a long green, where a roundabout would keep the side roads waiting for a gap."); an arm that is a boulevard or motorway, or an avenue with the junction at 0.5 cars a second or more (most of a ring's 0.62) → signals; a roundabout refused for room → signals; otherwise → a roundabout ("Traffic comes evenly from all sides: a roundabout lets them take turns without stopping."). Signals mean smart ones when open. If the toolbox lacks the pick, the other is offered with its own why. The advisor offers only this control (with its why under the button), then the flyover, the detour, widening and transit as before; the junction panel shows the same line ("Dewy: ...") once the junction waits 4 s or more, and in Saffron year 1 its ribbon follows the rule. The year-4 signals lesson starts only at a junction the rule gives to signals, and says the rule's why. In Saffron years 4 to 8 the rule gives even crossroads (top side 0.33 to 0.45) to roundabouts and the 0.80 to 0.85 ones to signals.

Tests: `test/junction-costs.test.ts` (running cost charged monthly, a ring's land, a ring refused where water stands in it, crash share, the rule for even, dominant, no-room and big-avenue flows, the advisor's one control with its why); `test/repairs.test.ts` and `test/city-flow.test.ts` count the new lines; `test/guide.test.ts` year 1 green.


## Selecting and rebuilding part of a road (the owner, November 28)

The owner: "Selection should work from junction to junction. You should also be able to transform just part of the road without having to transform the whole, for example by placing an avenue on top of the street."

**Why a tap used to follow the drawing.** The network is already cut at every node of 3 or more roads (drawing a side street splits the road there), so a piece never ran past a junction. What a tap picked was one `Road` piece, and a piece ends wherever a drawing ended: carrying on from a dead end leaves a plain join (a node of two arms) that is never healed, and a road drawn across open ground stays one piece until something meets it. So the selection was "the stroke you drew", not the road between junctions.

**A stretch** (`src/sim/stretch.ts`): the pieces of one road from a stop to a stop. Stops: a node of 3 or more roads, a map gate, a dead end, a flyover ramp, and a join where the road changes (type, one-way and its direction, bus lane, kerb bays, lorry ban, ministry roads, the old freeway, a tunnel). Bends and plain joins are not stops. `stretchOf` gives the pieces in order with each one's direction along the stretch; `stretchLine` the line end to end. The network still keeps pieces: per-lane flow, works, saves and the sim are per piece underneath.

- A tap selects the piece under the finger as before (`Selection` keeps its id); the outline (`render/overlay/selectLayer.ts`), the road panel and every button act on its stretch. Panel numbers (`ui/panels/roadStretch.ts`): cars a minute is the busiest piece's, the queue all pieces' together, speed rows per lane cars-weighted with each piece's direction turned to the stretch's, drivers' origins and goals from every car on any piece (`CityView.trace` takes several ids).
- Commands take `stretch: true` (upgrade, remove, square, one-way, kerb bays, toll, bus lane, lorry ban). Without it a command acts on the one piece, as before (bots, guides, old replays). One-way sets each piece's `dir` so traffic runs one way along the whole stretch. A toll is one gate: on goes on the tapped piece, off takes every gate off the stretch. Flat prices (signs, a gate, kerb bays) are paid once for the stretch; per-cell ones (widening, bus lane, removal, a square) over its cells, land at a joint bought once.
- Widening a stretch heals its inner joins: it is one road again, under its lowest id (`healJoins`; the panel's selection follows it).
- The road tool, the road-act tools and the remove tool show and act on the stretch too.

**Drawing over part of a road** (`road` command with `over: true`, which the road tool always sends; `src/sim/netRebuild.ts`, `src/city/commands/rebuild.ts`): the drawn path is cut into runs along built ground roads and runs over new ground (`runsOf`).

- The old road is cut at both ends of each run along it (`cutAt`); the pieces wholly inside take the new type (`coveredBy`), with works and a new surface; the rest keeps its type. Joins inside the rebuilt run heal into one road; cuts nobody needed (both sides alike and untouched) heal back.
- An overlap that ends less than 2 cells short of a node runs on to it (`snapEnds`): no stub of the old road.
- The part along a road is priced as Widen prices it (`commands/widen.ts`: the new road less 75% of the old per cell, wider land at 35% per step, a wider bridge, the night rate), only for the overlapped cells; the part over new ground as a new road; one quote, one set of works, the noise warning on the whole line. The tool's label says "Rebuild as an avenue".
- The same refusals as Widen: ministry roads, old walls (`rules.widen`, `h` ground), works already running, no room beside, the roundabout it joins; "It is one already" when nothing would change. Pieces already of the drawn type are skipped, not refused.
- Without `over` (bots), a drawing over a road is refused as before.
- With the road tool, a tap on a road of another kind still offers its whole stretch rebuilt; a second tap along it draws from the first tap and rebuilds just the part between.

**Width-change joins: the lane drop** (`src/sim/nodeBuild.ts` `dropsLanes`, `src/sim/drive.ts` `considerLane`). Where a plain join runs from a wider road into a narrower one and the wider piece is at least 80 px (2 cells) long per lane that ends, the ending lanes (the kerb lanes) lead nowhere: drivers choose the lanes that go on (`lo`/`hi`) and change lanes before the join, as at a real merge taper; a driver still in an ending lane near its end moves across from a crawl or a stand when the lane beside has room, as round a parked car. A wide road straight from a map gate (the ministry's highway into town, where cars come on in every lane; Saffron Bay's year 6 highway of 6 cells meets the avenue so) and shorter wide stubs keep every lane joined into the narrow road as before: with the drop there too, Saffron Bay year 6's motion counts moved (manoeuvre overlaps 640 to 987, moving 3234 to 1948), so the old maps are left as they were. The ground draws the taper (`taperPath`); the markings (`render/ground/markings.ts` `laneDrop`) carry the centre line across it and paint lane-ends arrows on each ending lane, bending towards the lane that goes on.

**Saves**: nothing new is saved; roads cut by a rebuild are saved as their pieces, like any split, and old saves load unchanged.

Tests: `test/stretch.test.ts` (a tap covers junction to junction past a stroke join; pieces in order and the right way round; widen and remove one stretch only; one-way the same way on pieces drawn both ways; a stretch of two pieces priced as one road; an avenue over the middle third makes street, avenue, street with width-change joins; the price is the overlapped cells' only; along then off the road is one quote; no stub; refusals; without `over` as before; save and load), `test/roadTool.test.ts` (a second tap rebuilds the part between), the motion lab's `drive.width.change` (both lanes of an avenue merge into the street's one lane at each end: no overlap, no stop at the join, no motion-rule breach, both switch sets; it starts at zero in the ratchet).
