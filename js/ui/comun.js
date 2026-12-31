// Utilidades compartidas de la interfaz.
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
  fuera: '<path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/>'
};
export function icono(n) {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] ?? ''}</svg>`;
  return s;
}

// Progreso: localStorage puede no existir (marco aislado, modo privado).
const CLAVE = 'istmo.v1';
let memoria = null;
export function progreso() {
  if (memoria) return memoria;
  try { memoria = JSON.parse(localStorage.getItem(CLAVE)); } catch { }
  memoria ??= {};
  memoria.mundos ??= {};
  return memoria;
}
export function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(progreso())); } catch { } }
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
