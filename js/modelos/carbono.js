// Moléculas orgánicas: geometría tridimensional (Å), fórmula, nombre IUPAC y puntos de ebullición. Modelo puro.
const RAD = Math.PI / 180;
const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = a => por(a, 1 / (Math.hypot(...a) || 1));
const giroZ = (v, g) => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
export const LARGO = { CC1: 1.54, CC2: 1.34, CC3: 1.20, CCa: 1.39, CH: 1.09, CO1: 1.43, CO2: 1.22, OH: .96 };
export const RAIZ = ['', 'met', 'et', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];
export const PRESETS = {
  metano: { n: 1 }, etano: { n: 2 }, eteno: { n: 2, enlace: 2 }, etino: { n: 2, enlace: 3 }, propano: { n: 3 }, butano: { n: 4 }, isobutano: { especial: 'isobutano' }, ciclohexano: { especial: 'ciclohexano' }, benceno: { especial: 'benceno' },
  etanol: { n: 2, grupo: 'OH' }, acetico: { n: 2, grupo: 'COOH' }, acetona: { especial: 'acetona' }, glucosa: { especial: 'glucosa' }
};
export const ETIQUETAS = { metano: 'Metano', etano: 'Etano', eteno: 'Eteno', etino: 'Etino', propano: 'Propano', butano: 'Butano', isobutano: 'Isobutano', ciclohexano: 'Ciclohexano', benceno: 'Benceno', etanol: 'Etanol', acetico: 'Ác. acético', acetona: 'Acetona', glucosa: 'Glucosa' };
// Puntos de ebullición a 1 atm (°C)
const TEB = {
  alcano: [null, -161.5, -88.6, -42.1, -0.5, 36.1, 68.7, 98.4, 125.6, 150.8, 174.1],
  alqueno: [null, null, -103.7, -47.6, -6.3, 30.0, 63.5, 93.6, 121.3, 146.9, 170.5],
  alquino: [null, null, -84.0, -23.2, 8.1, 40.2, 71.3, 99.7, 126.3, 150.8, 174.0],
  alcohol: [null, 64.7, 78.4, 97.2, 117.7, 138, 157, 176, 195, 213, 231],
  acido: [null, 100.8, 118, 141, 163.5, 186, 205, 223, 239, 254, 269]
};
const TEB_EXTRA = { 'prop-2-en-1-ol': 97, 'but-3-en-1-ol': 113, 'ácido prop-2-enoico': 141, 'prop-2-in-1-ol': 114, 'ácido prop-2-inoico': 144 };

/** ¿Se puede armar esta cadena? Devuelve '' o la razón por la que no. */
export function motivo(n, enlace, grupo) {
  if (n < 1 || n > 10) return 'La cadena puede tener de 1 a 10 carbonos.';
  if (enlace > 1 && n < 2) return 'Un enlace doble o triple necesita al menos 2 carbonos.';
  if (enlace > 1 && grupo === 'COOH' && n < 3) return 'El carbono del grupo COOH ya usa tres enlaces: para un doble o triple enlace se necesitan 3 carbonos o más.';
  if (enlace > 1 && grupo === 'OH' && n < 3) return 'Un OH sobre un carbono con doble o triple enlace es inestable: agrega un carbono más.';
  return '';
}
export function nombreCadena(n, enlace, grupo) {
  const r = RAIZ[n], v = enlace === 2 ? 'en' : 'in';
  if (grupo === 'ninguno') return enlace === 1 ? r + 'ano' : n <= 3 ? r + v + 'o' : `${r}-1-${v}o`;
  if (grupo === 'OH') return enlace === 1 ? (n < 3 ? r + 'anol' : `${r}an-1-ol`) : `${r}-${n - 1}-${v}-1-ol`;
  return 'ácido ' + (enlace === 1 ? r + 'anoico' : `${r}-${n - 1}-${v}oico`);
}

