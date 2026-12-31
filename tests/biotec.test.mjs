import test from 'node:test'; import assert from 'node:assert/strict';
import { ENZIMAS, PLASMIDO, GEN, CODIFICANTE, CADENA_A, CADENA_B, revcomp, encajan, sitios, cortar, preparar, ligar, crecimiento, insulina, horasHasta, CULTIVO } from '../js/modelos/biotec.js';
import { traducir } from '../js/modelos/vida.js';

test('los sitios de reconocimiento son reales y palindrómicos', () => {
  assert.equal(ENZIMAS.correcta.n, 'EcoRI'); assert.equal(ENZIMAS.correcta.sitio, 'GAATTC'); assert.equal(ENZIMAS.otra.sitio, 'AAGCTT');
  for (const e of Object.values(ENZIMAS)) { assert.equal(revcomp(e.sitio), e.sitio); assert.equal(revcomp(e.saliente), e.saliente); }
});
test('el gen codifica la insulina (cadenas B y A) con inicio y alto', () => {
  assert.equal(traducir(CODIFICANTE), 'M' + CADENA_B + CADENA_A + '*'); assert.equal(CADENA_B.length, 30); assert.equal(CADENA_A.length, 21);
  assert.ok(GEN.startsWith('GAATTC') && GEN.endsWith('GAATTC'));
});
test('EcoRI corta el plásmido una vez (lo abre) y el gen en sus dos extremos', () => {
  const e = ENZIMAS.correcta; assert.equal(sitios(PLASMIDO, e, true).length, 1); assert.equal(sitios(GEN, e).length, 2);
  const fp = cortar(PLASMIDO, e, true); assert.equal(fp.length, 1); assert.equal(fp[0].length, PLASMIDO.length); assert.ok(fp[0].startsWith('AATTC') && fp[0].endsWith('G'));
  const fg = cortar(GEN, e); assert.equal(fg.length, 3); assert.equal(fg.join(''), GEN); assert.ok(fg[1].startsWith('AATTC') && fg[1].endsWith('G')); assert.ok(fg[1].includes(CODIFICANTE));
});
test('los extremos cohesivos de EcoRI encajan entre sí; los de otra enzima no', () => {
  assert.ok(encajan('AATT', 'AATT')); assert.ok(!encajan('AATT', 'AGCT')); assert.ok(encajan('AGCT', 'AGCT'));
  const ok = preparar('correcta'); assert.ok(ok.plasmidoAbierto && ok.compatibles);
  const mal = preparar('otra'); assert.ok(mal.plasmidoAbierto); assert.equal(mal.inserto, null); assert.equal(mal.compatibles, false); assert.equal(ligar('otra'), null);
});
test('la ligasa devuelve un plásmido circular más grande con el gen y los dos sitios restaurados', () => {
  const r = ligar('correcta'); assert.equal(r.length, PLASMIDO.length + preparar('correcta').inserto.length);
  assert.equal(sitios(r, ENZIMAS.correcta, true).length, 2); assert.ok(r.includes(CODIFICANTE));
});
test('crecimiento logístico: arranca en N0, sube monótono y satura en K', () => {
  assert.ok(Math.abs(crecimiento(0) - CULTIVO.N0) < 1); let a = 0; for (let h = 0; h <= 16; h += .5) { const n = crecimiento(h); assert.ok(n >= a); assert.ok(n <= CULTIVO.K); a = n; }
  assert.ok(crecimiento(20) > .999 * CULTIVO.K);
  // al inicio duplica cada 20 min
  assert.ok(Math.abs(crecimiento(1 / 3) / crecimiento(0) - 2) < .001);
  assert.ok(Math.abs(crecimiento(horasHasta(.5)) - CULTIVO.K / 2) < CULTIVO.K * 1e-6);
});
test('la insulina es proporcional a las bacterias', () => { assert.equal(insulina(0), 0); assert.ok(Math.abs(insulina(2e9) / insulina(1e9) - 2) < 1e-12); assert.ok(insulina(CULTIVO.K) > 1e5); });

import { proceso, accion, cambiarEnzima, avanzar, medir, UMBRAL_INSULINA } from '../js/modelos/biotec.js';
test('el experimento exige el orden: cortar, pegar, introducir, cultivar', () => {
  const p = proceso(); assert.equal(accion(p, 'pegar').ok, false); assert.equal(accion(p, 'introducir').ok, false); assert.equal(accion(p, 'cultivar').ok, false); assert.equal(p.paso, 0);
  assert.ok(accion(p, 'cortar').ok); assert.equal(p.paso, 1); assert.ok(p.cortado); assert.equal(accion(p, 'cortar').ok, false);
  assert.equal(accion(p, 'introducir').ok, false); assert.ok(accion(p, 'pegar').ok); assert.ok(p.pegado && p.paso === 2);
  assert.ok(accion(p, 'introducir').ok); assert.equal(p.paso, 3); assert.equal(medir(p).bacterias, CULTIVO.N0); assert.equal(medir(p).insulina, 0);
  assert.ok(accion(p, 'cultivar').ok); assert.equal(p.paso, 4);
});
test('con la enzima equivocada no se pega y no hay insulina', () => {
  const p = proceso(); cambiarEnzima(p, 'otra'); assert.equal(p.enzima, 'otra'); const c = accion(p, 'cortar'); assert.ok(c.ok); assert.ok(c.nota);
  const r = accion(p, 'pegar'); assert.equal(r.ok, false); assert.match(r.motivo, /no encajan/); assert.equal(p.pegado, false); assert.equal(accion(p, 'introducir').ok, false);
  assert.equal(medir(p).exito, false); assert.equal(medir(p).insulina, 0);
  assert.ok(cambiarEnzima(p, 'correcta')); assert.equal(p.paso, 0); assert.equal(p.cortado, false);
});
test('cultivo: la insulina crece, pasa el umbral hacia las 5.6 h y llega a un tope', () => {
  const p = proceso(); for (const a of ['cortar', 'pegar', 'introducir', 'cultivar']) accion(p, a);
  let ex = null; for (let h = 0; h <= 14; h += .1) { p.horas = h; if (medir(p).exito) { ex = h; break; } } assert.ok(ex > 5.4 && ex < 5.8, String(ex));
  avanzar(p, 100); assert.equal(p.horas, 14); assert.ok(medir(p).exito); assert.ok(medir(p).bacterias > .999 * CULTIVO.K); assert.ok(medir(p).insulina >= UMBRAL_INSULINA);
  const q = proceso(); avanzar(q, 5); assert.equal(q.horas, 0);
});
