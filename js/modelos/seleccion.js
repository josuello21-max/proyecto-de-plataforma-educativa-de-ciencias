// Selección natural en un rasgo continuo y heredable: el color de un escarabajo (0 claro … 1 oscuro).
export const N = 60, ANCHO = .18, MIN_VIVOS = 30;

/** Azar reproducible (mulberry32), sin depender de la escena. */
export function dado(semilla = 1) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const acotar = x => Math.min(1, Math.max(0, x));

/** Probabilidad de que el ave no lo coma: gaussiana según el contraste con la corteza. */
export const supervivencia = (color, fondo, presion, ancho = ANCHO) => 1 - presion * (1 - Math.exp(-((color - fondo) ** 2) / (2 * ancho * ancho)));

export function poblacionInicial(R, n = N, media = .55, desv = .2) {
  return Array.from({ length: n }, () => acotar(media + desv * normal(R)));
}
export function media(p) { return p.length ? p.reduce((s, x) => s + x, 0) / p.length : 0; }
export function varianza(p) { const m = media(p); return p.length ? p.reduce((s, x) => s + (x - m) ** 2, 0) / p.length : 0; }

/** Índices de los que sobreviven a la depredación de esta generación. */
export function depredar(p, { fondo, presion }, R) {
  const v = []; p.forEach((c, i) => { if (R() < supervivencia(c, fondo, presion)) v.push(i); });
  if (!v.length && p.length) { let m = 0; p.forEach((c, i) => { if (Math.abs(c - fondo) < Math.abs(p[m] - fondo)) m = i; }); v.push(m); }
  return v;
}
/** Cría de un sobreviviente: hereda su color, con una pequeña mutación al azar. */
export function cria(colorPadre, mutacion, R) { return mutacion > 0 ? acotar(colorPadre + mutacion * normal(R)) : colorPadre; }

/** Una generación completa: el ave come, los sobrevivientes se reproducen y la población vuelve a n. */
export function generacion(p, { fondo, presion, mutacion }, R, n = N) {
  const v = depredar(p, { fondo, presion }, R);
  return Array.from({ length: n }, () => cria(p[v[Math.floor(R() * v.length)]], mutacion, R));
}