// ——— Construcción de la geometría ———
function Mol() { const at = [], en = []; return { at, en, add(e, p, id) { at.push({ e, p, id }); return at.length - 1; }, unir(a, b, n = 1) { en.push([a, b, n]); } }; }
const vecinos = (M, i) => M.en.filter(([a, b]) => a === i || b === i).map(([a, b]) => a === i ? b : a);
const dir = (M, a, b) => uni(res(M.at[b].p, M.at[a].p));
/** Direcciones de los enlaces que le faltan a un átomo, según su hibridación. */
function libres(M, i, hib) {
  const v = vecinos(M, i), d = v.map(j => dir(M, i, j));
  if (hib === 'sp') return d.length === 1 ? [por(d[0], -1)] : d.length ? [] : [[1, 0, 0], [-1, 0, 0]];
  if (hib === 'sp2') return d.length === 1 ? [giroZ(d[0], 120), giroZ(d[0], -120)] : d.length === 2 ? [uni(por(sum(d[0], d[1]), -1))] : [];
  if (!d.length) return [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]];
  if (d.length === 1) {
    const otro = vecinos(M, v[0]).filter(j => j !== i && M.at[j].e !== 'H')[0]; let u = null;
    if (otro !== undefined) { const d2 = dir(M, v[0], otro), perp = res(d2, por(d[0], pun(d2, d[0]))); if (Math.hypot(...perp) > .2) u = uni(por(perp, -1)); }
    u ??= uni(cruz([0, 0, 1], d[0])); const w = uni(cruz(d[0], u)), c = Math.cos(70.53 * RAD), s = Math.sin(70.53 * RAD);
    return [0, 120, 240].map(f => sum(por(d[0], -c), por(sum(por(u, Math.cos(f * RAD)), por(w, Math.sin(f * RAD))), s)));
  }
  if (d.length === 2) { const b = uni(por(sum(d[0], d[1]), -1)), p = uni(cruz(d[0], d[1])); return [1, -1].map(k => sum(por(b, Math.cos(54.74 * RAD)), por(p, k * Math.sin(54.74 * RAD)))); }
  if (d.length === 3) return [uni(por(sum(sum(d[0], d[1]), d[2]), -1))];
  return [];
}
function hidrogenos(M, i, hib, cuantos) { libres(M, i, hib).slice(0, cuantos).forEach((d, k) => { const h = M.add('H', sum(M.at[i].p, por(d, LARGO.CH)), `${M.at[i].id}h${k}`); M.unir(i, h); }); }
const usados = (M, i) => M.en.filter(([a, b]) => a === i || b === i).reduce((s, e) => s + e[2], 0);
function ponerOH(M, c, d, id, lado = 1) {
  const o = M.add('O', sum(M.at[c].p, por(d, LARGO.CO1)), id); M.unir(c, o);
  // H a 108° del enlace C–O
  let u = res([0, lado, 0], por(d, d[1] * lado)); if (Math.hypot(...u) < .3) u = res([lado, 0, 0], por(d, d[0] * lado)); u = uni(u);
  const h = M.add('H', sum(M.at[o].p, por(sum(por(d, Math.cos(72 * RAD)), por(u, Math.sin(72 * RAD))), LARGO.OH)), id + 'h'); M.unir(o, h); return o;
}
function cadena(n, enlace, grupo) {
  const M = Mol(), hib = Array(n).fill('sp3'); if (enlace > 1) hib[0] = hib[1] = enlace === 2 ? 'sp2' : 'sp'; if (grupo === 'COOH') hib[n - 1] = 'sp2';
  // zigzag plano: en cada carbono la cadena gira 180° menos el ángulo de enlace, alternando el sentido
  let p = [0, 0, 0], g = 0, signo = 1; const C = [];
  for (let i = 0; i < n; i++) {
    C.push(M.add('C', p, 'C' + i)); if (i === n - 1) break;
    if (i > 0) { g += signo * (hib[i] === 'sp' ? 0 : hib[i] === 'sp2' ? 60 : 70.53); signo = -signo; }
    p = sum(p, giroZ([i === 0 ? LARGO['CC' + enlace] : LARGO.CC1, 0, 0], g));
  }
  // se endereza para que el eje de la cadena quede horizontal
  const eje = n > 2 ? Math.atan2(p[1], p[0]) / RAD : 0; for (const i of C) M.at[i].p = giroZ(M.at[i].p, -eje);
  for (let i = 0; i < n - 1; i++) M.unir(C[i], C[i + 1], i === 0 ? enlace : 1);
  const fin = C[n - 1];
  if (grupo === 'COOH') {
    const prev = n > 1 ? dir(M, fin, C[n - 2]) : [-1, 0, 0];
    if (n === 1) { const h = M.add('H', por(prev, LARGO.CH), 'C0h0'); M.unir(fin, h); }
    const d1 = giroZ(prev, 120), d2 = giroZ(prev, -120), arriba = d1[1] >= d2[1] ? d1 : d2, abajo = arriba === d1 ? d2 : d1;
    const o = M.add('O', sum(M.at[fin].p, por(arriba, LARGO.CO2)), 'Oc'); M.unir(fin, o, 2);
    ponerOH(M, fin, abajo, 'Oh', arriba[1] > abajo[1] ? 1 : -1);
  } else if (grupo === 'OH') {
    const op = libres(M, fin, hib[n - 1]), d = n > 1 ? op.reduce((a, b) => Math.abs(b[2]) < Math.abs(a[2]) - 1e-6 ? b : a) : op[0];
    ponerOH(M, fin, d, 'Oh', d[1] > 0 ? -1 : 1);
  }
  C.forEach((c, i) => hidrogenos(M, c, hib[i], 4 - usados(M, c)));
  return M;
}
const anillo = (M, ids, r, h) => ids.map(([e, id], k) => M.add(e, [r * Math.cos(k * 60 * RAD), (k % 2 ? -h : h), r * Math.sin(k * 60 * RAD)], id));
const ESPECIAL = {
  isobutano() {
    const M = Mol(), c = M.add('C', [0, 0, 0], 'C1'), D = [[.943, .333, 0], [-.471, .333, .816], [-.471, .333, -.816]];
    D.forEach((d, i) => { const x = M.add('C', por(d, LARGO.CC1), 'C' + [0, 2, 3][i]); M.unir(c, x); });
    const h = M.add('H', [0, -LARGO.CH, 0], 'C1h0'); M.unir(c, h); [1, 2, 3].forEach(i => hidrogenos(M, i, 'sp3', 3)); return M;
  },
  ciclohexano() { const M = Mol(), C = anillo(M, [0, 1, 2, 3, 4, 5].map(i => ['C', 'C' + i]), 1.452, .257); C.forEach((c, i) => M.unir(c, C[(i + 1) % 6])); C.forEach(c => hidrogenos(M, c, 'sp3', 2)); return M; },
  benceno() {
    const M = Mol(), C = [0, 1, 2, 3, 4, 5].map(i => M.add('C', [LARGO.CCa * Math.cos(i * 60 * RAD), LARGO.CCa * Math.sin(i * 60 * RAD), 0], 'C' + i)); C.forEach((c, i) => M.unir(c, C[(i + 1) % 6], 1));
    C.forEach(c => hidrogenos(M, c, 'sp2', 1)); return M;
  },
  acetona() {
    const M = Mol(), c = M.add('C', [0, 0, 0], 'C1'), a = M.add('C', por(giroZ([0, 1, 0], 120), LARGO.CC1), 'C0'), b = M.add('C', por(giroZ([0, 1, 0], -120), LARGO.CC1), 'C2'), o = M.add('O', [0, LARGO.CO2, 0], 'Oc');
    M.unir(c, a); M.unir(c, b); M.unir(c, o, 2); hidrogenos(M, a, 'sp3', 3); hidrogenos(M, b, 'sp3', 3); return M;
  },
  glucosa() { // β-D-glucopiranosa en conformación silla: todos los sustituyentes ecuatoriales
    const M = Mol(), R = anillo(M, [['O', 'O5'], ['C', 'C0'], ['C', 'C1'], ['C', 'C2'], ['C', 'C3'], ['C', 'C4']], 1.43, .25); R.forEach((a, i) => M.unir(a, R[(i + 1) % 6]));
    R.slice(1).forEach((c, i) => {
      const op = libres(M, c, 'sp3'), ec = Math.abs(op[0][1]) < Math.abs(op[1][1]) ? op[0] : op[1], ax = ec === op[0] ? op[1] : op[0];
      const h = M.add('H', sum(M.at[c].p, por(ax, LARGO.CH)), M.at[c].id + 'h0'); M.unir(c, h);
      if (i < 4) ponerOH(M, c, ec, 'O' + i, ax[1] > 0 ? -1 : 1);
      else { const c6 = M.add('C', sum(M.at[c].p, por(ec, LARGO.CC1)), 'C5'); M.unir(c, c6); const o6 = libres(M, c6, 'sp3'), d = o6.reduce((a, b) => b[1] > a[1] ? b : a); ponerOH(M, c6, d, 'O6'); hidrogenos(M, c6, 'sp3', 2); }
    });
    return M;
  }
};
const DATOS_ESP = {
  isobutano: { nombre: '2-metilpropano (isobutano)', familia: 'alcano', Teb: -11.7, enlace: 1, grupo: 'ninguno', hib: 'sp3', corta: 'CH(CH₃)₃' },
  ciclohexano: { nombre: 'ciclohexano', familia: 'cicloalcano', Teb: 80.7, enlace: 1, grupo: 'ninguno', hib: 'sp3', corta: '(CH₂)₆ en anillo' },
  benceno: { nombre: 'benceno', familia: 'aromático', Teb: 80.1, enlace: 2, grupo: 'ninguno', hib: 'sp2', corta: 'C₆H₆ en anillo' },
  acetona: { nombre: 'propanona (acetona)', familia: 'cetona', Teb: 56, enlace: 1, grupo: 'ninguno', hib: 'sp2', corta: 'CH₃COCH₃' },
  glucosa: { nombre: 'β-D-glucopiranosa (glucosa)', familia: 'carbohidrato', Teb: null, enlace: 1, grupo: 'OH', hib: 'sp3', corta: 'anillo de 5 C y 1 O, con CH₂OH' }
};
const SUB = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
export const formula = (C, H, O) => [['C', C], ['H', H], ['O', O]].filter(x => x[1]).map(([e, n]) => e + (n > 1 ? SUB(n) : '')).join('');
function semidesarrollada(n, enlace, grupo) {
  if (n === 1) return grupo === 'OH' ? 'CH₃OH' : grupo === 'COOH' ? 'HCOOH' : 'CH₄';
  const h = Array.from({ length: n }, (_, i) => 4 - (i > 0 ? (i === 1 ? enlace : 1) : 0) - (i < n - 1 ? (i === 0 ? enlace : 1) : 0));
  return h.map((k, i) => { if (i === n - 1 && grupo === 'COOH') return 'COOH'; if (i === n - 1 && grupo === 'OH') k--; let t = 'C' + (k > 0 ? 'H' + (k > 1 ? SUB(k) : '') : ''); if (i === n - 1 && grupo === 'OH') t += 'OH'; return t; }).reduce((s, t, i) => i ? s + (i === 1 && enlace > 1 ? (enlace === 2 ? '=' : '≡') : '–') + t : t, '');
}
/** Molécula completa a partir de una clave de PRESETS o de {n, enlace, grupo}. */
export function molecula(spec) {
  const s = typeof spec === 'string' ? PRESETS[spec] : spec, esp = s.especial, n = s.n ?? 0, enlace = s.enlace ?? 1, grupo = s.grupo ?? 'ninguno';
  const M = esp ? ESPECIAL[esp]() : cadena(n, enlace, grupo), cuenta = { C: 0, H: 0, O: 0 }; M.at.forEach(a => cuenta[a.e]++);
  let d;
  if (esp) d = DATOS_ESP[esp];
  else {
    const nombre = nombreCadena(n, enlace, grupo), familia = grupo === 'OH' ? 'alcohol' : grupo === 'COOH' ? 'ácido carboxílico' : ['', 'alcano', 'alqueno', 'alquino'][enlace];
    const tabla = grupo === 'ninguno' ? TEB[familia] : enlace === 1 ? TEB[grupo === 'OH' ? 'alcohol' : 'acido'] : null;
    d = { nombre: n === 2 && grupo === 'COOH' && enlace === 1 ? 'ácido etanoico (acético)' : nombre, familia, Teb: tabla?.[n] ?? TEB_EXTRA[nombre] ?? null, enlace, grupo, hib: enlace > 1 ? (enlace === 2 ? 'sp2' : 'sp') : grupo === 'COOH' ? 'sp2' : 'sp3', corta: semidesarrollada(n, enlace, grupo) };
  }
  const clave = Object.keys(PRESETS).find(k => { const p = PRESETS[k]; return esp ? p.especial === esp : !p.especial && p.n === n && (p.enlace ?? 1) === enlace && (p.grupo ?? 'ninguno') === grupo; }) ?? 'cadena';
  const { C, H, O } = cuenta;
  return { clave, ...d, C, H, O, formula: formula(C, H, O), insaturacion: (2 * C + 2 - H) / 2, angulo: { sp3: 109.5, sp2: 120, sp: 180 }[d.hib], hibridacion: d.hib, atomos: M.at, enlaces: M.en, n: C };
}
export function anguloEntre(M, i, c, j) { const u = dir({ at: M.atomos }, c, i), v = dir({ at: M.atomos }, c, j); return Math.acos(Math.max(-1, Math.min(1, pun(u, v)))) / RAD; }
