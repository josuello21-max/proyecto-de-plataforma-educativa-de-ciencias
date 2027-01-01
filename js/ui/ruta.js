// Mi ruta: el sendero del grado, el siguiente paso y las tareas recibidas.
import { h, icono, boton, estado, perfil, progreso, guardar, avisar, barraSitio, avatar, confirmar, cajaCodigo, pegarCodigo } from './comun.js';
import { imagen } from './inicio.js';
import { rutaDe, avanceTarea, preguntasDeTarea, leerTarea, recibirTarea, codigoEntrega, limpiar, nota } from '../modelos/aula.js';

const ESTADOS = { completado: 'Completado', curso: 'En curso', nuevo: 'Por empezar', sin: 'Aún sin mundo' };
const NIVEL = { primaria: 'Primaria', premedia: 'Premedia', media: 'Media' };
const ETAPA = g => g <= 6 ? 'Primaria' : g <= 9 ? 'Premedia' : 'Media';
const color = (ctx, m) => `--mat:${ctx.MATERIAS[m.materia]?.color}`;

function enlaceMundo(ctx, x, clase, ...hijos) {
  return h('a', { class: clase, href: `#${x.mundo.id}`, style: color(ctx, x.mundo), onclick: () => ctx.elegirNivel(x.nivel.id) }, ...hijos);
}

function elegirGrado(ctx) {
  const poner = g => { perfil().grado = g; progreso().grado = g; guardar(); ctx.repintar(); document.querySelector('h1')?.focus(); };
  return h('section', { class: 'bloque elige-grado' },
    h('h2', null, '¿En qué grado estás?'),
    h('p', { class: 'suave' }, 'Con eso armamos tu camino de temas. Puedes cambiarlo cuando quieras.'),
    h('div', { class: 'grados-b', role: 'group', 'aria-label': 'Grado' }, Array.from({ length: 12 }, (_, i) => h('button', { type: 'button', 'aria-label': `${i + 1}.º grado`, onclick: () => poner(i + 1) }, `${i + 1}.º`))),
    h('p', { class: 'suave chico' }, '¿Comparten este equipo? ', h('a', { href: '#perfil' }, 'Crea un perfil para cada estudiante'), '.'));
}

function siguiente(ctx, r) {
  const s = r.siguiente;
  if (!s) return h('section', { class: 'sigue hecho' }, h('div', { class: 'sigue-t' }, h('span', { class: 'sobre' }, 'Ruta completa'), h('h2', null, '¡Recorriste todos los temas de tu grado!'), h('p', null, 'Ponte a prueba o vuelve a cualquier mundo del sendero.'), h('div', { class: 'fila-b' }, h('a', { class: 'boton pri', href: '#examen' }, 'Hacer una evaluación'))));
  const empezado = s.estado === 'curso';
  return h('section', { class: 'sigue', style: color(ctx, s.mundo), 'aria-labelledby': 'sigue-t' },
    imagen(s.mundo),
    h('div', { class: 'sigue-t' },
      h('span', { class: 'sobre' }, empezado ? 'Continúa aquí' : r.completados ? 'Tu siguiente paso' : 'Empieza aquí'),
      h('h2', { id: 'sigue-t' }, s.mundo.titulo),
      h('p', { class: 'suave' }, `Tema ${s.indice + 1}: ${s.tema.t}`),
      h('p', { class: 'suave chico' }, `${NIVEL[s.nivel.id]}${empezado && s.fraccion ? ` · llevas el ${Math.round(s.fraccion * 100)} %` : ` · ${s.nivel.pasos.length} pasos`}`),
      h('div', { class: 'fila-b' }, enlaceMundo(ctx, s, 'boton pri grande', empezado ? 'Continuar' : 'Empezar', icono('adelante')))));
}

function medidor(r) {
  return h('section', { class: 'bloque medidor', 'aria-label': 'Tu avance' },
    h('p', { class: 'grande-n' }, h('strong', null, `${r.porcentaje} %`), ' del grado'),
    h('div', { class: 'franja', role: 'img', 'aria-label': `${r.completados} de ${r.total} temas completados, ${r.enCurso} en curso` },
      [['f-hecho', r.completados], ['f-curso', r.enCurso], ['', r.porEmpezar]].filter(x => x[1]).map(([c, n]) => h('span', { class: c, style: `flex:${n}` }))),
    h('dl', { class: 'cifras' }, [['completado', 'Completados', r.completados], ['curso', 'En curso', r.enCurso], ['nuevo', 'Por empezar', r.porEmpezar], ['reto', 'Retos logrados', `${r.retos} de ${r.retosTotal}`]]
      .map(([c, t, n]) => h('div', { class: `c-${c}` }, h('dt', null, t), h('dd', null, n)))));
}

