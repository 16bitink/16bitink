# Series: "Fits Or Not?" with Fang the viperfish

A season of silent swallow shorts that viewers follow from one episode to the next. Planned 2026-12-19 after the owner asked for "a series of videos so you would look for every next one". Pilot: queue #189 and #190.

## Why a series

- **Reach:** the silent swallow still opens at ~70% stayed to watch, but December's median fell to 30k views (96–169k in November). Viewers saw the same video with a new meal every day (see "Export of 2026-12-19" in `docs/shorts-playbook.md`).
- **YouTube's rules:** "the same situation over and over again with the same outcome" can't earn money, but "a series following a set of characters across episodes… in which each video has a distinct storyline" can (see "YouTube's rules on repetitive content" in the playbook). A named hero, a goal and a different outcome every episode turns the template into a series.
- **Comments:** "fits or not?" on frame 1 got 1 comment per 8,200 views, five times the control. Here the question gets a real answer, because some meals don't fit, and viewers vote for the next meal.
- **What failed before:** "How Did That Fit?! Part 2" (9.7k) against "…A Whole Shark?!" (617k). A numbered title leans on an episode most viewers never saw. **Every episode must work alone:** the title names the meal and frame 1 shows it. The series lives inside the video, never in the title.

## Why Fang and InkFish, not an InkSnake anaconda

The anaconda's in-game meals (piranha, egret, river turtle, capybara, young caiman) have all had their short, and promos show only what the game does. InkFish's viperfish is already the face of every InkFish swallow, and the game still has unused meals and, better, **unused outcomes**: spiky animals prick (`deaths.ts`: "spiked"), crabs pinch ("pinched"), the rubber duck decoy bobs back up after you eat it (`decoy.ts`), birds snatch from the surface (`birds.ts`), and every chapter ends with a giant.

## The hero

**Fang**, the viperfish (`'viperfish'`, as drawn in every InkFish gulp short). Male ("he"), greedy, fearless, a bit vain about his teeth. He wants to eat one of everything in the sea. Easy name, no slang problems. If the owner renames him, change it here and in `dev/promo/fitsornot/`.

## Every episode

| Beat | What | Rule |
|---|---|---|
| Frame 1 | The meal already gripped in Fang's jaws, big, alone on dark water. "fits or not?" in the caption slot. A small series tag in a corner: **"FANG · MEAL 3/10"** | The meal is gripped, never sitting at an open mouth. The tag never covers the meal |
| The fight | The meal fights back in its own way: claws, spines, a shell, a leap, a squeak | Different every episode |
| The outcome | One of the outcomes below. **Not every meal fits** | Never the same outcome twice in a row |
| The payoff caption | Meme style, one line ("NOPE.", "how did THAT fit") | |
| One true fact | One on-screen line about the real animal, both units for every number (ft/m, lb/kg) | Fact-checked before building |
| The next meal | The last ~1.5 s: the next meal as a dark silhouette with "next: ???", or two silhouettes and "you pick" when viewers vote | Then a cut back to frame 1: the short still loops |

- 12–15 s, silent (game SFX only), InkFish credit as in the other gulp shorts.
- Titles name the meal and change form: "How Did That Fit A Whole Spider Crab?! 😳", "This Sea Urchin Did NOT Fit 😳", "He Tried To Eat A Rubber Duck 😳". Never "Part N", never "Meal N" in the title.
- Pinned comment: the vote ("Next meal: clownfish or rubber duck? Most likes wins 👇"). The next episode's frame 1 tag can say "YOU PICKED IT".
- No fear, pain or gore. Spines and pinches are cartoon "ouch" with a pout, never blood. Fang is never hurt for real, and the meal isn't either when it escapes.

## Outcomes (all things the game does)

| Outcome | Game source | Meals |
|---|---|---|
| Fits, after a fight | Size-based eating | spider crab, mahi-mahi, sea pig, clownfish |
| Doesn't fit: spiked, spat out | `spiky` species ("Spiked!") | sea urchin, filefish, scorpionfish |
| Doesn't fit: pinched, lets go | `pinches` species ("Pinched!") | hermit crab |
| Comes back up | Rubber duck decoy (`decoy.ts`) | rubber duck |
| Gets away | Flying fish leap (check the game's behaviour first) | flying fish |
| Something bigger shows up | Chapter giants | finale |

## Season 1 (10 meals)

| Ep | Queue | Meal | Outcome | Fact line (to fact-check) |
|---|---|---|---|---|
| 1 | #189 | Spider crab | Pinches Fang's lip, then goes down legs last, one leg slurped like spaghetti | The biggest spider crabs are 12 ft (3.7 m) from claw to claw |
| 2 | #190 | Sea urchin | Spiked! Spat out, rolls away; Fang pouts. "NOPE." | Sea otters eat these… on purpose |
| 3 | #211 | Clownfish (picked by the one vote #190 got) | **Doesn't fit:** it slips out and hides in its anemone, which stings Fang | A clownfish's mucus coat helps protect it from the stings (never "immune") |
| 4 | vote | Rubber duck **or** lobster (asked in #211's pinned comment) | The duck pops back out and bobs to the surface; the lobster pinches | |
| 5–9 | votes | From the pool: sea pig, mahi-mahi, filefish, scorpionfish, flying fish, hermit crab, the loser of each earlier vote | Never two outcomes alike in a row | |
| 10 | finale | A chapter giant (sleeper shark or black seadevil) | Fang meets something bigger, and the season ends on "there's always a bigger fish" | |

Each vote's loser goes back into the pool, so a popular loser returns.

## Posting

- **Tue, Thu, Sat.** Fixed days, so returning viewers know when the next meal comes, and no more than three swallows a week (the policy notes). Other formats (jokes, narrated) on the other days.
- A playlist "Fits Or Not? Season 1", pinned on the channel page.
- Set each short's **Related video** to the next episode. When a new episode goes up, point the previous episode's Related video at it.
- Votes: read the pinned comment's replies 24–36 h after posting, then build the winner. The pipeline makes a silent swallow in a day.

## What to measure

Against the December silent swallows (median 70.6% stayed, 30k views, 1 comment per 44k on the controls):

- Views and stayed to watch per episode, and whether later episodes keep their views (the series working) or fall (fatigue).
- Comments per view (the vote), and whether episodes after a vote get more returning viewers.
- Episode 2 is the first swallow where the meal doesn't fit: does a "NOPE" ending hold the viewers who wanted the gulp?

**Result so far (2026-12-26):** the vote on #190 got one comment (clownfish), and #190 had 2.9k views after a day against 21k for #189. One vote is still a real pick, so #211 says so in its pinned comment, but a vote needs more views before it steers the season.
