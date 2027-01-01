// El plato saludable: comida panameña sobre una mesa con luz de tarde. Arrastra o toca los ingredientes.
// Las cantidades salen de js/modelos/plato.js y son aproximadas. Los cubitos de azúcar representan unos 4 g cada uno.
import { azar, fbm, ruido, lim, mez, suave, fmt, mallaSDF, smin, elip, caps, detallar, instancias, colorear, matriz, lienzo, unir, texturaPunto } from '../motor/util.js';
import { polvo, fondo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import { ALIMENTOS, MAXIMO, calcular, metaEnergia } from '../modelos/plato.js';

const IDS = Object.keys(ALIMENTOS), PZ = .45, RP = 1.62;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  esc.dof.uniforms.uAp.value = .22; esc.bloom.strength = .14; esc.bloom.threshold = 1.05; esc.fin.uniforms.uTinte.value.set(1.05, 1, .93); esc.fin.uniforms.uSat.value = 1.14; esc.fin.uniforms.uVin.value = .42; esc.lims = { phMax: 1.35, dMax: 16 };
  escena.environment = esc.entorno({ arriba: 0xfff0dc, abajo: 0x6a4428, luces: [[-12, 8, 6, 8, 8, 0xffd7a0, 7], [12, 6, -4, 5, 8, 0xdcecff, 3], [0, 12, 2, 7, 7, 0xffffff, 1.4]], fuerza: .7 }); escena.environmentIntensity = .62;
  escena.add(fondo(0x3b5a34, 0x8a6a36, 0xd9a55a, .75));
  const L = new THREE.DirectionalLight(0xffdcae, 2.9); L.position.set(-6, 9, 4.5); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 12, top: 7, bottom: -6, near: 2, far: 30 }); L.shadow.bias = -.0004; L.shadow.normalBias = .018; L.shadow.radius = 3;
  escena.add(L, L.target, new THREE.HemisphereLight(0xffeeda, 0x5a3a22, .55));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .6, clearcoatRoughness: .3, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };

  // ——— Mesa de madera y mantel con borde de mola ———
  const madera = detallar(std(0x8a5630, { roughness: .45 }), { escala: 1, estirar: [.35, 3, 4], relieve: .025, color2: 0x4a2a15, contraste: 1.5, extra: 'float vt=sin((vObj.z*6.+fbm(vObj*vec3(.6,1.,3.))*9.)*3.);diffuseColor.rgb*=.82+.14*vt+.22*fbm(vObj*vec3(3.,1.,50.));float ju=smoothstep(.014,.0,abs(fract(vObj.z/1.5+.5)-.5)*1.5);diffuseColor.rgb*=1.-.65*ju;' });
  pon(new THREE.BoxGeometry(30, .5, 11), madera, 2, -.25, -.2);
  const tela = lienzo(1024, 768, (g, w, h) => {
    g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) { g.fillStyle = `rgba(150,120,80,${.05 + R() * .08})`; g.fillRect(0, y, w, 2); } for (let x = 0; x < w; x += 5) { g.fillStyle = `rgba(255,255,255,${R() * .16})`; g.fillRect(x, 0, 2, h); }
    [['#b3261e', 14, 46], ['#f2a013', 50, 10], ['#1d5d63', 66, 16]].forEach(([c, m, a]) => { g.strokeStyle = c; g.lineWidth = a; g.strokeRect(m, m, w - 2 * m, h - 2 * m); });
    const zig = (x0, y0, dx, dy, nx, ny, n) => { g.strokeStyle = '#f7e9c6'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= n; i++) { const s = i % 2 ? 11 : -11, px = x0 + dx * i / n + nx * s, py = y0 + dy * i / n + ny * s; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
    zig(20, 16, w - 40, 0, 0, 1, 50); zig(20, h - 16, w - 40, 0, 0, 1, 50); zig(16, 20, 0, h - 40, 1, 0, 36); zig(w - 16, 20, 0, h - 40, 1, 0, 36);
  });
  pon(new THREE.PlaneGeometry(4.6, 3.75).rotateX(-Math.PI / 2), std(0xffffff, { map: tela, roughness: .92 }), 0, .006, PZ, escena, false);

  // ——— Plato de cerámica con la guía dibujada ———
  const ceramica = fis(0xe9e4d8, { roughness: .18, clearcoat: 1, clearcoatRoughness: .08 });
  pon(torno([[0, .02], [1.18, .02], [1.28, .005], [1.34, .03], [RP - .03, .15], [RP, .18], [RP - .04, .2], [RP - .14, .17], [1.36, .085], [1.25, .072], [0, .07]], 90), ceramica, 0, 0, PZ);
  pon(new THREE.TorusGeometry(RP - .09, .014, 8, 120).rotateX(Math.PI / 2), fis(0x1d6a74), 0, .19, PZ, escena, false);
  const guia = lienzo(512, 512, (g, w) => { const c = w / 2, r = 250; g.strokeStyle = 'rgba(90,110,90,.38)'; g.lineWidth = 3; g.setLineDash([9, 10]); g.beginPath(); g.moveTo(c, c - r); g.lineTo(c, c + r); g.moveTo(c, c); g.lineTo(c + r, c); g.stroke(); g.setLineDash([]); g.font = '800 27px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(70,110,60,.62)'; g.fillText('verduras', c - 112, c - 16); g.fillText('y frutas', c - 112, c + 18); g.fillStyle = 'rgba(150,100,40,.62)'; g.fillText('cereal', c + 105, c - 105); g.fillStyle = 'rgba(150,60,40,.62)'; g.fillText('proteína', c + 105, c + 125); });
  pon(new THREE.CircleGeometry(1.25, 64).rotateX(-Math.PI / 2), std(0xffffff, { map: guia, transparent: true, roughness: .3, depthWrite: false }), 0, .074, PZ, escena, false);

  // ————————————————— Recetas: cada una devuelve una porción apoyada en y = 0 —————————————————
  const esf = new THREE.SphereGeometry(1, 8, 6);
  const monticulo = (rx, ry, rz, color, ruid = .12) => { const g = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + fbm(v.x * 3, v.y * 3, v.z * 3) * ruid * 2; p.setXYZ(i, v.x * rx * k, v.y * ry * k, v.z * rz * k); } g.computeVertexNormals(); return { geo: g, mat: std(color, { roughness: .8 }) }; };
  /** Punto al azar sobre un montículo, con su normal. */
  const sobre = (rx, ry, rz, k = 1) => { const a = R() * 6.283, h = Math.acos(1 - R() * .97), n = V(Math.sin(h) * Math.cos(a), Math.cos(h), Math.sin(h) * Math.sin(a)); return [V(n.x * rx * k, n.y * ry * k, n.z * rz * k), n]; };

  // Arroz: granos sueltos sobre un montículo
  const arrozM = fis(0xffffff, { flatShading: false, roughness: .42, clearcoat: .35, emissive: 0x201a0e, emissiveIntensity: .2 }), base = monticulo(.42, .27, .37, 0xb7a676, .1);
  const granoG = new THREE.IcosahedronGeometry(1, 0); { const p = granoG.attributes.position, n = granoG.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); }
  const granos = (() => { const g = grupo(); g.removeFromParent(); pon(base.geo, base.mat, 0, 0, 0, g); const q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(.019, .019, .05); const im = instancias(granoG, arrozM, 950, (i, m) => { const [p] = sobre(.43, .28, .38, .99 + R() * .07); q.setFromEuler(e.set((R() - .5) * .9, R() * 6.3, (R() - .5) * .9)); return m.compose(p, q, s); }, { sombra: false }); colorear(im, (i, c) => c.setHSL(.115, .4 + R() * .3, .66 + R() * .2)); g.add(im); for (let i = 0; i < 14; i++) { const [p] = sobre(.45, .3, .39); pon(new THREE.BoxGeometry(.03, .008, .02), std(0x3f7d2a), p.x, p.y, p.z, g, false).rotation.set(R(), R() * 6, R()); } return g; })();

  // Frijoles: granos en forma de riñón en su salsa
  const porotos = (() => {
    const g = new THREE.Group(), pg = new THREE.SphereGeometry(1, 9, 6), p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * .07, y * .04, (z + .55 * (x * x - .4)) * .044); } pg.computeVertexNormals();
    const salsa = monticulo(.43, .07, .37, 0x571a10, .1); salsa.mat = fis(0x53180e, { roughness: .12, clearcoat: 1 }); pon(salsa.geo, salsa.mat, 0, 0, 0, g);
    const q = new THREE.Quaternion(), e = new THREE.Euler(), s = V();
    const im = instancias(pg, fis(0xffffff, { roughness: .22, clearcoat: .9 }), 170, (i, m) => { const [pos] = sobre(.38, .18, .33, i < 55 ? .65 : .97); q.setFromEuler(e.set((R() - .5) * .8, R() * 6.3, (R() - .5) * .8)); return m.compose(pos, q, s.setScalar(.7 + R() * .2)); }, { sombra: false });
    colorear(im, (i, c) => c.setHSL(.992 + R() * .025, .65 + R() * .2, .11 + R() * .1)); g.add(im); for (let i = 0; i < 9; i++) { const [pos] = sobre(.34, .2, .3); pon(new THREE.BoxGeometry(.035, .012, .03), std(i % 2 ? 0xe8d9b0 : 0x4c7d25), pos.x, pos.y + .015, pos.z, g, false).rotation.set(R(), R() * 6, R()); } return g;
  })();

  // Pollo: muslo dorado con marcas de parrilla y su hueso
  const pierna = (() => {
    const g = new THREE.Group();
    const f = (x, y, z) => { let d = caps(x, y, z, [-.24, .11, 0], [.02, .13, 0], .052, .1); d = smin(d, elip(x, y, z, .14, .15, 0, .25, .15, .19), .12); return d + fbm(x * 12, y * 12, z * 12, 3) * .012; };
    const claro = C(0xd98a2c), medio = C(0xb55a16), tost = C(0x5a2606);
    pon(mallaSDF(f, [-.36, -.04, -.25], [.45, .34, .25], .022, (x, y, z) => { const n = fbm(x * 8, y * 8, z * 8, 4), c = medio.clone().lerp(claro, lim(n * 2.4 + .3, 0, 1)); const raya = Math.abs(((x * .8 + z * .6) * 7.5 % 1 + 1) % 1 - .5); if (raya < .11 && y > .15) c.lerp(tost, .85 * suave(.11, .04, raya)); c.lerp(tost, lim(-n * 2 - .1, 0, .6)); return c; }), fis(0xffffff, { vertexColors: true, roughness: .27, clearcoat: .8 }), 0, 0, 0, g);
    const hueso = std(0xf3e9d2, { roughness: .45 }); const h = pon(new THREE.CylinderGeometry(.027, .032, .16, 12), hueso, -.31, .1, 0, g); h.rotation.z = Math.PI / 2 - .1;
    for (const z of [-.027, .027]) pon(new THREE.SphereGeometry(.037, 12, 10), hueso, -.395, .092, z, g);
    for (let i = 0; i < 16; i++) pon(new THREE.BoxGeometry(.018, .004, .012), std(0x3e6a1c), .02 + R() * .28, .29 - R() * .03, (R() - .5) * .2, g, false).rotation.y = R() * 6;
    return g;
  })();

  // Rodajas con textura pintada (limón, tomate, pepino)
  const disco = (tex, r, alto, borde, y = 0) => { const g = new THREE.CylinderGeometry(r, r, alto, 32); const m = new THREE.Mesh(g, [fis(borde), fis(0xffffff, { map: tex, roughness: .3 }), fis(borde)]); m.castShadow = m.receiveShadow = true; m.position.y = y; return m; };
  const rodaja = (fondoC, dibujar) => lienzo(256, 256, g => { g.fillStyle = fondoC; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill(); dibujar(g); });
  const gajos = (piel, medulla, pulpa) => rodaja(piel, g => { g.fillStyle = medulla; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = pulpa; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 98, i * .698 + .07, (i + 1) * .698 - .07); g.fill(); } g.fillStyle = medulla; g.beginPath(); g.arc(128, 128, 13, 0, 7); g.fill(); });
  const limonT = gajos('#6f9d1e', '#eef2c2', '#b9d548');

  // Pescado: pargo frito entero
  const pargo = (() => {
    const g = new THREE.Group();
    const f = (x, y, z) => { let d = elip(x, y, z, .04, .075, 0, .4, .085, .21); d = smin(d, elip(x, y, z, .33, .07, .01, .19, .07, .13), .09); d = smin(d, caps(x, y, z, [-.3, .06, 0], [-.46, .045, 0], .07, .035), .08); const corte = Math.abs(((x - z * .55) * 6.5 % 1 + 1) % 1 - .5); if (x > -.28 && x < .2 && y > .1) d += .016 * suave(.14, 0, corte); return d; };
    const dorado = C(0xd5862a), rojo = C(0xb23c18), carne = C(0xf0c27a), tost = C(0x6a2f0a);
    pon(mallaSDF(f, [-.56, -.03, -.25], [.56, .19, .25], .017, (x, y, z) => { const n = fbm(x * 10, y * 10, z * 10, 4), c = dorado.clone().lerp(rojo, suave(0, -.16, z) * .8 + suave(.22, .4, x) * .5); c.lerp(tost, lim(-n * 2.2, 0, .7)); const corte = Math.abs(((x - z * .55) * 6.5 % 1 + 1) % 1 - .5); if (x > -.28 && x < .2 && y > .1) c.lerp(carne, suave(.1, .01, corte)); const ag = Math.abs(Math.hypot(x - .2, (z - .0) * 1.1) - .11); if (x < .26 && ag < .012) c.multiplyScalar(.6); return c; }), fis(0xffffff, { vertexColors: true, roughness: .3, clearcoat: .8 }), 0, 0, 0, g);
    const aleta = (pts, y) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); const m = pon(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .007, bevelThickness: .006, bevelSegments: 1 }).rotateX(-Math.PI / 2), fis(0xa8390f, { roughness: .45 }), 0, y, 0, g); return m; };
    aleta([[-.43, 0], [-.62, -.17], [-.58, -.08], [-.55, 0], [-.58, .08], [-.62, .17]], .038);
    aleta([[.18, -.18], [.12, -.29], [.07, -.23], [.02, -.3], [-.03, -.23], [-.09, -.29], [-.13, -.22], [-.22, -.24], [-.27, -.13]], .05);
    aleta([[-.02, .17], [-.17, .28], [-.24, .15]], .045);
    pon(new THREE.SphereGeometry(.036, 16, 12), fis(0xf4e7c4), .39, .125, -.035, g); pon(new THREE.SphereGeometry(.018, 12, 10), fis(0x0c0805, { clearcoat: 1, roughness: .05 }), .393, .157, -.035, g, false);
    const boca = pon(new THREE.TorusGeometry(.045, .007, 6, 16, 2), std(0x5a2408), .47, .09, .02, g); boca.rotation.set(-Math.PI / 2, 0, -.6);
    const lim1 = disco(limonT, .105, .03, 0x7aa41c, .175); lim1.position.set(-.07, .175, .02); lim1.rotation.set(.12, .4, -.08); g.add(lim1);
    return g;
  })();

  // Ensalada: lechuga rizada, tomate, pepino, zanahoria y cebolla morada
  const ensalada = (() => {
    const g = new THREE.Group();
    const hoja = (r, fase) => { const geo = new THREE.CircleGeometry(r, 40, 0, Math.PI * 2), p = geo.attributes.position, col = []; const a = C(0x4e9a1c), b = C(0xbede6a); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y) / r, t = Math.atan2(y, x), onda = Math.sin(t * 9 + fase) * .045 * d * d + Math.sin(t * 17 + fase * 2) * .02 * d * d, k = 1 + Math.sin(t * 11 + fase) * .09 * d; p.setXYZ(i, x * k, d * d * .11 + onda + Math.max(0, 1 - Math.abs(y / r) * 9) * .012, -y * .8 * k); const c = b.clone().lerp(a, suave(.15, .95, d)); col.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo; };
    const verde = std(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .55, emissive: 0x16300a, emissiveIntensity: .5 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i < 7 ? .22 : .08; const h = pon(hoja(.2 + R() * .07, i), verde, Math.cos(a) * r, .015 + i * .011, Math.sin(a) * r * .85, g); h.rotation.set((R() - .5) * .45, R() * 6.3, (R() - .5) * .45); }
    const tomate = rodaja('#d3261a', x => { x.fillStyle = '#ee5a3c'; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.257; x.fillStyle = '#a81d12'; x.beginPath(); x.ellipse(128 + Math.cos(a) * 58, 128 + Math.sin(a) * 58, 38, 25, a + 1.57, 0, 7); x.fill(); x.fillStyle = '#ffd98a'; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(128 + Math.cos(a) * 58 + (k - 3) * 8 * Math.cos(a + 1.57), 128 + Math.sin(a) * 58 + (k - 3) * 8 * Math.sin(a + 1.57) + (k % 2) * 9 - 4, 5, 3.5, k, 0, 7); x.fill(); } } x.fillStyle = '#f28a6a'; x.beginPath(); x.arc(128, 128, 22, 0, 7); x.fill(); });
    const pepino = rodaja('#2f6a1c', x => { x.fillStyle = '#d5ec9e'; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.fill(); x.fillStyle = '#eef7cf'; x.beginPath(); x.arc(128, 128, 62, 0, 7); x.fill(); x.fillStyle = '#c9d98a'; for (let i = 0; i < 24; i++) { const a = i * .9, r = 20 + (i % 3) * 15; x.beginPath(); x.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 8, 4.5, a, 0, 7); x.fill(); } });
    for (const [x, y, z, rx, rz] of [[.17, .19, -.06, .25, .3], [-.14, .18, .17, -.35, -.15], [-.04, .22, -.16, .3, -.1]]) { const t = disco(tomate, .13, .045, 0xc22114, y); t.position.set(x, y, z); t.rotation.set(rx, R() * 6, rz); g.add(t); }
    for (const [x, y, z, rx, rz] of [[.08, .18, .17, -.3, .2], [-.22, .19, -.03, .1, -.4], [.23, .14, .14, -.2, .35]]) { const t = disco(pepino, .11, .035, 0x35701d, y); t.position.set(x, y, z); t.rotation.set(rx, R() * 6, rz); g.add(t); }
    const zan = std(0xf58214, { roughness: .45 }); for (let i = 0; i < 22; i++) { const a = R() * 6.3, x = (R() - .5) * .4, z = (R() - .5) * .34; const m = pon(new THREE.CylinderGeometry(.008, .008, .16, 5), zan, x, .17 + R() * .09, z, g, false); m.rotation.set(Math.PI / 2 + (R() - .5) * .5, 0, a); }
    const cebolla = fis(0x8e2f7a, { roughness: .3 }); for (let i = 0; i < 4; i++) pon(new THREE.TorusGeometry(.07 + R() * .02, .01, 6, 24, 4 + R() * 2), cebolla, (R() - .5) * .3, .24 + i * .008, (R() - .5) * .25, g, false).rotation.set(Math.PI / 2 + (R() - .5) * .4, 0, R() * 6);
    return g;
  })();

  // Fruta: sandía, piña y papaya
  const frutas = (() => {
    const g = new THREE.Group();
    const cunaGeo = (r, a, alto) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, Math.PI / 2 - a / 2, Math.PI / 2 + a / 2); s.lineTo(0, 0); return new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2); };
    const cascara = (r, a, alto, grueso, color, y) => { const s = new THREE.Shape(); s.absarc(0, 0, r + grueso, Math.PI / 2 - a / 2, Math.PI / 2 + a / 2); s.absarc(0, 0, r, Math.PI / 2 + a / 2, Math.PI / 2 - a / 2, true); return [new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, y, 0), color]; };
    const rebanada = (r, a, alto, pulpa, capas, x, z, rot, semillas) => { const q = grupo(x, .012, z, g); q.rotation.y = rot; pon(cunaGeo(r, a, alto), fis(pulpa, { roughness: .28 }), 0, 0, 0, q); let rr = r; for (const [gr, col] of capas) { const [geo, c] = cascara(rr, a, alto + .02, gr, col, 0); pon(geo, std(c, { roughness: .45 }), 0, -.008, 0, q); rr += gr; } semillas?.(q); return q; };
    rebanada(.34, .95, .085, 0xe8242c, [[.022, 0xf4f1d0], [.034, 0x2c7a24]], -.02, .22, .55, q => { for (let i = 0; i < 13; i++) { const a = (R() - .5) * .7, d = .11 + R() * .18; const s = pon(esf, fis(0x140a08), Math.sin(a) * d, .1, -Math.cos(a) * d, q, false); s.scale.set(.011, .007, .018); s.rotation.y = -a; } });
    for (const [x, z, rot] of [[.17, .22, -.35], [.27, .06, -1.05]]) rebanada(.25, .72, .09, 0xffcf1e, [[.035, 0xc58a1c]], x, z, rot, q => { for (let i = -3; i <= 3; i++) { const a = i * .085; const s = pon(new THREE.BoxGeometry(.006, .004, .19), std(0xfff0a0), Math.sin(a) * .13, .103, -Math.cos(a) * .13, q, false); s.rotation.y = -a; } });
    const pap = grupo(-.06, .02, -.16, g); pap.rotation.y = .5;
    const media = (r, grueso, col, y, esc_z) => { const m = pon(new THREE.TorusGeometry(r, grueso, 12, 40, Math.PI), fis(col, { roughness: .3 }), 0, y, 0, pap); m.rotation.x = -Math.PI / 2; m.scale.z = esc_z; return m; };
    media(.22, .085, 0xff7a1c, .045, .65); media(.313, .016, 0x8fae2a, .04, 2); 
    for (let i = 0; i < 20; i++) { const a = .35 + R() * 2.45, d = .145 + R() * .03; const s = pon(esf, fis(0x17120c, { clearcoat: 1 }), Math.cos(a) * d, .095, -Math.sin(a) * d, pap, false); s.scale.setScalar(.012 + R() * .007); }
    return g;
  })();

  // Agua: vaso con hielo
  const vidrioM = vidrio(0xe8f6ff, .16), aguaM = new THREE.MeshPhysicalMaterial({ color: 0x4fc0f0, roughness: .05, transparent: true, opacity: .6, depthWrite: false, clearcoat: 1, emissive: 0x16506a, emissiveIntensity: .25 });
  const vaso = (() => { const g = new THREE.Group(); const a = pon(torno([[0, .03], [.18, .03], [.21, .54], [0, .54]], 32), aguaM, 0, 0, 0, g, false); a.renderOrder = 1; pon(torno([[0, 0], [.19, 0], [.2, .03], [.235, .7], [.222, .71], [.19, .04], [0, .04]], 40), vidrioM, 0, 0, 0, g, false).renderOrder = 2; pon(new THREE.TorusGeometry(.229, .008, 8, 40).rotateX(Math.PI / 2), fis(0xffffff, { roughness: .05 }), 0, .705, 0, g); const hielo = new THREE.MeshPhysicalMaterial({ color: 0xeefaff, roughness: .1, transparent: true, opacity: .55, clearcoat: 1, depthWrite: false }); for (const [x, y, z] of [[-.07, .5, .03], [.08, .53, -.04], [.01, .43, .08]]) pon(new THREE.BoxGeometry(.11, .1, .11), hielo, x, y, z, g).rotation.set(R(), R(), R()); const s = disco(limonT, .11, .025, 0x7aa41c); s.position.set(.21, .69, 0); s.rotation.set(0, 0, 1.25); s.rotation.order = 'YZX'; g.add(s); return g; })();

  // Soda: lata sin marca
  const etiquetaLata = lienzo(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e23a2e'); gr.addColorStop(1, '#8e1014'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 38; i++) { g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 9, 0, 7); g.globalAlpha = .18 + R() * .25; g.fill(); } g.globalAlpha = 1; g.font = 'italic 900 92px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [128, 384]) g.fillText('SODA', x, 128); g.fillStyle = '#ffd24a'; g.fillRect(0, 196, w, 12); });
  const lata = (() => { const g = new THREE.Group(), metal = std(0xd7dbe0, { metalness: .9, roughness: .25 }); const cuerpo = pon(new THREE.CylinderGeometry(.19, .19, .52, 40, 1, true), fis(0xffffff, { map: etiquetaLata, metalness: .35, roughness: .25 }), 0, .31, 0, g); cuerpo.rotation.y = -1.57; pon(torno([[0, .03], [.14, .01], [.19, .05]], 40), metal, 0, 0, 0, g); pon(torno([[.19, .57], [.165, .61], [.155, .615], [.148, .6], [0, .598]], 40), metal, 0, 0, 0, g); pon(new THREE.TorusGeometry(.035, .009, 6, 16).rotateX(Math.PI / 2), metal, .03, .606, 0, g); return g; })();

  // Frituras: patacones y carimañola
  const fritos = (() => {
    const g = new THREE.Group(), oro = C(0xf0b532), tost = C(0x9a5410);
    const pat = (r, sem) => mallaSDF((x, y, z) => { const a = Math.atan2(z, x), rr = r * (1 + .1 * Math.sin(a * 5 + sem) + .06 * Math.sin(a * 11 + sem)); const q = Math.hypot(x, z) - rr + .03, w = Math.abs(y - .04) - .013; return Math.min(Math.max(q, w), 0) + Math.hypot(Math.max(q, 0), Math.max(w, 0)) - .027 + ruido(x * 30 + sem, y * 30, z * 30) * .008; }, [-r * 1.3, -.02, -r * 1.3], [r * 1.3, .1, r * 1.3], .018, (x, y, z) => { const n = fbm(x * 14 + sem, y * 14, z * 14, 4); return oro.clone().lerp(tost, lim(suave(r * .7, r * 1.05, Math.hypot(x, z)) * .75 - n * 1.6, 0, 1)); });
    const mat = fis(0xffffff, { vertexColors: true, roughness: .35, clearcoat: .6 }), a = pat(.17, 1), b = pat(.16, 4);
    for (const [geo, x, y, z, rz] of [[a, -.15, 0, .08, 0], [b, .16, .01, .1, .1], [a, -.02, .08, -.02, -.14], [b, -.17, .02, -.15, .06]]) { const m = pon(geo, mat, x, y, z, g); m.rotation.set((R() - .5) * .2, R() * 6, rz); }
    const car = pon(mallaSDF((x, y, z) => caps(x, y, z, [-.17, 0, 0], [0, 0, 0], .025, .095) < caps(x, y, z, [0, 0, 0], [.17, 0, 0], .095, .025) ? caps(x, y, z, [-.17, 0, 0], [0, 0, 0], .025, .095) + ruido(x * 25, y * 25, z * 25) * .008 : caps(x, y, z, [0, 0, 0], [.17, 0, 0], .095, .025) + ruido(x * 25, y * 25, z * 25) * .008, [-.22, -.13, -.13], [.22, .13, .13], .018, (x, y, z) => oro.clone().lerp(tost, lim(.35 - fbm(x * 15, y * 15, z * 15, 4) * 2, 0, 1))), mat, .13, .15, -.09, g); car.rotation.set(0, -.6, .15);
    return g;
  })();

  const MODELO = { arroz: granos, frijol: porotos, pollo: pierna, pescado: pargo, ensalada, fruta: frutas, agua: vaso, soda: lata, frituras: fritos };

  // ——— Canasta de las frituras ———
  const mimbre = lienzo(256, 128, (g, w, h) => { g.fillStyle = '#9a6a32'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 24) { g.fillStyle = ((x / 24 + y / 16) & 1) ? '#c7954e' : '#7c5224'; g.beginPath(); g.roundRect(x + 1, y + 2, 22, 12, 6); g.fill(); } }); mimbre.wrapS = THREE.RepeatWrapping; mimbre.repeat.set(3, 1);
  const cuadros = lienzo(256, 256, g => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(200,40,35,.45)'; for (let i = 0; i < 256; i += 48) { g.fillRect(i, 0, 24, 256); g.fillRect(0, i, 256, 24); } });
  const canasta = (padre, k = 1) => { const q = grupo(0, 0, 0, padre); q.scale.setScalar(k); pon(torno([[0, .015], [.45, .015], [.55, .19], [.53, .2], [.43, .045], [0, .045]], 40), std(0xffffff, { map: mimbre, side: THREE.DoubleSide, roughness: .7 }), 0, 0, 0, q); pon(new THREE.TorusGeometry(.54, .028, 8, 48).rotateX(Math.PI / 2), std(0x7c5224), 0, .198, 0, q); pon(new THREE.PlaneGeometry(.62, .62).rotateX(-Math.PI / 2), std(0xffffff, { map: cuadros }), 0, .05, 0, q).rotation.y = .5; return q; };
  const FX = -2.85; canasta(escena, 1.05).position.set(FX, 0, .45);

  // ————————————————— Despensa: de aquí se arrastra o se toca —————————————————
  const etiqueta = (txt, { alto = .25, color = '#fff', fondoC = 'rgba(30,18,8,.82)', padre = escena } = {}) => { const t = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; padre.add(s); let antes; s.escribe = x => { if (x === antes) return; antes = x; const { g } = t.userData; g.clearRect(0, 0, 512, 112); g.font = '800 60px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(508, g.measureText(x).width + 60); g.fillStyle = fondoC; g.beginPath(); g.roundRect(256 - w / 2, 10, w, 92, 46); g.fill(); g.fillStyle = color; g.fillText(x, 256, 59, w - 40); t.needsUpdate = true; }; s.escribe(txt); return s; };
  const cuenco = fis(0xb4542a, { roughness: .42 }), cuencoIn = fis(0xf0e0c0, { roughness: .3 });
  const fuentes = {}, dianas = [];
  IDS.forEach((id, i) => {
    const x = (i - 4) * 1.02, z = -1.98 - Math.cos((i - 4) / 4 * 1.4) * .3 + .25, g = grupo(x, 0, z);
    if (id === 'agua') { const j = grupo(-.06, 0, -.05, g); pon(torno([[0, .03], [.26, .03], [.3, .3], [.26, .5], [0, .5]], 32), aguaM, 0, 0, 0, j, false); pon(torno([[0, 0], [.27, 0], [.33, .28], [.25, .62], [.22, .72], [.28, .82], [.26, .83], [.2, .73], [.23, .6], [.31, .28], [.25, .04], [0, .04]], 40), vidrioM, 0, 0, 0, j, false).renderOrder = 2; pon(new THREE.TorusGeometry(.2, .025, 8, 24, 3.6), fis(0xbfe6f5, { roughness: .1 }), -.3, .45, 0, j).rotation.z = 1.35; const v = vaso.clone(); v.position.set(.34, 0, .18); v.scale.setScalar(.62); g.add(v); }
    else if (id === 'soda') for (const [a, b] of [[-.18, -.08], [.2, .06]]) { const v = lata.clone(); v.position.set(a, 0, b); v.scale.setScalar(.92); g.add(v); }
    else if (id === 'frituras') { canasta(g, .78); const m = MODELO[id].clone(); m.scale.setScalar(.85); m.position.y = .04; g.add(m); }
    else { pon(torno([[0, 0], [.27, 0], [.31, .02], [.46, .2], [.47, .235], [.44, .235]], 36), cuenco, 0, 0, 0, g); pon(torno([[.44, .235], [.4, .19], [.27, .07], [0, .065]], 36), cuencoIn, 0, 0, 0, g); const m = MODELO[id].clone(); m.scale.setScalar({ pescado: .74, pollo: 1, ensalada: .88, fruta: .88, arroz: .82, frijol: .82 }[id]); m.position.y = id === 'pescado' ? .19 : .08; if (id === 'pescado') m.rotation.y = .5; g.add(m); }
    g.traverse(o => { o.castShadow = o.isMesh && o.geometry.type === 'LatheGeometry'; });
    const e = etiqueta('+ ' + ALIMENTOS[id].n, { alto: .21 }); e.position.set(x, .06, z + .55);
    const d = pon(new THREE.CylinderGeometry(.5, .5, .9, 12), new THREE.MeshBasicMaterial({ visible: false }), x, .4, z, escena, false); d.userData.id = id; dianas.push(d); fuentes[id] = { g, p: V(x, 0, z), salto: 0 };
  });

  // ————————————————— Lo que está servido —————————————————
  const val = { actividad: .5 }, cuenta = Object.fromEntries(IDS.map(k => [k, 0]));
  const DES = [[0, 0, 0, 0, 1], [.2, .13, -.16, 2.3, .82], [-.17, .22, .1, 4.1, .72]];
  const porciones = Object.fromEntries(IDS.map(id => [id, Array.from({ length: MAXIMO }, (_, i) => { const m = MODELO[id].clone(); m.visible = false; m.userData = { id, i, p: V(), de: V(), t: 1, rot: 0 }; escena.add(m); return m; })]));
  const GRUPO = { arroz: 'cereal', frijol: 'proteina', pollo: 'proteina', pescado: 'proteina', ensalada: 'verde', fruta: 'verde' };
  const SITIOS = { cereal: [[[.62, -.52]]], verde: [[[-.68, 0]], [[-.64, -.55], [-.62, .6]]], proteina: [[[.62, .64]], [[.38, .8], [.98, .38]], [[.28, .82], [.9, .8], [1.0, .24]]] };
  const destino = (id, i) => {
    if (id === 'agua') return V(2.05 + [0, .42, .04][i], 0, PZ + [.35, -.18, -.68][i]);
    if (id === 'soda') return V(2.82 + [0, .42, .12][i], 0, PZ + [.62, .08, -.42][i]);
    if (id === 'frituras') return V(FX + [-.02, .05, -.04][i], [.06, .17, .29][i], PZ);
    const g = GRUPO[id], hay = Object.keys(GRUPO).filter(k => GRUPO[k] === g && cuenta[k] > 0), n = Math.max(1, hay.length), [x, z] = SITIOS[g][n - 1][Math.max(0, hay.indexOf(id))];
    const [dx, dy, dz] = DES[i], k = n > 2 ? .5 : 1; return V(x + dx * k, .072 + dy, PZ + z + dz * k);
  };
  const escalaDe = id => { const g = GRUPO[id]; if (!g) return 1; const n = Object.keys(GRUPO).filter(k => GRUPO[k] === g && cuenta[k] > 0).length; return g === 'proteina' ? [1.4, 1.4, 1.08, .92][n] : g === 'verde' ? [1.65, 1.65, 1.28][n] : 1.55; };
  const ubicar = () => { for (const id of IDS) porciones[id].forEach((m, i) => { m.userData.p.copy(destino(id, i)); m.userData.s = escalaDe(id) * (GRUPO[id] ? DES[i][4] : 1); m.userData.rot = GRUPO[id] ? (id === 'pescado' ? [-.5, .35, -1.2][i] : id === 'pollo' ? [.5, 2.6, -1][i] : id === 'fruta' ? [.2, 2.2, -2][i] : DES[i][3]) : i * .4; }); };

  // Cubitos de azúcar (≈ 4 g c/u) y montoncito de sal
  const cubos = instancias(new THREE.BoxGeometry(.11, .11, .11), fis(0xfffdf6, { roughness: .55, emissive: 0x40382a, emissiveIntensity: .35 }), 27, () => false); cubos.frustumCulled = false; escena.add(cubos); const cubo = Array.from({ length: 27 }, () => ({ t: 0 }));
  const eAzucar = etiqueta('', { alto: .22, color: '#fff3c9' }); eAzucar.position.set(2.75, .72, PZ + 1.2); eAzucar.visible = false;
  const salM = std(0xffffff, { roughness: .5, emissive: 0x55514a, emissiveIntensity: .4 }), sal = grupo(FX + .2, 0, PZ + 1); { const geo = new THREE.ConeGeometry(.2, .13, 24).translate(0, .065, 0); pon(geo, salM, 0, 0, 0, sal); const im = instancias(new THREE.BoxGeometry(.018, .018, .018), salM, 90, (i, m) => { const a = R() * 7, r = R() ** .6 * .27; return matriz(Math.cos(a) * r, Math.max(.01, .125 * (1 - r / .2)), Math.sin(a) * r, R(), R(), R()); }, { sombra: false }); sal.add(im); }
  const eSal = etiqueta('', { alto: .21, color: '#fff' }); eSal.position.set(FX + .05, .42, PZ + 1.25); eSal.visible = false; sal.visible = false;

  // ————————————————— Balanza de energía —————————————————
  const BX = 9.4, bal = grupo(BX, 0, 0), laton = std(0xc99a45, { metalness: .85, roughness: .28 }), maderaO = detallar(std(0x5a3418, { roughness: .5 }), { escala: 2, estirar: [1, 6, 1], color2: 0x341c0c, contraste: 1.4 });
  pon(torno([[0, 0], [.9, 0], [.9, .12], [.55, .2], [.16, .3], [.11, 1.9], [.17, 2], [0, 2.02]], 40), maderaO, 0, 0, 0, bal);
  const viga = grupo(0, 2.05, 0, bal); pon(new THREE.CylinderGeometry(.05, .05, 3.3, 14).rotateZ(Math.PI / 2), laton, 0, 0, 0, viga); pon(new THREE.SphereGeometry(.13, 20, 14), laton, 0, 0, 0, viga); const aguja = pon(new THREE.ConeGeometry(.04, .55, 10).translate(0, .38, 0), fis(0xd8402a), 0, 0, .1, viga);
  const luzOk = pon(new THREE.SphereGeometry(.1, 20, 14), std(0x333333, { emissive: 0x000000 }), 0, 2.72, 0, bal);
  const platillo = () => { const g = grupo(0, 0, 0, bal); pon(torno([[0, 0], [.6, .04], [.74, .14], [.72, .16], [.58, .07], [0, .04]], 40), laton, 0, 0, 0, g); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, p = V(Math.cos(a) * .72, .15, Math.sin(a) * .72), t = V(0, 1.2, 0), d = t.clone().sub(p); const c = pon(new THREE.CylinderGeometry(.012, .012, d.length(), 6), laton, 0, 0, 0, g); c.position.addVectors(p, t).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); } return g; };
  const platoI = platillo(), platoD = platillo();
  const fichas = (padre, color, em) => { const im = instancias(new THREE.SphereGeometry(.13, 10, 8), fis(color, { emissive: em, emissiveIntensity: .45, roughness: .25 }), 40, () => false); padre.add(im); im.castShadow = false; im.frustumCulled = false; return im; };
  const fComida = fichas(platoI, 0xff9a1f, 0xa04400), fAct = fichas(platoD, 0x38b6ff, 0x005a90);
  const llenar = (im, n) => { let i = 0; const m = new THREE.Matrix4(); for (let c = 0; i < 40; c++) { const lado = Math.max(1, 4 - c), paso = .25; for (let a = 0; a < lado && i < 40; a++) for (let b = 0; b < lado && i < 40; b++, i++) im.setMatrixAt(i, i < n ? m.makeTranslation((a - (lado - 1) / 2) * paso, .17 + c * .19, (b - (lado - 1) / 2) * paso) : matriz(0, -50, 0)); } im.instanceMatrix.needsUpdate = true; };
  const eCom = etiqueta('', { alto: .3, color: '#ffd59a', padre: bal }), eAct = etiqueta('', { alto: .3, color: '#a8e2ff', padre: bal }), eBal = etiqueta('Balanza de energía', { alto: .3, padre: bal }), eAyuda = etiqueta('1 esfera ≈ 50 kcal', { alto: .21, padre: bal }); eBal.position.set(0, 3.15, 0); eAyuda.position.set(0, .16, 1);
  // objetos de cada tipo de actividad
  const libro = grupo(2.35, 0, .55, bal); [[0x2a6a9a, 0], [0xc9552b, .17]].forEach(([c, y]) => { pon(new THREE.BoxGeometry(.9, .16, .65), std(c), 0, .09 + y, 0, libro).rotation.y = y * 2; });
  const pelota = grupo(2.4, .36, .5, bal); { const ico = new THREE.IcosahedronGeometry(.36, 4), p = ico.attributes.position, col = [], centros = new THREE.IcosahedronGeometry(1, 0).attributes.position, cs = []; for (let i = 0; i < centros.count; i++) cs.push(V().fromBufferAttribute(centros, i).normalize()); const v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const d = Math.max(...cs.map(c => c.dot(v))); const k = d > .94 ? .03 : .92; col.push(k, k, k); } ico.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pon(ico, fis(0xffffff, { vertexColors: true, roughness: .4 }), 0, 0, 0, pelota); }

  // ——— Confeti y cartel de celebración ———
  const conf = instancias(new THREE.PlaneGeometry(.09, .055), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220, () => false, { sombra: false, recibe: false }); conf.frustumCulled = false; colorear(conf, (i, c) => c.setHSL(i / 11 % 1, .85, .58)); conf.visible = false; escena.add(conf); const papel = Array.from({ length: 220 }, () => ({ p: V(), v: V(), r: V() })); let tConf = 0;
  const fiesta = etiqueta('¡Plato arcoíris! Buen equilibrio', { alto: .5, color: '#fff', fondoC: 'rgba(40,120,40,.94)' }); fiesta.position.set(0, 1.5, PZ); fiesta.visible = false;
  const chispas = (() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: texturaPunto(), color: 0xffd577, size: .16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; escena.add(m); const vel = Array.from({ length: 60 }, () => V()); let t = 0; return { lanzar(p) { const a = geo.attributes.position; vel.forEach((v, i) => { const q = R() * 6.28, s = .5 + R() * 1.2; a.setXYZ(i, p.x, p.y + .15, p.z); v.set(Math.cos(q) * s, .6 + R() * 1.4, Math.sin(q) * s); }); t = .8; m.visible = true; }, tick(dt) { if (t <= 0) return; t -= dt; const a = geo.attributes.position; vel.forEach((v, i) => { v.y -= 4 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, Math.max(.05, a.getY(i) + v.y * dt), a.getZ(i) + v.z * dt); }); a.needsUpdate = true; m.material.opacity = lim(t * 2, 0, 1); m.visible = t > 0; } }; })();
  const mot = polvo(130, [11, 3.5, 6], 0xffe2b0, .014, .35); escena.add(mot);

  let res = calcular(cuenta), celebrado = false, dicho = false;
  const meta = () => metaEnergia(val.actividad);
  const refrescarEscena = () => {
    res = calcular(cuenta); ubicar(); const m = meta();
    llenar(fComida, Math.round(res.energia / 50)); llenar(fAct, Math.round(m / 50));
    eCom.escribe(`Comida ≈ ${res.energia} kcal`); eAct.escribe(`Actividad ≈ ${m} kcal`);
    libro.visible = val.actividad < .5; pelota.visible = !libro.visible;
    const nCubos = cuenta.soda * 9; eAzucar.visible = nCubos > 0; eAzucar.escribe(`≈ ${nCubos} cubitos de azúcar`);
    sal.visible = eSal.visible = cuenta.frituras > 0; sal.scale.setScalar(.7 + cuenta.frituras * .25); eSal.escribe(`sal ≈ ${fmt(cuenta.frituras * 1.5, 1)} g`);
    for (let i = 0; i < 27; i++) { const q = cubo[i]; if (i >= nCubos) q.t = 0; else if (!q.t) q.t = 1e-3 + (i % 9) * -.07; }
  };
  const celebrar = () => { tConf = 3; conf.visible = true; fiesta.visible = true; for (const q of papel) { q.p.set((R() - .5) * 3, .3 + R() * .4, PZ + (R() - .5) * 2); q.v.set((R() - .5) * 2.4, 2.2 + R() * 2.4, (R() - .5) * 2); q.r.set(R() * 9, R() * 9, R() * 9); } audio.efecto('logro'); };
  const MENSAJE = { soda: 'Una lata de soda trae ≈ 38 g de azúcar: unos 9 cubitos. Mejor de vez en cuando; para la sed, agua.', frituras: 'Las frituras dan mucha energía y sal. Rico de vez en cuando, no todos los días.', agua: 'El agua quita la sed sin azúcar. ¡Bien!' };
  const dichos = new Set();
  function agregar(id, desde) {
    if (cuenta[id] >= MAXIMO) { audio.efecto('error'); avisar(`Ya hay ${MAXIMO} porciones de ${ALIMENTOS[id].n.toLowerCase()}. Prueba con algo distinto: la variedad ayuda.`); return; }
    const m = porciones[id][cuenta[id]]; cuenta[id]++; refrescarEscena();
    m.visible = true; m.userData.de.copy(desde ?? fuentes[id].p).y += desde ? 0 : .35; m.userData.t = 0; m.position.copy(m.userData.de); fuentes[id].salto = .35;
    audio.efecto(id === 'agua' || id === 'soda' ? 'gota' : 'toque');
    if (MENSAJE[id] && !dichos.has(id)) { dichos.add(id); avisar(MENSAJE[id], 6); }
    else if (!dicho) { dicho = true; avisar('Las cantidades son aproximadas. Intenta llenar la mitad del plato con verduras y frutas.', 6); }
    if (res.equilibrio >= .85 && res.variedad >= 3 && !celebrado) { celebrado = true; celebrar(); }
    if (res.equilibrio < .85) celebrado = false;
  }
  function quitar(id) { if (!cuenta[id]) return; cuenta[id]--; porciones[id][cuenta[id]].visible = false; refrescarEscena(); audio.efecto('clic'); if (res.equilibrio < .85) { celebrado = false; fiesta.visible = false; } }
  function vaciar() { for (const id of IDS) { cuenta[id] = 0; for (const m of porciones[id]) m.visible = false; } celebrado = false; fiesta.visible = false; conf.visible = false; tConf = 0; refrescarEscena(); audio.efecto('clic'); }
  refrescarEscena();

  // ——— Arrastre ———
  const fantasmas = Object.fromEntries(IDS.map(id => { const m = MODELO[id].clone(); m.visible = false; escena.add(m); return [id, m]; }));
  let drag = null; const plano = new THREE.Plane(V(0, 1, 0), -.55), hit = V();
  const enMesa = ray => ray.ray.intersectPlane(plano, hit);
  const dentro = p => p.z > -1.15 && Math.abs(p.x) < 4.2 && p.z < 3.4;
  const tocarPorcion = ray => { const h = ray.intersectObjects(IDS.flatMap(k => porciones[k].filter(m => m.visible)), true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.id) o = o.parent; return o; };

  const camaras = { inicio: { pos: [0, 5.3, 5.15], mira: [0, 0, -.12], get fov() { return esc.w < esc.h ? 55 : 41; }, ampMax: 2.3 }, plato: { pos: [0, 3.5, 3.15], mira: [0, 0, PZ + .05], fov: 42, ampMax: 2.3 }, balanza: { pos: [BX + .4, 3, 6.4], mira: [BX + .35, 1.45, 0], fov: 40 } };
  const pto = (id, n, g, def) => ({ id, n, cam: 'plato', p: () => { const k = Object.keys(GRUPO).find(q => GRUPO[q] === g && cuenta[q]); return k ? [porciones[k][0].position.x, .6, porciones[k][0].position.z] : def; } });

  return {
    ambiente: 'bosque', camaras, valores: val,
    get controles() {
      return [...IDS.map(id => ({ id, t: 'b', n: '+ ' + ALIMENTOS[id].n, chico: 1, nota: `Agregar ${ALIMENTOS[id].porcion} de ${ALIMENTOS[id].n.toLowerCase()}` })), { id: 'actividad', t: 'r', n: '¿Cuánto te vas a mover hoy?', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'vaciar', t: 'b', n: 'Vaciar el plato', pri: true }];
    },
    poner(id, v) {
      if (ALIMENTOS[id]) { if (esc.toma === camaras.balanza) esc.ir(camaras.inicio); agregar(id); return; }
      if (id === 'vaciar') { vaciar(); return; }
      if (id === 'actividad') { val.actividad = lim(+v, 0, 1); refrescarEscena(); if (esc.toma !== camaras.balanza) esc.ir(camaras.balanza); audio.efecto('clic'); }
    },
    estado() { const { grupos, partes, ...r } = res; return { ...val, ...cuenta, ...r, meta: meta() }; },
    lecturas() {
      return [['Energía (aprox.)', `${res.energia} kcal de ≈ ${meta()}`], ['Proteína · fibra', `${fmt(res.proteina, 0)} g · ${fmt(res.fibra, 0)} g`], ['Azúcar · sal', `${fmt(res.azucar, 0)} g · ${fmt(res.sal, 1)} g`], ['Agua', `${res.agua} ${res.agua === 1 ? 'vaso' : 'vasos'}`], ['Variedad', `${res.variedad} de 4 grupos`], ['Equilibrio del plato', `${fmt(res.equilibrio * 100, 0)} %`]];
    },
    puntos: [pto('cereal', 'Cereales: energía', 'cereal', [.62, .4, PZ - .52]), pto('proteina', 'Proteínas: crecer y reparar', 'proteina', [.64, .4, PZ + .55]), pto('vegetal', 'Verduras y frutas', 'verde', [-.68, .4, PZ]), { id: 'agua', n: 'Agua', cam: 'plato', p: [2.1, .85, PZ + .35] }],
    grafica: {
      titulo: 'Reparto del plato', leyenda: [['verduras y frutas', '#6cc04a'], ['cereal', '#f0c04a'], ['proteína', '#e0704a']],
      dibujar(g, w, h) {
        const r = Math.min(h * .36, w * .19), torta = (x, p, t) => { let a = -Math.PI / 2; ['verde', 'cereal', 'proteina'].forEach((k, i) => { const b = a + p[k] * Math.PI * 2; g.fillStyle = ['#6cc04a', '#f0c04a', '#e0704a'][i]; g.beginPath(); g.moveTo(x, h * .45); g.arc(x, h * .45, r, a, b); g.fill(); a = b; }); g.strokeStyle = '#e8eef4'; g.lineWidth = 2; g.beginPath(); g.arc(x, h * .45, r, 0, 7); g.stroke(); g.fillStyle = '#dfe7ef'; g.font = '700 12px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText(t, x, h - 6); };
        torta(w * .27, { verde: .5, cereal: .25, proteina: .25 }, 'La guía'); torta(w * .73, res.partes, 'Tu plato');
      }
    },
    presionar(ray) {
      const d = ray.intersectObjects(dianas)[0];
      if (d) { drag = { id: d.object.userData.id, ini: V().copy(enMesa(ray) ?? d.point), p: V(), mov: 0 }; drag.p.copy(drag.ini); return true; }
      const m = tocarPorcion(ray); if (m) { drag = { id: m.userData.id, quita: m, ini: V().copy(enMesa(ray) ?? m.position), p: V(), mov: 0 }; drag.p.copy(drag.ini); return true; }
      return false;
    },
    mover(ray) {
      if (!drag || !enMesa(ray)) return; drag.p.copy(hit); drag.mov = Math.max(drag.mov, hit.distanceTo(drag.ini));
      if (drag.mov > .25) { const f = drag.quita ?? fantasmas[drag.id]; f.visible = true; f.position.set(hit.x, .55, hit.z); if (drag.quita) f.userData.t = -1; else f.scale.setScalar(escalaDe(drag.id) || 1); }
    },
    soltar() {
      const d = drag; drag = null; if (!d) return;
      if (d.quita) { if (d.mov <= .25) return; if (dentro(d.p) && Math.hypot(d.p.x, d.p.z - PZ) < 3.3) d.quita.userData.t = .4, d.quita.userData.de.copy(d.quita.position); else { d.quita.userData.t = 1; quitar(d.id); } return; }
      fantasmas[d.id].visible = false;
      if (d.mov <= .25) agregar(d.id); else if (dentro(d.p)) agregar(d.id, V(d.p.x, .55, d.p.z)); else audio.efecto('clic');
    },
    tocar(ray) {
      const m = tocarPorcion(ray); if (!m) return; const g = GRUPO[m.userData.id]; return g === 'verde' ? 'vegetal' : g ?? (m.userData.id === 'agua' ? 'agua' : undefined);
    },
    sobre(ray) { return ray.intersectObjects(dianas).length > 0 || !!tocarPorcion(ray); },
    tick(dt, t) {
      mot.userData.u.t.value = t; chispas.tick(dt);
      for (const id of IDS) {
        for (const m of porciones[id]) {
          const u = m.userData; if (!m.visible || u.t < 0) continue;
          if (u.t < 1) { const antes = u.t; u.t = Math.min(1, u.t + dt / .55); const k = suave(0, 1, u.t); m.position.lerpVectors(u.de, u.p, k); m.position.y += Math.sin(Math.PI * u.t) * .9; m.rotation.y = u.rot + (1 - k) * 2.5; m.scale.setScalar(u.s); if (u.t === 1 && antes < 1) { audio.efecto('rebote', .5); chispas.lanzar(m.position); u.golpe = .3; } }
          else { m.position.lerp(u.p, 1 - Math.exp(-dt * 8)); m.rotation.y = u.rot; u.golpe = Math.max(0, (u.golpe ?? 0) - dt); const s = Math.sin(u.golpe * 22) * u.golpe * .55; m.scale.set(u.s * (1 + s), u.s * (1 - s), u.s * (1 + s)); }
        }
        const f = fuentes[id]; f.salto = Math.max(0, f.salto - dt); f.g.position.y = Math.sin(f.salto / .35 * Math.PI) * .18;
      }
      // cubitos cayendo junto a las latas
      const q = new THREE.Matrix4();
      for (let i = 0; i < 27; i++) { const c = cubo[i]; if (!c.t) { cubos.setMatrixAt(i, matriz(0, -99, 0)); continue; } c.t = c.t + dt; if (c.t === 0) c.t = 1e-6; const n = i % 9, pila = i / 9 | 0, x = 2.3 + pila * .45 + (n % 3) * .12 - .02, z = PZ + 1.22 + pila * -.04, y = .056 + Math.floor(n / 3) * .112, k = lim(c.t / .45, 0, 1); cubos.setMatrixAt(i, c.t < 0 ? matriz(0, -99, 0) : q.copy(matriz(x, y + (1 - k * k) * 1.6, z, 0, (1 - k) * 3 + (n % 2) * .12, (1 - k) * 2))); }
      cubos.instanceMatrix.needsUpdate = true;
      const m = meta(), ang = lim((res.energia - m) / m, -1, 1) * .24; viga.rotation.z += (ang - viga.rotation.z) * (1 - Math.exp(-dt * 3));
      const a = viga.rotation.z, cx = Math.cos(a) * 1.65, sy = Math.sin(a) * 1.65; platoI.position.set(-cx, 2.05 - sy - 1.2, 0); platoD.position.set(cx, 2.05 + sy - 1.2, 0); eCom.position.set(-cx, 2.05 - sy + .35, .2); eAct.position.set(cx, 2.05 + sy + .35, .2);
      const ok = Math.abs(res.energia - m) <= .2 * m; luzOk.material.color.set(ok ? 0x7ae05a : 0x6a6a60); luzOk.material.emissive.set(ok ? 0x3fae20 : 0x000000);
      if (pelota.visible) { const s = esc.quieto ? 0 : Math.abs(Math.sin(t * (2 + val.actividad * 3))); pelota.position.y = .36 + s * (val.actividad - .45) * 1.1; pelota.rotation.z = t * val.actividad; }
      if (tConf > 0) { tConf -= dt; const mm = new THREE.Matrix4(); papel.forEach((q2, i) => { q2.v.y -= 3.2 * dt; q2.v.multiplyScalar(1 - dt * .9); q2.p.addScaledVector(q2.v, dt); if (q2.p.y < .04) { q2.p.y = .04; q2.v.set(0, 0, 0); } conf.setMatrixAt(i, mm.copy(matriz(q2.p.x, q2.p.y, q2.p.z, q2.r.x + t * 5 * (q2.p.y > .05), q2.r.y + t * 3 * (q2.p.y > .05), q2.r.z))); }); conf.instanceMatrix.needsUpdate = true; if (tConf <= 0) { conf.visible = false; fiesta.visible = false; } }
    }
  };
}
