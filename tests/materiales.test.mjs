import test from 'node:test'; import assert from 'node:assert/strict';
import { MATERIALES, muestraNueva, aplicar, soltar, alargamiento, deformado, F_MAX } from '../js/modelos/materiales.js';

const con = (id, F) => aplicar(muestraNueva(id), F);
test('orden de estiramiento a 30 N: hule > arcilla > algodón > madera > vidrio > acero', () => {
  const a = ['hule', 'arcilla', 'algodon', 'madera', 'vidrio', 'acero'].map(id => alargamiento(con(id, 30)));
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1] > a[i], a.join(' '));
  assert.ok(a[0] > 60); assert.ok(a[5] < .5);
});
test('el hule se estira mucho y regresa a su forma', () => {
  const m = con('hule', 70), s = soltar(m); assert.ok(alargamiento(m) > 150); assert.equal(alargamiento(s), 0); assert.ok(!deformado(s) && !s.roto);
});
test('la arcilla queda deformada', () => { const s = soltar(con('arcilla', 30)); assert.ok(deformado(s)); assert.ok(alargamiento(s) > 20); });
test('acero: elástico hasta 90 N, deformado más allá y no se rompe', () => {
  assert.equal(alargamiento(soltar(con('acero', 90))), 0); assert.ok(deformado(soltar(con('acero', F_MAX)))); assert.ok(!con('acero', F_MAX).roto);
});
test('el vidrio se rompe sin estirarse', () => { assert.ok(alargamiento(con('vidrio', 39)) < .5); const r = con('vidrio', 45); assert.ok(r.roto); assert.ok(!deformado(r)); });
test('cada material que se rompe lo hace en su fuerza de rotura', () => {
  for (const [id, M] of Object.entries(MATERIALES)) if (M.fr <= F_MAX) { assert.ok(!con(id, M.fr - 1).roto, id); assert.ok(con(id, M.fr).roto, id); }
});
test('el alargamiento crece con la fuerza y la deformación se conserva al volver a tirar', () => {
  for (const id in MATERIALES) { let prev = 0; for (let F = 0; F < Math.min(MATERIALES[id].fr, F_MAX); F += 2) { const a = alargamiento(con(id, F)); assert.ok(a >= prev, id); prev = a; } }
  const m = soltar(con('arcilla', 30)), otra = aplicar(m, 10); assert.equal(otra.plastico, m.plastico);
});
test('una muestra rota sigue rota y aplicar no modifica el original', () => {
  const m = muestraNueva('madera'), r = aplicar(m, 80); assert.equal(m.roto, false); assert.ok(aplicar(soltar(r), 10).roto);
});
