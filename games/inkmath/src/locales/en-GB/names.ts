import type { ResidentId } from '../../core/types';

/** Residents' names: plain A-Z, easy to say, checked for slang in en-GB and en-US. */
export const RESIDENT_NAMES: Readonly<Record<ResidentId, string>> = {
  pearl: 'Pearl',
  mo: 'Mo',
  ziggy: 'Ziggy',
  bubbles: 'Bubbles',
  shelly: 'Shelly',
  sandy: 'Sandy',
};

export const HERO_NAME = 'Otto';
