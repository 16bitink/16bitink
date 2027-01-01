import type { ChangelogEntry } from './changelog';

/** The changelog's words (see changelog.ts). Newest first; each game's last entry is its release day. */

export const SITE_ENTRIES: readonly ChangelogEntry[] = [
  {
    date: "2026-11-17",
    title: "Daily levels and the calendar",
    changes: [
      "A new daily level, the same for everyone: today's is on the home page.",
      "The Daily page keeps a calendar of every day you played, with stamps for 3, 7, 14, 30, 50 and 100 days. It counts days played, never a streak, and works without an account.",
    ],
  },
  {
    date: "2026-11-12",
    title: "Reload when graphics fail to start",
    changes: [
      "When a game can't start its graphics but your browser supports them, the button now offers to reload the page, which fixes it, instead of a Try again that kept failing.",
    ],
  },
  {
    date: "2026-10-24",
    title: "Sign in by email link",
    changes: [
      "Added sign in with a magic link sent to your email, so you no longer need a Google account to save your progress.",
    ],
  },
  {
    date: "2026-10-20",
    title: "Ad-free for owners",
    changes: [
      "Players who own a game no longer see ads.",
    ],
  },
  {
    date: "2026-10-19",
    title: "Fix for stale game pages",
    changes: [
      "Fixed games failing to load when a page had been left open or reopened after an update; the page now reloads itself to fetch the new version.",
    ],
  },
  {
    date: "2026-10-15",
    title: "Sign in to save progress",
    changes: [
      "Added a Sign in to save your progress button on the result screen for players who are not signed in.",
    ],
  },
  {
    date: "2026-10-14",
    title: "Proper loading screen",
    changes: [
      "Added a loading bar that shows the game downloading and then drawing its art.",
    ],
  },
  {
    date: "2026-10-11",
    title: "Sign in before buying",
    changes: [
      "Buying a game now requires signing in first, so your purchase is tied to your account.",
    ],
  },
  {
    date: "2026-10-10",
    title: "Save mixing fix",
    changes: [
      "Fixed a save made while signed out being merged into every account that signed in on the same device.",
    ],
  },
  {
    date: "2026-10-04",
    title: "Progress saved to your account",
    changes: [
      "Your progress is now saved to your account, so you can pick up on another device.",
    ],
  },
  {
    date: "2026-10-03",
    title: "Sign in and buy the full game",
    changes: [
      "Added sign in with Google.",
      "Added buying the full version of a game with a card.",
    ],
  },
];

