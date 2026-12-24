/** Which servers help two browsers connect. STUN tells a browser its own address; TURN passes the traffic on where a direct way is blocked. */
const STUN = [{ urls: ['stun:stun.cloudflare.com:3478'] }] as const;
/** Long enough for an evening of play. */
const TURN_LIFE = 3 * 3600;
/** One set of short-lived passwords serves everybody for this long. */
const REUSE = 30 * 60_000;

export interface IceEnv { readonly TURN_KEY_ID?: string | undefined; readonly TURN_KEY_API_TOKEN?: string | undefined }

/** With a Cloudflare TURN key in the environment it asks for relay servers too. Without one, or when that fails, direct connections still work. */
export function makeIce(env: IceEnv, ask: typeof fetch = fetch, now: () => number = Date.now): () => Promise<readonly unknown[]> {
  const { TURN_KEY_ID: id, TURN_KEY_API_TOKEN: token } = env;
  let had: { readonly at: number; readonly servers: readonly unknown[] } | undefined;
  return async () => {
    if (!id || !token) return STUN;
    if (had && now() - had.at < REUSE) return had.servers;
    try {
      const res = await ask(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ttl: TURN_LIFE }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const { iceServers } = (await res.json()) as { iceServers?: unknown };
      if (!Array.isArray(iceServers)) throw new Error('no servers in the answer');
      had = { at: now(), servers: iceServers };
      return iceServers;
    } catch (err) {
      console.warn('[rooms] no relay servers, direct connections only:', err instanceof Error ? err.message : 'unknown');
      return STUN;
    }
  };
}
