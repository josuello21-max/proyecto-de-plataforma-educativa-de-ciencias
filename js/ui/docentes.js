// Docentes: armar tareas, revisar entregas y consultar la guía de cada mundo. Todo se queda en este dispositivo.
import { h, icono, boton, estado, guardar, avisar, barraSitio, confirmar, cajaCodigo, pegarCodigo } from './comun.js';
import { armarTarea, codigoTarea, preguntasDeTarea, bancoTarea, elegirPreguntas, nivelPara, leerEntrega, separarCodigos, guardarEntregas, resumenEntregas, filaEntrega, tablaTSV, leerIdPregunta, normalizar } from '../modelos/aula.js';

const NIVEL = { primaria: 'Primaria', premedia: 'Premedia', media: 'Media' };
const PESTANAS = [['armar', 'Armar tarea'], ['revisar', 'Revisar entregas'], ['guia', 'Guía por mundo']];
// lo escrito se conserva al salir y volver
let pestana = 'armar', grupo = null;
const borrador = { titulo: '', grado: null, mundos: new Map(), preguntas: 0, todos: false };
const guia = { q: '', grado: '', materia: '' };

const opciones = (pares, actual) => pares.map(([v, t]) => h('option', { value: v, selected: String(v) === String(actual) }, t));
const GRADOS_OP = Array.from({ length: 12 }, (_, i) => [i + 1, `${i + 1}.º grado`]);
const mundosDeGrado = (ctx, g) => {
  const ids = new Set(ctx.GRADOS.find(x => x.g === g)?.temas.flatMap(t => t.mundos) ?? []);
  return [...ids].map(id => ctx.MUNDOS.find(m => m.id === id)).filter(Boolean);
};

