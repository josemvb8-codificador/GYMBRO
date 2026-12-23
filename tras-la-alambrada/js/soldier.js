// Personajes: una malla con esqueleto rígido y poses calculadas por código
import * as T from '../lib/three.module.min.js';
// Huesos: 0 raíz/cadera 1 torso 2 cabeza 3 brazoI 4 antebrazoI 5 brazoD 6 antebrazoD 7 musloI 8 espinillaI 9 musloD 10 espinillaD 11 arma
const J = [[0, .98, 0], [0, 1.06, 0], [0, 1.56, 0], [.235, 1.46, 0], [.265, 1.18, 0], [-.235, 1.46, 0], [-.265, 1.18, 0], [.11, .94, 0], [.12, .52, 0], [-.11, .94, 0], [-.12, .52, 0], [0, 1.3, .2]];
const PAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 1];
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), v = new T.Vector3(), nm = new T.Matrix3(), C = new T.Color();
const cap = new T.CapsuleGeometry(1, 1, 4, 10).toNonIndexed(), sph = new T.SphereGeometry(1, 14, 10).toNonIndexed(), box = new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl = new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed(), dome = new T.SphereGeometry(1, 16, 7, 0, 6.2832, 0, 1.75).toNonIndexed(), cone = new T.CylinderGeometry(.62, 1, 1, 14, 1, true).toNonIndexed();
export const STYLES = {
  soldado: { jacket: '#77806b', pants: '#5f6656', boots: '#1f1b18', hat: 'helmet', hatc: '#525a4c', w: 'rifle', pack: 1, belt: '#26201a' },
  nieve: { jacket: '#c9ced2', pants: '#b7bdc2', boots: '#2a2622', hat: 'helmet', hatc: '#d6dade', w: 'rifle', pack: 1, belt: '#3a3026' },
  oficial: { jacket: '#555c58', pants: '#4a504c', boots: '#151210', hat: 'cap', hatc: '#4b524e', w: 'pistol', coat: 1, belt: '#4a2f1c', trim: '#a83226' },
  roble: { jacket: '#6d6a43', pants: '#5b5838', boots: '#30241a', hat: 'beret', hatc: '#2f6b38', w: 'none', pack: 1, belt: '#a8976a', sleeves: 1, wide: 1.13 },
  halcon: { jacket: '#5f6a3c', pants: '#6e6447', boots: '#33271c', hat: 'hood', hatc: '#55602f', w: 'scoped', belt: '#a8976a', cape: 1 },
  mecha: { jacket: '#8a7448', pants: '#6b5f42', boots: '#30241a', hat: 'dish', hatc: '#77704a', w: 'none', pack: 2, belt: '#a8976a' },
  triton: { jacket: '#22303a', pants: '#1d2932', boots: '#12181d', hat: 'wool', hatc: '#c0502c', w: 'none', belt: '#c8b36a', tank: 1 },
  camaleon: { jacket: '#5b6460', pants: '#4c534f', boots: '#151210', hat: 'cap', hatc: '#4f5854', w: 'none', coat: 1, belt: '#4a2f1c', trim: '#d0b050' }
};
const geos = {};
function makeGeo(s) {
  const pos = [], nor = [], col = [], si = [], sw = [];
  const part = (g, bone, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    M.compose(v.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)); nm.getNormalMatrix(M); C.set(c); const p = g.attributes.position, n = g.attributes.normal, w = new T.Vector3();
    for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i); const k = .86 + .14 * Math.min(1, Math.max(0, w.y + .6)); w.applyMatrix4(M); pos.push(w.x, w.y, w.z); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(w.x, w.y, w.z); col.push(C.r * k, C.g * k, C.b * k); si.push(bone, 0, 0, 0); sw.push(1, 0, 0, 0); }
  };
  const skin = '#c98f6c', W = s.wide || 1, st = '#2c2d2b', wood = '#6b4527';
  part(cap, 0, s.pants, 0, .98, 0, .165 * W, .075, .125); part(cap, 1, s.jacket, 0, 1.24, 0, .185 * W, .125, .13); part(cap, 1, s.jacket, 0, 1.39, .005, .1, .13 * W, .125, 0, 0, Math.PI / 2);
  part(cyl, 1, s.belt, 0, 1.07, 0, .188 * W, .055, .14); part(box, 1, '#c8b27a', 0, 1.07, .14, .07, .05, .02); for (const x of [-.11, .11]) part(box, 1, s.belt, x, 1.09, .13, .1, .1, .06); part(cyl, 1, s.jacket, 0, 1.5, 0, .08, .07, .08);
  part(box, 1, s.belt, .09, 1.28, .133, .03, .36, .02, -.05); part(box, 1, s.belt, -.09, 1.28, .133, .03, .36, .02, -.05);
  part(sph, 2, skin, 0, 1.66, .01, .098, .125, .112); part(box, 2, skin, 0, 1.655, .12, .026, .045, .04); part(cyl, 2, skin, 0, 1.54, 0, .055, .08, .055); for (const x of [-.04, .04]) { part(sph, 2, '#1c1512', x, 1.685, .105, .013, .011, .012); part(sph, 2, skin, x * 2.45, 1.665, 0, .02, .034, .024); } part(box, 2, '#8d5745', 0, 1.6, .108, .045, .01, .012); part(sph, 2, '#4a3222', 0, 1.69, -.022, .101, .11, .1);
  for (const [i, x] of [[3, 1], [5, -1]]) { part(cap, i, s.jacket, x * .25 * W, 1.33, 0, .066 * W, .1, .07, 0, 0, x * .1); const low = s.sleeves ? skin : s.jacket; part(cap, i + 1, low, x * .275 * W, 1.07, 0, .05 * W, .085, .052); part(sph, i + 1, skin, x * .28 * W, .93, .01, .045, .06, .05); if (s.trim) part(cyl, i + 1, s.trim, x * .277, 1.0, 0, .058, .03, .06); }
  for (const [i, x] of [[7, 1], [9, -1]]) { part(cap, i, s.pants, x * .11, .74, 0, .088, .14, .095); part(cap, i + 1, s.pants, x * .12, .42, 0, .068, .08, .072); part(cap, i + 1, s.boots, x * .12, .22, 0, .07, .11, .074); part(box, i + 1, s.boots, x * .12, .045, .055, .125, .09, .27); }
  if (s.coat) part(cone, 0, s.jacket, 0, .76, 0, .27, .5, .22); if (s.cape) part(cone, 1, s.hatc, 0, 1.25, -.02, .31, .52, .24);
  if (s.pack) { part(cap, 1, s.pack > 1 ? '#6b5a38' : '#5a5038', 0, 1.29, -.2, .13 * (s.pack > 1 ? 1.35 : 1), .11, .085); part(cap, 1, '#83795a', 0, 1.5, -.19, .055, .24, .055, 0, 0, Math.PI / 2); } if (s.tank) for (const x of [-.07, .07]) part(cap, 1, '#c9a63a', x, 1.27, -.18, .06, .26, .06);
  const h = s.hatc; if (s.hat === 'helmet') { part(dome, 2, h, 0, 1.69, -.008, .142, .135, .158); part(cyl, 2, h, 0, 1.68, -.01, .158, .016, .176); part(box, 2, '#2a221b', .1, 1.62, .03, .012, .14, .02); part(box, 2, '#2a221b', -.1, 1.62, .03, .012, .14, .02); }
  else if (s.hat === 'dish') { part(dome, 2, h, 0, 1.715, 0, .13, .1, .14); part(cyl, 2, h, 0, 1.71, 0, .2, .014, .21); } else if (s.hat === 'cap') { part(cyl, 2, h, 0, 1.75, 0, .108, .06, .12); part(cyl, 2, s.trim, 0, 1.735, 0, .111, .02, .123); part(cyl, 2, h, 0, 1.80, .012, .155, .04, .165, -.12); part(box, 2, '#141210', 0, 1.735, .14, .16, .012, .08, .25); part(sph, 2, '#d2bd6a', 0, 1.775, .135, .018, .018, .01); }
  else if (s.hat === 'beret') { part(sph, 2, h, -.03, 1.765, -.01, .15, .05, .145, 0, 0, .2); part(cyl, 2, '#1c1a16', 0, 1.735, 0, .106, .03, .118); part(sph, 2, '#d2bd6a', .05, 1.765, .115, .02, .024, .012); } else if (s.hat === 'wool') { part(dome, 2, h, 0, 1.70, 0, .115, .12, .124); part(cyl, 2, h, 0, 1.715, 0, .12, .05, .13); for (const x of [-.042, .042]) part(cyl, 2, '#8fc4d4', x, 1.755, .118, .034, .03, .034, 1.4); } else if (s.hat === 'hood') { part(sph, 2, h, 0, 1.69, -.03, .135, .15, .135); part(cap, 2, h, 0, 1.55, -.02, .13, .03, .12); }
  // arma: a lo largo de +z con origen en J[11]
  const [ax, ay, az] = J[11]; if (s.w === 'rifle' || s.w === 'scoped') { part(box, 11, wood, ax, ay, az - .24, .04, .1, .3, .12); part(box, 11, wood, ax, ay + .01, az + .1, .042, .055, .5); part(cyl, 11, st, ax, ay + .035, az + .28, .014, .72, .014, Math.PI / 2); part(box, 11, st, ax, ay - .06, az + .02, .025, .09, .06); if (s.w === 'scoped') part(cyl, 11, st, ax, ay + .09, az + .02, .024, .3, .024, Math.PI / 2); }
  if (s.w === 'pistol') { part(box, 11, st, ax, ay, az + .2, .03, .05, .2); part(box, 11, st, ax, ay - .05, az + .12, .028, .1, .045); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); return g;
}
const rimMat = (rim, k) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*.16+vec3(${rim})*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*${k};\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => rim; return m; };
let mats; const getMats = () => mats ??= { ally: rimMat('.55,.75,.35', '.5'), foe: rimMat('.6,.6,.65', '.22'), sil: new T.MeshBasicMaterial({ color: '#7fd05a', depthFunc: T.GreaterDepth, depthWrite: false, transparent: false }), silF: new T.MeshBasicMaterial({ color: '#c9583a', depthFunc: T.GreaterDepth, depthWrite: false }) };
const S = Math.sin, PI = Math.PI;
export class Body {
  constructor(style, ally) {
    const st = STYLES[style], g = geos[style] ??= makeGeo(st), m = getMats(); this.st = st; this.bones = J.map(() => new T.Bone());
    J.forEach((j, i) => { const p = PAR[i], b = this.bones[i]; b.rotation.order = 'YXZ'; if (p < 0) b.position.set(...j); else { b.position.set(j[0] - J[p][0], j[1] - J[p][1], j[2] - J[p][2]); this.bones[p].add(b); } });
    this.grp = new T.Group(); this.rot = new T.Group(); this.grp.add(this.rot); this.rot.add(this.bones[0]); this.rot.updateMatrixWorld(true);
    const sk = new T.Skeleton(this.bones); this.mesh = new T.SkinnedMesh(g, ally ? m.ally : m.foe); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    this.sil = new T.SkinnedMesh(g, ally ? m.sil : m.silF); this.sil.frustumCulled = false; this.sil.renderOrder = 1; this.rot.add(this.mesh, this.sil); this.mesh.bind(sk); this.sil.bind(sk); this.grp.scale.setScalar(1.2);
    this.sil.visible = ally; this.t = Math.random() * 9; this.ph = 0; this.cur = new Float32Array(38); this.tgt = new Float32Array(38); this.snap = true;
  }
  set(b, x = 0, y = 0, z = 0) { const i = 2 + b * 3; this.tgt[i] = x; this.tgt[i + 1] = y; this.tgt[i + 2] = z; }
  // pose según animación; v = velocidad real en unidades/s
  update(dt, anim, v = 0, k = 13) {
    this.t += dt; const t = this.t, s = this, T0 = this.tgt; T0.fill(0); const w = this.st.w, long = w === 'rifle' || w === 'scoped';
    this.ph += dt * v * (anim === 'crawl' ? 4.4 : anim === 'run' ? 2.55 : 3.1); const p = this.ph, br = S(t * 1.7) * .02;
    const hold = (sw = 0) => { if (long) { s.set(5, -.35 + sw * .3, 0, -.05); s.set(6, -1.35, .5); s.set(3, -.75 + sw * .3, 0, .1); s.set(4, -1.05, -.55); s.set(11, -.5, 1.05, 0); } else if (w === 'pistol') { s.set(11, 1.4, 0, 0); s.set(3, sw); s.set(5, -sw); s.set(4, -.25); s.set(6, -.25); } else { s.set(3, sw, 0, .09); s.set(5, -sw, 0, -.09); s.set(4, -.3 - Math.abs(sw) * .5); s.set(6, -.3 - Math.abs(sw) * .5); } };
    if (anim === 'idle') { hold(br * 2); s.set(1, br, 0); s.set(2, 0, S(t * .6) * .25); s.set(7, -.03, 0, .05); s.set(9, .03, 0, -.05); }
    else if (anim === 'walk' || anim === 'run' || anim === 'carry') { const r = anim === 'run', A = r ? .85 : .5; hold(S(p) * (r ? .8 : .45)); s.set(1, r ? .28 : .06, S(p) * .08); s.set(7, -S(p) * A - (r ? .15 : 0)); s.set(9, S(p) * A - (r ? .15 : 0)); s.set(8, Math.max(0, S(p - 1.9 + PI)) * (r ? 1.5 : .8) + .06); s.set(10, Math.max(0, S(p - 1.9)) * (r ? 1.5 : .8) + .06); T0[0] = Math.abs(S(p)) * (r ? .07 : .035) - .03; if (r) { s.set(4, -1.4); s.set(6, -1.4); } if (anim === 'carry') { s.set(1, .25); s.set(3, -2.6, 0, .25); s.set(4, -1.2); s.set(5, -2.6, 0, -.25); s.set(6, -1.2); } }
    else if (anim === 'crawl' || anim === 'swim') { const q = v > .05 || anim === 'swim' ? 1 : 0, f = anim === 'swim' ? t * 3.4 : p; T0[0] = -.82; T0[1] = 1.5; s.set(2, -.75, 0); s.set(3, -2.5 + S(f) * .35 * q, 0, .35); s.set(4, -.55 - S(f) * .5 * q); s.set(5, -2.5 - S(f) * .35 * q, 0, -.35); s.set(6, -.55 + S(f) * .5 * q); s.set(7, -S(f) * .35 * q, 0, .18); s.set(9, S(f) * .35 * q, 0, -.18); s.set(8, .15 + Math.max(0, -S(f)) * .5 * q); s.set(10, .15 + Math.max(0, S(f)) * .5 * q); s.set(11, -1.4, .3); if (anim === 'swim') T0[0] = -.75; }
    else if (anim === 'aim') { s.set(1, .05, -.35); s.set(5, -1.25, .35, 0); s.set(6, -.65, .5); s.set(3, -1.45, .1); s.set(4, -.25, -.4); s.set(11, -.05, .35, 0); s.set(2, .06, .3); s.set(7, -.3, 0, .06); s.set(8, .15); s.set(9, .28, 0, -.06); if (w === 'none') { s.set(1, 0, -.15); s.set(3, -1.45, -.3); s.set(4, -.1); s.set(5, -1.5, .1); s.set(6, 0); } }
    else if (anim === 'stab') { const a = S(t * 14) * .5; s.set(1, .35, a * .5); s.set(5, -1.5 + a, 0, 0); s.set(6, -.7 - a); s.set(3, -1.1, 0, .2); s.set(4, -.9); s.set(7, -.5); s.set(8, .5); s.set(9, .4); s.set(10, .2); T0[0] = -.06; }
    else if (anim === 'kneel') { T0[0] = -.42; s.set(1, .45); s.set(7, -1.5); s.set(8, 1.6); s.set(9, .1); s.set(10, 1.5); s.set(3, -1 + S(t * 9) * .15); s.set(4, -.6); s.set(5, -1 - S(t * 9) * .15); s.set(6, -.6); s.set(2, .25); }
    else if (anim === 'talk') { hold(); s.set(5, -.9 + S(t * 4) * .25, 0, -.2); s.set(6, -1.1 + S(t * 5.3) * .3); s.set(2, S(t * 2) * .08, S(t * 1.3) * .15); }
    else if (anim === 'throw') { s.set(1, -.15, .5); s.set(5, -2.9, 0, -.3); s.set(6, -.6); s.set(3, -1.2); s.set(7, -.4); s.set(9, .4); }
    else if (anim === 'dead') { T0[0] = -.83; T0[1] = -1.5; s.set(2, -.2, .5); s.set(3, -.3, 0, 1.1); s.set(4, -.4); s.set(5, .1, 0, -1.4); s.set(6, -.9); s.set(7, -.15, 0, .3); s.set(8, .3); s.set(9, .05, 0, -.12); s.set(11, .4, 1.3, 1); }
    else if (anim === 'slung') { T0[0] = .62; T0[1] = 1.55; s.set(1, .5); s.set(2, .5); s.set(3, -1.2); s.set(5, -1.1); s.set(7, -.9); s.set(9, -.8); s.set(8, .3); s.set(10, .4); }
    else if (anim === 'buried') { T0[0] = -1.0; T0[1] = 1.5; s.set(2, -.6); s.set(3, -2.6); s.set(5, -2.6); }
    const L = this.snap ? 1 : 1 - Math.exp(-dt * k); this.snap = false; for (let i = 0; i < 38; i++) this.cur[i] += (T0[i] - this.cur[i]) * L;
    this.bones[0].position.y = J[0][1] + this.cur[0]; for (let b = 0; b < 12; b++) { const i = 2 + b * 3; this.bones[b].rotation.set(this.cur[i] + (b ? 0 : this.cur[1]), this.cur[i + 1], this.cur[i + 2]); }
  }
}
