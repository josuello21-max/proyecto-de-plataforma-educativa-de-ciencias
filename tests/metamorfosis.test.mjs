import test from 'node:test'; import assert from 'node:assert/strict';
import { CICLOS, inicial, ajustar, atacar, estado, etapaDe, diasReales, ritmo, calor, FIN_HUEVO, LISTO } from '../js/modelos/metamorfosis.js';

const con = (...p) => { const m = inicial(); for (const [k, v] of p) ajustar(m, k, v); return m; };
const CLAVES = ['animal', 'escape', 'dias', 'avance', 'etapa', 'respira', 'vivos', 'T', 'agua', 'completo'];

test('estado trae las claves pedidas', () => { const s = estado(inicial()); for (const k of CLAVES) assert.ok(k in s, k); });
test('las etapas van en orden y cubren el ciclo', () => {
  assert.deepEqual(CICLOS.rana.etapas.map(e => e[1]), ['huevo', 'renacuajo', 'renacuajo con patas', 'ranita', 'rana adulta']);
  assert.deepEqual(CICLOS.mariposa.etapas.map(e => e[1]), ['huevo', 'oruga', 'crisálida', 'mariposa']);
  for (const [a, c] of Object.entries(CICLOS)) { c.etapas.forEach((e, i) => { assert.equal(etapaDe(a, e[0]).etapa, e[1]); if (i) { assert.ok(e[0] > c.etapas[i - 1][0]); assert.ok(e[2] > c.etapas[i - 1][2]); } }); assert.equal(etapaDe(a, 1).p, 1); }
});
test('el renacuajo dura un mes o más y el calor acelera solo dentro de un intervalo', () => {
  const e = CICLOS.rana.etapas; assert.ok(e[2][2] - e[1][2] >= 30);
  assert.ok(diasReales('rana', .5, 30) < diasReales('rana', .5, 25)); assert.ok(diasReales('rana', .5, 18) > diasReales('rana', .5, 25));
  assert.equal(ritmo(33), ritmo(35)); assert.ok(calor(35) < .5 && calor(15) < .6 && calor(25) === 1);
});
test('respiración: branquias, luego pulmones y piel; la mariposa usa tráqueas', () => {
  assert.equal(estado(con(['dias', .3])).respira, 'branquias'); assert.equal(estado(con(['dias', .65])).respira, 'pulmones y piel'); assert.equal(estado(con(['dias', .95])).respira, 'pulmones y piel');
  assert.equal(estado(con(['animal', 'mariposa'], ['dias', .3])).respira, 'tráqueas');
});
test('serpiente: embriones casi listos escapan; muy pequeños no', () => {
  const joven = con(['dias', LISTO / 2]); assert.equal(atacar(joven), 'pequeños'); assert.equal(estado(joven).escape, false); assert.equal(estado(joven).etapa, 'huevo'); assert.ok(estado(joven).vivos < .5);
  const listo = con(['dias', FIN_HUEVO * .8]); assert.equal(atacar(listo), 'escape'); const s = estado(listo); assert.equal(s.escape, true); assert.equal(s.etapa, 'renacuajo'); assert.ok(s.dias < 7); assert.ok(s.vivos > .6);
  assert.equal(atacar(listo), null);
  ajustar(listo, 'T', 27); assert.equal(estado(listo).escape, false); assert.equal(estado(listo).etapa, 'renacuajo');
  ajustar(listo, 'dias', .05); assert.equal(estado(listo).etapa, 'huevo'); assert.equal(estado(listo).ataque, ''); assert.equal(atacar(listo), 'pequeños');
  ajustar(listo, 'dias', .12); assert.equal(atacar(listo), 'escape'); assert.ok(estado(listo).vivos < .35);
});
test('solo la rana en huevo puede ser atacada', () => { assert.equal(atacar(con(['dias', .5])), null); assert.equal(atacar(con(['animal', 'mariposa'], ['dias', .05])), null); });
test('agua sucia baja la supervivencia del renacuajo, no la de los huevos ni de la mariposa', () => {
  assert.ok(estado(con(['dias', .3], ['agua', 0])).vivos < .2); assert.equal(estado(con(['dias', .05], ['agua', 0])).vivos, 1);
  assert.equal(estado(con(['animal', 'mariposa'], ['dias', .3], ['agua', 0])).vivos, 1);
});
test('completo solo tras pasar por todas las etapas; reiniciar borra todo', () => {
  assert.equal(estado(con(['dias', 1])).completo, false);
  const m = con(['dias', .05], ['dias', .3], ['dias', .55], ['dias', .75], ['dias', .9]); assert.equal(estado(m).completo, true);
  ajustar(m, 'reiniciar'); assert.equal(estado(m).completo, false); assert.equal(estado(m).avance, 0); assert.equal(estado(m).etapa, 'huevo');
  const b = con(['animal', 'mariposa'], ['dias', .05], ['dias', .3], ['dias', .7], ['dias', .9]); assert.equal(estado(b).completo, true);
});
