import { describe, expect, it, vi } from 'vitest';
import { REPONLY_PROJECT_KEY, requestIdentity, supportProfile } from '../src/lib/support';

const USER = { userId: '65f0c0ffee0000000000aa01', email: 'fish@example.com', name: 'Fish' };

describe('supportProfile', () => {
  it('a player with no purchases is on the free plan', () => {
    expect(supportProfile(USER, [])).toEqual({ id: USER.userId, email: USER.email, name: USER.name, plan: 'Free', paying: false });
  });

  it('counts bought games', () => {
    expect(supportProfile(USER, ['inkfish'])).toMatchObject({ plan: '1 game', paying: true });
    expect(supportProfile(USER, ['inkfish', 'inksnake'])).toMatchObject({ plan: '2 games', paying: true });
  });

  it('names the All Games Pass', () => {
    expect(supportProfile(USER, ['all', 'inkfish'])).toMatchObject({ plan: 'All Games Pass', paying: true });
  });

  it('leaves out an empty name', () => {
    expect(supportProfile({ ...USER, name: '' }, [])).not.toHaveProperty('name');
  });
});

describe('requestIdentity', () => {
  const profile = supportProfile(USER, ['inkfish']);

  it('sends the user with the secret and returns the token', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ data: { identityToken: 'tok', expiresAt: '2026-12-11T10:15:00Z', expiresIn: 900 } })));
    await expect(requestIdentity(profile, 'sk_secret', fetchFn)).resolves.toEqual({ identityToken: 'tok', expiresIn: 900 });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://reponly.com/api/v1/identify');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk_secret');
    expect(JSON.parse(init.body as string)).toEqual({ projectKey: REPONLY_PROJECT_KEY, user: profile });
  });

  it('throws when Reponly refuses', async () => {
    const fetchFn = vi.fn(async () => new Response('nope', { status: 401 }));
    await expect(requestIdentity(profile, 'bad', fetchFn)).rejects.toThrow(/401/);
  });

  it('throws on an answer without a token', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ data: {} })));
    await expect(requestIdentity(profile, 'sk', fetchFn)).rejects.toThrow(/token/);
  });
});
