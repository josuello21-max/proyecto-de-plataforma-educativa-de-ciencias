import test from 'node:test'; import assert from 'node:assert/strict';
import { CAPAS, HUESOS, FOSILES, TOTAL, inicial, excavar, cavarHasta, armar, edad, epoca, huesos, dano } from '../js/modelos/fosiles.js';

test('superposición: cuanto más hondo, más antiguo', () => {
  let antes = -1; for (let p = 0; p <= TOTAL; p += .05) { const a = edad(p); assert.ok(a >= antes, `profundidad ${p}`); antes = a; }
  assert.equal(edad(0), 0); assert.equal(edad(TOTAL), 21); assert.equal(epoca(0), 'holoceno'); assert.equal(epoca(1), 'pleistoceno'); assert.equal(epoca(5), 'mioceno temprano');
  for (let i = 1; i < CAPAS.length; i++) assert.ok(CAPAS[i].base > CAPAS[i - 1].base);
});
test('hay 10 huesos, todos en la capa del Pleistoceno, y el mar es anterior', () => {
  assert.equal(HUESOS.length, 10); for (const h of HUESOS) assert.equal(epoca(h.umbral - .01), 'pleistoceno');
  assert.equal(epoca(FOSILES.find(f => f.id === 'megalodon').umbral), 'mioceno tardío');
});
test('con brocha se recuperan todos los huesos sin daño', () => {
  const e = inicial(); excavar(e); assert.equal(e.profundidad, 1); assert.equal(huesos(e), 0); assert.equal(dano(e), 0);
  e.herramienta = 'brocha'; for (let i = 0; i < 4; i++) excavar(e); assert.equal(e.profundidad, 2); assert.equal(huesos(e), 10); assert.equal(dano(e), 0);
});
test('la pala rompe lo que destapa', () => {
  const e = inicial(); excavar(e); excavar(e); assert.equal(huesos(e), 10); assert.ok(dano(e) > .6);
});
test('no se puede armar sin los 10 huesos', () => {
  const e = inicial(); e.herramienta = 'brocha'; cavarHasta(e, 1.5); const r = armar(e); assert.ok(!r.ok && r.motivo.length > 10); assert.equal(e.armado, false);
  cavarHasta(e, 2); assert.ok(armar(e).ok); assert.equal(e.armado, true);
});
test('volver a tapar no borra hallazgos y el fondo es el límite', () => {
  const e = inicial(); cavarHasta(e, 5); const n = e.hallados.length; cavarHasta(e, 0); assert.equal(e.hallados.length, n); assert.equal(n, FOSILES.length); assert.ok(dano(e) <= 1);
  cavarHasta(e, 99); assert.equal(e.profundidad, 5); assert.ok(excavar(e).fondo);
});
