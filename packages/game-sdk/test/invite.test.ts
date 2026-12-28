import { describe, expect, it } from 'vitest';
import { INVITE_PARAM, inviteIn, newInvite } from '../src/invite';

describe('invitations', () => {
  it('reads back the id of a link it made, beside the game\'s own part', () => {
    const id = newInvite();
    expect(inviteIn(`#room=ABCDE&${INVITE_PARAM}=${id}`)).toBe(id);
  });

  it('gives every sent link its own id', () => {
    expect(newInvite()).not.toBe(newInvite());
  });

  it.each(['', '#', '#room=ABCDE', '#invite=', '#invite=short', '#invite=<script>alert', `#invite=${'x'.repeat(65)}`])('finds none in %j', (hash) => {
    expect(inviteIn(hash)).toBeUndefined();
  });
});
