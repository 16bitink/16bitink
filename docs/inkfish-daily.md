# InkFish: daily level ("Today's Dive")

InkFish's daily level, following [the daily playbook](daily-playbook.md) and built like [InkSnake's](inksnake-daily.md). **Approved for building 2026-12-15** with the recommendation on each question below, and the owner's one ask: *the days must be different enough* (see [Variety](#variety-the-owners-ask)).

**Why:** site stats (2026-12-14, last 30 days) show dailies are the only thing that brings players back. 6 of 14 InkSnake daily players came back on a later day. Across all games it's 17%, and InkFish is at 11% (12 of 107). InkFish gets the most new players of any game, so it gets the next daily.

## What a day is

One level, the same for everyone on that local date. It's free and needs no account. Owners can play past days from the archive. It goes on the site-wide `/daily` calendar next to InkBrick and InkSnake.

- **Ranked by time to win** (`clearBetterThan`). `breakIn` and `shells` are sent as 0.
- **Every dive starts small** (radius 18, `START_SIZE`) and regrows through the zone's 3–5 stages. No rule may start the player bigger. The validator rejects a daily whose first stage isn't `START_SIZE`.
- **Any zone may host the daily, the paid ones too,** as in InkSnake. Every zone's art, fish and giant are in the client already; only the campaign recipes are server-only. On a paid zone the end card adds "The Kelp Forest is chapter 3 of the full game".

## The dials

Every day sets each dial. At least three change from yesterday. That's automatic: the goal follows the weekday, a rule never repeats within 7 days, and a zone never within 3.

| Dial | Values | Notes |
|---|---|---|
| **Season** | winter, spring, summer, autumn | `seasonOf(date)` from `packages/game-sdk/src/calendar.ts`. Picks the zone pool and the look |
| **Zone** | the 10 chapter zones | From the season's pool (below). Its jellyfish, crawlers, cover, food fall, sea events and giant come with it |
| **Fish** | the zone's own fish; a **guest** (1–2 a week); an **event** fish | A guest is another chapter's fish, with its own stats and ability (table below) |
| **Goal** | grow, food fall, marked fish, school rush, giant | All exist today (`objective.ts`, `twists.ts`). All rank by time |
| **Rule of the day** | one from the table below | Never twice within 7 days. The season tilts the odds |
| **Cast** | which of the zone's species come, and how many | From the zone's full roster, every debut already in. Sizes from the chapter's level 5–9 |
| **Sea events** | 1–2 of the zone's three | Today they come from the level's place in its chapter. A new `events` field lets a day name them |
| **Items** | up to 2 helpful + 1 harmful | From every item unlocked by the zone's last level. Never `chum` (fishing bait, not a treat) |

The seabed, rocks and cover are already seeded by the level id (`seabedFor(level.id)`), so `daily-YYYY-MM-DD` gives every day a new seabed for free. A redo sets a new `seed`.

### Guests

A guest must make sense where it swims. The deep fish don't come up, except the lanternfish at night (it really climbs to the surface every night).

| Fish | Can guest in |
|---|---|
| inkling (tide pool) | seagrass, kelp |
| goby (seagrass) | tide pool, reef |
| perch fry (kelp) | tide pool, wreck |
| butterflyfish (reef) | seagrass, wreck |
| young tuna (wreck) | reef, drop-off |
| mako pup (drop-off) | wreck, reef, twilight |
| lanternfish (twilight) | drop-off, wreck, kelp: only with Lights Out; midnight |
| viperfish, loosejaw, snailfish | the deep zones next to their own |

In winter, guests come from winter zones only.

## Season pools (northern hemisphere, meteorological seasons)

The deep has no seasons: below 200 m the water is about 4 °C all year. So the four deep zones are in every pool.

| Season | Sunlit zones | Deep zones | Look |
|---|---|---|---|
| **Winter** (Dec–Feb) | tide pool, kelp, wreck | twilight, midnight, abyss, trench | **Sunlit zones get a winter sky:** snow falls above the surface and melts on it, a pale sky, snow on the shore. Underwater stays as it is. Deep zones unchanged ("It's always snowing down here: marine snow") |
| Spring (Mar–May) | tide pool, seagrass, kelp, reef | all four | The campaign look |
| Summer (Jun–Aug) | tide pool, seagrass, reef, wreck, drop-off | all four | The campaign look |
| Autumn (Sep–Nov) | tide pool, kelp, wreck, drop-off | all four | The campaign look |

- **Deep zones: at most 3 days in 7,** and never on Monday. They're dark, and a week of night would feel samey.
- Winter has 7 zones, so it doesn't hit InkSnake's "4 places carry the winter" problem.

