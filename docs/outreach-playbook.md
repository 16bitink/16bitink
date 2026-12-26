# Outreach playbook

How we email game curators and small creators to bring players to 16bit.ink, without the domain getting marked as spam. The goal is for it to run without the owner doing anything: Claude finds people, writes, sends, follows up and answers simple replies. Until the new email style has proven itself, the owner reviews each batch and nothing goes out without their OK (since 2026-10-20). Video channels have their own playbooks: `docs/shorts-playbook.md` and `docs/longform-playbook.md`. Add each batch to the results log below, then revise the rules if the data says otherwise.

## Where things live

- **Sending:** the Gmail connector, from **hayk@16bit.ink** (the default "Send mail as" in the hayk@alienart.io Google Workspace inbox; the connector has no From field, so it always uses the default). Never send outreach as alienart.io: a spam complaint would hurt the AlienArt business's own email.
- **Threads:** every outreach thread gets the Gmail label `16bit/outreach`. Don't touch AlienArt threads in the same inbox.
- **Contact log:** the Google Sheet "16bit.ink outreach log" (omegascorp@gmail.com's Drive). One row per person: status (`queued`, `sent`, `followed up`, `replied`, `covered`, `no`, `skip: …`), dates, game, tracking tag, thread id, and the research behind the pitch (where their email is published, why they fit, their recent post). Nobody gets a second first email: check the log, and Gmail (`to:<address>`), before writing. No connected tool can edit the sheet's cells (Drive can only create, copy or trash files; the Google Docs connector only edits Docs), so the owner updates it by hand for now.
- **Keys:** the admin MCP at `https://16bit.ink/mcp` (README, "Admin MCP"). `create_key` with the person's name as the note; `list_keys` shows whether they redeemed it.
- **The Gmail connector wraps links for real:** any `https://` link in a message it creates or sends (`send_message`, `create_draft`, plain or HTML body) is rewritten to `https://www.google.com/url?q=…&source=gmail&ust=…`, and recipients get that. Checked 2026-10-20 in the raw MIME of drafts and sent mail. The `ust` timestamp is creation time + 24 h, and Web Curios' reply quoted the wrapped link. The earlier note that this was "display only" was wrong, and all 5 emails of 2026-10-20 went out wrapped. A link without `https://` (`16bit.ink/games/inkfish?via=x`) is left alone but may not be clickable everywhere. A link pasted into Gmail's own editor stays clean. Until there's a sending path that keeps links clean, Claude creates drafts and the owner pastes the link and schedules.
- **Results:** the MCP's `traffic` tool. Each email links to its game page with `?via=<tag>` (e.g. `/games/inkfish?via=phaserworld`), which shows up as the source `16bit.ink/<tag>`, next to the YouTube short links (`16bit.ink/fish`).

## Who we write to

1. **Curators who invite submissions:** browser-game and indie newsletters, link blogs and review sites. They asked to be sent games, so the risk is lowest. The email links to the game and offers a full-game key; outlets that run giveaways are offered a few keys for their readers.
2. **Small creators (about 1k–100k subscribers):** ocean, marine-biology and animal-fact channels first (InkFish and InkCrab are built on real animals), then browser-game and cozy or hidden-gem indie channels. They never asked to be pitched, so the first email has no link: it offers a key and a clip, and the link and key go in the reply when they say yes.

Keys are offered, never pasted into a first email. `create_key` runs only after a yes: one single-use key per person, or several single-use keys for a giveaway (not one shared 5-use key, so each winner gets their own).

Not worth it: guest posts (a B2B SEO tactic, mostly link farms), portals like CrazyGames and Poki (no outside links, their own purchases), anyone who charges for coverage, and channels or sites aimed at under-13s.

**Skip anyone who rejects AI-made games, AI-written emails or AI agents** (owner's decision, 2026-10-20). The code is written with AI help and InkMine's narration is an ElevenLabs voice. Before writing, open their contact or about page and record its exact words on AI, agents and pitches in the log; a summary isn't enough (Web Curios' page said "don't email me with an AI-generated email", the summary said "disclose AI use", and he replied annoyed). Don't bring up AI unprompted. Where a page asks for AI disclosure, say "the ink look is drawn by code, not by an image generator" and "I do use AI help when writing the code". Never say the art is hand-drawn.

## Rules that keep 16bit.ink out of spam

- **Slow ramp:** 5 new emails a day in week 1, 10 in week 2, never more than 20. Spread them through the day.
- **Only addresses the person published** for contact, business or submissions, with the page it's on recorded. Never guess one, never buy lists. Respect "form only" and "don't email" notes.
- **Written for one person:** plain text, at most one link, no attachments, images or tracking pixels. No two emails are the same.
- **Follow-ups are paused** (owner, 2026-10-20) until the owner turns them back on. When on: one, after 7 days, then never again. Any reply ends the sequence.
- **Every email ends with** the 16bit.ink signature, the postal address (CAN-SPAM) and "Not for you? Reply "no" and I won't write again."
- **Brakes:** stop sending for the day after 2 bounces; stop everything and tell the owner on any angry reply or mention of spam.
- **Facts only from the code** (`apps/web/src/data/games.ts`, `games/*/src/levels/`).
- **No prices in first emails** (owner, 2026-10-20). Say what's free ("the first 10 levels are free"); the key offer covers the rest. If someone asks, the price is "a one-time $4.99".

## How the email reads

The first batch (2026-10-20) read as AI-written: all five had the same skeleton (an "I saw X and Y in your issue, so here's…" opener, a store blurb, free chapter and price, an unprompted "drawn by code" line, "Play it here:", a list of three offers). The owner flagged it, and one curator called it out. Sameness is what gives a pitch away in 2026, and a store blurb gives the reader nothing.

- **Short:** 2–3 sentences of body, then the link and one offer. The owner's own replies are the model: plain, a little rough, no polish.
- **Why them, honestly:** one line on why this person, from something they said or do ("your about page says to send projects along", "you cover games with animal leads"). No compliments on posts, no listing two items from their last issue.
- **One concrete, checked detail they'd care about:** a real fact from the game (the field guide's barreleye, the hermit crab vacancy chain, the line boil drawn by code), not genre words.
- **Something for them:** a key, keys for their readers, a clip, or a technical write-up for dev newsletters.
- **Avoid:** colon-style subject lines ("Built with Phaser 4: …"), store copy (level counts, "no sign-up" everywhere), groups of three, self-deprecation, "I know you're busy".
- **Subject:** lower-key and specific, e.g. "a hermit crab game in ballpoint pen".
- **One game per first email**, the one that fits them best. Other games come up only in a reply ("if you liked this, InkCrab is the next one").
- **Don't mention "a new game every Sunday" in first emails** (owner, 2026-10-20). To an AI-wary curator, a game a week reads like churned-out content. It's fine in replies to people who already like a game.

