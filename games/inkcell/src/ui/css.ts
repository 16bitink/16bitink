import { PHONE_MEDIA, STICK_MIN, TOUCH } from '@16bitink/game-sdk';
import { CSS_EDITOR } from './editor/editorCss';
import { CSS_TRAIL } from './mapCss';

/**
 * InkCell's screens as finished scientific plates (Haeckel's Kunstformen):
 * cream paper with a faint grain, double-ruled ink frames with corner
 * ticks, serif captions in small caps, watercolour-washed buttons with a
 * crisp ink edge. Scoped under .ikc; phone rules live in one block at the
 * end (docs/mobile-playbook.md rule 3) and in .ikc.phone for the play layout.
 */
const INK = '#1b1a1f';
const PAPER = '#f4eddc';

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0.09 0'/></filter><rect width='220' height='220' filter='url(#n)'/></svg>",
)}")`;

/** A plate frame: thick outer rule, thin inner rule, a gap of paper between. */
const PLATE = `background: ${PAPER} ${GRAIN}; border: 2px solid ${INK}; box-shadow: inset 0 0 0 5px ${PAPER}, inset 0 0 0 6px ${INK}, 0 18px 40px -18px rgba(40, 30, 20, 0.55), 0 2px 0 rgba(40, 30, 20, 0.25);`;

export const SERIF = `"Cormorant Garamond", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif`;
export const HAND = `Caveat, "Patrick Hand", "Comic Sans MS", cursive`;

