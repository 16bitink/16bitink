import { signInToBuyUrl } from '../buyFlow';
import { trackBuy, trackCheckout, type BuyPlace } from './analytics';
import { appBilling, buyInApp, inApp } from './appBilling';

interface CheckoutResult {
  readonly error?: string;
  /** In the app: the store purchase is saved, and the game is the player's now (what to do next is the caller's). */
  readonly unlocked?: boolean;
}

/**
 * Asks our server for a Stripe Checkout URL for `game` and navigates to it.
 * Inside the app, the app's store sells it instead: Stripe never shows there.
 */
export async function startCheckout(game: string): Promise<CheckoutResult> {
  if (inApp()) return startAppPurchase(game);
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ game, from: game }),
    });
    const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { url?: string }; error?: string } | null;
    const url = body?.data?.url;
    if (!res.ok || !url || !url.startsWith('https://checkout.stripe.com/')) {
      return failed(game, body?.error ?? 'Checkout is unavailable right now. Please try again.');
    }
    trackCheckout(game);
    window.location.assign(url);
    return {};
  } catch {
    return failed(game, 'Network error. Check your connection and try again.');
  }
}

/** Back from the sign-in page still signed out: the player closed it, or it failed (counted apart from checkout errors). */
export const SIGN_IN_UNFINISHED = 'Sign-in didn’t finish. Tap “Get the full game” to try again.';

/**
 * Back on the game with a purchase pending (`?buy=`): checkout only if sign-in really finished.
 * In the app, closing Google's sheet brings the player back here signed out.
 */
export async function resumeCheckout(game: string): Promise<CheckoutResult> {
  const signedIn = await isSignedIn();
  if (signedIn === null) return failed(game, 'Network error. Check your connection and try again.');
  if (!signedIn) return failed(game, SIGN_IN_UNFINISHED);
  return startCheckout(game);
}

/** In the app: the store's purchase sheet, for the signed-in player. */
async function startAppPurchase(game: string): Promise<CheckoutResult> {
  const billing = appBilling();
  // Never reached from an offer (none shows without billing, see canBuyHere): just in case, no buying and no pointing elsewhere.
  if (!billing) return failed(game, 'Buying is not available in this app yet.');
  const me = await fetchMe();
  if (!me?.id) return failed(game, me ? 'Sign in to buy the full game.' : 'Network error. Check your connection and try again.');
  trackCheckout(game);
  const result = await buyInApp(billing, game, me.id);
  return result.error ? failed(game, result.error) : result;
}

/** Checkout couldn't open: counted, and the reason passed on to show the player. */
function failed(game: string, error: string): CheckoutResult {
  trackCheckout(game, error);
  return { error };
}

/** Who is signed in: `id` is set only when someone is. */
export interface Me {
  readonly signedIn: boolean;
  readonly id?: string;
}

/** Who is signed in; null when the check itself failed. */
export async function fetchMe(): Promise<Me | null> {
  try {
    const res = await fetch('/api/me', { credentials: 'same-origin' });
    const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { signedIn?: boolean; id?: unknown } } | null;
    if (!res.ok || !body?.success) return null;
    const id = body.data?.id;
    return body.data?.signedIn === true && typeof id === 'string' && id ? { signedIn: true, id } : { signedIn: false };
  } catch {
    return null;
  }
}

/** Whether someone is signed in; null when the check itself failed. */
export async function isSignedIn(): Promise<boolean | null> {
  return (await fetchMe())?.signedIn ?? null;
}

/**
 * Buying is the same for every game: sign in, then pay.
 * Signed out, this leaves for the sign-in page; the page then resumes the purchase on return.
 * `where`: which offer the player took, for the stats.
 */
export async function buyFullGame(game: string, where: BuyPlace): Promise<CheckoutResult> {
  const signedIn = await isSignedIn();
  trackBuy(game, where, signedIn === true);
  if (signedIn === null) return failed(game, 'Network error. Check your connection and try again.');
  if (!signedIn) {
    window.location.assign(signInToBuyUrl(window.location.pathname, game));
    return {};
  }
  return startCheckout(game);
}
