// Hormonas: glucosa–insulina–glucagón con retroalimentación, adrenalina, melatonina, crecimiento y pubertad.
// Modelo escolar ilustrativo: las hormonas van en unidades relativas 0–1 y el tiempo en minutos.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const PAR = { ayuno: 90, insBase: .15, glcBase: .3, tauHormona: 8, tauAdre: 6, tauTripa: 15, comida: 130, maxEdad: 20, minEdad: 6 };
/** Inicio promedio de la pubertad (años): se muestra como intervalo, no como una edad fija. */
export const PUBERTAD = { ninas: [8, 13], ninos: [9, 14] };

const interp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[t.length - 1][1]; };
/** Estatura promedio aproximada (cm), sin distinguir sexo. */
export const estatura = edad => interp([[6, 115], [8, 127], [10, 138], [12, 149], [14, 162], [16, 168], [18, 170], [20, 171]], edad);
/** Hormonas sexuales (relativas): bajas en la niñez, suben en la pubertad. */
export const sexualesDe = edad => .03 + .93 / (1 + Math.exp(-(edad - 12.6) / 1.15));
/** Hormona de crecimiento de base según la edad: máxima en plena pubertad. */
export const crecimientoBase = edad => .34 + .26 * Math.exp(-(((edad - 13) / 3) ** 2)) - .1 * lim((edad - 16) / 4, 0, 1);
export const etapaDe = edad => edad < 10 ? 'niñez' : edad < 17 ? 'pubertad' : 'juventud';
const pulsoReposo = edad => interp([[6, 92], [10, 84], [14, 76], [20, 70]], edad);

export function crearHormonas(edad = 10) {
  const s = { glucosa: PAR.ayuno, insulina: PAR.insBase, glucagon: PAR.glcBase, adrenalina: .04, melatonina: .05, crecimiento: 0, sexuales: 0, edad, pulso: 0, minutos: 0, comidas: 0, sustos: 0, dormir: false, tripa1: 0, tripa2: 0, ejercicio: 0 };
  s.crecimiento = crecimientoBase(edad); s.sexuales = sexualesDe(edad); s.pulso = pulsoReposo(edad); return s;
}
export function ponerEdad(s, edad) { s.edad = lim(edad, PAR.minEdad, PAR.maxEdad); s.sexuales = sexualesDe(s.edad); return s; }
/** Una comida con carbohidratos entra al estómago y llega a la sangre poco a poco. */
export function comer(s) { s.tripa1 = Math.min(s.tripa1 + PAR.comida, PAR.comida * 1.6); s.comidas++; return s; }
export function ejercitar(s) { s.ejercicio = 30; s.adrenalina = Math.max(s.adrenalina, .35); return s; }
export function asustar(s) { s.adrenalina = 1; s.sustos++; return s; }

const acercar = (v, meta, tau, h) => meta + (v - meta) * Math.exp(-h / tau);
export function pasoHormonas(s, dt) {
  const n = Math.max(1, Math.ceil(dt / .5)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const G = s.glucosa, activo = Math.min(1, s.ejercicio / 10);
    // páncreas: células beta (insulina) y alfa (glucagón) responden a la glucosa en sentidos opuestos
    s.insulina = acercar(s.insulina, lim(PAR.insBase + (G - PAR.ayuno) / 55 - s.adrenalina * .06 - activo * .06, .03, 1), PAR.tauHormona, h);
    s.glucagon = acercar(s.glucagon, lim(PAR.glcBase - (G - PAR.ayuno) / 55 + activo * .25, .03, 1), PAR.tauHormona, h);
    // digestión: dos depósitos en serie dan un pico retrasado
    const p1 = s.tripa1 * (1 - Math.exp(-h / PAR.tauTripa)); s.tripa1 -= p1; s.tripa2 += p1;
    const llega = s.tripa2 * (1 - Math.exp(-h / PAR.tauTripa)); s.tripa2 -= llega;
    const dG = -1.75 * (s.insulina - PAR.insBase)      // las células captan y guardan glucosa
      + 1.25 * (s.glucagon - PAR.glcBase)              // el hígado la libera
      + 1.5 * s.adrenalina - activo * (.75 + .05 * Math.max(0, G - PAR.ayuno))   // estrés la sube; el músculo activo la gasta, más si sobra
      - .018 * (G - PAR.ayuno);
    s.glucosa = lim(G + llega + dG * h, 55, 220);
    s.adrenalina = acercar(s.adrenalina, .04 + activo * .22, PAR.tauAdre, h);
    s.melatonina = acercar(s.melatonina, s.dormir ? .92 : .05, 14, h);
    s.crecimiento = acercar(s.crecimiento, lim(crecimientoBase(s.edad) + (s.dormir ? .36 : 0) + activo * .18, 0, 1), 12, h);
    s.pulso = acercar(s.pulso, pulsoReposo(s.edad) + s.adrenalina * 52 + activo * 45 - (s.dormir ? 14 : 0), 1.5, h);
    s.ejercicio = Math.max(0, s.ejercicio - h);
    s.minutos += h;
  }
  return s;
}
