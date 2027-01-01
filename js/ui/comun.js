// Utilidades compartidas de la interfaz.
import { migrar, perfilActivo, COLORES } from '../modelos/aula.js';
export function h(tag, at, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...hijos.flat(3).filter(x => x != null && x !== false));
  return e;
}

const P = {
  atras: '<path d="M15 5l-7 7 7 7"/>', adelante: '<path d="M9 5l7 7-7 7"/>', abajo: '<path d="M6 9l6 6 6-6"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  sonido: '<path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>', mudo: '<path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6"/>',
  pantalla: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', ojo: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  ojoNo: '<path d="M4 4l16 16M9.5 6c.8-.3 1.6-.5 2.5-.5 6.500 0 10 6.500 10 6.500s-1 1.9-3 3.6M14 18.200c-.6.200-1.300.300-2 .300-6.500 0-10-6.500-10-6.500s1.4-2.600 4-4.500"/>',
  repetir: '<path d="M4 12a8 8 0 108-8 8.500 8.500 0 00-6 2.600L4 9M4 4v5h5"/>', pista: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z"/>',
  bien: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', mal: '<path d="M7 7l10 10M17 7L7 17"/>', reto: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>',
  modelo: '<path d="M4 20V4M4 20h16M7 16c3 0 3-9 6-9s3 5 6 5"/>', docente: '<path d="M2 9l10-5 10 5-10 5L2 9zM6 11.500V17c3.500 2.700 8.500 2.700 12 0v-5.500M22 9v6"/>',
  controles: '<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2.200"/><circle cx="8" cy="16" r="2.200"/>', libro: '<path d="M12 6C9.500 4.500 6.500 4.500 3 5.500v13c3.500-1 6.500-1 9 .5 2.500-1.500 5.500-1.500 9-.5v-13c-3.500-1-6.500-1-9 .5zM12 6v13"/>',
  calidad: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4M8 13l3-4 2.5 2.500L15 9.500l2 3.500"/>',
  fuera: '<path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/>',
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', ruta: '<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.5 19H15a3.5 3.5 0 000-7H9a3.5 3.5 0 010-7h6.5"/>',
  prueba: '<path d="M9 4h6v3H9zM8 5H5v16h14V5h-3M8.5 14l2.5 2.5 4.5-5"/>', grado: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', copiar: '<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>', mas: '<path d="M12 5v14M5 12h14"/>',
  hoja: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 14M5 19l9-9"/>', gota: '<path d="M12 3.5s6.5 7 6.5 11.500a6.500 6.500 0 01-13 0c0-4.500 6.500-11.500 6.500-11.500z"/>',
  estrella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.9-5.3 2.9 1.1-5.8-4.3-4.1 5.9-.8z"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.500 12h3M18.500 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.700 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  luna: '<path d="M19.500 14.500A8 8 0 019.500 4.500a8 8 0 1010 10z"/>', atomo: '<ellipse cx="12" cy="12" rx="9.500" ry="3.800" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9.500" ry="3.800" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="1.300"/>'
};
export function icono(n) {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] ?? ''}</svg>`;
  return s;
}

// Estado: localStorage puede no existir (marco aislado, modo privado). Si falla, todo sigue en memoria y se avisa una vez.
const CLAVE = 'istmo.v1';
let memoria = null, avisado = false;
function sinGuardar() {
  if (avisado) return;
  avisado = true;
  setTimeout(() => avisar('Este navegador no deja guardar. Puedes usar Istmo, pero el avance se perderá al cerrar la página.', 9), 400);
}
export function estado() {
  if (memoria) return memoria;
  let texto = null, crudo = null;
  try { texto = localStorage.getItem(CLAVE); } catch { sinGuardar(); }
  try { crudo = JSON.parse(texto); } catch {
    try { localStorage.setItem(`${CLAVE}.danado`, texto); } catch { } // se aparta antes de escribir encima
  }
  return memoria = migrar(crudo);
}
export const perfil = () => perfilActivo(estado());
/** El progreso del perfil activo. */
export const progreso = () => perfil().datos;
export function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(estado())); } catch { sinGuardar(); } }
export function avance(id, nivel) {
  const m = progreso().mundos[id] ??= { niveles: {} };
  return m.niveles[nivel] ??= { paso: 0, visto: 0, retos: [], quiz: null, fin: false };
}
/** Resumen para las tarjetas: { texto, fraccion } o null si no ha empezado. */
export function resumenAvance(mundo) {
  const g = progreso().mundos[mundo.id];
  if (!g) return null;
  let mejor = null;
  for (const n of mundo.niveles) {
    const a = g.niveles?.[n.id];
    if (!a || (!a.visto && !a.fin)) continue;
    const f = a.fin ? 1 : Math.min(1, a.visto / Math.max(1, n.pasos.length));
    if (!mejor || f > mejor.fraccion) mejor = { fraccion: f, texto: a.fin ? `${n.nombre} completado` : `${n.nombre}: paso ${a.visto} de ${n.pasos.length}` };
  }
  return mejor;
}

export const grados = g => Array.isArray(g) ? (g.length > 1 ? `${g[0]}.º a ${g.at(-1)}.º` : `${g[0]}.º`) : String(g ?? '');

let tAviso = 0;
export function avisar(texto, segundos = 4) {
  const a = document.getElementById('aviso');
  a.textContent = texto;
  a.classList.add('ver');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => a.classList.remove('ver'), segundos * 1000);
}

export const avatar = (p, clase = '') => h('span', { class: `avatar ${clase}`, style: `--av:${COLORES[p.color] ?? COLORES[0]}`, 'aria-hidden': 'true' }, icono(p.figura ?? 'hoja'));
export const nombreDe = p => p.apodo || 'Estudiante';

// ---------- barra del sitio ----------
const SECCIONES = [['inicio', 'Inicio', 'inicio'], ['ruta', 'Mi ruta', 'ruta'], ['examen', 'Evaluación', 'prueba'], ['programa', 'Por grado', 'grado'], ['docentes', 'Docentes', 'docente']];
export function barraSitio(ctx, actual) {
  const bs = h('button', { class: 'bi', type: 'button' });
  const pintar = () => { bs.replaceChildren(icono(ctx.audio.activo ? 'sonido' : 'mudo')); bs.setAttribute('aria-label', ctx.audio.activo ? 'Silenciar' : 'Activar el sonido'); };
  bs.addEventListener('click', () => { ctx.alternarSonido(); pintar(); });
  pintar();
  const p = perfil();
  return h('div', { class: 'sitio' },
    h('a', { class: 'marca', href: '#inicio' }, 'Istmo'),
    h('span', { class: 'hueco' }),
    h('nav', { class: 'secciones', 'aria-label': 'Principal' }, SECCIONES.map(([r, t, ic]) => h('a', { class: 'enlace', href: `#${r}`, 'aria-current': actual === r ? 'page' : null }, icono(ic), h('span', null, t)))),
    h('a', { class: 'yo', href: '#perfil', 'aria-current': actual === 'perfil' ? 'page' : null, 'aria-label': `Perfiles. Ahora: ${nombreDe(p)}` }, avatar(p), h('span', { class: 'yo-n' }, p.apodo || 'Perfil')),
    bs);
}

