import type { APIRoute } from 'astro';
import { appHome } from '../../../lib/appCatalog';
import { fail, json } from '../../../lib/http';
import { ownedGameSlugs } from '../../../lib/owner';

export const prerender = false;

/**
 * The app's home screen: the website's home page as data (lib/appCatalog.ts).
 * Sent with the web view's cookies, so a signed-in player's games say they're owned.
 */
export const GET: APIRoute = async ({ cookies, url, site }) => {
  let owned = new Set<string>();
  try {
    owned = await ownedGameSlugs(cookies, url);
  } catch (err) {
    // The list must always load: everything shows as not owned.
    console.error('[app/games] ownership check failed', err);
  }
  try {
    const data = appHome({ origin: (site ?? url).origin, owned, now: new Date() });
    return json({ success: true, data }, 200, { 'cache-control': 'private, no-store' });
  } catch (err) {
    console.error('[app/games] failed', err);
    return fail(500, 'Could not load the games');
  }
};
