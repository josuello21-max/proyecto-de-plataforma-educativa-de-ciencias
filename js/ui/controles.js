// Panel de controles, lecturas y gráfica generado a partir del mundo.
import { h } from './comun.js';
import { fmt } from '../motor/util.js';

const decimales = c => c.d ?? Math.min(3, (String(c.paso ?? 1).split('.')[1] ?? '').length);
const texto = (c, v) => c.pct ? `${Math.round(v * 100)} %` : `${fmt(Number(v), decimales(c))}${c.u ? ' ' + c.u : ''}`;

export function crearControles(m3, { alUsar }) {
  const lista = h('div', { class: 'lista-controles' });
  const tabla = h('dl', { class: 'lecturas' });
  const lienzo = h('canvas', { class: 'grafica', role: 'img' });
  const leyenda = h('div', { class: 'leyenda' });
  const tituloG = h('h3', null);
  const cajaG = h('figure', { class: 'caja-grafica', hidden: true }, tituloG, lienzo, leyenda);
  const raiz = h('div', { class: 'controles-cuerpo' }, lista, tabla, cajaG);
  let firma = '', sinc = [], arrastrando = null, firmaLect = '', firmaG = '';

  const usar = (id, v) => {
    const redibujar = m3.poner(id, v);
    alUsar(id);
    if (redibujar) dibujar(true); else sincronizar();
  };
  const firmaDe = cs => JSON.stringify(cs.map(c => [c.id, c.t, c.n, c.min, c.max, c.op]));

  function dibujar(forzar) {
    const cs = m3.controles ?? [], f = firmaDe(cs);
    if (!forzar && f === firma) return;
    firma = f;
    const foco = lista.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    sinc = [];
    const nodos = [];
    let grupo = null;
    for (const c of cs) {
      if (c.t === 'b') {
        if (!grupo) nodos.push(grupo = h('div', { class: 'botones' }));
        grupo.append(h('button', { type: 'button', class: `boton${c.pri ? ' pri' : ''}${c.chico ? ' chico' : ''}`, 'data-k': c.id, title: c.nota, 'aria-label': c.nota, onclick: () => usar(c.id, true) }, c.n));
        continue;
      }
      grupo = null;
      if (c.t === 'r') {
        const salida = h('output', null);
        const r = h('input', { type: 'range', min: c.min, max: c.max, step: c.paso, 'data-k': c.id });
        r.addEventListener('input', () => { arrastrando = r; salida.textContent = texto(c, r.value); r.setAttribute('aria-valuetext', salida.textContent); pista(r); usar(c.id, +r.value); });
        for (const ev of ['change', 'pointerup', 'pointercancel', 'blur']) r.addEventListener(ev, () => arrastrando = null);
        nodos.push(h('label', { class: 'rango' }, h('span', { class: 'fila' }, h('span', null, c.n), salida), r));
        sinc.push(() => {
          const v = m3.valores?.[c.id];
          if (v == null || r === arrastrando) return;
          if (Math.abs(+r.value - v) > (c.paso ?? 0) / 2 || !r.dataset.ok) { r.value = v; r.dataset.ok = 1; pista(r); }
          const t = texto(c, v);
          if (salida.textContent !== t) { salida.textContent = t; r.setAttribute('aria-valuetext', t); }
        });
      } else if (c.t === 'o') {
        const bs = c.op.map(([v, et], i) => h('button', { type: 'button', 'data-k': `${c.id}:${i}`, onclick: () => usar(c.id, v) }, et));
        nodos.push(h('div', { class: 'opciones', role: 'group', 'aria-label': c.n }, h('span', { class: 'nombre' }, c.n), h('div', null, bs)));
        sinc.push(() => bs.forEach((b, i) => b.setAttribute('aria-pressed', m3.valores?.[c.id] === c.op[i][0])));
      } else if (c.t === 's') {
        const b = h('button', { type: 'button', class: 'interruptor', role: 'switch', 'data-k': c.id, onclick: () => usar(c.id, !m3.valores?.[c.id]) }, h('span', null, c.n), h('span', { class: 'perilla', 'aria-hidden': 'true' }));
        nodos.push(b);
        sinc.push(() => b.setAttribute('aria-checked', !!m3.valores?.[c.id]));
      }
    }
    lista.replaceChildren(...nodos);
    sincronizar();
    if (foco) lista.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus();
  }
  function pista(r) { r.style.setProperty('--v', `${(r.value - r.min) / (r.max - r.min) * 100}%`); }
  function sincronizar() { for (const f of sinc) f(); }

  function lecturas() {
    const l = m3.lecturas?.() ?? [], f = JSON.stringify(l);
    if (f === firmaLect) return;
    firmaLect = f;
    tabla.replaceChildren(...l.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
  }

  function grafica() {
    const G = m3.grafica;
    cajaG.hidden = !G;
    if (!G || !lienzo.clientWidth) return;
    const f = `${G.titulo}|${JSON.stringify(G.leyenda)}`;
    if (f !== firmaG) {
      firmaG = f;
      tituloG.textContent = G.titulo;
      lienzo.setAttribute('aria-label', G.titulo);
      leyenda.replaceChildren(...(G.leyenda ?? []).map(([n, c]) => h('span', null, h('i', { style: `background:${c}` }), n)));
    }
    const w = lienzo.clientWidth, al = lienzo.clientHeight, pr = Math.min(devicePixelRatio || 1, 2);
    if (lienzo.width !== Math.round(w * pr) || lienzo.height !== Math.round(al * pr)) { lienzo.width = Math.round(w * pr); lienzo.height = Math.round(al * pr); }
    const g = lienzo.getContext('2d');
    g.setTransform(pr, 0, 0, pr, 0, 0);
    g.clearRect(0, 0, w, al);
    g.save(); G.dibujar(g, w, al); g.restore();
  }

  dibujar(true);
  lecturas();
  return {
    raiz,
    redibujar: () => { dibujar(true); lecturas(); },
    tick() { dibujar(false); sincronizar(); lecturas(); grafica(); }
  };
}
