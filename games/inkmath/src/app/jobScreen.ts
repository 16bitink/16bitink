import { artNode } from '../art/manifest';
import { formatNumber, hasText } from '../core/text';
import type { ChapterDef, Given, Item, JobDef, TextRef } from '../core/types';
import { answer as answerRun, runProgress, startRun, watched, type Feedback, type JobRun } from '../engine/jobRun';
import { finishJob } from '../engine/progress';
import { newSkillsIn } from '../engine/scheduler';
import { PLAYS } from '../plays';
import type { PlayHandle } from '../plays/types';
import { thingKey } from '../town/catalog';
import { button, el, speaker } from '../ui/dom';
import type { AppCtx } from './context';

/**
 * A job on screen: the resident's story, then watch → try → play → done. A miss
 * shows the model, the right answer and one line of strategy; nothing is taken away.
 */
export function renderJob(ctx: AppCtx, job: JobDef, chapter: ChapterDef, seed: number): () => void {
  const { ui, root } = ctx;
  const profile = ctx.profile!;
  ctx.session.newToday = [...new Set([...ctx.session.newToday, ...newSkillsIn(job, profile.skills)])];
  let run: JobRun = startRun({ job, chapter, profile, now: ctx.now(), seed });
  let play: PlayHandle | null = null;

  const screen = el('div', 'screen job-screen');
  const col = el('div', 'col');
  screen.append(col);
  root.append(screen);

  const leave = (): void => {
    // Answers so far still count: the skills are saved, the job just isn't finished.
    const p = ctx.profile!;
    ctx.setProfile({ ...p, updated: ctx.now(), skills: { ...p.skills, ...run.skills } });
    ctx.go('town');
  };

  const answerText = (fb: Feedback): TextRef => {
    const a = fb.item.answer;
    switch (a.kind) {
      case 'words':
        return { key: 'run.answer-words', vars: { w: { words: a.value } } };
      case 'position':
        return { key: 'run.answer-place', vars: { a: a.value } };
      case 'ordering':
        return { key: 'run.answer-order', vars: { a: a.value.map((n) => formatNumber(n, ui.locale)).join(', ') } };
      case 'choice':
        return { key: 'run.answer', vars: { a: /^\d+$/.test(a.value) ? Number(a.value) : a.value } };
      case 'number':
        return { key: 'run.answer', vars: { a: a.value } };
    }
  };

  const header = (): HTMLElement => {
    const [doneN, total] = runProgress(run);
    const dots = el('div', 'pearls-progress', Array.from({ length: total }, (_, i) => el('i', i < doneN ? 'on' : '')));
    const portrait = artNode(job.resident === 'all' ? 'otto-cheer' : `resident-${job.resident}`);
    portrait.style.width = '44px';
    portrait.style.height = '44px';
    const head = el('div', 'bar', [button('icon', '✕', leave, { aria: ui.tx('ui.back') }), portrait, el('div', 'title', [ui.tx(job.title)])]);
    return el('div', '', [head, el('div', 'statusrow', [dots, el('div', 'phase', [ui.tx(phaseKey())])])]);
  };

  const phaseKey = (): string => (run.phase === 'watch' ? 'run.watch' : run.phase === 'try' ? 'run.try' : 'run.play');

  const showItem = (): void => {
    play?.destroy();
    col.replaceChildren();
    const item = run.item!;
    const demo = run.phase === 'watch';
    const story = run.log.length === 0 && run.phase !== 'play' ? el('p', 'small', [ui.tx(job.story)]) : null;
    const prompt = el('div', 'prompt', [speaker(ui, () => item.prompt), el('p', '', [ui.tx(item.prompt)])]);
    play = PLAYS[item.play]({ item, ui, demo, onAnswer: (g) => onAnswer(item, g) });
    const hint = run.phase === 'try' && !demo ? button('', ui.tx('ui.hint'), () => {
      hintLine.textContent = ui.tx(item.hint);
      ui.say(item.hint);
    }) : null;
    const hintLine = el('p', 'note');
    col.append(header(), ...(story ? [story] : []), prompt, ...(hint ? [el('div', 'row', [hint, hintLine])] : []), play.node);
    if (demo) {
      const next = button('primary', ui.tx('ui.next'), () => {
        run = watched(run);
        showItem();
      });
      col.append(el('div', 'row', [artNode('otto-point'), el('p', 'grow', [ui.tx(`watch.${item.play}`)])]), next);
      ui.say(`${ui.tx(job.story)} ${ui.tx(`watch.${item.play}`)}`, true);
    } else ui.say(story ? `${ui.tx(job.story)} ${ui.tx(item.prompt)}` : item.prompt, true);
  };

  const onAnswer = (item: Item, given: Given): void => {
    if (run.item !== item) return;
    const res = answerRun(run, given, ctx.now());
    run = res.run;
    const fb = res.feedback;
    play?.reveal(fb);
    const lines: string[] = fb.correct ? [ui.tx(fb.praise)] : [ui.tx('run.show'), ui.tx(answerText(fb)), ui.tx(fb.explain)];
    const claim = item.model.kind === 'column' ? item.model.claim : undefined;
    if (claim) {
      const truth = claim.op === '+' ? claim.a + claim.b : claim.a - claim.b;
      lines.push(ui.tx(truth === claim.result ? 'run.slip-right' : 'run.slip-wrong'));
    }
    const sheet = el('div', `feedback${fb.correct ? ' good' : ''}`);
    const next = button('primary', ui.tx('ui.next'), () => {
      sheet.remove();
      if (run.phase === 'done') showDone();
      else showItem();
    });
    const otto = artNode(fb.correct ? 'otto-happy' : 'otto-thinking', 'otto');
    sheet.append(el('div', 'inner', [el('div', 'row', [otto, el('div', 'grow', [el('div', 'head', [lines[0]!]), ...lines.slice(1).map((l) => el('p', '', [l]))])]), next]));
    screen.append(sheet);
    ui.say(lines.join(' '), true);
  };

  const showDone = (): void => {
    play?.destroy();
    play = null;
    const before = ctx.profile!;
    const after = finishJob(before, run, ctx.now());
    ctx.setProfile(after);
    const first = (before.jobs[job.id]?.done ?? 0) === 0;
    const r = job.reward;
    const lines: string[] = [];
    if (first && r.build) lines.push(ui.tx({ key: 'run.built', vars: { thing: { key: thingKey(r.build, hasText) } } }));
    const shells = after.town.shells - before.town.shells;
    if (shells > 0) lines.push(ui.tx({ key: 'run.shells', vars: { n: shells } }));
    if (first && r.tool) lines.push(ui.tx({ key: 'run.tool', vars: { tool: { key: `tool.${r.tool}` } } }));
    if (first && r.resident) lines.push(ui.tx({ key: 'run.moved-in', vars: { name: { key: `res.${r.resident}` } } }));
    if (first && r.freeBuild) lines.push(ui.tx('build.free'));
    if (first && r.build) ctx.session.justBuilt = r.build;
    col.replaceChildren(
      el('div', 'done-screen col', [
        el('h1', 'center', [ui.tx('run.done')]),
        artNode(first && r.build ? r.build : 'otto-cheer'),
        ...lines.map((l) => el('p', 'center', [l])),
        button('primary', ui.tx('ui.town'), () => ctx.go('town')),
      ]),
    );
    ui.say(`${ui.tx('run.done')} ${lines.join(' ')}`, true);
  };

  showItem();
  return () => play?.destroy();
}
