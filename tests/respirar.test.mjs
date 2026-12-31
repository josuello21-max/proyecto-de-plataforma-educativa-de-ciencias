import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/modelos/respirar.js';

const correr = (s, seg, act = 0, alt = 0) => { for (let i = 0; i < seg * 20; i++) R.pasoRespiracion(s, .05, act, alt); return s; };

test('atmósfera estándar y gas alveolar', () => {
  assert.ok(Math.abs(R.patm(0) - 760) < 1e-9); assert.ok(Math.abs(R.patm(5000) - 405) < 4);
  assert.ok(Math.abs(R.gasAlveolar(0, 40) - (.21 * 713 - 50)) < 1e-9);
});
test('al nivel del mar PAO₂ ≈ 100 mmHg y SpO₂ ≥ 96 %', () => {
  const s = correr(R.crearRespiracion(), 60); assert.ok(Math.abs(s.pO2 - 100) < 3, `${s.pO2}`); assert.ok(s.spo2 >= 96, `${s.spo2}`);
});
test('a 5000 m la SpO₂ cae bajo 88 % y se respira más', () => {
  const s = correr(R.crearRespiracion(), 90, 0, 5000); assert.ok(s.spo2 < 88 && s.spo2 > 55, `${s.spo2}`); assert.ok(R.estable(0, 5000).vmin > R.estable(0, 0).vmin);
});
test('Hill: a la P50 la saturación es 50 % y es creciente', () => {
  assert.ok(Math.abs(R.saturacion(26.8) - 50) < 1e-9); for (let p = 1; p < 140; p++) assert.ok(R.saturacion(p + 1) > R.saturacion(p));
});
test('reposo: 12/min y 0.5 L; máximo: 45/min y 2.5 L', () => {
  const a = R.estable(0, 0), b = R.estable(1, 0); assert.equal(a.fr, 12); assert.equal(a.vc, .5); assert.equal(a.vmin, 6); assert.equal(b.fr, 45); assert.equal(b.vc, 2.5);
});
test('los ciclos cuentan y el volumen oscila entre la capacidad funcional y +VC', () => {
  const s = R.crearRespiracion(); let min = 99, max = 0; const fases = new Set();
  for (let i = 0; i < 1200; i++) { R.pasoRespiracion(s, .05, 0, 0); min = Math.min(min, s.volumen); max = Math.max(max, s.volumen); fases.add(s.fase); }
  assert.ok(s.ciclos >= 11 && s.ciclos <= 12, `${s.ciclos}`); assert.ok(Math.abs(min - 2.4) < .03); assert.ok(Math.abs(max - 2.9) < .03); assert.equal(fases.size, 3);
});
test('aguantar baja el O₂, sube el CO₂ y se suelta solo a los 40 s', () => {
  const s = correr(R.crearRespiracion(), 20); const o = s.pO2, c = s.co2, n = s.ciclos; R.empezarAguante(s); correr(s, 30);
  assert.ok(s.aguantando); assert.equal(s.fase, 'pausa'); assert.ok(s.pO2 < o - 20); assert.ok(s.co2 > c + 7); assert.equal(s.ciclos, n);
  correr(s, 11); assert.equal(s.aguantando, false); assert.equal(s.soltado, true); correr(s, 60); assert.ok(Math.abs(s.pO2 - o) < 3 && s.spo2 >= 96);
});
test('aguantar en ejercicio es peor', () => {
  const a = correr(R.empezarAguante(R.crearRespiracion()), 25), b = correr(R.empezarAguante(R.crearRespiracion()), 25, 1); assert.ok(b.pO2 < a.pO2 && b.co2 > a.co2 && b.spo2 < a.spo2);
});
