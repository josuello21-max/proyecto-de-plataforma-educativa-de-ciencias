// Compuestos: iones (carga, radio iónico) y moléculas (geometría real). Modelo puro, sin DOM.
export const CATIONES = {
  Na: { sim: 'Na', el: 'sodio', q: 1, r: 1.02, en: .93, col: 0x9a6cf0 },
  K: { sim: 'K', el: 'potasio', q: 1, r: 1.38, en: .82, col: 0x7c4fd8 },
  Ca: { sim: 'Ca', el: 'calcio', q: 2, r: 1.00, en: 1.00, col: 0x3fbf7a },
  Mg: { sim: 'Mg', el: 'magnesio', q: 2, r: .72, en: 1.31, col: 0x9ad84a },
  Al: { sim: 'Al', el: 'aluminio', q: 3, r: .535, en: 1.61, col: 0xaab9cc },
  Fe2: { sim: 'Fe', el: 'hierro', q: 2, r: .78, en: 1.83, col: 0xc97a3a, romano: 'II' },
  Fe3: { sim: 'Fe', el: 'hierro', q: 3, r: .645, en: 1.83, col: 0xd9552e, romano: 'III' }
};
// r: radio efectivo (los poliatómicos usan el radio termoquímico); en: electronegatividad del átomo que toca al metal.
export const ANIONES = {
  Cl: { f: 'Cl', n: 'cloruro', q: -1, r: 1.81, en: 3.16, poli: false, col: 0x3fcf6a },
  O: { f: 'O', n: 'óxido', q: -2, r: 1.40, en: 3.44, poli: false, col: 0xe8443a },
  OH: { f: 'OH', n: 'hidróxido', q: -1, r: 1.37, en: 3.44, poli: true, col: 0xe8443a },
  SO4: { f: 'SO₄', n: 'sulfato', q: -2, r: 2.30, en: 3.44, poli: true, col: 0xf0c233 },
  NO3: { f: 'NO₃', n: 'nitrato', q: -1, r: 1.89, en: 3.44, poli: true, col: 0x4a78f0 },
  CO3: { f: 'CO₃', n: 'carbonato', q: -2, r: 1.85, en: 3.44, poli: true, col: 0x50545c },
  S: { f: 'S', n: 'sulfuro', q: -2, r: 1.84, en: 2.58, poli: false, col: 0xf4d03a }
};
const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = { 1: '', 2: '²', 3: '³' };
export const sub = n => n > 1 ? String(n).replace(/\d/g, d => SUB[d]) : '';
export const simboloIon = id => CATIONES[id] ? CATIONES[id].sim + SUP[CATIONES[id].q] + '⁺' : ANIONES[id].f + SUP[-ANIONES[id].q] + '⁻';
const mcd = (a, b) => b ? mcd(b, a % b) : a;
export const PREFIJO = ['', 'mono', 'di', 'tri'];
/** Proporción mínima (x cationes : y aniones) que deja la carga total en cero. */
export function proporcion(cat, an) { const a = CATIONES[cat].q, b = -ANIONES[an].q, g = mcd(a, b); return [b / g, a / g]; }
export function formula(cat, an, x, y) {
  const C = CATIONES[cat], A = ANIONES[an];
  return C.sim + sub(x) + (A.poli && y > 1 ? `(${A.f})${sub(y)}` : A.f + sub(y));
}
/** Nombre Stock: el número romano solo se escribe si el metal tiene más de una carga. */
export function nombreStock(cat, an) { const C = CATIONES[cat]; return `${ANIONES[an].n} de ${C.el}${C.romano ? `(${C.romano})` : ''}`; }
/** Nombre de composición IUPAC (con prefijos multiplicadores). */
export function nombreIUPAC(cat, an) {
  const C = CATIONES[cat], A = ANIONES[an], [x, y] = proporcion(cat, an), compuesto = ['SO4', 'NO3', 'CO3'].includes(an);
  let parte = A.n;
  if (y > 1) parte = compuesto ? `${y === 2 ? 'bis' : 'tris'}(${A.n})` : PREFIJO[y] + A.n;
  else if (x === 1 && C.romano && !compuesto && an !== 'OH') parte = (an === 'O' ? 'mon' : 'mono') + A.n;
  return `${parte} de ${x > 1 ? PREFIJO[x] : ''}${C.el}`;
}
const COMUNES = {
  'Na|Cl': 'sal de mesa', 'K|Cl': 'silvina', 'Ca|O': 'cal viva', 'Ca|OH': 'cal apagada', 'Ca|CO3': 'caliza y mármol', 'Na|OH': 'soda cáustica', 'K|OH': 'potasa cáustica',
  'Mg|OH': 'leche de magnesia (en agua)', 'Al|O': 'alúmina (corindón, rubí y zafiro)', 'Fe3|O': 'hematita, el óxido rojo', 'Fe2|O': 'wustita', 'Na|CO3': 'sosa', 'K|CO3': 'potasa', 'Na|NO3': 'nitrato de Chile (abono)', 'K|NO3': 'salitre (abono)',
  'Ca|SO4': 'base del yeso', 'Mg|SO4': 'con agua, sal de Epsom', 'Mg|O': 'magnesia', 'Fe2|S': 'troilita', 'Mg|CO3': 'magnesita', 'Fe2|CO3': 'siderita'
};
const AVISOS = {
  'Al|CO3': 'En la práctica no se obtiene: con agua se descompone en hidróxido de aluminio y CO₂.',
  'Fe3|CO3': 'En la práctica no se obtiene: en agua se descompone en hidróxido de hierro(III) y CO₂.',
  'Al|S': 'Existe, pero con agua se descompone y libera H₂S, un gas tóxico.',
  'Fe3|S': 'Es muy inestable: el hierro(III) tiende a oxidar al sulfuro.'
};
export function compuesto(cat, an, x, y) {
  const C = CATIONES[cat], A = ANIONES[an], carga = x * C.q + y * A.q, neutro = carga === 0, [mx, my] = proporcion(cat, an), minimo = neutro && x === mx && y === my;
  return { carga, neutro, minimo, mx, my, formula: formula(cat, an, x, y), nombre: minimo ? nombreStock(cat, an) : '', iupac: minimo ? nombreIUPAC(cat, an) : '', comun: minimo ? COMUNES[cat + '|' + an] ?? '' : '', aviso: minimo ? AVISOS[cat + '|' + an] ?? '' : '', dEN: +Math.abs(A.en - C.en).toFixed(2) };
}

