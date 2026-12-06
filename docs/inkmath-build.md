# InkMath: build contract (the Year 3 pilot)

What to build first, and how, for [inkmath-design.md](inkmath-design.md). The design doc is the source of truth for *what the game is*; this doc says *how the code is laid out* and what "done" means for each phase. Branch `feat/inkmath`, package `games/inkmath`, dev port **5183**.

## The pilot (owner, 2026-12-06)

"We need a pilot on Year 3 materials, to test it out." The owner's son is in Year 3 and is the first playtester. The pilot is:

- **Year 3, chapters 1 and 2** (Reef School: place value to 1,000; The Coral Crane: addition and subtraction). About a week of short sessions, enough to see whether the motivation loop holds and not just whether the sums work.
- The **whole loop**: profile → year → town → job (watch, try, play, done) → the town changes → mastery map → next session picks up with review.
- **Built for everything**: the code holds skills, curricula and locales separately from day one, so Years 1–2, other years, languages and curricula are data later, not rewrites. Only `england-2014` and `en-GB` exist in the pilot.
- Not in the pilot: Years 1–2 (and their narration clips), the Arcade, the daily puzzle, payments (chapter 2 is unlocked in the pilot build; the paywall comes with the release), the parent email.

## Package layout

Copy the shape of `games/inkcell` (package.json scripts, vite, vitest, `GameModule` from `@16bitink/game-sdk`, `dev/` with a lab and a snapshot script).

```
games/inkmath/
  src/
    index.ts              mount(parent, host) → GameHandle; GAME_ID = 'inkmath'
    app/                  flow: profiles, year pick, town, job runner, map, settings
    core/                 rng (seeded), types, text resolver, save (versioned, migrations)
    skills/               curriculum-neutral skills: one file per skill family
      <family>/<skill>.ts   id, prereqs, plays, levels (difficulty steps), generate(level, rng, ctx) → Item
    plays/                reusable mini-games (Phaser scenes or containers), one folder per play
    engine/               mastery model, scheduler (what to ask next), spacing, placement warm-up
    curricula/
      england-2014/
        objectives.json   the 242 statutory objectives (from research; do not edit wording)
        curriculum.ts     years (label, age, reading band, region), conventions (GBP, metric, 12/24h)
        year3.ts          chapters → jobs → skills + per-year limits (number ranges), residents, rewards
    locales/
      en-GB/
        strings.ts        TextKey → { r1?, r2?, r3?, r4? } with {placeholders}
        vocab.ts          allowed words per band (Appendix 1 lists + maths vocabulary per year)
        names.ts          residents' names (plain A–Z)
    town/                 the town scene: plots, buildings, residents, decorations
    ui/                   panels, number pad, buttons (phone sizes per docs/mobile-playbook.md)
    art/                  generated art (img/) + code-drawn exact pieces (pearls, number lines, digits)
  content/                server-only paid chapters (later; empty in the pilot)
  dev/                    lab.ts (print a skill's items per level), bot.ts (learner bot), snap.mjs
  test/
```

## Core types (the contract)

```ts
type SkillId = string;        // 'place-value.three-digit', never a year or a country
type TextKey = string;        // 'job.reef-school.pearls.story'
type Band = 'r1' | 'r2' | 'r3' | 'r4';

interface Skill {
  id: SkillId;
  prereqs: SkillId[];
  plays: PlayId[];                         // plays that can present it
  levels: number;                          // difficulty steps 0..levels-1
  generate(level: number, rng: Rng, ctx: SkillContext): Item;
}
interface SkillContext { limits: Limits; conventions: Conventions; locale: LocaleId }
interface Item {
  skill: SkillId; level: number;
  prompt: TextRef;                         // { key, vars }
  answer: Answer;                          // number | choice | ordering | digits…
  model: ModelSpec;                        // the picture support to show (pearls, line, column…), fades with level
  hint: TextRef; explain: TextRef;         // explain = the one-line strategy after a miss
  play: PlayId;
}
interface Curriculum { id: 'england-2014'; years: YearDef[]; conventions: Conventions }
interface YearDef { year: number; label: TextKey; ageAtStart: number; band: Band; region: RegionId; chapters: ChapterDef[] }
interface ChapterDef { id: string; free: boolean; title: TextKey; jobs: JobDef[]; finale: JobDef }
interface JobDef {
  id: string; resident: ResidentId; story: TextKey;
  skills: SkillId[]; objectives: string[]; // ids from objectives.json
  limits: Limits;                          // e.g. { max: 1000 }
  reward: { build?: BuildingId; tool?: ToolId; resident?: ResidentId; materials?: number };
}
```

