// Sismo: ondas P y S, suelo y un edificio a escala sobre una mesa vibratoria (sin personas).
// El movimiento está exagerado y el tiempo acelerado; los números salen de js/modelos/sismo.js.
import { azar, fbm, ruido, lim, mez, fmt, suave, matriz, unir, lienzo, detallar, instancias, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { torno, vidrio } from '../motor/laboratorio.js';
import { polvo } from '../motor/cielo.js';
import { VP, VS, SUELOS, energia, llegadaP, llegadaS, tPS, intensidad, periodo, resonancia, amplificacion, dano, ROMANOS, PERCIBE } from '../modelos/sismo.js';

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(31), Y = V(0, 1, 0);
  escena.background = C(0x111a26); escena.fog = new THREE.Fog(0x111a26, 24, 52);
  escena.environment = esc.entorno({ arriba: 0xa8c4e0, abajo: 0x2a2018, luces: [[-8, 10, 8, 7, 7, 0xfff0d8, 9], [12, 3, -2, 3, 9, 0x6aa8ff, 6], [0, 12, -2, 9, 3, 0xffffff, 3]], fuerza: .55 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xffe4bc, 3.4); L.position.set(-6, 11, 9); L.target.position.set(0, 1.5, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6, near: 2, far: 34 }); L.shadow.bias = -.0005; L.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x5aa0ff, 1.8); contra.position.set(7, 5, -4); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xc0d8f0, 0x30221a, .55));
  esc.bloom.strength = .34; esc.fin.uniforms.uVin.value = .72; esc.dof.uniforms.uAp.value = .22;

  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
  const caja = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const acero = std(0x8c98a6, { metalness: .85, roughness: .34 }), oscuro = std(0x2a313c, { metalness: .7, roughness: .45 }), laton = std(0xd0a050, { metalness: 1, roughness: .28 }), amarillo = std(0xf0b818, { roughness: .4 });
  const M = matriz(), q = new THREE.Quaternion(), a = V(), b = V(), tam = V(), EU = new THREE.Euler(), col = C(0);
  const etiqueta = (alto, padre = escena, color = '#eaf6ff') => { const tex = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; padre.add(s); let antes = null; s.escribe = (txt, c = color) => { s.visible = !!txt; if (!txt || txt + c === antes) return; antes = txt + c; const { g } = tex.userData; g.clearRect(0, 0, 512, 112); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px Figtree, system-ui, sans-serif'; const f = Math.min(46, 46 * 450 / g.measureText(txt).width); g.font = `800 ${f}px Figtree, system-ui, sans-serif`; const w = Math.min(508, g.measureText(txt).width + 54); g.fillStyle = 'rgba(8,14,24,.85)'; g.beginPath(); g.roundRect(256 - w / 2, 14, w, 84, 42); g.fill(); g.fillStyle = c; g.fillText(txt, 256, 58, 490); tex.needsUpdate = true; }; return s; };

  // ——— Nave del laboratorio ———
  pon(new THREE.PlaneGeometry(70, 40).rotateX(-Math.PI / 2), detallar(std(0x515862, { roughness: .6 }), { escala: .8, color2: 0x353b45, contraste: 1.6, relieve: .02, extra: 'float ju=smoothstep(.014,.0,min(abs(fract(vObj.x/3.+.5)-.5),abs(fract(vObj.z/3.+.5)-.5))*3.);diffuseColor.rgb*=1.-.55*ju;' }), 0, 0, 0, escena).castShadow = false;
  const muro = lienzo(1024, 512, g => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#172437'); gr.addColorStop(1, '#31445c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); for (let i = 0; i <= 64; i++) { g.fillStyle = i % 4 ? 'rgba(170,205,240,.08)' : 'rgba(170,205,240,.24)'; g.fillRect(i * 16, 0, 2, 512); } for (let j = 0; j <= 32; j++) { g.fillStyle = j % 4 ? 'rgba(170,205,240,.08)' : 'rgba(170,205,240,.24)'; g.fillRect(0, 512 - j * 16 - 2, 1024, 2); } g.fillStyle = 'rgba(220,235,255,.55)'; g.font = '700 22px Figtree, sans-serif'; g.fillText('LABORATORIO DE INGENIERÍA SÍSMICA', 40, 38); });
  pon(new THREE.PlaneGeometry(32, 16), std(0xffffff, { map: muro, roughness: .9 }), 0, 8, -6.5, escena, false).receiveShadow = true;
  for (const x of [-11, -6.8, 7, 11]) { pon(caja(.35, 16, .35), oscuro, x, 8, -6.2); }
  pon(caja(24, .35, .35), oscuro, 0, 9.4, -6); for (let i = 0; i < 24; i++) { const s = pon(caja(.12, 1.25, .05), i % 2 ? amarillo : oscuro, -11.5 + i, .14, -6.38, escena, false); s.rotation.z = -.7; s.scale.y = .25; }
  for (const x of [-5, 0, 5]) { pon(torno([[.5, 0], [.16, .35], [.05, .4], [0, .4]], 24), oscuro, x, 8, -3, escena, false); pon(new THREE.CircleGeometry(.45, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(0xfff0d0).multiplyScalar(2.4) }), x, 8.02, -3, escena, false); }
  const motas = polvo(140, [16, 8, 8], 0xbfd8ff, .025, .35); escena.add(motas);

  // ——— Mesa vibratoria ———
  const BX = 2.6, mesaX = new THREE.Group(); mesaX.position.set(BX, 0, 0); escena.add(mesaX);
  pon(caja(4.1, .28, 2.9), oscuro, BX, .14, 0); for (const z of [-.95, .95]) pon(new THREE.CylinderGeometry(.1, .1, 4.1, 16).rotateZ(Math.PI / 2), acero, BX, .38, z);
  for (const x of [-1.3, 1.3]) for (const z of [-.95, .95]) pon(caja(.5, .18, .34), amarillo, x, .5, z, mesaX);
  pon(caja(3.9, .22, 2.7), acero, 0, .68, 0, mesaX);
  { const l = []; for (let i = -8; i <= 8; i++) for (const z of [1.18, -1.18]) l.push({ geo: new THREE.CylinderGeometry(.035, .035, .04, 8), m: matriz(i * .23, .8, z) }); pon(unir(l), oscuro, 0, 0, 0, mesaX, false); }
  for (let i = 0; i < 26; i++) { const s = pon(caja(.07, .17, .012), i % 2 ? amarillo : oscuro, -1.86 + i * .149, .68, 1.357, mesaX, false); s.rotation.z = -.5; }
  const pistones = [-1, 1].map(s => { pon(caja(.36, 1, .9), oscuro, BX + s * 2.75, .5, 0); const cil = pon(new THREE.CylinderGeometry(.17, .17, .55, 20).rotateZ(Math.PI / 2), amarillo, BX + s * 2.38, .68, 0), vast = pon(new THREE.CylinderGeometry(.08, .08, 1, 14).rotateZ(Math.PI / 2), std(0xe8eef4, { metalness: 1, roughness: .15 }), 0, .68, 0); return { s, vast, cil }; });

  // caja de suelo con frente de vidrio: roca o relleno
  const SW = 3.3, SD = 2.2, YB = 1.5;
  pon(caja(SW + .1, .07, SD + .1), oscuro, 0, .825, 0, mesaX); for (const x of [-1, 1]) { pon(caja(.07, .7, SD + .1), acero, x * (SW / 2 + .04), 1.14, 0, mesaX); for (const z of [-1, 1]) pon(caja(.1, .74, .1), oscuro, x * (SW / 2 + .04), 1.15, z * (SD / 2 + .03), mesaX); }
  pon(caja(SW, .66, .05), acero, 0, 1.17, -SD / 2, mesaX); pon(new THREE.PlaneGeometry(SW, .66), vidrio(0xdff6ff, .08), 0, 1.17, SD / 2 + .04, mesaX, false);
  const roca = new THREE.Group(), relleno = new THREE.Group(); mesaX.add(roca, relleno);
  { pon(caja(SW - .04, .6, SD - .04), detallar(std(0x5f666e, { roughness: .85 }), { escala: 3.4, color2: 0x2c3036, contraste: 2.4, relieve: .09, extra: 'float vn=abs(fbm(vObj*2.1+4.)-.5);diffuseColor.rgb*=.55+.45*smoothstep(.0,.035,vn);diffuseColor.rgb+=.2*step(.76,vnoise(vObj*38.));' }), 0, 1.17, 0, roca);
    pon(caja(SW - .04, .6, SD - .04), detallar(std(0xb88a52, { roughness: .95 }), { escala: 9, color2: 0x7a5530, contraste: 2, relieve: .03, extra: 'float cp=vObj.y+fbm(vObj*1.6)*.16;diffuseColor.rgb*=.75+.5*step(.5,fract(cp*6.))*.6;' }), 0, 1.17, 0, relleno);
    const gr = instancias(new THREE.IcosahedronGeometry(.05, 0), std(0xffffff, { roughness: .9 }), 260, (i, m, c) => { const r = .5 + R() * .9; c.setHSL(.08, .3, .35 + R() * .3); return matriz((R() - .5) * (SW - .2), 1.46 + R() * .03, (R() - .5) * (SD - .2), R() * 6, R() * 6, 0, r); }, { sombra: false }); for (let i = 0; i < 260; i++) gr.setColorAt(i, col.setHSL(.08, .3, .3 + R() * .3)); relleno.add(gr);
    const pi = instancias(new THREE.DodecahedronGeometry(.08, 0), std(0x70767e, { roughness: .8 }), 40, () => matriz((R() - .5) * (SW - .3), 1.46, (R() - .5) * (SD - .3), R() * 6, R() * 6, 0, .4 + R() * .9, .35)); roca.add(pi); }

  // ——— Edificio a escala ———
  const FH = .235, NMAX = 20, EW = 1.5, ED = 1;
  const edif = new THREE.Group(); mesaX.add(edif);
  const hormigon = detallar(std(0xe4ddd0, { roughness: .7 }), { escala: 8, color2: 0xbfb6a6, contraste: 1.2 });
  const im = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; edif.add(m); return m; };
  const losas = im(caja(EW + .12, .045, ED + .12), hormigon, NMAX + 2), cols = im(caja(.055, 1, .055), std(0xd8d2c4, { roughness: .6 }), NMAX * 8);
  const vidM = std(0xffffff, { roughness: .12, metalness: .4, emissive: 0xffffff, emissiveIntensity: .6 }); vidM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;'); };
  const vent = im(caja(.3, FH * .6, .012), vidM, NMAX * 12);
  const tirM = std(0xff7a1a, { metalness: .6, roughness: .35, emissive: 0x6a2800 }), tir = im(caja(1, .03, .025), tirM, NMAX * 8);
  const grietas = im(caja(1, .008, .006), new THREE.MeshBasicMaterial({ color: 0x140c08 }), 420); grietas.castShadow = false;
  const escombro = im(new THREE.DodecahedronGeometry(.045, 0), std(0xbdb4a4, { roughness: .9 }), 130);
  const amort = [-1, 1].flatMap(s => [-1, 1].map(z => pon(torno([[0, 0], [.14, 0], [.14, .03], [.09, .05], [.12, .08], [.09, .11], [.14, .13], [.14, .16], [0, .16]], 20), tirM, s * .64, YB - .03, z * .4, edif)));
  pon(caja(EW + .34, .09, ED + .3), std(0x70767e), 0, YB - .02, 0, edif);
  const techo = new THREE.Group(); edif.add(techo); pon(caja(.36, .16, .3), hormigon, .3, .1, -.1, techo); pon(new THREE.CylinderGeometry(.012, .018, .55, 8), acero, -.35, .3, 0, techo); pon(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: C(0xff3020).multiplyScalar(3) }), -.35, .6, 0, techo, false);
  const grietaDef = Array.from({ length: 420 }, (_, i) => ({ piso: Math.floor(R() ** 1.5 * NMAX), x: (Math.floor(R() * 4) - 1.5) * .47, dy: .08 + R() * .84, ang: (R() - .5) * 2.4, l: .05 + R() * .09, u: R() }));
  const rotas = Array.from({ length: NMAX * 12 }, () => R()), escombros = Array.from({ length: 130 }, () => ({ u: R(), piso: R(), x: (R() - .5) * 2.4, z: R(), t: R(), g: R() * 6 }));
  const rotEdif = etiqueta(.52); const rotSuelo = etiqueta(.44);

  // ——— Maqueta del terreno con la falla ———
  const TX = -3.25, TY = 1.75, TW = 4.5, TD = 3.2, EX = -1.9, HY = -.62, KM = 3.8 / 200;
  const U = { rP: { value: -9 }, rS: { value: -9 }, aP: { value: 0 }, aS: { value: 0 }, t: { value: 0 } };
  const terr = new THREE.Group(); terr.position.set(TX, TY, 0); escena.add(terr);
  for (const x of [-1.8, 1.8]) for (const z of [-1.2, 1.2]) pon(caja(.14, .9, .14), oscuro, TX + x, .45, z); pon(caja(TW + .3, .12, TD + .3), std(0x4a3020, { roughness: .4 }), TX, .92, 0);
  const altura = (x, z) => Math.max(0, fbm(x * .9 + 3, 0, z * .9, 4) * .5 + .04) * suave(.15, .9, Math.abs(z - .25) + Math.max(0, x - .4) * .2) + .004 * (x > EX - z * .25 ? 1 : 12);
  const ondaGLSL = `uniform float rP,rS,aP,aS,t;varying vec3 wL;`;
  const conOndas = (mat, cuerpo) => { mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 wL;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nwL=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ondaGLSL}\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n${cuerpo}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{vec3 d3=wL-vec3(${EX.toFixed(2)},${HY.toFixed(2)},${(TD / 2).toFixed(2)});float d2=length(wL.xz-vec2(${EX.toFixed(2)},0.));float dd=wL.y<-.02?length(d3):d2;
    float p=exp(-pow((dd-rP)/.05,2.))+.4*exp(-pow((dd-rP+.17)/.05,2.));float q=exp(-pow((dd-rS)/.08,2.))+.55*exp(-pow((dd-rS+.25)/.07,2.));totalEmissiveRadiance+=vec3(.15,.6,1.6)*p*aP*1.5+vec3(1.7,.25,.08)*q*aS*1.6;}`); }; mat.customProgramCacheKey = () => 'ondas' + cuerpo.length; return mat; };
  const supG = new THREE.PlaneGeometry(TW, TD, 150, 110).rotateX(-Math.PI / 2); { const p = supG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), borde = suave(0, .12, Math.min(TW / 2 - Math.abs(x), TD / 2 - Math.abs(z))); p.setY(i, altura(x, z) * borde); } supG.computeVertexNormals(); }
  pon(supG, conOndas(std(0x4f8a3c, { roughness: .9 }), `float n=fbm(wL*3.);diffuseColor.rgb=mix(vec3(.07,.2,.045),vec3(.24,.34,.09),smoothstep(.35,.65,n));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.16,.09),smoothstep(.1,.3,wL.y));
    float rio=abs(wL.z+.75+sin(wL.x*2.3)*.18);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.2,.38),smoothstep(.07,.04,rio));
    float fa=abs(wL.x-(${EX.toFixed(2)}-wL.z*.25)+fbm(wL*5.)*.14-.07);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.02,.01),smoothstep(.05,.015,fa));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.32,.18),smoothstep(.1,.05,fa)*smoothstep(.02,.05,fa));
    float cam=abs(wL.z-.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.22),smoothstep(.035,.02,cam)*step(${(EX + .1).toFixed(2)},wL.x));`), 0, 0, 0, terr);
  const estratos = `float y=wL.y+fbm(wL*2.)*.09+step(${(EX - .1).toFixed(2)},wL.x+(wL.y)*.45)*.1;vec3 c=y>-.12?vec3(.2,.11,.05):y>-.3?vec3(.42,.27,.13):y>-.48?vec3(.23,.2,.18):y>-.68?vec3(.36,.16,.09):vec3(.13,.12,.14);diffuseColor.rgb=c*(.75+.6*fbm(wL*11.));diffuseColor.rgb*=1.-.75*smoothstep(.035,.008,abs(wL.x+wL.y*.45-(${(EX - .1).toFixed(2)})+fbm(wL*6.)*.07-.03));`;
  for (const [w, x, z, ry] of [[TW, 0, TD / 2, 0], [TW, 0, -TD / 2, Math.PI], [TD, -TW / 2, 0, -Math.PI / 2], [TD, TW / 2, 0, Math.PI / 2]]) { const g = new THREE.PlaneGeometry(w, .76).rotateY(ry).translate(x, -.38, z); pon(g, conOndas(std(0x6a4a30, { roughness: .9 }), estratos), 0, 0, 0, terr); }
  const puntoM = (color, k) => new THREE.SpriteMaterial({ map: texturaPunto(), color: C(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const foco = new THREE.Sprite(puntoM(0xff6020, 3)); foco.position.set(EX, HY, TD / 2 + .03); terr.add(foco);
  const epi = pon(new THREE.OctahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: C(0xff4020).multiplyScalar(2.5) }), EX, .33, 0, terr, false); const epiH = new THREE.Sprite(puntoM(0xff5030, 1.6)); epiH.position.copy(epi.position); terr.add(epiH);
  for (let i = 0; i < 9; i++) pon(new THREE.SphereGeometry(.014, 6, 4), new THREE.MeshBasicMaterial({ color: C(0xffa050).multiplyScalar(2) }), EX, HY + i * .1 + .05, TD / 2 + .02, terr, false);
  const arboles = instancias(new THREE.ConeGeometry(.06, .17, 7), std(0x2f6a34, { roughness: .9 }), 190, (i, m, c) => { const x = (R() - .5) * (TW - .3), z = (R() - .5) * (TD - .3); if (Math.abs(z - .25) < .25 || Math.abs(z + .75 + Math.sin(x * 2.3) * .18) < .14) return false; return matriz(x, altura(x, z) + .07, z, 0, 0, 0, .6 + R() * .8); }); terr.add(arboles);
  const casas = []; for (let i = 0; i < 16; i++) { const x = .35 + (i % 5) * .3 + R() * .08, z = .55 + Math.floor(i / 5) * .22, h = .08 + R() * .09; casas.push({ geo: caja(.13, h, .11), m: matriz(x - 1.2, altura(x - 1.2, z) + h / 2, z), color: [0xf0e0c0, 0xe08060, 0x80b0d0, 0xf0c050][i % 4] }, { geo: new THREE.ConeGeometry(.11, .07, 4), m: matriz(x - 1.2, altura(x - 1.2, z) + h + .035, z, 0, Math.PI / 4), color: 0x9a3a2a }); }
  pon(unir(casas), std(0xffffff, { vertexColors: true }), 0, 0, 0, terr);
  const est = new THREE.Group(); terr.add(est); pon(caja(.24, .17, .2), std(0xf4f6f8), 0, .09, 0, est); pon(new THREE.ConeGeometry(.2, .11, 4).rotateY(Math.PI / 4), std(0xd03a2a), 0, .23, 0, est); pon(new THREE.CylinderGeometry(.008, .012, .52, 6), acero, .15, .26, 0, est); const bal = new THREE.Sprite(puntoM(0x40ff90, 2)); bal.position.set(.15, .54, 0); bal.scale.setScalar(.22); est.add(bal);
  const rotEst = etiqueta(.36, est, '#c8ffe0'); rotEst.position.set(0, .82, 0);
  const rotEpi = etiqueta(.36, terr, '#ffd0c0'); rotEpi.position.set(EX - .25, .5, .95); rotEpi.escribe('Epicentro');
  const rotOndas = etiqueta(.46); rotOndas.position.set(TX, 3.35, -1.2);

  // ——— Sismógrafo de papel ———
  const sg = new THREE.Group(); sg.position.set(-1.05, .82, 2.95); sg.rotation.x = -.62; escena.add(sg);
  const papel = lienzo(1024, 320, () => { });
  pon(caja(3.25, 1.12, .1), std(0x4a2e1c, { roughness: .35 }), 0, 0, -.08, sg);
  pon(new THREE.PlaneGeometry(2.88, .9), std(0x8a8a8a, { map: papel, roughness: .95, emissive: 0xffffff, emissiveMap: papel, emissiveIntensity: .12 }), 0, 0, -.02, sg, false);
  for (const x of [-1.52, 1.52]) { pon(new THREE.CylinderGeometry(.075, .075, 1.06, 20), laton, x, 0, .02, sg); }
  const pluma = new THREE.Group(); sg.add(pluma); pon(caja(.028, .028, .5), laton, 0, 0, .25, pluma); pon(new THREE.ConeGeometry(.035, .12, 10).rotateX(-Math.PI / 2), std(0x8a1020), 0, 0, .04, pluma);
  for (const x of [-1.3, 1.3]) pon(caja(.14, .62, .14), oscuro, -1.05 + x, .31, 2.9);

  // ——— Estado y movimiento ———
  const val = { magnitud: 6, dist: 50, suelo: 'relleno', altura: 10, refuerzo: false };
  let probado = false, sismos = 0, danoAct = 0, ev = null, reloj = 0, dicho = false, enCamara = 'inicio', vis = { d: 0, sway: 0, x: 0 }, redib = 0;
  const amp = () => Math.pow((intensidad(val.magnitud, val.dist, val.suelo) - 1) / 11, 1.4);
  const camaras = { inicio: { pos: [-.15, 5.7, 11.4], mira: [-.25, 2.15, .2], fov: 43, ampMax: 2.2 }, edificio: { pos: [5, 3.8, 7], mira: [BX, 2.7, 0], fov: 42 }, falla: { pos: [TX - .6, 5.1, 6.3], mira: [TX, 1.5, .3], fov: 40 }, estacion: { pos: [-1.05, 4.6, 7.3], mira: [-1.05, .95, 2.6], fov: 38 } };
  const encuadre = () => { const h = val.altura * FH, m = YB + h / 2, e = Math.max(0, h - 2.35); camaras.inicio.mira[1] = 2.15 + e * .42; camaras.inicio.pos = [-.15, 5.7 + e * .6, 11.4 + e * 1.35]; camaras.edificio.mira[1] = m; const d = Math.max(5.4, (h + 2) * 1.5); camaras.edificio.pos = [BX + d * .34, m + d * .2, d * .93]; };
  if (esc.w < esc.h) camaras.inicio.fov = 50;
  encuadre();

  // señal del suelo en función del tiempo de pantalla
  const env = (x, sube, dur) => x <= 0 ? 0 : suave(0, sube, x) * (1 - suave(dur * .55, dur, x));
  const senal = (e, tau) => { const p = tau - e.tauP, s = tau - e.tauS; return { p: env(p, .12, e.tauS - e.tauP + 1) * (ruido(tau * 23, 3) * .7 + Math.sin(tau * 41) * .5) * .22, s: env(s, .45, e.dur) * (Math.sin(s * 6.2832 / e.per) * .85 + ruido(tau * 17, 9) * .35) }; };
  const dibujaPapel = tau => {
    const { g } = papel.userData, W = 1024, H = 320; g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(190,80,60,.25)'; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#3a2a1a'; g.font = '700 30px Figtree, sans-serif'; g.textAlign = 'left'; g.fillText('SISMÓGRAFO DE LA ESTACIÓN', 18, 36);
    const total = ev ? ev.tauS + ev.dur : 10, X = t => 16 + t / total * (W - 40), mid = H * .6, A = ev ? 30 + ev.A * 110 : 0;
    g.strokeStyle = '#1c1c28'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, mid);
    const fin = ev ? Math.min(tau, total) : total; for (let t = 0; t <= fin; t += total / 900) { const s = ev ? senal(ev, t) : { p: 0, s: 0 }; g.lineTo(X(t), mid + ruido(t * 30) * 2 + (s.p + s.s) * A); } g.stroke();
    if (ev) for (const [t, n, c] of [[ev.tauP, 'P', '#1668d8'], [ev.tauS, 'S', '#d03018']]) if (tau >= t) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(X(t), 56); g.lineTo(X(t), H - 14); g.stroke(); g.font = '800 44px Figtree, sans-serif'; g.fillText(n, X(t) + 8, 92); }
    if (ev && tau >= ev.tauS) { g.fillStyle = '#3a2a1a'; g.font = '800 34px Figtree, sans-serif'; g.textAlign = 'right'; g.fillText(`S − P = ${fmt(tPS(val.dist), 1)} s`, W - 20, 40); }
    papel.needsUpdate = true; return ev ? mid + (() => { const s = senal(ev, Math.min(tau, total)); return (s.p + s.s) * A; })() : mid;
  };

  const resetear = () => { probado = false; ev = null; danoAct = 0; vis.d = 0; U.aP.value = U.aS.value = 0; U.rP.value = U.rS.value = -9; dibujaPapel(0); pluma.position.set(1.4, 0, 0); };
  const iniciar = () => {
    resetear(); probado = true; sismos++; danoAct = dano(val.magnitud, val.dist, val.suelo, val.altura, val.refuerzo);
    const rate = Math.max(2, llegadaS(val.dist) / 4.5);
    ev = { t: 0, rate, tauP: llegadaP(val.dist) / rate, tauS: llegadaS(val.dist) / rate, dur: 4 + (val.magnitud - 4) * 1.6, per: lim(SUELOS[val.suelo].T * 1.2, .38, 1.2), A: amp(), s: false, p: false, fin: false };
    audio.efecto('temblor');
    if (!dicho) { dicho = true; avisar('Primero llega la onda P (azul), más rápida y suave; después la S (roja), que sacude de lado. Movimiento exagerado y tiempo acelerado.', 8); }
  };

  const colocar = (t) => {
    const n = val.altura, d = vis.d, sway = vis.sway, col0 = val.refuerzo, cae = suave(.74, .95, d), base = val.refuerzo ? .06 : 0;
    const forma = i => Math.sin(Math.min(1, i / n) * Math.PI / 2) ** 1.2;
    const dx = i => sway * forma(i) + (i > 0 ? d * d * .22 * forma(i) : 0) + (i > 1 ? cae * .22 : 0) + base * 0;
    const py = i => YB + .05 + i * FH - (i > 1 ? cae * FH * .62 : i === 1 ? cae * FH * .62 : 0);
    const incl = i => (i > 0 ? cae * (.07 + .02 * Math.sin(i)) : 0);
    for (let i = 0; i <= NMAX + 1; i++) { const si = i <= n; a.set(dx(i), py(i), 0); q.setFromEuler(EU.set(0, 0, -incl(i))); losas.setMatrixAt(i, M.compose(a, q, tam.setScalar(si ? 1 : 0))); }
    let c = 0, v = 0, r = 0;
    for (let f = 0; f < NMAX; f++) {
      const si = f < n, x0 = dx(f), x1 = dx(f + 1), y0 = py(f), y1 = py(f + 1), h = y1 - y0, ang = Math.atan2(x1 - x0, h), lar = Math.hypot(x1 - x0, h);
      q.setFromEuler(EU.set(0, 0, -ang));
      for (const x of [-1.5, -.5, .5, 1.5]) for (const z of [-1, 1]) { a.set((x0 + x1) / 2 + x * .49, (y0 + y1) / 2, z * ED / 2); cols.setMatrixAt(c++, M.compose(a, q, tam.set(1, si ? lar : 0, 1).multiplyScalar(si ? 1 : 0))); }
      for (let k = 0; k < 12; k++) {
        const lado = k < 6 ? 1 : -1, j = k % 6, frente = j < 3, id = f * 12 + k, rota = rotas[id] < (d - .18) * 1.25;
        if (frente) { a.set((x0 + x1) / 2 + (j - 1) * .49, (y0 + y1) / 2 - .008, lado * (ED / 2 - .03)); q.setFromEuler(EU.set(0, 0, -ang)); tam.set(1.38, 1, 1); }
        else { a.set((x0 + x1) / 2 + lado * .735, (y0 + y1) / 2 - .008, (j - 4) * .32); q.setFromEuler(EU.set(0, Math.PI / 2, -ang)); tam.set(.95, 1, 1); }
        vent.setMatrixAt(v, M.compose(a, q, tam.multiplyScalar(si ? 1 : 0)));
        const luz = rotas[(id * 7) % rotas.length]; vent.setColorAt(v, rota ? col.setRGB(.015, .015, .02) : luz < .55 ? col.setRGB(1, .72 + luz * .3, .34) : col.setRGB(.12, .25, .42)); v++;
      }
      for (let k = 0; k < 8; k++) {
        const lado = k < 4 ? 1 : -1, bahia = (k % 4) < 2 ? -1 : 1, s = k % 2 ? 1 : -1, w = .49, dy = y1 - y0, xa = bahia * .49 - s * w / 2 + x0, xb = bahia * .49 + s * w / 2 + x1;
        a.set((xa + xb) / 2, (y0 + y1) / 2, lado * (ED / 2 + .035)); q.setFromEuler(EU.set(0, 0, Math.atan2(dy, xb - xa))); tir.setMatrixAt(r++, M.compose(a, q, tam.set(Math.hypot(xb - xa, dy), 1, 1).multiplyScalar(si && col0 ? 1 : 0)));
      }
    }
    cols.instanceMatrix.needsUpdate = vent.instanceMatrix.needsUpdate = tir.instanceMatrix.needsUpdate = losas.instanceMatrix.needsUpdate = true; vent.instanceColor.needsUpdate = true;
    grietaDef.forEach((g, i) => { const si = g.piso < n && g.u < (d - .06) * 1.1, x0 = dx(g.piso), x1 = dx(g.piso + 1), y0 = py(g.piso), y1 = py(g.piso + 1); a.set(mez(x0, x1, g.dy) + g.x * (49 / 47) + ((i % 3) - 1) * .012, mez(y0, y1, g.dy), ED / 2 + .032); q.setFromEuler(EU.set(0, 0, g.ang)); grietas.setMatrixAt(i, M.compose(a, q, tam.set(g.l, 1, 1).multiplyScalar(si ? 1 : 0))); }); grietas.instanceMatrix.needsUpdate = true;
    const cayo = ev ? ev.t - ev.tauS : 99;
    escombros.forEach((e, i) => { const si = e.u < (d - .3) * 1.4, desde = YB + e.piso * n * FH, tc = cayo - e.t * 2.2, y = tc < 0 ? desde : Math.max(YB + .04, desde - 3.2 * tc * tc), k = lim(tc * 1.6, 0, 1); a.set(mez(dx(e.piso * n) + (e.x > 0 ? .74 : -.74) * (e.z > .5 ? 1 : .6), e.x * 1.25, k), y, mez(ED / 2, ED / 2 + .05 + e.z * .5, k)); q.setFromEuler(EU.set(e.g + y * 3, e.g * 2, y * 2)); escombro.setMatrixAt(i, M.compose(a, q, tam.setScalar(si && tc > 0 ? .5 + e.z : 0))); }); escombro.instanceMatrix.needsUpdate = true;
    techo.position.set(dx(n), py(n), 0); techo.rotation.z = -incl(n);
    for (const m of amort) m.visible = val.refuerzo;
  };

  const ponerTextos = () => {
    const n = val.altura, res = resonancia(n, val.suelo);
    rotEdif.escribe(`${n} piso${n > 1 ? 's' : ''} · periodo ≈ ${fmt(periodo(n), 1)} s${res ? ' · ¡resonancia!' : ''}`, res ? '#ffd060' : '#eaf6ff');
    rotSuelo.escribe(`${SUELOS[val.suelo].n}: periodo ≈ ${fmt(SUELOS[val.suelo].T, 1)} s`);
    roca.visible = val.suelo === 'roca'; relleno.visible = !roca.visible;
    est.position.set(EX + val.dist * KM, altura(EX + val.dist * KM, .0) + .01, 0); rotEst.escribe(`Estación · ${fmt(val.dist, 0)} km`);
    foco.scale.setScalar(.25 + (val.magnitud - 4) * .11); epiH.scale.setScalar(.3 + (val.magnitud - 4) * .1);
  };
  ponerTextos(); resetear(); colocar(0);

  const ondaEn = (r, z) => { const x = EX + lim(r < 0 ? .7 : r, .2, 3.9); return [TX + Math.min(x, TW / 2 - .15), TY + .3, z]; };
  const SCI = x => { const e = Math.floor(Math.log10(x)); return `${fmt(x / 10 ** e, 1)}×10${String(e).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')} J`; };

  return {
    ambiente: 'volcan', camaras, valores: val, sueloCamara: () => .6,
    get puntos() {
      return [
        { id: 'epicentro', n: 'Epicentro', p: [TX + EX, TY + .35, 0], cam: 'falla' },
        { id: 'ondaP', n: 'Onda P', p: () => ondaEn(ev ? U.rP.value : .55, -1), cam: 'falla' },
        { id: 'ondaS', n: 'Onda S', p: () => ondaEn(ev ? U.rS.value : .3, 1.1), cam: 'falla' },
        { id: 'edificio', n: 'Edificio', p: [BX + .8, YB + val.altura * FH * .7, .5], cam: 'edificio' },
        { id: 'base', n: 'Suelo y base', p: [BX + 1.4, 1.15, 1.15], cam: 'edificio' }
      ];
    },
    controles: [
      { id: 'iniciar', t: 'b', n: 'Iniciar el sismo', pri: 1 },
      { id: 'magnitud', t: 'r', n: 'Magnitud', min: 4, max: 8, paso: .1, u: '', d: 1 }, { id: 'dist', t: 'r', n: 'Distancia al epicentro', min: 10, max: 200, paso: 5, u: 'km', d: 0 },
      { id: 'suelo', t: 'o', n: 'Suelo bajo el edificio', op: [['roca', 'Roca'], ['relleno', 'Relleno blando']] }, { id: 'altura', t: 'r', n: 'Altura del edificio', min: 1, max: 20, paso: 1, u: 'pisos', d: 0 }, { id: 'refuerzo', t: 's', n: 'Refuerzo sísmico' }
    ],
    poner(id, v) {
      if (id === 'iniciar') { iniciar(); return; }
      if (id === 'magnitud') val.magnitud = lim(Math.round(+v * 10) / 10, 4, 8); else if (id === 'dist') val.dist = lim(+v, 10, 200);
      else if (id === 'suelo') { if (!SUELOS[v]) return; val.suelo = v; } else if (id === 'altura') val.altura = lim(Math.round(+v), 1, 20); else if (id === 'refuerzo') val.refuerzo = !!v; else return;
      resetear(); ponerTextos(); encuadre(); colocar(0); if (id === 'altura' && (esc.toma === camaras.edificio || esc.toma === camaras.inicio)) esc.ir(esc.toma);
      audio.efecto(id === 'refuerzo' || id === 'suelo' ? 'clic' : 'toque');
      if (id === 'refuerzo' && val.refuerzo) avisar('Diagonales y aisladores en la base: el edificio disipa energía y se deforma menos.', 5);
    },
    estado: () => ({ probado, magnitud: val.magnitud, dist: val.dist, suelo: val.suelo, altura: val.altura, refuerzo: val.refuerzo, intensidad: intensidad(val.magnitud, val.dist, val.suelo), tPS: tPS(val.dist), resonancia: resonancia(val.altura, val.suelo), dano: danoAct, energia: energia(val.magnitud), sismos }),
    lecturas() {
      const I = intensidad(val.magnitud, val.dist, val.suelo);
      return [
        ['Intensidad aquí', `${ROMANOS[I]} · ${PERCIBE[I].toLowerCase()}`], ['Energía liberada', SCI(energia(val.magnitud))],
        ['Entre P y S', `${fmt(tPS(val.dist), 1)} s (≈ ${fmt(VP, 1)} y ${fmt(VS, 1)} km/s)`],
        ['Periodo edificio / suelo', `${fmt(periodo(val.altura), 1)} s / ${fmt(SUELOS[val.suelo].T, 1)} s${resonancia(val.altura, val.suelo) ? ' · resonancia' : ''}`],
        ['Daño en la maqueta', ev || danoAct ? `${fmt(danoAct * 100, 0)} %` : 'sin sismo']
      ];
    },
    grafica: {
      titulo: 'Sismograma en la estación (segundos reales)', leyenda: [['Onda P', '#4aa8ff'], ['Onda S', '#ff6a50']],
      dibujar(g, w, h) {
        const tp = llegadaP(val.dist), ts = llegadaS(val.dist), max = ts * 1.9 + 8, X = t => 6 + t / max * (w - 12), mid = h / 2 - 5, A = amp(), ahora = ev ? ev.t * ev.rate : 0;
        g.font = '9px Figtree,sans-serif'; g.strokeStyle = 'rgba(200,220,255,.18)'; g.fillStyle = 'rgba(220,235,255,.75)'; g.lineWidth = 1; const paso = max > 80 ? 20 : max > 40 ? 10 : 5; for (let t = 0; t < max; t += paso) { g.beginPath(); g.moveTo(X(t), 0); g.lineTo(X(t), h - 12); g.stroke(); g.fillText(t + ' s', X(t) + 1, h - 2); }
        if (!ev) { g.beginPath(); g.moveTo(6, mid); g.lineTo(w - 6, mid); g.stroke(); g.fillText('Pulsa «Iniciar el sismo»', w / 2 - 50, mid - 8); return; }
        const fin = Math.min(max, ahora); for (const [c, de, a2] of [['#d8e4f0', 0, tp], ['#4aa8ff', tp, ts], ['#ff6a50', ts, max]]) { if (fin <= de) continue; g.strokeStyle = c; g.beginPath(); for (let i = 0; ; i++) { const t = Math.min(de + i * max / 500, fin, a2), k = t < tp ? 0 : t < ts ? .18 : Math.exp(-(t - ts) / (max * .28)); g.lineTo(X(t), mid + (ruido(t * 3.7 * 60 / max, 5) * 1.4) * k * (10 + A * (h * .42)) + ruido(t * 9) * .6); if (t >= fin || t >= a2) break; } g.stroke(); }
        g.strokeStyle = '#fff'; g.setLineDash([3, 3]); for (const t of [tp, ts]) if (ahora >= t) { g.beginPath(); g.moveTo(X(t), 2); g.lineTo(X(t), h - 12); g.stroke(); } g.setLineDash([]);
        if (ahora >= ts) g.fillText(`S − P = ${fmt(ts - tp, 1)} s`, X(ts) + 4, 10);
      }
    },
    alIr(c) { enCamara = c; esc.dof.uniforms.uAp.value = .22; },
    tocar(ray) {
      const cerca = (x, y, z, r) => ray.ray.distanceToPoint(a.set(x, y, z)) < r; let id;
      if (cerca(TX + EX, TY + .2, 0, .4) || cerca(TX + EX, TY + HY, TD / 2, .35)) id = 'epicentro';
      else if (cerca(BX, 1.15, 1.1, .7)) id = 'base'; else for (let i = 0; i <= val.altura; i++) if (cerca(BX, YB + i * FH, 0, .75)) id = 'edificio';
      if (id) audio.efecto('toque'); return id;
    },
    sobre(ray) { return ray.ray.distanceToPoint(a.set(BX, YB + val.altura * FH / 2, 0)) < Math.max(.8, val.altura * FH / 2) || ray.ray.distanceToPoint(a.set(TX + EX, TY + .2, 0)) < .4; },
    tick(dt, t) {
      reloj += dt; U.t.value = t; motas.userData.u.t.value = t;
      let x = 0, y = 0, sway = 0, P = 0, S = 0;
      if (ev) {
        ev.t += dt; const tau = ev.t, s = senal(ev, tau); P = s.p; S = s.s; const A = ev.A, k = esc.quieto ? .35 : 1;
        x = S * (.04 + A * .17) * k; y = P * (.03 + A * .1) * k;
        const amplif = lim(amplificacion(val.altura, val.suelo, val.refuerzo), .25, 5), q2 = tau - ev.tauS;
        sway = env(q2, .4 + amplif * .3, ev.dur + .6) * Math.sin(q2 * 6.2832 / ev.per - 1.3) * Math.min(.62, (.02 + A * .11) * amplif) * Math.min(1, .25 + val.altura * .15) * k;
        vis.d = danoAct * suave(ev.tauS + .2, ev.tauS + ev.dur * .6, tau);
        U.rP.value = tau * ev.rate * VP * KM; U.rS.value = tau * ev.rate * VS * KM;
        U.aP.value = (1 - suave(4.4, 5.2, U.rP.value)) * (.55 + A * .8); U.aS.value = (1 - suave(4.4, 5.2, U.rS.value)) * (.6 + A * .8);
        if (!ev.p && tau >= ev.tauP) { ev.p = true; audio.efecto('clic'); }
        if (!ev.s && tau >= ev.tauS) { ev.s = true; audio.efecto('temblor'); }
        if (!ev.fin && tau >= ev.tauS + ev.dur) { ev.fin = true; const d = danoAct; audio.efecto(d < .3 ? 'logro' : 'error'); avisar(d < .05 ? 'El edificio quedó sin daños.' : d < .3 ? 'Daños leves: algunas grietas.' : d < .7 ? `Daños serios${resonancia(val.altura, val.suelo) ? ' por resonancia' : ''}. Cambia la altura, el suelo o añade refuerzo y repite.` : 'La maqueta quedó muy dañada. En un edificio real, el diseño sismorresistente busca evitar esto.', 6); refrescar(); }
        redib += dt; if (redib > .05 && tau < ev.tauS + ev.dur + .2) { redib = 0; const yy = dibujaPapel(tau), total = ev.tauS + ev.dur; pluma.position.set((16 + Math.min(tau, total) / total * 984) / 1024 * 2.88 - 1.44, .45 - yy / 320 * .9, 0); }
        rotOndas.escribe(tau < ev.tauP ? 'Las ondas viajan por la corteza…' : tau < ev.tauS ? 'Llegó la onda P (primaria)' : tau < ev.tauS + ev.dur ? 'Llegó la onda S: la sacudida fuerte' : `S − P = ${fmt(tPS(val.dist), 1)} s`, tau < ev.tauP ? '#eaf6ff' : tau < ev.tauS ? '#8ccaff' : '#ffb0a0');
      } else rotOndas.escribe('');
      vis.x = x; vis.sway = sway; mesaX.position.set(BX + x, y, 0);
      for (const p of pistones) { const a0 = BX + p.s * 2.38, b0 = BX + x + p.s * 1.95; p.vast.position.x = (a0 + b0) / 2; p.vast.scale.x = Math.abs(a0 - b0); p.vast.position.y = .68; }
      terr.position.set(TX + (ev ? S * .012 : 0), TY + (ev ? P * .02 : 0), 0);
      colocar(t);
      rotEdif.position.set(BX, YB + val.altura * FH + .95 - vis.d * .1, 0); rotSuelo.position.set(BX, .42, 1.75);
      const lat = 1 + .25 * Math.sin(reloj * 4); epi.rotation.y = t * 1.5; epi.position.y = .36 + Math.sin(t * 2) * .025; epiH.scale.setScalar((.28 + (val.magnitud - 4) * .1) * lat);
    }
  };
}
