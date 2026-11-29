/**
 * "Games without ads": for people searching "games no ads", "free games with no ads", "ad free games".
 * Our games come first, straight from the catalog (all of them have no ads), then other places that
 * really have none, each with the maker's own words for it. One honest hub, not a page per game.
 * Fact-checked like the "games like" pages: claims about other services only as their own pages state them.
 */

import type { Section } from './gamesLike';

export interface AdFreeOption {
  readonly name: string;
  /** "iPhone, iPad, Mac and Apple TV". */
  readonly platforms: string;
  /** How it is paid for: "$6.99 a month or $49.99 a year in the US". */
  readonly price: string;
  /** What it is, and its own statement that it has no ads. */
  readonly why: string;
  /** Its official page. */
  readonly url: string;
}

export interface NoAdsPage {
  readonly heading: string;
  readonly description: string;
  /** The opening: answers the search by itself, short enough to be quoted whole. */
  readonly answer: string;
  /** Above the list of our games. */
  readonly oursIntro: string;
  /** After our games: why free games have ads, and how to tell before you play. */
  readonly sections: readonly Section[];
  readonly faq: readonly { readonly q: string; readonly a: string }[];
  readonly sources: readonly { readonly label: string; readonly url: string }[];
  readonly author: string;
  /** YYYY-MM-DD. */
  readonly published: string;
  /** YYYY-MM-DD: bump it whenever the facts are checked again or the page changes. */
  readonly updated: string;
}

/** Best first. Only places whose own pages (or a solid source) say they have no ads. */
export const AD_FREE_ELSEWHERE: readonly AdFreeOption[] = [
  {
    name: 'Apple Arcade',
    platforms: 'iPhone, iPad, Mac and Apple TV',
    price: 'Subscription: $6.99 a month or $49.99 a year in the US',
    why: 'Apple’s game subscription. Its page puts it plainly: “No ads. No in-app purchases. No interruptions.” Good if you play on an iPhone and want many games for one price.',
    url: 'https://www.apple.com/apple-arcade/',
  },
  {
    name: 'Netflix Games',
    platforms: 'Phones and tablets, plus some games on TV with your phone as the controller',
    price: 'Included with a Netflix membership',
    why: 'Netflix’s Help Center says its games have “No ads. No extra fees. No in-app purchases.” If someone in the house already pays for Netflix, they cost nothing more.',
    url: 'https://help.netflix.com/node/130176',
  },
  {
    name: 'Google Play Pass',
    platforms: 'Android phones and tablets, and Google Play Games on PC',
    price: 'Subscription; the price depends on your country',
    why: 'Google says Play Pass gives you over 1,000 games and apps “without ads or in-app purchases”. Its help page also warns that after you cancel, those games may start to show ads again.',
    url: 'https://support.google.com/googleplay/answer/9473027?hl=en',
  },
  {
    name: 'Lichess',
    platforms: 'Browser, plus apps for iPhone and Android',
    price: 'Free; paid for by donations',
    why: 'Free online chess run by a non-profit and paid for by donations. Its app listing promises “no ads, no tracking, no paywalls”. Proof that a free game can live without ads if enough players chip in.',
    url: 'https://lichess.org/',
  },
];

