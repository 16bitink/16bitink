import { isPass, PASS } from '../data/pass';

/**
 * Support chat (Reponly). The widget is public and keyed by the project key;
 * a signed-in player is vouched for by our server, which trades the secret
 * (REPONLY_SECRET) for a short-lived identity token the page hands to the
 * widget. Agents then see the player's name, email and what they bought, and
 * the player keeps the same chat on every device.
 */
export const REPONLY_PROJECT_KEY = 'pk_M5lDv1pfrGOH1lnV';
export const REPONLY_IDENTIFY_URL = 'https://reponly.com/api/v1/identify';

/** What Reponly shows agents about a player. Limits follow Reponly's own (name 120, plan 60). */
export interface SupportProfile {
  readonly id: string;
  readonly email: string;
  readonly name?: string;
  readonly plan: string;
  readonly paying: boolean;
}

export interface SupportIdentity {
  readonly identityToken: string;
  /** Seconds the token stays valid. */
  readonly expiresIn: number;
}

interface SupportUser {
  readonly userId: string;
  readonly email: string;
  readonly name: string;
}

function planOf(bought: readonly string[]): string {
  if (bought.some(isPass)) return PASS.title;
  if (bought.length === 0) return 'Free';
  return bought.length === 1 ? '1 game' : `${bought.length} games`;
}

/** `bought`: the games (and pass) the player paid for and still owns; admin grants don't count as paying. */
export function supportProfile(user: SupportUser, bought: readonly string[]): SupportProfile {
  const name = user.name.trim().slice(0, 120);
  return {
    id: user.userId,
    email: user.email,
    ...(name ? { name } : {}),
    plan: planOf(bought),
    paying: bought.length > 0,
  };
}

/** Asks Reponly for an identity token. Server only: the secret never reaches the browser. */
export async function requestIdentity(profile: SupportProfile, secret: string, fetchFn: typeof fetch = fetch): Promise<SupportIdentity> {
  const res = await fetchFn(REPONLY_IDENTIFY_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectKey: REPONLY_PROJECT_KEY, user: profile }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Reponly identify failed (${res.status})`);
  const body = (await res.json().catch(() => null)) as { data?: { identityToken?: unknown; expiresIn?: unknown } } | null;
  const token = body?.data?.identityToken;
  if (typeof token !== 'string' || token.length === 0) throw new Error('Reponly identify returned no token');
  const expiresIn = typeof body?.data?.expiresIn === 'number' ? body.data.expiresIn : 900;
  return { identityToken: token, expiresIn };
}
