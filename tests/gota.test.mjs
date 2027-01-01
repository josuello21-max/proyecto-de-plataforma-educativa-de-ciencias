import test from 'node:test'; import assert from 'node:assert/strict';
import { inicial, total, paso, llover, reparto, evaporacion, sobreTierra, turbidez, gota, pasoGota, nivelLago, MIN_LLOVER, UMBRAL_LLUVIA, DIAS_POR_SEGUNDO } from '../js/modelos/gota.js';
const azar = (a = 1) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const P = { calor: .6, viento: .5, bosque: .7 };
const correr = (s, p, seg, dt = .05) => { for (let i = 0; i < seg / dt; i++) paso(s, p, dt * DIAS_POR_SEGUNDO); return s; };

test('la masa de agua se conserva aunque cambien los controles', () => {
  const s = inicial(), t0 = total(s), R = azar(3);
  for (let i = 0; i < 20000; i++) {
    const p = { calor: R(), viento: R() * 2 - 1, bosque: R() }; if (R() < .02) llover(s); paso(s, p, R() * .2);
    assert.ok(Math.abs(total(s) - t0) < 1e-6);
    for (const k of ['mar', 'vapor', 'nube', 'rio', 'acuifero', 'lago']) assert.ok(s[k] >= 0, k);
  }
});
test('el reparto de la lluvia suma 100 %', () => { for (const b of [0, .3, .7, 1]) { const r = reparto(b); assert.ok(Math.abs(r.infiltracion + r.intercepcion + r.escorrentia - 1) < 1e-12); } });
test('el bosque aumenta la infiltración y reduce escorrentía y turbidez', () => {
  assert.ok(reparto(1).infiltracion > reparto(0).infiltracion + .4); assert.ok(reparto(1).escorrentia < reparto(0).escorrentia - .4);
  for (const l of [true, false]) assert.ok(turbidez(1, l) < turbidez(0, l));
  const a = correr(inicial(), { ...P, bosque: 0 }, 200), b = correr(inicial(), { ...P, bosque: 1 }, 200);
  assert.ok(b.acuifero > a.acuifero * 1.5); assert.ok(b.turbidez < a.turbidez);
});
test('más sol y más viento evaporan más; valores tropicales razonables', () => {
  assert.ok(evaporacion(1, 0) > evaporacion(0, 0)); assert.ok(evaporacion(.5, -1) > evaporacion(.5, 0));
  assert.ok(evaporacion(0, 0) >= 1 && evaporacion(1, 1) <= 10);
});
test('el viento decide dónde llueve', () => { assert.equal(sobreTierra(-1), 0); assert.equal(sobreTierra(1), 1); assert.ok(sobreTierra(0) > .4); });
test('no se puede hacer llover sin nube; con nube sí y empieza sola al llenarse', () => {
  const s = inicial(); s.nube = MIN_LLOVER - 1; assert.equal(llover(s), false); s.nube = MIN_LLOVER + 1; assert.equal(llover(s), true);
  const t = inicial(); let llovio = false, max = 0; for (let i = 0; i < 2000; i++) { paso(t, P, .02); llovio ||= t.lloviendo; max = Math.max(max, t.nube); } assert.ok(llovio); assert.ok(max < UMBRAL_LLUVIA + 1);
});
test('el nivel del lago queda entre 0 y 1', () => { const s = correr(inicial(), { calor: 1, viento: 1, bosque: 0 }, 400); assert.ok(nivelLago(s) > .5 && nivelLago(s) <= 1); });
const viaje = (p, seg, semilla = 1) => { const s = inicial(), g = gota(), R = azar(semilla), vistas = new Set([g.etapa]); for (let i = 0; i < seg * 20; i++) { paso(s, p, .05 * DIAS_POR_SEGUNDO); pasoGota(g, s, p, .05, R); vistas.add(g.etapa); } return { g, vistas }; };
test('la gota completa el ciclo y pasa por todas las etapas', () => {
  const { g, vistas } = viaje(P, 600);
  assert.deepEqual([...vistas].sort(), ['lluvia', 'mar', 'nube', 'río', 'subsuelo', 'vapor']); assert.ok(g.vueltas >= 5);
});
test('aun con poco sol la gota termina saliendo del mar y lloviendo', () => assert.ok(viaje({ calor: 0, viento: 0, bosque: .5 }, 200).g.vueltas >= 1));
test('con viento hacia el mar la gota nunca pisa tierra', () => { const { vistas, g } = viaje({ ...P, viento: -1 }, 300); assert.ok(!vistas.has('río') && !vistas.has('subsuelo')); assert.ok(g.vueltas > 0); });
