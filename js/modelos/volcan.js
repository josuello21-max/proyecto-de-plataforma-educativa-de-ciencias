// Por qué unos volcanes derraman lava y otros explotan. Modelo cualitativo y declarado:
// más sílice ⇒ magma más viscoso ⇒ el gas queda atrapado ⇒ la presión lo rompe en ceniza.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const INICIAL = Object.freeze({ gas: .45, silice: 50, presion: .6 });
export const PRESION_MINIMA = .15; // con menos presión el magma no llega a salir
export const UMBRAL = .25;         // gas atrapado a partir del cual la erupción es explosiva

/** Viscosidad relativa a un basalto con 50 % de sílice (escala logarítmica: ×100 cada 10 %). */
export const viscosidad = silice => 10 ** ((silice - 50) * .2);

export const magma = silice => silice < 53 ? 'basalto' : silice < 64 ? 'andesita' : 'riolita';

/** Fracción (0–1) del gas que no logra escapar antes de llegar a la superficie. */
export const atrapado = (gas, silice) => gas * lim((silice - 48) / 20, 0, 1);

/** Índice de explosividad aproximado según la altura de la columna (km). */
export const veiDe = (tipo, km) => tipo === 'efusiva' ? (km < .1 ? 0 : 1) : km < 5 ? 2 : km < 12 ? 3 : km < 20 ? 4 : km < 27 ? 5 : 6;

export function erupcion({ gas, silice, presion }) {
  const carga = atrapado(gas, silice) * (.6 + .4 * presion), tipo = carga >= UMBRAL ? 'explosiva' : 'efusiva';
  const fuerza = tipo === 'explosiva' ? lim((carga - UMBRAL) / (1 - UMBRAL - .1), 0, 1) : lim(gas * presion, 0, 1);
  const altura = tipo === 'explosiva' ? 2 + 28 * fuerza : .05 + .95 * fuerza; // km de columna o de fuente de lava
  return { tipo, altura, vei: veiDe(tipo, altura), fuerza, carga, viscosidad: viscosidad(silice), magma: magma(silice), puede: presion >= PRESION_MINIMA };
}

export const inicial = () => ({ ...INICIAL, erupciones: 0, erupciono: false });

/** Intenta una erupción: solo ocurre si hay presión suficiente. */
export function erupcionar(e) {
  const r = erupcion(e); if (!r.puede) return { ok: false, motivo: 'Falta presión: el magma sigue en la cámara. Sube la presión.' };
  e.erupciones++; e.erupciono = true; return { ok: true, ...r };
}
