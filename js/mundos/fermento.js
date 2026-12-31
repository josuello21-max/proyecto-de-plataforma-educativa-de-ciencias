// Fermento: cocina con un bol de masa que sube, un frasco con levadura y globo, y la vista microscópica de la levadura.
import { azar, lim, mez, suave, fmt, lienzo, matriz, unir, texturaPunto, GLSL_RUIDO, detallar, organico, mallaSDF, elip, smin, ruido, tubo } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { medidas, actividad, M as MM } from '../modelos/fermento.js';

const XM = 40; // centro de la vista microscópica
const BX = -2.3, FX = 3.0, CAJ = 0.55; // bol, frasco, y radio de la tapa del azúcar

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(77), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .26; esc.fin.uniforms.uTinte.value.set(1.07, 1, .9);
  const val = { T: 25, azucar: 10, oxigeno: false, tiempo: 0, correr: false };
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (w, h, d, x, y, z, id, padre = escena) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); return m; };

  // ——— Pared de azulejos cálidos (cubre la pared de laboratorio) ———
  const azT = lienzo(1024, 512, (g, w, h) => {
    const r = azar(3); g.fillStyle = '#b9a98c'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 128 + 3, y = j * 128 + 3, k = r(); g.fillStyle = `rgb(${236 + k * 12 | 0},${222 + k * 12 | 0},${190 + k * 14 | 0})`; g.beginPath(); g.roundRect(x, y, 122, 122, 9); g.fill(); const gr = g.createLinearGradient(x, y, x + 122, y + 122); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,90,50,.18)'); g.fillStyle = gr; g.fill(); }
  }); azT.wrapS = azT.wrapT = THREE.RepeatWrapping; azT.repeat.set(5, 6);
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(50, 24), std({ map: azT, roughness: .32, clearcoat: .5, color: 0xffffff })); pared.position.set(0, 4.5, -7.35); pared.receiveShadow = true; escena.add(pared);
  const zocalo = pon(new THREE.BoxGeometry(50, .45, .3), std({ color: 0x8a5a34, roughness: .5 }), 0, -.5, -7.2); zocalo.position.y = 1.05;

  // ——— Bol de vidrio ———
  const perfilBol = [[0, 0], [.8, 0], [1.2, .05], [1.55, .34], [1.76, .86], [1.82, 1.55], [1.87, 1.6], [1.8, 1.64], [1.72, 1.57], [1.69, .9], [1.5, .4], [1.18, .12], [.85, .1], [0, .1]];
  const rIn = y => { const P = [[.1, .85], [.12, 1.18], [.4, 1.5], [.9, 1.69], [1.55, 1.74]]; if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return mez(P[i - 1][1], P[i][1], (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P.at(-1)[1]; };
  const bol = new THREE.Group(); bol.position.set(BX, 0, .2); escena.add(bol);
  const bolV = new THREE.Mesh(torno(perfilBol, 96), vidrio(0xeaf8ff, .09)); bolV.renderOrder = 5; bol.add(bolV);
  const banda = pon(new THREE.TorusGeometry(rIn(.72) + .08, .04, 10, 80), std({ color: 0xc92a22, roughness: .4, clearcoat: .6 }), 0, .72, 0, bol); banda.rotation.x = Math.PI / 2;
  // regla de la masa
  const TM = v => .72 + (v - 1) * .78;
  const reglaT = lienzo(128, 640, (g, w, h) => { g.fillStyle = '#d8b878'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a2f15'; g.font = '800 30px Figtree,sans-serif'; g.textBaseline = 'middle'; const Y = v => h - (TM(v) + .25) / 3 * h; for (const [v, e] of [[1, '×1'], [1.5, '×1.5'], [2, '×2'], [2.5, '×2.5'], [3, '×3']]) { g.fillRect(0, Y(v) - 3, 52, 6); g.fillText(e, 58, Y(v)); } for (let v = 1; v <= 3; v += .1) g.fillRect(0, Y(v) - 1.5, 26, 3); });
  const regla = new THREE.Mesh(new THREE.BoxGeometry(.42, 3, .06), [std({ color: 0xc89b55 }), std({ color: 0xc89b55 }), std({ color: 0xc89b55 }), std({ color: 0xc89b55 }), std({ map: reglaT, roughness: .5 }), std({ color: 0xc89b55 })]); regla.position.set(BX - 2.28, 1.45, .75); regla.rotation.y = .28; regla.rotation.z = -.04; regla.castShadow = true; escena.add(regla);
  reglaT.userData.shift = -.25;

  // ——— Masa (superficie de revolución que se reconstruye al subir) ———
  const masaM = detallar(std({ color: 0xf3dfb4, roughness: .72, sheen: .6, sheenColor: new THREE.Color(0xfff0cf), sheenRoughness: .5 }), { escala: 1.6, relieve: .035, color2: 0xe8cf9c, contraste: 1.2, extra: 'float hr=smoothstep(.62,.8,fbm(vObj*vec3(5.,3.,5.)+4.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.95,.9),hr*.7);' });
  let masaMesh = new THREE.Mesh(new THREE.BufferGeometry(), masaM); masaMesh.castShadow = masaMesh.receiveShadow = true; bol.add(masaMesh); masaMesh.frustumCulled = false;
  const dome = { ys: .5, a: 1.3, b: .3, T: .72 };
  function perfilMasa(v) {
    const T = TM(v), ys = Math.min(T - .3, 1.62), ovh = .26 * suave(1.5, 2.2, T), w = y => rIn(Math.min(y, 1.55)) - .03 + ovh * suave(1.45, 1.62, y), pts = [[0, .13], [.8, .13]];
    for (let y = .2; y < ys; y += .11) pts.push([w(y), y]);
    const a = w(ys), b = T - ys; for (let k = 0; k <= 22; k++) { const q = k / 22 * Math.PI / 2; pts.push([a * Math.cos(q), ys + b * Math.sin(q)]); }
    Object.assign(dome, { ys, a, b, T }); return pts.map(p => new THREE.Vector2(Math.max(p[0], 0), p[1]));
  }
  const domeY = r => r < dome.a ? dome.ys + dome.b * Math.sqrt(1 - (r / dome.a) ** 2) : -9;
  let vPint = -1;
  function formarMasa(v) { masaMesh.geometry.dispose(); masaMesh.geometry = new THREE.LatheGeometry(perfilMasa(v), 72); masaM.side = THREE.DoubleSide; vPint = v; }
  // ampollas de gas en la superficie
  const NB = 110, ampG = new THREE.SphereGeometry(1, 14, 10), ampollas = new THREE.InstancedMesh(ampG, std({ color: 0xfff6e0, roughness: .12, clearcoat: 1, transparent: true, opacity: .6, depthWrite: false, envMapIntensity: 1.6 }), NB); ampollas.frustumCulled = false; ampollas.renderOrder = 3; bol.add(ampollas);
  const am = Array.from({ length: NB }, () => ({ a: R() * 6.283, r: Math.sqrt(R()), f: R(), s: .05 + R() * R() * .12, v: .4 + R() * .9 }));

  // ——— Frasco con levadura y globo ———
  const fra = new THREE.Group(); fra.position.set(FX, 0, .5); escena.add(fra);
  const pf = [[0, 0], [1.05, 0], [1.12, .06], [.52, 1.5], [.43, 1.78], [.43, 2.1], [.53, 2.18], [.58, 2.28], [.5, 2.3], [.38, 2.14], [.38, 1.78], [.47, 1.5], [1.04, .1], [0, .08]];
  const fv = new THREE.Mesh(torno(pf, 72), vidrio(0xeaf8ff, .11)); fv.renderOrder = 5; fra.add(fv);
  const rF = y => 1.1 - (y - .05) * (.58 / 1.45);
  const HL = .95, liqG = torno([[0, .09], [rF(.09) - .02, .09], [rF(HL) - .02, HL], [0, HL]], 56);
  const liqM = std({ color: 0xe9cf98, roughness: .25, transparent: true, opacity: .8, clearcoat: .6, emissive: 0x8a5a14, emissiveIntensity: .12, depthWrite: false }); liqM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fg=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.);diffuseColor.a=clamp(diffuseColor.a+fg*.3,0.,.95);\n#include <opaque_fragment>'); }; liqM.customProgramCacheKey = () => 'liqferm';
  const liq = new THREE.Mesh(liqG, liqM); liq.renderOrder = 2; fra.add(liq);
  const espuma = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), std({ color: 0xfff4de, roughness: .25, clearcoat: 1, transparent: true, opacity: .85 }), 150); espuma.frustumCulled = false; fra.add(espuma);
  const ep = Array.from({ length: 150 }, () => ({ a: R() * 6.283, r: Math.sqrt(R()), s: .035 + R() * .06, f: R() * 6 }));
  const burb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), std({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .7, emissive: 0x887755, emissiveIntensity: .3 }), 90); burb.frustumCulled = false; burb.renderOrder = 3; fra.add(burb);
  const bu = Array.from({ length: 90 }, () => ({ u: R(), a: R() * 6.283, r: Math.sqrt(R()), s: .018 + R() * .03, k: .5 + R() * .8 }));
  // levaduras sedimentadas
  const sed = new THREE.Mesh(new THREE.CylinderGeometry(rF(.14) - .06, rF(.1) - .05, .08, 40), detallar(std({ color: 0xcdb27a, roughness: .9 }), { escala: 6, relieve: .1, color2: 0xa68a52 })); sed.position.y = .13; fra.add(sed);
  // globo
  const globoM = organico(0xd8302a, { borde: 0xff9a80, fb: .6, rug: .1, opaco: .9, capa: 1, lado: THREE.DoubleSide });
  const globoG = new THREE.SphereGeometry(1, 56, 40); { const p = globoG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y > 0 ? y * 1.12 : y); } globoG.computeVertexNormals(); }
  const globo = new THREE.Group(); globo.position.y = 2.3; fra.add(globo); const gb = pon(globoG, globoM, 0, 0, 0, globo); gb.castShadow = true; gb.renderOrder = 6;
  const cuello = pon(torno([[.54, 0], [.5, .22], [.3, .42], [.2, .6], [.0, .6]], 24), globoM, 0, 0, 0, globo); cuello.castShadow = false;
  const liga = pon(new THREE.TorusGeometry(.51, .028, 8, 36), std({ color: 0xe8c840, roughness: .5 }), 0, .04, 0, fra); liga.position.y = 2.3; liga.rotation.x = Math.PI / 2;
  fra.add(oculto(1.5, 2.4, 1.5, 0, 1.1, 0, 'frasco'));
  const etiF = new THREE.Mesh(new THREE.CylinderGeometry(.9, .72, .55, 40, 1, true, -.9, 1.8), std({ map: lienzo(256, 128, (g, w, h) => { g.fillStyle = '#f6efd8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a2a1c'; g.fillRect(0, 0, w, 14); g.fillStyle = '#2a1a10'; g.font = '800 40px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('LEVADURA', w / 2, 64); g.font = '600 24px Figtree,sans-serif'; g.fillText('+ agua azucarada', w / 2, 98); }), roughness: .6, side: THREE.DoubleSide })); etiF.position.y = .55; etiF.rotation.y = -.15; fra.add(etiF);

  // ——— Azúcar en terrones sobre un plato ———
  const plato = new THREE.Group(); plato.position.set(.85, 0, 1.55); escena.add(plato);
  pon(torno([[0, 0], [.7, 0], [.95, .07], [1, .1], [.95, .09], [.7, .04], [0, .04]], 48), std({ color: 0xf2eee2, roughness: .22, clearcoat: 1 }), 0, 0, 0, plato);
  const NC = 14, terrM = detallar(std({ color: 0xfbf8f0, roughness: .75, sheen: 1, sheenColor: new THREE.Color(0xffffff) }), { escala: 14, relieve: .12, color2: 0xe6e0d2, contraste: 1.4 });
  const terr = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .26, .28, 2, 2, 2), terrM, NC); terr.castShadow = true; plato.add(terr);
  const posT = [[-.34, 0, -.16, .2], [.0, 0, -.22, -.15], [.34, 0, -.12, .35], [-.2, 0, .24, .1], [.2, 0, .22, -.3], [-.55, 0, .12, .4], [.55, 0, .14, -.1], [-.1, .26, -.05, .3], [.2, .26, .02, -.2], [-.25, .26, .2, .1], [.05, .26, .22, .5], [.45, .26, -.1, .0], [-.42, .26, -.18, .25], [0, .52, .05, .2]].map(p => p);
  plato.add(oculto(2, .8, 1.8, 0, .35, 0, 'azucar'));
  let nTerr = -1;
  const poblarTerr = n => { nTerr = n; terr.count = n; for (let i = 0; i < n; i++) { const p = posT[i]; terr.setMatrixAt(i, matriz(p[0], .13 + p[1] + .04, p[2], 0, p[3], 0)); } terr.instanceMatrix.needsUpdate = true; };

  // ——— Temporizador de cocina ———
  const tmp = new THREE.Group(); tmp.position.set(-.1, 0, -1.9); tmp.rotation.y = .2; escena.add(tmp);
  const caraT = lienzo(512, 512, (g, w) => { g.fillStyle = '#f8f3e2'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill(); g.fillStyle = '#c92a22'; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.arc(256, 256, 224, 0, 7, true); g.fill('evenodd'); g.fillStyle = '#2a1a10'; g.font = '800 44px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let m = 0; m < 180; m += 10) { const a = m / 180 * 6.2832 - 1.5708, c = Math.cos(a), s = Math.sin(a), big = m % 30 === 0; g.lineWidth = big ? 7 : 3; g.strokeStyle = '#2a1a10'; g.beginPath(); g.moveTo(256 + c * 200, 256 + s * 200); g.lineTo(256 + c * (big ? 160 : 176), 256 + s * (big ? 160 : 176)); g.stroke(); if (big) g.fillText(m, 256 + c * 128, 256 + s * 128); } g.font = '600 30px Figtree,sans-serif'; g.fillText('minutos', 256, 340); });
  pon(new THREE.CylinderGeometry(.82, .88, .5, 56), std({ color: 0xc92a22, roughness: .3, clearcoat: .8 }), 0, .25, 0, tmp);
  const cara = new THREE.Mesh(new THREE.CircleGeometry(.76, 56), std({ map: caraT, roughness: .35 })); cara.rotation.x = -1.2; cara.position.set(0, .5, .02); cara.position.y = .52; cara.rotation.x = -Math.PI / 2 + .35; tmp.add(cara);
  const aguja = new THREE.Group(); aguja.position.set(0, .54, .04); aguja.rotation.x = -Math.PI / 2 + .35; tmp.add(aguja); aguja.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(.045, .6, .02).translate(0, .22, 0), std({ color: 0x1a1210 })), { castShadow: false }));
  const eje = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), std({ color: 0xc9a45c, metalness: 1, roughness: .3 })); aguja.add(eje);

  // ——— Termómetro digital (LCD) ———
  const lcdG = new THREE.Group(); lcdG.position.set(-.55, 0, 2.2); lcdG.rotation.y = .22; escena.add(lcdG);
  pon(new THREE.BoxGeometry(1.45, .55, .5), std({ color: 0x23272d, roughness: .45 }), 0, .27, 0, lcdG).rotation.x = 0;
  const lcdT = lienzo(320, 112, () => { }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .44), new THREE.MeshBasicMaterial({ map: lcdT, toneMapped: false })); lcd.position.set(0, .27, .255); lcdG.add(lcd);
  let tLcd = 0;

  // ——— Decoración de cocina: costal de harina, cuchara de madera ———
  const harina = new THREE.Group(); harina.position.set(-6.0, 0, -2.4); harina.rotation.y = .35; escena.add(harina);
  const costalT = lienzo(256, 256, (g, w) => { g.fillStyle = '#d9c39a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(120,90,50,${.05 + (i % 3) * .03})`; g.beginPath(); g.moveTo(0, i * 3); g.lineTo(w, i * 3); g.stroke(); g.beginPath(); g.moveTo(i * 3, 0); g.lineTo(i * 3, w); g.stroke(); } g.fillStyle = '#9a2e1e'; g.font = '800 62px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('HARINA', w / 2, 118); g.font = '600 30px Figtree,sans-serif'; g.fillText('de trigo', w / 2, 160); g.fillRect(36, 176, 184, 5); });
  { const g = new THREE.BoxGeometry(1.6, 2.1, .9, 6, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + .1 * Math.sin(y * 1.5)), y, z * (1 + .22 * Math.sin((y + 1.05) / 2.1 * 3.14))); } g.computeVertexNormals(); pon(g, std({ map: costalT, roughness: .95 }), 0, 1.05, 0, harina); }
  const polvoH = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5eee0, transparent: true, opacity: .55, depthWrite: false })); polvoH.position.set(.4, .03, 1.2); harina.add(polvoH);
  { const c = new THREE.Group(); c.position.set(-4.7, .05, 2.6); c.rotation.y = .6; escena.add(c); pon(tubo([[-1, .06, 0], [.1, .1, 0], [1.1, .18, 0]], .06, 20, 8), std({ color: 0xb98550, roughness: .55 }), 0, 0, 0, c); const cu = pon(new THREE.SphereGeometry(.28, 24, 12, 0, 6.283, Math.PI / 2, Math.PI / 2), std({ color: 0xb98550, roughness: .55, side: THREE.DoubleSide }), 1.25, .2, 0, c); cu.scale.set(1.3, .5, 1); cu.rotation.z = -.2; }
  const mot = polvo(240, [13, 8, 7], 0xffe6b8, .024, .45); escena.add(mot);
  const vapor = new THREE.Group(); escena.add(vapor); const vp = Array.from({ length: 22 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0, color: 0xfff1e0 })); vapor.add(s); return { s, u: R(), x: R() - .5, z: R() - .5 }; });

  // ═══════════ Vista microscópica ═══════════
  const mic = new THREE.Group(); mic.position.x = XM; mic.visible = false; escena.add(mic);
  mic.add(new THREE.Mesh(new THREE.SphereGeometry(24, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;${GLSL_RUIDO}void main(){vec3 d=normalize(p);float n=fbm(d*2.4),q=fbm(d*5.+9.);vec3 c=mix(vec3(.05,.025,.012),vec3(.2,.1,.03),smoothstep(.3,.75,n));c+=vec3(.16,.09,.03)*smoothstep(.55,.85,q);c+=vec3(.0,.05,.05)*smoothstep(.2,.7,fbm(d*3.+3.));gl_FragColor=vec4(c,1.);}` })));
  const luzM = new THREE.PointLight(0xffe2b8, 22, 34, 1.5); luzM.position.set(-4, 5, 7); mic.add(luzM); const luzM2 = new THREE.PointLight(0x7ad0c0, 8, 30, 1.6); luzM2.position.set(6, -3, 4); mic.add(luzM2);
  const celG = mallaSDF((x, y, z) => { const r = ruido(x * 3, y * 3, z * 3) * .015; return elip(x, y, z, 0, 0, 0, 1.12, .96, .96) + r; }, [-1.4, -1.2, -1.2], [1.4, 1.2, 1.2], .06);
  const membrana = new THREE.IcosahedronGeometry(1, 3);
  const matCel = organico(0xe8c27a, { borde: 0xfff0c0, fb: .7, opaco: .5, rug: .3, capa: 1, relieve: .05, escala: 5 });
  const matVac = organico(0xfff4d6, { borde: 0xffffff, fb: 1, opaco: .22, rug: .1 }), matNuc = organico(0x7a4ab0, { borde: 0xd0b0ff, fb: .8, rug: .35, relieve: .06, escala: 7 }), matMit = organico(0xe8782a, { borde: 0xffd08a, fb: .7, rug: .3, relieve: .04, escala: 9, brillo: .05 });
  const mitG = mallaSDF((x, y, z) => elip(x, y, z, 0, 0, 0, .3, .12, .12) + Math.sin(x * 30) * .004, [-.4, -.2, -.2], [.4, .2, .2], .03);
  const cels = [];
  [[0, 0, 0, 1.3, 0], [-2.9, 1.2, -1.6, .95, 1.7], [2.9, -.7, -1.2, 1.05, 3.3], [-2.3, -2.0, -.6, .8, 4.2], [2.3, 2.2, -2.2, .85, 5.1], [.3, 2.8, -3.2, .75, 2.2], [-4.4, -.4, -3, .8, .7], [4.7, 1.7, -3.2, .7, 3.9]].forEach(([x, y, z, s, f], i) => {
    const g = new THREE.Group(), c = new THREE.Mesh(celG, matCel); c.renderOrder = 4; g.add(c); g.position.set(x, y, z); g.scale.setScalar(s);
    const vac = new THREE.Mesh(membrana, matVac); vac.scale.set(.42, .38, .36); vac.position.set(.34, -.12, .1); vac.renderOrder = 3; g.add(vac);
    const nuc = new THREE.Mesh(membrana, matNuc); nuc.scale.set(.32, .3, .3); nuc.position.set(-.42, .15, .2); g.add(nuc); const nl = new THREE.Mesh(membrana, organico(0xb98af0, { borde: 0xffffff, fb: .6 })); nl.scale.set(.1, .1, .1); nl.position.set(-.5, .2, .42); g.add(nl);
    const mits = []; for (let k = 0; k < 5; k++) { const mm = new THREE.Mesh(mitG, matMit); mm.position.set(R() * .9 - .1, R() * .8 - .4, (R() - .3) * .5 + .15); mm.rotation.set(R() * 3, R() * 3, R() * 3); g.add(mm); mits.push(mm); }
    const yema = new THREE.Mesh(celG, matCel); yema.renderOrder = 4; g.add(yema); const cic = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 8, 24), matMit); g.add(cic);
    g.userData = { f, s, yema, cic, mits, base: g.position.clone(), a: R() * 6.28 }; mic.add(g); cels.push(g);
  });
  // moléculas
  const at = (c, x, y, z, r, g = new THREE.IcosahedronGeometry(1, 2)) => ({ geo: g, m: matriz(x, y, z, 0, 0, 0, r), color: c });
  const vcm = (o = {}) => std({ vertexColors: true, roughness: .28, clearcoat: 1, clearcoatRoughness: .12, ...o });
  const C = 0x585b62, O = 0xd8382f, H = 0xeef2f5, Ob = 0x4aa8ff;
  const gluG = (() => { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.cos(a) * .3, y = Math.sin(a) * .3, z = (i % 2 ? .06 : -.06); p.push(at(i === 0 ? O : C, x, y, z, .11)); if (i) { p.push(at(O, Math.cos(a) * .52, Math.sin(a) * .52, z * 2, .085)); p.push(at(H, Math.cos(a) * .62, Math.sin(a) * .62 + .02, z * 3, .05)); } } p.push(at(C, .5, -.1, .2, .1)); p.push(at(O, .66, -.1, .3, .085)); return unir(p); })();
  const co2G = unir([at(C, 0, 0, 0, .13), at(O, .24, 0, 0, .12), at(O, -.24, 0, 0, .12)]), etG = unir([at(C, -.22, 0, 0, .1), at(C, .0, .08, 0, .1), at(O, .22, 0, 0, .09), at(H, .3, .08, .0, .05), at(H, -.26, .1, .05, .05), at(H, -.3, -.05, .05, .05), at(H, .0, .18, .05, .05)]);
  const o2G = unir([at(O, .12, 0, 0, .12), at(O, -.12, 0, 0, .12)]), h2oG = unir([at(O, 0, 0, 0, .12), at(H, .12, .1, 0, .07), at(H, -.12, .1, 0, .07)]);
  const NG = 22, mk = (g, n) => { const m = new THREE.InstancedMesh(g, vcm(), n); m.frustumCulled = false; mic.add(m); return m; };
  const mGlu = mk(gluG, NG), mCO2 = mk(co2G, NG * 6), mEt = mk(etG, NG * 2), mO2 = mk(o2G, NG * 6), mH2O = mk(h2oG, NG * 6);
  const part = Array.from({ length: NG }, (_, i) => ({ c: i % cels.length, f: R(), d: V(R() - .5, R() - .3, R() - .2).normalize(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), dr: Array.from({ length: 6 }, () => V(R() - .5, R() * .8 + .1, R() - .3).normalize()), v: R() }));
  const etiq = (txt, tam = .5, color = '#fff') => { const med = document.createElement('canvas').getContext('2d'); med.font = '800 62px Figtree,sans-serif'; const w = Math.ceil(med.measureText(txt).width) + 56, t = lienzo(w, 100, g => { g.fillStyle = 'rgba(30,14,4,.8)'; g.beginPath(); g.roundRect(2, 6, w - 4, 88, 44); g.fill(); g.font = '800 62px Figtree,sans-serif'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 53); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(tam * w / 100, tam, 1); s.renderOrder = 8; mic.add(s); return s; };
  const eLev = etiq('levadura', .5, '#ffe6a8'), eGlu = etiq('glucosa', .42, '#ffd9b0'), eCO2 = etiq('CO₂', .42, '#e0e6ee'), eEt = etiq('etanol', .42, '#bfe8ff'), eO2 = etiq('O₂', .42, '#9fd0ff'), eAtp = [etiq('2 ATP por glucosa', .46, '#fff2a0'), etiq('≈ 30 ATP por glucosa', .46, '#fff2a0')], eMit = etiq('mitocondria', .4, '#ffb88a');
  const ZERO = matriz(0, -999, 0), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), p1 = V(), p2 = V(), p3 = V(), E1 = new THREE.Euler(), UNO = V(1, 1, 1), Y = V(0, 1, 0);
  let posGlu = V(0, 0, 2), posCO2 = V(2, 3, 2), posEt = V(-2, 3, 2), posCel = V();

  function moverMic(dt, t, m) {
    const v = actividad(val.T), vivaC = m.viva, tasa = vivaC && val.azucar > 0 && m.queda > 0 ? .1 + .5 * v : 0, resp = val.oxigeno;
    cels.forEach((g, i) => {
      const u = g.userData, f = u.f; g.position.set(u.base.x + Math.sin(t * .22 + f) * .18, u.base.y + Math.sin(t * .3 + f * 2) * .16, u.base.z + Math.sin(t * .17 + f * 3) * .1); g.rotation.set(Math.sin(t * .1 + f) * .25, t * .08 + f, Math.cos(t * .12 + f) * .2);
      const k = vivaC ? 1 : .86; g.scale.setScalar(mez(g.scale.x, u.s * k, 1 - Math.exp(-dt * 3)));
      // gemación: la yema crece, se estrecha el cuello y vuelve a empezar
      const ciclo = vivaC && tasa > 0 ? ((t * (.03 + .09 * v) + f * .31) % 1) : 0, ys = ciclo < .02 ? 0 : .12 + .5 * ciclo;
      u.yema.visible = u.cic.visible = ys > .13; u.yema.scale.setScalar(ys); const dir = p1.set(.82, .62, 0).normalize(); u.yema.position.copy(dir).multiplyScalar(.82 + ys * .55); u.cic.position.copy(dir).multiplyScalar(.9 + ys * .1); u.cic.lookAt(p2.copy(g.position)); u.cic.rotation.set(0, 1.57, 0); u.cic.rotation.z = Math.atan2(dir.y, dir.x) + 1.57; u.cic.rotation.y = 0; u.cic.rotation.x = 1.57; u.cic.scale.setScalar(.7 + ys * .5); u.cic.visible = false;
      u.mits.forEach((mm, k) => { mm.material.emissive?.setScalar?.(0); mm.scale.setScalar(1 + (resp && vivaC ? .25 + Math.sin(t * 3 + k) * .08 : 0)); });
      g.children[0].material.color.setRGB(vivaC ? .91 : .55, vivaC ? .76 : .5, vivaC ? .48 : .42); g.children[0].material.emissiveIntensity = vivaC ? .0 : 0;
    });
    matMit.emissive.setRGB(resp && vivaC ? .9 : .35, resp && vivaC ? .35 : .12, resp && vivaC ? .08 : .03); matMit.emissiveIntensity = resp && vivaC ? 1.2 + Math.sin(t * 4) * .3 : .2;
    // partículas: la glucosa llega, entra, y salen los productos
    const nCO = resp ? 6 : 2; let fg = null;
    for (let j = 0; j < NG; j++) {
      const P = part[j], g = cels[P.c], r = 1.25 * g.scale.x, u = (t * tasa * 1.2 + P.f) % 1, vis = tasa > 0;
      const rad = r * 1.18, pos = p1;
      if (!vis) { [mGlu, mO2].forEach(mm => mm.setMatrixAt(j * (mm === mGlu ? 1 : 6), ZERO)); }
      // glucosa
      if (vis && u < .45) { const k = suave(0, .42, u); pos.copy(P.d).multiplyScalar(rad + (1 - k) * 4.2).add(g.position); const e = u > .36 ? 1 - suave(.36, .45, u) : 1; q1.setFromEuler(E1.set(t * .5 + j, t * .4, j)); mGlu.setMatrixAt(j, m4.compose(pos, q1, p3.setScalar(.62 * (1.35 * e)))); if (!fg || j === 4) fg = posGlu.copy(pos); } else mGlu.setMatrixAt(j, ZERO);
      for (let k = 0; k < 6; k++) {
        const iC = j * 6 + k;
        // CO₂
        if (vis && u > .5 && k < nCO) { const s = suave(.5, .62, u), w = (u - .5) / .5; pos.copy(P.dr[k]).multiplyScalar(rad * (.6 + s * .4) + w * 4 + (k % 3) * .3).add(g.position); pos.y += w * w * 1.6; q1.setFromEuler(E1.set(t + k, t * .7 + j, 0)); mCO2.setMatrixAt(iC, m4.compose(pos, q1, p3.setScalar(.62 * (1.25 * s * (1 - suave(.9, 1, u)))))); if (j === 3 && k === 0) posCO2.copy(pos); } else mCO2.setMatrixAt(iC, ZERO);
        // etanol (solo fermentación)
        if (!resp && vis && u > .5 && k < 2) { const s = suave(.5, .62, u), w = (u - .5) / .5; pos.copy(P.dr[k + 2]).multiplyScalar(rad * (.6 + s * .4) + w * 3.2).add(g.position); pos.x -= w * 1.2; q1.setFromEuler(E1.set(t * .6 + k, t * .5 + j, 1)); mEt.setMatrixAt(j * 2 + k, m4.compose(pos, q1, p3.setScalar(.62 * (1.3 * s * (1 - suave(.9, 1, u)))))); if (j === 5 && k === 0) posEt.copy(pos); } else if (k < 2) mEt.setMatrixAt(j * 2 + k, ZERO);
        // respiración: O₂ entra y sale agua
        if (resp && vis && u < .5) { const s = suave(0, .45, u); pos.copy(P.dr[k]).multiplyScalar(rad + (1 - s) * 3.4 + .25 + k * .1).add(g.position); pos.y *= 1; q1.setFromEuler(E1.set(t + k, t * .4, j)); mO2.setMatrixAt(iC, m4.compose(pos, q1, p3.setScalar(.62 * (1.3 * (1 - suave(.4, .5, u)))))); if (j === 2 && k === 0) posEt.copy(pos); } else mO2.setMatrixAt(iC, ZERO);
        if (resp && vis && u > .55) { const s = suave(.55, .66, u), w = (u - .55) / .45; pos.copy(P.dr[(k + 3) % 6]).multiplyScalar(rad * (.6 + s * .4) + w * 3 + .2).add(g.position); pos.z += w * 1.2; q1.setFromEuler(E1.set(t * .3 + k, t * .5, j)); mH2O.setMatrixAt(iC, m4.compose(pos, q1, p3.setScalar(.62 * (1.2 * s * (1 - suave(.9, 1, u)))))); } else mH2O.setMatrixAt(iC, ZERO);
      }
    }
    for (const mm of [mGlu, mCO2, mEt, mO2, mH2O]) { mm.instanceMatrix.needsUpdate = true; mm.boundingSphere = null; }
    // rótulos
    const c0 = cels[0]; posCel.copy(c0.position).add(mic.position);
    eLev.position.copy(c0.position).add(p1.set(-.2, 2.1 * c0.scale.x / 1.3 + .9, .8)); eMit.position.copy(c0.position).add(p1.set(1.1, -1.55, 1.2)); eMit.visible = true;
    eGlu.visible = tasa > 0; eGlu.position.copy(posGlu).add(p1.set(0, .75, .2)); eCO2.visible = tasa > 0; eCO2.position.copy(posCO2).add(p1.set(0, .55, 0)); eEt.visible = tasa > 0 && !resp; eEt.position.copy(posEt).add(p1.set(0, .55, 0)); eO2.visible = tasa > 0 && resp; eO2.position.copy(posEt).add(p1.set(0, .55, 0));
    eAtp[0].visible = !resp; eAtp[1].visible = resp; for (const e of eAtp) e.position.set(0, -3.55, 1.5);
  }

  // ——— Estado ———
  const clave = () => [val.T, val.azucar, val.oxigeno, val.tiempo].join('|'); let cK = '', cM = null;
  const actual = () => { const k = clave(); if (k !== cK) { cK = k; cM = medidas(val); } return cM; };
  const disp = { vol: 1, co2: 0, queda: 10, T: 25 };
  let avisoMuerte = false, avisoO2 = false, avisoMic = false, vistaMic = false, tAcum = 0, vapT = 0;
  function reiniciar() { Object.assign(val, { T: 25, azucar: 10, oxigeno: false, tiempo: 0, correr: false }); avisoMuerte = false; }
  const camaras = {
    inicio: { pos: [.2, 3.7, 10.2], mira: [.4, 1.35, 0], fov: 41, ampMax: 1.6 },
    masa: { pos: [BX + .4, 2.9, 5.9], mira: [BX - .1, 1.3, 0], fov: 42 },
    levadura: { pos: [XM, .4, 9.4], mira: [XM, .1, 0], fov: 45, ampMax: 1.45 },
    frasco: { pos: [FX - .6, 2.9, 6.6], mira: [FX, 2.0, .5], fov: 44 }
  };
  const zMasa = oculto(3.6, 2.4, 3.6, 0, 1.1, 0, 'masa', bol), zonas = [];
  escena.traverse(o => { if (o.userData.id && o.material?.visible === false) zonas.push(o); });
  const pi = (normal, micro) => () => vistaMic ? (micro ? micro() : [XM, -999, 0]) : normal();
  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'levadura', n: 'Levadura', p: pi(() => [FX, .7, .95], () => [posCel.x - .5, posCel.y + 1.6, posCel.z + .6]), cam: 'levadura' },
      { id: 'masa', n: 'Masa', p: pi(() => [BX, dome.T + .3, .2], null), cam: 'masa' },
      { id: 'burbuja', n: 'Burbujas de CO₂', p: pi(() => [FX, 2.3 + globo.scale.y * 1.0 + .5, .5], () => [posCO2.x, posCO2.y - .1, posCO2.z]), cam: 'frasco' },
      { id: 'azucar', n: 'Azúcar', p: pi(() => [.85, .75, 1.55], () => [posGlu.x, posGlu.y - .1, posGlu.z]), cam: 'masa' }],
    controles: [
      { id: 'T', t: 'r', n: 'Temperatura', min: 0, max: 60, paso: 1, u: '°C', d: 0 },
      { id: 'azucar', t: 'r', n: 'Azúcar', min: 0, max: 20, paso: .5, u: 'g', d: 1 },
      { id: 'oxigeno', t: 's', n: 'Dejar entrar aire (O₂)' },
      { id: 'tiempo', t: 'r', n: 'Tiempo transcurrido', min: 0, max: 180, paso: 1, u: 'min', d: 0 },
      { id: 'correr', t: 's', n: 'Dejar pasar el tiempo' },
      { id: 'reiniciar', t: 'b', n: 'Empezar de nuevo' }],
    poner(k, v) {
      if (k === 'reiniciar') { reiniciar(); audio.efecto('clic'); return true; }
      if (k === 'T') { val.T = lim(+v, 0, 60); if (val.T >= 50 && !avisoMuerte) { avisoMuerte = true; avisar('A 50 °C o más las levaduras mueren y la masa ya no sube. ¡Por eso el pan se hornea al final!', 7); } if (val.T < 50) avisoMuerte = false; return; }
      if (k === 'azucar') { val.azucar = lim(+v, 0, 20); return; }
      if (k === 'tiempo') { val.tiempo = lim(+v, 0, 180); return; }
      if (k === 'oxigeno') { val.oxigeno = !!v; audio.efecto('clic'); if (v && !avisoO2) { avisoO2 = true; avisar('Con oxígeno la levadura respira: saca ≈ 30 ATP por glucosa en vez de 2, sin etanol. En la masa real hay muy poco aire, y la levadura fermenta.', 8); } return true; }
      if (k === 'correr') { val.correr = !!v; if (v && val.tiempo >= 180) val.tiempo = 0; audio.efecto('clic'); return true; }
    },
    estado() { const m = actual(); return { ...val, co2: m.co2, etanol: m.etanol, atp: m.atp, volumen: m.volumen, viva: m.viva, modo: m.modo, azucarQueda: m.queda }; },
    lecturas() {
      const m = actual(), cuerpo = m.viva ? (m.ritmo > .005 ? 'activa' : m.queda > .02 ? 'dormida (frío)' : 'sin azúcar') : 'muerta (≥ 50 °C)';
      return [['Levadura', cuerpo], ['Gas CO₂ producido', `${fmt(m.co2, 0)} mL`], ['Etanol', m.modo === 'respiración' ? '0 g (respira)' : `${fmt(m.etanol, 2)} g`], ['Azúcar que queda', `${fmt(m.queda, 1)} g de ${fmt(val.azucar, 1)} g`], ['Energía (ATP) por glucosa', m.modo === 'respiración' ? '≈ 30 (respiración)' : '2 (fermentación)'], ['Volumen de la masa', `× ${fmt(m.volumen, 2)}`]];
    },
    grafica: {
      titulo: 'Gas CO₂ producido (mL) según el tiempo', leyenda: [['4 °C', '#8fc8ff'], ['25 °C', '#ffd27a'], ['35 °C', '#ff9a5a'], ['50 °C', '#bbbbbb'], ['Tu frasco', '#ffffff']],
      dibujar(g, w, h) {
        const mx = 3400, X = t => 30 + t / 180 * (w - 38), Yg = v => h - 16 - Math.min(v, mx) / mx * (h - 24);
        g.strokeStyle = 'rgba(160,190,255,.2)'; g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1;
        for (let k = 0; k <= 2; k++) { const v = mx * k / 2; g.beginPath(); g.moveTo(30, Yg(v)); g.lineTo(w - 4, Yg(v)); g.stroke(); g.fillText(Math.round(v), 2, Yg(v) + 3); } for (let t = 0; t <= 180; t += 60) g.fillText(t + ' min', X(t) - 10, h - 3);
        for (const [T, c] of [[4, '#8fc8ff'], [25, '#ffd27a'], [35, '#ff9a5a'], [50, '#bbbbbb']]) { g.strokeStyle = c; g.globalAlpha = .55; g.lineWidth = 1.6; g.beginPath(); for (let t = 0; t <= 180; t += 6) g.lineTo(X(t), Yg(medidas({ T, azucar: val.azucar, oxigeno: val.oxigeno, tiempo: t }).co2)); g.stroke(); }
        g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); for (let t = 0; t <= 180; t += 3) g.lineTo(X(t), Yg(medidas({ ...val, tiempo: t }).co2)); g.stroke(); const m = actual(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(val.tiempo), Yg(m.co2), 4.5, 0, 7); g.fill();
      }
    },
    alIr(k) {
      vistaMic = k === 'levadura'; esc.dof.uniforms.uAp.value = vistaMic ? 0 : .3; esc.bloom.strength = vistaMic ? .1 : .26; esc.fin.uniforms.uExp.value = vistaMic ? .85 : 1; esc.fin.uniforms.uVin.value = vistaMic ? .45 : .6;
      if (vistaMic && !avisoMic) { avisoMic = true; avisar('Vista ampliada miles de veces: las levaduras miden unas 5 µm. Los colores son un código: carbono gris, oxígeno rojo, hidrógeno blanco.', 9); }
    },
    foco: () => esc.orb.d,
    sobre(ray) { return !vistaMic && !!ray.intersectObjects(zonas)[0]; },
    tocar(ray) {
      if (vistaMic) { const h = ray.intersectObjects(cels.map(c => c.children[0]), false)[0]; if (!h) return; audio.efecto('toque'); return 'levadura'; }
      const h = ray.intersectObjects(zonas)[0]; if (!h) return; const id = h.object.userData.id;
      if (id === 'azucar') { val.azucar = Math.min(20, val.azucar + 2); audio.efecto('clic'); refrescar(); return 'azucar'; }
      audio.efecto(id === 'masa' ? 'burbuja' : 'toque'); return id;
    },
    tick(dt, t) {
      mot.userData.u.t.value = t; const m = actual();
      if (val.correr) { val.tiempo = Math.min(180, val.tiempo + dt * 9); if (val.tiempo >= 180) { val.correr = false; refrescar(); } }
      disp.vol = mez(disp.vol, m.volumen, 1 - Math.exp(-dt * 3.2)); disp.co2 = mez(disp.co2, m.co2, 1 - Math.exp(-dt * 3.2)); disp.queda = mez(disp.queda, m.queda, 1 - Math.exp(-dt * 3));
      mic.visible = esc.camara.position.x > XM / 2; if (mic.visible) moverMic(dt, t, m);
      const sube = esc.camara.position.x < XM / 2; if (!sube) return;
      // masa
      if (Math.abs(disp.vol - vPint) > .002) formarMasa(disp.vol); const vT = Math.max(0, (disp.vol - 1) / 2), act = actividad(val.T) * (m.viva ? 1 : 0), hay = m.queda > .02 && m.viva && act > .03;
      const nB = Math.min(NB, Math.round((disp.co2 / 30) * (m.viva ? 1 : 0) + (hay ? 14 : 0)));
      for (let i = 0; i < NB; i++) { const b = am[i]; if (i >= nB) { ampollas.setMatrixAt(i, ZERO); continue; } const r = b.r * (dome.a - .15), y = domeY(r); const ph = (t * b.v * (.15 + .6 * act) + b.f) % 1, s = b.s * (.6 + .6 * Math.sin(Math.min(ph, .85) / .85 * Math.PI)) * (ph > .85 ? Math.max(0, 1 - (ph - .85) / .08) : 1); ampollas.setMatrixAt(i, y < 0 || s < .01 ? ZERO : matriz(Math.cos(b.a) * r, y + .005, Math.sin(b.a) * r, 0, 0, 0, s, s * .5, s)); }
      ampollas.instanceMatrix.needsUpdate = true; ampollas.boundingSphere = null;
      // frasco
      const rit = hay ? act : 0, nE = Math.round(Math.min(150, (6 + disp.co2 / 18) * (m.viva ? 1 : .15))), liqCol = m.viva ? [.91, .81, .6] : [.55, .45, .36];
      liqM.color.setRGB(liqCol[0], liqCol[1], liqCol[2]); liqM.emissiveIntensity = .1 + rit * .08; sed.material.color.setRGB(m.viva ? .8 : .52, m.viva ? .7 : .45, m.viva ? .48 : .38);
      for (let i = 0; i < 150; i++) { const e = ep[i]; if (i >= nE) { espuma.setMatrixAt(i, ZERO); continue; } const r = e.r * (rF(HL) - .07); espuma.setMatrixAt(i, matriz(Math.cos(e.a) * r, HL + .02 + Math.sin(t * 2 + e.f) * .01 * rit + (1 - e.r) * .05 * rit, Math.sin(e.a) * r, 0, 0, 0, e.s * (.8 + .4 * rit), e.s * .8, e.s * (.8 + .4 * rit))); }
      espuma.instanceMatrix.needsUpdate = true; espuma.boundingSphere = null;
      const nb = Math.round(90 * rit);
      for (let i = 0; i < 90; i++) { const b = bu[i]; if (i >= nb) { burb.setMatrixAt(i, ZERO); continue; } b.u = (b.u + dt * b.k * (.25 + rit * .9)) % 1; const y = .14 + b.u * (HL - .16), r = b.r * (rF(y) - .1) + Math.sin(t * 3 + b.a) * .02; burb.setMatrixAt(i, matriz(Math.cos(b.a + b.u * 3) * r, y, Math.sin(b.a + b.u * 3) * r, 0, 0, 0, b.s * (.6 + b.u * .8))); }
      burb.instanceMatrix.needsUpdate = true; burb.boundingSphere = null;
      // globo: de bolsa flácida a esfera
      const rr = .3 + .95 * Math.cbrt(Math.min(1, disp.co2 / 2800)), flac = 1 - suave(30, 260, disp.co2);
      globo.scale.set(rr * (1 - .5 * flac), rr * (1 + .6 * flac * 0) * (1 - .18 * flac), rr * (1 - .5 * flac)); globo.position.y = 2.3; globo.rotation.z = flac * .55 * Math.sin(t * .6) * .3 + flac * .45; globo.rotation.x = Math.sin(t * .7) * .015 * (1 - flac);
      gb.position.y = .95; cuello.scale.setScalar(.5 / Math.max(.3, rr));
      // terrones
      const n = lim(Math.ceil(disp.queda / 1.5 - .05), 0, NC); if (n !== nTerr) poblarTerr(n);
      // reloj y pantallita
      aguja.rotation.set(-Math.PI / 2 + .35, 0, 0); aguja.rotation.y = 0; aguja.rotation.order = 'YXZ'; aguja.rotation.set(0, 0, 0); aguja.rotation.z = -val.tiempo / 180 * 6.2832; aguja.rotation.x = -Math.PI / 2 + .35;
      tAcum -= dt; if (tAcum <= 0) { tAcum = .25; const { g, c } = lcdT.userData; g.fillStyle = '#0d140e'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = m.viva ? '#8dffb8' : '#ff8a7a'; g.font = '700 54px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${fmt(val.T, 1)} °C`, c.width / 2, 40); g.font = '600 26px ui-monospace,monospace'; g.fillText(`${Math.round(val.tiempo)} min · ${m.viva ? m.modo : 'levadura muerta'}`, c.width / 2, 88); lcdT.needsUpdate = true; }
      // vapor
      const vv = suave(40, 58, val.T); vapor.visible = vv > .01; if (vapor.visible) for (const q of vp) { q.u = (q.u + dt * .2) % 1; const bolo = q.x > 0; q.s.position.set((bolo ? BX : FX) + q.x * 2.2, (bolo ? 2.3 : 2.4) + q.u * 2, (bolo ? .2 : .5) + q.z * 1.4); q.s.scale.setScalar(.4 + q.u * 1.2); q.s.material.opacity = vv * .13 * Math.sin(q.u * Math.PI); }
    }
  };
}
