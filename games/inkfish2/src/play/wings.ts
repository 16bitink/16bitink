/** Flying animals. A photo from above is wrapped round a body with real thickness; its wings hang at the sides and bend on the graphics chip. */
import * as THREE from 'three';
import { tex } from '../engine/assets';
import { shared, type Val } from '../engine/sea';
import { FLIER_BODIES, halfAt, type FlierBody, type FlierName } from './flierBodies';

export interface Wings {
  /** Place, size and direction. Its x axis is the flight. */
  readonly root: THREE.Group;
  /** Moves the wings on, and rolls the body a little with them. */
  beat(by: number): void;
  /** 0 to 1: a red tinge, for what you cannot eat yet. */
  readonly dread: Val<number>;
  /** 0 to 1: the glowing cracks flare. */
  readonly fury: Val<number>;
}

const ROUND = 20;
const SMOOTH = 40;
/** The nose turns towards us, and the body rolls this much with its wings. */
const TURN = 0.3;
const ROLL = 0.13;

/** `aBody` is the half width of the body beside each point; the wings start there. `aSide` points out of the body, 0 on the wings. */
function geometry(points: number[], uvs: number[], halves: number[], sides: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aBody', new THREE.Float32BufferAttribute(halves, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 2));
  g.setIndex(index);
  return g;
}
const quads = (rows: number, across: number): number[] =>
  Array.from({ length: rows * across }, (_, k) => {
    const a = Math.floor(k / across) * (across + 1) + (k % across);
    return [a, a + across + 1, a + 1, a + 1, a + across + 1, a + across + 2];
  }).flat();

/** A tube from nose to tail. The picture runs from the back down to the side, and mirrored on under the belly. */
function trunk({ body, tall }: FlierBody): THREE.BufferGeometry {
  const [first, last] = [body[0]![0], body.at(-1)![0]];
  const [points, uvs, halves, sides]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let j = 0; j <= SMOOTH; j++) {
    const at = first + (last - first) * (j / SMOOTH) ** 1.25;
    const half = halfAt(body, Math.min(at, last));
    for (let i = 0; i <= ROUND; i++) {
      const a = (i / ROUND) * Math.PI * 2;
      const [out, up] = [Math.sin(a), Math.cos(a)];
      const turn = a > Math.PI ? a - Math.PI * 2 : a;
      const across = Math.sign(turn) * (1 - Math.abs(1 - Math.abs(turn) / (Math.PI / 2)));
      points.push(out * half, 0.5 - at, up * half * tall);
      uvs.push(0.5 + across * half * 0.94, 1 - at);
      halves.push(half);
      sides.push(out, up);
    }
  }
  return geometry(points, uvs, halves, sides, quads(SMOOTH, ROUND));
}
const WING_ROWS = 32;
const WING_ACROSS = 28;
function sheet({ body }: FlierBody): THREE.BufferGeometry {
  const [points, uvs, halves, sides]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let j = 0; j <= WING_ROWS; j++) for (let i = 0; i <= WING_ACROSS; i++) {
    const [u, at] = [i / WING_ACROSS, j / WING_ROWS];
    points.push(u - 0.5, 0.5 - at, 0);
    uvs.push(u, 1 - at);
    halves.push(halfAt(body, at));
    sides.push(0, 0);
  }
  return geometry(points, uvs, halves, sides, quads(WING_ROWS, WING_ACROSS));
}

