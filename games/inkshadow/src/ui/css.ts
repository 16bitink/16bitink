import { PHONE_MEDIA, TEXT_MIN, TOUCH } from '@16bitink/game-sdk';

const CSS = `
.is-root { position: absolute; inset: 0; pointer-events: none; font: ${TEXT_MIN.body}px/1.35 Georgia, 'Times New Roman', serif; color: #1b1712; user-select: none; -webkit-user-select: none; }
.is-root * { box-sizing: border-box; }
.is-btn { pointer-events: auto; min-height: ${TOUCH.min}px; min-width: ${TOUCH.min}px; padding: 8px 18px; border: 2px solid #1b1712; border-radius: 6px; background: #faf6ec; color: #1b1712; font: inherit; cursor: pointer; box-shadow: 2px 2px 0 #1b1712; }
.is-btn:hover { background: #fff; }
.is-btn.is-primary { background: #1b1712; color: #faf6ec; }
.is-btn.is-small { font-size: ${TEXT_MIN.small}px; padding: 4px 10px; }
.is-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(20,16,12,.55); pointer-events: auto; padding: 12px; }
.is-card { background: #ece4d2; border: 3px solid #1b1712; border-radius: 10px; padding: 20px 24px; max-width: 640px; width: 100%; max-height: 100%; overflow: auto; box-shadow: 6px 6px 0 rgba(0,0,0,.35); }
.is-card h1 { margin: 0 0 4px; font-size: 40px; letter-spacing: 1px; }
.is-card h2 { margin: 0 0 10px; font-size: 24px; }
.is-card p { margin: 6px 0; }
.is-row { display: flex; gap: ${TOUCH.gap}px; flex-wrap: wrap; margin-top: 14px; }
.is-sub { color: #5a4e40; font-size: ${TEXT_MIN.small}px; }
.is-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.is-cols ul { margin: 4px 0; padding-left: 18px; }
.is-kept li { color: #2f5d2a; }
.is-lost li { color: #7a2a1f; }
.is-slots { display: flex; gap: 8px; margin: 10px 0; flex-wrap: wrap; }
.is-slot { min-width: 96px; }
.is-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.is-tabs .is-on { background: #1b1712; color: #faf6ec; }
.is-locked { opacity: .5; font-style: italic; }
.is-hud-tl { position: absolute; left: 10px; top: 10px; display: grid; gap: 4px; min-width: 180px; }
.is-bar { height: 12px; border: 2px solid #1b1712; background: #2a241e; border-radius: 3px; overflow: hidden; }
.is-bar > div { height: 100%; }
.is-hp > div { background: #c8463a; }
.is-mana > div { background: #4a78c8; }
.is-lvl { color: #faf6ec; font-size: ${TEXT_MIN.small}px; text-shadow: 1px 1px 0 #000; }
.is-hud-tr { position: absolute; right: 10px; top: 10px; display: flex; gap: 8px; }
.is-hud-bottom { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); display: flex; gap: 6px; align-items: end; }
.is-skill { pointer-events: auto; position: relative; width: 56px; height: 56px; border: 2px solid #1b1712; border-radius: 6px; background: #faf6ec; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: ${TEXT_MIN.small}px; overflow: hidden; }
.is-skill .is-cost { font-size: 12px; color: #4a78c8; }
.is-skill .is-key { position: absolute; left: 3px; top: 1px; font-size: 11px; color: #5a4e40; }
.is-skill .is-cd { position: absolute; left: 0; bottom: 0; width: 100%; background: rgba(27,23,18,.55); }
.is-skill.is-empty { opacity: .45; }
.is-skill.is-glow { box-shadow: 0 0 12px 4px #9b59d0; border-color: #9b59d0; }
.is-toasts { position: absolute; left: 50%; top: 56px; transform: translateX(-50%); display: grid; gap: 6px; justify-items: center; }
.is-toast { background: rgba(236,228,210,.95); border: 2px solid #1b1712; border-radius: 6px; padding: 4px 12px; font-size: ${TEXT_MIN.small}px; }
.is-dialog { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); width: min(640px, 94%); pointer-events: auto; display: flex; gap: 12px; background: #ece4d2; border: 3px solid #1b1712; border-radius: 10px; padding: 14px; }
.is-portrait { flex: 0 0 64px; height: 64px; border-radius: 50%; border: 2px solid #1b1712; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: bold; }
.is-touch { position: absolute; inset: 0; pointer-events: none; display: none; }
.is-stick { position: absolute; left: 16px; bottom: 16px; width: 132px; height: 132px; border-radius: 50%; border: 2px solid rgba(250,246,236,.6); background: rgba(27,23,18,.25); pointer-events: auto; touch-action: none; }
.is-knob { position: absolute; left: 44px; top: 44px; width: 44px; height: 44px; border-radius: 50%; background: rgba(250,246,236,.8); }
.is-tbtn { position: absolute; pointer-events: auto; touch-action: none; border-radius: 50%; border: 2px solid #1b1712; background: rgba(250,246,236,.85); font: bold ${TEXT_MIN.small}px Georgia, serif; display: flex; align-items: center; justify-content: center; }
.is-tbtn.is-big { width: 60px; height: 60px; }
.is-tbtn.is-mid { width: ${TOUCH.min + 4}px; height: ${TOUCH.min + 4}px; }
@media ${PHONE_MEDIA} {
  .is-touch { display: block; }
  .is-hud-bottom { display: none; }
  .is-card h1 { font-size: 30px; }
}
`;

export function injectCss(): HTMLStyleElement {
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
  return s;
}
