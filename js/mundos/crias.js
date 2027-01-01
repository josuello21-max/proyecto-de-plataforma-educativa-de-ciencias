// Ciclos de vida: la tortuga lora en una playa del Pacífico de noche, la mariposa morfo, la rana de ojos rojos y el mono aullador.
// Los tamaños de huevos y crías están agrandados para que se vean.
import { ANIMALES, FIN, T_MIN, T_MAX, etapaDe, fraccionHembras, fraccionAlMar, diasIncubacion } from '../modelos/crias.js';
import { fmt, lim, mez, suave, azar, ruido, fbm, mallaSDF, smin, elip, caps, unir, matriz, lienzo, instancias, colorear, detallar, tubo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo, fondo } from '../motor/cielo.js';
export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const L = new THREE.DirectionalLight(0xffffff, 2), H = new THREE.HemisphereLight(0xffffff, 0x202020, .6);
  L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); L.shadow.bias = -.0005; L.shadow.normalBias = .03;
  escena.add(L, L.target, H);
  const ctx = { THREE, escena, esc };
  const D = { tortuga: dioramaPlaya(ctx), mariposa: dioramaMariposa(ctx), rana: dioramaRana(ctx), mono: dioramaMono(ctx) };
  for (const d of Object.values(D)) { d.grupo.visible = false; escena.add(d.grupo); d.env = esc.entorno(d.luz.entorno); }
  esc.dof.uniforms.uAp.value = .22; esc.bloom.strength = .4; esc.bloom.threshold = 1; esc.fin.uniforms.uVin.value = .55;

  const val = { animal: 'tortuga', tiempo: .08, temp: 30.5, luces: false };
  const vistos = new Set(); let avisoEscala = false;
  const camaras = { inicio: {}, huevo: {}, cria: {}, adulto: {}, cuidado: {} };
  const actual = () => D[val.animal];
  function vestir() {
    const d = actual(), l = d.luz;
    for (const k in D) D[k].grupo.visible = k === val.animal;
    L.color.set(l.sol); L.intensity = l.fuerza; L.position.set(...l.dir).multiplyScalar(14); H.color.set(l.cielo); H.groundColor.set(l.suelo); H.intensity = l.hemi;
    escena.environment = d.env; escena.environmentIntensity = l.envI; escena.background = new THREE.Color(l.fondo); escena.fog = l.niebla ? new THREE.Fog(...l.niebla) : null;
    esc.fin.uniforms.uTinte.value.setRGB(...l.tinte); esc.fin.uniforms.uExp.value = l.exp;
  }
  const aplicar = () => { actual().actualizar(val); for (const k in camaras) Object.assign(camaras[k], actual().camaras[k]); };
  vestir(); aplicar();

  function completar() { if (val.tiempo >= FIN && !vistos.has(val.animal)) { vistos.add(val.animal); audio.efecto('logro'); avisar(`Completaste el ciclo de ${ANIMALES[val.animal].nombre.toLowerCase()}: ${vistos.size} de 4 animales.`); } }
  const punto = (id, n) => ({ id, n, p: () => actual().puntos[id](val), cam: id });

  return {
    ambiente: 'agua', valores: val, camaras,
    puntos: [punto('huevo', 'Huevo o embrión'), punto('cria', 'Cría'), punto('adulto', 'Adulto'), punto('cuidado', 'Cuidado')],
    get controles() {
      const t = val.animal === 'tortuga';
      return [{ id: 'animal', t: 'o', n: 'Animal', op: [['tortuga', 'Tortuga'], ['mariposa', 'Mariposa'], ['rana', 'Rana'], ['mono', 'Mono']] }, { id: 'tiempo', t: 'r', n: 'Tiempo del ciclo de vida', min: 0, max: 1, paso: .01, pct: 1 },
        ...(t ? [{ id: 'temp', t: 'r', n: 'Temperatura de la arena', min: T_MIN, max: T_MAX, paso: .5, u: '°C', d: 1 }, { id: 'luces', t: 's', n: 'Luces en la playa' }] : []), { id: 'reiniciar', t: 'b', n: 'Volver al inicio del ciclo', chico: 1 }];
    },
    poner(k, v) {
      if (k === 'animal') { if (!D[v]) return; val.animal = v; vestir(); aplicar(); completar(); audio.efecto('toque'); esc.ir(camaras.inicio, true); esc.fin.uniforms.uFade.value = 0; return true; }
      if (k === 'reiniciar') { val.tiempo = 0; aplicar(); audio.efecto('toque'); refrescar(); return true; }
      const antes = etapaDe(val.animal, val.tiempo).i; val[k] = v; aplicar();
      if (k === 'tiempo') { const e = etapaDe(val.animal, v); if (e.i !== antes) { audio.efecto(e.etapa === 'cría' ? 'burbuja' : 'toque'); avisar(`${e.etapa[0].toUpperCase() + e.etapa.slice(1)}: ${e.detalle}.`, 3); if (!avisoEscala && e.i > 0) { avisoEscala = true; setTimeout(() => avisar('Los huevos y las crías se ven más grandes de lo real.', 4), 3200); } } completar(); }
      if (k === 'luces') { audio.efecto('clic'); avisar(v ? 'Con luces, muchas crías se confunden y van tierra adentro.' : 'Sin luces, las crías siguen el brillo del horizonte sobre el mar.', 5); }
      if (k === 'temp') audio.efecto('toque');
    },
    estado() {
      const a = ANIMALES[val.animal], e = etapaDe(val.animal, val.tiempo);
      return { ...val, etapa: e.etapa, modo: a.modo, metamorfosis: a.metamorfosis, hembras: Math.round(fraccionHembras(val.temp) * 100), alMar: Math.round(fraccionAlMar(val.luces) * 100), vistos: vistos.size };
    },
    lecturas() {
      const a = ANIMALES[val.animal], e = etapaDe(val.animal, val.tiempo), f = [['Etapa', e.etapa], ['Duración aproximada', e.dura], ['Nace de', a.modo === 'vivíparo' ? 'la madre (vivíparo)' : 'un huevo (ovíparo)']];
      if (val.animal === 'tortuga') f.push(['Crías hembra', fmt(fraccionHembras(val.temp) * 100, 0) + ' %'], ['Incubación', `≈ ${diasIncubacion(val.temp)} días`], ['Llegan al mar (ilustrativo)', fmt(fraccionAlMar(val.luces) * 100, 0) + ' %']);
      else f.push(['Metamorfosis', a.metamorfosis ? 'sí, cambia de forma' : 'no'], ['Crías', a.crias]);
      return f;
    },
    tocar(ray) { const id = actual().tocar(ray, val); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!actual().tocar(ray, val),
    alIr(c) {
      if (c === 'inicio' || etapaCamara(c)) return;
      const t = actual().tiempos[c]; if (t === undefined) return; val.tiempo = t; aplicar(); refrescar();
    },
    foco: () => esc.orb.d,
    sueloCamara: p => actual().suelo(p),
    tick(dt, t) { actual().tick(dt, t, val); }
  };
  // La cámara solo mueve el tiempo si la etapa que quiere mostrar no está en escena.
  function etapaCamara(c) { const i = etapaDe(val.animal, val.tiempo).i; return actual().visibles[c]?.includes(i); }
}

// ═════════ Utilidades de modelado ═════════
const V = (THREE, ...a) => new THREE.Vector3(...a);
const malla = (THREE, geo, mat, padre, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; padre?.add(m); return m; };
/** Superficie paramétrica f(u,v) → [x,y,z,color?] con normales calculadas. */
function superficie(THREE, nu, nv, f, { invertir = false } = {}) {
  const pos = [], col = [], uv = [], idx = []; let conColor = false;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); if (p[3]) { conColor = true; col.push(p[3].r, p[3].g, p[3].b); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; invertir ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (conColor) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Tubo de radio variable a lo largo de una curva. */
function cola(THREE, pts, radio, seg = 40, lados = 10, color = null) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), F = c.computeFrenetFrames(seg), q = new THREE.Vector3();
  return superficie(THREE, lados, seg, (u, v) => { const k = Math.min(seg, Math.round(v * seg)), r = radio(v), a = u * Math.PI * 2; c.getPointAt(v, q); q.addScaledVector(F.normals[k], Math.cos(a) * r).addScaledVector(F.binormals[k], Math.sin(a) * r); return [q.x, q.y, q.z, color?.(v, a)]; });
}
/** Pelo o pelusa: conos finos sembrados sobre una malla. */
function pelos(THREE, geo, n, { largo = .08, grosor = .006, color, caida = [0, -1, 0], peso = .6, semilla = 3, filtro = null }) {
  const R = azar(semilla), P = geo.attributes.position, N = geo.attributes.normal, I = geo.index.array, C = geo.attributes.color;
  const areas = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let total = 0;
  for (let t = 0; t < I.length; t += 3) { a.fromBufferAttribute(P, I[t]); b.fromBufferAttribute(P, I[t + 1]); c.fromBufferAttribute(P, I[t + 2]); total += b.sub(a).cross(c.sub(a)).length(); areas.push(total); }
  const cono = new THREE.ConeGeometry(1, 1, 3, 1, true).translate(0, .5, 0), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), d = new THREE.Vector3(), nn = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const im = new THREE.InstancedMesh(cono, new THREE.MeshStandardMaterial({ roughness: .75 }), n); im.castShadow = false; im.receiveShadow = true;
  for (let i = 0; i < n; i++) {
    const r = R() * total; let lo = 0, hi = areas.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; areas[m] < r ? lo = m + 1 : hi = m; }
    let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const i0 = I[lo * 3], i1 = I[lo * 3 + 1], i2 = I[lo * 3 + 2];
    a.fromBufferAttribute(P, i0).multiplyScalar(1 - u - v).add(b.fromBufferAttribute(P, i1).multiplyScalar(u)).add(c.fromBufferAttribute(P, i2).multiplyScalar(v));
    nn.fromBufferAttribute(N, i0);
    if (C) col.fromBufferAttribute(C, i0); else col.set(color);
    const k = filtro ? filtro(a, nn) : 1;
    d.copy(nn).addScaledVector(b.set(...caida), peso).normalize(); q.setFromUnitVectors(Y, d);
    im.setMatrixAt(i, new THREE.Matrix4().compose(a, q, s.set(grosor * k, largo * (.6 + R() * .8) * k, grosor * k)));
    im.setColorAt(i, col.multiplyScalar(.8 + R() * .6));
  }
  return im;
}
const buscarToque = (ray, lista) => { for (const h of ray.intersectObjects(lista.map(l => l[1]), true)) { let o = h.object, ok = true; for (let q = o; q; q = q.parent) if (!q.visible) ok = false; if (!ok) continue; while (o) { const l = lista.find(x => x[1] === o); if (l) return l[0]; o = o.parent; } } };

// ═════════ Tortuga lora en la playa ═════════
const GLSL_ESCAMAS = `vec3 h3e(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
float escama(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 d=g+h3e(i+g)-f;float l=dot(d,d);if(l<a){b=a;a=l;}else b=min(b,l);}return sqrt(b)-sqrt(a);}`;

