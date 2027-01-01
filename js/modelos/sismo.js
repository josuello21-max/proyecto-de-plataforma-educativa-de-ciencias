// Sismo, ondas, suelo y respuesta de un edificio (modelo escolar simplificado).
export const VP = 6, VS = 3.5; // km/s, corteza
export const SUELOS = { roca: { n: 'Roca', T: .3, extra: 0 }, relleno: { n: 'Relleno blando', T: 1, extra: 1 } };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const energia = M => 10 ** (1.5 * M + 4.8);
export const llegadaP = d => d / VP;
export const llegadaS = d => d / VS;
export const tPS = d => llegadaS(d) - llegadaP(d);
/** Intensidad de Mercalli modificada (I–XII): depende de la magnitud, la distancia y el suelo. */
export function intensidadReal(M, d, suelo) { return lim(1.5 * M - 3.5 * Math.log10(Math.hypot(d, 10)) + 3 + SUELOS[suelo].extra, 1, 12); }
export const intensidad = (M, d, suelo) => Math.round(intensidadReal(M, d, suelo));
export const periodo = pisos => .1 * pisos;
export const resonancia = (pisos, suelo) => Math.abs(periodo(pisos) / SUELOS[suelo].T - 1) <= .35;
export const amortiguamiento = refuerzo => refuerzo ? .2 : .1;
/** Factor de amplificación de un oscilador: r = periodo del edificio / periodo del suelo. */
export function amplificacion(pisos, suelo, refuerzo) {
  const r = periodo(pisos) / SUELOS[suelo].T, z = amortiguamiento(refuerzo);
  return 1 / Math.hypot(1 - r * r, 2 * z * r);
}
export function dano(M, d, suelo, pisos, refuerzo) {
  const A = lim(amplificacion(pisos, suelo, refuerzo), .5, 5);
  return suave(5.5, 11, intensidadReal(M, d, suelo) + 2.5 * Math.log10(A) - (refuerzo ? 1.8 : 0));
}
export const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const PERCIBE = ['', 'Casi nadie lo nota', 'Lo notan en pisos altos', 'Se mecen objetos colgados', 'Vibran ventanas', 'Caen objetos pequeños', 'Se mueven muebles', 'Daños en construcciones débiles', 'Daños considerables', 'Daños graves', 'Destrucción importante', 'Muy pocas obras quedan en pie', 'Destrucción casi total'];
