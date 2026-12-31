import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../js/modelos/defensa.js';

/** Simula `dias` y resume: días con síntomas y día en que desaparece el patógeno. */
function correr(s, dias) {
  const d0 = s.dia; let sint = 0, fin = null;
  while (s.dia - d0 < dias) { D.pasoDefensa(s, .1); if (D.sintomas(s)) sint += .1; if (fin === null && s.infecciones && !s.P) fin = s.dia - d0; for (const k of ['P', 'V', 'W', 'E', 'A', 'M']) assert.ok(s[k] >= 0 && Number.isFinite(s[k]), k); }
  return { sint, fin };
}
test('primera infección: hay síntomas y se cura en una o dos semanas', () => {
  const s = D.infectar(D.crearDefensa()), r = correr(s, 30);
  assert.ok(r.sint > 2 && r.sint < 8, `síntomas ${r.sint}`); assert.ok(r.fin > 6 && r.fin < 14, `curación ${r.fin}`); assert.ok(D.curado(s));
});
test('segunda exposición: sin síntomas y con un pico al menos 10 veces menor, incluso meses después', () => {
  for (const espera of [20, 250]) {
    const s = D.infectar(D.crearDefensa()); correr(s, espera); D.infectar(s); const r = correr(s, 20);
    assert.equal(r.sint, 0); assert.ok(s.pico <= s.picoAnterior / 10, `${s.pico} vs ${s.picoAnterior}`); assert.ok(D.curado(s));
  }
});
test('la vacuna crea memoria sin enfermar y protege después de unas semanas', () => {
  const s = D.vacunar(D.crearDefensa()), v = correr(s, 21); assert.equal(v.sint, 0); assert.ok(s.M > 20); assert.equal(s.infecciones, 0);
  D.infectar(s); assert.equal(correr(s, 20).sint, 0); assert.ok(s.pico < 1000);
});
test('la vacuna necesita tiempo: infectarse el mismo día todavía enferma', () => {
  const s = D.vacunar(D.crearDefensa()); D.infectar(s); assert.ok(correr(s, 20).sint > 1);
});
test('sin infección no pasa nada', () => { const s = D.crearDefensa(); correr(s, 30); assert.deepEqual([s.P, s.A, s.M, s.E], [0, 0, 0, 0]); assert.equal(D.curado(s), false); });
