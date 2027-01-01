import { test } from 'node:test'; import assert from 'node:assert/strict';
import { G, FONDO, LIQUIDOS, OBJETOS, masa, densidad, clasificar, fraccion, nuevo, fuerzas, avanzar } from '../js/modelos/submarino.js';

const soltar = (obj, lastre = 0, liq = 'agua dulce', t = 60) => { const s = nuevo(); s.suelto = true; for (let i = 0; i < t * 20; i++) avanzar(s, .05, obj, lastre, liq); return s; };

test('densidades de los líquidos', () => assert.deepEqual(LIQUIDOS, { 'agua dulce': 1000, 'agua de mar': 1025, aceite: 920 }));
test('flota, se hunde o queda suspendido según la densidad media', () => {
  assert.equal(clasificar(densidad('madera', 0, 'agua dulce'), 1000), 'flota');
  assert.equal(clasificar(densidad('hierro', 0, 'agua de mar'), 1025), 'se hunde');
  assert.equal(clasificar(densidad('barco', 0, 'aceite'), 920), 'flota'); // hierro con aire dentro
  assert.equal(clasificar(densidad('naranja', 0, 'agua dulce'), 1000), 'flota');
  assert.equal(clasificar(densidad('naranja', 0, 'aceite'), 920), 'se hunde');
});
test('en reposo flotando el empuje iguala al peso y la fracción hundida es ρ/ρL', () => {
  for (const [o, liq] of [['madera', 'agua dulce'], ['barco', 'agua de mar'], ['submarino', 'agua dulce'], ['naranja', 'agua de mar']]) {
    const s = soltar(o, 0, liq), q = fuerzas(s, o, 0, liq);
    assert.ok(s.asentado, o + ' asentado'); assert.ok(Math.abs(q.empuje - q.peso) < q.peso * .012, o);
    assert.ok(Math.abs(q.f - densidad(o, 0, liq) / LIQUIDOS[liq]) < .012, o + ' ' + q.f);
  }
});
test('el hierro llega al fondo con empuje menor que el peso', () => {
  const s = soltar('hierro'), q = fuerzas(s, 'hierro', 0, 'agua dulce'); assert.equal(s.y, -FONDO); assert.ok(s.asentado);
  assert.ok(Math.abs(q.empuje - 1000 * G * 5e-4) < 1e-9); assert.ok(q.empuje < q.peso / 7);
});
test('submarino: los tanques lo hacen flotar, quedar a media agua o hundirse', () => {
  for (const [lastre, liq, tipo] of [[0, 'agua dulce', 'flota'], [.66, 'agua dulce', 'suspendido'], [1, 'agua dulce', 'se hunde'], [.73, 'agua de mar', 'suspendido'], [.44, 'aceite', 'suspendido']]) {
    const s = soltar('submarino', lastre, liq), q = fuerzas(s, 'submarino', lastre, liq); assert.equal(q.tipo, tipo, liq + lastre); assert.ok(s.asentado, liq + lastre);
    if (tipo === 'suspendido') { assert.equal(q.f, 1); assert.ok(-s.y < FONDO - .05 && -s.y > OBJETOS.submarino.H, 'a media agua: ' + s.y); }
    if (tipo === 'se hunde') assert.equal(s.y, -FONDO);
  }
  assert.ok(masa('submarino', 1, 'agua de mar') > masa('submarino', 1, 'aceite'));
});
test('el submarino sube desde el fondo al vaciar los tanques', () => {
  const s = soltar('submarino', 1); assert.equal(s.y, -FONDO); for (let i = 0; i < 400; i++) avanzar(s, .05, 'submarino', 0, 'agua dulce'); assert.ok(s.asentado && s.y > -OBJETOS.submarino.H);
});
test('colgado no se mueve y la fracción hundida va de 0 a 1', () => {
  const s = nuevo(); avanzar(s, 1, 'hierro', 0, 'agua dulce'); assert.equal(s.y, nuevo().y);
  assert.equal(fraccion('madera', -1), 0); assert.equal(fraccion('madera', 9), 1); assert.equal(fraccion('hierro', .06), .5);
});
