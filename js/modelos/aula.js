// Lógica de la plataforma sin DOM: perfiles, ruta por grado, evaluación, tareas y códigos de texto.
// Los mundos y grados llegan como parámetros; todo código pegado se trata como texto no confiable.

export const NIVELES = ['primaria', 'premedia', 'media'];
export const COLORES = ['#ff5a3c', '#ffc45c', '#8fdc86', '#74b9ff', '#c7a6ff', '#ff8fb3'];
export const FIGURAS = ['hoja', 'gota', 'estrella', 'sol', 'luna', 'atomo'];
export const MAX_PERFILES = 12;
export const MAX_CODIGO = 20000;
const MAX_HISTORIAL = 30, MAX_TAREAS = 20, MAX_ENTREGAS = 200;

const esObjeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const entero = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const lista = x => Array.isArray(x) ? x : [];

/** Texto ajeno → una sola línea, sin caracteres de control ni marcas de dirección, y recortado. */
export const limpiar = (s, max) => typeof s === 'string'
  ? [...s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim()
  : '';
export const normalizar = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const nuevoId = (azar = Math.random) => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(azar() * 32)]).join('');
export const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- estado guardado ----------
function arreglarDatos(d) {
  d = esObjeto(d) ? d : {};
  if (!esObjeto(d.mundos)) d.mundos = {};
  for (const [id, m] of Object.entries(d.mundos)) {
    if (!esObjeto(m)) { delete d.mundos[id]; continue; }
    if (!esObjeto(m.niveles)) m.niveles = {};
    for (const [n, a] of Object.entries(m.niveles)) {
      if (!esObjeto(a)) { delete m.niveles[n]; continue; }
      a.paso = entero(a.paso, 0, 999) ? a.paso : 0;
      a.visto = entero(a.visto, 0, 999) ? a.visto : 0;
      a.retos = lista(a.retos).filter(x => entero(x, 0, 999));
      a.quiz = entero(a.quiz, 0, 999) ? a.quiz : null;
      a.fin = !!a.fin;
    }
  }
  d.historial = lista(d.historial).filter(h => esObjeto(h) && entero(h.total, 1, 40) && entero(h.aciertos, 0, h.total));
  d.tareas = lista(d.tareas).filter(t => esObjeto(t) && typeof t.id === 'string' && Array.isArray(t.mundos));
  if (!esObjeto(d.examen) || !Array.isArray(d.examen.ids)) delete d.examen;
  return d;
}
const perfilNuevo = ({ id = nuevoId(), apodo = '', grado = null, color = 0, figura = 'hoja', datos } = {}) => ({
  id, apodo: limpiar(apodo, 24), grado: entero(grado, 1, 12) ? grado : null,
  color: entero(color, 0, COLORES.length - 1) ? color : 0, figura: FIGURAS.includes(figura) ? figura : 'hoja', datos: arreglarDatos(datos)
});

/** Convierte lo guardado (formato antiguo, actual o nada) al estado actual sin perder progreso. */
export function migrar(crudo) {
  const r = esObjeto(crudo) ? crudo : {};
  let e;
  if (Array.isArray(r.perfiles)) {
    const perfiles = r.perfiles.filter(esObjeto).map(p => perfilNuevo({ ...p, id: typeof p.id === 'string' && p.id ? p.id : nuevoId() }));
    e = { version: 2, mudo: !!r.mudo, actual: r.actual, perfiles };
  } else {
    // formato antiguo: { mundos, mudo, nivel, grado } — todo lo demás pasa al primer perfil
    const { mudo, version, calidad, ...datos } = r;
    e = { version: 2, mudo: !!mudo, actual: null, perfiles: [perfilNuevo({ grado: datos.grado, datos })] };
  }
  e.calidad = ['alta', 'ligera'].includes(r.calidad) ? r.calidad : 'auto'; // del equipo, no del perfil
  if (!e.perfiles.length) e.perfiles.push(perfilNuevo());
  if (!e.perfiles.some(p => p.id === e.actual)) e.actual = e.perfiles[0].id;
  const d = esObjeto(r.docente) ? r.docente : {};
  e.docente = { tareas: lista(d.tareas).filter(t => esObjeto(t) && typeof t.id === 'string' && Array.isArray(t.mundos)), entregas: lista(d.entregas).filter(x => esObjeto(x) && Array.isArray(x.mundos) && typeof x.apodo === 'string') };
  return e;
}
export const perfilActivo = e => e.perfiles.find(p => p.id === e.actual) ?? e.perfiles[0];
export const sinProgreso = d => !Object.values(d.mundos).some(m => Object.values(m.niveles).some(a => a.visto || a.fin || a.retos.length)) && !d.historial.length && !d.tareas.length;
/** El perfil inicial, aún sin apodo: el primero que se crea lo ocupa y hereda su progreso. */
export const esAnonimo = p => !p.apodo;

