// Sentidos: ojo reducido (~60 D) con acomodación y defectos; mapa tonotópico de Greenwood, umbral audible y dosis de ruido.
export const OJO = { total: 60, cornea: 43, cristalino: 17, acomMax: 10, retinaMm: 22.3, error: 3, lente: 3, tolerancia: .25 };
export const ERROR = { ninguno: 0, 'miopía': OJO.error, 'hipermetropía': -OJO.error }; // D que le sobran al ojo relajado
export const LENTE = { sin: 0, divergente: -OJO.lente, convergente: OJO.lente };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
/** Pupila en mm: 8 en la oscuridad, 2 con luz fuerte. */
export const pupila = luz => 8 - 6 * lim(luz, 0, 1);
/** Enfoque de un objeto a `dist` m. `pide`: acomodación necesaria; `residuo` > 0: la imagen se forma detrás de la retina. */
export function enfocar(dist, defecto = 'ninguno', lentes = 'sin') {
  const pide = 1 / dist - ERROR[defecto] - LENTE[lentes], acom = lim(pide, 0, OJO.acomMax), residuo = pide - acom;
  return { pide, acom, residuo, nitido: Math.abs(residuo) <= OJO.tolerancia, potencia: OJO.cristalino + acom };
}
/** Diámetro (mm) de la mancha que deja un punto en la retina. */
export const mancha = (pupilaMm, residuo) => pupilaMm * Math.abs(residuo) * OJO.retinaMm / 1000;

// ——— Oído ———
/** Greenwood: frecuencia (Hz) en la fracción x de la cóclea medida desde el ápice (0) hasta la base (1). */
export const greenwood = x => 165.4 * (10 ** (2.1 * x) - .88);
export const lugar = f => lim(Math.log10(f / 165.4 + .88) / 2.1, 0, 1);
export const zona = f => { const x = lugar(f); return x < 1 / 3 ? 'ápice' : x < 2 / 3 ? 'media' : 'base'; };
// Umbral en silencio aproximado de un oído joven (Hz, dB SPL)
export const UMBRAL = [[20, 78], [31.5, 59], [63, 37], [125, 22], [250, 11], [500, 4], [1000, 2.4], [2000, -1], [3000, -5], [4000, -4], [6000, 2], [8000, 12], [12000, 12], [16000, 40], [18000, 60], [20000, 80]];
export function umbral(f) {
  if (f <= UMBRAL[0][0]) return UMBRAL[0][1];
  for (let i = 1; i < UMBRAL.length; i++) { const [b, y] = UMBRAL[i], [a, x] = UMBRAL[i - 1]; if (f <= b) return x + (y - x) * Math.log(f / a) / Math.log(b / a); }
  return UMBRAL.at(-1)[1];
}
export const audible = (f, dB) => dB > umbral(f);
export const DANO = 85; // dB: por encima, la exposición prolongada lesiona las células ciliadas
export const danino = dB => dB > DANO;
/** Horas diarias tolerables (NIOSH: 8 h a 85 dB y la mitad por cada 3 dB más). */
export const horasSeguras = dB => dB <= DANO - 3 ? Infinity : 8 / 2 ** ((dB - DANO) / 3);
