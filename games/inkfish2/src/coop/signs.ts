/** Signs in the sea: a ring where somebody should be, and a few words over it. One that is out of the picture waits at its edge and points there. */
import * as THREE from 'three';
import { makeGate } from '../engine/things';
import { el } from '../ui/dom';
import { edgeOf, HINT_WIDE, type TeamHint } from './hint';

const FREE = '#46ffe8';
const TAKEN = '#ffc85a';
interface Sign { readonly ring: ReturnType<typeof makeGate>; readonly tag: HTMLElement; readonly arrow: HTMLElement; readonly words: HTMLElement }
export interface Signs { /** Once the camera has moved. */ pin(camera: THREE.Camera, hints: readonly TeamHint[]): void }

export function makeSigns(group: THREE.Object3D, ui: HTMLElement): Signs {
  const signs: Sign[] = [];
  const v = new THREE.Vector3();
  function add(): Sign {
    const [tag, arrow, words] = [el('div', 'sign'), el('i'), el('span')];
    tag.append(arrow, words);
    ui.prepend(tag);
    const sign = { ring: makeGate(group, 0, 0, HINT_WIDE, FREE), tag, arrow, words };
    signs.push(sign);
    return sign;
  }
  return {
    pin(camera, hints) {
      while (signs.length < hints.length) add();
      signs.forEach(({ ring, tag, arrow, words }, i) => {
        const h = hints[i];
        ring.mesh.visible = h !== undefined;
        // A friend is there already: the ring turns gold, and nobody else has to go.
        tag.hidden = !h || (h.taken && !h.yours);
        if (!h) return;
        ring.mesh.position.set(h.x, h.y, -0.4);
        ring.open.value = h.taken ? 0.5 : 0.25;
        ((ring.mesh.material as THREE.ShaderMaterial).uniforms['uC']!.value as THREE.Color).set(h.taken ? TAKEN : FREE);
        const text = h.yours ? 'Stay here' : h.text;
        if (words.textContent !== text) words.textContent = text;
        tag.classList.toggle('taken', h.taken);
        v.set(h.x, h.y + HINT_WIDE, 0).project(camera);
        const at = edgeOf(((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight, window.innerWidth, window.innerHeight);
        arrow.hidden = at.turn === undefined;
        tag.classList.toggle('right', at.turn !== undefined && Math.cos(at.turn) > 0);
        if (at.turn !== undefined) arrow.style.transform = `rotate(${at.turn}rad)`;
        tag.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, ${at.turn === undefined ? '-100%' : '-50%'})`;
      });
    },
  };
}
