// Equilibrio químico N₂O₄(g) ⇌ 2 NO₂(g): constante de van 't Hoff y cinética elemental coherente (kf/kr = Kc).
export const R = 8.314;                  // J/(mol·K)
export const DH = 57200;                 // J/mol: la disociación absorbe calor
export const K298 = 4.6e-3;              // Kc a 298 K (mol/L)
export const KR = 6;                     // L/(mol·s): cinética MUY ralentizada para poder verla
export const FACTOR_CAT = 5;             // catalizador hipotético: acelera las dos reacciones por igual
export const INICIAL = .04;              // mol de N₂O₄ con que se llena la jeringa
export const DOSIS = .01, MAXIMO = .1;   // mol que agrega cada botón y tope de N₂O₄ equivalente

export const Kc = T => K298 * Math.exp(-DH / R * (1 / T - 1 / 298));
export const kr = (cat = false) => KR * (cat ? FACTOR_CAT : 1);
export const kf = (T, cat = false) => kr(cat) * Kc(T);

/** Composición de equilibrio para `total` mol de N₂O₄ equivalente en V litros. */
export function composicion(total, V, T) {
  const K = Kc(T), C = total / V, x = (-K / 2 + Math.sqrt(K * K / 4 + 4 * K * C)) / 2; // [NO₂]: x² + K·x/2 − K·C = 0
  return { NO2: x * V, N2O4: (C - x / 2) * V };
}
/** `recien`: la jeringa recién llenada con N₂O₄ puro, todavía sin NO₂. */
export function crear({ T = 298, V = 1, total = INICIAL, recien = false } = {}) {
  return { total, V, T, cat: false, ...(recien ? { NO2: 0, N2O4: total } : composicion(total, V, T)), t: 0 };
}
const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
export const concentraciones = s => ({ N2O4: s.N2O4 / s.V, NO2: s.NO2 / s.V });
export const Q = s => { const c = concentraciones(s); return c.N2O4 > 0 ? c.NO2 ** 2 / c.N2O4 : Infinity; };
/** Velocidades de reacción (mol de reacción por litro y segundo). */
export function velocidades(s) { const c = concentraciones(s); return { vf: kf(s.T, s.cat) * c.N2O4, vr: kr(s.cat) * c.NO2 ** 2 }; }
export function enEquilibrio(s) { return Math.abs(Q(s) / Kc(s.T) - 1) < .03; }
export const sentido = s => enEquilibrio(s) ? '' : Q(s) < Kc(s.T) ? 'directa' : 'inversa';
/** Integra con RK4; la masa se conserva exactamente porque N₂O₄ = total − NO₂/2. */
export function avanzar(s, dt) {
  const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n, a = kf(s.T, s.cat), b = kr(s.cat) / s.V;
  const f = x => 2 * (a * (s.total - x / 2) - b * x * x);
  let x = s.NO2;
  for (let i = 0; i < n; i++) { const k1 = f(x), k2 = f(x + h * k1 / 2), k3 = f(x + h * k2 / 2), k4 = f(x + h * k3); x = limitar(x + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6, 0, 2 * s.total); }
  s.NO2 = x; s.N2O4 = s.total - x / 2; s.t += dt; return s;
}
/** Inyecta más N₂O₄. Devuelve false si la jeringa ya no admite más. */
export function agregar(s, mol = DOSIS) {
  if (s.total + mol > MAXIMO + 1e-9) return false;
  s.total += mol; s.N2O4 += mol; return true;
}
/** Intensidad del color pardo (0–1) por la ley de Beer: depende de la concentración de NO₂. */
export const color = s => 1 - Math.exp(-s.NO2 / s.V / .025);
