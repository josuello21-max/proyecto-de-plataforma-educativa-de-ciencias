// Constructor de átomos: núcleo que tiembla, nube de probabilidad |R(r)|²r² o capas de Bohr, y la tabla periódica.
import { azar, lim, mez, fmt, suave, lienzo, matriz, texturaPunto, rotulo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { ELEM, configuracion, capas, zef } from '../modelos/quimica.js';

// Neutrones del isótopo más abundante de cada elemento (índice = Z)
const ABUND = [0, 0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).replace(/\d/g, d => SUPER[d]);
const COLSUB = { '1s': '#52d6ff', '2s': '#4f86ff', '2p': '#b06bff', '3s': '#ffb347', '3p': '#ff6470', '4s': '#57f2a0' };
// Parte radial hidrogenoide (r en radios de Bohr, z = carga nuclear efectiva)
const RAD = {
  '1s': (r, z) => Math.exp(-z * r), '2s': (r, z) => (2 - z * r) * Math.exp(-z * r / 2), '2p': (r, z) => z * r * Math.exp(-z * r / 2),
  '3s': (r, z) => { const p = z * r; return (27 - 18 * p + 2 * p * p) * Math.exp(-p / 3); }, '3p': (r, z) => { const p = z * r; return p * (6 - p) * Math.exp(-p / 3); },
  '4s': (r, z) => { const p = z * r; return (192 - 144 * p + 24 * p * p - p * p * p) * Math.exp(-p / 4); }
};
// Categorías y posición en la tabla: [columna, fila]
const CAT = { nm: ['#3f9b6a', 'No metal'], gn: ['#7a55b8', 'Gas noble'], al: ['#d0563c', 'Metal alcalino'], at: ['#d99a2b', 'Alcalinotérreo'], md: ['#2a8f96', 'Metaloide'], ha: ['#3b72c4', 'Halógeno'], ot: ['#6c7686', 'Otro metal'] };
const TAB = [null, ['nm', 0, 0], ['gn', 7, 0], ['al', 0, 1], ['at', 1, 1], ['md', 2, 1], ['nm', 3, 1], ['nm', 4, 1], ['nm', 5, 1], ['ha', 6, 1], ['gn', 7, 1], ['al', 0, 2], ['at', 1, 2], ['ot', 2, 2], ['md', 3, 2], ['nm', 4, 2], ['nm', 5, 2], ['ha', 6, 2], ['gn', 7, 2], ['al', 0, 3], ['at', 1, 3]];

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  escena.background = new THREE.Color(0x03060f); escena.add(fondo(0x02040b, 0x0b1a38, 0x1d1036, .85));
  escena.environment = esc.entorno({ arriba: 0x54709c, abajo: 0x140d20, luces: [[6, 7, 8, 5, 4, 0xfff2e0, 14], [-8, 1, 3, 2, 8, 0x5aa8ff, 9], [3, -6, -6, 8, 2, 0xc060ff, 6]], fuerza: .55 });
  const luz = new THREE.DirectionalLight(0xfff1e2, 2.6); luz.position.set(4, 6, 8); escena.add(luz, new THREE.HemisphereLight(0x8fb4ff, 0x20102a, .5));
  esc.bloom.strength = .5; esc.bloom.threshold = 1.05; esc.bloom.radius = .55; esc.fin.uniforms.uVin.value = .7; esc.dof.uniforms.uAp.value = .35;
  const CEN = new THREE.Vector3(0, 1.1, 0), R = azar(11), val = { p: 6, n: 6, e: 6, vista: 'nube' };
  const atomo = new THREE.Group(); atomo.position.copy(CEN); escena.add(atomo);

  // ——— Núcleo ———
  const RN = .135, geoN = new THREE.SphereGeometry(RN, 28, 20);
  const nucleones = color => { const m = new THREE.InstancedMesh(geoN, new THREE.MeshPhysicalMaterial({ color, roughness: .28, clearcoat: 1, clearcoatRoughness: .15, emissive: color, emissiveIntensity: .22 }), 30); m.frustumCulled = false; atomo.add(m); return m; };
  const prot = nucleones(0xff3b30), neut = nucleones(0x9fb0c8), luzN = new THREE.PointLight(0xff8a60, 2, 6, 2); atomo.add(luzN);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xff7a50, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending })); atomo.add(halo);
  let nuc = [], radioN = .2;
  function armarNucleo() {
    const A = val.p + val.n, r = azar(100 + A), pos = Array.from({ length: A }, () => new THREE.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(RN * Math.cbrt(A) * 2)), d = new THREE.Vector3();
    for (let it = 0; it < 90; it++) { for (let i = 0; i < A; i++) for (let j = i + 1; j < A; j++) { d.subVectors(pos[j], pos[i]); const L = d.length() || 1e-3, min = RN * 1.7; if (L < min) { d.multiplyScalar((min - L) / L * .5); pos[i].sub(d); pos[j].add(d); } } if (it < 80) pos.forEach(q => q.multiplyScalar(.955)); }
    const tipo = Array.from({ length: A }, (_, i) => i < val.p); for (let i = A - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [tipo[i], tipo[j]] = [tipo[j], tipo[i]]; }
    nuc = pos.map((q, i) => ({ q, p: tipo[i], f: r() * 6.283 })); prot.count = val.p; neut.count = val.n; radioN = A ? Math.max(...pos.map(q => q.length())) + RN : .1;
  }

  // ——— Nube de probabilidad ———
  const NE = 1400, MAX = 20 * NE, gn = new THREE.BufferGeometry(), aPos = new Float32Array(MAX * 3), aDe = new Float32Array(MAX * 3), aCol = new Float32Array(MAX * 3), aS = new Float32Array(MAX), aI = new Float32Array(MAX);
  for (let i = 0; i < MAX; i++) aS[i] = R();
  for (const [n, a, k] of [['position', aPos, 3], ['aDe', aDe, 3], ['aCol', aCol, 3], ['aS', aS, 1], ['aI', aI, 1]]) gn.setAttribute(n, new THREE.BufferAttribute(a, k));
  const uN = { uMix: { value: 1 }, uT: { value: 0 }, uF: { value: 1 } };
  const capaPuntos = (tam, alfa) => { const m = new THREE.Points(gn, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uN, uTam: { value: tam }, uA: { value: alfa } },
    vertexShader: 'attribute vec3 aDe,aCol;attribute float aS,aI;uniform float uMix,uT,uTam,uF;varying vec3 vC;varying float vA;void main(){float k=smoothstep(0.,1.,clamp(uMix*1.5-aS*.5,0.,1.));vec3 p=mix(aDe,position,k);p+=.035*sin(uT*(1.5+aS*3.)+vec3(aS*40.,aS*77.,aS*131.));vC=aCol;vA=aI*uF*(.55+.45*sin(uT*(1.+aS*4.)+aS*190.));vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=min(uTam*900./-q.z,90.);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'uniform float uA;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,uA*vA*smoothstep(.5,0.,d));}' })); m.frustumCulled = false; atomo.add(m); return m; };
  const fina = capaPuntos(.052, .62), gas = capaPuntos(.42, .014);
  let cuenta = 0, radios = [], curvas = [], rMax = 8;
  const dibujoR = r => radioN * .7 + .22 + Math.sqrt(r) * 1.02; // compresión de raíz para que quepan todas las capas
  function armarNube() {
    const k = uN.uMix.value, s = x => { const t = lim(k * 1.5 - x * .5, 0, 1); return t * t * (3 - 2 * t); };
    for (let i = 0; i < MAX; i++) { const t = s(aS[i]), j = i * 3; if (i < cuenta) for (let c = 0; c < 3; c++) aDe[j + c] = mez(aDe[j + c], aPos[j + c], t); else aDe.set([(R() - .5) * .3, (R() - .5) * .3, (R() - .5) * .3], j); }
    const cfg = configuracion(val.e), col = new THREE.Color(), rnd = azar(7 + val.p * 31 + val.e); let n = 0; radios = []; curvas = [];
    for (const o of cfg) {
      const id = o.n, z = zef(val.p, cfg, o), top = (o.N * o.N * 3.2 + 7) / z, M = 700, cdf = new Float32Array(M + 1), D = new Float32Array(M + 1);
      for (let i = 1; i <= M; i++) { const r = i / M * top, f = RAD[id](r, z) * r; D[i] = f * f; cdf[i] = cdf[i - 1] + D[i]; }
      const inv = u => { let a = 0, b = M; const x = u * cdf[M]; while (b - a > 1) { const m = (a + b) >> 1; cdf[m] < x ? a = m : b = m; } return (a + (x - cdf[a]) / (cdf[b] - cdf[a] || 1)) / M * top; };
      const rm = inv(.5); radios.push({ id, N: o.N, r: rm, z }); curvas.push({ id, k: o.k, top, D: D.map(v => v / cdf[M] * M / top) }); col.set(COLSUB[id]);
      const inten = lim(dibujoR(rm) / 2.3, .2, 1);
      for (let el = 0; el < o.k; el++) for (let q = 0; q < NE; q++, n++) {
        const r = dibujoR(inv(rnd())); let x, y, zz;
        const fi = rnd() * 6.283;
        if (o.l === 0) { const c = rnd() * 2 - 1, se = Math.sqrt(1 - c * c); x = se * Math.cos(fi); y = c; zz = se * Math.sin(fi); }
        else { // |cos θ|² alrededor de cada eje p; los electrones se reparten según Hund
          const eje = el % 3, c = Math.cbrt(rnd() * 2 - 1), se = Math.sqrt(1 - c * c), a = se * Math.cos(fi), b = se * Math.sin(fi);
          [x, y, zz] = eje === 0 ? [c, a, b] : eje === 1 ? [a, c, b] : [a, b, c];
        }
        const j = n * 3; aPos[j] = x * r; aPos[j + 1] = y * r; aPos[j + 2] = zz * r; const blanco = rnd() < .06 ? .55 : 0; aCol[j] = col.r + blanco; aCol[j + 1] = col.g + blanco; aCol[j + 2] = col.b + blanco; aI[n] = inten;
      }
    }
    cuenta = n; gn.setDrawRange(0, n); for (const a of ['position', 'aDe', 'aCol', 'aI']) gn.attributes[a].needsUpdate = true; uN.uMix.value = 0;
    rMax = radios.length ? Math.max(...curvas.map((c, i) => Math.min(c.top, radios[i].r * 2.6))) : 8;
  }

  // ——— Capas (modelo de Bohr) ———
  const bohr = new THREE.Group(); bohr.rotation.x = -.42; atomo.add(bohr);
  const RC = i => .9 + i * .56, COLC = [0x52d6ff, 0xb06bff, 0xffb347, 0x57f2a0];
  const anillos = COLC.map((c, i) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(RC(i), .013, 8, 180), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25), transparent: true, opacity: .75 })); const d = new THREE.Mesh(new THREE.RingGeometry(RC(i) - .14, RC(i) + .14, 128), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); g.add(t, d); bohr.add(g); return g; });
  const elec = new THREE.InstancedMesh(new THREE.SphereGeometry(.095, 24, 16), new THREE.MeshStandardMaterial({ color: 0x8fe4ff, emissive: 0x39bfff, emissiveIntensity: 1.7, roughness: .3 }), 20); elec.frustumCulled = false; bohr.add(elec);
  const NC = 14, cg = new THREE.BufferGeometry(), cp = new Float32Array(20 * NC * 3), cc = new Float32Array(20 * NC * 3); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  for (let i = 0; i < 20 * NC; i++) { const f = (1 - (i % NC) / NC) ** 1.6; cc.set([.2 * f, .7 * f, f], i * 3); }
  const cola = new THREE.Points(cg, new THREE.PointsMaterial({ size: .16, map: texturaPunto(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); cola.frustumCulled = false; bohr.add(cola);
  const rot = {}, etiquetas = new THREE.Group(); bohr.add(etiquetas);
  let ocup = [];
  function armarCapas() {
    ocup = capas(val.e); anillos.forEach((a, i) => a.visible = i < ocup.length); etiquetas.clear();
    ocup.forEach((n, i) => { const txt = `${'KLMN'[i]}: ${n}`, s = rot[txt] ??= rotulo(txt, { tam: .46, fondo: 'rgba(8,16,36,.94)', color: '#bfe6ff' }), a = 1.5708; s.material.depthWrite = true; s.material.alphaTest = .4; s.material.color.setScalar(.62); s.position.set(Math.cos(a) * RC(i), Math.sin(a) * RC(i), .05); etiquetas.add(s); });
  }

  // ——— Tabla periódica ———
  const tabla = new THREE.Group(); tabla.position.set(0, -2.98, -.6); tabla.rotation.x = -.32; escena.add(tabla);
  const PASO = .8, cajaT = new THREE.BoxGeometry(.72, .72, .1), fichas = [];
  for (let Z = 1; Z <= 20; Z++) {
    const [c, cx, cy] = TAB[Z], [s, nombre, masa] = ELEM[Z];
    const t = lienzo(256, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, CAT[c][0]); gr.addColorStop(1, '#0c1226'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 6; g.strokeRect(5, 5, 246, 246); g.fillStyle = '#cfd4e2'; g.font = '600 38px Figtree,sans-serif'; g.fillText(Z, 18, 46); g.textAlign = 'right'; g.font = '500 28px Figtree,sans-serif'; g.fillText(fmt(masa, 2), 238, 44); g.textAlign = 'center'; g.font = '800 112px Figtree,sans-serif'; g.fillText(s, 128, 164); g.font = '600 34px Figtree,sans-serif'; g.fillText(nombre, 128, 222, 232); });
    const lado = new THREE.MeshStandardMaterial({ color: CAT[c][0], roughness: .4, metalness: .4 }), cara = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .06, roughness: .7 });
    const m = new THREE.Mesh(cajaT, [lado, lado, lado, lado, cara, lado]); m.position.set((cx - 3.5) * PASO, (1.5 - cy) * PASO, 0); m.userData.Z = Z; tabla.add(m); fichas.push(m);
  }
  const marco = new THREE.Mesh(new THREE.TorusGeometry(.53, .022, 8, 4).rotateZ(Math.PI / 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.2, 2.6) })); tabla.add(marco);
  const mot = polvo(320, [18, 10, 9], 0x8fc4ff, .03, .45); mot.position.set(0, -3.5, -2); escena.add(mot);

  const esEstable = () => val.p > 0 && ELEM[val.p][3].includes(val.n);
  function actualizar(que) { if (que !== 'e') armarNucleo(); armarNube(); armarCapas(); }
  actualizar(); uN.uMix.value = 1;
  const cargar = Z => { val.p = Z; val.n = ABUND[Z]; val.e = Z; actualizar(); };
  let vista = 0, golpe = 0;
  const esferaNube = new THREE.Sphere(CEN, 2.4), esferaNuc = new THREE.Sphere(CEN, .5), pt = new THREE.Vector3();
  const tocado = ray => ray.intersectObjects(fichas)[0]?.object;

  return {
    ambiente: 'molecular', valores: val,
    camaras: { inicio: { pos: [0, 1.0, 11.6], mira: [0, -.42, 0], fov: 42 }, nucleo: { pos: [.5, 1.35, 2.5], mira: [0, 1.1, 0], fov: 40 }, nube: { pos: [3.4, 2.5, 7.6], mira: [0, 1.1, 0], fov: 42 }, tabla: { pos: [0, -1.5, 6.4], mira: [0, -2.98, -.6], fov: 42 } },
    puntos: [{ id: 'nucleo', n: 'Núcleo', p: () => [radioN * .7, 1.1 + radioN * .7, radioN * .5], cam: 'nucleo' }, { id: 'nube', n: 'Electrones', p: () => val.vista === 'capas' ? [RC(Math.max(0, ocup.length - 1)) * .72, 1.1 - RC(Math.max(0, ocup.length - 1)) * .62, .3] : [-1.55, 2.35, .4], cam: 'nube' }, { id: 'tabla', n: 'Tabla periódica', p: [-3.35, -2.2, -.3], cam: 'tabla' }],
    controles: [{ id: 'p', t: 'r', n: 'Protones', min: 0, max: 20, paso: 1, d: 0 }, { id: 'n', t: 'r', n: 'Neutrones', min: 0, max: 28, paso: 1, d: 0 }, { id: 'e', t: 'r', n: 'Electrones', min: 0, max: 20, paso: 1, d: 0 }, { id: 'vista', t: 'o', n: 'Vista', op: [['nube', 'Nube cuántica'], ['capas', 'Capas']] }, { id: 'estable', t: 'b', n: 'Hacerlo estable y neutro', pri: 1 }],
    poner(k, v) {
      if (k === 'estable') { cargar(Math.max(1, val.p)); audio.efecto('enlace'); return true; }
      if (k === 'vista') { val.vista = v; audio.efecto('toque'); return true; }
      const x = lim(Math.round(+v), 0, k === 'n' ? 28 : 20); if (x === val[k]) return; const antes = esEstable(); val[k] = x; actualizar(k); golpe = 1; audio.efecto(k === 'e' ? 'clic' : 'burbuja');
      if (k !== 'e' && antes && !esEstable() && val.p) avisar('Con esa combinación el núcleo no es estable: es radiactivo o ni siquiera llega a formarse.', 5);
    },
    estado() { const c = val.p - val.e; return { ...val, carga: c, simbolo: ELEM[val.p]?.[0] ?? '', estable: esEstable(), capas: capas(val.e) }; },
    lecturas() {
      const E = ELEM[val.p], c = val.p - val.e, A = val.p + val.n, cfg = configuracion(val.e);
      return [['Elemento', E ? `${E[1]} · ${sup(A)}${E[0]}` : 'ninguno (sin protones)'], ['Z (protones) / A (másico)', `${val.p} / ${A}`], ['Carga neta', c === 0 ? '0 · átomo neutro' : `${c > 0 ? '+' : '−'}${Math.abs(c)} e · ${c > 0 ? 'catión' : 'anión'}${Math.abs(c) > 3 ? ' (no natural)' : ''}`], ['Configuración', cfg.map(o => o.n + sup(o.k)).join(' ') || 'sin electrones'], ['Electrones por capa', capas(val.e).join(' · ') || '—'], ['Núcleo', !A ? 'vacío' : esEstable() ? 'estable' : 'inestable']];
    },
    grafica: {
      titulo: 'Probabilidad radial r²|R(r)|² (r en radios de Bohr)', get leyenda() { return curvas.map(c => [c.id, COLSUB[c.id]]); },
      dibujar(g, w, h) {
        g.strokeStyle = 'rgba(160,190,255,.18)'; g.lineWidth = 1; g.fillStyle = 'rgba(200,215,255,.7)'; g.font = '10px Figtree,sans-serif';
        const paso = rMax > 12 ? 5 : rMax > 5 ? 2 : rMax > 2 ? 1 : .5; for (let r = 0; r < rMax; r += paso) { const x = r / rMax * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h - 12); g.stroke(); g.fillText(fmt(r, paso < 1 ? 1 : 0), x + 2, h - 2); }
        // eje vertical en escala de raíz para que se vean las capas externas
        const en = (c, r) => { const i = r / c.top * 700; return i >= 700 ? 0 : c.D[Math.floor(i)] * c.k; }; const max = Math.sqrt(Math.max(1e-6, ...curvas.map(c => Math.max(...c.D) * c.k)));
        for (const c of curvas) { g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, (h - 14) - Math.sqrt(en(c, x / w * rMax)) / max * (h - 20)); g.strokeStyle = COLSUB[c.id]; g.lineWidth = 2; g.stroke(); g.lineTo(w, h - 14); g.lineTo(0, h - 14); g.globalAlpha = .14; g.fillStyle = COLSUB[c.id]; g.fill(); g.globalAlpha = 1; }
      }
    },
    tocar(ray) {
      const f = tocado(ray); if (f) { cargar(f.userData.Z); golpe = 1; audio.efecto('enlace'); refrescar(); avisar(`${ELEM[val.p][1]}: ${CAT[TAB[val.p][0]][1].toLowerCase()}, número atómico ${val.p}.`, 3); return; }
      if (ray.ray.intersectSphere(esferaNuc, pt)) return 'nucleo'; if (ray.ray.intersectSphere(esferaNube, pt)) return 'nube';
    },
    sobre: ray => !!tocado(ray) || !!ray.ray.intersectSphere(esferaNuc, pt),
    tick(dt, t) {
      uN.uT.value = t; uN.uMix.value = Math.min(1, uN.uMix.value + dt * 1.1); golpe = Math.max(0, golpe - dt * 2);
      vista = mez(vista, val.vista === 'capas' ? 1 : 0, 1 - Math.exp(-dt * 6));
      const cerca = suave(1.8, 8, camara.position.distanceTo(CEN)); uN.uF.value = (1 - vista) * mez(.1, 1, cerca);
      fina.visible = gas.visible = vista < .99; fina.rotation.y = gas.rotation.y = .5 + Math.sin(t * .11) * .45; fina.rotation.x = gas.rotation.x = .18;
      bohr.visible = vista > .01; bohr.scale.setScalar(.6 + .4 * vista);
      // núcleo: temblor, más violento si es inestable
      const est = esEstable(), amp = (est ? .009 : .032) + golpe * .03; let ip = 0, iN = 0;
      for (const o of nuc) { const q = o.q, m = matriz(q.x + Math.sin(t * 23 + o.f) * amp, q.y + Math.sin(t * 29 + o.f * 2) * amp, q.z + Math.sin(t * 19 + o.f * 3) * amp); o.p ? prot.setMatrixAt(ip++, m) : neut.setMatrixAt(iN++, m); }
      prot.instanceMatrix.needsUpdate = neut.instanceMatrix.needsUpdate = true; prot.rotation.y = neut.rotation.y = t * .35; prot.rotation.x = neut.rotation.x = t * .17;
      const late = est ? 0 : .5 + .5 * Math.sin(t * 7); halo.visible = nuc.length > 0; halo.scale.setScalar(radioN * (3.2 + late * 1.6)); halo.material.color.set(est ? 0xff9a60 : 0xd8ff4a); halo.material.opacity = est ? .16 : .2 + late * .25; luzN.intensity = 1.5 + late * 4;
      // electrones en órbita
      let i = 0; const M = matriz();
      ocup.forEach((n, c) => { for (let j = 0; j < n; j++, i++) { const a = j / n * 6.283 + t * (1.25 - c * .24); elec.setMatrixAt(i, M.makeTranslation(Math.cos(a) * RC(c), Math.sin(a) * RC(c), 0)); for (let q = 0; q < NC; q++) { const b = a - q * .045 / (1 + c * .35); cp.set([Math.cos(b) * RC(c), Math.sin(b) * RC(c), 0], (i * NC + q) * 3); } } });
      elec.count = i; elec.instanceMatrix.needsUpdate = true; cg.setDrawRange(0, i * NC); cg.attributes.position.needsUpdate = true;
      fichas.forEach(f => { const si = f.userData.Z === val.p; f.position.z = mez(f.position.z, si ? .3 : 0, 1 - Math.exp(-dt * 7)); f.material[4].emissiveIntensity = si ? .55 + Math.sin(t * 3) * .1 : .1; });
      marco.visible = val.p > 0; if (val.p) { const f = fichas[val.p - 1]; marco.position.set(f.position.x, f.position.y, f.position.z + .07); }
      mot.userData.u.t.value = t;
    }
  };
}
