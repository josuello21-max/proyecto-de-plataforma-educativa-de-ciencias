// Balance de agua de una cuenca (del mar Caribe a la cordillera) y el viaje de una gota. Sin three.js.
// Unidades: mm de agua repartidos sobre la cuenca. Nada se crea ni se destruye: solo cambia de sitio.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const UMBRAL_LLUVIA = 12;     // mm condensados para que empiece a llover solo
export const MIN_LLOVER = 3;         // mm mínimos en la nube para poder llover
export const LAGO_LLENO = 120;       // mm: nivel 1 del lago
export const ACUIFERO_LLENO = 150;   // mm
export const DIAS_POR_SEGUNDO = .5;

/** Evaporación del mar (mm/día): más sol y más viento evaporan más. */
export const evaporacion = (calor, viento) => (1.5 + 5.5 * calor) * (1 + .35 * Math.abs(viento));
/** Reparto de la lluvia que cae en tierra: infiltra, queda en las hojas (vuelve al aire) o escurre. Suma 1. */
export const reparto = bosque => ({ infiltracion: .15 + .5 * bosque, intercepcion: .05 + .1 * bosque, escorrentia: .8 - .6 * bosque });
/** Fracción de la lluvia que cae tierra adentro según el viento (1 = desde el mar hacia la cordillera). */
export const sobreTierra = viento => lim(.55 + .6 * viento, 0, 1);
/** Turbidez del río (0 clara, 1 muy lodosa): sin árboles la lluvia arranca suelo. */
export const turbidez = (bosque, lloviendo) => .05 + .87 * Math.pow(1 - bosque, 1.3) * (lloviendo ? 1 : .45);

export const inicial = () => ({ mar: 1000, vapor: 4, nube: 5, rio: 1, acuifero: 55, lago: 60, lloviendo: false, lluvia: 0, turbidez: .2 });
export const total = s => s.mar + s.vapor + s.nube + s.rio + s.acuifero + s.lago;

/** Fuerza un aguacero. Devuelve false si todavía no hay suficiente agua condensada. */
export function llover(s) {
  if (s.nube < MIN_LLOVER) return false;
  if (!s.lloviendo) { s.lloviendo = true; s.lluvia = 0; }
  return true;
}
const parte = (x, k, dt) => x * (1 - Math.exp(-k * dt));
/** Avanza `dt` días. p = { calor, viento, bosque }. */
export function paso(s, p, dt) {
  const E = Math.min(s.mar, evaporacion(p.calor, p.viento) * dt); s.mar -= E; s.vapor += E;
  const C = parte(s.vapor, 1.2, dt); s.vapor -= C; s.nube += C;
  if (!s.lloviendo && s.nube >= UMBRAL_LLUVIA) { s.lloviendo = true; s.lluvia = 0; }
  if (s.lloviendo) {
    const L = Math.min(s.nube, (14 + s.nube * .5) * dt), enTierra = L * sobreTierra(p.viento), r = reparto(p.bosque);
    s.nube -= L; s.mar += L - enTierra; s.acuifero += enTierra * r.infiltracion; s.vapor += enTierra * r.intercepcion; s.rio += enTierra * r.escorrentia; s.lluvia += enTierra;
    if (s.nube < 1) s.lloviendo = false;
  }
  const q = parte(s.rio, .9, dt); s.rio -= q; s.lago += q;
  const base = parte(s.acuifero, .03, dt), alMar = parte(s.acuifero, .008, dt); s.acuifero -= base + alMar; s.lago += base; s.mar += alMar;
  let sale = parte(s.lago, .04, dt); s.lago -= sale; if (s.lago > LAGO_LLENO) { sale += s.lago - LAGO_LLENO; s.lago = LAGO_LLENO; } s.mar += sale;
  s.turbidez += (turbidez(p.bosque, s.lloviendo) - s.turbidez) * (1 - Math.exp(-dt * 1.6));
  return s;
}
export const nivelLago = s => lim(s.lago / LAGO_LLENO, 0, 1);

// ——— La gota protagonista ———
export const gota = () => ({ etapa: 'mar', t: 0, vueltas: 0 });
/** Segundos que dura cada tramo (la nube dura hasta que llueve). */
export const duracion = (etapa, p) => ({ mar: 12 - 9 * p.calor, vapor: 5, nube: 2, lluvia: 2.5, 'río': 12, subsuelo: 16 })[etapa];
const ir = (g, e) => { if (e === 'mar') g.vueltas++; g.etapa = e; g.t = 0; };
/** Avanza la gota `dt` segundos. `azar` decide dónde cae. Devuelve true si cambió de etapa. */
export function pasoGota(g, s, p, dt, azar) {
  const antes = g.etapa; g.t += dt;
  if (g.t < duracion(g.etapa, p)) return false;
  if (g.etapa === 'mar') ir(g, 'vapor');
  else if (g.etapa === 'vapor') ir(g, 'nube');
  else if (g.etapa === 'nube') { if (s.lloviendo) ir(g, 'lluvia'); }
  else if (g.etapa === 'lluvia') { const r = reparto(p.bosque); ir(g, azar() >= sobreTierra(p.viento) ? 'mar' : azar() < r.infiltracion / (r.infiltracion + r.escorrentia) ? 'subsuelo' : 'río'); }
  else ir(g, 'mar');
  return g.etapa !== antes;
}
