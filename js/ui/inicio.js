// Portada con el catálogo por materia y vista del programa por grado.
import { h, icono, resumenAvance, progreso, perfil, guardar, barraSitio } from './comun.js';
import { buscarMundos, continuar, NIVELES } from '../modelos/aula.js';

export function imagen(m) {
  const caja = h('div', { class: 'foto' }, h('span', { class: 'foto-nombre', 'aria-hidden': 'true' }, m.titulo));
  const i = h('img', { src: `img/${m.id}.jpg`, alt: '', loading: 'lazy', width: 1280, height: 720 });
  i.addEventListener('load', () => caja.classList.add('lista'));
  i.addEventListener('error', () => i.remove());
  caja.append(i);
  return caja;
}

export function tarjeta(m, ctx, clase = '') {
  const a = resumenAvance(m);
  const g = m.niveles.map(n => n.nombre).join(', ');
  const nums = m.niveles.flatMap(n => String(n.grados ?? '').match(/\d+/g) ?? []).map(Number);
  const rango = nums.length ? `${Math.min(...nums) < Math.max(...nums) ? `${Math.min(...nums)}.º a ` : ''}${Math.max(...nums)}.º grado` : '';
  return h('a', { class: `tarjeta ${clase}`, href: `#${m.id}`, style: `--mat:${ctx.MATERIAS[m.materia]?.color ?? '#999'}` },
    imagen(m),
    h('div', { class: 'cuerpo' },
      h('h3', null, m.titulo),
      h('p', null, m.resumen),
      h('p', { class: 'meta' }, h('span', { class: 'punto', 'aria-hidden': 'true' }), g, rango ? h('span', { class: 'gr' }, rango) : null),
      a ? h('div', { class: 'avance' }, h('span', { class: 'riel' }, h('span', { style: `width:${Math.round(a.fraccion * 100)}%` })), h('span', null, a.texto)) : null));
}

const filtro = { q: '', materia: '', nivel: '' }; // se conserva al volver de un mundo

function buscador(ctx, secciones) {
  const { MUNDOS, MATERIAS, GRADOS } = ctx;
  const cuenta = h('p', { class: 'cuantos', role: 'status' }), hallados = h('div', { class: 'mas hallados' });
  const campo = h('input', { class: 'campo', type: 'search', id: 'buscar', placeholder: 'célula, energía, planetas…', autocomplete: 'off', maxlength: 60 });
  campo.value = filtro.q;
  const grupo = (nombre, clave, opciones) => {
    const bs = opciones.map(([v, t, color]) => h('button', { type: 'button', class: 'ficha-f', 'aria-pressed': String(filtro[clave] === v), style: color ? `--mat:${color}` : null, onclick: () => { filtro[clave] = v; bs.forEach((b, i) => b.setAttribute('aria-pressed', opciones[i][0] === v)); pintar(); } }, color ? h('span', { class: 'punto', 'aria-hidden': 'true' }) : null, t));
    return h('div', { class: 'filtro', role: 'group', 'aria-label': nombre }, bs);
  };
  function pintar() {
    const activo = !!(filtro.q.trim() || filtro.materia || filtro.nivel);
    const lista = activo ? buscarMundos(MUNDOS, GRADOS, filtro) : [];
    cuenta.textContent = !activo ? '' : lista.length ? `${lista.length} ${lista.length === 1 ? 'mundo encontrado' : 'mundos encontrados'}` : 'Ningún mundo coincide. Prueba con otra palabra o quita un filtro.';
    hallados.replaceChildren(...lista.map(m => tarjeta(m, ctx)));
    hallados.hidden = !activo;
    for (const s of secciones) s.hidden = activo;
  }
  campo.addEventListener('input', () => { filtro.q = campo.value; pintar(); });
  const nodo = h('div', { class: 'buscador', role: 'search' },
    h('label', { for: 'buscar' }, 'Busca un mundo'),
    h('div', { class: 'con-ico' }, icono('buscar'), campo),
    h('div', { class: 'filtros' },
      grupo('Materia', 'materia', [['', 'Todas las materias'], ...Object.entries(MATERIAS).map(([id, m]) => [id, m.n, m.color])]),
      grupo('Nivel', 'nivel', [['', 'Todos los niveles'], ...NIVELES.map(n => [n, n[0].toUpperCase() + n.slice(1)])])),
    cuenta);
  pintar();
  return [nodo, hallados];
}

