/** dev/contact.html: every frozen InkFish daily with its dials, the bot's numbers and a 20 s screenshot, for the owner's veto. */
import { EVENTS } from '@16bitink/game-sdk';
import { DAILY_MONTHS } from '../content/daily/index';
import type { DayPlan } from '../src/gen/plan';
import { dialsOf } from '../src/gen/plan';
import { feltAlike, type Feel } from '../src/gen/tune';
import { auditDays } from '../src/gen/variety';
import { EVENT_FISH_NAMES, RULE_INFO } from '../src/levels/dailyRules';
import { ITEM_INFO } from '../src/levels/items';
import { SPECIES_INFO, type SpeciesInfo } from '../src/levels/species';
import { goalText } from '../src/levels/twists';
import type { LevelDef } from '../src/levels/types';
import { PLAYER_FISH_NAMES, zoneInfo } from '../src/levels/zones';

interface Entry {
  readonly date: string;
  readonly plan: DayPlan;
  readonly cast: readonly string[];
  readonly level: LevelDef;
  readonly bot: { readonly wins: number; readonly times: readonly number[]; readonly mean: number; readonly causes: readonly string[] };
  readonly feel: Feel;
  readonly band: readonly [number, number];
  readonly ok: boolean;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SCALE_MAX = 160;
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const pct = (v: number): string => `${Math.round((v / SCALE_MAX) * 100)}%`;

function chips(level: LevelDef): string {
  return level.spawns.map((s) => {
    const info = SPECIES_INFO[s.species] as SpeciesInfo;
    const cls = info.hunter ? 'hunter' : info.spiky ? 'spiky' : '';
    return `<span class="chip ${cls}" title="${s.size[0]}–${s.size[1]}">${esc(info.name)}</span>`;
  }).join('');
}

function card(e: Entry, alike: boolean, broken: readonly string[]): HTMLElement {
  const l = e.level;
  const p = e.plan;
  const rule = RULE_INFO[p.rule];
  const div = document.createElement('div');
  div.className = `day${p.event ? ' event' : ''}${e.ok ? '' : ' failed'}${alike ? ' alike' : ''}${broken.length ? ' broken' : ''}`;
  const fish = p.skin ? `${EVENT_FISH_NAMES[p.skin]} (plays as the ${PLAYER_FISH_NAMES[p.player]})` : `${PLAYER_FISH_NAMES[p.player]}${p.guest ? '*' : ''}`;
  const items = l.items.map((i) => `<span class="chip ${ITEM_INFO[i].good ? 'good' : 'bad'}">${esc(ITEM_INFO[i].name)}</span>`).join('') || 'none';
  const [lo, hi] = e.band;
  div.innerHTML = `<img src="./contact/shots/${e.date}.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
    + `<b>${e.date} ${DAYS[p.weekday]}${p.event ? ` · ${esc(EVENTS[p.event].name)}` : ''}</b>`
    + `<b>${esc(l.name)}</b>`
    + `${esc(zoneInfo(l.chapter).name)} (ch ${l.chapter}) · ${esc(fish)}<br>`
    + `<span class="kind-${rule.kind}">${esc(rule.line)} <i>(${rule.kind})</i></span><br>`
    + `goal: ${esc(goalText(l))}<br>`
    + `cast ${chips(l)}<br>`
    + `events ${(l.events ?? []).join(', ') || 'none'}${l.eventGap ? ` every ${l.eventGap[0]}–${l.eventGap[1]} s` : ''} · items ${items}<br>`
    + `<div class="band" title="band ${lo}–${hi} s"><i style="left:${pct(lo)};width:${pct(hi - lo)}"></i><s style="left:${pct(Math.min(e.bot.mean, SCALE_MAX))}"></s></div>`
    + `<span class="${e.ok ? '' : 'miss'}">bot ${e.bot.wins}/3: ${e.bot.times.map((t) => `${Math.round(t)}s`).join(', ')} (mean ${Math.round(e.bot.mean)}s, band ${lo}–${hi})${e.bot.causes.length ? ` · lost: ${e.bot.causes.join(', ')}` : ''}</span><br>`
    + `par ${l.parTime}s${l.modifiers.timeLimit ? ` · clock ${l.modifiers.timeLimit}s` : ''} · goal ${l.tiers[l.tiers.length - 1]} pts<br>`
    + `<span class="${alike ? 'flag' : ''}">feel: flee ${Math.round(e.feel.flee * 100)}% · ${e.feel.mealsPerMin} meals/min · stage 1 at ${e.feel.stage1 ?? '–'}s · ${e.feel.hitsPerRun} lives lost/run</span>`
    + (broken.length ? `<br><span class="miss">${broken.map(esc).join('<br>')}</span>` : '')
    + `<br>tomorrow: ${l.daily?.tomorrow ? `${l.daily.tomorrow.zone}, ${l.daily.tomorrow.skin ?? l.daily.tomorrow.player}, ${l.daily.tomorrow.rule}` : '—'}`;
  return div;
}

const entries = DAILY_MONTHS.flatMap((m) => Object.values((m as { days: Record<string, Entry> }).days)).sort((a, b) => a.date.localeCompare(b.date));
const broken = auditDays(entries.map((e) => dialsOf(e.plan, e.cast)));
const sheet = document.getElementById('sheet');
const summary = document.getElementById('summary');
if (summary) {
  const failed = entries.filter((e) => !e.ok).map((e) => e.date);
  const flags = entries.filter((e, i) => i > 0 && feltAlike(entries[i - 1]!.feel, e.feel)).map((e) => e.date);
  summary.textContent = `${entries.length} days · failed: ${failed.join(', ') || 'none'} · felt like the day before: ${flags.join(', ') || 'none'} · variety hard-rule breaks: ${broken.length ? broken.join('; ') : 'none'}`;
}
// A row per week, Monday first.
let row: HTMLElement | null = null;
entries.forEach((e, i) => {
  if (!row || e.plan.weekday === 1) {
    row = document.createElement('div');
    row.className = 'week';
    const pad = (e.plan.weekday + 6) % 7;
    for (let k = 0; k < pad && i === 0; k++) row.append(document.createElement('div'));
    sheet?.append(row);
  }
  const alike = i > 0 && feltAlike(entries[i - 1]!.feel, e.feel);
  row.append(card(e, alike, broken.filter((b) => b.includes(e.date))));
});
