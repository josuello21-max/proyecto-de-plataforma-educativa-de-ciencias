import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../js/modelos/sentidos.js';
const cerca = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b} (±${t})`);

test('ojo normal: enfoca de 0.1 m a 10 m acomodando hasta 10 D', () => {
  for (const d of [.1, .25, 1, 4, 10]) { const r = S.enfocar(d); assert.ok(r.nitido, `d=${d}`); cerca(r.acom, 1 / d, 1e-9); cerca(r.potencia, 17 + 1 / d, 1e-9); }
});
test('miopía: de lejos borroso (foco delante de la retina); la lente divergente lo corrige', () => {
  const r = S.enfocar(5, 'miopía'); assert.ok(!r.nitido && r.residuo < 0); assert.equal(r.acom, 0);
  assert.ok(S.enfocar(.3, 'miopía').nitido);
  for (const d of [.2, 1, 10]) assert.ok(S.enfocar(d, 'miopía', 'divergente').nitido);
  assert.ok(!S.enfocar(5, 'miopía', 'convergente').nitido);
});
test('hipermetropía: de muy cerca borroso (foco detrás); la lente convergente lo corrige', () => {
  const r = S.enfocar(.1, 'hipermetropía'); assert.ok(!r.nitido && r.residuo > 0);
  assert.ok(S.enfocar(5, 'hipermetropía').nitido); assert.ok(S.enfocar(5, 'hipermetropía').acom > 3);
  assert.ok(S.enfocar(.1, 'hipermetropía', 'convergente').nitido);
});
test('ojo sano con lentes que no necesita: la convergente emborrona lo lejano', () => { assert.ok(!S.enfocar(5, 'ninguno', 'convergente').nitido); });
test('pupila entre 2 y 8 mm, más pequeña con más luz', () => { assert.equal(S.pupila(0), 8); assert.equal(S.pupila(1), 2); assert.ok(S.pupila(.3) > S.pupila(.7)); });
test('Greenwood: 20 Hz en el ápice, 20 kHz en la base, y es invertible', () => {
  cerca(S.greenwood(0), 19.85, .1); assert.ok(S.greenwood(1) > 20000);
  for (const f of [20, 250, 1000, 8000, 20000]) cerca(S.greenwood(S.lugar(f)), f, f * 1e-9 + .2);
  assert.equal(S.zona(200), 'ápice'); assert.equal(S.zona(1500), 'media'); assert.equal(S.zona(8000), 'base');
  assert.ok(S.lugar(2000) > S.lugar(500));
});
test('umbral audible: máxima sensibilidad entre 2 y 5 kHz', () => {
  assert.ok(S.umbral(3000) < S.umbral(100) && S.umbral(3000) < S.umbral(12000));
  assert.ok(S.audible(1000, 20)); assert.ok(!S.audible(50, 20)); assert.ok(!S.audible(20000, 60)); assert.ok(!S.audible(1000, 0));
});
test('daño sobre 85 dB y tiempo seguro que se reduce a la mitad cada 3 dB', () => {
  assert.ok(!S.danino(85)); assert.ok(S.danino(86)); assert.equal(S.horasSeguras(85), 8); assert.equal(S.horasSeguras(88), 4); assert.equal(S.horasSeguras(60), Infinity);
});
