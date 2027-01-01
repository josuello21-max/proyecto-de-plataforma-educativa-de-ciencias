// Vista de un mundo: carga, barra superior, paneles y bucle de interfaz.
import * as THREE from 'three';
import { h, icono, estado, progreso, guardar, avisar, grados } from './comun.js';
import { crearLeccion } from './leccion.js';
import { crearControles } from './controles.js';
import { crearRotulos } from './rotulos.js';
import { CALIDADES } from '../motor/efectos.js';

const ORBITA = '<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2"><ellipse cx="40" cy="40" rx="34" ry="13"/><ellipse cx="40" cy="40" rx="34" ry="13" transform="rotate(60 40 40)"/><ellipse cx="40" cy="40" rx="34" ry="13" transform="rotate(-60 40 40)"/></g><circle cx="40" cy="40" r="5" fill="currentColor"/></svg>';

export function vistaMundo(ctx, M) {
  const { audio, MATERIAS } = ctx;
  const esc = ctx.escenario();
  const mat = MATERIAS[M.materia] ?? { n: '', color: '#ff5a3c' };
  const movil = matchMedia('(max-width: 760px)');
  let m3 = null, ctr = null, rot = null, vivo = true, empezado = false, ocultos = false, tick = 0, raf = 0, pestana = 'leccion', plegado = false;
  const pref = progreso().nivel;
  let N = M.niveles.find(n => n.id === pref) ?? M.niveles[0];

  // ---------- lección ----------
  const lec = crearLeccion(ctx, M, {
    hay3d: () => !!m3,
    estado: () => { try { return m3?.estado(); } catch { return null; } },
    camara: c => m3 && esc.ir(m3.camaras?.[c]),
    aplicar(p) {
      if (!m3) return;
      for (const [k, v] of Object.entries(p.set ?? {})) try { m3.poner(k, v); } catch (e) { console.warn('set', k, e); }
      ctr?.redibujar();
      if (p.cam) esc.ir(m3.camaras?.[p.cam]);
    },
    celebrar() { raiz.classList.add('fiesta'); setTimeout(() => raiz.classList.remove('fiesta'), 1600); if (movil.matches && pestana !== 'leccion') avisar('¡Reto logrado!'); },
    alCambiar() { plegado = false; if (lec) elegirPestana('leccion'); else requestAnimationFrame(encuadrar); }
  });
  lec.nivel(N);

  // ---------- barra superior ----------
  const bi = (ic, et, fn, at = {}) => h('button', { type: 'button', class: 'bi', 'aria-label': et, title: et, onclick: fn, ...at }, icono(ic));
  const bSonido = bi('sonido', 'Silenciar', () => { ctx.alternarSonido(); pintarSonido(); });
  const pintarSonido = () => { bSonido.replaceChildren(icono(audio.activo ? 'sonido' : 'mudo')); const t = audio.activo ? 'Silenciar' : 'Activar el sonido'; bSonido.setAttribute('aria-label', t); bSonido.title = t; };
  pintarSonido();
  const bPantalla = document.fullscreenEnabled ? bi('pantalla', 'Pantalla completa', () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => avisar('Este navegador no permite la pantalla completa aquí.')); } catch { } }) : null;
  const bCalidad = bi('calidad', '', () => { const k = Object.keys(CALIDADES); ctx.ponerCalidad(k[(k.indexOf(estado().calidad) + 1) % k.length]); pintarCalidad(); avisar(`Calidad de imagen: ${CALIDADES[estado().calidad].n}.`); });
  const pintarCalidad = () => { const t = `Calidad de imagen: ${CALIDADES[estado().calidad].n}. Cambiar`; bCalidad.setAttribute('aria-label', t); bCalidad.title = t; };
  pintarCalidad();
  bCalidad.classList.add('solo-ancho');
  const bOcultar = bi('ojo', 'Ocultar paneles', () => {
    ocultos = !ocultos;
    raiz.classList.toggle('sin-paneles', ocultos);
    const t = ocultos ? 'Mostrar paneles' : 'Ocultar paneles';
    bOcultar.replaceChildren(icono(ocultos ? 'ojoNo' : 'ojo')); bOcultar.setAttribute('aria-label', t); bOcultar.title = t;
    encuadrar();
  });
  const botonesNivel = M.niveles.map(n => h('button', { type: 'button', 'aria-pressed': String(n === N), title: n.grados ? `Grados: ${grados(n.grados)}` : null, onclick: () => cambiarNivel(n) }, n.nombre));
  const niveles = h('div', { class: 'niveles', role: 'group', 'aria-label': 'Nivel' }, botonesNivel);
  const info = (ic, corto, largo, fn) => h('button', { type: 'button', class: 'info', onclick: fn, 'aria-haspopup': 'dialog', 'aria-label': largo, title: largo }, icono(ic), h('span', null, corto));
  const barra = h('header', { class: 'barra' },
    h('a', { class: 'bi', href: '#inicio', 'aria-label': 'Volver al inicio', title: 'Volver al inicio' }, icono('atras')),
    h('div', { class: 'titulo' }, h('h1', null, M.titulo), h('span', null, mat.n)),
    h('div', { class: 'segunda' }, niveles,
      M.modelo ? info('modelo', 'El modelo', 'Cómo funciona el modelo', () => abrirPanel('modelo')) : null,
      M.docente ? info('docente', 'Docentes', 'Para docentes', () => abrirPanel('docente')) : null),
    h('div', { class: 'herramientas' }, bSonido, bCalidad, bPantalla, bOcultar));

  // ---------- panel de controles y pestañas móviles ----------
  const recordatorio = h('p', { class: 'recordatorio' });
  const panelC = h('section', { class: 'panel controles', 'aria-label': 'Controles y medidas', hidden: true },
    h('h2', { class: 'encabezado' }, 'Controles'), recordatorio, h('div', { class: 'desplaza' }));
  const tLec = h('button', { type: 'button', onclick: () => elegirPestana('leccion') }, icono('libro'), 'Lección');
  const tCtr = h('button', { type: 'button', onclick: () => elegirPestana('controles') }, icono('controles'), 'Controles');
  const tPlegar = bi('abajo', 'Plegar el panel', () => { plegado = !plegado; elegirPestana(pestana); });
  const pestanas = h('div', { class: 'pestanas', role: 'group', 'aria-label': 'Panel visible' }, tLec, tCtr, tPlegar);
  function elegirPestana(p) {
    if (p !== pestana) plegado = false;
    pestana = p;
    raiz.dataset.pestana = p;
    raiz.classList.toggle('plegado', plegado);
    tLec.setAttribute('aria-pressed', p === 'leccion' && !plegado);
    tCtr.setAttribute('aria-pressed', p === 'controles' && !plegado);
    tPlegar.setAttribute('aria-expanded', !plegado);
    tPlegar.setAttribute('aria-label', plegado ? 'Abrir el panel' : 'Plegar el panel');
    const r = lec.textoReto;
    recordatorio.textContent = r ? `${lec.logrado ? 'Logrado' : 'Reto'}: ${r}` : '';
    requestAnimationFrame(encuadrar);
  }

  // ---------- panel lateral (modelo / docentes) ----------
  const dialogo = h('dialog', { class: 'lateral', 'aria-labelledby': 'lat-t' });
  dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
  function abrirPanel(tipo) {
    const lista = (t, l) => l?.length ? [h('h3', null, t), h('ul', null, l.map(x => h('li', null, x)))] : null;
    const cuerpo = [];
    if (tipo === 'modelo') {
      const m = M.modelo;
      if (m.ecuaciones?.length) cuerpo.push(h('h3', null, 'Ecuaciones'), h('ul', { class: 'ecuaciones' }, m.ecuaciones.map(x => h('li', null, x))));
      cuerpo.push(lista('Qué supone', m.supuestos), lista('Dónde deja de valer', m.limites));
      if (m.fuentes?.length) cuerpo.push(h('h3', null, 'Fuentes'), h('ul', null, m.fuentes.map(([n, u]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, n)))));
    } else {
      const d = M.docente;
      for (const [t, k] of [['Pregunta guía', 'pregunta'], ['Actividad', 'actividad'], ['Materiales', 'materiales'], ['Evaluación', 'evaluacion']]) {
        const x = d[k];
        if (!x?.length) continue;
        cuerpo.push(h('h3', null, t), Array.isArray(x) ? h('ul', null, x.map(y => h('li', null, y))) : h('p', null, x));
      }
    }
    dialogo.replaceChildren(h('div', { class: 'lat-cab' }, h('h2', { id: 'lat-t' }, tipo === 'modelo' ? 'Cómo funciona el modelo' : 'Para docentes'), bi('cerrar', 'Cerrar', () => dialogo.close())), h('div', { class: 'lat-cuerpo', tabindex: '0' }, cuerpo));
    dialogo.showModal();
  }

  // ---------- carga e inicio ----------
  const carga = h('div', { class: 'carga', role: 'status' }, h('div', { class: 'orbita', html: ORBITA }), h('p', { class: 'carga-t' }, M.titulo), h('p', null, 'Preparando el mundo…'));
  const raiz = h('div', { class: 'mundo', style: `--mat:${mat.color}` }, barra, lec.raiz, panelC, pestanas, lec.libre, lec.anuncio, dialogo, carga);

  function cambiarNivel(n) {
    if (n === N) return;
    N = n; progreso().nivel = n.id; guardar();
    botonesNivel.forEach((b, k) => b.setAttribute('aria-pressed', String(M.niveles[k] === n)));
    lec.nivel(n);
    if (empezado) lec.empezar();
    avisar(`Nivel ${n.nombre.toLowerCase()}${n.grados ? ' · ' + grados(n.grados) + ' grado' : ''}`);
  }

  /** Centra el sujeto en el espacio que los paneles dejan libre. */
  function encuadrar() {
    if (!vivo || !m3) return;
    const W = esc.w, H = esc.h;
    esc.libre = W;
    let x0 = 0, x1 = W, y0 = barra.getBoundingClientRect().bottom, y1 = H;
    if (!ocultos) {
      if (movil.matches) {
        for (const e of [lec.raiz, panelC, pestanas]) { const r = e.getBoundingClientRect(); if (r.height) y1 = Math.min(y1, r.top); }
      } else {
        const l = lec.raiz.getBoundingClientRect(), c = panelC.getBoundingClientRect();
        if (l.width) x0 = l.right;
        esc.libre = (c.width ? c.left : W) - (l.width ? l.right : 0);
        // un panel de controles bajo deja libre la parte inferior: pesa menos
        if (c.width) x1 = W - (W - c.left) * (c.height > H * .7 ? 1 : .45);
      }
    }
    esc.desplazar(Math.round(W / 2 - (x0 + x1) / 2), Math.round(H / 2 - (y0 + y1) / 2));
  }
  const obstaculos = () => [barra, lec.raiz, panelC, pestanas, lec.libre].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => [r.left, r.top, r.right, r.bottom]);

  function empezar() {
    if (empezado) return;
    empezado = true;
    audio.iniciar();
    if (m3?.ambiente) audio.ambiente(m3.ambiente);
    lec.empezar();
  }

  function bucle() {
    if (!vivo) return;
    raf = requestAnimationFrame(bucle);
    lec.cuadro();
    rot?.tick();
    const t = performance.now();
    if (t - tick > 180) { tick = t; try { ctr?.tick(); } catch (e) { console.error(e); } lec.revisarReto(); }
  }

  function sin3d(titulo, detalle) {
    carga.remove();
    raiz.classList.add('sin-3d');
    raiz.insertBefore(h('div', { class: 'sin3d' }, h('h2', null, titulo), h('p', null, detalle)), lec.raiz);
    listo();
  }

  function listo() {
    if (audio.c) empezar();
    else {
      // El sonido necesita un clic: se entró directo por la dirección.
      const b = h('button', { type: 'button', class: 'boton pri grande', onclick: () => { velo.remove(); raiz.classList.remove('esperando'); empezar(); lec.raiz.querySelector('[data-k="sig"]')?.focus(); } }, 'Empezar', icono('adelante'));
      const velo = h('div', { class: 'velo' }, h('h2', null, M.titulo), h('p', null, M.resumen), b, h('p', { class: 'chico' }, 'Con narración y sonido. Puedes silenciarlos cuando quieras.'));
      raiz.classList.add('esperando');
      raiz.append(velo);
      b.focus();
    }
    elegirPestana('leccion');
    bucle();
  }

  async function cargar() {
    await new Promise(r => setTimeout(r, 60));
    if (!vivo) return;
    if (!esc) return sin3d('Este equipo no puede mostrar el mundo en 3D', 'El navegador no tiene WebGL 2 disponible. Puedes seguir la lección completa en texto y con voz, o abrir Istmo en un navegador más reciente.');
    try {
      const mod = await import(`../mundos/${M.id}.js`);
      const datos = await mod.precargar?.('js/datos/');
      try { await document.fonts?.ready; } catch { }
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
      if (!vivo) return;
      m3 = esc.montar(mod.crear, { audio, datos, avisar, refrescar: () => ctr?.redibujar() });
    } catch (e) {
      console.error(e);
      esc.desmontar();
      if (vivo) sin3d('Este mundo no se pudo abrir', 'Puedes seguir la lección en texto. Recarga la página para intentarlo de nuevo.');
      return;
    }
    ctr = crearControles(m3, { alUsar: () => lec.tocar() });
    panelC.querySelector('.desplaza').append(ctr.raiz);
    panelC.hidden = false;
    rot = crearRotulos(THREE, esc, m3, {
      obstaculos,
      alElegir(id) { visitar(id); }
    });
    raiz.insertBefore(rot.capa, barra);
    esc.alTocar = id => { lec.tocar(); if (id != null) visitar(id); };
    esc.bloqueado = false;
    ctx.lienzo.tabIndex = 0;
    listo();
    ctx.alDibujar = () => { ctx.alDibujar = null; carga.classList.add('fuera'); setTimeout(() => carga.remove(), 600); };
  }
  function visitar(id) {
    const p = m3.puntos?.find(x => x.id === id);
    if (!p) return;
    lec.tocar();
    m3.visto?.(id);
    if (p.cam) esc.ir(m3.camaras?.[p.cam]);
    audio.efecto('toque');
    // el reto puede cumplirse justo al tocar el punto: se revisa antes de abrir la ficha
    const antes = lec.logrado;
    lec.revisarReto();
    if (!antes && lec.logrado) avisar('¡Reto logrado!');
    if (empezado) lec.ficha(id, p.n);
  }

  const alMedir = () => requestAnimationFrame(encuadrar);
  addEventListener('resize', alMedir);
  cargar();

  return {
    nodo: raiz,
    salir() {
      vivo = false;
      cancelAnimationFrame(raf);
      removeEventListener('resize', alMedir);
      if (dialogo.open) dialogo.close();
      audio.callar();
      audio.pararAmb?.();
      audio.pend = null;
      ctx.alDibujar = null;
      ctx.lienzo.tabIndex = -1;
      if (esc) { esc.alTocar = null; esc.desmontar(); esc.desplazar(0, 0); }
    }
  };
}
