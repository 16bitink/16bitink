import * as THREE from 'three';
import { sound } from '../audio/sound';
import { tex } from '../engine/assets';
import type { Lamp } from '../engine/glow';
import { gain } from './food';
import { setLamp, type World } from './world';

/** Sky rays glide over the water. Only a leap reaches them, and they are worth more than a fish. */
const FEWEST = 3;
/** One for this much water, so a wide sea is not an empty sky. */
const APART = 25;
const WORTH = 3;
const SPAN = 2.3;
const LOW = 1.5;
const HIGH = 3.6;
/** Where bubble springs throw you higher, the rays fly higher too. */
const HIGH_OVER_SPRINGS = 6.6;
const AWAY = 9;
const GOLD = '#ffd05a';

interface Flyer { readonly mesh: THREE.Group; readonly lamp: Lamp; readonly flap: { value: number }; readonly above: number; x: number; y: number; dir: number; speed: number; away: number }

function makeRay(parent: THREE.Object3D): { mesh: THREE.Group; flap: { value: number } } {
  const flap = { value: 0 };
  // The picture shows the animal from above with its head up. It is laid along the flight and banked, so its back faces us.
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 16, 8),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: tex('ray') }, uFlap: flap },
      vertexShader: `uniform float uFlap; varying vec2 vU; void main(){ vU=uv; vec3 q=position; float s=abs(q.x)*2.;
        q.z+=pow(s,1.5)*.26*sin(uFlap-s*.9); q.x*=1.-.16*s*abs(sin(uFlap-s*.9)); q.x+=.05*sin(uFlap*.6+q.y*7.)*smoothstep(0.,-.5,q.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ vec4 c=texture2D(map,vU); if(c.a<.05) discard; float hi=max(c.r,max(c.g,c.b));
        gl_FragColor=vec4(c.rgb*(1.05+.9*smoothstep(.55,1.,hi)),c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  sheet.rotation.z = -Math.PI / 2;
  sheet.renderOrder = 3;
  const bank = new THREE.Group();
  bank.rotation.x = -0.5;
  bank.add(sheet);
  const mesh = new THREE.Group();
  mesh.add(bank);
  parent.add(mesh);
  return { mesh, flap };
}

export function makeFlyers(w: World): (dt: number, t: number) => void {
  const { level, place } = w;
  const { left, right } = level.world;
  const clear = (x: number, y: number): boolean => place.field.solid(x, y) > 1.2;
  const high = level.springs ? HIGH_OVER_SPRINGS : HIGH;
  const count = Math.max(FEWEST, Math.round((right - left) / APART));
  const flyers = Array.from({ length: count }, (_, i): Flyer => {
    const above = LOW + ((high - LOW) * i) / (count - 1);
    const y = level.surface + above;
    let x = left + 5 + ((right - left - 10) * (i + 0.5)) / count;
    while (!clear(x, y) && x > left + 4) x -= 1;
    return { ...makeRay(place.group), lamp: place.lamp(x, y, 0.3, GOLD, 1.6, 1.7, { shine: 0.5, behind: 1 }), above, x, y, dir: i % 2 ? 1 : -1, speed: 1.6 + i * 0.35, away: 0 };
  });

  function caught(f: Flyer): void {
    f.away = AWAY;
    f.mesh.visible = false;
    setLamp(f.lamp, 0, 0);
    place.burst(f.x, f.y, GOLD, 60, 6, 1.2);
    w.you.chomp = w.you.flash = 1;
    w.you.gape.value *= 0.3;
    w.you.shut = 0.13;
    sound.play('chomp', { pitch: 1.15 });
    w.hold = 0.07;
    w.kick = Math.max(w.kick, 0.1);
    w.say('You caught a sky ray!');
    w.rays++;
    gain(w, WORTH * (1 + w.own.ray * 0.6));
  }

  return (dt, t) => {
    const { you, lips } = w;
    for (const f of flyers) {
      if (f.away > 0) {
        f.away -= dt;
        if (f.away > 0) continue;
        f.mesh.visible = true;
        setLamp(f.lamp, 1.6, 1.7);
      }
      if (!clear(f.x + f.dir * 2.5, f.y) || f.x + f.dir * 4 < left || f.x + f.dir * 4 > right) f.dir *= -1;
      f.x += f.dir * f.speed * dt;
      f.y = level.surface + f.above + Math.sin(t * 0.9 + f.above * 3) * 0.35;
      f.flap.value += dt * 5.5;
      f.mesh.position.set(f.x, f.y, 0);
      f.mesh.scale.set(SPAN * f.dir, SPAN, SPAN);
      f.lamp.p.set(f.x, f.y, 0.3);
      if (w.air <= 0) continue;
      const gap = Math.min(Math.hypot(f.x - lips.x, f.y - lips.y), Math.hypot(f.x - you.root.position.x, f.y - you.root.position.y));
      you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1, 3.5));
      if (gap < 0.65 + you.size * 0.8 + w.own.ray * 0.5) caught(f);
    }
  };
}
