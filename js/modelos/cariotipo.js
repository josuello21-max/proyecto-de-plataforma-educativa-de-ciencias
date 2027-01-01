// Cariotipo humano: cromosomas con sus medidas aproximadas, conteo por caso, meiosis con no disyunción y riesgo de trisomía 21.
// Longitudes (millones de pares de bases) y posición del centrómero aproximadas (genoma de referencia); las bandas G están simplificadas.
const C = (largo, cen, bandas) => ({ largo, cen: cen / largo, bandas });
// bandas: [inicio, fin, intensidad] como fracción desde el extremo del brazo corto (p) al del brazo largo (q)
export const CROMOSOMAS = {
  1: C(249, 123, [[.04, .06, .5], [.09, .11, .45], [.14, .19, .7], [.22, .28, .85], [.31, .37, .6], [.4, .44, .8], [.52, .6, 1], [.65, .68, .6], [.72, .77, .85], [.8, .84, .55], [.9, .94, .7]]),
  2: C(242, 93, [[.03, .06, .6], [.09, .13, .85], [.16, .2, .6], [.23, .28, .85], [.31, .34, .6], [.44, .47, .7], [.5, .54, .9], [.57, .63, .85], [.66, .69, .6], [.73, .78, .9], [.82, .85, .6], [.9, .95, .75]]),
  3: C(198, 91, [[.05, .11, .85], [.15, .2, .5], [.24, .35, 1], [.38, .42, .6], [.54, .58, .6], [.62, .72, 1], [.76, .8, .5], [.84, .93, .85]]),
  4: C(190, 50, [[.04, .07, .5], [.1, .21, .9], [.31, .36, .85], [.39, .45, .8], [.49, .54, .7], [.58, .63, .85], [.67, .72, .7], [.76, .81, .85], [.86, .9, .7]]),
  5: C(181, 48, [[.08, .18, .9], [.34, .42, .85], [.44, .5, .8], [.53, .58, .75], [.66, .72, .6], [.78, .84, 1], [.9, .93, .6]]),
  6: C(171, 60, [[.04, .08, .5], [.1, .16, .8], [.28, .33, .5], [.42, .48, .85], [.51, .57, .75], [.63, .7, .9], [.76, .8, .6], [.86, .92, .7]]),
  7: C(159, 60, [[.03, .08, .95], [.15, .19, .6], [.22, .29, .85], [.47, .55, 1], [.62, .68, 1], [.76, .8, .55], [.86, .9, .75]]),
  8: C(145, 45, [[.07, .1, .6], [.16, .22, .85], [.38, .43, .6], [.47, .53, .65], [.57, .63, .8], [.67, .75, .95], [.82, .88, .9]]),
  9: C(138, 43, [[.07, .22, .85], [.32, .37, .25], [.47, .53, .8], [.62, .66, .8], [.72, .76, .6], [.84, .9, .65]]),
  10: C(134, 40, [[.09, .17, .75], [.37, .45, 1], [.52, .58, .75], [.62, .68, .75], [.76, .82, .65], [.88, .92, .5]]),
  11: C(135, 53, [[.08, .13, .7], [.18, .27, .85], [.47, .52, .35], [.6, .74, 1], [.8, .83, .4], [.89, .94, .8]]),
  12: C(133, 35, [[.08, .15, .75], [.31, .38, .6], [.42, .47, .75], [.52, .62, 1], [.65, .69, .7], [.78, .81, .35], [.88, .94, .6]]),
  13: C(114, 17, [[.27, .33, .7], [.4, .52, .85], [.56, .6, .6], [.65, .8, 1], [.86, .92, .8]]),
  14: C(107, 17, [[.24, .34, .8], [.38, .48, .7], [.53, .56, .55], [.7, .73, .65], [.88, .91, .95]]),
  15: C(102, 19, [[.28, .33, .55], [.4, .46, .75], [.58, .68, .95], [.86, .9, .6]]),
  16: C(90, 37, [[.08, .2, .7], [.42, .54, .65], [.6, .66, .75], [.76, .82, .8]]),
  17: C(83, 25, [[.1, .2, .5], [.38, .42, .35], [.56, .65, .8], [.69, .74, .7], [.8, .84, .35]]),
  18: C(80, 18, [[.07, .15, .65], [.33, .45, 1], [.6, .74, .95], [.86, .9, .5]]),
  19: C(59, 26, [[.42, .49, .5], [.5, .57, .55], [.72, .76, .3]]),
  20: C(64, 28, [[.09, .19, .8], [.25, .34, .6], [.6, .66, .6], [.74, .8, .5]]),
  21: C(47, 12, [[.34, .6, 1], [.66, .72, .6], [.82, .86, .45]]),
  22: C(51, 15, [[.33, .38, .35], [.52, .57, .6], [.72, .76, .45]]),
  X: C(156, 60, [[.06, .1, .45], [.2, .28, .85], [.42, .46, .35], [.6, .68, 1], [.75, .79, .55], [.83, .89, .8]]),
  Y: C(57, 11, [[.08, .14, .35], [.34, .44, .55], [.56, .96, .95]])
};
export const ORDEN = [...Array.from({ length: 22 }, (_, i) => String(i + 1)), 'X', 'Y'];
export const ACROCENTRICOS = ['13', '14', '15', '21', '22'];

