/** One ring of light that runs outwards through the water when you grow. */
import * as THREE from 'three';

const LASTS = 0.8;

export interface Ring {
  show(x: number, y: number, color: string, reach: number): void;
  step(dt: number): void;
}
export function makeRing(parent: THREE.Object3D): Ring {
  const uniforms = { uT: { value: 0 }, uColor: { value: new THREE.Color() } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uColor; varying vec2 vU; void main(){
      float r=length(vU), at=1.-pow(1.-uT,3.), d=(r-at*.92)/.07; float edge=exp(-d*d)+.22*smoothstep(at*.5,at*.92,r)*step(r,at*.92);
      gl_FragColor=vec4(mix(uColor,vec3(1.),.35*exp(-d*d))*edge*(1.-uT)*1.3,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  mesh.visible = false;
  mesh.renderOrder = 5;
  parent.add(mesh);
  return {
    show(x, y, color, reach) {
      mesh.position.set(x, y, 0.3);
      mesh.scale.setScalar(reach);
      uniforms.uColor.value.set(color);
      uniforms.uT.value = 0;
      mesh.visible = true;
    },
    step(dt) {
      if (!mesh.visible) return;
      uniforms.uT.value = Math.min(1, uniforms.uT.value + dt / LASTS);
      mesh.visible = uniforms.uT.value < 1;
    },
  };
}
