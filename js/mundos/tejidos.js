// Tejidos: un microscopio de latón, el campo del ocular (histología calculada punto por punto, con profundidad de campo) y un bloque de piel.
import { azar, ruido, matriz, unir, lienzo, detallar, lim, mez, suave, fmt, organico } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { TEJIDOS, ORDEN, campo, objetivo, focoCorrecto, nitido, desenfoque, barra } from '../modelos/tejidos.js';

// Punto del corte (µm) que queda al centro del campo en cada tejido
const CENTRO = { epitelial: [4, -9], conectivo: [1, -1], muscular: [1, 18.5], nervioso: [5.5, 4] };
const ZOOM_CENTRO = { epitelial: [0, 12], conectivo: [0, 0], muscular: [0, 0], nervioso: [0, 0] }; // a poco aumento se encuadra el corte entero

export function crear({ THREE, escena, esc, audio, avisar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(11);
  const lab = laboratorio(esc, escena); escena.fog = null;
  esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .18; esc.bloom.threshold = 5; esc.fin.uniforms.uVin.value = .38; esc.fin.uniforms.uTinte.value.set(1.02, 1, .97);
  const val = { tejido: 'epitelial', aumento: 40, tincion: true, enfoque: .3 };
  const vistos = new Set(); let explicado = false;
  const revisar = () => { if (nitido(val.aumento, val.enfoque) && !vistos.has(val.tejido)) { vistos.add(val.tejido); return true; } return false; };

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const relleno = new THREE.PointLight(0xffd9a0, 9, 9, 2); relleno.position.set(-.6, 3.2, 3); escena.add(relleno);
  const laton = std(0xd9ac55, { metalness: 1, roughness: .24, envMapIntensity: 2.3 }), latonMate = std(0xb98c40, { metalness: 1, roughness: .42 });
  const negro = std(0x15130f, { roughness: .35, metalness: .4 }), acero = std(0xcdd2d6, { metalness: 1, roughness: .2 });
  const sombra = m => { m.castShadow = m.receiveShadow = true; return m; };
  const malla = (geo, mat, padre, x = 0, y = 0, z = 0) => { const m = sombra(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); padre.add(m); return m; };
  const moleteado = (r, h, mat) => { const g = new THREE.Group(); malla(new THREE.CylinderGeometry(r * .94, r * .94, h, 40), mat, g); const d = []; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832; d.push({ geo: new THREE.BoxGeometry(r * .075, h * .86, r * .075), m: matriz(Math.cos(a) * r * .94, 0, Math.sin(a) * r * .94, 0, -a, 0) }); } malla(unir(d), mat, g); malla(new THREE.CylinderGeometry(r * .5, r * .5, h * 1.18, 32), mat, g); malla(new THREE.CylinderGeometry(r * .13, r * .13, h * 1.26, 16), negro, g); return g; };

  // ═══════════ MICROSCOPIO DE LATÓN ═══════════
  const micro = new THREE.Group(); micro.position.set(-2.35, 0, .1); micro.rotation.y = .95; micro.scale.setScalar(1.04); escena.add(micro);
  { // pie en herradura sobre base de caoba
    const base = detallar(std(0x5a2a16, { roughness: .3 }), { escala: 1, estirar: [1, 6, 4], color2: 0x2c1209, contraste: 1.6, relieve: .006 });
    const tabla = malla(new THREE.CylinderGeometry(1.08, 1.16, .16, 56), base, micro, 0, .08, -.1); tabla.scale.z = .9;
    const s = new THREE.Shape(); s.absarc(0, 0, .82, Math.PI * .68, Math.PI * 2.32, false); s.absarc(0, 0, .5, Math.PI * 2.32, Math.PI * .68, true);
    malla(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 40 }).rotateX(Math.PI / 2).rotateY(Math.PI), laton, micro, 0, .36, .05);
    malla(new THREE.BoxGeometry(.5, .2, .5), laton, micro, 0, .28, -.6);
    malla(torno([[0, 0], [.22, 0], [.2, .08], [.14, .16], [.13, .8], [.17, .86], [.17, .96], [0, .96]], 40), laton, micro, 0, .32, -.62);
    const eje = moleteado(.17, .52, laton); eje.rotation.z = Math.PI / 2; eje.position.set(0, 1.36, -.62); micro.add(eje);
  }
  { // brazo curvo
    const curva = new THREE.CatmullRomCurve3([V(0, 1.38, -.62), V(0, 1.8, -.86), V(0, 2.4, -.92), V(0, 2.88, -.72), V(0, 3.02, -.42)]);
    const g = new THREE.TubeGeometry(curva, 60, .13, 20); g.scale(1.25, 1, 1); malla(g, laton, micro);
    malla(new THREE.SphereGeometry(.15, 24, 16), laton, micro, 0, 3.02, -.42);
    malla(new THREE.BoxGeometry(.24, .2, .46), laton, micro, 0, 2.98, -.22);
    malla(new THREE.BoxGeometry(.2, 1.05, .14), latonMate, micro, 0, 2.5, -.4); // cremallera
    const d = []; for (let i = 0; i < 24; i++) d.push({ geo: new THREE.BoxGeometry(.12, .02, .05), m: matriz(0, 2.02 + i * .042, -.31) }); malla(unir(d), acero, micro);
    malla(new THREE.BoxGeometry(.3, .16, .5), laton, micro, 0, 2.94, -.12); malla(new THREE.BoxGeometry(.3, .16, .42), laton, micro, 0, 2.2, -.16);
  }
  const perillas = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .34, 2.22, -.36); g.rotation.z = Math.PI / 2; const grande = moleteado(.24, .13, laton), chica = moleteado(.12, .12, laton); chica.position.y = -s * .14; g.add(grande, chica); micro.add(g); malla(new THREE.CylinderGeometry(.045, .045, .3, 14).rotateZ(Math.PI / 2), acero, micro, s * .2, 2.22, -.36); return [grande, chica]; });
  // tubo óptico, ocular y revólver (suben y bajan con el tornillo)
  const optica = new THREE.Group(); optica.position.z = .12; micro.add(optica);
  malla(torno([[0, 2.14], [.17, 2.14], [.17, 2.22], [.215, 2.24], [.215, 2.34], [.19, 2.36], [.19, 3.16], [.225, 3.18], [.225, 3.3], [.17, 3.32], [0, 3.32]], 48), laton, optica);
  malla(torno([[0, 3.3], [.13, 3.3], [.13, 3.66], [.18, 3.7], [.19, 3.86], [.16, 3.9], [.1, 3.9], [.1, 3.86], [0, 3.86]], 48), laton, optica);
  malla(new THREE.TorusGeometry(.165, .028, 12, 44).rotateX(Math.PI / 2), negro, optica, 0, 3.89, 0);
  malla(new THREE.SphereGeometry(.105, 24, 10, 0, 6.2832, 0, .5), std(0x183a55, { metalness: .6, roughness: .05 }), optica, 0, 3.775, 0);
  for (const y of [2.5, 3.02]) malla(new THREE.TorusGeometry(.193, .016, 8, 48).rotateX(Math.PI / 2), latonMate, optica, 0, y, 0);
  const INC = .3, cabeza = new THREE.Group(); cabeza.position.set(0, 2.06, 0); cabeza.rotation.x = INC; optica.add(cabeza);
  const revolver = new THREE.Group(); cabeza.add(revolver);
  malla(torno([[0, -.06], [.27, -.06], [.33, 0], [.31, .06], [.18, .1], [0, .1]], 48), laton, revolver);
  { const lng = [.22, .3, .4, .47], cinta = [0xc0392b, 0xe0b420, 0x2a66c8, 0xf2f2ee], D = .19;
    lng.forEach((h, i) => { const a = i * Math.PI / 2, o = new THREE.Group(); o.position.set(Math.sin(a) * D, -.05, Math.cos(a) * D); o.rotation.set(0, a, 0); const t = new THREE.Group(); t.rotation.x = -INC; o.add(t); revolver.add(o);
      malla(torno([[0, -h], [.028, -h], [.045, -h + .035], [.062, -h + .1], [.085, -h + .13], [.085, -.05], [.07, -.03], [.07, 0], [0, 0]], 28), acero, t);
      malla(new THREE.CylinderGeometry(.088, .088, .03, 28), std(cinta[i], { roughness: .35 }), t, 0, -h + .17, 0);
      malla(new THREE.CylinderGeometry(.09, .09, .05, 28), laton, t, 0, -.07, 0);
    }); }
  // platina, portaobjetos, condensador y espejo
  const ZP = .14;
  { const s = new THREE.Shape(); const a = .62; s.moveTo(-a, -.5); s.lineTo(a, -.5); s.lineTo(a, .52); s.lineTo(-a, .52); const h = new THREE.Path(); h.absarc(0, 0, .14, 0, 6.2832, true); s.holes.push(h);
    malla(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }).rotateX(-Math.PI / 2), negro, micro, 0, 1.44, ZP);
    for (const x of [-.6, .6]) malla(new THREE.BoxGeometry(.07, .06, 1.02), laton, micro, x, 1.53, ZP - .01);
    malla(new THREE.BoxGeometry(.34, .1, .52), laton, micro, 0, 1.43, -.5);
  }
  const muestraT = lienzo(256, 96, () => { });
  const porta = malla(new THREE.BoxGeometry(.96, .022, .34), vidrio(0xcfeef0, .34), micro, 0, 1.545, ZP); porta.castShadow = false;
  const corte = new THREE.Mesh(new THREE.PlaneGeometry(.94, .32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: muestraT, transparent: true, roughness: .2, emissive: 0xffffff, emissiveMap: muestraT, emissiveIntensity: .25 })); corte.position.set(0, 1.559, ZP); micro.add(corte);
  const pintarPorta = () => { const { g } = muestraT.userData, col = { epitelial: ['#c0508c', '#8a3a86'], conectivo: ['#dc6c98', '#e29ab8'], muscular: ['#b83466', '#d25c86'], nervioso: ['#b46aa8', '#7a559c'] }[val.tejido]; g.clearRect(0, 0, 256, 96);
    g.fillStyle = '#f4f1e6'; g.fillRect(2, 6, 52, 84); g.fillStyle = '#3a3630'; g.font = '700 17px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText(val.tincion ? 'H-E' : 'sin', 28, 44); g.fillText(val.tincion ? '' : 'teñir', 28, 64);
    const Q = azar(3 + ORDEN.indexOf(val.tejido)); g.globalAlpha = val.tincion ? .95 : .2; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832, rr = 30 + Q() * 8; g[i ? 'lineTo' : 'moveTo'](150 + Math.cos(a) * rr * 1.5, 48 + Math.sin(a) * rr * .9); } g.fillStyle = col[0]; g.fill(); g.save(); g.clip(); for (let i = 0; i < 90; i++) { g.fillStyle = col[1]; g.beginPath(); g.ellipse(95 + Q() * 110, 12 + Q() * 72, 2 + Q() * 7, 1.5 + Q() * 2.5, Q(), 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; muestraT.needsUpdate = true; };
  for (const s of [-1, 1]) { const p = [V(s * .58, 1.53, ZP - .36), V(s * .55, 1.62, ZP - .3), V(s * .46, 1.59, ZP - .02), V(s * .34, 1.575, ZP + .04)]; malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, .016, 8), acero, micro); malla(new THREE.CylinderGeometry(.045, .045, .08, 16), laton, micro, s * .58, 1.56, ZP - .36); }
  malla(torno([[0, 1.1], [.09, 1.1], [.11, 1.18], [.19, 1.22], [.19, 1.34], [.15, 1.38], [0, 1.38]], 36), laton, micro, 0, 0, ZP);
  malla(new THREE.CylinderGeometry(.06, .06, .5, 16), laton, micro, 0, 1.24, -.4).rotation.x = Math.PI / 2;
  const espejo = new THREE.Group(); espejo.position.set(0, .74, ZP); micro.add(espejo);
  { const disco = new THREE.Group(); disco.rotation.x = .72; espejo.add(disco); malla(new THREE.CylinderGeometry(.27, .27, .05, 48), laton, disco); malla(new THREE.TorusGeometry(.27, .028, 12, 48).rotateX(Math.PI / 2), laton, disco, 0, .02, 0); malla(new THREE.CircleGeometry(.25, 48).rotateX(-Math.PI / 2), std(0xf4fbff, { metalness: 1, roughness: .02, emissive: 0x556070 }), disco, 0, .032, 0);
    malla(new THREE.TorusGeometry(.33, .026, 10, 40, Math.PI).rotateZ(Math.PI), laton, espejo); for (const s of [-1, 1]) malla(new THREE.SphereGeometry(.05, 16, 12), laton, espejo, s * .33, 0, 0); malla(new THREE.CylinderGeometry(.035, .05, .42, 14), laton, espejo, 0, -.5, 0); }
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(.09, .16, .66, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); haz.position.set(0, 1.08, ZP); micro.add(haz);

  // ═══════════ CAMPO DEL OCULAR ═══════════
  const DISCO = V(1.55, 2.35, .25), RD = 1.85;
  const ocular = new THREE.Group(); ocular.position.copy(DISCO); escena.add(ocular);
  const U = { uT: { value: 0 }, uTej: { value: 0 }, uCampo: { value: 450 }, uB: { value: 0 }, uDz: { value: 1 }, uTin: { value: 1 }, uAlfa: { value: 1 }, uExp: { value: 1 }, uC: { value: new THREE.Vector2() } };
  const vista = new THREE.Mesh(new THREE.PlaneGeometry(RD * 2, RD * 2), new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: GLSL_TEJIDOS })); vista.frustumCulled = false; ocular.add(vista);
  malla(new THREE.TorusGeometry(RD + .07, .085, 20, 128), laton, ocular);
  malla(new THREE.TorusGeometry(RD + .005, .03, 12, 128), negro, ocular);
  malla(new THREE.TorusGeometry(RD + .17, .022, 10, 128), latonMate, ocular);
  malla(new THREE.CircleGeometry(RD + .1, 96), negro, ocular, 0, 0, -.04);
  { // puntos de latón que unen el ocular con lo que se ve por él
    const a = V(-2.35, 3.98, .2), b = V(DISCO.x - RD - .15, DISCO.y + .65, DISCO.z), c = V(-.9, 4.35, .25), curva = new THREE.QuadraticBezierCurve3(a, c, b);
    for (let i = 1; i < 16; i++) { const p = curva.getPoint(i / 16); malla(new THREE.SphereGeometry(.018 + .012 * i / 16, 10, 8), std(0xffdc95, { emissive: 0x8a6420 }), escena, p.x, p.y, p.z).castShadow = false; }
  }
  const placaT = lienzo(1024, 128, () => { }), placa = new THREE.Mesh(new THREE.PlaneGeometry(2.9, .3625), new THREE.MeshBasicMaterial({ map: placaT, transparent: true, depthWrite: false })); placa.position.set(0, -RD - .17, .14); placa.renderOrder = 3; ocular.add(placa);
  const pintarPlaca = () => { const { g } = placaT.userData, b = barra(val.aumento), px = b / campo(val.aumento) * RD * 2 / 2.9 * 1024; g.clearRect(0, 0, 1024, 128); g.fillStyle = 'rgba(28,20,12,.94)'; g.beginPath(); g.roundRect(6, 8, 1012, 112, 56); g.fill(); g.strokeStyle = '#d9ac55'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff3d8'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 54px Figtree, sans-serif'; g.fillText(`${val.aumento}×`, 56, 66); g.fillText(TEJIDOS[val.tejido].nombre, 245, 66, 300);
    const x0 = 985 - Math.max(px, 110) / 2 - px / 2; g.fillRect(x0, 82, px, 9); g.fillRect(x0, 70, 6, 32); g.fillRect(x0 + px - 6, 70, 6, 32); g.textAlign = 'center'; g.font = '700 44px Figtree, sans-serif'; g.fillText(`${b} µm`, x0 + px / 2, 44); placaT.needsUpdate = true; };

  // ═══════════ BLOQUE DE PIEL: los cuatro tejidos en un órgano ═══════════
  const PIEL = V(5.55, 0, -1.7), piel = new THREE.Group(); piel.position.copy(PIEL); piel.rotation.y = .12; escena.add(piel);
  const W = 2.6, H = 2.5, Dp = 1.5, Y0 = .28;
  const cw = 1040, ch = 1000, Yc = y => (1 - (y - Y0) / H) * ch, Xc = x => (x / W + .5) * cw;
  const sup = x => .045 * Math.sin(x * 5.2) + .03 * Math.sin(x * 11 + 1), union = x => Y0 + H - .42 + sup(x) + .075 * Math.sin(x * 17) * (1 - .3 * Math.sin(x * 4));
  const pintarCara = (g, frontal, marcar) => {
    const Q = azar(frontal ? 21 : 22), camino = (f, y1) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const x = -W / 2 + i / 120 * W; g[i ? 'lineTo' : 'moveTo'](Xc(x), Yc(f(x))); } g.lineTo(cw, Yc(y1)); g.lineTo(0, Yc(y1)); g.closePath(); };
    const epi = x => Y0 + H + sup(x), derm = union, grasa = x => Y0 + .95 + .05 * Math.sin(x * 4 + 2), mus = x => Y0 + .5 + .03 * Math.sin(x * 6);
    g.clearRect(0, 0, cw, ch);
    camino(epi, Y0); g.fillStyle = '#c9628f'; g.fill(); // epidermis
    for (let i = 0; i < 1500; i++) { const x = (Q() - .5) * W, y = union(x) + Q() * (epi(x) - union(x)) * .9, k = (y - union(x)) / Math.max(.05, epi(x) - union(x)); g.fillStyle = '#5d2a72'; g.beginPath(); g.ellipse(Xc(x), Yc(y), 3 + k * 4, 5 - k * 3, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#f0b8c8'; g.lineWidth = 11; g.beginPath(); for (let i = 0; i <= 120; i++) { const x = -W / 2 + i / 120 * W; g[i ? 'lineTo' : 'moveTo'](Xc(x), Yc(epi(x) - .025)); } g.stroke();
    camino(derm, Y0); g.fillStyle = '#eeb4c2'; g.fill(); // dermis: colágeno
    g.save(); g.clip(); for (let i = 0; i < 620; i++) { const x = Q() * cw, y = Q() * ch, a = (Q() - .5) * 1.4; g.strokeStyle = ['#d9668e', '#e285a4', '#c85a88'][Q() * 3 | 0]; g.lineWidth = 5 + Q() * 9; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30 * Math.cos(a), y + 40 * Math.sin(a) + 14, x + 60 * Math.cos(a), y + 60 * Math.sin(a) - 14, x + 95 * Math.cos(a), y + 95 * Math.sin(a)); g.stroke(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = '#6a3480'; g.beginPath(); g.ellipse(Q() * cw, Q() * ch, 9, 3, (Q() - .5) * 1.4, 0, 7); g.fill(); } g.restore();
    camino(grasa, Y0); g.fillStyle = '#f0cf76'; g.fill(); // hipodermis: grasa
    g.save(); g.clip(); for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) { const x = i * 56 + (j % 2) * 28 + Q() * 12, y = Yc(Y0 + 1.02) + j * 47 + Q() * 12; g.fillStyle = '#fbe9ac'; g.strokeStyle = '#d6a446'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 27 + Q() * 5, 24 + Q() * 5, Q(), 0, 7); g.fill(); g.stroke(); } g.restore();
    camino(mus, Y0); g.fillStyle = '#a92f55'; g.fill(); // músculo
    g.save(); g.clip(); for (let j = 0; j < 4; j++) { const y = Yc(Y0 + .5) + j * 52 + 16; g.fillStyle = j % 2 ? '#c04468' : '#b8385e'; g.beginPath(); g.roundRect(-20, y, cw + 40, 45, 20); g.fill(); for (let x = j * 7; x < cw; x += 17) { g.fillStyle = 'rgba(70,6,40,.55)'; g.fillRect(x, y, 7, 45); } for (let x = Q() * 90; x < cw; x += 130 + Q() * 60) { g.fillStyle = '#42165a'; g.beginPath(); g.ellipse(x, y + (Q() < .5 ? 6 : 39), 19, 5, 0, 0, 7); g.fill(); } } g.restore();
    const trazo = (pts, ancho, color) => { g.strokeStyle = color; g.lineWidth = ancho; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(Xc(pts[0][0]), Yc(pts[0][1])); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(Xc(pts[i][0]), Yc(pts[i][1]), Xc((pts[i][0] + pts[i + 1][0]) / 2), Yc((pts[i][1] + pts[i + 1][1]) / 2)); g.lineTo(Xc(pts.at(-1)[0]), Yc(pts.at(-1)[1])); g.stroke(); };
    // vasos
    for (const [c, dy] of [['#b8232f', 0], ['#3c5fae', -.09]]) { trazo([[-1.3, Y0 + 1.1 + dy], [-.7, Y0 + 1.2 + dy], [0, Y0 + 1.08 + dy], [.7, Y0 + 1.2 + dy], [1.3, Y0 + 1.12 + dy]], 17, c); for (const x of [-.9, -.2, .55, 1.05]) trazo([[x, Y0 + 1.15 + dy], [x + .08, Y0 + 1.55], [x + .02 + dy, union(x) - .1]], 7, c); }
    if (frontal) { // folículo, glándula sudorípara y nervios
      trazo([[.72, Y0 + H + .02], [.6, Y0 + 1.9], [.42, Y0 + 1.2]], 60, '#9c3f78'); trazo([[.72, Y0 + H + .02], [.6, Y0 + 1.9], [.42, Y0 + 1.2]], 26, '#e9a9bd'); trazo([[.76, Y0 + H + .06], [.6, Y0 + 1.9], [.43, Y0 + 1.25]], 11, '#3a2114');
      g.fillStyle = '#9c3f78'; g.beginPath(); g.ellipse(Xc(.42), Yc(Y0 + 1.19), 46, 54, .3, 0, 7); g.fill(); g.fillStyle = '#5d2a72'; g.beginPath(); g.ellipse(Xc(.43), Yc(Y0 + 1.16), 20, 28, .3, 0, 7); g.fill();
      trazo([[-.55, Y0 + 1.2], [-.62, Y0 + 1.75], [-.5, Y0 + 2.0], [-.58, Y0 + H - .25], [-.5, Y0 + H + .02]], 15, '#8d3c7e');
      for (let i = 0; i < 26; i++) { const x = Xc(-.55) + (Q() - .5) * 110, y = Yc(Y0 + 1.22) + (Q() - .5) * 90; g.strokeStyle = '#8d3c7e'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); }
      const nerv = [[[-1.31, Y0 + .78], [-.9, Y0 + .9], [-.4, Y0 + 1.02], [-.1, Y0 + 1.5], [-.2, Y0 + 1.9], [-.12, union(-.12) - .03]], [[-.4, Y0 + 1.02], [.1, Y0 + 1.0], [.3, Y0 + 1.15]], [[-.1, Y0 + 1.5], [.2, Y0 + 1.75], [.25, union(.25) - .06]], [[-.9, Y0 + .9], [-1, Y0 + 1.6], [-.92, Y0 + 2.0]]];
      nerv.forEach((p, i) => trazo(p, i ? 10 : 17, '#f4d22e'));
      for (const [x, y] of [[-.92, Y0 + 2.04], [-.12, union(-.12) - .04], [.25, union(.25) - .07]]) for (let k = 4; k > 0; k--) { g.strokeStyle = '#d9a916'; g.lineWidth = 4; g.beginPath(); g.ellipse(Xc(x), Yc(y), 6 + k * 5, 4 + k * 4, 0, 0, 7); g.stroke(); }
    }
    if (marcar) { // resalta el tejido elegido
      const zona = { epitelial: [Y0 + H - .55, Y0 + H + .08], conectivo: [Y0 + 1.0, Y0 + H - .46], muscular: [Y0, Y0 + .52], nervioso: [Y0 + .78, Y0 + 2.12] }[val.tejido], x0 = val.tejido === 'nervioso' ? -1.3 : -1.28, x1 = val.tejido === 'nervioso' ? .4 : 1.28;
      g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeRect(Xc(x0), Yc(zona[1]), Xc(x1) - Xc(x0), Yc(zona[0]) - Yc(zona[1])); g.strokeStyle = '#0d8f8a'; g.lineWidth = 7; g.strokeRect(Xc(x0), Yc(zona[1]), Xc(x1) - Xc(x0), Yc(zona[0]) - Yc(zona[1]));
      const txt = (t, x, y, sel) => { g.font = '800 46px Figtree, sans-serif'; const a = g.measureText(t).width + 40; g.fillStyle = sel ? '#0d6f6b' : 'rgba(30,16,30,.86)'; g.beginPath(); g.roundRect(Xc(x) - a / 2, Yc(y) - 34, a, 68, 34); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, Xc(x), Yc(y) + 3); };
      txt('epitelio (epidermis)', -.55, Y0 + H - .16, val.tejido === 'epitelial'); txt('conectivo (dermis)', .72, Y0 + 1.55, val.tejido === 'conectivo'); txt('músculo', .6, Y0 + .25, val.tejido === 'muscular'); txt('nervio', -.86, Y0 + 1.42, val.tejido === 'nervioso');
    }
  };
  const caraF = lienzo(cw, ch, g => pintarCara(g, true, true)), caraL = lienzo(cw, ch, g => pintarCara(g, false, false));
  const matCara = t => new THREE.MeshStandardMaterial({ map: t, roughness: .6, alphaTest: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1 });
  const cara = (t, w, x, y, z, ry) => { const m = malla(new THREE.PlaneGeometry(w, H + .16, 1, 1), matCara(t), piel, x, y, z); m.rotation.y = ry; const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (H + .16) / H); return m; };
  cara(caraF, W, 0, Y0 + (H + .16) / 2, Dp / 2, 0); cara(caraL, Dp, -W / 2, Y0 + (H + .16) / 2, 0, -Math.PI / 2); cara(caraL, Dp, W / 2, Y0 + (H + .16) / 2, 0, Math.PI / 2); cara(caraL, W, 0, Y0 + (H + .16) / 2, -Dp / 2, Math.PI);
  { // superficie de la piel con relieve y vellos
    const g = new THREE.PlaneGeometry(W, Dp, 90, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = suave(Dp / 2, Dp / 2 - .2, z); p.setY(i, sup(x) + k * (ruido(x * 9, z * 9) * .025 - .04 * Math.exp(-((x - .72) ** 2 + (z - .74) ** 2) * 60))); } g.computeVertexNormals();
    malla(g, organico(0xc98a6c, { borde: 0xffd0b0, fb: .25, rug: .6, capa: .25, relieve: .012, escala: 22 }), piel, 0, Y0 + H, 0);
    const pelo = std(0x3a2114, { roughness: .5 }); for (let i = 0; i < 26; i++) { const x = i ? (R() - .5) * (W - .3) : .74, z = i ? (R() - .5) * (Dp - .2) : Dp / 2 - .02, y = Y0 + H + sup(x), h = i ? .16 + R() * .22 : .62; malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x, y - .03, z), V(x + h * .15, y + h * .55, z), V(x + h * .5, y + h * .85, z + .02)]), 14, i ? .006 : .017, 6), pelo, piel); }
    malla(new THREE.BoxGeometry(W + .3, .18, Dp + .3), detallar(std(0x3a2416, { roughness: .35 }), { escala: 2, color2: 0x1e1008, contraste: 1.4, estirar: [.5, 3, 3] }), piel, 0, Y0 - .09, 0); malla(new THREE.BoxGeometry(W + .4, .1, Dp + .4), laton, piel, 0, Y0 - .23, 0);
    malla(new THREE.BoxGeometry(W - .02, .02, Dp - .02), std(0x7a2040), piel, 0, Y0 + .01, 0);
  }
  const motas = polvo(130, [12, 6, 5], 0xffe6b8, .018, .35); escena.add(motas);
  escena.updateMatrixWorld();

  const enMundo = (o, x, y, z) => o.localToWorld(V(x, y, z)).toArray();
  const blanco = enMundo(piel, 0, 1.55, .6), lenteP = enMundo(micro, .02, 1.82, .42);
  const camaras = {
    inicio: { pos: [.1, 3.1, 9.2], mira: [-.05, 2.12, 0], fov: 40, ampMax: 2.3 },
    microscopio: { pos: [-.65, 3.25, 5.9], mira: [-2.3, 2.02, 0], fov: 39, ampMax: 2.3 },
    muestra: { pos: [DISCO.x, DISCO.y, 6.35], mira: [DISCO.x, DISCO.y - .06, DISCO.z], fov: 40, ampMax: 2.3 },
    piel: { pos: [PIEL.x - 2.5, 4.1, 3.9], mira: [PIEL.x, 1.6, PIEL.z], fov: 38, ampMax: 1.4 }
  };

  let anim = 0, campoVis = campo(val.aumento), bVis = null, tinVis = 1, camAct = 'inicio', ultimo = '';
  const pintar = () => { pintarPorta(); pintarPlaca(); const t = val.tejido; if (t !== ultimo) { ultimo = t; pintarCara(caraF.userData.g, true, true); caraF.needsUpdate = true; } };
  pintar();
  const signo = () => Math.sign(val.enfoque - focoCorrecto(val.aumento)) || 1;
  const celP = () => [DISCO.x + .16, DISCO.y + .2, DISCO.z + .02], matP = () => [DISCO.x - .75, DISCO.y - .85, DISCO.z + .02];

  return {
    ambiente: 'fluido', camaras, valores: val,
    controles: [
      { id: 'tejido', t: 'o', n: 'Tejido', op: ORDEN.map(k => [k, TEJIDOS[k].nombre]) },
      { id: 'aumento', t: 'r', n: 'Aumento total', min: 40, max: 1000, paso: 10, u: '×', d: 0 },
      { id: 'enfoque', t: 'r', n: 'Tornillo de enfoque', min: 0, max: 1, paso: .01, d: 2 },
      { id: 'tincion', t: 's', n: 'Tinción H-E' }
    ],
    poner(id, v) {
      if (id === 'tejido') { if (!TEJIDOS[v]) return; val.tejido = v; anim = 1; audio.efecto('toque'); const nuevo = revisar(); pintar(); if (nuevo) avisar(`Tejido ${TEJIDOS[v].nombre.toLowerCase()} enfocado: ${TEJIDOS[v].clave}`, 5); return true; }
      if (id === 'aumento') val.aumento = lim(Math.round(+v / 10) * 10, 40, 1000);
      else if (id === 'enfoque') val.enfoque = lim(+v, 0, 1);
      else if (id === 'tincion') { val.tincion = !!v; audio.efecto('gota'); pintarPorta(); if (!val.tincion) avisar('Sin teñir, casi todo se ve transparente. La tinción H-E pinta los núcleos de azul violeta y el citoplasma de rosado.', 6); return true; }
      else return;
      pintarPlaca();
      if (revisar()) { audio.efecto('logro'); avisar(`¡Enfocado! Tejido ${TEJIDOS[val.tejido].nombre.toLowerCase()}: ${TEJIDOS[val.tejido].clave}`, 5); }
      else if (!explicado && id === 'aumento' && val.aumento >= 400) { explicado = true; avisar('Con más aumento el campo es más pequeño y el enfoque más delicado: vuelve a mover el tornillo despacio.', 5); }
    },
    lecturas() {
      const T = TEJIDOS[val.tejido], ob = objetivo(val.aumento);
      return [['Muestra', T.nombre], ['Aumento', `${val.aumento}× (ocular 10× · objetivo ${ob}×)`], ['Campo visible', `≈ ${fmt(campo(val.aumento), 0)} µm`], ['Imagen', nitido(val.aumento, val.enfoque) ? 'Nítida' : val.enfoque < focoCorrecto(val.aumento) ? 'Borrosa: sube el tornillo' : 'Borrosa: baja el tornillo'], ['Función', T.funcion], ['Tejidos vistos', `${vistos.size} de 4`]];
    },
    estado() { return { ...val, nitido: nitido(val.aumento, val.enfoque), vistos: vistos.size, funcion: TEJIDOS[val.tejido].funcion, campo: campo(val.aumento) }; },
    puntos: [
      { id: 'celula', n: 'Célula', p: celP, cam: 'muestra' }, { id: 'matriz', n: 'Matriz extracelular', p: matP, cam: 'muestra' },
      { id: 'lente', n: 'Objetivo', p: lenteP, cam: 'microscopio' }, { id: 'organo', n: 'En un órgano: la piel', p: blanco, cam: 'piel' }
    ],
    alIr(k) { camAct = k; },
    tocar(ray) {
      const h = ray.intersectObject(vista)[0];
      if (h) { const r = Math.hypot(h.uv.x - .5, h.uv.y - .5) * 2; if (r <= 1) { audio.efecto('burbuja'); return r < .45 ? 'celula' : 'matriz'; } }
      if (ray.intersectObject(micro, true)[0]) { audio.efecto('toque'); return 'lente'; }
      if (ray.intersectObject(piel, true)[0]) { audio.efecto('toque'); return 'organo'; }
    },
    foco: () => esc.orb.d,
    tick(dt, t) {
      const k = 1 - Math.exp(-dt * 7);
      campoVis = Math.exp(mez(Math.log(campoVis), Math.log(campo(val.aumento)), k));
      const b = signo() * desenfoque(val.aumento, val.enfoque); bVis = bVis === null ? b : mez(bVis, b, k);
      tinVis = mez(tinVis, val.tincion ? 1 : 0, k); anim = Math.max(0, anim - dt * 2.2);
      const c = CENTRO[val.tejido], z = ZOOM_CENTRO[val.tejido], q = suave(Math.log(45), Math.log(450), Math.log(campoVis));
      U.uT.value = t % 2000; U.uTej.value = ORDEN.indexOf(val.tejido); U.uCampo.value = campoVis; U.uB.value = bVis * campoVis; U.uDz.value = campoVis * .004; U.uTin.value = tinVis; U.uAlfa.value = 1 - anim * anim; U.uExp.value = esc.fin.uniforms.uExp.value;
      U.uC.value.set(mez(c[0], z[0], q), mez(c[1], z[1], q));
      // microscopio: el tornillo gira y mueve el tubo; el revólver pone el objetivo elegido al frente
      for (const [g, ch_] of perillas) g.rotation.y = ch_.rotation.y = val.enfoque * 9;
      optica.position.y = (val.enfoque - .5) * .11;
      const obj = [4, 10, 40, 100].indexOf(objetivo(val.aumento)), meta = -obj * Math.PI / 2; let da = meta - revolver.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); revolver.rotation.y += da * k;
      haz.material.opacity = .1 + .025 * Math.sin(t * 1.7);
      motas.userData.u.t.value = t;
    }
  };
}