function moldeTortuga(THREE) {
  const A = .82, B = .7, H = .34;
  // Caparazón en forma de corazón ancho, con escudos pintados en un lienzo (vista desde arriba).
  const borde = th => { const c = Math.cos(th), s = Math.sin(th); return [A * c * (c < 0 ? 1 + .06 * c * c * c * c : 1), B * s * (1 - .2 * Math.max(0, -c) ** 2.2) * (1 - .06 * Math.max(0, c) ** 3)]; };
  const pintar = relieve => (g, w, h) => {
    const X = x => (x / (2 * A * 1.08) + .5) * w, Z = z => (z / (2 * B * 1.08) + .5) * h, R = azar(9);
    g.fillStyle = relieve ? '#b0b0b0' : '#5f7044'; g.fillRect(0, 0, w, h);
    const escudo = (pts, tono) => {
      g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.closePath();
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      const gr = g.createRadialGradient(X(cx), Z(cz), 2, X(cx), Z(cz), w * .14); if (relieve) { gr.addColorStop(0, '#eee'); gr.addColorStop(1, '#999'); } else { gr.addColorStop(0, tono); gr.addColorStop(.55, '#647449'); gr.addColorStop(1, '#46552f'); }
      g.fillStyle = gr; g.fill();
      if (!relieve) { g.save(); g.clip(); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${R() > .5 ? '190,190,120' : '30,40,20'},${.08 + R() * .12})`; g.lineWidth = 1 + R() * 3; g.beginPath(); const a = R() * 7; g.moveTo(X(cx), Z(cz)); g.lineTo(X(cx) + Math.cos(a) * w * .15, Z(cz) + Math.sin(a) * w * .15); g.stroke(); } for (let k = 1; k < 4; k++) { g.strokeStyle = 'rgba(30,36,18,.22)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, z], i) => { const px = X(cx + (x - cx) * k / 4), pz = Z(cz + (z - cz) * k / 4); i ? g.lineTo(px, pz) : g.moveTo(px, pz); }); g.closePath(); g.stroke(); } g.restore(); }
      g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.closePath(); g.strokeStyle = relieve ? '#222' : '#1f2812'; g.lineWidth = w * .009; g.lineJoin = 'round'; g.stroke();
      if (!relieve) { g.strokeStyle = 'rgba(200,200,140,.3)'; g.lineWidth = w * .002; g.stroke(); }
    };
    const dentro = (th, k) => borde(th).map(v => v * k);
    // marginales
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, b = (i + 1) / 26 * Math.PI * 2; escudo([dentro(a, .84), dentro(a, 1.12), dentro((a + b) / 2, 1.12), dentro(b, 1.12), dentro(b, .84)], '#7b8752'); }
    // costales (la lora suele tener 6 o más por lado)
    const xs = [.66, .43, .21, -.02, -.25, -.47, -.66];
    const orilla = (x, s) => { let m = 0, d = 9; for (let i = 0; i <= 200; i++) { const p = dentro(i / 200 * Math.PI, .845); if (Math.abs(p[0] - x) < d) { d = Math.abs(p[0] - x); m = p[1]; } } return m * s; };
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = xs[i], b = xs[i + 1]; escudo([[a, s * .17], [a + .03, orilla(a + .03, s) * .98], [(a + b) / 2 + .02, orilla((a + b) / 2 + .02, s)], [b + .02, orilla(b + .02, s) * .98], [b, s * .17], [(a + b) / 2, s * .21]], '#8d915a'); }
    const vs = [.68, .45, .2, -.05, -.3, -.54, -.68];
    for (let i = 0; i < 6; i++) { const a = vs[i], b = vs[i + 1], m = (a + b) / 2; escudo([[a, -.15], [a, .15], [m, .21], [b, .15], [b, -.15], [m, -.21]], '#94965d'); }
  };
  const mapa = lienzo(1024, 880, pintar(false)), relieve = lienzo(1024, 880, pintar(true), { color: false });
  const domo = (nu, nv) => superficie(THREE, nu, nv, (u, v) => {
    const th = u * Math.PI * 2, r = v, [x, z] = borde(th), y = H * Math.pow(Math.max(0, 1 - r * r * .96), .62) + .012 * Math.max(0, 1 - Math.abs(z * r) * 9) * (1 - r * r) + (r > .97 ? -.015 : 0);
    return [x * r, y, z * r];
  });
  const cupula = domo(96, 26), cupulaB = domo(28, 7);
  { const p = cupula.attributes.position, uv = cupula.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * A * 1.08) + .5, .5 - p.getZ(i) / (2 * B * 1.08)); }
  const panza = (nu, nv) => superficie(THREE, nu, nv, (u, v) => { const th = u * Math.PI * 2, [x, z] = borde(th); return [x * v, .04 - .15 * Math.sqrt(Math.max(0, 1 - v ** 4)) + (v > .99 ? .03 : 0), z * v]; }, { invertir: true });
  const vientre = panza(64, 8), vientreB = panza(28, 3);
  const caparazon = new THREE.MeshPhysicalMaterial({ map: mapa, bumpMap: relieve, bumpScale: 3, roughness: .38, clearcoat: .7, clearcoatRoughness: .25 });
  const crema = detallar(new THREE.MeshStandardMaterial({ color: 0xd9cc93, roughness: .55 }), { escala: 6, color2: 0xb9a86c });
  const piel = detallar(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .45, clearcoat: .4 }), { escala: 1, decl: GLSL_ESCAMAS, extra: 'float es=escama(vObj*15.);diffuseColor.rgb*=.5+.5*smoothstep(.0,.13,es);diffuseColor.rgb+=vec3(.05,.05,.02)*smoothstep(.25,.6,es);' });
  const C = (h) => new THREE.Color(h), oscuro = C(0x52603a), claro = C(0xbcb77c), pico = C(0x8d8452);
  // Cuello y cabeza con pico ganchudo
  const fc = (x, y, z) => {
    let d = caps(x, y, z, [0, -.02, 0], [.3, .03, 0], .19, .145);
    d = smin(d, elip(x, y, z, .43, .075, 0, .215, .158, .175), .07);
    d = smin(d, elip(x, y, z, .53, .13, 0, .1, .08, .12), .04);
    d = smin(d, caps(x, y, z, [.53, .065, 0], [.655, .03, 0], .088, .03), .05);
    d = smin(d, caps(x, y, z, [.655, .04, 0], [.668, -.012, 0], .028, .01), .02);
    for (const s of [-1, 1]) d = Math.max(d, -(Math.hypot(x - .525, y - .11, z - s * .165) - .052));
    return d;
  };
  const cabeza = mallaSDF(fc, [-.2, -.22, -.22], [.72, .26, .22], .017, (x, y, z) => { const c = oscuro.clone().lerp(claro, suave(.06, -.06, y - (x - .3) * .02)); if (x > .56) c.lerp(pico, suave(.56, .62, x)); const boca = Math.abs(y - (.025 - (x - .5) * .05)); if (x > .46 && boca < .012) c.multiplyScalar(.3); return c; });
  const ojo = new THREE.MeshPhysicalMaterial({ color: 0x07090a, roughness: .04, clearcoat: 1 }), parpado = new THREE.MeshStandardMaterial({ color: 0x2f3822, roughness: .5 }), chispa = new THREE.MeshBasicMaterial({ color: 0xcfe2ff });
  // Aletas: remos con borde de ataque curvo y uñita
  const aleta = (largo, ancho, barrido, nu = 22, nv = 10) => {
    const cara = s => superficie(THREE, nu, nv, (u, v) => {
      const w = ancho * Math.sin(Math.PI * (.2 + u * .79)) ** .7 * (1 - u * .25), a = 2 * v - 1, x = -barrido * u * u + a * w * .5, z = u * largo;
      const t = .055 * (1 - u * .72) * Math.sqrt(Math.max(0, 1 - a * a)) * (1 + .5 * Math.max(0, a));
      const c = s > 0 ? oscuro.clone().lerp(claro, suave(.6, 1, Math.abs(a)) * .55) : claro.clone().multiplyScalar(1.05);
      return [x, s * t - .03 * u * u, z, c];
    }, { invertir: s > 0 });
    const g = unirColor(THREE, [cara(1), cara(-1)]); return g;
  };
  const delantera = aleta(1.02, .36, .48), trasera = aleta(.5, .32, .14), delanteraB = aleta(1.02, .36, .48, 8, 4), traseraB = aleta(.5, .32, .14, 6, 4);
  return { cupulaB, vientreB, delanteraB, traseraB, cupula, vientre, caparazon, crema, piel, cabeza, ojo, parpado, chispa, delantera, trasera };
}
function unirColor(THREE, geos) {
  const P = [], N = [], C = [], I = []; let base = 0;
  for (const g of geos) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); for (const i of g.index.array) I.push(i + base); base += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

/** Tortuga completa mirando hacia +x; devuelve el grupo y sus aletas para animarlas. */
function tortuga(THREE, M) {
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  malla(THREE, M.cupula, M.caparazon, cuerpo); malla(THREE, M.vientre, M.crema, cuerpo);
  const cab = new THREE.Group(); cab.position.set(.66, .03, 0); cuerpo.add(cab);
  malla(THREE, M.cabeza, M.piel, cab);
  for (const s of [-1, 1]) {
    malla(THREE, new THREE.SphereGeometry(.047, 20, 14), M.ojo, cab, false).position.set(.525, .11, s * .132);
    const p = malla(THREE, new THREE.TorusGeometry(.05, .016, 10, 24), M.parpado, cab); p.position.set(.527, .111, s * .15); p.rotation.y = s * .2;
    malla(THREE, new THREE.SphereGeometry(.009, 8, 6), M.chispa, cab, false).position.set(.543, .128, s * .177);
  }
  const aletas = [];
  for (const s of [-1, 1]) {
    for (const [geo, x, z, rot] of [[M.delantera, .42, .46, -.12], [M.trasera, -.55, .36, -.75]]) {
      const hom = new THREE.Group(); hom.position.set(x, -.035, s * z); cuerpo.add(hom);
      const giro = new THREE.Group(); giro.rotation.y = rot * s; hom.add(giro);
      const m = malla(THREE, geo, M.piel, giro); m.scale.z = s; if (s < 0) { m.material = M.pielI; }
      aletas.push({ hom, giro, s, atras: x < 0, rot: rot * s });
    }
  }
  malla(THREE, cola(THREE, [[-.74, -.02, 0], [-.88, -.06, 0], [-.98, -.09, 0]], v => .07 * (1 - v) + .008, 8, 10, () => new THREE.Color(0x52603a)), M.piel, cuerpo);
  g.userData = { aletas, cuerpo, cab };
  return g;
}
function remar(t, fase, fuerza = 1) {
  const { aletas, cab } = t.userData;
  for (const a of aletas) { const p = fase + (a.atras ? Math.PI : 0) + (a.s < 0 ? Math.PI * .85 : 0); a.giro.rotation.y = a.rot + Math.sin(p) * (a.atras ? .25 : .42) * fuerza * a.s; a.hom.rotation.x = -a.s * Math.max(0, Math.cos(p)) * .22 * fuerza; }
  cab.rotation.z = Math.sin(fase * .5) * .05;
}

function dioramaPlaya({ THREE }) {
  const grupo = new THREE.Group(), R = azar(21);
  const AGUA = -.32, NIDO = [0, 1.25];
  const altura = (x, z) => -1.05 * suave(-1.6, -7.5, z) + fbm(x * .45, z * .45) * .16 * suave(-6, -2, z) + fbm(x * 2.6, z * 2.6) * .025 + .5 * suave(5, 14, x) * suave(-6, 0, z);
  // ——— Cielo y luna ———
  const dirLuna = V(THREE, -.3, .2, -1).normalize();
  const cup = cielo({ cenit: 0x040a1c, horizonte: 0x1d3b5e, sol: dirLuna.toArray(), colSol: 0x1a2a44, nubes: .35, radio: 170, estrellas: .9 }); grupo.add(cup);
  const mapaLuna = lienzo(256, 256, (g, w) => { g.fillStyle = '#f4f1e4'; g.fillRect(0, 0, w, w); for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * w, r = 4 + R() * R() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,130,140,.35)'); gr.addColorStop(1, 'rgba(120,130,140,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  const luna = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), new THREE.MeshBasicMaterial({ map: mapaLuna, color: new THREE.Color(2.1, 2.1, 2.0), fog: false })); luna.position.copy(dirLuna).multiplyScalar(140); luna.lookAt(0, 0, 0); grupo.add(luna);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0x5b7fb5, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.copy(luna.position).multiplyScalar(.98); halo.scale.setScalar(36); grupo.add(halo);

  // ——— Arena (con y sin el corte del nido) ———
  const arenaMat = detallar(new THREE.MeshStandardMaterial({ color: 0xc4a276, roughness: .93 }), { escala: 2.2, relieve: .05, color2: 0x8a7150, contraste: .8, extra: `
    float gr=vnoise(vObj*38.);diffuseColor.rgb*=.86+.28*gr;diffuseColor.rgb+=vec3(.5)*step(.86,vnoise(vObj*61.))*.14;
    float moj=smoothstep(-.12,-.3,vObj.y+fbm(vObj*1.3)*.08);diffuseColor.rgb*=mix(1.,.5,moj);` });
  const hazArena = corte => {
    const g = new THREE.PlaneGeometry(44, 24, 260, 180).rotateX(-Math.PI / 2).translate(0, 0, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i), y = altura(x, z);
      const dx = x - NIDO[0], dz = z - NIDO[1];
      if (corte) { if (Math.abs(dx) < 1.5 && dz > .02 && dz < 2.3) y = -1.75 + fbm(x * 3, z * 3) * .06; }
      else { const d = Math.hypot(dx, dz * 1.2); y += -.07 * Math.exp(-d * d * 5) + .05 * Math.exp(-((d - .55) ** 2) * 14) + Math.exp(-d * d * 4) * ruido(x * 11, z * 11) * .05; }
      // huellas de la madre desde el mar
      const camino = NIDO[0] - 1.5 + Math.sin(z * .5) * .35; if (z < .4 && z > -5) { const u = x - camino; if (Math.abs(u) < .75) { const paso = Math.sin(z * 11 + (u > 0 ? 1.6 : 0)); y -= (.035 * suave(.15, .8, paso) * Math.exp(-(((Math.abs(u) - .5) / .14) ** 2)) + .012 * Math.exp(-((u / .2) ** 2))); } }
      p.setY(i, y); }
    g.computeVertexNormals(); const m = malla(THREE, g, arenaMat, grupo, false); return m;
  };
  const arena = hazArena(false), arenaCorte = hazArena(true);
  // pared del corte: capas de arena y cámara del nido en forma de cántaro
  const capas = lienzo(768, 512, (g, w, h) => {
    const X = x => (x / 3.04 + .5) * w, Y = y => -y / 1.8 * h, S = azar(4);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b89c74'); gr.addColorStop(.25, '#9b805c'); gr.addColorStop(1, '#5c4830'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { const y = S() * h; g.fillStyle = S() > .5 ? `rgba(225,200,160,${S() * .3})` : `rgba(45,30,18,${S() * .35})`; g.beginPath(); g.arc(S() * w, y, 1 + S() * S() * 4, 0, 7); g.fill(); }
    for (const y0 of [.28, .55, .83]) { g.strokeStyle = 'rgba(60,40,22,.22)'; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 * h + fbm(x * .02, y0 * 9) * 30); g.stroke(); }
    // cántaro
    g.beginPath(); g.moveTo(X(-.22), Y(.02)); g.bezierCurveTo(X(-.18), Y(-.35), X(-.74), Y(-.5), X(-.72), Y(-.92)); g.bezierCurveTo(X(-.7), Y(-1.5), X(.7), Y(-1.5), X(.72), Y(-.92)); g.bezierCurveTo(X(.74), Y(-.5), X(.18), Y(-.35), X(.22), Y(.02)); g.closePath();
    const c = g.createRadialGradient(X(0), Y(-.9), 10, X(0), Y(-.9), w * .26); c.addColorStop(0, '#2b1e12'); c.addColorStop(1, '#4a3622'); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(230,205,165,.5)'; g.lineWidth = 5; g.stroke();
  });
  const pared = malla(THREE, new THREE.PlaneGeometry(3.04, 1.8, 60, 36).translate(0, -.9, 0), new THREE.MeshStandardMaterial({ map: capas, roughness: .95, emissive: 0xffffff, emissiveMap: capas, emissiveIntensity: .16 }), grupo, false);
  pared.position.set(NIDO[0], altura(NIDO[0], NIDO[1]) - .005, NIDO[1] + .15);

  // ——— Huevos ———
  const huevoMat = new THREE.MeshPhysicalMaterial({ color: 0xf7e9c8, roughness: .5, clearcoat: .5, emissive: 0x7a5f3a, emissiveIntensity: .32 });
  const puestos = []; const y0 = pared.position.y;
  for (let fila = 0; fila < 7; fila++) { const y = -1.22 + fila * .13, medio = [.24, .4, .48, .48, .42, .3, .16][fila]; const n = Math.floor(medio * 2 / .152) + 1; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) puestos.push([NIDO[0] - medio + i * medio * 2 / Math.max(1, n - 1) + k * .06 + (R() - .5) * .03, y0 + y + k * .04 + (R() - .5) * .025, NIDO[1] + .23 + k * .13]); }
  const huevos = instancias(new THREE.SphereGeometry(.082, 12, 9), huevoMat, puestos.length, (i, m) => m.copy(matriz(...puestos[i]))); huevos.frustumCulled = false; grupo.add(huevos);
  const cascarones = instancias(new THREE.SphereGeometry(.082, 14, 8, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: .6, side: THREE.DoubleSide }), 34, (i, m) => m.copy(matriz(NIDO[0] + (R() - .5) * 1.0, y0 - 1.32 + R() * R() * .22, NIDO[1] + .22 + R() * .2, (R() - .5) * 2.4, R() * 6, (R() - .5) * 2.4, 1, .75, 1))); grupo.add(cascarones);

  // ——— Termómetro de arena ———
  const termo = new THREE.Group(); termo.position.set(1.2, y0, NIDO[1] + .28); grupo.add(termo);
  malla(THREE, new THREE.CapsuleGeometry(.06, 1.5, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0xbfdcee, transparent: true, opacity: .3, roughness: .05, clearcoat: 1, depthWrite: false }), termo, false).position.y = -.28;
  const rojo = new THREE.MeshStandardMaterial({ color: 0xff4a2a, emissive: 0xff3a18, emissiveIntensity: .9 });
  malla(THREE, new THREE.SphereGeometry(.09, 20, 14), rojo, termo).position.y = -1.08;
  const columna = malla(THREE, new THREE.CylinderGeometry(.026, .026, 1, 12).translate(0, .5, 0), rojo, termo, false); columna.position.y = -1.05;
  const dial = lienzo(256, 128, () => { }); const letrero = new THREE.Sprite(new THREE.SpriteMaterial({ map: dial, transparent: true, depthTest: false })); letrero.scale.set(.74, .37, 1); letrero.position.set(0, .72, 0); termo.add(letrero);
  let tempPintada = null;
  const pintarDial = T => { if (T === tempPintada) return; tempPintada = T; const { g } = dial.userData; g.clearRect(0, 0, 256, 128); g.fillStyle = 'rgba(8,18,32,.86)'; g.beginPath(); g.roundRect(6, 14, 244, 100, 30); g.fill(); g.font = '700 52px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(fmt(T, 1) + ' °C', 128, 50); const h = fraccionHembras(T); g.fillStyle = '#6fc3ff'; g.fillRect(28, 86, 200 * (1 - h), 14); g.fillStyle = '#ff9ec4'; g.fillRect(28 + 200 * (1 - h), 86, 200 * h, 14); dial.needsUpdate = true; };

  // ——— Mar con reflejo de luna ———
  const uMar = { t: { value: 0 }, luna: { value: dirLuna }, orilla: { value: 0 } };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(320, 170, 1, 1).rotateX(-Math.PI / 2).translate(0, AGUA, -87.5), new THREE.ShaderMaterial({ transparent: true, uniforms: uMar, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w;uniform float t;uniform vec3 luna;${GLSL_RUIDO}
    float ola(vec2 p){return vnoise(vec3(p*vec2(.7,1.5)+vec2(0.,t*.5),t*.2))*.6+vnoise(vec3(p*2.3-vec2(t*.3,-t*.8),t*.5))*.28+vnoise(vec3(p*6.1,t*1.1))*.1+sin(p.y*2.6+t*1.7+vnoise(vec3(p*.3,0.))*6.)*.14;}
    void main(){vec2 p=w.xz;float dist=length(cameraPosition-w);float e=.06+dist*.004;float h=ola(p);vec3 n=normalize(vec3((h-ola(p+vec2(e,0.)))*.35/e*.5,1.,(h-ola(p+vec2(0.,e)))*.35/e*.5));
      vec3 v=normalize(cameraPosition-w),r=reflect(-v,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
      vec3 cie=mix(vec3(.018,.042,.085),vec3(.003,.009,.025),pow(clamp(r.y,0.,1.),.5));
      vec3 c=mix(vec3(.002,.014,.022),cie*1.6,f);float m=max(dot(r,luna),0.);c+=vec3(.75,.85,1.)*(pow(m,900.)*4.5+pow(m,90.)*.3+pow(m,12.)*.025);
      float d=-w.z;float borde=4.05+sin(w.x*.7+t*.6)*.16+vnoise(vec3(w.x*1.6,t*.3,0.))*.3+sin(t*.9)*.2;
      float esp=smoothstep(.42,.0,d-borde)*smoothstep(.35,.75,vnoise(vec3(p*7.,t*.9))+.35*smoothstep(.16,.0,d-borde));
      float cresta=smoothstep(.22,.0,abs(d-borde-1.6-sin(w.x*.4+t*.5)*.4))*smoothstep(.5,.8,vnoise(vec3(p*vec2(3.,6.),t)));
      c=mix(c,vec3(.34,.44,.56),clamp(esp+cresta*.7,0.,1.));
      float hz=smoothstep(35.,130.,dist);c=mix(c,vec3(.014,.04,.075),hz*.7);
      gl_FragColor=vec4(c,smoothstep(-.25,.55,d-borde+esp*.5));}` }));
  mar.renderOrder = 2; grupo.add(mar);

  // ——— Vegetación, palmeras, troncos, conchas ———
  const verde = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide });
  const hoja = superficie(THREE, 2, 6, (u, v) => { const w = .035 * (1 - v) + .002; return [(u - .5) * 2 * w, v, v * v * .45]; });
  const matas = []; for (const [cx, cz, n] of [[5.4, 2.6, 190], [6.8, .4, 240], [-7.2, 1.2, 200], [8.5, 4, 180], [-6, 4.6, 130], [4.2, 5.4, 100], [-9, -1.4, 150], [9.6, -1.2, 180]]) for (let i = 0; i < n; i++) matas.push([cx + (R() - .5) * 2.2, cz + (R() - .5) * 1.6]);
  const pasto = instancias(hoja, verde, matas.length, (i, m) => { const [x, z] = matas[i]; m.copy(matriz(x, altura(x, z) - .02, z, (R() - .5) * .9, R() * 6.3, (R() - .5) * .5, 1, .35 + R() * .6, 1)); }); colorear(pasto, (i, c) => c.setHSL(.23 + R() * .08, .35, .1 + R() * .12)); grupo.add(pasto);
  const troncoMat = detallar(new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: .9 }), { escala: 2, estirar: [1, 5, 1], color2: 0x201811, relieve: .05 });
  const palmera = (x, z, h, incl) => {
    const top = [x + incl, h, z - .4];
    malla(THREE, cola(THREE, [[x, altura(x, z) - .2, z], [x + incl * .2, h * .4, z - .1], [x + incl * .55, h * .75, z - .25], top], v => .2 - v * .09 + .012 * Math.sin(v * 70), 60, 10), troncoMat, grupo);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.28 + R(), L = 2 + R(), cae = .9 + R() * .9;
      const eje = u => [Math.cos(a) * L * u, .9 * u - cae * u * u * 1.5, Math.sin(a) * L * u];
      const g = superficie(THREE, 30, 4, (u, v) => { const p = eje(u), s = v * 2 - 1, w = .38 * Math.sin(Math.PI * (u * .9 + .08)) * (1 - .55 * (Math.sin(u * 150) > 0 ? Math.abs(s) : 0)); return [p[0] - Math.sin(a) * s * w, p[1] - Math.abs(s) * w * .45, p[2] + Math.cos(a) * s * w]; });
      const m = malla(THREE, g, new THREE.MeshStandardMaterial({ color: 0x12261a, roughness: .7, side: THREE.DoubleSide }), grupo); m.position.set(...top);
    }
    for (let i = 0; i < 4; i++) malla(THREE, new THREE.SphereGeometry(.17, 14, 10), troncoMat, grupo).position.set(top[0] + (R() - .5) * .4, top[1] - .15, top[2] + (R() - .5) * .4);
  };
  palmera(-7.2, -2.2, 3.9, 1.1); palmera(10.4, -.6, 5.2, -1.5); palmera(12.2, 1.6, 3.8, -.8);
  malla(THREE, cola(THREE, [[-5.6, altura(-5.6, -.8) + .1, -.8], [-4.4, altura(-4.4, -1.5) + .18, -1.5], [-3.3, altura(-3.3, -1.7) + .06, -1.7]], v => .17 * (1 - v * .6) + .02 * ruido(v * 30), 30, 12), troncoMat, grupo);
  const piedra = detallar(new THREE.MeshStandardMaterial({ color: 0x35373b, roughness: .65 }), { escala: 3, relieve: .08, color2: 0x17181b });
  for (const [x, z, s] of [[-7, -3.4, .9], [-6.1, -3.9, .5], [-8.3, -4.6, 1.3], [7.4, -3.6, .6], [13, -5, 1.6]]) { const g = new THREE.IcosahedronGeometry(s, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(THREE, p.getX(i), p.getY(i), p.getZ(i)), k = 1 + fbm(v.x * 2.4 + x, v.y * 2.4, v.z * 2.4) * .5; p.setXYZ(i, v.x * k, v.y * k * .65, v.z * k); } g.computeVertexNormals(); malla(THREE, g, piedra, grupo).position.set(x, altura(x, z), z); }
  const concha = new THREE.SphereGeometry(.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const conchas = instancias(concha, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), 160, (i, m) => { const x = (R() - .5) * 16, z = -3 + R() * 9; if (Math.abs(x - NIDO[0]) < 1.9 && z > .2 && z < 4) return false; const s = .2 + R() * R(); m.copy(matriz(x, altura(x, z), z, 0, R() * 6, 0, s * 1.4, s * .6, s)); }); colorear(conchas, (i, c) => c.setHSL(.06 + R() * .06, .3, .3 + R() * .4)); grupo.add(conchas);

  // ——— Luces de la playa: poste y casa ———
  const luzG = new THREE.Group(); grupo.add(luzG); const POSTE = [4.3, -1.5];
  const metal = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: .5, metalness: .7 });
  const yp = altura(...POSTE);
  malla(THREE, new THREE.CylinderGeometry(.06, .09, 2.5, 12), metal, luzG).position.set(POSTE[0], yp + 1.25, POSTE[1]);
  malla(THREE, new THREE.ConeGeometry(.3, .22, 20, 1, true), metal, luzG).position.set(POSTE[0], yp + 2.62, POSTE[1]);
  const foco = new THREE.MeshBasicMaterial({ color: 0x333333 }); const bulbo = malla(THREE, new THREE.SphereGeometry(.14, 20, 14), foco, luzG, false); bulbo.position.set(POSTE[0], yp + 2.47, POSTE[1]);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffb04a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); brillo.position.copy(bulbo.position); brillo.scale.setScalar(2.6); luzG.add(brillo);
  const lampara = new THREE.PointLight(0xffa63a, 0, 14, 1.6); lampara.position.copy(bulbo.position); grupo.add(lampara);
  const casa = new THREE.Group(); casa.position.set(6.8, altura(6.8, -2.8), -2.8); casa.rotation.y = -.45; luzG.add(casa);
  malla(THREE, new THREE.BoxGeometry(2.2, 1.3, 1.5), new THREE.MeshStandardMaterial({ color: 0x3d4a55, roughness: .9 }), casa).position.y = .65;
  malla(THREE, new THREE.ConeGeometry(1.75, .75, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0x4a2a22, roughness: .8 }), casa).position.y = 1.67;
  const vent = new THREE.MeshBasicMaterial({ color: 0x0b1017 }); for (const x of [-.6, .1, .7]) malla(THREE, new THREE.PlaneGeometry(.34, .42), vent, casa, false).position.set(x, .7, .76);

  // ——— Tortugas ———
  const M = moldeTortuga(THREE); M.pielI = M.piel.clone(); M.pielI.side = THREE.BackSide; M.pielI.onBeforeCompile = M.piel.onBeforeCompile; M.pielI.customProgramCacheKey = () => 'pielI' + M.piel.customProgramCacheKey();
  const madre = tortuga(THREE, M); madre.scale.setScalar(1.15); grupo.add(madre);
  const joven = tortuga(THREE, M); joven.scale.setScalar(.95); grupo.add(joven);
  const estela = [0, 1].map(() => { const a = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fc4e8, transparent: true, opacity: .2, depthWrite: false })); a.renderOrder = 3; grupo.add(a); return a; });
  // huevo que está cayendo durante la puesta
  const cayendo = instancias(huevos.geometry, huevoMat, 3, (i, m) => m.copy(matriz(0, -9, 0))); cayendo.frustumCulled = false; grupo.add(cayendo);

  // ——— Crías: cuerpo unido + cuatro aletas instanciadas ———
  const N = 40, negro = 0x39433f;
  const geoCria = unir([{ geo: M.cupulaB, color: negro }, { geo: M.vientreB, color: 0x59625a }, { geo: new THREE.SphereGeometry(.24, 10, 8), m: matriz(.88, .1, 0, 0, 0, 0, 1.15, .82, .88), color: negro }, { geo: new THREE.SphereGeometry(.055, 6, 4), m: matriz(1.06, .19, .16), color: 0x000000 }, { geo: new THREE.SphereGeometry(.055, 6, 4), m: matriz(1.06, .19, -.16), color: 0x000000 }]);
  const matCria = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .45, side: THREE.DoubleSide, emissive: 0x141c20, emissiveIntensity: .6 });
  const cuerpos = instancias(geoCria, matCria, N, (i, m) => m.copy(matriz(0, -9, 0))); cuerpos.frustumCulled = false; grupo.add(cuerpos);
  const remos = [1, -1, 1, -1].map((s, k) => { const im = instancias(k < 2 ? M.delanteraB : M.traseraB, matCria, N, (i, m) => m.copy(matriz(0, -9, 0))); im.frustumCulled = false; grupo.add(im); return im; });
  const crias = Array.from({ length: N }, (_, i) => ({ d: i < 5 ? R() * .08 : .06 + R() * .39, x: (R() - .5) * 1.25, z: (R() - .5) * 1.1, fin: -4.6 - R() * 1.2, xf: (R() - .5) * 4.2 - .6, f: R() * 7, confunde: ((i * 7) % N) / N >= .35, e: .2 + R() * .025 }));
  const mT = new THREE.Matrix4(), mA = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = V(THREE), esc_ = V(THREE), eul = new THREE.Euler();
  const ruta = (c, u, luces) => {
    const x0 = NIDO[0] + c.x, z0 = NIDO[1] - .35 + c.z * .6;
    if (luces && c.confunde) { const xf = POSTE[0] - 1 + c.x * 2.4, zf = POSTE[1] + .9 + c.z * 2; return [mez(x0, xf, u) + Math.sin(u * 5 + c.f) * .35 * (1 - u * .5), mez(z0, zf, u) - Math.sin(u * Math.PI) * (.3 + c.z)]; }
    return [mez(x0, c.xf, Math.pow(u, 1.15)) + Math.sin(u * 7 + c.f) * .16 * u * (1 - u) * 4, mez(z0, c.fin, u)];
  };
  let prog = 0, luzOn = false, reloj = 0;
  function ponerCrias() {
    const activo = prog > 0;
    crias.forEach((c, i) => {
      let u = lim((prog - c.d) / .55, 0, 1); const nace = suave(0, .05, prog - c.d + .02);
      if (!activo || nace <= 0) { mT.copy(matriz(0, -9, 0)); cuerpos.setMatrixAt(i, mT); for (const r of remos) r.setMatrixAt(i, mT); return; }
      const quieta = luzOn && c.confunde && u >= 1;
      const [x, z] = ruta(c, u, luzOn), [x2, z2] = ruta(c, Math.min(1.001, u + .01), luzOn), yaw = Math.atan2(-(z2 - z), x2 - x);
      const mov = quieta ? .25 : 1, fase = reloj * 9 + c.f + u * 60, enAgua = z < -4.2 && !(luzOn && c.confunde);
      const y = enAgua ? AGUA + .01 + Math.sin(fase * .5) * .012 : altura(x, z) + .028 + Math.abs(Math.sin(fase)) * .012 * mov + (u < .02 ? (1 - u / .02) * -.03 : 0);
      const s = c.e * nace * (enAgua ? 1 - suave(-5, -5.9, z) : 1);
      q.setFromEuler(eul.set(0, yaw + Math.sin(fase) * .12 * mov, 0)); mT.compose(pos.set(x, y, z), q, esc_.setScalar(Math.max(s, 1e-4))); cuerpos.setMatrixAt(i, mT);
      remos.forEach((r, k) => { const lado = k % 2 ? -1 : 1, atras = k > 1, a = Math.sin(fase + (lado < 0 ? Math.PI : 0) + (atras ? Math.PI : 0)) * mov;
        mA.copy(matriz(atras ? -.55 : .42, -.03, lado * (atras ? .36 : .46), 0, ((atras ? -.75 : -.12) + a * .55) * lado, 0, 1.15, 1.15, lado * 1.15)); mA.premultiply(mT); r.setMatrixAt(i, mA); });
    });
    cuerpos.instanceMatrix.needsUpdate = true; for (const r of remos) r.instanceMatrix.needsUpdate = true;
  }

  const zona = (x, y, z, r, id) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; grupo.add(m); return [id, m]; };
  const toques = [zona(0, -.6, 1.4, .75, 'huevo'), zona(POSTE[0], yp + 2.4, POSTE[1], .6, 'cuidado'), ['adulto', madre], ['cria', joven], zona(-.3, .15, -2.2, 1.1, 'cria')];
  let estadoT = { i: 0, avance: 0 }, desove = 0;

  return {
    grupo, toques,
    luz: { sol: 0xa9c6ff, fuerza: 2.5, dir: [-.55, .75, -.15], cielo: 0x6f93c8, suelo: 0x2a2018, hemi: 1.05, envI: .6, fondo: 0x050b18, tinte: [.96, 1, 1.07], exp: 1.08, niebla: [0x0a1830, 30, 190],
      entorno: { arriba: 0x2a4878, abajo: 0x1c1814, luces: [[-8, 6, -16, 5, 5, 0xcfe0ff, 5], [10, 3, 6, 6, 3, 0xffc890, .8], [-3, 8, 12, 12, 5, 0x9fb6d8, 1.8], [10, 5, 5, 5, 6, 0x88a8e0, 1.4]], fuerza: .8 } },
    camaras: { inicio: { pos: [.8, 3, 7.7], mira: [0, .15, -.3], fov: 43, ampMax: 2.2 }, huevo: { pos: [.2, 2, 5.4], mira: [.08, -.62, 1.35], fov: 36 }, cria: { pos: [1.9, 1.25, 2.5], mira: [-.25, -.1, -1.15], fov: 40 }, adulto: { pos: [-2.3, 1.45, 2.4], mira: [-.9, .05, -.4], fov: 37 }, cuidado: { pos: [.4, 2.5, 7], mira: [1.7, .3, -.6], fov: 42, ampMax: 2 } },
    tiempos: { huevo: .24, cria: .55, adulto: .95 }, visibles: { huevo: [0, 1], cria: [2], adulto: [0, 4] },
    puntos: {
      huevo: () => [.35, pared.position.y - .55, NIDO[1] + .2], cria: () => estadoT.i === 3 ? [joven.position.x, joven.position.y + .35, joven.position.z] : [-.6, .25, -1.9],
      adulto: () => estadoT.i === 0 || estadoT.i === 4 ? [madre.position.x - .1, madre.position.y + .55, madre.position.z] : [-1.6, .2, .2], cuidado: () => [POSTE[0], yp + 2.5, POSTE[1]]
    },
    suelo: p => altura(p.x, p.z) + .3,
    actualizar(val) {
      const e = estadoT = etapaDe('tortuga', val.tiempo); luzOn = val.luces;
      Object.assign(this.camaras.cria, e.i === 3 ? { pos: [1.7, 1.1, -1.4], mira: [0, -.25, -4.6] } : { pos: [1.9, 1.25, 2.5], mira: [-.25, -.1, -1.15] });
      const corte = e.i < 2; arena.visible = !corte; arenaCorte.visible = corte; pared.visible = termo.visible = corte;
      huevos.visible = e.i < 2; cascarones.visible = false;
      huevos.count = e.i === 0 ? Math.max(1, Math.round(puestos.length * suave(0, 1, e.avance))) : puestos.length; desove = e.i === 0 ? 1 : 0;
      prog = e.i === 2 ? .04 + e.avance * .96 : 0; ponerCrias();
      pintarDial(val.temp); columna.scale.y = .25 + (val.temp - 24) / 10 * 1.05;
      madre.visible = e.i === 0 || e.i === 4; joven.visible = e.i === 3; estela.forEach(a => a.visible = e.i === 3);
      cayendo.visible = e.i === 0;
      if (e.i === 0) { madre.position.set(-.82, altura(-.9, .75) + .19, .78); madre.rotation.set(0, Math.PI - .12, -.1); }
      else if (e.i === 4) { const u = e.avance, z = mez(-5.4, -.4, u), x = mez(-2, -.9, u); madre.position.set(x, Math.max(altura(x, z) + .19, AGUA - .06), z); madre.rotation.set(0, mez(-1.5, -.45, suave(.35, 1, u)), 0); }
      if (e.i === 3) { const u = e.avance; joven.position.set(mez(-1.2, 1.2, u), AGUA + .04, mez(-4.2, -5, u)); joven.rotation.set(0, mez(.15, .6, u), 0); }
      foco.color.setRGB(...(val.luces ? [8, 5.2, 2.4] : [.04, .04, .05])); brillo.visible = val.luces; lampara.intensity = val.luces ? 22 : 0; vent.color.setRGB(...(val.luces ? [3.2, 2.1, .8] : [.004, .007, .012]));
    },
    tocar: ray => buscarToque(ray, toques),
    tick(dt, t) {
      reloj = t; uMar.t.value = t; cup.userData.u.t.value = t;
      if (estadoT.i === 2) ponerCrias();
      if (madre.visible) {
        const andando = estadoT.i === 4 && estadoT.avance < .99;
        remar(madre, t * (andando ? 2.2 : 1.6), andando ? 1 : estadoT.i === 4 ? .15 : 0);
        if (desove) { for (const a of madre.userData.aletas) if (a.atras) { a.giro.rotation.y = a.rot + Math.sin(t * 1.7 + (a.s > 0 ? 0 : 3)) * .22 * a.s; a.hom.rotation.x = -a.s * .28; } madre.userData.cab.rotation.z = .08 + Math.sin(t * .5) * .05;
          for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1; cayendo.setMatrixAt(i, matriz(NIDO[0] + Math.sin(i * 7) * .07, mez(madre.position.y - .15, pared.position.y - .75, u * u), NIDO[1] + .26)); } cayendo.instanceMatrix.needsUpdate = true; }
      }
      if (joven.visible) { remar(joven, t * 2.4, 1); joven.position.y = AGUA + .05 + Math.sin(t * 1.3) * .025; estela.forEach((a, i) => { const u = (t * .45 + i * .5) % 1; a.position.set(joven.position.x, AGUA + .006, joven.position.z); a.scale.setScalar(.4 + u * .9); a.material.opacity = .28 * (1 - u); }); }
      brillo.scale.setScalar(2.6 + Math.sin(t * 13) * .05);
    }
  };
}
// ═════════ Mariposa morfo en el bosque ═════════
function hojaPlanta(THREE, mapa, largo, ancho, { curva = .18, caida = .12 } = {}) {
  const g = superficie(THREE, 40, 20, (u, v) => { const a = v * 2 - 1, w = ancho * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, .75))), .85); return [(u - .5) * largo, curva * a * a * w - caida * (u - .5) ** 2 * largo - .025 * Math.exp(-a * a * 300) + .012 * Math.sin(u * 26 + Math.abs(a) * 9) * Math.abs(a), a * w]; });
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: mapa, roughness: .5, clearcoat: .35, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: .12 })); m.castShadow = m.receiveShadow = true; return m;
}
const mapaHoja = (base, claro, vena) => lienzo(1024, 512, (g, w, h) => {
  const R = azar(12), gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, base); gr.addColorStop(.6, claro); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() > .5 ? `rgba(255,255,180,${R() * .06})` : `rgba(0,30,0,${R() * .09})`; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * R() * 22, 0, 7); g.fill(); }
  g.strokeStyle = vena; g.lineCap = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  for (let i = 1; i < 12; i++) for (const s of [-1, 1]) { const x = i * w / 12.5; g.lineWidth = 5; g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 60, h / 2 + s * h * .2, x + 150, h / 2 + s * h * .47); g.stroke(); g.lineWidth = 1.5; for (let k = 1; k < 5; k++) { const px = x + k * 30, py = h / 2 + s * k * h * .085; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 10, py + s * 30, px + 60, py + s * 34); g.stroke(); } }
});

