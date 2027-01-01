// Calorimetría ideal: todo el calor de la reacción va al agua (c = 4.18 J/g·K), que empieza a 25 °C.
export const C_AGUA = 4.18, TI = 25;
// dH en kJ/mol. Las energías de activación son valores ilustrativos del orden correcto.
export const REACCIONES = {
  'combustión del metano': { n: 'Combustión del metano', eq: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', dH: -890, ea: 200, eaCat: 90, cat: 'platino', mol: 'CH₄' },
  'disolver nitrato de amonio': { n: 'Disolver nitrato de amonio', eq: 'NH₄NO₃(s) → NH₄⁺ + NO₃⁻', dH: 25.7, ea: 35, eaCat: null, mol: 'NH₄NO₃' },
  'neutralización': { n: 'Neutralización', eq: 'HCl + NaOH → NaCl + H₂O', dH: -57, ea: 10, eaCat: null, mol: 'H₂O formada' },
  'cal y agua': { n: 'Cal y agua', eq: 'CaO + H₂O → Ca(OH)₂', dH: -65, ea: 40, eaCat: null, mol: 'CaO' }
};
export const energiaActivacion = (r, cat) => { const x = REACCIONES[r]; return cat && x.eaCat !== null ? x.eaCat : x.ea; };
/** Resultado de mezclar n moles con `agua` gramos de agua. q > 0: el agua gana calor. */
export function calorimetria(r, n, agua) {
  const { dH } = REACCIONES[r], q = -dH * n, ideal = TI + q * 1000 / (agua * C_AGUA);
  const Tf = Math.min(100, Math.max(0, ideal));
  return { dH, q, Ti: TI, Tf, dT: Tf - TI, exo: dH < 0, hierve: ideal >= 100, congela: ideal <= 0, Tideal: ideal };
}
/** Segundos (escala didáctica) que tarda en completarse: menos barrera, más rápido. */
export const duracion = (r, cat) => 3 + energiaActivacion(r, cat) / 40;
/** Fracción reaccionada a los t segundos (curva en S). */
export const avance = (t, dur) => { const x = Math.min(1, Math.max(0, t / dur)); return x * x * (3 - 2 * x); };
