# InkShadow + the time loop: the idea, and how it combines

**Status: being designed (2026-12-10).** The owner's time-loop idea is merged into InkShadow. This page replaces the story and progression of [inkshadow-design.md](inkshadow-design.md); that page still holds the shared parts (foes, controls, rarity, engine) until the two are folded into one. Owner decisions are marked **(owner)**. Everything else is Claude's draft.

## The owner's idea (2026-12-10)

- A 2D game like Dead Cells. You are a **novice mage** who got into a dungeon and is caught in a **time loop**.
- When you die, you start over. You **lose every item you found**, but you **keep all your knowledge and experience**.
- The fighting can be like Dead Cells. The **magic is like the Mother of Learning books**: spells are learned and practised, control improves with training, and what you know carries over between loops.
- You discover the dungeon's secrets and **break out of the time loop**.
- **No levels.** Instead there are **5 chapters**, milestones you reach. **Chapter 1 is free.**

Later the same day **(owner)**:
- **The layout is random.** The dungeon is magical: before each loop starts, it decides how it will look this time. Why it changes is one of the secrets.
- **The dungeon has a creator with a goal** that you have to discover. The goal may have nothing to do with you; you may have got into the loop by accident.
- **No mentors.** You learn only from things you find in the dungeon (refined below: other prisoners may teach).
- **Shadows (or souls) don't carry over between loops.** You have to beat something to get its shadow. The higher your skill, the more likely you get it. The stronger the foe, the less likely.

Later still **(owner)**:
- **The body level resets each loop; the magic stays.**
- **The dungeon is a prison.** A mage locked a strong enemy at the bottom of the dungeon. It changes every loop, so whoever is inside trains. The mage designed it so that someone gets in by accident, and their only way out is to train long enough to beat the beast. Without that, nobody can leave.
- **Other people are trapped too.** Some have looped so long they went mad or gave up. Some might agree to teach you something.
- **The hero is a novice mage with an animal face**, like the characters in InkRoad.

Like InkShadow with Dead Cells, the books are only an inspiration. Their names, people, places and spells stay out of the game, the store page and the promo.

## Why combine

- **Same game underneath.** Both are Dead Cells-style action games on the same engine with the same pixel art. Two of them in one catalogue would split the same players. The focus since 2026-12-03 is one deeper game over two thinner ones.
- **Random layouts:** InkShadow already planned rooms joined at random every run. Now the dungeon reshaping itself is part of the story, not just a feature.
- **What you carry, you lose:** InkShadow already loses items and shadows at the end of every run.
- **Chapters:** InkShadow's five areas can become the five depths of the dungeon, with the Cellars free.
- **What InkShadow gains:** a story with secrets to find, and a reason why every run starts over.
- **What the time loop gains:** its best moment for shorts, a beaten foe rising in ink to fight for you.

## Do shadows fit? Yes, and they make the theme visible

The game's whole idea is "lose what you carry, keep what you learn". Shadows show that idea better than anything else in it:
- **The shadow is lost:** it stays in the loop, like items.
- **The skill to bind one is kept:** it grows every loop.

Night 1: Flint has a 50% chance on a cellar rat and almost none on an elite. Night 30: he binds elites nearly every time and has a real chance at a boss. The player sees their own growth as a number on the floor.

The risk is two parallel power systems, spells and shadows. The fix: binding is **one school of magic** (Shadow), learned and raised like any other, not a separate system.

### Shadow or soul?

**Decided: shadow (owner, 2026-12-10).**

