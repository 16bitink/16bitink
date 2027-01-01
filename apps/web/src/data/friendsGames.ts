/**
 * "Games to play with friends": for people searching "browser games to play with friends", "online games to
 * play with friends". Our games with rooms come first, straight from the catalog (`friends`), then other
 * makers' browser games. One honest hub, fact-checked like the "games like" pages: players, price and ads
 * only as each game's own pages state them, or as seen on them.
 */

import type { FaqEntry } from '../lib/seo';
import type { Section } from './gamesLike';

export interface FriendsPick {
  readonly name: string;
  /** What to pick it for: "Drawing and guessing". */
  readonly goodFor: string;
  /** "2 to 20 in a private room". */
  readonly players: string;
  /** "Free, with ads". */
  readonly price: string;
  readonly why: string;
  /** Its official page. */
  readonly url: string;
}

export interface FriendsPage {
  readonly heading: string;
  readonly description: string;
  /** The opening: answers the search by itself, short enough to be quoted whole. */
  readonly answer: string;
  readonly sections: readonly Section[];
  readonly faq: readonly FaqEntry[];
  readonly sources: readonly { readonly label: string; readonly url: string }[];
  readonly author: string;
  /** YYYY-MM-DD. */
  readonly published: string;
  /** YYYY-MM-DD: bump it whenever the facts are checked again or the page changes. */
  readonly updated: string;
}

/** Other makers' games, a different kind each. All run in a browser. */
export const FRIENDS_PICKS: readonly FriendsPick[] = [
  {
    name: 'skribbl.io',
    goodFor: 'Drawing and guessing',
    players: '2 to 20 in a private room',
    price: 'Free, with ads',
    why: 'One of you draws a word, the others race to type it. Make a private room, send the invite link, and add your own words so the jokes are yours.',
    url: 'https://skribbl.io/',
  },
  {
    name: 'Gartic Phone',
    goodFor: 'Laughing at your drawings',
    players: '4 or more is best; rooms hold up to 50',
    price: 'Free, with ads',
    why: 'The telephone game with pictures: write a sentence, draw somebody else’s, describe the next drawing. The best part is the end, when everyone watches what became of each sentence. Its makers suggest a voice call alongside.',
    url: 'https://garticphone.com/',
  },
  {
    name: 'Codenames Online',
    goodFor: 'Two teams who like to argue',
    players: '4 or more, or 2 in its co-op Duet mode',
    price: 'Free',
    why: 'The official online version of the board game. One player on each team gives one-word clues, and the rest work out which words they mean. Share the room’s link and talk over your own call.',
    url: 'https://codenames.game/',
  },
  {
    name: 'JKLM.FUN',
    goodFor: 'Fast typing and quizzes',
    players: '2 to 16 in BombParty, 2 to 100 in PopSauce',
    price: 'Free; its makers ask for donations',
    why: 'In BombParty you type a word with the given letters before the bomb goes off. PopSauce is a pop-culture quiz for a crowd. Rooms can be private, and there are no accounts to make.',
    url: 'https://jklm.fun/',
  },
  {
    name: 'Smash Karts',
    goodFor: 'Three minutes of chaos',
    players: 'Up to 8 in a round',
    price: 'Free, with ads and in-app purchases',
    why: 'Small 3D karts, rockets and mines, in rounds of three minutes. You can make a private game for your friends on any of its maps.',
    url: 'https://smashkarts.io/',
  },
  {
    name: 'Bonk.io',
    goodFor: 'Pushing each other off the edge',
    players: 'Up to 8',
    price: 'Free',
    why: 'You are a ball, you can make yourself heavy, and the last one on the level wins. It has a level editor, and players have made millions of maps with it.',
    url: 'https://bonk.io/',
  },
  {
    name: 'Board Game Arena',
    goodFor: 'A proper board game night',
    players: 'Depends on the game',
    price: 'Free; a paid membership is needed to start some games',
    why: 'More than 1,000 board and card games, played live or a turn at a time over days. For Premium games only the person who opens the table has to be a member.',
    url: 'https://en.boardgamearena.com/',
  },
  {
    name: 'Lichess',
    goodFor: 'Just the two of you',
    players: '2 players',
    price: 'Free, no ads; paid for by donations',
    why: 'Chess with a friend, without registering, in its standard form or one of eight variants.',
    url: 'https://lichess.org/',
  },
];

