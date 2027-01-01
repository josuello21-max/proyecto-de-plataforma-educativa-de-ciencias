// Química del carbono: moléculas orgánicas con geometría real, hidrógenos que se reacomodan al cambiar el enlace y nubes π.
import { lim, mez, fmt, suave, lienzo, rotulo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import { molecula, motivo, PRESETS, ETIQUETAS } from '../modelos/carbono.js';

const RADIO = { C: .4, H: .27, O: .42 }, COLOR = { C: 0x2c333d, H: 0xf2f5f7, O: 0xe2332c };
const HIB = { sp3: 'sp³', sp2: 'sp²', sp: 'sp' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), CEN = V(0, 2.1, 0);
  escena.background = new THREE.Color(0x04100f); escena.add(fondo(0x030b0c, 0x0c3032, 0x2c2410, .95));
  escena.environment = esc.entorno({ arriba: 0x74a0a8, abajo: 0x1d1810, luces: [[-7, 8, 6, 5, 4, 0xfff0d8, 11], [9, 3, -2, 2, 9, 0x6fe0e0, 7], [2, -3, 8, 8, 1.5, 0xffffff, 1.5], [0, 6, -9, 9, 2, 0xffc27a, 4]], fuerza: .6 });
  const L = new THREE.DirectionalLight(0xffedd2, 2.9); L.position.set(-6, 10, 7); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); L.shadow.bias = -.0005; L.shadow.normalBias = .08;
  const L2 = new THREE.DirectionalLight(0x6fd8e0, 1.3); L2.position.set(8, 3, -6); escena.add(L, L2, new THREE.HemisphereLight(0xaee0e0, 0x2a1e10, .45));
  esc.bloom.strength = .32; esc.bloom.threshold = 1.3; esc.fin.uniforms.uVin.value = .65; esc.dof.uniforms.uAp.value = .22;

  // ——— Pedestal, placa y termómetro ———
  const laton = new THREE.MeshStandardMaterial({ color: 0xc99d57, metalness: 1, roughness: .28 }), turq = new THREE.MeshStandardMaterial({ color: 0x3fd0c8, emissive: 0x1f9a94, emissiveIntensity: .9, roughness: .3 });
  const disco = new THREE.Mesh(torno([[0, -.3], [5.6, -.3], [5.75, -.15], [5.6, 0], [0, 0]], 6 * 16), new THREE.MeshPhysicalMaterial({ color: 0x0a1618, roughness: .16, metalness: .4, clearcoat: 1 })); disco.position.y = -1.6; disco.receiveShadow = true; escena.add(disco);
  for (const [r, g, y, m] of [[5.7, .05, -1.74, laton], [5, .016, -1.593, turq], [2.6, .01, -1.593, laton]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, g, 10, 160), m); t.rotation.x = Math.PI / 2; t.position.y = y; escena.add(t); }
  // rótulo con el ancho justo de su texto: los largos ya no salen apretados
  const ancho = (txt, { tam, fondo, color }) => { const g0 = document.createElement('canvas').getContext('2d'); g0.font = '700 62px Figtree,sans-serif'; const w = Math.ceil(g0.measureText(txt).width) + 60;
    const t = lienzo(w, 128, g => { g.fillStyle = fondo; g.beginPath(); g.roundRect(4, 22, w - 8, 84, 40); g.fill(); g.font = '700 62px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, w / 2, 67); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * w / 128, tam, 1); return s; };
  const tp = lienzo(1024, 260, () => { }), placa = new THREE.Group(); placa.position.set(0, -.78, 4.3); placa.rotation.x = -.42; escena.add(placa);
  const marco = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, .12), laton); marco.castShadow = true;
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(5.06, 1.285), new THREE.MeshBasicMaterial({ map: tp })); cara.position.z = .062; placa.add(marco, cara);
  function grabar(M) {
    const { g, c } = tp.userData, w = c.width, h = c.height, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#12353a'); gr.addColorStop(1, '#061719'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(110,230,220,.55)'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = (s, y, f, col) => { g.font = f; g.fillStyle = col; g.fillText(s, w / 2, y, w - 60); };
    t(M.nombre, 76, '800 78px Figtree,sans-serif', '#f4fbfa'); const corta = M.corta.length > 28 ? M.corta.replace(/(?:–CH₂){3,}/, x => `–(CH₂)${'₀₁₂₃₄₅₆₇₈₉'[x.length / 4]}`) : M.corta;
    t(M.corta === M.formula ? M.formula : `${M.formula}   ·   ${corta}`, 158, '700 50px Figtree,sans-serif', '#ffd98a'); t(M.familia, 220, '500 36px Figtree,sans-serif', '#8fdcd4'); tp.needsUpdate = true;
  }
  const termo = new THREE.Group(); termo.position.set(6.1, -.55, .4); escena.add(termo);
  const HT = 4.4, yT = t => lim((t + 200) / 500, 0, 1) * HT + .35;
  const tubo = new THREE.Mesh(torno([[0, 0], [.17, 0], [.17, HT + .55], [0, HT + .72]], 32), vidrio(0xeafcff, .08)); const bulbo = new THREE.Mesh(new THREE.SphereGeometry(.33, 32, 24), vidrio(0xeafcff, .1));
  const liqM = new THREE.MeshPhysicalMaterial({ color: 0xe4402e, roughness: .2, clearcoat: 1, emissive: 0xc02a18, emissiveIntensity: .35 });
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 20).translate(0, .5, 0), liqM), gota = new THREE.Mesh(new THREE.SphereGeometry(.23, 24, 18), liqM); termo.add(tubo, bulbo, liq, gota);
  const atras = new THREE.Mesh(new THREE.BoxGeometry(1.25, HT + 1.5, .1), new THREE.MeshPhysicalMaterial({ color: 0x0b2023, roughness: .35, clearcoat: 1 })); atras.position.set(.28, HT / 2 + .2, -.3); atras.castShadow = true; termo.add(atras);
  for (let t = -200; t <= 300; t += 50) { const m = new THREE.Mesh(new THREE.BoxGeometry(t % 100 ? .1 : .2, .018, .02), laton); m.position.set(.3, yT(t), -.22); termo.add(m); if (t % 100 === 0) { const s = rotulo(`${t}`.replace('-', '−'), { tam: .42, color: '#e4fbf8' }); s.position.set(.64, yT(t), -.15); termo.add(s); } }
  const tit = rotulo('°C', { tam: .42, color: '#ffd98a' }); tit.position.set(.62, HT + .72, -.15); termo.add(tit);
  let rotT = null, nivel = yT(-161.5);
  function rotularTermo(M) {
    if (rotT) { termo.remove(rotT); rotT.material.map.dispose(); rotT.material.dispose(); }
    rotT = ancho(M.Teb !== null ? `${fmt(M.Teb, 1)} °C` : M.clave === 'glucosa' ? 'no hierve' : 'sin dato', { tam: .72, fondo: 'rgba(8,30,34,.95)', color: '#ffb8a8' }); rotT.position.set(.1, HT + 1.35, 0); termo.add(rotT);
  }

  // ——— Molécula ———
  const mol = new THREE.Group(); mol.position.copy(CEN); escena.add(mol);
  const esfera = new THREE.SphereGeometry(1, 40, 28), cil = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
  const esmalte = Object.fromEntries(Object.entries(COLOR).map(([k, c]) => [k, new THREE.MeshPhysicalMaterial({ color: c, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, metalness: k === 'C' ? .35 : .05, emissive: c, emissiveIntensity: k === 'O' ? .06 : .015 })]));
  // borde iluminado: recorta cada átomo contra el fondo y da volumen al carbono oscuro
  for (const m of Object.values(esmalte)) m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=diffuseColor.rgb*fr*.45+vec3(.2,.75,.72)*fr*fr*.2;}'); };
  const palo = new THREE.MeshPhysicalMaterial({ color: 0xd6e6e8, roughness: .08, metalness: .25, clearcoat: 1, envMapIntensity: 1.5 }), luzLinea = new THREE.MeshStandardMaterial({ color: 0xbdf7f0, emissive: 0x3fd0c8, emissiveIntensity: .9, roughness: .3 });
  const uN = { uA: { value: 0 }, uT: { value: 0 } };
  const nube = color => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uN, c: { value: new THREE.Color(color) } }, vertexShader: 'uniform float uT;varying vec3 n,w;void main(){vec3 p=position*(1.+.025*sin(uT*2.2+position.y*5.+position.x*4.));n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(p,1.);w=m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float uA;uniform vec3 c;varying vec3 n,w;void main(){vec3 N=normalize(n),v=normalize(-w);float f=pow(max(1.-abs(dot(N,v)),0.),1.8),h=pow(max(dot(N,normalize(vec3(-.4,.7,.6))),0.),24.);gl_FragColor=vec4(c*(.8+f)+h*.7,(.13+f*.55+h*.2)*uA);}' });
  const piA = nube(0x46e0d0), piB = nube(0xb58cff);
  const atomos = new Map(), grupoE = new THREE.Group(), grupoP = new THREE.Group(), grupoA = new THREE.Group(); mol.add(grupoE, grupoP, grupoA);
  let enlaces = [], M = null, spec = { ...PRESETS.metano }, tm = 9, escala = 2, escMeta = 2, ref = { c: null, i: null, j: null, b: null }, rots = [], torus = null, vl = 0, centro = V(), avisoPi = false, piGeos = [];
  const val = { molecula: 'metano', enlace: 1, grupo: 'ninguno', vista: 'esferas' }, visitadas = new Set();

  function referencia() {
    const A = M.atomos, E = M.enlaces, nb = i => E.filter(e => e[0] === i || e[1] === i).map(e => e[0] === i ? e[1] : e[0]);
    const Cs = A.map((a, i) => a.e === 'C' ? i : -1).filter(i => i >= 0), multi = E.find(e => e[2] > 1);
    let c = multi ? (A[multi[0]].e === 'C' ? multi[0] : multi[1]) : Cs.slice().sort((p, q) => nb(q).filter(k => A[k].e !== 'H').length - nb(p).filter(k => A[k].e !== 'H').length)[0];
    if (M.clave === 'benceno') c = Cs[1];
    const v = nb(c).sort((p, q) => (A[p].e === 'H') - (A[q].e === 'H')), b = multi ?? E.find(e => (e[0] === c || e[1] === c) && A[e[0]].e !== 'H' && A[e[1]].e !== 'H') ?? E.find(e => e[0] === c || e[1] === c);
    ref = { c: A[c].id, i: A[v[0]].id, j: A[v[1]].id, b: [A[b[0]].id, A[b[1]].id] };
  }
  function armar() {
    const antes = M, nueva = molecula(spec); M = nueva; tm = 0;
    const A = M.atomos, c = A.reduce((s, a) => s.add(V(...a.p)), V()).divideScalar(A.length); centro = c;
    const P = A.map(a => V(...a.p).sub(c));
    const hx = Math.max(...P.map(p => Math.hypot(p.x, p.z * .5))) + .45, hy = Math.max(...P.map(p => Math.hypot(p.y, p.z * .35))) + .45; escMeta = Math.min(2.7, 5 / hx, 2.7 / hy);
    // átomos persistentes: los que siguen se deslizan, los nuevos brotan de su vecino y los que sobran se van
    const vivos = new Set();
    A.forEach((a, i) => {
      vivos.add(a.id); let o = atomos.get(a.id);
      if (o && o.e !== a.e) { mol.remove(o.m); o = null; }
      if (!o) { const m = new THREE.Mesh(esfera, esmalte[a.e]); m.castShadow = true; mol.add(m); const e = M.enlaces.find(x => x[0] === i || x[1] === i), v = e && atomos.get(A[e[0] === i ? e[1] : e[0]].id); o = { m, e: a.e, k: antes ? 0 : 1 }; m.position.copy(v ? v.m.position : P[i]); atomos.set(a.id, o); }
      o.muere = false; o.de = o.m.position.clone(); o.a = P[i]; o.hC = a.e === 'H' && M.enlaces.some(x => (x[0] === i && A[x[1]].e === 'C') || (x[1] === i && A[x[0]].e === 'C'));
    });
    for (const [id, o] of atomos) if (!vivos.has(id) && !o.muere) { o.muere = true; o.de = o.m.position.clone(); o.a = o.de.clone().multiplyScalar(1.35).add(V(0, 1, .6)); }
    grupoE.clear(); enlaces = M.enlaces.map(([i, j, n]) => {
      const ms = Array.from({ length: n }, () => { const m = new THREE.Mesh(cil, palo); m.castShadow = true; grupoE.add(m); return m; });
      return { a: atomos.get(A[i].id), b: atomos.get(A[j].id), n, ms };
    });
    // nubes π por encima y por debajo de cada enlace múltiple
    grupoP.clear(); piGeos.forEach(g => g.dispose()); piGeos = []; torus = null;
    const lobulo = (p, q, mat, s) => { const m = new THREE.Mesh(esfera, mat), d = q.clone().sub(p); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(Y, d.clone().normalize()); m.scale.set(s, d.length() * .62, s); m.renderOrder = 3; return m; };
    M.enlaces.forEach(([i, j, n]) => {
      if (n < 2) return; const d = P[j].clone().sub(P[i]).normalize(), z = V(0, 0, 1), y = z.clone().cross(d).normalize();
      for (const s of [-1, 1]) { const o = z.clone().multiplyScalar(s * .56); grupoP.add(lobulo(P[i].clone().add(o), P[j].clone().add(o), piA, .33)); if (n === 3) { const u = y.clone().multiplyScalar(s * .56); grupoP.add(lobulo(P[i].clone().add(u), P[j].clone().add(u), piB, .33)); } }
    });
    if (M.clave === 'benceno') {
      for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(1.39, .36, 24, 96); piGeos.push(g); const m = new THREE.Mesh(g, piA); m.position.copy(c).negate(); m.position.z += s * .55; m.renderOrder = 3; grupoP.add(m); }
      const g = new THREE.TorusGeometry(.9, .045, 10, 96); piGeos.push(g); torus = new THREE.Mesh(g, turq); torus.position.copy(c).negate(); grupoP.add(torus);
    }
    if (grupoP.children.length && !avisoPi) { avisoPi = true; avisar('Las nubes de color muestran los enlaces π. Es un esquema: los electrones no tienen un borde definido.', 6); }
    referencia(); arco(); uN.uA.value = 0;
    visitadas.add(M.nombre); Object.assign(val, { molecula: M.clave, enlace: M.enlace, grupo: M.grupo });
    grabar(M); rotularTermo(M); apuntar();
  }
  function arco() {
    grupoA.children.forEach(m => m.geometry.dispose()); grupoA.clear();
    rots.forEach(s => { escena.remove(s); s.material.map.dispose(); s.material.dispose(); }); rots = [];
    const c = atomos.get(ref.c).a, u = atomos.get(ref.i).a.clone().sub(c).normalize(), v = atomos.get(ref.j).a.clone().sub(c).normalize(), ang = u.angleTo(v), eje = u.clone().cross(v); if (eje.lengthSq() < 1e-4) eje.set(0, 0, 1); eje.normalize();
    const pts = Array.from({ length: 32 }, (_, i) => u.clone().applyAxisAngle(eje, ang * i / 31).multiplyScalar(.82).add(c));
    grupoA.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .03, 8), laton));
    const s = ancho(`${fmt(M.angulo, M.angulo % 1 ? 1 : 0)}° · ${HIB[M.hibridacion]}`, { tam: .7, fondo: 'rgba(46,32,8,.94)', color: '#ffe3a0' }); s.userData.p = u.clone().applyAxisAngle(eje, ang / 2).multiplyScalar(1.1).add(c); s.userData.c = c; escena.add(s); rots.push(s);
  }

  const camaras = { inicio: { pos: [.4, 4.4, 13.8], mira: [.35, 1.1, .3], fov: 40, ampMax: 1.7 }, cerca: { pos: [2.9, 4.4, 10.2], mira: [0, 2, 0], fov: 40 }, enlace: { pos: [1, 3, 5], mira: [0, 2.1, 0], fov: 38 } };
  function apuntar() {
    const a = atomos.get(ref.b[0]).a, b = atomos.get(ref.b[1]).a, p = a.clone().add(b).multiplyScalar(.5 * escMeta).add(CEN), d = 5.2 + escMeta * 2.3;
    camaras.enlace.mira = p.toArray(); camaras.enlace.pos = [p.x + d * .18, p.y + d * .3, p.z + d];
    if (esc.toma === camaras.enlace) esc.ir(camaras.enlace);
  }

  function cambiar(nuevo, texto) {
    const m = nuevo.especial ? '' : motivo(nuevo.n, nuevo.enlace ?? 1, nuevo.grupo ?? 'ninguno');
    if (m) { avisar(m, 5); audio.efecto('toque'); return; }
    spec = nuevo; armar(); audio.efecto(texto ?? 'enlace'); refrescar();
  }
  const comoCadena = () => spec.especial ? { n: Math.min(10, M.C), enlace: 1, grupo: 'ninguno' } : { n: spec.n, enlace: spec.enlace ?? 1, grupo: spec.grupo ?? 'ninguno' };
  const aviso = () => { if (spec.especial) avisar('El constructor arma cadenas abiertas y rectas con esa cantidad de carbonos.', 5); };

  const mot = polvo(230, [18, 9, 12], 0xaef0e8, .025, .45); mot.position.y = -1.4; escena.add(mot);
  armar(); escala = escMeta;

  const mundoDe = id => { mol.updateWorldMatrix(true, false); return atomos.get(id).m.position.clone().applyMatrix4(mol.matrixWorld); }, oculto = [0, 1e4, 0];
  const primerH = () => [...atomos].find(([, o]) => !o.muere && o.e === 'H' && (o.hC || val.vista !== 'lineas'))?.[0], primerO = () => [...atomos].find(([, o]) => !o.muere && o.e === 'O')?.[0];
  const puntos = [
    { id: 'carbono', n: 'Carbono', cam: 'cerca', p: () => mundoDe(ref.c).toArray() },
    { id: 'hidrogeno', n: 'Hidrógeno', cam: 'cerca', p: () => { const h = val.vista === 'lineas' ? null : primerH(); return h ? mundoDe(h).toArray() : oculto; } },
    { id: 'enlace', n: 'Enlace', cam: 'enlace', p: () => mundoDe(ref.b[0]).lerp(mundoDe(ref.b[1]), .5).toArray() },
    { id: 'grupo', n: 'Grupo funcional', cam: 'cerca', p: () => { const o = primerO(); return o ? mundoDe(o).toArray() : oculto; } }
  ];
  const serie = f => Array.from({ length: 10 }, (_, i) => f(i + 1));
  const curvas = [['Alcanos', '#7fe0d4', serie(n => molecula({ n }).Teb)], ['Alcoholes', '#ffb45a', serie(n => molecula({ n, grupo: 'OH' }).Teb)], ['Ácidos', '#ff7a6a', serie(n => molecula({ n, grupo: 'COOH' }).Teb)]];
  const tmp = V(), d = V(), lado = V(), Z = V(0, 0, 1);

  return {
    ambiente: 'molecular', valores: val, puntos, camaras,
    controles: [
      { id: 'molecula', t: 'o', n: 'Molécula', op: Object.keys(PRESETS).map(k => [k, ETIQUETAS[k]]) },
      { id: 'quitarC', t: 'b', n: '− Carbono' }, { id: 'agregarC', t: 'b', n: '+ Carbono', pri: 1 },
      { id: 'enlace', t: 'o', n: 'Primer enlace C–C', op: [[1, 'Simple'], [2, 'Doble'], [3, 'Triple']] },
      { id: 'grupo', t: 'o', n: 'Grupo funcional', op: [['ninguno', 'Ninguno'], ['OH', '–OH'], ['COOH', '–COOH']] },
      { id: 'vista', t: 'o', n: 'Vista', op: [['esferas', 'Esferas'], ['lineas', 'Líneas']] }
    ],
    poner(k, v) {
      if (k === 'molecula') { if (PRESETS[v]) cambiar({ ...PRESETS[v] }); }
      else if (k === 'vista') { if (v === 'esferas' || v === 'lineas') { val.vista = v; audio.efecto('toque'); if (v === 'lineas') avisar('Fórmula de líneas: cada vértice es un carbono y los hidrógenos unidos a carbono no se dibujan.', 6); } }
      else if (k === 'agregarC' || k === 'quitarC') { const c = comoCadena(), sp = spec.especial; c.n += k === 'agregarC' ? 1 : -1; if (sp) aviso(); cambiar(c, k === 'agregarC' ? 'enlace' : 'burbuja'); }
      else if (k === 'enlace') { const n = +v; if (![1, 2, 3].includes(n)) return; const c = comoCadena(); c.enlace = n; if (spec.especial) aviso(); cambiar(c); }
      else if (k === 'grupo') { if (!['ninguno', 'OH', 'COOH'].includes(v)) return; const c = comoCadena(); c.grupo = v; if (spec.especial) aviso(); cambiar(c); }
      return true;
    },
    estado: () => ({ molecula: M.clave, C: M.C, H: M.H, O: M.O, formula: M.formula, nombre: M.nombre, insaturacion: M.insaturacion, enlace: M.enlace, grupo: M.grupo, angulo: M.angulo, hibridacion: M.hibridacion, Teb: M.Teb, familia: M.familia, visitadas: visitadas.size, vista: val.vista }),
    lecturas: () => [['Nombre IUPAC', M.nombre], ['Fórmula', M.corta === M.formula ? M.formula : `${M.formula} (${M.corta})`], ['Familia', M.familia], ['Carbono marcado', `${HIB[M.hibridacion]}, ${fmt(M.angulo, 1)}°`], ['Grado de insaturación', String(M.insaturacion)], ['Ebullición (1 atm)', M.Teb !== null ? `${fmt(M.Teb, 1)} °C` : M.clave === 'glucosa' ? 'se descompone antes de hervir' : 'sin dato']],
    grafica: {
      titulo: 'Ebullición según el número de carbonos (°C)', leyenda: curvas.map(c => [c[0], c[1]]),
      dibujar(g, w, h) {
        const X = n => 34 + (n - 1) / 9 * (w - 44), y = t => h - 18 - (t + 180) / 470 * (h - 26); g.font = '11px sans-serif'; g.lineWidth = 1;
        for (const t of [-100, 0, 100, 200]) { g.strokeStyle = 'rgba(160,180,190,.22)'; g.beginPath(); g.moveTo(34, y(t)); g.lineTo(w - 6, y(t)); g.stroke(); g.fillStyle = '#a9bcc4'; g.textAlign = 'right'; g.fillText(t, 29, y(t) + 4); }
        g.textAlign = 'center'; for (const n of [1, 2, 4, 6, 8, 10]) g.fillText(`C${n}`, X(n), h - 4);
        for (const [, col, v] of curvas) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); v.forEach((t, i) => i ? g.lineTo(X(i + 1), y(t)) : g.moveTo(X(1), y(t))); g.stroke(); }
        if (M.Teb !== null && M.C <= 10) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(M.C), y(M.Teb), 5, 0, 7); g.fill(); }
      }
    },
    tocar(ray) {
      const vivos = [...atomos.values()].filter(o => !o.muere && o.m.visible), h = ray.intersectObjects([...vivos.map(o => o.m), ...grupoE.children])[0]; if (!h) return;
      const o = vivos.find(x => x.m === h.object); return !o ? 'enlace' : o.e === 'C' ? 'carbono' : o.e === 'H' ? 'hidrogeno' : 'grupo';
    },
    sobre(ray) { return !!this.tocar(ray); },
    tick(dt, t) {
      mot.userData.u.t.value = t; uN.uT.value = t; tm += dt;
      const k = suave(0, 1.1, tm), lineas = val.vista === 'lineas'; vl += ((lineas ? 1 : 0) - vl) * (1 - Math.exp(-dt * 6));
      escala += (escMeta - escala) * (1 - Math.exp(-dt * 4)); mol.scale.setScalar(escala);
      const anillo = M.clave === 'ciclohexano' || M.clave === 'glucosa';
      mol.rotation.set(anillo ? mez(.55, .7, vl) : .08 * (1 - vl), Math.sin(t * .3) * mez(M.C > 5 ? .2 : .42, .1, vl), 0);
      for (const [id, o] of atomos) {
        o.m.position.lerpVectors(o.de, o.a, k);
        o.k = o.muere ? Math.min(o.k, 1 - k) : Math.max(o.k, suave(0, .7, tm));
        const vis = o.e === 'C' ? mez(1, .22, vl) : o.hC ? 1 - vl : mez(1, o.e === 'O' ? .8 : .62, vl);
        const r = RADIO[o.e] * o.k * vis; o.m.scale.setScalar(Math.max(r, .0001)); o.m.visible = r > .03;
        if (o.muere && k >= 1) { mol.remove(o.m); atomos.delete(id); }
      }
      for (const e of enlaces) {
        const a = e.a.m.position, b = e.b.m.position, oculta = e.a.hC || e.b.hC, f = (oculta ? 1 - vl : 1) * Math.min(e.a.k, e.b.k);
        d.copy(b).sub(a); const largo = d.length(); d.normalize(); lado.copy(Z).cross(d); if (lado.lengthSq() < .01) lado.copy(Y).cross(d); lado.normalize();
        e.ms.forEach((m, i) => {
          const off = (i - (e.n - 1) / 2) * (e.n === 2 ? .2 : .19), r = (e.n === 1 ? .095 : .062) * mez(1, .72, vl) * f;
          m.position.copy(a).add(b).multiplyScalar(.5).addScaledVector(lado, off); m.scale.set(Math.max(r, .0001), largo, Math.max(r, .0001)); m.quaternion.setFromUnitVectors(Y, d); m.material = vl > .5 ? luzLinea : palo; m.visible = r > .004;
        });
      }
      uN.uA.value = suave(.7, 1.8, tm) * (1 - vl); if (torus) torus.visible = uN.uA.value > .05 || lineas; grupoP.children.forEach(m => { if (m !== torus) m.visible = uN.uA.value > .01; });
      grupoA.visible = tm > 1; mol.updateWorldMatrix(true, false);
      for (const s of rots) { s.visible = tm > 1; tmp.copy(s.userData.p).applyMatrix4(mol.matrixWorld); s.position.copy(tmp); s.position.z += .5; }
      nivel += (yT(M.Teb ?? -200) - nivel) * (1 - Math.exp(-dt * 3)); liq.scale.y = Math.max(nivel, .01); liqM.color.setHex(M.Teb === null ? 0x7a8688 : 0xe4402e); liqM.emissive.copy(liqM.color).multiplyScalar(.6);
    },
    destruir() { piGeos.forEach(g => g.dispose()); grupoA.children.forEach(m => m.geometry.dispose()); palo.dispose(); luzLinea.dispose(); }
  };
}
