// Neurona: dendritas, soma, axón (con o sin mielina) y sinapsis; el impulso se calcula con Hodgkin–Huxley.
import { azar, ruido, fbm, instancias, matriz, unir, mallaSDF, smin, smax, elip, caps, lim, mez, suave, fmt, organico } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { PULSO, DT, reposo, paso, frecuencia, velocidad, tiempo, umbral } from '../modelos/neurona.js';

export function crear({ THREE, escena, esc, audio, avisar }) {
  const R = azar(31), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x070a1c); escena.fog = new THREE.FogExp2(0x101238, .019);
  escena.add(fondo(0x05071a, 0x1b1650, 0x0d3a55, .9));
  escena.environment = esc.entorno({ arriba: 0x6c7fc8, abajo: 0x2a1030, luces: [[6, 8, 9, 7, 5, 0xffeedd, 13], [-10, 2, 4, 3, 9, 0x5fd0ff, 8], [5, -8, -4, 10, 3, 0xff5fa8, 6]], fuerza: .55 }); escena.environmentIntensity = .8;
  const L = new THREE.DirectionalLight(0xffead8, 2.8); L.position.set(5, 9, 10); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 2, far: 30 }); L.shadow.bias = -.0008; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0x66b8ff, 1.8); contra.position.set(-7, 3, -8); escena.add(L, contra, new THREE.HemisphereLight(0x8a9cff, 0x22081c, .35));
  esc.dof.uniforms.uAp.value = .35; esc.bloom.strength = .55; esc.bloom.radius = .55; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .7;

  // ——— Luz del impulso: cada vértice lleva su distancia (aS) al cono axónico ———
  const U = { uP: { value: new Float32Array(8).fill(-99) }, uI: { value: new Float32Array(8) }, uSoma: { value: 0 }, uMu: { value: 1 } };
  const conductor = (mat, { fuerza = 1, ancho = .34, mielina = false } = {}) => {
    const base = mat.onBeforeCompile;
    mat.onBeforeCompile = s => {
      base(s); Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS;varying float vS;uniform float uMu;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvS=aS;${mielina ? 'transformed-=objectNormal*(1.-uMu)*.17;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;uniform float uP[8],uI[8],uSoma;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float g=0.,n=0.;for(int i=0;i<8;i++){float d=(vS-uP[i])/${ancho.toFixed(3)};g+=uI[i]*exp(-d*d);d*=.33;n+=uI[i]*exp(-d*d);}
        float so=uSoma*exp(-vS*vS*1.6);
        totalEmissiveRadiance+=(vec3(.35,.85,1.)*n*.45+vec3(1.,.93,.62)*g*1.55+vec3(1.,.55,.3)*so*.9)*${fuerza.toFixed(3)};}`);
    };
    const clave = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => clave + 'cond' + fuerza + ancho + mielina; return mat;
  };

  /** Tubo de radio variable a lo largo de una curva, con atributo aS. */
  const tuboVar = (curva, radio, sf, seg = 40, lados = 14) => {
    const P = [], N = [], S = [], I = [], F = curva.computeFrenetFrames(seg, false), n = V3(0, 0, 0);
    for (let i = 0; i <= seg; i++) { const u = i / seg, c = curva.getPointAt(u), r = radio(u), s = sf(u); for (let j = 0; j <= lados; j++) { const a = j / lados * 6.28318; n.set(0, 0, 0).addScaledVector(F.normals[i], Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); N.push(n.x, n.y, n.z); S.push(s); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
  };
  const juntar = geos => { const P = [], N = [], S = [], I = []; let base = 0; for (const g of geos) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); S.push(...g.attributes.aS.array); for (const i of g.index.array) I.push(i + base); base += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g; };
  const conS = (g, v = 0) => { g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };

  const SOMA = V3(-4.35, .95, 0);
  const piel = conductor(organico(0x9a5fc4, { borde: 0x9fd8ff, fb: .75, rug: .42, relieve: .09, escala: 7, capa: .6, brillo: .03 }), { fuerza: .85 });

  // ——— Dendritas ramificadas con espinas ———
  const dend = [], espinas = [], puntas = [];
  const rama = (p0, dir, largo, r0, nivel, s0) => {
    const d = dir.clone().normalize(), lado = V3(R() - .5, R() - .5, (R() - .5) * .7).multiplyScalar(largo * .45);
    const p1 = p0.clone().addScaledVector(d, largo * .35).addScaledVector(lado, .55), p2 = p0.clone().addScaledVector(d, largo * .7).addScaledVector(lado, .2), p3 = p0.clone().addScaledVector(d, largo).addScaledVector(lado, .75);
    const c = new THREE.CatmullRomCurve3([p0, p1, p2, p3]), fin = nivel > 0 ? r0 * .6 : .022, len = c.getLength();
    dend.push(tuboVar(c, u => mez(r0, fin, Math.pow(u, .8)) * (1 + .13 * ruido(u * 9, nivel, r0 * 40)), u => -(s0 + u * len), 26, 10));
    if (r0 < .16) for (let i = 0; i < len * 13; i++) { const u = R(), q = c.getPointAt(u), t = c.getTangentAt(u), n = V3(R() - .5, R() - .5, R() - .5).cross(t).normalize(), r = mez(r0, fin, Math.pow(u, .8)); espinas.push({ p: q.addScaledVector(n, r * .8), n, k: .6 + R() * .7, s: -(s0 + u * len) }); }
    if (nivel === 0) { puntas.push(-(s0 + len)); const e = new THREE.SphereGeometry(.03, 8, 6).translate(p3.x, p3.y, p3.z); dend.push(conS(e, -(s0 + len))); return; }
    const t = c.getTangentAt(1);
    for (let k = 0; k < 2; k++) { const nd = t.clone().add(V3((R() - .5) * .9 + (k ? -t.y : t.y) * .65, (R() - .5) * .6 + (k ? t.x : -t.x) * .65, (R() - .5) * .8)); nd.z *= .65; rama(p3, nd, largo * (.62 + R() * .25), fin * (k ? .86 : 1), nivel - 1, s0 + len); }
    if (nivel > 1) { const u = .5, nd = c.getTangentAt(u).add(V3((R() - .5) * 2, (R() - .5) * 2, (R() - .5))); rama(c.getPointAt(u), nd, largo * .45, r0 * .4, 0, s0 + len * u); }
  };
  const PRIM = [[95, .3, 1.15], [142, -.4, 1.2], [190, .2, 1.05], [232, .45, 1.1], [278, -.3, 1.05], [48, -.55, .9]].map(([a, z, l]) => ({ d: V3(Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), z * .6).normalize(), l }));
  for (const p of PRIM) rama(SOMA.clone().addScaledVector(p.d, .9), p.d, p.l, .19, 2, .9);
  const mDend = new THREE.Mesh(juntar(dend), piel); mDend.castShadow = mDend.receiveShadow = true; escena.add(mDend);
  { const g = unir([{ geo: new THREE.CylinderGeometry(.011, .016, .085, 6).translate(0, .042, 0) }, { geo: new THREE.SphereGeometry(.03, 8, 6).translate(0, .095, 0) }]); const geo = conS(g); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V3(0, 1, 0); const im = new THREE.InstancedMesh(geo, organico(0xb888e0, { borde: 0xbfe8ff, fb: .7 }), espinas.length); espinas.forEach((e, i) => im.setMatrixAt(i, M.compose(e.p, Q.setFromUnitVectors(Y, e.n), V3(e.k, e.k, e.k)))); im.castShadow = true; escena.add(im); }

  // ——— Axón ———
  const eje = new THREE.CatmullRomCurve3([SOMA.clone().add(V3(.55, -.2, 0)), V3(-2.75, .28, .12), V3(-1.4, -.18, .2), V3(0, -.3, 0), V3(1.4, -.17, -.14), V3(2.7, -.34, 0), V3(3.75, -.68, .05)]); eje.arcLengthDivisions = 600;
  const LA = eje.getLength(), RAX = .135, enEje = s => eje.getPointAt(lim(s / LA, 0, 1));
  const INTER = 6, NODO = .2, INI = .62, LARGO = (LA - INI - .12 - NODO * INTER) / INTER, nodos = [], vainas = [];
  for (let i = 0; i < INTER; i++) { const a = INI + i * (LARGO + NODO); vainas.push([a, a + LARGO]); nodos.push(a + LARGO + NODO / 2); }
  nodos.unshift(INI - NODO / 2);
  const mAxon = new THREE.Mesh(tuboVar(eje, u => RAX * (1 + .9 * Math.exp(-u * LA * 3.2)) * (1 + .05 * ruido(u * 40)), u => u * LA, 260, 18), piel); mAxon.castShadow = mAxon.receiveShadow = true; escena.add(mAxon);
  const sub = (a, b) => new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => enEje(mez(a, b, i / 8))));
  const perfil = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 7)), .42);
  const mielM = conductor(organico(0xe9d9b4, { borde: 0xfff6d8, fb: .45, rug: .34, relieve: .045, escala: 11, capa: .8, brillo: .02 }), { fuerza: .07, mielina: true });
  const mVaina = new THREE.Mesh(juntar(vainas.map(([a, b]) => tuboVar(sub(a, b), u => RAX + (.19 + .012 * Math.sin(u * 34)) * perfil(u), u => mez(a, b, u), 56, 22))), mielM); mVaina.castShadow = mVaina.receiveShadow = true; escena.add(mVaina);
  // Núcleos de las células de Schwann
  const schw = new THREE.Group(); const schM = organico(0xb98ad8, { borde: 0xe8d0ff, fb: .6 }); vainas.forEach(([a, b], i) => { const s = (a + b) / 2, p = enEje(s), m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), schM); m.scale.set(.2, .075, .12); m.position.set(p.x, p.y + (i % 2 ? .3 : -.3), p.z + .1); m.rotation.z = eje.getTangentAt(s / LA).y; schw.add(m); }); escena.add(schw);
  // Nódulos de Ranvier: anillos con canales que se encienden
  const Zt = V3(0, 0, 1), anillos = nodos.map(s => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x53d6c8, emissive: 0x3fe8ff, emissiveIntensity: .15, roughness: .4 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = new THREE.Mesh(new THREE.TorusGeometry(.024, .011, 6, 12), m); c.position.set(Math.cos(a) * (RAX + .008), Math.sin(a) * (RAX + .008), 0); c.lookAt(c.position.clone().multiplyScalar(2)); g.add(c); } g.position.copy(enEje(s)); g.quaternion.setFromUnitVectors(Zt, eje.getTangentAt(s / LA)); escena.add(g); return { g, m, s, luz: 0 }; });

  // ——— Terminal axónica ———
  const FIN = enEje(LA), BOT = V3(4.95, -.93, 0);
  const ramaT = (pts, r0, r1) => { const c = new THREE.CatmullRomCurve3(pts), len = c.getLength(), m = new THREE.Mesh(tuboVar(c, u => mez(r0, r1, u), u => LA + u * len, 40, 14), piel); m.castShadow = true; escena.add(m); return len; };
  const lenBot = ramaT([FIN, V3(3.98, -.78, .04), V3(4.17, -.86, .02)], RAX, .15);
  for (const [p, q] of [[V3(4.35, .2, -.25), V3(5.15, .78, -.3)], [V3(4.1, -1.55, -.2), V3(4.55, -2.3, -.1)], [V3(4.45, -.35, -.5), V3(5.55, .08, -.85)]]) { ramaT([FIN, p, q], .085, .045); const e = conS(new THREE.SphereGeometry(.17, 24, 18).scale(1.15, 1, 1), LA + 1.4), m = new THREE.Mesh(e.translate(q.x, q.y, q.z), piel); m.castShadow = true; escena.add(m); }
  // Botón sináptico abierto hacia la cámara
  const botF = (x, y, z) => { const bulbo = smax(elip(x, y, z, BOT.x, BOT.y, 0, .8, .86, .7), x - 5.6, .22), cuello = caps(x, y, z, [3.95, -.77, .03], [4.5, -.92, 0], .14, .36); return smin(bulbo, cuello, .3); };
  const gBot = conS(mallaSDF((x, y, z) => smax(Math.abs(botF(x, y, z) + .045) - .045, z - .12 - .05 * Math.sin(y * 5), .035), [3.9, -1.9, -.8], [5.75, .05, .3], .028), LA + lenBot + .35);
  const mBot = new THREE.Mesh(gBot, conductor(organico(0x9a5fc4, { borde: 0xbfe8ff, fb: .8, rug: .35, lado: THREE.DoubleSide }), { fuerza: .12, ancho: .6 })); mBot.castShadow = mBot.receiveShadow = true; escena.add(mBot);
  const mito = new THREE.Mesh(mallaSDF((x, y, z) => smax(caps(x, y, z, [-.2, 0, 0], [.2, 0, 0], .13), z - .03, .02), [-.36, -.16, -.16], [.36, .16, .08], .016), organico(0xf0663a, { borde: 0xffc28a, fb: .7 })); mito.position.set(4.6, -.55, -.25); mito.rotation.z = .5; escena.add(mito);
  // Vesículas con neurotransmisor
  const NV = 24, ves = Array.from({ length: NV }, (_, i) => { let x, y; if (i < 9) { x = 5.36 + R() * .08; y = BOT.y + (i - 4) * .125 + (R() - .5) * .04; } else do { x = 4.55 + R() * .72; y = BOT.y + (R() - .5) * 1.25; } while (((x - BOT.x) / .65) ** 2 + ((y - BOT.y) / .68) ** 2 > 1); return { p: V3(x, y, i < 9 ? -.02 + (i % 2) * -.14 : -.38 + R() * .34), f: i < 9, fase: R() * 6 }; });
  const vesM = new THREE.InstancedMesh(new THREE.SphereGeometry(.073, 18, 14), organico(0xffa53d, { borde: 0xfff0b8, fb: 1.1, opaco: .5, brillo: .12 }), NV), grano = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.017, 1), new THREE.MeshStandardMaterial({ color: 0xfff1a0, emissive: 0xffb320, emissiveIntensity: 1.1 }), NV * 6); vesM.frustumCulled = grano.frustumCulled = false; vesM.renderOrder = 2; escena.add(vesM, grano);
  const NT = 200, nt = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.022, 1), new THREE.MeshStandardMaterial({ color: 0xfff1a0, emissive: 0xffc02a, emissiveIntensity: 1.4 }), NT); nt.frustumCulled = false; escena.add(nt);
  const ntd = Array.from({ length: NT }, (_, i) => ({ y: BOT.y + (R() - .5) * .95, z: -.3 + R() * .38, r: R() * .55, dy: (R() - .5) * .3, v: ves[i % 9], f: R() * 9 }));
  // Neurona que recibe (postsináptica)
  const post = new THREE.CatmullRomCurve3([V3(7.3, 1.9, -.6), V3(6.6, .45, -.15), V3(6.52, -.93, -.05), V3(6.75, -2.15, -.2), V3(7.5, -3.3, -.7)]);
  const postM = organico(0x2f9c9a, { borde: 0xa8fff0, fb: .65, rug: .45, relieve: .09, escala: 6 });
  { const m = new THREE.Mesh(tuboVar(post, u => .2 + .33 * Math.exp(-((u - .5) ** 2) * 16) + .015 * ruido(u * 30), () => 0, 90, 28), postM); m.castShadow = m.receiveShadow = true; escena.add(m); }
  for (const [a, b] of [[.18, V3(8.1, .9, -.4)], [.8, V3(7.9, -1.9, -.3)]]) { const p = post.getPointAt(a), c = new THREE.CatmullRomCurve3([p, p.clone().lerp(b, .5).add(V3(0, .25, .1)), b]); escena.add(new THREE.Mesh(tuboVar(c, u => mez(.14, .025, u), () => 0, 20, 10), postM)); }
  const recM = new THREE.MeshStandardMaterial({ color: 0x3fe0b0, emissive: 0x3cffc8, emissiveIntensity: .25, roughness: .4 });
  const recep = instancias(unir([{ geo: new THREE.CapsuleGeometry(.022, .06, 3, 8), m: matriz(-.03, .03, 0, 0, 0, 1.25) }, { geo: new THREE.CapsuleGeometry(.022, .06, 3, 8), m: matriz(-.03, -.03, 0, 0, 0, 1.9) }]), recM, 21, i => { const y = BOT.y + (Math.floor(i / 3) - 3) * .145 + (i % 3 - 1) * .035, z = (i % 3 - 1) * .19 - .05, u = .5 - (y - BOT.y) / 5, p = post.getPointAt(lim(u, 0, 1)), r = .2 + .33 * Math.exp(-((u - .5) ** 2) * 16); return matriz(p.x - Math.sqrt(Math.max(.02, r * r - (z - p.z) ** 2)) - .0, y, z); }); recep.frustumCulled = false; escena.add(recep);

  // ——— Soma translúcido con núcleo ———
  const CONO = V3(-3.62, .7, .02);
  const somaF = (x, y, z) => { let d = elip(x, y, z, SOMA.x, SOMA.y, 0, .82, .76, .68); for (const p of PRIM) d = smin(d, caps(x, y, z, [SOMA.x, SOMA.y, 0], [SOMA.x + p.d.x * 1.05, SOMA.y + p.d.y * 1.05, p.d.z * 1.05], .38, .17), .3); d = smin(d, caps(x, y, z, [SOMA.x, SOMA.y, 0], [CONO.x + .14, CONO.y - .07, CONO.z], .5, .2), .34); return d + .035 * fbm(x * 3.1, y * 3.1, z * 3.1, 3); };
  const gSoma = conS(mallaSDF(somaF, [-5.75, -.35, -1.05], [-3.2, 2.3, 1.05], .048), 0);
  const somaM = conductor(organico(0x9a5fc4, { borde: 0xb8e4ff, fb: .95, rug: .3, opaco: .7, relieve: .07, escala: 7, brillo: .02 }), { fuerza: .55 });
  const mSoma = new THREE.Mesh(gSoma, somaM); mSoma.castShadow = mSoma.receiveShadow = true; escena.add(mSoma);
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(.33, 8), organico(0x3a55c8, { borde: 0x9fc0ff, fb: .7, relieve: .35, escala: 11, brillo: .12 })); nucleo.position.copy(SOMA).add(V3(-.08, .03, 0)); escena.add(nucleo);
  const nucleolo = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 5), organico(0xff7ab8, { brillo: .5 })); nucleolo.position.copy(nucleo.position).add(V3(.1, .06, .3)); escena.add(nucleolo);
  const orga = instancias(new THREE.CapsuleGeometry(.033, .11, 4, 8), organico(0xff8a50, { borde: 0xffd0a0, fb: .6, brillo: .1 }), 46, () => { let x, y, z, r; do { x = (R() - .5) * 1.4; y = (R() - .5) * 1.3; z = (R() - .5) * 1.1; r = Math.hypot(x, y, z); } while (r < .42 || r > .66); return matriz(SOMA.x + x, SOMA.y + y, z, R() * 3, R() * 3, R() * 3); }); escena.add(orga);

  // ——— Tejido de fondo: otras neuronas y células gliales ———
  {
    const trozos = [], B = azar(7); const gr = (p, d, l, r, n) => { const q = p.clone().addScaledVector(d, l), m = p.clone().lerp(q, .5).add(V3(B() - .5, B() - .5, B() - .5).multiplyScalar(l * .4)); trozos.push(tuboVar(new THREE.CatmullRomCurve3([p, m, q]), u => mez(r, n ? r * .55 : .01, u), () => 0, 8, 6)); if (n) for (let k = 0; k < 2; k++) gr(q, d.clone().add(V3(B() - .5, B() - .5, B() - .5).multiplyScalar(1.6)).normalize(), l * .75, r * .55, n - 1); };
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + B(); gr(V3(0, 0, 0), V3(Math.cos(a), Math.sin(a), B() - .5).normalize(), .9, .14, 2); }
    trozos.push(conS(new THREE.SphereGeometry(.36, 16, 12), 0)); const g = juntar(trozos);
    const bg = instancias(g, new THREE.MeshStandardMaterial({ color: 0x4c3f96, emissive: 0x17145a, roughness: .7 }), 22, i => { const a = i * 2.39996, r = 4 + 11 * Math.sqrt((i + .5) / 22); return matriz(Math.cos(a) * r * 1.35, Math.sin(a) * r * .75, -7 - B() * 9, B() * 3, B() * 3, B() * 6, .7 + B() * .7); }, { sombra: false, recibe: false }); escena.add(bg);
    const ax = []; for (let i = 0; i < 9; i++) { const y = (B() - .5) * 13, z = -5 - B() * 8, p = [-16, -8, 0, 8, 16].map((x, k) => V3(x, y + Math.sin(k * 1.7 + i) * 1.6 + k * (B() - .5), z + B())); ax.push(tuboVar(new THREE.CatmullRomCurve3(p), () => .045, () => 0, 60, 5)); }
    escena.add(new THREE.Mesh(juntar(ax), new THREE.MeshStandardMaterial({ color: 0x24507c, emissive: 0x071a36, roughness: .7 })));
  }
  const motas = polvo(520, [22, 12, 9], 0x9fd0ff, .028, .45); motas.position.y = -6; escena.add(motas);

  // ——— Iones que cruzan la membrana donde pasa el impulso ———
  const NI = 260, iones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.036, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), NI); iones.frustumCulled = false; escena.add(iones);
  const ion = Array.from({ length: NI }, () => ({ vida: 0, p: V3(0, 0, 0), d: V3(0, 0, 0), k: 0 })); let sigIon = 0; { const c = new THREE.Color(); for (let i = 0; i < NI; i++) { iones.setMatrixAt(i, matriz(0, -999, 0)); iones.setColorAt(i, i % 3 === 2 ? c.setRGB(1.1, .45, 2) : c.setRGB(2.2, 1.25, .25)); } }
  const nuevosIones = (s, cuantos) => { const c = enEje(s), t = eje.getTangentAt(lim(s / LA, 0, 1)); for (let j = 0; j < cuantos; j++) { const q = ion[sigIon]; q.k = sigIon % 3 === 2 ? 1 : -1; sigIon = (sigIon + 1) % NI; q.d.set(R() - .5, R() - .5, R() - .5).cross(t).normalize(); q.p.copy(c).addScaledVector(t, (R() - .5) * .18); q.vida = 1; } };

  // ——— Estado ———
  const val = { estimulo: 10, mielina: true, lento: .5 };
  const UMBRAL = umbral(), hh = reposo(); let tMs = 0, sobra = 0, pulsoIni = -99, pulsoAmp = 0, evaluando = false, total = 0, subumbral = false, llego = false, liberar = -1, mu = 1, glia = 0;
  const impulsos = [], entradas = []; let traza = [[0, -65]], previa = [], tTraza = 0, avisado = false, VV = -65;
  const cruce = () => mez(1.25, 4.2, val.lento) * (val.mielina ? 1 : 4); // s en pantalla para recorrer el axón
  const ritmo = () => 16 * Math.pow(.09, val.lento); // ms simulados por segundo
  const disparar = () => {
    entradas.push({ u: 0 }); pulsoIni = tMs + .15; pulsoAmp = val.estimulo; evaluando = true; subumbral = false; llego = false;
    previa = traza.length > 20 ? traza : previa; traza = [[0, hh.V]]; tTraza = tMs; audio.efecto('toque');
    if (!avisado) { avisado = true; avisar('Vista didáctica: el tiempo va en cámara muy lenta, y la diferencia de velocidad entre axón con y sin mielina está reducida (en la realidad es de unas 60 veces).', 8); }
  };
  const avanzarHH = ms => {
    sobra += ms; while (sobra >= DT) {
      sobra -= DT; const antes = hh.V, I = tMs >= pulsoIni && tMs < pulsoIni + PULSO ? pulsoAmp : 0; paso(hh, I, DT); tMs += DT;
      if (antes < 0 && hh.V >= 0) { total++; evaluando = false; subumbral = false; impulsos.push({ s: 0, nodo: -1 }); audio.efecto('chispa'); if (impulsos.length > 6) impulsos.shift(); }
      if (evaluando && tMs > pulsoIni + 7) { evaluando = false; subumbral = true; audio.efecto('error'); avisar(`No llegó al umbral: el potencial subió un poco y volvió al reposo. Ley del todo o nada (umbral ≈ ${fmt(UMBRAL, 1)} µA/cm²).`, 5); }
      const u = tMs - tTraza; if (u <= 25 && u - traza[traza.length - 1][0] >= .1) traza.push([u, hh.V]);
    }
    VV = hh.V;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V3(1, 1, 1), p = V3(0, 0, 0), nulo = matriz(0, -999, 0);

  const camaras = {
    inicio: { get pos() { const k = esc.w < esc.h ? 1.32 : 1; return [.35 + .55 * k, -.25 + 1.45 * k, 13.4 * k]; }, mira: [.35, -.25, 0], fov: 43, ampMax: 2 },
    dendritas: { pos: [-6.3, 2.2, 6.4], mira: [-5.3, 1.25, 0], fov: 40 },
    soma: { pos: [-3.5, 1.7, 4.3], mira: [-4.25, .9, 0], fov: 40 },
    axon: { pos: [.4, .5, 4.6], mira: [.1, -.28, 0], fov: 42 },
    sinapsis: { pos: [4.9, -.55, 3.9], mira: [5.48, -.93, 0], fov: 40 }
  };
  const lect = () => subumbral ? 'No disparó (bajo el umbral)' : evaluando ? 'Estimulando…' : total ? (llego ? 'Llegó a la sinapsis' : 'Impulso en camino') : 'En reposo';

  return {
    ambiente: 'electrico', valores: val, camaras,
    puntos: [{ id: 'dendritas', n: 'Dendritas', p: [-5.75, 2.3, .2], cam: 'dendritas' }, { id: 'soma', n: 'Soma (cuerpo)', p: [-4.3, 1.55, .6], cam: 'soma' }, { id: 'axon', n: 'Axón', p: [-2.2, .02, .3], cam: 'axon' }, { id: 'mielina', n: 'Mielina y nódulos', p: () => enEje((vainas[3][0] + vainas[3][1]) / 2).add(V3(0, .33, .1)).toArray(), cam: 'axon' }, { id: 'sinapsis', n: 'Sinapsis', p: [5.85, -.3, .2], cam: 'sinapsis' }],
    controles: [{ id: 'estimulo', t: 'r', n: 'Fuerza del estímulo', min: 0, max: 20, paso: .5, u: 'µA/cm²', d: 1 }, { id: 'mielina', t: 's', n: 'Axón con mielina' }, { id: 'disparar', t: 'b', n: 'Disparar (pulso de 1 ms)', pri: true }, { id: 'lento', t: 'r', n: 'Cámara lenta', min: 0, max: 1, paso: .05, pct: 1 }],
    poner(k, v) {
      if (k === 'disparar') { disparar(); return; }
      val[k] = v; if (k === 'mielina') { impulsos.length = 0; llego = false; audio.efecto('clic'); }
    },
    estado: () => ({ ...val, V: VV, disparos: total, frecuencia: frecuencia(val.estimulo), velocidad: velocidad(val.mielina), tiempo: tiempo(val.mielina), llego, subumbral }),
    lecturas: () => [['Potencial de membrana', fmt(VV, 0) + ' mV'], ['Neurona', lect()], ['Impulsos disparados', String(total)], ['Con estímulo sostenido', frecuencia(val.estimulo) ? '≈ ' + fmt(frecuencia(val.estimulo), 0) + ' Hz' : 'no dispara en serie'], ['Velocidad típica', '≈ ' + velocidad(val.mielina) + ' m/s'], ['Tiempo para 1 m', '≈ ' + fmt(tiempo(val.mielina), val.mielina ? 1 : 0) + ' ms']],
    grafica: {
      titulo: 'Potencial V(t) del último pulso', leyenda: [['Este pulso', '#ffd86b'], ['Anterior', '#6a78b0']],
      dibujar(g, w, h) {
        const X = t => 34 + t / 25 * (w - 42), Y = v => 8 + (50 - v) / 140 * (h - 26); g.clearRect(0, 0, w, h); g.font = '10px Figtree, sans-serif'; g.lineWidth = 1;
        for (const v of [40, 0, -65]) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(34, Y(v)); g.lineTo(w - 8, Y(v)); g.stroke(); g.fillStyle = '#aab4d8'; g.textAlign = 'right'; g.fillText(v > 0 ? '+' + v : String(v).replace('-', '−'), 30, Y(v) + 3); }
        g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,120,150,.7)'; g.beginPath(); g.moveTo(34, Y(-55)); g.lineTo(w - 8, Y(-55)); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff9ab4'; g.textAlign = 'left'; g.fillText('umbral ≈ −55 mV', w - 100, Y(-55) - 3);
        const linea = (l, c, a) => { g.strokeStyle = c; g.lineWidth = a; g.beginPath(); l.forEach(([t, v], i) => i ? g.lineTo(X(t), Y(v)) : g.moveTo(X(t), Y(v))); g.stroke(); };
        linea(previa, '#6a78b0', 1.2); linea(traza, '#ffd86b', 2.2); g.fillStyle = '#aab4d8'; g.textAlign = 'center'; for (const t of [0, 5, 10, 15, 20]) g.fillText(t + (t ? '' : ' ms'), X(t) + (t ? 0 : 8), h - 5);
      }
    },
    tocar(ray) {
      const l = [[mSoma, 'soma'], [mDend, 'dendritas'], [mVaina, 'mielina'], [mAxon, 'axon'], [mBot, 'sinapsis'], [vesM, 'sinapsis'], [recep, 'sinapsis']]; let m, dm = 1e9;
      for (const [o, id] of l) { if (!o.visible) continue; const h = ray.intersectObject(o)[0]; if (h && h.distance < dm) { dm = h.distance; m = id; } }
      if (m) audio.efecto('burbuja'); return m;
    },
    tick(dt, t) {
      avanzarHH(dt * ritmo());
      mu += ((val.mielina ? 1 : 0) - mu) * (1 - Math.exp(-dt * 4)); U.uMu.value = mu; mVaina.visible = mu > .03; schw.visible = mu > .6;
      // Entradas en las dendritas (viajan hacia el soma)
      const P = U.uP.value, A = U.uI.value; A.fill(0); let k = 0;
      for (let i = entradas.length - 1; i >= 0; i--) { const e = entradas[i]; e.u += dt / .75; if (e.u > 1) { entradas.splice(i, 1); continue; } if (k < 2) { P[k] = -mez(3.6, .2, e.u * e.u); A[k] = .12 + pulsoAmp / 20 * .45; k++; } }
      // Impulsos por el axón: saltan de nódulo en nódulo si hay mielina
      const vel = LA / cruce(), LF = LA + lenBot + .4;
      for (let i = impulsos.length - 1; i >= 0; i--) {
        const q = impulsos[i]; q.s += vel * dt; let s = q.s;
        if (val.mielina) {
          let n = 0; while (n < nodos.length - 1 && nodos[n + 1] <= q.s) n++;
          if (q.s < LA - .1 && n < nodos.length - 1) { const a = nodos[n], b = nodos[n + 1], f = lim((q.s - a) / (b - a), 0, 1); s = mez(a, b, suave(.62, 1, f)); if (n !== q.nodo) { q.nodo = n; anillos[n].luz = 1; audio.efecto('toque'); } nuevosIones(a, f < .5 ? 3 : 0); }
        } else if (s < LA) { nuevosIones(s, 3); }
        if (q.s >= LF - .1 && !q.llego) { q.llego = true; llego = true; liberar = 0; audio.efecto('enlace'); }
        if (q.s > LF + .5) { impulsos.splice(i, 1); continue; }
        if (k < 8) { P[k] = s; A[k] = 1; k++; }
      }
      glia = lim((VV + 62) / 80, 0, 1); U.uSoma.value = glia * 1.3;
      for (const a of anillos) { a.luz *= Math.exp(-dt * (2.2 + 2 * (1 - val.lento))); a.m.emissiveIntensity = .12 + a.luz * 5; a.g.visible = mu > .5; a.g.scale.setScalar(1 + a.luz * .35); }
      // Iones: Na⁺ entra (naranja), K⁺ sale (morado)
      ion.forEach((q, i) => { if (q.vida <= 0) return iones.setMatrixAt(i, nulo); q.vida -= dt * 1.7; const f = 1 - q.vida, r = q.k < 0 ? mez(.5, .08, f) : mez(.14, .55, f); iones.setMatrixAt(i, q.vida > 0 ? M.compose(p.copy(q.p).addScaledVector(q.d, r), Q, S.setScalar(Math.min(1, q.vida * 2.5))) : nulo); }); iones.instanceMatrix.needsUpdate = true;
      // Sinapsis: vesículas, fusión y neurotransmisor
      if (liberar >= 0) { liberar += dt; if (liberar > 4) liberar = -1; }
      const l = liberar;
      ves.forEach((v, i) => {
        let x = v.p.x + Math.sin(t * .9 + v.fase) * .012, y = v.p.y + Math.cos(t * .7 + v.fase) * .014, e = 1;
        if (l >= 0 && v.f) { const acerca = suave(0, .45, l), funde = suave(.45, .85, l), vuelve = suave(2.4, 3.6, l); x = mez(x, 5.5, acerca * (1 - vuelve)); e = Math.max(1 - funde, vuelve); }
        vesM.setMatrixAt(i, M.compose(p.set(x, y, v.p.z), Q, S.setScalar(e)));
        for (let j = 0; j < 6; j++) { const a = j * 1.047 + t * .6 + v.fase; grano.setMatrixAt(i * 6 + j, M.compose(p.set(x + Math.cos(a) * .033 * e, y + Math.sin(a * 1.3) * .033 * e, v.p.z + Math.sin(a) * .033 * e), Q, S.setScalar(e))); }
      });
      vesM.instanceMatrix.needsUpdate = grano.instanceMatrix.needsUpdate = true;
      let unido = 0;
      ntd.forEach((n, i) => {
        const sale = l - .5 - n.r * .7; if (l < 0 || sale < 0) return nt.setMatrixAt(i, nulo);
        const va = suave(0, .9, sale), recapta = suave(1.6, 2.5, sale), e = 1 - suave(2.2, 2.6, sale); if (va > .9 && recapta < .3) unido++;
        const x = mez(5.53, 5.98, va) - recapta * .42, y = mez(n.v.p.y, n.y, Math.sqrt(va)) + Math.sin(sale * 9 + n.f) * .035 * (1 - va) + recapta * n.dy, z = mez(n.v.p.z, n.z, va);
        nt.setMatrixAt(i, M.compose(p.set(x, y, z), Q, S.setScalar(e)));
      });
      nt.instanceMatrix.needsUpdate = true; recM.emissiveIntensity = .25 + Math.min(1, unido / 60) * 2.6; postM.emissive.setHex(0x2f9c9a); postM.emissiveIntensity = .02 + Math.min(1, unido / 70) * .35;
      motas.userData.u.t.value = t; nucleo.rotation.y = t * .1;
    }
  };
}
