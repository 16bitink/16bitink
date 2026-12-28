// Opens a fish's mouth. The skin is cut along the lip line in the photo, then both sides turn around a hinge in the cheek.
// Skin far from the lips turns less, so the cheek and throat stretch and no gap appears anywhere but the mouth.
import * as THREE from 'three';

export type MouthId = 'player' | 'hunter' | 'skipper' | 'barkjaw' | 'eel' | 'icebreaker' | 'frostjaw' | 'hailback' | 'reefback' | 'gildfin' | 'wardjaw' | 'warden' | 'moonback' | 'duskmane' | 'emberjaw';
type Corner = number[];
type Tri = [Corner, Corner, Corner];
/** How far the lower and the upper jaw turn when the mouth is fully open, in radians. Long jaws need less. */
const TURN: Record<MouthId, readonly [number, number]> = { player: [-0.85, 0.36], hunter: [-0.85, 0.36], skipper: [-0.62, 0.34], barkjaw: [-0.36, 0.2], eel: [-0.5, 0.3], icebreaker: [-0.7, 0.34], frostjaw: [-0.42, 0.24], hailback: [-0.44, 0.1], reefback: [-0.46, 0.16], gildfin: [-0.72, 0.34], wardjaw: [-0.44, 0.2], warden: [-0.42, 0.12], moonback: [-0.6, 0.2], duskmane: [-0.5, 0.22], emberjaw: [-0.5, 0.2] };
/** Lip lines from hinge to nose, in the pixels of a 640 x 360 view of the photo. */
const LIPS: Record<MouthId, [number, number][]> = {
  player: [[564, 243], [584, 233], [600, 223.5], [612, 211], [620, 207], [634, 204.5]],
  hunter: [[564, 206], [583, 200.5], [600, 199], [615, 197], [634, 196]],
  skipper: [[582, 217], [597, 210.5], [610, 205], [621, 199.5], [634, 195]],
  eel: [[537, 199.5], [555, 194.5], [575, 190.5], [590, 188.3], [605, 186.8], [620, 184.6], [634, 182.5]],
  barkjaw: [[527, 194.5], [545, 192.6], [575, 192], [600, 192.6], [620, 193.6], [636, 194]],
  icebreaker: [[589, 218.5], [600, 211], [610, 203.5], [618, 199], [626, 197.3], [636, 197]],
  frostjaw: [[530, 203], [550, 203], [575, 201], [595, 198], [612, 195], [636, 192]],
  hailback: [[498, 191], [512, 188.5], [530, 187], [560, 187.5], [595, 188.8], [618, 190.3], [637, 190.5]],
  // Its teeth stand in the lower jaw, so the line runs along the upper lip.
  reefback: [[526, 200], [537, 187], [548, 179], [560, 173], [575, 167.5], [592, 163.5], [610, 161], [626, 159.5], [637, 159]],
  gildfin: [[592, 218], [600, 213], [608, 208.5], [616, 202.5], [626, 198.5], [636, 195]],
  wardjaw: [[548, 194], [562, 192.5], [580, 191], [600, 189.5], [614, 188.5], [628, 188]],
  moonback: [[569, 195], [578, 187.5], [591, 182.5], [603, 179.4], [619, 177.5], [637, 175]],
  duskmane: [[562, 217], [575, 206], [588, 199], [602, 194.5], [616, 191.5], [630, 189.5]],
  emberjaw: [[567, 207], [580, 199], [590, 195], [600, 190.8], [612, 188], [622, 186.8], [636, 186]],
  warden: [[530, 201.5], [548, 200.5], [568, 198.5], [588, 195.5], [606, 193.5], [622, 191.5], [637, 190]],
};
const COLORS: Record<MouthId, [string, string, string]> = { player: ['#ff2f9e', '#5a1660', '#ff9ad8'], hunter: ['#ff5a10', '#3a0b12', '#c4553a'], skipper: ['#ffb02f', '#5a2316', '#ffb79a'], barkjaw: ['#ff5a10', '#2a1108', '#8a4a2a'], eel: ['#ff3fd0', '#2a0f24', '#8a4a6a'], icebreaker: ['#ffb84a', '#5a1420', '#ff9aa8'], frostjaw: ['#ff5a10', '#140c18', '#4a4a62'], hailback: ['#ff5a10', '#1a0f18', '#5a4a5a'], reefback: ['#ff5a10', '#1a0c10', '#5a4040'], gildfin: ['#ffd05a', '#3a1a30', '#d8a08a'], wardjaw: ['#ff6a10', '#160a08', '#54443c'], warden: ['#ff7a10', '#160c08', '#5c4c3c'], moonback: ['#c07bff', '#2a1440', '#a89ab8'], duskmane: ['#ffb84a', '#1a2414', '#4a5a3a'], emberjaw: ['#ff6a10', '#200808', '#5a2a24'] }; // throat light, deep flesh, lip flesh
const smooth = THREE.MathUtils.smoothstep;

