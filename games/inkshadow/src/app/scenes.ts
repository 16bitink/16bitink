/** Scene dialogs (short, skippable, seen once). Placeholder portraits until the art lands. */
export interface SceneLine {
  readonly who: 'flint' | 'moss' | 'narrator';
  readonly text: string;
}

export const SPEAKERS = {
  flint: { name: 'Flint', colour: '#faf6ec', letter: 'F' },
  moss: { name: 'Moss', colour: '#9c7a55', letter: 'M' },
  narrator: { name: '', colour: '#1b1712', letter: '·' },
} as const;

export const SCENES: Readonly<Record<string, readonly SceneLine[]>> = {
  wake: [
    { who: 'flint', text: 'The door… again?' },
    { who: 'flint', text: 'I fell. I know I fell. And yet here I am, and the cellar beyond is not the one I walked.' },
    { who: 'narrator', text: 'Your body starts over. What you learned stays.' },
  ],
  mossFirst: [
    { who: 'moss', text: 'Oh. You again. No, you don’t remember me. Nobody does.' },
    { who: 'moss', text: 'Twenty years. Everyone goes back to the door.' },
    { who: 'moss', text: 'Here: a little light. It shows what the dark is hiding. Glow, we called it at school.' },
  ],
  firstBind: [
    { who: 'narrator', text: 'The ink on the floor stands up and looks at you.' },
    { who: 'flint', text: 'It… listens to me?' },
    { who: 'narrator', text: 'A bound shadow fights beside you. It keeps its own level for this loop.' },
  ],
  chapterEnd: [
    { who: 'moss', text: 'So it’s true. You beat the Warden, and you still woke at the door.' },
    { who: 'moss', text: 'The loop is real, Flint. And it doesn’t end in the Cellars.' },
    { who: 'narrator', text: 'Below Gnash’s arena, a stair winds down into the dark. It is closed.' },
  ],
};
