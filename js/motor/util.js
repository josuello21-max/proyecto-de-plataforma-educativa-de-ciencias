// Utilidades compartidas: azar reproducible, ruido, geometría desde campos de distancia (SDF) y materiales.
import * as THREE from 'three';

export const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const mez = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const fmt = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString('es-PA', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';

export function azar(semilla = 1) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function ruido(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mez(mez(mez(c(0, 0, 0), c(1, 0, 0), u), mez(c(0, 1, 0), c(1, 1, 0), u), v), mez(mez(c(0, 0, 1), c(1, 0, 1), u), mez(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
export function fbm(x, y = 0, z = 0, oct = 4) { let s = 0, a = .5; for (let i = 0; i < oct; i++) { s += a * ruido(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= .5; } return s; }

export const GLSL_RUIDO = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.03+vec3(7.1,3.7,1.3);a*=.5;}return s;}
`;

/** Añade detalle procedural (color, rugosidad y relieve) a un material PBR sin usar imágenes. */
export function detallar(mat, { escala = 1, relieve = 0, color2 = null, contraste = 1, estirar = [1, 1, 1], extra = '', vertice = '', decl = '', uniformes = {} } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniformes, { uC2: { value: new THREE.Color(color2 ?? 0) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;\n${decl}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj=position;\n#ifdef USE_INSTANCING\nvObj+=instanceMatrix[3].xyz*3.7;\n#endif\n${vertice}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;uniform vec3 uC2;\n${GLSL_RUIDO}\n${decl}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pD=vObj*vec3(${estirar.map(n => n.toFixed(3)).join(',')})*${escala.toFixed(4)};
        float nD=fbm(pD);
        ${color2 !== null ? `diffuseColor.rgb=mix(diffuseColor.rgb,uC2,clamp((nD-.5)*${(2 * contraste).toFixed(2)}+.5,0.,1.));` : ''}
        ${extra}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${relieve ? `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float b=fbm(pD*2.3)*${relieve.toFixed(4)};float bx=dFdx(b),by=dFdy(b);
        vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(bx*r1+by*r2);normal=normalize(abs(dt)*normal-g);}` : ''}`);
  };
  mat.customProgramCacheKey = () => [escala, relieve, color2, contraste, estirar, extra, vertice, decl].join('|');
  return mat;
}

// ——— SDF ———
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const caps = (x, y, z, a, b, r1, r2 = r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mez(r1, r2, h); };

/** Malla suave a partir de un campo de distancia (surface nets). */
export function mallaSDF(f, min, max, paso, color = null) {
  const nx = Math.ceil((max[0] - min[0]) / paso) + 1, ny = Math.ceil((max[1] - min[1]) / paso) + 1, nz = Math.ceil((max[2] - min[2]) / paso) + 1;
  const g = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[I(i, j, k)] = f(min[0] + i * paso, min[1] + j * paso, min[2] + k * paso);
  const idx = new Int32Array(nx * ny * nz).fill(-1), pos = [], tri = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = g[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += mez(a & 1, b & 1, t); sy += mez(a >> 1 & 1, b >> 1 & 1, t); sz += mez(a >> 2, b >> 2, t); n++; }
    idx[I(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + sx / n) * paso, min[1] + (j + sy / n) * paso, min[2] + (k + sz / n) * paso);
  }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inv ? tri.push(a, c, b, a, d, c) : tri.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[I(i, j, k)] < 0;
    if (s !== g[I(i + 1, j, k)] < 0) quad(idx[I(i, j - 1, k - 1)], idx[I(i, j, k - 1)], idx[I(i, j, k)], idx[I(i, j - 1, k)], !s);
    if (s !== g[I(i, j + 1, k)] < 0) quad(idx[I(i - 1, j, k - 1)], idx[I(i - 1, j, k)], idx[I(i, j, k)], idx[I(i, j, k - 1)], !s);
    if (s !== g[I(i, j, k + 1)] < 0) quad(idx[I(i - 1, j - 1, k)], idx[I(i, j - 1, k)], idx[I(i, j, k)], idx[I(i - 1, j, k)], !s);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(tri);
  const e = paso * .5, nor = new Float32Array(pos.length), col = color ? new Float32Array(pos.length) : null;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1;
    nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l; if (color) { const q = color(x, y, z, nor[i], nor[i + 1], nor[i + 2]); col[i] = q.r; col[i + 1] = q.g; col[i + 2] = q.b; }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Une geometrías sencillas en una sola (posición + normal + color). */
export function unir(lista) {
  const P = [], N = [], C = [], I = []; let base = 0; const c = new THREE.Color();
  for (let { geo, m, color } of lista) {
    geo = geo.clone(); if (m) geo.applyMatrix4(m); const p = geo.attributes.position, n = geo.attributes.normal; c.set(color ?? 0xffffff);
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); }
    if (geo.index) for (const i of geo.index.array) I.push(i + base); else for (let i = 0; i < p.count; i++) I.push(i + base); base += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
