import test from 'node:test'; import assert from 'node:assert/strict'; import { migrar } from '../js/modelos/aula.js';
test('la calidad de imagen se conserva, y un valor extraño vuelve a automática', () => {
  assert.equal(migrar({ calidad: 'alta' }).calidad, 'alta'); assert.equal(migrar(migrar({ calidad: 'ligera' })).calidad, 'ligera');
  for (const c of [undefined, 'x', 5, null]) assert.equal(migrar({ calidad: c }).calidad, 'auto');
  assert.equal(migrar({ calidad: 'alta', mundos: {} }).perfiles[0].datos.calidad, undefined);
});
