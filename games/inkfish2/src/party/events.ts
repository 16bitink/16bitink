/** Things that happen to the whole sea in the middle of a round. Nobody knows which come, or in what order. */
export type EventId = 'frenzy' | 'dark' | 'pearls' | 'hunt';
export interface SeaEvent { readonly id: EventId; readonly name: string; readonly text: string; readonly color: string }
/** They travel as their place in this list, so new ones go last. */
export const EVENTS: readonly SeaEvent[] = [
  { id: 'frenzy', name: 'Feeding frenzy', text: 'Feeding frenzy! Food counts double.', color: '#7dffb0' },
  { id: 'dark', name: 'Lights out', text: 'Lights out! No names, no friends on the map.', color: '#b9a6ff' },
  { id: 'pearls', name: 'Pearl rain', text: 'Pearl rain! Grab the golden pearls.', color: '#ffd98a' },
  { id: 'hunt', name: 'Hungry hunters', text: 'The hunters are hungry! They are fast and see far.', color: '#ff8a5a' },
];
export const eventOf = (id: EventId): SeaEvent => EVENTS.find((e) => e.id === id)!;

export const EVENT_LASTS = 18;
/** Seconds into the round, and how much later each may come. */
const STARTS = [35, 95, 155] as const;
const LATER = 14;
export interface Planned { readonly id: EventId; readonly at: number }
/** Three different ones for one round. */
export function planEvents(random: () => number): readonly Planned[] {
  const order = EVENTS.map((e) => [random(), e.id] as const).sort((a, b) => a[0] - b[0]);
  return STARTS.map((at, i) => ({ id: order[i]![1], at: at + random() * LATER }));
}
export const eventAt = (plan: readonly Planned[], time: number): Planned | undefined => plan.find((e) => time >= e.at && time < e.at + EVENT_LASTS);

export const FRENZY_WORTH = 2;
/** The small fish gather this far around one place. */
export const FRENZY_WIDE = 9;
export const RAIN = 5;
/** Hungry hunters are this much faster, and see this much further. */
export const HUNGRY = { speed: 1.6, sight: 1.8 } as const;
