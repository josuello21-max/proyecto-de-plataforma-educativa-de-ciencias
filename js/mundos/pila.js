// La pila: celda de Daniell (con su gemela en serie), la pila de limón y un clavo que se oxida.
import { azar, fbm, lim, mez, fmt, lienzo, matriz, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { METALES, LIMITE, V_CELDA_LED, nueva, medidas, avanzar, fijarTiempo, renovar, circula, corriente } from '../modelos/pila.js';

const ASPECTO = { // metal de los electrodos, color del ion dibujado y color de la solución
  Mg: { metal: [0xeef0e8, .75, .42], ion: 0xc9ffb8, sol: [0xd5ecf2, .13], sal: 'MgSO₄' },
  Zn: { metal: [0xc2cfde, .72, .38], ion: 0xd4def2, sol: [0xd5ecf2, .13], sal: 'ZnSO₄' },
  Fe: { metal: [0x777b82, .8, .5], ion: 0x66e28c, sol: [0x86d79a, .28], sal: 'FeSO₄' },
  Cu: { metal: [0xf08c52, .92, .3], ion: 0x52c4ff, sol: [0x1784ee, .46], sal: 'CuSO₄' },
  Ag: { metal: [0xeeebe2, 1, .16], ion: 0xffffff, sol: [0xdde6ec, .13], sal: 'AgNO₃' }
};
const OP = ['Mg', 'Zn', 'Fe', 'Cu', 'Ag'], RV = 1.12, NIVEL = 1.95, XE = 2.25, CMAX = 220; // CMAX: carga de referencia (C) para el dibujo

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L } = laboratorio(esc, escena); L.intensity = 2.9; escena.environmentIntensity = .72; esc.dof.uniforms.uAp.value = .28; esc.bloom.strength = .38; esc.bloom.threshold = 1;
  const p = nueva(); // los valores de los controles son el propio estado del modelo
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra && !mat.transparent; m.receiveShadow = !mat.transparent; padre.add(m); return m; };
  const grupo = (padre = escena, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const oculto = (w, h, d, x, y, z, id, padre) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); tocables.push(m); return m; };
  const tocables = [];
  const tarjeta = (w, h, ancho, alto, { luz = false } = {}) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), luz ? new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: .7, transparent: true, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 })); let antes = ''; return { m, pintar(clave, f) { if (clave === antes) return; antes = clave; const g = t.userData.g; g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; } }; };
  const texto = (g, s, x, y, px, color, peso = 700, max) => { g.fillStyle = color; g.font = `${peso} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  const ficha = (g, w, h, franja) => { g.fillStyle = '#f3eddd'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 24); g.fill(); g.fillStyle = franja; g.fillRect(4, 4, 20, h - 8); };

  const acero = std({ color: 0xc9ced4, metalness: 1, roughness: .26 }), negro = std({ color: 0x17181b, roughness: .45, clearcoat: .4 }), laton = std({ color: 0xcaa24c, metalness: 1, roughness: .28 }), blanco = std({ color: 0xeae6da, roughness: .35, clearcoat: .7 });
  const madera = detallar(new THREE.MeshStandardMaterial({ color: 0xa36d38, roughness: .42 }), { escala: 2, estirar: [.6, 3, 4], color2: 0x5a3416, contraste: 1.6, relieve: .02 });
  const goma = c => std({ color: c, roughness: .34, clearcoat: .6 }), roja = goma(0xa51d15), azulG = goma(0x17191f), verde = goma(0x1d6a48);
  const metal = Object.fromEntries(OP.map(k => { const [c, m, r] = ASPECTO[k].metal; return [k, detallar(new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: 1.5 }), { escala: 3.5, estirar: [2, 1, 2], relieve: .012, color2: new THREE.Color(c).multiplyScalar(.72).getHex(), contraste: .9 })]; }));
  const cobreN = std({ color: 0xffa050, metalness: .6, roughness: .42, emissive: 0x8a3000, emissiveIntensity: .75 }), plataN = std({ color: 0xf2f0ea, metalness: .9, roughness: .45 });

  const cable = (padre, puntos, mat, r = .045) => { const c = new THREE.CatmullRomCurve3(puntos.map(q => V(...q)), false, 'centripetal'); pon(new THREE.TubeGeometry(c, 90, r, 10), mat, 0, 0, 0, padre); for (const u of [0, 1]) pon(new THREE.SphereGeometry(r * 1.6, 12, 8), laton, ...c.getPoint(u).toArray(), padre); return c; };
  const pinza = (padre, x, y, z, mat) => { const g = grupo(padre, x, y, z); pon(new THREE.CylinderGeometry(.09, .09, .34, 16), mat, 0, .17, 0, g); pon(new THREE.BoxGeometry(.28, .12, .26), acero, 0, -.02, 0, g); pon(new THREE.SphereGeometry(.075, 16, 10), laton, 0, .38, 0, g); return g; };

  // ═════════ LED e interruptor sobre un puente de madera (los comparten la pila y el limón) ═════════
  const tablero = grupo(escena, 0, 0, -1.15);
  pon(new THREE.CylinderGeometry(.55, .62, .16, 40), madera, 0, .08, 0, tablero); pon(new THREE.CylinderGeometry(.085, .085, 3.5, 20), acero, 0, 1.85, 0, tablero);
  pon(new THREE.BoxGeometry(2.5, .17, .62), madera, .1, 3.62, 0, tablero);
  const ledG = grupo(tablero, -.55, 3.72, 0);
  pon(torno([[0, 0], [.3, 0], [.3, .07], [.24, .08], [0, .08]], 32), negro, 0, 0, 0, ledG);
  const ledM = std({ color: 0xb31a10, roughness: .12, clearcoat: 1, emissive: 0xff2a10, emissiveIntensity: .02, transparent: true, opacity: .9 });
  const domo = pon(torno([[.24, .08], [.22, .14], [.22, .4], [.19, .53], [.11, .61], [0, .64]], 40), ledM, 0, 0, 0, ledG);
  pon(new THREE.BoxGeometry(.05, .24, .09), acero, -.06, .22, 0, ledG, false); pon(new THREE.BoxGeometry(.11, .1, .09), acero, .05, .33, 0, ledG, false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xff5030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); halo.position.set(0, .36, 0); ledG.add(halo);
  const luzLed = new THREE.PointLight(0xff3818, 0, 6, 1.6); luzLed.position.set(-.55, 4.2, -.7); escena.add(luzLed);
  pon(new THREE.BoxGeometry(.8, .09, .36), blanco, .72, 3.75, 0, tablero);
  for (const x of [.44, 1.0]) pon(new THREE.BoxGeometry(.11, .17, .17), laton, x, 3.86, 0, tablero);
  const palanca = grupo(tablero, .44, 3.94, 0); pon(new THREE.BoxGeometry(.6, .05, .08), laton, .3, 0, 0, palanca); pon(new THREE.CapsuleGeometry(.07, .18, 6, 16), roja, .64, .03, 0, palanca).rotation.z = Math.PI / 2;
  oculto(1.0, .8, .7, .72, 3.95, 0, 'interruptor', tablero);
  const LED_A = [-.75, 3.76, -1.15], LED_B = [-.33, 3.76, -1.15], SW_A = [.44, 3.86, -1.15], SW_B = [1.04, 3.9, -1.15];
  const rotLed = tarjeta(384, 112, 1.25, .36); rotLed.m.position.set(-.55, 3.3, -.8); escena.add(rotLed.m);

  // ═════════ Voltímetro digital ═════════
  const volt = grupo(escena, 0, 0, 2.05);
  pon(new THREE.BoxGeometry(1.75, .9, .5), std({ color: 0xe0a61c, roughness: .38, clearcoat: .8 }), 0, .45, 0, volt); pon(new THREE.BoxGeometry(1.55, .72, .03), negro, 0, .47, .25, volt);
  const lcd = tarjeta(512, 224, 1.44, .63, { luz: true }); lcd.m.position.set(0, .47, .272); volt.add(lcd.m); volt.rotation.x = -.06;

  // ═════════ Electrones, iones y burbujas ═════════
  const esferas = (n, r, mat, orden = 0) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), mat, n); m.frustumCulled = false; m.renderOrder = orden; m.count = 0; escena.add(m); return m; };
  const elec = esferas(90, .075, new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 1.5, 2.6) }));
  const iones = esferas(260, .044, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .25, emissive: 0x333a44, emissiveIntensity: .7 })); const tono = new THREE.Color(); for (let i = 0; i < 260; i++) iones.setColorAt(i, tono);
  const burbujas = esferas(60, .04, std({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .7, emissive: 0x88aabb, emissiveIntensity: .6 }), 2);
  const azares = Array.from({ length: 260 }, () => ({ u: R(), a: R() * 6.283, r: Math.sqrt(R()), y: R(), k: .6 + R() * .8, f: R() * 6.28 }));

  // ═════════ Estación 1: la celda de Daniell y su gemela ═════════
  const gPila = grupo();
  function vaso(padre, x, z, esc_ = 1) {
    const g = grupo(padre, x, 0, z); g.scale.setScalar(esc_);
    const v = new THREE.Mesh(torno([[0, .01], [RV - .05, .01], [RV + .02, .07], [RV + .025, 2.56], [RV + .1, 2.65], [RV + .06, 2.68], [RV - .02, 2.6], [RV - .025, .09], [0, .05]], 72), vidrio(0xeaf8ff, .08)); v.renderOrder = 5; g.add(v);
    const m = std({ color: 0x1275e0, roughness: .06, clearcoat: 1, transparent: true, opacity: .5, depthWrite: false, emissive: 0x000000, envMapIntensity: 1.2 });
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(RV - .035, RV - .035, NIVEL - .05, 64), m); liq.position.y = .05 + (NIVEL - .05) / 2; liq.renderOrder = 3; g.add(liq);
    const men = new THREE.Mesh(new THREE.TorusGeometry(RV - .045, .016, 8, 72), std({ color: 0xcdefff, roughness: .05, transparent: true, opacity: .6 })); men.rotation.x = Math.PI / 2; men.position.y = NIVEL; men.renderOrder = 4; g.add(men);
    return { g, m };
  }
  // placa del electrodo: malla propia para poder adelgazarla o ensancharla
  function placa(padre, x, y = 1.8) {
    const geo = new THREE.BoxGeometry(.66, 2.75, .14, 14, 56, 3), base = geo.attributes.position.array.slice();
    const m = pon(geo, metal.Zn, x, y, .05, padre);
    m.userData.gastar = (k, cambia) => {
      const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) {
        let bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
        const yy = by + y, moja = lim((NIVEL - yy) / .12, 0, 1);
        if (cambia && moja > 0) { const n = fbm(bx * 5 + 3, by * 5, bz * 9, 3), q = k * moja; bx *= 1 - q * lim(.3 + n * .8, 0, .65); bz *= 1 - q * lim(.4 + n * .7, 0, .7); if (by < -1.2) by += q * lim(.15 + n, 0, .5) * .35; }
        P.setXYZ(i, bx, by, bz);
      }
      P.needsUpdate = true; geo.computeVertexNormals();
    };
    return m;
  }
  // depósito de metal nuevo sobre el cátodo: granos que van apareciendo
  function deposito(padre, x) {
    const N = 520, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 1), cobreN, N); im.castShadow = true; im.frustumCulled = false; padre.add(im);
    for (let i = 0; i < N; i++) { const cara = R(), yy = .45 + R() ** 1.15 * (NIVEL - .5); let bx, bz; if (cara < .7) { bx = (R() - .5) * .68; bz = (cara < .42 ? 1 : -1) * .085; } else { bx = (cara < .85 ? 1 : -1) * .34; bz = (R() - .5) * .16; } im.setMatrixAt(i, matriz(x + bx, yy, .05 + bz, R() * 6, R() * 6, R() * 6, .6 + R(), .6 + R() * 1.3, .5 + R() * .7)); }
    im.count = 0; return im;
  }
  const vA = vaso(gPila, -1.85, 0), vC = vaso(gPila, 1.85, 0);
  const eA = placa(gPila, -XE), eC = placa(gPila, XE), dep = deposito(gPila, XE);
  pinza(gPila, -XE, 3.22, .05, azulG); pinza(gPila, XE, 3.22, .05, roja);
  oculto(1, 2.9, .6, -XE, 1.9, .1, 'anodo', gPila); oculto(1, 2.9, .6, XE, 1.9, .1, 'catodo', gPila);
  const etA = tarjeta(512, 200, 1.5, .586), etC = tarjeta(512, 200, 1.5, .586);
  for (const [e, x] of [[etA, -1.85], [etC, 1.85]]) { e.m.position.set(x, .42, RV + .07); gPila.add(e.m); }
  // puente salino: tubo en U con gel de KNO₃ y tapones de algodón
  const puenteG = grupo(gPila, 0, 1.15, -.12);
  const curvaP = new THREE.CatmullRomCurve3([[-1.35, 0, 0], [-1.35, 1.3, 0], [-1.22, 1.85, 0], [-.7, 2.12, 0], [0, 2.18, 0], [.7, 2.12, 0], [1.22, 1.85, 0], [1.35, 1.3, 0], [1.35, 0, 0]].map(q => V(...q)), false, 'centripetal');
  const gel = new THREE.Mesh(new THREE.TubeGeometry(curvaP, 120, .13, 16), std({ color: 0xfff2cf, roughness: .35, transparent: true, opacity: .34, depthWrite: false, emissive: 0x6a5a30, emissiveIntensity: .25 })); gel.renderOrder = 4; puenteG.add(gel);
  const tuboP = new THREE.Mesh(new THREE.TubeGeometry(curvaP, 120, .175, 20), vidrio(0xffffff, .14)); tuboP.renderOrder = 6; puenteG.add(tuboP);
  for (const x of [-1.35, 1.35]) pon(new THREE.SphereGeometry(.16, 16, 10), detallar(new THREE.MeshStandardMaterial({ color: 0xf6f1e4, roughness: 1 }), { escala: 14, relieve: .06 }), x, .02, 0, puenteG);
  const zPuente = oculto(1.6, .55, .5, 0, 2.15, 0, 'puente', puenteG);
  const etP = tarjeta(384, 100, 1.15, .3); etP.pintar('p', (g, w, h) => { ficha(g, w, h, '#d9a21c'); texto(g, 'puente salino · KNO₃', w / 2 + 8, h / 2, 34, '#1b1a17'); }); etP.m.position.set(0, 1.86, .1); puenteG.add(etP.m);

  // celda gemela, atrás a la derecha
  const gem = grupo(gPila, 4.45, 0, -1.55); gem.scale.setScalar(.6);
  const gA_ = vaso(gem, -1.35, 0), gC_ = vaso(gem, 1.35, 0), g2a = placa(gem, -1.6), g2c = placa(gem, 1.6), dep2 = deposito(gem, 1.6);
  pinza(gem, -1.6, 3.22, .05, azulG); pinza(gem, 1.6, 3.22, .05, roja);
  const puente2 = grupo(gem, 0, 1.15, -.12); { const c = new THREE.CatmullRomCurve3([[-.85, 0, 0], [-.85, 1.5, 0], [-.5, 2.05, 0], [0, 2.15, 0], [.5, 2.05, 0], [.85, 1.5, 0], [.85, 0, 0]].map(q => V(...q)), false, 'centripetal'); const a = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .16, 12), std({ color: 0xfff2cf, roughness: .3, transparent: true, opacity: .6, depthWrite: false })); a.renderOrder = 4; puente2.add(a); }
  const etG = tarjeta(512, 128, 2.5, .625); etG.pintar('g', (g, w, h) => { ficha(g, w, h, '#2a7fd0'); texto(g, 'celda gemela, en serie', w / 2 + 8, h / 2, 44, '#1b1a17'); }); etG.m.position.set(0, .36, RV + .15); gem.add(etG.m);

  const enG = (x, y, z) => [4.45 + x * .6, y * .6, -1.55 + z * .6];
  const cA = cable(gPila, [[-XE, 3.62, .05], [-XE - .05, 4.25, -.2], [-1.7, 4.45, -.75], [-1.1, 4.1, -1.15], LED_A], azulG);
  const cM = cable(gPila, [LED_B, [-.05, 4.1, -1.15], [.2, 4.05, -1.15], SW_A], verde);
  const cB = cable(gPila, [SW_B, [1.9, 4.25, -1.3], [3.3, 3.55, -1.35], [5.05, 2.9, -1.5], enG(1.6, 3.62, .05)], verde);
  const cC = cable(gPila, [enG(-1.6, 3.62, .05), [3.4, 2.75, -1.5], [3.05, 3.5, -.9], [2.65, 4.05, -.35], [XE, 3.62, .05]], roja);
  // cables del voltímetro (mide una sola celda)
  cable(gPila, [[-XE, 3.5, .05], [-3.25, 3.3, .5], [-3.25, .7, 1.4], [-2.2, .07, 2.5], [-1.2, .1, 2.6], [-.5, .2, 2.33]], azulG, .025);
  cable(gPila, [[XE, 3.5, .05], [3.25, 3.3, .5], [3.25, .7, 1.4], [2.2, .07, 2.5], [1.2, .1, 2.6], [.5, .2, 2.33]], roja, .025);

  // ═════════ Estación 2: limones ═════════
  const gLimon = grupo();
  const cascara = detallar(std({ color: 0xf6cf1b, roughness: .38, clearcoat: .45, clearcoatRoughness: .3 }), { escala: 2.2, relieve: .035, color2: 0xe6a90c, contraste: 1.3, extra: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.36,.02),smoothstep(1.02,1.38,abs(vObj.x))*.8);diffuseColor.rgb*=.93+.14*vnoise(vObj*38.);' });
  function limon(x, z, giro) {
    const g = grupo(gLimon, x, .8, z); g.rotation.y = giro;
    const geo = new THREE.SphereGeometry(1, 80, 56), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), punta = Math.exp(-(1 - Math.abs(a)) * 13) * .19, n = fbm(a * 9, b * 9, c * 9, 3) * .018; P.setXYZ(i, a * 1.22 + Math.sign(a) * punta + a * n, b * .82 * (1 + n * 2), c * .82 * (1 + n * 2)); }
    geo.computeVertexNormals(); pon(geo, cascara, 0, 0, 0, g);
    return g;
  }
  const l1 = limon(-1.75, .35, .08), l2 = limon(1.75, .15, -.12);
  metal.Cu.envMapIntensity = 2.4;
  const moneda = (g, x) => { const m = grupo(g, x, .82, .05); const d = pon(new THREE.CylinderGeometry(.46, .46, .09, 48), metal.Cu, 0, 0, 0, m); d.rotation.x = Math.PI / 2; const aro = pon(new THREE.TorusGeometry(.4, .025, 8, 48), metal.Cu, 0, 0, .05, m); const a2 = pon(new THREE.TorusGeometry(.2, .018, 8, 32), metal.Cu, 0, 0, .05, m); return [d, aro, a2]; };
  const clavo = (g, x) => { const m = grupo(g, x, .35, .05); m.rotation.z = .12; const a = pon(new THREE.CylinderGeometry(.085, .085, 1.15, 20), metal.Zn, 0, .68, 0, m), b = pon(new THREE.CylinderGeometry(.24, .24, .09, 28), metal.Zn, 0, 1.3, 0, m), c = pon(new THREE.ConeGeometry(.085, .24, 20), metal.Zn, 0, -.01, 0, m); c.rotation.x = Math.PI; return [a, b, c]; };
  const clavos = [...clavo(l1, -.55), ...clavo(l2, -.55)], monedas = [...moneda(l1, .55), ...moneda(l2, .55)];
  // medio limón cortado, para ver el jugo que hace de electrolito
  { const g = grupo(gLimon, -4.15, 0, 1.25); g.rotation.y = .5;
    const pulpa = lienzo(512, 512, (c) => { c.fillStyle = '#f3c71a'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.fillStyle = '#fbf3cf'; c.beginPath(); c.arc(256, 256, 232, 0, 7); c.fill(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.fillStyle = '#f5d84a'; c.beginPath(); c.moveTo(256 + Math.cos(a + .35) * 30, 256 + Math.sin(a + .35) * 30); c.arc(256, 256, 214, a + .04, a + .66); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,250,215,.8)'; c.lineWidth = 3; for (let k = 0; k < 22; k++) { const aa = a + .1 + R() * .5, r0 = 60 + R() * 120; c.beginPath(); c.moveTo(256 + Math.cos(aa) * r0, 256 + Math.sin(aa) * r0); c.lineTo(256 + Math.cos(aa) * (r0 + 38), 256 + Math.sin(aa) * (r0 + 38)); c.stroke(); } } });
    const h = pon(new THREE.SphereGeometry(.78, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), cascara, 0, .76, 0, g); h.scale.y = .95;
    pon(new THREE.CircleGeometry(.78, 48), std({ map: pulpa, roughness: .22, clearcoat: 1 }), 0, .762, 0, g).rotation.x = -Math.PI / 2; }
  oculto(.8, 1.6, .7, -2.35, 1.9, .4, 'anodo', gLimon); oculto(1, 1.1, .6, -1.2, 1.7, .45, 'catodo', gLimon);
  const en1 = (x, y, z) => { l1.updateMatrixWorld(); return l1.localToWorld(V(x, y, z)).toArray(); }, en2 = (x, y, z) => { l2.updateMatrixWorld(); return l2.localToWorld(V(x, y, z)).toArray(); };
  const CLAVO1 = en1(-.71, 1.72, .05), MON1 = en1(.55, 1.28, .05), CLAVO2 = en2(-.71, 1.72, .05), MON2 = en2(.55, 1.28, .05);
  const lA = cable(gLimon, [CLAVO1, [-2.7, 2.7, .1], [-2.2, 3.9, -.7], [-1.2, 4.05, -1.15], LED_A], azulG);
  const lM = cable(gLimon, [LED_B, [-.05, 4.1, -1.15], [.2, 4.05, -1.15], SW_A], verde);
  const lB = cable(gLimon, [SW_B, [1.9, 4.1, -1.1], [2.75, 3.1, -.4], MON2], verde);
  const lC = cable(gLimon, [CLAVO2, [.9, 2.5, .5], [0, 2.15, .7], [-.7, 2.1, .65], MON1], roja);
  cable(gLimon, [CLAVO1, [-3, 2.2, .8], [-2.9, .3, 1.9], [-1.5, .07, 2.5], [-.5, .2, 2.33]], azulG, .025);
  cable(gLimon, [MON1, [-.35, 1.65, 1], [-.15, .9, 1.5], [.25, .25, 1.6], [1.05, .1, 2.05], [1.0, .2, 2.5], [.5, .2, 2.33]], roja, .025);
  const etL = tarjeta(640, 128, 2.9, .58); etL.m.position.set(2.55, .32, 2.2); etL.m.rotation.x = -.35; gLimon.add(etL.m);

  // ═════════ Estación 3: el clavo que se oxida ═════════
  const gOx = grupo(), ux = { uOx: { value: 0 }, uPint: { value: 0 }, uNiv: { value: 0 } };
  const NOX = 2.15, XO = 0, ZO = .2;
  const hierro = new THREE.MeshStandardMaterial({ color: 0xb6bdc6, metalness: .82, roughness: .36, envMapIntensity: 2.2 });
  hierro.onBeforeCompile = s => {
    Object.assign(s.uniforms, ux);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uOx,uPint,uNiv;${GLSL_RUIDO}
float herr(vec3 w){float cerca=exp(-pow((w.y-uNiv)*2.2,2.));float n=fbm(w*3.6)+cerca*.24+(w.y<uNiv?.07:-.24);float t=mix(.78,.22,uOx);return smoothstep(t-.04,t+.1,n)*step(.002,uOx)*(1.-uPint);}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;transformed+=normal*herr(vW)*(.012+.05*fbm(vW*14.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uOx,uPint,uNiv;${GLSL_RUIDO}
float herr(vec3 w){float cerca=exp(-pow((w.y-uNiv)*2.2,2.));float n=fbm(w*3.6)+cerca*.24+(w.y<uNiv?.07:-.24);float t=mix(.78,.22,uOx);return smoothstep(t-.04,t+.1,n)*step(.002,uOx)*(1.-uPint);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat hh=herr(vW);roughnessFactor=mix(mix(roughnessFactor,.95,hh),.18,uPint);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(mix(metalnessFactor,.05,hh),.15,uPint);')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 ox=mix(vec3(.17,.035,.008),vec3(.62,.2,.015),smoothstep(.3,.68,fbm(vW*11.)));ox=mix(ox,vec3(.8,.45,.06),smoothstep(.62,.8,fbm(vW*23.+4.))*.7);diffuseColor.rgb=mix(diffuseColor.rgb,ox,herr(vW));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.22,.12),uPint);');
  };
  hierro.customProgramCacheKey = () => 'clavo-oxido';
  function clavoGrande(padre, largo, r) {
    const g = grupo(padre);
    pon(torno([[0, 0], [r * .2, r * .5], [r, r * 3.2], [r, largo - .02], [r * 2.6, largo], [r * 2.7, largo + r * .8], [r * 2.4, largo + r], [0, largo + r * 1.05]], 40), hierro, 0, 0, 0, g);
    for (let k = 0; k < 7; k++) pon(new THREE.TorusGeometry(r * 1.005, r * .07, 8, 40), hierro, 0, largo - .25 - k * .07, 0, g).rotation.x = Math.PI / 2;
    return g;
  }
  const vasoO = grupo(gOx, XO, 0, ZO);
  { const v = new THREE.Mesh(torno([[0, .01], [1.5, .01], [1.58, .08], [1.58, 3.0], [1.66, 3.1], [1.61, 3.13], [1.53, 3.05], [1.53, .1], [0, .06]], 80), vidrio(0xeaf8ff, .07)); v.renderOrder = 5; vasoO.add(v); }
  const aguaO = std({ color: 0xbfe4f0, roughness: .05, clearcoat: 1, transparent: true, opacity: .16, depthWrite: false });
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, NOX - .07, 72), aguaO); a.position.y = .07 + (NOX - .07) / 2; a.renderOrder = 3; vasoO.add(a); const t = new THREE.Mesh(new THREE.TorusGeometry(1.51, .02, 8, 80), std({ color: 0xd8f4ff, roughness: .05, transparent: true, opacity: .75, emissive: 0x335566 })); t.rotation.x = Math.PI / 2; t.position.y = NOX; vasoO.add(t); }
  const cg = clavoGrande(vasoO, 3.45, .21); cg.position.set(-.42, .09, 0); cg.rotation.z = -.23;
  oculto(.9, 3.6, .9, 0, 1.9, 0, 'clavo', vasoO);
  const NH = 420, hojuelas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0), std({ color: 0xa84a12, roughness: .95, flatShading: true }), NH); hojuelas.frustumCulled = false; vasoO.add(hojuelas);
  for (let i = 0; i < NH; i++) { const a = R() * 6.28, r = R() ** .8 * 1.35; hojuelas.setMatrixAt(i, matriz(-.3 + Math.cos(a) * r * .9, .1 + R() * .07 * (1 - r / 1.4), Math.sin(a) * r * .9, R() * 6, R() * 6, R() * 6, .5 + R() * 1.2, .35, .5 + R() * 1.2)); }
  const NS = 240, granos = new THREE.InstancedMesh(new THREE.BoxGeometry(.075, .075, .075), std({ color: 0xffffff, roughness: .15, clearcoat: 1, emissive: 0x8899aa, emissiveIntensity: .35 }), NS); granos.frustumCulled = false; vasoO.add(granos);
  for (let i = 0; i < NS; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * .6; granos.setMatrixAt(i, matriz(.65 + Math.cos(a) * r, .1 + R() * .22 * (1 - r / .62), .35 + Math.sin(a) * r * .8, R(), R() * 6, R(), .6 + R() * .8)); }
  // salero y bote de pintura al lado
  { const s = grupo(gOx, -2.85, 0, .55); pon(torno([[0, 0], [.42, 0], [.46, .08], [.38, .95], [.3, 1.05], [0, 1.05]], 40), vidrio(0xffffff, .18), 0, 0, 0, s); pon(torno([[0, 0], [.36, 0], [.31, .7], [0, .74]], 32), blanco, 0, .03, 0, s); pon(torno([[.31, 0], [.32, .18], [.22, .3], [0, .32]], 40), acero, 0, 1.04, 0, s); const e = tarjeta(192, 96, .6, .3); e.pintar('s', g => { g.fillStyle = '#1e4f9a'; g.beginPath(); g.roundRect(4, 4, 184, 88, 14); g.fill(); texto(g, 'SAL', 96, 50, 54, '#fff', 800); }); e.m.position.set(0, .5, .47); s.add(e.m);
    const b = grupo(gOx, 2.9, 0, .35); pon(new THREE.CylinderGeometry(.55, .55, .85, 40), acero, 0, .43, 0, b); pon(new THREE.CylinderGeometry(.562, .562, .5, 40, 1, true), std({ color: 0x0f7a4c, roughness: .35, clearcoat: 1 }), 0, .42, 0, b); pon(new THREE.TorusGeometry(.55, .035, 8, 48), acero, 0, .86, 0, b).rotation.x = Math.PI / 2; pon(new THREE.CylinderGeometry(.5, .5, .03, 40), std({ color: 0x12905a, roughness: .1, clearcoat: 1 }), 0, .86, 0, b);
    const br = grupo(gOx, 2.55, .96, .6); br.rotation.y = -.5; pon(new THREE.CylinderGeometry(.06, .05, 1.0, 12).rotateZ(Math.PI / 2), madera, .55, 0, 0, br); pon(new THREE.BoxGeometry(.2, .09, .26), acero, -.02, 0, 0, br); pon(new THREE.BoxGeometry(.26, .07, .24), std({ color: 0x0f7a4c, roughness: .4 }), -.24, 0, 0, br); }
  const cal = tarjeta(512, 400, 1.7, 1.33); cal.m.position.set(-3.0, 1.9, -1.4); cal.m.rotation.y = .25; gOx.add(cal.m);
  pon(new THREE.CylinderGeometry(.05, .05, 1.4, 10), acero, -3.0, .65, -1.45, gOx); pon(new THREE.CylinderGeometry(.35, .4, .08, 24), negro, -3.0, .04, -1.45, gOx);
  const etO = tarjeta(768, 128, 3.2, .533); etO.m.position.set(0, .36, 2.05); etO.m.rotation.x = -.35; gOx.add(etO.m);

  // testigo junto a la pila: un frasco con un clavo olvidado en agua
  const testigo = grupo(gPila, -4.55, 0, -.2);
  { const v = new THREE.Mesh(torno([[0, .01], [.55, .01], [.6, .07], [.6, 1.45], [.46, 1.62], [.46, 1.8], [.5, 1.83], [.43, 1.83], [.42, 1.64], [.55, 1.44], [.55, .08], [0, .06]], 48), vidrio(0xeaf8ff, .1)); v.renderOrder = 5; testigo.add(v);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.545, .545, .9, 40), std({ color: 0xd8c098, roughness: .05, transparent: true, opacity: .25, depthWrite: false })); a.position.y = .52; a.renderOrder = 3; testigo.add(a); }
  const cgT = grupo(testigo); { const m = detallar(new THREE.MeshStandardMaterial({ color: 0x6e6a68, metalness: .7, roughness: .6 }), { escala: 7, color2: 0xb04c10, contraste: 2.6, relieve: .04 }); pon(new THREE.CylinderGeometry(.07, .07, 1.35, 16), m, 0, .77, 0, cgT); pon(new THREE.ConeGeometry(.07, .18, 16).rotateX(Math.PI), m, 0, .05, 0, cgT); pon(new THREE.CylinderGeometry(.18, .18, .07, 24), m, 0, 1.46, 0, cgT); cgT.rotation.z = .28; cgT.position.set(.2, .04, 0); }
  oculto(1.2, 1.9, 1.2, 0, .95, 0, 'clavo', testigo);
  const etT = tarjeta(384, 112, 1.25, .365); etT.pintar('t', (g, w, h) => { ficha(g, w, h, '#b04c10'); texto(g, 'clavo en agua', w / 2 + 8, h / 2, 46, '#1b1a17'); }); etT.m.position.set(0, .22, .68); testigo.add(etT.m);

  const mot = polvo(150, [13, 6, 7], 0xffe6b8, .022, .4); escena.add(mot);

  // ═════════ Cámaras, puntos y estado ═════════
  const camaras = {
    inicio: { pos: [.25, 5.1, 10.6], mira: [.25, 2.05, -.4], fov: 43, ampMax: 2 },
    anodo: { pos: [-3.3, 3.3, 5.6], mira: [-1.85, 1.5, 0], fov: 40 },
    catodo: { pos: [3.1, 3.3, 5.6], mira: [1.85, 1.5, 0], fov: 40 },
    clavo: { pos: [-5.1, 2.4, 4], mira: [-4.55, .85, -.2], fov: 40 }
  };
  const vistas = {
    pila: { anodo: [[-3.3, 3.3, 5.6], [-1.85, 1.5, 0]], catodo: [[3.1, 3.3, 5.6], [1.85, 1.5, 0]], clavo: [[-5.1, 2.4, 4], [-4.55, .85, -.2]] },
    limon: { anodo: [[-3.9, 3.1, 4.6], [-2.15, 1.35, .35]], catodo: [[-.3, 2.5, 3.9], [-1.2, 1.35, .35]], clavo: [[-3.9, 3.1, 4.6], [-2.15, 1.35, .35]] },
    oxido: { anodo: [[-1.6, 2.2, 5.3], [-.1, 1.1, .2]], catodo: [[1.9, 3.7, 5], [.25, 2.1, .2]], clavo: [[.9, 3.1, 7.2], [0, 1.8, .2]] }
  };
  const colocar = () => { for (const [k, [a, b]] of Object.entries(vistas[p.modo])) { camaras[k].pos.splice(0, 3, ...a); camaras[k].mira.splice(0, 3, ...b); } camaras.inicio.mira[1] = p.modo === 'pila' ? 2.05 : p.modo === 'limon' ? 1.9 : 1.75; camaras.inicio.mira[0] = p.modo === 'pila' ? .25 : 0; camaras.inicio.pos.splice(0, 3, ...(p.modo === 'pila' ? [.25, 5.1, 10.6] : p.modo === 'limon' ? [0, 4.9, 10] : [0, 4.1, 8.6])); };
  const por = (a, b, c) => () => p.modo === 'pila' ? a : p.modo === 'limon' ? b : c;

  let sucio = true, reloj = 0, ultimoAviso = -9, T = 0, chispa = 0;
  const unaVez = (() => { const s = new Set(); return (k, t, seg = 7) => { if (!s.has(k)) { s.add(k); avisar(t, seg); } }; })();
  const pondera = () => { // lo que depende de la configuración
    const ox = p.modo === 'oxido';
    gPila.visible = p.modo === 'pila'; gLimon.visible = p.modo === 'limon'; gOx.visible = ox; tablero.visible = rotLed.m.visible = volt.visible = !ox;
    const A = p.anodo, C = p.catodo;
    for (const [v, k, c] of [[vA, A, p.conc], [gA_, A, p.conc], [vC, C, 1], [gC_, C, 1]]) { const [col, op] = ASPECTO[k].sol; v.m.color.set(col); v.m.emissive.set(col).multiplyScalar(.12); v.m.opacity = k === 'Cu' ? .1 + op * Math.sqrt(c) : op * (.55 + .45 * Math.sqrt(c)); }
    eA.material = g2a.material = metal[A]; eC.material = g2c.material = metal[C]; dep.material = dep2.material = C === 'Cu' ? cobreN : C === 'Ag' ? plataN : metal[C];
    for (const m of clavos) m.material = metal[A]; for (const m of monedas) m.material = metal[C];
    etA.pintar(A + p.conc, (g, w, h) => { ficha(g, w, h, '#33363d'); texto(g, 'ÁNODO (−)', w / 2 + 8, 56, 52, '#1b1a17', 800); texto(g, `${A} en ${ASPECTO[A].sal} · ${fmt(p.conc, 2)} mol/L`, w / 2 + 8, 136, 42, '#47412f', 600, w - 50); });
    etC.pintar(C, (g, w, h) => { ficha(g, w, h, '#c02a20'); texto(g, 'CÁTODO (+)', w / 2 + 8, 56, 52, '#8a1a12', 800); texto(g, `${C} en ${ASPECTO[C].sal} · 1.00 mol/L`, w / 2 + 8, 136, 42, '#47412f', 600, w - 50); });
    etL.pintar(A + C, (g, w, h) => { ficha(g, w, h, '#e0b008'); texto(g, `clavo de ${METALES[A].n} (−) · moneda de ${METALES[C].n} (+)`, w / 2 + 8, h / 2, 34, '#1b1a17', 700, w - 50); });
    etO.pintar(`${p.sal}${p.pintura}`, (g, w, h) => { ficha(g, w, h, '#b04c10'); texto(g, `clavo de hierro ${p.pintura ? 'pintado' : 'desnudo'} en agua ${p.sal ? 'con sal' : 'dulce'}`, w / 2 + 8, h / 2, 40, '#1b1a17', 700, w - 50); });
    granos.visible = p.sal; ux.uPint.value = p.pintura ? 1 : 0; ux.uNiv.value = NOX;
    sucio = true;
  };
  const numeros = () => { // lo que cambia con el reloj
    const m = medidas(p), I = m.corriente, sinP = p.modo === 'pila' && !p.puente;
    const k = lim(p.carga / CMAX, 0, 1), Ms = METALES[p.anodo].z; // la misma carga: el dibujo exagera los gramos
    eA.userData.gastar(k * .82, p.modo === 'pila'); g2a.userData.gastar(k * .82, p.modo === 'pila'); eC.userData.gastar(0, false); g2c.userData.gastar(0, false);
    dep.count = dep2.count = p.modo === 'pila' && Ms ? Math.round(520 * Math.min(1, k * 1.15)) : 0;
    lcd.pintar(`${sinP}${m.E}${I}`, (g, w, h) => { g.fillStyle = '#0b1a14'; g.fillRect(0, 0, w, h); g.fillStyle = '#8dffb8'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = '700 112px ui-monospace,monospace'; g.fillText(sinP ? '— —' : fmt(m.E, 2), w - 92, 78); g.font = '700 60px Figtree,sans-serif'; g.fillText('V', w - 24, 92); g.font = '700 58px ui-monospace,monospace'; g.fillStyle = I > 0 ? '#ffd76a' : '#6f8f80'; g.fillText(`${fmt(I, I < 10 ? 2 : 1)} mA`, w - 24, 180); g.textAlign = 'left'; g.fillStyle = '#8dffb8'; g.font = '600 36px Figtree,sans-serif'; g.fillText('1 celda', 20, 184); });
    rotLed.pintar(`${m.enciende}`, (g, w, h) => { ficha(g, w, h, m.enciende ? '#ff4020' : '#777'); texto(g, m.enciende ? 'LED encendido' : 'LED apagado', w / 2 + 8, h / 2, 46, '#1b1a17'); });
    ux.uOx.value = m.oxido; hojuelas.count = Math.round(NH * m.oxido ** 1.4); aguaO.color.setHex(0xbfe4f0).lerp(new THREE.Color(0xd9781a), m.oxido * .85); aguaO.opacity = .15 + m.oxido * .32; aguaO.emissive.setHex(0x000000).lerp(new THREE.Color(0x5a2400), m.oxido * .8);
    cal.pintar(`${p.tiempo.toFixed(0)}${m.oxido.toFixed(2)}`, (g, w, h) => { ficha(g, w, h, '#b04c10'); texto(g, 'DÍA', w / 2, 76, 58, '#6a5f48', 700); texto(g, fmt(p.tiempo, 0), w / 2, 200, 170, '#1b1a17', 800); texto(g, `óxido: ${fmt(m.oxido * 100, 0)} %`, w / 2, 332, 54, '#9a3c08', 700); });
  };

  const explicar = () => {
    if (p.modo === 'oxido') return;
    const m = medidas(p);
    if (m.E < 0) avisar(`${p.anodo} como ánodo y ${p.catodo} como cátodo da E = ${fmt(m.E, 2)} V: la reacción no es espontánea así. Los electrones querrían ir al revés: intercambia los metales.`, 7);
    else if (m.E === 0 && p.anodo === p.catodo) avisar('Dos metales iguales en soluciones iguales: no hay diferencia de potencial.', 5);
    else if (p.cerrar && !m.enciende && (p.modo === 'limon' || p.puente)) avisar(`Cada celda da ${fmt(m.E, 2)} V; dos en serie no llegan a los ${fmt(2 * V_CELDA_LED, 1)} V que pide este LED. Prueba otros metales.`, 6);
  };

  function poner(id, v) {
    if (id === 'modo') {
      if (v === p.modo || !['pila', 'limon', 'oxido'].includes(v)) return;
      p.modo = v; renovar(p); colocar(); pondera(); numeros(); audio.efecto('toque'); if (esc.toma) esc.ir(camaras.inicio);
      if (v === 'oxido') avisar('Oxidación: aquí cada unidad de tiempo vale un día. El clavo y el agua son, a la vez, las dos mitades de la pila.', 7);
      else if (v === 'limon') { avisar('Dos limones en serie. El jugo ácido hace de electrolito (no lleva puente salino) y en la moneda solo salen burbujas de hidrógeno.', 7); }
      return true;
    }
    if (id === 'anodo' || id === 'catodo') { if (!METALES[v] || v === p[id]) return; p[id] = v; renovar(p); pondera(); numeros(); audio.efecto('toque'); explicar(); return true; }
    if (id === 'conc') { p.conc = lim(+v, .01, 1); renovar(p); pondera(); numeros(); return true; }
    if (id === 'puente') { p.puente = !!v; pondera(); numeros(); audio.efecto('gota'); if (p.modo !== 'pila') avisar('El puente salino solo hace falta en la celda de dos vasos.', 4); else if (!p.puente) avisar('Sin puente salino las cargas se acumulan en cada vaso y la corriente se detiene.', 5); return true; }
    if (id === 'cerrar') { p.cerrar = !!v; pondera(); numeros(); audio.efecto('clic'); if (p.cerrar && circula(p)) { audio.efecto('chispa'); chispa = .6; unaVez('exag', 'Los electrones, los iones, el desgaste y el depósito se dibujan muy exagerados: en una pila real casi no se notarían. El tiempo corre acelerado.', 9); } if (p.cerrar && p.modo === 'pila' && !p.puente) avisar('Circuito cerrado, pero falta el puente salino: no circula corriente.', 5); else if (p.cerrar) explicar(); if (p.modo === 'oxido') avisar('El clavo no necesita cables: los electrones viajan por el mismo metal.', 4); return true; }
    if (id === 'tiempo') { const antes = p.tiempo; if (!fijarTiempo(p, +v)) { if (T - ultimoAviso > 3) { ultimoAviso = T; avisar('Sin corriente no hay cambios: cierra el circuito' + (p.modo === 'pila' && !p.puente ? ' y pon el puente salino.' : '.'), 4); } return true; } if (p.tiempo !== antes) numeros(); return; }
    if (id === 'sal' || id === 'pintura') { // el reloj no se reinicia: se ve cómo estaría otro clavo a los mismos días
      if (!!v === p[id]) return; p[id] = !!v; pondera(); numeros(); audio.efecto(id === 'sal' ? 'burbuja' : 'toque'); if (p.modo !== 'oxido') avisar('Eso se prueba en el modo «Clavo que se oxida».', 4); else if (p.tiempo > 1) avisar(`Así estaría un clavo en estas condiciones a los ${fmt(p.tiempo, 0)} días.`, 3); return true; }
  }

  colocar(); pondera(); numeros();

  // ═════════ Animación ═════════
  const q = V(), col = new THREE.Color();
  let faseE = 0, faseI = 0, ledB = 0;
  const camino = (curvas, n0, sep, fase) => { let n = n0; for (const c of curvas) { const L_ = c.getLength(), k = Math.floor(L_ / sep); for (let i = 0; i < k && n < 90; i++) { c.getPointAt((i + fase) / k, q); elec.setMatrixAt(n++, matriz(q.x, q.y, q.z)); } } return n; };
  function particulas(dt) {
    const I = corriente(p), flujo = I > 0 ? .25 + Math.sqrt(I) * .11 : 0;
    faseE = (faseE + dt * flujo * (p.modo === 'limon' ? 2.6 : 1.3)) % 1; faseI = (faseI + dt * flujo * .17) % 1;
    let n = 0;
    if (p.modo === 'pila' && I > 0) { n = camino([cA, cM, cB, cC], 0, .52, faseE); }
    else if (p.modo === 'limon' && I > 0) n = camino([lA, lM, lB, lC], 0, .52, faseE);
    else if (p.modo === 'oxido' && I > 0) for (let i = 0; i < 12; i++) { // electrones que suben por dentro del hierro hacia la línea de agua
      const u = (i / 12 + faseE) % 1, y = .35 + u * 1.65; elec.setMatrixAt(n++, matriz(XO - .42 + (y - .09) * .2334 + .06 * Math.sin(i * 2), y, ZO + .22, 0, 0, 0, .55));
    }
    elec.count = n; elec.instanceMatrix.needsUpdate = true;

    let ni = 0, nb = 0;
    const ion = (x, y, z, color, s = 1) => { if (ni >= 260) return; iones.setMatrixAt(ni, matriz(x, y, z, 0, 0, 0, s)); iones.setColorAt(ni, col.set(color)); ni++; };
    const t = esc.quieto ? 0 : T;
    if (p.modo === 'pila') {
      const A = ASPECTO[p.anodo].ion, C = ASPECTO[p.catodo].ion, nA = Math.round(14 + 40 * p.conc);
      for (const [cx, xe, z0, esc_, signo] of [[-1.85, -XE, 0, 1, -1], [1.85, XE, 0, 1, 1]]) {
        const anodo = signo < 0, num = anodo ? nA : 48;
        for (let i = 0; i < num; i++) {
          const a = azares[(i + (anodo ? 0 : 90)) % 260], ang = a.a + Math.sin(t * .2 * a.k + a.f) * .5, r = a.r * .95;
          let x = cx + Math.cos(ang) * r, y = .22 + a.y * 1.6 + Math.sin(t * .7 * a.k + a.f) * .05, z = z0 + Math.sin(ang) * r;
          if (I > 0 && i < 18) { // los que están reaccionando: salen del ánodo o llegan al cátodo
            const u = (a.u + faseI * 3 * a.k) % 1, sale = anodo ? u : 1 - u, ox = xe + (a.r - .5) * .6, oy = .5 + a.y * 1.35, oz = .15 + (i % 2 ? 0 : -.22);
            x = mez(ox, x, sale); y = mez(oy, y, sale); z = mez(oz, z, sale); ion(x, y, z, anodo ? A : C, 1.25); continue;
          }
          ion(x, y, z, anodo ? A : C, .85);
        }
      }
      // en el puente: K⁺ hacia el cátodo, NO₃⁻ hacia el ánodo
      if (p.puente) for (let i = 0; i < 26; i++) { const pos = i % 2, u = ((i / 26) + (I > 0 ? faseI * (pos ? 1 : -1) * 1 : 0) + 1) % 1; curvaP.getPointAt(u, q); ion(q.x + puenteG.position.x, q.y + puenteG.position.y, q.z + puenteG.position.z + .14, pos ? 0xc98bff : 0xff9a4a, .8); }
    } else if (p.modo === 'limon') {
      if (I > 0) for (let i = 0; i < 30; i++) { const a = azares[i], u = (a.u + faseI * 2.5 * a.k) % 1, m = i % 2 ? MON2 : MON1; burbujas.setMatrixAt(nb++, matriz(m[0] + (a.r - .5) * .7 + Math.sin(u * 9) * .03, m[1] - .38 + u * .35, m[2] + .1 + Math.cos(a.a) * .06, 0, 0, 0, .5 + u * .8)); }
    } else {
      const s = p.sal;
      for (let i = 0; i < (s ? 110 : 40); i++) { // oxígeno disuelto (rojo) y, con sal, iones Na⁺ y Cl⁻
        const a = azares[i], ang = a.a + Math.sin(t * .22 * a.k + a.f) * .6, r = .35 + a.r * 1.05, y = .25 + a.y * 1.75 + Math.sin(t * .8 * a.k + a.f) * .06;
        ion(XO + Math.cos(ang) * r, y, ZO + Math.sin(ang) * r, i < 26 ? 0xff5a48 : i % 2 ? 0xc98bff : 0x8cf06a, .8);
      }
      if (I > 0) for (let i = 0; i < 16; i++) { const a = azares[i + 130], u = (a.u + T * .12 * a.k * (s ? 2 : 1)) % 1, y = .4 + a.y * .9; ion(XO - .42 + (y - .09) * .2334 + Math.cos(a.a) * (.22 + u * .55), y - u * .25, ZO + Math.sin(a.a) * (.22 + u * .55), 0x66e28c, 1 - u * .5); }
    }
    iones.count = ni; iones.instanceMatrix.needsUpdate = true; iones.instanceColor.needsUpdate = true;
    burbujas.count = nb; burbujas.instanceMatrix.needsUpdate = true;
  }

  const ORDEN = ['anodo', 'catodo', 'puente', 'clavo', 'interruptor'];
  const golpeado = ray => { const h = ray.intersectObjects(tocables).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible && o !== h.object) return false; return true; }); return h?.object.userData.id; };

  return {
    ambiente: 'electrico', valores: p, camaras,
    puntos: [
      { id: 'anodo', n: 'Ánodo (−)', get p() { return por([-XE - .45, 2.5, .2], [-2.6, 2.5, .45], [-.2, .8, .6])(); }, cam: 'anodo' },
      { id: 'catodo', n: 'Cátodo (+)', get p() { return por([XE + .45, 2.5, .2], [-1.15, 2.15, .55], [1.15, NOX + .1, .9])(); }, cam: 'catodo' },
      { id: 'puente', n: 'Puente / electrolito', get p() { return p.modo === 'pila' ? [.35, p.puente ? 3.42 : .45, p.puente ? -.1 : -2.4] : p.modo === 'limon' ? [-1.75, 1.0, 1.25] : [-1.25, 1.35, 1.05]; }, cam: 'anodo' },
      { id: 'electron', n: 'Electrones', get p() { return por([-1.75, 4.45, -.75], [-2.3, 3.75, -.6], [.05, 1.75, .45])(); }, cam: 'anodo' },
      { id: 'clavo', n: 'Clavo y óxido', get p() { return por([-4.55, 1.95, -.2], [-2.35, 1.9, .45], [.33, 3.55, .2])(); }, cam: 'clavo' }],
    controles: [
      { id: 'modo', t: 'o', n: 'Experimento', op: [['pila', 'Pila de Daniell'], ['limon', 'Limón'], ['oxido', 'Clavo que se oxida']] },
      { id: 'anodo', t: 'o', n: 'Ánodo (−)', op: [['Zn', 'Zinc'], ['Mg', 'Magnesio'], ['Fe', 'Hierro'], ['Cu', 'Cobre']] },
      { id: 'catodo', t: 'o', n: 'Cátodo (+)', op: [['Cu', 'Cobre'], ['Ag', 'Plata'], ['Zn', 'Zinc'], ['Fe', 'Hierro']] },
      { id: 'conc', t: 'r', n: 'Concentración del ion del ánodo', min: .01, max: 1, paso: .01, u: 'mol/L', d: 2 },
      { id: 'puente', t: 's', n: 'Puente salino' },
      { id: 'cerrar', t: 's', n: 'Cerrar el circuito' },
      { id: 'tiempo', t: 'r', n: 'Tiempo (min; en óxido, días)', min: 0, max: LIMITE, paso: 1, d: 0 },
      { id: 'sal', t: 's', n: 'Agua con sal (óxido)' },
      { id: 'pintura', t: 's', n: 'Clavo pintado (óxido)' }],
    poner,
    estado: () => { const m = medidas(p); return { modo: p.modo, anodo: p.anodo, catodo: p.catodo, conc: p.conc, puente: p.puente, cerrar: p.cerrar, E0: m.E0, E: m.E, corriente: m.corriente, enciende: m.enciende, masaAnodo: m.masaAnodo, masaCatodo: m.masaCatodo, tiempo: p.tiempo, oxido: m.oxido, sal: p.sal, pintura: p.pintura }; },
    lecturas() {
      const m = medidas(p), g = x => x < .001 && x > 0 ? fmt(x * 1000, 2) + ' mg' : fmt(x * 1000, 1) + ' mg';
      if (p.modo === 'oxido') return [['Reacción', '4 Fe + 3 O₂ → óxido (Fe₂O₃·n H₂O)'], ['Tiempo', fmt(p.tiempo, 0) + ' días'], ['Superficie oxidada (aprox.)', fmt(m.oxido * 100, 0) + ' %'], ['Hierro perdido (ilustrativo)', g(m.masaAnodo)], ['Potencial Fe–O₂', p.pintura ? 'sin contacto con el agua' : fmt(m.E, 2) + ' V']];
      return [['Reacción', m.E > 0 ? p.modo === 'limon' ? `${p.anodo} + 2 H⁺ → ${METALES[p.anodo].ion} + H₂` : `${p.anodo} → ${METALES[p.anodo].ion} · ${METALES[p.catodo].ion} → ${p.catodo}` : 'no espontánea'],
        ['E° = E°cát − E°án', `${fmt(METALES[p.catodo].E, 2)} − (${fmt(METALES[p.anodo].E, 2)}) = ${fmt(m.E0, 2)} V`], [p.modo === 'limon' ? 'E en el limón (con pérdidas)' : 'E (Nernst, 25 °C)', fmt(m.E, 3) + ' V'], ['Corriente', fmt(m.corriente, 2) + ' mA'], ['LED (2 celdas en serie)', `${fmt(2 * Math.max(0, m.E), 2)} V → ${m.enciende ? 'encendido' : 'apagado'}`],
        [`${METALES[p.anodo].n[0].toUpperCase() + METALES[p.anodo].n.slice(1)} perdido (ánodo)`, g(m.masaAnodo)], [p.modo === 'limon' ? 'Cátodo' : `${METALES[p.catodo].n[0].toUpperCase() + METALES[p.catodo].n.slice(1)} ganado (cátodo)`, p.modo === 'limon' ? 'solo desprende H₂' : g(m.masaCatodo)]];
    },
    grafica: {
      get titulo() { return p.modo === 'oxido' ? 'Superficie oxidada según los días' : 'Masa de los electrodos según los minutos (mg)'; },
      get leyenda() { return p.modo === 'oxido' ? [['Óxido (%)', '#ff9a4a']] : [['Perdida en el ánodo', '#c9d6ea'], ['Ganada en el cátodo', '#ff9a6a']]; },
      dibujar(g, w, h) {
        const X = t => 30 + t / LIMITE * (w - 36), ox = p.modo === 'oxido';
        const en = t => medidas({ ...p, tiempo: t, carga: corriente(p) / 1000 * t * 60 });
        const mx = ox ? 1 : Math.max(en(60).masaAnodo, en(60).masaCatodo, .001) * 1.08, Y = v => h - 16 - v / mx * (h - 24);
        g.strokeStyle = 'rgba(160,190,255,.22)'; g.fillStyle = 'rgba(210,225,255,.8)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1; g.textAlign = 'center';
        for (let t = 0; t <= 60; t += 15) { g.fillText(t, X(t), h - 3); g.beginPath(); g.moveTo(X(t), 6); g.lineTo(X(t), h - 16); g.stroke(); }
        g.textAlign = 'left'; g.fillText(ox ? '100 %' : fmt(mx * 1000, mx < .01 ? 1 : 0), 0, 12); g.fillText('0', 18, h - 14);
        const linea = (f, c) => { g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); for (let t = 0; t <= 60; t += 2) g[t ? 'lineTo' : 'moveTo'](X(t), Y(f(en(t)))); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(X(p.tiempo), Y(f(medidas(p))), 4, 0, 7); g.fill(); };
        if (ox) linea(m => m.oxido, '#ff9a4a'); else { linea(m => m.masaAnodo, '#c9d6ea'); linea(m => m.masaCatodo, '#ff9a6a'); }
      }
    },
    tocar(ray) {
      const id = golpeado(ray); if (!id) return;
      if (id === 'interruptor') { poner('cerrar', !p.cerrar); refrescar(); return; }
      if (id === 'puente') { poner('puente', !p.puente); refrescar(); return 'puente'; }
      return id;
    },
    sobre: ray => !!golpeado(ray),
    tick(dt, t) {
      T = t; mot.userData.u.t.value = t;
      const antes = p.tiempo; avanzar(p, dt * (p.modo === 'oxido' ? .8 : .6));
      reloj -= dt; if (sucio || (p.tiempo !== antes && reloj <= 0)) { reloj = .25; sucio = false; numeros(); if (p.tiempo !== antes) refrescar(); }
      const m = medidas(p);
      ledB += ((m.enciende ? lim((m.E * 2 - 1.4) / 1.2, .35, 1) : 0) - ledB) * (1 - Math.exp(-dt * 8)); chispa = Math.max(0, chispa - dt);
      ledM.emissiveIntensity = .03 + ledB * 5; halo.material.opacity = ledB * .8 + chispa * .4; halo.scale.setScalar(.7 + ledB * 1.7); luzLed.intensity = ledB * 9;
      palanca.rotation.z = mez(palanca.rotation.z, p.cerrar ? 0 : .75, 1 - Math.exp(-dt * 12));
      // el puente salino se retira a la mesa, detrás de los vasos
      const k = 1 - Math.exp(-dt * 4), fuera = !p.puente;
      puenteG.position.y += ((fuera ? .2 : 1.15) - puenteG.position.y) * k; puenteG.position.z += ((fuera ? -1.9 : -.12) - puenteG.position.z) * k; puenteG.rotation.x += ((fuera ? -Math.PI / 2 : 0) - puenteG.rotation.x) * k;
      puente2.visible = p.puente; etP.m.visible = !fuera;
      particulas(dt);
    }
  };
}
