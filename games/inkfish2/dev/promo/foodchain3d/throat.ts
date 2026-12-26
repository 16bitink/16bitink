/** The giant's throat, to travel through. */
import * as THREE from 'three';
import { CELLS, OUTPUT } from '../stone';
import { THROAT } from './camera';

export interface Throat { set(visible: boolean, time: number): void }
/** A ribbed, glowing tube along the camera's way. It opens into the sea where the story began. */
export function makeThroat(scene: THREE.Object3D): Throat {
  const long = THROAT.from + 6 - THROAT.to;
  const g = new THREE.CylinderGeometry(1, 1, long, 72, 260, true).rotateX(Math.PI / 2).translate(0, 0, THROAT.to + long / 2);
  const u = { uT: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: u,
    vertexShader: `uniform float uT; varying float vRib; varying vec3 vV,vS; void main(){ float a=atan(position.y,position.x), z=position.z;
      float rib=.5+.5*sin(z*1.25+sin(a*2.+z*.3)*.5); vRib=rib; float r=3.7-.55*rib*rib+.16*sin(a*7.+z*.9)*sin(a*3.-z*1.3)+.22*sin(z*.4-uT*7.);
      float bend=smoothstep(${(THROAT.to + 6).toFixed(1)},${(THROAT.to + 30).toFixed(1)},z)*smoothstep(${(THROAT.from + 4).toFixed(1)},${(THROAT.from - 14).toFixed(1)},z);
      vS=vec3(cos(a)*3.7,sin(a)*3.7,z); vec3 q=vec3(vec2(cos(a),sin(a))*r+vec2(sin(z*.11),cos(z*.09))*1.4*bend,z); vec4 mv=modelViewMatrix*vec4(q,1.); vV=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uT; varying float vRib; varying vec3 vV,vS;
      ${CELLS}
      void main(){ // the giant's own skin, inside out: dark stone plates with fire in the cracks
        vec3 n=normalize(cross(dFdx(vV),dFdy(vV))); float face=abs(dot(n,normalize(vV))), away=length(vV), near=exp(-away*.055);
        vec2 big=cells(vS*vec3(.55,.55,.42)), fine=cells(vS*2.3);
        vec3 stone=mix(vec3(.035,.04,.07),vec3(.13,.12,.17),fine.x)*(.4+1.3*face)*(.55+.6*vRib);
        float crack=smoothstep(.075,.0,big.y), pulse=.65+.35*sin(uT*7.+vS.z*.5);
        vec3 c=stone*near*.8+vec3(1.,.20,.02)*crack*pulse*(.35+near)*.85+vec3(.9,.5,.08)*smoothstep(.03,0.,big.y)*pulse*near*.7;
        c+=vec3(.6,.10,.02)*exp(-big.y*7.)*near*.4;
        c+=vec3(.05,.4,.85)*exp(-(vS.z-${THROAT.to.toFixed(1)})*.3)*(.12+.45*vRib);            // the sea's light comes in at the end
        gl_FragColor=vec4(c,1.);${OUTPUT}}`,
  }));
  m.position.set(THROAT.x, THROAT.y, 0);
  m.frustumCulled = false;
  scene.add(m);
  return {
    set(visible, time) {
      m.visible = visible;
      u.uT.value = time;
    },
  };
}
