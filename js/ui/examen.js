// Evaluación: práctica con explicación al instante o examen con resultado al final, en la escala de 1.0 a 5.0.
import { h, icono, boton, perfil, progreso, guardar, barraSitio, confirmar } from './comun.js';
import { bancoGrado, bancoTarea, elegirPreguntas, pregunta, corregir, anotarIntento, fortalezas, aprobado, preguntasDeTarea, hoy, generador } from '../modelos/aula.js';

const NIVEL = { primaria: 'Primaria', premedia: 'Premedia', media: 'Media' };
const fecha = f => f.split('-').reverse().join('/');
let gradoElegido = null;

export function vistaExamen(ctx) {
  const main = h('main', { class: 'estrecho' });
  const raiz = h('div', { class: 'pagina' }, barraSitio(ctx, 'examen'), main);
  const datos = () => progreso();

  function mostrar(...nodos) {
    main.replaceChildren(...nodos.filter(Boolean));
  }
  const enfocar = () => { const t = main.querySelector('[data-foco]') ?? main.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } window.scrollTo(0, 0); };

  function empezar(modo, tarea) {
    const d = datos(), grado = tarea?.grado ?? gradoElegido;
    const semilla = tarea ? tarea.evaluacion.semilla : Math.floor(Math.random() * 2 ** 31);
    const ids = tarea ? preguntasDeTarea(ctx.MUNDOS, tarea) : elegirPreguntas(bancoGrado(ctx.MUNDOS, ctx.GRADOS, grado), 10, semilla);
    d.examen = { ids, resp: ids.map(() => null), modo, semilla, grado, k: 0, terminado: false, tarea: tarea?.id ?? null };
    guardar(); pintarPregunta(); enfocar();
  }
  const descartar = () => { delete datos().examen; guardar(); inicio(); enfocar(); };

  // ---------- inicio ----------
  function inicio() {
    const d = datos(), p = perfil(), x = d.examen;
    gradoElegido ??= p.grado ?? 7;
    const total = () => new Set(bancoGrado(ctx.MUNDOS, ctx.GRADOS, gradoElegido).flat()).size;
    const cuantas = h('p', { class: 'suave' });
    const contar = () => cuantas.textContent = `${Math.min(10, total())} preguntas de temas distintos, al azar entre ${total()} de ${gradoElegido}.º grado.`;
    const sel = h('select', { class: 'campo', id: 'grado-ex', onchange: e => { gradoElegido = +e.target.value; contar(); } },
      Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: gradoElegido === i + 1 }, `${i + 1}.º grado`)));
    contar();
    const modo = (id, titulo, texto, ic, clase) => h('button', { type: 'button', class: `modo ${clase}`, onclick: () => empezar(id) }, icono(ic), h('strong', null, titulo), h('span', null, texto));
    const medias = x && !x.terminado ? h('section', { class: 'bloque a-medias', 'aria-label': 'Evaluación sin terminar' },
      h('div', null, h('h2', null, x.modo === 'examen' ? 'Tienes un examen a medias' : 'Tienes una práctica a medias'), h('p', { class: 'suave' }, `${x.resp.filter(r => r != null).length} de ${x.ids.length} respondidas · ${x.grado}.º grado`)),
      h('div', { class: 'fila-b' }, boton('Continuar', () => { pintarPregunta(); enfocar(); }, { clase: 'pri' }), boton('Descartar', descartar))) : null;
    mostrar(
      h('header', { class: 'cab-pagina' }, h('h1', null, 'Evaluación'), h('p', { class: 'intro' }, 'Comprueba lo que sabes con preguntas de los mundos de tu grado.')),
      medias,
      h('section', { class: 'nueva' },
        h('div', { class: 'campo-g' }, h('label', { for: 'grado-ex' }, 'Grado'), sel),
        cuantas,
        h('div', { class: 'modos' },
          modo('practica', 'Practicar', 'Cada respuesta se explica al instante.', 'pista', ''),
          modo('examen', 'Hacer un examen', 'Sin ayudas. La nota y el repaso salen al final.', 'prueba', 'fuerte')),
        h('p', { class: 'suave chico' }, 'Nota de 1.0 a 5.0, se aprueba con 3.0. Es orientativa: no es una calificación oficial.')),
      ...historial(d));
  }

  function historial(d) {
    if (!d.historial.length) return [];
    const f = fortalezas(d.historial);
    const fila = x => {
      const m = ctx.MUNDOS.find(m => m.id === x.id);
      return m && h('li', null, h('a', { href: `#${m.id}`, style: `--mat:${ctx.MATERIAS[m.materia]?.color}` }, h('span', { class: 'punto', 'aria-hidden': 'true' }), h('span', null, m.titulo), h('small', null, `${x.a} de ${x.t}`)));
    };
    const grupo = (titulo, clase, l, vacio) => h('div', { class: `bloque ${clase}` }, h('h2', null, titulo), l.length ? h('ul', { class: 'filas' }, l.slice(0, 5).map(fila)) : h('p', { class: 'suave' }, vacio));
    return [
      h('div', { class: 'dos' },
        grupo('Tus fortalezas', 'fuertes', f.fuertes, 'Aparecen cuando aciertas 4 de cada 5 en un mundo.'),
        grupo('Para repasar', 'repasar', f.repasar, '¡Nada pendiente por ahora!')),
      h('section', { class: 'bloque' }, h('h2', null, 'Tus intentos'),
        h('ol', { class: 'intentos' }, [...d.historial].reverse().slice(0, 12).map(i => h('li', { class: aprobado(i.nota) ? 'paso' : 'no' },
          h('strong', null, i.nota.toFixed(1)), h('span', null, `${i.grado}.º grado · ${i.modo === 'examen' ? 'Examen' : 'Práctica'}`, h('small', null, `${fecha(i.fecha)} · ${i.aciertos} de ${i.total}`))))))
    ];
  }

  // ---------- preguntas ----------
  function pintarPregunta() {
    const x = datos().examen;
    // si el contenido cambió desde que se guardó, las preguntas que ya no existen se quitan
    const vivas = x.ids.map((id, i) => [id, x.resp[i]]).filter(([id]) => pregunta(ctx.MUNDOS, id, x.semilla));
    if (!vivas.length) return descartar();
    x.ids = vivas.map(v => v[0]); x.resp = vivas.map(v => v[1]); x.k = Math.max(0, Math.min(x.ids.length - 1, x.k | 0));
    const q = pregunta(ctx.MUNDOS, x.ids[x.k], x.semilla), n = x.ids.length, esExamen = x.modo === 'examen', dada = x.resp[x.k], ultima = x.k === n - 1;
    const resuelta = !esExamen && dada != null;
    const ir = k => { x.k = k; guardar(); pintarPregunta(); enfocar(); };
    const responder = j => {
      if (resuelta) return;
      x.resp[x.k] = j; guardar();
      if (!esExamen) ctx.audio.efecto(j === q.ok ? 'logro' : 'error');
      pintarPregunta();
      (esExamen ? main.querySelectorAll('.opcion')[j] : main.querySelector('[data-k="sig"]'))?.focus({ preventScroll: true });
    };
    const terminar = () => {
      const r = corregir(ctx.MUNDOS, x), d = datos();
      x.terminado = true;
      anotarIntento(d, { fecha: hoy(), grado: x.grado, modo: x.modo, semilla: x.semilla, aciertos: r.aciertos, total: r.total, nota: r.nota, porMundo: r.porMundo });
      const t = d.tareas.find(t => t.id === x.tarea);
      if (t && !t.eval) t.eval = { aciertos: r.aciertos, total: r.total, errores: r.errores };
      guardar(); resultado(); enfocar();
    };
    const pie = h('div', { class: 'pie-q' });
    const pedirFin = () => {
      const faltan = x.resp.filter(r => r == null).length;
      if (!faltan) return terminar();
      confirmar(pie, { pregunta: `Te ${faltan === 1 ? 'falta 1 pregunta' : `faltan ${faltan} preguntas`} por responder. Las vacías cuentan como errores.`, si: 'Terminar así', alSi: terminar });
    };
    pie.append(
      boton('Anterior', () => ir(x.k - 1), { ic: 'atras', disabled: x.k === 0 }),
      h('span', { class: 'hueco' }),
      ultima ? boton(esExamen ? 'Terminar examen' : 'Ver resultado', esExamen ? pedirFin : terminar, { clase: 'pri', 'data-k': 'sig', disabled: !esExamen && !resuelta })
        : boton('Siguiente', () => ir(x.k + 1), { clase: esExamen || resuelta ? 'pri' : '', 'data-k': 'sig', disabled: !esExamen && !resuelta }));
    const opciones = q.op.map((o, j) => {
      const marca = resuelta ? (j === q.ok ? 'correcta' : j === dada ? 'incorrecta elegida' : 'otra') : j === dada ? 'marcada' : '';
      return h('button', { type: 'button', class: `opcion ${marca}`, 'aria-pressed': esExamen ? String(j === dada) : null, 'aria-disabled': resuelta ? 'true' : null, onclick: () => responder(j) },
        h('span', { class: 'letra', 'aria-hidden': 'true' }, resuelta && (j === q.ok || j === dada) ? icono(j === q.ok ? 'bien' : 'mal') : 'ABCDEF'[j]),
        h('span', null, o, resuelta && (j === q.ok || j === dada) ? h('span', { class: 'porque' }, h('b', null, j === q.ok ? 'Correcta. ' : 'Tu respuesta no es correcta. '), q.porque[j]) : null));
    });
    mostrar(
      h('div', { class: 'cab-q' },
        h('h1', null, x.tarea ? 'Examen de la tarea' : esExamen ? 'Examen' : 'Práctica'),
        h('span', { class: 'suave' }, `Pregunta ${x.k + 1} de ${n}`),
        boton('Salir', () => { inicio(); enfocar(); }, { clase: 'salir', 'aria-label': 'Salir; podrás continuar después' })),
      h('nav', { class: 'marcas', 'aria-label': 'Preguntas' }, x.ids.map((id, i) => {
        const r = x.resp[i], st = r == null ? '' : esExamen ? 'dada' : r === pregunta(ctx.MUNDOS, id, x.semilla).ok ? 'bien' : 'mal';
        return h('button', { type: 'button', class: st, 'aria-current': i === x.k ? 'step' : null, disabled: !esExamen && i > 0 && x.resp[i - 1] == null, 'aria-label': `Pregunta ${i + 1}${r != null ? ', respondida' : ''}`, onclick: () => ir(i) }, String(i + 1));
      })),
      h('section', { class: 'hoja' },
        h('h2', { class: 'enunciado', 'data-foco': true }, q.p),
        h('div', { class: 'opciones-prueba', role: 'group', 'aria-label': 'Respuestas' }, opciones),
        h('p', { class: 'solo-lector', 'aria-live': 'polite' }, resuelta ? `${dada === q.ok ? 'Correcto.' : 'No es correcto.'} ${q.porque[dada]}` : ''),
        resuelta ? h('p', { class: 'va-a' }, 'Se explica en ', enlace(q)) : null,
        pie));
  }
  const enlace = q => h('a', { href: `#${q.mundo.id}`, onclick: () => ctx.elegirNivel(q.nivel.id) }, `${q.mundo.titulo} (${NIVEL[q.nivel.id].toLowerCase()})`);

  // ---------- resultado ----------
  function resultado() {
    const d = datos(), x = d.examen, r = corregir(ctx.MUNDOS, x), si = aprobado(r.nota), malas = r.filas.filter(f => !f.bien);
    const otra = () => { delete d.examen; guardar(); inicio(); enfocar(); };
    mostrar(
      h('header', { class: `boletin ${si ? 'paso' : 'no'}` },
        h('p', { class: 'sello' }, h('strong', null, r.nota.toFixed(1)), h('span', null, 'de 5.0')),
        h('div', null,
          h('h1', null, si ? (r.nota >= 4.5 ? '¡Excelente!' : 'Aprobado') : 'Todavía no llegas a 3.0'),
          h('p', null, `${r.aciertos} de ${r.total} respuestas correctas.`),
          h('p', { class: 'suave chico' }, 'Nota orientativa: 1 + 4 × aciertos ÷ preguntas. No es una calificación oficial.'))),
      h('div', { class: 'fila-b' },
        x.tarea && d.tareas.some(t => t.id === x.tarea) ? h('a', { class: 'boton pri', href: '#ruta' }, 'Volver a mi tarea') : boton('Nueva evaluación', otra, { clase: 'pri' }),
        x.tarea ? boton('Nueva evaluación', otra) : h('a', { class: 'boton', href: '#ruta' }, 'Ir a mi ruta')),
      malas.length ? h('section', { class: 'repaso' }, h('h2', null, 'Repasa tus errores'),
        h('ol', null, malas.map(f => h('li', { class: 'bloque' },
          h('h3', null, f.q.p),
          h('p', { class: 'tuya' }, icono('mal'), h('span', null, h('b', null, 'Tu respuesta: '), f.r == null ? 'sin responder' : f.q.op[f.r], f.r == null ? null : h('small', null, f.q.porque[f.r]))),
          h('p', { class: 'buena' }, icono('bien'), h('span', null, h('b', null, 'Correcta: '), f.q.op[f.q.ok], h('small', null, f.q.porque[f.q.ok]))),
          h('p', { class: 'va-a' }, 'Se explica en ', enlace(f.q)))))) : h('p', { class: 'bloque' }, 'No fallaste ninguna. ¡Bien hecho!'));
  }

  // ---------- qué mostrar al entrar ----------
  const d = datos(), pedida = d.tareas.find(t => t.id === ctx.examenTarea);
  ctx.examenTarea = null;
  const x = d.examen;
  if (pedida && !pedida.eval) {
    if (x && x.tarea === pedida.id && !x.terminado) pintarPregunta(); else empezar('examen', pedida);
  } else if (pedida) {
    // ya se rindió: se muestra lo que quedó guardado
    if (x?.tarea === pedida.id && x.terminado) resultado(); else inicio();
  } else if (x?.terminado) resultado();
  else inicio();
  return raiz;
}
