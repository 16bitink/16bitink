import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/env', () => ({ optionalEnv: () => undefined }));
vi.mock('../src/lib/db', () => ({ db: async () => undefined }));

const { POST } = await import('../src/pages/api/rooms/[...path]');
const ORIGIN = 'https://16bit.ink';

function call(path: string | undefined, body: string, { origin = ORIGIN, ip = '203.0.113.1' } = {}): Promise<Response> {
  const request = new Request(`${ORIGIN}/api/rooms${path ? `/${path}` : ''}`, {
    method: 'POST', headers: { origin, 'content-type': 'application/json', 'do-connecting-ip': ip }, body,
  });
  return POST({ request, params: { path }, clientAddress: '127.0.0.1' } as never) as Promise<Response>;
}

describe('POST /api/rooms', () => {
  it('opens a room, and another request finds it', async () => {
    const res = await call(undefined, '{}');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const { code } = (await res.json()) as { code: string };
    expect(code).toMatch(/^[A-Z2-9]{5}$/);
    expect((await call(`${code}/look`, '{}', { ip: '203.0.113.2' })).status).toBe(200);
    expect((await call('ZZZZZ/look', '{}')).status).toBe(404);
  });

  it('refuses other sites, broken JSON and long bodies', async () => {
    expect((await call(undefined, '{}', { origin: 'https://evil.example' })).status).toBe(403);
    expect((await call(undefined, '{')).status).toBe(400);
    expect((await call(undefined, JSON.stringify({ a: 'x'.repeat(20_001) }))).status).toBe(413);
  });

  it('counts requests by the visitor’s address, not the proxy’s', async () => {
    const many = await Promise.all(Array.from({ length: 12 }, () => call(undefined, '{}', { ip: '203.0.113.9' })));
    expect(many.some((r) => r.status === 429)).toBe(true);
    expect((await call(undefined, '{}', { ip: '203.0.113.10' })).status).toBe(200);
  });
});
