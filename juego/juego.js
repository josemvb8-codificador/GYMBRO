const $ = q => document.querySelector(q), ui = $('#ui'), hud = $('#hud'), fx = $('#fx');
const espera = ms => new Promise(r => setTimeout(r, ms));
const azar = (a, b) => a + Math.random() * (b - a);

/* ---------- partida guardada ---------- */
const NUEVA = { gen: 0, total: 0, nivel: 1, xp: 0, ascuas: 0, fue: 0, vid: 0, tem: 0, arma: 0, capa: 0, gema: 0, meta: 0, ciclo: 0, puntos: 0, mudo: 0, lento: 0 };
const limpia = o => { const s = { ...NUEVA }; for (const k in s) { const v = Number(o?.[k]); if (Number.isFinite(v) && v >= 0) s[k] = Math.floor(v); } s.nivel = Math.max(1, s.nivel); s.meta = Math.min(RIVALES.length, s.meta); return s; };
const CLAVE = 'brasa-partida';
const leeLocal = () => { try { return limpia(JSON.parse(localStorage.getItem(CLAVE))); } catch { return { ...NUEVA }; } };
let S = leeLocal(), nube = null, enviando = false, pendiente = false, remota = null;
const avanza = (a, b) => a.gen - b.gen || a.total - b.total;   // > 0 si a va más adelantada
function guarda() {
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch {}
  sube();
}
async function sube() {
  if (!nube) return;
  if (enviando) { pendiente = true; return; }
  enviando = true;
  try { await nube.set({ ...S }); } catch {}
  enviando = false;
  if (pendiente) { pendiente = false; sube(); }
}
// En claude.ai la partida sigue a la persona entre dispositivos; en otro sitio se queda en el navegador.
async function conecta() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id(); if (!id) return;
    const doc = db.collection('data/users/' + id).doc('partida'), s = await doc.get();
    if (!s.exists && s.metadata?.fromCache) return;
    nube = doc;
    if (s.exists) { const r = limpia(s.data()); if (avanza(r, S) > 0) { remota = r; adopta(); return; } if (avanza(r, S) === 0) return; }
    if (S.total || S.gen) sube();
  } catch {}
}
function adopta() {
  if (!remota || !['title', 'camp'].includes(pantalla)) return;
  if (avanza(remota, S) > 0) { S = remota; sel = null; try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch {} pantalla === 'title' ? portada() : campamento(); }
  remota = null;
}

/* ---------- sonido ---------- */
let ac;
function suena(tipo) {
  if (S.mudo) return;
  try {
    ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    const N = { ok: [330], top: [523, 784], mal: [140], pum: [110, 80], cura: [392, 494, 587], gana: [392, 523, 659, 784], evo: [262, 330, 392, 523, 659, 784], cae: [294, 220, 165] }[tipo];
    N.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .09; o.type = tipo === 'pum' || tipo === 'mal' ? 'sawtooth' : 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.13, t); v.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + .24); });
  } catch {}
}

/* ---------- pantallas ---------- */
let pantalla = 'title', sel = null, F = null, B = null, vez = 0;
const va = p => { pantalla = p; document.body.dataset.s = p; fx.textContent = ''; ui.scrollTop = 0; };
const di = t => { $('#say').textContent = t; };

function portada() {
  va('title'); hud.innerHTML = '';
  const hay = S.total || S.meta;
  ui.innerHTML = `<h1>Brasa</h1><p>El invierno no se va. Tú eres la última chispa: gana batallas, evoluciona y derrítelo.</p>
  <div class="row"><button class="go" id="jugar" style="flex:0 1 280px"><strong>${hay ? 'Seguir: ' + FORMAS[forma(S.nivel)].n + ', nivel ' + S.nivel : 'Jugar'}</strong></button></div>`;
  $('#jugar').onclick = () => { suena('ok'); hay ? campamento() : pelea(0); };
}

