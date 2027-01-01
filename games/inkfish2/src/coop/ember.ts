/** The ember: a lump of coal with fire in its cracks. The warmer it gets, the more of the crust glows. */
import * as THREE from 'three';
import { shared } from '../engine/sea';

const NOISE = `float hash(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

export function makeEmber(parent: THREE.Object3D, x: number, y: number, r: number): { mesh: THREE.Mesh; heat: { value: number } } {
  const heat = { value: 0 };
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(r, 24),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, uHeat: heat },
      vertexShader: `varying vec3 vP,vN,vV; ${NOISE}
        void main(){ vP=normalize(position); vec3 p=position*(.84+.32*noise(vP*2.3+4.)); vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime,uHeat; varying vec3 vP,vN,vV; ${NOISE}
        void main(){
          float n=noise(vP*3.4+7.)*.65+noise(vP*8.)*.35;
          float wide=mix(.035,.2,uHeat);
          float crack=1.-smoothstep(0.,wide,abs(n-.5));
          float breath=.8+.2*sin(uTime*1.8+n*9.);
          float face=max(dot(vN,vV),0.);
          vec3 crust=mix(vec3(.05,.03,.04),vec3(.5,.09,.02),uHeat)*(.5+.5*noise(vP*14.))*(.4+.6*face);
          vec3 fire=mix(vec3(1.,.22,.03),vec3(1.,.72,.25),crack*(.35+.65*uHeat));
          vec3 c=mix(crust,fire*(1.1+uHeat*.9)*breath,crack)+vec3(1.,.35,.08)*pow(1.-face,2.5)*(.25+uHeat*.7);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.position.set(x, y, 0.1);
  parent.add(mesh);
  return { mesh, heat };
}
