import { sendNotification } from 'web-push';
import type { PushTo } from './links';

export interface PushEnv { readonly VAPID_PUBLIC_KEY?: string | undefined; readonly VAPID_PRIVATE_KEY?: string | undefined }
export interface Bell {
  /** Browsers need it to sign up. */
  readonly key: string;
  /** Sends one message. 'gone' when that address does not exist any more. */
  send(to: PushTo, message: { readonly title: string; readonly body: string; readonly url: string }): Promise<'sent' | 'gone' | 'failed'>;
}
/** The push services of the browsers. The address comes from a visitor, and the server must not call just anything. */
const SERVICES = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/];
const MAX_ADDRESS = 1000;

export function readPush(raw: unknown): PushTo | undefined {
  const { endpoint, keys } = (typeof raw === 'object' && raw !== null ? raw : {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } | null };
  if (typeof endpoint !== 'string' || endpoint.length > MAX_ADDRESS || !URL.canParse(endpoint)) return undefined;
  const u = new URL(endpoint);
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !SERVICES.some((s) => s.test(u.hostname))) return undefined;
  const p256dh = keys?.p256dh;
  const auth = keys?.auth;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || !/^[\w-]{87}=?$/.test(p256dh) || !/^[\w-]{22}(==)?$/.test(auth)) return undefined;
  return { endpoint: u.href, keys: { p256dh, auth } };
}

/** Undefined without keys in the environment: then nobody is offered messages. */
export function makeBell(env: PushEnv, send: typeof sendNotification = sendNotification): Bell | undefined {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env;
  if (!publicKey || !privateKey) return undefined;
  return {
    key: publicKey,
    async send(to, message) {
      try {
        // Nobody waits in a room for hours, so an old message is of no use.
        await send(to, JSON.stringify(message), { vapidDetails: { subject: 'https://16bit.ink', publicKey, privateKey }, TTL: 900, urgency: 'high', timeout: 8000 });
        return 'sent';
      } catch (err) {
        const status = (err as { statusCode?: unknown }).statusCode;
        if (status === 404 || status === 410) return 'gone';
        // Never the address: it lets anybody send messages there.
        console.warn('[rooms] a message was not sent, status', typeof status === 'number' ? status : 'unknown');
        return 'failed';
      }
    },
  };
}