function campamento() {
  F = null; B = null; vez++; va('camp'); adopta0();
  if (S.puntos) return subida();
  sel ??= Math.min(S.meta, RIVALES.length - 1);
  const f = forma(S.nivel), sig = FORMAS[f + 1], r = RIVALES[sel], e = statsRival(sel, S.ciclo), fin = S.meta >= RIVALES.length;
  hud.innerHTML = '';
  ui.innerHTML = `<div><h2>${FORMAS[f].n}, nivel ${S.nivel}</h2>
   <div class="xp"><i style="width:${S.xp / xpPara(S.nivel) * 100}%"></i></div>
   <p class="muted stats"><span>Vida ${vidaMax(S)}</span><span>Daño ${Math.round(ataque(S))}</span><span>${S.ascuas} ascuas</span><span>${sig ? 'Evoluciona al nivel ' + sig.nivel : 'Forma final'}</span></p></div>
  <div class="sec"><h2>${ZONAS[Math.floor(sel / 5)]}</h2><div id="path">${RIVALES.map((x, i) => `${i && i % 5 === 0 ? '<span class="gap"></span>' : ''}<button data-i="${i}" class="${x.jefe ? 'boss ' : ''}${i < S.meta ? 'done ' : ''}${i === sel ? 'sel' : ''}" ${i > S.meta ? 'disabled' : ''} aria-label="Batalla ${i + 1}: ${x.n}${x.jefe ? ', jefe' : ''}">${x.jefe ? 'Jefe' : i + 1}</button>`).join('')}</div>
   <div class="row"><button class="go" id="pelear"><strong>Pelear con ${r.n}</strong><small>Vida ${e.vida}, ataque ${e.atk}${sel < S.meta ? '. Repetida: da la mitad' : ''}</small></button>
   ${fin ? '<button id="ciclo"><strong>Nuevo invierno</strong><small>Vuelve el frío, más fuerte. Conservas todo.</small></button>' : ''}</div></div>
  <div class="sec"><h2>Equipo</h2><div class="grid">${EQUIPO.map(q => { const n = S[q.id], p = precio(n), top = n >= q.max; return `<button class="gear" data-q="${q.id}" ${top || S.ascuas < p ? 'disabled' : ''}><span><strong>${q.n}${n ? ' ' + n : ''}</strong><small>${q.txt}</small></span><small class="cost">${top ? 'Al máximo' : (n ? 'Mejorar: ' : 'Forjar: ') + p + ' ascuas'}</small></button>`; }).join('')}</div></div>
  <div class="sec row"><button id="lento" aria-pressed="${!!S.lento}">Barra ${S.lento ? 'lenta' : 'normal'}</button><button id="mudo" aria-pressed="${!!S.mudo}">Sonido ${S.mudo ? 'apagado' : 'encendido'}</button><button id="borrar">Empezar de cero</button></div>`;
  $('#path .sel')?.scrollIntoView({ block: 'nearest', inline: 'center' }); ui.scrollTop = 0;
  ui.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { sel = +b.dataset.i; campamento(); $(`[data-i="${sel}"]`).focus(); });
  ui.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const q = b.dataset.q, y = ui.scrollTop; S.ascuas -= precio(S[q]); S[q]++; S.total++; suena('top'); guarda(); campamento(); ui.scrollTop = y; $(`[data-q="${q}"]`).focus(); });
  $('#pelear').onclick = () => pelea(sel);
  if (fin) $('#ciclo').onclick = () => { S.ciclo++; S.meta = 0; S.total++; sel = null; guarda(); campamento(); };
  $('#lento').onclick = () => { S.lento ^= 1; guarda(); campamento(); $('#lento').focus(); };
  $('#mudo').onclick = () => { S.mudo ^= 1; guarda(); campamento(); $('#mudo').focus(); };
  let seguro = 0; $('#borrar').onclick = e => { if (!seguro++) { e.currentTarget.textContent = 'Toca otra vez para borrar tu avance'; return; } S = { ...NUEVA, gen: S.gen + 1, mudo: S.mudo, lento: S.lento }; sel = null; guarda(); portada(); };
}
function adopta0() { if (remota) { if (avanza(remota, S) > 0) { S = remota; sel = null; guarda(); } remota = null; } }

