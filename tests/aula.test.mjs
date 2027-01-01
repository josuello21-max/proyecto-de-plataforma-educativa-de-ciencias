import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../js/modelos/aula.js';
import { MUNDOS } from '../js/datos/lecciones.js';
import { GRADOS } from '../js/datos/curriculo.js';

const antiguo = () => ({ mudo: true, nivel: 'premedia', grado: 8, otraCosa: [1], mundos: { celula: { niveles: { premedia: { paso: 2, visto: 3, retos: [1], quiz: 2, fin: true } } }, 'mundo-retirado': { niveles: { primaria: { paso: 0, visto: 1, retos: [], quiz: null, fin: false } } } } });
const datos = () => A.migrar(null).perfiles[0].datos;
const adn = [['adn', 'premedia'], ['herencia', 'premedia']];
const tarea = (extra = {}) => A.armarTarea(MUNDOS, { titulo: 'Repaso de genética', grado: 9, mundos: adn, preguntas: 5, ...extra }).tarea;

test('el progreso antiguo pasa al primer perfil sin perder nada', () => {
  const viejo = antiguo(), e = A.migrar(structuredClone(viejo)), p = e.perfiles[0];
  assert.equal(e.perfiles.length, 1); assert.equal(e.actual, p.id); assert.equal(e.mudo, true);
  assert.deepEqual(p.datos.mundos, viejo.mundos);
  assert.equal(p.datos.nivel, 'premedia'); assert.equal(p.datos.grado, 8); assert.equal(p.grado, 8); assert.deepEqual(p.datos.otraCosa, [1]);
  assert.deepEqual(A.migrar(JSON.parse(JSON.stringify(e))), e, 'migrar dos veces no cambia nada');
  A.crearPerfil(e, { apodo: 'Ana', grado: 8 });
  assert.equal(e.perfiles.length, 1); assert.deepEqual(e.perfiles[0].datos.mundos, viejo.mundos);
});
test('lo guardado ilegible o raro no rompe nada', () => {
  for (const x of [null, 5, 'hola', [], { perfiles: 'no' }, { perfiles: [null, 3] }, { mundos: { a: 1, b: { niveles: { c: null } } } }]) {
    const e = A.migrar(x); assert.ok(e.perfiles.length >= 1); assert.ok(A.perfilActivo(e).datos.mundos);
  }
});
test('perfiles: apodo y grado obligatorios, cada uno con su avance, borrar deja uno', () => {
  const e = A.migrar(null);
  assert.ok(A.crearPerfil(e, { apodo: '   ', grado: 3 }).error);
  assert.ok(A.crearPerfil(e, { apodo: 'Ana', grado: 13 }).error);
  const a = A.crearPerfil(e, { apodo: 'x'.repeat(40), grado: 3 }).perfil;
  assert.equal(a.apodo.length, 24);
  a.datos.mundos.celula = { niveles: {} };
  const b = A.crearPerfil(e, { apodo: 'Beto', grado: 5 }).perfil;
  assert.equal(e.perfiles.length, 2); assert.deepEqual(b.datos.mundos, {});
  A.borrarPerfil(e, b.id); assert.equal(e.actual, a.id);
  A.borrarPerfil(e, a.id); assert.equal(e.perfiles.length, 1); assert.equal(e.perfiles[0].apodo, '');
});
test('el nivel sigue la etapa del grado y, si falta, el más cercano', () => {
  const m = ids => ({ niveles: ids.map(id => ({ id })) });
  assert.equal(A.nivelPara(m(['primaria', 'premedia', 'media']), 8).id, 'premedia');
  assert.equal(A.nivelPara(m(['primaria', 'media']), 7).id, 'primaria');
  assert.equal(A.nivelPara(m(['primaria', 'media']), 9).id, 'media');
  assert.equal(A.nivelPara(m(['premedia', 'media']), 2).id, 'premedia');
});
test('la ruta cuenta temas completados, en curso y retos, y propone el siguiente', () => {
  const d = datos(), r0 = A.rutaDe(MUNDOS, GRADOS, 9, d);
  assert.equal(r0.porcentaje, 0); assert.ok(r0.siguiente); assert.equal(r0.porEmpezar, r0.total);
  const { mundo, nivel } = r0.siguiente;
  d.mundos[mundo.id] = { niveles: { [nivel.id]: { paso: 0, visto: 1, retos: [], quiz: null, fin: false } } };
  assert.ok(A.rutaDe(MUNDOS, GRADOS, 9, d).enCurso >= 1);
  assert.equal(A.continuar(MUNDOS, d).mundo.id, mundo.id);
  d.mundos[mundo.id].niveles[nivel.id].fin = true;
  const r = A.rutaDe(MUNDOS, GRADOS, 9, d);
  assert.ok(r.completados >= 1 && r.porcentaje > 0); assert.notEqual(r.siguiente.mundo.id, mundo.id);
  assert.equal(A.continuar(MUNDOS, d), null);
  for (const g of GRADOS) { const x = A.rutaDe(MUNDOS, GRADOS, g.g, datos()); assert.equal(x.completados + x.enCurso + x.porEmpezar, x.total); }
});
test('el buscador ignora acentos y mayúsculas y combina filtros', () => {
  const ids = f => A.buscarMundos(MUNDOS, GRADOS, f).map(m => m.id);
  assert.ok(ids({ q: 'CELULA' }).includes('celula'));
  assert.deepEqual(ids({ q: 'célula' }), ids({ q: 'celula' }));
  assert.ok(A.buscarMundos(MUNDOS, GRADOS, { materia: 'fis', nivel: 'media' }).every(m => m.materia === 'fis' && m.niveles.some(n => n.id === 'media')));
  assert.equal(ids({ q: 'zzzz' }).length, 0);
});
test('nota panameña: de 1.0 a 5.0, se aprueba con 3.0', () => {
  assert.equal(A.nota(0, 10), 1); assert.equal(A.nota(10, 10), 5); assert.equal(A.nota(5, 10), 3); assert.equal(A.nota(1, 3), 2.3);
  assert.ok(A.aprobado(A.nota(5, 10))); assert.ok(!A.aprobado(A.nota(4, 10)));
});
test('las preguntas se reparten entre temas, sin repetir, y la semilla manda', () => {
  for (const g of GRADOS) {
    const banco = A.bancoGrado(MUNDOS, GRADOS, g.g), ids = A.elegirPreguntas(banco, 10, 42);
    assert.equal(ids.length, Math.min(10, new Set(banco.flat()).size)); assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(A.elegirPreguntas(banco, 10, 42), ids);
    if (banco.length >= 10) assert.ok(new Set(ids.map(id => banco.findIndex(t => t.includes(id)))).size >= 5);
  }
  const id = A.bancoGrado(MUNDOS, GRADOS, 9)[0][0], original = A.leerIdPregunta(MUNDOS, id).q;
  for (let s = 0; s < 20; s++) { const q = A.pregunta(MUNDOS, id, s); assert.equal(q.op[q.ok], original.op[original.ok]); assert.equal(q.porque[q.ok], original.porque[original.ok]); assert.deepEqual(A.pregunta(MUNDOS, id, s), q); }
  assert.equal(A.pregunta(MUNDOS, 'nada:x:0', 1), null); assert.equal(A.pregunta(MUNDOS, 'adn:premedia:0:1', 1), null);
});
test('corregir y fortalezas', () => {
  const ids = A.elegirPreguntas(A.bancoTarea(MUNDOS, adn), 10, 3), resp = ids.map((id, i) => i ? A.pregunta(MUNDOS, id, 3).ok : null);
  const r = A.corregir(MUNDOS, { ids, resp, semilla: 3 });
  assert.equal(r.aciertos, ids.length - 1); assert.deepEqual(r.errores, [ids[0]]);
  const f = A.fortalezas([{ grado: 9, porMundo: { adn: [5, 5], herencia: [0, 3] } }]);
  assert.deepEqual([f.fuertes[0].id, f.repasar[0].id], ['adn', 'herencia']);
});
test('tarea: ida y vuelta, texto hostil como simple texto, y códigos dañados', () => {
  const t = tarea({ titulo: '<img src=x onerror=alert(1)>\n\u202Eñandú' }), c = A.codigoTarea(t), r = A.leerTarea(MUNDOS, c);
  assert.deepEqual(r.datos, t); assert.ok(!/[\n\u202E]/.test(t.titulo)); assert.ok(c.length < 500);
  assert.deepEqual(A.leerTarea(MUNDOS, `  Profe:\n${c.slice(0, 30)}\n${c.slice(30)}  ¡suerte!`).datos, t, 'partido en líneas y con texto alrededor');
  assert.deepEqual(A.preguntasDeTarea(MUNDOS, r.datos), A.preguntasDeTarea(MUNDOS, t));
  const cambiado = c.slice(0, 20) + (c[20] === 'A' ? 'B' : 'A') + c.slice(21);
  for (const malo of ['', '   ', 'hola', c.slice(0, -3), cambiado, c.replace('T1', 'T2'), c.replace('T1', 'E1'), 'IST-T1.%%%.00000000', c + 'x'.repeat(A.MAX_CODIGO), null, 42]) {
    const x = A.leerTarea(MUNDOS, malo); assert.ok(x.error, String(malo).slice(0, 40)); assert.equal(x.datos, undefined);
  }
});
test('códigos con suma correcta pero contenido inválido se rechazan', () => {
  const base = { v: 1, i: 'abc', t: 'x', g: 9, m: [['adn', 1]], e: null };
  assert.ok(A.leerTarea(MUNDOS, A.codificar('T', base)).datos);
  for (const cambio of [{ v: 2 }, { g: 0 }, { g: '9' }, { t: 5 }, { t: 'x'.repeat(61) }, { t: '' }, { i: '<b>' }, { m: [] }, { m: Array(9).fill(['adn', 1]) }, { m: [['noexiste', 1]] }, { m: [['__proto__', 1]] }, { m: [['adn', 7]] }, { m: ['adn'] }, { m: [['adn', 1], ['adn', 2]] }, { e: [7, 1] }, { e: 'si' }])
    assert.ok(A.leerTarea(MUNDOS, A.codificar('T', { ...base, ...cambio })).error, JSON.stringify(cambio));
  for (const x of [null, [], 'a', 3]) assert.ok(A.leerTarea(MUNDOS, A.codificar('T', x)).error);
});
test('entrega: del estudiante a la tabla del docente', () => {
  const d = datos(), t = tarea();
  assert.ok(A.recibirTarea(d, t).tarea); assert.ok(A.recibirTarea(d, t).error);
  d.mundos.adn = { niveles: { premedia: { paso: 2, visto: 3, retos: [], quiz: 2, fin: true } } };
  const ids = A.preguntasDeTarea(MUNDOS, t);
  d.tareas[0].eval = { aciertos: ids.length - 1, total: ids.length, errores: [ids[0]] };
  assert.equal(A.avanceTarea(MUNDOS, d, d.tareas[0]).hechos, 2);
  const c = A.codigoEntrega(MUNDOS, d, d.tareas[0], '=HYPERLINK(1)', '2027-03-01'), e = A.leerEntrega(MUNDOS, c).datos;
  assert.equal(e.apodo, '=HYPERLINK(1)'); assert.equal(e.mundos[0].fin, true); assert.equal(e.evaluacion.nota, A.nota(ids.length - 1, ids.length));
  const docente = { entregas: [] };
  assert.deepEqual(A.guardarEntregas(docente, [e]), { nuevas: 1, cambiadas: 0 });
  assert.deepEqual(A.guardarEntregas(docente, [e]), { nuevas: 0, cambiadas: 1 });
  const r = A.resumenEntregas(docente.entregas);
  assert.equal(r.estudiantes, 1); assert.deepEqual(r.errores, [{ id: ids[0], n: 1 }]);
  const tsv = A.tablaTSV(docente.entregas).split('\n');
  assert.equal(tsv.length, 2); assert.equal(tsv[1].split('\t')[0], "'=HYPERLINK(1)");
  assert.equal(A.separarCodigos(`uno: ${c}\ndos: ${c}`).length, 2);
});
test('respaldo: ida y vuelta, unir sin perder y tamaño dentro del límite', () => {
  const e = A.migrar(antiguo());
  const p = A.crearPerfil(e, { apodo: 'Ana', grado: 8, color: 2, figura: 'sol' }).perfil;
  delete p.datos.mundos['mundo-retirado'];
  p.datos.ultimo = { m: 'celula', n: 'premedia' };
  A.recibirTarea(p.datos, tarea(), '2027-01-02');
  A.anotarIntento(p.datos, { fecha: '2027-01-03', grado: 8, modo: 'examen', semilla: 1, aciertos: 5, total: 10, nota: 3, porMundo: { celula: [5, 10] } });
  const r = A.leerRespaldo(MUNDOS, A.codigoRespaldo(MUNDOS, p)).datos;
  assert.deepEqual(r.datos.mundos, p.datos.mundos); assert.equal(r.datos.tareas[0].id, p.datos.tareas[0].id); assert.equal(r.datos.historial[0].nota, 3); assert.deepEqual(r.datos.ultimo, p.datos.ultimo);
  const limpio = A.migrar(null);
  A.restaurar(limpio, r); assert.equal(limpio.perfiles.length, 1); assert.equal(limpio.perfiles[0].apodo, 'Ana');
  limpio.perfiles[0].datos.mundos.adn = { niveles: { media: { paso: 0, visto: 1, retos: [], quiz: null, fin: false } } };
  A.restaurar(limpio, A.leerRespaldo(MUNDOS, A.codigoRespaldo(MUNDOS, p)).datos);
  assert.equal(limpio.perfiles.length, 1); assert.ok(limpio.perfiles[0].datos.mundos.adn && limpio.perfiles[0].datos.mundos.celula); assert.equal(limpio.perfiles[0].datos.historial.length, 1);
  // el peor caso: todo terminado y el historial lleno
  for (const m of MUNDOS) p.datos.mundos[m.id] = { niveles: Object.fromEntries(m.niveles.map(n => [n.id, { paso: 9, visto: 9, retos: n.pasos.map((_, i) => i), quiz: 3, fin: true }])) };
  for (let i = 0; i < 40; i++) A.anotarIntento(p.datos, { fecha: '2027-01-03', grado: 8, modo: 'examen', aciertos: 5, total: 10, porMundo: Object.fromEntries(MUNDOS.slice(i, i + 10).map(m => [m.id, [1, 1]])) });
  const grande = A.codigoRespaldo(MUNDOS, p);
  assert.ok(grande.length <= A.MAX_CODIGO, `${grande.length}`); assert.ok(A.leerRespaldo(MUNDOS, grande).datos);
  assert.ok(A.leerRespaldo(MUNDOS, A.codificar('R', { v: 1, id: 'a', a: '', g: null, c: 0, f: 'hoja', p: [['x', 0, 0, 0, [], -1, 0]], h: [], k: [] })).error);
});
