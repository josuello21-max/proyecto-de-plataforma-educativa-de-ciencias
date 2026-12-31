import test from 'node:test'; import assert from 'node:assert/strict';
import { CATIONES, ANIONES, MOLECULAS, compuesto, proporcion, nombreStock, nombreIUPAC, analizar, angulo, tipoEnlace, simboloIon } from '../js/modelos/compuestos.js';

test('las 49 combinaciones son neutras, mínimas y tienen nombre', () => {
  let n = 0;
  for (const c in CATIONES) for (const a in ANIONES) {
    const [x, y] = proporcion(c, a), r = compuesto(c, a, x, y); n++;
    assert.ok(x >= 1 && x <= 3 && y >= 1 && y <= 3, `${c} ${a} ${x} ${y}`); assert.equal(r.carga, 0); assert.ok(r.neutro && r.minimo);
    assert.match(r.nombre, /^[a-záéíóú]+ de [a-z]+(\((II|III)\))?$/); assert.ok(r.iupac.includes(' de '));
  }
  assert.equal(n, 49);
});
test('nombres y fórmulas conocidos', () => {
  const caso = (c, a, f, n, i) => { const r = compuesto(c, a, ...proporcion(c, a)); assert.equal(r.formula, f); assert.equal(r.nombre, n); if (i) assert.equal(r.iupac, i); };
  caso('Na', 'Cl', 'NaCl', 'cloruro de sodio', 'cloruro de sodio');
  caso('Fe3', 'O', 'Fe₂O₃', 'óxido de hierro(III)', 'trióxido de dihierro');
  caso('Fe2', 'O', 'FeO', 'óxido de hierro(II)', 'monóxido de hierro');
  caso('Ca', 'OH', 'Ca(OH)₂', 'hidróxido de calcio', 'dihidróxido de calcio');
  caso('Al', 'SO4', 'Al₂(SO₄)₃', 'sulfato de aluminio', 'tris(sulfato) de dialuminio');
  caso('Na', 'SO4', 'Na₂SO₄', 'sulfato de sodio', 'sulfato de disodio');
  caso('Mg', 'NO3', 'Mg(NO₃)₂', 'nitrato de magnesio', 'bis(nitrato) de magnesio');
  caso('K', 'CO3', 'K₂CO₃', 'carbonato de potasio');
  caso('Al', 'S', 'Al₂S₃', 'sulfuro de aluminio', 'trisulfuro de dialuminio');
  caso('Na', 'O', 'Na₂O', 'óxido de sodio', 'óxido de disodio');
  assert.equal(nombreStock('Fe2', 'S'), 'sulfuro de hierro(II)'); assert.equal(nombreIUPAC('Fe2', 'S'), 'monosulfuro de hierro'); assert.equal(nombreIUPAC('Fe3', 'Cl'), 'tricloruro de hierro');
});
test('carga neta y proporción no mínima', () => {
  const r = compuesto('Ca', 'Cl', 1, 1); assert.equal(r.carga, 1); assert.equal(r.neutro, false); assert.equal(r.nombre, '');
  const s = compuesto('Na', 'Cl', 2, 2); assert.equal(s.neutro, true); assert.equal(s.minimo, false); assert.equal(s.nombre, '');
  assert.equal(simboloIon('Al'), 'Al³⁺'); assert.equal(simboloIon('SO4'), 'SO₄²⁻'); assert.equal(simboloIon('Cl'), 'Cl⁻');
});
test('geometrías reales', () => {
  assert.ok(Math.abs(angulo('H2O') - 104.5) < .01); assert.ok(Math.abs(angulo('NH3') - 107) < .01); assert.ok(Math.abs(angulo('CH4', 1, 3) - 109.47) < .05); assert.ok(Math.abs(angulo('CH4') - 109.47) < .05); assert.ok(Math.abs(angulo('CO2') - 180) < .01);
});
test('electronegatividad y polaridad', () => {
  const tipos = { H2O: 'covalente polar', NH3: 'covalente polar', HCl: 'covalente polar', CO2: 'covalente polar', CH4: 'covalente apolar', N2: 'covalente apolar' };
  for (const [m, t] of Object.entries(tipos)) assert.equal(analizar(m).tipo, t, m);
  assert.equal(analizar('H2O').dEN, 1.24); assert.equal(analizar('N2').dEN, 0); assert.equal(analizar('HCl').dEN, .96);
  assert.ok(analizar('H2O').q[0] < 0 && analizar('H2O').q[1] > 0); assert.ok(analizar('H2O').polar && analizar('NH3').polar && analizar('HCl').polar);
  assert.equal(analizar('CO2').polar, false); assert.equal(analizar('CH4').polar, false);
  assert.ok(analizar('H2O').dipolo[1] > 0, 'apunta hacia el oxígeno');
  assert.equal(tipoEnlace(compuesto('Na', 'Cl', 1, 1).dEN), 'iónico');
});
