// Motor térmico (ciclo Otto simplificado de aire) y el mismo motor al revés como refrigerador. Sin three.js.
// El foco frío a Tf es el aire que entra; el punto más caliente del ciclo llega a Tc.
export const GAMMA = 1.4, RGAS = 8.314, CV = 20.8, V1 = 5e-4, P1 = 101325; // J/(mol·K), m³, Pa
export const LIM = { Tc: [400, 900], Tf: [280, 350], rpm: [0, 3000] };
export const FASES = ['admisión', 'compresión', 'expansión', 'escape'];
export const LENTO = 40;               // la animación va 40 veces más despacio que el motor

export const carnot = (Tc, Tf) => 1 - Tf / Tc;
/** Fracción del trabajo que se pierde en roce; crece con las revoluciones (supuesto). */
export const roce = rpm => .1 + .25 * (rpm / 3000) ** 2;

export function calcular({ Tc, Tf, rpm = 0, modo = 'pistón' }) {
  // Otto de aire con la compresión que da más trabajo entre Tf y Tc: T2 = T4 = √(Tf·Tc)
  const T2 = Math.sqrt(Tf * Tc), razon = (Tc / Tf) ** (1 / (2 * (GAMMA - 1))), n = P1 * V1 / (RGAS * Tf);
  const eCarnot = carnot(Tc, Tf), copCarnot = Tf / (Tc - Tf), cop = .5 * copCarnot * (1 - roce(rpm)) / (1 - roce(0));
  const Qc0 = n * CV * (Tc - T2), W0 = Qc0 * (1 - Math.sqrt(Tf / Tc)), Wm = W0 * (1 - roce(rpm)), real = Wm / Qc0;
  let W, Qc, Qf;
  if (modo === 'refrigerador') { Qf = 30; W = Qf / cop; Qc = Qf + W; } else { Qc = Qc0; W = Wm; Qf = Qc - W; }
  const potencia = W * rpm / (modo === 'refrigerador' ? 60 : 120);
  return { T2, razon, n, carnot: eCarnot * 100, real: real * 100, otto: (1 - razon ** (1 - GAMMA)) * 100, W, Qc, Qf, cop, copCarnot, potencia };
}

/** Grados de cigüeñal de un ciclo completo: cuatro tiempos usan dos vueltas; el compresor, una. */
export const periodo = modo => modo === 'refrigerador' ? 360 : 720;

/** Posición del pistón: 0 en el punto muerto superior y 1 en el inferior (biela y manivela). */
export function recorrido(grados, biela = 1.7, radio = .6) {
  const t = grados * Math.PI / 180, y = radio * Math.cos(t) + Math.sqrt(biela * biela - (radio * Math.sin(t)) ** 2);
  return (radio + biela - y) / (2 * radio);
}

/** Fase del ciclo según el ángulo del cigüeñal. */
export function fase(grados, modo = 'pistón') {
  const a = ((grados % periodo(modo)) + periodo(modo)) % periodo(modo);
  if (modo !== 'refrigerador') return FASES[Math.floor(a / 180)];
  // compresor: aspira, comprime, descarga (escape) y reexpande el gas que quedó arriba
  return a < 60 ? 'expansión' : a < 180 ? 'admisión' : a < 300 ? 'compresión' : 'escape';
}

/** Estado del gas en el cilindro: volumen (m³), temperatura (K) y presión (Pa). */
export function gas(grados, p) {
  const a = ((grados % periodo(p.modo)) + periodo(p.modo)) % periodo(p.modo), c = calcular(p), x = recorrido(a), f = fase(a, p.modo);
  const Vmin = V1 / c.razon, V = Vmin + (V1 - Vmin) * x;
  if (p.modo === 'refrigerador') {
    // esquema: presiones del evaporador (Tf) y del condensador (Tc)
    const Pb = P1, Pa = P1 * (p.Tc / p.Tf) ** 2.5, r = (Pa / Pb) ** (1 / GAMMA), Vm = V1 * .12, Vv = Vm + (V1 - Vm) * x;
    if (f === 'expansión') { const P = Math.max(Pb, Pa * (Vm / Vv) ** GAMMA); return { V: Vv, P, T: p.Tf + (p.Tc - p.Tf) * (P - Pb) / (Pa - Pb) }; }
    if (f === 'admisión') return { V: Vv, P: Pb, T: p.Tf };
    const P = f === 'escape' ? Pa : Math.min(Pa, Pb * (V1 / Vv) ** GAMMA);
    return { V: Vv, P, T: p.Tf + (p.Tc - p.Tf) * Math.min(1, (P - Pb) / (Pa - Pb)), r };
  }
  if (f === 'admisión') return { V, T: p.Tf, P: P1 };
  if (f === 'compresión') { const T = p.Tf * (V1 / V) ** (GAMMA - 1); return { V, T, P: P1 * (V1 / V) ** GAMMA }; }
  if (f === 'expansión') { const T = p.Tc * (Vmin / V) ** (GAMMA - 1); return { V, T, P: c.n * RGAS * T / V }; }
  const k = Math.min(1, (a - 540) / 45), T = c.T2 + (p.Tf * 1.15 - c.T2) * k; // la válvula se abre y baja la presión
  return { V, T, P: P1 * (1 + (c.T2 / p.Tf - 1) * (1 - k)) };
}

/** Levantamiento de cada válvula (0 cerrada, 1 abierta) según el ángulo. */
export function valvulas(grados, modo = 'pistón') {
  const a = ((grados % periodo(modo)) + periodo(modo)) % periodo(modo), campana = (i, f) => a > i && a < f ? Math.sin(Math.PI * (a - i) / (f - i)) ** .6 : 0;
  return modo === 'refrigerador' ? { admision: campana(60, 185), escape: campana(295, 360) } : { admision: campana(0, 185), escape: campana(535, 720) };
}
