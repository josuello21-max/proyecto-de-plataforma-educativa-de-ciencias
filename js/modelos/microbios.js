// Higiene de manos, crecimiento en placa y selección de bacterias resistentes (modelo escolar, ilustrativo).
function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const TIPOS = {
  bacteria: { n: 'Bacteria', tam: 2 }, virus: { n: 'Virus', tam: .1 }, hongo: { n: 'Hongo (levadura o moho)', tam: 5 }
};

/** % de microbios que quedan en las manos tras frotar `seg` segundos. Con jabón baja mucho más. */
export function lavado(seg, jabon) {
  const piso = jabon ? .01 : .25, tau = jabon ? 7 : 10;
  return 100 * (piso + (1 - piso) * Math.exp(-Math.max(0, seg) / tau));
}

// S sensibles y R resistentes, relativas a la población sembrada. La proporción inicial de R está exagerada (4 %).
export const CULTIVO = { r0: .04, crece: .7, creceR: .65, mata: .45, K: 1e6 };
export function cultivo(horas, antibiotico, tipo = 'bacteria') {
  const C = CULTIVO, h = Math.max(0, Math.min(24, horas)), dt = .02;
  if (tipo === 'virus') return { S: 1, R: 0, resistentes: 0 };
  let S = tipo === 'bacteria' ? 1 - C.r0 : 1, R = tipo === 'bacteria' ? C.r0 : 0;
  const crece = tipo === 'hongo' ? .35 : C.crece;
  for (let i = 0, n = Math.round(h / dt); i < n; i++) {
    const libre = Math.max(0, 1 - (S + R) / C.K), anti = antibiotico && tipo === 'bacteria';
    S += (anti ? -C.mata * S : crece * S * libre) * dt; R += C.creceR * R * libre * dt;
  }
  return { S, R, resistentes: 100 * R / (S + R || 1) };
}

/** Puntos sembrados en la placa con una muestra de la mano: mientras menos quedan, menos colonias. */
export const MAX_COLONIAS = 175;
export function siembra(quedan) {
  const n = quedan > 0 ? Math.max(1, Math.round(MAX_COLONIAS * Math.min(100, quedan) / 100)) : 0, R = azar(97);
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996 + R() * .8, d = Math.sqrt((i * .41421356 + R() * .12) % 1 * .95);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, res: i % 25 === 3, u: (i * .7548777 + .13) % 1, v: R() };
  });
}
/** Radio (0–1) de una colonia a las `horas`; 0 si todavía no se ve. */
export function radio(col, horas, antibiotico, tipo) {
  if (tipo === 'virus') return 0;
  if (tipo === 'hongo') return Math.min(1, Math.max(0, horas - (13 + 10 * col.u)) / 9);
  if (antibiotico && !col.res) return 0;
  const t = horas - (7 + 6 * col.u);
  return t <= 0 ? 0 : Math.min(1, .18 + t / 12);
}
export const colonias = (lista, horas, antibiotico, tipo) => lista.reduce((n, c) => n + (radio(c, horas, antibiotico, tipo) > 0 ? 1 : 0), 0);
