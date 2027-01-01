// Fotosíntesis: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Modelo escolar de factores limitantes.
// Tiempo de la escena: 1 s = 1 min de la planta. Las cifras de volumen son de ejemplo (una ramita en un frasco).
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const RESPIRACION = .12;      // fracción de la tasa máxima; constante (simplificación)
export const O2_MAX = .5;            // mL de O₂ por minuto a tasa 1
export const MG_GLUCOSA_ML_O2 = 180.16 / (6 * 24.47); // mg de glucosa por mL de O₂ (25 °C, 1 atm)
/** Aprovechamiento de cada color por la clorofila (el verde se refleja en su mayoría). */
export const EFICIENCIA = { blanca: 1, roja: .9, azul: .8, verde: .25 };
export const T_OPTIMA = 28;

export const factorLuz = (luz, color = 'blanca') => { const e = lim(luz, 0, 1) * EFICIENCIA[color]; return 1.25 * e / (e + .25); };
/** Michaelis–Menten (Km ≈ 300 ppm), normalizado a 1 en 1200 ppm. */
export const factorCO2 = c => { const s = Math.max(0, c); return (s / (s + 300)) / (1200 / 1500); };
export const factorAgua = a => { const x = lim(a / .6, 0, 1); return x * x * (3 - 2 * x); };
export const factorT = T => Math.exp(-(((T - T_OPTIMA) / (T < T_OPTIMA ? 14 : 9)) ** 2));

/** Mínimo suavizado: si un solo factor falla la tasa es ese factor; si fallan varios, algo menos. */
export function minimoSuave(fs, p = 4) { let s = 1; for (const f of fs) { if (f <= 1e-6) return 0; s += f ** -p - 1; } return lim(s ** (-1 / p), 0, 1); }

export function fotosintesis({ luz, color = 'blanca', co2, agua, T }) {
  const f = { luz: factorLuz(luz, color), 'CO₂': factorCO2(co2), agua: factorAgua(agua), temperatura: factorT(T) };
  const tasa = minimoSuave(Object.values(f));
  const [nombre, menor] = Object.entries(f).reduce((a, b) => b[1] < a[1] ? b : a);
  return { tasa, limitante: menor >= .9 ? '' : nombre, neto: tasa > RESPIRACION, factores: f };
}
/** Apertura de los estomas (0–1): abren con luz; se cierran si falta agua o hace demasiado calor. */
export function apertura({ luz, agua, T }) { const l = luz / (luz + .08), a = lim((agua - .1) / .5, 0, 1), c = 1 - lim((T - 33) / 12, 0, .85); return lim(l * 1.08 * a * c, 0, 1); }

/** Acumula el O₂ liberado (burbujas) y la glucosa neta durante `min` minutos. */
export function acumular({ o2 = 0, glucosa = 0 }, tasa, min) {
  const v = Math.max(0, tasa - RESPIRACION) * O2_MAX * min;
  return { o2: o2 + v, glucosa: glucosa + v * MG_GLUCOSA_ML_O2 };
}