## Rules of the day

The line shows on the card before the dive, in the HUD's goal line for the first 5 seconds, and in the tomorrow teaser. **Data** rules are written into fields the engine already reads. **New** rules are engine work.

| Rule | Line (as the player reads it) | Effect | Kind | Made by | Seasons / zones |
|---|---|---|---|---|---|
| `plenty` | Plenty: twice the small fish | Staple weight ×2, `maxFish` ×1.3 | easy | data | all |
| `cleanWater` | Clean Water: only helpful things sink today | `items` = helpful kinds only | easy | data | all |
| `coldWater` | Cold Water: every fish is slower, you too | All fish and player speed ×0.8 | easy | new (speed multiplier) | **winter only** |
| `frenzy` | Feeding Frenzy: your frenzy never cools down | Frenzy doesn't drain between meals | easy | new (small, `logic/frenzy.ts`) | all |
| `baitBalls` | Bait Balls: schools rush in every half minute | Bait ball every 30–40 s | easy | new (`events` field + gap) | all |
| `glowBloom` | Glow Bloom: the deep lights up around you | Bloom event all level long | easy | new (`events` field) | deep only |
| `current` | Strong Current: the water pulls you sideways | `modifiers.current` | hard | data | all |
| `lightsOut` | Lights Out: you only see what's close | `modifiers.dark` | hard | data | all (winter more) |
| `oneLife` | One Life: a single bite ends it | `lives: 1`, hunters ×1.3 (the `survive` twist) | hard | data | all |
| `hookStorm` | Hook Storm: hooks drop every few seconds | `hookEverySec: 4` (the `storm` twist) | hard | data | sunlit zones only (deep zones have no hooks) |
| `jellyBloom` | Jelly Bloom: the water is thick with jellyfish | Jellyfish ×2 + 4 | hard | data | all |
| `hunted` | Hunted: a big hunter keeps coming back for you | Prowler event every 40–50 s | hard | new (`events` field + gap) | zones with an open-water hunter |
| `winterSwell` | Winter Swell: the current keeps changing sides | A current that flips every 8–12 s, eased over 1.5 s | hard | new (small) | **winter only**, sunlit |
| `warmWater` | Warm Water: every fish is faster, you too | Speed ×1.2 (same multiplier as cold) | hard | new | **summer only** |
| `murky` | Murky Water: a plankton bloom clouds the sea | Dark with the sight ring ×2.2 | hard | new (dark radius param) | spring, autumn |
| `bigFish` | Big Fish Day: fewer small fry, bigger meals | Staple weight ×0.4, mid-size prey ×2 | spectacle | data | all |
| `swarm` | Swarm: tiny fish everywhere | Staple ×3 at its smallest size, goal ×1.2 | spectacle | data | spring, summer |
| `seabirds` | Seabird Day: birds dive again and again | Seabirds event every 35–45 s | spectacle | new (`events` field) | sunlit zones |
| `chili` | Hot Chili: eat a chili pepper to bite anything for 5 s | A chili sinks every ~25 s (fury mode) | spectacle | new (wishlist "fury mode") | all |

**Kept out of dailies:** the dragonfly hatch (bugs as food), `chum` (bait), and any goal of fixed length (the wishlist's "biggest in 90 seconds" never becomes a daily).

## Goals (all ranked by time)

| Goal | What it is | Exists? |
|---|---|---|
| grow | Grow to full size | yes |
| food fall | Grow, and eat N of the zone's falling food before the scavengers get it | yes. Event days swap in a treat (new `food` field) |
| marked fish | Grow, and eat 3 fish circled in red | yes |
| school rush | Grow before the clock runs out. The win time still ranks | yes. Clock = slowest bot win ×1.9, at least 45 s |
| giant | Grow, then eat the zone's giant | yes (Sundays). Bosses are per zone, `logic/bosses/` |

## Weekly rhythm

| Day | The dive |
|---|---|
| Monday | Warm-up: grow, an easy rule, the home fish, a sunlit zone, a short goal |
| Tuesday | Food fall (a school rush instead when a food-fall event day comes in the next 3 days, e.g. Dec 22 before Christmas Eve and Day) |
| Wednesday | **Guest fish**, grow or marked fish |
| Thursday | School rush |
| Friday | **A hard rule** (winter: Cold Water is easy, so Winter Swell, Lights Out or One Life) |
| Saturday | **The odd one:** marked fish with a spectacle rule (Chili, Swarm, Big Fish, Seabirds) |
| Sunday | **Giant day:** the zone's giant with a non-dark rule (the campaign always fights it in the dark) |

## Events (themed days)

The shared calendar is in [the playbook](daily-playbook.md#events-shared). Events are never harder than a Wednesday. Treats fall as a **food fall**, so the existing goal does the work. Each treat is a new `FoodId` with its own lore line. Treats only: no bugs, no dead animals.

**Event fish** are recolours of drawings we already have, worn over a relative's stats and ability (as InkSnake's event snakes borrow a relative). Three are new: the **Christmas wrasse** (*Thalassoma trilobatum*, green with red bars: a recoloured `wrasse`, plays like the butterflyfish), **Valentini's sharpnose puffer** (*Canthigaster valentini*, named after a naturalist, not Valentine's Day: a recoloured `puffer`, plays like the perch fry's spines), and the **spookfish** (the barreleye's other common name: the `barreleye` drawing, plays like the lanternfish). Other events use a fish we have.