export function crearPerfil(e, { apodo, grado, color, figura }) {
  apodo = limpiar(apodo, 24);
  if (!apodo) return { error: 'Escribe un apodo de 1 a 24 caracteres.' };
  if (!entero(grado, 1, 12)) return { error: 'Elige tu grado.' };
  let p = e.perfiles.length === 1 && esAnonimo(e.perfiles[0]) ? e.perfiles[0] : null;
  if (p) Object.assign(p, { apodo, grado, color: color ?? 0, figura: figura ?? 'hoja' });
  else {
    if (e.perfiles.length >= MAX_PERFILES) return { error: `Caben hasta ${MAX_PERFILES} perfiles en un dispositivo.` };
    e.perfiles.push(p = perfilNuevo({ apodo, grado, color, figura }));
  }
  p.datos.grado = grado;
  e.actual = p.id;
  return { perfil: p };
}
export function borrarPerfil(e, id) {
  e.perfiles = e.perfiles.filter(p => p.id !== id);
  if (!e.perfiles.length) e.perfiles.push(perfilNuevo());
  if (!e.perfiles.some(p => p.id === e.actual)) e.actual = e.perfiles[0].id;
}

// ---------- ruta ----------
const etapaDe = g => g <= 6 ? 0 : g <= 9 ? 1 : 2;
/** El nivel del mundo que corresponde al grado; si no existe, el más cercano. */
export function nivelPara(mundo, grado) {
  const quiero = etapaDe(grado), hacia = grado <= 7 || grado === 10 ? -1 : 1;
  const dist = n => { const i = NIVELES.indexOf(n.id), d = Math.abs(i - quiero); return d * 2 + (d && Math.sign(i - quiero) !== hacia ? 1 : 0); };
  return [...mundo.niveles].sort((a, b) => dist(a) - dist(b))[0];
}
export function estadoMundo(datos, mundo, nivel) {
  const a = datos.mundos[mundo.id]?.niveles?.[nivel.id];
  if (a?.fin) return { estado: 'completado', fraccion: 1 };
  if (a && (a.visto || a.retos.length)) return { estado: 'curso', fraccion: Math.min(1, a.visto / Math.max(1, nivel.pasos.length)) };
  const otro = Object.values(datos.mundos[mundo.id]?.niveles ?? {}).some(x => x.visto || x.fin);
  return { estado: otro ? 'curso' : 'nuevo', fraccion: 0 };
}
export function rutaDe(MUNDOS, GRADOS, grado, datos) {
  const por = new Map(MUNDOS.map(m => [m.id, m]));
  const temas = (GRADOS.find(g => g.g === grado)?.temas ?? []).map(t => {
    const mundos = t.mundos.filter(id => por.has(id)).map(id => { const mundo = por.get(id), nivel = nivelPara(mundo, grado); return { mundo, nivel, ...estadoMundo(datos, mundo, nivel) }; });
    const estado = !mundos.length ? 'sin' : mundos.some(m => m.estado === 'completado') ? 'completado' : mundos.some(m => m.estado === 'curso') ? 'curso' : 'nuevo';
    return { area: t.area, t: t.t, mundos, estado };
  });
  // el sendero agrupa por área, en el orden en que cada una aparece en el programa
  const areas = [...new Set(temas.map(t => t.area))];
  temas.sort((a, b) => areas.indexOf(a.area) - areas.indexOf(b.area));
  const con = temas.filter(t => t.estado !== 'sin'), cuenta = e => con.filter(t => t.estado === e).length;
  const unicos = new Map(con.flatMap(t => t.mundos).map(x => [x.mundo.id, x]));
  let retos = 0, retosTotal = 0;
  for (const { mundo, nivel } of unicos.values()) {
    const a = datos.mundos[mundo.id]?.niveles?.[nivel.id];
    nivel.pasos.forEach((p, i) => { if (p.reto) { retosTotal++; if (a?.retos.includes(i)) retos++; } });
  }
  // lo último que abrió, si sigue sin terminar; si no, lo que está en curso; si no, el primer tema nuevo
  const pendiente = t => t.mundos.find(m => m.estado === 'curso') ?? t.mundos.find(m => m.estado !== 'completado');
  let tema = con.find(t => t.estado !== 'completado' && t.mundos.some(m => m.mundo.id === datos.ultimo?.m && m.estado === 'curso'));
  let paso = tema?.mundos.find(m => m.mundo.id === datos.ultimo.m);
  if (!tema) { tema = con.find(t => t.estado === 'curso') ?? con.find(t => t.estado === 'nuevo'); paso = tema && pendiente(tema); }
  const completados = cuenta('completado');
  return { temas, total: con.length, completados, enCurso: cuenta('curso'), porEmpezar: cuenta('nuevo'), porcentaje: con.length ? Math.round(completados / con.length * 100) : 0, retos, retosTotal, siguiente: tema ? { tema, indice: temas.indexOf(tema), ...paso } : null };
}
/** «Continúa donde quedaste»: el último mundo abierto sin terminar, o cualquiera a medias. */
export function continuar(MUNDOS, datos) {
  const mirar = (id, n) => {
    const mundo = MUNDOS.find(m => m.id === id), nivel = mundo?.niveles.find(x => x.id === n), a = datos.mundos[id]?.niveles?.[n];
    return nivel && a && a.visto && !a.fin ? { mundo, nivel, visto: Math.min(a.visto, nivel.pasos.length), total: nivel.pasos.length } : null;
  };
  const u = datos.ultimo && mirar(datos.ultimo.m, datos.ultimo.n);
  if (u) return u;
  for (const [id, m] of Object.entries(datos.mundos).reverse()) for (const n of Object.keys(m.niveles)) { const x = mirar(id, n); if (x) return x; }
  return null;
}
export function buscarMundos(MUNDOS, GRADOS, { q = '', materia = '', nivel = '' } = {}) {
  const temas = new Map();
  for (const g of GRADOS) for (const t of g.temas) for (const id of t.mundos) temas.set(id, `${temas.get(id) ?? ''} ${t.t}`);
  const palabras = normalizar(q).split(/\s+/).filter(Boolean);
  return MUNDOS.filter(m => (!materia || m.materia === materia) && (!nivel || m.niveles.some(n => n.id === nivel))).filter(m => {
    const texto = normalizar(`${m.titulo} ${m.resumen} ${m.id} ${temas.get(m.id) ?? ''}`);
    return palabras.every(p => texto.includes(p));
  });
}

