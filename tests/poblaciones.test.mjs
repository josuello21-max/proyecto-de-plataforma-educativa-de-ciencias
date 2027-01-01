import { test } from 'node:test'; import assert from 'node:assert/strict';
import { simular, resumen, paso, extremos, indice, INICIAL, PAR, DT } from '../js/modelos/poblaciones.js';
const en = (o, anios) => resumen(simular({ ...INICIAL, ...o }), anios);
const cerca = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('sin pumas, el venado crece de forma logística hasta la capacidad', () => {
  const r = en({ depredadores: 0, presas: 20, capacidad: 400 }, 50); cerca(r.presas, 400, .5); assert.ok(r.extintoDep && !r.extintoPresa);
  const a = en({ depredadores: 0, presas: 20, capacidad: 400 }, 5).presas; cerca(a, 400 / (1 + 19 * Math.exp(-PAR.r * 5)), .5);
});
test('sin venados, los pumas desaparecen poco a poco', () => {
  assert.ok(!en({ presas: 0, depredadores: 20 }, 2).extintoDep); const r = en({ presas: 0, depredadores: 20 }, 20); assert.ok(r.extintoDep && r.extintoPresa);
});
test('equilibrio estable con poca capacidad', () => {
  const r = en({ capacidad: 300, presas: 150, depredadores: 10 }, 50); cerca(r.presas, 150, .5); cerca(r.depredadores, 10, .05); assert.ok(!r.oscila);
});
test('con mucha capacidad aparecen ciclos y el puma va detrás del venado', () => {
  const s = simular({ ...INICIAL, capacidad: 700 }), pv = extremos(s.V, indice(50)).filter(q => q.pico), pp = extremos(s.P, indice(50)).filter(q => q.pico);
  assert.ok(resumen(s, 50).oscila); assert.ok(!resumen(s, 10).oscila); assert.ok(pv.length >= 2 && pp.length >= 2); assert.ok(pp[0].i > pv[0].i, 'el pico de pumas llega después');
});
test('demasiada abundancia puede terminar en colapso', () => { const r = en({ capacidad: 1000 }, 50); assert.ok(r.extintoPresa && r.extintoDep); });
test('la caza fuerte elimina al puma y el venado sube', () => { const r = en({ caza: .6 }, 30); assert.ok(r.extintoDep); assert.ok(r.presas > en({}, 0).presas); });
test('demasiados pumas acaban con pocos venados', () => { const r = en({ presas: 20, depredadores: 60 }, 3); assert.ok(r.extintoPresa && !r.oscila); });
test('máximo de venados y año cero', () => { const r = en({}, 0); assert.equal(r.presas, 150); assert.equal(r.depredadores, 10); assert.equal(r.maxPresas, 150); assert.ok(en({}, 30).maxPresas >= 250); });
test('Runge–Kutta: el equilibrio no se mueve y las poblaciones nunca son negativas', () => {
  const s = paso([150, 10], DT, 300, 0); cerca(s[0], 150, 1e-9); cerca(s[1], 10, 1e-9);
  for (const K of [100, 500, 1000]) for (const c of [0, .5, 1]) { const q = simular({ presas: 400, depredadores: 60, capacidad: K, caza: c }); assert.ok(q.V.every(v => v >= 0) && q.P.every(v => v >= 0)); }
});
