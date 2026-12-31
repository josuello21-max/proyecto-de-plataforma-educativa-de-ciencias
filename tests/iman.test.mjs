import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../js/modelos/iman.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);

test('solenoide finito: B = μ₀·N·I/√(L² + 4R²)', () => { cerca(M.bSolenoide(200, 2), 4e-7 * Math.PI * 400 / Math.sqrt(.08 ** 2 + 4 * .016 ** 2), 1e-12); });
test('sin núcleo, B es proporcional a N·I', () => {
  const k = M.bCentro(100, 1, false) / 100;
  for (const [N, I] of [[10, .5], [300, 2], [500, 5], [250, -4]]) cerca(M.bCentro(N, I, false), k * N * I, 1e-12);
});
test('el núcleo de hierro multiplica el campo pero satura cerca de 1.5 T', () => {
  assert.ok(M.bCentro(50, .2, true) / M.bCentro(50, .2, false) > 95);
  assert.ok(M.bCentro(500, 5, true) <= M.B_SAT && M.bCentro(500, 5, true) > 1.4);
  assert.ok(M.bCentro(500, 5, true) < 2 * M.bCentro(500, 2.5, true) * .7, 'al saturar, doblar la corriente no dobla el campo');
});
test('la polaridad se invierte con el sentido de la corriente', () => {
  assert.equal(M.polo(2), 'N'); assert.equal(M.polo(-2), 'S'); assert.equal(M.polo(0), '');
  for (const nucleo of [false, true]) cerca(M.bCentro(200, -3, nucleo), -M.bCentro(200, 3, nucleo), 1e-12);
  assert.ok(M.bEje(.1, M.qmDe(M.bCentro(200, 2, true))) > 0 && M.bEje(.1, M.qmDe(M.bCentro(200, -2, true))) < 0);
});
test('lejos, el imán se comporta como un dipolo: B = μ₀m/(2πx³)', () => {
  const x = 1.2; cerca(M.bEje(x) / (M.MU0 * M.QM * M.LARGO / (2 * Math.PI * x ** 3)), 1, .01);
  cerca(M.bEje(.6) / M.bEje(1.2), 8, .1);
});
test('las líneas de campo siguen la función de corriente (B es perpendicular a su gradiente)', () => {
  const h = 1.2, e = 1e-5;
  for (const [x, r] of [[0, 1], [2, .7], [-1.5, 2]]) {
    const [bx, by] = M.campoPolos(x, r, h), gx = (M.corriente(x + e, r, h) - M.corriente(x - e, r, h)) / (2 * e), gr = (M.corriente(x, r + e, h) - M.corriente(x, r - e, h)) / (2 * e);
    cerca((bx * gx + by * gr) / Math.hypot(bx, by) / Math.hypot(gx, gr), 0, 1e-6);
  }
});
test('la brújula mira al norte lejos del imán y se alinea con él de cerca', () => {
  const ang = d => M.anguloBrujula(M.bEje(M.LARGO / 2 + d / 100));
  assert.ok(ang(2) > 80, String(ang(2))); assert.ok(ang(20) < 30, String(ang(20))); assert.ok(ang(5) > ang(8) && ang(8) > ang(12));
  cerca(M.anguloBrujula(0), 0, 1e-12); assert.ok(M.anguloBrujula(-1e-3) < 0);
});
test('más campo, más clavos (y sin núcleo casi ninguno)', () => {
  const n = (N, I, c) => M.clavos(M.bCentro(N, I, c) * 1000);
  assert.equal(n(100, 0, true), 0); assert.ok(n(500, 5, false) <= 2); assert.ok(n(100, 1, true) >= 4);
  assert.ok(n(200, 1, true) > n(100, 1, true)); assert.equal(n(500, 5, true), 40); assert.equal(n(200, -1, true), n(200, 1, true));
});
test('fem = −N dΦ/dt (derivada numérica)', () => {
  const e = 1e-7;
  for (const x of [-.05, -.02, .01, .04]) cerca(M.femImán(200, x, 1.5, true), -200 * (M.flujo(x + e, true) - M.flujo(x - e, true)) / (2 * e) * 1.5, 1e-5);
});
test('imán quieto: no hay fem', () => {
  assert.equal(M.picoMano(500, 0, true), 0); assert.equal(M.picoTurbina(500, 0, 'agua', true), 0);
  assert.equal(Math.abs(M.femImán(500, .02, 0, true)), 0); assert.ok(!M.encendido(M.picoMano(500, 0, true)));
});
test('la fem crece en proporción a las espiras y a la rapidez', () => {
  cerca(M.picoMano(400, 1, false) / M.picoMano(100, 1, false), 4, 1e-9);
  cerca(M.picoMano(100, 3, false) / M.picoMano(100, 1, false), 3, 1e-9);
  cerca(M.picoTurbina(300, 2, 'viento', false) / M.picoTurbina(100, 1, 'viento', false), 6, 1e-9);
});
test('el bombillo solo enciende con suficiente fem', () => {
  assert.ok(!M.encendido(M.picoFem(100, 1, 'manual', true)));
  assert.ok(M.encendido(M.picoFem(300, 2, 'manual', true)));
  assert.ok(M.encendido(M.picoFem(200, 1, 'agua', true)));
});
