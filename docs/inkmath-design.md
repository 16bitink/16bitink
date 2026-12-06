# InkMath: design and build contract

Game #12 (proposed 2026-12-06): a maths game for children that follows the English National Curriculum from Year 1 (age 5–6) and is meant to be played for years. The child picks their school year. The owner's brief: teach maths and keep children motivated, keep every text at the child's reading level, and keep the code ready for other languages and other curricula. "Simple points get boring once kids have enough of them": so points are not the reward.

Research behind every rule here: [inkmath-research.md](inkmath-research.md) (how children learn maths, what keeps them motivated across years, the curriculum and reading levels). The 242 statutory objectives for Years 1–6 are data in `games/inkmath/src/curricula/england-2014/objectives.json`.

Status: **design approved 2026-12-06** (Otto, first chapter of every year free + $4.99, first release Years 1–3). Build contract: [inkmath-build.md](inkmath-build.md). The owner's son (Year 3) is the first child playtester, so Year 3 chapter 1 is built first.

## Pitch

> Otto's sea-floor town grows as you learn. Every sum builds something.

Otto is a young octopus who writes numbers with his own ink. His town under the bay is falling apart, and the animals who live there need help: a crab needs 7 more shells for her roof, a seahorse bakery has to cut cakes into quarters, the turtle bus is late and nobody can read the clock. Every job is maths, and doing the maths is how the job gets done. The town you rebuild is yours. Each school year the town spreads into a new, deeper part of the sea, and the world grows up with the child.

Why an octopus: 8 arms to count on (number bonds to 8 and 10 come for free), ink for the catalog's style, a strong animal silhouette ([[characters-animals]]). Owner chose Otto, 2026-12-06.

## What the research says, in 8 rules

1. **The maths is the move, not a quiz in front of the game.** When the maths was the core mechanic, children learnt more and chose to play about 7 times longer than with the same maths as a quiz between levels (Habgood & Ainsworth 2011). Prodigy is criticised for the opposite: an advocates' count found 4 maths problems in 19 minutes of play.
2. **Don't pay for effort; give the child new things to do.** Rewards the child expects, earned by doing a task, lowered later interest across 128 experiments (Deci, Koestner & Ryan 1999). Rewards that give information about competence, and surprises, do much less harm. So no "do 10 sums, get 50 coins": learning opens new tools, places and residents.
3. **Concrete → picture → symbol.** Counters, ten-frames, bar models, number lines and arrays first, fading to bare numbers (IES guide, rated strong; EEF).
4. **Show how, then let them try; ask instead of telling; space the reviews and mix them.** A short worked example before a new skill; the child produces answers rather than picks them where possible; old skills come back at growing gaps; skills are mixed only after each is learnt.
5. **About 85% right.** The adaptive target is 80–90% correct over a rolling window (Wilson 2019, used as a guide, then tuned with our data).
6. **A wrong answer costs nothing but a short explanation.** Feedback that explains beat "right/wrong" by a wide margin (van der Kleij 2015: effect 0.49 vs 0.05). No lives lost, no fail screens.
7. **Timing is optional, short and personal.** Fluency practice works (IES, strong, 27 studies), but only in 1–5 minute bursts, never to introduce a concept, and framed as "beat your own best". Off by default for Years 1–2. Never a public ranking.
8. **Reading never blocks the maths.** Years 1–2 are narrated by default; every text has a version for each reading band.

## Pillars

1. **Every sum builds something.** Each skill has a *play* (a little game) whose action is the maths: you jump the number line, balance the bond, cut the cake, set the clock. The job's result is visible in the town.
2. **Learning gives you new things to do.** Mastering a skill gives Otto a new tool or opens a place: learning to measure gives him the tape to lay fences, learning the time starts the clock tower so the town gets a timetable. New maths = new abilities, which never get boring the way a number does.
3. **Never punished, never pressured.** No breakable streaks ([[no-streak-fear]]), no lives, no failing countdowns, no leaderboards, no "Otto is sad you left". Counters only go up. Progress is never shown going down.
4. **It grows up with the child.** Each school year is a new region, deeper in the sea, with more grown-up art, stories and humour; Year 6 must not look babyish. A **moving-up day** each September carries the town into the next region.
5. **Teach, practise, remember.** Every skill runs show → try → play → come back later. The engine keeps a child near 85% and brings old skills back before they fade.
6. **Built for every language and curriculum.** Skills are curriculum-neutral; a curriculum is data that picks, orders and names skills per year; every text is a translatable key with reading-level versions.

