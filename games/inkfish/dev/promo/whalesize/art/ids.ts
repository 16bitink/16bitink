/** Every cetacean the video draws: the thirteen steps, then Perucetus (a dashed ghost only, in the twist). */
export type WhaleId =
  | 'vaquita' | 'porpoise' | 'bottlenose' | 'beluga' | 'narwhal' | 'pilot' | 'orca' | 'gray' | 'humpback' | 'sperm' | 'bowhead' | 'fin' | 'blue'
  | 'perucetus';

export const WHALE_IDS: readonly WhaleId[] = [
  'vaquita', 'porpoise', 'bottlenose', 'beluga', 'narwhal', 'pilot', 'orca', 'gray', 'humpback', 'sperm', 'bowhead', 'fin', 'blue', 'perucetus',
];
