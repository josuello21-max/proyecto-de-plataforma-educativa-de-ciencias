// Calorímetro en corte: la reacción calienta o enfría el agua, las moléculas rompen y forman enlaces y el diagrama muestra la barrera.
import { azar, lim, mez, suave, fmt, lienzo, matriz, tubo, detallar, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { C_AGUA, TI, REACCIONES, energiaActivacion, calorimetria, duracion, avance } from '../modelos/calorimetro.js';

const RO = 1.5, RI = 1.04, Y0 = .42, ALTO = 2.65; // radios de la camisa y del vaso interior; fondo del agua
const T0 = .34 * Math.PI, TL = 1.32 * Math.PI;  // la camisa solo cubre la parte de atrás: así se ve el corte
const EL = { H: [.13, 0xeef3f8], C: [.24, 0x3c424c], O: [.22, 0xe2382e], N: [.23, 0x3f6bf0], Na: [.26, 0x9a5cf0], Cl: [.32, 0x37c455], Ca: [.36, 0x9fd04a] };

// Cada átomo va de su lugar en los reactivos (r) a su lugar en los productos (p)
function molecula(r) {
  const a = [], er = [], ep = [], A = (el, x, y, z, X = x, Y = y, Z = z) => a.push({ el, r: [x, y, z], p: [X, Y, Z] }) - 1;
  const ambos = (i, j) => { er.push([i, j]); ep.push([i, j]); };
  if (r === 'combustión del metano') {
    const C = A('C', -.75, 0, 0, 0, 0, 0);
    const h = [A('H', -.75, .52, 0, -.34, 1.22, 0), A('H', -.28, -.17, .38, .34, 1.22, 0), A('H', -1.22, -.17, .38, -.34, -1.22, 0), A('H', -.75, -.18, -.49, .34, -1.22, 0)];
    const o = [A('O', .55, .72, 0, -.68, 0, 0), A('O', 1.03, .72, 0, 0, .95, 0), A('O', .55, -.72, 0, .68, 0, 0), A('O', 1.03, -.72, 0, 0, -.95, 0)];
    for (const x of h) er.push([C, x]); er.push([o[0], o[1]], [o[0], o[1], 1], [o[2], o[3]], [o[2], o[3], 1]);
    ep.push([C, o[0]], [C, o[0], 1], [C, o[2]], [C, o[2], 1], [o[1], h[0]], [o[1], h[1]], [o[3], h[2]], [o[3], h[3]]);
  } else if (r === 'neutralización') {
    const O1 = A('O', -.65, 0, 0, -.6, .42, 0), H1 = A('H', -.95, .34, 0, -.95, .76, 0), H2 = A('H', -.95, -.34, 0, -.95, .08, 0), H3 = A('H', -.18, .02, .1, .28, -.5, 0);
    const O2 = A('O', .65, 0, 0, .6, -.5, 0), H4 = A('H', 1.08, .02, 0, .92, -.16, 0);
    ambos(O1, H1); ambos(O1, H2); er.push([O1, H3]); ep.push([O2, H3]); ambos(O2, H4);
    A('Cl', -1.15, -1.05, -.2, -1.15, -1.05, -.2); A('Na', 1.15, 1.05, -.2, 1.15, 1.05, -.2);
  } else if (r === 'cal y agua') {
    const Ca = A('Ca', -.62, 0, 0, 0, 0, 0), O1 = A('O', -.04, 0, 0, -.76, -.04, 0), O2 = A('O', .82, .12, 0, .76, .04, 0);
    const H1 = A('H', .58, .5, 0, 1.08, .38, 0), H2 = A('H', .56, -.24, 0, -1.08, -.38, 0);
    er.push([Ca, O1, 2], [O2, H1], [O2, H2]); ep.push([Ca, O1, 2], [Ca, O2, 2], [O2, H1], [O1, H2]);
  } else { // nitrato de amonio: los iones se separan y el agua los rodea (no cambian de fórmula)
    const N = A('N', -.34, 0, 0, -.9, .25, 0), hs = [[0, .4, 0], [-.38, -.13, 0], [.19, -.13, .33], [.19, -.13, -.33]].map(([x, y, z]) => A('H', -.34 + x, y, z, -.9 + x, .25 + y, z));
    const N2 = A('N', .45, 0, 0, .9, -.25, 0), os = [[.4, 0], [-.2, .35], [-.2, -.35]].map(([x, y]) => A('O', .45 + x, y, 0, .9 + x, -.25 + y, 0));
    for (const h of hs) ambos(N, h); for (const o of os) ambos(N2, o); ambos(N2, os[0]); er.push([N, N2, 2]);
    // aguas: de lejos hasta rodear a cada ion, con el O hacia el catión y los H hacia el anión
    for (const [cx, cy, s, dirs] of [[-.9, .25, 1, [[-.8, .5], [-.3, -1], [.25, 1]]], [.9, -.25, -1, [[.8, -.5], [.3, 1], [-.25, -1]]]]) for (const [dx, dy] of dirs) {
      const L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = cx + ux * .85, py = cy + uy * .85, qx = -uy, qy = ux;
      const lejos = [ux * 1.9 + cx * .4, uy * 1.75], O = A('O', lejos[0], lejos[1], -.5, px + (s < 0 ? ux * .22 : 0), py + (s < 0 ? uy * .22 : 0), 0);
      for (const k of [-1, 1]) { const hx = s * ux * .16 + qx * k * .21, hy = s * uy * .16 + qy * k * .21; ambos(O, A('H', lejos[0] + hx, lejos[1] + hy, -.5, px + (s < 0 ? ux * .22 : 0) + hx, py + (s < 0 ? uy * .22 : 0) + hy, 0)); }
    }
  }
  return { a, er, ep };
}

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .24; esc.bloom.strength = .3; esc.bloom.threshold = 1.05;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(41);
  const val = { reaccion: 'combustión del metano', cantidad: .1, agua: 500, catalizador: false };
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const acero = std({ color: 0xc9ced4, metalness: 1, roughness: .26 }), aceroM = std({ color: 0x8e979f, metalness: 1, roughness: .4, side: THREE.DoubleSide }), hierro = std({ color: 0x272b31, metalness: .6, roughness: .45, clearcoat: .4 }), laton = std({ color: 0xc9a45c, metalness: 1, roughness: .28 }), blanco = std({ color: 0xe9e6dc, roughness: .35, clearcoat: .6 });
  const pintura = std({ color: 0x1f5f7c, roughness: .32, metalness: .35, clearcoat: 1, side: THREE.DoubleSide });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (w, h, d, x, y, z, padre = escena) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); padre.add(m); return m; };
  const lamina = (w, h, ancho, x, y, z, dibujar) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); escena.add(m); m.userData.pintar = (...a) => { const { g } = t.userData; g.clearRect(0, 0, w, h); dibujar(g, w, h, ...a); t.needsUpdate = true; }; return m; };

  // ═════════════ Calorímetro en corte ═════════════
  const cal = new THREE.Group(); escena.add(cal);
  const capaCil = (r, y0, y1, mat, ini = T0, largo = TL) => pon(new THREE.CylinderGeometry(r, r, y1 - y0, 64, 1, true, ini, largo), mat, 0, (y0 + y1) / 2, 0, cal);
  pon(torno([[0, 0], [RO + .12, 0], [RO + .16, .08], [RO, .16], [0, .16]], 72), hierro, 0, 0, 0, cal);
  capaCil(RO, .14, ALTO, pintura); capaCil(RO - .05, .14, ALTO, aceroM); capaCil(RI + .07, Y0 - .06, ALTO, aceroM);
  const espuma = detallar(std({ color: 0xe8cf8a, roughness: .95, side: THREE.DoubleSide }), { escala: 9, relieve: .03, color2: 0xbd9a55, contraste: 2.2 });
  // caras del corte: camisa, aislante y pared interior
  for (const a of [T0, T0 + TL]) {
    for (const [r0, r1, mat] of [[RI, RI + .08, acero], [RI + .08, RO - .06, espuma], [RO - .06, RO + .01, acero]]) { const m = pon(new THREE.PlaneGeometry(r1 - r0, ALTO - .16), mat, Math.sin(a) * (r0 + r1) / 2, (ALTO + .16) / 2, Math.cos(a) * (r0 + r1) / 2, cal); m.rotation.y = a - Math.PI / 2; m.material.side = THREE.DoubleSide; }
  }
  pon(new THREE.CylinderGeometry(RO - .06, RO - .06, Y0 - .24, 64), espuma, 0, (Y0 + .16) / 2 - .04, 0, cal);
  pon(new THREE.CylinderGeometry(RI + .06, RI + .06, .08, 64), acero, 0, Y0 - .04, 0, cal);
  for (const y of [.3, ALTO - .06]) { const t = pon(new THREE.TorusGeometry(RO + .005, .035, 8, 96, TL), laton, 0, y, 0, cal); t.rotation.set(Math.PI / 2, 0, Math.PI / 2 - T0 - TL); }
  // tapa: medio anillo de atrás
  const tapa = new THREE.Shape(); tapa.absarc(0, 0, RO + .04, Math.PI * .02, Math.PI * .98, false); tapa.lineTo(-(RO + .04), -.12); tapa.lineTo(RO + .04, -.12);
  pon(new THREE.ExtrudeGeometry(tapa, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, curveSegments: 48 }), blanco, 0, ALTO + .04, 0, cal).rotation.x = -Math.PI / 2;
  const vasoM = vidrio(0xeaf8ff, .06), vaso = capaCil(RI - .02, Y0, ALTO + .05, vasoM, 0, Math.PI * 2); vaso.renderOrder = 5; vaso.castShadow = false;
  const menis = pon(new THREE.TorusGeometry(RI - .035, .016, 8, 96), std({ color: 0xcdefff, roughness: .05, transparent: true, opacity: .75, emissive: 0x3a7c96, emissiveIntensity: .5 }), 0, 1, 0, cal); menis.rotation.x = Math.PI / 2;
  const aguaM = std({ color: 0x5fc4ea, roughness: .05, transparent: true, opacity: .24, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false, emissive: 0x0b5064, emissiveIntensity: .45 });
  const agua = pon(new THREE.CylinderGeometry(RI - .035, RI - .035, 1, 64).translate(0, .5, 0), aguaM, 0, Y0, 0, cal); agua.renderOrder = 3; agua.castShadow = false;
  const nivel = () => .75 + 1.4 * (val.agua - 50) / 950;
  let hA = nivel();

  // agitador
  const agit = new THREE.Group(); agit.position.set(-.72, 0, -.28); cal.add(agit);
  pon(new THREE.CylinderGeometry(.028, .028, ALTO, 10), acero, 0, ALTO / 2 + Y0 + .1, 0, agit); pon(new THREE.TorusGeometry(.16, .025, 8, 32), acero, 0, Y0 + .25, 0, agit).rotation.x = Math.PI / 2; pon(new THREE.SphereGeometry(.09, 16, 12), hierro, 0, ALTO + Y0 + .1, 0, agit);
  // termómetro sonda dentro del agua, con cable al termómetro grande
  pon(new THREE.CylinderGeometry(.045, .045, 2.6, 16), acero, .74, 1.95, -.22, cal); pon(new THREE.CylinderGeometry(.085, .085, .34, 16), hierro, .74, 3.38, -.22, cal);
  pon(tubo([[.74, 3.54, -.22], [1.1, 4, -.4], [1.9, 3.5, -.5], [2.15, 1.2, -.35], [2.4, .25, .15]], .028, 60, 6), hierro, 0, 0, 0, cal);

  // ——— Cámara de combustión (bomba) ———
  const bomba = new THREE.Group(); cal.add(bomba);
  pon(torno([[0, 0], [.34, 0], [.38, .1], [.36, .16], [0, .16]], 48), acero, 0, Y0 + .02, 0, bomba);
  const cupula = pon(torno([[.33, 0], [.34, .45], [.26, .62], [.1, .7], [0, .71]], 48), vidrio(0xffffff, .14), 0, Y0 + .18, 0, bomba); cupula.renderOrder = 2;
  pon(new THREE.CylinderGeometry(.1, .13, .14, 24), laton, 0, Y0 + .25, 0, bomba);
  const platino = pon(new THREE.TorusGeometry(.13, .025, 8, 32), std({ color: 0xe6ecf2, metalness: 1, roughness: .18, emissive: 0xff7a20, emissiveIntensity: 0 }), 0, Y0 + .44, 0, bomba); platino.rotation.x = Math.PI / 2;
  pon(tubo([[0, Y0 + .1, -.3], [0, Y0 + .35, -.85], [-.15, 2.4, -.85], [-.2, 3.4, -.7], [-1.3, 3.5, -.6], [-1.75, 1.6, -.3], [-1.86, 1.12, .52]], .05, 90, 8), laton, 0, 0, 0, bomba);
  // cilindro de metano
  pon(torno([[0, 0], [.3, 0], [.33, .05], [.33, .9], [.22, 1.05], [.09, 1.1], [.09, 1.2], [0, 1.2]], 40), std({ color: 0xb8342a, roughness: .3, clearcoat: 1, metalness: .3 }), -1.9, 0, .55, bomba);
  const etiq = lamina(256, 128, .5, -1.9, .55, .89, g => { g.fillStyle = '#f2ead8'; g.beginPath(); g.roundRect(8, 16, 240, 96, 20); g.fill(); g.fillStyle = '#1b1a17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 64px Figtree,sans-serif'; g.fillText('CH₄', 128, 66); }); etiq.userData.pintar(); bomba.add(etiq);
  const textura = texturaPunto();
  const llamas = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 4; bomba.add(s); return { s, u: R(), x: R() - .5, z: R() - .5 }; });
  const luzF = new THREE.PointLight(0xff8a30, 0, 5, 1.6); luzF.position.set(0, Y0 + .5, .2); cal.add(luzF);

  // ——— Sólidos que se agregan (nitrato y cal) ———
  const NG = 220, granoM = std({ color: 0xffffff, roughness: .35, clearcoat: .6, emissive: 0x556066, emissiveIntensity: .35, flatShading: true });
  const granos = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), granoM, NG); granos.frustumCulled = false; granos.castShadow = true; cal.add(granos);
  const gs = Array.from({ length: NG }, () => { const a = R() * 6.28, r = Math.sqrt(R()) * .8; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: R(), e: .6 + R() * .8, r: R() * 6, d: R() }; });
  const cuchara = new THREE.Group(); cal.add(cuchara);
  pon(torno([[0, -.22], [.3, -.16], [.4, .02], [.37, .02], [.28, -.12], [0, -.18]], 32), blanco, 0, 0, 0, cuchara);
  // ——— Ácido y base (neutralización) ———
  const jarras = [-1, 1].map(s => {
    const g = new THREE.Group(); cal.add(g); const col = s < 0 ? 0xff6f91 : 0x7b8cff;
    const v = pon(torno([[0, 0], [.27, 0], [.29, .04], [.29, .72], [.33, .78], [.31, .79], [.27, .73], [.27, .05], [0, .04]], 40), vidrio(0xffffff, .16), 0, -.4, 0, g); v.renderOrder = 6; v.castShadow = false;
    const liqM = std({ color: col, roughness: .1, transparent: true, opacity: .72, emissive: col, emissiveIntensity: .25, depthWrite: false });
    const liq = pon(new THREE.CylinderGeometry(.26, .26, 1, 32).translate(0, .5, 0), liqM, 0, -.36, 0, g);
    const t = lienzo(256, 128, c => { c.fillStyle = 'rgba(244,238,222,.96)'; c.beginPath(); c.roundRect(8, 20, 240, 88, 18); c.fill(); c.fillStyle = '#1b1a17'; c.font = '800 58px Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s < 0 ? 'HCl' : 'NaOH', 128, 66); });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(.42, .21), new THREE.MeshBasicMaterial({ map: t, transparent: true })); e.position.set(0, -.08, .305); g.add(e);
    const chorro = pon(new THREE.CylinderGeometry(.028, .04, 1, 10).translate(0, -.5, 0), liqM, 0, 0, 0, cal); chorro.visible = false; chorro.castShadow = false;
    return { g, liq, liqM, chorro, s };
  });
  const burbM = std({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .38, emissive: 0x88aabb, emissiveIntensity: .4, depthWrite: false });
  const burb = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 10, 8), burbM, 90); burb.frustumCulled = false; burb.renderOrder = 2; cal.add(burb);
  const bs = Array.from({ length: 90 }, () => ({ u: R(), a: R() * 6.28, r: Math.sqrt(R()) * .85, k: .6 + R() }));
  const vapor = Array.from({ length: 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false, opacity: 0, color: 0xeef6f8 })); cal.add(s); return { s, u: R(), x: R() - .5, z: R() - .5 }; });
  const escarcha = Array.from({ length: 90 }, () => { const a = (R() - .5) * 2.4 + Math.PI, y = .3 + R() * 1.6; return matriz(Math.sin(a) * (RI - .03), y, Math.cos(a) * (RI - .03), R() * 6, R() * 6, R() * 6, .02 + R() * .05); });
  const hielo = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), std({ color: 0xe6f8ff, roughness: .1, transparent: true, opacity: .85, emissive: 0x8fc8e8, emissiveIntensity: .5, flatShading: true }), 90); escarcha.forEach((m, i) => hielo.setMatrixAt(i, m)); hielo.visible = false; cal.add(hielo);
  const zVaso = oculto(2.4, ALTO, 1.4, 0, ALTO / 2, .3);

  // ═════════════ Termómetro grande ═════════════
  const tx = 2.55, tz = .45, Yt = T => .62 + (T + 10) / 120 * 2.9;
  const term = new THREE.Group(); term.position.set(tx, 0, tz); escena.add(term);
  pon(new THREE.BoxGeometry(1, .42, .7), std({ color: 0x4a2f1c, roughness: .45, clearcoat: .6 }), 0, .21, 0, term);
  const escalaT = lienzo(256, 1024, (g, w, h) => {
    g.fillStyle = '#f3eedf'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 50); g.fill(); const py = T => h - (Yt(T) - .42) / 3.45 * h;
    g.fillStyle = '#1c1b18'; g.font = '700 46px Figtree,sans-serif'; g.textBaseline = 'middle'; for (let T = -10; T <= 110; T += 5) { const gr = T % 20 === 0; g.fillRect(140, py(T) - 2.5, gr ? 46 : T % 10 === 0 ? 30 : 18, 5); if (gr) { g.textAlign = 'right'; g.fillText(T, 120, py(T)); } }
    g.textAlign = 'center'; g.fillText('°C', 62, py(112)); g.fillStyle = '#c0392b'; g.fillRect(146, py(100) - 3, 80, 6); g.fillStyle = '#2471a3'; g.fillRect(146, py(0) - 3, 80, 6);
  });
  pon(new THREE.BoxGeometry(.72, 3.45, .08), std({ color: 0x4a2f1c, roughness: .5 }), 0, 2.145, -.1, term);
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(.64, 3.36), new THREE.MeshStandardMaterial({ map: escalaT, roughness: .6, emissive: 0xffffff, emissiveMap: escalaT, emissiveIntensity: .12 })); cara.position.set(0, 2.145, -.055); term.add(cara);
  const tv = pon(new THREE.CylinderGeometry(.085, .085, 3.15, 24), vidrio(0xffffff, .25), .16, 2.15, .02, term); tv.renderOrder = 4; tv.castShadow = false;
  const rojo = std({ color: 0xd8261c, emissive: 0xa00f08, emissiveIntensity: .75, roughness: .3 });
  pon(new THREE.SphereGeometry(.14, 24, 16), rojo, .16, .6, .02, term);
  const colT = pon(new THREE.CylinderGeometry(.045, .045, 1, 12).translate(0, .5, 0), rojo, .16, .6, .02, term);
  const lcdT = lienzo(320, 110, () => { }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(.92, .32), new THREE.MeshBasicMaterial({ map: lcdT })); lcd.position.set(0, .22, .356); term.add(lcd);
  const zTerm = oculto(1, 3.9, .6, 0, 2, 0, term);

  // ═════════════ Lupa molecular ═════════════
  const MX = -3.9, MY = 2.75, MZ = -.35;
  const lupa = new THREE.Group(); lupa.position.set(MX, MY, MZ); lupa.rotation.y = .2; escena.add(lupa);
  const fondoL = new THREE.Mesh(new THREE.CircleGeometry(1.74, 72), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u)*2.;gl_FragColor=vec4(mix(vec3(.012,.04,.075),vec3(.002,.006,.016),d),1.);}' })); fondoL.position.z = -.45; lupa.add(fondoL);
  pon(new THREE.TorusGeometry(1.76, .075, 14, 110), laton, 0, 0, -.45, lupa);
  pon(new THREE.CylinderGeometry(.07, .07, MY - 1.75, 16), laton, 0, -(MY - 1.75) / 2 - 1.75, -.45, lupa); pon(new THREE.CylinderGeometry(.55, .65, .12, 40), hierro, 0, -MY + .06, -.45, lupa);
  const mols = new THREE.Group(); lupa.add(mols);
  const NA = 40, NE = 60;
  const atM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), std({ roughness: .24, clearcoat: 1, clearcoatRoughness: .1 }), NA); atM.frustumCulled = false; mols.add(atM);
  atM.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.);\n#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\ntotalEmissiveRadiance+=vColor.rgb*(.14+fr*.5);\n#endif'); };
  const enM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), std({ color: 0xffffff, roughness: .3, clearcoat: 1, emissive: 0x223344 }), NE); enM.frustumCulled = false; mols.add(enM);
  const chispas = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, color: 0xffc860 })); mols.add(s); return { s, a: i * 2.4, r: .4 + R() * .9, k: .5 + R() }; });
  const rotL = lamina(1024, 210, 3.4, MX - .1, .52, MZ + .75, (g, w, h, eq, fase) => { g.fillStyle = 'rgba(8,16,30,.93)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.strokeStyle = '#c9a45c'; g.lineWidth = 6; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 64px Figtree,sans-serif'; g.fillText(eq, w / 2, 70, w - 60); g.fillStyle = '#ffd98a'; g.font = '700 46px Figtree,sans-serif'; g.fillText(fase, w / 2, 148, w - 60); });
  rotL.rotation.x = -.2; rotL.rotation.y = .2;
  const zLupa = oculto(3.4, 3.4, .8, 0, 0, 0, lupa);

  // ═════════════ Diagrama de energía ═════════════
  const DX = 4.95, DY = 2.55, DZ = -.35;
  const tablero = new THREE.Group(); tablero.position.set(DX, DY, DZ); tablero.rotation.y = -.26; escena.add(tablero);
  pon(new THREE.BoxGeometry(3.3, 2.74, .12), std({ color: 0x4a2f1c, roughness: .45, clearcoat: .6 }), 0, 0, -.09, tablero);
  for (const x of [-1.2, 1.2]) pon(new THREE.CylinderGeometry(.06, .06, DY - 1.2, 14), laton, x, -(DY - 1.2) / 2 - 1.2, -.12, tablero);
  const diaT = lienzo(896, 728, () => { }), dia = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.52), new THREE.MeshBasicMaterial({ map: diaT })); tablero.add(dia);
  const bolaM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .75, .2).multiplyScalar(2.6) }), bola = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), bolaM); tablero.add(bola);
  function curva(p, dH, ea) { // reactivos → cima → productos
    if (p < .18) return 0; if (p > .82) return dH; return p < .45 ? ea * suave(.18, .45, p) : mez(ea, dH, suave(.45, .82, p));
  }
  let ejeY = null;
  function pintarDiagrama() {
    const r = REACCIONES[val.reaccion], ea = energiaActivacion(val.reaccion, val.catalizador), { g } = diaT.userData, w = 896, h = 728;
    const hi = Math.max(r.ea, r.dH), lo = Math.min(0, r.dH), span = hi - lo, X = p => 90 + p * (w - 130), Yc = E => 140 + (hi - E) / span * (h - 290);
    ejeY = { X, Yc, dH: r.dH, ea };
    g.fillStyle = '#101a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,190,230,.08)'; g.lineWidth = 2; for (let x = 90; x < w - 30; x += 64) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x, h - 80); g.stroke(); }
    g.fillStyle = '#fff'; g.font = '800 46px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Energía durante la reacción', w / 2, 48);
    g.strokeStyle = '#9fb4d4'; g.lineWidth = 5; g.beginPath(); g.moveTo(62, 100); g.lineTo(62, h - 62); g.lineTo(w - 30, h - 62); g.stroke(); g.beginPath(); g.moveTo(50, 118); g.lineTo(62, 96); g.lineTo(74, 118); g.stroke();
    g.fillStyle = '#b9cfee'; g.font = '700 32px Figtree,sans-serif'; g.fillText('avance →', w / 2, h - 28); g.save(); g.translate(28, h / 2); g.rotate(-Math.PI / 2); g.fillText('energía', 0, 0); g.restore();
    const traza = (a, color, ancho, dash) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(dash); g.beginPath(); for (let i = 0; i <= 120; i++) { const p = i / 120, x = X(p), y = Yc(curva(p, r.dH, a)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]); };
    if (ea !== r.ea) { traza(r.ea, '#7d8aa6', 5, [14, 12]); g.fillStyle = '#9aa6c0'; g.font = '600 28px Figtree,sans-serif'; g.fillText('sin catalizador', X(.45), Yc(r.ea) - 24); }
    traza(ea, r.dH < 0 ? '#ff9a4a' : '#5fd0ff', 11, []);
    // Ea
    const fl = (x, y0, y1, c) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); const s = Math.sign(y1 - y0); if (Math.abs(y1 - y0) > 22) { g.beginPath(); g.moveTo(x, y1); g.lineTo(x - 10, y1 - 18 * s); g.lineTo(x + 10, y1 - 18 * s); g.fill(); } };
    g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(.18), Yc(0)); g.lineTo(X(.96), Yc(0)); g.moveTo(X(.45), Yc(ea)); g.lineTo(X(.28), Yc(ea)); g.stroke(); g.setLineDash([]);
    fl(X(.3), Yc(0), Yc(ea), '#ffe27a'); g.font = '800 34px Figtree,sans-serif'; g.textAlign = 'right'; g.fillText(`Ea ≈ ${ea}`, X(.29), Math.min((Yc(0) + Yc(ea)) / 2, Yc(0) - 24));
    fl(X(.9), Yc(0), Yc(r.dH), '#8dffb8'); g.fillStyle = '#8dffb8'; g.fillText(`ΔH = ${r.dH > 0 ? '+' : '−'}${fmt(Math.abs(r.dH), r.dH % 1 ? 1 : 0)}`, X(.885), (Yc(0) + Yc(r.dH)) / 2 + (r.dH < 0 ? 0 : -52));
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 32px Figtree,sans-serif'; g.fillText('reactivos', X(.1), Yc(0) + 34); g.fillText('productos', X(.91), Yc(r.dH) + (r.dH < 0 ? 36 : -30));
    g.fillStyle = '#93a8c8'; g.font = '600 26px Figtree,sans-serif'; g.textAlign = 'right'; g.fillText('kJ/mol · Ea ilustrativa', w - 30, 96);
    diaT.needsUpdate = true;
  }

  const placaT = lamina(760, 150, 2.3, 0, .2, 2.05, (g, w, h, t1, t2) => { g.fillStyle = 'rgba(10,20,34,.92)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 34); g.fill(); g.strokeStyle = '#c9a45c'; g.lineWidth = 6; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 54px Figtree,sans-serif'; g.fillText(t1, w / 2, 52, w - 50); g.fillStyle = '#9fd8ff'; g.font = '700 40px Figtree,sans-serif'; g.fillText(t2, w / 2, 108, w - 50); });
  placaT.rotation.x = -.45;
  const mot = polvo(200, [13, 8, 7], 0xffe6b8, .022, .4); escena.add(mot);

  // ═════════════ Estado y acciones ═════════════
  let mezclado = false, tm = 0, pruebas = 0, Tv = TI, Tmostr = TI, curvaT = [], mol = molecula(val.reaccion), faseTxt = '', lcdPrev = '', avisado = new Set(), finAvisado = false;
  const res = () => calorimetria(val.reaccion, val.cantidad, val.agua);
  const dur = () => duracion(val.reaccion, val.catalizador);
  const unaVez = (k, t, s) => { if (!avisado.has(k)) { avisado.add(k); avisar(t, s); } };
  function preparar() {
    mezclado = false; tm = 0; finAvisado = false; Tv = TI; curvaT = []; mol = molecula(val.reaccion); faseTxt = '';
    atM.count = mol.a.length; mol.a.forEach((a, i) => atM.setColorAt(i, color.set(EL[a.el][1]))); atM.instanceColor.needsUpdate = true;
    bomba.visible = val.reaccion === 'combustión del metano';
    const solido = val.reaccion === 'disolver nitrato de amonio' || val.reaccion === 'cal y agua';
    granos.visible = cuchara.visible = solido; jarras.forEach(j => j.g.visible = val.reaccion === 'neutralización');
    granoM.color.set(val.reaccion === 'cal y agua' ? 0xe8e2d2 : 0xf4fbff);
    platino.visible = val.catalizador;
    placaT.userData.pintar(REACCIONES[val.reaccion].n, `${fmt(val.cantidad, 2)} mol de ${REACCIONES[val.reaccion].mol} · ${fmt(val.agua, 0)} g de agua`);
    pintarDiagrama();
  }
  const color = new THREE.Color();
  preparar();
  function mezclar() {
    preparar(); mezclado = true; pruebas++; const r = res();
    audio.efecto(val.reaccion === 'combustión del metano' ? 'toque' : 'burbuja');
    if (r.hierve) avisar(`¡El agua llegaría a hervir! (el cálculo daría ${fmt(r.Tideal, 0)} °C). Pasa a vapor y el termómetro se queda en 100 °C. Usa más agua o menos cantidad.`, 8);
    else if (r.congela) avisar(`El agua se enfriaría hasta congelarse (el cálculo daría ${fmt(r.Tideal, 0)} °C). El termómetro se queda en 0 °C.`, 8);
    else if (val.catalizador && REACCIONES[val.reaccion].eaCat === null) unaVez('nocat' + val.reaccion, 'Este proceso no usa catalizador: su barrera ya es baja o no hay uno que la ayude. Nada cambia.', 6);
    else if (val.catalizador) unaVez('cat', 'El platino abre un camino con menos barrera: la reacción va más rápido, pero libera exactamente la misma energía.', 7);
  }

  // ——— moléculas ———
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), esc1 = V(), d = V(), c = V(), lado = V(), pa = V(), pb = V();
  const pos = Array.from({ length: NA }, () => V());
  const clave = [.14, .36, .66, .95];
  function moverMoleculas(t, p) {
    const quieto = esc.quieto ? 0 : 1, sol = val.reaccion === 'disolver nitrato de amonio';
    const a1 = suave(.04, .42, p), a2 = suave(.55, .96, p), tenso = sol ? 0 : suave(.18, .42, p) * (1 - suave(.55, .8, p));
    const dH = REACCIONES[val.reaccion].dH, agita = (.012 + tenso * .055 + (p >= 1 ? lim(-dH / 900, 0, 1) * .03 : 0)) * quieto;
    const escala = (val.reaccion === 'disolver nitrato de amonio' ? .72 : val.reaccion === 'combustión del metano' ? 1 : 1.08);
    mol.a.forEach((a, i) => {
      // en la cima de la barrera los átomos se juntan, se estiran los enlaces y tiemblan
      const k = sol ? suave(.1, .95, p) : 0, v = pos[i];
      if (sol) v.set(mez(a.r[0], a.p[0], k), mez(a.r[1], a.p[1], k), mez(a.r[2], a.p[2], k));
      else { const mx = (a.r[0] + a.p[0]) * .36, my = (a.r[1] + a.p[1]) * .5, mz = (a.r[2] + a.p[2]) * .5 + ((i * 7) % 5 - 2) * .06; v.set(mez(mez(a.r[0], mx, a1), a.p[0], a2), mez(mez(a.r[1], my, a1), a.p[1], a2), mez(mez(a.r[2], mz, a1), a.p[2], a2)); }
      v.x += Math.sin(t * 7 + i * 2.1) * agita; v.y += Math.sin(t * 8.3 + i * 1.3) * agita + Math.sin(t * .9 + (i < 5 ? 0 : 2)) * .035 * quieto * (1 - tenso); v.z += Math.cos(t * 6.4 + i) * agita;
      v.multiplyScalar(escala);
      const r = EL[a.el][0] * escala; m4.makeScale(r, r, r).setPosition(v); atM.setMatrixAt(i, m4);
      color.set(EL[a.el][1]); if (tenso > 0) color.lerp(caliente, tenso * .1); atM.setColorAt(i, color);
    });
    atM.instanceMatrix.needsUpdate = atM.instanceColor.needsUpdate = true; atM.boundingSphere = null;
    let n = 0;
    const barra = (a, b, r, col) => { if (n >= NE || r < .003) return; d.subVectors(b, a); const L = d.length(); if (L < 1e-3) return; q.setFromUnitVectors(Y, d.divideScalar(L)); m4.compose(c.addVectors(a, b).multiplyScalar(.5), q, esc1.set(r, L, r)); enM.setMatrixAt(n, m4); enM.setColorAt(n++, col); };
    const pares = (lista, fuerza, col) => {
      const vistos = new Set();
      for (const [i, j, tipo] of lista) {
        const cl = i + '-' + j, doble = vistos.has(cl); vistos.add(cl);
        if (tipo === 2) { for (let k = 0; k < 5; k++) { pa.lerpVectors(pos[i], pos[j], .2 + k * .14); pb.lerpVectors(pos[i], pos[j], .27 + k * .14); barra(pa, pb, .022 * fuerza, ionico); } continue; }
        const esDoble = lista.some(e => e[0] === i && e[1] === j && e[2] === 1);
        pa.copy(pos[i]); pb.copy(pos[j]);
        if (esDoble) { d.subVectors(pb, pa); lado.set(-d.y, d.x, 0).normalize().multiplyScalar(doble ? -.075 : .075); pa.add(lado); pb.add(lado); }
        barra(pa, pb, (esDoble ? .036 : .05) * fuerza * escala, col);
      }
    };
    const igual = (x, lista) => lista.some(e => e[0] === x[0] && e[1] === x[1] && e[2] === x[2]);
    const comunes = mol.er.filter(x => igual(x, mol.ep)), solo = mol.er.filter(x => !igual(x, mol.ep)), nuevos = mol.ep.filter(x => !igual(x, mol.er));
    pares(comunes, 1, normal);
    // los que se rompen adelgazan y enrojecen; los nuevos nacen brillando
    const rompe = 1 - suave(sol ? .2 : .25, sol ? .6 : .52, p), nace = suave(.52, .78, p);
    pares(solo, rompe, color.set(0xffffff).lerp(roto, suave(.05, .3, p)).clone()); pares(nuevos, nace, brote.clone().lerp(normal, suave(.75, 1, p)));
    enM.count = n; enM.instanceMatrix.needsUpdate = true; if (enM.instanceColor) enM.instanceColor.needsUpdate = true; enM.boundingSphere = null;
    const chispa = mezclado ? (sol ? 0 : suave(.45, .6, p) * (1 - suave(.75, 1, p)) * lim(-dH / 300, .15, 1)) : 0;
    for (const ch of chispas) { const r = ch.r * (.4 + suave(.5, 1, p) * 1.3); ch.s.position.set(Math.cos(ch.a) * r, Math.sin(ch.a) * r, .2); ch.s.material.opacity = chispa; ch.s.scale.setScalar(.12 + .2 * ch.k * chispa); }
  }
  const caliente = new THREE.Color(3, 1.4, .3), normal = new THREE.Color(0xc8d2e0), roto = new THREE.Color(2.4, .35, .2), brote = new THREE.Color(1.2, 2.6, 1.6), ionico = new THREE.Color(1.6, 1.4, .5);
  const fases = p => {
    const s = val.reaccion === 'disolver nitrato de amonio';
    if (!mezclado) return 'antes de reaccionar: reactivos';
    return p < clave[0] ? 'las partículas se acercan' : p < clave[2] - .1 ? (s ? 'se separan los iones: cuesta energía' : 'se rompen enlaces: cuesta energía') : p < clave[3] ? (s ? 'el agua rodea a los iones y devuelve una parte' : 'se forman enlaces nuevos: sale energía') : (val.reaccion === 'disolver nitrato de amonio' ? 'iones disueltos: el agua se enfrió' : 'productos formados');
  };

  const camaras = {
    inicio: { pos: [.7, 4.1, 11.2], mira: [.55, 1.95, 0], fov: 40, ampMax: 1.75 },
    vaso: { pos: [.5, 3.4, 6.2], mira: [0, 1.45, 0], fov: 40 },
    termometro: { pos: [tx + .6, 2.4, 5.4], mira: [tx, 1.95, tz], fov: 40 },
    diagrama: { pos: [DX - 1.2, DY + .2, 5.3], mira: [DX, DY, DZ], fov: 40 },
    moleculas: { pos: [MX + .9, MY - .1, 6], mira: [MX, MY - .55, MZ], fov: 43 }
  };

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'vaso', n: 'Calorímetro', p: [-1.35, 2.3, .65], cam: 'vaso' },
      { id: 'termometro', n: 'Termómetro', p: [tx + .16, 3.65, tz], cam: 'termometro' },
      { id: 'enlace', n: 'Enlaces', p: [MX, MY + 1.35, MZ], cam: 'moleculas' },
      { id: 'barrera', n: 'Barrera de energía', p: () => { if (!ejeY) return [DX, DY, DZ]; const x = (ejeY.X(.45) / 896 - .5) * 3.1, y = (.5 - ejeY.Yc(ejeY.ea) / 728) * 2.52; return [DX + x * Math.cos(.26), DY + y, DZ + x * Math.sin(.26) + .05]; }, cam: 'diagrama' }],
    controles: [
      { id: 'reaccion', t: 'o', n: 'Qué mezclas', op: [['combustión del metano', 'Metano'], ['disolver nitrato de amonio', 'Nitrato'], ['neutralización', 'Ácido + base'], ['cal y agua', 'Cal + agua']] },
      { id: 'mezclar', t: 'b', n: 'Mezclar', pri: 1 }, { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 },
      { id: 'cantidad', t: 'r', n: 'Cantidad', min: .01, max: .5, paso: .01, u: 'mol', d: 2 }, { id: 'agua', t: 'r', n: 'Agua', min: 50, max: 1000, paso: 10, u: 'g', d: 0 }, { id: 'catalizador', t: 's', n: 'Catalizador' }],
    poner(k, v) {
      if (k === 'mezclar') { mezclar(); return true; }
      if (k === 'reiniciar') { Object.assign(val, { reaccion: 'combustión del metano', cantidad: .1, agua: 500, catalizador: false }); pruebas = 0; hA = nivel(); preparar(); audio.efecto('clic'); return true; }
      if (k === 'reaccion') { if (!REACCIONES[v] || v === val.reaccion) return; val.reaccion = v; preparar(); audio.efecto('toque'); return true; }
      if (k === 'cantidad') { val.cantidad = lim(Math.round(+v * 100) / 100, .01, .5); preparar(); return; }
      if (k === 'agua') { val.agua = lim(Math.round(+v), 50, 1000); preparar(); return; }
      if (k === 'catalizador') { val.catalizador = !!v; preparar(); audio.efecto('clic'); return true; }
    },
    estado() {
      const r = res(), m = mezclado;
      return { ...val, dH: r.dH, q: m ? r.q : 0, Ti: TI, Tf: m ? r.Tf : TI, dT: m ? r.dT : 0, exo: r.exo, ea: energiaActivacion(val.reaccion, val.catalizador), mezclado: m, pruebas, hierve: m && r.hierve, congela: m && r.congela, terminado: m && tm >= dur(), T: Tmostr, tiempoReaccion: dur() };
    },
    lecturas() {
      const r = res(), x = REACCIONES[val.reaccion], s = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), d);
      return [['Reacción', x.eq],
        ['ΔH · energía de activación', `${s(x.dH)} kJ/mol · ≈ ${energiaActivacion(val.reaccion, val.catalizador)} kJ/mol`],
        ['Temperatura del agua', `${fmt(Tmostr, 1)} °C (al inicio ${TI} °C)`],
        ['Calor que gana el agua', mezclado ? `q = ${s(r.q, 2)} kJ` : 'aún sin mezclar'],
        ['Cambio final', mezclado ? `ΔT = ${s(r.dT)} °C${r.hierve ? ' · hierve' : r.congela ? ' · se congela' : ''}` : '—'],
        ['Tipo', mezclado ? (r.exo ? 'exotérmica: libera calor' : 'endotérmica: absorbe calor') : 'pulsa «Mezclar» y mira']];
    },
    grafica: {
      titulo: 'Temperatura del agua (°C) en el tiempo', leyenda: [['Agua', '#ff8a5a'], ['Inicio 25 °C', '#8fa3c0']],
      dibujar(g, w, h) {
        const r = res(), hi = Math.max(40, Math.min(105, r.Tf + 8)), lo = Math.min(15, Math.max(-5, r.Tf - 8)), Yg = T => 6 + (hi - T) / (hi - lo) * (h - 12), tMax = dur() * 1.4;
        g.font = '10px Figtree,sans-serif'; g.fillStyle = 'rgba(210,225,255,.75)'; g.strokeStyle = 'rgba(160,190,255,.2)'; g.lineWidth = 1;
        for (const T of [Math.round(lo), 25, Math.round(hi)]) { g.beginPath(); g.moveTo(28, Yg(T)); g.lineTo(w - 4, Yg(T)); g.stroke(); g.fillText(T + '°', 2, Yg(T) + 3); }
        g.strokeStyle = '#8fa3c0'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(28, Yg(25)); g.lineTo(w - 4, Yg(25)); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#ff8a5a'; g.lineWidth = 2.4; g.beginPath(); curvaT.forEach(([t, T], i) => { const x = 28 + t / tMax * (w - 32); i ? g.lineTo(x, Yg(T)) : g.moveTo(x, Yg(T)); }); g.stroke();
      }
    },
    foco: () => esc.orb.d,
    sobre(ray) { return !!ray.intersectObjects([zVaso, zTerm, zLupa, dia])[0]; },
    tocar(ray) {
      const h = ray.intersectObjects([atM, zVaso, zTerm, zLupa, dia])[0]; if (!h) return;
      audio.efecto('toque');
      return h.object === zVaso ? 'vaso' : h.object === zTerm ? 'termometro' : h.object === dia ? 'barrera' : 'enlace';
    },
    tick(dt, t) {
      mot.userData.u.t.value = t;
      const r = res(), D = dur(); if (mezclado) tm += dt;
      const p = mezclado ? avance(tm, D) : 0;
      const meta = TI + (mezclado ? r.dT * p : 0); Tv = mez(Tv, meta, 1 - Math.exp(-dt * 6)); if (mezclado && tm >= D + .8) Tv = meta; Tmostr = Tv;
      if (mezclado && tm < D * 1.4 && (!curvaT.length || tm - curvaT[curvaT.length - 1][0] > .08)) curvaT.push([tm, Tv]);
      if (mezclado && !finAvisado && tm >= D) { finAvisado = true; audio.efecto('toque'); }
      const s = val.reaccion, comb = s === 'combustión del metano';
      moverMoleculas(t, p);
      const f = fases(p); if (f !== faseTxt) { faseTxt = f; rotL.userData.pintar(REACCIONES[s].eq, f); }
      // bola sobre la curva
      if (ejeY) { const u = mezclado ? .06 + p * .88 : .08 + Math.sin(t * 2) * .015; bola.position.set((ejeY.X(u) / 896 - .5) * 3.1, (.5 - ejeY.Yc(curva(u, ejeY.dH, ejeY.ea)) / 728) * 2.52 + .075, .07); bola.scale.setScalar(1 + .15 * Math.sin(t * 6)); }
      // agua
      hA = mez(hA, nivel() - (r.hierve && mezclado ? .25 * p : 0), 1 - Math.exp(-dt * 4)); agua.scale.y = hA; menis.position.y = Y0 + hA;
      aguaM.color.set(0x5fc4ea); aguaM.emissive.set(0x0b5064); let op = .24;
      if (mezclado && s === 'cal y agua') { const k = p * lim(val.cantidad / val.agua * 900, .3, 1); aguaM.color.lerp(color.set(0xf2efe2), k); aguaM.emissive.lerp(color.set(0x77766a), k); op = .24 + .3 * k; }
      aguaM.opacity = op;
      agit.position.y = mezclado && tm < D + 2 ? Math.sin(t * 7) * .14 : 0;
      // llama
      const intensidad = mezclado && comb ? suave(0, .15, tm / D) * (1 - suave(.92, 1.15, tm / D)) : 0, fuerza = .45 + val.cantidad * 1.3;
      llamas.forEach((q, i) => { q.u = (q.u + dt * (1.1 + (i % 5) * .25)) % 1; const k = Math.sin(q.u * Math.PI); q.s.position.set(q.x * .22 * (1 - q.u), Y0 + .36 + q.u * .45 * fuerza, q.z * .22 * (1 - q.u)); q.s.scale.setScalar((.34 - q.u * .22) * (.6 + fuerza * .6)); q.s.material.opacity = intensidad * k * .9; q.s.material.color.setRGB(q.u < .3 ? .6 : 2.6, q.u < .3 ? 1.1 : 1.1 - q.u * .7, q.u < .3 ? 3 : .15); });
      luzF.intensity = intensidad * 9 * (1 + .12 * Math.sin(t * 23));
      platino.material.emissiveIntensity = intensidad * 2.5;
      // granos de sólido
      const solido = granos.visible;
      if (solido) {
        const n = Math.round(12 + val.cantidad * 400), queda = s === 'cal y agua' ? 1 : 1 - p, cae = suave(0, 1.3, tm);
        cuchara.position.set(mez(-.55, -.25, mezclado ? suave(0, .4, tm) : 0), ALTO + .62, .25); cuchara.rotation.z = mezclado ? -1.5 * suave(0, .4, tm) * (1 - suave(1.3, 1.9, tm)) : 0;
        for (let i = 0; i < NG; i++) {
          const o = gs[i]; let x, y, z, e = .045 * o.e;
          if (i >= n) e = 0;
          else {
            const enCuchara = [-.55 + o.x * .3, ALTO + .52 + o.y * .14 * (1 - o.x * o.x - o.z * o.z), .25 + o.z * .3], abajo = [o.x * .95, Y0 + .05 + o.y * .13 * (.4 + val.cantidad), o.z * .95];
            const k = mezclado ? suave(o.d * .5, o.d * .5 + .8, tm) : 0;
            x = mez(enCuchara[0], abajo[0], k); y = mez(enCuchara[1], abajo[1], k * k); z = mez(enCuchara[2], abajo[2], k);
            if (mezclado) e *= s === 'cal y agua' ? 1 - .35 * p : Math.max(0, queda - o.d * .15);
          }
          granos.setMatrixAt(i, matriz(x ?? 0, y ?? -9, z ?? 0, o.r + cae, o.r * 2, o.r * .5, e));
        }
        granos.instanceMatrix.needsUpdate = true; granos.boundingSphere = null;
      }
      // ácido y base
      if (s === 'neutralización') {
        const k = mezclado ? suave(0, .6, tm) : 0, vierte = mezclado ? suave(.4, .7, tm) * (1 - suave(D - .5, D, tm)) : 0, vacio = mezclado ? suave(.5, D, tm) : 0;
        for (const j of jarras) { j.g.position.set(j.s * mez(1.35, .72, k), ALTO + .55 + (1 - k) * -.0 + k * .15, .35); j.g.rotation.z = j.s * 1.15 * k; j.liq.scale.y = Math.max(.01, (.2 + val.cantidad * .85) * (1 - vacio * .96));
          j.chorro.visible = vierte > .1; if (j.chorro.visible) { j.chorro.position.set(j.s * .35, ALTO + .5, .35); j.chorro.scale.set(vierte, ALTO + .5 - Y0 - hA, vierte); } }
      } else jarras.forEach(j => j.chorro.visible = false);
      // burbujas: hervor o cal que reacciona
      const hervor = mezclado ? (r.hierve ? suave(.55, .9, p) : s === 'cal y agua' ? (1 - suave(D + 1, D + 4, tm)) * lim(r.dT / 30, .2, 1) : 0) : 0;
      let nb = 0; if (hervor > 0) for (const b of bs) { b.u = (b.u + dt * b.k * (r.hierve ? 1.3 : .6)) % 1; if (nb >= Math.round(90 * hervor)) break; burb.setMatrixAt(nb++, matriz(Math.cos(b.a + b.u * 3) * b.r * .95, Y0 + .06 + b.u * (hA - .1), Math.sin(b.a + b.u * 2) * b.r * .95, 0, 0, 0, .5 + b.u * 1.1)); }
      burb.count = nb; burb.instanceMatrix.needsUpdate = true; burb.boundingSphere = null;
      const vv = mezclado ? suave(55, 98, Tv) : 0;
      for (const v of vapor) { v.u = (v.u + dt * .25) % 1; v.s.visible = vv > .02; v.s.position.set(v.x * 1.4 + Math.sin(v.u * 6 + v.x * 9) * .2, Y0 + hA + v.u * 2.8, v.z * 1.2); v.s.scale.setScalar(.3 + v.u * 1); v.s.material.opacity = vv * .2 * Math.sin(v.u * Math.PI); }
      hielo.visible = mezclado && !r.exo && Tv < 12; if (hielo.visible) hielo.count = Math.round(90 * suave(12, 0, Tv));
      // termómetro
      colT.scale.y = Yt(Tv) - .6;
      const txt = fmt(Tv, 1) + ' °C'; if (txt !== lcdPrev) { lcdPrev = txt; const { g } = lcdT.userData; g.fillStyle = '#0a140f'; g.fillRect(0, 0, 320, 110); g.fillStyle = Tv > 27 ? '#ffab6a' : Tv < 23 ? '#8fd8ff' : '#8dffb8'; g.font = '700 62px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 160, 58); lcdT.needsUpdate = true; }
    }
  };
}
