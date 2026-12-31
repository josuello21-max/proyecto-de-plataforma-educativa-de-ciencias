import test from 'node:test'; import assert from 'node:assert/strict';
import { molecula, PRESETS, motivo, nombreCadena, anguloEntre } from '../js/modelos/carbono.js';
const dist = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
const valencia = { C: 4, H: 1, O: 2 };
function revisar(M, t) {
  M.atomos.forEach((a, i) => { const v = M.enlaces.filter(e => e[0] === i || e[1] === i).reduce((s, e) => s + e[2], 0); assert.equal(v, M.clave === 'benceno' && a.e === 'C' ? 3 : valencia[a.e], `${t}: valencia de ${a.id}`); });
  M.atomos.forEach((a, i) => M.atomos.slice(i + 1).forEach(b => assert.ok(dist(a, b) > .9, `${t}: ${a.id} y ${b.id} encimados ${dist(a, b)}`)));
  for (const [i, j] of M.enlaces) { const d = dist(M.atomos[i], M.atomos[j]); assert.ok(d > .9 && d < 1.62, `${t}: enlace ${M.atomos[i].id}-${M.atomos[j].id} ${d}`); }
  assert.equal(new Set(M.atomos.map(a => a.id)).size, M.atomos.length, t + ': ids repetidos');
}
test('las 13 moléculas tienen fórmula, valencias y distancias correctas', () => {
  const F = { metano: 'CH₄', etano: 'C₂H₆', eteno: 'C₂H₄', etino: 'C₂H₂', propano: 'C₃H₈', butano: 'C₄H₁₀', isobutano: 'C₄H₁₀', ciclohexano: 'C₆H₁₂', benceno: 'C₆H₆', etanol: 'C₂H₆O', acetico: 'C₂H₄O₂', acetona: 'C₃H₆O', glucosa: 'C₆H₁₂O₆' };
  for (const k in PRESETS) { const M = molecula(k); assert.equal(M.formula, F[k], k); assert.equal(M.clave, k); revisar(M, k); }
});
test('fórmulas generales CnH2n+2, CnH2n y CnH2n−2, de 1 a 10', () => {
  for (let n = 1; n <= 10; n++) for (const [enlace, d] of [[1, 2], [2, 0], [3, -2]]) {
    if (motivo(n, enlace, 'ninguno')) continue;
    const M = molecula({ n, enlace }); assert.equal(M.C, n); assert.equal(M.H, 2 * n + d, `${n} ${enlace}`); revisar(M, `${n}/${enlace}`);
    assert.equal(typeof M.Teb, 'number');
  }
});
test('cadenas con grupo funcional', () => {
  for (let n = 1; n <= 10; n++) for (const enlace of [1, 2, 3]) for (const grupo of ['OH', 'COOH']) {
    if (motivo(n, enlace, grupo)) continue;
    const M = molecula({ n, enlace, grupo }); revisar(M, `${n}/${enlace}/${grupo}`); assert.equal(M.C, n);
    assert.equal(M.O, grupo === 'OH' ? 1 : 2);
  }
  assert.ok(motivo(2, 2, 'OH')); assert.ok(motivo(1, 2, 'ninguno')); assert.ok(motivo(11, 1, 'ninguno'));
});
test('nombres IUPAC', () => {
  assert.equal(nombreCadena(1, 1, 'ninguno'), 'metano'); assert.equal(nombreCadena(3, 2, 'ninguno'), 'propeno'); assert.equal(nombreCadena(4, 2, 'ninguno'), 'but-1-eno'); assert.equal(nombreCadena(10, 3, 'ninguno'), 'dec-1-ino');
  assert.equal(nombreCadena(2, 1, 'OH'), 'etanol'); assert.equal(nombreCadena(3, 1, 'OH'), 'propan-1-ol'); assert.equal(nombreCadena(3, 2, 'OH'), 'prop-2-en-1-ol'); assert.equal(nombreCadena(1, 1, 'COOH'), 'ácido metanoico'); assert.equal(nombreCadena(4, 2, 'COOH'), 'ácido but-3-enoico');
  assert.equal(molecula({ n: 3, grupo: 'OH' }).corta, 'CH₃–CH₂–CH₂OH'); assert.equal(molecula('eteno').corta, 'CH₂=CH₂'); assert.equal(molecula('acetico').corta, 'CH₃–COOH');
});
test('puntos de ebullición reales', () => {
  const T = { metano: -161.5, etano: -88.6, propano: -42.1, butano: -.5, isobutano: -11.7, etanol: 78.4, acetico: 118, acetona: 56 };
  for (const [k, v] of Object.entries(T)) assert.equal(molecula(k).Teb, v, k);
  [36.1, 68.7, 98.4, 125.6, 150.8, 174.1].forEach((v, i) => assert.equal(molecula({ n: i + 5 }).Teb, v));
  assert.equal(molecula('glucosa').Teb, null);
});
test('ángulos e hibridación', () => {
  const m = molecula('metano'); assert.ok(Math.abs(anguloEntre(m, 1, 0, 2) - 109.47) < .1); assert.equal(m.hibridacion, 'sp3');
  const e = molecula('eteno'); assert.equal(e.hibridacion, 'sp2'); assert.ok(Math.abs(anguloEntre(e, 1, 0, 2) - 120) < .1); assert.ok(e.atomos.every(a => Math.abs(a.p[2]) < 1e-9), 'plano');
  const a = molecula('etino'); assert.equal(a.angulo, 180); assert.ok(a.atomos.every(x => Math.abs(x.p[1]) < 1e-9 && Math.abs(x.p[2]) < 1e-9), 'lineal');
  const p = molecula('propano'), c = p.atomos.map((x, i) => x.e === 'C' ? i : -1).filter(i => i >= 0); assert.ok(Math.abs(anguloEntre(p, c[0], c[1], c[2]) - 109.47) < .1);
  assert.equal(molecula('benceno').insaturacion, 4); assert.equal(molecula('acetico').insaturacion, 1); assert.equal(molecula('etino').insaturacion, 2); assert.equal(molecula('ciclohexano').insaturacion, 1);
});
