import type { APIRoute } from 'astro';
import { db } from '../../../lib/db';
import { findPurchasesFor } from '../../../lib/db/purchaseRepo';
import { optionalEnv } from '../../../lib/env';
import { fail, isSameOrigin, json } from '../../../lib/http';
import { currentUser, libraryOptions } from '../../../lib/owner';
import { ownedGames } from '../../../lib/purchases';
import { requestIdentity, supportProfile } from '../../../lib/support';

export const prerender = false;

/**
 * A Reponly identity token for the signed-in player, so the support chat
 * knows who they are (data: null when nobody is signed in: the chat stays
 * anonymous). POST and same-origin only: the token speaks for the account.
 */
export const POST: APIRoute = async ({ request, cookies, url }) => {
  if (!isSameOrigin(request)) return fail(403, 'Cross-origin request rejected');
  try {
    const user = await currentUser(cookies);
    if (!user) return json({ success: true, data: null });
    const secret = optionalEnv('REPONLY_SECRET');
    if (!secret) {
      console.error('[support] REPONLY_SECRET is not set: chat stays anonymous');
      return fail(503, 'Support chat sign-in is not configured');
    }
    const bought = await boughtGames(user.userId, url);
    const identity = await requestIdentity(supportProfile(user, bought), secret);
    return json({ success: true, data: identity });
  } catch (err) {
    console.error('[support] identify failed', err);
    return fail(502, 'Could not connect the support chat to your account');
  }
};

/** What the player paid for. A database outage only loses the plan line, never the chat. */
async function boughtGames(userId: Parameters<typeof findPurchasesFor>[0], url: URL): Promise<string[]> {
  try {
    await db();
    return ownedGames(await findPurchasesFor(userId), libraryOptions(url));
  } catch (err) {
    console.error('[support] purchases unavailable, sending the player as free', err);
    return [];
  }
}
