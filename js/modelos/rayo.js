// Electrostática de la tormenta y ley de Coulomb. Sin three.js.
export const K = 8.99e9;            // N·m²/C²
export const V_SONIDO = 343;        // m/s
/** Campo umbral efectivo de descarga junto al suelo (V/m). Valor didáctico; el real varía con la punta, la humedad y el terreno. */
export const E_UMBRAL = 20e3;
export const E_UMBRAL_PUNTA = 16e3; // con pararrayos: la punta concentra el campo y la descarga empieza antes

/** Campo en el suelo bajo una carga puntual Q (C) a h metros, con su carga imagen: E = 2kQ/h². */
export const campoSuelo = (Q, h) => 2 * K * Math.abs(Q) / (h * h);
export const umbral = pararrayos => pararrayos ? E_UMBRAL_PUNTA : E_UMBRAL;
/** Carga (C) a la que la nube, a h metros, produce el campo umbral. */
export const cargaCritica = (h, pararrayos = false) => umbral(pararrayos) * h * h / (2 * K);
export const descarga = (Q, h, pararrayos = false) => Q > 0 && campoSuelo(Q, h) >= umbral(pararrayos) * (1 - 1e-9);

/** Segundos que tarda el trueno en recorrer d metros (la luz llega prácticamente al instante). */
export const retardo = d => d / V_SONIDO;

/** Fuerza entre dos cargas puntuales (N). Positiva = repulsión, negativa = atracción. */
export const coulomb = (q1, q2, r) => K * q1 * q2 / (r * r);

/** Campo eléctrico (V/m) en (x, y) de cargas puntuales [{q, x, y}]. Escribe en `s` para no crear objetos. */
export function campoEn(cargas, x, y, s = [0, 0]) {
  s[0] = s[1] = 0;
  for (const c of cargas) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy, f = K * c.q / (r2 * Math.sqrt(r2) || 1); s[0] += f * dx; s[1] += f * dy; }
  return s;
}

// ——— La nube: se carga poco a poco y se descarga ———
export const nube = () => ({ Q: 0, espera: 1.5, rayos: 0, enPararrayos: 0 });
/** Avanza la carga de la nube hacia `meta` (C); devuelve true cuando salta un rayo. */
export function cargar(s, { meta, h, pararrayos }, dt) {
  const ritmo = Math.max(2, meta / 5);
  s.Q = s.Q < meta ? Math.min(meta, s.Q + ritmo * dt) : Math.max(meta, s.Q - 4 * ritmo * dt);
  s.espera = Math.max(0, s.espera - dt);
  const Qc = cargaCritica(h, pararrayos);
  if (s.espera > 0 || meta < Qc || s.Q < Qc) { s.Q = Math.min(s.Q, Math.max(Qc, 0) * 1.05 + (meta < Qc ? meta : 0)); return false; }
  s.Q = Qc * .15; s.espera = 4; s.rayos++; if (pararrayos) s.enPararrayos++;
  return true;
}
