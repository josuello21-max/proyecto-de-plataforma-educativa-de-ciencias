// Núcleo: cámara de decaimiento con cientos de núcleos, banco de blindaje y piscina de reactor con resplandor azul.
import { azar, lim, mez, fmt, suave, lienzo, matriz, unir, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import * as N from '../modelos/nucleo.js';

const COLISO = { C14: 0x7dff6a, I131: 0xc97bff, Co60: 0x45e0ff, U238: 0xffc23a };
const MAXN = 800, RAD = { alfa: 'Alfa (α)', beta: 'Beta (β)', gamma: 'Gamma (γ)' }, MAT = { nada: 'Nada', papel: 'Papel', aluminio: 'Aluminio', plomo: 'Plomo' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x03070f);
  escena.add(fondo(0x03070f, 0x0b1830, 0x0e2430, .75));
  escena.environment = esc.entorno({ arriba: 0x60789c, abajo: 0x15100c, luces: [[-7, 8, 7, 7, 5, 0xfff0dc, 12], [10, 4, 2, 3, 8, 0x6fb4ff, 8], [0, 10, -8, 10, 2, 0x9fd0ff, 4]], fuerza: .55 });
  const sol = new THREE.DirectionalLight(0xffeeda, 2.2); sol.position.set(-5, 9, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 28 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x5aa0ff, 1.2); contra.position.set(6, 4, -7); escena.add(sol, contra, new THREE.HemisphereLight(0x5f7fae, 0x1c120c, .5));
  esc.bloom.strength = .38; esc.bloom.radius = .55; esc.bloom.threshold = 1; esc.dof.uniforms.uAp.value = .2; esc.fin.uniforms.uVin.value = .65;

  const val = { modo: 'decaimiento', isotopo: 'C14', n0: 400, tiempo: 0, correr: false, blindaje: 'nada', rad: 'alfa', moderar: 1 };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const pon = (padre, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const brillo = (padre, color, tam, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); padre.add(s); return s; };
  const cartel = (padre, w, h, ancho, dibujar) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.pintar = (...a) => { const { g } = t.userData; g.clearRect(0, 0, w, h); dibujar(g, w, h, ...a); t.needsUpdate = true; }; padre.add(m); return m; };
  const texto = (padre, txt, tam = .25, color = '#dfeeff') => { const t = lienzo(768, 96, g => { g.font = '700 52px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(txt, 384, 50, 750); g.fillStyle = color; g.fillText(txt, 384, 50, 750); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(tam * 8, tam, 1); padre.add(s); return s; };

  const acero = std(0xaeb8c4, { metalness: 1, roughness: .28 }), aceroO = std(0x3a424e, { metalness: .85, roughness: .4 }), laton = std(0xc9a050, { metalness: 1, roughness: .28 }), negro = std(0x14161a, { roughness: .45, metalness: .35 });
  const banco = detallar(std(0x232a34, { roughness: .45, metalness: .55 }), { escala: 3, relieve: .012, color2: 0x11151c, contraste: 1.2 });
  const plomoM = detallar(std(0x5b626e, { roughness: .55, metalness: .8 }), { escala: 5, relieve: .03, color2: 0x363b44, contraste: 1.4 });

  const D = new THREE.Group(), B = new THREE.Group(), F = new THREE.Group(); escena.add(D, B, F); B.visible = F.visible = false;

  // Contador Geiger con aguja
  function geiger(padre) {
    const g = new THREE.Group(); padre.add(g);
    pon(g, new THREE.BoxGeometry(1.5, 1.15, .55), std(0xd9a327, { roughness: .38, metalness: .25 }), 0, 0, 0);
    pon(g, new THREE.BoxGeometry(1.6, .12, .62), negro, 0, -.62, 0); pon(g, new THREE.TorusGeometry(.5, .06, 10, 32, Math.PI), negro, 0, .58, 0);
    const esfera = cartel(g, 384, 256, 1.18, (c, w, h) => {
      c.fillStyle = '#f3ecd8'; c.beginPath(); c.roundRect(0, 0, w, h, 24); c.fill(); c.strokeStyle = '#222'; c.fillStyle = '#222'; c.lineWidth = 5; c.beginPath(); c.arc(192, 220, 160, Math.PI * 1.17, Math.PI * 1.83); c.stroke();
      c.strokeStyle = '#c0392b'; c.lineWidth = 12; c.beginPath(); c.arc(192, 220, 148, Math.PI * 1.68, Math.PI * 1.83); c.stroke(); c.strokeStyle = '#222'; c.lineWidth = 3;
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.17 + i * .066); c.beginPath(); c.moveTo(192 + Math.cos(a) * 160, 220 + Math.sin(a) * 160); c.lineTo(192 + Math.cos(a) * 178, 220 + Math.sin(a) * 178); c.stroke(); }
      c.font = '700 30px Figtree,sans-serif'; c.textAlign = 'center'; c.fillText('CUENTAS POR SEGUNDO', 192, 244);
    }); esfera.position.set(0, .06, .29); esfera.userData.pintar();
    const aguja = new THREE.Group(); aguja.position.set(0, -.2, .31); g.add(aguja); pon(aguja, new THREE.BoxGeometry(.02, .52, .01), new THREE.MeshBasicMaterial({ color: 0x15100c }), 0, .26, 0, false);
    pon(g, new THREE.SphereGeometry(.05, 12, 8), negro, 0, -.2, .31);
    const led = brillo(g, 0xff4a30, .28, 0); led.position.set(.62, .42, .32);
    g.poner = v => { aguja.rotation.z = mez(.95, -.95, lim(v, 0, 1)); led.material.opacity += (lim(v * 3, 0, .8) - led.material.opacity) * .04; };
    return g;
  }
  let tasa = 0, ultClic = 0;
  function clicGeiger(t) { if (t - ultClic > .07 && !esc.quieto) { ultClic = t; audio.golpe?.({ f: 2600, tipo: 'bandpass', q: 2, d: .018, v: .12 }); } }

  // ═════════════ DECAIMIENTO ═════════════
  pon(D, torno([[0, -.7], [2.95, -.7], [3.05, -.55], [2.75, -.4], [2.65, -.04], [0, -.04]], 80), banco);
  pon(D, new THREE.TorusGeometry(2.62, .085, 14, 120).rotateX(Math.PI / 2), laton, 0, 0, 0);
  const rej = lienzo(1024, 1024, (g, w) => { g.fillStyle = '#081018'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(110,170,220,.28)'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.arc(w / 2, w / 2, i * 64, 0, 7); g.stroke(); } for (let a = 0; a < 24; a++) { g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + Math.cos(a / 24 * 6.283) * 500, w / 2 + Math.sin(a / 24 * 6.283) * 500); g.stroke(); } });
  pon(D, new THREE.CircleGeometry(2.55, 96).rotateX(-Math.PI / 2), std(0xffffff, { map: rej, roughness: .5, metalness: .3 }), 0, .005, 0);
  const cupula = pon(D, new THREE.CylinderGeometry(2.62, 2.62, .6, 96, 1, true), vidrio(0x9fd8ff, .06), 0, .3, 0, false); cupula.renderOrder = 5;
  pon(D, new THREE.TorusGeometry(2.62, .03, 10, 120).rotateX(Math.PI / 2), acero, 0, .6, 0);
  const gN = new THREE.SphereGeometry(1, 12, 9);
  const vivos = new THREE.InstancedMesh(gN, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .22, metalness: .15, envMapIntensity: .5, emissive: 0xffffff, emissiveIntensity: .25 }), MAXN);
  vivos.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)\nfloat cara=clamp(dot(normal,normalize(vViewPosition)),0.,1.),vivo=smoothstep(.35,.9,max(vColor.r,max(vColor.g,vColor.b)));totalEmissiveRadiance=vColor.rgb*(.06+.5*vivo)*(.12+.88*cara*cara*cara)+vColor.rgb*pow(1.-cara,3.)*(.15+.5*vivo);diffuseColor.rgb*=.75;\n#endif'); };
  vivos.receiveShadow = true; vivos.frustumCulled = false; D.add(vivos);
  const posN = new Float32Array(MAXN * 3); let rn = .08, tiempos = N.muestra(MAXN, 1), semilla = 1, vivo = new Uint8Array(MAXN), sacude = new Float32Array(MAXN);
  const halos = new Float32Array(MAXN * 3), gH = new THREE.BufferGeometry(); gH.setAttribute('position', new THREE.BufferAttribute(halos, 3));
  const halo = new THREE.Points(gH, new THREE.PointsMaterial({ map: texturaPunto(), color: 0xffffff, size: .42, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending })); halo.frustumCulled = false; D.add(halo);
  function colocar() {
    rn = lim(1.45 / Math.sqrt(val.n0), .055, .17); const R0 = 2.32;
    for (let i = 0; i < val.n0; i++) { const r = R0 * Math.sqrt((i + .5) / val.n0), a = i * 2.39996; posN.set([Math.cos(a) * r, rn + .02, Math.sin(a) * r], i * 3); }
    vivos.count = val.n0; vivo.fill(1); sacude.fill(0);
  }
  // trazas de las partículas emitidas al decaer
  const NT = 70, cil = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0), Y = V(0, 1, 0);
  const trazas = Array.from({ length: NT }, () => { const m = new THREE.Mesh(cil, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; D.add(m); const s = brillo(D, 0xffffff, .3, 0); return { m, s, t: 9, o: V(), d: V() }; });
  let iT = 0; const R = azar(21);
  function emitir(i) {
    const q = trazas[iT = (iT + 1) % NT], a = R() * 6.283, b = .25 + R() * 1.1; q.t = 0; q.o.fromArray(posN, i * 3); q.d.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    const alfa = N.ISOTOPOS[val.isotopo].emite === 'alfa'; q.m.material.color.set(alfa ? 0xffb0a0 : 0x9fd4ff); q.s.material.color.set(alfa ? 0xffd0c0 : 0xd0ecff); q.g = alfa ? .022 : .009; q.v = alfa ? 1.6 : 2.6;
  }
  function aplicar(emite = true) {
    let nuevos = 0; const ci = new THREE.Color(COLISO[val.isotopo]), hijo = new THREE.Color(0x34487a), m = new THREE.Matrix4(), s = V();
    for (let i = 0; i < val.n0; i++) {
      const v = tiempos[i] > val.tiempo ? 1 : 0; if (vivo[i] && !v && emite) { if (nuevos++ < 10) emitir(i); sacude[i] = 1; tasa += 1; } vivo[i] = v;
      vivos.setColorAt(i, v ? ci : hijo); m.makeTranslation(posN[i * 3], posN[i * 3 + 1], posN[i * 3 + 2]); m.scale(s.setScalar(rn * (v ? 1 : .82))); vivos.setMatrixAt(i, m);
      halos.set(v ? [posN[i * 3], posN[i * 3 + 1] + .02, posN[i * 3 + 2]] : [0, -99, 0], i * 3);
    }
    vivos.instanceMatrix.needsUpdate = true; if (vivos.instanceColor) vivos.instanceColor.needsUpdate = true; gH.setDrawRange(0, val.n0); gH.attributes.position.needsUpdate = true; halo.material.color.set(COLISO[val.isotopo]); halo.material.size = rn * 5;
    return nuevos;
  }
  // columnas: cuántos quedan al cabo de cada vida media
  const columnas = new THREE.Group(); columnas.position.set(0, -.04, -3.25); D.add(columnas);
  pon(columnas, new THREE.BoxGeometry(6, .14, .55), banco, 0, -.02, 0);
  const HCOL = 2.5, gB = new THREE.BoxGeometry(.34, 1, .34).translate(0, .5, 0);
  const matCol = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .6, roughness: .3, transparent: true, opacity: .88 });
  const barras = Array.from({ length: 11 }, (_, i) => {
    const x = (i - 5) * .52, m = pon(columnas, gB, matCol.clone(), x, .05, 0, false);
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.38, 1, .38).translate(0, .5, 0)), new THREE.LineBasicMaterial({ color: 0x9fbfe0, transparent: true, opacity: .4 })); l.position.set(x, .05, 0); l.scale.y = HCOL * 2 ** -i; columnas.add(l);
    texto(columnas, String(i), .22).position.set(x, -.1, .42); return m;
  });
  texto(columnas, 'quedan en cada vida media', .27, '#a9c8ee').position.set(0, HCOL + .35, 0);
  const marcaT = pon(columnas, new THREE.ConeGeometry(.1, .2, 12).rotateX(Math.PI), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: .8 }), 0, HCOL + .12, 0, false);
  function pintarColumnas() {
    for (let i = 0; i <= 10; i++) { const m = barras[i], ya = val.tiempo >= i - 1e-9, f = N.quedan(tiempos.subarray(0, val.n0), Math.min(i, val.tiempo)) / val.n0; m.scale.y = Math.max(.012, HCOL * f); m.material.color.set(COLISO[val.isotopo]); m.material.emissive.set(COLISO[val.isotopo]); m.material.emissiveIntensity = ya ? .6 : .05; m.visible = ya; }
    marcaT.position.x = (val.tiempo - 5) * .52;
  }
  const gD = geiger(D); gD.position.set(3.9, .25, .5); gD.rotation.y = -.4;
  pon(D, torno([[0, -.7], [.62, -.7], [.62, -.46], [0, -.44]], 40), banco, 3.9, 0, .5);
  const sonda = pon(D, new THREE.CylinderGeometry(.15, .15, .9, 24).rotateZ(Math.PI / 2), acero, 2.7, .42, .75); sonda.rotation.y = -.25;
  pon(D, new THREE.CylinderGeometry(.16, .16, .08, 24).rotateZ(Math.PI / 2), negro, 2.24, .42, .64);
  pon(D, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(3.15, .42, .86), V(3.5, .05, 1.15), V(4.3, -.2, 1), V(4.5, .1, .45)]), 40, .035, 8), negro);
  const placa = cartel(D, 512, 128, 2.6, (g, w, h) => { const i = N.ISOTOPOS[val.isotopo]; g.fillStyle = 'rgba(8,16,28,.88)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 24); g.fill(); g.strokeStyle = '#' + COLISO[val.isotopo].toString(16).padStart(6, '0'); g.lineWidth = 5; g.stroke(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 44px Figtree,sans-serif'; g.fillText(i.n + ' → ' + i.hijo, w / 2, 56, w - 30); g.fillStyle = '#a9c8ee'; g.font = '600 34px Figtree,sans-serif'; g.fillText('vida media: ' + vidaTxt(val.isotopo), w / 2, 100); });
  placa.position.set(0, -.34, 3.04); placa.rotation.x = -.35;

  // ═════════════ BLINDAJE ═════════════
  pon(B, new THREE.BoxGeometry(10.4, .3, 3.2), banco, 0, -1.05, 0);
  for (const z of [-.9, .9]) pon(B, new THREE.BoxGeometry(10, .1, .14), acero, 0, -.86, z);
  const soporte = (x, h) => { pon(B, new THREE.BoxGeometry(.9, .14, 2.2), aceroO, x, -.76, 0); pon(B, new THREE.CylinderGeometry(.12, .16, h, 20), acero, x, -.72 + h / 2, 0); };
  soporte(-3.9, .8); soporte(3.35, .8);
  const relleno = new THREE.PointLight(0xcfe0ff, 14, 9, 1.8); relleno.position.set(1.6, 2.4, 2.6); B.add(relleno);
  // castillo de plomo con la fuente
  {
    const g = new THREE.Group(); g.position.set(-3.9, .5, 0); B.add(g);
    pon(g, torno([[0, -.6], [.62, -.6], [.68, -.52], [.68, .52], [.62, .6], [0, .6]], 48).rotateZ(-Math.PI / 2), plomoM);
    pon(g, new THREE.TorusGeometry(.2, .07, 12, 32).rotateY(Math.PI / 2), laton, .61, 0, 0); pon(g, new THREE.CircleGeometry(.17, 24).rotateY(Math.PI / 2), std(0x08090c), .615, 0, 0);
    pon(g, new THREE.TorusGeometry(.69, .035, 8, 48).rotateY(Math.PI / 2), laton, -.3, 0, 0); pon(g, new THREE.TorusGeometry(.69, .035, 8, 48).rotateY(Math.PI / 2), laton, .3, 0, 0);
    const s = cartel(g, 256, 256, .62, (c) => { c.fillStyle = '#f5c518'; c.beginPath(); c.roundRect(8, 8, 240, 240, 28); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(128, 128, 22, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.0944; c.beginPath(); c.arc(128, 128, 92, a - .52, a + .52); c.arc(128, 128, 36, a + .52, a - .52, true); c.fill(); } }); s.userData.pintar(); s.position.set(0, 0, .7);
    brillo(g, 0x66c8ff, .9, .35).position.set(.65, 0, 0);
  }
  // detector Geiger-Müller
  const ventana = pon(B, new THREE.CylinderGeometry(.5, .5, 1.25, 40).rotateZ(Math.PI / 2), acero, 3.35, .5, 0); ventana.castShadow = true;
  pon(B, new THREE.CylinderGeometry(.44, .44, .05, 40).rotateZ(Math.PI / 2), std(0x1a2a3a, { metalness: .8, roughness: .15 }), 2.71, .5, 0);
  for (const x of [2.76, 3.4, 3.94]) pon(B, new THREE.TorusGeometry(.51, .04, 10, 48).rotateY(Math.PI / 2), negro, x, .5, 0);
  const gB2 = geiger(B); gB2.position.set(4.2, 1.75, -.5); gB2.rotation.y = -.35;
  pon(B, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(4, .5, 0), V(4.6, .6, -.1), V(4.85, 1.2, -.4), V(4.6, 1.5, -.5)]), 40, .04, 8), negro);
  // placas de blindaje en un soporte
  const placas = new THREE.Group(); placas.position.set(0, .55, 0); placas.rotation.y = -.55; B.add(placas);
  pon(B, new THREE.BoxGeometry(1.5, .16, 2.4), aceroO, 0, -.76, 0); for (const z of [-1.02, 1.02]) pon(B, new THREE.BoxGeometry(.18, 1.5, .14), acero, 0, -.05, z);
  const pPapel = pon(placas, new THREE.BoxGeometry(.03, 1.9, 1.9), detallar(std(0xf3efe2, { roughness: .9, emissive: 0x222018 }), { escala: 14, relieve: .01, color2: 0xe0d9c4, contraste: 1.2 }));
  const pAlu = pon(placas, new THREE.BoxGeometry(.2, 1.9, 1.9), detallar(std(0xc9d2da, { metalness: .95, roughness: .34 }), { escala: 2, estirar: [1, 1, 14], relieve: .006, color2: 0xa8b2bc, contraste: 1.5 }));
  const pPb = pon(placas, new THREE.BoxGeometry(.95, 1.95, 1.95), plomoM);
  const etPlaca = cartel(B, 512, 96, 2.2, (g, w, h, t) => { g.fillStyle = 'rgba(8,16,28,.85)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill(); g.fillStyle = '#fff'; g.font = '700 44px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 2); }); etPlaca.position.set(0, -1.05, 1.75);
  // cámara de niebla bajo el haz: las partículas dejan rastro
  const niebla = { value: 0 };
  pon(B, new THREE.BoxGeometry(6.6, .08, 2), std(0x05080c, { roughness: .25, metalness: .4 }), -.15, -.84, 0);
  const vap = pon(B, new THREE.PlaneGeometry(6.6, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: niebla }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec3 p;${GLSL_RUIDO}void main(){float n=fbm(vec3(p.x*1.6+t*.08,p.z*2.,t*.1));gl_FragColor=vec4(vec3(.1,.18,.26)*smoothstep(.35,.8,n),1.);}` }), -.15, -.78, 0, false);
  vap.renderOrder = 1;
  // partículas del haz
  const NP = 90, proto = std(0xff4a3a, { emissive: 0xff2a1a, emissiveIntensity: .8 }), neu = std(0xd8dde8, { emissive: 0x8890a8, emissiveIntensity: .5 });
  const geoAlfa = (col) => { const l = []; [[.07, 0, 0], [-.07, 0, 0], [0, .07, .04], [0, -.06, -.05]].forEach((p, i) => { if ((i < 2 ? 0 : 1) === col) l.push({ geo: new THREE.SphereGeometry(.085, 12, 8), m: matriz(...p) }); }); return unir(l); };
  const ondaG = (() => { const p = Array.from({ length: 40 }, (_, i) => { const x = -.4 + i / 39 * .8; return V(x, Math.sin(x * 22) * .09 * Math.cos(x * 3.6), 0); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 80, .022, 6); })();
  const partes = Array.from({ length: NP }, () => {
    const g = new THREE.Group(); B.add(g); g.visible = false;
    const a = new THREE.Group(); a.add(new THREE.Mesh(geoAlfa(0), proto), new THREE.Mesh(geoAlfa(1), neu));
    const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), std(0x4ab8ff, { emissive: 0x2a9cff, emissiveIntensity: 1.4 }))); brillo(b, 0x4ab8ff, .25, .7);
    const c = new THREE.Mesh(ondaG, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, .35), transparent: true }));
    g.add(a, b, c); const linea = new THREE.Mesh(cil, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); linea.visible = false; B.add(linea);
    const chispa = brillo(B, 0xffffff, .4, 0);
    return { g, a, b, c, linea, chispa, on: false, x: 0, o: V(), d: V(), fin: 9, muere: false, lt: 9 };
  });
  let emis = 0, iP = 0, emitidas = 0, llegan = 0, acum = 0; const Rb = azar(5);
  const XF = -3.28, XD = 2.72;
  function lanzar() {
    const q = partes[iP = (iP + 1) % NP], rad = val.rad, grosor = val.blindaje === 'plomo' ? .5 : val.blindaje === 'aluminio' ? .11 : val.blindaje === 'papel' ? .03 : 0;
    q.on = true; q.lt = 9; q.x = 0; q.o.set(XF, .5 + (Rb() - .5) * .12, (Rb() - .5) * .12); q.d.set(1, (Rb() - .5) * .11, (Rb() - .5) * .11).normalize();
    // reparto determinista: la fracción que llega coincide con la transmisión del modelo
    const f = N.pasa(rad, val.blindaje); acum += f; const cruza = f >= 1 || acum >= 1; if (acum >= 1) acum -= 1;
    q.muere = !cruza; q.fin = cruza ? XD - XF : -grosor - XF + (rad === 'gamma' ? Rb() * grosor * 2 : Rb() * Math.min(grosor, .06)); if (!grosor) { q.muere = false; q.fin = XD - XF; }
    q.a.visible = rad === 'alfa'; q.b.visible = rad === 'beta'; q.c.visible = rad === 'gamma'; q.linea.material.color.set(rad === 'alfa' ? 0x8a6a60 : rad === 'beta' ? 0x3a6a90 : 0x50482a); q.g.visible = true; emitidas++;
  }
  function borrarHaz() { partes.forEach(q => { q.on = false; q.g.visible = q.linea.visible = false; q.chispa.material.opacity = 0; }); emitidas = llegan = acum = 0; tasa = 0; }

  // ═════════════ FISIÓN: piscina del reactor ═════════════
  const azulejo = detallar(std(0x35546c, { roughness: .35 }), { escala: 1, extra: 'float j=max(step(.94,fract(vObj.x*2.)),max(step(.94,fract(vObj.y*2.)),step(.94,fract(vObj.z*2.))));diffuseColor.rgb*=mix(.86+.2*h31(floor(vObj*2.)),.45,j);' });
  const hormigon = detallar(std(0x676c72, { roughness: .9 }), { escala: 2, relieve: .05, color2: 0x5f6266, contraste: 1.3 });
  const PX = -1.5, caja = (w, h, d, x, y, z, m) => pon(F, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  caja(5.4, .3, 3.2, PX, -2.35, -.1, azulejo); caja(5.4, 3.9, .25, PX, -.25, -1.75, azulejo);
  for (const s of [-1, 1]) { caja(.3, 3.9, 3.2, PX + s * 2.85, -.25, -.1, hormigon); caja(.05, 3.9, 3.0, PX + s * 2.68, -.25, -.1, azulejo); caja(.5, .18, 3.4, PX + s * 2.88, 1.78, -.1, acero); }
  caja(6.2, .3, 3.4, PX, -2.65, -.1, hormigon);
  for (let i = 0; i <= 10; i++) caja(.035, .5, .035, PX - 2.9 + i * .58, 2.1, -1.75, laton); caja(5.85, .05, .05, PX, 2.36, -1.75, laton);
  // agua
  const uAgua = { t: { value: 0 }, p: { value: 0 } };
  const VERT = 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
  const plano = (w, h, x, y, z, mat, orden) => { const m = pon(F, new THREE.PlaneGeometry(w, h), mat, x, y, z, false); m.renderOrder = orden; return m; };
  const NUC = `vec2 nucleo=vec2(${PX.toFixed(2)},-1.5);`;
  // resplandor de Cherenkov: suave, más intenso junto al núcleo y proporcional a la potencia
  plano(5.4, 3.75, PX, -.35, .62, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uAgua, vertexShader: VERT, fragmentShader: `uniform float t,p;varying vec3 w;${GLSL_RUIDO}void main(){${NUC}vec2 d=(w.xy-nucleo)*vec2(.62,.95);float r=length(d);float n=fbm(vec3(w.xy*1.4-vec2(0.,t*.25),t*.12));float k=(.16+p*.95)*(exp(-r*r*1.35)*(.8+.5*n)+.17*exp(-r*.8));float borde=smoothstep(2.7,2.2,abs(w.x-nucleo.x))*smoothstep(1.52,1.2,w.y);gl_FragColor=vec4(vec3(.06,.42,1.)*k*borde,1.);}` }), 3);
  plano(5.4, 3.75, PX, -.35, 1.35, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uAgua, vertexShader: VERT, fragmentShader: `uniform float t;varying vec3 w;${GLSL_RUIDO}void main(){float n=fbm(vec3(w.x*2.,w.y*2.6,t*.3));float a=.17+.06*smoothstep(-2.,1.5,-w.y)+smoothstep(1.43,1.5,w.y)*.5;vec3 c=vec3(.03,.2,.33)+vec3(.12,.22,.28)*smoothstep(.62,.9,n)*smoothstep(-.5,1.5,w.y)+smoothstep(1.46,1.52,w.y)*vec3(.4,.6,.7);gl_FragColor=vec4(c,a);}` }), 4);
  const sup = pon(F, new THREE.PlaneGeometry(5.4, 3, 60, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x0a3a58, roughness: .06, metalness: .1, transparent: true, opacity: .3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), PX, 1.52, -.15, false); sup.renderOrder = 5;
  const supP = sup.geometry.attributes.position, supBase = Float32Array.from(supP.array);
  // núcleo del reactor: elementos de combustible
  caja(3.1, .3, 2.1, PX, -2.05, -.2, aceroO);
  const barrasC = [];
  {
    const var_ = new THREE.CylinderGeometry(.05, .05, 1.15, 10), l = [], tapas = [];
    for (let i = 0; i < 13; i++) for (let k = 0; k < 7; k++) { const x = PX - 1.32 + i * .22, z = -.86 + k * .22; if (i % 3 === 1 && k % 2 === 1) continue; l.push({ geo: var_, m: matriz(x, -1.32, z) }); tapas.push({ geo: new THREE.SphereGeometry(.052, 8, 6), m: matriz(x, -.74, z) }); }
    pon(F, unir(l), std(0x8fa6bc, { metalness: .9, roughness: .3, emissive: 0x0a2c58 }));
    pon(F, unir(tapas), std(0xbfd8f0, { metalness: .8, roughness: .25, emissive: 0x1a5a9a }));
    for (const y of [-1.75, -.92]) for (let k = 0; k < 2; k++) caja(3, .05, .05, PX, y, -.98 + k * 1.56, acero);
    // barras de control: bajan por los huecos del núcleo
    const mat = std(0x1c2026, { metalness: .6, roughness: .42 }), amar = std(0xe0b020, { metalness: .6, roughness: .35 });
    for (let i = 1; i < 13; i += 3) for (let k = 1; k < 7; k += 2) { const g = new THREE.Group(); g.position.set(PX - 1.32 + i * .22, 0, -.86 + k * .22); F.add(g); pon(g, new THREE.CylinderGeometry(.062, .062, 1.2, 12), mat, 0, 0, 0); pon(g, new THREE.CylinderGeometry(.07, .07, .09, 12), amar, 0, .62, 0); pon(g, new THREE.CylinderGeometry(.02, .02, 2.6, 8), acero, 0, 1.9, 0, false); barrasC.push(g); }
  }
  caja(3.6, .14, .35, PX, 2.78, -.65, aceroO); caja(3.6, .14, .35, PX, 2.78, .25, aceroO); for (let i = 1; i < 13; i += 3) caja(.26, .3, 1.35, PX - 1.32 + i * .22, 2.95, -.2, std(0x2c6e9a, { metalness: .5, roughness: .35 }));
  for (const x of [-1.9, 1.9]) for (const z of [-.65, .25]) caja(.1, 1, .1, PX + x, 2.28, z, aceroO);
  const luzC = new THREE.PointLight(0x2a8cff, 6, 7, 1.6); luzC.position.set(PX, -.9, .7); F.add(luzC);
  const glowC = brillo(F, 0x2a80ff, 4.2, .3); glowC.position.set(PX, -1.3, .2);
  const burb = polvo(140, [3, 2.8, 1.6], 0x9fd8ff, .03, .55); burb.position.set(PX, -1.3, 0); F.add(burb);
  // lupa: la reacción en cadena ampliada
  const LX = 3.75, LY = .35, LR = 2.05, lupa = new THREE.Group(); lupa.position.set(LX, LY, .45); F.add(lupa);
  pon(lupa, new THREE.CircleGeometry(LR, 72), new THREE.MeshBasicMaterial({ color: 0x06101e, transparent: true, opacity: .93 }), 0, 0, -.35, false);
  pon(lupa, new THREE.TorusGeometry(LR, .09, 16, 100), laton, 0, 0, -.3); pon(lupa, new THREE.TorusGeometry(LR - .1, .018, 8, 100), std(0x66c8ff, { emissive: 0x2a88cc }), 0, 0, -.28, false);
  texto(lupa, 'Lupa: núcleos de uranio-235', .28).position.set(0, LR + .27, 0);
  const guia = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(PX + .7, -1.1, 1), V(LX - LR * .94, LY - LR * .35, .3)]), new THREE.LineDashedMaterial({ color: 0x9fd8ff, dashSize: .12, gapSize: .08, transparent: true, opacity: .75 })); guia.computeLineDistances(); F.add(guia);
  const NUCS = [[0, 0], [-.85, .45], [.8, .6], [-.7, -.65], [.7, -.55], [0, 1.15], [0, -1.2], [-1.45, -.1], [1.45, .05], [-1.05, 1.12], [1.2, -1.05]];
  const Ru = azar(33), NB = 46, gb = new THREE.SphereGeometry(.085, 10, 8);
  const ofs = Array.from({ length: NB }, (_, i) => { const y = 1 - 2 * (i + .5) / NB, r = Math.sqrt(1 - y * y), a = i * 2.39996, q = .16 + .115 * (i % 3 === 0 ? .2 : 1); return V(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(q); });
  const nucleones = new THREE.InstancedMesh(gb, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, emissive: 0xffffff, emissiveIntensity: .25 }), NUCS.length * NB); nucleones.frustumCulled = false; lupa.add(nucleones);
  nucleones.material.onBeforeCompile = vivos.material.onBeforeCompile;
  const colP = new THREE.Color(0xe8503c), colN = new THREE.Color(0x6f86c8);
  for (let i = 0; i < NUCS.length * NB; i++) nucleones.setColorAt(i, Ru() < .42 ? colP : colN);
  const nucs = NUCS.map(([x, y], i) => ({ o: V(x, y, 0), t: -1, dir: V(1, 0, 0), halo: brillo(lupa, 0xffb060, 1, 0), libre: true, i }));
  const NN = 60, neutrones = Array.from({ length: NN }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 10), std(0xf4fbff, { emissive: 0xbfe8ff, emissiveIntensity: .8 })); const s = brillo(m, 0x9fd8ff, .32, .6); lupa.add(m); m.visible = false; return { m, a: V(), b: V(), t: 0, dur: 1, dest: null, on: false }; });
  let iN = 0;
  function volar(a, b, dur, dest) { const q = neutrones[iN = (iN + 1) % NN]; q.a.copy(a); q.b.copy(b); q.t = 0; q.dur = dur; q.dest = dest; q.on = true; q.m.visible = true; q.m.position.copy(a); }
  const cad = N.cadena(); let relojG = 0, historia = [], potencia = 0, avisoTope = false;
  function partir(nu) {
    if (nu.t >= 0) return; nu.t = 0; const a = Ru() * 6.283; nu.dir.set(Math.cos(a), Math.sin(a), 0);
    if (!esc.quieto) audio.tono?.(240 + Ru() * 140, { d: .09, v: .035, tipo: 'triangle' });
  }
  function animarGeneracion(antes, k) {
    const n = Math.min(5, Math.round(antes)); const blancos = nucs.filter(q => q.t >= 0 && q.t < .65);
    const origenes = blancos.length ? blancos.map(q => q.o) : [V(-LR * .93, .1, 0)];
    const libres = nucs.filter(q => q.t < 0 && q.libre).sort(() => Ru() - .5);
    for (let i = 0; i < Math.min(n, libres.length); i++) { libres[i].libre = false; volar(origenes[i % origenes.length], libres[i].o, N.GENERACION * .95, libres[i]); }
    // neutrones que se pierden o que atrapan las barras de control
    const perdidos = blancos.length ? lim(Math.round(blancos.length * (2.5 - k)), 1, 10) : 0;
    for (let i = 0; i < perdidos; i++) { const o = blancos[i % blancos.length].o, x = (Math.floor(Ru() * 2) ? 1 : -1) * 1.68; volar(o, V(x, lim(o.y + (Ru() - .5) * 1.4, -1, 1), .05), N.GENERACION * 1.2, null); }
  }
  const barrasL = [-1.68, 1.68].map(x => pon(lupa, new THREE.CapsuleGeometry(.085, 2.1, 4, 12), std(0x2a2e36, { metalness: .7, roughness: .35, emissive: 0x08090c }), x, 0, .02, false));
  const marcador = cartel(F, 768, 160, 3.9, (g, w, h) => {
    g.fillStyle = 'rgba(6,14,26,.9)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); const k = N.factorK(val.moderar), c = N.critico(k) ? '#7dffa0' : k < 1 ? '#8fc8ff' : '#ff9a5a'; g.strokeStyle = c; g.lineWidth = 5; g.stroke();
    g.textAlign = 'center'; g.fillStyle = c; g.font = '800 58px Figtree,sans-serif'; g.fillText('k = ' + fmt(k, 2) + ' · ' + N.regimen(k), w / 2, 70, w - 40); g.fillStyle = '#dfeeff'; g.font = '600 40px Figtree,sans-serif'; g.fillText('fisiones: ' + fmt(cad.fisiones, 0) + '   ·   neutrones: ' + fmt(cad.n, 0), w / 2, 128);
  }); marcador.position.set(LX, LY - LR - .55, .6);

  const motas = polvo(150, [14, 8, 6], 0x9fc8ff, .018, .3); motas.position.y = -3.5; escena.add(motas);

  // ═════════════ Estado y cámaras ═════════════
  const vidaTxt = iso => { const i = N.ISOTOPOS[iso]; return (iso === 'U238' ? fmt(i.vida / 1e6, 0) + ' millones de años' : fmt(i.vida, iso === 'C14' ? 0 : 2) + ' ' + i.u); };
  const edadTxt = () => { const e = N.edad(val.isotopo, val.tiempo), u = N.ISOTOPOS[val.isotopo].u; return val.isotopo === 'U238' ? fmt(e / 1e6, 0) + ' millones de años' : fmt(e, val.isotopo === 'C14' ? 0 : 1) + ' ' + u; };
  const camaras = { inicio: { pos: [0, 5, 9.3], mira: [.3, .45, -.5], fov: 40, ampMax: 2.3 }, muestra: { pos: [.5, 3.6, 4.6], mira: [0, 0, .25], fov: 40 }, detector: { pos: [2.2, 1.8, 5.2], mira: [3.5, .3, .4], fov: 38 }, reactor: { pos: [-.9, 1.5, 7.6], mira: [-1.5, -.6, 0], fov: 38 } };
  const VISTAS = {
    decaimiento: { inicio: { pos: [0, 5, 9.3], mira: [.3, .45, -.5], fov: 40 }, detector: { pos: [2.2, 1.8, 5.2], mira: [3.5, .25, .4], fov: 38 } },
    blindaje: { inicio: { pos: [-1.4, 2.8, 9.4], mira: [.2, .35, 0], fov: 40 }, detector: { pos: [.2, 2.3, 7.4], mira: [1.9, .6, 0], fov: 40 } },
    fision: { inicio: { pos: [.3, 2, 13], mira: [.75, -.05, 0], fov: 40 }, detector: { pos: [.2, 2.3, 7.4], mira: [1.9, .6, 0], fov: 40 } }
  };
  const PUNTOS = {
    decaimiento: [{ id: 'nucleo', n: 'Núcleos radiactivos', p: [-1.3, .25, .9], cam: 'muestra' }, { id: 'detector', n: 'Detector Geiger', p: [3.9, 1, .5], cam: 'detector' }],
    blindaje: [{ id: 'blindaje', n: 'Blindaje', p: [0, 1.55, 0], cam: 'inicio' }, { id: 'detector', n: 'Detector Geiger', p: [3.35, 1.05, 0], cam: 'detector' }],
    fision: [{ id: 'uranio', n: 'Núcleo de uranio', p: [LX, LY + .3, .7], cam: 'inicio' }, { id: 'barras', n: 'Barras de control', p: [PX - 1.2, 1.1, .5], cam: 'reactor' }]
  };
  const vistos = new Set(); let sucio = true, explicado = false;
  function cambiarModo(m) { if (val.modo === m) return false; val.modo = m; D.visible = m === 'decaimiento'; B.visible = m === 'blindaje'; F.visible = m === 'fision'; val.correr = false; tasa = 0; Object.assign(camaras.inicio, VISTAS[m].inicio); Object.assign(camaras.detector, VISTAS[m].detector); return true; }
  function explicar() {
    if (vistos.has(val.modo)) return; vistos.add(val.modo);
    avisar(val.modo === 'decaimiento' ? 'Cada esfera es un núcleo, enormemente ampliado. El tiempo va en vidas medias: nadie puede saber cuál decaerá primero.' : val.modo === 'blindaje' ? 'Las partículas se dibujan enormes y lentas. Los gamma son ondas, no bolitas con carga. La niebla del fondo imita una cámara de niebla.' : 'Modelo escolar muy simplificado y en cámara lenta. El azul es la luz de Cherenkov, que brilla en el agua de un reactor.', 6);
  }
  const reiniciarDec = () => { val.tiempo = 0; val.correr = false; tiempos = N.muestra(MAXN, ++semilla); vivo.fill(1); tasa = 0; };
  function refrescarDec(emite) { aplicar(emite); pintarColumnas(); placa.userData.pintar(); }
  function fisionar() {
    if (cad.n <= 0) { relojG = 0; historia = []; avisoTope = false; }
    N.iniciar(cad, 4); audio.efecto('chispa'); const libres = nucs.filter(q => q.t < 0 && q.libre).slice(0, 2); libres.forEach((q, i) => { q.libre = false; volar(V(-LR * .93, .35 - i * .7, 0), q.o, N.GENERACION * .9, q); }); marcador.userData.pintar(); relojG = 0;
  }
  function poner(k, v) {
    if (k === 'modo') { if (!cambiarModo(v)) return false; audio.efecto('toque'); esc.ir(camaras.inicio); explicar(); return true; }
    if (k === 'fisionar') { if (val.modo !== 'fision') cambiarModo('fision'); fisionar(); return false; }
    if (k === 'reiniciar') {
      audio.efecto('toque');
      if (val.modo === 'fision') { Object.assign(cad, N.cadena()); historia = []; potencia = 0; nucs.forEach(q => { q.t = -1; q.libre = true; q.halo.material.opacity = 0; }); neutrones.forEach(q => { q.on = q.m.visible = false; }); marcador.userData.pintar(); }
      else { reiniciarDec(); refrescarDec(false); }
      return false;
    }
    if (!(k in val)) return false;
    val[k] = v;
    if (k === 'tiempo') { val.tiempo = lim(v, 0, N.VIDAS_MAX); refrescarDec(true); }
    else if (k === 'n0') { val.n0 = lim(Math.round(v), 50, MAXN); colocar(); refrescarDec(false); }
    else if (k === 'isotopo') { audio.efecto('clic'); reiniciarDec(); refrescarDec(false); }
    else if (k === 'correr') { if (v && val.tiempo >= N.VIDAS_MAX) { reiniciarDec(); val.correr = true; refrescarDec(false); } audio.efecto('clic'); }
    else if (k === 'rad' || k === 'blindaje') { audio.efecto('clic'); borrarHaz(); ponerPlaca(); }
    else if (k === 'moderar') { val.moderar = lim(v, 0, 1); marcador.userData.pintar(); }
    return false;
  }
  function ponerPlaca() { pPapel.visible = val.blindaje === 'papel'; pAlu.visible = val.blindaje === 'aluminio'; pPb.visible = val.blindaje === 'plomo'; etPlaca.userData.pintar({ nada: 'Sin blindaje', papel: 'Papel · 0.1 mm', aluminio: 'Aluminio · 5 mm', plomo: 'Plomo · 5 cm' }[val.blindaje]); }

  const ejes = (g, w, h, yMax, xT) => { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '10px Figtree,sans-serif'; g.beginPath(); g.moveTo(28, 6); g.lineTo(28, h - 18); g.lineTo(w - 6, h - 18); g.stroke(); g.textAlign = 'right'; g.fillText(yMax, 24, 12); g.fillText('0', 24, h - 16); g.textAlign = 'center'; g.fillText(xT, w / 2 + 10, h - 4); };
  const GD = { titulo: 'Curva de decaimiento', leyenda: [['quedan', '#7dffb0'], ['2⁻ⁿ (esperado)', '#ffd45e']], dibujar(g, w, h) {
    const x = v => 28 + v / 10 * (w - 36), y = f => h - 18 - f * (h - 26); ejes(g, w, h, val.n0, 'vidas medias (0 a 10)');
    g.strokeStyle = '#ffd45e'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 100; i++) g.lineTo(x(i / 10), y(2 ** (-i / 10))); g.stroke(); g.setLineDash([]);
    const s = tiempos.subarray(0, val.n0); g.strokeStyle = '#7dffb0'; g.lineWidth = 2.5; g.beginPath(); const n = Math.ceil(val.tiempo * 20); for (let i = 0; i <= n; i++) { const v = Math.min(val.tiempo, i / 20); g.lineTo(x(v), y(N.quedan(s, v) / val.n0)); } g.stroke();
    g.fillStyle = '#7dffb0'; g.beginPath(); g.arc(x(val.tiempo), y(N.quedan(s, val.tiempo) / val.n0), 4, 0, 7); g.fill();
  } };
  const GB = { titulo: 'Cuánto atraviesa el blindaje elegido', dibujar(g, w, h) {
    ejes(g, w, h, '100 %', ''); ['alfa', 'beta', 'gamma'].forEach((r, i) => { const f = N.pasa(r, val.blindaje), a = (w - 40) / 3, x = 34 + i * a, H = (h - 34) * f; g.fillStyle = r === val.rad ? '#7de8ff' : 'rgba(125,232,255,.4)'; g.fillRect(x + a * .18, h - 18 - H, a * .64, Math.max(1.5, H)); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '11px Figtree,sans-serif'; g.fillText(fmt(f * 100, f > .995 || f === 0 ? 0 : 1) + ' %', x + a / 2, h - 23 - H); g.fillText(RAD[r], x + a / 2, h - 5); });
  } };
  const GF = { titulo: 'Neutrones en cada generación', dibujar(g, w, h) {
    ejes(g, w, h, N.TOPE, 'generaciones'); const a = (w - 40) / 30; historia.forEach((v, i) => { g.fillStyle = v >= N.TOPE ? '#ff8a5a' : '#6fd0ff'; g.fillRect(30 + i * a, h - 18 - v / N.TOPE * (h - 28), a * .75, Math.max(1, v / N.TOPE * (h - 28))); });
  } };

  colocar(); refrescarDec(false); ponerPlaca(); marcador.userData.pintar();
  const pant = V(), dA = V();
  return {
    ambiente: 'molecular', valores: val, camaras,
    get puntos() { return PUNTOS[val.modo]; },
    get controles() {
      const m = { id: 'modo', t: 'o', n: 'Experimento', op: [['decaimiento', 'Decaimiento'], ['blindaje', 'Blindaje'], ['fision', 'Fisión']] }, re = { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: true };
      if (val.modo === 'decaimiento') return [m, { id: 'isotopo', t: 'o', n: 'Isótopo', op: [['C14', 'C-14'], ['I131', 'I-131'], ['Co60', 'Co-60'], ['U238', 'U-238']] }, { id: 'n0', t: 'r', n: 'Núcleos al inicio', min: 50, max: 800, paso: 10 }, { id: 'tiempo', t: 'r', n: 'Tiempo (vidas medias)', min: 0, max: 10, paso: .05, d: 2 }, { id: 'correr', t: 's', n: 'Dejar correr el tiempo' }, re];
      if (val.modo === 'blindaje') return [m, { id: 'rad', t: 'o', n: 'Radiación', op: [['alfa', 'Alfa'], ['beta', 'Beta'], ['gamma', 'Gamma']] }, { id: 'blindaje', t: 'o', n: 'Blindaje', op: Object.entries(MAT) }];
      return [m, { id: 'moderar', t: 'r', n: 'Barras de control metidas', min: 0, max: 1, paso: .01, pct: 1 }, { id: 'fisionar', t: 'b', n: 'Lanzar neutrones', pri: true }, re];
    },
    poner,
    estado: () => { const q = N.quedan(tiempos.subarray(0, val.n0), val.tiempo), k = N.factorK(val.moderar); return { ...val, quedan: q, vidas: val.tiempo, fraccion: q / val.n0, edad: N.edad(val.isotopo, val.tiempo), pasa: N.pasa(val.rad, val.blindaje), cadena: cad.fisiones, k, critico: N.critico(k), neutrones: Math.round(cad.n) }; },
    lecturas() {
      if (val.modo === 'decaimiento') { const q = N.quedan(tiempos.subarray(0, val.n0), val.tiempo); return [['Quedan sin decaer', q + ' de ' + val.n0], ['Fracción', fmt(q / val.n0 * 100, 1) + ' % (esperado ' + fmt(N.teorica(val.tiempo) * 100, 1) + ' %)'], ['Vidas medias', fmt(val.tiempo, 2)], ['Tiempo transcurrido', edadTxt()], ['Vida media', vidaTxt(val.isotopo)], ['Emite', RAD[N.ISOTOPOS[val.isotopo].emite]]]; }
      if (val.modo === 'blindaje') return [['Radiación', RAD[val.rad]], ['Blindaje', MAT[val.blindaje]], ['Atraviesa', fmt(N.pasa(val.rad, val.blindaje) * 100, 1) + ' %'], ['Contadas por el detector', llegan + ' de ' + emitidas]];
      const k = N.factorK(val.moderar); return [['Factor k', fmt(k, 2)], ['Régimen', N.regimen(k)], ['Fisiones', fmt(cad.fisiones, 0)], ['Neutrones ahora', fmt(cad.n, 0)], ['Barras metidas', fmt(val.moderar * 100, 0) + ' %']];
    },
    get grafica() { return val.modo === 'decaimiento' ? GD : val.modo === 'blindaje' ? GB : GF; },
    alIr(c) { const m = c === 'muestra' ? 'decaimiento' : c === 'reactor' ? 'fision' : c === 'detector' && val.modo === 'fision' ? 'blindaje' : null; if (m && cambiarModo(m)) { explicar(); refrescar(); } },
    tocar(r) {
      let m = .45, id; for (const q of PUNTOS[val.modo]) { const d = r.ray.distanceToPoint(pant.set(...q.p)); if (d < m) { m = d; id = q.id; } }
      if (val.modo === 'fision' && r.ray.distanceToPoint(pant.set(LX, LY, .45)) < LR * .8) { poner('fisionar', true); return 'uranio'; }
      return id;
    },
    tick(dt, t) {
      motas.userData.u.t.value = t; if (!explicado && t > 1.5) { explicado = true; explicar(); }
      tasa *= Math.exp(-dt * 2.5);
      if (val.modo === 'decaimiento') {
        if (val.correr) { val.tiempo = Math.min(N.VIDAS_MAX, val.tiempo + dt * .45); if (aplicar(true)) clicGeiger(t); pintarColumnas(); if (val.tiempo >= N.VIDAS_MAX) { val.correr = false; refrescar(); } }
        let mueve = false; const m = new THREE.Matrix4();
        for (let i = 0; i < val.n0; i++) if (sacude[i] > 0) { sacude[i] = Math.max(0, sacude[i] - dt * 2.5); m.makeTranslation(posN[i * 3], posN[i * 3 + 1] + Math.sin(sacude[i] * 3.14) * .09, posN[i * 3 + 2]); m.scale(pant.setScalar(rn * (.82 + sacude[i] * .45))); vivos.setMatrixAt(i, m); mueve = true; }
        if (mueve) vivos.instanceMatrix.needsUpdate = true;
        for (const q of trazas) {
          if (q.t > .9) { q.m.visible = false; q.s.material.opacity = 0; continue; } q.t += dt;
          const L = Math.min(q.t * q.v, 1.1); q.m.visible = true; q.m.position.copy(q.o).addScaledVector(q.d, Math.max(0, L - .55)); q.m.quaternion.setFromUnitVectors(Y, q.d); q.m.scale.set(q.g, Math.min(L, .55), q.g); const a = lim(1 - q.t / .9, 0, 1); q.m.material.opacity = a * .9; q.s.position.copy(q.o).addScaledVector(q.d, L); q.s.material.opacity = a * .8;
        }
        halo.material.opacity = .08 + .015 * Math.sin(t * 2);
        gD.poner(tasa / 40);
        return;
      }
      if (val.modo === 'blindaje') {
        niebla.value = t; emis += dt * 7; while (emis >= 1) { emis -= 1; lanzar(); }
        for (const q of partes) {
          if (q.lt < 1.2) { q.lt += dt; q.linea.material.opacity = .55 * lim(1 - q.lt / 1.2, 0, 1); q.chispa.material.opacity = q.muere ? .3 * lim(1 - q.lt / .5, 0, 1) : 0; if (q.lt >= 1.2) q.linea.visible = false; }
          if (!q.on) continue;
          q.x += dt * (val.rad === 'alfa' ? 3 : val.rad === 'beta' ? 4.2 : 5);
          const fin = Math.min(q.x, q.fin); q.g.position.copy(q.o).addScaledVector(q.d, fin / q.d.x);
          if (val.rad === 'beta') { q.g.position.y += Math.sin(q.x * 9 + q.o.z * 90) * .02; }
          q.g.rotation.x = val.rad === 'alfa' ? t * 5 + q.o.y * 40 : 0; q.g.scale.setScalar(val.rad === 'alfa' ? .9 : 1);
          if (q.x >= q.fin) {
            q.on = false; q.g.visible = false; q.lt = 0; q.linea.visible = true; q.linea.position.copy(q.o); q.linea.position.y -= .01; dA.copy(q.d).multiplyScalar(q.fin / q.d.x); q.linea.quaternion.setFromUnitVectors(Y, pant.copy(dA).normalize()); const gr = val.rad === 'alfa' ? .022 : val.rad === 'beta' ? .008 : .004; q.linea.scale.set(gr, dA.length(), gr); q.chispa.position.copy(q.g.position);
            if (!q.muere) { llegan++; tasa += 1; clicGeiger(t); }
          }
        }
        gB2.poner(tasa / 4);
        return;
      }
      // fisión
      const k = N.factorK(val.moderar);
      if (cad.n > 0) {
        relojG += dt; if (relojG >= N.GENERACION) {
          relojG = 0; const antes = cad.n; historia.push(antes); if (historia.length > 30) historia.shift(); N.generacion(cad, k); animarGeneracion(antes, k); if (cad.n <= 0) historia.push(0);
          if (cad.tope && !avisoTope) { avisoTope = true; avisar('Supercrítica: en un reactor real los sistemas de seguridad meten las barras de inmediato. Aquí la potencia se limita sola.', 6); audio.efecto('error'); }
          marcador.userData.pintar();
        }
      }
      potencia += (lim(cad.n / N.TOPE * 1.6 + (cad.n > 0 ? .16 : 0), 0, 1) - potencia) * (1 - Math.exp(-dt * 1.1));
      uAgua.t.value = esc.quieto ? 0 : t; uAgua.p.value = potencia; luzC.intensity = 5 + potencia * 22; glowC.material.opacity = .2 + potencia * .4; burb.userData.u.t.value = t; burb.userData.u.a.value = .12 + potencia * .6;
      for (let i = 0; i < supP.count; i++) { const x = supBase[i * 3], z = supBase[i * 3 + 2]; supP.setY(i, Math.sin(x * 4 + t * 1.4) * .012 + Math.sin(z * 5 - t * 1.9) * .012); } supP.needsUpdate = true;
      const yB = mez(.35, -1.28, val.moderar); barrasC.forEach(g => g.position.y += (yB - g.position.y) * (1 - Math.exp(-dt * 6)));
      const xL = mez(1.98, 1.68, val.moderar); barrasL.forEach((m, i) => { m.position.x = (i ? 1 : -1) * xL; m.scale.y = .25 + .75 * val.moderar; });
      const m = new THREE.Matrix4(), s = dA;
      for (const nu of nucs) {
        if (nu.t >= 0) { nu.t += dt; if (nu.t > 2.3) { nu.t = -1; nu.libre = true; } }
        const sep = nu.t < 0 ? 0 : suave(.05, .8, nu.t), esc_ = nu.t < 0 ? 1 : 1 - suave(1.6, 2.2, nu.t), nace = nu.t < 0 && nu.nace < 1 ? (nu.nace += dt * 2.5) : 1;
        if (nu.t >= 0) nu.nace = 0;
        const j = nu.t < 0 ? 1 : .4;
        for (let i = 0; i < NB; i++) {
          const o = ofs[i], lado = o.x * nu.dir.x + o.y * nu.dir.y > 0 ? 1 : -1, q = (esc_ || 0) * Math.min(1, nace);
          pant.copy(nu.o).add(o).addScaledVector(nu.dir, lado * sep * .42); if (nu.t >= 0) pant.addScaledVector(o, -sep * .18);
          pant.x += Math.sin(t * 9 + i * 7.1 + nu.i) * .008 * j; pant.y += Math.cos(t * 8 + i * 3.3) * .008 * j;
          m.makeTranslation(pant.x, pant.y, pant.z); m.scale(s.setScalar(q)); nucleones.setMatrixAt(nu.i * NB + i, m);
        }
        nu.halo.position.copy(nu.o); nu.halo.material.opacity = nu.t < 0 ? .06 : .7 * lim(1 - nu.t / 1.1, 0, 1) * suave(0, .15, nu.t); nu.halo.scale.setScalar(nu.t < 0 ? .9 : 1 + Math.min(1, nu.t) * .5);
      }
      nucleones.instanceMatrix.needsUpdate = true;
      for (const q of neutrones) { if (!q.on) continue; q.t += dt; const u = q.t / q.dur; q.m.position.lerpVectors(q.a, q.b, Math.min(1, u)); q.m.position.z += .25; if (u >= 1) { q.on = false; q.m.visible = false; if (q.dest) partir(q.dest); } }
    }
  };
}
