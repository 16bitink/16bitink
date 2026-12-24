import { randomInt } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { generateVAPIDKeys } from 'web-push';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeIce } from './ice';
import { memoryLinks } from './links';
import { makeBell } from './push';
import { makeRooms } from './rooms';

const MAX_BODY = 20_000;
const RANGE = 2 ** 32;

function read(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let all = '';
    req.setEncoding('utf8');
    req.on('data', (part: string) => {
      all += part;
      if (all.length <= MAX_BODY) return;
      // Stops reading at once: the rest may never end.
      all = '';
      req.removeAllListeners('data');
      req.pause();
      reject(new Error('too long'));
    });
    req.on('end', () => {
      try {
        resolve(all ? JSON.parse(all) : {});
      } catch (err) {
        reject(err as Error);
      }
    });
    req.on('error', reject);
  });
}

/** The site's own script for messages, so both are tested alike. */
const PUSH_SCRIPT = fileURLToPath(new URL('../../../apps/web/public/push-sw.js', import.meta.url));

/** Serves /api/rooms. The dev server, the preview server and the bots all use it. */
export function roomsMiddleware(): (req: IncomingMessage, res: ServerResponse, next: () => void) => void {
  // Keys that live as long as this server.
  const { publicKey, privateKey } = generateVAPIDKeys();
  const rooms = makeRooms({
    ice: makeIce(process.env), random: () => randomInt(RANGE - 1) / RANGE, links: memoryLinks(),
    bell: makeBell({ VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey }), page: (code) => `/#room=${code}`,
  });
  return (req, res, next) => {
    const path = (req.url ?? '').split('?')[0]!;
    if (path === '/push-sw.js') return void res.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync(PUSH_SCRIPT));
    if (path !== '/api/rooms' && !path.startsWith('/api/rooms/')) return next();
    const send = (status: number, body: unknown): void => void res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
    if (req.method !== 'POST') return send(405, { error: 'POST only' });
    read(req)
      .then((body) => rooms.handle({ path: path.slice('/api/rooms'.length), body, from: req.socket.remoteAddress ?? '', now: Date.now() }))
      .then(({ status, body }) => send(status, body))
      .catch(() => {
        res.setHeader('connection', 'close');
        send(400, { error: 'bad request' });
      });
  };
}
interface Host { readonly middlewares: { use(fn: ReturnType<typeof roomsMiddleware>): unknown } }
export const roomsPlugin = () => ({
  name: 'inkfish2-rooms',
  configureServer: (server: Host): void => void server.middlewares.use(roomsMiddleware()),
  configurePreviewServer: (server: Host): void => void server.middlewares.use(roomsMiddleware()),
});
