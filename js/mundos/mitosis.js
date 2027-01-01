// Mitosis y meiosis en una célula translúcida de ejemplo con 2n = 4. Los cromosomas se condensan, se alinean y se separan sobre un huso.
// Colores falsos: tonos cálidos = heredados de la madre, tonos fríos = del padre. Todo está muy agrandado.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, instancias, colorear, organico, rotulo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { FASES, HITOS, inicial, ajustar, paso, estado as estadoModelo, faseDe, enganche, cromatidas, reparto } from '../modelos/mitosis.js';

const R0 = 3.3, R1 = 2.5, C1 = 2.65, R2 = 1.82, C2 = 1.92, POLO = 2.85;
const ALTURA = [1.5, -.62, .42, -1.62];             // sitio de cada cromosoma en la placa metafásica
const LARGO = [1.3, 1.3, .84, .84], CEN = [.4, .4, .34, .34];
const LADO = [-1, 1, 1, -1];                        // a qué polo va cada homólogo en la meiosis I (reparto independiente)
const COLOR = [0xff3f86, 0x2fb4ff, 0xffa826, 0x39e0a0];

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), R = azar(17);
  escena.background = new THREE.Color(0x040a16);
  escena.environment = esc.entorno({ arriba: 0x8fb8e0, abajo: 0x24103a, luces: [[6, 9, 8, 7, 5, 0xfff1dd, 10], [-10, 3, 5, 3, 8, 0x66c8ff, 6], [4, -8, -6, 9, 3, 0xff6ba8, 4]], fuerza: .55 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0de, 2.2); L.position.set(5, 8, 10); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 2, far: 26 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03;
  const L2 = new THREE.DirectionalLight(0x5ab8ff, 1.4); L2.position.set(-8, -2, -5); escena.add(L, L2, new THREE.HemisphereLight(0xbfd8ff, 0x301840, .55));
  esc.dof.uniforms.uAp.value = .2; esc.bloom.strength = .42; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .6; esc.fin.uniforms.uSat.value = 1.12;
  escena.add(fondo(0x040c1c, 0x10294a, 0x3a1a4a, .95));
  const motas = polvo(320, [20, 14, 12], 0x9fd8ff, .03, .45); motas.position.y = -7; escena.add(motas);

  const m = inicial();
  const celula = new THREE.Group(); escena.add(celula);

  // ═══════════ Membrana: superficie de revolución de dos gotas que se separan ═══════════
  const NU = 72, NV = 44, uM = { t: { value: 0 } };
  const memMat = (lado, color, borde, alfa) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: lado, uniforms: { t: uM.t, c: { value: C(color) }, b: { value: C(borde) }, a: { value: alfa } },
    vertexShader: 'varying vec3 vN,vV,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vV,vW;uniform float t,a;uniform vec3 c,b;${GLSL_RUIDO}
    void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),2.6);float q=vnoise(vW*7.+vec3(0.,0.,t*.25)),g=vnoise(vW*1.7+t*.12);
      float punto=smoothstep(.62,.85,q);vec3 r=reflect(-v,n);float br=pow(max(dot(r,normalize(vec3(.4,.65,.65))),0.),60.)+.5*pow(max(dot(r,normalize(vec3(-.7,.2,.5))),0.),30.);
      vec3 col=mix(c,b,f)*(.65+.7*g)+punto*b*(.25+f*.6)+br*vec3(1.6,1.8,2.);gl_FragColor=vec4(col,clamp(a*(.45+g)+f*.62+punto*.07+br*.6,0.,.9));}` });
  const mFuera = memMat(THREE.FrontSide, 0x1e6f92, 0x8fe8ff, .05), mDentro = memMat(THREE.BackSide, 0x18406a, 0x4fa8e8, .09);
  const lobulos = Array.from({ length: 4 }, () => {
    const g = new THREE.BufferGeometry(), I = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NU + 1) * (NV + 1) * 3), 3));
    const grupo = new THREE.Group(); for (const [mat, o] of [[mDentro, 1], [mFuera, 6]]) { const x = new THREE.Mesh(g, mat); x.renderOrder = o; x.frustumCulled = false; grupo.add(x); }
    celula.add(grupo); return { grupo, g, firma: '' };
  });
  /** Perfil (x, r) de la mitad x≥0 de dos esferas de radio R con centros ±d, unidas con suavidad k. */
  function moldear(l, d, Rr, k, eje, cx, cy, signo) {
    const firma = `${d.toFixed(3)}|${Rr.toFixed(3)}|${k.toFixed(3)}|${eje}|${cx.toFixed(3)}|${signo}`;
    l.grupo.visible = true; if (firma === l.firma) return; l.firma = firma;
    const Rk = Rr - k * .25 * Math.max(0, 1 - d / Rr);
    const f = (x, r) => { const a = Math.hypot(x - d, r) - Rk, b = Math.hypot(x + d, r) - Rk, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
    let x0 = 0; if (f(0, 0) >= 0) { let a = 0, b = d; for (let i = 0; i < 24; i++) { const q = (a + b) / 2; f(q, 0) < 0 ? b = q : a = q; } x0 = b; }
    let x1 = d + Rk * .5, xx = d + Rk * 2; for (let i = 0; i < 26; i++) { const q = (x1 + xx) / 2; f(q, 0) < 0 ? x1 = q : xx = q; }
    const P = l.g.attributes.position;
    for (let j = 0; j <= NV; j++) {
      const t = j / NV, u = x0 > 0 ? (1 - Math.cos(Math.PI * t)) / 2 : Math.sin(t * Math.PI / 2), x = mez(x0, x1, u);
      let a = 0, b = Rk * 2; if (j === NV || (x0 > 0 && j === 0)) b = 0; else for (let i = 0; i < 22; i++) { const q = (a + b) / 2; f(x, q) < 0 ? a = q : b = q; }
      const r = (a + b) / 2;
      for (let i = 0; i <= NU; i++) { const an = i / NU * Math.PI * 2, w = 1 + .018 * ruido(x * 1.6 + 3, Math.cos(an) * r * 1.4, Math.sin(an) * r * 1.4), rr = r * w; const X = x * signo, y = Math.cos(an) * rr, z = Math.sin(an) * rr * .92;
        const k3 = j * (NU + 1) + i; if (eje === 'x') P.setXYZ(k3, cx + X, cy + y, z); else P.setXYZ(k3, cx + y, cy + X, z); }
    }
    // el orden de los triángulos depende del eje y del lado: así «fuera» sigue siendo fuera
    const dir = (eje === 'x' ? 1 : -1) * signo, I = l.g.index.array; if (l.dir !== dir) { let n = 0; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, e = c + 1, t = dir > 0 ? [a, c, b, b, c, e] : [a, b, c, b, e, c]; for (const v of t) I[n++] = v; } l.dir = dir; l.g.index.needsUpdate = true; }
    P.needsUpdate = true; l.g.computeVertexNormals(); l.g.computeBoundingSphere();
  }

  // ═══════════ Orgánulos que se reparten con el citoplasma ═══════════
  const sitio = () => { let p; do p = V(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); while (p.length() > .93 || p.length() < .5 || (Math.abs(p.y) < .52 && p.z > -.4) || (p.z > .25 && Math.hypot(p.x, p.y) < .75)); return p; };
  const mitoG = new THREE.CapsuleGeometry(.1, .24, 6, 14), nM = 26, nV = 150;
  const mitos = instancias(mitoG, organico(0xe8643a, { borde: 0xffc090, fb: .7, relieve: .5, escala: 26, brillo: .08 }), nM, () => { }, { sombra: false }); mitos.frustumCulled = false;
  const vesis = instancias(new THREE.IcosahedronGeometry(1, 2), organico(0xffffff, { fb: .6, borde: 0xffffff, rug: .25 }), nV, () => { }, { sombra: false }); vesis.frustumCulled = false; colorear(vesis, (i, c) => c.set([0x2f8f9a, 0x6a58b8, 0xc8a040, 0x2a66b0][i % 4]));
  celula.add(mitos, vesis);
  const orgM = Array.from({ length: nM }, () => ({ p: sitio(), r: [R() * 3, R() * 3, R() * 3], f: R() * 7 })), orgV = Array.from({ length: nV }, () => ({ p: sitio(), s: .025 + R() * R() * .075, f: R() * 7 }));

  // ═══════════ Envoltura nuclear (se deshace y se vuelve a formar) ═══════════
  const nucMat = () => { const u = { a: { value: 1 }, roto: { value: 0 } }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'varying vec3 vN,vV,vO;void main(){vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vV,vO;uniform float a,roto;${GLSL_RUIDO}
    void main(){float n=vnoise(vO*4.5);if(n<roto*1.08-.04)discard;float borde=smoothstep(roto*1.08+.07,roto*1.08-.04,n)*step(.001,roto);vec3 v=normalize(vV),N=normalize(vN);if(!gl_FrontFacing)N=-N;float f=pow(1.-abs(dot(N,v)),2.2);
      vec3 q=vO*9.;vec3 i=floor(q),d=fract(q)-.5;float poro=smoothstep(.24,.12,length(d))*step(.62,h31(i));
      vec3 c=mix(vec3(.2,.1,.5),vec3(.75,.55,1.4),f)+poro*vec3(.9,.7,1.6)+borde*vec3(2.5,1.4,3.);gl_FragColor=vec4(c,clamp((.07+f*.65+poro*.3+borde*.8)*a,0.,.9));}` }); mat.userData.u = u; return mat; };
  const nucG = new THREE.SphereGeometry(1, 64, 48);
  const nucleos = Array.from({ length: 5 }, () => { const g = new THREE.Group(), mat = nucMat(), env = new THREE.Mesh(nucG, mat); env.renderOrder = 4; g.add(env); const nuc = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 4), organico(0x9a5ad8, { opaco: .65, borde: 0xe0b0ff, fb: .9, relieve: .6, escala: 14 })); nuc.position.set(.3, -.22, -.35); g.add(nuc); celula.add(g); g.userData = { mat, nuc }; return g; });
  const ponNucleo = (i, x, y, sx, sy, alfa, roto = 0) => { const g = nucleos[i]; g.visible = alfa > .02 && roto < .98; if (!g.visible) return; g.position.set(x, y, 0); g.children[0].scale.set(sx, sy, sx * .9); g.userData.mat.userData.u.a.value = alfa; g.userData.mat.userData.u.roto.value = roto; g.userData.nuc.visible = alfa > .6 && roto < .2; g.userData.nuc.scale.setScalar(sx / 1.8); };

  // ═══════════ Cromátidas: de un hilo larguísimo y enredado a un bastón corto y grueso ═══════════
  const NS = 110, NL = 12;
  const cromMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .7, clearcoatRoughness: .25 });
  cromMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.2);totalEmissiveRadiance+=diffuseColor.rgb*(.2+fr*.9);'); };
  const cromatidasM = [];
  for (let i = 0; i < 4; i++) for (const h of [0, 1]) {
    const g = new THREE.BufferGeometry(), n = (NS + 1) * (NL + 1), I = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    for (let s = 0; s < NS; s++) for (let l = 0; l < NL; l++) { const a = s * (NL + 1) + l, b = a + NL + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(I);
    const o = new THREE.Mesh(g, cromMat); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; celula.add(o);
    // hilo de cromatina: suma de ondas al azar dentro del núcleo
    const S = azar(100 + i * 7), onda = Array.from({ length: 3 }, () => Array.from({ length: 4 }, (_, k) => [(.62 / (k * .75 + 1)) * (S() < .5 ? -1 : 1), 1.2 + k * 2.1 + S() * 1.6, S() * 7]));
    const base = [[-.65, .62, .1], [.6, .5, -.25], [-.5, -.65, -.1], [.55, -.6, .2]][i];
    const hilo = Array.from({ length: NS + 1 }, (_, s) => { const u = s / NS; return [0, 1, 2].map(e => base[e] + onda[e].reduce((a, [A, f, ph]) => a + A * Math.sin(u * f * 3.14 + ph), 0) * (e === 2 ? .65 : .8)); });
    cromatidasM.push({ i, h, o, g, hilo, firma: '', punto: new Float32Array((NS + 1) * 3), cen: V() });
  }
  const tangente = V(), normalT = V(), binormal = V(), tmp = V(), ejeX = V(), ejeY = V(), ejeZ = V(), pTmp = V();
  const colA = C(0), colB = C(0);
  /** Dibuja una cromátida. p: {pos, q, cond, rep, lado, doblez, visible, cruce} */
  function trazar(cr, p, t) {
    const { i, h, g, hilo, punto } = cr, L = LARGO[i], cen = CEN[i], lado = h ? 1 : -1;
    const P = g.attributes.position, N = g.attributes.normal, Col = g.attributes.color, cond = p.cond;
    ejeX.set(1, 0, 0).applyQuaternion(p.q); ejeY.set(0, 1, 0).applyQuaternion(p.q); ejeZ.set(0, 0, 1).applyQuaternion(p.q);
    const rep = h ? p.rep : 1; cr.o.visible = rep > .02; if (!cr.o.visible) return;
    colA.set(COLOR[i]); colB.set(COLOR[i ^ 1]);
    for (let s = 0; s <= NS; s++) {
      const u = s / NS, d = u - cen;
      // bastón condensado
      const junta = Math.min(1, Math.abs(d) * 4.5), x = lado * (p.sep * (.1 + .055 * junta + Math.abs(d) * .13) * (h ? rep : rep)) - p.doblez * p.lado * Math.abs(d) ** 1.15 * 1.05, y = d * L * (1 - .16 * p.doblez), z = (.07 * Math.sin(u * 5 + i * 2) + d * d * .25 * (i % 2 ? 1 : -1)) + lado * .012;
      const rx = p.pos.x + ejeX.x * x + ejeY.x * y + ejeZ.x * z, ry = p.pos.y + ejeX.y * x + ejeY.y * y + ejeZ.y * z, rz = p.pos.z + ejeX.z * x + ejeY.z * y + ejeZ.z * z;
      // hilo descondensado, que se enrolla al condensarse
      const q = hilo[s], mov = (1 - cond) * .06, hx = p.nucX + q[0] * p.esc + Math.sin(t * .7 + s * .11 + i) * mov + lado * (1 - rep > .99 ? 0 : .045 * rep * (1 + Math.sin(u * 40))), hy = p.nucY + q[1] * p.esc + Math.cos(t * .6 + s * .09 + h) * mov, hz = q[2] * p.esc + lado * .03 * rep;
      const k = cond * cond * (3 - 2 * cond), rizo = Math.sin(Math.PI * k) * .17;
      punto[s * 3] = mez(hx, rx, k) + Math.cos(u * 58) * rizo * ejeX.x + Math.sin(u * 58) * rizo * ejeZ.x;
      punto[s * 3 + 1] = mez(hy, ry, k) + Math.cos(u * 58) * rizo * ejeX.y + Math.sin(u * 58) * rizo * ejeZ.y;
      punto[s * 3 + 2] = mez(hz, rz, k) + Math.cos(u * 58) * rizo * ejeX.z + Math.sin(u * 58) * rizo * ejeZ.z;
    }
    normalT.copy(ejeZ);
    for (let s = 0; s <= NS; s++) {
      const u = s / NS, a = Math.max(0, s - 1) * 3, b = Math.min(NS, s + 1) * 3;
      tangente.set(punto[b] - punto[a], punto[b + 1] - punto[a + 1], punto[b + 2] - punto[a + 2]).normalize();
      normalT.addScaledVector(tangente, -normalT.dot(tangente)); if (normalT.lengthSq() < 1e-6) normalT.copy(ejeX); normalT.normalize(); binormal.crossVectors(tangente, normalT);
      const punta = Math.min(1, Math.min(u, 1 - u) / .055), redondo = Math.sqrt(punta * (2 - punta)), cint = 1 - .42 * Math.exp(-(((u - cen) / .055) ** 2));
      const grueso = .128 * cint * (1 + .09 * Math.sin(u * L * 44)) * (1 + .08 * ruido(u * 23, i * 3 + h)), r = mez(.026, grueso * (.55 + .45 * Math.max(p.cond, .2)), cond * cond) * redondo;
      // tras el entrecruzamiento, las puntas de una cromátida de cada homólogo intercambian color
      const cambiado = p.cruce > 0 && h === (i % 2 ? 0 : 1) && u > 1 - .34 * p.cruce;
      const c = cambiado ? colB : colA, banda = .82 + .3 * Math.max(0, Math.sin(u * L * 19 + i * 2)) + (Math.abs(u - cen) < .03 ? .5 : 0);
      for (let l = 0; l <= NL; l++) {
        const an = l / NL * 6.28319, cx = Math.cos(an), cy = Math.sin(an), nx = normalT.x * cx + binormal.x * cy, ny = normalT.y * cx + binormal.y * cy, nz = normalT.z * cx + binormal.z * cy, k = s * (NL + 1) + l;
        P.setXYZ(k, punto[s * 3] + nx * r, punto[s * 3 + 1] + ny * r, punto[s * 3 + 2] + nz * r); N.setXYZ(k, nx, ny, nz); Col.setXYZ(k, c.r * banda, c.g * banda, c.b * banda);
      }
    }
    P.needsUpdate = N.needsUpdate = Col.needsUpdate = true;
    const s = Math.round(cen * NS) * 3; cr.cen.set(punto[s], punto[s + 1], punto[s + 2]);
  }

  // ═══════════ Huso: centrosomas, fibras del cinetocoro y fibras polares ═══════════
  const centG = (() => { const l = []; for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) { const a = k / 9 * 6.283 + j * .17, r = .075 + j * .017; l.push({ geo: new THREE.CylinderGeometry(.011, .011, .27, 6), m: matriz(Math.cos(a) * r, 0, Math.sin(a) * r), color: 0xffe9a0 }); } return unir(l); })();
  const centM = organico(0xffe9a0, { vc: true, fb: .6, borde: 0xffffff }); centM.emissive.set(0x8a6a10); centM.emissiveIntensity = .8;
  const brillo = (color, tam, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(tam); return s; };
  const AST = 34;
  const polos = Array.from({ length: 4 }, (_, n) => {
    const g = new THREE.Group(), c1 = new THREE.Mesh(centG, centM), c2 = new THREE.Mesh(centG, centM); c2.rotation.z = Math.PI / 2; c2.position.set(.19, -.14, 0); c1.rotation.x = .35; g.add(c1, c2, brillo(0xffd870, .95, .65));
    const S = azar(60 + n), pts = [];
    for (let k = 0; k < AST; k++) { let d; do d = V(S() * 2 - 1, S() * 2 - 1, S() * 2 - 1); while (d.length() > 1 || d.length() < .2); d.normalize().multiplyScalar(.45 + S() * .5); pts.push(d.x * .14, d.y * .14, d.z * .14, d.x, d.y, d.z); }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const aster = new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(aster); celula.add(g); return g;
  });
  const NF = 20, NC = 5;
  const fibraMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.75, 1.15, .95), transparent: true, opacity: .75, depthWrite: false });
  const fibraGeo = () => { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NF + 1) * (NC + 1) * 3), 3)); for (let s = 0; s < NF; s++) for (let l = 0; l < NC; l++) { const a = s * (NC + 1) + l, b = a + NC + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(I); return g; };
  const fibras = cromatidasM.map(() => { const o = new THREE.Mesh(fibraGeo(), fibraMat); o.frustumCulled = false; o.renderOrder = 5; const k = brillo(0xfff0b0, .22, .9); celula.add(o, k); return { o, k }; });
  const fa = V(), fb = V(), fm = V();
  function fibra(f, desde, hasta, grosor, t, fase, suelta = 0) {
    const P = f.o.geometry.attributes.position; fm.copy(desde).lerp(hasta, .5); fm.y *= 1.18; fm.z += Math.sin(fase) * .12;
    const punto = (u, q) => q.set(0, 0, 0).addScaledVector(desde, (1 - u) * (1 - u)).addScaledVector(fm, 2 * u * (1 - u)).addScaledVector(hasta, u * u);
    for (let s = 0; s <= NF; s++) {
      const u = s / NF; punto(u, fa); punto(Math.min(1, u + .02), fb); if (u === 1) { punto(.98, fb); fb.subVectors(fa, fb); } else fb.sub(fa); fb.normalize();
      normalT.set(0, 0, 1).addScaledVector(fb, -fb.z).normalize(); binormal.crossVectors(fb, normalT);
      const ondula = suelta * Math.sin(u * 14 - t * 5 + fase) * .13 * u;
      for (let l = 0; l <= NC; l++) { const an = l / NC * 6.283, r = grosor * (1 - .35 * u); P.setXYZ(s * (NC + 1) + l, fa.x + (normalT.x * Math.cos(an) + binormal.x * Math.sin(an)) * r + binormal.x * ondula, fa.y + (normalT.y * Math.cos(an) + binormal.y * Math.sin(an)) * r + binormal.y * ondula, fa.z + (normalT.z * Math.cos(an) + binormal.z * Math.sin(an)) * r); }
    }
    P.needsUpdate = true;
  }
  const NP = 15, polG = new THREE.BufferGeometry(); polG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * NP * 2 * 16 * 3), 3));
  const polares = new THREE.LineSegments(polG, new THREE.LineBasicMaterial({ color: 0x6fd8c0, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false })); polares.frustumCulled = false; celula.add(polares);
  function husoPolar(husos) {
    const P = polG.attributes.position; let n = 0; const S = azar(77);
    for (const [a, b, ancho] of husos) for (let k = 0; k < NP; k++) {
      const an = k / NP * 6.283 + S(), rad = (.35 + S() * .75) * ancho, medio = a.clone().lerp(b, .5), eje = b.clone().sub(a).normalize(), u1 = V(0, 0, 1), u2 = V().crossVectors(eje, u1).normalize();
      medio.addScaledVector(u1, Math.cos(an) * rad * 1.4).addScaledVector(u2, Math.sin(an) * rad * 2);
      let ant = null; for (let s = 0; s <= 16; s++) { const u = s / 16, p = V().addScaledVector(a, (1 - u) ** 2).addScaledVector(medio, 2 * u * (1 - u)).addScaledVector(b, u * u); if (ant && n + 2 <= P.count) { P.setXYZ(n++, ant.x, ant.y, ant.z); P.setXYZ(n++, p.x, p.y, p.z); } ant = p; }
    }
    polG.setDrawRange(0, n); P.needsUpdate = true;
  }
  // aviso del punto de control sobre el cromosoma rezagado
  const alto = rotulo('¡ESPERA!', { tam: .55, fondo: 'rgba(200,30,40,.92)' }), listo = rotulo('¡LISTO!', { tam: .55, fondo: 'rgba(20,140,80,.92)' }), mal = rotulo('ERROR', { tam: .55, fondo: 'rgba(200,30,40,.92)' });
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 10, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .5, .4), transparent: true, opacity: .9, depthWrite: false }));
  for (const s of [alto, listo, mal]) { s.material.depthTest = false; s.renderOrder = 9; s.visible = false; celula.add(s); } anillo.visible = false; celula.add(anillo);

  // ═══════════ Guion: dónde está cada cosa según el avance ═══════════
  const S0 = [[-.65, .6, .1], [.6, .55, -.2], [-.45, -.65, 0], [.6, -.55, .2]].map(p => V(...p));
  const Q0 = [[.3, .2, .8], [-.4, .5, -.7], [.2, -.3, 1.25], [.5, .4, -1.3]].map(r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)));
  const QY = new THREE.Quaternion(), QH = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2); // QH: eje largo horizontal
  let reloj = 0;

  function guion(t) {
    const a = m.fase, mito = m.tipo === 'mitosis', fallo = m.fallo, e = enganche(m);
    const husos = [], cr = [], fib = [];
    let q1 = 0, q2 = 0, c1 = 0, c2 = 0;
    const polo = (n, x, y, vis) => { polos[n].visible = vis > .02; polos[n].position.set(x, y, 0); polos[n].scale.setScalar(Math.max(.05, vis)); return polos[n].position; };
    polos.forEach(p => p.visible = false);
    if (mito) {
      const cond = suave(.19, .36, a) * (1 - .93 * suave(.73, .87, a)), placa = suave(.27, .43, a), u = suave(HITOS.mitosis.anafase, .72, a), tel = suave(.71, .82, a), q = suave(.83, .96, a);
      const estira = .55 * u; q1 = q; c1 = mez(estira, C1, q);
      const sep = mez(0, 2.15, u), xg = mez(sep, C1, q);
      // membrana
      moldear(lobulos[0], c1, mez(R0, R1, q), mez(1.1, .04, q), 'x', 0, 0, 1); moldear(lobulos[1], c1, mez(R0, R1, q), mez(1.1, .04, q), 'x', 0, 0, -1); lobulos[2].grupo.visible = lobulos[3].grupo.visible = false;
      // husos y núcleos
      // el centrosoma se duplica y los dos viajan desde arriba del núcleo hasta polos opuestos
      const viaje = suave(.17, .34, a), vh = suave(.2, .3, a) * (1 - suave(.8, .9, a)), px = mez(mez(.28, POLO, viaje), POLO, suave(.22, .38, a)) + .35 * u, py = mez(2.2, 0, viaje), zc = mez(1.2, 0, viaje);
      const pa = polo(0, -mez(px, xg + 1.65, tel), py + zc * .2, Math.max(1 - suave(.86, .95, a), .6)), pb = polo(1, mez(px, xg + 1.65, tel), py + zc * .2, Math.max(1 - suave(.86, .95, a), .6));
      if (vh > .05) husos.push([pa.clone(), pb.clone(), 1.25 * vh]);
      ponNucleo(0, 0, 0, 1.85, 1.75, 1 - suave(.33, .36, a), suave(.28, .36, a));
      const nf = suave(.75, .86, a); ponNucleo(1, -xg, 0, mez(.75, 1.18, nf), mez(.9, 1.18, nf), nf); ponNucleo(2, xg, 0, mez(.75, 1.18, nf), mez(.9, 1.18, nf), nf); ponNucleo(3, 0, 0, 1, 1, 0); ponNucleo(4, 0, 0, 1, 1, 0);
      for (const c of cromatidasM) {
        const { i, h } = c, lado = h ? 1 : -1, tarde = i === 1, k = tarde ? e : 1;
        const pos = S0[i].clone(), quat = Q0[i].clone();
        const en = V(0, ALTURA[i], i % 2 ? -.12 : .12);
        if (tarde && k < 1) { en.lerp(V(1.35, -.75, 1.05), 1 - k); }
        pos.lerp(en, placa); quat.slerp(tarde && k < 1 ? QY.clone().slerp(Q0[i], 1 - k) : QY, placa);
        // anafase: cada cromátida hacia su polo (si falló, las dos al mismo)
        let dest = lado, juntas = 0; if (tarde && fallo) { dest = 1; juntas = 1; }
        let doblez = suave(.545, .6, a) * (1 - suave(.72, .8, a));
        if (u > 0 || a >= HITOS.mitosis.anafase) {
          const fin = V(dest * xg, ALTURA[i] * mez(.86, .34, tel), 0);
          if (juntas) fin.y += lado * .34 * u;
          pos.lerp(fin, u);
          if (tel > 0) quat.slerp(Q0[(i + h * 2) % 4], tel * .55);
        }
        const separadas = u > .001;
        // cuando ya son cromosomas sueltos, cada cromátida se centra en su sitio
        const sepI = separadas ? 1 - suave(0, .25, u) * (juntas ? .4 : 1) : 1;
        cr.push({ pos, q: quat, cond, rep: suave(.04, .14, a), lado: dest, doblez: separadas ? doblez * (juntas ? .4 : 1) : 0, sep: sepI, cruce: 0, nucX: separadas ? dest * xg : 0, nucY: 0, esc: mez(1, .62, suave(.6, .8, a)) });
        // fibra hacia el polo de su lado (la del rezagado aún va buscando)
        const polF = (tarde && fallo) ? pb : (lado < 0 ? pa : pb), largoF = suave(.27, .37, a), atado = tarde ? k : 1;
        fib.push(vh > .05 && largoF > .02 ? { polo: polF, k: largoF * mez(.55, 1, atado), suelta: 1 - atado, grosor: .02 * vh } : null);
      }
    } else {
      const cond = suave(.08, .19, a) * (1 - .25 * suave(.43, .5, a) * (1 - suave(.53, .6, a))) * (1 - .92 * suave(.8, .92, a)), par = suave(.12, .2, a), placa = suave(.2, .29, a), u = suave(HITOS.meiosis.anafase, .42, a), q = suave(.43, .52, a), u2 = suave(.69, .78, a), qq = suave(.81, .96, a), pl2 = suave(.54, .63, a);
      q1 = q; q2 = qq; c1 = mez(.55 * u, C1, q); c2 = mez(.5 * u2, C2, qq);
      const xg = mez(2.1 * u, C1, q), yg = mez(1.3 * u2, C2, qq);
      if (qq <= 0 && u2 <= 0) { moldear(lobulos[0], c1, mez(R0, R1, q), mez(1.1, .04, q), 'x', 0, 0, 1); moldear(lobulos[1], c1, mez(R0, R1, q), mez(1.1, .04, q), 'x', 0, 0, -1); lobulos[2].grupo.visible = lobulos[3].grupo.visible = false; }
      else { let n = 0; for (const sx of [-1, 1]) for (const sy of [1, -1]) moldear(lobulos[n++], c2, mez(R1, R2, qq), mez(.9, .04, qq), 'y', sx * C1, 0, sy); }
      // husos
      const vh1 = suave(.1, .2, a) * (1 - suave(.43, .5, a)), vh2 = suave(.52, .6, a) * (1 - suave(.8, .88, a));
      if (a < .52) { const viaje = suave(.09, .22, a), px = mez(.28, POLO, viaje) + .35 * u, py = mez(2.3, 0, viaje); const pa = polo(0, -px - q * 1.4, py, .8), pb = polo(1, px + q * 1.4, py, .8); if (vh1 > .05) husos.push([pa.clone(), pb.clone(), 1.2 * vh1]); }
      else { let n = 0; for (const sx of [-1, 1]) { const py = mez(1.75, 2.05, suave(.54, .64, a)); const vis = mez(1, .6, suave(.82, .94, a)), pa = polo(n++, sx * C1, mez(py, yg + 1.1, suave(.76, .85, a)), vis), pb = polo(n++, sx * C1, -mez(py, yg + 1.1, suave(.76, .85, a)), vis); if (vh2 > .05) husos.push([pa.clone(), pb.clone(), .8 * vh2]); } }
      ponNucleo(0, 0, 0, 1.9, 1.8, 1 - suave(.2, .23, a), suave(.16, .23, a));
      const nf1 = suave(.43, .49, a) * (1 - suave(.53, .58, a)); const nf2 = suave(.82, .92, a);
      if (a < .7) { ponNucleo(1, -xg, 0, .95, 1.15, nf1 * .8, suave(.53, .58, a)); ponNucleo(2, xg, 0, .95, 1.15, nf1 * .8, suave(.53, .58, a)); ponNucleo(3, 0, 0, 1, 1, 0); ponNucleo(4, 0, 0, 1, 1, 0); }
      else { let n = 1; for (const sx of [-1, 1]) for (const sy of [1, -1]) ponNucleo(n++, sx * C1, sy * yg, .95, .85, nf2); }
      for (const c of cromatidasM) {
        const { i, h } = c, lado = h ? 1 : -1, homo = i % 2 ? 1 : -1, largo = i < 2;
        const pos = S0[i].clone(), quat = Q0[i].clone();
        pos.lerp(V(homo * .33 + (largo ? -.15 : .15), largo ? .62 : -.72, 0), par); quat.slerp(QY, par);
        pos.lerp(V(homo * .34, largo ? 1.05 : -.95, 0), placa);
        let dest = LADO[i]; if (fallo && largo) dest = 1;
        pos.lerp(V(dest * xg, (largo ? .6 : -.65) + (fallo && largo ? homo * .45 : 0), 0), u);
        let doblez = suave(.34, .38, a) * (1 - suave(.42, .47, a)) * .5, sepI = 1, ladoD = dest;
        const celdaX = dest * xg;
        if (pl2 > 0) { // meiosis II: huso vertical en cada célula
          const n = fallo ? (dest > 0 ? (i === 0 ? -1 : i === 1 ? .15 : 1.1) : 0) : (largo ? -.5 : .75);
          pos.lerp(V(celdaX + n * (fallo ? .85 : 1), 0, fallo && i === 1 ? .35 : 0), pl2); quat.slerp(QH, pl2);
        }
        if (u2 > 0) { pos.lerp(V(celdaX + (pos.x - celdaX) * mez(1, .45, suave(.76, .86, a)), lado * yg, pos.z), u2); sepI = 1 - suave(0, .25, u2); doblez = suave(.7, .74, a) * (1 - suave(.78, .84, a)); ladoD = lado; const tel = suave(.78, .9, a); quat.slerp(Q0[(i + h) % 4], tel * .5); }
        cr.push({ pos, q: quat, cond, rep: suave(.02, .09, a), lado: pl2 > .5 ? -ladoD : ladoD, doblez, sep: sepI, cruce: suave(.16, .2, a), nucX: u > 0 ? celdaX : 0, nucY: u2 > 0 ? lado * yg : 0, esc: mez(1, .5, suave(.4, .8, a)), voltear: pl2 });
        if (pl2 > .5 && u2 > 0) cr.at(-1).pos.y = mez(0, lado * yg, u2);
        // fibras
        if (a < .52) { const v = (a < .33 ? suave(.2, .28, a) : 1) * vh1; const p = polos[dest < 0 ? 0 : 1].position; fib.push(v > .05 && h === 0 ? { polo: p, k: 1, suelta: 0, grosor: .022 * v } : (fallo && largo && v > .05 ? null : null)); if (v > .05 && h === 1) fib[fib.length - 1] = { polo: p, k: 1, suelta: 0, grosor: .022 * v }; }
        else { const n = (dest < 0 ? 0 : 2) + (lado > 0 ? 0 : 1); const v = vh2 * suave(.55, .63, a); fib.push(v > .05 ? { polo: polos[n].position, k: 1, suelta: 0, grosor: .018 * v } : null); }
      }
    }
    // en meiosis II, la cromátida h=1 debe ir hacia arriba
    if (!mito && a >= .54) for (let n = 0; n < cr.length; n++) if (cr[n].voltear > .5) cr[n].sep *= -1;
    cromatidasM.forEach((c, n) => trazar(c, cr[n], t));
    cromatidasM.forEach((c, n) => { const f = fib[n], F = fibras[n]; F.o.visible = F.k.visible = !!f && c.o.visible; if (!F.o.visible) return; pTmp.copy(f.polo).lerp(c.cen, f.k); fibra(F, f.polo, pTmp, f.grosor, t, n * 1.7, f.suelta); F.k.position.copy(c.cen); F.k.position.z += .14; F.k.visible = f.suelta < .05; });
    husoPolar(husos);
    // orgánulos: se van con su célula
    const donde = (p, f, out) => {
      out.copy(p).multiplyScalar(R0 * .93);
      const sx = p.x < 0 ? -1 : 1, q = q1; out.x = mez(out.x * (1 + .12 * suave(0, 1, c1 * 2) * (1 - q)), sx * C1 + (p.x - sx * .42) * R1 * .95, q); out.y = mez(out.y, p.y * R1 * .9, q); out.z = mez(out.z, p.z * R1 * .85, q);
      if (q2 > 0) { const sy = p.y < 0 ? -1 : 1, cx = sx * C1; out.x = mez(out.x, cx + (out.x - cx) * R2 / R1, q2); out.y = mez(out.y, sy * C2 + (p.y - sy * .4) * R2 * .95, q2); out.z *= mez(1, R2 / R1, q2); }
      out.x += Math.sin(t * .4 + f) * .06; out.y += Math.cos(t * .33 + f * 2) * .06; return out;
    };
    orgM.forEach((o, i) => { donde(o.p, o.f, tmp); mitos.setMatrixAt(i, matriz(tmp.x, tmp.y, tmp.z, o.r[0], o.r[1] + Math.sin(t * .3 + o.f) * .3, o.r[2])); }); mitos.instanceMatrix.needsUpdate = true;
    orgV.forEach((o, i) => { donde(o.p, o.f, tmp); vesis.setMatrixAt(i, matriz(tmp.x, tmp.y, tmp.z, 0, 0, 0, o.s)); }); vesis.instanceMatrix.needsUpdate = true;
    // avisos del punto de control
    const H = HITOS[m.tipo], rez = cromatidasM[2], enMeta = a >= H.metafase && a < H.anafase;
    alto.visible = listo.visible = mal.visible = anillo.visible = false;
    if (mito && enMeta && (e < .98 || (m.control && m.revisado && m.corriendo))) { const s = e < .98 ? (m.control ? alto : null) : listo; if (s) { s.visible = true; s.position.copy(rez.cen).add(tmp.set(.75, .55, .3)); } anillo.visible = e < .98; anillo.position.copy(rez.cen); anillo.scale.setScalar(1 + Math.sin(t * 7) * .12); anillo.material.color.setRGB(3, .5, .4); }
    else if (m.fallo && a >= H.anafase && a < (mito ? .8 : .45)) { mal.visible = true; mal.position.set(mito ? 2.1 : 2.1, 2.35, 1); }
  }

  // ═══════════ Cámaras y puntos ═══════════
  const camaras = {
    inicio: { pos: [1.35, 1.45, 11.1], mira: [0, 0, 0], fov: 40 },
    nucleo: { pos: [.9, .9, 7.6], mira: [0, 0, 0], fov: 40 },
    huso: { pos: [-1.4, 3, 10.4], mira: [0, 0, 0], fov: 40 },
    hijas: { pos: [0, 1.2, 15], mira: [0, 0, 0], fov: 40 }
  };
  const P = {
    cromosoma: () => { const c = cromatidasM[0].cen; return [c.x, c.y + .35, c.z + .2]; },
    huso: () => polos[1].visible ? [polos[1].position.x * .55, polos[1].position.y * .55 - .35, .5] : [1, -.5, .5],
    centriolo: () => polos[0].visible ? [polos[0].position.x, polos[0].position.y + .3, .2] : [-2, 1, .5],
    membrana: () => [mez(-R0 * .68, -C1 - R1 * .68, suave(.83, .96, m.fase)), -2, .6]
  };
  const punto = (id, n, cam) => ({ id, n, p: P[id], cam });

  let visto = '';
  function anunciar() {
    const f = faseDe(m.tipo, m.fase); const clave = m.tipo + f.nombre;
    if (clave === visto) return; const primera = !visto; visto = clave; if (primera) return;
    audio.efecto(f.nombre.startsWith('anafase') ? 'enlace' : f.nombre.startsWith('citocinesis') ? 'burbuja' : 'toque');
    if (m.fallo && f.nombre.startsWith('anafase') && (f.nombre === 'anafase' || f.nombre === 'anafase I')) { audio.efecto('error'); avisar('Sin punto de control la célula no esperó: un cromosoma se fue al lado equivocado.', 5); return; }
    if (f.i === FASES[m.tipo].length - 1 && m.fase >= HITOS[m.tipo].cortes.at(-1)) return;
    avisar(`${f.nombre[0].toUpperCase() + f.nombre.slice(1)}: ${f.detalle}.`, 3);
  }
  let terminado = false;
  function terminar() {
    const s = estadoModelo(m), fin = m.fase >= HITOS[m.tipo].cortes.at(-1);
    if (fin && !terminado) { audio.efecto(m.fallo ? 'error' : 'logro'); avisar(m.fallo ? `Quedaron células con ${s.reparto.join(', ')} cromosomas: el reparto salió mal.` : m.tipo === 'mitosis' ? '¡Dos células hijas iguales, cada una con 4 cromosomas!' : '¡Cuatro células con 2 cromosomas, todas distintas entre sí!', 5); }
    terminado = fin;
  }

  // la vista general se aleja cuando hay más células
  let nCel = 0;
  function encuadre() {
    const n = estadoModelo(m).celulas; if (n === nCel) return; nCel = n; const d = n === 1 ? 11.1 : n === 2 ? 12.6 : 14.2;
    const volver = esc.toma === camaras.inicio && esc.mundo; camaras.inicio.pos = [d * .12, d * .13, d * .985]; if (volver) esc.ir(camaras.inicio);
  }
  function cambio() { guion(reloj); encuadre(); anunciar(); terminar(); }
  guion(0); encuadre(); anunciar();

  return {
    ambiente: 'fluido', valores: m, camaras,
    puntos: [punto('cromosoma', 'Cromosoma', 'nucleo'), punto('huso', 'Huso mitótico', 'huso'), punto('centriolo', 'Centríolos', 'huso'), punto('membrana', 'Membrana', 'hijas')],
    controles: [{ id: 'tipo', t: 'o', n: 'Tipo de división', op: [['mitosis', 'Mitosis'], ['meiosis', 'Meiosis']] }, { id: 'dividir', t: 'b', n: '¡Dividir!', pri: 1 }, { id: 'fase', t: 'r', n: 'Avance paso a paso', min: 0, max: 1, paso: .005, pct: 1 }, { id: 'control', t: 's', n: 'Puntos de control' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 }],
    poner(k, v) {
      const antes = m.control;
      if (!ajustar(m, k, v)) return;
      if (k === 'tipo') { visto = ''; audio.efecto('toque'); cambio(); esc.ir(camaras.inicio); return; }
      if (k === 'reiniciar') { visto = ''; audio.efecto('toque'); cambio(); esc.ir(camaras.inicio); return; }
      if (k === 'dividir') { audio.efecto('burbuja'); avisar(m.tipo === 'mitosis' ? '¡A dividirse! Primero la célula copia su ADN.' : 'Meiosis: se copia el ADN una vez y la célula se divide dos veces.', 3); }
      if (k === 'control' && antes !== m.control) { audio.efecto('clic'); avisar(m.control ? 'Puntos de control activados: la célula revisa que todo esté enganchado antes de separar.' : 'Sin puntos de control. Fíjate en lo que pasa con un cromosoma rezagado.', 5); }
      cambio();
    },
    estado: () => estadoModelo(m),
    lecturas() {
      const s = estadoModelo(m), r = s.reparto;
      return [['Fase', s.fase], ['Cromosomas por célula', r.every(x => x === r[0]) ? String(r[0]) : r.join(' y ')], ['Cromátidas (ADN) por célula', String(s.cromatidas)], ['Células', String(s.celulas)], ['Divisiones', String(s.divisiones)], ['Errores de reparto', String(s.errores)]];
    },
    grafica: {
      titulo: 'ADN en cada célula', leyenda: [['cromátidas por célula', '#6fd8ff'], ['ahora', '#ffd870']],
      dibujar(g, w, h) {
        const x = a => 22 + a * (w - 28), y = n => h - 16 - n / 9 * (h - 22), copia = { ...m, fallo: false };
        g.font = '11px Figtree,sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
        for (const n of [2, 4, 8]) { g.fillStyle = 'rgba(255,255,255,.65)'; g.fillText(n, 14, y(n)); g.strokeStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(22, y(n)); g.lineTo(w - 6, y(n)); g.stroke(); }
        g.strokeStyle = '#6fd8ff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 200; i++) { copia.fase = i / 200; const n = cromatidas(copia); i ? g.lineTo(x(i / 200), y(n)) : g.moveTo(x(0), y(n)); } g.stroke();
        g.fillStyle = '#ffd870'; g.beginPath(); g.arc(x(m.fase), y(cromatidas({ ...m, fallo: false })), 5, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.textAlign = 'center'; g.fillText('tiempo →', w / 2, h - 5);
      }
    },
    tocar(ray) {
      const zonas = [['cromosoma', cromatidasM.filter(c => c.o.visible).map(c => c.cen), .45], ['centriolo', polos.filter(p => p.visible).map(p => p.position), .5], ['huso', polos[0].visible && polos[1].visible ? [.3, .7].map(u => polos[0].position.clone().lerp(polos[1].position, u).add(V(0, -.7, 0))) : [], .6]];
      for (const [id, pts, r] of zonas) if (pts.some(p => ray.ray.distanceSqToPoint(tmp.copy(p).add(celula.position)) < r * r)) { audio.efecto('burbuja'); return id; }
      if (lobulos.some(l => l.grupo.visible && ray.intersectObject(l.grupo.children[1], false).length)) { audio.efecto('burbuja'); return 'membrana'; }
    },
    alIr() { },
    foco: () => esc.orb.d,
    tick(dt, t) {
      reloj = esc.quieto ? 0 : t; uM.t.value = reloj; motas.userData.u.t.value = reloj;
      const ev = paso(m, dt);
      if (ev === 'esperando') { audio.efecto('error'); avisar('Punto de control: un cromosoma todavía no está enganchado. La célula espera.', 3); }
      if (ev === 'reparado') { audio.efecto('logro'); avisar('¡Enganchado! Ahora sí se pueden separar.', 2.5); }
      anillo.lookAt(esc.camara.position);
      cambio();
    }
  };
}