| Event | Fish | Zone | Look | Treat (food fall) | Rule |
|---|---|---|---|---|---|
| Christmas Eve (Dec 24) | Christmas wrasse | tide pool, winter | Fairy lights along the shore | cookie crumbs ("A child on the rocks is tossing Christmas cookies") | `coldWater` |
| Christmas Day (Dec 25) | Christmas wrasse | kelp, winter | Fairy lights | candy cane bits | `plenty` |
| Boxing Day (Dec 26) | Christmas wrasse | wreck, winter | Items drawn as wrapped presents | (grow) | `cleanWater` |
| New Year's Eve (Dec 31) | lanternfish (guest: it rises at night) | tide pool, night | Fireworks above the surface light the water | (grow) | `lightsOut` |
| New Year's Day (Jan 1) | lanternfish | wreck, night | Fireworks | (school rush: a race into the new year) | `frenzy` |
| Lunar New Year (2027: Feb 6) | home fish | kelp, winter | Red lanterns along the shore | tangerines | `frenzy` (not `plenty`: Christmas Day is kelp with `plenty`, and hard rule 3 bars the pair within 60 days) |
| Valentine's Day (Feb 14) | Valentini's puffer | tide pool, winter | Hearts | heart candies | `baitBalls` |
| World Wildlife Day (Mar 3) | home fish | reef, spring | | | `plenty`, with prey from every sunlit zone |
| St Patrick's Day (Mar 17) | home fish | kelp, spring | Green | chocolate coins | `frenzy` |
| Easter (2027: Mar 28) | home fish | seagrass, spring | Blossom on the shore | chocolate eggs | `plenty` |
| Earth Day (Apr 22) | home fish | reef, spring | | | `cleanWater` (no litter) |
| **World Oceans Day (Jun 8)** | any fish you've dived with (your pick) | drop-off, summer | | | `baitBalls`. InkFish's biggest day |
| World Snake Day (Jul 16) | home fish | wreck, summer | | | Cast of eel-shaped fish (morays, eels, snipe eels) |
| International Cat Day (Aug 8) | home fish | reef | | | Later: a striped eel catfish as the marked fish (new species art). Decide by July |
| Halloween (Oct 30–31) | spookfish | twilight, midnight | Pumpkin lanterns on the shore above | candy ("from a party boat far above") | `lightsOut` / `murky` |
| Diwali (2027: Oct 29) | lanternfish | twilight | | | `glowBloom` (the water lights as you pass) |

**Fact-check before freezing** (Sonnet agent): the three event fish and their colours, the lanternfish's nightly climb, "spookfish" as a barreleye name, and every date.

## Collection: the Fish guide

The game already has a collection that only grows: the **Fish guide** (`save.seen`, filled as you meet fish). Every species met in a daily counts, the paid zones' too, so a free player's guide fills with fish from the deep. Event fish get a **Visitors** page with the event's stamp. Day milestones (3, 7, 14, 30, 50, 100 days played, any game) give the guide a new cover frame and a calendar stamp.

## In the game

**Where the button sits (the map).** InkFish's map scrolls sideways. The title is top left, "← 16bit.ink" and "Fish guide" are top right, the chapter tabs and depth line are at the bottom, and the offer is bottom right. The daily is a **fixed floating calendar page on the right rail**, between the Fish guide's progress line and the offer. It doesn't scroll with the map and is never a level node.

