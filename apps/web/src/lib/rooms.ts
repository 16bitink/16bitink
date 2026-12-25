import { randomInt } from 'node:crypto';
import { makeIce } from '@16bitink/inkfish2/ice';
import { memoryLinks, type LinkStore } from '@16bitink/inkfish2/links';
import { makeBell } from '@16bitink/inkfish2/push';
import { makeRooms } from '@16bitink/inkfish2/rooms';
import { db } from './db';
import { roomLinks } from './db/roomLinkRepo';
import { optionalEnv } from './env';

const RANGE = 2 ** 32;

/** Without a database (a local run) links last until the server stops. */
const store = (): LinkStore => (optionalEnv('MONGODB_URI') ? roomLinks(db) : memoryLinks());

let rooms: ReturnType<typeof makeRooms> | undefined;

/** The rooms of InkFish 2. They live in this server's memory, so the site must run as a single instance (it does; see README). */
export function siteRooms(): ReturnType<typeof makeRooms> {
  rooms ??= makeRooms({
    ice: makeIce({ TURN_KEY_ID: optionalEnv('TURN_KEY_ID'), TURN_KEY_API_TOKEN: optionalEnv('TURN_KEY_API_TOKEN') }),
    random: () => randomInt(RANGE - 1) / RANGE,
    links: store(),
    bell: makeBell({ VAPID_PUBLIC_KEY: optionalEnv('VAPID_PUBLIC_KEY'), VAPID_PRIVATE_KEY: optionalEnv('VAPID_PRIVATE_KEY') }),
    page: (code) => `/play/inkfish2#room=${code}`,
  });
  return rooms;
}
