import { deskActs } from './deskActs';
import { div, Router } from './dom';
import { officeSections } from './officeParts';
import type { UiEnv } from './types';

const REDRAW_MS = 300;
const NEW_JOB = 'The Council has a job for you. Open the Office.';

/** The Office: prices, policies, Council commissions and company floats, open on any day and over any card. */
export class Office {
  private readonly el: HTMLElement;
  private opened = false;
  private drawn = '';
  private drawnAt = -Infinity;
  /** Offers the player has seen in the open Office, and those already announced by a toast. */
  private readonly seen = new Set<string>();
  private readonly told = new Set<string>();

  constructor(root: HTMLElement, private readonly env: () => UiEnv) {
    this.el = div(root, 'office paper');
    this.el.hidden = true;
    const router = new Router(this.el);
    const acts = deskActs(env, (cmd) => {
      this.env().acts.apply(cmd);
      this.draw(true);
    });
    router.add({ ...acts, ofx: () => this.close() });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  toggle(): void {
    if (this.opened) this.close(); else this.open();
  }

  open(): void {
    this.opened = true;
    this.el.hidden = false;
    this.env().world?.select(null);
    this.draw(true);
  }

  close(): void {
    this.opened = false;
    this.el.hidden = true;
  }

  /** New offers wait under a badge on the rail button, and say so once with a toast when no card is up. */
  fresh(): boolean {
    return this.offers().some((id) => !this.seen.has(id));
  }

  private offers(): string[] {
    return this.env().city.commissions.filter((c) => c.state === 'offered').map((c) => c.id);
  }

  update(nowMs: number): void {
    const env = this.env();
    if (this.opened) {
      for (const id of this.offers()) this.seen.add(id);
      if (nowMs - this.drawnAt > REDRAW_MS) this.draw(false, nowMs);
    }
    const news = this.offers().filter((id) => !this.seen.has(id) && !this.told.has(id));
    if (news.length && env.card === null && env.city.phase === 'day') {
      for (const id of news) this.told.add(id);
      env.acts.toast(NEW_JOB, 'sulo');
    }
  }

  private draw(force: boolean, nowMs = performance.now()): void {
    this.drawnAt = nowMs;
    const html = this.html();
    if (!force && html === this.drawn) return;
    this.drawn = html;
    const top = this.el.scrollTop;
    this.el.innerHTML = html;
    this.el.scrollTop = top;
  }

  private html(): string {
    const body = officeSections(this.env()).map((s) => s.html).join('');
    return `<button class="btn x" data-act="ofx" aria-label="Close the Office">x</button><h2>The Office</h2>${body.trim() ? body : '<p class="small dim">Nothing to set yet.</p>'}`;
  }
}
