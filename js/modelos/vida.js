const COD = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', B = 'UCAG';
export const AA = { F: 'Fenilalanina', L: 'Leucina', S: 'Serina', Y: 'Tirosina', '*': 'ALTO', C: 'Cisteína', W: 'Triptófano', P: 'Prolina', H: 'Histidina', Q: 'Glutamina', R: 'Arginina', I: 'Isoleucina', M: 'Metionina', T: 'Treonina', N: 'Asparagina', K: 'Lisina', V: 'Valina', A: 'Alanina', D: 'Ácido aspártico', E: 'Ácido glutámico', G: 'Glicina' };
export const COMP = { A: 'T', T: 'A', C: 'G', G: 'C' };
/** Inicio de la región codificante del gen humano HBB (beta-globina). */
export const HBB = 'ATGGTGCATCTGACTCCTGAGGAGAAGTCT';
export const arnm = adn => adn.replace(/T/g, 'U');
export const traducir = adn => { const r = arnm(adn); let s = ''; for (let i = 0; i + 2 < r.length; i += 3) { const a = COD[B.indexOf(r[i]) * 16 + B.indexOf(r[i + 1]) * 4 + B.indexOf(r[i + 2])]; s += a; if (a === '*') break; } return s; };
export function mutacion(orig, seq) { const a = traducir(orig), b = traducir(seq); if (orig === seq) return 'Sin mutación'; if (a === b) return 'Mutación silenciosa'; if (b.includes('*') && !a.includes('*')) return 'Mutación sin sentido (corta la proteína)'; return 'Mutación de sentido erróneo'; }

/** Cadena trófica de tres niveles con capacidad de carga (plantas, herbívoros y depredador con competencia interna). t en años. */
export function pasoBosque(s, { lluvia = 1, tala = 0, caza = 0 }, dt) {
  const K = Math.max(.02, 1.0 * (1 - tala)) * (0.35 + .65 * lluvia), { p, h, d } = s, c = 2.6 * p * h / (.9 + p), q = 1.6 * h * d;
  const dp = 1.9 * p * (1 - p / K) - c * 1.0, dh = .62 * c - q - .42 * h, dd = .5 * q - .12 * d - .35 * d * d - caza * d; s.p = Math.max(.004, p + dp * dt); s.h = Math.max(.0005, h + dh * dt); s.d = Math.max(.0002, d + dd * dt); return s;
}
/** Ciclo cardíaco: contracción (0–1) de aurículas y ventrículos, y ECG, según la fase 0–1. */
const g = (x, c, w) => { const d = ((x - c + .5) % 1 + 1) % 1 - .5; return Math.exp(-d * d / (2 * w * w)); };
export const latido = f => ({ a: g(f, .1, .045), v: f > .2 && f < .62 ? Math.sin((f - .2) / .42 * Math.PI) ** .8 : 0, ecg: .13 * g(f, .08, .022) - .12 * g(f, .178, .007) + 1.05 * g(f, .2, .0085) - .24 * g(f, .222, .008) + .27 * g(f, .48, .035) });
export const cardio = (act, tam = 0) => { const fc = 68 + 112 * act, vs = 70 + 38 * Math.min(1, act * 2) - 6 * act; return { fc, vs, gc: fc * vs / 1000 }; };

/** Ósmosis: volumen de equilibrio (Boyle–van 't Hoff): fracción no osmótica b. */
export const volumenOsmotico = (ext, int = 300, b = .4) => b + (1 - b) * int / ext;
