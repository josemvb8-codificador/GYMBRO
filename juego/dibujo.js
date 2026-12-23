// Dibujos en canvas. Cada criatura se dibuja con el origen en los pies y ~100 unidades de alto.
const cv = document.getElementById('cv'), g = cv.getContext('2d');
let W = 0, H = 0;
const calma = matchMedia('(prefers-reduced-motion:reduce)');
const medir = () => {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
};
const roCv = new ResizeObserver(medir); roCv.observe(cv);

const P = (c, f) => { g.beginPath(); f(); g.fillStyle = c; g.fill(); };
const O = (c, x, y, rx, ry = rx, a = 0) => P(c, () => g.ellipse(x, y, rx, ry, a, 0, 7));
const L = (c, w, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const T = (c, ...p) => P(c, () => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); });
const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
const mez = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

function ojos(x, y, s, sep, color = '#2a0d06', enojo) {
  for (const k of [-1, 1]) {
    O(color, x + k * sep, y, 5 * s, 7 * s); O('#fff', x + k * sep + 1.6 * s, y - 2.5 * s, 1.9 * s);
    if (enojo) L(color, 3.5 * s, x + k * (sep + 8 * s), y - 14 * s, x + k * (sep - 4 * s), y - 9 * s);
  }
}
// Llama con base redonda: ancho w, alto h, la punta se mece con m.
function llama(c, w, h, m) {
  P(c, () => {
    g.moveTo(0, 0); g.bezierCurveTo(-w * .75, 0, -w * .72, -h * .42, -w * .42, -h * .62);
    g.quadraticCurveTo(-w * .34, -h * .5, -w * .22, -h * .5);
    g.quadraticCurveTo(-w * .2, -h * .82, m, -h);
    g.quadraticCurveTo(w * .1, -h * .74, w * .27, -h * .56);
    g.quadraticCurveTo(w * .36, -h * .6, w * .42, -h * .74);
    g.bezierCurveTo(w * .78, -h * .4, w * .7, 0, 0, 0);
  });
}
function bufanda(y, w, n, t) {
  if (!n) return;
  const c = n > 5 ? '#fff3d0' : n > 2 ? '#7b2f78' : '#1c7a80', d = n > 5 ? '#d8b36a' : n > 2 ? '#571d56' : '#12585d';
  P(d, () => { g.moveTo(-w * .7, y); g.quadraticCurveTo(-w - 14, y + 4 + Math.sin(t * 3) * 4, -w - 24, y + 20); g.lineTo(-w - 8, y + 24); g.quadraticCurveTo(-w, y + 12, -w * .5, y + 9); });
  P(c, () => g.roundRect(-w, y - 5, w * 2, 13, 7));
}
function baston(x, y, n) {
  if (!n) return;
  L('#5b3420', 6, x, y + 26, x + 7, y - 42);
  const r = 7 + n * 1.1; O('#e2502a', x + 8, y - 46, r + 3); O('#ffce45', x + 8, y - 47, r * .65);
}
const gema = (y, n) => { if (n) { const r = 4 + n; T('#0f6c78', 0, y - r, r, y, 0, y + r, -r, y); T('#8ff0e4', 0, y - r, r * .5, y, 0, y + r * .2, -r, y); } };

