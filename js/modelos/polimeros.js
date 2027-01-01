// Polímeros escolares: masa molar según el monómero, temperaturas características aproximadas, entrecruzamiento y respuesta al estirar.
export const ATOMOS = { C: 12.011, H: 1.008, O: 15.999, Cl: 35.45 };
export const N_MIN = 2, N_MAX = 60;
export const ENTRE_MIN = .15, ENTRE_DURO = .7;
// Tg y Tf (a la que fluye o funde) aproximadas de cadenas largas, en °C
export const MONOMEROS = {
  'etileno': { n: 'Etileno', formula: 'CH₂=CH₂', polimero: 'Polietileno (PE)', sigla: 'PE', rep: '–CH₂–CH₂–', unidad: { C: 2, H: 4 }, extra: {}, Tg: -110, Tf: 130, objeto: 'Botella', adicion: true },
  'cloruro de vinilo': { n: 'Cloruro de vinilo', formula: 'CH₂=CHCl', polimero: 'Policloruro de vinilo (PVC)', sigla: 'PVC', rep: '–CH₂–CHCl–', unidad: { C: 2, H: 3, Cl: 1 }, extra: {}, Tg: 80, Tf: 180, objeto: 'Tubería', adicion: true },
  'estireno': { n: 'Estireno', formula: 'CH₂=CH–C₆H₅', polimero: 'Poliestireno (PS)', sigla: 'PS', rep: '–CH₂–CH(C₆H₅)–', unidad: { C: 8, H: 8 }, extra: {}, Tg: 100, Tf: 170, objeto: 'Vaso desechable', adicion: true },
  'ácido láctico': { n: 'Ácido láctico', formula: 'CH₃–CH(OH)–COOH', polimero: 'Ácido poliláctico (PLA)', sigla: 'PLA', rep: '–O–CH(CH₃)–CO–', unidad: { C: 3, H: 4, O: 2 }, extra: { H: 2, O: 1 }, Tg: 60, Tf: 165, objeto: 'Vaso compostable', adicion: false }
};
export const masaDe = f => Object.entries(f).reduce((s, [a, k]) => s + ATOMOS[a] * k, 0);
export const masaUnidad = m => masaDe(MONOMEROS[m].unidad);
export const masaMonomero = m => masaUnidad(m) + (MONOMEROS[m].adicion ? 0 : masaDe(MONOMEROS[m].extra));
/** Masa molar (g/mol) de una cadena de n unidades. En la condensación se suma el agua de los extremos una vez. */
export const masa = (m, n) => n * masaUnidad(m) + masaDe(MONOMEROS[m].extra);
/** Temperatura de transición vítrea: baja en cadenas cortas y sube al entrecruzar. */
export const tg = (m, n, x = 0) => MONOMEROS[m].Tg - 150 / n + 50 * x;
/** Temperatura a la que la cadena sin entrecruzar funde o fluye. */
export const tf = (m, n) => Math.max(tg(m, n) + 20, MONOMEROS[m].Tf - 260 / n);
export function estadoFisico(m, n, x, T) {
  if (T < tg(m, n, x)) return 'rígido';
  return x < ENTRE_MIN && T >= tf(m, n) ? 'fundido' : 'flexible';
}
export const elastico = (m, n, x, T) => x >= ENTRE_MIN && x <= ENTRE_DURO && T >= tg(m, n, x);
export const biodegradable = (m, x = 0) => m === 'ácido láctico' && x < .5;
/** Respuesta al estirar s (0–1): alargamiento visible, deformación que queda al soltar y si se rompe. */
export function estiramiento(m, n, x, T, s) {
  const e = estadoFisico(m, n, x, T);
  if (e === 'rígido') return { largo: s * .05, queda: 0, rota: s > .5 };
  if (e === 'fundido') return { largo: s * 1.3, queda: s * 1.3, rota: false };
  if (elastico(m, n, x, T)) return { largo: s * .85, queda: 0, rota: false };
  if (x > ENTRE_DURO) return { largo: s * .12, queda: 0, rota: s > .8 };
  return { largo: s * .6, queda: s * .4, rota: false };
}
/** Rigidez relativa (0–1) para la gráfica: baja en la transición vítrea y, sin entrecruces, se hunde al fundir. */
export function rigidez(m, n, x, T) {
  const s = (a, b) => { const t = Math.min(1, Math.max(0, (T - a) / (b - a))); return t * t * (3 - 2 * t); };
  const Tg = tg(m, n, x), meseta = .34 + .22 * x;
  let v = 1 - (1 - meseta) * s(Tg - 12, Tg + 12);
  if (x < ENTRE_MIN) v -= (v - .04) * s(tf(m, n) - 12, tf(m, n) + 12);
  return v;
}

const al = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const ESLABONES = 240, PASO = .17;
const MEDIA = [1.05, .85, .85]; // semilados de la muestra
/** Muestra de material: cadenas como caminatas al azar (se enredan) y entrecruces entre eslabones cercanos.
 *  `moleculas` es el número de moléculas separadas que quedan. */
export function muestra(n, x, semilla = 7) {
  const R = al(semilla), nc = Math.max(4, Math.round(ESLABONES / n)), pos = [], cadena = [];
  for (let c = 0; c < nc; c++) {
    let p = MEDIA.map(h => (R() - .5) * 1.7 * h), d = [R() - .5, R() - .5, R() - .5];
    for (let i = 0; i < n; i++) {
      pos.push([...p]); cadena.push(c);
      d = d.map(v => v * .75 + (R() - .5) * .9); const l = Math.hypot(...d) || 1;
      d = d.map(v => v / l);
      p = p.map((v, k) => { let q = v + d[k] * PASO; if (Math.abs(q) > MEDIA[k]) { d[k] = -d[k]; q = v + d[k] * PASO; } return q; });
    }
  }
  const cand = [];
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
    if (cadena[i] === cadena[j] && j - i < 8) continue;
    if (Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1], pos[i][2] - pos[j][2]) < .34) cand.push([i, j, R()]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const quiere = Math.round(x * Math.min(110, cand.length)), usado = new Set(), enlaces = [];
  for (const [i, j] of cand) { if (enlaces.length >= quiere) break; if (usado.has(i) || usado.has(j)) continue; usado.add(i); usado.add(j); enlaces.push([i, j]); }
  const padre = Array.from({ length: nc }, (_, i) => i), raiz = i => padre[i] === i ? i : (padre[i] = raiz(padre[i]));
  for (const [i, j] of enlaces) padre[raiz(cadena[i])] = raiz(cadena[j]);
  return { pos, cadena, nCadenas: nc, enlaces, moleculas: new Set(padre.map((_, i) => raiz(i))).size };
}
