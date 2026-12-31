// Neurona: modelo clásico de Hodgkin–Huxley (axón gigante de calamar) y conducción del impulso.
export const HH = { C: 1, gNa: 120, gK: 36, gL: .3, ENa: 50, EK: -77, EL: -54.387, reposo: -65 }; // µF/cm², mS/cm², mV
export const DT = .01; // ms
export const PULSO = 1; // ms que dura el estímulo de «disparar»
export const VELOCIDAD = { con: 60, sin: 1 }; // m/s, valores típicos (axón de ~10 µm con mielina; fibra fina sin ella)
export const velocidad = mielina => mielina ? VELOCIDAD.con : VELOCIDAD.sin;
/** Milisegundos para recorrer una distancia en metros. */
export const tiempo = (mielina, metros = 1) => metros / velocidad(mielina) * 1000;

const exl = (x, k) => Math.abs(x) < 1e-7 ? k : x / (1 - Math.exp(-x / k)); // x/(1−e^(−x/k))
const am = V => .1 * exl(V + 40, 10), bm = V => 4 * Math.exp(-(V + 65) / 18);
const ah = V => .07 * Math.exp(-(V + 65) / 20), bh = V => 1 / (1 + Math.exp(-(V + 35) / 10));
const an = V => .01 * exl(V + 55, 10), bn = V => .125 * Math.exp(-(V + 65) / 80);

export function reposo() { const V = HH.reposo; return { V, m: am(V) / (am(V) + bm(V)), h: ah(V) / (ah(V) + bh(V)), n: an(V) / (an(V) + bn(V)) }; }
/** Avanza el estado `s` un paso dt (ms) con una corriente I (µA/cm²). */
export function paso(s, I, dt = DT) {
  const { V, m, h, n } = s;
  const iNa = HH.gNa * m * m * m * h * (V - HH.ENa), iK = HH.gK * n * n * n * n * (V - HH.EK), iL = HH.gL * (V - HH.EL);
  s.V = V + dt * (I - iNa - iK - iL) / HH.C;
  s.m = m + dt * (am(V) * (1 - m) - bm(V) * m); s.h = h + dt * (ah(V) * (1 - h) - bh(V) * h); s.n = n + dt * (an(V) * (1 - n) - bn(V) * n);
  return s;
}
/** Simula `dur` ms; I es una función del tiempo. Devuelve pico, instantes de los disparos (cruce de 0 mV) y estado final. */
export function simular(I, dur, s = reposo()) {
  const disparos = []; let pico = s.V;
  for (let i = 0, N = Math.round(dur / DT); i < N; i++) { const antes = s.V; paso(s, I(i * DT)); if (antes < 0 && s.V >= 0) disparos.push(i * DT); if (s.V > pico) pico = s.V; }
  return { pico, disparos, estado: s };
}
/** Un pulso de 1 ms de amplitud `amp` desde el reposo. */
export function pulso(amp) { const r = simular(t => t < PULSO ? amp : 0, 25); return { ...r, disparo: r.disparos.length > 0 }; }
/** Menor amplitud de pulso que provoca un impulso (µA/cm²). */
export function umbral() { let a = 0, b = 30; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; pulso(c).disparo ? b = c : a = c; } return b; }
const memo = new Map();
/** Frecuencia sostenida (Hz) con corriente constante I; 0 si no dispara de forma repetida. */
export function frecuencia(I) {
  const k = Math.round(I * 100); if (memo.has(k)) return memo.get(k);
  const d = simular(() => I, 500).disparos.filter(t => t > 100), f = d.length > 2 ? 1000 * (d.length - 1) / (d[d.length - 1] - d[0]) : 0;
  memo.set(k, f); return f;
}
