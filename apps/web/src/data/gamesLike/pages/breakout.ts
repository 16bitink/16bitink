import type { GamesLikePage } from '../types';

export const breakout: GamesLikePage = {
  slug: 'breakout',
  classic: 'Breakout',
  game: 'inkbrick',
  heading: 'Block breaker games like Breakout you can play today',
  description:
    'Looking for a block breaker or brick breaker game? Play InkBrick free in your browser with no ads, or Breakout and Arkanoid on today’s consoles, plus DX-Ball 2, Wizorb and more.',
  answer:
    'If you want a block breaker like Breakout, Atari’s 1976 arcade game, try InkBrick: bounce a ball off a raft to smash bricks, and when you crack a level’s shell the ball runs wild inside. It plays free in any browser, phone included, with no ads. Breakout and Arkanoid themselves are still sold for today’s consoles.',
  oursWhy: [
    'InkBrick keeps Breakout’s rule: move the paddle, keep the ball in play, break every brick. Here the paddle is a raft, steered by Skip the sea otter on a sunny coast, and every level is a shell of bricks around a hidden middle. Find the weak spot and break in, and the ball ricochets through the inside on its own while you watch the bricks go.',
    'There are 50 levels across five chapters of coast, and a new daily level every day, the same for everyone on the same date and free for all, with a challenge link to share your time. Shells you gather unlock new rafts and stone trails. Chapter 1 is ten free levels with no sign-up; the full game is a one-time $4.99. No ads, no subscription. InkBrick is not connected to Atari or Taito, the makers of Breakout and Arkanoid.',
  ],
  alternatives: [
    {
      name: 'Arkanoid - Eternal Battle',
      madeBy: 'Pastagames, published by Microids, 2022',
      platforms: 'PC (Steam), PlayStation 4 and 5, Nintendo Switch, Xbox',
      price: 'Paid',
      why: 'Comes with the 1986 Arkanoid arcade game as its Retro mode, plus Neo mode with new levels and power-ups, local versus for up to four, and an online battle royale for up to 25 players.',
      url: 'https://store.steampowered.com/app/1717270/',
    },
    {
      name: 'Breakout: Recharged',
      madeBy: 'Atari, with Adamvision Studios and SneakyBox, 2022',
      platforms: 'PC (Steam), PlayStation, Xbox, Nintendo Switch',
      price: 'Paid',
      why: 'Atari’s own modern Breakout: an endless arcade mode, 50 challenge levels, power-ups and local co-op.',
      url: 'https://store.steampowered.com/app/1714190/Breakout_Recharged/',
    },
    {
      name: 'Breakout Beyond',
      madeBy: 'Choice Provisions, published by Atari, 2025',
      platforms: 'PC (Steam), PlayStation, Xbox, Nintendo Switch',
      price: 'Paid',
      why: 'Breakout turned on its side: you play left to right, with combos, power-ups such as a laser cannon, a ball-saving barrier and brick-clearing blasts, 72 levels and two-player co-op.',
      url: 'https://store.steampowered.com/app/3041770/Breakout_Beyond',
    },
    {
      name: 'DX-Ball 2: 20th Anniversary Edition',
      madeBy: 'Longbow Games, 2018',
      platforms: 'PC (Steam)',
      price: 'Paid',
      why: 'The PC favourite from the late 1990s, remade: 150 boards, a board editor with Steam Workshop, and a Classic Pack add-on of boards from the original DX-Ball.',
      url: 'https://store.steampowered.com/app/922400/',
    },
    {
      name: 'Wizorb',
      madeBy: 'Tribute Games, 2011',
      platforms: 'PC (Steam), Mac, Linux and Nintendo Switch',
      price: 'Paid',
      why: 'A block breaker that is also a fantasy adventure: you play Cyrus the wizard across five worlds and more than 60 levels, with bosses to beat.',
      url: 'https://store.steampowered.com/app/207420/',
    },
    {
      name: 'Ball x Pit',
      madeBy: 'Kenny Sun and Friends, published by Devolver Digital, 2025',
      platforms: 'PC (Steam), Mac, PlayStation 5, Xbox Series X|S, Nintendo Switch, iPhone and Android',
      price: 'Paid (a free trial on phones)',
      why: 'Brick breaking turned into a survival roguelite: bounce balls into waves of enemies, fuse more than 60 kinds of ball, and build a base between runs.',
      url: 'https://store.steampowered.com/app/2062430/',
    },
    {
      name: 'Holedown',
      madeBy: 'grapefrukt games',
      platforms: 'iPhone, iPad and Android, Nintendo Switch, PC (Steam)',
      price: 'Paid',
      why: 'A cousin rather than a copy: shoot balls down a shaft to break numbered blocks and dig to a planet’s core, with a limited number of shots and upgrades between runs.',
      url: 'https://store.steampowered.com/app/1268370/holedown/',
    },
    {
      name: 'Brick Breaker',
      madeBy: 'Playtouch, on Poki',
      platforms: 'Browser: computer, phone and tablet',
      price: 'Free; Poki shows ads around the game',
      why: 'The plain free version in a browser: a paddle, a ball and rows of bricks, rated 4.1 by more than 5,000 Poki players.',
      url: 'https://poki.com/en/g/brick-breaker',
    },
  ],
  compare: [
    { label: 'Made by', classic: 'Atari, 1976; designed by Nolan Bushnell and Steve Bristow', ours: '16bit.ink, 2026' },
    {
      label: 'The bricks',
      classic: 'Eight rows in four colours, made by strips of tinted cellophane over a black-and-white screen',
      ours: 'A shell of bricks around a hidden middle; break in and the ball runs wild inside',
    },
    { label: 'Levels', classic: 'Two screens of bricks, cleared in three turns', ours: '50 levels in five chapters, plus a new daily level every day' },
    { label: 'Plays on', classic: 'Arcade cabinets, then the Atari 2600 (1978); today in Atari 50 for consoles and PC', ours: 'Any browser: computer, phone or tablet' },
    { label: 'Ads', classic: 'An arcade game you paid for per play; today it comes in paid collections', ours: 'None' },
    { label: 'Price', classic: 'Paid: in Atari 50 (2022), or the remakes Breakout: Recharged and Breakout Beyond', ours: 'First 10 levels free; full game $4.99 one-time' },
  ],
  sections: [
    {
      heading: 'What was Breakout?',
      paragraphs: [
        'Breakout is Atari’s arcade game from 1976, designed by Nolan Bushnell and Steve Bristow and released in North America on May 13, 1976. You turn a paddle to bounce a ball into a wall of bricks, and every brick it hits disappears. The screen was black and white: the colours came from strips of tinted cellophane over it, two rows each of yellow, green, orange and red.',
        'Steve Wozniak built the first prototype with Steve Jobs, using as few chips as he could. By Wozniak’s own account, the fee was to be $700 and Jobs paid him half, $350; other accounts give Atari’s offer to Jobs as $750 plus a bonus for every chip saved, so how much Atari actually paid is still argued over. A home version came to the Atari 2600 in November 1978, and the arcade sequel, Super Breakout, added several balls at once.',
      ],
    },
    {
      heading: 'Is Arkanoid the same game as Breakout?',
      paragraphs: [
        'No. Arkanoid is Taito’s arcade game from 1986, made ten years after Breakout and inspired by it. The paddle became the Vaus, a craft ejected from the starship Arkanoid, and broken bricks drop capsules: a longer Vaus, a slower ball, an extra life. The last round is a fight with a boss called DOH.',
        'You can still buy it. Hamster added Arkanoid to its Arcade Archives line for Switch and PlayStation 4 in May 2026, and Arkanoid - Eternal Battle (2022) includes the original arcade game as its Retro mode.',
      ],
    },
    {
      heading: 'What were DX-Ball and BlackBerry’s BrickBreaker?',
      paragraphs: [
        'They are the block breakers many people grew up with on Windows PCs and on BlackBerry phones. DX-Ball, by Michael P. Welch, came out for Windows in 1996. DX-Ball 2 followed in 1998 from Longbow Digital Arts, Seumas McNally’s family studio, as a free demo with board packs to buy. The 1996 original isn’t sold today, but DX-Ball 2: 20th Anniversary Edition (2018) on Steam has a Classic Pack add-on with boards from the original DX-Ball.',
        'BrickBreaker came preloaded on BlackBerry phones and was written by Ali Asaria at Research In Motion. It came back on the BlackBerry Classic in 2014, but we couldn’t find an official version for today’s phones.',
      ],
    },
    {
      heading: 'Is there a Google block breaker game?',
      paragraphs: [
        'There have been two. In May 2013, for Breakout’s 37th anniversary, searching Google Images for “atari breakout” turned the results into a wall of bricks; that easter egg has since been removed. elgooG, a fan site that says it is not affiliated with Google, keeps a copy of it.',
        'In January 2025 Google added Block Breaker to Search: search for “block breaker” and press Play for a game with coloured blocks and power-ups such as extra balls and a longer paddle. It launched on computers, phones and the Google app. Google hasn’t said how long it stays, so check whether it still appears for you.',
      ],
    },
    {
      heading: 'Is Idle Breakout like Breakout?',
      paragraphs: [
        'Only in how it looks. Idle Breakout, by Kodiqi (2019), is an idle game: you click bricks for money and spend it on balls that break bricks on their own, then on upgrades, so it keeps playing while you are away. It is free on Kodiqi’s itch.io page and on Poki, where ads show around it. InkBrick isn’t an idle game: you steer every bounce yourself.',
      ],
    },
  ],
  faq: [
    {
      q: 'What was the first brick breaker game?',
      a: 'The one that started the genre was Breakout, Atari’s arcade game, released in North America in May 1976, though Ramtek’s Clean Sweep (1974) had a similar paddle-and-ball idea. Almost every brick breaker since, from Arkanoid to the BlackBerry one, follows Breakout’s paddle, ball and wall of bricks.',
    },
    {
      q: 'Why is it called a block breaker?',
      a: 'In Japan the whole genre is called “block kuzushi”, block breaking. In English it often goes by the names of the games people knew: BlackBerry’s BrickBreaker, and since 2025 Google’s Block Breaker.',
    },
    {
      q: 'Can I play Breakout online for free?',
      a: 'We found no free official version of Breakout in a browser. Google’s Block Breaker is free in Search where it appears, the first chapter of InkBrick is free with no ads, and Brick Breaker on Poki is free with ads.',
    },
    {
      q: 'Is there a brick breaker game with no ads?',
      a: 'InkBrick has none: it plays in any browser, ten levels and the daily level are free, and the rest is a one-time $4.99. The other games on this page are bought once, except Brick Breaker on Poki, which shows ads.',
    },
    {
      q: 'Is there a brick breaker game with bosses?',
      a: 'Yes. Arkanoid ends with a fight against DOH, and Wizorb has bosses across its five worlds.',
    },
    {
      q: 'What was the brick breaker game on BlackBerry?',
      a: 'BrickBreaker, written by Ali Asaria at Research In Motion and preloaded on BlackBerry phones.',
    },
  ],
  sources: [
    { label: 'Wikipedia: Breakout (video game)', url: 'https://en.wikipedia.org/wiki/Breakout_(video_game)' },
    { label: 'Game Informer: How Steve Wozniak’s Breakout defined Apple’s future (2015)', url: 'https://gameinformer.com/b/features/archive/2015/10/09/how-steve-wozniak-s-breakout-defined-apple-s-future.aspx' },
    { label: 'Wikipedia: Breakout clone', url: 'https://en.wikipedia.org/wiki/Breakout_clone' },
    { label: 'Wikipedia: Arkanoid', url: 'https://en.wikipedia.org/wiki/Arkanoid' },
    { label: 'VGChartz: Arcade Archives Arkanoid launches May 7, 2026', url: 'https://www.vgchartz.com/article/467740/arcade-archives-arkanoid-launches-tomorrow-may-7/' },
    { label: 'Microids: Arkanoid - Eternal Battle is available', url: 'https://microids.com/get-ready-for-the-comeback-of-taitos-iconic-block-breaker-as-arkanoid-eternal-battle-is-now-available-on-pc-and-consoles' },
    { label: 'Wikipedia: DX-Ball', url: 'https://en.wikipedia.org/wiki/DX-Ball' },
    { label: 'Wikipedia: Seumas McNally', url: 'https://en.wikipedia.org/wiki/Seumas_McNally' },
    { label: 'Wikipedia: DX-Ball 2', url: 'https://en.wikipedia.org/wiki/DX-Ball_2' },
    { label: 'Steam: DX-Ball 2: 20th Anniversary Edition', url: 'https://store.steampowered.com/app/922400/' },
    { label: 'Wikipedia: BrickBreaker', url: 'https://en.wikipedia.org/wiki/BrickBreaker' },
    { label: 'TechCrunch: Google Image Search Breakout easter egg (May 13, 2013)', url: 'https://techcrunch.com/2013/05/13/google-commemorates-the-37th-anniversary-of-ataris-breakout-with-image-search-easter-egg' },
    { label: 'SlashGear: the Atari Breakout easter egg has been removed (2023)', url: 'https://www.slashgear.com/1462499/hidden-google-game-atari-easter-egg-breakout' },
    { label: '9to5Google: Google Search Block Breaker (Jan 29, 2025)', url: 'https://9to5google.com/2025/01/29/google-search-block-breaker' },
    { label: 'Android Central: Google’s Block Breaker easter egg', url: 'https://www.androidcentral.com/apps-software/google-search-retro-block-breaker-easter-egg' },
    { label: 'elgooG: Breakout', url: 'https://elgoog.im/breakout' },
    { label: 'itch.io: Idle Breakout by Kodiqi', url: 'https://kodiqi.itch.io/idle-breakout' },
    { label: 'Poki: Idle Breakout', url: 'https://poki.com/en/g/idle-breakout' },
    { label: 'Wikipedia: Atari 50: The Anniversary Celebration', url: 'https://en.wikipedia.org/wiki/Atari_50:_The_Anniversary_Celebration' },
    { label: 'Steam: Breakout Beyond', url: 'https://store.steampowered.com/app/3041770/Breakout_Beyond' },
    { label: 'Engadget: Breakout Beyond', url: 'https://www.engadget.com/gaming/ataris-breakout-is-getting-a-side-scrolling-reboot-175410378.html' },
  ],
  author: 'Hayk',
  published: '2026-11-29',
  updated: '2026-11-29',
};