// ---------- evaluación ----------
export const nota = (aciertos, total) => total ? Math.round((1 + 4 * aciertos / total) * 10) / 10 : 1;
export const aprobado = n => n >= 3;
export function generador(semilla) {
  let a = semilla >>> 0;
  return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function barajar(l, azar) {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
const idsDe = (mundo, nivel) => (nivel.quiz ?? []).map((_, i) => `${mundo.id}:${nivel.id}:${i}`);
/** Banco del grado: un grupo de identificadores por tema. */
export function bancoGrado(MUNDOS, GRADOS, grado) {
  const por = new Map(MUNDOS.map(m => [m.id, m]));
  return (GRADOS.find(g => g.g === grado)?.temas ?? []).map(t => t.mundos.filter(id => por.has(id)).flatMap(id => idsDe(por.get(id), nivelPara(por.get(id), grado)))).filter(g => g.length);
}
export function bancoTarea(MUNDOS, pares) {
  return pares.map(([id, n]) => { const m = MUNDOS.find(x => x.id === id), v = m?.niveles.find(x => x.id === n); return v ? idsDe(m, v) : []; }).filter(g => g.length);
}
/** Elige n preguntas sin repetir, dando una vuelta por los grupos antes de volver a uno. */
export function elegirPreguntas(grupos, n, semilla) {
  const azar = generador(semilla), colas = barajar(grupos, azar).map(g => barajar(g, azar)), vistas = new Set();
  while (vistas.size < n) {
    let algo = false;
    for (const c of colas) {
      while (c.length && vistas.has(c.at(-1))) c.pop();
      if (c.length && vistas.size < n) { vistas.add(c.pop()); algo = true; }
    }
    if (!algo) break;
  }
  return [...vistas];
}
export function leerIdPregunta(MUNDOS, id) {
  if (typeof id !== 'string') return null;
  const [m, n, i, ...resto] = id.split(':'), mundo = MUNDOS.find(x => x.id === m), nivel = mundo?.niveles.find(x => x.id === n), q = /^\d{1,2}$/.test(i) ? nivel?.quiz?.[+i] : null;
  return q && !resto.length ? { mundo, nivel, q } : null;
}
/** La pregunta con las opciones barajadas: la misma semilla da siempre el mismo orden. */
export function pregunta(MUNDOS, id, semilla) {
  const r = leerIdPregunta(MUNDOS, id);
  if (!r) return null;
  const orden = barajar(r.q.op.map((_, i) => i), generador(semilla ^ fnv(id)));
  return { id, mundo: r.mundo, nivel: r.nivel, p: r.q.p, op: orden.map(i => r.q.op[i]), porque: orden.map(i => r.q.porque[i]), ok: orden.indexOf(r.q.ok) };
}
export function corregir(MUNDOS, examen) {
  const filas = examen.ids.map((id, k) => { const q = pregunta(MUNDOS, id, examen.semilla); return q && { q, r: examen.resp[k] ?? null, bien: examen.resp[k] === q.ok }; }).filter(Boolean);
  const porMundo = {};
  for (const f of filas) { const p = porMundo[f.q.mundo.id] ??= [0, 0]; if (f.bien) p[0]++; p[1]++; }
  const aciertos = filas.filter(f => f.bien).length;
  return { filas, aciertos, total: filas.length, nota: nota(aciertos, filas.length), porMundo, errores: filas.filter(f => !f.bien).map(f => f.q.id) };
}
export function anotarIntento(datos, intento) {
  datos.historial = [...datos.historial, intento].slice(-MAX_HISTORIAL);
}
/** Fortalezas (80 % o más) y temas por repasar (menos de 60 %) en los últimos intentos. */
export function fortalezas(historial, grado) {
  const suma = {};
  for (const h of historial.filter(h => !grado || h.grado === grado).slice(-10)) for (const [id, [a, t]] of Object.entries(h.porMundo ?? {})) { const s = suma[id] ??= [0, 0]; s[0] += a; s[1] += t; }
  const filas = Object.entries(suma).map(([id, [a, t]]) => ({ id, a, t, f: a / t }));
  return { fuertes: filas.filter(x => x.f >= .8).sort((a, b) => b.f - a.f || b.t - a.t), repasar: filas.filter(x => x.f < .6).sort((a, b) => a.f - b.f || b.t - a.t) };
}

// ---------- códigos de texto ----------
export function fnv(s) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h >>> 0;
}
const aB64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const deB64 = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)));
const TIPOS = { T: 'de tarea', E: 'de entrega', R: 'de respaldo' };
export function codificar(tipo, obj) {
  const cuerpo = aB64(JSON.stringify(obj));
  return `IST-${tipo}1.${cuerpo}.${fnv(cuerpo).toString(16).padStart(8, '0')}`;
}
const CODIGO = /IST-([A-Z])(\d+)\.([A-Za-z0-9_\-\s]*)\.((?:\s*[0-9a-fA-F]){8})/;
/** Separa los códigos de un texto pegado (aunque vengan partidos en varias líneas o con texto alrededor). */
export const separarCodigos = texto => String(texto).split(/(?=IST-[A-Z]\d)/).map(s => s.trim()).filter(s => s.startsWith('IST-'));

