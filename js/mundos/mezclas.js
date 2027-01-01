// Separación de mezclas: imán, filtro, evaporación, cromatografía en papel y destilación sobre la mesa del laboratorio.
import { azar, lim, mez, suave, fmt, lienzo, matriz, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { MEZCLAS, METODOS, COLORANTES, T_ETANOL, T_AGUA, resultado, usaCalor, nuevo, reiniciar, separar, paso, medidas } from '../modelos/mezclas.js';

const LIQ = { 'arena-agua': [0x8fd2ec, .24], 'agua-sal': [0x9fdcea, .26], tinta: [0x140f2c, .9], 'agua-alcohol': [0xbdeccb, .26], 'arena-hierro': [0x000000, 0] };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L } = laboratorio(esc, escena); L.intensity = 2.9; escena.environmentIntensity = .72; esc.dof.uniforms.uAp.value = .28; esc.bloom.strength = .34; esc.bloom.threshold = 1.15;
  const e = nuevo(), val = { mezcla: e.mezcla, metodo: e.metodo, calor: e.calor }, logradas = new Set();
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const grupo = (padre = escena, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; m.receiveShadow = !mat.transparent; padre.add(m); return m; };
  const barra = (a, b, r, mat, padre) => { const d = V(...b).sub(V(...a)), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 14), mat, 0, 0, 0, padre); m.position.set(...a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const manguera = (pts, r, mat, padre) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 60, r, 10), mat, 0, 0, 0, padre);
  const tocables = [];
  const zona = (w, h, d, x, y, z, id, padre = escena) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); tocables.push(m); return m; };
  const tarjeta = (w, h, ancho, alto, padre, x, y, z, rx = 0) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshStandardMaterial({ map: t, roughness: .7, transparent: true, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 })); m.position.set(x, y, z); m.rotation.x = rx; padre.add(m); let antes = ''; return { m, t, pintar(k, f) { if (k === antes) return; antes = k; const g = t.userData.g; g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; } }; };
  const texto = (g, s, x, y, px, color, peso = 700, max) => { g.fillStyle = color; g.font = `${peso} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  const ficha = (g, w, h, franja) => { g.fillStyle = '#f3eddd'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 24); g.fill(); g.fillStyle = franja; g.fillRect(4, 4, 20, h - 8); };

  const acero = std({ color: 0xc9ced4, metalness: 1, roughness: .26 }), hierroN = std({ color: 0x2c3036, metalness: .65, roughness: .45, clearcoat: .3 }), blanco = std({ color: 0xf0ede4, roughness: .3, clearcoat: .8 }), laton = std({ color: 0xcaa24c, metalness: 1, roughness: .28 }), goma = std({ color: 0x8a2a1c, roughness: .55 }), hule = std({ color: 0xb9792f, roughness: .5, clearcoat: .3 });
  const madera = detallar(new THREE.MeshStandardMaterial({ color: 0xa36d38, roughness: .42 }), { escala: 2, estirar: [.6, 3, 4], color2: 0x5a3416, contraste: 1.6, relieve: .02 });

  // ═════════ Materiales de la mezcla: arena, limaduras y líquidos ═════════
  const granoG = new THREE.IcosahedronGeometry(1, 0), arenaM = std({ color: 0xffffff, roughness: .85, flatShading: true }), limaM = std({ color: 0x30343c, metalness: .85, roughness: .3, flatShading: true }), salM = std({ color: 0xffffff, roughness: .1, clearcoat: 1, flatShading: true, emissive: 0x8899a8, emissiveIntensity: .35 });
  const limaG = new THREE.CylinderGeometry(.22, .22, 2.6, 5);
  const inst = (geo, mat, n, padre) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const tono = new THREE.Color();
  const arena = (n, padre) => { const m = inst(granoG, arenaM, n, padre); for (let i = 0; i < n; i++) m.setColorAt(i, tono.setHSL(.085 + R() * .04, .45 + R() * .3, .42 + R() * .35)); return m; };
  // montón: puntos repartidos en un cono achatado
  const monton = (n, radio, alto) => Array.from({ length: n }, () => { const a = R() * 6.283, r = Math.sqrt(R()) * radio; return [Math.cos(a) * r, R() * alto * Math.max(.12, 1 - (r / radio) ** 2), Math.sin(a) * r, R() * 6, R() * 6, R() * 6, .7 + R() * .6]; });
  const encima = (q, radio, alto) => alto * Math.max(.12, 1 - (q[0] * q[0] + q[2] * q[2]) / (radio * radio)) * (.82 + .22 * (q[6] - .7) / .6);
  const poner_ = (m, i, x, y, z, q, s, sy = 1) => m.setMatrixAt(i, matriz(x, y, z, q[3], q[4], q[5], s * q[6], s * q[6] * sy, s * q[6]));
  const liquido = () => { const m = std({ color: 0x8fd2ec, roughness: .05, clearcoat: 1, transparent: true, opacity: .25, depthWrite: false, envMapIntensity: 1.4 }); return m; };
  const tinte = (m, k = e.mezcla, f = 1) => { const [c, o] = LIQ[k]; m.color.set(c); m.opacity = o * f; m.emissive.set(c).multiplyScalar(.14); };
  const cilindroLiq = (r, padre, mat, y0) => { const g = grupo(padre, 0, y0, 0), c = pon(new THREE.CylinderGeometry(r, r, 1, 48).translate(0, .5, 0), mat, 0, 0, 0, g); c.renderOrder = 2; const t = pon(new THREE.TorusGeometry(r - .012, .014, 8, 60), std({ color: 0xd9f4ff, roughness: .05, transparent: true, opacity: .65, depthWrite: false }), 0, 1, 0, g); t.rotation.x = Math.PI / 2; g.nivel = h => { g.visible = h > .02; c.scale.y = Math.max(h, .001); t.position.y = h; }; return g; };
  const vaso = (r, h, padre, x = 0, y = 0, z = 0) => { const v = new THREE.Mesh(torno([[0, .01], [r - .05, .01], [r + .02, .07], [r + .025, h - .08], [r + .09, h], [r + .05, h + .03], [r - .02, h - .04], [r - .025, .09], [0, .05]], 56), vidrio(0xeaf8ff, .08)); v.position.set(x, y, z); v.renderOrder = 5; padre.add(v); return v; };

  // ═════════ La muestra (a la izquierda) ═════════
  const muestra = grupo(escena, -4.25, 0, .5);
  vaso(.82, 1.85, muestra);
  const mLiqM = liquido(), mLiq = cilindroLiq(.79, muestra, mLiqM, .05);
  const mAr = arena(900, muestra), mArP = monton(900, .72, .46), mLi = inst(limaG, limaM, 340, muestra), mLiP = monton(340, .7, .5);
  zona(1.9, 2.2, 1.9, 0, 1.1, 0, 'mezcla', muestra);
  const etM = tarjeta(640, 128, 2.2, .44, muestra, .1, .24, 1.15, -.35);
  function llenarMuestra() {
    const m = e.mezcla, conA = m === 'arena-hierro' || m === 'arena-agua', conL = m === 'arena-hierro';
    mArP.forEach((q, i) => poner_(mAr, i, q[0], .07 + q[1], q[2], q, .032)); mAr.count = conA ? 900 : 0; mAr.instanceMatrix.needsUpdate = true;
    mLiP.forEach((q, i) => poner_(mLi, i, q[0], .09 + encima(q, .72, .46), q[2], q, .032)); mLi.count = conL ? 340 : 0; mLi.instanceMatrix.needsUpdate = true;
    mLiq.nivel(m === 'arena-hierro' ? 0 : 1.25); tinte(mLiqM);
    etM.pintar(m, (g, w, h) => { ficha(g, w, h, '#2a7fd0'); texto(g, MEZCLAS[m], w / 2 + 8, h / 2, 48, '#1b1a17', 800, w - 56); });
  }

  const est = {}; for (const k in METODOS) est[k] = grupo();

  // ═════════ 1 · Imán ═════════
  const gi = est['imán'], XS = -1.25, XD = 2.15, NL = 520, NA = 1500;
  const plato = (x, padre) => { const p = grupo(padre, x, 0, .1); const v = new THREE.Mesh(torno([[0, .03], [1.22, .03], [1.42, .1], [1.52, .36], [1.56, .38], [1.5, .4], [1.38, .16], [1.2, .09], [0, .09]], 64), vidrio(0xeaf8ff, .12)); v.renderOrder = 5; p.add(v); pon(new THREE.CylinderGeometry(1.5, 1.5, .02, 64), blanco, 0, .012, 0, p); return p; };
  const p1 = plato(XS, gi), p2 = plato(XD, gi);
  const iLiqM = liquido(), iLiq = cilindroLiq(1.24, p1, iLiqM, .09);
  const iAr = arena(NA, gi), iArP = monton(NA, 1.12, .34), iLi = inst(limaG, limaM, NL, gi), iLiP = monton(NL, 1.05, .42), iDs = monton(NL, .85, .55);
  const iSj = iLiP.map(() => R()), iPega = iLiP.map(() => { const polo = R() < .5 ? -1 : 1, a = R() * 6.28, r = Math.sqrt(R()) * .3, cuelga = R() ** 2 * .34 * (1 - r / .36); return [polo * .52 + Math.cos(a) * r, -.04 - cuelga, Math.sin(a) * r * .9]; });
  const iman = grupo(gi, XS, 2.4, .1);
  { const rojo = std({ color: 0xc8231a, roughness: .25, clearcoat: 1, emissive: 0x3a0503, emissiveIntensity: .4 });
    pon(new THREE.TorusGeometry(.52, .21, 20, 48, Math.PI), rojo, 0, 1.05, 0, iman);
    for (const s of [-.52, .52]) { pon(new THREE.CylinderGeometry(.21, .21, .68, 28), rojo, s, .72, 0, iman); pon(new THREE.CylinderGeometry(.214, .214, .36, 28), acero, s, .2, 0, iman); }
    const n = tarjeta(96, 96, .24, .24, iman, -.52, .72, .22); n.pintar(1, g => texto(g, 'N', 48, 50, 80, '#fff', 800)); const s = tarjeta(96, 96, .24, .24, iman, .52, .72, .22); s.pintar(1, g => texto(g, 'S', 48, 50, 80, '#fff', 800)); }
  function pintarIman() {
    const m = e.mezcla, p = e.p, ok = m === 'arena-hierro';
    const conA = m === 'arena-hierro' || m === 'arena-agua';
    iArP.forEach((q, i) => poner_(iAr, i, XS + q[0], .11 + q[1], .1 + q[2], q, .034)); iAr.count = conA ? NA : 0; iAr.instanceMatrix.needsUpdate = true;
    iLiq.nivel(m === 'arena-hierro' ? 0 : .22); tinte(iLiqM);
    // recorrido del imán: baja, recoge, viaja, suelta y vuelve a subir
    let x = XS, y = 2.1;
    if (ok) { y = p < .24 ? mez(2.1, .78, suave(0, .24, p)) : p < .36 ? .78 : p < .5 ? mez(.78, 2.2, suave(.36, .5, p)) : p < .72 ? 2.2 : p < .82 ? mez(2.2, 1.15, suave(.72, .82, p)) : p < .92 ? 1.15 : mez(1.15, 2.5, suave(.92, 1, p)); x = mez(XS, XD, suave(.5, .72, p)); }
    else if (p > 0) y = 2.1 - 1.42 * Math.sin(Math.PI * Math.min(1, p * 1.25)) ** .6;
    iman.position.set(x, y, .1);
    if (ok) iLiP.forEach((q, i) => {
      const o = [XS + q[0], .13 + encima(q, 1.12, .34), .1 + q[2]], g = iPega[i], pega = [x + g[0], y + g[1], .1 + g[2]], d = [XD + iDs[i][0], .12 + iDs[i][1] * .7, .1 + iDs[i][2]];
      const sube = suave(.12 + iSj[i] * .14, .18 + iSj[i] * .14, p), cae = suave(.84 + iSj[i] * .04, .9 + iSj[i] * .04, p);
      const a = o.map((v, k) => mez(mez(v, pega[k], sube), d[k], cae));
      iLi.setMatrixAt(i, matriz(a[0], a[1], a[2], mez(q[3], 0, sube * (1 - cae)) + g[2] * 1.5 * sube * (1 - cae), q[4], mez(q[5], g[0] > 0 ? (g[0] - .52) * 2 : (g[0] + .52) * 2, sube * (1 - cae)), .036 * q[6], .036 * q[6], .036 * q[6]));
    });
    iLi.count = ok ? NL : 0; iLi.instanceMatrix.needsUpdate = true;
  }
  zona(3, 1, 2.6, XS, .45, .1, 'residuo', gi); zona(3, 1, 2.6, XD, .45, .1, 'producto', gi); zona(1.6, 1.6, .8, 0, .8, 0, 'aparato', iman);
  const eiA = tarjeta(384, 100, 1.4, .365, gi, XS, .2, 1.95, -.5), eiB = tarjeta(384, 100, 1.4, .365, gi, XD, .2, 1.95, -.5);

  // ═════════ 2 · Filtración ═════════
  const gf = est.filtro;
  const soporte = (x, z, alto, padre) => { pon(new THREE.BoxGeometry(1.3, .14, 1.1), hierroN, x, .07, z, padre); pon(new THREE.CylinderGeometry(.065, .065, alto, 16), acero, x, alto / 2, z - .2, padre); };
  soporte(1.9, -.7, 4.4, gf);
  barra([1.9, 2.95, -.9], [.55, 2.95, 0], .05, acero, gf); pon(new THREE.BoxGeometry(.25, .22, .25), hierroN, 1.9, 2.95, -.9, gf);
  pon(new THREE.TorusGeometry(.5, .05, 12, 48), hierroN, 0, 2.95, 0, gf).rotation.x = Math.PI / 2;
  { const v = new THREE.Mesh(torno([[.085, 1.62], [.1, 2.45], [.16, 2.62], [.98, 3.55], [1.03, 3.58], [.95, 3.58], [.13, 2.65], [.06, 2.45], [.055, 1.62]], 64), vidrio(0xeaf8ff, .13)); v.renderOrder = 5; gf.add(v); }
  const papelM = new THREE.MeshStandardMaterial({ color: 0xfbf7ea, roughness: .95, side: THREE.DoubleSide, transparent: true, opacity: .92 });
  pon(new THREE.CylinderGeometry(.92, .07, .92, 48, 1, true, .75, Math.PI * 2 - 1.5), papelM, 0, 3.13, 0, gf).renderOrder = 1;
  vaso(.92, 2.0, gf);
  const fLiqM = liquido(), fLiq = cilindroLiq(.89, gf, fLiqM, .05);
  const pLiqM = liquido(), pLiq = pon(new THREE.CylinderGeometry(.62, .2, .52, 40), pLiqM, 0, 3.0, 0, gf); pLiq.renderOrder = 2;
  const NF = 520, fAr = arena(NF, gf), fArP = monton(NF, .48, .42), fLi = inst(limaG, limaM, 200, gf), fLiP = monton(200, .46, .4);
  const jarra = grupo(gf, -1.5, 4.05, 0); const jv = grupo(jarra, -.1, -.6, 0); vaso(.55, 1.2, jv);
  const jLiqM = liquido(), jLiq = cilindroLiq(.52, jv, jLiqM, .05);
  const jAr = arena(260, jv), jArP = monton(260, .46, .34), jLi = inst(limaG, limaM, 120, jv), jLiP = monton(120, .45, .34);
  const chorroM = liquido(), chorro = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.72, 4.33, 0), V(-.42, 4.22, 0), V(-.28, 3.8, 0), V(-.24, 3.25, 0)]), 30, .055, 10), chorroM); chorro.renderOrder = 3; gf.add(chorro);
  const polvoChorro = arena(60, gf);
  const ng = 14, gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 12, 10), std({ color: 0xbfeaff, roughness: .02, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2.4, emissive: 0x2a6a80, emissiveIntensity: .4 }), ng); gotas.frustumCulled = false; gotas.renderOrder = 3; escena.add(gotas);
  function pintarFiltro(t) {
    const m = e.mezcla, p = e.p, solido = m === 'arena-agua' || m === 'arena-hierro', seca = m === 'arena-hierro';
    const vierte = lim(p / .72, 0, 1), pasa = seca ? 0 : suave(.06, 1, p);
    jarra.position.set(-1.5, 4.05, 0); jarra.rotation.z = e.activo && p < .72 ? -mez(.75, 1.35, vierte) : p >= .72 ? -.15 : 0;
    jLiq.nivel(seca ? 0 : (1 - vierte) * .8); tinte(jLiqM); tinte(chorroM, m, 1.7); chorro.visible = !seca && e.activo && p > .02 && p < .72;
    const nj = solido ? Math.round((1 - vierte) * 260) : 0; jArP.forEach((q, i) => poner_(jAr, i, q[0], .07 + q[1], q[2], q, .032)); jAr.count = nj; jAr.instanceMatrix.needsUpdate = true;
    jLiP.forEach((q, i) => poner_(jLi, i, q[0], .1 + q[1], q[2], q, .022)); jLi.count = seca ? Math.round((1 - vierte) * 120) : 0; jLi.instanceMatrix.needsUpdate = true;
    const na = solido ? Math.round(vierte * NF) : 0; fArP.forEach((q, i) => { const y = 2.74 + q[1] * 1.15, rr = (y - 2.67) * .9 + .06, k = Math.min(1, rr / (Math.hypot(q[0], q[2]) + .001)); poner_(fAr, i, q[0] * k, y, q[2] * k, q, .045); }); fAr.count = na; fAr.instanceMatrix.needsUpdate = true;
    fLiP.forEach((q, i) => poner_(fLi, i, q[0] * .8, 2.95 + q[1] * .6, q[2] * .8, q, .022)); fLi.count = seca ? Math.round(vierte * 200) : 0; fLi.instanceMatrix.needsUpdate = true;
    if (seca && e.activo && p < .72) { for (let i = 0; i < 60; i++) { const u = (i / 60 + t * 1.6) % 1; polvoChorro.setMatrixAt(i, matriz(mez(-.72, -.24, Math.min(1, u * 1.7)) + Math.sin(i * 7) * .04, 4.3 - 1.15 * u * u, Math.cos(i * 5) * .05, i, i, i, .03)); } polvoChorro.count = 60; } else polvoChorro.count = 0; polvoChorro.instanceMatrix.needsUpdate = true;
    const enEmbudo = seca ? 0 : e.activo ? Math.sin(Math.PI * lim(p * 1.05, 0, 1)) : 0; pLiq.visible = enEmbudo > .08; pLiq.scale.set(.5 + enEmbudo * .5, enEmbudo, .5 + enEmbudo * .5); pLiq.position.y = 2.72 + .26 * enEmbudo; tinte(pLiqM, m, 1.3);
    fLiq.nivel(pasa * .95); tinte(fLiqM, m === 'arena-agua' ? 'arena-agua' : m, 1.15);
  }
  zona(2.2, 1.2, 1.4, 0, 3.3, 0, 'residuo', gf); zona(2, 1.8, 1.4, 0, .95, 0, 'producto', gf); zona(1.4, 1.4, 1.2, -1.6, 4, 0, 'aparato', gf);
  const efA = tarjeta(384, 100, 1.4, .365, gf, 1.35, 3.45, .35), efB = tarjeta(384, 100, 1.4, .365, gf, 0, .3, 1.25, -.4);

  // ═════════ Mechero Bunsen (evaporación y destilación) ═════════
  const uf = { t: { value: 0 }, k: { value: 0 } };
  const llamaM = (a, b, alfa) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...uf, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, al: { value: alfa } }, vertexShader: `uniform float t,k;varying float h;varying float br;${GLSL_RUIDO}void main(){vec3 p=position;h=p.y;float n=vnoise(vec3(p.x*6.,p.y*3.-t*7.,p.z*6.))-.5;p.x+=n*.16*h;p.z+=(vnoise(vec3(p.z*5.+3.,p.y*3.-t*6.,p.x*5.))-.5)*.16*h;p.y*=.35+.65*k+n*.12;vec4 q=modelViewMatrix*vec4(p,1.);br=abs(dot(normalize(normalMatrix*normal),normalize(-q.xyz)));gl_Position=projectionMatrix*q;}`, fragmentShader: 'uniform vec3 a,b;uniform float al,k;varying float h,br;void main(){vec3 c=mix(a,b,smoothstep(.15,.85,h));float f=al*smoothstep(0.,.08,h)*(1.-smoothstep(.55,1.,h))*(.25+.75*br)*smoothstep(0.,.05,k);gl_FragColor=vec4(c,f);}' });
  const cono = (r, h) => torno([[r * .8, 0], [r, h * .18], [r * .8, h * .45], [r * .4, h * .75], [.01, h]], 32);
  function mechero(padre, x, z, boca) {
    const g = grupo(padre, x, 0, z);
    pon(torno([[0, 0], [.46, 0], [.48, .06], [.16, .16], [.12, .2], [0, .2]], 36), hierroN, 0, 0, 0, g);
    pon(new THREE.CylinderGeometry(.11, .11, boca - .2, 24), acero, 0, .2 + (boca - .2) / 2, 0, g); pon(new THREE.CylinderGeometry(.135, .135, .2, 24), laton, 0, .34, 0, g); pon(new THREE.TorusGeometry(.105, .022, 10, 32), laton, 0, boca, 0, g).rotation.x = Math.PI / 2;
    manguera([[x - .1, .24, z], [x - .7, .1, z - .1], [x - 1.1, .08, z - .9], [x - .9, .08, z - 2.2]], .075, hule, padre);
    const f = grupo(g, 0, boca, 0); const a = new THREE.Mesh(cono(.19, .95), llamaM(0x1d4cff, 0xb060ff, .75)), b = new THREE.Mesh(cono(.09, .48), llamaM(0x66d8ff, 0x3a9cff, 1)); a.renderOrder = b.renderOrder = 6; f.add(a, b);
    const luz = new THREE.PointLight(0x5a8aff, 0, 4, 1.8); luz.position.set(0, .4, .3); f.add(luz); g.luz = luz; return g;
  }

  // ═════════ 3 · Evaporación ═════════
  const ge = est['evaporación'], HD = 1.86;
  const meche = mechero(ge, 0, 0, .95);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + Math.PI / 2 + Math.PI / 3; barra([Math.cos(a) * 1.22, 0, Math.sin(a) * 1.22], [Math.cos(a) * 1.0, HD - .08, Math.sin(a) * 1.0], .055, hierroN, ge); }
  pon(new THREE.TorusGeometry(1.0, .055, 10, 48), hierroN, 0, HD - .08, 0, ge).rotation.x = Math.PI / 2;
  const mallaT = lienzo(256, 256, g => { g.strokeStyle = '#8d9096'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } const r = g.createRadialGradient(128, 128, 20, 128, 128, 78); r.addColorStop(0, '#e9e5da'); r.addColorStop(.8, '#d6d2c8'); r.addColorStop(1, 'rgba(214,210,200,0)'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); });
  const malla = pon(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshStandardMaterial({ map: mallaT, transparent: true, side: THREE.DoubleSide, metalness: .4, roughness: .5, alphaTest: .1 }), 0, HD - .02, 0, ge); malla.rotation.x = -Math.PI / 2;
  const porcelana = std({ color: 0xded9cc, roughness: .34, clearcoat: .45, side: THREE.DoubleSide, envMapIntensity: .8 });
  pon(torno([[0, .03], [.4, 0], [.8, .16], [1.08, .52], [1.18, .68], [1.13, .7], [1.02, .53], [.76, .23], [.38, .1], [0, .09]], 64), porcelana, 0, HD, 0, ge);
  // radio interior de la cápsula según la altura sobre su fondo
  const rCaps = h => h < .14 ? mez(.38, .76, lim((h - .01) / .13, 0, 1)) : h < .44 ? mez(.76, 1.02, (h - .14) / .3) : mez(1.02, 1.12, lim((h - .44) / .16, 0, 1));
  const eLiqM = liquido(), eLiq = new THREE.Mesh(new THREE.CylinderGeometry(1, .38, 1, 56), eLiqM); eLiq.renderOrder = 2; ge.add(eLiq);
  const NC = 420, cris = inst(new THREE.BoxGeometry(1, 1, 1), salM, NC, ge), crisP = monton(NC, .82, 1);
  const costraM = std({ color: 0x1a1238, roughness: .35, clearcoat: .8 }), costra = pon(torno([[0, .095], [.38, .105], [.6, .18], [.66, .215], [0, .215]], 48), costraM, 0, HD, 0, ge);
  const eAr = arena(700, ge), eArP = monton(700, .66, .2), eLi = inst(limaG, limaM, 220, ge), eLiP = monton(220, .62, .2);
  const fondoCaps = r => HD + .1 + Math.max(0, r - .38) * .36;
  function pintarEvap() {
    const m = e.mezcla, p = e.p, solo = m === 'arena-hierro';
    const quedan = solo ? 0 : m === 'agua-alcohol' ? 1 - p * .55 - e.agua * .35 : 1 - p, h = .09 + .38 * Math.max(0, quedan);
    eLiq.visible = !solo && quedan > .02; if (eLiq.visible) { const alto = h - .09, r = rCaps(h) - .01; eLiq.geometry.dispose(); eLiq.geometry = new THREE.CylinderGeometry(r, .38, alto, 56); eLiq.position.y = HD + .09 + alto / 2; } tinte(eLiqM, m, 1.25);
    const conA = m === 'arena-hierro' || m === 'arena-agua';
    eArP.forEach((q, i) => { const r = Math.hypot(q[0], q[2]); poner_(eAr, i, q[0], fondoCaps(r) + q[1], q[2], q, .032); }); eAr.count = conA ? 700 : 0; eAr.instanceMatrix.needsUpdate = true;
    eLiP.forEach((q, i) => { const r = Math.hypot(q[0], q[2]); poner_(eLi, i, q[0], fondoCaps(r) + q[1] + .03, q[2], q, .022); }); eLi.count = solo ? 220 : 0; eLi.instanceMatrix.needsUpdate = true;
    const nc = m === 'agua-sal' ? Math.round(NC * suave(.3, 1, p)) : 0;
    for (let i = 0; i < NC; i++) { const q = crisP[i], r = Math.hypot(q[0], q[2]); cris.setMatrixAt(i, matriz(q[0], fondoCaps(r) + q[1] * q[1] * .1, q[2], q[3] * .2, q[4], q[5] * .2, .03 + .055 * q[6] * q[1] * suave(.3, 1, p))); } cris.count = nc; cris.instanceMatrix.needsUpdate = true;
    costra.visible = m === 'tinta' && p > .5; costra.scale.setScalar(.75 + .25 * suave(.5, 1, p));
  }
  zona(2.3, .9, 2.3, 0, HD + .45, 0, 'residuo', ge); zona(2.4, .8, 2.4, 0, HD, 0, 'producto', ge); zona(1.2, 1.5, 1.2, 0, .8, 0, 'aparato', ge);
  const eeT = tarjeta(384, 100, 1.5, .39, ge, 0, .22, 1.75, -.45);

  // ═════════ 4 · Cromatografía ═════════
  const gc = est['cromatografía'], PY0 = .22, PH = 3.5, PW = 1.15, YS = .5, YF = 2.95; // origen y frente (en unidades de la tira, desde abajo)
  vaso(1.05, 3.25, gc);
  const cLiqM = liquido(), cLiq = cilindroLiq(1.02, gc, cLiqM, .05);
  pon(new THREE.CylinderGeometry(.06, .06, 2.7, 16).rotateZ(Math.PI / 2), madera, 0, PY0 + PH + .04, 0, gc);
  pon(new THREE.BoxGeometry(.3, .24, .16), laton, 0, PY0 + PH - .05, .03, gc);
  const tira = lienzo(256, 768, () => { }), tiraM = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tira, roughness: .95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tira, emissiveIntensity: .2 })); tiraM.position.set(0, PY0 + PH / 2, 0); tiraM.castShadow = true; gc.add(tiraM);
  const cAr = arena(500, gc), cArP = monton(500, .9, .24), cLi = inst(limaG, limaM, 180, gc), cLiP = monton(180, .85, .25);
  let claveTira = '';
  const frente = () => YS + (YF - YS) * e.p;
  function pintarTira() {
    const m = e.mezcla, p = e.p, k = m + p.toFixed(3) + e.activo; if (k === claveTira) return; claveTira = k;
    const { g, c } = tira.userData, W = c.width, H = c.height, py = y => H * (1 - y / PH), X = W / 2;
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(150,130,90,${.05 + (i % 7) * .012})`; g.fillRect((i * 97.3) % W, (i * 57.9 + (i % 13) * 31) % H, 5, 1.5); }
    const f = p > 0 ? frente() : 0; // el disolvente ha mojado hasta aquí
    if (m !== 'arena-hierro' && p > 0) { g.fillStyle = m === 'tinta' ? 'rgba(90,130,170,.14)' : 'rgba(90,150,180,.2)'; g.fillRect(0, py(f), W, H - py(f)); g.fillStyle = 'rgba(60,110,150,.55)'; g.fillRect(0, py(f) - 2, W, 4); }
    g.strokeStyle = '#6a6a70'; g.lineWidth = 3; g.setLineDash([10, 7]); g.beginPath(); g.moveTo(22, py(YS)); g.lineTo(W - 22, py(YS)); g.stroke(); g.setLineDash([]);
    const mancha = (y, rx, ry, col, a) => { g.save(); g.translate(X, py(y)); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(${col},${a})`); r.addColorStop(.6, `rgba(${col},${a * .8})`); r.addColorStop(1, `rgba(${col},0)`); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    if (m === 'tinta') {
      mancha(YS, 38, 30, '20,12,40', 1 - suave(0, .35, p));
      COLORANTES.forEach((col, i) => { const y = YS + (f > 0 ? col.rf * (f - YS) : 0); if (p > 0) mancha(y, 44 + p * 14, 30 + p * 30, col.color.join(), Math.min(1, p * 5)); });
      if (p >= 1) { g.fillStyle = '#33363d'; g.font = '700 26px Figtree,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; COLORANTES.forEach(col => g.fillText(fmt(col.rf, 2), 10, py(YS + col.rf * (f - YS)))); g.textAlign = 'right'; g.fillText('frente', W - 8, py(f) - 20); }
    } else if (m === 'agua-sal') mancha(YS + (p > 0 ? .9 * (f - YS) : 0), 40, 30 + p * 30, '150,185,205', .45);
    else if (m === 'agua-alcohol') mancha(YS, 30, 20, '160,200,170', .25 * (1 - p));
    tira.needsUpdate = true;
  }
  function pintarCroma() {
    const m = e.mezcla, solo = m === 'arena-hierro';
    cLiq.nivel(solo ? 0 : .5); tinte(cLiqM, m === 'tinta' ? 'arena-agua' : m, 1);
    const conA = m === 'arena-hierro' || m === 'arena-agua';
    cArP.forEach((q, i) => poner_(cAr, i, q[0], .08 + q[1], q[2], q, .032)); cAr.count = conA ? 500 : 0; cAr.instanceMatrix.needsUpdate = true;
    cLiP.forEach((q, i) => poner_(cLi, i, q[0], .1 + q[1], q[2], q, .022)); cLi.count = solo ? 180 : 0; cLi.instanceMatrix.needsUpdate = true;
    pintarTira();
  }
  zona(1.2, .9, .4, 0, PY0 + .45, .05, 'residuo', gc); zona(1.2, 2.2, .4, 0, PY0 + 2, .05, 'producto', gc); zona(2.2, 1, 2, 0, PY0 + PH, 0, 'aparato', gc);
  const ecA = tarjeta(384, 100, 1.5, .39, gc, 0, .22, 1.35, -.4);

  // ═════════ 5 · Destilación ═════════
  const gd = est['destilación'], MX = -1.75, FY = 2.15, FR = .82;
  const mecheD = mechero(gd, MX, .1, .66);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + Math.PI / 2 + Math.PI / 3; barra([MX + Math.cos(a) * .95, 0, .1 + Math.sin(a) * .95], [MX + Math.cos(a) * .7, 1.3, .1 + Math.sin(a) * .7], .05, hierroN, gd); }
  pon(new THREE.TorusGeometry(.7, .045, 10, 48), hierroN, MX, 1.31, .1, gd).rotation.x = Math.PI / 2;
  const matraz = grupo(gd, MX, FY, .1);
  { const pf = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * (Math.PI - .27); pf.push([Math.cos(a) * FR + (i === 0 ? .001 : 0), Math.sin(a) * FR]); } pf.push([.2, 1.05], [.2, 1.75], [.24, 1.8]); const v = new THREE.Mesh(torno(pf, 64), vidrio(0xeaf8ff, .09)); v.renderOrder = 5; matraz.add(v); }
  pon(new THREE.CylinderGeometry(.21, .17, .22, 24), goma, 0, 1.8, 0, matraz);
  const dLiqM = liquido(); let dLiqH = -1; const dLiq = new THREE.Mesh(new THREE.BufferGeometry(), dLiqM); dLiq.renderOrder = 2; matraz.add(dLiq);
  const dSup = pon(new THREE.CircleGeometry(1, 48), dLiqM, 0, 0, 0, matraz); dSup.rotation.x = -Math.PI / 2;
  function nivelMatraz(h) { // h: altura del líquido desde el fondo interior
    if (Math.abs(h - dLiqH) < .004) return; dLiqH = h; const r = FR - .03; dLiq.visible = dSup.visible = h > .03; if (!dLiq.visible) return;
    const pf = [], a1 = Math.asin(lim((h - r) / r, -1, 1)); for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * (a1 + Math.PI / 2); pf.push([Math.cos(a) * r + (i ? 0 : .001), Math.sin(a) * r]); }
    dLiq.geometry.dispose(); dLiq.geometry = torno(pf, 48); dSup.position.y = -r + h; dSup.scale.setScalar(Math.max(.01, Math.cos(a1) * r));
  }
  // termómetro
  pon(new THREE.CylinderGeometry(.045, .045, 2.0, 14), vidrio(0xffffff, .25), 0, 2.15, 0, matraz).renderOrder = 6;
  const rojo = std({ color: 0xd8261c, emissive: 0x8a0f08, emissiveIntensity: .7, roughness: .3 }); pon(new THREE.SphereGeometry(.065, 16, 12), rojo, 0, 1.17, 0, matraz);
  const columna = pon(new THREE.CylinderGeometry(.018, .018, 1, 8).translate(0, .5, 0), rojo, 0, 1.2, 0, matraz);
  // brazo lateral y refrigerante de Liebig, inclinado
  const A = V(MX + .18, FY + 1.5, .1), B = V(-.75, FY + 1.28, .1), C = V(1.72, 2.02, .1), D = V(2.2, 1.55, .1);
  const tubo2 = (a, b, r, mat, orden, padre = gd) => { const m = barra(a.toArray(), b.toArray(), r, mat, padre); m.geometry.dispose(); m.geometry = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 24, 1, true); m.renderOrder = orden; m.castShadow = false; return m; };
  tubo2(A, B, .1, vidrio(0xeaf8ff, .16), 5); tubo2(B, C, .1, vidrio(0xeaf8ff, .16), 5); tubo2(C, D, .085, vidrio(0xeaf8ff, .16), 5);
  const J1 = B.clone().lerp(C, .09), J2 = B.clone().lerp(C, .9);
  tubo2(J1, J2, .27, vidrio(0xe4f6ff, .1), 7);
  tubo2(J1, J2, .235, std({ color: 0x2f8fd8, roughness: .1, transparent: true, opacity: .3, depthWrite: false, emissive: 0x0a3a66, emissiveIntensity: .7 }), 4);
  const dirC = C.clone().sub(B).normalize();
  for (const P of [J1, J2]) { const t = pon(new THREE.TorusGeometry(.26, .035, 10, 32), goma, P.x, P.y, P.z, gd); t.quaternion.setFromUnitVectors(V(0, 0, 1), dirC); }
  const azulH = std({ color: 0x2a73b8, roughness: .45, clearcoat: .4 });
  const H1 = B.clone().lerp(C, .82), H2 = B.clone().lerp(C, .17);
  manguera([[H1.x, H1.y - .24, .1], [H1.x + .05, H1.y - .75, .05], [1.75, .4, -.5], [2.6, .08, -1.3], [4, .08, -1.8]], .07, azulH, gd);
  manguera([[H2.x, H2.y + .24, .1], [H2.x + .12, H2.y + .75, 0], [.5, H2.y + .6, -.6], [1.5, 2.2, -1.5], [3.9, .08, -2.4]], .07, azulH, gd);
  soporte(.2, -.9, 3.4, gd); const pz = B.clone().lerp(C, .45); barra([.2, pz.y, -1.1], [pz.x, pz.y - .1, -.15], .045, acero, gd);
  // receptores: el primero para el destilado; en agua y alcohol hay un segundo para el agua
  const frascoR = padre => { const g = grupo(padre); const v = new THREE.Mesh(torno([[0, .01], [.72, .01], [.78, .08], [.79, .14], [.26, 1.3], [.25, 1.6], [.3, 1.66], [.22, 1.66], [.22, 1.31], [.74, .14], [.68, .06], [0, .05]], 56), vidrio(0xeaf8ff, .1)); v.renderOrder = 5; g.add(v);
    const m = liquido(), l = new THREE.Mesh(new THREE.BufferGeometry(), m); l.renderOrder = 2; g.add(l); let antes = -1; g.llenar = (k, mz) => { tinte(m, mz, 1.35); l.visible = k > .02; if (!l.visible || Math.abs(k - antes) < .004) return; antes = k; const h = k * .72, r = y => .73 - Math.max(0, y - .1) * .43; l.geometry.dispose(); l.geometry = torno([[0, .06], [.68, .06], [r(.14), .14], [r(.14 + h), .14 + h], [0, .14 + h]], 48); }; return g; };
  const rec1 = frascoR(gd), rec2 = frascoR(gd);
  const vaporM = std({ color: 0xffffff, roughness: .3, transparent: true, opacity: .55, emissive: 0xaaccdd, emissiveIntensity: .7, depthWrite: false });
  const NVA = 70, vapD = new THREE.InstancedMesh(new THREE.SphereGeometry(.032, 8, 6), vaporM, NVA); vapD.frustumCulled = false; vapD.renderOrder = 3; gd.add(vapD);
  const rutaVap = new THREE.CatmullRomCurve3([V(MX, FY + .1, .1), V(MX, FY + .9, .1), V(MX, FY + 1.45, .1), A.clone().lerp(B, .5), B, B.clone().lerp(C, .35)], false, 'centripetal');
  const NBU = 40, burb = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 10, 8), std({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .7, emissive: 0x88aabb, emissiveIntensity: .6 }), NBU); burb.frustumCulled = false; burb.renderOrder = 3; escena.add(burb);
  const dAr = arena(420, matraz), dArP = monton(420, .45, .2), dCris = inst(new THREE.BoxGeometry(1, 1, 1), salM, 160, matraz), dCrisP = monton(160, .45, .12), dLi = inst(limaG, limaM, 140, matraz), dLiP = monton(140, .42, .2);
  const fondoM = r => -FR + .05 + FR - Math.sqrt(Math.max(0, FR * FR - r * r));
  function pintarDest() {
    const m = e.mezcla, p = e.p, solo = m === 'arena-hierro', mx = m === 'agua-alcohol';
    const quedan = solo ? 0 : mx ? 1 - .5 * p - .36 * e.agua : 1 - .88 * p;
    nivelMatraz(solo ? 0 : .98 * quedan); tinte(dLiqM, m, mx || m === 'agua-sal' || m === 'arena-agua' ? 1.15 : 1);
    const conA = m === 'arena-hierro' || m === 'arena-agua';
    dArP.forEach((q, i) => poner_(dAr, i, q[0], fondoM(Math.hypot(q[0], q[2])) + q[1], q[2], q, .032)); dAr.count = conA ? 420 : 0; dAr.instanceMatrix.needsUpdate = true;
    dLiP.forEach((q, i) => poner_(dLi, i, q[0], fondoM(Math.hypot(q[0], q[2])) + q[1] + .03, q[2], q, .022)); dLi.count = solo ? 140 : 0; dLi.instanceMatrix.needsUpdate = true;
    dCrisP.forEach((q, i) => dCris.setMatrixAt(i, matriz(q[0], fondoM(Math.hypot(q[0], q[2])) + q[1] * .6, q[2], q[3], q[4], q[5], .05 * q[6]))); dCris.count = m === 'agua-sal' ? Math.round(160 * suave(.55, 1, p)) : 0; dCris.instanceMatrix.needsUpdate = true;
    // cuando ya salió el alcohol, el primer frasco se aparta y entra otro para el agua
    const cambio = mx ? suave(0, .12, e.agua) : 0;
    rec1.position.set(mez(2.2, 3.5, cambio), 0, mez(.1, -1.5, cambio)); rec2.position.set(2.2, 0, mez(-1.9, .1, cambio)); rec2.visible = mx && e.agua > 0;
    rec1.llenar(solo ? 0 : mx ? .8 * p : .9 * p, mx ? 'agua-alcohol' : 'arena-agua'); rec2.llenar(e.agua * .8, 'arena-agua');
    columna.scale.y = .12 + lim((e.T - 20) / 100, 0, 1.3) * 1.3;
  }
  zona(1.9, 1.9, 1.7, 0, 0, 0, 'residuo', matraz); zona(1.7, 1.7, 1.6, 2.2, .85, .1, 'producto', gd); const zRef = zona(2.4, .8, .8, .5, 2.75, .1, 'aparato', gd); zRef.rotation.z = Math.atan2(C.y - B.y, C.x - B.x);
  const edA = tarjeta(384, 100, 1.5, .39, gd, MX, .24, 1.55, -.45), edB = tarjeta(384, 100, 1.5, .39, gd, 2.2, .24, 1.55, -.45), edR = tarjeta(384, 100, 1.4, .365, gd, .6, 3.6, .2);

  // ═════════ Vapor, pantalla de temperatura y veredicto ═════════
  const vapor = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xe8f2ff, transparent: true, depthWrite: false, opacity: 0 })); escena.add(s); return { s, u: i / 16, x: R() - .5, z: R() - .5 }; });
  const lcdG = grupo(escena, 3.9, 0, .9); lcdG.rotation.y = -.3;
  pon(new THREE.BoxGeometry(1.7, 1.0, .35), std({ color: 0x23262c, roughness: .35, clearcoat: .8 }), 0, .55, 0, lcdG);
  const lcd = tarjeta(512, 288, 1.52, .855, lcdG, 0, .55, .18);
  const cartel = tarjeta(1024, 192, 4.2, .79, escena, .2, 5.0, -1.3);
  const mot = polvo(150, [13, 6, 7], 0xffe6b8, .022, .4); escena.add(mot);

  // ═════════ Cámaras y puntos ═════════
  const camaras = {
    inicio: { pos: [.1, 4.5, 10.1], mira: [-.25, 1.95, 0], fov: 43, ampMax: 2.1 },
    aparato: { pos: [.4, 3.6, 6.6], mira: [.2, 1.5, 0], fov: 42 },
    resultado: { pos: [2.4, 3.4, 4.8], mira: [2.1, .5, .2], fov: 40 }
  };
  const VISTAS = { // [pos aparato, mira aparato, pos resultado, mira resultado]
    'imán': [[.6, 4.2, 7.6], [.4, 1.2, 0], [2.6, 3.2, 4.4], [2.15, .3, .1]],
    filtro: [[.2, 4.0, 8.2], [-.2, 2.35, 0], [1.3, 2.4, 4.6], [0, .9, 0]],
    'evaporación': [[.3, 5.5, 6.0], [0, 1.65, 0], [.3, 5.3, 3.0], [0, 2.0, 0]],
    'cromatografía': [[.2, 3.4, 8.2], [0, 2.25, 0], [.6, 2.5, 4.6], [0, 1.8, 0]],
    'destilación': [[.6, 4.2, 8.9], [.15, 2.25, 0], [3.0, 3.0, 4.8], [2.25, .8, .1]]
  };
  const colocar = () => { const v = VISTAS[e.metodo]; camaras.inicio.pos.splice(0, 3, ...(e.metodo === 'evaporación' ? [.1, 5.9, 9.4] : [.1, 4.5, 10.1])); camaras.aparato.pos.splice(0, 3, ...v[0]); camaras.aparato.mira.splice(0, 3, ...v[1]); camaras.resultado.pos.splice(0, 3, ...v[2]); camaras.resultado.mira.splice(0, 3, ...v[3]); };
  const PUNTOS = { // [aparato, residuo, producto]
    'imán': [[XS, 3.7, .1], [XS - .8, .55, .7], [XD + .8, .55, .7]], filtro: [[-1.9, 4.6, 0], [.8, 3.45, .4], [.75, 1.1, .6]], 'evaporación': [[-.15, .75, .2], [-.9, 2.75, .2], [.5, 2.3, .7]],
    'cromatografía': [[1.15, 3.5, 0], [-.45, .8, .1], [.45, 2.7, .1]], 'destilación': [[.5, 3.15, .1], [MX - .75, 2.2, .5], [2.75, .9, .5]]
  };

  let sucio = true, reloj = 0, T = 0, sono = 0, humo = 0;
  const unaVez = (() => { const s = new Set(); return (k, t, seg = 7) => { if (!s.has(k)) { s.add(k); avisar(t, seg); } }; })();
  const COMP = () => medidas(e);

  function carteles() {
    const m = COMP(), r = resultado(e.mezcla, e.metodo), fin = m.terminado, mx = e.mezcla === 'agua-alcohol';
    const estado = fin ? (r.correcto ? 'ok' : r.rinde ? 'medio' : 'no') : e.activo ? 'va' : 'listo';
    cartel.pintar(e.mezcla + e.metodo + estado, (g, w, h) => { const col = { ok: '#1f9d55', medio: '#d98a12', no: '#c8331f', va: '#2a7fd0', listo: '#55504a' }[estado]; ficha(g, w, h, col); texto(g, `${METODOS[e.metodo]} · ${MEZCLAS[e.mezcla].toLowerCase()}`, w / 2 + 8, 62, 56, '#1b1a17', 800, w - 60); texto(g, { ok: '✓ mezcla separada', medio: '◐ separación a medias', no: '✗ este método no la separa', va: 'separando…', listo: 'toca «Separar»' }[estado], w / 2 + 8, 138, 52, col, 800); });
    lcd.pintar(`${e.T.toFixed(1)}${e.metodo}${e.calor}`, (g, w, h) => { g.fillStyle = '#0b1a14'; g.fillRect(0, 0, w, h); g.fillStyle = '#8dffb8'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = '700 118px ui-monospace,monospace'; g.fillText(fmt(e.T, 1), w - 100, 118); g.font = '700 62px Figtree,sans-serif'; g.fillText('°C', w - 18, 136); g.textAlign = 'left'; g.font = '600 40px Figtree,sans-serif'; g.fillText('TEMPERATURA', 24, 36); g.fillStyle = '#ffd76a'; g.fillText(usaCalor(e.metodo) ? `mechero ${Math.round(e.calor * 100)} %` : 'sin mechero', 24, 240); });
    const et = (card, t, col = '#2a7fd0') => card.pintar(t, (g, w, h) => { ficha(g, w, h, col); texto(g, t, w / 2 + 8, h / 2, 40, '#1b1a17', 700, w - 50); });
    et(eiA, e.mezcla === 'arena-hierro' ? (fin ? 'queda la arena' : 'mezcla') : 'mezcla'); et(eiB, fin && r.rinde ? 'limaduras de hierro' : 'aquí cae lo atraído', '#c8231a');
    et(efA, e.mezcla === 'arena-agua' ? (p0() ? 'residuo: arena' : 'papel filtro') : 'papel filtro'); et(efB, p0() && e.mezcla !== 'arena-hierro' ? (e.mezcla === 'arena-agua' ? 'filtrado: agua' : 'pasa todo junto') : 'filtrado', '#1f9d55');
    et(eeT, fin && e.mezcla === 'agua-sal' ? 'residuo: sal cristalizada' : fin && e.mezcla === 'arena-agua' ? 'residuo: arena' : fin && e.mezcla === 'tinta' ? 'colorantes, aún mezclados' : 'cápsula de porcelana', '#d98a12');
    et(ecA, fin && e.mezcla === 'tinta' ? 'cromatograma (Rf)' : 'papel y disolvente', '#7a4aa0');
    et(edA, fin && e.mezcla === 'agua-sal' ? 'queda la sal' : fin && mx ? 'queda el agua' : 'matraz'); et(edB, fin && r.rinde ? (mx ? (e.agua > .1 ? 'agua (2.º frasco)' : 'destilado: alcohol') : e.mezcla === 'tinta' || e.mezcla === 'agua-sal' || e.mezcla === 'arena-agua' ? 'destilado: agua' : 'destilado') : mx && p0() ? 'destilado: alcohol' : 'destilado', '#1f9d55'); et(edR, 'refrigerante con agua fría', '#2a7fd0');
  }
  const p0 = () => e.p > .15;
  const pintar = { 'imán': pintarIman, filtro: () => pintarFiltro(T), 'evaporación': pintarEvap, 'cromatografía': pintarCroma, 'destilación': pintarDest };
  function montar() {
    for (const k in est) est[k].visible = k === e.metodo;
    lcdG.visible = usaCalor(e.metodo);
    llenarMuestra(); colocar(); claveTira = ''; dLiqH = -1; pintar[e.metodo](); carteles(); sucio = true;
  }

  function terminar() {
    const r = resultado(e.mezcla, e.metodo);
    if (r.correcto) { logradas.add(e.mezcla); audio.efecto('logro'); } else audio.efecto(r.rinde ? 'burbuja' : 'error');
    avisar((r.correcto ? '✓ ' : r.rinde ? 'A medias: ' : 'No funciona: ') + r.porque, 8); refrescar();
  }

  function poner(id, v) {
    if (id === 'mezcla' || id === 'metodo') {
      if (v === val[id] || !(id === 'mezcla' ? MEZCLAS : METODOS)[v]) return;
      val[id] = e[id] = v; reiniciar(e); audio.efecto('toque'); montar(); if (id === 'metodo' && esc.toma) esc.ir(esc.toma); return true;
    }
    if (id === 'calor') { e.calor = val.calor = lim(+v, 0, 1); carteles(); return; }
    if (id === 'reiniciar') { reiniciar(e); audio.efecto('gota'); montar(); return true; }
    if (id === 'separar') {
      separar(e); sono = 0; montar(); audio.efecto(usaCalor(e.metodo) ? 'chispa' : e.metodo === 'imán' ? 'clic' : 'gota');
      if (usaCalor(e.metodo) && e.calor <= 0) avisar('El mechero está apagado: sube el calor.', 5);
      else if (usaCalor(e.metodo)) unaVez('calor', 'El tiempo va muy acelerado y los líquidos incoloros se tiñen un poco para poder verlos. El vapor de agua es invisible: lo que se ve es un dibujo.', 8);
      else if (e.metodo === 'cromatografía') unaVez('croma', 'Los colorantes y sus Rf son ilustrativos: cada tinta comercial da colores distintos.', 7);
      return true;
    }
  }

  montar();

  const q = V(); let gAc = 0, gI = 0; const gs = Array.from({ length: ng }, () => ({ y: -9, v: 0 }));
  function efectos(dt) {
    const m = e.metodo, mz = e.mezcla, calor = usaCalor(m) ? e.calor : 0;
    uf.t.value = esc.quieto ? 0 : T; uf.k.value = calor;
    meche.luz.intensity = m === 'evaporación' ? calor * 3 : 0; mecheD.luz.intensity = m === 'destilación' ? calor * 3 : 0;
    // gotas: salen del embudo o del extremo del refrigerante
    let gx = 0, y0 = 0, yFin = 0, ritmo = 0;
    if (m === 'filtro' && mz !== 'arena-hierro' && e.activo && e.p > .06) { gx = 0; y0 = 1.62; yFin = .1 + fLiq.children[0].scale.y; ritmo = 7; }
    if (m === 'destilación' && mz !== 'arena-hierro' && e.activo && e.calor > 0 && e.T >= (mz === 'agua-alcohol' ? T_ETANOL : T_AGUA)) { gx = D.x; y0 = D.y - .04; yFin = .35; ritmo = 2 + e.calor * 7; }
    gAc += dt * ritmo; if (gAc >= 1) { gAc %= 1; const g = gs[gI++ % ng]; g.y = y0; g.v = 0; g.x = gx; g.z = m === 'destilación' ? .1 : 0; g.fin = yFin; if (T - sono > .45) { sono = T; audio.efecto('gota'); } }
    gs.forEach((g, i) => { if (g.y > 0) { g.v += 7 * dt; g.y -= g.v * dt; if (g.y < g.fin) g.y = -9; } gotas.setMatrixAt(i, matriz(g.x ?? 0, g.y, g.z ?? 0, 0, 0, 0, 1, 1 + g.v * .15, 1)); }); gotas.instanceMatrix.needsUpdate = true;
    // burbujas de ebullición
    const hierve = usaCalor(m) && mz !== 'arena-hierro' && e.calor > 0 && e.activo && e.T >= (mz === 'agua-alcohol' ? T_ETANOL : T_AGUA) - .01;
    let nb = 0; if (hierve) for (let i = 0; i < Math.round(8 + e.calor * (NBU - 8)); i++) {
      const u = (i * .618 + T * (1.1 + (i % 5) * .15)) % 1, a = i * 2.4, rr = Math.sqrt((i % 11) / 11);
      if (m === 'destilación') { const h = dSup.position.y + FR - .03; burb.setMatrixAt(nb++, matriz(MX + Math.cos(a) * rr * .42, FY - FR + .08 + u * Math.max(0, h - .05), .1 + Math.sin(a) * rr * .42, 0, 0, 0, .5 + u)); }
      else burb.setMatrixAt(nb++, matriz(Math.cos(a) * rr * .68, HD + .12 + u * (eLiq.geometry.parameters.height ?? 0), Math.sin(a) * rr * .68, 0, 0, 0, .4 + u * .7));
    }
    burb.count = nb; burb.instanceMatrix.needsUpdate = true;
    // vapor dentro del destilador
    let nv = 0; if (m === 'destilación' && hierve) for (let i = 0; i < Math.round(20 + e.calor * 50); i++) { const u = (i / NVA + T * (.16 + e.calor * .22)) % 1; rutaVap.getPointAt(u, q); const a = i * 2.4 + T * 2; vapD.setMatrixAt(nv++, matriz(q.x + Math.cos(a) * .07, q.y + Math.sin(a * 1.3) * .06, q.z + Math.sin(a) * .07, 0, 0, 0, 1 - u * u * .7)); }
    vapD.count = nv; vapD.instanceMatrix.needsUpdate = true;
    // nube que escapa de la cápsula
    humo += ((m === 'evaporación' && hierve ? 1 : 0) - humo) * (1 - Math.exp(-dt * 2));
    for (const v of vapor) { v.u = (v.u + dt * .28) % 1; v.s.position.set(v.x * 1.2 + Math.sin(v.u * 5 + v.x * 9) * .25, HD + .55 + v.u * 2.6, v.z * .9); v.s.scale.setScalar(.35 + v.u * 1.2); v.s.material.opacity = humo * .2 * Math.sin(v.u * Math.PI); v.s.visible = humo > .02; }
  }

  const golpeado = ray => ray.intersectObjects(tocables).find(h => { for (let o = h.object.parent; o; o = o.parent) if (!o.visible) return false; return true; })?.object.userData.id;
  const punto = i => () => PUNTOS[e.metodo][i];

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'mezcla', n: 'Muestra de la mezcla', p: [-4.6, 2.15, .6], cam: 'inicio' },
      { id: 'aparato', n: 'Aparato', get p() { return punto(0)(); }, cam: 'aparato' },
      { id: 'residuo', n: 'Lo que se queda', get p() { return punto(1)(); }, cam: 'aparato' },
      { id: 'producto', n: 'Producto', get p() { return punto(2)(); }, cam: 'resultado' }],
    controles: [
      { id: 'mezcla', t: 'o', n: 'Mezcla', op: Object.entries(MEZCLAS).map(([k]) => [k, { 'arena-hierro': 'Arena + hierro', 'arena-agua': 'Arena + agua', 'agua-sal': 'Agua + sal', tinta: 'Tinta', 'agua-alcohol': 'Agua + alcohol' }[k]]) },
      { id: 'metodo', t: 'o', n: 'Método', op: Object.entries(METODOS) },
      { id: 'separar', t: 'b', pri: true, n: 'Separar' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' },
      { id: 'calor', t: 'r', n: 'Calor del mechero', min: 0, max: 1, paso: .05, pct: true }],
    poner,
    estado: () => { const m = COMP(); return { mezcla: e.mezcla, metodo: e.metodo, calor: e.calor, separado: m.separado, correcto: m.correcto, pureza: m.pureza, T: m.T, logradas: logradas.size, componentes: m.componentes, activo: e.activo }; },
    lecturas() {
      const m = COMP(), filas = [['Separado', fmt(m.separado * 100, 0) + ' %'], ['Obtenido', m.componentes.length ? m.componentes.join(', ') : '—'], ['Pureza del producto (aprox.)', m.pureza ? fmt(m.pureza * 100, 0) + ' %' : '—'], ['Temperatura', fmt(m.T, 1) + ' °C'], ['Mezclas logradas', `${logradas.size} de 5`]];
      if (e.metodo === 'cromatografía' && e.mezcla === 'tinta') filas.push(['Rf amarillo · rojo · azul', COLORANTES.map(c => fmt(c.rf, 2)).join(' · ')]);
      if (e.metodo === 'destilación' && e.mezcla === 'agua-alcohol') filas.push(['Puntos de ebullición', `etanol ≈ ${fmt(T_ETANOL, 1)} °C · agua 100 °C`]);
      return filas;
    },
    grafica: {
      get titulo() { return usaCalor(e.metodo) ? 'Curva de calentamiento (°C según segundos)' : 'Avance de la separación (%)'; },
      get leyenda() { return usaCalor(e.metodo) ? [['Temperatura', '#ff9a4a'], ['Ebullición: 78.4 y 100 °C', '#8fd0ff']] : [['Separado', '#9be36b']]; },
      dibujar(g, w, h) {
        g.font = '10px Figtree,sans-serif'; g.lineWidth = 1; g.fillStyle = 'rgba(210,225,255,.8)'; g.strokeStyle = 'rgba(160,190,255,.22)';
        if (!usaCalor(e.metodo)) { const v = medidas(e).separado; g.strokeRect(10, h / 2 - 14, w - 20, 28); g.fillStyle = '#9be36b'; g.fillRect(12, h / 2 - 12, (w - 24) * v, 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(fmt(v * 100, 0) + ' %', w / 2, h / 2 + 28); return; }
        const tMax = Math.max(20, e.t), TM = Math.max(120, e.T + 10), X = t => 28 + t / tMax * (w - 34), Y = T_ => h - 14 - (T_ - 20) / (TM - 20) * (h - 20);
        g.textAlign = 'left'; for (const v of [25, 78.4, 100]) { g.strokeStyle = v === 25 ? 'rgba(160,190,255,.22)' : 'rgba(143,208,255,.55)'; g.setLineDash(v === 25 ? [] : [4, 4]); g.beginPath(); g.moveTo(28, Y(v)); g.lineTo(w - 4, Y(v)); g.stroke(); g.fillText(v === 25 ? '25' : fmt(v, v % 1 ? 1 : 0), 1, Y(v) + 3); } g.setLineDash([]);
        g.textAlign = 'right'; g.fillText(fmt(tMax, 0) + ' s', w - 4, h - 3);
        g.strokeStyle = '#ff9a4a'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); e.curva.forEach(([t, v], i) => g[i ? 'lineTo' : 'moveTo'](X(t), Y(v))); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(e.t), Y(e.T), 3.5, 0, 7); g.fill();
      }
    },
    tocar(ray) { const id = golpeado(ray); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!golpeado(ray),
    tick(dt, t) {
      T = t; mot.userData.u.t.value = t;
      const p0_ = e.p, a0 = e.agua, T0 = e.T, activo = e.activo; paso(e, dt);
      if (p0_ < 1 && e.p >= 1) terminar();
      if (activo && !e.activo) refrescar();
      if (sucio || e.p !== p0_ || e.agua !== a0 || e.T !== T0 || activo) { sucio = false; pintar[e.metodo](); }
      reloj -= dt; if (reloj <= 0) { reloj = .15; carteles(); }
      efectos(dt);
    }
  };
}