export const FRIENDS_PAGE: FriendsPage = {
  heading: 'Browser games to play with friends online',
  description:
    'Online games to play with friends in a browser, with no download: send a link and start. An ocean for six, drawing games, word games, karts and board games, with player counts and prices for each.',
  answer:
    'The easiest online games to play with friends run in a browser: one of you opens a room and sends the link. For action, try InkFish 2 (up to six, no ads) or Smash Karts. For drawing, skribbl.io or Gartic Phone. For words, Codenames Online or JKLM.FUN. For two, Lichess. All are free to start.',
  sections: [
    {
      heading: 'Which game fits your group?',
      paragraphs: [
        'Count your friends first. For two, Lichess, or the hunts and puzzle levels in InkFish 2, which are made for teams of two or more. For three to six, InkFish 2 or skribbl.io. For seven or eight, Smash Karts or Bonk.io. For more than that, Gartic Phone, or PopSauce on JKLM.FUN, which takes up to 100.',
        'Then think about who is playing. Drawing games are the easiest for people who never play games: there are no controls to learn, and bad drawings are half the fun. Codenames is best when everyone is on a call and likes to talk.',
      ],
    },
    {
      heading: 'How do you play a browser game with friends on different devices?',
      paragraphs: [
        'One person opens the game, makes a private room and sends its link or code. The others open it in their own browser, wherever they are. Choose “private” if the game asks, because public rooms let strangers in.',
        'If a friend can’t connect, ask them to try another network, such as mobile data. School and office networks block some games.',
      ],
    },
  ],
  faq: [
    {
      q: 'What online games can I play with friends without downloading anything?',
      a: 'InkFish 2, skribbl.io, Gartic Phone, Codenames Online, JKLM.FUN, Smash Karts, Bonk.io, Board Game Arena and Lichess all run in a web browser, with nothing to install.',
    },
    {
      q: 'Which browser games can friends play together without ads?',
      a: 'InkFish 2 has no ads, and neither does Lichess. skribbl.io, Gartic Phone and Smash Karts are free and paid for by ads.',
    },
    {
      q: 'Are there co-op browser games, where friends play together and not against each other?',
      a: 'Yes. InkFish 2 has two co-op modes for two to six friends. In Hunt you bring down predators and fast prey as a team: while one of you is chased, the others bite. In Puzzles you hold doors for each other and use different skills to get everyone through. The first three levels of each are free. Its other two modes, Hunger Games and Feast, are against each other.',
    },
    {
      q: 'What can two people play together in a browser?',
      a: 'Lichess for chess, BombParty on JKLM.FUN for typing, skribbl.io for drawing, or InkFish 2 for hunting as a team and co-op puzzles. Each starts with a link you send.',
    },
    {
      q: 'Can I play with friends on a phone?',
      a: 'Yes. InkFish 2 plays in a phone’s browser, and friends on a phone and on a computer can share one room. skribbl.io, JKLM.FUN and Smash Karts work on phones too.',
    },
  ],
  sources: [
    { label: 'skribbl.io (room settings and news)', url: 'https://skribbl.io/' },
    { label: 'Gartic Phone', url: 'https://garticphone.com/' },
    { label: 'GameRules.com: Gartic Phone (players in a room)', url: 'https://gamerules.com/rules/gartic-phone-the-online-telephone-game' },
    { label: 'Codenames Online', url: 'https://codenames.game/' },
    { label: 'JKLM.FUN: frequently asked questions', url: 'https://jklm.fun/faq' },
    { label: 'Google Play: SmashKarts.io', url: 'https://play.google.com/store/apps/details?id=com.tallteam.citychase&hl=en_US' },
    { label: 'Bonk.io', url: 'https://bonk.io/' },
    { label: 'Board Game Arena: Premium', url: 'https://en.boardgamearena.com/premium' },
    { label: 'Lichess: frequently asked questions', url: 'https://lichess.org/faq' },
  ],
  author: 'Hayk',
  published: '2026-12-28',
  updated: '2026-12-28',
};
