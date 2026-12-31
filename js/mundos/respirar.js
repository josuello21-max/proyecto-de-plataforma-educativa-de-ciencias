// Respiración: torso translúcido con pulmones y diafragma que se mueven, árbol bronquial y, de cerca, un alvéolo con su capilar.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, fmt, suave, organico, unir, instancias, flecha } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { PAR, crearRespiracion, pasoRespiracion, empezarAguante, soltarAire, estable, frc } from '../modelos/respirar.js';

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(17), Y = V(0, 1, 0);
  escena.background = C(0x06111c); escena.add(fondo(0x050c16, 0x12354a, 0x3a1830, .9));
  escena.environment = esc.entorno({ arriba: 0xa8c8d8, abajo: 0x2a1216, luces: [[5, 7, 9, 6, 5, 0xfff1e6, 15], [-9, 3, 3, 3, 8, 0x6ac8ff, 7], [8, -4, -5, 6, 3, 0xff7a6a, 6]], fuerza: .5 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0e2, 2.6); L.position.set(3.5, 7, 9); L.target.position.set(0, 1, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -4, right: 4, top: 6, bottom: -5, near: 2, far: 24 }); L.shadow.bias = -.0008; L.shadow.normalBias = .04;
  const contra = new THREE.DirectionalLight(0x5ab8ff, 1.6); contra.position.set(-6, 4, -6); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xbfdcff, 0x3a1a18, .35));
  esc.bloom.strength = .3; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .7; esc.dof.uniforms.uAp.value = .2;

  const torso = new THREE.Group(), alv = new THREE.Group(); alv.position.set(40, 0, 0); escena.add(torso, alv);
  const uU = { value: 0 }; // cuánto están inflados (0–1, en pantalla)

  // ——— Expansión del tórax: la misma función mueve pulmones, bronquios y partículas ———
  const APICE = 3.05;
  const deformar = (p, u) => { p.y = APICE - (APICE - p.y) * (p.y < APICE ? 1 + .17 * u : 1); const w = suave(APICE + .6, APICE - .9, p.y); p.x *= 1 + .1 * u * w; p.z = -.15 + (p.z + .15) * (1 + .12 * u * w); return p; };
  const conDeformacion = m => {
    const base = m.onBeforeCompile, clave = m.customProgramCacheKey.call(m);
    m.onBeforeCompile = s => { base(s); s.uniforms.uU = uU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uU;').replace('#include <project_vertex>', `{float yb=transformed.y;if(yb<${APICE.toFixed(2)})transformed.y=${APICE.toFixed(2)}-(${APICE.toFixed(2)}-yb)*(1.+.17*uU);float wd=smoothstep(${(APICE + .6).toFixed(2)},${(APICE - .9).toFixed(2)},transformed.y);transformed.x*=1.+.1*uU*wd;transformed.z=-.15+(transformed.z+.15)*(1.+.12*uU*wd);}\n#include <project_vertex>`); };
    m.customProgramCacheKey = () => 'resp-' + clave; return m;
  };

  // ——— Silueta translúcida y caja torácica ———
  const cuerpoF = (x, y, z) => {
    let d = elip(x, y, z, 0, 5.05, -.05, .98, 1.18, 1.02);
    d = smin(d, elip(x, y, z, 0, 4.45, .2, .72, .72, .78), .3);
    d = smin(d, elip(x, y, z, 0, 4.82, .98, .14, .24, .2), .14);
    for (const s of [-1, 1]) d = smin(d, elip(x, y, z, s * .98, 4.85, -.1, .14, .3, .2), .08);
    d = smin(d, caps(x, y, z, [0, 4.2, -.15], [0, 2.9, -.2], .55, .66), .25);
    let t = elip(x, y, z, 0, 1.4, -.1, 2.3, 1.95, 1.42);
    t = smin(t, elip(x, y, z, 0, -.7, -.05, 1.9, 1.9, 1.22), .7);
    t = smin(t, elip(x, y, z, 0, -2.75, -.05, 2.0, 1.5, 1.25), .7);
    for (const s of [-1, 1]) t = smin(t, caps(x, y, z, [s * .95, -3.1, -.1], [s * 1.02, -6, -.1], 1.02, .85), .35);
    for (const s of [-1, 1]) { t = smin(t, caps(x, y, z, [s * .5, 3.05, -.25], [s * 2.35, 2.35, -.25], .42, .55), .55); t = smin(t, caps(x, y, z, [s * 2.55, 2.15, -.25], [s * 3.2, -5.2, -.35], .5, .3), .22); }
    return Math.max(smin(d, t, .35), -y - 3.6);
  };
  const piel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uU },
    vertexShader: 'varying vec3 n,v,p;uniform float uU;void main(){p=position;vec3 q0=position;float w=exp(-pow((q0.y-.9)/1.3,2.))*(1.-smoothstep(1.9,2.5,abs(q0.x)));q0.x*=1.+.05*uU*w;q0.z+=(q0.z>0.?.1:-.03)*uU*w;vec4 q=modelViewMatrix*vec4(q0,1.);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v,p;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float b=pow(f,2.6);vec3 c=mix(vec3(.10,.30,.42),vec3(.55,.95,1.15),b);float a=(.02+b*.55)*smoothstep(-3.6,-2.2,p.y);gl_FragColor=vec4(c,a);}' });
  const silueta = new THREE.Mesh(mallaSDF(cuerpoF, [-3.8, -3.7, -1.75], [3.8, 6.4, 1.6], .125), piel); silueta.renderOrder = 8; torso.add(silueta);
  const hueso = organico(0x7fa0b4, { rug: .6, capa: .2, borde: 0xa8e4ff, fb: .35, opaco: .17 });
  torso.add(instancias(new THREE.CylinderGeometry(.19, .19, .2, 14), organico(0x6f93a8, { rug: .6, borde: 0x9fe0ff, fb: .35, opaco: .3 }), 27, i => matriz(0, 3.7 - i * .27, -1.05 + Math.sin(i * .24) * .1, 0, 0, 0, i > 18 ? 1.3 : 1, 1, 1), { sombra: false }));
  const costillas = [];
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const y = 2.9 - i * .36, w = [1.0, 1.45, 1.75, 1.97, 2.1, 2.14, 2.12, 2.02][i];
    const c = new THREE.CatmullRomCurve3([V(s * .18, 0, -1.1), V(s * w * .8, -.12, -1.0), V(s * w * 1.0, -.45, -.15), V(s * w * .8, -.75, .72), V(s * (i < 6 ? .28 : .9), -.72 - (i < 6 ? 0 : .1), 1.02 - (i < 6 ? 0 : .1))]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 34, .048, 6), hueso); m.position.y = y; torso.add(m); costillas.push(m);
  }
  const esternon = new THREE.Mesh(new THREE.CapsuleGeometry(.11, 1.7, 4, 10), hueso); esternon.position.set(0, 1.2, 1.03); esternon.scale.z = .5; torso.add(esternon);

  // ——— Pulmones: tres lóbulos a la derecha del cuerpo (izquierda de la pantalla), dos a la izquierda ———
  const cupula = (x, z) => { const r2 = (x / 2.1) ** 2 + ((z + .1) / 1.3) ** 2; return -.55 + 1.25 * Math.pow(Math.max(0, 1 - r2), .55) - (x > 0 ? .1 * suave(0, .8, x) : 0) - .75 * Math.pow(Math.min(1, r2), 2.2) * suave(.3, -.9, z) - .25 * Math.pow(Math.min(1, r2), 3) * suave(.4, 1.6, Math.abs(x)); };
  const pulmonF = lado => (x, y, z) => {
    let d = elip(x, y, z, lado * .98, 1.3, -.08, .9, 1.65, .95);
    d = smin(d, elip(x, y, z, lado * .72, 2.45, -.12, .5, .64, .55), .45);
    d = smax(d, -elip(x, y, z, lado < 0 ? -.02 : .12, 1.3, .05, .34, 1.45, .95), .18);             // mediastino
    if (lado > 0) d = smax(d, -elip(x, y, z, .35, .8, .55, .68, .72, .78), .15);                  // escotadura cardíaca
    d = smax(d, cupula(x, z) + .07 - y, .1);                                                       // base sobre el diafragma
    const obl = (y - 1.35 + .85 * (z + .08) - .12 * Math.abs(x)) / 1.31; d += .07 * Math.exp(-obl * obl / .0016);
    if (lado < 0) { const hor = y - 1.72 - .06 * x; d += .055 * Math.exp(-hor * hor / .0016) * suave(-.35, .05, z + .05 * x); }
    return d;
  };
  const matPulmon = () => {
    const m = conDeformacion(organico(0xd9808a, { borde: 0xffd8d4, fb: .42, rug: .34, capa: .8, opaco: .34, relieve: .018, escala: 9 }));
    m.side = THREE.FrontSide; return m;
  };
  const pulmones = [-1, 1].map(s => { const m = new THREE.Mesh(mallaSDF(pulmonF(s), s < 0 ? [-2.1, -.5, -1.2] : [0, -.5, -1.2], s < 0 ? [0, 3.3, 1.1] : [2.1, 3.3, 1.1], .055), matPulmon()); m.renderOrder = 5; m.userData.id = 'bronquios'; torso.add(m); return m; });

  // ——— Árbol bronquial ———
  const ramas = [], hojas = [], caminos = [];
  const tubito = (p0, p1, p2, r0, r1, color, lados = 9) => {
    const c = new THREE.QuadraticBezierCurve3(p0, p1, p2), seg = 10, F = c.computeFrenetFrames(seg, false), pos = [], nor = [], idx = [];
    for (let i = 0; i <= seg; i++) { const s = i / seg, p = c.getPoint(s), r = mez(r0, r1, s) * (1 + .09 * Math.pow(Math.max(0, Math.sin(i * 2.6)), 2) * (r0 > .06 ? 1 : 0)); for (let j = 0; j <= lados; j++) { const a = j / lados * 6.2832, n = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); ramas.push({ geo: g, color });
  };
  const NARIZ = [V(0, 4.78, 1.15), V(0, 4.82, .7), V(0, 4.8, .2), V(0, 4.55, -.12), V(0, 4.1, -.08), V(0, 3.6, -.05), V(0, 2.9, -.08), V(0, 2.3, -.12), V(0, 1.98, -.14)];
  const dentro = (lado, p) => pulmonF(lado)(p.x, p.y, p.z) < -.09;
  function rama(lado, p, dir, largo, radio, nivel, camino) {
    let fin = p.clone().addScaledVector(dir, largo), k = 0;
    while (!dentro(lado, fin) && k++ < 8) { largo *= .82; fin = p.clone().addScaledVector(dir, largo); }
    if (!dentro(lado, fin)) return;
    const medio = p.clone().lerp(fin, .5).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(largo * .22));
    tubito(p, medio, fin, radio, radio * .7, nivel < 2 ? 0xbfe4ee : 0xf4dcc8, radio > .05 ? 10 : 6);
    const cam = [...camino, medio, fin];
    if (nivel >= 4 || radio < .018 || largo < .12) { hojas.push(fin); caminos.push(cam); return; }
    const eje = V(R() - .5, R() - .5, R() - .5).cross(dir).normalize();
    const antes = hojas.length;
    for (const s of [-1, 1]) { const d = dir.clone().applyAxisAngle(eje, s * (.45 + R() * .3)); d.x += lado * .08; d.z += (R() - .5) * .25; rama(lado, fin, d.normalize(), largo * (.74 + R() * .14), radio * .68, nivel + 1, cam); }
    if (hojas.length === antes) { hojas.push(fin); caminos.push(cam); }
  }
  const carina = V(0, 1.98, -.14);
  tubito(V(0, 4.12, -.08), V(0, 3.0, -.04), carina, .19, .17, 0xbfe4ee, 16);
  for (const lado of [-1, 1]) {
    const hilio = V(lado * .52, lado < 0 ? 1.62 : 1.66, -.14);
    tubito(carina, V(lado * .24, 1.86, -.13), hilio, .14, .11, 0xbfe4ee, 12);
    const lob = lado < 0 ? [[-1.0, 2.2, -.1], [-1.32, 1.42, .28], [-1.12, .95, -.25]] : [[1.05, 2.2, -.05], [1.22, 1.05, -.2]];
    for (const q of lob) {
      const fin = V(...q), medio = hilio.clone().lerp(fin, .5).add(V(0, .06, 0)); tubito(hilio, medio, fin, .085, .062, 0xbfe4ee, 10);
      const d = fin.clone().sub(hilio).normalize(), eje = V(d.z, .3, -d.x).normalize(), cam = [...NARIZ, hilio, medio, fin];
      for (const [e, a] of [[eje, .7], [eje, -.7], [eje.clone().cross(d).normalize(), .8], [eje.clone().cross(d).normalize(), -.8]]) rama(lado, fin, d.clone().applyAxisAngle(e, a + (R() - .5) * .2), .42 + R() * .14, .046, 1, cam);
    }
  }
  const matArbol = conDeformacion(organico(0xffffff, { vc: true, borde: 0xfff0e0, fb: .3, rug: .35, capa: .8 })); matArbol.emissive.set(0x6a5048); matArbol.emissiveIntensity = .35;
  const arbol = new THREE.Mesh(unir(ramas), matArbol); arbol.userData.id = 'bronquios'; arbol.castShadow = true; torso.add(arbol);
  // cartílagos en C de la tráquea y los bronquios
  const cart = organico(0xeaf4f4, { borde: 0xffffff, fb: .5, rug: .45 }), anillo = new THREE.TorusGeometry(.2, .032, 8, 30, 4.9).rotateZ(2.26).rotateX(Math.PI / 2);
  for (let i = 0; i < 15; i++) { const s = i / 14, y = 3.9 - s * 1.82, m = new THREE.Mesh(anillo, cart); m.position.set(0, y, mez(-.065, -.135, s)); m.scale.setScalar(mez(1.0, .92, s)); m.userData.id = 'traquea'; torso.add(m); }
  const laringe = new THREE.Mesh(mallaSDF((x, y, z) => smin(elip(x, y, z, 0, 0, 0, .26, .2, .23), elip(x, y, z, 0, .04, .17, .09, .15, .12), .12), [-.35, -.3, -.3], [.35, .3, .36], .025), cart); laringe.position.set(0, 4.08, -.05); laringe.userData.id = 'traquea'; torso.add(laringe);
  // vía nasal y faringe
  const viaM = organico(0x6fb8cc, { borde: 0xd8ffff, fb: .6, opaco: .2, lado: THREE.DoubleSide });
  const via = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(NARIZ.slice(0, 5)), 50, .17, 14), viaM); via.userData.id = 'traquea'; torso.add(via);
  // sacos alveolares en las puntas
  const PUNTAS = hojas.flatMap(h => Array.from({ length: 7 }, () => h.clone().add(V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.055))));
  const sacoM = conDeformacion(organico(0xf2a0a4, { borde: 0xffe0d8, fb: .7, brillo: .08 }));
  torso.add(instancias(new THREE.IcosahedronGeometry(.044, 1), sacoM, PUNTAS.length, i => matriz(PUNTAS[i].x, PUNTAS[i].y, PUNTAS[i].z), { sombra: false }));

  // ——— Corazón, entre los dos pulmones ———
  const corazon = new THREE.Mesh(mallaSDF((x, y, z) => { let d = elip(x, y, z, -.08, .14, 0, .42, .42, .34); d = smin(d, caps(x, y, z, [.05, 0, .05], [.34, -.36, .14], .3, .06), .2); d = smin(d, elip(x, y, z, -.22, .34, -.05, .24, .22, .22), .1); return d + Math.abs(ruido(x * 7, y * 7, z * 7)) * .012; }, [-.6, -.6, -.45], [.6, .65, .5], .03), organico(0x9c2a30, { borde: 0xff8a7a, fb: .35, rug: .35, capa: .8, relieve: .02, escala: 10 }));
  corazon.position.set(.16, .95, .42); corazon.castShadow = true; torso.add(corazon);
  const vaso = (pts, r, col) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 24, r, 10), organico(col, { borde: 0xffc0c0, fb: .4 })); torso.add(m); return m; };
  vaso([[.12, 1.25, .45], [.1, 1.68, .42], [.3, 1.85, .2], [.34, 1.6, -.2]], .1, 0xc8343a); vaso([[.02, 1.2, .55], [.18, 1.5, .56], [.5, 1.56, .2], [.66, 1.5, -.05]], .09, 0x4a62b8); vaso([[-.1, 1.2, .35], [-.2, 1.7, .25], [-.2, 2.2, .1]], .085, 0x4a62b8);

  // ——— Diafragma: cúpula muscular con centro tendinoso ———
  const diafG = (() => {
    const NR = 30, NA = 200, pos = [], col = [], idx = [], c = C(0), rojo = C(0xb8464e), tendon = C(0xf0d8c8), borde = C(0x8a2a38);
    for (let cara = 0; cara < 2; cara++) for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
      const r = i / NR, a = j / NA * 6.2832, x = Math.cos(a) * r * 2.08, z = -.1 + Math.sin(a) * r * 1.28;
      pos.push(x, cupula(x, z) - cara * .07, z);
      const t = suave(.32, .5, r + ruido(a * 3, r * 4) * .08); c.copy(tendon).lerp(rojo, t).lerp(borde, suave(.8, 1, r)); const fib = 1 + t * (ruido(a * 46, r * 2.5) * .62 + ruido(a * 14, r * 6) * .18); col.push(c.r * fib, c.g * fib, c.b * fib);
    }
    for (let cara = 0; cara < 2; cara++) for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const k = cara * (NR + 1) * (NA + 1) + i * (NA + 1) + j, b = k + NA + 1; cara ? idx.push(k, b, k + 1, k + 1, b, b + 1) : idx.push(k, k + 1, b, k + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const diafM = organico(0xffffff, { vc: true, borde: 0xffa0a0, fb: .1, rug: .45, opaco: .86, lado: THREE.DoubleSide }); diafM.emissive.set(0x40101a); diafM.emissiveIntensity = .4;
  const diaf = new THREE.Mesh(diafG, diafM); diaf.userData.id = 'diafragma'; diaf.receiveShadow = true; diaf.renderOrder = 3; torso.add(diaf);
  const diafY = Float32Array.from(diafG.attributes.position.array);
  let uDiaf = -1;
  function moverDiafragma(u) {
    if (Math.abs(u - uDiaf) < .002) return; uDiaf = u; const p = diafG.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = diafY[i * 3], z = diafY[i * 3 + 2], r2 = lim((x / 2.08) ** 2 + ((z + .1) / 1.28) ** 2, 0, 1); p.setXYZ(i, x * (1 + .06 * u), diafY[i * 3 + 1] - u * .52 * (1 - r2 * r2 * .8), z); }
    p.needsUpdate = true; diafG.computeVertexNormals();
  }
  moverDiafragma(0);
  const flechas = [[-1.15, .15, 1.45], [1.15, .15, 1.45]].map(p => { const f = flecha(0xffc050, .05); f.userData.o = V(...p); torso.add(f); return f; });
  const flechasL = [-1, 1].map(s => { const f = flecha(0x70e0ff, .045); f.userData.o = V(s * 2.3, 1.3, .5); f.userData.s = s; torso.add(f); return f; });

  // ——— Aire que entra y sale ———
  const NAire = 520, aire = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .9, depthWrite: false, depthTest: false }), NAire); aire.frustumCulled = false; aire.renderOrder = 9; torso.add(aire);
  const rutas = caminos.map(c => { const cu = new THREE.CatmullRomCurve3(c, false, 'centripetal'); return cu.getSpacedPoints(48); });
  const part = Array.from({ length: NAire }, (_, i) => ({ r: i % Math.max(1, rutas.length), u: R(), x: R() - .5, y: R() - .5, z: R() - .5, v: .75 + R() * .5 }));
  const colIn = C(0x8ae8ff).multiplyScalar(1.35), colOut = C(0xffb46a).multiplyScalar(1.15), colAire = C(0);
  for (let i = 0; i < NAire; i++) aire.setColorAt(i, colIn);
  const polvoT = polvo(120, [9, 8, 4], 0x9fd8ff, .025, .35); polvoT.position.y = -2; torso.add(polvoT);

  // ——— Vista ampliada: un alvéolo abierto y su capilar ———
  const RA = 2.35, sacoG = new THREE.Group(); alv.add(sacoG);
  const boca = V(-.72, .69, 0).normalize();
  const membF = (x, y, z) => { let d = Math.abs(Math.hypot(x, y, z) - RA - ruido(x * 1.3, y * 1.3, z * 1.3) * .08) - .095; d = smax(d, z - .75, .08); return smax(d, -caps(x, y, z, [0, 0, 0], [boca.x * 3.4, boca.y * 3.4, 0], .72), .12); };
  const memb = new THREE.Mesh(mallaSDF(membF, [-2.7, -2.7, -2.7], [2.7, 2.7, 1.0], .072), organico(0xdc8a8e, { borde: 0xffdcd0, fb: .4, rug: .36, capa: .7, relieve: .025, escala: 7 }));
  memb.receiveShadow = true; memb.userData.id = 'alveolo'; sacoG.add(memb);
  const labioM = organico(0xf4bcb6, { borde: 0xfff0e8, fb: .5, rug: .35 });
  { // borde del corte
    const rr = Math.sqrt(RA * RA - .73 * .73), pts = []; for (let i = 0; i <= 90; i++) { const a = 2.73 + i / 90 * 5.33, x = Math.cos(a) * rr, y = Math.sin(a) * rr, k = 1 + ruido(x * 1.3, y * 1.3, .73 * 1.3) * .08 / rr; pts.push(V(x * k, y * k, .73)); }
    sacoG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, .105, 10), labioM));
  }
  // bronquiolo terminal
  sacoG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([boca.clone().multiplyScalar(2.25), V(-2.6, 2.4, -.25), V(-4.0, 3.0, -.8), V(-6.5, 3.5, -1.5)]), 40, .7, 26), organico(0xc9848a, { borde: 0xffd0c8, fb: .45, lado: THREE.DoubleSide, relieve: .03, escala: 9, opaco: .75 })));
  // neumocitos: núcleos planos (tipo I) y células tipo II que fabrican surfactante
  const enPared = () => { let p; do p = V(R() * 2 - 1, R() * 2 - 1, -R() * .9 - .02).normalize(); while (p.dot(boca) > .9); return p; };
  sacoG.add(instancias(new THREE.SphereGeometry(.14, 14, 10).scale(1, 1, .3), organico(0x9a4a82, { borde: 0xe8a8e0, fb: .5 }), 26, (i, m) => { const p = enPared(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), p); return m.compose(p.multiplyScalar(RA - .1), q, V(1, .8 + R() * .5, 1)); }, { sombra: false }));
  const t2M = organico(0xe8c070, { borde: 0xfff0b8, fb: .6, relieve: .06, escala: 16 });
  for (const [x, y, z] of [[.65, .35, -.68], [-.45, -.3, -.84], [.1, .78, -.6]]) { const p = V(x, y, z).normalize(), m = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 18).scale(1, 1, .6), t2M); m.position.copy(p).multiplyScalar(RA - .14); m.lookAt(0, 0, 0); m.userData.id = 'alveolo'; sacoG.add(m); }
  // alvéolos vecinos con su red capilar
  const VEC = [[-3.9, -1.0, -1.7, 1.6], [3.9, 1.0, -2.0, 1.75], [.6, 3.5, -2.4, 1.6], [-2.1, 2.0, -3.6, 1.6], [3.0, -2.5, -2.6, 1.5], [-1.4, -3.4, -2.6, 1.45], [5.4, -1.8, -3.8, 1.6], [-5.6, 1.2, -4.2, 1.8], [0, -.2, -5.2, 2.4], [3.4, 3.8, -4.6, 1.7], [-4.8, -3.6, -4.4, 1.7]];
  const vecM = organico(0xa45560, { borde: 0xffb8b0, fb: .5, rug: .4, relieve: .06, escala: 3.5 }), red = [];
  const azulC = C(0x5a5ac8), rojoC = C(0xe0343a), cc = C(0);
  for (const [x, y, z, r] of VEC) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 12), vecM); m.position.set(x, y, z); m.receiveShadow = true; m.userData.id = 'alveolo'; sacoG.add(m);
    for (let k = 0; k < 13; k++) {
      const a = V(R() - .5, R() - .5, R() * .8 - .2).normalize(), b = V(R() - .5, R() - .5, R() - .5).cross(a).normalize(), pts = [], a0 = R() * 2;
      for (let i = 0; i <= 12; i++) { const t = a0 + i / 12 * 2.4; pts.push(a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)).multiplyScalar(r * 1.025 + ruido(i * .7, k, r) * .07).add(V(x, y, z))); }
      red.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, .04 + R() * .035, 6), color: cc.copy(azulC).lerp(rojoC, suave(-3, 3, x + (R() - .5) * 3)).getHex() });
    }
  }
  sacoG.add(new THREE.Mesh(unir(red), organico(0xffffff, { vc: true, borde: 0xffd0d0, fb: .3, rug: .35 })));
  // capilar principal abrazando el alvéolo
  const RC = 2.62, capPts = [V(-6.2, -.4, -.4), V(-4.2, -.9, .5)];
  for (let i = 0; i <= 8; i++) { const a = 3.55 + i / 8 * 2.55; capPts.push(V(Math.cos(a) * RC, Math.sin(a) * RC, .86)); }
  capPts.push(V(3.9, -.1, .4), V(5.2, .9, -.3), V(6.8, 1.3, -1));
  const cap = new THREE.CatmullRomCurve3(capPts, false, 'centripetal'); cap.arcLengthDivisions = 400;
  const capG = new THREE.TubeGeometry(cap, 220, .36, 24); { const n = capG.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { cc.copy(azulC).lerp(rojoC, suave(.3, .72, Math.floor(i / 25) / 220)).toArray(col, i * 3); } capG.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const capM = organico(0xffffff, { vc: true, borde: 0xffc0c8, fb: .55, rug: .2, capa: 1, opaco: .3 });
  const capilar = new THREE.Mesh(capG, capM); capilar.renderOrder = 6; capilar.userData.id = 'capilar'; sacoG.add(capilar);
  for (let i = 0; i < 22; i++) { const u = .04 + i / 23, p = cap.getPointAt(u), t = cap.getTangentAt(u), n = V(-t.y, t.x, 0).normalize(); n.applyAxisAngle(t, (R() - .5) * 2.4 + (i % 2) * Math.PI); const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), labioM); m.position.copy(p).addScaledVector(n, .345); m.scale.set(1.5, .5, .8); m.quaternion.setFromUnitVectors(V(1, 0, 0), t); m.userData.id = 'capilar'; sacoG.add(m); }
  const rbcG = new THREE.SphereGeometry(.285, 30, 22); { const p = rbcG.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)) / .285; p.setY(i, p.getY(i) * (.24 + .3 * r * r)); } rbcG.computeVertexNormals(); }
  const NR = 34, rbcM = organico(0xffffff, { borde: 0xffa0a0, fb: .05, rug: .28 }); rbcM.emissive.set(0x200408);
  const rbc = new THREE.InstancedMesh(rbcG, rbcM, NR); rbc.frustumCulled = false; sacoG.add(rbc);
  const rbcColV = C(0x4a1452), rbcColA = C(0xff2222);
  for (let i = 0; i < NR; i++) rbc.setColorAt(i, rbcColV);
  // moléculas: O₂ (dos esferas celestes) y CO₂ (carbono oscuro entre dos oxígenos grises)
  const esf = (r, x) => ({ geo: new THREE.SphereGeometry(r, 14, 10), m: matriz(x) });
  const o2G = unir([esf(.075, -.06), esf(.075, .06)]), co2G = unir([{ ...esf(.08, 0), color: 0x3a3a44 }, { ...esf(.068, -.115), color: 0xf0e8d8 }, { ...esf(.068, .115), color: 0xf0e8d8 }]);
  const NO = 90, NC = 60;
  const o2 = new THREE.InstancedMesh(o2G, new THREE.MeshStandardMaterial({ color: 0x8aeaff, emissive: 0x38c8ff, emissiveIntensity: .75, roughness: .3 }), NO);
  const co2 = new THREE.InstancedMesh(co2G, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x605850, emissiveIntensity: .5, roughness: .35 }), NC);
  for (const m of [o2, co2]) { m.frustumCulled = false; sacoG.add(m); m.renderOrder = 7; }
  const mols = n => Array.from({ length: n }, () => ({ u: R(), v: .7 + R() * .6, s: .3 + R() * .4, a: R() * 6.3, x: R() - .5, y: R() - .5, z: R() - .5 }));
  const lo2 = mols(NO), lco2 = mols(NC);
  const luzA = new THREE.DirectionalLight(0xffe4d4, 1.0); luzA.position.set(-3, 5, 9); luzA.target = alv; alv.add(luzA);
  const motasA = polvo(200, [15, 9, 7], 0xffd0c0, .03, .4); motasA.position.y = -4.5; alv.add(motasA);

  // ——— Estado ———
  const val = { act: 0, aguantar: false, altitud: 0, lento: 1 };
  const s = crearRespiracion(); let enCamara = 'inicio', dicho = false, avisoAg = false, avisoAlt = false, flujo = 0, vAnt = 0, uVis = 0, hist = [], tH = 0, faseAnt = '', faseSang = 0;
  const e0 = () => estable(val.act, val.altitud);
  function soltar() { val.aguantar = false; soltarAire(s); }

  const P_T = [
    { id: 'traquea', n: 'Tráquea', p: [.3, 3.35, .25], cam: 'bronquio' }, { id: 'bronquios', n: 'Bronquios', p: [-.75, 1.72, .55], cam: 'bronquio' },
    { id: 'alveolo', n: 'Alvéolo', p: [1.6, 1.9, .5], cam: 'alveolo' }, { id: 'diafragma', n: 'Diafragma', p: [-1.35, .05, 1.15], cam: 'diafragma' }, { id: 'capilar', n: 'Capilar', p: [1.62, .9, .65], cam: 'alveolo' }];
  const P_A = [{ id: 'alveolo', n: 'Alvéolo', p: [40.4, 1.25, -1.2], cam: 'alveolo' }, { id: 'capilar', n: 'Capilar', p: [41.2, -2.4, 1.3], cam: 'alveolo' }, { id: 'bronquios', n: 'Bronquiolo', p: [36.8, 3.3, -.3], cam: 'bronquio' }];

  const a = V(), b = V(), c3 = V(), M = matriz(), q = new THREE.Quaternion(), eu = new THREE.Euler(), uno = V(1, 1, 1), es3 = V();
  const enRuta = (r, u, out) => { const k = lim(u, 0, .9999) * (r.length - 1), i = Math.floor(k); return out.lerpVectors(r[i], r[i + 1], k - i); };

  return {
    ambiente: 'corazon', valores: val,
    camaras: {
      inicio: { pos: [.9, 2.1, 12.4], mira: [0, 1.6, 0], fov: 38 }, pulmones: { pos: [0, 1.9, 9.2], mira: [0, 1.6, 0], fov: 38 }, bronquio: { pos: [-1.9, 2.1, 5.0], mira: [-.65, 1.72, 0], fov: 38 },
      alveolo: { pos: [40.5, .6, 12.6], mira: [40, -.1, 0], fov: 40 }, diafragma: { pos: [2.2, 1.3, 7.8], mira: [0, .35, 0], fov: 38 }
    },
    get puntos() { return enCamara === 'alveolo' ? P_A : P_T; },
    controles: [
      { id: 'act', t: 'r', n: 'Esfuerzo físico', min: 0, max: 1, paso: .05, pct: true }, { id: 'aguantar', t: 's', n: 'Aguantar la respiración' },
      { id: 'altitud', t: 'r', n: 'Altitud', min: 0, max: 5000, paso: 100, u: 'm', d: 0 }, { id: 'lento', t: 'o', n: 'Tiempo', op: [[1, 'Normal'], [.25, 'Cámara lenta']] }],
    poner(k, v) {
      if (k === 'act') { val.act = lim(+v || 0, 0, 1); return; }
      if (k === 'altitud') { val.altitud = lim(+v || 0, 0, 5000); if (val.altitud >= 2500 && !avisoAlt) { avisoAlt = true; avisar('A esta altura el aire tiene la misma proporción de oxígeno, pero menos presión: entra menos O₂ a la sangre y el cuerpo respira más.', 7); } return; }
      if (k === 'lento') { val.lento = +v === .25 ? .25 : 1; audio.efecto('toque'); return true; }
      if (k === 'aguantar') {
        val.aguantar = !!v; audio.efecto('toque');
        if (v) { empezarAguante(s); if (!avisoAg) { avisoAg = true; avisar('No compitas aguantando la respiración, y nunca lo hagas en el agua: puedes desmayarte. Aquí es solo una simulación.', 7); } }
        else soltarAire(s);
        return true;
      }
    },
    estado() {
      const e = e0();
      return { act: val.act, aguantar: val.aguantar, altitud: val.altitud, lento: val.lento, fr: val.aguantar ? 0 : e.fr, vc: e.vc, vmin: val.aguantar ? 0 : e.vmin, volumen: s.volumen, fase: s.fase, spo2: s.spo2, pO2: s.pO2, co2: s.co2, ciclos: s.ciclos, tAguante: val.aguantar ? s.tAguante : 0 };
    },
    lecturas() {
      const e = e0(); return [
        ['Ritmo', val.aguantar ? `aguantando: ${fmt(s.tAguante, 0)} s` : fmt(e.fr, 0) + ' respiraciones/min'], ['Cada respiración', fmt(e.vc, 1) + ' L'], ['Aire por minuto', val.aguantar ? '0 L/min' : fmt(e.vmin, 0) + ' L/min'],
        ['Aire en los pulmones', fmt(s.volumen, 1) + ' L · ' + s.fase], ['Sangre con oxígeno (SpO₂)', fmt(s.spo2, 0) + ' %'], ['En el alvéolo', `O₂ ${fmt(s.pO2, 0)} · CO₂ ${fmt(s.co2, 0)} mmHg`]];
    },
    grafica: {
      titulo: 'Espirograma: aire en los pulmones', leyenda: [['Volumen (L)', '#8ae8ff'], ['SpO₂ (60–100 %)', '#ff7a7a']],
      dibujar(g, w, h) {
        const X = t => w - 4 - (tH - t) / 20 * (w - 30), Yv = v => h - 6 - lim((v - 1.5) / 3.5, 0, 1) * (h - 14);
        g.font = '9px Figtree,sans-serif'; g.lineWidth = 1; g.fillStyle = 'rgba(215,230,255,.75)';
        for (let v = 2; v <= 5; v++) { g.strokeStyle = 'rgba(160,200,230,.18)'; g.beginPath(); g.moveTo(22, Yv(v)); g.lineTo(w, Yv(v)); g.stroke(); g.fillText(v + ' L', 3, Yv(v) + 3); }
        for (const [k, c, f] of [[1, '#8ae8ff', Yv], [2, '#ff7a7a', v => h - 6 - lim((v - 60) / 40, 0, 1) * (h - 14)]]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); hist.forEach((p, i) => i ? g.lineTo(X(p[0]), f(p[k])) : g.moveTo(X(p[0]), f(p[k]))); g.stroke(); }
      }
    },
    alIr(c) {
      enCamara = c;
      if (c === 'alveolo' && !dicho) { dicho = true; avisar('Ampliado unas 20 000 veces: un alvéolo mide cerca de 0.2 mm. Las moléculas se dibujan enormes: O₂ en celeste, CO₂ gris y blanco.', 8); }
    },
    tocar(ray) {
      const enA = ray.ray.origin.x > 20, h = ray.intersectObjects((enA ? sacoG : torso).children, false).find(h => h.object.userData.id);
      if (h) { audio.efecto('burbuja'); return h.object.userData.id; }
    },
    sobre(ray) { return !!ray.intersectObjects((ray.ray.origin.x > 20 ? sacoG : torso).children, false).find(h => h.object.userData.id); },
    foco: () => esc.orb.d - .3,
    tick(dt, t) {
      const ds = dt * val.lento, antes = s.ciclos;
      pasoRespiracion(s, ds, val.act, val.altitud);
      if (s.soltado) { s.soltado = false; val.aguantar = false; audio.efecto('burbuja'); avisar('A los 40 segundos el CO₂ obliga a respirar: el cuerpo suelta el aire solo.', 6); refrescar(); }
      if (s.fase !== faseAnt) { faseAnt = s.fase; if (s.fase !== 'pausa') audio.golpe?.({ f: s.fase === 'inspiración' ? 500 : 380, tipo: 'bandpass', q: .8, d: lim(24 / e0().fr, .5, 1.8), v: .05 + val.act * .08, hasta: s.fase === 'inspiración' ? 900 : 200 }); }
      tH += ds; if (!hist.length || tH - hist[hist.length - 1][0] > .12) { hist.push([tH, s.volumen, s.spo2]); while (hist[0][0] < tH - 20) hist.shift(); }
      // aire en movimiento: el signo y la intensidad salen del cambio real de volumen
      const dv = ds > 0 ? (s.volumen - vAnt) / ds : 0; vAnt = s.volumen; flujo += (lim(dv, -6, 6) - flujo) * (1 - Math.exp(-dt * 8));
      // amplitud visible algo exagerada en reposo
      uVis = s.llenado * (.55 + .45 * val.act); uU.value = uVis; moverDiafragma(uVis);
      const enA = camara.position.x > 20; esc.dof.uniforms.uAp.value = enCamara === 'alveolo' ? .42 : .2; torso.visible = camara.position.x < 30; alv.visible = enA;
      if (torso.visible) {
        costillas.forEach(m => { m.scale.set(1 + .06 * uVis, 1, 1 + .07 * uVis); }); esternon.position.z = 1.03 + .09 * uVis;
        corazon.scale.setScalar(1 + .05 * Math.pow(Math.max(0, Math.sin(t * (7 + 6 * val.act))), 6));
        for (const p of pulmones) { p.material.opacity += ((enCamara === 'bronquio' ? .13 : .34) - p.material.opacity) * (1 - Math.exp(-dt * 3)); }
        const k = lim(Math.abs(flujo) / (.3 + 2 * val.act), 0, 1), baja = flujo >= 0 ? -1 : 1;
        flechas.forEach(f => { a.copy(f.userData.o); a.y -= uVis * .5; if (baja > 0) a.y -= .55; f.poner(a, b.set(0, baja * (.35 + k * .45), 0)); f.visible = k > .25 && enCamara !== 'bronquio'; });
        flechasL.forEach(f => { const sg = f.userData.s; a.copy(f.userData.o); a.x += sg * uVis * .14; if (baja > 0) a.x += sg * .35; f.poner(a, b.set(-baja * sg * (.34 + k * .2), 0, 0)); f.visible = k > .25 && enCamara !== 'bronquio'; });
        const veloc = flujo >= 0 ? 1 : -1, avance = ds * (.08 * veloc + flujo * .3 / (1 + val.act * 2));
        for (let i = 0; i < NAire; i++) {
          const g = part[i], r = rutas[g.r]; g.u += avance * g.v; if (s.aguantando && Math.abs(flujo) < .05) g.u += Math.sin(t * 2 + i) * .0008 - avance * g.v; g.u = (g.u % 1 + 1) % 1;
          enRuta(r, g.u, a); const ancho = mez(.2, .06, suave(.35, .75, g.u)); a.x += g.x * ancho + Math.sin(t * 3 + i) * .008; a.y += g.y * ancho; a.z += g.z * ancho; if (a.y < APICE) deformar(a, uVis);
          const ta = (enCamara === 'bronquio' ? .017 : .026) * suave(0, .04, g.u) * suave(1, .93, g.u);
          aire.setMatrixAt(i, M.makeScale(ta, ta, ta).setPosition(a)); aire.setColorAt(i, flujo >= -.02 ? colIn : colOut);
        }
        aire.instanceMatrix.needsUpdate = aire.instanceColor.needsUpdate = true;
        polvoT.userData.u.t.value = t;
      }
      if (alv.visible) {
        sacoG.scale.setScalar(1 + (.022 + .02 * val.act) * s.llenado);
        const sat = lim((s.spo2 - 55) / 43, 0, 1); cc.copy(rbcColV).lerp(rbcColA, .25 + .75 * sat);
        const vSang = .032 * (1 + 2 * val.act) * (val.lento === 1 ? 1 : .35); faseSang = (faseSang + dt * vSang) % 1;
        const tmp = colAire;
        for (let i = 0; i < NR; i++) {
          const u = (faseSang + i / NR) % 1; cap.getPointAt(u, a); cap.getTangentAt(u, b); q.setFromUnitVectors(Y, b);
          eu.set(0, i * 1.7 + t * .6, .35 + .2 * Math.sin(t * 2 + i)); q.multiply(new THREE.Quaternion().setFromEuler(eu));
          rbc.setMatrixAt(i, M.compose(a, q, uno)); rbc.setColorAt(i, tmp.copy(rbcColV).lerp(cc, suave(.3, .68, u)));
        }
        rbc.instanceMatrix.needsUpdate = rbc.instanceColor.needsUpdate = true;
        // O₂: flota en el aire del alvéolo, atraviesa la pared y entra al capilar
        const nO = Math.round(NO * lim(s.pO2 / 100, .2, 1.1)); o2.count = Math.min(NO, nO); const nC = Math.round(NC * lim(s.co2 / 55, .4, 1)); co2.count = nC;
        for (let i = 0; i < o2.count; i++) {
          const g = lo2[i]; g.u += ds * g.v * .11 * (1 + val.act); if (g.u > 1) g.u -= 1;
          const uc = .3 + g.s * .9 * .5, punto = cap.getPointAt(uc, c3), pared = a.copy(punto).multiplyScalar((RA - .2) / punto.length()); pared.z = Math.min(pared.z, .55);
          let ta = 1;
          if (g.u < .55) { const w = g.u / .55; b.set(g.x * 2.6, g.y * 2.2 + .3, g.z * 2.0 - .5); if (w < .3) b.lerp(es3.copy(boca).multiplyScalar(2.6), 1 - w / .3); b.x += Math.sin(t * 1.3 + g.a) * .16; b.y += Math.cos(t * 1.1 + g.a * 2) * .16; b.lerp(pared, w * w * w); ta = suave(0, .06, w); a.copy(b); }
          else if (g.u < .72) a.lerp(punto, (g.u - .55) / .17);
          else { const w = (g.u - .72) / .28; cap.getPointAt(lim(uc + w * .25, 0, 1), a); a.x += g.x * .2; a.y += g.y * .2; a.z += .12 + g.z * .15; ta = .8 * (1 - suave(.6, 1, w)); }
          o2.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.a + t, g.a * 2 + t * .7, t * .5 + g.a)), es3.setScalar(ta)));
        }
        for (let i = 0; i < nC; i++) {
          const g = lco2[i]; g.u += ds * g.v * .11 * (1 + val.act); if (g.u > 1) g.u -= 1;
          const uc = .18 + g.s * .5 * .5, punto = cap.getPointAt(uc, c3), pared = b.copy(punto).multiplyScalar((RA - .2) / punto.length()); pared.z = Math.min(pared.z, .5); let ta = 1;
          if (g.u < .2) { const w = g.u / .2; cap.getPointAt(lim(uc - .14 * (1 - w), 0, 1), a); a.z += .18; a.x += g.x * .2; a.y += g.y * .2; ta = suave(0, .3, w); }
          else if (g.u < .36) a.copy(punto).lerp(pared, (g.u - .2) / .16);
          else { const w = (g.u - .36) / .64; es3.set(g.x * 2.4 - .5, g.y * 2 + .5, g.z * 1.6 - .5); a.copy(pared).lerp(es3, suave(0, .55, w)); a.x += Math.sin(t * 1.2 + g.a) * .14; a.y += Math.cos(t + g.a) * .14; a.lerp(es3.copy(boca).multiplyScalar(2.9), suave(.55, 1, w)); ta = 1 - suave(.93, 1, w); }
          co2.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.a + t * .6, g.a * 3 + t * .4, g.a)), es3.setScalar(ta)));
        }
        o2.instanceMatrix.needsUpdate = co2.instanceMatrix.needsUpdate = true;
        motasA.userData.u.t.value = t;
      }
    }
  };
}
