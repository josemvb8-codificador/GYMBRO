// Texturas procedurales: color + altura, de la que sale el mapa de normales
import * as T from '../lib/three.module.min.js';
import { noise, fbm, cells, clamp, lerp, smooth, rng } from './util.js';
const c3 = [0, 0, 0];
const mix3 = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };
const mul = (o, k) => { o[0] *= k; o[1] *= k; o[2] *= k; };

// Cada función recibe u,v en 0..1 y rellena o = [r,g,b,altura]
const F = {
  grass(u, v, o) {
    const n = fbm(u * 6, v * 6, 4, 6), b = noise(u * 150, v * 60, 0 || 150) * .5 + noise(u * 70, v * 140, 140) * .5;
    mix3(o, [.20, .245, .10], [.40, .41, .19], clamp(n * 1.5 - .3)); mul(o, .62 + b * .75); o[3] = b * .6 + n * .4;
    const f = noise(u * 90, v * 90, 90); if (f > .93) { o[0] += .12; o[1] += .1; }
  },
  dirt(u, v, o) {
    const n = fbm(u * 5, v * 5, 5, 5), c = cells(u * 34, v * 34, 34, c3), p = c[1] > .72 ? smooth(.34, .1, c[2]) : 0;
    mix3(o, [.30, .225, .15], [.50, .40, .285], n); mul(o, .85 + noise(u * 120, v * 120, 120) * .3);
    if (p) { const k = .38 + c[1] * .22; mix3(o, o, [k, k * .95, k * .86], p); } o[3] = n * .5 + p * .5;
  },
  cobble(u, v, o) {
    const w = noise(u * 8, v * 8, 8) * .3, c = cells(u * 15 + w, v * 15 + w, 15, c3), e = smooth(.02, .26, c[0]), n = noise(u * 80, v * 80, 80);
    const k = .34 + c[1] * .2 + n * .07; mix3(o, [.16, .15, .12], [k * 1.02, k * .97, k * .88], e); o[3] = e * .85 + n * .15;
  },
  sand(u, v, o) {
    const n = fbm(u * 4, v * 4, 4, 4), r = Math.sin((v * 22 + n * 2.4 + Math.sin(u * 6.283) * .3) * 6.283) * .5 + .5;
    mix3(o, [.55, .46, .33], [.74, .65, .49], n * .8 + r * .06); mul(o, .92 + noise(u * 200, v * 200, 200) * .16); o[3] = r * .1 + n * .6;
  },
  snow(u, v, o) {
    const n = fbm(u * 4, v * 4, 5, 4), s = noise(u * 180, v * 180, 180); mix3(o, [.70, .75, .84], [.90, .92, .95], n); mul(o, .95 + s * .07); o[3] = n * .9 + s * .1;
  },
  frozen(u, v, o) {
    const n = fbm(u * 6, v * 6, 4, 6); mix3(o, [.33, .30, .27], [.80, .83, .88], smooth(.38, .62, n)); mul(o, .9 + noise(u * 120, v * 120, 120) * .2); o[3] = n;
  },
  plaster(u, v, o) {
    const n = fbm(u * 4, v * 4, 5, 4), st = fbm(u * 16, v * 2, 3, 2 * 8), chip = smooth(.66, .7, fbm(u * 5 + 2, v * 5 + 7, 4, 5));
    const k = .80 + n * .2 - smooth(.55, .8, st) * .16; o[0] = k; o[1] = k * .985; o[2] = k * .95; o[3] = .8 + n * .1;
    if (chip > 0) { const ry = Math.floor(v * 28), x = u * 14 + (ry & 1) * .5, fy = v * 28 % 1, fx = x % 1, m = (fy < .14 || fx < .07) ? 1 : 0; const b = m ? [.62, .58, .52] : [.60, .38, .29]; mix3(o, o, b, chip); o[3] = lerp(o[3], m ? .3 : .5, chip); }
  },
  stone(u, v, o) {
    const row = v * 9, r = Math.floor(row), off = noise(r * 3.7, 9.1, 9 * 5) * 5, x = u * 6 + off, w = noise(u * 9, v * 9, 9) * .16;
    const cx = Math.floor(x + w), fx = (x + w) % 1, fy = (row + w) % 1; const e = Math.min(fx, 1 - fx) * 1.5, f = Math.min(fy, 1 - fy); const m = smooth(.03, .14, Math.min(e, f));
    const id = noise((cx % 6) * 5.3 + r * 13.7, r * 7.1), n = fbm(u * 20, v * 20, 3, 20), k = .56 + id * .32 + (n - .5) * .3; mix3(o, [.42, .40, .36], [k, k * .97, k * .9], m); o[3] = m * .75 + n * .25;
  },
  roof(u, v, o) {
    const row = v * 10, r = Math.floor(row), x = u * 12 + (r & 1) * .5, fx = x % 1, fy = row % 1, id = noise(Math.floor(x) % 12 * 3.3 + r * 9.7, r * 5.9);
    const curve = Math.sin(fx * Math.PI), k = (.66 + id * .34) * (.6 + .4 * smooth(0, .3, fy)) * (.78 + .22 * curve) * (.88 + noise(u * 60, v * 60, 60) * .2);
    o[0] = k; o[1] = k * .97; o[2] = k * .94; const mo = smooth(.62, .8, fbm(u * 5, v * 5, 4, 5)); mix3(o, o, [k * .62, k * .7, k * .45], mo * .55); o[3] = curve * .45 + (1 - fy) * .55;
  },
  wood(u, v, o) {
    const x = u * 10, i = Math.floor(x), fx = x % 1, e = smooth(0, .07, Math.min(fx, 1 - fx)), id = noise(i * 7.7, 3.3), g = fbm(u * 80, v * 4 + id * 9, 3, 0 || 80);
    const k = (.58 + id * .28) * (.72 + g * .5) * (.35 + .65 * e); o[0] = k * 1.02; o[1] = k * .95; o[2] = k * .86; o[3] = e * .7 + g * .3;
  },
  metal(u, v, o) {
    const n = fbm(u * 6, v * 6, 5, 6), s = noise(u * 100, v * 100, 100), ru = smooth(.66, .78, n); const k = .82 + s * .1 + n * .1; mix3(o, [k, k, k], [.50, .33, .22], ru * .8); o[3] = .6 - ru * .3 + s * .05;
  },
  concrete(u, v, o) {
    const n = fbm(u * 5, v * 5, 5, 5), s = noise(u * 160, v * 160, 160), l = smooth(.03, 0, Math.min(v * 4 % 1, 1 - (v * 4 % 1))); const k = .68 + n * .28 + (s - .5) * .1 - l * .16; o[0] = k; o[1] = k * .985; o[2] = k * .95; o[3] = n * .5 + s * .2 - l * .4 + .3;
  },
  cloth(u, v, o) { const s = (Math.sin(u * 6.283 * 90) + Math.sin(v * 6.283 * 90)) * .05, n = fbm(u * 5, v * 5, 4, 5); const k = .76 + n * .3 + s; o[0] = k; o[1] = k; o[2] = k * .97; o[3] = n * .8 + s; }
};
const cache = {};
function raw(name, S) {
  const f = F[name], px = new Uint8Array(S * S * 4), h = new Float32Array(S * S), o = [0, 0, 0, 0];
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    f(x / S, y / S, o); h[i] = o[3];
    px[i * 4] = clamp(o[0]) * 255; px[i * 4 + 1] = clamp(o[1]) * 255; px[i * 4 + 2] = clamp(o[2]) * 255; px[i * 4 + 3] = clamp(o[3]) * 255;
  }
  return { px, h };
}
function dtex(px, S, srgb) {
  const t = new T.DataTexture(px, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function surface(name, S = 512) { return cache[name] ??= dtex(raw(name, S).px, S, true); }
export function mapped(name, S = 512, k = 3) {
  if (cache['m' + name]) return cache['m' + name];
  const { px, h } = raw(name, S), n = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, dx = (h[y * S + (x + S - 1) % S] - h[y * S + (x + 1) % S]) * k, dy = (h[((y + S - 1) % S) * S + x] - h[((y + 1) % S) * S + x]) * k, l = 1 / Math.hypot(dx, dy, 1);
    n[i * 4] = (dx * l * .5 + .5) * 255; n[i * 4 + 1] = (dy * l * .5 + .5) * 255; n[i * 4 + 2] = (l * .5 + .5) * 255; n[i * 4 + 3] = 255; px[i * 4 + 3] = 255;
  }
  return cache['m' + name] = { map: dtex(px, S, true), normalMap: dtex(n, S, false) };
}
export function waterNormals() {
  if (cache.water) return cache.water; const S = 256, h = new Float32Array(S * S), n = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = fbm(x / S * 7, y / S * 7, 5, 7);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = (h[y * S + (x + S - 1) % S] - h[y * S + (x + 1) % S]) * 9, dy = (h[((y + S - 1) % S) * S + x] - h[((y + 1) % S) * S + x]) * 9, l = 1 / Math.hypot(dx, dy, 1); n[i * 4] = (dx * l * .5 + .5) * 255; n[i * 4 + 1] = (dy * l * .5 + .5) * 255; n[i * 4 + 2] = (l * .5 + .5) * 255; n[i * 4 + 3] = h[i] * 255; }
  return cache.water = dtex(n, S, false);
}
function canv(S, draw) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, S);
  // Los píxeles transparentes heredan el color medio para que los bordes no salgan negros
  const src = g.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4); let m = [0, 0, 0], n = 0; for (let i = 0; i < src.length; i += 4) if (src[i + 3] > 200) { m[0] += src[i]; m[1] += src[i + 1]; m[2] += src[i + 2]; n++; } if (n) m = m.map(v => v / n);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (y * S + x) * 4, b = ((S - 1 - y) * S + x) * 4, k = src[a + 3] > 90 ? 1 : 0; for (let j = 0; j < 3; j++) out[b + j] = k ? src[a + j] : m[j]; out[b + 3] = src[a + 3]; }
  const t = dtex(out, S, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }
