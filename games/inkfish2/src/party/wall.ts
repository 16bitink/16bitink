/** The freezing water that closes in from both sides: a curtain of cold light, and pale water behind it. */
import * as THREE from 'three';
import { shared } from '../engine/sea';

const WIDE = 60;
const DEPTH = 2.4;
/** The light also shines a little way into the warm water. */
const GLOW = 6;
export interface Wall { /** `warm` is how far from the middle the water is still good. */ show(warm: number | null): void }

export function makeWall(parent: THREE.Object3D, middle: number, bottom: number, surface: number): Wall {
  const tall = surface - bottom;
  const sides = [-1, 1].map((side) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, tall), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uSide: { value: side }, uSize: { value: new THREE.Vector2(WIDE, tall) } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uSide; uniform vec2 uSize; varying vec2 vU;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
        void main(){
          float y=vU.y*uSize.y, x=(uSide>0.?vU.x:1.-vU.x)*uSize.x-${GLOW.toFixed(1)};
          x+=.5*sin(y*.7+uTime*.8)+.3*sin(y*1.7-uTime*1.3);
          float rays=.45+.55*noise(vec2(y*2.2+uTime*.3,x*.25-uTime*.5));
          float edge=exp(-abs(x)*1.6)*(.55+.5*rays), veil=smoothstep(-1.,5.,x)*(.13+.06*noise(vec2(x*.4-uTime*.4,y*.4)));
          vec2 g=vec2(x*.9+sin(uTime*.5+y*.4)*.4,y*.9+uTime*.7), c=floor(g); float h=hash(c);
          float flake=h>.72?smoothstep(.11,.02,length(fract(g)-.5-.25*vec2(sin(h*40.),cos(h*60.))))*smoothstep(.2,2.,x):0.;
          float fade=smoothstep(0.,.03,vU.y)*smoothstep(1.,.985,vU.y);
          gl_FragColor=vec4(mix(vec3(.35,.75,1.),vec3(.85,.97,1.),edge)*(edge+veil+flake*.6)*fade,1.); }`,
    }));
    m.position.set(0, bottom + tall / 2, DEPTH);
    m.renderOrder = 4;
    m.visible = false;
    parent.add(m);
    return { m, side };
  });
  let shown: number | undefined;
  return {
    show(warm) {
      for (const { m } of sides) m.visible = warm !== null;
      if (warm === null) return;
      // The news comes in small steps; the curtain glides.
      shown = shown === undefined ? warm : shown + (warm - shown) * 0.05;
      for (const { m, side } of sides) m.position.x = middle + side * (shown - GLOW + WIDE / 2);
    },
  };
}