export const GAME_ENTRIES: Readonly<Record<string, readonly ChangelogEntry[]>> = {
  inkfish: [
    {
      date: "2026-12-14",
      title: "Shorter first level",
      changes: [
        "The first level, First Doodle, is about a third shorter, so you grow into a bigger fish sooner.",
      ],
    },
    {
      date: "2026-11-12",
      title: "Faster start",
      changes: [
        "The game starts faster, most of all on Android phones.",
      ],
    },
    {
      date: "2026-10-14",
      title: "Food falls replace ink levels",
      changes: [
        "Replaced the ink-collecting levels with food-fall levels: treats sink through the water, such as bread, sea grapes, kelp and marine snow, and you catch them before the seabed scavengers do.",
      ],
    },
    {
      date: "2026-10-12",
      title: "Faceless cusk",
      changes: [
        "Replaced the blobfish in the deep zone with the faceless cusk.",
      ],
    },
    {
      date: "2026-10-08",
      title: "Special skills",
      changes: [
        "Gave each chapter's fish an ability of its own, loosely true to life. The active ones, ink and flash, have their own button next to dash, or the E key, and a cooldown ring.",
        "Added arrows at the screen edge that point to sea events happening off screen.",
      ],
    },
    {
      date: "2026-10-07",
      title: "Random sea events",
      changes: [
        "Added random sea events that start with a banner telling you what to do, such as a dragonfly hatch, a bait ball, seabirds feeding, a riptide and jellyfish drifting in. Each zone has its own, so no two minutes play the same.",
        "Fixed fish tails and added more fish to the water.",
        "After finishing level 10, the game now offers the full version.",
      ],
    },
    {
      date: "2026-10-06",
      title: "Unique bosses",
      changes: [
        "Gave every chapter's boss its own look and its own way of attacking.",
        "Replaced the goblin shark boss with a black seadevil.",
        "Fixed the giant squid's swimming animation.",
      ],
    },
    {
      date: "2026-10-05",
      title: "Bigger seas",
      changes: [
        "Made every sea larger, and made the sea wrap around: swim off one side and you come in on the other.",
        "Fixed the rubber duck decoy: it now pops up where you ate it, and hunters chase it instead of you.",
        "Optimized the game so it loads and runs faster.",
      ],
    },
    {
      date: "2026-10-04",
      title: "Touch controls",
      changes: [
        "Added an on-screen joystick for phones.",
        "Improved the phone layout and menu.",
        "Later levels now have 4 or 5 stages instead of 3.",
        "Replaced the herring with the glassy sweeper on the reef.",
      ],
    },
    {
      date: "2026-10-03",
      title: "InkFish launches",
      changes: [
        "Launched InkFish: start as a doodle-sized fry and eat your way up the food chain through 10 chapters and 100 levels. Chapter 1 is free.",
        "Chain meals into an Ink Frenzy, dodge hooks and jellyfish, and grab what sinks from above, such as a battery that shocks predators.",
        "Added a level map, a glossary of every fish you meet, missions and sound effects.",
        "The last chapters go dark and deep and end with a giant squid.",
      ],
    },
  ],
  inkcrab: [
    {
      date: "2026-11-12",
      title: "Faster start and easier first levels",
      changes: [
        "Pen Test now has a first meal just past the start, and the walking hint points at the nearest food.",
        "Margin Wall's cowries now lie on the way to the shelf, the first one just under the sand past the start, so you learn to dig for a prize and reach the wall carrying sand to build with.",
        "The hint for something buried just under the sand now says to stand over it and dig down, and it keeps pointing at a cowry until you have dug one up.",
        "Fixed the note on marked sea slaters: they don't hunt you, you only need to grow past them to eat them.",
        "The game starts several times faster: it now draws only the beach you are about to play, and draws the next one while you look at the map or your results.",
      ],
    },
    {
      date: "2026-10-20",
      title: "Better digging lessons",
      changes: [
        "The tutorial now teaches building a step to reach a shell that is too high to jump to.",
        "Hints now point at the buried find you should dig for.",
      ],
    },
    {
      date: "2026-10-15",
      title: "Walk and jump lessons",
      changes: [
        "Added walking and jumping lessons to beach 1, showing the keys or touch controls and pointing at ledges you can hop onto.",
      ],
    },
    {
      date: "2026-10-14",
      title: "Clearer tutorial",
      changes: [
        "The tutorial now highlights the button or key to press at the moment you need it.",
        "Added a warning that out of your shell anything can catch you, so move when no one is about.",
      ],
    },
    {
      date: "2026-10-13",
      title: "Touch buttons",
      changes: [
        "Added on-screen Jump, Dig and Grab buttons for phones, and rewrote the hints to match.",
      ],
    },
    {
      date: "2026-10-11",
      title: "InkCrab launches",
      changes: [
        "Launched InkCrab: a hermit crab game across ten beaches, from coral atolls to frozen shingle. Beach 1 is free.",
        "Dig through sand cut open like an ant farm, eat to grow, and trade up into bigger shells.",
        "Race rival crabs to empty shells, lead a vacancy chain of little crabs, and hide from gulls, foxes and the rising tide.",
      ],
    },
  ],
  inkmine: [
    {
      date: "2026-11-12",
      title: "Faster start",
      changes: [
        "The game starts faster on Chrome, and the loading bar now moves while the planet is drawn instead of the page freezing.",
      ],
    },
    {
      date: "2026-10-19",
      title: "A narrator for the story",
      changes: [
        "Added an opening that tells who you are and what you were doing when the wormhole took your ship.",
        "Story moments are now told by a narrator while you keep playing, instead of cards that stop the game.",
      ],
    },
    {
      date: "2026-10-18",
      title: "Chapter 4: Talus",
      changes: [
        "Added Talus, a red desert world twice as wide as the moons, with salt flats, mesas and barrel plants.",
        "Added loose rock: dig out what holds a boulder up and it falls, hurting you or crushing creatures below.",
        "Added dust storms that warn you, shove you downwind and hit you in the open, so you must find cover.",
        "Added the boulder crab, sand skate and dew beetle, and the sleeping Rockslide.",
        "Added the long tank for the trip to Talus, and the wreck of the search party's ship.",
        "Rearranged the touch buttons: Jump in the corner, Bag beside it, Pulse above.",
      ],
    },
    {
      date: "2026-10-18",
      title: "Chapter 3: Brine",
      changes: [
        "Added Brine, a purple sea world where you swim, flood tunnels and dive below the reef.",
        "Met the Tidesingers, an ocean people who trade knowledge for metal.",
        "Added bubble jellies, rasp eels and the sleeping Leviathan, which noise wakes.",
        "Fetch the drive crystal beside the Leviathan, fly the Aster crew home to Mycel, and follow their star chart to Talus.",
      ],
    },
    {
      date: "2026-10-17",
      title: "Chapter 2: Mycel",
      changes: [
        "Added Mycel, a fungal moon with a forest of giant caps and the wreck of the Aster, an alien species.",
        "Follow a distress call to the Aster's wreck, study their broken gear and print your own, including the pulse, a ring of force that is your first weapon.",
        "Added puffballs, snap tendrils and grazers, and the Mother Mycel guarding her chamber.",
        "Wake the sleeping Aster at their camp to learn where the crew went next.",
      ],
    },
    {
      date: "2026-10-17",
      title: "InkMine launches",
      changes: [
        "Launched InkMine: a wormhole throws you onto Graphite, a small grey moon. Chapter 1 is free.",
        "Dig for copper, graphite, silver and ice, print the parts your wrecked lander needs, and mind your drill energy and air.",
        "Meet the Lamplighters, who speak no language you know, trade them silver for a drive core, and fly up to your starship.",
        "Redrew your starship to show what the wormhole broke.",
      ],
    },
  ],
  inkgecko: [
    {
      date: "2026-11-11",
      title: "Phone controls and a bigger board",
      changes: [
        "Added an on-screen joystick for phones that stays put: pull it to aim, or to run along the branch, and it keeps going even if your thumb slips off the glass for a moment.",
        "Added a Spit button holding the marble in the gecko's mouth and a Swap button holding the one on its tail, so letting go of the joystick no longer spits. Tapping the board still aims and spits.",
        "On phones the board draws bigger, with the bare ground round each level trimmed, and the score, clock and buttons sit beside it instead of over the lines.",
        "The garden now carries on past the edges of the board instead of showing a mirrored copy of it.",
        "On phones, level cards skip the picture of the board and show the rest bigger, and long hints wrap to fit the screen.",
        "The game starts faster: art used only by later levels is drawn after the first screen shows.",
      ],
    },
    {
      date: "2026-10-24",
      title: "A twist on every level",
      changes: [
        "Gave levels their own twists, such as gusts of wind that bend shots, lines that lurch forward or draw back, lines at different speeds, drifting leaves, a gecko that paces, and one-life levels.",
        "Added new goals: hold out for a time, fill the bar before the clock runs out, or pop only golden marbles.",
        "Added a boss on level 10 of every garden, from the Mole and the Bullfrog to the Barn Cat, the Stone Lion and the Owl, each testing that garden's new trick.",
      ],
    },
    {
      date: "2026-10-22",
      title: "InkGecko launches",
      changes: [
        "Launched InkGecko: a marble shooter in ten gardens, from a lily pond and a greenhouse to an old barn and a garden at night. Garden 1 is free.",
        "Spit marbles into a line rolling toward the well; three of a colour pop, and a matching gap rolls the line back for a combo.",
        "Each garden adds a trick: tunnels, windfalls, twined pairs, chameleon marbles and bank shots off barn walls.",
      ],
    },
  ],
  inksnake: [
    {
      date: "2026-11-12",
      title: "One Bite made fairer",
      changes: [
        "Level 7, One Bite, now asks you to grow to 400 instead of 540, so a single life feels tense rather than unfair.",
      ],
    },
    {
      date: "2026-10-25",
      title: "Touch joystick",
      changes: [
        "Added an on-screen joystick for steering on phones.",
      ],
    },
    {
      date: "2026-10-25",
      title: "InkSnake launches",
      changes: [
        "Launched InkSnake: Snake with real snakes, across ten chapters and 100 levels. The farm is free.",
        "Steer a corn snake round a farm, swallowing mice and frogs whole, and coil round prey too big to swallow.",
        "Crows peck your tail, a hawk circles and dives, and the Old Tomcat waits at the end of the farm.",
        "Nine more snakes, each in its own place with its own trick, from a hognose that plays dead to a king cobra and an anaconda.",
      ],
    },
  ],
  inkpin: [
    {
      date: "2026-11-12",
      title: "Straight into the first level",
      changes: [
        "On your first visit the game opens right in level 1 instead of on the map. After that it opens on the map as before.",
      ],
    },
    {
      date: "2026-11-11",
      title: "Thumbstick, zoom and a new look",
      changes: [
        "A new look for the whole interface: the level's name and goal on a page of Nib's journal, painted buttons with drawn icons, the tips on taped notes, and a new results page and map cards.",
        "Added a thumbstick for phones in the lower-left corner: push it to walk Nib, or up and down to climb a vine. It keeps walking even if your thumb slips off the glass for a moment, and the round button still jumps.",
        "You can zoom now: pinch, or use the + and − buttons (ctrl + wheel or the + − keys on a computer). Zoom out to see a whole level, or in to see the details.",
        "On phones, levels open zoomed in, and the stick, buttons, hearts and coins sit round the level instead of over it, so they never cover Nib or a pin.",
        "On phones, each tip fades once there's been time to read it, a tap closes it, and the new ? button brings it back. Level cards skip the picture, and the map opens closer, with bigger level circles.",
        "Removed tap-to-go: tapping the floor no longer sends Nib walking, so a missed pin tap can't move him by mistake.",
      ],
    },
    {
      date: "2026-11-01",
      title: "InkPin launches",
      changes: [
        "Launched InkPin: pull the golden pins in the right order so the gold reaches Nib, a raccoon ruin explorer, and the lava, bad air and guards miss them. Chapter 1, the Jungle Temple, is free.",
        "Added the Volcano Shrine and the Desert Tomb: 30 levels in all.",
        "Water cools lava into stone, gas blasts cracked walls, and coins pour like sand.",
        "Each ruin has its own guards: boars, porcupines, salamanders, armadillos and frogs.",
      ],
    },
  ],
  inkheroes: [
    {
      date: "2026-11-09",
      title: "Portals and portal hunts",
      changes: [
        "Added the Portal, a town building with three levels.",
        "Portal: every town with one shares a single store, as big as their stores together, so gear left in one town can be picked up in another.",
        "Summoning Portal: each week it calls a band of monsters you can see in advance (how many, how tough against your army, the experience, and the gear it may carry). The hero guarding the town can fight it, and that ends their day. Lose, and the army is lost but the hero comes home.",
        "Great Portal: a hero can step through to any other town of yours that has one, which uses up the rest of their day.",
        "Rival lords build Portals too, use them to bring a hero home to defend, and send their guards against the weekly band.",
        "Egypt's Portals are the Shrine of Wepwawet, the Gate of the Duat and the Great Gate of Wepwawet.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Epic and Legendary units",
      changes: [
        "Units now come in five ranks, each with its own colour: Common, Uncommon and Rare from towns, and two higher ranks earned at special places.",
        "An Arena of Heroes trains one company a week from Rare to Epic, and each chapter has one guarded legendary site, the Forge of Hephaestus and the Temple of Ra, that trains an Epic company to Legendary.",
        "Every unit has new art for both new ranks: purple trim at Epic, orange at Legendary.",
        "Unit cards, the turn order and army slots show each unit's rank in its colour; gear's top grade is orange too.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Gear cards, towns and smoother loading",
      changes: [
        "Tap any piece of gear for its card: what it gives, its set and which set bonuses are on, and for a piece in the bag, how it compares with what you wear now. Loot and shop cards list set bonuses too.",
        "Click the gate half of your town to ride your hero in, or the top half to open it without entering; the cursor shows which.",
        "Tap a company twice on the hero's sheet to see its card and compare it with its earlier levels.",
        "Fixed the game freezing at the end of loading a map, and the loading screen's clouds now drift.",
        "Smoother sky gradients, and the title now reads InkHeroes.",
        "Gear dropped by a beaten hero when your bag is full now shows on the map right away.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Upgrades that look the part",
      changes: [
        "Redrew the upgraded units so each level looks clearly better armed than the one before, keeping the same weapon all the way up.",
        "Hoplites: the Hoplite now wears a linen tunic and carries a wooden shield, the Phalangite a linen corselet and a long spear, the Spartan full bronze and a crimson cloak.",
        "The Slinger’s upgrades now keep the sling and throw stones: the Peltast is now the Achaean Slinger and the Cretan Archer the Rhodian Slinger, hired at the Achaean Camp and the Rhodian Range.",
        "New art for the Golden Griffin, Minotaur Guard and Lord, Centaur Marksman and Sage, Royal Companion, Elder Titan, Titan Lord, and the Bronze and Syracusan Catapults.",
        "Egypt: new art for the Levy’s upgrades (the Khopesh Warrior keeps the spear and is now the Spearman of Amun), the Medjay Archer, Bowman of Ta-Seti, Hand of Anubis, Royal Mummy and Great Sphinx.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Loot, lairs and spoils",
      changes: [
        "Added random gear drops from beaten monster groups, and some chests now hold a piece of gear. Armor belongs to sets in four grades with set bonuses.",
        "Added lairs, dens and tombs that send out one new group each week.",
        "Added selling spare gear at the Marketplace.",
        "Beating a rival hero in battle now takes the gear they wore. Rival lords wear gear too.",
        "Fighters and mystics now have their own armor sets, and the Gear tab shows your set progress.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Chapter 2, part 4: the Delta",
      changes: [
        "Added the Delta, the last part of chapter 2: marshes, fields, Iunu and the desert edge, with the Hyksos king Apepi at Avaris.",
        "Added Ammit, a three-hex monster whose strikes cannot be answered, guarding the House of the Benben. It drops the Crook and Flail.",
        "Added crocodile marshes and lion rocks to hire from, and mastaba banks.",
        "Added Egypt's third upgrades: Chariot of Horus, Great Sphinx and Pharaoh's Mummy.",
        "Added ten Egyptian heroes, and narration for the Delta and the end of the chapter.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Chapter 1, part 4: Othrys",
      changes: [
        "Added Othrys, a fourth map that finishes the Greek city. Explore the coast, Mount Othrys and the Arcadian highlands freely.",
        "Added Lykaon, the wolf-king of Arcadia, a rival lord who plays smarter than Kassander.",
        "Added Gigantes guarding the Helm of Kronos on the mountain's forge, and Titan Lords and Centaur Sages to hire.",
        "Added learning stones, dwellings to hire troops from, and banks to raid.",
        "The rival's other heroes now ride on the map too.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Greek heroes and Marketplace",
      changes: [
        "Added ten Greek heroes, each with their own face, army and specialty, including Atalanta, Peleus, Auge, Kallisto and Melampus. Taverns now offer a choice of two.",
        "Added the Marketplace: trade one resource for another, with better rates for each Marketplace you own.",
      ],
    },
    {
      date: "2026-11-09",
      title: "Chapter 2: The Two Lands",
      changes: [
        "Added chapter 2, set in Egypt, with a new people, new heroes Neferet and Paser, and the Sacred Rites: Curse of Set, Ward of Isis and Rite of Osiris.",
        "Added three maps: Nekhen, where the Petsuchos holds the sluice; Abu, the fort at the cataract; and the Red Land, where the rival lord Sethi races you.",
        "Added Egypt's siege ramp: choose which stretch of wall your army climbs over.",
        "Added Egyptian spell art.",
      ],
    },
    {
      date: "2026-11-08",
      title: "Phone fixes",
      changes: [
        "Fixed battle, town and spellbook screens and their taps so InkHeroes plays on phones.",
      ],
    },
    {
      date: "2026-11-08",
      title: "InkHeroes launches in early access",
      changes: [
        "Launched InkHeroes: a turn-based strategy game in pixel art, set among the myths of ancient Greece. Chapter 1, The Border March, is free.",
        "Lead the knight Rowan across three maps that grow into one land, taking mines and chests, and fighting on a hex battlefield.",
        "Grow your towns one building a day, hire Hoplites, Slingers, Griffins and Minotaurs, and find a spellbook.",
        "Hire the priestess Ianthe, buy a Catapult for walls, and race the rival lord Kassander for Eudora before storming Korax.",
        "A narrator tells the story.",
      ],
    },
  ],
  inktanks: [
    {
      date: "2026-11-15",
      title: "InkTanks launches",
      changes: [
        "Launched InkTanks: a top-down tank war campaign in pixel art, 50 missions in 5 chapters. Chapter 1, the Meadowlands, is ten free missions.",
        "The full game adds the Dust Flats desert, the Mirefen swamp, snowy Frostridge and the Deepwood forest, each with its own rival clan, terrain, new gun and boss.",
        "Every level is a different mission: clear the farm, blow up fuel stacks, escort a supply truck, hold a bridge, hunt an enemy ace and more.",
        "Swap in the guns, hulls and drives enemies drop, and keep the blueprints they leave to upgrade your tank in the workshop.",
        "Earn up to three medals per mission and rise through the ranks from Private to General.",
      ],
    },
  ],
  inkbrick: [
    {
      date: "2026-11-24",
      title: "An easier first chapter",
      changes: [
        "Rebuilt all 10 levels of chapter 1 to be easier: wide ways in instead of narrow holes, and shorter levels. Level 1 has no unbreakable blocks.",
        "Levels 3 and 6 have an open way to the top, so you can break them from above instead of chewing through from below.",
        "Brumm's shield on Level 10 is smaller, and his banks hold pickups.",
        "Fixed barrels that looked like ordinary bricks on Level 7.",
      ],
    },
    {
      date: "2026-11-22",
      title: "InkBrick launches",
      changes: [
        "Launched InkBrick: a brick-breaking adventure on a sunny coast with Skip the sea otter and Brumm the walrus, 50 levels in 5 chapters. The first 10 levels are free.",
        "Every level is a shell of bricks: break in, and the ball runs wild inside.",
        "A new daily level every day, the same for everyone, free with no sign-up.",
        "Collect shells on each level and earn stamps for the days you play.",
      ],
    },
  ],
  inkfish2: [
    {
      date: "2027-01-01",
      title: "Hunt together",
      changes: [
        "Added Hunt, a new way to play with friends: 10 hunts, the first 3 free. The rest open when anyone in the room has the full game. You don't need a microphone to win.",
        "Predators attack whoever comes near, but only one of you at a time. While one friend is chased, the others bite its tail.",
        "Some hunts are for food: corner darts from two sides, lure flying animals down to the water, drive a shoal up to the surface, or chase thornfish into a snap flower. The tenth hunt ends with the Warden.",
        "Together is now called Puzzles. When your team gets stuck, signs show where to go.",
        "Everybody in a room needs this version. If a friend can't join, reload the page.",
      ],
    },
    {
      date: "2027-01-01",
      title: "Ready buttons, health bars and your own fish everywhere",
      changes: [
        "Everybody presses Ready, and the round starts when the last one has. The host no longer starts it alone.",
        "In team levels, each fish now grows only from what it eats itself.",
        "Predators and giants show a health bar when they are hurt, and no longer shrink from a bite.",
        "When you are signed in, your name, fish and colour come with you to every device.",
        "A fish you have won can be used in every mode with friends.",
        "Rising air bubbles now mark the ways out, instead of rings of light.",
      ],
    },
    {
      date: "2026-12-29",
      title: "Clearer sound, and a new Moonback",
      changes: [
        "Sound has its own sliders for music, effects, story voices and your friends' voices. The loudspeaker and the microphone now sit side by side.",
        "Together, level 10: freeing the Moonback works in a new way. Signs in the sea show where to hide, stand and push, and there is no time limit once it has crashed.",
        "The host can end a round at any time and choose another level or map for everybody.",
        "In levels where you catch flying animals, the arrow leads to the animals and no longer to the bubble springs.",
      ],
    },
    {
      date: "2026-12-29",
      title: "The open sea on the single player map",
      changes: [
        "The open sea has its own card on the single player map, with the size of your fish and a Play button. The switch at the top is only for single player and multiplayer.",
        "On phones, the level you chose no longer hides behind the cards on the map.",
        "The picture on the start screen has its full size again.",
      ],
    },
    {
      date: "2026-12-28",
      title: "Four great pearls in the open sea",
      changes: [
        "The last waters of the open sea have new colours: four great halls, each with its own plants, coral gardens and tiny fish.",
        "A great pearl sleeps in each hall. Lead little fish home, chase a runaway light, break thick ice or wind a pearl up like a clock to wake them all.",
        "The way to the end of the story is easier to follow: the line at the top always says what to do. What you had already found there still counts.",
      ],
    },
    {
      date: "2026-12-28",
      title: "The open sea",
      changes: [
        "The open sea is here, in the full game. It is one huge map with no levels, and one fish that you keep for good. Choose Open sea on the single player map.",
        "Swim from the reef through the forest and the ice to the sunken city, and grow through 12 sizes. The fish are small in some waters and big in others, so you choose where to eat.",
        "Four ancient giants sleep out there. Each has to be woken in its own way, and each one lets you grow bigger than before.",
        "Something down there goes thump. Shelly the snail, Moss the turtle, Pebble the seal and Tock the crab each have an idea what it is, and they tell you aloud.",
        "Find hidden pearls, strange sights and night fish for your sea book, and wake the ancient gates to travel far in a moment.",
        "Your fish is saved on your device, and in your account when you are signed in.",
      ],
    },
    {
      date: "2026-12-28",
      title: "Together: the Drowned Forest is complete",
      changes: [
        "Five new levels for friends, 16 to 20, finish the second chapter. They open when anyone in the room has the full game.",
        "The Tall Trunk and The Seed Ferry: a broken picture shows each friend only half of the answer, and a great seed can stop a shaft and wake a spring.",
        "The Long Night: glowing little fish follow whoever carries the lantern. Bring them home past the hunters.",
        "A new boss, the Duskmane: a gentle giant that lost its light. Help it three times and the Icebreaker is yours to play in Together.",
        "Playing with friends? Everyone in the room needs to reload the page once.",
      ],
    },
    {
      date: "2026-12-28",
      title: "Together: night buds and biting roots",
      changes: [
        "Two new levels for friends in the Drowned Forest, 14 and 15. They open when anyone in the room has the full game, and five more are on their way.",
        "The Night Garden: find a new skill, Lantern glow. Night buds open only in its light, and only another friend can wake them.",
        "The Biting Roots: eels strike across the narrow tunnels. The friend with Sweet scent draws them away while another swims past.",
        "Playing with friends? Everyone in the room needs to reload the page once.",
      ],
    },
    {
      date: "2026-12-27",
      title: "Together: into the Drowned Forest",
      changes: [
        "Chapter 2 for friends begins, with its first three levels. The other seven are on their way. Levels 11 to 13 open when anyone in the room has the full game.",
        "Hold a spring awake while a friend rides it over the root, carry a seed that needs two, and find a new skill: High leap.",
        "The map for friends has a page for each chapter, and the pause menu says which level you are playing.",
        "Jellyfish have fine, pointed ribbons and a rounder bell.",
      ],
    },
    {
      date: "2026-12-27",
      title: "Together: trickier levels 9 and 10",
      changes: [
        "The Moonback: the light now stops at the first friend until the second one passes it on, so you can see that it takes two.",
        "The Moonback's three pieces now each need something new: first one lamp, then two lamps at once, and at last two crashes and a push from both sides.",
        "Level 9 for friends is new: make the giant break the lid over a lamp, pass its light on to open the door, and carry the pearls past the giant to the shell.",
      ],
    },
    {
      date: "2026-12-27",
      title: "Together: the Moonback",
      changes: [
        "Level 10 for friends now ends with a boss. The Moonback sleeps badly under a crust of dark crystal: make it crash, pass light to the crack over two friends, and push the loose piece off together. Three times!",
        "If it catches all of you, it lets you go. You try the same piece again, not the whole level.",
        "Fishes for Together now open as in the levels you play alone: one for the boss of each chapter. Free the Moonback to play as the Skipper. A fish you won alone is yours with friends too.",
        "Keyboard: the fish no longer keeps swimming after you let go of the keys.",
      ],
    },
    {
      date: "2026-12-27",
      title: "Together: grow to full size in every level",
      changes: [
        "Every level for friends now asks the whole team to grow to full size, as well as solving the puzzle.",
        "The hunters that guard a den are bigger, so they are a danger to a full-grown fish too.",
        "Hunters that follow a Sweet scent leave everybody else alone, and they follow the trail farther from home.",
        "The giant swims a little slower, and rests longer after a bite so you can free your friend.",
      ],
    },
    {
      date: "2026-12-27",
      title: "Together: ten levels only friends can pass",
      changes: [
        "A new way to play with friends: ten levels with a map of their own, for 2 to 6 players. Levels 1 to 3 are free, and 4 to 10 open when anyone in the room has the full game.",
        "Every level is a puzzle. Lead the hunters out of their den while a friend takes the pearl, bend a beam of light from fish to fish, herd shy little fish home, and trick a giant into smashing crystals for you.",
        "Three skills float in the levels: Sweet scent, Mirror scales and Stone breaker. Whoever takes one can open a way for the others.",
        "A caught friend waits in a bubble until you pop it.",
        "Choosing how to play with friends is simpler: modes, maps and your fish are all on one screen, and the room stays open while you look at the single-player map.",
        "Doors make a sound when they open.",
      ],
    },
    {
      date: "2026-12-26",
      title: "Bigger seas to play with friends",
      changes: [
        "All seven maps for friends are bigger, with new islands, side caves and hunters.",
        "The freezing water that closed in from both sides in Hunger Games is gone. The whole sea stays open until the end.",
        "Small fish are spread over the whole map now, instead of crowding in one place.",
        "Lantern crabs and flying animals live in the seas for friends too. Leap to catch a flyer, and mind the claws of the big crabs.",
        "Fixed: a small fish just under your own size could come back after you ate it.",
      ],
    },
    {
      date: "2026-12-26",
      title: "Chapter 4: The Sunken City",
      changes: [
        "Ten new levels, 31 to 40, in the ruins of a city under the sea. They are the biggest maps so far, with more caves than ever. Owners of the full game get them at no extra cost.",
        "Every level has hidden rooms. Look for light that leaks out of a cracked wall, and dash into it.",
        "Touch glowing plates to roll stone doors away. Some statues are not statues: their eyes light up before they hunt you.",
        "You play the Gildfin, with six new abilities. At the end you meet the Warden, the guardian of the city.",
        "The giants that chase you are heavier now: they take time to turn, and cannot bite while they do.",
        "When you hide in a side cave, the giant loses you and backs off, so you can get out again with your pearl.",
      ],
    },
    {
      date: "2026-12-26",
      title: "Giants that dig",
      changes: [
        "In The Chase and Breaking Ice the giant no longer passes through walls. It digs its way, and the hole stays: you can swim through it, and it shows on the small map.",
        "The arrow finds the new ways through the holes.",
      ],
    },
    {
      date: "2026-12-26",
      title: "New animals in the sky",
      changes: [
        "Every chapter has its own flying animal to leap for: sky rays over the reef, frillwings over the forest and frostwings over the ice.",
        "Added three hunters of the air: the Skyspear, the Cloakjaw and the Skimmer. A glowing spot shows where they will strike, and once you are fully grown you can eat them.",
        "Flying animals that look bigger than you can't be eaten any more. Leap into one and you bounce off.",
        "Added lantern crabs that walk and pinch, and stinging jellyfish.",
        "The arrow to your goal is always on once you reach full size, and you can try again when you are out of lives.",
        "Fixed the level map jumping up or down when you scrolled to its end.",
      ],
    },
    {
      date: "2026-12-25",
      title: "Bigger maps and fairer bites",
      changes: [
        "Maps for friends are one size bigger. Coral Bowl has grown, Root Hall and Deep Trench are free now, and Coral Kingdom and Old Forest are two new large maps.",
        "Hunters bite only when their mouth really reaches you, in the levels and with friends.",
        "When something eats you in a round with friends, you see what it was.",
        "Friends and hunters move with less delay.",
      ],
    },
    {
      date: "2026-12-25",
      title: "Power-ups, a crown and surprises",
      changes: [
        "Rounds with friends have power-ups now. Swim into a bubble for a Quick tail, Strong jaws, Shock skin, a Cold burst or a Leaf cloak.",
        "The leader wears a crown, and biting them pays 6 extra points.",
        "Two small fish can take a size off a bigger one: both bite its tail within 3 seconds.",
        "Three surprises in every round, out of four: Feeding frenzy, Lights out, Pearl rain and Hungry hunters.",
        "Swim with the arrow keys or WASD and dash with Space, in the levels and with friends.",
        "Safer sound for friends who join a room on an iPhone or in Safari.",
      ],
    },
    {
      date: "2026-12-25",
      title: "InkFish 2: Glowing Sea launches",
      changes: [
        "Launched InkFish 2: Glowing Sea, the fish-eat-fish game in 3D, in a sea full of light. Chapter 1, the Glowing Reef, is ten free levels.",
        "The full game adds the Drowned Forest and the Frozen Sea, 30 levels in all. Chapters 4 and 5 come later at no extra cost.",
        "Choose one of three abilities each time you grow, leap out of the water and break crystal doors.",
        "Play with up to five friends by sending a link: Hunger Games, where the last one swimming wins, or Feast.",
        "Seven maps to play on with friends: three small ones are free, and four medium and large ones open when anyone in the room has the full game.",
        "Everybody in the room can turn on their microphone and talk. A link stays open for three days, and your browser can tell you when somebody joins.",
      ],
    },
  ],
  inkcell: [
    {
      date: "2026-11-30",
      title: "InkCell joins the catalog",
      changes: [
        "Added InkCell while we finish it: start as a speck in a drop of puddle water, eat, grow, divide and redraw your cell with new parts. 50 levels in 5 chapters. The first 10 levels are free.",
      ],
    },
  ],
};