- The month on a **sea-green header** (no node or button uses green; `ui.ts` has only blue and red ink), today's day big, the day's fish silhouette in a corner, and "Today's dive" under it.
- **Laptop:** 84 × 96 units, under the Fish guide caption. **Phone on its side** (390 px tall): at least 64 css px wide, centred between y ≈ 120 and the offer button. **Phone upright:** under the stacked top buttons, y ≈ 200.
- Red dot and a gentle pulse every few seconds while today is unplayed, a green check once played. Event days show the motif (a candy cane corner, a heart, a pumpkin). No streak words.
- New players start straight in level 1 (`firstScreen`). They see the button when they first reach the map. A challenge link or the site's daily card opens the before card directly.

**Before the dive:** the date, the zone (and "chapter N of the full game" if paid), the fish, the goal, and the rule's line. Then Dive!, Calendar, Fish guide and Map. No tutorial notes: the intro card's "New fish:" and tips are skipped.

**End card** (win or lose; a new daily branch of `ResultScene`, never touching campaign progress):

1. Result and time ("Grown in 1:24").
2. Standing: "Faster than 72% of today's divers" (wins), or "N divers today" (losses).
3. **Challenge a friend** (copies the link). With a challenge: "You beat your friend's time by 9 s!"
4. "N days played", and "N days played: a new guide cover!" at milestones.
5. The **food bank** ("You ate"), as on campaign wins.
6. **Tomorrow:** the zone's name, the fish silhouette, the rule's line, and "New dive in 7 h 12 min" to the player's midnight. From 7 days before an event: "Christmas Dive in 6 days: the Christmas wrasse".
7. On a paid zone: "The Kelp Forest is chapter 3 of the full game" and an Unlock button (new `OfferPlace` `daily_end`).
8. Buttons: Dive again / Try again, Calendar, Map. The level's clip still records, for sharing.

**Phones:** every daily target is 44 css px or more (Dive! and the button 48), with 8 px gaps. Body text 16 px, captions 14 px (`TEXT_MIN` in `packages/game-sdk/src/phone.ts`). A card taller than the screen scrolls rather than shrinks.

## Level fields (contract)

```ts
// games/inkfish/src/levels/types.ts: all optional, campaign levels unchanged
readonly daily?: {
  readonly date: string;          // id is `daily-${date}`
  readonly player: PlayerFishId;  // home or guest; GameScene reads this before zoneInfo(chapter).player
  readonly skin?: EventFishId;    // 'xmaswrasse' | 'valentinipuffer' | 'spookfish'
  readonly rule: DailyRule;
  readonly season: Season;
  readonly event?: EventId;
  readonly number: number;        // stands in for levelNumber(): unlocks, items, cover. The zone's level 10
  readonly tomorrow?: { zone: ZoneId; player: PlayerFishId; skin?: EventFishId; rule: DailyRule; event?: EventId };
};
readonly events?: readonly SeaEventId[];  // overrides the chapter slot table
readonly eventGap?: readonly [number, number];
readonly food?: FoodId;                   // a food fall's food; treats are new FoodIds
readonly seed?: string;                   // seabed and cover seed for a redo; default the id
// Modifiers gains: speed?: number; flip?: boolean (winter swell); sight?: number (murky); frenzyHold?: boolean
```

`chapter` is the zone's chapter (1–10) and `index` is 0. The validator checks every new field and rejects an unknown rule, skin, food or event (the JSON comes from the server). `Season`, `EventId`, `seasonOf` and `eventOn` come from the shared calendar.

## Variety (the owner's ask)

The owner's first InkFish playtest (2026-10-07) said the levels felt the same. A daily that is the same dive with a new label fails the same way. Changing three dials isn't enough when two of them barely show (a cast tweak, an item). So variety is checked by the generator and by tests over the frozen days, not hoped for.

**What counts as a felt change** (the "big dials"): zone, fish (home, guest or event), goal and rule. A changed cast, item or sea event alone doesn't count.

**Hard rules** (the generator rejects a plan that breaks one; a test over each frozen month checks them all):