function lipLine(name: MouthId) {
  const p = LIPS[name].map(([x, y]) => new THREE.Vector2((x - 320) / 160, (180 - y) / 160)), n = p.length;
  const at = (x: number): number => { let i = 1; while (i < n - 1 && x > p[i]!.x) i++; const a = p[i - 1]!, b = p[i]!; return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); };
  return { hinge: p[0]!, tip: p[n - 1]!, at, dir: p[n - 1]!.clone().sub(p[0]!).normalize(), drop: TURN[name][0], lift: TURN[name][1] };
}
type Line = ReturnType<typeof lipLine>;
export interface Cut { readonly geometry: THREE.BufferGeometry; readonly widths: [number, number][]; readonly line: Line }
/** Turn at full gape for a point on one side of the lips. */
function turn(line: Line, x: number, y: number, upper: boolean): number {
  const dx = x - line.hinge.x, dy = y - line.hinge.y, a = Math.abs(Math.atan2(line.dir.x * dy - line.dir.y * dx, line.dir.x * dx + line.dir.y * dy));
  return upper ? line.lift * (1 - smooth(a, 0.35, 1.5)) : line.drop * (1 - smooth(a, 0.5, 2.1));
}

/** Returns the geometry cut along the lips, with a `aJaw` turn on each corner. Also reports the head's half width along the lips. */
export function cutMouth(source: THREE.BufferGeometry, name: MouthId, detail = 2): Cut {
  const line = lipLine(name), g = source.index ? source.toNonIndexed() : source.clone(), P = g.attributes.position!, N = g.attributes.normal!, U = g.attributes.uv!, out: Corner[] = [], widths: [number, number][] = [];
  const corner = (i: number): Corner => [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), U.getX(i), U.getY(i)], mix = (a: Corner, b: Corner, k: number): Corner => a.map((v, i) => v + (b[i]! - v) * k);
  const side = (c: Corner): number => c[1]! - line.at(c[0]!);
  const emit = (t: Tri, upper: boolean): void => { for (const c of t) out.push([...c, turn(line, c[0]!, c[1]!, upper)]); };
  function split(t: Tri): void {
    const s = t.map(side), up = s.map((v) => v >= 0);
    if (up[0] === up[1] && up[1] === up[2]) return emit(t, up[0]!);
    const lone = up[0] === up[1] ? 2 : up[0] === up[2] ? 1 : 0, [a, b, c] = [t[lone]!, t[(lone + 1) % 3]!, t[(lone + 2) % 3]!], sa = s[lone]!;
    const ab = mix(a, b, sa / (sa - s[(lone + 1) % 3]!)), ac = mix(a, c, sa / (sa - s[(lone + 2) % 3]!)); for (const q of [ab, ac]) if (q[0]! > line.hinge.x) widths.push([q[0]!, Math.abs(q[2]!)]);
    emit([a, ab, ac], up[lone]!); emit([ab, b, c], !up[lone]); emit([ab, c, ac], !up[lone]);
  }
  function refine(t: Tri, level: number): void {
    if (!level || Math.max(...t.map((c) => c[0]!)) < line.hinge.x - 0.55) return split(t);
    const [a, b, c] = t, ab = mix(a, b, 0.5), bc = mix(b, c, 0.5), ca = mix(c, a, 0.5); for (const q of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as Tri[]) refine(q, level - 1);
  }
  for (let i = 0; i < P.count; i += 3) refine([corner(i), corner(i + 1), corner(i + 2)], detail);
  const r = new THREE.BufferGeometry(), pick = (from: number, n: number) => new THREE.Float32BufferAttribute(out.flatMap((c) => c.slice(from, from + n)), n);
  r.setAttribute('position', pick(0, 3)); r.setAttribute('normal', pick(3, 3)); r.setAttribute('uv', pick(6, 2)); r.setAttribute('aJaw', pick(8, 1));
  return { geometry: r, widths, line };
}