class Fallo extends Error { }
const exigir = (c, m = 'El código está incompleto o dañado. Cópialo de nuevo, entero.') => { if (!c) throw new Fallo(m); };
function abrir(texto, tipo) {
  exigir(typeof texto === 'string' && texto.trim(), 'Pega primero el código.');
  exigir(texto.length <= MAX_CODIGO, 'El texto es demasiado largo para ser un código de Istmo.');
  const m = texto.match(CODIGO);
  exigir(m, /IST-/.test(texto) ? undefined : 'Eso no es un código de Istmo: deben empezar por «IST-».');
  const [, t, version, cuerpoSucio, sumaSucia] = m;
  exigir(t === tipo, TIPOS[t] ? `Ese es un código ${TIPOS[t]}; aquí va uno ${TIPOS[tipo]}.` : undefined);
  exigir(version === '1', 'Ese código es de una versión de Istmo que esta página no entiende.');
  const cuerpo = cuerpoSucio.replace(/\s/g, ''), suma = sumaSucia.replace(/\s/g, '').toLowerCase();
  exigir(fnv(cuerpo).toString(16).padStart(8, '0') === suma, 'El código no coincide con su suma de verificación: le falta o le sobra algo. Cópialo de nuevo.');
  let o;
  try { o = JSON.parse(deB64(cuerpo)); } catch { exigir(false); }
  exigir(esObjeto(o) && o.v === 1);
  return o;
}
const intentar = f => { try { return { datos: f() }; } catch (e) { if (e instanceof Fallo) return { error: e.message }; return { error: 'El código está incompleto o dañado. Cópialo de nuevo, entero.' }; } };
const DESCONOCIDO = 'El código menciona un mundo que esta versión de Istmo no tiene.';
function parMundo(MUNDOS, id, n) {
  const mundo = typeof id === 'string' ? MUNDOS.find(m => m.id === id) : null;
  exigir(mundo, DESCONOCIDO);
  exigir(entero(n, 0, 2) && mundo.niveles.some(x => x.id === NIVELES[n]), DESCONOCIDO);
  return [id, NIVELES[n]];
}
const texto = (x, max, vacio = false) => { exigir(typeof x === 'string' && [...x].length <= max); const s = limpiar(x, max); exigir(vacio || s); return s; };
const idCorto = x => { exigir(typeof x === 'string' && /^[a-z0-9]{1,12}$/.test(x)); return x; };

