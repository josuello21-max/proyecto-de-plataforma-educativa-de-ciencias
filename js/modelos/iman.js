// Imanes y electroimanes: modelo de dos polos, solenoide finito con núcleo que satura y ley de Faraday. Unidades SI.
export const MU0 = 4e-7 * Math.PI;
export const LARGO = .08, RADIO = .016;            // imán y bobina: 8 cm de largo, 1.6 cm de radio (m)
export const QM = 15;                              // intensidad de polo del imán de barra (A·m); momento = QM·LARGO ≈ 1.2 A·m²
export const MOMENTO = 4.8;                        // imán de neodimio del generador (A·m²)
export const B_TIERRA = 40e-6;                     // componente horizontal aproximada del campo terrestre (T)
export const MU_EF = 100;                          // permeabilidad relativa efectiva de un núcleo de hierro en barra
export const B_SAT = 1.5;                          // saturación del hierro (T)
export const A_MANO = .08;                         // amplitud del vaivén del imán en el generador (m)
export const A_BOB = .025, L_BOB = .06;            // bobina del generador (m)
export const MU_GEN = 3;                           // cuánto concentra el flujo un núcleo en el generador
export const UMBRAL_BOMBILLO = 1.5;                // fem de pico para que el bombillo encienda (V)

/** Campo en el centro de un solenoide finito sin núcleo (T). */
export const bSolenoide = (N, I, L = LARGO, R = RADIO) => MU0 * N * I / Math.hypot(L, 2 * R);
/** Campo en el centro, con o sin núcleo de hierro que satura cerca de 1.5 T. */
export function bCentro(N, I, nucleo) {
  const B0 = bSolenoide(N, I);
  return nucleo ? B_SAT * Math.tanh(MU_EF * B0 / B_SAT) : B0;
}
export const polo = I => I > 0 ? 'N' : I < 0 ? 'S' : '';
/** Intensidad de polo de un imán de barra equivalente a la bobina. */
export const qmDe = B => B * Math.PI * RADIO * RADIO / MU0;
/** Campo sobre el eje de un imán de dos polos, a x metros del centro y fuera del imán (T). */
export function bEje(x, qm = QM, L = LARGO) {
  const a = x - L / 2, b = x + L / 2;
  return MU0 * qm / (4 * Math.PI) * (Math.sign(a) / (a * a) - Math.sign(b) / (b * b));
}
/** Campo en el plano (x, y) de dos polos: +1 en x = +h y −1 en x = −h. Devuelve [bx, by] sin unidades. */
export function campoPolos(x, y, h, z = 0) {
  const a = x - h, b = x + h, r1 = Math.max(.05, Math.hypot(a, y, z)) ** 3, r2 = Math.max(.05, Math.hypot(b, y, z)) ** 3;
  return [a / r1 - b / r2, y / r1 - y / r2, z / r1 - z / r2];
}
/** Función de corriente: constante a lo largo de cada línea de campo (simetría alrededor del eje x). */
export const corriente = (x, rho, h) => (x - h) / (Math.hypot(x - h, rho) || 1e-9) - (x + h) / (Math.hypot(x + h, rho) || 1e-9);
/** Ángulo (grados) que se desvía la brújula desde el norte: campo del imán sobre el eje + campo terrestre perpendicular. */
export const anguloBrujula = (bx, tierra = B_TIERRA) => Math.atan2(bx, tierra) * 180 / Math.PI;
/** Clavos pequeños que sostiene el electroimán (la fuerza crece con el campo). */
export const clavos = mT => Math.floor(Math.min(40, (Math.abs(mT) / 25) ** 1.2));

// ——— Generador ———
/** Flujo medio por espira cuando el imán (dipolo) está a x metros del centro de la bobina (Wb). */
export function flujo(x, nucleo = false) {
  const g = u => u / Math.hypot(u, A_BOB);
  return MU0 * MOMENTO / (2 * L_BOB) * (g(x + L_BOB / 2) - g(x - L_BOB / 2)) * (nucleo ? MU_GEN : 1);
}
/** dΦ/dx (Wb/m). */
export function dFlujo(x, nucleo = false) {
  const g = u => A_BOB * A_BOB / Math.hypot(u, A_BOB) ** 3;
  return MU0 * MOMENTO / (2 * L_BOB) * (g(x + L_BOB / 2) - g(x - L_BOB / 2)) * (nucleo ? MU_GEN : 1);
}
/** Faraday: fem = −N dΦ/dt = −N (dΦ/dx) v. */
export const femImán = (N, x, v, nucleo) => -N * dFlujo(x, nucleo) * v;
/** Posición y velocidad del imán movido a mano: vaivén cuya rapidez máxima es vel. `fase` en radianes. */
export const vaiven = (fase, vel) => ({ x: A_MANO * Math.sin(fase), v: vel * Math.cos(fase), w: vel / A_MANO });
/** fem de pico del imán en vaivén (V). */
export function picoMano(N, vel, nucleo) {
  let m = 0;
  for (let i = 0; i <= 720; i++) { const s = vaiven(i / 720 * 2 * Math.PI, vel); m = Math.max(m, Math.abs(femImán(N, s.x, s.v, nucleo))); }
  return m;
}
/** Turbina: disco con 4 pares de polos. La punta de las aspas (10 cm) sigue al agua o, algo más despacio, al viento. */
export const TURBINA = { pares: 4, radio: .1, agua: 1, viento: .8 };
export const giroTurbina = (vel, fuente) => vel * (TURBINA[fuente] ?? 1) / TURBINA.radio; // rad/s
export const picoTurbina = (N, vel, fuente, nucleo) => N * flujo(0, nucleo) * TURBINA.pares * giroTurbina(vel, fuente);
export const picoFem = (N, vel, fuente, nucleo) => fuente === 'manual' ? picoMano(N, vel, nucleo) : picoTurbina(N, vel, fuente, nucleo);
export const encendido = fem => fem >= UMBRAL_BOMBILLO;