function alasMorfo(THREE) {
  // contorno de ala anterior y posterior (x hacia delante, z hacia fuera)
  const ante = [[.12, .02], [.42, .35], [.66, .85], [.68, 1.22], [.5, 1.36], [.3, 1.2], [.12, 1.12], [-.04, .78], [-.08, .3], [-.06, .02]];
  const post = [[-.02, .02], [-.06, .4], [-.12, .82], [-.34, 1.03], [-.52, .96], [-.66, .94], [-.74, .76], [-.9, .66], [-.86, .42], [-.7, .18], [-.4, .02]];
  const X0 = -1, X1 = .8, Z1 = 1.45, W = 768, Hh = 960;
  const px = (x, z) => [z / Z1 * W, (X1 - x) / (X1 - X0) * Hh];
  const trazo = (g, pts) => { g.beginPath(); pts.forEach(([x, z], i) => { const a = pts[(i + 1) % pts.length]; const [u, v] = px(x, z), [u2, v2] = px((x + a[0]) / 2, (z + a[1]) / 2); if (!i) { const ult = pts.at(-1); g.moveTo(...px((ult[0] + x) / 2, (ult[1] + z) / 2)); } g.quadraticCurveTo(u, v, u2, v2); }); g.closePath(); };
  const pintar = arriba => lienzo(W, Hh, g => {
    const R = azar(arriba ? 31 : 32);
    for (const pts of [post, ante]) {
      g.save(); trazo(g, pts); g.clip();
      const [cx, cy] = px(pts === ante ? .12 : -.22, .1), gr = g.createRadialGradient(cx, cy, 20, cx, cy, W * .95);
      if (arriba) { gr.addColorStop(0, '#0a2f8a'); gr.addColorStop(.2, '#0d6fe0'); gr.addColorStop(.5, '#22b4ff'); gr.addColorStop(.68, '#0f6cf0'); gr.addColorStop(.84, '#08215c'); gr.addColorStop(1, '#03060f'); } else { gr.addColorStop(0, '#2e1c10'); gr.addColorStop(.5, '#6b4a2c'); gr.addColorStop(1, '#3a2616'); }
      g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 2200; i++) { g.fillStyle = arriba ? `rgba(150,225,255,${R() * .12})` : `rgba(${R() > .5 ? '220,190,140' : '20,10,4'},${R() * .2})`; g.fillRect(R() * W, R() * Hh, 2, 5 + R() * 7); }
      // venas
      const raiz = px(pts === ante ? .06 : -.12, 0); for (let i = 1; i < pts.length - 1; i++) { g.strokeStyle = arriba ? 'rgba(2,14,50,.5)' : 'rgba(25,14,6,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...raiz); const e = px(...pts[i]), m = px(pts[i][0] * .5 + .04, pts[i][1] * .45); g.quadraticCurveTo(...m, ...e); g.stroke(); }
      if (arriba) {
        g.lineJoin = 'round'; trazo(g, pts); g.strokeStyle = '#05070d'; g.lineWidth = 60; g.stroke();
        g.fillStyle = '#eef6ff'; for (let i = 2; i < pts.length - 2; i++) { const [x, z] = pts[i], [x2, z2] = pts[i + 1]; for (const k of [.2, .65]) { const [u, v] = px(mez(x, x2, k) * .94, mez(z, z2, k) * .95); g.beginPath(); g.arc(u, v, 5, 0, 7); g.fill(); } }
      } else {
        for (const [x, z, r] of pts === ante ? [[.32, .86, 38], [.14, .72, 24], [.44, 1.07, 22]] : [[-.28, .7, 50], [-.5, .68, 36], [-.65, .55, 40], [-.4, .3, 20]]) { const [u, v] = px(x, z); for (const [k, c] of [[1.35, '#1c1008'], [1.12, '#d9b15c'], [.86, '#2a1508'], [.4, '#0c0604']]) { g.fillStyle = c; g.beginPath(); g.arc(u, v, r * k, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(u - r * .14, v - r * .14, r * .1, 0, 7); g.fill(); }
        trazo(g, pts); g.strokeStyle = '#24170c'; g.lineWidth = 34; g.stroke();
      }
      g.restore();
    }
  });
  const forma = pts => { const s = new THREE.Shape(); const n = pts.length; s.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; s.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); const g = new THREE.ShapeGeometry(s, 10), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i); const [u, v] = px(x, z); U.setXY(i, u / W, 1 - v / Hh); P.setXYZ(i, x, .05 * z * z * .4, z); } g.computeVertexNormals(); return g; };
  return { geos: [forma(ante), forma(post)], arriba: pintar(true), abajo: pintar(false) };
}

