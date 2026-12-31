import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../js/modelos/digestion.js';

const recorrer = (comida, enz, f) => { const s = D.crearDigestion(comida); while (s.etapa < D.FIN) { D.siguiente(s, enz); f?.(s); } return s; };

test('las masas nunca son negativas, lo sin digerir solo baja y lo absorbido solo sube', () => {
  for (const c of Object.keys(D.COMIDAS)) {
    const s = D.crearDigestion(c); let antes = D.fracciones(s);
    while (s.etapa < D.FIN) {
      const e = s.etapa; while (s.etapa === e && s.t < D.ORGANOS[e].horas - 1e-9) {
        D.digerir(s, D.ORGANOS[e].horas / 17); const f = D.fracciones(s);
        for (const m of D.NUTRIENTES) { assert.ok(s.sin[m] >= 0 && s.libre[m] >= 0 && s.abs[m] >= 0); assert.ok(f[m] <= antes[m] + 1e-12); assert.ok(Math.abs(s.sin[m] + s.libre[m] + s.abs[m] - s.inicial[m]) < 1e-9, 'conservación'); }
        assert.ok(f.absorbido >= antes.absorbido - 1e-12); antes = f;
      }
      D.siguiente(s);
    }
  }
});
test('el arroz empieza a digerirse en la boca; el pollo, en el estómago', () => {
  const a = D.siguiente(D.crearDigestion('arroz')); assert.ok(D.fracciones(a).almidon < .93);
  const p = D.siguiente(D.crearDigestion('pollo')); assert.equal(D.fracciones(p).proteina, 1);
  D.siguiente(p); assert.equal(D.fracciones(p).proteina, 1); D.siguiente(p); assert.ok(D.fracciones(p).proteina < .9);
});
test('sin enzimas casi nada se absorbe; con enzimas, casi todo', () => {
  for (const c of Object.keys(D.COMIDAS)) { assert.ok(D.fracciones(recorrer(c, false)).absorbido < .1, c); assert.ok(D.fracciones(recorrer(c, true)).absorbido > .85, c); }
});
test('pH y tiempos típicos', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(D.phDe), [6.8, 6.8, 2, 7.5, 6.8]);
  const s = recorrer('arroz', true); assert.ok(s.horas > 36 && s.horas < 38, `${s.horas}`);
});
