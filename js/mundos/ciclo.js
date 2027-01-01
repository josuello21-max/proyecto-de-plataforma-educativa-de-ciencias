// Aparatos reproductores como modelos anatómicos escolares de museo (solo órganos internos, sobre pedestal),
// el ciclo de 28 días y, al microscopio, cómo se previene la transmisión del VIH.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, fmt, suave, organico, texturaPunto, instancias, lienzo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { DIAS, OVULACION, VARIACION, estrogeno, progesterona, lh, endometrio, fase, ovuloVisible, foliculo, cuerpoLuteo, riesgo, entran } from '../modelos/ciclo.js';

const SEG_POR_DIA = 1.2;

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(37), Y = V(0, 1, 0);
  escena.background = C(0x0c1216); escena.add(fondo(0x0a1014, 0x24424a, 0x4a3224, .85));
  escena.environment = esc.entorno({ arriba: 0xc8d8dc, abajo: 0x3a2418, luces: [[5, 8, 9, 6, 5, 0xfff2e4, 14], [-9, 4, 4, 3, 8, 0xa8d8ff, 6], [8, -1, -5, 6, 3, 0xffb070, 5]], fuerza: .55 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0dc, 2.5); L.position.set(-4, 8, 9); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 2, far: 28 }); L.shadow.bias = -.0008; L.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x7ac8ff, 1.4); contra.position.set(6, 4, -6); escena.add(L, contra, new THREE.HemisphereLight(0xe0ecff, 0x40241a, .45));
  esc.bloom.strength = .24; esc.bloom.threshold = 1.08; esc.fin.uniforms.uVin.value = .68; esc.dof.uniforms.uAp.value = .13;

  const museo = new THREE.Group(), fem = new THREE.Group(), masc = new THREE.Group(), prev = new THREE.Group(); prev.position.x = 40; escena.add(museo, fem, masc, prev);
  const curva = p => new THREE.CatmullRomCurve3(p.map(q => q.isVector3 ? q : V(...q)), false, 'centripetal');
  const marcar = (o, id) => { o.traverse(h => { h.userData.id ??= id; }); return o; };
  const pieza = (g, geo, mat, id, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.id = id; if (p) m.position.set(...p); g.add(m); return m; };
  /** Tubo de radio variable; con `desde`/`hasta` queda abierto, como un corte. */
  function tuboVar(c, rf, seg, lados, desde = 0, hasta = Math.PI * 2, recto = false) {
    const F = c.computeFrenetFrames(seg, false), pos = [], idx = [], p = V(), N = V(), B = V(), T = V();
    for (let i = 0; i <= seg; i++) { const s = i / seg; c.getPointAt(s, p); if (recto) { c.getTangentAt(s, T); N.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); B.crossVectors(T, N); } else { N.copy(F.normals[i]); B.copy(F.binormals[i]); } const r = rf(s); for (let j = 0; j <= lados; j++) { const a = mez(desde, hasta, j / lados); pos.push(p.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, p.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, p.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function cartel(txt, { tam = .34, color = '#fff4e4', ancho = 512 } = {}) {
    const t = lienzo(ancho, 96, (g, w, h) => { g.font = '700 54px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,10,12,.85)'; g.strokeText(txt, w / 2, h / 2, w - 16); g.fillStyle = color; g.fillText(txt, w / 2, h / 2, w - 16); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * ancho / 96, tam, 1); s.renderOrder = 9; return s;
  }
  const guia = (g, a, b) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(...a), V(...b)]), new THREE.LineBasicMaterial({ color: 0xffe8c8, transparent: true, opacity: .65 })); g.add(l); return l; };

  // ═════ Sala: pedestal de madera, soporte de latón y placa ═════
  const madera = organico(0x4a2a18, { borde: 0xb07848, fb: .25, rug: .3, capa: 1, relieve: .012, escala: 3 }), laton = new THREE.MeshPhysicalMaterial({ color: 0xc89c50, metalness: 1, roughness: .26, clearcoat: .6 });
  const perfil = [[0, -.5], [3.5, -.5], [3.55, -.4], [3.35, -.3], [3.3, .2], [3.45, .3], [3.4, .42], [0, .42]].map(p => new THREE.Vector2(...p));
  const base = pieza(museo, new THREE.LatheGeometry(perfil, 96), madera, null, [0, -3.75, -.2]); base.scale.z = .52;
  { const aro = pieza(museo, new THREE.TorusGeometry(3.32, .035, 10, 120).rotateX(Math.PI / 2), laton, null, [0, -3.5, -.2]); aro.scale.z = .52; }
  const tabla = pieza(museo, new THREE.BoxGeometry(40, .3, 12), new THREE.MeshStandardMaterial({ color: 0x1a2226, roughness: .55 }), null, [0, -4.4, -1]); tabla.castShadow = false;
  const soporte = pieza(museo, new THREE.CylinderGeometry(.06, .08, 1, 16), laton, null, [0, -2.8, -.3]);
  const placaT = lienzo(1024, 160, () => { });
  const placa = pieza(museo, new THREE.PlaneGeometry(3.1, .48), new THREE.MeshStandardMaterial({ map: placaT, metalness: .55, roughness: .38, emissive: 0xffffff, emissiveMap: placaT, emissiveIntensity: .12 }), null, [0, -3.72, 1.63]); placa.castShadow = false;
  function grabar(txt) { const { g, c } = placaT.userData; const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#e8c884'); gr.addColorStop(1, '#a87c38'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#6a4a18'; g.lineWidth = 6; g.strokeRect(12, 12, c.width - 24, c.height - 24); g.fillStyle = '#2a1a08'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Figtree, sans-serif'; g.fillText(txt, c.width / 2, 66); g.font = '500 32px Figtree, sans-serif'; g.fillText('Modelo anatómico escolar · órganos internos', c.width / 2, 118); placaT.needsUpdate = true; }
  // Campana de vidrio con un virus: entrada a la vista de prevención
  const campana = new THREE.Group(); campana.position.set(4.2, -3.05, .3); museo.add(campana);
  { pieza(campana, new THREE.CylinderGeometry(.62, .7, .35, 40), madera, 'proteccion', [0, -.55, 0]); pieza(campana, new THREE.CylinderGeometry(.04, .04, .45, 8), laton, 'proteccion', [0, -.18, 0]);
    const vid = new THREE.MeshPhysicalMaterial({ color: 0x182a30, transparent: true, opacity: .16, roughness: .02, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false });
    const d = pieza(campana, new THREE.SphereGeometry(.56, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), vid, 'proteccion', [0, .12, 0]); d.castShadow = false; const c = pieza(campana, new THREE.CylinderGeometry(.56, .56, .5, 32, 1, true), vid, 'proteccion', [0, -.13, 0]); c.castShadow = false;
    const et = cartel('Prevención', { tam: .26, ancho: 384 }); et.position.set(0, -.98, .6); campana.add(et); }
  const motas = polvo(220, [14, 9, 7], 0xffe8c0, .025, .35); motas.position.y = -4; museo.add(motas);

  // ═════════ Aparato reproductor femenino (corte frontal) ═════════
  const YB = -.6, YT = 1.0, WT = .85, CANAL = .075;
  const anchoCav = y => y <= YB ? CANAL : CANAL + (WT - CANAL) * Math.pow(lim((y - YB) / (YT - YB), 0, 1), 1.55);
  const techo = x => YT - .14 * Math.max(0, 1 - (x / WT) ** 2);
  const contorno = [];   // cavidad: lado izquierdo (baja), lado derecho (sube), techo (de derecha a izquierda)
  for (let i = 0; i <= 60; i++) { const y = mez(YT, -1.62, i / 60); contorno.push({ x: -anchoCav(y), y, lado: -1 }); }
  for (let i = 0; i <= 60; i++) { const y = mez(-1.62, YT, i / 60); contorno.push({ x: anchoCav(y), y, lado: 1 }); }
  for (let i = 1; i < 30; i++) { const x = mez(WT, -WT, i / 30); contorno.push({ x, y: techo(x), lado: 0 }); }
  const distCav = (x, y) => { const dentro = y > -1.7 && Math.abs(x) < anchoCav(y) && y < techo(x); let d = 9; for (let i = 0; i < contorno.length; i++) { const a = contorno[i], b = contorno[(i + 1) % contorno.length], vx = b.x - a.x, vy = b.y - a.y, h = lim(((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1); d = Math.min(d, Math.hypot(x - a.x - vx * h, y - a.y - vy * h)); } return dentro ? -d : d; };
  const uteroF = (x, y, z) => {
    let d = elip(x, y, z, 0, .82, 0, 1.38, .82, .72);
    d = smin(d, caps(x, y, z * 1.45, [0, .7, 0], [0, -.55, 0], 1.0, .5), .4);
    d = smin(d, caps(x, y, z * 1.15, [0, -.5, 0], [0, -1.5, 0], .48, .44), .2);
    return smax(d, -1.66 - y, .1);
  };
  const col = C(0), c2 = C(0);
  const uteroColor = (x, y, z, nx, ny, nz) => {
    const dc = distCav(x, y);
    if (z > -.06 && nz > .55) {   // cara del corte: miometrio con fibras musculares y borde de serosa
      const borde = -uteroF(x, y, -.03), fibra = ruido(dc * 26 + ruido(x * 3, y * 3) * 2.5, Math.atan2(y - .2, x) * 5, 3);
      col.set(0xc25a62).lerp(c2.set(0x8e2e40), lim(.5 + fibra * .9, 0, 1)); col.lerp(c2.set(0xd9808a), suave(.12, .3, dc) * suave(.6, .3, dc) * .35);
      col.lerp(c2.set(0xf0b8a8), suave(.085, .03, borde)); col.lerp(c2.set(0x7a2030), suave(.05, .01, dc));
    } else if (dc < .05 && z > -.53) col.set(0x8a2c3c);
    else col.set(0xd88086).lerp(c2.set(0xe8a49a), lim(fbm(x * 2.5, y * 2.5, z * 2.5, 3) + .4, 0, 1));
    return col;
  };
  const pielM = organico(0xffffff, { vc: true, borde: 0xffd0c0, fb: .16, rug: .33, capa: .85, relieve: .008, escala: 16 }); pielM.emissive.set(0x180404); pielM.emissiveIntensity = .4;
  const utero = pieza(fem, mallaSDF((x, y, z) => { let d = smax(uteroF(x, y, z), z, .04); if (d < .1) d = smax(d, -Math.max(distCav(x, y), -.52 - z), .02); return d; }, [-1.55, -1.75, -.85], [1.55, 1.75, .07], .03, uteroColor), pielM, 'utero');
  pieza(fem, new THREE.ShapeGeometry(new THREE.Shape(contorno.map(p => new THREE.Vector2(p.x, p.y)))), new THREE.MeshStandardMaterial({ color: 0x4a1622, roughness: .8 }), 'utero', [0, 0, -.515]).castShadow = false;
  // Vagina (conducto interno, cortado): termina dentro del soporte
  const vagM = organico(0xc86c78, { borde: 0xffc0c0, fb: .3, lado: THREE.DoubleSide, relieve: .025, escala: 9 });
  pieza(fem, tuboVar(curva([[0, -1.5, -.1], [.01, -1.9, -.12], [.06, -2.35, -.16]]), s => mez(.34, .28, s), 24, 24, Math.PI * .5, Math.PI * 1.5, true), vagM, 'utero');
  for (const s of [-1, 1]) pieza(fem, new THREE.TubeGeometry(curva([[s * .34, -1.5, -.06], [s * .33, -1.95, -.09], [s * .33, -2.38, -.15]]), 24, .055, 10), vagM, 'utero');

  // Endometrio: banda que crece y se desprende
  const NC = contorno.length, endoPos = new Float32Array(NC * 3 * 3), endoCol = new Float32Array(NC * 3 * 3), endoUv = new Float32Array(NC * 3 * 2), endoIdx = [];
  for (let i = 0; i < NC; i++) { const j = (i + 1) % NC, o = i * 3, p = j * 3; endoIdx.push(o, o + 1, p, o + 1, p + 1, p, o + 1, o + 2, p + 1, o + 2, p + 2, p + 1); }
  let largoC = 0; for (let i = 0; i < NC; i++) { const a = contorno[i], b = contorno[(i + NC - 1) % NC]; if (i) largoC += Math.hypot(a.x - b.x, a.y - b.y); for (let k = 0; k < 3; k++) { endoUv.set([largoC, k ? 1 : 0], (i * 3 + k) * 2); const c = C([0xb03048, 0xf06a78, 0x8a2438][k]); endoCol.set([c.r, c.g, c.b], (i * 3 + k) * 3); } }
  const endoG = new THREE.BufferGeometry(); endoG.setAttribute('position', new THREE.BufferAttribute(endoPos, 3)); endoG.setAttribute('color', new THREE.BufferAttribute(endoCol, 3)); endoG.setAttribute('uv', new THREE.BufferAttribute(endoUv, 2)); endoG.setIndex(endoIdx);
  const uGl = { value: 0 }, endoM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .9, side: THREE.DoubleSide, emissive: 0x3a0610, emissiveIntensity: .5 });
  endoM.onBeforeCompile = sh => { sh.uniforms.uGl = uGl; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;uniform float uGl;').replace('#include <color_fragment>', `#include <color_fragment>
    float w=sin(vE.x*62.+sin(vE.y*19.)*1.9*uGl);float g=smoothstep(.72,.96,w)*smoothstep(.06,.2,vE.y)*smoothstep(.97,.75,vE.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.62,.55),g*(.25+.65*uGl));`); };
  const endoMalla = pieza(fem, endoG, endoM, 'utero'); endoMalla.frustumCulled = false; endoMalla.castShadow = false;
  let mmVis = -1, ragVis = -1;
  function formarEndometrio(mm, rag) {
    if (Math.abs(mm - mmVis) < .02 && Math.abs(rag - ragVis) < .02) return; mmVis = mm; ragVis = rag;
    const t = .035 + mm * .027;
    contorno.forEach((p, i) => {
      const tl = Math.min(t, anchoCav(p.y) * .82), sucio = rag * (ruido(i * .45, 3) * .6 + ruido(i * 1.3, 9) * .4) * .09;
      let x, y; const e = Math.max(.012, tl + sucio);
      if (p.lado) { x = p.lado * Math.max(.012, anchoCav(p.y) - e); y = Math.min(p.y, techo(x) - Math.max(.03, t + sucio)); }
      else { const wi = WT - Math.min(t, WT * .82); x = p.x * wi / WT; y = techo(p.x) - Math.max(.03, t + sucio); }
      endoPos.set([p.x, p.y, -.035, x, y, -.015, x, y, -.5], i * 9);
    });
    endoG.attributes.position.needsUpdate = true; endoG.computeVertexNormals();
  }
  // Sangrado menstrual: fragmentos del endometrio que bajan por el cuello
  const NS = 70, sangre = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), organico(0xa81828, { borde: 0xff7070, fb: .4, brillo: .15 }), NS); sangre.frustumCulled = false; fem.add(sangre);
  const sg = Array.from({ length: NS }, () => ({ u: R(), x: R() * 2 - 1, y: R(), r: .018 + R() * .035 }));

  // Trompas (abiertas por delante), franjas y ligamentos
  const trompaM = organico(0xd8747c, { borde: 0xffd0c4, fb: .3, rug: .32, capa: .85, relieve: .012, escala: 13 }), luzM = organico(0x9a3a4c, { borde: 0xe88890, fb: .3, lado: THREE.DoubleSide, relieve: .04, escala: 18 });
  const rutaTrompa = [-1, 1].map(s => curva([[s * .74, .9, -.22], [s * 1.28, 1.2, -.2], [s * 2.0, 1.55, -.18], [s * 2.8, 1.45, -.15], [s * 3.28, .98, -.08], [s * 3.22, .45, .02]]));
  rutaTrompa.forEach(c => {
    const r = s => mez(.1, .23, suave(.25, .95, s)) + suave(.9, 1, s) * .08;
    pieza(fem, tuboVar(c, r, 90, 20, Math.PI * .5, Math.PI * 1.5, true), trompaM, 'trompa');
    pieza(fem, tuboVar(c, s => r(s) * .8, 90, 20, Math.PI * .5, Math.PI * 1.5, true), luzM, 'trompa');
    const p = V(), T = V(), N = V(), B = V();
    for (const dz of [1, -1]) { const pts = []; for (let i = 0; i <= 60; i++) { const s = i / 60; c.getPointAt(s, p); c.getTangentAt(s, T); N.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); B.crossVectors(T, N); pts.push(p.clone().addScaledVector(B, dz * r(s) * .9)); } pieza(fem, new THREE.TubeGeometry(curva(pts), 120, .038, 8), trompaM, 'trompa'); }
    const fin = c.getPointAt(1), tg = c.getTangentAt(1), n1 = V(0, 0, 1), n2 = V().crossVectors(tg, n1).normalize();
    for (let i = 0; i < 13; i++) { const a = mez(Math.PI * .45, Math.PI * 1.55, i / 12) + Math.PI, l = .28 + R() * .22, dir = n2.clone().multiplyScalar(Math.sin(a)).addScaledVector(n1, Math.cos(a)), p0 = fin.clone().addScaledVector(dir, .26), p1 = p0.clone().addScaledVector(tg, l * .55).addScaledVector(dir, .1), p2 = p1.clone().addScaledVector(tg, l * .45).addScaledVector(dir, -.02 + R() * .08); const cv = curva([p0, p1, p2]); pieza(fem, tuboVar(cv, s => mez(.055, .016, s), 12, 8), trompaM, 'trompa'); pieza(fem, new THREE.SphereGeometry(.017, 8, 6), trompaM, 'trompa', p2.toArray()); }
  });
  const ligM = organico(0xe8cdb8, { borde: 0xfff0e0, fb: .35, rug: .5 });
  for (const s of [-1, 1]) pieza(fem, new THREE.TubeGeometry(curva([[s * 1.05, .55, -.35], [s * 1.5, .15, -.3], [s * 1.95, -.08, -.25]]), 24, .06, 10), ligM, 'ovario');

  // Ovarios en corte: folículos y cuerpo lúteo
  const OV = [V(-2.34, -.17, -.05), V(2.34, -.17, -.05)];
  const ovF = (x, y, z) => smax(elip(x, y, z, 0, 0, 0, .74, .52, .46) + fbm(x * 5, y * 5, z * 5, 3) * .035, z, .03);
  const ovColor = (x, y, z, nx, ny, nz) => {
    if (z > -.04 && nz > .6) { const b = -elip(x, y, 0, 0, 0, 0, .74, .52, .46); col.set(0xe2a090).lerp(c2.set(0xc47070), lim(.5 + ruido(x * 9, y * 14, 2), 0, 1)); col.lerp(c2.set(0xf4d8c4), suave(.09, .04, b)); col.lerp(c2.set(0xa84450), suave(.2, 0, Math.hypot(x - .25, (y + .22) * 1.6)) * .7); }
    else col.set(0xe8c0b0).lerp(c2.set(0xd89890), lim(fbm(x * 6, y * 6, z * 6, 3) + .5, 0, 1));
    return col;
  };
  const ovG = mallaSDF(ovF, [-.85, -.62, -.55], [.85, .62, .08], .022, ovColor);
  const memb = organico(0x9a4a78, { borde: 0xf0b8d8, fb: .4, rug: .35 }), liq = organico(0xf2dcb0, { borde: 0xffffff, fb: .5, rug: .15 }), ovoM = organico(0xffe8a8, { borde: 0xffffff, fb: .8, brillo: .28 });
  const disco = (r, h = .02) => new THREE.SphereGeometry(r, 32, 16).scale(1, 1, h / r);
  function hacerFoliculo() { const g = new THREE.Group(); pieza(g, new THREE.TorusGeometry(1, .13, 10, 40), memb, 'ovario', [0, 0, .02]); pieza(g, disco(1, .14), organico(0xc878a8, { borde: 0xffc8e8, fb: .35 }), 'ovario'); const antro = pieza(g, disco(.66, .17), liq, 'ovario', [-.06, .06, .04]); const ovo = pieza(g, new THREE.SphereGeometry(.2, 18, 14), ovoM, 'ovario', [.34, -.34, .19]); pieza(g, new THREE.TorusGeometry(.25, .05, 8, 24), memb, 'ovario', [.34, -.34, .19]); g.userData = { antro, ovo }; return g; }
  OV.forEach((p, k) => {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.z = k ? -.25 : .25; fem.add(g); pieza(g, ovG, pielM, 'ovario');
    for (const [x, y, r] of [[-.5, .08, .035], [-.42, .24, .03], [-.22, .34, .045], [.08, .37, .03], [.36, .28, .055], [.52, .06, .032], [-.48, -.14, .05], [-.3, -.3, .036], [.02, -.37, .03], [.5, -.14, .04], [-.28, .18, .075], [.4, .14, .03], [-.02, .24, .028]]) { pieza(g, new THREE.TorusGeometry(r, r * .28, 8, 20), memb, 'ovario', [x, y, .012]); pieza(g, disco(r, .03), liq, 'ovario', [x, y, .004]); pieza(g, new THREE.SphereGeometry(r * .42, 10, 8), ovoM, 'ovario', [x, y, .025]); }
  });
  const ovAct = new THREE.Group(); ovAct.position.copy(OV[0]); ovAct.rotation.z = .25; fem.add(ovAct);
  const fol = hacerFoliculo(); ovAct.add(fol);
  const FOL = V(.14, -.07, .03);
  const luteoG = mallaSDF((x, y, z) => { const a = Math.atan2(y, x); return smax(elip(x, y, z, 0, 0, 0, 1, .92, .34) - Math.sin(a * 11) * .075 - ruido(x * 5, y * 5, z * 5) * .07, -z - .1, .05); }, [-1.2, -1.15, -.2], [1.2, 1.15, .45], .055, (x, y) => col.set(0xf6b822).lerp(c2.set(0xffe070), lim(.4 + ruido(x * 8, y * 8), 0, 1)).lerp(c2.set(0xc86820), suave(.35, .1, Math.hypot(x, y))));
  const luteoM = organico(0xffffff, { vc: true, borde: 0xfff0a0, fb: .35, rug: .4 }); const luteo = pieza(ovAct, luteoG, luteoM, 'ovario', FOL.toArray());
  // Óvulo liberado, con su corona de células
  const ovulo = new THREE.Group(); fem.add(ovulo);
  { pieza(ovulo, new THREE.SphereGeometry(.085, 24, 18), ovoM, 'trompa'); const cor = instancias(new THREE.IcosahedronGeometry(.03, 1), organico(0xf8c8c0, { borde: 0xffffff, fb: .6, brillo: .12 }), 40, i => { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), f = i * 2.4; return matriz(Math.cos(f) * r * .12, y * .12, Math.sin(f) * r * .12); }, { sombra: false }); ovulo.add(cor); }
  const haloO = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffe090, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending })); haloO.scale.setScalar(.75); ovulo.add(haloO);
  const salida = OV[0].clone().add(FOL.clone().applyAxisAngle(V(0, 0, 1), .25)).add(V(0, 0, .15));
  const viaOvulo = curva([salida, V(-2.75, .45, .3), ...[.97, .86, .72, .58, .45, .34].map(s => rutaTrompa[0].getPointAt(s).add(V(0, 0, -.02)))]);
  // Rótulos del modelo
  const rotulosF = [['miometrio', [1.6, -1.0, .3], [.72, .0, .02]], ['endometrio', [1.6, -1.55, .3], [.17, -.38, .02]], ['cuello del útero', [1.6, -2.1, .3], [.34, -1.35, .02]]].map(([t, p, q]) => { const s = cartel(t, { tam: .32 }); s.position.set(p[0] + .45, p[1], p[2]); fem.add(s); const l = guia(fem, q, [t.length > 12 ? p[0] - .8 : p[0] - .45, p[1], p[2]]); return [s, l]; });
  const etFol = cartel('folículo', { tam: .3, ancho: 384 }); etFol.position.set(-2.55, -1.08, .4); fem.add(etFol); const guiaFol = guia(fem, [-2.5, -.84, .4], [-2.4, -.25, .12]);
  let etiquetaFol = 'folículo';
  function rotuloFol(t) { if (t === etiquetaFol) return; etiquetaFol = t; const m = etFol.material.map, { g, c } = m.userData; g.clearRect(0, 0, c.width, c.height); g.strokeText(t, c.width / 2, c.height / 2, c.width - 16); g.fillText(t, c.width / 2, c.height / 2, c.width - 16); m.needsUpdate = true; }

  // ═════════ Aparato reproductor masculino (corte esquemático, solo órganos) ═════════
  const T0 = V(-1.75, -.85, 0), RT = [.92, 1.2, .62];
  const tesF = (x, y, z) => smax(elip(x, y, z, 0, 0, 0, ...RT), z, .03);
  const tesColor = (x, y, z, nx, ny, nz) => {
    if (z > -.05 && nz > .6) { const b = -elip(x, y, 0, 0, 0, 0, ...RT), ang = Math.atan2(y, x - .62), tab = Math.abs(Math.sin(ang * 8.5)); col.set(0xd89478).lerp(c2.set(0xc87a68), lim(.5 + ruido(x * 12, y * 12), 0, 1)); col.lerp(c2.set(0xf2dccb), suave(.18, .03, tab) * suave(.1, .3, Math.hypot(x - .62, y))); col.lerp(c2.set(0xf4e6da), Math.max(suave(.12, .08, b), suave(.3, .16, Math.hypot((x - .68) * 1.7, y * .8)))); }
    else col.set(0xf0ddd0).lerp(c2.set(0xd8b4ac), lim(fbm(x * 4, y * 4, z * 4, 3) + .4, 0, 1));
    return col;
  };
  pieza(masc, mallaSDF(tesF, [-1.02, -1.3, -.7], [1.02, 1.3, .08], .028, tesColor), pielM, 'testiculo', T0.toArray());
  const tubM = organico(0xf0b48c, { borde: 0xfff0d8, fb: .45, rug: .35, brillo: .04 });
  for (let k = 0; k < 8; k++) {   // túbulos seminíferos enrollados en cada lobulillo
    const a = mez(1.9, 4.4, k / 7), pts = [], dx = Math.cos(a), dy = Math.sin(a); let D = .2; while (elip(.62 + dx * D, dy * D, 0, 0, 0, 0, ...RT) < -.18 && D < 2) D += .03;
    for (let i = 0; i <= 40; i++) { const u = i / 40, d = mez(.24, D, u), w = (.025 + .12 * u * Math.min(1, D / 1.4)) * Math.sin(i * 1.55 + k); pts.push(V(T0.x + .62 + dx * d - dy * w, T0.y + dy * d + dx * w, .035 + Math.cos(i * 2.3) * .018)); }
    pieza(masc, new THREE.TubeGeometry(curva(pts), 160, .032, 8), tubM, 'testiculo');
  }
  const epiM = organico(0xe89a70, { borde: 0xffe0c0, fb: .4, rug: .35, relieve: .012, escala: 14 });
  const rutaEpi = []; for (let i = 0; i <= 150; i++) { const u = i / 150, y = mez(1.12, -1.15, u), xb = RT[0] * Math.sqrt(Math.max(0, 1 - (y / RT[1]) ** 2 * .8)), amp = mez(.2, .08, u); rutaEpi.push(V(T0.x + xb + .1 + Math.sin(i * .83) * amp * .8, T0.y + y + Math.cos(i * .83) * amp * .45, -.1 + Math.sin(i * .41) * .09)); }
  const cEpi = curva(rutaEpi); pieza(masc, new THREE.TubeGeometry(cEpi, 700, .058, 10), epiM, 'testiculo');
  const cEferente = [[.5, .55, .02], [.45, .95, -.05], [.4, 1.1, -.08]].map(p => V(...p).add(T0)); pieza(masc, new THREE.TubeGeometry(curva(cEferente), 20, .05, 8), epiM, 'testiculo');
  const ductoM = organico(0xe8c0a0, { borde: 0xfff4e4, fb: .45, rug: .3 });
  const finEpi = rutaEpi[rutaEpi.length - 1];
  const cDef = curva([finEpi, V(T0.x + .65, T0.y - 1.32, -.12), V(-.4, -1.7, -.2), V(-.2, -.6, -.3), V(-.1, .8, -.35), V(.45, 1.75, -.65), V(1.45, 1.9, -1.15), V(2.15, 1.35, -1.2), V(2.0, .45, -1.2), V(1.62, -.25, -.85), V(1.52, -.62, -.3)]);
  pieza(masc, new THREE.TubeGeometry(cDef, 240, .075, 12), ductoM, 'testiculo');
  // Vejiga (de referencia), vesículas seminales, próstata y uretra interna
  const vej = pieza(masc, new THREE.SphereGeometry(1, 48, 32).scale(1.02, .9, .72), organico(0x88a8b8, { borde: 0xe0f4ff, fb: .6, opaco: .16 }), null, [1.38, .52, -.35]); vej.castShadow = false;
  const vesM = organico(0xd89aa0, { borde: 0xffd8d8, fb: .4, rug: .4, relieve: .02, escala: 12 });
  const vesF = s => (x, y, z) => { let d = caps(x, y, z, [s * .55, .38, 0], [s * .08, -.3, 0], .2, .1); for (let i = 0; i < 9; i++) { const u = i / 9; d = smin(d, Math.hypot(x - s * mez(.6, .14, u) - Math.sin(i * 2.7) * .12, y - mez(.42, -.22, u) - Math.cos(i * 2.1) * .11, z - Math.sin(i * 4) * .07) - .13, .07); } return d; };
  for (const s of [1, -1]) pieza(masc, mallaSDF(vesF(s), [-.95, -.6, -.35], [.95, .75, .35], .03), vesM, 'testiculo', [1.5 + s * .3, -.05 + (s < 0 ? .05 : 0), -.75]);
  const proF = (x, y, z) => smax(elip(x, y, z, 0, 0, 0, .68, .52, .48) + ruido(x * 7, y * 7, z * 7) * .015, z, .03);
  pieza(masc, mallaSDF(proF, [-.78, -.62, -.56], [.78, .62, .08], .024, (x, y, z, nx, ny, nz) => { if (z > -.05 && nz > .6) { const g = ruido(x * 13, y * 13, 5); col.set(0xd0807a).lerp(c2.set(0x9a4458), suave(.2, .45, g)); col.lerp(c2.set(0xf0c8b8), suave(.08, .03, -elip(x, y, 0, 0, 0, 0, .68, .52, .48))); } else col.set(0xd89088); return col; }), pielM, 'testiculo', [1.5, -.98, 0]);
  pieza(masc, new THREE.TubeGeometry(curva([[1.4, -.12, -.15], [1.47, -.5, .04], [1.5, -1.0, .07], [1.5, -1.55, .03], [1.42, -2.0, -.15]]), 60, .1, 14), organico(0xf0d8b0, { borde: 0xfff8e8, fb: .45 }), 'testiculo');
  const cRuta = curva([...rutaEpi.filter((_, i) => i % 6 === 0), ...cDef.getPoints(60).slice(1), V(1.5, -1.0, .19), V(1.5, -1.4, .17)]);
  const espG = (() => { const g = new THREE.SphereGeometry(1, 10, 8).scale(.052, .03, .022); return g; })(), colaG = new THREE.CylinderGeometry(.007, .002, .15, 5).rotateZ(Math.PI / 2).translate(-.12, 0, 0);
  const espM = organico(0xd8f0ff, { borde: 0xffffff, fb: .6, brillo: .35 });
  const NE = 60, espC = new THREE.InstancedMesh(espG, espM, NE), espT = new THREE.InstancedMesh(colaG, espM, NE); espC.frustumCulled = espT.frustumCulled = false; masc.add(espC, espT);
  const derecha = [];
  for (const [t, p, q] of [['conducto deferente', [-.75, 2.35, 0], [.35, 1.65, -.45]], ['vejiga', [3.3, 1.15, 0], [2.15, .85, -.2]], ['vesícula seminal', [3.55, .3, 0], [2.35, .15, -.6]], ['próstata', [3.25, -.95, 0], [2.05, -1.0, .02]], ['uretra', [2.95, -1.7, 0], [1.58, -1.7, -.02]], ['epidídimo', [.4, -2.3, .3], [-.65, -1.6, .05]], ['testículo', [-2.9, -2.4, .3], [-2.1, -1.7, .05]]]) { const s = cartel(t, { tam: .3 }); s.position.set(...p); masc.add(s); const d = Math.sign(q[0] - p[0]), l = guia(masc, q, [p[0] + d * (t.length * .075 + .12), p[1], p[2]]); if (p[0] > 2) derecha.push(s, l); }
  // Lupa: corte de un túbulo seminífero, donde se forman los espermatozoides
  const lupa = new THREE.Group(); lupa.position.set(-3.4, 1.35, .25); masc.add(lupa); const RL = 1.02;
  pieza(lupa, disco(RL, .05), organico(0x5a2838, { borde: 0xa85868, fb: .2, rug: .6 }), 'testiculo', [0, 0, -.06]);
  pieza(lupa, new THREE.TorusGeometry(RL, .06, 12, 80), laton, 'testiculo'); pieza(lupa, new THREE.TorusGeometry(RL - .1, .025, 8, 80), organico(0xf0c8b0, { borde: 0xffffff, fb: .4 }), 'testiculo');
  const celulas = [[.8, 22, .095, 0xc86a90, 0x5a2868], [.62, 16, .085, 0xd88aa8, 0x74348a], [.45, 14, .062, 0xe8a8b8, 0x8a48a0]].map(([r, n, tam, c, nuc], capa) => {
    const a = instancias(disco(tam, .06), organico(c, { borde: 0xffe0ec, fb: .45 }), n, i => { const t = i / n * 6.283 + capa * .2; return matriz(Math.cos(t) * r, Math.sin(t) * r, .02, 0, 0, t, 1.05, .92 + R() * .2, 1); }, { sombra: false });
    const b = instancias(new THREE.SphereGeometry(tam * .48, 12, 10), organico(nuc, { borde: 0xd0a0ff, fb: .4 }), n, i => { const t = i / n * 6.283 + capa * .2; return matriz(Math.cos(t) * r, Math.sin(t) * r, .075); }, { sombra: false });
    a.userData.id = b.userData.id = 'testiculo'; lupa.add(a, b); return [a, b];
  });
  const colasL = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283 + .1, g = new THREE.Group(); g.rotation.z = t; lupa.add(g); const cab = pieza(g, disco(.046, .03).scale(1.5, .8, 1), espM, 'testiculo', [.31, 0, .07]); const pts = []; for (let k = 0; k <= 10; k++) pts.push(V(.28 - k * .024, Math.sin(k * .9 + i) * .028 * k / 6, .07)); const cola = pieza(g, new THREE.TubeGeometry(curva(pts), 20, .008, 5), espM, 'testiculo'); colasL.push([g, cab, cola, t]); }
  { const s = cartel('túbulo seminífero (muy ampliado)', { tam: .28, ancho: 900 }); s.position.set(0, RL + .25, .1); lupa.add(s); }
  guia(masc, [-2.85, .45, .25], [-2.3, -.35, .08]); guia(masc, [-3.8, .42, .25], [-2.6, -.95, .06]);

  // ═════════ Prevención: virus, barrera de látex, linfocito y tratamiento ═════════
  const vEnv = organico(0xb860c8, { borde: 0xffc8ff, fb: .8, opaco: .55, rug: .3 }), vEsp = organico(0xffc050, { borde: 0xfff0b0, fb: .5, brillo: .18 }), vCap = organico(0x5ad0b0, { borde: 0xd0fff0, fb: .5, brillo: .22 }), vArn = organico(0xff5060, { borde: 0xffc0c0, fb: .4, brillo: .6 });
  const envG = new THREE.SphereGeometry(.3, 32, 24), capG = new THREE.CylinderGeometry(.05, .13, .3, 16).rotateZ(-.6), tallos = new THREE.CylinderGeometry(.015, .02, .1, 6).translate(0, .34, 0), cabezas = new THREE.IcosahedronGeometry(.048, 1).translate(0, .4, 0);
  const DIRS = Array.from({ length: 18 }, (_, i) => { const y = 1 - (i + .5) / 9, r = Math.sqrt(1 - y * y), f = i * 2.4; return new THREE.Quaternion().setFromUnitVectors(Y, V(Math.cos(f) * r, y, Math.sin(f) * r)); });
  function virus() {
    const g = new THREE.Group(); pieza(g, capG, vCap, 'proteccion'); pieza(g, envG, vEnv, 'proteccion').renderOrder = 3;
    for (const [geo, mat] of [[tallos, vEsp], [cabezas, vEsp]]) { const im = new THREE.InstancedMesh(geo, mat, DIRS.length); DIRS.forEach((q, i) => im.setMatrixAt(i, new THREE.Matrix4().makeRotationFromQuaternion(q))); im.userData.id = 'proteccion'; g.add(im); }
    prev.add(g); return g;
  }
  const VIR = Array.from({ length: 10 }, (_, i) => ({ g: virus(), u: i / 10, y: (R() - .5) * 4.6, z: (R() - .5) * 1.8, f: R() * 6, entra: false, vis: true }));
  const CEL = V(3.1, -.1, -.4), RC = 2.05;
  const linfo = pieza(prev, new THREE.SphereGeometry(RC, 72, 56), organico(0x4a88d8, { borde: 0xc8e8ff, fb: .9, opaco: .24, rug: .25 }), 'proteccion', CEL.toArray()); linfo.renderOrder = 4; linfo.castShadow = false;
  const nucleo = pieza(prev, new THREE.SphereGeometry(.85, 48, 36), organico(0x3a3490, { borde: 0xa8a0ff, fb: .7, relieve: .1, escala: 5 }), 'proteccion', [CEL.x + .6, CEL.y - .2, CEL.z - .3]);
  { const im = instancias(new THREE.CapsuleGeometry(.035, .16, 3, 8), organico(0x8ac0f0, { borde: 0xffffff, fb: .4 }), 150, i => { const y = 1 - (i + .5) / 75, r = Math.sqrt(1 - y * y), f = i * 2.4, d = V(Math.cos(f) * r, y, Math.sin(f) * r), q = new THREE.Quaternion().setFromUnitVectors(Y, d); return new THREE.Matrix4().compose(d.multiplyScalar(RC + .08).add(CEL), q, V(1, 1, 1)); }, { sombra: false }); im.userData.id = 'proteccion'; prev.add(im); }
  // Barrera de látex: lámina continua vista al microscopio (cadenas de polímero enredadas)
  const barrera = new THREE.Group(); barrera.position.set(-.55, -.35, 0); barrera.rotation.y = .55; prev.add(barrera);
  { const latex = organico(0xe8d8a8, { borde: 0xfff8e0, fb: .55, rug: .35, opaco: .62 }), hilo = organico(0xc8b078, { borde: 0xfff0c8, fb: .4 });
    const lam = new THREE.BoxGeometry(.28, 5.2, 2.7, 8, 90, 40), p = lam.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 1.4 + p.getZ(i) * .9) * .12 + ruido(p.getY(i) * 2, p.getZ(i) * 2) * .06); lam.computeVertexNormals(); pieza(barrera, lam, latex, 'proteccion').castShadow = false;
    for (let k = 0; k < 42; k++) { const pts = [], y0 = -2.4 + R() * 4.8, z0 = -1.15 + R() * 2.3; for (let i = 0; i < 9; i++) { const y = y0 + (R() - .5) * .8, z = z0 + (R() - .5) * .8; pts.push(V(Math.sin(y * 1.4 + z * .9) * .12 + (k % 2 ? .17 : -.17), y, z)); } pieza(barrera, new THREE.TubeGeometry(curva(pts), 60, .022, 5), hilo, 'proteccion'); } }
  const roto = new THREE.Mesh(new THREE.TorusGeometry(.42, .055, 8, 40).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7040, depthTest: false, transparent: true })); roto.position.set(.06, 1.38, 0); roto.visible = false; roto.renderOrder = 8; barrera.add(roto);
  const etRoto = cartel('rotura o mal uso', { tam: .26, color: '#ffb080' }); etRoto.position.set(.9, -3.2, 1); etRoto.visible = false; prev.add(etRoto);
  // Medicamentos antirretrovirales y copias nuevas del virus
  const NF = 60, farm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.055, .1, 4, 10), organico(0x40e8a0, { borde: 0xe0fff0, fb: .5, brillo: .45 }), NF); farm.frustumCulled = false; prev.add(farm);
  const arn = Array.from({ length: 4 }, () => { const pts = []; for (let i = 0; i <= 24; i++) pts.push(V(i * .03 - .36, Math.sin(i * .9) * .07, Math.cos(i * .7) * .05)); const m = pieza(prev, new THREE.TubeGeometry(curva(pts), 60, .022, 6), vArn, 'proteccion'); m.visible = false; return m; });
  const freno = Array.from({ length: 4 }, () => { const m = pieza(prev, new THREE.TorusGeometry(.2, .05, 10, 30), organico(0x40e8a0, { borde: 0xffffff, fb: .6, brillo: .5 }), 'proteccion'); m.visible = false; return m; });
  const nuevos = Array.from({ length: 5 }, () => { const g = virus(); g.visible = false; return g; });
  const titulos = { nada: ['Sin protección', 'el virus entra al linfocito y se copia'], condon: ['Condón: barrera de látex', 'bien usado y siempre, el virus no pasa'], tratamiento: ['Tratamiento antirretroviral', 'el virus no logra copiarse'] };
  const carteles = Object.fromEntries(Object.entries(titulos).map(([k, [a, b]]) => { const g = new THREE.Group(); const s1 = cartel(a, { tam: .5, ancho: 900 }), s2 = cartel(b, { tam: .32, ancho: 1100, color: '#c8e8ff' }); s1.position.y = .42; g.add(s1, s2); g.position.set(0, 2.95, .6); s1.material.depthTest = s2.material.depthTest = false; prev.add(g); return [k, g]; }));
  const etLinfo = cartel('linfocito CD4', { tam: .36 }); etLinfo.position.set(CEL.x, -2.55, .8); prev.add(etLinfo);
  const etVir = cartel('VIH', { tam: .36, ancho: 256 }); etVir.position.set(-3.6, -2.55, .8); prev.add(etVir);
  const motasP = polvo(260, [13, 8, 5], 0xc8e0ff, .03, .45); motasP.position.y = -4; prev.add(motasP);
  const luzP = new THREE.DirectionalLight(0xffe8f0, .7); luzP.position.set(-3, 5, 8); luzP.target = prev; prev.add(luzP);

  // ═════ Estado ═════
  const val = { sistema: 'femenino', dia: 1, correr: false, vih: 'nada', vista: 'organos' };
  let d = 1, dVis = 1, simulados = 0, sim = null, enCamara = 'inicio', faseAntes = '', dicho = {}, tV = 0, carga = 1, placaTxt = '';
  const ocupadas = ['ovario', 'utero', 'testiculo'];
  const vertical = () => esc.w < esc.h;   // en el celular la toma se abre para que quepa todo el modelo
  const camaras = { inicio: { pos: [.4, .5, 12.6], mira: [.25, -.55, 0], get fov() { return vertical() ? 43 : 36; }, ampMax: 1.9 }, ovario: { pos: [-2.25, .45, 5.6], mira: [-2.4, .05, 0], fov: 36 }, utero: { pos: [.5, .1, 8.6], mira: [.25, -.3, 0], fov: 36 }, testiculo: { pos: [-2.7, .4, 9.4], mira: [-2.35, -.15, 0], fov: 36 }, prevencion: { pos: [40, .3, 12.4], mira: [40, .25, 0], get fov() { return vertical() ? 52 : 38; }, ampMax: 1.9 } };
  const P_F = [{ id: 'ovario', n: 'Ovario', p: [-2.9, -.72, .3], cam: 'ovario' }, { id: 'trompa', n: 'Trompa de Falopio', p: [2.35, 1.92, .2], cam: 'utero' }, { id: 'utero', n: 'Útero', p: [-.6, 1.65, .3], cam: 'utero' }, { id: 'proteccion', n: 'Prevenir el VIH', p: [4.2, -2.3, .7], cam: 'prevencion' }];
  const P_M = [{ id: 'testiculo', n: 'Testículo', p: [-1.75, .6, .4], cam: 'testiculo' }, { id: 'proteccion', n: 'Prevenir el VIH', p: [4.2, -2.3, .7], cam: 'prevencion' }];
  const P_P = [{ id: 'proteccion', n: 'Protección', p: [39.5, -2.4, 1], cam: 'prevencion' }];

  function cambiarSistema(v) { if (val.sistema === v) return false; val.sistema = v; return true; }
  function simular() {
    simulados++; const pasan = entran(val.vih); sim = { t: 0, vih: val.vih, pasan };
    VIR.forEach((v, i) => { v.u = -i * .035; v.entra = val.vih !== 'condon' || i < pasan; v.y = (i - 4.5) * .45; v.vis = true; if (val.vih === 'condon' && i < pasan) { v.y = 1.1; v.z = 0; } });
    carga = 1; audio.efecto('burbuja');
    avisar(val.vih === 'nada' ? 'Simulación: sin protección, los virus llegan a las células. Números ilustrativos.' : val.vih === 'condon' ? `Simulación: de cada 10, ${pasan} pasa (si el condón se rompe o se usa mal). Bien usado y siempre, protege mucho. Números ilustrativos.` : 'Simulación: con carga viral indetectable, el VIH no se transmite por vía sexual.', 7);
  }

  // ——— Animación del ciclo ———
  const M = matriz(), q = new THREE.Quaternion(), eu = new THREE.Euler(), a = V(), b = V(), e3 = V();
  function ponerFemenino(dt, t) {
    const mm = endometrio(dVis), f = fase(dVis), rag = f === 'menstruación' ? 1 : 0;
    formarEndometrio(mm, rag * suave(0, 1.5, dVis - 1) + rag * .4);
    uGl.value = suave(14.5, 20, dVis) * suave(28.9, 26, dVis);
    const rf = foliculo(dVis); fol.visible = rf > 0; fol.position.set(FOL.x, FOL.y, .03); fol.scale.setScalar(.06 + rf * .21); fol.userData.antro.scale.setScalar(suave(.15, .8, rf) * 1.02 + .01);
    const cl = cuerpoLuteo(dVis); luteo.visible = cl > 0; luteo.scale.setScalar(.08 + cl * .19); luteoM.color.setRGB(1, 1, 1).lerp(C(0xffffff).multiplyScalar(1.5), suave(25, 28, dVis)); luteoM.vertexColors = true;
    // el folículo roto deja salir el óvulo, que recorre la trompa
    const o = dVis - OVULACION, visible = o >= 0 && o < 2; ovulo.visible = visible;
    if (visible) { viaOvulo.getPointAt(lim(o / 1.9, 0, 1), ovulo.position); ovulo.position.z += .04; const k = suave(0, .12, o) * suave(2, 1.6, o); ovulo.scale.setScalar(.35 + .75 * k + Math.sin(t * 3) * .03); ovulo.rotation.set(t * .4, t * .6, 0); haloO.material.opacity = .4 * k; }
    for (let i = 0; i < NS; i++) {
      const g = sg[i], u = (g.u + t * .11 * (1 + g.y * .6)) % 1, y = mez(.75 - g.y * .5, -2.5, u * u * .45 + u * .55), w = Math.max(.02, anchoCav(y) - .06 - mm * .027), tam = rag * g.r * suave(0, .1, u) * suave(1, .82, u);
      a.set(g.x * Math.min(w, y < -1.55 ? .14 : .5) + Math.sin(t * 2 + i) * .012, y, .02 + g.y * .05); sangre.setMatrixAt(i, M.compose(a, q.identity(), e3.set(tam, tam * 1.5, tam * .7)));
    }
    sangre.instanceMatrix.needsUpdate = true;
    rotuloFol(rf > 0 ? 'folículo' : dVis < 26 ? 'cuerpo lúteo' : 'cuerpo blanco');
    const cerca = enCamara === 'ovario'; etFol.visible = guiaFol.visible = true; for (const [s, l] of rotulosF) s.visible = l.visible = !cerca;
    if (rf > 0 && !cerca) { etFol.visible = guiaFol.visible = dVis > 5; }
  }
  function ponerMasculino(dt, t) {
    for (let i = 0; i < NE; i++) {
      const u = (i / NE + t * .022) % 1; cRuta.getPointAt(u, a); cRuta.getTangentAt(u, b); a.z += .09 + (u < .3 ? .03 : 0); a.x += Math.sin(i * 7.1) * .025; a.y += Math.cos(i * 4.3) * .025;
      q.setFromUnitVectors(e3.set(1, 0, 0), b); const tam = .95 * suave(0, .04, u) * suave(1, .95, u);
      espC.setMatrixAt(i, M.compose(a, q, e3.setScalar(tam))); q.multiply(new THREE.Quaternion().setFromEuler(eu.set(0, Math.sin(t * 9 + i) * .25, Math.sin(t * 9 + i) * .25))); espT.setMatrixAt(i, M.compose(a, q, e3.setScalar(tam)));
    }
    espC.instanceMatrix.needsUpdate = espT.instanceMatrix.needsUpdate = true;
    celulas.forEach(([m, n], i) => { m.rotation.z = n.rotation.z = Math.sin(t * .22 + i * 2) * .06; });
    colasL.forEach(([g, , cola, base2], i) => { g.rotation.z = base2 + t * .03; cola.rotation.z = Math.sin(t * 3 + i) * .02; });
  }
  function ponerPrevencion(dt, t) {
    const modo = val.vih; tV += dt; if (sim) { sim.t += dt; if (sim.t > 9) sim = null; }
    barrera.visible = modo === 'condon'; roto.visible = !!sim && modo === 'condon' && sim.pasan > 0; roto.scale.setScalar(1 + Math.sin(t * 5) * .06); etRoto.visible = roto.visible; etRoto.position.set(-.55, 2.38, 1.2);
    for (const k in carteles) carteles[k].visible = k === modo;
    let libres = 0, adentro = 0;
    VIR.forEach((v, i) => {
      if (!sim) v.u = (v.u + dt * (.075 + (i % 3) * .012)) % 1; else v.u += dt * .14;
      const u = Math.max(0, v.u), pasa = modo !== 'condon' || (sim && v.entra);
      // punto de llegada en la superficie del linfocito
      const ang = Math.PI + (v.y / 4.6) * 1.5, dx = Math.cos(ang), dy = -Math.sin(ang), px = CEL.x + dx * (RC + .42), py = CEL.y + dy * (RC + .42);
      let s = 1, x, y, z = v.z * (1 - u) + Math.sin(t * .6 + v.f) * .2;
      if (!pasa) { const k = u < .6 ? suave(0, .6, u) : 1, reb = u < .6 ? 0 : (u - .6) / .4; x = mez(-6.2, -1.15, k) - reb * 3.2; y = v.y + reb * Math.sin(v.f) * 2 + Math.sin(t + v.f) * .14; s = (u > .92 ? suave(1, .92, u) : 1); z = v.z + reb * Math.cos(v.f); }
      else { const k = suave(0, .68, u); x = mez(-6.2, px, k); y = mez(v.y, py, k * k) + Math.sin(t + v.f) * .14 * (1 - k); z = mez(v.z, CEL.z + .4, k); if (u > .74) { s = suave(.92, .74, u); const h = suave(.74, .92, u); x -= dx * h * .45; y -= dy * h * .45; adentro++; } }
      if (v.u <= 0) s = 0; if (sim && v.u >= 1) s = 0;
      v.g.visible = s > .02; v.g.position.set(x, y, z); v.g.scale.setScalar(s); v.g.rotation.set(t * .3 + v.f, t * .4 + i, v.f); if (v.g.visible) libres++;
    });
    const llega = modo !== 'condon' || !!(sim && sim.pasan > 0);
    // dentro de la célula: el ARN del virus avanza hacia el núcleo; con tratamiento, un medicamento lo frena
    arn.forEach((m, i) => {
      m.visible = llega && (modo !== 'condon' || i === 0); const u = (t * .12 + i * .25) % 1, sx = CEL.x - 1.45, sy = CEL.y + (i - 1.5) * .75;
      const hasta = modo === 'tratamiento' ? Math.min(u, .45) : u; m.position.set(mez(sx, CEL.x + .45, hasta), mez(sy, CEL.y - .2, hasta * hasta), CEL.z + .75);
      m.rotation.set(t + i, 0, Math.sin(t + i) * .3); m.scale.setScalar(suave(0, .08, u) * suave(1, .88, u));
      const f = freno[i]; f.visible = modo === 'tratamiento' && u > .42; f.position.copy(m.position); f.rotation.set(t * 2, t, 0); f.scale.setScalar(suave(.42, .5, u) * suave(1, .88, u) * 1.5);
    });
    nuevos.forEach((g, i) => {
      const u = (t * .09 + i / 5) % 1, ang = -1.25 + i * .62, r = RC + .1 + suave(.25, 1, u) * 2.2;
      g.visible = modo === 'nada'; g.position.set(CEL.x + Math.cos(ang) * r, CEL.y + Math.sin(ang) * r * .9, CEL.z + .6); g.scale.setScalar(suave(0, .25, u) * .72 * suave(1, .85, u)); g.rotation.set(t * .5 + i, i, t * .3);
    });
    farm.visible = modo === 'tratamiento';
    if (farm.visible) { for (let i = 0; i < NF; i++) { const y = 1 - (i + .5) / (NF / 2), r = Math.sqrt(1 - y * y), f = i * 2.4 + t * .12, rr = RC * (.5 + .42 * ((i * 7) % 10) / 10); a.set(Math.cos(f) * r * rr, y * rr, Math.sin(f) * r * rr * .7).add(CEL); farm.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(t + i, i, t * .7)), e3.setScalar(1))); } farm.instanceMatrix.needsUpdate = true; }
    carga += ((modo === 'tratamiento' ? 0 : 1) - carga) * Math.min(1, dt * .5);
    motasP.userData.u.t.value = t;
  }

  const pct = x => fmt(x * 100, 0) + ' %';
  return {
    ambiente: 'fluido', valores: val, camaras,
    get puntos() { return val.vista === 'prevencion' ? P_P : val.sistema === 'femenino' ? P_F : P_M; },
    get controles() {
      const vih = { id: 'vih', t: 'o', n: 'Protección', op: [['nada', 'Ninguna'], ['condon', 'Condón'], ['tratamiento', 'Tratamiento']] };
      return [{ id: 'vista', t: 'o', n: 'Vista', op: [['organos', 'Órganos'], ['prevencion', 'Prevención VIH']] }, { id: 'sistema', t: 'o', n: 'Modelo', op: [['femenino', 'Femenino'], ['masculino', 'Masculino']] }, { id: 'dia', t: 'r', n: 'Día del ciclo', min: 1, max: DIAS, paso: 1 }, { id: 'correr', t: 's', n: 'Ver pasar los días' }, vih, { id: 'simular', t: 'b', n: 'Simular 10 virus', pri: 1 }];
    },
    poner(k, v) {
      if (k === 'dia') { d = dVis = lim(Math.round(+v), 1, DIAS); val.dia = d; val.correr = false; return; }
      if (k === 'correr') { val.correr = !!v; audio.efecto('toque'); return true; }
      if (k === 'sistema') { if (v !== 'femenino' && v !== 'masculino') return; cambiarSistema(v); val.vista = 'organos'; audio.efecto('burbuja'); esc.ir(camaras.inicio); return true; }
      if (k === 'vih') { if (riesgo(v) === undefined || !titulos[v]) return; val.vih = v; sim = null; VIR.forEach((x, i) => { x.u = i / 10; x.y = (R() - .5) * 4.6; x.z = (R() - .5) * 1.8; }); audio.efecto('toque'); if (v === 'tratamiento') avisar('Con tratamiento y carga viral indetectable, el VIH no se transmite por vía sexual. El tratamiento no evita otras infecciones ni un embarazo.', 7); else if (v === 'condon') avisar('El condón usado bien y en cada relación protege mucho contra el VIH y otras infecciones de transmisión sexual.', 6); return true; }
      if (k === 'vista') { if (v !== 'organos' && v !== 'prevencion') return; val.vista = v; audio.efecto('burbuja'); esc.ir(camaras[v === 'prevencion' ? 'prevencion' : 'inicio']); return true; }
      if (k === 'simular') { if (val.vista !== 'prevencion') { val.vista = 'prevencion'; esc.ir(camaras.prevencion); } simular(); return true; }
    },
    estado() {
      const n = Math.floor(d);
      return { sistema: val.sistema, dia: n, fase: fase(n), estrogeno: estrogeno(n), progesterona: progesterona(n), lh: lh(n), endometrio: endometrio(n), ovulo: val.sistema === 'femenino' && ovuloVisible(n), vista: val.vista, vih: val.vih, riesgo: riesgo(val.vih), simulados, correr: val.correr };
    },
    lecturas() {
      const n = Math.floor(d);
      if (val.vista === 'prevencion') return [['Protección', { nada: 'ninguna', condon: 'condón bien usado, siempre', tratamiento: 'tratamiento, carga indetectable' }[val.vih]], ['Riesgo relativo (ilustrativo)', pct(riesgo(val.vih))], ['De cada 10 exposiciones', `${entran(val.vih)} llegan a infectar (modelo)`], ['¿Otras infecciones?', val.vih === 'condon' ? 'también protege' : val.vih === 'tratamiento' ? 'no las evita' : 'sin protección'], ['Simulaciones', `${simulados}`]];
      if (val.sistema === 'masculino') return [['Testículos', 'producen espermatozoides y testosterona'], ['Se forman', 'millones cada día'], ['De célula a espermatozoide', '≈ 74 días'], ['Epidídimo', 'allí maduran y se guardan'], ['Temperatura ideal', '≈ 2 °C menos que el cuerpo']];
      return [['Día y fase', `${n} de ${DIAS} · ${fase(n)}`], ['Estrógeno · progesterona', `${pct(estrogeno(n))} · ${pct(progesterona(n))}`], ['Hormona LH', pct(lh(n))], ['Endometrio', `${fmt(endometrio(n), 1)} mm`], ['Óvulo', ovuloVisible(n) ? 'liberado, en la trompa' : n < OVULACION ? 'madurando en el folículo' : 'ya no está'], ['Duración normal', `${VARIACION.adulto[0]}–${VARIACION.adulto[1]} días o más en adolescentes`]];
    },
    get grafica() {
      if (val.vista === 'prevencion') return { titulo: 'Riesgo relativo de transmisión del VIH (ilustrativo)', leyenda: [['Sin protección', '#ff6070'], ['Condón', '#ffd070'], ['Tratamiento', '#50e8a0']], dibujar(g, w, h) { g.font = '10px Figtree,sans-serif'; ['nada', 'condon', 'tratamiento'].forEach((k, i) => { const x = 14 + i * (w - 20) / 3, an = (w - 20) / 3 - 14, al = Math.max(2, riesgo(k) * (h - 30)); g.fillStyle = ['#ff6070', '#ffd070', '#50e8a0'][i]; g.globalAlpha = val.vih === k ? 1 : .4; g.fillRect(x, h - 14 - al, an, al); g.globalAlpha = 1; g.fillStyle = '#d8e8ff'; g.textAlign = 'center'; g.fillText(pct(riesgo(k)), x + an / 2, h - 18 - al); g.fillText(['nada', 'condón', 'tratamiento'][i], x + an / 2, h - 2); }); } };
      if (val.sistema === 'masculino') return null;
      return {
        titulo: 'Un ciclo típico de 28 días', leyenda: [['Estrógeno', '#ff8ac0'], ['Progesterona', '#ffc850'], ['LH', '#8ad0ff'], ['Endometrio', '#e05060']],
        dibujar(g, w, h) {
          const X = x => 4 + (x - 1) / 27 * (w - 8), Yv = v => h - 14 - v * (h - 22); g.font = '9px Figtree,sans-serif';
          [[1, 6, 'menstr.', 'rgba(224,80,96,.16)'], [6, 13, 'folicular', 'rgba(255,138,192,.08)'], [13, 16, 'ovul.', 'rgba(138,208,255,.18)'], [16, 28, 'lútea', 'rgba(255,200,80,.1)']].forEach(([i, f, n, c]) => { g.fillStyle = c; g.fillRect(X(i), 0, X(f) - X(i), h - 12); g.fillStyle = 'rgba(220,232,255,.75)'; g.fillText(n, X(i) + 2, h - 2); });
          g.fillStyle = 'rgba(224,80,96,.45)'; g.beginPath(); g.moveTo(X(1), h - 12); for (let x = 1; x <= 28; x += .25) g.lineTo(X(x), h - 12 - endometrio(x) / 12 * (h - 24) * .45); g.lineTo(X(28), h - 12); g.fill();
          for (const [f, c] of [[estrogeno, '#ff8ac0'], [progesterona, '#ffc850'], [lh, '#8ad0ff']]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let x = 1; x <= 28; x += .25) x > 1 ? g.lineTo(X(x), Yv(f(x))) : g.moveTo(X(x), Yv(f(x))); g.stroke(); }
          g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(d), 0); g.lineTo(X(d), h - 12); g.stroke();
        }
      };
    },
    alIr(c) {
      enCamara = c; let cambio = false;
      if (c === 'prevencion') { cambio = val.vista !== c; val.vista = c; }
      else { cambio = val.vista !== 'organos'; val.vista = 'organos'; if (c === 'testiculo') cambio = cambiarSistema('masculino') || cambio; if (c === 'ovario' || c === 'utero') cambio = cambiarSistema('femenino') || cambio; }
      if (cambio) refrescar();
      if (ocupadas.includes(c) && !dicho.escala) { dicho.escala = true; avisar('Modelo simplificado: colores y tamaños cambiados para distinguir cada parte. Óvulos y espermatozoides son microscópicos.', 6); }
      if (c === 'utero' && !dicho.var) { dicho.var = true; avisar(`El ciclo de 28 días es un ejemplo. ${'Lo normal va de 21 a 35 días, y en la adolescencia puede variar más.'}`, 6); }
    },
    tocar(ray) {
      const raiz = ray.ray.origin.x > 20 ? [prev] : [val.sistema === 'femenino' ? fem : masc, campana];
      const h = ray.intersectObjects(raiz, true).find(h => h.object.userData.id && h.object.visible); if (h) { audio.efecto('burbuja'); return h.object.userData.id; }
    },
    sobre(ray) { const raiz = ray.ray.origin.x > 20 ? [prev] : [val.sistema === 'femenino' ? fem : masc, campana]; return !!ray.intersectObjects(raiz, true).find(h => h.object.userData.id); },
    foco: () => esc.orb.d - .2,
    tick(dt, t) {
      if (val.correr) { d += dt / SEG_POR_DIA; if (d >= DIAS + 1) d -= DIAS; val.dia = Math.floor(d); dVis = d; }
      const f = fase(Math.floor(d)); if (f !== faseAntes) { if (faseAntes && val.sistema === 'femenino' && val.vista === 'organos' && f === 'ovulación') audio.efecto('logro'); faseAntes = f; }
      const enPrev = camara.position.x > 20; museo.visible = camara.position.x < 30; fem.visible = museo.visible && val.sistema === 'femenino'; masc.visible = museo.visible && val.sistema === 'masculino'; prev.visible = enPrev;
      const txt = val.sistema === 'femenino' ? 'Aparato reproductor femenino' : 'Aparato reproductor masculino'; if (txt !== placaTxt) { placaTxt = txt; grabar(txt); }
      if (val.sistema === 'femenino') { soporte.position.set(0, -2.85, -.3); soporte.scale.y = 1.05; } else { soporte.position.set(1.42, -2.66, -.25); soporte.scale.y = 1.4; }
      if (fem.visible) ponerFemenino(dt, t);
      if (masc.visible) { ponerMasculino(dt, t); for (const o of derecha) o.visible = enCamara !== 'testiculo'; }
      if (enPrev) ponerPrevencion(dt, t);
      motas.userData.u.t.value = t;
    }
  };
}
