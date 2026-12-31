// Péndulo simple no lineal y masa en un resorte, integrados con Runge–Kutta de orden 4.
export const G = { tierra: 9.81, luna: 1.62, marte: 3.72, jupiter: 24.79 };
export const DT = .002;
export const periodoPendulo = (L, g) => 2 * Math.PI * Math.sqrt(L / g);
export const periodoResorte = (m, k) => 2 * Math.PI * Math.sqrt(m / k);
export const periodoFormula = p => p.sistema === 'resorte' ? periodoResorte(p.m, p.k) : periodoPendulo(p.L, p.g);
/** Coeficiente de arrastre c (kg/s) para roce entre 0 y 1; frena menos a las masas grandes. */
export const arrastre = p => (p.roce ?? 0) * (p.sistema === 'resorte' ? 1 : .2);
/** Aceleración: x es el ángulo (rad) en el péndulo o la elongación desde el equilibrio (m) en el resorte. */
export function aceleracion(x, v, p) {
  const freno = arrastre(p) / p.m * v;
  return p.sistema === 'resorte' ? -p.k / p.m * x - freno : -p.g / p.L * Math.sin(x) - freno;
}
/** Un paso RK4 sobre el estado e = {x, v}. */
export function paso(e, h, p) {
  const { x, v } = e, a1 = aceleracion(x, v, p), v2 = v + a1 * h / 2, a2 = aceleracion(x + v * h / 2, v2, p), v3 = v + a2 * h / 2, a3 = aceleracion(x + v2 * h / 2, v3, p), v4 = v + a3 * h, a4 = aceleracion(x + v3 * h, v4, p);
  e.x = x + h / 6 * (v + 2 * v2 + 2 * v3 + v4); e.v = v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4);
  return e;
}
/** Energías en joules. En el resorte la energía potencial se mide desde el equilibrio e incluye la gravedad. */
export function energia(e, p) {
  const res = p.sistema === 'resorte', vel = res ? e.v : p.L * e.v;
  const Ec = .5 * p.m * vel * vel, Ep = res ? .5 * p.k * e.x * e.x : p.m * p.g * p.L * (1 - Math.cos(e.x));
  return { Ec, Ep, E: Ec + Ep };
}
/** Cronómetro que mide n oscilaciones completas entre cruces por el equilibrio en el mismo sentido. */
export function medidor(n = 10) {
  return {
    n, vueltas: -1, t0: 0, t: 0, T: null,
    /** xa en el instante ta, xb en tb. Devuelve el periodo medio al completar las n oscilaciones. */
    ver(ta, xa, tb, xb) {
      if (this.T !== null || !(xa < 0 && xb >= 0)) return this.T;
      const tc = ta + (tb - ta) * (-xa / (xb - xa));
      if (++this.vueltas === 0) this.t0 = tc; else if (this.vueltas === n) this.T = (tc - this.t0) / n;
      this.t = tc; return this.T;
    }
  };
}
/** Periodo que se mediría soltando desde x0 en reposo; null si el roce impide completar las oscilaciones. */
export function medir(p, x0, n = 10, h = DT) {
  const e = { x: x0, v: 0 }, m = medidor(n), limite = periodoFormula(p) * (n + 4) * 2;
  for (let t = 0; t < limite; t += h) { const xa = e.x; paso(e, h, p); if (m.ver(t, xa, t + h, e.x) !== null) return m.T; }
  return null;
}
