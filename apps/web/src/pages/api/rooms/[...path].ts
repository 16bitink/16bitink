import type { APIRoute } from 'astro';
import { readBody } from '../../../lib/analytics';
import { clientIp } from '../../../lib/clientIp';
import { fail, isSameOrigin } from '../../../lib/http';
import { siteRooms } from '../../../lib/rooms';

export const prerender = false;

/** A connection offer is a few kilobytes. */
const MAX_BODY = 20_000;

/** Introduces the browsers of InkFish 2's players to each other; the game itself runs between them. It counts requests per address itself. */
export const POST: APIRoute = async ({ params, request, clientAddress }) => {
  if (!isSameOrigin(request)) return fail(403, 'Cross-origin request rejected');
  const text = await readBody(request, MAX_BODY);
  if (text === null) return fail(413, 'Too long');
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    return fail(400, 'Invalid JSON');
  }
  try {
    const path = params.path ? `/${params.path}` : '';
    const answer = await siteRooms().handle({ path, body, from: clientIp(request, () => clientAddress), now: Date.now() });
    return new Response(JSON.stringify(answer.body), {
      status: answer.status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  } catch (err) {
    console.error('[rooms] request failed', err);
    return fail(500, 'Something went wrong');
  }
};
