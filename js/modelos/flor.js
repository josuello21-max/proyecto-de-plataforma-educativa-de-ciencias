// Ciclo de vida del papo (Hibiscus). Los tiempos están acortados para la clase y suponen agua y luz constantes.
export const DIA_FECUNDA = 2, DIA_FRUTO = 3, DIA_SEMILLA = 40, DIA_SIEMBRA = 45, ALTURA_ADULTA = 60, DIAS = 120;
export const AGUA_MIN = .15, ALTURA_BROTE = 2, ALTURA_MAX = 120, TASA = .12;
const acotar = x => Math.min(1, Math.max(0, x));

/** Efecto del agua (0–1): campana con óptimo en 0.6; la falta y el exceso dañan. */
export const factorAgua = w => Math.exp(-(((w - .6) / .3) ** 2));
/** Efecto de la luz (0–1): sin luz no hay fotosíntesis; con más luz rinde cada vez menos. */
export const factorLuz = l => l <= 0 ? 0 : 1.25 * l / (l + .25);
export const tasaCrecimiento = (agua, luz) => TASA * factorAgua(agua) * factorLuz(luz);

/** Día en que brota la raíz (Infinity si nunca). La luz no se necesita para germinar. */
export const diaGerminacion = agua => agua < AGUA_MIN ? Infinity : DIA_SIEMBRA + Math.min(5 / Math.max(factorAgua(agua), 1e-6), 30);

/** Altura (cm) tras `t` días de germinada: crecimiento logístico. */
export function logistico(t, r, h0 = ALTURA_BROTE, K = ALTURA_MAX) { return t <= 0 ? h0 : K / (1 + (K / h0 - 1) * Math.exp(-r * t)); }

export function estadoFlor({ dia = 0, agua = .6, luz = .8, polinizada = false }) {
  if (!polinizada) return { etapa: 'flor', germinada: false, altura: 0, dia: 0, polinizada: false };
  const d = Math.min(DIAS, Math.max(0, dia)), g = diaGerminacion(agua), germinada = d >= g, altura = germinada ? logistico(d - g, tasaCrecimiento(agua, luz)) : 0;
  const etapa = germinada ? (altura >= ALTURA_ADULTA ? 'adulta' : 'plantula') : d >= DIA_SEMILLA ? 'semilla' : d >= DIA_FRUTO ? 'fruto' : 'polinizada';
  return { etapa, germinada, altura, dia: d, polinizada: true };
}
/** Avances parciales (0–1) que usa la escena. */
export const avances = dia => ({ tubo: acotar(dia / DIA_FECUNDA), marchita: acotar((dia - 2) / 7), fruto: acotar((dia - DIA_FRUTO) / 30), seco: acotar((dia - 30) / 8), abre: acotar((dia - 36) / 4), caida: acotar((dia - DIA_SEMILLA) / (DIA_SIEMBRA - DIA_SEMILLA)) });

/** Color de la flor de una semilla (reproducción sexual): varía un poco respecto a la madre. */
export function colorHija(azar01, base = .985) { return ((base + (azar01 - .5) * .08) % 1 + 1) % 1; }
