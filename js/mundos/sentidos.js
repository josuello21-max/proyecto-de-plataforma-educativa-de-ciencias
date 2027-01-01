// Sentidos: ojo gigante en corte que enfoca (o no) los rayos, y oído con huesecillos y una cóclea que se desenrolla.
import { azar, ruido, fbm, lim, mez, fmt, suave, lienzo, matriz, unir, detallar, mallaSDF, smin, smax, elip, caps, organico, texturaPunto, instancias, colorear, tubo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { vidrio } from '../motor/laboratorio.js';
import * as M from '../modelos/sentidos.js';

const RE = 2, ALFA = 148 * Math.PI / 180, XIRIS = -1.62, XL = -1.28, XLENTE = -3.05;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x0a0f18);
  escena.add(fondo(0x0b1320, 0x1d2c44, 0x3a2340, .9));
  escena.environment = esc.entorno({ arriba: 0x9bb0c8, abajo: 0x2a1c18, luces: [[-6, 7, 9, 8, 5, 0xfff3e4, 13], [10, 3, 3, 3, 8, 0x86b8ff, 7], [0, -6, 6, 9, 2, 0xffb08a, 2.5]], fuerza: .55 });
  const sol = new THREE.DirectionalLight(0xfff0e0, 2.6); sol.position.set(-4, 6, 8); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 24 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x7fb0ff, 1.4); contra.position.set(6, 2, -6); escena.add(sol, contra, new THREE.HemisphereLight(0x8fa8d0, 0x2c1a14, .45));
  esc.bloom.strength = .32; esc.bloom.threshold = 1.1; esc.dof.uniforms.uAp.value = .22; esc.fin.uniforms.uVin.value = .6;

  const val = { sentido: 'ojo', dist: 2, luz: .6, defecto: 'ninguno', lentes: 'sin', f: 1000, vol: 55 };
  const ojo = new THREE.Group(), oido = new THREE.Group(); oido.visible = false; escena.add(ojo, oido);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const pon = (padre, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const brillo = (padre, color, tam, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); padre.add(s); return s; };
  const texto = (padre, txt, tam = .26, color = '#eaf2ff') => {
    const t = lienzo(512, 96, g => { g.font = '700 52px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(txt, 256, 50, 500); g.fillStyle = color; g.fillText(txt, 256, 50, 500); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * 5.33, tam, 1); padre.add(s); return s;
  };

  // ═════════════════════ OJO ═════════════════════
  // Casquete de revolución alrededor del eje x (a = ángulo desde el polo posterior); solo la mitad z ≤ 0
  const casco = (r, a0, a1, ex = 1, seg = 96) => { const p = []; for (let i = 0; i <= 48; i++) { const a = mez(a0, a1, i / 48); p.push(new THREE.Vector2(Math.max(1e-4, r * Math.sin(a)), r * Math.cos(a))); } const g = new THREE.LatheGeometry(p, seg, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getX(i) > 0) q.setX(i, q.getX(i) * ex); g.computeVertexNormals(); return g; };
  // Corte (anillo plano en z = 0) entre dos radios
  const corte = (r0, r1, a0, a1, ex, z) => { const s = new THREE.Shape(), N = 90, P = (r, a) => [r * Math.cos(a) * (Math.cos(a) > 0 ? ex : 1), r * Math.sin(a)]; for (let i = 0; i <= N; i++) { const p = P(r1, mez(a0, a1, i / N)); i ? s.lineTo(...p) : s.moveTo(...p); } for (let i = N; i >= 0; i--) s.lineTo(...P(r0, mez(a0, a1, i / N))); return new THREE.ShapeGeometry(s).translate(0, 0, z); };
  const texRetina = lienzo(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d2633a'); gr.addColorStop(1, '#a23a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = azar(9); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,170,110' : '90,20,10'},.12)`; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 7, 0, 7); g.fill(); }
    const vaso = (x, y, a, gr2, n) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (R() - .5) * .7; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); if (gr2 > 2 && R() > .82) { g.stroke(); vaso(x, y, a + (R() > .5 ? 1 : -1) * (.6 + R() * .5), gr2 * .6, Math.floor(n * .55)); g.lineWidth = gr2; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
    // los vasos salen de la papila (disco óptico)
    for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(120,10,20,.85)' : 'rgba(170,30,30,.85)'; g.lineWidth = 7; vaso(512, 360, i * .7, 7, 22); }
  });
  const esclera = detallar(std(0xe9e2d6, { roughness: .38 }), { escala: 3, relieve: .012, color2: 0xcbb8a8, contraste: .8 });
  const coroides = std(0x3a1a18, { roughness: .8 }), retinaMat = std(0xffffff, { map: texRetina, roughness: .75, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: texRetina, emissiveIntensity: .12, envMapIntensity: .35 });
  const corteMat = (c, e = .04) => std(c, { roughness: .6, emissive: c, emissiveIntensity: e, side: THREE.DoubleSide });
  const globo = new THREE.Group(); ojo.add(globo); let xRet = 1.86, exAct = 0;
  const mEsc = corteMat(0xd9cfc2), mCor = corteMat(0x5a2422), mRet = corteMat(0xe08a52, .2), mVit = new THREE.MeshBasicMaterial({ color: 0x5f93b8, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide });
  const nervio = new THREE.Group(); ojo.add(nervio);
  { const N = corteMat(0xe4c27a); const c = [[1.55, -.72, -.1], [2.15, -1.12, -.15], [2.65, -1.6, -.3], [2.95, -2.2, -.5]]; pon(nervio, tubo(c, .24, 40, 16), organico(0xe6bf74, { borde: 0xfff0c0, fb: .25, relieve: .04, escala: 9 })); pon(nervio, tubo(c.map(([x, y, z]) => [x, y + .02, z + .22]), .045, 40, 8), N); }
  function armarGlobo(ex) {
    while (globo.children.length) { const o = globo.children.pop(); o.geometry.dispose(); globo.remove(o); }
    pon(globo, casco(RE, 0, ALFA, ex), esclera);
    pon(globo, casco(1.9, 0, ALFA, ex), retinaMat);
    // bandas del corte: esclerótica, coroides y retina
    for (const s of [1, -1]) { const a0 = Math.PI - ALFA; const A = s > 0 ? [-Math.PI + a0, Math.PI - a0] : null; if (!A) continue; pon(globo, corte(1.94, 2.005, A[0], A[1], ex, .004), mEsc, 0, 0, 0, false); pon(globo, corte(1.895, 1.94, A[0], A[1], ex, .006), mCor, 0, 0, 0, false); pon(globo, corte(1.86, 1.895, A[0], A[1], ex, .008), mRet, 0, 0, 0, false); }
    pon(globo, corte(0, 1.86, -ALFA, ALFA, ex, -.9), mVit, 0, 0, 0, false).renderOrder = 2;
    // mácula con fóvea y papila óptica
    pon(globo, new THREE.TorusGeometry(.17, .045, 10, 40).rotateY(Math.PI / 2), std(0x8a3018, { emissive: 0x3a1004 }), RE * ex - .15, 0, 0);
    pon(globo, new THREE.SphereGeometry(.07, 20, 12), std(0xffd27a, { emissive: 0xffb040, emissiveIntensity: .7 }), RE * ex - .14, 0, 0).scale.x = .4;
    const pap = pon(globo, new THREE.SphereGeometry(.2, 24, 14), std(0xf6d7a0, { emissive: 0x80602a }), 1.6 * ex + .02, -.8, -.55); pap.scale.set(.35, 1, 1); pap.lookAt(0, 0, 0); pap.rotateY(Math.PI / 2);
    exAct = ex;
  }
  // Córnea: casquete transparente que sobresale
  {
    const cx = -1.164, rc = 1.186, borde = Math.atan2(1.06, -1.696 - cx), p = []; for (let i = 0; i <= 32; i++) { const a = mez(borde, Math.PI, i / 32); p.push(new THREE.Vector2(Math.max(1e-4, rc * Math.sin(a)), cx + rc * Math.cos(a))); }
    const g = new THREE.LatheGeometry(p, 72, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2); const m = pon(ojo, g, vidrio(0xbfeaff, .14), 0, 0, 0, false); m.renderOrder = 5;
    const arco = []; for (let i = 0; i <= 40; i++) { const a = mez(borde, 2 * Math.PI - borde, i / 40); arco.push([cx + rc * Math.cos(a), rc * Math.sin(a), .01]); }
    pon(ojo, tubo(arco, .035, 80, 10), new THREE.MeshPhysicalMaterial({ color: 0x9fd8f2, emissive: 0x3a88b0, emissiveIntensity: .45, roughness: .1, clearcoat: 1, transparent: true, opacity: .85 }), 0, 0, 0, false);
  }
  // Iris: disco con fibras radiales; la pupila cambia de tamaño
  const texIris = lienzo(512, 512, (g, w) => {
    const c = w / 2, R = azar(4); g.fillStyle = '#6a4420'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1100; i++) { const a = R() * 6.283, r0 = 40 + R() * 90, r1 = r0 + 40 + R() * 120; g.strokeStyle = ['rgba(214,150,60,.6)', 'rgba(120,74,30,.7)', 'rgba(236,190,100,.45)', 'rgba(50,28,12,.6)', 'rgba(96,130,90,.4)'][Math.floor(R() * 5)]; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.quadraticCurveTo(c + Math.cos(a + .05) * (r0 + r1) / 2, c + Math.sin(a + .05) * (r0 + r1) / 2, c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    const gr = g.createRadialGradient(c, c, 190, c, c, 256); gr.addColorStop(0, 'rgba(20,10,4,0)'); gr.addColorStop(1, 'rgba(20,10,4,.85)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const irisMat = std(0xffffff, { map: texIris, side: THREE.DoubleSide, roughness: .55, emissive: 0xffffff, emissiveMap: texIris, emissiveIntensity: .22 });
  const RI = 1.08, NI = 64, gIris = new THREE.BufferGeometry(); { const p = new Float32Array((NI + 1) * 2 * 3), uv = new Float32Array((NI + 1) * 2 * 2), idx = []; for (let i = 0; i < NI; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } gIris.setAttribute('position', new THREE.BufferAttribute(p, 3)); gIris.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gIris.setIndex(idx); }
  const iris = pon(ojo, gIris, irisMat, XIRIS, 0, 0, false);
  const filoP = pon(ojo, new THREE.TorusGeometry(1, .03, 8, 48, Math.PI), std(0x1a0c05), XIRIS, 0, 0, false); filoP.rotation.set(0, Math.PI / 2, -Math.PI / 2, 'YXZ');
  function armarIris(rp) {
    const p = gIris.attributes.position, uv = gIris.attributes.uv;
    for (let i = 0; i <= NI; i++) { const a = -Math.PI / 2 + i / NI * Math.PI; [rp, RI].forEach((r, j) => { const y = Math.sin(a) * r, z = -Math.cos(a) * r; p.setXYZ(i * 2 + j, j ? 0 : -.06, y, z); const q = j ? 1 : .22; uv.setXY(i * 2 + j, .5 + Math.cos(a) * q * .5, .5 + Math.sin(a) * q * .5); }); }
    p.needsUpdate = uv.needsUpdate = true; gIris.computeVertexNormals(); filoP.scale.set(rp, rp, rp); filoP.position.x = XIRIS - .06;
  }
  // Cuerpo ciliar, zónulas y cristalino
  const ciliar = pon(ojo, new THREE.TorusGeometry(1, 1, 20, 64, Math.PI), organico(0x9a3f3a, { borde: 0xff9a80, fb: .25, relieve: .05, escala: 12 }), -1.34, 0, 0); ciliar.rotation.set(0, Math.PI / 2, -Math.PI / 2, 'YXZ');
  const muñonM = organico(0xb14a42, { borde: 0xffb0a0, fb: .2, relieve: .03, escala: 14 }), munones = [1, -1].map(s => { const m = pon(ojo, new THREE.SphereGeometry(1, 28, 18), muñonM, -1.34, s, 0); return m; });
  const zon = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 4 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .55 })); ojo.add(zon);
  const lente = pon(ojo, new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0xbfe4ff, roughness: .05, transparent: true, opacity: .55, clearcoat: 1, emissive: 0x2f78b0, emissiveIntensity: .45, depthWrite: false, envMapIntensity: 2.2 }), XL, 0, 0, false); lente.renderOrder = 4;
  const nucleoL = pon(lente, new THREE.SphereGeometry(.6, 32, 24), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: .16, depthWrite: false }), 0, 0, 0, false); nucleoL.renderOrder = 3;
  const REQ = .74;
  let grosor = .24;
  function armarLente(acom) {
    const k = acom / M.OJO.acomMax; grosor = .22 + .2 * k; lente.scale.set(grosor, REQ - .05 * k, REQ - .05 * k);
    const t = .1 + .055 * k, R = .99 - .06 * k; ciliar.scale.set(R, R, 1); ciliar.geometry.dispose(); ciliar.geometry = new THREE.TorusGeometry(1, t / R, 18, 64, Math.PI);
    munones.forEach((m, i) => { const s = i ? -1 : 1; m.position.y = s * R; m.scale.set(.2 + .03 * k, t * 1.5, t * 1.4); });
    const p = zon.geometry.attributes.position, re = REQ - .05 * k; let n = 0;
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI, y = Math.sin(a), z = -Math.cos(a); for (const dx of [-.12, .12]) { p.setXYZ(n++, -1.34, y * (R - t), z * (R - t)); p.setXYZ(n++, XL + dx * grosor, y * re * .98, z * re * .98); } }
    p.needsUpdate = true;
  }
  // Lente correctora (gafas) y su montura
  const gafas = new THREE.Group(); gafas.position.x = XLENTE; ojo.add(gafas);
  const perfilL = div => { const p = [], H = 1.05; for (let i = 0; i <= 24; i++) { const y = -H + 2 * H * i / 24, q = y / H; p.push(new THREE.Vector2(div ? .05 + .17 * q * q : .24 * (1 - q * q) + .03, y)); } const s = new THREE.Shape(); s.moveTo(p[0].x, p[0].y); p.forEach(v => s.lineTo(v.x, v.y)); [...p].reverse().forEach(v => s.lineTo(-v.x, v.y)); return new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, curveSegments: 4 }).translate(0, 0, -.06); };
  const vGaf = new THREE.MeshPhysicalMaterial({ color: 0x9fdcff, roughness: .04, transparent: true, opacity: .34, clearcoat: 1, emissive: 0x1e5f88, emissiveIntensity: .5, depthWrite: false, envMapIntensity: 2.6 });
  const lDiv = pon(gafas, perfilL(true), vGaf, 0, 0, 0, false), lConv = pon(gafas, perfilL(false), vGaf, 0, 0, 0, false);
  const metal = std(0xd0a860, { metalness: 1, roughness: .25 });
  for (const s of [1, -1]) pon(gafas, new THREE.BoxGeometry(.4, .1, .24), metal, 0, s * 1.11, 0);
  pon(gafas, new THREE.CylinderGeometry(.035, .035, .9, 10), metal, 0, -1.6, 0);
  pon(gafas, new THREE.CylinderGeometry(.24, .3, .08, 24), metal, 0, -2.06, 0);
  const etLente = texto(gafas, ' ', .24); etLente.position.set(0, 1.45, 0);
  const etL = { divergente: texto(gafas, 'Lente divergente', .24), convergente: texto(gafas, 'Lente convergente', .24) }; etLente.visible = false; Object.values(etL).forEach(s => s.position.set(0, 1.45, 0));

  // El objeto que se mira: un arbolito iluminado
  const objeto = new THREE.Group(); ojo.add(objeto);
  {
    pon(objeto, new THREE.CylinderGeometry(.065, .1, .55, 12), std(0x7a4a24, { roughness: .8 }), 0, -.43, 0);
    const hoja = detallar(std(0x3faa45, { roughness: .6, emissive: 0x123c10 }), { escala: 9, relieve: .05, color2: 0x1f6a2a, contraste: 1.6 });
    for (const [x, y, z, r] of [[0, .16, 0, .34], [-.2, 0, .05, .23], [.2, .01, -.03, .24], [0, .44, 0, .22]]) pon(objeto, new THREE.IcosahedronGeometry(r, 3), hoja, x, y, z);
    for (const [x, y, z] of [[.02, .62, .06], [-.25, .14, .22], [.22, -.05, .2], [.08, .28, .31]]) pon(objeto, new THREE.SphereGeometry(.07, 14, 10), std(0xff5a36, { emissive: 0xc02a10, emissiveIntensity: .5 }), x, y, z);
    pon(objeto, new THREE.CylinderGeometry(.34, .38, .1, 32), metal, 0, -.75, 0);
    brillo(objeto, 0xffe8b0, 2.2, .16).position.set(0, .1, -.4);
  }
  const etObj = lienzo(256, 80, () => { }), sObj = new THREE.Sprite(new THREE.SpriteMaterial({ map: etObj, transparent: true, depthWrite: false })); sObj.scale.set(1.15, .36, 1); sObj.position.set(0, -1.1, 0); objeto.add(sObj);
  const xObjeto = d => -3.75 - .75 * Math.log10(d / .1);
  // Imagen invertida sobre la retina (borrosa si no está enfocada)
  const imgT = lienzo(256, 256, () => { }), imgS = new THREE.Sprite(new THREE.SpriteMaterial({ map: imgT, transparent: true, depthWrite: false, depthTest: false })); imgS.renderOrder = 7; ojo.add(imgS); imgS.scale.set(1.15, 1.15, 1);
  let borrosoAct = -1, luzAct = -1;
  function pintarImagen(res, luz) {
    const { g } = imgT.userData; g.clearRect(0, 0, 256, 256); g.save(); g.translate(128, 128); g.rotate(Math.PI); g.filter = `blur(${lim(Math.abs(res) * 5, 0, 20)}px) brightness(${.55 + luz * .65})`;
    g.fillStyle = '#6b3d1c'; g.fillRect(-9, 10, 18, 64); g.fillStyle = '#48c04e'; for (const [x, y, r] of [[0, -12, 40], [-25, 5, 27], [25, 4, 28], [0, -46, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#ff6a40'; for (const [x, y] of [[2, -66], [-30, -12], [28, 10], [10, -28]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    g.restore(); imgT.needsUpdate = true;
  }
  // Rayos de luz
  const cil = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0), COLR = [0xffd04a, 0x4ae0ff];
  const matR = COLR.map(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.15), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }));
  const rayos = [], Y = V(0, 1, 0), dAux = V();
  for (let b = 0; b < 2; b++) for (let i = 0; i < 3; i++) { const segs = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(cil, matR[b]); m.renderOrder = 8; ojo.add(m); return m; }); const pts = Array.from({ length: 5 }, () => V()); rayos.push({ b, i, segs, pts, fot: brillo(ojo, COLR[b], .16), n: 5, L: 1 }); }
  const focos = COLR.map(c => brillo(ojo, c, .34, .9));
  function armarRayos(xo, res, p) {
    const xF = xRet + lim(res * .2, -1.35, .9);
    for (const r of rayos) {
      const yo = r.b ? -.55 : .55, yi = -yo * .68, h = (r.i - 1) * Math.max(.1, p * .82), z = .03 + r.b * .012;
      const q = r.pts; q[0].set(xo + .3, yo, z);
      // la lente correctora desvía el haz antes de llegar a la córnea
      const dvg = val.lentes === 'divergente' ? 1 : val.lentes === 'convergente' ? -1 : 0, tl = (XLENTE - q[0].x) / (XL - q[0].x);
      const yLin = mez(yo, h * 1.05, tl), yG = dvg ? yLin - (r.i - 1) * .12 * dvg - yo * .1 : yLin;
      q[1].set(XLENTE, yG, z); q[2].set(-2.33 + Math.abs(h) * .25, mez(yG, h * 1.15, .68), z); q[3].set(XL, h * .9, z);
      // del cristalino al foco; si el foco queda detrás de la retina, el haz se corta en ella
      const t = xF > xRet ? (xRet - XL) / (xF - XL) : 1; let n = 5; q[4].set(mez(XL, xF, t), mez(h * .9, yi, t), z);
      let extra = null; if (xF < xRet - .02) { const u = (xRet - XL) / (xF - XL); extra = [mez(XL, xF, u), mez(h * .9, yi, u)]; }
      if (!dvg) q[1].set(mez(q[0].x, q[2].x, .5), mez(q[0].y, q[2].y, .5), z);
      r.extra ??= new THREE.Mesh(cil, matR[r.b]); if (!r.extra.parent) ojo.add(r.extra); r.extra.visible = !!extra; if (extra) tramo(r.extra, q[4], dAux2.set(extra[0], extra[1], z), .008);
      for (let k = 0; k < 4; k++) tramo(r.segs[k], q[k], q[k + 1], .011);
      r.n = n;
    }
    focos.forEach((s, b) => { const yi = b ? .374 : -.374; s.visible = xF < xRet + .01 || xF > xRet; s.position.set(Math.min(xF, xRet), xF > xRet ? yi * (xRet - XL) / (xF - XL) : yi, .05); s.scale.setScalar(.22 + Math.min(.5, Math.abs(res) * .2)); });
  }
  const dAux2 = V();
  function tramo(m, a, b, g) { dAux.subVectors(b, a); const L = dAux.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(Y, dAux.normalize()); m.scale.set(g, L, g); }

  // ——— Lupa de la retina: conos y bastones ———
  const lupa = new THREE.Group(); lupa.position.set(4.05, -.55, .1); lupa.rotation.y = -.28; ojo.add(lupa);
  const bastones = [], conos = [];
  {
    pon(lupa, new THREE.BoxGeometry(2.1, 1.9, .16), std(0x1a1420, { roughness: .8 }), 0, 0, -.42);
    const marco = corteMat(0x8a6a46, .15); for (const s of [1, -1]) { pon(lupa, new THREE.BoxGeometry(2.18, .06, .62), marco, 0, s * .97, -.16); pon(lupa, new THREE.BoxGeometry(.06, 2, .62), marco, s * 1.08, 0, -.16); }
    // epitelio pigmentario (atrás, a la derecha)
    pon(lupa, new THREE.BoxGeometry(.2, 1.86, .5), detallar(std(0x3a1c14), { escala: 9, relieve: .05, color2: 0x120806, contraste: 2 }), .92, 0, -.12);
    const R = azar(8), capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10).rotateZ(Math.PI / 2);
    const mB = std(0xb9c4ff, { emissive: 0x6a7cff, emissiveIntensity: .5, roughness: .35 }), colC = [0xff6a5a, 0x66e06a, 0x6a8cff];
    for (let fila = 0; fila < 13; fila++) for (let z = 0; z < 3; z++) {
      const y = -.84 + fila * .14 + (R() - .5) * .02, zz = -.28 + z * .14, esCono = (fila * 3 + z * 2) % 7 < 2;
      const g = new THREE.Group(); g.position.set(0, y, zz); lupa.add(g);
      if (esCono) { const m = std(colC[conos.length % 3], { emissive: colC[conos.length % 3], emissiveIntensity: .4, roughness: .35 }); pon(g, new THREE.ConeGeometry(.062, .34, 12).rotateZ(-Math.PI / 2), m, .58, 0, 0, false); pon(g, capsula(.055, .12), m, .34, 0, 0, false); conos.push(m); }
      else pon(g, capsula(.03, .42), mB, .54, 0, 0, false);
      pon(g, new THREE.SphereGeometry(.052, 10, 8), std(0x7a4aa8), .12 + (R() - .5) * .06, 0, 0, false);
      pon(g, new THREE.CylinderGeometry(.008, .008, .3, 5).rotateZ(Math.PI / 2), std(0xc8b8d8), .23, 0, 0, false);
    }
    bastones.push(mB);
    const neu = (x, n, r, c) => { for (let i = 0; i < n; i++) { const y = -.8 + i * 1.6 / (n - 1); pon(lupa, new THREE.SphereGeometry(r, 14, 10), organico(c, { fb: .3 }), x, y, -.14, false); pon(lupa, tubo([[x, y, -.14], [(x + .12) / 2, y + .03, -.1], [.1, y + (R() - .5) * .2, -.14]], .012, 10, 5), std(c), 0, 0, 0, false); } };
    neu(-.32, 9, .08, 0xe0a050); neu(-.74, 6, .11, 0x58b8a8);
    pon(lupa, tubo([[-.9, .9, -.1], [-.93, .2, -.06], [-.9, -.5, -.1], [-.95, -.92, -.16]], .045, 30, 8), std(0xe8c878, { emissive: 0x403010 }), 0, 0, 0, false);
    const t1 = texto(lupa, 'Retina ampliada', .24); t1.position.set(0, 1.2, 0);
    texto(lupa, 'bastones y conos', .17, '#b8c8ff').position.set(.52, -1.12, .2); texto(lupa, '← llega la luz', .17, '#ffe09a').position.set(-.55, -1.12, .2);
  }
  const guia = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xffe0a0, dashSize: .09, gapSize: .06, transparent: true, opacity: .8 })); ojo.add(guia);

  // ═════════════════════ OÍDO ═════════════════════
  const piel = organico(0xe0a084, { rug: .52, borde: 0xffb8a0, fb: .16, capa: .15, relieve: .012, escala: 11 });
  // Pabellón auricular (local: de frente a +z) — concha, hélix, antehélix, trago y lóbulo
  const seg = (x, y, z, pts, r0, r1 = r0) => { let d = 9; for (let i = 1; i < pts.length; i++) d = smin(d, caps(x, y, z, pts[i - 1], pts[i], mez(r0, r1, (i - 1) / (pts.length - 1)), mez(r0, r1, i / (pts.length - 1))), .04); return d; };
  const HEL = [[.28, -.12, .2], [.05, .12, .14], [.2, .45, .16], [.2, .9, .24], [-.15, 1.2, .3], [-.6, 1.18, .32], [-.92, .82, .32], [-1.0, .3, .3], [-.9, -.25, .24], [-.66, -.72, .18]];
  const ANTE = [[.02, .82, .16], [-.28, .72, .22], [-.5, .4, .24], [-.52, .02, .24], [-.36, -.34, .24], [-.08, -.46, .24]];
  const pabF = (x, y, z) => {
    let d = smin(elip(x, y, z, -.32, .22, -.02, .82, 1.14, .17), elip(x, y, z, -.22, -.9, .04, .42, .46, .17), .3); // placa y lóbulo
    d = smin(d, seg(x, y, z, HEL, .11, .09), .12); d = smin(d, seg(x, y, z, ANTE, .12, .1), .1);
    d = smin(d, seg(x, y, z, [[-.5, .4, .22], [-.22, .56, .17], [.02, .58, .14]], .08), .08);
    d = smin(d, elip(x, y, z, .34, -.3, .16, .17, .24, .16), .1); d = smin(d, elip(x, y, z, -.03, -.62, .15, .2, .14, .14), .1); // trago y antitrago
    d = smax(d, -elip(x, y, z, -.04, -.1, .24, .34, .33, .3), .09); // concha
    return smax(d, -elip(x, y, z, .06, -.14, .05, .2, .2, .42), .06); // entrada del conducto
  };
  const pab = new THREE.Group(); pab.position.set(-2.95, .12, .18); pab.rotation.y = -.42; pab.scale.setScalar(1.12); oido.add(pab);
  pon(pab, mallaSDF(pabF, [-1.3, -1.5, -.3], [.7, 1.45, .65], .034), piel);
  pon(pab, new THREE.SphereGeometry(.19, 20, 14), std(0x3a130e, { roughness: .9 }), .08, -.14, -.12, false).scale.z = .4;
  // Hueso temporal en corte: conducto, caja del tímpano, trompa de Eustaquio y el hueco del oído interno
  const CZ = 0, huecos = (x, y, z) => {
    let c = seg(x, y, z, [[-2.9, -.02, .05], [-2.2, -.06, 0], [-1.4, .04, 0], [-.55, 0, 0]], .36, .33);
    c = Math.min(c, elip(x, y, z, .02, .16, 0, .6, .82, .5));
    c = Math.min(c, caps(x, y, z, [.2, -.45, -.05], [1.15, -2.1, -.25], .2, .13));
    return Math.min(c, elip(x, y, z, 1.66, .06, 0, .98, 1.12, .55));
  };
  const huesoF = (x, y, z) => {
    let d = smin(elip(x, y, z, .75, .15, -.1, 2.45, 1.75, 1.0), elip(x, y, z, -1.3, -.05, -.15, 1.3, 1.0, .85), .4);
    d += fbm(x * 2.2, y * 2.2, z * 2.2, 3) * .09; return smax(smax(d, -huecos(x, y, z), .05), z - CZ, .012);
  };
  const C = h => new THREE.Color(h), hueso = C(0xd8bc8c), poro = C(0x9a6a44), mucosa = C(0xcf7a72), carne = C(0xb9665a);
  const geoH = mallaSDF(huesoF, [-2.75, -1.85, -1.2], [3.35, 2.05, .06], .047, (x, y, z, nx, ny, nz) => {
    const h = huecos(x, y, z); if (h < .05) return x < -.6 ? C(0xd48a74) : mucosa.clone();
    if (z > CZ - .03 && nz > .7) { if (x < -1.5 && h > .12) return carne.clone().lerp(C(0xd8917c), ruido(x * 7, y * 7, 0) * .5 + .5); if (h < .13) return C(0xf0dcb4); const p = ruido(x * 11, y * 11, 2); return p > .22 ? poro.clone().lerp(hueso, .3) : hueso.clone().lerp(C(0xc8a474), ruido(x * 4, y * 4, 7) * .5 + .5); }
    return carne.clone().lerp(C(0x8a4640), fbm(x * 3, y * 3, z * 3, 3) + .4);
  });
  pon(oido, geoH, detallar(std(0xffffff, { vertexColors: true, roughness: .72 }), { escala: 7, relieve: .022 }));
  // Tímpano: membrana cónica algo inclinada, vista en tres cuartos
  const timpano = new THREE.Group(); timpano.position.set(-.55, 0, .02); timpano.rotation.y = .68; oido.add(timpano);
  const perfilT = []; for (let i = 0; i <= 20; i++) { const r = .37 * i / 20; perfilT.push(new THREE.Vector2(r, .12 * (1 - r / .37))); }
  const memT = pon(timpano, new THREE.LatheGeometry(perfilT, 48).rotateZ(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf2d7c8, roughness: .22, transparent: true, opacity: .82, side: THREE.DoubleSide, emissive: 0x6a2c20, emissiveIntensity: .35, clearcoat: 1 }), 0, 0, 0, false);
  pon(timpano, new THREE.TorusGeometry(.37, .035, 10, 48).rotateY(Math.PI / 2), std(0xc07060));
  // Huesecillos: martillo, yunque y estribo
  const marfil = organico(0xf6e6c0, { rug: .34, borde: 0xfff4d0, fb: .22, brillo: .08, capa: .4, relieve: .008, escala: 14 });
  const malleo = new THREE.Group(); malleo.position.set(-.2, .46, .08); oido.add(malleo);
  { const f = (x, y, z) => smin(smin(elip(x, y, z, 0, .1, 0, .15, .17, .14), caps(x, y, z, [0, 0, 0], [-.23, -.46, -.03], .065, .035), .07), caps(x, y, z, [-.05, -.06, 0], [-.22, .02, 0], .04, .02), .04); pon(malleo, mallaSDF(f, [-.34, -.56, -.2], [.22, .34, .2], .016), marfil); }
  const yunque = new THREE.Group(); yunque.position.set(.07, .52, .04); oido.add(yunque);
  { const f = (x, y, z) => smin(smin(elip(x, y, z, 0, .02, 0, .16, .17, .13), caps(x, y, z, [.05, .03, 0], [.34, .14, -.05], .075, .028), .07), smin(caps(x, y, z, [.04, -.06, 0], [.1, -.42, .02], .065, .038), caps(x, y, z, [.1, -.42, .02], [.24, -.51, .02], .038, .045), .03), .07); pon(yunque, mallaSDF(f, [-.22, -.62, -.18], [.42, .26, .18], .016), marfil); }
  const estribo = new THREE.Group(); estribo.position.set(.52, 0, .05); oido.add(estribo);
  {
    pon(estribo, tubo([[-.2, 0, 0], [-.12, .1, 0], [.06, .16, 0], [.15, .16, 0]], .028, 20, 8), marfil); pon(estribo, tubo([[-.2, 0, 0], [-.12, -.1, 0], [.06, -.16, 0], [.15, -.16, 0]], .028, 20, 8), marfil);
    pon(estribo, new THREE.SphereGeometry(.052, 14, 10), marfil, -.2, 0, 0); pon(estribo, new THREE.CylinderGeometry(.2, .2, .05, 32).rotateZ(Math.PI / 2), marfil, .17, 0, 0).scale.z = .6;
  }
  pon(oido, new THREE.TorusGeometry(.23, .045, 12, 40).rotateY(Math.PI / 2), std(0xb86a60), .75, 0, .02);
  // Canales semicirculares, vestíbulo y nervio auditivo
  const perla = organico(0xd9b7a0, { rug: .35, borde: 0xffe0d0, fb: .3, relieve: .01, escala: 10 });
  pon(oido, new THREE.SphereGeometry(.28, 32, 22), perla, 1.04, .12, -.18).scale.set(1, 1.15, .8);
  for (const [x, y, z, rx, ry, r] of [[1.05, .72, -.2, 0, 0, .42], [1.3, .55, -.36, 0, 1.15, .38], [1.02, .58, -.3, 1.35, 0, .36]]) { const m = pon(oido, new THREE.TorusGeometry(r, .065, 14, 56), perla, x, y, z); m.rotation.set(rx, ry, 0); }
  const nervA = organico(0xe8c26a, { borde: 0xfff0b0, fb: .3, relieve: .035, escala: 10 });
  pon(oido, tubo([[1.85, -.32, -.35], [2.4, -.8, -.4], [2.9, -.9, -.45], [3.55, -.75, -.5]], .15, 40, 14), nervA);
  pon(oido, tubo([[1.12, .05, -.3], [1.9, -.5, -.5], [2.7, -.85, -.5]], .07, 30, 10), nervA);

  // Cóclea: espiral de 2½ vueltas que puede desenrollarse. u = 0 en la base, 1 en el ápice
  const CO = V(1.82, -.24, .1), NU = 240, NV = 20;
  const radio = u => mez(.19, .085, u);
  const espiral = (u, p) => { const a = 2.75 - u * Math.PI * 2 * 2.5, r = mez(.72, .11, Math.pow(u, .82)); return p.set(CO.x + Math.cos(a) * r, CO.y + Math.sin(a) * r, CO.z + u * .32); };
  const recta = (u, p) => p.set(-2.2 + u * 5, -1.88, .75);
  const gC = new THREE.BufferGeometry(); { const n = (NU + 1) * (NV + 1), idx = [], au = new Float32Array(n), av = new Float32Array(n); for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { au[i * (NV + 1) + j] = i / NU; av[i * (NV + 1) + j] = j / NV; if (i < NU && j < NV) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } gC.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); gC.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); gC.setAttribute('aU', new THREE.BufferAttribute(au, 1)); gC.setAttribute('aV', new THREE.BufferAttribute(av, 1)); gC.setIndex(idx); }
  const uC = { uX: { value: .4 }, uA: { value: 0 }, uT: { value: 0 }, uPel: { value: new THREE.Color(0x66e8ff) } };
  const matC = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .55, clearcoat: .25, envMapIntensity: .5 });
  matC.onBeforeCompile = s => {
    Object.assign(s.uniforms, uC);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aU,aV;uniform float uX,uA,uT;varying float vU,vV,vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU;vV=aV;float dx=(aU-(1.-uX))/.04;vG=exp(-dx*dx);transformed+=objectNormal*vG*uA*.06*sin(uT*14.-aU*90.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uA;uniform vec3 uPel;varying float vU,vV,vG;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 c=vU<.33?mix(vec3(.93,.5,.42),vec3(.93,.72,.42),vU*3.):vU<.66?mix(vec3(.93,.72,.42),vec3(.52,.76,.55),(vU-.33)*3.):mix(vec3(.52,.76,.55),vec3(.55,.55,.86),(vU-.66)*3.);
      float linea=smoothstep(.07,.03,abs(vV-.25));c=pow(c,vec3(2.))*.85;diffuseColor.rgb*=mix(c,vec3(1.,.93,.8),linea);diffuseColor.rgb*=.93+.07*smoothstep(.2,.5,abs(fract(vU*60.)-.5));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uPel*vG*uA*.9+diffuseColor.rgb*.04;');
  };
  const coclea = pon(oido, gC, matC); coclea.frustumCulled = false;
  const pa = V(), pb = V(), tg = V(), nr = V(), bi = V(), EZ = V(0, 0, 1);
  const centro = (u, k, p) => { espiral(u, p); if (k > 0) { recta(u, pb); const t = suave(0, 1, lim(k * 1.6 - (1 - u) * .6, 0, 1)); p.lerp(pb, t); } return p; };
  let kAct = -1;
  function armarCoclea(k) {
    const P = gC.attributes.position, N = gC.attributes.normal;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU; centro(u, k, pa); centro(Math.min(1, u + .004), k, tg).sub(centro(Math.max(0, u - .004), k, nr)); tg.normalize(); bi.crossVectors(tg, EZ).normalize(); nr.crossVectors(bi, tg);
      const r = radio(u);
      for (let j = 0; j <= NV; j++) { const a = j / NV * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = i * (NV + 1) + j, x = nr.x * c + bi.x * s, y = nr.y * c + bi.y * s, z = nr.z * c + bi.z * s; P.setXYZ(q, pa.x + x * r, pa.y + y * r, pa.z + z * r); N.setXYZ(q, x, y, z); }
    }
    P.needsUpdate = N.needsUpdate = true; kAct = k;
  }
  const tapaB = pon(oido, new THREE.SphereGeometry(.19, 20, 14), organico(0xe9816c), 0, 0, 0), tapaA = pon(oido, new THREE.SphereGeometry(.086, 16, 12), organico(0x8c8cdc), 0, 0, 0);
  // Marca de la zona que vibra
  const marca = new THREE.Mesh(new THREE.TorusGeometry(1, .09, 10, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, 1.5, 1.7) })); oido.add(marca);
  const halo = brillo(oido, 0x66e8ff, .8, .6);
  const etZ = lienzo(384, 96, () => { }), sZ = new THREE.Sprite(new THREE.SpriteMaterial({ map: etZ, transparent: true, depthWrite: false, depthTest: false })); sZ.scale.set(1.2, .3, 1); sZ.renderOrder = 10; oido.add(sZ);
  const extremos = [['base · ' + fmt(20000, 0) + ' Hz', 0], [fmt(1000, 0) + ' Hz', 1 - M.lugar(1000)], ['ápice · 20 Hz', 1]].map(([t, u]) => { const s = texto(oido, t, .2); s.userData.u = u; return s; });
  // Células ciliadas sobre la cóclea desenrollada
  const pelos = instancias(new THREE.CylinderGeometry(.008, .012, .14, 6).translate(0, .07, 0), std(0xffffff, { roughness: .4, emissive: 0x112233 }), 360, () => matriz(0, -99, 0), { sombra: false }); colorear(pelos, (i, c) => c.set(0xdff4ff)); pelos.frustumCulled = false; oido.add(pelos);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = V(1, 1, 1), colP = new THREE.Color(), blanco = new THREE.Color(0xdff4ff), rojo = new THREE.Color(0xff5a30), cian = new THREE.Color(0x66e8ff);
  // Plano invisible para elegir la frecuencia arrastrando sobre la cóclea
  // Aire: partículas que se comprimen y frentes de onda
  const NA = 520, aire = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0xaee4ff, transparent: true, opacity: .85 }), NA); aire.frustumCulled = false; oido.add(aire);
  const Ra = azar(12), part = Array.from({ length: NA }, (_, i) => { const fuera = i < 300; return fuera ? { x: -5.6 + Ra() * 2.4, y: (Ra() - .5) * 1.9, z: .25 + (Ra() - .5) * .8 } : { x: -2.75 + Ra() * 2.0, y: (Ra() - .5) * .46, z: .03 + Ra() * .22 }; });
  const ondas = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 48, 1.5).rotateZ(Math.PI - .75), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); oido.add(m); return m; });
  const etOido = [texto(oido, 'Pabellón', .22), texto(oido, 'Conducto auditivo', .2), texto(oido, 'Trompa de Eustaquio', .18), texto(oido, 'Nervio auditivo', .2)]; [[-3.35, 1.75, .3], [-1.65, -.66, .3], [1.35, -1.9, .2], [3.2, -1.25, 0]].forEach((p, i) => etOido[i].position.set(...p));

  const motas = polvo(160, [12, 7, 5], 0xbfd8ff, .018, .35); motas.position.y = -3.5; escena.add(motas);

  // ═════════════════════ Estado y cámaras ═════════════════════
  const camaras = {
    inicio: { pos: [-3.3, 1.3, 9.2], mira: [-.15, -.05, 0], get fov() { return esc.w < esc.h ? 56 : 38; } }, retina: { pos: [2.5, .45, 5.4], mira: [3.05, -.35, 0], fov: 38 }, cristalino: { pos: [-2.5, .5, 4.2], mira: [-1.35, 0, -.1], fov: 38 },
    coclea: { pos: [.5, -1, 7.4], mira: [.4, -1.05, .3], fov: 38 }, timpano: { pos: [-1.2, .55, 4], mira: [-.1, .12, 0], fov: 38 }
  };
  const PO = [{ id: 'cornea', n: 'Córnea', p: [-2.3, .35, .05], cam: 'cristalino' }, { id: 'cristalino', n: 'Cristalino', p: [XL, -.45, .3], cam: 'cristalino' }, { id: 'retina', n: 'Retina', p: [1.25, 1.35, 0], cam: 'retina' }];
  const PE = [{ id: 'timpano', n: 'Tímpano', p: [-.6, -.28, .2], cam: 'timpano' }, { id: 'huesecillos', n: 'Huesecillos', p: [.08, .68, .2], cam: 'timpano' }, { id: 'coclea', n: 'Cóclea', p: () => [CO.x + .45, CO.y + .45, .3], cam: 'coclea' }];
  let camAct = 'inicio', res = M.enfocar(val.dist, val.defecto, val.lentes), sucio = true, explicado = false, avisoRuido = false, ultTono = -9, reloj = 0, tonoPend = false, p = 0, acomV = res.acom, resV = res.residuo, distV = val.dist, ampV = 0, kDes = 0, fase = 0, arrastra = false;
  const sonar = () => { tonoPend = true; };
  const cambiarSentido = s => { if (val.sentido === s) return false; val.sentido = s; ojo.visible = s === 'ojo'; oido.visible = s === 'oído'; sucio = true; return true; };
  function explicar(s) { if (s === 'ojo') avisar('Ojo muy ampliado. El desenfoque se exagera para que veas dónde se forma la imagen.', 6); else avisar('La vibración está muy exagerada y en cámara lenta: el tímpano real se mueve menos de una milésima de milímetro.', 6); }
  const vistos = new Set();
  function poner(k, v) {
    if (!(k in val)) return false;
    if (k === 'sentido') { if (!cambiarSentido(v)) return false; audio.efecto('toque'); esc.ir(camaras.inicio); camAct = 'inicio'; if (!vistos.has(v)) { vistos.add(v); explicar(v); } if (v === 'oído') sonar(); return true; }
    val[k] = v; res = M.enfocar(val.dist, val.defecto, val.lentes); sucio = true;
    if (k === 'defecto' || k === 'lentes') { audio.efecto('clic'); if (k === 'lentes' && res.nitido && val.defecto !== 'ninguno') audio.efecto('logro'); }
    if (k === 'f' || k === 'vol') { sonar(); if (M.danino(val.vol) && !avisoRuido) { avisoRuido = true; avisar('Más de 85 dB por mucho tiempo lesiona las células ciliadas, y no se regeneran. Baja el volumen de tus audífonos.', 6); } }
    return false;
  }

  function actualizar() {
    const ex = (1.86 + M.ERROR[val.defecto] * .075) / 1.86; if (Math.abs(ex - exAct) > 1e-3) { armarGlobo(ex); xRet = 1.86 * ex; const pts = [V(xRet + .05, 0, .02), V(2.9, .15, .1), V(3.05, .35, .1)]; guia.geometry.dispose(); guia.geometry = new THREE.BufferGeometry().setFromPoints(pts); guia.computeLineDistances(); nervio.position.x = (ex - 1) * 1.6; lupa.position.x = 4.05 + Math.max(0, ex - 1) * 1.4; }
    const mm = M.pupila(val.luz); if (Math.abs(mm - p) > .005) { p = mm; armarIris(mm * .088); }
    armarLente(acomV); armarRayos(xObjeto(distV), resV, p * .088);
    gafas.visible = val.lentes !== 'sin'; lDiv.visible = val.lentes === 'divergente'; lConv.visible = val.lentes === 'convergente'; etL.divergente.visible = lDiv.visible; etL.convergente.visible = lConv.visible;
    const xo = xObjeto(distV); objeto.position.set(xo, 0, -.05);
    const { g } = etObj.userData; g.clearRect(0, 0, 256, 80); g.font = '700 44px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(8,14,24,.75)'; g.beginPath(); g.roundRect(28, 10, 200, 60, 28); g.fill(); g.fillStyle = '#fff'; g.fillText('a ' + fmt(val.dist, val.dist < 1 ? 2 : 1) + ' m', 128, 42); etObj.needsUpdate = true;
    if (Math.abs(resV - borrosoAct) > .02 || Math.abs(val.luz - luzAct) > .02) { borrosoAct = resV; luzAct = val.luz; pintarImagen(resV, val.luz); }
    imgS.position.set(xRet - .42, 0, .06);
    bastones.forEach(m => m.emissiveIntensity = .12 + 1.0 * (1 - suave(.1, .6, val.luz))); conos.forEach(m => m.emissiveIntensity = .08 + .9 * suave(.15, .8, val.luz));
  }

  // Gráficas: lo que ve la persona, o el umbral de audición
  const GO = { titulo: 'Lo que ve esta persona', dibujar(g, w, h) {
    const luz = .3 + val.luz * .8; g.save(); g.filter = `blur(${lim(Math.abs(res.residuo) * 2.4, 0, 9)}px) brightness(${luz})`;
    const cielo = g.createLinearGradient(0, 0, 0, h); cielo.addColorStop(0, '#6db4ee'); cielo.addColorStop(1, '#d8efff'); g.fillStyle = cielo; g.fillRect(-10, -10, w + 20, h + 20); g.fillStyle = '#4c9a45'; g.fillRect(-10, h * .74, w + 20, h * .3);
    const k = lim(.42 * Math.pow(val.dist / .1, -.33) * 1.9, .18, 1), cx = w * .3, base = h * .82; g.fillStyle = '#6b3d1c'; g.fillRect(cx - 4 * k, base - 50 * k, 8 * k, 50 * k); g.fillStyle = '#2e9a3a'; for (const [x, y, r] of [[0, -62, 30], [-20, -48, 20], [20, -48, 20], [0, -88, 20]]) { g.beginPath(); g.arc(cx + x * k, base + y * k, r * k, 0, 7); g.fill(); }
    g.fillStyle = '#10222e'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['E', 30], ['F P', 21], ['T O Z', 15], ['L P E D', 11]].forEach(([t, s], i) => { g.font = `800 ${s * (h / 130)}px Figtree,sans-serif`; g.fillText(t, w * .7, h * (.18 + i * .2)); });
    g.restore();
  } };
  const GE = { titulo: 'Umbral de audición (oído joven)', leyenda: [['umbral', '#7de8ff'], ['daño (85 dB)', '#ff7a5a'], ['tu sonido', '#ffd45e']], dibujar(g, w, h) {
    const x = f => 28 + Math.log10(f / 20) / 3 * (w - 36), y = d => h - 18 - (d + 10) / 130 * (h - 24);
    g.fillStyle = 'rgba(255,100,70,.14)'; g.fillRect(28, y(120), w - 36, y(85) - y(120));
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1;
    for (const d of [0, 40, 80, 120]) { g.beginPath(); g.moveTo(28, y(d)); g.lineTo(w - 8, y(d)); g.stroke(); g.textAlign = 'right'; g.fillText(d, 24, y(d) + 3); }
    g.textAlign = 'center'; for (const [f, t] of [[20, '20'], [100, '100'], [1000, '1 k'], [10000, '10 k Hz']]) { g.beginPath(); g.moveTo(x(f), y(-10)); g.lineTo(x(f), y(120)); g.stroke(); g.fillText(t, x(f), h - 5); }
    g.strokeStyle = '#ff7a5a'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(28, y(85)); g.lineTo(w - 8, y(85)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#7de8ff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 90; i++) { const f = 20 * 1000 ** (i / 90); i ? g.lineTo(x(f), y(M.umbral(f))) : g.moveTo(x(f), y(M.umbral(f))); } g.stroke();
    g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(x(val.f), y(val.vol), 5, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke();
  } };

  const ray = new THREE.Vector3(), plano = new THREE.Plane(V(0, 0, 1), -.75), pant = new THREE.Vector3();
  const elegirF = r => {
    if (kDes > .6) { if (!r.ray.intersectPlane(plano, ray) || Math.abs(ray.y + 1.88) > .42) return false; const u = lim((ray.x + 2.2) / 5, 0, 1); return Math.round(M.greenwood(1 - u) / 10) * 10; }
    let mejor = .26, uu = -1; for (let i = 0; i <= 80; i++) { espiral(i / 80, pant); const d = r.ray.distanceToPoint(pant); if (d < mejor) { mejor = d; uu = i / 80; } } return uu < 0 ? false : Math.round(M.greenwood(1 - uu) / 10) * 10;
  };

  armarCoclea(0); actualizar();
  return {
    ambiente: 'laboratorio', valores: val, camaras,
    get puntos() { return val.sentido === 'ojo' ? PO : PE; },
    get controles() {
      const s = { id: 'sentido', t: 'o', n: 'Sentido', op: [['ojo', 'Ojo'], ['oído', 'Oído']] };
      return val.sentido === 'ojo' ? [s, { id: 'dist', t: 'r', n: 'Distancia del objeto', min: .1, max: 10, paso: .05, u: 'm' }, { id: 'luz', t: 'r', n: 'Luz del ambiente', min: 0, max: 1, paso: .01, pct: 1 },
        { id: 'defecto', t: 'o', n: 'Defecto de la vista', op: [['ninguno', 'Ninguno'], ['miopía', 'Miopía'], ['hipermetropía', 'Hipermetropía']] }, { id: 'lentes', t: 'o', n: 'Lentes', op: [['sin', 'Sin lentes'], ['divergente', 'Divergente'], ['convergente', 'Convergente']] }]
        : [s, { id: 'f', t: 'r', n: 'Frecuencia', min: 20, max: 20000, paso: 10, u: 'Hz', d: 0 }, { id: 'vol', t: 'r', n: 'Intensidad', min: 0, max: 120, paso: 1, u: 'dB' }];
    },
    poner,
    estado: () => ({ ...val, pupila: M.pupila(val.luz), nitido: res.nitido, potencia: res.potencia, audible: M.audible(val.f, val.vol), danino: M.danino(val.vol), zona: M.zona(val.f) }),
    lecturas() {
      if (val.sentido === 'ojo') return [['Imagen en la retina', res.nitido ? 'Nítida' : res.residuo > 0 ? 'Borrosa: foco detrás' : 'Borrosa: foco delante'], ['Potencia del cristalino', fmt(res.potencia, 1) + ' D'], ['Acomodación', fmt(res.acom, 1) + ' de 10 D'], ['Pupila', fmt(M.pupila(val.luz), 1) + ' mm'], ['Trabajan sobre todo', val.luz < .25 ? 'bastones (poca luz)' : val.luz > .55 ? 'conos (color)' : 'conos y bastones']];
      const a = M.audible(val.f, val.vol), h = M.horasSeguras(val.vol);
      return [['¿Lo oyes?', a ? 'Sí' : 'No: bajo el umbral'], ['Umbral a esta frecuencia', fmt(M.umbral(val.f), 0) + ' dB'], ['Zona de la cóclea', M.zona(val.f) + ' (a ' + fmt((1 - M.lugar(val.f)) * 35, 0) + ' mm de la base)'], ['Riesgo', M.danino(val.vol) ? 'Daño: máx. ' + (h >= 1 ? fmt(h, 1) + ' h/día' : h * 60 >= 1 ? fmt(h * 60, 0) + ' min/día' : 'segundos') : 'Sin riesgo']];
    },
    get grafica() { return val.sentido === 'ojo' ? GO : GE; },
    alIr(c) {
      camAct = c; const s = c === 'retina' || c === 'cristalino' ? 'ojo' : c === 'coclea' || c === 'timpano' ? 'oído' : null;
      if (s && cambiarSentido(s)) { if (!vistos.has(s)) { vistos.add(s); explicar(s); } refrescar(); }
    },
    presionar(r) { if (val.sentido !== 'oído') return false; const f = elegirF(r); if (f === false) return false; arrastra = true; poner('f', lim(f, 20, 20000)); refrescar(); return true; },
    mover(r) { if (!arrastra) return; const f = elegirF(r); if (f !== false) { poner('f', lim(f, 20, 20000)); refrescar(); } },
    soltar() { arrastra = false; },
    sobre: r => val.sentido === 'oído' && elegirF(r) !== false,
    tocar(r) {
      const L = val.sentido === 'ojo' ? PO : PE; let m = .38, id; for (const q of L) { const pp = typeof q.p === 'function' ? q.p() : q.p; const d = r.ray.distanceToPoint(pant.set(...pp)); if (d < m) { m = d; id = q.id; } }
      return id;
    },
    tick(dt, t) {
      reloj = t; motas.userData.u.t.value = t;
      if (!explicado && t > 1.5) { explicado = true; if (!vistos.has(val.sentido)) { vistos.add(val.sentido); explicar(val.sentido); } }
      if (val.sentido === 'ojo') {
        const k = 1 - Math.exp(-dt * 5), a = acomV, r0 = resV, d0 = distV; acomV += (res.acom - acomV) * k; resV += (res.residuo - resV) * k; distV += (val.dist - distV) * k;
        if (sucio || Math.abs(a - acomV) > .003 || Math.abs(r0 - resV) > .003 || Math.abs(d0 - distV) > .003) { actualizar(); sucio = false; }
        for (const r of rayos) { // fotones que avanzan por cada rayo
          let u = (t * .45 + r.i * .11 + r.b * .5) % 1; const q = r.pts; let L = 0; for (let i = 0; i < 4; i++) L += q[i].distanceTo(q[i + 1]); let s = u * L; for (let i = 0; i < 4; i++) { const l = q[i].distanceTo(q[i + 1]); if (s <= l) { r.fot.position.lerpVectors(q[i], q[i + 1], s / l); break; } s -= l; }
        }
        return;
      }
      // oído
      if (tonoPend && t - ultTono > .16) { tonoPend = false; ultTono = t; if (M.audible(val.f, val.vol)) audio.tono?.(val.f, { d: .45, v: .015 + .09 * lim(val.vol / 100, 0, 1), a: .02 }); }
      const amp = lim((val.vol - M.umbral(val.f) * .5) / 100, 0, 1) * (M.audible(val.f, val.vol) ? 1 : .15); ampV += (amp - ampV) * (1 - Math.exp(-dt * 6));
      // la cóclea se desenrolla al acercarse a ella
      const meta = camAct === 'coclea' ? 1 : 0, k0 = kDes; kDes = lim(kDes + (meta - kDes > 0 ? 1 : -1) * dt * (esc.quieto ? 99 : .55), 0, 1); if (Math.abs(meta - kDes) < .01) kDes = meta;
      if (kDes !== kAct && (kDes !== k0 || kAct < 0)) armarCoclea(kDes);
      // animación visual de la frecuencia: ralentizada (1 a 4 Hz) para que se vea
      const vis = 1 + 3 * Math.log10(val.f / 20) / 3, esp = mez(1.5, .34, Math.log10(val.f / 20) / 3); fase += dt * vis * (esc.quieto ? .3 : 1);
      const kk = Math.PI * 2 / esp, w = Math.PI * 2 * fase, A = Math.min(.15, esp * .16) * ampV;
      part.forEach((q, i) => { const e = kk * q.x - w, x = q.x + Math.sin(e) * A * 1.4; m4.makeTranslation(x, q.y, q.z); const s = .65 + .7 * Math.max(0, -Math.cos(e)) * ampV; s4.setScalar(s); m4.scale(s4); aire.setMatrixAt(i, m4); }); aire.instanceMatrix.needsUpdate = true;
      ondas.forEach((o, i) => { const u = ((i + (fase % 1)) / 7), x = -5.9 + u * 2.6; o.position.set(x - 1.15, .05, .3); o.scale.setScalar(1.15); o.material.opacity = ampV * .55 * Math.sin(u * Math.PI); });
      const vib = Math.sin(w * 1) * ampV;
      memT.position.x = vib * .045; memT.scale.x = 1 + vib * .35;
      malleo.rotation.z = -vib * .11; yunque.rotation.z = -vib * .085; estribo.position.x = .52 + vib * .055;
      uC.uX.value = M.lugar(val.f); uC.uA.value = .18 + ampV * .82; uC.uT.value = esc.quieto ? 0 : t * (.4 + vis * .2); uC.uPel.value.copy(M.danino(val.vol) ? rojo : cian); marca.material.color.copy(uC.uPel.value).multiplyScalar(1.5); halo.material.color.copy(uC.uPel.value);
      const uz = 1 - M.lugar(val.f); centro(uz, kDes, pa); centro(Math.min(1, uz + .005), kDes, tg).sub(centro(Math.max(0, uz - .005), kDes, nr)).normalize();
      marca.position.copy(pa); marca.scale.setScalar(radio(uz) * 1.25); marca.quaternion.setFromUnitVectors(EZ, tg); halo.position.copy(pa).z += .25; halo.scale.setScalar(.55 + ampV * .5); halo.material.opacity = .14 + ampV * .16;
      sZ.position.copy(pa); sZ.position.y += kDes > .5 ? .5 : .34; sZ.position.z += .4;
      if (sZ.userData.f !== val.f) { sZ.userData.f = val.f; const { g } = etZ.userData; g.clearRect(0, 0, 384, 96); g.font = '800 52px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.85)'; const s = fmt(val.f, 0) + ' Hz'; g.strokeText(s, 192, 50); g.fillStyle = '#eaffff'; g.fillText(s, 192, 50); etZ.needsUpdate = true; }
      centro(0, kDes, tapaB.position); centro(1, kDes, tapaA.position);
      extremos.forEach((s, i) => { s.visible = kDes > .95; centro(s.userData.u, kDes, s.position); s.position.y -= .34; s.position.z += .1; });
      etOido[2].visible = kDes < .3;
      pelos.visible = kDes > .9; if (pelos.visible) {
        const x0 = M.lugar(val.f);
        for (let i = 0; i < 360; i++) { const c = Math.floor(i / 3), f3 = i % 3, u = .005 + c / 120 * .99, d = (u - (1 - x0)) / .035, g = Math.exp(-d * d); centro(u, kDes, pa); e4.set(0, 0, Math.sin(uC.uT.value * 14 - u * 90) * g * ampV * .7); q4.setFromEuler(e4); s4.set(1, .7 + g * ampV * .8, 1); m4.compose(pa.set(pa.x, pa.y + radio(u) * .92, pa.z + (f3 - 1) * .06), q4, s4); pelos.setMatrixAt(i, m4); colP.copy(blanco).lerp(uC.uPel.value, g * Math.min(1, ampV * 2)); pelos.setColorAt(i, colP); }
        pelos.instanceMatrix.needsUpdate = true; pelos.instanceColor.needsUpdate = true;
      }
    }
  };
}
