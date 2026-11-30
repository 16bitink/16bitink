import { TOUCH } from '@16bitink/game-sdk';

const INK = '#1b1a1f';
const PAPER = '#f4eddc';
const SERIF = `"Cormorant Garamond", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif`;
const HAND = `Caveat, "Patrick Hand", "Comic Sans MS", cursive`;

/** The chapter trail: the painting under a paper wash, an inked path, round specimen slides. */
export const CSS_TRAIL = `
.ikc .chapter { height: 100%; display: flex; flex-direction: column; min-height: 0; }
.ikc .trail { position: relative; flex: 1 1 0; min-height: 0; container-type: size; border: 2px solid ${INK}; border-radius: 14px; overflow: hidden;
  background: linear-gradient(rgba(244, 237, 220, 0.74), rgba(244, 237, 220, 0.6)), var(--art, none) center / cover, ${PAPER};
  box-shadow: inset 0 0 0 5px rgba(244, 237, 220, 0.9), inset 0 0 0 6px ${INK}, inset 0 0 60px rgba(61, 103, 116, 0.28), 0 14px 30px -18px rgba(40, 30, 20, 0.6);
  --s: clamp(50px, min(11cqw, 19cqh), 86px); }
.ikc .trail-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.ikc .trail-svg path { vector-effect: non-scaling-stroke; }
.ikc .trail-svg .ahead { stroke: ${INK}; stroke-opacity: 0.62; stroke-width: 2.6px; stroke-dasharray: 3 11; }
.ikc .trail-svg .walked-shadow { stroke: rgba(244, 237, 220, 0.85); stroke-width: 10px; }
.ikc .trail-svg .walked { stroke: ${INK}; stroke-width: 3.6px; }
.ikc .stop { --ss: var(--s); position: absolute; transform: translate(-50%, calc(var(--ss) * -0.5)); display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 0; margin: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; text-align: center; -webkit-tap-highlight-color: transparent; }
.ikc .stop.cur { --ss: calc(var(--s) * 1.3); z-index: 3; }
.ikc .stop.boss { --ss: calc(var(--s) * 1.14); }
.ikc .stop.boss.cur { --ss: calc(var(--s) * 1.4); }
.ikc .stop:focus-visible { outline: 3px solid ${INK}; outline-offset: 4px; border-radius: 16px; }
.ikc .slide { position: relative; display: block; width: var(--ss); height: var(--ss); border-radius: 50%; background: radial-gradient(circle at 38% 32%, #e3f0ee, var(--water) 70%);
  box-shadow: 0 0 0 2.5px ${INK}, 0 0 0 6px ${PAPER}, 0 0 0 7.5px ${INK}, 0 7px 12px -2px rgba(40, 30, 20, 0.5), inset 0 0 18px rgba(61, 103, 116, 0.4); transition: transform 0.12s; }
.ikc .stop.boss .slide { box-shadow: 0 0 0 2.5px ${INK}, 0 0 0 6px var(--ochre), 0 0 0 7.5px ${INK}, 0 0 0 11px ${PAPER}, 0 0 0 12.5px ${INK}, 0 8px 14px -2px rgba(40, 30, 20, 0.5), inset 0 0 18px rgba(61, 103, 116, 0.4); }
@media (hover: hover) { .ikc .stop:not([disabled]):hover .slide { transform: scale(1.06) rotate(-2deg); } }
.ikc .slide canvas { position: absolute; inset: 7%; width: 86% !important; height: 86% !important; border-radius: 50%; }
.ikc .slide .seal { position: absolute; right: -9%; top: -7%; width: clamp(24px, calc(var(--ss) * 0.38), 34px); height: auto; aspect-ratio: 1; filter: drop-shadow(0 1.5px 0 rgba(40, 30, 20, 0.35)); }
.ikc .slide .crown { position: absolute; left: 50%; top: -22%; width: 44%; height: auto; transform: translateX(-50%) rotate(-4deg); filter: drop-shadow(0 1.5px 0 rgba(40, 30, 20, 0.4)); }
.ikc .slide .lock { position: absolute; left: 50%; top: 50%; width: 38%; height: 38%; transform: translate(-50%, -50%); }
.ikc .stop.lock { cursor: default; }
.ikc .stop.lock .slide { background: radial-gradient(circle at 38% 32%, #ebe6d9, #d4d2c6 75%); box-shadow: 0 0 0 2.5px rgba(27, 26, 31, 0.55), 0 0 0 6px ${PAPER}, 0 0 0 7.5px rgba(27, 26, 31, 0.5), inset 0 0 14px rgba(61, 103, 116, 0.18); opacity: 0.8; }
.ikc .stop.lock .lab { opacity: 0.68; }
.ikc .stop.cur .slide::before { content: ''; position: absolute; inset: -12px; border-radius: 50%; background: radial-gradient(circle, rgba(255, 238, 170, 0.0) 58%, rgba(255, 226, 120, 0.85) 72%, rgba(255, 226, 120, 0) 100%); animation: ikc-glow 2.2s ease-in-out infinite; pointer-events: none; z-index: -1; }
@keyframes ikc-glow { 0%, 100% { opacity: 0.5; transform: scale(0.96); } 50% { opacity: 1; transform: scale(1.1); } }
@media (prefers-reduced-motion: reduce) { .ikc .stop.cur .slide::before { animation: none; opacity: 0.85; } .ikc .stop .slide { transition: none; } }
.ikc .slide .me { position: absolute; right: -20%; top: 4%; width: 46%; height: 46%; border-radius: 50%; background: ${PAPER}; box-shadow: 0 0 0 2px ${INK}, 0 3px 6px rgba(40, 30, 20, 0.45); z-index: 2; }
.ikc .slide .me canvas { inset: 6%; width: 88% !important; height: 88% !important; }
.ikc .go-pill { position: relative; z-index: 2; margin-top: calc(var(--ss) * -0.2); min-height: ${TOUCH.min - 12}px; padding: 0 18px; display: inline-flex; align-items: center; border: 2px solid ${INK}; border-radius: 999px; background: var(--teal); font: 700 22px/1 ${HAND}; box-shadow: 0 2px 0 ${INK}; }
.ikc .go-pill::before { content: '▶'; font-size: 0.7em; margin-right: 6px; }
.ikc .lab { display: flex; flex-direction: column; align-items: center; max-width: min(160px, 19cqw); padding: 1px 7px 2px; border-radius: 8px; background: rgba(244, 237, 220, 0.88); line-height: 1.05; }
.ikc .lab .num { font: italic 600 14px ${SERIF}; font-variant: small-caps; letter-spacing: 0.1em; color: var(--dim); }
.ikc .lab .nm { font: 600 18px/1.05 ${SERIF}; }
.ikc .stop.cur .lab .nm { font-size: 20px; }
.ikc .chapters { flex: none; }
@media (max-height: 460px) {
  .ikc .trail { --s: clamp(40px, min(10cqw, 19cqh), 52px); }
  .ikc .stop:not(.cur) .lab .nm { display: none; }
  .ikc .lab .num { font-size: 14px; }
  .ikc .stop { top: calc(50% + (var(--y) - 50) * 0.88%) !important; }
  .ikc .stop.cur { --ss: calc(var(--s) * 1.15); }
  .ikc .stop.cur .lab .nm { display: none; }
  .ikc .stop.boss { --ss: var(--s); }
  .ikc .stop { gap: 0; }
  .ikc .slide .crown { top: -16%; width: 38%; }
  .ikc .go-pill { margin-top: calc(var(--ss) * -0.32); min-height: 32px; font-size: 20px; padding: 0 14px; }
}
`;
