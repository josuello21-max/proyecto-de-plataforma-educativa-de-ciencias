// Sólidos cristalinos: propiedades reales y redes (posiciones y enlaces) de NaCl, diamante, grafito, hielo Ih y cobre.
export const T_SUBLIMA = 3900, T_GRAFITIZA = 2000;
export const SUSTANCIAS = {
  sal: { n: 'Sal (NaCl)', enlace: 'iónico', fusion: 1074, ebulle: 1738, dureza: 2.5, T: 298, golpe: 'fractura', red: 'cúbica de iones alternados' },
  diamante: { n: 'Diamante (C)', enlace: 'covalente', fusion: null, ebulle: null, dureza: 10, T: 298, golpe: 'fractura', red: 'cúbica: cada C unido a 4' },
  grafito: { n: 'Grafito (C)', enlace: 'covalente', fusion: null, ebulle: null, dureza: 1.5, T: 298, golpe: 'exfolia', red: 'capas de hexágonos' },
  hielo: { n: 'Hielo (H₂O)', enlace: 'puentes de hidrógeno', fusion: 273, ebulle: 373, dureza: 1.5, T: 253, golpe: 'fractura', red: 'hexagonal (hielo Ih)' },
  cobre: { n: 'Cobre (Cu)', enlace: 'metálico', fusion: 1358, ebulle: 2835, dureza: 3, T: 298, golpe: 'deforma', red: 'cúbica centrada en las caras' }
};
/** 'sólido', 'líquido' o 'gas' a presión normal. El carbono no funde: sublima cerca de 3900 K. */
export function estadoFisico(s, T) {
  const m = SUSTANCIAS[s];
  if (m.fusion === null) return T >= T_SUBLIMA ? 'gas' : 'sólido';
  return T >= m.ebulle ? 'gas' : T >= m.fusion ? 'líquido' : 'sólido';
}
/** ¿Lleva corriente? Hacen falta cargas que puedan moverse. */
export function conduce(s, T) {
  const e = estadoFisico(s, T); if (e === 'gas') return false;
  if (s === 'cobre' || s === 'grafito') return true;
  if (s === 'sal') return e === 'líquido';
  return false; // diamante: electrones atrapados en enlaces; hielo y agua pura: casi sin iones
}
/** Qué pasa con un golpe de martillo. */
export function golpear(s, T) {
  const e = estadoFisico(s, T); if (e !== 'sólido') return { efecto: 'nada', rompio: false };
  const efecto = SUSTANCIAS[s].golpe; return { efecto, rompio: efecto !== 'deforma' };
}
/** Amplitud relativa de la vibración de la red: crece como √T. */
export const amplitud = T => Math.sqrt(Math.max(0, T) / 300);

