// Máquinas simples: palanca, polipasto y plano inclinado. Sin three.js.
export const G = 9.81;
export const BRAZO_CARGA = .8;                       // m: brazo de la carga en la palanca (fijo)
export const ALTURA = { palanca: .3, polea: 1.5, plano: .8 }; // m que sube el bloque en cada máquina

/** Rendimiento de cada polea según el roce (0.2 da el típico 0.95; 0 es una polea ideal). */
export const etaPolea = roce => 1 - .25 * roce;

export const peso = m => m * G;
/** Fuerza mínima (subida a velocidad constante), en N. */
export function fuerzaNecesaria({ maquina, masa, brazo = 2, poleas = 1, angulo = 30, roce = .2 }) {
  const P = peso(masa);
  if (maquina === 'palanca') return P * BRAZO_CARGA / brazo;           // pivote sin roce apreciable
  if (maquina === 'polea') return P / (poleas * etaPolea(roce) ** poleas);
  const t = angulo * Math.PI / 180;
  return P * (Math.sin(t) + roce * Math.cos(t));
}

export function calcular(p) {
  const Fnec = fuerzaNecesaria(p), P = peso(p.masa), h = ALTURA[p.maquina];
  // distancia que recorre la mano para subir la carga la altura h
  const d = p.maquina === 'palanca' ? h * (p.brazo ?? 2) / BRAZO_CARGA : p.maquina === 'polea' ? h * (p.poleas ?? 1) : h / Math.sin((p.angulo ?? 30) * Math.PI / 180);
  return { peso: P, Fnec, VM: P / Fnec, h, d, We: Fnec * d, Ws: P * h, eficiencia: Math.min(1, P * h / (Fnec * d)) };
}

/** Velocidad de la mano (m/s): con fuerza de sobra se trabaja más rápido. Supuesto didáctico. */
export function velocidadMano(F, Fnec) { return F < Fnec || F <= 0 ? 0 : .6 * (.4 + .6 * (F - Fnec) / F); }

export const elevacion = () => ({ u: 0, t: 0, We: 0, Ws: 0, potencia: 0, subio: false, activa: false });

/** Avanza la subida `dt` segundos con la fuerza disponible F. u = fracción de altura (0 a 1). */
export function avanzar(s, p, F, dt) {
  if (!s.activa) return s;
  const c = calcular(p), v = velocidadMano(F, c.Fnec);
  if (!v) { s.activa = false; return s; }
  const du = Math.min(1 - s.u, v * dt / c.d);
  s.u += du; s.t += du * c.d / v; s.We += c.Fnec * c.d * du; s.Ws += c.peso * c.h * du;
  s.potencia = s.t > 0 ? s.We / s.t : 0;
  if (s.u >= 1 - 1e-9) { s.u = 1; s.subio = true; s.activa = false; }
  return s;
}