function dioramaMariposa({ THREE }) {
  const grupo = new THREE.Group(), R = azar(5);
  grupo.add(fondo(0x0f2d16, 0x3f7a2c, 0xd9cf7a, .85));
  const polv = polvo(160, [9, 5, 6], 0xfff2bb, .035, .5); polv.position.y = -1; grupo.add(polv);
  const verdeA = mapaHoja('#2f6a1f', '#5b9a2c', 'rgba(205,230,140,.5)'), verdeB = mapaHoja('#1e4a1c', '#37701f', 'rgba(150,190,100,.6)');
  const principal = hojaPlanta(THREE, verdeA, 4.4, 1.35); principal.rotation.set(.06, .08, 0); grupo.add(principal);
  const ramaMat = detallar(new THREE.MeshStandardMaterial({ color: 0x5c452c, roughness: .85 }), { escala: 4, estirar: [1, 4, 4], color2: 0x33261a, relieve: .03 });
  malla(THREE, cola(THREE, [[-5, 1.7, -.9], [-2.2, 2.3, -.25], [0, 2.18, 0], [2, 2.5, -.2], [5, 2.4, -1]], v => .1 - v * .03, 60, 10), ramaMat, grupo);
  malla(THREE, cola(THREE, [[-5, .5, -1.3], [-3, -.25, -.4], [-2.05, -.2, 0]], v => .09 - v * .05, 30, 8), ramaMat, grupo);
  for (const [x, y, z, rz, ry, s] of [[-2.6, 2.3, -.6, .5, 2.6, .5], [2.6, 2.4, -.5, -.4, .5, .55], [-1.6, 2.35, -.5, .3, 1.9, .35], [3.7, 2.2, -1, -.6, -.4, .6], [-3.9, .5, -1.6, .2, 2.4, .65], [3.3, -.6, -1.6, -.2, -.5, .75], [-3.2, -.9, -1, .4, 3.6, .6], [.8, -1.2, -2, 0, 1.4, .8], [4.2, 1, -2.6, -.5, .2, .8]]) { const h = hojaPlanta(THREE, verdeB, 4.4 * s, 1.4 * s); h.position.set(x, y, z); h.rotation.set(.5, ry, rz); grupo.add(h); }
  const sobre = (x, z) => { const u = x / 4.4 + .5, w = 1.35 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(lim(u, 0, 1), .75))), .85), a = z / Math.max(w, .1); return .18 * a * a * w - .12 * (u - .5) ** 2 * 4.4 - x * 0; };

  // ——— Huevo ———
  const huevo = new THREE.Group(); huevo.position.set(0, sobre(0, .25) + .16, .25); grupo.add(huevo);
  const cascara = malla(THREE, new THREE.SphereGeometry(.2, 40, 30), new THREE.MeshPhysicalMaterial({ color: 0xcdf0b8, roughness: .12, clearcoat: 1, transparent: true, opacity: .34, emissive: 0x5a8a4a, emissiveIntensity: .15, depthWrite: false }), huevo, false); cascara.scale.y = .85;
  const yema = malla(THREE, new THREE.SphereGeometry(.12, 24, 18), new THREE.MeshStandardMaterial({ color: 0x8fbf4a, roughness: .6, emissive: 0x2a4a10 }), huevo);
  const aroH = malla(THREE, new THREE.TorusGeometry(.175, .012, 10, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a3d1c }), huevo); aroH.position.y = .05;

  // ——— Oruga ———
  const oruga = new THREE.Group(); grupo.add(oruga); const segs = [];
  const rojo = new THREE.Color(0x8c2f16), lima = new THREE.Color(0xc8e03a), osc = new THREE.Color(0x3d1a10), crema = new THREE.Color(0xf0dfa0);
  const pielO = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .45, clearcoat: .4 });
  for (let i = 0; i < 12; i++) {
    const cab = i === 11, r = cab ? .17 : .14 + .045 * Math.sin(Math.PI * i / 11);
    const g = new THREE.SphereGeometry(r, 32, 24), P = g.attributes.position, col = [];
    for (let k = 0; k < P.count; k++) { const x = P.getX(k) / r, y = P.getY(k) / r, z = P.getZ(k) / r, c = cab ? osc.clone().lerp(rojo, .6) : rojo.clone().lerp(osc, suave(.3, .9, Math.abs(x)));
      if (!cab) { const rombo = Math.abs(x) * .8 + Math.abs(z) * .75; if (y > .45 && rombo < .72 && [2, 3, 5, 6, 8].includes(i)) c.copy(lima); if (Math.abs(y - .05) < .09) c.lerp(crema, .8); if (y < -.5) c.copy(osc); } col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const s = new THREE.Group(); malla(THREE, g, pielO, s);
    s.add(pelos(THREE, g, cab ? 120 : 70, { largo: cab ? .09 : .13, grosor: .007, color: i % 3 === 1 ? 0xf4e6c8 : 0xb03a18, caida: [0, 1, 0], peso: .2, semilla: 10 + i, filtro: (p, n) => n.y > -.2 && Math.abs(n.x) < .65 && !(n.y > .8 && !cab && i % 2) ? 1 : 0 }));
    if (cab) { for (const z of [-1, 1]) { malla(THREE, new THREE.SphereGeometry(.028, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x080404, roughness: .05, clearcoat: 1 }), s).position.set(.15, .03, z * .075); malla(THREE, cola(THREE, [[.04, .12, z * .07], [.1, .28, z * .13], [.18, .34, z * .17]], v => .016 - v * .01, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a1c0c }), s); } }
    else if (i % 2) for (const z of [-1, 1]) malla(THREE, new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0x2a120a }), s).position.set(0, -r * .85, z * r * .6);
    oruga.add(s); segs.push(s);
  }

  // ——— Crisálida ———
  const cris = new THREE.Group(); cris.position.set(-.05, 2.09, 0); grupo.add(cris);
  const perfil = [[.012, -1.03], [.08, -.98], [.17, -.86], [.25, -.68], [.27, -.52], [.235, -.38], [.19, -.3], [.205, -.22], [.14, -.12], [.035, -.08], [.02, 0]].map(q => new THREE.Vector2(...q));
  const jade = new THREE.MeshPhysicalMaterial({ color: 0x66c26a, roughness: .16, clearcoat: 1, sheen: .6, emissive: 0x17461f, emissiveIntensity: .5, transparent: true });
  const capsula = malla(THREE, new THREE.LatheGeometry(perfil, 40), jade, cris);
  const oroC = new THREE.MeshStandardMaterial({ color: 0xffd45a, metalness: 1, roughness: .2, emissive: 0x6a4a08 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; malla(THREE, new THREE.SphereGeometry(.016, 10, 8), oroC, cris).position.set(Math.cos(a) * .232, -.375 + Math.sin(a * 2) * .015, Math.sin(a) * .232); }
  malla(THREE, new THREE.CylinderGeometry(.018, .026, .12, 10), ramaMat, cris).position.y = .03;

  // ——— Adulta ———
  const adulta = new THREE.Group(); grupo.add(adulta);
  const A = alasMorfo(THREE);
  const matArr = new THREE.MeshPhysicalMaterial({ map: A.arriba, emissive: 0xffffff, emissiveMap: A.arriba, emissiveIntensity: .45, roughness: .28, metalness: .25, iridescence: .7, iridescenceIOR: 1.6, alphaTest: .5, side: THREE.BackSide });
  const matAb = new THREE.MeshStandardMaterial({ map: A.abajo, roughness: .7, emissive: 0xffffff, emissiveMap: A.abajo, emissiveIntensity: .12, side: THREE.FrontSide, alphaTest: .5 });
  const alas = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0, .04, s * .05); adulta.add(g); for (const [k, geo] of A.geos.entries()) { for (const [mat, dy] of [[matArr, .004], [matAb, -.004]]) { const m = malla(THREE, geo, s > 0 ? mat : mat.clone(), g, mat === matAb); m.scale.z = s; m.position.y = dy + (k ? 0 : .006); if (s < 0) m.material.side = mat.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide; } } return g; });
  const cuerpoMat = new THREE.MeshStandardMaterial({ color: 0x241710, roughness: .8 });
  const cuerpoG = mallaSDF((x, y, z) => smin(smin(elip(x, y, z, .06, 0, 0, .2, .1, .095), Math.hypot(x - .31, y - .02, z) - .085, .04), caps(x, y, z, [-.08, -.02, 0], [-.62, -.08, 0], .085, .035), .04), [-.7, -.18, -.14], [.43, .15, .14], .018);
  malla(THREE, cuerpoG, cuerpoMat, adulta); adulta.add(pelos(THREE, cuerpoG, 1400, { largo: .05, grosor: .005, color: 0x4a3220, caida: [-1, 0, 0] }));
  for (const s of [-1, 1]) {
    malla(THREE, new THREE.SphereGeometry(.048, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0x140a06, roughness: .1, clearcoat: 1 }), adulta).position.set(.36, .04, s * .062);
    malla(THREE, cola(THREE, [[.36, .08, s * .03], [.6, .34, s * .14], [.85, .45, s * .26]], v => v > .85 ? .022 : .008, 24, 6), cuerpoMat, adulta);
    for (const [x, dx] of [[.18, .22], [.04, -.02], [-.1, -.26]]) malla(THREE, cola(THREE, [[x, -.06, s * .06], [x + dx * .5, -.14, s * .22], [x + dx, -.34, s * .28]], () => .012, 10, 6), cuerpoMat, adulta);
  }

  const zona = (x, y, z, r, id) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); grupo.add(m); return [id, m]; };
  const toques = [['huevo', huevo], ['cria', oruga], ['adulto', adulta], ['cria', cris], zona(1.5, .1, .4, .45, 'cuidado')];
  let e = { i: 0, avance: 0 };

  return {
    grupo, toques,
    luz: { sol: 0xfff0d0, fuerza: 2.5, dir: [.4, .8, .5], cielo: 0xd8f0ff, suelo: 0x304a18, hemi: .9, envI: .7, fondo: 0x14301a, tinte: [1.03, 1, .96], exp: 1, entorno: { arriba: 0xbfe0ff, abajo: 0x2a4a1a, luces: [[5, 8, 6, 6, 6, 0xfff2d8, 3], [-8, 3, 2, 3, 6, 0xc8f0a0, 1.5]], fuerza: .8 } },
    camaras: { inicio: { pos: [.3, 2.2, 6.2], mira: [0, .85, 0], fov: 40, ampMax: 2 }, huevo: { pos: [.35, 1.05, 2.1], mira: [0, sobre(0, .25) + .14, .25], fov: 36 }, cria: { pos: [.5, 1.5, 3.6], mira: [0, .25, .1], fov: 38 }, adulto: { pos: [.3, 2.7, 3.9], mira: [0, 1.05, 0], fov: 40 }, cuidado: { pos: [.9, 1.9, 3.8], mira: [0, .35, .15], fov: 38 } },
    tiempos: { huevo: .07, cria: .4, adulto: .9 }, visibles: { huevo: [0], cria: [1, 2], adulto: [3] },
    puntos: { huevo: () => [0, huevo.position.y + .22, .25], cria: () => e.i === 2 ? [.22, 1.6, .1] : [segs[11].position.x, segs[11].position.y + .35, segs[11].position.z], adulto: () => [adulta.position.x, adulta.position.y + .5, adulta.position.z], cuidado: () => [1.5, .15, .4] },
    suelo: () => -2,
    actualizar(val) {
      e = etapaDe('mariposa', val.tiempo); const a = e.avance;
      huevo.visible = e.i === 0; yema.scale.setScalar(.75 + a * .5); yema.material.color.setHSL(.24 - a * .19, .55, .45 - a * .22);
      oruga.visible = e.i === 1; cris.visible = e.i >= 2; adulta.visible = e.i === 3;
      const s = .45 + a * .65; oruga.userData.s = s;
      const vacia = e.i === 3; jade.opacity = vacia ? .35 : 1; jade.depthWrite = !vacia;
      if (e.i === 2) { jade.color.setHSL(.34, .45, mez(.58, .3, suave(.7, 1, a))); capsula.material.emissiveIntensity = .5 * (1 - suave(.7, 1, a) * .7); } else jade.color.setHex(0xa8c8a0);
      if (e.i === 3) { const v = suave(0, .45, a); adulta.position.set(mez(-.05, .05, v), mez(1.05, 1.15, v) + Math.sin(Math.PI * v) * .25, mez(.2, .35, v)); adulta.scale.setScalar(1.05 * (.75 + .25 * suave(0, .15, a))); }
      this.camaras.cria = e.i === 2 ? { pos: [.4, 1.75, 3.1], mira: [-.05, 1.55, 0], fov: 38 } : { pos: [.5, 1.5, 3.6], mira: [0, .25, .1], fov: 38 };
      this.tick(0, 0, val);
    },
    tocar: ray => buscarToque(ray, toques),
    tick(dt, t) {
      polv.userData.u.t.value = t;
      if (huevo.visible) yema.rotation.y = t * .3;
      if (oruga.visible) {
        const s = oruga.userData.s ?? 1;
        segs.forEach((g, i) => { const onda = Math.max(0, Math.sin(t * 2.4 - i * .65)) ** 2, x = (i - 5.5) * .2 * s + Math.sin(t * 2.4 - i * .65) * .022 * s, z = .22 + Math.sin(i * .35 + .4) * .1 * s; g.position.set(x, sobre(x, z) + (.17 + onda * .07) * s, z); g.scale.setScalar(s); g.rotation.z = Math.cos(t * 2.4 - i * .65) * .12; g.rotation.y = -Math.cos(i * .35 + .4) * .17 + (i === 11 ? -.35 + Math.sin(t * 1.2) * .15 : 0); });
      }
      if (cris.visible) cris.rotation.z = Math.sin(t * 1.4) * .03;
      if (adulta.visible) { const f = Math.sin(t * 5); adulta.rotation.set(.75, -.7 + Math.sin(t * .4) * .25, .22); alas.forEach((g, i) => g.rotation.x = (i ? -1 : 1) * (.12 + f * .46)); adulta.position.y += Math.cos(t * 5) * .0015; }
    }
  };
}