Rules:
- A skill never reads the year; the job's `limits` tell it the range. The same `place-value` skill serves Year 1 (to 20) and Year 3 (to 1,000).
- All player text goes through `t(key, vars, band)`. No literal strings in scenes (a test greps for them).
- Numbers are formatted with `Intl.NumberFormat(locale)` ("1,000" in en-GB).
- Seeded RNG everywhere, so the lab, the bot and tests repeat exactly.

## Engine rules (from the design's "Learning engine")

- Mastery per skill from recent answers; target 80–90% correct over the last ~10 items; step the level up or down and fade or bring back the picture model.
- 2–4 new item types per session; 20–30% review from secure skills; mix only secure skills.
- Spacing: about 1 d, 3 d, 7 d, 14–21 d, 30 d; step back after a miss.
- Wrong answer: show the model and the right answer, one-line strategy, a similar item later. No lives, no fail screen, nothing taken away.
- Mastery shown only going up (coral: seed → growing → secure → gold). A due review shows up as a resident with a question, not as decay.
- Profiling note (Children's Code): all adaptation runs on the device; a "fixed path" setting turns it off (fixed level steps, curriculum order).

## Text and reading level

- `t()` picks the profile's band; a missing band falls back to the nearest lower one.
- **Text lint test** (`test/textLint.test.ts`): for every string and band: words per sentence ≤ the band's max (r1 7, r2 9, r3 12, r4 16); every word in the band's allowed list (`vocab.ts`: decodable/common words for r1–r2, Appendix 1 lists, the maths vocabulary up to that year, residents' names, numbers); no negatives or passives in r1. Year 3 pilot strings are band r3.
- Narration in the pilot: the browser's speech voice (en-GB if available) behind a "read to me" button; on by default for a new Year 3 profile, remembered. The ElevenLabs clip player comes with Years 1–2.

## Art

- Otto, residents, region backdrops and the town's buildings are **generated** in the InkFish ink style (ElevenLabs, style reference `apps/web/public/covers/inkfish.png`, cut with the InkBrick pipeline `games/inkbrick/dev/art/`). Never drawn as placeholder shapes in code for the final build ([[paint-over-big-structures]]); temporary placeholders are allowed only until the art agent's files land.
- Exact maths pieces are drawn in code so they're precise: pearls and strings, digits in ink, number lines, place-value columns, the column-method grid, ten-frames. Use InkFish's `Pen` (`games/inkfish/src/art/pen.ts`) for the ink look.
- Look bar: [[art-painterly-not-doodle]]; Year 3 is 7–8 years old: warm, funny, not babyish.
- Phone first: targets ≥ 48 px, text ≥ 16 px (number pad keys ≥ 56 px), see docs/mobile-playbook.md.

## Year 3 pilot content

**Chapter 1, Reef School** (`y3.npv.*`, all 6 objectives). The reef school has fallen apart; each job rebuilds a piece.

| Job | Resident | Skill(s) | Play | Reward |
|---|---|---|---|---|
| Pearl Count | Pearl the oyster | count in 4s, 8s, 50s, 100s | Number-line Hop | the school gate |
| Big Numbers | Mo the moray | place value of 3-digit numbers (build with 100-strings, 10-strings, single pearls; partition) | Pearl Strings | the classroom floor |
| Ten More, Hundred More | Ziggy the cuttlefish | 10 or 100 more or less | Pearl Strings, Number-line Hop | the bell |
| Words and Numbers | Mo | read and write to 1,000 in numerals and words | Pearl Strings (build from words, write the words) | the school sign |
| Line Them Up | Bubbles the pufferfish | compare (< > =) and order to 1,000 | Sort the Shells | desks |
| Good Guess | Ziggy | estimate on a 0–1,000 line, represent in different ways | Number-line Hop | the lamp |
| **Finale: Opening Day** | all | everything above mixed | all three | the school opens, a resident moves in, Otto's **pearl tape** tool (used in chapter 4) |

**Chapter 2, The Coral Crane** (`y3.as.*`, all 6 objectives). The crane that builds the reef is stuck; each job fixes it.

| Job | Skill(s) | Play | Reward |
|---|---|---|---|
| Add a Few | mental + − of 1s to a 3-digit number (crossing tens) | Number-line Hop | crane base |
| Tens Jump | mental + − of 10s and 100s | Number-line Hop | crane arm |
| Missing Pieces | missing-number problems (bonds to 100, inverse) | Bond Balance | the hook |
| Column Adding | column addition to 3 digits, with exchange | Column Workshop | the cab |
| Column Taking | column subtraction to 3 digits, with exchange | Column Workshop | the rope |
| Check It | estimate, then check with the inverse | Column Workshop + Number-line Hop | the lamp |
| **Finale: Lift Off** | mixed | all | the crane works: the child places a building with it (the first free build), a new resident |

Every Year 3 objective in chapters 1–2 belongs to at least one job (test). Plays needed: Number-line Hop, Pearl Strings, Sort the Shells, Bond Balance, Column Workshop.

**The town in the pilot:** the Coral Reef region with plots; job rewards appear in place; shells (materials) earned per job are spent in a small build menu (6–10 decorations and 2 homes). A resident moving in gets a fact card (real species fact, fact-checked). **Surprise gift:** on the first session after a break of ≥ 2 days, a bottle washes up with a decoration (not announced in advance).

**Mastery map:** the reef map shows the chapter's skills as corals; tapping one shows "You can: …" in plain words and the next step.

## Phases and done-criteria

1. **Engine (one Opus agent).** Package + site wiring (catalog entry `status: 'sketching'` or hidden until the owner says; loader, version, a `/play/inkmath` page that works locally), profiles and versioned save (local + the existing progress sync), the types above, skills for chapters 1–2, the scheduler and mastery model, the text resolver and lint, speech narration, the five plays, job runner, town with rewards, mastery map, settings (year, reading band, read to me, fixed path).
   Done when: `pnpm --filter @16bitink/inkmath test` and `typecheck` pass; the lab prints items for every skill at every level; the **learner bot** (simulated children: weak, typical, strong) plays chapters 1–2 and keeps each in 75–92% accuracy after warm-up, finishes every job, never sees an item outside the job's limits; the text lint passes; a phone-sized screenshot of each play and the town is in `dev/shots/`.
2. **Art (one agent, in parallel with 1).** Otto (idle, happy, thinking, pointing, cheering), 6 residents, the Coral Reef backdrop and the reef school/crane pieces and buildings, in the InkFish style. Delivered as PNGs in `games/inkmath/src/art/img/` with a manifest.
3. **Review gate (coordinator).** Play both chapters on a phone-sized screen; check text, readability, that each play's maths is the action.
4. **Owner and son playtest.** Watch, don't help; write down every confusion. Then fix, then Years 1–2.

Rules for agents: TDD for the engine (tests first), no `git checkout/restore/stash`, don't commit, don't create Stripe objects, don't touch other games' code (copy `Pen` rather than import across games if needed), and report what was measured, not just "PASS".

## Built so far (2026-12-06)

Phase 1 is done: 66 tests, typecheck clean, text lint passes, and `/play/inkmath` opens in local dev only (the catalog entry is `status: 'sketching'`). The learner bot (`npm run bot`) kept simulated weak, typical and strong children at 80%, 81% and 84% correct over 7 sessions; every job finished, and no item went outside its limits. The bot is a model, not real children.

The engine pass changed these from the plan:
- **DOM and canvas2D instead of Phaser.** The plays are mostly UI, so this gives sharper text and better touch targets.
- **No placement warm-up for Year 3.** The first 3 answers of a skill take bigger steps (a fast start) instead.
- **Probation on a new level.** A miss in the first 3 items at a new level steps back down; without it, weak children sat at 70–76%.
- **The picture model comes back after a miss** on the skill's next item.
- **Reviews replay the job.** A resident's "?" starts a replay of the job; there is no separate review mode.

Still open before release: the paywall for chapters 2–6, account sync (refused while the game is 'sketching'), a human check of `vocab.ts`, ElevenLabs narration for Years 1–2, and a portrait-composed town backdrop.
