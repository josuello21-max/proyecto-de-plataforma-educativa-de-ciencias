// Fotosíntesis en un viaje de escala: planta acuática en un frasco, corte de hoja, estomas, cloroplasto y membrana del tilacoide.
import { azar, ruido, fbm, detallar, instancias, colorear, matriz, unir, mallaSDF, elip, lim, mez, suave, fmt, tubo, organico, lienzo, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo, fondo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import { fotosintesis, apertura, acumular, RESPIRACION } from '../modelos/fotosintesis.js';

const COL = { blanca: 0xfff2d8, roja: 0xff3420, azul: 0x2f62ff, verde: 0x30ff58 };
const INICIO = { luz: .6, color: 'blanca', co2: 400, agua: .8, T: 25 };
const ESTACION = { inicio: 'frasco', hoja: 'hoja', estoma: 'estoma', cloroplasto: 'cloro', membrana: 'memb' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);
  const val = { ...INICIO };
  let acum = { o2: 0, glucosa: 0 }, est = 'frasco', llegada = 1, avisado = false;
  let F = fotosintesis(val), ap = apertura(val);

  escena.environment = esc.entorno({ arriba: 0xcfe6d6, abajo: 0x2c2a18, luces: [[-7, 8, 8, 6, 5, 0xfff0d4, 8], [9, 2, 2, 2, 7, 0xbfe8ff, 5], [2, 7, -8, 8, 3, 0xd8ff9a, 4]], fuerza: .6 }); escena.environmentIntensity = .75;
  escena.background = new THREE.Color(0x14251a);
  const L = new THREE.DirectionalLight(0xffeccc, 2.6); L.position.set(-7, 10, 9); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 3, far: 34 }); L.shadow.bias = -.0006; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0xc8ff9a, 1.2); contra.position.set(6, 5, -7); const hemi = new THREE.HemisphereLight(0xdbeedc, 0x3a3018, .7); escena.add(L, L.target, contra, hemi);
  esc.bloom.strength = .3; esc.fin.uniforms.uVin.value = .62; esc.fin.uniforms.uSat.value = 1.08;

  const bosqueF = cielo({ cenit: 0x1f3f2a, horizonte: 0x6b8a4a, sol: [-.4, .5, -.6], brillo: .75, nubes: 0 }); escena.add(bosqueF);
  const microF = fondo(0x061a10, 0x16452a, 0x4a6a18, .9); microF.visible = false; escena.add(microF);

  // Puñado de luces desenfocadas del bosque (solo con el frasco y la hoja)
  const bokeh = new THREE.Group(); escena.add(bokeh);
  { const t = lienzo(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.62, 'rgba(255,255,255,.65)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: [0x9fd05a, 0x4f8a34, 0xe8f0a0, 0x2f6a30, 0x78b048][i % 5], transparent: true, opacity: .07 + R() * .2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set((R() - .5) * 46, R() * 18 - 4, -12 - R() * 10); s.scale.setScalar(.6 + R() * R() * 3.2); bokeh.add(s); } }

  const G = { frasco: new THREE.Group(), hoja: new THREE.Group(), estoma: new THREE.Group(), cloro: new THREE.Group(), memb: new THREE.Group() };
  for (const g of Object.values(G)) { g.visible = false; escena.add(g); } G.frasco.visible = true;
  const add = (g, ...o) => (g.add(...o), o[0]);
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra && !mat.transparent; m.receiveShadow = true; g.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const brillante = (color, k = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .35 });
  /** Caja redondeada (superelipsoide) para dibujar células. */
  const celdaGeo = (rx, ry, rz, p = 4, seg = 20) => { const g = new THREE.SphereGeometry(1, seg, seg), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = (Math.abs(x) ** p + Math.abs(y) ** p + Math.abs(z) ** p) ** (-1 / p); a.setXYZ(i, x * k * rx, y * k * ry, z * k * rz); } g.computeVertexNormals(); return g; };
  const pared = (color, op, brillo = .05) => { const m = organico(color, { borde: 0xeaffb0, fb: .75, opaco: op, rug: .3, capa: .8, brillo }); m.depthWrite = false; return m; };

  // ═════════════ 1. El frasco ═════════════
  const fr = G.frasco;
  // Tronco cortado que sirve de mesa
  { const anillos = lienzo(512, 512, (g, w) => { g.fillStyle = '#9a6a3a'; g.fillRect(0, 0, w, w); for (let i = 60; i > 0; i--) { g.strokeStyle = `rgba(${70 + R() * 40},${40 + R() * 20},18,${.25 + R() * .5})`; g.lineWidth = 1 + R() * 3; g.beginPath(); for (let a = 0; a <= 6.3; a += .1) { const r = i * 4.4 * (1 + ruido(Math.cos(a) * 2, Math.sin(a) * 2, i * .2) * .05); g[a ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.stroke(); } for (let k = 0; k < 9; k++) { const a = R() * 6.3; g.strokeStyle = 'rgba(40,20,8,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * (120 + R() * 140), 256 + Math.sin(a) * (120 + R() * 140)); g.stroke(); } });
    mesh(fr, new THREE.CircleGeometry(4.2, 64).rotateX(-Math.PI / 2), std(0xffffff, { map: anillos, roughness: .75 }), 0, 0, 0);
    const c = new THREE.CylinderGeometry(4.2, 4.6, 3, 96, 8, true), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + (p.getY(i) < 1.4 ? fbm(Math.atan2(z, x) * 7, p.getY(i) * .6) * .09 : 0); p.setXYZ(i, x * k, p.getY(i), z * k); } c.computeVertexNormals();
    mesh(fr, c, detallar(std(0x4a3018, { roughness: .95 }), { escala: 3, estirar: [2, .25, 2], relieve: .09, color2: 0x24180c, contraste: 2 }), 0, -1.5, 0);
    const musgo = instancias(new THREE.IcosahedronGeometry(.06, 0), std(0x5a8a24, { roughness: .9 }), 500, i => { const a = .5 + R() * R() * 2.2 * (i % 2 ? 1 : -1), r = 4.18 - R() * R() * .5; return matriz(Math.cos(a + 2) * r, R() * .03 - R() * R() * .5 * (r > 4 ? 1 : 0), Math.sin(a + 2) * r, R() * 6, R() * 6, 0, .5 + R()); }); fr.add(musgo); }
  // Frasco y agua
  const perfil = [[0, .02], [1.75, .02], [1.92, .14], [1.95, .4], [1.95, 4.35], [1.82, 4.6], [1.62, 4.75], [1.62, 5.0], [1.72, 5.06]];
  const jarro = mesh(fr, torno(perfil, 80), vidrio(0xd8f4ee, .07), 0, 0, 0, false); jarro.renderOrder = 8;
  mesh(fr, new THREE.TorusGeometry(1.67, .055, 10, 80).rotateX(Math.PI / 2), vidrio(0xffffff, .35), 0, 5.04, 0, false);
  const aguaM = new THREE.MeshPhysicalMaterial({ color: 0x2f8a80, roughness: .05, transparent: true, opacity: .13, depthWrite: false, clearcoat: 1, envMapIntensity: 1.4 });
  const aguaJ = mesh(fr, torno([[0, .06], [1.88, .1], [1.9, .4], [1.9, 4.35], [0, 4.35]], 64), aguaM, 0, 0, 0, false); aguaJ.renderOrder = 5;
  mesh(fr, new THREE.TorusGeometry(1.9, .018, 6, 80).rotateX(Math.PI / 2), std(0xcdf6ee, { roughness: .1, emissive: 0x2a5a52 }), 0, 4.35, 0, false);
  { const grava = instancias(new THREE.DodecahedronGeometry(.12, 0), std(0xffffff, { roughness: .85 }), 420, () => { const a = R() * 6.283, r = Math.sqrt(R()) * 1.76; return matriz(Math.cos(a) * r, .08 + R() * .22, Math.sin(a) * r, R() * 6, R() * 6, 0, .5 + R() * .8, .4 + R() * .5, .5 + R() * .8); }); colorear(grava, (i, c) => c.set([0x8a7a5a, 0xb8a888, 0x5a4a38, 0x6a6a58][i % 4])); fr.add(grava); }
  // Elodea: tallos con verticilos de hojas angostas
  const hojaG = (() => { const v = [], ix = [], n = 7; for (let j = 0; j <= n; j++) { const t = j / n, w = .085 * Math.sin(Math.PI * (t * .88 + .08)), y = .14 * Math.sin(t * 2.4); for (const s of [-1, 0, 1]) v.push(s * w, y + Math.abs(s) * .025, t * .52); if (j) for (let i = 0; i < 2; i++) { const a = (j - 1) * 3 + i; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const mece = { value: 0 }, hojaM = new THREE.MeshPhysicalMaterial({ roughness: .4, clearcoat: .6, side: THREE.DoubleSide, emissive: 0x173a06 });
  hojaM.onBeforeCompile = s => { s.uniforms.uT = mece; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <project_vertex>', 'vec4 mvPosition=instanceMatrix*vec4(transformed,1.);float h=max(mvPosition.y-.3,0.);mvPosition.x+=sin(uT*1.1+mvPosition.y*1.3+mvPosition.z*2.)*.035*h;mvPosition.z+=cos(uT*.9+mvPosition.y+mvPosition.x*3.)*.02*h;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;'); };
  const puntas = [], hojas = [], tallos = [];
  for (const [x, z, h, dx] of [[-.75, .1, 2.65, -.25], [-.2, -.5, 3.05, .05], [.45, .25, 2.8, .2], [.95, -.35, 2.15, .3], [-.95, -.6, 1.9, -.3], [.1, .8, 1.8, -.1], [.9, .6, 1.4, .25], [-.5, .75, 1.25, -.35]]) {
    const c = new THREE.CatmullRomCurve3([V(x * .7, .15, z * .7), V(x + dx * .2, h * .4, z), V(x + dx * .1 - .08, h * .72, z + .1), V(x + dx, h, z)]); tallos.push({ geo: new THREE.TubeGeometry(c, 30, .028, 6), color: 0x5c8a26 }); puntas.push(c.getPoint(1));
    for (let i = 0, n = Math.round(h * 9); i < n; i++) { const t = .08 + .92 * i / n, p = c.getPoint(t), k = t > .9 ? .6 : 1; for (let j = 0; j < 4; j++) { const a = j * 1.571 + i * .8; hojas.push([p.x, p.y, p.z, -.25 - (t > .9 ? .7 : 0) + R() * .25, a, R() * .3 - .15, (.75 + R() * .4) * k]); } }
  }
  fr.add(new THREE.Mesh(unir(tallos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0x102a04 })));
  const elodea = instancias(hojaG, hojaM, hojas.length, i => matriz(...hojas[i]), { sombra: false }); colorear(elodea, (i, c) => c.set([0x4c9a1e, 0x66b428, 0x3a7c18, 0x85c838][i % 4]).multiplyScalar(.8 + R() * .45)); elodea.frustumCulled = false; fr.add(elodea);
  // Embudo invertido y tubo que recoge el gas
  const EMB = [[1.55, .62], [1.5, .66], [.26, 3.3], [.26, 3.65]], TY = 3.45, TH = 2.75, TR = .34;
  const emb = mesh(fr, torno(EMB, 48), vidrio(0xeafcff, .2), 0, 0, 0, false); emb.renderOrder = 6;
  mesh(fr, new THREE.TorusGeometry(1.54, .03, 8, 64).rotateX(Math.PI / 2), vidrio(0xffffff, .8), 0, .62, 0, false); mesh(fr, new THREE.TorusGeometry(.26, .024, 8, 40).rotateX(Math.PI / 2), vidrio(0xffffff, .8), 0, 3.32, 0, false);
  mesh(fr, new THREE.TorusGeometry(TR, .03, 8, 40).rotateX(Math.PI / 2), vidrio(0xffffff, .8), 0, TY, 0, false);
  const tuboG = mesh(fr, torno([[TR, 0], [TR, TH - .25], [TR * .85, TH - .08], [TR * .5, TH], [0, TH + .02]], 32), vidrio(0xffffff, .12), 0, TY, 0, false); tuboG.renderOrder = 7;
  const aguaT = mesh(fr, new THREE.CylinderGeometry(TR - .03, TR - .03, 1, 28).translate(0, .5, 0), new THREE.MeshPhysicalMaterial({ color: 0x57b8ac, transparent: true, opacity: .34, roughness: .05, depthWrite: false }), 0, TY, 0, false); aguaT.renderOrder = 4;
  const menisco = mesh(fr, new THREE.TorusGeometry(TR - .05, .022, 8, 40).rotateX(Math.PI / 2), brillante(0xbff4ff, .7), 0, TY, 0, false);
  { const t = lienzo(256, 512, (g, w, h) => { g.strokeStyle = g.fillStyle = '#fff'; g.font = '800 40px Figtree, sans-serif'; for (let ml = 0; ml <= 20; ml++) { const y = 20 + ml / 20 * (h - 40); g.lineWidth = ml % 5 ? 3 : 6; g.beginPath(); g.moveTo(10, y); g.lineTo(ml % 5 ? 45 : 70, y); g.stroke(); if (ml % 5 === 0) g.fillText(ml ? ml + ' mL' : '0', 78, y + 10); } });
    const m = mesh(fr, new THREE.CylinderGeometry(TR + .012, TR + .012, 2.603, 40, 1, true, -1.25, 2.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .9 }), 0, TY + 1.47, 0, false); m.renderOrder = 9; }
  const NB = 90, burb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ color: 0xdffcff, emissive: 0x6fbfc4, emissiveIntensity: .55, roughness: .05, transparent: true, opacity: .75, clearcoat: 1 }), NB); burb.frustumCulled = false; burb.renderOrder = 3; fr.add(burb);
  const bu = Array.from({ length: NB }, (_, i) => ({ p: i % puntas.length, u: R(), s: .028 + R() * .045, f: R() * 6 }));
  // Lámpara de escritorio: su luz es el color y la intensidad elegidos
  const focoM = brillante(0xfff2d8, 2), lamp = new THREE.Group(); fr.add(lamp);
  { const metal = new THREE.MeshPhysicalMaterial({ color: 0x2c4a44, roughness: .35, metalness: .6, clearcoat: .8, side: THREE.DoubleSide }), cromo = std(0xc8ccc8, { metalness: .9, roughness: .25 });
    mesh(lamp, new THREE.CylinderGeometry(.6, .68, .2, 32), metal, -3.4, .1, -.1);
    mesh(lamp, tubo([[-3.4, .15, -.1], [-3.7, 2.4, -.15], [-3.35, 4.3, -.1], [-2.75, 4.7, 0]], .075, 40, 10), cromo);
    const cab = new THREE.Group(); cab.position.set(-2.75, 4.7, 0); cab.rotation.z = .93; lamp.add(cab);
    mesh(cab, torno([[.12, .12], [.3, .05], [.42, -.25], [.72, -.75], [.78, -.86]], 40), metal);
    mesh(cab, new THREE.SphereGeometry(.34, 24, 18), focoM, 0, -.55, 0, false); }
  const foco = new THREE.SpotLight(0xfff2d8, 40, 18, .62, .7, 1.4); foco.position.set(-2.4, 4.3, .2); foco.target.position.set(.2, 1.4, 0); fr.add(foco, foco.target);
  const conoM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: 'varying float v;varying vec3 n,q;void main(){v=uv.y;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);q=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float k;varying float v;varying vec3 n,q;void main(){float e=pow(abs(dot(normalize(n),normalize(q))),2.);gl_FragColor=vec4(c,e*v*v*.17*k);}' });
  { const cono = mesh(fr, new THREE.ConeGeometry(1.9, 4.4, 40, 1, true).translate(0, -2.2, 0), conoM, -2.45, 4.45, .1, false); cono.quaternion.setFromUnitVectors(V(0, -1, 0), V(2.5, -2.9, -.2).normalize()); cono.renderOrder = 10; }
  // Termómetro pegado al frasco
  const merc = brillante(0xe8361f, .8);
  mesh(fr, new THREE.CapsuleGeometry(.09, 2.4, 4, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, roughness: .05, depthWrite: false }), 1.6, 2.4, 1.2, false).renderOrder = 9;
  mesh(fr, new THREE.SphereGeometry(.14, 16, 12), merc, 1.6, 1.15, 1.2, false);
  const columnaT = mesh(fr, new THREE.CylinderGeometry(.04, .04, 1, 10).translate(0, .5, 0), merc, 1.6, 1.15, 1.2, false);

  // ═════════════ 2. Corte de hoja ═════════════
  const ho = G.hoja, PZ = [-1.45, -.35];   // dos filas de células: la de delante muestra el corte
  const clorM = organico(0x3f9a16, { borde: 0xc8ff60, fb: .45, rug: .4, brillo: .18 });
  const clorG = new THREE.IcosahedronGeometry(1, 2);
  const cloros = [];
  // Cutícula y epidermis
  const epiM = pared(0xd7ecaa, .34, .02), nucM = organico(0x9a70c8, { fb: .6, brillo: .1 });
  const epiG = celdaGeo(.34, .27, .5);
  const epi = (y, huecos) => { const l = []; for (const [j, z] of PZ.entries()) for (let x = -4.65 + j * .2; x < 4.8; x += .69) if (!(huecos && j === 1 && huecos.some(h => Math.abs(x - h) < .62))) l.push([x, y + ruido(x * 3, j) * .04, z]); const im = instancias(epiG, epiM, l.length, i => matriz(...l[i]), { sombra: false }); im.renderOrder = 4; ho.add(im); ho.add(instancias(new THREE.IcosahedronGeometry(.085, 2), nucM, l.length, i => matriz(l[i][0] + ruido(i * 7) * .12, l[i][1] - .06, l[i][2]), { sombra: false })); };
  const STX = [-2.5, .9, 3.2];
  epi(2.02); epi(-2.02, STX);
  const cut = new THREE.MeshPhysicalMaterial({ color: 0xf2ffd8, transparent: true, opacity: .2, roughness: .06, clearcoat: 1, depthWrite: false, envMapIntensity: 2 });
  mesh(ho, new THREE.BoxGeometry(9.7, .14, 2.2), cut, .05, 2.38, -.9, false).renderOrder = 6;
  mesh(ho, new THREE.BoxGeometry(9.7, .07, 2.2), cut, .05, -2.33, -.9, false).visible = false;
  // Parénquima en empalizada: columnas llenas de cloroplastos
  const paliG = celdaGeo(.25, .82, .34, 4, 22), paliM = pared(0x9fd65a, .3);
  { const l = []; for (const [j, z] of PZ.entries()) for (let x = -4.6 + j * .27; x < 4.7; x += .535) l.push([x + ruido(x, j * 5) * .05, .92 + ruido(x * 2, j) * .09, z]);
    const im = instancias(paliG, paliM, l.length, i => matriz(...l[i]), { sombra: false }); im.renderOrder = 3; ho.add(im);
    for (const [x, y, z] of l) for (let k = 0; k < 18; k++) { const a = k * 2.4 + R(), h = -.66 + k * .078; cloros.push([x + Math.cos(a) * .165, y + h, z + Math.sin(a) * .24, R() - .5, -a + 1.57, R() - .5, .078, .092, .042]); } }
  // Parénquima esponjoso: células irregulares con aire entre ellas
  const espG = new THREE.SphereGeometry(1, 22, 18); { const p = espG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + ruido(x * 1.6 + 4, y * 1.6, z * 1.6) * .35; p.setXYZ(i, x * k, y * k, z * k); } espG.computeVertexNormals(); }
  const VX = -1.05, VY = -.75;
  { const l = []; for (const [j, z] of PZ.entries()) for (let f = 0; f < 3; f++) for (let x = -4.5 + f * .3 + j * .2; x < 4.6; x += .82) { const y = -.22 - f * .55 + ruido(x * 2.7, f, j) * .18, xx = x + ruido(x, f * 3) * .22; if (Math.hypot(xx - VX, y - VY) < .85) continue; if (f === 2 && STX.some(s => Math.abs(xx - s) < .55)) continue; l.push([xx, y, z + ruido(x, f) * .15, R() * 3, R() * 3, R() * 3, .33 + R() * .1, .24 + R() * .08, .33]); }
    const im = instancias(espG, paliM, l.length, i => matriz(...l[i]), { sombra: false }); im.renderOrder = 2; ho.add(im);
    for (const [x, y, z, , , , sx, sy] of l) for (let k = 0; k < 7; k++) { const a = k * .9 + R(); cloros.push([x + Math.cos(a) * sx * .72, y + Math.sin(a) * sy * .72, z + (R() - .3) * .4, R() * 3, R() * 3, a, .075, .052, .07]); } }
  const cloroIM = instancias(clorG, clorM, cloros.length, i => matriz(...cloros[i]), { sombra: false }); ho.add(cloroIM);
  // Nervadura: xilema (agua) y floema (azúcares) dentro de su vaina
  const xilM = organico(0x4fa8e8, { borde: 0xcdeeff, fb: .6, brillo: .12 }), floM = organico(0xf09a38, { borde: 0xffe0a0, fb: .5, brillo: .08 });
  for (const [dx, dy, r, m] of [[-.22, .22, .17, xilM], [.17, .25, .14, xilM], [-.03, .02, .15, xilM], [-.26, -.18, .1, floM], [-.04, -.26, .1, floM], [.18, -.21, .1, floM], [.3, -.02, .085, floM]]) {
    const y = VY + dy, x = VX + dx; mesh(ho, new THREE.CylinderGeometry(r, r, 2.1, 20, 1, true).rotateX(Math.PI / 2), m, x, y, -.95); mesh(ho, new THREE.TorusGeometry(r - .018, .03, 10, 28), m, x, y, .1); mesh(ho, new THREE.CircleGeometry(r - .03, 20), std(m === xilM ? 0x0e3048 : 0x7a4410), x, y, .06, false);
  }
  { const vm = pared(0xbfe07a, .38); const im = instancias(new THREE.CylinderGeometry(.17, .17, 2.1, 18).rotateX(Math.PI / 2), vm, 11, i => matriz(VX + Math.cos(i / 11 * 6.283) * .6, VY + Math.sin(i / 11 * 6.283) * .55, -.95), { sombra: false }); im.renderOrder = 2; ho.add(im); }
  // Estomas en la epidermis de abajo (en corte: dos células oclusivas y el poro)
  const guardaM = organico(0x58a814, { borde: 0xf0ff80, fb: .8, brillo: .3 }), guardas = [];
  for (const x of STX) for (const s of [-1, 1]) { const g = mesh(ho, celdaGeo(.2, .34, .52, 2.4), guardaM, x + s * .2, -2.1, -.4, false); g.userData = { x, s }; guardas.push(g); for (let k = 0; k < 4; k++) { const c = mesh(g, clorG, clorM, (R() - .5) * .16, (R() - .5) * .24, .46 + R() * .03, false); c.scale.setScalar(.05); } }
  // Lámina entera detrás, desenfocada
  { const t = lienzo(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.beginPath(); g.moveTo(10, h / 2); g.bezierCurveTo(w * .22, -40, w * .7, 10, w - 10, h / 2); g.bezierCurveTo(w * .7, h - 10, w * .22, h + 40, 10, h / 2); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f6a18'); q.addColorStop(.5, '#4a8c22'); q.addColorStop(1, '#265a14'); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.strokeStyle = '#a8cc60'; g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); for (let i = 1; i < 10; i++) for (const s of [-1, 1]) { g.lineWidth = 6 - i * .4; g.beginPath(); g.moveTo(i * 95, h / 2); g.quadraticCurveTo(i * 95 + 70, h / 2 + s * 90, i * 95 + 170, h / 2 + s * 240); g.stroke(); } for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() > .5 ? '160,210,90' : '20,60,10'},.14)`; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 7, 0, 7); g.fill(); } g.restore(); });
    const m = mesh(ho, new THREE.PlaneGeometry(17, 8.5), std(0x8aa878, { map: t, transparent: true, alphaTest: .4, roughness: .6, side: THREE.DoubleSide }), 2.5, 1.6, -13, false); m.rotation.z = .22; m.scale.setScalar(1.3); }
  // Rayos de luz desde arriba
  const rayosM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: lienzo(64, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#000'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#000'); v.addColorStop(.35, '#fff'); v.addColorStop(1, '#111'); g.fillStyle = v; g.fillRect(0, 0, w, h); }), side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) { const m = mesh(ho, new THREE.PlaneGeometry(.35 + R() * .6, 5.2), rayosM, -4 + i * 1.6 + R() * .5, 3.3, .35 + R() * .3, false); m.rotation.z = .38; m.renderOrder = 9; }

  // Moléculas: CO₂ (carbono gris y dos oxígenos rojos), O₂, vapor y agua
  const mol = (l) => unir(l.map(([x, r, color]) => ({ geo: new THREE.SphereGeometry(r, 10, 8), m: matriz(x, 0, 0), color })));
  const co2G = mol([[-.1, .072, 0xe8402a], [0, .083, 0x55585e], [.1, .072, 0xe8402a]]), o2G = mol([[-.052, .078, 0xff5a3a], [.052, .078, 0xff5a3a]]), h2oG = mol([[0, .06, 0x58b8ff], [.05, .038, 0xf0f8ff], [-.05, .038, 0xf0f8ff]]);
  const molM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: 0x222222 });
  const aguaM2 = new THREE.MeshStandardMaterial({ color: 0x8fd8ff, emissive: 0x2a8cff, emissiveIntensity: 1.2 });
  const nube = (g, geo, mat, n, escala = 1) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; g.add(im); im.userData = { d: Array.from({ length: n }, () => ({ u: R(), a: R() * 6.283, b: R(), v: .7 + R() * .6 })), escala }; return im; };
  const hCO2 = nube(ho, co2G, molM, 36), hO2 = nube(ho, o2G, molM, 30), hVap = nube(ho, h2oG, molM, 20), hAgua = nube(ho, new THREE.IcosahedronGeometry(.045, 1), aguaM2, 60);

  // ═════════════ 3. Estomas vistos de frente (envés) ═════════════
  const es = G.estoma;
  const STOMA = [[0, 0, 1], [-4.6, -2.7, .55], [4.4, -1.4, .5], [3, 3.6, .42], [-4.1, 3.2, .45]];
  { const NX = 260, g = new THREE.PlaneGeometry(22, 18, NX, 220).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    const hs = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
    for (let n = 0; n < p.count; n++) { const x = p.getX(n), z = p.getZ(n), u = x / 1.75 + fbm(x * .9, z * .9, 1, 2) * .55 + ruido(x * 2.4, z * 2.4) * .1, v = z / 1.55 + fbm(x * .9 + 5, z * .9, 2, 2) * .55 + ruido(x * 2.4, z * 2.4, 3) * .1, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const d = Math.hypot(u - (i + di + .15 + .7 * hs(i + di, j + dj, 1)), v - (j + dj + .15 + .7 * hs(i + di, j + dj, 2))); if (d < a) { b = a; a = d; id = hs(i + di, j + dj, 3); } else if (d < b) b = d; }
      let alto = suave(.015, .3, b - a), y = alto * .3 + fbm(x * 3, z * 3) * .05, fosa = 9;
      for (const [sx, sz, k] of STOMA) fosa = Math.min(fosa, Math.hypot((x - sx) / (2.45 * k), (z - sz) / (1.65 * k)));
      const borde = suave(.88, 1.12, fosa); y = mez(-.28, y, borde) + Math.exp(-(((fosa - 1.1) / .12) ** 2)) * .14; p.setY(n, y);
      c.set(0x6fae30).multiplyScalar(.82 + id * .36); c.lerp(new THREE.Color(0xd8ee86), (1 - alto) * .8 * borde); c.lerp(new THREE.Color(0x325a14), (1 - borde) * .85); col.set([c.r, c.g, c.b], n * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = detallar(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .55, clearcoatRoughness: .3 }), { escala: 5, relieve: .025, extra: 'diffuseColor.rgb*=.86+.28*fbm(vObj*9.);' }); mesh(es, g, m); }
  // Células oclusivas: dos riñones que se curvan al abrirse
  const NT = 56, NL = 24;
  const oclG = () => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NT + 1) * (NL + 1) * 3), 3)); for (let i = 0; i < NT; i++) for (let j = 0; j < NL; j++) { const a = i * (NL + 1) + j; ix.push(a, a + 1, a + NL + 1, a + 1, a + NL + 2, a + NL + 1); } g.setIndex(ix); return g; };
  const ocl = [oclG(), oclG()];
  const eje = (s, t, a) => { const q = Math.max(0, Math.sin(Math.PI * t)); return [-1.85 * Math.cos(Math.PI * t), s * (.16 + (.5 + .5 * a) * q ** .85), .25 + .28 * q ** .5]; };
  const ocM = detallar(new THREE.MeshPhysicalMaterial({ color: 0x9ed23a, roughness: .33, clearcoat: .8, emissive: 0x1c3404, transparent: false }), { escala: 6, relieve: .012, color2: 0x7cb622, contraste: 1.2 });
  const poroM = std(0x07150a, { roughness: 1 });
  const cloroOcl = [];
  { const disco = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2); for (const [sx, sz, k] of STOMA) {
    const g = new THREE.Group(); g.position.set(sx, k < 1 ? .05 : 0, sz); g.scale.setScalar(k); g.rotation.y = k < 1 ? ruido(sx, sz) * 2.4 : 0; es.add(g);
    const poro = mesh(g, disco, poroM, 0, -.08, 0, false); poro.userData.poro = 1;
    for (const q of ocl) mesh(g, q, ocM);
    const im = instancias(clorG, organico(0x2f7a10, { borde: 0x9ae040, fb: .4, brillo: .08 }), 30, () => matriz(), { sombra: false }); im.frustumCulled = false; g.add(im); cloroOcl.push({ im, poro }); } }
  const semillasC = Array.from({ length: 30 }, (_, i) => ({ s: i % 2 ? 1 : -1, t: .1 + (Math.floor(i / 2) + .5) / 15 * .8, a: (R() - .5) * 1.5, k: .8 + R() * .4 }));
  let apDibujada = -1;
  const formarEstoma = a => {
    if (Math.abs(a - apDibujada) < .004) return; apDibujada = a;
    ocl.forEach((g, n) => { const s = n ? 1 : -1, p = g.attributes.position; for (let i = 0; i <= NT; i++) { const t = i / NT, c = eje(s, t, a), c2 = eje(s, Math.min(1, t + .01), a), c1 = eje(s, Math.max(0, t - .01), a); let tx = c2[0] - c1[0], tz = c2[1] - c1[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const q = Math.sin(Math.PI * t), r = (.2 + .36 * Math.max(0, q) ** .7) * Math.sqrt(Math.max(.02, Math.min(1, Math.min(t, 1 - t) * 14))); for (let j = 0; j <= NL; j++) { const f = j / NL * 6.283 * (s > 0 ? 1 : -1), h = Math.cos(f) * r; p.setXYZ(i * (NL + 1) + j, c[0] - tz * h, c[2] + Math.sin(f) * r * .8, c[1] + tx * h); } } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); });
    for (const { im, poro } of cloroOcl) { semillasC.forEach((o, i) => { const c = eje(o.s, o.t, a), r = (.2 + .36 * Math.sin(Math.PI * o.t) ** .7); im.setMatrixAt(i, matriz(c[0] + ruido(i) * .06, c[2] + Math.cos(o.a) * r * .8, c[1] + Math.sin(o.a) * r * .9, o.a, i, 0, .095 * o.k, .055, .08 * o.k)); }); im.instanceMatrix.needsUpdate = true; poro.scale.set(1.75, 1, .16 + .55 * a); }
  };
  formarEstoma(ap);
  const eCO2 = nube(es, co2G, molM, 22, 1.05), eO2 = nube(es, o2G, molM, 18, 1.05), eVap = nube(es, h2oG, molM, 20, 1.1);
  const etiqueta = (g, txt, x, y, z, tam = .45, color = '#fff') => { const w = Math.ceil(txt.length * 33 + 60), t = lienzo(w, 96, c => { c.fillStyle = 'rgba(6,24,14,.78)'; c.beginPath(); c.roundRect(3, 8, w - 6, 80, 40); c.fill(); c.font = '700 60px Figtree, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(txt, w / 2, 52, w - 24); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * .74 * w / 96, tam * .74, 1); s.position.set(x, y, z); s.material.depthTest = false; s.renderOrder = 20; g.add(s); return s; };
  etiqueta(es, 'CO₂', -2.1, 2.3, 1.1, .5, '#ffd9d0'); etiqueta(es, 'O₂', 2.1, 2.3, 1.1, .5, '#ffb4a4'); etiqueta(es, 'vapor', 0, 2.9, -.6, .5, '#bfe4ff');

  // ═════════════ 4. Cloroplasto ═════════════
  const cl = G.cloro;
  { const cascara = (rx, ry, rz, g, color, borde, paso) => { const geo = mallaSDF((x, y, z) => { const w = fbm(x * .5, y * .5, z * .5, 2) * .12; return Math.max(Math.abs(elip(x, y, z, 0, 0, 0, rx, ry, rz) + w) - g, z - .35 - x * .02); }, [-rx - .35, -ry - .35, -rz - .35], [rx + .35, ry + .35, .75], paso); mesh(cl, geo, organico(color, { borde, fb: .45, lado: THREE.DoubleSide, relieve: .15, escala: 4, rug: .45 }), 0, 0, 0, false); };
    cascara(4.75, 2.75, 2.1, .11, 0x2f8a2c, 0xb8ff7a, .11); cascara(4.45, 2.47, 1.88, .1, 0x74b838, 0xe0ff9a, .1);
    const st = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI); mesh(cl, st, new THREE.MeshStandardMaterial({ color: 0x79a63a, roughness: .9, side: THREE.BackSide, emissive: 0x18280a }), 0, 0, 0, false).scale.set(4.35, 2.38, 1.8); }
  const discoG = torno([[0, -.052], [.4, -.052], [.47, -.035], [.5, 0], [.47, .035], [.4, .052], [0, .052]], 32);
  const discoM = detallar(new THREE.MeshPhysicalMaterial({ color: 0x1f8a1c, roughness: .34, clearcoat: .8, emissive: 0x0c2c06 }), { escala: 13, relieve: .01, color2: 0x2fa424, contraste: 1.3 });
  const GRANA = [[-3.05, -.15, -.35, 7], [-1.9, .95, -.6, 9], [-1.65, -1.05, -.1, 7], [-.35, .15, -.2, 11], [.85, 1.25, -.7, 6], [1.05, -1.05, -.3, 8], [2.15, .3, -.15, 10], [3.25, -.35, -.5, 6], [-.8, 1.45, -1.15, 5], [.2, -1.5, -.75, 4], [2.75, 1.05, -.85, 5]];
  { const l = []; for (const [x, y, z, n] of GRANA) for (let k = 0; k < n; k++) l.push([x + ruido(x * 9, k) * .05, y + (k - (n - 1) / 2) * .128, z + ruido(y * 9, k) * .05, 0, k, 0, .94 + ruido(k, x) * .08, 1]); const im = instancias(discoG, discoM, l.length, i => matriz(...l[i].slice(0, 6), l[i][6], l[i][7], l[i][6])); cl.add(im); }
  { const lam = []; const par = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [6, 7], [1, 8], [8, 4], [5, 9], [9, 2], [6, 10], [10, 7]]; for (const [a, b] of par) { const p = GRANA[a], q = GRANA[b]; for (const dy of [-.2, .18]) { const A = V(p[0], p[1] + dy, p[2]), B = V(q[0], q[1] - dy * .5, q[2]), m = A.clone().lerp(B, .5); m.y += ruido(a, b, dy * 9) * .25; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, m, B]), 24, .075, 8); const c = g.attributes.position, pts = new THREE.CatmullRomCurve3([A, m, B]); for (let i = 0; i <= 24; i++) { const o = pts.getPointAt(i / 24); for (let j = 0; j <= 8; j++) { const k = i * 9 + j; c.setY(k, o.y + (c.getY(k) - o.y) * .3); } } g.computeVertexNormals(); lam.push({ geo: g, color: 0x58b030 }); } } mesh(cl, unir(lam), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .6, emissive: 0x0c2406 })); }
  { const al = organico(0xf4f0dc, { borde: 0xffffff, fb: .35, relieve: .25, escala: 5 }); for (const [x, y, z, a, b] of [[-2.9, 1.15, -.5, .52, .3], [1.9, -1.4, -.45, .44, .26], [3.55, .55, -.3, .3, .2]]) { const m = mesh(cl, celdaGeo(a, b, b, 2), al, x, y, z); m.rotation.z = x * .2; } }
  cl.add(instancias(new THREE.IcosahedronGeometry(1, 2), organico(0xffc83a, { borde: 0xfff0a0, fb: .6, brillo: .12 }), 34, () => { const a = R() * 6.283, r = Math.sqrt(R()); return matriz(Math.cos(a) * r * 3.9, Math.sin(a) * r * 2.05, -R() * .9 - .1, 0, 0, 0, .045 + R() * .06); }));
  cl.add(instancias(new THREE.IcosahedronGeometry(.032, 1), organico(0xd8f0a0, { fb: .3 }), 900, () => { const a = R() * 6.283, r = Math.sqrt(R()); return matriz(Math.cos(a) * r * 4.15, Math.sin(a) * r * 2.25, -.15 - (1 - r * r) * R() * 1.2); }));
  { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283; p.push([-.9 + Math.cos(a) * .42 + ruido(Math.cos(a) * 3, Math.sin(a) * 3) * .18, -1.85 + Math.sin(a) * .2 + ruido(Math.cos(a) * 3 + 5, Math.sin(a) * 3) * .14, .05]); } mesh(cl, tubo(p, .022, 140, 6, false), brillante(0xc27aff, .7)); }
  const cCO2 = nube(cl, co2G, molM, 22, 1.2), cO2 = nube(cl, o2G, molM, 22, 1.2);
  const fotonG = (() => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40; p.push([Math.sin(t * 6.283 * 4) * .09 * Math.sin(Math.PI * t), t * 1.1, 0]); } return unir([{ geo: tubo(p, .022, 80, 6) }, { geo: new THREE.ConeGeometry(.08, .2, 10).rotateX(Math.PI).translate(0, -.08, 0) }]); })();
  const fotonM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2d8) });
  const cFot = nube(cl, fotonG, fotonM, 14);

  // ═════════════ 5. Membrana del tilacoide ═════════════
  const me = G.memb;
  const onda = (x, z) => Math.sin(x * .55) * .12 + Math.sin(x * 1.3 + z) * .04;
  const PROT = { psii: -4.1, cit: -1.6, psi: .9, fnr: 2.3, atp: 4.35 };
  { const cab = new THREE.SphereGeometry(.105, 8, 6), colaG = new THREE.CylinderGeometry(.022, .022, .3, 4, 1, true), libres = [];
    for (let j = 0; j < 11; j++) for (let x = -7.6 + (j % 2) * .11; x < 7.6; x += .22) { const z = .55 - j * .22; if (z > -1.35 && (Math.abs(x - PROT.psii) < .78 || Math.abs(x - PROT.cit) < .52 || Math.abs(x - PROT.psi) < .72 || Math.abs(x - PROT.atp) < .48)) continue; libres.push([x + ruido(x * 9, j) * .03, z]); }
    const hm = organico(0xf2b04a, { borde: 0xffe8a8, fb: .35, rug: .35 }), cm = std(0xf8e6b0, { roughness: .5 });
    me.add(instancias(cab, hm, libres.length * 2, i => { const [x, z] = libres[i >> 1]; return matriz(x, onda(x, z) + (i % 2 ? .4 : -.4), z); }, { sombra: false }));
    me.add(instancias(colaG, cm, libres.length * 4, i => { const [x, z] = libres[i >> 2], s = i % 4 < 2 ? 1 : -1; return matriz(x + (i % 2 ? .045 : -.045), onda(x, z) + s * .18, z, ruido(i) * .3, 0, ruido(i, 2) * .3); }, { sombra: false })); }
  const proteina = (blobs, color, borde) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (const [x, y, z, r] of blobs) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
    const f = (x, y, z) => { let d = 9; for (const [a, b, c, r] of blobs) { const q = Math.hypot(x - a, y - b, z - c) - r, h = Math.max(.25 - Math.abs(d - q), 0) / .25; d = Math.min(d, q) - h * h * .0625; } return d + ruido(x * 4.5, y * 4.5, z * 4.5) * .06 + ruido(x * 10, y * 10, z * 10) * .025; };
    return mesh(me, mallaSDF(f, [x0 - .15, y0 - .15, z0 - .15], [x1 + .15, y1 + .15, z1 + .15], .085), organico(color, { borde, fb: .55, rug: .42, capa: .6 })); };
  proteina([[-4.45, .05, -.3, .55], [-3.75, .05, -.25, .55], [-4.1, .35, -.5, .52], [-4.4, -.5, 0, .32], [-3.8, -.5, -.1, .3], [-4.1, .0, .3, .42]], 0x2f9a34, 0xb0ff70);
  proteina([[-1.75, .15, -.2, .42], [-1.4, .15, -.2, .42], [-1.75, -.45, -.1, .3], [-1.4, -.45, -.25, .3], [-1.6, .5, -.25, .27]], 0x8a5ad0, 0xd4b4ff);
  proteina([[.6, .1, -.25, .5], [1.2, .1, -.3, .5], [.9, .45, -.1, .42], [.9, -.25, .15, .36], [.7, .75, -.3, .26]], 0x16806a, 0x80ffd8);
  proteina([[2.3, 1.2, -.15, .38], [2.55, 1.05, -.2, .27], [2.1, .95, -.1, .24]], 0xd87a2a, 0xffd08a);
  const pqM = organico(0xffd23a, { borde: 0xfff4a0, fb: .7, brillo: .25 }), pcM = organico(0x3aa8ff, { borde: 0xb8e4ff, fb: .7, brillo: .25 }), fdM = organico(0xff5a74, { borde: 0xffc0c8, fb: .6, brillo: .2 });
  const pq = mesh(me, celdaGeo(.22, .16, .2, 2.4), pqM, -2.8, 0, .45), pc = mesh(me, celdaGeo(.24, .2, .22, 2), pcM, -.4, -.85, .2), fd = mesh(me, celdaGeo(.2, .18, .19, 2), fdM, 1.6, 1.05, .25);
  // ATP sintasa: anillo c y tallo que giran; cabeza F1 fija (hacia el estroma)
  const rotor = new THREE.Group(); rotor.position.set(PROT.atp, 0, -.15); me.add(rotor);
  { const cm = organico(0x4a86e8, { borde: 0xb0d0ff, fb: .6 }), cm2 = organico(0x86b4ff, { borde: 0xe0eeff, fb: .6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mesh(rotor, new THREE.CapsuleGeometry(.1, .62, 4, 12), i % 3 ? cm : cm2, Math.cos(a) * .34, 0, Math.sin(a) * .34); }
    mesh(rotor, tubo([[0, .1, 0], [.08, .7, .04], [-.07, 1.15, -.03], [0, 1.5, 0]], .12, 20, 10), organico(0xe8508a, { borde: 0xffb8d0, fb: .6 })); }
  { const a = organico(0xd8486a, { borde: 0xffb0c0, fb: .5 }), b = organico(0xf2a83a, { borde: 0xffe8a0, fb: .5 }); for (let i = 0; i < 6; i++) { const g = i / 6 * 6.283; mesh(me, celdaGeo(.26, .48, .24, 2.3), i % 2 ? a : b, PROT.atp + Math.cos(g) * .34, 1.62, -.15 + Math.sin(g) * .34).rotation.y = -g; }
    const e = organico(0x6a9ac8, { borde: 0xcfe4ff, fb: .4 }); mesh(me, tubo([[PROT.atp + .62, -.1, .2], [PROT.atp + .82, .8, .25], [PROT.atp + .55, 1.9, .05], [PROT.atp + .1, 2.08, -.15]], .085, 30, 8), e); mesh(me, celdaGeo(.22, .35, .25, 2.2), e, PROT.atp + .62, -.05, .15); }
  // Transportadores, protones, electrones, fotones y productos
  const camino = new THREE.CatmullRomCurve3([V(-4.1, -.55, .55), V(-4.1, .15, .78), V(-3.4, .05, .72), V(-2.6, 0, .66), V(-1.75, -.05, .55), V(-1.55, -.5, .5), V(-.9, -.9, .45), V(0, -.85, .45), V(.7, -.5, .55), V(.9, .2, .65), V(1, .85, .55), V(1.6, 1.15, .45), V(2.3, 1.25, .35)]);
  mesh(me, new THREE.TubeGeometry(camino, 160, .018, 6), new THREE.MeshBasicMaterial({ color: 0x9a8a2a, transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, false);
  const elec = nube(me, new THREE.IcosahedronGeometry(.085, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 1) }), 9);
  const hp = nube(me, new THREE.IcosahedronGeometry(.082, 1), brillante(0xff6aa8, 1), 110), hpSube = nube(me, new THREE.IcosahedronGeometry(.082, 2), brillante(0xff6aa8, 1.6), 10);
  const atp = nube(me, unir([{ geo: new THREE.SphereGeometry(.12, 10, 8), color: 0xffd040 }, ...[.15, .26, .37].map(x => ({ geo: new THREE.SphereGeometry(.06, 8, 6), m: matriz(x, 0, 0), color: 0xff8a20 }))]), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x6a3a00, roughness: .35 }), 7);
  const nadph = nube(me, unir([{ geo: new THREE.OctahedronGeometry(.16), color: 0x58e0ff }, { geo: new THREE.SphereGeometry(.07, 8, 6), m: matriz(.16, .05, 0), color: 0xffffff }]), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x10506a, roughness: .3 }), 6);
  const mO2 = nube(me, o2G, molM, 10, 1.5), mH2O = nube(me, h2oG, molM, 6, 1.6);
  const mFot = nube(me, fotonG, fotonM, 10);
  // Ciclo de Calvin: rueda en el estroma
  const CX = .35, CY = 3.25, CR = 1.05;
  const rueda = new THREE.Group(); rueda.position.set(CX, CY, -.3); me.add(rueda);
  { const cols = [0x4ac86a, 0xffb43a, 0xb47aff]; for (let k = 0; k < 3; k++) { const a0 = k * 2.094 + .2, mat = brillante(cols[k], .5); mesh(rueda, new THREE.TorusGeometry(CR, .07, 10, 40, 1.72).rotateZ(a0), mat, 0, 0, 0, false); const a = a0 + 1.72, pun = mesh(rueda, new THREE.ConeGeometry(.17, .32, 14), mat, Math.cos(a) * CR, Math.sin(a) * CR, 0, false); pun.rotation.z = a; } }
  const carb = nube(me, unir([0, 1, 2].map(k => ({ geo: new THREE.SphereGeometry(.085, 10, 8), m: matriz((k - 1) * .13, (k % 2) * .05, 0), color: 0x666a72 }))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0x222222 }), 9);
  const kCO2 = nube(me, co2G, molM, 4, 1.4), azuc = nube(me, new THREE.TorusGeometry(.13, .055, 8, 6), brillante(0xfff0b0, .7), 3);
  etiqueta(me, 'Fotosistema II', -4.1, -1.9, .9, .5); etiqueta(me, 'Citocromo', -1.55, -1.5, .9, .38); etiqueta(me, 'Fotosistema I', .95, -1.55, .9, .46); etiqueta(me, 'ATP sintasa', 4.75, 2.55, .4, .48);
  etiqueta(me, 'Ciclo de Calvin', CX, CY, .1, .52, '#eaffd0'); etiqueta(me, 'CO₂', CX - 1.9, CY + .75, 0, .34, '#ffd9d0'); etiqueta(me, 'azúcar', CX + 1.95, CY + .65, 0, .36, '#fff0b0');
  etiqueta(me, 'ATP', 3.15, 2.45, .3, .3, '#ffd860'); etiqueta(me, 'NADPH', 2.55, 1.85, .6, .34, '#9ff0ff'); etiqueta(me, 'H⁺', 5.6, -1.2, .6, .34, '#ffb4d4'); etiqueta(me, 'H₂O → O₂', -5.6, -1.25, .9, .42, '#bfe4ff');
  etiqueta(me, 'Estroma', -4.6, 2.7, -.4, .42, '#d8f8c0'); etiqueta(me, 'Interior del tilacoide', 2.6, -1.95, .5, .44, '#d8f8c0');

  const motas = polvo(260, [20, 10, 10], 0xeaffb0, .03, .35); motas.position.y = -2; escena.add(motas);

  // ═════════════ Cámaras, puntos y controles ═════════════
  const camaras = {
    inicio: { pos: [.4, 4.2, 12.6], mira: [-.4, 2.75, 0], fov: 38 },
    hoja: { pos: [2.2, 1.8, 11.9], mira: [0, -.05, -.5], fov: 39 },
    estoma: { pos: [.9, 7.4, 6.4], mira: [0, .35, .1], fov: 40 },
    cloroplasto: { pos: [1.6, 1.4, 12.4], mira: [0, 0, -.3], fov: 39 },
    membrana: { pos: [.8, 2.1, 13.4], mira: [0, .65, 0], fov: 39 }
  };
  const P = (id, n, p, cam) => ({ id, n, p, cam });
  const PUNTOS = {
    frasco: [P('hoja', 'Hoja', [-1, 2.55, .7], 'hoja'), P('estoma', 'Estomas', [.75, 1.4, 1], 'estoma'), P('cloroplasto', 'Cloroplasto', [.4, 2.9, .5], 'cloroplasto'), P('tilacoide', 'Tilacoides', [-.9, 1.2, 1], 'membrana'), P('calvin', 'Ciclo de Calvin', [.5, .8, 1.5], 'membrana')],
    hoja: [P('hoja', 'Empalizada', [-2.6, 1.5, .1], 'hoja'), P('estoma', 'Estoma', [.9, -2.2, .15], 'estoma'), P('cloroplasto', 'Cloroplasto', [2.1, .85, .1], 'cloroplasto')],
    estoma: [P('estoma', 'Células oclusivas', [1.1, .8, .75], 'estoma'), P('hoja', 'Corte de la hoja', [-2.9, .5, 1.9], 'hoja'), P('cloroplasto', 'Cloroplasto', [-.7, .85, -.75], 'cloroplasto')],
    cloro: [P('cloroplasto', 'Cloroplasto', [-3.9, 1.6, .3], 'cloroplasto'), P('tilacoide', 'Grana (tilacoides)', [-.35, .95, .35], 'membrana'), P('calvin', 'Estroma: ciclo de Calvin', [1.9, -1.85, .3], 'membrana')],
    memb: [P('tilacoide', 'Membrana del tilacoide', [-2.7, .5, .6], 'membrana'), P('calvin', 'Ciclo de Calvin', [CX, CY + 1.25, -.2], 'membrana'), P('cloroplasto', 'Volver al cloroplasto', [-4.8, 3.2, 0], 'cloroplasto')]
  };
  const calcular = () => { F = fotosintesis(val); ap = apertura(val); };
  const mostrar = nombre => {
    const e = ESTACION[nombre]; if (!e || e === est) return; est = e; llegada = 0;
    for (const k in G) G[k].visible = k === e;
    bosqueF.visible = e === 'frasco' || e === 'hoja'; bokeh.visible = bosqueF.visible; microF.visible = !bosqueF.visible; motas.visible = e !== 'memb';
    esc.dof.uniforms.uAp.value = { frasco: .34, hoja: .3, estoma: .22, cloro: .2, memb: .12 }[e];
    if (e === 'memb' && !avisado) { avisado = true; avisar('Aquí todo está muy ampliado y muy lento: los tamaños, colores y velocidades son didácticos.', 6); }
  };
  esc.dof.uniforms.uAp.value = .34;

  const NOMBRE_LIM = { luz: 'La luz', 'CO₂': 'El CO₂', agua: 'El agua', temperatura: 'La temperatura', '': 'Nada: va al máximo' };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), s3 = V(), p3 = V(), colLuz = new THREE.Color(COL.blanca);
  const poner1 = (im, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => { m4.compose(p3.set(x, y, z), q4.setFromEuler(eu.set(rx, ry, rz)), s3.setScalar(s * im.userData.escala)); im.setMatrixAt(i, m4); };
  /** Recorre una nube de moléculas; `k` es la fracción visible. */
  const mover = (im, fase, k, f) => { const d = im.userData.d, n = Math.round(d.length * lim(k, 0, 1)); im.count = n; for (let i = 0; i < n; i++) { const o = d[i], u = (o.u + fase * o.v) % 1; f(i, o, u, Math.min(1, Math.min(u, 1 - u) * 8)); } im.instanceMatrix.needsUpdate = true; };
  const fase = { co2: 0, e: 0, luz: 0, agua: 0, rot: 0, calvin: 0, burb: 0 };
  let tBurb = 0;

  return {
    ambiente: 'bosque', valores: val, camaras,
    get puntos() { return PUNTOS[est]; },
    controles: [
      { id: 'luz', t: 'r', n: 'Intensidad de luz', min: 0, max: 1, paso: .05, pct: true },
      { id: 'color', t: 'o', n: 'Color de la luz', op: [['blanca', 'Blanca'], ['roja', 'Roja'], ['azul', 'Azul'], ['verde', 'Verde']] },
      { id: 'co2', t: 'r', n: 'CO₂ disponible', min: 0, max: 1200, paso: 20, u: 'ppm', d: 0 },
      { id: 'agua', t: 'r', n: 'Agua para la planta', min: 0, max: 1, paso: .05, pct: true },
      { id: 'T', t: 'r', n: 'Temperatura', min: 5, max: 50, paso: 1, u: '°C', d: 0 },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }
    ],
    poner(k, v) {
      if (k === 'reiniciar') { Object.assign(val, INICIO); acum = { o2: 0, glucosa: 0 }; calcular(); audio.efecto('toque'); return true; }
      val[k] = v; calcular(); if (k === 'color') audio.efecto('toque');
    },
    estado: () => ({ ...val, tasa: F.tasa, limitante: F.limitante, o2: acum.o2, glucosa: acum.glucosa, neto: F.neto }),
    lecturas: () => [
      ['Fotosíntesis', fmt(F.tasa * 100, 0) + ' % del máximo'],
      ['Lo que más frena', NOMBRE_LIM[F.limitante]],
      ['Balance', F.neto ? 'Produce más de lo que respira' : F.tasa >= RESPIRACION - .005 ? 'Apenas empata' : 'Respira más de lo que produce'],
      ['O₂ recogido', fmt(acum.o2, 1) + ' mL'], ['Glucosa neta', fmt(acum.glucosa, 1) + ' mg'], ['Estomas', ap > .6 ? 'Abiertos' : ap > .2 ? 'Entreabiertos' : 'Cerrados']
    ],
    grafica: {
      titulo: 'Fotosíntesis según la luz (1 s = 1 min)', leyenda: [['#9fe060', 'con tus condiciones'], ['#d88a6a', 'respiración'], ['#fff', 'ahora']],
      dibujar(g, w, h) {
        const x0 = 26, y0 = h - 18, W = w - x0 - 8, H = y0 - 8; g.clearRect(0, 0, w, h); g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 8); g.lineTo(x0, y0); g.lineTo(w - 8, y0); g.stroke();
        g.strokeStyle = '#d88a6a'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x0, y0 - RESPIRACION * H); g.lineTo(w - 8, y0 - RESPIRACION * H); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#9fe060'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 50; i++) { const t = fotosintesis({ ...val, luz: i / 50 }).tasa; g[i ? 'lineTo' : 'moveTo'](x0 + i / 50 * W, y0 - t * H); } g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + val.luz * W, y0 - F.tasa * H, 4.5, 0, 7); g.fill(); g.font = '11px Figtree, sans-serif'; g.fillStyle = '#ffffffaa'; g.fillText('luz →', w - 40, h - 4); g.save(); g.translate(12, 60); g.rotate(-Math.PI / 2); g.fillText('tasa', -10, 0); g.restore();
      }
    },
    alIr: mostrar,
    tocar(ray) {
      const T = { frasco: [[[elodea], 'hoja']], hoja: [[[cloroIM], 'cloroplasto'], [guardas, 'estoma']], estoma: [[[...es.children.filter(o => o.isGroup)], 'estoma']], cloro: [[cl.children.filter(o => o.isInstancedMesh && o.geometry === discoG), 'tilacoide']], memb: [[[rueda], 'calvin'], [me.children.filter(o => o.isMesh && !o.isInstancedMesh && o.geometry.type === 'BufferGeometry' && o.material.isMeshPhysicalMaterial), 'tilacoide']] }[est];
      for (const [objs, id] of T) if (ray.intersectObjects(objs, true).length) return id;
    },
    tick(dt, t) {
      const tasa = F.tasa, neta = Math.max(0, tasa - RESPIRACION) / (1 - RESPIRACION), luz = val.luz;
      acum = acumular(acum, tasa, dt);
      llegada = Math.min(1, llegada + dt / 1.6); const e = .86 + .14 * (1 - (1 - llegada) ** 3); G[est].scale.setScalar(est === 'frasco' || est === 'estoma' ? 1 : e);
      colLuz.setHex(COL[val.color]); focoM.color.copy(colLuz); focoM.emissive.copy(colLuz); focoM.emissiveIntensity = .05 + luz * 3.2; foco.color.copy(colLuz); foco.intensity = luz * 55; conoM.uniforms.c.value.copy(colLuz); conoM.uniforms.k.value = luz * 1.3;
      fotonM.color.copy(colLuz).multiplyScalar(2.2); rayosM.color.copy(colLuz); rayosM.opacity = luz * .2;
      L.color.setHex(0xffeccc).lerp(colLuz, val.color === 'blanca' ? 0 : .75); contra.color.setHex(0xc8ff9a).lerp(colLuz, val.color === 'blanca' ? 0 : .85);
      L.intensity = est === 'frasco' ? .5 + luz * 1.9 : 1.1 + luz * 2.1; hemi.intensity = .4 + luz * .45;
      motas.userData.u.t.value = t; mece.value = esc.quieto ? 0 : t;
      fase.co2 += dt * (.03 + .1 * tasa); fase.e += dt * .3 * tasa; fase.luz += dt * (.25 + .5 * luz); fase.agua += dt * .09 * (val.agua > .05 ? ap * .8 + .2 : 0); fase.rot += dt * 4.5 * tasa; fase.calvin += dt * .22 * tasa; fase.burb += dt * (.12 + .3 * neta);

      if (est === 'frasco') {
        const gas = lim(acum.o2 / 20, 0, 1) * 2.4, nivel = TY + TH - .06 - gas - .02; aguaT.scale.y = Math.max(.01, nivel - TY); menisco.position.y = nivel;
        columnaT.scale.y = .12 + (val.T - 5) / 45 * 2.2;
        const n = neta > 0 ? Math.round(8 + neta * (NB - 8)) : 0; burb.count = n;
        for (let i = 0; i < n; i++) { const o = bu[i], u = (o.u + fase.burb * (.7 + o.s * 6)) % 1, a = puntas[o.p];
          // suben desde la punta, se juntan en el embudo y siguen por el tubo hasta el gas
          let x, y, z; if (u < .45) { const k = u / .45; x = a.x * (1 - k * .45); z = a.z * (1 - k * .45); y = mez(a.y, Math.max(a.y + .25, 2.9), k); } else { const k = (u - .45) / .55, ya = Math.max(a.y + .25, 2.9); y = mez(ya, nivel - .05, k); const j = suave(0, .4, k); x = mez(a.x * .55, Math.sin(o.f) * .12, j); z = mez(a.z * .55, Math.cos(o.f * 2) * .12, j); }
          const m = o.s * (u < .05 ? u * 20 : 1); m4.makeScale(m, m, m); m4.setPosition(x + Math.sin(t * 3 + o.f) * .025, y, z); burb.setMatrixAt(i, m4); }
        burb.instanceMatrix.needsUpdate = true;
        tBurb -= dt * neta * 3.2; if (tBurb < 0) { tBurb = 1; audio.efecto('burbuja'); }
      }
      if (est === 'hoja') {
        for (const g of guardas) { g.position.x = g.userData.x + g.userData.s * (.205 + .17 * ap); g.rotation.z = g.userData.s * (.08 + .22 * ap); }
        mover(hCO2, fase.co2, val.co2 / 800 * (.25 + .75 * ap), (i, o, u, f) => { const sx = STX[i % 3], x = mez(sx, sx + Math.cos(o.a) * 2, suave(.25, 1, u)), y = mez(-3.3, -.4 + o.b * 1.5, u); poner1(hCO2, i, x + Math.sin(u * 9 + o.a) * .12 * suave(.2, .5, u), y, .2 + o.b * .15, f, t + o.a, o.a, t * .7); });
        mover(hO2, fase.co2, neta * 1.1, (i, o, u, f) => { const sx = STX[i % 3], x = mez(sx + Math.cos(o.a) * 1.8, sx + (o.b - .5) * .1, suave(0, .75, u)), y = mez(-.2 + o.b * 1.4, -3.4, u); poner1(hO2, i, x, y, .28 + o.b * .1, f, o.a, t + o.a, 0); });
        mover(hVap, fase.co2, ap * .9, (i, o, u, f) => { const sx = STX[i % 3]; poner1(hVap, i, sx + Math.sin(o.a + u * 5) * u * .8, -2 - u * 1.5, .25, f * .8, o.a, u * 6, 0); });
        mover(hAgua, fase.agua, val.agua, (i, o, u, f) => { const s = i % 3, x0 = VX - .15 + s * .14; if (u < .4) { poner1(hAgua, i, x0, VY + .15, mez(-2, .25, u / .4), f); } else { const k = (u - .4) / .6; poner1(hAgua, i, x0 + Math.cos(o.a) * k * 2.4, VY + .2 + k * (1 + o.b) + Math.sin(k * 7 + o.a) * .06, .25, f * (1 - k * .4)); } });
      }
      if (est === 'estoma') {
        formarEstoma(apDibujada < 0 ? ap : apDibujada + (ap - apDibujada) * Math.min(1, dt * 4));
        const flujo = (im, k, dir, lado) => mover(im, fase.co2, k, (i, o, u, f) => { const s = dir > 0 ? u : 1 - u, sp = s * s, x = (o.b - .5) * 1.8 * (1 - s * .5) + lado * s * 2.9 + Math.cos(o.a) * sp * 1.3, y = .1 + s * (2.2 + o.b) + Math.sin(u * 8 + o.a) * .08, z = Math.sin(o.a * 3) * .25 * (1 - s) * ap + Math.sin(o.a) * sp * 1.4 - (lado ? 0 : s * 2); poner1(im, i, x, y, z, f, t + o.a, o.a, t * .5); });
        flujo(eCO2, val.co2 / 800 * ap, -1, -1); flujo(eO2, neta * ap * 1.2, 1, 1); flujo(eVap, ap * val.agua, 1, 0);
      }
      if (est === 'cloro') {
        mover(cCO2, fase.co2, val.co2 / 900, (i, o, u, f) => { const x0 = Math.cos(o.a) * 5.8, y0 = Math.sin(o.a) * 3.5, g = GRANA[i % GRANA.length]; poner1(cCO2, i, mez(x0, g[0] + .7, u), mez(y0, g[1] + (o.b - .5), u), .55 + o.b * .3, f, t + o.a, o.a, 0); });
        mover(cO2, fase.co2, neta * 1.1, (i, o, u, f) => { const g = GRANA[(i * 3) % GRANA.length]; poner1(cO2, i, mez(g[0], Math.cos(o.a) * 5.8, u), mez(g[1], Math.sin(o.a) * 3.4, u), .6, f, o.a, t + o.a, 0); });
        mover(cFot, fase.luz, luz, (i, o, u, f) => { const g = GRANA[i % GRANA.length], d = (1 - u) * 3.2; poner1(cFot, i, g[0] - d * .55, g[1] + g[3] * .065 + d, g[2] + .55, f, 0, 0, .5); });
      }
      if (est === 'memb') {
        const vivo = tasa > .02;
        mover(mFot, fase.luz, luz, (i, o, u, f) => { const x = i % 2 ? PROT.psi : PROT.psii, d = (1 - u) * 2.3; poner1(mFot, i, x + (o.b - .5) * .5 - d * .45, .75 + d, .2, f, 0, 0, .43); });
        mover(elec, fase.e * .6, vivo ? 1 : 0, (i, o, u) => { camino.getPoint((i / 9 + fase.e * .6) % 1, p3); poner1(elec, i, p3.x, p3.y + .03, p3.z + .05, 1 + Math.sin(t * 9 + i) * .15); });
        elec.instanceMatrix.needsUpdate = true;
        pq.position.set(-2.8 + Math.sin(fase.e * 7) * .55, .02, .48); pc.position.set(-.3 + Math.sin(fase.e * 6 + 2) * .6, -.92, .3); fd.position.set(1.65 + Math.sin(fase.e * 8) * .18, 1.1 + Math.cos(fase.e * 8) * .06, .25);
        mover(hp, t * .012, .12 + .88 * tasa, (i, o, u) => { const x = -6.2 + ((o.u * 12.4 + t * .12 * (o.v - 1)) % 12.4 + 12.4) % 12.4, y = -.78 - o.b * .75 + Math.sin(t * 1.4 + o.a) * .07; poner1(hp, i, x, y, -.9 + Math.sin(o.a) * 1.1); });
        rotor.rotation.y = fase.rot;
        mover(hpSube, fase.rot / 12, vivo ? 1 : 0, (i, o, u, f) => { const a = fase.rot + i; poner1(hpSube, i, PROT.atp + Math.cos(a) * .42 * f, -1.15 + u * 2.6, -.15 + Math.sin(a) * .42, f); });
        mover(atp, fase.calvin * 1.4, vivo ? .3 + tasa : 0, (i, o, u, f) => { const s = suave(0, 1, u); poner1(atp, i, mez(PROT.atp - .35, CX + CR, s), mez(2.1, CY - .25, s) + Math.sin(s * 3.14) * .25, mez(.2, -.2, s), f * .9, 0, t + o.a, Math.sin(t + o.a)); });
        mover(nadph, fase.calvin * 1.2, vivo ? .3 + tasa : 0, (i, o, u, f) => { const s = suave(0, 1, u); poner1(nadph, i, mez(2.3, CX + .45, s), mez(1.45, CY - CR, s) + Math.sin(s * 3.14) * -.15, mez(.4, -.2, s), f, t + o.a, t, 0); });
        mover(mO2, fase.e * .5, vivo ? .2 + neta : 0, (i, o, u, f) => { poner1(mO2, i, PROT.psii - u * 1.6 - (o.b - .5) * .4, -.85 - u * 1.3, .7 + o.b * .3, f, 0, o.a + t, o.a); });
        mover(mH2O, fase.e * .7, val.agua, (i, o, u, f) => { poner1(mH2O, i, mez(-6.4, PROT.psii - .25, u), mez(-1.1 - o.b * .5, -.65, u), .75, f, 0, o.a, u * 5); });
        rueda.rotation.z = -fase.calvin * 1.5;
        mover(carb, fase.calvin, 1, (i) => { const a = i / 9 * 6.283 - fase.calvin * 1.5; poner1(carb, i, CX + Math.cos(a) * CR, CY + Math.sin(a) * CR, -.12, 1, 0, 0, a); }); carb.instanceMatrix.needsUpdate = true;
        mover(kCO2, fase.calvin * 1.3, vivo ? val.co2 / 600 : 0, (i, o, u, f) => { poner1(kCO2, i, mez(CX - 3, CX - CR, u), mez(CY + 1.1, CY + .25, u) + Math.sin(u * 3.14) * .25, -.2, f, t + o.a, 0, o.a); });
        mover(azuc, fase.calvin * .7, neta > 0 ? 1 : 0, (i, o, u, f) => { poner1(azuc, i, mez(CX + CR, CX + 3.1, u), mez(CY + .15, CY + 1, u), -.2, f, u * 3, u * 5, 0); });
      }
    }
  };
}