const CSS_BASE = `
.ikc { position: absolute; inset: 0; overflow: hidden; background: #e7e1d3 ${GRAIN}; color: ${INK}; touch-action: none; user-select: none; -webkit-user-select: none;
  font: 500 19px/1.3 ${SERIF}; --ink: ${INK}; --paper: ${PAPER}; --teal: #86c0b4; --teal-d: #3d7d74; --ochre: #ddb862; --ochre-d: #987226; --madder: #dc8a70; --madder-d: #9a4430; --moss: #8fb35e; --dim: #6d6253; --water: #c9e0de; }
.ikc * { box-sizing: border-box; }
.ikc [hidden] { display: none !important; }
.ikc canvas { display: block; }
.ikc .stage { position: absolute; inset: 0; overflow: hidden; background: #dfe7e2; }
.ikc .stage canvas { position: absolute; inset: 0; width: 100% !important; height: 100% !important; }
.ikc .screen { position: absolute; inset: 0; z-index: 4; display: flex; align-items: safe center; justify-content: safe center; overflow: auto;
  padding: max(14px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
.ikc .screen.card { z-index: 7; background: rgba(40, 36, 30, 0.34); backdrop-filter: blur(2px); }
.ikc .screen.paper { background: #e7e1d3 ${GRAIN}; }
.ikc h1, .ikc h2, .ikc h3, .ikc p { margin: 0; }
.ikc .plate { position: relative; ${PLATE} padding: 26px 30px 24px; max-width: min(620px, 96vw); max-height: 100%; overflow: auto; }
.ikc .plate::before, .ikc .plate::after { content: ''; position: absolute; width: 14px; height: 14px; border: 1.5px solid ${INK}; pointer-events: none; }
.ikc .plate::before { left: 12px; top: 12px; border-right: 0; border-bottom: 0; }
.ikc .plate::after { right: 12px; bottom: 12px; border-left: 0; border-top: 0; }
.ikc .kicker { font-variant: small-caps; letter-spacing: 0.14em; font-size: 15px; color: var(--dim); }
.ikc .title { font-weight: 600; font-style: italic; font-size: 40px; line-height: 1; letter-spacing: 0.01em; }
.ikc .rule { height: 0; border-top: 1px solid ${INK}; border-bottom: 1px solid ${INK}; padding-top: 2px; margin: 12px 0; opacity: 0.8; }
.ikc .note { font-family: ${HAND}; font-size: 22px; font-weight: 600; color: #3d6774; }
.ikc .dim { color: var(--dim); }
.ikc .row { display: flex; align-items: center; gap: 10px; } .ikc .col { display: flex; flex-direction: column; gap: 10px; }
.ikc .wrap { flex-wrap: wrap; } .ikc .center { justify-content: center; text-align: center; align-items: center; } .ikc .spread { justify-content: space-between; }
.ikc .plate.col.center { justify-content: safe center; }
.ikc .btn { font: 600 21px/1 ${SERIF}; letter-spacing: 0.02em; color: ${INK}; min-height: ${TOUCH.comfy}px; padding: 0 22px; cursor: pointer; white-space: nowrap;
  background: linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0) 60%), var(--ochre); border: 2px solid ${INK}; border-radius: 999px;
  box-shadow: inset 0 -3px 0 rgba(0,0,0,0.12), 0 3px 0 ${INK}; transition: transform 0.08s, box-shadow 0.08s, filter 0.12s; }
.ikc .btn:hover { filter: brightness(1.05) saturate(1.08); }
.ikc .btn:active { transform: translateY(2px); box-shadow: inset 0 -2px 0 rgba(0,0,0,0.12), 0 1px 0 ${INK}; }
.ikc .btn.go { background-color: var(--teal); }
.ikc .btn.plain { background: ${PAPER}; }
.ikc .btn.big { font-size: 26px; min-height: 60px; padding: 0 34px; }
.ikc .btn[disabled] { filter: grayscale(0.85) opacity(0.55); cursor: default; transform: none; }
.ikc .icon-btn { width: ${TOUCH.comfy}px; height: ${TOUCH.comfy}px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: ${PAPER}; }
.ikc .icon-btn svg { width: 26px; height: 26px; }
.ikc .boot-bar { width: 260px; height: 12px; border: 1.5px solid ${INK}; border-radius: 6px; overflow: hidden; background: ${PAPER}; }
.ikc .boot-bar i { display: block; height: 100%; width: 0; background: repeating-linear-gradient(-45deg, var(--teal-d) 0 2px, var(--teal) 2px 6px); transition: width 0.2s; }
.ikc .toast { position: absolute; left: 50%; top: 18%; z-index: 6; transform: translate(-50%, 0); ${PLATE} padding: 12px 26px; font-size: 26px; font-style: italic; font-weight: 600; pointer-events: none;
  display: flex; align-items: center; gap: 12px; max-width: calc(100% - 16px); box-sizing: border-box;
  animation: ikc-toast 2.4s ease both; }
.ikc .toast small { display: block; font-style: normal; font-variant: small-caps; letter-spacing: 0.12em; font-size: 14px; color: var(--dim); }
.ikc .toast canvas { flex: none; margin: -4px 0 -4px -8px; }
.ikc .toast .tx { display: block; min-width: 0; overflow-wrap: anywhere; line-height: 1.12; }
@keyframes ikc-toast { 0% { opacity: 0; transform: translate(-50%, 16px) scale(0.92); } 10%, 82% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -10px); } }
`;

const CSS_MENU = `
.ikc .menu { position: absolute; inset: 0; background-size: cover; background-position: 62% 50%; }
.ikc .menu-box { position: absolute; left: clamp(24px, 6vw, 110px); top: clamp(24px, 10vh, 120px); display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }
.ikc .wordmark { font: italic 600 clamp(64px, 10vw, 136px)/0.86 ${SERIF}; letter-spacing: -0.01em; color: ${INK}; text-shadow: 0 1px 0 rgba(255,255,255,0.6); }
.ikc .wordmark b { font-weight: 700; color: var(--teal-d); }
.ikc .tagline { font-size: clamp(18px, 1.6vw, 24px); font-style: italic; max-width: 26ch; }
.ikc .plate-no { font-variant: small-caps; letter-spacing: 0.22em; font-size: 15px; color: var(--dim); }
.ikc .menu-box .note { max-width: min(30ch, 44vw); padding: 2px 8px; border-radius: 6px; background: rgba(251, 246, 232, 0.8); }
.ikc .menu-actions { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
.ikc .corner { position: absolute; right: max(14px, env(safe-area-inset-right)); top: max(14px, env(safe-area-inset-top)); display: flex; gap: 10px; z-index: 5; }
`;