// ——— Redes. Cada una: atomos [{el,p:[x,y,z],capa,mol}], enlaces [i,j,tipo] ———
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function vecinos(at, d, tipo, filtro = () => true) {
  const e = []; for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) if (Math.abs(dist(at[i].p, at[j].p) - d) < d * .08 && filtro(at[i], at[j])) e.push([i, j, tipo]); return e;
}
function centrar(at) {
  const m = [0, 1, 2].map(k => (Math.min(...at.map(a => a.p[k])) + Math.max(...at.map(a => a.p[k]))) / 2);
  for (const a of at) a.p = a.p.map((v, k) => v - m[k]); return at;
}
function sal(n = 4, d = .9) {
  const at = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) at.push({ el: (i + j + k) % 2 ? 'Cl' : 'Na', p: [i * d, j * d, k * d], capa: j });
  centrar(at); return { atomos: at, enlaces: vecinos(at, d, 'ionico'), paso: d };
}
function cubica(celdas, a, bases, el) {
  const vistos = new Set(), at = [];
  for (let i = 0; i <= celdas; i++) for (let j = 0; j <= celdas; j++) for (let k = 0; k <= celdas; k++) for (const b of bases) {
    const f = [i + b[0], j + b[1], k + b[2]]; if (f.some(v => v > celdas + 1e-6)) continue; const c = f.join(); if (vistos.has(c)) continue; vistos.add(c);
    at.push({ el, p: f.map(v => v * a), capa: Math.round(f[1] * 4) });
  }
  return at;
}
const FCC = [[0, 0, 0], [.5, .5, 0], [.5, 0, .5], [0, .5, .5]];
function diamante(celdas = 2, a = 1.9) {
  let at = cubica(celdas, a, [...FCC, ...FCC.map(b => b.map(v => v + .25))], 'C'); const d = a * Math.sqrt(3) / 4;
  let e = vecinos(at, d, 'covalente'); const g = new Array(at.length).fill(0); for (const [i, j] of e) { g[i]++; g[j]++; }
  at = centrar(at.filter((_, i) => g[i] > 0)); at.sort((p, q) => p.p[1] - q.p[1]); return { atomos: at, enlaces: vecinos(at, d, 'covalente'), paso: d };
}
function grafito(capas = 4, d = .56, radio = 2.35) {
  const at = [], h = d * 3.35 / 1.42, a = d * Math.sqrt(3);
  for (let c = 0; c < capas; c++) for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) for (let b = 0; b < 2; b++) {
    // apilamiento AB: las capas impares se corren un enlace
    const x = i * a + j * a / 2, z = j * d * 1.5 + b * d + (c % 2) * d - d / 2;
    if (Math.hypot(x, z) <= radio) at.push({ el: 'C', p: [x, c * h, z], capa: c });
  }
  let e = vecinos(at, d, 'covalente'); const g = new Array(at.length).fill(0); for (const [i, j] of e) { g[i]++; g[j]++; }
  const q = at.filter((_, i) => g[i] > 1); const y0 = (capas - 1) * h / 2; for (const x of q) x.p[1] -= y0;
  return { atomos: q, enlaces: vecinos(q, d, 'covalente'), paso: d, separacion: h };
}
function hielo(dOO = 1.02, radio = 2.25, niveles = 2) {
  const a = dOO * Math.sqrt(8 / 3), c = dOO * 8 / 3, a1 = [a, 0, 0], a2 = [-a / 2, 0, a * Math.sqrt(3) / 2];
  const base = [[1 / 3, 2 / 3, 0], [1 / 3, 2 / 3, 3 / 8], [2 / 3, 1 / 3, 1 / 2], [2 / 3, 1 / 3, 7 / 8]]; let O = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let k = 0; k < niveles; k++) for (const b of base) {
    const p = [(i + b[0]) * a1[0] + (j + b[1]) * a2[0], (k + b[2]) * c, (j + b[1]) * a2[2]];
    if (Math.hypot(p[0], p[2]) <= radio) O.push({ p });
  }
  let e = vecinos(O, dOO, 'h'); const g = new Array(O.length).fill(0); for (const [i, j] of e) { g[i]++; g[j]++; }
  O = centrar(O.filter((_, i) => g[i] > 1)); e = vecinos(O, dOO, 'h');
  // Reglas del hielo: cada O da dos puentes y recibe dos. Se orientan los enlaces recorriendo circuitos de Euler.
  const ady = O.map(() => []), V = O.length, ar = e.map(([i, j]) => ({ i, j, usado: false }));
  ady.push([]); const nueva = (i, j) => { const x = { i, j, usado: false }; ady[i].push(x); ady[j].push(x); return x; };
  for (const x of ar) { ady[x.i].push(x); ady[x.j].push(x); }
  for (let i = 0; i < V; i++) if (ady[i].length % 2) nueva(i, V);
  const sale = O.map(() => []);
  for (let s = 0; s <= V; s++) { let u = s; for (;;) { const x = ady[u].find(q => !q.usado); if (!x) break; x.usado = true; const v = x.i === u ? x.j : x.i; if (u < V && v < V) sale[u].push(v); u = v; } }
  const at = [], enl = [], idx = O.map((o, m) => at.push({ el: 'O', p: o.p, capa: Math.round(o.p[1] / c * 2), mol: m }) - 1);
  const resta = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], uni = v => { const L = Math.hypot(...v) || 1; return v.map(x => x / L); };
  const TET = [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]];
  O.forEach((o, i) => {
    const dirs = sale[i].slice(0, 2).map(j => ({ d: uni(resta(O[j].p, o.p)), j }));
    // en el borde faltan vecinos: el H apunta hacia fuera
    const ocup = e.filter(([p, q]) => p === i || q === i).map(([p, q]) => uni(resta(O[p === i ? q : p].p, o.p)));
    while (dirs.length < 2) {
      let mejor = null, val = 9; const s = i % 2 ? -1 : 1;
      for (let t = 0; t < 60; t++) { const y = 1 - (t + .5) / 30, r = Math.sqrt(1 - y * y), f = t * 2.39996 * s, v = [Math.cos(f) * r, y, Math.sin(f) * r]; const m = Math.max(...[...ocup, ...dirs.map(q => q.d)].map(q => Math.abs(q[0] * v[0] + q[1] * v[1] + q[2] * v[2] + .333)), 0); if (m < val) { val = m; mejor = v; } }
      dirs.push({ d: mejor ?? TET[dirs.length], j: null });
    }
    for (const { d, j } of dirs) { const h = at.push({ el: 'H', p: o.p.map((v, k) => v + d[k] * dOO * .355), capa: at[idx[i]].capa, mol: i }) - 1; enl.push([idx[i], h, 'oh']); if (j !== null) enl.push([h, idx[j], 'h']); }
  });
  return { atomos: at, enlaces: enl, paso: dOO, moleculas: O.length };
}
function cobre(celdas = 2, a = 1.5) {
  const at = centrar(cubica(celdas, a, FCC, 'Cu')); at.sort((p, q) => p.p[1] - q.p[1]); const d = a / Math.SQRT2;
  return { atomos: at, enlaces: vecinos(at, d, 'metalico'), paso: d };
}
/** Red cristalina de la sustancia, ordenada como crece: desde una semilla en la base hacia fuera. */
export function red(s) {
  const r = { sal, diamante, grafito, hielo, cobre }[s]();
  const y0 = Math.min(...r.atomos.map(a => a.p[1]));
  // la sal crece por capas cúbicas desde una esquina: sus primeros 27 iones son la celda 3×3×3 de los libros
  const x0 = Math.min(...r.atomos.map(a => a.p[0])), z0 = Math.min(...r.atomos.map(a => a.p[2]));
  const clave = s === 'sal' ? a => { const i = [a.p[0] - x0, a.p[1] - y0, a.p[2] - z0].map(v => Math.round(v / r.paso)); return Math.max(...i) * 100 + i[0] + i[1] + i[2]; }
    : a => Math.hypot(a.p[0], (a.p[1] - y0) * 1.25, a.p[2]);
  const guia = new Map(); for (const a of r.atomos) if (a.el === 'O') guia.set(a.mol, clave(a));
  const ord = r.atomos.map((a, i) => ({ a, i, k: a.mol !== undefined ? guia.get(a.mol) + a.mol * 1e-5 : clave(a) })).sort((p, q) => p.k - q.k || p.i - q.i);
  const nuevo = []; ord.forEach((o, n) => nuevo[o.i] = n);
  return { ...r, inicial: s === 'sal' ? 27 : r.atomos.length, atomos: ord.map(o => o.a), enlaces: r.enlaces.map(([i, j, t]) => [nuevo[i], nuevo[j], t]) };
}
