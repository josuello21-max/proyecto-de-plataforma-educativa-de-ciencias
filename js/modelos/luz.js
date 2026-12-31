// Óptica geométrica: reflexión, ley de Snell, ángulo crítico, Fresnel, lente delgada y prisma con dispersión de Cauchy.
export const RAD = Math.PI / 180;
const pe = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

/** Refleja la dirección d sobre una superficie de normal unitaria n. */
export const reflejar = (d, n) => { const k = 2 * pe(d, n); return d.map((x, i) => x - k * n[i]); };
/** Ley de Snell vectorial. n apunta contra d (hacia el medio de llegada). Devuelve null si hay reflexión total. */
export function refractar(d, n, n1, n2) {
  const eta = n1 / n2, c = -pe(d, n), k = 1 - eta * eta * (1 - c * c);
  if (k < 0) return null;
  return d.map((x, i) => eta * x + (eta * c - Math.sqrt(k)) * n[i]);
}
/** Ángulo de refracción en grados (medido desde la normal); null si la reflexión es total. */
export function anguloRefraccion(ang, n1, n2) {
  const s = n1 / n2 * Math.sin(ang * RAD);
  return s > 1 + 1e-12 ? null : Math.asin(Math.min(1, s)) / RAD;
}
/** Ángulo crítico al pasar del medio de índice n al aire. */
export const anguloCritico = (n, fuera = 1) => Math.asin(Math.min(1, fuera / n)) / RAD;
/** Reflectancia de Fresnel para luz sin polarizar (0 a 1). */
export function fresnel(ang, n1, n2) {
  const ci = Math.cos(ang * RAD), s = n1 / n2 * Math.sin(ang * RAD);
  if (s >= 1) return 1;
  const ct = Math.sqrt(1 - s * s), rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
  return (rs * rs + rp * rp) / 2;
}
/** Lente delgada convergente: 1/f = 1/d + 1/di. di < 0 es imagen virtual; en d = f la imagen está en el infinito. */
export function lente(f, d) {
  if (Math.abs(d - f) < 1e-9) return { di: Infinity, aumento: -Infinity, real: false };
  const di = f * d / (d - f);
  return { di, aumento: -di / d, real: di > 0 };
}
/** Fórmula de Cauchy. n es el índice para la luz amarilla (589 nm); el violeta tiene un índice mayor. */
export function indice(n, nm, exag = 1) {
  const B = .0089 * (n - 1) / .62, l = nm / 1000;
  return Math.max(1, n + B * exag * (1 / (l * l) - 1 / (.589 * .589)));
}
/** Traza un rayo 2D a través de un polígono convexo de índice n, con reflexiones internas, hasta que sale. */
export function trazar(poli, p, d, n, max = 6) {
  const centro = poli.reduce((s, q) => [s[0] + q[0] / poli.length, s[1] + q[1] / poli.length], [0, 0]);
  const caras = poli.map((a, i) => {
    const b = poli[(i + 1) % poli.length], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t); let m = [t[1] / l, -t[0] / l];
    if (pe(m, [a[0] - centro[0], a[1] - centro[1]]) < 0) m = [-m[0], -m[1]];
    return { a, t, m };
  });
  const choque = (o, dir, evitar) => {
    let mejor = null;
    caras.forEach((c, i) => {
      if (i === evitar) return;
      const det = dir[0] * -c.t[1] + dir[1] * c.t[0]; if (Math.abs(det) < 1e-12) return;
      const x = c.a[0] - o[0], y = c.a[1] - o[1], s = (x * -c.t[1] + y * c.t[0]) / det, u = (dir[0] * y - dir[1] * x) / det;
      if (s > 1e-7 && u >= -1e-9 && u <= 1 + 1e-9 && (!mejor || s < mejor.s)) mejor = { s, i, q: [o[0] + dir[0] * s, o[1] + dir[1] * s] };
    });
    return mejor;
  };
  const entrada = choque(p, d, -1);
  if (!entrada) return { puntos: [p], salida: null, dir: d, reflexiones: 0, entrada: null };
  let c = caras[entrada.i], v = refractar(d, c.m, 1, n), o = entrada.q, cara = entrada.i, ref = 0;
  const puntos = [p, o];
  const reflejado = reflejar(d, c.m), cosI = Math.min(1, Math.abs(pe(d, c.m)));
  for (let k = 0; k <= max && v; k++) {
    const h = choque(o, v, cara); if (!h) break;
    o = h.q; cara = h.i; c = caras[cara]; puntos.push(o);
    const fuera = refractar(v, [-c.m[0], -c.m[1]], n, 1);
    if (fuera) return { puntos, salida: o, dir: fuera, reflexiones: ref, entrada: entrada.q, reflejado, incidencia: Math.acos(cosI) / RAD, emergencia: Math.acos(Math.min(1, Math.abs(pe(fuera, c.m)))) / RAD };
    v = reflejar(v, c.m); ref++;
  }
  return { puntos, salida: null, dir: v, reflexiones: ref, entrada: entrada.q, reflejado, incidencia: Math.acos(cosI) / RAD };
}
/** Prisma equilátero de circunradio r; el vértice refringente apunta a +y. */
export const prisma = (r = 1) => [[0, r], [r * Math.cos(210 * RAD), r * Math.sin(210 * RAD)], [r * Math.cos(330 * RAD), r * Math.sin(330 * RAD)]];
/** Punto de la cara izquierda donde se apunta (un poco sobre el centro, para no caer en una arista). */
export const blanco = (r = 1) => { const P = prisma(r); return [P[0][0] * .54 + P[1][0] * .46, P[0][1] * .54 + P[1][1] * .46]; };
/** Rayo que llega a la cara izquierda con ángulo de incidencia ang. */
export function rayoPrisma(ang, n, { r = 1, largo = 4 } = {}) {
  const P = prisma(r), m = blanco(r), a = (ang - 30) * RAD, d = [Math.cos(a), Math.sin(a)];
  return trazar(P, [m[0] - d[0] * largo, m[1] - d[1] * largo], d, n);
}
/** Desviación total (grados) entre la luz que entra y la que sale; null si no sale. */
export function desviacion(ang, n) {
  const t = rayoPrisma(ang, n); if (!t.salida) return null;
  const a = (ang - 30) * RAD, c = Math.cos(a) * t.dir[0] + Math.sin(a) * t.dir[1];
  return Math.acos(Math.max(-1, Math.min(1, c))) / RAD;
}
/** Color aproximado (RGB lineal, 0–1) de una longitud de onda visible. */
export function colorOnda(nm) {
  const g = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2);
  const X = 1.056 * g(nm, 599.8, 37.9, 31) + .362 * g(nm, 442, 16, 26.7) - .065 * g(nm, 501.1, 20.4, 26.2);
  const Y = .821 * g(nm, 568.8, 46.9, 40.5) + .286 * g(nm, 530.9, 16.3, 31.1);
  const Z = 1.217 * g(nm, 437, 11.8, 36) + .681 * g(nm, 459, 26, 13.8);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => Math.max(0, v));
}
