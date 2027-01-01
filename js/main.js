// Arranque, rutas por hash y bucle de dibujo.
import { Escenario } from './motor/escena.js';
import { Audio3 } from './motor/audio.js';
import { MATERIAS, MUNDOS } from './datos/lecciones.js';
import { GRADOS } from './datos/curriculo.js';
import { estado, progreso, guardar, avisar } from './ui/comun.js';
import { vistaInicio, vistaPrograma } from './ui/inicio.js';
import { vistaMundo } from './ui/mundo.js';
import { vistaRuta } from './ui/ruta.js';
import { vistaExamen } from './ui/examen.js';
import { vistaDocentes } from './ui/docentes.js';
import { vistaPerfil } from './ui/perfil.js';
import { vistaDemo, demoEnRuta } from './ui/demo.js';

// páginas sin escena 3D (además de la portada y los mundos)
const PAGINAS = {
  programa: [vistaPrograma, 'Programa por grado'], ruta: [vistaRuta, 'Mi ruta'], examen: [vistaExamen, 'Evaluación'],
  docentes: [vistaDocentes, 'Docentes'], perfil: [vistaPerfil, 'Perfiles'], demo: [vistaDemo, 'Presenta Istmo']
};

const caja = document.getElementById('escena'), lienzo = caja.querySelector('canvas'), vista = document.getElementById('vista');
const audio = new Audio3();
audio.activo = !estado().mudo;

let esc;
function escenario() {
  if (esc !== undefined) return esc;
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sin WebGL 2');
    esc = new Escenario(lienzo, estado().calidad);
  } catch (e) { console.warn(e); esc = null; document.body.classList.add('sin-webgl'); }
  return esc;
}

const ctx = {
  MATERIAS, MUNDOS, GRADOS, audio, lienzo, escenario, alDibujar: null,
  /** Calidad de imagen de este equipo: 'auto', 'alta' o 'ligera'. */
  ponerCalidad(k) { estado().calidad = k; guardar(); esc?.calidad(k); },
  alternarSonido() {
    audio.iniciar();
    const mudo = audio.activo;
    audio.silenciar(mudo);
    if (mudo) audio.callar();
    estado().mudo = mudo; guardar();
  },
  /** Vuelve a dibujar la página actual (p. ej. al cambiar de perfil) sin mover el desplazamiento. */
  repintar() {
    if (!PAGINAS[ruta]) return;
    const y = scrollY;
    vista.replaceChildren(PAGINAS[ruta][0](ctx));
    window.scrollTo(0, y);
  },
  elegirNivel(n) { progreso().nivel = n; guardar(); }
};

// ---------- portada: bosque en vivo ----------
let portadaTurno = 0;
async function montarPortada() {
  const yo = ++portadaTurno, e = escenario();
  if (!e) return;
  try {
    const mod = await import('./mundos/bosque.js');
    const datos = await mod.precargar?.('js/datos/');
    await new Promise(r => setTimeout(r, 80));
    if (yo !== portadaTurno || ruta !== 'inicio') return;
    const m = e.montar(mod.crear, { audio, datos, avisar() { }, refrescar() { }, portada: true });
    e.bloqueado = true;
    e.ir({ ...(m.camaras.portada ?? m.camaras.inicio), ampMax: 1 }, true); // en vertical, alejarse metería la cámara entre las hojas
    ctx.alDibujar = () => { ctx.alDibujar = null; caja.classList.add('lista'); };
  } catch (err) { console.error(err); }
}

// ---------- rutas ----------
let ruta = null, actual = null, heroeVisible = true;
const vigia = new IntersectionObserver(es => heroeVisible = es.at(-1).isIntersecting);
vigia.observe(caja);

function navegar() {
  let r = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  const M = MUNDOS.find(m => m.id === r);
  if (!M && !Object.hasOwn(PAGINAS, r)) r = 'inicio';
  if (r === ruta) return;
  const primera = ruta === null;
  actual?.salir?.();
  actual = null;
  portadaTurno++;
  ctx.alDibujar = null;
  caja.classList.remove('lista');
  if (esc) { esc.desmontar(); esc.bloqueado = true; }
  ruta = r;
  demoEnRuta(ctx, r);
  document.body.className = `v-${M ? 'mundo' : r}${PAGINAS[r] && !M ? ' v-pagina' : ''}${esc === null ? ' sin-webgl' : ''}`;
  window.scrollTo(0, 0);
  if (M) {
    actual = vistaMundo(ctx, M);
    vista.replaceChildren(actual.nodo);
    document.title = `${M.titulo} · Istmo`;
  } else {
    const pagina = PAGINAS[r];
    vista.replaceChildren(pagina ? pagina[0](ctx) : vistaInicio(ctx));
    document.title = pagina ? `${pagina[1]} · Istmo` : 'Istmo · La ciencia se entiende cuando la tocas';
    if (r === 'inicio') montarPortada();
  }
  if (!primera) {
    const t = vista.querySelector('h1');
    if (t && !document.querySelector('.velo')) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }
}
addEventListener('hashchange', navegar);

// El audio solo puede iniciarse desde un gesto: cualquier enlace a un mundo sirve.
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]');
  if (a && MUNDOS.some(m => `#${m.id}` === a.getAttribute('href'))) audio.iniciar();
}, true);

document.addEventListener('visibilitychange', () => { if (!audio.c) return; if (document.hidden) audio.c.suspend(); else audio.c.resume(); });

function bucle() {
  requestAnimationFrame(bucle);
  if (!esc?.escena || document.hidden || (ruta === 'inicio' && !heroeVisible) || PAGINAS[ruta]) return;
  try { esc.cuadro(); ctx.alDibujar?.(); } catch (e) { console.error(e); esc.desmontar(); avisar('La escena 3D se detuvo. Recarga la página.', 8); }
}

window.istmo = ctx; // para depurar y para las pruebas automáticas
navegar();
bucle();