// ---------- armar ----------
function armar(ctx) {
  borrador.grado ??= 7;
  const salida = h('div', { class: 'salida-t' }), error = h('p', { class: 'error', role: 'alert' }), cuenta = h('p', { class: 'cuenta-t', role: 'status' }), lista = h('ul', { class: 'elegir' }), nPreg = h('p', { class: 'suave chico' }), guardadas = h('div');
  const pares = () => [...borrador.mundos];

  function contar() {
    const n = borrador.mundos.size;
    cuenta.textContent = `${n} de 8 mundos elegidos`;
    const disponibles = n && borrador.preguntas ? elegirPreguntas(bancoTarea(ctx.MUNDOS, pares()), borrador.preguntas, 1).length : 0;
    nPreg.textContent = !borrador.preguntas ? '' : !n ? 'Las preguntas salen de los mundos que elijas.' : disponibles < borrador.preguntas ? `Con estos mundos solo hay ${disponibles} preguntas; agrega más mundos para llegar a ${borrador.preguntas}.` : `${disponibles} preguntas de los mundos elegidos, las mismas para todos.`;
    for (const li of lista.children) { const c = li.querySelector('input'); c.disabled = !c.checked && n >= 8; }
  }
  function pintarLista() {
    const delGrado = mundosDeGrado(ctx, borrador.grado), fuera = [...borrador.mundos.keys()].filter(id => !delGrado.some(m => m.id === id)).map(id => ctx.MUNDOS.find(m => m.id === id));
    const ms = borrador.todos ? ctx.MUNDOS : [...fuera, ...delGrado];
    lista.replaceChildren(...ms.map(m => {
      const nivel = borrador.mundos.get(m.id) ?? nivelPara(m, borrador.grado).id;
      const sel = h('select', { class: 'campo', 'aria-label': `Nivel de ${m.titulo}`, onchange: e => { if (borrador.mundos.has(m.id)) borrador.mundos.set(m.id, e.target.value); contar(); } }, opciones(m.niveles.map(n => [n.id, n.nombre]), nivel));
      const c = h('input', { type: 'checkbox', onchange: e => { if (e.target.checked) borrador.mundos.set(m.id, sel.value); else borrador.mundos.delete(m.id); contar(); } });
      c.checked = borrador.mundos.has(m.id);
      return h('li', { style: `--mat:${ctx.MATERIAS[m.materia]?.color}` }, h('label', null, c, h('span', { class: 'punto', 'aria-hidden': 'true' }), h('span', null, m.titulo)), sel);
    }));
    contar();
  }

  const titulo = h('input', { class: 'campo', id: 't-titulo', maxlength: 60, autocomplete: 'off', placeholder: 'Ej.: Repaso de la célula', oninput: e => borrador.titulo = e.target.value });
  titulo.value = borrador.titulo;
  const grado = h('select', { class: 'campo', id: 't-grado', onchange: e => { borrador.grado = +e.target.value; borrador.mundos.clear(); pintarLista(); } }, opciones(GRADOS_OP, borrador.grado));
  const todos = h('input', { type: 'checkbox', onchange: e => { borrador.todos = e.target.checked; pintarLista(); } });
  todos.checked = borrador.todos;
  const radios = h('fieldset', { class: 'radios' }, h('legend', null, 'Evaluación'), [[0, 'Sin evaluación'], [5, '5 preguntas'], [10, '10 preguntas']].map(([v, t]) => {
    const r = h('input', { type: 'radio', name: 'preguntas', value: v, onchange: () => { borrador.preguntas = v; contar(); } });
    r.checked = borrador.preguntas === v;
    return h('label', null, r, h('span', null, t));
  }));

  function generar(e) {
    e.preventDefault();
    const r = armarTarea(ctx.MUNDOS, { titulo: borrador.titulo, grado: borrador.grado, mundos: pares(), preguntas: borrador.preguntas });
    error.textContent = r.error ?? '';
    if (r.error) { salida.replaceChildren(); if (!borrador.titulo.trim()) titulo.focus(); return; }
    const d = estado().docente;
    d.tareas = [...d.tareas, r.tarea].slice(-30); guardar();
    mostrarCodigo(r.tarea); pintarGuardadas();
  }
  function mostrarCodigo(t) {
    salida.replaceChildren(h('section', { class: 'bloque lista-t' }, h('h2', { tabindex: '-1' }, `Código de «${t.titulo}»`),
      h('p', { class: 'suave' }, `Compártelo con tus estudiantes: lo pegan en «Mi ruta». ${t.mundos.length} ${t.mundos.length === 1 ? 'mundo' : 'mundos'}${t.evaluacion ? ` y ${preguntasDeTarea(ctx.MUNDOS, t).length} preguntas` : ''}.`),
      cajaCodigo(codigoTarea(t), `Código de la tarea ${t.titulo}`)));
    salida.querySelector('h2').focus();
  }
  function pintarGuardadas() {
    const d = estado().docente;
    guardadas.replaceChildren(d.tareas.length ? h('section', { class: 'bloque' }, h('h2', null, 'Tareas que armaste'), h('ul', { class: 'filas guardadas' }, [...d.tareas].reverse().map(t => {
      const acc = h('div', { class: 'fila-b' });
      acc.append(boton('Ver código', () => mostrarCodigo(t), { 'aria-label': `Ver el código de ${t.titulo}` }), boton('Quitar', () => confirmar(acc, { pregunta: `¿Quitar «${t.titulo}» de tu lista? El código que ya repartiste sigue funcionando.`, si: 'Sí, quitar', alSi: () => { d.tareas = d.tareas.filter(x => x !== t); guardar(); pintarGuardadas(); } }), { 'aria-label': `Quitar ${t.titulo}` }));
      return h('li', null, h('span', null, t.titulo, h('small', null, `${t.grado}.º grado · ${t.mundos.length} ${t.mundos.length === 1 ? 'mundo' : 'mundos'}`)), acc);
    }))) : '');
  }
  pintarLista(); pintarGuardadas();
  return h('div', null,
    h('form', { class: 'armar', onsubmit: generar, novalidate: true },
      h('div', { class: 'dos-campos' }, h('div', { class: 'campo-g' }, h('label', { for: 't-titulo' }, 'Título de la tarea'), titulo), h('div', { class: 'campo-g' }, h('label', { for: 't-grado' }, 'Grado'), grado)),
      h('fieldset', null, h('legend', null, 'Mundos de la tarea'), h('div', { class: 'elegir-cab' }, cuenta, h('label', { class: 'casilla' }, todos, h('span', null, 'Ver todos los mundos'))), lista),
      radios, nPreg, error,
      h('div', { class: 'fila-b' }, h('button', { type: 'submit', class: 'boton pri grande' }, 'Generar código de tarea'))),
    salida, guardadas);
}

