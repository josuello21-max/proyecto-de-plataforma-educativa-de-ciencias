// Perfiles del dispositivo, con respaldo en texto. No se piden datos personales.
import { h, icono, boton, estado, progreso, guardar, avisar, barraSitio, avatar, nombreDe, confirmar, cajaCodigo, pegarCodigo } from './comun.js';
import { COLORES, FIGURAS, MAX_PERFILES, crearPerfil, borrarPerfil, esAnonimo, sinProgreso, codigoRespaldo, leerRespaldo, restaurar, limpiar, rutaDe } from '../modelos/aula.js';
import { CALIDADES } from '../motor/efectos.js';

const NOMBRE_COLOR = ['rojo', 'ámbar', 'verde', 'azul', 'lila', 'rosado'];
const NOMBRE_FIGURA = { hoja: 'hoja', gota: 'gota', estrella: 'estrella', sol: 'sol', luna: 'luna', atomo: 'átomo' };
let editando = null; // id del perfil en el formulario, 'nuevo' o null

export function vistaPerfil(ctx) {
  const e = estado();
  const repintar = foco => { ctx.repintar(); document.querySelector(foco ?? 'h1')?.focus(); };
  const inicial = e.perfiles.length === 1 && esAnonimo(e.perfiles[0]);
  if (editando && editando !== 'nuevo' && !e.perfiles.some(p => p.id === editando)) editando = null;

  function formulario(p) {
    const v = { apodo: p?.apodo ?? '', grado: p?.grado ?? (inicial ? e.perfiles[0].grado : null), color: p?.color ?? (e.perfiles.length - (inicial ? 1 : 0)) % COLORES.length, figura: p?.figura ?? FIGURAS[(e.perfiles.length - (inicial ? 1 : 0)) % FIGURAS.length] };
    const campo = h('input', { class: 'campo', id: 'apodo', maxlength: 24, autocomplete: 'off', 'aria-describedby': 'apodo-n', oninput: x => v.apodo = x.target.value });
    campo.value = v.apodo;
    const error = h('p', { class: 'error', role: 'alert' });
    const muestra = h('div', { class: 'muestra' }, avatar(v, 'grande'));
    const radios = (nombre, clave, valores, contenido, etiqueta) => valores.map(val => {
      const r = h('input', { type: 'radio', name: nombre, value: val, 'aria-label': etiqueta(val), onchange: () => { v[clave] = val; muestra.replaceChildren(avatar(v, 'grande')); } });
      r.checked = v[clave] === val;
      return h('label', null, r, contenido(val));
    });
    return h('form', { class: 'bloque form-perfil', novalidate: true, onsubmit: ev => {
      ev.preventDefault();
      const apodo = limpiar(v.apodo, 24);
      if (!apodo) { error.textContent = 'Escribe un apodo de 1 a 24 caracteres.'; return campo.focus(); }
      if (!v.grado) { error.textContent = 'Elige tu grado.'; return ev.target.querySelector('input[name="grado"]').focus(); }
      if (p) {
        Object.assign(p, { apodo, color: v.color, figura: v.figura });
        if (p.grado !== v.grado) { p.grado = v.grado; p.datos.grado = v.grado; }
      } else {
        const r = crearPerfil(e, { ...v, apodo });
        if (r.error) return error.textContent = r.error;
      }
      editando = null; guardar(); repintar(); avisar(p ? 'Cambios guardados.' : `¡Hola, ${apodo}! Tu perfil está listo.`);
    } },
      h('h2', null, p ? 'Editar perfil' : inicial ? 'Crea tu perfil' : 'Nuevo perfil'),
      inicial && !p && !sinProgreso(e.perfiles[0].datos) ? h('p', { class: 'suave' }, 'El avance que ya tienes pasa a este perfil.') : null,
      h('div', { class: 'form-cab' }, muestra, h('div', { class: 'campo-g' }, h('label', { for: 'apodo' }, 'Apodo'), campo, h('p', { class: 'suave chico', id: 'apodo-n' }, 'Mejor un apodo que tu nombre completo. Hasta 24 caracteres.'))),
      h('fieldset', null, h('legend', null, 'Grado'), h('div', { class: 'elige-r grados-r' }, radios('grado', 'grado', Array.from({ length: 12 }, (_, i) => i + 1), g => h('span', null, `${g}.º`), g => `${g}.º grado`))),
      h('fieldset', null, h('legend', null, 'Color'), h('div', { class: 'elige-r colores-r' }, radios('color', 'color', COLORES.map((_, i) => i), i => h('span', { style: `--av:${COLORES[i]}` }), i => NOMBRE_COLOR[i]))),
      h('fieldset', null, h('legend', null, 'Figura'), h('div', { class: 'elige-r figuras-r' }, radios('figura', 'figura', FIGURAS, f => h('span', null, icono(f)), f => NOMBRE_FIGURA[f]))),
      error,
      h('div', { class: 'fila-b' }, h('button', { type: 'submit', class: 'boton pri' }, p ? 'Guardar cambios' : 'Crear perfil'), inicial && !p ? null : boton('Cancelar', () => { editando = null; repintar(); })));
  }

  function tarjetaPerfil(p) {
    const activo = p.id === e.actual, acc = h('div', { class: 'fila-b' });
    const r = p.grado ? rutaDe(ctx.MUNDOS, ctx.GRADOS, p.grado, p.datos) : null;
    acc.append(
      activo ? h('a', { class: 'boton pri', href: '#ruta' }, 'Mi ruta') : boton('Usar este perfil', () => { e.actual = p.id; guardar(); repintar('.perfil.activo a'); avisar(`Ahora estás como ${nombreDe(p)}.`); }, { 'aria-label': `Usar el perfil de ${nombreDe(p)}` }),
      boton('Editar', () => { editando = p.id; repintar('#apodo'); }, { 'aria-label': `Editar el perfil de ${nombreDe(p)}` }),
      boton('Borrar', () => confirmar(acc, { pregunta: `¿Borrar el perfil de ${nombreDe(p)} y todo su avance? No se puede deshacer. Si quieres conservarlo, copia antes su respaldo.`, si: 'Sí, borrar', alSi: () => { borrarPerfil(e, p.id); guardar(); repintar(); avisar('Perfil borrado.'); } }), { 'aria-label': `Borrar el perfil de ${nombreDe(p)}` }));
    return h('li', { class: `bloque perfil${activo ? ' activo' : ''}` },
      avatar(p, 'grande'),
      h('div', null, h('h3', null, nombreDe(p)), h('p', { class: 'suave' }, p.grado ? `${p.grado}.º grado · ${r.porcentaje} % de la ruta` : 'Sin grado todavía'), activo ? h('p', { class: 'en-uso' }, icono('bien'), 'En uso') : null),
      acc);
  }

  const salida = h('div');
  const respaldo = h('section', { class: 'bloque', 'aria-labelledby': 'resp-h' },
    h('h2', { id: 'resp-h' }, 'Respaldo'),
    h('p', { class: 'suave' }, `Un código de texto con el avance ${inicial ? 'guardado en este equipo' : `de ${nombreDe(e.perfiles.find(p => p.id === e.actual))}`}. Guárdalo o llévalo a otro equipo. Restaurar nunca borra lo que ya hay.`),
    h('div', { class: 'fila-b' }, boton('Copiar respaldo', () => { salida.replaceChildren(cajaCodigo(codigoRespaldo(ctx.MUNDOS, e.perfiles.find(p => p.id === e.actual)), 'Código de respaldo')); salida.querySelector('.boton').click(); }, { ic: 'copiar' })),
    salida,
    pegarCodigo({ id: 'codigo-resp', etiqueta: 'Pega un código de respaldo', accion: 'Restaurar respaldo', leer(texto) {
      const r = leerRespaldo(ctx.MUNDOS, texto);
      if (r.error) return r.error;
      const x = restaurar(e, r.datos);
      if (x.error) return x.error;
      progreso(); guardar(); repintar(); avisar(`Respaldo restaurado: ${nombreDe(x.perfil)}.`);
    } }));

  const imagen = () => h('section', { class: 'bloque', 'aria-labelledby': 'cal-h' }, h('h2', { id: 'cal-h' }, 'Calidad de imagen'),
    h('p', { class: 'suave' }, 'Vale para todo este equipo. Si los mundos se traban, elige Ligera; para proyectar en un buen equipo, Alta.'),
    h('div', { class: 'grupo-calidad', role: 'group', 'aria-labelledby': 'cal-h' }, Object.entries(CALIDADES).map(([k, c]) => h('button', { type: 'button', 'aria-pressed': String((e.calidad ?? 'auto') === k), onclick: ev => { ctx.ponerCalidad(k); for (const b of ev.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === ev.currentTarget)); } }, c.n))));
  const enForm = editando === 'nuevo' ? formulario(null) : editando ? formulario(e.perfiles.find(p => p.id === editando)) : inicial ? formulario(null) : null;
  return h('div', { class: 'pagina' }, barraSitio(ctx, 'perfil'), h('main', { class: 'estrecho' },
    h('header', { class: 'cab-pagina' }, h('h1', null, 'Perfiles'), h('p', { class: 'intro' }, 'Cada quien con su avance en el mismo equipo. No pedimos correo, cédula, fecha de nacimiento ni foto: todo se guarda solo aquí.')),
    enForm,
    !inicial ? h('ul', { class: 'perfiles' }, e.perfiles.map(tarjetaPerfil)) : null,
    !inicial && !editando && e.perfiles.length < MAX_PERFILES ? h('div', { class: 'fila-b' }, boton('Agregar perfil', () => { editando = 'nuevo'; repintar('#apodo'); }, { ic: 'mas' })) : null,
    respaldo, imagen()));
}
