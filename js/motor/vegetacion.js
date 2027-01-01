// Vegetación compartida: copas de hojas y palmeras con transparencia por recorte, para reemplazar follajes facetados.
import * as THREE from 'three';
import { azar, lienzo, ruido } from './util.js';

/** Reloj del viento: lo mueve el escenario; todas las hojas lo comparten. */
export const viento = { value: 0 };

// Las hojas se dibujan en gris claro (el color lo pone cada árbol) y el recorte va aparte, para que el borde no salga oscuro.
const pareja = (w, h, dibujar) => {
  const mapa = lienzo(w, h, g => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); dibujar(g, false); });
  const corte = lienzo(w, h, g => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); dibujar(g, true); }, { color: false });
  return { mapa, corte };
};
function racimo() {
  return pareja(512, 512, (g, blanco) => {
    const R = azar(41), N = 150;
    for (let i = 0; i < N; i++) {
      const f = i / N, a = R() * 6.283, r = Math.sqrt(R()) * 205 * (1 - .25 * f), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, l = 42 + R() * 30, an = l * (.27 + R() * .1), giro = Math.atan2(y - 256, x - 256) + (R() - .5) * 1.7, luz = Math.round(95 + 110 * f + R() * 50);
      g.save(); g.translate(x, y); g.rotate(giro);
      g.beginPath(); g.moveTo(-l * .5, 0); g.quadraticCurveTo(-l * .05, -an, l * .5, 0); g.quadraticCurveTo(-l * .05, an, -l * .5, 0);
      g.fillStyle = blanco ? '#fff' : `rgb(${luz},${luz},${luz - 14})`; g.fill();
      if (!blanco) { g.strokeStyle = `rgba(255,255,235,.28)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-l * .45, 0); g.lineTo(l * .42, 0); g.stroke(); g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(-l * .5, 0); g.quadraticCurveTo(-l * .05, an, l * .5, 0); g.fill(); }
      g.restore();
    }
  });
}
function penca() {
  return pareja(512, 256, (g, blanco) => {
    const R = azar(7);
    for (let i = 0; i < 58; i++) for (const s of [-1, 1]) {
      const t = (i + .5 * (s > 0)) / 58, x = 14 + t * 486, l = 122 * Math.pow(Math.sin(Math.PI * Math.min(.97, t * .86 + .1)), .7), inc = .35 + t * .55, luz = Math.round(120 + R() * 95), an = 4.6 + R() * 1.6;
      g.save(); g.translate(x, 128); g.rotate(s * (Math.PI / 2 - inc) + (R() - .5) * .12); g.beginPath(); g.moveTo(0, -an); g.quadraticCurveTo(l * .6, -an * .9, l, 0); g.quadraticCurveTo(l * .6, an * .9, 0, an); g.closePath(); g.fillStyle = blanco ? '#fff' : `rgb(${luz},${luz},${luz - 12})`; g.fill(); g.restore();
    }
    g.fillStyle = blanco ? '#fff' : '#cfc59a'; g.beginPath(); g.moveTo(0, 121); g.lineTo(508, 127); g.lineTo(508, 129); g.lineTo(0, 135); g.fill();
  });
}

/** Material de hojas: recorte nítido, luz que atraviesa y un vaivén leve. Los mapas se crean por mundo y el escenario los libera. */
function material({ mapa, corte }, { brillo = .16, mece = .035, rug = .72, color = 0xffffff, fuerza = 2.3 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), map: mapa, alphaMap: corte, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: rug });
  m.onBeforeCompile = s => {
    s.uniforms.uViento = viento;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uViento;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float f=uViento*1.3+position.x*2.1+position.z*1.7;
      #ifdef USE_INSTANCING
        f+=instanceMatrix[3].x*.9+instanceMatrix[3].z*.7;
      #endif
      transformed+=vec3(sin(f),sin(f*1.7+1.)*.4,cos(f*.8))*${mece.toFixed(4)}*clamp(length(position),0.,2.); }`);
    // la normal es la de la copa completa: no se voltea en la cara trasera de cada hoja
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      // de lejos, el promedio del recorte baja y la copa se adelgazaría: se compensa según el nivel de detalle
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n{vec2 q=vAlphaMapUv*512.;vec2 a=dFdx(q),b=dFdy(q);diffuseColor.a*=1.+.3*max(0.,.5*log2(max(dot(a,a),dot(b,b))));}')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*${brillo.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `hojas${brillo}|${mece}`;
  return m;
}
export const materialCopa = o => material(racimo(), o);
export const materialPalma = o => material(penca(), { brillo: .12, mece: .02, rug: .6, ...o });

function geometria(P, N, U, C, I) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
/**
 * Copa de radio ~1 hecha con ramilletes: ocupa lo mismo que la esfera deformada que sustituye.
 * `tarjetas` regula el detalle (2 triángulos cada una); `alto` la achata y `subir` desplaza el centro.
 */
export function copaHojas({ tarjetas = 46, alto = .85, subir = 0, semilla = 3, tam = .62, irregular = .35 } = {}) {
  const R = azar(semilla), P = [], N = [], U = [], C = [], I = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < tarjetas; i++) {
    const y = 1 - 2 * (i + .5) / tarjetas, f = i * 2.39996 + R() * .5, r = Math.sqrt(1 - y * y); n.set(Math.cos(f) * r, y, Math.sin(f) * r);
    const dentro = i % 4 === 3, bulto = 1 + irregular * ruido(n.x * 2.1 + semilla, n.y * 2.1, n.z * 2.1), d = (dentro ? .42 : .78) * bulto, s = tam * (dentro ? 1.25 : .85 + R() * .35);
    e.set(R() - .5, R() - .5, R() - .5).multiplyScalar(1.3).add(n).normalize(); a.set(-e.z, 0, e.x); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize(); b.crossVectors(e, a); const g = R() * 6.283, ca = Math.cos(g), sa = Math.sin(g), k = P.length / 3;
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = (x * ca - z * sa) * s, q = (x * sa + z * ca) * s; v.copy(n).multiplyScalar(d).addScaledVector(a, p).addScaledVector(b, q);
      P.push(v.x, v.y * alto + subir, v.z); const l = v.length(); v.normalize(); N.push(v.x, v.y, v.z); U.push(x * .5 + .5, z * .5 + .5);
      const luz = (.42 + .5 * Math.min(1, l)) * (.8 + .3 * v.y) * (dentro ? .7 : 1); C.push(luz, luz, luz);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return geometria(P, N, U, C, I);
}
/** Corona de palmera: `n` pencas de largo `largo` que se arquean desde el origen. */
export function copaPalma({ n = 13, largo = 2.2, ancho = .5, tramos = 7, caida = 1, semilla = 5 } = {}) {
  const R = azar(semilla), P = [], N = [], U = [], C = [], I = [];
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + R() * .3, nivel = k / n, sube = .95 - nivel * 1.15, L = largo * (.82 + R() * .3), ca = Math.cos(a), sa = Math.sin(a), b0 = P.length / 3; let x = 0, y = 0, ang = sube;
    for (let j = 0; j <= tramos; j++) {
      const t = j / tramos, w = ancho * L * .5; for (const s of [-1, 0, 1]) { const ab = Math.abs(s) * w * .3; P.push(ca * x - sa * s * w, y - ab, sa * x + ca * s * w); N.push(-Math.sin(ang) * ca - sa * s * .35, Math.cos(ang), -Math.sin(ang) * sa + ca * s * .35); U.push(t, s * .5 + .5); const luz = (.62 + .4 * t) * (1 - nivel * .28); C.push(luz, luz, luz); }
      if (j < tramos) { const q = b0 + j * 3; for (const o of [0, 1]) I.push(q + o, q + o + 1, q + o + 3, q + o + 1, q + o + 4, q + o + 3); }
      x += Math.cos(ang) * L / tramos; y += Math.sin(ang) * L / tramos; ang -= (1.55 + nivel * .5) * caida / tramos;
    }
  }
  return geometria(P, N, U, C, I);
}
