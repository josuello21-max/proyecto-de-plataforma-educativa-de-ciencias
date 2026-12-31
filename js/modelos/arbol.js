// Árbol de la vida: fechas aproximadas (millones de años, negativas = pasado), ramas y geometría del abanico.
export const T_MIN = -4000;
export const GRUPOS = {
  bacterias: { n: 'Bacterias', dominio: 'bacterias' }, arqueas: { n: 'Arqueas', dominio: 'arqueas' },
  protistas: { n: 'Protistas', dominio: 'eucariotas' }, plantas: { n: 'Plantas', dominio: 'eucariotas' },
  hongos: { n: 'Hongos', dominio: 'eucariotas' }, animales: { n: 'Animales', dominio: 'eucariotas' }
};
// Radio del abanico según el tiempo: lo reciente recibe más espacio.
const ESCALA = [[-4000, 0], [-3800, .9], [-3000, 2], [-2000, 3.3], [-1800, 3.7], [-1000, 5.2], [-600, 6.3], [-300, 7.3], [-66, 8.1], [0, 8.6]];
export function radio(t) {
  let i = 1; while (i < ESCALA.length - 1 && t > ESCALA[i][0]) i++;
  const [a, x] = ESCALA[i - 1], [b, y] = ESCALA[i];
  return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));
}
// id, padre, nace, termina, ángulo final (grados), profundidad z, grupo
export const RAMAS = [
  ['luca', null, -4000, -3800, 90, 0, 'luca'],
  ['bac', 'luca', -3800, 0, 163, .2, 'bacterias'],
  ['cian', 'bac', -2700, 0, 146, -1, 'bacterias'],
  ['arq', 'luca', -3800, 0, 129, .7, 'arqueas'],
  ['pro', 'arq', -1800, 0, 109, -.6, 'protistas'],
  ['pla', 'pro', -1500, 0, 93, -.4, 'plantas'],
  ['hel', 'pla', -430, 0, 77.5, 1, 'plantas'],
  ['opi', 'pro', -1350, -1000, 62, .3, 'hongos'],
  ['hon', 'opi', -1000, 0, 64, .6, 'hongos'],
  ['ani', 'opi', -1000, -600, 40, 0, 'animales'],
  ['ins', 'ani', -600, 0, 51, -.7, 'animales'],
  ['ver', 'ani', -600, -320, 28, .2, 'animales'],
  ['pez', 'ver', -500, 0, 39, .9, 'animales'],
  ['mam', 'ver', -320, 0, 27, -.2, 'animales'],
  ['rep', 'ver', -320, -66, 5, .3, 'animales'],
  ['ave', 'rep', -150, 0, 15.5, 1, 'animales']
].map(([id, padre, t0, t1, ang, z, grupo]) => ({ id, padre, t0, t1, ang, z, grupo }));
export const rama = id => RAMAS.find(r => r.id === id);

/** Ángulo (grados) y profundidad de una rama en el instante t: sale de su madre y se abre. */
export function angulo(id, t) {
  const r = rama(id); if (!r.padre) return [90, 0];
  const [a0, z0] = angulo(r.padre, r.t0), R0 = radio(r.t0), u = Math.min(1, Math.max(0, (radio(t) - R0) / (radio(r.t1) - R0))), s = 1 - (1 - u) ** 2.3;
  return [a0 + (r.ang - a0) * s, z0 + (r.z - z0) * s];
}
export function punto(id, t) {
  const [a, z] = angulo(id, t), g = a * Math.PI / 180, R = radio(t);
  return [R * Math.cos(g) * 1.17, .35 + R * Math.sin(g), z];
}
export const ramasVisibles = t => RAMAS.filter(r => r.t0 <= t).length;
// Hitos (aproximados) para explicar lo que se ve.
export const HITOS = [
  [-4000, 'Origen de la vida'], [-3800, 'LUCA: bacterias y arqueas se separan'], [-2700, 'Cianobacterias: producen oxígeno'],
  [-1800, 'Primeras células eucariotas'], [-1500, 'Algas: aparecen los cloroplastos'], [-1000, 'Linaje de los hongos'],
  [-600, 'Primeros animales'], [-500, 'Primeros peces'], [-470, 'Plantas en tierra firme'], [-320, 'Reptiles y antepasados de mamíferos'],
  [-230, 'Dinosaurios'], [-150, 'Primeras aves'], [-66, 'Extinción de los dinosaurios no avianos'], [-.3, 'Humanos (Homo sapiens)']
];
export const hito = t => { let h = HITOS[0][1]; for (const [a, n] of HITOS) if (t >= a) h = n; return h; };
export const fechaTexto = t => t >= -.05 ? 'hoy' : t > -1 ? `hace ${Math.round(-t * 1000)} mil años` : `hace ${Math.round(-t)} millones de años`;