export const matriz = (px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

export function instancias(geo, mat, n, f, { sombra = true, recibe = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = sombra; im.receiveShadow = recibe; const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = f(i, m, c); im.setMatrixAt(i, r === false ? matriz(0, -999, 0) : r ?? m); }
  return im;
}
export function colorear(im, f) { const c = new THREE.Color(); for (let i = 0; i < im.count; i++) { f(i, c); im.setColorAt(i, c); } im.instanceColor.needsUpdate = true; return im; }

export function lienzo(w, h, dibujar, { color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); dibujar(g, w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { g, c }; return t;
}
let punto; export const texturaPunto = () => punto ??= lienzo(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export function tubo(puntos, radio, seg = 60, lados = 10, cerrado = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p)), cerrado), seg, radio, lados, cerrado); }
/** Flecha 3D para vectores físicos. */
export function flecha(color, grosor = .05) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .7, roughness: .4 });
  const a = new THREE.Mesh(new THREE.CylinderGeometry(grosor, grosor, 1, 12).translate(0, .5, 0), m), b = new THREE.Mesh(new THREE.ConeGeometry(grosor * 2.6, grosor * 6, 16).translate(0, grosor * 3, 0), m); g.add(a, b);
  const Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  g.poner = (o, v, k = 1) => { const L = v.length() * k; g.visible = L > .02; if (!g.visible) return; g.position.copy(o); g.quaternion.setFromUnitVectors(Y, d.copy(v).normalize()); const t = Math.max(L - grosor * 6, .001); a.scale.y = t; b.position.y = t; };
  return g;
}
/** Material orgánico: brillo húmedo con luz de borde. */
export function organico(color, { rug = .38, borde = null, fb = .5, opaco = 1, brillo = .0, capa = .5, lado = THREE.FrontSide, vc = false, relieve = 0, escala = 3 } = {}) {
  const c = new THREE.Color(color), m = new THREE.MeshPhysicalMaterial({ color: vc ? 0xffffff : c, vertexColors: vc, roughness: rug, clearcoat: capa, clearcoatRoughness: .35, emissive: c, emissiveIntensity: brillo, side: lado, transparent: opaco < 1, opacity: opaco, depthWrite: opaco > .6 }), b = new THREE.Color(borde ?? color);
  m.onBeforeCompile = s => { s.uniforms.uB = { value: b }; s.uniforms.uF = { value: fb }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;uniform vec3 uB;uniform float uF;${relieve ? GLSL_RUIDO : ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${relieve ? `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float bb=fbm(vObj*${escala.toFixed(2)})*${relieve.toFixed(3)};vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bb)*r1+dFdy(bb)*r2));}` : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.4);totalEmissiveRadiance+=uB*fr*uF;${opaco < 1 ? 'diffuseColor.a=mix(diffuseColor.a,1.,fr*.75);' : ''}`); };
  m.customProgramCacheKey = () => 'org' + (opaco < 1) + relieve + '|' + escala; return m;
}
export function rotulo(txt, { color = '#fff', tam = .5, fondo = null } = {}) { const t = lienzo(256, 128, (g, w, h) => { if (fondo) { g.fillStyle = fondo; g.beginPath(); g.roundRect(8, 24, w - 16, h - 48, 40); g.fill(); } g.font = '700 62px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, w / 2, h / 2 + 3, w - 30); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * 2, tam, 1); return s; }

/** Traza en el lienzo `g` la tierra firme (TopoJSON, proyección equirrectangular). Los contornos que cruzan el meridiano 180 se despliegan para que no pinten franjas. */
export function trazarTierra(g, topo, W, H) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform, px = l => (l + 180) / 360 * W, py = l => (90 - l) / 180 * H;
  const arcos = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  g.beginPath();
  for (const geo of topo.objects.land.geometries ?? [topo.objects.land]) for (const pol of geo.type === 'MultiPolygon' ? geo.arcs : [geo.arcs]) for (const anillo of pol) {
    const pts = anillo.flatMap(i => i < 0 ? arcos[~i].slice().reverse() : arcos[i]);
    const cruza = pts.every(q => q[1] > -60) && pts.some((q, i) => i && Math.abs(q[0] - pts[i - 1][0]) > 180);
    let previo = pts[0][0];
    const u = pts.map(([lon, lat]) => { if (cruza) { while (lon - previo > 180) lon -= 360; while (previo - lon > 180) lon += 360; previo = lon; } return [lon, lat]; });
    for (const off of cruza ? [-360, 0, 360] : [0]) { u.forEach(([lon, lat], i) => i ? g.lineTo(px(lon + off), py(lat)) : g.moveTo(px(lon + off), py(lat))); g.closePath(); }
  }
  g.fill('evenodd');
}
