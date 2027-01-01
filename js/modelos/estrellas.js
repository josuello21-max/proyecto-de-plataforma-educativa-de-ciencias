// Evolución estelar: modelo escolar con relaciones aproximadas. Masas, radios y luminosidades en unidades solares.
export const T_SOL = 5772, R_SOL_KM = 695700, VIDA_SOL = 1e10;
export const T_SECUENCIA = .1, T_GIGANTE = .8, T_FINAL = .97;   // fracciones de la vida (esquema, no a escala)
export const M_SUPERNOVA = 8, M_AGUJERO = 20, M_ENANA_ROJA = .25;

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const geo = (a, b, t) => a * (b / a) ** t;

/** L ∝ M^3.5 (secuencia principal). */
export const luminosidadMS = m => m ** 3.5;
/** Vida en años: hay M veces más combustible y se gasta L veces más rápido. */
export const vida = m => VIDA_SOL * m / luminosidadMS(m);
export const radioMS = m => m ** .8;
/** Ley de Stefan–Boltzmann: L = R²·(T/T☉)⁴. */
export const temperatura = (L, R) => T_SOL * (L / (R * R)) ** .25;
export const radio = (L, T) => Math.sqrt(L) / (T / T_SOL) ** 2;
export const remanente = m => m < M_SUPERNOVA ? 'enana blanca' : m < M_AGUJERO ? 'estrella de neutrones' : 'agujero negro';
export const explota = m => m >= M_SUPERNOVA;
/** Masa (en soles) que queda en el remanente, aproximada. */
export const masaRemanente = m => m < M_SUPERNOVA ? .109 * m + .394 : m < M_AGUJERO ? 1.4 : .35 * m;

export function etapa(m, t) {
  if (t < T_SECUENCIA) return 'nebulosa';
  if (t >= T_FINAL) return remanente(m);
  return t >= T_GIGANTE && m >= M_ENANA_ROJA ? 'gigante' : 'secuencia principal';
}

export function nombreColor(T) {
  if (T <= 0) return 'negro';
  return T < 3700 ? 'rojo' : T < 5200 ? 'naranja' : T < 6000 ? 'amarillo' : T < 7500 ? 'blanco amarillento' : T < 10000 ? 'blanco' : T < 30000 ? 'blanco azulado' : 'azul';
}
/** Color aproximado de un cuerpo negro (0–1), para dibujar. */
export function rgb(T) {
  const k = lim(T, 1000, 40000) / 100, c = x => lim(x / 255, 0, 1);
  return [k <= 66 ? 1 : c(329.7 * (k - 60) ** -.1332), k <= 66 ? c(99.47 * Math.log(k) - 161.12) : c(288.12 * (k - 60) ** -.0755), k >= 66 ? 1 : k <= 19 ? 0 : c(138.52 * Math.log(k - 10) - 305.04)];
}

/** Propiedades de una estrella de masa m en la fracción t de su vida. */
export function propiedades(m, t) {
  const e = etapa(m, t), Lms = luminosidadMS(m), Rms = radioMS(m), Tms = temperatura(Lms, Rms);
  let T = Tms, L = Lms, R = Rms;
  if (e === 'nebulosa') {
    const s = lim(t / T_SECUENCIA, 0, 1);
    T = geo(20, Tms, s * s); L = Lms * geo(1e-3, 1, s * s * s); R = Rms * geo(1e4, 1, s);
  } else if (e === 'gigante') {
    const s = suave(T_GIGANTE, .9, t), Tg = 3400, Lg = Math.max(2000 * m, 1.5 * Lms);
    T = geo(Tms, Math.min(Tg, Tms), s); L = geo(Lms, Lg, s); R = radio(L, T);
  } else if (e === 'enana blanca') { R = .0126 * (masaRemanente(m) / .6) ** (-1 / 3); T = 25000; L = R * R * (T / T_SOL) ** 4; }
  else if (e === 'estrella de neutrones') { R = 12 / R_SOL_KM; T = 600000; L = R * R * (T / T_SOL) ** 4; }
  else if (e === 'agujero negro') { R = 2.953 * masaRemanente(m) / R_SOL_KM; T = 0; L = 0; }
  const color = e === 'nebulosa' ? 'rosado' : e === 'estrella de neutrones' ? 'blanco azulado' : nombreColor(T);
  return { etapa: e, T, L, R, color, vida: vida(m) };
}
