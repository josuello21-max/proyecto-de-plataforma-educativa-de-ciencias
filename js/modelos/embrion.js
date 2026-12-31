// Desarrollo prenatal. Las semanas son de gestación (desde la última menstruación); la fecundación ocurre hacia la semana 2.
export const FECUNDACION = 2, TERMINO = 40;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** Valores típicos [semana, largo (cm), masa (g)]. Hasta la 13 se mide de coronilla a rabadilla; desde la 14, hasta el talón. */
export const TABLA = [[0, .012, 0], [2, .012, 0], [3, .02, 0], [4, .04, .001], [5, .2, .01], [6, .5, .1], [7, 1, .4], [8, 1.6, 1], [10, 3.1, 4], [12, 5.4, 14], [16, 16, 100], [20, 25.6, 300], [24, 30, 600], [28, 37.6, 1000], [32, 42.4, 1700], [36, 47.4, 2600], [40, 51, 3400]];
export function medidas(semana) {
  const w = lim(semana, 0, TERMINO); let i = 0; while (i < TABLA.length - 2 && w > TABLA[i + 1][0]) i++;
  const a = TABLA[i], b = TABLA[i + 1], k = (w - a[0]) / (b[0] - a[0]); return { largo: a[1] + (b[1] - a[1]) * k, masa: a[2] + (b[2] - a[2]) * k };
}
/** Días desde la fecundación. */
export const dia = semana => Math.max(0, Math.round((semana - FECUNDACION) * 70) / 10);
/** Número de células en los primeros días (se deja de contar en 128). */
export function celulas(semana, fecundado = true) {
  if (!fecundado) return 1; const d = dia(semana);
  return d < 1.25 ? 1 : d < 2 ? 2 : d < 2.75 ? 4 : d < 3 ? 8 : d < 4 ? 16 : d < 4.5 ? 32 : d < 5 ? 64 : 128;
}
export function etapa(semana, fecundado = true) {
  if (!fecundado) return 'óvulo';
  const d = dia(semana); return d < 3 ? 'cigoto' : d < 4.5 ? 'mórula' : semana < 4 ? 'blastocisto' : semana < 11 ? 'embrión' : semana < 37 ? 'feto' : 'término';
}
export const latidos = (semana, fecundado = true) => fecundado && semana >= 6 - 1e-9;

export const crearEmbarazo = () => ({ fecundado: false, semana: 0 });
export function fecundar(s) { if (s.fecundado) return false; s.fecundado = true; s.semana = FECUNDACION; return true; }
/** Cambia la semana. Sin fecundación no hay desarrollo: devuelve false si tuvo que frenar. */
export function ponerSemana(s, w) {
  w = Math.round(lim(w, 0, TERMINO) * 10) / 10;
  if (!s.fecundado) { s.semana = Math.min(w, FECUNDACION); return w <= FECUNDACION; }
  s.semana = Math.max(w, FECUNDACION); return true;
}
export function estadoEmbarazo(s) {
  const m = medidas(s.fecundado ? s.semana : 0);
  return { fecundado: s.fecundado, semana: s.semana, celulas: celulas(s.semana, s.fecundado), etapa: etapa(s.semana, s.fecundado), largo: m.largo, masa: m.masa, latidos: latidos(s.semana, s.fecundado) };
}
