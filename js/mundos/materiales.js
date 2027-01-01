// Banco de pruebas de materiales: seis probetas entre mordazas, un dinamómetro, una regla, una linterna y una lupa.
// La escala es la misma para todas: la probeta mide 100 mm. Los valores son relativos e ilustrativos.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, lienzo, detallar, instancias, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { MATERIALES, L0, F_MAX, muestraNueva, aplicar, soltar as descargar, alargamiento, deformado, elastico as parteElastica } from '../modelos/materiales.js';

const MM = .021, XI = -2.9, Y = 1.25, HUECO = 14;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L: sol, pared } = laboratorio(esc, escena); pared.material.color.setRGB(.2, .27, .3);
  esc.dof.uniforms.uAp.value = .25; esc.bloom.strength = .2;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(11);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const laton = new THREE.MeshPhysicalMaterial({ color: 0xd8ac55, metalness: 1, roughness: .22, clearcoat: .5 }), acero = std(0xc9d0d8, { metalness: 1, roughness: .28 }), hierro = new THREE.MeshPhysicalMaterial({ color: 0x262b33, metalness: .6, roughness: .42, clearcoat: .5 }), goma = std(0x121214, { roughness: .6 }), rojo = std(0xd8402a, { roughness: .35, emissive: 0x500a04 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const caja = (w, h, d, r = .05) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * .8, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r); };
  const cil = (r, h, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg), cilX = (r, h, seg) => cil(r, h, seg).rotateZ(Math.PI / 2);

  // ——— Banco ———
  const madera = detallar(std(0x8a5a30, { roughness: .38 }), { escala: 2, estirar: [.6, 4, 4], color2: 0x4e2e16, contraste: 1.5 });
  pon(caja(11.4, .22, 1.7, .05), madera, 1.35, .13, 0);
  for (const x of [-4.1, 6.8]) for (const z of [-.65, .65]) pon(cil(.14, .08), goma, x, .03, z);
  for (const z of [-.56, -.28]) pon(cilX(.055, 10.8), acero, 1.35, .36, z);
  // pantalla cuadriculada: recibe la sombra y deja ver a través del vidrio
  const cuad = lienzo(2048, 640, (g, w, h) => { g.fillStyle = '#e9e6da'; g.fillRect(0, 0, w, h); for (let i = 0; i <= w; i += 32) { g.fillStyle = i % 160 ? 'rgba(60,110,140,.22)' : 'rgba(40,80,110,.5)'; g.fillRect(i, 0, i % 160 ? 2 : 4, h); } for (let j = 0; j <= h; j += 32) { g.fillStyle = j % 160 ? 'rgba(60,110,140,.22)' : 'rgba(40,80,110,.5)'; g.fillRect(0, j, w, j % 160 ? 2 : 4); } });
  const ZP = -.95; const pantalla = pon(new THREE.PlaneGeometry(7.6, 2.05), std(0xffffff, { map: cuad, roughness: .95, color: 0xcfcfcf }), -.2, 1.47, ZP); pantalla.castShadow = false;
  for (const [w, h, x, y] of [[7.8, .1, -.2, 2.54], [7.8, .1, -.2, .42], [.1, 2.22, -4.05, 1.47], [.1, 2.22, 3.65, 1.47]]) pon(new THREE.BoxGeometry(w, h, .12), madera, x, y, ZP);

  // ——— Regla en milímetros ———
  const LARGO = 340, reglaT = lienzo(2048, 128, (g, w, h) => {
    g.fillStyle = '#e8cd8e'; g.fillRect(0, 0, w, h); g.fillStyle = '#20150a'; g.textAlign = 'center'; g.font = '700 42px Figtree,sans-serif';
    const X = mm => 20 + mm / LARGO * (w - 40);
    for (let mm = 0; mm <= LARGO; mm += 5) { const m = mm % 50 === 0, d = mm % 10 === 0; g.fillRect(X(mm) - (m ? 3 : 1.5), 0, m ? 6 : 3, m ? 60 : d ? 44 : 26); if (m) g.fillText(mm, lim(X(mm), 40, w - 60), 104); }
    g.fillText('mm', w - 40, 118);
  });
  const anchoR = LARGO * MM, regla = grupo(XI + anchoR / 2, .52, .42); regla.rotation.x = -.55;
  pon(new THREE.BoxGeometry(anchoR * 1.02 + .08, .5, .06), madera, 0, 0, -.035, regla);
  pon(new THREE.PlaneGeometry(anchoR * 1.02, anchoR * 1.02 / 16), std(0xffffff, { map: reglaT, roughness: .45 }), 0, 0, 0, regla).castShadow = false;

  // ——— Mordazas ———
  function mordaza(lado) {
    const g = grupo(0, 0, 0);
    pon(caja(.62, .26, 1.05, .05), hierro, lado * .34, .5, -.42, g); pon(caja(.3, .62, .3, .05), hierro, lado * .34, .86, -.4, g);
    for (const dy of [.34, -.34]) pon(caja(.5, .2, .52, .04), laton, lado * .22, Y + dy, 0, g);
    pon(caja(.2, .88, .34, .04), hierro, lado * .4, Y, -.18, g);
    pon(cil(.05, .4), acero, lado * .22, Y + .6, 0, g); pon(cil(.14, .09, 10), rojo, lado * .22, Y + .82, 0, g); pon(cilX(.025, .36), acero, lado * .22, Y + .88, 0, g);
    const dientes = []; for (const dy of [.24, -.24]) for (let i = 0; i < 7; i++) dientes.push({ geo: new THREE.BoxGeometry(.025, .05, .5), m: matriz(lado * (.01 + i * .07), Y + dy) }); pon(unir(dientes), acero.clone(), 0, 0, 0, g);
    return g;
  }
  const mIzq = mordaza(-1); mIzq.position.x = XI; const mDer = mordaza(1);
  // índice de lectura sobre la regla
  pon(new THREE.ConeGeometry(.07, .2, 12).rotateX(Math.PI), rojo, 0, .86, .42, mDer); pon(cil(.012, .22, 8), rojo, 0, 1, .42, mDer);

  // ——— Dinamómetro ———
  const din = grupo(); const DX = .95;
  pon(cilX(.035, .5), acero, .72, Y, 0, din); pon(new THREE.TorusGeometry(.1, .028, 10, 28), laton, DX - .06, Y, 0, din);
  const escala = lienzo(1024, 160, (g, w, h) => { g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#16120a'; g.textAlign = 'center'; g.font = '700 50px Figtree,sans-serif'; for (let n = 0; n <= 100; n += 5) { const x = 60 + n / 100 * (w - 150); g.fillRect(x - 2, 0, 4, n % 20 === 0 ? 62 : n % 10 === 0 ? 46 : 28); if (n % 20 === 0) g.fillText(n, x, 120); } g.fillText('N', w - 36, 120); });
  pon(caja(1.9, .34, .14, .05), hierro, DX + .98, Y - .08, -.16, din);
  const placa = pon(new THREE.PlaneGeometry(1.75, .273), std(0xffffff, { map: escala, roughness: .4, emissive: 0xffffff, emissiveMap: escala, emissiveIntensity: .12 }), DX + .98, Y - .09, -.084, din); placa.castShadow = false;
  for (const x of [DX + .04, DX + 1.92]) pon(cilX(.19, .14), laton, x, Y + .06, 0, din);
  const tuboD = new THREE.Mesh(cilX(.17, 1.8, 32), vidrio(0xdff2f5, .08)); tuboD.position.set(DX + .98, Y + .06, 0); din.add(tuboD);
  class Helice extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * 16 * Math.PI * 2; return o.set(t, Math.sin(a) * .11, Math.cos(a) * .11); } }
  const resorte = pon(new THREE.TubeGeometry(new Helice(), 420, .016, 8), acero, DX + .1, Y + .06, 0, din);
  const aguja = grupo(0, Y, 0, din); pon(cil(.085, .04), rojo, 0, .06, 0, aguja).rotation.z = Math.PI / 2; pon(caja(.035, .34, .03, .01), rojo, 0, -.07, .13, aguja);
  pon(cilX(.035, .36), acero, DX + 2.15, Y + .06, 0, din); pon(new THREE.TorusGeometry(.09, .028, 10, 28), laton, DX + 2.4, Y + .06, 0, din);
  // cuerda y torno
  const cuerda = pon(cilX(.022, 1, 10), std(0x2a3a5a, { roughness: .8 }), 0, Y + .06, 0);
  const XT = 6.75, torn = grupo(XT, Y - .14, 0); pon(caja(.36, .8, .2, .05), hierro, 0, -.45, -.4, torn); const tambor = grupo(0, 0, 0, torn);
  pon(cil(.2, .36).rotateX(Math.PI / 2), acero, 0, 0, -.06, tambor); for (const z of [-.26, .14]) pon(cil(.27, .05).rotateX(Math.PI / 2), laton, 0, 0, z, tambor); pon(caja(.07, .5, .07, .02), hierro, 0, .18, .22, tambor); pon(cil(.06, .24).rotateX(Math.PI / 2), rojo, 0, .42, .32, tambor);

  // ——— Linterna sobre trípode ———
  const lint = grupo(-4.25, .66, 2.1); const cabezaL = grupo(0, 0, 0, lint);
  const perfilL = [[0, -.75], [.14, -.75], [.16, -.68], [.15, .05], [.27, .32], [.28, .52], [.24, .53], [.22, .4]];
  pon(torno(perfilL, 40).rotateX(Math.PI / 2), hierro, 0, 0, 0, cabezaL);
  for (const z of [-.55, -.47, -.39, -.31]) pon(new THREE.TorusGeometry(.162, .012, 8, 36), goma, 0, 0, z, cabezaL);
  pon(new THREE.TorusGeometry(.265, .022, 10, 40), laton, 0, 0, .52, cabezaL); pon(caja(.09, .06, .16, .02), rojo, 0, .17, -.15, cabezaL);
  const lenteL = pon(new THREE.CircleGeometry(.23, 32), new THREE.MeshBasicMaterial({ color: 0x334455 }), 0, 0, .47, cabezaL); lenteL.castShadow = false;
  const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xfff1cc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); destello.position.z = .56; cabezaL.add(destello);
  const vara = (a, b, r, m) => { const d = b.clone().sub(a), o = pon(cil(r, d.length(), 10), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  vara(V(-4.25, .35, 2.1), V(-4.25, .52, 2.1), .04, acero); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; vara(V(-4.25, .42, 2.1), V(-4.25 + Math.cos(a) * .55, .02, 2.1 + Math.sin(a) * .55), .035, hierro); }
  const foco = new THREE.SpotLight(0xfff2d4, 0, 16, .17, .6, 1.1); foco.position.set(-4.25, .66, 2.1); foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -.0004; foco.shadow.normalBias = .01; foco.shadow.camera.near = .8; foco.shadow.camera.far = 14; escena.add(foco, foco.target);
  const haz = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 40, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying float z;varying vec3 n,v;void main(){z=position.z;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float a;varying float z;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(1.,.93,.75,a*f*smoothstep(1.,.35,z)*smoothstep(0.,.05,z)*.075);}' })); escena.add(haz);

  const blanco = V(-2, Y + .03, 0), eje = blanco.clone().sub(foco.position);
  lint.lookAt(blanco); foco.shadow.normalBias = .002; foco.target.position.copy(blanco); haz.position.copy(foco.position).addScaledVector(eje.clone().normalize(), .5);
  { const L_ = eje.length(); haz.scale.set(L_ * Math.tan(.15), L_ * Math.tan(.15), L_); haz.lookAt(blanco); }

  // ——— Probetas ———
  const mapaMadera = lienzo(1024, 256, (g, w, h) => { const S = azar(3); g.fillStyle = '#d6a15c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = S() * h; g.strokeStyle = `rgba(${S() > .3 ? '120,68,26' : '240,200,140'},${.15 + S() * .5})`; g.lineWidth = 1 + S() * S() * 9; g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + fbm(x * .004, i) * 11 + 40 * Math.exp(-(((x - 700) / 90) ** 2)) * Math.sign(y - h * .45)); g.stroke(); } g.fillStyle = 'rgba(90,45,15,.75)'; g.beginPath(); g.ellipse(700, h * .45, 40, 15, 0, 0, 7); g.fill(); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(80,45,15,${S() * .35})`; g.fillRect(S() * w, S() * h, 2 + S() * 8, 1.5); } });
  const mapaAlgodon = lienzo(512, 128, (g, w, h) => { const S = azar(6); g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const x = S() * w, y = S() * h; g.strokeStyle = S() > .5 ? `rgba(160,140,105,${.2 + S() * .35})` : `rgba(255,255,250,${S() * .8})`; g.lineWidth = 1 + S(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + S() * 25, y + 10 + S() * 10); g.stroke(); } });
  const vid = vidrio(0xbfefe6, .34); vid.envMapIntensity = 3.6; vid.color.set(0x2f7d74); vid.emissive = new THREE.Color(0x0f4a44); vid.emissiveIntensity = .45;
  const brilloV = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.6, 1.55), transparent: true, opacity: .7 });
  const reflejos = [0, 1].flatMap(() => [[.72, .72, .011], [-.9, .45, .006]].map(([cy, cz, r]) => { const o = pon(cilX(r, 1, 6), brilloV); o.castShadow = o.receiveShadow = false; o.userData = { cy, cz }; return o; }));
  const ASPECTO = {
    hule: { w: .25, t: .09, n: 5, mat: new THREE.MeshPhysicalMaterial({ color: 0xc2361f, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, sheen: .4 }) },
    acero: { w: .085, t: .085, n: 2, mat: new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, metalness: 1, roughness: .14, clearcoat: .6 }) },
    vidrio: { w: .17, t: .17, n: 2, mat: vid },
    madera: { w: .24, t: .13, n: 10, mat: std(0xffffff, { map: mapaMadera, roughness: .55 }) },
    algodon: { w: .085, t: .085, n: 2, hebras: 3, mat: std(0xffffff, { map: mapaAlgodon, roughness: .98, emissive: 0x28241a }) },
    arcilla: { w: .25, t: .25, n: 2.2, mat: detallar(std(0xb5603a, { roughness: .88 }), { escala: 5, relieve: .06, color2: 0x8e4527, contraste: 1.1 }) }
  };
  const NU = 90, NV = 40;
  const trozos = [];
  for (let h = 0; h < 3; h++) for (let lado = 0; lado < 2; lado++) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((NU + 1) * (NV + 1) * 3 + 6), uv = new Float32Array(pos.length / 3 * 2), idx = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) uv.set([i / NU, j / NV], (i * (NV + 1) + j) * 2);
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const c0 = (NU + 1) * (NV + 1), c1 = c0 + 1; for (let j = 0; j < NV; j++) { idx.push(c0, j, j + 1); idx.push(c1, NU * (NV + 1) + j + 1, NU * (NV + 1) + j); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = pon(g, ASPECTO.hule.mat); m.frustumCulled = false; trozos.push({ m, h, lado });
  }
  // pelusa y hebras sueltas del algodón
  const pelusa = instancias(cil(.0035, 1, 3).translate(0, .5, 0), std(0xf4efe0, { roughness: 1, emissive: 0x3a362a }), 520, (i, m) => m.copy(matriz(0, -9, 0)), { sombra: false }); pelusa.frustumCulled = false; escena.add(pelusa);
  const pelos = Array.from({ length: 520 }, () => ({ u: R(), a: R() * 6.28, l: .03 + R() * .08, rx: (R() - .5) * 2, cual: R() }));
  // astillas y esquirlas
  const NE = 70, esquirlas = instancias(new THREE.TetrahedronGeometry(.055), vid, NE, (i, m) => m.copy(matriz(0, -9, 0))); esquirlas.frustumCulled = false; escena.add(esquirlas);
  const vuelo = Array.from({ length: NE }, () => ({ p: V(0, -9), v: V(), g: V(), s: 1, quieto: true }));
  // marca de rayadura y punzón
  const marca = pon(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, emissive: 0x222222 })); marca.castShadow = false; marca.frustumCulled = false;
  const punzon = grupo(); pon(new THREE.ConeGeometry(.045, .28, 16).rotateX(Math.PI), acero, 0, .14, 0, punzon); pon(cil(.045, .4), acero, 0, .48, 0, punzon); pon(torno([[0, 0], [.07, 0], [.11, .1], [.1, .45], [.06, .52], [0, .53]], 24), madera, 0, .66, 0, punzon); pon(new THREE.TorusGeometry(.065, .02, 8, 24).rotateX(Math.PI / 2), laton, 0, .68, 0, punzon); punzon.rotation.set(.65, 0, -.3); punzon.visible = false;

  // ——— Lupa ———
  const LX = 2.35, LY = 3.3, LR = .82, lupa = grupo(LX, LY, .1);
  const mapaLupa = lienzo(640, 640, () => { });
  const disco = pon(new THREE.CircleGeometry(LR, 64), new THREE.MeshBasicMaterial({ map: mapaLupa, color: 0xd8d8d8 }), 0, 0, 0, lupa); disco.castShadow = false;
  const reflejo = new THREE.Mesh(new THREE.SphereGeometry(LR * 1.6, 48, 12, 0, Math.PI * 2, 0, Math.asin(1 / 1.6)).rotateX(Math.PI / 2), vidrio(0xffffff, .02)); reflejo.position.z = -LR * 1.6 * Math.cos(Math.asin(1 / 1.6)) + .02; lupa.add(reflejo);
  pon(new THREE.TorusGeometry(LR + .04, .075, 20, 80), laton, 0, 0, .02, lupa).castShadow = false;
  const mango = grupo(0, 0, 0, lupa); mango.rotation.z = .85; pon(cil(.06, .2), laton, 0, -LR - .17, 0, mango); pon(torno([[0, -.8], [.08, -.79], [.12, -.65], [.085, -.15], [.1, 0], [0, 0]], 24), madera, 0, -LR - .25, 0, mango);
  for (const o of mango.children) o.castShadow = false;
  const anillo = pon(new THREE.TorusGeometry(.17, .014, 8, 48), laton, 0, Y, .34); anillo.castShadow = false;
  const guiaG = new THREE.BufferGeometry(); guiaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); const guias = new THREE.LineSegments(guiaG, new THREE.LineBasicMaterial({ color: 0xe8c878, transparent: true, opacity: .75 })); guias.frustumCulled = false; escena.add(guias);

  const motas = polvo(140, [10, 4, 4], 0xffedc8, .025, .35); motas.position.y = .2; escena.add(motas);

  // ——— Estado ———
  const val = { material: 'hule', fuerza: 30, luz: 0 };
  let m = muestraNueva(val.material), tirando = false, elasticoOk = false, rayado = false, Fv = 0, rotoV = false, tRayar = -1, sucio = true, lupaClave = '', avisoVidrio = false;
  const probados = new Set();
  /** Muestra como se ve en este instante: la fuerza sube poco a poco. */
  function vista() {
    const M = MATERIALES[m.material];
    if (rotoV) return { a: m.plastico, plast: m.plastico, F: 0 };
    let plast = m.plastico, F = Fv; if (tirando || m.roto) { plast = Math.min(m.plastico, Math.max(m.visto ?? 0, F > M.fy ? (F - M.fy) * M.kp : 0)); }
    return { a: plast + parteElastica(M, F), plast, F };
  }
  function probeta(a) {
    const M = MATERIALES[val.material], A = ASPECTO[val.material], { plast, F } = vista();
    const eps = a / L0, xd = XI + (L0 + a + (rotoV ? HUECO : 0)) * MM, largo = xd - XI, tipo = val.material;
    const cuello = tipo === 'arcilla' ? lim(plast / 70, 0, .78) : tipo === 'acero' ? lim(plast / 8, 0, .35) : tipo === 'algodon' ? lim(F / M.fr, 0, 1) * .18 : 0;
    const adelg = tipo === 'hule' ? 1 / Math.sqrt(1 + (rotoV ? 0 : eps)) : tipo === 'arcilla' ? 1 / Math.sqrt(1 + eps * .6) : 1;
    const corte = tipo === 'vidrio' ? .46 : tipo === 'madera' ? .53 : .5;
    /** radio relativo a lo largo de la probeta (u en 0..1) */
    const radio = u => adelg * (1 - cuello * Math.exp(-(((u - .5) / (tipo === 'arcilla' ? .14 : .2)) ** 2))) * (1 + .22 * (suave(.07, 0, u) + suave(.93, 1, u)) * (tipo === 'hule' || tipo === 'arcilla' ? 1 : 0));
    const jag = j => { const t = j / NV * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return tipo === 'madera' ? ruido(c * 5, s * 5, 2) * .12 + ruido(c * 11, s * 11) * .07 : tipo === 'vidrio' ? ruido(c * 2.5, s * 2.5, 5) * .09 : tipo === 'arcilla' ? ruido(c * 4, s * 4) * .03 : tipo === 'algodon' ? ruido(c * 7, s * 7) * .1 : ruido(c * 3, s * 3) * .02; };
    const ejeY = (x, u, lado) => {
      if (!rotoV) return Y;
      const d = lado ? 1 - u : u, t = d / (lado ? 1 - corte : corte);
      return Y - (tipo === 'algodon' ? .3 : tipo === 'hule' ? .34 : tipo === 'arcilla' ? .07 : 0) * t * t;
    };
    const punto = (u, j, hebra, lado, o) => {
      const t = j / NV * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), k = radio(u), n = A.n;
      let oy = 0, oz = 0;
      if (A.hebras) { const f = u * 26 * (1 - .25 * Math.min(1, eps * 8)) + hebra * 2.094; const suelto = rotoV ? 1 + 2.4 * suave(.18, 0, Math.abs(u - corte)) : 1 + .7 * lim((F / M.fr - .6) / .4, 0, 1) * Math.exp(-(((u - .5) / .1) ** 2)); oy = Math.cos(f) * .09 * k * suelto; oz = Math.sin(f) * .09 * k * suelto; }
      const bulto = tipo === 'arcilla' ? 1 + ruido(u * 14, c * 2, s * 2) * .06 : 1;
      const py = Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * A.w * k * bulto, pz = Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * A.t * k * bulto;
      const x = XI + u * largo;
      o[0] = x; o[1] = ejeY(x, u, lado) + py + oy; o[2] = pz + oz;
    };
    const o = [0, 0, 0];
    for (const tr of trozos) {
      const visible = tr.h < (A.hebras ?? 1); tr.m.visible = visible; if (!visible) continue;
      tr.m.material = A.mat; tr.m.castShadow = tipo !== 'vidrio'; tr.m.receiveShadow = tipo !== 'vidrio';
      const g = tr.m.geometry, P = g.attributes.position.array;
      const largoRoto = (L0 + plast) * MM;
      for (let i = 0; i <= NU; i++) {
        const w = i / NU; let u;
        for (let j = 0; j <= NV; j++) {
          const idx = (i * (NV + 1) + j) * 3;
          if (!rotoV) { u = tr.lado ? .5 + w * .5 : w * .5; punto(u, j, tr.h, tr.lado, o); }
          else {
            // cada mitad conserva su material y cuelga de su mordaza
            u = tr.lado ? corte + w * (1 - corte) : w * corte; punto(u, j, tr.h, tr.lado, o);
            const borde = tr.lado ? suave(.9, 1, 1 - w) : suave(.9, 1, w);
            const xr = tr.lado ? xd - (1 - u) * largoRoto : XI + u * largoRoto;
            o[0] = xr + borde * jag(j);
            if (tipo === 'arcilla') { const k = 1 - .65 * borde * borde; o[1] = ejeY(0, u, tr.lado) + (o[1] - ejeY(0, u, tr.lado)) * k; o[2] *= k; }
          }
          P[idx] = o[0]; P[idx + 1] = o[1]; P[idx + 2] = o[2];
        }
      }
      for (const [k, fila] of [[0, 0], [1, NU]]) { let sx = 0, sy = 0, sz = 0; for (let j = 0; j < NV; j++) { const q = (fila * (NV + 1) + j) * 3; sx += P[q]; sy += P[q + 1]; sz += P[q + 2]; } const c = ((NU + 1) * (NV + 1) + k) * 3; P[c] = sx / NV; P[c + 1] = sy / NV; P[c + 2] = sz / NV; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    }
    reflejos.forEach((o, i) => { const lado = i >> 1, A_ = ASPECTO.vidrio; o.visible = tipo === 'vidrio'; if (!o.visible) return;
      const a0 = rotoV ? (lado ? xd - (1 - corte) * (L0 + plast) * MM : XI) : lado ? XI + largo * .5 : XI, a1 = rotoV ? (lado ? xd : XI + corte * (L0 + plast) * MM) : a0 + largo * .5;
      o.position.set((a0 + a1) / 2, Y + o.userData.cy * A_.w, o.userData.cz * A_.t + .005); o.scale.x = Math.max(.01, a1 - a0 - (rotoV ? .1 : 0)); });
    // pelusa del algodón: más hebras sueltas al acercarse a la rotura
    const tension = tipo === 'algodon' ? lim((Math.max(F, rotoV ? M.fr : 0) - 20) / (M.fr - 20), 0, 1) : 0;
    pelusa.visible = tipo === 'algodon';
    if (pelusa.visible) {
      pelos.forEach((q, i) => {
        const cerca = i < 260; let u = cerca ? q.u : corte + (q.u - .5) * (rotoV ? .1 : .22), l = q.l;
        if (!cerca) { if (q.cual > tension) { pelusa.setMatrixAt(i, matriz(0, -9, 0)); return; } l *= rotoV ? 2.6 : 1.9; }
        const lado = u > corte ? 1 : 0, x = !rotoV ? XI + u * largo : lado ? xd - (1 - u) * (L0 + plast) * MM : XI + u * (L0 + plast) * MM, r = .15 * radio(u);
        pelusa.setMatrixAt(i, matriz(x, ejeY(x, u, lado) + Math.cos(q.a) * r, Math.sin(q.a) * r, q.a, 0, -q.rx * 1.2 - (rotoV && !cerca ? (lado ? -1.4 : 1.4) : 0), 1, l, 1));
      }); pelusa.instanceMatrix.needsUpdate = true;
    }
    // rayadura
    marca.visible = rayado && M.rayable && !rotoV;
    if (marca.visible) {
      const pts = [], u0 = .26; for (let i = 0; i <= 24; i++) { const v = i / 24, u = u0 + v * .1, k = radio(u); pts.push(V(XI + u * largo + Math.sin(v * 31) * .004, Y + mez(.75, -.7, v) * A.w * k, A.t * k * Math.pow(1 - Math.pow(Math.abs(mez(.75, -.7, v)), A.n), 1 / A.n) + (A.hebras ? .075 : .004))); }
      marca.geometry.dispose(); marca.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, tipo === 'arcilla' ? .018 : .008, 6);
      marca.material.color.setHex({ hule: 0xf08a70, madera: 0xf6dcae, arcilla: 0x5a2812, algodon: 0x8a7c60 }[tipo] ?? 0xffffff); marca.material.emissive.setHex(0);
    }
    return xd;
  }

  // ——— Textura ampliada ———
  let cacheGranos;
  /** Granos del metal vistos al microscopio (se calculan una sola vez). */
  function granos() {
    if (cacheGranos) return cacheGranos; const W = 640, S = azar(9), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true });
    const pts = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) pts.push([i * 80 + (S() - .5) * 62, j * 80 + (S() - .5) * 62, 45 + S() * 30]);
    const img = g.createImageData(W, W), D = img.data;
    for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) { let d1 = 1e9, d2 = 1e9, cual = 0; for (let k = 0; k < pts.length; k++) { const dx = x - pts[k][0], dy = y - pts[k][1], d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; cual = k; } else if (d < d2) d2 = d; } const b = Math.sqrt(d2) - Math.sqrt(d1) < 3.5 ? 60 : 105 + pts[cual][2] * 1.7 + (x * .7 + y * 1.3) % 23 * .5; for (let q = 0; q < 4; q++) { const o = ((y + (q >> 1)) * W + x + (q & 1)) * 4; D[o] = b; D[o + 1] = b + 6; D[o + 2] = b + 16; D[o + 3] = 255; } }
    g.putImageData(img, 0, 0); return cacheGranos = c;
  }
  function pintarLupa(a) {
    const { g } = mapaLupa.userData, W = 640, S = azar(9), tipo = val.material, roto = rotoV, e = lim(a / L0, 0, 2.5), plast = vista().plast, F = vista().F;
    const linea = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    const grieta = (x, amp, c, w) => { const pts = []; for (let y = -10; y <= W + 10; y += 22) pts.push([x + fbm(y * .03, x) * amp, y]); linea(pts, c, w); };
    if (tipo === 'hule') {
      g.fillStyle = '#5c160d'; g.fillRect(0, 0, W, W);
      // cadenas largas enredadas que se alinean al estirar
      const al = roto ? 0 : lim(e / 1.6, 0, 1);
      for (let i = 0; i < 46; i++) { const y0 = S() * W, pts = []; let x = -40, y = y0, d = (S() - .5) * 3; for (let k = 0; k < 90; k++) { d += (S() - .5) * 2.2; const ang = d * (1 - al * .93); x += Math.cos(ang) * 16 * (.45 + al * .55); y += Math.sin(ang) * 16 * (1 - al * .8) + (y0 - y) * .02; pts.push([x + k * 4, y]); } linea(pts, `hsl(${6 + S() * 14},${70}%,${38 + S() * 28}%)`, 7); }
      for (let i = 0; i < 70; i++) { g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(S() * W, S() * W, 5, 0, 7); g.fill(); }
    } else if (tipo === 'acero') {
      g.drawImage(granos(), 0, 0, W * (1 + plast * .06), W);
      for (let i = 0; i < 90; i++) { const y = S() * W; linea([[0, y], [W, y + (S() - .5) * 8]], `rgba(255,255,255,${S() * .22})`, 1.5); }
    } else if (tipo === 'vidrio') {
      const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#c8f0ec'); gr.addColorStop(.5, '#88c8cc'); gr.addColorStop(1, '#d8fbf6'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
      for (let x = -W; x < W; x += 210) { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x, W); g.lineTo(x + W, 0); g.lineTo(x + W + 60, 0); g.lineTo(x + 60, W); g.fill(); }
      for (let i = 0; i < 12; i++) { const x = S() * W, y = S() * W, r = 4 + S() * 9; g.strokeStyle = 'rgba(40,110,120,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r / 3, y - r / 3, r / 4, 0, 7); g.fill(); }
      if (roto) { g.fillStyle = '#123038'; const pts = []; for (let y = -10; y <= W + 40; y += 40) pts.push([300 + fbm(y * .02, 4) * 180 + (y - 320) * .2, y]); g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x - 40, y)); pts.reverse().forEach(([x, y]) => g.lineTo(x + 40, y)); g.fill(); linea(pts.map(p => [p[0] - 40, p[1]]), '#fff', 6); linea(pts.map(p => [p[0] + 40, p[1]]), '#fff', 4); for (let i = 0; i < 9; i++) { const p = pts[Math.floor(S() * pts.length)], d = S() > .5 ? 1 : -1; linea([[p[0] + d * 40, p[1]], [p[0] + d * (90 + S() * 130), p[1] + (S() - .5) * 200]], 'rgba(255,255,255,.9)', 3); } }
    } else if (tipo === 'madera') {
      g.fillStyle = '#b97f3e'; g.fillRect(0, 0, W, W);
      // células largas (fibras) alineadas con la veta
      for (let y = 0; y < W; y += 34) { let x = -S() * 120; const oscura = (y / 34) % 6 < 2; while (x < W) { const l = 110 + S() * 140; g.fillStyle = oscura ? '#8a5424' : `hsl(32,55%,${52 + S() * 14}%)`; g.strokeStyle = '#5e3510'; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y + 2, l, 30, 15); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,230,180,.35)'; g.fillRect(x + 20, y + 9, l - 45, 6); x += l + 5; } }
      for (let i = 0; i < 26; i++) { g.fillStyle = '#3e2208'; g.beginPath(); g.ellipse(S() * W, S() * W, 12 + S() * 10, 6, 0, 0, 7); g.fill(); }
      if (F > 55 && !roto) for (let i = 0; i < 4; i++) linea([[250 + i * 30, 180 + i * 80], [330 + i * 25, 190 + i * 80]], '#2a1404', 2 + (F - 55) / 6);
      if (roto) { g.fillStyle = '#1c1008'; g.beginPath(); const pts = []; for (let y = -10; y <= W + 30; y += 34) pts.push([320 + (S() - .5) * 220, y]); pts.forEach(([x, y]) => g.lineTo(x - 55, y)); [...pts].reverse().forEach(([x, y]) => g.lineTo(x + 55, y + 17)); g.fill(); for (const [x, y] of pts) { linea([[x - 55, y], [x + 25, y + 6]], '#e0ac66', 7); } }
    } else if (tipo === 'algodon') {
      g.fillStyle = '#4a4436'; g.fillRect(0, 0, W, W);
      // fibras retorcidas en hilos
      const rompe = roto ? 1 : lim((F - 25) / 40, 0, 1);
      for (let h = 0; h < 5; h++) for (let f = 0; f < 22; f++) { const y0 = 70 + h * 128 + (f - 11) * 3.5, pts = [], parte = S() < rompe * .75, cx = 320 + (S() - .5) * 120; for (let x = -10; x <= W + 10; x += 12) pts.push([x, y0 + Math.sin(x * .022 + f * .55 + h) * 38 * (1 - e * .6)]); const c = `hsl(42,${25 + S() * 20}%,${70 + S() * 27}%)`; if (parte) { const ap = roto ? 60 : 12; linea(pts.filter(p => p[0] < cx - ap).concat([[cx - ap + 18, y0 + (S() - .5) * 120]]), c, 3.4); linea([[cx + ap - 18, y0 + (S() - .5) * 120]].concat(pts.filter(p => p[0] > cx + ap)), c, 3.4); } else if (!roto) linea(pts, c, 3.4); else { linea(pts.filter(p => p[0] < cx - 60), c, 3.4); linea(pts.filter(p => p[0] > cx + 60), c, 3.4); } }
    } else {
      g.fillStyle = '#9c4d2c'; g.fillRect(0, 0, W, W);
      // plaquitas de arcilla
      const orient = lim(plast / 35, 0, 1);
      for (let i = 0; i < 1500; i++) { g.save(); g.translate(S() * W, S() * W); g.rotate((S() - .5) * 3.1 * (1 - orient)); g.fillStyle = `hsl(${14 + S() * 14},${45 + S() * 20}%,${30 + S() * 30}%)`; g.beginPath(); g.ellipse(0, 0, (10 + S() * 16) * (1 + orient * .5), 5 + S() * 4, 0, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(235,200,160,${.4 + S() * .5})`; g.beginPath(); g.arc(S() * W, S() * W, 2 + S() * 3, 0, 7); g.fill(); }
      const n = roto ? 0 : Math.floor(lim((plast - 20) / 8, 0, 6)); for (let i = 0; i < n; i++) grieta(120 + i * 83, 60, '#3a1608', 4 + plast * .07);
      if (roto) { grieta(320, 150, '#2a0e04', 120); }
    }
    if (rayado) { if (MATERIALES[tipo].rayable) { linea([[150, 90], [260, 250], [300, 340], [430, 560]], 'rgba(30,12,4,.75)', 34); linea([[150, 90], [260, 250], [300, 340], [430, 560]], { hule: '#f0937a', madera: '#f7dcae', arcilla: '#5a2812', algodon: '#fff7e0' }[tipo], 15); } else linea([[190, 150], [420, 500]], 'rgba(255,255,255,.28)', 2); }
    const v = g.createRadialGradient(320, 320, 200, 320, 320, 325); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(12,18,26,.8)'; g.beginPath(); g.roundRect(250, 556, 140, 54, 27); g.fill(); g.fillStyle = '#fff'; g.font = '700 34px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText(MATERIALES[tipo].nombre, 320, 595, 130);
    mapaLupa.needsUpdate = true;
  }

  // ——— Dibujo según la fuerza que se ve ———
  let xDer = XI + L0 * MM;
  function dibujar() {
    const { a } = vista(); xDer = probeta(a); mDer.position.x = xDer; din.position.x = xDer;
    const k = rotoV ? 0 : Fv / F_MAX, px = DX + .98 - .875 + (60 + k * 874) / 1024 * 1.75; aguja.position.x = px; resorte.scale.x = px - (DX + .1);
    const x0 = Math.min(xDer + DX + 2.48, XT); cuerda.position.x = (x0 + XT) / 2; cuerda.scale.x = Math.max(.01, XT - x0); tambor.rotation.z = -(xDer - XI) / .2;
    const ax = XI + Math.min(L0 + a, 200) * MM * .5; anillo.position.set(ax + .25, Y, .34);
    const G = guiaG.attributes.position.array; G.set([anillo.position.x - .11, Y + .13, .34, LX - LR * .86, LY - LR * .5, .15, anillo.position.x + .17, Y, .34, LX - LR * .15, LY - LR, .15]); guiaG.attributes.position.needsUpdate = true;
    const clave = [val.material, Math.round(a / 4), Math.round(Fv / 5), rotoV, rayado].join();
    if (clave !== lupaClave) { lupaClave = clave; pintarLupa(a); }
    sucio = false;
  }
  function romper() {
    rotoV = true; sucio = true; const tipo = val.material, x = XI + (L0 + m.plastico) * MM * (tipo === 'vidrio' ? .46 : .5);
    if (tipo === 'vidrio') { audio.efecto('clic'); audio.tono?.(3200, { d: .5, v: .12, hasta: 2400 }); audio.tono?.(4700, { d: .35, v: .08, cuando: .05 }); } else if (tipo === 'madera') { audio.efecto('clic'); audio.golpe?.({ f: 900, d: .25, v: .5 }); } else audio.efecto('patada', .5);
    if (tipo === 'vidrio' || tipo === 'madera') vuelo.forEach((q, i) => { const n = tipo === 'vidrio' ? NE : 24; if (i >= n) { q.p.y = -9; q.quieto = true; return; } q.p.set(x + (R() - .5) * .25, Y + (R() - .5) * .3, (R() - .5) * .25); q.v.set((R() - .5) * 2.4, R() * 2, (R() - .3) * 1.8); q.g.set(R() * 6, R() * 6, R() * 6); q.s = .3 + R() * R() * 1.6; q.quieto = false; });
    esquirlas.material = tipo === 'vidrio' ? vid : ASPECTO.madera.mat;
  }
  function limpiarTrozos() { vuelo.forEach((q, i) => { q.p.y = -9; q.quieto = true; esquirlas.setMatrixAt(i, matriz(0, -9, 0)); }); esquirlas.instanceMatrix.needsUpdate = true; }
  function nueva() { m = muestraNueva(val.material); tirando = false; elasticoOk = false; rayado = false; Fv = 0; rotoV = false; tRayar = -1; punzon.visible = false; limpiarTrozos(); sucio = true; }
  function probar() { probados.add(val.material); }
  function alumbrar() {
    const k = val.luz; foco.intensity = k * 34; sol.intensity = mez(3.4, .55, k); escena.environmentIntensity = mez(.8, .38, k); esc.fin.uniforms.uExp.value = 1;
    lenteL.material.color.setRGB(.2 + k * 5, .25 + k * 4.4, .3 + k * 3); destello.scale.setScalar(k * 1.5); destello.visible = k > .02; haz.visible = k > .02; haz.material.uniforms.a.value = k;
  }
  const MENSAJE = {
    hule: 'El hule se estira mucho y, si lo sueltas, recupera su forma: es elástico.', acero: 'El acero casi no se estira: es muy rígido y resistente.', vidrio: 'El vidrio es duro y transparente, pero frágil: se rompe sin estirarse.',
    madera: 'La madera apenas cede; si la fuerza es demasiada, se astilla.', algodon: 'El algodón cede un poco; con mucha fuerza sus fibras se van cortando.', arcilla: 'La arcilla húmeda se deforma y así se queda: es plástica.'
  };
  function estirar() {
    if (m.roto) { avisar('Esta probeta ya se rompió. Toca «Soltar» hasta que aparezca una nueva.'); audio.efecto('error'); return; }
    const antes = m.plastico; sucio = true; tirando = true; elasticoOk = false; m = { ...aplicar(m, val.fuerza), visto: antes }; if (val.fuerza > 0) probar(); audio.efecto('compuerta');
    if (val.fuerza <= 0) avisar('Sube la fuerza para estirar la probeta.'); else if (m.roto) avisar(`${MATERIALES[val.material].nombre}: se rompe con ${fmt(MATERIALES[val.material].fr, 0)} N en esta prueba.`, 4); else avisar(MENSAJE[val.material], 4);
  }
  function soltar() {
    if (m.roto && tirando) { tirando = false; sucio = true; audio.efecto('toque'); avisar('La probeta quedó rota. Toca «Soltar» otra vez para poner una nueva.', 4); return; }
    if (m.roto) { nueva(); audio.efecto('toque'); avisar('Pusiste una probeta nueva.', 2.5); return; }
    const habia = alargamiento(m) > .01; sucio = true; m = descargar(m); m.visto = m.plastico; tirando = false; elasticoOk = habia && !deformado(m); audio.efecto('toque');
    if (habia) avisar(deformado(m) ? `Quedó ${fmt(m.plastico, 1)} mm más larga: deformación permanente.` : 'Volvió a medir lo mismo: se comportó de forma elástica.', 4);
  }

  alumbrar(); dibujar();
  const zonaMuestra = new THREE.Mesh(new THREE.BoxGeometry(2, .8, .6), new THREE.MeshBasicMaterial({ visible: false })); zonaMuestra.position.set(XI + 1.05, Y, 0); escena.add(zonaMuestra);
  const toques = [['lupa', lupa], ['linterna', lint], ['resorte', din], ['muestra', zonaMuestra]];

  return {
    ambiente: 'laboratorio', valores: val,
    puntos: [{ id: 'muestra', n: 'Probeta', p: () => [XI + .7, Y + .3, .2], cam: 'cerca' }, { id: 'linterna', n: 'Linterna', p: [-4.25, 1.05, 2.1], cam: 'banco' }, { id: 'lupa', n: 'Lupa', p: [LX, LY + LR + .15, .1], cam: 'lupa' }, { id: 'resorte', n: 'Dinamómetro', p: () => [xDer + DX + 1.3, Y + .35, .1], cam: 'banco' }],
    camaras: {
      inicio: { pos: [.5, 3.2, 9.6], mira: [.5, 1.7, 0], get fov() { return esc.w < esc.h ? 52 : 41; } }, cerca: { pos: [-1.5, 2.1, 4.2], mira: [-1.55, 1.2, 0], fov: 38 },
      lupa: { pos: [LX - .3, LY + .1, 3.9], mira: [LX, LY - .1, .1], fov: 34 }, banco: { pos: [-3.2, 4.6, 11.2], mira: [.8, 1.1, 0], fov: 42 }
    },
    controles: [{ id: 'material', t: 'o', n: 'Material', op: Object.entries(MATERIALES).map(([k, v]) => [k, v.nombre]) }, { id: 'fuerza', t: 'r', n: 'Fuerza', min: 0, max: F_MAX, paso: 1, u: 'N', d: 0 }, { id: 'estirar', t: 'b', n: 'Estirar', pri: 1 }, { id: 'soltar', t: 'b', n: 'Soltar' }, { id: 'luz', t: 'r', n: 'Linterna', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'rascar', t: 'b', n: 'Rayar con punzón', chico: 1 }],
    poner(k, v) {
      if (k === 'estirar') { estirar(); refrescar(); return false; }
      if (k === 'soltar') { soltar(); refrescar(); return false; }
      if (k === 'rascar') {
        if (m.roto) { avisar('Pon una probeta nueva con «Soltar».'); audio.efecto('error'); return false; }
        rayado = true; tRayar = 0; probar(); sucio = true; audio.golpe?.({ f: 3800, tipo: 'bandpass', d: .6, v: .25, q: 2, hasta: 2200 });
        avisar(MATERIALES[val.material].rayable ? `El punzón de acero deja marca en ${MATERIALES[val.material].nombre.toLowerCase()}.` : `El punzón casi no marca el ${MATERIALES[val.material].nombre.toLowerCase()}: es muy duro.`, 4); refrescar(); return false;
      }
      if (k === 'material') { if (!MATERIALES[v]) return; val.material = v; nueva(); dibujar(); audio.efecto('toque'); if (v === 'vidrio' && !avisoVidrio) { avisoVidrio = true; avisar('En la vida real, el vidrio roto corta: no lo rompas con las manos.', 4); } return true; }
      val[k] = v;
      if (k === 'luz') alumbrar();
      if (k === 'fuerza' && tirando && !m.roto) { const antes = m.plastico; sucio = true; m = { ...aplicar(m, v), visto: Math.max(m.visto ?? 0, antes) }; if (v > 0) probar(); if (m.roto) avisar(`${MATERIALES[val.material].nombre}: se rompió.`, 3); }
    },
    estado() {
      const M = MATERIALES[val.material];
      return { ...val, alarg: alargamiento(m), elastico: elasticoOk, deformado: deformado(m), roto: m.roto, brillo: M.brillo, rugosidad: M.rugosidad, transparencia: M.transparencia, probados: probados.size, rayado };
    },
    lecturas() {
      const M = MATERIALES[val.material], a = alargamiento(m);
      return [['Fuerza aplicada', fmt(tirando && !m.roto ? m.F : 0, 0) + ' N'], ['Alargamiento (de 100 mm)', m.roto ? 'rota' : fmt(a, a < 10 ? 2 : 0) + ' mm'], ['Estado', m.roto ? 'rota' : deformado(m) ? 'deformada para siempre' : tirando && a > .01 ? 'estirada' : elasticoOk ? 'volvió a su forma' : 'sin cambios'], ['A la luz', M.transparencia > .5 ? 'transparente' : M.brillo > .6 ? 'opaco y brillante' : M.brillo > .2 ? 'opaco, brillo suave' : 'opaco y mate'], ['Punzón', rayado ? (M.rayable ? 'lo rayó' : 'casi no lo marca') : 'sin probar'], ['Materiales probados', probados.size + ' de 6']];
    },
    grafica: {
      titulo: 'Fuerza y alargamiento', leyenda: [['Al tirar', '#ffb44a'], ['Al soltar', '#7fd0ff']],
      dibujar(g, w, h) {
        const M = MATERIALES[val.material], Amax = val.material === 'hule' ? 240 : val.material === 'arcilla' ? 60 : val.material === 'algodon' ? 25 : val.material === 'acero' ? 4 : 3, x = a => 28 + lim(a / Amax, 0, 1) * (w - 36), y = F => h - 16 - F / F_MAX * (h - 24);
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(28, 6); g.lineTo(28, h - 16); g.lineTo(w - 6, h - 16); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '10px sans-serif'; g.fillText('N', 6, 12); g.fillText('100', 6, y(100) + 10); g.fillText(`${Amax} mm`, w - 44, h - 4); g.fillText('0', 20, h - 4);
        const carga = F => parteElastica(M, F) + (F > M.fy ? (F - M.fy) * M.kp : 0);
        const Fm = m.Fmax; if (Fm <= 0) return;
        g.strokeStyle = '#ffb44a'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 60; i++) { const F = Fm * i / 60; g.lineTo(x(carga(F)), y(F)); } g.stroke();
        if (m.roto) { g.fillStyle = '#ff6a50'; g.font = '700 16px sans-serif'; g.fillText('✕', x(carga(Fm)) - 6, y(Fm) + 5); return; }
        g.strokeStyle = '#7fd0ff'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x(m.plastico), y(0)); for (let i = 1; i <= 30; i++) { const F = Fm * i / 30; g.lineTo(x(m.plastico + parteElastica(M, F)), y(F)); } g.stroke(); g.setLineDash([]);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x(alargamiento(m)), y(m.F), 4, 0, 7); g.fill();
      }
    },
    tocar(ray) { for (const [id, o] of toques) if (ray.intersectObject(o, true).length) { audio.efecto('toque'); return id; } },
    sobre: ray => toques.some(([, o]) => ray.intersectObject(o, true).length),
    foco: () => esc.orb.d,
    tick(dt, t) {
      motas.userData.u.t.value = t;
      const meta = rotoV || !tirando ? 0 : m.roto ? MATERIALES[val.material].fr : m.F;
      if (Fv !== meta) { const paso = dt * (meta > Fv ? 55 : 160); Fv = Math.abs(meta - Fv) <= paso ? meta : Fv + Math.sign(meta - Fv) * paso; sucio = true; }
      if (m.roto && !rotoV && Fv >= MATERIALES[val.material].fr) { romper(); Fv = 0; }
      if (sucio) dibujar();
      if (tRayar >= 0) { tRayar += dt; const u = tRayar / 1.1; punzon.visible = u < 1.15; const v = suave(.1, .85, u), A = ASPECTO[val.material], a = vista().a; punzon.position.set(XI + (.26 + v * .1) * (L0 + a) * MM, Y + mez(.75, -.7, v) * A.w, A.t + .02 + (1 - suave(0, .15, u)) * .5 + suave(.9, 1.15, u) * .6); if (u > 1.15) tRayar = -1; }
      let movio = false;
      vuelo.forEach((q, i) => {
        if (q.quieto) return; movio = true; q.v.y -= 6 * dt; q.p.addScaledVector(q.v, dt); const suelo = Math.abs(q.p.z) < .85 ? .27 : .03;
        if (q.p.y < suelo) { q.p.y = suelo; if (Math.abs(q.v.y) < .8) q.quieto = true; else { q.v.y *= -.3; q.v.x *= .5; q.v.z *= .5; } }
        esquirlas.setMatrixAt(i, matriz(q.p.x, q.p.y, q.p.z, q.quieto ? 0 : q.g.x * q.p.y, q.g.y, q.g.z * q.v.x, q.s, q.s * (val.material === 'madera' ? .35 : .5), q.s * (val.material === 'madera' ? .35 : 1)));
      });
      if (movio) esquirlas.instanceMatrix.needsUpdate = true;
    }
  };
}