// ---------- piezas compartidas ----------
export const boton = (texto, fn, { clase = '', ic, ...at } = {}) => h('button', { type: 'button', class: `boton ${clase}`, onclick: fn, ...at }, ic ? icono(ic) : null, texto);

/** Confirmación dentro de la página (en un marco aislado no existe confirm()). */
export function confirmar(donde, { pregunta, si, alSi }) {
  const antes = [...donde.childNodes], foco = document.activeElement;
  const no = boton('Cancelar', () => { donde.replaceChildren(...antes); foco?.focus(); });
  donde.replaceChildren(h('div', { class: 'confirmar', role: 'group', 'aria-label': pregunta }, h('p', null, pregunta), h('div', { class: 'fila-b' }, boton(si, alSi, { clase: 'pri' }), no)));
  no.focus();
}

/** Código de texto con botón para copiar; si el portapapeles se niega, queda seleccionado. */
export function cajaCodigo(codigo, etiqueta) {
  const area = h('textarea', { class: 'campo codigo', readonly: true, rows: 3, spellcheck: 'false', 'aria-label': etiqueta, onfocus: e => e.target.select() });
  area.value = codigo;
  const dicho = h('p', { class: 'nota-campo', role: 'status' }, `${codigo.length} caracteres.`);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(codigo); dicho.textContent = 'Copiado. Pégalo donde lo vayas a enviar.'; }
    catch { area.focus(); area.select(); dicho.textContent = 'No se pudo copiar solo. El código quedó seleccionado: cópialo con Ctrl+C o manteniéndolo pulsado.'; }
  };
  return h('div', { class: 'caja-codigo' }, area, h('div', { class: 'fila-b' }, boton('Copiar código', copiar, { clase: 'pri', ic: 'copiar' })), dicho);
}

/** Formulario para pegar un código. `leer` devuelve un mensaje de error o nada. */
export function pegarCodigo({ id, etiqueta, accion, leer, filas = 2 }) {
  const area = h('textarea', { class: 'campo codigo', id, rows: filas, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': `${id}-e`, maxlength: 400000 });
  const error = h('p', { class: 'error', id: `${id}-e`, role: 'alert' });
  return h('form', { class: 'pegar', onsubmit: e => {
    e.preventDefault();
    const m = leer(area.value);
    error.textContent = m ?? '';
    area.setAttribute('aria-invalid', !!m);
  } }, h('label', { for: id }, etiqueta), area, error, h('div', { class: 'fila-b' }, h('button', { type: 'submit', class: 'boton' }, accion)));
}
