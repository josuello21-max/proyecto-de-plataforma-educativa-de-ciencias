// Soporte alto de laboratorio con un péndulo de latón, un resorte de acero y un cronómetro de cuerda.
import { lim, mez, fmt, lienzo, matriz, detallar } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as P from '../modelos/pendulo.js';

const S = 2.9, PY = 7, PZ = .35, RX = 3.1, RZ = -.35, RY = 6.62, RAD = Math.PI / 180;
const PLANETAS = { tierra: ['Tierra', '#2f78c4'], luna: ['Luna', '#9a9a96'], marte: ['Marte', '#b4522e'], jupiter: ['Júpiter', '#c79a6a'] };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L: solL, pared } = laboratorio(esc, escena); pared.material.color.setRGB(.2, .27, .3); solL.intensity = 3.2; esc.dof.uniforms.uAp.value = .32; esc.bloom.strength = .22; escena.environmentIntensity = .85;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const laton = new THREE.MeshPhysicalMaterial({ color: 0xd8ac55, metalness: 1, roughness: .2, clearcoat: .6, clearcoatRoughness: .15 }), latonM = std(0xa9843f, { metalness: 1, roughness: .42 }), acero = std(0xcdd2d8, { metalness: 1, roughness: .24 }), hierro = new THREE.MeshPhysicalMaterial({ color: 0x23282e, metalness: .65, roughness: .45, clearcoat: .4 }), negro = std(0x121214, { roughness: .4 });
  const boj = detallar(std(0xd9b877, { roughness: .45 }), { escala: 2, estirar: [6, .6, 3], color2: 0xbd9452, contraste: 1 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const barra = (a, b, r, mat, padre) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 16), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const caja = (w, h, d, r = .05) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * .8, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r); };

  // ——— Pizarra detrás del soporte: da contraste al latón y al acero ———
  const tiza = lienzo(2048, 1400, (g, w, h) => {
    g.fillStyle = '#17302a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = (i * 733) % w, y = (i * 389) % h; g.fillStyle = `rgba(220,235,225,${.006 + (i % 5) * .002})`; g.beginPath(); g.ellipse(x, y, 30 + i % 70, 8 + i % 23, i, 0, 7); g.fill(); }
    g.fillStyle = g.strokeStyle = 'rgba(233,240,228,.5)'; g.lineWidth = 6; g.font = '600 58px Figtree,sans-serif';
    g.fillText('T = 2π√(L/g)', 55, 250); g.fillText('T = 2π√(m/k)', 1690, 250); g.fillText('E = Ec + Ep', 55, 370); g.fillText('F = −k·x', 1690, 370);
    g.beginPath(); for (let x = 0; x <= 620; x += 6) g.lineTo(1300 + x, 1050 - 110 * Math.cos(x / 62)); g.stroke(); g.beginPath(); g.moveTo(1290, 900); g.lineTo(1290, 1200); g.moveTo(1290, 1050); g.lineTo(1940, 1050); g.stroke();
  });
  const PZR = -3.5; pon(new THREE.PlaneGeometry(12.6, 8.4), std(0xffffff, { map: tiza, roughness: .92 }), .5, 4.75, PZR).castShadow = false;
  const marco = detallar(std(0x6a3f1f, { roughness: .42 }), { escala: 2, estirar: [1, 5, 3], color2: 0x3c220f, contraste: 1.4 });
  for (const [w, h, x, y] of [[13, .24, .5, 9.05], [13, .24, .5, .5], [.24, 8.8, -5.92, 4.75], [.24, 8.8, 6.92, 4.75]]) pon(new THREE.BoxGeometry(w, h, .2), marco, x, y, PZR + .04);
  pon(new THREE.BoxGeometry(12.6, .09, .34), marco, .5, .68, PZR + .2);
  for (const x of [-4.8, 5.8]) pon(new THREE.BoxGeometry(.24, .5, .5), marco, x, .2, PZR);
  for (const [x, c] of [[-2.2, 0xf2f0e8], [-1.7, 0xf0d060], [3.6, 0xf2f0e8]]) pon(new THREE.CylinderGeometry(.045, .045, .34, 10).rotateZ(Math.PI / 2), std(c, { roughness: .9 }), x, .77, PZR + .26);

  // ——— Soporte alto ———
  const XA = -3.15, XB = 4.35, ZC = -1.25;
  for (const x of [XA, XB]) {
    pon(caja(1.15, .26, 2.2, .08), hierro, x, .13, ZC + .35);
    for (const [dx, dz] of [[-.38, -.85], [.38, -.85], [-.38, .85], [.38, .85]]) pon(torno([[0, 0], [.09, 0], [.09, .05], [.05, .09], [0, .09]], 16), latonM, x + dx, .26, ZC + .35 + dz);
    pon(new THREE.CylinderGeometry(.11, .11, 7.35, 24), acero, x, 3.9, ZC); pon(torno([[0, 0], [.2, 0], [.2, .2], [.14, .3], [0, .3]], 24), laton, x, .26, ZC); pon(torno([[0, 0], [.13, 0], [.16, .1], [.09, .24], [0, .28]], 24), laton, x, 7.55, ZC);
    pon(caja(.38, .38, .38, .06), hierro, x, PY + .34, ZC); pon(new THREE.CylinderGeometry(.1, .1, .16, 12).rotateX(Math.PI / 2), laton, x, PY + .34, ZC + .26);
  }
  pon(new THREE.CylinderGeometry(.085, .085, XB - XA + .6, 24).rotateZ(Math.PI / 2), acero, (XA + XB) / 2, PY + .34, ZC);
  // brazo y mordaza del péndulo
  pon(caja(.34, .34, .34, .05), hierro, 0, PY + .34, ZC); barra(V(0, PY + .34, ZC), V(0, PY + .34, PZ + .05), .07, acero);
  pon(caja(.5, .42, .3, .06), laton, 0, PY + .16, PZ); pon(new THREE.CylinderGeometry(.045, .045, .42, 16).rotateX(Math.PI / 2), acero, 0, PY, PZ);
  // brazo del resorte
  pon(caja(.34, .34, .34, .05), hierro, RX, PY + .34, ZC); barra(V(RX, PY + .34, ZC), V(RX, PY + .34, RZ), .07, acero);
  barra(V(RX, PY + .34, RZ), V(RX, RY + .08, RZ), .035, acero); pon(new THREE.TorusGeometry(.075, .024, 10, 24), laton, RX, RY + .04, RZ);

  // ——— Transportador en el eje ———
  const trans = lienzo(1024, 560, (g, w) => {
    const c = w / 2, r = 500; g.translate(c, 28); g.fillStyle = 'rgba(244,235,208,.93)'; g.beginPath(); g.moveTo(-r, -24); g.lineTo(r, -24); g.lineTo(r, 0); g.arc(0, 0, r, 0, Math.PI); g.closePath(); g.moveTo(0, 0); g.arc(0, 0, r * .56, Math.PI, 0, true); g.fill('evenodd');
    g.strokeStyle = g.fillStyle = '#231a0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px Figtree,sans-serif';
    for (let a = -90; a <= 90; a++) { const t = a * RAD, l = a % 10 === 0 ? 62 : a % 5 === 0 ? 44 : 24; g.lineWidth = a % 10 === 0 ? 5 : 2; g.beginPath(); g.moveTo(Math.sin(t) * (r - 6), Math.cos(t) * (r - 6)); g.lineTo(Math.sin(t) * (r - 6 - l), Math.cos(t) * (r - 6 - l)); g.stroke(); if (a % 10 === 0 && Math.abs(a) < 90) { g.save(); g.translate(Math.sin(t) * (r - 100), Math.cos(t) * (r - 100)); g.rotate(-t); g.fillText(Math.abs(a), 0, 0); g.restore(); } }
  });
  const tr = pon(new THREE.PlaneGeometry(2.9, 1.586), new THREE.MeshStandardMaterial({ map: trans, transparent: true, roughness: .35, emissive: 0xffffff, emissiveMap: trans, emissiveIntensity: .1 }), 0, PY - .793 + .079, PZ - .28); tr.castShadow = false;
  const marcaA = [-1, 1].map(() => { const g = grupo(0, PY, PZ - .26); pon(new THREE.ConeGeometry(.07, .2, 14).rotateX(Math.PI), std(0xd8402a, { emissive: 0x80200f }), 0, -1.55, 0, g).position.y = -1.56; return g; });

  // ——— Reglas ———
  const regla = (w, h, largo, pintar) => { const t = lienzo(w, h, pintar); const g = grupo(); pon(new THREE.BoxGeometry(w / h * largo + .03, largo + .14, .06), boj, 0, 0, -.036, g); pon(new THREE.PlaneGeometry(w / h * largo, largo), std(0xffffff, { map: t, roughness: .5 }), 0, 0, 0, g).castShadow = false; return g; };
  const marcasRegla = (g, w, h, desde, hasta, paso, fino, rot) => { const m = 24, Y = v => m + (v - desde) / (hasta - desde) * (h - 2 * m); g.fillStyle = '#ddbd7d'; g.fillRect(0, 0, w, h); g.fillStyle = '#20150a'; g.textBaseline = 'middle'; g.font = '700 50px Figtree,sans-serif'; const n = Math.round((hasta - desde) / fino); for (let i = 0; i <= n; i++) { const v = desde + i * fino, y = Y(v), mayor = Math.abs(v / paso - Math.round(v / paso)) < 1e-6; g.fillRect(0, y - 2, mayor ? w * .42 : w * .22, mayor ? 6 : 3); if (mayor) g.fillText(rot(v), w * .46, y); } };
  const reglaL = regla(192, 4096, 2 * S + .28, (g, w, h) => marcasRegla(g, w, h, 0, 2, .2, .02, v => fmt(v, 1)));
  reglaL.position.set(-2.25, PY - S, -.85); { const e = 2 * S / (1 - 48 / 4096); reglaL.scale.y = e / (2 * S + .28); }
  barra(V(-2.25, PY + .34, ZC), V(-2.25, PY + .08, -.88), .03, acero);
  const cursorL = grupo(); pon(caja(.62, .09, .14, .03), std(0xc8301c, { roughness: .3, emissive: 0x500a04 }), 0, 0, 0, cursorL);
  pon(new THREE.ConeGeometry(.08, .22, 12).rotateZ(-Math.PI / 2), laton, .42, 0, 0, cursorL);
  const reglaR = regla(192, 768, .5 * S, (g, w, h) => marcasRegla(g, w, h, -20, 20, 10, 2, v => Math.abs(v)));
  { const e = .4 * S / (1 - 48 / 768); reglaR.scale.y = e / (.5 * S); } reglaR.scale.x = 1.8;
  const sosR = pon(new THREE.CylinderGeometry(.04, .04, 6.6, 12), acero, RX + 1.02, 3.3, RZ - .25); pon(torno([[0, 0], [.34, 0], [.36, .08], [.1, .16], [0, .16]], 24), hierro, RX + 1.02, 0, RZ - .25); sosR.castShadow = true;
  const banderas = [0, 1].map(() => pon(new THREE.ConeGeometry(.055, .2, 12).rotateZ(Math.PI / 2), std(0xd8402a, { emissive: 0x80200f }), RX + .5, 0, RZ - .1));

  // ——— Péndulo ———
  const pend = grupo(0, PY, PZ);
  const hilo = pon(new THREE.CylinderGeometry(.014, .014, 1, 8).translate(0, -.5, 0), std(0xd9d4c4, { roughness: .6 }), 0, 0, 0, pend);
  const bob = grupo(0, 0, 0, pend);
  pon(new THREE.SphereGeometry(1, 48, 32), laton, 0, 0, 0, bob);
  pon(new THREE.TorusGeometry(1.003, .018, 8, 80).rotateX(Math.PI / 2), latonM, 0, 0, 0, bob);
  pon(torno([[0, 0], [.3, 0], [.26, .14], [.14, .18], [.14, .3], [0, .3]], 24), latonM, 0, .95, 0, bob);
  pon(new THREE.TorusGeometry(.12, .045, 10, 20), acero, 0, 1.33, 0, bob);
  pon(new THREE.ConeGeometry(.17, .42, 24).rotateX(Math.PI), latonM, 0, -1.17, 0, bob);
  const zonaB = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), invisible); pend.add(zonaB);
  const radio = m => .2 + .19 * Math.cbrt(m);

  // ——— Resorte: hélice que se estira de verdad ———
  const VUE = 14, SEG = VUE * 28, LAD = 10, RR = .23;
  const geoR = new THREE.BufferGeometry(), posR = new Float32Array((SEG + 1) * (LAD + 1) * 3), norR = new Float32Array(posR.length), idx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < LAD; j++) { const a = i * (LAD + 1) + j, b = a + LAD + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  geoR.setAttribute('position', new THREE.BufferAttribute(posR, 3)); geoR.setAttribute('normal', new THREE.BufferAttribute(norR, 3)); geoR.setIndex(idx);
  const resorte = pon(geoR, std(0xd6dce4, { metalness: 1, roughness: .2 }), RX, RY, RZ); resorte.frustumCulled = false;
  const gancho = () => { const g = grupo(RX, 0, RZ); pon(new THREE.TorusGeometry(.085, .022, 10, 24, Math.PI * 1.6), acero, 0, 0, 0, g); return g; };
  const g1 = gancho(), g2 = gancho();
  const cuelloA = pon(new THREE.CylinderGeometry(.022, .022, 1, 8), acero, RX, 0, RZ), cuelloB = cuelloA.clone(); escena.add(cuelloB);
  let largoR = 0, grosorR = 0;
  function formarResorte(largo, k) {
    const rw = .018 + .02 * Math.sqrt((k - 5) / 95); if (Math.abs(largo - largoR) < 1e-4 && rw === grosorR) return; largoR = largo; grosorR = rw;
    const h = largo - .3, w = VUE * 6.2831853, paso = h / w; let n = 0;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, a = u * w, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(RR, paso);
      const tx = -RR * s / l, ty = -paso / l, tz = RR * c / l, nx = -c, nz = -s, bx = ty * nz, by = tz * nx - tx * nz, bz = -ty * nx;
      const remate = lim(Math.min(u, 1 - u) * VUE * 1.4, .12, 1), rr = RR * remate;
      for (let j = 0; j <= LAD; j++, n += 3) { const f = j / LAD * 6.2831853, cf = Math.cos(f), sf = Math.sin(f), x = nx * cf + bx * sf, y = by * sf, z = nz * cf + bz * sf; posR[n] = rr * c + x * rw; posR[n + 1] = -.15 - h * u + y * rw; posR[n + 2] = rr * s + z * rw; norR[n] = x; norR[n + 1] = y; norR[n + 2] = z; }
    }
    geoR.attributes.position.needsUpdate = geoR.attributes.normal.needsUpdate = true; geoR.computeBoundingSphere();
  }
  // portapesas y discos ranurados de latón
  const pesa = grupo(RX, 0, RZ);
  pon(new THREE.CylinderGeometry(.028, .028, 1, 10).translate(0, -.5, 0), acero, 0, 0, 0, pesa);
  const perfilD = [[.04, 0], [.33, 0], [.35, .02], [.35, .085], [.33, .105], [.04, .105]];
  const discos = Array.from({ length: 8 }, () => pon(torno(perfilD, 48), laton, 0, 0, 0, pesa));
  const plato = pon(torno([[0, 0], [.2, 0], [.22, .03], [.2, .07], [0, .07]], 32), hierro, 0, 0, 0, pesa);
  const aguja = pon(new THREE.BoxGeometry(.5, .022, .022), std(0xd8402a, { emissive: 0x60140a }), 0, 0, 0, pesa);
  const zonaP = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.5, 10), invisible); pesa.add(zonaP);
  function formarPesa(m) {
    const n = Math.max(1, Math.ceil(m / .25 - 1e-9)), sx = m < .25 ? .6 + .4 * m / .25 : 1, alto = .26 + n * .112;
    discos.forEach((d, i) => { d.visible = i < n; d.scale.set(sx, 1, sx); d.position.y = -alto + i * .112; });
    plato.position.y = -alto - .07; pesa.children[0].scale.y = alto; aguja.position.set(.42, -alto + n * .056, 0); return { alto, medio: -alto + n * .056 };
  }

  // ——— Cronómetro analógico ———
  const cro = grupo(5.15, 1.2, 1.55); cro.rotation.set(-.2, -.42, 0, 'YXZ');
  const cara = lienzo(1024, 1024, () => { });
  pon(new THREE.CylinderGeometry(1.02, 1.02, .34, 72).rotateX(Math.PI / 2), laton, 0, 0, -.17, cro);
  pon(new THREE.TorusGeometry(.98, .085, 20, 96), laton, 0, 0, .02, cro);
  pon(new THREE.CircleGeometry(.95, 72), std(0xbdb6a4, { map: cara, roughness: .65, emissive: 0xffffff, emissiveMap: cara, emissiveIntensity: .03 }), 0, 0, .012, cro).castShadow = false;
  pon(new THREE.CylinderGeometry(.08, .1, .18, 20), laton, 0, 1.11, -.16, cro);
  const corona = pon(new THREE.CylinderGeometry(.17, .17, .16, 24), latonM, 0, 1.27, -.16, cro); pon(new THREE.TorusGeometry(.24, .04, 12, 40), laton, 0, 1.42, -.16, cro);
  for (const s of [-1, 1]) { const g = grupo(0, 0, -.16, cro); g.rotation.z = s * .66; pon(new THREE.CylinderGeometry(.06, .06, .2, 16), latonM, 0, 1.1, 0, g); }
  const mano = (largo, ancho, mat, z) => { const g = grupo(0, 0, z, cro), f = new THREE.Shape(); f.moveTo(-ancho, -largo * .22); f.lineTo(ancho, -largo * .22); f.lineTo(ancho * .2, largo); f.lineTo(-ancho * .2, largo); pon(new THREE.ShapeGeometry(f), mat, 0, 0, 0, g).castShadow = false; return g; };
  const segundero = mano(.8, .028, std(0xc42a16, { emissive: 0x500a02 }), .06), minutero = mano(.2, .022, negro, .045); minutero.position.y = .32;
  pon(new THREE.CylinderGeometry(.065, .065, .05, 24).rotateX(Math.PI / 2), laton, 0, 0, .08, cro);
  pon(new THREE.CircleGeometry(.95, 72), vidrio(0xffffff, .015), 0, 0, .13, cro).castShadow = false;
  pon(caja(1.5, .2, .8, .06), hierro, 5.15, .1, 1.4); barra(V(5.15, .15, 1.2), V(5.22, .8, 1.15), .06, acero);
  let textoCro = '';
  function pintarCro(tiempo, cuenta, T) {
    const clave = `${tiempo.toFixed(1)}|${cuenta}|${T}`; if (clave === textoCro) return; textoCro = clave;
    const { g } = cara.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f4eedd'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = g.fillStyle = '#1b160e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 300; i++) { const a = i / 300 * 6.28318, l = i % 25 === 0 ? 54 : i % 5 === 0 ? 38 : 20; g.lineWidth = i % 25 === 0 ? 9 : 3; g.beginPath(); g.moveTo(Math.sin(a) * 490, -Math.cos(a) * 490); g.lineTo(Math.sin(a) * (490 - l), -Math.cos(a) * (490 - l)); g.stroke(); }
    g.font = '700 76px Figtree,sans-serif'; for (let s = 5; s <= 60; s += 5) { const a = s / 60 * 6.28318; g.fillText(s, Math.sin(a) * 375, -Math.cos(a) * 375); }
    g.lineWidth = 4; g.beginPath(); g.arc(0, -172, 118, 0, 7); g.stroke(); g.font = '600 34px Figtree,sans-serif'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28318; g.fillRect(Math.sin(a) * 108 - 3, -172 - Math.cos(a) * 108 - 3, 6, 6); } g.fillText('min', 0, -130);
    g.fillStyle = '#17120a'; g.beginPath(); g.roundRect(-215, 100, 430, 120, 18); g.fill(); g.fillStyle = '#9dffc0'; g.font = '700 82px ui-monospace,monospace'; g.fillText(fmt(tiempo, 1) + ' s', 0, 163);
    g.fillStyle = '#7a2a14'; g.font = '700 50px Figtree,sans-serif'; g.fillText(cuenta !== null ? `oscilación ${cuenta} de 10` : T !== null ? `T = ${fmt(T, 3)} s` : 'CRONÓMETRO', 0, 268);
    cara.needsUpdate = true;
  }

  // ——— Cartel del planeta ———
  const cartel = lienzo(640, 400, () => { }), cg = grupo(-4.75, .72, 1.5); cg.rotation.set(-.2, .42, 0, 'YXZ');
  pon(caja(1.92, 1.24, .1, .04), hierro, 0, 0, -.06, cg); pon(new THREE.PlaneGeometry(1.8, 1.125), std(0xffffff, { map: cartel, roughness: .6, emissive: 0xffffff, emissiveMap: cartel, emissiveIntensity: .12 }), 0, 0, .012, cg).castShadow = false;
  const globo = pon(new THREE.SphereGeometry(.34, 40, 28), std(0xffffff, { roughness: .7 }), -3.35, .62, 2.2); pon(torno([[0, 0], [.28, 0], [.3, .06], [.06, .12], [.05, .28], [0, .3]], 24), laton, -3.35, 0, 2.2);
  const texP = {};
  const texturaPlaneta = n => texP[n] ??= lienzo(512, 256, (g, w, h) => {
    let a = n.length * 7919; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    g.fillStyle = PLANETAS[n][1]; g.fillRect(0, 0, w, h);
    if (n === 'jupiter') { for (let y = 0; y < h; y += 8) { g.fillStyle = ['#e8d3ac', '#a9714a', '#d9b485', '#8a5a40'][Math.floor(r() * 4)]; g.fillRect(0, y + Math.sin(y) * 3, w, 6 + r() * 10); } g.fillStyle = '#b34a2c'; g.beginPath(); g.ellipse(320, 170, 34, 18, 0, 0, 7); g.fill(); return; }
    for (let i = 0; i < 90; i++) { g.fillStyle = n === 'tierra' ? (i % 4 ? 'rgba(70,140,70,.85)' : 'rgba(255,255,255,.55)') : n === 'luna' ? 'rgba(60,60,60,.35)' : 'rgba(90,30,15,.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 5 + r() * (n === 'tierra' ? 36 : 18), 4 + r() * (n === 'tierra' ? 18 : 16), r() * 3, 0, 7); g.fill(); }
    if (n !== 'luna') { g.fillStyle = '#eef4f8'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); }
  });
  function pintarCartel() {
    const { g } = cartel.userData, [n, c] = PLANETAS[val.planeta]; g.fillStyle = '#f1ebdb'; g.fillRect(0, 0, 640, 400); g.fillStyle = c; g.fillRect(0, 0, 640, 26); g.textAlign = 'center'; g.fillStyle = '#1d1b17';
    g.font = '800 96px Figtree,sans-serif'; g.fillText(n, 320, 135); g.font = '700 82px Figtree,sans-serif'; g.fillText(`g = ${fmt(P.G[val.planeta], 2)}`, 320, 255); g.font = '600 60px Figtree,sans-serif'; g.fillText('m/s²', 320, 340); cartel.needsUpdate = true;
    globo.material.map = texturaPlaneta(val.planeta); globo.material.needsUpdate = true;
  }

  // ——— Estela ———
  const NE = 90, estelaP = new Float32Array(NE * 3), estelaA = new Float32Array(NE), geoE = new THREE.BufferGeometry(); geoE.setAttribute('position', new THREE.BufferAttribute(estelaP, 3)); geoE.setAttribute('a', new THREE.BufferAttribute(estelaA, 1));
  const uE = { s: { value: 1 }, k: { value: 1 } };
  const estela = new THREE.Points(geoE, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uE, vertexShader: 'attribute float a;uniform float s,k;varying float v;void main(){v=a;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=s*k*(.35+.65*a)*520./-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(2.2,.9,.12,v*v*.6*smoothstep(.5,.15,d));}' })); estela.frustumCulled = false; estela.renderOrder = 2; escena.add(estela);
  let hist = 0;
  const limpiarEstela = () => { estelaA.fill(0); geoE.attributes.a.needsUpdate = true; };
  const mot = polvo(200, [14, 9, 7], 0xffe6b8, .022, .45); escena.add(mot);

  // ——— Estado y simulación ———
  const val = { sistema: 'pendulo', L: 1, m: .5, k: 20, A: 20, planeta: 'tierra', roce: 0 };
  const amp = { pendulo: 20, resorte: 10 };
  const par = () => ({ sistema: val.sistema, L: val.L, m: val.m, k: val.k, g: P.G[val.planeta], roce: val.roce });
  const x0 = () => val.sistema === 'resorte' ? val.A / 100 : val.A * RAD;
  const e = { x: x0(), v: 0 };
  let T = null, medidas = 0, med = null, reloj = 0, rapido = 1, sosteniendo = false, traza = [], t = 0, tTraza = 0, eqVis = 0, avisado = false, E0 = 0, t0 = null;
  const Tteo = () => P.periodoFormula(par());
  const estiramiento = () => val.m * P.G[val.planeta] / val.k;
  const largoEq = () => 1.3 + 1.7 * Math.tanh(estiramiento() * S / 1.7);
  const largo = () => Math.max(.5, eqVis + (val.sistema === 'resorte' ? e.x * S : 0));

  const camaras = { inicio: {}, cerca: {}, cronometro: { pos: [3.9, 2.6, 6.2], mira: [5.1, 1.25, 1.4], fov: 38 } };
  function vistas() {
    const res = val.sistema === 'resorte';
    Object.assign(camaras.inicio, res ? { pos: [3.6, 5, 11], mira: [2.95, 3.8, 0], fov: 40, ampMax: 1.4 } : { pos: [.9, 4.8, 12.6], mira: [.35, 3.9, 0], fov: 40, ampMax: 1.7 });
    const y = res ? RY - largoEq() - .5 : PY - val.L * S;
    Object.assign(camaras.cerca, res ? { pos: [RX + 1.4, y + 1, 6], mira: [RX + .2, y + .35, RZ], fov: 40 } : { pos: [1.2, y + 1.2, 6.4], mira: [0, y + .2, PZ], fov: 40 });
  }

  function soltar(silencio) { e.x = x0(); e.v = 0; med = null; rapido = 1; sosteniendo = false; reloj = 0; traza = []; limpiarEstela(); if (!silencio) audio.efecto('clic'); }
  function reiniciar() { T = null; soltar(true); vistas(); }
  function medirAhora() {
    soltar(true); med = P.medidor(10); T = null; rapido = lim(Tteo() * 10.75 / 11, 1, 6); E0 = P.energia(e, par()).E; audio.efecto('clic');
    if (rapido > 1.3) avisar(`Cámara rápida ×${fmt(rapido, 1)}: el cronómetro marca el tiempo real del experimento.`, 4);
  }

  const poner = (k, v) => {
    if (k === 'soltar') { soltar(); return true; }
    if (k === 'cronometro') { medirAhora(); return true; }
    if (k === 'sistema') {
      if (v === val.sistema || !(v === 'pendulo' || v === 'resorte')) return; amp[val.sistema] = val.A; val.sistema = v; val.A = amp[v]; eqVis = v === 'resorte' ? largoEq() : val.L * S; reiniciar(); esc.ir(camaras.inicio); audio.efecto('toque');
      if (v === 'resorte' && !avisado) { avisado = true; avisar('En reposo el peso ya estira el resorte. Cuando ese estiramiento es muy grande, se dibuja acortado.', 6); }
      return true;
    }
    if (k === 'planeta') { if (!P.G[v]) return; val.planeta = v; pintarCartel(); reiniciar(); audio.efecto('enlace'); return true; }
    const lims = { L: [.2, 2], m: [.1, 2], k: [5, 100], A: val.sistema === 'resorte' ? [1, 20] : [5, 80], roce: [0, 1] }[k]; if (!lims) return;
    val[k] = lim(+v, ...lims); if (k === 'A') amp[val.sistema] = val.A; reiniciar();
  };

  // ——— Colocar las piezas según el estado ———
  function colocar() {
    const res = val.sistema === 'resorte';
    // péndulo: en reposo cuando se estudia el resorte
    const th = res ? 0 : e.x, lp = val.L * S, r = radio(val.m);
    pend.rotation.z = th; hilo.scale.set(1, lp - r * 1.3, 1); bob.position.y = -lp; bob.scale.setScalar(r); zonaB.position.y = -lp; zonaB.scale.setScalar(Math.max(.5, r * 1.6));
    cursorL.position.set(-2.25, PY - lp, -.78);
    marcaA.forEach((g, i) => { g.visible = !res; g.rotation.z = (i ? 1 : -1) * val.A * RAD; });
    // resorte
    const ls = largo(); formarResorte(ls, val.k);
    const abajo = RY - ls, info = formarPesa(val.m);
    g1.position.y = RY - .04; g2.position.y = abajo + .02; g2.rotation.z = Math.PI;
    cuelloA.scale.y = .1; cuelloA.position.y = RY - .1; cuelloB.scale.y = .1; cuelloB.position.y = abajo + .1;
    pesa.position.y = abajo - .06;
    const yEq = RY - eqVis - .06 + info.medio; reglaR.position.set(RX + 1.02, yEq, RZ - .12);
    banderas.forEach((b, i) => { b.visible = res; b.position.set(RX + .6, yEq + (i ? 1 : -1) * val.A / 100 * S, RZ - .08); });
    return info;
  }
  const posMasa = () => val.sistema === 'resorte' ? V(RX, RY - largo() - .35, RZ) : V(Math.sin(e.x) * val.L * S, PY - Math.cos(e.x) * val.L * S, PZ);

  eqVis = val.L * S; vistas(); pintarCartel(); colocar(); pintarCro(0, null, null);

  // ——— Arrastre ———
  const plan = new THREE.Plane(), hit = V(); let agarre = 0;
  const cual = ray => {
    const h = ray.intersectObjects([val.sistema === 'resorte' ? zonaP : zonaB, cro.children[2]], false)[0];
    return h ? (h.object === cro.children[2] ? 'cronometro' : 'masa') : ray.intersectObjects([tr], false)[0] ? 'eje' : undefined;
  };

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'masa', n: 'Masa que oscila', p: () => { const p = posMasa(); return [p.x - .55, p.y, p.z]; }, cam: 'cerca' },
      { id: 'eje', get n() { return val.sistema === 'resorte' ? 'Punto de apoyo' : 'Eje y transportador'; }, p: () => val.sistema === 'resorte' ? [RX - .4, RY + .2, RZ] : [-.8, PY + .2, PZ], cam: 'inicio' },
      { id: 'cronometro', n: 'Cronómetro', p: [5.15, 2.85, 1.4], cam: 'cronometro' }],
    get controles() {
      const res = val.sistema === 'resorte';
      return [{ id: 'sistema', t: 'o', n: 'Sistema', op: [['pendulo', 'Péndulo'], ['resorte', 'Resorte']] },
        res ? { id: 'k', t: 'r', n: 'Constante del resorte k', min: 5, max: 100, paso: 1, u: 'N/m', d: 0 } : { id: 'L', t: 'r', n: 'Longitud L', min: .2, max: 2, paso: .05, u: 'm', d: 2 },
        { id: 'm', t: 'r', n: 'Masa', min: .1, max: 2, paso: .05, u: 'kg', d: 2 },
        res ? { id: 'A', t: 'r', n: 'Amplitud', min: 1, max: 20, paso: .5, u: 'cm', d: 1 } : { id: 'A', t: 'r', n: 'Amplitud inicial', min: 5, max: 80, paso: 1, u: '°', d: 0 },
        { id: 'planeta', t: 'o', n: 'Gravedad de', op: Object.entries(PLANETAS).map(([k, v]) => [k, v[0]]) },
        { id: 'roce', t: 'r', n: 'Roce del aire', min: 0, max: 1, paso: .02, u: '', d: 2 },
        { id: 'soltar', t: 'b', n: 'Soltar', pri: true }, { id: 'cronometro', t: 'b', n: 'Medir 10 oscilaciones' }];
    },
    poner,
    estado() { const en = P.energia(e, par()), tt = Tteo(); return { ...val, g: P.G[val.planeta], T, Tteo: tt, errorT: T === null ? null : Math.abs(T - tt) / tt * 100, medidas, ...en, midiendo: !!med }; },
    lecturas() {
      const en = P.energia(e, par()), tt = Tteo();
      return [[val.sistema === 'resorte' ? 'Fórmula 2π√(m/k)' : 'Fórmula 2π√(L/g)', fmt(tt, 3) + ' s'], ['Periodo medido', med ? `midiendo… ${Math.max(0, med.vueltas)}/10` : T === null ? 'sin medir' : fmt(T, 3) + ' s'],
        ['Diferencia', T === null ? '—' : fmt(Math.abs(T - tt) / tt * 100, 2) + ' %'], ['Energía cinética', fmt(en.Ec, 3) + ' J'], ['Energía potencial', fmt(en.Ep, 3) + ' J'], ['Energía total', fmt(en.E, 3) + ' J']];
    },
    grafica: {
      titulo: 'Posición en el tiempo y energía', leyenda: [['posición', '#ffd45e'], ['cinética', '#7de8ff'], ['potencial', '#c79bff'], ['total', '#ffffff']],
      dibujar(g, w, h) {
        const res = val.sistema === 'resorte', ancho = w - 92, medio = h / 2, max = res ? val.A / 100 : val.A * RAD, DUR = lim(Tteo() * 3.2, 3, 24);
        g.font = '10px Figtree,sans-serif'; g.textAlign = 'left'; g.strokeStyle = 'rgba(160,190,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, medio); g.lineTo(ancho, medio); g.stroke();
        g.fillStyle = 'rgba(210,225,255,.75)'; g.fillText(`+${fmt(val.A, 0)}${res ? ' cm' : '°'}`, 4, 10); g.fillText(`${fmt(DUR, 0)} s`, ancho - 24, h - 3);
        g.strokeStyle = '#ffd45e'; g.lineWidth = 2; g.beginPath(); for (const [ti, x] of traza) { const px = ancho - (reloj - ti) / DUR * (ancho - 4); if (px >= 4) g.lineTo(px, medio - x / max * (medio - 10)); } g.stroke();
        const en = P.energia(e, par()), tope = P.energia({ x: x0(), v: 0 }, par()).E || 1;
        [[en.Ec, '#7de8ff', 'Ec'], [en.Ep, '#c79bff', 'Ep'], [en.E, '#ffffff', 'E']].forEach(([v, c, n], i) => { const x = ancho + 14 + i * 26, a = lim(v / tope, 0, 1) * (h - 20); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, 4, 18, h - 20); g.fillStyle = c; g.fillRect(x, h - 16 - a, 18, a); g.fillStyle = '#dfe8ff'; g.textAlign = 'center'; g.fillText(n, x + 9, h - 4); });
        g.textAlign = 'left';
      }
    },
    presionar(ray) {
      if (cual(ray) !== 'masa') return false; sosteniendo = true; med = null; T = null; rapido = 1; limpiarEstela(); const p = posMasa();
      plan.set(V(0, 0, 1), -p.z); agarre = ray.ray.intersectPlane(plan, hit) ? p.y - hit.y : 0; audio.efecto('toque'); return true;
    },
    mover(ray) {
      if (!sosteniendo || !ray.ray.intersectPlane(plan, hit)) return;
      if (val.sistema === 'resorte') { const x = lim((RY - .35 - (hit.y + agarre) - eqVis) / S, -.2, .2); val.A = amp.resorte = lim(Math.round(Math.abs(x) * 200) / 2, 1, 20); e.x = lim(x, -val.A / 100, val.A / 100); }
      else { const a = lim(Math.atan2(hit.x, PY - hit.y), -80 * RAD, 80 * RAD); val.A = amp.pendulo = lim(Math.round(Math.abs(a) / RAD), 5, 80); e.x = a < 0 ? -val.A * RAD : val.A * RAD; }
      e.v = 0; refrescar();
    },
    soltar() { if (!sosteniendo) return; sosteniendo = false; reloj = 0; traza = []; audio.efecto('clic'); refrescar(); },
    sobre: ray => !!cual(ray),
    tocar(ray) { const c = cual(ray); if (c === 'cronometro') { medirAhora(); refrescar(); } return c; },
    tick(dt, tt) {
      mot.userData.u.t.value = tt; t = tt; t0 ??= tt;
      const p = par(), meta = val.sistema === 'resorte' ? largoEq() : val.L * S; eqVis = mez(eqVis, meta, 1 - Math.exp(-dt * 8));
      if (!sosteniendo) {
        const total = dt * rapido, n = Math.max(1, Math.ceil(total / P.DT)), h = total / n;
        for (let i = 0; i < n; i++) {
          const xa = e.x; P.paso(e, h, p); const antes = reloj; reloj += h;
          if (xa * e.x < 0 && Math.abs(e.v) * (val.sistema === 'resorte' ? 1 : val.L) > .06) audio.tono?.(e.v > 0 ? 880 : 740, { d: .035, v: .025 });
          if (med) {
            const v0 = med.vueltas, res = med.ver(antes, xa, reloj, e.x);
            if (res !== null) { T = res; medidas++; reloj = med.t; med = null; rapido = 1; audio.efecto('logro'); avisar(`10 oscilaciones: T = ${fmt(T, 3)} s. La fórmula da ${fmt(Tteo(), 3)} s.`, 6); refrescar(); break; }
            if (med.vueltas !== v0 && med.vueltas >= 0) audio.efecto('toque');
          }
        }
        if (med && (P.energia(e, p).E < E0 * .002 || reloj > Tteo() * 30)) { med = null; rapido = 1; avisar('El roce detuvo la oscilación antes de completar 10. Baja el roce y vuelve a medir.', 5); audio.efecto('error'); refrescar(); }
        if ((tTraza += dt * rapido) >= .03) { tTraza = 0; traza.push([reloj, e.x]); if (traza.length > 900) traza.shift(); }
      }
      const info = colocar();
      // estela
      const q = posMasa(); if (val.sistema === 'resorte') q.set(RX - .42, pesa.position.y + info.medio, RZ);
      estelaP.copyWithin(3, 0, (NE - 1) * 3); estelaA.copyWithin(1, 0, NE - 1); estelaP[0] = q.x; estelaP[1] = q.y; estelaP[2] = q.z - .05; estelaA[0] = sosteniendo ? 0 : 1; for (let i = 1; i < NE; i++) estelaA[i] *= .975;
      geoE.attributes.position.needsUpdate = geoE.attributes.a.needsUpdate = true; uE.s.value = val.sistema === 'resorte' ? .07 : radio(val.m) * .75; uE.k.value = esc.r.getPixelRatio() * esc.h / 720;
      // cronómetro
      const marca = med ? (med.vueltas < 0 ? 0 : reloj - med.t0) : T !== null ? T * 10 : 0;
      segundero.rotation.z = -marca / 60 * 6.28318; minutero.rotation.z = -marca / 720 * 6.28318; corona.position.y = 1.27 - (med && reloj < .25 ? .05 : 0);
      pintarCro(marca, med ? Math.max(0, med.vueltas) : null, T);
    },
    destruir() { Object.values(texP).forEach(x => x.dispose()); }
  };
}