function tarjetaContinuar(ctx) {
  const c = continuar(ctx.MUNDOS, progreso());
  if (!c) return null;
  return h('a', { class: 'continuar', href: `#${c.mundo.id}`, style: `--mat:${ctx.MATERIAS[c.mundo.materia]?.color}`, onclick: () => ctx.elegirNivel(c.nivel.id) },
    imagen(c.mundo),
    h('span', { class: 'continuar-t' },
      h('span', { class: 'sobre' }, 'Continúa donde quedaste'),
      h('strong', null, c.mundo.titulo),
      h('span', { class: 'riel', 'aria-hidden': 'true' }, h('span', { style: `width:${Math.round(c.visto / c.total * 100)}%` })),
      h('small', null, `${c.nivel.nombre} · paso ${c.visto} de ${c.total}`)));
}

export function vistaInicio(ctx) {
  const { MUNDOS, MATERIAS } = ctx;
  const bosque = MUNDOS.find(m => m.id === 'bosque') ?? MUNDOS[0];
  const catalogo = h('div', { class: 'catalogo', id: 'catalogo' });
  const secciones = [];
  let k = 0;
  for (const [mid, mat] of Object.entries(MATERIAS)) {
    const lista = MUNDOS.filter(m => m.materia === mid);
    if (!lista.length) continue;
    const lado = k++ % 2;
    secciones.push(h('section', { class: `materia${lado ? ' espejo' : ''}`, style: `--mat:${mat.color}`, 'aria-labelledby': `mat-${mid}` },
      h('header', null, h('h2', { id: `mat-${mid}` }, mat.n), h('p', null, `${lista.length} ${lista.length === 1 ? 'mundo' : 'mundos'}`)),
      h('div', { class: `rejilla n${Math.min(lista.length, 3)}` },
        tarjeta(lista[0], ctx, 'grande'),
        lista.length > 1 ? h('div', { class: 'resto' }, lista.slice(1, 4).map(m => tarjeta(m, ctx))) : null),
      lista.length > 4 ? h('div', { class: 'mas' }, lista.slice(4).map(m => tarjeta(m, ctx))) : null));
  }
  catalogo.append(...buscador(ctx, secciones), ...secciones);
  const seguir = tarjetaContinuar(ctx), sinRuta = !perfil().grado;
  const entrar = h('a', { class: 'boton pri', href: `#${bosque.id}` }, 'Entrar al bosque', icono('adelante'));
  const bajar = h('button', { class: 'bajar', type: 'button', onclick: () => catalogo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, `Explora los ${MUNDOS.length} mundos`, icono('abajo'));
  const fuentes = new Map();
  for (const m of MUNDOS) for (const [n, u] of m.modelo?.fuentes ?? []) fuentes.set(u, n);
  return h('div', { class: 'inicio' },
    h('header', { class: `heroe${seguir ? ' con-seguir' : ''}` },
      barraSitio(ctx, 'inicio'),
      h('div', { class: 'lema' },
        h('h1', null, 'Istmo'),
        h('p', null, 'La ciencia se entiende cuando la tocas.'),
        h('div', { class: 'acciones' }, entrar, h('a', { class: 'boton', href: '#ruta' }, sinRuta ? 'Armar mi ruta' : 'Mi ruta'))),
      seguir,
      bajar),
    h('main', null, catalogo),
    h('footer', { class: 'pie' },
      h('p', null, 'Istmo es un proyecto independiente. No es un sitio oficial del Ministerio de Educación de Panamá (MEDUCA) ni está avalado por esa institución.'),
      h('p', null, 'Las voces en off se generaron con ', h('a', { href: 'https://huggingface.co/hexgrad/Kokoro-82M', target: '_blank', rel: 'noopener' }, 'Kokoro'), ' (licencia Apache 2.0). Los sonidos se sintetizan en tu equipo.'),
      fuentes.size ? h('details', null, h('summary', null, `Fuentes científicas (${fuentes.size})`), h('ul', null, [...fuentes].map(([u, n]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, n))))) : null));
}

