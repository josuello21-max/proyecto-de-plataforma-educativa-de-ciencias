// Reciclaje en una playa de Panamá: clasifica lo que trae la marea, mira cuánto tarda en degradarse y haz compost.
// La ciencia sale de js/modelos/reciclaje.js. Los tiempos son estimaciones; los objetos se ven más grandes de lo real.
import { azar, fbm, ruido, lim, mez, suave, fmt, mallaSDF, smin, elip, caps, detallar, instancias, colorear, matriz, lienzo, unir, tubo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { torno } from '../motor/laboratorio.js';
import { OBJETOS, PLAYA, CONTENEDORES, degradacion, certeza, marcador, tirar as anotar } from '../modelos/reciclaje.js';

const BZ = -1.15, BXS = [-3.4, -1.7, 0, 1.7, 3.4], PX = 15, CX = -14;
const COLOR = { papel: 0x1769d6, 'plástico': 0xf4b400, vidrio: 0x1f9d4c, 'orgánico': 0x93561f, resto: 0x5f676f };
const NOMBRE = { papel: 'PAPEL', 'plástico': 'PLÁSTICO', vidrio: 'VIDRIO', 'orgánico': 'ORGÁNICO', resto: 'RESTO' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), tiempo = { value: 0 };
  const SOL = V(-.55, .55, .35).normalize();
  escena.fog = new THREE.FogExp2(0xcfe6ee, .006); esc.camara.far = 700; esc.bloom.strength = .18; esc.bloom.threshold = 1.1; esc.dof.uniforms.uAp.value = .2;
  esc.fin.uniforms.uExp.value = .95; esc.fin.uniforms.uTinte.value.set(1.04, 1, .95); esc.fin.uniforms.uSat.value = 1.15; esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.45, dMax: 18 };
  escena.environment = esc.entorno({ arriba: 0x8cc0ee, abajo: 0xb89a6a, luces: [[-16, 14, 10, 8, 8, 0xffe2ac, 7], [18, 7, -10, 22, 6, 0xd8ecff, 1.5]], fuerza: .9 }); escena.environmentIntensity = .65;
  escena.add(cielo({ cenit: 0x2a7fd0, horizonte: 0xd4ecf2, sol: SOL.toArray(), colSol: 0xffe2b0, brillo: 1, nubes: .9, radio: 500 }));
  const L = new THREE.DirectionalLight(0xffe0b0, 3.1); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 4, far: 50 }); L.shadow.bias = -.0004; L.shadow.normalBias = .025;
  const enfoca = x => { L.position.copy(SOL).multiplyScalar(22); L.position.x += x; L.target.position.set(x, 0, -.4); }; enfoca(0); let zona = 0;
  escena.add(L, L.target, new THREE.HemisphereLight(0xcfe8ff, 0xa98a5a, .7));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .65, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .6, clearcoatRoughness: .3, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ——— Arena y orilla ———
  const alturaArena = (x, z) => -suave(-3.2, -8, z) * 1.15 + fbm(x * .35, z * .35, 2, 3) * .14 * suave(3.5, 7, Math.abs(z + .3) + Math.abs(x) * .25);
  const arena = detallar(std(0xe9cd93, { roughness: .96 }), { escala: 2.2, relieve: .035, color2: 0xd3ae72, contraste: 1.3, extra: `
    diffuseColor.rgb*=.9+.2*h31(floor(vObj*70.));float mo=smoothstep(-2.9,-4.4,vObj.z+vnoise(vec3(vObj.x*.9,0.,0.))*.5);diffuseColor.rgb*=1.-.34*mo;` });
  { const g = new THREE.PlaneGeometry(90, 24, 360, 96).rotateX(-Math.PI / 2).translate(0, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, alturaArena(p.getX(i), p.getZ(i))); g.computeVertexNormals(); pon(g, arena, 0, -.005, 0); }
  // conchas, piedritas y estrellas de mar
  const conchaG = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2); { const p = conchaG.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.cos(a * 11) * .09; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .45, p.getZ(i) * k * .85); } conchaG.computeVertexNormals(); }
  const conchas = instancias(conchaG, fis(0xffffff), 150, (i, m) => { const x = (R() - .5) * 46, z = i < 90 ? -3.1 - R() * 1.3 : 2.4 + R() * 5; const k = .035 + R() * .06; return matriz(x, alturaArena(x, z), z, 0, R() * 7, 0, k); });
  colorear(conchas, (i, c) => c.setHSL(.04 + R() * .08, .5 * R(), .65 + R() * .25)); escena.add(conchas);
  const estrella = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283, r = i % 2 ? .075 : .24; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .035, bevelThickness: .03, bevelSegments: 3 }).rotateX(-Math.PI / 2); })();
  for (const [x, z, a] of [[-4.6, 1.9, .2], [4.9, .2, 1.1], [PX - 4.6, 1.2, .7], [CX + 3, 1.4, 2]]) pon(estrella, detallar(fis(0xe8622a, { roughness: .55 }), { escala: 22, relieve: .004, color2: 0xf3a04a, contraste: 2 }), x, .025, z).rotation.y = a;

  // ——— Mar ———
  const marM = new THREE.MeshStandardMaterial({ color: 0x15a8b4, roughness: .14, metalness: .08, envMapIntensity: 1.2, transparent: true, depthWrite: false });
  marM.onBeforeCompile = s => { s.uniforms.t = tiempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*.5+vec2(t*.2,t*.14),t*.15))+.5*vnoise(vec3(p*1.4-vec2(t*.3,t*.1),t*.3))+.2*vnoise(vec3(p*3.6+vec2(0.,t*.6),t*.5));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist=-vW.z-4.15+sin(t*.8+vnoise(vec3(vW.x*.4,0.,0.))*6.)*.22+(vnoise(vec3(vW.x*1.4,t*.2,0.))-.5)*.35;
        diffuseColor.rgb=mix(vec3(.16,.62,.56),vec3(.005,.14,.32),smoothstep(1.,30.,dist));
        float enc=vnoise(vec3(vW.xz*vec2(2.6,3.4),t*.5));float espuma=smoothstep(.42,0.,dist)*.9+smoothstep(.14,0.,abs(dist-1.05-sin(t*.8)*.3))*.5;espuma*=smoothstep(.25,.7,enc);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,.96),espuma);diffuseColor.a=dist<0.?0.:clamp(.35+dist*.22+espuma,0.,.96);`)
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.2,h=ola(q),a=.35/(1.+length(vViewPosition)*.02);vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`); };
  marM.customProgramCacheKey = () => 'mar-reciclaje';
  pon(new THREE.PlaneGeometry(1000, 400).rotateX(-Math.PI / 2), marM, 0, -.22, -203, escena, false).receiveShadow = false;

  // ——— Islas y palmeras ———
  const sierra = (z, x0, x1, alto, color, sem) => { const g = new THREE.PlaneGeometry(x1 - x0, 1, 120, 8).translate((x0 + x1) / 2, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = p.getY(i), b = suave(x0, x0 + 30, x) * suave(x1, x1 - 30, x), h = Math.max(.02, .5 + fbm(x * .035 + sem, sem, 0, 5) * 1.5) * alto * b; p.setXYZ(i, x, -.5 + h * Math.sin(k * Math.PI / 2), z + (1 - k) * 12 + fbm(x * .1, k * 5, sem) * 5 * k); } g.computeVertexNormals(); pon(g, detallar(std(color, { roughness: 1 }), { escala: .25, color2: 0x1f4a2c, contraste: 1.6, relieve: 1 }), 0, 0, 0, escena, false).receiveShadow = false; };
  sierra(-140, -190, -40, 15, 0x3f7a3a, 3); sierra(-190, 20, 190, 19, 0x568a62, 8);
  const fronda = (() => { const pos = [], idx = []; const N = 26; for (let i = 0; i <= N; i++) { const u = i / N, x = u * 2.4, y = Math.sin(u * 2.2) * .55 - u * u * .75, w = Math.sin(Math.min(1, u * 1.15 + .05) * Math.PI) * .52 * (i % 2 ? 1 : .42); pos.push(x, y, 0, x + .22, y - w * .4, w, x + .22, y - w * .4, -w); } for (let i = 0; i < N; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const hojaPalma = std(0x3f8d28, { side: THREE.DoubleSide, roughness: .55 }), troncoM = detallar(std(0x9a7d5c), { escala: 2, estirar: [1, 6, 1], color2: 0x55422e, contraste: 1.6, relieve: .06 }), copas = [];
  const palma = (x, z, alto, caida) => { const c = new THREE.CatmullRomCurve3([V(x, -.3, z), V(x + caida * .15, alto * .5, z), V(x + caida, alto, z)]); pon(new THREE.TubeGeometry(c, 20, .17, 9), troncoM); const g = grupo(); g.position.copy(c.getPoint(1)); for (let i = 0; i < 11; i++) { const f = pon(fronda, hojaPalma, 0, 0, 0, g); f.rotation.set((R() - .5) * .3, i / 11 * 6.28 + R() * .3, (i % 3) * .28 - .1); f.scale.setScalar(.9 + R() * .35); } for (let i = 0; i < 4; i++) pon(new THREE.SphereGeometry(.15, 12, 10), std(0x7a6a1c), Math.cos(i * 1.7) * .18, -.2, Math.sin(i * 1.7) * .18, g); copas.push(g); };
  palma(-6.4, -2.9, 3.9, .9); palma(-7.6, -2.2, 3, -.5); palma(6.4, -3, 4.1, -.9); palma(PX + 6.2, -2.4, 4, -1.2); palma(CX - 4.4, -2.4, 4.3, .8);

  // ——— Etiquetas ———
  const etiqueta = (txt, { alto = .25, color = '#fff', fondo = 'rgba(12,30,40,.84)', padre = escena } = {}) => { const t = lienzo(1024, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(alto * 9.143, alto, 1); s.renderOrder = 12; padre.add(s); let antes; s.escribe = (x, col = color, fo = fondo) => { if (x + col + fo === antes) return; antes = x + col + fo; const { g } = t.userData; g.clearRect(0, 0, 1024, 112); g.font = '800 58px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(1020, g.measureText(x).width + 60); g.fillStyle = fo; g.beginPath(); g.roundRect(512 - w / 2, 10, w, 92, 46); g.fill(); g.fillStyle = col; g.fillText(x, 512, 59, w - 40); t.needsUpdate = true; }; s.escribe(txt); return s; };

  // ————————————————— Contenedores —————————————————
  const icono = (g, tipo) => {
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 11; g.lineJoin = g.lineCap = 'round';
    const traza = (pts, llena) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); llena ? g.fill() : g.stroke(); };
    if (tipo === 'papel') { traza([[78, 40], [152, 40], [182, 70], [182, 180], [78, 180]]); g.beginPath(); g.moveTo(150, 42); g.lineTo(150, 72); g.lineTo(180, 72); g.stroke(); for (let y = 96; y < 170; y += 26) { g.beginPath(); g.moveTo(100, y); g.lineTo(160, y); g.stroke(); } }
    if (tipo === 'plástico') { traza([[112, 34], [144, 34], [144, 56], [166, 82], [166, 184], [90, 184], [90, 82], [112, 56]]); g.fillRect(90, 110, 76, 34); g.fillRect(108, 20, 40, 14); }
    if (tipo === 'vidrio') { traza([[116, 30], [140, 30], [140, 78], [164, 104], [164, 184], [92, 184], [92, 104], [116, 78]]); g.beginPath(); g.moveTo(110, 120); g.lineTo(110, 162); g.stroke(); }
    if (tipo === 'orgánico') { g.beginPath(); g.moveTo(128, 70); g.bezierCurveTo(60, 30, 40, 150, 100, 184); g.quadraticCurveTo(128, 170, 156, 184); g.bezierCurveTo(216, 150, 196, 30, 128, 70); g.stroke(); g.beginPath(); g.moveTo(128, 70); g.quadraticCurveTo(122, 40, 140, 24); g.stroke(); g.beginPath(); g.ellipse(166, 36, 24, 12, -.5, 0, 7); g.fill(); }
    if (tipo === 'resto') { traza([[70, 66], [186, 66], [170, 188], [86, 188]]); g.beginPath(); g.moveTo(56, 64); g.lineTo(200, 64); g.stroke(); traza([[104, 38], [152, 38], [152, 60], [104, 60]]); for (const x of [104, 128, 152]) { g.beginPath(); g.moveTo(x, 94); g.lineTo(x, 160); g.stroke(); } }
  };
  const cuad = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); return s; };
  const prisma = (w, d, r, alto, agujero, conico = 1) => { const s = cuad(w, d, r); if (agujero) s.holes.push(cuad(w - agujero * 2, d - agujero * 2, r * .7)); const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 6, steps: 1 }).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = mez(conico, 1, lim(p.getY(i) / alto, 0, 1)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const botes = CONTENEDORES.map((tipo, i) => {
    const g = grupo(BXS[i], 0, BZ), cuerpo = grupo(0, 0, 0, g), m = fis(COLOR[tipo], { roughness: .36, clearcoat: .5 }), osc = std(C(COLOR[tipo]).multiplyScalar(.18).getHex(), { roughness: .9, side: THREE.DoubleSide });
    pon(prisma(1.32, 1, .16, 1.3, .07, .82), m, 0, .09, 0, cuerpo); pon(prisma(1.1, .8, .12, .05, 0), osc, 0, .12, 0, cuerpo);
    pon(prisma(1.42, 1.1, .18, .09, .1), m, 0, 1.36, 0, cuerpo);
    const bisagra = grupo(0, 1.46, -.54, cuerpo); pon(prisma(1.4, 1.08, .18, .06, 0), m, 0, 0, -.54, bisagra); bisagra.rotation.x = 1.25;
    for (const x of [-.5, .5]) pon(new THREE.CylinderGeometry(.11, .11, .14, 20).rotateZ(Math.PI / 2), std(0x1b1d20, { roughness: .8 }), x, .11, -.36, cuerpo);
    const tx = lienzo(256, 300, x => { icono(x, tipo); x.fillStyle = '#fff'; x.font = `900 ${tipo.length > 6 ? 45 : 52}px Figtree, system-ui, sans-serif`; x.textAlign = 'center'; x.fillText(NOMBRE[tipo], 128, 262, 248); });
    const car = pon(new THREE.PlaneGeometry(.94, 1.1), std(0xffffff, { map: tx, transparent: true, roughness: .4, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .18 }), 0, .72, .495, cuerpo, false); car.rotation.x = .087;
    const dentro = pon(caja(1.5, 1.6, 1.2), new THREE.MeshBasicMaterial({ visible: false }), 0, .75, 0, g, false); dentro.userData.bote = tipo;
    const aro = pon(new THREE.TorusGeometry(.95, .035, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true }), 0, .03, 0, g, false);
    return { tipo, g, cuerpo, bisagra, diana: dentro, aro, golpe: 0, mal: 0, n: 0, x: BXS[i] };
  });
  const bote = t => botes[CONTENEDORES.indexOf(t)];

  // ————————————————— Objetos: cada receta apoya en y = 0 —————————————————
  const periodicoT = lienzo(512, 384, g => { g.fillStyle = '#e9e5da'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#1c1c1c'; g.font = '900 70px Georgia, serif'; g.textAlign = 'center'; g.fillText('EL ISTMO', 256, 72); g.fillRect(24, 90, 464, 5); g.font = '700 30px Georgia, serif'; g.fillText('¡Playas limpias en Panamá!', 256, 130); g.fillStyle = '#5b9ac0'; g.fillRect(36, 150, 200, 130); g.fillStyle = '#e8c87a'; g.fillRect(36, 240, 200, 40); g.fillStyle = '#3d7a34'; g.beginPath(); g.arc(190, 190, 30, 0, 7); g.fill(); g.fillStyle = '#6a665e'; for (let y = 156; y < 360; y += 16) { g.fillRect(262, y, 100 + R() * 16, 7); g.fillRect(392, y, 70 + R() * 24, 7); } for (let y = 300; y < 360; y += 16) g.fillRect(36, y, 170 + R() * 30, 7); });
  const plasticoM = fis(0xbfe8ff, { transparent: true, opacity: .58, roughness: .08, clearcoat: 1, emissive: 0x1a4a66, emissiveIntensity: .25, depthWrite: false, side: THREE.DoubleSide });
  const acostar = (g, y) => { g.rotation.z = Math.PI / 2; g.position.y = y; };
  const RECETA = {
    periodico(g) { for (let i = 0; i < 4; i++) pon(caja(.82, .028, .6), std(0xd9d4c6, { roughness: .9 }), (R() - .5) * .03, .016 + i * .03, (R() - .5) * .03, g).rotation.y = (R() - .5) * .07; const t = pon(new THREE.PlaneGeometry(.8, .58, 12, 1).rotateX(-Math.PI / 2), std(0xffffff, { map: periodicoT, roughness: .85, side: THREE.DoubleSide }), 0, .136, 0, g); const p = t.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getX(i) - .18) ** 2 * .8); t.geometry.computeVertexNormals(); },
    carton(g) { const m = detallar(std(0xb98a52, { roughness: .9 }), { escala: 16, relieve: .004, color2: 0x9c6f3c, contraste: 1 }), cinta = fis(0xd9bd85, { roughness: .3 }); pon(caja(.66, .42, .5), m, 0, .21, 0, g); pon(caja(.14, .425, .505), cinta, 0, .212, 0, g); for (const [x, z, w, d, rx, rz] of [[-.43, 0, .24, .5, 0, -.5], [.43, 0, .24, .5, 0, .5], [0, -.34, .66, .22, .6, 0]]) pon(caja(w, .018, d), m, x, .475, z, g).rotation.set(rx, 0, rz); const t = lienzo(256, 128, x => { x.strokeStyle = '#4a2f16'; x.lineWidth = 9; for (const k of [56, 120]) { x.beginPath(); x.moveTo(k, 105); x.lineTo(k, 30); x.lineTo(k - 22, 55); x.moveTo(k, 30); x.lineTo(k + 22, 55); x.stroke(); } x.fillStyle = '#4a2f16'; x.fillRect(30, 112, 116, 9); }); pon(new THREE.PlaneGeometry(.26, .13), std(0xffffff, { map: t, transparent: true }), .19, .2, .253, g, false); },
    botella(g) { const q = grupo(0, 0, 0, g); pon(torno([[0, -.4], [.1, -.42], [.16, -.38], [.165, -.26], [.145, -.2], [.165, -.14], [.165, .14], [.15, .2], [.07, .31], [.055, .33], [.055, .4], [0, .4]], 32), plasticoM, 0, 0, 0, q); pon(new THREE.CylinderGeometry(.066, .066, .07, 24), fis(0x1763c9), 0, .43, 0, q); const t = lienzo(256, 64, x => { x.fillStyle = '#1e7fd6'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = '900 40px Figtree,sans-serif'; x.textAlign = 'center'; x.fillText('AGUA', 128, 46); x.fillText('AGUA', 0, 46); x.fillText('AGUA', 256, 46); }); pon(new THREE.CylinderGeometry(.168, .168, .19, 32, 1, true), fis(0xffffff, { map: t, side: THREE.DoubleSide }), 0, 0, 0, q); acostar(q, .17); },
    bolsa(g) { const geo = new THREE.SphereGeometry(1, 36, 26), p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), k = 1 + fbm(v.x * 2.6, v.y * 2.6, v.z * 2.6, 4) * .42 + Math.sin(a * 9) * .045 * (v.y + 1); const boca = suave(.35, 1, v.y); p.setXYZ(i, v.x * .34 * k * (1 - boca * .3), (v.y > -.4 ? v.y : -.4 + (v.y + .4) * .25) * .24 * k + .13, v.z * .22 * k * (1 - boca * .6)); } geo.computeVertexNormals(); const m = fis(0xf4fbff, { transparent: true, opacity: .68, roughness: .2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, emissive: 0x6a7a88, emissiveIntensity: .25 }); pon(geo, m, 0, 0, 0, g); for (const x of [-.14, .14]) pon(new THREE.TorusGeometry(.085, .02, 8, 24, Math.PI * 1.25), m, x, .42, 0, g); for (const o of g.children.slice(-2)) { o.scale.y = 1.55; o.rotation.z = -.4 + (o.position.x > 0 ? -.25 : .25); } },
    vidrio(g) { const q = grupo(0, 0, 0, g), m = fis(0x1c7a3a, { transparent: true, opacity: .86, roughness: .05, clearcoat: 1, envMapIntensity: 2.2, emissive: 0x06300f, emissiveIntensity: .5 }); pon(torno([[0, -.4], [.13, -.41], [.155, -.37], [.155, .06], [.13, .14], [.065, .24], [.052, .42], [.064, .43], [.064, .47], [0, .47]], 32), m, 0, 0, 0, q); pon(new THREE.CylinderGeometry(.157, .157, .2, 32, 1, true), std(0xf1e6c4, { side: THREE.DoubleSide }), 0, -.15, 0, q); acostar(q, .157); },
    frasco(g) { const m = fis(0xd4f2ee, { transparent: true, opacity: .42, roughness: .03, clearcoat: 1, envMapIntensity: 2.5, side: THREE.DoubleSide, depthWrite: false, emissive: 0x2a5a55, emissiveIntensity: .2 }); pon(torno([[0, .01], [.2, .01], [.23, .05], [.23, .36], [.18, .42], [.18, .47]], 40), m, 0, 0, 0, g); pon(new THREE.CylinderGeometry(.2, .2, .09, 40), std(0xd8b446, { metalness: .85, roughness: .3 }), 0, .51, 0, g); for (const [y, r] of [[.05, .228], [.37, .227]]) pon(new THREE.TorusGeometry(r, .01, 8, 40).rotateX(Math.PI / 2), fis(0xeaffff, { roughness: .05 }), 0, y, 0, g, false); },
    banano(g) {
      const fuera = fis(0xf7c81e, { roughness: .45, side: THREE.DoubleSide }), dentro = std(0xfbefbd, { roughness: .7, side: THREE.DoubleSide });
      for (let k = 0; k < 4; k++) { const q = grupo(0, 0, 0, g); q.rotation.y = k * 1.571 + .4 + (R() - .5) * .3; const tira = (dy, mat, ancho) => { const geo = new THREE.PlaneGeometry(1, 1, 16, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i); const w = ancho * Math.sin(Math.PI * Math.min(1, u * .82 + .16)); p.setXYZ(i, u * .46, Math.max(.015, .24 * (1 - u) ** 1.8) + Math.max(0, u - .8) * .2 + v * v * .09 + dy, v * w); } geo.computeVertexNormals(); pon(geo, mat, 0, 0, 0, q); }; tira(0, fuera, .2); tira(.012, dentro, .16); }
      pon(new THREE.CylinderGeometry(.03, .06, .17, 10), fis(0xc9a21a), 0, .3, 0, g); pon(new THREE.SphereGeometry(.034, 10, 8), std(0x4a2d10), 0, .39, 0, g);
      const mota = std(0x6a4210); for (let i = 0; i < 16; i++) { const a = R() * 7, d = .1 + R() * .26; pon(new THREE.SphereGeometry(.008 + R() * .008, 6, 4), mota, Math.cos(a) * d, .03 + .24 * (1 - d / .46) ** 1.8, Math.sin(a) * d, g, false).scale.y = .4; }
    },
    manzana(g) { const q = grupo(0, 0, 0, g), piel = fis(0xc61f1c, { roughness: .25 }), carne = std(0xf6e7b4, { roughness: .6 }); pon(torno([[.19, -.17], [.12, -.13], [.085, -.05], [.075, .02], [.09, .09], [.13, .14], [.19, .17]], 28), carne, 0, 0, 0, q); pon(torno([[0, -.22], [.06, -.25], [.17, -.235], [.205, -.19], [.19, -.165], [0, -.165]], 28), piel, 0, 0, 0, q); pon(torno([[0, .165], [.19, .165], [.215, .2], [.18, .255], [.08, .275], [0, .245]], 28), piel, 0, 0, 0, q); pon(new THREE.CylinderGeometry(.013, .016, .15, 8), std(0x50331a), .01, .32, 0, q).rotation.z = -.25; const h = pon(new THREE.SphereGeometry(.07, 12, 8), std(0x4d9a24), .09, .34, 0, q); h.scale.set(1, .15, .55); h.rotation.z = .4; for (const [x, y] of [[-.025, 0], [.025, .04]]) pon(new THREE.SphereGeometry(.018, 8, 6), std(0x2b150a), x, y, .078, q, false).scale.set(.7, 1.3, .6); q.position.y = .25; },
    panal(g) { const q = grupo(0, 0, 0, g), s = new THREE.Shape(); s.moveTo(-.34, .36); s.quadraticCurveTo(0, .31, .34, .36); s.lineTo(.34, .14); s.bezierCurveTo(.08, .08, .08, -.18, .28, -.3); s.quadraticCurveTo(0, -.4, -.28, -.3); s.bezierCurveTo(-.08, -.18, -.08, .08, -.34, .14); s.closePath(); const m = fis(0xf6f4ef, { roughness: .7, clearcoat: .15 }); pon(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 4, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, .045, 0), m, 0, 0, 0, q); pon(caja(.6, .018, .07), std(0x7cc4ee), 0, .17, -.29, q); for (const x of [-.39, .39]) pon(caja(.14, .025, .09), std(0x3a8fd8), x, .11, -.23, q); const pato = pon(new THREE.SphereGeometry(.06, 16, 10), std(0xf4c430), 0, .165, .2, q); pato.scale.y = .25; const ma = pon(new THREE.SphereGeometry(.09, 16, 10), std(0xc9a14a, { transparent: true, opacity: .55 }), .02, .16, .02, q, false); ma.scale.set(1, .06, 1.5); },
    envoltura(g) { const geo = new THREE.PlaneGeometry(.6, .34, 30, 16).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), punta = suave(.2, .3, Math.abs(x)), h = .11 * Math.cos(x / .6 * 3) * Math.cos(z / .34 * 2.8); p.setY(i, Math.max(.012, h * (1 - punta) + ruido(x * 16, z * 16, 1) * .03) + punta * .03); p.setZ(i, z * (1 - .35 * suave(.16, .24, Math.abs(x)) + .45 * suave(.24, .3, Math.abs(x)))); } geo.computeVertexNormals(); const t = lienzo(256, 144, x => { x.fillStyle = '#c9ced8'; x.fillRect(0, 0, 256, 144); x.fillStyle = '#7b2fb0'; x.fillRect(40, 0, 176, 144); x.fillStyle = '#ffcc2a'; x.beginPath(); x.ellipse(128, 72, 74, 40, -.15, 0, 7); x.fill(); x.fillStyle = '#7b2fb0'; x.font = '900 34px Figtree,sans-serif'; x.textAlign = 'center'; x.fillText('GALLETAS', 128, 84, 130); }); pon(geo, fis(0xffffff, { map: t, metalness: .55, roughness: .28, side: THREE.DoubleSide }), 0, .01, 0, g); }
  };
  const molde = Object.fromEntries(Object.keys(OBJETOS).map(id => { const g = new THREE.Group(); RECETA[id](g); return [id, g]; }));

  // ————————————————— Basura para clasificar —————————————————
  const val = { contenedor: 'papel', anios: 0, compost: false };
  const m = marcador(), HUECOS = [[-3.3, .55], [-1.65, .45], [0, .6], [1.65, .45], [3.3, .55], [-2.55, 1.6], [-.85, 1.75], [.85, 1.75], [2.55, 1.6], [0, 2.75]];
  const piezas = Object.keys(OBJETOS).map(id => {
    const g = grupo(), cuerpo = grupo(0, 0, 0, g); cuerpo.add(molde[id].clone()); const diana = pon(new THREE.SphereGeometry(.52, 10, 8), new THREE.MeshBasicMaterial({ visible: false }), 0, .2, 0, g, false); diana.userData.id = id; g.scale.setScalar(1.18);
    return { id, g, cuerpo, diana, casa: V(), estado: 'arena', t: 0, de: V(), a: null, giro: R() * 6 };
  });
  let oleada = 0, cola = [];
  const nuevaOleada = (conMar) => {
    const orden = piezas.map((_, i) => i); for (let i = orden.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [orden[i], orden[j]] = [orden[j], orden[i]]; }
    if (!oleada) { const k = orden.indexOf(piezas.findIndex(p => p.id === 'botella')); [orden[0], orden[k]] = [orden[k], orden[0]]; }
    oleada++; cola = orden.map(i => piezas[i]);
    cola.forEach((p, i) => { const [x, z] = HUECOS[i]; p.casa.set(x + (R() - .5) * .2, 0, z + (R() - .5) * .12); p.g.visible = true; p.giro = (R() - .5) * 1.1; p.cuerpo.rotation.set(0, p.giro, 0); if (conMar) { p.estado = 'llega'; p.t = -i * .09; p.de.set(x * 1.6, -.4, -6 - R()); p.g.position.copy(p.de); } else { p.estado = 'arena'; p.g.position.copy(p.casa); } });
  };
  nuevaOleada(false);
  const actual = () => cola.find(p => p.estado === 'arena' || p.estado === 'llega') ?? null;
  const aroActual = pon(new THREE.TorusGeometry(.56, .032, 8, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), 0, .04, 0, escena, false);
  const eActual = etiqueta('', { alto: .24 });

  // ——— Marcador y reacciones ———
  const eMarca = etiqueta('', { alto: .36 }); eMarca.position.set(0, 2.95, BZ - .3);
  const eVerdicto = etiqueta('', { alto: .44 }); let tVerdicto = 0; eVerdicto.visible = false;
  const marcaTxt = () => eMarca.escribe(m.aciertos + m.errores ? `Aciertos ${m.aciertos} · Racha ${m.racha}${m.racha >= 3 ? ' ¡genial!' : ''}` : 'Arrastra o lanza cada cosa a su contenedor');
  marcaTxt();
  const chispaG = new THREE.BufferGeometry(); chispaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(80 * 3), 3)); chispaG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(80 * 3), 3));
  const chispas = new THREE.Points(chispaG, new THREE.PointsMaterial({ map: texturaPunto(), size: .19, transparent: true, depthWrite: false, vertexColors: true })); chispas.frustumCulled = false; chispas.visible = false; escena.add(chispas);
  const vel = Array.from({ length: 80 }, () => V()); let tChispa = 0;
  const estallar = (x, y, z, ok) => { const a = chispaG.attributes.position, c = chispaG.attributes.color, q = new THREE.Color(); vel.forEach((v, i) => { const t = R() * 6.28, s = .4 + R() * 1.4; a.setXYZ(i, x, y, z); v.set(Math.cos(t) * s, 1 + R() * 2.4, Math.sin(t) * s * .6); ok ? q.setHSL(R(), .9, .55) : q.setHSL(.07 * R(), .5, .22); c.setXYZ(i, q.r, q.g, q.b); }); c.needsUpdate = true; tChispa = 1.2; chispas.visible = true; };

  const EXPLICA = { papel: 'El papel y el cartón, si están limpios y secos, se reciclan.', 'plástico': 'El plástico va aparte: tarda muchísimo en degradarse.', vidrio: 'El vidrio se puede reciclar una y otra vez.', 'orgánico': 'Los restos de comida pueden volverse abono.', resto: 'Esto no se puede reciclar fácil: va al resto. Mejor usar menos.' };
  let dichoColor = false, espera = 0;
  const lanzar = (p, tipo, desde) => {
    const b = bote(tipo); p.estado = 'vuela'; p.t = 0; p.de.copy(desde ?? p.g.position); p.a = b; audio.efecto('toque');
    const o = OBJETOS[p.id], r = anotar(m, p.id, tipo, val.compost); p.ok = r.ok; p.recupera = r.recupera; marcaTxt(); ultimo = { id: p.id, ...r };
  };
  let ultimo = null;
  const aterrizar = p => {
    const b = p.a, o = OBJETOS[p.id]; p.estado = 'dentro'; p.g.visible = false; b.golpe = .5; b.n++; estallar(b.x, 1.6, BZ + .1, p.ok);
    eVerdicto.position.set(lim(b.x, -2.3, 2.3), 2.25, BZ + .2); eVerdicto.visible = true; tVerdicto = 2.2;
    if (p.ok) { eVerdicto.escribe(`✔ ¡Bien! ${o.n}`, '#fff', 'rgba(24,130,60,.95)'); audio.efecto(m.racha % 3 === 0 ? 'logro' : 'enlace'); if (o.va === 'orgánico' && !val.compost) avisar('Sin compostera, lo orgánico termina en el relleno. ¡Actívala!', 5); else if (m.aciertos === 1) avisar(`${EXPLICA[o.va]}`, 5); }
    else { b.mal = .6; eVerdicto.escribe(`✘ Va en ${NOMBRE[o.va]}`, '#fff', 'rgba(170,45,30,.95)'); audio.efecto('error'); avisar(`${o.n}: va en ${o.va}. ${EXPLICA[o.va]} Mezclado, se ensucia y termina en el relleno.`, 6); }
    if (!dichoColor && m.aciertos + m.errores === 3) { dichoColor = true; avisar('Los colores de los contenedores cambian según el lugar: lee siempre el letrero.', 5); }
    if (!actual()) espera = .9;
  };
  const oleadaNueva = () => { nuevaOleada(true); audio.efecto('burbuja'); avisar('¡La marea trajo más basura! Sigue limpiando la playa.', 4); };

  // ————————————————— La playa del tiempo —————————————————
  const eTiempo = etiqueta('', { alto: .48 }); eTiempo.position.set(PX, 2.55, -.8);
  const eGen = etiqueta('', { alto: .26 }); eGen.position.set(PX, 2.14, -.8);
  const arenaMonto = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const muestras = PLAYA.map((id, i) => {
    const x = PX + (i - 2.5) * 1.22, z = i % 2 ? -.55 : .45, g = grupo(x, 0, z), obj = molde[id].clone(); obj.scale.setScalar(1.15); obj.rotation.y = .4 - i * .2; g.add(obj);
    const mats = []; obj.traverse(o => { if (o.material) { o.material = o.material.clone(); mats.push({ m: o.material, c: o.material.color.clone() }); } });
    pon(new THREE.TorusGeometry(.52, .018, 6, 48).rotateX(Math.PI / 2), std(0x8a6a3a), 0, .008, 0, g, false);
    const color = { banano: 0x6b4a18, periodico: 0x9a7c4a, bolsa: 0xffffff, botella: 0x9fd8f0, vidrio: 0x7ac8a0, panal: 0xf2efe6 }[id], organico = id === 'banano' || id === 'periodico';
    const trozos = instancias(new THREE.TetrahedronGeometry(.035), fis(color, { roughness: .3, emissive: color, emissiveIntensity: organico ? 0 : .15 }), 70, () => false, { sombra: false }); trozos.frustumCulled = false; g.add(trozos);
    const sitios = Array.from({ length: 70 }, () => [R() * 6.283, Math.sqrt(R()), R() * 6, R() * 6, .6 + R() * .9]);
    const tierra = pon(arenaMonto, detallar(std(0x4a2f18, { roughness: 1 }), { escala: 9, relieve: .03, color2: 0x2c1a0c, contraste: 1.4 }), 0, 0, 0, g);
    const brote = grupo(0, 0, 0, g); pon(new THREE.CylinderGeometry(.012, .018, .22, 8), std(0x4c8a2a), 0, .11, 0, brote); for (const s of [-1, 1]) { const h = pon(new THREE.SphereGeometry(.09, 12, 8), std(0x66b034), s * .08, .23, 0, brote); h.scale.set(1, .2, .55); h.rotation.z = s * .35; }
    const n = etiqueta(OBJETOS[id].n, { alto: .18 }); n.position.set(x, .06, z + .62); const d = etiqueta(OBJETOS[id].dura, { alto: .2, color: '#ffe9a8' }); d.position.set(x, 1.02 + (i % 2) * .32, z);
    return { id, obj, mats, trozos, sitios, tierra, brote, organico, dura: d, g };
  });
  // Árbol que crece para notar el paso de los años
  const arbol = grupo(PX + 4.55, 0, -1.5); pon(new THREE.CylinderGeometry(.12, .22, 1.6, 10), troncoM, 0, .8, 0, arbol);
  { const copaM = detallar(std(0x3f8a30, { roughness: .8 }), { escala: 5, relieve: .12, color2: 0x86b83e, contraste: 1.6 }); for (const [x, y, z, r] of [[0, 2, 0, .75], [-.5, 1.7, .1, .45], [.52, 1.75, -.1, .5], [.1, 2.55, 0, .45]]) { const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 5, v.y * 5, v.z * 5, 3) * .35); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); pon(g, copaM, x, y, z, arbol); } }

  const envejecer = () => {
    const a = val.anios; eTiempo.escribe(a < .05 ? 'Hoy' : a < 1 ? `Pasaron ${Math.round(a * 12)} ${Math.round(a * 12) === 1 ? 'mes' : 'meses'}` : `Pasaron ${fmt(a, 0)} ${a < 1.5 ? 'año' : 'años'}`);
    const gen = Math.floor(a / 25); eGen.visible = gen >= 1; eGen.escribe(`≈ ${gen} ${gen === 1 ? 'generación' : 'generaciones'} de tu familia`);
    arbol.scale.setScalar(.28 + .62 * suave(0, 1, Math.sqrt(Math.min(a, 80) / 80)));
    for (const q of muestras) {
      const f = degradacion(q.id, a), plast = !q.organico && q.id !== 'vidrio';
      q.obj.visible = f < .995; const ancho = 1.15 * (1 - f * (q.organico ? .55 : .5)), alto = 1.15 * (1 - f * (q.organico ? .82 : .65)); q.obj.scale.set(ancho, alto, ancho); if (q.id === 'vidrio') q.obj.scale.setScalar(1.15);
      for (const { m: mt, c } of q.mats) { mt.color.copy(c); if (q.organico) mt.color.lerp(C(0x3f2a10), Math.min(1, f * 1.15)); else mt.color.lerp(C(0xd9c9a0), f * .6); if (q.id === 'vidrio') mt.roughness = .05 + .6 * suave(0, 500, a) * .6; }
      q.tierra.visible = q.organico && f > .15; q.tierra.scale.set(.34 * f, .09 * f, .28 * f);
      q.brote.visible = q.organico && f >= .995; q.brote.scale.setScalar(.7 + .6 * suave(.2, 3, a));
      const n = plast ? Math.round(70 * Math.min(1, f * 1.3)) : 0, mm = new THREE.Matrix4();
      q.sitios.forEach(([t, r, rx, rz, s], i) => { mm.copy(i < n ? matriz(Math.cos(t) * r * (.25 + .42 * f), .02 + (1 - r) * .05 * (1 - f), Math.sin(t) * r * (.25 + .42 * f), rx, t, rz, s * (.6 + .4 * f)) : matriz(0, -99, 0)); q.trozos.setMatrixAt(i, mm); }); q.trozos.instanceMatrix.needsUpdate = true;
      const c = certeza(q.id, a); q.dura.escribe(a === 0 ? OBJETOS[q.id].dura : c === 'entero' ? 'Aún está aquí' : c === 'degradado' ? (q.organico ? '¡Ya es tierra!' : 'Solo pedacitos') : plast && f > .9 ? 'Quizás ya son pedacitos' : q.organico ? 'Descomponiéndose' : 'Quizás a medio camino', a === 0 ? '#ffe9a8' : c === 'degradado' && q.organico ? '#b8f08a' : c === 'degradado' ? '#ffc9a0' : '#fff');
    }
  };

  // ————————————————— Tortuga —————————————————
  const tortuga = grupo();
  const aletas = [];
  {
    const piel = fis(0xffffff, { vertexColors: true, roughness: .4 }), verde = C(0x4f7a46), claro = C(0xd8d59a);
    const manchas = (x, y, z) => verde.clone().lerp(claro, suave(.28, .5, ruido(x * 11, y * 11, z * 11)) * .8 + suave(.02, -.06, y) * .7);
    const caparazon = mallaSDF((x, y, z) => Math.max(elip(x, y, z, 0, 0, 0, .62, .27, .5), -(y + .05)), [-.68, -.1, -.56], [.68, .3, .56], .028, (x, y, z) => { const a = Math.abs(((x * 3.4 + .5) % 1 + 1) % 1 - .5), b = Math.abs(((Math.abs(z) * 4 + (Math.floor(x * 3.4 + .5) & 1) * .5) % 1 + 1) % 1 - .5), junta = Math.max(a, b); return C(0x6f5a24).lerp(C(0xb9973c), suave(.0, .4, .5 - junta) * .8 + fbm(x * 9, y * 9, z * 9) * .8).lerp(C(0x2e2a10), suave(.4, .48, junta)); });
    pon(caparazon, fis(0xffffff, { vertexColors: true, roughness: .3, clearcoat: .8 }), 0, 0, 0, tortuga);
    pon(mallaSDF((x, y, z) => elip(x, y, z, 0, -.03, 0, .56, .11, .44), [-.6, -.16, -.48], [.6, .1, .48], .04, () => claro), piel, 0, 0, 0, tortuga);
    pon(mallaSDF((x, y, z) => smin(caps(x, y, z, [.45, -.02, 0], [.78, .08, 0], .1, .09), elip(x, y, z, .87, .1, 0, .17, .13, .14), .08), [.35, -.14, -.18], [1.08, .27, .18], .018, manchas), piel, 0, 0, 0, tortuga);
    for (const s of [-1, 1]) { pon(new THREE.SphereGeometry(.035, 14, 10), fis(0x0a0d0a, { clearcoat: 1, roughness: .04 }), .93, .14, s * .117, tortuga); pon(new THREE.SphereGeometry(.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), .948, .155, s * .146, tortuga, false); }
    for (const s of [-1, 1]) for (const [x, largo, ancho, rot] of [[.32, .75, .15, -.35], [-.42, .4, .13, .7]]) {
      const h = grupo(x, -.03, s * .36, tortuga), a = pon(mallaSDF((px, y, z) => elip(px + z * z * .45, y, z, 0, 0, largo / 2, ancho, .04, largo / 2), [-.4, -.07, -.04], [.25, .07, largo + .04], .024, manchas), piel, 0, 0, 0, h); a.scale.z = s; if (s < 0) { a.material = piel.clone(); a.material.side = THREE.DoubleSide; } h.rotation.y = rot * s; aletas.push([h, s, x > 0]);
    }
    tortuga.scale.setScalar(1.45);
  }
  const bolsaMar = molde.bolsa.clone(); escena.add(bolsaMar);
  const eTortuga = etiqueta('', { alto: .3 });

  // ————————————————— Compostera —————————————————
  const comp = grupo(CX, 0, -.4), tabla = detallar(std(0x9a6a3a, { roughness: .7 }), { escala: 2, estirar: [.4, 4, 4], color2: 0x5a3818, contraste: 1.5, relieve: .02 });
  for (const x of [-1.5, 1.5]) for (const z of [-.6, .6]) pon(caja(.14, 1.65, .14), tabla, x, .82, z, comp);
  for (let k = 0; k < 4; k++) { pon(caja(3, .3, .06), tabla, 0, .22 + k * .36, -.64, comp); for (const x of [-1.55, 1.55]) pon(caja(.06, .3, 1.2), tabla, x, .22 + k * .36, 0, comp); }
  pon(caja(3.1, .12, .1), tabla, 0, .06, .64, comp); pon(caja(3.1, .08, .1), tabla, 0, 1.52, .64, comp);
  const capas = [[0, .34, 0x2a180b, 0x140b04], [.34, .3, 0x4d2f15, 0x2a180a], [.64, .26, 0x6e4a24, 0x8a6a30]].map(([y, h, a, b]) => { const g = new THREE.BoxGeometry(2.98, h, 1.2, 60, 5, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2 - .01) p.setY(i, h / 2 + fbm(p.getX(i) * 3, y * 9, p.getZ(i) * 3) * .13); g.computeVertexNormals(); return pon(g, detallar(std(a, { roughness: 1 }), { escala: 9, relieve: .04, color2: b, contraste: 1.8 }), 0, y + h / 2, 0, comp); });
  const restos = [['banano', -.95, .15], ['manzana', -.25, .28], ['banano', .55, -.05], ['manzana', 1.1, .25], ['periodico', .2, -.3]].map(([id, x, z]) => { const o = molde[id].clone(); o.position.set(x, .9, z); o.rotation.y = R() * 6; o.scale.setScalar(.75); comp.add(o); return o; });
  const lombrizM = fis(0xd9736a, { roughness: .35 }), lombrices = [[-.9, .45], [.1, .22], [.95, .52], [-.2, .68], [.6, .8]].map(([x, y], i) => { const g = grupo(x, y, .63, comp); const pts = Array.from({ length: 9 }, (_, k) => [(k - 4) * .055, Math.sin(k * 1.4 + i) * .04, 0]); pon(tubo(pts, .028, 32, 8), lombrizM, 0, 0, 0, g, false); for (const k of [0, 8]) pon(new THREE.SphereGeometry(.028, 8, 6), lombrizM, ...pts[k], g, false); return g; });
  const planta = grupo(0, .9, 0, comp);
  const matas = [[-1.05, -.15, 0xff5a7a], [-.45, .05, 0xffc21f], [.15, -.2, 0xb56cff], [.75, .1, 0xff7a2a], [1.2, -.2, 0xffffff]].map(([x, z, col], i) => { const g = grupo(x, 0, z, planta); const h = .55 + (i % 3) * .18; pon(tubo([[0, 0, 0], [.04, h * .5, 0], [0, h, 0]], .022, 16, 8), std(0x3f8a28), 0, 0, 0, g); for (const [y, s] of [[h * .35, 1], [h * .6, -1]]) { const o = pon(new THREE.SphereGeometry(.14, 14, 8), std(0x55a832), s * .13, y, 0, g); o.scale.set(1, .18, .55); o.rotation.z = s * .5; } const flor = grupo(0, h, 0, g); flor.rotation.x = .6; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; const p = pon(new THREE.SphereGeometry(.09, 12, 8), fis(col), Math.cos(a) * .1, 0, Math.sin(a) * .1, flor); p.scale.set(1, .25, .6); p.rotation.y = -a; } pon(new THREE.SphereGeometry(.055, 12, 10), std(0xf2b21a), 0, .02, 0, flor); return { g, flor, i }; });
  const vapor = polvo(70, [2.6, .9, .9], 0xffffff, .07, .22); vapor.position.set(CX, 1, -.4); escena.add(vapor);
  const eComp = etiqueta('', { alto: .3 }); eComp.position.set(CX, 2.35, -.4);
  const eComp2 = etiqueta('', { alto: .22 }); eComp2.position.set(CX, .12, .75);
  let madurez = 0;
  const textoCompost = () => { eComp.escribe(val.compost ? 'Compostera activa: lo orgánico se vuelve abono' : 'Compostera apagada', '#fff', val.compost ? 'rgba(40,110,40,.93)' : 'rgba(80,60,40,.9)'); eComp2.escribe(val.compost ? 'Lombrices y microbios descomponen los restos (toma semanas)' : 'Actívala: si no, los restos van al relleno'); };
  textoCompost();

  const mot = polvo(150, [14, 3.5, 7], 0xfff0c0, .016, .3); escena.add(mot);
  envejecer();

  // ——— Cámaras ———
  const camaras = { inicio: { pos: [0, 4.3, 6.9], mira: [0, .5, .15], get fov() { return esc.w < esc.h ? 57 : 43; }, ampMax: 2.2 }, contenedores: { pos: [0, 3.5, 5.7], mira: [0, .95, BZ], fov: 40, ampMax: 2.3 }, playa: { pos: [PX + .2, 3.1, 5.9], mira: [PX + .2, .65, -1.35], fov: 44, ampMax: 2.3 }, compost: { pos: [CX, 2.3, 5], mira: [CX, 1.05, -.4], fov: 40, ampMax: 2 } };
  const zonaDe = c => c === camaras.playa ? PX : c === camaras.compost ? CX : 0;
  const irA = n => { if (esc.toma !== camaras[n]) esc.ir(camaras[n]); };
  const enCasa = () => { if (zonaDe(esc.toma) !== 0) esc.ir(camaras.inicio); };

  // ——— Arrastre y lanzamiento ———
  let drag = null; const plano = new THREE.Plane(V(0, 1, 0), -.8), hit = V();
  const apuntado = ray => botes.map(b => ({ b, d: ray.ray.distanceToPoint(V(b.x, 1, BZ)) })).sort((a, b) => a.d - b.d)[0];
  const piezaEn = ray => { const h = ray.intersectObjects(piezas.filter(p => p.estado === 'arena').map(p => p.diana))[0]; return h ? piezas.find(p => p.id === h.object.userData.id) : null; };
  const poneSiguiente = p => { cola = [p, ...cola.filter(q => q !== p)]; };

  return {
    ambiente: 'canal', camaras, valores: val,
    get controles() {
      return [{ id: 'contenedor', t: 'o', n: 'Contenedor', op: CONTENEDORES.map(c => [c, c[0].toUpperCase() + c.slice(1)]) }, { id: 'tirar', t: 'b', n: 'Tirar al contenedor', pri: true }, { id: 'anios', t: 'r', n: 'Años que pasan en la playa', min: 0, max: 500, paso: .1, u: 'años', d: 1 }, { id: 'compost', t: 's', n: 'Compostera' }];
    },
    poner(id, v) {
      if (id === 'contenedor') { if (!CONTENEDORES.includes(v)) return; val.contenedor = v; audio.efecto('clic'); enCasa(); return; }
      if (id === 'tirar') {
        enCasa(); let p = actual(); if (!p) { oleadaNueva(); p = actual(); }
        if (p.estado === 'llega') { p.estado = 'arena'; p.g.position.copy(p.casa); }
        lanzar(p, val.contenedor); return;
      }
      if (id === 'anios') { val.anios = lim(Math.round(+v * 10) / 10, 0, 500); envejecer(); irA('playa'); audio.efecto('clic'); return; }
      if (id === 'compost') { val.compost = !!v; textoCompost(); irA('compost'); audio.efecto(val.compost ? 'burbuja' : 'clic'); if (val.compost) avisar('El compost convierte restos de comida y hojas en abono. Con aire y humedad tarda semanas o meses.', 6); return; }
    },
    estado() {
      return { ...val, aciertos: m.aciertos, errores: m.errores, racha: m.racha, mejor: m.mejor, degradado: PLAYA.map(id => Math.round(degradacion(id, val.anios) * 100) / 100), enRelleno: m.enRelleno, recuperado: m.recuperado, actual: actual()?.id ?? '', oleada };
    },
    lecturas() {
      const p = actual();
      return [['Siguiente', p ? OBJETOS[p.id].n : 'viene otra ola'], ['Aciertos · errores', `${m.aciertos} · ${m.errores}`], ['Racha', `${m.racha} (mejor: ${m.mejor})`], ['Recuperado', `${fmt(m.recuperado, 2)} kg`], ['Al relleno', `${fmt(m.enRelleno, 2)} kg`], ['Tiempo en la playa', `${fmt(val.anios, val.anios < 10 ? 1 : 0)} años`]];
    },
    puntos: [
      { id: 'papel', n: 'Papel y cartón', p: [BXS[0], 1.75, BZ], cam: 'contenedores' }, { id: 'plastico', n: 'Plástico', p: [BXS[1], 1.75, BZ], cam: 'contenedores' },
      { id: 'vidrio', n: 'Vidrio', p: [BXS[2], 1.75, BZ], cam: 'contenedores' }, { id: 'organico', n: 'Orgánico', p: [BXS[3], 1.75, BZ], cam: 'contenedores' },
      { id: 'tortuga', n: 'Tortuga marina', p: () => [tortuga.position.x, tortuga.position.y + .55, tortuga.position.z], cam: 'playa' }
    ],
    grafica: {
      titulo: 'Años que tarda en degradarse (estimado)', leyenda: [['intervalo posible', '#ffb347'], ['tu tiempo', '#6ae4ff']],
      dibujar(g, w, h) {
        const X = 66, ax = w - X - 10, lx = a => X + (Math.log10(lim(a, .04, 2000)) - Math.log10(.04)) / (Math.log10(2000) - Math.log10(.04)) * ax, fila = (h - 20) / PLAYA.length;
        g.font = '600 10px Figtree, sans-serif'; g.textBaseline = 'middle';
        PLAYA.forEach((id, i) => { const o = OBJETOS[id], y = 4 + i * fila + fila / 2; g.fillStyle = '#dfe7ef'; g.textAlign = 'right'; g.fillText({ banano: 'Banano', periodico: 'Periódico', bolsa: 'Bolsa', botella: 'Botella', vidrio: 'Vidrio', panal: 'Pañal' }[id], X - 6, y); g.fillStyle = '#ffb347'; const a = lx(o.t[0]), b = lx(o.t[1]); g.fillRect(a, y - 4, Math.max(3, b - a), 8); if (o.t[0] >= 2000) { g.textAlign = 'left'; g.fillText('→ miles', a - 46, y); } });
        g.fillStyle = '#8b97a5'; g.textAlign = 'center'; for (const [a, t] of [[.1, '1 mes'], [1, '1 año'], [10, '10'], [100, '100'], [1000, '1000']]) { g.fillText(t, lx(a), h - 7); g.fillRect(lx(a), 2, 1, h - 18); }
        if (val.anios > 0) { g.fillStyle = '#6ae4ff'; g.fillRect(lx(val.anios) - 1, 0, 3, h - 16); }
      }
    },
    presionar(ray) {
      const p = piezaEn(ray); if (!p) return false;
      const q = ray.ray.intersectPlane(plano, hit) ?? p.casa; drag = { p, ini: V().copy(q), ult: V().copy(q), v: V(), t: performance.now(), mov: 0 }; return true;
    },
    mover(ray) {
      if (!drag || !ray.ray.intersectPlane(plano, hit)) return; hit.x = lim(hit.x, -5, 5); hit.z = lim(hit.z, -2.6, 3.8);
      const ahora = performance.now(), dt = Math.max(.016, (ahora - drag.t) / 1000); drag.v.lerp(V().subVectors(hit, drag.ult).divideScalar(dt), .6); drag.ult.copy(hit); drag.t = ahora; drag.mov = Math.max(drag.mov, hit.distanceTo(drag.ini));
      if (drag.mov > .2) { drag.p.estado = 'mano'; drag.p.g.position.set(hit.x, .8, hit.z); drag.apunta = apuntado(ray); }
    },
    soltar(ray) {
      const d = drag; drag = null; if (!d) return; const p = d.p;
      if (d.mov <= .2) { poneSiguiente(p); audio.efecto('toque'); return; }
      let destino = d.apunta?.d < 1.05 ? d.apunta.b : null;
      // lanzamiento: si el gesto va rápido hacia los contenedores, sigue el impulso
      if (!destino && performance.now() - d.t < 120 && d.v.z < -3) { const t = (BZ - d.ult.z) / d.v.z, x = d.ult.x + d.v.x * lim(t, 0, .8); destino = botes.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a); }
      poneSiguiente(p);
      if (destino) { val.contenedor = destino.tipo; p.estado = 'arena'; lanzar(p, destino.tipo, p.g.position); refrescar(); }
      else { p.estado = 'vuelve'; p.t = 0; p.de.copy(p.g.position); audio.efecto('clic'); }
    },
    tocar(ray) {
      const h = ray.intersectObjects(botes.map(b => b.diana))[0];
      if (h) { const t = h.object.userData.bote; val.contenedor = t; refrescar(); audio.efecto('toque'); return { papel: 'papel', 'plástico': 'plastico', vidrio: 'vidrio', 'orgánico': 'organico' }[t]; }
      if (ray.intersectObject(tortuga, true)[0]) return 'tortuga';
    },
    sobre(ray) { return !!piezaEn(ray) || ray.intersectObjects(botes.map(b => b.diana)).length > 0; },
    alIr(c) { const x = c === 'playa' ? PX : c === 'compost' ? CX : 0; if (x !== zona) { zona = x; enfoca(x); } },
    sueloCamara: () => .6,
    tick(dt, t) {
      if (espera > 0 && (espera -= dt) <= 0 && !actual()) oleadaNueva();
      tiempo.value = t; mot.userData.u.t.value = t; vapor.userData.u.t.value = t * 1.5;
      const q = esc.quieto ? 0 : 1;
      copas.forEach((c, i) => { c.rotation.z = Math.sin(t * .9 + i) * .035 * q; c.rotation.x = Math.sin(t * .7 + i * 2) * .03 * q; });
      for (const p of piezas) {
        if (p.estado === 'vuela') {
          p.t = Math.min(1, p.t + dt / .8); const k = p.t, fin = V(p.a.x, 1.25, BZ); p.g.position.lerpVectors(p.de, fin, k); p.g.position.y += Math.sin(Math.PI * k) * 1.5; p.cuerpo.rotation.set(k * 7, p.giro + k * 4, k * 3); p.g.scale.setScalar(1.18 * (1 - suave(.75, 1, k) * .4));
          if (p.t >= 1) aterrizar(p);
        } else if (p.estado === 'llega') {
          p.t += dt / 1.3; const k = suave(0, 1, p.t); p.g.visible = p.t > 0; p.g.position.lerpVectors(p.de, p.casa, k); p.g.position.y += Math.sin(Math.PI * lim(p.t, 0, 1)) * .6; p.cuerpo.rotation.set((1 - k) * 5, p.giro, 0); p.g.scale.setScalar(1.18); if (p.t >= 1) p.estado = 'arena';
        } else if (p.estado === 'vuelve') {
          p.t = Math.min(1, p.t + dt / .4); p.g.position.lerpVectors(p.de, p.casa, suave(0, 1, p.t)); if (p.t >= 1) p.estado = 'arena';
        } else if (p.estado === 'arena') { const yo = p === actual(); p.g.position.set(p.casa.x, yo ? .16 + Math.sin(t * 3) * .06 * q : 0, p.casa.z); p.g.scale.setScalar(yo ? 1.34 : 1.12); p.cuerpo.rotation.set(0, p.giro + (yo ? Math.sin(t * 1.3) * .25 * q : 0), 0); }
        else if (p.estado === 'mano') { p.cuerpo.rotation.y += dt * 2; p.cuerpo.rotation.x = .25; p.g.scale.setScalar(1.4); }
      }
      const act = actual(), enMano = drag?.p.estado === 'mano';
      aroActual.visible = eActual.visible = !!act && act.estado === 'arena'; if (aroActual.visible) { aroActual.position.set(act.casa.x, .04, act.casa.z); aroActual.scale.setScalar(1 + Math.sin(t * 4) * .06 * q); eActual.position.set(act.casa.x, .06, act.casa.z + .72); eActual.escribe(OBJETOS[act.id].n); }
      for (const b of botes) {
        b.golpe = Math.max(0, b.golpe - dt); b.mal = Math.max(0, b.mal - dt);
        const s = Math.sin(b.golpe * 24) * b.golpe * .22; b.cuerpo.scale.set(1 + s, 1 - s, 1 + s); b.cuerpo.position.x = b.mal ? Math.sin(b.mal * 50) * .09 * b.mal * q : 0; b.bisagra.rotation.x = 1.25 - Math.max(0, Math.sin(b.golpe * 18)) * b.golpe * 1.4;
        const marcado = enMano ? drag.apunta?.b === b && drag.apunta.d < 1.05 : val.contenedor === b.tipo;
        b.aro.visible = marcado; b.aro.material.opacity = .65 + Math.sin(t * 5) * .3 * q; const e = enMano && marcado ? 1.07 : 1; b.g.scale.lerp(V(e, e, e), 1 - Math.exp(-dt * 12));
      }
      if (tVerdicto > 0) { tVerdicto -= dt; const k = lim((2.2 - tVerdicto) * 6, 0, 1); eVerdicto.scale.set(.44 * 9.143 * k, .44 * k, 1); eVerdicto.position.y = 2.2 + (2.2 - tVerdicto) * .12; if (tVerdicto <= 0) eVerdicto.visible = false; }
      if (tChispa > 0) { tChispa -= dt; const a = chispaG.attributes.position; vel.forEach((v, i) => { v.y -= 5 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }); a.needsUpdate = true; chispas.material.opacity = lim(tChispa * 1.5, 0, 1); chispas.visible = tChispa > 0; }
      // tortuga nadando cerca de la orilla; confunde las bolsas con medusas
      const w = t * .22 * (q || .001), tx = PX - 1.2 + Math.sin(w) * 3.2, tz = -4.85 + Math.cos(w * 2) * .35;
      tortuga.position.set(tx, .02 + Math.sin(t * 1.4) * .04 * q, tz); tortuga.rotation.y = Math.atan2(2 * .45 * .22 * Math.sin(w * 2), 3.2 * .22 * Math.cos(w)); tortuga.rotation.z = Math.sin(t * 1.4) * .05 * q;
      for (const [h, s, del] of aletas) h.rotation.x = Math.sin(t * 2.6 + (del ? 0 : 1.6)) * (del ? .4 : .22) * s * q;
      bolsaMar.position.set(PX + 2.6 + Math.sin(t * .3) * .3, -.3 + Math.sin(t * 1.1) * .05, -5.1); bolsaMar.rotation.set(Math.sin(t * .6) * .2, t * .15, Math.sin(t * .8) * .25); bolsaMar.visible = val.anios < 100;
      eTortuga.position.set(PX + 2.6, .55, -5.1); eTortuga.visible = bolsaMar.visible; eTortuga.escribe('¡Una tortuga puede creer que es medusa!');
      // compostera
      madurez = lim(madurez + (val.compost ? dt / 5 : -dt / 2), 0, 1);
      restos.forEach((o, i) => { const k = suave(i * .08, .65 + i * .08, madurez); o.position.y = .93 - k * .2; o.scale.setScalar(.75 * (1 - k)); o.visible = k < .98; });
      matas.forEach(({ g, flor, i }) => { const k = suave(.25 + i * .07, .7 + i * .06, madurez); g.visible = k > .01; g.scale.setScalar(Math.max(.01, k)); flor.scale.setScalar(Math.max(.01, suave(.6, 1, k))); g.rotation.z = Math.sin(t * 1.2 + i) * .05 * q; });
      capas[2].material.color.set(0x6e4a24).lerp(C(0x2c1808), madurez);
      lombrices.forEach((g, i) => { g.visible = val.compost; g.position.x = [-.9, .1, .95, -.2, .6][i] + Math.sin(t * .5 + i * 2) * .22; g.scale.x = (Math.cos(t * .5 + i * 2) > 0 ? 1 : -1) * (1 + Math.sin(t * 4 + i) * .12); g.rotation.z = Math.sin(t * 1.7 + i) * .12; });
      vapor.visible = val.compost && q === 1;
    }
  };
}
