// Ciclo celular de una célula de ejemplo con 2n = 4 (un par de cromosomas largos y uno corto).
// La persona tiene 46 cromosomas: se usan 4 para que se puedan seguir uno por uno.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const N2 = 4;
/** [fracción donde empieza, nombre, qué pasa] */
export const FASES = {
  mitosis: [
    [0, 'interfase', 'la célula crece y copia su ADN'],
    [.18, 'profase', 'la cromatina se condensa en cromosomas y se arma el huso'],
    [.36, 'metafase', 'los cromosomas se alinean en el centro'],
    [.54, 'anafase', 'las cromátidas hermanas se separan hacia polos opuestos'],
    [.72, 'telofase', 'se forman dos núcleos y los cromosomas se descondensan'],
    [.86, 'citocinesis', 'el citoplasma se parte en dos células']],
  meiosis: [
    [0, 'interfase', 'la célula copia su ADN una sola vez'],
    [.1, 'profase I', 'los homólogos se emparejan e intercambian trozos (recombinación)'],
    [.24, 'metafase I', 'las parejas de homólogos se alinean'],
    [.33, 'anafase I', 'se separan los homólogos, no las cromátidas'],
    [.42, 'telofase I', 'dos grupos con la mitad de cromosomas'],
    [.47, 'citocinesis I', 'quedan dos células'],
    [.53, 'profase II', 'sin copiar el ADN, se arman dos husos nuevos'],
    [.6, 'metafase II', 'los cromosomas se alinean en cada célula'],
    [.69, 'anafase II', 'ahora sí se separan las cromátidas'],
    [.79, 'telofase II', 'se forman cuatro núcleos'],
    [.88, 'citocinesis II', 'cuatro células con la mitad de cromosomas, todas distintas']]
};
/** Momentos clave de cada tipo: copia del ADN, metafase, anafase (reparto) y células ya separadas. */
export const HITOS = { mitosis: { copia: .09, metafase: .36, anafase: .54, cortes: [.95] }, meiosis: { copia: .05, metafase: .24, anafase: .33, cortes: [.52, .96] } };
export const DURACION = { mitosis: 20, meiosis: 32 }, ESPERA = 2.4;

export function faseDe(tipo, avance) {
  const F = FASES[tipo]; let i = 0; while (i + 1 < F.length && avance >= F[i + 1][0] - 1e-9) i++;
  const [desde, nombre, detalle] = F[i], hasta = F[i + 1]?.[0] ?? 1;
  return { i, nombre, detalle, p: lim((avance - desde) / (hasta - desde), 0, 1) };
}

export const inicial = () => ({ tipo: 'mitosis', fase: 0, control: true, divisiones: 0, errores: 0, fallo: false, corriendo: false, contados: 0, espera: 0, revisado: false });

function mover(m, a) {
  const H = HITOS[m.tipo], antes = m.fase; a = lim(a, 0, 1);
  if (antes < H.anafase && a >= H.anafase) { m.fallo = !m.control; if (m.fallo) m.errores++; }
  if (a < H.anafase) m.fallo = false;
  if (a <= .1) { m.contados = 0; m.revisado = false; }
  H.cortes.forEach((c, i) => { if (antes < c && a >= c && m.contados <= i) { m.divisiones++; m.contados = i + 1; } });
  m.fase = a;
}

export function ajustar(m, k, v) {
  if (k === 'reiniciar') { Object.assign(m, inicial(), { tipo: m.tipo }); return true; }
  if (k === 'fase') { m.corriendo = false; m.espera = 0; mover(m, +v); return true; }
  if (k === 'tipo') { if (!FASES[v]) return false; m.tipo = v; m.corriendo = false; m.espera = 0; mover(m, 0); return true; }
  if (k === 'control') { const nuevo = !!v; if (nuevo === m.control) return true; m.control = nuevo; if (m.fase >= HITOS[m.tipo].anafase) { m.corriendo = false; mover(m, 0); } m.espera = 0; m.revisado = false; return true; }
  if (k === 'dividir') { if (m.corriendo) return true; if (m.fase >= HITOS[m.tipo].cortes.at(-1)) mover(m, 0); m.corriendo = true; m.revisado = false; return true; }
  return false;
}

/** Avanza la división automática. Devuelve 'esperando' o 'reparado' cuando actúa el punto de control. */
export function paso(m, dt) {
  if (!m.corriendo) return null;
  if (m.espera > 0) { m.espera -= dt; if (m.espera <= 0) { m.espera = 0; return 'reparado'; } return null; }
  const H = HITOS[m.tipo], alto = H.anafase - .025; let a = m.fase + dt / DURACION[m.tipo];
  if (m.control && !m.revisado && a >= alto && m.fase < H.anafase) { mover(m, Math.max(m.fase, alto)); m.revisado = true; m.espera = ESPERA; return 'esperando'; }
  mover(m, a); if (m.fase >= 1) m.corriendo = false;
  return null;
}

/** Cuánto está enganchado al huso el cromosoma que llega tarde (0 suelto, 1 bien enganchado). */
export function enganche(m) {
  const H = HITOS[m.tipo];
  if (m.fase >= H.anafase) return m.fallo ? 0 : 1;
  if (!m.control) return 0;
  if (m.espera > 0) return lim(1 - (m.espera - .4) / (ESPERA - 1), 0, 1);
  if (m.revisado) return 1;
  return lim((m.fase - H.metafase - (H.anafase - H.metafase) * .6) / ((H.anafase - H.metafase) * .35), 0, 1);
}

/** Cromosomas en cada célula hija (o en la célula única) en este momento. */
export function reparto(m) {
  const H = HITOS[m.tipo], a = m.fase;
  if (m.tipo === 'mitosis') return a >= H.cortes[0] ? (m.fallo ? [5, 3] : [4, 4]) : a >= H.anafase ? [8] : [4];
  const [c1, c2] = H.cortes;
  if (a >= c2) return m.fallo ? [3, 3, 1, 1] : [2, 2, 2, 2];
  if (a >= FASES.meiosis[8][0]) return m.fallo ? [6, 2] : [4, 4];
  if (a >= c1) return m.fallo ? [3, 1] : [2, 2];
  return [4];
}
export const celulas = m => HITOS[m.tipo].cortes.reduce((n, c) => m.fase >= c ? n * 2 : n, 1);
/** Moléculas de ADN (cromátidas) en cada célula; la primera hija si hubo error. */
export function cromatidas(m) {
  const H = HITOS[m.tipo], a = m.fase, mal = m.fallo;
  if (a < H.copia) return 4;
  if (m.tipo === 'mitosis') return a >= H.cortes[0] ? (mal ? 5 : 4) : 8;
  return a >= H.cortes[1] ? (mal ? 3 : 2) : a >= H.cortes[0] ? (mal ? 6 : 4) : 8;
}

export function estado(m) {
  const f = faseDe(m.tipo, m.fase), c = celulas(m);
  return { tipo: m.tipo, avance: m.fase, fase: f.nombre, cromosomas: reparto(m)[0], cromatidas: cromatidas(m), celulas: c, divisiones: m.divisiones, control: m.control, errores: m.errores,
    iguales: m.tipo === 'mitosis' && c === 2 && !m.fallo, reparto: reparto(m), corriendo: m.corriendo, revisando: m.espera > 0 };
}
