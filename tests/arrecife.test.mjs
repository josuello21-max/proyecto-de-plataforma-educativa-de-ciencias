import test from 'node:test'; import assert from 'node:assert/strict';
import { inicial, simular, dia, puntoCaliente, blanqueado, recuperado, DHW_BLANQUEO, DHW_MUERTE, MMM } from '../js/modelos/arrecife.js';
const C = o => ({ T: 28.5, luzSol: .7, sedimento: .1, peces: .6, ...o });

test('bajo 30.5 °C no se acumula estrés y el coral sigue sano', () => {
  assert.equal(puntoCaliente(30.4), 0); assert.ok(Math.abs(puntoCaliente(30.5) - (30.5 - MMM)) < 1e-9);
  const s = simular(inicial(), C({ T: 30 }), 90); assert.equal(s.estres, 0); assert.equal(s.color, 1); assert.equal(s.vivo, true);
});
test('semanas-grado: 2 °C de exceso durante 14 días son 4', () => { assert.ok(Math.abs(simular(inicial(), C({ T: 31.5 }), 14).estres - DHW_BLANQUEO) < 1e-9); assert.ok(Math.abs(simular(inicial(), C({ T: 31.5 }), 28).estres - DHW_MUERTE) < 1e-9); });
test('blanquea desde 4 semanas-grado, no antes', () => {
  assert.equal(simular(inicial(), C({ T: 31.5 }), 13).color, 1); const s = simular(inicial(), C({ T: 31.5 }), 24); assert.ok(blanqueado(s) && s.vivo);
});
test('calor prolongado (sobre 8) mata y la muerte no se revierte', () => {
  let s = simular(inicial(), C({ T: 31.5 }), 75); assert.ok(s.estres >= DHW_MUERTE); assert.equal(s.vivo, false); assert.equal(blanqueado(s), false);
  s = simular(s, C({ T: 27, peces: 1 }), 400); assert.equal(s.vivo, false); assert.equal(s.color, 0); assert.equal(recuperado(s), false);
});
test('se recupera lento si baja la temperatura y hay herbívoros', () => {
  const b = simular(inicial(), C({ T: 31.5 }), 24); assert.ok(simular(b, C(), 10).color < .8);
  const s = simular(b, C({ peces: .8 }), 90); assert.ok(recuperado(s), `color ${s.color}`);
  const sin = simular(b, C({ peces: 0 }), 90); assert.equal(recuperado(sin), false); assert.ok(sin.algas > .6);
});
test('más luz agrava, el ventanal de 12 semanas olvida y dia() no modifica su entrada', () => {
  const a = simular(inicial(), C({ T: 31.5, luzSol: 1 }), 20), b = simular(inicial(), C({ T: 31.5, luzSol: .1 }), 20); assert.ok(a.color < b.color);
  assert.equal(simular(simular(inicial(), C({ T: 31.5 }), 10), C(), 84).estres, 0); const s = inicial(); dia(s, C({ T: 33 })); assert.equal(s.hist.length, 0);
});
