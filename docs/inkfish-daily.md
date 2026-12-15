# InkFish: daily level ("Today's Dive")

InkFish's daily level, following [the daily playbook](daily-playbook.md) and built like [InkSnake's](inksnake-daily.md). **Draft for the owner's approval (2026-12-14). Nothing is built yet.**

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
| Tuesday | Food fall |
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
| New Year's Day (Jan 1) | lanternfish | wreck, night | Fireworks | (marked fish) | `frenzy` |
| Lunar New Year (2027: Feb 6) | home fish | kelp, winter | Red lanterns along the shore | tangerines | `plenty` |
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

**Starting bands** (bot's mean win, seconds). These are guesses; set them after the spike measures the chapters' levels 1, 5 and 9.

| Mon | Tue | Wed | Thu | Fri | Sat | Sun | Events |
|---|---|---|---|---|---|---|---|
| 35–70 | 50–95 | 50–95 | 45–85 | 60–120 | 55–110 | 70–140 | 40–90 |

Every Monday: freeze another week, read last week's `dailyPlays`, tune the bands, and note each change here with its date.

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