// ----- tarea -----
export function armarTarea(MUNDOS, { titulo, grado, mundos, preguntas }, azar = Math.random) {
  titulo = limpiar(titulo, 60);
  if (!titulo) return { error: 'Ponle un título a la tarea.' };
  if (!entero(grado, 1, 12)) return { error: 'Elige el grado.' };
  if (!mundos?.length || mundos.length > 8) return { error: 'Elige de 1 a 8 mundos.' };
  const evaluacion = preguntas ? { n: preguntas === 5 ? 5 : 10, semilla: Math.floor(azar() * 2 ** 31) } : null;
  return { tarea: { id: nuevoId(azar), titulo, grado, mundos: mundos.map(([m, n]) => [m, n]), evaluacion } };
}
const aTarea = t => ({ v: 1, i: t.id, t: t.titulo, g: t.grado, m: t.mundos.map(([m, n]) => [m, NIVELES.indexOf(n)]), e: t.evaluacion ? [t.evaluacion.n, t.evaluacion.semilla] : null });
export const codigoTarea = t => codificar('T', aTarea(t));
function deTarea(MUNDOS, o) {
  exigir(entero(o.g, 1, 12) && Array.isArray(o.m) && entero(o.m.length, 1, 8));
  const mundos = o.m.map(p => { exigir(Array.isArray(p)); return parMundo(MUNDOS, p[0], p[1]); });
  exigir(new Set(mundos.map(p => p[0])).size === mundos.length);
  let evaluacion = null;
  if (o.e != null) { exigir(Array.isArray(o.e) && (o.e[0] === 5 || o.e[0] === 10) && entero(o.e[1], 0, 2 ** 31)); evaluacion = { n: o.e[0], semilla: o.e[1] }; }
  return { id: idCorto(o.i), titulo: texto(o.t, 60), grado: o.g, mundos, evaluacion };
}
export const leerTarea = (MUNDOS, s) => intentar(() => deTarea(MUNDOS, abrir(s, 'T')));
export const preguntasDeTarea = (MUNDOS, t) => t.evaluacion ? elegirPreguntas(bancoTarea(MUNDOS, t.mundos), t.evaluacion.n, t.evaluacion.semilla) : [];
export function recibirTarea(datos, tarea, fecha = hoy()) {
  if (datos.tareas.some(t => t.id === tarea.id)) return { error: 'Esa tarea ya la tienes en tu ruta.' };
  if (datos.tareas.length >= MAX_TAREAS) return { error: 'Tienes demasiadas tareas. Quita una antes de recibir otra.' };
  datos.tareas.push({ ...tarea, recibida: fecha });
  return { tarea };
}
export function avanceTarea(MUNDOS, datos, t) {
  const mundos = t.mundos.map(([id, n]) => {
    const mundo = MUNDOS.find(m => m.id === id), nivel = mundo?.niveles.find(x => x.id === n);
    if (!nivel) return null;
    const a = datos.mundos[id]?.niveles?.[n], conReto = nivel.pasos.map((p, i) => p.reto ? i : -1).filter(i => i >= 0);
    return { mundo, nivel, fin: !!a?.fin, fraccion: a?.fin ? 1 : Math.min(1, (a?.visto ?? 0) / nivel.pasos.length), retos: conReto.filter(i => a?.retos.includes(i)).length, retosTotal: conReto.length, quiz: a?.quiz ?? null, preguntas: nivel.quiz?.length ?? 0 };
  }).filter(Boolean);
  const pasos = mundos.length + (t.evaluacion ? 1 : 0), hechos = mundos.filter(m => m.fin).length + (t.evaluacion && t.eval ? 1 : 0);
  return { mundos, hechos, pasos, completa: pasos > 0 && hechos === pasos };
}

