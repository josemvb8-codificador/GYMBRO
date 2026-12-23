// Sonido sintetizado con WebAudio: no hay archivos de audio
let C, out, mus, nb, on = true, siren, amb; export const audio = { x: 0, z: 0 };
export function initAudio() {
  if (C) { C.resume(); return; } try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = C.createGain(); out.gain.value = on ? .8 : 0; const cp = C.createDynamicsCompressor(); out.connect(cp); cp.connect(C.destination); mus = C.createGain(); mus.gain.value = .32; mus.connect(out);
  nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; loop();
}
export function setSound(v) { on = v; if (out) out.gain.value = v ? .8 : 0; }
const vol = p => p ? Math.max(0, 1 - Math.hypot(p.x - audio.x, p.z - audio.z) / 48) : 1;
function noise(dur, f, q, g, type = 'lowpass', t = 0, f2) { if (!C || g <= 0) return; const s = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(), n = C.currentTime + t; s.buffer = nb; s.loop = true; F.type = type; F.frequency.setValueAtTime(f, n); if (f2) F.frequency.exponentialRampToValueAtTime(f2, n + dur); F.Q.value = q; G.gain.setValueAtTime(g, n); G.gain.exponentialRampToValueAtTime(.0008, n + dur); s.connect(F).connect(G).connect(out); s.start(n, Math.random()); s.stop(n + dur); }
function tone(f, dur, g, type = 'sine', t = 0, f2, dst) { if (!C || g <= 0) return; const o = C.createOscillator(), G = C.createGain(), n = C.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + dur); G.gain.setValueAtTime(.0001, n); G.gain.linearRampToValueAtTime(g, n + .012); G.gain.exponentialRampToValueAtTime(.0006, n + dur); o.connect(G).connect(dst || out); o.start(n); o.stop(n + dur + .02); }
export const sfx = {
  shot(p) { const v = vol(p); noise(.3, 2600, .6, .8 * v, 'lowpass', 0, 260); noise(.05, 5000, 1, .6 * v, 'highpass'); tone(150, .14, .5 * v, 'triangle', 0, 45); noise(.8, 700, .5, .12 * v, 'lowpass', .07, 180); },
  rifle(p) { sfx.shot(p); noise(1.2, 1100, .5, .2, 'lowpass', .1, 140); }, harpoon(p) { noise(.16, 1700, 2, .4 * vol(p), 'bandpass', 0, 500); }, knife(p) { const v = vol(p); noise(.1, 3800, 3, .3 * v, 'bandpass', 0, 1300); noise(.16, 420, 1, .5 * v, 'lowpass', .1); },
  thud(p) { noise(.2, 220, 1, .7 * vol(p)); }, step(p, r) { noise(.07, r ? 900 : 480, 1, (r ? .1 : .045) * vol(p), 'bandpass'); }, splash(p) { noise(.45, 1100, .8, .25 * vol(p), 'bandpass', 0, 380); }, cut(p) { for (const t of [0, .09]) tone(2300, .06, .14 * vol(p), 'square', t, 1500); },
  boom(p) { const v = .35 + .65 * vol(p); noise(2.1, 900, .4, 1.5 * v, 'lowpass', 0, 50); tone(95, 1, 1 * v, 'sine', 0, 26); noise(.3, 3000, .5, .6 * v, 'highpass'); }, click() { tone(620, .045, .1, 'square'); }, ok() { tone(440, .07, .1, 'triangle'); tone(660, .1, .1, 'triangle', .06); }, no() { tone(170, .14, .14, 'square'); },
  huh(p) { const v = vol(p); tone(210, .12, .2 * v, 'sawtooth', 0, 260); tone(260, .16, .2 * v, 'sawtooth', .13, 320); }, alert(p) { const v = vol(p); tone(330, .1, .3 * v, 'sawtooth', 0, 250); tone(390, .26, .3 * v, 'sawtooth', .13, 240); [110, 165, 233].forEach(f => tone(f, .8, .1, 'sawtooth', 0)); }, tick(p) { tone(1300, .03, .12 * vol(p), 'square'); },
  radio(p) { const v = vol(p) * .06; const n = [392, 440, 523, 440, 392, 330]; n.forEach((f, i) => tone(f, .24, v, 'square', i * .26)); noise(1.6, 2400, 2, v * .6, 'bandpass'); }, win() { [392, 392, 392, 523, 659, 784].forEach((f, i) => tone(f, .32, .22, 'sawtooth', [0, .16, .32, .48, .8, 1.12][i])); }, lose() { [330, 294, 262, 196].forEach((f, i) => tone(f, .6, .2, 'sawtooth', i * .32)); }, goal() { [523, 659, 784].forEach((f, i) => tone(f, .22, .16, 'triangle', i * .11)); }
};
export function alarmSound(v) { if (!C) return; if (v && !siren) { const o = C.createOscillator(), l = C.createOscillator(), a = C.createGain(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.value = 520; l.frequency.value = .32; a.gain.value = 190; l.connect(a).connect(o.frequency); g.gain.value = .035; o.connect(g).connect(out); o.start(); l.start(); siren = [o, l, g]; } else if (!v && siren) { const [o, l, g] = siren; g.gain.setTargetAtTime(0, C.currentTime, .4); o.stop(C.currentTime + 2); l.stop(C.currentTime + 2); siren = null; } }
export function ambience(kind) { if (!C) return; amb?.forEach(a => { try { a.stop(); } catch { } }); amb = null; if (!kind) return; const s = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(), L = C.createOscillator(), A = C.createGain(); s.buffer = nb; s.loop = true; const c = { atardecer: [420, .055, .11, .03], noche: [3200, .06, .2, .01], nieve: [360, .08, .09, .045] }[kind]; F.type = kind === 'noche' ? 'bandpass' : 'lowpass'; F.frequency.value = c[0]; F.Q.value = .5; G.gain.value = c[1]; L.frequency.value = c[2]; A.gain.value = c[3]; L.connect(A).connect(G.gain); s.connect(F).connect(G).connect(out); s.start(); L.start(); amb = [s, L]; }
// Música: bajo y caja militar que se tensan con el peligro
export const music = { play: false, danger: 0 }; let step = 0, next = 0;
function loop() {
  setInterval(() => {
    if (!C || !music.play || !on) return; if (next < C.currentTime) next = C.currentTime + .05; while (next < C.currentTime + .25) {
      const t = next - C.currentTime, D = music.danger, b = step % 32, bar = (step >> 5) % 4, root = [55, 55, 65.4, 49][bar]; if (b % 8 === 0) tone(root, 1.1, .34, 'triangle', t, null, mus); if (b === 0) for (const k of [1, 1.189, 1.498]) tone(root * 4 * k, 3.6, .045, 'sawtooth', t, null, mus);
      if (b === 12 || b === 28) tone(root * 1.5, .4, .2, 'triangle', t, null, mus); if (D > .3 && b % 4 === 0) tone(root * 2, .16, .2, 'sawtooth', t, null, mus); const sn = D > .3 ? [0, 3, 4, 6, 8, 11, 12, 14] : [0, 6, 7]; if (sn.includes(b % 16)) noise(.07, 1900, .8, (b % 8 ? .02 : .036) * (1 + D), 'bandpass', t); if (D > .6 && b % 16 === 0) tone(root * 8, 1.1, .06, 'sawtooth', t, root * 7.5, mus);
      step++; next += D > .3 ? .125 : .165;
    }
  }, 60);
}