## The world: one town, six regions

The town is one persistent place that spreads down a slope into the deep. A child who starts in Year 4 starts in Year 4's region; earlier regions are open to visit (and that's where review jobs come from).

| Year | Region | Feel | Big set piece (end of year) |
|---|---|---|---|
| 1 | **Rock Pool** | Sunny shallows, crabs, starfish, big friendly shapes | The Pool Fair |
| 2 | **Kelp Forest** | Swaying kelp, sea otters, a market | The kelp-top market opens |
| 3 | **Coral Reef** | Colour, the reef school, the clock tower | The reef lights up at night |
| 4 | **Open Sea** | Ships' wreck, turtles' bus routes, maps | The wreck is raised (and the times-tables race, see below) |
| 5 | **Twilight Zone** | Lanterns, a science station, submarine | First dive in the sub |
| 6 | **The Deep** | Bioluminescent trench, expeditions, real science | The deep-sea expedition (ties to KS2 SATs revision) |

Every region has 6 **chapters**, one per half-term (autumn 1 to summer 2), following the order schools teach. The game knows the date, so it suggests "Your class is probably on: place value" but never forces it: any open chapter can be played, and the child can go back to any earlier one.

## A chapter

- **4–8 jobs**, each one skill (a group of curriculum objectives). The child picks from 2–3 open jobs (choice matters most at 9–11; Year 1 sees just one big "next" button and a second smaller one).
- **A job** = a resident's problem with a story in one or two lines, then:
  1. **Watch** (first time only, about 30 s): Otto shows how, with the picture model and narration.
  2. **Try** (2–3 items): guided, with the model on screen and a hint button.
  3. **Play**: the skill's play, adaptive, 6–10 items or 2–4 minutes. Mixed in: 20–30% review items from older skills.
  4. **Done**: the result appears in the town (the roof is on, the bakery opens), and the skill's coral grows on the map.
- **The chapter finale** is a set piece using all the chapter's skills (e.g. Year 1 autumn 1: build the Rock Pool's bridge: count planks, one more/one less, bonds to 10 to balance it). A finale is a real thing in the world ([[objectives-real-things]]), never a test screen.
- **Sessions are short:** about 6–8 minutes in Years 1–2 and 10–15 in Years 5–6 ([J] from the research). The session ends on a natural stop: "That's the tide going out. Great work today." The child can carry on; the game never pushes them to.

## Chapters, Years 1–3

Six chapters a year, one per half-term, in the order schools usually teach (number first, then calculation, then measures, fractions, shapes and time). Each chapter lists its objectives by id prefix from `objectives.json`; every objective of the year belongs to exactly one chapter (a test checks it). Chapter 1 of each year is free.

**Year 1, Rock Pool** (reading band r1, narrated)

