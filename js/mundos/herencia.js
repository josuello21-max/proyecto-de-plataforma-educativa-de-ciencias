// Herencia: el huerto de guisantes de Mendel, su cuadro de Punnett, el daltonismo ligado al X y la división celular.
import { azar, ruido, fbm, instancias, matriz, unir, detallar, lienzo, lim, mez, suave, fmt, organico } from '../motor/util.js';
import { cielo, fondo, polvo } from '../motor/cielo.js';
import { CARACTERES, gametos, punnett, probabilidad, cruzar, nombreFase, indiceFase, conteo, FASES } from '../modelos/herencia.js';

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(19), azarCruce = azar((Date.now() & 0xffff) + 3), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const huerto = new THREE.Group(), celula = new THREE.Group(); celula.visible = false; escena.add(huerto, celula);
  escena.background = new THREE.Color(0x1a1420);
  escena.environment = esc.entorno({ arriba: 0x9bb4e8, abajo: 0x4a3224, luces: [[-12, 4, -6, 8, 5, 0xffc080, 9], [6, 9, 8, 7, 5, 0xfff2e2, 7], [10, 2, -3, 3, 8, 0x86b8ff, 4]], fuerza: .6 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xffc890, 3.4); L.position.set(-9, 8, 4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 2, far: 34 }); L.shadow.bias = -.0005; L.shadow.normalBias = .02;
  const rel = new THREE.DirectionalLight(0xb8d0ff, .9); rel.position.set(6, 5, 9); const hemi = new THREE.HemisphereLight(0xffe2c8, 0x3a2a1c, .55); escena.add(L, rel, hemi);
  const bruma = new THREE.FogExp2(0xe8b59a, .011), brumaC = new THREE.FogExp2(0x0c1c30, .012), SOL = V3(-60, 16, -95);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p = V3(0, 0, 0), S = V3(1, 1, 1), Y = V3(0, 1, 0), nulo = matriz(0, -999, 0);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const sombra = m => { m.castShadow = m.receiveShadow = true; return m; };

  // ═══════════ HUERTO ═══════════
  huerto.add(cielo({ cenit: 0x5272b8, horizonte: 0xffc49a, sol: SOL.toArray(), colSol: 0xffb060, nubes: .55, brillo: .92 }));
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140, 200, 200).rotateX(-Math.PI / 2), detallar(std(0x5a3b25, { roughness: .95 }), { escala: 2.2, relieve: .09, color2: 0x2e1d12, contraste: 1.6 }));
  { const a = suelo.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, Math.sin(z * 2.6) * .09 + fbm(x * .5, z * .5) * .2 - 3.1 + Math.max(0, Math.hypot(x, z) - 22) * .05 * (1 + fbm(x * .07, z * .07))); } suelo.geometry.computeVertexNormals(); } suelo.receiveShadow = true; huerto.add(suelo);
  // Hierba
  { const hoja = new THREE.ConeGeometry(.035, .5, 3).translate(0, .25, 0); const g = instancias(hoja, std(0x78a038, { roughness: .8 }), 2600, i => { let x, z; do { x = (R() - .5) * 46; z = -R() * 34 + 8; } while (Math.abs(x) < 7 && z > -3.5); const s = .5 + R(); return matriz(x, -3.05, z, (R() - .5) * .7, R() * 6, (R() - .5) * .7, s, s * (.6 + R()), s); }, { sombra: false }); huerto.add(g); }
  // Colinas lejanas
  for (const [z, c, h, y] of [[-55, 0x6c7f66, 7, -4], [-75, 0x8b90a8, 12, -4]]) { const g = new THREE.PlaneGeometry(220, 1, 120, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, h * (.55 + fbm(a.getX(i) * .045 + z, 3)) ); else a.setY(i, -3); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, y, z); huerto.add(m); }
  // ——— Matas de guisante en sus tutores ———
  {
    const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.bezierCurveTo(.2, .06, .24, .3, 0, .42); forma.bezierCurveTo(-.24, .3, -.2, .06, 0, 0);
    const hojaG = new THREE.ShapeGeometry(forma, 8); { const a = hojaG.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, Math.abs(x) * .45 - y * y * .5); } hojaG.computeVertexNormals(); }
    const hojas = [], tallos = [], palos = [], flores = [], vainas = [];
    const matas = []; for (let i = 0; i < 17; i++) matas.push([-12.5 + i * 1.55 + (R() - .5) * .4, -5.2 - (i % 2) * .5 - R() * .3, 3.6 + R() * 1.5]); for (let i = 0; i < 13; i++) matas.push([-14 + i * 2.3 + (R() - .5), -10.5 - R(), 3.6 + R() * 1.4]);
    for (const [x, z, alto] of matas) {
      palos.push(matriz(x + .14, -3.1 + (alto + .5) / 2, z - .1, (R() - .5) * .08, 0, (R() - .5) * .08, 1, alto + .5, 1));
      const pts = []; for (let k = 0; k <= 8; k++) pts.push(V3(x + Math.sin(k * 1.9 + x) * .2, -3.1 + k / 8 * alto, z + Math.cos(k * 2.3) * .16));
      const c = new THREE.CatmullRomCurve3(pts); tallos.push({ geo: new THREE.TubeGeometry(c, 30, .028, 5), color: 0x6f9a35 });
      for (let k = 0; k < 24; k++) { const u = .04 + k / 25 + R() * .03, q = c.getPointAt(Math.min(u, 1)), a = k * 2.4 + R(), s = .75 + R() * .65; for (const lado of [-1, 1]) hojas.push(matriz(q.x + Math.cos(a) * .12, q.y, q.z + Math.sin(a) * .12, -.5 + R() * .5, a * .3 + (R() - .5), lado * (.9 + R() * .5), s)); }
      for (let k = 0; k < 4; k++) { const q = c.getPointAt(.25 + R() * .7), sx = R() < .5 ? -1 : 1, hel = []; for (let j = 0; j <= 30; j++) { const u = j / 30; hel.push(V3(q.x + sx * (u * .45) + Math.cos(u * 17) * .07 * u, q.y + u * .2 + Math.sin(u * 17) * .07 * u, q.z + .05)); } tallos.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel), 40, .008, 4), color: 0x9cc24e }); }
      for (let k = 0; k < 3; k++) { const q = c.getPointAt(.55 + R() * .44); flores.push([q.x + (R() - .5) * .5, q.y, q.z + .25 + R() * .1, R()]); }
      for (let k = 0; k < 3; k++) { const q = c.getPointAt(.18 + R() * .55); vainas.push(matriz(q.x + (R() - .5) * .45, q.y - .2, q.z + .24, 0, (R() - .5) * .8, -1.5 + (R() - .5) * .7, .8 + R() * .35)); }
    }
    const hm = std(0x5d8f2e, { side: THREE.DoubleSide, roughness: .55 }); hm.emissive.set(0x1c2c08); const hi = instancias(hojaG, hm, hojas.length, i => hojas[i]); const col = new THREE.Color(); for (let i = 0; i < hojas.length; i++) hi.setColorAt(i, col.setHSL(.23 + R() * .07, .2, .75 + R() * .35)); huerto.add(hi);
    huerto.add(sombra(new THREE.Mesh(unir(tallos), std(0xffffff, { vertexColors: true }))));
    huerto.add(instancias(new THREE.CylinderGeometry(.045, .06, 1, 7), detallar(std(0x9a6a40), { escala: 3, estirar: [6, .5, 6], color2: 0x4e3018, contraste: 1.4 }), palos.length, i => palos[i]));
    // Flor de guisante: estandarte, alas y quilla
    const petalo = (w, h) => { const g = new THREE.SphereGeometry(1, 16, 10); g.scale(w, h, .025); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + (a.getX(i) ** 2) * 1.6); g.computeVertexNormals(); return g; };
    const flor = unir([{ geo: petalo(.17, .14), m: matriz(0, .09, -.02, -.2), color: 0xffffff }, { geo: petalo(.07, .1), m: matriz(-.05, -.01, .04, .25, -.3, .35), color: 0xc85aa8 }, { geo: petalo(.07, .1), m: matriz(.05, -.01, .04, .25, .3, -.35), color: 0xc85aa8 }, { geo: new THREE.SphereGeometry(.04, 10, 8).scale(.7, .7, 1.6), m: matriz(0, -.05, .07), color: 0xf0d8ea }]);
    const fm = std(0xffffff, { vertexColors: true, roughness: .5, emissive: 0x2a1822 }); huerto.add(instancias(flor, fm, flores.length, i => { const [x, y, z, r] = flores[i]; return matriz(x, y, z, -.2, (r - .5), (r - .5) * .6, .8 + r * .4); }));
    const vg = new THREE.SphereGeometry(1, 24, 12); vg.scale(.36, .085, .065); { const a = vg.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setY(i, a.getY(i) * (1 + .18 * Math.cos(x * 38)) + x * x * .5); } vg.computeVertexNormals(); }
    huerto.add(instancias(vg, organico(0x7cac34, { borde: 0xe0ff90, fb: .25 }), vainas.length, i => vainas[i]));
  }
  // ——— Mesa de trabajo ———
  const madera = (color, c2, escala = 1.2) => detallar(std(color, { roughness: .55 }), { escala, estirar: [.45, 4, 4.5], relieve: .025, color2: c2, contraste: 1.6, extra: 'float vt=sin((vObj.z*9.+fbm(vObj*vec3(.6,1.,3.))*8.)*2.6);diffuseColor.rgb*=.86+.12*vt;' });
  { const m = madera(0x9b6638, 0x5a361b); for (let i = 0; i < 5; i++) { const t = sombra(new THREE.Mesh(new THREE.BoxGeometry(12.6, .24, .93), m)); t.position.set((R() - .5) * .1, -.13, -1.95 + i * .96); huerto.add(t); } for (const x of [-5.8, 5.8]) for (const z of [-1.9, 1.9]) { const pata = sombra(new THREE.Mesh(new THREE.BoxGeometry(.3, 3, .3), m)); pata.position.set(x, -1.75, z); huerto.add(pata); } }
  // Letreros pintados sobre madera
  const letrero = (w, h, ancho, alto) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .12 })); m.receiveShadow = true; m.userData.poner = lineas => { const { g } = t.userData; g.clearRect(0, 0, w, h); g.fillStyle = '#f6e8c8'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, h * .18); g.fill(); g.strokeStyle = '#8a5a30'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#3a2412'; g.textAlign = 'center'; g.textBaseline = 'middle'; lineas.forEach(([s, px], i) => { g.font = `800 ${px}px Figtree, sans-serif`; g.fillText(s, w / 2, h * (i + .5) / lineas.length + 3, w - 24); }); t.needsUpdate = true; }; return m; };

  // ——— Las plantas progenitoras: una vaina abierta para cada una ———
  const guisG = new THREE.SphereGeometry(1, 28, 20); { const a = guisG.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); p.multiplyScalar(1 + .025 * fbm(p.x * 2, p.y * 2, p.z * 2)); a.setXYZ(i, p.x, p.y * .94, p.z); } guisG.computeVertexNormals(); }
  const guisM = organico(0xffffff, { borde: 0xfff4c0, fb: .16, rug: .34, capa: .5, relieve: .012, escala: 8 }), AMA = new THREE.Color(0xf0b91c), VER = new THREE.Color(0x4f9a22);
  const media = (grosor, color) => { // media vaina: una barca alargada
    const NU = 48, NV = 16, g = new THREE.PlaneGeometry(1, 1, NU, NV), a = g.attributes.position; let i = 0;
    for (let j = 0; j <= NV; j++) for (let k = 0; k <= NU; k++, i++) { const u = k / NU * 2 - 1, v = j / NV * Math.PI, w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), .6) * grosor * (1 + .05 * Math.cos(u * 17)); a.setXYZ(i, u * 1.35, -Math.sin(v) * w * .8 + u * u * .16, -Math.cos(v) * w); }
    g.computeVertexNormals(); return new THREE.Mesh(g, color);
  };
  const vaina = z => {
    const g = new THREE.Group(); const fuera = organico(0x5f8f26, { borde: 0xd8f080, fb: .35, relieve: .05, escala: 6, lado: THREE.DoubleSide }), dentro = organico(0xb9d27a, { rug: .55, capa: .25, relieve: .03, escala: 9, lado: THREE.BackSide });
    const a = sombra(media(.34, fuera)), b = sombra(media(.31, dentro)); b.position.y = .012; g.add(a, b);
    const tapa = sombra(media(.3, fuera)); tapa.rotation.x = 2.45; tapa.position.set(0, .2, -.42); g.add(tapa);
    for (const s of [-1, 1]) { const borde = []; for (let k = 0; k <= 24; k++) { const u = k / 12 - 1, w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), .6) * .33; borde.push(V3(u * 1.35, u * u * .16 + .005, s * w)); } g.add(sombra(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde), 60, .022, 6), fuera))); }
    g.add(sombra(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-1.33, .15, 0), V3(-1.55, .24, .03), V3(-1.66, .4, .1)]), 14, .035, 7), fuera)));
    const semillas = new THREE.InstancedMesh(guisG, guisM, 6); for (let i = 0; i < 6; i++) { const u = (i - 2.5) * .36, r = .19 - Math.abs(i - 2.5) * .012; semillas.setMatrixAt(i, matriz(u, -.07 + (u / 1.35) ** 2 * .16, 0, 0, i, 0, r)); semillas.setColorAt(i, AMA); } semillas.castShadow = semillas.receiveShadow = true; g.add(semillas);
    g.position.set(-3.85, .3, z); g.rotation.y = .06; huerto.add(g); return { g, semillas };
  };
  const vM = vaina(-1.12), vP = vaina(.72);
  const lM = letrero(384, 120, 1.55, .48), lP = letrero(384, 120, 1.55, .48); lM.position.set(-3.85, .92, -1.75); lP.position.set(-3.85, .36, 1.62); lM.rotation.x = lP.rotation.x = -.55; huerto.add(lM, lP);
  // ——— Fichas de familia (daltonismo): círculo = hija o mujer, cuadrado = hijo u hombre ———
  const cuadG = (() => { const s = new THREE.Shape(), a = .84, r = .26; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -.21).rotateX(-Math.PI / 2); })();
  const discoG = new THREE.LatheGeometry([[0, -.31], [.86, -.31], [.98, -.22], [1, 0], [.98, .22], [.86, .31], [0, .31]].map(q => new THREE.Vector2(...q)), 32);
  const fichaM = std(0xffffff, { roughness: .42 }), CREMA = new THREE.Color(0xe9cd96), INDIGO = new THREE.Color(0x2c2370);
  const ficha = (esHija, afectado, portador, r) => { const g = new THREE.Group(), m = sombra(new THREE.Mesh(esHija ? discoG : cuadG, std(afectado ? INDIGO : CREMA, { roughness: .4 }))); g.add(m); if (portador) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .06, 28), std(INDIGO)); d.position.y = .33; g.add(d); } g.scale.setScalar(r); return g; };
  const padres = new THREE.Group(); huerto.add(padres);

  // ——— Bandeja de conteo ———
  const bandeja = new THREE.Group(); bandeja.position.set(-.15, 0, .35); huerto.add(bandeja);
  { const m = madera(0xc89258, 0x8a5a2c, 2), cj = (w, h, d, x, y, z) => { const c = sombra(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); c.position.set(x, y, z); bandeja.add(c); }; cj(4.5, .1, 2.5, 0, .05, 0); cj(4.62, .34, .12, 0, .17, -1.25); cj(4.62, .34, .12, 0, .17, 1.25); for (const x of [-2.25, 0, 2.25]) cj(.12, .34, 2.5, x, .17, 0); }
  const lA = letrero(420, 150, 1.95, .7), lB = letrero(420, 150, 1.95, .7); lA.position.set(-1.12, .24, 1.66); lB.position.set(1.12, .24, 1.66); lA.rotation.x = lB.rotation.x = -.75; bandeja.add(lA, lB);
  const COLS = 10, FILAS = 11, CAPAS = 6, MAXG = COLS * FILAS * CAPAS * 2;
  const ranura = (lado, i) => { const capa = Math.floor(i / (COLS * FILAS)), k = i % (COLS * FILAS), col = k % COLS, fil = Math.floor(k / COLS); return [(lado ? 1.125 : -1.125) + (col - (COLS - 1) / 2) * .2 + (capa % 2) * .09 + ruido(i * 3.7, lado) * .015, .19 + capa * .15, (fil - (FILAS - 1) / 2) * .205 + (capa % 2) * .09 + ruido(i * 2.9, lado + 5) * .015]; };
  const nuevaIM = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; bandeja.add(im); return im; };
  const gIM = nuevaIM(guisG, guisM, MAXG), dIM = nuevaIM(discoG, fichaM, 700), cIM = nuevaIM(cuadG, fichaM, 700), ptIM = nuevaIM(new THREE.CylinderGeometry(.38, .38, .06, 16).translate(0, .34, 0), std(0x2c2370), 700);
  let caidas = []; // fichas en el aire o posadas
  // ——— Tablero de Punnett ———
  const tablero = new THREE.Group(); tablero.position.set(4.05, 1.72, -.55); tablero.rotation.set(-.3, -.26, 0); huerto.add(tablero);
  const celdas = [], cabM = [], cabP = [];
  {
    const base = sombra(new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.5, .2), madera(0x7d4f2a, 0x45290f, 1.5))); tablero.add(base);
    const pie = sombra(new THREE.Mesh(new THREE.BoxGeometry(3.7, .24, .8), madera(0x6a4020, 0x3a220e, 2))); pie.position.set(0, -1.82, .18); tablero.add(pie);
    const hueco = madera(0xe6c590, 0xb58a52, 2.4);
    for (let f = 0; f < 2; f++) for (let c = 0; c < 2; c++) {
      const x = -.3 + c * 1.28, y = .3 - f * 1.28, m = hueco.clone(); m.onBeforeCompile = hueco.onBeforeCompile; m.customProgramCacheKey = hueco.customProgramCacheKey; const q = sombra(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, .08), m)); q.position.set(x, y, .12); tablero.add(q);
      const txt = letrero(160, 72, .66, .3); txt.position.set(x, y - .39, .175); tablero.add(txt); const g = new THREE.Group(); g.position.set(x, y + .13, .3); tablero.add(g); celdas.push({ q, m, txt, g, luz: 0 });
    }
    const chapa = () => { const t = lienzo(128, 128, () => { }), m = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .14, 36).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [std(0xb5472e), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .14, roughness: .6 }), std(0xb5472e)]); m.castShadow = true; tablero.add(m); m.userData.poner = (s, fondoC) => { const { g } = t.userData; g.fillStyle = fondoC; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2a1808'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 74px Figtree, sans-serif'; g.fillText(s, 64, 69); t.needsUpdate = true; }; return m; };
    for (let i = 0; i < 2; i++) { const a = chapa(); a.position.set(-.3 + i * 1.28, 1.3, .17); cabP.push(a); const b = chapa(); b.position.set(-1.3, .3 - i * 1.28, .17); cabM.push(b); }
    const esq = letrero(160, 120, .66, .5); esq.position.set(-1.3, 1.3, .12); esq.userData.poner([['papá →', 34], ['mamá ↓', 34]]); tablero.add(esq);
  }
  // ——— Herramientas del huerto: maceta, regadera y un frasco de semillas ———
  {
    const torno = (l, c, o) => sombra(new THREE.Mesh(new THREE.LatheGeometry(l.map(q => new THREE.Vector2(...q)), 40), organico(c, o)));
    const mac = torno([[0, 0], [.36, 0], [.48, .7], [.56, .72], [.56, .86], [.46, .86], [.44, .74], [0, .7]], 0xc0683a, { rug: .8, capa: .1, fb: .1, relieve: .02, escala: 8, lado: THREE.DoubleSide }); mac.position.set(-5.65, 0, -1.3); huerto.add(mac);
    const br = []; for (let i = 0; i < 26; i++) br.push(matriz(-5.65 + (R() - .5) * .5, .8 + R() * .7, -1.3 + (R() - .5) * .4, R() - .5, R() * 6, (R() - .5) * 1.6, .7)); const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(.2, .06, .24, .3, 0, .42); f.bezierCurveTo(-.24, .3, -.2, .06, 0, 0); huerto.add(instancias(new THREE.ShapeGeometry(f), std(0x67a032, { side: THREE.DoubleSide, emissive: 0x16240a }), br.length, i => br[i]));
    const reg = new THREE.Group(), met = std(0x7fa6a0, { metalness: .75, roughness: .32 }); const cu = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .95, 32), met)); cu.position.y = .48; reg.add(cu);
    const pico = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.06, .12, 1.3, 12), met)); pico.position.set(.82, .78, 0); pico.rotation.z = -.9; reg.add(pico); const boca = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.19, .08, .16, 18), met)); boca.position.set(1.35, 1.2, 0); boca.rotation.z = -.9; reg.add(boca);
    const asa = sombra(new THREE.Mesh(new THREE.TorusGeometry(.46, .05, 10, 30, Math.PI * 1.15), met)); asa.position.set(-.18, .93, 0); asa.rotation.z = .1; reg.add(asa); reg.position.set(-5.85, 0, 1.45); reg.rotation.y = .5; reg.scale.setScalar(.72); huerto.add(reg);
  }
  const mot = polvo(260, [20, 8, 12], 0xffe0a8, .03, .4); mot.position.y = -1; huerto.add(mot);

  // ═══════════ CÉLULA 2n = 4 ═══════════
  const CY = .75; celula.position.y = CY;
  celula.add(fondo(0x07121f, 0x123a52, 0x3a1e50, .95));
  const motC = polvo(300, [18, 12, 10], 0x9fe0ff, .028, .45); motC.position.y = -6; celula.add(motC);
  const MAMA = 0xff4f86, PAPA = 0x2fc4ff;
  // Membrana: superficie de revolución que se estrangula al dividirse
  const membrana = () => {
    const NU = 72, NV = 64, g = new THREE.PlaneGeometry(1, 1, NV, NU);
    const mat = organico(0x2f8fa8, { borde: 0x9ff4ff, fb: 1.05, opaco: .13, rug: .18, capa: .8, lado: THREE.FrontSide, relieve: .025, escala: 3 }); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 4; celula.add(m);
    let ult = '';
    m.userData.forma = (r, d, vertical) => {
      const clave = r.toFixed(3) + d.toFixed(3) + vertical; if (clave === ult) return; ult = clave;
      const a = g.attributes.position, L2 = d + r; let i = 0;
      for (let j = 0; j <= NU; j++) {
        let x, h; if (d > r * 1.02) { const lado = j <= NU / 2 ? -1 : 1, th = (lado < 0 ? j : j - NU / 2 - 1) / (NU / 2 - 1) * Math.PI, c = Math.max(0, Math.min(Math.PI, th)); x = lado * d - r * Math.cos(c); h = r * Math.sin(c); } // ya separadas: dos esferas
        else { x = -L2 * Math.cos(j / NU * Math.PI); const ax = Math.sqrt(x * x + .012); h = Math.sqrt(Math.max(0, r * r - (ax - d) ** 2)); }
        for (let k = 0; k <= NV; k++, i++) { const t = k / NV * 6.28318; if (vertical) a.setXYZ(i, -Math.cos(t) * h, x, Math.sin(t) * h * .85); else a.setXYZ(i, x, Math.cos(t) * h, Math.sin(t) * h * .85); } }
      a.needsUpdate = true; g.computeVertexNormals();
    };
    return m;
  };
  const mem = [membrana(), membrana()];
  const envM = organico(0x7a5ad8, { borde: 0xd8c0ff, fb: .9, opaco: .14, rug: .3 }); const sobres = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), envM.clone()); m.material.onBeforeCompile = envM.onBeforeCompile; m.material.customProgramCacheKey = envM.customProgramCacheKey; m.renderOrder = 3; celula.add(m); return m; });
  // Cromátidas: brazo superior e inferior unidos en el centrómero; la punta puede intercambiarse
  const geoCromatida = (arriba, abajo) => {
    const NS = 56, NL = 18, P = [], U = [], I = [], L2 = arriba + abajo;
    for (let i = 0; i <= NS; i++) { const u = i / NS, y = -abajo + u * L2, fin = Math.min(u, 1 - u) * L2, r = .155 * Math.sqrt(Math.max(.0001, Math.min(1, fin / .12) * (2 - Math.min(1, fin / .12)))) * (1 - .42 * Math.exp(-((y / .09) ** 2))) * (1 + .09 * Math.sin(y * 31) + .05 * Math.sin(y * 57)); for (let j = 0; j <= NL; j++) { const a = j / NL * 6.28318; P.push(Math.cos(a) * r, y, Math.sin(a) * r); U.push(y > 0 ? y / arriba : y / abajo, j / NL); } }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NL; j++) { const a = i * (NL + 1) + j, b = a + NL + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const LARGO = geoCromatida(.82, .6), CORTO = geoCromatida(.48, .38);
  const cromatida = (geo, propio, otro) => {
    const u = { uCol: { value: new THREE.Color(propio) }, uOtro: { value: new THREE.Color(otro) }, uCruce: { value: 2 }, uDobla: { value: 0 }, uSep: { value: 0 } };
    const mat = new THREE.MeshPhysicalMaterial({ roughness: .34, clearcoat: .7, clearcoatRoughness: .3 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vB;uniform float uDobla,uSep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=uv.x;transformed.x+=position.y*position.y*uDobla+abs(position.y)*uSep;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;uniform vec3 uCol,uOtro;uniform float uCruce;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 cc=vB>uCruce?uOtro:uCol;cc*=.82+.25*smoothstep(-.2,.6,sin(vB*19.));diffuseColor.rgb=cc;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.4);totalEmissiveRadiance+=cc*(.13+fr*.7);');
    };
    mat.customProgramCacheKey = () => 'cromatida'; const m = new THREE.Mesh(geo, mat); celula.add(m); m.userData.u = u; return m;
  };
  // 0: largo de mamá · 1: largo de papá · 2: corto de mamá · 3: corto de papá
  const CROM = [[LARGO, MAMA, PAPA], [LARGO, PAPA, MAMA], [CORTO, MAMA, PAPA], [CORTO, PAPA, MAMA]].map(([g, a, b]) => [cromatida(g, a, b), cromatida(g, a, b)]);
  const centros = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), organico(0xfff2a8, { brillo: .6 })); celula.add(m); return m; });
  // Cromatina sin condensar
  const hilos = Array.from({ length: 4 }, (_, k) => { const g = new THREE.Group(); [MAMA, PAPA].forEach(c => { const pts = []; const v = V3(R() - .5, R() - .5, R() - .5); for (let i = 0; i < 40; i++) { v.x += (R() - .5) * .9; v.y += (R() - .5) * .9; v.z += (R() - .5) * .9; if (v.length() > .9) v.multiplyScalar(.75); pts.push(v.clone()); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, .022, 5), organico(c, { brillo: .2 }))); }); celula.add(g); return g; });
  // Huso
  const polos = Array.from({ length: 4 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.11, 3), organico(0xbfffd8, { brillo: .9 }))); const rayos = []; for (let i = 0; i < 26; i++) { const d = V3(R() - .5, R() - .5, R() - .5).normalize(); rayos.push({ geo: new THREE.CylinderGeometry(.002, .008, .42, 4).translate(0, .21, 0), m: new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d)), color: 0xffffff }); } g.add(new THREE.Mesh(unir(rayos), new THREE.MeshBasicMaterial({ color: 0x8fe8c0, transparent: true, opacity: .5 }))); celula.add(g); return g; });
  const fibras = new THREE.InstancedMesh(new THREE.CylinderGeometry(.009, .009, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0x86e8c4, transparent: true, opacity: .5, depthWrite: false }), 64); fibras.frustumCulled = false; celula.add(fibras);
  const rot = (() => { const t = lienzo(512, 96, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(2.9, .545, 1); s.position.set(0, 3.45, 0); s.renderOrder = 9; celula.add(s); let ult; s.userData.poner = txt => { if (txt === ult) return; ult = txt; const { g } = t.userData; g.clearRect(0, 0, 512, 96); g.fillStyle = 'rgba(8,24,40,.72)'; g.beginPath(); g.roundRect(6, 8, 500, 80, 40); g.fill(); g.fillStyle = '#dff8ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px Figtree, sans-serif'; g.fillText(txt, 256, 52, 470); t.needsUpdate = true; }; return s; })();

  // Posiciones clave de cada cromátida en cada etapa: [τ, x, y, z, giro, escala, dobla, separa]
  const claves = tipo => {
    const K = Array.from({ length: 4 }, () => [[], []]), suelto = [[-.75, .55, .2, .5], [.7, .6, -.1, -.6], [-.55, -.7, -.15, -.9], [.65, -.6, .25, .7]];
    for (let c = 0; c < 4; c++) for (let h = 0; h < 2; h++) {
      const k = K[c][h], l = h ? 1 : -1, par = c < 2 ? 0 : 1, papa = c % 2, pon = (t, x, y, z = 0, g = l * -.2, e = 1, dob = 0, sep = l * .25) => k.push([t, x, y, z, g, e, dob, sep]);
      const [sx, sy, sz, sg] = suelto[c];
      pon(0, sx * .6 + l * .03, sy * .6, sz, sg, .15, 0, 0);
      if (tipo === 'mitosis') {
        const y = [1.35, -.7, .32, -1.6][c];
        pon(1.05, sx * .7 + l * .03, sy * .7, sz, sg + l * -.2, .35);
        pon(1.9, sx + l * .08, sy, sz, sg + l * -.2, 1);
        pon(2.55, l * .09, y, 0, l * -.2, .74); pon(3.05, l * .09, y, 0, l * -.2, .74);
        // cada cromátida hermana viaja a un polo, con el centrómero por delante
        pon(3.9, l * 1.65, y * .85, 0, 0, .74, -l * .9, 0);
        pon(4.7, l * 2.2, y * .55, 0, l * -.1, .72, -l * .5, 0);
        pon(6, l * 2.3 + (c - 1.5) * .22, y * .5, 0, l * -.25 + (c - 1.5) * .12, .72, -l * .2, 0);
      } else {
        // homólogos: se aparean en profase I y se separan en anafase I
        const lado = par === 0 ? (papa ? 1 : -1) : (papa ? -1 : 1), y1 = par === 0 ? .9 : -.95;
        pon(1.05, sx * .7 + l * .03, sy * .7, sz, sg + l * -.2, .35);
        pon(1.55, lado * .34 + l * .09, y1 * .8, 0, l * -.2, 1);
        pon(1.95, lado * .27 + l * .09, y1 * .8, 0, l * -.2, 1);
        pon(2.55, lado * .5 + l * .09, y1, 0); pon(3.05, lado * .5 + l * .09, y1, 0);
        pon(3.9, lado * 1.8 + l * .09, y1 * .8, 0, l * -.2, .95);
        const cx = lado * 2.25, dx = par === 0 ? -.45 : .6;
        pon(4.7, cx + dx * .8 + l * .08, y1 * .25, 0, l * -.2, .85);
        pon(5.5, cx + dx + l * .08, (par ? -.3 : .25), 0, l * -.2, .82);
        // meiosis II: eje vertical; las hermanas se separan arriba y abajo
        const H = Math.PI / 2;
        pon(6.1, cx + dx, -l * .14, 0, H, .66, 0, -l * .22); pon(7.05, cx + dx, -l * .14, 0, H, .66, 0, -l * .22);
        pon(7.9, cx + dx * .85, -l * 1.25, 0, H, .78, l * .7, 0);
        pon(9, cx + dx * .72, -l * 1.62, 0, dx * .4, .72, 0, 0);
      }
    }
    return K;
  };
  const KEY = { mitosis: claves('mitosis'), meiosis: claves('meiosis') };
  const interp = (k, t, out) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], f = suave(a[0], b[0], t); for (let j = 1; j < 8; j++) out[j] = mez(a[j], b[j], f); return out; };
  const tmp = new Float32Array(8), cen = Array.from({ length: 8 }, () => V3(0, 0, 0));
  let nFib = 0; const fibra = (a, b) => { if (nFib >= 64) return; p.subVectors(b, a); const l = p.length(); if (l < .05) return; Q.setFromUnitVectors(Y, p.divideScalar(l)); fibras.setMatrixAt(nFib++, M.compose(a, Q, S.set(1, l, 1))); S.set(1, 1, 1); };
  const PA = V3(0, 0, 0), PB = V3(0, 0, 0), PC = V3(0, 0, 0), PD = V3(0, 0, 0);
  const dividir = (tipo, fase, t) => {
    const n = FASES[tipo].length, tau = lim(fase, 0, 1) * n, mit = tipo === 'mitosis';
    // Membranas
    let centrosX, ry = 0, rDiv;
    if (mit) { const k = suave(3.4, 5.8, tau), r = mez(2.65, 1.95, k), d = 2.3 * k; mem[0].userData.forma(r, d, false); mem[0].position.set(0, 0, 0); mem[0].visible = true; mem[1].visible = false; centrosX = d; rDiv = r; }
    else if (tau < 5) { const k = suave(3.4, 4.95, tau), r = mez(2.65, 1.85, k), d = 2.25 * k; mem[0].userData.forma(r, d, false); mem[0].position.set(0, 0, 0); mem[0].visible = true; mem[1].visible = false; centrosX = d; rDiv = r; }
    else { const k = suave(7.3, 8.8, tau), r = mez(1.85, 1.36, k), d = 1.55 * k; mem.forEach((m, i) => { m.userData.forma(r, d, true); m.position.set(i ? 2.25 : -2.25, 0, 0); m.visible = true; }); centrosX = 2.25; ry = d; rDiv = r; }
    // Cromosomas
    const cond = suave(.95, 1.8, tau);
    for (let c = 0; c < 4; c++) for (let h = 0; h < 2; h++) {
      const q = interp(KEY[tipo][c][h], tau, tmp), m = CROM[c][h], u = m.userData.u, l = h ? 1 : -1, giro = q[4], e = q[5];
      m.position.set(q[1] + Math.sin(t * 1.1 + c * 2) * .015, q[2] + Math.cos(t * .9 + c) * .015, q[3] + (tau > 1 && tau < 2 && !mit ? l * .04 : 0));
      m.rotation.set(0, .25 * Math.sin(t * .5 + c), giro); u.uSep.value = q[7]; u.uDobla.value = q[6];
      m.scale.setScalar(Math.max(.001, e * cond)); m.visible = cond > .02;
      // entrecruzamiento en profase I: cromátidas no hermanas intercambian extremos
      const izq = c < 2 ? c === 0 : c === 3, cruza = !mit && h === (izq ? 1 : 0); u.uCruce.value = cruza ? mez(1.02, .38, suave(1.55, 1.95, tau)) : 2;
      const i = c * 2 + h; cen[i].copy(m.position); centros[i].position.copy(m.position).z += .1 * e; centros[i].visible = cond > .6;
    }
    // Envolturas nucleares y cromatina
    const env = [0, 0, 0, 0], pos = [];
    if (mit) { if (tau < 2.1) { env[0] = 1 - suave(1.6, 2.05, tau); pos[0] = [0, 0, 1.35]; } else { const a = suave(4.3, 4.95, tau); env[0] = env[1] = a; const x = Math.max(2.2, centrosX); pos[0] = [-x, 0, 1.15]; pos[1] = [x, 0, 1.15]; } }
    else {
      if (tau < 2.1) { env[0] = 1 - suave(1.7, 2.05, tau); pos[0] = [0, 0, 1.35]; }
      else if (tau < 6) { env[0] = env[1] = suave(4.5, 4.9, tau) * (1 - suave(5.4, 5.95, tau)); pos[0] = [-2.25, 0, 1.1]; pos[1] = [2.25, 0, 1.1]; }
      else { const a = suave(8.1, 8.7, tau), y = Math.max(1.5, ry); for (let i = 0; i < 4; i++) { env[i] = a; pos[i] = [i % 2 ? 2.25 : -2.25, i < 2 ? y : -y, .85]; } }
    }
    sobres.forEach((m, i) => { m.visible = env[i] > .03; if (m.visible) { m.position.set(pos[i][0], pos[i][1], 0); m.scale.setScalar(pos[i][2] * (.75 + .25 * env[i])); } });
    hilos.forEach((g, i) => { const a = i === 0 ? 1 - suave(1.05, 1.7, tau) : 0; g.visible = a > .03; g.scale.setScalar(1.05 * a + .001); g.position.set(0, 0, 0); g.rotation.y = t * .08; });
    // Huso y fibras
    nFib = 0;
    const huso = (i, x, y, a, b) => { const v = a; polos[i].visible = v > .02; polos[i].position.set(x, y, 0); polos[i].scale.setScalar(v); polos[i].rotation.z = t * .1; };
    polos.forEach(q => q.visible = false);
    if (mit || tau < 5.2) {
      const vis = suave(1.4, 2.2, tau) * (1 - (mit ? suave(4.3, 4.9, tau) : suave(3.95, 4.5, tau))), px = mez(2.25, 2.95, suave(3, 4.3, tau));
      if (vis > .02) {
        huso(0, -px, 0, vis); huso(1, px, 0, vis); PA.set(-px, 0, 0); PB.set(px, 0, 0);
        if (tau > 1.95) for (let c = 0; c < 4; c++) for (let h = 0; h < 2; h++) { const lado = mit ? (h ? 1 : -1) : ((c < 2 ? (c % 2 ? 1 : -1) : (c % 2 ? -1 : 1))); fibra(lado > 0 ? PB : PA, cen[c * 2 + h]); }
        if (tau > 2) for (const y of [2.1, .9, -.9, -2.1]) { let ax = -px, ay = 0; for (let j = 1; j <= 8; j++) { const x = -px + j / 8 * 2 * px, h = y * vis * Math.sin(j / 8 * Math.PI) ** .8 || 0; PC.set(ax, ay, -.3); PD.set(x, h, -.3); fibra(PC, PD); ax = x; ay = h; } }
      }
    } else {
      const vis = suave(5.3, 5.9, tau) * (1 - suave(8.1, 8.7, tau)), py = mez(1.55, 2.05, suave(7, 8, tau));
      if (vis > .02) for (let s = 0; s < 2; s++) {
        const x = s ? 2.25 : -2.25; huso(s * 2, x, py, vis); huso(s * 2 + 1, x, -py, vis); PA.set(x, py, 0); PB.set(x, -py, 0);
        for (let c = 0; c < 4; c++) for (let h = 0; h < 2; h++) { const i = c * 2 + h; if ((cen[i].x > 0) === (s === 1)) fibra(!h ? PA : PB, cen[i]); }
      }
    }
    for (let i = nFib; i < 64; i++) fibras.setMatrixAt(i, nulo); fibras.instanceMatrix.needsUpdate = true;
    rot.userData.poner(`${mit ? 'Mitosis' : 'Meiosis'} · ${nombreFase(tipo, fase)}`);
  };

  // ═══════════ Estado y controles ═══════════
  const val = { vista: 'huerto', caracter: 'guisante', madre: 'Aa', padre: 'Aa', fase: 0 };
  const cuenta = { n: 0, dominantes: 0, recesivos: 0, hijas: 0, hijos: 0, hijasAfectadas: 0, hijosAfectados: 0 };
  const lado = [0, 0]; let cola = 0, avisoFicha = false, sonido = 0;
  const dalton = () => val.caracter === 'daltonismo';
  const feno = g => g === 'aa';
  const letreros = () => {
    if (dalton()) { lA.userData.poner([[`Hijas: ${cuenta.hijas}`, 54], [`con daltonismo: ${cuenta.hijasAfectadas}`, 34]]); lB.userData.poner([[`Hijos: ${cuenta.hijos}`, 54], [`con daltonismo: ${cuenta.hijosAfectados}`, 34]]); }
    else { lA.userData.poner([[`Amarillas: ${cuenta.dominantes}`, 52], [cuenta.n ? fmt(cuenta.dominantes / cuenta.n * 100, 0) + ' %' : 'A_ (dominante)', 36]]); lB.userData.poner([[`Verdes: ${cuenta.recesivos}`, 52], [cuenta.n ? fmt(cuenta.recesivos / cuenta.n * 100, 0) + ' %' : 'aa (recesivo)', 36]]); }
  };
  const vaciarBandeja = () => { caidas = []; cola = 0; lado[0] = lado[1] = 0; gIM.count = dIM.count = cIM.count = ptIM.count = 0; for (const k in cuenta) cuenta[k] = 0; letreros(); };
  const montar = () => { // progenitores y cuadro de Punnett
    const d = dalton(); vM.g.visible = vP.g.visible = !d;
    for (const c of [...padres.children]) { padres.remove(c); c.traverse(o => o.geometry && o.geometry !== discoG && o.geometry !== cuadG && o.geometry.dispose()); }
    if (!d) {
      for (const [v, g] of [[vM, val.madre], [vP, val.padre]]) { for (let i = 0; i < 6; i++) v.semillas.setColorAt(i, feno(g) ? VER : AMA); v.semillas.instanceColor.needsUpdate = true; }
    } else {
      [[val.madre, true, -1.12], [val.padre, false, .72]].forEach(([g, mujer, z]) => { const f = ficha(mujer, mujer ? g === 'xx' : g === 'xY', g === 'Xx', .62); f.position.set(-3.85, .25, z); f.rotation.y = mujer ? 0 : .12; padres.add(f); });
    }
    const gen = g => d ? g.split('').map(a => a === 'Y' ? 'Y' : a === 'X' ? 'Xᴰ' : 'Xᵈ').join(' ') : g;
    lM.userData.poner([[`Madre: ${gen(val.madre)}`, 58]]); lP.userData.poner([[`Padre: ${gen(val.padre)}`, 58]]);
    const gm = gametos(val.madre), gp = gametos(val.padre), alelo = a => !d ? a : a === 'Y' ? 'Y' : a === 'X' ? 'Xᴰ' : 'Xᵈ';
    cabM.forEach((c, i) => c.userData.poner(alelo(gm[i]), '#f7c9d4')); cabP.forEach((c, i) => c.userData.poner(alelo(gp[i]), '#c4e4f8'));
    punnett(val.madre, val.padre).flat().forEach((r, i) => {
      const c = celdas[i]; c.g.traverse(o => o.material?.dispose()); c.g.clear(); c.txt.userData.poner([[gen(r.genotipo), d ? 40 : 46]]);
      if (d) { const f = ficha(r.sexo === 'hija', r.afectado, r.portador, .3); f.rotation.x = Math.PI / 2; c.g.add(f); }
      else { const m = sombra(new THREE.Mesh(guisG, organico(r.afectado ? VER : AMA, { borde: 0xfff4c0, fb: .16, rug: .34 }))); m.scale.setScalar(.27); c.g.add(m); }
    });
    letreros();
  };
  const nacer = cuantos => {
    let ultimo;
    for (let i = 0; i < cuantos; i++) {
      const h = cruzar(val.madre, val.padre, azarCruce); ultimo = h; cuenta.n++; h.afectado ? cuenta.recesivos++ : cuenta.dominantes++;
      if (h.sexo === 'hija') { cuenta.hijas++; if (h.afectado) cuenta.hijasAfectadas++; } else if (h.sexo === 'hijo') { cuenta.hijos++; if (h.afectado) cuenta.hijosAfectados++; }
      const s = dalton() ? (h.sexo === 'hijo' ? 1 : 0) : h.afectado ? 1 : 0, k = lado[s]++;
      const gm = gametos(val.madre), gp = gametos(val.padre), f = gm.indexOf(h.gm), c = gp.indexOf(h.gp);
      // con alelos repetidos, las casillas iguales son igual de probables
      const fila = gm[0] === gm[1] ? (azarCruce() < .5 ? 0 : 1) : f, colu = gp[0] === gp[1] ? (azarCruce() < .5 ? 0 : 1) : c; celdas[fila * 2 + colu].luz = 1;
      let meta, escala = .1, max = COLS * FILAS * CAPAS;
      if (dalton()) { const kk = k % 160; meta = [(s ? 1.125 : -1.125) + (kk % 5 - 2) * .39, .15 + Math.floor(k / 40) * .095, (Math.floor(kk % 40 / 5) - 3.5) * .29]; escala = .135; max = 320; }
      else meta = ranura(s, k % max);
      if (k < max) caidas.push({ h, s, meta, escala, t: -(cuantos > 1 ? i / cuantos * 1.6 : 0) - cola * .0, desde: [-.4 + (R() - .5) * 1.2, 2.6 + R() * .6, -.3 + (R() - .5) * .8], idx: null, giro: R() * 6 });
    }
    return ultimo;
  };
  const asignar = c => { // reserva un lugar en la malla instanciada
    const h = c.h; if (dalton()) { const im = h.sexo === 'hija' ? dIM : cIM; if (im.count >= 700) return false; c.im = im; c.idx = im.count++; im.setColorAt(c.idx, h.afectado ? INDIGO : CREMA); im.instanceColor.needsUpdate = true; if (h.portador && ptIM.count < 700) c.punto = ptIM.count++; }
    else { if (gIM.count >= MAXG) return false; c.im = gIM; c.idx = gIM.count++; gIM.setColorAt(c.idx, h.afectado ? VER : AMA); gIM.instanceColor.needsUpdate = true; }
    return true;
  };
  const camaras = {
    inicio: { get pos() { const k = esc.w < esc.h ? 1.3 : 1; return [.1, .55 + 4.5 * k, .2 + 10.2 * k]; }, mira: [.1, .55, .2], fov: 42, ampMax: 2.3 },
    huerto: { pos: [-4.6, 3.3, 6.2], mira: [-2.7, .25, .3], fov: 42 },
    punnett: { pos: [2.55, 3.1, 4.9], mira: [4.05, 1.55, -.5], fov: 42 },
    nucleo: { get pos() { const k = esc.w < esc.h ? 1.3 : 1; return [.5, CY + .6, 9.7 * k]; }, mira: [0, CY + .15, 0], fov: 42, ampMax: 2 }
  };
  let yendo = false;
  const escenario = () => {
    const h = val.vista === 'huerto'; huerto.visible = h; celula.visible = !h; escena.fog = h ? bruma : brumaC;
    L.color.set(h ? 0xffc890 : 0xfff0e8); L.intensity = h ? 3.4 : 2.2; L.position.set(h ? -9 : 5, h ? 8 : 8, h ? 4 : 9); hemi.intensity = h ? .55 : .35; rel.intensity = h ? .9 : 1.4;
    esc.sol = h ? SOL : null; esc.rayos = .28; if (!h) esc.fin.uniforms.uRayos.value = 0;
    esc.dof.uniforms.uAp.value = h ? .35 : .2; esc.bloom.strength = h ? .24 : .45; esc.bloom.threshold = h ? 1.15 : 1; esc.fin.uniforms.uVin.value = h ? .45 : .7;
  };
  const cambiarVista = (v, mover = true) => {
    val.vista = v; escenario(); if (mover) { yendo = true; esc.ir(v === 'huerto' ? camaras.inicio : camaras.nucleo); yendo = false; }
  };
  escenario(); montar();
  const fraccion = () => cuenta.n ? cuenta.recesivos / cuenta.n : 0;
  const nombreF = () => val.vista === 'huerto' ? nombreFase('meiosis', val.fase) : nombreFase(val.vista, val.fase);
  const opciones = l => l.map(g => [g, !dalton() ? g : ({ XX: 'XX (ve los colores)', Xx: 'Xx (portadora)', xx: 'xx (con daltonismo)', XY: 'XY (ve los colores)', xY: 'xY (con daltonismo)' })[g]]);

  return {
    ambiente: 'molecular', valores: val, camaras,
    puntos: [{ id: 'guisante', n: 'Guisante', p: [-3.1, .75, .4], cam: 'huerto' }, { id: 'punnett', n: 'Cuadro de Punnett', p: () => [4.9, 3.35, -1], cam: 'punnett' }, { id: 'cromosomas', n: 'Cromosomas', p: () => val.vista === 'huerto' ? [1.6, 2.6, -2] : [-1.6, CY + 2.2, 0], cam: 'nucleo' }],
    get controles() {
      const C = CARACTERES[val.caracter];
      return [{ id: 'vista', t: 'o', n: 'Ver', op: [['huerto', 'Huerto'], ['meiosis', 'Meiosis'], ['mitosis', 'Mitosis']] }, { id: 'caracter', t: 'o', n: 'Carácter', op: [['guisante', 'Color del guisante'], ['daltonismo', 'Daltonismo (ligado al X)']] },
        { id: 'madre', t: 'o', n: 'Madre', op: opciones(C.madre) }, { id: 'padre', t: 'o', n: 'Padre', op: opciones(C.padre) },
        { id: 'cruzar', t: 'b', n: '1 descendiente', pri: true }, { id: 'cien', t: 'b', n: '+100' }, { id: 'fase', t: 'r', n: 'Avance de la división', min: 0, max: 1, paso: .005, pct: 1 }, { id: 'limpiar', t: 'b', n: 'Vaciar la bandeja', chico: true }];
    },
    poner(k, v) {
      if (k === 'vista') { cambiarVista(v); audio.efecto('toque'); return true; }
      if (k === 'caracter') {
        val.caracter = v; [val.madre, val.padre] = CARACTERES[v].inicio; vaciarBandeja(); montar(); audio.efecto('toque');
        if (v === 'daltonismo' && !avisoFicha) { avisoFicha = true; avisar('Fichas de familia: círculo = mujer o hija, cuadrado = hombre o hijo. Azul oscuro = con daltonismo; círculo con punto = portadora. Xᴰ es el alelo común y Xᵈ el del daltonismo.', 9); }
        return true;
      }
      if (k === 'madre' || k === 'padre') { if (!CARACTERES[val.caracter][k].includes(v)) return; val[k] = v; vaciarBandeja(); montar(); audio.efecto('clic'); return true; }
      if (k === 'fase') { val.fase = lim(+v, 0, 1); if (val.vista === 'huerto') { cambiarVista('meiosis'); return true; } return; }
      if (k === 'limpiar') { vaciarBandeja(); audio.efecto('toque'); return true; }
      if (k === 'cruzar' || k === 'cien') {
        const volver = val.vista !== 'huerto'; if (volver) cambiarVista('huerto');
        const h = nacer(k === 'cien' ? 100 : 1); letreros(); audio.efecto(k === 'cien' ? 'logro' : 'gota');
        if (k === 'cruzar') avisar(dalton() ? `Nació ${h.sexo === 'hija' ? 'una hija' : 'un hijo'}${h.afectado ? ' con daltonismo' : h.portador ? ' portadora' : ' sin daltonismo'}.` : `Mamá aportó ${h.gm} y papá ${h.gp}: semilla ${h.genotipo}, ${h.afectado ? 'verde' : 'amarilla'}.`, 3);
        return volver;
      }
      val[k] = v;
    },
    estado: () => ({ ...val, ...cuenta, fraccion: fraccion(), esperada: probabilidad(val.madre, val.padre), nombreFase: nombreF() }),
    lecturas() {
      if (val.vista !== 'huerto') { const c = conteo(val.vista, val.fase); return [['Fase', nombreFase(val.vista, val.fase)], ['Células', String(c.celulas)], ['Cromosomas por célula', `${c.cromosomas} (${c.juego})`], ['Cromátidas por cromosoma', String(c.cromatidas)], ['Colores', 'rosa: de mamá · celeste: de papá']]; }
      const pc = x => fmt(x * 100, 1) + ' %';
      return dalton() ? [['Descendientes', String(cuenta.n)], ['Con daltonismo', cuenta.n ? `${cuenta.recesivos} (${pc(fraccion())})` : '—'], ['Esperado en total', pc(probabilidad(val.madre, val.padre))], ['Esperado en hijos', pc(probabilidad(val.madre, val.padre, 'hijo'))], ['Esperado en hijas', pc(probabilidad(val.madre, val.padre, 'hija'))]]
        : [['Descendientes', String(cuenta.n)], ['Amarillas (A_)', String(cuenta.dominantes)], ['Verdes (aa)', String(cuenta.recesivos)], ['Fracción verde', cuenta.n ? pc(fraccion()) : '—'], ['Verde esperada', pc(probabilidad(val.madre, val.padre))]];
    },
    alIr(c) {
      if (yendo) return; if (c === 'nucleo' && val.vista === 'huerto') { val.vista = 'meiosis'; escenario(); refrescar(); } else if ((c === 'huerto' || c === 'punnett') && val.vista !== 'huerto') { val.vista = 'huerto'; escenario(); refrescar(); }
    },
    tocar(ray) {
      if (val.vista !== 'huerto') { const h = ray.intersectObjects(CROM.flat())[0] || ray.intersectObjects(mem)[0]; if (h) { audio.efecto('burbuja'); return 'cromosomas'; } return; }
      if (ray.intersectObject(tablero, true)[0]) { audio.efecto('toque'); return 'punnett'; }
      if (ray.intersectObjects([vM.g, vP.g, padres, bandeja], true)[0]) { audio.efecto('burbuja'); return 'guisante'; }
    },
    tick(dt, t) {
      if (val.vista !== 'huerto') { dividir(val.vista, val.fase, t); motC.userData.u.t.value = t; return; }
      esc.sol = SOL; mot.userData.u.t.value = t;
      let cambio = false; sonido -= dt;
      for (const c of caidas) {
        if (c.listo) continue; c.t += dt; if (c.t < 0) continue; if (c.idx === null && !asignar(c)) { c.listo = true; continue; }
        const u = Math.min(1, c.t / .75), [x, y, z] = c.desde, m = c.meta, cae = u < .7 ? (u / .7) ** 2 : 1 - Math.sin((u - .7) / .3 * Math.PI) * .09;
        p.set(mez(x, m[0], Math.min(1, u / .75)), mez(y, m[1], cae), mez(z, m[2], Math.min(1, u / .75)));
        Q.setFromEuler(E.set(0, dalton() ? (1 - u) * c.giro : c.giro * u, 0)); c.im.setMatrixAt(c.idx, M.compose(p, Q, S.setScalar(c.escala))); if (c.punto !== undefined) ptIM.setMatrixAt(c.punto, M); S.set(1, 1, 1); cambio = true;
        if (u >= 1) { c.listo = true; if (sonido <= 0) { audio.efecto('rebote', .5); sonido = .08; } }
      }
      if (cambio) for (const im of [gIM, dIM, cIM, ptIM]) im.instanceMatrix.needsUpdate = true;
      celdas.forEach(c => { c.luz *= Math.exp(-dt * 1.6); c.m.emissive.setRGB(1, .72, .25); c.m.emissiveIntensity = c.luz * .65; c.g.position.z = .3 + c.luz * .2; });
    }
  };
}