// ----- entrega -----
export function codigoEntrega(MUNDOS, datos, t, apodo, fecha = hoy()) {
  const a = avanceTarea(MUNDOS, datos, t);
  return codificar('E', {
    v: 1, i: t.id, t: t.titulo, g: t.grado, a: limpiar(apodo, 24), f: fecha,
    m: a.mundos.map(x => [x.mundo.id, NIVELES.indexOf(x.nivel.id), x.fin ? 1 : 0, x.retos, x.quiz == null ? -1 : Math.min(x.quiz, x.preguntas)]),
    x: t.eval ? [t.eval.aciertos, t.eval.total, t.eval.errores] : null,
    n: t.evaluacion ? 1 : 0
  });
}
export const leerEntrega = (MUNDOS, s) => intentar(() => {
  const o = abrir(s, 'E');
  exigir(entero(o.g, 1, 12) && Array.isArray(o.m) && entero(o.m.length, 1, 8) && typeof o.f === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.f));
  const mundos = o.m.map(p => {
    exigir(Array.isArray(p) && p.length === 5);
    const [id, n] = parMundo(MUNDOS, p[0], p[1]), nivel = MUNDOS.find(m => m.id === id).niveles.find(x => x.id === n);
    const retosTotal = nivel.pasos.filter(x => x.reto).length, preguntas = nivel.quiz?.length ?? 0;
    exigir((p[2] === 0 || p[2] === 1) && entero(p[3], 0, retosTotal) && entero(p[4], -1, preguntas));
    return { id, nivel: n, fin: p[2] === 1, retos: p[3], retosTotal, quiz: p[4] < 0 ? null : p[4], preguntas };
  });
  let evaluacion = null;
  if (o.x != null) {
    exigir(Array.isArray(o.x) && entero(o.x[1], 1, 10) && entero(o.x[0], 0, o.x[1]) && Array.isArray(o.x[2]) && o.x[2].length <= o.x[1]);
    exigir(o.x[2].every(id => leerIdPregunta(MUNDOS, id)), DESCONOCIDO);
    evaluacion = { aciertos: o.x[0], total: o.x[1], errores: [...new Set(o.x[2])], nota: nota(o.x[0], o.x[1]) };
  }
  return { tarea: idCorto(o.i), titulo: texto(o.t, 60), grado: o.g, apodo: texto(o.a, 24, true) || 'Sin apodo', fecha: o.f, mundos, evaluacion, pideEvaluacion: o.n === 1 };
});
/** Guarda entregas; una del mismo apodo y tarea sustituye a la anterior. */
export function guardarEntregas(docente, nuevas) {
  let cambiadas = 0;
  for (const e of nuevas) {
    const i = docente.entregas.findIndex(x => x.tarea === e.tarea && normalizar(x.apodo) === normalizar(e.apodo));
    if (i >= 0) { docente.entregas[i] = e; cambiadas++; } else docente.entregas.push(e);
  }
  docente.entregas = docente.entregas.slice(-MAX_ENTREGAS);
  return { nuevas: nuevas.length - cambiadas, cambiadas };
}
export function resumenEntregas(entregas) {
  const notas = entregas.filter(e => e.evaluacion).map(e => e.evaluacion.nota), errores = new Map();
  for (const e of entregas) for (const id of e.evaluacion?.errores ?? []) errores.set(id, (errores.get(id) ?? 0) + 1);
  return {
    estudiantes: entregas.length, conNota: notas.length,
    promedio: notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 10) / 10 : null,
    aprobados: notas.filter(aprobado).length,
    errores: [...errores].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n)
  };
}
// una celda que empiece por = + - @ se ejecutaría como fórmula en la hoja de cálculo
export const celda = x => { const s = String(x ?? '').replace(/[\t\r\n]+/g, ' '); return /^[=+\-@]/.test(s) ? `'${s}` : s; };
export function filaEntrega(e) {
  const suma = k => e.mundos.reduce((a, m) => a + (m[k] ?? 0), 0);
  return {
    apodo: e.apodo, terminados: `${e.mundos.filter(m => m.fin).length} de ${e.mundos.length}`, retos: `${suma('retos')} de ${suma('retosTotal')}`,
    pruebas: `${suma('quiz')} de ${suma('preguntas')}`, aciertos: e.evaluacion ? `${e.evaluacion.aciertos} de ${e.evaluacion.total}` : '—', nota: e.evaluacion ? e.evaluacion.nota.toFixed(1) : '—', fecha: e.fecha
  };
}
export const tablaTSV = entregas => [['Estudiante', 'Tarea', 'Mundos terminados', 'Retos', 'Aciertos en lecciones', 'Aciertos en evaluación', 'Nota', 'Fecha'],
  ...entregas.map(e => { const f = filaEntrega(e); return [f.apodo, e.titulo, f.terminados, f.retos, f.pruebas, f.aciertos, f.nota, f.fecha]; })].map(f => f.map(celda).join('\t')).join('\n');

