// Cariotipo: cromosomas con bandas G sobre una mesa de luz y, en la célula, la meiosis que forma los gametos.
import { azar, ruido, matriz, unir, lienzo, detallar, lim, mez, suave, fmt, organico } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { CROMOSOMAS, ACROCENTRICOS, CASOS, juego, total, gametos, distintos, riesgo21, TABLA } from '../modelos/cariotipo.js';

const ESC = 2.25 / 249;                                   // unidades de escena por millón de pares de bases
const FILAS = [-3.2, -.86, .93, 2.78];                    // línea de centrómeros de cada fila
const CASILLA = (() => { const p = []; const f = (fila, xs) => xs.forEach(x => p.push([x, FILAS[fila]])); f(0, [-4.6, -2.85, -1.1, 1.75, 3.7]); f(1, [-4.65, -3.1, -1.55, 0, 1.55, 3.1, 4.65]); f(2, [-4.4, -2.72, -1.04, .9, 2.58, 4.26]); f(3, [-4.5, -2.9, -.95, .65, 3.7]); return p; })();
const GRUPOS = [['A', 0, -5.9], ['B', 0, .35], ['C', 1, -5.9], ['D', 2, -5.9], ['E', 2, -.07], ['F', 3, -5.9], ['G', 3, -2], ['sexuales', 3, 1.5]];
const NOTAS = { 1: 'el más largo: unos 249 millones de pares de bases.', 21: 'el autosoma más corto: unos 47 millones de pares de bases.', X: 'cromosoma sexual mediano, con muchos genes.', Y: 'cromosoma sexual pequeño, con pocos genes.' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(8);
  escena.background = new THREE.Color(0x0a0f1c);
  escena.environment = esc.entorno({ arriba: 0x9db4d8, abajo: 0x182030, luces: [[5, 10, 6, 8, 5, 0xfff2e0, 9], [-10, 4, 2, 3, 8, 0x7fc4ff, 6], [6, 3, -9, 8, 3, 0xff9ac0, 3]], fuerza: .55 });
  const L = new THREE.DirectionalLight(0xfff0dd, 1.6); L.position.set(-5, 10, 4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 30 }); L.shadow.bias = -.0004; L.shadow.normalBias = .02;
  escena.add(L, new THREE.HemisphereLight(0xcfe0ff, 0x201828, .7));
  esc.dof.uniforms.uAp.value = .2; esc.bloom.strength = .22; esc.bloom.threshold = 1.5; esc.fin.uniforms.uVin.value = .5;

  const val = { caso: '46XX', falla: 'ninguna', edad: 25 };
  const vistos = new Set();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const mesa = new THREE.Group(), celula = new THREE.Group(); celula.position.set(40, 0, 0); celula.visible = false; escena.add(mesa, celula);
  const malla = (geo, mat, padre, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const caja = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 10 }).rotateX(-Math.PI / 2); };

  // ═══════════ MESA DE LUZ ═══════════
  const ANCHO = 12.6, HONDO = 9.1, CZ = -.1;
  malla(caja(ANCHO + .7, .5, HONDO + .7, .4), std(0x2b3240, { metalness: .85, roughness: .32 }), mesa, 0, -.66, CZ);
  malla(caja(ANCHO + .18, .05, HONDO + .18, .2), std(0xb9c4d2, { metalness: 1, roughness: .25 }), mesa, 0, -.13, CZ);
  const PX = 110, hoja = lienzo(Math.round(ANCHO * PX), Math.round(HONDO * PX), () => { });
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, HONDO).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: hoja, color: new THREE.Color(1.14, 1.14, 1.14) })); luz.position.set(0, 0, CZ); mesa.add(luz);
  const recibe = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, HONDO).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2, color: 0x1a1040 })); recibe.position.set(0, .004, CZ); recibe.receiveShadow = true; mesa.add(recibe);
  malla(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), detallar(std(0x1b2232, { roughness: .6, metalness: .2 }), { escala: 2, color2: 0x121826, contraste: 1.2, relieve: .004 }), mesa, 0, -.74, 0);
  for (const [x, c] of [[-5.9, 0x58ffa0], [-5.55, 0xffc04a]]) malla(new THREE.SphereGeometry(.06, 16, 10), std(c, { emissive: c, emissiveIntensity: 1.4 }), mesa, x, -.28, CZ + HONDO / 2 + .37);
  { const perilla = malla(new THREE.CylinderGeometry(.2, .2, .18, 32), std(0xcfd8e4, { metalness: 1, roughness: .3 }), mesa, 5.8, -.32, CZ + HONDO / 2 + .42); perilla.rotation.x = Math.PI / 2; }
  // lupa y pinzas sobre el borde
  { const lupa = new THREE.Group(); lupa.position.set(7.5, -.6, 1.6); lupa.rotation.y = -.5; mesa.add(lupa);
    const aro = malla(new THREE.TorusGeometry(.85, .09, 16, 64).rotateX(Math.PI / 2), std(0xd2a750, { metalness: 1, roughness: .25 }), lupa, 0, .1, 0);
    const lente = new THREE.Mesh(new THREE.SphereGeometry(.83, 48, 16).scale(1, .12, 1), new THREE.MeshPhysicalMaterial({ color: 0x223044, transparent: true, opacity: .22, roughness: .02, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false })); lente.position.y = .1; lupa.add(lente);
    malla(new THREE.CylinderGeometry(.11, .15, 1.5, 20).rotateX(Math.PI / 2), std(0x3a1e10, { roughness: .3 }), lupa, 0, .1, 1.65);
    const pinza = new THREE.Group(); pinza.position.set(-7.4, -.66, 1.2); pinza.rotation.y = .25; mesa.add(pinza); const ac = std(0xcfd6dc, { metalness: 1, roughness: .22 });
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(0, .06, 2), V(s * .2, .06, .8), V(s * .22, .06, -.4), V(s * .03, .05, -1.5)]); malla(new THREE.TubeGeometry(c, 40, .05, 10), ac, pinza); } }

  // ═══════════ CROMOSOMAS ═══════════
  const OSC = new THREE.Color(0x150640), CLA = new THREE.Color(0x9f86d4), CEN = new THREE.Color(0x5a3a92);
  const geos = {};
  /** Dos cromátidas hermanas unidas por el centrómero; el brazo corto hacia −z y el centrómero en el origen. */
  const geometria = (tipo, una = false) => geos[tipo + una] ??= (() => {
    const c = CROMOSOMAS[tipo], L2 = c.largo * ESC, NS = Math.round(40 + L2 * 70), NL = 14, P = [], C = [], I = [], col = new THREE.Color(), acro = ACROCENTRICOS.includes(tipo);
    const banda = s => { let k = 0; for (const [a, b, f] of c.bandas) k = Math.max(k, f * suave(a - .008, a + .008, s) * (1 - suave(b - .008, b + .008, s))); return k; };
    for (const lado of una ? [0] : [-1, 1]) {
      const base = P.length / 3;
      for (let i = 0; i <= NS; i++) {
        const s = i / NS, d = (s - c.cen) * L2, fin = Math.min(s, 1 - s) * L2, cen = Math.exp(-((d / .075) ** 2));
        let r = .093 * Math.sqrt(Math.max(0, Math.min(1, fin / .085) * (2 - Math.min(1, fin / .085)))) * (1 - .36 * cen) * (1 + .05 * ruido(s * L2 * 13, lado * 3, +tipo || 30));
        if (acro) r *= 1 - .68 * Math.exp(-(((s - c.cen * .4) / (c.cen * .14)) ** 2)); // tallo y satélite del brazo corto
        const x = lado * (.088 - .045 * cen) * (acro && s < c.cen * .5 ? .85 : 1), k = banda(s);
        for (let j = 0; j <= NL; j++) {
          const a = j / NL * 6.2832, g = 1 + .07 * ruido(a * 2.5, s * L2 * 24, lado);
          P.push(x + Math.cos(a) * r * g, Math.sin(a) * r * g, d);
          col.copy(CLA).lerp(OSC, lim(k * (1 + .3 * ruido(a * 4, s * L2 * 30, 2)) + .1 * ruido(s * L2 * 21, a * 2), 0, 1)).lerp(CEN, cen * .5); C.push(col.r, col.g, col.b);
        }
      }
      for (let i = 0; i < NS; i++) for (let j = 0; j < NL; j++) { const a = base + i * (NL + 1) + j, b = a + NL + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  })();
  const material = (tinte = 0xffffff) => {
    const u = { uBend: { value: 0 } }, m = new THREE.MeshPhysicalMaterial({ color: tinte, vertexColors: true, roughness: .45, clearcoat: .5, clearcoatRoughness: .35, envMapIntensity: .5 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBend;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=uBend*position.z*position.z;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.6);totalEmissiveRadiance+=vec3(.42,.24,.62)*fr*.35;'); };
    m.customProgramCacheKey = () => 'cromosoma'; m.userData.u = u; return m;
  };

  let crom = [], reloj = 0, modo = 'suelto', semilla = 3, marcado = null, marcaT = 0;
  /** Reparto desordenado: una «extensión» de metafase sobre la mesa. */
  const repartir = () => {
    const Q = azar(semilla), celdas = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) celdas.push([(i - 4) * 1.22 + (j % 2 ? .3 : -.3), (j - 2.5) * 1.32 + CZ]);
    for (let i = celdas.length - 1; i > 0; i--) { const k = Math.floor(Q() * (i + 1)); [celdas[i], celdas[k]] = [celdas[k], celdas[i]]; }
    crom.forEach((c, i) => { const [x, z] = celdas[i], largo = CROMOSOMAS[c.tipo].largo * ESC; c.suelto = { x: lim(x + (Q() - .5) * .4, -5.4, 5.4), z: lim(z + (Q() - .5) * .4, CZ - 3.6, CZ + 3.6), a: Q() * 6.2832, bend: (Q() - .5) * .5 / Math.max(.8, largo), y: .1 + (i % 7) * .012 }; });
  };
  const ubicar = () => {
    const n = {}; crom.forEach(c => { n[c.casilla] = (n[c.casilla] ?? 0) + 1; });
    const i = {}; crom.forEach(c => { const k = i[c.casilla] = (i[c.casilla] ?? -1) + 1, [x, z] = CASILLA[c.casilla], paso = n[c.casilla] > 2 ? .43 : c.casilla === 22 ? .6 : .52; c.orden = { x: x + (k - (n[c.casilla] - 1) / 2) * paso, z, a: 0, bend: 0, y: .1 }; });
  };
  const colocar = (c, o) => { c.m.position.set(o.x, o.y, o.z); c.m.rotation.y = o.a; c.m.material.userData.u.uBend.value = o.bend; };
  const rehacer = () => {
    for (const c of crom) { mesa.remove(c.m); c.m.material.dispose(); }
    crom = juego(val.caso).map(c => { const m = new THREE.Mesh(geometria(c.tipo), material()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; mesa.add(m); return { ...c, m, k: 0 }; });
    semilla = 3 + Object.keys(CASOS).indexOf(val.caso) * 17; repartir(); ubicar(); modo = 'suelto'; reloj = 0; crom.forEach(c => colocar(c, c.suelto)); pintar();
  };
  const colocados = () => { if (modo !== 'orden') return 0; let n = 0; for (let k = 0; k < 23; k++) if (reloj >= k * .26 + .9) n++; return n; };
  const completo = () => colocados() === 23;
  const diferente = () => val.caso === '47+21' ? 20 : val.caso === '45X' || val.caso === '47XXY' ? 22 : -1;

  let pintado = '';
  const pintar = () => {
    const n = colocados(), clave = val.caso + n; if (clave === pintado) return; pintado = clave;
    const { g, c } = hoja.userData, W = c.width, H = c.height, X = x => (x / ANCHO + .5) * W, Y = z => ((z - CZ) / HONDO + .5) * H;
    const gr = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * .68); gr.addColorStop(0, '#fbfdfd'); gr.addColorStop(.7, '#eaf1f5'); gr.addColorStop(1, '#c3d2de'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(90,125,160,.12)'; g.lineWidth = 1.5; for (let x = 0; x < W; x += PX / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += PX / 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const abajo = [1.62, 1.3, 1.14, 1.18];
    CASILLA.forEach(([x, z], k) => {
      const fila = FILAS.indexOf(z), ancho = k === 22 ? 1.9 : 1.34, y = Y(z + abajo[fila] - .02), puesto = n > k, dif = n === 23 && k === diferente();
      if (dif) { const h = g.createRadialGradient(X(x), Y(z + .15), 10, X(x), Y(z + .15), PX * 1.15); h.addColorStop(0, 'rgba(255,190,70,.75)'); h.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = h; g.beginPath(); g.ellipse(X(x), Y(z + .15), PX * .9, PX * 1.15, 0, 0, 7); g.fill(); }
      g.setLineDash([7, 9]); g.strokeStyle = 'rgba(80,100,150,.34)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x - ancho / 2), Y(z)); g.lineTo(X(x + ancho / 2), Y(z)); g.stroke(); g.setLineDash([]);
      g.strokeStyle = puesto ? '#3a2a78' : 'rgba(60,80,120,.5)'; g.lineWidth = puesto ? 5 : 3; g.beginPath(); g.moveTo(X(x - ancho / 2 + .18), y - 30); g.lineTo(X(x + ancho / 2 - .18), y - 30); g.stroke();
      g.fillStyle = puesto ? '#22164e' : '#5a6a8a'; g.font = '800 40px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(k < 22 ? String(k + 1) : [...new Set(CASOS[val.caso].sexo)].length > 1 ? 'X  Y' : 'X', X(x), y);
    });
    g.fillStyle = 'rgba(40,60,100,.55)'; g.textAlign = 'left'; g.font = '700 30px Figtree, sans-serif';
    for (const [t, fila, x] of GRUPOS) g.fillText(t === 'sexuales' ? 'sexuales' : t, X(x), Y(FILAS[fila] - [.9, .42, .3, .42][fila]));
    g.font = '700 27px Figtree, sans-serif'; g.textAlign = 'right'; g.fillText(`${n} de 23 pares`, W - 30, H - 30); g.textAlign = 'left'; g.fillText(`${total(val.caso)} cromosomas`, 30, H - 30);
    hoja.needsUpdate = true;
  };

  // ═══════════ CÉLULA EN MEIOSIS ═══════════
  celula.add(fondo(0x060a1e, 0x182a5c, 0x4a1e52, .95));
  const motas = polvo(260, [20, 12, 10], 0xb8d8ff, .03, .45); motas.position.y = -6; celula.add(motas);
  { const l = new THREE.PointLight(0xbfd8ff, 26, 30, 2); l.position.set(-3, 3, 6); const l2 = new THREE.PointLight(0xff8ab8, 18, 30, 2); l2.position.set(5, -3, 4); celula.add(l, l2); }
  const membrana = () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), organico(0x2f7f9f, { borde: 0x9ff0ff, fb: 1, opaco: .12, rug: .18, capa: .9, relieve: .03, escala: 4 })); m.renderOrder = 3; celula.add(m); return m; };
  const madre = membrana(), hijas = [membrana(), membrana()], nietas = [0, 1, 2, 3].map(membrana);
  const MAMA = 0xff6a9a, PAPA = 0x4ac8ff;
  // cromosomas dibujados: par grande (representa a los otros 22 pares) y par 21; cada uno con sus dos cromátidas
  const crema = (tipo, color, escala) => [0, 1].map(() => { const m = new THREE.Mesh(geometria(tipo, true), material(new THREE.Color(color).multiplyScalar(2.1))); m.material.emissive.set(color); m.material.emissiveIntensity = .22; m.scale.set(1.45, 1.45, escala); m.rotation.order = 'YXZ'; const g = new THREE.Group(); g.add(m); celula.add(g); return { g, m }; });
  const JUEGO = [['3', MAMA, 1.05], ['3', PAPA, 1.05], ['21', MAMA, 1.9], ['21', PAPA, 1.9]].map(([t, c, e]) => crema(t, c, e));
  const NF = 40, fibras = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .008, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0x9affd8, transparent: true, opacity: .45, depthWrite: false }), NF); fibras.frustumCulled = false; celula.add(fibras);
  const polos = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 3), organico(0xbfffd8, { brillo: 1 })); celula.add(m); return m; });
  const cartel = (w, h, escala) => { const t = lienzo(w, h, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(w * escala, h * escala, 1); s.renderOrder = 9; celula.add(s); let ult; s.userData.poner = (a, b, color = '#8fe8ff') => { const k = a + b + color; if (k === ult) return; ult = k; const { g } = t.userData; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(8,16,40,.84)'; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 36); g.fill(); g.strokeStyle = color; g.lineWidth = 5; g.stroke(); g.fillStyle = '#f4fbff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${b ? h * .44 : h * .42}px Figtree, sans-serif`; g.fillText(a, w / 2, b ? h * .39 : h * .52, w - 40); if (b) { g.fillStyle = color; g.font = `700 ${h * .2}px Figtree, sans-serif`; g.fillText(b, w / 2, h * .75, w - 40); } t.needsUpdate = true; }; return s; };
  const titulo = cartel(640, 96, .0078); titulo.position.set(0, 3.72, 0);
  const etiquetas = [0, 1, 2, 3].map(() => cartel(256, 128, .0062));
  const leyenda = cartel(768, 80, .007); leyenda.position.set(0, -3.65, 0); leyenda.userData.poner('rosado: de la madre · celeste: del padre', '', '#c8b8ff');

  let mei = -1; // −1: célula en reposo; 0…1: avance de la meiosis
  const GX = [[3.1, 1.6], [3.1, -1.6], [-3.1, 1.6], [-3.1, -1.6]]; // en el orden del modelo: 23, 23 (24), 23 (22)
  const DESTINO = [GX[2], GX[3], GX[0], GX[1]];            // 0 y 1 salen de la célula izquierda
  const vec = V(), ARR = V(0, 1, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = V();
  const tramo = (p, a, b) => suave(a, b, p);
  function division(t) {
    const p = Math.max(0, mei), f = val.falla, a = tramo(p, .06, .24), b = tramo(p, .28, .46), c = tramo(p, .52, .66), d = tramo(p, .7, .88), corte1 = tramo(p, .36, .52), corte2 = tramo(p, .78, .93);
    // membranas
    const resp = 1 + Math.sin(t * 1.3) * .008;
    madre.visible = corte1 < .5; madre.scale.set(mez(2.75, 4.1, b) * resp, mez(2.75, 2.3, b) * resp, 2.2);
    hijas.forEach((m, i) => { m.visible = corte1 >= .5 && corte2 < .5; m.position.set((i ? 1 : -1) * mez(1.9, 3.1, suave(.5, 1, corte1)), 0, 0); m.scale.set(mez(2.2, 2, corte1) * resp, mez(2.2, 2, corte1) * mez(1, 1.4, d) * resp, 1.8); });
    nietas.forEach((m, i) => { m.visible = corte2 >= .5; const [x, y] = GX[i]; m.position.set(x, y * mez(.85, 1, suave(.5, 1, corte2)), 0); m.scale.setScalar(1.48 * resp); });
    let nf = 0; const fibra = (de, a_) => { if (nf >= NF) return; vec.subVectors(a_, de); const l = vec.length(); if (l < .05) return; Q4.setFromUnitVectors(ARR, vec.divideScalar(l)); fibras.setMatrixAt(nf++, M4.compose(de, Q4, S3.set(1, l, 1))); };
    polos.forEach(m => m.visible = false); const usa = (i, x, y) => { polos[i].visible = true; polos[i].position.set(x, y, 0); };
    const huso1 = p > .1 && p < .46, huso2 = p > .55 && p < .88;
    if (huso1) { usa(0, -3.5, 0); usa(1, 3.5, 0); } else if (huso2) { usa(0, -3.1, 2.5); usa(1, -3.1, -2.5); usa(2, 3.1, 2.5); usa(3, 3.1, -2.5); }
    JUEGO.forEach((par, q) => {
      const es21 = q >= 2, papa = q % 2;
      // meiosis I: a qué célula va cada homólogo (−1 izquierda, 1 derecha)
      const lado = es21 ? (f === 'meiosis I' ? 1 : papa ? 1 : -1) : (papa ? -1 : 1);
      const sx = [-1.15, 1.05, -.55, .75][q], sy = [.75, -.65, -1.05, 1.1][q], sa = [.7, -.9, -.5, .45][q];
      // puesto en la placa metafásica I: homólogos frente a frente (el de cada lado mira a su polo)
      const y1 = es21 ? (f === 'meiosis I' ? (papa ? -1.35 : -.5) : -.95) : .65, x1 = lado * .36 * (es21 && f === 'meiosis I' ? (papa ? -1 : 1) : 1);
      const juntos = es21 && f === 'meiosis I';
      let x = mez(sx, x1, a), y = mez(sy, y1, a), ang = mez(sa, 0, a);
      x = mez(x, lado * (juntos ? 2.35 + (papa ? .5 : -.1) : 2.45), b); y = mez(y, y1 * (juntos ? .55 : .7), b);
      // meiosis II: en cada célula hija, en su ecuador
      const enCelda = es21 ? (juntos ? (papa ? .72 : .18) : .45) : -.45, x2 = lado * 3.1 + enCelda;
      x = mez(x, x2, tramo(p, .5, .6)); y = mez(y, juntos ? 0 : 0, c); ang = mez(ang, Math.PI / 2, c);
      par.forEach((cr, h) => {
        const s = h ? 1 : -1;
        // meiosis II: las cromátidas hermanas van a gametos distintos (salvo que fallen)
        let arriba = h === 0;
        if (es21 && f === 'meiosis II' && lado === -1) arriba = true;
        const sep = d, yf = (arriba ? 1.6 : -1.6), pegadas = es21 && f === 'meiosis II' && lado === -1;
        const gx = lado * 3.1 + enCelda + (pegadas ? s * .17 : 0);
        const px = mez(x + s * .085 * (1 - c), gx, sep), py = mez(y + (c * s * .085), yf, sep);
        cr.g.position.set(px, py, .05 * h + (es21 ? .1 : 0)); cr.g.rotation.z = ang * (1 - d) + s * .3 * (1 - d) * (es21 ? .8 : 1) + Math.sin(t * .8 + q * 2 + h) * .03 * (1 - a);
        cr.m.rotation.set(Math.PI / 2, 0, 0); cr.m.material.userData.u.uBend.value = (1 - a) * s * .1;
        if (huso1) fibra(polos[lado < 0 ? 0 : 1].position, cr.g.position);
        else if (huso2) fibra(polos[(lado < 0 ? 0 : 2) + (arriba ? 0 : 1)].position, cr.g.position);
      });
    });
    fibras.count = nf; fibras.instanceMatrix.needsUpdate = true;
    // rótulos
    const g = gametos(f), fin = mei >= .92;
    titulo.userData.poner(mei < 0 ? 'Célula antes de la meiosis: 46' : p < .28 ? 'Meiosis I: los pares se alinean' : p < .52 ? 'Meiosis I: se separan los homólogos' : p < .68 ? 'Meiosis II: se alinean otra vez' : p < .92 ? 'Meiosis II: se separan las cromátidas' : 'Resultado: 4 gametos', '');
    etiquetas.forEach((e, i) => { e.visible = fin; const [x, y] = GX[i]; e.position.set(x + (x > 0 ? 1.95 : -1.95), y, .6); e.userData.poner(String(g[i]), 'cromosomas', g[i] === 23 ? '#8fe8ff' : g[i] === 24 ? '#ffc65a' : '#c9a6ff'); });
  }
  // plato con una célula en la mesa: puerta a la vista de la meiosis
  const PLATO = V(7.35, -.58, -2.4);
  { const g = new THREE.Group(); g.position.copy(PLATO); g.scale.setScalar(.85); mesa.add(g);
    const vid = new THREE.MeshPhysicalMaterial({ color: 0x2a4050, transparent: true, opacity: .3, roughness: .04, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false, side: THREE.DoubleSide });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, .26, 48, 1, true).translate(0, .13, 0), vid)); malla(new THREE.TorusGeometry(.95, .025, 8, 64).rotateX(Math.PI / 2), std(0xbfe4ee, { metalness: .6, roughness: .1 }), g, 0, .27, 0);
    malla(new THREE.CylinderGeometry(.94, .94, .04, 48), std(0x31506a, { roughness: .2 }), g, 0, .02, 0);
    const cel = new THREE.Mesh(new THREE.SphereGeometry(.62, 32, 20), organico(0x2f9fbf, { borde: 0xbff8ff, fb: 1.2, opaco: .35 })); cel.position.y = .3; cel.scale.y = .45; g.add(cel);
    [[-.2, .1, MAMA], [.18, -.12, PAPA], [.05, .22, PAPA], [-.1, -.2, MAMA]].forEach(([x, z, c], i) => { const m = malla(new THREE.CapsuleGeometry(.05, .24, 4, 10).rotateX(Math.PI / 2), std(c, { emissive: c, emissiveIntensity: .35 }), g, x, .3, z); m.rotation.y = i * 1.3; }); }

  const polvoMesa = polvo(120, [16, 4, 11], 0xd8e8ff, .02, .3); mesa.add(polvoMesa);

  rehacer(); division(0);

  const camaras = {
    inicio: { pos: [0, 13.1, 8.85], mira: [0, 0, .15], fov: 40, ampMax: 2.3 },
    mesa: { pos: [0, 13.2, 4.7], mira: [0, 0, -.05], fov: 40, ampMax: 2.3 },
    pares: { pos: [0, 12.4, 3.4], mira: [0, 0, -.1], fov: 40, ampMax: 2.3 },
    celula: { pos: [40, 0, 13.4], mira: [40, 0, 0], fov: 40, ampMax: 2.3 }
  };
  let camAct = 'inicio';
  const ir = k => { if (camAct !== k) esc.ir(camaras[k]); };
  const alguno = (f, k = 0) => { const c = crom.filter(f)[k]; return c ? c.m.position.clone().add(V(0, .3, 0)).toArray() : [0, 0, 0]; };
  const decir = c => {
    const t = c.tipo, n = crom.filter(x => x.casilla === c.casilla).length, clase = ACROCENTRICOS.includes(t) ? 'acrocéntrico (centrómero casi en la punta)' : CROMOSOMAS[t].cen > .4 ? 'metacéntrico (centrómero al medio)' : 'submetacéntrico (brazos desiguales)';
    avisar(`Cromosoma ${t}: ${NOTAS[t] ? NOTAS[t] + ' Es' : 'es'} ${clase}.${completo() ? ` En esta persona hay ${c.casilla === 22 ? `${n} cromosoma(s) sexual(es)` : `${n} copias`}.` : ''}`, 5);
  };

  return {
    ambiente: 'molecular', camaras, valores: val,
    controles: [
      { id: 'caso', t: 'o', n: 'Cariotipo', op: Object.keys(CASOS).map(k => [k, CASOS[k].nombre]) },
      { id: 'ordenar', t: 'b', n: 'Ordenar por pares', pri: true },
      { id: 'falla', t: 'o', n: 'Reparto en la meiosis', op: [['ninguna', 'sin falla'], ['meiosis I', 'no disyunción en I'], ['meiosis II', 'no disyunción en II']] },
      { id: 'separar', t: 'b', n: 'Separar (meiosis)' },
      { id: 'edad', t: 'r', n: 'Edad de la madre', min: 20, max: 45, paso: 1, u: 'años', d: 0 }
    ],
    poner(id, v) {
      if (id === 'caso') { if (!CASOS[v]) return; val.caso = v; rehacer(); ir('mesa'); audio.efecto('toque'); return true; }
      if (id === 'ordenar') {
        ir(camAct === 'pares' ? 'pares' : 'mesa');
        if (modo === 'orden' && !completo()) return;
        if (completo()) { semilla += 11; repartir(); crom.forEach(c => c.desde = c.orden); modo = 'revolver'; reloj = 0; audio.efecto('burbuja'); }
        else { crom.forEach(c => c.desde = { x: c.m.position.x, y: c.m.position.y, z: c.m.position.z, a: c.m.rotation.y, bend: c.m.material.userData.u.uBend.value }); modo = 'orden'; reloj = 0; audio.efecto('toque'); }
        pintar(); return true;
      }
      if (id === 'falla') { val.falla = v; mei = -1; division(0); audio.efecto('toque'); return true; }
      if (id === 'separar') {
        mei = 0; division(0); ir('celula'); audio.efecto('burbuja');
        avisar('Se dibujan solo 2 de los 23 pares: el grande representa a los demás y el pequeño es el par 21.', 6); return true;
      }
      if (id === 'edad') { val.edad = lim(Math.round(+v), 20, 45); }
    },
    lecturas() {
      const g = mei >= 0 ? gametos(val.falla) : null;
      return [['Cariotipo', completo() ? CASOS[val.caso].nombre : `${total(val.caso)} cromosomas`], ['Pares ordenados', `${colocados()} de 23`],
        ['Qué muestra', completo() ? CASOS[val.caso].diferencia : 'Ordena para descubrirlo'],
        ['Gametos', g ? g.join(' · ') : 'pulsa «Separar»'], [`Trisomía 21 a los ${val.edad} años`, `≈ 1 de cada ${riesgo21(val.edad)} nacimientos`]];
    },
    estado() {
      const g = mei >= 0 ? gametos(val.falla) : [];
      return { caso: val.caso, ordenados: colocados(), completo: completo(), total: total(val.caso), diferencia: completo() ? CASOS[val.caso].diferencia : 'Ordena los cromosomas para compararlos.', falla: val.falla, gametos: g, anormales: distintos(g), edad: val.edad, riesgo21: riesgo21(val.edad), vistos: vistos.size };
    },
    puntos: [
      { id: 'cromosoma', n: 'Cromosoma 1', p: () => alguno(c => c.tipo === '1'), cam: 'pares' },
      { id: 'par21', n: 'Par 21', p: () => alguno(c => c.tipo === '21'), cam: 'pares' },
      { id: 'sexuales', n: 'Cromosomas sexuales', p: () => alguno(c => c.casilla === 22), cam: 'pares' },
      { id: 'gameto', n: 'Gametos', p: () => camAct === 'celula' ? [43.1, 2.7, .5] : [PLATO.x, PLATO.y + .8, PLATO.z], cam: 'celula' }
    ],
    grafica: {
      titulo: 'Trisomía 21 al nacer según la edad materna (escala logarítmica)', leyenda: [['riesgo (AAFP 2000)', '#ffc65a']],
      dibujar(g, w, h) {
        const X = e => 34 + (e - 20) / 25 * (w - 48), Y = n => 10 + (Math.log10(n) - Math.log10(20)) / (Math.log10(2000) - Math.log10(20)) * (h - 30);
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.fillStyle = '#cfe0f0'; g.font = '11px Figtree, sans-serif'; g.textAlign = 'right';
        for (const n of [30, 100, 365, 1000]) { g.beginPath(); g.moveTo(34, Y(n)); g.lineTo(w - 14, Y(n)); g.stroke(); g.fillText(`1/${n}`, 31, Y(n) + 4); }
        g.textAlign = 'center'; for (const [e] of TABLA) g.fillText(`${e}`, X(e), h - 5);
        g.strokeStyle = '#ffc65a'; g.lineWidth = 2.5; g.beginPath(); for (let e = 20; e <= 45; e++) g[e === 20 ? 'moveTo' : 'lineTo'](X(e), Y(riesgo21(e))); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(X(val.edad), Y(riesgo21(val.edad)), 4.5, 0, 7); g.fill(); g.lineWidth = 1;
      }
    },
    alIr(k) { camAct = k; const c = k === 'celula'; celula.visible = c; mesa.visible = !c; },
    tocar(ray) {
      if (camAct === 'celula') { if (ray.intersectObjects([...nietas, ...hijas, madre].filter(m => m.visible))[0]) { audio.efecto('burbuja'); return 'gameto'; } return; }
      const h = ray.intersectObjects(crom.map(c => c.m))[0];
      if (h) { const c = crom.find(x => x.m === h.object); marcado = c; marcaT = 2.5; decir(c); audio.efecto('toque'); return c.casilla === 22 ? 'sexuales' : c.tipo === '21' ? 'par21' : c.tipo === '1' ? 'cromosoma' : undefined; }
      if (ray.ray.distanceSqToPoint(PLATO) < 1) { audio.efecto('burbuja'); return 'gameto'; }
    },
    sobre(ray) { return camAct !== 'celula' && (ray.intersectObjects(crom.map(c => c.m)).length > 0 || ray.ray.distanceSqToPoint(PLATO) < 1); },
    foco: () => esc.orb.d,
    tick(dt, t) {
      if (modo === 'orden' || modo === 'revolver') {
        const antes = modo === 'orden' ? colocados() : 0; reloj += dt;
        for (const c of crom) {
          const u = lim((reloj - (modo === 'orden' ? c.casilla * .26 + c.copia * .04 : c.casilla * .03)) / .82, 0, 1), k = u * u * (3 - 2 * u), a = c.desde, b = modo === 'orden' ? c.orden : c.suelto;
          let da = b.a - a.a; da = Math.atan2(Math.sin(da), Math.cos(da));
          colocar(c, { x: mez(a.x, b.x, k), z: mez(a.z, b.z, k), y: mez(a.y, b.y, k) + Math.sin(u * Math.PI) * .9, a: a.a + da * k, bend: mez(a.bend, b.bend, k) });
        }
        if (modo === 'orden') { const n = colocados(); if (n > antes) { audio.efecto('rebote', .3); if (n === 23) { audio.efecto('logro'); const nuevo = !vistos.has(val.caso); vistos.add(val.caso); if (nuevo) avisar(`${CASOS[val.caso].nombre}. ${CASOS[val.caso].diferencia}`, 7); refrescar(); } } pintar(); }
        else if (reloj > 1.6) { modo = 'suelto'; crom.forEach(c => colocar(c, c.suelto)); }
      }
      marcaT = Math.max(0, marcaT - dt); const dif = completo() ? diferente() : -1;
      for (const c of crom) { const m = c === marcado && marcaT > 0 ? .5 + .3 * Math.sin(t * 9) : c.casilla === dif ? .07 + .05 * Math.sin(t * 2.4) : 0; c.m.material.emissive.setRGB(m, m * .62, m * .1); c.m.scale.setScalar(c === marcado && marcaT > 0 ? 1.08 : 1); }
      if (celula.visible) { if (mei >= 0 && mei < 1) { const antes = mei; mei = Math.min(1, mei + dt / 11); if (antes < .92 && mei >= .92) { audio.efecto('logro'); refrescar(); } } division(t); motas.userData.u.t.value = t; }
      else { if (mei >= 0 && mei < 1) mei = Math.min(1, mei + dt / 11); polvoMesa.userData.u.t.value = t; }
    }
  };
}
