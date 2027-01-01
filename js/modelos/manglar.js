// Manglar de mangle rojo: atenuación de olas, carbono azul y criadero de peces. Cifras redondas e ilustrativas.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ANCHO = 100;          // metros de manglar intacto entre el mar y la costa
export const C_INTACTO = 700;      // t de carbono por hectárea (árboles + suelo)
export const C_TALADO = 200;       // lo que queda en el suelo removido
export const SAL_MAR = 35;

/** Salud del mangle (0–1): crece mejor con agua salobre; sufre con muy poca competencia (dulce) o demasiada sal. */
export const salud = sal => sal < 5 ? .65 + .35 * lim(sal / 5) : sal <= 25 ? 1 : 1 - .65 * lim((sal - 25) / 15);
/** Peces juveniles respecto al máximo: necesitan raíces en pie y cubiertas por el agua. */
export function crias({ marea, sal, tala }) { const s = salud(sal); return lim(.04 + .96 * (1 - lim(tala)) * s * s * (.45 + .55 * lim(marea))); }
export const carbono = ({ sal, tala }) => C_TALADO + (1 - lim(tala)) * (150 * salud(sal) + (C_INTACTO - C_TALADO - 150));
/** CO2 que se libera frente al manglar intacto, t por hectárea (44/12 por tonelada de carbono). */
export const co2Liberado = e => (C_INTACTO - carbono(e)) * 44 / 12;
/** Fracción de la altura de la ola que llega a la costa: cae de forma exponencial con el ancho de manglar. */
export function altOla({ marea, tala }) { const ancho = ANCHO * (1 - lim(tala)), k = .009 - .003 * lim(marea); return .95 * Math.exp(-k * ancho); }
/** Erosión que causa una tormenta: crece con el cuadrado de la ola que llega (su energía). */
export const golpeTormenta = e => .35 * altOla(e) ** 2 * (.7 + .6 * lim(e.marea));

export const inicial = () => ({ marea: .6, sal: 20, tala: 0, dano: 0, tormentas: 0 });
export const erosion = e => lim(.15 * lim(e.tala) + e.dano);
export function tormenta(e) { const g = golpeTormenta(e); e.dano = lim(e.dano + g); e.tormentas++; return g; }
export const estado = e => ({ marea: e.marea, sal: e.sal, tala: e.tala, crias: crias(e), carbono: carbono(e), erosion: erosion(e), altOla: altOla(e), tormentas: e.tormentas });
