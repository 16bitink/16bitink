import { CELL } from '../../sim/constants';
import type { Cell, Command, Pt, Quote } from '../../sim/types';
import { cellKey, cellPt } from './snap';
import type { Tool, ToolCtx } from './tool';

/**
 * Reserve land: tap or drag over the sand to paint road reserve (survey pegs and a chalk line), or start on reserve
 * to clear it. Free; nothing is built there until a road takes it. Touch: a drag pans the map, so taps paint.
 */
const MAX_CELLS = 400;

export class ReserveTool implements Tool {
  private cells: Cell[] = [];
  private on = true;
  private dragging = false;
  private quote: Quote | null = null;

  constructor(private readonly ctx: ToolCtx) {}

  private cellAt(p: Pt): Cell {
    const rows = this.ctx.city.def.map;
    const gx = Math.max(0, Math.min((rows[0]?.length ?? 1) - 1, Math.round(p.x / CELL)));
    const gy = Math.max(0, Math.min(rows.length - 1, Math.round(p.y / CELL)));
    return { gx, gy };
  }

  /** Every vertex from the last one painted to this one (a dragged line leaves no holes). */
  private add(at: Cell): void {
    const last = this.cells[this.cells.length - 1] ?? at;
    const steps = Math.max(1, Math.abs(at.gx - last.gx), Math.abs(at.gy - last.gy));
    for (let k = 0; k <= steps; k++) {
      const c = { gx: Math.round(last.gx + ((at.gx - last.gx) * k) / steps), gy: Math.round(last.gy + ((at.gy - last.gy) * k) / steps) };
      if (this.cells.length < MAX_CELLS && !this.cells.some((x) => cellKey(x) === cellKey(c))) this.cells.push(c);
    }
  }

  private begin(at: Cell): void {
    this.on = !(this.ctx.city.reserve?.has(cellKey(at)) ?? false);
    this.cells = [];
    this.add(at);
  }

  tap(p: Pt): void {
    const at = this.cellAt(p);
    if (this.cells.length === 0) this.begin(at); else this.add(at);
    this.propose(false);
  }

  dragStart(p: Pt): boolean {
    if (this.ctx.touch) return false;
    this.begin(this.cellAt(p));
    this.dragging = true;
    this.propose(true);
    return true;
  }

  drag(p: Pt): void {
    if (!this.dragging) return;
    this.add(this.cellAt(p));
    this.propose(true);
  }

  dragEnd(p: Pt): void {
    if (!this.dragging) return;
    this.add(this.cellAt(p));
    this.dragging = false;
    this.propose(false);
  }

  private command(): Command | null {
    return this.cells.length ? { t: 'reserve', cells: this.cells, on: this.on } : null;
  }

  private propose(dragging: boolean): void {
    const end = this.cells[this.cells.length - 1];
    this.quote = this.ctx.propose(this.command(), this.on ? 'Reserve land' : 'Clear the reserve', end ? cellPt(end) : { x: 0, y: 0 }, dragging);
  }

  cancel(): void {
    this.cells = [];
    this.dragging = false;
    this.quote = null;
    this.ctx.propose(null, '', { x: 0, y: 0 }, false);
  }

  built(_cmd: Command): void { this.cancel(); }

  draw(hover: Pt | null): void {
    if (this.cells.length) { this.ctx.ghosts.cells(this.cells, this.on, this.quote); return; }
    if (hover) this.ctx.ghosts.dot(cellPt(this.cellAt(hover)), false);
  }
}
