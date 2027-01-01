// Eclipses y mareas. Sin three.js. Ángulos en grados, vistos desde la Tierra.
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), R = Math.PI / 180;
export const SINODICO = 29.530589;                 // días de una lunación
export const INCLINACION = 5.1;                    // órbita lunar respecto de la eclíptica
export const R_SOL = .267, R_LUNA = .272, PARALAJE = .95;   // radios aparentes (Luna cerca del perigeo) y paralaje lunar
export const R_UMBRA = .70, R_PENUMBRA = 1.23;     // sombra de la Tierra a la distancia de la Luna

/** Elongación Luna–Sol (0 = luna nueva, 180 = llena). */
export const elongacion = dia => ((dia / SINODICO * 360) % 360 + 360) % 360;
/** Latitud de la Luna respecto de la eclíptica. `nodo` 1 = la sicigia cae justo en un nodo; 0 = lo más lejos (5.1°). */
export const latitud = (dia, nodo) => INCLINACION * (1 - nodo) * Math.cos(elongacion(dia) * R);
const delta = (a, b) => ((a - b + 540) % 360) - 180;

export function nombreFase(dia) {
  const e = elongacion(dia);
  for (const [c, n] of [[0, 'Luna nueva'], [90, 'Cuarto creciente'], [180, 'Luna llena'], [270, 'Cuarto menguante']]) if (Math.abs(delta(e, c)) <= 10) return n;
  return e < 90 ? 'Luna creciente' : e < 180 ? 'Gibosa creciente' : e < 270 ? 'Gibosa menguante' : 'Luna menguante';
}
/** Fracción del área del disco de radio r1 cubierta por el de radio r2 con centros a distancia d. */
export function cubierta(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r2 - r1)) return r2 >= r1 ? 1 : (r2 / r1) ** 2;
  const a = Math.acos(lim((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1)), b = Math.acos(lim((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1));
  return (r1 * r1 * a + r2 * r2 * b - .5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)))) / (Math.PI * r1 * r1);
}
/** Eclipse del momento. `cobertura`: parte del disco del Sol (solar, en el mejor lugar de la Tierra) o de la Luna dentro de la umbra. */
export function eclipse(dia, nodo) {
  const e = elongacion(dia), b = latitud(dia, nodo);
  const dl = delta(e, 0), ds = Math.hypot(dl, b), solar = cubierta(R_SOL, R_LUNA, Math.max(0, ds - PARALAJE));
  if (solar > .0005) return { tipo: 'solar', cobertura: solar, dx: dl, dy: b, penumbral: false };
  const ol = delta(e, 180), da = Math.hypot(ol, b), luna = cubierta(R_LUNA, R_UMBRA, da);
  if (luna > .0005) return { tipo: 'lunar', cobertura: luna, dx: ol, dy: b, penumbral: false };
  return { tipo: '', cobertura: 0, dx: Math.abs(dl) < 90 ? dl : ol, dy: b, penumbral: da < R_PENUMBRA + R_LUNA };
}

// ——— Mareas: equilibrio simplificado de dos ondas semidiurnas (lunar y solar) ———
/** Amplitudes (m) lunar y solar de cada puerto: valores típicos declarados, no de una tabla de mareas. */
export const PUERTOS = { Balboa: { a: 2.25, b: .75, n: 'Balboa (Pacífico)' }, 'Colón': { a: .15, b: .05, n: 'Colón (Caribe)' } };
/** Altura del agua sobre el nivel medio (m) a la `hora` del día `dia` de la lunación. */
export function marea(dia, hora, lugar) {
  const p = PUERTOS[lugar], h = (hora - 12) * 15 * R, el = elongacion(dia + hora / 24) * R;
  return p.a * Math.cos(2 * (h - el)) + p.b * Math.cos(2 * h);
}
/** Diferencia entre pleamar y bajamar (m) ese día. */
export function amplitud(dia, lugar) { const { a, b } = PUERTOS[lugar]; return 2 * Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(2 * elongacion(dia) * R)); }
/** Mareas vivas: Sol y Luna alineados (luna nueva o llena, ±2.5 días). */
export const viva = dia => Math.cos(2 * elongacion(dia) * R) > .5;
export const tendencia = (dia, hora, lugar) => marea(dia, hora + .05, lugar) - marea(dia, hora - .05, lugar);
