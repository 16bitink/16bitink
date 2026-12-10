import { DRAG } from './dragPad';

/**
 * The stick strip (src/ui/dragPad.ts) in the ink look: a paper rail with an
 * inked rim, arrows at both ends and a grip in the middle. Faded at rest,
 * full while a thumb is on it; the arrow it steers to lights up and the grip leans that way.
 */
const R = DRAG.rail / 2;

export const CSS_DRAG = `
.ikb .drag-pad { position: absolute; z-index: 3; touch-action: none; pointer-events: auto; }
.ikb .drag-rail { position: absolute; left: ${DRAG.inset}px; right: ${DRAG.inset}px; top: 50%; height: ${DRAG.rail}px; margin-top: ${-R}px;
  border: 3px solid var(--ink); border-radius: ${R}px ${R - 4}px ${R + 2}px ${R - 2}px;
  background: rgba(244, 237, 220, 0.9); box-shadow: 2px 3px 0 rgba(27, 26, 31, 0.85); opacity: 0.55; transition: opacity 0.15s; pointer-events: none; }
.ikb .drag-pad.active .drag-rail { opacity: 1; }
.ikb .drag-arrow { position: absolute; top: 50%; margin-top: -9px; border: 9px solid transparent; opacity: 0.5; }
.ikb .drag-arrow.l { left: 14px; border-right: 12px solid var(--ink); border-left: 0; }
.ikb .drag-arrow.r { right: 14px; border-left: 12px solid var(--ink); border-right: 0; }
.ikb .drag-grip { position: absolute; top: 50%; left: 50%; width: 30px; height: 20px; margin: -10px 0 0 -15px; opacity: 0.45;
  background: repeating-linear-gradient(90deg, var(--ink) 0 3px, transparent 3px 9px); transition: transform 0.08s; }
.ikb .drag-pad.go-l .drag-arrow.l, .ikb .drag-pad.go-r .drag-arrow.r { opacity: 1; }
.ikb .drag-pad.go-l .drag-grip { transform: translateX(-14px); }
.ikb .drag-pad.go-r .drag-grip { transform: translateX(14px); }
`;