// Atlas de follaje: izquierda hojas/ramas, franja derecha corteza
export function foliage(kind) {
  return cache['f' + kind] ??= canv(512, (g, S) => {
    const r = rng(kind.length * 91), W = S * .8; g.clearRect(0, 0, S, S);
    if (kind === 'pine' || kind === 'pinesnow') {
      for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) {
        const y = 20 + i * 18, half = (W / 2 - 14) * (1 - i / 34);
        for (const s of [-1, 1]) for (let j = 0; j < 20; j++) {
          const t = j / 20, x = W / 2 + s * half * t, yy = y + t * 26 + r() * 8, L = 24 * (1 - t * .5) + 5; const l = 16 + r() * 17 + k * 7;
          g.strokeStyle = kind === 'pinesnow' && r() < .42 ? `hsl(210,24%,${74 + r() * 20}%)` : `hsl(${92 + r() * 36},${24 + r() * 16}%,${l}%)`; g.lineWidth = 3.4;
          g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * L * .8 + (r() - .5) * 14, yy + L * .7); g.stroke();
          g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * L * .5, yy - L * .5 + 6); g.stroke();
        }
      }
    } else if (kind === 'leaf') {
      for (let i = 0; i < 950; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * (W / 2 - 24) * (.82 + .18 * Math.sin(a * 5)), x = W / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 1.15, l = 17 + i / 950 * 22 + r() * 8;
        g.fillStyle = `hsl(${68 + r() * 34},${32 + r() * 18}%,${l}%)`; g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.beginPath(); g.ellipse(0, 0, 13, 6.5, 0, 0, 6.283); g.fill(); g.restore();
      }
    }
    for (let i = 0; i < 260; i++) { const l = 16 + r() * 20; g.fillStyle = `hsl(28,${14 + r() * 14}%,${l}%)`; g.fillRect(W + 6 + r() * (S - W - 8), r() * S - 20, 3 + r() * 6, 30 + r() * 90); }
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#3a2f24'; g.fillRect(W + 4, 0, S - W, S);
  });
}
export function grassBlades() {
  return cache.blades ??= canv(256, (g, S) => {
    const r = rng(7); for (let i = 0; i < 64; i++) { const x = 20 + r() * (S - 40), h = 90 + r() * 150, b = (r() - .5) * 70, l = 52 + r() * 34; const gr = g.createLinearGradient(0, S, 0, S - h); gr.addColorStop(0, `hsl(70,18%,${l * .5}%)`); gr.addColorStop(1, `hsl(64,26%,${l}%)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 4.5, S); g.quadraticCurveTo(x - 2, S - h * .6, x + b, S - h); g.quadraticCurveTo(x + 4, S - h * .5, x + 4.5, S); g.fill(); }
  });
}
export function glow() { return cache.glow ??= canv(128, (g, S) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }); }
export function smoke() { return cache.smoke ??= canv(128, (g, S) => { const r = rng(5); for (let i = 0; i < 40; i++) { const a = r() * 6.3, d = r() * 32, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 12 + r() * 18; const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); } }); }
