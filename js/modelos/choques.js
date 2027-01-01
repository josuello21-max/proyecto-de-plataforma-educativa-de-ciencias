// Choques en un carril de aire: conservación de la cantidad de movimiento, restitución, fuerza del golpe
// y un huevo pasajero con o sin casco. Sin three.js. Unidades SI; el carro 1 está a la izquierda del 2.
export const K_RESORTE = 1600;                 // N/m: rigidez del parachoques (supuesto)
export const HUEVO = { masa: .06, limite: 30, dtDuro: .0015, dtCasco: .015 }; // kg, N, s, s (valores típicos supuestos)
export const LIM = { m: [.1, 2], v: [-3, 3], e: [0, 1] };
export const FIN = 1.38;                       // m: tope de cada extremo del carril
export const MEDIO = .14;                      // m: medio largo de un carro
export const PARACHOQUES = .07;                // m: largo libre de cada resorte

export const momento = (m1, v1, m2, v2) => m1 * v1 + m2 * v2;
export const cinetica = (m1, v1, m2, v2) => .5 * m1 * v1 * v1 + .5 * m2 * v2 * v2;

/** Choque frontal en una dimensión. Solo ocurre si el carro 1 alcanza al 2 (v1 > v2). */
export function choque({ m1, m2, v1, v2, e }) {
  const chocan = v1 - v2 > 1e-9, M = m1 + m2, p = momento(m1, v1, m2, v2);
  const v1f = chocan ? (p - m2 * e * (v1 - v2)) / M : v1, v2f = chocan ? (p + m1 * e * (v1 - v2)) / M : v2;
  const Ei = cinetica(m1, v1, m2, v2), Ef = cinetica(m1, v1f, m2, v2f), mu = m1 * m2 / M;
  // contacto: medio seno de duración dt; el impulso J es el cambio de p de cada carro
  const J = chocan ? m1 * (v1 - v1f) : 0, dt = Math.PI * Math.sqrt(mu / K_RESORTE);
  return { chocan, v1f, v2f, p, pf: momento(m1, v1f, m2, v2f), Ei, Ef, perdida: Ei > 1e-12 ? Math.max(0, (Ei - Ef) / Ei * 100) : 0, J, dt, fuerza: Math.PI * J / (2 * dt) };
}

/** Golpe del huevo contra la pared de su asiento: lleva la velocidad relativa |Δv| del carro 1. */
export function golpeHuevo(deltaV, casco) {
  const dt = casco ? HUEVO.dtCasco : HUEVO.dtDuro, F = Math.PI / 2 * HUEVO.masa * Math.abs(deltaV) / dt;
  return { F, dt, roto: F > HUEVO.limite };
}

/** Dónde se sueltan los carros para que el encuentro ocurra dentro del carril. */
export function salida({ v1, v2 }) {
  const d0 = MEDIO + PARACHOQUES, dv = v1 - v2, A = FIN - MEDIO - .02;
  if (dv <= 1e-9) return { x1: -.55, x2: .55, t: Infinity, xc: 0 };
  // tiempo hasta el contacto: huelgo visible de hasta 0.9 m sin salirse del carril
  const t = Math.min(.9 / dv, .95 / Math.max(Math.abs(v1), Math.abs(v2), 1e-6), 2.5);
  let xc = (v1 + v2) / 2 * t * .5;
  const min = -A + d0 + v1 * t, max = A - d0 + v2 * t; // salidas dentro del carril
  xc = Math.max(min, Math.min(max, xc));
  return { x1: xc - d0 - v1 * t, x2: xc + d0 - v2 * t, t, xc };
}

/** Velocidades durante el contacto (s desde que empieza): pasan suavemente de las iniciales a las finales. */
export function durante(p, c, t) {
  const k = t <= 0 ? 0 : t >= c.dt ? 1 : (1 - Math.cos(Math.PI * t / c.dt)) / 2;
  return { v1: p.v1 + (c.v1f - p.v1) * k, v2: p.v2 + (c.v2f - p.v2) * k, F: t > 0 && t < c.dt ? c.fuerza * Math.sin(Math.PI * t / c.dt) : 0 };
}