// ---------- revisar ----------
function revisar(ctx) {
  const panel = h('div', { class: 'resultados' }), informe = h('div', { class: 'informe', role: 'status' });
  const d = () => estado().docente;

  const formulario = pegarCodigo({
    id: 'codigos', etiqueta: 'Pega uno o varios códigos de entrega', accion: 'Agregar entregas', filas: 5,
    leer(texto) {
      informe.replaceChildren();
      if (!texto.trim()) return 'Pega primero los códigos.';
      const trozos = separarCodigos(texto);
      if (!trozos.length) return 'No encontré ningún código de Istmo: empiezan por «IST-E1.».';
      const buenas = [], malas = [];
      trozos.slice(0, 100).forEach((t, i) => { const r = leerEntrega(ctx.MUNDOS, t); if (r.error) malas.push(`Código ${i + 1}: ${r.error}`); else buenas.push(r.datos); });
      if (buenas.length) {
        const n = guardarEntregas(d(), buenas); guardar();
        grupo = buenas.at(-1).tarea;
        informe.textContent = [n.nuevas ? `${n.nuevas} ${n.nuevas === 1 ? 'entrega agregada' : 'entregas agregadas'}` : '', n.cambiadas ? `${n.cambiadas} ${n.cambiadas === 1 ? 'actualizada' : 'actualizadas'}` : ''].filter(Boolean).join(' y ') + '.';
        formulario.querySelector('textarea').value = '';
        pintar();
      }
      return malas.slice(0, 5).join(' ') || '';
    }
  });

  function pintar() {
    const todas = d().entregas;
    if (!todas.length) return panel.replaceChildren(h('p', { class: 'bloque vacio' }, 'Aquí verás la tabla del grupo cuando agregues la primera entrega.'));
    const grupos = new Map(todas.map(e => [e.tarea, e.titulo]));
    if (!grupos.has(grupo)) grupo = [...grupos.keys()].at(-1);
    const es = todas.filter(e => e.tarea === grupo).sort((a, b) => a.apodo.localeCompare(b.apodo, 'es')), r = resumenEntregas(es);
    const sel = h('select', { class: 'campo', id: 'g-tarea', onchange: e => { grupo = e.target.value; pintar(); panel.querySelector('select').focus(); } }, opciones([...grupos].map(([id, t]) => [id, `${t} (${todas.filter(e => e.tarea === id).length})`]), grupo));
    const COLS = [['terminados', 'Mundos'], ['retos', 'Retos'], ['pruebas', 'En lecciones'], ['aciertos', 'Evaluación'], ['nota', 'Nota']];
    const tabla = h('div', { class: 'tabla-c', tabindex: '0', role: 'region', 'aria-label': 'Entregas del grupo' }, h('table', null,
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Estudiante'), COLS.map(([, t]) => h('th', { scope: 'col' }, t)), h('th', { scope: 'col' }, h('span', { class: 'solo-lector' }, 'Acciones')))),
      h('tbody', null, es.map(e => {
        const f = filaEntrega(e), acc = h('td', { class: 'acc' });
        acc.append(h('button', { type: 'button', class: 'bi', 'aria-label': `Quitar la entrega de ${e.apodo}`, title: 'Quitar', onclick: () => confirmar(acc, { pregunta: `¿Quitar la entrega de ${e.apodo}?`, si: 'Quitar', alSi: () => { d().entregas = d().entregas.filter(x => x !== e); guardar(); pintar(); } }) }, icono('cerrar')));
        return h('tr', null, h('th', { scope: 'row' }, e.apodo, h('small', null, f.fecha.split('-').reverse().join('/'))), COLS.map(([k, t]) => h('td', { 'data-t': t, class: k === 'nota' && e.evaluacion ? (e.evaluacion.nota >= 3 ? 'n-si' : 'n-no') : null }, f[k])), acc);
      }))));
    const copia = h('div', { class: 'copia' });
    const copiar = async () => {
      const tsv = tablaTSV(es);
      try { await navigator.clipboard.writeText(tsv); copia.replaceChildren(h('p', { class: 'suave', role: 'status' }, 'Tabla copiada. Pégala en tu hoja de cálculo.')); }
      catch {
        const a = h('textarea', { class: 'campo codigo', readonly: true, rows: 5, 'aria-label': 'Tabla del grupo' });
        a.value = tsv;
        copia.replaceChildren(h('p', { class: 'suave', role: 'status' }, 'No se pudo copiar solo. Selecciona y copia este texto:'), a);
        a.focus(); a.select();
      }
    };
    const borrar = h('div', { class: 'quitar' });
    borrar.append(boton('Borrar este grupo', () => confirmar(borrar, { pregunta: `¿Borrar las ${es.length} entregas de «${grupos.get(grupo)}»?`, si: 'Sí, borrar', alSi: () => { d().entregas = d().entregas.filter(x => x.tarea !== grupo); grupo = null; guardar(); pintar(); } }), { clase: 'enlace-b' }));
    panel.replaceChildren(
      h('div', { class: 'campo-g' }, h('label', { for: 'g-tarea' }, 'Tarea'), sel),
      h('dl', { class: 'cifras grupo' }, [['Estudiantes', r.estudiantes], ['Promedio', r.promedio == null ? '—' : r.promedio.toFixed(1)], ['Aprobados', r.conNota ? `${r.aprobados} de ${r.conNota}` : '—']].map(([t, n]) => h('div', null, h('dt', null, t), h('dd', null, n)))),
      tabla,
      h('div', { class: 'fila-b' }, boton('Copiar tabla', copiar, { clase: 'pri', ic: 'copiar' })), copia,
      r.errores.length ? h('section', { class: 'bloque' }, h('h2', null, 'Preguntas con más errores'), h('ol', { class: 'errores' }, r.errores.slice(0, 6).map(x => {
        const q = leerIdPregunta(ctx.MUNDOS, x.id);
        return h('li', null, h('strong', null, `${x.n} de ${r.conNota}`), h('div', null, h('p', null, q.q.p), h('p', { class: 'suave chico' }, `Correcta: ${q.q.op[q.q.ok]} · `, h('a', { href: `#${q.mundo.id}`, onclick: () => ctx.elegirNivel(q.nivel.id) }, q.mundo.titulo))));
      }))) : '',
      borrar);
  }
  pintar();
  return h('div', null, formulario, informe, panel,
    h('p', { class: 'honesto' }, 'El código trae una suma de verificación que detecta errores al copiarlo. No impide hacer trampa: alguien con conocimientos puede fabricar uno. Úsalo para acompañar el aprendizaje, no como única prueba de una calificación.'));
}

