import test from 'node:test'; import assert from 'node:assert/strict';
import { inicial, aplicar, cristalIgneo, ignea, PROCESOS, TIPOS } from '../js/modelos/rocas.js';
const ir = (e, ...ps) => { for (const p of ps) { const [n, l] = p.split(':'); const r = aplicar(e, n, l === undefined ? .5 : +l); assert.ok(r.ok, `${p}: ${r.motivo}`); } return e; };

test('más lento, cristales más grandes; muy rápido, vidrio', () => {
  assert.equal(cristalIgneo(0), 0); assert.equal(ignea(.1), 'obsidiana'); assert.equal(ignea(.5), 'basalto'); assert.equal(ignea(.9), 'granito');
  let antes = -1; for (let l = 0; l <= 1.0001; l += .05) { const c = cristalIgneo(l); assert.ok(c >= antes, `lento ${l}`); antes = c; }
  assert.ok(cristalIgneo(.5) < 1); assert.ok(cristalIgneo(1) >= 5);
});
test('solo las transiciones del ciclo son posibles', () => {
  const validas = { magma: ['enfriar'], ignea: ['fundir', 'erosionar', 'presion'], sedimento: ['fundir', 'compactar'], sedimentaria: ['fundir', 'erosionar', 'presion'], metamorfica: ['fundir', 'erosionar', 'presion'] };
  const camino = { magma: [], ignea: ['enfriar'], sedimento: ['enfriar', 'erosionar'], sedimentaria: ['enfriar', 'erosionar', 'compactar'], metamorfica: ['enfriar', 'presion'] };
  for (const t of TIPOS) for (const p of PROCESOS) {
    const e = ir(inicial(), ...camino[t]); assert.equal(e.tipo, t); const antes = JSON.stringify(e), r = aplicar(e, p);
    assert.equal(r.ok, validas[t].includes(p), `${t} → ${p}`); if (!r.ok) { assert.ok(r.motivo.length > 10); assert.equal(JSON.stringify(e), antes); }
  }
});
test('cada roca metamórfica depende de la roca de partida', () => {
  assert.equal(ir(inicial(), 'enfriar:0.9', 'presion').nombre, 'gneis'); assert.equal(ir(inicial(), 'enfriar:0.5', 'presion').nombre, 'anfibolita');
  assert.equal(ir(inicial(), 'enfriar', 'erosionar', 'compactar', 'presion', 'presion').nombre, 'cuarcita');
});
test('una vuelta completa visita los cinco tipos', () => {
  const e = ir(inicial(), 'enfriar:1', 'erosionar', 'compactar', 'presion', 'fundir'); assert.equal(e.vistos.length, 5); assert.equal(e.vueltas, 1); assert.equal(e.tipo, 'magma');
});
