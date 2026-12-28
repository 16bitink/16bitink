/**
 * Invitations to play together, counted the same way in every game (the K factor: how many new
 * players each player brings). Every time a player sends a link, it gets a random id of its own
 * after the #, next to whatever the game puts there: `/play/inkfish2#room=ABCDE&invite=k3J9…`.
 * The site sees the id when the link is opened; the game reports `invite_send` and `invite_join`.
 */
export const INVITE_PARAM = 'invite';

/** How a link was sent: the phone's own share sheet, or copied. */
export const INVITE_WAYS = ['share', 'copy'] as const;
export type InviteWay = (typeof INVITE_WAYS)[number];
/** How somebody came to a friend: with the link, or by typing a code. */
export const JOIN_WAYS = ['link', 'code'] as const;
export type JoinWay = (typeof JOIN_WAYS)[number];

const ID = /^[A-Za-z0-9_-]{8,64}$/;
const BYTES = 8;

/** A new id for one sent link: random, so it says nothing about who sent it. */
export const newInvite = (): string => Array.from(crypto.getRandomValues(new Uint8Array(BYTES)), (b) => b.toString(16).padStart(2, '0')).join('');

/** The invitation in the part of an address after the #, if there is a well-formed one. */
export function inviteIn(hash: string): string | undefined {
  const id = new URLSearchParams(hash.replace(/^#/, '')).get(INVITE_PARAM);
  return id && ID.test(id) ? id : undefined;
}
