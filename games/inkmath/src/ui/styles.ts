/**
 * InkMath's styles, phone first (docs/mobile-playbook.md): targets ≥ 48 px,
 * number keys ≥ 56 px (64 here), text ≥ 16 px (body 18). Paper and ink colours
 * match the catalog; Andika is a font made for children learning to read.
 */
export const PAPER = '#f4eddc';
export const INK = '#1b1a1f';
export const SEA = '#2f7f8f';
export const CORAL = '#e0674f';
export const GOLD = '#d9a441';
export const FONT = "'Andika', 'Trebuchet MS', system-ui, sans-serif";

export const CSS = `
.inkmath { position: absolute; inset: 0; overflow: hidden; background: ${PAPER}; color: ${INK}; font-family: ${FONT}; font-size: 18px; line-height: 1.35;
  -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
.inkmath * { box-sizing: border-box; }
.inkmath .screen { position: absolute; inset: 0; display: flex; flex-direction: column; overflow-y: auto; overflow-x: hidden;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.inkmath .col { width: 100%; max-width: 760px; margin: 0 auto; padding: 12px 16px; display: flex; flex-direction: column; gap: 12px; flex: 1; }
.inkmath h1 { font-size: 30px; margin: 8px 0; }
.inkmath h2 { font-size: 24px; margin: 0; }
.inkmath p { margin: 0; }
.inkmath .small { font-size: 16px; opacity: .8; }
.inkmath .btn { font: inherit; font-size: 20px; font-weight: 700; min-height: 52px; min-width: 52px; padding: 8px 18px; border-radius: 16px;
  border: 2.5px solid ${INK}; background: #fffaf0; color: ${INK}; cursor: pointer; box-shadow: 0 3px 0 ${INK}; touch-action: manipulation; }
.inkmath .btn:active { transform: translateY(2px); box-shadow: 0 1px 0 ${INK}; }
.inkmath .btn:disabled { opacity: .4; cursor: default; }
.inkmath .btn.primary { background: ${SEA}; color: #fff; }
.inkmath .btn.warm { background: ${CORAL}; color: #fff; }
.inkmath .btn.on { background: ${GOLD}; }
.inkmath .btn.icon { padding: 0; width: 52px; height: 52px; display: inline-flex; align-items: center; justify-content: center; font-size: 22px; }
.inkmath .ico { display: inline-flex; }
.inkmath .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.inkmath .grow { flex: 1; }
.inkmath .center { justify-content: center; text-align: center; }

/* Art and its temporary placeholders */
.inkmath .art { display: block; max-width: 100%; }
.inkmath .placeholder { border: 2px dashed rgba(27,26,31,.45); border-radius: 14px; background: repeating-linear-gradient(45deg, rgba(47,127,143,.10) 0 10px, rgba(47,127,143,.04) 10px 20px);
  display: flex; align-items: center; justify-content: center; min-width: 40px; min-height: 40px; }
.inkmath .placeholder::after { content: attr(data-art); font-size: 12px; opacity: .65; padding: 2px; text-align: center; word-break: break-all; }

/* Top bar */
.inkmath .bar { display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 4px 0; }
.inkmath .bar .title { flex: 1; font-size: 20px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.inkmath .shells { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 20px; background: #fffaf0; border: 2px solid ${INK}; border-radius: 999px; padding: 6px 14px; }
.inkmath .shells i { width: 18px; height: 18px; border-radius: 50% 50% 40% 40%; background: ${CORAL}; border: 2px solid ${INK}; display: inline-block; }

/* Profiles */
.inkmath .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
.inkmath .card { border: 2.5px solid ${INK}; border-radius: 18px; background: #fffaf0; padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 6px;
  font: inherit; font-size: 18px; font-weight: 700; cursor: pointer; min-height: 120px; color: ${INK}; }
.inkmath .card.sel { background: #fde9b8; box-shadow: 0 0 0 4px ${GOLD}; }
.inkmath .card .art, .inkmath .card .placeholder { width: 84px; height: 84px; object-fit: contain; }
.inkmath input.nick { font: inherit; font-size: 20px; padding: 12px 14px; border-radius: 14px; border: 2.5px solid ${INK}; min-height: 52px; width: 100%; background: #fffaf0; }
.inkmath .years { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.inkmath .years .btn { display: flex; flex-direction: column; align-items: center; font-size: 20px; padding: 8px; }
.inkmath .years .btn span { font-size: 16px; font-weight: 400; }

/* Town */
.inkmath .town-view { position: relative; overflow-x: auto; overflow-y: hidden; min-height: 300px; border-top: 2.5px solid ${INK}; border-bottom: 2.5px solid ${INK}; background: #cfe3e0; }
.inkmath .town-scene { position: relative; height: 100%; aspect-ratio: 16 / 9; min-width: 100%; }
.inkmath .town-scene > .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.inkmath .town-scene > .placeholder.bg { border-radius: 0; }
.inkmath .town-wrap { position: relative; flex: 1; display: flex; min-height: 300px; }
.inkmath .town-wrap .town-view { flex: 1; }
.inkmath .btn.edge { position: absolute; top: 50%; width: 48px; min-width: 48px; height: 64px; margin-top: -32px; padding: 0; font-size: 34px; line-height: 1; z-index: 3000; background: rgba(255,250,240,.85); }
.inkmath .btn.edge.left { left: 6px; }
.inkmath .btn.edge.right { right: 6px; }
.inkmath .plot { position: absolute; transform: translate(-50%, -100%); display: flex; align-items: flex-end; justify-content: center; }
.inkmath .plot::before { content: ''; position: absolute; left: -4%; right: -4%; bottom: -5%; height: 16%; background: radial-gradient(ellipse at center, rgba(70,50,20,.38), rgba(70,50,20,0) 70%); z-index: -1; pointer-events: none; }
.inkmath .plot > .art { height: 100%; width: auto; max-width: none; }
.inkmath .plot > .placeholder { height: 100%; aspect-ratio: 1; }
.inkmath .plot.ghost { opacity: .35; filter: grayscale(1); }
.inkmath .plot.ghost::before { display: none; }
.inkmath .plot.ghost > .placeholder { background: none; }
.inkmath .plot.spot { aspect-ratio: 1; height: 11% !important; border: 3px dashed ${GOLD}; border-radius: 50%; background: rgba(217,164,65,.25); cursor: pointer; animation: glow 1.2s ease-in-out infinite alternate; }
.inkmath .plot.spot::before { display: none; }
.inkmath .plot.new { animation: pop .7s ease-out; }
.inkmath .btn.who, .inkmath .btn.bottle { position: absolute; transform: translate(-50%, -100%); display: flex; align-items: flex-end; justify-content: center; min-width: 48px; min-height: 48px; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; cursor: pointer; }
.inkmath .btn.who::before { content: ''; position: absolute; left: -4%; right: -4%; bottom: -5%; height: 16%; background: radial-gradient(ellipse at center, rgba(70,50,20,.38), rgba(70,50,20,0) 70%); z-index: -1; pointer-events: none; }
.inkmath .who .art, .inkmath .bottle .art { height: 100%; width: auto; max-width: none; }
.inkmath .who .placeholder, .inkmath .bottle .placeholder { height: 100%; aspect-ratio: 1; }
.inkmath .who.ask::after { content: '?'; position: absolute; top: -14px; right: -6px; width: 34px; height: 34px; border-radius: 50%; background: ${GOLD}; border: 2.5px solid ${INK}; font-weight: 700; font-size: 22px; display: flex; align-items: center; justify-content: center; }
.inkmath .btn.bottle { animation: bob 1.6s ease-in-out infinite alternate; }
.inkmath .dock { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.25fr; gap: 6px; padding: 10px 0; }
.inkmath .dock .btn { font-size: 17px; padding: 4px; }
.inkmath .dock .btn.primary { font-size: 22px; }
@keyframes glow { from { box-shadow: 0 0 0 0 rgba(217,164,65,.6); } to { box-shadow: 0 0 18px 6px rgba(217,164,65,.6); } }
@keyframes pop { 0% { transform: translate(-50%, -100%) scale(.2); } 70% { transform: translate(-50%, -100%) scale(1.12); } 100% { transform: translate(-50%, -100%) scale(1); } }
@keyframes bob { from { margin-top: 0; } to { margin-top: -10px; } }

/* Panels */
.inkmath .backdrop { position: absolute; inset: 0; background: rgba(27,26,31,.45); display: flex; align-items: flex-end; justify-content: center; z-index: 20; }
.inkmath .panel { width: 100%; max-width: 640px; max-height: 88%; background: ${PAPER}; border: 2.5px solid ${INK}; border-radius: 22px 22px 0 0; display: flex; flex-direction: column; }
.inkmath .panel-head { display: flex; align-items: center; gap: 10px; padding: 10px 12px 6px 18px; }
.inkmath .panel-head h2 { flex: 1; }
.inkmath .panel-body { overflow-y: auto; padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 12px; }
@media (min-width: 700px) and (min-height: 600px) { .inkmath .backdrop { align-items: center; } .inkmath .panel { border-radius: 22px; } }
.inkmath .job { display: grid; grid-template-columns: 64px 1fr; gap: 4px 12px; align-items: center; text-align: left; border: 2.5px solid ${INK}; border-radius: 18px; background: #fffaf0;
  padding: 10px 12px; font: inherit; color: ${INK}; cursor: pointer; min-height: 84px; width: 100%; }
.inkmath .job .art, .inkmath .job .placeholder { width: 64px; height: 64px; grid-row: span 2; object-fit: contain; }
.inkmath .job b { font-size: 20px; }
.inkmath .job span { font-size: 16px; }
.inkmath .job.done { background: #e8f1e6; }
.inkmath .job.finale { background: #fde9b8; }
.inkmath .job:disabled { opacity: .45; cursor: default; }
.inkmath .shop { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
.inkmath .shop .card { min-height: 150px; }
.inkmath .fact .art, .inkmath .fact .placeholder { width: 160px; height: 160px; margin: 0 auto; object-fit: contain; }
.inkmath .fact p { font-size: 20px; }

/* Job runner */
.inkmath .job-screen { overflow: hidden; }
.inkmath .job-screen .col { gap: 8px; padding: 4px 14px 10px; height: 100%; min-height: 0; flex: 1; }
.inkmath .job-screen .bar { min-height: 52px; padding: 0; }
.inkmath .job-screen .done-screen { overflow-y: auto; }
.inkmath .prompt { display: flex; gap: 10px; align-items: flex-start; }
.inkmath .prompt p { flex: 1; font-size: 20px; font-weight: 700; padding-top: 8px; line-height: 1.25; }
.inkmath .phase { font-size: 16px; font-weight: 700; color: ${SEA}; text-transform: uppercase; letter-spacing: .05em; }
.inkmath .pearls-progress { display: flex; gap: 6px; padding-left: 4px; }
.inkmath .pearls-progress i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid ${INK}; background: #fffaf0; }
.inkmath .pearls-progress i.on { background: ${GOLD}; }
.inkmath .play { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; }
.inkmath .stage { position: relative; width: 100%; flex: 1 1 140px; min-height: 96px; max-height: 380px; border: 2.5px solid ${INK}; border-radius: 18px; background: #fffdf6; overflow: hidden; touch-action: none; }
.inkmath .play-canvas { display: block; position: absolute; left: 0; top: 0; }
.inkmath .controls { display: flex; flex-direction: column; gap: 8px; flex: none; margin-top: auto; }
.inkmath .statusrow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 4px; }
.inkmath .numpad { display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 420px; margin: 0 auto; }
.inkmath .pad-show { font-size: 34px; font-weight: 700; text-align: center; min-height: 56px; border-bottom: 3px solid ${INK}; letter-spacing: .08em; }
.inkmath .pad-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.inkmath .key { min-height: 64px; font-size: 28px; }
.inkmath .key.on { box-shadow: 0 0 0 4px ${GOLD}, 0 3px 0 ${INK}; background: #fff; }
.inkmath .tile.on { background: ${GOLD}; }
.inkmath .key.check { background: ${SEA}; color: #fff; font-size: 22px; }
.inkmath .numpad.off { opacity: .5; }
@media (max-height: 880px) {
  .inkmath .pad-show { font-size: 28px; min-height: 44px; }
  .inkmath .pad-keys { grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .inkmath .key { min-height: 56px; font-size: 26px; }
  .inkmath .key.check { font-size: 18px; padding: 4px; }
  .inkmath .hopbar .btn { min-height: 56px; }
  .inkmath .equation { font-size: 28px; }
}
@media (max-height: 700px) { .inkmath .job-screen .col > .small { display: none; } .inkmath .note { min-height: 0; font-size: 16px; } }
.inkmath .tiles { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.inkmath .tile { font-size: 20px; min-height: 52px; padding: 6px 14px; }
.inkmath .built { min-height: 60px; border-bottom: 3px solid ${INK}; font-size: 24px; font-weight: 700; text-align: center; padding: 8px; }
.inkmath .hopbar { display: grid; grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); gap: 8px; }
.inkmath .hopbar .btn { min-height: 60px; font-size: 24px; }
.inkmath .signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.inkmath .signs .btn { min-height: 72px; font-size: 40px; }
.inkmath .equation { font-size: 32px; font-weight: 700; text-align: center; letter-spacing: .03em; }
.inkmath .equation .box { display: inline-block; min-width: 2.6em; border: 3px solid ${INK}; border-radius: 10px; padding: 0 8px; background: #fff; }
.inkmath .note { font-size: 18px; text-align: center; min-height: 26px; }
.inkmath .crane { background: #fde9b8; font-size: 17px; min-height: 52px; line-height: 1.15; }
.inkmath .crane.hot { background: ${GOLD}; animation: glow 1s ease-in-out infinite alternate; }
.inkmath .feedback { position: absolute; left: 0; right: 0; bottom: 0; background: #fffaf0; border-top: 3px solid ${INK}; padding: 14px 16px calc(14px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: 10px; z-index: 10; box-shadow: 0 -6px 20px rgba(0,0,0,.12); }
.inkmath .feedback .inner { max-width: 760px; margin: 0 auto; width: 100%; display: flex; flex-direction: column; gap: 8px; }
.inkmath .feedback.good { background: #e8f1e6; }
.inkmath .feedback .head { font-size: 24px; font-weight: 700; }
.inkmath .feedback .otto { width: 72px; height: 72px; object-fit: contain; flex: none; }
.inkmath .done-screen .art, .inkmath .done-screen .placeholder { width: min(70vw, 320px); aspect-ratio: 1; margin: 0 auto; object-fit: contain; }

/* Map */
.inkmath .corals { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.inkmath .coral { border: 2.5px solid ${INK}; border-radius: 18px; background: #fffaf0; display: flex; flex-direction: column; align-items: center; padding: 8px; gap: 4px;
  font: inherit; color: ${INK}; cursor: pointer; min-height: 170px; }
.inkmath .coral canvas { width: 110px; height: 110px; }
.inkmath .coral b { font-size: 17px; text-align: center; }
.inkmath .coral span { font-size: 16px; }

/* Settings */
.inkmath .setting { display: flex; flex-direction: column; gap: 8px; border-bottom: 2px dashed rgba(27,26,31,.25); padding-bottom: 12px; }
.inkmath .setting .row .btn { flex: 1; min-width: 120px; }

@media (min-width: 900px) and (min-height: 700px) {
  .inkmath .stage { height: 300px; }
  .inkmath .stage.tall { height: 360px; }
}
`;

export function injectStyles(doc: Document): HTMLStyleElement {
  const s = doc.createElement('style');
  s.textContent = CSS;
  doc.head.append(s);
  return s;
}
