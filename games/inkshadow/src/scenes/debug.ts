import { TILE, px } from '../sim/constants';
import { chanceParts } from '../sim/shadows';
import type { World } from '../sim/state';
import type { Renderer } from './renderer';

/** F1 overlay: hitboxes, room ids and the binding formula parts on every pool. */
export function drawDebug(r: Renderer, w: World): void {
  for (const room of w.layout.rooms) {
    r.frame('debug', room.x * TILE, room.y * TILE, room.w * TILE, room.h * TILE, 0x00c0ff, 0.6);
    r.label(`room${room.id}`, `${room.id} ${room.kind}${room.main ? '' : ' (branch)'}`, room.x * TILE + px(30), room.y * TILE + px(12), '#00c0ff');
  }
  const b = w.flint.body;
  r.frame('debug', b.x, b.y, b.w, b.h, 0x00ff66);
  for (const f of w.foes) if (f.hp > 0) r.frame('debug', f.body.x, f.body.y, f.body.w, f.body.h, f.ally ? 0x9b59d0 : 0xff3355);
  for (const h of w.hits) r.frame('debug', h.x, h.y, h.w, h.h, 0xffcc00);
  for (const p of w.pools) {
    const c = chanceParts(w.profile.shadowSkill, p.power, p.shadowKill, w.profile.shadowBook[p.species]?.binds ?? 0);
    const text = `50 +10x(${Math.floor(w.profile.shadowSkill)}-${p.power}) +${c.shadowKill} +${c.book} = ${Math.round(c.total)}%`;
    r.label(`dbg${p.id}`, text, p.x, p.y - px(16), '#ffcc00');
  }
  r.label('dbgFlint', `room ${w.room} t ${w.time.toFixed(1)} skill ${w.profile.shadowSkill.toFixed(1)}`, b.x + b.w / 2, b.y - px(10), '#00ff66');
}