const TRAMO = [0, 22, 34, 14];
function sendero(ctx, r) {
  const paradas = [];
  let area = null, n = 0;
  for (const t of r.temas) {
    if (t.area !== area) paradas.push({ hito: area = t.area });
    paradas.push({ t, n: ++n });
  }
  return h('ol', { class: 'sendero' }, paradas.map((p, i) => {
    const x = TRAMO[i % 4], y = TRAMO[(i + 1) % 4];
    const linea = i < paradas.length - 1 ? (() => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), c = document.createElementNS(s.namespaceURI, 'path');
      for (const [k, v] of [['viewBox', '0 0 60 100'], ['preserveAspectRatio', 'none'], ['class', 'tramo'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
      c.setAttribute('d', `M${x + 13} 0C${x + 13} 50 ${y + 13} 50 ${y + 13} 100`);
      s.append(c);
      return s;
    })() : null;
    if (p.hito) return h('li', { class: 'hito', style: `--x:${x}px` }, linea, h('span', { class: 'nodo', 'aria-hidden': 'true' }), h('h3', null, p.hito));
    const { t } = p, actual = r.siguiente?.indice === p.n - 1;
    return h('li', { class: `parada e-${t.estado}${actual ? ' actual' : ''}`, style: `--x:${x}px` }, linea,
      h('span', { class: 'nodo', 'aria-hidden': 'true' }, t.estado === 'completado' ? icono('bien') : String(p.n)),
      h('div', { class: 'parada-t' },
        h('h4', null, t.t),
        h('p', { class: 'estado' }, actual ? 'Estás aquí' : ESTADOS[t.estado]),
        t.mundos.length ? h('ul', { class: 'fichas' }, t.mundos.map(m => h('li', null, enlaceMundo(ctx, m, `mundo-f m-${m.estado}`,
          m.estado === 'completado' ? icono('bien') : h('span', { class: 'punto', 'aria-hidden': 'true' }), h('span', null, m.mundo.titulo),
          h('span', { class: 'solo-lector' }, `, ${ESTADOS[m.estado].toLowerCase()}`))))) : null));
  }));
}

// ---------- tareas ----------
function tarjetaTarea(ctx, t) {
  const datos = progreso(), a = avanceTarea(ctx.MUNDOS, datos, t), salida = h('div', { class: 'entrega' }), pie = h('div', { class: 'quitar' });
  const generar = () => {
    const p = perfil();
    if (p.apodo) {
      salida.replaceChildren(h('p', null, 'Envía este código a tu docente:'), cajaCodigo(codigoEntrega(ctx.MUNDOS, datos, t, p.apodo), `Código de entrega de ${t.titulo}`));
      salida.querySelector('.boton').focus();
      return;
    }
    const campo = h('input', { class: 'campo', id: `ap-${t.id}`, maxlength: 24, autocomplete: 'off', required: true });
    salida.replaceChildren(h('form', { onsubmit: e => { e.preventDefault(); const v = limpiar(campo.value, 24); if (!v) return campo.focus(); p.apodo = v; guardar(); generar(); } },
      h('label', { for: `ap-${t.id}` }, '¿Con qué apodo te identifica tu docente?'), h('div', { class: 'en-linea' }, campo, h('button', { type: 'submit', class: 'boton' }, 'Listo'))));
    campo.focus();
  };
  const quitar = boton('Quitar tarea', () => confirmar(pie, { pregunta: '¿Quitar esta tarea de tu ruta? Tu avance en los mundos no se borra.', si: 'Sí, quitar', alSi: () => { datos.tareas = datos.tareas.filter(x => x.id !== t.id); guardar(); ctx.repintar(); } }), { clase: 'enlace-b' });
  pie.append(quitar);
  const ev = t.eval;
  return h('article', { class: `tarea${a.completa ? ' completa' : ''}`, 'aria-labelledby': `t-${t.id}` },
    h('header', null, h('span', { class: 'sobre' }, `Tarea · ${t.grado}.º grado`), h('h3', { id: `t-${t.id}` }, t.titulo),
      h('p', { class: 'suave chico' }, a.completa ? '¡Completa! Ya puedes entregarla.' : `Llevas ${a.hechos} de ${a.pasos}.`),
      h('span', { class: 'riel', 'aria-hidden': 'true' }, h('span', { style: `width:${a.pasos ? Math.round(a.hechos / a.pasos * 100) : 0}%` }))),
    h('ul', { class: 'pasos-t' },
      a.mundos.map(m => h('li', null, enlaceMundo(ctx, m, m.fin ? 'listo' : '', m.fin ? icono('bien') : h('span', { class: 'aro', 'aria-hidden': 'true' }),
        h('span', null, m.mundo.titulo, h('small', null, `${NIVEL[m.nivel.id]} · ${m.fin ? 'terminado' : m.fraccion ? `${Math.round(m.fraccion * 100)} %` : 'por empezar'}`))))),
      t.evaluacion ? h('li', null, h('button', { type: 'button', class: ev ? 'listo' : '', onclick: () => { ctx.examenTarea = t.id; location.hash = 'examen'; } },
        ev ? icono('bien') : h('span', { class: 'aro', 'aria-hidden': 'true' }),
        h('span', null, 'Evaluación de la tarea', h('small', null, ev ? `${ev.aciertos} de ${ev.total} · nota ${nota(ev.aciertos, ev.total).toFixed(1)}` : `${preguntasDeTarea(ctx.MUNDOS, t).length} preguntas · cuenta tu primer intento`)))) : null),
    h('div', { class: 'fila-b' }, boton(a.completa ? 'Generar código de entrega' : 'Entregar lo que llevo', generar, { clase: a.completa ? 'pri' : '' })),
    salida, pie);
}

function tareas(ctx) {
  const datos = progreso();
  const recibir = pegarCodigo({
    id: 'codigo-tarea', etiqueta: 'Pega el código que te dio tu docente', accion: 'Recibir tarea',
    leer(texto) {
      const r = leerTarea(ctx.MUNDOS, texto);
      if (r.error) return r.error;
      const x = recibirTarea(progreso(), r.datos);
      if (x.error) return x.error;
      guardar(); ctx.repintar(); avisar(`Tarea recibida: ${x.tarea.titulo}`);
      document.getElementById(`t-${x.tarea.id}`)?.closest('article').scrollIntoView({ block: 'nearest' });
    }
  });
  return h('section', { class: 'tareas', 'aria-labelledby': 'tareas-h' },
    h('h2', { id: 'tareas-h' }, datos.tareas.length ? 'Tus tareas' : '¿Tienes una tarea?'),
    [...datos.tareas].reverse().map(t => tarjetaTarea(ctx, t)),
    datos.tareas.length ? h('details', { class: 'otra' }, h('summary', null, 'Recibir otra tarea'), recibir) : recibir);
}

export function vistaRuta(ctx) {
  estado();
  const p = perfil(), datos = progreso(), cab = h('header', { class: 'cab-pagina con-avatar' }, avatar(p, 'grande'), h('div', null,
    h('h1', null, p.apodo ? `La ruta de ${p.apodo}` : 'Mi ruta'),
    p.grado ? h('p', { class: 'suave' }, `${p.grado}.º grado · ${ETAPA(p.grado)} · `, h('a', { href: '#perfil' }, 'Cambiar')) : null));
  let cuerpo;
  if (!p.grado) cuerpo = h('div', { class: 'ruta-sin' }, elegirGrado(ctx), tareas(ctx));
  else {
    const r = rutaDe(ctx.MUNDOS, ctx.GRADOS, p.grado, datos);
    cuerpo = h('div', { class: 'ruta-cols' },
      siguiente(ctx, r),
      h('div', { class: 'ruta-lado' }, medidor(r), tareas(ctx)),
      h('section', { class: 'camino', 'aria-labelledby': 'camino-h' }, h('h2', { id: 'camino-h' }, 'El sendero de tu grado'), sendero(ctx, r)));
  }
  return h('div', { class: 'pagina' }, barraSitio(ctx, 'ruta'), h('main', { class: 'ancho' }, cab, cuerpo));
}
