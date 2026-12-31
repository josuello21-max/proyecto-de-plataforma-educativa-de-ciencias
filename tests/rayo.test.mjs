import test from 'node:test'; import assert from 'node:assert/strict';
import { K, coulomb, campoSuelo, campoEn, retardo, cargaCritica, descarga, nube, cargar, E_UMBRAL, E_UMBRAL_PUNTA } from '../js/modelos/rayo.js';

const cerca = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('Coulomb: 1 µC y 1 µC a 1 m = 8.99 mN, repulsiva', () => cerca(coulomb(1e-6, 1e-6, 1), 8.99e-3, 1e-8));
test('cargas opuestas se atraen', () => assert.ok(coulomb(2e-6, -3e-6, .5) < 0));
test('inverso del cuadrado', () => { cerca(coulomb(1e-6, 1e-6, .5) / coulomb(1e-6, 1e-6, 1), 4, 1e-9); cerca(campoSuelo(10, 1000) / campoSuelo(10, 2000), 4, 1e-9); });
test('campo con carga imagen: E = 2kQ/h²', () => cerca(campoSuelo(10, 2000), 2 * K * 10 / 4e6, 1e-6));
test('el campo de las cargas coincide con Coulomb', () => { const [x, y] = campoEn([{ q: 1e-6, x: 0, y: 0 }], 2, 0); cerca(x, K * 1e-6 / 4, 1e-6); cerca(y, 0, 1e-9); });
test('retardo del trueno: 3.43 km = 10 s', () => cerca(retardo(3430), 10, 1e-9));
test('descarga al superar el umbral; el pararrayos la adelanta', () => {
  for (const h of [1000, 2000, 5000]) for (const p of [false, true]) { const Q = cargaCritica(h, p); assert.ok(descarga(Q * 1.01, h, p)); assert.ok(!descarga(Q * .99, h, p)); }
  assert.ok(cargaCritica(2000, true) < cargaCritica(2000, false)); assert.ok(E_UMBRAL_PUNTA >= 10e3 && E_UMBRAL <= 20e3);
  cerca(cargaCritica(2000), 4.449, .01); cerca(cargaCritica(5000), 27.81, .02);
});
test('la nube no lanza rayos por debajo de la carga crítica y sí por encima, con pausa', () => {
  const s = nube(), p = { meta: 4, h: 2000, pararrayos: false };
  for (let i = 0; i < 600; i++) assert.equal(cargar(s, p, .05), false);
  cerca(s.Q, 4, 1e-6);
  p.meta = 30; const tiempos = []; for (let i = 0; i < 600; i++) if (cargar(s, p, .05)) tiempos.push(i * .05);
  assert.ok(s.rayos >= 3); assert.equal(s.enPararrayos, 0);
  for (let i = 1; i < tiempos.length; i++) assert.ok(tiempos[i] - tiempos[i - 1] >= 3.9);
  p.pararrayos = true; const antes = s.rayos; for (let i = 0; i < 300; i++) cargar(s, p, .05);
  assert.equal(s.enPararrayos, s.rayos - antes); assert.ok(s.enPararrayos > 0);
});
