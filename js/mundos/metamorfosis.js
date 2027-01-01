// Metamorfosis: la rana de ojos rojos sobre una charca y la mariposa morfo. Huevos, crías y embriones se ven agrandados.
// El cuerpo de la rana se transforma de verdad: la misma malla pasa de renacuajo a rana mientras crecen las patas y se acorta la cola.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, mallaSDF, smin, elip, caps, instancias, colorear, detallar, lienzo, organico } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { CICLOS, T_MIN, T_MAX, FIN_HUEVO, inicial, ajustar, atacar, puedeAtacar, estado as estadoModelo, etapa as etapaModelo, ritmo, vivos } from '../modelos/metamorfosis.js';

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const L = new THREE.DirectionalLight(0xfff2da, 2.4), H = new THREE.HemisphereLight(0xd4efff, 0x2a4018, .85);
  L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 28 }); L.shadow.bias = -.0004; L.shadow.normalBias = .025;
  L.position.set(6, 9, 4); escena.add(L, L.target, H);
  const borde = new THREE.DirectionalLight(0x8fd8ff, 1.2); borde.position.set(-6, 4, -6); escena.add(borde);
  escena.environment = esc.entorno({ arriba: 0xa8d8e8, abajo: 0x1c3a16, luces: [[5, 8, 5, 5, 5, 0xffffff, 3.6], [-6, 4, -5, 6, 3, 0xb8f0c0, 2], [3, 2, 7, 2, 4, 0xfff0d0, 1.2]], fuerza: .85 }); escena.environmentIntensity = .75;
  escena.background = new THREE.Color(0x0a2018); escena.fog = new THREE.Fog(0x14321f, 11, 26);
  esc.dof.uniforms.uAp.value = .24; esc.bloom.strength = .3; esc.bloom.threshold = 1.15; esc.fin.uniforms.uVin.value = .55; esc.fin.uniforms.uSat.value = 1.1;

  const m = inicial(), val = m;
  const camaras = { inicio: {}, huevo: {}, cria: {}, cambio: {}, adulto: {} };
  const D = { rana: dioramaRana(THREE), mariposa: dioramaMariposa(THREE) };
  for (const d of Object.values(D)) escena.add(d.grupo);
  const actual = () => D[m.animal];
  let previa = '';
  const vestir = () => { for (const k in D) D[k].grupo.visible = k === m.animal; };
  const aplicar = () => { const e = etapaModelo(m); actual().actualizar(m, e); const c = actual().camaras(e); for (const k in camaras) Object.assign(camaras[k], c[k]); return e; };
  vestir(); previa = aplicar().etapa;

  const MENSAJE = {
    huevo: 'Huevos envueltos en gelatina, en una hoja sobre el agua.', renacuajo: '¡Eclosionó! El renacuajo nada con la cola y respira con branquias.',
    'renacuajo con patas': '¡Le salen patas! Primero las de atrás y luego las de adelante. La cola se va acortando.', ranita: 'Ya es una ranita: casi sin cola, respira con pulmones y por la piel.', 'rana adulta': '¡Rana de ojos rojos adulta! Verde, ojos rojos y patas naranjas.',
    oruga: 'La oruga come hojas sin parar y crece mudando de piel.', 'crisálida': 'Dentro de la crisálida el cuerpo se reorganiza por completo.', mariposa: '¡Sale la mariposa morfo! Primero estira sus alas arrugadas.'
  };
  let avisoEscala = false, completado = new Set();
  function cambio(antesTxt) {
    const e = aplicar(), s = estadoModelo(m);
    if (e.etapa !== antesTxt) {
      audio.efecto(e.etapa === 'renacuajo' ? 'burbuja' : e.etapa.startsWith('ran') || e.etapa === 'mariposa' ? 'logro' : 'toque');
      avisar(MENSAJE[e.etapa] + (!avisoEscala ? ' (Huevos y crías se ven agrandados.)' : ''), 4); avisoEscala = true;
      esc.ir(camaras.inicio);
    }
    if (s.completo && !completado.has(m.animal)) { completado.add(m.animal); audio.efecto('logro'); avisar(`¡Completaste la metamorfosis de la ${CICLOS[m.animal].nombre.toLowerCase()}!`, 4); }
  }

  const punto = (id, n) => ({ id, n, p: () => actual().punto(id), cam: id });
  return {
    ambiente: 'bosque', valores: val, camaras,
    puntos: [punto('huevo', 'Huevo'), punto('cria', 'Cría'), punto('cambio', 'El gran cambio'), punto('adulto', 'Adulto')],
    get controles() {
      const rana = m.animal === 'rana';
      return [{ id: 'animal', t: 'o', n: 'Animal', op: [['rana', 'Rana'], ['mariposa', 'Mariposa']] }, { id: 'dias', t: 'r', n: 'Avance del ciclo de vida', min: 0, max: 1, paso: .01, pct: 1 },
        ...(puedeAtacar(m) ? [{ id: 'serpiente', t: 'b', n: 'Llega una serpiente', pri: 1 }] : []),
        { id: 'T', t: 'r', n: 'Temperatura', min: T_MIN, max: T_MAX, paso: 1, u: '°C', d: 0 },
        ...(rana ? [{ id: 'agua', t: 'r', n: 'Limpieza del agua', min: 0, max: 1, paso: .05, pct: 1 }] : []),
        { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 }];
    },
    poner(k, v) {
      const antes = etapaModelo(m).etapa;
      if (k === 'serpiente') {
        const r = atacar(m); if (!r) { avisar(m.animal !== 'rana' ? 'La serpiente solo sacude la puesta de la rana.' : m.ataque ? 'La serpiente ya pasó. Retrocede el ciclo o reinicia para repetirlo.' : 'Ya no hay huevos en la hoja.', 3); audio.efecto('error'); return; }
        aplicar(); actual().ataque(r); previa = etapaModelo(m).etapa; audio.efecto(r === 'escape' ? 'burbuja' : 'error'); setTimeout(() => audio.efecto('burbuja'), 1300);
        avisar(r === 'escape' ? '¡La serpiente! Los embriones casi listos rompen el huevo antes y caen a la charca.' : 'Los embriones son muy pequeños: todavía no pueden escapar y la serpiente se come muchos.', 5);
        Object.assign(camaras.inicio, actual().camaraAtaque); esc.ir(camaras.inicio); return true;
      }
      if (!ajustar(m, k, v)) return;
      if (k === 'animal') { vestir(); aplicar(); audio.efecto('toque'); esc.ir(camaras.inicio, true); esc.fin.uniforms.uFade.value = 0; return true; }
      if (k === 'reiniciar') { completado = new Set(); actual().reiniciar?.(); aplicar(); audio.efecto('toque'); esc.ir(camaras.inicio); refrescar(); return true; }
      if (k === 'dias' && !m.ataque) actual().reiniciar?.();
      cambio(antes); previa = etapaModelo(m).etapa;
      if (k === 'T') { audio.efecto('toque'); if (m.T > 30) avisar('Demasiado calor: el desarrollo ya no va más rápido y sobreviven menos.', 4); else if (m.T < 20) avisar('Con frío el desarrollo es muy lento.', 3); }
      if (k === 'agua') { audio.efecto('burbuja'); if (v < .35) avisar('Agua sucia: los renacuajos respiran peor y muchos no sobreviven.', 4); }
      return previa !== antes;
    },
    estado: () => estadoModelo(m),
    lecturas() {
      const s = estadoModelo(m);
      return [['Etapa', s.etapa], ['Edad aproximada', `${fmt(s.dias, 0)} días`], ['Respira con', s.respira], ['Siguen vivos (ilustrativo)', fmt(vivos(m) * 100, 0) + ' %'], ['Ritmo de desarrollo', '× ' + fmt(ritmo(m.T), 2)]];
    },
    grafica: {
      titulo: 'El ciclo de vida', get leyenda() { return CICLOS[m.animal].etapas.map((e, i) => [e[1], ['#f2d04a', '#6fc3ff', '#3fd0a0', '#9be040', '#ff6a4a'][i]]); },
      dibujar(g, w, h) {
        const E = CICLOS[m.animal].etapas, cx = w / 2, cy = h / 2, r = Math.min(w, h) * .38, e = etapaModelo(m), ang = a => -Math.PI / 2 + a * Math.PI * 2;
        g.lineWidth = r * .38; E.forEach((x, i) => { const fin = E[i + 1]?.[0] ?? 1; g.strokeStyle = ['#f2d04a', '#6fc3ff', '#3fd0a0', '#9be040', '#ff6a4a'][i]; g.globalAlpha = i === e.i ? 1 : .3; g.beginPath(); g.arc(cx, cy, r, ang(x[0]) + .02, ang(fin) - .02); g.stroke(); });
        g.globalAlpha = 1; const a = ang(m.adelantado && m.dias < FIN_HUEVO ? FIN_HUEVO : m.dias); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 0, 7); g.fill();
        g.font = '700 13px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.etapa, cx, cy - 7, r * 1.4); g.font = '12px Figtree,sans-serif'; g.fillText(`día ${fmt(estadoModelo(m).dias, 0)}`, cx, cy + 10);
      }
    },
    alIr(c) {
      if (c === 'inicio') return;
      const ok = { huevo: [0], cria: [1, 2], cambio: [2], adulto: m.animal === 'rana' ? [3, 4] : [3] }[c]; if (!ok || ok.includes(etapaModelo(m).i)) return;
      const E = CICLOS[m.animal].etapas, i = c === 'adulto' ? E.length - 1 : ok[0], fin = E[i + 1]?.[0] ?? 1;
      const antes = etapaModelo(m).etapa; ajustar(m, 'dias', c === 'huevo' ? mez(E[i][0], fin, .7) : c === 'adulto' ? .95 : mez(E[i][0], fin, .55)); actual().reiniciar?.(); aplicar(); previa = etapaModelo(m).etapa; if (previa !== antes) refrescar();
    },
    tocar(ray) { const id = actual().tocar(ray); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!actual().tocar(ray),
    foco: () => esc.orb.d,
    sueloCamara: () => .25,
    tick(dt, t) { actual().tick(dt, esc.quieto ? 0 : t, m); }
  };
}

