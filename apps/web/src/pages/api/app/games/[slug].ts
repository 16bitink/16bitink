import type { APIRoute } from 'astro';
import { appGameDetails } from '../../../../lib/appCatalog';
import { fail, json } from '../../../../lib/http';
import { ownedGameSlugs } from '../../../../lib/owner';

export const prerender = false;

/** A game's page in the app: the website's /games/<slug> as data (lib/appCatalog.ts). */
export const GET: APIRoute = async ({ params, cookies, url, site }) => {
  let owned = new Set<string>();
  try {
    owned = await ownedGameSlugs(cookies, url);
  } catch (err) {
    console.error('[app/games] ownership check failed', err);
  }
  try {
    const data = appGameDetails(params.slug ?? '', { origin: (site ?? url).origin, owned, now: new Date() });
    if (!data) return fail(404, 'No such game');
    return json({ success: true, data }, 200, { 'cache-control': 'private, no-store' });
  } catch (err) {
    console.error('[app/games] failed', { slug: params.slug, err });
    return fail(500, 'Could not load the game');
  }
};
