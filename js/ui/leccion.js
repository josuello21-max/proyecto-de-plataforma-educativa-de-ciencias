// Panel de lección: pasos narrados, retos, ficha de un punto y prueba final.
import { h, icono, avance, progreso, perfil, guardar, grados } from './comun.js';

export function crearLeccion(ctx, M, api) {
  const { audio } = ctx;
  const raiz = h('section', { class: 'panel leccion', 'aria-label': 'Lección' });
  const libre = h('button', { type: 'button', class: 'boton volver-leccion', hidden: true, onclick: () => ir(i) }, icono('libro'), 'Volver a la lección');
  const anuncio = h('p', { class: 'solo-lector', 'aria-live': 'polite' });
  let N, i = 0, modo = 'paso', tocado = false, habla = null, retoEl = null, A, previo = 'paso';

  const boton = (txt, fn, at = {}, ic) => h('button', { type: 'button', onclick: fn, ...at, class: `boton ${at.class ?? ''}` }, ic ? icono(ic) : null, txt);

  // ---------- narración iluminada ----------
  function parrafo(texto) {
    const p = h('p', { class: 'narrado' });
    const palabras = String(texto ?? '').split(/\s+/).filter(Boolean);
    p.append(...palabras.flatMap(w => [h('span', null, w), ' ']));
    return p;
  }
  function narrar(id, texto, p) {
    habla = null;
    p.classList.remove('sonando');
    const spans = [...p.querySelectorAll('span')];
    let total = 0;
    const fin = spans.map(s => total += s.textContent.length + 1 + (/[.!?:]$/.test(s.textContent) ? 7 : /[,;]$/.test(s.textContent) ? 3 : 0));
    audio.narrar(id, texto, {
      alEmpezar: d => {
        if (!d || !p.isConnected) return;
        spans.forEach(s => s.className = '');
        p.classList.add('sonando');
        habla = { p, spans, fin, total, d, n: 0, t0: ahora() + .15 };
      },
      alTerminar: () => { p.classList.remove('sonando'); habla = null; }
    });
  }
  const ahora = () => audio.c ? audio.c.currentTime : performance.now() / 1000;

  function cuadro() {
    if (!habla) return;
    const t = (ahora() - habla.t0) / habla.d * habla.total;
    let n = habla.n;
    while (n < habla.spans.length && (n ? habla.fin[n - 1] : 0) <= t) habla.spans[n++].className = 'dicha';
    if (n !== habla.n) {
      habla.n = n;
      const s = habla.spans[n - 1], caja = s.closest('.desplaza');
      if (caja && (s.offsetTop + s.offsetHeight > caja.scrollTop + caja.clientHeight || s.offsetTop < caja.scrollTop)) caja.scrollTop = s.offsetTop - caja.clientHeight / 3;
    }
    if (t >= habla.total) { habla.p.classList.remove('sonando'); habla = null; }
  }

  // ---------- pasos ----------
  const paso = () => N.pasos[i];
  function armar(cabeza, cuerpo, pie) {
    raiz.hidden = false; libre.hidden = true;
    raiz.classList.remove('en-prueba');
    raiz.replaceChildren(h('header', null, cabeza), h('div', { class: 'desplaza' }, cuerpo), pie ? h('footer', null, pie) : '');
    api.alCambiar();
  }

  function ir(k, { mover = true, voz = true, seguir = false } = {}) {
    modo = 'paso'; i = Math.max(0, Math.min(N.pasos.length - 1, k)); tocado = seguir;
    const P = paso();
    A.paso = i; A.visto = Math.max(A.visto, i + 1); progreso().ultimo = { m: M.id, n: N.id }; guardar();
    if (mover) api.aplicar(P);
    const n = N.pasos.length, ultimo = i === n - 1;
    const p = parrafo(P.voz);
    retoEl = P.reto && api.hay3d() ? cajaReto(P.reto) : null;
    armar(
      [h('div', { class: 'cuenta' }, h('span', null, `Paso ${i + 1} de ${n}`), h('span', { class: 'puntos', 'aria-hidden': 'true' }, N.pasos.map((_, k) => h('i', { class: k === i ? 'ya' : k < A.visto ? 'visto' : '' })))), h('h2', null, P.t)],
      [p, retoEl],
      [boton('Anterior', () => ir(i - 1), { disabled: i === 0, 'data-k': 'ant', 'aria-label': 'Paso anterior' }, 'atras'),
       boton('Repetir', () => { api.camara(P.cam); narrar(`${M.id}-${N.id}-${i}`, P.voz, p); }, { 'data-k': 'rep', 'aria-label': 'Repetir la narración' }, 'repetir'),
       ultimo ? boton(N.quiz?.length ? 'Ir a la prueba' : 'Terminar', () => N.quiz?.length ? prueba() : final(), { class: 'pri', 'data-k': 'sig' })
         : boton('Siguiente', () => ir(i + 1), { class: 'pri', 'data-k': 'sig' })]);
    anuncio.textContent = `Paso ${i + 1} de ${n}: ${P.t}`;
    if (voz) narrar(`${M.id}-${N.id}-${i}`, P.voz, p);
  }

  function cajaReto(r) {
    const hecho = A.retos.includes(i);
    const pista = h('p', { class: 'pista', hidden: true }, r.pista);
    return h('div', { class: `reto${hecho ? ' logrado' : ''}` },
      h('div', { class: 'reto-cab' }, icono(hecho ? 'bien' : 'reto'), h('strong', null, hecho ? 'Reto logrado' : 'Tu reto'),
        r.pista ? h('button', { type: 'button', class: 'texto', 'aria-expanded': 'false', onclick: e => { pista.hidden = !pista.hidden; e.currentTarget.setAttribute('aria-expanded', !pista.hidden); if (!pista.hidden) pista.scrollIntoView({ block: 'nearest' }); } }, icono('pista'), 'Pista') : null),
      h('p', null, r.t), pista);
  }

  function revisarReto() {
    if (modo !== 'paso' || !tocado || !retoEl || retoEl.dataset.ya) return;
    const r = paso()?.reto, e = api.estado();
    if (!r || !e) return;
    let ok = false;
    try { ok = !!r.ok(e); } catch (err) { console.warn('Reto:', err); }
    if (!ok) return;
    retoEl.dataset.ya = 1;
    retoEl.classList.add('logrado', 'celebra');
    retoEl.querySelector('strong').textContent = '¡Reto logrado!';
    retoEl.querySelector('.ico').replaceWith(icono('bien'));
    retoEl.scrollIntoView({ block: 'nearest' });
    if (!A.retos.includes(i)) { A.retos.push(i); guardar(); }
    audio.efecto('logro');
    anuncio.textContent = `Reto logrado: ${r.t}`;
    api.celebrar();
  }

  // ---------- ficha de un punto ----------
  function ficha(id, nombre) {
    const F = (N.fichas ?? M.fichas)?.[id];
    if (!F) return false;
    if (modo !== 'ficha') previo = modo;
    modo = 'ficha'; retoEl = null;
    const p = parrafo(F.voz);
    const volver = () => previo === 'libre' ? explorar() : previo === 'prueba' ? prueba() : previo === 'final' ? final() : ir(i, { mover: false, voz: false, seguir: true });
    armar([h('div', { class: 'cuenta' }, h('span', null, nombre ?? 'Ficha')), h('h2', null, F.t)], [p],
      [boton('Repetir', () => narrar(`${M.id}-f-${id}`, F.voz, p), {}, 'repetir'), boton(previo === 'libre' ? 'Cerrar' : 'Volver a la lección', () => { audio.callar(); volver(); }, { class: 'pri', 'data-k': 'sig' })]);
    narrar(`${M.id}-f-${id}`, F.voz, p);
    return true;
  }

  // ---------- prueba ----------
  function prueba() {
    modo = 'prueba'; audio.callar(); habla = null; retoEl = null;
    let k = 0, aciertos = 0;
    const Q = N.quiz;
    const pregunta = () => {
      const q = Q[k];
      const sig = boton(k === Q.length - 1 ? 'Ver resultado' : 'Siguiente pregunta', () => { k++; k < Q.length ? pregunta() : terminar(); }, { class: 'pri', hidden: true, 'data-k': 'sig' });
      const ops = q.op.map((o, j) => h('button', { type: 'button', class: 'opcion', onclick: () => responder(j) }, h('span', { class: 'letra', 'aria-hidden': 'true' }, 'ABCDEF'[j]), h('span', { class: 'op-texto' }, o)));
      let hecho = false;
      const responder = j => {
        if (hecho) return;
        hecho = true;
        const bien = j === q.ok;
        if (bien) aciertos++;
        audio.efecto(bien ? 'logro' : 'error');
        ops.forEach((b, x) => {
          b.setAttribute('aria-disabled', 'true');
          b.classList.add(x === q.ok ? 'correcta' : 'incorrecta');
          if (x === j) b.classList.add('elegida');
          b.querySelector('.letra').replaceChildren(icono(x === q.ok ? 'bien' : 'mal'));
          b.querySelector('.op-texto').append(h('span', { class: 'porque' }, h('span', { class: 'solo-lector' }, x === q.ok ? 'Correcta. ' : 'No es correcta. '), x === j ? h('b', null, 'Tu respuesta. ') : null, q.porque?.[x] ?? ''));
        });
        sig.hidden = false;
        anuncio.textContent = `${bien ? 'Correcto.' : 'No es correcto.'} ${q.porque?.[j] ?? ''}`;
        sig.focus({ preventScroll: true });
      };
      armar([h('div', { class: 'cuenta' }, h('span', null, `Prueba · pregunta ${k + 1} de ${Q.length}`)), h('h2', { class: 'pregunta', tabindex: '-1' }, q.p)], [h('div', { class: 'opciones-prueba' }, ops)],
        [boton('Repasar la lección', () => ir(0), {}, 'atras'), sig]);
      raiz.classList.add('en-prueba');
      api.alCambiar();
      raiz.querySelector('h2').focus({ preventScroll: true });
    };
    const terminar = () => {
      A.quiz = Math.max(A.quiz ?? 0, aciertos); A.fin = true; guardar();
      final(aciertos);
    };
    pregunta();
  }

  function final(aciertos) {
    modo = 'final'; audio.callar(); habla = null; retoEl = null;
    A.fin = true; guardar();
    const n = N.quiz?.length ?? 0, conReto = N.pasos.filter(p => p.reto).length;
    armar([h('div', { class: 'cuenta' }, h('span', null, `${N.nombre}${N.grados ? ' · ' + grados(N.grados) : ''}`)), h('h2', null, 'Lección completada')],
      [aciertos != null ? h('p', { class: 'nota' }, h('strong', null, `${aciertos} de ${n}`), ' respuestas correctas') : null,
       conReto ? h('p', null, `Retos logrados: ${A.retos.length} de ${conReto}.`) : null,
       h('p', null, 'Ahora puedes mover todo a tu manera: cambia los controles y observa qué pasa.')],
      [n ? boton('Repetir', prueba, { 'aria-label': 'Repetir la prueba' }, 'repetir') : null, perfil().grado ? boton('Mi ruta', () => location.hash = 'ruta', { 'aria-label': 'Ir a mi ruta' }) : boton('Mundos', () => location.hash = 'inicio', { 'aria-label': 'Ver otros mundos' }), boton('Explorar libre', explorar, { class: 'pri', 'data-k': 'sig' })]);
  }

  function explorar() {
    modo = 'libre'; audio.callar(); habla = null; retoEl = null;
    raiz.hidden = true; libre.hidden = false;
    api.alCambiar();
  }

  return {
    raiz, libre, anuncio,
    nivel(n) { N = n; A = avance(M.id, n.id); i = Math.min(A.fin ? 0 : A.paso, n.pasos.length - 1); },
    empezar(voz = true) { ir(i, { voz }); },
    ficha, explorar, cuadro, revisarReto,
    tocar() { tocado = true; },
    get modo() { return modo; },
    get textoReto() { return modo === 'paso' ? paso()?.reto?.t : null; },
    get logrado() { return !!retoEl?.classList.contains('logrado'); }
  };
}
