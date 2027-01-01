// Relatividad: dilatación del tiempo, contracción de longitudes, agujero negro de Schwarzschild.
export const C = 299792458, G = 6.6743e-11, MSOL = 1.989e30;
/** Distancias en años luz. */
export const DESTINOS = { 'Alfa Centauri': 4.37, 'Sirio': 8.6, 'Vega': 25 };

/** Factor de Lorentz; v como fracción de c. */
export const gamma = v => 1 / Math.sqrt(1 - v * v);
/** Viaje a velocidad constante (sin contar arranque ni frenado). Tiempos en años, distancias en años luz. */
export function viaje(d, v) {
  const g = gamma(v), tTierra = v > 0 ? d / v : Infinity, tNave = tTierra / g;
  return { gamma: g, tTierra, tNave, L: d / g, diferencia: v > 0 ? tTierra - tNave : 0 };
}
/** Radio de Schwarzschild en km para una masa en soles. */
export const radioSchwarzschild = m => 2 * G * m * MSOL / (C * C) / 1000;
/** Ritmo de un reloj quieto a r radios de Schwarzschild, comparado con uno muy lejano. */
export const factorGravitatorio = r => Math.sqrt(Math.max(0, 1 - 1 / r));
/** Aberración: coseno (respecto al avance) con que ve la nave una dirección que en reposo tiene coseno c. */
export const aberrar = (c, v) => (c + v) / (1 + v * c);
/** Doppler relativista (frecuencia vista / emitida) de una estrella con coseno c en el marco en reposo. */
export const doppler = (c, v) => gamma(v) * (1 + v * c);

/** Radio (en rs) del borde interior estable del disco y parámetro de impacto crítico de la luz. */
export const R_ISCO = 3, B_CRITICO = 1.5 * Math.sqrt(3);
/**
 * Rayo de luz junto a un agujero negro (unidades de rs): a = −(3/2)·h²·r/|r|⁵, la misma ecuación del sombreador.
 * Sale desde x = −lejos con parámetro de impacto b. Devuelve si cae y cuánto se desvió (rad).
 */
export function trazar(b, { lejos = 2000, dt = .02 } = {}) {
  let x = -lejos, y = b, vx = 1, vy = 0, giro = 0, ang = 0;
  const h2 = (x * vy - y * vx) ** 2;
  for (let i = 0; i < 1e6; i++) {
    const r = Math.hypot(x, y); if (r < 1) return { cae: true, desvio: Infinity };
    if (r > lejos * 1.001 && x * vx + y * vy > 0) break;
    const paso = Math.max(dt / 4, r * dt / 4) * Math.min(1, r / 3), k = -1.5 * h2 / r ** 5;
    // leapfrog
    vx += k * x * paso / 2; vy += k * y * paso / 2; x += vx * paso; y += vy * paso;
    const r2 = Math.hypot(x, y), k2 = -1.5 * h2 / r2 ** 5; vx += k2 * x * paso / 2; vy += k2 * y * paso / 2;
    const a = Math.atan2(vy, vx); let d = a - ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; giro += d; ang = a;
  }
  return { cae: false, desvio: Math.abs(giro) };
}
