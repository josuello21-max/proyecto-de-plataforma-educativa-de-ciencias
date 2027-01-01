// Banco de pruebas a orillas del canal: un motor de pistón cortado por la mitad (pistón, biela, cigüeñal,
// levas, válvulas y combustión) y el mismo mecanismo puesto al revés como compresor de un refrigerador.
// Los números salen de js/modelos/motor.js. La animación va 40 veces más despacio que el motor.
import { azar, lim, mez, suave, fmt, lienzo, matriz, detallar, instancias, colorear, ruido, fbm, unir, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { copaHojas, materialCopa } from '../motor/vegetacion.js';
import { cielo, polvo } from '../motor/cielo.js';
import { torno } from '../motor/laboratorio.js';
import * as M from '../modelos/motor.js';

const CY = 1.35, RM = .6, BIELA = 1.7, BORE = .75, TECHO = 4.3, Y0 = .6, RAD = Math.PI / 180;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(17), tiempo = { value: 0 };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const pint = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, metalness: .25, clearcoat: .7, clearcoatRoughness: .25, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const curva = pts => new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal');
  const caño = (pts, r, mat, padre = escena) => pon(new THREE.TubeGeometry(curva(pts), 64, r, 16), mat, 0, 0, 0, padre);
  const caja = (w, h, d, r = .04) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * .8, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r); };

  // ——— Luz y cielo de tarde sobre el canal ———
  const SOL = V(-.55, .55, .62).normalize();
  escena.fog = new THREE.FogExp2(0xcdd3d6, .0055); esc.camara.far = 900; esc.bloom.strength = .3; esc.bloom.threshold = 1.25; esc.dof.uniforms.uAp.value = .28; esc.fin.uniforms.uTinte.value.set(1.04, 1, .95); esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uVin.value = .46; esc.lims = { phMax: 1.54, dMax: 20 };
  escena.environment = esc.entorno({ arriba: 0x8fb4dc, abajo: 0x6a5844, luces: [[-16, 12, 12, 9, 9, 0xffdcae, 7], [14, 5, 8, 4, 12, 0xcfe4ff, 2.2], [0, 14, -6, 20, 4, 0xffffff, 1.2]], fuerza: .8 }); escena.environmentIntensity = .7;
  escena.add(cielo({ cenit: 0x2f6cb4, horizonte: 0xf0dcc0, sol: [-.6, .28, -.7], colSol: 0xffcf90, brillo: 1, nubes: .85, radio: 400 }));
  const L = new THREE.DirectionalLight(0xffd7a4, 3.4); L.position.copy(SOL).multiplyScalar(24); L.target.position.set(0, 2, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -6, near: 6, far: 50 }); L.shadow.bias = -.0004; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0x9fc6ff, 1.1); contra.position.set(8, 6, -6);
  escena.add(L, L.target, contra, new THREE.HemisphereLight(0xc4ddf6, 0x76604a, .6));

  // ——— Muelle de concreto, borda y canal ———
  const concreto = detallar(std(0x8e887c, { roughness: .9 }), { escala: 1.1, relieve: .025, color2: 0x6c675e, contraste: 1.3, extra: 'float ju=smoothstep(.014,0.,min(abs(fract(vObj.x/2.6+.5)-.5)*2.6,abs(fract(vObj.z/2.6+.5)-.5)*2.6));diffuseColor.rgb*=(1.-.45*ju)*(.82+.36*vnoise(vObj*19.));diffuseColor.rgb*=1.-.25*smoothstep(.55,.8,fbm(vObj*.9+3.));' });
  pon(new THREE.BoxGeometry(44, .9, 16), concreto, 0, -.45, 3.4);
  const franja = lienzo(1024, 64, (g, w, h) => { g.fillStyle = '#e3b01c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a17'; for (let x = -64; x < w; x += 128) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 64, h); g.lineTo(x + 128, 0); g.lineTo(x + 64, 0); g.fill(); } });
  franja.wrapS = THREE.RepeatWrapping; franja.repeat.x = 5;
  pon(new THREE.PlaneGeometry(40, .35).rotateX(-Math.PI / 2), std(0xffffff, { map: franja, roughness: .8 }), 0, .004, -4.1);
  const hierro = std(0x2a2f34, { metalness: .7, roughness: .48 });
  for (let x = -16; x <= 16; x += 3.2) pon(torno([[0, 0], [.24, 0], [.2, .08], [.14, .35], [.22, .5], [.2, .58], [0, .62]], 20), hierro, x, 0, -4.4);
  const aguaM = std(0x1f6f74, { roughness: .12, metalness: .25, envMapIntensity: 1.4 });
  aguaM.onBeforeCompile = s => { s.uniforms.t = tiempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;${GLSL_RUIDO}`).replace('#include <normal_fragment_maps>', `{vec2 p=vW.xz*vec2(.55,.9);float e=.15;float a=fbm(vec3(p,t*.25)),bx=fbm(vec3(p+vec2(e,0.),t*.25)),bz=fbm(vec3(p+vec2(0.,e),t*.25));vec3 nw=normalize(vec3((a-bx)*1.3,1.,(a-bz)*1.3));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`); };
  pon(new THREE.PlaneGeometry(700, 300).rotateX(-Math.PI / 2), aguaM, 0, -.8, -154.6).castShadow = false;
  // orilla de enfrente: cerros con selva
  const cerro = (z, alto, color, s) => { const g = new THREE.PlaneGeometry(420, 1, 220, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setY(i, alto * (.55 + .8 * fbm(p.getX(i) * .025 + s, s) + .08 * ruido(p.getX(i) * .4, s))); else p.setY(i, -1); } pon(g, new THREE.MeshBasicMaterial({ color }), 0, 0, z).castShadow = false; };
  cerro(-95, 13, 0x4c7163, 3); cerro(-70, 6.5, 0x2f5540, 9);
  const copa = copaHojas({ tarjetas: 40, alto: 1, tam: .68 });
  const selva = instancias(copa, materialCopa({ mece: 0 }), 260, (i, m) => { const x = -110 + R() * 220; return matriz(x, -.2 + R() * 1.1, -62 - R() * 5, 0, R() * 6, 0, .8 + R() * 1.2, .7 + R() * 1.3, 1); }, { sombra: false });
  colorear(selva, (i, c) => c.setHSL(.27 + R() * .08, .42, .13 + R() * .1)); escena.add(selva);
  // barco portacontenedores que cruza despacio
  const barco = grupo(0, -.8, -40);
  const casco = new THREE.Shape([[-11, 0], [9.5, 0], [12, 2.4], [-11.5, 2.4]].map(p => new THREE.Vector2(...p)));
  pon(new THREE.ExtrudeGeometry(casco, { depth: 3, bevelEnabled: false }), std(0x232a36, { roughness: .5 }), 0, .4, -1.5, barco);
  pon(new THREE.BoxGeometry(21, .5, 3.05), std(0x8c2e22, { roughness: .6 }), -.6, .25, 0, barco);
  const cont = instancias(new THREE.BoxGeometry(1.9, .85, 1.3), std(0xffffff, { roughness: .6 }), 54, (i, m) => matriz(-6.6 + (i % 9) * 1.96, 3.25 + (i / 18 | 0) * .87 - (i % 5 === 0 && i > 35 ? 40 : 0), (i / 9 | 0) % 2 ? .68 : -.68), { sombra: false });
  colorear(cont, (i, c) => c.set([0xb23b2c, 0x2b6f9e, 0x2f8a5e, 0xd08a23, 0x9aa1a6, 0x7b3f7a][(i * 7 + (i >> 2)) % 6])); barco.add(cont);
  pon(new THREE.BoxGeometry(1.8, 3, 2.6), std(0xe9e6dc), -9.6, 4.3, 0, barco); pon(new THREE.BoxGeometry(2.1, .35, 2.9), std(0x27343f), -9.6, 5.5, 0, barco);

  // ——— Soporte del banco de pruebas ———
  const amarillo = pint(0xd49a18, { metalness: .4, roughness: .45 });
  for (const x of [-1.15, 1.15]) { pon(caja(.32, Y0 + .06, 2.4), amarillo, x, (Y0 + .06) / 2, -.55); pon(caja(.62, .1, 2.7), hierro, x, .05, -.55); }
  for (const z of [.25, -1.5]) pon(new THREE.BoxGeometry(2.3, .16, .16), amarillo, 0, .3, z);

  // ——— Materiales de corte ———
  const rayado = base => { const t = lienzo(128, 128, (g) => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(40,40,45,.33)'; g.lineWidth = 3; for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 2.2); return std(0xffffff, { map: t, roughness: .45, metalness: .35 }); };
  const corteBloque = rayado('#b9bdc2'), ladoBloque = pint(0x3f6f8c, { metalness: .45, roughness: .4 }), corteCulata = rayado('#c9c2b4'), corteCarter = rayado('#a9adb3');
  const acero = std(0xe2e6ea, { metalness: 1, roughness: .24 }), aceroO = std(0x8d949c, { metalness: .95, roughness: .34 }), aluminio = std(0xd6d3cc, { metalness: .8, roughness: .4 }), negro = std(0x17191c, { roughness: .6, metalness: .3 });
  const motor = grupo(0, Y0, 0);
  const corte = (pts, curvas, prof, mats, padre = motor, hoyos = []) => { const s = new THREE.Shape(); curvas(s); for (const h of hoyos) s.holes.push(h); return pon(new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -prof), mats, 0, 0, 0, padre); };
  const redondo = (x0, y0, x1, y1, r) => { const p = new THREE.Path(); p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); return p; };
  // paredes del cilindro con camisa de agua
  const aguaCam = std(0x2aa7e0, { roughness: .15, emissive: 0x0b5f93, emissiveIntensity: .8 });
  for (const s of [-1, 1]) {
    const a = s < 0 ? -1.3 : BORE, b = s < 0 ? -BORE : 1.3;
    corte(0, q => { q.moveTo(a, 2.05); q.lineTo(b, 2.05); q.lineTo(b, TECHO); q.lineTo(a, TECHO); }, .85, [corteBloque, ladoBloque], motor, [redondo(s < 0 ? -1.16 : .92, 2.45, s < 0 ? -.92 : 1.16, 4.17, .1)]);
    pon(new THREE.PlaneGeometry(.26, 1.74), aguaCam, s * 1.04, 3.31, -.07, motor);
    for (let i = 0; i < 6; i++) pon(new THREE.BoxGeometry(.07, .1, .8), ladoBloque, s * 1.33, 2.35 + i * .33, -.43, motor);
  }
  // interior del cilindro (media camisa rectificada)
  const camisa = std(0x6d747c, { metalness: .85, roughness: .38, side: THREE.BackSide });
  pon(new THREE.CylinderGeometry(BORE, BORE, TECHO - 2.05, 48, 1, true, Math.PI / 2, Math.PI), camisa, 0, (TECHO + 2.05) / 2, 0, motor);
  // cárter
  corte(0, q => { q.moveTo(-1.5, .02); q.lineTo(1.5, .02); q.lineTo(1.5, 1.75); q.lineTo(1.3, 2.05); q.lineTo(BORE, 2.05); q.lineTo(BORE, 2.01); const a0 = Math.asin((2.01 - CY) / 1.0); q.lineTo(Math.cos(a0), 2.01); q.absarc(0, CY, 1.0, a0, Math.PI - a0, true); q.lineTo(-BORE, 2.01); q.lineTo(-BORE, 2.05); q.lineTo(-1.3, 2.05); q.lineTo(-1.5, 1.75); }, .9, [corteCarter, ladoBloque]);
  pon(new THREE.CircleGeometry(1.06, 48), std(0x2b3137, { metalness: .6, roughness: .55 }), 0, CY, -.84, motor);
  const aceite = new THREE.MeshPhysicalMaterial({ color: 0xc8860f, roughness: .06, transparent: true, opacity: .65, clearcoat: 1 });
  corte(0, q => { const a = Math.PI * 1.5, d = .62; q.moveTo(Math.cos(a - d) * .99, CY + Math.sin(a - d) * .99); q.absarc(0, CY, .99, a - d, a + d, false); }, .1, aceite).position.z = .012;
  // culata con los conductos de admisión y escape
  const culataM = [corteCulata, ladoBloque];
  for (const s of [-1, 1]) corte(0, q => { q.moveTo(s * 1.3, TECHO); q.lineTo(s * .65, TECHO); q.quadraticCurveTo(s * .65, 4.62, s * 1.3, 4.66); q.lineTo(s * 1.3, TECHO); }, .85, culataM);
  corte(0, q => { q.moveTo(-1.3, 5.04); q.quadraticCurveTo(-.09, 5.06, -.09, TECHO); q.lineTo(.09, TECHO); q.quadraticCurveTo(.09, 5.06, 1.3, 5.04); q.lineTo(1.3, 5.28); q.lineTo(-1.3, 5.28); q.lineTo(-1.3, 5.04); }, .85, culataM);
  const fondoPuerto = (s, color, em) => { const q = new THREE.Shape(); q.moveTo(s * .09, TECHO); q.quadraticCurveTo(s * .09, 5.06, s * 1.3, 5.04); q.lineTo(s * 1.3, 4.66); q.quadraticCurveTo(s * .65, 4.62, s * .65, TECHO); return pon(new THREE.ShapeGeometry(q, 24), std(color, { roughness: .6, emissive: color, emissiveIntensity: em, side: THREE.DoubleSide }), 0, 0, -.5, motor); };
  const puertoA = fondoPuerto(-1, 0x1d5f8f, .35), puertoE = fondoPuerto(1, 0x8a3a1a, .35);

  // ——— Pistón, biela, cigüeñal y volante ———
  const piston = grupo(0, 0, 0, motor);
  const perfilPiston = s => { s.moveTo(-.735, -.32); s.lineTo(-.54, -.32); s.lineTo(-.54, .15); s.lineTo(.54, .15); s.lineTo(.54, -.32); s.lineTo(.735, -.32); s.lineTo(.735, .35); s.lineTo(-.735, .35); };
  corte(0, perfilPiston, .07, [rayado('#e6e0d2'), aluminio], piston);
  pon(new THREE.CylinderGeometry(.735, .735, .67, 48, 1, true, Math.PI / 2, Math.PI), std(0xcfccc4, { metalness: .8, roughness: .36, side: THREE.DoubleSide }), 0, .015, -.01, piston);
  pon(new THREE.CircleGeometry(.735, 40, 0, Math.PI), aluminio, 0, .35, 0, piston).rotation.x = -Math.PI / 2;
  for (const y of [.27, .18, .07]) { pon(new THREE.TorusGeometry(.74, .017, 6, 48, Math.PI), negro, 0, y, 0, piston).rotation.x = -Math.PI / 2; for (const x of [-.71, .71]) pon(new THREE.BoxGeometry(.07, .035, .02), negro, x, y, .012, piston); }
  pon(new THREE.CylinderGeometry(.12, .12, .5, 24).rotateX(Math.PI / 2), acero, 0, 0, -.1, piston); pon(new THREE.CircleGeometry(.055, 20), negro, 0, 0, .152, piston);
  const biela = grupo(0, 0, .06, motor);
  { const s = new THREE.Shape(); s.moveTo(-.16, .2); s.lineTo(-.09, BIELA - .14); s.absarc(0, BIELA, .17, Math.PI + .9, -.9, true); s.lineTo(.16, .2); s.absarc(0, 0, .26, .87, Math.PI - .87, true); const h1 = new THREE.Path(); h1.absarc(0, 0, .15, 0, 7, false); const h2 = new THREE.Path(); h2.absarc(0, BIELA, .11, 0, 7, false); const h3 = redondo(-.035, .42, .035, BIELA - .35, .03); s.holes.push(h1, h2, h3); pon(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -.05), std(0xb8c0c9, { metalness: 1, roughness: .3 }), 0, 0, 0, biela); }
  const ciguenal = grupo(0, CY, 0, motor);
  { const s = new THREE.Shape(); s.moveTo(-.2, RM); s.absarc(0, RM, .2, Math.PI, 0, true); s.lineTo(.27, .05); s.lineTo(.6, -.1); s.absarc(0, -.05, .66, -.07, Math.PI + .07, true); s.lineTo(-.27, .05); s.lineTo(-.2, RM); pon(new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 32 }).translate(0, 0, -.28), std(0x6f7781, { metalness: .95, roughness: .35 }), 0, 0, 0, ciguenal); }
  pon(new THREE.CylinderGeometry(.14, .14, .34, 24).rotateX(Math.PI / 2), acero, 0, RM, .03, ciguenal); pon(new THREE.CircleGeometry(.06, 20), hierro, 0, RM, .202, ciguenal);
  pon(new THREE.CylinderGeometry(.21, .21, .3, 28).rotateX(Math.PI / 2), acero, 0, 0, -.1, ciguenal); pon(new THREE.CylinderGeometry(.13, .13, 1.4, 20).rotateX(Math.PI / 2), aceroO, 0, 0, -.75, ciguenal);
  pon(new THREE.BoxGeometry(.05, .28, .02), negro, 0, -.06, .055, ciguenal);
  const volante = grupo(0, CY, -1.35, motor);
  pon(new THREE.TorusGeometry(1.76, .15, 16, 80), pint(0xb5361f, { metalness: .5 }), 0, 0, 0, volante);
  for (let i = 0; i < 6; i++) pon(new THREE.BoxGeometry(.13, 1.72, .1), pint(0xb5361f, { metalness: .5 }), Math.sin(i * Math.PI / 3) * .88, Math.cos(i * Math.PI / 3) * .88, 0, volante).rotation.z = -i * Math.PI / 3;
  pon(new THREE.CylinderGeometry(.32, .32, .26, 28).rotateX(Math.PI / 2), aceroO, 0, 0, 0, volante);

  // ——— Válvulas, resortes, levas, bujía y correa ———
  const levaGeo = (() => { const s = new THREE.Shape(); s.moveTo(-.165, -.05); s.quadraticCurveTo(-.08, -.36, 0, -.36); s.quadraticCurveTo(.08, -.36, .165, -.05); s.absarc(0, 0, .172, -.29, Math.PI + .29, false); return new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -.1); })();
  const helice = (() => { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * 5 * 6.2832; pts.push([Math.cos(a) * .15, i / 160 * .42, Math.sin(a) * .15]); } return new THREE.TubeGeometry(curva(pts), 220, .028, 8); })();
  const valvula = (x, color) => {
    const g = grupo(x, 0, 0, motor), v = grupo(0, 0, 0, g);
    pon(torno([[0, 0], [.25, 0], [.265, .025], [.2, .06], [.09, .1], [.05, .18], [.05, 1.42], [0, 1.42]], 36), std(color, { metalness: .9, roughness: .3 }), 0, TECHO, 0, v);
    pon(new THREE.CylinderGeometry(.18, .14, .09, 28), aceroO, 0, TECHO + 1.43, 0, v);
    const r = pon(helice, std(0xf0c24a, { metalness: .85, roughness: .32 }), 0, 5.28, 0, g);
    const leva = grupo(0, TECHO + 1.83, 0, motor); pon(levaGeo, std(0xc9ced4, { metalness: 1, roughness: .28 }), 0, 0, 0, leva); const eje = pon(new THREE.CylinderGeometry(.065, .065, 1.35, 16).rotateX(Math.PI / 2), aceroO, 0, 0, -.5, leva); pon(new THREE.CircleGeometry(.04, 16), negro, 0, 0, .115, leva);
    const polea = grupo(x, TECHO + 1.83, -1.08, motor); pon(new THREE.CylinderGeometry(.33, .33, .14, 36).rotateX(Math.PI / 2), aluminio, 0, 0, 0, polea); for (let i = 0; i < 5; i++) pon(new THREE.CircleGeometry(.065, 16), negro, Math.sin(i * 1.2566) * .19, Math.cos(i * 1.2566) * .19, .075, polea);
    return { g, v, r, leva, polea };
  };
  const vA = valvula(-.37, 0x9fc4df), vE = valvula(.37, 0xd9a58a);
  const poleaC = grupo(0, CY, -1.08, motor); pon(new THREE.CylinderGeometry(.22, .22, .14, 32).rotateX(Math.PI / 2), aluminio, 0, 0, 0, poleaC); pon(new THREE.BoxGeometry(.06, .34, .02), negro, 0, 0, .08, poleaC);
  const correaC = new THREE.CatmullRomCurve3([[-.22, CY], [-.6, 3.6], [-.7, 6.13], [-.37, 6.48], [0, 6.3], [.37, 6.48], [.7, 6.13], [.6, 3.6], [.22, CY], [0, CY - .23]].map(p => V(p[0], p[1], -1.08)), true, 'centripetal');
  const correa = pon(new THREE.TubeGeometry(correaC, 160, .04, 8, true), negro, 0, 0, 0, motor);
  const ND = 60, dientes = instancias(new THREE.BoxGeometry(.06, .1, .12), std(0x3a3d42, { roughness: .8 }), ND, () => null, { sombra: false }); motor.add(dientes); dientes.frustumCulled = false;
  const bujia = grupo(0, 0, 0, motor);
  pon(torno([[0, 4.25], [.03, 4.25], [.035, 4.33], [.075, 4.36], [.075, 4.6], [0, 4.6]], 24), aceroO, 0, 0, .03, bujia);
  pon(new THREE.CylinderGeometry(.11, .11, .14, 6), acero, 0, 4.65, .03, bujia);
  pon(torno([[0, 4.72], [.075, 4.72], [.07, 5.25], [.085, 5.3], [.07, 5.34], [.085, 5.38], [.07, 5.42], [.05, 5.5], [0, 5.5]], 24), pint(0xf4f1e8, { metalness: 0 }), 0, 0, .03, bujia);
  pon(new THREE.CylinderGeometry(.05, .05, .1, 12), acero, 0, 5.55, .03, bujia);
  caño([[0, 5.6, .03], [0, 6.0, .22], [-.5, 6.5, .1], [-1.5, 6.2, -.6], [-1.9, 5.2, -1]], .045, std(0xc2281a, { roughness: .5 }), bujia);
  const electrodo = pon(new THREE.BoxGeometry(.1, .02, .02), aceroO, .03, 4.21, .03, bujia);

  // ——— Múltiples de admisión y escape (comunes a las dos máquinas) ———
  const azulP = pint(0x2474a8), rojoP = pint(0xa9502c, { roughness: .55 }), cobre = std(0xc67a45, { metalness: 1, roughness: .3 });
  for (const [s, mat] of [[-1, azulP], [1, rojoP]]) { pon(new THREE.CylinderGeometry(.3, .3, .1, 32).rotateZ(Math.PI / 2), aceroO, s * 1.34, 4.85, -.28, motor); }

  // ——— Lado del motor: filtro, escape y radiador ———
  const soloMotor = grupo(0, Y0, 0), soloNevera = grupo(0, Y0, 0);
  caño([[-1.36, 4.85, -.28], [-1.75, 4.85, -.28], [-2.05, 4.75, -.28]], .21, azulP, soloMotor);
  pon(torno([[0, 0], [.46, 0], [.5, .05], [.5, .45], [.46, .5], [0, .5]], 36).rotateZ(Math.PI / 2), pint(0x22282e), -2.0, 4.72, -.28, soloMotor);
  for (let i = 0; i < 5; i++) pon(new THREE.TorusGeometry(.505, .012, 6, 40).rotateY(Math.PI / 2), aceroO, -2.08 - i * .09, 4.72, -.28, soloMotor);
  const escapeC = [[1.36, 4.85, -.28], [1.8, 4.9, -.3], [2.05, 5.4, -.45], [2.1, 6.3, -.7], [2.15, 6.9, -.8]];
  caño(escapeC, .2, rojoP, soloMotor); pon(new THREE.CylinderGeometry(.3, .3, .8, 28), pint(0x4a4f55, { roughness: .6 }), 2.09, 6.05, -.65, soloMotor).rotation.set(-.2, 0, -.07);
  // radiador con ventilador
  const radiador = grupo(3.35, 0, -.35, soloMotor); radiador.rotation.y = -.28;
  for (const y of [.75, 3.25]) pon(caja(1.7, .34, .42, .08), pint(0x20262c), 0, y, 0, radiador);
  for (const x of [-.82, .82]) pon(new THREE.BoxGeometry(.07, 2.2, .34), aceroO, x, 2, 0, radiador);
  for (const x of [-.6, .6]) pon(new THREE.BoxGeometry(.14, .8, .4), hierro, x, .2 - Y0 / 2, 0, radiador).scale.y = 1.1;
  radiador.add(instancias(new THREE.BoxGeometry(.035, 2.18, .22), std(0xc9a24e, { metalness: .85, roughness: .45 }), 25, i => matriz(-.75 + i * .0625, 2, 0)));
  radiador.add(instancias(new THREE.BoxGeometry(1.56, .012, .24), std(0x8d949c, { metalness: .8, roughness: .4 }), 28, i => matriz(0, .98 + i * .076, 0)));
  pon(new THREE.TorusGeometry(.74, .06, 12, 56), hierro, 0, 2, .22, radiador);
  const ventilador = grupo(0, 2, .22, radiador); pon(new THREE.CylinderGeometry(.14, .14, .12, 24).rotateX(Math.PI / 2), acero, 0, 0, .02, ventilador);
  for (let i = 0; i < 6; i++) { const a = grupo(0, 0, 0, ventilador); a.rotation.z = i * Math.PI / 3; const asp = new THREE.Shape(); asp.moveTo(-.05, .1); asp.quadraticCurveTo(-.24, .45, -.12, .68); asp.quadraticCurveTo(.1, .74, .18, .6); asp.quadraticCurveTo(.12, .35, .05, .1); pon(new THREE.ShapeGeometry(asp), std(0x2e3a44, { metalness: .5, roughness: .45, side: THREE.DoubleSide }), 0, 0, 0, a).rotation.y = .45; }
  const aguaC = [[1.28, 3.9, -.5], [1.9, 4.0, -.5], [2.4, 3.6, -.45], [2.75, 3.3, -.2]], aguaF = [[2.75, .75, -.2], [2.1, .75, -.2], [1.75, 1.6, -.5], [1.55, 2.35, -.5], [1.28, 2.5, -.5]];
  caño(aguaC, .11, pint(0xb33a2c, { roughness: .5 }), soloMotor); caño(aguaF, .11, azulP, soloMotor);

  // ——— Lado del refrigerador: condensador, válvula de expansión, nevera y tubos ———
  const tuboC = [[1.36, 4.85, -.28], [1.85, 4.9, -.2], [2.15, 4.7, 0]];
  const serp = (x0, x1, y0, y1, vueltas, z) => { const pts = [], h = (y0 - y1) / vueltas; for (let i = 0; i <= vueltas; i++) { const y = y0 - i * h, a = i % 2 ? x1 : x0, b = i % 2 ? x0 : x1; pts.push([a, y, z], [mez(a, b, .15), y, z], [mez(a, b, .5), y, z], [mez(a, b, .85), y, z], [b, y, z]); if (i < vueltas) pts.push([b + Math.sign(b - a) * .11, y - h / 2, z]); } return pts; };
  const condPts = serp(2.15, 2.95, 4.7, 1.5, 9, 0);
  const condM = pint(0xc4432a, { roughness: .4 }); condM.emissive.set(0x7a1a08); condM.emissiveIntensity = .5;
  pon(new THREE.TubeGeometry(curva(tuboC.concat(condPts.slice(1))), 600, .075, 10), condM, 0, 0, 0, soloNevera);
  for (let i = 0; i < 7; i++) pon(new THREE.CylinderGeometry(.012, .012, 3.5, 6), negro, 2.2 + i * .117, 3.1, -.09, soloNevera);
  for (const x of [2.1, 3.0]) pon(new THREE.BoxGeometry(.07, 4.6, .07), hierro, x, 1.7, -.12, soloNevera);
  const liquidoC = [[condPts.at(-1)[0], 1.5, 0], [3.2, 1.15, .1], [3.45, 1.0, .35], [3.65, .95, .15], [3.6, 1.1, -.45]];
  caño(liquidoC, .045, cobre, soloNevera);
  pon(caja(.3, .24, .24, .05), std(0xd6a441, { metalness: 1, roughness: .28 }), 3.45, 1.0, .35, soloNevera); pon(new THREE.CylinderGeometry(.06, .06, .16, 16), hierro, 3.45, 1.19, .35, soloNevera);
  const evapPts = serp(3.6, 4.75, 1.1, 3.9, 8, -.5);
  const evapM = std(0xbfe8ff, { metalness: .5, roughness: .25, emissive: 0x2b86c9, emissiveIntensity: .45 });
  pon(new THREE.TubeGeometry(curva(evapPts), 520, .065, 10), evapM, 0, 0, 0, soloNevera);
  const succC = [evapPts.at(-1), [4.6, 4.5, -.6], [3.4, 5.9, -.9], [.4, 7.0, -1.3], [-1.7, 6.2, -1], [-2.1, 5.15, -.5], [-1.75, 4.85, -.28], [-1.36, 4.85, -.28]];
  caño(succC, .1, azulP, soloNevera);
  const esmalte = pint(0xeef2f4, { metalness: .1, roughness: .25 }), interior = std(0xdce9f0, { roughness: .5 });
  pon(new THREE.BoxGeometry(1.75, 4.1, .1), interior, 4.18, 2.05, -.72, soloNevera);
  for (const x of [3.33, 5.03]) pon(caja(.14, 4.15, 1.2, .05), esmalte, x, 2.07, -.14, soloNevera);
  pon(caja(1.84, .18, 1.22, .06), esmalte, 4.18, 4.22, -.14, soloNevera); pon(caja(1.84, .6, 1.22, .06), esmalte, 4.18, -.06, -.14, soloNevera);
  for (const y of [1.45, 2.55]) pon(new THREE.BoxGeometry(1.55, .035, .85), new THREE.MeshPhysicalMaterial({ color: 0xcfefff, roughness: .05, transparent: true, opacity: .35, clearcoat: 1 }), 4.18, y, -.2, soloNevera).castShadow = false;
  const botella = (x, y, color, k = 1) => { const b = pon(torno([[0, 0], [.14, 0], [.15, .05], [.15, .42], [.07, .58], [.065, .7], [0, .7]], 24), pint(color, { metalness: 0, roughness: .15 }), x, y, -.08, soloNevera); b.scale.setScalar(k); pon(new THREE.CylinderGeometry(.075, .075, .07, 16), pint(0x2456a8), x, y + .72 * k, -.08, soloNevera); };
  botella(3.72, 1.47, 0xf4f6f2); botella(4.1, 1.47, 0x3f9b4f, .85); botella(4.6, 2.57, 0xd8801c, .9);
  for (const [x, y, c, r] of [[4.55, 1.62, 0xd9381e, .15], [4.82, 1.6, 0xf2a019, .13], [3.75, 2.72, 0x6faa2c, .16], [4.12, 2.69, 0xeac22a, .12]]) pon(new THREE.SphereGeometry(r, 24, 16), std(c, { roughness: .4 }), x, y, -.05, soloNevera);
  pon(new THREE.BoxGeometry(.5, .3, .4), pint(0xe8c66a, { metalness: 0 }), 3.9, .42, -.15, soloNevera); pon(new THREE.SphereGeometry(.24, 24, 16), std(0x2f7a34, { roughness: .6 }), 4.6, .48, -.15, soloNevera);
  const escarcha = instancias(new THREE.IcosahedronGeometry(.028, 0), std(0xffffff, { roughness: .3, emissive: 0x99ccee, emissiveIntensity: .35 }), 260, (i, m) => { const p = evapPts[(i * 7) % evapPts.length]; return matriz(p[0] + (R() - .5) * .14, p[1] + (R() - .5) * .14, p[2] + .05 + R() * .04, R() * 3, R() * 3, 0, .6 + R()); }, { sombra: false }); soloNevera.add(escarcha);

  // ——— Flujos: partículas que recorren cada conducto ———
  const flujo = (pts, n, color, tam, padre, disp = .06) => {
    const c = curva(pts), lut = c.getSpacedPoints(200), pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: texturaPunto(), color, size: tam, transparent: true, depthWrite: false, depthTest: padre !== motor, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 3; padre.add(m);
    m.mover = (f, alfa = 1) => { m.visible = alfa > .02; if (!m.visible) return; for (let i = 0; i < n; i++) { const u = (((i / n + f) % 1) + 1) % 1, p = lut[Math.floor(u * 200)], k = i * 12.9; pos[i * 3] = p.x + Math.sin(k) * disp; pos[i * 3 + 1] = p.y + Math.sin(k * 1.7) * disp; pos[i * 3 + 2] = p.z + Math.cos(k * 2.3) * disp; } g.attributes.position.needsUpdate = true; m.material.opacity = alfa; };
    return m;
  };
  const entra = flujo([[-1.55, 4.86, -.1], [-1.05, 4.86, .02], [-.65, 4.75, .06], [-.52, 4.45, .08], [-.55, 4.2, .02], [-.3, 3.6, -.1]], 70, 0x8fe0ff, .13, motor);
  const sale = flujo([[.3, 3.7, -.1], [.55, 4.18, .02], [.52, 4.45, .08], [.65, 4.75, .06], [1.05, 4.86, .02], [1.55, 4.86, -.1]], 70, 0xd8a27a, .13, motor);
  const humo = flujo([[2.15, 6.9, -.8], [2.2, 7.3, -.85], [2.5, 7.8, -.9], [2.9, 8.1, -1]], 34, 0x9a8f86, .34, soloMotor, .14);
  const fAguaC = flujo(aguaC.map(p => [p[0], p[1], p[2] + .13]), 16, 0xff9a7a, .09, soloMotor, .02), fAguaF = flujo(aguaF.map(p => [p[0], p[1], p[2] + .13]), 22, 0x8fd4ff, .09, soloMotor, .02);
  const fCond = flujo(condPts.map(p => [p[0], p[1], .09]), 90, 0xffb45e, .1, soloNevera, .015), fLiq = flujo(liquidoC.map(p => [p[0], p[1], p[2] + .08]), 14, 0xffe08a, .09, soloNevera, .01), fEvap = flujo(evapPts.map(p => [p[0], p[1], -.4]), 70, 0x7fd8ff, .1, soloNevera, .015), fSucc = flujo(succC.map(p => [p[0], p[1], p[2] + .12]), 60, 0x9fd8ff, .1, soloNevera, .015);
  const calorM = flujo([[3.5, 2.3, -.2], [3.75, 2.9, 0], [3.6, 3.4, -.3]], 1, 0x000000, .01, soloNevera); calorM.visible = false;

  // ——— Gas en el cilindro, chispa y llama ———
  const NG = 420, gp = new Float32Array(NG * 3), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const semillas = Array.from({ length: NG }, () => { const x = (R() * 2 - 1) * .7; return [x, R(), -R() * Math.sqrt(.5 - x * x * .999), R() * 20]; });
  const gasPts = new THREE.Points(gg, new THREE.PointsMaterial({ map: texturaPunto(), color: 0x88ccff, size: .1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gasPts.frustumCulled = false; gasPts.renderOrder = 4; motor.add(gasPts);
  const uG = { t: tiempo, c: { value: new THREE.Color() }, a: { value: .2 }, f: { value: 0 }, h: { value: 1 } };
  const nube = new THREE.Mesh(new THREE.PlaneGeometry(2 * BORE - .03, 1).translate(0, -.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uG, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,a,f,h;uniform vec3 c;${GLSL_RUIDO}
    void main(){vec2 p=vec2((u.x-.5)*1.5,(1.-u.y)*h);float n=fbm(vec3(p*3.5,t*1.4));vec3 col=c*(.65+.7*n);float al=a*(.65+.7*n);
    if(f>0.){float d=length(p)+ (fbm(vec3(p*5.,t*5.))-.5)*.35;float r=f*1.7;float dentro=smoothstep(r,r-.18,d);float borde=smoothstep(.22,0.,abs(d-r+.08))*step(f,.98);
     vec3 fuego=mix(vec3(2.6,.55,.05),vec3(3.2,2.2,.7),smoothstep(.45,.75,fbm(vec3(p*6.-vec2(0.,t*2.),t*3.))));col=mix(col,fuego*(1.15-.35*f),dentro);col+=vec3(.6,1.1,3.)*borde;al=mix(al,.93,max(dentro,borde));}
    gl_FragColor=vec4(col,al);}` }));
  nube.position.set(0, TECHO, -.03); nube.renderOrder = 2; motor.add(nube);
  const chispa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: new THREE.Color(5, 6, 9), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); chispa.position.set(0, 4.2, .08); chispa.renderOrder = 5; motor.add(chispa);
  const luzFuego = new THREE.PointLight(0xff9a40, 0, 5, 1.6); luzFuego.position.set(0, 4.0, .5); motor.add(luzFuego);
  const mot = polvo(140, [14, 8, 8], 0xffe6b8, .022, .35); escena.add(mot);

  // ——— Rótulos pintados en la escena ———
  const etiqueta = (x, y, z, alto, padre = escena) => { const t = lienzo(768, 128, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(alto * 6, alto, 1); s.position.set(x, y, z); s.renderOrder = 6; padre.add(s); let prev; s.escribe = (txt, color = '#fff') => { if (prev === txt + color) return; prev = txt + color; const { g } = t.userData; g.clearRect(0, 0, 768, 128); g.font = '800 66px Figtree,sans-serif'; const w = Math.min(760, g.measureText(txt).width + 60); g.fillStyle = 'rgba(12,18,28,.84)'; g.beginPath(); g.roundRect((768 - w) / 2, 14, w, 100, 50); g.fill(); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 384, 68, 720); t.needsUpdate = true; }; return s; };
  const eFase = etiqueta(0, .33, .5, .34);
  etiqueta(3.5, 4.45, 0, .33, soloMotor).escribe('radiador · foco frío', '#9fd8ff');
  etiqueta(2.5, 7.35, -.6, .33, soloMotor).escribe('escape caliente', '#ffb08a');
  etiqueta(2.6, 5.4, .1, .3, soloNevera).escribe('suelta calor', '#ffb08a');
  etiqueta(4.25, 4.75, .3, .3, soloNevera).escribe('saca calor', '#9fd8ff');

  // ——— Tablero: diagrama presión–volumen y reparto de la energía ———
  const tab = lienzo(1024, 1180, () => { });
  const tablero = grupo(-4.35, 0, -.15); tablero.rotation.y = .36;
  pon(caja(3.14, 3.6, .14, .06), pint(0x1e242c), 0, 3.35, -.09, tablero);
  pon(new THREE.PlaneGeometry(2.96, 3.412), std(0x80868e, { map: tab, roughness: .7, emissive: 0xffffff, emissiveMap: tab, emissiveIntensity: .45 }), 0, 3.35, .0, tablero).castShadow = false;
  for (const x of [-1.2, 1.2]) { pon(new THREE.CylinderGeometry(.07, .07, 1.6, 12), aceroO, x, .8, -.12, tablero); pon(caja(.55, .1, .8), hierro, x, .05, -.12, tablero); }

  // ——— Estado ———
  const val = { Tc: 700, Tf: 300, rpm: 900, modo: 'pistón', correr: true };
  let ang = 30, ciclos = 0, acumulado = 0, faseAntes = '', redibujo = 1, avisos = {}, giroV = 0, flujoT = 0;
  const datos = () => M.calcular(val);
  const girando = () => val.correr && val.rpm > 0;
  const NEV = () => val.modo === 'refrigerador';
  const colorT = (T, c) => { const k = lim((T - 300) / 600, 0, 1); if (k < .25) return c.setRGB(mez(.25, .9, k * 4), mez(.65, .75, k * 4), mez(1, .35, k * 4)); return c.setRGB(mez(.9, 1.4, (k - .25) / .75), mez(.75, .3, (k - .25) / .75), mez(.35, .05, (k - .25) / .75)); };
  const NOMBREF = { 'admisión': '1 · ADMISIÓN', 'compresión': '2 · COMPRESIÓN', 'expansión': '3 · EXPANSIÓN', 'escape': '4 · ESCAPE' };

  /** Diagrama p–V y energías; sirve para el tablero de la escena y para la gráfica del panel. */
  function diagrama(g, x0, y0, w, h, letra) {
    const pts = [], P = val.modo === 'refrigerador'; let pmax = 0;
    for (let a = 0; a <= M.periodo(val.modo); a += 3) { const q = M.gas(Math.min(a, M.periodo(val.modo) - .01), val); pts.push(q); pmax = Math.max(pmax, q.P); }
    if (!P) { const c = datos(); pmax = Math.max(pmax, c.n * M.RGAS * val.Tc / (M.V1 / c.razon)); }
    const X = v => x0 + letra * 1.6 + v / (M.V1 * 1.08) * (w - letra * 2), Y = p => y0 + h - letra * 1.5 - p / (pmax * 1.1) * (h - letra * 2.4);
    g.strokeStyle = 'rgba(190,210,235,.6)'; g.lineWidth = letra / 9; g.beginPath(); g.moveTo(x0 + letra * 1.6, y0); g.lineTo(x0 + letra * 1.6, y0 + h - letra * 1.5); g.lineTo(x0 + w, y0 + h - letra * 1.5); g.stroke();
    g.fillStyle = '#c8d6e8'; g.font = `600 ${letra}px Figtree,sans-serif`; g.textAlign = 'left'; g.fillText('presión', x0 + letra * 2, y0 + letra); g.textAlign = 'right'; g.fillText('volumen', x0 + w, y0 + h - letra * .2);
    const T = M.periodo(val.modo), col = { 'admisión': '#7de8ff', 'compresión': '#c79bff', 'expansión': '#ffb347', 'escape': '#ff7a66' };
    g.lineWidth = letra / 3.5; g.lineJoin = g.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { g.strokeStyle = col[M.fase(i * 3 - 1.5, val.modo)]; g.beginPath(); g.moveTo(X(pts[i - 1].V), Y(pts[i - 1].P)); g.lineTo(X(pts[i].V), Y(pts[i].P)); g.stroke(); }
    const q = M.gas(ang, val); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(q.V), Y(q.P), letra * .42, 0, 7); g.fill(); g.strokeStyle = '#141a22'; g.lineWidth = letra / 8; g.stroke();
    g.textAlign = 'left';
  }
  function pintarTablero() {
    const { g } = tab.userData, c = datos(); g.fillStyle = '#0e1824'; g.fillRect(0, 0, 1024, 1180);
    g.fillStyle = '#f2ead8'; g.textAlign = 'center'; g.font = '800 58px Figtree,sans-serif'; g.fillText(NEV() ? 'CICLO DEL COMPRESOR' : 'CICLO DEL MOTOR (Otto)', 512, 78);
    diagrama(g, 40, 120, 940, 560, 38);
    // reparto de energía: las barras son proporcionales a los julios por ciclo
    const tope = Math.max(c.Qc, 1), filas = NEV() ? [['Calor que saca (frío)', c.Qf, '#6fd0ff'], ['Trabajo que gasta', c.W, '#ffd45e'], ['Calor que suelta', c.Qc, '#ff7a55']] : [['Calor que entra Qc', c.Qc, '#ff7a55'], ['Trabajo útil W', c.W, '#ffd45e'], ['Calor que se bota Qf', c.Qf, '#6fd0ff']];
    filas.forEach(([n, v, col], i) => { const y = 722 + i * 104; g.textAlign = 'left'; g.font = '700 40px Figtree,sans-serif'; g.fillStyle = '#e6edf7'; g.fillText(n, 44, y + 30); g.fillStyle = col; g.fillRect(44, y + 44, lim(v / tope, 0, 1) * 760, 34); g.textAlign = 'right'; g.font = '800 46px Figtree,sans-serif'; g.fillText(`${fmt(v, 0)} J`, 984, y + 76); });
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(44, 1044, 936, 4);
    g.fillStyle = '#9dffc0'; g.font = '800 54px Figtree,sans-serif'; g.fillText(NEV() ? `COP ${fmt(c.cop, 2)}  (ideal ${fmt(c.copCarnot, 2)})` : `Rinde ${fmt(c.real, 0)} %  ·  Carnot ${fmt(c.carnot, 0)} %`, 512, 1122);
    tab.needsUpdate = true;
  }

  // ——— Mover todas las piezas según el ángulo del cigüeñal ———
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), ejeZ = V(0, 0, 1), uno = V(1, 1, 1), colG = new THREE.Color();
  function colocar(t) {
    const th = (ang % 360) * RAD, px = RM * Math.sin(th), py = CY + RM * Math.cos(th), yp = py - CY + CY + Math.sqrt(BIELA ** 2 - px ** 2), corona = yp + .35;
    piston.position.y = yp; biela.position.set(px, py, .09); biela.rotation.z = Math.atan2(px, yp - py);
    ciguenal.rotation.z = volante.rotation.z = poleaC.rotation.z = -th;
    const nev = NEV(), f = M.fase(ang, val.modo), q = M.gas(ang, val), lv = M.valvulas(ang, val.modo), a = ang % M.periodo(val.modo);
    for (const [o, lift, pico] of [[vA, lv.admision, 92], [vE, lv.escape, 628]]) {
      o.v.position.y = -.18 * lift; o.r.scale.y = 1 - .18 * lift / .45;
      o.leva.visible = o.polea.visible = !nev; o.leva.rotation.z = o.polea.rotation.z = -(ang - pico) / 2 * RAD;
    }
    correa.visible = dientes.visible = poleaC.visible = !nev; bujia.visible = !nev;
    const avance = (ang / 720) * 2.4;
    for (let i = 0; i < ND; i++) { const u = ((i / ND + avance) % 1 + 1) % 1, p = correaC.getPointAt(u), tg = correaC.getTangentAt(u); q4.setFromAxisAngle(ejeZ, Math.atan2(tg.y, tg.x)); dientes.setMatrixAt(i, m4.compose(p, q4, uno)); }
    dientes.instanceMatrix.needsUpdate = true;
    // gas
    const alto = TECHO - corona - .01, quemando = !nev && a >= 356 && a < 475, frac = quemando ? lim((a - 356) / 55, 0, 1) : 0;
    colorT(q.T, colG); if (nev) colG.setRGB(...(q.T < mez(val.Tf, val.Tc, .35) ? [.2, .65, 1] : q.T < mez(val.Tf, val.Tc, .75) ? [.9, .65, .25] : [1.4, .4, .12]));
    if (!nev && f === 'escape') colG.lerp(new THREE.Color(.4, .33, .3), .65);
    uG.c.value.copy(colG).multiplyScalar(.75); uG.a.value = lim(.14 + (q.P / 101325 - 1) * .09, .14, .52); uG.f.value = quemando ? frac * (1 - suave(440, 475, a)) : 0; uG.h.value = alto; nube.scale.y = alto;
    gasPts.material.color.copy(colG); gasPts.material.size = quemando ? .14 : .085; gasPts.material.opacity = quemando ? .9 : .8;
    const vel = Math.sqrt(q.T / 300);
    for (let i = 0; i < NG; i++) { const [x, y, z, s] = semillas[i], j = giroV * vel + s; gp[i * 3] = lim(x + Math.sin(j * 2.1) * .07, -.71, .71); gp[i * 3 + 1] = corona + .02 + lim(y + Math.sin(j * 1.7 + s) * .08, 0, 1) * (alto - .03); gp[i * 3 + 2] = z + Math.cos(j * 1.3) * .03 + .03; }
    gg.attributes.position.needsUpdate = true;
    const salta = !nev && a >= 350 && a < 372 && val.rpm > 0;
    chispa.visible = salta; chispa.scale.setScalar(.55 + Math.sin(a * 2) * .12); electrodo.material.emissive?.setRGB(0, 0, 0);
    luzFuego.intensity = quemando ? 9 * Math.sin(Math.PI * lim((a - 356) / 119, 0, 1)) : 0;
    // conductos y flujos
    entra.mover(flujoT * 1.6, lv.admision); sale.mover(flujoT * 1.6, lv.escape); sale.material.color.set(nev ? 0xffa45a : 0xd8a27a);
    puertoA.material.emissiveIntensity = .25 + lv.admision * .7; puertoE.material.emissiveIntensity = .25 + lv.escape * .9;
    ventilador.rotation.z = -flujoT * 9;
    humo.mover(flujoT * .35, girando() ? .45 : 0); fAguaC.mover(flujoT * .6, 1); fAguaF.mover(flujoT * .6, 1);
    const act = girando() ? 1 : .25; fCond.mover(flujoT * .18, act); fLiq.mover(flujoT * .5, act); fEvap.mover(flujoT * .2, act); fSucc.mover(flujoT * .22, act);
    aguaCam.emissiveIntensity = nev ? .35 : .8;
    eFase.escribe(girando() ? NOMBREF[f] + (quemando && a < 420 ? ' · ¡chispa!' : '') : `detenido · ${f}`, { 'admisión': '#7de8ff', 'compresión': '#d3b1ff', 'expansión': '#ffc46b', 'escape': '#ff9a88' }[f]);
    return f;
  }

  // ——— Cámaras ———
  const camaras = {
    inicio: { pos: [2.5, 5.3, 12.4], mira: [-.25, 3.5, 0], fov: 40, ampMax: 1.75 },
    piston: { pos: [1.4, 4.4, 9.6], mira: [0, 3.35, 0], fov: 38 },
    cilindro: { pos: [.35, 5.4, 4.9], mira: [0, 4.9, 0], fov: 37, ampMax: 1.4 },
    grafica: { pos: [-2.3, 3.7, 6.2], mira: [-4.35, 3.35, -.15], fov: 38, ampMax: 1.3 }
  };

  function cambiarModo(m) {
    val.modo = m; ang = 30; ciclos = 0; acumulado = 0; faseAntes = ''; const nev = NEV(); soloMotor.visible = !nev; soloNevera.visible = nev; redibujo = 1;
  }
  function poner(id, v) {
    if (id === 'modo') { if (!['pistón', 'refrigerador'].includes(v)) return; if (v === val.modo) return; cambiarModo(v); colocar(0); audio.efecto('enlace'); if (v === 'refrigerador' && !avisos.nev) { avisos.nev = true; avisar('El motor al revés: ahora el cigüeñal gasta trabajo para sacar calor del frío y soltarlo afuera. Las válvulas del compresor se abren solas con la presión.', 8); } return true; }
    if (id === 'correr') { val.correr = !!v; audio.efecto(val.correr ? 'compuerta' : 'clic', .4); redibujo = 1; if (val.correr && !avisos.lento) { avisos.lento = true; avisar(`Cámara lenta: el dibujo va ${M.LENTO} veces más despacio que el motor.`, 5); } return; }
    if (!M.LIM[id]) return; val[id] = lim(+v, ...M.LIM[id]); redibujo = 1; colocar(0);
    if (id === 'Tc' && !avisos.carnot) { avisos.carnot = true; avisar('Ni un motor perfecto convierte todo el calor en trabajo: el tope es 1 − Tf/Tc (Carnot).', 6); }
  }

  soloNevera.visible = false; colocar(0); pintarTablero();

  return {
    ambiente: 'canal', valores: val, camaras,
    puntos: [
      { id: 'piston', n: 'Pistón y biela', p: () => [-.45, Y0 + piston.position.y - .1, .15], cam: 'piston' },
      { id: 'valvula', n: 'Válvulas', p: [.4, Y0 + 5.75, .15], cam: 'cilindro' },
      { id: 'caliente', get n() { return NEV() ? 'Lado caliente' : 'Foco caliente: combustión'; }, p: () => NEV() ? [2.55, Y0 + 3.4, .15] : [.2, Y0 + 4.2, .15], cam: 'cilindro' },
      { id: 'frio', get n() { return NEV() ? 'Lado frío' : 'Foco frío: radiador'; }, p: () => NEV() ? [4.2, Y0 + 3.2, .1] : [3.5, Y0 + 1.4, .1], cam: 'inicio' }],
    controles: [
      { id: 'modo', t: 'o', n: 'Máquina', op: [['pistón', 'Motor'], ['refrigerador', 'Refrigerador']] },
      { id: 'Tc', t: 'r', n: 'Temperatura caliente Tc', min: 400, max: 900, paso: 10, u: 'K', d: 0 },
      { id: 'Tf', t: 'r', n: 'Temperatura fría Tf', min: 280, max: 350, paso: 5, u: 'K', d: 0 },
      { id: 'rpm', t: 'r', n: 'Vueltas por minuto', min: 0, max: 3000, paso: 100, u: 'rpm', d: 0 },
      { id: 'correr', t: 's', n: 'En marcha' }],
    poner,
    estado() {
      const c = datos(), q = M.gas(ang, val);
      return { ...val, carnot: c.carnot, real: c.real, W: c.W, Qc: c.Qc, Qf: c.Qf, fase: M.fase(ang, val.modo), ciclos, cop: c.cop, copCarnot: c.copCarnot, potencia: girando() ? c.potencia : 0, T: q.T, P: q.P, angulo: ang % M.periodo(val.modo) };
    },
    lecturas() {
      const c = datos(), q = M.gas(ang, val);
      const base = [['Tiempo del ciclo', M.fase(ang, val.modo)], ['Gas en el cilindro', `${fmt(q.T, 0)} K · ${fmt(q.P / 101325, 1)} atm`]];
      return NEV() ? base.concat([['Calor que saca por ciclo', `${fmt(c.Qf, 0)} J`], ['Trabajo que gasta', `${fmt(c.W, 0)} J`], ['COP (calor sacado ÷ trabajo)', `${fmt(c.cop, 2)} · ideal ${fmt(c.copCarnot, 2)}`], ['Ciclos vistos (cámara lenta)', `${ciclos}`]])
        : base.concat([['Límite de Carnot', `${fmt(c.carnot, 1)} %`], ['Rendimiento real', `${fmt(c.real, 1)} %`], ['Trabajo por ciclo', `${fmt(c.W, 0)} J de ${fmt(c.Qc, 0)} J`], ['Potencia · ciclos vistos', `${fmt(girando() ? c.potencia : 0, 0)} W · ${ciclos}`]]);
    },
    grafica: {
      titulo: 'Presión y volumen del gas', leyenda: [['admisión', '#7de8ff'], ['compresión', '#c79bff'], ['expansión', '#ffb347'], ['escape', '#ff7a66']],
      dibujar(g, w, h) { diagrama(g, 0, 0, w - 4, h, 10); }
    },
    presionar() { return false; },
    tocar(ray) {
      const h = ray.intersectObjects([motor, tablero, soloMotor, soloNevera].filter(o => o.visible), true).find(h => h.object.isMesh && h.object !== nube); if (!h) return;
      let o = h.object; while (o) { if (o === soloMotor) return h.point.x > 1.9 && h.point.y < 5 ? 'frio' : 'caliente'; if (o === soloNevera) return h.point.x > 3.2 ? 'frio' : 'caliente'; if (o === piston || o === biela || o === ciguenal) return 'piston'; if (o === vA.v || o === vE.v || o === vA.leva || o === vE.leva || o === vA.g || o === vE.g) return 'valvula'; o = o.parent; }
      const y = h.point.y - Y0; if (h.object.parent === motor && y > 3.2) return 'valvula';
    },
    sobre(ray) { return ray.intersectObjects([motor, soloMotor.visible ? soloMotor : soloNevera], true).length > 0; },
    tick(dt, t) {
      tiempo.value = t; mot.userData.u.t.value = t;
      if (girando()) {
        const d = val.rpm * 6 / M.LENTO * dt; ang += d; acumulado += d; flujoT += dt * (.35 + val.rpm / 1800); giroV += dt * (2 + val.rpm / 500);
        const T = M.periodo(val.modo); while (acumulado >= T) { acumulado -= T; ciclos++; }
        ang %= 720;
      } else giroV += dt * .8;
      const f = colocar(t);
      if (f !== faseAntes) { if (girando() && faseAntes) { if (f === 'expansión' && !NEV()) audio.tono?.(68, { d: .18, v: .22, hasta: 38 }); else audio.efecto('clic'); } faseAntes = f; redibujo = 1; }
      barco.position.x = ((t * .55 + 30) % 90) - 45;
      // el tablero se repinta unas 15 veces por segundo
      redibujo += dt * (girando() ? 15 : 0); if (redibujo >= 1) { redibujo = 0; pintarTablero(); }
    }
  };
}