const CSS_MAP = `
.ikc .chapter { width: min(1040px, 100%); }
.ikc .chapter-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
.ikc .chapter-head { padding: 12px 14px; border: 1.5px solid ${INK}; border-radius: 10px; background: linear-gradient(90deg, rgba(251, 246, 232, 0.96) 28%, rgba(251, 246, 232, 0.55) 60%, rgba(251, 246, 232, 0.12)), var(--art, none) center / cover; }
.ikc .chapter-head .dim { background: rgba(251, 246, 232, 0.82); padding: 2px 8px; border-radius: 6px; }
.ikc .chapters { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
.ikc .chip { font: 600 17px ${SERIF}; min-height: ${TOUCH.min}px; padding: 0 14px; border: 1.5px solid ${INK}; border-radius: 999px; background: ${PAPER}; display: inline-flex; align-items: center; gap: 8px; color: inherit; cursor: pointer; }
.ikc .chip.on { background: var(--water); }
.ikc .chip { white-space: nowrap; }
.ikc .chip svg { width: 20px; height: 20px; flex: none; }
.ikc .chip .dim { font-size: 14px; font-style: italic; }
.ikc .chip[disabled] { opacity: 0.55; cursor: default; }
.ikc .card-plate { display: grid; grid-template-columns: 230px 1fr; gap: 24px; max-width: min(760px, 96vw); align-items: center; }
.ikc .specimen { position: relative; width: 230px; height: 230px; border-radius: 50%; background: var(--water); box-shadow: inset 0 0 0 2px ${INK}, inset 0 0 0 7px ${PAPER}, inset 0 0 0 8px ${INK}, inset 0 0 30px rgba(61, 103, 116, 0.35); overflow: hidden; }
.ikc .specimen canvas { position: absolute; inset: 0; width: 100% !important; height: 100% !important; }
.ikc .caption { font-style: italic; font-size: 15px; color: var(--dim); text-align: center; margin-top: 6px; }
.ikc .goal { display: flex; gap: 10px; align-items: baseline; padding: 10px 14px; border-left: 3px double ${INK}; background: rgba(201, 224, 222, 0.45); font-weight: 600; }
@media (min-width: 1200px) and (min-height: 800px) { .ikc .card-plate, .ikc .screen.card .plate { transform: scale(1.22); max-height: calc(100% / 1.22); } }
.ikc .offer-price { font: italic 700 34px ${SERIF}; }
`;

