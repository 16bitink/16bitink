import { MARKER_CHARS, SOCKET_LADDER_CHAR, SOCKET_SIDE_CHAR, TILE_CHARS } from './legend';
import type { Chunk, Marker, ParsedChunk, Side, Socket } from './types';

const EDGE_OK = new Set(['#', 'x', SOCKET_SIDE_CHAR, SOCKET_LADDER_CHAR]);

/** Reads a chunk's size, sockets and markers; throws on a malformed chunk (tests run every chunk). */
export function parseChunk(chunk: Chunk): ParsedChunk {
  const h = chunk.rows.length;
  const w = chunk.rows[0]?.length ?? 0;
  if (h < 5 || w < 5) throw new Error(`${chunk.id}: too small`);
  chunk.rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${chunk.id}: row ${y} is ${row.length} wide, not ${w}`);
    [...row].forEach((ch, x) => {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      if (edge && !EDGE_OK.has(ch)) throw new Error(`${chunk.id}: '${ch}' on the edge at ${x},${y}`);
      if (!edge && TILE_CHARS[ch] === undefined && MARKER_CHARS[ch] === undefined) throw new Error(`${chunk.id}: unknown '${ch}' at ${x},${y}`);
    });
  });
  const col = (x: number): string => chunk.rows.map((r) => r[x]).join('');
  const sockets = [
    ...runs(col(0), 'L', SOCKET_SIDE_CHAR),
    ...runs(col(w - 1), 'R', SOCKET_SIDE_CHAR),
    ...runs(chunk.rows[0]!, 'T', SOCKET_LADDER_CHAR),
    ...runs(chunk.rows[h - 1]!, 'B', SOCKET_LADDER_CHAR),
  ];
  const markers: Marker[] = [];
  chunk.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const kind = MARKER_CHARS[ch];
      if (kind) markers.push({ kind, x, y, tier: /[1-3]/.test(ch) ? Number(ch) : kind === 'elite' ? 2 : 0 });
    }),
  );
  return { ...chunk, w, h, sockets, markers };
}

function runs(line: string, side: Side, ch: string): Socket[] {
  const out: Socket[] = [];
  let start = -1;
  for (let i = 0; i <= line.length; i++) {
    const on = line[i] === ch;
    if (on && start < 0) start = i;
    if (!on && start >= 0) {
      out.push({ side, pos: start, len: i - start });
      start = -1;
    }
  }
  return out;
}
