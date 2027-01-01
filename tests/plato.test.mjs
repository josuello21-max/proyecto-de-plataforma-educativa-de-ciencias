import test from 'node:test'; import assert from 'node:assert/strict';
import { ALIMENTOS, calcular, metaEnergia, MAXIMO } from '../js/modelos/plato.js';

test('plato vacío: todo en cero', () => { const r = calcular({}); assert.equal(r.items, 0); assert.equal(r.energia, 0); assert.equal(r.equilibrio, 0); assert.equal(r.variedad, 0); });
test('la energía y los nutrientes se suman por porción', () => {
  const r = calcular({ arroz: 2, frijol: 1 }); assert.equal(r.energia, 525); assert.equal(r.proteina, 16.1); assert.equal(r.fibra, 7.2); assert.equal(r.items, 3);
});
test('almidón, proteína y grasa coherentes: la energía de proteína y azúcar no supera la declarada', () => {
  for (const [id, a] of Object.entries(ALIMENTOS)) assert.ok((a.proteina + a.azucar) * 4 <= a.kcal * 1.08 + 1, id);
});
test('un almuerzo variado con agua queda equilibrado; solo arroz no', () => {
  const bueno = calcular({ arroz: 1, frijol: 1, pollo: 1, ensalada: 1, fruta: 1, agua: 1 }); assert.ok(bueno.equilibrio >= .85, bueno.equilibrio); assert.equal(bueno.variedad, 4);
  const pes = calcular({ arroz: 1, pescado: 1, ensalada: 1, agua: 1 }); assert.ok(pes.equilibrio >= .8, pes.equilibrio); assert.equal(pes.variedad, 3);
  assert.ok(calcular({ arroz: 3 }).equilibrio < .2); assert.ok(calcular({ fruta: 1 }).equilibrio < .3);
});
test('la soda y las frituras bajan el equilibrio y suben azúcar y sal', () => {
  const base = { arroz: 1, pescado: 1, ensalada: 1, agua: 1 }, a = calcular(base), s = calcular({ ...base, soda: 1 }), f = calcular({ ...base, frituras: 1 });
  assert.ok(s.equilibrio < a.equilibrio); assert.equal(s.azucarAnadida, 38); assert.ok(f.equilibrio < a.equilibrio); assert.ok(f.sal >= a.sal + 1.5);
});
test('moverse más pide más energía; los valores quedan entre 0 y 1', () => {
  assert.ok(metaEnergia(1) > metaEnergia(0)); assert.equal(metaEnergia(0), 450); assert.equal(metaEnergia(1), 800);
  const todo = calcular(Object.fromEntries(Object.keys(ALIMENTOS).map(k => [k, MAXIMO]))); assert.ok(todo.equilibrio >= 0 && todo.equilibrio <= 1);
});
