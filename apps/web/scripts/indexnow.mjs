/**
 * Tells Bing, Yandex and the other IndexNow engines which pages changed, so they crawl them now
 * instead of whenever they next pass by. Bing's index feeds ChatGPT search.
 *
 *   pnpm --filter @16bitink/web indexnow                 every page in the live sitemap
 *   pnpm --filter @16bitink/web indexnow --since 2026-12-01   only pages whose lastmod is that day or later
 *
 * Run it after a deploy that adds or changes pages. It reads the live sitemap and the key file
 * (public/<key>.txt), so the deploy must be out first. Don't resend unchanged pages every day.
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = 'https://16bit.ink';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const keyFile = readdirSync(publicDir).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file (32 hex characters + .txt) in apps/web/public.');
const key = keyFile.replace('.txt', '');
const keyLocation = `${SITE}/${keyFile}`;

const sinceArg = process.argv.indexOf('--since');
const since = sinceArg >= 0 ? process.argv[sinceArg + 1] : undefined;
if (since !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(since)) throw new Error('--since takes a date: YYYY-MM-DD');

async function liveText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

const served = (await liveText(keyLocation)).trim();
if (served !== key) throw new Error(`${keyLocation} doesn't hold the key yet: deploy first.`);

const sitemap = await liveText(`${SITE}/sitemap.xml`);
const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].map(([, loc, lastmod]) => ({ loc, lastmod }));
const urlList = entries.filter((e) => !since || (e.lastmod && e.lastmod >= since)).map((e) => e.loc);
if (urlList.length === 0) {
  console.log(since ? `No pages changed since ${since}.` : 'The sitemap lists no pages.');
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation, urlList }),
});
// 200 = taken, 202 = taken, key still being checked; anything else is a refusal.
if (res.status !== 200 && res.status !== 202) {
  console.error(`IndexNow refused (${res.status}): ${await res.text()}`);
  process.exit(1);
}
console.log(`IndexNow took ${urlList.length} page${urlList.length === 1 ? '' : 's'} (${res.status}).`);
