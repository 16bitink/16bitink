/** A bubble with the picture of an ability in it: power-ups of a round, and skills of a team. */
import * as THREE from 'three';
import { shared } from '../engine/sea';
import type { AbilityId } from '../logic/evolve';
import { iconOf } from '../ui/cards';

const WIDE = 2.3;
export function iconPicture(id: AbilityId): THREE.Texture {
  const t = new THREE.TextureLoader().load(iconOf(id));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function bubbleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...shared, uC: { value: new THREE.Color() }, uIcon: { value: null } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uIcon; uniform vec3 uC; uniform float uTime; varying vec2 vU; void main(){
      float l=length(vU); if(l>1.) discard;
      float rim=smoothstep(.72,.95,l)*(1.-smoothstep(.96,1.,l));
      float glint=smoothstep(.2,.0,length(vU-vec2(-.42,.55)))*.8;
      vec4 i=texture2D(uIcon,clamp(vU*.68+.5,0.,1.)); i.a*=step(abs(vU.x),.73)*step(abs(vU.y),.73);
      vec3 c=mix(uC*.22,i.rgb*1.15,i.a)+uC*rim*(1.2+.3*sin(uTime*3.))+vec3(glint);
      gl_FragColor=vec4(c,max(max(.38*(1.-smoothstep(.95,1.,l)),i.a),max(rim,glint)));
      #include <colorspace_fragment>
    }`,
  });
}

export function makeIconBubble(parent: THREE.Object3D, icon?: THREE.Texture, color = '#ffffff'): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE), bubbleMaterial());
  m.material.uniforms['uC']!.value.set(color);
  m.material.uniforms['uIcon']!.value = icon ?? null;
  m.renderOrder = 3;
  parent.add(m);
  return m;
}
