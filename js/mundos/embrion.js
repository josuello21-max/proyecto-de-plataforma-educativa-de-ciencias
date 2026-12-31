// Del óvulo al nacimiento, en estilo de ilustración médica: fecundación, divisiones, implantación y desarrollo en el saco amniótico.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, suave, fmt, organico, texturaPunto, lienzo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { medidas, dia, crearEmbarazo, fecundar, ponerSemana, estadoEmbarazo } from '../modelos/embrion.js';

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(17);
  escena.background = C(0x14060a); escena.add(fondo(0x14060c, 0x4a1a22, 0x6a3420, .85));
  escena.environment = esc.entorno({ arriba: 0xd8b0a8, abajo: 0x3a1014, luces: [[6, 7, 9, 6, 5, 0xfff0e2, 13], [-9, 2, 2, 3, 8, 0xff8a6a, 6], [3, -5, -8, 7, 4, 0xffb080, 7]], fuerza: .5 }); escena.environmentIntensity = .7;
  const sol = new THREE.DirectionalLight(0xffeadc, 2.3); sol.position.set(4, 6, 8); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 24 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .035; sol.shadow.radius = 4;
  const contra = new THREE.DirectionalLight(0xff9a70, 2.1); contra.position.set(-6, 3, -5); const frio = new THREE.DirectionalLight(0x9ab0ff, .5); frio.position.set(-5, -2, 6);
  escena.add(sol, contra, frio, new THREE.HemisphereLight(0xffd8cc, 0x40141a, .45));
  esc.bloom.strength = .3; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .72; esc.dof.uniforms.uAp.value = .3;
  const uT = { value: 0 };

  /** Membrana translúcida: casi invisible de frente, luminosa en el borde; ondea suavemente. */
  function membrana(geo, color, { a = .03, b = .5, pot = 2.4, onda = 0, lado = THREE.FrontSide } = {}) {
    const u = { c: { value: C(color) }, a: { value: a }, b: { value: b }, p: { value: pot }, o: { value: onda }, k: { value: 1 }, t: uT };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: lado, uniforms: u,
      vertexShader: 'varying vec3 n,v,q;uniform float t,o;void main(){vec3 p=position;p+=normal*o*(sin(p.x*2.1+t*.7)*sin(p.y*1.7-t*.5)+.5*sin(p.z*3.3+t));q=p;vec4 m=modelViewMatrix*vec4(p,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 n,v,q;uniform vec3 c;uniform float a,b,p,k,t;void main(){vec3 N=normalize(n),E=normalize(v);float f=pow(clamp(1.-abs(dot(N,E)),0.,1.),p);float br=pow(max(dot(N,normalize(vec3(.4,.6,.7))),0.),40.);float vt=.85+.15*sin(q.x*7.+sin(q.y*5.+t*.3)*2.)*sin(q.z*6.+q.y*3.);gl_FragColor=vec4(c*(.55+f*.8)+br*.9,clamp((a+f*b*vt+br*.35)*k,0.,.95));}' }));
    m.userData.u = u; return m;
  }
  const rugosa = (geo, k, amp) => { const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + fbm(v.x * k, v.y * k, v.z * k, 3) * amp; p.setXYZ(i, v.x * n, v.y * n, v.z * n); } geo.computeVertexNormals(); return geo; };

  // ═════ Etapa microscópica: óvulo, fecundación y primeras divisiones ═════
  const micro = new THREE.Group(); escena.add(micro);
  const ovo = new THREE.Group(); micro.add(ovo);                              // todo lo que se hunde al implantarse
  const zona = membrana(rugosa(new THREE.SphereGeometry(1.95, 96, 64), 1.6, .012), 0xcfe6ff, { a: .07, b: .75, pot: 2.2 }); zona.renderOrder = 6;
  const zona2 = membrana(new THREE.SphereGeometry(1.74, 64, 48), 0xbfd8ff, { a: .0, b: .35, pot: 3, lado: THREE.BackSide }); zona2.renderOrder = 3; ovo.add(zona, zona2);
  const citoM = organico(0xd98a5a, { borde: 0xffd9a8, fb: .75, rug: .42, capa: .6, relieve: .05, escala: 5, brillo: .05 });
  const ovocito = new THREE.Mesh(rugosa(new THREE.IcosahedronGeometry(1.55, 24), 1.3, .025), citoM); ovocito.userData.id = 'ovulo'; ovocito.castShadow = ovocito.receiveShadow = true; ovo.add(ovocito);
  const granos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), organico(0xf0b070, { borde: 0xffe8c0, fb: .5, brillo: .12 }), 420); ovo.add(granos);
  { const v = V(); for (let i = 0; i < 420; i++) { v.set(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(1.545); granos.setMatrixAt(i, matriz(v.x, v.y, v.z, 0, 0, 0, .018 + R() * .035)); } }
  const polar = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 18).scale(1.2, .75, 1), organico(0xe8b890, { borde: 0xfff0d8, fb: .6 })); polar.position.set(.55, 1.6, .42); polar.lookAt(0, 0, 0); ovo.add(polar);
  const pronM = () => organico(0x9a5aa8, { borde: 0xf0c8ff, fb: .8, brillo: .35 });
  const pron = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.36, 32, 24), pronM()); ovo.add(m); return m; });

  // Corona radiada: miles de células foliculares; aquí unos cientos, abiertas hacia quien mira
  const coronaG = new THREE.Group(); ovo.add(coronaG);
  const celF = []; { let i = 0; while (celF.length < 520 && i++ < 4000) { const v = V(R() - .5, R() - .5, R() - .5); if (v.lengthSq() > .25) continue; v.normalize(); if (v.z > .42) continue; celF.push({ v, r: 2.12 + Math.pow(R(), 1.6) * .75, s: .8 + R() * .5, a: R() * 6 }); } }
  const corM = organico(0xe0a890, { borde: 0xffe8d8, fb: .65, rug: .5 }), nucF = organico(0x8a4a8a, { borde: 0xd8a8f0, fb: .6, brillo: .2 });
  const corona = new THREE.InstancedMesh(rugosa(new THREE.CapsuleGeometry(.085, .17, 4, 10), 6, .14), corM, celF.length), coronaN = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 1), nucF, celF.length); corona.frustumCulled = coronaN.frustumCulled = false; corona.castShadow = corona.receiveShadow = true; coronaG.add(corona, coronaN);
  const arriba = V(0, 1, 0), q = new THREE.Quaternion(), M = matriz(), tmp = V(), tmp2 = V(), tmp3 = V();
  function ponerCorona(disp) { celF.forEach((c, i) => { q.setFromUnitVectors(arriba, c.v); const r = c.r + disp * (1.6 + c.a * .3), s = c.s * (1 - suave(.3, 1, disp)); corona.setMatrixAt(i, M.compose(tmp.copy(c.v).multiplyScalar(r), q, tmp2.setScalar(s))); coronaN.setMatrixAt(i, M.compose(tmp.copy(c.v).multiplyScalar(r + .06), q, tmp2.setScalar(s))); }); corona.instanceMatrix.needsUpdate = coronaN.instanceMatrix.needsUpdate = true; }

  // Espermatozoides: cabeza, pieza intermedia y flagelo que ondula (a escala respecto del óvulo)
  const NE = 70;
  const gEsp = (() => {
    const P = [], N = [], I = [], add = (g, m) => { g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } for (const k of g.index ? g.index.array : [...Array(p.count).keys()]) I.push(base + k); };
    add(new THREE.SphereGeometry(1, 20, 14), matriz(0, 0, 0, 0, 0, 0, .12, .085, .055));
    add(new THREE.CylinderGeometry(.034, .024, .2, 10, 4).rotateZ(-Math.PI / 2), matriz(-.2, 0, 0));
    add(new THREE.CylinderGeometry(.018, .005, 1.05, 7, 44).rotateZ(-Math.PI / 2), matriz(-.82, 0, 0));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  })();
  const aF = new Float32Array(NE); for (let i = 0; i < NE; i++) aF[i] = R() * 20; gEsp.setAttribute('aF', new THREE.InstancedBufferAttribute(aF, 1));
  const espM = organico(0xd8e8f4, { borde: 0xa8d8ff, fb: .7, brillo: .16, rug: .3 }); { const base = espM.onBeforeCompile; espM.onBeforeCompile = s => { base(s); s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aF;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat cola=smoothstep(-.1,-1.3,position.x);transformed.y+=sin(position.x*6.5+uT*13.+aF)*(.012+.16*cola);transformed.z+=cos(position.x*6.5+uT*13.+aF)*.05*cola;'); }; espM.customProgramCacheKey = () => 'esperma'; }
  const esperma = new THREE.InstancedMesh(gEsp, espM, NE); esperma.frustumCulled = false; micro.add(esperma);
  const esp = Array.from({ length: NE }, (_, i) => { let v; do v = V(R() - .5, R() - .5, R() - .5); while (v.lengthSq() > .25 || v.lengthSq() < .01); v.normalize(); if (i < 36) { v.z *= .35; v.normalize(); } return { v, fase: R(), vel: .035 + R() * .045, lejos: 3.4 + R() * 3, a: R() * 6, roll: R() * 6 }; });
  const elegido = V(-.8, .35, .5).normalize();
  const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffe0a0, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); destello.renderOrder = 9; micro.add(destello);

  // Blastómeros (2 … 32) y blastocisto
  const empaque = n => { // puntos repartidos en una bola por repulsión
    const p = Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = n > 4 ? Math.cbrt((i * 7 % n + .5) / n) : .6; return V(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k); });
    if (n === 2) return [V(-.5, .08, 0), V(.5, -.08, 0)];
    if (n === 4) return [V(-.48, .38, .12), V(.5, .34, -.15), V(.05, -.45, .45), V(-.02, -.3, -.52)];
    for (let it = 0; it < 120; it++) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) if (i !== j) { tmp.subVectors(p[i], p[j]); const d = tmp.length() || 1e-3, min = 2.05 / Math.cbrt(n); if (d < min) p[i].addScaledVector(tmp, (min - d) / d * .25); } const l = p[i].length(), tope = 1 - .8 / Math.cbrt(n); if (l > tope) p[i].multiplyScalar(tope / l); }
    return p;
  };
  const PACK = {}; for (const n of [2, 4, 8, 16, 32]) PACK[n] = empaque(n);
  const gCel = rugosa(new THREE.IcosahedronGeometry(1, 16), 1.7, .03), gNuc = new THREE.SphereGeometry(1, 20, 14);
  const celM = organico(0xe29a6c, { borde: 0xffe2c0, fb: .8, rug: .36, capa: .7, relieve: .04, escala: 6, brillo: .04, opaco: .88 }), nucC = organico(0x8a4a9a, { borde: 0xe8c0ff, fb: .7, brillo: .3 });
  const blastomeros = Array.from({ length: 32 }, () => { const g = new THREE.Group(), c = new THREE.Mesh(gCel, celM), n = new THREE.Mesh(gNuc, nucC); n.scale.setScalar(.27); n.position.z = .84; c.castShadow = c.receiveShadow = true; c.userData.id = 'ovulo'; g.add(c, n); g.visible = false; ovo.add(g); return g; });
  const blasto = new THREE.Group(); ovo.add(blasto);
  const trofoM = organico(0xe8a878, { borde: 0xfff0d0, fb: .85, rug: .35, capa: .8, brillo: .03 }), icmM = organico(0xa86ac0, { borde: 0xf0d0ff, fb: .7, rug: .4, brillo: .1 });
  const trofo = []; for (let i = 0; i < 170; i++) { const y = 1 - (i + .5) / 170 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; const v = V(Math.cos(a) * r, y, Math.sin(a) * r); if (v.z < .5) trofo.push(v); }
  const trofoI = new THREE.InstancedMesh(rugosa(new THREE.IcosahedronGeometry(1, 5), 1.8, .09), trofoM, trofo.length), trofoN = new THREE.InstancedMesh(gNuc, nucC, trofo.length); trofoI.castShadow = trofoI.receiveShadow = true; trofoI.userData.id = 'ovulo'; blasto.add(trofoI, trofoN);
  trofo.forEach((v, i) => { q.setFromUnitVectors(V(0, 0, 1), v); trofoI.setMatrixAt(i, M.compose(tmp.copy(v).multiplyScalar(1.68), q, tmp2.set(.27, .27, .11))); trofoN.setMatrixAt(i, M.compose(tmp.copy(v).multiplyScalar(1.57), q, tmp2.set(.07, .07, .045))); });
  const icm = empaque(32); icm.forEach((p, i) => { const m = new THREE.Mesh(gCel, icmM); m.position.set(-.62 + p.x * .72, -.72 + p.y * .55, -.25 + p.z * .72); m.scale.setScalar(.24 + (i % 3) * .015); m.castShadow = m.receiveShadow = true; blasto.add(m); });
  blasto.add(membrana(new THREE.SphereGeometry(1.8, 64, 48), 0xffd8c0, { a: .03, b: .45, pot: 2.6 }));

  // Endometrio: la pared del útero que recibe al blastocisto
  const endo = new THREE.Group(); micro.add(endo);
  const hEndo = (x, z) => .34 * fbm(x * .7, 2, z * .7, 3) + .14 * Math.abs(ruido(x * 2.2, 5, z * 2.2)) - 1.0 * Math.exp(-(x * x + z * z) / 2.6) + .42 * Math.exp(-((Math.hypot(x, z) - 2.1) ** 2) / .5);
  const gEndo = new THREE.PlaneGeometry(24, 12, 200, 110).rotateX(-Math.PI / 2); { const p = gEndo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hEndo(p.getX(i), p.getZ(i))); gEndo.computeVertexNormals(); }
  const suelo = new THREE.Mesh(gEndo, organico(0x9a2e3a, { borde: 0xff8a7a, fb: .25, rug: .45, capa: .6, relieve: .09, escala: 4 })); suelo.position.y = -2.3; suelo.receiveShadow = true; endo.add(suelo);
  const vello = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), organico(0xc05058, { borde: 0xffb0a0, fb: .4, rug: .45 }), 260); endo.add(vello);
  for (let i = 0; i < 260; i++) { const x = (R() - .5) * 18, z = (R() - .65) * 10, s = .1 + R() * .16; vello.setMatrixAt(i, matriz(x, -2.3 + hEndo(x, z) - s * .35, z, 0, 0, 0, s, s * .75, s)); }

  // ═════ Saco amniótico: embrión y feto, placenta y cordón ═════
  const saco = new THREE.Group(); escena.add(saco);
  const amnios = membrana(new THREE.SphereGeometry(1, 96, 72), 0xffc8a8, { a: .012, b: .42, pot: 3.2, onda: .012 }); amnios.renderOrder = 7; amnios.userData.id = 'liquido';
  const amniosAtras = membrana(new THREE.SphereGeometry(1.015, 64, 48), 0xd8786a, { a: .1, b: .3, pot: 1.5, onda: .012, lado: THREE.BackSide }); amniosAtras.renderOrder = 1; saco.add(amnios, amniosAtras);

  const pielM = organico(0xffffff, { vc: true, borde: 0xff9a80, fb: .42, rug: .5, capa: .35, relieve: .006, escala: 18 });
  pielM.emissive.set(0x5a1408); pielM.emissiveIntensity = .2;
  const ojoM = new THREE.MeshPhysicalMaterial({ color: 0x241418, roughness: .12, clearcoat: 1 });
  const cuerpo = new THREE.Group(); saco.add(cuerpo);
  const gira = new THREE.Group(); cuerpo.add(gira);
  const hecho = {};

  /** Construye (una vez) la malla de la etapa pedida a partir de campos de distancia. */
  function etapaMalla(k) {
    if (hecho[k]) return hecho[k];
    const g = new THREE.Group(), P = [], add = f => P.push(f);
    const E = (c, r, k2 = .1) => add({ k: k2, f: (x, y, z) => elip(x, y, z, ...c, ...r), c, r: Math.max(...r) });
    const T = (a, b, r1, r2 = r1, k2 = .08) => add({ k: k2, f: (x, y, z) => caps(x, y, z, a, b, r1, r2), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(r1, r2) });
    const huecos = [], claros = [];
    let corazon = [0, 0, 0], ombligo = [.3, -.5, 0], ojos = [], rOjo = 0;
    if (k <= 7) { // embrión: forma de C, gran prosencéfalo, somitas, arcos faríngeos y yemas de las extremidades
      const t = k === 5 ? 0 : k === 6 ? .5 : 1;
      const espina = [[.45, 1.15], [-.2, 1.3], [-.72, .8], [-.86, .02], [-.62, -.75], [-.05, -1.18], [.5, -1.05], [.62, -.68]];
      const radios = [.42, .45, .42, .43, .37, .28, mez(.2, .14, t), mez(.12, .06, t)];
      for (let i = 0; i < 7; i++) if (!(t === 1 && i === 6)) T([...espina[i], 0], [...espina[i + 1], 0], radios[i], radios[i + 1], .16);
      E([mez(.42, .45, t), mez(1.02, 1.0, t), 0], [mez(.52, .72, t), mez(.46, .66, t), mez(.4, .55, t)], .22);
      E([-.18, 1.22, 0], [.46, .42, .36], .18);
      E([-.3, .12, 0], [.52, .7, .42], .2);
      for (let i = 0; i < 3; i++) T([.28 - i * .09, .55 - i * .17, -.24], [.28 - i * .09, .55 - i * .17, .24], .12 - i * .012, .12 - i * .012, .035);
      E([.16, -.02, 0], [mez(.45, .38, t), mez(.4, .36, t), .36], .1); corazon = [.3, .0, 0];
      E([.05, -.58, 0], [.45, .42, .34], .18);
      for (let i = 0; i < mez(17, 10, t); i++) { const u = .12 + i / mez(17, 10, t) * .74, j = Math.min(6, Math.floor(u * 7)), f = u * 7 - j, a = espina[j], b = espina[j + 1], x = mez(a[0], b[0], f), y = mez(a[1], b[1], f), l = Math.hypot(x, y) || 1, r = mez(radios[j], radios[j + 1], f); if (t < 1) for (const s of [-1, 1]) E([x + x / l * r * .86, y + y / l * r * .86, s * r * .38], [.075 * (1 - t * .5), .075 * (1 - t * .5), .07], .035); }
      for (const s of [-1, 1]) {
        const za = s * .4;
        if (t < .5) { E([.14, .25, za], [.14, .2, .11], .1); E([-.06, -.82, za * .9], [.13, .17, .1], .1); }
        else {
          const l = t; T([.0, .3, za], [.34, mez(.12, -.04, l), s * .5], .15, .11, .08); E([mez(.4, .52, l), mez(.06, -.1, l), s * .52], [.17, .2, .07], .06);
          T([-.2, -.8, za], [.18, mez(-.92, -.96, l), s * .48], .15, .1, .08); E([mez(.28, .38, l), -.98, s * .5], [.19, .15, .07], .06);
          if (t === 1) for (let d = 0; d < 3; d++) { huecos.push([.66 + d * .0, -.02 - d * .1, s * .52, .035]); huecos.push([.56 - d * .06, -1.04 - d * .045, s * .5, .032]); }
        }
      }
      ombligo = [.34, -.45, 0]; rOjo = mez(.085, .13, t);
      ojos = [-1, 1].map(s => [mez(.62, .74, t), mez(.98, .92, t), s * mez(.37, .5, t)]);
      if (t === 1) { E([1.04, .68, 0], [.14, .13, .2], .12); E([.82, .45, 0], [.22, .1, .2], .14); }
    } else { // feto: acurrucado, con proporciones según la edad
      const t = lim((k - 9) / 31, 0, 1), gordo = suave(14, 38, k);
      const hr = k <= 9 ? .98 : k <= 12 ? .9 : k <= 16 ? .82 : k <= 22 ? .76 : k <= 30 ? .72 : .69; // cabeza relativa
      const h = [.22, 1.02 + (.75 - hr) * .1, 0], hp = (x, y, z = 0) => [h[0] + x * hr, h[1] + y * hr, z * hr];
      const gr = mez(.75, 1.22, gordo), lg = mez(.82, 1.08, suave(9, 22, k));
      E(h, [hr * .98, hr * .93, hr * .84], .12);
      E(hp(-.28, .16), [hr * .84, hr * .76, hr * .8], .16);                  // bóveda craneal
      E(hp(.4, -.42), [hr * .52, hr * .46, hr * .6], .2);                    // cara
      E(hp(.56, -.74), [hr * .2, hr * .15, hr * .26], .14);                  // mentón
      E(hp(.9, -.27), [hr * .12, hr * .105, hr * .11], .07);                 // nariz
      T(hp(.82, .02), hp(.9, -.23), .055 * hr, .085 * hr, .07);
      E(hp(.84, -.47), [hr * .085, hr * .048, hr * .17], .035);              // labios
      E(hp(.81, -.575), [hr * .08, hr * .048, hr * .15], .035);
      for (const s of [-1, 1]) {
        E(hp(.62, -.36, s * .42), [hr * .27, hr * .24, hr * .2], .14);       // mejillas
        huecos.push([...hp(.93, -.02, s * .34), .15 * hr]);
        E(hp(.76, -.035, s * .34), [hr * .12, hr * .105, hr * .15], .045);   // párpado cerrado
        claros.push({ p: hp(.88, -.05, s * .34), r: .16 * hr, c: 'ceja' });
      }
      claros.push({ p: hp(.9, -.52), r: .2 * hr, c: 'labio' });
      // tronco: columna curvada
      T(hp(-.15, -.6), [-.3, .1, 0], .3 * gr, .4 * gr, .2);
      E([-.24, -.05, 0], [.5 * gr, .62, .46 * gr], .24);
      T([-.3, .0, 0], [-.28, -.8, 0], .44 * gr, .4 * gr, .24);
      E([-.02, -.55, 0], [.43 * gr, .48, .41 * gr], .22);
      E([-.3, -.95, 0], [.42 * gr, .38, .44 * gr], .2);
      for (const s of [-1, 1]) {
        // piernas recogidas sobre el vientre
        const cad = [-.18, -.98, s * .3], rod = [.82 * lg, -.42 + (s > 0 ? 0 : .12), s * .38], tob = [.2, -1.42 + (s > 0 ? 0 : .06), s * .2];
        T(cad, rod, .27 * gr, .16 * gr, .09); T(rod, tob, .155 * gr, .085 * gr, .06);
        const pie = [.62, -1.55 + (s > 0 ? 0 : .08), s * .24];
        T(tob, pie, .09 * gr, .08, .08); E([pie[0] + .02, pie[1], pie[2]], [.17, .075, .13], .07);
        for (let d = 0; d < 5; d++) E([.79 - d * .012, pie[1] + .005, pie[2] + s * (d - 2) * .048], [.052 - d * .003, .036, .028], .018);
        // brazos doblados, con las manos junto a la cara
        const hom = [-.12, .28, s * .47 * gr], cod = [.4 * lg, -.2 + (s > 0 ? 0 : .1), s * .57], man = [.86 * lg, .18 + (s > 0 ? 0 : .14), s * .3];
        T(hom, cod, .17 * gr, .11 * gr, .08); T(cod, man, .11 * gr, .075 * gr, .05); E(hom, [.2 * gr, .2 * gr, .18 * gr], .14);
        E([man[0] + .06, man[1] + .02, man[2]], [.11, .12, .075], .05);
        for (let d = 0; d < 4; d++) { const zz = man[2] + s * (d - 1.5) * .045, y0 = man[1] + .08 - d * .012; T([man[0] + .09, y0, zz], [man[0] + .2, y0 + .06, zz], .034, .03, .014); T([man[0] + .2, y0 + .06, zz], [man[0] + .22, y0 - .04 - d * .004, zz], .03, .026, .012); }
        T([man[0] + .04, man[1] - .05, man[2] - s * .09], [man[0] + .19, man[1] + .01, man[2] - s * .1], .042, .03, .025);
      }
      corazon = [.0, -.05, 0]; ombligo = [.34, -.6, 0]; rOjo = 0;
    }
    const OREJA = k > 7 ? (() => { const hr = k <= 9 ? .98 : k <= 12 ? .9 : k <= 16 ? .82 : k <= 22 ? .76 : k <= 30 ? .72 : .69; return { c: [.22 - .1 * hr, 1.02 + (.75 - hr) * .1 - .2 * hr, hr * .82], r: hr * (k <= 10 ? .12 : .19) }; })() : null;
    const n = P.length, f = (x, y, z) => {
      let d = 9;
      for (let i = 0; i < n; i++) { const p = P[i], far = Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r; if (far > d + p.k) continue; d = smin(d, p.f(x, y, z), p.k); }
      for (const [hx, hy, hz, hr] of huecos) if (Math.abs(x - hx) < .3 && Math.abs(y - hy) < .3) d = smax(d, -(Math.hypot(x - hx, y - hy, z - hz) - hr), .08);
      if (OREJA) { const az = Math.abs(z), ox = x - OREJA.c[0], oy = y - OREJA.c[1], oz = az - OREJA.c[2], r = OREJA.r; if (Math.abs(ox) < r * 2 && Math.abs(oy) < r * 2 && Math.abs(oz) < r * 2) { d = smin(d, elip(ox, oy, oz, 0, 0, 0, r * .7, r, r * .42), .04); d = smax(d, -elip(ox, oy, oz, r * .1, -r * .05, r * .42, r * .36, r * .55, r * .3), .03); d = smin(d, elip(ox, oy, oz, r * .2, -r * .2, r * .14, r * .17, r * .2, r * .2), .02); } }
      return d;
    };
    const piel = C(k <= 7 ? 0xe89484 : k <= 12 ? 0xec9c88 : k <= 24 ? 0xeaa68e : 0xecb096), sombraC = C(0xa84a40), rosa = C(k <= 12 ? 0xd4605c : 0xdc7a6c), tinte = C(0);
    const color = (x, y, z, nx, ny) => {
      tinte.copy(piel).lerp(rosa, lim(fbm(x * 2.2, y * 2.2, z * 2.2, 3) * 1.3, 0, .55));
      tinte.lerp(sombraC, lim(-ny * .18, 0, .18));
      for (const e of claros) { const d = Math.hypot(x - e.p[0], y - e.p[1], Math.abs(z) - Math.abs(e.p[2])); if (e.c === 'labio') tinte.lerp(rosa, (1 - suave(e.r * .45, e.r, Math.hypot(x - e.p[0], (y - e.p[1]) * 1.6, z))) * .85); else { const dy = y - (e.p[1] - .012 * Math.cos(z * 12)), dz = Math.abs(Math.abs(z) - Math.abs(e.p[2])); tinte.lerp(sombraC, (1 - suave(.008, .026, Math.abs(dy))) * (1 - suave(e.r * .55, e.r * .85, dz)) * (d < e.r * 1.3 ? .9 : 0)); } }
      return tinte;
    };
    const paso = k <= 7 ? .038 : .036;
    // lejos de la superficie basta el valor de una rejilla gruesa: construye varias veces más rápido
    const lejos = new Map(), rapido = (x, y, z) => { const i = Math.round(x / .15), j = Math.round(y / .15), k2 = Math.round(z / .15), c = (i + 64) * 16384 + (j + 64) * 128 + k2 + 64; let v = lejos.get(c); if (v === undefined) lejos.set(c, v = f(i * .15, j * .15, k2 * .15)); return Math.abs(v) > .22 ? v : f(x, y, z); };
    const malla = new THREE.Mesh(mallaSDF(rapido, [-1.55, -1.95, -1.05], [1.55, 2.2, 1.05], paso, color), pielM); malla.castShadow = malla.receiveShadow = true; malla.userData.id = 'liquido'; g.add(malla);
    for (const o of ojos) { const e = new THREE.Mesh(new THREE.SphereGeometry(rOjo, 24, 18).scale(1, 1, .55), ojoM); e.position.set(o[0], o[1], o[2]); g.add(e); const a = new THREE.Mesh(new THREE.TorusGeometry(rOjo * 1.15, rOjo * .26, 8, 28), organico(0xc46a60, { borde: 0xffc0b0, fb: .5 })); a.position.set(o[0], o[1], o[2] * .99); g.add(a); }
    g.userData = { corazon, ombligo }; g.visible = false; gira.add(g); return hecho[k] = g;
  }
  const CLAVES = [5, 6, 7, 9, 12, 16, 22, 30, 40];
  const claveDe = w => w < 5.6 ? 5 : w < 6.8 ? 6 : w < 8.6 ? 7 : w < 10.5 ? 9 : w < 14 ? 12 : w < 19 ? 16 : w < 26 ? 22 : w < 34 ? 30 : 40;

  // Corazón que late (se transparenta como una luz)
  const latido = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xff2a20, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); latido.renderOrder = 8; gira.add(latido);
  // Saco vitelino
  const vitelo = new THREE.Group(); saco.add(vitelo);
  const vit = new THREE.Mesh(rugosa(new THREE.IcosahedronGeometry(1, 12), 2.2, .08), organico(0xe0a838, { borde: 0xfff0a0, fb: .8, rug: .4, opaco: .9, brillo: .06 })); vit.castShadow = true; vitelo.add(vit);
  const tallo = new THREE.Mesh(new THREE.BufferGeometry(), organico(0xd89050, { borde: 0xffe0a0, fb: .6 })); saco.add(tallo);

  // Placenta: disco carnoso adherido a la pared, con vasos que se ramifican desde el cordón
  const placenta = new THREE.Group(); saco.add(placenta); const PR = 1.55;
  const domo = r => .36 * (1 - Math.pow(lim(r / PR, 0, 1), 2.2));
  const perfilP = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * PR; perfilP.push(new THREE.Vector2(r + (i === 0 ? .001 : 0), domo(r))); } for (let i = 14; i >= 0; i--) { const r = i / 14 * PR; perfilP.push(new THREE.Vector2(r + (i === 0 ? .001 : 0), -.34 * Math.sqrt(1 - Math.pow(r / PR, 2)) )); }
  const gPla = new THREE.LatheGeometry(perfilP.reverse(), 90); { const p = gPla.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); const bulto = (y < domo(r) - .05 ? Math.abs(ruido(x * 3.2, 1, z * 3.2)) * .2 : fbm(x * 2, 3, z * 2, 3) * .06); p.setY(i, y + (y < domo(r) - .05 ? -bulto : bulto * suave(PR, PR * .7, r))); } gPla.computeVertexNormals(); }
  const plaMalla = new THREE.Mesh(gPla, organico(0x8a2430, { borde: 0xe8706a, fb: .35, rug: .34, capa: .9, relieve: .035, escala: 7, lado: THREE.DoubleSide })); plaMalla.castShadow = plaMalla.receiveShadow = true; plaMalla.userData.id = 'placenta'; placenta.add(plaMalla);
  const venaM = organico(0xc83038, { borde: 0xff9080, fb: .5, brillo: .08 }), artM = organico(0x4a50b8, { borde: 0x9ab0ff, fb: .55, brillo: .08 });
  function rama(a, r, ang, largoR, nivel, mat) { // vasos sobre la superficie fetal
    const pts = [a.clone()]; let x = a.x, z = a.z, t = ang; for (let i = 1; i <= 4; i++) { t += (R() - .5) * .7; x += Math.cos(t) * largoR / 4; z += Math.sin(t) * largoR / 4; const rr = Math.hypot(x, z); if (rr > PR * .93) break; pts.push(V(x, domo(rr) + r * .7 + .02, z)); }
    if (pts.length < 2) return; const curva = new THREE.CatmullRomCurve3(pts); placenta.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 18, r, 7), mat));
    if (nivel > 0) for (const s of [-1, 1]) rama(pts[pts.length - 1], r * .62, t + s * (.5 + R() * .4), largoR * .72, nivel - 1, mat);
  }
  for (let i = 0; i < 6; i++) rama(V(0, domo(0) + .06, 0), .07, i * 1.047 + R() * .5, .62, 2, i % 2 ? artM : venaM);

  // Cordón umbilical: una vena y dos arterias en espiral dentro de una funda gelatinosa
  const cordon = new THREE.Group(); saco.add(cordon);
  const fundaC = organico(0xe8d8d4, { borde: 0xffffff, fb: .8, opaco: .3, rug: .25, capa: 1 });
  class Helice extends THREE.Curve { constructor(base, marcos, r, fase, vueltas) { super(); Object.assign(this, { base, marcos, r, fase, vueltas }); } getPoint(u, out = new THREE.Vector3()) { this.base.getPointAt(u, out); const i = Math.round(u * 80), a = this.fase + u * this.vueltas * Math.PI * 2, r = this.r * Math.min(1, Math.min(u, 1 - u) * 9 + .25); return out.addScaledVector(this.marcos.normals[i], Math.cos(a) * r).addScaledVector(this.marcos.binormals[i], Math.sin(a) * r); } }
  let firmaCordon = '';
  function formarCordon(a, b, grosor) {
    const clave = `${a.x.toFixed(2)},${a.y.toFixed(2)},${a.z.toFixed(2)},${b.x.toFixed(2)},${grosor.toFixed(3)}`; if (clave === firmaCordon) return; firmaCordon = clave;
    for (const m of cordon.children) m.geometry.dispose(); cordon.clear();
    const d = b.x - a.x, curva = new THREE.CatmullRomCurve3(a.y > .1 // cabeza abajo: el cordón pasa por arriba y no tapa la cara
      ? [a, V(a.x + d * .3, a.y + .5, a.z + .75), V(a.x + d * .62, a.y + .25, .9), V(a.x + d * .86, b.y + .55, .35), b]
      : [a, V(a.x + d * .28, a.y - .55, a.z + .75), V(a.x + d * .55, Math.min(a.y, -.7) - 1.0, .85), V(a.x + d * .86, Math.min(a.y, b.y) - .65, .35), b]);
    const marcos = curva.computeFrenetFrames(80, false);
    for (const [fase, mat, r] of [[0, venaM, grosor * .5], [2.3, artM, grosor * .34], [4.1, artM, grosor * .34]]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new Helice(curva, marcos, grosor * .55, fase, 7), 220, r, 8), mat); m.castShadow = true; m.userData.id = 'cordon'; cordon.add(m); }
    const f = new THREE.Mesh(new THREE.TubeGeometry(curva, 100, grosor * 1.3, 14), fundaC); f.userData.id = 'cordon'; f.renderOrder = 4; cordon.add(f);
    for (const p of [a, b]) { const m = new THREE.Mesh(new THREE.SphereGeometry(grosor * 1.35, 16, 12), fundaC); m.position.copy(p); cordon.add(m); }
  }
  const motas = polvo(260, [9, 7, 5], 0xffd0b0, .022, .4); motas.position.y = -3.5; escena.add(motas);

  // Barra de escala: el tamaño real cambia muchísimo; el dibujo se ajusta para verlo
  const escalaG = new THREE.Group(); escena.add(escalaG);
  const barraM = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  const barra = [new THREE.Mesh(new THREE.BoxGeometry(1, .025, .01), barraM), new THREE.Mesh(new THREE.BoxGeometry(.025, .18, .01), barraM), new THREE.Mesh(new THREE.BoxGeometry(.025, .18, .01), barraM)]; for (const b of barra) { b.renderOrder = 10; escalaG.add(b); }
  const lienzoE = lienzo(512, 128, () => { }), rotE = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzoE, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); rotE.scale.set(2.4, .6, 1); rotE.renderOrder = 10; escalaG.add(rotE);
  let textoE = '';
  function ponerEscala(unidadesPorCm) {
    const opciones = [.001, .002, .005, .01, .02, .05, .1, .2, .5, 1, 2, 5, 10, 20]; let cm = opciones[0]; for (const o of opciones) if (o * unidadesPorCm <= 1.7) cm = o;
    const l = cm * unidadesPorCm; barra[0].scale.x = l; barra[1].position.x = -l / 2; barra[2].position.x = l / 2; rotE.position.y = -.28;
    const txt = cm < .1 ? `${fmt(cm * 10, cm < .01 ? 2 : 1)} mm reales` : cm < 1 ? `${fmt(cm * 10, 0)} mm reales` : `${fmt(cm, 0)} cm reales`;
    if (txt !== textoE) { textoE = txt; const { g, c } = lienzoE.userData; g.clearRect(0, 0, c.width, c.height); g.font = '700 52px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 10; g.fillText(txt, 256, 64); lienzoE.needsUpdate = true; }
  }

  // ═════ Estado y animación ═════
  const s = crearEmbarazo(), val = { semana: 0 };
  let enCamara = 'inicio', fec = 1, semVis = 0, nAntes = 1, giro = 0, fasePulso = 0, dicho = {}, vistaRef = null, sonados = 0;
  const AVISOS = {
    blastocisto: 'Blastocisto: una esfera hueca. Las células moradas de adentro formarán el cuerpo; las de afuera, parte de la placenta.',
    'embrión': 'Los colores y la transparencia son ilustrativos, y el tamaño en pantalla se ajusta. Fíjate en la barra de escala.',
    feto: 'En el cordón, la vena (roja) lleva sangre con oxígeno desde la placenta y las dos arterias (azules) la devuelven.'
  };
  /** Qué se muestra: el estado actual, salvo que la cámara pida un recuerdo de los primeros días. */
  function vista() {
    const w = s.fecundado ? s.semana : 0, temprano = w < 4;
    if (!temprano && (enCamara === 'ovulo' || enCamara === 'blastocisto')) return { micro: true, d: enCamara === 'ovulo' ? 0 : 5.5, fec: s.fecundado, ref: true, w };
    return temprano ? { micro: true, d: s.fecundado ? dia(w) : 0, fec: s.fecundado, w } : { micro: false, w };
  }
  const celulasDia = d => d < 1.25 ? 1 : d < 2 ? 2 : d < 2.75 ? 4 : d < 3 ? 8 : d < 4 ? 16 : d < 4.5 ? 32 : 64;

  function ponerMicro(v, dt, t) {
    const d = v.d, n = v.fec ? celulasDia(d) : 1, esBlasto = v.fec && d >= 4.5, k = v.ref ? 1 : fec; // k: avance de la animación de fecundación
    ovocito.visible = granos.visible = n === 1; polar.visible = d < 3; polar.scale.setScalar(n === 1 ? 1 : .85);
    zona.visible = zona2.visible = d < 5.4; zona.userData.u.k.value = v.fec ? 1 + (1 - suave(.3, 1, k)) * .6 : 1;
    // corona radiada: se suelta durante el primer día
    const disp = v.fec ? suave(.0, 1.3, d + (k >= 1 ? 0 : -1)) + (d < .05 ? .12 * suave(.5, 1, k) : 0) : 0; coronaG.visible = disp < .98; if (coronaG.visible) ponerCorona(disp); coronaG.rotation.z = Math.sin(t * .11) * .05;
    // pronúcleos: uno de la madre y otro del padre se acercan y se unen
    const unidos = lim((d - .1) / .8, 0, 1);
    pron[0].visible = n === 1; pron[1].visible = n === 1 && v.fec && k > .55;
    if (!v.fec) { pron[0].position.set(.45, .55, 1.3); pron[0].scale.setScalar(.85); }
    else { const junta = suave(.55, 1, k) * .55 + unidos * .45; pron[0].position.set(.45, .55, 1.32).lerp(tmp.set(0, 0, 1.45), junta); pron[1].position.copy(elegido).multiplyScalar(1.45).lerp(tmp.set(0, 0, 1.45), junta); pron[0].scale.setScalar(mez(.85, 1.12, junta)); pron[1].scale.setScalar(mez(.6, 1.12, junta)); }
    // blastómeros
    const usa = n >= 2 && n <= 32 && !esBlasto, radio = 1.62 * Math.cbrt(1 / n) * (n >= 16 ? 1.16 : n === 8 ? 1.05 : 1.02);
    if (n !== nAntes) { if (usa) for (let i = 0; i < n; i++) { const b = blastomeros[i], padre = blastomeros[i % Math.max(1, Math.min(nAntes, 32))]; if (i >= nAntes || nAntes === 1 || nAntes > 32) { b.position.copy(nAntes > 1 && nAntes <= 32 ? padre.position : tmp.set(0, 0, 0)); b.scale.copy(nAntes > 1 && nAntes <= 32 ? padre.scale : tmp.setScalar(1.4)); } } nAntes = n; }
    const sv = dt > 0 ? 1 - Math.exp(-dt * 4) : 0;
    blastomeros.forEach((b, i) => { b.visible = usa && i < n; if (!b.visible) return; tmp.copy(PACK[n][i]).multiplyScalar(n <= 4 ? 1.55 : 1.62); b.position.lerp(tmp, sv); b.scale.lerp(tmp2.setScalar(radio), sv); b.children[1].position.set(0, 0, n <= 4 ? .9 : .86); b.rotation.set(Math.sin(i * 7.1) * .4, Math.sin(i * 3.3) * .5, 0); });
    blasto.visible = esBlasto; const crece = 1 + suave(4.5, 7, d) * .12; blasto.scale.setScalar(crece);
    // implantación: el blastocisto se hunde en el endometrio
    const imp = suave(5.5, 11, d); endo.visible = d >= 5; endo.position.y = mez(-.9, 0, suave(5, 6.2, d)); ovo.position.y = mez(0, -2.15, imp); ovo.rotation.z = Math.sin(t * .23) * .04 * (1 - imp); ovo.position.x = Math.sin(t * .31) * .05 * (1 - imp);
    // espermatozoides
    esperma.visible = d < .5; if (esperma.visible) {
      const lejos = v.fec ? suave(.35, 1, k) : 0;
      for (let i = 0; i < NE; i++) {
        const e = esp[i]; let r, esc2 = 1;
        if (i === 0 && v.fec) { if (k >= .62) esc2 = 0; r = mez(3.3, 1.66, suave(0, .45, k)); tmp.copy(elegido).multiplyScalar(r); tmp3.copy(elegido).negate(); }
        else {
          const u = (e.fase + t * e.vel) % 1; r = mez(e.lejos, 2.2 + (i % 5) * .16, Math.sin(u * Math.PI)) + lejos * 1.4; esc2 = 1 - lejos * .3;
          const giroE = e.a + Math.sin(t * .4 + e.a) * .25; tmp.copy(e.v).multiplyScalar(r); tmp.x += Math.sin(t * .7 + giroE) * .22; tmp.y += Math.cos(t * .6 + giroE) * .22; if (tmp.z > 1 && Math.hypot(tmp.x, tmp.y) < 2.2) tmp.z = 1;
          tmp3.copy(tmp).negate().normalize(); tmp3.x += Math.sin(t * 1.3 + e.a) * .25; tmp3.y += Math.cos(t * 1.1 + e.a) * .25; tmp3.normalize();
        }
        q.setFromUnitVectors(tmp2.set(1, 0, 0), tmp3); esperma.setMatrixAt(i, M.compose(tmp, q, tmp2.setScalar(esc2)));
      }
      esperma.instanceMatrix.needsUpdate = true;
    }
    destello.position.copy(elegido).multiplyScalar(1.9); const fl = v.fec && !v.ref ? Math.exp(-((k - .5) ** 2) / .012) : 0; destello.material.opacity = fl * .8; destello.scale.setScalar(.6 + fl * 2);
    ponerEscala(d >= 4.5 ? 3.6 * crece / .016 : 3.5 / .012); escalaG.visible = true;
  }

  function ponerSaco(v, dt, t) {
    const w = lim(semVis, 4, 40), k = claveDe(w), g = w >= 5 ? etapaMalla(k) : null;
    for (const key in hecho) hecho[key].visible = +key === k && !!g;
    // tamaño en pantalla: crece suavemente aunque el real se multiplique por cientos
    const tam = w < 8 ? mez(.52, .82, suave(4.5, 8, w)) : w < 20 ? mez(.82, .98, suave(8, 20, w)) : mez(.98, 1.12, suave(20, 40, w));
    cuerpo.scale.setScalar(tam); cuerpo.position.set(-.35, Math.sin(t * .5) * .07 + .05, 0); cuerpo.rotation.z = Math.sin(t * .31) * .035;
    giro += ((w >= 32 ? Math.PI : 0) - giro) * (1 - Math.exp(-dt * 2.5)); if (dt === 0) giro = w >= 32 ? Math.PI : 0; gira.rotation.x = giro; gira.rotation.y = -.12 + Math.sin(t * .19) * .06;
    const rSaco = mez(1.7, 2.85, suave(4, 14, w)); amnios.scale.set(rSaco * 1.08, rSaco, rSaco * .85); amniosAtras.scale.copy(amnios.scale); amnios.position.x = amniosAtras.position.x = -.25;
    // placenta y cordón
    const tp = mez(.3, 1, suave(5, 22, w)); placenta.position.set(-.25 + rSaco * 1.02, -.15, -.45); placenta.scale.setScalar(tp); placenta.quaternion.setFromUnitVectors(arriba, tmp.set(-.8, .06, .6).normalize());
    cuerpo.updateMatrix(); gira.updateMatrix();
    if (g) tmp2.set(...g.userData.ombligo).applyMatrix4(gira.matrix).applyMatrix4(cuerpo.matrix); else tmp2.set(-.1, -.15, 0);
    tmp3.set(0, domo(0) * tp + .08, 0).applyQuaternion(placenta.quaternion).add(placenta.position);
    formarCordon(tmp2.clone().divideScalar(1).set(Math.round(tmp2.x * 25) / 25, Math.round(tmp2.y * 25) / 25, Math.round(tmp2.z * 25) / 25), tmp3.clone(), mez(.035, .13, suave(5, 20, w)));
    // saco vitelino: grande al inicio, desaparece hacia la semana 12
    const vr = mez(.52, .16, suave(5, 11, w)) * (1 - suave(9, 10.6, w)); vitelo.visible = vr > .02; tallo.visible = vitelo.visible && w < 9.5; vitelo.position.set(-.9 + Math.sin(t * .6) * .03, mez(-1.05, -1.6, suave(4, 8, w)), .55); vit.scale.setScalar(vr);
    if (w < 5) { vitelo.position.set(-.35, -.35, .1); vit.scale.setScalar(.6); }
    if (tallo.visible) { const clave = tmp2.y.toFixed(1) + vitelo.position.y.toFixed(1); if (tallo.userData.clave !== clave) { tallo.userData.clave = clave; tallo.geometry.dispose(); tallo.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(tmp2.clone(), V(tmp2.x - .2, tmp2.y - .7, .35), vitelo.position.clone()), 24, .035, 8); } }
    // disco embrionario antes de que haya forma (semanas 4 y 5)
    disco.visible = w < 5; disco.rotation.y = t * .2;
    // corazón
    const late = s.fecundado && w >= 6; latido.visible = late && !!g; if (latido.visible) { fasePulso = (fasePulso + dt * 2.4) % 1; const p = Math.exp(-((fasePulso - .15) ** 2) / .004) + .6 * Math.exp(-((fasePulso - .42) ** 2) / .006); latido.position.set(...g.userData.corazon); latido.position.z = 0; latido.scale.setScalar((w < 10 ? 1.0 : .8) * (1 + p * .35)); latido.material.opacity = (w < 10 ? .4 : w < 20 ? .24 : .13) * (.5 + p); }
    const L = medidas(w).largo, alto = (w < 14 ? 3.2 : 5.4) * tam; // hasta 13 semanas se mide coronilla–rabadilla; después, con las piernas estiradas
    if (L > 0) ponerEscala(alto / L);
    escalaG.visible = !v.ref;
  }
  const disco = new THREE.Mesh(rugosa(new THREE.SphereGeometry(.55, 48, 32).scale(1, .28, .7), 3, .05), organico(0xb070c0, { borde: 0xf0d0ff, fb: .7, brillo: .1 })); disco.position.set(-.3, .15, 0); disco.rotation.z = .25; saco.add(disco);

  function cuadro(dt, t) {
    uT.value = t; const v = vista();
    fec = Math.min(1, fec + dt / 4);
    semVis += (v.w - semVis) * (dt > 0 ? 1 - Math.exp(-dt * 6) : 1); if (Math.abs(v.w - semVis) < .06) semVis = v.w; if (v.micro) semVis = v.w;
    micro.visible = v.micro; saco.visible = !v.micro;
    if (v.micro) ponerMicro(v, dt, t); else ponerSaco(v, dt, t);
    motas.userData.u.t.value = t;
    // la barra va abajo al centro del encuadre, a la profundidad del sujeto para que la medida valga
    const medio = esc.orb.d * Math.tan(camara.fov * Math.PI / 360);
    escalaG.quaternion.copy(camara.quaternion); escalaG.position.set(0, -medio * .8, -esc.orb.d).applyQuaternion(camara.quaternion).add(camara.position);
  }

  const puntosMicro = () => { const d = vista().d; return [{ id: 'ovulo', n: d < .05 && !s.fecundado ? 'Óvulo' : d < 3 ? 'Cigoto y sus células' : d < 4.5 ? 'Mórula' : 'Blastocisto', p: [.9, 1.0, 1.35], cam: d >= 4.5 ? 'blastocisto' : 'ovulo' }, ...(d < .5 ? [{ id: 'espermatozoide', n: 'Espermatozoide', p: [-2.75, -.6, .9], cam: 'ovulo' }] : [])]; };
  const puntosSaco = [{ id: 'placenta', n: 'Placenta', p: [2.55, .85, .2], cam: 'cordon' }, { id: 'cordon', n: 'Cordón umbilical', p: [1.35, -1.75, 1], cam: 'cordon' }, { id: 'liquido', n: 'Líquido amniótico', p: [-1.9, 1.55, .6], cam: 'embrion' }];
  const camaras = { inicio: { pos: [.9, .7, 11.6], mira: [.15, -.15, 0], fov: 38 }, ovulo: { pos: [-.6, .5, 9.6], mira: [0, -.1, 0], fov: 38 }, blastocisto: { pos: [2.2, 2.1, 8.4], mira: [0, -.6, 0], fov: 38 }, embrion: { pos: [.3, .4, 8.2], mira: [-.25, .05, 0], fov: 38 }, cordon: { pos: [-.6, -.3, 7.6], mira: [1.1, -.65, 0], fov: 38 } };
  cuadro(0, 0);

  const ETAPA_TXT = () => { const e = estadoEmbarazo(s); return e.etapa === 'óvulo' ? 'óvulo sin fecundar' : e.etapa; };
  return {
    ambiente: 'fluido', valores: val, camaras,
    get puntos() { return vista().micro ? puntosMicro() : puntosSaco; },
    controles: [{ id: 'semana', t: 'r', n: 'Semana de gestación', min: 0, max: 40, paso: .1, u: '', d: 1 }, { id: 'fecundar', t: 'b', n: 'Fecundar', pri: 1 }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(k, x) {
      if (k === 'fecundar') { if (!fecundar(s)) { avisar('El óvulo ya está fecundado. Mueve las semanas o toca Reiniciar.'); return; } val.semana = s.semana; fec = 0; audio.efecto('logro'); if (enCamara !== 'ovulo' && enCamara !== 'inicio') esc.ir?.(camaras.ovulo); avisar('Solo un espermatozoide entra. Enseguida la cubierta del óvulo cambia y no deja pasar a los demás.', 6); return true; }
      if (k === 'reiniciar') { Object.assign(s, crearEmbarazo()); val.semana = 0; fec = 1; semVis = 0; nAntes = 1; audio.efecto('toque'); if (enCamara !== 'inicio') esc.ir?.(camaras.inicio); return true; }
      if (k !== 'semana' || !Number.isFinite(+x)) return;
      const antes = estadoEmbarazo(s); const libre = ponerSemana(s, +x); val.semana = s.semana; const e = estadoEmbarazo(s);
      if (!libre && !dicho.frenado) { dicho.frenado = 1; avisar('Sin fecundación no hay desarrollo: toca «Fecundar».', 5); }
      if (e.semana >= 2.1) fec = 1;
      if (e.etapa !== antes.etapa) { audio.efecto('burbuja'); if (AVISOS[e.etapa] && !dicho[e.etapa]) { dicho[e.etapa] = 1; avisar(AVISOS[e.etapa], 7); } if (enCamara === 'ovulo' && s.semana >= 4 || enCamara === 'blastocisto' && s.semana >= 4) esc.ir?.(camaras.inicio); }
      if (e.latidos && !antes.latidos) { sonados = 3; if (!dicho.latido) { dicho.latido = 1; avisar('Desde la semana 6 de gestación ya se detectan latidos del corazón.', 5); } }
      return !libre;
    },
    estado() { return estadoEmbarazo(s); },
    lecturas() {
      const e = estadoEmbarazo(s), d = dia(e.semana), L = e.largo, m = e.masa;
      return [['Semana de gestación', `${fmt(e.semana, 1)}${e.fecundado ? ` · día ${fmt(d, 0)} tras fecundarse` : ''}`], ['Etapa', ETAPA_TXT()], ['Células', e.semana < 3 || !e.fecundado ? `${e.celulas}` : e.semana < 4 ? '128 o más' : e.semana < 12 ? 'millones' : 'miles de millones y más'], [e.semana < 14 ? 'Largo (hasta la rabadilla)' : 'Largo (hasta el talón)', L < 1 ? `${fmt(L * 10, L < .1 ? 2 : 1)} mm` : `${fmt(L, 1)} cm`], ['Masa', m < .01 ? 'menos de 0.01 g' : m < 10 ? `${fmt(m, m < 1 ? 2 : 1)} g` : m < 1000 ? `${fmt(m, 0)} g` : `${fmt(m / 1000, 2)} kg`], ['Latidos', e.latidos ? 'sí' : 'todavía no']];
    },
    grafica: {
      titulo: 'Largo y masa según la semana (desde la última menstruación)', leyenda: [['Largo (máx. 51 cm)', '#8fd8ff'], ['Masa (máx. 3400 g)', '#ffb08a']],
      dibujar(g, w, h) {
        const X = x => 6 + x / 40 * (w - 12), Y = v => h - 13 - v * (h - 20); g.font = '9px Figtree,sans-serif'; g.lineWidth = 1;
        for (let x = 0; x <= 40; x += 8) { g.strokeStyle = 'rgba(160,200,230,.16)'; g.beginPath(); g.moveTo(X(x), 2); g.lineTo(X(x), h - 12); g.stroke(); g.fillStyle = 'rgba(215,230,255,.75)'; g.fillText(`${x}`, X(x) - (x === 40 ? 10 : 3), h - 2); }
        const e = estadoEmbarazo(s);
        for (const [c, kk, max] of [['#8fd8ff', 'largo', 51], ['#ffb08a', 'masa', 3400]]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 40; x += .5) x ? g.lineTo(X(x), Y(medidas(x)[kk] / max)) : g.moveTo(X(x), Y(0)); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(X(e.semana), Y(e[kk] / max), 3.2, 0, 7); g.fill(); }
      }
    },
    alIr(c) {
      enCamara = c; const ref = s.fecundado && s.semana >= 4 && (c === 'ovulo' || c === 'blastocisto');
      if (ref !== vistaRef) { vistaRef = ref; if (ref) avisar('Recuerdo: así se veía en los primeros días.', 5); }
    },
    tocar(ray) {
      const h = micro.visible ? ray.intersectObjects([esperma, ...ovo.children], true).find(h => h.object.visible) : ray.intersectObjects([placenta, cordon, gira], true)[0];
      if (h) { audio.efecto('burbuja'); return h.object === esperma ? 'espermatozoide' : micro.visible ? 'ovulo' : h.object.userData.id ?? (h.object.parent === placenta ? 'placenta' : 'liquido'); }
      if (!micro.visible && ray.intersectObject(amnios).length) return 'liquido';
    },
    sobre(ray) { return micro.visible ? ray.intersectObject(ovocito).length > 0 : ray.intersectObjects([placenta, cordon, gira], true).length > 0; },
    foco: () => esc.orb.d - .6,
    tick(dt, t) {
      cuadro(dt, t);
      if (sonados > 0 && saco.visible && fasePulso < .08) { sonados--; audio.efecto('s1', .35); fasePulso = .09; }
    }
  };
}
