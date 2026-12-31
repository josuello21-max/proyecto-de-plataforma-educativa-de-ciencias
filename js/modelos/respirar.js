// Mecánica y gases de la respiración (modelo didáctico). No depende de three.js.
// Presión barométrica de la atmósfera estándar; ecuación del gas alveolar; saturación de Hill.
export const PAR = { fio2: .21, pH2O: 47, R: .8, p50: 26.8, n: 2.7, soltarA: 40 };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** Presión atmosférica (mmHg) a una altitud en metros (atmósfera estándar). */
export const patm = h => 760 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
/** PAO₂ (mmHg) = 0.21·(Patm − 47) − PaCO₂/0.8 */
export const gasAlveolar = (h, co2) => Math.max(0, PAR.fio2 * (patm(h) - PAR.pH2O) - co2 / PAR.R);
/** Saturación de la hemoglobina (%) según Hill. */
export function saturacion(pO2) { const a = Math.pow(Math.max(pO2, 0), PAR.n); return 100 * a / (a + Math.pow(PAR.p50, PAR.n)); }

/** Ventilación y gases estables para un esfuerzo (0–1) y una altitud (m). */
export function estable(act, altitud) {
  const a = lim(act, 0, 1), h = lim(altitud, 0, 5000) / 5000;
  const fr = (12 + 33 * a) * (1 + .3 * h * h), vc = (.5 + 2 * a) * (1 + .1 * h * h);
  // la hipoxia hace hiperventilar y baja el CO₂; el ejercicio intenso lo baja un poco
  const co2 = 40 - 10 * Math.pow(h, 1.6) - 3 * suave(.6, 1, a);
  return { fr, vc, vmin: fr * vc, co2, pO2: gasAlveolar(altitud, co2) };
}
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function crearRespiracion() {
  const e = estable(0, 0);
  return { fase01: 0, aguantando: false, tAguante: 0, t: 0, ciclos: 0, co2: e.co2, pO2: e.pO2, spo2: saturacion(e.pO2), volumen: 2.4, fase: 'inspiración', llenado: 0, soltado: false };
}

/** Duración relativa de inspiración, espiración y pausa (la pausa desaparece con el esfuerzo). */
export const partes = act => { const p = .15 * (1 - lim(act, 0, 1)); return { ins: (1 - p) * .45, esp: (1 - p) * .55, pausa: p }; };

/** Volumen residual en reposo (capacidad funcional) en litros. */
export const frc = act => 2.4 - .4 * lim(act, 0, 1);

export function empezarAguante(s) { if (s.aguantando) return s; s.aguantando = true; s.tAguante = 0; s.soltado = false; return s; }
export function soltarAire(s) { if (!s.aguantando) return s; s.aguantando = false; s.fase01 = partes(0).ins; return s; }

/** Avanza `dt` segundos simulados. Al aguantar 40 s el cuerpo suelta el aire solo (s.soltado = true). */
export function pasoRespiracion(s, dt, act, altitud) {
  const e = estable(act, altitud), p = partes(act); let resta = dt;
  while (resta > 1e-9) {
    const h = Math.min(resta, .05); resta -= h; s.t += h;
    if (s.aguantando) {
      s.tAguante += h;
      // el pecho termina de inspirar y se queda quieto; el O₂ se gasta y el CO₂ se acumula
      s.llenado += (1 - s.llenado) * (1 - Math.exp(-h * 4)); s.fase = 'pausa';
      const gasto = 1 + .5 * act;
      s.pO2 = Math.max(20, s.pO2 - .9 * gasto * h); s.co2 = Math.min(75, s.co2 + .3 * gasto * h);
      if (s.tAguante >= PAR.soltarA - 1e-9) { soltarAire(s); s.soltado = true; }
    } else {
      s.fase01 += h * e.fr / 60;
      if (s.fase01 >= 1) { s.fase01 -= Math.floor(s.fase01); s.ciclos++; }
      const f = s.fase01; let v, fase;
      if (f < p.ins) { v = .5 - .5 * Math.cos(Math.PI * f / p.ins); fase = 'inspiración'; }
      else if (f < p.ins + p.esp) { v = .5 + .5 * Math.cos(Math.PI * (f - p.ins) / p.esp); fase = 'espiración'; }
      else { v = 0; fase = 'pausa'; }
      s.llenado += (v - s.llenado) * (1 - Math.exp(-h * 14)); s.fase = fase;
      const k = 1 - Math.exp(-h / (6 / (1 + 1.5 * act)));
      s.pO2 += (e.pO2 - s.pO2) * k; s.co2 += (e.co2 - s.co2) * k;
    }
    s.spo2 += (saturacion(s.pO2) - s.spo2) * (1 - Math.exp(-h / 3));
  }
  s.volumen = frc(act) + e.vc * s.llenado;
  return s;
}
