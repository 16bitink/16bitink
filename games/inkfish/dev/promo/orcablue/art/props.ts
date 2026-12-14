import boatUrl from './cut/boat.png?url';
import scientistUrl from './cut/scientist.png?url';

/**
 * The painted people and their boat: cut-outs (art/cut.py) from one generated
 * sheet (art/raw/boat-a.png, gpt-image-2.5-sunburst): a small white research
 * boat side on, bow left, with a scientist raising a telephoto camera and a
 * bearded one pointing; and the same scientist from the waist up, the camera
 * lowered, amazed (her cut-out ends at the waist, so it is always drawn in a
 * cut-in frame that hides that edge).
 */
export interface Props {
  readonly boat: HTMLImageElement;
  readonly scientist: HTMLImageElement;
}

/** Cut-out px: the boat's waterline (the hull's bottom edge), as a fraction of its height. */
export const BOAT_WATERLINE = 0.955;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadProps(): Promise<Props> {
  const [boat, scientist] = await Promise.all([loadImage(boatUrl), loadImage(scientistUrl)]);
  return { boat, scientist };
}