// ═════════ Rana de ojos rojos en la charca ═════════
function ranita(THREE, joven) {
  const g = new THREE.Group();
  const verde = new THREE.Color(joven ? 0x6d8f2a : 0x35b52e), lima = new THREE.Color(0x9be040), crema = new THREE.Color(0xf4ecd0), azul = new THREE.Color(joven ? 0x5a6a30 : 0x1d4fd0), amar = new THREE.Color(joven ? 0xb0a860 : 0xffe04a), naranja = new THREE.Color(joven ? 0x9a7a30 : 0xff7a12);
  const piel = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .28, clearcoat: .8, clearcoatRoughness: .2, emissive: 0xffffff, emissiveIntensity: 0 });
  // cuerpo y cabeza (mira hacia +x)
  const f = (x, y, z) => {
    let d = elip(x, y, z, -.08, .0, 0, .4, .23, .26);
    d = smin(d, elip(x, y, z, .27, .09, 0, .27, .17, .25), .12);
    for (const s of [-1, 1]) d = smin(d, Math.hypot(x - .3, y - .2, z - s * .155) - .12, .05);
    return d;
  };
  malla(THREE, mallaSDF(f, [-.52, -.28, -.34], [.6, .36, .34], .018, (x, y, z) => {
    const c = verde.clone().lerp(lima, suave(.4, .9, fbm(x * 7, y * 7, z * 7) + .5) * .35);
    const lado = Math.abs(z), flanco = suave(.14, .2, lado) * suave(.1, .03, y) * suave(-.13, -.08, y) * suave(.3, .18, x);
    if (flanco > 0) c.lerp(Math.sin(x * 48 + y * 14) > .45 ? amar : azul, flanco);
    if (y < -.085 + x * .06) c.lerp(crema, suave(-.085, -.13, y - x * .06));
    if (x > .3 && Math.abs(y - .045) < .009) c.multiplyScalar(.45);
    return c;
  }), piel, g);
  const ojoM = new THREE.MeshPhysicalMaterial({ color: joven ? 0x8a3a18 : 0xe8140c, roughness: .04, clearcoat: 1, emissive: joven ? 0x200800 : 0x5a0400 }), negro = new THREE.MeshPhysicalMaterial({ color: 0x050303, roughness: .03, clearcoat: 1 }), brillo = new THREE.MeshBasicMaterial({ color: 0xffffff }), parp = new THREE.MeshStandardMaterial({ color: lima, roughness: .35 });
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(.33, .235, s * .175); o.rotation.y = -s * .85; g.add(o); const r = joven ? .085 : .112;
    malla(THREE, new THREE.SphereGeometry(r, 32, 24), ojoM, o);
    malla(THREE, new THREE.SphereGeometry(r * .5, 20, 16), negro, o).position.x = r * .6; o.children.at(-1).scale.set(1, 1.6, .34);
    malla(THREE, new THREE.SphereGeometry(r * .14, 10, 8), brillo, o, false).position.set(r * .98, r * .36, -r * .22);
    const aro = malla(THREE, new THREE.TorusGeometry(r * .93, r * .14, 10, 36, Math.PI * 1.15), parp, o); aro.rotation.set(0, Math.PI / 2, -.23); aro.position.x = r * .18;
    malla(THREE, new THREE.SphereGeometry(.012, 8, 6), negro, g).position.set(.52, .12, s * .045);
  }
  // patas
  const pierna = (pts, r0, r1, colores) => malla(THREE, cola(THREE, pts, v => mez(r0, r1, v) * (1 + .18 * Math.sin(v * Math.PI)), 24, 12, (v, a) => colores(v, a)), piel, g);
  const dedos = (p, dir, s, n, l) => { for (let i = 0; i < n; i++) { const a = dir + (i - (n - 1) / 2) * .5, q = [p[0] + Math.cos(a) * l, p[1] - .015, p[2] + Math.sin(a) * l * s]; malla(THREE, cola(THREE, [p, [(p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2], q], () => .016, 8, 8, () => naranja), piel, g); malla(THREE, new THREE.SphereGeometry(.032, 14, 10), new THREE.MeshPhysicalMaterial({ color: naranja, roughness: .25, clearcoat: 1 }), g).position.set(...q); } };
  for (const s of [-1, 1]) {
    pierna([[.17, -.05, s * .2], [.1, -.17, s * .34], [.3, -.26, s * .34]], .065, .035, v => v < .72 ? verde : naranja); dedos([.3, -.26, s * .34], .25, s, 4, .13);
    pierna([[-.3, -.03, s * .18], [.02, -.07, s * .42], [-.06, -.14, s * .44]], .105, .06, (v, a) => Math.cos(a) > .5 ? azul : verde);
    pierna([[-.06, -.14, s * .44], [-.3, -.2, s * .42], [-.42, -.22, s * .37]], .06, .038, v => v < .6 ? verde : naranja);
    pierna([[-.42, -.22, s * .37], [-.22, -.26, s * .46], [-.04, -.27, s * .48]], .036, .028, () => naranja); dedos([-.04, -.27, s * .48], .45, s, 5, .15);
  }
  return g;
}

