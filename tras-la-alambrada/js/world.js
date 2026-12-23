// Escenario: interpreta la definición de una misión y construye terreno, agua, vegetación, objetos y clima
import * as T from '../lib/three.module.min.js';
import { Grid, CS } from './grid.js';
import { Batch, PROPS, materials, treeGeo, treeMat, sway, wind, glowSprite } from './models.js';
import { surface, waterNormals, grassBlades } from './textures.js';
import { clamp, lerp, smooth, noise, fbm, rng, lineDist, polyDist } from './util.js';
export const THEMES = {
  atardecer: { sun: '#ffc58a', sunI: 4.1, dir: [-.62, .62, .5], hemi: ['#b9c8dc', '#8a7a58', 2.1], fog: '#c9a988', fogD: .0045, sky: ['#5d7fae', '#f0b884'], water: ['#0f3a44', '#3f7f7c'], gt: '#ffffff', grass: 'grass', dirt: 'dirt', sand: 'sand', tree: ['leaf', 'pine'], exp: .92, lift: [.012, .010, .018], gain: [1.03, 1, .94], sat: 1.12, blade: '#93ab5c', weather: 'motas', env: .55 },
  noche: { sun: '#8fb0e6', sunI: 1.75, dir: [.55, .7, .42], hemi: ['#5d7bb0', '#2b3038', 1.05], fog: '#1b2a40', fogD: .008, sky: ['#0d1a30', '#2c4262'], water: ['#07131f', '#1c3a4a'], gt: '#b8c6c0', grass: 'grass', dirt: 'dirt', sand: 'dirt', tree: ['pine', 'leaf'], exp: 1.42, lift: [.004, .012, .035], gain: [.95, 1, 1.07], sat: .95, blade: '#7f9a72', weather: 'lluvia', night: 1, wet: 1, env: .7 },
  nieve: { sun: '#ffd9b0', sunI: 3.0, dir: [-.5, .52, -.6], hemi: ['#a8c0e6', '#8b93a6', 1.25], fog: '#b4c4da', fogD: .0065, sky: ['#6d90c4', '#e8d3c4'], water: ['#16324a', '#5a86a0'], gt: '#ffffff', grass: 'snow', dirt: 'frozen', sand: 'snow', tree: ['pinesnow', 'pinesnow'], exp: 1.0, lift: [.01, .015, .04], gain: [1, 1, 1.02], sat: 1.05, blade: '#b9b7a0', weather: 'nieve', snow: 1, env: .5 }
};
const PAD = 46, CR = 3;
export class World {
  constructor(def, quality) {
    this.def = def; this.q = quality; this.th = THEMES[def.theme]; this.W = def.w; this.H = def.h; this.grid = new Grid(def.w, def.h); this.scene = new T.Scene(); this.b = new Batch(); this.objs = []; this.fences = []; this.lamps = []; this.r = rng(def.seed || 5);
    this.roads = []; this.areas = []; this.seas = []; this.rivers = []; this.trees = []; this.bushes = []; this.tallG = []; this.blobs = []; this.anim = []; this.tm = 0;
    def.build(this); this.#grid(); this.#terrain(); this.#waterMesh(); this.#plants(); this.scene.add(this.b.build()); this.#fences(); this.#lights(); this.#weather();
  }
  // ---- API para misiones ----
  sea(poly) { this.seas.push(poly); } river(pts, w) { this.rivers.push({ pts, w }); } road(pts, w = 3, kind = 'dirt') { this.roads.push({ pts, w, kind }); }
  area(x, z, w, d, kind) { this.areas.push({ x, z, w, d, kind }); } tree(x, z, k = 0, s = 1) { this.trees.push({ x, z, k, s: s * (.8 + this.r() * .45) }); this.grid.foot(x, z, .4, .4, 0, 2); }
  forest(x, z, rad, n, k = 0) { for (let i = 0; i < n; i++) { const a = this.r() * 6.283, d = Math.sqrt(this.r()) * rad, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (px > 0 && pz > 0 && px < this.W && pz < this.H && this.wsd(px, pz) < -1 && !this.#onRoad(px, pz, 1) && !this.trees.some(t => Math.hypot(t.x - px, t.z - pz) < 1.7)) this.tree(px, pz, this.r() < .75 ? k : 1 - k); } }
  tall(x, z, rad) { this.tallG.push({ x, z, r: rad }); }
  prop(type, x, z, o = {}) {
    const f = { house: [o.w || 8, o.d || 6, 2], barracks: [o.w || 10, o.d || 5, 2], bunker: [(o.w || 6) + .4, (o.d || 5) + .4, 2], tower: [3, 3, 0], tank: [(o.r || 2.2) * 2, (o.r || 2.2) * 2, 2], truck: [2.1, 6, 2], car: [1.7, 3.4, 1], flak: [5.6, 5.6, 1], crate: [o.s || 1, o.s || 1, (o.s || 1) + (o.y || 0) > 1.5 ? 2 : 1], barrel: [.8, .8, 1], bags: [o.w || 3, .6, 1], wall: [o.w || 4, .5, 1], bwall: [o.w || 6, .6, 2], lamp: [.3, .3, 0], hay: [2.1, 2.1, 2], well: [2, 2, 1], tent: [4, 2.6, 2], rock: [1.7 * (o.s || 1), 1.5 * (o.s || 1), (o.s || 1) > 1.4 ? 2 : 1], sign: [.2, .2, 0], radio: [5, 4, 2], pole: [.3, .3, 0], table: [1.8, .9, 1], gate: [.4, .4, 0], plane: null, boat: null, pier: null }[type];
    o = { ...o, lit: o.lit ?? this.th.night, snow: this.th.snow, lights: this.th.night }; const ry = o.ry || 0;
    const own = o.id, b = own ? new Batch() : this.b; b.push(own ? 0 : x, o.gy || 0, own ? 0 : z, own ? 0 : ry); PROPS[type](b, o); b.pop();
    if (f && !(o.y > 0)) this.grid.foot(x, z, f[0], f[1], ry, f[2]); if (f && f[2] > 0) this.blobs.push([x, z, Math.max(f[0], f[1]) / 2 + .7, Math.min(f[0], f[1]) / 2, ry]);
    if (type === 'plane') { this.grid.foot(x, z, 2.2, 14, ry, 2); this.grid.foot(x, z, 9, 2, ry, 0); }
    if (type === 'pier') { const L = (o.len || 10), w = o.w || 2.4, c = Math.cos(ry), s = Math.sin(ry); for (let a = -L / 2; a < L / 2; a += .25) for (let e = -w / 2 + .25; e < w / 2 - .1; e += .25) { const k = this.grid.idx(x + e * c + a * s, z - e * s + a * c); if (k >= 0) this.grid.deck[k] = 1; } }
    if (type === 'lamp') { const lx = x + Math.sin(ry) * 1.05, lz = z + Math.cos(ry) * 1.05; if (this.th.night) this.lamps.push([lx, 4.2, lz]); }
    let obj = null; if (own) { const g = b.build(); g.position.set(x, 0, z); g.rotation.y = ry; this.scene.add(g); obj = { id: own, type, x, z, r: f ? Math.max(f[0], f[1]) / 2 : 2, g, f, ry, destroyed: false, ...o.obj }; this.objs.push(obj); }
    return obj;
  }
  house(x, z, o = {}) { this.prop('house', x, z, o); if (o.enter !== 0) this.#door(x, z, o.d || 6, o.ry || 0, o); }
  hut(x, z, o = {}) { this.prop('barracks', x, z, o); if (o.enter !== 0) this.#door(x, z, o.d || 5, o.ry || 0, o); }
  #door(x, z, d, ry, o) { const k = d / 2 + .75; this.objs.push({ id: o.did || 'puerta' + this.objs.length, type: 'door', x: x + Math.sin(ry) * k, z: z + Math.cos(ry) * k, bx: x, bz: z, r: 1, name: o.name || 'Casa', spawn: o.spawn, ...o.obj }); }
  bridge(x, z, len, o = {}) {
    const ry = o.ry || 0, w = o.w || 4.4, b = new Batch(); PROPS.bridge(b, { ...o, len }); const g = b.build(); g.position.set(x, 0, z); g.rotation.y = ry; this.scene.add(g); const cells = [], c = Math.cos(ry), s = Math.sin(ry);
    for (let a = -len / 2; a < len / 2; a += .25) for (let e = -w / 2 + .3; e < w / 2 - .25; e += .25) { const k = this.grid.idx(x + e * c + a * s, z - e * s + a * c); if (k >= 0) { this.grid.deck[k] = 1; cells.push(k); } }
    for (const e of [-w / 2, w / 2]) this.grid.foot(x + e * c, z - e * s, .3, len, ry, 0, 1, .1); const ob = { id: o.id || 'puente', type: 'bridge', x, z, r: len / 2, g, ry, cells, len, destroyed: false, ...o.obj }; this.objs.push(ob); return ob;
  }
  fence(pts) { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2)); for (let k = 0; k < n; k++) { const t = (k + .5) / n; this.fences.push({ x: lerp(ax, bx, t), z: lerp(az, bz, t), len: L / n, ry: Math.atan2(-(bz - az), bx - ax), cut: false }); } } }
  // distancia con signo al agua (>0 dentro)
  wsd(x, z) { let d = -99; for (const p of this.seas) d = Math.max(d, polyDist(x, z, p)); for (const r of this.rivers) d = Math.max(d, r.w / 2 - lineDist(x, z, r.pts)); return d + (noise(x * .45, z * .45) - .5) * 1.5; }
  #onRoad(x, z, m) { return this.roads.some(r => lineDist(x, z, r.pts) < r.w / 2 + m) || this.areas.some(a => Math.abs(x - a.x) < a.w / 2 + m && Math.abs(z - a.z) < a.d / 2 + m); }
  #grid() {
    const g = this.grid; for (let j = 0, k = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++, k++) {
      const x = (i + .5) * CS, z = (j + .5) * CS; if (this.wsd(x, z) > .75) g.water[k] = 1; if (this.tallG.some(t => Math.hypot(t.x - x, t.z - z) < t.r) && !g.water[k]) g.cover[k] = 1; g.surf[k] = this.#onRoad(x, z, 0) ? 1 : 0;
    }
    for (const f of this.fences) g.foot(f.x, f.z, f.len + .1, .15, f.ry, 0);
  }
  height(x, z) { // interpolación bilineal de la malla
    const u = (x + PAD) / this.hs, v = (z + PAD) / this.hs, i = clamp(Math.floor(u), 0, this.hx - 2), j = clamp(Math.floor(v), 0, this.hz - 2), a = u - i, b = v - j, h = this.hh, w = this.hx; return lerp(lerp(h[j * w + i], h[j * w + i + 1], a), lerp(h[(j + 1) * w + i], h[(j + 1) * w + i + 1], a), b);
  }
  #terrain() {
    const s = this.hs = this.q === 'baja' ? 1.2 : .8, nx = this.hx = Math.ceil((this.W + PAD * 2) / s) + 1, nz = this.hz = Math.ceil((this.H + PAD * 2) / s) + 1, h = this.hh = new Float32Array(nx * nz), sd = this.sd = new Float32Array(nx * nz), pos = new Float32Array(nx * nz * 3), idx = [];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const x = i * s - PAD, z = j * s - PAD, d = Math.hypot(Math.max(0, -x, x - this.W), Math.max(0, -z, z - this.H)), w = sd[k] = this.wsd(x, z); let y = -2.1 * smooth(-.4, 4.4, w);
      if (d > 0) y += smooth(1, 40, d) * (4 + 11 * fbm(x * .035 + 9, z * .035 + 4, 3)) * (1 - smooth(-16, -1, w)); else if (w < -1) y += (noise(x * .25, z * .25) - .5) * .10 * (this.#onRoad(x, z, 1) ? 0 : 1); h[k] = y; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      if (i < nx - 1 && j < nz - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // mapa de control: R tierra, G adoquín, B arena, A sombra de contacto
    const cw = Math.ceil((this.W + PAD * 2) * CR), ch = Math.ceil((this.H + PAD * 2) * CR), c = new Uint8Array(cw * ch * 4), blobs = this.blobs.map(b => [...b, Math.cos(b[4]), Math.sin(b[4])]);
    for (let j = 0, k = 0; j < ch; j++) for (let i = 0; i < cw; i++, k += 4) {
      const x = (i + .5) / CR - PAD, z = (j + .5) / CR - PAD, n = noise(x * .8, z * .8) - .5, n2 = noise(x * 2.7, z * 2.7) - .5; let d = 0, co = 0, ao = 1; const e = n * 1.1 + n2 * .6;
      for (const r of this.roads) { const q = lineDist(x, z, r.pts); if (q > r.w / 2 + 2) continue; if (r.kind === 'cobble') { co = Math.max(co, smooth(.35, -.25, q - r.w / 2 + n2 * .5)); d = Math.max(d, .8 * smooth(1.3, 0, q - r.w / 2 + e)); } else { const rut = Math.abs(q - .75) < .3 ? .12 : 0; d = Math.max(d, smooth(.7, -.6, q - r.w / 2 + e) - (q < .35 ? .28 : 0) + rut); } }
      for (const a of this.areas) { const q = Math.max(Math.abs(x - a.x) - a.w / 2, Math.abs(z - a.z) - a.d / 2); if (q > 2) continue; if (a.kind === 'cobble') { co = Math.max(co, smooth(.3, -.3, q + n2 * .5)); d = Math.max(d, .7 * smooth(1.2, 0, q + e)); } else d = Math.max(d, .95 * smooth(1, -.8, q + e * 1.6)); }
      for (const b of blobs) { const dx = x - b[0], dz = z - b[1]; if (Math.abs(dx) > b[2] + 2 || Math.abs(dz) > b[2] + 2) continue; const lx = Math.abs(dx * b[5] - dz * b[6]), lz = Math.abs(dx * b[6] + dz * b[5]), q = Math.hypot(Math.max(0, lx - b[2] + .7), Math.max(0, lz - b[2] + .7)); ao = Math.min(ao, lerp(.55, 1, smooth(0, 1.5, q))); d = Math.max(d, .5 * smooth(1.2, 0, q + n)); }
      let ws = -99; for (const p of this.seas) ws = Math.max(ws, z > this.H * .5 ? polyDist(x, z, p) : -99); const sa = Math.max(smooth(-7, -2.4, ws + n * 2.4), smooth(-1.5, -.2, this.#sdAt(x, z) + n * 1.2)); const p = noise(x * .16 + 40, z * .16); d = Math.max(d, smooth(.70, .82, p + n2 * .08) * (this.th.snow ? .5 : .75));
      c[k] = clamp(d) * 255; c[k + 1] = clamp(co) * 255; c[k + 2] = clamp(sa) * 255; c[k + 3] = ao * 255;
    }
    const ct = new T.DataTexture(c, cw, ch, T.RGBAFormat); ct.magFilter = ct.minFilter = T.LinearFilter; ct.needsUpdate = true; this.ctl = c; this.cw = cw; const th = this.th;
    const m = new T.MeshStandardMaterial({ roughness: .95, color: th.gt }); m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tG: { value: surface(th.grass) }, tD: { value: surface(th.dirt) }, tC: { value: surface('cobble') }, tS: { value: surface(th.sand) }, tK: { value: ct }, kS: { value: new T.Vector3(this.W + PAD * 2, this.H + PAD * 2, PAD) }, wet: { value: th.wet ? 1 : 0 } });
      sh.vertexShader = 'varying vec3 wP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=position;');
      sh.fragmentShader = 'varying vec3 wP;uniform sampler2D tG,tD,tC,tS,tK;uniform vec3 kS;uniform float wet;float tH,tR;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 p=wP.xz;vec4 k=texture2D(tK,(p+kS.z)/kS.xy);vec4 g=texture2D(tG,p/4.7),d=texture2D(tD,p/4.1),c=texture2D(tC,p/4.4),s=texture2D(tS,p/5.3);
        float mac=texture2D(tG,p/41.).a+texture2D(tD,p/23.).a-.9;g.rgb*=1.+mac*.75;d.rgb*=1.+mac*.35;s.rgb*=1.+mac*.25;
        vec4 o=g;float t=smoothstep(.0,.3,k.r*1.35-.18+(d.a-g.a)*.5-.12);o=mix(o,d,t);t=smoothstep(0.,.3,k.b*1.3-.2+(s.a-o.a)*.3);o=mix(o,s,t);t=smoothstep(0.,.25,k.g*1.3-.35+(c.a-o.a)*.35);o=mix(o,c,t);
        float wt=smoothstep(.02,-.4,wP.y);o.rgb*=mix(1.,.5,wt);tR=mix(.96,.35,wt);if(wet>.5){float pu=smoothstep(.62,.35,o.a+mac*.6)*max(k.r,k.g);tR=mix(.62,.07,pu);o.rgb*=mix(.72,.42,pu);o.a=mix(o.a,.4,pu);}
        o.rgb*=mix(.5,1.,k.a);tH=o.a;diffuseColor.rgb*=o.rgb;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=tR;')
        .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 gr=sign(de)*(dFdx(tH)*r1+dFdy(tH)*r2);normal=normalize(abs(de)*normal-gr*.16);}`);
    }; const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; this.scene.add(mesh); this.ground = mesh;
  }
  #sdAt(x, z) { const i = clamp(Math.round((x + PAD) / this.hs), 0, this.hx - 1), j = clamp(Math.round((z + PAD) / this.hs), 0, this.hz - 1); return this.sd[j * this.hx + i]; }
  #waterMesh() {
    if (!this.seas.length && !this.rivers.length) return; const th = this.th, W = this.W + PAD * 2, H = this.H + PAD * 2, d = new Uint8Array(this.hx * this.hz * 4); for (let i = 0; i < this.hh.length; i++) { d[i * 4] = clamp(-this.hh[i] / 2.2) * 255; d[i * 4 + 3] = 255; }
    const dt = new T.DataTexture(d, this.hx, this.hz, T.RGBAFormat); dt.magFilter = dt.minFilter = T.LinearFilter; dt.needsUpdate = true; const n = waterNormals();
    const m = new T.MeshStandardMaterial({ color: '#fff', roughness: .13, metalness: 0, transparent: true }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tN: { value: n }, tH: { value: dt }, uT: wind, kS: { value: new T.Vector3(this.hx * this.hs, this.hz * this.hs, PAD) }, cA: { value: new T.Color(th.water[0]) }, cB: { value: new T.Color(th.water[1]) } });
      s.vertexShader = 'varying vec3 wP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'varying vec3 wP;uniform sampler2D tN,tH;uniform float uT;uniform vec3 kS,cA,cB;float foam;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 p=wP.xz;float dp=texture2D(tH,(p+kS.z)/kS.xy).r;float q=texture2D(tN,p/9.+uT*.012).a,q2=texture2D(tN,p/3.1-uT*.02).a;
        float e=smoothstep(.16,.95,dp);float wv=sin((dp*24.)-uT*1.1+q*5.);foam=smoothstep(.36,.17,dp+(q2-.5)*.13)*smoothstep(.0,.9,wv+q2*1.1-.35)+smoothstep(.215,.17,dp+(q2-.5)*.05)*.6;foam=clamp(foam,0.,1.)*.85;diffuseColor.rgb=mix(mix(cB,cA,e),vec3(.86,.9,.9),foam);diffuseColor.a=max(mix(.42,.95,e),foam);`)
        .replace('#include <normal_fragment_maps>', `vec3 a=texture2D(tN,wP.xz/6.+vec2(uT*.018,uT*.011)).xyz*2.-1.,b=texture2D(tN,wP.xz/2.3+vec2(-uT*.03,uT*.021)).xyz*2.-1.;normal=normalize((viewMatrix*vec4(normalize(vec3((a.x+b.x)*.26,1.,(a.y+b.y)*.26)),0.)).xyz);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.13,.8,foam);');
    }; const me = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2), m); me.position.set(this.W / 2, -.42, this.H / 2); me.receiveShadow = true; me.renderOrder = 3; this.scene.add(me);
  }
  #plants() {
    const q = this.q, r = this.r, th = this.th; // bosque exterior
    for (let i = 0, n = q === 'baja' ? 330 : 720; i < n; i++) { const x = r() * (this.W + 70) - 35, z = r() * (this.H + 70) - 35; if (x > -1.5 && z > -1.5 && x < this.W + 1.5 && z < this.H + 1.5) continue; if (this.wsd(x, z) > -2 || this.#onRoad(x, z, 1.5) || fbm(x * .06, z * .06, 2) < .4) continue; this.trees.push({ x, z, k: r() < .7 ? 0 : 1, s: .85 + r() * .6 }); }
    const O = new T.Object3D(), col = new T.Color(), inst = (g, m, list, f, cast = true) => { if (!list.length) return; const M = new T.InstancedMesh(g, m, list.length); list.forEach((t, i) => { f(t, O, col); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, col); }); M.castShadow = cast; M.receiveShadow = true; M.frustumCulled = false; this.scene.add(M); return M; };
    const kinds = th.tree, tf = (t, o, c) => { o.position.set(t.x, this.height(t.x, t.z) - .05, t.z); o.rotation.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08); o.scale.setScalar(t.s); const k = .75 + r() * .4; c.setRGB(k * (.95 + r() * .12), k, k * .95); };
    for (const k of [0, 1]) { const l = this.trees.filter(t => t.k === k), m = treeMat(kinds[k]); inst(treeGeo(kinds[k], 3 + k), m, l.filter((_, i) => i % 2), tf); inst(treeGeo(kinds[k], 13 + k), m, l.filter((_, i) => !(i % 2)), tf); }
    const bl = []; for (let i = 0; i < 240; i++) { const x = r() * (this.W + 30) - 15, z = r() * (this.H + 30) - 15, k = this.grid.idx(x, z); if (this.wsd(x, z) > -2 || this.#onRoad(x, z, 1) || (k >= 0 && this.grid.solid[k]) || noise(x * .13 + 5, z * .13) < .5) continue; bl.push({ x, z, k: 0, s: .45 + r() * .55 }); if (k >= 0) this.grid.foot(x, z, .4, .4, 0, 0); }
    if (!th.snow) inst(treeGeo('bush', 6), treeMat('bush'), bl, tf);
    // hierba
    const dens = { alta: 5.2, media: 2.8, baja: 1.2 }[q] * (th.snow ? .15 : 1), gl = []; const A = (this.W + 24) * (this.H + 24); for (let i = 0; i < A * dens; i++) { const x = r() * (this.W + 24) - 12, z = r() * (this.H + 24) - 12, k = this.grid.idx(x, z), c = ((Math.floor((z + PAD) * CR) * this.cw + Math.floor((x + PAD) * CR)) * 4); if ((k >= 0 && this.grid.solid[k]) || this.ctl[c] > 105 + r() * 60 || this.ctl[c + 1] > 60 || this.ctl[c + 2] > 70 || noise(x * .3, z * .3) < .3) continue; gl.push({ x, z, s: (th.snow ? .5 : .3) + r() * .4 }); }
    for (const t of this.tallG) for (let i = 0; i < t.r * t.r * (q === 'baja' ? 9 : 17); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * t.r, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, k = this.grid.idx(x, z); if (k < 0 || this.grid.solid[k] || this.grid.water[k]) continue; gl.push({ x, z, s: .95 + r() * .45, t: 1 }); }
    const P = [], N = [], U = []; for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .62, s = Math.sin(a) * .62; const v = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c, 1, s, 1, 1], [-c, 1, -s, 0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(v[j][0], v[j][1], v[j][2]); N.push(0, 1, 0); U.push(v[j][3], v[j][4]); } }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const base = new T.Color(th.blade), gold = new T.Color(th.snow ? '#cfc6a4' : '#c2b160');
    inst(gg, sway(new T.MeshStandardMaterial({ map: grassBlades(), alphaTest: .4, side: T.DoubleSide, roughness: 1 }), .14, true), gl, (t, o, c) => { o.position.set(t.x, this.height(t.x, t.z) - .03, t.z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(t.t ? 1.05 : .8, t.s, t.t ? 1.05 : .8); c.copy(base).lerp(gold, t.t ? .6 + r() * .4 : r() * .16).multiplyScalar(.75 + r() * .4); }, false).renderOrder = 1.2;
  }
  #fences() {
    if (!this.fences.length) return; const mk = cut => { const b = new Batch(); b.box('wood', .11, 1.75, .11, -1, 0, 0, '#6d5a42'); if (!cut) { for (const y of [.25, .65, 1.05, 1.45]) b.bar('flat', .013, [-1, y, 0], [1, y, 0], '#8d8f8a'); b.bar('flat', .011, [-1, .2, 0], [1, 1.5, 0], '#8d8f8a'); b.bar('flat', .011, [-1, 1.5, 0], [1, .2, 0], '#8d8f8a'); for (let i = 0; i < 9; i++) for (const y of [.65, 1.05, 1.45]) b.box('flat', .05, .05, .012, -.9 + i * .22, y - .025, 0, '#a5a7a2', { rz: i }); } else { b.bar('flat', .013, [-1, 1.4, 0], [-.6, .3, .3], '#8d8f8a'); b.bar('flat', .013, [-1, .9, 0], [-.7, .1, -.3], '#8d8f8a'); b.bar('flat', .013, [1, 1.3, 0], [.7, .2, -.2], '#8d8f8a'); } return b.build(); };
    this.fm = [mk(0), mk(1)].map(g => g.children.map(c => { const m = new T.InstancedMesh(c.geometry, c.material, this.fences.length); m.castShadow = true; m.frustumCulled = false; this.scene.add(m); return m; })); this.fences.forEach((f, i) => { f.i = i; this.showFence(f); });
  }
  showFence(f) { const O = new T.Object3D(); [0, 1].forEach(k => { O.position.set(f.x, 0, f.z); O.rotation.y = f.ry; O.scale.set(f.len / 2, 1, 1); if ((k === 1) !== f.cut) O.scale.setScalar(0); O.updateMatrix(); for (const m of this.fm[k]) { m.setMatrixAt(f.i, O.matrix); m.instanceMatrix.needsUpdate = true; } }); }
  cutFence(f, cut = true) { if (f.cut === cut) return; f.cut = cut; this.grid.foot(f.x, f.z, f.len + .1, .15, f.ry, 0, cut ? -1 : 1); this.showFence(f); }
  destroy(o, on = true) {
    if (o.destroyed === on) return; o.destroyed = on; if (o.g) { if (o.type === 'bridge') o.g.visible = !on; else { o.g.traverse(m => { if (m.isMesh) { m.userData.m ??= m.material; m.material = on ? (World.burnt ??= new T.MeshStandardMaterial({ color: '#221e1b', roughness: 1 })) : m.userData.m; if (on && m.userData.m === materials().glow) m.visible = false; else m.visible = true; } }); o.g.scale.y = on ? (o.type === 'radio' ? .3 : .55) : 1; o.g.rotation.z = on && o.type !== 'plane' ? .06 : 0; if (o.type === 'barrel') o.g.visible = !on; } }
    if (o.type === 'bridge') { for (const k of o.cells) this.grid.deck[k] = on ? 0 : 1; if (on && !o.ruin) { const b = new Batch(); for (const s of [-1, 1]) { b.push(0, 0, s * o.len * .42, 0, s * .42); b.box('concrete', 4.4, .3, o.len * .22, 0, -.5, 0, '#5d584f'); b.pop(); } for (let i = 0; i < 16; i++) b.box('metal', .15, .15, 1.5 + b.r() * 2, (b.r() - .5) * 5, -.8 - b.r() * .6, (b.r() - .5) * o.len * .7, '#4a4841', { rx: b.r() - .5, ry: b.r() * 3 }); o.ruin = b.build(); o.ruin.position.copy(o.g.position); o.ruin.rotation.copy(o.g.rotation); this.scene.add(o.ruin); } if (o.ruin) o.ruin.visible = on; }
    if (o.type === 'barrel') this.grid.foot(o.x, o.z, .8, .8, 0, 1, on ? -1 : 1);
  }
  #lights() {
    const th = this.th, s = this.scene; s.fog = new T.FogExp2(th.fog, th.fogD); s.background = new T.Color(th.fog); const h = new T.HemisphereLight(...th.hemi); s.add(h);
    const l = this.sun = new T.DirectionalLight(th.sun, th.sunI); l.castShadow = true; l.shadow.mapSize.setScalar({ alta: 3072, media: 2048, baja: 1024 }[this.q]); l.shadow.bias = -.0004; l.shadow.normalBias = .035; l.shadow.radius = 2; l.shadow.intensity = th.night ? .8 : .92; s.add(l, l.target); this.sd0 = new T.Vector3(...th.dir).normalize();
    const max = this.q === 'baja' ? 3 : 7; this.lamps.forEach((p, i) => { if (i < max) { const L = new T.PointLight('#ffb765', 42, 13, 1.7); L.position.set(p[0], p[1] - .3, p[2]); s.add(L); } const g = glowSprite('#ffb765', 3.4, .34); g.position.set(...p); s.add(g); });
  }
  env(renderer) { // reflejos a partir de un cielo degradado
    const th = this.th, sc = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(th.sky[0]) }, b: { value: new T.Color(th.sky[1]) }, s: { value: this.sd0 }, c: { value: new T.Color(th.sun) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,s,c;void main(){vec3 d=normalize(p);vec3 k=mix(b,a,smoothstep(-.05,.55,d.y));k*=mix(.35,1.,smoothstep(-.25,.02,d.y));k+=c*pow(max(dot(d,s),0.),40.)*3.;gl_FragColor=vec4(k,1.);}' }); sc.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), m)); const p = new T.PMREMGenerator(renderer); this.scene.environment = p.fromScene(sc, 0, .1, 50).texture; this.scene.environmentIntensity = th.env; p.dispose();
  }
  #weather() {
    const w = this.th.weather, n = { lluvia: 2600, nieve: 1500, motas: 170 }[w] * (this.q === 'baja' ? .4 : 1) | 0, p = new Float32Array(n * 6), e = new Float32Array(n * 2), r = this.r; for (let i = 0; i < n; i++) { const a = [r() * 60, r() * 26, r() * 60]; p.set(a, i * 6); p.set(a, i * 6 + 3); e[i * 2 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
    const cfg = { lluvia: ['24.', 'vec3(.1,.95,.0)', '.55,.68,.85', '.26'], nieve: ['1.9', 'vec3(.045,.05,.0)', '1.,1.,1.', '.85'], motas: ['-.12', 'vec3(.035,.03,.0)', '1.6,1.2,.6', '.5'] }[w];
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: wind, c: { value: new T.Vector3() } }, vertexShader: `attribute float e;uniform float uT;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=uT*${cfg[0]};p.x+=sin(uT*.8+position.z)*${w === 'lluvia' ? '0.' : '.7'}+uT*${w === 'lluvia' ? '2.' : '.4'};vec3 o=c-vec3(30.,0.,30.);p.xz=mod(p.xz-o.xz,60.)+o.xz;p.y=mod(p.y,26.);p+=e*${cfg[1]};a=1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `void main(){gl_FragColor=vec4(${cfg[2]},${cfg[3]});}` });
    this.wx = new T.LineSegments(g, m); this.wx.frustumCulled = false; this.wx.renderOrder = 9; this.scene.add(this.wx);
  }
  update(dt, focus, zoom) {
    this.tm += dt; wind.value = this.tm; this.wx.material.uniforms.c.value.set(focus.x, 0, focus.z); const l = this.sun, e = clamp(zoom * 1.05, 18, 50), sc = l.shadow.camera; if (Math.abs(sc.right - e) > 2) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = 1; sc.far = 190; sc.updateProjectionMatrix(); }
    const tx = 2 * sc.right / l.shadow.mapSize.x * 4; l.target.position.set(Math.round(focus.x / tx) * tx, 0, Math.round(focus.z / tx) * tx); l.position.copy(l.target.position).addScaledVector(this.sd0, 85);
  }
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.scene.environment?.dispose(); this.sun.shadow.map?.dispose(); }
}
