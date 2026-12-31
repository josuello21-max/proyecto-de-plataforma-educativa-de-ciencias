// Origen del Sistema Solar: momento angular, línea de hielo y etapas. Modelo escolar con tiempos aproximados.
// Tiempo en millones de años (Ma) desde que la nube empieza a colapsar; masa de la estrella en masas solares.
export const G = 6.674e-11, MSOL = 1.989e30, UA = 1.496e11, ANIO = 3.156e7;
export const R0 = 10000;            // radio inicial de la nube, en UA
export const ORBITAS = [.39, .72, 1, 1.52, 5.2, 9.5, 19.2, 30]; // UA: plantilla parecida a nuestro sistema
export const T_PLANETESIMALES = 5, T_GIGANTES = 8, T_ROCOSOS = 30;

export const etapa = t => t < 1 ? 'nube' : t < T_PLANETESIMALES ? 'disco' : t < T_ROCOSOS ? 'planetesimales' : 'planetas';

/** Luminosidad de una estrella de secuencia principal (en soles): L ≈ M⁴. */
export const luminosidad = m => m ** 4;
/** Distancia (UA) a partir de la cual el agua queda como hielo: ∝ √L, 2.7 UA para el Sol. */
export const lineaHielo = m => 2.7 * Math.sqrt(luminosidad(m));
/** Ma que tarda en encender la fusión de hidrógeno: unas 40 para el Sol; las más masivas tardan menos. */
export const tEncendido = m => 40 / (m * m);
export const encendida = (t, m) => t >= tEncendido(m);

/** Radio del disco (UA) donde el giro equilibra a la gravedad: ∝ j²/(GM). Con giro 0 no hay disco. */
export const radioDisco = (giro, m) => 100 * (giro / .5) ** 2 / m;
/** Momento angular por kilogramo (m²/s) del material de la nube. Se conserva durante el colapso. */
export const momento = (giro, m) => Math.sqrt(G * m * MSOL * radioDisco(giro, m) * UA);
/** Velocidad angular (rad/s) cuando el material está a r UA del centro: ω = j/r². */
export const omega = (r, giro, m) => momento(giro, m) / (r * UA) ** 2;
/** Periodo de una vuelta, en millones de años. */
export const periodoGiro = (r, giro, m) => giro > 0 ? 2 * Math.PI / omega(r, giro, m) / ANIO / 1e6 : Infinity;

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Radio (UA) de la nube que se encoge hasta formar el disco (escala logarítmica). */
export function radioNube(t, giro, m) {
  const fin = Math.min(R0, Math.max(1, radioDisco(giro, m)));
  return R0 * (fin / R0) ** suave(0, 1.5, t);
}
/** Planetas que ya existen: gigantes (más allá del hielo) desde ~8 Ma, rocosos desde ~30 Ma. */
export function planetas(t, giro, m) {
  const borde = radioDisco(giro, m), hielo = lineaHielo(m);
  return ORBITAS.map((a, i) => ({ i, a, tipo: a < hielo ? 'rocoso' : a < 12 || a < hielo * 3 ? 'gigante' : 'helado' }))
    .filter(p => p.a <= borde && t >= (p.tipo === 'rocoso' ? T_ROCOSOS : T_GIGANTES));
}
/** El choque gigante necesita un planeta rocoso en la órbita de 1 UA. Devuelve '' si se puede, o el motivo. */
export function porQueNoChoca(t, giro, m) {
  if (radioDisco(giro, m) < 1) return 'giro';
  if (lineaHielo(m) <= 1) return 'masa';
  if (t < T_ROCOSOS) return 'tiempo';
  return '';
}
