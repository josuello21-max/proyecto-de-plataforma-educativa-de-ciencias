// Gas ideal PV = nRT, rapidez molecular y sustentación de un globo de aire caliente.
export const R = .08206, RJ = 8.314, M_AIRE = .02897; // L·atm/(mol·K) · J/(mol·K) · kg/mol
export const T_AMB = 298, V_GLOBO = 2200, CARGA = 400, H_ATM = 8400; // K, m³, kg (tela, canasta y personas), m
export const RANGO = { T: [250, 450], P: [.2, 3], n: [.5, 3] };
export const volumen = (n, T, P) => n * R * T / P;
export const vrms = T => Math.sqrt(3 * RJ * T / M_AIRE);
export const densidadAire = (T, P) => P * 101325 * M_AIRE / (RJ * T); // kg/m³
/** Masa que puede sostener el globo: aire de fuera desplazado menos aire de dentro (kg). */
export const sustentacion = (T, P) => V_GLOBO * (densidadAire(T_AMB, P) - densidadAire(T, P));
export const flota = (T, P) => sustentacion(T, P) > CARGA;
/** Altura donde el aire ya es tan ligero que la sustentación iguala a la carga. */
export const alturaEquilibrio = (T, P) => flota(T, P) ? H_ATM * Math.log(sustentacion(T, P) / CARGA) : 0;
export const subir = (h, T, P, dt) => { const meta = alturaEquilibrio(T, P), k = meta > h ? 7 : 9; const y = h + (meta - h) * (1 - Math.exp(-dt / k)); return Math.abs(meta - y) < .5 ? meta : y; };

const lim = (x, [a, b]) => Math.min(b, Math.max(a, x));
export const inicial = () => { const T = 300, P = 1, n = 1.5; return { T, P, n, V: volumen(n, T, P) }; };
/**
 * Cambia una variable (T, P o n) y despeja la que queda libre.
 * fijar: 'nada' | 'T' | 'P' | 'V'. Devuelve { gas, motivo }: motivo '' | 'fijo' | 'limite'.
 */
export function cambiar(gas, id, valor, fijar = 'nada') {
  if (id === fijar) return { gas, motivo: 'fijo' };
  const g = { ...gas, [id]: lim(valor, RANGO[id]) };
  if (fijar !== 'V') { g.V = volumen(g.n, g.T, g.P); return { gas: g, motivo: '' }; }
  // volumen fijo: si cambia P se despeja T; si cambia T o n se despeja P
  const libre = id === 'P' ? 'T' : 'P', calc = libre === 'P' ? g.n * R * g.T / g.V : g.P * g.V / (g.n * R), v = lim(calc, RANGO[libre]);
  g[libre] = v;
  if (Math.abs(v - calc) < 1e-9) return { gas: g, motivo: '' };
  g[id] = id === 'P' ? g.n * R * g.T / g.V : id === 'T' ? g.P * g.V / (g.n * R) : g.P * g.V / (R * g.T);
  return { gas: g, motivo: 'limite' };
}
