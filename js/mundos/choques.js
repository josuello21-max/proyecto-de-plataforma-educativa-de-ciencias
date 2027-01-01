// Carril de aire de laboratorio: dos carros que chocan, cámara lenta en el impacto y un huevo pasajero
// que se salva (o no) según lleve casco. La física sale de js/modelos/choques.js.
import { azar, lim, mez, fmt, lienzo, matriz, detallar, instancias, ruido, flecha, unir, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as M from '../modelos/choques.js';

const S = 3.2, D0 = (M.MEDIO + M.PARACHOQUES) * S, ROJO = '#ff6a4d', AZUL = '#53b7ff';

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L: solL, pared } = laboratorio(esc, escena); pared.material.color.setRGB(.24, .31, .36); solL.intensity = 2.3; esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .12; esc.bloom.threshold = 1.5; escena.environmentIntensity = .75;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(11);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const pint = color => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: .8, clearcoatRoughness: .2, metalness: .15 });
  const alu = detallar(std(0xc3c9d0, { metalness: .9, roughness: .34 }), { escala: 3, estirar: [.25, 14, 14], color2: 0x868e98, contraste: 1 });
  const acero = std(0xd5dbe2, { metalness: 1, roughness: .22 }), laton = std(0xd8ac55, { metalness: 1, roughness: .24 }), hierro = std(0x252b31, { metalness: .6, roughness: .46 }), goma = std(0x17181a, { roughness: .8 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const caja = (w, h, d, r = .03) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * .8, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r); };
  const barra = (a, b, r, mat, padre) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 14), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const cartelito = (w, h, ancho, pintar, padre) => { const t = lienzo(w, h, pintar); const m = pon(new THREE.PlaneGeometry(ancho, ancho * h / w), std(0xffffff, { map: t, roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 }), 0, 0, 0, padre); m.castShadow = false; m.userData.t = t; return m; };
  const etiqueta = (alto = .34, ancho = 512) => { const t = lienzo(ancho, 128, () => { }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(alto * ancho / 128, alto, 1); s.renderOrder = 5; escena.add(s); let prev; s.escribe = (txt, color = '#fff') => { if (prev === txt + color) return; prev = txt + color; const { g } = t.userData; g.clearRect(0, 0, ancho, 128); g.font = '800 68px Figtree,sans-serif'; const w = Math.min(ancho - 6, g.measureText(txt).width + 60); g.fillStyle = 'rgba(12,18,28,.82)'; g.beginPath(); g.roundRect((ancho - w) / 2, 14, w, 100, 50); g.fill(); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, ancho / 2, 68, ancho - 40); t.needsUpdate = true; }; return s; };

  // ——— Carril de aire: perfil triangular de aluminio con orificios ———
  const LARGO = 2 * M.FIN * S + .5;
  const perfil = new THREE.Shape([[-.36, .5], [.36, .5], [.36, .6], [.012, 1.015], [-.012, 1.015], [-.36, .6]].map(p => new THREE.Vector2(...p)));
  pon(new THREE.ExtrudeGeometry(perfil, { depth: LARGO, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-LARGO / 2, 0, 0), alu);
  const inc = Math.atan2(.415, .348);
  escena.add(instancias(new THREE.CircleGeometry(.018, 10), std(0x0c0e10, { roughness: .6 }), 4 * 74, (i, m) => { const k = i % 74, fila = i / 74 | 0, lado = fila < 2 ? 1 : -1, f = fila % 2 ? .68 : .33; const z = lado * mez(.36, .012, f), y = mez(.6, 1.015, f); return matriz(-LARGO / 2 + .2 + k * (LARGO - .4) / 73, y + Math.cos(inc) * .004, z + lado * Math.sin(inc) * .004, lado > 0 ? -(Math.PI / 2 - inc) : -(Math.PI / 2 + inc), 0, 0); }, { sombra: false }));
  for (const x of [-LARGO / 2, LARGO / 2]) pon(caja(.09, .56, .78), hierro, x, .77, 0);
  for (const x of [-3.3, 3.3]) { pon(caja(.55, .14, 1.25, .05), hierro, x, .07, 0); pon(caja(.22, .4, .5), hierro, x, .3, 0); for (const z of [-.48, .48]) pon(torno([[0, 0], [.1, 0], [.1, .05], [.05, .07], [.05, .16], [0, .17]], 16), laton, x, .12, z); }
  // regla graduada en metros al frente del carril
  const regla = cartelito(4096, 96, 2 * M.FIN * S, (g, w, h) => { g.fillStyle = '#e9dcb4'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#231a0c'; g.textAlign = 'center'; g.font = '700 40px Figtree,sans-serif'; for (let i = -138; i <= 138; i += 2) { const x = (i + 138) / 276 * w; g.fillRect(x - 1.5, 0, 3, i % 20 === 0 ? 46 : i % 10 === 0 ? 34 : 20); if (i % 20 === 0) g.fillText(fmt(i / 100, 1) + (i ? '' : ' m'), lim(x, 40, w - 40), 86); } });
  regla.position.set(0, .54, .372);
  // soplador y manguera
  const sop = grupo(-6, 0, -.9); sop.rotation.y = .35; pon(caja(1.1, .8, .9, .09), pint(0x2d6f74), 0, .42, 0, sop); for (let i = 0; i < 6; i++) pon(new THREE.BoxGeometry(.55, .035, .02), goma, -.1, .22 + i * .08, .455, sop); const piloto = pon(new THREE.SphereGeometry(.045, 12, 8), std(0x40ff80, { emissive: 0x30ff70, emissiveIntensity: 2 }), .36, .66, .46, sop); pon(new THREE.CylinderGeometry(.09, .09, .08, 18).rotateX(Math.PI / 2), laton, .36, .35, .47, sop);
  pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-5.6, .6, -.75), V(-5.25, 1.15, -.55), V(-5.05, .8, -.1), V(-LARGO / 2 - .04, .72, 0)]), 40, .11, 12), goma);
  // topes de los extremos
  for (const s of [-1, 1]) { const x = s * (M.FIN * S + .12); pon(caja(.12, .55, .3), hierro, x, 1.22, 0); const t = pon(new THREE.TorusGeometry(.11, .016, 8, 24), acero, x - s * .1, 1.18, 0); t.scale.x = .55; }
  // fotoceldas
  const leds = [];
  for (const x of [-2.35, 2.35]) { pon(torno([[0, 0], [.26, 0], [.28, .06], [.07, .12], [0, .12]], 24), hierro, x, 0, -.95); pon(new THREE.CylinderGeometry(.04, .04, 2.05, 12), acero, x, 1.05, -.95); barra(V(x, 2.02, -.95), V(x, 2.02, -.1), .035, acero); pon(caja(.2, .16, .22), pint(0x20252c), x, 2.02, -.1); const l = pon(new THREE.SphereGeometry(.045, 12, 8), std(0x30100c, { emissive: 0xff3a20, emissiveIntensity: .25 }), x, 2.02, .03); leds.push(l); }

  // ——— Carros ———
  const notch = new THREE.Shape([[-.4, .74], [-.4, 1.22], [-.35, 1.27], [.35, 1.27], [.4, 1.22], [.4, .74], [.31, .71], [0, 1.06], [-.31, .71]].map(p => new THREE.Vector2(...p)));
  const cuerpoGeo = new THREE.ExtrudeGeometry(notch, { depth: .84, bevelEnabled: true, bevelSize: .022, bevelThickness: .028, bevelSegments: 3 }).rotateY(Math.PI / 2).translate(-.42, 0, 0);
  const discoGeo = torno([[.035, 0], [.15, 0], [.165, .012], [.165, .05], [.15, .062], [.035, .062]], 36).rotateX(Math.PI / 2);
  function carro(num, color, lado) {
    const g = grupo();
    pon(cuerpoGeo, pint(color), 0, 0, 0, g);
    pon(caja(.9, .035, .66, .012), alu, 0, 1.3, 0, g);
    const pernos = [-.25, .25].map(x => pon(new THREE.CylinderGeometry(.028, .028, 1, 12).rotateX(Math.PI / 2), acero, x, 1.04, .5, g));
    const discos = Array.from({ length: 8 }, (_, i) => pon(discoGeo, laton, i % 2 ? .25 : -.25, 1.04, .43 + (i >> 1) * .072, g));
    cartelito(64, 96, .13, (c, w, h) => { c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#14161a'; c.font = '800 72px Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, w / 2, h / 2 + 4); }, g).position.set(0, 1.04, .452);
    // parachoques: lámina de resorte (o velcro si casi no rebota)
    const res = grupo(lado * .45, 1.04, 0, g);
    const aro = pon(new THREE.TorusGeometry(.17, .018, 10, 40), acero, lado * .112, 0, 0, res); aro.scale.x = .66;
    const velcro = grupo(0, 0, 0, res); pon(caja(.224, .3, .34, .02), goma, lado * .112, 0, 0, velcro); pon(new THREE.BoxGeometry(.03, .28, .32), std(0x52565c, { roughness: 1 }), lado * .22, 0, 0, velcro);
    return { g, discos, pernos, res, aro, velcro, lado };
  }
  const c1 = carro('1', 0xd2402a, 1), c2 = carro('2', 0x1c74c4, -1);
  // bandera del carro 2 (lámina que corta la fotocelda)
  pon(new THREE.CylinderGeometry(.02, .02, .3, 10), acero, -.05, 1.46, 0, c2.g); pon(caja(.46, .26, .03, .01), pint(0x1c74c4), -.05, 1.72, 0, c2.g);
  cartelito(256, 128, .4, (g, w, h) => { g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#115a9a'; g.font = '800 74px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CARRO 2', w / 2, h / 2 + 3, w - 16); }, c2.g).position.set(-.05, 1.72, .022);

  // ——— Asiento del huevo sobre el carro 1 ———
  const asiento = c1.g, madera = detallar(std(0xcf9f62, { roughness: .55 }), { escala: 3, estirar: [.5, 5, 4], color2: 0xa67840, contraste: 1.2 });
  pon(caja(.88, .045, .52, .015), madera, 0, 1.338, 0, asiento);
  pon(caja(.05, .47, .52, .015), madera, .41, 1.58, 0, asiento);
  pon(caja(.035, .14, .52, .012), madera, -.4, 1.42, 0, asiento);
  pon(new THREE.BoxGeometry(.78, .07, .02), vidrio(0xdff4ff, .16), 0, 1.4, .25, asiento).castShadow = false;
  pon(new THREE.BoxGeometry(.78, .07, .02), vidrio(0xdff4ff, .16), 0, 1.4, -.25, asiento).castShadow = false;
  const HY = 1.525, HX = -.03;
  const perfilH = []; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28, y = -Math.cos(a) * .215; perfilH.push([Math.sin(a) * .165 * (1 - .13 * y / .215), y]); }
  const huevoGeo = torno(perfilH, 40).rotateZ(-Math.PI / 2);
  const cascara = detallar(new THREE.MeshPhysicalMaterial({ color: 0xeac39a, roughness: .42, clearcoat: .35, clearcoatRoughness: .4 }), { escala: 22, color2: 0xcf9a6a, contraste: .8, relieve: .002 });
  const huevo = grupo(HX, HY, 0, asiento); pon(huevoGeo, cascara, 0, 0, 0, huevo);
  // carita dibujada con marcador
  const tinta = std(0x2b1a10, { roughness: .6 }); for (const x of [-.035, .045]) pon(new THREE.SphereGeometry(.015, 10, 8), tinta, x, .045, .16, huevo);
  const sonrisa = pon(new THREE.TorusGeometry(.036, .0065, 6, 20, Math.PI), tinta, .005, .008, .164, huevo); sonrisa.rotation.z = Math.PI;
  // casco: media cáscara de espuma con costillas y correa
  const casco = grupo(0, 0, 0, huevo), rojoC = pint(0xf2b51c);
  const perfilC = []; for (let i = 0; i <= 18; i++) { const a = mez(Math.PI * .5, Math.PI, i / 18), y = -Math.cos(a) * .27; perfilC.push([Math.sin(a) * .212, y]); }
  pon(torno(perfilC, 40).rotateZ(-Math.PI / 2), rojoC, .005, 0, 0, casco).material.side = THREE.DoubleSide;
  pon(new THREE.TorusGeometry(.212, .026, 10, 40).rotateY(Math.PI / 2), goma, .005, 0, 0, casco);
  for (const a of [-.55, 0, .55]) { const t = pon(new THREE.TorusGeometry(.215, .016, 8, 24, Math.PI / 2), pint(0xf6f1e4), .005, 0, 0, casco); t.scale.x = 1.26; t.rotation.set(a, 0, 0); }
  pon(new THREE.TorusGeometry(.17, .011, 6, 40).rotateY(Math.PI / 2), std(0x30343a), -.045, 0, 0, casco);

  // ——— Huevo roto ———
  const roto = grupo(0, 0, 0, asiento);
  const media = (arriba, x, y, z, rz, rx) => { const p = []; for (let i = 0; i <= 14; i++) { const a = arriba ? mez(Math.PI * .52, Math.PI, i / 14) : mez(0, Math.PI * .5, i / 14); p.push([Math.sin(a) * .16, -Math.cos(a) * .2]); } const g = torno(p, 36), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (Math.abs(q.getY(i)) < .045) q.setY(i, q.getY(i) + (Math.abs((i / (p.length) % 4) - 2) - 1) * .018 + ruido(i * .7, 3) * .012); g.computeVertexNormals(); const m = pon(g, new THREE.MeshStandardMaterial({ color: 0xe9c49c, roughness: .6, side: THREE.DoubleSide }), x, y, z, roto); m.rotation.set(rx, 0, rz); return m; };
  media(false, -.13, 1.5, .03, 1.15, .2); media(true, .2, 1.46, -.07, 2.3, -.4);
  const yema = pint(0xffa40c); yema.roughness = .12; pon(new THREE.SphereGeometry(.095, 32, 20), yema, .14, 1.4, .11, roto).scale.y = .6;
  const clara = new THREE.MeshPhysicalMaterial({ color: 0xfff6da, roughness: .05, transparent: true, opacity: .75, clearcoat: 1, depthWrite: false });
  const charco = (r, x, y, z, rx, rz, s) => { const g = new THREE.CircleGeometry(r, 48), q = g.attributes.position; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + .35 * ruido(a * 2.4 + s, s) + .12 * Math.sin(a * 7 + s); q.setXY(i, q.getX(i) * k, q.getY(i) * k); } const m = pon(g, clara, x, y, z, roto); m.rotation.set(rx, 0, rz); m.castShadow = false; return m; };
  charco(.23, .1, 1.364, .02, -Math.PI / 2, 0, 1); charco(.13, .381, 1.54, .02, 0, 0, 4).rotation.y = -Math.PI / 2; pon(new THREE.SphereGeometry(.045, 16, 10), yema, .378, 1.52, .07, roto).scale.x = .35;
  for (const [x, z, l] of [[.22, .262, .24], [.02, .262, .15], [.31, .262, .11]]) { const got = pon(new THREE.CapsuleGeometry(.018, l, 4, 10), yema, x, 1.36 - l / 2, z + .005, roto); got.scale.z = .45; }
  const trozos = []; for (let i = 0; i < 26; i++) { const t = pon(new THREE.TetrahedronGeometry(.016 + R() * .018), cascara, 0, 0, 0); t.visible = false; trozos.push({ m: t, v: V(), vida: 0 }); }

  // ——— Polvo de aire bajo los carros y chispas del impacto ———
  const NA = 110, aireP = new Float32Array(NA * 3), aireG = new THREE.BufferGeometry(); aireG.setAttribute('position', new THREE.BufferAttribute(aireP, 3));
  const aire = new THREE.Points(aireG, new THREE.PointsMaterial({ map: texturaPunto(), color: 0xbfe8ff, size: .06, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); aire.frustumCulled = false; escena.add(aire);
  const chispa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: new THREE.Color(5, 3, 1.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); escena.add(chispa);
  const onda = pon(new THREE.TorusGeometry(1, .02, 8, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.8, .7), transparent: true, depthWrite: false })); onda.castShadow = false;
  const mot = polvo(160, [14, 8, 6], 0xffe6b8, .02, .4); escena.add(mot);

  // ——— Flechas de velocidad y rótulos ———
  const f1 = flecha(ROJO, .028), f2 = flecha(AZUL, .028); escena.add(f1, f2);
  const e1 = etiqueta(.25), e2 = etiqueta(.25), lenta = etiqueta(.28, 768);

  // ——— Tablero: cantidad de movimiento antes y después ———
  const tab = lienzo(1536, 640, () => { });
  pon(caja(6.7, 2.86, .14, .06), detallar(std(0x6a3f1f, { roughness: .45 }), { escala: 2, estirar: [1, 5, 3], color2: 0x3c220f, contraste: 1.3 }), 0, 3.95, -2.45);
  pon(new THREE.PlaneGeometry(6.48, 2.7), std(0x9aa0a8, { map: tab, roughness: .65, emissive: 0xffffff, emissiveMap: tab, emissiveIntensity: .32 }), 0, 3.95, -2.372).castShadow = false;
  for (const x of [-2.9, 2.9]) { pon(new THREE.CylinderGeometry(.06, .06, 2.6, 12), acero, x, 1.3, -2.5); pon(caja(.5, .12, .6), hierro, x, .06, -2.5); }

  // ——— Estado ———
  const val = { m1: .5, m2: .5, v1: 1, v2: 0, e: 1, casco: false };
  let res = M.choque(val), lanzamientos = 0, roturas = 0, huevosSanos = 0;
  const s = { fase: 'listo', t: 0, x1: 0, x2: 0, v1: 0, v2: 0, tc: Infinity, hubo: false, F: 0, hu: 0, hv: 0, golpeado: false, roto: false, fh: 0, brillo: 0, comp: 0, x0: 0 };
  let sal = M.salida(val), avisoNo = false, explicado = false, sig = 0, tabClave = '';
  const pulso = [];

  function pintarTablero() {
    const clave = [val.m1, val.m2, val.v1, val.v2, val.e, s.hubo].join(); if (clave === tabClave) return; tabClave = clave;
    const { g } = tab.userData, W = 1536; g.fillStyle = '#101a26'; g.fillRect(0, 0, W, 640);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2; for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke(); }
    g.fillStyle = '#f2ead8'; g.textAlign = 'center'; g.font = '800 58px Figtree,sans-serif'; g.fillText('CANTIDAD DE MOVIMIENTO   p = m · v   (kg·m/s)', W / 2, 74);
    const tope = Math.max(Math.abs(val.m1 * val.v1), Math.abs(val.m2 * val.v2), Math.abs(val.m1 * res.v1f), Math.abs(val.m2 * res.v2f), Math.abs(res.p), .1);
    [['ANTES', [val.m1 * val.v1, val.m2 * val.v2, res.p], 0, true], ['DESPUÉS', [val.m1 * res.v1f, val.m2 * res.v2f, res.pf], W / 2, s.hubo]].forEach(([tit, ps, x0, ver]) => {
      g.fillStyle = '#ffd45e'; g.font = '800 54px Figtree,sans-serif'; g.fillText(tit, x0 + W / 4, 158);
      const cx = x0 + 450; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(cx - 2, 186, 4, 330);
      ps.forEach((p, i) => { const y = 200 + i * 108; g.textAlign = 'left'; g.font = '700 46px Figtree,sans-serif'; g.fillStyle = [ROJO, AZUL, '#fff'][i]; g.fillText(['carro 1', 'carro 2', 'TOTAL'][i], x0 + 32, y + 52);
        if (ver) { const w = p / tope * 160; g.fillRect(Math.min(cx, cx + w), y + 10, Math.max(3, Math.abs(w)), 58); g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '800 52px Figtree,sans-serif'; g.fillText(fmt(p, 2), x0 + 748, y + 56); } else { g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '800 64px Figtree,sans-serif'; g.fillText('?', cx, y + 60); }
        g.textAlign = 'center'; });
    });
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(W / 2 - 2, 120, 4, 400); g.fillRect(40, 532, W - 80, 4);
    g.font = '700 48px Figtree,sans-serif'; g.fillStyle = '#9dffc0'; g.fillText(`Energía cinética antes: ${fmt(res.Ei, 2)} J`, W / 4 + 10, 604); g.fillStyle = s.hubo && res.perdida > .05 ? '#ffb27a' : '#9dffc0'; g.fillText(s.hubo ? `después: ${fmt(res.Ef, 2)} J  (se pierde ${fmt(res.perdida, 0)} %)` : 'después: ¿cuánta quedará?', W * .75, 604);
    tab.needsUpdate = true;
  }

  // ——— Cámaras ———
  const camaras = {
    inicio: { pos: [.7, 4.3, 9.5], mira: [0, 2.15, -.2], fov: 40, ampMax: 1.75 },
    carril: { pos: [-6.6, 3.4, 5], mira: [-.6, 1.1, 0], fov: 40 },
    choque: { pos: [.5, 3.5, 4.3], mira: [0, 1.35, 0], fov: 38 },
    huevo: { pos: [1.1, 2.35, 2.35], mira: [0, 1.6, 0], fov: 36, ampMax: 1.2 }
  };
  const alIr = k => {
    if (k === 'choque') { const x = lim(sal.xc * S, -3, 3); camaras.choque.pos = [x + .5, 3.5, 4.3]; camaras.choque.mira = [x, 1.35, 0]; }
    if (k === 'huevo') { const x = s.x1 * S; camaras.huevo.pos = [x + 1.15, 2.32, 2.3]; camaras.huevo.mira = [x + .02, 1.55, 0]; s.x0 = x; sig = 0; }
  };

  function reiniciar() {
    res = M.choque(val); sal = M.salida(val);
    Object.assign(s, { fase: 'listo', t: 0, x1: sal.x1, x2: sal.x2, v1: val.v1, v2: val.v2, tc: sal.t, hubo: false, F: 0, hu: 0, hv: 0, golpeado: false, roto: false, fh: 0, brillo: 0, comp: 0 });
    pulso.length = 0; for (const t of trozos) { t.vida = 0; t.m.visible = false; }
  }
  function lanzar() {
    reiniciar(); s.fase = 'corriendo'; lanzamientos++; audio.efecto('clic'); audio.tono?.(180, { d: .5, v: .04, hasta: 420, tipo: 'triangle' });
    if (!res.chocan) avisar('Así los carros no se alcanzan: para que choquen, v₁ debe ser mayor que v₂.', 5);
  }
  function poner(id, v) {
    if (id === 'lanzar') { lanzar(); return true; }
    if (id === 'casco') { val.casco = !!v; reiniciar(); audio.efecto('toque'); return true; }
    const L = { m1: M.LIM.m, m2: M.LIM.m, v1: M.LIM.v, v2: M.LIM.v, e: M.LIM.e }[id]; if (!L) return;
    val[id] = lim(+v, ...L); reiniciar(); colocar(0);
    if (id === 'e' && !avisoNo) { avisoNo = true; avisar('e = 1: rebote perfecto (elástico). e = 0: quedan pegados.', 5); }
  }

  function golpearHuevo() {
    const dv = Math.abs(res.v1f - val.v1), h = M.golpeHuevo(dv, val.casco); s.golpeado = true; s.fh = h.F;
    if (h.roto) {
      s.roto = true; roturas++; audio.efecto('chispa'); audio.efecto('rebote');
      for (const t of trozos) { t.m.visible = true; t.vida = .5 + R() * .5; t.m.position.set(s.x1 * S + .3, 1.55 + R() * .1, (R() - .5) * .2); t.v.set(-.2 + R() * 1.4, .6 + R() * 1.4, (R() - .3) * 1.6); }
      avisar(`¡Se rompió! El golpe fue de ${fmt(h.F, 0)} N y la cáscara aguanta cerca de ${M.HUEVO.limite} N. ${val.casco ? 'Ni el casco alcanza: choca más despacio.' : 'Prueba con casco.'}`, 7);
    } else {
      huevosSanos++; audio.efecto('rebote', .8); s.hv = -s.hv * .25;
      avisar(`Huevo sano: ${fmt(h.F, 1)} N. ${val.casco ? 'El casco alarga el golpe de 1.5 a 15 milésimas de segundo: 10 veces menos fuerza.' : 'El golpe fue suave.'}`, 7);
    }
    refrescar();
  }

  function avanzarSim(h) {
    const ct = s.t - s.tc;
    if (res.chocan && ct >= 0 && ct <= res.dt) { const d = M.durante(val, res, ct); s.v1 = d.v1; s.v2 = d.v2; s.F = d.F; }
    else s.F = 0;
    if (res.chocan && !s.hubo && ct >= 0) { s.hubo = true; audio.efecto('poste'); audio.efecto('rebote'); s.brillo = 1; }
    if (res.chocan && ct > res.dt && ct - h <= res.dt) { s.v1 = res.v1f; s.v2 = res.v2f; if (!explicado) { explicado = true; avisar('La cantidad de movimiento total es la misma antes y después. Mira el tablero.', 6); } }
    s.x1 += s.v1 * h; s.x2 += s.v2 * h; s.t += h;
    const T = M.FIN - M.MEDIO;
    for (const [x, v] of [['x1', 'v1'], ['x2', 'v2']]) if (Math.abs(s[x]) > T && s[x] * s[v] > 0) { s[x] = Math.sign(s[x]) * T; if (Math.abs(s[v]) > .15) audio.efecto('rebote', .5); s[v] = 0; }
    // un carro que llega a otro ya detenido en el tope no lo atraviesa
    if (s.t > s.tc + res.dt && s.x2 - s.x1 < 2 * (M.MEDIO + M.PARACHOQUES) - 1e-3 && s.v1 > s.v2) { if (!s.v1) { s.x2 = s.x1 + 2 * (M.MEDIO + M.PARACHOQUES); s.v2 = 0; } else { s.x1 = s.x2 - 2 * (M.MEDIO + M.PARACHOQUES); s.v1 = 0; } }
    // huevo: por inercia sigue moviéndose respecto del carro
    const dv = Math.abs(res.v1f - val.v1);
    if (res.chocan && ct >= res.dt * .5 && !s.golpeado && s.hv === 0 && dv > .01) s.hv = dv;
    if (!s.roto && s.hv) {
      const hueco = (val.casco ? .075 : .13) / S; s.hu += s.hv * h;
      if (s.hu >= hueco) { s.hu = hueco; if (!s.golpeado) golpearHuevo(); }
      if (s.golpeado) { s.hv *= Math.exp(-h * 9); if (s.hu < 0) { s.hu = 0; s.hv = 0; } }
    }
    if (s.t > s.tc + 4 || s.t > 7) s.fase = 'fin';
  }

  function colocar(dt) {
    const X1 = s.x1 * S, X2 = s.x2 * S; c1.g.position.x = X1; c2.g.position.x = X2;
    const ap = lim(2 * D0 - (X2 - X1), 0, .4); s.comp = ap;
    for (const [c, m] of [[c1, val.m1], [c2, val.m2]]) {
      const n = Math.max(1, Math.ceil(m / .25 - 1e-9)), chico = m < .25 ? .55 + .45 * m / .25 : 1;
      c.discos.forEach((d, i) => { d.visible = i < n; d.scale.set(chico, chico, 1); });
      const largo = .1 + Math.ceil(n / 2) * .072; for (const p of c.pernos) { p.scale.z = largo; p.position.z = .4 + largo / 2; }
      const vel = val.e < .2; c.velcro.visible = vel; c.aro.visible = !vel;
      c.res.scale.x = lim(1 - ap / .448, .2, 1);
    }
    huevo.visible = !s.roto; casco.visible = val.casco; roto.visible = s.roto; huevo.position.x = HX + s.hu * S;
    // flechas: velocidad actual
    const yf = 2.28;
    for (const [f, et, x, v, n, col] of [[f1, e1, X1, s.v1, 'v₁', '#ff8a72'], [f2, e2, X2, s.v2, 'v₂', '#7ccaff']]) {
      f.poner(V(x, yf, 0), V(v, 0, 0), .34);
      et.escribe(`${n} = ${fmt(v, 2)} m/s`, col);
    }
    const junto = lim((2.05 - (X2 - X1)) / .6, 0, 1); e1.position.set(X1 - .28 * junto, yf + .24 + .2 * junto, 0); e2.position.set(X2 + .28 * junto, yf + .24, 0);
    pintarTablero();
  }

  reiniciar(); colocar(0);

  return {
    ambiente: 'laboratorio', valores: val, camaras, alIr,
    puntos: [
      { id: 'carro1', n: 'Carro 1', p: () => [s.x1 * S - .45, 1.0, .5], cam: 'carril' },
      { id: 'carro2', n: 'Carro 2', p: () => [s.x2 * S + .35, 1.0, .5], cam: 'carril' },
      { id: 'resorte', n: 'Resorte parachoques', p: () => [s.x2 * S - .56, 1.04, .1], cam: 'choque' },
      { id: 'huevo', get n() { return s.roto ? 'Huevo roto' : val.casco ? 'Huevo con casco' : 'Huevo sin casco'; }, p: () => [s.x1 * S, 1.72, .15], cam: 'huevo' }],
    controles: [
      { id: 'm1', t: 'r', n: 'Masa del carro 1 (rojo)', min: .1, max: 2, paso: .1, u: 'kg', d: 1 },
      { id: 'v1', t: 'r', n: 'Velocidad del carro 1', min: -3, max: 3, paso: .1, u: 'm/s', d: 1 },
      { id: 'm2', t: 'r', n: 'Masa del carro 2 (azul)', min: .1, max: 2, paso: .1, u: 'kg', d: 1 },
      { id: 'v2', t: 'r', n: 'Velocidad del carro 2', min: -3, max: 3, paso: .1, u: 'm/s', d: 1 },
      { id: 'e', t: 'r', n: 'Rebote e (0 pegados, 1 elástico)', min: 0, max: 1, paso: .05, d: 2 },
      { id: 'casco', t: 's', n: 'Casco para el huevo' },
      { id: 'lanzar', t: 'b', n: 'Lanzar', pri: true }],
    poner,
    estado() {
      return { ...val, v1f: res.v1f, v2f: res.v2f, p: res.p, pf: res.pf, Ei: res.Ei, Ef: res.Ef, perdida: res.perdida, lanzamientos, fuerza: res.fuerza, chocan: res.chocan, choco: s.hubo, huevoRoto: s.roto, fuerzaHuevo: s.fh, huevosSanos, roturas, golpeado: s.golpeado };
    },
    lecturas() {
      return [['p total antes → después', `${fmt(res.p, 2)} → ${s.hubo ? fmt(res.pf, 2) : '?'} kg·m/s`], ['v₁ después', s.hubo ? `${fmt(res.v1f, 2)} m/s` : '?'], ['v₂ después', s.hubo ? `${fmt(res.v2f, 2)} m/s` : '?'],
        ['Energía perdida', s.hubo ? `${fmt(res.perdida, 0)} %` : '?'], ['Fuerza pico entre carros', s.hubo ? `${fmt(res.fuerza, 1)} N` : '—'], ['Golpe al huevo', s.golpeado ? `${fmt(s.fh, 1)} N · ${s.roto ? 'roto' : 'sano'}` : '—']];
    },
    grafica: {
      titulo: 'Fuerza del choque en el tiempo', leyenda: [['entre carros', '#ffd45e'], ['sobre el huevo', '#ff8a72'], ['límite de la cáscara', '#ffffff']],
      dibujar(g, w, h) {
        const x0 = 30, yb = h - 20, ax = w - x0 - 78, dur = Math.max(res.dt * 1.5, .06), pico = Math.max(res.fuerza, 1) * 1.15;
        g.strokeStyle = 'rgba(170,190,220,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 4); g.lineTo(x0, yb); g.lineTo(x0 + ax, yb); g.stroke();
        g.fillStyle = '#dfe7ef'; g.font = '600 10px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText(`${fmt(pico, 0)} N`, 0, 10); g.fillText(`${fmt(dur * 1000, 0)} ms`, x0 + ax - 30, h - 6);
        if (s.hubo) { const hasta = s.fase === 'corriendo' ? lim(s.t - s.tc, 0, dur) : dur; g.fillStyle = 'rgba(255,212,94,.3)'; g.strokeStyle = '#ffd45e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yb); for (let i = 0; i <= 60; i++) { const t = i / 60 * hasta; g.lineTo(x0 + (t + dur * .1) / (dur * 1.1) * ax, yb - M.durante(val, res, t).F / pico * (yb - 10)); } g.lineTo(x0 + (hasta + dur * .1) / (dur * 1.1) * ax, yb); g.fill(); g.stroke(); }
        const bx = w - 50, esc2 = Math.max(M.HUEVO.limite * 1.6, s.fh * 1.1), yl = yb - M.HUEVO.limite / esc2 * (yb - 10);
        g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, 4, 28, yb - 4); g.fillStyle = s.roto ? '#ff5a3c' : '#7dffa8'; const hb = lim(s.fh / esc2, 0, 1) * (yb - 10); g.fillRect(bx, yb - hb, 28, hb);
        g.strokeStyle = '#fff'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(bx - 8, yl); g.lineTo(bx + 36, yl); g.stroke(); g.setLineDash([]); g.fillStyle = '#dfe7ef'; g.textAlign = 'center'; g.fillText(s.golpeado ? `${fmt(s.fh, 0)} N` : 'huevo', bx + 14, h - 6); g.fillText(`${M.HUEVO.limite} N`, bx + 14, yl - 4); g.textAlign = 'left';
      }
    },
    presionar() { return false; },
    tocar(ray) {
      const h = ray.intersectObjects([c1.g, c2.g], true)[0]; if (!h) return;
      let o = h.object, enHuevo = false, enRes = false; while (o) { if (o === huevo || o === roto) enHuevo = true; if (o === c1.res || o === c2.res) enRes = true; if (o === c2.g) return enRes ? 'resorte' : 'carro2'; o = o.parent; }
      return enHuevo ? 'huevo' : enRes ? 'resorte' : 'carro1';
    },
    sobre(ray) { return ray.intersectObjects([c1.g, c2.g], true).length > 0; },
    camaraPropia(cam, dt) {
      if (esc.toma !== camaras.huevo) return; const meta = s.x1 * S - s.x0; sig = mez(sig, meta, 1 - Math.exp(-Math.max(dt, .001) * 14)); cam.position.x += sig; cam.lookAt(esc.orb.m.x + sig, esc.orb.m.y, esc.orb.m.z);
    },
    tick(dt, t) {
      mot.userData.u.t.value = t;
      // cámara lenta alrededor del impacto
      let ritmo = 1; if (s.fase === 'corriendo' && res.chocan) { const ct = s.t - s.tc; if (ct > -.035 && ct < res.dt + .06) ritmo = .05; else if (ct > -.12 && ct < res.dt + .12) ritmo = .25; }
      if (s.fase === 'corriendo') {
        let resto = dt * ritmo; while (resto > 1e-9 && s.fase === 'corriendo') { const h = Math.min(.001, resto); avanzarSim(h); resto -= h; }
        if (s.fase === 'fin') refrescar();
        if (s.hubo && s.t - s.tc < res.dt) { pulso.push(s.F); }
      }
      colocar(dt);
      lenta.visible = ritmo < .1; if (lenta.visible) { lenta.escribe('CÁMARA LENTA ×0.05', '#ffd45e'); lenta.position.set(lim(sal.xc * S, -3, 3), .24, .85); }
      // destello y onda en el punto de contacto
      const xm = (s.x1 + s.x2) / 2 * S, fk = res.fuerza ? s.F / res.fuerza : 0, ct = s.t - s.tc;
      chispa.position.set(xm, 1.04, .25); chispa.scale.setScalar(.01 + fk * lim(.4 + res.fuerza / 60, .4, 1.3)); chispa.material.opacity = fk * .8; chispa.visible = fk > .01;
      const ko = s.hubo && ct < res.dt + .02 ? lim(ct / (res.dt + .02), 0, 1) : 1; onda.visible = ko > 0 && ko < 1; onda.position.set(xm, 1.04, .2); onda.scale.setScalar(.1 + ko * lim(.25 + res.fuerza / 200, .25, .6)); onda.material.opacity = (1 - ko) * .8;
      for (const p of trozos) if (p.vida > 0) { const h = dt * Math.max(ritmo, .15); p.v.y -= 5 * h; p.m.position.addScaledVector(p.v, h); p.m.rotation.x += h * 9; p.m.rotation.z += h * 6; p.vida -= h * .5; if (p.m.position.y < .03) { p.m.position.y = .03; p.v.set(0, 0, 0); } if (p.vida <= 0) p.m.visible = false; }
      // chorritos de aire bajo los carros
      for (let i = 0; i < NA; i++) { const x = (i < NA / 2 ? s.x1 : s.x2) * S, k = (t * (.9 + (i % 7) * .08) + i * .137) % 1, lado = i % 2 ? 1 : -1, u = ((i * 37) % 55) / 55 - .5; aireP[i * 3] = x + u * .85; aireP[i * 3 + 1] = .73 - k * .16; aireP[i * 3 + 2] = lado * (.34 + k * .2); }
      aireG.attributes.position.needsUpdate = true;
      leds.forEach((l, i) => { const x = i ? 2.35 : -2.35; l.material.emissiveIntensity = Math.abs(s.x1 * S - x) < .45 || Math.abs(s.x2 * S - x) < .45 ? 4 : .25; });
      piloto.material.emissiveIntensity = 1.6 + Math.sin(t * 3) * .4;
    }
  };
}
