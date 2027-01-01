// Ensayo de tracción escolar: seis probetas de 100 mm. Los valores son relativos e ilustrativos (no dependen solo del material: también de la forma de la muestra).
export const L0 = 100, F_MAX = 100;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** k: mm de alargamiento elástico por N; fy: límite elástico (N); kp: mm extra por N por encima de fy; fr: fuerza de rotura (N). */
export const MATERIALES = {
  hule: { nombre: 'Hule', k: 2.4, fy: Infinity, kp: 0, fr: 85, brillo: .35, rugosidad: .55, transparencia: 0, rayable: true },
  acero: { nombre: 'Acero', k: .005, fy: 90, kp: .25, fr: Infinity, brillo: .9, rugosidad: .15, transparencia: 0, rayable: false },
  vidrio: { nombre: 'Vidrio', k: .007, fy: Infinity, kp: 0, fr: 40, brillo: .95, rugosidad: .03, transparencia: .92, rayable: false },
  madera: { nombre: 'Madera', k: .025, fy: Infinity, kp: 0, fr: 75, brillo: .22, rugosidad: .65, transparencia: 0, rayable: true },
  algodon: { nombre: 'Algodón', k: .18, fy: 35, kp: .35, fr: 65, brillo: .05, rugosidad: .95, transparencia: .08, rayable: true },
  arcilla: { nombre: 'Arcilla', k: .02, fy: 6, kp: 1.3, fr: 45, brillo: .08, rugosidad: .85, transparencia: 0, rayable: true }
};
export const DEFORMA = .1;

export const muestraNueva = material => ({ material, F: 0, Fmax: 0, plastico: 0, roto: false });
const plastico = (M, F) => F > M.fy ? (F - M.fy) * M.kp : 0;
/** Parte elástica del alargamiento (mm). El hule se endurece al estirarse mucho. */
export const elastico = (M, F) => M.k > 1 ? M.k * F * (1 + .15 * F / 85) : M.k * F;

/** Aplica una fuerza (N) y devuelve el nuevo estado de la muestra; no modifica el anterior. */
export function aplicar(m, fuerza) {
  const M = MATERIALES[m.material], F = lim(fuerza, 0, F_MAX);
  if (m.roto) return { ...m, F: 0 };
  const Fmax = Math.max(m.Fmax, Math.min(F, M.fr)), p = Math.max(m.plastico, plastico(M, Fmax));
  return F >= M.fr ? { ...m, F: 0, Fmax, plastico: p, roto: true } : { ...m, F, Fmax, plastico: p, roto: false };
}
export const soltar = m => ({ ...m, F: 0 });
/** Alargamiento actual (mm): lo permanente más lo elástico de la fuerza que se está aplicando. */
export const alargamiento = m => m.roto ? m.plastico : m.plastico + elastico(MATERIALES[m.material], m.F);
export const deformado = m => m.plastico > DEFORMA;