function heroe(f, s, t) {
  const m = calma.matches ? 0 : Math.sin(t * 5) * 7, b = calma.matches ? 0 : Math.sin(t * 2.6) * 1.5;
  O('rgba(10,50,60,.28)', 6, 0, [28, 34, 44, 60][f], 7);
  if (f === 0) {
    g.translate(0, -8 + b);
    llama('#cf3416', 44, 66, m); llama('#f4701f', 34, 48, m * .6); O('#ffce45', 0, -15, 15, 13);
    ojos(3, -20, .8, 8); L('#2a0d06', 2.5, 0, -11, 3, -9, 7, -11);
    baston(28, -12, s.arma); bufanda(-6, 17, s.capa, t); gema(3, s.gema); return;
  }
  if (f === 1) {
    L('#3a2320', 9, -11, -16, -12, -3); L('#3a2320', 9, 11, -16, 13, -3);
    g.translate(0, -12 + b);
    L('#cf3416', 10, -20, -28, -34, -18); L('#cf3416', 10, 20, -28, 36, -26);
    llama('#cf3416', 56, 92, m); llama('#f4701f', 44, 66, m * .6); O('#ffce45', 0, -20, 19, 17);
    ojos(4, -34, 1, 10); P('#2a0d06', () => g.arc(4, -23, 6, 0, 3.15));
    baston(38, -26, s.arma); bufanda(-13, 23, s.capa, t); gema(1, s.gema); return;
  }
  if (f === 2) {
    L('#3a2320', 13, -16, -20, -18, -5); L('#3a2320', 13, 16, -20, 20, -5);
    g.translate(0, -16 + b);
    L('#b3270f', 14, -30, -40, -48, -24); L('#cf3416', 14, 30, -40, 50, -34);
    llama('#b3270f', 82, 134, m * 1.3); llama('#e2502a', 68, 108, m); llama('#f99a2b', 50, 78, m * .6); O('#ffe07a', 0, -24, 22, 20);
    T('#3a2320', -24, -62, -36, -88, -13, -70); T('#3a2320', 30, -62, 42, -88, 19, -70);
    ojos(4, -48, 1.25, 13, '#2a0d06', 1); P('#2a0d06', () => { g.moveTo(-6, -33); g.quadraticCurveTo(4, -20, 16, -33); });
    baston(53, -36, s.arma); bufanda(-19, 32, s.capa, t); gema(-2, s.gema); return;
  }
  L('#2f2226', 22, -26, -18, -28, -9); L('#2f2226', 22, 26, -18, 30, -9);
  g.translate(0, -18 + b);
  g.save(); g.translate(0, -84); llama('#cf3416', 62, 70, m * 1.4); llama('#f99a2b', 42, 48, m); llama('#ffe07a', 24, 30, m * .5); g.restore();
  L('#2f2226', 22, -44, -48, -66, -22); O('#e2502a', -67, -18, 13); L('#43302f', 22, 44, -48, 68, -34); O('#e2502a', 70, -31, 13);
  P('#43302f', () => { g.moveTo(-30, -94); g.lineTo(-14, -88); g.lineTo(2, -95); g.lineTo(16, -88); g.lineTo(30, -94); g.quadraticCurveTo(44, -50, 60, -8); g.quadraticCurveTo(0, 12, -60, -8); g.quadraticCurveTo(-44, -50, -30, -94); });
  P('#2f2226', () => { g.moveTo(-30, -94); g.quadraticCurveTo(-44, -50, -60, -8); g.quadraticCurveTo(-40, 1, -22, 2); g.quadraticCurveTo(-30, -48, -14, -88); });
  L('#ff7a24', 5, -20, -90, -24, -74, -16, -62); L('#ff7a24', 5, 22, -90, 28, -70, 24, -60); L('#ffce45', 4, 40, -20, 30, -12, 34, -3); L('#ff7a24', 4, -44, -24, -34, -12);
  ojos(6, -50, 1.4, 16, '#ffce45', 1); P('#ff7a24', () => { g.moveTo(-10, -30); g.quadraticCurveTo(6, -14, 22, -30); g.quadraticCurveTo(6, -25, -10, -30); });
  baston(74, -34, s.arma); bufanda(-12, 50, s.capa, t); gema(6, s.gema);
}