/** The inside of the mouth: a palate, a floor, and a dark throat that unfolds between them. */
export function makeInside(name: MouthId, { widths, line }: Cut, gape: { value: number }): THREE.Mesh {
  const DROP = line.drop, LIFT = line.lift, pos: number[] = [], jaw: number[] = [], depth: number[] = [], idx: number[] = [], { hinge } = line, len = Math.max(...widths.map((w) => w[0])) - hinge.x;
  const wide = (x: number): number => { let best = 0; for (const [wx, w] of widths) if (Math.abs(wx - x) < len * 0.09) best = Math.max(best, w); return best; };
  type Spot = [place: number[], turn: number, depth: number[]];
  const sheet = (rows: number, cols: number, point: (a: number, b: number) => Spot): void => { const o = pos.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [p, a, d] = point(i / rows, j / cols); pos.push(...p); jaw.push(a); depth.push(...d); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = o + i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  for (const up of [1, -1]) sheet(12, 8, (s, k) => { const x = hinge.x + len * s * 0.985, w = wide(x) * 0.95, z = k * 2 - 1; return [[x, line.at(x) + up * w * 0.32 * (1 - z * z), z * w], up > 0 ? LIFT : DROP, [s, up > 0 ? 0.8 : 1]]; });
  for (const z of [-1, 1]) sheet(8, 10, (s, v) => { const x = hinge.x + len * s * (0.74 - 0.34 * Math.sin(v * Math.PI)); return [[x, line.at(x), z * wide(x) * 0.62], DROP + (LIFT - DROP) * v, [s * 0.5, 0.55]]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aJaw', new THREE.Float32BufferAttribute(jaw, 1)); g.setAttribute('aD', new THREE.Float32BufferAttribute(depth, 2)); g.setIndex(idx);
  const [glow, deep, lip] = COLORS[name].map((c) => ({ value: new THREE.Color(c) })) as [{ value: THREE.Color }, { value: THREE.Color }, { value: THREE.Color }];
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uGape: gape, uHinge: { value: hinge }, uGlowC: glow, uDeep: deep, uLip: lip },
    vertexShader: `attribute float aJaw; attribute vec2 aD; uniform float uGape; uniform vec2 uHinge; varying vec2 vD; void main(){ vD=aD; vec3 q=position; float a=aJaw*uGape, c=cos(a), s=sin(a); q.xy=uHinge+mat2(c,s,-s,c)*(q.xy-uHinge)*(1.+.4*abs(a)); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
    fragmentShader: `uniform float uGape; uniform vec3 uGlowC,uDeep,uLip; varying vec2 vD; void main(){ vec3 c=mix(uDeep*.5,uLip*.75,smoothstep(.15,1.,vD.x))*vD.y; c+=uGlowC*exp(-vD.x*9.)*1.25*uGape; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
}