// ═════════ Utilidades de modelado ═════════
function fab(THREE) {
  const malla = (geo, mat, padre, sombra = true) => { const x = new THREE.Mesh(geo, mat); x.castShadow = sombra; x.receiveShadow = true; padre?.add(x); return x; };
  /** Superficie paramétrica f(u,v) → [x,y,z,color?]. */
  const superficie = (nu, nv, f) => {
    const pos = [], col = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); if (p[3]) col.push(p[3].r, p[3].g, p[3].b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  /** Tubo de radio variable; color(v, ángulo) opcional. */
  const cola = (pts, radio, seg = 40, lados = 10, color = null) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), F = c.computeFrenetFrames(seg), q = new THREE.Vector3();
    return superficie(lados, seg, (u, v) => { const k = Math.min(seg, Math.round(v * seg)), r = radio(v), a = -u * Math.PI * 2; c.getPointAt(v, q); q.addScaledVector(F.normals[k], Math.cos(a) * r).addScaledVector(F.binormals[k], Math.sin(a) * r); return [q.x, q.y, q.z, color?.(v, a)]; });
  };
  const espejo = g => { const e = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); const I = e.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return e; };
  const zona = (padre, x, y, z, r, id) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); s.position.set(x, y, z); padre.add(s); return [id, s]; };
  const tocarLista = (ray, lista) => { let mejor = null, d = 1e9; for (const [id, o] of lista) { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (!v) continue; const h = ray.intersectObject(o, true)[0]; if (h && h.distance < d) { d = h.distance; mejor = id; } } return mejor; };
  return { malla, superficie, cola, espejo, zona, tocarLista, V: (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z) };
}
/** Hoja ovalada con textura y nervios, arqueada. `f` devuelve la altura de su superficie. */
function hoja(THREE, F, mapa, largo, ancho, { curva = .16, caida = .1, relieve = null } = {}) {
  const alto = (x, z) => { const u = lim(x / largo + .5, 0, 1), w = Math.max(.05, ancho * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, .75))), .8)), a = lim(z / w, -1, 1); return curva * a * a * w - caida * (u - .5) ** 2 * largo - .02 * Math.exp(-a * a * 300); };
  const g = F.superficie(48, 24, (u, v) => { const a = v * 2 - 1, w = ancho * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, .75))), .8) * (1 + .012 * Math.sin(u * 60) * Math.abs(a)); const x = (u - .5) * largo, z = a * w; return [x, alto(x, z) + .006 * Math.sin(u * 34 + Math.abs(a) * 11) * Math.abs(a), z]; });
  const mat = new THREE.MeshPhysicalMaterial({ map: mapa, bumpMap: relieve, bumpScale: 2, roughness: .55, clearcoat: .25, clearcoatRoughness: .35, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: .08 });
  const o = F.malla(g, mat); o.userData.alto = alto; return o;
}
const mapaHoja = (base, claro, vena, semilla = 12, relieve = false) => lienzo(1024, 512, (g, w, h) => {
  const R = azar(semilla), gr = g.createLinearGradient(0, 0, w, h * .6);
  if (relieve) { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); } else { gr.addColorStop(0, base); gr.addColorStop(.55, claro); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 5000; i++) { const t = R(); g.fillStyle = relieve ? `rgba(${t > .5 ? '255,255,255' : '0,0,0'},.12)` : t > .5 ? `rgba(210,255,120,${R() * .07})` : `rgba(0,40,0,${R() * .12})`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * R() * 16, 0, 7); g.fill(); }
  g.lineCap = 'round';
  const trazo = (ancho, f) => { g.lineWidth = ancho; g.strokeStyle = relieve ? '#ddd' : vena; g.beginPath(); f(); g.stroke(); };
  trazo(9, () => { g.moveTo(0, h / 2); g.quadraticCurveTo(w * .5, h / 2 + 6, w, h / 2); });
  for (let i = 1; i < 10; i++) for (const s of [-1, 1]) { const x = i * w / 10.5 + (s > 0 ? 30 : 0); trazo(4, () => { g.moveTo(x, h / 2); g.bezierCurveTo(x + 40, h / 2 + s * h * .14, x + 90, h / 2 + s * h * .28, x + 190, h / 2 + s * h * .46); }); for (let k = 1; k < 5; k++) { const px = x + k * 32, py = h / 2 + s * k * h * .07; trazo(1.3, () => { g.moveTo(px, py); g.quadraticCurveTo(px + 5, py + s * 30, px + 45, py + s * 42); }); } }
}, { color: !relieve });

