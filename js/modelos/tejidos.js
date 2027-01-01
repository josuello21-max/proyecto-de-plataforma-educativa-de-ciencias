// Microscopio óptico escolar: campo visible, foco y los cuatro tejidos básicos del cuerpo humano.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const OCULAR = 10, NUMERO_CAMPO = 18; // ocular 10× con número de campo 18 mm
export const OBJETIVOS = [4, 10, 40, 100];

export const TEJIDOS = {
  epitelial: { nombre: 'Epitelial', muestra: 'Epitelio plano estratificado (piel húmeda: interior de la mejilla)', funcion: 'Cubre y protege superficies; sus células se renuevan desde la capa basal.', clave: 'Células muy juntas, en capas, sobre una membrana basal.' },
  conectivo: { nombre: 'Conectivo', muestra: 'Tejido conectivo de la dermis', funcion: 'Une, sostiene y nutre: fibroblastos que fabrican colágeno.', clave: 'Pocas células y mucha matriz con fibras.' },
  muscular: { nombre: 'Muscular', muestra: 'Músculo esquelético en corte a lo largo', funcion: 'Se contrae y produce movimiento.', clave: 'Fibras largas con bandas y núcleos en la orilla.' },
  nervioso: { nombre: 'Nervioso', muestra: 'Sustancia gris de la médula espinal', funcion: 'Recibe, procesa y transmite señales: neuronas apoyadas por la glía.', clave: 'Neuronas grandes con prolongaciones y muchos núcleos pequeños de glía.' }
};
export const ORDEN = Object.keys(TEJIDOS);

/** Diámetro del campo visible en µm ≈ 18 mm / aumento total (aproximación escolar). */
export const campo = aumento => NUMERO_CAMPO * 1000 / aumento;
/** Aumento total = ocular × objetivo; se usa el objetivo más cercano para el revólver. */
export const objetivo = aumento => OBJETIVOS.reduce((m, o) => Math.abs(Math.log(o * OCULAR / aumento)) < Math.abs(Math.log(m * OCULAR / aumento)) ? o : m, OBJETIVOS[0]);

/** Posición del tornillo (0–1) donde la muestra queda nítida; cambia un poco con el aumento. */
export const focoCorrecto = aumento => lim(.5 + .14 * Math.log10(aumento / 100), 0, 1);
/** Margen de enfoque (profundidad de campo): se hace más estrecho al aumentar. */
export const tolerancia = aumento => .07 * Math.sqrt(100 / aumento);
export const nitido = (aumento, enfoque) => Math.abs(enfoque - focoCorrecto(aumento)) <= tolerancia(aumento) + 1e-9;
/** Radio de desenfoque como fracción del diámetro del campo. */
export const desenfoque = (aumento, enfoque) => lim((Math.abs(enfoque - focoCorrecto(aumento)) / tolerancia(aumento) - .6) * .008, 0, .06);
/** Barra de escala: el número «redondo» más grande que ocupa menos de un tercio del campo. */
export function barra(aumento) { const c = campo(aumento) / 3; return [500, 200, 100, 50, 20, 10, 5, 2, 1].find(v => v <= c) ?? 1; }