// ——— Histología: cada punto del campo se calcula en micrómetros; el desenfoque ablanda cada estructura según su profundidad ———
const GLSL_TEJIDOS = /* glsl */`
uniform float uT,uTej,uCampo,uB,uDz,uTin,uAlfa,uExp;uniform vec2 uC;varying vec2 vUv;
float pix;
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float f2(vec2 p){return .55*n2(p)+.3*n2(p*2.07+7.3)+.15*n2(p*4.3+1.7);}
float W(float h){return pix+abs(uB+(h-.5)*uDz);}
float cov(float d,float w){return 1.-smoothstep(-w,w,d);}
/* ruido de grano «s» µm que se borra cuando el desenfoque es mayor que el grano */
float grano(vec2 p,float s,float w){return mix(.5,n2(p/s),smoothstep(.35,1.6,s/w));}
float elipse(vec2 q,vec2 r){float k=length(q/r);return (k-1.)*min(r.x,r.y);}
float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r0,r1,h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

const vec3 VIDRIO=vec3(.925,.915,.91),NUC=vec3(.31,.17,.49),NUCL=vec3(.17,.07,.30),CITO=vec3(.86,.49,.67),COLA=vec3(.88,.44,.60);

/* núcleo con cromatina granular, membrana y nucléolo */
vec3 nucleo(vec3 c,vec2 q,vec2 r,float h,float palido,float w){
  float d=elipse(q,r);if(d>w+1.)return c;
  vec3 k=mix(NUC,vec3(.66,.52,.76),palido);
  float g=grano(q+h*37.,.9,w),g2=grano(q*1.3+h*11.,2.2,w);
  k=mix(k,NUCL,smoothstep(.55,.85,g)*(1.-palido*.4)+smoothstep(.6,.8,g2)*.35);
  k=mix(k,vec3(.72,.58,.80),smoothstep(.42,.15,g2)*.35*(.4+palido));
  k=mix(k,NUCL,cov(abs(d+.35)-.3,w)*.8);
  k=mix(k,vec3(.16,.04,.24),cov(length(q-r*vec2(h1(h)-.5,h1(h+1.)-.5)*.6)-min(r.x,r.y)*.22,w));
  return mix(c,k,cov(d,w));
}
vec3 eritrocito(vec3 c,vec2 q,float r,float w){float d=length(q)-r;vec3 k=mix(vec3(.93,.52,.46),vec3(.78,.17,.22),smoothstep(0.,r*.75,length(q)));return mix(c,k,cov(d,w));}
vec3 capilar(vec3 c,vec2 q,float r,float w){
  q*=rot(.5);q.y*=1.25;float d=length(q)-r;if(d>4.+w)return c;
  c=mix(c,vec3(.78,.42,.64),cov(d-2.2,w));c=mix(c,VIDRIO,cov(d,w));
  c=eritrocito(c,q-vec2(-r*.35,r*.1),min(3.7,r*.5),w);c=eritrocito(c,q-vec2(r*.4,-r*.25),min(3.6,r*.46),w);
  return nucleo(c,q-vec2(r*.1,r+.6),vec2(min(5.,r*.6),1.3),.3,0.,w);
}

vec3 conectivo(vec2 p){
  float w=W(.5);vec3 c=mix(vec3(.93,.80,.85),vec3(.96,.88,.90),f2(p*.08));
  c=mix(c,vec3(.86,.66,.77),(grano(p,1.1,w)-.5)*.5);
  for(int k=0;k<4;k++){
    float fk=float(k),a=k==0?.18:k==1?-.5:k==2?.75:-.08;vec2 q=rot(a)*p;
    q.y+=13.*(n2(vec2(q.x*.022,fk*7.))-.5)+2.4*sin(q.x*.11+fk*2.+n2(q*.03)*4.);
    float s=k<2?15.:11.,i=floor(q.y/s),fy=q.y-(i+.5)*s,h=h2(vec2(i,fk*13.+3.));
    float pres=smoothstep(.34,.5,n2(vec2(q.x*.011+h*31.,i*.7+fk)));
    float half_=(k<2?2.2+3.6*h:1.6+2.*h)*pres,wk=W(h);
    float d=abs(fy)-half_;float m=cov(d,wk)*smoothstep(0.,.15,pres);
    vec3 col=mix(COLA,vec3(.93,.60,.70),h1(h*7.+fk));
    col*=.88+.24*grano(vec2(q.x*.14,q.y*1.25),1.,wk);
    col=mix(col,vec3(.97,.78,.83),cov(abs(fy-half_*.3*sin(q.x*.09+h*9.))-.35,wk)*.55);
    col=mix(col,vec3(.70,.30,.50),smoothstep(-1.4,0.,d)*.4);
    c=mix(c,col,m*.94);
  }
  for(int k=0;k<2;k++){ /* fibras elásticas */
    float fk=float(k);vec2 q=rot(k==0?-.25:1.05)*p;q.y+=6.*sin(q.x*.06+fk)+9.*n2(vec2(q.x*.03,fk));
    float i=floor(q.y/34.),fy=q.y-(i+.5)*34.,h=h2(vec2(i,fk+40.));
    float pres=step(.45,n2(vec2(q.x*.02+h*9.,h*5.)));
    c=mix(c,vec3(.43,.17,.40),cov(abs(fy)-.55,W(h))*pres*.85);
  }
  vec2 G=vec2(36.,27.),g=floor(p/G+.5);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 id=g+vec2(i,j);float h=h2(id+5.),hb=h2(id+19.);vec2 o=id*G+(vec2(h,hb)-.5)*G*.65;
    if(id==vec2(0.))o=vec2(0.);
    vec2 q=rot(.18+(h2(id+2.)-.5)*.7+(id==vec2(0.)?0.:step(.6,hb)*-.65))*(p-o);
    if(id==vec2(0.)||h2(id+9.)<.75){
      float wk=W(id==vec2(0.)?.5:h);
      float dc=elipse(q-vec2(0.,.4*sin(q.x*.2)),vec2(19.,2.6))+ (n2(q*.35+h*9.)-.5)*1.4;
      c=mix(c,vec3(.80,.47,.70),cov(dc,wk)*.7);
      c=nucleo(c,q+vec2(0.,.15*sin(q.x*.4)),vec2(6.4,2.1),h,id==vec2(0.)?.25:.0,wk);
    } else if(h2(id+31.)<.4){ /* linfocitos y mastocitos */
      float wk=W(hb);if(h<.5){c=mix(c,vec3(.72,.55,.76),cov(length(q)-4.6,wk));c=nucleo(c,q-vec2(.5,0.),vec2(3.4,3.3),hb,0.,wk);}
      else{c=mix(c,vec3(.62,.28,.58),cov(length(q)-5.5,wk));c=mix(c,vec3(.34,.08,.40),smoothstep(.5,.75,grano(q,.9,wk))*cov(length(q)-5.,wk));c=nucleo(c,q,vec2(2.2,2.),hb,.5,wk);}
    }
  }
  c=capilar(c,p-vec2(74.,-46.),13.,W(.4));c=capilar(c,p-vec2(-118.,62.),9.,W(.6));c=capilar(c,p-vec2(-60.,-150.),11.,W(.5));
  return c;
}

float basal(float x){return -72.+30.*sin(x*.034+1.)+13.*sin(x*.083+2.)+4.*n2(vec2(x*.06,3.));}
vec3 epitelio(vec2 p){
  vec2 q=p+vec2(n2(p*.07)-.5,n2(p*.07+9.)-.5)*4.6+vec2(n2(p*.28)-.5,n2(p*.28+4.)-.5)*1.3;
  float B=basal(p.x),S=116.+7.*sin(p.x*.021)+6.*n2(vec2(p.x*.07,7.))+2.5*n2(vec2(p.x*.3,1.)),w=W(.5);
  vec3 c=VIDRIO;
  if(p.y<B+3.){ vec3 k=conectivo(p*1.15+vec2(30.,90.));k=mix(k,vec3(.95,.84,.88),.18);c=k; }
  if(p.y>B-6.&&p.y<S+14.){
    float Be=mix(B,-68.,smoothstep(8.,105.,q.y-B)),H=S-Be,r=clamp((q.y-Be)/H,0.,1.),N=18.5;
    float v=(r+.7*r*r*r)/1.7*N-uT*.028,row=floor(v),fy=fract(v);
    float th=H*1.7/(N*(1.+2.1*r*r)),rr=clamp(r+(.5-fy)*th/H,0.,1.);
    float ro=clamp((row+.5+uT*.028)/N,0.,1.);
    float Wd=mix(8.4,30.,ro*ro)+2.4*smoothstep(.08,.3,ro);
    float u=q.x/Wd+h1(row*3.7)*7.,col=floor(u),fx=u-col;
    float L=(h2(vec2(col,row))-.5)*.5+(fy-.5)*(h2(vec2(col,row+50.))-.5)*.5;
    float R=1.+(h2(vec2(col+1.,row))-.5)*.5+(fy-.5)*(h2(vec2(col+1.,row+50.))-.5)*.5;
    if(fx<L){col-=1.;R=L+1.;L=(h2(vec2(col,row))-.5)*.5+(fy-.5)*(h2(vec2(col,row+50.))-.5)*.5;fx+=1.;}
    else if(fx>R){col+=1.;L=R-1.;R=1.+(h2(vec2(col+1.,row))-.5)*.5+(fy-.5)*(h2(vec2(col+1.,row+50.))-.5)*.5;fx-=1.;}
    float h=h2(vec2(col*1.7,row*2.3)),wk=W(h);
    float ds=min(fx-L,R-fx)*Wd,dr=min(fy,1.-fy)*th;
    float k_=max(3.-abs(ds-dr),0.)/3.,db=min(ds,dr)-k_*k_*.75; /* distancia al borde, esquinas redondas */
    float bas=1.-smoothstep(.07,.28,rr),sup=smoothstep(.62,.9,rr);
    vec3 cito=mix(mix(vec3(.85,.52,.71),vec3(.72,.40,.68),bas),vec3(.92,.58,.68),sup);
    cito=mix(cito,cito*vec3(1.08,1.05,1.04),step(.72,h2(vec2(row,col)))*.8);
    cito*=.9+.2*grano(q,1.4,wk);
    float esp=.4+.12*(1.-sup)+(1.-bas)*(1.-sup)*.42*(grano(p,1.15,wk)-.5)*2.; /* puentes intercelulares */
    vec3 borde=mix(vec3(.95,.80,.86),vec3(.72,.34,.55),sup);
    vec3 k=mix(cito,borde,cov(db-esp,wk));
    vec2 ctr=vec2((L+R)*.5+(h1(h*9.)-.5)*.16,.5+(h1(h*5.)-.5)*.14);
    vec2 d=vec2((fx-ctr.x)*Wd,(fy-ctr.y)*th);d=rot((h1(h*3.)-.5)*mix(.5,.15,sup))*d;
    vec2 rn=mix(vec2(4.,4.6),vec2(2.7,6.),bas);rn=mix(rn,vec2(7.4,1.7),sup);rn*=.88+.26*h1(h*13.);
    rn.y=min(rn.y,th*.41);rn.x=min(rn.x,Wd*.36);
    k=mix(k,vec3(.94,.79,.86),cov(elipse(d,rn+1.3),wk)*.6*(1.-bas));
    bool mitosis=bas>.5&&h>.9; /* división en la capa basal */
    if(mitosis){k=mix(k,vec3(.93,.78,.86),cov(elipse(d,vec2(3.6,6.)),wk));float pl=elipse(d+vec2(0.,(n2(d*1.3)-.5)*1.5),vec2(3.4,1.5));k=mix(k,NUCL,cov(pl,wk));}
    else if(h1(h*21.)>.12*sup+smoothstep(.93,1.,rr)*.6) k=nucleo(k,d,rn,h,(1.-bas)*(1.-sup)*.55,wk);
    /* escamas que se desprenden en la superficie */
    float dentro=cov(B-q.y,w)*cov(q.y-S,w);
    float esc_=cov(abs(q.y-S-5.-3.*sin(q.x*.11))-1.6,w)*step(.62,n2(vec2(q.x*.045,2.)));
    c=mix(c,k,dentro);c=mix(c,vec3(.89,.55,.68),esc_);
    c=mix(c,vec3(.74,.34,.58),cov(abs(p.y-B)-1.15,W(.5)));
  }
  return c;
}

vec3 musculo(vec2 p){
  float w=W(.5);
  float y=p.y+5.*sin(p.x*.011+.4)-5.*sin(.4)+3.*(n2(vec2(p.x*.02,9.))-n2(vec2(0.,9.)));
  float P=57.,i=floor(y/P+.5),fy=y-i*P,h=h1(i*3.1+4.);
  float hw=24.6+2.4*(h-.5)+1.2*(n2(vec2(p.x*.07,i))-.5);
  float wk=W(i==0.?.5:h);
  vec3 c=mix(vec3(.95,.86,.89),vec3(.88,.66,.76),smoothstep(.4,.75,f2(p*vec2(.07,.4))));
  { /* capilares y núcleos de fibroblastos en el endomisio */
    float ig=floor(y/P),gy=y-(ig+.5)*P,xs=p.x+h1(ig)*90.,ix=floor(xs/31.),fx=xs-(ix+.5)*31.,hh=h2(vec2(ix,ig));
    if(hh<.4)c=eritrocito(c,vec2(fx,gy*1.15),3.4,W(hh*2.));else if(hh>.82)c=nucleo(c,vec2(fx,gy),vec2(6.,1.3),hh,0.,wk);
  }
  float d=abs(fy)-hw;
  if(d<wk*2.){
    float x=p.x+h*2.6+1.1*(n2(vec2(fy*.16,i*5.))-.5)+fy*(h-.5)*.09;
    float fase=fract(x/2.7),vis=smoothstep(.55,2.,2.7/wk);
    float tri=abs(fase-.5)*2.;                               /* 0 en el centro de la banda A, 1 en la línea Z */
    float banda=smoothstep(.62,.38,tri),z=smoothstep(.8,.97,tri),hz=smoothstep(.2,.05,tri);
    vec3 fib=mix(vec3(.80,.33,.52),vec3(.86,.42,.59),h);
    vec3 estr=mix(vec3(.93,.62,.74),vec3(.60,.17,.43),banda);estr=mix(estr,vec3(.55,.15,.42),z);estr=mix(estr,vec3(.74,.31,.52),hz*.7);
    fib=mix(fib,mix(estr,fib,.08),vis*.92);
    fib*=.9+.2*grano(vec2(x*.12,fy*1.5),1.,wk);                 /* miofibrillas */
    fib=mix(fib,vec3(.93,.66,.76),smoothstep(.72,.9,n2(vec2(p.x*.02+i*9.,fy*.55)))*.5);
    fib=mix(fib,vec3(.64,.23,.46),smoothstep(-3.,0.,d)*.35);
    c=mix(c,fib,cov(d,wk));
    for(int s=-1;s<=1;s+=2){ /* núcleos alargados pegados a la membrana */
      float fs=float(s),L=58.,off=i==0.?(s==1?0.:29.):h1(i+fs*7.)*L;
      float xs=p.x-off,ix=floor(xs/L+.5),hh=h2(vec2(ix+fs*9.,i+3.));
      vec2 qn=vec2(xs-ix*L-(ix==0.&&i==0.&&s==1?0.:(hh-.5)*18.),fy-fs*(hw-3.2));
      c=mix(c,vec3(.93,.70,.80),cov(elipse(qn,vec2(12.,3.6)),wk)*.6*cov(d,wk));
      c=nucleo(c,qn,vec2(7.6+3.*hh,2.5),hh,.22,wk);
    }
  }
  return c;
}

vec3 neurona(vec3 c,vec2 p,vec2 o,float R,float s,float w){
  vec2 q=p-o;if(dot(q,q)>R*R*22.)return c;
  q+=vec2(n2(p*.08+s)-.5,n2(p*.08+s+5.)-.5)*R*.16;
  float d=elipse(rot(s)*q,vec2(R*.93,R*.74));
  for(int i=0;i<5;i++){
    float fi=float(i),a=s*3.+fi*1.256+(h1(s+fi)-.5)*.7,L=R*(2.+2.4*h1(s*2.+fi));
    vec2 m=vec2(cos(a),sin(a))*L*.5,e=m+vec2(cos(a+(h1(fi+s*5.)-.5)*1.3),sin(a+(h1(fi+s*5.)-.5)*1.3))*L*.55;
    float d1=seg(q,vec2(0.),m,R*.38,R*.13),d2=seg(q,m,e,R*.13,R*.035);
    float k=R*.34,hh=max(k-abs(d-d1),0.)/k;d=min(min(d,d1)-hh*hh*k*.25,d2);
  }
  c=mix(c,vec3(.965,.93,.945),cov(d-2.4,w)*.75);               /* halo de retracción */
  vec3 k=mix(vec3(.80,.47,.70),vec3(.73,.42,.70),n2(q*.1));
  float nis=smoothstep(.50,.72,f2(q*.34+s*9.));nis*=smoothstep(.5,2.,2.6/w);
  k=mix(k,vec3(.37,.22,.60),nis*.9);k*=.92+.16*grano(q,.8,w);
  k=mix(k,vec3(.60,.28,.58),smoothstep(-1.6,0.,d)*.5);
  c=mix(c,k,cov(d,w));
  float rn=R*.37,dn=length(q*vec2(1.,1.08))-rn;
  if(dn<w+1.){
    vec3 n=vec3(.86,.75,.88);n=mix(n,vec3(.62,.45,.74),smoothstep(.55,.8,grano(q,.75,w))*.8+smoothstep(.62,.8,grano(q*1.1+3.,2.,w))*.4);
    n=mix(n,vec3(.40,.22,.56),cov(abs(dn+.4)-.4,w));
    float dl=length(q-vec2(rn*.18,rn*.1))-rn*.27;n=mix(n,vec3(.20,.05,.34),cov(dl,w));n=mix(n,vec3(.40,.20,.54),cov(dl,w)*smoothstep(.55,.75,grano(q,.6,w)));
    c=mix(c,n,cov(dn,w));
  }
  return c;
}
vec3 nervio(vec2 p){
  float w=W(.5);
  vec3 c=mix(vec3(.90,.72,.82),vec3(.85,.66,.81),f2(p*.035));
  c=mix(c,vec3(.74,.50,.74),(grano(p,2.6,w)-.5)*.75);c=mix(c,vec3(.96,.86,.92),smoothstep(.6,.85,grano(p+31.,1.2,w))*.6);
  for(int k=0;k<3;k++){ /* prolongaciones cortadas: el neuropilo */
    float fk=float(k);vec2 q=rot(fk*1.1+.3)*p;q.y+=14.*n2(q*.022+fk*9.);
    float i=floor(q.y/13.),fy=q.y-(i+.5)*13.,h=h2(vec2(i,fk+70.));
    float m=cov(abs(fy)-.5-h*1.5,W(h))*step(.55,n2(vec2(q.x*.028+h*19.,h*7.)));
    c=mix(c,vec3(.75,.43,.68),m*.75);
  }
  vec2 g=floor(p/19.+.5);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ /* glía */
    vec2 id=g+vec2(i,j);float h=h2(id+71.);if(h>.5||id==vec2(0.))continue;vec2 o=(id+(vec2(h2(id+3.),h2(id+8.))-.5)*.7)*19.;float wk=W(h*2.);
    float r=2.1+1.7*h2(id+12.);
    if(h<.17)c=mix(c,vec3(.97,.92,.95),cov(length(p-o)-r*1.8,wk)*.9);
    c=nucleo(c,rot(h*20.)*(p-o),vec2(r*(h>.38?1.7:1.05),r*(h>.38?.7:1.)),h,h>.17&&h<.3?.5:0.,wk);
  }
  c=capilar(c,p-vec2(-52.,-38.),8.,W(.5));c=capilar(c,p-vec2(96.,120.),10.,W(.4));
  c=neurona(c,p,vec2(0.,0.),24.,.4,W(.5));
  c=neurona(c,p,vec2(104.,44.),21.,2.3,W(.72));
  c=neurona(c,p,vec2(-96.,66.),26.,4.1,W(.3));
  c=neurona(c,p,vec2(-118.,-86.),19.,1.4,W(.6));
  c=neurona(c,p,vec2(40.,-118.),23.,5.2,W(.45));
  c=neurona(c,p,vec2(150.,-70.),18.,3.3,W(.7));
  c=neurona(c,p,vec2(20.,150.),17.,.9,W(.35));
  return c;
}

/* Inversa de la curva ACES del render final, para que los colores de la tinción salgan fieles. */
vec3 inversa(vec3 s){
  const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  vec3 t=mix(s/12.92,pow(max((s+.055)/1.055,vec3(0.)),vec3(2.4)),step(.04045,s));
  vec3 y=clamp(inverse(b)*t,0.,.93),A=1.-.983729*y,B=.0245786-.432951*y,C=.000090537+.238081*y;
  vec3 v=(-B+sqrt(max(B*B+4.*A*C,vec3(0.))))/(2.*A);return max(inverse(a)*v,vec3(0.))/1.35/uExp;
}
void main(){
  vec2 uv=vUv-.5;float r=length(uv)*2.;if(r>1.)discard;
  vec2 p=uv*uCampo+uC;pix=max(length(fwidth(p))*.6,1e-4);
  vec3 c=uTej<.5?epitelio(p):uTej<1.5?conectivo(p):uTej<2.5?musculo(p):nervio(p);
  /* sin teñir: casi transparente, solo se adivinan los contornos */
  float l=dot(c,vec3(.3,.55,.15));vec3 sin_=vec3(.90,.905,.885)-vec3(max(.92-l,0.))*.17-vec3(min(fwidth(l)*1.1,.14));
  c=mix(sin_,c,uTin);
  c=mix(c,VIDRIO,1.-uAlfa);
  c*=1.-.22*smoothstep(.72,1.,r);c=mix(c,c*vec3(.86,.93,1.02),smoothstep(.9,1.,r));
  c*=1.-.55*smoothstep(.965,1.,r);
  gl_FragColor=vec4(inversa(clamp(c,0.,.925)),1.);
}`;