function subida() {
  va('level'); hud.innerHTML = '';
  const n = S.nivel - S.puntos + 1, evo = FORMAS.findIndex(x => x.nivel === n);
  if (evo > 0) suena('evo');
  const nuevo = evo > 0 && MOVS.find(m => m.forma === evo);
  ui.innerHTML = `<h2>${evo > 0 ? '¡Evolucionaste a ' + FORMAS[evo].n + '!' : 'Nivel ' + n}</h2><p class="muted">${evo > 0 ? FORMAS[evo].txt + (nuevo ? ' Aprendes ' + nuevo.n + '.' : '') + ' ' : ''}Elige qué mejorar.</p>
  <div class="grid sec">${DONES.map(d => `<button data-d="${d.id}"><strong>${d.n} ${S[d.id]}</strong><small>${d.txt}</small></button>`).join('')}</div>`;
  di($('#ui h2').textContent);
  ui.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { S[b.dataset.d]++; S.puntos--; S.total++; suena('top'); guarda(); campamento(); });
}

/* ---------- combate ---------- */
const anim = { h: 0, r: 0, hh: 0, rh: 0, fuera: 0 };   // empujes, destellos y derrota
function pelea(i, previa) {
  vez++; va('fight'); Object.assign(anim, { h: 0, r: 0, hh: 0, rh: 0, fuera: 0 });
  const e = statsRival(i, S.ciclo);
  F = previa || { i, rv: e.vida, hv: vidaMax(S), calor: 1, turno: 1 };
  marcador(); menu();
}
// Los jefes cargan un golpe fuerte cada 3 turnos; los demás, cada 4.
const fuerte = () => F.turno % (RIVALES[F.i].jefe ? 3 : 4) === 0;
function marcador() {
  const r = RIVALES[F.i], e = statsRival(F.i, S.ciclo), hm = vidaMax(S);
  hud.innerHTML = `<div class="tag"><b class="n">${FORMAS[forma(S.nivel)].n}</b><div class="life"><i style="width:${F.hv / hm * 100}%"></i></div><small>Vida ${F.hv} de ${hm}</small><div class="en" role="img" aria-label="Calor ${F.calor} de ${CALOR_MAX}">${Array.from({ length: CALOR_MAX }, (_, k) => `<i class="${k < F.calor ? 'on' : ''}"></i>`).join('')}</div></div>
  <div class="tag"><b class="n">${r.n}</b><div class="life ice"><i style="width:${F.rv / e.vida * 100}%"></i></div><small>Vida ${F.rv} de ${e.vida}</small><small class="${fuerte() ? 'warn' : ''}">${fuerte() ? '¡Prepara un golpe fuerte!' : 'Golpe normal'}</small></div>`;
}
function menu() {
  F.fase = 'menu';
  const ms = MOVS.filter(m => m.forma <= forma(S.nivel));
  ui.innerHTML = `<div class="moves">${ms.map((m, k) => `<button data-m="${m.id}" class="${k ? '' : 'go'}" ${m.coste > F.calor ? 'disabled' : ''}><strong>${m.n}</strong><small>${m.coste ? 'Gasta ' + m.coste + '. ' : ''}${m.txt}</small></button>`).join('')}<button id="huir"><strong>Retirarse</strong><small>Volver al campamento</small></button></div>`;
  ui.querySelectorAll('[data-m]').forEach(b => b.onclick = () => turno(MOVS.find(m => m.id === b.dataset.m)));
  $('#huir').onclick = campamento;
}
const callado = t => { ui.innerHTML = `<p class="quiet">${t}</p>`; di(t); };

// Muestra la barra y espera el toque. Devuelve 2 (perfecto), 1 (bien) o 0 (fallo).
function ritmo(titulo, vel, w) {
  return new Promise(ok => {
    F.fase = 'barra'; const c = azar(.35, .85 - w / 2), v = vel * (S.lento ? .55 : 1);
    ui.innerHTML = `<div class="beat"><p>${titulo}</p><div id="bar"><i class="ok" style="left:${(c - w * 1.3) * 100}%;width:${w * 260}%"></i><i class="top" style="left:${(c - w / 2) * 100}%;width:${w * 100}%"></i><i id="mk"></i></div><button class="go" id="ya">¡Ahora!</button></div>`;
    B = { t0: performance.now() + 350, v, c, w, x: 0, ok: r => { B = null; ok(r); } };
    $('#ya').onclick = toca; $('#ya').focus({ preventScroll: true });
  });
}
function toca() {
  if (!B || performance.now() < B.t0) return;
  const d = Math.abs(B.x - B.c); B.ok(d <= B.w / 2 ? 2 : d <= B.w * 1.3 ? 1 : 0);
}
addEventListener('pointerdown', e => { if (B && e.button === 0) { e.preventDefault(); toca(); } });
addEventListener('keydown', e => {
  if (B && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) toca(); return; }
  if (F?.fase === 'menu' && /^[1-4]$/.test(e.key) && !e.repeat) ui.querySelectorAll('[data-m]')[e.key - 1]?.click();
});
function flota(quien, txt, hot) {
  const p = document.createElement('span'); p.className = 'pop' + (hot ? ' hot' : ''); p.textContent = txt;
  p.style.left = quien === 'h' ? '26%' : '74%'; p.style.top = '52%'; fx.append(p); setTimeout(() => p.remove(), 1000);
}

