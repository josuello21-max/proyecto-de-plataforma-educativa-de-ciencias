import test from 'node:test'; import assert from 'node:assert/strict';
import { inicial, estado, tormenta, altOla, crias, carbono, salud, erosion, co2Liberado, C_INTACTO } from '../js/modelos/manglar.js';

const con = o => ({ ...inicial(), ...o });
test('el manglar atenúa las olas; talarlo deja pasar casi toda', () => {
  const a = altOla(con({ tala: 0 })), b = altOla(con({ tala: 1 }));
  assert.ok(a > .3 && a < .65); assert.ok(b > .9 && b <= 1);
  let antes = 0; for (let t = 0; t <= 1; t += .1) { const h = altOla(con({ tala: t })); assert.ok(h > antes); antes = h; }
  assert.ok(altOla(con({ marea: 1 })) > altOla(con({ marea: 0 })));
});
test('criadero: menos raíces o menos agua, menos peces juveniles', () => {
  assert.ok(crias(con({})) > .7); assert.ok(crias(con({ tala: 1 })) < .1); assert.ok(crias(con({ marea: 0 })) < crias(con({ marea: 1 })));
  assert.ok(crias(con({ sal: 40 })) < crias(con({ sal: 20 })));
  for (const m of [0, 1]) for (const s of [0, 40]) for (const t of [0, 1]) { const c = crias({ marea: m, sal: s, tala: t }); assert.ok(c >= 0 && c <= 1); }
  assert.equal(salud(15), 1); assert.ok(salud(0) < 1 && salud(40) < .5);
});
test('carbono azul: se pierde al talar y se cuenta como CO2', () => {
  assert.equal(carbono(con({})), C_INTACTO); assert.ok(carbono(con({ tala: 1 })) <= 200); assert.equal(co2Liberado(con({})), 0); assert.ok(co2Liberado(con({ tala: 1 })) > 1500);
});
test('las tormentas erosionan mucho más sin manglar', () => {
  const a = con({}), b = con({ tala: 1 }); tormenta(a); tormenta(b);
  assert.ok(erosion(b) - .15 > 2.5 * erosion(a)); assert.equal(a.tormentas, 1);
  for (let i = 0; i < 20; i++) tormenta(b); assert.equal(erosion(b), 1);
  assert.deepEqual(Object.keys(estado(a)), ['marea', 'sal', 'tala', 'crias', 'carbono', 'erosion', 'altOla', 'tormentas']);
});
