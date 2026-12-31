// Aparato digestivo en un torso translúcido: el bocado viaja con peristaltismo y, de cerca, las vellosidades.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, fmt, suave, organico, texturaPunto, instancias } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { ORGANOS, FIN, COMIDAS, crearDigestion, digerir, siguiente, phDe, fracciones } from '../modelos/digestion.js';

const DUR = [6, 5, 10, 13, 9]; // segundos en pantalla de cada órgano
const COL = { almidon: 0xf4e3b0, proteina: 0xe8735a, grasa: 0xf2b820 };

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(23);
  escena.background = C(0x06131c); escena.add(fondo(0x040d14, 0x10384a, 0x2a1a38, .9));
  escena.environment = esc.entorno({ arriba: 0x9fc4d4, abajo: 0x2a1216, luces: [[5, 7, 9, 6, 5, 0xfff1e6, 15], [-9, 3, 3, 3, 8, 0x6ac8ff, 7], [8, -4, -5, 6, 3, 0xff7a6a, 6]], fuerza: .5 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0e2, 2.7); L.position.set(3.5, 7, 9); L.target.position.set(0, .3, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -4, right: 4, top: 7, bottom: -6, near: 2, far: 24 }); L.shadow.bias = -.0008; L.shadow.normalBias = .04;
  const contra = new THREE.DirectionalLight(0x5ab8ff, 1.6); contra.position.set(-6, 4, -6); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xbfdcff, 0x3a1a18, .35));
  esc.bloom.strength = .32; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .7; esc.dof.uniforms.uAp.value = .22;

  const torso = new THREE.Group(), vello = new THREE.Group(); vello.position.set(40, 0, 0); escena.add(torso, vello);
  const uT = { value: 0 };

  // ——— Silueta translúcida y esqueleto de referencia ———
  const cuerpoF = (x, y, z) => {
    let d = elip(x, y, z, 0, 5.05, -.05, .98, 1.18, 1.02);                       // cráneo
    d = smin(d, elip(x, y, z, 0, 4.45, .2, .72, .72, .78), .3);                  // mandíbula
    d = smin(d, elip(x, y, z, 0, 4.82, .98, .14, .24, .2), .14);                 // nariz
    for (const s of [-1, 1]) d = smin(d, elip(x, y, z, s * .98, 4.85, -.1, .14, .3, .2), .08);
    d = smin(d, caps(x, y, z, [0, 4.2, -.15], [0, 2.9, -.2], .55, .66), .25);    // cuello
    let t = elip(x, y, z, 0, 1.4, -.1, 2.25, 1.9, 1.35);
    t = smin(t, elip(x, y, z, 0, -.7, -.05, 1.9, 1.9, 1.2), .7);
    t = smin(t, elip(x, y, z, 0, -2.75, -.05, 2.0, 1.5, 1.25), .7);
    for (const s of [-1, 1]) t = smin(t, caps(x, y, z, [s * .95, -3.1, -.1], [s * 1.02, -6, -.1], 1.02, .85), .35);
    for (const s of [-1, 1]) { t = smin(t, caps(x, y, z, [s * .5, 3.05, -.25], [s * 2.35, 2.35, -.25], .42, .55), .55); t = smin(t, caps(x, y, z, [s * 2.55, 2.15, -.25], [s * 3.2, -5.2, -.35], .5, .3), .22); }
    return Math.max(smin(d, t, .35), -y - 4.35);
  };
  const piel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 1 } },
    vertexShader: 'varying vec3 n,v,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v,p;uniform float uK;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float b=pow(f,2.6);vec3 c=mix(vec3(.10,.30,.42),vec3(.55,.95,1.15),b);float a=(.025+b*.62)*smoothstep(-4.35,-3.2,p.y);gl_FragColor=vec4(c,a*uK);}' });
  const silueta = new THREE.Mesh(mallaSDF(cuerpoF, [-3.8, -4.45, -1.6], [3.8, 6.4, 1.5], .11), piel); silueta.renderOrder = 8; torso.add(silueta);
  const hueso = organico(0x6f93a8, { rug: .6, capa: .2, borde: 0x9fe0ff, fb: .35, opaco: .2 });
  const vert = instancias(new THREE.CylinderGeometry(.2, .2, .2, 14), hueso, 27, i => { const y = 3.7 - i * .27; return matriz(0, y, -.85 + Math.sin(i * .24) * .1, 0, 0, 0, i > 18 ? 1.3 : 1, 1, 1); }, { sombra: false }); torso.add(vert);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const y = 2.7 - i * .34, w = 1.25 + Math.sin((i + 1) / 8 * Math.PI) * .7; const c = new THREE.CatmullRomCurve3([V(s * .18, y, -.95), V(s * w * .85, y - .12, -.85), V(s * w * 1.02, y - .45, -.1), V(s * w * .72, y - .72, .55)]); torso.add(new THREE.Mesh(new THREE.TubeGeometry(c, 26, .045, 6), hueso)); }
  // Diafragma
  const diaf = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, .95).scale(2.05, 1.05, 1.15), organico(0xa8485a, { opaco: .2, borde: 0xff9a9a, fb: .3 })); diaf.position.set(0, 1.28, -.2); torso.add(diaf);

  // ——— Tubo de radio variable con peristaltismo ———
  function tuboVar(c, rf, seg, lados) {
    const F = c.computeFrenetFrames(seg, false), pos = new Float32Array((seg + 1) * lados * 3), aS = new Float32Array((seg + 1) * lados), idx = [], p = V(0, 0, 0);
    for (let i = 0; i <= seg; i++) { const s = i / seg; c.getPointAt(s, p); for (let j = 0; j < lados; j++) { const a = j / lados * 6.2832, r = rf(s, a), N = F.normals[i], B = F.binormals[i], k = i * lados + j; pos.set([p.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, p.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, p.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r], k * 3); aS[k] = s; } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * lados + j, b = i * lados + (j + 1) % lados, d = a + lados, e = b + lados; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function peristaltico(color, borde, { largo, bulto = .06, onda = .012, alfa = 1, relieve = .03, escala = 6, rug = .42 }) {
    const m = organico(color, { borde, fb: .32, rug, capa: .7, relieve, escala }), u = { uBo: { value: -9 }, uW: { value: .45 / largo }, uL: { value: largo }, uBu: { value: bulto }, uOn: { value: onda }, uAl: { value: alfa }, uG: { value: 0 }, uT }, base = m.onBeforeCompile;
    m.transparent = true; m.depthWrite = true;
    m.onBeforeCompile = s => {
      base(s); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS;varying float vS;uniform float uBo,uW,uL,uBu,uOn,uT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvS=aS;float dd=aS-uBo;float anillo=(dd+uW*1.7)/(uW*.6);transformed+=normal*(uBu*exp(-dd*dd/(uW*uW))-uBu*.6*exp(-anillo*anillo)+uOn*sin(aS*uL*7.-uT*3.2));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;uniform float uBo,uW,uAl,uG;')
        .replace('#include <opaque_fragment>', 'float dv=(vS-uBo)/(uW*1.2);float cb=exp(-dv*dv);float mira=abs(dot(normalize(vViewPosition),normal));diffuseColor.a*=mix(uAl,.22+(1.-mira)*.6,cb);outgoingLight+=vec3(1.,.55,.25)*cb*.14+diffuseColor.rgb*uG;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'peri'; return { m, u };
  }
  const curva = p => new THREE.CatmullRomCurve3(p.map(q => V(...q)), false, 'catmullrom', .5);
  const tubos = [];
  function organo(id, etapa, puntos, rf, seg, lados, color, borde, op) {
    const c = curva(puntos); c.arcLengthDivisions = 600; const largo = c.getLength(), pm = peristaltico(color, borde, { largo, ...op }), mesh = new THREE.Mesh(tuboVar(c, rf, seg, lados), pm.m);
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData.id = id; mesh.renderOrder = 2; torso.add(mesh); tubos.push({ etapa, u: pm.u, mesh }); return { c, mesh, u: pm.u, largo };
  }

  // Boca y faringe → esófago
  const eso = organo('esofago', 1, [[0, 4.32, .3], [0, 4.22, -.08], [0, 3.8, -.3], [.0, 3.0, -.35], [.02, 2.2, -.3], [.14, 1.75, -.12], [.34, 1.38, .02]], s => (s < .14 ? mez(.24, .125, s / .14) : .125) * (1 + .05 * Math.sin(s * 90)), 150, 20, 0xd9756c, 0xffc0a8, { bulto: .11, onda: .008, escala: 9 });
  // Estómago en J, con fondo, cuerpo y antro
  const rEst = s => { const t = [[0, .15], [.1, .34], [.24, .62], [.42, .66], [.6, .54], [.76, .38], [.9, .24], [1, .12]]; let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; return mez(t[i][1], t[i + 1][1], suave(t[i][0], t[i + 1][0], s)); };
  const est = organo('estomago', 2, [[.33, 1.4, .02], [.66, 1.66, .04], [1.05, 1.56, .1], [1.2, 1.1, .18], [1.06, .62, .28], [.66, .36, .34], [.2, .34, .26], [-.1, .42, .16]], (s, a) => rEst(s) * (1 + .035 * Math.sin(a * 9 + s * 6) * suave(.1, .3, s) + .05 * ruido(s * 9, a * 2, 1)), 110, 44, 0xd9605c, 0xffb59a, { bulto: .03, onda: .028, alfa: .84, escala: 7, relieve: .045 });
  // Intestino delgado: duodeno en C y asas plegadas
  const pd = [[-.1, .42, .16], [-.45, .46, .02], [-.72, .2, -.1], [-.74, -.18, -.18], [-.45, -.44, -.22], [.1, -.46, -.2], [.55, -.42, -.1], [.82, -.62, .05]];
  const filas = 6; for (let f = 0; f < filas; f++) { const y = -.8 - f * .36, ancho = 1.05 - (f === filas - 1 ? .25 : 0) - R() * .12; let fase = R() * 6; for (let k = 0; k <= 11; k++) { const t = k / 11, x = (f % 2 ? -1 : 1) * mez(ancho, -ancho, t); fase += 1.2 + R() * 1.3; pd.push([x + Math.cos(fase) * .13, y + Math.sin(fase) * .17 + Math.sin(t * 5 + f) * .07, .14 + Math.sin(fase * .7 + f) * .26]); } }
  pd.push([-.7, -2.95, .1], [-1.02, -2.78, .12], [-1.42, -2.68, .12]);
  const del = organo('delgado', 3, pd, (s, a) => (s < .09 ? .15 : .155) * (1 + .07 * Math.pow(Math.abs(Math.sin(s * 260)), .5) - .04), 1500, 14, 0xe98f86, 0xffd0c0, { bulto: .065, onda: .012, escala: 11 });
  // Colon en marco, con haustras
  const pc = [[-1.55, -3.0, .1], [-1.66, -2.45, .12], [-1.7, -1.6, .1], [-1.66, -.7, .12], [-1.5, -.18, .24], [-1.05, -.28, .46], [-.4, -.55, .66], [.35, -.56, .68], [1.05, -.24, .46], [1.52, .14, .14], [1.76, -.25, .02], [1.72, -1.2, .02], [1.66, -2.2, .06], [1.38, -2.86, .14], [.86, -3.05, .2], [.4, -2.98, .16], [.12, -3.25, -.05], [0, -3.65, -.14], [0, -4.12, -.14]];
  const col = organo('grueso', 4, pc, (s, a) => s > .87 ? mez(.24, .15, (s - .87) / .13) : mez(.34, .27, s) * (1 + .17 * Math.pow(Math.abs(Math.sin(s * 118)), .45) - .12 - .06 * Math.pow(Math.max(0, Math.cos(a * 3)), 12)), 620, 28, 0xc98272, 0xffd8b8, { bulto: .04, onda: .006, escala: 8, rug: .5 });
  const apendice = new THREE.Mesh(new THREE.TubeGeometry(curva([[-1.52, -3.02, .1], [-1.45, -3.3, .2], [-1.2, -3.4, .24], [-1.08, -3.62, .18]]), 30, .07, 10), organico(0xc98272, { borde: 0xffd8b8 })); apendice.userData.id = 'grueso'; torso.add(apendice);
  const ciego = new THREE.Mesh(new THREE.SphereGeometry(.34, 24, 18).scale(1, 1.1, 1), apendice.material); ciego.position.set(-1.56, -2.98, .1); ciego.userData.id = 'grueso'; torso.add(ciego);

  // Hígado, vesícula, páncreas
  const malla = (id, f, min, max, paso, mat) => { const m = new THREE.Mesh(mallaSDF(f, min, max, paso), mat); m.castShadow = m.receiveShadow = true; m.userData.id = id; torso.add(m); return m; };
  const higF = (x, y, z) => {
    let d = elip(x, y, z, -.95, 1.2, .1, 1.02, .78, .72); d = smin(d, elip(x, y, z, -.1, 1.34, .42, .82, .4, .3), .3);
    const corte = (-(x + .9) * .46 - (y - .78)) / 1.1; d = smax(d, corte, .12);    // cara inferior oblicua
    d = smax(d, -elip(x, y, z, .35, 1.05, -.1, .5, .62, .5), .15);
    return d + Math.max(0, .03 - Math.abs(x + .42 + (y - 1.3) * .15)) * .9 + fbm(x * 3, y * 3, z * 3, 3) * .012;
  };
  const higado = malla('higado', higF, [-2.1, .25, -.75], [.8, 2.15, .95], .045, organico(0x7c2b22, { borde: 0xd9705a, fb: .3, rug: .34, capa: .8, relieve: .012, escala: 9 }));
  const vesicula = malla('higado', (x, y, z) => smin(caps(x, y, z, [-.95, .5, .66], [-.7, .92, .52], .18, .08), caps(x, y, z, [-.7, .92, .52], [-.5, 1.06, .34], .05), .06), [-1.2, .25, .2], [-.3, 1.2, .95], .025, organico(0x4f8a3c, { borde: 0xc8f08a, fb: .5 }));
  const panF = (x, y, z) => { let d = elip(x, y, z, -.32, -.08, -.22, .34, .36, .2); d = smin(d, caps(x, y, z, [-.2, .06, -.24], [.55, .2, -.36], .2, .18), .2); d = smin(d, caps(x, y, z, [.55, .2, -.36], [1.5, .68, -.46], .18, .09), .15); return d - ruido(x * 9, y * 9, z * 9) * .035; };
  const pancreas = malla('pancreas', panF, [-.8, -.55, -.75], [1.75, .9, .1], .032, organico(0xe6b85e, { borde: 0xffe6a0, fb: .4, rug: .5, relieve: .03, escala: 12 }));
  const conducto = c => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 30, .032, 8), organico(0x8fbf55, { borde: 0xe8ff9a, fb: .5 })); torso.add(m); return m; };
  const bil = curva([[-.55, 1.04, .36], [-.5, .7, .22], [-.66, .28, .06], [-.72, .02, -.08]]), jug = curva([[1.3, .58, -.38], [.55, .22, -.28], [-.25, -.05, -.16], [-.68, .02, -.12]]);
  conducto(bil); conducto(jug);

  // ——— Boca: paladar, lengua, dientes y glándulas salivales ———
  const boca = new THREE.Group(); torso.add(boca);
  const cav = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24).scale(.52, .3, .46), organico(0x5a1420, { borde: 0xc0505a, fb: .4, opaco: .55, lado: THREE.BackSide })); cav.position.set(0, 4.36, .42); cav.userData.id = 'boca'; boca.add(cav);
  const lengua = new THREE.Mesh(mallaSDF((x, y, z) => smin(elip(x, y, z, 0, 0, .06, .34, .11, .4), elip(x, y, z, 0, -.1, -.28, .22, .24, .2), .15) + Math.max(0, .02 - Math.abs(x)) * 1.2 * (y > 0 ? 1 : 0), [-.45, -.42, -.55], [.45, .2, .55], .028), organico(0xd0566a, { borde: 0xff9aa8, relieve: .02, escala: 24 })); lengua.position.set(0, 4.2, .42); lengua.userData.id = 'boca'; boca.add(lengua);
  const esmalte = new THREE.MeshPhysicalMaterial({ color: 0xf2ead6, roughness: .2, clearcoat: 1 }), encia = organico(0xc9606c, { borde: 0xffa0a8 });
  const arcada = arriba => { const g = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = (i - 7.5) / 7.5 * 1.75, muela = Math.abs(i - 7.5) > 4, d = new THREE.Mesh(new THREE.CapsuleGeometry(muela ? .046 : .03, muela ? .03 : .06, 3, 10), esmalte); d.position.set(Math.sin(a) * .42, 0, Math.cos(a) * .4); d.scale.z = muela ? 1.1 : .65; d.rotation.y = a; d.userData.id = 'boca'; g.add(d); } const t = new THREE.Mesh(new THREE.TorusGeometry(.42, .04, 8, 40, 3.5).rotateZ(-.18).rotateX(Math.PI / 2), encia); t.scale.z = .95; t.position.y = arriba ? .07 : -.07; g.add(t); g.position.set(0, arriba ? 4.51 : 4.21, .42); boca.add(g); return g; };
  const sup = arcada(true), inf = arcada(false);
  const glandula = organico(0xd9a07a, { borde: 0xffdcb0, fb: .4, relieve: .06, escala: 16 }), GL = [[.7, 4.45, .05, .2, .27], [-.7, 4.45, .05, .2, .27], [.45, 4.0, .28, .17, .11], [-.45, 4.0, .28, .17, .11], [.14, 4.04, .6, .1, .07], [-.14, 4.04, .6, .1, .07]];
  for (const [x, y, z, rx, ry] of GL) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 6).scale(rx, ry, rx * .8), glandula); m.position.set(x, y, z); m.userData.id = 'boca'; boca.add(m); }

  // ——— Jugos digestivos: partículas que viajan desde las glándulas ———
  const NJ = 90, jg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), NJ * 4); jg.frustumCulled = false; torso.add(jg); jg.renderOrder = 6;
  const recta = (a, b, c) => curva([a, b, c]);
  const FUENTES = [
    { e: [0, 1], col: 0x7fe8ff, c: [recta([.7, 4.45, .05], [.55, 4.4, .45], [.08, 4.36, .5]), recta([-.7, 4.45, .05], [-.55, 4.4, .45], [-.08, 4.36, .5]), recta([.14, 4.04, .6], [.14, 4.2, .66], [0, 4.33, .55])] },
    { e: [2], col: 0xd9a0ff, c: [recta([1.6, 1.3, .25], [1.4, 1.25, .25], [1.02, 1.05, .22]), recta([.95, .1, .35], [.9, .35, .34], [.9, .75, .3]), recta([.5, 1.3, .2], [.75, 1.25, .2], [1.0, 1.15, .22])] },
    { e: [3], col: 0xb6ff5a, c: [bil] }, { e: [3], col: 0x6ac8ff, c: [jug] }];
  { const c = C(0); FUENTES.forEach((f, k) => { for (let i = 0; i < NJ; i++) jg.setColorAt(k * NJ + i, c.set(f.col).multiplyScalar(1.5)); }); }

  // ——— Bocado: trozos de almidón, proteína y grasa ———
  const NG = 150, grano = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + fbm(v.x * 2, v.y * 2, v.z * 2, 3) * .5; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return g; })();
  const boloM = new THREE.InstancedMesh(grano, new THREE.MeshPhysicalMaterial({ roughness: .35, clearcoat: .8, emissive: 0x332211, emissiveIntensity: .6 }), NG); boloM.frustumCulled = false; torso.add(boloM);
  const gr = Array.from({ length: NG }, () => ({ x: R() - .5, y: R() - .5, z: R() - .5, a: R() * 6, f: R(), u: R(), m: 0 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffb060, transparent: true, opacity: .4, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 9; torso.add(halo);

  // ——— Vellosidades: pared del intestino delgado muy ampliada ———
  const epi = organico(0xe58e8c, { borde: 0xffd8c8, fb: .45, relieve: .035, escala: 14, rug: .4 }), epiT = organico(0xf29a96, { borde: 0xffe0d0, fb: .7, opaco: .2, lado: THREE.DoubleSide }), nucleoM = organico(0x7a3a8a, { borde: 0xd0a0ff, fb: .4 });
  const perfil = (r, h) => { const p = []; for (let i = 0; i <= 8; i++) p.push(new THREE.Vector2(r * (1.12 - .12 * i / 8), i / 8 * (h - r))); for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * r + .001, h - r + Math.sin(a) * r)); } return p; };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(26, 16, 150, 100).rotateX(-Math.PI / 2), organico(0xc56a70, { borde: 0xffb0a0, fb: .2, relieve: .12, escala: 3, rug: .6, capa: .2 }));
  { const p = suelo.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fbm(p.getX(i) * .9, 1, p.getZ(i) * .9, 3) * .5 - Math.pow(Math.abs(p.getZ(i) + 3) / 8, 2) * .5); suelo.geometry.computeVertexNormals(); suelo.receiveShadow = true; } vello.add(suelo);
  const bloque = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, .5), organico(0x8c3f4a, { borde: 0xd97a70, relieve: .15, escala: 4, rug: .6 })); bloque.position.set(0, -1.55, 1.0); vello.add(bloque);
  const PRINC = [-3.3, -1.65, 0, 1.65, 3.3].map((x, i) => ({ x, z: .45 + (i % 2) * -.28, h: 2.75 + (i % 2) * .3 + (i === 2 ? .25 : 0), r: .56 }));
  const microv = [];
  const tubito = (pts, r, mat, seg = 40) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curva(pts), seg, r, 8), mat); vello.add(m); return m; };
  const arteria = organico(0xd8262c, { borde: 0xff8a80, fb: .5, brillo: .12 }), vena = organico(0x3a58c8, { borde: 0x9ab8ff, fb: .5, brillo: .12 }), quilo = organico(0xe9e0a0, { borde: 0xffffd8, fb: .6, brillo: .12, opaco: .85 });
  const caminos = [];
  for (const [k, v] of PRINC.entries()) {
    const { x, z, h, r } = v;
    const fuera = new THREE.Mesh(new THREE.LatheGeometry(perfil(r, h), 36, .95, Math.PI * 2 - 1.9), epi); fuera.position.set(x, 0, z); fuera.castShadow = fuera.receiveShadow = true; vello.add(fuera);
    const dentro = new THREE.Mesh(new THREE.LatheGeometry(perfil(r - .1, h - .1), 36, .95, Math.PI * 2 - 1.9), organico(0xf4b4a4, { borde: 0xffe0d0, lado: THREE.DoubleSide, rug: .55 })); dentro.position.set(x, 0, z); vello.add(dentro);
    const vent = new THREE.Mesh(new THREE.LatheGeometry(perfil(r - .03, h - .03), 20, -.95, 1.9), epiT); vent.position.set(x, 0, z); vent.renderOrder = 4; vello.add(vent);
    // núcleos de los enterocitos en los bordes del corte
    for (const s of [-1, 1]) for (let j = 0; j < 13; j++) { const a = s * .95, y = .15 + j * (h - r) / 13, rr = r * (1.1 - .1 * j / 13) - .05; const n = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8).scale(1, 1.6, 1), nucleoM); n.position.set(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr); vello.add(n); }
    // red capilar: arteriola sube, vénula baja, malla entre ambas; en el centro, el quilífero
    tubito([[x - .22, -.9, z + .05], [x - .26, .5, z + .1], [x - .25, h - 1, z + .1], [x - .12, h - .42, z + .08], [x, h - .34, z + .08]], .055, arteria);
    const sube = [[x, h - .34, z + .08], [x + .12, h - .42, z + .08], [x + .25, h - 1, z + .1], [x + .26, .5, z + .1], [x + .22, -.9, z + .05]];
    tubito(sube, .06, vena);
    for (let j = 0; j < 8; j++) { const y = .35 + j * (h - .95) / 8; tubito([[x - .25, y, z + .1], [x - .12, y + .1, z + .36], [x + .05, y + .02, z + .4], [x + .25, y + .14, z + .1]], .017, j % 2 ? arteria : vena, 20); }
    tubito([[x, -.9, z - .1], [x, .6, z + .02], [x + .03, h - .9, z + .03], [x, h - .65, z + .02]], .11, quilo);
    const punta = new THREE.Mesh(new THREE.SphereGeometry(.112, 14, 10), quilo); punta.position.set(x, h - .65, z + .02); vello.add(punta);
    caminos.push({ x, z, h, sangre: curva(sube), linfa: curva([[x, h - .7, z + .02], [x + .03, 1, z + .03], [x, -.9, z - .1]]) });
    for (let j = 0; j < 150; j++) { const a = .95 + R() * (Math.PI * 2 - 1.9), t = R(), y = t < .75 ? R() * (h - r) : h - r + Math.sin((t - .75) * 4 * 1.4) * r, rr = t < .75 ? r * (1.12 - .12 * y / (h - r)) : r * Math.cos((t - .75) * 4 * 1.4); microv.push([x + Math.sin(a) * rr, y, z + Math.cos(a) * rr]); }
  }
  vello.add(instancias(new THREE.IcosahedronGeometry(.028, 1), organico(0xf0a4a0, { borde: 0xffffff, fb: .5 }), microv.length, i => matriz(...microv[i]), { sombra: false }));
  // Bosque de vellosidades al fondo
  const FON = []; for (let f = 0; f < 6; f++) for (let k = 0; k < 14; k++) FON.push([(k - 6.5) * 1.12 + (f % 2) * .55 + (R() - .5) * .4, -.1 - f * .06, -1.1 - f * 1.05 + (R() - .5) * .4, 1.7 + R() * 1.1]);
  const vFondo = instancias(new THREE.LatheGeometry(perfil(.42, 1), 20), epi, FON.length, i => matriz(FON[i][0], FON[i][1], FON[i][2], (R() - .5) * .16, 0, (R() - .5) * .16, 1, FON[i][3] * 1.35, 1)); vello.add(vFondo);
  // Nutrientes: glucosa (hexágonos), aminoácidos (bolitas) y grasas (gotas)
  const NN = 90, nutr = [new THREE.CylinderGeometry(.062, .062, .045, 6).rotateX(Math.PI / 2), new THREE.IcosahedronGeometry(.058, 1), new THREE.SphereGeometry(.068, 12, 10)].map((g, k) => { const c = C([0xfff0b0, 0xff7a58, 0xffc414][k]), m = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .7, roughness: .25, clearcoat: 1 }), NN); m.frustumCulled = false; vello.add(m); return { m, l: Array.from({ length: NN }, (_, i) => ({ u: R(), v: .55 + R() * .5, d: i % 5, x: (R() - .5) * 1.3, y: R(), z: R(), a: R() * 6, y0: .5 + R() * 1.5 })) }; });
  const trozos = new THREE.InstancedMesh(grano, new THREE.MeshPhysicalMaterial({ color: 0xc88a5a, roughness: .5, clearcoat: .5 }), 14); trozos.frustumCulled = false; vello.add(trozos);
  const luzV = new THREE.DirectionalLight(0xffe4d4, 1.1); luzV.position.set(-4, 6, 8); luzV.target = vello; vello.add(luzV);
  const motas = polvo(220, [16, 7, 8], 0xffd0b0, .03, .45); vello.add(motas);

  // ——— Estado ———
  const val = { comida: 'arroz', auto: false, enzimas: true };
  let s = crearDigestion('arroz'), vis = 0, hist = [], dicho = false, golpe = 0, enCamara = 'inicio';
  const posVis = () => s.etapa + (s.etapa < FIN ? s.t / ORGANOS[s.etapa].horas : 0);
  const anotar = () => { const f = fracciones(s), x = posVis(), u = hist[hist.length - 1]; if (!u || x - u.x > .015 || x >= FIN && u.x < FIN) hist.push({ x, ...f }); };
  const reiniciar = () => { s = crearDigestion(val.comida); vis = 0; hist = []; anotar(); colorearBolo(); };
  function colorearBolo() {
    const c = COMIDAS[val.comida], tot = c.almidon + c.proteina + c.grasa, co = C(0);
    gr.forEach((g, i) => { const q = (i + .5) / NG; g.m = q < c.almidon / tot ? 0 : q < (c.almidon + c.proteina) / tot ? 1 : 2; });
    for (let i = gr.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [gr[i].m, gr[j].m] = [gr[j].m, gr[i].m]; }
    gr.forEach((g, i) => boloM.setColorAt(i, co.set([COL.almidon, COL.proteina, val.comida === 'aguacate' && g.m === 2 ? 0xbcd850 : COL.grasa][g.m]))); boloM.instanceColor.needsUpdate = true;
  }
  colorearBolo(); anotar();

  const bocaPos = V(0, 4.36, .46), pBolo = V(0, 0, 0), tg = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), M = matriz(), q = new THREE.Quaternion(), eu = new THREE.Euler(), esc3 = V(0, 0, 0);
  const RUTA = [null, eso, est, del, col];
  const radioBolo = [.17, .1, .42, .11, .2], largoBolo = [0, .1, .12, .085, .07];
  /** Punto del bocado para una posición continua v (0 boca … 5 fin) y desfase dentro del órgano. */
  function punto(v, des, out) {
    if (v < 1) { if (v < .8) return out.copy(bocaPos); return out.copy(bocaPos).lerp(eso.c.getPointAt(0, a), (v - .8) * 5); }
    const e = Math.min(4, Math.floor(v)); let t = v >= FIN ? 1 : v - e; t = lim(t + des, 0, 1); return RUTA[e].c.getPointAt(t, out);
  }

  const P_T = [{ id: 'boca', n: 'Boca', p: [-.45, 4.3, .8], cam: 'boca' }, { id: 'esofago', n: 'Esófago', p: [0, 2.8, -.2], cam: 'estomago' }, { id: 'higado', n: 'Hígado', p: [-1.45, 1.4, .8], cam: 'estomago' }, { id: 'estomago', n: 'Estómago', p: [1.35, 1.3, .75], cam: 'estomago' }, { id: 'pancreas', n: 'Páncreas', p: [1.45, .68, -.4], cam: 'estomago' }, { id: 'delgado', n: 'Intestino delgado', p: [.55, -1.55, .55], cam: 'delgado' }, { id: 'vellosidades', n: 'Vellosidades', p: [-.6, -2.2, .55], cam: 'vellosidades' }, { id: 'grueso', n: 'Intestino grueso', p: [1.8, -1.5, .4], cam: 'grueso' }];
  const P_V = [{ id: 'vellosidades', n: 'Vellosidad', p: [40, 3.2, .45], cam: 'vellosidades' }, { id: 'delgado', n: 'Volver al intestino', p: [35.9, .4, 1.2], cam: 'delgado' }];
  const nombreEtapa = () => s.etapa >= FIN ? 'Recorrido terminado' : ORGANOS[s.etapa].nombre;
  const tiempo = h => h < 1 / 60 ? fmt(h * 3600, 0) + ' s' : h < 1 ? fmt(h * 60, 1) + ' min' : fmt(h, 1) + ' h';
  function avanzar(sonar = true) {
    if (s.etapa >= FIN) { reiniciar(); if (sonar) audio.efecto('toque'); return; }
    siguiente(s, val.enzimas); anotar(); golpe = 1;
    if (sonar) audio.efecto(s.etapa === FIN ? 'logro' : 'burbuja');
  }

  return {
    ambiente: 'fluido', valores: val,
    camaras: { inicio: { pos: [1.1, 1.25, 16.2], mira: [0, .85, 0], fov: 38 }, boca: { pos: [1.3, 4.7, 4.9], mira: [0, 4.15, .2], fov: 38 }, estomago: { pos: [1.2, 1.2, 6.6], mira: [.05, .8, 0], fov: 38 }, delgado: { pos: [.8, -1.0, 7.4], mira: [0, -1.55, 0], fov: 38 }, grueso: { pos: [-1.2, -.6, 9.6], mira: [0, -1.65, 0], fov: 38 }, vellosidades: { pos: [41.2, 3.3, 9.2], mira: [40, 1.25, 0], fov: 40 } },
    get puntos() { return enCamara === 'vellosidades' ? P_V : P_T; },
    controles: [{ id: 'comida', t: 'o', n: 'Comida', op: [['arroz', 'Arroz'], ['pollo', 'Pollo'], ['aguacate', 'Aguacate']] }, { id: 'avanzar', t: 'b', n: 'Siguiente órgano', pri: 1 }, { id: 'auto', t: 's', n: 'Avanzar solo' }, { id: 'enzimas', t: 's', n: 'Enzimas digestivas' }],
    poner(k, v) {
      if (k === 'avanzar') return avanzar();
      if (k === 'comida') { if (!COMIDAS[v]) return; val.comida = v; reiniciar(); audio.efecto('burbuja'); return true; }
      val[k] = !!v; audio.efecto('toque'); if (k === 'enzimas' && !v) avisar('Sin enzimas: el bocado viaja igual, pero casi no se rompe en moléculas que puedan absorberse.', 6); return true;
    },
    estado() { const f = fracciones(s); return { comida: val.comida, etapa: s.etapa, horas: s.horas, ph: phDe(s.etapa), almidon: f.almidon, proteina: f.proteina, grasa: f.grasa, absorbido: f.absorbido, enzimas: val.enzimas, auto: val.auto }; },
    lecturas() { const f = fracciones(s), p = x => fmt(x * 100, 0) + ' %'; return [['Órgano', nombreEtapa()], ['Tiempo desde que comiste', tiempo(s.horas)], ['pH del medio', fmt(phDe(s.etapa), 1)], ['Sin digerir', `almidón ${p(f.almidon)} · proteína ${p(f.proteina)} · grasa ${p(f.grasa)}`], ['Absorbido', p(f.absorbido)], ['Enzimas', !val.enzimas ? 'apagadas' : s.etapa >= FIN ? '—' : ORGANOS[s.etapa].enz]]; },
    grafica: {
      titulo: 'Sin digerir y absorbido, órgano por órgano', leyenda: [['Almidón', '#f4e3b0'], ['Proteína', '#e8735a'], ['Grasa', '#f2b820'], ['Absorbido', '#7dffb0']],
      dibujar(g, w, h) {
        const X = x => 4 + x / FIN * (w - 8), Y = v => h - 14 - v * (h - 20); g.font = '9px Figtree,sans-serif'; g.lineWidth = 1;
        ['Boca', 'Esóf.', 'Estómago', 'Delgado', 'Grueso'].forEach((n, i) => { g.fillStyle = i === s.etapa ? 'rgba(255,180,120,.14)' : 'transparent'; g.fillRect(X(i), 0, X(i + 1) - X(i), h - 12); g.strokeStyle = 'rgba(160,200,230,.2)'; g.beginPath(); g.moveTo(X(i), 0); g.lineTo(X(i), h - 12); g.stroke(); g.fillStyle = 'rgba(215,230,255,.75)'; g.fillText(n, X(i) + 3, h - 2); });
        for (const [k, c] of [['almidon', '#f4e3b0'], ['proteina', '#e8735a'], ['grasa', '#f2b820'], ['absorbido', '#7dffb0']]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); hist.forEach((q, i) => i ? g.lineTo(X(q.x), Y(q[k])) : g.moveTo(X(q.x), Y(q[k]))); g.stroke(); const u = hist[hist.length - 1]; if (u) { g.fillStyle = c; g.beginPath(); g.arc(X(u.x), Y(u[k]), 2.6, 0, 7); g.fill(); } }
      }
    },
    alIr(c) { enCamara = c; if (c === 'vellosidades' && !dicho) { dicho = true; avisar('Vista ampliada unas mil veces: cada vellosidad mide cerca de 1 mm. Las moléculas se dibujan enormes para poder verlas.', 7); } },
    tocar(ray) {
      if (ray.ray.origin.x > 20) return ray.intersectObjects(vello.children, false).length ? 'vellosidades' : undefined;
      const h = ray.intersectObjects([...torso.children, ...boca.children], true).find(h => h.object.userData.id); if (h) { audio.efecto('burbuja'); return h.object.userData.id; }
    },
    sobre(ray) { return ray.ray.origin.x < 20 && !!ray.intersectObjects([...torso.children, ...boca.children], true).find(h => h.object.userData.id); },
    foco: () => esc.orb.d - .4,
    tick(dt, t) {
      uT.value = t; golpe = Math.max(0, golpe - dt * 1.5);
      if (s.etapa < FIN) { digerir(s, ORGANOS[s.etapa].horas * dt / DUR[s.etapa], val.enzimas); anotar(); if (val.auto && s.t >= ORGANOS[s.etapa].horas - 1e-9) { avanzar(false); audio.efecto('burbuja'); } }
      // la posición visible persigue al modelo sin dar saltos
      const meta = posVis(); vis = meta < vis - .01 ? meta : Math.min(meta, vis + dt * Math.max(.3, (meta - vis) * 1.2));
      const e = Math.min(4, Math.floor(vis)), f = vis >= FIN ? 1 : vis - e, fr = fracciones(s);
      const enCerca = camara.position.x > 20; torso.visible = camara.position.x < 30; vello.visible = enCerca;
      for (const tb of tubos) tb.u.uBo.value = tb.etapa === e && vis >= 1 && vis < FIN ? tb.mesh.userData.id === 'estomago' ? .18 + .62 * (.5 - .5 * Math.cos(f * Math.PI * 5)) * .6 + f * .3 : f : -9;
      if (e === 0) eso.u.uBo.value = -9;
      // masticación y deglución
      const mast = e === 0 && vis < .8 ? Math.max(0, Math.sin(t * 7)) : 0; inf.position.y = 4.21 - mast * .09; lengua.position.y = 4.2 - mast * .04 + (e === 0 && vis > .75 ? .06 : 0);
      // bocado
      punto(vis, 0, pBolo); const rb = radioBolo[e], des = e === 2 ? 0 : 1; const lg = largoBolo[e];
      gr.forEach((g, i) => {
        const nom = ['almidon', 'proteina', 'grasa'][g.m], queda = fr[nom], entero = g.f < queda * .96 + .04;
        let tam = (e === 2 ? .085 : e === 4 ? .08 : e === 3 ? .075 : .058) * (entero ? 1 : .45); if (e === 3 && !entero) { const abs = g.u < fr.absorbido; if (abs) tam *= .25; } if (e === 1) tam *= .75;
        if (e === 2 && vis >= 1) { const t2 = lim(.45 + g.x * .55 + .1 * Math.sin(t * .9 + g.a), .14, .92); est.c.getPointAt(t2, a); const rr = rEst(t2) * .62, ag = g.a + t * (.5 + g.u * .5); a.x += Math.cos(ag) * rr * g.y * 1.5; a.y += Math.sin(ag * .8) * rr * g.z * 1.4; a.z += Math.sin(ag) * rr * g.y * 1.2; a.lerp(punto(vis, 0, b), 1 - suave(0, .15, f)); }
        else { punto(vis, des * g.x * lg * (vis < 1 ? 0 : 2), a); a.x += g.y * rb + Math.sin(t * 4 + g.a) * .008; a.y += g.z * rb * (e === 0 ? .6 : 1); a.z += (g.u - .5) * rb * (e === 0 ? 1.4 : 1); if (e === 0 && vis < .8) { a.x += Math.sin(t * 3 + g.a) * .06; a.z += Math.cos(t * 3.4 + g.a) * .06; } }
        if (vis >= FIN) tam *= .8;
        boloM.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.a + t, g.a * 2, 0)), esc3.setScalar(tam)));
      }); boloM.instanceMatrix.needsUpdate = true;
      halo.position.copy(pBolo); halo.scale.setScalar((e === 2 ? 1.7 : .95) * (1 + golpe + Math.sin(t * 4) * .08)); halo.material.opacity = .28 + golpe * .3;
      // jugos
      FUENTES.forEach((fu, k) => { const activo = val.enzimas && fu.e.includes(e) && vis < FIN, cerca = enCamara === 'inicio' ? 1.5 : 1; for (let i = 0; i < NJ; i++) { const c = fu.c[i % fu.c.length], u = (t * (.22 + (i % 7) * .012) + i / NJ * 3.7) % 1; if (!activo) { jg.setMatrixAt(k * NJ + i, M.makeScale(0, 0, 0)); continue; } c.getPointAt(u, a); a.x += Math.sin(i * 12.9 + t) * .05 * u; a.y += Math.cos(i * 7.3 + t) * .05 * u; a.z += Math.sin(i * 3.1) * .05; const r = .021 * cerca * Math.sin(Math.PI * Math.min(u * 1.1, 1) * .9 + .2); jg.setMatrixAt(k * NJ + i, M.makeScale(r, r, r).setPosition(a)); } }); jg.instanceMatrix.needsUpdate = true;
      // el órgano activo se enciende suavemente
      for (const tb of tubos) tb.u.uG.value = tb.etapa === e && vis < FIN ? .1 + Math.sin(t * 2.5) * .04 : 0;
      higado.material.emissiveIntensity = vesicula.material.emissiveIntensity = e === 3 && val.enzimas ? .25 + Math.sin(t * 3) * .12 : 0; pancreas.material.emissiveIntensity = e === 3 && val.enzimas ? .22 + Math.sin(t * 3 + 1) * .12 : 0;
      // vellosidades
      if (vello.visible) {
        nutr.forEach((grupo, k) => {
          const c = COMIDAS[val.comida], frac = [c.almidon, c.proteina, c.grasa][k] / (c.almidon + c.proteina + c.grasa), n = val.enzimas ? Math.max(8, Math.round(NN * Math.min(1, frac * 1.6))) : 3; grupo.m.count = n;
          grupo.l.forEach((g, i) => {
            if (i >= n) return; g.u = (g.u + dt * g.v * .11) % 1; const v = caminos[g.d], u = g.u, ang = g.x * 1.6, yy = g.y0, borde = V3.set(v.x + Math.sin(ang) * .56, yy, v.z + Math.cos(ang) * .56);
            let tam = 1;
            if (u < .42) { const w = u / .42; a.set(v.x + g.x * 1.6 + Math.sin(t + g.a) * .15, 2.4 + g.y * 2.2 + Math.sin(t * .8 + g.a * 2) * .12, v.z + .7 + g.z * 1.1).lerp(borde, w * w); tam = suave(0, .1, w); }
            else if (u < .58) { const w = (u - .42) / .16; (k === 2 ? v.linfa : v.sangre).getPointAt(k === 2 ? lim(1 - yy / v.h, 0, .9) : lim(.75 - yy / v.h * .7, .05, .9), b); a.copy(borde).lerp(b, w); tam = .9; }
            else { const c2 = k === 2 ? v.linfa : v.sangre, u0 = k === 2 ? lim(1 - yy / v.h, 0, .9) : lim(.75 - yy / v.h * .7, .05, .9); c2.getPointAt(mez(u0, 1, (u - .58) / .42), a); a.z += .075 + (k === 2 ? .05 : 0); tam = .8 * suave(1, .92, u); }
            grupo.m.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.a + t * .7, g.a * 3 + t, g.a)), esc3.setScalar(tam)));
          }); grupo.m.instanceMatrix.needsUpdate = true;
        });
        for (let i = 0; i < 14; i++) { const g = gr[i]; a.set((i - 6.5) * .65 + Math.sin(t * .3 + g.a) * .3, 3.6 + g.y * 1.2 + Math.sin(t * .6 + i) * .15, .4 + g.z); trozos.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.a + t * .2, g.a * 2 + t * .15, 0)), esc3.setScalar(val.enzimas ? i < 3 ? .1 : 0 : .3))); } trozos.instanceMatrix.needsUpdate = true;
        motas.userData.u.t.value = t;
      }
    }
  };
}
const V3 = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