export const CASOS = {
  '46XX': { nombre: '46,XX', sexo: ['X', 'X'], extra: [], diferencia: '23 pares; el par sexual es XX. Es el juego habitual de una mujer.' },
  '46XY': { nombre: '46,XY', sexo: ['X', 'Y'], extra: [], diferencia: '23 pares; el par sexual es XY. Es el juego habitual de un hombre.' },
  '47+21': { nombre: '47,XX,+21', sexo: ['X', 'X'], extra: ['21'], diferencia: 'Tres cromosomas 21 (trisomía 21): persona con síndrome de Down.' },
  '45X': { nombre: '45,X', sexo: ['X'], extra: [], diferencia: 'Un solo cromosoma sexual, X: persona con síndrome de Turner, una variación.' },
  '47XXY': { nombre: '47,XXY', sexo: ['X', 'X', 'Y'], extra: [], diferencia: 'Dos X y una Y: persona con síndrome de Klinefelter, una variación.' }
};
/** Lista de cromosomas de un caso: {tipo, copia, casilla (0–22: 22 es el par sexual)}. */
export function juego(caso) {
  const k = CASOS[caso], l = [];
  for (let n = 1; n <= 22; n++) { const t = String(n), c = 2 + k.extra.filter(e => e === t).length; for (let i = 0; i < c; i++) l.push({ tipo: t, copia: i, casilla: n - 1 }); }
  k.sexo.forEach((t, i) => l.push({ tipo: t, copia: i, casilla: 22 }));
  return l;
}
export const total = caso => juego(caso).length;

/** Cromosomas de los 4 gametos. La falla (no disyunción) se representa en un par: el 21. */
export const gametos = falla => falla === 'meiosis I' ? [24, 24, 22, 22] : falla === 'meiosis II' ? [23, 23, 24, 22] : [23, 23, 23, 23];
export const distintos = g => g.filter(n => n !== 23).length;

// AAFP 2000: riesgo de trisomía 21 al nacer según la edad de la madre (1 de cada N)
export const TABLA = [[20, 1600], [30, 1000], [35, 365], [40, 90], [45, 30]];
export function riesgo21(edad) {
  const e = Math.min(45, Math.max(20, edad));
  for (let i = 1; i < TABLA.length; i++) { const [a, x] = TABLA[i - 1], [b, y] = TABLA[i]; if (e <= b) return Math.round(Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * (e - a) / (b - a))); }
  return TABLA.at(-1)[1];
}
