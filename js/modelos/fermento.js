// Levaduras comiendo glucosa: velocidad según temperatura (óptimo 35 °C, mueren desde 50 °C) y Michaelis–Menten.
// Fermentación:  C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂          (2 ATP por glucosa)
// Respiración:   C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O     (≈ 30 ATP por glucosa)
// Supuestos: cantidad de levadura constante, el azúcar es glucosa y no se cuentan los azúcares de la harina.
export const M = { glucosa: 180.16, etanol: 46.07, co2: 44.01, o2: 32, agua: 18.02 };
export const PAR = { Topt: 35, Tmuerte: 50, Vmax: .125, Km: 1.5, pasteur: .4 }; // Vmax en g de glucosa por minuto
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const viva = T => T < PAR.Tmuerte;
/** Actividad relativa (0–1): sube despacio con el calor hasta 35 °C y cae rápido después. */
export function actividad(T) {
  if (!viva(T)) return 0;
  return Math.exp(-(((T - PAR.Topt) / (T < PAR.Topt ? 15 : 8)) ** 2));
}
/** Gramos de glucosa consumidos por minuto cuando quedan S gramos. */
export const velocidad = (T, S, oxigeno = false) => S <= 0 ? 0 : PAR.Vmax * (oxigeno ? PAR.pasteur : 1) * actividad(T) * S / (PAR.Km + S);
/** Azúcar que queda después de `min` minutos (RK4 con pasos de 1 min como máximo). */
export function azucarRestante(T, S0, min, oxigeno = false) {
  let S = Math.max(0, S0); const n = Math.ceil(Math.max(0, min)), h = n ? min / n : 0, f = s => -velocidad(T, s, oxigeno);
  for (let i = 0; i < n && S > 0; i++) { const a = f(S), b = f(S + h * a / 2), c = f(S + h * b / 2), d = f(S + h * c); S = Math.max(0, S + h * (a + 2 * b + 2 * c + d) / 6); }
  return S;
}
/** Volumen de 1 mol de gas a 1 atm y T °C, en mL. */
export const volumenMolar = T => 22414 * (T + 273.15) / 273.15;
/** La masa retiene parte del gas y se estira cada vez menos: volumen relativo entre 1 y 3. */
export const volumenMasa = co2 => 1 + 2 * (1 - Math.exp(-co2 * .00045));

export function medidas({ T = 25, azucar = 10, oxigeno = false, tiempo = 0 } = {}) {
  T = lim(T, 0, 60); const S0 = lim(azucar, 0, 20), t = lim(tiempo, 0, 180);
  const queda = azucarRestante(T, S0, t, oxigeno), usado = S0 - queda, mol = usado / M.glucosa;
  const molCO2 = mol * (oxigeno ? 6 : 2), co2 = molCO2 * volumenMolar(T);
  return {
    queda, usado, co2, gCO2: molCO2 * M.co2,
    etanol: oxigeno ? 0 : mol * 2 * M.etanol,
    o2: oxigeno ? mol * 6 * M.o2 : 0, agua: oxigeno ? mol * 6 * M.agua : 0,
    atp: oxigeno ? 30 : 2, volumen: volumenMasa(co2), viva: viva(T),
    modo: oxigeno ? 'respiración' : 'fermentación', ritmo: velocidad(T, queda, oxigeno)
  };
}
