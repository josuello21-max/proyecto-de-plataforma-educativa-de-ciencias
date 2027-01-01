import test from 'node:test'; import assert from 'node:assert/strict';
import { OBJETOS, PLAYA, CONTENEDORES, degradacion, certeza, marcador, tirar } from '../js/modelos/reciclaje.js';

test('cada objeto tiene contenedor válido, masa e intervalo ordenado; cada contenedor tiene algo', () => {
  for (const o of Object.values(OBJETOS)) { assert.ok(CONTENEDORES.includes(o.va)); assert.ok(o.kg > 0); assert.ok(o.t[0] > 0 && o.t[1] > o.t[0]); }
  for (const c of CONTENEDORES) assert.ok(Object.values(OBJETOS).some(o => o.va === c), c);
});
test('la degradación es 0 al inicio, crece con los años y no pasa de 1', () => {
  for (const id of PLAYA) { let antes = degradacion(id, 0); assert.equal(antes, 0); for (let a = 1; a <= 500; a += 7) { const f = degradacion(id, a); assert.ok(f >= antes && f <= 1); antes = f; } }
});
test('el banano desaparece en un año; el plástico dura siglos; el vidrio casi no cambia en 500 años', () => {
  assert.equal(degradacion('banano', 1), 1); assert.equal(certeza('periodico', 1), 'degradado');
  assert.ok(degradacion('botella', 100) < .5); assert.equal(certeza('botella', 200), 'quizás'); assert.equal(certeza('botella', 50), 'entero');
  assert.ok(degradacion('vidrio', 500) < .02); assert.equal(certeza('vidrio', 500), 'entero');
});
test('aciertos suman racha y recuperan; errores la cortan y van al relleno', () => {
  const m = marcador(); tirar(m, 'botella', 'plástico'); tirar(m, 'vidrio', 'vidrio'); assert.equal(m.racha, 2); assert.equal(m.recuperado, .4);
  const r = tirar(m, 'carton', 'resto'); assert.equal(r.ok, false); assert.equal(r.va, 'papel'); assert.equal(m.racha, 0); assert.equal(m.errores, 1); assert.equal(m.enRelleno, .3); assert.equal(m.mejor, 2);
});
test('lo orgánico solo se recupera con compostera; el resto siempre va al relleno', () => {
  const m = marcador(); tirar(m, 'banano', 'orgánico', false); assert.equal(m.enRelleno, .1); assert.equal(m.recuperado, 0);
  tirar(m, 'banano', 'orgánico', true); assert.equal(m.recuperado, .1); assert.equal(m.organico, .1);
  tirar(m, 'panal', 'resto', true); assert.equal(m.enRelleno, .3); assert.equal(m.aciertos, 3);
});