const VERTEX = `uniform float uFlap,uRipple; attribute float aBody; attribute vec2 aSide; varying vec2 vU; varying vec3 vN,vT,vB,vP; varying float vUnder;
  vec3 bend(vec3 q){
    float s=max(0.,abs(q.x)-aBody*.9)/(.5-aBody*.9), side=sign(q.x);
    // Beating: the tip follows the shoulder, and pulls in as it goes up or down.
    float up=sin(uFlap-s*1.1), beat=1.-uRipple;
    q.z+=beat*(pow(s,1.35)*.36*up+.05*s-.1*s*s); q.x-=beat*side*s*s*.1*abs(up);
    // The back edge of a wing trails behind the front edge.
    q.z-=beat*s*.16*cos(uFlap-s*1.1)*(.12-q.y)*2.;
    // A frill: waves run along it to the tail, on both sides in turn.
    float w=max(0.,abs(q.x)-aBody*.9);
    q.z+=uRipple*w*(.75*sin(uFlap*1.4+q.y*27.+side*.5)-.2);
    // The whole body follows, most of all the tail.
    q.z+=(.012+.05*uRipple+.05*smoothstep(0.,-.5,q.y))*sin(uFlap*.7+q.y*6.); q.x+=.03*sin(uFlap*.5+q.y*6.)*smoothstep(.1,-.5,q.y);
    return q; }
  void main(){ vU=uv; vUnder=smoothstep(.15,-.7,aSide.y); const float e=.012;
    vec3 q=bend(position); mat3 m=mat3(modelMatrix);
    vT=normalize(m*(bend(position+vec3(e,0.,0.))-bend(position-vec3(e,0.,0.)))); vB=normalize(m*(bend(position+vec3(0.,e,0.))-bend(position-vec3(0.,e,0.))));
    vN=dot(aSide,aSide)>.1?normalize(m*vec3(aSide.x,0.,aSide.y)):vec3(0.);
    vec4 p=modelMatrix*vec4(q,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
const FRAGMENT = `uniform sampler2D map; uniform float uDread,uFury,uTrunk,uFlash; uniform vec3 uDry,uFar; varying vec2 vU; varying vec3 vN,vT,vB,vP; varying float vUnder;
  float lum(vec2 u){ return dot(texture2D(map,u).rgb,vec3(.35,.45,.2)); }
  void main(){ vec4 c=texture2D(map,vU); if(uTrunk>.5) c.a=1.; if(c.a<.06) discard;
    vec3 V=normalize(cameraPosition-vP), N=uTrunk>.5?normalize(vN):normalize(cross(vT,vB)); if(uTrunk<.5&&dot(N,V)<0.) N=-N;
    // Skin, veins and plates stand out a little.
    const float d=.004; N=normalize(N-(vT*(lum(vU+vec2(d,0.))-lum(vU-vec2(d,0.)))+vB*(lum(vU+vec2(0.,d))-lum(vU-vec2(0.,d))))*.55);
    vec3 L=normalize(vec3(-.45,.8,.42)); vec3 sun=mix(vec3(1.),uDry/max(max(uDry.r,uDry.g),max(uDry.b,.01)),.45);
    float day=dot(N,L), hi=max(c.r,max(c.g,c.b)), shine=smoothstep(.6,1.,hi);
    vec3 light=sun*(max(day,0.)*1.25)+mix(uFar*.45+.12,sun*.5+.1,N.y*.5+.5);
    // Thin wings let the light from the far side through.
    light+=(1.-uTrunk)*sun*max(-day,0.)*.55;
    vec3 k=c.rgb*light*(1.-.4*vUnder)+c.rgb*shine*(.75+2.4*uFury)*(1.-.6*vUnder);
    float edge=pow(1.-max(dot(N,V),0.),3.); k+=sun*edge*(.12+.3*uTrunk)*smoothstep(-.3,.6,N.y);
    k+=sun*pow(max(dot(N,normalize(L+V)),0.),38.)*.38*(uTrunk*.7+.3)+uFlash*c.rgb*.5;
    k=mix(k,vec3(1.,.13,.16)*(.2+hi*.7)*(.45+.6*max(day,0.)),uDread*.55);
    gl_FragColor=vec4(k,c.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function makeWings(parent: THREE.Object3D, picture: FlierName, bank: number): Wings {
  const look = FLIER_BODIES[picture];
  const [flap, dread, fury] = [{ value: 0 }, { value: 0 }, { value: 0 }];
  const tilt = new THREE.Group();
  const part = (shape: THREE.BufferGeometry, solid: boolean): void => {
    const uniforms = { map: { value: tex(picture) }, uFlap: flap, uDread: dread, uFury: fury, uRipple: { value: look.move === 'ripple' ? 1 : 0 }, uTrunk: { value: solid ? 1 : 0 }, uDry: shared.uDry, uFar: shared.uFar, uFlash: shared.uFlash };
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ transparent: true, depthWrite: solid, side: THREE.DoubleSide, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
    mesh.rotation.z = -Math.PI / 2;
    // The body first: it hides what lies behind it.
    mesh.renderOrder = solid ? 3 : 3.1;
    // The wings reach farther than the shape at rest.
    mesh.frustumCulled = false;
    tilt.add(mesh);
  };
  part(trunk(look), true);
  part(sheet(look), false);
  tilt.rotation.x = -bank;
  const turn = new THREE.Group();
  turn.rotation.y = -TURN;
  turn.add(tilt);
  const root = new THREE.Group();
  root.add(turn);
  parent.add(root);
  const beat = (by: number): void => {
    flap.value += by;
    tilt.rotation.x = -bank + Math.sin(flap.value * 0.31) * ROLL;
  };
  return { root, beat, dread, fury };
}
