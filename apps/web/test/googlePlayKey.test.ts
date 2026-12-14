import { describe, expect, it } from 'vitest';
import { parseServiceAccount } from '../src/lib/googlePlay';

const KEY = {
  type: 'service_account',
  client_email: 'play-purchases@example.iam.gserviceaccount.com',
  private_key: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n',
};
const JSON_KEY = JSON.stringify(KEY);

describe('parseServiceAccount', () => {
  it('reads the JSON key as is', () => {
    expect(parseServiceAccount(JSON_KEY)).toEqual({ client_email: KEY.client_email, private_key: KEY.private_key });
  });

  it('reads it base64-encoded (DigitalOcean refuses braces in a setting)', () => {
    const b64 = Buffer.from(JSON_KEY).toString('base64');
    expect(parseServiceAccount(b64)).toEqual({ client_email: KEY.client_email, private_key: KEY.private_key });
    expect(parseServiceAccount(`  ${b64}\n`).client_email).toBe(KEY.client_email);
  });

  it('refuses anything else', () => {
    expect(() => parseServiceAccount('not a key')).toThrow(/not a service account key/);
    expect(() => parseServiceAccount('{"client_email":"x"}')).toThrow(/needs client_email and private_key/);
  });
});