const ETAPAS = [['Primaria', 1, 6], ['Premedia', 7, 9], ['Media', 10, 12]];

export function vistaPrograma(ctx) {
  const { GRADOS, MUNDOS, MATERIAS } = ctx;
  let sel = progreso().grado ?? perfil().grado ?? 1;
  if (!GRADOS.some(g => g.g === sel)) sel = GRADOS[0]?.g;
  const panel = h('section', { class: 'grado', 'aria-live': 'polite' });
  const botones = new Map();
  const elegir = n => {
    sel = n; progreso().grado = n; guardar();
    for (const [k, b] of botones) b.setAttribute('aria-pressed', k === n);
    const G = GRADOS.find(g => g.g === n);
    const temas = G?.temas ?? [];
    const con = temas.filter(t => t.mundos?.some(id => MUNDOS.some(m => m.id === id))).length;
    const areas = new Map();
    for (const t of temas) (areas.get(t.area) ?? areas.set(t.area, []).get(t.area)).push(t);
    panel.replaceChildren(
      h('header', null,
        h('h2', null, `${n}.º grado`, G?.etapa ? h('span', null, ` · ${G.etapa}`) : null),
        h('p', null, `${con} de ${temas.length} temas ya tienen un mundo interactivo.`),
        h('ul', { class: 'pdfs', 'aria-label': 'Programas oficiales en PDF' }, (G?.programas ?? []).map(([nom, url]) => h('li', null, h('a', { href: url, target: '_blank', rel: 'noopener' }, nom, icono('fuera')))))),
      ...[...areas].map(([area, lista]) => h('div', { class: 'area' },
        h('h3', null, area),
        h('ul', null, lista.map(t => {
          const ms = (t.mundos ?? []).map(id => MUNDOS.find(m => m.id === id)).filter(Boolean);
          return h('li', { class: ms.length ? '' : 'sin' },
            h('span', { class: 'tema' }, t.t),
            h('span', { class: 'mundos' }, ms.length
              ? ms.map(m => h('a', { href: `#${m.id}`, style: `--mat:${MATERIAS[m.materia]?.color}`, onclick: () => ctx.elegirNivel(n <= 6 ? 'primaria' : n <= 9 ? 'premedia' : 'media') }, h('span', { class: 'punto', 'aria-hidden': 'true' }), m.titulo))
              : h('em', null, 'Aún sin mundo')));
        })))));
  };
  const selector = h('div', { class: 'selector', role: 'group', 'aria-label': 'Elige tu grado' },
    ETAPAS.map(([nom, a, b]) => h('div', { class: 'etapa' }, h('span', null, nom), h('div', null,
      GRADOS.filter(g => g.g >= a && g.g <= b).map(g => {
        const bt = h('button', { type: 'button', 'aria-label': `${g.g}.º grado`, onclick: () => elegir(g.g) }, `${g.g}.º`);
        botones.set(g.g, bt);
        return bt;
      })))));
  elegir(sel);
  return h('div', { class: 'programa' },
    barraSitio(ctx, 'programa'),
    h('main', null,
      h('h1', null, 'El programa, grado por grado'),
      h('p', { class: 'intro' }, 'Temas de los programas oficiales de ciencias y los mundos de Istmo que los cubren. Lo que todavía no tiene mundo también aparece, para que sepas qué falta.'),
      selector, panel),
    h('footer', { class: 'pie' }, h('p', null, 'Proyecto independiente: no es un sitio oficial de MEDUCA. Consulta siempre el programa oficial vigente.')));
}
