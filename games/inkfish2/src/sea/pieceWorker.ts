/** Shapes the rock ahead of you beside the game, so no frame has to wait for it. */
import type { Terrain } from '../levels/types';
import { parcels, shapePiece, type PieceShape } from './piece';

export interface PieceAsk { readonly id: number; readonly sea: Terrain; readonly piece: number; readonly open: readonly number[] }
export interface PieceReply { readonly id: number; readonly shape: PieceShape }

const here = self as unknown as { onmessage: ((e: MessageEvent<PieceAsk>) => void) | null; postMessage(m: PieceReply, give: Transferable[]): void };
here.onmessage = ({ data: { id, sea, piece, open } }) => {
  const shape = shapePiece(sea, piece, open);
  here.postMessage({ id, shape }, parcels(shape));
};
