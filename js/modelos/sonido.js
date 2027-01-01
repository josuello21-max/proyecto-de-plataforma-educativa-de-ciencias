// Sonido: cuerda, tubo abierto y membrana; notas temperadas, efecto Doppler y vacío.
export const V = 343;         // m/s, rapidez del sonido en el aire a unos 20 °C
export const MU = .005;       // kg/m, masa por metro de la cuerda
export const SIGMA = .35;     // kg/m², masa por m² del cuero del tambor (supuesta)
export const K_CUERO = 20;    // N/m de tensión en el cuero por cada N del control (supuesto)
export const MODOS = [1, 1.594, 2.136, 2.296, 2.653]; // modos de una membrana circular (relativos al primero)
export const FORMAS = [[0, 1], [1, 1], [2, 1], [0, 2], [3, 1]]; // (diámetros nodales, círculos nodales)
const NOMBRES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export const rapidezCuerda = tension => Math.sqrt(tension / MU);
export const fCuerda = (L, T, n = 1) => n / (2 * L) * rapidezCuerda(T);
export const fTubo = (L, n = 1) => n * V / (2 * L);
/** Membrana circular de diámetro D: f₀₁ = 2.405/(πD)·√(T/σ). */
export const fTambor = (D, T, n = 1) => 2.405 / (Math.PI * D) * Math.sqrt(T * K_CUERO / SIGMA) * MODOS[n - 1];
export const frecuencia = ({ instrumento, largo, tension, armonico }) => instrumento === 'flauta' ? fTubo(largo, armonico) : instrumento === 'tambor' ? fTambor(largo, tension, armonico) : fCuerda(largo, tension, armonico);

export const semitono = f => 69 + 12 * Math.log2(f / 440);
export function nota(f) { const m = Math.round(semitono(f)); return NOMBRES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }
export const desafinacion = f => (semitono(f) - Math.round(semitono(f))) * 100; // cents
export const notaAFrecuencia = m => 440 * 2 ** ((m - 69) / 12);

/** vel > 0: la fuente se acerca al oído; vel < 0: se aleja. */
export const doppler = (f, vel) => f * V / (V - vel);
/** Nivel relativo: 70 dB para el primer armónico con aire; en el vacío casi no llega nada. */
export const nivel = (aire, n = 1) => Math.max(0, 70 - 3 * (n - 1) + 20 * Math.log10(Math.max(aire, 1e-4)));
/** Aire que queda en la campana: la bomba lo saca en unos segundos y al abrir la llave vuelve a entrar. */
export function bombear(aire, vacio, dt) { const a = vacio ? aire * Math.exp(-dt / 1.1) : 1 - (1 - aire) * Math.exp(-dt / .35); return vacio && a < .002 ? 0 : !vacio && a > .998 ? 1 : a; }
