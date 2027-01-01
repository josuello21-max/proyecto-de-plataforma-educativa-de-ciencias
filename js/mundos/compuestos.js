// Compuestos: iones que se atraen y arman una red cristalina; moléculas con nube electrónica que se desplaza según la electronegatividad.
import { azar, lim, mez, fmt, suave, lienzo, mallaSDF, smin, caps, texturaPunto, rotulo, flecha, matriz } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import { CATIONES, ANIONES, MOLECULAS, EN, compuesto, proporcion, simboloIon, analizar, tipoEnlace } from '../modelos/compuestos.js';

const AT = { H: [0xf4f6f8, .42], C: [0x454a52, .6], N: [0x3f6bf0, .58], O: [0xe8322c, .57], Cl: [0x3fc94a, .76] }, NUBE = { H: .9, C: 1.3, N: 1.22, O: 1.18, Cl: 1.55 };
const NOM = { H: 'hidrógeno', C: 'carbono', N: 'nitrógeno', O: 'oxígeno', Cl: 'cloro' }, ESC = .56, A = 2.15;
const signo = q => q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '0';

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(23), Y = V(0, 1, 0);
  escena.background = new THREE.Color(0x050a14); escena.add(fondo(0x040a15, 0x0e2440, 0x2a1840, .9));
  escena.environment = esc.entorno({ arriba: 0x6f8bb8, abajo: 0x1c1420, luces: [[-7, 8, 6, 5, 4, 0xfff0da, 11], [9, 3, -2, 2, 9, 0x6fb4ff, 7], [2, -3, 8, 8, 1.5, 0xffffff, 1.6], [0, 6, -9, 9, 2, 0xc58aff, 4]], fuerza: .6 });
  const L = new THREE.DirectionalLight(0xffedd6, 2.8); L.position.set(-6, 10, 7); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); L.shadow.bias = -.0005; L.shadow.normalBias = .09;
  const L2 = new THREE.DirectionalLight(0x78a8ff, 1.3); L2.position.set(8, 3, -6); escena.add(L, L2, new THREE.HemisphereLight(0x9fc0ff, 0x24182c, .45));
  esc.bloom.strength = .32; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .65; esc.dof.uniforms.uAp.value = .22;

  // ——— Pedestal de vidrio oscuro con aro dorado y placa grabada ———
  const oro = new THREE.MeshStandardMaterial({ color: 0xd2aa5a, metalness: 1, roughness: .26 });
  const disco = new THREE.Mesh(torno([[0, -.3], [5.2, -.3], [5.35, -.16], [5.2, 0], [0, 0]], 120), new THREE.MeshPhysicalMaterial({ color: 0x0b1020, roughness: .18, metalness: .35, clearcoat: 1 })); disco.position.y = -1.3; disco.receiveShadow = true; escena.add(disco);
  for (const [r, g, y] of [[5.3, .05, -1.44], [4.6, .018, -1.295], [2.3, .012, -1.295]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, g, 10, 160), oro); t.rotation.x = Math.PI / 2; t.position.y = y; escena.add(t); }
  const PW = 1024, PH = 280, tp = lienzo(PW, PH, () => { });
  const placa = new THREE.Group(); placa.position.set(0, -.72, 4.3); placa.rotation.x = -.42; escena.add(placa);
  const cuerpoP = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.42, .14), oro); cuerpoP.castShadow = true;
  const caraP = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.35), new THREE.MeshStandardMaterial({ map: tp, metalness: .55, roughness: .34, envMapIntensity: .8, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: .12 })); caraP.position.z = .072;
  const pie = new THREE.Mesh(new THREE.BoxGeometry(3.6, .2, .6), oro); pie.position.set(0, -.76, 0); placa.add(cuerpoP, caraP, pie);
  for (const sx of [-2.35, 2.35]) for (const sy of [-.55, .55]) { const t = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8b6a2a, metalness: 1, roughness: .3 })); t.position.set(sx, sy, .08); placa.add(t); }
  function grabar(l1, l2, l3) {
    const { g, c } = tp.userData, w = c.width, h = c.height, gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#a88a46'); gr.addColorStop(.3, '#f0d999'); gr.addColorStop(.5, '#c9a75c'); gr.addColorStop(.72, '#e9cf8c'); gr.addColorStop(1, '#977833'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = azar(3); for (let i = 0; i < 1400; i++) { g.fillStyle = r() > .5 ? 'rgba(255,245,200,.12)' : 'rgba(70,48,10,.1)'; g.fillRect(r() * w, r() * h, 40 + r() * 160, 1); }
    g.strokeStyle = 'rgba(60,40,8,.65)'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = (s, y, f) => { g.font = f; g.fillStyle = 'rgba(255,244,200,.85)'; g.fillText(s, w / 2 + 2, y + 2.5, w - 60); g.fillStyle = '#33240a'; g.fillText(s, w / 2, y, w - 60); };
    t(l1, 66, '700 70px Figtree,sans-serif'); t(l2, 160, '800 86px Figtree,sans-serif'); t(l3, 236, '500 38px Figtree,sans-serif'); tp.needsUpdate = true;
  }

  // ——— Iones ———
  const esfera = new THREE.SphereGeometry(1, 48, 32), cil = new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, .5, 0), mats = new Map();
  // barniz con borde iluminado: separa cada átomo del fondo sin parecer plástico
  const conBorde = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=diffuseColor.rgb*fr*.75+vec3(.35,.55,1.)*fr*fr*.16;diffuseColor.rgb*=1.-.22*fr;}'); }; return m; };
  const esmalte = (col, extra = {}) => { const k = col + JSON.stringify(extra); if (!mats.has(k)) mats.set(k, conBorde(new THREE.MeshPhysicalMaterial({ color: col, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, emissive: col, emissiveIntensity: .04, sheen: .4, sheenColor: new THREE.Color(col).lerp(new THREE.Color(0xffffff), .6), sheenRoughness: .35, ...extra }))); return mats.get(k); };
  // nube electrónica difusa alrededor de cada ion (más tenue cuando ya forman la red)
  const uHalo = { value: .55 }, halos = new Map();
  const halo = col => { if (!halos.has(col)) halos.set(col, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, k: uHalo },
    vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,pow(f,3.)*k);}' })); return halos.get(col); };
  const esferaHalo = new THREE.SphereGeometry(1, 24, 16);
  const vestirIon = (g, col, r) => { const h = new THREE.Mesh(esferaHalo, halo(col)); h.scale.setScalar(r * 1.55); h.renderOrder = 2; g.add(h); return g; };
  const enlaceM = new THREE.MeshPhysicalMaterial({ color: 0xe9eef5, roughness: .15, metalness: .15, clearcoat: 1 }), cascara = vidrio(0xffe9a8, .07);
  const palo = (a, b, r, mat = enlaceM) => { const m = new THREE.Mesh(cil, mat), v = b.clone().sub(a); m.position.copy(a); m.scale.set(r, v.length(), r); m.quaternion.setFromUnitVectors(Y, v.normalize()); return m; };
  const bola = (r, mat, p) => { const m = new THREE.Mesh(esfera, mat); m.scale.setScalar(r); if (p) m.position.copy(p); m.castShadow = true; return m; };
  const ATPOLI = { O: 0xe8443a, S: 0xf2c530, N: 0x4a78f0, C: 0x3d424c, H: 0xf4f6f8 };
  function ion(id) {
    const g = new THREE.Group(), C = CATIONES[id];
    if (C) { const r = C.r * ESC; g.add(bola(r, esmalte(C.col, { metalness: .55, roughness: .24 }))); g.userData = { r, cat: true, id }; return vestirIon(g, C.col, r); }
    const An = ANIONES[id], r = An.r * ESC; g.userData = { r, cat: false, id };
    if (!An.poli) { g.add(bola(r, esmalte(An.col))); return vestirIon(g, An.col, r); }
    const ox = bola.bind(null, r * .42, esmalte(ATPOLI.O));
    if (id === 'OH') { const o = bola(r * .8, esmalte(ATPOLI.O), V(-r * .12, 0, 0)), h = bola(r * .46, esmalte(ATPOLI.H), V(r * .7, r * .18, 0)); g.add(o, h, palo(o.position, h.position, r * .14)); return g; }
    const dirs = id === 'SO4' ? [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]] : [[0, 1, 0], [.866, -.5, 0], [-.866, -.5, 0]];
    g.add(bola(r * (id === 'SO4' ? .36 : .34), esmalte(ATPOLI[id === 'SO4' ? 'S' : id === 'NO3' ? 'N' : 'C'])));
    for (const d of dirs) { const p = V(...d).multiplyScalar(r * .62); g.add(ox(p), palo(V(), p, r * .1)); }
    const c = new THREE.Mesh(esfera, cascara); c.scale.setScalar(r * 1.04); g.add(c); return g;
  }
  const red = new THREE.Group(); red.position.set(0, 1.9, 0); escena.add(red);
  const etiquetas = new THREE.Group(); escena.add(etiquetas);
  const celda = new THREE.Group(); red.add(celda);
  const orn = new THREE.MeshStandardMaterial({ color: 0xffd57a, emissive: 0xffb83a, emissiveIntensity: 1.1, transparent: true });
  // chispas de atracción entre cationes y aniones
  const NA = 320, ga = new THREE.BufferGeometry(), pa = new Float32Array(NA * 3); ga.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const atr = new THREE.Points(ga, new THREE.PointsMaterial({ size: .17, map: texturaPunto(), color: 0xffd58a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); atr.frustumCulled = false; red.add(atr);

  const val = { cation: 'Na', anion: 'Cl', x: 1, y: 1, modo: 'ionico', molecula: 'H2O' }, hechos = new Set();
  let celdaSi = false, iones = [], unidad = [], armado = false, ta = 0, sonados = 0, escRed = 1, escLibre = 1.5;
  const comp = () => compuesto(val.cation, val.anion, val.x, val.y);
  function rotularPlaca() {
    if (val.modo === 'ionico') {
      const c = comp();
      if (armado) grabar(c.formula, c.nombre || 'proporción no mínima', c.nombre ? `IUPAC: ${c.iupac}${c.comun ? ' · ' + c.comun : ''}` : `la fórmula mínima es ${compuesto(val.cation, val.anion, c.mx, c.my).formula}`);
      else grabar(c.formula, c.neutro ? '¿Cómo se llama?' : `carga total ${signo(c.carga)}`, c.neutro ? 'Pulsa «Armar la red»' : 'El compuesto debe quedar neutro (carga 0)');
    } else { const M = MOLECULAS[val.molecula]; grabar(M.formula, M.nombre, `IUPAC: ${M.iupac} · geometría ${M.geometria}`); }
  }
  const vaciarGrupo = g => { for (const o of [...g.children]) { g.remove(o); o.traverse(m => { if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); } };
  function preparar() {
    iones.forEach(i => red.remove(i)); iones = []; vaciarGrupo(etiquetas); vaciarGrupo(celda); armado = false; ta = 0;
    const lista = [], n = val.x + val.y; for (let i = 0; i < val.x; i++) lista.push(val.cation); for (let i = 0; i < val.y; i++) lista.push(val.anion);
    // cationes y aniones alternados en un aro
    const orden = []; let a = 0, b = val.x; while (orden.length < n) { if (a < val.x) orden.push(lista[a++]); if (b < n) orden.push(lista[b++]); }
    unidad = orden.map(id => ion(id));
    const rmax = Math.max(...unidad.map(i => i.userData.r)), radio = n === 2 ? rmax + .75 : Math.max(2 * rmax + .45, 1.3) / (2 * Math.sin(Math.PI / n));
    escLibre = Math.min(1.9, 4.4 / (radio + rmax));
    unidad.forEach((g, i) => {
      const t = n === 2 ? Math.PI * (1 - i) : Math.PI / 2 + i * 2 * Math.PI / n; g.userData.libre = V(Math.cos(t) * radio, Math.sin(t) * radio * (n === 2 ? 1 : .82), 0); g.position.copy(g.userData.libre); g.userData.f = R() * 6.283; red.add(g);
      const s = rotulo(simboloIon(g.userData.id), { tam: .72, fondo: g.userData.cat ? 'rgba(52,30,110,.92)' : 'rgba(10,60,50,.92)' }); s.userData.de = g; etiquetas.add(s);
    });
    iones = [...unidad]; red.scale.setScalar(escLibre); red.rotation.set(0, 0, 0); rotularPlaca();
  }
  function construirRed() {
    const c = comp(), x = c.mx, y = c.my, p = x + y, nx = p === 2 ? 4 : p === 3 ? 3 : p === 4 ? 4 : 5, ny = 3, nz = p === 2 ? 4 : p === 3 ? 4 : 3;
    const rc = CATIONES[val.cation].r * ESC, ra = ANIONES[val.anion].r * ESC, d = Math.max(rc + ra, ra * (ANIONES[val.anion].poli ? 1.95 : 1.72)) * 1.03;
    const sitios = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) sitios.push({ cat: (i + j + k) % p < x, p: V((i - (nx - 1) / 2) * d, (j - (ny - 1) / 2) * d, (k - (nz - 1) / 2) * d), i, j, k });
    sitios.sort((u, v) => u.p.length() - v.p.length());
    const libres = [...sitios]; for (const g of unidad) { const q = libres.findIndex(s => s.cat === g.userData.cat); g.userData.sitio = libres.splice(q, 1)[0].p; g.userData.desde = g.position.clone(); g.userData.t0 = 0; }
    libres.forEach((s, n) => { const g = ion(s.cat ? val.cation : val.anion); const dir = V(R() - .5, R() * .7 - .2, R() - .5).normalize(); g.userData.desde = dir.multiplyScalar(9 + R() * 5); g.userData.sitio = s.p; g.userData.t0 = .9 + n / libres.length * 2.6; g.position.copy(g.userData.desde); g.visible = false; red.add(g); iones.push(g); });
    escRed = Math.min(1.25, 6.6 / Math.max((nx - 1) * d + 2 * ra, (nz - 1) * d + 2 * ra));
    // celda que se repite
    const lado = d * (p === 2 ? 2 : 1), o = V((nx - 1) / 2 * d, (ny - 1) / 2 * d, (nz - 1) / 2 * d).sub(V(lado, lado, lado));
    const E = [V(0, 0, 0), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)]; for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]]]) celda.add(palo(V(...a).multiplyScalar(lado).add(o), V(...b).multiplyScalar(lado).add(o), .028, orn));
    celda.visible = false; celdaSi = p === 2; return c;
  }
  function armar() {
    if (val.modo !== 'ionico') return;
    const c = comp();
    if (!c.neutro) { audio.efecto('toque'); ta = .001; avisar(`La carga total es ${signo(c.carga)}: ${val.x} × (${signo(CATIONES[val.cation].q)}) + ${val.y} × (${signo(ANIONES[val.anion].q)}). Cambia la cantidad de iones hasta llegar a 0.`, 6); return; }
    if (armado) preparar();
    construirRed(); armado = true; ta = 0; sonados = 0; audio.efecto('chispa');
    if (c.minimo) { hechos.add(val.cation + val.anion); avisar(`${c.formula}: ${c.nombre}. ${c.aviso || 'Red dibujada de forma esquemática: cada compuesto real tiene su propia estructura.'}`, 7); }
    else avisar(`Es neutro, pero la fórmula usa la proporción mínima: ${compuesto(val.cation, val.anion, c.mx, c.my).formula}.`, 6);
    rotularPlaca(); refrescar();
  }

  // ——— Moléculas ———
  const mol = new THREE.Group(); mol.position.set(0, 2.25, 0); escena.add(mol);
  const uN = { uS: { value: 0 }, uT: { value: 0 } };
  const nubeM = lado => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: lado, uniforms: uN,
    vertexShader: 'attribute float aq;uniform float uS,uT;varying float q;varying vec3 n,w;void main(){q=aq;vec3 p=position+normal*(-aq*.55*uS+.018*sin(uT*2.+position.x*4.+position.y*3.));n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(p,1.);w=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float uS;varying float q;varying vec3 n,w;void main(){vec3 N=normalize(n),v=normalize(-w);float f=pow(max(1.-abs(dot(N,v)),0.),2.);vec3 base=vec3(.42,.6,1.);vec3 roj=vec3(1.,.22,.2),azu=vec3(.16,.42,1.);vec3 c=mix(base,q<0.?roj:azu,clamp(abs(q)*3.2,0.,1.)*uS);float h=pow(max(dot(N,normalize(vec3(-.45,.7,.6))),0.),26.);gl_FragColor=vec4(c*(.75+f*.9)+h*.8,.085+f*.5+h*.25);}'
  });
  const nubeF = nubeM(THREE.FrontSide), bruma = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uN,
    vertexShader: 'attribute vec3 aA,aB,aP;attribute vec2 aK;attribute float aS;uniform float uS,uT;varying float v;void main(){float t=mix(aK.x,aK.y,uS);vec3 p=mix(aA,aB,t)+aP*(.75+.35*sin(t*3.14));p+=.05*sin(uT*(2.+aS*4.)+vec3(aS*40.,aS*71.,aS*113.));v=.55+.45*sin(uT*(1.+aS*5.)+aS*200.);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=min(.09*900./-q.z,30.);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.45,.85,1.,.42*v*smoothstep(.5,0.,d));}'
  });
  const electron = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, .9) }), lobulo = vidrio(0xc9a2ff, .16), geoE = new THREE.SphereGeometry(1, 16, 12);
  let atomos = [], compartidos = [], paresM = [], tm = 0, an = analizar('H2O'), geos = [];
  function arco(a, b, r, txt) {
    const u = a.clone().normalize(), v = b.clone().normalize(), ang = u.angleTo(v), eje = u.clone().cross(v); if (eje.lengthSq() < 1e-4) eje.set(0, 0, 1); eje.normalize();
    const pts = Array.from({ length: 30 }, (_, i) => u.clone().applyAxisAngle(eje, ang * i / 29).multiplyScalar(r));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .022, 8); geos.push(g); mol.add(new THREE.Mesh(g, orn));
    const s = rotulo(txt, { tam: .44, fondo: 'rgba(40,28,6,.9)', color: '#ffe3a0' }); s.position.copy(pts[15]).multiplyScalar(1.45); s.position.z += .7; mol.add(s);
  }
  function construirMol() {
    vaciarGrupo(mol); geos.forEach(g => g.dispose()); geos = []; atomos = []; compartidos = []; paresM = []; tm = 0; uN.uS.value = 0;
    const id = val.molecula, M = MOLECULAS[id]; an = analizar(id);
    const P = M.at.map(([, p]) => V(...p).multiplyScalar(A)), centro = P.reduce((s, p) => s.add(p), V()).divideScalar(P.length); P.forEach(p => p.sub(centro));
    M.at.forEach(([e], i) => { const m = bola(AT[e][1], esmalte(AT[e][0]), P[i]); m.userData.e = e; mol.add(m); atomos.push(m); });
    const lat = V(0, 0, 1);
    for (const [i, j, n] of M.enlaces) {
      const d = P[j].clone().sub(P[i]).normalize(), o1 = lat.clone().cross(d); if (o1.lengthSq() < .01) o1.copy(Y).cross(d); o1.normalize(); const o2 = d.clone().cross(o1);
      for (let k = 0; k < n; k++) { const off = n === 1 ? V() : n === 2 ? o1.clone().multiplyScalar((k - .5) * .34) : o1.clone().multiplyScalar(Math.cos(k * 2.094 + .55) * .27).addScaledVector(o2, Math.sin(k * 2.094 + .55) * .27); mol.add(palo(P[i].clone().add(off), P[j].clone().add(off), n === 1 ? .11 : .075)); }
      // nube compartida: puntos a lo largo del enlace, corridos hacia el átomo más electronegativo
      const dif = EN[M.at[j][0]] - EN[M.at[i][0]], corr = lim(dif * .17, -.3, .3), N = 520 * n, aA = new Float32Array(N * 3), aB = new Float32Array(N * 3), aP = new Float32Array(N * 3), aK = new Float32Array(N * 2), aS = new Float32Array(N), r = azar(31 + i * 7 + j);
      const gauss = () => (r() + r() + r() - 1.5) / 1.5;
      for (let q = 0; q < N; q++) { P[i].toArray(aA, q * 3); P[j].toArray(aB, q * 3); const t = r() * 6.283, rad = Math.abs(gauss()) * (n > 1 ? .7 : .52); o1.clone().multiplyScalar(Math.cos(t) * rad).addScaledVector(o2, Math.sin(t) * rad).toArray(aP, q * 3); const g = gauss(); aK[q * 2] = .5 + g * .42; aK[q * 2 + 1] = .5 + corr + g * .34; aS[q] = r(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(aA, 3)); for (const [nm, a, s] of [['aA', aA, 3], ['aB', aB, 3], ['aP', aP, 3], ['aK', aK, 2], ['aS', aS, 1]]) geo.setAttribute(nm, new THREE.BufferAttribute(a, s)); geos.push(geo); const pts = new THREE.Points(geo, bruma); pts.frustumCulled = false; mol.add(pts);
      for (let k = 0; k < n * 2; k++) { const e = new THREE.Mesh(geoE, electron); e.scale.setScalar(.085); mol.add(e); compartidos.push({ e, a: P[i], b: P[j], o1, o2, corr, f: k / (n * 2) * 6.283 + i, rad: n > 1 ? .42 : .28 }); }
    }
    for (const [i, d] of M.pares) {
      const dir = V(...d).normalize(), base = P[i].clone().addScaledVector(dir, AT[M.at[i][0]][1] + .42), l = new THREE.Mesh(esfera, lobulo); l.scale.set(.34, .58, .34); l.position.copy(base); l.quaternion.setFromUnitVectors(Y, dir); l.renderOrder = 1; mol.add(l);
      const lado = dir.clone().cross(lat); if (lado.lengthSq() < .01) lado.set(1, 0, 0); lado.normalize(); const pe = [0, 1].map(k => { const e = new THREE.Mesh(geoE, electron); e.scale.setScalar(.08); e.position.copy(base).addScaledVector(lado, (k - .5) * .22); mol.add(e); return e; }); paresM.push({ pe, base, lado, dir, f: R() * 6.283 });
    }
    // superficie de la nube electrónica
    const rad = M.at.map(([e]) => NUBE[e] * .92), f = (x, y, z) => { let d = 1e9; for (let i = 0; i < P.length; i++) d = smin(d, Math.hypot(x - P[i].x, y - P[i].y, z - P[i].z) - rad[i], .55); return d; };
    const mn = [0, 1, 2].map(k => Math.min(...P.map((p, i) => p.getComponent(k) - rad[i])) - .4), mx = [0, 1, 2].map(k => Math.max(...P.map((p, i) => p.getComponent(k) + rad[i])) + .4);
    const geo = mallaSDF(f, mn, mx, .11), pos = geo.attributes.position, aq = new Float32Array(pos.count), q = V();
    for (let v = 0; v < pos.count; v++) { q.fromBufferAttribute(pos, v); let s = 0, w = 0; P.forEach((p, i) => { const k = Math.exp(-(q.distanceTo(p) - rad[i]) * 4.5); s += an.q[i] * k; w += k; }); aq[v] = lim(s / w, -.5, .5) * (an.dEN < .4 ? .25 : 1); }
    geo.setAttribute('aq', new THREE.BufferAttribute(aq, 1)); geos.push(geo); const nube = new THREE.Mesh(geo, nubeF); nube.renderOrder = 3; mol.add(nube);
    if (an.tipo === 'covalente polar') M.at.forEach(([e], i) => { const s = rotulo(an.q[i] < 0 ? 'δ−' : 'δ+', { tam: .48, color: an.q[i] < 0 ? '#ff9a8a' : '#9cc4ff' }); const fuera = P[i].lengthSq() > .1 ? P[i].clone().normalize() : V(0, 1, 0); if (id === 'CO2' && i === 0) fuera.set(0, 1, 0); if (id === 'NH3' && i === 0) fuera.set(.8, .5, 0).normalize(); if (id === 'H2O' && i === 0) fuera.set(.9, .45, 0).normalize(); s.position.copy(P[i]).addScaledVector(fuera, NUBE[e] + .2); s.position.z += .5; mol.add(s); });
    if (M.angulo !== 180 && id !== 'N2') { const [i, j] = [1, id === 'CH4' ? 2 : 2]; arco(P[i].clone().sub(P[0]), P[j].clone().sub(P[0]), id === 'CH4' ? 1.35 : 1.3, `${fmt(M.angulo, 1)}°`); mol.children.slice(-2).forEach(o => o.position.add(P[0])); }
    else if (id === 'CO2') { const s = rotulo('180°', { tam: .44, fondo: 'rgba(40,28,6,.9)', color: '#ffe3a0' }); s.position.set(0, -1.7, .6); mol.add(s); }
    if (an.polar) { const d = V(...an.dipolo).normalize(), fl = flecha(0xffc34a, .055), o = V(0, id === 'HCl' ? -2.05 : -2.45, .8).addScaledVector(d, id === 'HCl' ? -1 : -.75); if (Math.abs(d.y) > .7) o.set(3.5, -.8 * Math.sign(d.y), 0); fl.poner(o, d.clone().multiplyScalar(id === 'HCl' ? 2 : 1.6)); mol.add(fl); const s = rotulo('dipolo', { tam: .36, color: '#ffd98a' }); s.position.copy(o).addScaledVector(d, Math.abs(d.y) > .7 ? .7 : .8); s.position.x += Math.abs(d.y) > .7 ? .65 : 0; s.position.y += Math.abs(d.y) > .7 ? 0 : -.33; mol.add(s); }
    rotularPlaca();
  }

  const mot = polvo(240, [18, 9, 12], 0x9fc4ff, .025, .5); mot.position.y = -1; escena.add(mot);
  function modo(m) { val.modo = m; red.visible = etiquetas.visible = m === 'ionico'; mol.visible = m === 'covalente'; if (m === 'ionico') preparar(); else construirMol(); }
  modo('ionico');

  const oculto = [0, 1e4, 0], wp = V(), mundoDe = o => o.getWorldPosition(wp).toArray();
  const primero = cat => unidad.find(g => g.userData.cat === cat);
  const R_ = (id, n, p, cam) => ({ id, n, p, cam });
  const puntos = [
    R_('cation', 'Catión', () => val.modo === 'ionico' ? mundoDe(primero(true)) : oculto, 'red'),
    R_('anion', 'Anión', () => val.modo === 'ionico' ? mundoDe(primero(false)) : oculto, 'red'),
    R_('enlace', 'Enlace', () => val.modo === 'ionico' ? primero(true).getWorldPosition(V()).lerp(primero(false).getWorldPosition(V()), .5).toArray() : (mol.updateWorldMatrix(true, false), atomos[0].position.clone().lerp(atomos[1].position, .5).applyMatrix4(mol.matrixWorld).toArray()), 'molecula'),
    R_('pares', 'Pares libres', () => val.modo === 'covalente' && paresM.length ? (mol.updateWorldMatrix(true, false), paresM[0].base.clone().applyMatrix4(mol.matrixWorld).toArray()) : oculto, 'molecula')
  ];
  const OP = o => Object.entries(o).map(([k]) => [k, simboloIon(k)]);
  return {
    ambiente: 'molecular', valores: val, puntos,
    camaras: { inicio: { pos: [.6, 4.2, 13.4], mira: [0, .9, .3], fov: 40, ampMax: 1.6 }, red: { pos: [7.6, 6.6, 11.4], mira: [0, 1.4, 0], fov: 40 }, molecula: { pos: [0, 3.5, 11.5], mira: [0, 2.3, 0], fov: 38 }, nombre: { pos: [0, 1.5, 11.4], mira: [0, -.35, 4], fov: 30 } },
    get controles() {
      const m = { id: 'modo', t: 'o', n: 'Tipo de enlace', op: [['ionico', 'Iónico'], ['covalente', 'Covalente']] };
      return val.modo === 'ionico' ? [m, { id: 'cation', t: 'o', n: 'Catión', op: OP(CATIONES) }, { id: 'anion', t: 'o', n: 'Anión', op: OP(ANIONES) }, { id: 'x', t: 'r', n: 'Cationes', min: 1, max: 3, paso: 1 }, { id: 'y', t: 'r', n: 'Aniones', min: 1, max: 3, paso: 1 }, { id: 'armar', t: 'b', n: 'Armar la red', pri: 1 }]
        : [m, { id: 'molecula', t: 'o', n: 'Molécula', op: Object.entries(MOLECULAS).map(([k, v]) => [k, v.formula]) }];
    },
    poner(k, v) {
      if (k === 'armar') return armar();
      if (k === 'modo') { if ((v === 'ionico' || v === 'covalente') && v !== val.modo) { modo(v); audio.efecto('toque'); } return true; }
      if (k === 'cation' && CATIONES[v]) val.cation = v; else if (k === 'anion' && ANIONES[v]) val.anion = v; else if (k === 'x' || k === 'y') val[k] = lim(Math.round(+v), 1, 3); else if (k === 'molecula' && MOLECULAS[v]) { val.molecula = v; audio.efecto('enlace'); if (val.modo === 'covalente') construirMol(); return; } else return;
      if (val.modo === 'ionico') { preparar(); audio.efecto('toque'); }
    },
    estado() {
      const c = comp(), ion_ = val.modo === 'ionico', M = MOLECULAS[val.molecula];
      return { ...val, carga: c.carga, neutro: ion_ ? c.neutro : true, minimo: c.minimo, armado, formula: ion_ ? c.formula : M.formula, nombre: ion_ ? c.nombre : M.nombre, correctos: hechos.size, dEN: ion_ ? c.dEN : an.dEN, tipo: ion_ ? 'iónico' : an.tipo, polar: !ion_ && an.polar, geometria: ion_ ? 'red cristalina' : M.geometria };
    },
    lecturas() {
      const e = this.estado();
      if (val.modo === 'ionico') return [['Fórmula', e.formula], ['Carga total', signo(e.carga) + (e.neutro ? ' (neutro)' : '')], ['Nombre', armado && e.nombre ? e.nombre : e.neutro ? 'arma la red' : '—'], ['Diferencia de electronegatividad', fmt(e.dEN, 2) + (e.dEN > 1.7 ? '' : ' (modelo iónico: enlace con carácter covalente)')], ['Compuestos armados', `${e.correctos} de 49`]];
      const M = MOLECULAS[val.molecula];
      return [['Molécula', `${M.formula}, ${M.nombre}`], ['Diferencia de electronegatividad', fmt(an.dEN, 2)], ['Tipo de enlace', an.tipo], ['Molécula', an.polar ? 'polar' : an.dEN >= .4 ? 'apolar (los dipolos se cancelan)' : 'apolar'], ['Geometría (RPECV)', `${M.geometria}${M.at.length > 2 ? `, ${fmt(M.angulo, 1)}°` : ''}`], ['Pares libres', M.pares.length ? `${M.pares.length}` : 'ninguno']];
    },
    get grafica() {
      const par = val.modo === 'ionico' ? [[CATIONES[val.cation].sim, CATIONES[val.cation].en, '#b79aff'], [val.anion === 'Cl' ? 'Cl' : val.anion === 'S' ? 'S' : 'O', ANIONES[val.anion].en, '#ff8a70']] : [...new Set(MOLECULAS[val.molecula].at.map(a => a[0]))].map((e, i) => [e, EN[e], ['#8fd0ff', '#ff8a70'][i % 2]]);
      return { titulo: 'Electronegatividad (Pauling)', leyenda: par.map(([n, v, c]) => [`${n}: ${fmt(v, 2)}`, c]), dibujar(g, w, h) { const X = v => 16 + (v - .7) / 3.3 * (w - 32), y = h * .55; g.strokeStyle = '#8894aa'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, y); g.lineTo(w - 16, y); g.stroke(); g.fillStyle = '#aab4c8'; g.font = '11px sans-serif'; g.textAlign = 'center'; for (const v of [1, 2, 3, 4]) { g.fillRect(X(v) - 1, y - 4, 2, 8); g.fillText(v, X(v), y + 20); } par.forEach(([n, v, c], i) => { g.fillStyle = c; g.beginPath(); g.arc(X(v), y, 7, 0, 7); g.fill(); g.font = '700 13px sans-serif'; g.fillText(n, X(v), y - 14 - i * 6); }); } };
    },
    tocar(ray) {
      if (val.modo === 'ionico') { const h = ray.intersectObjects(iones.filter(i => i.visible), true)[0]; if (!h) return; let o = h.object; while (o.parent !== red) o = o.parent; return o.userData.cat ? 'cation' : 'anion'; }
      return ray.intersectObjects(atomos)[0] ? 'enlace' : undefined;
    },
    sobre(ray) { return !!this.tocar(ray); },
    tick(dt, t) {
      mot.userData.u.t.value = t; uN.uT.value = t; uHalo.value = mez(.55, .07, armado ? suave(0, 1.4, ta) : 0);
      if (val.modo === 'ionico') {
        const c = comp(); let n = 0;
        if (armado) {
          ta += dt; const k = suave(0, 1.4, ta); red.scale.setScalar(mez(escLibre, escRed, suave(.2, 3, ta))); red.rotation.y = suave(2, 4, ta) * (.32 + Math.sin(t * .25) * .3);
          for (const g of iones) { const u = g.userData, q = lim((ta - u.t0) / 1.25, 0, 1), e = 1 - (1 - q) ** 3; g.visible = ta >= u.t0; g.position.lerpVectors(u.desde, u.sitio, e); if (q < 1) { const a = (1 - e) * 1.4, x = g.position.x, z = g.position.z; g.position.x = x * Math.cos(a) - z * Math.sin(a); g.position.z = x * Math.sin(a) + z * Math.cos(a); } else { g.position.x += Math.sin(t * 9 + u.sitio.y * 7 + u.sitio.x) * .012; g.position.y += Math.cos(t * 8 + u.sitio.z * 5) * .012; } }
          const llegados = iones.filter(g => ta > g.userData.t0 + 1.2).length; if (llegados > sonados + 7) { sonados = llegados; audio.efecto('toque'); }
          celda.visible = celdaSi && ta > 4.4; orn.opacity = suave(4.4, 5.2, ta);
          etiquetas.children.forEach(s => { s.material.opacity = 1 - suave(.3, 1.2, ta); s.visible = s.material.opacity > .02; });
          atr.material.opacity = 1 - k;
        } else {
          if (ta > 0) ta += dt; const sacude = !c.neutro && ta > 0 && ta < 1.2 ? (1.2 - ta) * .14 : 0;
          red.rotation.y = Math.sin(t * .3) * .18;
          for (const g of unidad) { const u = g.userData; g.position.copy(u.libre); g.position.y += Math.sin(t * 1.4 + u.f) * .09; g.position.z += Math.cos(t * 1.1 + u.f) * .08; g.position.x += Math.sin(t * 47 + u.f * 9) * sacude; g.rotation.y = t * .5 + u.f; g.rotation.x = Math.sin(t * .4 + u.f) * .35; if (c.neutro) g.position.multiplyScalar(1 - .045 * (1 + Math.sin(t * 2.6))); }
          etiquetas.children.forEach(s => { s.material.opacity = 1; s.visible = true; }); atr.material.opacity = c.neutro ? 1 : .35;
        }
        // chispas: viajan desde cada catión y cada anión hacia el punto medio
        const cats = unidad.filter(g => g.userData.cat), ans = unidad.filter(g => !g.userData.cat), pares = cats.length * ans.length, por = Math.floor(NA / pares);
        for (const a of cats) for (const b of ans) for (let q = 0; q < por; q++, n++) { const u = (q / por + t * .45) % 1, de = q % 2 ? a : b, o = q % 2 ? b : a, s = u * .5, j = n * 3, arc = Math.sin(u * Math.PI) * .22 * Math.sin(q * 2.4 + n); pa[j] = mez(de.position.x, o.position.x, s) + arc * .4; pa[j + 1] = mez(de.position.y, o.position.y, s) + arc; pa[j + 2] = mez(de.position.z, o.position.z, s) + Math.cos(q * 1.7) * .1; }
        for (; n < NA; n++) pa.fill(0, n * 3, n * 3 + 3);
        ga.attributes.position.needsUpdate = true; atr.visible = atr.material.opacity > .02;
        etiquetas.children.forEach(s => { const g = s.userData.de; g.getWorldPosition(s.position); s.position.y += g.userData.r * red.scale.x + .42; s.position.z += .2; });
      } else {
        tm += dt; uN.uS.value = suave(.7, 3, tm); mol.rotation.y = Math.sin(t * .32) * (val.molecula === 'CH4' || val.molecula === 'NH3' ? .75 : .32); mol.rotation.x = val.molecula === 'NH3' ? .12 : 0; mol.scale.setScalar(mez(.8, 1.18, suave(0, .7, tm)));
        for (const s of compartidos) { const t2 = .5 + s.corr * uN.uS.value, a = t * 3.2 + s.f, rad = s.rad * (.75 + .25 * Math.sin(t * 2 + s.f)); s.e.position.lerpVectors(s.a, s.b, t2 + Math.sin(a * .7) * .09).addScaledVector(s.o1, Math.cos(a) * rad).addScaledVector(s.o2, Math.sin(a) * rad); }
        for (const p of paresM) p.pe.forEach((e, k) => e.position.copy(p.base).addScaledVector(p.lado, (k - .5) * .24 * Math.cos(t * 3 + p.f)).addScaledVector(p.dir, Math.sin(t * 3 + p.f + k * 3.14) * .12));
      }
    },
    destruir() { geos.forEach(g => g.dispose()); }
  };
}
