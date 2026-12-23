// Partículas, trazadoras, explosiones y marcas en el suelo
import * as T from '../lib/three.module.min.js';
import { glow, smoke } from './textures.js';
class Pool {
  constructor(sc, tex, add, n) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['c', 4], ['s', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage));
    this.u = { t: { value: tex }, k: { value: 1 } }; const m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, vertexShader: 'attribute vec4 c;attribute float s;varying vec4 v;uniform float k;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=s>0.?s*k/-p.z:0.;}', fragmentShader: 'uniform sampler2D t;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb,v.a*texture2D(t,gl_PointCoord).a);}' });
    const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; sc.add(o);
  }
  emit(o) { const p = this.p[this.i = (this.i + 1) % this.n]; Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: 1, s1: 2, a: 1, c: [1, 1, 1], c1: null }, o); p.m = p.l; }
  update(dt) {
    const { position: P, c: Cc, s: S } = this.g.attributes; this.p.forEach((p, i) => { if (p.l <= 0) { S.array[i] = 0; return; } p.l -= dt; const t = 1 - Math.max(0, p.l) / p.m, d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) p.y = .05; P.array.set([p.x, p.y, p.z], i * 3); const q = p.c1 || p.c; Cc.array.set([p.c[0] + (q[0] - p.c[0]) * t, p.c[1] + (q[1] - p.c[1]) * t, p.c[2] + (q[2] - p.c[2]) * t, p.a * (1 - t) * Math.min(1, t * 9 + .3)], i * 4); S.array[i] = p.s0 + (p.s1 - p.s0) * Math.sqrt(t); }); P.needsUpdate = Cc.needsUpdate = S.needsUpdate = true;
  }
}
const R = (a = 1) => (Math.random() - .5) * 2 * a;
export class Fx {
  constructor(sc) {
    this.sc = sc; this.fire = new Pool(sc, glow(), true, 420); this.smk = new Pool(sc, smoke(), false, 420); this.light = new T.PointLight('#ff9a45', 0, 34, 1.4); sc.add(this.light); this.shake = 0; this.trs = []; this.deb = []; this.emitters = [];
    const m = new T.MeshStandardMaterial({ color: '#3a332b', roughness: 1 }), g = new T.BoxGeometry(.3, .16, .22); for (let i = 0; i < 40; i++) { const o = new T.Mesh(g, m); o.visible = false; o.castShadow = true; sc.add(o); this.deb.push({ o, l: 0 }); } this.di = 0;
  }
  dust(x, z, snow) { this.smk.emit({ x, y: .1, z, vy: .4, vx: R(.3), vz: R(.3), l: .7, s0: .25, s1: .8, a: .3, c: snow ? [.9, .93, 1] : [.5, .42, .32] }); }
  splash(x, z, k = 1) { for (let i = 0; i < 6 * k; i++) this.smk.emit({ x: x + R(.3), y: -.2, z: z + R(.3), vx: R(.8), vy: 1.3 + Math.random(), vz: R(.8), g: 5, l: .55, s0: .2, s1: .5, a: .5, c: [.8, .9, .95] }); }
  muzzle(x, y, z, dir) { const s = Math.sin(dir), c = Math.cos(dir); this.fire.emit({ x: x + s * .8, y, z: z + c * .8, l: .07, s0: 1.5, s1: .7, c: [4, 2.6, 1.1] }); this.smk.emit({ x: x + s * .9, y, z: z + c * .9, vx: s, vz: c, vy: .3, drag: 3, l: .8, s0: .25, s1: 1, a: .3, c: [.75, .73, .7] }); this.light.position.set(x + s, y, z + c); this.light.intensity = 45; }
  tracer(a, b, col = [3, 2.2, 1]) { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(a.x, a.y, a.z), new T.Vector3(b.x, b.y, b.z)]), o = new T.Line(g, new T.LineBasicMaterial({ color: new T.Color(...col), transparent: true, opacity: .8 })); this.sc.add(o); this.trs.push({ o, l: .1 }); }
  hit(x, y, z) { for (let i = 0; i < 6; i++) this.smk.emit({ x, y, z, vx: R(), vy: Math.random() * 1.4, vz: R(), g: 4, l: .4, s0: .14, s1: .34, a: .6, c: [.35, .12, .09] }); }
  boom(x, z, r, big) {
    this.light.position.set(x, 2.4, z); this.light.intensity = big ? 900 : 480; this.shake = Math.max(this.shake, big ? 1.4 : .75); const n = big ? 60 : 32;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.random() * r * .55; this.fire.emit({ x: x + Math.cos(a) * d * .4, y: .5 + Math.random(), z: z + Math.sin(a) * d * .4, vx: Math.cos(a) * d * 2, vy: 1.5 + Math.random() * 5, vz: Math.sin(a) * d * 2, drag: 2.6, l: .4 + Math.random() * .5, s0: r * .5, s1: r * 1.05, a: .75, c: [4.5, 2.3, .8], c1: [.9, .16, .03] }); }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.random() * r * .7; this.smk.emit({ x: x + Math.cos(a) * d * .5, y: .7 + Math.random() * 1.5, z: z + Math.sin(a) * d * .5, vx: Math.cos(a) * d * .9, vy: 1 + Math.random() * 3.4, vz: Math.sin(a) * d * .9, drag: 1, l: 1.6 + Math.random() * 2.4, s0: r * .4, s1: r * 1.5, a: .5, c: [.16, .13, .11], c1: [.3, .28, .27] }); }
    for (let i = 0; i < 26; i++) this.fire.emit({ x, y: 1, z, vx: R(9), vy: 3 + Math.random() * 9, vz: R(9), g: 13, l: .6 + Math.random() * .7, s0: .2, s1: .08, c: [5, 2.7, .9] });
    for (let i = 0; i < 9; i++) { const d = this.deb[this.di = (this.di + 1) % this.deb.length]; d.l = 4; d.o.visible = true; d.o.position.set(x + R(), 1, z + R()); d.v = [R(6), 4 + Math.random() * 6, R(6)]; d.w = [R(9), R(9)]; d.o.scale.setScalar(.6 + Math.random() * 1.3); }
    const s = new T.Mesh(new T.CircleGeometry(r * .85, 28).rotateX(-Math.PI / 2), Fx.sc ??= new T.MeshBasicMaterial({ map: glow(), color: '#0b0907', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); s.position.set(x, .06, z); this.sc.add(s);
  }
  burn(x, z, t = 60, k = 1) { this.emitters.push({ x, z, t, k, a: 0 }); }
  update(dt, h) {
    this.fire.u.k.value = this.smk.u.k.value = h; this.light.intensity *= Math.exp(-dt * 9); this.shake = Math.max(0, this.shake - dt * 1.8);
    for (const e of this.emitters) { e.t -= dt; e.a += dt; while (e.a > .06) { e.a -= .06; this.fire.emit({ x: e.x + R(.8 * e.k), y: .4 + Math.random() * .5, z: e.z + R(.8 * e.k), vy: 1.4 + Math.random() * 1.6, l: .6, s0: 1.1 * e.k, s1: .3, a: .6, c: [3.2, 1.4, .4], c1: [1, .15, .02] }); if (Math.random() < .4) this.smk.emit({ x: e.x + R(.5), y: 1.8, z: e.z + R(.5), vy: 2, vx: .7 + R(.3), l: 3.4, s0: 1 * e.k, s1: 4 * e.k, a: .34, c: [.11, .1, .09], c1: [.3, .29, .28] }); } } this.emitters = this.emitters.filter(e => e.t > 0);
    this.trs = this.trs.filter(t => { t.l -= dt; t.o.material.opacity = t.l * 8; if (t.l > 0) return true; this.sc.remove(t.o); t.o.geometry.dispose(); t.o.material.dispose(); return false; });
    for (const d of this.deb) { if (d.l <= 0) continue; d.l -= dt; const p = d.o.position; d.v[1] -= 14 * dt; p.x += d.v[0] * dt; p.y += d.v[1] * dt; p.z += d.v[2] * dt; d.o.rotation.x += d.w[0] * dt; d.o.rotation.y += d.w[1] * dt; if (p.y < .1) { p.y = .1; d.v = [d.v[0] * .5, -d.v[1] * .3, d.v[2] * .5]; d.w = [d.w[0] * .4, d.w[1] * .4]; } if (d.l <= 0) d.o.visible = false; }
    this.fire.update(dt); this.smk.update(dt);
  }
}