export const NO_ADS_PAGE: NoAdsPage = {
  heading: 'Games without ads: free games you can play in your browser',
  description:
    'Free games with no ads: every game on 16bit.ink plays in your browser with no banners and no ad breaks. Plus Apple Arcade, Netflix Games, Play Pass, and how to spot ads before you play.',
  answer:
    'Every game on 16bit.ink has no ads: no banners and no ad breaks. They play in any browser, phone included, with no download or sign-up. Each one starts free, and the rest of the game is a one-time purchase. On phones, Apple Arcade, Netflix Games and Google Play Pass have no ads either.',
  oursIntro:
    'Each of these starts free, with no sign-up: the first ten levels, the first chapter or the first world. If you like it, the full game is a one-time purchase. That sale is how we are paid, so nothing in the game is there to sell your time to an advertiser.',
  sections: [
    {
      heading: 'Why do free games have ads?',
      paragraphs: [
        'Because the ads pay for them. The big free game sites give game makers a toolkit that plays ads: on Poki, a game asks for a “commercial break” between levels and Poki decides whether an ad plays, and Poki splits the money 50/50 with the game’s maker for players who arrive through Poki. CrazyGames allows ads between levels or stages, and banners on screens that stay open for a while.',
        'Some sites sell a way out. Coolmath Games offers a premium subscription that removes its ads, and Arkadium sells Arkadium Plus, an ad-free subscription. On phones, a “Remove Ads” purchase is common: Microsoft Solitaire Collection lists “Play Ad-FREE” as a Premium benefit. Ads still win on downloads: Sensor Tower’s 2026 report says ad-supported games get the vast majority of mobile game downloads.',
      ],
    },
    {
      heading: 'How can you tell if a game has ads before you play?',
      paragraphs: [
        'Look at its store page first. On Google Play, every app with ads shows a “Contains ads” label on its listing. On the App Store, some listings say “Contains: Advertising” in their Information section, and a “Remove Ads” item in the in-app purchase list gives it away too.',
        'In a browser there is no label. Signs to watch for: a short ad break before the game starts, banners around the game, and buttons that offer a reward for watching a video.',
      ],
    },
    {
      heading: 'Are there games without ads for kids?',
      paragraphs: [
        'Yes: the subscriptions above, and the games on this page, which have no ads at all and need no account to start. In the US, the FTC’s COPPA guidance doesn’t ban ads in apps for children, but it makes their makers answer for what ad networks collect. It asks whether they can limit ads to contextual ones and prohibit behavioral advertising or retargeting, and says they may need parents’ consent before ads run.',
      ],
    },
  ],
  faq: [
    {
      q: 'Are there free games without ads?',
      a: 'Yes. The first chapter of every game on 16bit.ink is free and has no ads, and so is the rest once you buy it. Lichess is free chess with no ads, paid for by donations. Apple Arcade, Netflix Games and Google Play Pass have no ads too, but they come with a subscription.',
    },
    {
      q: 'Are there games with no ads that I don’t have to download?',
      a: 'Yes. Our games run in any browser on a computer, phone or tablet, with no download, no install and no sign-up to start. Lichess runs in a browser too.',
    },
    {
      q: 'Do Poki and CrazyGames have ads?',
      a: 'Yes. Both are paid for by ads: their own guides for game makers describe ad breaks between levels and ads you can choose to watch for a reward, and CrazyGames allows banners too.',
    },
    {
      q: 'How do I get rid of ads in a mobile game?',
      a: 'Buy its “Remove Ads” option if it has one, play it through Apple Arcade, Google Play Pass or Netflix if it is there, or pick a game that never had ads. Check the store listing first: Google Play marks games with ads “Contains ads”.',
    },
    {
      q: 'If 16bit.ink has no ads, how is it paid for?',
      a: 'By the people who like a game enough to buy it. Each game starts free, and the full game is a one-time purchase, with no subscription and no ads.',
    },
  ],
  sources: [
    { label: 'Poki for developers: SDK overview (commercial and rewarded breaks)', url: 'https://developers.poki.com/guide/sdk-overview' },
    { label: 'Poki for developers: working with Poki (revenue share)', url: 'https://developers.poki.com/guide/working-with-poki' },
    { label: 'CrazyGames docs: ad requirements', url: 'https://docs.crazygames.com/requirements/ads/' },
    { label: 'Coolmath Games: what to expect when playing our games', url: 'https://coolmathgames.com/blog/what-to-expect-when-playing-our-games' },
    { label: 'Arkadium support: what’s included in Arkadium Plus', url: 'https://support.arkadium.com/en/support/solutions/articles/44002269428-what-s-included-in-arkadium-advantage-' },
    { label: 'App Store: Microsoft Solitaire Collection', url: 'https://apps.apple.com/us/app/microsoft-solitaire-collection/id1103438575' },
    { label: 'Sensor Tower: Gaming Deep Dive, ad monetization (June 2026)', url: 'https://sensortower.com/blog/gaming-deep-dive-ad-monetization-report' },
    { label: 'Google Play Console Help: the “Contains ads” label', url: 'https://support.google.com/googleplay/android-developer/answer/9859455?hl=en' },
    { label: 'FTC: Complying with COPPA, frequently asked questions', url: 'https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions' },
    { label: 'Apple Arcade', url: 'https://www.apple.com/apple-arcade/' },
    { label: 'Netflix Help Center: Netflix games', url: 'https://help.netflix.com/node/130176' },
    { label: 'Google Play Help: Google Play Pass', url: 'https://support.google.com/googleplay/answer/9473027?hl=en' },
    { label: 'App Store: Lichess (by LICHESS.ORG)', url: 'https://apps.apple.com/us/app/lichess/id1662361230' },
    { label: 'Wikipedia: Lichess', url: 'https://en.wikipedia.org/wiki/Lichess' },
  ],
  author: 'Hayk',
  published: '2026-11-29',
  updated: '2026-11-29',
};