const CSS_HUD = `
.ikc .hud { position: absolute; z-index: 3; pointer-events: none; }
.ikc .hud > * { pointer-events: auto; }
.ikc .hud-top { left: 0; right: 0; top: 0; height: 72px; display: flex; align-items: center; gap: 22px; padding: 0 18px; ${PLATE} border-width: 0 0 2px; box-shadow: inset 0 -5px 0 ${PAPER}, inset 0 -6px 0 ${INK}, 0 8px 16px -10px rgba(40,30,20,0.5); }
.ikc .hearts { display: flex; gap: 3px; align-items: center; }
.ikc .hearts svg { width: 30px; height: 28px; }
.ikc .hearts svg.off { opacity: 0.28; filter: grayscale(1); }
.ikc .hearts svg.pop { animation: ikc-heart 0.5s ease; }
@keyframes ikc-heart { 40% { transform: scale(1.4) rotate(-10deg); } }
.ikc .lives { display: flex; gap: 2px; align-items: center; font-variant: small-caps; font-size: 15px; letter-spacing: 0.08em; color: var(--dim); }
.ikc .lives svg { width: 22px; height: 22px; }
.ikc .goalbox { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.ikc .goalbox .g { font-weight: 600; font-size: 18px; line-height: 1.1; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.ikc .goalbox .g b { font-style: italic; color: var(--teal-d); margin-left: 6px; }
.ikc .growth { position: relative; height: 14px; border: 1.5px solid ${INK}; border-radius: 8px; background: ${PAPER}; overflow: hidden; max-width: 520px; }
.ikc .growth i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: repeating-linear-gradient(-50deg, var(--moss) 0 3px, #a9c77d 3px 7px); border-right: 1.5px solid ${INK}; transition: width 0.25s; }
.ikc .growth u { position: absolute; top: 0; bottom: 0; width: 1px; background: ${INK}; opacity: 0.6; }
.ikc .growth.full i { animation: ikc-glowbar 0.8s ease infinite alternate; }
@keyframes ikc-glowbar { to { filter: brightness(1.2); } }
.ikc .stepdots { display: inline-flex; gap: 4px; margin-left: 8px; vertical-align: 1px; }
.ikc .stepdots s { width: 9px; height: 9px; border-radius: 50%; border: 1.3px solid ${INK}; background: ${PAPER}; text-decoration: none; }
.ikc .stepdots s.on { background: var(--teal-d); }
.ikc .dna { display: flex; align-items: center; gap: 6px; font: italic 700 24px ${SERIF}; min-width: 74px; }
.ikc .dna svg { width: 22px; height: 30px; }
.ikc .dna.bump { animation: ikc-bump 0.3s ease; }
@keyframes ikc-bump { 50% { transform: scale(1.18); } }
.ikc .tools { display: flex; gap: 10px; }
.ikc .actions { position: absolute; right: 22px; bottom: 22px; display: flex; gap: 14px; align-items: flex-end; }
.ikc .act { position: relative; width: 76px; height: 76px; border-radius: 50%; border: 2px solid ${INK}; background: ${PAPER} ${GRAIN}; box-shadow: inset 0 0 0 4px ${PAPER}, inset 0 0 0 5px ${INK}, 0 4px 0 ${INK}; cursor: pointer; padding: 0; display: flex; align-items: center; justify-content: center; }
.ikc .act canvas { width: 62px; height: 62px; pointer-events: none; }
.ikc .act .key { position: absolute; right: -4px; top: -6px; min-width: 22px; height: 22px; border-radius: 6px; border: 1.3px solid ${INK}; background: ${PAPER}; font: 600 14px/19px ${SERIF}; }
.ikc .act svg.cd { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); pointer-events: none; transform: rotate(-90deg); }
.ikc .act svg.cd circle { fill: none; stroke: rgba(27,26,31,0.55); stroke-width: 6; }
.ikc .act.cooling canvas { opacity: 0.45; }
.ikc .act .lbl { position: absolute; bottom: -24px; left: 50%; transform: translateX(-50%); font-variant: small-caps; letter-spacing: 0.1em; font-size: 14px; white-space: nowrap; }
.ikc .divide { width: 96px; height: 96px; background-color: #efe4c6; }
.ikc.no-divide .divide { display: none; }
.ikc .divide[disabled] { opacity: 0.55; cursor: default; }
.ikc .divide.lit { background-color: #f6dc8c; animation: ikc-lit 1.1s ease-in-out infinite; }
@keyframes ikc-lit { 0%, 100% { box-shadow: inset 0 0 0 4px #f6dc8c, inset 0 0 0 5px ${INK}, 0 4px 0 ${INK}, 0 0 0 0 rgba(239, 205, 98, 0.8); } 50% { box-shadow: inset 0 0 0 4px #f6dc8c, inset 0 0 0 5px ${INK}, 0 4px 0 ${INK}, 0 0 0 14px rgba(239, 205, 98, 0); } }
.ikc .divide .meter { position: absolute; inset: 10px; border-radius: 50%; background: conic-gradient(rgba(152, 114, 38, 0.35) var(--m, 0%), transparent 0); pointer-events: none; }
.ikc .stick-zone { display: none; }
.ikc.playing:not(.phone) .stage { top: 72px; }
.ikc .pickup { position: absolute; left: 50%; top: 2%; z-index: 7; transform: translateX(-50%); ${PLATE} padding: 10px 26px 12px 14px; max-width: min(92%, 640px); display: grid; grid-template-columns: auto 1fr; grid-auto-flow: dense; column-gap: 14px; align-items: center; text-align: left; pointer-events: none; animation: ikc-pickup 0.32s cubic-bezier(0.2, 1.3, 0.4, 1) both; transition: opacity 0.4s ease; }
/* a short, wide banner (owner 2026-11-30): picture left, words right, so it never reaches the player in the middle */
.ikc .pickup > * { grid-column: 2; }
.ikc .pickup .pk-pic { grid-column: 1; grid-row: 1 / span 5; }
.ikc .pickup.out { opacity: 0; }
.ikc .pickup .pk-kicker { font-variant: small-caps; letter-spacing: 0.14em; font-size: 15px; color: var(--dim); }
.ikc .pickup .pk-pic { display: block; line-height: 0; align-self: center; }
.ikc .pickup .pk-name { font-size: 28px; font-style: italic; font-weight: 700; line-height: 1.1; overflow-wrap: anywhere; }
.ikc .pickup .pk-what { font-size: 18px; line-height: 1.2; }
.ikc .pickup .pk-how { font-size: 15px; color: var(--dim); font-style: italic; line-height: 1.2; }
.ikc .pickup .pk-note { font-size: 14px; color: var(--dim); line-height: 1.2; margin-top: 2px; }
@keyframes ikc-pickup { 0% { opacity: 0; transform: translateX(-50%) scale(0.85); } 100% { opacity: 1; transform: translateX(-50%) scale(1); } }
@media (prefers-reduced-motion: reduce) { .ikc .pickup { animation: none; transition: none; } }
.ikc.phone .pickup { top: 0; padding: 6px 18px 8px 10px; column-gap: 10px; max-width: 70%; }
.ikc.phone .pickup .pk-kicker { font-size: 14px; }
.ikc.phone .pickup .pk-name { font-size: 20px; }
.ikc.phone .pickup .pk-what { font-size: 16px; }
.ikc.phone .pickup .pk-how, .ikc.phone .pickup .pk-note { font-size: 14px; }
.ikc .toasts { position: absolute; inset: 0; z-index: 6; pointer-events: none; }
.ikc.playing:not(.phone) .toasts { top: 72px; }
.ikc.phone .toasts { left: 150px; right: 118px; }
.ikc.phone .hud-top { display: none; }
.ikc.phone .stage { left: 150px; right: 118px; }
.ikc.phone .side { position: absolute; top: 0; bottom: 0; display: flex; flex-direction: column; gap: 8px; padding: max(8px, env(safe-area-inset-top)) 8px max(8px, env(safe-area-inset-bottom)); ${PLATE} border-width: 0; }
.ikc.phone .side.left { left: 0; width: 150px; padding-left: max(8px, env(safe-area-inset-left)); box-shadow: inset -2px 0 0 ${INK}, inset -7px 0 0 ${PAPER}, inset -8px 0 0 ${INK}; }
.ikc.phone .side.right { right: 0; width: 118px; align-items: center; padding-right: max(8px, env(safe-area-inset-right)); box-shadow: inset 2px 0 0 ${INK}, inset 7px 0 0 ${PAPER}, inset 8px 0 0 ${INK}; }
.ikc .side { display: none; }
.ikc.phone .side { display: flex; }
/* The water runs the full width (owner 2026-11-30: no paper columns blocking the sides); the HUD floats over it.
   Left: one small paper card (hearts, goal, protein) with the stick below; right: bare buttons. Only the pieces take touches. */
.ikc.phone .stage { left: 0; right: 0; }
.ikc.phone .side { background: none; box-shadow: none; pointer-events: none; }
.ikc.phone .side > * { pointer-events: auto; }
.ikc.phone .side.left { top: max(6px, env(safe-area-inset-top)); bottom: auto; left: max(6px, env(safe-area-inset-left)); width: 146px; padding: 6px 8px 7px; background: rgba(246, 240, 226, 0.86); border: 1.5px solid ${INK}; border-radius: 10px; box-shadow: 0 2px 0 rgba(27, 26, 31, 0.35); }
.ikc.phone .side.right { width: auto; padding-left: 0; box-shadow: none; }
/* Part buttons and Divide in the thumb's corner: the main part button lowest, Divide on top; a short screen wraps them leftwards, never up into sound/pause. */
.ikc.phone .side.right .acts { margin-top: auto; align-self: flex-end; flex-direction: column-reverse; flex-wrap: wrap-reverse; align-content: flex-start; max-height: calc(100% - 76px); column-gap: 10px; }
.ikc.phone .side.right .acts .divide { margin-top: 0; }
.ikc.phone .actions { display: none; }
.ikc.phone .hearts svg { width: 22px; height: 20px; }
.ikc.phone .lives svg { width: 18px; height: 18px; }
.ikc.phone .goalbox .g { font-size: 14px; line-height: 1.05; -webkit-line-clamp: 6; }
.ikc.phone .side.left { gap: 4px; }
.ikc.phone .goalbox { gap: 3px; }
.ikc.phone .dna { font-size: 18px; }
.ikc.phone .dna svg { width: 18px; height: 24px; }
.ikc.phone .side .act { width: 60px; height: 60px; }
.ikc.phone .side .act canvas { width: 48px; height: 48px; }
.ikc.phone .side .act .key { display: none; }
.ikc.phone .side .act .lbl { position: static; transform: none; display: none; }
.ikc.phone .side .divide { width: 76px; height: 76px; margin-top: auto; }
/* the stick shows on every touch screen (owner 2026-11-30: tablets had none and touch never steers by pointer): bottom left of the water, or on a phone the foot of the left panel */
.ikc.touch .stick-zone { display: block; position: absolute; z-index: 4; left: max(24px, env(safe-area-inset-left)); bottom: max(24px, env(safe-area-inset-bottom)); width: ${STICK_MIN.base + 8}px; height: ${STICK_MIN.base + 8}px; touch-action: none; }
.ikc.phone .stick-zone { left: calc(max(8px, env(safe-area-inset-left)) + 3px); bottom: max(8px, env(safe-area-inset-bottom)); }
.ikc .stick-base { position: absolute; inset: 4px; border-radius: 50%; border: 2px solid ${INK}; background: radial-gradient(circle, rgba(201,224,222,0.7), rgba(201,224,222,0.25)); box-shadow: inset 0 0 0 5px ${PAPER}, inset 0 0 0 6px rgba(27,26,31,0.5); }
.ikc .stick-knob { position: absolute; left: 50%; top: 50%; width: ${STICK_MIN.knob + 8}px; height: ${STICK_MIN.knob + 8}px; margin: -${(STICK_MIN.knob + 8) / 2}px; border-radius: 50%; border: 2px solid ${INK}; background: var(--teal); box-shadow: 0 3px 0 ${INK}; }
.ikc .turn { display: none; position: absolute; inset: 0; z-index: 9; align-items: center; justify-content: center; background: rgba(231, 225, 211, 0.96); }
@media (orientation: portrait) and (pointer: coarse) and (max-width: 499px) { .ikc .turn { display: flex; } }
`;