// ---------- guía ----------
function guiaMundos(ctx) {
  const lista = h('div', { class: 'guia' }), cuenta = h('p', { class: 'cuantos', role: 'status' });
  const campo = h('input', { class: 'campo', type: 'search', id: 'g-q', maxlength: 60, autocomplete: 'off', placeholder: 'célula, energía…', oninput: e => { guia.q = e.target.value; pintar(); } });
  campo.value = guia.q;
  const sel = (id, clave, pares) => h('select', { class: 'campo', id, onchange: e => { guia[clave] = e.target.value; pintar(); } }, opciones(pares, guia[clave]));
  function pintar() {
    const palabras = normalizar(guia.q).split(/\s+/).filter(Boolean);
    const ms = (guia.grado ? mundosDeGrado(ctx, +guia.grado) : ctx.MUNDOS).filter(m => (!guia.materia || m.materia === guia.materia) && palabras.every(p => normalizar(`${m.titulo} ${m.resumen} ${m.docente?.pregunta}`).includes(p)));
    cuenta.textContent = ms.length ? `${ms.length} ${ms.length === 1 ? 'ficha' : 'fichas'}` : 'Ninguna ficha coincide con la búsqueda.';
    lista.replaceChildren(...ms.map(m => h('details', { style: `--mat:${ctx.MATERIAS[m.materia]?.color}` },
      h('summary', null, h('span', { class: 'punto', 'aria-hidden': 'true' }), h('span', null, m.titulo, h('small', null, m.niveles.map(n => NIVEL[n.id]).join(', ')))),
      h('div', { class: 'ficha-d' },
        [['Pregunta guía', 'pregunta'], ['Actividad', 'actividad'], ['Materiales', 'materiales'], ['Evaluación', 'evaluacion']].map(([t, k]) => {
          const x = m.docente?.[k];
          return x?.length ? [h('h3', null, t), Array.isArray(x) ? h('ul', null, x.map(y => h('li', null, y))) : h('p', null, x)] : null;
        }),
        h('div', { class: 'fila-b' }, h('a', { class: 'boton', href: `#${m.id}` }, 'Abrir el mundo', icono('adelante')))))));
  }
  pintar();
  return h('div', null,
    h('div', { class: 'tres-campos' },
      h('div', { class: 'campo-g' }, h('label', { for: 'g-q' }, 'Buscar'), campo),
      h('div', { class: 'campo-g' }, h('label', { for: 'g-g' }, 'Grado'), sel('g-g', 'grado', [['', 'Todos'], ...GRADOS_OP])),
      h('div', { class: 'campo-g' }, h('label', { for: 'g-m' }, 'Materia'), sel('g-m', 'materia', [['', 'Todas'], ...Object.entries(ctx.MATERIAS).map(([id, m]) => [id, m.n])]))),
    cuenta, lista);
}

