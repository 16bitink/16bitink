# InkDragon: design draft

Status: idea stage (2026-12-18). Nothing built. Renamed from InkMonster on 2026-12-18. Art tests so far are in `games/inkdragon/dev/arttest/`; the next one is the dragon art test.

## Pitch

> Hatch a dragon, raise it, and hatch eggs with your friends.

Your egg hatches into a baby dragon. Its breed is a surprise: a kitten dragon, an owl dragon, a toad dragon… You fly it through side-view levels and eat everything you can, and it grows for good: Hatchling, Young, Adult, Apex. Every stage opens bigger prey and new parts of the world. Parts you win (wings, horns, a fire breath) change how it looks and what it can do. The other breeds come only from friends: hatch an egg together and you both get a baby that mixes your two dragons.

## Decisions so far (owner, 2026-12-18)

| Decision | Choice |
|---|---|
| Art | Pixel art (PixelLab) at **128 × 128** for adults; monsters built from inpainted part kits |
| Hero | **Dragons**, in breeds that borrow from real animals (relatable faces, one shared skeleton) |
| Movement | **Flying** by default; the world is side view |
| Gameplay model | **Eat-and-grow runs** (the genre of Hungry Dragon / Hungry Shark), with **permanent growth** |
| Spreading | Every player gets reasons to invite friends: breeds only from friends, hatching together, helpers, contests, gifts |
| Name | **InkDragon** (was InkMonster). Web search found no game with the name; a USPTO check is still to do |