1. **Next to yesterday,** at least **3 of the 4 big dials** differ.
2. **Against the same weekday last week,** at least 3 of the 4 differ too (Tuesday is always food fall, so on Tuesday zone, fish and rule all change).
3. **Zone:** never within 3 days. The same zone and the same rule never come together twice within 60 days.
4. **Rule:** never within 7 days. Over any 28 days, at least 12 different rules, none more than 3 times.
5. **Darkness:** at most 2 dark days (deep zones, Lights Out, Murky) in a row, and at most 3 in any 7.
6. **Feel spread over any 7 days:** at least 2 hard and at least 1 spectacle day (Saturday's job), and no more than 3 hard days.
7. **Fish:** a guest or event fish at least once a week, and the home fish of a zone is never the fish two days running when the zones are neighbours.
8. **No twin days:** no two days within 60 share zone, fish, goal and rule. Within 30 days, no two share zone and goal unless the rule differs in kind (easy against hard against spectacle).
9. **Cast:** next to yesterday, at least 2 species differ in the starting cast when the zone repeats within the week.
10. **Goal:** the same goal never on 3 of any 4 days. Days of one festival count as one day (Christmas Eve and Christmas Day are one food fall).

**Felt in play, not just on paper:** the bot's run of each candidate records how the dive played: share of time fleeing, meals per minute, deaths by cause, time to first stage-up. The contact sheet shows these next to each day. Two days in a row whose numbers sit within 10% of each other on all four get a yellow flag for the owner.

**The contact sheet** shows each day's 20-second screenshot, so a week of near-identical pictures is obvious at a glance. The coordinator reviews every frozen week before the owner does.

## Generator, bot check and freezing

**InkFish has no bot yet.** It's the biggest new piece. The game logic lives in Phaser scenes (`GameScene.ts`), so a separate headless sim would mean a rewrite. Instead:

- **Autopilot** (`?bot=1`): reads the live scene each frame. It steers to the best edible fish (value ÷ distance), flees any bigger hunter within 220 px (dash when under 120 px), and gives jellyfish, hooks, litter and spiky fish a 60 px berth. It chases food falls, marked fish and, once grown, the giant. It uses its ability on cooldown when a hunter is near.
- **Runner:** `playwright-core` (already a dev dependency, for the promo recorder) opens the game headless with `?bot=1&seed=N&daily=<json>`, steps the game at a fixed 1/60 s as fast as the CPU allows, and reports win, seconds and cause of death.
- **Budget:** 60 days × ~4 candidates × 3 seeds × ~90 s of play ≈ 18 hours of play. At ×8 speed on 6 pages that's about 25 minutes. The spike (build step 1) measures the real speed first.

The rest is InkSnake's flow (`src/gen`, pure; the paid recipes are passed in from `content/paid.ts`, so `src/` never imports them):

1. `seed = hash('inkfish:' + date)`.
2. **Plan:** the event first (its dials are fixed), then season and weekday, then zone, fish, goal and rule. 48 proposals. The one sharing fewest dials with the last 14 days wins, the last 7 counting double. A day whose yesterday is frozen keeps the zone, fish and rule its teaser promised.
3. **Compose ~4 candidates:** cast, sizes (from the zone's levels 5–9), events, items, food, and a goal in growth points. Data rules are written into the fields.
4. **Cheap checks:** the validator, `START_SIZE` first stage, a giant bigger than every other fish, at least one edible species at the start size, and no item, rule or event the zone can't have.
5. **Bot:** 3 seeds, 300 s cap, at least 2 wins. Off the weekday's band, the goal is scaled by (band middle ÷ bot time) and played again, up to 3 times. Giant days tune the giant's size instead. Par = mean win × 1.6.
6. **Freeze** the best to `games/inkfish/content/daily/YYYY-MM.json`. `content/daily.ts` exports `inkfishDaily(date)` (package export `./daily`). `dev/contact.html` shows each day: zone, fish, rule, goal, cast icons, events, items, bot time against its band, and a screenshot the bot run takes at 20 s. Failed days are red. `npm run gen -- --redo <date>` keeps the plan and draws a new seed and cast.

**Starting bands** (bot's mean win, seconds). Set from the bot spike's measurements on 2026-12-15 (see [below](#bot-spike-results-2026-12-15)); Monday, Tuesday, Wednesday, Thursday and Saturday changed, the rest are still the first guesses.

| Mon | Tue | Wed | Thu | Fri | Sat | Sun | Events |
|---|---|---|---|---|---|---|---|
| 35–60 | 45–80 | 50–90 | 45–80 | 60–120 | 55–100 | 70–140 | 40–90 |

Every Monday: freeze another week, read last week's `dailyPlays`, tune the bands, and note each change here with its date.

### Bot spike results (2026-12-15)

Build step 1. **Gate passed:** far over ×6, and every level 1–5 of every chapter won 3 of 3.

**How it works.** `games/inkfish/dev/bot/`: `clock.js` (a virtual clock with a seed, adapted from the promo recorder's), `autopilot.js` (the steering, in the page) and `run.mjs` (the CLI). The game needs no hook and no `?bot=1`: the bot reads the Game scene's fields, points the mouse the way a player does, and calls the scene's public `dash()` and `useAbility()`. Phaser's own loop is stopped and the bot calls `game.headlessStep` at a fixed 1/60 s, so nothing is drawn. The runner starts its own unlocked dev server (port 5197), blocks Vite's live reload (another agent's save would restart a page mid-run), and plays jobs on several pages at once.

```
cd games/inkfish
node dev/bot/run.mjs --chapter 3 --level 5 --seeds 3
node dev/bot/run.mjs --chapter all --level 1,5,9 --seeds 3 --workers 6 --out bot.json
node dev/bot/run.mjs --level-file days.json --seeds 3 --as-daily   # one LevelDef or an array
```

**Speed.** ×17–60 real time per page while playing (deep, dark zones are the slow end), about ×30 on average with 6 pages side by side; a level loads in under a second. Overall: the 90 gate runs (5,185 s of play) took 40 s of wall time on 6 pages (×130), and every level ×3 seeds (300 runs, 5.3 hours of play) took 130 s (×146). The budget above (60 days × 4 candidates × 3 seeds × 90 s) is about 10 minutes, not 25.

**Levels 1, 5 and 9 of every chapter, 3 seeds, 300 s cap** (final bot; mean of the wins; flee = share of time a bigger hunter was within 220 px; stage 1 = seconds to the first stage-up).

| Level | Wins | Mean win (s) | Par | Flee | Meals/min | Stage 1 (s) | Lives lost (3 runs) |
|---|---|---|---|---|---|---|---|
| 1-1 First Doodle | 3/3 | 18 | 60 | 2% | 61 | 4 | |
| 1-5 School Rush | 3/3 | 37 | 78 | 2% | 65 | 11 | eaten 1 |
| 1-9 Nib Narrows | 3/3 | 48 | 145 | 8% | 55 | 14 | |
| 2-1 Long Strokes | 3/3 | 48 | 103 | 12% | 41 | 13 | |
| 2-5 Seed School | 3/3 | 50 | 91 | 12% | 50 | 12 | |
| 2-9 Swaying Lines | 3/3 | 59 | 166 | 19% | 47 | 16 | |
| 3-1 Tangled Lines | 3/3 | 49 | 115 | 2% | 48 | 10 | snatched 1 |
| 3-5 Kelp Rush | 3/3 | 45 | 100 | 4% | 60 | 9 | |
| 3-9 Stipple Stalks | 3/3 | 64 | 180 | 14% | 45 | 15 | |
| 4-1 Coral Scribbles | 3/3 | 55 | 128 | 2% | 43 | 13 | |
| 4-5 Reef Rush | 3/3 | 56 | 109 | 6% | 56 | 12 | |
| 4-9 Grotto | 3/3 | 58 | 195 | 2% | 57 | 13 | |
| 5-1 Barnacle Bay | 3/3 | 48 | 140 | 9% | 57 | 10 | |
| 5-5 Wreck Rush | 3/3 | 47 | 117 | 11% | 51 | 13 | |
| 5-9 Anchor’s Shadow | 3/3 | 66 | 210 | 15% | 57 | 19 | eaten 1 |
| 6-1 The Edge | 3/3 | 65 | 153 | 7% | 46 | 9 | |
| 6-5 Open Rush | 3/3 | 47 | 126 | 11% | 61 | 9 | eaten 1 |
| 6-9 Long Fall | 3/3 | 66 | 225 | 4% | 55 | 13 | eaten 1 |
| 7-1 Dimming | 3/3 | 53 | 165 | 12% | 46 | 14 | eaten 1 |
| 7-5 Twilight Rush | 3/3 | 58 | 135 | 6% | 73 | 11 | |
| 7-9 Silver Shoal | 3/3 | 70 | 240 | 33% | 41 | 12 | eaten 2 |
| 8-1 Ink Black | 3/3 | 70 | 178 | 3% | 50 | 13 | |
| 8-5 Midnight Rush | 3/3 | 58 | 144 | 6% | 50 | 12 | |
| 8-9 Snow of Ink | 3/3 | 83 | 254 | 4% | 51 | 14 | eaten 2 |
| 9-1 The Plain | 3/3 | 81 | 190 | 5% | 46 | 12 | |
| 9-5 Abyss Rush | 3/3 | 76 | 153 | 4% | 58 | 12 | eaten 1 |
| 9-9 Bone Field | 3/3 | 76 | 269 | 10% | 55 | 18 | eaten 2 |
| 10-1 The Crack | 3/3 | 73 | 203 | 7% | 54 | 12 | |
| 10-5 Trench Rush | 3/3 | 65 | 161 | 5% | 66 | 12 | |
| 10-9 Deepest Blot | 3/3 | 83 | 284 | 8% | 53 | 21 | |

**Every goal** (all 100 levels × 3 seeds: 289 of 300 won). Bot's mean win by goal, across chapters: grow 18–87 s (median 59), food fall 37–73 (54), marked fish 41–87 (67), school rush 37–76 (56), one-life levels (the 7s) 41–73 (55), giant 72–118 (94). Below 3/3: the sea devil (9-10, **0/3**), dusk-patrol's food fall (7-8, 1/3), and 2/3 on 3-10 (the lingcod: one run hit the 300 s cap), 6-10 (swordfish), 6-7, 7-7, 8-8 and 10-8.

**The bands, from these numbers.** The cast and sizes of a day come from a zone's levels 5–9, where a plain grow takes the bot 45–85 s. Monday 35–70 → **35–60** (a warm-up in a sunlit zone runs 18–64 s, mostly 45–60). Tuesday 50–95 → **45–80** (food falls measured 37–73). Wednesday 50–95 → **50–90** (grow and marked fish top out near 87). Thursday 45–85 → **45–80** (rushes measured 37–76; the clock, slowest win × 1.9, then lands at 70–145 s). Saturday 55–110 → **55–100** (marked fish 41–87, plus a spectacle rule). Unchanged: Friday 60–120 (the hard rules don't exist yet; the one-life levels give 41–73 s, so a hard rule has room to slow the day), Sunday 70–140 (giants 72–118, the lingcod up to 174 on one seed), events 40–90.

**What step 5 must know.**

- **The sea devil (Abyssal Plain, chapter 9) beats the bot**: 0/3 here, 1/6 in a longer check. A Sunday there fails the bot check. Either keep the Abyssal Plain off giant days until the bot learns that fight, or tune the giant down. Everything else wins 2/3 or better.
- **Par.** The campaign's par times are 2–3.5× the bot's win (the bot sees everything, even in the dark, and never hesitates). Par = mean win × 1.6 is much tighter than the campaign's; check a few days by hand before freezing.
- **The feel numbers are noisy.** Seed to seed, the median spread (coefficient of variation) is 0.70 for flee share, 0.15 for time to stage 1, 0.09 for meals per minute and 0.09 for win time. Compare 3-seed means, and compare flee share in points (say ±3 points) rather than ±10%, or the yellow flag almost never fires.
- **Runs differ a little even with the same seed** (`Math.random` and `Date.now` are seeded, but page timing still moves things). Treat the 3 seeds as samples, not replays.
- **Daily fields.** `--level-file` plays any LevelDef (or an array of them, in one browser session) by adding it as an extra chapter for that start. With `--as-daily` it starts the way a daily dive does instead (GameScene's `daily` start data from build step 2: the day's fish, no campaign save); that path worked on step 2's work in progress on 2026-12-15, so use it once step 2 is in. Fields the engine doesn't read yet (step 3's rules and `events`) are ignored until they land. Give each candidate a unique `id`: it seeds the seabed and labels the results.
- **What the bot can't see:** it doesn't hide in cover to escape, and ignores birds it could leap for. Hook deaths on one-life levels are rare after the fix, but not zero.

### The generator (build step 5, 2026-12-15)

```
cd games/inkfish
npm run gen -- --from 2026-12-21 --days 70 --workers 4   # plan, compose, bot, freeze, shots, audit
npm run gen -- --redo 2027-01-06[,2027-01-08]            # same plan, new seed and cast
npm run gen -- --audit | --tomorrow | --shots
```

Then open `dev/contact.html` on the dev server (one week per row: the 20 s shot, zone, fish, rule and kind, goal, cast, events, items, the bot's time on its band, par or clock, and the four feel numbers; red = failed the bot check, yellow = felt like the day before, dashed = breaks a hard rule). `?date=` on the dev host now plays the frozen day; `?dive=` and `?rule=` still give the samples.

- **Code:** `src/gen/` (dials, variety, book, plan, compose, checks, tune, names; pure, tested), `dev/genDays.ts` (the glue), `dev/gen.mjs` (the CLI), `content/daily.ts` + `content/daily/YYYY-MM.json`. `dev/bot/run.mjs` gained `--shots <dir>` (one JPEG at `--shot-at` seconds) and a `botLabel` per level.
- **Planner:** each day takes its best plan in date order (fewest rules broken, then the freshest of its 48 proposals), then any day still breaking a rule is re-chosen against all the others until none does; an attempt that runs long starts again with fresh proposals. 70 days plan in 1–2 minutes. It never freezes a plan that breaks a hard rule; `test/dailyFrozen.test.ts` checks every rule over every frozen month.
- **Bends of the weekly rhythm.** A Tuesday before a food-fall event day (within 3 days) races a school rush instead (rule 10 would otherwise go to the event days' neighbours). Also, because winter has only three sunlit zones and rule 8 allows each zone-and-goal pair once a month per rule kind: Monday may be grow **or a food fall**, with an easy **or a spectacle** rule (never hard). The planner still prefers grow and easy (a spectacle Monday costs a lot, and the same goal as the day before or after costs too).
- **The events break two rules by design,** so the planner treats them as fixed: Christmas Eve, Day and Boxing Day share most dials (rule 1 is waived inside one festival), and Lunar New Year moved from `plenty` to `frenzy` (rule 3: Christmas Day is kelp with `plenty`, 43 days before). In years when Lunar New Year falls before Jan 25, its kelp food fall also meets Christmas Day's within 30 days (rule 8); move one of them then (next: 2031).
- **Bot check:** every candidate of every day in one batch, then the ones off their band again with the goal scaled, up to 3 more times. Par = mean win × 1.6, a rush's clock = slowest win × 1.9 (at least 45 s). The campaign's par is 2–3.5× the bot's win, so daily pars are tighter than campaign ones: watch `dailyPlays` in the first week.
- **Yellow flag** ("felt in play"): two days in a row with flee share within 3 points and meals per minute, time to stage 1 and hits per run within 10% (hits ±0.5).

## Build plan

One step per agent session, in order. Each step ends with tests green.

| # | Step | Agent | Size |
|---|---|---|---|
| 1 | **Bot spike:** the autopilot and the Playwright runner. Measure wins and speed on levels 1, 5 and 9 of all 10 chapters. **Gate:** ×6 realtime or better, and 2 of 3 wins on levels 1–5. If it fails, stop and report | Opus | 0.5–1 day |
| 2 | **Engine, daily flow:** the level fields and validator, `daily.player` and `daily.number` in GameScene, HUD and intro, the map button, the before card, the daily end card, the calendar, no campaign save, the dev `DailyHost` (copy InkSnake's `dev/daily/host.ts`) with `?date=` and `?dive=` samples | Opus | 1 day |
| 3 | **Engine, rules:** the data rules' mapping, then the new rules: `events` and `eventGap`, the speed multiplier, winter swell, murky sight, frenzy hold, chili (build it as the wishlist's fury mode, so the campaign can use it later) | Sonnet | 1 day |
| 4 | **Looks and treats:** the winter sky for sunlit zones, fairy lights, fireworks over the surface, present-wrapped items, the treat `FoodId`s (cookie, candy cane, tangerine, heart candy), the Christmas wrasse skin and the Visitors page | Sonnet | 1 day |
| 5 | **Generator:** `src/gen`, the CLI, novelty memory, bands, freezing the first 60 days, the contact sheet. Website in the same step: `inkfish` in `data/dailies.ts` and `games/daily.server.ts`, the `./daily` export, `daily_end` in `OFFER_PLACES` | Opus | 1 day |
| 6 | **Owner review:** the contact sheet, then a phone playtest | owner | 1 hour |
| 7 | **Later event fish and treats:** Valentini's puffer and heart candies by Jan 15; chocolate coins and eggs by Feb 28; the spookfish and candy by Sep 30 | Sonnet, one each | 1–2 h each |

About 4.5 agent days to launch. Steps 3 and 4 can run side by side after step 2.

## Questions for the owner

1. **Launch date.** Monday Dec 21, with Christmas Eve to Boxing Day as the first event (needs steps 1–5 and the Christmas wrasse by Dec 23), or Monday Jan 4, after the holidays? *Recommendation: Dec 21 if the bot spike passes by Dec 16, else Jan 4. Christmas week is when most people have free time.*
2. **Paid zones in the free daily.** Let any zone host the daily, as InkSnake does, with deep zones capped at 3 days a week? *Recommendation: yes. It's a free taste of the 90 paid levels, and the end card points to the full game.*
3. **Daily fish in the Fish guide.** Should species met in a daily (paid zones included) tick the campaign's Fish guide? *Recommendation: yes. It's the collection that only grows, and a free player's guide then shows fish from chapters they don't own.*
4. **Event fish.** Draw three event fish (Christmas wrasse, Valentini's puffer, spookfish) as recolours, or use only the ten fish we have? *Recommendation: three recolours. They cost a few hours each and give the event days a face.*
5. **Chili (fury mode) now.** Build the wishlist's fury mode as a daily rule now, and add it to the campaign later? *Recommendation: yes. It's the most Feeding Frenzy-like request, and it's small.*
6. **Dragonfly hatch and chum.** They're kept out of dailies (bugs and bait as food). Should they also leave the campaign? *Recommendation: keep them out of dailies now. Decide the campaign separately.*
