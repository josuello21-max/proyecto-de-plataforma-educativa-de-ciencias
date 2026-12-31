import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/modelos/luz.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);

test('Snell: n₁ sen θ₁ = n₂ sen θ₂, también en forma vectorial', () => {
  for (const [a, n1, n2] of [[10, 1, 1.5], [60, 1, 2.42], [30, 1.5, 1], [80, 1, 1.33]]) {
    const b = L.anguloRefraccion(a, n1, n2); cerca(n1 * Math.sin(a * L.RAD), n2 * Math.sin(b * L.RAD), 1e-12);
    const d = [Math.sin(a * L.RAD), -Math.cos(a * L.RAD)], v = L.refractar(d, [0, 1], n1, n2);
    cerca(Math.hypot(...v), 1, 1e-12); cerca(v[0], Math.sin(b * L.RAD), 1e-12); assert.ok(v[1] < 0);
  }
});
test('reflexión: el ángulo de salida es igual al de llegada', () => { const d = [Math.sin(.6), -Math.cos(.6)], r = L.reflejar(d, [0, 1]); cerca(r[0], d[0], 1e-12); cerca(r[1], -d[1], 1e-12); });
test('ángulo crítico: vidrio 1.5 → 41.8°, diamante 2.42 → 24.4°; más allá no hay refracción', () => {
  cerca(L.anguloCritico(1.5), 41.81, .01); cerca(L.anguloCritico(2.42), 24.41, .01);
  assert.equal(L.anguloRefraccion(42, 1.5, 1), null); assert.ok(L.anguloRefraccion(41.5, 1.5, 1) > 80);
  assert.equal(L.refractar([Math.sin(.8), -Math.cos(.8)], [0, 1], 1.5, 1), null);
});
test('Fresnel: 4 % de frente en el vidrio, 100 % en reflexión total y nada si no hay cambio de medio', () => { cerca(L.fresnel(0, 1, 1.5), .04, 1e-9); cerca(L.fresnel(0, 1.5, 1), .04, 1e-9); assert.equal(L.fresnel(50, 1.5, 1), 1); cerca(L.fresnel(40, 1, 1), 0, 1e-12); assert.ok(L.fresnel(85, 1, 1.5) > .5); });
test('lente: d = 2f → di = 2f y aumento −1; d < f → imagen virtual, derecha y mayor', () => {
  let r = L.lente(10, 20); cerca(r.di, 20, 1e-12); cerca(r.aumento, -1, 1e-12); assert.ok(r.real);
  r = L.lente(10, 5); cerca(r.di, -10, 1e-12); cerca(r.aumento, 2, 1e-12); assert.ok(!r.real);
  r = L.lente(10, 10); assert.equal(r.di, Infinity); assert.ok(!r.real);
  r = L.lente(8, 40); cerca(1 / 8, 1 / 40 + 1 / r.di, 1e-12);
});
test('Cauchy: el violeta tiene mayor índice y se desvía más que el rojo en el prisma', () => {
  assert.ok(L.indice(1.52, 400) > L.indice(1.52, 589) && L.indice(1.52, 589) > L.indice(1.52, 700));
  cerca(L.indice(1.52, 589), 1.52, 1e-9); assert.equal(L.indice(1, 400), 1);
  assert.ok(L.desviacion(50, L.indice(1.52, 400)) > L.desviacion(50, L.indice(1.52, 700)) + .5);
});
test('prisma: desviación mínima conocida δ = 2 asen(n sen 30°) − 60°', () => {
  const i = Math.asin(1.5 * .5) / L.RAD; cerca(L.desviacion(i, 1.5), 2 * i - 60, 1e-6);
  assert.ok(L.desviacion(i - 8, 1.5) > 2 * i - 60 && L.desviacion(i + 8, 1.5) > 2 * i - 60);
});
test('prisma: la ruta completa incluye la reflexión total interna', () => { const t = L.rayoPrisma(5, 1.6); assert.ok(t.reflexiones >= 1 && t.salida, JSON.stringify(t)); assert.equal(t.puntos.length, 3 + t.reflexiones); });
test('sin cambio de índice el rayo sigue recto', () => { const t = L.rayoPrisma(50, 1); cerca(L.desviacion(50, 1), 0, 1e-6); assert.equal(t.reflexiones, 0); });
test('colores: 450 nm es azul, 540 verde, 650 rojo', () => { const [a, v, r] = [450, 540, 650].map(L.colorOnda); assert.ok(a[2] > a[0] && a[2] > a[1]); assert.ok(v[1] > v[0] && v[1] > v[2]); assert.ok(r[0] > r[1] && r[0] > r[2]); });
test('prisma: con incidencia normal la luz sale tras reflejarse por dentro', () => { const t = L.rayoPrisma(0, 1.5); assert.ok(t.salida && t.reflexiones === 1); assert.ok(L.desviacion(0, 1.5) > 0); });
