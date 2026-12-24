// Creates (once) the Stripe product and one-time price each catalog game
// sells, found later by its lookup key. Safe to run again: it only creates
// what is missing, and refuses to touch a price that differs from the plan.
//
//   cd apps/web
//   pnpm stripe:setup            # uses STRIPE_SECRET_KEY from .env
//   pnpm stripe:setup:prod       # ... from .env.production
//   pnpm stripe:setup inkfish2_full   # only this one
//
// Run it once with the test key, and once with the live key before launch.
import Stripe from 'stripe';

const PRODUCTS = [
  {
    lookupKey: 'inkfish_full',
    name: 'InkFish: Full Game',
    description: 'The full InkFish game on 16bit.ink: all 100 levels across 10 ocean zones. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkcrab_full',
    name: 'InkCrab: Full Game',
    description: 'The full InkCrab game on 16bit.ink: all 100 levels across 10 beaches. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkmine_full',
    name: 'InkMine: Full Game',
    description: 'The full InkMine game on 16bit.ink: Mycel and Brine after the free first world, and every new world as a free update. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkgecko_full',
    name: 'InkGecko: Full Game',
    description: 'The full InkGecko game on 16bit.ink: all 100 levels across 10 gardens. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inksnake_full',
    name: 'InkSnake: Full Game',
    description: 'The full InkSnake game on 16bit.ink: all 100 levels with 10 snakes in 10 places. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkpin_full',
    name: 'InkPin: Full Game',
    description: 'The full InkPin game on 16bit.ink: the Volcano Shrine and the Desert Tomb after the free Jungle Temple, and every new ruin as a free update. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkheroes_full',
    name: 'InkHeroes: Full Game',
    description: 'The full InkHeroes game on 16bit.ink: chapter 2, The Two Lands, played as Egypt after the free Border March, and every new chapter as a free update. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inktanks_full',
    name: 'InkTanks: Full Game',
    description: 'The full InkTanks game on 16bit.ink: all 50 missions, with the Dust Flats, Mirefen, Frostridge and Deepwood after the free Meadowlands, from Private to General. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkbrick_full',
    name: 'InkBrick: Full Game',
    description: 'The full InkBrick game on 16bit.ink: all 50 levels, with the Ice Floe, the Harbour, the Sea Cave and Brumm\'s Fort after the free Kelp Cove, and every past daily level to play. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkcell_full',
    name: 'InkCell: Full Game',
    description: 'The full InkCell game on 16bit.ink: all 50 levels, with the Tide Pool, the Hot Spring, the Winter Pond and the Old Lake after the free Puddle, and four more bosses. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
  {
    lookupKey: 'inkfish2_full',
    name: 'InkFish 2: Full Game',
    description: 'The full InkFish 2 game on 16bit.ink: 30 levels, with the Drowned Forest and the Frozen Sea after the free Glowing Reef. One-time purchase, no subscription.',
    unitAmount: 499,
    currency: 'usd',
  },
];

// Lookup keys after the command limit the run to those: pnpm stripe:setup inkfish2_full
const only = process.argv.slice(2);
const unknown = only.filter((k) => !PRODUCTS.some((p) => p.lookupKey === k));
if (unknown.length) {
  console.error(`No such lookup key: ${unknown.join(', ')}`);
  process.exit(1);
}
const wanted = PRODUCTS.filter((p) => !only.length || only.includes(p.lookupKey));

const key = process.env.STRIPE_SECRET_KEY;
// A restricted key (rk_…) works too, if it may write Products and Prices.
if (!key || !/^[sr]k_(test|live)_[A-Za-z0-9]{20,}$/.test(key)) {
  console.error('Set STRIPE_SECRET_KEY (a real sk_/rk_ test or live key) in apps/web/.env first.');
  process.exit(1);
}
const stripe = new Stripe(key);
const mode = key.includes('_live_') ? 'LIVE' : 'test';

for (const p of wanted) {
  const existing = (await stripe.prices.list({ lookup_keys: [p.lookupKey], limit: 1, expand: ['data.product'] })).data[0];
  if (existing) {
    const matches = existing.type === 'one_time' && existing.unit_amount === p.unitAmount && existing.currency === p.currency && existing.active;
    console.log(`${matches ? 'ok' : 'MISMATCH'} [${mode}] ${p.lookupKey}: ${existing.id} (${existing.type}, ${existing.unit_amount} ${existing.currency}, active=${existing.active})`);
    if (!matches) process.exitCode = 1;
    continue;
  }
  const product = await stripe.products.create({ name: p.name, description: p.description, metadata: { lookup_key: p.lookupKey } });
  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: p.unitAmount,
    currency: p.currency,
    lookup_key: p.lookupKey,
    // Shown prices include any tax, so every buyer pays exactly the price on the page.
    tax_behavior: 'inclusive',
  });
  console.log(`created [${mode}] ${p.lookupKey}: product ${product.id}, price ${price.id} (${p.unitAmount} ${p.currency}, one-time)`);
}
