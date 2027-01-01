// Metamorfosis de la rana de ojos rojos (Agalychnis callidryas) y de la mariposa morfo. Duraciones redondeadas para la clase.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const T_MIN = 15, T_MAX = 35, T_BASE = 25;
/** Cada etapa: [fracción del control `dias` donde empieza, nombre, día (a 25 °C) en que empieza, qué pasa]. */
export const CICLOS = {
  rana: { nombre: 'Rana de ojos rojos', fin: 365, etapas: [
    [0, 'huevo', 0, 'puesta con gelatina en una hoja que cuelga sobre el agua'],
    [.16, 'renacuajo', 7, 'cae al agua, nada con la cola y respira con branquias'],
    [.46, 'renacuajo con patas', 50, 'salen las patas traseras, luego las delanteras, y se acorta la cola'],
    [.68, 'ranita', 72, 'casi sin cola: ya respira aire y sale del agua'],
    [.84, 'rana adulta', 90, 'ojos rojos, flancos azules y amarillos, patas naranjas']] },
  mariposa: { nombre: 'Mariposa morfo', fin: 115, etapas: [
    [0, 'huevo', 0, 'una gotita verde pegada bajo una hoja que la oruga comerá'],
    [.14, 'oruga', 9, 'come hojas, crece y muda la piel varias veces'],
    [.55, 'crisálida', 65, 'por dentro el cuerpo se reorganiza por completo'],
    [.8, 'mariposa', 80, 'sale, estira las alas y vuela: azul por arriba, café por abajo']] }
};
export const ANIMALES = Object.keys(CICLOS);
/** Fracción del control donde eclosiona el huevo de rana; antes del día 4 (a 25 °C) el embrión no está listo. */
export const FIN_HUEVO = CICLOS.rana.etapas[1][0];
export const LISTO = FIN_HUEVO * 4 / 7;

export function etapaDe(animal, avance) {
  const E = CICLOS[animal].etapas, t = lim(avance, 0, 1); let i = 0; while (i + 1 < E.length && t >= E[i + 1][0] - 1e-9) i++;
  const [desde, etapa, , detalle] = E[i], hasta = E[i + 1]?.[0] ?? 1;
  return { i, etapa, detalle, p: lim((t - desde) / (hasta - desde), 0, 1) };
}
/** Qué tan rápido se desarrolla (1 = a 25 °C). Se acelera con el calor solo dentro de un intervalo: sobre 32 °C ya no. */
export const ritmo = T => 2 ** ((lim(T, T_MIN, 32) - T_BASE) / 10);
export function diasReales(animal, avance, T) {
  const C = CICLOS[animal], e = etapaDe(animal, avance), a = C.etapas[e.i], b = C.etapas[e.i + 1];
  return (a[2] + ((b?.[2] ?? C.fin) - a[2]) * e.p) / ritmo(T);
}
/** Cuánto ayuda la temperatura: ideal entre 22 y 29 °C (valores ilustrativos). */
export const calor = T => lim(T < 22 ? 1 - (22 - T) * .07 : T > 29 ? 1 - (T - 29) * .11 : 1, 0, 1);
export const aguaLimpia = a => .1 + .9 * suave(.05, .7, a);
export const SOBREVIVE_LISTO = .8, SOBREVIVE_JOVEN = .35;

export const inicial = () => ({ animal: 'rana', dias: .05, T: 25, agua: .8, adelantado: false, escape: false, ataque: '', mordidos: false, vistos: ['huevo'] });
export function etapa(m) {
  if (m.adelantado && m.dias < FIN_HUEVO) return { i: 1, etapa: 'renacuajo', detalle: CICLOS.rana.etapas[1][3], p: 0 };
  return etapaDe(m.animal, m.dias);
}
function anotar(m) { const e = etapa(m).etapa; if (!m.vistos.includes(e)) m.vistos.push(e); }

/** Aplica un control. Cualquier cambio borra el indicador `escape`. */
export function ajustar(m, k, v) {
  if (k === 'reiniciar') { Object.assign(m, inicial(), { animal: m.animal, dias: 0 }); anotar(m); return true; }
  if (k === 'animal') { if (!CICLOS[v]) return false; Object.assign(m, { animal: v, adelantado: false, ataque: '', mordidos: false, vistos: [] }); }
  else if (k === 'dias') {
    const d = lim(+v, 0, 1); if (d < m.dias && d < FIN_HUEVO) { m.ataque = ''; m.mordidos = false; }   // retroceder hasta el huevo es empezar con otra puesta
    m.dias = d; m.adelantado = false; }
  else if (k === 'T') m.T = lim(+v, T_MIN, T_MAX);
  else if (k === 'agua') m.agua = lim(+v, 0, 1);
  else return false;
  m.escape = false; anotar(m); return true;
}
/** Hay puesta que atacar (y, si ya la mordieron de pequeña, ahora están listos para escapar). */
export const puedeAtacar = m => m.animal === 'rana' && etapa(m).etapa === 'huevo' && (!m.ataque || (m.ataque === 'joven' && m.dias >= LISTO - 1e-9));
/** Una serpiente sacude la puesta. Devuelve 'escape', 'pequeños' o null si no hay huevos. */
export function atacar(m) {
  if (!puedeAtacar(m)) return null;
  anotar(m);
  if (m.dias >= LISTO - 1e-9) { m.ataque = 'listo'; m.adelantado = true; m.escape = true; anotar(m); return 'escape'; }
  m.ataque = 'joven'; m.mordidos = true; return 'pequeños';
}
export function respira(animal, e) {
  if (animal === 'mariposa') return 'tráqueas';
  if (e.i <= 1 || (e.i === 2 && e.p < .5)) return 'branquias';
  return 'pulmones y piel';
}
/** Fracción de la puesta que sigue viva (ilustrativo: en la naturaleza sobreviven muchas menos). */
export function vivos(m) {
  let v = calor(m.T);
  if (m.animal === 'rana' && etapa(m).i > 0) v *= aguaLimpia(m.agua);
  if (m.ataque === 'listo') v *= SOBREVIVE_LISTO; if (m.mordidos) v *= SOBREVIVE_JOVEN;
  return Math.round(v * 100) / 100;
}
export const completo = m => { const C = CICLOS[m.animal]; return etapa(m).i === C.etapas.length - 1 && C.etapas.every(e => m.vistos.includes(e[1])) && vivos(m) > 0; };

export function estado(m) {
  const e = etapa(m);
  return { animal: m.animal, escape: m.escape, dias: Math.round(diasReales(m.animal, m.dias, m.T) * 10) / 10, avance: m.dias, etapa: e.etapa, respira: respira(m.animal, e), vivos: vivos(m), T: m.T, agua: m.agua, completo: completo(m), ataque: m.ataque };
}