| | Shadow | Soul |
|---|---|---|
| Fits the books | Partly | Better (the books have soul magic) |
| Fits a family game | Yes: a puff of ink, a shape on the floor | Harder: taking souls from beaten foes reads dark, and parents notice |
| Name | Keeps **InkShadow** (the owner's name) | Needs a new name |
| Art | Free: the foe's own sprite in solid ink with a rarity rim | Needs a new look |
| Reads in a fight | Black shape on a cream-paper world | Glowing wisps blur into spell effects |

Soul magic can still exist as the story's deep magic (what the loop really holds on to) without being the thing you collect.

### Binding: how the chance works

**Decided (owner, 2026-12-10): the shadow always drops, and Call shows its chance.** The chance grows with Flint's skill and is lower for stronger foes.

When a foe is beaten, its shadow pools on the floor for 6 s in its rarity colour, with the chance written over it: **"Call 45%"**. Calling costs mana and gets one try. It either rises and fights for you, or it splashes and is gone.

**Chance = 50% + 10% × (Shadow skill − foe power) + bonuses**, held between 5% and 95%.

- **Shadow skill** (0–20, **kept forever**) grows:
  - with every Call, more on a success,
  - while a bound shadow fights beside you,
  - from shadow pages and practice circles found in the dungeon.
- **Foe power**, rolled with the foe's rarity:
  - a normal foe is 1–3 in the first depth, +2 for each depth below,
  - elite +3, miniboss +5, boss +7,
  - rarity adds 0 (grey) to +4 (orange).
- **Bonuses:**
  - **Finish it with Shadow magic: +15%.** A skill choice in the fight: take the risk of finishing a strong foe with a weak spell.
  - **The Shadow Book: +5% per earlier bind of that species, up to +15%.** The shadow doesn't carry over; what you learned about that species does.

| Example | Chance |
|---|---|
| Night 1, skill 0, grey cellar rat (power 1) | 40% |
| Night 1, skill 0, elite toad (power 5) | 5% |
| Night 20, skill 10, blue elite in depth 3 (power 12) | 30%, or 45% if finished with a Shadow spell |
| Night 40, skill 18, the depth-4 boss (power 17) | 60%, with both bonuses up to 90% |

The other model considered: a pool sometimes drops and sometimes doesn't, by the same formula. That is simpler, but the player never makes a choice and never sees the number grow. **Not chosen.**

Bound shadows otherwise work as in InkShadow:
- a shadow levels up during the loop,
- traits come by rarity, and orange shadows have their species' ink art,
- boss shadows,
- a shadow that falls comes back after 15 s.

Slots go from 1 to 3 as Shadow skill rises (at 6 and 14). **Every shadow is gone when the loop ends (owner).**

## The story (owner's prison idea, 2026-12-10)

**Characters look like InkRoad's (owner):** an animal's face on a person's body, like Dewy the fennec and the badger in his knitted hat. They stand upright, wear clothes and carry things. In play they are pixel sprites; see "Art" for the portraits. Names use plain letters A–Z.

### Flint, the novice mage

- **Look:** a white stoat's face and ears, a too-big apprentice robe, a satchel, and a lantern on his belt.
- **Magic:** a first-year apprentice. He knows two spells and can barely cast one.
- **How he gets in:** he finds an old door in the hill behind his school and goes in. It shuts behind him, and nobody knows he's there.
- **The first loop:** he falls in the first rooms and **wakes at the door again**. The door is the same, but every room beyond it has moved.

### The prison

Long ago **Archmage Wren** (a wren; the name is a draft) fought **the Beast**, a dragon too strong for her to destroy. She locked it at the bottom of a dungeon she built for it. **(owner)** Her design:
- **One key: beating the Beast.** The dungeon is a lock. Until someone inside beats the Beast, nobody leaves. Whoever falls goes back to the door, alive, and the loop starts again.
- **It reshapes itself every loop, so prisoners train.** A prisoner can't learn a route; they have to grow. This answers the first big question, why the layout changes.
- **Blots are its training partners.** They are made of the dungeon's ink, not real animals, and a beaten blot pops into ink.
- **Its door is left so that someone stumbles in.** Wren couldn't finish the Beast herself, so she built a place to grow someone who could. Flint's "accident" was part of her plan. That is the last secret.

The Beast is **an ancient dragon**, a monster rather than an animal, so beating it for good is fine in a family game.
- **It is a dragon, never a wyrm (owner).** The image models weren't trained on wyrms, and the closest they produce is a dragon.
- **Name (draft): Ashmaw.** It sleeps on its own ash at the bottom of the prison, and smoke rises through the depths above it.
- "Ink Dragon" was rejected (owner: it doesn't fit). Other candidates: Gloam, Grimscale, Cinder.

### The other prisoners (owner)

Others stumbled in before Flint. They loop too, so **they remember Flint from one loop to the next**. The dungeon puts them somewhere new each loop, so finding them is part of every run. Some went mad and some gave up. Some may agree to teach him, but each wants something first.

| Prisoner (draft) | Looped for | State | Teaches, and the price |
|---|---|---|---|
| **Moss**, a hedgehog scholar | ~20 years | Gave up. She sits in a safe room, brews tea and won't fight | Glow the first time Flint finds her (free); then the deeper Sight and Ward spells, if he brings her Wren's pages from depths she's too scared to reach |
| **Old Tock**, a mole clockmaker | ~80 years | Lost track of time and talks to the walls, but his hands remember | Shaping and weaving, if Flint solves his "puzzle of the day" (a practice circle he built) |
| **Lord Sootpaw**, a black cat | ~300 years | Went mad. He rules the lower depths, says he *is* the dungeon now, and fights any looper who comes close | The last Shadow spells, but only after Flint beats him |

- **How teaching works:** a prisoner opens a school or a spell. Flint still raises it himself, by use and practice.
- **Sootpaw** replaces InkShadow's Ink King. He shows what happens to someone who keeps all the experience but loses hope: he is the strongest thing in the dungeon after the Beast, and he stopped trying long ago.
- **Count:** three to five prisoners across the game is enough. This table is a draft.

### The chapters (milestones, not levels)

| # | Chapter | Depth | Milestone (the secret) | Boss |
|---|---|---|---|---|
| 1 | **The Same Night** (free) | The Cellars | The loop is real and the dungeon changes every time. Flint meets Moss, who has been here twenty years | **Warden Gnash**, a rat jailer |
| 2 | **The Lock** | The Sunken Library | Wren's first pages: this is a prison, a Beast lies at the bottom, and beating it is the only way out | **The Librarian**, a great horned owl |
| 3 | **The Others** | The Rooftops (under a painted sky) | Flint isn't the only prisoner: he meets Old Tock and finds signs of someone who went mad | **Mother Magpie** |
| 4 | **The Mad King** | The Clock Tower | Sootpaw. Beaten, he finally tells what three hundred years taught him about the Beast | **Lord Sootpaw** |
| 5 | **The Beast** | The Deep | Wren's last page: Flint's coming was the plan. Then the Beast | **The Beast** |

- **Ending:** the Beast falls, and the door opens for good. Every prisoner walks out with Flint: Moss, Old Tock, and Sootpaw, sane again in daylight.
- **After the ending:** Darker Nights, as in InkShadow: the same dungeon, with harder foes and better loot.
- **Free vs paid:** chapter 1 is free, with no sign-up. Chapters 2–5 are a one-time purchase at $4.99 (lookup key `inkshadow_full`). The free chapter ends on its secret: "Something waits at the bottom. Find out what in the full game."

### How the chapters split (draft)

A chapter is **one new depth plus a short list of goals**. When the goals are done, the chapter's secret plays as a scene and the next depth opens. There are no levels inside a chapter: Flint plays loops until the goals are done.

**The rules:**
- **Every loop starts at the door** and goes down through the open depths in order, as a Dead Cells run goes through its areas. A depth ends at its boss. Beating the boss opens the way down, for this loop only.
- **The deepest open depth is the chapter's own.** Below its boss is only the Turning Pool until the chapter's goals are done.
- **Goals can be done across different loops,** and progress is never lost ("2 of 3" in the Journal, counters only go up). For example, find a page in one loop and beat the boss in another.
- **Each next depth opens on the chapter's scene,** not on the boss alone. Beating the Librarian once doesn't open the Rooftops until Flint also knows what the pages say.

**The goals:**

| # | Chapter | Opens | Goals | The scene (secret) | Target time |
|---|---|---|---|---|---|
| 1 | **The Same Night** (free) | The Cellars | Beat Warden Gnash · find Moss · learn Call | Moss: "Twenty years. Everyone goes back to the door." The loop is real | 45–75 min, 6–10 loops |
| 2 | **The Lock** | The Sunken Library | Beat the Librarian · bring Moss 5 of Wren's pages (found in the Cellars and the Library) · learn Far Sight from her | Wren's first pages: a prison, a dragon at the bottom, one way out | ~1 h |
| 3 | **The Others** | The Rooftops | Beat Mother Magpie · find Old Tock and solve his puzzle of the day · find 3 of Sootpaw's marks | Tock tells of the cat who went mad | ~1–1.5 h |
| 4 | **The Mad King** | The Clock Tower | Beat Lord Sootpaw, the depth's boss | Sootpaw, sane for a moment, tells what 300 years taught him about Ashmaw | ~1–1.5 h |
| 5 | **The Beast** | The Deep | Find Wren's last page · beat Ashmaw | Flint's coming was the plan. The door opens for good | ~1.5–2 h |

Goals never ask for a number of loops or a rank to grind. They are things to find, beat or learn. Growth comes from playing; it isn't a gate.

**Going down faster (proposal).** By chapter 5, a loop that goes through every depth runs 30+ minutes, and the Cellars are trivial by then.
- From the door, Flint can **take Wren's stair** down to the top of any depth whose chapter is done.
- He arrives at the body level a full run would have there, but with only a starter wand and no shadow.
- Going through the upper depths stays worth it for the items and shadows they give.

**Free vs paid.**
- The free game is chapter 1 and its scene. Beating Gnash in the free game shows the stairs down, closed: "The full game".
- Free players can keep looping the Cellars, and everything they learn carries into the full game.

## The loop

- **(owner)** Before each loop, the dungeon decides its new shape. Flint always wakes at the door, the one fixed place.
- **How a loop ends:**
  - when Flint falls,
  - or on purpose, by stepping into the **Turning Pool** at the bottom of the depths he can reach. This stops a loop from dragging on once there is nothing left to learn in it.
- **No bell clock.** The first draft's timed events only matter in a fixed castle. In a dungeon that changes every loop, they become noise.
- **Every loop teaches at least one thing:** a spell, a rank, a secret, a Journal entry or a Shadow Book entry. A bot test checks this over 20 beginner loops, the way InkShadow's checked its Sparks.

### Knowledge in a dungeon that keeps changing

Places can't be learned, so knowledge is about **rules, patterns and people**:
- **Signs:** mossy cracks hide a passage; a humming door wants a Force spell; a room with three braziers is a trap.
- **Foes:** each species' moves, weaknesses and binding bonus.
- **Prisoners:** what each one wants, how far along their lesson is, and the signs that one is near (Moss's teacups, Tock's ticking).
- **Fixed things:**
  - the door,
  - a few **anchor rooms** that appear in every layout (Wren's study, the Turning Pool),
  - riddle answers and passwords that work in any layout.
- **Wren's pages:** they turn up in new places every loop. Once read, a page stays in the Journal.

## What resets, what stays

| Lost at the end of every loop | Kept forever |
|---|---|
| Items: wands, focuses, robes, charms, potions, scrolls, coins | **Spells known** |
| Shadows bound **(owner)** | **Spell mastery** per spell |
| Body level (HP, strength), back to 1 | **Shaping** rank (control) and **Shadow skill** |
| The layout itself | **Mana** pool (grows with practice) |
| | **The Journal**: signs, foes, prisoners, anchor rooms, passwords, Wren's pages |
| | **The Shadow Book**: species bound and what you learned about them |
| | **The prisoners' trust** and the lessons they've given |

So the power shifts over the game. In early loops Flint lives on the wand and robe he finds, and loses them. In late loops his mind carries him.

## Magic: learned from what you find, and from other prisoners (owner)

There are no teachers waiting for Flint. Every spell and every rank comes from something in the dungeon, or from a prisoner who agrees to teach:
- **Scrolls:** read one in a fight for a single cast and it's gone; or study it at a **reading desk** (a safe room), which takes a minute of the loop, and it's learned forever.
- **Spellbooks:** rare finds that teach a spell, or a variant of a known one.
- **Inscriptions:** spells carved on walls, some only visible with Sight.
- **Watching foes:** see a foe cast the same spell three times with Sight up, and you learn it.
- **Other prisoners:** each opens a school or a spell for a price (see "The other prisoners").
- **Wren's pages:** her notes on the dungeon and the Beast. They are the story, and they teach the deepest magic.
- **Practice circles:** short, optional exercises in safe rooms that raise Shaping, like keeping a mana bead on a moving path. This is the books' idea that control comes from drill, not from a teacher.

**Schools:**
- **Force:** push, bolt, break shields.
- **Fire:** sparks, burns over time.
- **Ward:** shields, traps.
- **Sight:** shows hidden doors, foe weaknesses, inscriptions and the signs of a nearby prisoner.
- **Shaping:** moves and changes things, for puzzles and shortcuts.
- **Shadow:** **Call**, and the spells that strengthen bound shadows.

**Growth (kept forever):**
- **Mana:** a novice has about three casts. The pool grows with the total mana ever spent. The wand's basic attack is free.
- **Spell mastery 1–5:** casting a spell in fights raises it. Rank 3 opens a variant (Spark → Twin Spark → Chain Spark).
- **Shaping rank 1–10:** from casting and practice circles. Each rank lowers costs and speeds casting. Ranks 3, 6 and 9 let you **weave** two spells into one (Fire + Force = a blast).
- **Preparing spells:** at the vault door Flint picks 4 known spells for the loop. He can swap them at a reading desk.

## Body level (resets each loop)

- Starts at 1 every loop and grows by fighting, as in InkShadow, up to about 15 in a full loop.
- There are no Talent card picks. The choices that matter (spells, Shaping, mastery) are permanent now.
- **(owner)** The body resets every loop and the magic stays, as in the books.

## Items (lost every loop)

| Slot | What it does | Examples |
|---|---|---|
| Wand | The basic attack, free to use | bolt wand, spray wand, beam rod, ink brush (a long lash), orb sling |
| Focus | Boosts one school | lantern (Fire), tuning fork (Shaping), raven quill (Shadow, adds to the bind chance) |
| Robe | HP and defence | |
| Charm | A passive | |
| Potions | Heal and mana | |
| Scrolls | A spell you don't know yet, one cast (or study it, above) | |

- Rarity is in the five colours (grey, green, blue, violet, orange), as in InkShadow.
- Power grows with depth, not with how well the player is doing.
- **Coins** buy things at the safe-room shops and are lost when the loop ends.

## Lengths (targets)

- The first loop is short and ends on purpose: Flint falls in the Cellars after 4–6 minutes and wakes at the door to a changed dungeon. That is how the loop is taught.
- Chapter 1 takes a first-time player about 45–75 minutes over 6–10 loops.
- A full late-game loop takes 25–35 minutes; the whole game about 6–8 hours.

## Scope for chapter 1

Chapter 1 needs:
- movement and combat,
- 3 wands,
- 5 spells (Spark, Shove, Glow, Ward, Call),
- mastery,
- Shaping ranks 1–3 with one practice circle,
- binding with 1 slot,
- body levels,
- item rarity,
- the Journal and the Shadow Book,
- Moss (one prisoner, one lesson),
- the Cellars generator with about 25 room chunks,
- Warden Gnash.

Moss is the only prisoner in chapter 1. Weaving, reading foes with Sight, more shadow slots, the other prisoners and Darker Nights come in later chapters.

## What changes in InkShadow's design

- **Kept:**
  - random rooms, now part of the story,
  - the five areas, with their foes and most bosses,
  - Flint,
  - blots made of ink,
  - shadows (rarity, levels, traits, boss shadows, the Shadow Book),
  - item rarity,
  - pixel art from PixelLab,
  - the headless sim, bots and lab,
  - the controls and phone rules,
  - $4.99 with chapter 1 free.
- **Changed:**
  - player level → a body level that resets each loop, with no Talent picks,
  - Sparks and blueprints → knowledge (spells, mastery, Shaping, Shadow skill, the Journal),
  - shadows are bound by chance (skill against foe power), not taken for free,
  - the Shadow Book no longer gives a starting shadow,
  - Flint the stoat lamplighter → Flint the novice mage, an animal face on a person's body,
  - the castle's areas → depths of Wren's prison,
  - the Ink King → the Beast, with Sootpaw as a mad prisoner and chapter 4's boss,
  - Old Tock: from boss to prisoner and teacher.
- **New:**
  - the loop,
  - the prison and Wren's plan,
  - the other prisoners,
  - spells, schools, Shaping and practice circles,
  - the Journal,
  - anchor rooms.

## Art and engine

- **Art:** pixel art from PixelLab in an ink palette. PixelLab has **5,000 generations** (checked 2026-12-10; they reset 2027-01-09), so the art test can start. It needs, on one screen:
  - Flint, stoat-faced in robes (idle, run, roll, cast),
  - one blot,
  - a Cellars tileset,
  - a bound shadow,
  - a "Call 45%" pool.
- **Portraits** for the prisoners' talk could be painted, like InkRoad's (ElevenLabs), or pixel, like InkHeroes' faces. Painted ones carry more character; pixel ones match the play view. Decide on the art test screen.
- **Engine:** InkShadow's contract applies, generator included: a pure TypeScript sim at 60 Hz that Phaser only draws, plus bots and the lab. Added to it:
  - a **profile** (what stays) kept apart from the **loop** (what resets),
  - the binding formula,
  - the Journal,
  - prisoners: their lessons and moods live in the profile, and the generator places them each loop,
  - anchor rooms in the generator.

## Decisions

**Made (owner, 2026-12-10):**
- combine: build InkShadow around the time-loop mage (the owner's answers built on the combined draft),
- the layout is random, because the dungeon is a prison that makes its prisoners train,
- the creator is a mage who locked a Beast at the bottom. Someone stumbles in by accident, and the only way out is to train long enough to beat the Beast,
- learning comes from finds, plus other prisoners who may teach for a price (some went mad, some gave up),
- shadows don't carry over; the chance to bind one rises with skill and falls with foe strength,
- the body level resets each loop, and the magic stays,
- the hero is Flint, a novice mage with a stoat's face, as in InkRoad. The name stays InkShadow.
- **shadow, not soul,**
- **Call shows its chance** on the pool. It grows with Flint's skill and is lower for stronger foes,
- **the Beast is a dragon**, never a wyrm (image models can't draw wyrms).

**Still open:**
1. **Names:** Archmage Wren, the Beast (draft: Ashmaw), and the prisoners Moss, Old Tock and Lord Sootpaw. These drafts stand unless the owner changes them.
2. **Portraits:** painted like InkRoad's, or pixel? Settle it on the art test.
3. **The chapter split** ("How the chapters split"): one depth plus 2–3 goals per chapter, and Wren's stair for skipping finished depths.
