import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../js/modelos/sonido.js';
const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test('cuerda: f = n/(2L)·√(T/μ)', () => { cerca(S.fCuerda(.65, 80), Math.sqrt(80 / .005) / 1.3); cerca(S.fCuerda(.5, 50, 3), 3 * S.fCuerda(.5, 50)); cerca(S.fCuerda(.25, 50), 2 * S.fCuerda(.5, 50)); cerca(S.fCuerda(.5, 100), 2 * S.fCuerda(.5, 25)); });
test('flauta (tubo abierto): f = n·v/2L', () => { cerca(S.fTubo(.5), 343); cerca(S.fTubo(.39, 2), 343 / .39); assert.equal(S.nota(S.fTubo(.39)), 'La4'); });
test('tambor: el segundo modo es 1.594 f₀ y uno grande suena más grave', () => { cerca(S.fTambor(.4, 100, 2) / S.fTambor(.4, 100), 1.594); assert.ok(S.fTambor(.8, 100) < S.fTambor(.4, 100)); assert.ok(S.fTambor(.4, 140) > S.fTambor(.4, 60)); });
test('notas temperadas con La4 = 440 Hz', () => { assert.equal(S.nota(440), 'La4'); assert.equal(S.nota(261.63), 'Do4'); assert.equal(S.nota(880), 'La5'); assert.equal(S.nota(110), 'La2'); assert.equal(S.nota(466.16), 'La#4'); cerca(S.notaAFrecuencia(60), 261.6256, 1e-5); });
test('Doppler: al acercarse sube, al alejarse baja', () => { cerca(S.doppler(440, 0), 440); cerca(S.doppler(440, 40), 440 * 343 / 303); cerca(S.doppler(440, -40), 440 * 343 / 383); });
test('sin aire casi no hay sonido y el aire vuelve al cerrar la bomba', () => { let a = 1; for (let i = 0; i < 200; i++) a = S.bombear(a, true, .05); assert.equal(a, 0); assert.ok(S.nivel(a) < 1 && S.nivel(1) === 70); for (let i = 0; i < 100; i++) a = S.bombear(a, false, .05); assert.equal(a, 1); });