| # | Chapter | Objectives | Plays |
|---|---|---|---|
| 1 | Counting Crabs | count to 20 forwards/back, read/write 1–20 (numerals and words), one more/one less, represent with objects and the number line | Ten-frame Tide Pool, Number-line Hop |
| 2 | The Bridge | number bonds within 10 then 20, + − = statements, add/subtract within 20, one-step and missing-number problems; 2-D and 3-D shapes | Bond Balance, Ten-frame, Shape Builder |
| 3 | Fifty Shells | count to 50 and in 2s, 5s, 10s; length and height (compare, measure) | Pearl Strings, Number-line Hop, Measure Up |
| 4 | Weigh and Pour | mass and capacity (compare, measure); add/subtract problems | Measure Up, Bond Balance |
| 5 | Fair Shares | one-step multiplication/division with objects, half and quarter; turns, position, direction | Fair Shares, Cake Cutter, Otto's Route |
| 6 | The Pool Fair | count to 100, coins and notes, time (o'clock, half past), days/weeks/months, ordering events | Pearl Strings, Shell Shop, Clock Tower |

**Year 2, Kelp Forest** (r2, narrated by default)

| # | Chapter | Objectives | Plays |
|---|---|---|---|
| 1 | Market Day | place value to 100 (tens, ones), compare and order with < > =, count in 2s, 3s, 5s, 10s, read/write to 100 in words | Pearl Strings, Number-line Hop |
| 2 | Otter Deliveries | add/subtract 2-digit numbers, bonds to 100, inverse, missing numbers, problems; money (£ and p, totals, change) | Bond Balance, Number-line Hop, Shell Shop, Bar Model Dock |
| 3 | The Garden Rows | 2, 5, 10 tables, arrays, odd/even, × ÷ statements, commutativity; tally, pictograms, tables | Array Garden, Fair Shares, Tally Survey |
| 4 | Kelp Tower | length, mass, capacity, temperature (units, compare); shape properties (sides, vertices, edges, faces, symmetry) | Measure Up, Shape Builder |
| 5 | Sea Cakes | 1/3, 1/4, 2/4, 3/4 of shapes and amounts, 1/2 = 2/4; position, turns, patterns | Cake Cutter, Fair Shares, Otto's Route |
| 6 | The Kelp-top Market | time to 5 minutes, quarter past/to, durations; mixed problems | Clock Tower, Bar Model Dock |

**Year 3, Coral Reef** (r3; narration on for new users, can be turned off)

| # | Chapter | Objectives | Plays |
|---|---|---|---|
| 1 | **Reef School** (free; built first) | `y3.npv.*`: count in 4s, 8s, 50s, 100s; 10 or 100 more or less; place value of 3-digit numbers; compare and order to 1,000; read/write to 1,000 in numerals and words; represent and estimate; problems | Pearl Strings, Number-line Hop, Sort the Shells (ordering, a small play) |
| 2 | The Coral Crane | `y3.as.*`: mental + and − with 1s, 10s, 100s; column addition and subtraction to 3 digits; estimate and check with the inverse; missing numbers | Number-line Hop, Column Workshop, Bond Balance |
| 3 | Lantern Rows | `y3.md.*`: 3, 4 and 8 tables, 2-digit × 1-digit, scaling and correspondence problems; `y3.meas.money-change` | Array Garden, Column Workshop, Shell Shop, Arcade |
| 4 | Fences and Charts | length (m/cm/mm), perimeter; `y3.stats.*` bar charts, pictograms, tables | Measure Up, Fence & Garden, Tally Survey |
| 5 | The Bakery | `y3.frac.*`: tenths, fractions of sets, fractions on the number line, equivalence, add/subtract same denominator, compare and order; mass and capacity | Cake Cutter, Fair Shares, Number-line Hop, Measure Up |
| 6 | The Clock Tower | time (Roman numerals, 12- and 24-hour, nearest minute, durations, seconds/days/months); `y3.geom.*` angles, right angles, parallel and perpendicular, 2-D and 3-D shapes | Clock Tower, Shape Builder, Otto's Route |

## Plays (the mechanic library)

A play is a reusable mini-game. A skill's task generator feeds it items. Years 1–3 need about 17 plays; later years add about 4–6 each.

| Play | Action | Skills (examples) | From |
|---|---|---|---|
| Ten-frame Tide Pool | Drop shells into ten-frames, count, fill to ten | counting, bonds to 10/20, one more/less | Y1 |
| Number-line Hop | A flying fish hops to a number; jumps of +n/−n | ordering, adding/subtracting by jumps, missing numbers | Y1 |
| Bond Balance | A seesaw with two arms holding counters; balance it | part–whole, number bonds, missing number, equals sign | Y1 |
| Pearl Strings | Pearls come on strings of ten and singles | tens and ones, then hundreds (Y3), thousands (Y4) | Y1 |
| Fair Shares | Share treats between friends' plates | sharing, grouping, halves/quarters of amounts, division | Y1 |
| Cake Cutter | Cut seaweed cakes into equal parts, serve parts | fractions of shapes, equivalence, comparing | Y1 |
| Shape Builder | Build a thing from shapes; name, sort, find sides | 2-D/3-D shapes, properties, symmetry, angles (later) | Y1 |
| Clock Tower | Set the hands to start the town's events | o'clock, half past … to 5 minutes, 24-hour (Y3), durations | Y1 |
| Shell Shop | Pay with coins at a counter, give change | coins and notes, totals, change, (Y5–6) money decimals | Y1 |
| Measure Up | Ruler, scales and jugs on real objects | length, mass, capacity, comparing, units | Y1 |
| Otto's Route | Steer Otto with forward/turn cards | position, direction, turns, later coordinates | Y1 |
| Array Garden | Plant rows of sea anemones | multiplication as arrays, commutativity, division | Y2 |
| Tally Survey | Ask residents, tally, build a pictogram or chart | statistics | Y2 |
| Bar Model Dock | Load cargo bars to match a story | word problems, comparison, then fractions and ratio | Y2 |
| Column Workshop | A crane stacks digits by place; exchange tens | column addition and subtraction (Y3), multiplication, division (Y4–6) | Y3 |
| Fence & Garden | Lay fences and tile gardens | perimeter (Y3), area (Y4), volume (Y5) | Y3 |
| Treasure Map | Plot and read coordinates | coordinates (Y4), translations, reflections, four quadrants (Y6) | Y4 |
| Recipe Lab | Scale recipes up and down | ratio, proportion, percentages, scale factors | Y5–6 |
| Mystery Scales | Balance scales with hidden weights | algebra, unknowns, formulae, sequences | Y6 |

**The Arcade (fluency).** Short bursts for facts that need to be automatic (bonds, then tables), using the catalog's own mechanics so they feel like real games, not drills: **Number Fish** (eat the fish that shows the answer, InkFish style), **Number Snake** (eat numbers in order, InkSnake style), **Brick Facts** (break the brick with the answer, InkBrick style). 1–5 minutes, personal bests only. Timing is off by default in Years 1–2 and only offered once accuracy is high. The Arcade opens a skill only after that skill has been taught (never timing to introduce a concept). In Year 4 it carries the **times-tables race** to get ready for the June Multiplication Tables Check (25 questions, 6 s each) without making it scary.

## Motivation: the layers

Each layer is something a child can care about after they stop caring about the one before. Points (the currency) are always **spent**, never just piled up.

| Layer | What it is | Why it lasts |
|---|---|---|
| 1. The play itself | The maths is the action; juicy, clear feedback | Intrinsic integration (rule 1) |
| 2. Visible result | Each job changes the town: the roof is on, the lights come on | Competence you can see |
| 3. New abilities | Mastered skills give tools and open places (tape, clock tower, crane, the sub) | New verbs, not more numbers |
| 4. Building | Shells and sea glass earned in jobs are spent freely on buildings and decorations; placing and buying use the year's maths (pay with coins, fence a garden) | Autonomy and ownership; the currency drains |
| 5. Residents | Sea animals move in when you build their home or finish their job; each is a real species with a fact card and their own jobs | Relatedness and collecting, with fixed, known unlocks (no random packs) |
| 6. Story | Each region has a 6-chapter story, each finale a set piece | Wanting to know what's next |
| 7. Mastery map | The reef map: each skill is a coral that grows from seed to gold (learning → practising → secure → mastered). Shows the next best step, not the grey gaps | Competence as information, not payment |
| 8. Moving-up day | Each September (or when the child chooses), a celebration, a **yearbook page** (what you learnt, who moved in, what you built), and the town spreads to the next region | A multi-year arc; the child sees years of their own growth |
| 9. Surprises | Unannounced gifts: a bottle washes up after a break ("Welcome back!"), a rare visitor after a hard job. Never promised in advance | Surprises don't undermine interest |
| 10. Seasons and events | The site's season and event calendar ([daily-playbook.md](daily-playbook.md)): winter ice on the pool, a Halloween lantern night. Event content stays playable later (no "gone forever") | Something new to look forward to |
| 11. Personal bests | Arcade bests and "you know 6× now"; never ranks against others | Mastery goals |
| 12. Identity | Otto's look, the house, and a title per year (Rock Pool Helper → Deep Explorer); older regions bring wittier jokes and real science | Ages 9–11 need status and not to feel babyish |
| 13. Grown-ups | A parent page: what is secure per curriculum objective, what's next, a "try at home" idea; optional weekly email. Shows what they can do, never minutes played | Parents who encourage the task itself slow the 9–11 decline in maths motivation (Gottfried 2009) |
| 14. Daily puzzle | One reasoning puzzle a day per year band, on the site's `/daily` calendar: free, total days played, no streaks | A reason to come back that isn't fear |

**Age bands.** Years 1–2: one guided path, big "next" button, characters and praise, narration. Years 3–4: two or three choices, more building. Years 5–6: free choice of jobs, an optional **hard mode** per job (stretch items above the year), expeditions, real science facts, dry humour.

**Banned** (Children's Code and our own rules): breakable streaks, lives or fail screens for maths, public leaderboards, chat, loot boxes or random paid items, ads, guilt from characters, "limited time" offers, pushing a child to keep playing, buying shortcuts. Characters welcome; they never plead.

## Learning engine

**Skills, not questions.** A skill (e.g. `add.within-20.bridge-10`) has a task generator with difficulty parameters, the plays that can present it, its picture models, and its prerequisites. Items are generated, not hand-written, so there is no fixed question bank to run out of.

**Per child, per skill:** a mastery estimate (from recent answers, speed only as a soft signal) and a review date.
- **Target:** 80–90% correct over the last ~10 items. Above it, the generator steps up (bigger numbers, less picture support, a missing-number form); below it, it steps down and brings the picture model back.
- **New per session:** 2–4 new item types; the rest practice and review.
- **Spacing:** a skill comes back after about 1 day, 3 days, a week, 2–3 weeks and a month, stepping back after a miss ([J], to be tuned with data).
- **Mixing:** only skills already "secure" are mixed together (so the child must choose the operation).
- **Wrong answer:** show the model (counters, number line) with the right answer, say the strategy in one line ("Make 10 first"), then a similar item later. Never "Wrong!".

**Placement.** The child (or a grown-up) picks the school year; a hint shows ages. The first session is a 3-minute **warm-up game**, not a test, built from the previous year's ready-to-progress criteria. Gaps are never shown as failures: they become "warm-up" review jobs inside the year's chapters. The year can be changed at any time in settings.

**Children's Code.** Adapting to a child is profiling. Our case for it being in the child's best interests: it is the teaching itself, it runs on the device, and nothing is used for anything else. Write this down in a short assessment before launch; offer a "fixed path" setting in the parent page. ❓ Legal check recommended before launch (see Risks).

## Text, reading level and narration

**Reading bands:**

| Band | Years | Sentence | Words | Narration |
|---|---|---|---|---|
| `r1` | Year 1 | ≤ 7 words, one clause, no negatives | Year 1 common exception words + decodable words + the year's maths words | Always on, replay button always visible |
| `r2` | Year 2 | ≤ 9 words, "and/but/because" | + Year 2 exception words | On by default |
| `r3` | Years 3–4 | ≤ 12 words, simple "when/if" | + Years 3–4 spelling list | On for new users, can be turned off |
| `r4` | Years 5–6 | ≤ 16 words, multi-step | free, formal maths terms | Off by default, one tap to hear |

- Every text is a key with a version per band. A **text lint test** checks each version against its band: word count, allowed words (Appendix 1 lists, the maths vocabulary per year, names list) and banned forms. A Year 1 string with a word outside the list fails the build.
- Reading band and maths year are separate settings: a strong reader in Year 1 or a child learning English in Year 5 can change it.
- Maths words are introduced one or two at a time, always with a picture and audio, in the year they first appear (per-year vocabulary in the research). The same idea always uses the same word on one screen.
- Numbers are numerals; number words only where the objective is reading them (Year 1: one to twenty).
- **Narration** is pre-generated audio (ElevenLabs), not live text-to-speech: fixed lines as whole clips, generated items as joined clips (phrase clips + number clips 0–1,000 + units). Fallback: the browser's speech voice, for a locale with no clips yet. ❓ The narrator voice is a separate choice (warm British voice for en-GB).

## Languages and curricula in the code

Three separate things, so any combination works (e.g. English-language child on a US curriculum):

1. **Skills** (`src/skills/`): curriculum-neutral. Ids like `place-value.tens-ones`, generators, plays, prerequisites. Never names a year or a country.
2. **Curricula** (`src/curricula/<id>/`, e.g. `england-2014`, later `england-2028`, `us-ccss`, `scotland-cfe`): years (label, age, start month), regions, chapters in teaching order, objectives (official ids and wording, ready-to-progress codes), each objective mapped to skills and to difficulty limits for that year (number ranges, which tables), and conventions: currency and coins (GBP 1p–£50), measures (metric), time (12-hour until Year 3), notation (÷, decimal point), national checks (Year 4 tables check in June, Year 6 SATs in May). The revised English curriculum (first taught September 2028) becomes `england-2028`, with existing children kept on theirs until moving-up day.
3. **Locales** (`src/locales/<id>/`, e.g. `en-GB`, later `en-US`, `hy`, `ru`, `es`): text keys with reading-band versions, the band word lists, number formatting through `Intl.NumberFormat`, plurals through `Intl.PluralRules`, narration clip sets, and the residents' names (plain A–Z in English, [[plain-letters-in-names]]; checked for slang, [[character-names-us-audience]]).

A **profile** stores curriculum id, locale, year, reading band, narration, timing, and the fixed-path setting. Changing language never touches progress, because progress is stored per skill.

## Profiles, saves and privacy

- Several child profiles per device: a nickname (or none) and an animal picture. No real names, no emails, no photos.
- Progress saves on the device and syncs to the parent's 16bit.ink account when a grown-up signs in (the existing `/api/progress` path). Children never sign in.
- The parent page sits behind a simple grown-up check (a sum in words for an adult, as kids' apps do).
- Analytics: only the game's own aggregate events (levels, plays, errors), no per-child profiles sent to the server beyond the synced save. No third-party tracking.

## Monetization

Owner, 2026-12-06: **chapter 1 of every year is free** (so any child can try their own year), and a **one-time $4.99** unlocks every chapter of every year (Stripe lookup key `inkmath_full`). The paywall is never inside a job; there are no paid shortcuts or paid currency; the price is shown on the start screen; the free chapters are real learning, not a teaser. Daily puzzles are free.

## Build plan

Following [agent-orchestration.md](agent-orchestration.md):

1. **Engine (one Opus agent):** game package and site wiring, profiles and saves, the skill/curriculum/locale model, task generators framework, adaptive engine, reading-band text lint, narration player with joined clips, the town scene and the map, and the first 3 plays (Ten-frame Tide Pool, Number-line Hop, Bond Balance) as worked examples. A **learner bot** that plays as children of different levels and checks the engine keeps them at 80–90% and that every objective of a year is reachable.
2. **Year content (Sonnet agents, 3–4 at a time):** each from a kit with the measured numbers, a lab CLI that prints a skill's generated items per difficulty step, and the text lint. New plays are built first by Opus, then reused by Sonnet.
3. **Art:** Otto, residents and region backdrops generated in the InkFish ink style (InkBrick pipeline, [[paint-over-big-structures]]); plays' pieces (counters, ten-frames, coins, clocks) drawn in code so they're exact.
4. **Narration:** one voice, clips generated per locale, checked by ear and with the voiceprint script.
5. **Review gate:** the coordinator plays each new play on a phone-sized screen, checks the text lint, the bot report and a screenshot per play.
6. **Owner playtest, then a child playtest** (the owner's family or friends' children): watch, don't help. Their confusion outranks every audit.

## Decisions (owner, 2026-12-06)

1. **Hero and world:** Otto the octopus, sea-floor town. ✔
2. **Free vs paid:** chapter 1 of every year free, $4.99 one-time for the rest. ✔
3. **First release:** **Years 1–3** (the owner's son is in Year 3 and tests it). Years 4–6 follow, one at a time. ✔ **Pilot first** (owner, same day): Year 3 chapters 1–2 with the full loop, playtested by the son, before Years 1–2 are built ([inkmath-build.md](inkmath-build.md)).
4. **Narrator voice:** open, chosen at the narration step (Years 1–2 need it; Year 3 can read).

## Risks

- **Scope.** 242 objectives over 6 years. Generated items and reusable plays keep it tractable; a first release with fewer years keeps it honest.
- **Children's Code and COPPA.** A product for children under 13 sold in the UK and US. Adaptive learning counts as profiling; parent sign-in only. A short legal check before launch is worth paying for.
- **Unverified research.** Appendix 1 word lists and the maths vocabulary were written from memory by the research agent; check them against gov.uk before the text lint uses them. The objectives' links to ready-to-progress codes are a best fit, not official.
- **"Educational" claims.** Never claim results we haven't measured ("raises scores"); say what it teaches and how.
- **Water again.** InkFish, InkCrab and InkCell are already in water. The octopus's ink is the reason; a land setting is the alternative.