// ——— Moléculas covalentes ———
export const EN = { H: 2.20, C: 2.55, N: 3.04, O: 3.44, Cl: 3.16 };
const RAD = Math.PI / 180, s = Math.sin, c = Math.cos, esc = (v, k) => v.map(a => a * k);
const H2O = () => { const t = 104.5 / 2 * RAD; return { at: [['O', [0, 0, 0]], ['H', esc([s(t), -c(t), 0], .958)], ['H', esc([-s(t), -c(t), 0], .958)]], pares: [[0, [0, .55, .83]], [0, [0, .55, -.83]]] }; };
const NH3 = () => { const th = Math.asin(Math.sqrt((1 - c(107 * RAD)) / 1.5)), h = [0, 1, 2].map(i => { const f = i * 2 * Math.PI / 3 + Math.PI / 2; return ['H', esc([s(th) * c(f), -c(th), s(th) * s(f)], 1.012)]; }); return { at: [['N', [0, 0, 0]], ...h], pares: [[0, [0, 1, 0]]] }; };
const CH4 = () => { const k = 1.087 / Math.sqrt(3), v = [[0, 1.087, 0], ...[0, 1, 2].map(i => { const f = i * 2 * Math.PI / 3 + Math.PI / 2; return esc([Math.sqrt(8 / 9) * c(f), -1 / 3, Math.sqrt(8 / 9) * s(f)], k * Math.sqrt(3)); })]; return { at: [['C', [0, 0, 0]], ...v.map(p => ['H', p])], pares: [] }; };
const par60 = (i, x) => [[i, [x * .5, .866, 0]], [i, [x * .5, -.866, 0]]];
export const MOLECULAS = {
  H2O: { formula: 'H₂O', nombre: 'agua', iupac: 'monóxido de dihidrógeno', geometria: 'angular', angulo: 104.5, enlaces: [[0, 1, 1], [0, 2, 1]], ...H2O() },
  CO2: { formula: 'CO₂', nombre: 'dióxido de carbono', iupac: 'dióxido de carbono', geometria: 'lineal', angulo: 180, at: [['C', [0, 0, 0]], ['O', [-1.163, 0, 0]], ['O', [1.163, 0, 0]]], enlaces: [[0, 1, 2], [0, 2, 2]], pares: [...par60(1, -1), ...par60(2, 1)] },
  NH3: { formula: 'NH₃', nombre: 'amoníaco', iupac: 'trihidruro de nitrógeno', geometria: 'piramidal trigonal', angulo: 107.0, enlaces: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], ...NH3() },
  CH4: { formula: 'CH₄', nombre: 'metano', iupac: 'tetrahidruro de carbono', geometria: 'tetraédrica', angulo: 109.5, enlaces: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], ...CH4() },
  N2: { formula: 'N₂', nombre: 'nitrógeno molecular', iupac: 'dinitrógeno', geometria: 'lineal', angulo: 180, at: [['N', [-.549, 0, 0]], ['N', [.549, 0, 0]]], enlaces: [[0, 1, 3]], pares: [[0, [-1, 0, 0]], [1, [1, 0, 0]]] },
  HCl: { formula: 'HCl', nombre: 'cloruro de hidrógeno', iupac: 'cloruro de hidrógeno', geometria: 'lineal', angulo: 180, at: [['H', [-.64, 0, 0]], ['Cl', [.635, 0, 0]]], enlaces: [[0, 1, 1]] }
};
// HCl: el cloro tiene tres pares libres, a ~109° del enlace.
MOLECULAS.HCl.pares = [[1, [.333, .943, 0]], [1, [.333, -.471, .816]], [1, [.333, -.471, -.816]]];

