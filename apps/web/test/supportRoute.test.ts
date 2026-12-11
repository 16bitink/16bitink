import { beforeEach, describe, expect, it, vi } from 'vitest';

const currentUser = vi.fn();
const findPurchasesFor = vi.fn();
const optionalEnv = vi.fn();
const fetchMock = vi.fn();

vi.mock('../src/lib/env', () => ({ optionalEnv: (name: string) => optionalEnv(name) }));
vi.mock('../src/lib/owner', () => ({
  currentUser: (...a: unknown[]) => currentUser(...a),
  libraryOptions: () => ({ allowTestMode: false, allowPlayTests: false }),
}));
vi.mock('../src/lib/db', () => ({ db: async () => undefined }));
vi.mock('../src/lib/db/purchaseRepo', () => ({ findPurchasesFor: (...a: unknown[]) => findPurchasesFor(...a) }));

const { POST } = await import('../src/pages/api/support/identity');

const ORIGIN = 'https://16bit.ink';
const USER = { userId: '65f0c0ffee0000000000aa01', email: 'fish@example.com', name: 'Fish' };
const PAID = { game: 'inkfish', status: 'paid', livemode: true };

function call(origin = ORIGIN): Promise<Response> {
  const request = new Request(`${ORIGIN}/api/support/identity`, { method: 'POST', headers: { origin } });
  return POST({ request, url: new URL(request.url), cookies: {} } as never) as Promise<Response>;
}

describe('POST /api/support/identity', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    currentUser.mockReset().mockResolvedValue(USER);
    findPurchasesFor.mockReset().mockResolvedValue([PAID]);
    optionalEnv.mockReset().mockImplementation((name: string) => (name === 'REPONLY_SECRET' ? 'sk_secret' : undefined));
    fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ data: { identityToken: 'tok', expiresIn: 900 } })));
  });

  it('returns a token for the signed-in user, marked paying', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: { identityToken: 'tok', expiresIn: 900 } });
    const body = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
    expect(body.user).toMatchObject({ id: USER.userId, plan: '1 game', paying: true });
  });

  it('returns no token when nobody is signed in', async () => {
    currentUser.mockResolvedValue(null);
    expect(await (await call()).json()).toEqual({ success: true, data: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects other sites', async () => {
    expect((await call('https://evil.example')).status).toBe(403);
  });

  it('answers 503 when the secret is not set', async () => {
    optionalEnv.mockReturnValue(undefined);
    expect((await call()).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('still identifies when purchases cannot be read, as not paying', async () => {
    findPurchasesFor.mockRejectedValue(new Error('db down'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await call()).status).toBe(200);
    const body = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
    expect(body.user).toMatchObject({ plan: 'Free', paying: false });
  });

  it('answers 502 when Reponly fails', async () => {
    fetchMock.mockResolvedValue(new Response('down', { status: 500 }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await call()).status).toBe(502);
  });
});