async function turno(m) {
  const yo = vez, vivo = () => yo === vez, r = RIVALES[F.i], e = statsRival(F.i, S.ciclo), hm = vidaMax(S), w = zona(S);
  F.calor -= m.coste;
  if (m.cura) {
    const c = Math.min(hm - F.hv, Math.round(hm * m.cura)); F.hv += c; F.fase = 'anim'; flota('h', '+' + c, 1); suena('cura'); marcador(); callado('Avivas tu llama.');
  } else {
    const q = await ritmo(`${m.n}: toca en la zona amarilla`, r.vel * .85, w); if (!vivo()) return;
    F.fase = 'anim'; F.calor = Math.min(CALOR_MAX, F.calor + (m.coste ? 0 : 1) + (q === 2 ? 1 : 0));
    const d = Math.max(1, Math.round(ataque(S) * m.mult * [.5, 1, 1.5][q] * azar(.92, 1.08)));
    callado(['Apenas lo rozas.', 'Buen golpe.', '¡Golpe perfecto! +1 de calor.'][q]); anim.h = 1; suena(['mal', 'ok', 'top'][q]);
    await espera(200); if (!vivo()) return;
    F.rv = Math.max(0, F.rv - d); anim.rh = 1; flota('r', d, q === 2); marcador();
  }
  await espera(850); if (!vivo()) return;
  if (!F.rv) return gana(yo);
  const f = fuerte(), q = await ritmo(`${r.n} ${f ? 'lanza su golpe fuerte' : 'ataca'}: toca para esquivar`, r.vel * (f ? 1.15 : 1), w); if (!vivo()) return;
  F.fase = 'anim'; anim.r = 1;
  const d = Math.round(e.atk * (f ? 1.8 : 1) * [1, .5, 0][q] * azar(.92, 1.08));
  callado(['Te da de lleno.', 'Lo frenas a medias.', '¡Esquiva perfecta! +1 de calor.'][q]);
  await espera(200); if (!vivo()) return;
  if (q === 2) { F.calor = Math.min(CALOR_MAX, F.calor + 1); suena('top'); flota('h', '¡Esquiva!', 1); } else { anim.hh = 1; suena('pum'); flota('h', d); }
  F.hv = Math.max(0, F.hv - d); F.turno++; marcador();
  await espera(850); if (!vivo()) return;
  F.hv ? menu() : pierde();
}
function cobra(xp, ascuas) {
  S.xp += xp; S.total += xp; S.ascuas += ascuas;
  while (S.xp >= xpPara(S.nivel)) { S.xp -= xpPara(S.nivel); S.nivel++; S.puntos++; }
}
async function gana(yo) {
  const i = F.i, e = statsRival(i, S.ciclo), nueva = i >= S.meta, k = nueva ? 1 : .5, xp = Math.round(e.xp * k), a = Math.round(e.ascuas * k);
  F.fase = 'fin'; anim.fuera = .01; suena('gana');
  if (nueva) S.meta = i + 1; cobra(xp, a); sel = null; guarda();
  callado('Se derrite…'); await espera(800); if (yo !== vez) return;
  const fin = nueva && i === RIVALES.length - 1;
  ui.innerHTML = `<h2>${fin ? '¡Se acabó el invierno!' : RIVALES[i].jefe ? '¡Jefe derrotado!' : '¡Victoria!'}</h2><p>${fin ? 'La nieve se va y el valle respira. ' : ''}Ganas ${xp} de experiencia y ${a} ascuas.</p><div class="row sec"><button class="go" id="sigue"><strong>${S.puntos ? 'Subir de nivel' : 'Al campamento'}</strong></button></div>`;
  di($('#ui h2').textContent); $('#sigue').onclick = campamento; $('#sigue').focus({ preventScroll: true });
}
function pierde() {
  const e = statsRival(F.i, S.ciclo), xp = Math.round(e.xp * .3), a = Math.round(e.ascuas * .3), i = F.i;
  F.fase = 'fin'; suena('cae'); cobra(xp, a); guarda();
  ui.innerHTML = `<h2>Tu llama se encoge</h2><p>Pero no se apaga. Aprendes algo: ${xp} de experiencia y ${a} ascuas.</p><div class="row sec"><button class="go" id="otra"><strong>Intentar otra vez</strong></button><button id="sigue"><strong>${S.puntos ? 'Subir de nivel' : 'Al campamento'}</strong></button></div>`;
  di($('#ui h2').textContent); $('#otra').onclick = () => pelea(i); $('#sigue').onclick = campamento;
}

