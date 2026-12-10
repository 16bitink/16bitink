/** A stretch of the video: its time window and how to draw a frame of it. */
export interface Scene {
  readonly from: number;
  readonly to: number;
  readonly draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}
