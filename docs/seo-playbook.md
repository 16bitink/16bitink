# SEO playbook

Started October 27, 2026. Search sent 4 visits in the 30 days before; almost everything came from Facebook, Instagram and Reddit.

## The bet

People still search for the old games ours play like ("games like motherload", "fishy flash game"). "Play Zuma" is lost: portals host the originals (CrazyGames runs Motherload through Ruffle) and Google owns "snake game". "Games like X" and nostalgia searches are winnable: their results are full of spam PDFs and thin pages.

Never title a page as if our game were the classic ("Play Zuma online"). Name the classic only to compare, and say ours isn't connected to its makers.

## "Games like X" pages

**One page per old game, not per game of ours** (decided Oct 27, 2026): people search by the old game's name, and our own game already has its page at `/games/<slug>`. One game of ours can have several pages (InkFish: Fishy and Feeding Frenzy). An old game gets its own page only when people search for it by name *and* it has its own story (history, where to play it now); otherwise mention it on a bigger page (Luxor on Zuma's, Hungry Shark on the fish pages, Super Motherload on Motherload's). Two pages with the same list of alternatives would compete with each other.

`/games-like/<classic>`, one data file per page in `apps/web/src/data/gamesLike/pages/<slug>.ts` (listed in `gamesLike/index.ts`), page in `apps/web/src/pages/games-like/[slug].astro`. The game page's "For fans of…" line links to each of its pages ("More games like Fishy · Feeding Frenzy"), and the sitemap lists it once its game is out. `/games-like` lists them all and is linked from every page's footer.