const RIVAL = {
  gota(t, z) {
    const c = ['#4bb3c4', '#2f7fa8', '#6a78b8'][z], b = Math.sin(t * 3) * 3;
    O('rgba(10,50,60,.25)', 4, 0, 34, 7);
    P(c, () => { g.moveTo(-4, -92 - b); g.bezierCurveTo(6, -62, 40, -48, 38, -22); g.bezierCurveTo(36, 4, -36, 4, -38, -22); g.bezierCurveTo(-38, -46, -8, -58, -4, -92 - b); });
    P('rgba(8,40,70,.2)', () => { g.moveTo(38, -22); g.bezierCurveTo(36, 4, -36, 4, -38, -22); g.quadraticCurveTo(0, 2, 38, -22); });
    O('rgba(255,255,255,.7)', -18, -40, 5, 11, .5); ojos(-6, -28, 1, 12, '#0b2c3f', 1); L('#0b2c3f', 3, -14, -12, -6, -15, 2, -12);
  },
  bola(t, z) {
    const c = ['#f4fbfa', '#dcebf7', '#e6e0f4'][z], d = ['#b4d6da', '#a4c0dc', '#b6add6'][z];
    O('rgba(10,50,60,.25)', 4, 0, 42, 8);
    L('#5b3420', 5, -30, -40, -56, -56 + Math.sin(t * 3) * 5); L('#5b3420', 5, 30, -40, 54, -58 - Math.sin(t * 3) * 5);
    O(d, 0, -30, 38, 32); O(c, -3, -33, 34, 28); O(d, 0, -72, 27, 25); O(c, -3, -74, 23, 21);
    ojos(-8, -76, .9, 9, '#132c3a', 1); T('#e58a2a', -10, -69, -34, -63, -9, -62); L('#132c3a', 3, -14, -56, -5, -58, 4, -55);
    T('#0f6c78', -24, -90, 18, -96, 2, -118 - z * 6);
  },
  murci(t, z) {
    const c = ['#3b7f94', '#2d5e8c', '#5c549c'][z], d = ['#235c6e', '#1d416a', '#403a78'][z], a = Math.sin(t * 9) * 16;
    O('rgba(10,50,60,.2)', 4, 0, 26, 5); g.translate(0, -34 + Math.sin(t * 3) * 6);
    for (const k of [-1, 1]) P(d, () => { g.moveTo(k * 14, -34); g.quadraticCurveTo(k * 40, -62 - a, k * 74, -44 - a); g.quadraticCurveTo(k * 60, -34 - a * .5, k * 58, -18 - a * .4); g.quadraticCurveTo(k * 46, -26, k * 38, -10); g.quadraticCurveTo(k * 28, -18, k * 12, -12); });
    T(c, -20, -44, -22, -72, -4, -52); T(c, 20, -44, 22, -72, 4, -52); O(c, 0, -30, 25, 26); O('#cdeef0', 0, -18, 13, 11);
    ojos(-4, -36, 1, 10, '#fff', 0); O('#a3230a', -14, -36, 3); O('#a3230a', 6, -36, 3); T('#fff', -10, -23, -4, -23, -7, -13); T('#fff', 2, -23, 8, -23, 5, -13);
  },
  erizo(t, z) {
    const c = ['#79cdd6', '#6aa7dc', '#9a96e0'][z], d = ['#38909e', '#386ea6', '#5c58ac'][z];
    O('rgba(10,50,60,.25)', 4, 0, 44, 8);
    for (let i = 0; i < 9; i++) { const a = -2.95 + i * .33, r = 66 + (i % 2) * 14 + Math.sin(t * 4 + i) * 2, x = 6, y = -24; T(i % 2 ? c : d, x + Math.cos(a - .2) * 28, y + Math.sin(a - .2) * 28, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + .2) * 28, y + Math.sin(a + .2) * 28); }
    O(d, 6, -22, 38, 24); O('#eef8f6', -12, -20, 26, 20); O('#132c3a', -38, -20, 5); ojos(-16, -26, .9, 9, '#132c3a', 1); O('#132c3a', -18, -1, 8, 4); O('#132c3a', 20, -1, 8, 4);
  },
  oso(t) {
    const b = Math.sin(t * 2) * 2; O('rgba(10,50,60,.28)', 4, 0, 72, 11);
    O('#8fb9c4', -30, -10, 20, 14); O('#8fb9c4', 34, -10, 20, 14); O('#a9ced6', 4, -56 + b, 58, 52); O('#e9f5f4', -5, -58 + b, 50, 46);
    P('#8fb9c4', () => g.ellipse(-56, -52 + b, 15, 30, .5, 0, 7)); P('#8fb9c4', () => g.ellipse(58, -52 + b, 15, 30, -.5, 0, 7));
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) T('#23808f', k * 58 + i * 8 - 12, -30 + b, k * 58 + i * 8 - 5, -30 + b, k * 58 + i * 8 - 9, -14 + b);
    O('#a9ced6', -36, -138 + b, 13); O('#a9ced6', 26, -138 + b, 13); O('#a9ced6', -4, -112 + b, 42, 35); O('#f7fcfb', -8, -113 + b, 37, 31);
    O('#c8e2e4', -14, -99 + b, 19, 14); O('#132c3a', -16, -106 + b, 7, 5); ojos(-12, -120 + b, 1.1, 16, '#132c3a', 1); L('#132c3a', 3.5, -24, -93 + b, -15, -97 + b, -5, -93 + b);
    for (let i = 0; i < 5; i++) T('#5cbccb', -40 + i * 18, -78 + b, -26 + i * 18, -78 + b, -33 + i * 18, -56 + b + (i % 2) * 8);
  },
  kraken(t) {
    O('rgba(10,40,70,.3)', 0, 0, 92, 13); O('#1c5f86', 0, -2, 84, 9);
    for (let i = 0; i < 6; i++) { const k = i < 3 ? -1 : 1, n = i % 3, x = k * (30 + n * 20), s = Math.sin(t * 2.4 + i) * 10; g.beginPath(); g.moveTo(x * .7, -6); g.bezierCurveTo(x * 1.5, -20, x * 1.1 + s, -60 - n * 12, x * 1.35 + s, -84 + n * 16); g.strokeStyle = n % 2 ? '#2b7fae' : '#256d99'; g.lineWidth = 15 - n * 2; g.lineCap = 'round'; g.stroke(); }
    P('#3390bd', () => { g.moveTo(-44, -6); g.bezierCurveTo(-50, -60, -62, -150, 0, -158); g.bezierCurveTo(62, -150, 50, -60, 44, -6); });
    P('#256d99', () => { g.moveTo(44, -6); g.bezierCurveTo(50, -60, 62, -150, 0, -158); g.bezierCurveTo(40, -120, 26, -50, 18, -6); });
    O('#bfeaf2', -22, -128, 7, 13, .5); O('#8fd0e4', 12, -138, 5); O('#8fd0e4', -4, -112, 4);
    for (const x of [-22, 14]) { O('#fff', x, -72, 13, 15); O('#0b2338', x - 3, -70, 6, 9); } L('#0b2338', 6, -38, -94, -12, -86); L('#0b2338', 6, 30, -94, 4, -86); L('#0b2338', 4, -18, -42, -4, -48, 10, -42);
  },
  rey(t) {
    const b = Math.sin(t * 1.8) * 3; O('rgba(20,30,70,.3)', 0, 0, 74, 12);
    P('#3d3f86', () => { g.moveTo(-26, -112 + b); g.quadraticCurveTo(-66, -50, -72, -2); g.lineTo(-48, -10); g.lineTo(-24, 0); g.lineTo(0, -9); g.lineTo(24, 0); g.lineTo(48, -10); g.lineTo(72, -2); g.quadraticCurveTo(66, -50, 26, -112 + b); });
    P('#2b2c66', () => { g.moveTo(26, -112 + b); g.quadraticCurveTo(66, -50, 72, -2); g.lineTo(48, -10); g.lineTo(28, -2); g.quadraticCurveTo(32, -60, 8, -112 + b); });
    O('#eef6fb', 0, -106 + b, 44, 17); for (let i = 0; i < 6; i++) O('#cfe0ee', -34 + i * 14, -98 + b, 8);
    L('#9fd8ea', 7, -66, 0, -66, -138 + b); T('#d8f7fb', -66, -186 + b, -48, -150 + b, -66, -126 + b, -84, -150 + b); T('#6fc4dc', -66, -186 + b, -48, -150 + b, -66, -126 + b); O('#9fc6e0', -60, -74 + b, 12);
    O('#a7cce4', 0, -138 + b, 31, 32); O('#cfe6f4', -5, -140 + b, 26, 28);
    P('#fff', () => { g.moveTo(-32, -134 + b); g.quadraticCurveTo(-4, -118 + b, 28, -134 + b); g.quadraticCurveTo(26, -96 + b, -6, -70 + b); g.quadraticCurveTo(-32, -96 + b, -32, -134 + b); });
    ojos(-6, -143 + b, 1, 12, '#17204a', 1); L('#17204a', 3, -12, -118 + b, -4, -121 + b, 4, -118 + b);
    T('#7fdcec', -34, -158 + b, -40, -196 + b, -18, -176 + b, -10, -210 + b, 4, -176 + b, 26, -200 + b, 30, -158 + b); T('#d8f7fb', -34, -158 + b, -40, -196 + b, -22, -160 + b); T('#d8f7fb', -14, -160 + b, -10, -210 + b, 0, -160 + b);
  },
};