export function tipoEnlace(d) { return d < .4 ? 'covalente apolar' : d <= 1.7 ? 'covalente polar' : 'iónico'; }
/** Cargas parciales orientativas, momento dipolar (vector de δ+ a δ−) y polaridad de la molécula. */
export function analizar(id) {
  const M = MOLECULAS[id], q = M.at.map(() => 0); let dEN = 0; const dip = [0, 0, 0];
  for (const [i, j, n] of M.enlaces) {
    const a = EN[M.at[i][0]], b = EN[M.at[j][0]], d = b - a; dEN = Math.max(dEN, Math.abs(d));
    q[i] += d * .3 * (n > 1 ? 1.3 : 1); q[j] -= d * .3 * (n > 1 ? 1.3 : 1);
  }
  M.at.forEach(([, p], i) => { for (let k = 0; k < 3; k++) dip[k] -= q[i] * p[k]; });
  const tipo = tipoEnlace(dEN), polar = tipo === 'covalente polar' && Math.hypot(...dip) > .05;
  return { q, dEN: +dEN.toFixed(2), tipo, dipolo: polar ? dip : [0, 0, 0], polar };
}
/** Ángulo (grados) entre los enlaces i–centro–j. */
export function angulo(id, i = 1, j = 2, centro = 0) {
  const A = MOLECULAS[id].at, u = A[i][1].map((v, k) => v - A[centro][1][k]), v = A[j][1].map((w, k) => w - A[centro][1][k]);
  return Math.acos(Math.max(-1, Math.min(1, u.reduce((s, x, k) => s + x * v[k], 0) / Math.hypot(...u) / Math.hypot(...v)))) / RAD;
}
