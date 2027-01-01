// Biotecnología: insulina recombinante. Plásmido (doble hélice cerrada), tijera molecular, ligasa, bacteria y biorreactor.
import { azar, lim, mez, suave, fmt, lienzo, matriz, unir, tubo, texturaPunto, GLSL_RUIDO, detallar, organico, mallaSDF, elip, smin, smax, ruido } from '../motor/util.js';
import { polvo, fondo } from '../motor/cielo.js';
import { COMP } from '../modelos/vida.js';
import { ENZIMAS, PLASMIDO, CULTIVO, UMBRAL_INSULINA, HORAS_MAX, preparar, proceso, accion, cambiarEnzima, avanzar, medir, crecimiento, insulina as insu } from '../modelos/biotec.js';

const XB = 40, XR = 80;                    // centros de la bacteria y del biorreactor
const Np = 60, SP = .3, RH = .42, CY = .9, GAP = .55, NG = 28;
const R0 = Np * SP / (2 * Math.PI), DT = 2 * Math.PI / Np;
const COL = { A: 0x3ddc84, T: 0xff5b6e, C: 0x4aa8ff, G: 0xffc53d };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(97), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x0a0818); escena.fog = new THREE.FogExp2(0x120c2c, .005);
  escena.environment = esc.entorno({ arriba: 0x6a7fd8, abajo: 0x30102c, luces: [[7, 8, 7, 6, 6, 0xfff0e0, 14], [-9, 2, 6, 3, 9, 0x5fc8ff, 9], [3, -8, -5, 10, 3, 0xff4f9a, 7]], fuerza: .6 });
  const L = new THREE.DirectionalLight(0xfff0e2, 2.4); L.position.set(4, 9, 9); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 }); L.shadow.bias = -.001; L.shadow.normalBias = .02; escena.add(L);
  esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .5; esc.fin.uniforms.uVin.value = .7;
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (w, h, d, x, y, z, id, padre) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); return m; };
  const ZERO = matriz(0, -999, 0), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), EX = V(1, 0, 0), EY = V(0, 1, 0), p1 = V(), p2 = V(), p3 = V();
  const proc = proceso(), val = { enzima: 'correcta' };
  let prep = preparar('correcta');
  const S = { tCorte: -1, tPega: -1, tIntro: -1, intento: -1, ab: 0, gc: 0, up: 0 };

  // ═══════════ Zona 1: plásmido y gen ═══════════
  const zp = new THREE.Group(); escena.add(zp);
  zp.add(fondo(0x0d0a26, 0x3a1d5e, 0x1d5a86));
  const i0 = PLASMIDO.indexOf('GAATTC'), seqR = (PLASMIDO.slice(i0) + PLASMIDO.slice(0, i0)).slice(0, Np), seqG = 'CGA' + 'GAATTC' + 'ATGTTTGTGA' + 'GAATTC' + 'TCG';
  const iH = seqR.indexOf('AAGCTT'); // sitio de HindIII dentro del plásmido mostrado
  const ELS = []; for (let i = 0; i < Np; i++) for (let s = 0; s < 2; s++) ELS.push({ r: 1, i, s, l: s ? COMP[seqR[i]] : seqR[i] });
  for (let g = 0; g < NG; g++) for (let s = 0; s < 2; s++) ELS.push({ r: 0, i: g, s, l: s ? COMP[seqG[g]] : seqG[g] });
  const NE = ELS.length, idR = (i, s) => i * 2 + s, idG = (g, s) => 2 * Np + g * 2 + s;
  ELS.forEach((e, k) => { e.k = k; e.fase = e.i * .62 + e.s * 2.6; e.inserto = !e.r && (e.s ? e.i >= 8 && e.i <= 23 : e.i >= 4 && e.i <= 19); e.izq = !e.r && !e.inserto && (e.s ? e.i < 8 : e.i < 4); e.sitio = e.r ? (e.i < 6 ? 1 : e.i >= iH && e.i < iH + 6 ? 2 : 0) : ((e.i >= 3 && e.i <= 8) || (e.i >= 19 && e.i <= 24) ? 1 : 0); });
  // anillo recombinante: Np + 16 posiciones
  const M = Np + 16, R1 = M * SP / (2 * Math.PI), DT1 = 2 * Math.PI / M;
  const slot = e => e.r ? (e.s ? (e.i === 0 ? 0 : e.i <= 4 ? e.i : e.i + 16) : (e.i === 0 ? 0 : e.i <= 4 ? 16 + e.i : e.i + 16)) : e.i - 3;
  const cadFinal = [[], []]; for (const e of ELS) if (e.r || e.inserto) cadFinal[e.s][slot(e)] = e.k;
  const cadCorte = (enz) => { const L = []; for (let s = 0; s < 2; s++) { for (let i = 0; i < Np; i++) L.push([idR(i, s), idR((i + 1) % Np, s), s, i, 'r']); for (let g = 0; g < NG - 1; g++) L.push([idG(g, s), idG(g + 1, s), s, g, 'g']); } return L; };
  const LINKS = cadCorte();
  const mk = (g, mat, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = true; m.frustumCulled = false; zp.add(m); return m; };
  const fosG = unir([{ geo: new THREE.IcosahedronGeometry(.103, 2) }, ...[[-.038, .106, .025], [-.038, -.056, .094], [-.038, -.05, -.097]].map(([x, y, z]) => ({ geo: new THREE.IcosahedronGeometry(.053, 1), m: matriz(x, y, z), color: 0xffa890 }))]), fosM = organico(0xffffff, { borde: 0xffe0a0, fb: .45, rug: .3, capa: 1 }); fosM.vertexColors = true; // fosfato con sus tres oxígenos
  const fos = mk(fosG, fosM, NE), bas = mk(new THREE.CapsuleGeometry(.075, RH * .8 - .15, 4, 10).rotateZ(Math.PI / 2).translate(RH * .46, 0, 0), organico(0xffffff, { borde: 0x6677aa, fb: .15, rug: .3 }), NE), lig = mk(new THREE.CylinderGeometry(.045, .045, 1, 8).translate(0, .5, 0), organico(0xe9d9ff, { fb: .2 }), 200);
  const colB = new THREE.Color(), colF = new THREE.Color(); bas.setColorAt(0, colB);
  ELS.forEach(e => { bas.setColorAt(e.k, colB.set(COL[e.l])); fos.setColorAt(e.k, colF.set(e.sitio === 1 ? 0xffd34a : e.sitio === 2 ? 0x4ad8c8 : 0xff9d3c)); }); bas.instanceColor.needsUpdate = fos.instanceColor.needsUpdate = true;
  const PP = ELS.map(() => V()), PC = ELS.map(() => V()), PV = new Float32Array(NE);
  // Posición del fosfato (P) y del eje (C) de cada nucleótido antes y después de pegar
  function posCorte(e, out) {
    const c = out.c, n = out.n;
    if (e.r) {
      const cutJ = val.enzima === 'otra' ? iH : 0, j = e.i >= Np / 2 ? e.i - Np : e.i, rel = ((e.i - cutJ + Np * 1.5) % Np) - Np / 2, thr = e.s ? 5 : 1, sg = rel >= thr ? 1 : -1, w = 1 - Math.min(1, Math.abs(rel - 2.5) / (Np / 2));
      const th = Math.PI / 2 - (j - 2.5) * DT - sg * GAP * .5 * S.ab * w + (S.intento > 0 ? Math.sin(S.intento * 30) * .02 * Math.max(0, 1 - S.intento) * (rel >= 1 && rel <= 4 ? 1 : 0) : 0); n.set(Math.cos(th), Math.sin(th), 0); c.set(R0 * n.x, CY + R0 * n.y, 0);
    } else {
      const x = (e.i - 13.5) * SP; let dx = 0, dy = 0, dz = 0;
      if (e.izq) { dx = -2.6 * S.gc; dy = -.7 * S.gc; dz = -1.2 * S.gc; } else if (!e.inserto && S.gc > 0) { dx = 2.6 * S.gc; dy = -.7 * S.gc; dz = -1.2 * S.gc; }
      const lev = e.inserto ? S.gc * .55 : 0; c.set(x + dx, -4.0 + dy + lev, dz); n.set(0, 1, 0);
      if (S.intento > 0) { const k = Math.sin(Math.min(1, S.intento) * Math.PI) * .5; c.y += (CY + R0 - 1.2 - c.y) * k * (e.inserto ? 1 : .4); }
    }
  }
  function posFinal(e, out) { const k = slot(e), th = Math.PI / 2 - (k - 8.5) * DT1; out.n.set(Math.cos(th), Math.sin(th), 0); out.c.set(R1 * out.n.x, CY + R1 * out.n.y, 0); out.k = k; }
  const A = { c: V(), n: V() }, B = { c: V(), n: V(), k: 0 }, ZZ = V(0, 0, 1);
  function colocarHelice(t) {
    const up = suave(0, 1, S.up), fin = S.up > .001;
    for (let k = 0; k < NE; k++) {
      const e = ELS[k]; posCorte(e, A); let c = A.c, n = A.n, ph = e.fase;
      p1.copy(A.c).addScaledVector(A.n, RH * Math.cos(ph + t * 0)).addScaledVector(ZZ, RH * Math.sin(ph)); p2.copy(A.c);
      if (fin && (e.r || e.inserto)) { posFinal(e, B); const ph2 = B.k * .62 + e.s * 2.6, lift = Math.sin(Math.PI * up) * 1.4; p3.copy(B.c).addScaledVector(B.n, RH * Math.cos(ph2)).addScaledVector(ZZ, RH * Math.sin(ph2)); p1.lerp(p3, up); p2.lerp(B.c, up); if (!e.r) { p1.z += lift; p2.z += lift; } }
      PP[k].copy(p1); PC[k].copy(p2);
      const vis = e.r || S.gc < .02 || e.inserto || true ? (!e.r && !e.inserto ? 1 - suave(.4, 1, S.gc) * (S.up > 0 ? 1 : 1) : 1) : 1; PV[k] = vis;
      const s = PV[k]; fos.setMatrixAt(k, s < .02 ? ZERO : m4.compose(p1, q1.identity(), p3.setScalar(s)));
      p3.subVectors(p2, p1); const L = p3.length(); q1.setFromUnitVectors(EX, p3.divideScalar(L || 1)); bas.setMatrixAt(k, s < .02 ? ZERO : m4.compose(p1, q1, p3.set(L / RH * s, s, s)));
    }
    // enlaces del esqueleto
    let nl = 0; const rota = (a, b) => { p3.subVectors(PP[b], PP[a]); const l = p3.length(); if (l > 1.2 || PV[a] < .05 || PV[b] < .05) return; q1.setFromUnitVectors(EY, p3.divideScalar(l)); lig.setMatrixAt(nl++, m4.compose(PP[a], q1, p2.set(Math.min(PV[a], PV[b]), l, Math.min(PV[a], PV[b])))); };
    if (up < .5) {
      const cutJ = val.enzima === 'otra' ? iH : 0, rotoR = S.ab > .02, rotoG = S.gc > .02 && prep.inserto;
      for (const [a, b, s, i, t0] of LINKS) { if (t0 === 'r') { const rel = (i - cutJ + Np) % Np; if (rotoR && rel === (s ? 4 : 0)) continue; } else if (rotoG && (s ? i === 7 || i === 23 : i === 3 || i === 19)) continue; rota(a, b); }
    } else for (let s = 0; s < 2; s++) for (let k = 0; k < M; k++) rota(cadFinal[s][k], cadFinal[s][(k + 1) % M]);
    for (let i = nl; i < 200; i++) lig.setMatrixAt(i, ZERO);
    fos.instanceMatrix.needsUpdate = bas.instanceMatrix.needsUpdate = lig.instanceMatrix.needsUpdate = true;
  }
  // proteínas: tijera (enzima de restricción) y ligasa
  const mJ = (flip) => mallaSDF((x, y, z) => { y = flip ? -y : y; return smax(elip(x, y, z, 0, .62, 0, 1.15, .72, .7), -elip(x, y, z, 0, .2, 0, .8, .4, .95), .14) + ruido(x * 3, y * 3, z * 3) * .02; }, [-1.4, -.1, -1], [1.4, 1.5, 1], .07);
  const jaulaM = organico(0x2fc4b0, { borde: 0xb8fff0, fb: .8, rug: .25, opaco: .78, capa: 1, relieve: .05, escala: 4 });
  const mkEnz = () => { const g = new THREE.Group(), a = new THREE.Mesh(mJ(false), jaulaM), b = new THREE.Mesh(mJ(true), jaulaM); a.castShadow = b.castShadow = true; g.add(a, b); g.jaws = [a, b]; g.visible = false; zp.add(g); return g; };
  const enz = [mkEnz(), mkEnz(), mkEnz()];
  const ligM = organico(0xff8a3c, { borde: 0xffe0a0, fb: .8, rug: .3, capa: 1, brillo: .25, relieve: .05, escala: 5 });
  const ligasaG = mallaSDF((x, y, z) => { const q = Math.hypot(y, z) - .7, d = Math.hypot(q, x) - .3; return smin(d, elip(x, y, z, 0, .95, .15, .35, .4, .35), .25) + ruido(x * 3, y * 3, z * 3) * .02; }, [-.7, -1.4, -1.2], [.7, 1.6, 1.2], .06);
  const ligasa = new THREE.Mesh(ligasaG, ligM); ligasa.visible = false; zp.add(ligasa); const luzL = new THREE.PointLight(0xffb060, 0, 7, 1.6); zp.add(luzL);
  const etiq = (txt, tam = .5, color = '#fff', padre = zp) => { const med = document.createElement('canvas').getContext('2d'); med.font = '800 62px Figtree,sans-serif'; const w = Math.ceil(med.measureText(txt).width) + 56, t = lienzo(w, 100, g => { g.fillStyle = 'rgba(12,8,36,.82)'; g.beginPath(); g.roundRect(2, 6, w - 4, 88, 44); g.fill(); g.font = '800 62px Figtree,sans-serif'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 53); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(tam * w / 100, tam, 1); s.renderOrder = 8; padre.add(s); return s; };
  const eP = etiq('plásmido (ADN circular)', .42, '#d8c8ff'), eS = etiq('sitio GAATTC', .36, '#ffe08a'), eG = etiq('gen de la insulina', .42, '#9fe8ff'), eC = etiq('extremos cohesivos AATT', .34, '#ffe08a'), eE = etiq('EcoRI', .4, '#9ff5e5'), eH = etiq('HindIII', .4, '#9ff5e5'), eL = etiq('ligasa', .4, '#ffc79a'), eX = etiq('no encajan', .5, '#ff8a8a'), eSH = etiq('sitio AAGCTT', .34, '#8ff0e0');
  const hits = [oculto(7, 7, 2, 0, CY, 0, 'plasmido', zp), oculto(9, 1.6, 2, 0, -4, 0, 'gen', zp)];
  const motas = polvo(300, [22, 14, 12], 0xa9b8ff, .04, .5); motas.position.y = -4; zp.add(motas);

  // ═══════════ Zona 2: la bacteria ═══════════
  const zb = new THREE.Group(); zb.position.x = XB; zb.visible = false; escena.add(zb);
  zb.add(new THREE.Mesh(new THREE.SphereGeometry(26, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;${GLSL_RUIDO}void main(){vec3 d=normalize(p);float n=fbm(d*2.4),q=fbm(d*5.+9.);vec3 c=mix(vec3(.01,.03,.06),vec3(.03,.12,.14),smoothstep(.3,.75,n));c+=vec3(.05,.1,.08)*smoothstep(.55,.85,q);gl_FragColor=vec4(c,1.);}` })));
  const lz = new THREE.PointLight(0xcff4ff, 26, 36, 1.5); lz.position.set(-4, 5, 8); zb.add(lz); const lz2 = new THREE.PointLight(0xff9ad0, 10, 30, 1.6); lz2.position.set(6, -3, 4); zb.add(lz2);
  const cap = (x, y, z, a, b, r) => { const bx = b[0] - a[0], px = x - a[0], h = lim(px / bx, 0, 1); return Math.hypot(x - (a[0] + bx * h), y, z) - r; };
  const bacG = mallaSDF((x, y, z) => cap(x, y, z, [-1.7, 0, 0], [1.7, 0, 0], 1.15) + ruido(x * 2, y * 2, z * 2) * .02, [-3.1, -1.4, -1.4], [3.1, 1.4, 1.4], .07);
  const pared = organico(0x9fe6c0, { borde: 0xe8fff0, fb: .9, opaco: .34, rug: .2, capa: 1, relieve: .03, escala: 6 });
  const cel = new THREE.Group(); cel.position.set(0, .1, 0); zb.add(cel); const cuerpo = new THREE.Mesh(bacG, pared); cuerpo.renderOrder = 4; cel.add(cuerpo);
  const citoM = organico(0xd8f08a, { borde: 0xffffd0, fb: .4, opaco: .16 }); const cito = new THREE.Mesh(bacG, citoM); cito.scale.setScalar(.9); cito.renderOrder = 3; cel.add(cito);
  const cur = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, rr = 1; cur.push([Math.sin(a * 2 + 1) * 1.3 + Math.cos(a * 5) * .3, Math.sin(a * 3) * .45 + Math.cos(a * 7) * .15, Math.cos(a * 2) * .45 + Math.sin(a * 6) * .2]); }
  pon(tubo(cur, .045, 220, 8, true), std({ color: 0xb9a0ff, emissive: 0x6a48c8, emissiveIntensity: .7, roughness: .4 }), 0, 0, 0, cel).castShadow = false;
  const NR = 260, rib = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 1), std({ color: 0xe8b06a, roughness: .5, emissive: 0x6a3a10, emissiveIntensity: .3 }), NR); rib.frustumCulled = false; cel.add(rib);
  for (let i = 0; i < NR; i++) { let x, y, z; do { x = (R() - .5) * 3.5; y = (R() - .5) * 1.8; z = (R() - .5) * 1.8; } while (cap(x, y, z, [-1.7, 0, 0], [1.7, 0, 0], .98) > 0); rib.setMatrixAt(i, matriz(x, y, z, 0, 0, 0, .8 + R() * .8)); }
  const pls = []; const torP = new THREE.TorusGeometry(.2, .03, 8, 28), matPl = std({ color: 0xb9a0ff, emissive: 0x6a48c8, emissiveIntensity: .5, roughness: .4 }), matRec = std({ color: 0xffd34a, emissive: 0xc88a10, emissiveIntensity: .9, roughness: .35 });
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(torP, matPl); m.position.set((R() - .5) * 2.6, (R() - .5) * 1, (R() - .5) * 1); m.rotation.set(R() * 3, R() * 3, 0); cel.add(m); pls.push(m); }
  const rec = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(torP, matRec); m.scale.setScalar(2.1); m.visible = false; cel.add(m); rec.push({ m, p: V((R() - .5) * 2.4, (R() - .5) * .9, (R() - .5) * .9), f: R() * 6 }); }
  const entra = new THREE.Mesh(torP, matRec); entra.scale.setScalar(1.8); entra.visible = false; zb.add(entra);
  const flag = (y, z) => { const p = []; for (let i = 0; i <= 14; i++) p.push([1.9 + i * .38, y + Math.sin(i * .9) * .28, z + Math.cos(i * .9) * .18]); return pon(tubo(p, .035, 80, 6), std({ color: 0x5f9a7a, roughness: .6 }), 0, 0, 0, cel); };
  flag(.25, .1); flag(-.3, -.2); flag(0, .4);
  const pili = unir(Array.from({ length: 40 }, () => { const a = R() * 6.283, x = (R() - .5) * 4.6, d = new THREE.CylinderGeometry(.012, .012, .8, 4).translate(0, .4, 0); return { geo: d, m: matriz(x, Math.cos(a) * 1.1, Math.sin(a) * 1.1, a - 1.5708, 0, 0), color: 0xc8f0d0 }; }));
  { const mm = new THREE.Mesh(pili, std({ vertexColors: true, roughness: .5, transparent: true, opacity: .55 })); mm.rotation.x = 0; cel.add(mm); }
  const NI = 80, insM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075, 2), std({ color: 0x66aaff, emissive: 0x2a60ff, emissiveIntensity: .8, roughness: .25, clearcoat: 1 }), NI); insM.frustumCulled = false; zb.add(insM);
  const insP = Array.from({ length: NI }, () => ({ p: V((R() - .5) * 2.8, (R() - .5) * .9, (R() - .5) * .9), v: V(R() - .5, R() - .5, R() - .5).multiplyScalar(.5), f: R() * 6 }));
  const fondoB = [], NF = 18, fonM = organico(0x7fc8a0, { borde: 0xd8ffe8, fb: .7, opaco: .3, rug: .3, capa: 1 }), fon = new THREE.InstancedMesh(bacG, fonM, NF); fon.frustumCulled = false; zb.add(fon);
  const fp = Array.from({ length: NF }, () => ({ x: (R() - .5) * 20, y: (R() - .5) * 11, z: -3.5 - R() * 8, r: R() * 6, f: R() * 6, s: .5 + R() * .45 }));
  zb.add(oculto(5.5, 2.8, 2.8, 0, .1, 0, 'bacteria', zb));
  const eB = etiq('Escherichia coli', .5, '#d8ffe8', zb), eN = etiq('ADN de la bacteria', .36, '#d8c8ff', zb), eRc = etiq('plásmido recombinante', .38, '#ffe08a', zb), eIn = etiq('insulina', .4, '#bcd8ff', zb);

  // ═══════════ Zona 3: biorreactor ═══════════
  const zr = new THREE.Group(); zr.position.x = XR; zr.visible = false; escena.add(zr);
  zr.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 24), new THREE.MeshBasicMaterial({ color: 0x0b1018, side: THREE.BackSide })));
  const suelo = pon(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), detallar(std({ color: 0x8a9098, roughness: .45, clearcoat: .4 }), { escala: .5, relieve: .02, color2: 0x4a5058, extra: 'float jt=smoothstep(.02,.0,abs(fract(vObj.x/2.)-.5)*2.-.97)+smoothstep(.02,.0,abs(fract(vObj.z/2.)-.5)*2.-.97);diffuseColor.rgb*=1.-.5*jt;' }), 0, -.02, 0, zr);
  const muro = pon(new THREE.PlaneGeometry(40, 16), detallar(std({ color: 0xcfdbe3, roughness: .6 }), { escala: .6, relieve: .01, color2: 0xb4c4d0, extra: 'float jv=smoothstep(.02,.0,abs(fract(vObj.x/3.)-.5)*2.-.97);diffuseColor.rgb*=1.-.4*jv;' }), 0, 8, -5, zr); muro.castShadow = false;
  const acero = detallar(std({ color: 0xcfd5db, metalness: 1, roughness: .26, envMapIntensity: 1.6 }), { escala: 40, estirar: [8, 1, 8] });
  const cuba = new THREE.Group(); cuba.position.set(0, 0, 0); zr.add(cuba);
  const RV = 1.75, HC = 4.2, perfilT = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; perfilT.push([Math.sin(a) * RV * (1) * (i === 0 ? 0.001 : 1) * 1, 0.7 + (1 - Math.cos(a)) * 0 - Math.cos(a) * .55]); }
  const perfil = [[0, .15], [.5, .17], [1.1, .3], [1.5, .55], [RV, .95], [RV + .01, 1.2], [RV + .01, HC + .5], [RV - .1, HC + 1], [RV - .6, HC + 1.4], [RV - 1.1, HC + 1.65], [.5, HC + 1.8], [0, HC + 1.82]];
  const casco = pon(new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(...p)), 96), acero, 0, .55, 0, cuba); casco.material.side = THREE.DoubleSide;
  for (const a of [.3, 2.4, 4.5]) pon(new THREE.CylinderGeometry(.14, .17, .65, 16), acero, Math.sin(a) * 1.35, .3, Math.cos(a) * 1.35, cuba);
  for (const [y, w] of [[1.3, .05], [3.5, .05], [HC + .55 + .4, .08]]) { const b = pon(new THREE.TorusGeometry(RV + .06, .06, 10, 96), acero, 0, y + .5, 0, cuba); b.rotation.x = Math.PI / 2; }
  // motor y eje
  pon(new THREE.CylinderGeometry(.55, .65, 1.1, 32), std({ color: 0x2a5ea8, metalness: .4, roughness: .35, clearcoat: .8 }), 0, HC + 2.9, 0, cuba); pon(new THREE.CylinderGeometry(.12, .12, .7, 16), acero, 0, HC + 2.2, 0, cuba); pon(new THREE.CylinderGeometry(.5, .5, .2, 24), acero, 0, HC + 2.1, 0, cuba);
  // tuberías y válvulas
  const tubA = (pts, r = .09) => pon(tubo(pts, r, 60, 12), acero, 0, 0, 0, cuba);
  tubA([[1.4, 3.2, 0], [2.4, 3.2, 0], [2.7, 3.2, -.3], [2.7, .6, -.3], [2.2, .3, -.3]]); tubA([[-1.7, 4.7, .3], [-2.7, 4.7, .3], [-2.9, 4.7, -.2], [-2.9, 2.5, -.5]]); tubA([[0, HC + 3.4, 0], [0, HC + 3.9, 0], [-1.2, HC + 3.9, -.6]], .07);
  for (const [x, y, z] of [[2.7, 1.8, -.3], [-2.9, 3.4, -.4]]) { pon(new THREE.CylinderGeometry(.2, .2, .26, 20), acero, x, y, z, cuba); pon(new THREE.TorusGeometry(.2, .035, 8, 24), std({ color: 0xc92a22, roughness: .4 }), x + .2, y, z, cuba).rotation.y = Math.PI / 2; }
  // visor
  const VY = 2.9, VZ = RV + .02;
  const marcoV = pon(new THREE.TorusGeometry(.98, .12, 14, 64), acero, 0, VY, VZ, cuba);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pon(new THREE.CylinderGeometry(.045, .045, .09, 8), acero, Math.cos(a) * 1.07, VY + Math.sin(a) * 1.07, VZ + .08, cuba).rotation.x = Math.PI / 2; }
  const cultU = { uT: { value: 0 }, uD: { value: 0 }, uI: { value: 0 }, uA: { value: 0 } };
  const cult = new THREE.Mesh(new THREE.CircleGeometry(.9, 64), new THREE.ShaderMaterial({ uniforms: cultU, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uT,uD,uI,uA;${GLSL_RUIDO}
    void main(){float r=length(u);if(r>1.)discard;vec3 p=vec3(u*2.4,uT*.15);float sw=fbm(p+vec3(0.,uT*.35,0.));float tur=fbm(p*2.+4.+vec3(0.,0.,uT*.2));
    vec3 clear=vec3(.62,.42,.1),dens=vec3(.93,.84,.6);vec3 c=mix(clear,dens,clamp(uD*(.75+.5*tur),0.,1.));c*=.55+.6*sw;c=mix(c,vec3(.55,.62,.85),uI*.22);
    float b=0.;for(int i=0;i<3;i++){float s=float(i)+1.;vec2 q=u*(5.+s*3.)+vec2(0.,-uT*(1.+s*.6));vec2 g=fract(q)-.5,id=floor(q);float h=fract(sin(dot(id,vec2(12.9,78.2))+s)*4375.5);float rad=.08+.18*h;b+=smoothstep(rad,rad*.7,length(g))*step(.55,h)*uA;b+=smoothstep(.03,.0,abs(length(g)-rad))*step(.55,h)*uA*.7;}
    c+=vec3(.9,.95,1.)*b*.55;c*=smoothstep(1.,.78,r)*.35+.65;gl_FragColor=vec4(c,1.);}` }));
  cult.position.set(0, VY, VZ - .01); cuba.add(cult); cult.material.toneMapped = false;
  const vid = pon(new THREE.CircleGeometry(.92, 48), std({ color: 0xffffff, transparent: true, opacity: .12, roughness: 0, clearcoat: 1, metalness: 0, depthWrite: false }), 0, VY, VZ + .04, cuba); vid.castShadow = false;
  const luzV = new THREE.PointLight(0xffc880, 0, 10, 1.6); luzV.position.set(0, VY, VZ + 2.2); cuba.add(luzV);
  cuba.add(oculto(4, 7, 4, 0, 3, 0, 'biorreactor', cuba));
  // panel de control con pantalla
  const pan = new THREE.Group(); pan.position.set(-4.6, 0, 1.6); pan.rotation.y = .5; zr.add(pan);
  pon(new THREE.BoxGeometry(1.9, 2.4, .7), std({ color: 0x3a4650, roughness: .45, metalness: .5 }), 0, 1.2, 0, pan);
  const pantT = lienzo(512, 320, () => { }), pant = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: pantT, toneMapped: false })); pant.position.set(0, 1.65, .36); pan.add(pant);
  for (let i = 0; i < 3; i++) { pon(new THREE.CylinderGeometry(.16, .16, .08, 24), std({ color: 0xe8e8e8, roughness: .3 }), -.5 + i * .5, .55, .38, pan).rotation.x = Math.PI / 2; pon(new THREE.CylinderGeometry(.06, .06, .1, 16), std({ color: i === 2 ? 0xc92a22 : 0x2d2f33 }), -.5 + i * .5, .55, .42, pan).rotation.x = Math.PI / 2; }
  let tPan = 0;
  // viales de insulina
  const rack = new THREE.Group(); rack.position.set(4.7, 0, 1.8); rack.rotation.y = -.45; zr.add(rack);
  pon(new THREE.BoxGeometry(3.2, .22, 1.2), std({ color: 0xd8e0e6, roughness: .3, clearcoat: .8 }), 0, 1.0, 0, rack); pon(new THREE.BoxGeometry(3.4, 1.0, 1.3), std({ color: 0x3a4650, roughness: .5, metalness: .4 }), 0, .5, 0, rack);
  const vialM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .2, roughness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), vialL = std({ color: 0xaad4ff, emissive: 0x3a78d8, emissiveIntensity: .6, roughness: .15, transparent: true, opacity: .85 }), vials = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(-1.2 + i * .6, 1.11, 0); rack.add(g); const v = pon(new THREE.CylinderGeometry(.2, .2, .95, 24), vialM, 0, .48, 0, g); v.castShadow = false; v.renderOrder = 4; const lq = pon(new THREE.CylinderGeometry(.17, .17, 1, 20).translate(0, .5, 0), vialL, 0, .04, 0, g); lq.castShadow = false; pon(new THREE.CylinderGeometry(.19, .19, .16, 20), std({ color: 0xd8d8d8, roughness: .4 }), 0, 1, 0, g); vials.push(lq); }
  rack.add(oculto(3.4, 1.4, 1.4, 0, .9, 0, 'insulina', rack));
  const eV = etiq('insulina purificada', .4, '#bcd8ff', zr), eR = etiq('biorreactor de acero', .4, '#e6eef5', zr), eP2 = etiq('visor: el cultivo por dentro', .34, '#ffe6b8', zr);

  // ——— Cámaras y estado ———
  const camaras = {
    inicio: { pos: [0, .8, 13.4], mira: [0, -.3, 0], fov: 44, ampMax: 1.55 },
    plasmido: { pos: [.4, 3.1, 6.6], mira: [0, 2.9, 0], fov: 42 },
    bacteria: { pos: [XB + .5, .5, 9.6], mira: [XB, 0, 0], fov: 44, ampMax: 1.45 },
    biorreactor: { pos: [XR, 4.3, 14.6], mira: [XR, 3.7, 0], fov: 42, ampMax: 1.4 }
  };
  let vista = 'plasmido', tAcum = 0, avisoBac = false, avisoRea = false;
  const zonaDe = k => k === 'bacteria' ? 'b' : k === 'biorreactor' ? 'r' : 'p';
  const enPlasmido = () => esc.camara.position.x < 20;
  const posRec = () => { posCorte(ELS[idR(0, 0)], A); return A.c; };
  const actual = () => medir(proc);
  const reiniciarAnim = () => { Object.assign(S, { tCorte: -1, tPega: -1, tIntro: -1, intento: -1, ab: 0, gc: 0, up: 0 }); };
  function reiniciarTodo() { Object.assign(proc, proceso()); val.enzima = 'correcta'; prep = preparar('correcta'); reiniciarAnim(); }
  const hacer = nombre => {
    const r = accion(proc, nombre);
    if (!r.ok) { audio.efecto('error'); avisar(r.motivo, 6); if (nombre === 'pegar' && proc.cortado && !prep.compatibles) { S.intento = 0; } return true; }
    if (nombre === 'cortar') { S.tCorte = 0; audio.efecto('chispa'); if (r.nota) avisar(r.nota, 8); }
    if (nombre === 'pegar') { S.tPega = 0; audio.efecto('enlace'); }
    if (nombre === 'introducir') { S.tIntro = 0; audio.efecto('burbuja'); if (!avisoBac) { avisoBac = true; avisar('Un choque de calor o una descarga eléctrica abre poros en la bacteria y deja entrar el plásmido. Solo algunas bacterias lo reciben: se seleccionan con un antibiótico.', 9); } }
    if (nombre === 'cultivar') { audio.efecto('burbuja'); if (!avisoRea) { avisoRea = true; avisar('Cada bacteria se divide cada ~20 min. Aquí el tiempo corre acelerado: 1 s ≈ 1.2 h. Todas copian el gen y fabrican insulina.', 8); } }
    return true;
  };
  const pi = (z, f) => () => { const p = f(); return p; };

  return {
    ambiente: 'molecular', valores: val, camaras,
    puntos: [
      { id: 'plasmido', n: 'Plásmido', p: () => zonaP(() => [-R0 * .92, CY + R0 * .38, .6]), cam: 'plasmido' },
      { id: 'gen', n: 'Gen de la insulina', p: () => zonaP(() => [S.up > .5 ? R1 * .35 : 0, S.up > .5 ? CY + R1 + .8 : -4.9, .2]), cam: 'plasmido' },
      { id: 'enzima', n: 'Enzima de restricción', p: () => zonaP(() => [-2.2, CY + R0 + .9, .8]), cam: 'plasmido' },
      { id: 'bacteria', n: 'Bacteria', p: () => enPlasmido() ? [XB, -999, 0] : [XB - 2.4, 1.9, .4], cam: 'bacteria' },
      { id: 'insulina', n: 'Insulina', p: () => [XR + 4.7, 2.7, 1.8], cam: 'biorreactor' }],
    controles: [
      { id: 'enzima', t: 'o', n: 'Enzima de restricción', op: [['correcta', 'EcoRI (GAATTC)'], ['otra', 'HindIII (AAGCTT)']] },
      { id: 'cortar', t: 'b', n: '1 · Cortar', pri: 1 }, { id: 'pegar', t: 'b', n: '2 · Pegar (ligasa)' }, { id: 'introducir', t: 'b', n: '3 · Introducir en la bacteria' }, { id: 'cultivar', t: 'b', n: '4 · Cultivar' },
      { id: 'reiniciar', t: 'b', n: 'Empezar de nuevo' }],
    poner(k, v) {
      if (k === 'reiniciar') { reiniciarTodo(); audio.efecto('clic'); return true; }
      if (k === 'enzima') { if (cambiarEnzima(proc, v)) { val.enzima = v; prep = preparar(v); reiniciarAnim(); audio.efecto('toque'); return true; } return; }
      if (k === 'cortar' || k === 'pegar' || k === 'introducir' || k === 'cultivar') return hacer(k);
    },
    estado() { const m = actual(); return { paso: proc.paso, enzima: val.enzima, cortado: proc.cortado, pegado: proc.pegado, introducido: proc.introducido, bacterias: Math.round(m.bacterias), insulina: m.insulina, exito: m.exito, horas: proc.horas, cultivando: proc.cultivando, compatibles: prep.compatibles }; },
    lecturas() {
      const m = actual(), pasos = ['plásmido cerrado', 'ADN cortado', 'gen pegado', 'dentro de la bacteria', 'cultivando'], e = ENZIMAS[val.enzima];
      return [['Paso', `${proc.paso} · ${pasos[proc.paso]}`], ['Enzima', `${e.n}: ${e.sitio.slice(0, 1)}↓${e.sitio.slice(1)}`], ['Plásmido', proc.pegado ? `recombinante (${PLASMIDO.length + prep.inserto.length} pb)` : proc.cortado ? `abierto (${PLASMIDO.length} pb)` : `cerrado (${PLASMIDO.length} pb)`], ['Bacterias', proc.introducido ? `${(m.bacterias / 1e9).toLocaleString('es-PA', { maximumFractionDigits: 3 })} mil millones/L` : '0'], ['Insulina', `${fmt(m.insulina / 1000, 1)} mg/L`], ['Tiempo de cultivo', `${fmt(proc.horas, 1)} h`]];
    },
    grafica: {
      titulo: 'Cultivo: bacterias e insulina (relativas al máximo)', leyenda: [['Bacterias', '#7fe0a8'], ['Insulina', '#7ab8ff'], ['Umbral de éxito', '#ffd34a']],
      dibujar(g, w, h) {
        const X = t => 28 + t / HORAS_MAX * (w - 36), Yg = v => h - 16 - v * (h - 24);
        g.strokeStyle = 'rgba(160,190,255,.2)'; g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1;
        for (const v of [0, .5, 1]) { g.beginPath(); g.moveTo(28, Yg(v)); g.lineTo(w - 4, Yg(v)); g.stroke(); g.fillText(Math.round(v * 100) + ' %', 0, Yg(v) + 3); } for (let t = 0; t <= 12; t += 4) g.fillText(t + ' h', X(t) - 8, h - 3);
        g.setLineDash([4, 3]); g.strokeStyle = '#ffd34a'; g.beginPath(); g.moveTo(28, Yg(UMBRAL_INSULINA / insu(CULTIVO.K))); g.lineTo(w - 4, Yg(UMBRAL_INSULINA / insu(CULTIVO.K))); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#7fe0a8'; g.lineWidth = 2.4; g.beginPath(); for (let t = 0; t <= HORAS_MAX; t += .2) g.lineTo(X(t), Yg(crecimiento(t) / CULTIVO.K)); g.stroke();
        if (proc.cultivando) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(proc.horas), Yg(crecimiento(proc.horas) / CULTIVO.K), 4.5, 0, 7); g.fill(); }
      }
    },
    alIr(k) {
      vista = k; const mic = k !== 'inicio' && k !== 'plasmido'; esc.dof.uniforms.uAp.value = mic ? 0 : .3; esc.bloom.strength = k === 'biorreactor' ? .25 : k === 'bacteria' ? .25 : .5; esc.fin.uniforms.uExp.value = k === 'bacteria' ? .9 : 1; esc.fin.uniforms.uVin.value = k === 'biorreactor' ? .55 : .7;
      esc.fin.uniforms.uSat.value = 1.06;
    },
    foco: () => esc.orb.d,
    sobre(ray) { return !!ray.intersectObjects(hits.concat(zb.children.filter(o => o.userData.id), cuba.children.filter(o => o.userData.id), rack.children.filter(o => o.userData.id)))[0]; },
    tocar(ray) {
      const cand = [...hits, ...zb.children.filter(o => o.userData.id), ...cuba.children.filter(o => o.userData.id), ...rack.children.filter(o => o.userData.id)];
      const h = ray.intersectObjects(cand)[0]; if (!h) return; audio.efecto('toque'); const id = h.object.userData.id; return id === 'biorreactor' ? 'insulina' : id;
    },
    tick(dt, t) {
      motas.userData.u.t.value = t; const x = esc.camara.position.x; zp.visible = x < 20; zb.visible = x > 20 && x < 60; zr.visible = x > 60;
      // línea de tiempo de las acciones
      if (S.tCorte >= 0) S.tCorte += dt; if (S.tPega >= 0) S.tPega += dt; if (S.tIntro >= 0) S.tIntro += dt; if (S.intento >= 0) { S.intento += dt; if (S.intento > 2.2) S.intento = -1; }
      S.ab = proc.cortado ? suave(1, 2.2, S.tCorte < 0 ? 9 : S.tCorte) : 0; S.gc = proc.cortado && prep.inserto ? suave(1, 2.4, S.tCorte < 0 ? 9 : S.tCorte) : 0; S.up = proc.pegado ? suave(.2, 2.8, S.tPega < 0 ? 9 : S.tPega) : 0;
      avanzar(proc, dt * 1.2); const m = actual();
      if (zp.visible) {
        colocarHelice(t);
        const tc = S.tCorte;
        // enzimas: entran, muerden y se van
        const sitios = [[0, 0], [1, 1], [2, 2]];
        enz.forEach((g, k) => {
          const on = proc.cortado && tc >= 0 && tc < 3.6 && (k === 0 || prep.inserto); g.visible = on; if (!on) return;
          const fl = suave(0, .9, tc) * (1 - suave(2.6, 3.5, tc)), mord = suave(.95, 1.25, tc) * (1 - suave(1.9, 2.3, tc));
          if (k === 0) { const th = Math.PI / 2 - (val.enzima === 'otra' ? -DT * iH * 0 : 0) - (val.enzima === 'otra' ? iH : 0) * -DT; const jj = val.enzima === 'otra' ? iH - Np : 0, a = Math.PI / 2 - (jj) * DT; p1.set(R0 * Math.cos(a), CY + R0 * Math.sin(a), 0); g.position.set(p1.x + (1 - fl) * 3.5, p1.y + (1 - fl) * 3.2, p1.z + .0); g.rotation.z = a - Math.PI / 2; }
          else g.position.set(((k === 1 ? 3.5 : 19.5) - 13.5) * SP + (k === 1 ? -1 : 1) * (1 - fl) * 3.5, -4.0 + (1 - fl) * 2.5 + S.gc * .55, 0), g.rotation.z = 0;
          g.jaws[0].position.y = .02 + .55 * (1 - mord) * (fl > .5 ? 1 : 1) * .5 + (1 - fl) * .4; g.jaws[1].position.y = -g.jaws[0].position.y; g.scale.setScalar(.55 + .25 * fl);
        });
        // ligasa
        const tp = S.tPega, lg = proc.pegado && tp >= 0 && tp < 4.2; ligasa.visible = lg; luzL.intensity = 0;
        if (lg) { const k = suave(.3, 1.2, tp) * (1 - suave(3.2, 4.1, tp)); const a = Math.PI / 2 - (4.5 + 8) * 0 * DT1; p1.set(0, CY + R1, 0); ligasa.position.set(p1.x, p1.y, 0); ligasa.rotation.set(0, 0, 0); ligasa.scale.setScalar(Math.max(.01, k * .9)); luzL.position.set(p1.x, p1.y + .4, 1.5); luzL.intensity = k * 14 * (1 + Math.sin(t * 14) * .2); }
        // rótulos
        const r = S.up > .5 ? 1 : 0, topY = CY + (r ? R1 : R0);
        eP.position.set(0, CY - .2, .4); eP.visible = !r || true; eS.visible = S.up < .5 && !proc.cortado; eS.position.set(0, CY + R0 - .95, .6);
        eSH.visible = val.enzima === 'otra' && !proc.cortado; eSH.position.set(-iH * 0 + (Math.cos(Math.PI / 2 + (Np - iH + 2.5 - 2.5) * DT) * R0) * 1.28, CY + Math.sin(Math.PI / 2 + (Np - iH) * DT) * R0 * 1.28, .6);
        eG.visible = S.up < .5; eG.position.set(0, -4.0 - .9, .5); eC.visible = !!(proc.cortado && S.up < .1 && prep.inserto && S.ab > .8); eC.position.set(0, CY + R0 - 1.1, .8);
        eE.visible = val.enzima === 'correcta' && enz[0].visible; eH.visible = val.enzima === 'otra' && enz[0].visible; (eE.visible ? eE : eH).position.copy(enz[0].position).add(p1.set(0, 1.2, 0));
        eL.visible = ligasa.visible && ligasa.scale.x > .3; eL.position.set(0, CY + R1 + 1.3, .5); eX.visible = S.intento > 0 && S.intento < 1.8; eX.position.set(0, CY + R0 + .9, 1);
      }
      if (zb.visible) {
        const u = S.tIntro; cel.rotation.z = Math.sin(t * .15) * .06; cel.position.y = .1 + Math.sin(t * .4) * .08;
        const ent = proc.introducido ? suave(0, 2.6, u < 0 ? 9 : u) : 0; entra.visible = proc.introducido && ent < 1 && u >= 0; if (entra.visible) { entra.position.set(mez(-5, -.6, ent), mez(3.2, .1, ent), mez(1.8, 0, ent)); entra.rotation.set(t * 2, t * 1.3, 0); }
        const nRec = proc.introducido ? Math.min(5, 1 + Math.floor(Math.log10(Math.max(1, m.bacterias / CULTIVO.N0)) * 1.2)) : 0; rec.forEach((r, i) => { r.m.visible = ent >= 1 && i < nRec; r.m.position.set(r.p.x + Math.sin(t * .3 + r.f) * .15, r.p.y + Math.sin(t * .4 + r.f * 2) * .1, r.p.z); r.m.rotation.set(t * .5 + r.f, t * .3, 0); });
        pls.forEach((p, i) => { p.position.y += Math.sin(t * .5 + i * 2) * .0015; p.rotation.x += dt * .2; });
        const nIn = proc.cultivando ? Math.min(NI, Math.round(m.insulina / insu(CULTIVO.K) * NI * 3)) : 0; for (let i = 0; i < NI; i++) { const o = insP[i]; if (i >= nIn) { insM.setMatrixAt(i, ZERO); continue; } o.p.addScaledVector(o.v, dt * (.3 + Math.sin(o.f + t) * .1)); if (Math.abs(o.p.x) > 1.5 || Math.abs(o.p.y) > .95 || Math.abs(o.p.z) > .95) { o.v.multiplyScalar(-1); } insM.setMatrixAt(i, matriz(o.p.x, o.p.y + .1, o.p.z, 0, 0, 0, 1 + Math.sin(t * 3 + o.f) * .15)); }
        insM.instanceMatrix.needsUpdate = true; insM.boundingSphere = null;
        const nF = proc.cultivando ? Math.round(NF * Math.min(1, Math.log10(Math.max(1, m.bacterias / CULTIVO.N0)) / 6)) : 0; for (let i = 0; i < NF; i++) { const o = fp[i]; fon.setMatrixAt(i, i >= nF ? ZERO : matriz(o.x + Math.sin(t * .1 + o.f) * .4, o.y + Math.cos(t * .12 + o.f) * .3, o.z, 0, 0, o.r + t * .03, o.s)); } fon.instanceMatrix.needsUpdate = true; fon.boundingSphere = null;
        eB.position.set(-.6, 1.95, .4); eN.visible = true; eN.position.set(-1.8, -1.9, .8); const r0 = rec.find(r => r.m.visible); eRc.visible = !!r0; if (r0) eRc.position.set(r0.m.position.x + .2, r0.m.position.y - 1.15, 1); eIn.visible = nIn > 3; eIn.position.set(2.4, 1.8, .6);
      }
      if (zr.visible) {
        const d = proc.introducido ? Math.min(1, Math.log10(Math.max(1, m.bacterias / CULTIVO.N0)) / 6 * (proc.cultivando ? 1 : 0) + .05) : 0; cultU.uT.value = t; cultU.uD.value = mez(cultU.uD.value, d, 1 - Math.exp(-dt * 3)); cultU.uI.value = m.insulina / insu(CULTIVO.K); cultU.uA.value = proc.cultivando ? .6 + .4 * Math.min(1, d * 2) : .1; luzV.intensity = 6 + d * 8;
        vials.forEach((v, i) => { const f = lim(m.insulina / UMBRAL_INSULINA * .5 - i * .1, 0, 1); v.scale.y = mez(v.scale.y, Math.max(.001, f * .8), 1 - Math.exp(-dt * 3)); });
        eR.position.set(0, 8.3, 0); eV.position.set(4.7, 2.7, 1.8); eP2.position.set(0, VY + 1.5, VZ + .5);
        tPan -= dt; if (tPan <= 0) { tPan = .25; const { g, c } = pantT.userData; g.fillStyle = '#071017'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#8dffb8'; g.font = '700 26px ui-monospace,monospace'; g.fillText('BIORREACTOR · 37 °C · pH 7.0', 14, 34); g.strokeStyle = '#1f3a2a'; g.lineWidth = 1; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(30, 60 + k * 50); g.lineTo(c.width - 10, 60 + k * 50); g.stroke(); } g.strokeStyle = '#7fe0a8'; g.lineWidth = 3; g.beginPath(); for (let h = 0; h <= HORAS_MAX; h += .25) { const xx = 30 + h / HORAS_MAX * (c.width - 40), yy = 260 - crecimiento(h) / CULTIVO.K * 190; h === 0 ? g.moveTo(xx, yy) : g.lineTo(xx, yy); } g.stroke(); if (proc.cultivando) { g.fillStyle = '#fff'; g.beginPath(); g.arc(30 + proc.horas / HORAS_MAX * (c.width - 40), 260 - m.bacterias / CULTIVO.K * 190, 6, 0, 7); g.fill(); } g.fillStyle = '#c8f0ff'; g.font = '600 22px ui-monospace,monospace'; g.fillText(`${fmt(proc.horas, 1)} h · insulina ${fmt(m.insulina / 1000, 1)} mg/L`, 14, 300); pantT.needsUpdate = true; }
      }
    }
  };
  function zonaP(f) { return enPlasmido() ? f() : [XB, -999, 0]; }
}
