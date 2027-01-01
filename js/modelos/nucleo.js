// Física nuclear escolar: decaimiento al azar (con semilla), blindaje con atenuación exponencial y reacción en cadena conceptual.
export const ISOTOPOS = {
  C14: { n: 'Carbono-14', vida: 5730, u: 'años', emite: 'beta', hijo: 'Nitrógeno-14' },
  I131: { n: 'Yodo-131', vida: 8.02, u: 'días', emite: 'beta', hijo: 'Xenón-131' },
  Co60: { n: 'Cobalto-60', vida: 5.27, u: 'años', emite: 'beta', hijo: 'Níquel-60' },
  U238: { n: 'Uranio-238', vida: 4.468e9, u: 'años', emite: 'alfa', hijo: 'Torio-234' }
};
export const VIDAS_MAX = 10;
const mulberry = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Instante (en vidas medias) en que decae cada uno de n núcleos: P(sigue entero tras t) = 2^−t. */
export function muestra(n, semilla = 1) { const r = mulberry(semilla), t = new Float64Array(n); for (let i = 0; i < n; i++) t[i] = -Math.log2(1 - r()); return t; }
export const quedan = (tiempos, vidas) => { let n = 0; for (const t of tiempos) if (t > vidas) n++; return n; };
export const teorica = vidas => 2 ** -vidas;
export const edad = (iso, vidas) => vidas * ISOTOPOS[iso].vida;

// ——— Blindaje ———
export const ESPESOR = { nada: 0, papel: .1, aluminio: 5, plomo: 50 }; // mm
// Espesor que deja pasar la mitad (mm); valores redondeados y simplificados
export const MITAD = { alfa: { papel: .008, aluminio: .005, plomo: .003 }, beta: { papel: .5, aluminio: .4, plomo: .15 }, gamma: { papel: 100, aluminio: 47, plomo: 12 } };
/** Fracción de la radiación que atraviesa el blindaje. */
export const pasa = (rad, material) => material === 'nada' ? 1 : 2 ** -(ESPESOR[material] / MITAD[rad][material]);

// ——— Reacción en cadena ———
export const GENERACION = .6; // s en pantalla (muy ralentizado)
export const TOPE = 64; // neutrones por generación: aquí actúa la seguridad del reactor
/** k según cuánto están metidas las barras de control (0 fuera, 1 dentro). */
export const factorK = barras => 1.5 - Math.min(1, Math.max(0, barras));
export const critico = k => Math.abs(k - 1) <= .031;
export const regimen = k => critico(k) ? 'Crítico: estable' : k < 1 ? 'Subcrítico: se apaga' : 'Supercrítico: crece';
export function cadena() { return { n: 0, fisiones: 0, generaciones: 0, tope: false }; }
export function iniciar(c, neutrones = 4) { c.n = Math.min(TOPE, c.n + neutrones); return c; }
/** Una generación: cada neutrón fisiona un núcleo y deja, en promedio, k neutrones que vuelven a fisionar. */
export function generacion(c, k) {
  if (c.n <= 0) return c;
  c.fisiones += Math.round(c.n); c.generaciones++; const sig = c.n * k; c.tope = sig > TOPE; c.n = sig < .75 ? 0 : Math.min(TOPE, sig); return c;
}