// ═════════ Rana de ojos rojos en la charca ═════════
function dioramaRana(THREE) {
  const F = fab(THREE), { malla, V } = F, grupo = new THREE.Group(), R = azar(8), C = h => new THREE.Color(h);
  grupo.add(fondo(0x05201c, 0x1d5a30, 0x9ac76a, .8));
  const luciernagas = polvo(90, [10, 3.4, 6], 0xe8ff9a, .04, .75); luciernagas.position.y = .1; grupo.add(luciernagas);

  // ——— Fondo de la charca, juncos, nenúfares, vegetación lejana ———
  const barro = detallar(new THREE.MeshStandardMaterial({ color: 0x4a4326, roughness: 1 }), { escala: 1.6, color2: 0x1f2a14, relieve: .08 });
  const suelo = malla(new THREE.PlaneGeometry(34, 24, 40, 30).rotateX(-Math.PI / 2), barro, grupo, false); suelo.position.y = -1.25;
  const guij = instancias(new THREE.IcosahedronGeometry(.13, 2), new THREE.MeshStandardMaterial({ roughness: .7 }), 220, (i, x) => x.copy(matriz((R() - .5) * 11, -1.22, (R() - .5) * 8, R(), R() * 6, 0, .4 + R() * 1.5, .3 + R() * .7, .4 + R() * 1.3)), { sombra: false }); colorear(guij, (i, c) => c.setHSL(.08 + R() * .2, .3, .08 + R() * .14)); grupo.add(guij);
  const talloM = new THREE.MeshStandardMaterial({ color: 0x47862c, roughness: .55 });
  const alga = instancias(F.cola([[0, 0, 0], [.05, .35, .03], [-.04, .7, 0], [.06, 1, .04]], v => .025 * (1 - v) + .004, 14, 6), talloM, 70, (i, x) => { const a = R() * 6.28, r = 1.8 + R() * 3; x.copy(matriz(Math.cos(a) * r, -1.25, Math.sin(a) * r * .6 - .3, (R() - .5) * .4, R() * 6, (R() - .5) * .4, 1, .4 + R() * .6, 1)); }, { sombra: false }); grupo.add(alga);
  const juncos = instancias(F.cola([[0, 0, 0], [.03, .6, 0], [.14, 1.1, 0], [.34, 1.5, 0]], v => .04 * (1 - v) + .004, 20, 6), new THREE.MeshStandardMaterial({ color: 0x55952f, roughness: .5 }), 140, (i, x) => { const lado = i % 2 ? 1 : -1; x.copy(matriz(lado * (3.2 + R() * 2.8) + (i % 5 === 0 ? -lado * R() * 3 : 0), -.5, i % 5 === 0 ? -3.6 - R() : -2.8 + R() * 2.8, 0, R() * 6, (R() - .5) * .25, 1, .8 + R() * 1.3, 1)); }); grupo.add(juncos);
  const mapaLejos = mapaHoja('#1a4a20', '#3a7a26', 'rgba(150,200,100,.5)', 4);
  const lejos = instancias(hoja(THREE, F, mapaLejos, 2.4, .8).geometry, new THREE.MeshStandardMaterial({ map: mapaLejos, side: THREE.DoubleSide, roughness: .6, emissive: 0xffffff, emissiveMap: mapaLejos, emissiveIntensity: .1 }), 46, (i, x) => x.copy(matriz((R() - .5) * 17, .2 + R() * 4.4, -4.5 - R() * 3, .8 + R() * .8, R() * 6.28, (R() - .5), .5 + R() * .8)), { sombra: false }); grupo.add(lejos);
  const uA = { t: { value: 0 }, sp: { value: new THREE.Vector3(0, 0, 99) }, suc: { value: .2 } };
  const aguaM = new THREE.MeshPhysicalMaterial({ color: 0x155850, roughness: .2, transparent: true, opacity: .34, depthWrite: false, envMapIntensity: .45, specularIntensity: .3 });
  aguaM.onBeforeCompile = s => { s.uniforms.t = uA.t; s.uniforms.sp = uA.sp; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float t;uniform vec3 sp;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    {vec2 p=vW.xz;float r1=length(p-vec2(.4,1.1)),r2=length(p-vec2(-1.9,-.4));vec2 g=(p-vec2(.4,1.1))/max(r1,.01)*cos(r1*12.-t*2.6)*.035*exp(-r1*.7)+(p-vec2(-1.9,-.4))/max(r2,.01)*cos(r2*13.-t*2.)*.03*exp(-r2*.6);g+=vec2(sin(p.x*3.+p.y*1.7+t),sin(p.y*3.6-p.x*1.3+t*1.2))*.016;
    float rs=length(p-sp.xy),a=sp.z;if(a<4.)g+=(p-sp.xy)/max(rs,.01)*cos(rs*18.-a*11.)*.22*exp(-abs(rs-a*.55)*5.)*exp(-a);normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);}`); };
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(34, 24).rotateX(-Math.PI / 2), aguaM); agua.renderOrder = 3; grupo.add(agua);
  const mapaNen = lienzo(512, 512, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#79b83a'); gr.addColorStop(.85, '#347428'); gr.addColorStop(1, '#6a6a28'); g.fillStyle = gr; g.fillRect(0, 0, w, w); const Q = azar(3); for (let i = 0; i < 900; i++) { g.fillStyle = Q() > .5 ? `rgba(200,255,120,${Q() * .1})` : `rgba(20,40,0,${Q() * .2})`; g.beginPath(); g.arc(Q() * w, Q() * w, 2 + Q() * Q() * 14, 0, 7); g.fill(); } g.strokeStyle = 'rgba(200,235,140,.4)'; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; g.lineWidth = 3; g.beginPath(); g.moveTo(c, c); g.quadraticCurveTo(c + Math.cos(a + .1) * c * .6, c + Math.sin(a + .1) * c * .6, c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); } });
  const nenM = new THREE.MeshPhysicalMaterial({ map: mapaNen, color: 0xb8c8a8, roughness: .75, clearcoat: .08, side: THREE.DoubleSide });
  for (const [x, z, r, a] of [[-2.7, 1.1, .8, 1], [2.4, .3, .7, 3.6], [3.3, 1.9, .5, 5], [-1.9, -2, .7, 2], [1.4, -2.5, .95, .4], [-4.2, -.8, .6, 4]]) { const n = malla(new THREE.CircleGeometry(r, 48, .22, 6.283 - .44).rotateX(-Math.PI / 2), nenM, grupo); n.position.set(x, .012, z); n.rotation.y = a; }
  const balsa = malla(new THREE.CircleGeometry(.82, 64, .2, 5.9).rotateX(-Math.PI / 2), nenM, grupo); balsa.position.set(.15, .015, 1.05); balsa.rotation.y = 2.4;
  const petalo = F.superficie(10, 8, (u, v) => { const a = u * 2 - 1, w = .13 * Math.sin(Math.PI * (.06 + v * .92)); return [a * w, v * v * .3 + a * a * .04, v * .45]; });
  const flor = new THREE.Group(); flor.position.set(2.4, .03, .3); grupo.add(flor); for (let i = 0; i < 18; i++) { const p = malla(petalo, new THREE.MeshPhysicalMaterial({ color: i < 10 ? 0xf6b4d6 : 0xfff0f6, roughness: .4, side: THREE.DoubleSide, emissive: 0x5a2038, emissiveIntensity: .25 }), flor); p.rotation.set(i < 10 ? 0 : -.5, i * 2.4, 0, 'YXZ'); p.scale.setScalar(i < 10 ? 1 : .72); }
  malla(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x6a4a00 }), flor).position.y = .1;

  // ——— La hoja de la puesta, colgada de una rama sobre el agua ———
  const HY = 1.15;
  const hojaP = hoja(THREE, F, mapaHoja('#256320', '#4e9a2a', 'rgba(190,230,120,.55)', 12), 3, 1, { relieve: mapaHoja('', '', '', 12, true) }); hojaP.position.set(-.2, HY, -.05); hojaP.rotation.set(.14, .1, .03); grupo.add(hojaP); hojaP.updateMatrixWorld();
  const ramaM = detallar(new THREE.MeshStandardMaterial({ color: 0x6a4f30, roughness: .85 }), { escala: 4, estirar: [1, 4, 4], color2: 0x362616, relieve: .03 });
  malla(F.cola([[1.28, HY - .08, -.2], [2.1, HY + .22, -.55], [3.2, HY + .5, -1.1], [6.5, HY + .35, -2.4]], v => .035 + v * .08, 40, 10), ramaM, grupo);
  for (const [x, y, z, ry, s] of [[2.9, HY + .65, -1.2, .6, 1], [4, HY + .35, -1.8, -.9, 1.1], [2.2, HY + .45, -.9, 2.4, .7]]) { const h = hoja(THREE, F, mapaLejos, 2 * s, .65 * s); h.position.set(x, y, z); h.rotation.set(.45, ry, -.3); grupo.add(h); }
  /** Punto sobre la hoja en coordenadas del diorama. */
  const enHoja = (x, z, sube) => V(x, hojaP.userData.alto(x, z) + sube, z).applyMatrix4(hojaP.matrix);

  // ——— La puesta: gelatina, óvulos y embriones ———
  const puesta = new THREE.Group(); grupo.add(puesta);
  const pos = []; for (let i = 0; pos.length < 36 && i < 5000; i++) { const x = (R() - .5) * 1.15, z = (R() - .5) * .68; if ((x / .57) ** 2 + (z / .34) ** 2 > 1 || pos.some(q => Math.hypot(q.x0 - x, q.z0 - z) < .128)) continue; const p = enHoja(x + .05, z + .18, .08 + R() * .03 - (x * x + z * z) * .05); p.x0 = x; p.z0 = z; pos.push(p); }
  const N = pos.length;
  const gelM = organico(0xd8fff0, { opaco: .16, borde: 0xeafff6, fb: .38, rug: .04, capa: 1 });
  const geles = instancias(new THREE.SphereGeometry(.087, 24, 18), gelM, N, (i, x) => x.copy(matriz(pos[i].x, pos[i].y, pos[i].z)), { sombra: false, recibe: false }); geles.renderOrder = 4; puesta.add(geles);
  const verdeE = C(0xb9d84a), dorso = C(0x5f8a28);
  const ovulo = new THREE.SphereGeometry(.052, 20, 14); { const p = ovulo.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const c = verdeE.clone().lerp(dorso, suave(-.02, .04, p.getY(i))); col.push(c.r, c.g, c.b); } ovulo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const embrM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, clearcoat: .6, emissive: 0x1c2406 });
  const ovulos = instancias(ovulo, embrM, N, () => { }); ovulos.frustumCulled = false; puesta.add(ovulos);
  const embG = (() => {
    const cuerpo = new THREE.SphereGeometry(.032, 18, 14).scale(1.35, .95, 1);
    const trozos = [{ geo: cuerpo, m: matriz(.014, 0, 0), color: 0x93b83a }];
    const c = F.cola([[-.005, 0, 0], [-.045, 0, .012], [-.05, .004, .045], [-.012, .006, .062], [.018, .006, .052]], v => .018 * (1 - v) + .003, 20, 8); trozos.push({ geo: c, color: 0xc8d86a });
    for (const s of [-1, 1]) { trozos.push({ geo: new THREE.SphereGeometry(.0155, 12, 10), m: matriz(.035, .012, s * .024), color: 0xd89a28 }, { geo: new THREE.SphereGeometry(.0095, 10, 8), m: matriz(.041, .016, s * .032), color: 0x080604 }); }
    return unir(trozos);
  })();
  const embriones = instancias(embG, embrM, N, () => { }); embriones.frustumCulled = false; puesta.add(embriones);
  const orden = pos.map((_, i) => i).sort((a, b) => ruido(a * 7.3) - ruido(b * 7.3));

  // ——— Renacuajos y rana: la misma malla de cuerpo que cambia de forma ———
  const fRana = (x, y, z) => {
    let d = elip(x, y, z, -.15, -.005, 0, .35, .19, .235);
    d = smin(d, elip(x, y, z, .2, .055, 0, .26, .155, .255), .13);
    d = smin(d, elip(x, y, z, .38, .045, 0, .13, .085, .15), .09);
    for (const s of [-1, 1]) d = smin(d, Math.hypot(x - .27, y - .165, z - s * .15) - .095, .06);
    d = smin(d, elip(x, y, z, -.38, -.02, 0, .17, .1, .12), .08);
    return d;
  };
  const fRena = (x, y, z) => smin(elip(x, y, z, .09, .01, 0, .29, .2, .215), elip(x, y, z, -.22, 0, 0, .2, .085, .07), .1);
  const NU = 112, NV = 80, dirs = [], centro = V(0, .01, 0);
  const radio = (f, d) => { let a = 0, b = .9; for (let i = 0; i < 22; i++) { const q = (a + b) / 2; f(centro.x + d.x * q, centro.y + d.y * q, centro.z + d.z * q) < 0 ? a = q : b = q; } return a; };
  const rR = [], rT = [], cR = [], cT = [];
  const verde = C(0x2faf22), lima = C(0x8ee03a), crema = C(0xf6eecb), azul = C(0x1846d8), amar = C(0xffe23a), oliva = C(0x4e4a22), panza = C(0xd8cc98), oro = C(0xd8a83a);
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    // polos sobre el eje x; u da la vuelta alrededor
    const th = j / NV * Math.PI, ph = i / NU * Math.PI * 2, d = V(Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)); dirs.push(d);
    rR.push(radio(fRana, d)); rT.push(radio(fRena, d));
    { const r = rR.at(-1), x = d.x * r, y = d.y * r + .01, z = d.z * r, az = Math.abs(z);
      const c = verde.clone().lerp(lima, lim(suave(.0, .45, fbm(x * 7, y * 7, z * 7)) * .7 + suave(.1, .2, y) * .15, 0, 1));
      const alto = .028 - .05 * suave(.05, .25, x) + .012 * Math.sin(x * 12), bajo = -.085 - .02 * suave(0, .2, x);
      const fl = suave(.11, .17, az) * suave(alto + .012, alto - .012, y) * suave(bajo - .012, bajo + .012, y) * suave(.24, .14, x) * suave(-.46, -.38, x);
      if (fl > 0) { const raya = suave(.62, .84, Math.sin(x * 47 - y * 22 + fbm(x * 9, y * 9, z * 9) * 2)); c.lerp(azul.clone().lerp(amar, raya), fl); }
      c.lerp(amar, .75 * suave(.11, .17, az) * Math.exp(-(((y - alto - .014) / .009) ** 2)) * suave(.24, .14, x) * suave(-.46, -.38, x));
      c.lerp(crema, suave(bajo, bajo - .03, y));
      if (ruido(x * 48, y * 48, z * 48) > .72 && y > .07 && x < .15) c.lerp(crema, .65);
      if (x > .24) c.multiplyScalar(1 - .6 * Math.exp(-(((y - (.0 + (x - .24) * .1)) / .007) ** 2)));
      cR.push(c); }
    { const r = rT.at(-1), x = d.x * r, y = d.y * r + .01, z = d.z * r;
      const c = oliva.clone().multiplyScalar(1 + fbm(x * 14, y * 14, z * 14) * .7);
      c.lerp(panza, suave(.01, -.09, y)); const mota = ruido(x * 42, y * 42, z * 42); if (mota > .55) c.lerp(oro, suave(.55, .75, mota) * .8);
      if (ruido(x * 26 + 9, y * 26, z * 26) > .6 && y > 0) c.multiplyScalar(.45);
      cT.push(c); }
  }
  const pielM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .65, clearcoatRoughness: .22 });
  const granos = mat => { mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG;float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float bb=(vn(vG*62.)+.5*vn(vG*130.))*.0042;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bb)*r1+dFdy(bb)*r2));}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.07+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.));'); }; mat.customProgramCacheKey = () => 'piel-rana'; return mat; };
  granos(pielM);
  const cuerpoG = (() => { const g = new THREE.BufferGeometry(), I = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; I.push(a, c, b, b, c, d); } g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(dirs.length * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(dirs.length * 3), 3)); return g; })();
  /** Deforma el cuerpo: s = forma de rana (0 renacuajo, 1 rana); k = color de rana. */
  const formar = (g, s, k) => {
    const P = g.attributes.position, Col = g.attributes.color, c = C(0);
    for (let i = 0; i < dirs.length; i++) { const r = mez(rT[i], rR[i], s), d = dirs[i]; P.setXYZ(i, d.x * r, d.y * r + .01, d.z * r); c.copy(cT[i]).lerp(cR[i], k); Col.setXYZ(i, c.r, c.g, c.b); }
    P.needsUpdate = Col.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    // suaviza la costura y los polos
    const Nn = g.attributes.normal, n = V(), q = V();
    for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU; n.fromBufferAttribute(Nn, a).add(q.fromBufferAttribute(Nn, b)).normalize(); Nn.setXYZ(a, n.x, n.y, n.z); Nn.setXYZ(b, n.x, n.y, n.z); }
    for (let i = 0; i <= NU; i++) { Nn.setXYZ(i, 1, 0, 0); Nn.setXYZ(NV * (NU + 1) + i, -1, 0, 0); }
  };

  // Patas: una malla por pata, con muslo, pierna, pie y dedos con ventosas
  const naranja = C(0xff7a10);
  const pata = (huesos, dedos, color, min, max) => {
    const f = (x, y, z) => { let d = 9; huesos.forEach(([a, b, r1, r2]) => d = smin(d, caps(x, y, z, a, b, r1, r2), .03)); for (const [a, b] of dedos) { d = smin(d, caps(x, y, z, a, b, .017, .012), .018); d = smin(d, elip(x, y, z, b[0], b[1], b[2], .032, .018, .032), .012); } return d; };
    return mallaSDF(f, min, max, .0085, color);
  };
  const dist = (p, a, b) => caps(p[0], p[1], p[2], a, b, 0);
  const abanico = (base, ang, n, largo, sep = .48) => Array.from({ length: n }, (_, i) => { const a = ang + (i - (n - 1) / 2) * sep, l = largo * (1 - .12 * Math.abs(i - (n - 1) / 2)); return [base, [base[0] + Math.cos(a) * l, base[1] - .012, base[2] + Math.sin(a) * l]]; });
  // trasera: cadera en el origen, lado z+
  const H0 = [0, 0, 0], RO = [.25, -.02, .2], TO = [-.07, -.11, .22], PI = [.1, -.185, .29];
  const pataT = pata([[H0, RO, .095, .062], [RO, TO, .062, .038], [TO, PI, .036, .028]], abanico(PI, .45, 5, .15, .44), (x, y, z, nx, ny, nz) => {
    const p = [x, y, z], dm = dist(p, H0, RO) - .078, dp = dist(p, RO, TO) - .05, dr = Math.min(dist(p, TO, PI) - .03, Math.hypot(x - PI[0], y - PI[1], z - PI[2]) - .11);
    let c = verde.clone().lerp(lima, suave(0, .5, fbm(x * 9, y * 9, z * 9)) * .6);
    if (dm < dp && dm < dr) { const interior = suave(.1, -.5, ny * .8 + nz * .2 - .25); c.lerp(azul, interior); }
    if (dr < dm && dr < dp) c.copy(naranja); else if (dp < dm) { c.lerp(azul, suave(.0, -.6, nz) * .8); c.lerp(naranja, suave(.4, 1, dist(p, RO, TO) < .1 ? (.25 - x) / .32 : 0) * .35); }
    return c.lerp(crema, suave(-.65, -1, ny) * .5);
  }, [-.17, -.24, -.12], [.36, .13, .5]);
  // delantera: hombro en el origen
  const CO = [-.04, -.1, .13], MU = [.09, -.17, .13];
  const pataD = pata([[H0, CO, .066, .044], [CO, MU, .045, .03]], abanico(MU, .3, 4, .13, .52), (x, y, z, nx, ny) => { const p = [x, y, z], mano = suave(.35, .9, ((x - CO[0]) * (MU[0] - CO[0]) + (y - CO[1]) * (MU[1] - CO[1])) / .0218); let c = verde.clone().lerp(lima, suave(0, .5, fbm(x * 9, y * 9, z * 9)) * .6); c.lerp(naranja, Math.max(mano, suave(.07, .05, Math.hypot(x - MU[0], z - MU[2])))); return c.lerp(crema, suave(-.65, -1, ny) * .4); }, [-.15, -.24, -.09], [.28, .08, .31]);
  const pataM = granos(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .65, clearcoatRoughness: .2 }));
  const pataTI = F.espejo(pataT), pataDI = F.espejo(pataD);

  // Cola con aleta transparente
  const colaMus = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, clearcoat: .7 }), aletaM = new THREE.MeshPhysicalMaterial({ color: 0xcfc27a, roughness: .2, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, emissive: 0x3a3208 });
  const NC = 26, geoMus = () => F.superficie(12, NC, (u, v) => [0, 0, 0, oliva.clone().multiplyScalar(1 + fbm(v * 20, u * 8) * .7).lerp(oro, ruido(v * 40, u * 30) > .55 ? .6 : 0)]), geoAleta = () => F.superficie(NC, 6, () => [0, 0, 0]);
  const moldearCola = (mus, ale, largo, t, fase, amp) => {
    const onda = v => Math.sin(t * 9 + fase - v * 5.5) * v * v * amp;
    const P = mus.attributes.position;
    for (let j = 0; j <= NC; j++) { const v = j / NC, r = .072 * Math.pow(1 - v, .9) + .004; for (let i = 0; i <= 12; i++) { const a = -i / 12 * 6.2832; P.setXYZ(j * 13 + i, -v * largo, Math.sin(a) * r * 1.15, onda(v) - Math.cos(a) * r * .75); } }
    const Q = ale.attributes.position;
    for (let j = 0; j <= 6; j++) { const a = j / 3 - 1; for (let i = 0; i <= NC; i++) { const v = i / NC, w = .135 * Math.sin(Math.PI * (.2 + v * .78)) * Math.min(1, largo * 2.2); Q.setXYZ(j * (NC + 1) + i, -v * largo - .01 * Math.abs(a), a * w, onda(v)); } }
    P.needsUpdate = Q.needsUpdate = true; mus.computeVertexNormals(); ale.computeVertexNormals(); mus.computeBoundingSphere(); ale.computeBoundingSphere();
  };

  const negro = new THREE.MeshPhysicalMaterial({ color: 0x040202, roughness: .02, clearcoat: 1 }), blanco = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ojos = (padre) => [-1, 1].map(s => {
    const o = new THREE.Group(); padre.add(o);
    const iris = new THREE.MeshPhysicalMaterial({ color: 0x9a7420, roughness: .03, clearcoat: 1, envMapIntensity: 1.4 });
    malla(new THREE.SphereGeometry(1, 36, 28), iris, o);
    const pup = malla(new THREE.SphereGeometry(1, 24, 18), negro, o, false);
    malla(new THREE.SphereGeometry(.11, 10, 8), blanco, o, false).position.set(.75, .45, -.28 * s + .3 * s);
    const aro = malla(new THREE.TorusGeometry(.93, .11, 12, 48), new THREE.MeshPhysicalMaterial({ color: 0x9be040, roughness: .3, clearcoat: .8 }), o); aro.rotation.y = Math.PI / 2; aro.position.x = .3;
    return { o, iris, pup, aro, s };
  });
  const rojo = C(0xff1a08), ambar = C(0x9a7420);
  /** Crea un animal completo; s, k etc. lo transforman. */
  const animal = (geoC) => {
    const g = new THREE.Group(); const cuerpo = malla(geoC, pielM, g);
    const E = ojos(g);
    const patas = [];
    for (const s of [-1, 1]) {
      const t = new THREE.Group(); t.position.set(-.26, -.04, s * .15); g.add(t); malla(s > 0 ? pataT : pataTI, pataM, t);
      const d = new THREE.Group(); d.position.set(.16, -.06, s * .19); g.add(d); malla(s > 0 ? pataD : pataDI, pataM, d);
      patas.push({ t, d, s });
    }
    const narices = [-1, 1].map(s => malla(new THREE.SphereGeometry(.01, 10, 8), negro, g, false));
    const colaG = new THREE.Group(); g.add(colaG); const mus = geoMus(), ale = geoAleta(); malla(mus, colaMus, colaG); const al = malla(ale, aletaM, colaG, false); al.renderOrder = 2;
    g.userData = { cuerpo, E, patas, narices, colaG, mus, ale, largo: .6 };
    return g;
  };
  const ojoChico = new THREE.SphereGeometry(1, 10, 8);
  /** Coloca ojos, patas y cola según los parámetros del desarrollo. */
  const vestir = (g, { s, k, tras, del, largo }) => {
    const u = g.userData, q = V();
    for (const { o, iris, pup, aro, s: l } of u.E) {
      o.position.set(mez(.2, .285, s), mez(.06, .19, s), l * mez(.168, .165, s));
      const dir = q.set(mez(.45, .62, s), mez(.12, .2, s), l * mez(1, .72, s)).normalize(); o.quaternion.setFromUnitVectors(V(1, 0, 0), dir);
      const r = mez(.064, .103, s); o.scale.setScalar(r);
      pup.position.set(.86, 0, 0); pup.scale.set(.2, mez(.42, .74, s), mez(.42, .14, s));
      iris.color.copy(ambar).lerp(rojo, suave(.45, 1, k)); iris.emissive.copy(rojo).multiplyScalar(.28 * suave(.6, 1, k));
      aro.visible = k > .4; aro.scale.setScalar(suave(.4, .9, k)); aro.material.color.copy(oliva).lerp(lima, k);
    }
    for (const { t, d, s: l } of u.patas) { t.position.set(mez(-.05, -.26, suave(.1, .8, s)), mez(-.09, -.04, s), l * mez(.12, .15, s)); d.position.set(.16, mez(-.1, -.06, s), l * mez(.14, .19, s)); t.visible = tras > .02; t.scale.setScalar(Math.max(.01, tras)); d.visible = del > .02; d.scale.setScalar(Math.max(.01, del)); }
    u.narices.forEach((n, i) => { const l = i ? 1 : -1; n.position.set(mez(.375, .495, s), mez(.06, .075, s), l * .045); });
    u.colaG.visible = largo > .02; u.largo = largo; u.colaG.position.set(mez(-.36, -.47, s), mez(0, -.04, s), 0);
    u.colaG.scale.setScalar(mez(1, .8, s));
  };
  const heroe = animal(cuerpoG); grupo.add(heroe);
  // los compañeros usan una versión ligera del mismo cuerpo de renacuajo (uno de cada cuatro vértices)
  const geoChico = (() => { const pos = [], col = [], I = [], n = 28, q = 20; for (let j = 0; j <= q; j++) for (let i = 0; i <= n; i++) { const k = j * NV / q * (NU + 1) + i * NU / n, d = dirs[k], r = rT[k]; pos.push(d.x * r, d.y * r + .01, d.z * r); col.push(cT[k].r, cT[k].g, cT[k].b); } for (let j = 0; j < q; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const chicos = Array.from({ length: 12 }, (_, i) => { const g = animal(geoChico); vestir(g, { s: 0, k: 0, tras: 0, del: 0, largo: .62 }); g.traverse(x => { x.castShadow = false; if (x.geometry?.parameters?.radius === 1) x.geometry = ojoChico; }); for (const { t, d } of g.userData.patas) { g.remove(t, d); } g.userData.patas = []; g.userData.narices.forEach(x => x.visible = false); for (const { o, aro } of g.userData.E) o.remove(aro); moldearCola(g.userData.mus, g.userData.ale, .62, i * .4, i, .14); grupo.add(g); g.userData.o = [(R() - .5) * 2.8 + .2, -.34 - R() * .45, .7 + (R() - .5) * 2, .25 + R() * .5, (R() - .5) * 1.6 || 1, R() * 7, .2 + R() * .13]; return g; });

  // Los que saltan de la hoja cuando llega la serpiente
  const miniG = unir([{ geo: new THREE.SphereGeometry(.05, 16, 12).scale(1.35, .9, 1), color: 0x8a9a3a }, { geo: F.cola([[-.05, 0, 0], [-.13, 0, .025], [-.2, 0, -.01]], v => .022 * (1 - v) + .002, 12, 8), color: 0xb9c060 }, { geo: new THREE.SphereGeometry(.018, 8, 6), m: matriz(.04, .025, .038), color: 0x1a1004 }, { geo: new THREE.SphereGeometry(.018, 8, 6), m: matriz(.04, .025, -.038), color: 0x1a1004 }]);
  const saltan = instancias(miniG, embrM, N, () => { }, { sombra: false }); saltan.frustumCulled = false; grupo.add(saltan);

  // ——— Serpiente (culebra de ojos de gato) ———
  const serp = new THREE.Group(); grupo.add(serp);
  const meta = enHoja(.72, .02, .2), camino = [[4.6, HY + .85, -1.5], [3.2, HY + .64, -1.02], [2.25, HY + .38, -.58], [1.62, HY + .25, -.28], [meta.x + .28, meta.y + .22, meta.z - .02], [meta.x, meta.y + .05, meta.z + .02]];
  const curvaS = new THREE.CatmullRomCurve3(camino.map(p => V(...p)));
  const piel1 = C(0xd9a45a), piel2 = C(0x4a2410);
  const sg = F.cola(camino, v => mez(.035, .072, suave(0, .35, v)) * (1 - .25 * suave(.86, .96, v)), 160, 14, (v, a) => { const mancha = suave(.25, .6, Math.sin(v * 95 + Math.sin(a) * 1.5) * .8 + Math.cos(a) * .2); return piel1.clone().lerp(piel2, mancha * suave(-.5, .3, Math.sin(a) + .3)).multiplyScalar(1 + ruido(v * 300, a * 8) * .25); });
  const serpM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .7 }); malla(sg, serpM, serp);
  const cab = new THREE.Group(); serp.add(cab);
  const cg = mallaSDF((x, y, z) => smin(elip(x, y, z, 0, 0, 0, .14, .07, .1), elip(x, y, z, .1, -.008, 0, .09, .045, .062), .04), [-.18, -.1, -.12], [.22, .1, .12], .008, (x, y) => piel1.clone().lerp(piel2, suave(.015, .06, y) * .7).lerp(C(0xf2dfae), suave(-.01, -.04, y)));
  malla(cg, serpM, cab);
  for (const s of [-1, 1]) { malla(new THREE.SphereGeometry(.035, 18, 12), new THREE.MeshPhysicalMaterial({ color: 0xffb41a, roughness: .04, clearcoat: 1, emissive: 0x4a2a00 }), cab).position.set(.06, .03, s * .068); malla(new THREE.SphereGeometry(.035, 12, 10), negro, cab, false).position.set(.067, .032, s * .093); cab.children.at(-1).scale.set(.22, .8, .35); }
  const lengua = malla(F.cola([[.18, -.015, 0], [.25, -.02, 0], [.3, -.015, .025]], v => .006 * (1 - v * .6), 8, 6), new THREE.MeshStandardMaterial({ color: 0xc02048, emissive: 0x500818 }), cab, false);
  const lengua2 = malla(F.cola([[.25, -.02, 0], [.3, -.015, -.025]], () => .003, 4, 5), lengua.material, lengua, false);
  const ponerSerp = u => { serp.visible = u > .01; if (!serp.visible) return; sg.setDrawRange(0, Math.floor(160 * lim(u, 0, 1)) * 14 * 6); const p = curvaS.getPointAt(lim(u, 0, 1)), d = curvaS.getTangentAt(lim(u, 0, 1)); cab.position.copy(p); cab.quaternion.setFromUnitVectors(V(1, 0, 0), d); };
  ponerSerp(0);

  let e = { i: 0, p: 0, etapa: 'huevo' }, m = null, P = { s: 0, k: 0, tras: 0, del: 0, largo: .6 }, tam = 1, firma = '', atk = null, splash = 99;
  const toques = [['huevo', puesta], ['cria', heroe], ...chicos.slice(0, 5).map(c => ['cria', c])];
  const ESC_P = () => { const p = e.p;
    if (e.i <= 1) return { s: 0, k: 0, tras: e.i === 1 ? .34 * suave(.75, 1, p) : 0, del: 0, largo: .62, tam: .6 + .3 * (e.i === 1 ? p : 0) };
    if (e.i === 2) return { s: .72 * suave(0, 1, p), k: .75 * suave(.1, 1, p), tras: .34 + .66 * suave(0, .6, p), del: .95 * suave(.25, .85, p), largo: mez(.62, .36, p), tam: .92 };
    if (e.i === 3) return { s: .72 + .28 * suave(0, 1, p), k: .75 + .2 * p, tras: 1, del: .95 + .05 * p, largo: .36 * (1 - suave(0, .85, p)), tam: .92 - .08 * p };
    return { s: 1, k: 1, tras: 1, del: 1, largo: 0, tam: .95 + .22 * suave(0, .7, p) };
  };
  const hoja0 = enHoja(.12, .1, 0);

  /** Reparte huevos, embriones y los que ya saltaron, según el desarrollo y la serpiente. */
  function pintarPuesta(t) {
    const p = e.i === 0 ? e.p : 1, atq = m.ataque, reloj = atk ? atk.t : 99, visibles = e.i === 0 || atq !== '';
    puesta.visible = visibles && (e.i === 0 || (m.adelantado && reloj < 30));
    // los primeros de `orden` son los que se comió si los atacó de pequeños; de los demás, 8 de cada 10 escapan si ya estaban listos
    const fuera = new Set(), nComidos = m.mordidos ? Math.round(N * .65) : 0, nFuera = nComidos + (atq === 'listo' ? Math.round((N - nComidos) * .8) : 0);
    orden.slice(0, atq === 'listo' ? N : nComidos).forEach((i, j) => { if ((atq === 'listo' && j < nComidos) || reloj > 1.35 + (j - (atq === 'listo' ? nComidos : 0)) * .04) fuera.add(i); });
    for (let i = 0; i < N; i++) {
      const q = pos[i], roto = fuera.has(i) && atq !== '', comido = roto && (atq === 'joven' || orden.indexOf(i) < nComidos || orden.indexOf(i) >= nFuera), giro = i * 2.4 + Math.sin(i) * 2;
      const tiembla = (atk && reloj > .9 && reloj < 3 ? .012 : (p > .6 && Math.sin(t * 3 + i * 5) > .9 ? .004 : 0));
      const dx = Math.sin(t * 45 + i) * tiembla, vacio = .01;
      geles.setMatrixAt(i, matriz(q.x + dx, q.y - (roto ? .045 : 0), q.z, 0, 0, 0, comido ? vacio : 1, roto ? (comido ? vacio : .45) : 1, comido ? vacio : 1));
      const temprano = p < .34;
      ovulos.setMatrixAt(i, matriz(q.x + dx, q.y, q.z, ruido(i) * .5, giro, 0, !roto && temprano ? .8 + p : vacio));
      const k = .78 + suave(.3, 1, p) * .9;
      embriones.setMatrixAt(i, matriz(q.x + dx, q.y, q.z, 0, giro + (p > .6 ? Math.sin(t * .8 + i) * .25 : 0), 0, !roto && !temprano ? k : vacio));
      // el renacuajo que cae
      const j = orden.indexOf(i);
      if (atq === 'listo' && roto && !comido && m.adelantado) {
        const a = reloj - (1.35 + (j - nComidos) * .04), caida = .62, h = q.y, fx = q.x + (ruido(i * 3.1) * .9), fz = q.z + .35 + Math.abs(ruido(i * 5.7)) * .9;
        if (a < caida) { const u = a / caida; saltan.setMatrixAt(i, matriz(mez(q.x, fx, u), h * (1 - u * u) + .35 * Math.sin(Math.PI * u) * (1 - u), mez(q.z, fz, u), 0, giro + u * 5, -u * 2.2, 1.15)); }
        else { const b = Math.min(a - caida, 60), r = .16 + .18 * Math.abs(ruido(i)), w = 1.3 + (i % 5) * .22, ang = giro + t * w; saltan.setMatrixAt(i, matriz(fx + Math.cos(ang) * r - Math.cos(giro) * r, -.1 - .22 * Math.abs(ruido(i * 1.7)) * Math.min(1, b), fz + Math.sin(ang) * r - Math.sin(giro) * r, 0, -ang - Math.PI / 2 + Math.sin(t * 14 + i) * .3, 0, 1.15)); }
      } else saltan.setMatrixAt(i, matriz(0, -99, 0));
    }
    saltan.visible = atq === 'listo' && m.adelantado;
    for (const im of [geles, ovulos, embriones, saltan]) { im.instanceMatrix.needsUpdate = true; im.boundingSphere = null; }
  }

  function colocar(t) {
    const h = heroe, u = h.userData;
    heroe.visible = e.i > 0 && !(atk && atk.t < 2.4 && m.adelantado);
    if (!heroe.visible) return;
    if (e.i === 1) {
      const a = t * .55, x = .12 + Math.sin(a) * .16, z = 1.02 + Math.sin(a * 2) * .07;
      h.position.set(x, -.06 + Math.sin(t * 1.3) * .015, z); h.rotation.set(0, -.35 + Math.cos(a) * .4, .06 + Math.sin(t * 1.1) * .05);
    } else if (e.i === 2 || e.i === 3) {
      // trepa al nenúfar: así se ven las patas nuevas y la cola
      const sube = e.i === 2 ? suave(0, .7, e.p) : 1;
      h.position.set(.14, mez(.17, .245, sube) * tam + Math.sin(t * 2.4) * .004, 1.03); h.rotation.set(0, e.i === 2 ? -.5 : mez(-.5, -.3, e.p), mez(.04, .16, sube));
    } else { h.position.set(hoja0.x, hoja0.y + .235 * tam + Math.sin(t * 2.6) * .004, hoja0.z); h.rotation.set(0, -.2, .17 + Math.sin(t * .5) * .015); }
    h.scale.setScalar(tam);
    const nadando = e.i === 1;
    if (u.colaG.visible) moldearCola(u.mus, u.ale, u.largo, nadando ? t : t * .15, 0, nadando ? .17 : .04);
  }

  return {
    grupo,
    camaraAtaque: { pos: [1.1, HY + 1.15, 3.9], mira: [.35, HY - .35, .35], fov: 42 },
    ataque() { atk = { t: 0 }; firma = ''; },
    reiniciar() { atk = null; ponerSerp(0); hojaP.rotation.x = .14; uA.sp.value.z = 99; },
    camaras(e) {
      const H = { pos: [-.15, HY + 1.35, 2.35], mira: [-.17, HY + .04, .2], fov: 36 };
      const cria = { pos: [.75, 1.75, 2.9], mira: [.08, -.06, 1.03], fov: 32 }, cambio = { pos: [1, 1.55, 3], mira: [-.02, .08, 1.03], fov: 32 };
      const ranita = { pos: [1.45, 1.05, 2.95], mira: [.1, .2, 1.03], fov: 32 }, adulto = { pos: [1.35, HY + .85, 2.65], mira: [hoja0.x + .02, HY + .27, hoja0.z], fov: 35 };
      const inicio = [{ pos: [.1, HY + 1.6, 3.7], mira: [-.1, HY - .15, .2], fov: 40 }, cria, cambio, ranita, adulto][e.i];
      return { inicio, huevo: H, cria, cambio, adulto: e.i === 3 ? ranita : adulto };
    },
    // el rótulo de una etapa que aún no existe espera en su lugar: al tocarlo, el tiempo salta hasta ella
    punto(id) {
      const h = heroe.position, sobre = (dx, dy) => [h.x + dx, h.y + dy, h.z];
      if (id === 'huevo') return [pos[0].x - .15, pos[0].y + .2, .3];
      if (id === 'cria') return e.i === 1 ? sobre(-.25, .26) : [-.75, .08, 1.35];
      if (id === 'cambio') return e.i === 2 ? sobre(.25, .32) : [.95, .08, 1.35];
      return e.i >= 3 ? sobre(.05, .42 * tam) : [-1.35, HY + .2, .05];
    },
    actualizar(estadoM, et) {
      m = estadoM; e = et; const p = ESC_P(); tam = p.tam; P = p;
      const clave = `${p.s.toFixed(3)}|${p.k.toFixed(3)}`;
      if (clave !== firma && e.i > 0) { firma = clave; formar(cuerpoG, p.s, p.k); }
      vestir(heroe, p);
      balsa.visible = e.i === 2 || e.i === 3;
      chicos.forEach((c, i) => c.visible = e.i === 1 && !m.adelantado || (e.i === 1 && i > 6) || (e.i === 2 && i > 7));
      if (m.ataque === '') atk = null; else if (!atk) atk = { t: 99 };
      if (!atk) ponerSerp(0);
      aguaM.color.set(0x155850).lerp(C(0x6a5a1c), 1 - suave(.05, .75, m.agua)); aguaM.opacity = mez(.62, .3, suave(.05, .75, m.agua));
      pintarPuesta(0); colocar(0);
    },
    tocar: ray => F.tocarLista(ray, e.i >= 2 ? [['huevo', puesta], [e.i === 2 ? 'cambio' : 'adulto', heroe]] : toques),
    tick(dt, t) {
      uA.t.value = t; luciernagas.userData.u.t.value = t * .7;
      if (atk) {
        atk.t += dt; const a = atk.t;
        ponerSerp(a < 1.25 ? suave(0, 1.25, a) : a < 3.4 ? 1 - .04 * Math.abs(Math.sin(a * 6)) : 1 - suave(3.4, 5.2, a));
        lengua.visible = Math.sin(a * 18) > -.2;
        hojaP.rotation.x = .14 + (a > 1.1 && a < 2.6 ? Math.sin(a * 30) * .035 * (2.6 - a) : 0);
        if (m.adelantado) uA.sp.value.set(.1, .9, a > 2 ? a - 2 : 99);
        if (a > 5.4 && a < 40 && m.adelantado && !atk.fin) { atk.fin = true; }
      } else uA.sp.value.z = 99;
      for (let i = 0; i < chicos.length; i++) { const g = chicos[i]; if (!g.visible) continue; const [x, y, z, r, w, f, k] = g.userData.o, a = t * w * .6 + f; g.position.set(x + Math.cos(a) * r, y + Math.sin(a * 2.1) * .03, z + Math.sin(a) * r * .6); g.rotation.y = Math.atan2(-Math.cos(a) * .6 * Math.sign(w), -Math.sin(a) * Math.sign(w)); g.scale.setScalar(k * (e.i === 1 ? .8 + .5 * e.p : 1.2)); if (i < 2) moldearCola(g.userData.mus, g.userData.ale, .62, t, i * 3, .16); else { g.userData.colaG.rotation.y = Math.sin(t * 9 + i * 2) * .35; } }
      pintarPuesta(t); colocar(t);
    }
  };
}

// ═════════ Mariposa morfo ═════════
function alasMorfo(THREE) {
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
      if (arriba) { gr.addColorStop(0, '#08246e'); gr.addColorStop(.2, '#0a62d8'); gr.addColorStop(.48, '#1fb2ff'); gr.addColorStop(.68, '#0d64ea'); gr.addColorStop(.84, '#071e55'); gr.addColorStop(1, '#03060f'); } else { gr.addColorStop(0, '#2e1c10'); gr.addColorStop(.5, '#74502f'); gr.addColorStop(1, '#3a2616'); }
      g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 3800; i++) { g.fillStyle = arriba ? `rgba(160,230,255,${R() * .13})` : `rgba(${R() > .5 ? '220,190,140' : '20,10,4'},${R() * .22})`; g.fillRect(R() * W, R() * Hh, 2, 4 + R() * 7); }
      const raiz = px(pts === ante ? .06 : -.12, 0);
      for (let i = 1; i < pts.length - 1; i++) { g.strokeStyle = arriba ? 'rgba(2,14,55,.55)' : 'rgba(25,14,6,.6)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(...raiz); g.quadraticCurveTo(...px(pts[i][0] * .5 + .04, pts[i][1] * .45), ...px(...pts[i])); g.stroke(); }
      if (arriba) {
        g.lineJoin = 'round'; trazo(g, pts); g.strokeStyle = '#04060c'; g.lineWidth = 70; g.stroke();
        g.fillStyle = '#eef6ff'; for (let i = 2; i < pts.length - 2; i++) { const [x, z] = pts[i], [x2, z2] = pts[i + 1]; for (const k of [.2, .65]) { const [u, v] = px(mez(x, x2, k) * .94, mez(z, z2, k) * .945); g.beginPath(); g.arc(u, v, 6, 0, 7); g.fill(); } }
      } else {
        for (const [x, z, r] of pts === ante ? [[.32, .86, 38], [.14, .72, 24], [.44, 1.07, 22]] : [[-.28, .7, 50], [-.5, .68, 36], [-.65, .55, 40], [-.4, .3, 20]]) { const [u, v] = px(x, z); for (const [k, c] of [[1.35, '#1c1008'], [1.12, '#d9b15c'], [.86, '#2a1508'], [.4, '#0c0604']]) { g.fillStyle = c; g.beginPath(); g.arc(u, v, r * k, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(u - r * .14, v - r * .14, r * .1, 0, 7); g.fill(); }
        trazo(g, pts); g.strokeStyle = '#24170c'; g.lineWidth = 34; g.stroke();
      }
      g.restore();
    }
  });
  const forma = pts => { const s = new THREE.Shape(), n = pts.length; s.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; s.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); let g = new THREE.ShapeGeometry(s, 8); g = subdividir(THREE, subdividir(THREE, g)); const P = g.attributes.position, U = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i), [u, v] = px(x, z); U.push(u / W, 1 - v / Hh); P.setXYZ(i, x, .02 * z * z, z); } g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
  return { geos: [forma(ante), forma(post)], arriba: pintar(true), abajo: pintar(false) };
}
/** Parte cada triángulo en cuatro (para poder arrugar las alas). */
function subdividir(THREE, g) {
  const P = Array.from(g.attributes.position.array), I = g.index.array, mapa = new Map(), out = [];
  const medio = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let i = mapa.get(k); if (i === undefined) { i = P.length / 3; P.push((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2); mapa.set(k, i); } return i; };
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], ab = medio(a, b), bc = medio(b, c), ca = medio(c, a); out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); n.setIndex(out); return n;
}

function dioramaMariposa(THREE) {
  const F = fab(THREE), { malla, V } = F, grupo = new THREE.Group(), R = azar(5), C = h => new THREE.Color(h);
  grupo.add(fondo(0x0d2a18, 0x3f7a2c, 0xe0d478, .85));
  const polv = polvo(160, [9, 5, 6], 0xfff2bb, .035, .5); polv.position.y = -1; grupo.add(polv);
  const verdeB = mapaHoja('#1c4a1c', '#3a7a22', 'rgba(160,200,100,.55)', 7);
  // hoja principal con mordiscos de la oruga
  const MB = lienzo(1024, 512, () => { }); const base = mapaHoja('#2c681f', '#63a42e', 'rgba(205,235,140,.6)', 12);
  let mordido = -1;
  const morder = n => { if (n === mordido) return; mordido = n; const { g } = MB.userData; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1024, 512); g.drawImage(base.userData.c, 0, 0); const Q = azar(9);
    const bocados = [[.79, .92], [.83, .88], [.745, .9], [.86, .8], [.8, .82], [.9, .72], [.71, .95], [.16, .9], [.2, .93], [.13, .84], [.76, .78], [.66, .96]];
    for (let i = 0; i < n; i++) { const [u, v] = bocados[i % bocados.length]; g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#8a7a2a'; g.beginPath(); g.arc(u * 1024, v * 512, 52, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let k = 0; k < 7; k++) g.arc(u * 1024 + (Q() - .5) * 50, v * 512 + (Q() - .5) * 40, 20 + Q() * 20, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over'; MB.needsUpdate = true; };
  morder(0);
  const principal = hoja(THREE, F, MB, 4.4, 1.35, { curva: .17, caida: .11 }); principal.material.alphaTest = .5; principal.material.emissiveMap = MB; principal.rotation.set(.05, .06, 0); grupo.add(principal); principal.updateMatrixWorld();
  const sobre = (x, z) => V(x, principal.userData.alto(x, z), z).applyMatrix4(principal.matrix).y;
  const ramaMat = detallar(new THREE.MeshStandardMaterial({ color: 0x6a5032, roughness: .85 }), { escala: 4, estirar: [1, 4, 4], color2: 0x362616, relieve: .03 });
  malla(F.cola([[-5, 1.75, -.9], [-2.2, 2.35, -.25], [0, 2.2, 0], [2, 2.55, -.2], [5, 2.4, -1]], v => .1 - v * .03, 60, 10), ramaMat, grupo);
  malla(F.cola([[-5, .5, -1.3], [-3, -.25, -.4], [-2.05, -.2, 0]], v => .09 - v * .05, 30, 8), ramaMat, grupo);
  for (const [x, y, z, rz, ry, s] of [[-2.7, 2.3, -.7, .5, 2.6, .5], [2.6, 2.45, -.6, -.4, .5, .55], [-1.6, 2.4, -.6, .3, 1.9, .35], [3.7, 2.2, -1, -.6, -.4, .6], [-3.9, .5, -1.6, .2, 2.4, .65], [3.3, -.6, -1.6, -.2, -.5, .75], [-3.2, -.9, -1, .4, 3.6, .6], [.8, -1.2, -2, 0, 1.4, .8], [4.2, 1, -2.6, -.5, .2, .8]]) { const h = hoja(THREE, F, verdeB, 4.4 * s, 1.4 * s); h.position.set(x, y, z); h.rotation.set(.5, ry, rz); grupo.add(h); }
  const lejos = instancias(hoja(THREE, F, verdeB, 2.4, .8).geometry, new THREE.MeshStandardMaterial({ map: verdeB, side: THREE.DoubleSide, roughness: .6, emissive: 0xffffff, emissiveMap: verdeB, emissiveIntensity: .15 }), 40, (i, x) => x.copy(matriz((R() - .5) * 18, -2 + R() * 7, -4.5 - R() * 3, .8 + R() * .8, R() * 6.28, (R() - .5), .5 + R() * .8)), { sombra: false }); grupo.add(lejos);

  // ——— Huevo: cúpula verde con aro rojizo ———
  const huevo = new THREE.Group(); huevo.position.set(0, sobre(0, .28) + .18, .28); grupo.add(huevo);
  const domoG = new THREE.SphereGeometry(.22, 64, 48); huevo.scale.setScalar(1.35); { const p = domoG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .018 * Math.cos(a * 20) * (1 - Math.abs(y) / .22); p.setXYZ(i, x * k, y * .82, z * k); } domoG.computeVertexNormals(); }
  malla(domoG, organico(0xc8f0a0, { opaco: .42, borde: 0xeaffd0, fb: .5, rug: .08, capa: 1 }), huevo, false);
  const yema = malla(new THREE.SphereGeometry(.115, 28, 20), new THREE.MeshStandardMaterial({ color: 0x9ac84a, roughness: .5, emissive: 0x2a4a10 }), huevo);
  const orugita = new THREE.Group(); huevo.add(orugita); malla(F.cola([[-.06, -.02, .02], [0, .03, .07], [.07, .01, .01], [.01, -.03, -.06]], v => .035 * (1 - .4 * v), 24, 10), new THREE.MeshStandardMaterial({ color: 0x8c3018, emissive: 0x2a0a02 }), orugita);
  for (const [r, y] of [[.17, .07], [.12, .125]]) { const a = malla(new THREE.TorusGeometry(r, .011, 10, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc8401a, emissive: 0x801800 }), huevo, false); a.position.y = y; }

  // ——— Oruga ———
  const oruga = new THREE.Group(); grupo.add(oruga); const segs = [];
  const rojo = C(0x9a3014), lima = C(0xd2ea3a), osc = C(0x3d1a10), crema = C(0xf4e6a8);
  const pielO = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .5 });
  const peloG = new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, .5, 0), peloM = new THREE.MeshStandardMaterial({ roughness: .7, emissive: 0x2a1004 });
  for (let i = 0; i < 12; i++) {
    const cab = i === 11, r = cab ? .165 : .14 + .045 * Math.sin(Math.PI * i / 11);
    const g = new THREE.SphereGeometry(r, 32, 24), P = g.attributes.position, col = [];
    for (let k = 0; k < P.count; k++) { const x = P.getX(k) / r, y = P.getY(k) / r, z = P.getZ(k) / r, c = cab ? osc.clone().lerp(rojo, .6) : rojo.clone().lerp(osc, suave(.3, .9, Math.abs(x)));
      if (!cab) { const rombo = Math.abs(x) * .8 + Math.abs(z) * .75; if (y > .4 && rombo < .75 && [2, 3, 5, 6, 8].includes(i)) c.copy(lima); if (Math.abs(y - .02) < .09) c.lerp(crema, .85); if (y < -.5) c.copy(osc); } col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const s = new THREE.Group(); malla(g, pielO, s);
    const nP = cab ? 90 : 64, pel = new THREE.InstancedMesh(peloG, peloM, nP), q = new THREE.Quaternion(), d = V(), Q = azar(20 + i), cc = C(0);
    for (let k = 0; k < nP; k++) { let nx, ny, nz; do { nx = Q() * 2 - 1; ny = Q() * 2 - 1; nz = Q() * 2 - 1; } while (nx * nx + ny * ny + nz * nz > 1 || ny < -.05 || Math.abs(nx) > .55 || nx * nx + ny * ny + nz * nz < .1); d.set(nx, ny + .15, nz).normalize(); q.setFromUnitVectors(V(0, 1, 0), d); const largo = (cab ? .09 : .11 + (i % 3 === 2 ? .06 : 0)) * (.6 + Q() * .7); pel.setMatrixAt(k, new THREE.Matrix4().compose(d.clone().multiplyScalar(r * .9), q, V(.006, largo, .006))); pel.setColorAt(k, cc.set(i % 3 === 2 ? 0xfff0d0 : 0xc84018).multiplyScalar(.8 + Q() * .5)); }
    s.add(pel);
    if (cab) { for (const z of [-1, 1]) { malla(new THREE.SphereGeometry(.032, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0x080404, roughness: .03, clearcoat: 1 }), s).position.set(.145, .03, z * .075); malla(new THREE.SphereGeometry(.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), s, false).position.set(.172, .048, z * .068); malla(F.cola([[.04, .12, z * .07], [.1, .28, z * .13], [.18, .34, z * .17]], v => .018 - v * .01, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a1c0c }), s); } }
    else if (i % 2) for (const z of [-1, 1]) malla(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0x2a120a }), s).position.set(0, -r * .85, z * r * .6);
    oruga.add(s); segs.push(s);
  }

  // ——— Crisálida ———
  const cris = new THREE.Group(); cris.position.set(-.05, 2.11, .02); grupo.add(cris);
  const perfil = [[.004, -1.04], [.09, -.99], [.19, -.86], [.27, -.68], [.29, -.52], [.25, -.38], [.2, -.3], [.22, -.22], [.15, -.12], [.035, -.08], [.018, 0]].map(q => new THREE.Vector2(...q));
  const jadeG = new THREE.LatheGeometry(perfil, 48);
  const jade = new THREE.MeshPhysicalMaterial({ color: 0x66c26a, roughness: .14, clearcoat: 1, emissive: 0x17461f, emissiveIntensity: .5, transparent: true, side: THREE.DoubleSide });
  const mitades = [0, 1].map(k => { const g = new THREE.LatheGeometry(perfil, 28, k * Math.PI - Math.PI / 2, Math.PI); const piv = new THREE.Group(); piv.position.y = -.1; const o = malla(g, jade, piv); o.position.y = .1; cris.add(piv); return piv; });
  const oroC = new THREE.MeshStandardMaterial({ color: 0xffd45a, metalness: 1, roughness: .18, emissive: 0x7a5a08 });
  const oros = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; const o = malla(new THREE.SphereGeometry(.017, 10, 8), oroC, cris); o.position.set(Math.cos(a) * .255, -.375 + Math.sin(a * 2) * .015, Math.sin(a) * .255); oros.push(o); }
  malla(new THREE.CylinderGeometry(.018, .03, .14, 10), ramaMat, cris).position.y = .03;
  // alas plegadas que se ven por dentro
  const A = alasMorfo(THREE);
  const dentro = new THREE.Group(); cris.add(dentro);
  for (const s of [-1, 1]) { const o = malla(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshStandardMaterial({ color: 0x0a2a6a, roughness: .4, emissive: 0x0a1c50, transparent: true }), dentro, false); o.scale.set(.06, .34, .17); o.position.set(s * .07, -.6, .03); o.rotation.z = s * .08; }
  const tronco = malla(new THREE.CapsuleGeometry(.07, .45, 6, 14), new THREE.MeshStandardMaterial({ color: 0x1a0e0a }), dentro, false); tronco.position.y = -.55;

  // ——— Mariposa adulta ———
  const adulta = new THREE.Group(); grupo.add(adulta);
  const matArr = new THREE.MeshPhysicalMaterial({ map: A.arriba, emissive: 0xffffff, emissiveMap: A.arriba, emissiveIntensity: .5, roughness: .26, metalness: .25, iridescence: .75, iridescenceIOR: 1.6, alphaTest: .5 });
  const matAb = new THREE.MeshStandardMaterial({ map: A.abajo, roughness: .7, emissive: 0xffffff, emissiveMap: A.abajo, emissiveIntensity: .18, alphaTest: .5 });
  const planos = [];
  const alas = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0, .04, s * .05); adulta.add(g);
    for (const [k, geo] of A.geos.entries()) for (const [mat, dy] of [[matArr, .004], [matAb, -.004]]) { const gg = geo.clone(); const mm = mat.clone(); mm.side = mat === matArr ? THREE.BackSide : THREE.FrontSide; /* three ya invierte las caras del ala reflejada */ const o = malla(gg, mm, g); o.scale.z = s; o.position.y = dy + (k ? 0 : .006); planos.push({ gg, base: geo.attributes.position.array, o }); }
    return g; });
  const cuerpoMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: .75 });
  const cuerpoG = mallaSDF((x, y, z) => smin(smin(elip(x, y, z, .06, 0, 0, .2, .1, .095), Math.hypot(x - .31, y - .02, z) - .085, .04), caps(x, y, z, [-.08, -.02, 0], [-.62, -.08, 0], .085, .035), .04), [-.7, -.18, -.14], [.43, .15, .14], .016, (x, y, z) => C(0x2a1a12).lerp(C(0x7a5434), suave(.2, .8, fbm(x * 30, y * 30, z * 30) + .5) * .6).multiplyScalar(x < -.1 && Math.sin(x * 60) > .6 ? .5 : 1));
  malla(cuerpoG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), adulta);
  for (const s of [-1, 1]) {
    malla(new THREE.SphereGeometry(.052, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x2a0e06, roughness: .05, clearcoat: 1 }), adulta).position.set(.36, .04, s * .062);
    malla(new THREE.SphereGeometry(.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), adulta, false).position.set(.385, .075, s * .088);
    malla(F.cola([[.36, .08, s * .03], [.6, .34, s * .14], [.85, .45, s * .26]], v => v > .86 ? .022 : .008, 24, 8), cuerpoMat, adulta);
    for (const [x, dx] of [[.18, .22], [.04, -.02], [-.1, -.26]]) malla(F.cola([[x, -.06, s * .06], [x + dx * .5, -.14, s * .22], [x + dx, -.34, s * .28]], v => .016 - v * .007, 10, 6), cuerpoMat, adulta);
  }
  let arrugaP = -1;
  const arrugar = w => { if (Math.abs(w - arrugaP) < .008 && w !== 1) return; if (w === 1 && arrugaP === 1) return; arrugaP = w;
    for (const { gg, base } of planos) { const P = gg.attributes.position; for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], k = mez(.38, 1, w), r = (1 - w); P.setXYZ(i, x * k + ruido(x * 5, z * 5) * .035 * r, y + (ruido(x * 5, z * 5, 3) * .09 + Math.sin(z * 22) * .028) * r * Math.min(1, z * 3), z * mez(.28, 1, w)); } P.needsUpdate = true; gg.computeVertexNormals(); gg.computeBoundingSphere(); } };

  const toques = [['huevo', huevo], ['cria', oruga], ['cambio', cris], ['adulto', adulta]];
  let e = { i: 0, p: 0 }, sX = 1;
  const posHuevo = [0, sobre(0, .28) + .18, .28];
  return {
    grupo,
    camaraAtaque: {},
    ataque() { }, reiniciar() { },
    camaras(e) {
      const huevoC = { pos: [.45, posHuevo[1] + .7, 1.75], mira: [0, posHuevo[1] + .02, .28], fov: 34 };
      const cria = { pos: [.7, 1.6, 3.5], mira: [.05, .22, .25], fov: 37 };
      const cambio = { pos: [.6, 1.85, 3.2], mira: [-.04, 1.55, 0], fov: 36 };
      const adulto = { pos: [.5, 2.9, 4.1], mira: [0, 1.2, .3], fov: 40 };
      const salir = { pos: [1.3, 1.6, 3.9], mira: [0, 1.25, .2], fov: 37 };
      const inicio = [{ pos: [.55, 1.35, 2.5], mira: [0, posHuevo[1] + .05, .25], fov: 38 }, cria, cambio, e.p < .45 ? salir : adulto][e.i];
      return { inicio, huevo: huevoC, cria, cambio: e.i === 3 ? salir : cambio, adulto: e.p < .45 ? salir : adulto };
    },
    punto: id => id === 'huevo' ? [0, posHuevo[1] + .3, .28] : id === 'cria' ? (e.i === 1 ? [segs[11].position.x, segs[11].position.y + .34, segs[11].position.z] : [1.3, sobre(1.3, .2) + .15, .2]) : id === 'cambio' ? [-.05, 1.62, .35] : e.i === 3 ? [adulta.position.x, adulta.position.y + .55, adulta.position.z] : [1.25, 1.75, .3],
    actualizar(_, et) {
      e = et; const a = e.p;
      huevo.visible = e.i === 0; yema.scale.setScalar(a < .65 ? .7 + a * .6 : 1.1 - (a - .65) * 2.4); yema.material.color.setHSL(.23 - a * .16, .6, .46 - a * .2); orugita.visible = a > .55; orugita.scale.setScalar(.7 + suave(.55, 1, a) * .8);
      oruga.visible = e.i === 1; cris.visible = e.i >= 2; adulta.visible = e.i === 3;
      sX = .42 + a * .75; morder(e.i === 0 ? 0 : e.i === 1 ? Math.round(a * 12) : 12);
      const abierta = e.i === 3 ? suave(0, .09, a) : 0;
      mitades.forEach((g, k) => { g.rotation.z = (k ? 1 : -1) * abierta * .42; g.position.x = (k ? 1 : -1) * abierta * .04; });
      const oscura = e.i === 2 ? suave(.72, .98, a) : e.i === 3 ? 1 : 0;
      jade.color.setHSL(.34, .5, mez(.58, .35, oscura)).lerp(C(0x9ac8b0), e.i === 3 ? .7 : 0); jade.opacity = e.i === 3 ? .4 : mez(1, .42, oscura); jade.depthWrite = jade.opacity > .9; jade.emissiveIntensity = .5 * (1 - oscura * .7);
      oros.forEach(o => o.visible = e.i === 2);
      dentro.visible = e.i === 2; dentro.traverse(o => { if (o.material?.transparent) o.material.opacity = suave(.6, .9, a); });
      this.tick(0, 0);
    },
    tocar: ray => F.tocarLista(ray, toques),
    tick(dt, t) {
      polv.userData.u.t.value = t;
      if (huevo.visible) { yema.rotation.y = t * .3; orugita.rotation.y = Math.sin(t * 1.2) * 1.2; }
      if (oruga.visible) {
        segs.forEach((g, i) => { const fase = t * 2.4 - i * .65, onda = Math.max(0, Math.sin(fase)) ** 2, x = (i - 5.5) * .2 * sX + Math.sin(fase) * .022 * sX + .12, z = .34 + Math.sin(i * .35 + .4) * .1 * sX; g.position.set(x, sobre(x, z) + (.17 + onda * .07) * sX, z); g.scale.setScalar(sX); g.rotation.set(0, -Math.cos(i * .35 + .4) * .17 + (i === 11 ? -.4 + Math.sin(t * 1.2) * .15 : 0), Math.cos(fase) * .12); });
      }
      if (cris.visible) cris.rotation.z = Math.sin(t * 1.4) * (e.i === 2 && e.p > .9 ? .07 * (1 + Math.sin(t * 11) * .5) : .025);
      if (adulta.visible) {
        const p = e.p, expandir = suave(.08, .42, p), vuelo = suave(.45, .65, p);
        arrugar(expandir < .995 ? expandir : 1);
        const salir = suave(0, .12, p);
        // colgada de la crisálida y luego volando en un óvalo
        const vx = Math.sin(t * .55) * .7, vy = 1.35 + Math.sin(t * 1.1) * .2, vz = .65 + Math.cos(t * .55) * .25;
        adulta.position.set(mez(-.05, vx, vuelo), mez(mez(1.55, 1.08, salir), vy, vuelo), mez(mez(0, .3, salir), vz, vuelo));
        adulta.scale.setScalar(mez(.7, .92, suave(0, .3, p)));
        // recién salida: cabeza arriba y alas colgando; después vuela mostrando el azul
        const q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
        const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35, .25 * Math.sin(t * .55), -.28 * Math.sin(t * .55 + .6))).multiply(q1);
        adulta.quaternion.copy(q1).slerp(q2, vuelo);
        const aleteo = mez(-.25 + Math.sin(t * 1.6) * .22 * expandir, .1 + Math.sin(t * 5.2) * .52, vuelo);
        alas.forEach((g, i) => g.rotation.x = (i ? -1 : 1) * aleteo);
        adulta.position.y += Math.cos(t * 5.2) * .025 * vuelo;
      }
    }
  };
}
