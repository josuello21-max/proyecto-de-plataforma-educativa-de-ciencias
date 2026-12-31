// Respuesta inmunitaria en una EDO didáctica (tiempo en días). No depende de three.js.
// P patógeno (bacterias/µL), W antígeno inyectado por la vacuna que las células presentadoras convierten
// en antígeno visible V (no se reproducen), E linfocitos efectores,
// A anticuerpos, M células de memoria. Unidades relativas salvo el tiempo.
export const PAR = {
  r: 3.6, K: 2e7,           // crecimiento logístico del patógeno
  kI: 1.5, hI: 3e4,         // defensa innata: rápida, pero se satura
  kA: .05,                  // eliminación por anticuerpos
  umbral: 300,              // cantidad de antígeno que activa a los linfocitos
  a0: .06, aM: 1.4,         // entrada de efectores: vírgenes (lenta) y desde memoria (rápida)
  rho: 1.9, Emax: 100, dE: .45,
  sA: 3.2, dA: .06, mu: .35, Mmax: 60, dM: .0008,
  P0: 100, V0: 1500, sintomas: 1e4
};
export const crearDefensa = () => ({ dia: 0, P: 0, W: 0, V: 0, E: 0, A: 0, M: 0, infecciones: 0, vacunado: false, pico: 0, picoAnterior: 0 });
export function infectar(s) { if (!s.P) { s.picoAnterior = s.pico; s.pico = 0; s.infecciones++; } s.P += PAR.P0; s.pico = Math.max(s.pico, s.P); return s; }
export function vacunar(s) { s.W += PAR.V0; s.vacunado = true; return s; }
export function pasoDefensa(s, dias) {
  const n = Math.max(1, Math.ceil(dias / .01)), h = dias / n, p = PAR;
  for (let i = 0; i < n; i++) {
    const ag = s.P + s.V, f = ag / (ag + p.umbral);
    const dE = f * (p.a0 + p.aM * s.M) + p.rho * f * s.E * Math.max(0, 1 - s.E / p.Emax) - p.dE * s.E;
    const dA = p.sA * s.E - p.dA * s.A;
    const dM = p.mu * s.E * Math.max(0, 1 - s.M / p.Mmax) - p.dM * s.M;
    // el patógeno se integra de forma exponencial para que nunca sea negativo
    s.P *= Math.exp(h * (p.r * (1 - s.P / p.K) - p.kI / (1 + s.P / p.hI) - p.kA * s.A));
    const paso = s.W * (1 - Math.exp(-.22 * h)); s.W -= paso; s.V = (s.V + paso) * Math.exp(-.45 * h); if (s.W < 1) s.W = 0; if (s.V < 1) s.V = 0;
    s.E = Math.max(0, s.E + dE * h); s.A = Math.max(0, s.A + dA * h); s.M = Math.max(0, s.M + dM * h);
    if (s.P < 1) s.P = 0;
    s.pico = Math.max(s.pico, s.P); s.dia += h;
  }
  return s;
}
export const sintomas = s => s.P > PAR.sintomas;
export const curado = s => s.infecciones > 0 && s.P === 0;
