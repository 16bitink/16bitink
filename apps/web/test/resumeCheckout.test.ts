import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tracked: { game: string; error?: string }[] = [];
vi.mock('../src/lib/client/analytics', () => ({
  trackCheckout: (game: string, error?: string) => tracked.push({ game, error }),
  trackBuy: () => undefined,
}));

const { resumeCheckout, SIGN_IN_UNFINISHED } = await import('../src/lib/client/checkout');

/** /api/me answers `me`; anything else (checkout) is recorded and answers a Stripe URL. */
function stubServer(me: unknown, ok = true): string[] {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    calls.push(url);
    if (url === '/api/me') return new Response(JSON.stringify(me), { status: ok ? 200 : 500 });
    return new Response(JSON.stringify({ success: true, data: { url: 'https://checkout.stripe.com/c/x' } }), { status: 200 });
  });
  return calls;
}

describe('resuming a purchase after sign-in', () => {
  beforeEach(() => {
    tracked.length = 0;
    vi.stubGlobal('window', { location: { assign: vi.fn() } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('never opens checkout when sign-in did not finish (cancelled or failed)', async () => {
    const calls = stubServer({ success: true, data: { signedIn: false } });
    const result = await resumeCheckout('inkcell');
    expect(result.error).toBe(SIGN_IN_UNFINISHED);
    expect(calls).toEqual(['/api/me']);
    expect(tracked).toEqual([{ game: 'inkcell', error: SIGN_IN_UNFINISHED }]);
  });

  it('goes on to checkout once the player is signed in', async () => {
    const calls = stubServer({ success: true, data: { signedIn: true, id: 'u1' } });
    const result = await resumeCheckout('inkfish');
    expect(result.error).toBeUndefined();
    expect(calls).toEqual(['/api/me', '/api/checkout']);
    expect(tracked).toEqual([{ game: 'inkfish', error: undefined }]);
  });

  it('says the network failed when it cannot tell who is signed in', async () => {
    stubServer({}, false);
    const result = await resumeCheckout('inkfish');
    expect(result.error).toMatch(/network/i);
  });
});
