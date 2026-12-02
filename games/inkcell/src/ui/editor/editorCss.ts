import { PHONE_MEDIA, TOUCH } from '@16bitink/game-sdk';

/** The editor's plate layout: tray | slide | stats. Phones keep the three columns, narrower, with tabs in the tray. */
export const CSS_EDITOR = `
.ikc .ed { position: absolute; inset: 0; z-index: 8; display: grid; grid-template-columns: minmax(250px, 330px) 1fr minmax(240px, 300px); background: #e7e1d3; }
.ikc .ed-col { position: relative; display: flex; flex-direction: column; gap: 10px; padding: 16px 16px 14px; background: var(--paper); min-height: 0; }
.ikc .ed-col.left { border-right: 2px solid var(--ink); box-shadow: inset -5px 0 0 var(--paper), inset -6px 0 0 var(--ink); padding-left: max(16px, env(safe-area-inset-left)); }
.ikc .ed-col.right { border-left: 2px solid var(--ink); box-shadow: inset 5px 0 0 var(--paper), inset 6px 0 0 var(--ink); padding-right: max(16px, env(safe-area-inset-right)); }
.ikc .ed-centre { position: relative; min-width: 0; overflow: hidden; touch-action: none; }
.ikc .ed-centre canvas.slide { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; }
.ikc .ed-head { position: absolute; left: 0; right: 0; top: 14px; text-align: center; pointer-events: none; }
.ikc .ed-msg { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); padding: 8px 18px; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--paper); font-weight: 600; font-style: italic; opacity: 0; transition: opacity 0.2s; pointer-events: none; white-space: nowrap; }
.ikc .ed-msg.on { opacity: 1; }
.ikc .tabs { display: flex; gap: 6px; }
.ikc .tab { flex: 1; font: 600 18px var(--serif, inherit); font-family: inherit; min-height: ${TOUCH.min}px; border: 1.5px solid var(--ink); border-radius: 10px 10px 0 0; background: #e9e1cd; cursor: pointer; color: inherit; font-variant: small-caps; letter-spacing: 0.08em; }
.ikc .tab.on { background: var(--water); }
.ikc .tray { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; overflow-y: auto; padding: 2px 2px 8px; min-height: 0; flex: 1; align-content: start; }
.ikc .pcard { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 4px 6px; border: 1.5px solid var(--ink); border-radius: 10px; background: #fbf6e8; cursor: grab; touch-action: pan-y; font: inherit; color: inherit; }
.ikc .pcard:hover:not(.locked) { background: #fffaf0; box-shadow: 0 3px 0 var(--ink); transform: translateY(-1px); }
.ikc .pcard canvas { pointer-events: none; }
.ikc .pcard .pn { font-weight: 600; font-size: 16px; line-height: 1.05; text-align: center; }
.ikc .pcard .pc { font-size: 14px; color: var(--dim); }
.ikc .pcard .pips { position: absolute; left: 6px; top: 6px; display: flex; gap: 2px; }
.ikc .pcard .pips i { width: 7px; height: 7px; border-radius: 50%; border: 1px solid var(--ink); }
.ikc .pcard .pips i.on { background: var(--ochre-d); }
.ikc .pcard .count { position: absolute; right: 6px; top: 4px; font-size: 14px; color: var(--dim); }
.ikc .pcard.locked { cursor: default; background: transparent; border-style: dashed; }
.ikc .pcard.locked canvas { opacity: 0.16; filter: grayscale(1); }
.ikc .pcard.locked .pn { color: var(--dim); }
.ikc .pcard.locked .pc { font-family: Caveat, cursive; font-size: 17px; color: #3d6774; }
.ikc .newmark { position: absolute; right: -4px; top: -9px; padding: 0 7px; border-radius: 999px; background: var(--madder-d, #a8322d); color: #fff8e8; font: 700 13px/18px sans-serif; letter-spacing: 0.04em; pointer-events: none; z-index: 1; }
.ikc .pcard.fresh, .ikc .sw.fresh, .ikc .chip.fresh, .ikc .btn.fresh { position: relative; }
.ikc .pcard .newmark { right: 4px; top: -8px; }
.ikc .tab.fresh::after { content: ''; display: inline-block; width: 9px; height: 9px; margin-left: 6px; border-radius: 50%; background: var(--madder-d, #a8322d); vertical-align: 2px; }
.ikc .sw.locked { opacity: 0.22; filter: grayscale(0.6); cursor: default; border-style: dashed; }
.ikc .chip.locked { opacity: 0.5; cursor: default; border-style: dashed; }
.ikc .pcard.full { opacity: 0.55; }
.ikc .look { display: flex; flex-direction: column; gap: 12px; overflow-y: auto; overflow-x: hidden; min-height: 0; flex: 1; padding-right: 4px; }
.ikc .tray { overflow-x: hidden; }
/* The tray and the Look list scroll with a finger: a card pans vertically (a sideways pull drags the part out), and the scroll stays inside the panel. */
.ikc .tray, .ikc .look { touch-action: pan-y; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.ikc .look h4 { margin: 0; font-variant: small-caps; letter-spacing: 0.12em; font-size: 15px; color: var(--dim); font-weight: 600; }
.ikc .swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.ikc .sw { height: ${TOUCH.min}px; border-radius: 50%; border: 1.5px solid var(--ink); cursor: pointer; box-shadow: inset 0 0 0 3px rgba(255,255,255,0.35); }
.ikc .sw.on { box-shadow: inset 0 0 0 3px var(--paper), 0 0 0 3px var(--ink); }
.ikc .chips { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ikc .chips .chip { justify-content: center; min-width: 0; padding: 0 8px; }
.ikc .chips .chip.on { background: var(--water); box-shadow: 0 2px 0 var(--ink); }
.ikc .slider { display: grid; grid-template-columns: 70px minmax(0, 1fr); align-items: center; gap: 8px; }
.ikc .slider input { width: 100%; min-width: 0; margin: 0; accent-color: #3d7d74; height: ${TOUCH.min}px; }
.ikc .bank { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border: 1.5px solid var(--ink); border-radius: 10px; background: #fbf6e8; }
.ikc .bank .big { font: italic 700 30px inherit; font-family: inherit; display: flex; align-items: center; gap: 8px; }
.ikc .bank .big svg { width: 20px; height: 28px; }
.ikc .bank .delta .ds { display: none; }
.ikc .bank .delta.spend { color: var(--madder-d); } .ikc .bank .delta.refund { color: var(--teal-d); }
.ikc .gauges { display: flex; flex-direction: column; gap: 6px; }
.ikc .gauge { display: grid; grid-template-columns: 64px 1fr; align-items: center; gap: 8px; }
.ikc .gauge canvas { width: 100%; height: 20px; }
.ikc .ed-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: auto; }
.ikc .ed-btns .btn { padding: 0 10px; }
.ikc .ed-btns .done { grid-column: 1 / -1; }
.ikc .ed-btns .pairs[hidden] { display: none; }
.ikc .ed-btns .pairs[hidden] + .btn { grid-column: 1 / -1; } /* Undo takes the row while a part's card has its own pair button */
.ikc .ed-btns .btn.on { background-color: var(--water); }
.ikc .badges { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
.ikc .upbadge { position: absolute; width: ${TOUCH.min}px; height: ${TOUCH.min}px; transform: translate(-50%, -50%); padding: 0; border: 0; background: transparent; cursor: pointer; pointer-events: auto; animation: ikc-upbob 1.6s ease-in-out infinite; }
.ikc .upbadge svg { width: 30px; height: 30px; filter: drop-shadow(0 2px 0 rgba(27,26,31,0.35)); }
.ikc .upbadge.spot { animation-duration: 0.9s; }
.ikc .upbadge.spot::before { content: ''; position: absolute; inset: 2px; border-radius: 50%; border: 2px dashed var(--ochre-d); animation: ikc-upring 1.2s ease-out infinite; }
@keyframes ikc-upbob { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -58%) scale(1.12); } }
@keyframes ikc-upring { from { transform: scale(0.7); opacity: 1; } to { transform: scale(1.3); opacity: 0; } }
.ikc .ed-centre canvas.slide, .ikc .ed-centre .badges { transform: translateY(calc(var(--lift, 0px) * -1)); transition: transform 0.28s cubic-bezier(0.3, 0.7, 0.3, 1); }
.ikc .ed button:focus-visible { outline: 3px solid var(--teal-d); outline-offset: 3px; }
/* Gold plate buttons with a medallion: the card's Upgrade and "Upgrade all N". */
.ikc .pc-up, .ikc .upall { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 6px 18px 6px 8px; text-align: left; border-radius: 999px;
  box-shadow: inset 0 0 0 3px rgba(255, 246, 220, 0.5), inset 0 -4px 0 rgba(0, 0, 0, 0.12), 0 3px 0 var(--ink); }
.ikc .pc-up:active:not([disabled]), .ikc .upall:active:not([disabled]) { box-shadow: inset 0 0 0 3px rgba(255, 246, 220, 0.5), inset 0 -2px 0 rgba(0, 0, 0, 0.12), 0 1px 0 var(--ink); }
.ikc .pc-medal { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; border: 1.5px solid var(--ink); background: #fbf6e8; box-shadow: inset 0 0 0 2px #fbf6e8, inset 0 0 0 3px rgba(27, 26, 31, 0.35); }
.ikc .pc-medal svg { width: 26px; height: 26px; }
.ikc .pc-up-tx { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.ikc .pc-up-tx b { font-weight: 600; font-size: 21px; line-height: 1; }
.ikc .pc-up-tx small { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: 16px; font-weight: 500; line-height: 1.1; letter-spacing: 0; overflow-wrap: anywhere; }
.ikc .pc-note { margin: 6px 2px 0; font-size: 15px; font-style: italic; line-height: 1.25; color: #8a3b2e; }
.ikc .pc-up-tx small svg { width: 12px; height: 16px; flex: none; }
.ikc .pc-up[disabled], .ikc .upall[disabled] { filter: none; background: #ebe2ca; box-shadow: inset 0 0 0 3px rgba(255, 250, 236, 0.6), 0 3px 0 rgba(27, 26, 31, 0.3); border-color: rgba(27, 26, 31, 0.55); }
.ikc .pc-up[disabled] .pc-medal, .ikc .upall[disabled] .pc-medal { opacity: 0.55; filter: grayscale(0.6); }
.ikc .pc-up[disabled] small, .ikc .upall[disabled] small { color: var(--madder-d); font-style: italic; font-weight: 600; }
.ikc .upall-slot { display: flex; }
.ikc .ed.carding .upall-slot, .ikc .ed.carding .gauges, .ikc .ed.carding .bsize { display: none; }
/* Body size I / II / III: a header (label, room used) over three grade chips, then who drops the next size. */
.ikc .bsize { display: flex; flex-direction: column; gap: 4px; padding: 6px 10px 8px; border: 1.5px solid var(--ink); border-radius: 10px; background: #fbf6e8; }
.ikc .bs-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; flex-wrap: wrap; min-width: 0; }
.ikc .bs-head .kicker { font-size: 15px; }
.ikc .bs-room { font-size: 15px; font-style: italic; color: var(--dim); white-space: nowrap; }
.ikc .bs-steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ikc .bs-steps .pc-chip { min-width: 0; }
.ikc .bs-lock { margin: 0; font: 600 17px/1.1 Caveat, cursive; color: #3d6774; overflow-wrap: anywhere; }
/* The part card: a small plate in the right-hand panel. */
.ikc .partcard:focus { outline: none; }
.ikc .partcard { position: relative; display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow-y: auto; padding: 12px 14px 14px; border: 2px solid var(--ink); border-radius: 12px; background: #fbf6e8;
  box-shadow: inset 0 0 0 4px #fbf6e8, inset 0 0 0 5px rgba(27, 26, 31, 0.55), 0 3px 0 var(--ink); animation: ikc-cardin 0.18s ease-out; }
@keyframes ikc-cardin { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.ikc .pc-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.ikc .pc-title { min-width: 0; }
.ikc .pc-title .kicker { font-size: 14px; line-height: 1.2; }
.ikc .ed .pc-name { margin: 0; color: var(--ink); text-shadow: none; font-weight: 600; font-style: italic; font-size: 23px; line-height: 1.05; }
.ikc .pc-name i { font-style: normal; white-space: nowrap; letter-spacing: 0.04em; }
.ikc .pc-close { flex: none; display: grid; place-items: center; width: ${TOUCH.min}px; height: ${TOUCH.min}px; margin: -4px -4px 0 0; padding: 0; border: 1.5px solid var(--ink); border-radius: 50%; background: var(--paper); box-shadow: 0 2px 0 var(--ink); cursor: pointer; }
.ikc .pc-close:active { transform: translateY(2px); box-shadow: none; }
.ikc .pc-close svg { width: 22px; height: 22px; }
.ikc .pc-grades { display: flex; align-items: center; justify-content: center; gap: 2px; padding: 6px 6px 4px; border: 1px solid rgba(27, 26, 31, 0.45); border-radius: 10px; background: radial-gradient(ellipse at 50% 40%, #e9f1ec, #d6e5e0 70%, #c9dcd7); }
.ikc .pc-fig { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.ikc .pc-fig figcaption { font-variant: small-caps; letter-spacing: 0.08em; font-size: 15px; font-weight: 600; line-height: 1.1; text-align: center; }
.ikc .pc-fig figcaption em { display: block; font: 600 17px/1 Caveat, cursive; letter-spacing: 0; color: #3d6774; font-variant: normal; }
.ikc .pc-fig.unfound canvas { opacity: 0.22; filter: grayscale(1); }
.ikc .pc-arrow { flex: none; width: 40px; height: 26px; margin-bottom: 18px; }
.ikc .pc-body { display: flex; flex-direction: column; gap: 10px; }
.ikc .pc-stats { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.ikc .pc-stats li { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 1px 2px; border-bottom: 1px dotted rgba(27, 26, 31, 0.35); font-size: 17px; line-height: 1.2; }
.ikc .pc-stats b { font-style: italic; font-weight: 700; }
.ikc .pc-stats b.good { color: var(--teal-d); } .ikc .pc-stats b.bad { color: var(--madder-d); }
.ikc .pc-stats.dim { opacity: 0.62; }
.ikc .pc-best { font: 600 20px/1.1 Caveat, cursive; color: #3d6774; }
.ikc .pc-grade-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ikc .pc-grade-row .kicker { font-size: 15px; }
.ikc .pc-chips { display: flex; gap: 6px; }
.ikc .pc-chip { min-width: 48px; height: ${TOUCH.min}px; padding: 0 8px; border: 1.5px solid var(--ink); border-radius: 10px; background: #fffaf0; font-family: inherit; font-weight: 600; font-size: 19px; line-height: 1; color: inherit; letter-spacing: 0.04em; cursor: pointer; box-shadow: 0 2px 0 var(--ink); }
.ikc .pc-chip:active:not([disabled]) { transform: translateY(2px); box-shadow: none; }
.ikc .pc-chip.on { background: var(--water); box-shadow: inset 0 0 0 2px #fbf6e8, inset 0 0 0 3px var(--ink), 0 2px 0 var(--ink); cursor: default; }
.ikc .pc-chip.unfound { border-style: dashed; border-color: rgba(27, 26, 31, 0.5); background: transparent; color: rgba(27, 26, 31, 0.4); box-shadow: none; cursor: default; }
.ikc .pc-tools { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ikc .pc-tool { min-height: ${TOUCH.min}px; padding: 0 10px; font-size: 18px; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.08), 0 2px 0 var(--ink); }
.ikc .pc-tool.on { background: var(--water); }
.ikc .floatghost { position: fixed; z-index: 20; pointer-events: none; transform: translate(-50%, -50%); opacity: 0.85; }
@media ${PHONE_MEDIA} {
  .ikc .ed { grid-template-columns: 228px 1fr 176px; }
  .ikc .ed-col { padding: 8px 8px; gap: 6px; }
  .ikc .ed-head { display: none; }
  .ikc .pcard .pn { font-size: 14px; }
  .ikc .pcard canvas { width: 44px !important; height: 44px !important; }
  .ikc .bank { padding: 4px 8px; }
  .ikc .bank .big { font-size: 22px; }
  .ikc .bank .kicker, .ikc .bank .delta { font-size: 14px; }
  .ikc .gauge { grid-template-columns: 52px 1fr; }
  /* Body size fits by giving up the bank's "worth" line and the second line of its kicker (Room loses "used"). */
  .ikc .bsize { padding: 2px 6px 3px; gap: 1px; }
  .ikc .bs-head { flex-wrap: nowrap; line-height: 1.15; }
  .ikc .bs-head { gap: 4px; }
  .ikc .bs-head .kicker { white-space: nowrap; letter-spacing: 0; font-size: 13px; }
  .ikc .bs-room { font-size: 13px; letter-spacing: 0; }
  .ikc .gauges { gap: 1px !important; }
  .ikc .gauge .kicker { line-height: 16px; }
  .ikc .gauge canvas { height: 15px !important; }
  .ikc .bs-used, .ikc .bs-lock { display: none; }
  .ikc .ed:not(.carding) .bank .worth { display: none; }
  .ikc .bank .kicker { white-space: nowrap; letter-spacing: 0.02em; font-size: 13px; }
  .ikc .gauge .kicker { font-size: 14px; letter-spacing: 0.02em; }
  .ikc .gauges { gap: 2px; }
  .ikc .gauge canvas { height: 16px; }
  .ikc .ed-btns .btn { min-height: ${TOUCH.comfy}px; font-size: 17px; }
  /* A short screen scrolls the right column, but Pairs, Undo and Done stay pinned to its foot (Done must always be reachable). */
  .ikc .ed-col.right { overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding-bottom: 0; }
  .ikc .ed-btns { position: sticky; bottom: 0; z-index: 3; margin-top: auto; padding: 6px 0 max(8px, env(safe-area-inset-bottom)); background: var(--paper); box-shadow: 0 -6px 6px -4px var(--paper); }
  .ikc .bank .delta { white-space: nowrap; }
  .ikc .bank .delta .dl { display: none; } .ikc .bank .delta .ds { display: inline; }
  .ikc .upall { min-height: ${TOUCH.min}px; padding: 3px 10px; }
  .ikc .upall .pw { display: none; }
  .ikc .ed.has-upall:not(.carding) .bank .worth { display: none; }
  .ikc .upall .pc-medal { display: none; }
  .ikc .upall .pc-up-tx b { font-size: 17px; }
  .ikc .upall .pc-up-tx small { font-size: 14px; }
  /* The part card as a bottom sheet: pictures and grades | name, numbers | Upgrade, tools. */
  .ikc .ed.sheet .partcard { position: absolute; left: 0; right: 0; bottom: 0; z-index: 9; max-height: 62%; border-radius: 16px 16px 0 0; border-bottom: 0;
    display: grid; grid-template-columns: auto minmax(0, 1fr) 224px; grid-template-areas: "grades head close" "grades stats up" "chips stats tools"; column-gap: 16px; row-gap: 6px; align-items: center;
    padding: 10px max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left)); box-shadow: inset 0 0 0 4px #fbf6e8, inset 0 0 0 5px rgba(27, 26, 31, 0.55), 0 -6px 18px -8px rgba(40, 30, 20, 0.5); animation-name: ikc-sheetin; }
  @keyframes ikc-sheetin { from { transform: translateY(40%); opacity: 0.4; } to { transform: none; opacity: 1; } }
  .ikc .ed.sheet .pc-head, .ikc .ed.sheet .pc-body { display: contents; }
  .ikc .ed.sheet .pc-title { grid-area: head; align-self: end; }
  .ikc .ed.sheet .pc-name { font-size: 22px; }
  .ikc .ed.sheet .pc-close { grid-area: close; justify-self: end; margin: 0; }
  .ikc .ed.sheet .pc-grades { grid-area: grades; align-self: stretch; padding: 4px; }
  .ikc .ed.sheet .pc-arrow { width: 30px; margin-bottom: 14px; }
  .ikc .ed.sheet .pc-fig figcaption { font-size: 14px; }
  .ikc .ed.sheet .pc-fig figcaption em { font-size: 15px; }
  .ikc .ed.sheet .pc-stats { grid-area: stats; align-self: start; }
  .ikc .ed.sheet .pc-stats li { font-size: 16px; }
  .ikc .ed.sheet .pc-best { grid-area: up; font-size: 17px; }
  .ikc .ed.sheet .pc-up { grid-area: up; min-height: 52px; padding: 4px 14px 4px 6px; gap: 8px; }
  .ikc .ed.sheet .pc-medal { width: 34px; height: 34px; } .ikc .ed.sheet .pc-medal svg { width: 22px; height: 22px; }
  .ikc .ed.sheet .pc-up-tx b { font-size: 18px; } .ikc .ed.sheet .pc-up-tx small { font-size: 14px; }
  .ikc .ed.sheet .pc-grade-row { grid-area: chips; justify-content: center; }
  .ikc .ed.sheet .pc-grade-row .kicker { display: none; }
  .ikc .ed.sheet .pc-tools { grid-area: tools; }
  .ikc .ed.sheet .pc-tool { font-size: 17px; }
}
`;
