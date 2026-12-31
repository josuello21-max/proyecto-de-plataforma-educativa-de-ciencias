// Disolución: vaso con agua sobre la placa, cristales que caen, electrodos con bombillo y una vista de las partículas.
import { azar, lim, mez, suave, fmt, lienzo, matriz, unir, tubo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { SOLUTOS, TOPE, vaso as nuevoVaso, agregar, paso, medidas, brillo, solubilidad } from '../modelos/disolucion.js';

const RV = 1.25, BASE = .47, HMAX = 3.1, XM = 40; // radio y fondo del vaso; centro de la vista molecular
const PORG = { sal: 9, azucar: 3.2 }, NMAX = 640;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .33; esc.bloom.strength = .3;
  const R = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { soluto: 'sal', T: 20, agitar: false, electrodos: false };
  const M_ = nuevoVaso('sal');
  const std = (o) => new THREE.MeshPhysicalMaterial(o);
  const acero = std({ color: 0xc9ced4, metalness: 1, roughness: .28 }), hierro = std({ color: 0x2a2e33, metalness: .6, roughness: .5, clearcoat: .3 }), blanco = std({ color: 0xe9e6dc, roughness: .3, clearcoat: .7 }), laton = std({ color: 0xc9a45c, metalness: 1, roughness: .28 }), grafito = std({ color: 0x2d2f33, metalness: .55, roughness: .42 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (w, h, d, x, y, z, id, padre = escena) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); return m; };

  // ——— Placa con agitador ———
  pon(new THREE.BoxGeometry(3, .34, 2.9), blanco, 0, .17, 0);
  const placaM = std({ color: 0xd9dbda, roughness: .24, metalness: .3, clearcoat: 1, emissive: 0x000000 }); pon(new THREE.CylinderGeometry(1.42, 1.42, .11, 72), placaM, 0, .4, 0);
  for (const x of [.85, 1.25]) { pon(new THREE.CylinderGeometry(.11, .12, .13, 24), hierro, x, .17, 1.5).rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.025, .09, .02), blanco, x, .22, 1.57); }
  const lcdT = lienzo(320, 96, () => { }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .28), new THREE.MeshBasicMaterial({ map: lcdT, toneMapped: false })); lcd.position.set(-.5, .17, 1.456); escena.add(lcd);
  const iman = pon(new THREE.CapsuleGeometry(.075, .62, 8, 16), blanco, 0, BASE + .09, 0); iman.rotation.z = Math.PI / 2; const imanG = new THREE.Group(); escena.add(imanG); imanG.add(iman); iman.position.set(0, BASE + .085, 0);

  // ——— Vaso de precipitados ———
  const perfil = [[0, -.02], [RV - .06, -.02], [RV + .03, .06], [RV + .035, HMAX - .08], [RV + .12, HMAX + .02], [RV + .09, HMAX + .05], [RV - .01, HMAX - .02], [RV - .015, .07], [RV - .08, .02], [0, .02]];
  const vg = torno(perfil, 96);
  { const p = vg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = Math.exp(-(((Math.abs(a) - 2.2) / .22) ** 2)) * suave(HMAX - .45, HMAX + .02, y) * (a < 0 ? 1 : 0); p.setXYZ(i, x * (1 + .14 * k), y, z * (1 + .14 * k)); } vg.computeVertexNormals(); }
  const vf = new THREE.Mesh(vg, vidrio(0xeaf8ff, .07)); vf.position.y = BASE; vf.renderOrder = 4; escena.add(vf);
  const altura = d => 1.6 + Math.min(1.15, d * (M_.soluto === 'azucar' ? .0028 : .0032)); // alto del agua (no a escala)
  const marcasT = lienzo(256, 1024, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.95)'; g.font = '700 60px Figtree,sans-serif'; g.textBaseline = 'middle'; const py = y => h * (1 - y / HMAX); for (let v = 10; v <= 160; v += 10) { const y = v / 100 * 1.6, grande = v % 50 === 0; g.fillRect(20, py(y) - 3, grande ? 90 : 46, 6); if (grande) g.fillText(v, 122, py(y)); } g.fillText('mL', 122, py(2.75)); g.font = '600 34px Figtree,sans-serif'; g.fillText('APROX.', 100, py(2.55)); });
  const marcas = new THREE.Mesh(new THREE.CylinderGeometry(RV + .045, RV + .045, HMAX, 32, 1, true, -.62, .5), new THREE.MeshBasicMaterial({ map: marcasT, transparent: true, depthWrite: false, opacity: .9 })); marcas.position.y = BASE + HMAX / 2; marcas.renderOrder = 5; escena.add(marcas);

  // ——— Agua (malla de revolución: nivel y remolino) ———
  const SEG = 64, FIL = 26, ag = torno(Array.from({ length: FIL }, (_, i) => [i / FIL + .01, i * .02]), SEG);
  const aguaM = std({ color: 0x8fd2ec, roughness: .04, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false, emissive: 0x0a3242, emissiveIntensity: .35 });
  aguaM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fg=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),3.);diffuseColor.a=clamp(diffuseColor.a+fg*.45,0.,.85);\n#include <opaque_fragment>'); }; aguaM.customProgramCacheKey = () => 'agua-dis';
  const agua = new THREE.Mesh(ag, aguaM); agua.position.y = BASE; agua.renderOrder = 2; agua.frustumCulled = false; escena.add(agua);
  const menisco = new THREE.Mesh(new THREE.TorusGeometry(RV - .035, .018, 8, 96), std({ color: 0xcdefff, roughness: .05, transparent: true, opacity: .7, clearcoat: 1 })); menisco.rotation.x = Math.PI / 2; menisco.renderOrder = 3; escena.add(menisco);
  let hA = 1.6, remolino = 0, hPint = -1, rPint = -1;
  function formar(t) {
    const p = ag.attributes.position, r = RV - .03, dep = .42 * remolino;
    for (let j = 0; j < FIL; j++) {
      let rr, y, k = 0;
      if (j < 4) { rr = j / 3 * r; y = .035; } else if (j < 12) { rr = r; y = .035 + (hA - .035) * (j - 3) / 8; } else { k = 1 - (j - 12) / (FIL - 13); rr = r * k; y = hA - dep * (Math.exp(-k * k * 8) - .22); }
      for (let i = 0; i <= SEG; i++) { const a = i / SEG * 6.2832, onda = j >= 12 && k < .98 ? Math.sin(a * 3 - t * 9 + k * 9) * .014 * remolino + Math.sin(a * 2 + t * 2 + k * 6) * .003 : 0; p.setXYZ(i * FIL + j, rr * Math.sin(a), y + onda, rr * Math.cos(a)); }
    }
    p.needsUpdate = true; ag.computeVertexNormals();
  }

  // ——— Cristales: cubos de sal y prismas de azúcar ———
  const cuboG = new THREE.BoxGeometry(.095, .095, .095, 2, 2, 2); { const p = cuboG.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const L = v.length(); v.multiplyScalar(mez(1, .074 / L, .22)); p.setXYZ(i, v.x, v.y, v.z); } }
  const prismaG = unir([{ geo: new THREE.CylinderGeometry(.062, .062, .14, 6), m: matriz(0, 0, 0, 0, 0, Math.PI / 2) }, { geo: new THREE.ConeGeometry(.062, .06, 6), m: matriz(-.1, 0, 0, 0, 0, Math.PI / 2) }, { geo: new THREE.ConeGeometry(.062, .045, 6), m: matriz(.092, 0, 0, 0, 0, -Math.PI / 2) }]); prismaG.deleteAttribute('color');
  const salM = std({ color: 0xf6fbff, roughness: .1, metalness: 0, clearcoat: 1, emissive: 0x9fb8c8, emissiveIntensity: .22, flatShading: true, envMapIntensity: 2 }), azuM = std({ color: 0xfff1d2, roughness: .06, clearcoat: 1, emissive: 0xc79a50, emissiveIntensity: .2, flatShading: true, envMapIntensity: 2.4, transparent: true, opacity: .9 });
  const cris = new THREE.InstancedMesh(cuboG, salM, NMAX); cris.castShadow = true; cris.frustumCulled = false; escena.add(cris);
  // lugares del montón: se llenan de abajo hacia arriba y se vacían por arriba
  const lugares = Array.from({ length: NMAX }, () => { const a = R() * 6.283, r = Math.sqrt(R()), y = R(); return { r, a, y, o: y * .9 + r * r * .75 + R() * .1 }; }).sort((a, b) => a.o - b.o);
  const cs = lugares.map(() => ({ x: 0, y: -9, z: 0, v: 0, rx: R() * 6, ry: R() * 6, rz: R() * 6, e: .65 + R() * .7, cayendo: false, f: R() * 6.28, espera: 0 }));
  let nCris = 0;
  const destino = (i, n, out) => { const l = lugares[i], radio = lim(.5 + Math.sqrt(n) * .032, .5, RV - .14), alto = lim(.02 + n * .00125, .04, .72); out.set(Math.cos(l.a) * l.r * radio, BASE + .08 + l.y * alto * Math.max(0, 1 - l.r * l.r * .8), Math.sin(l.a) * l.r * radio); return out; };

  // ——— Aceite: gotas que suben y capa dorada ———
  const aceiteM = std({ color: 0xf0b41e, roughness: .08, clearcoat: 1, transparent: true, opacity: .82, emissive: 0x7a4a00, emissiveIntensity: .4, envMapIntensity: 1.8 });
  const NG = 130, gotasA = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 16, 12), aceiteM, NG); gotasA.frustumCulled = false; gotasA.renderOrder = 1; escena.add(gotasA);
  const gA = Array.from({ length: NG }, () => ({ x: 0, y: -9, z: 0, v: 0, r: Math.sqrt(R()) * (RV - .18), a: R() * 6.283, s: .45 + R() * R() * 1.1, p: R(), viva: false }));
  const capa = new THREE.Mesh(new THREE.CylinderGeometry(RV - .032, RV - .032, 1, 64).translate(0, .5, 0), std({ color: 0xf2bc2a, roughness: .05, clearcoat: 1, transparent: true, opacity: .66, emissive: 0x6a4200, emissiveIntensity: .45, depthWrite: false })); capa.renderOrder = 2; capa.visible = false; escena.add(capa);
  let grosor = 0, emulsion = 0;

  // ——— Termómetro ———
  const term = new THREE.Group(); term.position.set(-.72, BASE + .12, -.72); term.rotation.z = .1; term.rotation.x = -.06; escena.add(term);
  const tv = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, 3.55, 20), vidrio(0xffffff, .22)); tv.position.y = 1.8; tv.renderOrder = 3; term.add(tv);
  const rojo = std({ color: 0xd8261c, emissive: 0x8a0f08, emissiveIntensity: .7, roughness: .3 }); pon(new THREE.SphereGeometry(.09, 20, 12), rojo, 0, .07, 0, term);
  const col = pon(new THREE.CylinderGeometry(.024, .024, 1, 10).translate(0, .5, 0), rojo, 0, .08, 0, term);
  for (let k = 0; k <= 20; k++) pon(new THREE.BoxGeometry(k % 5 ? .05 : .09, .012, .01), hierro, .03, .55 + k * .14, .065, term).castShadow = false;

  // ——— Electrodos, batería y bombillo ———
  const porta = new THREE.Group(); porta.position.set(.42, 0, -.25); escena.add(porta);
  pon(new THREE.BoxGeometry(.95, .14, .3), blanco, 0, 3.0, 0, porta);
  for (const x of [-.3, .3]) { pon(new THREE.CylinderGeometry(.075, .075, 2.55, 20), grafito, x, 2.0, 0, porta); pon(new THREE.CylinderGeometry(.1, .1, .16, 20), x < 0 ? std({ color: 0xc02a20, roughness: .3, clearcoat: 1 }) : hierro, x, 3.38, 0, porta); }
  const gancho = oculto(1.1, 2.8, .5, 0, 2.2, 0, 'electrodos', porta);
  const bx = 3.05, bz = .15, banco = new THREE.Group(); banco.position.set(bx, 0, bz); banco.rotation.y = -.22; escena.add(banco);
  pon(new THREE.BoxGeometry(1.85, .2, 1.25), std({ color: 0x4a2f1c, roughness: .45, clearcoat: .5 }), 0, .1, 0, banco);
  // batería de 9 V
  const batT = lienzo(256, 256, (g, w) => { g.fillStyle = '#1c2a44'; g.fillRect(0, 0, w, w); g.fillStyle = '#d99a2b'; g.fillRect(0, 0, w, 62); g.fillStyle = '#fff'; g.font = '800 92px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('9 V', w / 2, 168); g.font = '600 30px Figtree,sans-serif'; g.fillText('+          −', w / 2, 44); });
  pon(new THREE.BoxGeometry(.56, .78, .34), [hierro, hierro, acero, hierro, std({ map: batT, roughness: .4 }), hierro], -.55, .59, -.1, banco);
  for (const [x, r] of [[-.68, .055], [-.42, .075]]) pon(new THREE.CylinderGeometry(r, r, .09, 6), acero, x, 1.02, -.1, banco);
  pon(torno([[0, 0], [.34, 0], [.36, .05], [.24, .12], [.2, .34], [.23, .38], [0, .38]], 40), laton, .35, .2, 0, banco);
  for (let k = 0; k < 4; k++) pon(new THREE.TorusGeometry(.205, .018, 8, 40), laton, .35, .36 + k * .055, 0, banco).rotation.x = Math.PI / 2;
  const domo = new THREE.Mesh(torno([[.17, 0], [.19, .12], [.36, .32], [.45, .58], [.42, .84], [.28, 1.02], [.1, 1.11], [0, 1.12]], 48), vidrio(0xffffff, .09)); domo.position.set(.35, .57, 0); domo.renderOrder = 4; banco.add(domo);
  const filM = std({ color: 0x55504a, emissive: 0xffb040, emissiveIntensity: 0, roughness: .5 });
  for (const s of [-1, 1]) pon(tubo([[s * .08, 0, 0], [s * .1, .3, 0], [s * .14, .55, 0]], .012, 12, 6), acero, .35, .56, 0, banco);
  const espira = []; for (let i = 0; i <= 120; i++) { const u = i / 120; espira.push([mez(-.14, .14, u), .55 + Math.sin(u * Math.PI) * .06 + Math.sin(u * 56) * .03, Math.cos(u * 56) * .03]); }
  pon(tubo(espira, .012, 240, 5), filM, .35, .56, 0, banco).castShadow = false;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffc060, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); halo.position.set(.35, 1.17, 0); halo.scale.setScalar(2); banco.add(halo);
  const luzB = new THREE.PointLight(0xffb45a, 0, 7, 1.7); luzB.position.set(.35, 1.2, .1); banco.add(luzB);
  const zBomb = oculto(1.9, 1.8, 1.3, 0, .9, 0, 'electrodos', banco);
  banco.updateMatrixWorld(true); const enB = (x, y, z) => banco.localToWorld(V(x, y, z)).toArray();
  const cm = c => std({ color: c, roughness: .45, clearcoat: .6 });
  const cables = [[0xb52a22, [[.12, 3.45, -.25], [.3, 3.95, -.45], [1.4, 3.3, -.55], [2.0, 1.4, -.35], enB(-.68, 1.07, -.1)]], [0x17191d, [[.72, 3.45, -.25], [1.2, 3.55, -.35], [1.9, 2.4, -.5], [2.3, .2, -.85], [3.3, .15, -.85], enB(.45, .26, -.45)]], [0x17191d, [enB(-.42, 1.07, -.1), enB(-.2, 1.2, .05), enB(0, .5, .3), enB(.3, .3, .34)]]];
  const tubos = cables.map(([c, p]) => pon(tubo(p, .032, 80, 8), cm(c)));
  // al subir los electrodos el circuito queda con sus cables, que acompañan
  const burb = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 10, 8), std({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .75, emissive: 0x668899, emissiveIntensity: .5 }), 90); burb.frustumCulled = false; burb.renderOrder = 1; escena.add(burb);
  const bs = Array.from({ length: 90 }, (_, i) => ({ u: R(), s: i % 2 ? 1 : -1, a: R() * 6.28, r: .08 + R() * .07, k: .4 + R() * .9 }));

  // ——— Frasco del soluto y cuchara ———
  const frasco = new THREE.Group(); frasco.position.set(-2.85, 0, .45); escena.add(frasco);
  const fv = new THREE.Mesh(torno([[0, .01], [.66, .01], [.72, .07], [.72, 1.3], [.5, 1.52], [.5, 1.72], [.55, 1.76], [.47, 1.76], [.45, 1.55], [.66, 1.28], [.66, .08], [0, .07]], 56), vidrio(0xe9fbff, .1)); fv.renderOrder = 4; frasco.add(fv);
  const contenido = new THREE.Group(); frasco.add(contenido);
  const monton = new THREE.InstancedMesh(cuboG, salM, 420); monton.frustumCulled = false; contenido.add(monton);
  for (let i = 0; i < 420; i++) { const a = R() * 6.283, r = i < 250 ? .58 + R() * .03 : Math.sqrt(R()) * .6, y = i < 250 ? .12 + R() * .72 : .84 + R() * .18 * (1 - r); monton.setMatrixAt(i, matriz(Math.cos(a) * r, y, Math.sin(a) * r, R() * 6, R() * 6, R() * 6, .7 + R() * .6)); }
  const relleno = pon(new THREE.CylinderGeometry(.57, .59, .8, 48), std({ color: 0xf2f4f4, roughness: .9 }), 0, .48, 0, contenido);
  const etiT = lienzo(512, 256, () => { }), eti = new THREE.Mesh(new THREE.CylinderGeometry(.735, .735, .62, 48, 1, true, -1.05, 2.1), std({ map: etiT, roughness: .75 })); eti.position.y = .62; eti.rotation.y = .12; frasco.add(eti);
  const zFrasco = oculto(1.6, 1.9, 1.6, 0, .9, 0, 'cristal', frasco);
  const cuchara = new THREE.Group(); escena.add(cuchara);
  const cuenco = pon(new THREE.SphereGeometry(.27, 32, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), std({ color: 0xc9ced4, metalness: 1, roughness: .25, side: THREE.DoubleSide }), 0, 0, 0, cuchara); cuenco.scale.set(1.25, .65, 1);
  pon(tubo([[-.3, 0, 0], [-.6, .06, 0], [-1.25, .1, 0]], .045, 20, 8), acero, 0, 0, 0, cuchara);
  const carga = new THREE.InstancedMesh(cuboG, salM, 40); carga.frustumCulled = false; cuchara.add(carga); for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * .23; carga.setMatrixAt(i, matriz(Math.cos(a) * r * 1.2, -.02 + R() * .1 * (1 - r * 4), Math.sin(a) * r, R() * 6, R() * 6, R() * 6)); }
  const chorro = pon(new THREE.CylinderGeometry(.035, .06, 1, 10).translate(0, -.5, 0), aceiteM, 0, 0, 0); chorro.visible = false; chorro.castShadow = false;
  const REPOSO = V(-2.55, .13, 1.55), SOBRE = V(-.42, HMAX + BASE + .55, .12);
  cuchara.position.copy(REPOSO); let tC = 9;
  const vapor = new THREE.Group(); escena.add(vapor); const vp = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0, color: 0xe8f4f6 })); vapor.add(s); return { s, u: R(), x: R() - .5, z: R() - .5 }; });
  const mot = polvo(220, [13, 8, 7], 0xffe6b8, .024, .45); escena.add(mot);

  function vestirSoluto() {
    const s = val.soluto, azu = s === 'azucar';
    cris.geometry = azu ? prismaG : cuboG; cris.material = azu ? azuM : salM; monton.geometry = carga.geometry = azu ? prismaG : cuboG; monton.material = carga.material = azu ? azuM : salM;
    monton.visible = s !== 'aceite'; carga.visible = false; relleno.material.color.set(s === 'aceite' ? 0xe2a81c : azu ? 0xf1e6cc : 0xf2f4f4); relleno.material.roughness = s === 'aceite' ? .15 : .9; relleno.scale.set(s === 'aceite' ? 1.1 : 1, s === 'aceite' ? 1.35 : 1, s === 'aceite' ? 1.1 : 1); relleno.position.y = s === 'aceite' ? .62 : .48;
    const { g, c } = etiT.userData; g.fillStyle = '#efe7d2'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = { sal: '#1f5f8b', azucar: '#b0532a', aceite: '#8a7a12' }[s]; g.fillRect(0, 0, c.width, 38); g.fillRect(0, c.height - 18, c.width, 18); g.fillStyle = '#1b1a17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 82px Figtree,sans-serif'; g.fillText({ sal: 'SAL', azucar: 'AZÚCAR', aceite: 'ACEITE' }[s], 256, 112); g.font = '600 36px Figtree,sans-serif'; g.fillText({ sal: 'cloruro de sodio · NaCl', azucar: 'sacarosa · C₁₂H₂₂O₁₁', aceite: 'vegetal · triglicéridos' }[s], 256, 188); etiT.needsUpdate = true;
  }
  vestirSoluto();

  // ═══════════ Vista molecular ═══════════
  const mol = new THREE.Group(); mol.position.x = XM; mol.visible = false; escena.add(mol);
  const fondoM = new THREE.Mesh(new THREE.SphereGeometry(22, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;${GLSL_RUIDO}void main(){vec3 d=normalize(p);float n=fbm(d*2.6),q=fbm(d*5.+9.);vec3 c=mix(vec3(.004,.016,.04),vec3(.018,.08,.14),smoothstep(.3,.75,n));c+=vec3(.02,.08,.1)*smoothstep(.6,.85,q);gl_FragColor=vec4(c,1.);}` })); mol.add(fondoM);
  const luzM = new THREE.PointLight(0x9fd8ff, 16, 30, 1.6); luzM.position.set(-4, 4, 6); mol.add(luzM);
  const esfera = new THREE.IcosahedronGeometry(1, 3), chica = new THREE.IcosahedronGeometry(1, 2);
  const at = (c, x, y, z, r, g = chica) => ({ geo: g, m: matriz(x, y, z, 0, 0, 0, r), color: c });
  const vcm = (o = {}) => std({ vertexColors: true, roughness: .26, clearcoat: 1, clearcoatRoughness: .12, emissive: 0xffffff, emissiveIntensity: 0, ...o });
  // agua: O en el origen; el dipolo apunta hacia +y (lado de los hidrógenos)
  const ang = 52.25 * Math.PI / 180, DH = .34, HL = [V(Math.sin(ang) * DH, Math.cos(ang) * DH, 0), V(-Math.sin(ang) * DH, Math.cos(ang) * DH, 0)];
  const aguaG = unir([at(0xd8382f, 0, 0, 0, .27, esfera), ...HL.map(h => at(0xeef2f5, h.x, h.y, h.z, .17))]);
  const NW = 132, mAgua = new THREE.InstancedMesh(aguaG, vcm(), NW); mAgua.frustumCulled = false; mol.add(mAgua);
  const tonoAg = new THREE.Color(), brilloAg = new Float32Array(NW).fill(.4); for (let i = 0; i < NW; i++) mAgua.setColorAt(i, tonoAg.setScalar(.4));
  const ionM = c => std({ color: c, roughness: .2, clearcoat: 1, emissive: c, emissiveIntensity: .12 });
  const NI = 80, naM = new THREE.InstancedMesh(esfera, ionM(0x9a5cf0), NI), clM = new THREE.InstancedMesh(esfera, ionM(0x37c455), NI); for (const m of [naM, clM]) { m.frustumCulled = false; mol.add(m); }
  // sacarosa: anillo de glucosa (6) unido por un oxígeno al de fructosa (5)
  const sacG = (() => {
    const p = [], C = 0x55585f, O = 0xd8382f, H = 0xe8ecf0, b = (x, y, z, c, r) => p.push(at(c, x, y, z, r));
    const anillo = (cx, cy, n, r, fase) => { for (let i = 0; i < n; i++) { const a = fase + i / n * 6.283, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, z = (i % 2 ? .08 : -.08), o = i === 0; b(x, y, z, o ? O : C, .14); if (!o) { const ex = cx + Math.cos(a) * (r + .24), ey = cy + Math.sin(a) * (r + .24); b(ex, ey, z * 2.4, i % 3 === 2 ? C : O, .12); b(ex + Math.cos(a + .7) * .15, ey + Math.sin(a + .7) * .15, z * 3, H, .075); b(x, y, z * 3.4, H, .075); } } };
    anillo(-.52, 0, 6, .32, .5); anillo(.54, .04, 5, .28, 2.5); b(0, .12, 0, O, .14); return unir(p);
  })();
  const NS = 18, sacM = new THREE.InstancedMesh(sacG, vcm(), NS); sacM.frustumCulled = false; mol.add(sacM);
  // triglicérido: glicerol y tres cadenas largas de carbono e hidrógeno
  const triG = (() => {
    const p = []; for (let k = 0; k < 3; k++) { p.push(at(0xd8382f, 0, (k - 1) * .2, 0, .13)); for (let i = 0; i < 12; i++) { const x = .17 + i * .15, y = (k - 1) * (.2 + i * .012), z = (i % 2) * .09 - .045; p.push(at(0x6a675c, x, y, z, .11)); p.push(at(0xe6e2d4, x, y + .1, z * 2.2, .062)); } } return unir(p);
  })();
  const NT = 16, triM = new THREE.InstancedMesh(triG, vcm({ roughness: .35 }), NT); triM.frustumCulled = false; mol.add(triM);
  const etiq = (txt, x, y, z, tam = .5, color = '#fff') => { const med = document.createElement('canvas').getContext('2d'); med.font = '800 62px Figtree,sans-serif'; const w = Math.ceil(med.measureText(txt).width) + 56, t = lienzo(w, 100, g => { g.fillStyle = 'rgba(6,16,34,.8)'; g.beginPath(); g.roundRect(2, 6, w - 4, 88, 44); g.fill(); g.font = '800 62px Figtree,sans-serif'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 53); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(tam * w / 100, tam, 1); s.position.set(x, y, z); s.renderOrder = 8; mol.add(s); return s; };
  const eNa = etiq('Na⁺', 0, 0, 0, .44, '#d9c2ff'), eCl = etiq('Cl⁻', 0, 0, 0, .44, '#aef5bd'), eAg = etiq('H₂O', 0, 0, 0, .42), eSac = etiq('sacarosa entera', 0, 0, 0, .36, '#ffe6b0'), eAc = etiq('aceite: no se mezcla', 0, 0, 0, .4, '#ffd975');

  // cristal de NaCl 4×4×4: iones alternados
  const red = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) red.push({ c: V(-2.6 + (i - 1.5) * .72, -.5 + (j - 1.5) * .72, (k - 1.5) * .72), na: (i + j + k) % 2 === 0 });
  // salen primero los de las esquinas y caras que miran al agua
  red.sort((a, b) => (b.c.x * .8 + b.c.y + b.c.z * .5 + (b.c.x + 2.6) ** 2 * .3 + (b.c.y + .5) ** 2 * .3 + b.c.z ** 2 * .3) - (a.c.x * .8 + a.c.y + a.c.z * .5 + (a.c.x + 2.6) ** 2 * .3 + (a.c.y + .5) ** 2 * .3 + a.c.z ** 2 * .3));
  const redS = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) redS.push({ c: V(-3 + (i - 1) * 1.65, -.8 + (j - 1) * 1.02, (k - .5) * 1.1), giro: (j % 2) * 3.14 });
  redS.sort((a, b) => (b.c.x + b.c.y * 1.2 + b.c.z * .5) - (a.c.x + a.c.y * 1.2 + a.c.z * .5));
  // sitios fijos para las partículas disueltas (rejilla desordenada, sin encimarse)
  const sitios = [[1, 1.5, .6], [2.9, -.4, .3], [.5, -1.7, .9], [3.1, 1.9, -.5], [1.7, .1, 1.3], [-.4, 2.1, .2], [4.2, .9, .6], [2.1, -2, -.3], [-.2, .5, 1.7], [4.1, -1.6, .2], [1.2, 2.6, -.9], [-1.9, 2.3, .8], [2.8, .9, 1.4], [.4, -.4, -1.2]].map(p => V(...p));
  const libres = sitios.map((s, i) => ({ p: s.clone(), s, f: i * 2.1, k: 0 }));
  const agu = Array.from({ length: NW }, (_, i) => ({ p: V((R() - .5) * 11.5, (R() - .5) * 7, (R() - .5) * 4.6 - .5), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), f: R() * 6.28, f2: R() * 6.28, ion: -1, pos: V() }));
  agu.forEach(a => a.pos.copy(a.p));
  const DIRS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)].map(d => d.applyEuler(new THREE.Euler(.5, .7, .2)));
  const q1 = new THREE.Quaternion(), UNO = V(1, 1, 1), GRANDE = V(1.3, 1.3, 1.3), m4 = new THREE.Matrix4(), d1 = V(), d2 = V(), Y = V(0, 1, 0), H1 = HL[0].clone().normalize();
  const triP = Array.from({ length: NT }, (_, i) => ({ y: .95 + (i % 4) * .36 + (R() - .5) * .15, x: -2.6 + Math.floor(i / 4) * 1.35 + (R() - .5) * .4, z: (R() - .5) * 1.6, g: (i % 2) * .25, f: R() * 6 }));
  let fAbierta = 0, tMol = 0;
  const posNa = V(), posCl = V(), posAg = V();

  function moverMol(dt, t) {
    tMol += dt; const calor = .45 + val.T / 90, s = val.soluto, f = M_.gramos > 0 ? M_.disuelto / M_.gramos : 0, hay = M_.gramos > 0;
    fAbierta += (f - fAbierta) * (1 - Math.exp(-dt * 1.3));
    const satur = medidas(M_, val.T).saturada;
    // ——— solutos ———
    const centros = []; // {p, carga: +1 Na, -1 Cl, 0 molécula polar}
    let nNa = 0, nCl = 0, nS = 0;
    if (s === 'sal') {
      const fuera = hay ? Math.round(fAbierta * red.length) : 0, sigue = hay ? red.length - fuera : 0;
      for (let i = fuera; i < fuera + sigue; i++) { const r = red[i], tiembla = .012 * calor; d1.copy(r.c).add(d2.set(Math.sin(t * 17 + i), Math.sin(t * 19 + i * 2), Math.sin(t * 13 + i * 3)).multiplyScalar(tiembla));
        // en la disolución saturada hay ida y vuelta: algunos iones se sueltan y regresan
        if (satur && i < fuera + 4) d1.addScaledVector(d2.set(.7, .55 - (i % 2) * .2, .5), Math.max(0, Math.sin(t * .9 + i * 1.6)) * .9);
        const im = r.na ? naM : clM, n = r.na ? nNa++ : nCl++; im.setMatrixAt(n, m4.makeScale(...(r.na ? [.27, .27, .27] : [.42, .42, .42])).setPosition(d1)); }
      const nl = Math.min(12, fuera);
      for (let i = 0; i < nl; i++) { const l = libres[i], na = i % 2 === 0; l.k = Math.min(1, l.k + dt * .45); d1.copy(l.s).add(d2.set(Math.sin(t * .31 * calor + l.f), Math.sin(t * .27 * calor + l.f * 2), Math.sin(t * .23 * calor + l.f * 3)).multiplyScalar(.45)); d2.copy(red[Math.min(i, red.length - 1)].c); l.p.lerpVectors(d2, d1, suave(0, 1, l.k)); const im = na ? naM : clM, n = na ? nNa++ : nCl++; im.setMatrixAt(n, m4.makeScale(...(na ? [.27, .27, .27] : [.42, .42, .42])).setPosition(l.p)); centros.push({ p: l.p, carga: na ? 1 : -1, k: l.k }); }
      for (let i = nl; i < libres.length; i++) libres[i].k = 0;
      // iones de la cara del cristal que ya atraen agua
      for (let i = fuera; i < Math.min(fuera + 6, fuera + sigue); i++) centros.push({ p: red[i].c, carga: red[i].na ? 1 : -1, k: 1, cara: true });
    } else if (s === 'azucar') {
      const fuera = hay ? Math.round(fAbierta * redS.length) : 0, total = hay ? redS.length : 0, nl = Math.min(6, fuera);
      for (let i = 0; i < nl; i++) { const l = libres[[0, 1, 2, 3, 6, 7][i]]; l.k = Math.min(1, l.k + dt * .35); d1.copy(l.s).add(d2.set(Math.sin(t * .21 * calor + l.f), Math.sin(t * .19 * calor + l.f * 2), Math.sin(t * .17 * calor + l.f * 3)).multiplyScalar(.4)); d1.x += .2; l.p.lerpVectors(redS[i].c, d1, suave(0, 1, l.k)); q1.setFromEuler(new THREE.Euler(t * .2 + i, t * .25 * calor + i * 2, i)); sacM.setMatrixAt(nS++, m4.compose(l.p, q1, GRANDE)); centros.push({ p: l.p, carga: 0, k: l.k }); }
      for (let i = fuera; i < total; i++) { const r = redS[i]; q1.setFromEuler(new THREE.Euler(.25, r.giro, .08)); d1.copy(r.c); d1.x += Math.sin(t * 15 + i) * .008 * calor; if (satur && i < fuera + 2) d1.addScaledVector(d2.set(.6, .6, .5), Math.max(0, Math.sin(t * .8 + i * 2))); sacM.setMatrixAt(nS++, m4.compose(d1, q1, UNO)); }
      for (let i = 6; i < libres.length; i++) libres[i].k = 0;
    } else {
      const n = Math.min(NT, Math.ceil(M_.gramos / 10) * 4);
      for (let i = 0; i < n; i++) { const p = triP[i]; q1.setFromEuler(new THREE.Euler(Math.sin(t * .4 + p.f) * .2 + p.f, 0, p.g - .12 + Math.sin(t * .3 + p.f) * .08)); d1.set(p.x + Math.sin(t * .2 + p.f) * .12, p.y + Math.sin(t * .35 + p.f) * .07, p.z); triM.setMatrixAt(i, m4.compose(d1, q1, UNO)); }
      triM.count = n; triM.instanceMatrix.needsUpdate = true;
    }
    if (s !== 'aceite') triM.count = 0;
    naM.count = nNa; clM.count = nCl; sacM.count = nS; for (const m of [naM, clM, sacM]) m.instanceMatrix.needsUpdate = true; for (const m of [naM, clM, sacM, triM, mAgua]) m.boundingSphere = null; // para que se puedan tocar

    // ——— capas de hidratación: cada partícula toma las moléculas de agua que la rodean ———
    agu.forEach(a => a.ion = -1);
    let w = 0;
    centros.forEach((c, ci) => {
      const n = c.cara ? 1 : c.carga === 0 ? 3 : c.carga > 0 ? 6 : 5;
      for (let j = 0; j < n && w < NW; j++, w++) {
        const a = agu[w]; a.ion = ci;
        if (c.cara) { d1.copy(c.p).sub(d2.set(-2.6, -.5, 0)).normalize(); a.pos.copy(c.p).addScaledVector(d1, (c.carga > 0 ? .66 : .9) + .08 * Math.sin(t * 2 + j + ci)); }
        else if (c.carga === 0) { d1.copy(DIRS[j % 6]).applyAxisAngle(Y, ci + j * .3 + t * .15); d1.x *= 1.75; if (j === 9) d1.set(0, -1, .4).normalize(); a.pos.copy(c.p).addScaledVector(d1, 1.4); }
        else { d1.copy(DIRS[j % 6]).applyAxisAngle(Y, ci * 1.3 + t * .18); a.pos.copy(c.p).addScaledVector(d1, c.carga > 0 ? .64 : .88); }
        a.p.lerp(a.pos, 1 - Math.exp(-dt * 3.2));
        d1.copy(c.p).sub(a.p).normalize();
        // Na⁺ atrae el oxígeno (los H quedan hacia fuera); Cl⁻ atrae un hidrógeno
        if (c.carga > 0) q1.setFromUnitVectors(Y, d1.negate()); else if (c.carga < 0) q1.setFromUnitVectors(H1, d1); else q1.setFromUnitVectors(Y, d1.applyAxisAngle(Y, 1.3));
        a.q.slerp(q1, 1 - Math.exp(-dt * 3));
      }
    });
    // ——— agua libre ———
    for (let i = w; i < NW; i++) {
      const a = agu[i]; a.p.x += Math.sin(tMol * .8 * calor + a.f) * dt * .28 * calor; a.p.y += Math.sin(tMol * .7 * calor + a.f2) * dt * .28 * calor; a.p.z += Math.sin(tMol * .6 * calor + a.f * 2) * dt * .2;
      if (val.agitar) { a.p.x += dt * (-a.p.y) * .25; a.p.y += dt * a.p.x * .12; }
      if (Math.abs(a.p.x) > 6) a.p.x -= Math.sign(a.p.x) * 11.8; if (Math.abs(a.p.y) > 3.8) a.p.y -= Math.sign(a.p.y) * 7.4; a.p.z = lim(a.p.z, -3, 2);
      // no atraviesan el cristal, las moléculas disueltas ni el aceite
      const fuera = (cx, cy, cz, r) => { d1.set(a.p.x - cx, a.p.y - cy, a.p.z - cz); const L = d1.length(); if (L < r) a.p.addScaledVector(d1, (r - L) / Math.max(L, .01) * Math.min(1, dt * 6)); };
      if (s === 'sal' && hay && fAbierta < .97) fuera(-2.6, -.5, 0, 2.1 * Math.cbrt(1 - fAbierta) + .25);
      if (s === 'azucar' && hay && fAbierta < .97) fuera(-2.9, -.9, 0, 2.3 * Math.cbrt(1 - fAbierta) + .3);
      for (const c of centros) if (!c.cara) fuera(c.p.x, c.p.y, c.p.z, c.carga === 0 ? 1.85 : 1.25);
      if (s === 'aceite' && hay) { const lim_ = .45 - Math.min(.3, M_.gramos * .006); if (a.p.y > lim_ && Math.abs(a.p.x + .4) < 3.9 && a.p.z > -2) a.p.y += (lim_ - a.p.y) * Math.min(1, dt * 5); }
      q1.setFromEuler(new THREE.Euler(dt * calor * Math.sin(a.f), dt * calor * Math.cos(a.f2), dt * calor * .6)); a.q.multiply(q1);
    }
    // las que rodean a una partícula disuelta se ven claras; el resto del agua, atenuada
    agu.forEach((a, i) => { mAgua.setMatrixAt(i, m4.compose(a.p, a.q, UNO)); brilloAg[i] = mez(brilloAg[i], a.ion < 0 ? .34 : centros[a.ion].carga ? .92 : .52, 1 - Math.exp(-dt * 4)); mAgua.setColorAt(i, tonoAg.setScalar(brilloAg[i])); }); mAgua.instanceMatrix.needsUpdate = mAgua.instanceColor.needsUpdate = true;
    // rótulos dentro de la vista
    const na = centros.find(c => c.carga > 0 && !c.cara), cl = centros.find(c => c.carga < 0 && !c.cara), sa = centros.find(c => c.carga === 0);
    const na2 = na ?? (s === 'sal' && hay ? { p: red.find((r, i) => r.na && i >= Math.round(fAbierta * 64))?.c } : null), cl2 = cl ?? (s === 'sal' && hay ? { p: red.find((r, i) => !r.na && i >= Math.round(fAbierta * 64))?.c } : null);
    eNa.visible = !!na2?.p; eCl.visible = !!cl2?.p; if (eNa.visible) { eNa.position.copy(na2.p).y += .95; posNa.copy(na2.p); } if (eCl.visible) { eCl.position.copy(cl2.p).y -= 1.15; posCl.copy(cl2.p); }
    eSac.visible = !!sa; if (sa) eSac.position.copy(sa.p).y += 1.35; eAc.visible = s === 'aceite' && hay; eAc.position.set(.4, 2.75, 1);
    const libre = agu[NW - 1]; posAg.copy(libre.p); eAg.visible = true; posAg.set(2.4, -1.4, 1.2); let mejor = 1e9; for (let i = w; i < NW; i++) { const d = agu[i].p.distanceToSquared(d1.set(3.6, -2.2, 1.3)); if (d < mejor) { mejor = d; posAg.copy(agu[i].p); } } eAg.position.copy(posAg).y += .62;
  }

  // ——— Estado y acciones ———
  let vistaMol = false, avisoMol = false, avisoBomb = false, satAntes = false, tAcum = 0;
  const actual = () => medidas(M_, val.T);
  const vaciar = () => { M_.gramos = M_.disuelto = 0; nCris = 0; cs.forEach(c => c.y = -9); gA.forEach(g => g.viva = false); grosor = 0; fAbierta = 0; emulsion = 0; libres.forEach(l => l.k = 0); satAntes = false; };
  function echar() {
    const n = agregar(M_, 10);
    if (!n) { audio.efecto('error'); avisar(`Ya hay ${TOPE[val.soluto]} g en el vaso: no cabe más. Toca «Vaciar».`); return; }
    tC = 0; audio.efecto(val.soluto === 'aceite' ? 'burbuja' : 'clic');
  }
  const camaras = {
    inicio: { pos: [.5, 4.3, 10.4], mira: [.1, 1.8, 0], fov: 39, ampMax: 1.7 },
    vaso: { pos: [.9, 3.3, 6.4], mira: [0, 1.6, 0], fov: 40 },
    molecular: { pos: [XM, .8, 11], mira: [XM, 0, 0], fov: 45, ampMax: 1.5 },
    bombillo: { pos: [3.2, 3.2, 7], mira: [1.75, 1.6, 0], fov: 40 }
  };
  const puntoMol = (p, q) => () => vistaMol ? [XM + p.x, p.y + q, p.z] : null;
  const pi = (normal, molecular) => () => { if (vistaMol) return molecular ? [XM + molecular.x, molecular.y, molecular.z] : [XM, -999, 0]; return normal(); };
  const cCristal = V(-2.6, -.5, 1.1);

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'cristal', n: 'Cristales', p: pi(() => M_.gramos - M_.disuelto > .1 && val.soluto !== 'aceite' ? [-.45, BASE + .2, .9] : [-2.85, 1.2, 1.1], cCristal), cam: 'vaso' },
      { id: 'agua', n: 'Agua', p: pi(() => [-.95, BASE + hA - .15, .75], posAg), cam: 'molecular' },
      { id: 'ion', n: 'Partículas disueltas', p: pi(() => [.85, BASE + .75, 1], posNa), cam: 'molecular' },
      { id: 'electrodos', n: 'Electrodos y bombillo', p: pi(() => [bx + .35, 1.95, bz], null), cam: 'bombillo' }],
    controles: [{ id: 'soluto', t: 'o', n: 'Qué echas', op: [['sal', 'Sal'], ['azucar', 'Azúcar'], ['aceite', 'Aceite']] }, { id: 'agregar', t: 'b', n: '+10 g', pri: 1 }, { id: 'vaciar', t: 'b', n: 'Vaciar' }, { id: 'T', t: 'r', n: 'Temperatura del agua', min: 0, max: 100, paso: 1, u: '°C', d: 0 }, { id: 'agitar', t: 's', n: 'Agitar' }, { id: 'electrodos', t: 's', n: 'Meter los electrodos' }],
    poner(k, v) {
      if (k === 'agregar') { echar(); return true; }
      if (k === 'vaciar') { vaciar(); audio.efecto('burbuja'); return true; }
      if (k === 'soluto') { if (v === val.soluto || !SOLUTOS[v]) return; val.soluto = v; vaciar(); M_.soluto = v; vestirSoluto(); audio.efecto('toque'); return true; }
      if (k === 'T') { val.T = lim(+v, 0, 100); return; }
      if (k === 'agitar') { val.agitar = !!v; audio.efecto('clic'); return true; }
      if (k === 'electrodos') {
        val.electrodos = !!v; audio.efecto('clic');
        if (v && !avisoBomb) { avisoBomb = true; avisar('El bombillo solo enciende si en el agua hay iones libres que lleven la carga. El agua pura casi no conduce.', 7); }
        return true;
      }
    },
    estado: () => { const m = actual(); return { ...val, gramos: M_.gramos, disuelto: m.disuelto, sinDisolver: m.sinDisolver, saturada: m.saturada, molaridad: m.molaridad, conduce: m.conduce }; },
    lecturas() {
      const m = actual(), S = SOLUTOS[val.soluto], Cs = solubilidad(val.soluto, val.T), aceite = val.soluto === 'aceite';
      return [['En 100 mL de agua', M_.gramos ? `${fmt(M_.gramos, 0)} g de ${S.n.toLowerCase()}` : 'solo agua'],
        ['Disuelto · sin disolver', `${fmt(m.disuelto, 1)} g · ${fmt(m.sinDisolver, 1)} g`],
        ['Solubilidad a esta temperatura', aceite ? '≈ 0 g: es apolar' : fmt(Cs, 1) + ' g por 100 mL'],
        ['Molaridad (aprox.)', aceite ? '0 mol/L' : fmt(m.molaridad, 2) + ' mol/L'],
        ['Disolución', m.saturada ? 'saturada: ya no cabe más' : aceite && M_.gramos ? 'no se forma: flota' : m.sinDisolver > .05 ? 'disolviendo…' : M_.gramos ? 'sin saturar' : 'agua pura'],
        ['Corriente eléctrica', !val.electrodos ? 'mete los electrodos' : m.conduce ? `conduce · bombillo ${Math.round(brillo(M_, val.T) * 100)} %` : 'no conduce']];
    },
    grafica: {
      titulo: 'Solubilidad: gramos en 100 mL según la temperatura', leyenda: [['Sal', '#8fd8ff'], ['Azúcar', '#ffc46a'], ['Tu vaso', '#ffffff']],
      dibujar(g, w, h) {
        const MAX = val.soluto === 'azucar' || M_.gramos > 110 ? 500 : 110, X = T => 26 + T / 100 * (w - 32), Yg = v => h - 14 - Math.min(v, MAX) / MAX * (h - 20);
        g.strokeStyle = 'rgba(160,190,255,.2)'; g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1;
        for (let k = 0; k <= 2; k++) { const v = Math.round(MAX * k / 2); g.beginPath(); g.moveTo(26, Yg(v)); g.lineTo(w - 4, Yg(v)); g.stroke(); g.fillText(v, 2, Yg(v) + 3); } for (let T = 0; T <= 100; T += 25) g.fillText(T + '°', X(T) - 6, h - 2);
        for (const [s, c] of [['sal', '#8fd8ff'], ['azucar', '#ffc46a']]) { g.strokeStyle = c; g.globalAlpha = s === val.soluto ? 1 : .4; g.lineWidth = 2.2; g.beginPath(); for (let T = 0; T <= 100; T += 2) g.lineTo(X(T), Yg(solubilidad(s, T))); g.stroke(); } g.globalAlpha = 1;
        if (val.soluto !== 'aceite') { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(val.T), Yg(M_.disuelto), 4, 0, 7); g.fill(); if (M_.gramos - M_.disuelto > .1) { g.strokeStyle = '#fff'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(val.T), Yg(M_.disuelto)); g.lineTo(X(val.T), Yg(M_.gramos)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(val.T), Yg(M_.gramos), 3.5, 0, 7); g.stroke(); } }
      }
    },
    alIr(k) {
      vistaMol = k === 'molecular';
      // en la vista de partículas todo nítido y sin deslumbrar
      esc.dof.uniforms.uAp.value = vistaMol ? 0 : .33; esc.bloom.strength = vistaMol ? .05 : .3; esc.fin.uniforms.uExp.value = vistaMol ? .72 : 1; esc.fin.uniforms.uVin.value = vistaMol ? .4 : .6;
      if (vistaMol && !avisoMol) { avisoMol = true; avisar('Vista ampliada cientos de millones de veces y muy lenta. Los colores son un código: oxígeno rojo, hidrógeno blanco, Na⁺ violeta, Cl⁻ verde.', 9); }
    },
    foco: () => esc.orb.d,
    sobre(ray) { return !vistaMol && !!ray.intersectObjects([zFrasco, gancho, zBomb, vf])[0]; },
    tocar(ray) {
      if (vistaMol) {
        const h = ray.intersectObjects([naM, clM, sacM, triM], false)[0] ?? ray.intersectObject(mAgua)[0]; if (!h) return;
        audio.efecto('toque'); return h.object === mAgua ? 'agua' : 'ion';
      }
      const h = ray.intersectObjects([zFrasco, gancho, zBomb, cris, vf])[0]; if (!h) return;
      audio.efecto('toque');
      if (h.object === zFrasco) { echar(); refrescar(); return 'cristal'; }
      if (h.object === cris) return 'cristal';
      return h.object === vf ? 'agua' : 'electrodos';
    },
    tick(dt, t) {
      mot.userData.u.t.value = t;
      const antes = M_.disuelto; paso(M_, dt, val); const m = actual(), bajando = M_.disuelto < antes - 1e-4;
      if (m.saturada && !satAntes && M_.gramos > 0) { audio.efecto('toque'); avisar('Disolución saturada: el agua ya no puede con más a esta temperatura. Lo que sobra queda en el fondo.', 6); }
      satAntes = m.saturada;
      mol.visible = esc.camara.position.x > XM / 2; if (mol.visible) moverMol(dt, t);
      // nivel y remolino
      hA = mez(hA, altura(M_.disuelto) + (val.soluto === 'aceite' ? 0 : 0), 1 - Math.exp(-dt * 3)); remolino = mez(remolino, val.agitar ? 1 : 0, 1 - Math.exp(-dt * 2));
      if (remolino > .004 || Math.abs(hA - hPint) > .002 || rPint > .004) { formar(t); hPint = hA; rPint = remolino; }
      menisco.position.y = BASE + hA + .09 * remolino; imanG.rotation.y -= dt * 16 * remolino;
      placaM.emissive.setRGB(suave(45, 100, val.T) * .5, suave(60, 100, val.T) * .08, 0);
      col.scale.y = .45 + val.T * .028;
      tAcum -= dt; if (tAcum <= 0) { tAcum = .25; const { g, c } = lcdT.userData; g.fillStyle = '#0a140f'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#8dffb8'; g.font = '700 56px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(val.T)} °C${val.agitar ? '  ↻' : ''}`, c.width / 2, c.height / 2 + 2); lcdT.needsUpdate = true; }

      // ——— cuchara ———
      tC += dt; const ida = suave(0, .55, tC), vuelta = suave(1.5, 2.2, tC), k = ida * (1 - vuelta);
      cuchara.position.lerpVectors(REPOSO, SOBRE, k); cuchara.position.y += Math.sin(k * Math.PI) * 1.2; const vierte = suave(.5, .8, tC) * (1 - suave(1.3, 1.55, tC));
      cuchara.rotation.set(0, mez(.5, 0, k), -vierte * 1.1); cuchara.visible = true; carga.visible = val.soluto !== 'aceite' && tC < 1.1 && tC > 0;
      chorro.visible = val.soluto === 'aceite' && tC > .6 && tC < 1.4; if (chorro.visible) { chorro.position.copy(SOBRE).x += .22; chorro.scale.y = SOBRE.y - (BASE + hA); }

      // ——— cristales ———
      const meta = val.soluto === 'aceite' ? 0 : Math.min(NMAX, Math.ceil(m.sinDisolver * PORG[val.soluto] - .05));
      if (meta > nCris) {
        const nuevos = meta - nCris, caen = !bajando && tC < 1.5;
        for (let i = nCris; i < meta; i++) { const c = cs[i]; if (caen) { const u = (i - nCris) / nuevos; Object.assign(c, { x: SOBRE.x + .3 + (R() - .5) * .3, y: SOBRE.y - .1, z: SOBRE.z + (R() - .5) * .3, v: 0, cayendo: true, espera: Math.max(0, .65 - tC) + u * .55 }); } else { destino(i, meta, d1); Object.assign(c, { x: d1.x, y: d1.y, z: d1.z, v: 0, cayendo: false, espera: 0 }); } }
        nCris = meta;
      } else nCris = meta;
      for (let i = 0; i < nCris; i++) {
        const c = cs[i]; let e = c.e * (i > nCris - 12 ? .4 + .6 * (nCris - i) / 12 : 1);
        destino(i, nCris, d1);
        if (val.agitar && !c.cayendo) { const l = lugares[i], a = l.a + t * (3.2 - l.r * 1.8) + c.f, rr = .2 + l.r * .85; d1.set(Math.cos(a) * rr, BASE + .12 + l.y * l.y * hA * .55 * (.5 + .5 * Math.sin(t * 1.7 + c.f)), Math.sin(a) * rr); c.rx += dt * 3; c.rz += dt * 2; c.x = mez(c.x, d1.x, 1 - Math.exp(-dt * 9)); c.y = mez(c.y, d1.y, 1 - Math.exp(-dt * 4)); c.z = mez(c.z, d1.z, 1 - Math.exp(-dt * 9)); }
        else if (c.cayendo) {
          if (c.espera > 0) { c.espera -= dt; e = 0; }
          else { const enAgua = c.y < BASE + hA; c.v = enAgua ? mez(c.v, .85 + c.e * .5, 1 - Math.exp(-dt * 8)) : c.v + 8 * dt; c.y -= c.v * dt; c.rx += dt * 4; c.rz += dt * 3; const q = enAgua ? 1 - Math.exp(-dt * 2.2) : 1 - Math.exp(-dt * .5); c.x = mez(c.x, d1.x, q); c.z = mez(c.z, d1.z, q); if (c.y <= d1.y) { c.y = d1.y; c.cayendo = false; } }
        } else { const q = 1 - Math.exp(-dt * 5); c.x = mez(c.x, d1.x, q); c.y = mez(c.y, d1.y, q); c.z = mez(c.z, d1.z, q); }
        cris.setMatrixAt(i, matriz(c.x, c.y, c.z, c.rx, c.ry, c.rz, e));
      }
      cris.count = nCris; cris.instanceMatrix.needsUpdate = true; cris.boundingSphere = null;

      // ——— aceite ———
      const g = val.soluto === 'aceite' ? M_.gramos : 0, ngot = Math.min(NG, Math.round(g * 2.6));
      emulsion = mez(emulsion, val.agitar && g ? 1 : 0, 1 - Math.exp(-dt * (val.agitar ? 1.6 : .7)));
      grosor = mez(grosor, g * .017 * (1 - emulsion * .85), 1 - Math.exp(-dt * (tC < 1.6 ? .9 : 2)));
      capa.visible = grosor > .005; capa.position.y = BASE + hA - .005; capa.scale.y = Math.max(.001, grosor); menisco.position.y += capa.visible ? grosor : 0;
      let na = 0;
      for (let i = 0; i < NG; i++) {
        const o = gA[i];
        if (i >= ngot) { o.viva = false; continue; }
        if (!o.viva) { o.viva = true; o.y = BASE + hA - .1 - o.p * .7; o.v = 0; }
        const arriba = BASE + hA - .06 * o.s, abajo = BASE + .2 + o.p * (hA - .35);
        const sumergida = emulsion * (.35 + .65 * o.p) > .12 || o.y < arriba - .06;
        o.y = mez(o.y, mez(arriba, abajo, emulsion), 1 - Math.exp(-dt * (emulsion > .2 ? 2.5 : .55 + o.s * .5)));
        const a = o.a + (val.agitar ? t * (2.6 - o.r) : Math.sin(t * .2 + o.p * 6) * .1), x = Math.cos(a) * o.r, z = Math.sin(a) * o.r;
        if (sumergida || i % 6 === 0) gotasA.setMatrixAt(na++, matriz(x, o.y + Math.sin(t * 2 + o.p * 9) * .01, z, 0, 0, 0, o.s, o.s * (sumergida ? 1 : .55), o.s));
      }
      gotasA.count = na; gotasA.instanceMatrix.needsUpdate = true; gotasA.boundingSphere = null;

      // ——— electrodos y bombillo ———
      porta.position.y = mez(porta.position.y, val.electrodos ? 0 : .9, 1 - Math.exp(-dt * 5)); const dentro = porta.position.y < .08;
      tubos[0].visible = tubos[1].visible = dentro;
      const b = val.electrodos && dentro ? brillo(M_, val.T) : 0; filM.emissiveIntensity = mez(filM.emissiveIntensity, b * 14, 1 - Math.exp(-dt * 6)); const bb = filM.emissiveIntensity / 14; halo.material.opacity = bb * .75; halo.scale.setScalar(.9 + bb * 1.8); luzB.intensity = bb * 9;
      let nb = 0; if (b > 0) for (const q of bs) { q.u = (q.u + dt * q.k * .8) % 1; if (nb >= Math.round(20 + b * 70)) break; const y = BASE + .5 + q.u * (hA - .52); burb.setMatrixAt(nb++, matriz(porta.position.x + q.s * .3 + Math.cos(q.a + q.u * 7) * q.r, y, porta.position.z + Math.sin(q.a + q.u * 5) * q.r, 0, 0, 0, .4 + q.u * .9)); }
      burb.count = nb; burb.instanceMatrix.needsUpdate = true; burb.boundingSphere = null;
      // ——— vapor ———
      const vv = suave(50, 98, val.T); vapor.visible = vv > .01; if (vapor.visible) for (const q of vp) { q.u = (q.u + dt * .22) % 1; q.s.position.set(q.x * 1.6 + Math.sin(q.u * 6 + q.x * 9) * .2, BASE + hA + q.u * 2.6, q.z * 1.6); q.s.scale.setScalar(.35 + q.u * 1.1); q.s.material.opacity = vv * .16 * Math.sin(q.u * Math.PI); }
    }
  };
}
