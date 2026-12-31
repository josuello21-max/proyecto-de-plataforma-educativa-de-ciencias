// Aparato urinario: riñón en corte con uréteres y vejiga y, muy ampliada, una nefrona que filtra y recupera.
import { azar, ruido, fbm, matriz, lim, mez, fmt, suave, organico, unir, instancias, lienzo, rotulo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { PAR, diario, crearRinon, pasoRinon, vaciar } from '../modelos/rinon.js';

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(29), Y = V(0, 1, 0);
  escena.background = C(0x0a0d18); escena.add(fondo(0x070a14, 0x2a2450, 0x123848, .9));
  escena.environment = esc.entorno({ arriba: 0xb8c8e0, abajo: 0x30141a, luces: [[5, 7, 9, 6, 5, 0xfff1e6, 15], [-9, 3, 3, 3, 8, 0x8ab8ff, 7], [8, -4, -5, 6, 3, 0xff8a6a, 6]], fuerza: .5 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0e0, 2.4); L.position.set(-4, 6, 10); L.target.position.set(1, -1, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -6, right: 9, top: 7, bottom: -7, near: 2, far: 30 }); L.shadow.bias = -.0008; L.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x6ab4ff, 1.7); contra.position.set(6, 3, -6); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xd0dcff, 0x3a1a18, .4));
  esc.bloom.strength = .3; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .65; esc.dof.uniforms.uAp.value = .18;

  const sis = new THREE.Group(), nef = new THREE.Group(); nef.position.set(40, 0, 0); escena.add(sis, nef);
  const uT = { value: 0 }, curva = p => new THREE.CatmullRomCurve3(p.map(q => q.isVector3 ? q : V(...q)), false, 'centripetal');
  const tubo = (grupo, pts, r, mat, seg = 60, lados = 12, id) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curva(pts), seg, r, lados), mat); if (id) m.userData.id = id; grupo.add(m); return m; };

  // ——— Riñón: contorno en forma de frijol y mapa del corte ———
  const borde = th => { const t = Math.atan2(Math.sin(th), Math.cos(th)); return 1 / Math.hypot(Math.cos(t) / 2.12, Math.sin(t) / 3.05) * (1 - .37 * Math.exp(-((t / .46) ** 2))) * (1 + .025 * Math.sin(t * 2 + 1)); };
  const SX = .3, P = [.82, -.08];
  const rho = (x, y) => Math.hypot(x, y) / borde(Math.atan2(y, x));
  const PIR = [66, 103, 141, 180, 219, 257, 294].map(g => {
    const a = g * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a); let D = .5; while (rho(SX + ux * D, uy * D) < 1 && D < 5) D += .02;
    const base = D * .75, apex = Math.max(.72, D * .36); return { a, ux, uy, D, base, apex, w: base * .31, cx: SX + ux * (apex - .05), cy: uy * (apex - .05) };
  });
  const dSeg = (x, y, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, h = lim(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - ax - vx * h, y - ay - vy * h); };
  /** Color (0–255) y relieve del corte en el punto (x, y). */
  function corte(x, y) {
    const rh = rho(x, y), gr = fbm(x * 7, y * 7, 1, 3), fino = ruido(x * 26, y * 26, 2);
    let c, h = 0;
    // corteza granulada, con puntitos (glomérulos)
    const punto = suave(.55, .75, ruido(x * 17, y * 17, 5));
    c = [176 + gr * 50 - punto * 62, 82 + gr * 30 - punto * 40, 64 + gr * 24 - punto * 30]; h = fino * .008 + punto * .006;
    // pirámides medulares estriadas
    let dp = 9, pi = null, t = 0, n = 0; for (const p of PIR) { const rx = x - SX, ry = y, tt = rx * p.ux + ry * p.uy, nn = -rx * p.uy + ry * p.ux, k = lim((tt - p.apex) / (p.base - p.apex), 0, 1), hw = mez(.085, p.w, k), d = Math.max(p.apex - tt, tt - (p.base - .18 * (nn / p.w) ** 2), Math.abs(nn) - hw); if (d < dp) { dp = d; pi = p; t = tt; n = nn / hw; } }
    const est = Math.sin(n * 21 + ruido(t * 3, n * 4) * 2.5), rayo = Math.sin(Math.atan2(y, x - SX) * 150 + gr * 6);
    const fr = suave(.22, 0, dp) * (1 - suave(-.02, .03, -dp)); if (dp > 0 && dp < .24) { const k = suave(.24, 0, dp) * suave(.1, .9, rayo) * .55; c = c.map((v, i) => mez(v, [128, 46, 46][i], k)); }
    const enP = suave(.025, -.025, dp);
    if (enP > 0) { const k = lim((t - pi.apex) / (pi.base - pi.apex), 0, 1), m = [mez(196, 130, k) + est * 24 + gr * 22, mez(112, 40, k) + est * 15 + gr * 12, mez(104, 46, k) + est * 12 + gr * 10]; c = c.map((v, i) => mez(v, m[i], enP)); h = mez(h, .1 * suave(0, -.14, dp) + est * .006, enP); }
    // seno renal: grasa, cálices y pelvis
    const dS = Math.hypot(x - SX, y), ang = Math.atan2(y, x - SX);
    let lim0 = .95; for (const p of PIR) { let da = Math.abs(Math.atan2(Math.sin(ang - p.a), Math.cos(ang - p.a))); if (da < .5) lim0 = Math.min(lim0, mez(p.apex + .06, p.apex + .4, da / .5)); }
    const grasa = suave(.05, -.05, dS - lim0 - .06 * gr) * (1 - enP * suave(0, .06, t - (pi?.apex ?? 0) - .04)) * (rh < .93 ? 1 : 0);
    const hil = suave(.04, -.04, Math.max(.3 - x, Math.abs(y) - .75 + x * .12, x - 1.55));
    const g = Math.max(grasa, hil);
    if (g > 0) { const b = ruido(x * 9, y * 9, 4), m = [228 + b * 24, 184 + b * 30, 96 + b * 22]; c = c.map((v, i) => mez(v, m[i], g)); h = mez(h, .035 + b * .03, g); }
    let dc = dSeg(x, y, P[0], P[1], 1.42, -.78) - mez(.3, .15, lim((x - P[0]) / .6, 0, 1)); dc = Math.min(dc, Math.hypot((x - P[0]) / .7, (y - P[1]) / 1.0) * .7 - .26);
    for (const p of PIR) { dc = Math.min(dc, dSeg(x, y, P[0], P[1], p.cx, p.cy) - .12, Math.hypot(x - p.cx, y - p.cy) - .23); }
    const copa = suave(.015, -.015, dc) * (1 - suave(.01, -.01, dp));
    if (copa > 0) { const hondo = suave(0, -.14, dc), m = [mez(250, 226, hondo), mez(226, 176, hondo), mez(176, 108, hondo)]; c = c.map((v, i) => mez(v, m[i] + gr * 14, copa)); h = mez(h, .09 - .2 * hondo, copa); }
    // cápsula
    const cap = suave(.955, .975, rh); c = c.map((v, i) => mez(v, [226, 176, 160][i] + gr * 20, cap));
    h -= .2 * Math.pow(suave(.86, 1, rh), 2);
    return { c, h };
  }
  const X0 = -2.3, X1 = 2.3, Y0 = -3.25, Y1 = 3.25;
  const mapa = lienzo(720, 1020, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = mez(X0, X1, (i + .5) / w), y = mez(Y1, Y0, (j + .5) / h), k = (j * w + i) * 4; if (rho(x, y) > 1.04) continue; const { c } = corte(x, y); img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  function disco(NR, NT, fz, atras) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NT; j++) { const r = i / NR, th = j / NT * 6.28318, rr = borde(th) * r, x = Math.cos(th) * rr, y = Math.sin(th) * rr; pos.push(x, y, fz(x, y, r)); uv.push((x - X0) / (X1 - X0), (y - Y0) / (Y1 - Y0)); }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; atras ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const caraM = new THREE.MeshPhysicalMaterial({ map: mapa, roughness: .46, clearcoat: .55, clearcoatRoughness: .3, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: .09, envMapIntensity: .7 });
  const cara = new THREE.Mesh(disco(150, 360, (x, y) => corte(x, y).h, false), caraM); cara.receiveShadow = cara.castShadow = true; cara.userData.id = 'rinon'; sis.add(cara);
  const capsulaM = organico(0x8a2f28, { borde: 0xffa890, fb: .4, rug: .3, capa: .9, relieve: .025, escala: 5 });
  const domo = disco(60, 200, (x, y, r) => -.2 - 1.35 * Math.sqrt(Math.max(0, 1 - r * r)) + ruido(x * 2, y * 2) * .04 * (1 - r), true);
  const dorso = new THREE.Mesh(domo, capsulaM); dorso.userData.id = 'rinon'; sis.add(dorso);
  { const pts = []; for (let i = 0; i <= 200; i++) { const th = .0 + i / 200 * 6.28318, r = borde(th) * .998; pts.push(V(Math.cos(th) * r, Math.sin(th) * r, -.2)); } sis.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, .065, 10, true), organico(0xd8a094, { borde: 0xffe8d8, fb: .4 }))); }
  // glándula suprarrenal
  const supraM = organico(0xb8823a, { borde: 0xffd890, fb: .35, rug: .55, capa: .25, relieve: .03, escala: 11 });
  const supraG = new THREE.SphereGeometry(1, 48, 32); { const p = supraG.attributes.position, a = V(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const k = 1 + fbm(a.x * 2.2, a.y * 2.2, a.z * 2.2, 3) * .14; p.setXYZ(i, a.x * k * (.9 - .42 * a.y), (a.y - .2 * a.x * a.x) * k * .42, a.z * k * .3); } supraG.computeVertexNormals(); }
  const supra = new THREE.Mesh(supraG, supraM); supra.position.set(.45, 3.2, -.5); supra.rotation.z = -.38; sis.add(supra);

  // vasos grandes y del riñón
  const art = organico(0xd8262c, { borde: 0xff9a90, fb: .45, brillo: .1 }), ven = organico(0x3656c8, { borde: 0xa0c0ff, fb: .45, brillo: .1 });
  const artG = organico(0x8c2228, { borde: 0xe87870, fb: .4 }), venG = organico(0x2a3c86, { borde: 0x80a0e8, fb: .4 });
  tubo(sis, [[4.3, 4.3, -2.0], [4.25, 1.0, -1.3], [4.2, -1.8, -1.2], [4.2, -2.5, -1.2]], .26, artG, 60, 20);
  for (const x of [-1, 1]) tubo(sis, [[4.2, -2.4, -1.2], [4.2 + x * .45, -3.3, -1.5], [4.2 + x * 1.3, -6.9, -1.9]], .15, artG, 30, 14);
  tubo(sis, [[3.35, 4.3, -2.2], [3.3, .6, -1.4], [3.4, -2.3, -1.45], [3.45, -2.9, -1.5]], .3, venG, 60, 20);
  for (const x of [-1, 1]) tubo(sis, [[3.45, -2.75, -1.5], [3.65 + x * .6, -3.7, -1.8], [3.85 + x * 1.55, -6.9, -2.1]], .18, venG, 30, 14);
  tubo(sis, [[4.25, .55, -1.25], [3.3, .5, -.65], [2.3, .42, -.2], [1.35, .36, .05], [.9, .46, .13]], .13, art, 50, 14);
  tubo(sis, [[3.3, -.05, -1.35], [2.6, .02, -.75], [1.9, .14, -.35], [1.25, .02, .02], [.95, .14, .1]], .17, ven, 50, 14);
  const rutasSangre = [];
  { const hA = [.95, .45, .15], entre = [84, 122, 160, 200, 238, 276];
    for (const g of entre) {
      const a = g * Math.PI / 180, en = (d, off = 0, z = .13) => V(SX + Math.cos(a + off) * d, Math.sin(a + off) * d, z);
      let D = .5; while (rho(SX + Math.cos(a) * D, Math.sin(a) * D) < 1) D += .02;
      const a1 = [V(...hA), en(.62, 0, .2), en(D * .52), en(D * .72)]; tubo(sis, a1, .028, art, 40, 8); tubo(sis, [V(1.0, .14, .1), en(.6, .075, .15), en(D * .52, .045, .11), en(D * .7, .045, .11)], .032, ven, 40, 8);
      for (const s of [-1, 1]) { const arco = [en(D * .72), en(D * .755, s * .13), en(D * .735, s * .27)]; tubo(sis, arco, .016, art, 20, 6); for (const k of [.5, 1]) tubo(sis, [arco[k * 2], en(D * .84, s * .27 * k + .02, .09), en(D * .9, s * .27 * k, .03)], .008, art, 10, 5); }
      rutasSangre.push(curva([V(4.25, .55, -1.25), V(2.3, .42, -.15), ...a1, en(D * .88, .03, .07)]));
    } }
  // uréter con peristaltismo
  const uret = curva([[1.35, -.72, .02], [1.78, -1.5, .0], [2.15, -2.8, -.1], [2.5, -3.9, -.15], [2.95, -4.35, -.1], [3.25, -4.55, 0]]);
  const uOnda = { value: 1 };
  const ureterM = organico(0xe8b48a, { borde: 0xffe8c8, fb: .55, opaco: .55, rug: .3 });
  { const base = ureterM.onBeforeCompile; ureterM.onBeforeCompile = s => { base(s); s.uniforms.uT = uT; s.uniforms.uO = uOnda; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uO;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*pow(max(sin(uv.x*17.-uT*2.6*uO),0.),8.)*.07;'); }; ureterM.customProgramCacheKey = () => 'ureter'; }
  const ureter = new THREE.Mesh(new THREE.TubeGeometry(uret, 120, .14, 16), ureterM); ureter.userData.id = 'ureter'; ureter.renderOrder = 3; sis.add(ureter);
  const embudo = tubo(sis, [[1.02, -.3, .02], [1.2, -.52, .04], [1.4, -.82, .02]], .17, organico(0xf0d2a0, { borde: 0xfff0d0, fb: .4, opaco: .65 }), 20, 16, 'ureter'); embudo.renderOrder = 3;
  // riñón izquierdo (entero, al fondo) y su uréter
  const otro = new THREE.Group(); otro.position.set(7.7, .5, -1.4); otro.scale.set(-.95, .95, .95); sis.add(otro);
  const otroM = organico(0x6e2622, { borde: 0xd88878, fb: .45, rug: .35, lado: THREE.DoubleSide, relieve: .03, escala: 4 });
  otro.add(new THREE.Mesh(domo, otroM)); { const f = new THREE.Mesh(domo, otroM); f.scale.z = -.55; f.position.z = -.31; otro.add(f); }
  const sup2 = new THREE.Mesh(supraG, supraM); sup2.position.set(.45, 3.2, -.5); sup2.rotation.z = -.38; otro.add(sup2);
  tubo(sis, [[6.4, -.2, -1.5], [5.95, -1.7, -1.2], [5.55, -3.3, -.7], [4.9, -4.3, -.3], [4.4, -4.55, -.1]], .12, ureterM, 80, 12);
  tubo(sis, [[4.25, .6, -1.25], [5.3, .8, -1.4], [6.5, .7, -1.5]], .12, art, 24, 12); tubo(sis, [[3.3, .1, -1.4], [4.8, .2, -1.9], [6.5, .25, -1.65]], .15, ven, 30, 12);

  // ——— Vejiga: pared muscular translúcida y orina que sube ———
  const VC = V(3.82, -4.9, 0), vejiga = new THREE.Group(); vejiga.position.copy(VC); sis.add(vejiga);
  const perfil = [[.02, -1.12], [.16, -1.08], [.3, -.95], [.72, -.72], [1.02, -.3], [1.08, .1], [.95, .48], [.66, .74], [.3, .88], [.02, .91]];
  const perfilC = new THREE.SplineCurve(perfil.map(p => new THREE.Vector2(...p))).getPoints(60).map(p => new THREE.Vector2(Math.max(.001, p.x), p.y));
  const pared = new THREE.Mesh(new THREE.LatheGeometry(perfilC, 56), organico(0xd87a78, { borde: 0xffd0c0, fb: .7, opaco: .26, rug: .25, capa: 1, lado: THREE.DoubleSide, relieve: .05, escala: 4 })); pared.renderOrder = 5; pared.userData.id = 'vejiga'; vejiga.add(pared);
  const uNivel = { value: -1 }, orinaM = new THREE.MeshPhysicalMaterial({ color: 0xf0d040, emissive: 0xf0d040, emissiveIntensity: .28, roughness: .15, transparent: true, opacity: .8, clearcoat: 1, side: THREE.DoubleSide });
  orinaM.onBeforeCompile = s => { s.uniforms.uN = uNivel; s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;uniform float uN,uT;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vL.y>uN+sin(vL.x*5.+uT*2.)*.018+sin(vL.z*6.-uT*1.6)*.015)discard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(!gl_FrontFacing){totalEmissiveRadiance*=2.2;diffuseColor.a=.92;}'); };
  const liquido = new THREE.Mesh(new THREE.LatheGeometry(perfilC.map(p => new THREE.Vector2(p.x * .94, p.y * .94)), 56), orinaM); liquido.renderOrder = 4; vejiga.add(liquido);
  tubo(sis, [[VC.x, VC.y - 1.05, 0], [VC.x, VC.y - 1.5, .02], [VC.x + .05, VC.y - 2.05, 0]], .13, organico(0xd88a80, { borde: 0xffd8c8, fb: .5, opaco: .65 }), 20, 14);

  // ——— Partículas: orina que baja y sangre que llega ———
  const gota = new THREE.IcosahedronGeometry(1, 1);
  const NG = 190, gotasM = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .95, depthWrite: false });
  const gotas = new THREE.InstancedMesh(gota, gotasM, NG); gotas.frustumCulled = false; gotas.renderOrder = 7; sis.add(gotas);
  const rutasOrina = PIR.map(p => curva([V(p.cx + p.ux * .1, p.cy + p.uy * .1, .14), V(p.cx, p.cy, .14), V(mez(p.cx, P[0], .6), mez(p.cy, P[1], .6), .14), V(P[0], P[1], .15), V(1.12, -.42, .17), ...[0, .12, .3, .5, .72, .88, 1].map(u => uret.getPointAt(u).add(V(0, 0, .02)))])).map(c => c.getSpacedPoints(120));
  const gp = Array.from({ length: NG }, (_, i) => ({ r: i % 7, u: R(), v: .8 + R() * .4, x: R() - .5, y: R() - .5 }));
  const NS = 110, sangre = new THREE.InstancedMesh(gota, new THREE.MeshBasicMaterial({ color: C(0xff6a50).multiplyScalar(1.25), toneMapped: false }), NS); sangre.frustumCulled = false; sis.add(sangre);
  const rs = rutasSangre.map(c => c.getSpacedPoints(100)), sp = Array.from({ length: NS }, (_, i) => ({ r: i % rs.length, u: R(), v: .7 + R() * .6, x: R() - .5, y: R() - .5 }));
  const chorro = new THREE.InstancedMesh(gota, gotasM, 60); chorro.frustumCulled = false; chorro.renderOrder = 7; sis.add(chorro);
  const enRuta = (r, u, out) => { const k = lim(u, 0, .9999) * (r.length - 1), i = Math.floor(k); return out.lerpVectors(r[i], r[i + 1], k - i); };
  // una nefrona diminuta dibujada sobre una pirámide, para situarla
  const marca = tubo(sis, [[-1.62, 1.22, .2], [-1.46, 1.34, .2], [-1.38, 1.18, .2], [-1.24, 1.2, .2], [-.86, .84, .2], [-.66, .66, .2], [-.6, .72, .2], [-.8, .94, .2], [-1.16, 1.34, .2], [-1.06, 1.46, .2], [-1.2, 1.56, .2], [-.98, 1.5, .2], [-.56, .98, .2], [-.34, .62, .2]], .018, new THREE.MeshBasicMaterial({ color: C(0xfff0b0).multiplyScalar(1.3), toneMapped: false }), 160, 6, 'tubulo');
  const marcaG = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), new THREE.MeshBasicMaterial({ color: C(0xff8a70).multiplyScalar(1.5), toneMapped: false })); marcaG.position.set(-1.66, 1.2, .2); marcaG.userData.id = 'glomerulo'; sis.add(marcaG);
  const motas = polvo(160, [20, 12, 6], 0xffd8c0, .025, .3); motas.position.set(2, -7, -1); sis.add(motas);

  // ——— Nefrona ampliada ———
  const telon = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), new THREE.ShaderMaterial({ uniforms: {}, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float m=smoothstep(.5,-.3,p.y+n(p.xy*.8)*.5);float g=n(p.xy*1.7)*.6+n(p.xy*5.)*.4;vec3 c=mix(vec3(.105,.040,.040),vec3(.050,.022,.052),m)*(.6+g*.8);
      c+=vec3(.05,.02,.06)*smoothstep(0.,-6.,p.y)*m;c*=1.-.25*m*smoothstep(.55,1.,sin(p.x*9.+n(p.xy*.6)*5.)*.5+.5);c+=vec3(.09,.05,.04)*exp(-pow((p.y-.25)*5.,2.))*.7;
      float a=1.-smoothstep(6.,11.,length(p.xy*vec2(.75,1.)));gl_FragColor=vec4(c,a);}` }));
  telon.position.set(0, 0, -2.2); telon.renderOrder = -5; nef.add(telon);
  for (const [t, y] of [['corteza', 1.05], ['médula', -.55]]) { const s = rotulo(t, { color: '#ffd8c8', tam: .55 }); s.position.set(-4.4, y, -1.5); s.material.opacity = .75; nef.add(s); }
  const GL = V(-3.1, 2.55, 0);
  // ovillo capilar
  const ovilloM = organico(0xd8303a, { borde: 0xffa8a0, fb: .55, brillo: .08, rug: .3 });
  const lazos = [], rutasOv = [];
  for (let k = 0; k < 7; k++) {
    const ent = V(-.72, .5, 0), sal = V(-.74, .08, .02), pts = [ent];
    for (let j = 0; j < 5; j++) { const a = (k * 2.4 + j * 1.25), b = -1 + 2 * ((k * .37 + j * .29) % 1); pts.push(V(Math.cos(a) * .52 * Math.sqrt(1 - b * b * .6) + .1, b * .6, Math.sin(a) * .5 * Math.sqrt(1 - b * b * .6))); }
    pts.push(sal); const c = curva(pts.map(p => p.add(GL))); rutasOv.push(c.getSpacedPoints(80)); lazos.push({ geo: new THREE.TubeGeometry(c, 70, .085, 9) });
  }
  const ovillo = new THREE.Mesh(unir(lazos), ovilloM); ovillo.material.vertexColors = false; ovillo.userData.id = 'glomerulo'; ovillo.castShadow = true; nef.add(ovillo);
  // cápsula de Bowman abierta
  const bow = organico(0xa8765c, { borde: 0xffe0c0, fb: .35, rug: .35, lado: THREE.DoubleSide, relieve: .02, escala: 7 });
  const capsB = new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 40, Math.PI * .93, Math.PI * 1.14), bow); capsB.position.copy(GL); capsB.userData.id = 'glomerulo'; nef.add(capsB);
  const frenteB = new THREE.Mesh(new THREE.SphereGeometry(1.12, 48, 32, Math.PI * .07, Math.PI * .86), organico(0xf0c8a0, { borde: 0xfff0d8, fb: .45, opaco: .05 })); frenteB.position.copy(GL); frenteB.renderOrder = 6; nef.add(frenteB);
  tubo(nef, [[-6.6, 4.4, -.4], [-5.2, 3.75, -.1], [-4.3, 3.2, 0], [GL.x - .72, GL.y + .5, 0]], .21, art, 50, 16, 'glomerulo');
  tubo(nef, [[GL.x - .74, GL.y + .08, .02], [-4.35, 2.45, .05], [-5.1, 1.9, -.2], [-4.4, 1.3, -.7], [-2.6, 1.0, -.9]], .13, art, 60, 12, 'glomerulo');
  // túbulo: proximal, asa de Henle, distal y colector
  const TR = [
    { n: 'proximal', r: .27, col: 0xf2b8a0, p: [[-2.02, 2.45, 0], [-1.55, 2.25, .1], [-1.25, 2.9, .2], [-.75, 2.75, -.1], [-.95, 2.0, .25], [-.45, 1.65, .1], [-.05, 2.35, -.15], [.3, 1.85, .2], [-.15, 1.15, .15], [-.95, 1.35, -.1], [-1.15, .85, .15], [-.55, .55, .05]] },
    { n: 'descendente', r: .13, col: 0x9fd0f0, p: [[-.55, .55, .05], [-.42, .1, 0], [-.42, -1.6, 0], [-.4, -3.2, 0], [-.22, -3.85, 0], [.12, -4.05, 0]] },
    { n: 'ascendente', r: .23, col: 0xf0c878, p: [[.12, -4.05, 0], [.5, -3.82, 0], [.62, -3.0, 0], [.64, -1.4, 0], [.66, .2, 0], [.72, .9, .05]] },
    { n: 'distal', r: .23, col: 0xe8a8c0, p: [[.72, .9, .05], [.65, 1.55, .15], [1.25, 1.75, -.1], [1.1, 2.4, .2], [.75, 2.85, -.1], [1.35, 3.3, .1], [1.75, 2.65, .25], [2.25, 3.1, -.05], [2.75, 2.75, .05], [2.95, 2.2, 0]] },
    { n: 'colector', r: .36, col: 0xc8b8f0, p: [[2.95, 2.2, 0], [3.2, 1.6, 0], [3.25, .2, 0], [3.25, -2.0, 0], [3.28, -4.0, 0], [3.3, -5.1, 0]] }];
  const todos = [];
  for (const t of TR) {
    t.c = curva(t.p); t.len = t.c.getLength();
    const m = organico(t.col, { borde: 0xffffff, fb: .5, opaco: .3, rug: .22, capa: 1, relieve: t.n === 'descendente' ? 0 : .012, escala: 9 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(t.c, Math.round(t.len * 22), t.r, 20), m); mesh.userData.id = 'tubulo'; mesh.renderOrder = 4; nef.add(mesh); todos.push(mesh);
    const pts = t.c.getSpacedPoints(Math.round(t.len * 10)); for (const p of pts) t.pts ? t.pts.push(p) : t.pts = [p];
  }
  const camino = TR.flatMap(t => t.c.getSpacedPoints(Math.round(t.len * 16)));
  const largoT = TR.reduce((a, t) => a + t.len, 0), marcas = []; { let ac = 0; for (const t of TR) { marcas.push([ac / largoT, (ac + t.len) / largoT, t.r]); ac += t.len; } }
  // capilares peritubulares: recuperan lo que vuelve a la sangre
  const capP = (pts, r = .085) => { const c = curva(pts), g = new THREE.TubeGeometry(c, 90, r, 8), n = g.attributes.position.count, col = new Float32Array(n * 3), a = C(0xd83038), b = C(0x3c50c0), k = C(0); for (let i = 0; i < n; i++) k.copy(a).lerp(b, suave(.25, .75, Math.floor(i / 9) / 90)).toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, capM); nef.add(m); return c.getSpacedPoints(120); };
  const capM = organico(0xffffff, { vc: true, borde: 0xffd0d8, fb: .4, rug: .3 });
  const rutasCap = [
    capP([[-2.6, 1.0, -.9], [-1.6, 1.8, -.75], [-.8, 2.45, -.7], [.0, 1.55, -.65], [-.7, .8, -.6], [.05, .2, -.55], [.05, -1.8, -.5], [.1, -3.4, -.5], [1.1, -3.3, -.55], [1.15, -1.2, -.55], [1.3, .7, -.7], [2.0, 1.2, -.9], [4.2, 1.0, -1.1], [6.4, 1.4, -1.3]]),
    capP([[-2.6, 1.0, -.9], [-1.0, .7, -.75], [.0, 1.3, -.65], [1.0, 1.95, -.65], [1.6, 3.0, -.65], [2.5, 2.5, -.6], [2.62, 1.2, -.5], [2.6, -1.5, -.5], [2.65, -3.4, -.5], [3.9, -3.2, -.6], [3.9, -.2, -.7], [4.4, 1.0, -1.1], [6.4, 1.4, -1.3]], .075)];
  // sustancias: agua, glucosa, sal, urea y proteína
  const SUST = [
    { n: 'agua', k: 150, r: .085, col: 0x50b8ff, geo: new THREE.SphereGeometry(1, 12, 10) },
    { n: 'glucosa', k: 34, r: .115, col: 0xffd030, geo: new THREE.CylinderGeometry(1, 1, .7, 6).rotateX(Math.PI / 2) },
    { n: 'sal', k: 60, r: .078, col: 0xf4f4ff, geo: new THREE.BoxGeometry(1.4, 1.4, 1.4) },
    { n: 'urea', k: 46, r: .092, col: 0x60e870, geo: new THREE.OctahedronGeometry(1.2) },
    { n: 'proteina', k: 18, r: .17, col: 0xb060e8, geo: (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, a = V(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const k = 1 + fbm(a.x * 3, a.y * 3, a.z * 3, 3) * .8; p.setXYZ(i, a.x * k, a.y * k, a.z * k); } g.computeVertexNormals(); return g; })() }];
  for (const s of SUST) {
    const c = C(s.col); s.m = new THREE.InstancedMesh(s.geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .7, roughness: .3 }), s.k); s.m.frustumCulled = false; nef.add(s.m);
    s.l = Array.from({ length: s.k }, (_, i) => ({ u: (i + R()) / s.k, v: .85 + R() * .3, f: R(), q: R(), x: R() - .5, y: R() - .5, z: R() - .5, o: Math.floor(R() * 7), c: R() < .5 ? 0 : 1 }));
  }
  // rojos dentro del ovillo (no se filtran)
  const rbcG = new THREE.SphereGeometry(.09, 16, 12).scale(1, .45, 1), rbc = new THREE.InstancedMesh(rbcG, new THREE.MeshStandardMaterial({ color: 0xff3828, emissive: 0x801008, roughness: .3 }), 24); rbc.frustumCulled = false; nef.add(rbc);
  const orinaPapila = new THREE.InstancedMesh(gota, gotasM, 36); orinaPapila.frustumCulled = false; nef.add(orinaPapila);
  const motasN = polvo(160, [14, 10, 4], 0xffd0c0, .025, .3); motasN.position.y = -5; nef.add(motasN);

  // ——— Estado ———
  const val = { agua: 1.5, sal: 8, calor: 0 };
  const s = crearRinon(); let d = diario(val.agua, val.sal, val.calor), enCamara = 'inicio', dicho = false, avisoLleno = false, avisoSeco = false, vis = { vej: s.vejiga, orina: d.orina, adh: d.adh }, tVac = 9, volVac = 0;
  const colorOr = C(), claro = C(0xf4f2c0), medio = C(0xf0cc30), oscuro = C(0xb06a08);
  const tono = c => c < 450 ? colorOr.copy(claro).lerp(medio, suave(120, 450, c)) : colorOr.copy(medio).lerp(oscuro, suave(450, 1050, c));
  function cambiar() {
    d = diario(val.agua, val.sal, val.calor);
    if (d.balance < -.3 && !avisoSeco) { avisoSeco = true; avisar('Sales perdiendo más agua de la que entra: el riñón ahorra todo lo que puede, pero tienes que beber.', 6); }
    if (d.balance >= 0) avisoSeco = false;
  }

  const P_S = [{ id: 'rinon', n: 'Riñón', p: [-1.6, -2.3, .4], cam: 'rinon' }, { id: 'glomerulo', n: 'Glomérulo', p: [-1.72, 1.26, .35], cam: 'glomerulo' }, { id: 'tubulo', n: 'Nefrona', p: [-.55, .72, .35], cam: 'nefrona' }, { id: 'ureter', n: 'Uréter', p: [2.35, -2.75, .2], cam: 'vejiga' }, { id: 'vejiga', n: 'Vejiga', p: [4.75, -4.6, .7], cam: 'vejiga' }];
  const P_N = [{ id: 'glomerulo', n: 'Glomérulo', p: [36.9, 3.95, .3], cam: 'glomerulo' }, { id: 'tubulo', n: 'Túbulo', p: [40.64, -2.3, .4], cam: 'nefrona' }, { id: 'rinon', n: 'Volver al riñón', p: [43.3, -4.8, .5], cam: 'rinon' }];
  const P_G = [{ id: 'glomerulo', n: 'Glomérulo', p: [36.9, 3.85, .4], cam: 'glomerulo' }, { id: 'tubulo', n: 'Ver toda la nefrona', p: [38.4, 2.1, .5], cam: 'nefrona' }];

  const a = V(), b = V(), c3 = V(), M = matriz(), q = new THREE.Quaternion(), eu = new THREE.Euler(), es3 = V(), col = C();
  const radioEn = u => { for (const [a0, a1, r] of marcas) if (u <= a1) return r; return .3; };
  const U = i => marcas[i];

  return {
    ambiente: 'fluido', valores: val,
    camaras: {
      inicio: { pos: [1.9, -.4, 15], mira: [1.55, -1.3, 0], fov: 38, ampMax: 2.2 }, rinon: { pos: [-.6, .35, 10.6], mira: [.3, -.05, 0], fov: 38 }, vejiga: { pos: [4.7, -3.9, 8.0], mira: [3.3, -4.3, 0], fov: 38 },
      nefrona: { pos: [39.6, .1, 13.6], mira: [39.5, -.35, 0], fov: 40, ampMax: 2.1 }, glomerulo: { pos: [37.5, 2.8, 5.6], mira: [37.0, 2.45, 0], fov: 40 }
    },
    get puntos() { return enCamara === 'nefrona' ? P_N : enCamara === 'glomerulo' ? P_G : P_S; },
    controles: [
      { id: 'agua', t: 'r', n: 'Agua que bebes', min: 0, max: 4, paso: .1, u: 'L/día', d: 1 }, { id: 'sal', t: 'r', n: 'Sal en la comida', min: 0, max: 15, paso: .5, u: 'g/día', d: 1 },
      { id: 'calor', t: 'r', n: 'Calor (cuánto sudas)', min: 0, max: 1, paso: .05, pct: true }, { id: 'vaciar', t: 'b', n: 'Vaciar la vejiga', pri: 1 }],
    poner(k, v) {
      if (k === 'vaciar') {
        const l = vaciar(s); avisoLleno = false;
        if (l > .02) { tVac = 0; volVac = l; audio.efecto('gota'); avisar(`Salieron ${fmt(l * 1000, 0)} mL de orina.`, 3); } else { audio.efecto('toque'); avisar('La vejiga está casi vacía.', 2.5); }
        return true;
      }
      if (k === 'agua') val.agua = lim(+v || 0, 0, 4); else if (k === 'sal') val.sal = lim(+v || 0, 0, 15); else if (k === 'calor') val.calor = lim(+v || 0, 0, 1); else return;
      cambiar();
    },
    estado: () => ({ agua: val.agua, sal: val.sal, calor: val.calor, filtrado: d.filtrado, orina: d.orina, concentracion: d.concentracion, adh: d.adh, color: d.color, vejiga: s.vejiga, vaciados: s.vaciados, sudor: d.sudor, balance: d.balance }),
    lecturas() {
      return [['Filtrado al día', fmt(d.filtrado, 0) + ' L'], ['Recuperado a la sangre', `${fmt(d.reabsorbido, 1)} L (${fmt(d.reabsorbido / d.filtrado * 100, 1)} %)`], ['Orina al día', `${fmt(d.orina, 1)} L · ${d.color}`], ['Concentración', fmt(d.concentracion, 0) + ' mOsm/L'],
        ['Hormona antidiurética', d.adh > .75 ? 'alta: ahorra agua' : d.adh > .4 ? 'media' : 'baja: suelta agua'], ['Vejiga', `${fmt(s.vejiga * 100, 0)} %${d.balance < -.05 ? ` · te faltan ${fmt(-d.balance, 1)} L de agua` : ''}`]];
    },
    grafica: {
      titulo: 'Agua del día (litros): lo que entra y lo que sale', leyenda: [['Bebida', '#6ac8ff'], ['Comida', '#8ae0a0'], ['Orina', '#f0cc30'], ['Sudor', '#ff9a6a'], ['Aliento y otros', '#b8b0e0']],
      dibujar(g, w, h) {
        const max = Math.max(5, val.agua + PAR.comida, d.orina + d.sudor + PAR.insensible), esc = (w - 52) / max; g.font = '10px Figtree,sans-serif';
        const barra = (y, n, partes) => { g.fillStyle = 'rgba(215,230,255,.85)'; g.fillText(n, 3, y + h * .17); let x = 42; for (const [v, c] of partes) { g.fillStyle = c; g.fillRect(x, y, v * esc, h * .28); if (v * esc > 20) { g.fillStyle = '#10141c'; g.fillText(fmt(v, 1), x + 4, y + h * .17); } x += v * esc; } };
        barra(h * .1, 'Entra', [[val.agua, '#6ac8ff'], [PAR.comida, '#8ae0a0']]); barra(h * .55, 'Sale', [[d.orina, '#f0cc30'], [d.sudor, '#ff9a6a'], [PAR.insensible, '#b8b0e0']]);
      }
    },
    alIr(c) {
      enCamara = c;
      if ((c === 'nefrona' || c === 'glomerulo') && !dicho) { dicho = true; avisar('Una de cerca de un millón de nefronas, ampliada. Azul: agua · amarillo: glucosa · blanco: sal · verde: urea · morado: proteínas, que no pasan el filtro.', 9); }
    },
    tocar(ray) {
      const h = ray.intersectObjects((ray.ray.origin.x > 20 ? nef : sis).children, false).find(h => h.object.userData.id);
      if (h) { audio.efecto('burbuja'); return h.object.userData.id; }
    },
    sobre(ray) { return !!ray.intersectObjects((ray.ray.origin.x > 20 ? nef : sis).children, false).find(h => h.object.userData.id); },
    foco: () => esc.orb.d - .2,
    tick(dt, t) {
      uT.value = t; const antes = s.llena; pasoRinon(s, dt, d.orina, d.concentracion); tVac += dt;
      if (s.llena && !antes && !avisoLleno) { avisoLleno = true; avisar('La vejiga está llena: toca «Vaciar la vejiga».', 4); audio.efecto('toque'); }
      const k = 1 - Math.exp(-dt * 3); vis.vej += (s.vejiga - vis.vej) * k; vis.orina += (d.orina - vis.orina) * k; vis.adh += (d.adh - vis.adh) * k;
      const enN = camara.position.x > 20; sis.visible = camara.position.x < 30; nef.visible = enN;
      tono(s.vejiga > .05 ? s.mezcla : d.concentracion); orinaM.color.copy(colorOr); orinaM.emissive.copy(colorOr);
      tono(d.concentracion); gotasM.color.copy(colorOr).multiplyScalar(1.3);
      const flu = .35 + Math.sqrt(vis.orina) * .55;
      if (sis.visible) {
        // vejiga: se expande y se llena
        const lleno = vis.vej; vejiga.scale.setScalar(.86 + .26 * lleno + (tVac < 1.6 ? -.07 * Math.sin(Math.min(1, tVac / 1.6) * Math.PI) : 0));
        uNivel.value = lleno < .005 ? -2 : mez(-1.0, .62, Math.pow(lleno, .75)); liquido.visible = lleno > .005;
        uOnda.value = .5 + flu * .6;
        const n = Math.round(lim(24 + vis.orina * 42, 24, NG)); gotas.count = n;
        for (let i = 0; i < n; i++) {
          const g = gp[i]; g.u = (g.u + dt * g.v * .11 * flu) % 1; enRuta(rutasOrina[g.r], g.u, a); a.x += g.x * .07; a.y += g.y * .07;
          const ta = .036 * suave(0, .06, g.u) * suave(1, .95, g.u); gotas.setMatrixAt(i, M.makeScale(ta, ta, ta).setPosition(a));
        }
        gotas.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < NS; i++) { const g = sp[i]; g.u = (g.u + dt * g.v * .13) % 1; enRuta(rs[g.r], g.u, a); a.z += .05; a.x += g.x * .03; a.y += g.y * .03; const ta = .03 * suave(0, .05, g.u) * suave(1, .9, g.u); sangre.setMatrixAt(i, M.makeScale(ta, ta, ta).setPosition(a)); }
        sangre.instanceMatrix.needsUpdate = true;
        const sale = tVac < 2.2; chorro.visible = sale;
        if (sale) { for (let i = 0; i < 60; i++) { const u = (tVac * 1.8 + i / 60 * 1.3) % 1, dentro = tVac < 1.7 && i / 60 < .4 + volVac; a.set(VC.x + Math.sin(i * 9) * .05 + u * .05, VC.y - .9 - u * 2.1, Math.cos(i * 7) * .05); const ta = dentro ? .055 * suave(1, .8, u) * suave(2.2, 1.6, tVac) : 0; chorro.setMatrixAt(i, M.makeScale(ta, ta * 1.8, ta).setPosition(a)); } chorro.instanceMatrix.needsUpdate = true; }
        marcaG.scale.setScalar(1 + .18 * Math.sin(t * 4));
        motas.userData.u.t.value = t;
      }
      if (nef.visible) {
        const [, p1] = U(0), [d0, d1] = U(1), [a0, a1] = U(2), [s0, s1] = U(3), [c0] = U(4);
        // fracción de cada sustancia que llega hasta la orina (exagerada para poder verla)
        const vel = .055;
        for (const S of SUST) {
          for (let i = 0; i < S.k; i++) {
            const g = S.l[i]; g.u = (g.u + dt * g.v * vel) % 1; const u = g.u; let ta = 1;
            const FIL = .2; // primer tramo: en la sangre del ovillo
            if (S.n === 'proteina') {
              // entra por la arteriola, recorre el ovillo y se va por la de salida: nunca cruza el filtro
              const ru = rutasOv[g.o];
              if (u < .2) a.set(mez(-6.6, GL.x - .72, u / .2), mez(4.4, GL.y + .5, Math.pow(u / .2, .8)), mez(-.4, 0, u / .2));
              else if (u < .75) enRuta(ru, (u - .2) / .55, a);
              else { const w = (u - .75) / .25; a.set(GL.x - .74 - w * 2.0, GL.y + .08 - w * w * .9, .05 - w * .3); }
              a.y += g.y * .08; a.z += .09 + g.z * .08; ta = .75 * suave(0, .05, u) * suave(1, .93, u);
            } else if (u < FIL) {
              if (u < .08) { const w = u / .08; a.set(mez(-6.6, GL.x - .72, w), mez(4.4, GL.y + .5, Math.pow(w, .8)), mez(-.4, 0, w)); a.x += g.x * .18; a.y += g.y * .18; a.z += .2 + g.z * .1; }
              else { const w = (u - .08) / .12, ru = rutasOv[g.o]; enRuta(ru, .2 + g.q * .5, b); if (w < .5) enRuta(ru, w * 2 * (.2 + g.q * .5), a); else { const e = suave(.5, 1, w); c3.set(g.x * 1.2 + .25, g.y * 1.2, g.z * .9 + .3).add(GL); a.copy(b).lerp(c3, e); if (e > .6) a.lerp(es3.set(-2.02, 2.45, 0), (e - .6) / .4); } a.z += .08; }
              ta = suave(0, .02, u);
            } else {
              const w = (u - FIL) / (1 - FIL), adh = vis.adh;
              // dónde vuelve a la sangre (2 = se queda en la orina)
              let sale = 2; const f = g.f;
              if (S.n === 'glucosa') sale = p1 * (.15 + .8 * g.q);
              else if (S.n === 'agua') { const queda = .05 + .3 * (1 - adh); sale = f < queda ? 2 : f < .62 ? p1 * g.q : f < .76 ? mez(d0, d1, g.q) : f < .8 ? mez(s0, s1, g.q) : mez(c0, .97, g.q); }
              else if (S.n === 'sal') { const queda = .04 + .2 * val.sal / 15; sale = f < queda ? 2 : f < .66 ? p1 * g.q : f < .93 ? mez(a0, a1, g.q) : mez(s0, s1, g.q); }
              else sale = f < .5 ? 2 : p1 * (.3 + .7 * g.q);
              const uu = Math.min(w, sale); enRuta(camino, uu, a); const r = radioEn(uu) * .62; a.x += g.x * r; a.y += g.y * r * .7; a.z += g.z * r * 1.2;
              if (w > sale) { const e = (w - sale) / .09; if (e < 1) { const cap = rutasCap[g.c]; let mj = 0, md = 1e9; for (let j = 0; j < cap.length; j += 3) { const dd = cap[j].distanceToSquared(a); if (dd < md) { md = dd; mj = j; } } a.lerp(cap[mj], suave(0, 1, e)); ta = 1 - .65 * e; } else if (e < 3.2) { const cap = rutasCap[g.c]; enRuta(camino, sale, b); let mj = 0, md = 1e9; for (let j = 0; j < cap.length; j += 3) { const dd = cap[j].distanceToSquared(b); if (dd < md) { md = dd; mj = j; } } enRuta(cap, mj / (cap.length - 1) + (e - 1) * .07, a); a.z += .11; a.x += g.x * .08; ta = .35 * (1 - (e - 1) / 2.2); } else ta = 0; }
              else ta = suave(1, .97, w);
            }
            S.m.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(g.x * 6 + t * .8, g.y * 6 + t * .6, g.z * 6)), es3.setScalar(Math.max(0, ta) * S.r)));
          }
          S.m.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < 24; i++) { const u = (t * .09 * (1 + (i % 3) * .1) + i / 24) % 1; enRuta(rutasOv[i % 7], u, a); a.z += .095; rbc.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(1.2, i + t, .4)), es3.setScalar(1))); } rbc.instanceMatrix.needsUpdate = true;
        const n = Math.round(lim(4 + vis.orina * 7, 4, 36)); orinaPapila.count = n;
        for (let i = 0; i < n; i++) { const u = (t * .45 + i / n) % 1; a.set(3.3 + Math.sin(i * 7) * .12, -5.12 - u * u * 1.2, Math.cos(i * 5) * .12); const ta = .06 * suave(0, .15, u) * suave(1, .7, u); orinaPapila.setMatrixAt(i, M.makeScale(ta, ta * 1.5, ta).setPosition(a)); } orinaPapila.instanceMatrix.needsUpdate = true;
        motasN.userData.u.t.value = t;
      }
    }
  };
}
