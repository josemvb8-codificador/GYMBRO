// Constructor de geometría por lotes y catálogo de edificios, vehículos y objetos
import * as T from '../lib/three.module.min.js';
import { mapped, foliage, glow } from './textures.js';
import { rng, noise, lerp } from './util.js';
let MATS;
export function materials() {
  if (MATS) return MATS; const M = (n, rough, metal = 0, ns = 1) => new T.MeshStandardMaterial({ ...mapped(n), vertexColors: true, roughness: rough, metalness: metal, normalScale: new T.Vector2(ns, ns) });
  return MATS = {
    plaster: M('plaster', .93), stone: M('stone', .92, 0, 1.4), roof: M('roof', .82, 0, 1.5), wood: M('wood', .85, 0, 1.2), metal: M('metal', .5, .35, .6), concrete: M('concrete', .93, 0, .8), cloth: M('cloth', .95, 0, .8),
    flat: new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 }),
    glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .5 }),
    glow: new T.MeshBasicMaterial({ vertexColors: true })
  };
}
const TILE = { plaster: 5, stone: 4, roof: 3.4, wood: 2.4, metal: 4, concrete: 5, cloth: 2.5, flat: 1, glass: 1, glow: 1 };
const geo = { cyl: {}, sph: {} };
const box0 = new T.BoxGeometry(1, 1, 1).toNonIndexed();
const cyl0 = (k, n) => geo.cyl[k + '_' + n] ??= new T.CylinderGeometry(k, 1, 1, n).toNonIndexed();
const sph0 = (a, b) => geo.sph[a + '_' + b] ??= new T.SphereGeometry(1, a, b).toNonIndexed();
const col = new T.Color(), v = new T.Vector3(), nn = new T.Vector3(), nm = new T.Matrix3(), m0 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler();
export class Batch {
  constructor() { this.p = {}; this.stack = [new T.Matrix4()]; this.r = rng(42); }
  get m() { return this.stack[this.stack.length - 1]; }
  push(x, y, z, ry = 0, rx = 0, rz = 0) { this.stack.push(this.m.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), q.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1)))); return this; }
  pop() { this.stack.pop(); return this; }
  // Añade una geometría; o: {rx,ry,rz, ao: oscurecer base, jit: variación de tono}
  add(mat, g, sx, sy, sz, x, y, z, color, o = {}) {
    const P = this.p[mat] ??= { pos: [], nor: [], uv: [], col: [] }, pa = g.attributes.position, na = g.attributes.normal;
    m0.compose(v.set(x, y, z), q.setFromEuler(eu.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new T.Vector3(sx, sy, sz)).premultiply(this.m); nm.getNormalMatrix(m0); col.set(color); if (o.k) col.multiplyScalar(o.k); if (o.jit) col.multiplyScalar(1 - o.jit / 2 + this.r() * o.jit);
    const t = 1 / (o.tile || TILE[mat]);
    for (let i = 0; i < pa.count; i++) {
      const lx = pa.getX(i), ly = pa.getY(i), lz = pa.getZ(i), ax = Math.abs(na.getX(i)), ay = Math.abs(na.getY(i)), az = Math.abs(na.getZ(i));
      if (ay > .7) P.uv.push(lx * sx * t, lz * sz * t); else if (ax > az) P.uv.push(lz * sz * t, ly * sy * t); else P.uv.push(lx * sx * t, ly * sy * t);
      v.set(lx, ly, lz).applyMatrix4(m0); P.pos.push(v.x, v.y, v.z); nn.set(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(nm).normalize(); P.nor.push(nn.x, nn.y, nn.z);
      const k = o.ao ? (ly < 0 ? 1 - o.ao : 1) : 1; P.col.push(col.r * k, col.g * k, col.b * k);
    }
    return this;
  }
  box(mat, w, h, d, x, y, z, c, o) { return this.add(mat, box0, w, h, d, x, y + h / 2, z, c, o); } // y = base
  cyl(mat, r, h, x, y, z, c, o = {}) { return this.add(mat, cyl0(o.top ?? 1, o.n || 14), r, h, r, x, y + (o.mid ? 0 : h / 2), z, c, o); }
  sph(mat, rx, ry, rz, x, y, z, c, o = {}) { return this.add(mat, sph0(o.n || 14, o.m || 9), rx, ry, rz, x, y, z, c, o); }
  // Barra entre dos puntos
  bar(mat, r, a, b, c) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), Q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), M = new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, new T.Vector3(1, 1, 1)); this.stack.push(this.m.clone().multiply(M)); this.add(mat, cyl0(1, 6), r, l, r, 0, 0, 0, c); this.stack.pop(); return this; }
  tri(mat, pts, c, uvs) { // triángulos sueltos en coordenadas locales
    const P = this.p[mat] ??= { pos: [], nor: [], uv: [], col: [] }; col.set(c);
    for (let i = 0; i < pts.length; i += 3) { const A = pts.slice(i, i + 3).map(a => new T.Vector3(...a).applyMatrix4(this.m)); nn.crossVectors(A[1].clone().sub(A[0]), v.subVectors(A[2], A[0])).normalize(); A.forEach((a, j) => { P.pos.push(a.x, a.y, a.z); P.nor.push(nn.x, nn.y, nn.z); P.uv.push(...uvs[i + j]); P.col.push(col.r, col.g, col.b); }); }
    return this;
  }
  build(shadow = true) {
    const g = new T.Group(), M = materials();
    for (const k in this.p) { const P = this.p[k], b = new T.BufferGeometry(); for (const [n, a, s] of [['position', P.pos, 3], ['normal', P.nor, 3], ['uv', P.uv, 2], ['color', P.col, 3]]) b.setAttribute(n, new T.Float32BufferAttribute(a, s)); const m = new T.Mesh(b, M[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = true; g.add(m); }
    return g;
  }
}
// ---------- Piezas ----------
export function gable(b, w, d, y, rise, over, c, snow, gmat, gc) { // cumbrera a lo largo de x
  const W = w / 2 + over, D = d / 2 + over, k = rise / (d / 2), y0 = y - over * k, yt = y + rise, L = Math.hypot(D, yt - y0) / 3.4, th = .16, u = 2 * W / 3.4;
  for (const s of [1, -1]) {
    const A = [-W * s, y0, D * s], B = [W * s, y0, D * s], C = [W * s, yt, 0], E = [-W * s, yt, 0], up = p => [p[0], p[1] + th, p[2]];
    b.tri('roof', [up(A), up(B), up(C), up(A), up(C), up(E)], c, [[0, 0], [u, 0], [u, L], [0, 0], [u, L], [0, L]]);
    b.tri('wood', [B, A, E, B, E, C, A, B, up(B), A, up(B), up(A)], '#5b4838', Array(12).fill([0, 0]));
    if (snow) { const S = p => { const k = p[2] ? .93 : 0; return [p[0] * .98, lerp(yt, y0, k) + th + .09, p[2] * k]; }; b.tri('concrete', [S(A), S(B), S(C), S(A), S(C), S(E)], '#ffffff', [[0, 0], [u, 0], [u, L], [0, 0], [u, L], [0, L]]); }
  }
  for (const s of [1, -1]) {
    b.tri('wood', s > 0 ? [[W, y0, D], [W, yt, 0], [W, yt + th, 0], [W, y0, D], [W, yt + th, 0], [W, y0 + th, D], [W, yt, 0], [W, y0, -D], [W, y0 + th, -D], [W, yt, 0], [W, y0 + th, -D], [W, yt + th, 0]] : [[-W, yt, 0], [-W, y0, D], [-W, y0 + th, D], [-W, yt, 0], [-W, y0 + th, D], [-W, yt + th, 0], [-W, y0, -D], [-W, yt, 0], [-W, yt + th, 0], [-W, y0, -D], [-W, yt + th, 0], [-W, y0 + th, -D]], '#6a5442', Array(12).fill([0, 0]));
    const x = s * w / 2; const t = [[x, y, d / 2], [x, y, -d / 2], [x, yt, 0]]; b.tri(gmat, s > 0 ? t : [t[1], t[0], t[2]], gc, s > 0 ? [[d / 10, 0], [-d / 10, 0], [0, rise / 5]] : [[-d / 10, 0], [d / 10, 0], [0, rise / 5]]);
  }
  b.box('roof', w + over * 2 + .05, .16, .34, 0, yt + .05, 0, c, { k: .8 });
}
function win(b, x, y, z, ry, w, h, lit, shutter) {
  b.push(x, y, z, ry); b.box('wood', w + .22, h + .22, .1, 0, -.11, .02, '#d8cfbb'); b.box(lit ? 'glow' : 'glass', w, h, .06, 0, 0, .06, lit ? '#ffb45a' : '#2b3a44', { k: lit ? 1.7 : 1 });
  b.box('wood', .06, h, .1, 0, 0, .07, '#cfc5b0'); b.box('wood', w, .06, .1, 0, h * .55, .07, '#cfc5b0'); b.box('concrete', w + .36, .1, .28, 0, -.2, .08, '#c9c2b4');
  if (shutter) for (const s of [-1, 1]) b.box('wood', w * .52, h + .1, .07, s * (w * .78 + .1), -.05, .06, shutter, { tile: 1.2 }); b.pop();
}
function door(b, x, z, ry, w, h, c) { b.push(x, 0, z, ry); b.box('stone', w + .5, h + .25, .16, 0, 0, .02, '#b9b0a0'); b.box('wood', w, h, .16, 0, 0, .07, c, { tile: 1.5 }); b.sph('metal', .06, .06, .06, w * .34, h * .48, .19, '#caa75a', { n: 6, m: 4 }); b.box('stone', w + .7, .16, .8, 0, 0, .4, '#aaa294'); b.pop(); }
export const PROPS = {
  house(b, o) {
    const { w = 8, d = 6, h = 3.4, floors = 1, wall = '#e2d6ba', roof = '#a4553a', shutter = '#4f6b57', stone, lit, snow } = o, H = h * floors, wm = stone ? 'stone' : 'plaster';
    b.box(wm, w, H, d, 0, 0, 0, wall, { ao: .3 }); b.box('stone', w + .16, .6, d + .16, 0, 0, 0, '#a89f90', { ao: .4 });
    for (const a of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < H / .55 - 1; i++) b.box('stone', i & 1 ? .5 : .34, .5, i & 1 ? .34 : .5, a * (w / 2 - .12), .55 + i * .55, e * (d / 2 - .12), '#c0b6a4', { jit: .2 });
    gable(b, w, d, H, d * .36, .5, roof, snow, wm, wall);
    door(b, 0, d / 2, 0, 1.15, 2.1, o.doorc || '#5a3d28'); let k = 0;
    for (let f = 0; f < floors; f++) {
      const y = f * h + 1.15, n = Math.max(2, Math.floor(w / 2.6)); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2; if (f || Math.abs(x) > 1.2) win(b, x, y, d / 2, 0, .8, 1.15, lit && (k++ * 7 + 1) % 3 < 2, shutter); win(b, x, y, -d / 2, Math.PI, .8, 1.15, lit && k++ % 3 === 0, shutter); }
      win(b, w / 2, y, 0, Math.PI / 2, .8, 1.15, lit && k++ % 2, shutter); win(b, -w / 2, y, 0, -Math.PI / 2, .8, 1.15, lit && k++ % 2, shutter);
    }
    win(b, w / 2, H + .35, 0, Math.PI / 2, .5, .6, 0, 0); win(b, -w / 2, H + .35, 0, -Math.PI / 2, .5, .6, 0, 0);
    b.box('stone', .75, d * .36 + .9, .75, w * .28, H + .2, -d * .16, '#9c8a7a', { ao: .2 }); b.box('stone', .95, .16, .95, w * .28, H + d * .36 + 1.05, -d * .16, '#8d8072'); b.cyl('concrete', .18, .4, w * .28, H + d * .36 + 1.2, -d * .16, '#8c5a43', { n: 8 });
    if (o.arms) { b.box('cloth', 1.3, 3, .06, -1.9, H - 3.1, d / 2 + .16, '#8b2720'); b.box('cloth', 1.3, .5, .07, -1.9, H - 1.9, d / 2 + .16, '#e6dfcf'); b.box('cloth', 1.3, 3, .06, 1.9, H - 3.1, d / 2 + .16, '#8b2720'); b.box('cloth', 1.3, .5, .07, 1.9, H - 1.9, d / 2 + .16, '#e6dfcf'); }
  },
  barracks(b, o) {
    const { w = 10, d = 5, lit, snow } = o; b.box('concrete', w + .2, .4, d + .2, 0, 0, 0, '#8f8b82'); b.box('wood', w, 2.7, d, 0, .2, 0, o.wall || '#7f7355', { ao: .3 }); gable(b, w, d, 2.9, 1.5, .4, o.roof || '#5d6359', snow, 'wood', o.wall || '#7f7355');
    door(b, 0, d / 2, 0, 1.3, 2.2, '#474f38'); const n = Math.floor(w / 2.4); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2; if (Math.abs(x) > 1.2) win(b, x, 1.3, d / 2, 0, .9, .85, lit && i % 2, 0); win(b, x, 1.3, -d / 2, Math.PI, .9, .85, lit, 0); }
    b.cyl('metal', .13, 1.6, w * .3, 3.6, 0, '#4a4742', { n: 8 }); b.cyl('metal', .24, .12, w * .3, 5.2, 0, '#4a4742', { n: 8 });
  },
  bunker(b, o) {
    const { w = 6, d = 5 } = o; b.box('concrete', w, 2.2, d, 0, 0, 0, '#a19c8e', { ao: .35 }); b.box('concrete', w + .7, .55, d + .7, 0, 2.2, 0, '#b0ab9d', { ao: .25 }); b.box('concrete', w - 1.2, .4, d - 1.2, 0, 2.7, 0, '#a5a092'); b.box('flat', w * .6, .3, .1, 0, 1.45, d / 2 + .01, '#0c0c0b'); b.box('flat', .1, .3, d * .4, w / 2 + .01, 1.45, 0, '#0c0c0b');
    b.box('metal', 1.1, 1.9, .12, 0, 0, -d / 2 - .03, '#4d5647'); for (let i = 0; i < 12; i++) b.sph('cloth', .42, .2, .26, -w / 2 + .5 + i * (w - 1) / 11, i % 2 * .3 + .2, d / 2 + .4, '#a2946f', { n: 8, m: 5, jit: .2 }); if (o.snow) b.box('concrete', w + .5, .16, d + .5, 0, 2.75, 0, '#fff');
  },
  tower(b, o) {
    const c = '#6d5a42'; for (const x of [-1, 1]) for (const z of [-1, 1]) b.bar('wood', .12, [x * 1.45, 0, z * 1.45], [x * 1.1, 4.4, z * 1.1], c);
    for (const s of [-1, 1]) { b.bar('wood', .06, [-1.4, .4, s * 1.4], [1.15, 4, s * 1.15], c); b.bar('wood', .06, [1.4, .4, s * 1.4], [-1.15, 4, s * 1.15], c); b.bar('wood', .06, [s * 1.4, .4, -1.4], [s * 1.15, 4, 1.15], c); b.bar('wood', .06, [s * 1.4, .4, 1.4], [s * 1.15, 4, -1.15], c); }
    b.box('wood', 3, .18, 3, 0, 4.35, 0, '#7d6a50'); for (const s of [-1, 1]) { b.box('wood', 3, .75, .1, 0, 4.5, s * 1.45, '#7a674e'); b.box('wood', .1, .75, 3, s * 1.45, 4.5, 0, '#7a674e'); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.bar('wood', .07, [x * 1.4, 4.4, z * 1.4], [x * 1.4, 7, z * 1.4], c); b.push(0, 0, 0); b.add('roof', cyl0(0.001, 4), 2.6, 1.1, 2.6, 0, 7.5, 0, o.snow ? '#eef1f5' : '#5f5c4e', { ry: Math.PI / 4 }); b.pop();
    for (let i = 0; i < 11; i++) b.box('wood', .6, .05, .08, 0, .35 + i * .38, 1.62 - i * .02, c); b.bar('wood', .04, [-.3, 0, 1.68], [-.3, 4.5, 1.5], c); b.bar('wood', .04, [.3, 0, 1.68], [.3, 4.5, 1.5], c);
  },
  radio(b) {
    b.box('concrete', 5, .4, 4, 0, 0, 0, '#97938a'); b.box('concrete', 3.4, 2.5, 3, -.6, .4, 0, '#a9a493', { ao: .3 }); b.box('metal', 3.8, .2, 3.4, -.6, 2.9, 0, '#5b6154'); b.box('metal', 1, 1.9, .1, -.6, .4, 1.52, '#3f4a3c'); win(b, -1.7, 1.4, 1.5, 0, .7, .6, 1, 0);
    const A = 13, c = '#8c3a30', e = '#cfcabd', f = y => .75 * (1 - y / A) + .12; for (let i = 0; i < 11; i++) { const y = .4 + i * 1.18, z = y + 1.18, r = f(y), s = f(z), k = i & 1 ? e : c; for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.bar('metal', .045, [1.7 + a * r, y, d * r], [1.7 + a * s, z, d * s], k); const n = a === d ? [a, -d] : [-a, d]; b.bar('metal', .025, [1.7 + a * r, y, d * r], [1.7 + n[0] * s, z, n[1] * s], k); } } b.bar('metal', .04, [1.7, 13, 0], [1.7, 16, 0], c); b.sph('glow', .14, .14, .14, 1.7, 16, 0, '#ff3020', { k: 4, n: 8, m: 6 });
    for (const y of [9, 11]) { b.bar('metal', .03, [.4, y, 0], [3, y, 0], e); b.bar('metal', .03, [.5, y - .4, 0], [.5, y + .4, 0], e); b.bar('metal', .03, [2.9, y - .4, 0], [2.9, y + .4, 0], e); }
  },
  tank(b, o) { // depósito de combustible
    const r = o.r || 2.2, h = o.h || 3.6; b.cyl('concrete', r + .5, .3, 0, 0, 0, '#8d897f', { n: 24 }); b.cyl('metal', r, h, 0, .3, 0, '#a8a894', { n: 28 }); b.cyl('metal', r, .5, 0, h + .3, 0, '#9a9a88', { n: 28, top: .4 }); for (const y of [.4, h * .5, h]) b.cyl('metal', r + .06, .12, 0, y + .2, 0, '#77786a', { n: 28 }); b.cyl('flat', r + .02, .45, 0, h * .66, 0, '#a8352a', { n: 28 });
    for (let i = 0; i < 9; i++) b.box('metal', .5, .05, .06, 0, .5 + i * .4, r + .16, '#55574c'); b.bar('metal', .1, [r, .5, 0], [r + 1, .5, 0], '#7c4032'); b.cyl('metal', .3, .1, r + .55, .5, 0, '#a8352a', { rx: Math.PI / 2, mid: 1, n: 10 });
  },
  truck(b, o) {
    const c = o.c || '#66694c', dk = '#4b4e39'; for (const x of [-1, 1]) for (const z of [1.75, -1.1, -2.1]) { b.cyl('flat', .47, .34, x * .92, .47, z, '#1d1c1a', { rz: Math.PI / 2, mid: 1, n: 16 }); b.cyl('metal', .22, .38, x * .92, .47, z, dk, { rz: Math.PI / 2, mid: 1, n: 8 }); }
    b.box('metal', 1.5, .2, 5.4, 0, .6, -.1, '#33342b'); b.box('metal', 1.15, .8, 1.5, 0, .75, 2.15, c); b.box('metal', 1.05, .6, .08, 0, .82, 2.92, '#2f3029'); for (const x of [-1, 1]) { b.box('metal', .42, .12, 1.3, x * .82, .98, 1.85, dk); b.cyl('glow', .14, .1, x * .74, 1.2, 2.86, '#ffe7b0', { rx: Math.PI / 2, mid: 1, n: 10, k: o.lights ? 3 : .7 }); }
    b.box('metal', 1.8, 1.1, 1.15, 0, .75, .85, c); b.box('glass', 1.6, .55, .08, 0, 1.6, 1.38, '#2c3b44', { rx: -.1 }); b.box('metal', 1.8, .1, 1.3, 0, 2.2, .8, dk); for (const x of [-.86, .86]) { b.box('metal', .08, .7, .08, x, 1.6, 1.36, c); b.box('metal', .08, .7, .08, x, 1.6, .3, c); b.box('glass', .04, .45, .8, x, 1.7, .85, '#2c3b44'); }
    b.box('wood', 2.05, .16, 3.2, 0, .85, -1.35, dk); for (const x of [-1, 1]) b.box('wood', .08, .55, 3.2, x, 1, -1.35, c); b.box('wood', 2.05, .55, .08, 0, 1, -2.95, c);
    if (!o.open) { b.box('cloth', 2.1, .95, 3.25, 0, 1.5, -1.35, '#8a8262', { ao: .15 }); b.push(0, 2.45, -1.35, 0); b.add('cloth', cyl0(1, 16), 1.05, 3.25, .5, 0, 0, 0, '#9a916f', { rx: Math.PI / 2 }); b.pop(); b.box('flat', 1.7, 1.3, .05, 0, 1.35, -3.0, '#1f1d18'); }
  },
  car(b, o) { const c = '#6e6a50'; for (const x of [-1, 1]) for (const z of [1.15, -1.1]) { b.cyl('flat', .38, .24, x * .78, .38, z, '#1d1c1a', { rz: Math.PI / 2, mid: 1, n: 14 }); b.cyl('metal', .18, .26, x * .78, .38, z, c, { rz: Math.PI / 2, mid: 1, n: 8 }); } b.box('metal', 1.4, .55, 3.2, 0, .4, 0, c); b.box('metal', 1.1, .25, 1, 0, .9, 1.05, c); b.cyl('flat', .34, .16, 0, 1.2, 1.1, '#1d1c1a', { n: 14 }); b.box('glass', 1.25, .4, .05, 0, 1.05, .5, '#33444d', { rx: -.3 }); for (const z of [.05, -.85]) { b.box('cloth', 1.15, .16, .5, 0, .92, z, '#4c4434'); b.box('cloth', 1.15, .5, .12, 0, .95, z - .28, '#4c4434'); } },
  flak(b) {
    const c = '#6b6d5d'; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; if (a > 1.2 && a < 1.95) continue; for (let y = 0; y < 3; y++) b.sph('cloth', .46, .19, .28, Math.cos(a + y * .1) * 2.7, .18 + y * .3, Math.sin(a + y * .1) * 2.7, '#a59772', { ry: -a + 1.57, n: 8, m: 5, jit: .22 }); }
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; b.bar('metal', .12, [0, .3, 0], [Math.cos(a) * 1.9, .15, Math.sin(a) * 1.9], c); } b.cyl('metal', .6, .9, 0, .1, 0, c, { top: .6 }); b.box('metal', .9, .7, 1.2, 0, .9, 0, c); b.push(0, 1.5, 0, 0, -.75); b.cyl('metal', .16, 4.6, 0, 1.6, .0, '#54564a', { rx: Math.PI / 2, mid: 1 }); b.pop(); b.bar('metal', .15, [0, 1.4, -.5], [0, 4.6, 2.7], '#5b5d50'); b.bar('metal', .21, [0, 1.4, -.5], [0, 2.7, .8], '#5b5d50'); b.bar('metal', .2, [0, 4.5, 2.6], [0, 4.8, 2.9], '#3f4138'); b.box('metal', 2, 1.2, .08, 0, 1, .75, '#75776a', { rx: -.25 });
    for (let i = 0; i < 5; i++) b.cyl('metal', .09, .8, -1.4 + i * .22, .02, -1.5, '#a08a4a', { n: 8, top: .5 });
  },
  plane(b) {
    const c = '#8b9079', u = '#767b66'; b.push(0, 1.9, 0, 0, -.13); b.cyl('metal', .95, 9, 0, 0, -1, c, { rx: Math.PI / 2, mid: 1, n: 18, top: 1 }); b.sph('metal', .95, .95, 1.5, 0, 0, 3.5, c); b.cyl('metal', .95, 3.4, 0, .15, -7.1, c, { rx: -Math.PI / 2, mid: 1, n: 18, top: .3 });
    b.box('metal', 16, .24, 2.5, 0, -.5, 1.2, c); b.box('metal', 5.6, .14, 1.2, 0, .4, -8, c); b.box('metal', .14, 2, 1.5, 0, .4, -8.1, c); b.box('cloth', .16, .6, 1.2, 0, 1.5, -8.1, '#8b2720'); b.box('glass', 1.2, .55, 1.2, 0, .55, 3.2, '#2c3b44', { rx: .3 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box('glass', .05, .32, .42, s * .93, .1, 1.4 - i * 1.1, '#2c3b44');
    for (const x of [-3.2, 3.2, 0]) { const z = x ? 2.9 : 5.1, y = x ? -.4 : 0; b.cyl('metal', .55, 1.5, x, y, z - .5, u, { rx: Math.PI / 2, mid: 1, n: 14 }); b.sph('metal', .18, .18, .25, x, y, z + .35, '#3a3a34', { n: 8 }); for (let i = 0; i < 3; i++) b.box('metal', .16, 1.35, .05, x + Math.sin(i * 2.094) * .68, y - .67 + Math.cos(i * 2.094) * .68, z + .32, '#2a2a26', { rz: -i * 2.094 }); }
    b.pop(); for (const x of [-2.4, 2.4]) { b.bar('metal', .1, [x, 1.4, 1.6], [x, .5, 1.8], u); b.cyl('flat', .55, .3, x, .55, 1.8, '#1d1c1a', { rz: Math.PI / 2, mid: 1 }); }
  },
  boat(b) { const c = '#6b7360'; b.push(0, -.15, 0); b.box('wood', 1.5, .1, 4, 0, 0, 0, '#75644b'); for (const s of [-1, 1]) { b.box('wood', .1, .6, 3.6, s * .8, 0, -.2, c, { rz: -s * .18 }); b.box('wood', .1, .6, 1.4, s * .42, .05, 2.1, c, { ry: -s * .72, rz: -s * .1 }); } b.box('wood', 1.6, .6, .1, 0, 0, -2, c); for (const z of [-1.2, 0, 1.1]) b.box('wood', 1.5, .07, .35, 0, .35, z, '#8a7556'); b.box('metal', .35, .6, .4, 0, .3, -2.15, '#33352f'); b.bar('wood', .04, [-.4, .5, -1], [-.5, .55, 1.8], '#a08a66'); b.pop(); },
  crate(b, o) { const s = o.s || 1, c = o.c || '#9a7d52', y0 = o.y || 0; b.box('wood', s, s, s, 0, y0, 0, c, { ao: .2, jit: .2, tile: 1.6 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box('wood', .1, s + .02, .1, x * s * .48, y0, z * s * .48, '#6f5838'); for (const y of [0, s - .1]) for (const z of [-1, 1]) { b.box('wood', s + .04, .1, .06, 0, y0 + y, z * s * .5, '#6f5838'); b.box('wood', .06, .1, s + .04, z * s * .5, y0 + y, 0, '#6f5838'); } },
  barrel(b, o) { const c = o.red ? '#a3392c' : '#5d6550'; b.cyl('metal', .38, 1.05, 0, 0, 0, c, { n: 16, jit: .15 }); for (const y of [.02, .34, .68, .99]) b.cyl('metal', .405, .06, 0, y, 0, c, { n: 16, k: .8 }); b.cyl('metal', .07, .04, .16, 1.05, 0, '#333'); if (o.red) b.cyl('flat', .386, .16, 0, .45, 0, '#e0d3b4', { n: 16 }); },
  bags(b, o) { const n = Math.round(o.w / .7); for (let y = 0; y < 3; y++) for (let i = 0; i < n - y % 2; i++) b.sph('cloth', .42, .19, .27, (i + .5 + y % 2 * .5) * o.w / n - o.w / 2, .18 + y * .3, 0, '#a59772', { ry: (b.r() - .5) * .2, n: 8, m: 5, jit: .25 }); },
  wall(b, o) { b.box('stone', o.w, o.h || 1, .5, 0, 0, 0, '#a89d8a', { ao: .35 }); b.box('stone', o.w + .05, .14, .64, 0, o.h || 1, 0, o.snow ? '#f4f7fb' : '#b7ad9a'); },
  bwall(b, o) { b.box('concrete', o.w, 2.6, .5, 0, 0, 0, '#a09b8e', { ao: .35 }); b.box('concrete', o.w, .18, .75, 0, 2.6, 0, o.snow ? '#f4f7fb' : '#b1ac9f'); const n = Math.round(o.w / 3); for (let i = 0; i <= n; i++) b.box('concrete', .6, 2.75, .75, -o.w / 2 + i * o.w / n, 0, 0, '#96917f', { ao: .3 }); },
  lamp(b) { b.cyl('metal', .16, .3, 0, 0, 0, '#3b3d36', { n: 8 }); b.cyl('metal', .07, 4.2, 0, .2, 0, '#3b3d36', { n: 8 }); b.bar('metal', .05, [0, 4.35, 0], [0, 4.6, 1], '#3b3d36'); b.cyl('metal', .3, .22, 0, 4.42, 1.05, '#3b3d36', { top: .3, n: 12 }); b.sph('glow', .13, .1, .13, 0, 4.4, 1.05, '#ffd08a', { k: 5, n: 8, m: 6 }); },
  hay(b) { b.cyl('cloth', 1.1, 1.3, 0, 0, 0, '#c9a552', { n: 14, top: .9, ao: .3 }); b.sph('cloth', 1.05, .9, 1.05, 0, 1.3, 0, '#d2ae5b'); b.bar('wood', .05, [0, 1.5, 0], [0, 2.7, 0], '#6d5a42'); },
  well(b) { b.cyl('stone', 1, .95, 0, 0, 0, '#aaa08e', { n: 16 }); b.cyl('flat', .74, .03, 0, .94, 0, '#0b0f12', { n: 16 }); for (const s of [-1, 1]) b.box('wood', .14, 2.3, .14, s * .85, 0, 0, '#6d5a42'); b.push(0, 0, 0, Math.PI / 2); b.pop(); gable(b, 2, 1.7, 2.25, .6, .15, '#9c5a40', 0, 'wood', '#6d5a42'); b.bar('wood', .08, [-.85, 1.7, 0], [.85, 1.7, 0], '#5a4936'); },
  tent(b, o) { const c = o.c || '#7c7a56', w = 2.4, L = 4, h = 2.1, u = Array(6).fill(0).map((_, i) => [i % 2, i % 3]); for (const s of [1, -1]) b.tri('cloth', [[-L / 2 * s, 0, w * .62 * s], [L / 2 * s, 0, w * .62 * s], [L / 2 * s, h, 0], [-L / 2 * s, 0, w * .62 * s], [L / 2 * s, h, 0], [-L / 2 * s, h, 0]], c, [[0, 0], [2, 0], [2, 1], [0, 0], [2, 1], [0, 1]]); b.tri('cloth', [[L / 2 - .1, 0, w * .6], [L / 2 - .1, 0, .3], [L / 2 - .1, h, 0], [L / 2 - .1, 0, -.3], [L / 2 - .1, 0, -w * .6], [L / 2 - .1, h, 0], [-L / 2 + .1, 0, -w * .6], [-L / 2 + .1, 0, w * .6], [-L / 2 + .1, h, 0]], '#66653f', Array(9).fill([0, 0])); b.box('flat', L - .4, .02, w, 0, .02, 0, '#1a1812'); },
  rock(b, o) { const s = o.s || 1; for (let i = 0; i < 3; i++) b.add('concrete', rockG(), s * (.9 - i * .2), s * (.7 - i * .15), s * (.8 - i * .1), (b.r() - .5) * s * 1.1, s * .15, (b.r() - .5) * s * 1.1, o.snow ? '#c9d0da' : '#b3b1aa', { ry: b.r() * 6, rx: b.r(), jit: .25, tile: 9 }); },
  sign(b) { b.box('wood', .1, 1.7, .1, 0, 0, 0, '#6d5a42'); b.box('wood', 1.1, .3, .07, .25, 1.2, .06, '#cbbf9c'); b.box('wood', .9, .26, .07, -.2, .85, .06, '#cbbf9c'); },
  pier(b, o) { const L = o.len || 10, w = o.w || 2.4; for (let i = 0; i < L / .42; i++) b.box('wood', w, .1, .36, 0, -.06, i * .42 - L / 2 + .2, '#8d7a5e', { jit: .3, tile: 5 }); for (let i = 0; i <= L / 2.4; i++) for (const s of [-1, 1]) b.cyl('wood', .13, 2.6, s * w / 2, -2, i * 2.4 - L / 2 + .2, '#66553f', { n: 8 }); },
  bridge(b, o) { // eje z
    const { len: L, w = 4.4 } = o; b.box('concrete', w, .3, L, 0, -.32, 0, '#948f84'); for (let i = 0; i < L / .5; i++) b.box('wood', w - .5, .06, .44, 0, -.04, i * .5 - L / 2 + .25, '#85735a', { jit: .3, tile: 5 });
    if (o.big) for (const s of [-1, 1]) { const n = Math.round(L / 3), x = s * (w / 2 + .05), H = 2.6; for (let i = 0; i < n; i++) { const a = -L / 2 + i * L / n, c = a + L / n; b.bar('metal', .1, [x, .1, a], [x, H, (a + c) / 2], '#6d6f66'); b.bar('metal', .1, [x, H, (a + c) / 2], [x, .1, c], '#6d6f66'); if (i < n - 1) b.box('metal', .2, .2, L / n, x, H - .1, c, '#777a70'); } b.box('metal', .22, .26, L, x, 0, 0, '#777a70'); }
    else for (const s of [-1, 1]) { b.box('stone', .4, .9, L + .4, s * w / 2, -.3, 0, '#aaa08e', { ao: .25 }); b.box('stone', .52, .12, L + .5, s * w / 2, .6, 0, '#b9b09f'); }
    for (const z of o.big ? [-L / 4, L / 4] : [0]) b.box('stone', w * .9, 2.4, 1.1, 0, -2.6, z, '#8f8676');
  },
  gate(b) { b.box('metal', .3, 1.1, .3, 0, 0, 0, '#5a5c50'); for (let i = 0; i < 6; i++) b.box('wood', .72, .12, .1, .5 + i * .72, 1.02, 0, i & 1 ? '#a8352a' : '#e6dfcf', { rz: 0 }); },
  pole(b, o) { b.cyl('metal', .07, 7, 0, 0, 0, '#d5d1c4', { n: 8 }); b.sph('metal', .12, .12, .12, 0, 7.05, 0, '#c6a24a'); b.box('cloth', 2, 1.2, .04, 1.05, 5.6, 0, '#8b2720'); b.box('cloth', 2, .3, .05, 1.05, 6.05, 0, '#e6dfcf'); },
  table(b) { b.box('wood', 1.8, .08, .9, 0, .75, 0, '#8d7a5e'); for (const x of [-.8, .8]) for (const z of [-.35, .35]) b.box('wood', .08, .75, .08, x, 0, z, '#6d5a42'); b.box('cloth', .6, .02, .4, -.2, .83, 0, '#d8cfae'); b.box('metal', .3, .24, .24, .55, .83, 0, '#4a5040'); }
};
let RG; function rockG() { // roca con normales suaves calculadas sobre la propia superficie deformada
  if (RG) return RG; RG = new T.IcosahedronGeometry(1, 7); const p = RG.attributes.position, nr = RG.attributes.normal, f = d => { const n = noise(d.x * 1.9 + 9, d.y * 1.9 + d.z * 1.5 + 9), m = noise(d.x * 4.3 + d.z * 3 + 20, d.y * 4.3 + 20), k = noise(d.x * 9 + 40, d.y * 8 + d.z * 9 + 40); return d.clone().multiplyScalar(.74 + .42 * Math.abs(n - .5) + .20 * m + .06 * k); }, a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); a.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); b.crossVectors(d, a); const c = f(d), u = f(d.clone().addScaledVector(a, .04).normalize()).sub(c), w = f(d.clone().addScaledVector(b, .04).normalize()).sub(c); u.cross(w).normalize(); p.setXYZ(i, c.x, c.y, c.z); nr.setXYZ(i, u.x, u.y, u.z); } return RG;
}
// ---------- Árboles: cartas de follaje con normales redondeadas ----------
export function treeGeo(kind, seed) {
  const r = rng(seed), pos = [], nor = [], uv = [], add = (P, N, UV) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nor.push(...N[i]); uv.push(...UV[i]); } };
  const pine = kind[0] === 'p', H = pine ? 7.5 : 5.6, trunk = kind !== 'bush';
  if (trunk) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, b = (i + 1) / 7 * 6.283, h = pine ? H * .9 : H * .62, R = pine ? .19 : .23, t = pine ? .03 : .1; add([[Math.cos(b) * R, -.2, Math.sin(b) * R], [Math.cos(a) * R, -.2, Math.sin(a) * R], [Math.cos(a) * t, h, Math.sin(a) * t], [Math.cos(b) * t, h, Math.sin(b) * t]], [b, a, a, b].map(q => [Math.cos(q), 0, Math.sin(q)]), [[.83 + i * .02, 0], [.83 + i * .02 + .02, 0], [.83 + i * .02 + .02, 1], [.83 + i * .02, 1]]); }
  if (pine) for (let l = 0; l < 9; l++) {
    const y = 1.3 + l * .72, R = 2.15 * (1 - l / 10) + .1, n = l > 6 ? 4 : 6; for (let i = 0; i < n; i++) {
      const a = (i + r() * .5) / n * 6.283 + l, c = Math.cos(a), s = Math.sin(a), w = R * .72, dr = R * .42; const P = (d, k, yy) => [c * d - s * k, yy, s * d + c * k]; const N = (d, k) => { const x = c * d - s * k, z = s * d + c * k, L = Math.hypot(x, .9, z); return [x / L, .9 / L, z / L]; };
      add([P(R, -w, y - dr), P(R, w, y - dr), P(0, w * .55, y + .75), P(0, -w * .55, y + .75)], [N(1, -.6), N(1, .6), N(.3, .2), N(.3, -.2)], [[0, 0], [.78, 0], [.78, 1], [0, 1]]);
    }
  } else {
    const B = kind === 'bush', cy = B ? .55 : H * .68, blobs = B ? 1 : 6; for (let k = 0; k < blobs; k++) {
      const an = k / blobs * 6.283 + r(), bd = B ? 0 : k ? 1.05 : 0, bx = Math.cos(an) * bd, bz = Math.sin(an) * bd, by = cy + (B ? 0 : k ? (r() - .5) * 1.1 : 1), S = B ? .95 : 1.5; for (let i = 0; i < (B ? 7 : 7); i++) {
        const e = new T.Euler(r() * 3, r() * 6.28, r() * 3), ux = new T.Vector3(1, 0, 0).applyEuler(e), uy = new T.Vector3(0, 1, 0).applyEuler(e), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [bx + (ux.x * a + uy.x * b) * S, Math.max(.05, by + (ux.y * a + uy.y * b) * S * .85), bz + (ux.z * a + uy.z * b) * S]);
        add(P, P.map(p => { const v = new T.Vector3(p[0], p[1] - cy + .8, p[2]).normalize(); return [v.x, v.y, v.z]; }), [[0, 0], [.8, 0], [.8, 1], [0, 1]]);
      }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
export const wind = { value: 0 };
export function sway(mat, amt, up) {
  mat.onBeforeCompile = s => { s.uniforms.uT = wind; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 ip=vec3(instanceMatrix[3]);float sw=${amt.toFixed(3)}*${up ? 'uv.y*uv.y' : 'max(0.,position.y)*.3'};transformed.x+=(sin(uT*1.3+ip.x*.35+ip.z*.2)+.5*sin(uT*3.1+ip.x*1.7+position.y))*sw;transformed.z+=cos(uT*1.1+ip.z*.4)*sw*.6;
    #endif`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;'); };
  return mat;
}
export const treeMat = kind => sway(new T.MeshStandardMaterial({ map: foliage(kind === 'bush' ? 'leaf' : kind), alphaTest: .42, side: T.DoubleSide, roughness: .9 }), .03);
export function glowSprite(color, s, op = .5) { const m = new T.Sprite(new T.SpriteMaterial({ map: glow(), color, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); m.scale.setScalar(s); return m; }