Footer:

```
Thanks,
Hayk
16bit.ink
DUQE Square Business Center, Quarter Deck, QE2, Mina Rashid, Dubai, UAE

Not for you? Reply "no" and I won't write again.
```

## Replies

Answer simple ones the same day: a key (`create_key`, note = their name and outlet), screenshots, a clip or more detail. Mark the row `replied`. Flag the owner, and don't answer, on anything about money (paid coverage, rate cards, sponsorship), contracts, or a complaint. A "no" or "unsubscribe" gets one polite line at most, and status `no`.

## Plan

| Week | What | Volume |
|---|---|---|
| 1 (from 2026-10-20) | Curators who invite submissions | 5/day |
| 2 | Small creators, each with a key (needs the admin MCP connected) | 10/day |
| 3+ | A daily routine does it all: research new names, send, follow up, answer, log | up to 20/day |

A new game is a reason to write again to people who covered or liked an earlier one. For first emails, pick whichever game fits the person, not just the newest.

## Directories and communities (added 2026-10-23)

Cold email got 1 reply from 10 (an angry one). Places that *ask* for games can't be annoyed by a submission, so they come before more email. Submit each game separately: one listing per game, each linking to its own `/games/<slug>?via=<site>` page.

**Now, nothing to build (link-out):**

| Where | How | Notes |
|---|---|---|
| [Foundplay](https://foundplay.io/submit) | Paste the game's URL, sign in with an emailed code, publish | Free, no exclusivity, live right away, link goes to our site. Lists "AI-made originals" too, so no AI problem. Listed: InkCrab (Oct 12), InkFish (Oct 17), InkHeroes (Nov 8, picked up from an X post), InkSnake (Nov 15). By 2026-11-24 it had sent 56 visits and 55 started a game. Next: InkMine (text and clip ready 2026-11-24). Link each game as `/play/<slug>?via=foundplay`, which starts the game and gets counted |
| Phaser | [Showcase forum](https://phaser.discourse.group/t/welcome-to-the-phaser-showcase-forum/19) post per game, Phaser Discord, [editor.phaser.io/share](https://editor.phaser.io/share) for their news | The dev angle: no image files, everything drawn by code. Their "made with Phaser" list reads itch.io metadata |
| Astro showcase | The site's URL posted once in [withastro/roadmap discussion #521](https://github.com/withastro/roadmap/discussions/521); a weekly job adds sites to astro.build/showcase | One entry for the whole site. Posted 2026-11-30 |
| Show HN | One post, from the owner's HN account | "Things people can run… without barriers such as signups" fits: the free levels need no account. Lead with how the ink is drawn by code; expect questions on AI and on the paid part, answer them plainly |
| Reddit | r/WebGames, r/playmygame, r/IndieGaming, r/IndieDev, r/phaser, r/gamedev (Screenshot Saturday) | Owner's account. Read each sidebar first; r/WebGames wants no sign-ups and some account history. One game per post, days apart |

### Foundplay listings ready to submit (2026-12-14)

Foundplay sends the best visitors of any source: in the two weeks to 2026-12-13 it sent 12 visits, and all 12 started a game. These five aren't listed yet (InkMine's text from 2026-11-24 was never saved, so it is redone here). Title ≤ 60 characters, description ≤ 120, genres main first. Type: Original. Works on phones: yes. Multiplayer: no.

| Game | Link | Title | Short description | Genres | Media |
|---|---|---|---|---|---|
| InkMine | `https://16bit.ink/play/inkmine?via=foundplay` | InkMine: Pen-Drawn Space Mining Adventure | Crash on an uncharted moon. Drill for ore, watch your air, print parts and fly home. First world free, no ads. | Adventure, Simulation, Survival | `promo/inkmine-gameplay.mp4` (7 MB) |
| InkCell | `https://16bit.ink/play/inkcell?via=foundplay` | InkCell: Eat, Grow, Divide and Evolve a Cell | Start as a speck under a microscope. Eat, divide and redraw your cell with tails, jaws, spikes. 10 levels free, no ads. | Arcade, Simulation, Survival | `apps/web/public/covers/inkcell.png` (1.2 MB; no gameplay clip yet, InkCell has no recording bot) |
| InkBrick | `https://16bit.ink/play/inkbrick?via=foundplay` | InkBrick: Brick Breaker with a Daily Level | Find the weak spot, break into the shell, watch the ball go wild. Sea otter hero, daily level. 10 levels free, no ads. | Arcade, Puzzle | `promo/inkbrick-gameplay.mp4` (5 MB) |
| InkTanks | `https://16bit.ink/play/inktanks?via=foundplay` | InkTanks: Pixel Tank War Campaign | Steal enemy tank parts mid-fight and rise from Private to General across 50 missions. 10 levels free, no ads. | Action, Shooter, Strategy | `promo/inktanks-gameplay.mp4` (9 MB) |
| InkGecko | `https://16bit.ink/play/inkgecko?via=foundplay` | InkGecko: Pen-Drawn Marble Shooter | A gecko spits marbles to stop the line before the well. Match three, chain combos, ten gardens. 10 levels free, no ads. | Puzzle, Arcade | `promo/inkgecko-gameplay.mp4` (6 MB) |
| **InkFish 2** (prepared 2026-12-26, submit first; Multiplayer: **yes**) | `https://16bit.ink/play/inkfish2?via=foundplay` | InkFish 2: Eat, Grow and Hunt Your Friends in a 3D Sea | Start tiny, eat, grow and bite your friends. Up to 6 in one glowing sea. 10 levels and 3 friend maps free, no ads. | Action, Arcade, Survival | `promo/inkfish2-gameplay.mp4` (19 s of a round with friends, filmed with `games/inkfish2/dev/bots/clip.mjs`) |

One a day rather than all at once, as on itch.io: each listing gets its own moment on the new list. Update the "Listed:" note above as each goes live.

**Later, needs a standalone build of each game's free levels** (a zip with `index.html` at the root, paid levels left out, a "full game at 16bit.ink" end screen):

- **itch.io**: the largest browser-game audience. Upload the free levels, tag the engine as Phaser, link to 16bit.ink for the rest (or sell on itch too: 10% cut by default, and itch handles payment).
- **Newgrounds**: players vote on whether a game stays. Whether it allows links out to a paid version is unconfirmed, so check its upload rules first.
- **Rules checked 2026-11-30: none of these four takes a free chapter that links out to buy on 16bit.ink.**
  - **Game Jolt:** its terms forbid content that will "Advertise any commercial products or activities, except where explicitly allowed by Game Jolt (such as under the Game Jolt Marketplace agreement)". Its site guidelines count "links to off-topic or monetized external websites" as spam. Selling there means its own Marketplace account.
  - **iDev.Games:** hosted upload only. Its terms ban "games or content containing advertising (including pop-ups, banners, video ads, or redirect links)", and it offers its own PayPal shop for full versions. Ask the operator before uploading a build with a buy link.
  - **klyo:** hosted only, even its "move from URL" option. Its terms ban "payments outside klyo tools", and klyo shows its own ads next to games. A "Demo" stage exists but needs the full game due in 7 or 30 days. The only link out is the creator profile's "Your site".
  - **IndieDB and Newgrounds:** rules not read yet (a bot check and a timeout). Read them in a browser before listing.

**Skip:** Poki (web-exclusive for 5 years by default), CrazyGames and GameDistribution/GameMonetize (their SDK and ads, no links out), Bounty Board Arcade ("every game in the Arcade is free").

Forum, Reddit and HN posts go out from the owner's own accounts and in their own words. Claude prepares the facts, clips and screenshots, but doesn't write the posts: a post that reads as AI-written gets called out there just like Web Curios did. Directory forms (Foundplay, klyo) are fine for Claude to fill in.

## Listings for links (checked 2026-12-03)

Google hasn't indexed the key pages, and Bing counts 0 links to the site ([seo-playbook.md](seo-playbook.md), "Indexing"). These are places that list a game hosted on 16bit.ink and link to it. No upload, nothing paid. On every site whose links could be read, the link out is `nofollow`. So expect discovery and "this game exists" signals for Google and AI answers more than ranking power. IndieForGames was the only plain link seen. The research notes, with quotes and sources, are in the session scratchpad. The rules that matter are copied here.

| # | Where | How | What to know | Status |
|---|---|---|---|---|
| 1 | [AlternativeTo](https://alternativeto.net) | Account + verified email → "Suggest new application" → admin review. Free | **Higher bar for games**: "We get a lot of low-quality mobile and web games, so our standard for games is higher than for other software". It also turns down "a page that does one thing, of which there are hundreds", and "bundling a lot of them on one site doesn't change that". Lead with what's different. Licence "Freemium (Pay once)" exists on live entries. No rule on AI-made games; it only declines "thin wrapper" AI tools. No links in descriptions. **One game at a time**; wait for approval before the next | Not started |
| 2 | [browse.games](https://browse.games/submit) | Sign in with Google, Discord or GitHub, paste the URL, pick a category, admin approves in 1–2 days. Max 3 a day | "No ads, no paid rankings, no sponsored slots." **It embeds the game in an iframe** unless the site blocks framing, and 16bit.ink doesn't. See the question below. It already reads r/WebGames, r/playmygame, Show HN and itch.io feeds | Waiting on the framing question |
| 3 | [IGDB](https://www.igdb.com) | Twitch login → Games → + Add Game → admin review | Feeds Twitch, Backloggd and other game databases. "Browser games are allowed". "Demos are not allowed", so each entry is the full game: platform Web browser, developer 16bit.ink, official site = the game page | Not started |
| 4 | [PWAStore.io](https://pwastore.io/submit) | Paste the URL, a crawler checks the manifest. No account | 5 minutes, one entry for the whole site. Small audience (a sample app page had ~95 views) | Not started |
| 5 | [IndieForGames](https://indieforgames.com) | Form, editorial review, "your own site" accepted as the link | The one plain (followed) link seen. Mostly Steam games, so it may decline | Try one |
| 6 | alternative.me, Sugggest, SaaSHub | Account → submit software → suggest as alternative | Software directories; games not mentioned, low value. Only if 1–5 are done | Later |
| 7 | [Games Like Finder](https://gameslikefinder.com) | Contact form; its developer section invites new games | Human-curated "games like X" pages, including Heroes of Might and Magic. Email in the owner's voice (outreach rules apply) | Later |

**Skip:** Virtual Moose (wants an itch page and no AI), browsergames.top (MMO and text games only), AIGameShare and Funox (they host the game), AI Built Games (badge on our page), VibeTopList and Vibe1Up (lists of AI-made games), awesome-jsgames (open source only, PRs unmerged), PWA List and pwa.rocks (closed), Slant (read-only).

**Question for the owner before browse.games:** let it embed our games, or make it link out? Embedded, a player never leaves browse.games. Checkout may also fail inside a frame, and the visit isn't ours. Blocking framing (`Content-Security-Policy: frame-ancestors 'self'`) turns every listing there into a link to 16bit.ink. Check first that Foundplay and the itch edition don't frame 16bit.ink.

Links are tagged `?via=<site>`, as for Foundplay, so `traffic` shows what each sends. Game directories where people click to play (browse.games, Foundplay) get `/play/<slug>?via=<site>`: the game starts right away, and the play screen's canonical passes the link on to `/games/<slug>`. Listings that describe the game (AlternativeTo, IGDB) get `/games/<slug>?via=<site>`.

### AlternativeTo: order and drafts

Order (one at a time, the most different first): **InkSnake → InkHeroes → InkGecko → InkCell → InkFish**, then the rest if those get through. Zuma has only 8 alternatives listed, so InkGecko stands out there. AlternativeTo has no Heroes of Might and Magic III, Wii Tanks or Feeding Frenzy entries: use the closest that exist.

| Game | Suggest as alternative to | Category, tags |
|---|---|---|
| InkSnake | Slither.io, Snake | Games; snake, arcade, browser game, no ads |
| InkHeroes | Heroes of Might and Magic II, VCMI | Games; turn-based strategy, hex battles, browser game |
| InkGecko | Zuma | Games; marble shooter, puzzle, browser game |
| InkCell | Spore, Agar.io | Games; evolution, arcade, browser game |
| InkFish | Agar.io, Slither.io | Games; fish game, arcade, browser game |
| InkTanks | Tanks Rebirth, Wee Tanks | Games; tank game, top-down shooter |

Licence for all: **Freemium (Pay once)**. Platforms: Online / Web, works on phones.

**InkSnake**
> Snake with real snakes, drawn in ballpoint pen. You start as a corn snake on a farm, swallowing mice and frogs whole, and you can see each meal slide down its body. A rat is too big to swallow, so you coil round it and squeeze. Crows peck your tail and a hawk dives at you. Each of the ten chapters is a different species with its own trick: a hognose that plays dead, a sidewinder that hides in the sand, a flying snake that glides between trees, a sea krait on a reef, a king cobra that eats other snakes. Runs in the browser on computers and phones. The first 10 levels are free with no sign-up and no ads; the full game is a one-time purchase.

**InkHeroes**
> A short, phone-sized take on Heroes of Might and Magic III, set among Greek myths. Ride across the map taking mines and treasure, build your towns one building a day, hire hoplites, griffins and minotaurs, and fight on a hex battlefield with retaliation, shooters, flyers, morale, spells and sieges. Each map is hand-made with one clear goal, and a rival lord races you for towns. Painted pixel art, plays in the browser. The first chapter is free with no sign-up and no ads; the full game is a one-time purchase.

**InkGecko**
> A marble shooter drawn in ballpoint pen. A gecko on a garden path spits marbles into a line rolling towards an old well: three of a colour pop, and closing a gap between matching colours rolls the line back for a combo. The gecko's skin turns the colour of the marble in its mouth. Ten gardens, each with its own trick: tunnels, twined pairs, chameleon marbles, bank shots off barn walls. Plays in the browser on computers and phones. The first 10 levels are free with no sign-up and no ads; the full game is a one-time purchase.

**InkCell**
> The cell stage of Spore, made into a whole game. Your cell starts as a speck in a drop of puddle water under an old microscope, eats, dodges hunters and divides, and every time it divides you redraw the daughter: a whip tail for speed, jaws to hunt, spikes for defence. As you grow the view zooms out, and what chased you becomes a snack. Five waters, each with its own boss, drawn in pen and ink. Plays in the browser. The first 10 levels are free with no sign-up and no ads; the full game is a one-time purchase.

**InkFish**
> A fish-eat-fish game drawn in pen and ink. Start as the smallest fry in a sketchbook tide pool and eat your way up the food chain until the fish that hunted you become lunch. Chain meals into an Ink Frenzy, dodge hooks and jellyfish, and grab what sinks from above, like a battery that shocks predators. Plays in the browser on computers and phones. The first 10 levels are free with no sign-up and no ads; the full game is a one-time purchase.

### IGDB and PWAStore

- **IGDB**, one entry per game: name, platform "Web browser", first release date (from `released` in `apps/web/src/data/games.ts`), developer and publisher "16bit.ink", genres from the game's `genre`, the first paragraph of its description as the summary, official website `https://16bit.ink/games/<slug>`, cover from `/covers/<slug>.png`. No "demo" wording: the entry is the full game.
- **PWAStore**: submit `https://16bit.ink/` once. The manifest already has an id, standalone display and 512 px icons.

## Results log

| Date | Sent | To | Game | Replies | Keys redeemed | Visits (`traffic`) |
|---|---|---|---|---|---|---|
| 2026-10-20 | 5 | Phaser World, Gamedev.js Weekly, Web Curios, Cozy Game Reviews, Indie Game Picks | InkFish ×4, InkCrab ×1 | 1: Web Curios, annoyed at an AI-written pitch (owner answered; status `no`) | – | 0 by end of day |
| 2026-10-21 | 5 | Indie Hive, Alpha Beta Gamer, kottke.org, Waxy, Gaming Furever | InkFish ×4, InkMine ×1 | 0 by 2026-10-23 | – | 0 by 2026-10-23 |

Check replies, bounces and visits before each new batch. No follow-ups for the 2026-10-20 batch: it was written in the old style.
