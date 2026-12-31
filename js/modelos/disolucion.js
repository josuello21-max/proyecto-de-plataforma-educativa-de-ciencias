// Disolución en 100 mL de agua: solubilidad medida (interpolada) y velocidad tipo Noyes–Whitney.
export const AGUA_ML = 100, TOPE = { sal: 100, azucar: 500, aceite: 50 };
export const SOLUTOS = {
  sal: { n: 'Sal de mesa', f: 'NaCl', M: 58.44, tabla: [[0, 35.7], [20, 36.0], [100, 39.8]], k: .45, iones: true, volumen: .32 },
  azucar: { n: 'Azúcar (sacarosa)', f: 'C₁₂H₂₂O₁₁', M: 342.3, tabla: [[0, 179], [20, 204], [50, 260], [100, 487]], k: .4, iones: false, volumen: .62 },
  aceite: { n: 'Aceite vegetal', f: 'triglicéridos', M: 0, tabla: [[0, 0], [100, 0]], k: 0, iones: false, volumen: 0 }
};
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** Gramos que se pueden disolver en 100 mL de agua a T °C. */
export function solubilidad(soluto, T) {
  const t = SOLUTOS[soluto].tabla; T = lim(T, t[0][0], t[t.length - 1][0]);
  let i = 1; while (i < t.length - 1 && T > t[i][0]) i++;
  const [a, va] = t[i - 1], [b, vb] = t[i]; return va + (vb - va) * (T - a) / (b - a);
}
export const vaso = (soluto = 'sal') => ({ soluto, gramos: 0, disuelto: 0 });
/** Agrega sólido (o aceite). Devuelve los gramos que de verdad entraron. */
export function agregar(e, g = 10) { const n = Math.min(g, TOPE[e.soluto] - e.gramos); e.gramos += Math.max(0, n); return Math.max(0, n); }
/** Factor de rapidez: agitar renueva el agua junto al cristal y el calor acelera las moléculas. */
export const rapidez = (T, agitar) => (agitar ? 4 : 1) * 2 ** ((lim(T, 0, 100) - 20) / 40);
/** Avanza dt segundos (escala de tiempo acelerada). */
export function paso(e, dt, { T = 20, agitar = false } = {}) {
  const S = SOLUTOS[e.soluto], Cs = solubilidad(e.soluto, T) * AGUA_ML / 100;
  if (e.disuelto > Cs) { // al enfriar sobra soluto disuelto: vuelve a formar cristales
    e.disuelto = Cs + (e.disuelto - Cs) * Math.exp(-dt * (agitar ? .7 : .3)); if (e.disuelto - Cs < .05) e.disuelto = Cs; return e;
  }
  const solido = e.gramos - e.disuelto; if (solido <= 0 || Cs <= 0) return e;
  // dm/dt = k · área · (Cs − C); el área va como masa^(2/3) y se deja un mínimo de transporte para que llegue a saturar
  const v = S.k * rapidez(T, agitar) * Math.max(solido, 1) ** (2 / 3) * Math.max(1 - e.disuelto / Cs, .12);
  e.disuelto = Math.min(e.disuelto + v * dt, Cs, e.gramos); if (e.gramos - e.disuelto < .05 && e.gramos <= Cs) e.disuelto = e.gramos; return e;
}
export function medidas(e, T) {
  const S = SOLUTOS[e.soluto], sinDisolver = Math.max(0, e.gramos - e.disuelto), Cs = solubilidad(e.soluto, T);
  return {
    disuelto: e.disuelto, sinDisolver,
    saturada: Cs > 0 && sinDisolver > .05 && e.disuelto >= Cs - .3,
    // aproximación: litros de agua (0.1 L), sin contar lo que crece el volumen
    molaridad: S.M ? e.disuelto / S.M / (AGUA_ML / 1000) : 0,
    // el agua pura casi no conduce; solo la llevan a encender el bombillo los iones
    conduce: S.iones && e.disuelto > .2
  };
}
/** Brillo relativo del bombillo (0–1): crece con la concentración de iones. */
export const brillo = (e, T) => { const m = medidas(e, T); return m.conduce ? Math.min(1, (m.molaridad / 5) ** .5) : 0; };
