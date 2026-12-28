/** Which clip says which line of the story, and how long it takes. The clips are in src/audio/voice, cut by dev/audio/voices.py. */
import { VOICE_TIMES } from './voiceTimes';
import { LAST_WORDS, TELLERS, type Teller } from './tale';

/** Every line one of them says, in the order it was spoken. The first line after a giant is awake is the same as before. */
export const spokenBy = ({ id, says }: Teller): readonly (readonly [clip: string, text: string])[] => [
  ...says.hello.map((s, i) => [`${id}-hello-${i}`, s] as const), [`${id}-small`, says.small], [`${id}-waits`, says.waits], [`${id}-early`, says.early],
  ...says.thanks.map((s, i) => [`${id}-thanks-${i}`, s] as const), ...says.giant.map((s, i) => [`${id}-giant-${i}`, s] as const), [`${id}-awake`, says.awake[1]!], [`${id}-after`, says.after], [`${id}-knows`, says.knows],
];
const CLIPS = new Map([...TELLERS.flatMap(spokenBy), ...LAST_WORDS.map((s, i) => [`sleeper-${i}`, s] as const)].map(([clip, text]) => [text, clip]));
export const clipOf = (text: string): string | undefined => CLIPS.get(text);
/** Seconds the line takes to say, or 0 when nobody does. */
export const timeOf = (text: string): number => VOICE_TIMES[clipOf(text) ?? ''] ?? 0;
