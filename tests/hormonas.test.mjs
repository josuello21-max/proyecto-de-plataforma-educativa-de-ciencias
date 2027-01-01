import test from 'node:test'; import assert from 'node:assert/strict';
import * as H from '../js/modelos/hormonas.js';

const correr = (s, min, cada) => { for (let t = 0; t < min; t++) { H.pasoHormonas(s, 1); cada?.(s, t + 1); } return s; };

test('en ayunas la glucosa se queda cerca de 90 mg/dL', () => {
  const s = correr(H.crearHormonas(), 600);
  assert.ok(Math.abs(s.glucosa - 90) < 1); assert.ok(Math.abs(s.insulina - .15) < .03); assert.ok(Math.abs(s.glucagon - .3) < .03);
});
test('tras comer: pico de 130–140 y vuelta a la normalidad en unas 2 horas', () => {
  const s = H.comer(H.crearHormonas()); let pico = 0, tPico = 0, maxIns = 0, minGlc = 1;
  correr(s, 120, (x, t) => { if (x.glucosa > pico) { pico = x.glucosa; tPico = t; } maxIns = Math.max(maxIns, x.insulina); minGlc = Math.min(minGlc, x.glucagon); });
  assert.ok(pico >= 130 && pico <= 140, `pico ${pico}`); assert.ok(tPico >= 25 && tPico <= 70, `t ${tPico}`);
  assert.ok(Math.abs(s.glucosa - 90) < 10, `a las 2 h ${s.glucosa}`); assert.ok(maxIns > .6); assert.ok(minGlc < .1); assert.equal(s.comidas, 1);
});
test('retroalimentación: si baja la glucosa sube el glucagón y se corrige', () => {
  const s = H.crearHormonas(); s.glucosa = 65; correr(s, 10); assert.ok(s.glucagon > .5); assert.ok(s.insulina < .15);
  correr(s, 120); assert.ok(Math.abs(s.glucosa - 90) < 4, `${s.glucosa}`);
});
test('el ejercicio no produce hipoglucemia y sube el pulso', () => {
  const s = H.ejercitar(H.crearHormonas()); const p0 = s.pulso; let min = 999, max = 0;
  correr(s, 40, x => { min = Math.min(min, x.glucosa); max = Math.max(max, x.pulso); });
  assert.ok(min > 70, `${min}`); assert.ok(max > p0 + 40);
});
test('el susto: adrenalina que decae en minutos', () => {
  const s = H.asustar(H.crearHormonas()); const p0 = s.pulso; correr(s, 3); assert.ok(s.pulso > p0 + 30); assert.ok(s.adrenalina > .5);
  correr(s, 27); assert.ok(s.adrenalina < .08); assert.ok(s.pulso < p0 + 6); assert.equal(s.sustos, 1);
});
test('de noche suben la melatonina y la hormona de crecimiento', () => {
  const s = H.crearHormonas(); const c0 = s.crecimiento; s.dormir = true; correr(s, 45);
  assert.ok(s.melatonina > .8); assert.ok(s.crecimiento > c0 + .3); s.dormir = false; correr(s, 60); assert.ok(s.melatonina < .1);
});
test('la edad: hormonas sexuales crecientes, etapas y estatura', () => {
  let a = 0, e = 0; for (let x = 6; x <= 20; x += .5) { assert.ok(H.sexualesDe(x) >= a && H.sexualesDe(x) <= 1); a = H.sexualesDe(x); assert.ok(H.estatura(x) >= e); e = H.estatura(x); }
  assert.ok(H.sexualesDe(6) < .05); assert.ok(H.sexualesDe(18) > .9);
  assert.deepEqual([6, 12, 18].map(H.etapaDe), ['niñez', 'pubertad', 'juventud']);
  const s = H.ponerEdad(H.crearHormonas(), 30); assert.equal(s.edad, 20);
  assert.deepEqual(H.PUBERTAD, { ninas: [8, 13], ninos: [9, 14] });
});
test('moverse después de comer baja el pico de glucosa', () => {
  const pico = s => { let m = 0; correr(s, 120, x => m = Math.max(m, x.glucosa)); return m; };
  assert.ok(pico(H.ejercitar(H.comer(H.crearHormonas()))) < pico(H.comer(H.crearHormonas())) - 7);
});
