// Matemáticas, azar reproducible y ruido
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const PERM = new Float32Array(65536);
{ const r = rng(1944); for (let i = 0; i < 65536; i++) PERM[i] = r(); }
const h2 = (x, y) => PERM[((x * 251 + y * 14083) ^ (y << 5)) & 65535];
// Ruido de valor; con `per` se repite cada `per` celdas (texturas en mosaico)
export function noise(x, y, per = 0) {
  let xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  let x1 = xi + 1, y1 = yi + 1;
  if (per) { xi = ((xi % per) + per) % per; x1 = ((x1 % per) + per) % per; yi = ((yi % per) + per) % per; y1 = ((y1 % per) + per) % per; }
  const a = h2(xi, yi), b = h2(x1, yi), c = h2(xi, y1), d = h2(x1, y1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, oct = 4, per = 0) {
  let s = 0, a = .5, t = 0;
  for (let i = 0; i < oct; i++) { s += noise(x + i * 17 * (per ? 0 : 1), y, per) * a; t += a; a *= .5; x *= 2; y *= 2; per *= 2; }
  return s / t;
}
// Celdas de Worley en mosaico: [distancia al borde, id]
export function cells(x, y, per, out) {
  const xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = (((xi + i) % per) + per) % per, cy = (((yi + j) % per) + per) % per;
    const px = xi + i + .15 + .7 * h2(cx, cy + 300), py = yi + j + .15 + .7 * h2(cx + 300, cy);
    const d = Math.hypot(px - x, py - y);
    if (d < d1) { d2 = d1; d1 = d; id = h2(cx + 77, cy + 99); } else if (d < d2) d2 = d;
  }
  out[0] = d2 - d1; out[1] = id; out[2] = d1; return out;
}
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function lineDist(px, pz, pts) { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(px, pz, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; }
// Distancia con signo a un polígono: positiva dentro
export function polyDist(px, pz, poly) {
  let d = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    d = Math.min(d, segDist(px, pz, ax, az, bx, bz));
    if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) inside = !inside;
  }
  return inside ? d : -d;
}
