// El árbol de la vida: un árbol luminoso cuyas ramas crecen con el tiempo, con organismos en las puntas.
import { azar, ruido, lim, mez, suave, fmt, mallaSDF, smin, elip, caps, tubo, unir, matriz, instancias, organico, lienzo, rotulo, texturaPunto, detallar, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js';
import { GRUPOS, RAMAS, rama, radio, punto, angulo, ramasVisibles, hito, fechaTexto, T_MIN } from '../modelos/arbol.js';

const COL = { luca: 0xfff1c0, bacterias: 0x4be0c0, arqueas: 0xff8a3d, protistas: 0xc98bff, plantas: 0x7ddc52, hongos: 0xffc247, animales: 0xff5f83 };
const DOM = { luca: 0, bacterias: 1, arqueas: 2, protistas: 3, plantas: 3, hongos: 3, animales: 3 }, ILU = { ninguno: 0, bacterias: 1, arqueas: 2, eucariotas: 3 };
const GROSOR = { luca: .42, bac: .23, cian: .1, arq: .24, pro: .2, pla: .14, hel: .08, opi: .15, hon: .11, ani: .14, ins: .08, ver: .12, pez: .07, mam: .07, rep: .08, ave: .065 };
const FICHAS = { luca: ['LUCA', 'raiz'], bacterias: ['Bacterias', 'bacterias'], arqueas: ['Arqueas', 'arqueas'], protistas: ['Protistas', 'protistas'], plantas: ['Plantas', 'plantas'], hongos: ['Hongos', 'hongos'], animales: ['Animales', 'animales'] };

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(41), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  esc.bloom.strength = .5; esc.bloom.radius = .55; esc.bloom.threshold = .95; esc.dof.uniforms.uAp.value = .25; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uVin.value = .5; esc.lims = { phMax: 1.66, dMax: 40 };
  escena.environment = esc.entorno({ arriba: 0x5a86a8, abajo: 0x1a2a22, fuerza: .9, luces: [[10, 14, 12, 12, 12, 0xffe2b8, 3], [-14, 6, 6, 8, 10, 0x6fb8ff, 1.6]] }); escena.environmentIntensity = .75;
  escena.fog = new THREE.FogExp2(0x0b2127, .032);
  const sol = new THREE.DirectionalLight(0xffdcae, 2.4); sol.position.set(8, 14, 12); const sol2 = new THREE.DirectionalLight(0x74b8ff, 1.3); sol2.position.set(-12, 6, -6);
  escena.add(sol, sol2, new THREE.HemisphereLight(0x8fc4d8, 0x1a2418, .9));
  const domo = cielo({ cenit: 0x030814, horizonte: 0x0c252b, sol: [.1, 1, -.25], colSol: 0x1d4a48, nubes: .3, radio: 160, estrellas: .9 }); escena.add(domo);
  const motas = polvo(420, [30, 12, 14], 0xbfffd8, .045, .5); escena.add(motas);

  const val = { tiempo: 0, zoom: 'todo', iluminar: 'ninguno' };
  const uR = { value: radio(0) }, uTm = { value: 0 }, uIlu = { value: 0 };
  let tVista = 0, dominio = '', reino = ''; const visitados = new Set();

  // ——— Suelo del bosque nocturno ———
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(70, 96, 0, Math.PI * 2).rotateX(-Math.PI / 2), detallar(new THREE.MeshStandardMaterial({ color: 0x0e2219, roughness: .95 }), { escala: .6, relieve: .25, color2: 0x1d3a22, contraste: 1.6 }));
  { const p = suelo.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, ruido(x * .2, z * .2) * .3 * suave(2, 9, r) - .05 + suave(30, 60, r) * 3); } suelo.geometry.computeVertexNormals(); } escena.add(suelo);
  const hoja = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.42, .34, 0, 1); s.quadraticCurveTo(-.42, .34, 0, 0); return new THREE.ShapeGeometry(s, 8); })();
  {
    const mata = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: .8 });
    const im = instancias(hoja, mata, 1700, (i, m, c) => { const a = R() * Math.PI * 2, r = 1.2 + R() ** .7 * 20, x = Math.cos(a) * r, z = Math.sin(a) * r * .55 - 1.5; if (z > 4.5) return false; const s = .12 + R() * .35; c.setHSL(.36 + R() * .12, .45, .07 + R() * .1); m.compose(V(x, -.04, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5 + R(), R() * 6, (R() - .5) * 1.2, 'YXZ')), V(s * .55, s, s)); return m; }, { sombra: false });
    for (let i = 0; i < 1700; i++) im.setColorAt(i, C().setHSL(.34 + R() * .14, .5, .08 + R() * .12)); escena.add(im);
    // hongos diminutos que brillan en el suelo
    const g = unir([{ geo: new THREE.CylinderGeometry(.018, .025, .16, 6).translate(0, .08, 0), color: 0x335f5a }, { geo: new THREE.SphereGeometry(.07, 10, 6, 0, 7, 0, 1.6).translate(0, .15, 0), color: 0x7dffe0 }]);
    escena.add(instancias(g, new THREE.MeshBasicMaterial({ vertexColors: true }), 110, (i, m) => { const a = R() * 7, r = 2 + R() * 11, z = Math.sin(a) * r * .4; if (z > 3.5) return false; return m.copy(matriz(Math.cos(a) * r, -.03, z - 1, 0, 0, (R() - .5) * .4, .4 + R() * .8)); }, { sombra: false }));
  }

  // ——— Ramas ———
  const matRama = new THREE.ShaderMaterial({
    uniforms: { uR, uTm, uIlu }, vertexShader: 'attribute float aR,aD,aL;attribute vec3 aC;varying float r,d,l;varying vec3 c,n,v,o;void main(){r=aR;d=aD;l=aL;c=aC;o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float uR,uTm,uIlu;varying float r,d,l;varying vec3 c,n,v,o;${GLSL_RUIDO}
    void main(){if(r>uR)discard;vec3 N=normalize(n);float f=pow(max(1.-abs(dot(N,normalize(v))),0.),1.8);
    float veta=vnoise(vec3(o.x*9.,o.y*9.,o.z*9.))*.6+vnoise(o*31.)*.4;float luz=.35+.65*max(dot(N,normalize(vec3(.4,.6,.7))),0.);
    vec3 corteza=mix(vec3(.045,.03,.022),c*.2,.55)*(.5+veta)*luz*1.5;
    float flujo=pow(max(sin(l*5.-uTm*2.2+veta*5.),0.),12.);float hilo=smoothstep(.62,.8,vnoise(vec3(o.x*14.,o.y*3.5,o.z*14.)));
    vec3 col=corteza+c*(f*.85+flujo*.75+hilo*.4);col+=c*2.6*smoothstep(uR-.45,uR,r)*step(uR,8.55);
    if(uIlu>0.){bool si=abs(d-uIlu)<.5||d<.5;col*=si?1.5:.12;}
    gl_FragColor=vec4(col,1.);}`
  });
  const porGrupo = {}; const hojas = { p: [], r: [], c: [], d: [], s: [] };
  const acum = g => porGrupo[g] ??= { p: [], n: [], r: [], c: [], d: [], l: [], i: [] };
  const UP = V(0, 1, 0), T = V(), N1 = V(), B1 = V();
  function tira(g, pts, rs, r0, r1, col, lados = 8) {
    const a = acum(g), base = a.p.length / 3, n = pts.length; let largo = 0;
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); N1.crossVectors(T, Math.abs(T.z) > .9 ? UP : V(0, 0, 1)).normalize(); B1.crossVectors(T, N1);
      if (i) largo += pts[i].distanceTo(pts[i - 1]); const u = i / (n - 1), rad = mez(r0, r1, Math.pow(u, .8)) * (1 + .16 * ruido(pts[i].x * 4, pts[i].y * 4, pts[i].z * 4));
      for (let j = 0; j < lados; j++) { const q = j / lados * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), nx = N1.x * x + B1.x * y, ny = N1.y * x + B1.y * y, nz = N1.z * x + B1.z * y; a.p.push(pts[i].x + nx * rad, pts[i].y + ny * rad, pts[i].z + nz * rad); a.n.push(nx, ny, nz); a.r.push(rs[i]); a.c.push(col.r, col.g, col.b); a.d.push(DOM[g]); a.l.push(largo); }
      if (i) for (let j = 0; j < lados; j++) { const p0 = base + (i - 1) * lados + j, p1 = base + (i - 1) * lados + (j + 1) % lados; a.i.push(p0, p1, p0 + lados, p1, p1 + lados, p0 + lados); }
    }
  }
  const brillo = (p, r, col, d, s) => { hojas.p.push(p.x, p.y, p.z); hojas.r.push(r); hojas.c.push(col.r, col.g, col.b); hojas.d.push(d); hojas.s.push(s); };
  for (const b of RAMAS) {
    const g = b.grupo, col = C(COL[g]), n = 46, pts = [], rs = [], R0 = radio(b.t0), R1 = radio(b.t1), ph = R() * 9;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), rr = mez(R0, R1, u); let t = b.t0; { let lo = b.t0, hi = b.t1; for (let k = 0; k < 26; k++) { t = (lo + hi) / 2; radio(t) < rr ? lo = t : hi = t; } }
      const p = V(...punto(b.id, t)), w = Math.sin(Math.PI * u) * (b.id === 'luca' ? 0 : .13); p.x += Math.sin(u * 9 + ph) * w; p.z += Math.cos(u * 7 + ph) * w * 1.4; pts.push(p); rs.push(rr);
    }
    const r0 = GROSOR[b.id];
    tira(g, pts, rs, r0, b.id === 'luca' ? .36 : b.t1 < 0 ? r0 * .25 : Math.max(.035, r0 * .28), col, 9);
    // hebras trenzadas que dan cuerpo a las ramas gruesas
    if (r0 > .1) for (let h = 0; h < 3; h++) { const q = pts.map((p, i) => { const u = i / (n - 1), a = u * 11 + h * 2.1 + ph, k = mez(r0, r0 * .3, u) * 1.05; return V(p.x + Math.cos(a) * k, p.y + Math.sin(a * .7) * k * .25, p.z + Math.sin(a) * k); }); tira(g, q, rs, r0 * .24, .012, col, 5); }
    // ramitas y luces de vida
    if (b.id !== 'luca') for (let k = 0; k < (r0 > .12 ? 26 : 16); k++) {
      const i = 8 + Math.floor(R() * (n - 9)), p0 = pts[i], dir = V().subVectors(pts[i + 1] ?? pts[i], pts[i - 1]).normalize(), lado = V(-dir.y, dir.x, 0).multiplyScalar(R() < .5 ? 1 : -1), largo = .25 + R() * .75;
      const fin = p0.clone().addScaledVector(dir, largo * .7).addScaledVector(lado, largo * (.35 + R() * .5)); fin.z += (R() - .5) * largo * 1.6; fin.y += largo * .18; if (fin.y < .25) continue;
      const med = p0.clone().lerp(fin, .5).addScaledVector(dir, largo * .22), c3 = new THREE.QuadraticBezierCurve3(p0, med, fin), q = c3.getPoints(10), r2 = rs[i];
      tira(g, q, q.map((_, j) => r2 + j / 10 * largo * .7), Math.min(.05, r0 * .3), .007, col, 4);
      for (let j = 0; j < 14; j++) { const u = .45 + R() * .55, e = c3.getPoint(u); e.x += (R() - .5) * .28; e.y += (R() - .5) * .28; e.z += (R() - .5) * .28; brillo(e, r2 + u * largo * .7 + .08, col, DOM[g], .5 + R() * R() * 1.7); }
    }
  }
  // raíces
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + R() * .4, l = 1.2 + R() * 1.6, c3 = new THREE.CatmullRomCurve3([V(0, .65, 0), V(Math.cos(a) * .45, .15, Math.sin(a) * .45), V(Math.cos(a + .2) * l * .7, .04, Math.sin(a + .2) * l * .6), V(Math.cos(a) * l * 1.25, -.08, Math.sin(a) * l)]); tira('luca', c3.getPoints(24), Array(25).fill(0), .24, .015, C(0xc8b878), 7); }
  const mallas = [];
  for (const [g, a] of Object.entries(porGrupo)) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); geo.setAttribute('aR', new THREE.Float32BufferAttribute(a.r, 1)); geo.setAttribute('aC', new THREE.Float32BufferAttribute(a.c, 3)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(a.d, 1)); geo.setAttribute('aL', new THREE.Float32BufferAttribute(a.l, 1)); geo.setIndex(a.i);
    const m = new THREE.Mesh(geo, matRama); m.userData.g = g; mallas.push(m); escena.add(m);
  }
  {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(hojas.p, 3)); for (const [n, a, k] of [['aR', hojas.r, 1], ['aC', hojas.c, 3], ['aD', hojas.d, 1], ['aS', hojas.s, 1]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uR, uTm, uIlu, uH: { value: 720 } },
      vertexShader: 'attribute float aR,aD,aS;attribute vec3 aC;uniform float uR,uTm,uIlu,uH;varying vec3 c;varying float a;void main(){vec3 p=position;p.x+=sin(uTm*.8+p.y*7.)*.025;p.y+=sin(uTm*.6+p.x*9.)*.025;vec4 q=modelViewMatrix*vec4(p,1.);float v=smoothstep(aR,aR+.25,uR);c=aC;a=v*(.55+.45*sin(uTm*1.7+p.x*31.+p.y*17.));if(uIlu>0.)a*=(abs(aD-uIlu)<.5?1.6:.08);gl_PointSize=aS*v*uH*.11/-q.z;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec3 c;varying float a;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5)discard;gl_FragColor=vec4(c*(smoothstep(.5,0.,d)*.6+smoothstep(.17,.05,d)*1.3),a*.75);}' }));
    m.frustumCulled = false; escena.add(m);
  }

  // ——— Anillos del tiempo ———
  const arco = (mat, a0 = 2, a1 = 178) => { const p = []; for (let i = 0; i <= 120; i++) { const a = mez(a0, a1, i / 120) * Math.PI / 180; p.push(V(Math.cos(a) * 1.17, Math.sin(a), 0)); } return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), mat); };
  const anillos = [[-3000, '3000 Ma'], [-2000, '2000 Ma'], [-1000, '1000 Ma'], [-500, '500 Ma'], [0, 'hoy']].map(([t, txt]) => {
    const r = radio(t), l = arco(new THREE.LineBasicMaterial({ color: 0x5fa0a8, transparent: true, opacity: .22, depthWrite: false })); l.scale.set(r, r, 1); l.position.set(0, .35, -1.4); escena.add(l);
    const s = rotulo(txt, { color: '#c8f0f0', tam: .56 }); s.position.set(-r * 1.17, .52, 1.1); escena.add(s); return { l, s };
  });
  const frente = arco(new THREE.LineBasicMaterial({ color: C(0xfff0b0).multiplyScalar(2.2), transparent: true, opacity: .65, depthWrite: false })); frente.position.set(0, .35, -1.3); escena.add(frente);

  // ——— Endosimbiosis: bacterias que pasaron a vivir dentro de otras células ———
  const enlaces = [['bac', 'pro', -1800, 0xfff0a0, 'mitocondrias'], ['cian', 'pla', -1500, 0x9cffb0, 'cloroplastos']].map(([de, a, t, col, txt]) => {
    const p0 = V(...punto(de, t)), p1 = V(...punto(a, t)), med = p0.clone().lerp(p1, .5); med.z += 2.2; med.y += .9;
    const c3 = new THREE.QuadraticBezierCurve3(p0, med, p1), n = 46, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: C(col).multiplyScalar(1.4), size: .085, map: texturaPunto(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; escena.add(m);
    const s = rotulo(txt, { color: '#ffffd8', tam: .34 }); s.position.copy(c3.getPoint(.5)); s.position.y += .5; s.position.z += .3; s.material.depthTest = false; escena.add(s);
    return { c3, m, s, t, n };
  });

  // ——— Organismos ———
  const seres = [];
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .4, clearcoat: .4, emissive: color, emissiveIntensity: .12, ...o });
  const esfera = (r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 18) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
  const malla = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  function ser(grupo, ramaId, t, ap, obj, esc_ = 1, dx = 0, dy = 0, dz = 0) {
    const g = new THREE.Group(), p = punto(ramaId, t); g.position.set(p[0] + dx, p[1] + dy, p[2] + dz); g.add(obj); escena.add(g);
    const x = { g, obj, grupo, ap, esc: esc_, k: -1, ramaId, t, off: [dx, dy, dz] }; seres.push(x);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: C(COL[grupo]).multiplyScalar(.5), transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(3.1); halo.position.z = -.5; g.add(halo); x.halo = halo;
    return x;
  }
  { // bacterias: bacilos con flagelos
    const o = new THREE.Group(), piel = organico(0x35c9a8, { rug: .25, borde: 0xbfffee, fb: .9, opaco: .82, brillo: .18, capa: 1 }), dentro = M(0xd8fff0, { emissiveIntensity: .7 }), pelo = M(0x8ff0d8, { emissiveIntensity: .45 });
    for (const [x, y, z, a, s] of [[0, .12, 0, .5, 1], [-.38, -.32, .2, -.25, .75], [.38, -.25, -.2, 1.15, .62]]) {
      const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.z = a; b.scale.setScalar(s); b.add(malla(new THREE.CapsuleGeometry(.2, .42, 10, 24), piel));
      for (let i = 0; i < 14; i++) b.add(esfera(.022 + R() * .025, dentro, (R() - .5) * .18, (R() - .5) * .5, (R() - .5) * .16, 1, 1, 1, 8));
      b.add(malla(tubo([[-.05, .02, 0], [.05, .12, .05], [-.04, .2, -.03], [.05, .02, -.02], [-.02, -.16, .03]], .014, 40, 5), dentro));
      for (let f = 0; f < 3; f++) { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([(f - 1) * .1 * (1 + u) + Math.sin(u * 11 + f) * .07 * u, -.38 - u * .55, Math.cos(u * 9 + f) * .06 * u]); } b.add(malla(tubo(p, .011, 40, 4), pelo)); }
      for (let i = 0; i < 46; i++) { const t = R() * 6.28, yy = (R() - .5) * .5, p = malla(new THREE.CylinderGeometry(.003, .005, .08, 3), pelo, Math.cos(t) * .22, yy, Math.sin(t) * .22); p.rotation.set(Math.sin(t) * 1.57, 0, -Math.cos(t) * 1.57); b.add(p); }
      o.add(b);
    }
    ser('bacterias', 'bac', 0, -3600, o, 1.25, -.1, .15);
    const cy = new THREE.Group(), verde = organico(0x3fb860, { rug: .3, borde: 0xcaffb0, fb: .8, brillo: .2 }), het = M(0xd8e870, { emissiveIntensity: .4 });
    for (const [x0, y0, f, n] of [[-.55, -.1, 0, 11], [-.4, -.42, 2, 8]]) for (let i = 0; i < n; i++) cy.add(esfera(i === 5 ? .125 : .1, i === 5 ? het : verde, x0 + i * .125, y0 + Math.sin(i * .55 + f) * .2, Math.cos(i * .5) * .1));
    ser('bacterias', 'cian', 0, -2500, cy, 1.05, 0, .15);
  }
  const vapor = [];
  { // arqueas en una fuente termal
    const o = new THREE.Group(), roca = detallar(new THREE.MeshStandardMaterial({ color: 0x4a3d38, roughness: .9 }), { escala: 7, relieve: .03, color2: 0x9a7a52 });
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28, g = new THREE.IcosahedronGeometry(.16 + R() * .08, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const s = 1 + ruido(p.getX(k) * 9 + i, p.getY(k) * 9, p.getZ(k) * 9) * .35; p.setXYZ(k, p.getX(k) * s, p.getY(k) * s * .75, p.getZ(k) * s); } g.computeVertexNormals(); o.add(malla(g, roca, Math.cos(a) * .72, -.5, Math.sin(a) * .5)); }
    const agua = malla(new THREE.CircleGeometry(.68, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: uTm }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t;${GLSL_RUIDO}void main(){float r=length(u)*2.,n=vnoise(vec3(u*11.,t*.6));vec3 c=mix(vec3(.02,.5,.75),vec3(.12,.85,.5),smoothstep(.2,.55,r+n*.2));c=mix(c,vec3(1.,.72,.06),smoothstep(.55,.75,r+n*.15));c=mix(c,vec3(.85,.25,.03),smoothstep(.8,.98,r+n*.12));gl_FragColor=vec4(c*(.75+n*.6),1.);}` }), 0, -.45, 0); agua.scale.z = .72; o.add(agua);
    const cel = organico(0xff7a30, { rug: .3, borde: 0xffd9a0, fb: .9, brillo: .28, capa: .9 }), pil = M(0xffc890, { emissiveIntensity: .5 });
    for (const [x, y, z, r] of [[0, .18, 0, .24], [.27, .32, .05, .18], [-.22, .36, -.05, .17], [.05, .48, .02, .15], [-.34, .08, .12, .12]]) { const m = esfera(r, cel, x, y, z, 1.08, .92, 1); o.add(m); for (let i = 0; i < 14; i++) { const d = V(R() - .5, R() - .5, R() - .5).normalize(), p = malla(new THREE.CylinderGeometry(.003, .006, .14, 3), pil); p.position.copy(d).multiplyScalar(r + .05).add(m.position); p.quaternion.setFromUnitVectors(UP, d); o.add(p); } }
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffe8d8, transparent: true, depthWrite: false })); s.userData = { f: R(), x: (R() - .5) * .8 }; o.add(s); vapor.push(s); }
    ser('arqueas', 'arq', 0, -3600, o, 1.25, -.05, .2);
  }
  let ameba;
  { // protista: ameba y paramecio
    const o = new THREE.Group();
    const f = (x, y, z) => { let d = elip(x, y, z, 0, 0, 0, .34, .3, .24); for (const [a, b, r] of [[[.1, .1, 0], [.62, .3, .05], .1], [[-.1, .1, 0], [-.5, .42, 0], .09], [[-.1, -.1, 0], [-.58, -.22, .1], .1], [[.1, -.12, 0], [.3, -.52, 0], .09], [[0, .1, 0], [.05, .55, -.05], .07]]) d = smin(d, caps(x, y, z, a, b, .16, r * .7), .16); return d + ruido(x * 7, y * 7, z * 7) * .018; };
    ameba = malla(mallaSDF(f, [-.75, -.7, -.4], [.8, .72, .4], .035), organico(0xb482f0, { rug: .18, borde: 0xf0d8ff, fb: 1, opaco: .5, brillo: .12, capa: 1 }));
    o.add(esfera(.14, M(0x6a3ab8, { emissiveIntensity: .5 }), .04, .02, 0, 1, .9, .8)); o.add(esfera(.05, M(0xff90d0, { emissiveIntensity: .8 }), .07, .05, .11));
    for (let i = 0; i < 28; i++) o.add(esfera(.015 + R() * .03, M([0xe8c0ff, 0x90f0b0, 0xfff0a0][i % 3], { emissiveIntensity: .6 }), (R() - .5) * .55, (R() - .5) * .42, (R() - .5) * .24, 1, 1, 1, 8));
    o.add(ameba);
    const pm = new THREE.Group(), cuerpo = organico(0x8fa0ff, { rug: .2, borde: 0xe0e8ff, fb: 1, opaco: .75, brillo: .15 }); pm.position.set(.55, -.45, .2); pm.rotation.z = -.8; pm.add(esfera(.12, cuerpo, 0, 0, 0, 1, 2.3, 1, 24)); pm.add(esfera(.05, M(0x4050b0), 0, .04, .06, 1, 1.5, 1));
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.28, x = Math.cos(a) * .125, y = Math.sin(a) * .28, p = malla(new THREE.CylinderGeometry(.002, .004, .07, 3), M(0xd0d8ff, { emissiveIntensity: .5 }), x * 1.15, y * 1.1, 0); p.quaternion.setFromUnitVectors(UP, V(x * 5, y, 0).normalize()); pm.add(p); }
    o.add(pm); ser('protistas', 'pro', 0, -1500, o, 1.2, 0, .25);
  }
  { // plantas: árbol y helecho
    const o = new THREE.Group(), tronco = detallar(new THREE.MeshStandardMaterial({ color: 0x6a4630, roughness: .9 }), { escala: 9, relieve: .03, color2: 0x32221a, estirar: [2, .4, 2] });
    o.add(malla(tubo([[0, -.6, 0], [.03, -.2, 0], [-.02, .2, 0]], .09, 16, 9), tronco));
    const copas = [[0, .48, 0, .36], [-.36, .24, .05, .24], [.37, .28, -.05, .25], [-.15, .7, -.08, .24], [.2, .66, .1, .23]];
    for (const [x, y, z] of copas) o.add(malla(tubo([[0, -.05, 0], [x * .5, y * .55, z * .5], [x, y, z]], .032, 12, 6), tronco));
    const hm = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: .55, emissive: 0x1a4a10, emissiveIntensity: .55 });
    const im = instancias(hoja, hm, 1100, (i, m) => { const [x, y, z, r] = copas[i % 5], d = V(R() - .5, R() - .5, R() - .5).normalize(), k = r * (.55 + R() * .5); return m.compose(V(x + d.x * k, y + d.y * k * .85, z + d.z * k), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), V(.085, .13, .1)); }, { sombra: false });
    for (let i = 0; i < 1100; i++) im.setColorAt(i, C().setHSL(.24 + R() * .12, .65, .24 + R() * .24)); o.add(im);
    for (let i = 0; i < 16; i++) { const [x, y, z, r] = copas[i % 5], d = V(R() - .5, R() - .5, R() * .5 + .2).normalize(); o.add(esfera(.034, M(0xff5a7a, { emissiveIntensity: .5 }), x + d.x * r, y + d.y * r * .85, z + d.z * r, 1, 1, 1, 8)); }
    ser('plantas', 'pla', 0, -385, o, 1.15, 0, .28);
    const h = new THREE.Group(), verde = new THREE.MeshStandardMaterial({ color: 0x6ad24a, side: THREE.DoubleSide, roughness: .5, emissive: 0x1f5212, emissiveIntensity: .7 }), hojitas = [];
    for (let f = 0; f < 9; f++) {
      const a = (f / 8 - .5) * 2.8, z = (R() - .5) * .7, l = .85 + R() * .25, c3 = new THREE.QuadraticBezierCurve3(V(0, -.45, 0), V(Math.sin(a) * l * .35, -.45 + l * .95, z * .5), V(Math.sin(a) * l * .95, -.45 + l * (.35 + Math.cos(a) * .55), z));
      h.add(new THREE.Mesh(new THREE.TubeGeometry(c3, 16, .012, 5), verde));
      for (let i = 2; i < 20; i++) { const u = i / 20, p = c3.getPoint(u), tg = c3.getTangent(u), lado = V(-tg.y, tg.x, 0).normalize(), s = .17 * Math.sin(Math.PI * Math.min(1, u * .85 + .1)); for (const k of [-1, 1]) hojitas.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, lado.clone().multiplyScalar(k).addScaledVector(tg, .6).normalize()), V(s * .42, s, s))); }
    }
    h.add(instancias(hoja, verde, hojitas.length, i => hojitas[i], { sombra: false }));
    ser('plantas', 'hel', 0, -390, h, 1.05, .1, .2);
  }
  { // hongos
    const o = new THREE.Group(), pie = M(0xf2e2c4, { roughness: .7, emissiveIntensity: .18 }), lam = M(0xffd9a8, { side: THREE.DoubleSide, emissiveIntensity: .35 });
    for (const [x, z, h, r, col] of [[0, 0, .78, .4, 0xe23a22], [-.45, .18, .46, .24, 0xf2a21c], [.45, .12, .38, .2, 0xe8501c], [.2, .3, .2, .11, 0xf2a21c]]) {
      const y0 = -.55; o.add(malla(tubo([[x, y0, z], [x + .02, y0 + h * .5, z], [x - .01, y0 + h, z]], r * .2, 14, 10), pie)); o.add(esfera(r * .3, pie, x, y0 + .02, z, 1, .7, 1));
      const perfil = [[0, r * .62], [r * .4, r * .56], [r * .75, r * .39], [r * .97, r * .14], [r, 0], [r * .9, -r * .03]].map(p => new THREE.Vector2(...p)); o.add(malla(new THREE.LatheGeometry(perfil, 36), M(col, { side: THREE.DoubleSide, roughness: .25, clearcoat: 1, emissiveIntensity: .22 }), x, y0 + h, z));
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28, l = malla(new THREE.BoxGeometry(r * .78, .022 * r, .006), lam, x + Math.cos(a) * r * .5, y0 + h - r * .02, z + Math.sin(a) * r * .5); l.rotation.y = -a; o.add(l); }
      for (let i = 0; i < 13; i++) { const a = R() * 6.28, v = .12 + R() * .72, rr = r * v, yy = r * .62 * Math.sqrt(1 - v * v * .95); o.add(esfera(r * (.04 + R() * .05), M(0xfff4dc), x + Math.cos(a) * rr, y0 + h + yy - r * .015, z + Math.sin(a) * rr, 1, .45, 1, 8)); }
    }
    const hifa = M(0xffe8b0, { emissiveIntensity: .8 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; o.add(malla(tubo([[0, -.55, 0], [Math.cos(a) * .3, -.62 - R() * .08, Math.sin(a) * .25], [Math.cos(a + .3) * .7, -.66 - R() * .25, Math.sin(a) * .5]], .007, 18, 4), hifa)); }
    ser('hongos', 'hon', 0, -900, o, 1.15, 0, .3);
  }
  let alasM; 
  { // insecto: mariposa morfo
    const o = new THREE.Group(), tex = lienzo(256, 256, g => {
      const ala = (dib) => { g.beginPath(); dib(); g.closePath(); const gr = g.createRadialGradient(10, 130, 10, 60, 120, 230); gr.addColorStop(0, '#0a2a70'); gr.addColorStop(.35, '#1478ff'); gr.addColorStop(.72, '#48c8ff'); gr.addColorStop(.86, '#10306a'); gr.addColorStop(1, '#06101e'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#050a14'; g.lineWidth = 9; g.stroke(); };
      ala(() => { g.moveTo(4, 128); g.bezierCurveTo(30, 30, 160, -10, 248, 18); g.bezierCurveTo(240, 90, 180, 140, 4, 140); });
      ala(() => { g.moveTo(4, 135); g.bezierCurveTo(130, 130, 215, 170, 160, 235); g.bezierCurveTo(90, 275, 30, 200, 4, 150); });
      g.strokeStyle = 'rgba(2,8,20,.55)'; g.lineWidth = 2.5; for (const [x, y] of [[230, 30], [220, 75], [170, 115], [110, 30], [175, 200], [110, 235], [200, 160]]) { g.beginPath(); g.moveTo(6, 135); g.quadraticCurveTo(x * .5, y * .6 + 50, x, y); g.stroke(); }
      g.fillStyle = '#eaf6ff'; for (const [x, y] of [[236, 30], [226, 56], [208, 82], [186, 100], [168, 212], [142, 232], [112, 237]]) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
    });
    const am = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .45, side: THREE.DoubleSide, transparent: true, alphaTest: .4, roughness: .35, metalness: .2 });
    alasM = [1, -1].map(s => { const piv = new THREE.Group(), p = new THREE.PlaneGeometry(.75, .85).translate(.375, 0, 0), m = malla(p, am); m.scale.x = s; piv.add(m); piv.userData.s = s; o.add(piv); return piv; });
    const neg = M(0x1a1626); o.add(esfera(.05, neg, 0, .02, .01, 1, 3.4, 1)); o.add(esfera(.055, neg, 0, .24, .02)); for (const s of [-1, 1]) { o.add(malla(tubo([[s * .02, .27, 0], [s * .1, .42, .04], [s * .2, .5, .06]], .006, 12, 4), neg)); o.add(esfera(.018, neg, s * .2, .5, .06)); }
    o.rotation.set(-.15, -.15, .2); ser('animales', 'ins', 0, -200, o, 1.05, 0, .35);
  }
  let colaPez;
  { // pez
    const o = new THREE.Group(), geo = mallaSDF((x, y, z) => { let d = elip(x, y, z, .06, 0, 0, .46, .27, .13); return smin(d, caps(x, y, z, [-.2, 0, 0], [-.52, 0, 0], .13, .045), .12); }, [-.62, -.34, -.18], [.58, .34, .18], .022, (x, y) => { const f = Math.abs(((x + 1) % .27) - .135); return C(x > .34 ? 0xffb020 : f < .03 ? 0x101018 : f < .045 ? 0xf4f8ff : y > .12 ? 0x1f6cd0 : 0xff9a18); });
    o.add(malla(geo, M(0xffffff, { vertexColors: true, emissive: 0x2a1404, emissiveIntensity: .8, roughness: .28, clearcoat: 1, iridescence: .4 })));
    const fin = M(0xffd040, { side: THREE.DoubleSide, transparent: true, opacity: .88, emissiveIntensity: .35 });
    const forma = pts => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(...pts[i], ...pts[i + 1]); return new THREE.ShapeGeometry(s, 10); };
    colaPez = new THREE.Group(); colaPez.position.x = -.48; colaPez.add(malla(forma([[0, 0], [-.1, .2], [-.3, .25], [-.18, 0], [-.3, -.25], [-.1, -.2], [0, 0]]), fin)); o.add(colaPez);
    o.add(malla(forma([[-.18, .2], [-.05, .5], [.2, .38], [.22, .3], [.25, .23]]), fin), malla(forma([[-.15, -.2], [-.05, -.45], [.12, -.34], [.1, -.28], [.1, -.23]]), fin));
    for (const s of [-1, 1]) { o.add(esfera(.062, M(0xffffff), .32, .07, s * .085)); o.add(esfera(.036, M(0x05060a, { emissiveIntensity: 0 }), .34, .07, s * .132)); o.add(esfera(.011, new THREE.MeshBasicMaterial({ color: 0xffffff }), .352, .086, s * .165)); const a = malla(forma([[0, 0], [-.08, .1], [-.2, .02], [-.1, -.1], [0, 0]]), fin, .1, -.08, s * .145); a.rotation.y = s * .5; o.add(a); }
    o.rotation.y = .15; ser('animales', 'pez', 0, -480, o, 1.05, 0, .25);
  }
  let persona;
  { // persona sencilla
    const o = new THREE.Group(), piel = M(0xb8784e, { roughness: .6, emissiveIntensity: .2 }), ropa = M(0x1f9ad6, { roughness: .7 }), pant = M(0x35406e, { roughness: .7, emissiveIntensity: .2 }), pelo = M(0x1c120c, { roughness: .6, emissiveIntensity: .05 }), zap = M(0xf0f0f0);
    const cap = (a, b, r, m) => { const va = V(...a), vb = V(...b), d = vb.clone().sub(va), x = malla(new THREE.CapsuleGeometry(r, d.length(), 6, 14), m); x.position.copy(va).addScaledVector(d, .5); x.quaternion.setFromUnitVectors(UP, d.normalize()); o.add(x); };
    for (const s of [-1, 1]) { cap([s * .09, -.08, 0], [s * .11, -.34, 0], .07, pant); cap([s * .11, -.34, 0], [s * .12, -.6, 0], .058, pant); o.add(esfera(.07, zap, s * .125, -.66, .04, 1, .6, 1.6)); }
    cap([0, -.04, 0], [0, .28, 0], .15, ropa); o.add(esfera(.16, pant, 0, -.06, 0, 1, .6, .8));
    cap([-.18, .3, 0], [-.29, .06, .02], .045, ropa); cap([-.29, .06, .02], [-.32, -.16, .08], .036, piel); o.add(esfera(.045, piel, -.325, -.19, .09));
    cap([.18, .3, 0], [.34, .24, .03], .045, ropa); cap([.34, .24, .03], [.38, .5, .06], .036, piel); o.add(esfera(.047, piel, .385, .54, .065));
    cap([0, .35, 0], [0, .46, 0], .045, piel); o.add(esfera(.135, piel, 0, .57, 0, .93, 1.06, .95, 28)); o.add(esfera(.145, pelo, 0, .605, -.028, 1, 1, 1, 28)); o.add(esfera(.075, pelo, 0, .71, -.02, 1.3, .8, 1.1));
    for (const s of [-1, 1]) o.add(esfera(.016, pelo, s * .048, .575, .126)); const boca = malla(new THREE.TorusGeometry(.038, .007, 6, 16, Math.PI), M(0x6a2a20), 0, .54, .12); boca.rotation.z = Math.PI; o.add(boca);
    persona = ser('animales', 'mam', 0, -.3, o, 1.05, .05, .45);
    // antepasado mamífero: el brazo de la rama ya existe, aquí brilla un pequeño mamífero antiguo
    const m = new THREE.Group(), pelaje = M(0x8a6248, { roughness: .9 }); m.add(esfera(.2, pelaje, 0, 0, 0, 1.5, .95, 1)); m.add(esfera(.12, pelaje, .3, .1, 0, 1.15, 1, 1)); m.add(esfera(.05, pelaje, .44, .07, 0, 1.5, .8, .8)); m.add(esfera(.018, M(0x100808), .5, .07, 0));
    for (const s of [-1, 1]) { m.add(esfera(.05, M(0xc08878), .27, .22, s * .07, .5, 1, 1)); m.add(esfera(.02, M(0x050404), .37, .13, s * .09)); for (const x of [-.15, .15]) m.add(esfera(.05, pelaje, x, -.18, s * .1, .8, 1.2, .8)); }
    m.add(malla(tubo([[-.28, 0, 0], [-.55, -.05, 0], [-.68, .14, 0], [-.6, .25, 0]], .022, 24, 6), M(0xc09078)));
    ser('animales', 'mam', -150, -200, m, .75, .1, .28, .25);
  }
  { // tucán pico iris
    const o = new THREE.Group();
    const geo = mallaSDF((x, y, z) => { let d = elip(x, y, z, -.04, -.08, 0, .26, .32, .19); d = smin(d, elip(x, y, z, .08, .26, 0, .17, .17, .15), .14); return smin(d, caps(x, y, z, [-.16, -.25, 0], [-.42, -.62, 0], .1, .045), .08); }, [-.55, -.72, -.25], [.32, .46, .25], .02, (x, y) => C(x > -.0 && y > -.04 && y < .36 - (x - .1) * .2 && x > .03 + (y < .14 ? -.06 : 0) ? 0xffe016 : y < -.34 && x > -.28 ? 0xd8251a : 0x14121c));
    o.add(malla(geo, M(0xffffff, { vertexColors: true, emissive: 0x141018, emissiveIntensity: 1, roughness: .45, sheen: .7, sheenColor: C(0x4a50a0) })));
    const pico = new THREE.SphereGeometry(1, 36, 24), p = pico.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1) / 2, y = p.getY(i), z = p.getZ(i), alto = .125 * (1 - u ** 3 * .72), x = u * .56, caida = -u * u * .12; p.setXYZ(i, x, (y > 0 ? y : y * .75) * alto / Math.max(.35, Math.sqrt(1 - (p.getX(i)) ** 2) * .4 + .6) + caida, z * .075 * (1 - u * .6)); const c = C(u > .84 ? 0xd81c18 : y < -.15 ? (u > .5 ? 0x2a9ad8 : 0x8ac83a) : u > .2 && u < .6 && y < .45 ? 0xff8a1a : 0x9ad83a); if (Math.abs(y) < .07) c.set(0x203018); col.push(c.r, c.g, c.b); }
    pico.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pico.computeVertexNormals();
    const pk = malla(pico, M(0xffffff, { vertexColors: true, emissive: 0x302408, roughness: .25, clearcoat: 1 }), .2, .29, 0); pk.rotation.z = -.08; o.add(pk);
    for (const s of [-1, 1]) { o.add(esfera(.058, M(0xc8e040), .13, .32, s * .13)); o.add(esfera(.03, M(0x08080a, { emissiveIntensity: 0 }), .14, .32, s * .176)); o.add(esfera(.009, new THREE.MeshBasicMaterial({ color: 0xffffff }), .152, .333, s * .203)); o.add(esfera(.1, M(0x1a1830), -.1, -.08, s * .17, 1.5, 1.9, .35)); o.add(malla(tubo([[-.02, -.34, s * .09], [.02, -.48, s * .09], [.1, -.5, s * .09]], .022, 10, 6), M(0x6a90b8))); }
    o.add(malla(tubo([[-.4, -.52, 0], [.05, -.52, 0], [.42, -.5, 0]], .034, 16, 8), detallar(new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: .9 }), { escala: 14, relieve: .02 })));
    ser('animales', 'ave', 0, -60, o, 1.1, .1, .42);
  }
  let dino;
  { // dinosaurio (saurópodo): rama que terminó
    const o = new THREE.Group(), geo = mallaSDF((x, y, z) => {
      let d = elip(x, y, z, 0, 0, 0, .38, .23, .18); d = smin(d, caps(x, y, z, [.25, .05, 0], [.55, .46, 0], .12, .055), .12); d = smin(d, caps(x, y, z, [.55, .46, 0], [.63, .6, 0], .055, .04), .05);
      d = smin(d, elip(x, y, z, .7, .62, 0, .1, .06, .06), .04); d = smin(d, caps(x, y, z, [-.28, 0, 0], [-.66, -.14, 0], .12, .04), .1); d = smin(d, caps(x, y, z, [-.66, -.14, 0], [-.98, -.08, 0], .04, .01), .04);
      for (const px of [-.22, .2]) for (const s of [-1, 1]) d = smin(d, caps(x, y, z, [px, -.08, s * .1], [px + .02, -.43, s * .12], .085, .055), .06); return d; }, [-1.05, -.52, -.25], [.85, .72, .25], .022, (x, y, z) => C(0x5f8a58).lerp(C(0xc8b878), suave(.02, -.2, y)).multiplyScalar(.85 + ruido(x * 18, y * 18, z * 18) * .25));
    dino = M(0xffffff, { vertexColors: true, emissive: 0x0e1a0c, emissiveIntensity: 1, roughness: .7, clearcoat: .1, transparent: true }); o.add(malla(geo, dino));
    for (const s of [-1, 1]) o.add(esfera(.014, M(0x050505), .73, .645, s * .055));
    const x = ser('animales', 'rep', -66, -230, o, 1.3, .2, .3, .3);
    const et = rotulo('extinto', { color: '#ffd0c8', tam: .36 }); et.position.set(0, -.62, .3); x.g.add(et); x.extinto = et;
  }

  // ——— Cartel de LUCA ———
  const lucaG = new THREE.Group(); lucaG.position.set(0, .75, .25); escena.add(lucaG);
  const luca = esfera(.34, organico(0xffe8a0, { rug: .2, borde: 0xffffff, fb: 1.2, opaco: .55, brillo: .5 }), 0, 0, .15); lucaG.add(luca);
  for (let i = 0; i < 16; i++) luca.add(esfera(.03 + R() * .03, M(0xfff8d0, { emissiveIntensity: 1.2 }), (R() - .5) * .34, (R() - .5) * .34, (R() - .5) * .34, 1, 1, 1, 8));
  const sLuca = rotulo('LUCA', { color: '#fff4c0', tam: .42 }); sLuca.position.set(.85, .02, .6); lucaG.add(sLuca);

  // ——— Cámaras ———
  const de = (g, i = 0) => seres.filter(s => s.grupo === g)[i].g.position;
  const cam = (p, d = 4.6, fov = 36) => ({ pos: [p.x, p.y + .25, p.z + d], mira: [p.x, p.y, p.z], fov });
  const medio = (a, b) => a.clone().lerp(b, .5);
  const camaras = {
    inicio: { pos: [0, 4.9, 18.4], mira: [0, 4.55, 0], get fov() { return esc.w < esc.h ? 68 : 40; } }, raiz: { pos: [0, 2.2, 6.6], mira: [0, 1.3, 0], fov: 38 },
    bacterias: cam(medio(de('bacterias'), de('bacterias', 1)), 7.6), arqueas: cam(de('arqueas'), 4.2), protistas: cam(de('protistas'), 4.2),
    plantas: cam(medio(de('plantas'), de('plantas', 1)), 6), hongos: cam(de('hongos'), 4.6), animales: { pos: [6, 4.7, 13.2], mira: [6, 4.2, 0], fov: 40 }
  };
  camaras.animales.ampMax = 2;
  const camEuc = { pos: [2.6, 6, 16], mira: [2.6, 5.4, 0], fov: 40 };

  const puntoDe = (id) => () => id === 'luca' ? [0, 1.15, .7] : (() => { const s = seres.filter(x => x.grupo === id)[id === 'animales' ? 2 : 0]; return [s.g.position.x, s.g.position.y + (id === 'animales' ? .7 : .85), s.g.position.z + .2]; })();
  const puntos = Object.entries(FICHAS).map(([id, [n, c]]) => ({ id, n, p: puntoDe(id), cam: c }));
  const visto = id => { if (!FICHAS[id]) return; if (id === 'luca') { dominio = reino = ''; return; } reino = id; dominio = GRUPOS[id].dominio; visitados.add(id); };

  const bolas = [...seres.map(s => ({ id: s.grupo, s, p: s.g.position, r: .7 })), { id: 'luca', p: lucaG.position, r: .6 }];
  const buscar = ray => {
    let mejor, d = 1e9;
    for (const b of bolas) { if (b.s && b.s.k < .3) continue; if (ray.ray.distanceSqToPoint(b.p) < b.r * b.r) { const q = ray.ray.origin.distanceToSquared(b.p); if (q < d) { d = q; mejor = b.id; } } }
    if (mejor) return mejor;
    for (const h of ray.intersectObjects(mallas, false)) if (Math.hypot(h.point.x / 1.17, h.point.y - .35) <= uR.value + .1) return h.object.userData.g;
  };

  const materiales = s => { if (!s.mats) { s.mats = new Map(); s.obj.traverse(o => { const m = o.material; if (m?.color && !s.mats.has(m)) s.mats.set(m, [m.color.clone(), m.emissiveIntensity]); }); } return s.mats; };
  const iluminar = () => {
    uIlu.value = ILU[val.iluminar] || 0;
    for (const s of seres) { const si = !uIlu.value || DOM[s.grupo] === uIlu.value; for (const [m, [c, e]] of materiales(s)) { m.color.copy(c).multiplyScalar(si ? 1 : .09); if (e !== undefined) m.emissiveIntensity = si ? e : 0; } s.halo.visible = si; }
  };

  function cuadro(dt, t) {
    uTm.value = t;
    tVista += (val.tiempo - tVista) * (1 - Math.exp(-dt * 5)); if (Math.abs(val.tiempo - tVista) < .05) tVista = val.tiempo;
    const r = radio(tVista); uR.value = r + (tVista >= 0 ? .2 : 0);
    frente.scale.set(Math.max(.01, r), Math.max(.01, r), 1); frente.visible = tVista < -5;
    for (const a of anillos) a.l.material.opacity = .22;
    for (const s of seres) {
      const meta = tVista >= s.ap ? 1 : 0; s.k = s.k < 0 ? meta : s.k + (meta - s.k) * (1 - Math.exp(-dt * 6));
      s.g.visible = s.k > .01; // el organismo viaja en la punta de su rama mientras crece
      const tp = Math.min(s.t || 0, tVista), pp = punto(s.ramaId, tp), cr = mez(.45, 1, suave(3, 8.2, radio(tp))); s.g.position.set(pp[0] + s.off[0] * cr, pp[1] + s.off[1] * cr, pp[2] + s.off[2]); const q = s.k * s.esc * cr; s.obj.scale.setScalar(q); s.obj.position.y = Math.sin(t * 1.1 + s.g.position.x) * .03; s.halo.material.opacity = .42 * s.k;
      if (s.extinto) { const ext = tVista > -66; s.extinto.visible = ext && s.k > .5; dino.opacity = ext ? .75 : 1; }
    }
    alasM.forEach(a => a.rotation.y = -a.userData.s * (.25 + .55 * Math.abs(Math.sin(t * 2.6))));
    colaPez.rotation.y = Math.sin(t * 4) * .45; ameba.scale.set(1 + Math.sin(t * .9) * .05, 1 + Math.sin(t * 1.2 + 1) * .06, 1);
    persona.obj.rotation.y = Math.sin(t * .5) * .25;
    for (const s of vapor) { const u = (s.userData.f + t * .16) % 1; s.position.set(s.userData.x * (.5 + u) + Math.sin(u * 7 + s.userData.f * 9) * .1, -.35 + u * 1.35, .1); s.scale.setScalar(.2 + u * .5); s.material.opacity = .2 * Math.sin(Math.PI * u); }
    for (const e of enlaces) { const ok = tVista >= e.t; e.m.visible = e.s.visible = ok && uIlu.value === 0; if (!ok) continue; const p = e.m.geometry.attributes.position; for (let i = 0; i < e.n; i++) { const u = (i / e.n + t * .07) % 1, q = e.c3.getPoint(u); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true; }
    lucaG.scale.setScalar(1 + Math.sin(t * 2) * .03); luca.rotation.y = t * .3; motas.userData.u.t.value = t; domo.userData.u.t.value = t;
  }
  cuadro(0, 0);

  return {
    ambiente: 'bosque', puntos, valores: val, camaras,
    controles: [
      { id: 'tiempo', t: 'r', n: 'Tiempo (millones de años; 0 = hoy)', min: T_MIN, max: 0, paso: 10, u: 'Ma', d: 0 },
      { id: 'zoom', t: 'o', n: 'Acercar a', op: [['todo', 'Todo'], ['eucariotas', 'Eucariotas'], ['animales', 'Animales']] },
      { id: 'iluminar', t: 'o', n: 'Iluminar dominio', op: [['ninguno', 'Ninguno'], ['bacterias', 'Bacterias'], ['arqueas', 'Arqueas'], ['eucariotas', 'Eucariotas']] }],
    poner(k, v) {
      if (k === 'tiempo') { const antes = ramasVisibles(val.tiempo); val.tiempo = lim(+v || 0, T_MIN, 0); if (ramasVisibles(val.tiempo) > antes) audio.efecto('burbuja'); if (!this.dicho) { this.dicho = 1; avisar('Las fechas son aproximadas y los organismos de las puntas están muy agrandados. Cada arco marca un momento del pasado.', 8); } }
      else if (k === 'zoom') { val.zoom = v; audio.efecto('toque'); esc.ir(v === 'animales' ? camaras.animales : v === 'eucariotas' ? camEuc : camaras.inicio); }
      else if (k === 'iluminar') { val.iluminar = v; iluminar(); audio.efecto('toque'); if (v === 'eucariotas') avisar('Eucariotas: células con núcleo. Protistas, plantas, hongos y animales. «Protistas» reúne linajes muy distintos.', 7); }
      return false;
    },
    visto,
    estado: () => ({ ...val, ramas: ramasVisibles(val.tiempo), dominio, reino, visitados: visitados.size }),
    lecturas: () => [['Momento', fechaTexto(val.tiempo)], ['Qué pasa', hito(val.tiempo)], ['Ramas visibles', `${ramasVisibles(val.tiempo)} de ${RAMAS.length}`], ['Grupos visitados', `${visitados.size} de 6`], ['Último grupo', reino ? `${GRUPOS[reino].n} · dominio ${dominio}` : '—']],
    tocar(ray) { const id = buscar(ray); if (id) { visto(id); audio.efecto('toque'); refrescar(); } return id; },
    sobre: ray => !!buscar(ray),
    tick: cuadro,
    foco: () => esc.orb.d
  };
}
