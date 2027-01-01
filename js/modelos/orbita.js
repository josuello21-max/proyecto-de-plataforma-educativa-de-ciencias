// Dos cuerpos: un satélite (de masa despreciable) lanzado en horizontal desde la altura h, como el
// cañón de Newton. Sin three.js. Unidades: km, s, km/s. Sin aire ni otros astros (supuesto).
export const CUERPOS = {
  Tierra: { mu: 398600.44, R: 6371, atm: 100, rot: 86164 },
  Luna: { mu: 4902.8, R: 1737.4, atm: 0, rot: 2360592 },
  Marte: { mu: 42828.4, R: 3389.5, atm: 80, rot: 88643 }
};
export const LIM = { v: [0, 12], h: [200, 36000] };
export const H_GEO = 35786;          // km
export const E_CIRCULAR = .02;       // por debajo de esta excentricidad se considera circular

export const vCirc = (cuerpo, h) => Math.sqrt(CUERPOS[cuerpo].mu / (CUERPOS[cuerpo].R + h));
export const vEsc = (cuerpo, h) => Math.SQRT2 * vCirc(cuerpo, h);

/** Elementos de la órbita para una velocidad horizontal v a la altura h. peri y apo son alturas sobre el suelo. */
export function elementos({ v, h, cuerpo }) {
  const { mu, R, atm } = CUERPOS[cuerpo], r = R + h, vc = Math.sqrt(mu / r), ve = Math.SQRT2 * vc;
  const k = r * v * v / mu;                        // (v / vCirc)²
  const exc = Math.abs(k - 1), escapa = v >= ve;
  const a = escapa ? (k > 2 ? r / (2 - k) : Infinity) : r / (2 - k);   // negativo si la trayectoria es hiperbólica
  const otro = escapa ? Infinity : r * k / (2 - k);          // radio del ábside opuesto al lanzamiento
  const rp = Math.min(r, otro), ra = Math.max(r, otro);
  const tipo = escapa ? 'escapa' : rp <= R + atm ? 'cae' : exc < E_CIRCULAR ? 'circular' : 'elipse';
  const cerrada = tipo === 'circular' || tipo === 'elipse';
  const T = cerrada ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) / 60 : 0;
  return {
    r, vCirc: vc, vEsc: ve, tipo, exc, a, rp, ra,
    peri: rp - R, apo: escapa ? 0 : ra - R, T,
    geo: cuerpo === 'Tierra' && tipo === 'circular' && Math.abs(T - 1436.07) <= 20,
    // radio al que termina la caída: el suelo, o el perigeo si solo roza la atmósfera
    rFin: Math.max(R, Math.min(R + atm, rp + 2))
  };
}

/** Punto de partida: sobre el eje y, moviéndose hacia −x (antihorario). */
export const salida = ({ v, h, cuerpo }) => ({ x: 0, y: CUERPOS[cuerpo].R + h, vx: -v, vy: 0, t: 0 });

export const energia = (s, mu) => (s.vx * s.vx + s.vy * s.vy) / 2 - mu / Math.hypot(s.x, s.y);

/** Un paso de velocity Verlet (simpléctico). Modifica s. */
export function paso(s, mu, dt) {
  let r = Math.hypot(s.x, s.y), k = -mu / (r * r * r) * dt / 2;
  s.vx += s.x * k; s.vy += s.y * k; s.x += s.vx * dt; s.y += s.vy * dt;
  r = Math.hypot(s.x, s.y); k = -mu / (r * r * r) * dt / 2;
  s.vx += s.x * k; s.vy += s.y * k; s.t += dt;
}
export const dtSeguro = (r, mu) => .004 * Math.sqrt(r * r * r / mu);

/** Avanza `dur` segundos. Devuelve true si llega a rFin (impacto). `cada(s)` recibe cada paso. */
export function avanzar(s, mu, dur, rFin = 0, cada) {
  let resto = dur;
  while (resto > 1e-9) {
    const r = Math.hypot(s.x, s.y), dt = Math.min(resto, dtSeguro(r, mu));
    const x0 = s.x, y0 = s.y, t0 = s.t; paso(s, mu, dt); resto -= dt;
    const r1 = Math.hypot(s.x, s.y);
    if (r1 <= rFin) {                              // interpola hasta el punto de contacto
      const f = (r - rFin) / Math.max(r - r1, 1e-9);
      s.x = x0 + (s.x - x0) * f; s.y = y0 + (s.y - y0) * f; s.t = t0 + dt * f; cada?.(s); return true;
    }
    cada?.(s);
  }
  return false;
}
