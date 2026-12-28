/** Asks the worker for pieces. Where a page allows no workers, they are made here, and a frame waits for each. */
import type { Terrain } from '../levels/types';
import { shapePiece, type PieceShape } from './piece';
import type { PieceAsk, PieceReply } from './pieceWorker';

export interface Shaper { ask(piece: number, open: readonly number[]): Promise<PieceShape>; dispose(): void }

export function makeShaper(sea: Terrain): Shaper {
  const waiting = new Map<number, { readonly ask: PieceAsk; done(shape: PieceShape): void }>();
  let next = 0;
  let worker: Worker | undefined;
  const byHand = (): void => {
    worker?.terminate();
    worker = undefined;
    for (const [id, { ask, done }] of [...waiting]) {
      waiting.delete(id);
      done(shapePiece(ask.sea, ask.piece, ask.open));
    }
  };
  try {
    worker = new Worker(new URL('./pieceWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<PieceReply>) => {
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      job?.done(data.shape);
    };
    worker.onerror = (e) => {
      console.warn('[inkfish2] the sea is shaped without a worker', e.message);
      byHand();
    };
  } catch (err) {
    console.warn('[inkfish2] no workers here', err);
  }
  return {
    ask: (piece, open) => new Promise((done) => {
      const ask: PieceAsk = { id: next++, sea, piece, open };
      waiting.set(ask.id, { ask, done });
      if (worker) worker.postMessage(ask);
      else byHand();
    }),
    dispose() {
      worker?.terminate();
      worker = undefined;
      waiting.clear();
    },
  };
}