const copos = Array.from({ length: 46 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, r: 1.5 + i % 4, v: .025 + (i % 5) * .009 }));
const CIELO = [['#5fb8bf', '#f7d3c6'], ['#4a9fc4', '#d8ecdf'], ['#6b74b8', '#f3bcc4']];

// calor: 0 = invierno completo, 1 = deshielo.
function paisaje(z, calor, t) {
  const suelo = H * .72, c = CIELO[z];
  g.fillStyle = grad(0, suelo, mez(c[0], '#f29a5c', calor * .55), mez(c[1], '#ffe3a1', calor)); g.fillRect(0, 0, W, H);
  O(mez('#fff6e8', '#fff0b0', calor), W * .5, suelo * (.62 - calor * .2), Math.min(W, H) * .11);
  const cerro = (k, a, col, nieve, fase) => {
    const n = Math.ceil(W / (a * 1.5)) + 1;
    for (let i = 0; i < n; i++) {
      const x = (i + fase) * a * 1.5, h = a * (.75 + ((i * 7) % 5) * .11), y = suelo + 8;
      P(col, () => { g.moveTo(x - a, y); g.quadraticCurveTo(x - a * .3, y - h * .5, x - a * .1, y - h); g.quadraticCurveTo(x, y - h * 1.08, x + a * .13, y - h); g.quadraticCurveTo(x + a * .4, y - h * .45, x + a, y); });
      if (calor < .85) P(nieve, () => { const q = 1 - calor * .8, d = h * .34 * q; g.moveTo(x - a * .1, y - h); g.quadraticCurveTo(x, y - h * 1.08, x + a * .13, y - h); g.lineTo(x + a * (.13 + .22 * q), y - h + d); g.lineTo(x + a * .1, y - h + d * .7); g.lineTo(x, y - h + d * 1.15); g.lineTo(x - a * .1, y - h + d * .7); g.lineTo(x - a * (.1 + .17 * q), y - h + d); });
    }
  };
  const u = Math.max(H * .3, 90);
  cerro(0, u * 1.35, mez(['#8cc5cb', '#86bcd2', '#9a9fcd'][z], '#e0a878', calor * .6), '#eff8f7', .2);
  cerro(1, u * .85, mez(['#4f9ba4', '#4d8fb3', '#6a6fae'][z], '#a9854f', calor * .6), '#e2f1f1', .55);
  const pino = (x, y, s) => {
    const v = mez(['#1d5f62', '#1f5876', '#34397a'][z], '#2f7a3c', calor);
    g.fillStyle = '#4a2f24'; g.fillRect(x - 3 * s, y - 12 * s, 6 * s, 14 * s);
    for (let i = 0; i < 3; i++) { const w = (30 - i * 7) * s, yy = y - (10 + i * 22) * s; T(v, x - w, yy, x, yy - 40 * s, x + w, yy); if (calor < .7) T('#f3faf7', x - w * .42, yy - 23 * s, x, yy - 40 * s, x + w * .42, yy - 23 * s, x, yy - 17 * s); }
  };
  const e = H / 330;
  for (let i = 0; i * 74 * e < W + 60; i++) if (i % 5 !== 3) pino(i * 74 * e + 10, suelo + 6, e * (.8 + ((i * 3) % 4) * .14));
  P(grad(suelo, H, mez('#f6fcfa', '#a9c65a', calor), mez(['#a9d3d8', '#9ccbe0', '#b3b4dc'][z], '#6f9a3c', calor)), () => { g.moveTo(0, suelo + 6); g.quadraticCurveTo(W * .3, suelo - 12, W * .6, suelo + 4); g.quadraticCurveTo(W * .85, suelo + 12, W, suelo); g.lineTo(W, H); g.lineTo(0, H); });
  if (z === 1) { O(mez('#7fc3dc', '#3f9fc4', calor), W * .56, suelo + (H - suelo) * .6, W * .4, (H - suelo) * .24); O(mez('#a8dcea', '#66b8d4', calor), W * .54, suelo + (H - suelo) * .55, W * .33, (H - suelo) * .13); }
  const nc = Math.round(copos.length * (1 - calor));
  for (const p of copos.slice(0, nc)) O('rgba(255,255,255,.85)', ((p.x + (calma.matches ? 0 : Math.sin(t * .5 + p.y * 9) * .02)) % 1) * W, ((p.y + (calma.matches ? 0 : t * p.v)) % 1) * H, p.r);
}
function fogata(x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s); O('rgba(10,50,60,.22)', 0, 2, 34, 6);
  L('#4a2f24', 9, -24, 0, 22, -9); L('#6b4330', 9, 24, 0, -22, -9);
  const m = calma.matches ? 0 : Math.sin(t * 6) * 5; g.translate(0, -6); llama('#e2502a', 34, 50, m); llama('#ffce45', 20, 30, m * .6); g.restore();
}
