// Efecto fotoeléctrico: E = hc/λ, K máx = E − W (ecuación de Einstein) y voltaje de frenado. hc = 1240 eV·nm.
export const HC = 1240; // eV·nm
export const C = 2.998e8; // m/s
export const Q = 1.602e-19; // C
export const METALES = { sodio: { n: 'Sodio', W: 2.28 }, zinc: { n: 'Zinc', W: 4.3 }, cobre: { n: 'Cobre', W: 4.7 }, platino: { n: 'Platino', W: 5.6 } };
export const VENTANA = .06; // V: cuánto puede pasarse el freno para aceptar la medida

export const energia = lambda => HC / lambda; // eV
export const frecuencia = lambda => C / (lambda * 1e-9); // Hz
export const trabajo = metal => METALES[metal].W;
export const umbral = metal => HC / METALES[metal].W; // nm: por encima no sale ningún electrón
export const kmax = (lambda, metal) => Math.max(0, energia(lambda) - trabajo(metal));
export const emite = (lambda, metal, intensidad = 1) => intensidad > 0 && energia(lambda) > trabajo(metal);
export const vFrenado = (lambda, metal) => kmax(lambda, metal); // V (K máx en eV = voltaje en voltios)
/** Corriente relativa 0–1. Supone fotoelectrones con energías repartidas por igual entre 0 y K máx:
 *  solo llegan los que superan el freno, así que la fracción es 1 − V/K máx. */
export function corriente(lambda, metal, intensidad, freno) {
  if (!emite(lambda, metal, intensidad)) return 0;
  return intensidad * Math.max(0, 1 - freno / kmax(lambda, metal));
}
/** true si con este freno se acaba de detener la corriente: el freno es una buena medida de V. */
export function medible(lambda, metal, intensidad, freno) {
  if (!emite(lambda, metal, intensidad)) return false;
  const v = vFrenado(lambda, metal); return freno >= v - 1e-9 && freno <= v + VENTANA;
}
/** Añade o reemplaza una medida (una por metal y longitud de onda). */
export function anotar(datos, lambda, metal, freno) {
  const d = { lambda, metal, f: frecuencia(lambda), V: freno }, i = datos.findIndex(q => q.metal === metal && q.lambda === lambda);
  if (i < 0) datos.push(d); else datos[i] = d; return datos;
}
/** Estima h (J·s) con las medidas. Con dos frecuencias distintas de un mismo metal usa la pendiente de V contra f
 *  (no necesita conocer W); si no, usa h = e(V + W)/f con el W tabulado. null si no hay datos. */
export function estimarH(datos) {
  if (!datos.length) return null;
  let num = 0, den = 0;
  for (const m in METALES) {
    const g = datos.filter(d => d.metal === m); if (g.length < 2) continue;
    const f0 = g.reduce((s, d) => s + d.f, 0) / g.length, v0 = g.reduce((s, d) => s + d.V, 0) / g.length;
    if (Math.max(...g.map(d => d.f)) - Math.min(...g.map(d => d.f)) < 1e14) continue;
    for (const d of g) { num += (d.f - f0) * (d.V - v0); den += (d.f - f0) ** 2; }
  }
  if (den > 0) return Q * num / den;
  return Q * datos.reduce((s, d) => s + (d.V + trabajo(d.metal)) / d.f, 0) / datos.length;
}
/** Color aproximado (RGB 0–1) de una luz de longitud de onda λ. El ultravioleta y el infrarrojo no se ven:
 *  se representan con un violeta pálido y un rojo oscuro. */
export function colorLuz(l) {
  if (l < 380) return { r: .45, g: .28, b: 1, visible: false };
  if (l > 750) return { r: .45, g: .02, b: .02, visible: false };
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60 * .65; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const k = l < 420 ? .55 + .45 * (l - 380) / 40 : l > 700 ? .55 + .45 * (750 - l) / 50 : 1;
  return { r: r * k, g: g * k, b: b * k, visible: true };
}
export const banda = l => l < 380 ? 'ultravioleta (invisible)' : l > 750 ? 'infrarroja (invisible)' : l < 450 ? 'violeta' : l < 495 ? 'azul' : l < 570 ? 'verde' : l < 590 ? 'amarilla' : l < 620 ? 'naranja' : 'roja';