export function vistaDocentes(ctx) {
  const vistas = { armar, revisar, guia: guiaMundos };
  const panel = h('div', { id: 'panel-d', role: 'tabpanel', tabindex: '0' });
  const tabs = PESTANAS.map(([id, t]) => h('button', { type: 'button', role: 'tab', id: `tab-${id}`, 'aria-controls': 'panel-d', onclick: () => elegir(id), onkeydown: e => {
    const i = PESTANAS.findIndex(p => p[0] === id), n = PESTANAS.length;
    const k = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (k == null) return;
    e.preventDefault(); elegir(PESTANAS[k][0]); tabs[k].focus();
  } }, t));
  function elegir(id) {
    pestana = id;
    PESTANAS.forEach(([p], i) => { tabs[i].setAttribute('aria-selected', p === id); tabs[i].tabIndex = p === id ? 0 : -1; });
    panel.setAttribute('aria-labelledby', `tab-${id}`);
    panel.replaceChildren(vistas[id](ctx));
  }
  elegir(pestana);
  return h('div', { class: 'pagina' }, barraSitio(ctx, 'docentes'), h('main', { class: 'medio' },
    h('header', { class: 'cab-pagina' }, h('h1', null, 'Para docentes'), h('p', { class: 'intro' }, 'Arma tareas, revisa entregas y prepara tu clase. Sin cuentas: todo queda en este dispositivo y se comparte con códigos de texto.'), h('p', null, h('a', { class: 'boton', href: '#demo' }, 'Presentar Istmo en un colegio'))),
    h('div', { class: 'pestanas-d', role: 'tablist', 'aria-label': 'Herramientas para docentes' }, tabs),
    panel));
}
