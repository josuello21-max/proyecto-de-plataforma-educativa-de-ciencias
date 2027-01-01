// Ciclo menstrual (modelo típico de 28 días) y riesgo relativo, ilustrativo, de transmisión del VIH.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const DIAS = 28, OVULACION = 14, PICO_LH = 13;
/** La duración real varía: esto se declara siempre junto al modelo de 28 días. */
export const VARIACION = { adulto: [21, 35], nota: 'Un ciclo normal dura entre 21 y 35 días; en la adolescencia puede variar más.' };
/** Riesgo relativo (1 = sin ninguna protección). Ilustrativo, no es una probabilidad por relación. */
export const RIESGO = { nada: 1, condon: .1, tratamiento: 0 };

const curva = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, va] = t[i - 1], [b, vb] = t[i], k = (x - a) / (b - a); return va + (vb - va) * k * k * (3 - 2 * k); } return t[t.length - 1][1]; };
const envolver = d => ((d - 1) % DIAS + DIAS) % DIAS + 1;
const E = [[1, .12], [5, .2], [9, .45], [12.6, 1], [14, .38], [16, .3], [21, .58], [25, .38], [29, .12]];
const P = [[1, .06], [12, .05], [14, .12], [17, .6], [21, 1], [24, .75], [27, .18], [29, .06]];
const M = [[1, 9], [2, 6.2], [3, 4], [5, 2], [8, 4.4], [11, 7.4], [14, 9.4], [18, 11.2], [22, 12], [26, 11], [29, 9]];
export const estrogeno = d => curva(E, envolver(d));
export const progesterona = d => curva(P, envolver(d));
export const lh = d => { const x = envolver(d) - PICO_LH; return lim(.1 + .9 * Math.exp(-x * x / .5), 0, 1); };
export const endometrio = d => curva(M, envolver(d));
export function fase(d) { const n = Math.floor(envolver(d)); return n <= 5 ? 'menstruación' : n < OVULACION - 1 ? 'folicular' : n <= OVULACION + 1 ? 'ovulación' : 'lútea'; }
/** El óvulo liberado vive cerca de un día: se muestra los días 14 y 15. */
export const ovuloVisible = d => { const n = Math.floor(envolver(d)); return n >= OVULACION && n <= OVULACION + 1; };
/** Diámetro relativo 0–1 del folículo que madura (0 si ya se rompió). */
export const foliculo = d => { const x = envolver(d); return x >= OVULACION ? 0 : .16 + .84 * lim((x - 1) / (OVULACION - 2), 0, 1) ** 1.5; };
/** Cuerpo lúteo: crece tras ovular y se apaga si no hay embarazo. */
export const cuerpoLuteo = d => { const x = envolver(d); return x < OVULACION ? 0 : curva([[14, .35], [17, .9], [21, 1], [25, .75], [29, .2]], x); };
export const riesgo = vih => RIESGO[vih] ?? 1;
/** De `n` exposiciones ilustrativas, cuántas lograrían infectar según la protección. */
export const entran = (vih, n = 10) => Math.round(riesgo(vih) * n);
