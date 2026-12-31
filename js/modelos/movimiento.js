// Brazo como palanca de tercer género (el codo es el apoyo) y sarcómeros del músculo.
export const G = 9.81;
/** Medidas típicas (cm y kg) de un brazo adulto; son supuestos declarados. */
export const BRAZO = { humero: 30, carga: 35, antebrazo: 1.5, centro: 16 };
export const ANIMALES = ['humano', 'rana', 'ave'];
const rad = a => a * Math.PI / 180, lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** Distancia origen–inserción del bíceps (cm) para un codo flexionado `angulo` grados (0 = estirado). */
export function largoBiceps(angulo, insercion = 4) {
  const L = BRAZO.humero; return Math.sqrt(L * L + insercion * insercion + 2 * L * insercion * Math.cos(rad(angulo)));
}
/** Seno del ángulo entre el tendón del bíceps y el antebrazo. */
export const senoTendon = (angulo, insercion) => BRAZO.humero * Math.sin(rad(angulo)) / largoBiceps(angulo, insercion);

/** Fuerzas en equilibrio: Fb·ins·senφ = (m·35 + 1.5·16)·g·senθ. */
export function fuerzas(angulo, carga, insercion = 4) {
  const Fcarga = carga * G, momento = (carga * BRAZO.carga + BRAZO.antebrazo * BRAZO.centro) / 100 * G * Math.sin(rad(angulo)); // N·m
  const brazoMusculo = insercion / 100 * senoTendon(angulo, insercion), Fbiceps = momento / brazoMusculo;
  return { Fbiceps, Fcarga, momento, razon: Fcarga > 0 ? Fbiceps / Fcarga : 0 };
}
/** Longitud de un sarcómero (µm): 2.7 con el brazo estirado, cerca de 2.1 flexionado. */
export function sarcomero(angulo, insercion = 4) {
  const a = largoBiceps(0, insercion), b = largoBiceps(150, insercion); return 2.05 + .65 * (largoBiceps(angulo, insercion) - b) / (a - b);
}

// Repetición: estirar, flexionar, sostener, bajar y volver al punto de partida.
const FASES = [[20, .5], [130, 1.2], [130, .35], [20, 1.3], [null, .6]];
export function crearBrazo() { return { angulo: 90, carga: 5, insercion: 4, repeticiones: 0, abajo: false, tri: 0, anim: null }; }

/** Cambia el ángulo y registra repeticiones (de ≤40° a ≥110°) y el trabajo del tríceps. */
export function mover(s, a) {
  a = lim(a, 10, 140);
  if (a < s.angulo - .01) s.tri = 2.5; else if (a > s.angulo + .01) s.tri = 0;
  s.angulo = a; if (a <= 40) s.abajo = true; if (a >= 110 && s.abajo) { s.repeticiones++; s.abajo = false; }
  return s;
}
export function flexionar(s) {
  if (s.anim) return false; if (s.angulo <= 40) s.abajo = true;
  s.anim = { i: 0, t: 0, de: s.angulo, vuelta: s.angulo }; return true;
}
export function paso(s, dt) {
  s.tri = Math.max(0, s.tri - dt);
  const an = s.anim; if (!an) return s;
  const [meta, dur] = FASES[an.i], fin = meta ?? an.vuelta; an.t += dt; const k = lim(an.t / dur, 0, 1), e = k * k * (3 - 2 * k);
  mover(s, an.de + (fin - an.de) * e);
  if (k >= 1) { an.i++; an.t = 0; an.de = fin; if (an.i >= FASES.length) s.anim = null; }
  return s;
}
/**
 * Qué músculo trabaja. Sin carga, estirar el codo con decisión usa el tríceps y el brazo colgando descansa.
 * Con carga, bajarla despacio sigue siendo trabajo del bíceps (frena mientras se alarga).
 */
export function activo(s) {
  if (s.carga <= 0) { if (s.tri > 0) return 'tríceps'; if (s.angulo <= 15) return 'ninguno'; }
  return 'bíceps';
}
export function estadoBrazo(s) {
  const f = fuerzas(s.angulo, s.carga, s.insercion), quien = activo(s), Fb = quien === 'bíceps' ? f.Fbiceps : 0;
  return { angulo: s.angulo, carga: s.carga, insercion: s.insercion, Fbiceps: Fb, Fcarga: f.Fcarga, razon: f.Fcarga > 0 ? Fb / f.Fcarga : 0, activo: quien, repeticiones: s.repeticiones };
}
