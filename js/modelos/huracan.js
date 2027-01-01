// Formación e intensidad de un ciclón tropical. Modelo simplificado y declarado:
// requiere mar cálido (≥ 26.5 °C), giro de Coriolis (latitud ≥ 5°) y poca cizalla del viento.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const TMAR_MIN = 26.5, LAT_MIN = 5, CIZALLA_MAX = .5;
export const INICIAL = Object.freeze({ tmar: 29, lat: 15, cizalla: .2, dias: 5 });

/** Escala Saffir-Simpson (viento sostenido en km/h). */
export const categoria = v => v < 119 ? 0 : v < 154 ? 1 : v < 178 ? 2 : v < 209 ? 3 : v < 252 ? 4 : 5;

/** Relación viento–presión de Atkinson y Holliday, en hPa. */
export const presionDe = v => Math.round(1010 - (Math.max(0, v) / 1.852 / 6.7) ** (1 / .644));

/** Lo que impide que se forme, o '' si las condiciones alcanzan. */
export const motivoDe = ({ tmar, lat, cizalla }) => tmar < TMAR_MIN - 1e-9 ? 'agua fría' : lat < LAT_MIN ? 'sin giro' : cizalla > CIZALLA_MAX + 1e-9 ? 'cizalla' : '';

/** Viento máximo que el ambiente permite alcanzar (km/h). */
export function potencial({ tmar, lat, cizalla }) {
  const giro = .8 + .2 * lim((lat - LAT_MIN) / 7, 0, 1), alto = 1 - .25 * lim((lat - 28) / 12, 0, 1);
  return (95 + 36 * Math.max(0, tmar - TMAR_MIN)) * (1 - .7 * cizalla) * giro * alto;
}

export function ciclon(val) {
  const motivo = motivoDe(val), { dias } = val;
  // sin las condiciones queda un grupo de tormentas que no se organiza
  const viento = motivo ? 45 - 2 * dias : 35 + Math.max(0, potencial(val) - 35) * (1 - Math.exp(-((dias / 3) ** 2)));
  const cat = motivo ? 0 : categoria(viento), forma = !motivo && viento >= 63; // 63 km/h: tormenta tropical con nombre
  return { viento, presion: presionDe(viento), categoria: cat, forma, ojo: !motivo && viento >= 119 ? Math.round(lim(65 - (viento - 119) * .25, 20, 65)) : 0, motivo };
}
export const inicial = () => ({ ...INICIAL });
export const etapa = c => c.categoria ? 'huracán' : c.forma ? 'tormenta tropical' : c.motivo ? 'nubes sin organizar' : 'depresión tropical';