// ----- respaldo -----
export function codigoRespaldo(MUNDOS, p) {
  const ids = new Set(MUNDOS.map(m => m.id)), d = p.datos, filas = [];
  for (const m of MUNDOS) for (const n of m.niveles) {
    const a = d.mundos[m.id]?.niveles?.[n.id];
    if (a && (a.visto || a.fin || a.retos.length || a.quiz != null)) filas.push([m.id, NIVELES.indexOf(n.id), a.paso, a.visto, a.retos, a.quiz ?? -1, a.fin ? 1 : 0]);
  }
  let historial = d.historial.map(h => [h.fecha, h.grado, h.modo === 'examen' ? 1 : 0, h.aciertos, h.total, Object.entries(h.porMundo ?? {}).filter(([id]) => ids.has(id)).map(([id, [a, t]]) => [id, a, t])]);
  const armar = () => codificar('R', {
    v: 1, id: p.id, a: p.apodo, g: p.grado, c: p.color, f: p.figura, p: filas,
    u: d.ultimo && ids.has(d.ultimo.m) ? [d.ultimo.m, NIVELES.indexOf(d.ultimo.n)] : null,
    h: historial, k: d.tareas.filter(t => t.mundos.every(x => ids.has(x[0]))).map(t => [aTarea(t), t.eval ? [t.eval.aciertos, t.eval.total, t.eval.errores] : null, t.recibida])
  });
  let s = armar();
  while (s.length > MAX_CODIGO && historial.length) { historial = historial.slice(1); s = armar(); }
  return s;
}
export const leerRespaldo = (MUNDOS, s) => intentar(() => {
  const o = abrir(s, 'R');
  exigir(Array.isArray(o.p) && o.p.length <= 600 && Array.isArray(o.h) && o.h.length <= MAX_HISTORIAL && Array.isArray(o.k) && o.k.length <= MAX_TAREAS);
  exigir((o.g === null || entero(o.g, 1, 12)) && entero(o.c, 0, COLORES.length - 1) && FIGURAS.includes(o.f));
  const datos = { mundos: {}, historial: [], tareas: [] };
  if (o.g) datos.grado = o.g;
  for (const f of o.p) {
    exigir(Array.isArray(f) && f.length === 7);
    const [id, n] = parMundo(MUNDOS, f[0], f[1]);
    exigir(entero(f[2], 0, 999) && entero(f[3], 0, 999) && Array.isArray(f[4]) && f[4].length <= 60 && f[4].every(x => entero(x, 0, 999)) && entero(f[5], -1, 999));
    (datos.mundos[id] ??= { niveles: {} }).niveles[n] = { paso: f[2], visto: f[3], retos: [...f[4]], quiz: f[5] < 0 ? null : f[5], fin: !!f[6] };
  }
  if (o.u) { exigir(Array.isArray(o.u)); const [m, n] = parMundo(MUNDOS, o.u[0], o.u[1]); datos.ultimo = { m, n }; datos.nivel = n; }
  datos.historial = o.h.map(f => {
    exigir(Array.isArray(f) && typeof f[0] === 'string' && /^\d{4}-\d\d-\d\d$/.test(f[0]) && entero(f[1], 1, 12) && entero(f[4], 1, 10) && entero(f[3], 0, f[4]) && Array.isArray(f[5]) && f[5].length <= 10);
    const porMundo = {};
    for (const x of f[5]) { exigir(Array.isArray(x) && MUNDOS.some(m => m.id === x[0]) && entero(x[2], 1, 10) && entero(x[1], 0, x[2]), DESCONOCIDO); porMundo[x[0]] = [x[1], x[2]]; }
    return { fecha: f[0], grado: f[1], modo: f[2] ? 'examen' : 'practica', aciertos: f[3], total: f[4], nota: nota(f[3], f[4]), porMundo };
  });
  datos.tareas = o.k.map(f => {
    exigir(Array.isArray(f) && esObjeto(f[0]) && typeof f[2] === 'string' && f[2].length <= 10);
    const t = { ...deTarea(MUNDOS, f[0]), recibida: f[2] };
    if (f[1] != null) { exigir(Array.isArray(f[1]) && entero(f[1][1], 1, 10) && entero(f[1][0], 0, f[1][1]) && Array.isArray(f[1][2]) && f[1][2].length <= 10 && f[1][2].every(id => leerIdPregunta(MUNDOS, id))); t.eval = { aciertos: f[1][0], total: f[1][1], errores: [...f[1][2]] }; }
    return t;
  });
  return { id: idCorto(o.id), apodo: texto(o.a, 24, true), grado: o.g, color: o.c, figura: o.f, datos };
});
/** Une dos progresos sin perder nada de ninguno. */
export function fusionar(a, b) {
  for (const [id, m] of Object.entries(b.mundos)) for (const [n, y] of Object.entries(m.niveles)) {
    const destino = (a.mundos[id] ??= { niveles: {} }).niveles, x = destino[n];
    destino[n] = !x ? { ...y } : { paso: Math.max(x.paso, y.paso), visto: Math.max(x.visto, y.visto), retos: [...new Set([...x.retos, ...y.retos])], quiz: x.quiz == null ? y.quiz : y.quiz == null ? x.quiz : Math.max(x.quiz, y.quiz), fin: x.fin || y.fin };
  }
  const clave = h => JSON.stringify([h.fecha, h.grado, h.modo, h.aciertos, h.total, Object.entries(h.porMundo ?? {}).sort()]), ya = new Set(a.historial.map(clave));
  a.historial = [...a.historial, ...b.historial.filter(h => !ya.has(clave(h)))].sort((x, y) => String(x.fecha).localeCompare(String(y.fecha))).slice(-MAX_HISTORIAL);
  for (const t of b.tareas) { const x = a.tareas.find(v => v.id === t.id); if (!x) a.tareas.push(t); else x.eval ??= t.eval; }
  a.tareas = a.tareas.slice(-MAX_TAREAS);
  a.ultimo ??= b.ultimo; a.nivel ??= b.nivel; a.grado ??= b.grado;
  return a;
}
/** Restaurar nunca borra: une con el mismo perfil o agrega uno nuevo. */
export function restaurar(e, r) {
  let p = e.perfiles.find(x => x.id === r.id);
  const solo = e.perfiles.length === 1 && esAnonimo(e.perfiles[0]) && sinProgreso(e.perfiles[0].datos);
  if (p) { fusionar(p.datos, r.datos); p.apodo ||= r.apodo; p.grado ??= r.grado; }
  else {
    if (!solo && e.perfiles.length >= MAX_PERFILES) return { error: `Caben hasta ${MAX_PERFILES} perfiles en un dispositivo.` };
    p = perfilNuevo(r);
    if (solo) e.perfiles = [p]; else e.perfiles.push(p);
  }
  e.actual = p.id;
  return { perfil: p };
}
