import test from 'node:test'; import assert from 'node:assert/strict';
import * as H from '../js/modelos/herencia.js';
const azar = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('Aa × Aa → 1/4 recesivos; AA × aa → ninguno; Aa × aa → la mitad', () => {
  assert.equal(H.probabilidad('Aa', 'Aa'), .25); assert.equal(H.probabilidad('AA', 'aa'), 0); assert.equal(H.probabilidad('Aa', 'aa'), .5); assert.equal(H.probabilidad('aa', 'aa'), 1);
  assert.deepEqual(H.punnett('Aa', 'Aa').flat().map(c => c.genotipo).sort(), ['AA', 'Aa', 'Aa', 'aa']);
});
test('daltonismo: madre portadora × padre XY → mitad de los hijos y ninguna hija afectada', () => {
  assert.equal(H.probabilidad('Xx', 'XY', 'hijo'), .5); assert.equal(H.probabilidad('Xx', 'XY', 'hija'), 0); assert.equal(H.probabilidad('Xx', 'XY'), .25);
  assert.deepEqual(H.punnett('Xx', 'XY').flat().map(c => c.genotipo).sort(), ['XX', 'XY', 'Xx', 'xY']);
});
test('padre afectado y madre XX: hijas portadoras, hijos sin daltonismo', () => {
  const l = H.punnett('XX', 'xY').flat(); assert.ok(l.every(c => !c.afectado)); assert.ok(l.filter(c => c.sexo === 'hija').every(c => c.portador && c.genotipo === 'Xx'));
  assert.equal(H.probabilidad('xx', 'XY', 'hijo'), 1);
});
test('con muchos descendientes la proporción se acerca a la esperada', () => {
  const R = azar(7); let rec = 0; for (let i = 0; i < 20000; i++) if (H.cruzar('Aa', 'Aa', R).afectado) rec++;
  assert.ok(Math.abs(rec / 20000 - .25) < .01, String(rec / 20000));
});
test('mitosis: 2 células 2n idénticas en número; meiosis: 4 células n', () => {
  assert.deepEqual(H.conteo('mitosis', 1), { celulas: 2, cromosomas: 4, cromatidas: 1, juego: '2n' });
  assert.deepEqual(H.conteo('meiosis', 1), { celulas: 4, cromosomas: 2, cromatidas: 1, juego: 'n' });
  assert.deepEqual(H.conteo('meiosis', .5), { celulas: 2, cromosomas: 2, cromatidas: 2, juego: 'n' });
  // no se crea ni se pierde material: cromátidas totales = 8 en todas las fases
  for (const t of ['mitosis', 'meiosis']) for (let f = 0; f <= 1; f += .05) { const c = H.conteo(t, f); assert.equal(c.celulas * c.cromosomas * c.cromatidas, 8, `${t} ${f}`); }
});
test('nombres de las fases', () => { assert.equal(H.nombreFase('mitosis', 0), 'Interfase'); assert.equal(H.nombreFase('mitosis', .4), 'Metafase'); assert.equal(H.nombreFase('meiosis', .15), 'Profase I'); assert.equal(H.nombreFase('meiosis', 1), 'Telofase II'); });
