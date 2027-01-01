export type GameStatus = 'playable' | 'sketching';

/** How a game is drawn: its title is lettered to match, and the catalog will filter by it. */
export type ArtStyle = 'ink' | 'pixel' | 'glow';

/** Colours for the play page splash, matching the game's first screen. */
export interface GameTheme {
  readonly paper: string;
  readonly ink: string;
  readonly accent: string;
}

/** Web fonts the game draws with; loaded before it mounts. */
export interface GameFonts {
  /** Google Fonts css2 query, e.g. `family=Caveat:wght@500;700`. */
  readonly googleCss: string;
  /** CSS font shorthands to await, e.g. `32px Caveat`. */
  readonly await: readonly string[];
}

export interface CatalogGame {
  readonly slug: string;
  readonly title: string;
  /**
   * A few words after the name ("Eat & Grow" → "InkFish: Eat & Grow") when the name alone is shared
   * with other things in search: shown under the title and given to search engines as its full name.
   */
  readonly subtitle?: string;
  /** The game's own pages elsewhere (its itch.io page…), so search engines tie them to this game. */
  readonly sameAs?: readonly string[];
  readonly tagline: string;
  /** What people type into a search box to find a game like this, e.g. "fish-eat-fish game": used in the page title and FAQ. */
  readonly kind?: string;
  /**
   * Well-known games this one plays like, for people searching for them: shown as "For fans of …" and
   * answered in the FAQ. `how` says honestly what's alike and what's its own; name other games only
   * to compare, never as if this were one of them.
   */
  readonly fansOf?: { readonly games: readonly string[]; readonly how: string };
  /**
   * Can be played with friends: how many share one room, and the answers to what people ask about it.
   * Puts the game on /games-to-play-with-friends and the questions in its FAQ.
   */
  readonly friends?: { readonly upTo: number; readonly how: string; readonly cost: string };
  /** The results-page description, when the first paragraph of `description` leaves out something people search for. */
  readonly searchDescription?: string;
  /** Genres for search engines' structured data. */
  readonly genre?: readonly string[];
  /** A path to type from a video, e.g. "fish" for 16bit.ink/fish: it opens the game page and is counted as its own source. */
  readonly short?: string;
  readonly description: readonly string[];
  readonly status: GameStatus;
  readonly cover?: string;
  /** How the game is drawn; ink when unset. */
  readonly style?: ArtStyle;
  /** Has a silent gameplay loop in src/assets/loops/ (made by scripts/loops.mjs), played over the cover. */
  readonly loop?: boolean;
  /** Release day (YYYY-MM-DD, UTC): the home page marks a game "New" from it until newUntil. */
  readonly released?: string;
  /** Last day the game itself changed (YYYY-MM-DD, UTC): its newest changelog entry's day (data/changelog.ts). */
  readonly updated?: string;
  /** How much game there is: chapters, and levels when counted; `ready` below `chapters` means the rest is still being made. */
  readonly size?: { readonly chapters: number; readonly ready?: number; readonly levels?: number };
  /** What the free demo gives, in a few words: "10 levels free". */
  readonly demo?: string;
  /** Display price for the full-game unlock; the charged amount lives in Stripe. */
  readonly price?: string;
  /**
   * Stripe Price lookup key for the full-game unlock. Set it on the price
   * in the Stripe dashboard; change prices there without redeploying.
   */
  readonly stripeLookupKey?: string;
  readonly theme?: GameTheme;
  /** Home-screen icon set in public/icons/ (rendered by scripts/icons.mjs); the brand icon if unset. */
  readonly icon?: string;
  /** Screen orientation once installed. */
  readonly orientation?: 'any' | 'landscape' | 'portrait';
  readonly fonts?: GameFonts;
  readonly features?: readonly string[];
  readonly controls?: readonly string[];
}

