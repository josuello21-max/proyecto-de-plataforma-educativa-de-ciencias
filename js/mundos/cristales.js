// Cristales: la red de átomos ampliada (crece, vibra, se funde, se rompe) junto a la pieza que se ve a simple vista.
import { azar, lim, mez, suave, fmt, lienzo, matriz, tubo, detallar, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { SUSTANCIAS, T_SUBLIMA, T_GRAFITIZA, estadoFisico, conduce, golpear, amplitud, red } from '../modelos/cristales.js';

const ATOMOS = { Na: [.2, 0x9a5cf0], Cl: [.34, 0x37c455], C: [.2, 0x2c3038], O: [.24, 0xe2382e], H: [.13, 0xeef3f8], Cu: [.36, 0xd8793f] };
const CX = -1.75, CY = 2.75, PX = 2.35, PZ = .75, PY = .56; // centro de la red y de la pieza
const N_MAX = 260, E_MAX = 900, EL_MAX = 300, DUR = 12;
const ORDEN = ['sal', 'diamante', 'grafito', 'hielo', 'cobre'];

// ——— Poliedros convexos: piezas talladas que se pueden cortar por un plano ———
function cortar(caras, n, d) { // conserva el lado n·p ≤ d y cierra la herida
  const out = [], borde = [];
  for (const cara of caras) {
    const q = [];
    for (let i = 0; i < cara.length; i++) {
      const a = cara[i], b = cara[(i + 1) % cara.length], da = a[0] * n[0] + a[1] * n[1] + a[2] * n[2] - d, db = b[0] * n[0] + b[1] * n[1] + b[2] * n[2] - d;
      if (da <= 1e-7) q.push(a);
      if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db), p = a.map((v, k) => v + (b[k] - v) * t); q.push(p); borde.push(p); }
      else if (Math.abs(da) <= 1e-7) borde.push(a);
    }
    if (q.length > 2) out.push(q);
  }
  const u = []; for (const p of borde) if (!u.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-4)) u.push(p);
  if (u.length > 2) {
    const c = [0, 1, 2].map(k => u.reduce((s, p) => s + p[k], 0) / u.length), L = Math.hypot(...n), w = n.map(v => v / L);
    const a = u[0].map((v, k) => v - c[k]), la = Math.hypot(...a), e1 = a.map(v => v / la), e2 = [w[1] * e1[2] - w[2] * e1[1], w[2] * e1[0] - w[0] * e1[2], w[0] * e1[1] - w[1] * e1[0]];
    const ang = p => { const r = p.map((v, k) => v - c[k]); return Math.atan2(r[0] * e2[0] + r[1] * e2[1] + r[2] * e2[2], r[0] * e1[0] + r[1] * e1[1] + r[2] * e1[2]); };
    out.push(u.sort((p, q) => ang(p) - ang(q)));
  }
  return out;
}
const caja = (x, y, z, c = 0) => { // caja con aristas biseladas
  let q = []; const v = (i, j, k) => [i * x / 2, j * y / 2, k * z / 2];
  for (const s of [-1, 1]) q.push([v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1)], [v(-1, s, -1), v(-1, s, 1), v(1, s, 1), v(1, s, -1)], [v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s)]);
  if (c) for (const a of [-1, 1]) for (const b of [-1, 1]) { q = cortar(q, [a, b, 0], (x + y) / 2 * .5 * 2 - (x + y) / 2 * 0 - c - (0)); q = cortar(q, [0, a, b], (y + z) / 2 - c); q = cortar(q, [a, 0, b], (x + z) / 2 - c); }
  return q;
};
function brillante(R) {
  const P = (ang, r, y) => [Math.cos(ang) * r * R, y * R, Math.sin(ang) * r * R], o = Math.PI / 8, F = [];
  const T = i => P(i * 2 * o, .55, .36), S = i => P((2 * i + 1) * o, .78, .24), G = (j, y = .04) => P(j * o, 1, y), M = i => P((2 * i + 1) * o, .5, -.47), C = [0, -.88 * R, 0];
  F.push(Array.from({ length: 8 }, (_, i) => T(i)));
  for (let i = 0; i < 8; i++) {
    const a = (i + 7) % 8;
    F.push([T(i), T(i + 1), S(i)], [T(i), S(a), G(2 * i)], [T(i), G(2 * i), S(i)], [S(i), G(2 * i), G(2 * i + 1)], [S(i), G(2 * i + 1), G(2 * i + 2)]);
    F.push([G(2 * i, -.02), M(i), G(2 * i + 1, -.02)], [G(2 * i + 1, -.02), M(i), G(2 * i + 2, -.02)], [C, M(a), G(2 * i, -.02)], [C, G(2 * i, -.02), M(i)]);
  }
  for (let j = 0; j < 16; j++) F.push([G(j), G(j, -.02), G(j + 1, -.02), G(j + 1)]);
  return F;
}

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .25; esc.bloom.strength = .3; esc.bloom.threshold = 1.05;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(17);
  const val = { sustancia: 'sal', T: 298, corriente: false };
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const acero = std({ color: 0xc9ced4, metalness: 1, roughness: .28 }), hierro = std({ color: 0x272b31, metalness: .6, roughness: .45, clearcoat: .4 }), laton = std({ color: 0xc9a45c, metalness: 1, roughness: .28 }), ceramica = std({ color: 0xd9d2c3, roughness: .55, clearcoat: .4 }), madera = std({ color: 0x5a3418, roughness: .45, clearcoat: .5 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (w, h, d, x, y, z, padre = escena) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); padre.add(m); return m; };
  const cartel = (w, h, ancho, x, y, z, rx = 0) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.x = rx; escena.add(m); return { m, t }; };

  // ═════════════ Proyector de la vista ampliada ═════════════
  pon(torno([[0, 0], [1.7, 0], [1.78, .1], [1.55, .3], [1.2, .36], [0, .36]], 72), hierro, CX, 0, 0);
  pon(new THREE.TorusGeometry(1.5, .04, 10, 96), laton, CX, .34, 0).rotation.x = Math.PI / 2;
  const lenteM = std({ color: 0x113344, emissive: 0x3fb8ff, emissiveIntensity: .55, roughness: .1, clearcoat: 1 }); pon(new THREE.CylinderGeometry(1.1, 1.1, .06, 64), lenteM, CX, .38, 0);
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.05, 3.6, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){float a=pow(1.-u.y,2.2)*.11*(.75+.25*sin(u.x*75.+t*.6)*sin(u.x*31.-t*.4));gl_FragColor=vec4(vec3(.35,.75,1.)*a,1.);}' }));
  haz.position.set(CX, 2.2, 0); escena.add(haz);
  // fondo oscuro detrás de la red: los átomos se leen contra él
  const oscuro = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u)*2.;gl_FragColor=vec4(.003,.009,.02,.985*(1.-smoothstep(.3,1.,d)));}' })); oscuro.position.set(CX, CY, -2.2); escena.add(oscuro);
  const placaT = cartel(760, 190, 2.9, CX, .34, 1.88, -.38);

  // ═════════════ Red cristalina ═════════════
  const grupo = new THREE.Group(); grupo.position.set(CX, CY, 0); escena.add(grupo);
  const inst = (geo, mat, n, sombra, padre = grupo) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = sombra; m.count = 0; padre.add(m); return m; };
  const atM = inst(new THREE.IcosahedronGeometry(1, 3), std({ roughness: .26, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.1 }), N_MAX, true);
  atM.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.);\n#ifdef USE_COLOR\ntotalEmissiveRadiance+=vColor.rgb*(.08+fr*.5);\n#elif defined(USE_INSTANCING_COLOR)\ntotalEmissiveRadiance+=vColor.rgb*(.08+fr*.5);\n#endif'); };
  const enM = inst(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), std({ roughness: .3, metalness: .4, clearcoat: .8 }), E_MAX, false);
  const elM = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8fe8ff).multiplyScalar(1.8) }), EL_MAX, false);
  const destellos = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, color: 0xaee8ff })); grupo.add(s); return s; });
  // electrodos de la vista ampliada
  const signoT = (s, c) => lienzo(64, 64, g => { g.fillStyle = c; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(16, 28, 32, 8); if (s === '+') g.fillRect(28, 16, 8, 32); });
  const placas = [-1, 1].map(s => { const g = new THREE.Group(); const m = pon(new THREE.BoxGeometry(.09, 2.7, 1.9), std({ color: s < 0 ? 0x33363d : 0xa8322a, metalness: .6, roughness: .35 }), 0, 0, 0, g); m.castShadow = false; const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: signoT(s < 0 ? '−' : '+', s < 0 ? '#2a2e36' : '#c0392b'), depthWrite: false })); e.scale.setScalar(.45); e.position.y = 1.65; g.add(e); g.position.x = s * 2.45; g.userData.s = s; grupo.add(g); g.visible = false; return g; });

  let cr = null, N = 0, esc3 = 1, gf = 0, creciendo = false, crecido = false, tCrece = 0;
  let uni = [], golpe = null, golpes = 0, rompio = false, deformado = false, tGolpe = 99, mL = 0, mG = 0, deriva = 0, brill = 0;
  const pos = Array.from({ length: N_MAX }, () => V()), color = new THREE.Color();
  function armarRed() {
    cr = red(val.sustancia); N = cr.atomos.length;
    let h = 0; for (const a of cr.atomos) h = Math.max(h, Math.abs(a.p[0]), Math.abs(a.p[1]), Math.abs(a.p[2]) * .8);
    esc3 = 1.7 / (h + (val.sustancia === 'cobre' ? .45 : .3));
    // una unidad es lo que se mueve junto al fundir: un átomo, o una molécula de agua
    const cent = new Map(); for (const a of cr.atomos) if (a.el === 'O') cent.set(a.mol, a.p);
    uni = cr.atomos.map((a, i) => { const k = a.mol ?? i, r = azar(k * 7 + 3), c = cent.get(a.mol) ?? a.p, dir = V(r() - .5, r() - .5, r() - .5).normalize(); return { c: V(...c), rel: V(...a.p).sub(V(...c)), d: V(r() - .5, r() - .5, r() - .5), f: [r() * 6.28, r() * 6.28, r() * 6.28], w: .6 + r() * .9, eje: V(r() - .5, r() - .5, r() - .5).normalize(), dir, rg: r(), f1: r() * 6.28 }; });
    atM.count = N; cr.atomos.forEach((a, i) => atM.setColorAt(i, color.set(ATOMOS[a.el][1]))); atM.instanceColor.needsUpdate = true;
    gf = cr.inicial; creciendo = false; crecido = false; cr.enl0 = cr.enlaces;
    pintarPlaca();
  }
  function pintarPlaca() {
    const m = SUSTANCIAS[val.sustancia], { g } = placaT.t.userData; g.clearRect(0, 0, 760, 190); g.fillStyle = 'rgba(10,20,34,.92)'; g.beginPath(); g.roundRect(6, 6, 748, 178, 34); g.fill(); g.strokeStyle = '#c9a45c'; g.lineWidth = 6; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 66px Figtree,sans-serif'; g.fillText(m.n, 380, 58, 700); g.fillStyle = '#9fd8ff'; g.font = '700 40px Figtree,sans-serif'; g.fillText('red ' + m.red, 380, 118, 700); g.fillStyle = '#ffd98a'; g.font = '600 34px Figtree,sans-serif'; g.fillText(m.enlace === 'puentes de hidrógeno' ? 'moléculas unidas por puentes de hidrógeno' : 'enlace ' + m.enlace, 380, 160, 700); placaT.t.needsUpdate = true;
  }

  // ═════════════ Pieza a simple vista, sobre su placa térmica ═════════════
  pon(torno([[0, 0], [1.3, 0], [1.34, .08], [1.15, .26], [0, .26]], 64), hierro, PX, 0, PZ);
  const resM = std({ color: 0x3a2a22, roughness: .6, emissive: 0xff4a10, emissiveIntensity: 0 });
  for (const r of [.95, 1.07]) pon(new THREE.TorusGeometry(r, .035, 8, 72), resM, PX, .29, PZ).rotation.x = Math.PI / 2;
  pon(torno([[0, .27], [.86, .27], [.92, .34], [1, .54], [1.06, .56], [1.06, .6], [.94, .6], [.86, .5], [0, .5]], 64), ceramica, PX, 0, PZ);
  const lcdT = lienzo(320, 96, () => { }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(.9, .27), new THREE.MeshBasicMaterial({ map: lcdT })); lcd.position.set(PX, .14, PZ + 1.31); lcd.rotation.x = -.12; escena.add(lcd);
  const pieza = new THREE.Group(); pieza.position.set(PX, PY - .05, PZ); escena.add(pieza);
  const geoDe = caras => { const p = []; for (const c of caras) for (let i = 1; i < c.length - 1; i++) p.push(...c[0], ...c[i], ...c[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    // normales hacia fuera aunque la cara venga al revés
    const P = g.attributes.position, n = g.attributes.normal, c = [0, 0, 0]; for (let i = 0; i < P.count; i++) { c[0] += P.getX(i) / P.count; c[1] += P.getY(i) / P.count; c[2] += P.getZ(i) / P.count; }
    for (let i = 0; i < P.count; i += 3) { if (n.getX(i) * (P.getX(i) - c[0]) + n.getY(i) * (P.getY(i) - c[1]) + n.getZ(i) * (P.getZ(i) - c[2]) < 0) { const a = [P.getX(i + 1), P.getY(i + 1), P.getZ(i + 1)]; P.setXYZ(i + 1, P.getX(i + 2), P.getY(i + 2), P.getZ(i + 2)); P.setXYZ(i + 2, ...a); } } g.computeVertexNormals(); return g; };

  const salM = detallar(std({ color: 0xe8f1fb, roughness: .08, transparent: true, opacity: .74, clearcoat: 1, envMapIntensity: 3, emissive: 0x8298ac, emissiveIntensity: .22, side: THREE.DoubleSide }), { escala: 3.2, relieve: .02, color2: 0x9fb4c8, contraste: 1.8 });
  const hieloM = detallar(std({ color: 0xbfe6ff, roughness: .1, transparent: true, opacity: .68, clearcoat: 1, envMapIntensity: 2.8, emissive: 0x3a7ea8, emissiveIntensity: .2 }), { escala: 2.4, relieve: .05, color2: 0xf2fbff, contraste: 1.4 });
  const grafM = detallar(std({ color: 0x737a86, metalness: .85, roughness: .34, clearcoat: .5 }), { escala: 2.5, estirar: [1, 9, 1], relieve: .05, color2: 0x30343c, contraste: 1.6 });
  const cobreM = std({ color: 0xd9793f, metalness: 1, roughness: .24, clearcoat: .5, envMapIntensity: 1.6 });
  // diamante: refracción y dispersión simuladas sobre un entorno de ventanas brillantes
  const diaU = { uC: { value: V() }, uInc: { value: 0 } };
  const diaM = new THREE.ShaderMaterial({ uniforms: diaU, side: THREE.DoubleSide, vertexShader: 'varying vec3 wp,op;void main(){op=position;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 wp,op;uniform float uInc;
    float v(vec3 d,vec3 l,float k){return pow(max(dot(d,normalize(l)),0.),k);}
    vec3 amb(vec3 d){vec3 c=mix(vec3(.02,.035,.06),vec3(.32,.46,.62),smoothstep(-.4,.9,d.y));
      c+=vec3(3.2,2.9,2.4)*v(d,vec3(-1.,.6,.5),30.)+vec3(1.4,2.,3.)*v(d,vec3(1.,.3,.3),60.)+vec3(2.5)*v(d,vec3(.2,1.,-.4),90.)+vec3(2.)*v(d,vec3(.3,.25,1.),140.);
      c*=.55+.9*smoothstep(-.2,.4,sin(d.x*9.+d.y*4.)*sin(d.z*8.-d.y*6.)+.2);return c;}
    void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp))),V=normalize(wp-cameraPosition);if(dot(n,V)>0.)n=-n;
      float fr=.17+.83*pow(1.-max(dot(-V,n),0.),4.);vec3 r=reflect(V,n),col=amb(r)*fr;
      vec3 t=refract(V,n,1./2.42);vec3 q=normalize(cross(dFdx(wp),dFdy(wp)));
      vec3 c2;for(int i=0;i<3;i++){float k=float(i)*.07;vec3 a=reflect(t,normalize(q+vec3(sin(op.x*0.+q.z*7.),q.x*2.,cos(q.y*9.))*(.55+k)));vec3 b=reflect(a,normalize(vec3(q.z,-.6,q.x)+k*q));c2[i]=amb(b)[i];}
      col+=c2*(1.-fr)*1.35+vec3(.09,.13,.2);
      // destellos que saltan de faceta en faceta al girar
      float g1=pow(max(dot(r,normalize(vec3(sin(q.x*11.),cos(q.z*7.)+.6,cos(q.y*13.)))),0.),40.);col+=g1*vec3(2.5,2.8,3.2);col+=vec3(2.4,.7,.15)*uInc;gl_FragColor=vec4(col,1.);}` });
  const hijos = {}; // piezas por sustancia
  const trozos = (caras, planos) => planos.map(cortes => cortes.reduce((c, [n, d]) => cortar(c, n, d), caras));
  function mitades(id, caras, n, mat, y, sep = .17, extra = .16) {
    const g = new THREE.Group(); const [a, b] = trozos(caras, [[[n, 0]], [[n.map(v => -v), 0]]]);
    const L = Math.hypot(...n), u = V(...n).divideScalar(L);
    const parts = [a, b].map((c, i) => { const m = pon(geoDe(c), mat, 0, y, 0, g); m.userData = { d: u.clone().multiplyScalar(i ? sep : -sep), y, giro: i ? -extra : extra }; return m; });
    g.userData = { parts, alto: y * 2 }; hijos[id] = g; pieza.add(g); return g;
  }
  mitades('sal', caja(1.12, 1.12, 1.12, .05), [1, .02, 0], salM, .57);
  for (const [x, z, s, r] of [[-.68, .34, .24, .5], [.66, .42, .19, 1.1], [.6, -.5, .28, .2]]) pon(geoDe(caja(s, s, s, .012)), salM, x, s / 2, z, hijos.sal).rotation.y = r;
  // aristas y planos de exfoliación que se adivinan dentro del cristal
  for (const m of hijos.sal.userData.parts) { const a = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 12), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); m.add(a);
    for (const [y, w] of [[-.28, .8], [.04, .55], [.3, .7]]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(.5 * w, .9 * w), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); v.rotation.set(Math.PI / 2, 0, y * 5); v.position.set(m.userData.d.x > 0 ? .28 : -.28, y, y * .5); m.add(v); } }
  mitades('hielo', caja(1.16, 1.04, 1.16, .13), [1, .25, .1], hieloM, .53);
  for (let i = 0; i < 16; i++) { const b = pon(new THREE.SphereGeometry(.012 + R() * .025, 10, 8), std({ color: 0xffffff, emissive: 0x99ccee, emissiveIntensity: .6, roughness: .1 }), (R() - .5) * .7, .2 + R() * .65, (R() - .5) * .7, hijos.hielo); b.userData.burbuja = true; b.castShadow = false; }
  mitades('diamante', brillante(.74), [1, .8, .5], diaM, .66, .2, .25);
  // aro de oro que sostiene el diamante
  pon(new THREE.TorusGeometry(.3, .045, 12, 48), laton, 0, .17, 0, hijos.diamante).rotation.x = Math.PI / 2;
  pon(torno([[0, 0], [.42, 0], [.38, .06], [.22, .1], [0, .1]], 48), laton, 0, 0, 0, hijos.diamante);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; pon(tubo([[Math.cos(a) * .3, .1, Math.sin(a) * .3], [Math.cos(a) * .36, .28, Math.sin(a) * .36], [Math.cos(a) * .42, .36, Math.sin(a) * .42]], .03, 16, 8), laton, 0, 0, 0, hijos.diamante); }
  const chispas = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 20); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); for (const [w, h] of [[124, 3], [3, 124]]) { const l = g.createRadialGradient(64, 64, 0, 64, 64, 62); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(180,220,255,0)'); g.fillStyle = l; g.fillRect(64 - w / 2, 64 - h / 2, w, h); } }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.userData = { a, r: i % 3 ? .72 : .38, y: i % 3 ? .69 : .92, f: i * 1.7 }; hijos.diamante.add(s); return s; });
  // grafito: bloque en láminas, lápiz y el trazo que deja
  { const g = new THREE.Group(); let c = caja(1.15, .78, .9); for (const [n, d] of [[[1, .35, .5], .62], [[-1, .5, .1], .6], [[.2, .6, -1], .5], [[-.5, -.2, 1], .55]]) c = cortar(c, n, d);
    const parts = []; const H = .78, K = 5; for (let i = 0; i < K; i++) { let q = cortar(c, [0, -1, 0], H / 2 - i * H / K); q = cortar(q, [0, 1, 0], -H / 2 + (i + 1) * H / K - .008); const m = pon(geoDe(q), grafM, -.12, .42, -.12, g); m.userData = { d: V((i - 2) * .17, 0, (i % 2) * .05 - .025), y: .42, giro: 0 }; parts.push(m); }
    const lapiz = new THREE.Group(); const mad = std({ color: 0xe8b32a, roughness: .35, clearcoat: 1 });
    pon(new THREE.CylinderGeometry(.075, .075, 1.25, 6), mad, 0, 0, 0, lapiz); pon(new THREE.CylinderGeometry(.075, .022, .24, 6), std({ color: 0xd9a973, roughness: .7 }), 0, -.745, 0, lapiz); pon(new THREE.ConeGeometry(.024, .09, 10), grafM, 0, -.905, 0, lapiz).rotation.x = Math.PI; pon(new THREE.CylinderGeometry(.08, .08, .11, 20), acero, 0, .68, 0, lapiz); pon(new THREE.CylinderGeometry(.074, .074, .12, 20), std({ color: 0xe07a80, roughness: .6 }), 0, .8, 0, lapiz);
    lapiz.rotation.set(0, .45, Math.PI / 2); lapiz.position.set(.05, .09, .6); g.add(lapiz);
    const trazo = []; for (let i = 0; i < 40; i++) trazo.push([-.7 + i * .02, .012, .35 + Math.sin(i * .3) * .1]); pon(tubo(trazo, .012, 80, 5), grafM, 0, 0, .02, g);
    g.userData = { parts, alto: .82 }; hijos.grafito = g; pieza.add(g); }
  // cobre: rollo de alambre y lingote
  { const g = new THREE.Group(); const rollo = new THREE.Group(); const h = []; for (let i = 0; i <= 720; i++) { const u = i / 720, a = u * Math.PI * 2 * 11; h.push([Math.cos(a) * (.5 + Math.sin(a * .31) * .015), .12 + u * .62, Math.sin(a) * (.5 + Math.cos(a * .27) * .015)]); }
    h.push([.72, .68, .1], [.86, .3, .35], [.8, .06, .62], [.4, .05, .82]); pon(tubo(h, .036, 900, 8), cobreM, 0, 0, 0, rollo);
    pon(new THREE.CylinderGeometry(.2, .2, .76, 32), madera, 0, .43, 0, rollo); for (const y of [.06, .81]) pon(new THREE.CylinderGeometry(.34, .34, .06, 40), madera, 0, y, 0, rollo);
    g.add(rollo); g.userData = { rollo, parts: [], alto: .85 }; hijos.cobre = g; pieza.add(g); }

  // ——— Charco, vapor y humo ———
  const charcoM = std({ color: 0xffffff, roughness: .06, clearcoat: 1, envMapIntensity: 2, transparent: true, opacity: .9 });
  const cg = new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .05 * Math.sin(a * 5 + 1) + .03 * Math.sin(a * 11); p.setXYZ(i, x * k, p.getY(i), z * k); } cg.computeVertexNormals(); }
  const charco = pon(cg, charcoM, PX, .495, PZ); charco.visible = false;
  const nube = Array.from({ length: 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0 })); escena.add(s); return { s, u: R(), x: R() - .5, z: R() - .5 }; });

  // ═════════════ Banco de pruebas: martillo, electrodos y bombillo ═════════════
  const martillo = new THREE.Group(); martillo.position.set(PX + 1.75, 1.5, PZ - .35); escena.add(martillo);
  const brazo = new THREE.Group(); martillo.add(brazo);
  pon(new THREE.CylinderGeometry(.065, .08, 1.7, 16), madera, -.85, 0, 0, brazo).rotation.z = Math.PI / 2;
  const cabeza = new THREE.Group(); cabeza.position.x = -1.7; brazo.add(cabeza);
  pon(new THREE.BoxGeometry(.34, .34, .34), acero, 0, 0, 0, cabeza); pon(new THREE.CylinderGeometry(.14, .14, .16, 24), acero, 0, -.24, 0, cabeza); pon(new THREE.CylinderGeometry(.05, .13, .22, 16), hierro, 0, .27, 0, cabeza);
  pon(new THREE.CylinderGeometry(.07, .09, 1.5, 16), hierro, PX + 1.75, .75, PZ - .35); pon(new THREE.CylinderGeometry(.36, .4, .1, 40), hierro, PX + 1.75, .05, PZ - .35);
  const zMartillo = oculto(2, .6, .6, -1, 0, 0, martillo);
  const banco = new THREE.Group(); banco.position.set(4.55, 0, -1.25); banco.rotation.y = -.3; escena.add(banco);
  pon(new THREE.BoxGeometry(1.5, .18, 1.1), madera, 0, .09, 0, banco);
  const batT = lienzo(256, 256, (g, w) => { g.fillStyle = '#1c2a44'; g.fillRect(0, 0, w, w); g.fillStyle = '#d99a2b'; g.fillRect(0, 0, w, 62); g.fillStyle = '#fff'; g.font = '800 92px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('9 V', w / 2, 168); });
  pon(new THREE.BoxGeometry(.46, .66, .3), [hierro, hierro, acero, hierro, std({ map: batT, roughness: .4 }), hierro], -.42, .51, -.1, banco);
  pon(torno([[0, 0], [.28, 0], [.29, .05], [.19, .1], [.17, .3], [0, .3]], 40), laton, .32, .18, 0, banco);
  const domo = new THREE.Mesh(torno([[.15, 0], [.17, .1], [.31, .28], [.38, .5], [.35, .72], [.23, .87], [.08, .94], [0, .95]], 48), vidrio(0xffffff, .12)); domo.position.set(.32, .47, 0); domo.renderOrder = 4; banco.add(domo);
  const filM = std({ color: 0x55504a, emissive: 0xffb040, emissiveIntensity: 0 });
  for (const s of [-1, 1]) pon(tubo([[s * .07, 0, 0], [s * .1, .45, 0]], .012, 8, 6), acero, .32, .48, 0, banco);
  const espira = []; for (let i = 0; i <= 100; i++) { const u = i / 100; espira.push([mez(-.1, .1, u), .45 + Math.sin(u * Math.PI) * .05 + Math.sin(u * 50) * .028, Math.cos(u * 50) * .028]); } pon(tubo(espira, .012, 200, 5), filM, .32, .48, 0, banco);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffc060, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); halo.position.set(.32, .98, 0); banco.add(halo);
  const luzB = new THREE.PointLight(0xffb45a, 0, 6, 1.7); luzB.position.set(.32, 1.1, .2); banco.add(luzB);
  const zBomb = oculto(1.6, 1.6, 1.1, 0, .8, 0, banco);
  banco.updateMatrixWorld(true); const enB = (x, y, z) => banco.localToWorld(V(x, y, z));
  // dos puntas con cable; bajan hasta tocar la pieza
  const rojoM = std({ color: 0xc02a20, roughness: .35, clearcoat: 1 }), negroM = std({ color: 0x17191d, roughness: .4, clearcoat: 1 });
  const puntas = [-1, 1].map(s => { const g = new THREE.Group(); escena.add(g); pon(new THREE.CylinderGeometry(.065, .065, .5, 20), s < 0 ? negroM : rojoM, 0, .42, 0, g); pon(new THREE.ConeGeometry(.04, .18, 16), acero, 0, .09, 0, g).rotation.x = Math.PI; g.userData = { s, cable: null }; return g; });
  const cableReposo = [[[-.42, 1.0, -.1]], [[.45, .24, -.4]]];
  function cables() {
    puntas.forEach((p, i) => {
      if (p.userData.cable) { p.userData.cable.geometry.dispose(); escena.remove(p.userData.cable); }
      const a = enB(...cableReposo[i][0]), b = p.position.clone().add(V(0, .66, 0).applyEuler(p.rotation)), m = a.clone().lerp(b, .5); m.y = Math.max(a.y, b.y) + .55 + i * .25; m.z -= .35;
      p.userData.cable = pon(tubo([a.toArray(), a.clone().add(V(0, .3, -.15)).toArray(), m.toArray(), b.clone().add(V(0, .3, 0)).toArray(), b.toArray()], .028, 48, 7), i ? rojoM : negroM);
    });
  }
  let sondaK = 0, sondaPint = -1;
  function ponerSondas(k, alto) {
    puntas.forEach(p => {
      const s = p.userData.s, fuera = V(PX + s * 1.3, 1.25, PZ - .65 + (s > 0 ? -.1 : 0)), toca = V(PX + s * .4, PY - .05 + alto, PZ + .05);
      p.position.lerpVectors(fuera, toca, k); p.position.y += Math.sin(k * Math.PI) * .4; p.rotation.z = -s * mez(.5, .38, k);
    });
    cables();
  }
  const mot = polvo(200, [13, 8, 7], 0xffe6b8, .022, .4); escena.add(mot);

  // ═════════════ Estado ═════════════
  const fisico = () => estadoFisico(val.sustancia, val.T);
  const borraGolpe = () => { rompio = false; deformado = false; golpe = null; tGolpe = 99; if (cr) cr.enlaces = cr.enl0; };
  function vestir() {
    for (const k in hijos) hijos[k].visible = k === val.sustancia;
    charcoM.color.set({ sal: 0xffd9a0, hielo: 0xbfe8ff, cobre: 0xe08040 }[val.sustancia] ?? 0x888888);
    charcoM.metalness = val.sustancia === 'cobre' ? .9 : 0; charcoM.opacity = val.sustancia === 'hielo' ? .55 : .93;
  }
  armarRed(); vestir();
  const avisos = new Set(), unaVez = (k, t, s) => { if (!avisos.has(k)) { avisos.add(k); avisar(t, s); } };

  function crecer() {
    if (fisico() !== 'sólido') { audio.efecto('error'); avisar(val.sustancia === 'grafito' || val.sustancia === 'diamante' ? 'Tan caliente no crece: baja la temperatura.' : `Los cristales solo crecen al enfriar: baja de ${SUSTANCIAS[val.sustancia].fusion} K.`, 5); return; }
    borraGolpe(); if (gf >= N) gf = 0; tCrece = DUR * (gf / N) ** (1 / 1.5); creciendo = true; crecido = false; audio.efecto('clic');
    unaVez('crece', 'Cada átomo se coloca en su sitio: la red se repite igual en todas direcciones. En la naturaleza esto tarda de segundos a miles de años.', 8);
  }
  function martillar() {
    golpes++; tGolpe = 0; if (creciendo) { creciendo = false; gf = N; }
    const g = golpear(val.sustancia, val.T); golpe = g.efecto; rompio = g.rompio; deformado = g.efecto === 'deforma'; cr.enlaces = cr.enl0; audio.efecto('toque');
  }
  function textoGolpe() {
    avisar({ fractura: { sal: 'Crac: al correrse una capa, quedan frente a frente iones de igual carga, se repelen y el cristal se parte en caras planas.', diamante: 'El diamante es lo más duro (no se raya), pero un golpe seco lo parte por sus planos: duro no es irrompible.', hielo: 'El hielo es frágil: la red se parte de golpe.' }[val.sustancia], exfolia: 'El grafito se separa en láminas: entre capa y capa la atracción es muy débil. Por eso deja marca en el papel.', deforma: 'El cobre no se rompe: sus átomos resbalan y el mar de electrones los sigue uniendo. Es maleable.', nada: 'Un líquido o un gas no se rompe: no tiene una forma rígida.' }[golpe], 8);
  }

  // ——— posiciones de los átomos ———
  const off = V(), tmp = V(), tmp2 = V(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), esc1 = V(), Y = V(0, 1, 0), dv = V(), centro = V();
  const repel = new Float32Array(N_MAX);
  function moverRed(dt, t) {
    const s = val.sustancia, st = fisico(), d = cr.paso, quieto = esc.quieto ? 0 : 1;
    const amp = Math.min(.17, .028 * amplitud(val.T)) * d * quieto, w = 5 + Math.sqrt(val.T) * .45;
    const kG = golpe && golpe !== 'nada' ? suave(.38, 1.5, tGolpe) : 0, corre = golpe === 'fractura' && s === 'sal' ? suave(.38, .85, tGolpe) : 0, abre = golpe === 'fractura' ? suave(s === 'sal' ? 1.3 : .42, s === 'sal' ? 2.3 : 1.2, tGolpe) : 0;
    const lleva = val.corriente && conduce(s, val.T); deriva += lleva ? dt : 0;
    const nVis = gf;
    // la semilla de sal ocupa una esquina del cristal final: se centra mientras es pequeña
    const corr = cr.inicial < N ? .5 * d * (1 - lim((gf - cr.inicial) / (N - cr.inicial), 0, 1)) : 0;
    for (let i = 0; i < N; i++) {
      const u = uni[i], a = cr.atomos[i], p = pos[i];
      // líquido: cada unidad pierde su sitio, se desliza y el conjunto se asienta
      p.copy(u.c);
      if (mL > .001) {
        tmp.set(Math.sin(t * u.w * 1.1 + u.f[0]), Math.sin(t * u.w * .9 + u.f[1]), Math.sin(t * u.w + u.f[2])).multiplyScalar(.34 * d).addScaledVector(u.d, .85 * d);
        p.addScaledVector(tmp, mL); const y0 = -1.5 / esc3; p.y = mez(p.y, y0 + (p.y - y0) * .68, mL); p.x *= 1 + .14 * mL; p.z *= 1 + .14 * mL;
      }
      if (mG > .001) { // gas: las unidades vuelan sueltas, cada una en su dirección
        const R0 = 1.75 / esc3; tmp.set(Math.sin(t * .23 * u.w + u.f[0] + u.f1), Math.sin(t * .31 * u.w + u.f[1]), Math.sin(t * .19 * u.w + u.f[2] + u.f1)).multiplyScalar(R0 * .7).addScaledVector(u.dir, R0 * .45 * (.4 + u.rg)); tmp.z *= .6;
        tmp.y -= .35 / esc3; p.lerp(tmp, mG);
      }
      // vibración
      p.x += Math.sin(t * w * u.w + u.f[0] + i) * amp; p.y += Math.sin(t * w * 1.13 * u.w + u.f[1] + i * 2) * amp; p.z += Math.sin(t * w * .91 * u.w + u.f[2] + i * 3) * amp;
      // corriente: solo se mueven los iones de la sal fundida
      if (lleva && s === 'sal') { p.x += Math.sin(Math.min(1, deriva * .6) * 1.57) * .55 * d * (a.el === 'Na' ? -1 : 1) + Math.sin(deriva * 2 * u.w + u.f[0]) * .12 * d; }
      repel[i] = 0;
      if (golpe === 'fractura') {
        if (s === 'sal') { const arriba = u.c.y > 0 ? 1 : -1; if (arriba > 0) p.x += d * corre; p.y += arriba * abre * d * .28; p.x += arriba * abre * .12; if (Math.abs(u.c.y) < d) repel[i] = corre * (1 - suave(1.5, 2.2, tGolpe)); }
        else if (s === 'diamante') { const l = (u.c.x + u.c.y + u.c.z) > .01 ? 1 : -1; p.x += l * abre * .24 * d * 2; p.y += l * abre * .24 * d * 2; p.z += l * abre * .24 * d * 2; }
        else { const l = u.c.x + u.c.y * .25 > 0 ? 1 : -1; p.x += l * abre * .38 * d; p.y += l * abre * .08 * d; }
      } else if (golpe === 'exfolia') p.x += (a.capa - 1.5) * kG * d * 1.25;
      else if (golpe === 'deforma' && u.c.y > .01) p.x += kG * d;
      // la molécula de agua gira entera
      off.copy(u.rel); if (a.mol !== undefined && (mL > .001 || mG > .001)) off.applyQuaternion(q.setFromAxisAngle(u.eje, (mL + mG) * (Math.sin(t * u.w * .7 + u.f[0]) * 1.3 + u.f[1] * .4)));
      p.add(off);
      // crecimiento: llega volando desde fuera
      let k = creciendo ? lim((nVis - i) / Math.max(1, N / 40), 0, 1) : 1; if (i >= nVis) k = 0;
      if (k < 1) { tmp.copy(u.c).normalize(); if (!u.c.lengthSq()) tmp.set(0, 1, 0); tmp.multiplyScalar(1.3 / esc3); tmp.z = -Math.abs(tmp.z) * .5; tmp.add(p); tmp.y += .5 / esc3; p.lerpVectors(tmp, p, 1 - (1 - k) ** 3); }
      p.addScalar(corr).multiplyScalar(esc3);
      const r = i < nVis ? ATOMOS[a.el][0] * esc3 * (s === 'sal' ? d / .74 : s === 'hielo' ? 1.05 : s === 'cobre' ? 1.02 : .95) * mez(.55, 1, k) : 0;
      m4.makeScale(r, r, r).setPosition(p); atM.setMatrixAt(i, m4);
      color.set(ATOMOS[a.el][1]);
      if (k > 0 && k < 1) color.lerp(tmp2c.setRGB(.5, .8, 1.4), (1 - k) * .45);
      if (repel[i] > .01) color.lerp(tmp2c.setRGB(3.5, .4, .1), repel[i] * (.6 + .4 * Math.sin(t * 20)));
      const inc = suave(900, 3600, val.T); if (inc > 0) color.lerp(tmp2c.setRGB(2.2, .65, .12), inc * (a.el === 'C' ? .14 : .4));
      atM.setColorAt(i, color);
    }
    atM.instanceMatrix.needsUpdate = atM.instanceColor.needsUpdate = true; atM.boundingSphere = null;
    // ——— enlaces ———
    let n = 0;
    const barra = (a, b, r, c) => { if (n >= E_MAX || r <= .002) return; dv.subVectors(b, a); const L = dv.length(); if (L < 1e-4) return; q.setFromUnitVectors(Y, dv.divideScalar(L)); m4.compose(tmp2.addVectors(a, b).multiplyScalar(.5), q, esc1.set(r, L, r)); enM.setMatrixAt(n, m4); enM.setColorAt(n++, c); };
    for (const [i, j, tipo] of cr.enlaces) {
      if (i >= nVis - .5 || j >= nVis - .5) continue;
      const L = pos[i].distanceTo(pos[j]), base = (tipo === 'oh' ? d * .355 : tipo === 'h' ? d * .645 : d) * esc3, f = 1 - suave(1.12, tipo === 'h' ? 1.35 : 1.45, L / base);
      if (f <= 0) continue;
      if (tipo === 'h') { const v = 1 - mG; for (let k = 0; k < 4; k++) { tmp.lerpVectors(pos[i], pos[j], .16 + k * .2); off.lerpVectors(pos[i], pos[j], .27 + k * .2); barra(tmp, off, .018 * f * v * esc3 * 1.6, colH); } }
      else barra(pos[i], pos[j], { ionico: .022, covalente: .055, metalico: .02, oh: .055 }[tipo] * f * esc3 * 1.25, colE[tipo]);
    }
    // enlaces nuevos que se forman tras resbalar en el metal
    enM.count = n; enM.instanceMatrix.needsUpdate = true; if (enM.instanceColor) enM.instanceColor.needsUpdate = true; enM.boundingSphere = null;
    electrones(t, nVis, lleva);
    placas.forEach(g => g.visible = val.corriente);
    let k = 0; if (creciendo) for (let i = Math.floor(gf) - 1; i >= 0 && k < 4; i--, k++) { const sp = destellos[k]; sp.position.copy(pos[i]); sp.scale.setScalar(.45 - k * .07); sp.material.opacity = .28 - k * .06; }
    for (; k < destellos.length; k++) destellos[k].material.opacity = 0;
  }
  const tmp2c = new THREE.Color(), colH = new THREE.Color(0x9fdcff).multiplyScalar(1.5), colE = { ionico: new THREE.Color(0x8fa3c0), covalente: new THREE.Color(0x98a4b8), metalico: new THREE.Color(0xb07850), oh: new THREE.Color(0xe8eef5) };
  const pe = V(), lado = V(), lado2 = V();
  function electrones(t, nVis, lleva) {
    let n = 0; const s = val.sustancia, quieto = esc.quieto ? .25 : 1;
    const pon1 = (p, r) => { if (n >= EL_MAX) return; m4.makeScale(r, r, r).setPosition(p); elM.setMatrixAt(n++, m4); };
    if (s === 'cobre' || s === 'grafito') { // electrones libres: van y vienen entre los átomos
      const total = s === 'cobre' ? 150 : 130, medio = 1.75;
      for (let k = 0; k < total; k++) {
        const i = k * 7 % N; if (i >= nVis - .5) continue; const u = uni[k % N], tt = t * quieto;
        pe.copy(pos[i]); pe.x += Math.sin(tt * (1.3 + u.w) + k) * .35; pe.z += Math.sin(tt * (1.1 + u.w * .7) + k * 2.3) * .35;
        if (s === 'grafito') pe.y += (k % 2 ? 1 : -1) * .16 * (1 + .25 * Math.sin(tt * 3 + k));
        else pe.y += Math.sin(tt * (1.7 + u.w * .5) + k * 1.7) * .35;
        if (lleva) pe.x = ((pe.x + deriva * (.7 + u.rg * .5) + medio) % (2 * medio) + 2 * medio) % (2 * medio) - medio;
        pon1(pe, .03);
      }
    } else if (s === 'diamante' || s === 'hielo') { // pares compartidos: quietos en su enlace
      for (const [i, j, tipo] of cr.enlaces) {
        if (tipo === 'h' || i >= nVis - .5 || j >= nVis - .5 || mG > .5) continue;
        dv.subVectors(pos[j], pos[i]); if (dv.length() > (tipo === 'oh' ? .5 : 1.5) * cr.paso * esc3) continue;
        lado.crossVectors(dv, Y).normalize(); if (!lado.lengthSq()) lado.set(1, 0, 0); lado2.crossVectors(dv, lado).normalize();
        for (let k = 0; k < 2; k++) { const a = t * 2.4 * quieto + k * Math.PI + i; pe.copy(pos[i]).addScaledVector(dv, .5 + (k - .5) * .16).addScaledVector(lado, Math.cos(a) * .09 * esc3).addScaledVector(lado2, Math.sin(a) * .09 * esc3); pon1(pe, .026 * esc3 * 1.2); }
      }
    } else { // sal: el electrón que cedió el sodio gira en la capa del cloro
      for (let i = 0; i < N && i < nVis - .5; i++) if (cr.atomos[i].el === 'Cl') { const a = t * 2.2 * quieto + i * 1.3, r = .34 * esc3 * 1.22; pe.copy(pos[i]); pe.x += Math.cos(a) * r; pe.y += Math.sin(a) * r * .45; pe.z += Math.sin(a) * r * .9; pon1(pe, .028); }
    }
    elM.count = n; elM.instanceMatrix.needsUpdate = true; elM.boundingSphere = null;
  }

  const camaras = {
    inicio: { pos: [.7, 4.1, 10.6], mira: [.5, 1.9, 0], fov: 39, ampMax: 2.05 },
    red: { pos: [CX + 2.1, CY + 1.3, 6.9], mira: [CX, CY - .25, 0], fov: 40 },
    cristal: { pos: [PX - .7, 2.75, PZ + 3.9], mira: [PX, 1.02, PZ], fov: 38 },
    prueba: { pos: [4.6, 3.4, 7.6], mira: [3.1, 1.25, 0], fov: 40 }
  };

  const extremo = (f, def) => () => { const i = f(); return i === null ? def : [CX + pos[i].x, CY + pos[i].y, pos[i].z]; };
  const masCerca = (x, y, z, filtro = () => true) => { let m = null, d = 1e9; for (let i = 0; i < Math.min(N, Math.floor(gf)); i++) { if (!filtro(i)) continue; const q = (pos[i].x - x) ** 2 + (pos[i].y - y) ** 2 + (pos[i].z - z) ** 2; if (q < d) { d = q; m = i; } } return m; };

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'ion', n: 'Partícula', p: extremo(() => masCerca(-1.9, .5, 1.6, i => cr.atomos[i].el !== 'H'), [CX, CY, 0]), cam: 'red' },
      { id: 'enlace', n: 'Enlace', p: () => { const i = masCerca(1.7, .2, 1.4, i => cr.atomos[i].el !== 'H'); if (i === null) return [CX, CY, 0]; const e = cr.enlaces.find(([a, b]) => a === i || b === i); if (!e) return [CX, CY, 0]; return [CX + (pos[e[0]].x + pos[e[1]].x) / 2, CY + (pos[e[0]].y + pos[e[1]].y) / 2, (pos[e[0]].z + pos[e[1]].z) / 2]; }, cam: 'red' },
      { id: 'capa', n: 'Capa de la red', p: extremo(() => masCerca(-.6, -1.7, 1.7), [CX, 1, 0]), cam: 'red' },
      { id: 'electron', n: 'Electrones', p: () => val.corriente ? [4.85, 1.5, -1.25] : [CX + .2, CY + 1.95, 0], cam: 'red' }],
    controles: [
      { id: 'sustancia', t: 'o', n: 'Sustancia', op: [['sal', 'Sal'], ['diamante', 'Diamante'], ['grafito', 'Grafito'], ['hielo', 'Hielo'], ['cobre', 'Cobre']] },
      { id: 'crecer', t: 'b', n: 'Hacer crecer', pri: 1 }, { id: 'golpe', t: 'b', n: 'Dar un golpe' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 },
      { id: 'T', t: 'r', n: 'Temperatura', min: 0, max: 4000, paso: 1, u: 'K', d: 0 }, { id: 'corriente', t: 's', n: 'Conectar la corriente' }],
    poner(k, v) {
      if (k === 'sustancia') { if (!SUSTANCIAS[v] || v === val.sustancia) return; val.sustancia = v; val.T = SUSTANCIAS[v].T; borraGolpe(); golpes = 0; mL = mG = 0; deriva = 0; armarRed(); vestir(); audio.efecto('toque'); return true; }
      if (k === 'crecer') { crecer(); return true; }
      if (k === 'golpe') { martillar(); return true; }
      if (k === 'reiniciar') { Object.assign(val, { sustancia: 'sal', T: 298, corriente: false }); borraGolpe(); golpes = 0; mL = mG = 0; deriva = 0; armarRed(); vestir(); audio.efecto('clic'); return true; }
      if (k === 'T') {
        const antes = fisico(); val.T = lim(Math.round(+v), 0, 4000); borraGolpe(); const st = fisico();
        if (st !== 'sólido' && creciendo) { creciendo = false; gf = N; }
        if (st !== antes) { audio.efecto(st === 'sólido' ? 'clic' : 'burbuja');
          if (st === 'líquido') unaVez('liq' + val.sustancia, `${SUSTANCIAS[val.sustancia].n.split(' ')[0]} fundido: las partículas siguen juntas, pero ya no tienen un sitio fijo.`, 6);
          if (st === 'gas') unaVez('gas' + val.sustancia, val.sustancia === 'grafito' || val.sustancia === 'diamante' ? 'El carbono no funde a presión normal: cerca de 3900 K pasa directo a gas (sublima).' : 'Hierve: las partículas se sueltan y vuelan por separado.', 7); }
        if ((val.sustancia === 'diamante' || val.sustancia === 'grafito') && val.T >= 1500 && val.T < T_SUBLIMA) unaVez('nofunde' + val.sustancia, val.sustancia === 'diamante' ? `El diamante no funde a presión normal. Sin aire, desde unos ${T_GRAFITIZA} K se vuelve grafito (con aire, arde antes).` : 'El grafito no funde a presión normal: sigue sólido hasta que sublima, cerca de 3900 K.', 8);
        return;
      }
      if (k === 'corriente') { val.corriente = !!v; deriva = 0; borraGolpe(); audio.efecto('clic'); if (val.corriente) unaVez('corr' + conduce(val.sustancia, val.T), conduce(val.sustancia, val.T) ? 'Conduce: hay cargas libres (electrones o iones) que pueden moverse de un lado a otro.' : 'El bombillo no enciende: las cargas están sujetas en su sitio.', 6); return true; }
    },
    estado() {
      const m = SUSTANCIAS[val.sustancia], st = fisico(), c = conduce(val.sustancia, val.T);
      return { ...val, enlace: m.enlace, fusion: m.fusion, fundido: m.fusion !== null && val.T >= m.fusion, estadoFisico: st, sublimado: m.fusion === null && st === 'gas', atomos: Math.floor(gf), total: N, creciendo, crecido, conduce: c, bombillo: val.corriente && c, rompio, deformado, dureza: m.dureza, golpes };
    },
    lecturas() {
      const m = SUSTANCIAS[val.sustancia], st = fisico(), c = conduce(val.sustancia, val.T);
      return [['Enlace', m.enlace],
        ['Temperatura', `${fmt(val.T, 0)} K (${fmt(val.T - 273.15, 0)} °C)`],
        ['Estado', st === 'gas' ? (m.fusion === null ? 'sublimado (gas)' : 'gas') : st],
        ['Funde a', m.fusion === null ? `no funde · sublima ≈ ${T_SUBLIMA} K` : `${fmt(m.fusion, 0)} K`],
        ['Dureza (Mohs, de 1 a 10)', fmt(m.dureza, m.dureza % 1 ? 1 : 0)],
        rompio || deformado ? ['Golpe', deformado ? 'se deformó, no se rompió' : golpe === 'exfolia' ? 'se separó en láminas' : 'se partió'] : ['Corriente', !val.corriente ? 'sin conectar' : c ? 'conduce: bombillo encendido' : 'no conduce']];
    },
    grafica: {
      titulo: 'Temperatura de fusión (K) y la temperatura actual', leyenda: [['Funde', '#ffb057'], ['Sublima', '#c79bff'], ['Tú', '#ffffff']],
      dibujar(g, w, h) {
        const X = T => 62 + T / 4000 * (w - 70), fila = (h - 14) / 5;
        g.font = '11px Figtree,sans-serif'; g.textBaseline = 'middle';
        ORDEN.forEach((k, i) => { const m = SUSTANCIAS[k], y = i * fila + 2; g.fillStyle = k === val.sustancia ? '#fff' : 'rgba(210,225,255,.65)'; g.textAlign = 'left'; g.fillText(k[0].toUpperCase() + k.slice(1), 2, y + fila / 2); g.fillStyle = m.fusion === null ? '#c79bff' : '#ffb057'; g.globalAlpha = k === val.sustancia ? 1 : .45; g.fillRect(62, y + 3, X(m.fusion ?? T_SUBLIMA) - 62, fila - 6); g.globalAlpha = 1; });
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(val.T), 0); g.lineTo(X(val.T), h - 11); g.stroke(); g.fillStyle = 'rgba(210,225,255,.75)'; g.textAlign = 'center'; for (const T of [0, 1000, 2000, 3000, 4000]) g.fillText(T, lim(X(T), 66, w - 13), h - 5);
      }
    },
    foco: () => esc.orb.d,
    sobre(ray) { return !!ray.intersectObjects([zMartillo, zBomb, pieza], true)[0]; },
    tocar(ray) {
      const h = ray.intersectObjects([atM, enM, elM], false)[0];
      if (h) { audio.efecto('toque'); return h.object === atM ? 'ion' : h.object === enM ? 'enlace' : 'electron'; }
      if (ray.intersectObject(zMartillo)[0]) { martillar(); refrescar(); return 'capa'; }
      if (ray.intersectObject(zBomb)[0]) { val.corriente = !val.corriente; deriva = 0; borraGolpe(); audio.efecto('clic'); refrescar(); return 'electron'; }
      if (ray.intersectObject(pieza, true)[0]) { audio.efecto('toque'); return 'capa'; }
    },
    tick(dt, t) {
      mot.userData.u.t.value = t; haz.material.uniforms.t.value = t;
      unaVez('escala', 'Arriba, la red ampliada cientos de millones de veces; los colores son un código y la vibración está exagerada.', 7);
      if (creciendo) { tCrece += dt; const antes = Math.floor(gf); gf = Math.min(N, N * (tCrece / DUR) ** 1.5); if (Math.floor(gf / 12) > Math.floor(antes / 12)) audio.efecto('clic'); if (gf >= N) { creciendo = false; crecido = true; audio.efecto('toque'); } }
      const antesG = tGolpe; tGolpe += dt; if (golpe && antesG < .45 && tGolpe >= .45) textoGolpe();
      const st = fisico(), k = 1 - Math.exp(-dt * 1.6); mL = mez(mL, st === 'líquido' ? 1 : 0, k); mG = mez(mG, st === 'gas' ? 1 : 0, k);
      moverRed(dt, t);

      // ——— pieza a simple vista ———
      const s = val.sustancia, h = hijos[s], derr = mL + mG;
      const golpeado = golpe && golpe !== 'nada' ? suave(.45, .95, tGolpe) : 0;
      h.scale.set(1 - .25 * derr, Math.max(.001, 1 - derr * 1.06), 1 - .25 * derr); h.visible = derr < .93;
      for (const m of h.userData.parts) { const u = m.userData; m.position.set((s === 'grafito' ? -.12 : 0) + u.d.x * golpeado, u.y + u.d.y * golpeado - (s === 'diamante' ? golpeado * .1 : 0), (s === 'grafito' ? -.12 : 0) + u.d.z * golpeado); m.rotation.z = u.giro * golpeado; }
      if (h.userData.rollo) { const a = golpe === 'deforma' ? golpeado : 0; h.userData.rollo.scale.set(1 + .28 * a, 1 - .5 * a, 1 + .28 * a); }
      if (s === 'diamante') {
        h.rotation.y = rompio ? .3 : t * (esc.quieto ? 0 : .22) + .3;
        chispas.forEach(c => { const u = c.userData, a = u.a; c.position.set(Math.cos(a) * u.r * .74, u.y * .9 + .05, Math.sin(a) * u.r * .74); const b = Math.max(0, Math.sin(t * 1.7 + u.f * 2)) ** 14; c.material.opacity = esc.quieto ? .25 : b; c.scale.setScalar(.25 + b * .55); c.visible = golpeado < .5; });
      }
      // incandescencia según la temperatura
      const inc = suave(850, 2600, val.T);
      for (const m of [salM, cobreM, grafM]) { m.emissive.setRGB(1, .32, .05); m.emissiveIntensity = inc * (m === grafM ? .9 : .6); } if (inc < .001) { salM.emissive.set(0x8298ac); salM.emissiveIntensity = .22; }
      diaU.uInc.value = inc * .25;
      // charco y nube
      const liq = mL * (s === 'grafito' || s === 'diamante' ? 0 : 1);
      charco.visible = liq > .02; const rc = .9 * Math.sqrt(Math.max(0, liq)); charco.scale.set(rc, .02 + .16 * liq * (1 + .04 * Math.sin(t * 3)), rc);
      if (s === 'sal') { charcoM.emissive.setRGB(1, .45, .12); charcoM.emissiveIntensity = .75; } else if (s === 'cobre') { charcoM.emissive.setRGB(1, .33, .04); charcoM.emissiveIntensity = 1.5; } else { charcoM.emissive.set(0x1b5f80); charcoM.emissiveIntensity = .25; }
      const humo = mG > .02, vapor = s === 'hielo' && mL > .5 ? suave(330, 372, val.T) * .5 : 0;
      for (const n of nube) {
        n.u = (n.u + dt * .3) % 1; const a = Math.max(mG, vapor); n.s.visible = a > .02; if (!n.s.visible) continue;
        n.s.position.set(PX + n.x * (1.1 + n.u), .6 + n.u * 2.6, PZ + n.z * (1 + n.u)); n.s.scale.setScalar(.3 + n.u * 1.1); n.s.material.opacity = a * Math.sin(n.u * Math.PI) * (humo && (s === 'grafito' || s === 'diamante') ? .7 : .3); n.s.material.color.set(s === 'grafito' || s === 'diamante' ? 0x23262c : 0xeef6f8);
      }
      resM.emissiveIntensity = suave(320, 2000, val.T) * 3;
      ceramica.color.set(val.T < 273 ? 0xdcecf5 : 0xd9d2c3);
      // pantalla
      if (lcd.userData.T !== val.T) { lcd.userData.T = val.T; const { g } = lcdT.userData; g.fillStyle = '#0a140f'; g.fillRect(0, 0, 320, 96); g.fillStyle = val.T < 273 ? '#8fd8ff' : val.T > 900 ? '#ffab6a' : '#8dffb8'; g.font = '700 60px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(val.T + ' K', 160, 52); lcdT.needsUpdate = true; }
      // martillo: sube y cae
      const m = tGolpe; brazo.rotation.z = m < .3 ? mez(-.62, -1.15, suave(0, .3, m)) : m < .45 ? mez(-1.15, .02, ((m - .3) / .15) ** 2) : mez(.02, -.62, suave(.6, 1.3, m));
      // el brazo se inclina hasta la altura real de la pieza
      const alto = (h.userData.alto ?? 1) * Math.max(0, 1 - derr);
      if (m >= .3 && m < 1.3) { const obj = Math.asin(lim((1.5 - (PY + alto + .33)) / 1.7, -.6, .6)); brazo.rotation.z = m < .45 ? mez(-1.15, obj, ((m - .3) / .15) ** 2) : mez(obj, -.62, suave(.65, 1.3, m)); }
      // puntas de prueba
      sondaK = mez(sondaK, val.corriente ? 1 : 0, 1 - Math.exp(-dt * 5)); const clave = sondaK + alto * 10; if (Math.abs(clave - sondaPint) > .01) { ponerSondas(sondaK, Math.max(.08, alto * (s === 'diamante' ? .98 : 1))); sondaPint = clave; }
      const luz = val.corriente && conduce(s, val.T) && sondaK > .9 ? 1 : 0; brill = mez(brill, luz, 1 - Math.exp(-dt * 8)); filM.emissiveIntensity = brill * 13; halo.material.opacity = brill * .7; halo.scale.setScalar(.8 + brill * 1.6); luzB.intensity = brill * 8;
    }
  };
}
