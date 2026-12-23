// Rejilla de navegación, línea de visión y búsqueda de caminos (A*)
export const CS = .5;
export class Grid {
  constructor(W, H) {
    this.W = W; this.H = H; const nx = this.nx = Math.round(W / CS), nz = this.nz = Math.round(H / CS), n = nx * nz;
    this.solid = new Uint8Array(n); this.low = new Uint8Array(n); this.tall = new Uint8Array(n);
    this.water = new Uint8Array(n); this.cover = new Uint8Array(n); this.surf = new Uint8Array(n); this.deck = new Uint8Array(n);
    this.g = new Float32Array(n); this.f = new Float32Array(n); this.from = new Int32Array(n); this.st = new Uint32Array(n); this.stamp = 0;
    this.heap = new Int32Array(n * 4);
  }
  idx(x, z) { const i = Math.floor(x / CS), j = Math.floor(z / CS); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  free(k, swim) { return k >= 0 && !this.solid[k] && (this.deck[k] || !this.water[k] || swim); }
  // Huella rectangular girada. hgt: 0 no tapa la vista, 1 cobertura baja, 2 tapa todo
  foot(x, z, w, d, ry, hgt, sign = 1, pad = .27) {
    const c = Math.cos(ry), s = Math.sin(ry), R = Math.hypot(w, d) / 2 + pad + CS;
    for (let j = Math.max(0, Math.floor((z - R) / CS)); j <= Math.min(this.nz - 1, (z + R) / CS); j++)
      for (let i = Math.max(0, Math.floor((x - R) / CS)); i <= Math.min(this.nx - 1, (x + R) / CS); i++) {
        const px = (i + .5) * CS - x, pz = (j + .5) * CS - z, lx = Math.abs(px * c - pz * s), lz = Math.abs(px * s + pz * c), k = j * this.nx + i;
        if (lx <= w / 2 + pad && lz <= d / 2 + pad) this.solid[k] += sign;
        if (hgt && lx <= w / 2 + .05 && lz <= d / 2 + .05) (hgt > 1 ? this.tall : this.low)[k] += sign;
      }
  }
  // Distancia recorrida por un rayo de visión antes de chocar
  ray(x, z, dx, dz, max, low) {
    const st = .25; for (let t = st; t < max; t += st) { const k = this.idx(x + dx * t, z + dz * t); if (k < 0) return t; if (this.tall[k] || (low && this.low[k] && t > .6)) return t; } return max;
  }
  los(a, b, low) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); return d < .4 || this.ray(a.x, a.z, dx / d, dz / d, d - .3, low) >= d - .31; }
  clearWalk(ax, az, bx, bz, swim) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2); for (let i = 1; i <= n; i++) if (!this.free(this.idx(ax + (bx - ax) * i / n, az + (bz - az) * i / n), swim)) return false; return true; }
  nearest(x, z, swim, max = 14) {
    const ci = Math.floor(x / CS), cj = Math.floor(z / CS); let best = -1, bd = 1e9;
    for (let r = 0; r <= max; r++) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const k = b * this.nx + a; if (this.free(k, swim)) { const d = Math.hypot((a + .5) * CS - x, (b + .5) * CS - z); if (d < bd) { bd = d; best = k; } } } if (best >= 0) return best; }
    return -1;
  }
  path(ax, az, bx, bz, swim) {
    bx = Math.min(Math.max(bx, .3), this.W - .3); bz = Math.min(Math.max(bz, .3), this.H - .3);
    let s = this.idx(ax, az), e = this.idx(bx, bz), exact = true; if (!this.free(s, swim)) s = this.nearest(ax, az, swim); if (!this.free(e, swim)) { e = this.nearest(bx, bz, swim); exact = false; }
    if (s < 0 || e < 0) return null; const nx = this.nx, ex = e % nx, ez = (e / nx) | 0;
    if (!exact) { bx = (ex + .5) * CS; bz = (ez + .5) * CS; }
    if (this.clearWalk(ax, az, bx, bz, swim)) return [{ x: bx, z: bz }];
    const { g, f, from, st, heap } = this, S = ++this.stamp; let hn = 0;
    const push = k => { if (hn >= heap.length) return; let i = hn++; while (i) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
    const pop = () => { const r = heap[0], k = heap[--hn]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[k]) break; heap[i] = heap[c]; i = c; } heap[i] = k; return r; };
    const hh = k => { const dx = Math.abs(k % nx - ex), dz = Math.abs(((k / nx) | 0) - ez); return dx + dz - .586 * Math.min(dx, dz); };
    g[s] = 0; f[s] = hh(s); from[s] = -1; st[s] = S; push(s); let ok = false;
    while (hn) {
      const k = pop(); if (k === e) { ok = true; break; } const x = k % nx, z = (k / nx) | 0;
      for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) {
        if (!dx && !dz) continue; const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= nx || b >= this.nz) continue; const m = b * nx + a; if (!this.free(m, swim)) continue;
        if (dx && dz && (!this.free(z * nx + a, swim) || !this.free(b * nx + x, swim))) continue;
        const c = g[k] + (dx && dz ? 1.414 : 1); if (st[m] !== S || c < g[m] - 1e-4) { st[m] = S; g[m] = c; f[m] = c + hh(m); from[m] = k; push(m); }
      }
    }
    if (!ok) return null;
    const pts = [{ x: bx, z: bz }]; for (let k = from[e]; k >= 0 && k !== s; k = from[k]) pts.push({ x: (k % nx + .5) * CS, z: (((k / nx) | 0) + .5) * CS }); pts.reverse();
    const out = []; let c = { x: ax, z: az }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 40); while (j > i && !this.clearWalk(c.x, c.z, pts[j].x, pts[j].z, swim)) j--; out.push(c = pts[j]); i = j + 1; }
    return out;
  }
}
