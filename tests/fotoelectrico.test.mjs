import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as F from '../js/modelos/fotoelectrico.js';
const casi = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('energía del fotón con hc = 1240 eV·nm', () => { casi(F.energia(400), 3.1); casi(F.energia(200), 6.2); casi(F.energia(620), 2); });
test('funciones trabajo', () => { casi(F.trabajo('sodio'), 2.28); casi(F.trabajo('zinc'), 4.3); casi(F.trabajo('cobre'), 4.7); casi(F.trabajo('platino'), 5.6); });
test('umbral: la intensidad no crea electrones por debajo', () => {
  casi(F.umbral('sodio'), 1240 / 2.28);
  for (const i of [.1, 1]) { assert.equal(F.emite(560, 'sodio', i), false); assert.equal(F.corriente(560, 'sodio', i, 0), 0); }
  assert.equal(F.emite(540, 'sodio', .1), true); assert.equal(F.emite(400, 'zinc', 1), false); assert.equal(F.emite(250, 'platino', 1), false); assert.equal(F.emite(200, 'platino', 1), true);
  assert.equal(F.emite(300, 'sodio', 0), false);
});
test('Kmax y voltaje de frenado no dependen de la intensidad', () => {
  casi(F.kmax(300, 'sodio'), 1240 / 300 - 2.28); casi(F.vFrenado(300, 'sodio'), F.kmax(300, 'sodio')); casi(F.kmax(700, 'sodio'), 0);
});
test('la corriente es proporcional a la intensidad y se anula al frenar', () => {
  casi(F.corriente(300, 'sodio', .8, 0), .8); casi(F.corriente(300, 'sodio', .4, 0), .4);
  const v = F.vFrenado(300, 'sodio'); casi(F.corriente(300, 'sodio', 1, v), 0); casi(F.corriente(300, 'sodio', 1, v / 2), .5); assert.equal(F.corriente(300, 'sodio', 1, 5), 0);
});
test('medida del freno', () => {
  const v = F.vFrenado(300, 'sodio');
  assert.equal(F.medible(300, 'sodio', 1, v - .02), false); assert.equal(F.medible(300, 'sodio', 1, v + .03), true); assert.equal(F.medible(300, 'sodio', 1, v + .5), false);
});
test('h se recupera a partir de las medidas', () => {
  assert.equal(F.estimarH([]), null);
  const d = []; F.anotar(d, 300, 'sodio', F.vFrenado(300, 'sodio')); casi(F.estimarH(d) / 6.626e-34, 1, .002);
  F.anotar(d, 400, 'sodio', F.vFrenado(400, 'sodio')); casi(F.estimarH(d) / 6.626e-34, 1, .002); assert.equal(d.length, 2);
  F.anotar(d, 400, 'sodio', F.vFrenado(400, 'sodio') + .01); assert.equal(d.length, 2);
  const e = []; for (const l of [250, 300, 350, 450]) F.anotar(e, l, 'sodio', Math.ceil(F.vFrenado(l, 'sodio') * 100) / 100); casi(F.estimarH(e) / 6.626e-34, 1, .01);
});
test('color según λ', () => {
  const az = F.colorLuz(460), ro = F.colorLuz(680), ve = F.colorLuz(530);
  assert.ok(az.b > az.r); assert.ok(ro.r > ro.b); assert.ok(ve.g > ve.r && ve.g > ve.b); assert.equal(F.colorLuz(250).visible, false); assert.equal(F.colorLuz(780).visible, false);
});