/* ---------- dibujo continuo ---------- */
let antes = 0;
function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.05, (ms - antes) / 1000), t = ms / 1000; antes = ms;
  if (B) {
    const p = Math.max(0, (performance.now() - B.t0) / 1000 * B.v * .75), k = p % 2; B.x = k < 1 ? k : 2 - k;
    const mk = $('#mk'); if (mk) mk.style.left = B.x * 100 + '%';
    if (p >= 4) B.ok(0);
  }
  for (const k of ['h', 'r', 'hh', 'rh']) anim[k] = Math.max(0, anim[k] - dt * 2.4);
  if (anim.fuera) anim.fuera = Math.min(1, anim.fuera + dt * 1.5);
  if (!W || !H) return;
  const i = F ? F.i : Math.min(sel ?? S.meta, 14), z = Math.floor(i / 5), f = forma(S.nivel - Math.max(0, S.puntos - 1) * (pantalla === 'level'));
  const calor = pantalla === 'title' ? 0 : S.meta >= 15 && !F ? 1 : Math.min(1, Math.max(0, S.meta - z * 5) / 5) * .8;
  g.save(); paisaje(z, calor, t);
  const y = H * .84, base = Math.min(H / 330, W / 430);
  const pon = (x, s, fn, tinte, giro = 1) => { g.save(); g.translate(x, y); g.scale(s * giro, s); if (tinte && !calma.matches) g.globalAlpha = .45 + .55 * Math.abs(Math.cos(tinte * 14)); fn(); g.restore(); };
  if (pantalla === 'fight') {
    const paso = a => calma.matches ? 0 : Math.sin(a * Math.PI) * W * .12;
    pon(W * .26 + paso(anim.h), base * 1.05, () => { if (F && !F.hv) g.scale(1, .55); heroe(f, S, t); }, anim.hh);
    if (F && anim.fuera < 1) pon(W * .74 - paso(anim.r), base * (RIVALES[i].jefe ? .92 : 1.1), () => { g.scale(1 + anim.fuera * .5, 1 - anim.fuera); RIVAL[RIVALES[i].dib](calma.matches ? 0 : t, z); }, anim.rh);
  } else if (pantalla === 'title') {
    pon(W * .5, base * 2.5, () => heroe(S.total ? f : 0, S, t));
    const lado = Math.min(base * 190, W * .36), q = W < 560 ? .72 : 1;
    pon(W * .5 - lado, base * .75 * q, () => RIVAL.bola(calma.matches ? 0 : t, 0), 0, -1); pon(W * .5 + lado, base * .85 * q, () => RIVAL.gota(calma.matches ? 0 : t, 0));
  } else {
    if (pantalla === 'camp') fogata(W * .5 + base * 115, y + 6, base * 1.2, t);
    pon(W * .5 - (pantalla === 'camp' ? base * 20 : 0), base * 1.6, () => heroe(f, S, t));
  }
  g.restore();
}

/* ---------- arranque ---------- */
function arranca(d) {
  medir(); requestAnimationFrame(cuadro);
  const p = d?.F;
  if (p && RIVALES[p.i] && p.hv > 0 && p.rv > 0 && p.i <= S.meta) pelea(p.i, p); else if (d?.p === 'camp' || d?.p === 'level' || p) campamento(); else portada();
  conecta();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ p: pantalla, F: F && { i: F.i, rv: F.rv, hv: F.hv, calor: F.calor, turno: F.turno } }));
hot?.ready ? hot.ready(arranca) : arranca(hot?.data);
