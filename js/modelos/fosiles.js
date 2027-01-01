// Excavación: superposición de estratos, fósiles del Istmo y el daño que hace una mala herramienta.
// Es una columna simplificada: en un sitio real pueden faltar capas.
export const HERRAMIENTAS = ['pala', 'brocha'];
/** De arriba (la más joven) hacia abajo (la más antigua). `base` = edad en el fondo de la capa, en millones de años. */
export const CAPAS = [
  { id: 'holoceno', n: 'Holoceno', base: .012, que: 'suelo actual, con raíces', ambiente: 'tierra firme de hoy' },
  { id: 'pleistoceno', n: 'Pleistoceno', base: 2.6, que: 'arcilla de río con la megafauna', ambiente: 'sabanas y ríos' },
  { id: 'plioceno', n: 'Plioceno', base: 5.3, que: 'arena de costa: el Istmo terminó de cerrarse hace unos 2.8 Ma', ambiente: 'costa poco profunda' },
  { id: 'mioceno tardío', n: 'Mioceno tardío', base: 11.6, que: 'lodo marino con conchas, como en la Formación Gatún', ambiente: 'fondo del mar' },
  { id: 'mioceno temprano', n: 'Mioceno temprano', base: 21, que: 'arcillas como las que destapó el Canal (unos 20 Ma)', ambiente: 'bosques y pantanos' }
];
export const TOTAL = CAPAS.length;

// umbral: profundidad (en capas) a la que queda destapado
const H = (id, n, umbral) => ({ id, n, umbral, hueso: true });
const F = (id, n, umbral, nota) => ({ id, n, umbral, hueso: false, nota });
export const HUESOS = [
  H('craneo', 'cráneo', 1.25), H('colmilloI', 'colmillo izquierdo', 1.25),
  H('colmilloD', 'colmillo derecho', 1.5), H('mandibula', 'mandíbula', 1.5), H('columna', 'columna', 1.5),
  H('costillas', 'costillas', 1.75), H('escapulas', 'omóplatos', 1.75),
  H('pelvis', 'pelvis', 2), H('delanteras', 'patas delanteras', 2), H('traseras', 'patas traseras', 2)
];
export const OTROS = [
  F('garra', 'garra de perezoso gigante', 1.75, 'El perezoso gigante llegó desde Suramérica cuando se formó el Istmo.'),
  F('ostra', 'concha de ostra', 2.5, 'Donde hay ostras hubo agua salada y poco profunda.'),
  F('megalodon', 'diente de megalodón', 3.5, 'Un tiburón gigante nadó aquí: este lugar estaba bajo el mar.'),
  F('caracol', 'caracol marino', 3.75, 'Los caracoles marinos confirman que era fondo de mar.'),
  F('caballo', 'diente de caballo primitivo', 4.5, 'Hace unos 20 Ma vivían aquí caballos pequeños venidos de Norteamérica.'),
  F('cocodrilo', 'diente de cocodrilo', 4.75, 'Los cocodrilos indican pantanos cálidos.')
];
export const FOSILES = [...HUESOS, ...OTROS];
const DANO_HUESO = .07, DANO_OTRO = .05;

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const inicial = () => ({ profundidad: 0, herramienta: 'pala', hallados: [], rotos: [], armado: false });

/** Edad en millones de años del piso de la excavación: crece siempre con la profundidad. */
export function edad(p) {
  p = lim(p, 0, TOTAL); if (p >= TOTAL) return CAPAS[TOTAL - 1].base;
  const i = Math.floor(p), a = i ? CAPAS[i - 1].base : 0; return a + (CAPAS[i].base - a) * (p - i);
}
export const indiceCapa = p => Math.min(TOTAL - 1, Math.floor(lim(p, 0, TOTAL) + 1e-9));
export const epoca = p => CAPAS[indiceCapa(p)].id;
export const huesos = e => e.hallados.filter(id => HUESOS.some(h => h.id === id)).length;
export const dano = e => lim(e.rotos.reduce((s, id) => s + (HUESOS.some(h => h.id === id) ? DANO_HUESO : DANO_OTRO), 0), 0, 1);

/** Lleva el piso hasta `meta` capas. La pala rompe lo que destapa; la brocha no. Subir solo vuelve a tapar. */
export function cavarHasta(e, meta) {
  meta = lim(meta, 0, TOTAL);
  const nuevos = meta > e.profundidad ? FOSILES.filter(f => f.umbral <= meta + 1e-9 && !e.hallados.includes(f.id)) : [];
  for (const f of nuevos) { e.hallados.push(f.id); if (e.herramienta === 'pala') e.rotos.push(f.id); }
  e.profundidad = meta;
  return { nuevos: nuevos.map(f => f.id), rotos: e.herramienta === 'pala' ? nuevos.length : 0 };
}
/** Un golpe de herramienta: la pala quita una capa entera, la brocha un cuarto. */
export function excavar(e) {
  if (e.profundidad >= TOTAL) return { nuevos: [], rotos: 0, fondo: true };
  const meta = e.herramienta === 'pala' ? Math.floor(e.profundidad + 1e-9) + 1 : Math.floor(e.profundidad * 4 + 1e-9) / 4 + .25;
  return cavarHasta(e, meta);
}
export function armar(e) {
  const n = huesos(e);
  if (n < HUESOS.length) return { ok: false, motivo: `Faltan ${HUESOS.length - n} de los 10 huesos. Excava con cuidado la capa del Pleistoceno.` };
  e.armado = true; return { ok: true };
}
