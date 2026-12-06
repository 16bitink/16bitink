import type { GameHost } from '@16bitink/game-sdk';
import { hashString, mixSeed } from '../core/rng';
import { newProfile, nextProfileId, type Profile, type SaveData } from '../core/save';
import { stopSpeaking } from '../core/speech';
import type { ChapterDef, JobDef } from '../core/types';
import { yearDef } from '../curricula/england-2014/curriculum';
import { newSkillState } from '../engine/mastery';
import { DAY_MS } from '../engine/spacing';
import { giftDue } from '../engine/world';
import { clear, el, makeUi } from '../ui/dom';
import { injectStyles } from '../ui/styles';
import type { AppCtx, ScreenName, Session } from './context';
import { renderJob } from './jobScreen';
import { renderMap } from './mapScreen';
import { renderProfiles } from './profilesScreen';
import { renderSettings } from './settingsScreen';
import { renderTown } from './townScreen';
import { Store } from './store';

/** The flow: profiles → town → job (watch, try, play, done) → town; the map and settings from the town. */
export class App {
  private readonly root: HTMLElement;
  private readonly style: HTMLStyleElement;
  private readonly store: Store;
  private screen: { name: ScreenName | 'job'; cleanup?: () => void } = { name: 'profiles' };
  private session: Session = { newToday: [], gift: false, justBuilt: null, greeted: false };

  constructor(private readonly parent: HTMLElement, private readonly host: GameHost) {
    this.style = injectStyles(document);
    this.root = el('div', 'inkmath');
    parent.append(this.root);
    this.store = new Store(host.storage, host.progress, () => this.show(this.screen.name === 'job' ? 'town' : this.screen.name));
    host.loading?.progress(0.5);
    const active = this.profile();
    if (active) this.openProfile(active);
    else this.show('profiles');
    host.loading?.ready();
    void this.store.pull();
  }

  private profile(): Profile | null {
    const s = this.store.save;
    return s.profiles.find((p) => p.id === s.active) ?? null;
  }

  private ctx(): AppCtx {
    const profile = this.profile();
    const ui = makeUi(profile?.band ?? 'r3', profile?.locale ?? 'en-GB', profile?.readToMe ?? false);
    const store = this.store;
    const self = this;
    return {
      root: this.root,
      host: this.host,
      ui,
      get save() {
        return store.save;
      },
      get profile() {
        return self.profile();
      },
      year: profile ? yearDef(profile.year) : undefined,
      now: () => Date.now(),
      allOpen: this.host.allLevelsOpen === true,
      session: this.session,
      setProfile: (p) => this.setProfile(p),
      setSave: (s) => this.store.write(s),
      go: (name) => (name === 'town' && this.screen.name === 'profiles' && this.profile() ? this.openProfile(this.profile()!) : this.show(name)),
      startJob: (job, chapter) => this.startJob(job, chapter),
    };
  }

  setProfile(p: Profile): void {
    const s = this.store.save;
    const profiles = s.profiles.some((x) => x.id === p.id) ? s.profiles.map((x) => (x.id === p.id ? p : x)) : [...s.profiles, p];
    this.store.write({ ...s, profiles, active: p.id });
  }

  /** Choosing a profile starts a session: a gift bottle after a break, then the town. */
  openProfile(p: Profile): void {
    const now = Date.now();
    this.session = { newToday: [], gift: giftDue(p.lastPlayed, now), justBuilt: null, greeted: false };
    this.setProfile({ ...p, lastPlayed: now });
    this.show('town');
  }

  show(name: ScreenName): void {
    this.screen.cleanup?.();
    stopSpeaking();
    clear(this.root);
    const ctx = this.ctx();
    const render = { profiles: renderProfiles, town: renderTown, map: renderMap, settings: renderSettings }[name];
    this.screen = { name, cleanup: render(ctx) };
    (window as unknown as { __ready?: boolean }).__ready = true;
  }

  startJob(job: JobDef, chapter: ChapterDef): void {
    const p = this.profile();
    if (!p) return;
    this.screen.cleanup?.();
    stopSpeaking();
    clear(this.root);
    const seed = mixSeed(p.seed, hashString(job.id), p.jobs[job.id]?.done ?? 0, Math.floor(Date.now() / 1000));
    this.screen = { name: 'job', cleanup: renderJob(this.ctx(), job, chapter, seed) };
  }

  destroy(): void {
    this.store.flush();
    this.screen.cleanup?.();
    stopSpeaking();
    this.root.remove();
    this.style.remove();
  }

  // ---- dev helpers (dev/main.ts, screenshots) ----
  debug = {
    /** A Year 3 player with some progress: 'new', 'mid' (four chapter 1 jobs done), 'all' (both chapters done). */
    demo: (progress: 'new' | 'mid' | 'all'): void => {
      const now = Date.now();
      const save: SaveData = this.store.save;
      let p = newProfile({ id: nextProfileId(save), nickname: 'Sam', animal: 'ziggy', year: 3, now });
      const y3 = yearDef(3)!;
      const jobs = progress === 'new' ? [] : progress === 'mid' ? y3.chapters[0]!.jobs.slice(0, 4) : y3.chapters.flatMap((c) => [...c.jobs, c.finale]);
      for (const j of jobs) {
        p = {
          ...p,
          jobs: { ...p.jobs, [j.id]: { done: 1, watched: true } },
          town: { ...p.town, built: j.reward.build ? [...p.town.built, j.reward.build] : p.town.built, shells: p.town.shells + (j.reward.materials ?? 0) },
          residents: j.reward.resident ? [...p.residents, j.reward.resident] : p.residents,
          tools: j.reward.tool ? [...p.tools, j.reward.tool] : p.tools,
        };
      }
      // Skills practised in those jobs: a mix of growing, strong and gold corals.
      const practised = [...new Set(jobs.flatMap((j) => j.skills))];
      const skills = Object.fromEntries(
        practised.map((id, i) => {
          const stage = ([1, 2, 3] as const)[i % 3]!;
          return [id, { ...newSkillState(stage + 1), seen: 20, right: 17, stage, reviews: stage === 3 ? 3 : 0, last: now - DAY_MS, due: stage >= 2 ? now + 3 * DAY_MS : null }];
        }),
      );
      this.setProfile({ ...p, skills, lastPlayed: now });
      this.session = { newToday: [], gift: false, justBuilt: null, greeted: true };
    },
    job: (id: string, phase: 'watch' | 'try' | 'play' = 'play'): void => {
      const p = this.profile();
      const y = p ? yearDef(p.year) : undefined;
      const found = y?.chapters.flatMap((c) => [...c.jobs, c.finale].map((j) => ({ c, j }))).find(({ j }) => j.id === id);
      if (!p || !found) return;
      const prog = phase === 'play' ? { done: Math.max(1, p.jobs[id]?.done ?? 0), watched: true } : { done: 0, watched: phase === 'try' };
      this.setProfile({ ...p, jobs: { ...p.jobs, [id]: prog } });
      this.startJob(found.j, found.c);
    },
    go: (name: ScreenName): void => this.show(name),
    gift: (): void => {
      this.session.gift = true;
      this.show('town');
    },
  };
}
