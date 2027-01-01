// Flotación (Arquímedes): empuje = peso del líquido desplazado. Movimiento vertical de un cuerpo en un acuario.
export const G = 9.81, FONDO = .65, Y_COLGADO = .07, TOL = .005; // m; TOL: margen de densidad para "suspendido"
export const LIQUIDOS = { 'agua dulce': 1000, 'agua de mar': 1025, 'aceite': 920 }; // kg/m³
/** V: volumen total que desplaza (m³, con sus cavidades); H: alto (m). forma: cómo crece la parte hundida. */
export const OBJETOS = {
  madera: { n: 'Bloque de madera', V: 2e-3, masa: 1.2, H: .15, forma: 'caja' },
  hierro: { n: 'Bola de hierro maciza', V: 5e-4, masa: 3.935, H: .12, forma: 'esfera' },
  naranja: { n: 'Naranja con cáscara', V: 3e-4, masa: .2805, H: .13, forma: 'esfera' },
  barco: { n: 'Barco de hierro', V: 6e-3, masa: 1.8, H: .17, forma: 'caja' },
  submarino: { n: 'Submarino', V: 4e-3, masa: 3.2, tanques: 1.2e-3, H: .19, forma: 'esfera' }
};
export const RHO_HIERRO = 7870;

export const masa = (obj, lastre, liquido) => { const o = OBJETOS[obj]; return o.masa + (o.tanques ? Math.min(1, Math.max(0, lastre)) * o.tanques * LIQUIDOS[liquido] : 0); };
export const densidad = (obj, lastre, liquido) => masa(obj, lastre, liquido) / OBJETOS[obj].V;
export function clasificar(rho, rhoL) { return rho < rhoL * (1 - TOL) ? 'flota' : rho > rhoL * (1 + TOL) ? 'se hunde' : 'suspendido'; }
/** Fracción del volumen bajo la superficie cuando el punto más bajo está a `hundido` metros. */
export function fraccion(obj, hundido) { const o = OBJETOS[obj], h = Math.min(1, Math.max(0, hundido / o.H)); return o.forma === 'esfera' ? h * h * (3 - 2 * h) : h; }

export const nuevo = () => ({ y: Y_COLGADO, v: 0, suelto: false, quieto: 0, asentado: false });

export function fuerzas(s, obj, lastre, liquido) {
  const o = OBJETOS[obj], m = masa(obj, lastre, liquido), f = fraccion(obj, -s.y), peso = m * G;
  let empuje = LIQUIDOS[liquido] * G * o.V * f;
  return { m, f, peso, empuje, tipo: clasificar(m / o.V, LIQUIDOS[liquido]) };
}

/** Avanza dt segundos. Devuelve la rapidez de entrada al agua (m/s) si en este paso tocó la superficie. */
export function avanzar(s, dt, obj, lastre, liquido) {
  if (!s.suelto) return 0;
  let chapuzon = 0;
  const o = OBJETOS[obj], rhoL = LIQUIDOS[liquido];
  for (let resto = dt; resto > 1e-9; resto -= .002) {
    const h = Math.min(.002, resto), q = fuerzas(s, obj, lastre, liquido);
    let F = q.empuje - q.peso;
    if (q.tipo === 'suspendido' && q.f > .999) F = 0; // diferencia menor de 0.5 %: en equilibrio
    const me = q.m + .5 * rhoL * o.V * q.f, roce = (5 * rhoL * o.V * s.v + .5 * rhoL * (o.V / o.H) * s.v * Math.abs(s.v)) * q.f;
    s.v += (F - roce) / me * h; const antes = s.y; s.y += s.v * h;
    if (antes > 0 && s.y <= 0) chapuzon = -s.v;
    if (s.y < -FONDO) { s.y = -FONDO; s.v = s.v < -.12 ? -s.v * .2 : Math.max(0, s.v); }
    const reposo = Math.abs(s.v) < .006 && ((s.y <= -FONDO + 1e-4 && F <= 0) || Math.abs(F) < .012 * q.peso);
    s.quieto = reposo ? s.quieto + h : 0;
  }
  s.asentado = s.quieto > .8;
  return chapuzon;
}