function dioramaRana({ THREE }) {
  const grupo = new THREE.Group(), R = azar(8);
  grupo.add(fondo(0x06201c, 0x1f5c34, 0x9fcf7a, .8));
  const moscas = polvo(70, [9, 3.4, 6], 0xd8ff9a, .045, .8); moscas.position.y = .1; grupo.add(moscas);
  // fondo de la charca
  const barro = detallar(new THREE.MeshStandardMaterial({ color: 0x4a4326, roughness: 1 }), { escala: 1.6, color2: 0x1f2a14, relieve: .08 });
  const suelo = malla(THREE, new THREE.PlaneGeometry(34, 24, 60, 40).rotateX(-Math.PI / 2), barro, grupo, false); suelo.position.y = -1.35;
  const guij = instancias(new THREE.IcosahedronGeometry(.13, 2), new THREE.MeshStandardMaterial({ roughness: .8 }), 260, (i, m) => m.copy(matriz((R() - .5) * 12, -1.32, (R() - .5) * 8, R(), R() * 6, 0, .4 + R() * 1.5, .3 + R() * .7, .4 + R() * 1.3))); colorear(guij, (i, c) => c.setHSL(.08 + R() * .18, .28, .05 + R() * .11)); grupo.add(guij);
  const talloM = new THREE.MeshStandardMaterial({ color: 0x3f7a2a, roughness: .6 });
  const alga = instancias(cola(THREE, [[0, 0, 0], [.05, .35, .03], [-.04, .7, 0], [.06, 1, .04]], v => .025 * (1 - v) + .004, 14, 6), talloM, 90, (i, m) => { const a = R() * 6.28, r = 2 + R() * 3.5; m.copy(matriz(Math.cos(a) * r, -1.35, Math.sin(a) * r * .6 - .5, (R() - .5) * .4, R() * 6, (R() - .5) * .4, 1, .4 + R() * .7, 1)); }); grupo.add(alga);
  // juncos de la orilla
  const juncos = instancias(cola(THREE, [[0, 0, 0], [.03, .6, 0], [.14, 1.1, 0], [.34, 1.5, 0]], v => .045 * (1 - v) + .004, 20, 6), new THREE.MeshStandardMaterial({ color: 0x4e8a2e, roughness: .55 }), 150, (i, m) => { const lado = i % 2 ? 1 : -1; m.copy(matriz(lado * (3.6 + R() * 2.6) + (i % 5 === 0 ? -lado * R() * 3 : 0), -.5, i % 5 === 0 ? -3.6 - R() : -2.6 + R() * 3, 0, R() * 6, (R() - .5) * .25, 1, .8 + R() * 1.4, 1)); }); grupo.add(juncos);
  // agua
  const uA = { t: { value: 0 } };
  const aguaM = new THREE.MeshPhysicalMaterial({ color: 0x1d5a52, roughness: .06, transparent: true, opacity: .38, depthWrite: false, envMapIntensity: 1.6 });
  aguaM.onBeforeCompile = s => { s.uniforms.t = uA.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 p=vW.xz;float r1=length(p-vec2(.4,.6)),r2=length(p-vec2(-1.8,-.4));vec2 g=(p-vec2(.4,.6))/max(r1,.01)*cos(r1*11.-t*2.6)*.05*exp(-r1*.4)+(p-vec2(-1.8,-.4))/max(r2,.01)*cos(r2*13.-t*2.)*.035*exp(-r2*.6);g+=vec2(sin(p.x*3.+p.y*1.7+t),sin(p.y*3.6-p.x*1.3+t*1.2))*.022;normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`); };
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(34, 24).rotateX(-Math.PI / 2), aguaM); agua.renderOrder = 3; grupo.add(agua);
  const mapaNen = lienzo(512, 512, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#6aa838'); gr.addColorStop(1, '#2c6224'); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(190,225,130,.55)'; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; g.lineWidth = 4; g.beginPath(); g.moveTo(c, c); g.quadraticCurveTo(c + Math.cos(a + .1) * c * .6, c + Math.sin(a + .1) * c * .6, c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); } });
  const nenM = new THREE.MeshPhysicalMaterial({ map: mapaNen, roughness: .35, clearcoat: .6, side: THREE.DoubleSide });
  for (const [x, z, r, a] of [[-2.9, .7, .9, 1], [2.5, .2, .75, 3.6], [3.4, 1.6, .5, 5], [-1.9, -2.2, .7, 2], [1.4, -2.6, .95, .4], [-4.4, -.8, .6, 4]]) { const n = malla(THREE, new THREE.CircleGeometry(r, 48, .22, 6.283 - .44).rotateX(-Math.PI / 2), nenM, grupo); n.position.set(x, .015, z); n.rotation.y = a; }
  // flor de nenúfar
  const petalo = superficie(THREE, 10, 8, (u, v) => { const a = u * 2 - 1, w = .13 * Math.sin(Math.PI * (.08 + v * .9)); return [a * w, v * v * .3 + a * a * .04, v * .45]; });
  const flor = new THREE.Group(); flor.position.set(2.5, .03, .2); grupo.add(flor); for (let i = 0; i < 18; i++) { const m = malla(THREE, petalo, new THREE.MeshPhysicalMaterial({ color: i < 10 ? 0xf6c4da : 0xfff0f6, roughness: .4, side: THREE.DoubleSide, emissive: 0x5a2038, emissiveIntensity: .25 }), flor); m.rotation.set(i < 10 ? 0 : -.5, i * 2.4, 0, 'YXZ'); m.scale.setScalar(i < 10 ? 1 : .75); }
  malla(THREE, new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x6a4a00 }), flor).position.y = .1;

  // hoja sobre el agua, colgada de una rama
  const HY = 1.12;
  const hoja = hojaPlanta(THREE, mapaHoja('#2b6b24', '#55a032', 'rgba(200,235,140,.8)'), 3.1, 1.05, { curva: .14, caida: .06 }); hoja.position.set(-.15, HY, -.1); hoja.rotation.set(.16, .12, .03); grupo.add(hoja);
  malla(THREE, cola(THREE, [[1.35, HY - .05, -.28], [2.4, HY + .35, -.6], [3.6, HY + .5, -1.4], [6, HY + .2, -2]], v => .045 + v * .05, 30, 8), talloM, grupo);
  for (const [x, y, z, ry] of [[3.1, HY + .6, -1.2, .6], [4.1, HY + .3, -1.7, -.9]]) { const h = hojaPlanta(THREE, mapaHoja('#1d4a1c', '#37701f', 'rgba(150,190,100,.6)'), 2, .65); h.position.set(x, y, z); h.rotation.set(.4, ry, -.3); grupo.add(h); }

  // ——— Puesta ———
  const puesta = new THREE.Group(); puesta.position.set(-.25, HY + .04, .18); grupo.add(puesta);
  const pos = []; for (let i = 0; pos.length < 38 && i < 4000; i++) { const x = (R() - .5) * 1.05, z = (R() - .5) * .62; if ((x / .52) ** 2 + (z / .31) ** 2 > 1 || pos.some(q => Math.hypot(q[0] - x, q[2] - z) < .125)) continue; pos.push([x, .075 + R() * .03 - (x * x + z * z) * .05, z]); }
  const geles = instancias(new THREE.SphereGeometry(.082, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xe6fff0, roughness: .03, clearcoat: 1, transparent: true, opacity: .22, depthWrite: false, emissive: 0x7aa890, emissiveIntensity: .1 }), pos.length, (i, m) => m.copy(matriz(...pos[i])), { sombra: false }); grupo.add(puesta); puesta.add(geles);
  const embrM = new THREE.MeshStandardMaterial({ color: 0xc8c050, roughness: .5, emissive: 0x2a2a08 });
  const embriones = instancias(new THREE.CapsuleGeometry(.036, .036, 4, 10).rotateZ(Math.PI / 2), embrM, pos.length, (i, m) => m.copy(matriz(0, -9, 0))); embriones.frustumCulled = false; puesta.add(embriones);
  const ejos = instancias(new THREE.SphereGeometry(.016, 8, 6), new THREE.MeshStandardMaterial({ color: 0x0a0a08 }), pos.length, (i, m) => m.copy(matriz(0, -9, 0))); ejos.frustumCulled = false; puesta.add(ejos);

  // ——— Renacuajos ———
  const cuerpoR = mallaSDF((x, y, z) => smin(elip(x, y, z, .07, 0, 0, .17, .11, .13), elip(x, y, z, -.08, 0, 0, .13, .06, .06), .06), [-.24, -.14, -.16], [.27, .14, .16], .017, (x, y) => new THREE.Color(0x4a3f1c).lerp(new THREE.Color(0xc2b27a), suave(0, -.08, y)).multiplyScalar(1 + ruido(x * 40, y * 40) * .25));
  const pielR = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .8, emissive: 0x1a1608 });
  const colaM = new THREE.MeshPhysicalMaterial({ color: 0x9a8a4a, roughness: .25, transparent: true, opacity: .8, side: THREE.DoubleSide, emissive: 0x2a2408 });
  const geoCola = superficie(THREE, 16, 6, (u, v) => { const a = v * 2 - 1, w = .085 * Math.sin(Math.PI * (.22 + u * .76)); return [-u * .42, a * w, 0]; });
  const ojoR = new THREE.MeshPhysicalMaterial({ color: 0x0a0804, roughness: .05, clearcoat: 1 }), ojoB = new THREE.MeshStandardMaterial({ color: 0xe8c860, metalness: .6, roughness: .3 });
  const renacuajo = () => { const g = new THREE.Group(); malla(THREE, cuerpoR, pielR, g); const c = new THREE.Group(); c.position.x = -.17; g.add(c); malla(THREE, geoCola.clone(), colaM, c, false); for (const s of [-1, 1]) { malla(THREE, new THREE.SphereGeometry(.036, 14, 10), ojoB, g).position.set(.13, .05, s * .095); malla(THREE, new THREE.SphereGeometry(.022, 10, 8), ojoR, g).position.set(.145, .056, s * .116); } g.userData.cola = c; return g; };
  const renas = Array.from({ length: 11 }, (_, i) => { const g = renacuajo(); grupo.add(g); g.userData.o = i ? [(R() - .5) * 3.6, -.2 - R() * .5, .2 + (R() - .5) * 2, .25 + R() * .55, (R() - .5) * 2 || 1, R() * 7, .55 + R() * .4] : [.2, -.1, .85, .28, .6, 1, 1.5]; return g; });
  const aletear = (g, t, fase, amp) => { const c = g.userData.cola, m = c.children[0], P = m.geometry.attributes.position, base = geoCola.attributes.position; for (let i = 0; i < P.count; i++) { const u = -base.getX(i) / .42; P.setZ(i, Math.sin(t * 9 + fase - u * 5) * u * amp); } P.needsUpdate = true; };

  // ——— Con patas y adulta ———
  const joven = ranita(THREE, true); joven.scale.setScalar(.85); grupo.add(joven);
  const colaJ = new THREE.Group(); colaJ.position.set(-.42, -.06, 0); joven.add(colaJ); malla(THREE, geoCola.clone(), colaM.clone(), colaJ).scale.set(2, 1.6, 1); colaJ.children[0].material.color.set(0x6d8f2a); joven.userData.cola = colaJ;
  const balsa = malla(THREE, new THREE.CircleGeometry(.72, 48, .2, 5.9).rotateX(-Math.PI / 2), nenM, grupo); balsa.position.set(.1, .03, .75);
  const adulta = ranita(THREE, false); adulta.scale.setScalar(1.12); adulta.position.set(-.1, HY + .39, .15); adulta.rotation.set(0, -.85, 0); grupo.add(adulta);

  const zona = (x, y, z, r, id) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); grupo.add(m); return [id, m]; };
  const toques = [['huevo', puesta], ['cria', renas[0]], ['cria', joven], ['adulto', adulta], zona(-1.4, HY + .05, -.1, .4, 'cuidado')];
  let e = { i: 0, avance: 0 };
  return {
    grupo, toques,
    luz: { sol: 0xe8f4ff, fuerza: 2.3, dir: [.3, .85, .45], cielo: 0xc0e8ff, suelo: 0x243a14, hemi: .9, envI: .8, fondo: 0x0a2018, tinte: [.99, 1.01, 1], exp: 1.02, entorno: { arriba: 0x9fd0e8, abajo: 0x1a3418, luces: [[4, 8, 5, 5, 5, 0xffffff, 3.5], [-6, 5, -5, 6, 3, 0xa8e8c0, 2]], fuerza: .8 } },
    camaras: { inicio: { pos: [.3, 2.8, 5.3], mira: [0, .5, .15], fov: 40, ampMax: 2 }, huevo: { pos: [-.1, 2.5, 2.2], mira: [-.25, HY + .05, .18], fov: 36 }, cria: { pos: [.4, 2.3, 3.6], mira: [.15, -.15, .65], fov: 36 }, adulto: { pos: [.9, HY + .95, 3], mira: [-.05, HY + .32, .15], fov: 36 }, cuidado: { pos: [.2, 2.7, 4.2], mira: [-.4, .8, .1], fov: 38 } },
    tiempos: { huevo: .1, cria: .38, adulto: .9 }, visibles: { huevo: [0], cria: [1, 2], adulto: [3] },
    puntos: { huevo: () => [-.25, HY + .25, .18], cria: () => e.i === 2 ? [.1, .55, .75] : [renas[0].position.x, .15, renas[0].position.z], adulto: () => [-.1, HY + .9, .15], cuidado: () => [-1.4, HY + .15, -.1] },
    suelo: () => .35,
    actualizar(val) {
      e = etapaDe('rana', val.tiempo); const a = e.avance;
      puesta.visible = e.i === 0; renas.forEach((g, i) => g.visible = e.i === 1 || (e.i === 2 && i > 7)); joven.visible = balsa.visible = e.i === 2; adulta.visible = e.i === 3;
      if (e.i === 0) { const k = .45 + a * .85; pos.forEach((p, i) => { const giro = i * 2.4, m = matriz(p[0], p[1], p[2], 0, giro, 0, k); embriones.setMatrixAt(i, m); ejos.setMatrixAt(i, matriz(p[0] + Math.cos(giro) * .046 * k, p[1] + .024 * k, p[2] - Math.sin(giro) * .046 * k, 0, 0, 0, a > .3 ? k : .01)); }); embriones.instanceMatrix.needsUpdate = ejos.instanceMatrix.needsUpdate = true; embrM.color.setHSL(.15 - a * .03, .55, .55 - a * .25); }
      renas.forEach(g => g.scale.setScalar((g.userData.o[6]) * (.65 + (e.i === 1 ? a : 1) * .5)));
      if (e.i === 2) { colaJ.scale.setScalar(Math.max(.08, 1 - a)); joven.position.set(.1, .27, .75); joven.rotation.y = -.25; }
      this.camaras.cria = e.i === 2 ? { pos: [.8, 1.5, 3.4], mira: [.1, .2, .75], fov: 34 } : { pos: [.4, 2.3, 3.6], mira: [.15, -.15, .65], fov: 36 };
      this.tick(0, 0);
    },
    tocar: ray => buscarToque(ray, toques),
    tick(dt, t) {
      uA.t.value = t; moscas.userData.u.t.value = t * .7;
      renas.forEach((g, i) => { if (!g.visible) return; const [x, y, z, r, w, f] = g.userData.o, a = t * w * .6 + f; g.position.set(x + Math.cos(a) * r, y + Math.sin(a * 2.1) * .04, z + Math.sin(a) * r * .6); g.rotation.y = Math.atan2(-Math.cos(a) * .6 * Math.sign(w), -Math.sin(a) * Math.sign(w)); aletear(g, t, f, .13); });
      if (puesta.visible) puesta.scale.setScalar(1 + Math.sin(t * 2) * .004);
      if (joven.visible) aletear(joven, t * .4, 0, .06);
      if (adulta.visible) { adulta.position.y = HY + .39 + Math.sin(t * 2.6) * .006; adulta.rotation.z = Math.sin(t * .5) * .02; }
    }
  };
}

// ═════════ Mono aullador en las copas ═════════
function aullador(THREE, { cria = false, pelo = 9000, semilla = 2 } = {}) {
  const g = new THREE.Group();
  const negro = new THREE.Color(0x1c1410), pardo = new THREE.Color(0x3a261a), oro = new THREE.Color(cria ? 0x6a4a2a : 0xb0742a), cara = new THREE.Color(0x4a3a36);
  const piel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), pielCara = new THREE.MeshPhysicalMaterial({ color: cria ? 0x70564a : 0x463632, roughness: .55, clearcoat: .2 });
  const color = (x, y, z) => { const c = negro.clone().lerp(pardo, suave(-.2, .5, fbm(x * 4, y * 4, z * 4) * 2)); const flanco = suave(.14, .3, Math.abs(x)) * suave(.25, .45, y) * suave(1.02, .8, y) * suave(.3, .1, z); c.lerp(oro, flanco * .95); return c; };
  const cuerpo = mallaSDF((x, y, z) => {
    let d = elip(x, y, z, 0, .42, -.05, .36, .36, .33);
    d = smin(d, elip(x, y, z, 0, .82, -.02, .35, .38, .29), .18);
    return d;
  }, [-.46, -.02, -.45], [.46, 1.28, .4], cria ? .05 : .03, color);
  malla(THREE, cuerpo, piel, g);
  const R = { largo: cria ? .1 : .095, grosor: .007, caida: [0, -1, 0], peso: .9 };
  g.add(pelos(THREE, cuerpo, pelo, { ...R, semilla }));
  const parte = geo => { malla(THREE, geo, piel, g); g.add(pelos(THREE, geo, Math.round(pelo * .11), { ...R, semilla: semilla + g.children.length })); };
  const miembro = (pts, r0, r1) => parte(cola(THREE, pts, v => mez(r0, r1, v) * (1 + .15 * Math.sin(v * Math.PI)), 20, 12, (v, a) => { const p = pts[v < .5 ? 0 : 2]; return negro.clone().lerp(pardo, .4 + .3 * Math.sin(v * 9 + a)); }));
  const mano = (x, y, z, s) => { malla(THREE, new THREE.SphereGeometry(.07, 16, 12), pielCara, g).position.set(x, y, z); for (let i = 0; i < 4; i++) malla(THREE, cola(THREE, [[x + (i - 1.5) * .032, y, z + .03], [x + (i - 1.5) * .036, y - .02, z + .11], [x + (i - 1.5) * .038, y - .1, z + .12]], () => .018, 8, 7), pielCara, g); };
  for (const s of [-1, 1]) {
    miembro([[s * .25, .98, 0], [s * .52, .62, .14], [s * .34, .14, .33]], .13, .065); mano(s * .34, .1, .34, s);
    miembro([[s * .22, .35, -.02], [s * .52, .52, .22], [s * .34, .1, .24]], .17, .065); mano(s * .36, .06, .27, s);
  }
  // cabeza
  const cab = new THREE.Group(); cab.position.set(0, 1.3, .08); if (cria) cab.scale.setScalar(1.22); g.add(cab);
  const cr = mallaSDF((x, y, z) => { let d = elip(x, y, z, 0, .02, -.02, .255, .25, .23); d = smin(d, elip(x, y, z, 0, -.15, .06, .19, cria ? .1 : .15, .15), .08); d = Math.max(d, -elip(x, y, z, 0, -.015, .25, .17, .185, .13)); return d; }, [-.3, -.36, -.3], [.3, .3, .26], .022, (x, y, z) => negro.clone().lerp(pardo, suave(-.1, -.25, y) * .8));
  malla(THREE, cr, piel, cab); cab.add(pelos(THREE, cr, Math.round(pelo * .28), { largo: .085, grosor: .006, caida: [0, -.5, -.8], peso: .9, semilla: semilla + 40, filtro: p => p.z > .12 && Math.abs(p.x) < .17 && p.y > -.2 && p.y < .15 ? 0 : 1 }));
  const rostro = mallaSDF((x, y, z) => { let d = elip(x, y, z, 0, .0, .09, .165, .175, .12); d = smin(d, elip(x, y, z, 0, -.075, .18, .105, .08, .085), .04); d = smin(d, caps(x, y, z, [-.105, .085, .185], [.105, .085, .185], .032), .03); for (const s of [-1, 1]) d = Math.max(d, -(Math.hypot(x - s * .07, y - .03, z - .22) - .05)); return d; }, [-.2, -.2, -.03], [.2, .2, .29], .011);
  malla(THREE, rostro, pielCara, cab);
  for (const s of [-1, 1]) {
    malla(THREE, new THREE.SphereGeometry(.043, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x3a1c06, roughness: .04, clearcoat: 1 }), cab).position.set(s * .068, .032, .178);
    malla(THREE, new THREE.SphereGeometry(.02, 12, 10), new THREE.MeshStandardMaterial({ color: 0x050302, roughness: .1 }), cab).position.set(s * .068, .032, .213);
    malla(THREE, new THREE.SphereGeometry(.0085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), cab, false).position.set(s * .068 - .012, .048, .231);
    malla(THREE, new THREE.SphereGeometry(.017, 10, 8), new THREE.MeshStandardMaterial({ color: 0x0c0706 }), cab).position.set(s * .032, -.065, .262);
    const oreja = malla(THREE, new THREE.TorusGeometry(.05, .022, 10, 20), pielCara, cab); oreja.position.set(s * .25, .03, -.01); oreja.rotation.y = s * 1.2;
  }
  malla(THREE, cola(THREE, [[-.065, -.118, .228], [0, -.128, .258], [.065, -.118, .228]], () => .007, 16, 6), new THREE.MeshStandardMaterial({ color: 0x120806 }), cab);
  g.userData = { cab };
  return g;
}

function dioramaMono({ THREE }) {
  const grupo = new THREE.Group(), R = azar(17);
  grupo.add(fondo(0x31551f, 0x8fae4a, 0xffe2a0, .95));
  const polv = polvo(150, [9, 5, 6], 0xffe8b0, .035, .5); polv.position.y = -1; grupo.add(polv);
  const corteza = detallar(new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: .92 }), { escala: 3, estirar: [.8, 5, 5], color2: 0x3a2a1c, relieve: .07, contraste: 1.4, extra: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.26,.06),smoothstep(.6,.72,fbm(vObj*2.3+4.)));' });
  malla(THREE, cola(THREE, [[-6, -.5, -.6], [-2.4, -.1, .05], [0, -.15, .1], [2.4, -.08, .05], [6, .4, -.9]], v => .24 - .05 * Math.abs(v - .5) + .018 * ruido(v * 40), 100, 20), corteza, grupo);
  malla(THREE, cola(THREE, [[-2.6, -.15, -.1], [-3.2, 1.2, -1], [-3.4, 3, -1.8]], v => .16 - v * .1, 30, 10), corteza, grupo);
  malla(THREE, cola(THREE, [[2.9, -.05, -.1], [3.5, .9, -.9], [4.6, 1.6, -1.2]], v => .11 - v * .06, 24, 8), corteza, grupo);
  const hoja = superficie(THREE, 10, 4, (u, v) => { const a = v * 2 - 1, w = .17 * Math.sin(Math.PI * Math.pow(u, .8)); return [u * .55, a * a * w * .35 - u * u * .09, a * w]; });
  const matas = [[-3.4, 2.8, -1.8, 120], [-4, 1, -1.6, 90], [4.4, 1.7, -1.3, 110], [3.6, 2.9, -2.2, 100], [-2.2, 3.2, -2.4, 100], [1, 3.6, -2.8, 90], [-4.6, -.9, -1, 70], [4.8, -.5, -1.4, 80], [-1.5, -1.6, -1.8, 70], [2, -1.7, -2, 70]];
  const total = matas.reduce((a, m) => a + m[3], 0), lista = matas.flatMap(([x, y, z, n]) => Array.from({ length: n }, () => [x + (R() - .5) * 1.7, y + (R() - .5) * 1.1, z + (R() - .5) * .9]));
  const follaje = instancias(hoja, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .45, clearcoat: .3, side: THREE.DoubleSide, emissive: 0x1c3808, emissiveIntensity: .55 }), total, (i, m) => m.copy(matriz(...lista[i], (R() - .5) * 1.4, R() * 6.3, (R() - .5) * 1.4, .6 + R() * .8))); colorear(follaje, (i, c) => c.setHSL(.22 + R() * .09, .55, .2 + R() * .2)); grupo.add(follaje);

  const madre = aullador(THREE, { pelo: 9500 }); grupo.add(madre);
  const colaMat = new THREE.MeshStandardMaterial({ color: 0x21160f, roughness: .8 });
  const colaPrensil = (g, semilla) => { const t = cola(THREE, [[0, .3, -.3], [.35, .2, -.48], [.78, -.02, -.3], [.86, -.38, .08], [.72, -.52, .36], [.5, -.4, .38], [.52, -.25, .34], [.64, -.25, .34]], v => .095 * (1 - v * .6), 60, 12); malla(THREE, t, colaMat, g); g.add(pelos(THREE, t, 1500, { largo: .07, grosor: .006, color: 0x2a1c12, caida: [0, -1, 0], semilla })); };
  colaPrensil(madre, 70);
  const vientre = malla(THREE, new THREE.SphereGeometry(.27, 32, 24), new THREE.MeshStandardMaterial({ color: 0x21170f, roughness: .85 }), madre); vientre.position.set(0, .55, .13);
  vientre.add(pelos(THREE, vientre.geometry, 900, { largo: .08, grosor: .006, color: 0x2a1c12, semilla: 91 }));
  const latido = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffb0a0, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); latido.position.set(0, .55, .45); madre.add(latido);
  const bebe = aullador(THREE, { cria: true, pelo: 2600, semilla: 9 }); bebe.scale.setScalar(.43); grupo.add(bebe);
  const joven = aullador(THREE, { pelo: 6000, semilla: 13 }); joven.scale.setScalar(.86); grupo.add(joven); colaPrensil(joven, 80);

  const toques = [['cria', bebe], ['adulto', joven], ['adulto', madre]];
  const zona = (x, y, z, r, id) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); grupo.add(m); return [id, m]; };
  const vientreZ = zona(0, .55, .55, .22, 'huevo'); toques.unshift(vientreZ, zona(-1.9, 0, .2, .35, 'cuidado'));
  let e = { i: 0, avance: 0 };
  const W = new THREE.Vector3();
  return {
    grupo, toques,
    luz: { sol: 0xffd9a0, fuerza: 2.8, dir: [-.4, .65, .65], cielo: 0xfff0d0, suelo: 0x33501c, hemi: 1, envI: .6, fondo: 0x2a4418, tinte: [1.04, 1, .95], exp: 1.04, entorno: { arriba: 0xffe8c0, abajo: 0x2c4418, luces: [[-6, 7, 6, 5, 5, 0xffd9a0, 3], [7, 3, -6, 4, 6, 0xfff0b0, 3]], fuerza: .8 } },
    camaras: { inicio: { pos: [.4, 1.3, 5.1], mira: [0, .65, 0], fov: 38, ampMax: 2 }, huevo: { pos: [.5, 1.05, 3.4], mira: [0, .68, .1], fov: 36 }, cria: { pos: [.45, 1.15, 2.9], mira: [0, .82, .1], fov: 36 }, adulto: { pos: [.4, 1.25, 4.6], mira: [0, .66, 0], fov: 38 }, cuidado: { pos: [-.5, 1.25, 3.5], mira: [0, .78, 0], fov: 38 } },
    tiempos: { huevo: .15, cria: .42, adulto: .9 }, visibles: { huevo: [0], cria: [1, 2], adulto: [3] },
    puntos: {
      huevo: () => [0, .55, .55], cria: () => e.i === 0 ? [.3, 1.35, .2] : bebe.getWorldPosition(W).add({ x: 0, y: .75, z: .15 }).toArray(),
      adulto: () => e.i === 3 ? [joven.position.x, 1.65, 0] : [madre.position.x - .15, 1.68, .1], cuidado: () => [-1.9, .15, .3]
    },
    suelo: () => -2,
    actualizar(val) {
      e = etapaDe('mono', val.tiempo); const a = e.avance;
      vientre.visible = latido.visible = vientreZ[1].visible = e.i === 0; vientre.scale.set(.7 + a * .4, .75 + a * .35, .6 + a * .55);
      bebe.visible = e.i === 1 || e.i === 2; joven.visible = e.i === 3;
      madre.position.set(e.i === 3 ? -.95 : 0, .06, 0); madre.rotation.y = [-.32, -.25, -1.15, .35][e.i];
      madre.userData.cab.rotation.set(0, [.15, .2, .85, .25][e.i], 0);
      if (e.i === 1) { bebe.position.set(-.08, .42, .39); bebe.rotation.set(.05, -.25, -.16); bebe.userData.cab.rotation.set(.12, .35, .18); bebe.scale.setScalar(.43 + a * .05); }
      if (e.i === 2) { bebe.position.set(.43, .82, -.06); bebe.rotation.set(.34, -.35, 0); bebe.userData.cab.rotation.set(-.15, .3, 0); bebe.scale.setScalar(.48 + a * .1); }
      if (e.i === 3) { joven.position.set(.95, .05, 0); joven.rotation.y = -.4; joven.userData.cab.rotation.set(0, -.25, 0); joven.scale.setScalar(.8 + a * .18); }
      this.camaras.cria = e.i === 2 ? { pos: [.9, 1.5, 3.4], mira: [.15, .95, 0], fov: 36 } : { pos: [.45, 1.15, 2.9], mira: [0, .82, .1], fov: 36 };
    },
    tocar: ray => buscarToque(ray, toques),
    tick(dt, t) {
      polv.userData.u.t.value = t;
      const r = 1 + Math.sin(t * 1.7) * .008; madre.scale.set(r, 1 + Math.sin(t * 1.7) * .004, r); latido.scale.setScalar(.4 + Math.max(0, Math.sin(t * 5)) ** 4 * .12);
      madre.userData.cab.rotation.z = Math.sin(t * .6) * .05; bebe.userData.cab.rotation.z = (e.i === 1 ? .18 : 0) + Math.sin(t * 1.1) * .08;
    }
  };
}
