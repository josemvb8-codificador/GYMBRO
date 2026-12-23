// Todo lo que define el juego: cámbialo aquí sin tocar el resto.

// Formas del personaje: a partir de qué nivel aparece cada una.
const FORMAS = [
  { n: 'Chispa',  nivel: 1,  txt: 'Pequeña, pero no se apaga.' },
  { n: 'Brasa',   nivel: 4,  txt: 'Ya tiene brazos, y ganas de usarlos.' },
  { n: 'Hoguera', nivel: 8,  txt: 'Arde alto y se ve desde lejos.' },
  { n: 'Volcán',  nivel: 12, txt: 'La montaña ahora eres tú.' },
];

// Movimientos. coste = calor que gasta; mult = daño; forma = desde qué evolución.
const MOVS = [
  { id: 'golpe',  n: 'Golpe',     coste: 0, mult: 1,   forma: 0, txt: 'Da 1 de calor' },
  { id: 'llama',  n: 'Llamarada', coste: 3, mult: 2.3, forma: 0, txt: 'Daño doble y más' },
  { id: 'aviva',  n: 'Avivar',    coste: 2, cura: .35, forma: 0, txt: 'Recupera vida' },
  { id: 'erup',   n: 'Erupción',  coste: 6, mult: 4.8, forma: 2, txt: 'Lo derrite todo' },
];
const CALOR_MAX = 6;

const ZONAS = ['Bosque escarchado', 'Lago helado', 'Cumbre del invierno'];

// vel = rapidez de su barra. dib = dibujo que usa.
const RIVALES = [
  { n: 'Gota gélida',      dib: 'gota',  vel: 1 },
  { n: 'Bola de nieve',    dib: 'bola',  vel: 1.05 },
  { n: 'Murciélago frío',  dib: 'murci', vel: 1.25 },
  { n: 'Erizo carámbano',  dib: 'erizo', vel: 1.1 },
  { n: 'Oso de escarcha',  dib: 'oso',   vel: 1.15, jefe: true },
  { n: 'Gota abisal',      dib: 'gota',  vel: 1.2 },
  { n: 'Erizo del lago',   dib: 'erizo', vel: 1.2 },
  { n: 'Murciélago polar', dib: 'murci', vel: 1.4 },
  { n: 'Nevón',            dib: 'bola',  vel: 1.2 },
  { n: 'Kraken de hielo',  dib: 'kraken',vel: 1.3, jefe: true },
  { n: 'Granizo',          dib: 'erizo', vel: 1.35 },
  { n: 'Ventisca alada',   dib: 'murci', vel: 1.5 },
  { n: 'Gota eterna',      dib: 'gota',  vel: 1.35 },
  { n: 'Alud',             dib: 'bola',  vel: 1.4 },
  { n: 'Rey Invierno',     dib: 'rey',   vel: 1.5, jefe: true },
];
const statsRival = (i, ciclo) => {
  const j = RIVALES[i].jefe, c = 1 + ciclo * .9;
  return {
    vida: Math.round((26 + i * 13) * (j ? 1.6 : 1) * c),
    atk: Math.round((9 + i * 5) * (j ? 1.15 : 1) * c),
    xp: Math.round((18 + i * 9) * (j ? 1.8 : 1) * c),
    ascuas: Math.round((12 + i * 5) * (j ? 2 : 1) * c),
  };
};

const EQUIPO = [
  { id: 'arma',   n: 'Bastón',    txt: '+3 de daño',           max: 8 },
  { id: 'capa',   n: 'Bufanda',   txt: '+12 de vida',          max: 8 },
  { id: 'gema',   n: 'Amuleto',   txt: 'Zona amarilla mayor',  max: 5 },
];
const precio = nivel => 20 + nivel * 25;

const DONES = [
  { id: 'fue', n: 'Fuerza', txt: '+2 de daño en cada golpe' },
  { id: 'vid', n: 'Aguante', txt: '+10 de vida máxima' },
  { id: 'tem', n: 'Temple', txt: 'Zona amarilla más ancha, al atacar y al esquivar' },
];

const xpPara = nivel => 14 + nivel * 13;
const vidaMax = s => 42 + 6 * (s.nivel - 1) + 10 * s.vid + 12 * s.capa;
const ataque = s => 8 + 1.5 * (s.nivel - 1) + 2 * s.fue + 3 * s.arma;
const zona = s => Math.min(.3, .1 + .012 * s.tem + .014 * s.gema);
const forma = nivel => FORMAS.reduce((f, x, i) => nivel >= x.nivel ? i : f, 0);
