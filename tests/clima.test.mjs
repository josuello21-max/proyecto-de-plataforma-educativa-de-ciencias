import { test } from 'node:test'; import assert from 'node:assert/strict';
import { temperaturaEq, forzamiento, concentracion, serie, enSerie, objetivo, flujos, latitudHielo, BASE, MAR2020, T2020 } from '../js/modelos/clima.js';
const cerca = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const base = { co2: 414, albedo: .3, nubes: .5, anio: 2020, escenario: 'medio', historico: true };

test('calibración y sensibilidad', () => { cerca(temperaturaEq(280), 13.7, 1e-9); cerca(temperaturaEq(560) - temperaturaEq(280), 3, 1e-9); cerca(forzamiento(560), 3.71, .01); });
test('más albedo enfría y más nubes también', () => { assert.ok(temperaturaEq(280, .4) < temperaturaEq(280, .3)); assert.ok(temperaturaEq(280, .2) > 13.7); assert.ok(temperaturaEq(280, .3, 1) < temperaturaEq(280, .3, 0)); assert.ok(temperaturaEq(280, .6) < -15); });
test('concentración histórica', () => { assert.equal(concentracion(1850), 285); assert.equal(concentracion(1980), 339); assert.equal(concentracion(2020), 414); assert.ok(concentracion(2100, 'bajo') < concentracion(2100, 'medio') && concentracion(2100, 'medio') < concentracion(2100, 'alto')); });
test('calentamiento observado aproximado', () => { cerca(T2020 - BASE, 1.15, .25); cerca(MAR2020, 20, 6); });
test('los escenarios se separan', () => {
  const d = e => enSerie(serie(e).T, 2100) - BASE, m = e => enSerie(serie(e).mar, 2100);
  assert.ok(d('bajo') > 1.3 && d('bajo') < 2.2); assert.ok(d('medio') > 2 && d('medio') < 3.2); assert.ok(d('alto') > 3.4 && d('alto') < 5);
  assert.ok(m('bajo') < m('medio') && m('medio') < m('alto') && m('alto') > 60 && m('alto') < 130);
});
test('inercia: en 2020 falta calentamiento por llegar', () => { const o = objetivo(base); assert.ok(o.Teq - o.T > .2); const f = flujos(o.T, o.Teq, .3, .5); assert.ok(f.entra > f.sale); });
test('sin histórico se llega al equilibrio', () => { const o = objetivo({ ...base, historico: false, co2: 560 }); cerca(o.T, 16.7, 1e-9); const f = flujos(o.T, o.Teq, .3, .5); cerca(f.entra, f.sale, 1e-9); cerca(f.entra, 238.2, .1); });
test('el nivel del mar tiene tope', () => { assert.equal(objetivo({ ...base, albedo: .6 }).mar, -120); assert.ok(objetivo({ ...base, albedo: .1 }).mar <= 200); });
test('el hielo retrocede al calentar', () => { assert.ok(latitudHielo(17) > latitudHielo(13.7)); assert.ok(latitudHielo(-20) < 10); });
