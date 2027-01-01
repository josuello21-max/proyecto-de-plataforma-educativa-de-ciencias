// Depredador–presa (venado cola blanca y puma) con capacidad de carga: modelo de Rosenzweig–MacArthur con Runge–Kutta.
// Cifras didácticas; no describen ningún parque real.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const PAR = {
  r: .8,      // crecimiento máximo del venado (1/año)
  c: 12,      // venados que come como máximo un puma al año
  D: 150,     // venados con los que el puma come la mitad de su máximo
  e: .05,     // pumas nuevos por venado comido
  m: .3,      // mortalidad del puma (1/año)
  cazaV: .6, cazaP: .45,   // fracción que la caza al 100 % retira cada año
};
export const MIN_V = 2, MIN_P = 1;   // por debajo, la población local desaparece
export const ANIOS_MAX = 50, DT = .05;

function derivada(V, P, K, caza) {
  const come = PAR.c * V / (V + PAR.D) * P;
  return [PAR.r * V * (1 - V / K) - come - PAR.cazaV * caza * V, PAR.e * come - (PAR.m + PAR.cazaP * caza) * P];
}
export function paso([V, P], dt, K, caza) {
  const a = derivada(V, P, K, caza), b = derivada(V + a[0] * dt / 2, P + a[1] * dt / 2, K, caza), c = derivada(V + b[0] * dt / 2, P + b[1] * dt / 2, K, caza), d = derivada(V + c[0] * dt, P + c[1] * dt, K, caza);
  const v = V + dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), p = P + dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
  return [v < MIN_V ? 0 : v, p < MIN_P ? 0 : p];
}
/** Serie completa de 0 a 50 años, un dato por paso de integración. */
export function simular({ presas, depredadores, capacidad, caza }) {
  const n = Math.round(ANIOS_MAX / DT), V = new Float64Array(n + 1), P = new Float64Array(n + 1);
  let s = [presas < MIN_V ? 0 : presas, depredadores < MIN_P ? 0 : depredadores];
  for (let i = 0; i <= n; i++) { V[i] = s[0]; P[i] = s[1]; if (i < n) s = paso(s, DT, capacidad, caza); }
  return { V, P };
}
export const indice = anios => Math.round(lim(anios, 0, ANIOS_MAX) / DT);

/** Extremos (picos y valles) con una diferencia mínima relativa, para no contar temblores. */
export function extremos(x, hasta, margen = .15) {
  const out = []; let sube = null, mejor = x[0], iMejor = 0;
  for (let i = 1; i <= hasta; i++) {
    const v = x[i];
    if (sube === null) { if (v > mejor * (1 + margen) + 1) { sube = true; mejor = v; iMejor = i; } else if (v < mejor * (1 - margen) - 1) { sube = false; mejor = v; iMejor = i; } continue; }
    if (sube ? v > mejor : v < mejor) { mejor = v; iMejor = i; }
    else if (Math.abs(v - mejor) > mejor * margen + 1) { out.push({ i: iMejor, v: mejor, pico: sube }); sube = !sube; mejor = v; iMejor = i; }
  }
  return out;
}
/**
 * Oscila: en los años mostrados las dos especies siguen vivas y los venados han pasado al menos por dos picos
 * separados por un valle, sin que el vaivén se haya apagado (el último sigue siendo grande).
 */
export function oscila({ V, P }, anios) {
  const n = indice(anios); if (V[n] <= 0 || P[n] <= 0) return false;
  const e = extremos(V, n), picos = e.filter(q => q.pico);
  if (picos.length < 2) return false;
  const a = e.at(-1), b = e.at(-2);
  return Math.abs(a.v - b.v) > .6 * (a.v + b.v) / 2;
}
/** Resumen en el año pedido. */
export function resumen(serie, anios) {
  const n = indice(anios); let max = 0; for (let i = 0; i <= n; i++) max = Math.max(max, serie.V[i]);
  return { presas: serie.V[n], depredadores: serie.P[n], maxPresas: max, extintoPresa: serie.V[n] <= 0, extintoDep: serie.P[n] <= 0, oscila: oscila(serie, anios) };
}
export const INICIAL = { presas: 150, depredadores: 10, capacidad: 500, caza: 0, anios: 0 };
