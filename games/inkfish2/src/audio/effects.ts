/** All short sounds in one file of their own, fetched after the game has started. They travel inside the script, like the models. */
export const EFFECTS = Object.fromEntries(
  Object.entries(import.meta.glob('./sfx/*.mp3', { eager: true, query: '?url&inline', import: 'default' }) as Record<string, string>).map(([path, url]) => [path.split('/').pop()!.split('.')[0]!, url]),
);
