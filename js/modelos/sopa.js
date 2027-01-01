// Origen de la vida: modelos escolares (ilustrativos) del experimento de Miller–Urey, de los poros de una
// fuente hidrotermal alcalina y de vesículas de ácidos grasos. Cómo surgió la vida sigue siendo un problema abierto.
export const TOPE_AA = 14;   // tipos de aminoácidos hallados en 2008 en muestras guardadas del montaje de Miller
export const DIAS_MAX = 14;
export const UMBRAL = .3;    // concentración de ácidos grasos (0–1 relativa) a partir de la cual hay vesículas
export const CRECE = .55;    // con este exceso las vesículas reciben grasas nuevas y crecen
export const AGITA = .2;     // calor mínimo para que las corrientes partan una vesícula alargada
export const ROMPE = .8;     // demasiado calor deshace las membranas
export const MAXV = 16;

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** 0 = el agua no hierve (los gases no llegan al agua); 1 = circulación completa. */
export const ebullicion = calor => suave(.15, .5, calor);
const saturar = (d, tau) => (1 - Math.exp(-d / tau)) / (1 - Math.exp(-DIAS_MAX / tau));

/** Producto acumulado en el matraz (0–1): necesita chispas (energía), agua que circule y días. */
export function concentracion({ chispa, calor, dias }) {
  if (!chispa) return 0;
  const e = ebullicion(calor); return e <= 0 || dias <= 0 ? 0 : lim(saturar(dias * e, 5), 0, 1);
}
/** Oscurecimiento del caldo (0–1): se nota antes de que haya muchos aminoácidos. */
export const color = s => concentracion(s) ** .7;
/** Tipos distintos de aminoácidos detectables con análisis modernos. */
export const aminoacidos = s => { const c = concentracion(s); return c <= 0 ? 0 : Math.min(TOPE_AA, Math.floor(TOPE_AA * c + 1e-6)); };
/** Los que se habrían distinguido con la cromatografía en papel de 1953 (hasta 5). */
export const vistos1953 = s => Math.min(5, Math.floor(concentracion(s) * 6.5));
/** Los cinco primeros son los que Miller informó en 1953. */
export const NOMBRES = ['glicina', 'α-alanina', 'β-alanina', 'ácido aspártico', 'ácido α-aminobutírico'];

/** Concentración dentro de los poros de la chimenea (0–1): el gradiente de temperatura acumula moléculas. */
export function concentracionPoros({ calor, dias }) {
  if (calor <= 0 || dias <= 0) return 0;
  return lim(Math.exp(-(((calor - .6) / .28) ** 2)) * suave(0, .15, calor) * saturar(dias, 4), 0, 1);
}

// ——— Vesículas ———
export const protocelulas = () => ({ ves: [], divisiones: 0, sig: 0 });
export const hayMembranas = (grasas, calor) => grasas >= UMBRAL - 1e-9 && calor <= ROMPE + 1e-9;
export const inicial = (grasas, calor) => hayMembranas(grasas, calor) ? 2 + Math.round((grasas - UMBRAL) * 8) : 0;
export const creciendo = (grasas, calor) => hayMembranas(grasas, calor) && grasas >= CRECE - 1e-9;
/** Área ganada por segundo (en áreas iniciales); muy acelerado respecto a un laboratorio real. */
export const ritmo = grasas => Math.max(0, grasas - .45) * .45;

/** Las vesículas se arman (o se deshacen) enseguida al cambiar la concentración o el calor. */
export function ajustar(P, { grasas, calor }) {
  if (!hayMembranas(grasas, calor)) { P.ves.length = 0; return P; }
  while (P.ves.length < inicial(grasas, calor)) P.ves.push({ id: P.sig++, a: 1, madre: null });
  return P;
}
/** Avanza dt segundos. `a` es el área: a los 2 la vesícula puede partirse en dos de área 1. */
export function paso(P, dt, { grasas, calor }) {
  ajustar(P, { grasas, calor }); if (!creciendo(grasas, calor)) return [];
  const nuevas = [], agita = calor >= AGITA;
  for (const v of P.ves) {
    const tope = agita ? 2 : 3; // sin corrientes se queda como un filamento largo
    if (v.a < tope) v.a = Math.min(tope, v.a + ritmo(grasas) * dt * (1 + .18 * Math.sin(v.id * 2.4)));
    if (agita && v.a >= 2 && P.ves.length + nuevas.length < MAXV) {
      // un filamento largo puede dar varios fragmentos, uno por paso
      v.a = Math.max(1, v.a / 2); P.divisiones++; nuevas.push({ id: P.sig++, a: v.a, madre: v.id });
    }
  }
  P.ves.push(...nuevas); return nuevas;
}
