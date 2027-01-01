// Recorrido de demostración: elige nivel y duración, y presenta con un guion flotante.
import { h, icono, barraSitio } from './comun.js';
import { DEMO, DURACIONES, armarDemo } from '../datos/demo.js';

let sesion = null, barra = null;
const quitarBarra = () => { barra?.remove(); barra = null; };

/** Se llama al cambiar de página: muestra el guion si el mundo pertenece a la demostración en curso. */
export function demoEnRuta(ctx, ruta) {
  quitarBarra();
  if (!sesion) return;
  const i = sesion.paradas.findIndex(p => p.id === ruta);
  if (i < 0) { if (ruta !== 'demo') sesion = null; return; }
  const P = sesion.paradas[i], sig = sesion.paradas[i + 1];
  const cuerpo = h('div', { class: 'demo-guion' }, h('p', { class: 'demo-decir' }, '«', P.decir, '»'), h('p', null, h('strong', null, 'Haz: '), P.hacer));
  const ver = h('button', { type: 'button', class: 'boton', 'aria-expanded': 'true', onclick: () => { cuerpo.hidden = !cuerpo.hidden; ver.setAttribute('aria-expanded', String(!cuerpo.hidden)); ver.textContent = cuerpo.hidden ? 'Ver guion' : 'Ocultar'; } }, 'Ocultar');
  if (matchMedia('(max-width: 760px)').matches) ver.click();
  barra = h('aside', { class: 'demo-barra', 'aria-label': 'Guion de la demostración' },
    h('div', { class: 'demo-cab' }, h('span', null, `Demo ${DEMO[sesion.nivel].n} · ${i + 1} de ${sesion.paradas.length}`), ver,
      sig ? h('a', { class: 'boton pri', href: `#${sig.id}` }, 'Próximo mundo', icono('adelante')) : h('a', { class: 'boton pri', href: '#demo' }, 'Cerrar la demo'),
      h('button', { type: 'button', class: 'bi', 'aria-label': 'Salir de la demostración', onclick: () => { sesion = null; quitarBarra(); } }, icono('cerrar'))), cuerpo);
  document.body.append(barra);
  if (!sig) sesion.cierre = true;
}

export function vistaDemo(ctx) {
  const por = new Map(ctx.MUNDOS.map(m => [m.id, m]));
  const cierre = sesion?.cierre; let nivel = sesion?.nivel ?? 'primaria', min = 10; sesion = null;
  const lista = h('div', { class: 'demo-lista', 'aria-live': 'polite' });
  const grupo = (et, ops, get, set) => h('div', { class: 'demo-grupo', role: 'group', 'aria-label': et }, h('span', null, et), h('div', null, ops.map(([v, t]) => h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(get() === v), onclick: e => { set(v); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); pintar(); } }, t))));
  function pintar() {
    const d = armarDemo(nivel, min), paradas = d.paradas.filter(p => por.has(p.id));
    lista.replaceChildren(
      h('h2', null, DEMO[nivel].lema), h('p', { class: 'intro' }, `${paradas.length} mundos en unos ${d.minutos} minutos.`),
      h('ol', null, paradas.map(p => h('li', null, h('img', { src: `img/${p.id}.jpg`, alt: '', width: 320, height: 180 }), h('div', null, h('h3', null, por.get(p.id).titulo), h('p', { class: 'demo-decir' }, '«', p.decir, '»'), h('p', null, h('strong', null, 'Haz: '), p.hacer))))),
      h('a', { class: 'boton pri grande', href: `#${paradas[0].id}`, onclick: () => { sesion = { nivel, paradas }; ctx.elegirNivel(nivel); } }, 'Empezar la demostración', icono('adelante')));
  }
  pintar();
  return h('div', { class: 'pagina demo' }, barraSitio(ctx, 'demo'),
    h('main', null,
      cierre ? h('section', { class: 'demo-cierre' }, h('h2', null, '¿Seguimos?'), h('p', null, `Istmo tiene ${ctx.MUNDOS.length} mundos, desde 1.º hasta 12.º grado.`), h('div', { class: 'acciones' }, h('a', { class: 'boton pri', href: '#programa' }, 'Ver el programa por grado'), h('a', { class: 'boton', href: '#docentes' }, 'Panel para docentes'))) : null,
      h('h1', null, 'Presenta Istmo'),
      h('p', { class: 'intro' }, 'Un recorrido con guion para mostrar la plataforma en un colegio. Abre cada mundo una vez antes de la reunión para que cargue más rápido.'),
      h('div', { class: 'demo-opciones' }, grupo('Nivel', Object.entries(DEMO).map(([k, v]) => [k, v.n]), () => nivel, v => nivel = v), grupo('Tiempo', DURACIONES.map(x => [x, `${x} min`]), () => min, v => min = v)), lista));
}
