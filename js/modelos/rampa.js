// Bloque sobre un plano inclinado con fricción estática y cinética. Sin three.js. Unidades SI.
export const G = 9.81;
export const MATERIALES = { hielo: { muE: .1, muC: .03 }, madera: { muE: .5, muC: .3 }, goma: { muE: .9, muC: .7 } }; // valores típicos supuestos
export const LIM = { angulo: [0, 60], masa: [.5, 20] };
export const RECORRIDO = 1.5;        // m de la salida a la meta

/** Fuerzas sobre el bloque libre en la rampa (parte del reposo). */
export function fuerzas({ angulo, masa, material }) {
  const { muE, muC } = MATERIALES[material], th = angulo * Math.PI / 180;
  const peso = masa * G, normal = peso * Math.cos(th), paralela = peso * Math.sin(th);
  const desliza = Math.tan(th) > muE;
  const friccion = desliza ? muC * normal : paralela;
  const neta = desliza ? paralela - friccion : 0;
  return { muE, muC, peso, normal, paralela, friccion, neta, a: neta / masa, desliza, limite: Math.atan(muE) * 180 / Math.PI };
}

/** Posición y velocidad t segundos después de soltarlo; se detiene en la meta. */
export function movimiento(a, t, d = RECORRIDO) {
  if (a <= 0) return { s: 0, v: 0, t, llego: false };
  const tf = Math.sqrt(2 * d / a), u = Math.min(t, tf);
  return { s: a * u * u / 2, v: a * u, t: u, llego: t >= tf };
}
