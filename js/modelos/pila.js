// Pilas galvánicas: potenciales estándar de reducción, Nernst a 25 °C y leyes de Faraday.
export const F = 96485, R = 8.314, TK = 298.15, LIMITE = 60;
export const METALES = {
  Mg: { n: 'magnesio', E: -2.37, M: 24.305, z: 2, ion: 'Mg²⁺' },
  Zn: { n: 'zinc', E: -.76, M: 65.38, z: 2, ion: 'Zn²⁺' },
  Fe: { n: 'hierro', E: -.44, M: 55.845, z: 2, ion: 'Fe²⁺' },
  Cu: { n: 'cobre', E: .34, M: 63.546, z: 2, ion: 'Cu²⁺' },
  Ag: { n: 'plata', E: .80, M: 107.868, z: 1, ion: 'Ag⁺' }
};
/** Dos celdas iguales en serie alimentan el LED: cada una debe dar al menos 0.8 V. */
export const V_CELDA_LED = .8, PERDIDA_LIMON = .2;
export const nueva = () => ({ modo: 'pila', anodo: 'Zn', catodo: 'Cu', conc: 1, puente: true, cerrar: false, sal: false, pintura: false, tiempo: 0, carga: 0 });

export const e0 = (anodo, catodo) => METALES[catodo].E - METALES[anodo].E;
/** Nernst con el ion del cátodo a 1 mol/L: E = E° − (RT / z_ánodo·F) · ln[ion del ánodo]. */
export const nernst = (anodo, catodo, conc) => e0(anodo, catodo) - R * TK / (METALES[anodo].z * F) * Math.log(conc);
/** Resistencia total supuesta (Ω): la solución diluida conduce peor; el jugo de limón, mucho peor. */
export const resistencia = p => p.modo === 'limon' ? 1500 : 15 + 3 / Math.sqrt(p.conc);

export function potencial(p) {
  if (p.modo === 'oxido') return { E0: e0('Fe', 'Cu') - METALES.Cu.E + .40, E: p.pintura ? 0 : .84 }; // Fe + ½O₂ + H₂O
  const E0 = e0(p.anodo, p.catodo);
  if (p.modo === 'limon') return { E0, E: E0 > 0 ? Math.max(0, E0 - PERDIDA_LIMON) : E0 };
  return { E0, E: nernst(p.anodo, p.catodo, p.conc) };
}
export const circula = p => p.modo === 'oxido' ? !p.pintura : p.cerrar && (p.modo === 'limon' || p.puente) && potencial(p).E > 1e-9;
/** Corriente en mA. */
export function corriente(p) {
  if (!circula(p)) return 0;
  if (p.modo === 'oxido') return p.sal ? .4 : .1; // microceldas sobre el clavo (valor ilustrativo)
  return potencial(p).E / resistencia(p) * 1000;
}
/** Fracción de la superficie oxidada; en este modo cada unidad de tiempo vale un día. */
export const oxidado = p => p.modo !== 'oxido' ? 0 : 1 - Math.exp(-Math.log(2.5) / 60 * (p.sal ? 4 : 1) * (p.pintura ? .04 : 1) * p.tiempo);

/** Deja pasar dt minutos (en óxido, días). El reloj de la pila solo corre con corriente. */
export function avanzar(p, dt) {
  if (p.modo !== 'oxido' && !circula(p)) return p;
  const paso = Math.min(dt, LIMITE - p.tiempo); if (paso <= 0) return p;
  if (p.modo !== 'oxido') p.carga += corriente(p) / 1000 * paso * 60;
  p.tiempo += paso; return p;
}
/** Lleva el reloj a un instante: «qué habría pasado con este montaje tras t minutos». */
export function fijarTiempo(p, t) {
  t = Math.max(0, Math.min(LIMITE, t));
  if (p.modo !== 'oxido' && !circula(p)) return false;
  p.tiempo = t; p.carga = p.modo === 'oxido' ? 0 : corriente(p) / 1000 * t * 60; return true;
}
export const renovar = p => { p.tiempo = 0; p.carga = 0; return p; };

export function medidas(p) {
  const { E0, E } = potencial(p), I = corriente(p), ox = oxidado(p);
  const A = METALES[p.modo === 'oxido' ? 'Fe' : p.anodo], C = METALES[p.catodo];
  return {
    E0, E, corriente: I,
    enciende: p.modo !== 'oxido' && circula(p) && E >= V_CELDA_LED,
    // en el limón el cátodo solo desprende hidrógeno: no gana masa
    masaAnodo: p.modo === 'oxido' ? .3 * ox : p.carga / (A.z * F) * A.M,
    masaCatodo: p.modo === 'pila' ? p.carga / (C.z * F) * C.M : 0,
    oxido: ox
  };
}
