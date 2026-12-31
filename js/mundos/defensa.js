// Defensa del cuerpo: un tejido junto a un capilar abierto. Bacterias, macrófago ameboide, linfocitos y anticuerpos.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, fmt, suave, organico, unir, instancias, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { PAR, crearDefensa, infectar, vacunar, pasoDefensa, sintomas, curado } from '../modelos/defensa.js';

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(41), Y = V(0, 1, 0), X = V(1, 0, 0);
  escena.background = C(0x1a070c); escena.fog = new THREE.FogExp2(0x2a0d14, .026); escena.add(fondo(0x14050a, 0x55202a, 0x2a1a48, .85));
  escena.environment = esc.entorno({ arriba: 0xd8a8a0, abajo: 0x2a0c14, luces: [[6, 8, 9, 7, 5, 0xfff0e4, 16], [-10, 2, 3, 3, 9, 0x7ab8ff, 8], [5, -7, -5, 9, 3, 0xff7a50, 5]], fuerza: .5 }); escena.environmentIntensity = .8;
  const L = new THREE.DirectionalLight(0xffeede, 3); L.position.set(5, 9, 11); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 2, far: 34 }); L.shadow.bias = -.0008; L.shadow.normalBias = .04;
  const contra = new THREE.DirectionalLight(0x6ab4ff, 1.5); contra.position.set(-7, 3, -5); escena.add(L, contra, new THREE.HemisphereLight(0xffd8d0, 0x2a0a18, .4));
  esc.bloom.strength = .36; esc.fin.uniforms.uVin.value = .75; esc.dof.uniforms.uAp.value = .32;
  const uT = { value: 0 }, M = matriz(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = V(), b = V(), c3 = V(), esc3 = V(), EU = new THREE.Euler();

  // ——— Tejido: suelo celular, fibras de colágeno y fibroblastos ———
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(56, 36, 300, 190).rotateX(-Math.PI / 2), organico(0x9c4652, { borde: 0xffa890, fb: .22, rug: .55, capa: .4, relieve: .1, escala: 2.4 }));
  { const p = suelo.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), cx = Math.floor(x / 1.7 + ruido(z) * .5), cz = Math.floor(z / 1.7), lx = x / 1.7 + ruido(z) * .5 - cx - .5, lz = z / 1.7 - cz - .5; p.setY(i, Math.max(0, .55 - (lx * lx + lz * lz) * 1.6) + fbm(x * .3, 0, z * .3, 3) * 1.4); } suelo.geometry.computeVertexNormals(); }
  suelo.position.set(0, -5.3, 0); suelo.receiveShadow = true; escena.add(suelo);
  const fibraM = organico(0x8a5458, { borde: 0xd09088, fb: .3, rug: .65, capa: .2, relieve: .02, escala: 8 });
  for (let i = 0; i < 44; i++) { const z = -4.5 - R() * 7, y = -4 + R() * 9, x = -14 + R() * 20, l = 6 + R() * 9, p = [], ang = (R() - .5) * 1.2; for (let k = 0; k < 6; k++) p.push(V(x + k / 5 * l * Math.cos(ang), y + k / 5 * l * Math.sin(ang) + Math.sin(k * 1.7 + i) * .35, z + Math.sin(k + i) * .4)); escena.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, .025 + R() * .06, 6), fibraM)); }
  const fibroG = mallaSDF((x, y, z) => { let d = elip(x, y, z, 0, 0, 0, .9, .4, .4); for (const [ex, ey, ez] of [[2.4, .5, 0], [-2.3, -.3, .2], [.6, 1.2, -.3], [-.5, -1.1, 0]]) d = smin(d, caps(x, y, z, [0, 0, 0], [ex, ey, ez], .24, .03), .4); return d + ruido(x * 4, y * 4, z * 4) * .03; }, [-2.6, -1.3, -.6], [2.7, 1.4, .6], .08);
  const fibro = instancias(fibroG, organico(0xc07888, { borde: 0xffc0c8, fb: .45 }), 7, i => matriz([-8, 7, -4, 3.5, 10, -11, 0][i], [-2, -2.6, 3.8, -3, 1, 2.4, -3.3][i], -4.5 - R() * 3, R(), R() * .6, (R() - .5) * 1.4, .8 + R() * .5)); escena.add(fibro);

  // ——— Capilar abierto con glóbulos rojos ———
  const vaso = new THREE.Group(), ejeV = new THREE.CatmullRomCurve3([V(-15, 1.6, -3.4), V(-7, 3.1, -2.9), V(0, 3.45, -3.0), V(7, 2.7, -3.1), V(15, 3.6, -3.8)]); escena.add(vaso);
  const tuboAbierto = (r, mat, a0, a1, ondas) => { const S = 160, N = 36, pos = [], idx = [], p = V(); for (let i = 0; i <= S; i++) { ejeV.getPointAt(i / S, p); const tg = ejeV.getTangentAt(i / S), n = a.crossVectors(tg, V(0, 0, 1)).normalize().clone(), bn = V().crossVectors(n, tg); for (let j = 0; j <= N; j++) { const t = a0 + (a1 - a0) * j / N, rr = r * (1 + ruido(i * .12, j * .25, r) * ondas); pos.push(p.x + (n.x * Math.sin(t) + bn.x * Math.cos(t)) * rr, p.y + (n.y * Math.sin(t) + bn.y * Math.cos(t)) * rr, p.z + (n.z * Math.sin(t) + bn.z * Math.cos(t)) * rr); } } for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; };
  // bn apunta hacia la cámara (+z); la pared se abre en un arco centrado en él
  vaso.add(tuboAbierto(1.55, organico(0xd4707a, { borde: 0xffb8a8, fb: .4, lado: THREE.DoubleSide, relieve: .06, escala: 3 }), 1.0, Math.PI * 2 - 1.0, .05), tuboAbierto(1.4, organico(0x7a1c2a, { borde: 0xd05050, fb: .3, lado: THREE.DoubleSide, relieve: .08, escala: 2, rug: .6 }), 1.02, Math.PI * 2 - 1.02, .08));
  const labio = organico(0xe89a9a, { borde: 0xffe0d0, fb: .5 }); for (const t of [1.0, -1.0]) { const p = []; for (let i = 0; i <= 40; i++) { const u = i / 40, tg = ejeV.getTangentAt(u), n = V().crossVectors(tg, V(0, 0, 1)).normalize(), bn = V().crossVectors(n, tg); p.push(ejeV.getPointAt(u).addScaledVector(n, Math.sin(t) * 1.48).addScaledVector(bn, Math.cos(t) * 1.48)); } vaso.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 160, .13, 10), labio)); }
  const rbcG = new THREE.SphereGeometry(.44, 28, 20); { const p = rbcG.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)) / .44; p.setY(i, p.getY(i) * (.22 + .34 * r * r)); } rbcG.computeVertexNormals(); }
  const NR = 90, rbc = new THREE.InstancedMesh(rbcG, organico(0xc81e22, { borde: 0xff7a60, fb: .4, rug: .3 }), NR); rbc.frustumCulled = false; rbc.castShadow = true; vaso.add(rbc);
  const rb = Array.from({ length: NR }, () => ({ u: R(), a: R() * 6.28, r: Math.sqrt(R()) * .95, v: .6 + R() * .5, g: R() * 6 }));

  // ——— Bacterias: bacilos con flagelos ———
  const NB = 90, baciloG = new THREE.CapsuleGeometry(.14, .36, 10, 22).rotateZ(Math.PI / 2); { const p = baciloG.attributes.position; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const k = 1 + ruido(a.x * 14, a.y * 14, a.z * 14) * .09; p.setXYZ(i, a.x * k, a.y * k, a.z * k); } baciloG.computeVertexNormals(); }
  const bacM = organico(0x86c232, { borde: 0xecff8a, fb: .75, relieve: .05, escala: 18, brillo: .08 }), bac = new THREE.InstancedMesh(baciloG, bacM, NB + 12); bac.frustumCulled = false; bac.castShadow = true; escena.add(bac);
  const flagG = (() => { const l = []; for (const [dy, dz] of [[.05, 0], [-.05, .04], [0, -.06]]) { const p = []; for (let i = 0; i <= 8; i++) p.push(V(-.3 - i * .085, dy * (1 + i * .5), dz * (1 + i * .5))); l.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, .009, 4) }); } return unir(l); })();
  const flagM = organico(0xc8e070, { borde: 0xffffc0, fb: .6, brillo: .15 }); { const base = flagM.onBeforeCompile; flagM.onBeforeCompile = s => { base(s); s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fz=max(0.,-.3-position.x);transformed.y+=sin(position.x*14.+uT*13.+instanceMatrix[3].x*7.)*fz*.2;transformed.z+=cos(position.x*14.+uT*13.+instanceMatrix[3].y*7.)*fz*.14;'); }; flagM.customProgramCacheKey = () => 'flag'; }
  const flag = new THREE.InstancedMesh(flagG, flagM, NB + 12); flag.frustumCulled = false; escena.add(flag);
  const nuevoB = (i, deEntrada) => ({ p: deEntrada ? V(-8.5 + R() * 8, -.9 + (R() - .5) * 3.6, (R() - .5) * 2.6) : V((R() - .5) * 12, -.8 + (R() - .5) * 3.8, (R() - .5) * 3), v: V(R() - .2, R() - .5, (R() - .5) * .5).normalize(), e: 0, f: R() * 6.3, vivo: false, muerto: 0 });
  const bs = Array.from({ length: NB }, (_, i) => nuevoB(i, false));
  const comidas = Array.from({ length: 12 }, () => ({ t: 9, mac: 0, o: V(), f: R() * 6 }));

  // ——— Macrófagos ameboides ———
  const RM = 1.15;
  function ameba(radio, color) {
    const u = { uT, uP: { value: [V(1, 0, 0), V(-1, .2, 0), V(0, -1, .3)] }, uK: { value: V(.3, .15, .15) }, uR: { value: radio } };
    const m = organico(color, { borde: 0xfff0d8, fb: .85, opaco: .46, rug: .25, capa: 1 }), base = m.onBeforeCompile;
    m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT,uR;uniform vec3 uP[3],uK;${GLSL_RUIDO}
      vec3 amb(vec3 d){float r=1.+(vnoise(d*2.3+vec3(uT*.35,0.,uT*.2))-.5)*.42+(vnoise(d*6.+vec3(0.,uT*.6,0.))-.5)*.12;r+=uK.x*pow(max(dot(d,uP[0]),0.),9.)+uK.y*pow(max(dot(d,uP[1]),0.),14.)+uK.z*pow(max(dot(d,uP[2]),0.),18.);return d*r*uR;}`)
      .replace('#include <beginnormal_vertex>', 'vec3 dd=normalize(position);vec3 t1=normalize(cross(dd,vec3(.31,.83,.46)));vec3 t2=cross(dd,t1);vec3 pa=amb(dd),pb=amb(normalize(dd+t1*.05)),pc=amb(normalize(dd+t2*.05));vec3 objectNormal=normalize(cross(pb-pa,pc-pa));')
      .replace('#include <begin_vertex>', 'vec3 transformed=amb(normalize(position));vObj=transformed;').replace('vObj=position;', ''); };
    m.customProgramCacheKey = () => 'ameba'; const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radio, 34), m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, u };
  }
  const nucM = organico(0x6a3a9a, { borde: 0xc8a0ff, fb: .7, relieve: .08, escala: 6 }), vacM = organico(0xffd8b0, { borde: 0xffffff, fb: 1, opaco: .2 });
  const nucRinon = mallaSDF((x, y, z) => smax(elip(x, y, z, 0, 0, 0, .56, .36, .34), -elip(x, y, z, 0, .42, 0, .3, .28, .5), .15), [-.65, -.45, -.42], [.65, .45, .42], .04);
  const macs = [[-3.3, -.7, .6], [2.0, -2.3, -.8]].map((p, i) => {
    const g = new THREE.Group(), am = ameba(RM * (i ? .8 : 1), 0xf0b090); g.add(am.mesh);
    const n = new THREE.Mesh(nucRinon, nucM); n.position.set(-.3, -.15, 0); n.rotation.z = .5 + i; g.add(n);
    for (let k = 0; k < 16; k++) { const v = new THREE.Mesh(new THREE.SphereGeometry(.07 + R() * .11, 16, 12), vacM); a.set(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.35 + R() * .45); v.position.copy(a); v.renderOrder = 3; g.add(v); }
    const gran = instancias(new THREE.IcosahedronGeometry(.028, 0), organico(0xffc070, { borde: 0xffffff, fb: .5, brillo: .2 }), 110, () => { a.set(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.2 + R() * .65); return matriz(a.x, a.y, a.z); }, { sombra: false }); g.add(gran);
    g.scale.setScalar(i ? .85 : 1); g.position.set(...p); escena.add(g); return { g, am, casa: V(...p), meta: -1, come: 0 };
  });

  // ——— Linfocitos ———
  const membB = organico(0x5a8ae8, { borde: 0xc8e4ff, fb: .9, opaco: .42, rug: .28, capa: 1 }), membT = organico(0x34b8a0, { borde: 0xc8fff0, fb: .9, opaco: .44, rug: .28, capa: 1 });
  const nucB = organico(0x39308a, { borde: 0x9a90ff, fb: .7, relieve: .1, escala: 9 }), nucT = organico(0x14605a, { borde: 0x70e8d0, fb: .7, relieve: .1, escala: 9 });
  const erM = organico(0xff9ac0, { borde: 0xffe0ee, fb: .6, brillo: .18 });
  const esferaRugosa = (r, k) => { const g = new THREE.SphereGeometry(r, 96, 72), p = g.attributes.position; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const s = 1 + fbm(a.x * 6, a.y * 6, a.z * 6, 3) * k; p.setXYZ(i, a.x * s, a.y * s, a.z * s); } g.computeVertexNormals(); return g; };
  // anticuerpo en Y: tallo y dos brazos (cadenas pesadas), cadenas ligeras y puntas que reconocen
  const cil = (p0, p1, r, color) => { const d = V(...p1).sub(V(...p0)), l = d.length(); q.setFromUnitVectors(Y, d.normalize()); return { geo: new THREE.CapsuleGeometry(r, l, 4, 10), m: new THREE.Matrix4().compose(V(...p0).add(V(...p1)).multiplyScalar(.5), q, V(1, 1, 1)), color }; };
  const ygeo = unir([cil([-.022, -.17, 0], [-.018, -.01, 0], .024, 0x8a5ae0), cil([.022, -.17, 0], [.018, -.01, 0], .024, 0x8a5ae0), cil([-.018, -.01, 0], [-.11, .11, 0], .022, 0x8a5ae0), cil([.018, -.01, 0], [.11, .11, 0], .022, 0x8a5ae0), cil([-.06, -.005, 0], [-.14, .1, 0], .018, 0x6ac8ff), cil([.06, -.005, 0], [.14, .1, 0], .018, 0x6ac8ff), cil([-.118, .12, 0], [-.15, .155, 0], .026, 0xfff080), cil([.118, .12, 0], [.15, .155, 0], .026, 0xfff080)]);
  const antiM = organico(0xffffff, { vc: true, borde: 0xd0c0ff, fb: .6, brillo: 0 }); antiM.emissive.set(0x50308a); antiM.emissiveIntensity = .5;
  const mkB = [[3.0, .15, .2], [4.9, -1.2, -.6], [3.2, -2.05, .7], [5.2, .7, -.9]].map((p, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(esferaRugosa(.62, .07), membB); m.renderOrder = 4; const n = new THREE.Mesh(esferaRugosa(.41, .12), nucB); g.add(n, m);
    const er = new THREE.Group(); for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.34 + (k % 3) * .075, .022, 8, 50, 3.6 - (k % 3) * .4), erM); t.rotation.set((k - 2.5) * .22, (k % 2) * .3, -.3 + (k % 3) * .25); t.position.x = .06; er.add(t); } g.add(er);
    const rec = new THREE.InstancedMesh(ygeo, antiM, 26); for (let k = 0; k < 26; k++) { const y = 1 - (k + .5) / 13, r = Math.sqrt(1 - y * y), f = k * 2.4; a.set(Math.cos(f) * r, y, Math.sin(f) * r); rec.setMatrixAt(k, M.compose(b.copy(a).multiplyScalar(.67), q.setFromUnitVectors(Y, a), esc3.setScalar(.55))); } g.add(rec);
    g.position.set(...p); escena.add(g); return { g, m, n, er, rec, casa: V(...p), act: 0 };
  });
  const protu = (() => { const l = []; for (let k = 0; k < 40; k++) { const y = 1 - (k + .5) / 20, r = Math.sqrt(1 - y * y), f = k * 2.4; a.set(Math.cos(f) * r, y, Math.sin(f) * r); q.setFromUnitVectors(Y, a); l.push({ geo: new THREE.CapsuleGeometry(.018, .09, 3, 6), m: new THREE.Matrix4().compose(a.clone().multiplyScalar(.49), q, V(1, 1, 1)) }); } return unir(l); })();
  const mkT = [[1.7, .9, -.4], [2.0, -.9, -1.1], [5.6, -2.3, .2]].map(p => { const g = new THREE.Group(), m = new THREE.Mesh(esferaRugosa(.46, .09), membT); m.renderOrder = 4; const n = new THREE.Mesh(esferaRugosa(.33, .1), nucT); g.add(n, m, new THREE.Mesh(protu, organico(0x60e0c0, { borde: 0xffffff, fb: .5 }))); g.position.set(...p); escena.add(g); return { g, m, casa: V(...p) }; });
  // células de memoria (con halo dorado)
  const memo = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(esferaRugosa(.27, .08), organico(0xffc850, { borde: 0xfff4c0, fb: 1, opaco: .5 })); m.renderOrder = 4; const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffc040, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(1.2); g.add(new THREE.Mesh(esferaRugosa(.18, .08), nucB), m, h); g.userData.casa = V([1.3, 4.1, .2, 6.1, 2.6][i], [-2.7, 1.3, 1.45, -.6, 1.6][i], [.6, -.3, -.8, 0, -.5][i]); g.visible = false; escena.add(g); return g; });
  // anticuerpos libres y pegados, y fragmentos de vacuna
  const NA = 420, anti = new THREE.InstancedMesh(ygeo, antiM, NA); anti.frustumCulled = false; escena.add(anti);
  const an = Array.from({ length: NA }, (_, i) => ({ u: R(), v: .05 + R() * .07, o: i % 4, d: V(R() - .5, R() - .5, R() - .5).normalize(), r: 1.4 + R() * 6.5, f: R() * 6.3 }));
  const vacG = new THREE.OctahedronGeometry(.09), NV = 60, frag = new THREE.InstancedMesh(vacG, organico(0xbfe8ff, { borde: 0xffffff, fb: .8, brillo: .25 }), NV); frag.frustumCulled = false; escena.add(frag);
  // aguja
  const aguja = new THREE.Group(); { const metal = new THREE.MeshPhysicalMaterial({ color: 0xd8e2ea, metalness: 1, roughness: .18 }); aguja.add(new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, 6, 24, 1, true).translate(0, 3.45, 0), metal), new THREE.Mesh(new THREE.CylinderGeometry(.19, .02, .9, 24).translate(0, 0, 0), metal)); } aguja.visible = false; escena.add(aguja);

  // ——— Vista ampliada: un anticuerpo unido a los antígenos de una bacteria ———
  const lupa = new THREE.Group(); lupa.position.set(0, -30, 0); escena.add(lupa);
  const muro = new THREE.Mesh(esferaRugosa(4, .035), organico(0x6ea22a, { borde: 0xe0ff80, fb: .5, relieve: .18, escala: 3.5 })); muro.position.set(0, -4.9, -.5); muro.scale.set(1.7, 1, 1); lupa.add(muro);
  const epM = organico(0xff8a40, { borde: 0xffe0a0, fb: .7, brillo: .15 }), antigeno = [];
  for (let i = 0; i < 46; i++) { const x = (R() - .5) * 9, z = (R() - .5) * 4 - .3, y = -4.9 + 4 * Math.sqrt(Math.max(0, 1 - (x / 6.8) ** 2 - ((z + .5) / 4) ** 2)); antigeno.push([x, y, z]); }
  antigeno.push([-1.18, -.93, .2], [-.22, -.9, .2], [2.0, -1.02, -.5]);
  lupa.add(instancias(new THREE.ConeGeometry(.15, .34, 7), epM, antigeno.length, i => matriz(antigeno[i][0], antigeno[i][1] + .05, antigeno[i][2])));
  const grandes = new THREE.Group(); lupa.add(grandes);
  const cadena = (pts, r, color) => { const m = organico(color, { borde: 0xffffff, fb: .45, relieve: .06, escala: 9, brillo: .06 }), cu = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.Group(); for (let i = 0; i <= 34; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (.9 + R() * .25), 3), m); cu.getPoint(i / 34, s.position); s.position.x += (R() - .5) * r * .5; s.position.z += (R() - .5) * r * .5; s.castShadow = true; g.add(s); } return g; };
  const grandeY = () => { const g = new THREE.Group(); for (const s of [-1, 1]) g.add(cadena([[s * .09, -1.1, 0], [s * .11, -.1, 0], [s * .25, .2, 0], [s * .85, .9, 0]], .13, 0x8a5ae0), cadena([[s * .5, .18, .02], [s * 1.08, .88, .02]], .11, 0x4ab0f0), cadena([[s * .9, .98, 0], [s * 1.02, 1.14, 0]], .1, 0xffe060)); return g; };
  // los brazos tocan los antígenos: la Y va invertida, con las puntas hacia la bacteria
  const y1 = grandeY(); y1.rotation.z = Math.PI; y1.position.set(-.7, .24, .2); const y2 = grandeY(); y2.rotation.set(.2, .5, Math.PI - .45); y2.position.set(2.5, .02, -.6); const y3 = grandeY(); y3.rotation.set(0, -.3, .3); y3.position.set(-3, 1.5, -.3); y3.scale.setScalar(.8); grandes.add(y1, y2, y3);

  const lejos = new THREE.InstancedMesh(ygeo, antiM, 34); for (let i = 0; i < 34; i++) lejos.setMatrixAt(i, M.compose(a.set((R() - .5) * 16, (R() - .25) * 6, -3 - R() * 6), q.setFromEuler(EU.set(R() * 6, R() * 6, R() * 6)), esc3.setScalar(1.6))); lupa.add(lejos);
  const motas = polvo(320, [24, 12, 10], 0xffc8b0, .03, .4); motas.position.y = -6; escena.add(motas);

  // ——— Estado ———
  const val = { ritmo: 1 }; let s = crearDefensa(), hist = [], ultimoH = -9, vistoCura = false, avisoSint = 0, dicho = false, enCamara = 'inicio', tInfec = 9, tVac = 9, fiebre = 0;
  const anotar = () => { if (s.dia - ultimoH < .15) return; ultimoH = s.dia; hist.push([s.dia, s.P, s.A]); if (hist.length > 700) hist.shift(); };
  const primerAviso = () => { if (!dicho) { dicho = true; avisar('Células y bacterias muy ampliadas, y muchísimas menos que en la realidad. Aquí un día pasa en cerca de un segundo.', 7); } };
  const nBac = () => s.P ? lim(Math.round(4 + (Math.log10(s.P) - 2) * 20), 1, NB) : 0;
  const reiniciar = () => { s = crearDefensa(); hist = []; ultimoH = -9; vistoCura = false; bs.forEach(x => { x.vivo = false; x.muerto = 0; }); comidas.forEach(x => x.t = 9); tInfec = tVac = 9; };
  const pB = (i = 0) => (bs.find(x => x.vivo) ?? { p: V(-4.5, .7, .5) }).p;

  return {
    ambiente: 'corazon', valores: val,
    camaras: { inicio: { pos: [.7, 1.1, 13.6], mira: [.1, -.05, -.4], fov: 42, ampMax: 2.1 }, macrofago: { pos: [-2.4, .3, 6.6], mira: [-3.2, -.7, .4], fov: 40 }, linfocito: { pos: [3.1, .2, 7.2], mira: [3.5, -.6, 0], fov: 40 }, anticuerpo: { pos: [1.2, -28.6, 7.4], mira: [0, -30.2, 0], fov: 42 } },
    get puntos() {
      if (enCamara === 'anticuerpo') return [{ id: 'anticuerpo', n: 'Anticuerpo', p: [-.7, -29.1, .4], cam: 'anticuerpo' }, { id: 'patogeno', n: 'Bacteria', p: [1, -31.5, 2.6], cam: 'inicio' }];
      return [{ id: 'patogeno', n: 'Bacteria', p: () => { const p = pB(); return [p.x, p.y + .15, p.z]; }, cam: 'macrofago' }, { id: 'macrofago', n: 'Macrófago', p: () => { const p = macs[0].g.position; return [p.x, p.y + 1.1, p.z]; }, cam: 'macrofago' }, { id: 'linfocitoB', n: 'Linfocito B', p: [3.0, .85, .4], cam: 'linfocito' }, { id: 'linfocitoT', n: 'Linfocito T', p: () => { const p = mkT[0].g.position; return [p.x, p.y + .5, p.z]; }, cam: 'linfocito' }, { id: 'anticuerpo', n: 'Anticuerpo', p: [4.6, -.35, .5], cam: 'anticuerpo' }];
    },
    controles: [{ id: 'infectar', t: 'b', n: 'Infectar con bacterias', pri: 1 }, { id: 'vacunar', t: 'b', n: 'Vacunar' }, { id: 'ritmo', t: 'r', n: 'Velocidad del tiempo', min: .2, max: 4, paso: .1, u: 'días/s', d: 1 }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(k, v) {
      if (k === 'ritmo') { val.ritmo = lim(+v || 1, .2, 4); return; }
      primerAviso();
      if (k === 'infectar') { const nueva = !s.P; infectar(s); vistoCura = false; tInfec = 0; ultimoH = -9; anotar(); if (nueva) { bs.forEach((x, i) => Object.assign(x, nuevoB(i, true))); } audio.efecto('error'); }
      else if (k === 'vacunar') { vacunar(s); tVac = 0; audio.efecto('gota'); avisar('La vacuna lleva antígenos que no se reproducen: enseñan a tus linfocitos sin enfermarte. Espera un par de semanas.', 6); }
      else if (k === 'reiniciar') { reiniciar(); audio.efecto('toque'); }
      return true;
    },
    estado: () => ({ ritmo: val.ritmo, dia: s.dia, patogeno: s.P, anticuerpos: s.A, memoria: s.M, sintomas: sintomas(s), infecciones: s.infecciones, vacunado: s.vacunado, pico: s.pico, picoAnterior: s.picoAnterior, curado: curado(s) }),
    lecturas() { const n = x => x >= 1e6 ? fmt(x / 1e6, 1) + ' millones' : x >= 1000 ? fmt(x / 1000, 1) + ' mil' : fmt(x, 0); return [['Día', fmt(s.dia, 1)], ['Bacterias por µL', n(s.P)], ['Anticuerpos (unidades)', fmt(s.A, 0)], ['Células de memoria', fmt(s.M, 0)], ['Síntomas', sintomas(s) ? 'Sí: fiebre y malestar' : 'No'], ['Estado', s.P ? (s.E > 2 ? 'Los linfocitos están respondiendo' : 'Actúa la defensa innata') : curado(s) ? 'Infección eliminada' : s.vacunado ? (s.M > 8 ? 'Vacunado: hay memoria' : 'Aprendiendo de la vacuna') : 'Sano, sin memoria']]; },
    grafica: {
      titulo: 'Bacterias y anticuerpos (escala logarítmica)', leyenda: [['Bacterias', '#b6e85a'], ['Anticuerpos', '#b69aff'], ['Síntomas', '#ff7a6a']],
      dibujar(g, w, h) {
        const max = Math.max(20, s.dia), min = Math.max(0, max - 100), X2 = d => 22 + (d - min) / (max - min) * (w - 26), Yl = (v, top) => h - 13 - lim(Math.log10(Math.max(v, 1)) / top, 0, 1) * (h - 18);
        g.font = '9px Figtree,sans-serif'; g.lineWidth = 1; g.strokeStyle = 'rgba(255,200,190,.16)'; g.fillStyle = 'rgba(255,225,215,.7)';
        for (let e = 0; e <= 8; e += 2) { const y = Yl(10 ** e, 8); g.beginPath(); g.moveTo(22, y); g.lineTo(w, y); g.stroke(); g.fillText(['1', '100', '10⁴', '10⁶', '10⁸'][e / 2], 2, y + 3); }
        const paso = max - min > 50 ? 20 : max - min > 25 ? 10 : 5; for (let d = Math.ceil(min / paso) * paso; d <= max; d += paso) g.fillText('día ' + d, X2(d) - 8, h - 2);
        g.strokeStyle = '#ff7a6a'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(22, Yl(PAR.sintomas, 8)); g.lineTo(w, Yl(PAR.sintomas, 8)); g.stroke(); g.setLineDash([]);
        for (const [i, c, top] of [[1, '#b6e85a', 8], [2, '#b69aff', 4]]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); let on = false; for (const p of hist) { if (p[0] < min) continue; on ? g.lineTo(X2(p[0]), Yl(p[i], top)) : g.moveTo(X2(p[0]), Yl(p[i], top)); on = true; } g.stroke(); }
        g.fillStyle = '#b69aff'; g.textAlign = 'right'; g.fillText('anticuerpos: 1 a 10⁴', w - 3, 9); g.textAlign = 'left';
      }
    },
    alIr(c) { enCamara = c; primerAviso(); if (c === 'anticuerpo' && s.A < 5) avisar('Todavía no hay anticuerpos: infecta o vacuna y espera unos días.', 5); },
    tocar(ray) {
      if (ray.ray.origin.y < -20) return ray.intersectObjects(grandes.children, true).length ? 'anticuerpo' : ray.intersectObject(muro).length ? 'patogeno' : undefined;
      const lista = [...macs.map(m => [m.am.mesh, 'macrofago', m.g.position, RM * .9]), ...mkB.map(m => [m.m, 'linfocitoB', m.g.position, .75]), ...mkT.map(m => [m.m, 'linfocitoT', m.g.position, .55]), ...bs.filter(x => x.vivo).map(x => [null, 'patogeno', x.p, .35])];
      let mejor, dm = 1e9; for (const [, id, p, r] of lista) if (ray.ray.distanceToPoint(p) < r) { const d = ray.ray.origin.distanceTo(p) - (id === 'patogeno' ? 1 : 0); if (d < dm) { dm = d; mejor = id; } }
      if (mejor) audio.efecto('burbuja'); return mejor;
    },
    sobre(ray) { return ray.ray.origin.y > -20 && [...macs.map(m => m.g), ...mkB.map(m => m.g), ...mkT.map(m => m.g)].some(g => ray.ray.distanceToPoint(g.position) < .7); },
    tick(dt, t) {
      uT.value = t; const d = dt * val.ritmo; const antes = s.P; pasoDefensa(s, d); anotar(); tInfec += dt; tVac += dt;
      if (antes && !s.P && s.infecciones && !vistoCura) { vistoCura = true; audio.efecto('logro'); avisar(s.infecciones > 1 || s.vacunado ? 'Infección eliminada. Gracias a la memoria, casi no hubo tiempo de enfermarte.' : 'Infección eliminada. Quedan células de memoria para la próxima vez.', 5); }
      if (sintomas(s) && avisoSint !== s.infecciones) { avisoSint = s.infecciones; avisar('Ya hay tantas bacterias que aparecen los síntomas: fiebre y malestar.', 4); }
      fiebre += ((sintomas(s) ? 1 : 0) - fiebre) * (1 - Math.exp(-dt * 1.5)); escena.fog.color.set(0x2a0d14).lerp(C_F, fiebre); esc.fin.uniforms.uTinte.value.set(1 + fiebre * .09, 1 - fiebre * .04, 1 - fiebre * .07);
      const enLupa = camara.position.y < -15; lupa.visible = camara.position.y < -6;
      // sangre
      rb.forEach((g, i) => { g.u = (g.u + dt * g.v * .045) % 1; const p = ejeV.getPointAt(g.u, a), ang = g.a + t * .1; b.set(p.x, p.y + Math.cos(ang) * g.r * .95, p.z + Math.sin(ang) * g.r * .9 - .1); rbc.setMatrixAt(i, M.compose(b, q.setFromEuler(EU.set(g.g + t * g.v, g.g * 2, g.g + t * .3)), esc3.setScalar(.85))); }); rbc.instanceMatrix.needsUpdate = true;
      // bacterias
      const n = nBac(); let vivas = 0; for (const x of bs) if (x.vivo) vivas++;
      for (const x of bs) { if (vivas < n && !x.vivo && x.muerto <= 0) { if (tInfec > 3) { const vv = bs.filter(y => y.vivo), o = vv[Math.floor(R() * vv.length)]; if (o) x.p.copy(o.p); else x.p.copy(nuevoB(0, false).p); x.e = 0; } x.vivo = true; vivas++; } else if (vivas > n && x.vivo && R() < dt * 5) { x.vivo = false; x.muerto = .8; vivas--; } }
      const movi = lim(1 - s.A / 250, .25, 1);
      bs.forEach((x, i) => {
        x.muerto -= dt; x.e = lim(x.e + (x.vivo ? dt * 2 : -dt * 2.5), 0, 1);
        x.v.x += (ruido(t * .9, x.f * 7) * 5 - x.p.x * .03 * Math.abs(x.p.x / 6) - (x.p.x < -7 ? -4 : 0)) * dt; x.v.y += (ruido(x.f * 7, t * .9) * 5 - (x.p.y > 1.0 ? (x.p.y - 1) * 4 : 0) - (x.p.y < -2.9 ? (x.p.y + 2.9) * 4 : 0)) * dt; x.v.z += (ruido(t * .4, x.f, 3) * 1.6 - x.p.z * .5) * dt; x.v.normalize();
        x.p.addScaledVector(x.v, dt * (.35 + (x.p.x < -6 ? 2 : 0)) * movi);
        q.setFromUnitVectors(X, x.v); q2.setFromAxisAngle(X, t * 2 + x.f); q.multiply(q2); const ta = x.e * (1 + .06 * Math.sin(t * 3 + x.f)); M.compose(x.p, q, esc3.setScalar(ta)); bac.setMatrixAt(i, M); flag.setMatrixAt(i, M);
      });
      // macrófagos: buscan, se estiran y engullen
      macs.forEach((m, mi) => {
        m.come = Math.max(0, m.come - dt); let obj = null, dm = 1e9;
        for (const x of bs) if (x.vivo && x.e > .7) { const di = x.p.distanceTo(m.g.position) + x.p.distanceTo(m.casa) * .5; if (di < dm) { dm = di; obj = x; } }
        const destino = obj ? c3.copy(obj.p) : c3.copy(m.casa).add(a.set(Math.sin(t * .2 + mi * 3), Math.cos(t * .17 + mi), 0)); destino.x = lim(destino.x, -5.5, mi ? 4 : 1); destino.y = lim(destino.y, -2.6, .3); destino.z = lim(destino.z, -1, 1);
        a.subVectors(destino, m.g.position); const dist = a.length(); if (dist > .6) m.g.position.addScaledVector(a, Math.min(1, dt * (obj ? .7 : .3) / dist));
        const uP = m.am.u.uP.value, uK = m.am.u.uK.value;
        if (obj) { b.subVectors(obj.p, m.g.position); const l = b.length(); uP[0].lerp(b.normalize(), 1 - Math.exp(-dt * 4)).normalize(); uK.x = mez(uK.x, lim(l / RM - .9, .15, .8), 1 - Math.exp(-dt * 3));
          if (l < RM * 1.55 && m.come <= 0) { const cm = comidas.find(z => z.t > 4); if (cm) { cm.t = 0; cm.mac = mi; cm.o.subVectors(obj.p, m.g.position); obj.vivo = false; obj.e = 0; obj.muerto = 1.5; m.come = 1.3; audio.efecto('burbuja'); } } }
        else uK.x = mez(uK.x, .25, 1 - Math.exp(-dt));
        uP[1].set(Math.cos(t * .23 + mi * 2), Math.sin(t * .31), .25).normalize(); uP[2].set(Math.sin(t * .19 + 2), Math.cos(t * .27 + mi), -.2).normalize(); uK.y = .3 + .15 * Math.sin(t * .7 + mi); uK.z = .28 + .14 * Math.sin(t * .9 + 2);
      });
      comidas.forEach((cm, k) => { cm.t += dt; const i = NB + k; if (cm.t > 4) { bac.setMatrixAt(i, M.makeScale(0, 0, 0)); flag.setMatrixAt(i, M); return; } const m = macs[cm.mac], w = suave(0, 1.1, cm.t); b.set(Math.sin(cm.f) * .45, Math.cos(cm.f * 1.7) * .35, .1); a.copy(cm.o).lerp(b, w).add(m.g.position); const ta = 1 - suave(1.2, 4, cm.t); M.compose(a, q.setFromEuler(EU.set(cm.f, cm.f * 2 + cm.t, cm.f)), esc3.setScalar(ta)); bac.setMatrixAt(i, M); flag.setMatrixAt(i, M.makeScale(0, 0, 0)); });
      bac.instanceMatrix.needsUpdate = flag.instanceMatrix.needsUpdate = true;
      // linfocitos
      const act = suave(.3, 12, s.E);
      mkB.forEach((m, i) => { m.act += (act - m.act) * (1 - Math.exp(-dt * 2)); const k = m.act; m.g.position.set(m.casa.x + Math.sin(t * .3 + i * 2) * .14, m.casa.y + Math.cos(t * .37 + i) * .14, m.casa.z); m.g.scale.setScalar(1 + .28 * k + Math.sin(t * 2 + i) * .012); m.n.position.x = -.2 * k; m.n.scale.setScalar(1 - .28 * k); m.er.visible = k > .05; m.er.scale.setScalar(k); m.rec.visible = k < .7; m.g.rotation.y = Math.sin(t * .2 + i) * .3; });
      mkT.forEach((m, i) => { const destino = a.copy(mkB[i].casa).add(b.set(-1.05, .35, .2)); c3.copy(m.casa).lerp(destino, act); c3.y += Math.sin(t * .5 + i * 3) * .18; m.g.position.lerp(c3, 1 - Math.exp(-dt * 1.2)); m.g.rotation.set(t * .1 + i, t * .13, 0); m.g.scale.setScalar(1 + act * .12 * (1 + Math.sin(t * 5 + i))); });
      membT.emissiveIntensity = act * .25; membB.emissiveIntensity = act * .12;
      memo.forEach((g, i) => { const k = lim(s.M / 11 - i, 0, 1); g.visible = k > .05; g.scale.setScalar(k); g.position.copy(g.userData.casa); g.position.x += Math.sin(t * .23 + i * 4) * .3; g.position.y += Math.cos(t * .31 + i) * .22; });
      // anticuerpos: salen de las células plasmáticas; muchos se pegan a las bacterias
      const na = s.A < 2 ? 0 : Math.min(NA, Math.round(20 + s.A * .5)); anti.count = na; const pegables = bs.filter(x => x.vivo), tope = Math.min(na * .65, pegables.length * 7);
      for (let i = 0; i < na; i++) {
        const g = an[i];
        if (i < tope) { const x = pegables[i % pegables.length], j = Math.floor(i / pegables.length), f = j * 2.4 + g.f, h = (j % 3 - 1) * .17; q2.setFromUnitVectors(X, x.v); b.set(h, Math.cos(f) * .25, Math.sin(f) * .25).applyQuaternion(q2); a.copy(x.p).addScaledVector(b, x.e); q.setFromUnitVectors(Y, b.set(0, -Math.cos(f), -Math.sin(f)).applyQuaternion(q2)); M.compose(a, q, esc3.setScalar(.9 * x.e)); }
        else { g.u = (g.u + dt * g.v * (.6 + val.ritmo * .25)) % 1; const o = mkB[g.o].g.position; a.copy(o).addScaledVector(g.d, .7 + g.u * g.r); a.x -= g.u * g.u * 4; a.y += Math.sin(t + g.f) * .12; a.y = Math.min(a.y, 1.6); M.compose(a, q.setFromEuler(EU.set(g.f + t * .6, g.f * 2 + t * .4, g.f)), esc3.setScalar(suave(0, .08, g.u) * suave(1, .85, g.u) * 1.05)); }
        anti.setMatrixAt(i, M);
      }
      anti.instanceMatrix.needsUpdate = true;
      // vacuna
      aguja.visible = tVac < 2.6; if (aguja.visible) { const k = suave(0, .7, tVac) - suave(1.8, 2.6, tVac); aguja.position.set(mez(6.4, 2.5, k), mez(7, .8, k), 1.2); aguja.rotation.z = -.75; }
      const nv = Math.min(NV, Math.round((s.V + s.W) / 22)); frag.count = nv; for (let i = 0; i < nv; i++) { const g = an[i], sal = suave(.6 + i * .012, 2 + i * .012, tVac); a.set(2.5 + g.d.x * g.r * .55, .5 + g.d.y * 2.2, 1 + g.d.z); b.set(2.5, .8, 1.2).lerp(a, sal); b.y += Math.sin(t + g.f) * .1; frag.setMatrixAt(i, M.compose(b, q.setFromEuler(EU.set(t + g.f, t * .7 + g.f, 0)), esc3.setScalar(tVac < .6 ? 0 : 1))); } frag.instanceMatrix.needsUpdate = true;
      // vista ampliada
      grandes.visible = lejos.visible = s.A >= 5; grandes.children.forEach((g, i) => { if (i < 2) return; g.position.y = 1.5 + Math.sin(t * .8) * .25; g.rotation.y = t * .4; }); y1.position.y = .24 + Math.sin(t * .9) * .03;
      if (enCamara === 'macrofago' && esc.vuelo >= 1 && !enLupa) esc.obj.m.lerp(macs[0].g.position, 1 - Math.exp(-dt * 1.5));
      motas.userData.u.t.value = t;
    }
  };
}
const C_F = { r: .16, g: .018, b: .012 };
