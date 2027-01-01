// Red eléctrica de juguete: cuatro fuentes contra una demanda. Capacidades ilustrativas, no son datos del sistema nacional.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const MAX = { solar: 120, eolica: 120, hidro: 150, termica: 200 };   // MW instalados con el control al 100 %
export const V_MIN = 3, V_NOMINAL = 12, V_CORTE = 25;                     // m/s
export const DEMANDA_MIN = 60, DEMANDA_MAX = 360;                          // MW
export const CO2_POR_MWH = .7;                                             // t de CO₂ por MWh térmico (búnker o diésel, aprox.)
export const BARRIOS = 6;

/** Fracción de la potencia nominal de un aerogenerador: crece con v³ entre 3 y 12 m/s y se detiene a 25 m/s. */
export const curvaViento = v => v < V_MIN || v >= V_CORTE ? 0 : Math.min(1, (v / V_NOMINAL) ** 3);
/** Agua disponible para turbinar según la lluvia (el embalse guarda algo aun en verano seco). */
export const aguaDisponible = lluvia => .25 + .75 * lim(lluvia);

export function balance({ solar, eolica, hidro, termica, sol, viento, lluvia, demanda }) {
  const pSolar = MAX.solar * lim(solar) * lim(sol), pEolica = MAX.eolica * lim(eolica) * curvaViento(viento);
  const pHidro = MAX.hidro * lim(hidro) * aguaDisponible(lluvia), pTermica = MAX.termica * lim(termica);
  const generado = pSolar + pEolica + pHidro + pTermica, demandaMW = DEMANDA_MIN + (DEMANDA_MAX - DEMANDA_MIN) * lim(demanda);
  const cubierto = lim(generado / demandaMW);
  const renovable = generado > 0 ? 100 * (pSolar + pEolica + pHidro) / generado : 0;
  return { pSolar, pEolica, pHidro, pTermica, generado, demandaMW, cubierto, renovable, co2: pTermica * CO2_POR_MWH, encendida: generado >= demandaMW - .5, sobra: Math.max(0, generado - demandaMW), falta: Math.max(0, demandaMW - generado) };
}
/** Barrios encendidos (0–6, con fracción para el que está a medias). Con la demanda cubierta brillan todos. */
export const barriosEncendidos = b => b.encendida ? BARRIOS : b.cubierto * BARRIOS;
export const INICIAL = { solar: .5, eolica: .5, hidro: .5, termica: .3, sol: .45, viento: 8, lluvia: .5, demanda: .5 };
