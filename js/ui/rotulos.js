// Rótulos de los puntos de interés, proyectados sobre la escena sin encimarse.
import { h } from './comun.js';

export function crearRotulos(THREE, esc, m3, { alElegir, obstaculos }) {
  const capa = h('div', { class: 'rotulos' });
  const v = new THREE.Vector3(), mv = new THREE.Vector3();
  let firma = '', items = [], cuenta = 0, cajas = [];

  function construir() {
    const ps = m3.puntos ?? [], f = ps.map(p => p.id).join('|');
    if (f === firma) return;
    firma = f;
    items = ps.map(p => {
      const b = h('button', { type: 'button', class: 'rotulo', onclick: () => alElegir(p.id) }, p.n);
      const marca = h('span', { class: 'ancla', 'aria-hidden': 'true' });
      return { p, b, marca, w: 0, h: 0, lado: 0 };
    });
    capa.replaceChildren(...items.map(i => i.marca), ...items.map(i => i.b));
  }
  const choca = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

  return {
    capa,
    tick() {
      construir();
      if (cuenta++ % 12 === 0) cajas = obstaculos();
      const c = esc.camara, W = esc.w, H = esc.h, puestos = [...cajas];
      for (const it of items) {
        const p = typeof it.p.p === 'function' ? it.p.p() : it.p.p;
        v.set(p[0], p[1], p[2]);
        mv.copy(v).applyMatrix4(c.matrixWorldInverse);
        v.project(c);
        it.x = (v.x * .5 + .5) * W; it.y = (.5 - v.y * .5) * H;
        it.ver = mv.z < -c.near && it.x > 8 && it.x < W - 8 && it.y > 8 && it.y < H - 8 && !cajas.some(k => it.x > k[0] && it.x < k[2] && it.y > k[1] && it.y < k[3]);
        it.z = -mv.z;
      }
      // ningún rótulo debe tapar el ancla de otro punto
      for (const it of items) if (it.ver) puestos.push([it.x - 7, it.y - 7, it.x + 7, it.y + 7]);
      for (const it of [...items].sort((a, b) => a.z - b.z)) {
        let pos = null;
        if (it.ver) {
          // se mide solo cuando ya está en pantalla (oculto con display:none mediría 0)
          if (!it.w) { it.w = it.b.offsetWidth; it.h = it.b.offsetHeight; }
          if (it.w) {
            const x = Math.max(8, Math.min(W - it.w - 8, it.x - it.w / 2)), paso = it.h + 6;
            const lados = [-it.h - 12, 14, -it.h - 12 - paso, 14 + paso, -it.h - 12 - 2 * paso];
            // se prefiere el lado anterior para que no parpadee
            for (const k of [it.lado, 0, 1, 2, 3, 4]) {
              const r = [x, it.y + lados[k], x + it.w, it.y + lados[k] + it.h];
              if (r[1] >= 4 && r[3] <= H - 4 && !puestos.some(q => choca(r, q))) { pos = r; it.lado = k; break; }
            }
          }
        }
        if (pos) puestos.push(pos);
        it.b.style.visibility = it.marca.style.visibility = pos ? 'visible' : 'hidden';
        if (pos) { it.b.style.transform = `translate(${Math.round(pos[0])}px,${Math.round(pos[1])}px)`; it.marca.style.transform = `translate(${Math.round(it.x)}px,${Math.round(it.y)}px)`; }
      }
    }
  };
}