| Page | Our game | Status |
|---|---|---|
| Motherload | InkMine | Built Oct 27, 2026 |
| Zuma (leads with **no ads**: Megazuma on Playgama shows an ad before its game starts) | InkGecko | Built Oct 27, 2026 |
| Fishy (the free browser / Flash angle) | InkFish | Built Oct 27, 2026 |
| Feeding Frenzy (the PC / console / phone angle, so it doesn't repeat Fishy's list) | InkFish | Built Oct 27, 2026 |
| Heroes of Might and Magic III | InkHeroes | Written and checked Oct 27, 2026; hidden (`coming: 'InkHeroes'`) until InkHeroes is in the catalog. When `feat/inkheroes` merges, the test asks to remove `coming`: re-check Olden Era's status and the remake's date then |
| Snake (with the Blockade → Nokia → Google history) | InkSnake | Built Oct 27, 2026 |
| slither.io (honest that ours is single-player; a different list from Snake's) | InkSnake | Built Nov 12, 2026 |
| Agar.io (eat-and-grow without other players; a different list from the fish pages) | InkFish | Built Nov 12, 2026 |
| Pull the Pin ("the pin puzzle from the ads, without the ads"; Popcore's name only as the thing compared) | InkPin | Built Nov 12, 2026 |
| Wii Tanks (the Tanks! minigame in Wii Play; no re-release, so "where to play it now"; Wii-inspired games under their own names, no fan copies using Nintendo's name) | InkTanks | Built Nov 15, 2026 |
| Battle City (also "Tank 1990", the multicart hack; official re-releases: Arcade Archives, Namco Museum Archives) | InkTanks | Built Nov 15, 2026 |
| Tank Trouble (honest that ours is single-player; couch and online tank games for friends) | InkTanks | Built Nov 15, 2026 |
| diep.io (tank upgrades without other players; .io and online tank games) | InkTanks | Built Nov 15, 2026 |
| Breakout (the h1 leads with "block breaker", the name people type; Arkanoid, DX-Ball, BlackBerry BrickBreaker, Google's Block Breaker and Idle Breakout as sections, not pages of their own) | InkBrick | Built Nov 29, 2026 |
| Feed and Grow: Fish (the 3D, play-with-friends angle; a different list from Feeding Frenzy's except SHARK! SHARK!) | InkFish 2 | Built Dec 28, 2026 |

A page may point to a second game of ours with `alsoOurs` (Feeding Frenzy leads to InkFish and mentions InkFish 2).

Each page: an opening answer of 60 words at most naming our game and the classic, ours first with a Play button, 3+ honest alternatives with official links (competitors too), a comparison table with an **Ads** row, the classic's history and where to play it now, an FAQ, and sources. Tests in `apps/web/test/gamesLike.test.ts` hold these rules.

## Flash games roundup

`/flash-games` (data in `apps/web/src/data/flashGames.ts`): 12 well-known Flash games, each with a legal way to play it today (the maker's site, an official remaster, the Flashpoint Archive; never "unblocked" portals, and no Newgrounds links until someone checks they play). Games ours plays like (Motherload, Fishy) link to their "games like" page and back. It's the page to post where Flash fans gather (r/flashgames). Built Oct 27, 2026.

## Games without ads hub

`/games-without-ads` (data in `apps/web/src/data/noAdsGames.ts`, page in `apps/web/src/pages/games-without-ads.astro`): our games straight from the catalog, each linking to its "games like" pages, then other places with no ads (Apple Arcade, Netflix Games, Google Play Pass, Lichess), each in its maker's own words. Why free games have ads, how to tell before you play, kids. Linked from every page's footer. Built Nov 29, 2026. Only list a place whose own page (or a solid source) says it has no ads: itch.io allows developer ads and NYT Games shows ads, so neither is on it. Tests in `apps/web/test/noAdsGames.test.ts`.

## Games to play with friends hub

`/games-to-play-with-friends` (data in `apps/web/src/data/friendsGames.ts`, page in `apps/web/src/pages/games-to-play-with-friends.astro`): our games with rooms, from the catalog's `friends` field, then other makers' browser games, a different kind each, with players, price and ads. Linked from every page's footer. Built Dec 28, 2026. A new game of ours with rooms joins by itself once it has `friends`, which also adds two FAQ answers to its page and marks it multiplayer in its structured data. Tests in `apps/web/test/friendsGames.test.ts`.

## How it's drawn (the page other sites can link to)

`/how-its-drawn` (data in `apps/web/src/data/howItsDrawn.ts`, page in `apps/web/src/pages/how-its-drawn.astro`): a technical write-up of how InkFish and InkSnake draw their pen-and-ink look in code, with no image files. It's for developers, so it's the page to pitch for links (Phaser's news page, Show HN, r/gamedev), not a game page. Linked from every page's footer. Built Nov 30, 2026.

- **Only claim "drawn in code" for games that are.** InkFish and InkSnake are described; InkCrab, InkGecko and InkMine also draw in code; InkBrick, InkCell, InkHeroes and InkTanks load image files, and the page says so.
- **Every number comes from the code**, and a separate fact-check agent reads the code again before each update (the first check found 3 real errors, such as "no art is drawn during play": InkFish draws some fish, glows and birds mid-level).
- **Code excerpts are quoted exactly.** `apps/web/test/howItsDrawn.test.ts` fails when a quoted line no longer appears in its file, so an excerpt can't drift from the code. It also fails on "hand-drawn" anywhere but the FAQ answer that says the art isn't.
- **Figures are rendered by the games' own drawing code** (`drawFish`, `CORN.drawStrip`), in a browser on the game's dev server, importing `/@fs/<repo>/games/<slug>/src/art/…`. Re-render them when the art changes.

## Candidate pages

From keyword research on Nov 29, 2026 with the free-seo tools: Google autocomplete for the phrases, Google Trends (US, 12 months) for interest, and Bing Webmaster keyword data for real counts. The keywords are saved in the free-seo store (project `16bitink`, `en`; load with `keywords_load`; tier: high ≥1,000, mid 100–999, low 1–99, zero). Every candidate still goes through "Adding a page" below.

**Reading the Bing numbers.** They are Bing US exact-match searches, Oct 30 to Nov 29, 2026. Bing is a small share of US search, so Google volumes are several times bigger, but the order holds. Bing reports counts down to 1, and almost every long phrase is 0: Bing searchers type short head terms. "games like motherload" (a page we built) is 0 too, so a 0 means "too small for Bing", not "nobody searches it on Google". Judge a page by its cluster of head terms, not by its long phrases.

| # | Page | Our game | Target phrases (Bing searches / 30 days) | Notes |
|---|---|---|---|---|
| 1 ✅ built Nov 29 | Breakout, the block breaker (Atari 1976 → Arkanoid → DX-Ball → BlackBerry BrickBreaker → Google's versions) | InkBrick | block breaker 4,540; atari breakout 1,173; brick breaker 634; breakout game 413; breakout games 409; arkanoid 163; brick breaker game 144; block breaker game 116; dx ball 51. About 7,600 a month | The biggest cluster, and InkBrick is out. Interest follows the school year: "block breaker" ran ~340 a week in June, ~210 in July and ~1,090 in November. Lead with the name people type ("block breaker", "brick breaker"), not "games like Breakout": that results page is full of Arena Breakout. Since Jan 2025 a Google search for "block breaker" shows Google's own playable game, so on Google the head term mostly ends there; list it honestly in "where to play it now", next to the removed 2013 Atari Breakout image-search egg. Another ~3,500 searches a month look for Google's game by name ("google block breaker" 1,438, "block breaker google" 691, "google games block breaker" 298, "google doodle block breaker" 207 and smaller variants); don't target them. |
| 2 ✅ built Nov 29 | Games without ads (a hub, not a "games like" page) | All | games no ads 306; games with no ads 235; free games no ads 233; free games with no ads 205; no ads games 192; ad free games 190; no ad games 154; free games without ads 118; games without ads 96; online games no ads 65. About 1,800 a month | Steady all year (~60–80 a week on "games no ads"). Use the short phrases: the long ones from autocomplete ("browser games no ads", "for kids", "no download") are all 0 on Bing. Many searchers want solitaire, mahjong or phone apps, so the page answers "browser games, no download" in its first line. One honest page, not one per game (scaled content policy). Skip "free online games no download" (8,521): Arkadium and MSN card games own it. |
| 3 | Mini Motorways (and Mini Metro) | InkRoad | mini metro 225; mini motorways 194; traffic game 54; mini motorways free 15. Every "games like mini motorways" phrase is 0 | Small and flat (~50 a week). Both head terms are people looking for the game itself. Build last; hide with `coming: 'InkRoad'` until InkRoad is in the catalog, as with HoMM3. |

From research on Dec 28, 2026 for InkFish 2 (Bing US, Nov 28 to Dec 28):

| # | Page | Target phrases (Bing searches / 30 days) | Notes |
|---|---|---|---|
| 4 ✅ built Dec 28 | Feed and Grow: Fish | feed and grow fish 1,034; fish feed and grow 194; feed and grow fish free 152. About 1,600 a month | The closest match to InkFish 2. |
| 5 ✅ built Dec 28 | Games to play with friends (hub) | games to play with friends 710; online games to play with friends 375; multiplayer browser games 326; browser games to play with friends 103. About 2,900 a month | Many small sites compete. Skip "2 player games" (33,620): the portals own it. |
| 6 | Fireboy and Watergirl | fireboy and watergirl 12,328; "games like…" is 0 | For the Together levels. Google suggests "for 2 players online", but most searchers want the original. |
| 7 | Hungry Shark | hungry shark evolution 699; hungry shark 565; hungry shark world 366. About 1,700 a month | Thin, generated results. It would change the rule above that it stays a mention on the fish pages. |

Dropped then: Deeeep.io (about 1,900): those players want matches with strangers, and it would overlap the Agar.io page.

Dropped:
- **Idle Breakout as its own page.** "idle breakout" has 3,144 searches, but its related searches are "idle breakout codes" (238), "unblocked" (128), "hooda math" (64) and "cheats" (28): players looking for that idle game, at school. "games like idle breakout" is 0 on Bing. Bing also lists Idle Breakout among the top related searches for "brick breaker", so two InkBrick pages would compete for the same searches. Give it a section on the Breakout page instead (what it is, where to play it, and that InkBrick isn't an idle game).
- **The long brick breaker phrases** ("with power ups", "with bosses", "from early 2000s", "blackberry", "windows xp", "what is the original"): all 0 on Bing. Keep them as headings and FAQ questions on the Breakout page; they cost nothing there.

Not new pages:
- **InkFish** (done Nov 29: h1 and two FAQ entries on the Fishy page): add the short forms to the Fishy page's headings and FAQ: "fish eat fish" (403), "fishy game" (167), "fish eat fish game" (97), "fish eat getting big" (58), "fish eating game" (32). The long descriptions from autocomplete ("fish game where you eat fish to get bigger", "fish eat fish game no ads") are 0 on Bing. Steady all year, ~80–125 a week. Skip "fish eat fish 3 player" (96): a specific multiplayer game.
- **InkCrab:** skip "hermit crab game". It is 0 on Bing, near zero on Trends, and its results are about Another Crab's Treasure.

## Adding a page

1. Research agent: facts about the classic and alternatives, each with a source. Anything only one weak source backs is marked unconfirmed and left out.
2. Write the entry. Keep spoilers out and claims about competitors to what's sourced or seen (ads included).
3. A separate fact-check agent reads the entry and checks every claim and link. The Motherload check caught 8 problems, including outdated platform lists and a wrong mechanic, so never skip it.
4. Tests, then a look at the page at desktop and phone width.
5. After deploy: Search Console → URL Inspection → Request indexing.

## Indexing (checked December 3, 2026)

Search Console and Bing Webmaster Tools are connected to Claude's `search-console` tool (Google property `sc-domain:16bit.ink`, Bing `https://16bit.ink/`). After running `npx -y search-console-mcp@2.1.4 setup --engine=google|bing`, reconnect it with `/mcp`.

What the first check found:

- **Google knew little of the site.** About 360 impressions and 41 clicks in 3 months. `/games/inksnake`, `/games/inkfish`, `/games-like/snake`, `/slither-io`, `/breakout` and `/games-without-ads` were "unknown to Google"; `/games/inkbrick` and `/how-its-drawn` "Discovered – currently not indexed". The sitemap itself was fine (43 pages, no errors).
- **Google indexed the bare `/play/<slug>` game screens** (about 40 words) instead of the game pages (about 800 words), because the play screen had no canonical. It now points to `/games/<slug>`.
- **Bing had no sitemap and had never found the "games like" pages**, and counted 0 links from other sites. The sitemap and 30 pages were submitted to Bing on December 3.
- So the next lever is **links from other sites**, not more pages: directories, AlternativeTo listings, Reddit, Show HN for `/how-its-drawn`.

Tools:

- **IndexNow** (Bing, Yandex and others): `pnpm --filter @16bitink/web indexnow` sends every page in the live sitemap; add `--since YYYY-MM-DD` to send only pages changed since then. Run it after a deploy that adds or changes pages, not every day. The key file is `apps/web/public/<key>.txt`.
- **Google** has no submission API for normal pages: use URL Inspection → Request indexing in Search Console (about 10 a day).
- **`/llms.txt`** lists the games, the "games like" pages and the guides for AI assistants, built from the catalog (`apps/web/src/lib/llms.ts`), so new games and pages join it by themselves.

## Ranking in Google and AI answers

- Answer first: each section opens with a sentence that answers its heading alone. AI answers quote these.
- Specific, sourced facts (dates, makers, mechanics), comparison tables, a neutral tone.
- A byline (Hayk) and an `updated` date. Re-check facts and bump `updated` every few months: AI answers favour fresh pages.
- Structured data: Article, ItemList, FAQPage (Google shows no FAQ snippets for most sites any more, but it helps machines read the page).
- Don't block AI crawlers (OAI-SearchBot, PerplexityBot, ClaudeBot). ChatGPT search leans on Bing's index, so Bing Webmaster Tools matters as well as Google Search Console.
- No mass template pages: Google's scaled content abuse policy targets pages made mainly to rank. A few hand-checked pages instead.
- Post history pages where the fans are (r/flashgames, r/HoMM3): AI answers cite Reddit heavily.
- Every two weeks, ask ChatGPT, Perplexity and Google AI Mode the same searches and note whether we're cited.

## Audits

Seven checklists from Bevizio's free SEO pack (MIT) live in `.claude/skills/`: technical SEO, indexing and crawl health, duplicate intent, content opportunities, internal linking, freshness, and the growth-stage gate (we're early stage, under ~300 search clicks a month, so new pages beat polishing old ones). Run the technical and indexing checks after any deploy that adds pages. Their first run (Oct 29, 2026) found About/Terms/Privacy pointing their canonical at `/about.html` and the About page claiming the art was drawn on paper; both fixed.