How we got here: the owner wanted a creature game people send to friends. Research showed the biggest creature games make growth **permanent and slow** (Creatures of Sonaria about 1.87B visits, Dragon Adventures about 1.4B, Adopt Me 1.92M players at once) and that the strongest invite reason is **needing a friend to get something** (Pokémon's version exclusives, breeding, trading). Hungry Dragon (Ubisoft, from the Hungry Shark team; the series passed 1B downloads) showed the play: fly, eat, and let size open the map. Its weak spot, repetition and slow new dragons, is what our parts and breeding fix.

## Rules we keep

- **Characters are animals people love.** InkCell had 11 players in 30 days (InkFish 94, InkSnake 53) partly because cells aren't relatable. Every breed has a readable animal face with big eyes.
- **The genre, never the games.** No Pokémon look-alikes, "-mon" names, balls you throw to catch, or "Pokémon" in marketing. No Hungry Dragon look, setting or names: no medieval villages, no eating people.
- **Food is treats and cartoon critters**, never people, gore or anything gross.
- **No streak fear.** Missed dailies catch up; counters only go up.
- **Chunky, cute dragons.** Image models can't draw long serpent dragons.

## The run (the core play)

- **Side view, free flight.** One finger steers on a phone (like Hungry Shark); arrows/WASD or the mouse on a computer.
- **A hunger bar keeps the run alive.** It drains all the time; eating fills it. Bigger meals fill more. The run ends when it empties or you get hurt too much. A run lasts about 2–4 minutes.
- **Prey has sizes.** You can eat what is your size or smaller. Bigger critters chase you. An element advantage lets you eat one size up: the "how did that fit" moment for shorts.
- **Gates open with size and parts.** A big boulder needs an Adult. A stone door needs horns. A cave of brambles needs fire breath. A gap of strong wind needs big wings. Each level has places you can't reach yet, so coming back with a new part is a new run.
- **Frenzy:** eat fast enough and the dragon breathes its element for a few seconds (InkFish's frenzy, our own).
- **What a run gives:** growth (XP), coins, and sometimes a part or an egg shard.

## Growth stages (permanent)

Growth carries over between runs. You never start a level as a Hatchling again once you've grown.

| # | Stage | Canvas | How you get there (draft) | What it opens |
|---|---|---|---|---|
| 0 | **Egg** | — | the first minute: pick nothing, watch it hatch | the breed reveal, then the invite moment |
| 1 | **Hatchling** | 64 px | from the egg | small prey; tutorial levels |
| 2 | **Young** | 96 px | about the first session (≈ 20–30 min) | parts start to show; medium prey; first gates |
| 3 | **Adult** | 128 px | about 3–4 days of normal play | big prey; most gates |
| 4 | **Apex** | 128 px + extras | beat the chapter boss and fill the Adult bar again | its signature move, gold touches, the vote card form |

- Each stage is drawn at its own canvas size with the same pixel size, so the dragon really gets bigger on screen and the pixels stay even.
- Hatchlings show breed and colour only. Parts appear from Young, which saves one whole kit per breed.
- Pacing numbers are a first guess; a bot that plays the whole chapter checks them before launch.

## Breeds

One shared skeleton (head, neck, body, wings, tail, legs) for every breed, so parts sit in the same places and two parents can mix. Each breed borrows from an animal and flies a little differently.

| Breed | Animal look | Flies | Built-in trait (draft) |
|---|---|---|---|
| Kitten dragon | cat ears, whiskers, fluffy chest | quick turns | pounce: short dash at prey |
| Owl dragon | feathers, face disc, big round eyes | glides | sees hidden prey |
| Toad dragon | round, wide mouth, warts | flutters and bounces | tongue grab: eats from further away |
| Bat dragon | big ears, leathery wings | fast | echo: shows the way to food |
| Fish dragon | fins, scales, fin wings | swims as well as flies | goes under water |
| Bee dragon | fuzzy stripes, antennae | hovers | stinger hit |
| Fox dragon | pointed ears, bushy tail | sprints | sniffs out treats |
| Bunny dragon | long ears, round tail | hops in the air | double jump |

Launch target: 8 breeds, so a small group of friends can't collect them all at once. More breeds over time.

## Parts are abilities

| Slot | Look | Ability |
|---|---|---|
| Wings | shape and size | flight style: speed, glide, wind strength |
| Horns | curled, straight, antlers | break stone doors, ram attack |
| Tail | spiked, fan, flame tip | steering, tail whip |
| Element | breath colour and glow | fire burns brambles, ice freezes water, bubbles, sparks |
| Neck fur | plain, ruff, mane, bib | armour: fewer hurts |
| Back | spikes, crystals, plates (drawn per breed) | small bonuses |
| Face | eyes and mouth | look only; cheap |

- Regular levels give parts; daily levels give unique parts (sidegrades, catchable later from the /daily calendar).
- A slot holds one part. You equip parts freely on your own dragon.

## Colour and pattern

- Rolled when the egg hatches, with rarity in our usual colours (grey → green → blue → violet → orange). A rare colour is what people show off.
- Patterns (stripes, spots, patches, socks, a mask, a saddle) are drawn in code over a plain-coloured base, in the coat's own darker shade, so they flow across every part and cost nothing.
- Breeding is how you get new colours and patterns.

## Friends: a reason for every player to invite

1. **Your breed is yours alone.** You can raise only the breed your egg gave you. Every other breed comes through friends. (Pokémon's version exclusives did this.)
2. **Hatch an egg together.** You and a friend each give your dragon, and **both** of you get a baby: one parent's breed, the other's colour and pattern, plus inherited parts and element. It's the only way to get a second dragon or a new mix. This replaces an editor: your look comes from who you hatched with and the parts you earned.
3. **A friend's dragon flies with you.** Their dragon can join a run as a helper, with their parts, and open gates yours can't yet. It updates when its owner upgrades it, and it's labelled "Blaze, raised by Hayk".
4. **Weekly contest** ("Cutest", "Scariest", "Biggest"). You need votes, so you send your link. Voting needs **no account**; after the vote, the voter is offered an egg of their own.
5. **One free gift a day** to each friend: a treat or an egg shard. Missing a day costs nothing.

**The invite moment** comes right after the first hatch, about 3 minutes in: "Your egg was a toad dragon. Your friends' eggs will be different: hatch one together and you both get a baby."

**The link preview is the ad:** "Hayk wants to hatch an egg with you. Blaze, a fire owl dragon →", with the dragon in its best form.

**For players without friends in the game:** beating chapter 1's boss gives a second egg of a random new breed, and the week's contest winner can fly with everyone as a helper for that week.

**Kids will play:** links only, no chat, no public friend lists, generated names only (no free text), vote limits per account, and a COPPA check for accounts.

**Realistic expectation:** each player bringing 0.3–0.6 new players is a good result. That stretches every visitor from our shorts by 40–150%, but it won't spread on its own forever; the shorts stay the main engine and should show hatching and breeding.

## Voting

- Two dragons side by side, tap one, the next pair loads; then "64% agreed with you".
- The question is "Which one do you like more?". The runs already decide who is stronger.
- Elo from random pairs, not raw vote counts. An entry is locked when it goes in. Boards per stage (Adult, Apex), weekly and all-time.
- Voting is free and needs no sign-in; entering needs a free account.
- The share moment: "My dragon is #2 this week, vote for it →".
- The weekly winner joins the game for a week as a boss or helper, with its owner's name on it.

## Daily levels

- One unique part a day, themed to the day or the season (Christmas antlers, a pumpkin tail).
- Missed days can be caught up from the /daily calendar, as in our other games.
- Daily parts are sidegrades: different, not stronger.

## Price

The usual: chapter 1, dailies, voting and contests are free; $4.99 one-time unlocks the rest of the chapters. Breeds and hatching with friends stay free: they are how the game spreads.

## Art: pixel parts kits

### How a dragon is built from parts (method tested on a cat)

1. **One base body per breed per stage**, side view facing right, plain coat, drawn without wings and tail too (see Animation).
2. **Fixed slot rectangles** on that base: wings, horns or ears, eyes, mouth, neck fur, tail, back. Slots must not overlap.
3. **Every part variant is drawn in place** with `inpaint_image_pro_flash` inside its slot. 5 generations each at 64–96 px, 6 at 100–208 px, about 20–60 s. The part is that rectangle cut from the result, so it matches the base's scale, outline and palette.
4. **A dragon = base + one part per slot + colour + pattern.** The cat test: 17 parts gave 1,500 combinations × 8 colours, all distinct, with no visible seams (`review/kit-parts.png`, `review/kit-lineup.png`).

**Lessons from the cat test**
- **Generous slot rectangles.** Parts touching the edge got cut flat (rabbit ears, the bushy tail). Use bigger or shaped masks with a margin.
- **One shared palette** for every part, so a recolour is a clean ramp swap.
- **Neck fur, colour and pattern are choices, not part of the body.** The body-types sheet looked like one cat with different necks and colours (owner, 2026-12-18).
- **Body shape gives the big variety; parts give the small.** That's why breeds matter most.

### Detail level: 128 (owner, 2026-12-18)

128 × 128 for adults: the 256 version wasn't better enough to pay for (`review/detail-compare.png`). 192 had richer fur, but a body call gives 1 candidate instead of 4, and the world must be 1.5× bigger.

### Animation (tested on the cat, 2026-12-18)

PixelLab can't pre-animate every combination, so animation is done in code by moving pieces of the finished sprite on whole pixels. Tested with a walking cat (`games/inkdragon/dev/arttest/anim/`, `review/anim-lineup.gif`, `review/anim-play.gif`):
- legs found as separate pixel blobs, stepping in diagonal pairs (4 frames);
- breathing by squashing rows; the head follows a beat later and lunges on a chomp;
- the tail sways row by row (a shear, so pixels never rotate);
- blink and chomp swap in pose parts (closed eyes, open mouth);
- the tail needs a **tailless body** behind it, or it leaves a seam on the back;
- facing left is the sprite mirrored.

For dragons, flight replaces walking: the wings flap by swapping 2–3 wing frames (drawn as pose parts), the body bobs and banks, and the legs tuck. That needs a **wingless and tailless base**. The dragon art test checks this.

### Budget per breed (estimate)

- Bodies for 4 stages with 4 candidates each: about 40 generations.
- Pose parts per stage (closed eyes, open mouth, wing frames, wingless/tailless base): about 80.
- Hatchling (64 px): breed and colour only, no kit.
- Young (96 px), about 20 parts × 5: about 100.
- Adult (128 px), about 35 parts × 6: about 210.
- Apex as Adult + extras (crown, aura, gold): about 50.
- **About 450–500 per breed**, so roughly 8–10 breeds a month on the 5,000 plan.

Every part design must be drawn for every breed (so any parent can pass it on), so a new part costs about 6 × breeds × stages.

### Painted art

Painted-ink art (gpt-image) is for covers and shorts only. Play, vote cards and shared links always show the player's real dragon, so what people vote on is what they would get. Our pixel InkHeroes shorts did worse than ink ones, so promo stays painted.

## Open questions

- **The world:** biomes per chapter (meadow, sea cliffs, snow peaks, volcano, sky islands), and how gates are laid out so every level has places to return to.
- **Pacing:** stage times and how many runs each part takes; to check with a whole-chapter bot.
- **Breeding limits:** how often a pair can hatch together, and whether a baby can be given away.
- **Helpers:** how strong a friend's dragon may be, so it opens gates without playing the level for you.
- **Name:** USPTO trademark search for "InkDragon" in the games class.

## Art tests done (2026-12-18)

1. **Painted growth stages and parts** (ElevenLabs flow "InkMonster – art test" `edNb5xGLEHEs6fxqmIyy`, gpt-image-2.5-sunburst, 433 credits per image, about 6.9k credits): stages read as one creature; parts that attach at one point (horns tucked behind the head) work; parts that run along the body (back crystals, wings with crystals) look stuck on. Files: `raw/`, `cut.py`, `compose.py`, `review/composed.jpg`.
2. **Three styles compared** (painted, pixel, drawn in code): the owner picked pixel. Code-drawn reached about 60–65% of the painted quality (`code/`, `review/code-lineup.png`).
3. **Pixel body types** (chunky, slinky, fluffy cats): body shape is the big variety (`review/pixel-bodytypes.jpg`).
4. **Pixel parts kit** on the chunky cat: 17 inpainted parts, seamless swaps (`kit/`).
5. **Animation in code** on the kit cat: walk, breathe, tail, blink, chomp, eat treats (`anim/`).

6. **Dragon breeds and flight** (`dragon/`, `review/dragon-breeds.png`, `review/dragon-breeds-ref.png`, `review/dragon-fly.gif`), below.

### Dragon test result (2026-12-18): pass

- **Draw the dragon first, the animal second.** Asked for an "owl dragon" straight away, the model drew a winged owl (and a winged cat, a winged toad): the dragon got lost. A plain chunky baby dragon first, then each breed drawn **with that dragon as the reference image**, gave kitten, owl and toad dragons that read as dragons and keep the **same pose and skeleton**. That's the shared body breeding needs. Rule for every breed: base dragon → breed by reference.
- **Bare base:** one inpaint removed the wings and tail cleanly (rounded rump, back spikes kept).
- **Flight in code works:** the original wing (up) + 2 inpainted wing frames (level, down) give a 4-step flap at 110 ms a step. Wings, tail and blink are cut as layers by comparing each frame with the bare body. The body bobs with the wing beat; the tail sways behind it; blinks every few seconds.
- **Colours and patterns in code work** on the plain coat: 8 coats with stripes, spots, saddle, socks and a face mask, all different, no extra art. Patterns stay off the wings.
- **To fix in the real kit:** the level wing frame has a flat cut and a light notch at the wing root, because its mask was too small. Use bigger masks for wing frames.
- **Cost:** 94 generations (30 for animal-first breeds, 10 base, 30 breeds by reference, 24 for the bare base, wing frames and blink).

PixelLab used so far: about 380 generations of 4,908 (resets 2027-01-09).