const CSS_PHONE = `
@media ${PHONE_MEDIA} {
  .ikc { font-size: 17px; }
  .ikc .screen { padding-top: max(8px, env(safe-area-inset-top)); padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .ikc .plate { padding: 14px 18px 20px; }
  .ikc .plate.col.center { gap: 6px; }
  .ikc .rule { margin: 8px 0; }
  .ikc .title { font-size: 28px; }
  .ikc .kicker { font-size: 14px; }
  .ikc .wordmark { font-size: 76px; }
  .ikc .menu-box { top: 18px; left: 22px; gap: 10px; }
  .ikc .chapter-head { margin-bottom: 8px; padding: 6px 8px; }
  .ikc .chapter-head .dim { display: none; }
  .ikc .chapters { margin-top: 8px; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 2px; }
  .ikc .chip { font-size: 16px; }
  .ikc .chip .dim { display: none; }
  .ikc .card-plate { grid-template-columns: 150px 1fr; gap: 16px; }
  .ikc .specimen { width: 150px; height: 150px; }
  .ikc .btn { font-size: 19px; }
  .ikc .btn.big { font-size: 22px; min-height: 52px; }
  .ikc .toast { font-size: 20px; top: 10%; }
}
`;

export const CSS = CSS_BASE + CSS_MENU + CSS_MAP + CSS_TRAIL + CSS_HUD + CSS_EDITOR + CSS_PHONE;