export const GAMES: readonly CatalogGame[] = [
  {
    slug: 'inkfish',
    title: 'InkFish',
    // "Inkfish" alone is also an iOS game, a Final Fantasy XIV fish and squid: the subtitle is ours alone.
    subtitle: 'Eat & Grow',
    sameAs: ['https://16bitink.itch.io/inkfish'],
    tagline: 'Eat smaller fish. Grow. Don’t get eaten.',
    kind: 'fish-eat-fish game',
    fansOf: {
      games: ['Feeding Frenzy', 'Hungry Shark'],
      how: 'It plays the same way: you start as the smallest fish in the water, eat anything smaller than you and grow until the fish that hunted you become lunch. InkFish adds its own ideas: chained meals build an Ink Frenzy, hooks and jellyfish drift through, and things sink from above, like a battery that shocks predators.',
    },
    genre: ['Arcade', 'Casual', 'Survival'],
    short: 'fish',
    description: [
      'A fish-eat-fish game drawn entirely in pen and ink. Start as a doodle-sized fry in a sketchbook tide pool and eat your way up the food chain.',
      'Chain meals into an Ink Frenzy, dodge fishing hooks and jellyfish, and grab what sinks from above: a battery to shock predators into lunch, or a plastic bag you really shouldn’t eat.',
    ],
    status: 'playable',
    cover: '/covers/inkfish.png',
    loop: true,
    released: '2026-10-03',
    updated: '2026-12-14',
    size: { chapters: 10, levels: 100 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkfish_full',
    theme: { paper: '#f4eddc', ink: '#1b1a1f', accent: '#1f3f8a' },
    icon: 'inkfish',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat'] },
    features: [
      'Chapter 1 free: 10 levels, no sign-up',
      'Full game: 90 more levels across 9 deeper zones',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: ['Mouse / finger: swim', 'Space, click or the dash button: dash', 'Esc / P / ❚❚: pause', 'M / ♪: sound on/off'],
  },
  {
    slug: 'inkcrab',
    title: 'InkCrab',
    tagline: 'Eat. Grow. Find a bigger shell.',
    kind: 'hermit crab game',
    fansOf: {
      games: ['Another Crab’s Treasure', 'Feeding Frenzy'],
      how: 'Like Another Crab’s Treasure, you are a hermit crab trading up into bigger shells, but InkCrab is a small 2D arcade game, not a Soulslike. Like Feeding Frenzy, you eat to grow: dig through the sand, outgrow your shell, race rival crabs to the next one and hide from gulls, foxes and the tide.',
    },
    genre: ['Arcade', 'Casual', 'Survival'],
    short: 'crab',
    description: [
      'A hermit crab game drawn in ballpoint pen. Dig through a beach cut open like an ant farm, eat what you find, and trade up into ever-bigger shells, but swapping leaves you soft and defenceless for a moment.',
      'Out-race rival crabs to empty shells, lead a vacancy chain of little crabs behind you, and keep out of sight of gulls, foxes and the rising tide across ten beaches, from coral atolls to frozen shingle.',
    ],
    status: 'playable',
    cover: '/covers/inkcrab.png',
    loop: true,
    released: '2026-10-11',
    updated: '2026-11-12',
    size: { chapters: 10, levels: 100 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkcrab_full',
    theme: { paper: '#f5f0e1', ink: '#26316a', accent: '#b3322b' },
    icon: 'inkcrab',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat'] },
    features: [
      'Beach 1 free: 10 levels, no sign-up',
      'Full game: 90 more levels across 9 more beaches',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: [
      'Arrows / WASD or the stick: walk and aim',
      'Space or the jump button: jump',
      'X / C or tap a tile: dig / place sand',
      '↑ + C or stick up + dig: build a step to climb',
      'E / Enter or tap a shell: move house',
      'Hold Z or the hide button: hide in your shell',
      'Esc / P / ❚❚: pause',
    ],
  },
  {
    slug: 'inkmine',
    title: 'InkMine',
    tagline: 'Dig. Repair. Find your way home.',
    kind: 'space mining game',
    fansOf: {
      games: ['Motherload', 'SteamWorld Dig'],
      how: 'Yes, the loop is the same: drill down for ore and get back up before your drill energy and air run out. InkMine puts it on small alien worlds with a story: a wormhole threw you onto a moon no chart has, you print the parts your wrecked lander needs to fly again, and you meet aliens who speak no language you know.',
    },
    genre: ['Adventure', 'Mining', 'Exploration'],
    short: 'mine',
    description: [
      'A mining game drawn in ballpoint pen. A wild wormhole tore your ship apart and threw you down onto a small grey moon, among stars no chart has. Dig for copper, graphite, silver and ice, and print what the wreck of your lander needs to fly again.',
      'Every block costs drill energy and every trip costs air. Follow a strange call over the horizon to the Lamplighters, who speak no language you know, trade them silver from deep down for a drive core, and climb back up to your starship, waiting dark in orbit.',
    ],
    status: 'playable',
    cover: '/covers/inkmine.png',
    loop: true,
    released: '2026-10-17',
    updated: '2026-11-12',
    size: { chapters: 10, ready: 3 },
    demo: 'First world free',
    price: '$4.99',
    stripeLookupKey: 'inkmine_full',
    theme: { paper: '#f4eddc', ink: '#1f2a55', accent: '#4a2f7a' },
    icon: 'inkmine',
    orientation: 'landscape',
    fonts: {
      googleCss: 'family=Caveat:wght@500;700&family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500',
      await: ['32px Caveat', '32px "EB Garamond"', '600 32px "EB Garamond"', 'italic 32px "EB Garamond"'],
    },
    features: [
      'Chapter 1 free: Graphite, your lander and your starship, no sign-up',
      'Full game: Mycel, a fungal moon with an alien wreck, and Brine, a purple sea world to swim and flood',
      'New worlds round the orange star arrive as free updates',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: [
      'Arrows / WASD or the stick: walk; push into rock to drill (up and down too)',
      'Space or the jump button: jump; hold it for the jetpack',
      'L or the bag button at the lander: go aboard; away from it: inventory',
      'Inventory or tap a gauge: feed the drill or the air',
      'Esc / P: inventory and pause',
      'M / ♪: sound on/off',
    ],
  },
  {
    slug: 'inkgecko',
    title: 'InkGecko',
    tagline: 'Spit. Match three. Keep them from the well.',
    kind: 'marble shooter game',
    fansOf: {
      games: ['Zuma', 'Luxor'],
      how: 'Yes, it is the same kind of marble shooter: a line of coloured marbles rolls along a path, your gecko spits marbles into it, and three of a colour pop before the line reaches the end. Close a gap between two matching colours and the line rolls back for a combo. Each of InkGecko’s ten gardens adds its own trick, from tunnels and twined pairs to bank shots off barn walls.',
    },
    genre: ['Puzzle', 'Arcade', 'Casual'],
    short: 'gecko',
    description: [
      'A marble shooter drawn in ballpoint pen. A gecko sits on a garden path and spits painted marbles into a line rolling towards an old well. Three of a colour pop, and when the colours either side of the gap match, the line rolls back for a combo.',
      'Its skin turns the colour of the marble in its mouth. Ten gardens, from a lily pond and a greenhouse to an old barn and a garden at night, each with a new trick: tunnels, windfalls, twined pairs, chameleon marbles, bank shots off barn walls and broken columns to glance off.',
    ],
    status: 'playable',
    cover: '/covers/inkgecko.png',
    loop: true,
    // Listed on the home page from this day (see isOut); its pages answer before that, for a look ahead of launch.
    released: '2026-10-22',
    updated: '2026-11-11',
    size: { chapters: 10, levels: 100 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkgecko_full',
    theme: { paper: '#f5f0e1', ink: '#26316a', accent: '#5f8f4e' },
    icon: 'inkgecko',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat'] },
    features: [
      'Garden 1 free: 10 levels, no sign-up',
      'Full game: 90 more levels across 9 more gardens, each with its own new trick',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: [
      'Mouse / finger: aim and spit',
      'Right-click, Space or tap the gecko: swap marbles',
      'A / D or arrows: run along the branch; W / Enter: spit',
      'Q / E or tap a lily pad: hop',
      'Esc / P / ❚❚: pause',
      'M / ♪: sound on/off',
    ],
  },
  {
    slug: 'inksnake',
    title: 'InkSnake',
    tagline: 'Eat. Grow. Coil round what you can\u2019t swallow.',
    kind: 'snake game',
    fansOf: {
      games: ['Snake', 'Slither.io'],
      how: 'Yes, it plays like the classic Snake: you steer a snake that never stops, eat to grow longer, and must never bite your own body. InkSnake adds real snakes and real hunters: prey too big to swallow has to be coiled round and squeezed, a hawk circles and dives, crows peck your tail, and each chapter is a new species with its own way of hunting.',
    },
    genre: ['Arcade', 'Action', 'Casual'],
    short: 'snake',
    description: [
      'Snake, drawn in ballpoint pen, with real snakes. Steer a corn snake round a farm, swallowing mice and frogs whole: you can see each meal slide down its body as it grows longer. A rat is too big to swallow, so circle round it and squeeze.',
      'Everything that hunts snakes is hunting you: crows peck your tail, a red-tailed hawk circles and dives, and the Old Tomcat waits at the end of the farm.',
      'Then nine more snakes, each in its own place with its own trick: a hognose that plays dead, a sidewinder that buries itself in the dunes, an egg-eater in the savanna, a flying snake gliding between rainforest crowns, a sea krait holding its breath on the reef, a viper that lures birds with a spider on its tail, an adder warming itself on the heath, a king cobra that eats other snakes, and an anaconda in the flooded forest.',
    ],
    status: 'playable',
    cover: '/covers/inksnake.png',
    loop: true,
    released: '2026-10-25',
    updated: '2026-11-12',
    size: { chapters: 10, levels: 100 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inksnake_full',
    theme: { paper: '#f5f0e1', ink: '#26316a', accent: '#c8602c' },
    icon: 'inksnake',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat'] },
    features: [
      'The farm free: 10 levels, no sign-up',
      'Full game: 90 more levels with 9 more snakes, each in its own place with its own trick and its own boss',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: [
      'Mouse / finger: steer the head',
      'Click, tap or Space: strike',
      'E / Shift / the button: your snake\u2019s trick (play dead, bury, glide…)',
      'Arrows / WASD: steer',
      'Esc / P / ❚❚: pause',
      'M / ♪: sound on/off',
    ],
  },
  {
    slug: 'inkpin',
    title: 'InkPin',
    tagline: 'Pull the pins. Get the gold. Get out.',
    kind: 'pin puzzle game',
    fansOf: {
      games: ['Pull the Pin', 'Homescapes'],
      how: 'It is the pin puzzle from those mobile ads: pull golden pins in the right order so the treasure flows to the hero and the danger misses him. Here it is the whole game: 50 pin puzzles, no town to renovate, no ad after every pull. Every level is read-it-then-pull: water, lava, gold and the guards always do the same thing, so a lost level is down to your order, not luck.',
    },
    genre: ['Puzzle', 'Casual'],
    short: 'pin',
    description: [
      'The pin puzzle from the mobile ads, made into a whole game, without the ads. Nib, a raccoon ruin explorer, goes after the treasure of five lost ruins: pull the golden pins in the right order so the gold pours down to him and the lava, bad air and the ruins’ animal guards never touch him.',
      'Everything is simulated for real: water cools lava into stone, gas blasts cracked walls, coins pour like sand. Gate pins push back in to cut a flow mid-pour, pins block pins, and some rooms are two screens tall. Get the relic, sweep the room for gold, and get Nib out.',
    ],
    status: 'playable',
    cover: '/covers/inkpin.png',
    loop: true,
    released: '2026-11-01',
    updated: '2026-11-12',
    size: { chapters: 5, ready: 3, levels: 50 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkpin_full',
    theme: { paper: '#f5f0e1', ink: '#26316a', accent: '#c8402f' },
    icon: 'inkpin',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat'] },
    features: [
      'Chapter 1 free: 10 levels in the Jungle Temple, no sign-up',
      'Full game: the Volcano Shrine and the Desert Tomb now, with more ruins on the way as free updates',
      'Guards in every ruin: boars, porcupines, salamanders, armadillos and frogs',
      'One-time purchase: no subscription, no ads, no energy timers',
    ],
    controls: [
      'Tap or click a pin, or drag it along its ring: pull it',
      'Phone: the stick in the corner walks Nib (push it up or down on a vine to climb), the round button jumps',
      'Arrows / A D: walk; Space: jump; ↑ ↓: climb a vine',
      'Pinch, ctrl + wheel, + − keys or the + − buttons: zoom; drag the board: look around',
      'R or ↺: restart',
      'Esc / P / ❚❚: pause · M / ♪: sound on/off',
    ],
  },
  {
    slug: 'inkheroes',
    title: 'InkHeroes',
    style: 'pixel',
    tagline: 'Raise an army. Build your towns. Win back the Border March.',
    kind: 'strategy game',
    fansOf: {
      games: ['Heroes of Might and Magic III'],
      how: 'Yes, it plays like Heroes III: heroes ride across the map taking mines and treasure, your towns build one thing a day and hire each week’s troops, and fights happen on a hex field with retaliation, shooters, flyers, morale, luck, spells and sieges. InkHeroes makes it short and phone-sized: a campaign of hand-made maps with one clear goal each, a rival lord who races you for towns and retreats to fight another day, and every number shown before you commit.',
    },
    genre: ['Strategy', 'Turn-based', 'Fantasy'],
    short: 'heroes',
    description: [
      'A turn-based strategy game in painted pixel art, set among the myths of ancient Greece. Lead the knight Rowan across the Border March: take sawmills and gold mines, open treasure chests, and fight satyrs, wolves, Stymphalian birds, cyclopes and hydras on a hex battlefield.',
      'Grow your towns one building a day and hire Hoplites, Slingers, Griffins and Minotaurs. Find a spellbook, buy a Catapult to break town walls, gear your heroes and hire the priestess Ianthe to ride beside Rowan. Then race the rival lord Kassander for Eudora before you storm his fortress of Korax.',
      'Early access: chapter 1, The Border March, is complete and free, three maps that grow into one land, with a narrator telling the story. More chapters, each a new people with its own heroes, troops and war machine, are being made.',
    ],
    status: 'playable',
    cover: '/covers/inkheroes.png',
    // Listed on the home page from this day (see isOut); its pages answer before that, for a look ahead of launch.
    released: '2026-11-08',
    updated: '2026-11-09',
    size: { chapters: 4, ready: 1 },
    demo: 'Chapter 1 free',
    price: '$4.99',
    stripeLookupKey: 'inkheroes_full',
    theme: { paper: '#15110d', ink: '#efe2c2', accent: '#d4a849' },
    icon: 'inkheroes',
    orientation: 'landscape',
    fonts: { googleCss: 'family=Caveat:wght@500;700&family=Cinzel:wght@500;600;700;800&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400', await: ['32px Caveat', '700 32px Cinzel', '32px "EB Garamond"', '600 32px "EB Garamond"'] },
    features: [
      'Early access: chapter 1 complete and free, three campaign maps, no sign-up',
      'Heroes III-style battles on a hex field: retaliation, shooters, flyers, morale, luck, spells and sieges',
      'A rival lord who races you for towns, builds his own and retreats to fight again',
      'Two heroes to lead, with gear sets, bigger bags and a Storehouse in every town',
      'Painted towns that grow one building a day, and a narrator for the story',
      'More chapters with new peoples are on the way',
    ],
    controls: [
      'Map: tap a tile to plan a path, tap it again to go; drag to pan, wheel or pinch to zoom',
      'Space or End day: end the day · T: open the town · H: back to the hero',
      'Tap a hero’s face to pick them; ride into another of yours to trade troops and gear',
      'Battle: tap a lit hex to move, an enemy to attack (the side you tap is where you strike from)',
      'W: wait · D: defend · C: spellbook · A: auto-battle',
      '❚❚: pause · Esc: leave the town',
    ],
  },
  {
    slug: 'inktanks',
    title: 'InkTanks',
    style: 'pixel',
    tagline: 'Command a tank. Steal their tech. Rise from Private to General.',
    kind: 'tank game',
    fansOf: {
      games: ['Battle City', 'Wii Play: Tanks!'],
      how: 'Like Battle City and the Tanks! game in Wii Play, you drive a tank seen from above and shoot it out with enemy tanks. InkTanks turns that into a campaign: every level is a hand-made mission with its own goal, enemies drop guns, hulls and drives you can swap in, and the blueprints they leave let you upgrade your own tank between missions.',
    },
    genre: ['Action', 'Shooter', 'Strategy'],
    short: 'tanks',
    description: [
      'A top-down tank war campaign in pixel art. You command a young badger’s tank in the Scrap Wars, and every level is a hand-made mission with one clear goal: blow up the fuel stacks, get the supply truck to the village, hold the bridge, hunt down an enemy ace.',
      'Your tank is a gun, a hull and a drive, and enemies drop their parts when you knock them out: swap a Machinegun for Rockets mid-fight and you play differently. The blueprints they leave behind are yours to keep. Between missions, spend them in the workshop to unlock new parts and upgrade your tank for good, and earn medals and promotions up the ranks.',
      'Chapter 1, the Meadowlands, is ten free missions. The full game is all 50: four more chapters across the Dust Flats desert, the Mirefen swamp, snowy Frostridge and the Deepwood forest, each with its own rival clan, terrain, new gun and boss, up to the last battle against the Iron Hive.',
    ],
    status: 'playable',
    icon: 'inktanks',
    cover: '/covers/inktanks.png',
    loop: true,
    released: '2026-11-15',
    updated: '2026-11-15',
    size: { chapters: 5, ready: 5, levels: 50 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inktanks_full',
    theme: { paper: '#1b1a16', ink: '#f4ecd8', accent: '#f0c040' },
    orientation: 'landscape',
    features: [
      '50 missions in 5 chapters: chapter 1 free, 10 missions, no sign-up',
      'Every level a different mission: assault, raid, escort, hold, ace hunt, rescue, ambush and more',
      'Swap in the guns, hulls and drives enemies drop, each with a counter',
      'Keep the blueprints you collect, win or lose, and spend them in the workshop',
      'Three medals per mission and military ranks from Private to General',
      'One-time purchase: no subscription, no ads',
    ],
    controls: [
      'WASD / arrows: drive in the direction pressed',
      'Mouse: aim · click or hold: fire',
      'E (hold): swap in the part you’re standing on · Q: repair kit',
      'G: gadget (mines, oil slick or smoke)',
      'R: supply drop · F: artillery strike (once a mission, unlocked by rank)',
      'Phone: left stick drives, right stick aims and fires; buttons for repair, gadget and call-ins',
      'Esc / P / Pause: pause',
    ],
  },
  {
    slug: 'inkbrick',
    title: 'InkBrick',
    tagline: 'Break in. Then watch the ball go wild.',
    kind: 'brick breaker game',
    fansOf: {
      games: ['Arkanoid', 'Breakout'],
      how: 'Like Breakout and Arkanoid, you bounce a ball off a paddle to smash bricks. InkBrick builds every level as a shell of bricks around a hidden middle: the moment the ball breaks in, it ricochets through the inside on its own, and a new level for everyone arrives every day.',
    },
    genre: ['Arcade', 'Casual', 'Puzzle'],
    short: 'brick',
    description: [
      'A brick-breaking adventure on a sunny coast. Skip the sea otter bats the ball with a raft paddle, and Brumm the walrus keeps the harbour. Every level is a shell of bricks around a hidden middle: find the weak spot, break in, and watch the ball run riot inside.',
      'Gather shells along the way and unlock new rafts and stone trails for Skip. Chapter 1 is ten free levels, no sign-up. The full game is all 50 levels across five chapters of coast.',
      'And every day there is a daily level, the same for everyone on the same date, free for all. Break in faster than other players, share a challenge link with your time to beat, and fill in the calendar on the Daily page, which counts the days you have played, never a streak.',
    ],
    status: 'playable',
    cover: '/covers/inkbrick.png',
    loop: true,
    released: '2026-11-22',
    updated: '2026-11-24',
    size: { chapters: 5, ready: 5, levels: 50 },
    demo: '10 levels + daily, free',
    price: '$4.99',
    stripeLookupKey: 'inkbrick_full',
    theme: { paper: '#f4eddc', ink: '#1b1a1f', accent: '#c8644e' },
    orientation: 'portrait',
    fonts: { googleCss: 'family=Caveat:wght@500;700', await: ['32px Caveat', '700 32px Caveat'] },
    features: [
      '50 levels in 5 chapters: chapter 1 free, 10 levels, no sign-up',
      'The break-in moment: crack the shell and the ball goes wild inside',
      'A new daily level every day, the same for everyone, free',
      'Collect shells for new rafts and stone trails; stamps for the days you play',
      'Share a challenge link with your time to beat',
      'One-time purchase: no subscription, no ads',
    ],
    controls: [
      'Touch: the stick under the board moves the raft · tap to launch the ball',
      'Mouse: move to steer the raft · click to launch the ball',
      'Arrow keys / A and D: move the raft · Space: launch',
      'Esc / P / Pause: pause',
    ],
  },
  {
    slug: 'inkcell',
    title: 'InkCell',
    tagline: 'Start as a speck. Eat, grow, divide, and redraw yourself.',
    kind: 'cell evolution game',
    fansOf: {
      games: ['Spore (the cell stage)', 'agar.io'],
      how: 'Like the cell stage of Spore, you grow a microscopic creature by eating and evolve it in an editor. InkCell keeps the whole game at that microscopic size, across five very different waters.',
    },
    genre: ['Casual', 'Arcade', 'Simulation'],
    short: 'cell',
    description: [
      'Under an old microscope, a drop of puddle water is a whole world. Your cell starts as a speck, eats green beads and dodges hunters. Every time it divides you redraw the daughter: a whip tail to go faster, jaws to hunt, spikes to keep hunters off.',
      'As you grow, the view zooms out. What chased you is now a snack, and something enormous rises out of focus from below. Five waters, each with its own twist and boss: a rain puddle, a tide pool, a hot spring, a pond under the ice and an old lake, where your daughters stay and swim with you. All drawn in a pen-and-ink style.',
      'Chapter 1 is ten free levels, no sign-up. The full game is 50 levels across five chapters.',
    ],
    status: 'playable',
    cover: '/covers/inkcell.png',
    loop: false,
    // Caveat letters the splash and every card in the game; without it macOS falls back to Apple Chancery, whose tall strokes ran into the cover.
    fonts: { googleCss: 'family=Caveat:wght@500;600;700', await: ['32px Caveat', '600 32px Caveat', '700 32px Caveat'] },
    // Out Monday 2026-11-30: the home page leads with it, marked New, until Sunday 2026-12-06 (newUntil).
    released: '2026-11-30',
    updated: '2026-11-30',
    size: { chapters: 5, ready: 5, levels: 50 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkcell_full',
    theme: { paper: '#f4eddc', ink: '#1b1a1f', accent: '#3f8f8a' },
    orientation: 'landscape',
    features: [
      '50 levels in 5 chapters: chapter 1 free, 10 levels, no sign-up',
      'Eat, grow and divide: the view zooms out as you get bigger',
      'Redraw your daughter cell with a new part at every division',
      'Twelve kinds of parts: tails, jaws, spikes, toxins and more',
      'Five waters, each with its own twist: rain, tides, hot vents, ice and a colony of your own',
      'A boss at the end of every chapter',
      'One-time purchase: no subscription, no ads',
    ],
    controls: [
      'Touch: stick + buttons for each part and Divide',
      'Mouse: point to swim · click for the part’s power',
      'WASD / arrows: swim · Space and 1-3: parts · E: divide',
      'Esc / P / Pause: pause',
    ],
  },
  {
    slug: 'inkfish2',
    title: 'InkFish 2',
    // Says what is new, and that it stands on its own (owner, 2026-12-24).
    subtitle: 'Glowing Sea',
    tagline: 'A 3D sea full of light. Start small, eat, and grow into the big one.',
    kind: '3D fish-eat-fish game',
    fansOf: {
      games: ['Feeding Frenzy', 'Hungry Shark'],
      how: 'You eat smaller fish, keep away from bigger ones and grow, as in Feeding Frenzy. InkFish 2 has open levels with caves and islands, a new ability to choose each time you grow, and rounds with up to five friends.',
    },
    friends: {
      upTo: 6,
      how: 'Yes, up to six of you in one sea. Open Multiplayer on the map, invite your friends and send them the link: they join from their own browser, on a computer, phone or tablet. In Hunt you bring down predators and fast prey as a team, in Puzzles you help each other through a level, in Hunger Games the bigger fish eats the smaller, and in Feast the most points after four minutes wins.',
      cost: 'No. Three small maps, the first three hunts and the first three puzzle levels are free for everybody. When anyone in the room has the full game, the bigger maps and the rest of the hunts and puzzles open for the whole room.',
    },
    searchDescription:
      'A free 3D fish-eat-fish game in your browser: start small, eat, grow and choose your abilities. Play 10 levels free, or send a link and share one sea with up to 5 friends. No ads.',
    genre: ['Action', 'Arcade', 'Casual'],
    short: 'fish2',
    description: [
      'A sea at night where everything gives off light. You begin as one of its smallest fish. Eat what fits in your mouth, stay clear of what doesn’t, and choose a new ability each time you grow. Doors that were too strong for you break open once you are big enough, and you can leap right out of the water.',
      'Four chapters, each with its own waters, fishes and skills: the Glowing Reef, the Drowned Forest, the Frozen Sea and the Sunken City. Each ends with a giant.',
      'Play with friends: send a link and up to six of you share one sea. In Hunt you work as a team: a predator can only chase one of you, so the others bite its tail. Corner fish that are too fast for anyone alone, lure flying animals down to the water, and beat the Warden in the tenth hunt. Puzzles has 20 levels made for a team. In Hunger Games the bigger fish eats the smaller, and the last one swimming wins. In Feast you have four minutes to eat the most, and a bite only costs you a size. Three small maps, three hunts and three puzzle levels are free, and when anyone in the room has the full game, the rest open for everybody.',
      'The open sea is one huge map with no levels, for one fish that you keep. Swim from the reef to the sunken city and grow through 12 sizes. Wake four ancient giants, meet talking sea creatures, open ancient gates, and find out what makes the deep thump that everybody hears. It is part of the full game.',
      'Chapter 1 is ten free levels, no sign-up. The full game is 40 levels and the open sea, and chapter 5 comes later at no extra cost.',
    ],
    status: 'playable',
    cover: '/covers/inkfish2.png',
    style: 'glow',
    fonts: { googleCss: 'family=Figtree:wght@500;700;800', await: ['500 16px Figtree', '700 16px Figtree', '800 16px Figtree'] },
    released: '2026-12-25',
    updated: '2027-01-01',
    size: { chapters: 5, ready: 4, levels: 40 },
    demo: '10 levels free',
    price: '$4.99',
    stripeLookupKey: 'inkfish2_full',
    theme: { paper: '#0a0d3a', ink: '#ffffff', accent: '#5fe3ff' },
    icon: 'inkfish2',
    orientation: 'landscape',
    features: [
      '40 levels in 4 chapters: chapter 1 free, 10 levels, no sign-up',
      'Hidden rooms behind cracked walls, and stone doors that open when you touch glowing plates',
      'The open sea, in the full game: one huge map, one fish you keep, 12 sizes, four ancient giants and a spoken story',
      'Play with up to 5 friends by sending a link, free, and talk while you play',
      'Hunt: 10 hunts for a team of friends, the first 3 free, and no microphone needed',
      'Puzzles: 20 levels made for friends, the first 3 free',
      'Hunger Games: the bigger fish eats the smaller, the last one swimming wins',
      'Power-ups, a crown for the leader and surprise events in every round with friends',
      '7 maps to play with friends: 3 small ones free, 4 medium and large ones when anyone in the room has the full game',
      'Choose one of three abilities each time you grow',
      'Leap out of the water, break crystal doors, slide over the ice',
      'A giant at the end of every chapter',
      'One-time purchase: no subscription, no ads. Chapter 5 comes at no extra cost',
    ],
    controls: [
      'Touch: a stick where you put your thumb + a dash button',
      'Mouse: point to swim · click to dash',
      'WASD / arrows: swim · Space: dash',
      'Esc / P / Pause: pause',
      'M: mute all · V: microphone, with friends',
    ],
  },
  {
    slug: 'pixel-quill',
    title: 'Untitled #2',
    tagline: 'Still in the sketchbook.',
    description: ['Something with birds. Probably.'],
    status: 'sketching',
  },
  {
    slug: 'blot',
    title: 'Untitled #3',
    tagline: 'A pencil draft.',
    description: ['Ink spills, physics, puzzles.'],
    status: 'sketching',
  },
];

export function findGame(slug: string): CatalogGame | undefined {
  return GAMES.find((g) => g.slug === slug);
}

export function isPurchasable(game: CatalogGame | undefined): game is CatalogGame & { stripeLookupKey: string } {
  return game?.status === 'playable' && typeof game.stripeLookupKey === 'string';
}

/**
 * A new game is marked new, and leads the home page, until the first Sunday (UTC)
 * at least six days after its release day: a Sunday release gets its whole week,
 * and the home page always changes on a Sunday.
 */
const NEW_AT_LEAST_DAYS = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When a game stops being new: a timestamp, NaN when undated or unreadable. */
export function newUntil(game: CatalogGame): number {
  const released = game.released ? Date.parse(`${game.released}T00:00:00Z`) : Number.NaN;
  if (!Number.isFinite(released)) return Number.NaN;
  const earliest = released + NEW_AT_LEAST_DAYS * DAY_MS;
  const toSunday = (7 - new Date(earliest).getUTCDay()) % 7;
  return earliest + toSunday * DAY_MS;
}

/** Out, and not yet past its new days (see newUntil). */
export function isNew(game: CatalogGame, now: Date): boolean {
  const released = game.released ? Date.parse(`${game.released}T00:00:00Z`) : Number.NaN;
  if (!Number.isFinite(released)) return false;
  return now.getTime() >= released && now.getTime() < newUntil(game);
}

/** Out by `now`: its release day has begun (UTC). Undated games are out. */
export function isOut(game: CatalogGame, now: Date): boolean {
  if (!game.released) return true;
  const released = Date.parse(`${game.released}T00:00:00Z`);
  return Number.isFinite(released) && now.getTime() >= released;
}

/**
 * Every playable game, released or not: what the site serves, sells and
 * counts. A game dated ahead can be played and bought by link before its day.
 */
export const playableGames = (): CatalogGame[] => GAMES.filter((g) => g.status === 'playable');

/** What the home page and the sitemap list: playable games whose release day has come. */
export const listedGames = (now: Date): CatalogGame[] => playableGames().filter((g) => isOut(g, now));

/** Listed games that friends can play together. */
export const friendsGames = (now: Date): (CatalogGame & { friends: NonNullable<CatalogGame['friends']> })[] =>
  listedGames(now).filter((g): g is CatalogGame & { friends: NonNullable<CatalogGame['friends']> } => Boolean(g.friends));

/** A release day as a timestamp; NaN when undated or unreadable. */
const releasedAt = (game: CatalogGame): number => (game.released ? Date.parse(`${game.released}T00:00:00Z`) : Number.NaN);

/** Newest release first; games out the same day keep their catalog order, and undated ones go last. */
export function newestFirst(games: readonly CatalogGame[]): CatalogGame[] {
  const key = (g: CatalogGame): number => {
    const at = releasedAt(g);
    return Number.isFinite(at) ? at : Number.NEGATIVE_INFINITY;
  };
  // Array.prototype.sort is stable, so ties stay in catalog order.
  return [...games].sort((a, b) => key(b) - key(a) || 0);
}

/** Every listed game, newest first: the "More games" lists and the order the home page starts from. */
export const homeGames = (now: Date): CatalogGame[] => newestFirst(listedGames(now));

/**
 * The games most people play, most first, set by hand from `traffic`. Over the 28 days
 * to 2026-12-03, InkFish had 110 players and InkSnake 53; the next, InkCrab, had 20.
 * They hold the top of the home page (owner, 2026-12-03).
 */
export const MOST_PLAYED: readonly string[] = ['inkfish', 'inksnake'];

/** What a top card on the home page says about its game. */
export type HomeLabel = 'new' | 'popular';

export interface HomeCard {
  readonly game: CatalogGame;
  readonly label: HomeLabel;
}

export interface HomeListings {
  /** A game still new (see newUntil), then the most played: two cards at most. */
  readonly top: readonly HomeCard[];
  /** Any most played game that didn't fit on top, then every other listed game, newest first. */
  readonly rest: readonly CatalogGame[];
}

const TOP_CARDS = 2;

/** The home page: two labelled games at the top, then the rest. */
export function homeListings(now: Date): HomeListings {
  const games = homeGames(now);
  const newest = games[0];
  const fresh = newest && isNew(newest, now) ? [newest] : [];
  const popular = MOST_PLAYED.flatMap((slug) => games.filter((g) => g.slug === slug && !fresh.includes(g)));
  const top: HomeCard[] = [
    ...fresh.map((game) => ({ game, label: 'new' as const })),
    ...popular.map((game) => ({ game, label: 'popular' as const })),
  ].slice(0, TOP_CARDS);
  const onTop = new Set(top.map((c) => c.game));
  const waiting = popular.filter((g) => !onTop.has(g));
  return { top, rest: [...waiting, ...games.filter((g) => !onTop.has(g) && !waiting.includes(g))] };
}
