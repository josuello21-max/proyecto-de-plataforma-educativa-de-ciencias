// Plano inclinado de laboratorio: un bloque, tres superficies (hielo, madera y goma) y las fuerzas a escala.
// La física sale de js/modelos/rampa.js.
import { azar, lim, mez, fmt, lienzo, matriz, detallar, instancias, ruido, flecha, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as M from '../modelos/rampa.js';

const PI = Math.PI, RAD = PI / 180, ESC = 3.1, XB = 3.9, YB = .62;   // unidades por metro y eje de giro de la rampa
const LARGO = 6.6, ANCHO = 2.1, DMETA = .42;                          // largo, ancho y distancia del tope al eje
const NOMBRE = { hielo: 'hielo', madera: 'madera', goma: 'goma' };
const COL = { peso: '#ffcf3f', normal: '#53b7ff', friccion: '#ff6a4d', neta: '#63f09a' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L: solL, pared } = laboratorio(esc, escena); pared.material.color.setRGB(.11, .17, .22); solL.intensity = 2.5; esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .14; esc.bloom.threshold = 1.4; escena.environmentIntensity = .8;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(31);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const pint = color => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: .8, clearcoatRoughness: .2, metalness: .15 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  function caja(w, h, d, r = .03) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2, q = Math.min(r, w / 2 - .001, h / 2 - .001);
    s.moveTo(x + q, y); s.lineTo(x + w - q, y); s.quadraticCurveTo(x + w, y, x + w, y + q); s.lineTo(x + w, y + h - q); s.quadraticCurveTo(x + w, y + h, x + w - q, y + h); s.lineTo(x + q, y + h); s.quadraticCurveTo(x, y + h, x, y + h - q); s.lineTo(x, y + q); s.quadraticCurveTo(x, y, x + q, y);
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * q, bevelEnabled: true, bevelSize: 0, bevelThickness: q, bevelSegments: 2 }).translate(0, 0, -(d - 2 * q) / 2);
  }
  const barra = (a, b, r, mat, padre) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 16), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const placa = (w, h, ancho, pintar, padre, emi = .12) => { const t = lienzo(w, h, pintar); const m = pon(new THREE.PlaneGeometry(ancho, ancho * h / w), std(0xffffff, { map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emi }), 0, 0, 0, padre); m.castShadow = false; m.userData.t = t; return m; };
  const etiqueta = (alto = .3, ancho = 512) => { const t = lienzo(ancho, 128, () => { }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 8; s.alto = a => s.scale.set(a * ancho / 128, a, 1); s.alto(alto); escena.add(s); let prev;
    s.escribe = (txt, color = '#fff') => { if (prev === txt + color) return; prev = txt + color; const { g } = t.userData; g.clearRect(0, 0, ancho, 128); g.font = '800 66px Figtree,sans-serif'; const w = Math.min(ancho - 4, g.measureText(txt).width + 56); g.fillStyle = 'rgba(10,16,26,.84)'; g.beginPath(); g.roundRect((ancho - w) / 2, 16, w, 96, 48); g.fill(); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, ancho / 2, 67, ancho - 30); t.needsUpdate = true; }; return s; };

  // ——— Materiales comunes ———
  const acero = std(0xd5dbe2, { metalness: 1, roughness: .22 }), hierro = std(0x262c33, { metalness: .65, roughness: .44 }), laton = std(0xd8ac55, { metalness: 1, roughness: .26 }), negroG = std(0x17181a, { roughness: .8 });
  const alu = detallar(std(0xbfc6ce, { metalness: .9, roughness: .34 }), { escala: 3, estirar: [.25, 14, 14], color2: 0x828b96, contraste: 1 });
  const nogal = detallar(std(0x6a3f1f, { roughness: .45 }), { escala: 2, estirar: [1, 5, 3], color2: 0x3c220f, contraste: 1.3 });

  // ——— Superficies ———
  const texturas = {
    hielo: lienzo(1024, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#bfe4f4'); gr.addColorStop(.5, '#8cc4e4'); gr.addColorStop(1, '#c9ecf8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = azar(4); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 8 + r() * 55, m = g.createRadialGradient(x, y, 0, x, y, s); m.addColorStop(0, `rgba(255,255,255,${.1 + r() * .28})`); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(x - s, y - s, s * 2, s * 2); }
      g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h, a = r() * 7; g.strokeStyle = `rgba(255,255,255,${.5 + r() * .4})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * (8 + r() * 26); y += Math.sin(a) * (8 + r() * 20); g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); } }),
    madera: lienzo(1024, 256, (g, w, h) => {
      const r = azar(8), tablas = 3; for (let t = 0; t < tablas; t++) {
        const y0 = t * h / tablas; g.fillStyle = ['#c58b4c', '#b87c3e', '#cd9657'][t]; g.fillRect(0, y0, w, h / tablas);
        for (let i = 0; i < 34; i++) { const y = y0 + r() * h / tablas, f = r() * 7, a = 1 + r() * 4; g.strokeStyle = `rgba(${90 + r() * 30},${45 + r() * 20},12,${.2 + r() * .45})`; g.lineWidth = .8 + r() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / (110 + f * 20) + f) * a); g.stroke(); }
        const kx = r() * w, ky = y0 + h / tablas * (.3 + r() * .4); for (let k = 5; k > 0; k--) { g.strokeStyle = 'rgba(70,34,8,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, k * 7, k * 2.4, 0, 0, 7); g.stroke(); }
        g.fillStyle = '#4a280e'; g.fillRect(0, y0, w, 2.5);
      } }),
    goma: lienzo(1024, 256, (g, w, h) => {
      g.fillStyle = '#33363b'; g.fillRect(0, 0, w, h); const r = azar(12); for (let i = 0; i < 5000; i++) { const v = 35 + r() * 45 | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(r() * w, r() * h, 2, 2); }
      for (let y = 20; y < h; y += 43) for (let x = (y / 43 | 0) % 2 * 26 + 14; x < w; x += 52) { const m = g.createRadialGradient(x - 4, y - 4, 1, x, y, 16); m.addColorStop(0, '#9aa0a8'); m.addColorStop(.7, '#585d64'); m.addColorStop(1, '#101214'); g.fillStyle = m; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); } })
  };
  const relieves = {
    madera: texturas.madera,
    goma: texturas.goma,
    hielo: texturas.hielo
  };
  const superficies = {
    hielo: new THREE.MeshPhysicalMaterial({ map: texturas.hielo, roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, emissive: 0x4f9fd0, emissiveIntensity: .16, envMapIntensity: 1.7, bumpMap: relieves.hielo, bumpScale: .6 }),
    madera: new THREE.MeshPhysicalMaterial({ map: texturas.madera, roughness: .46, clearcoat: .25, clearcoatRoughness: .3, bumpMap: relieves.madera, bumpScale: 1.2 }),
    goma: new THREE.MeshPhysicalMaterial({ map: texturas.goma, roughness: .82, bumpMap: relieves.goma, bumpScale: 7, envMapIntensity: .6 })
  };
  const cantos = { hielo: new THREE.MeshPhysicalMaterial({ color: 0x8fcdee, roughness: .1, clearcoat: 1, transparent: true, opacity: .82, emissive: 0x2a78a8, emissiveIntensity: .25 }), madera: nogal, goma: std(0x18191b, { roughness: .9 }) };

  // ——— Rampa (gira alrededor del extremo bajo) ———
  const rampa = grupo(XB, YB, .0);
  // viga de aluminio con rieles laterales
  pon(caja(LARGO + .1, .16, ANCHO + .18, .03), alu, -LARGO / 2, -.2, 0, rampa);
  for (const z of [-1, 1]) { pon(caja(LARGO + .1, .2, .07, .015), hierro, -LARGO / 2, -.07, z * (ANCHO / 2 + .055), rampa); for (let i = 0; i <= 8; i++) pon(new THREE.CylinderGeometry(.024, .024, .02, 12).rotateX(PI / 2), acero, -LARGO + .15 + i * (LARGO - .3) / 8, -.07, z * (ANCHO / 2 + .095), rampa); }
  const losa = pon(caja(LARGO, .12, ANCHO, .012), nogal, -LARGO / 2, -.07, 0, rampa);
  const cara = pon(new THREE.PlaneGeometry(LARGO - .02, ANCHO - .02), superficies.madera, -LARGO / 2, .002, 0, rampa); cara.rotation.x = -PI / 2; cara.castShadow = false;
  // trozos de escarcha sobre el hielo
  const escarcha = instancias(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshPhysicalMaterial({ color: 0xeaf8ff, roughness: .15, clearcoat: 1, transparent: true, opacity: .85, emissive: 0x6fb8e0, emissiveIntensity: .25, flatShading: true }), 240, (i, m) => { const borde = i % 2 ? 1 : -1, s = .015 + R() * R() * .06; return matriz(-R() * LARGO, -.02 + R() * .03 - (i % 5 === 0 ? .09 : 0), borde * (ANCHO / 2 - .02 + R() * .05), R() * 6, R() * 6, R() * 6, s, s * .7, s); }); rampa.add(escarcha);
  // regla graduada en metros a lo largo del canto
  const reglaM = placa(2048, 64, LARGO - DMETA, (g, w, h) => { const largo = (LARGO - DMETA) / ESC; g.fillStyle = '#efe4c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#20170a'; g.font = '700 30px Figtree,sans-serif'; g.textAlign = 'center'; for (let cm = 0; cm <= largo * 100; cm += 5) { const x = w - cm / 100 / largo * w; g.fillRect(x - 1.5, 0, 3, cm % 50 === 0 ? 30 : cm % 10 === 0 ? 22 : 13); if (cm % 50 === 0) g.fillText(cm === 0 ? 'meta' : `${fmt(cm / 100, 1)} m`, lim(x, 40, w - 50), 56); } }, rampa);
  reglaM.position.set(-(LARGO + DMETA) / 2, -.2, ANCHO / 2 + .097);
  const chapa = placa(512, 128, .9, () => { }, rampa, .2); chapa.position.set(-LARGO + .75, -.07, ANCHO / 2 + .11); chapa.scale.setScalar(.95);
  const pintarChapa = () => { const t = chapa.userData.t, g = t.userData.g; g.fillStyle = { hielo: '#bfe8fb', madera: '#e9c58d', goma: '#2b2d31' }[val.material]; g.fillRect(0, 0, 512, 128); g.fillStyle = val.material === 'goma' ? '#fff' : '#1a2430'; g.font = '800 84px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NOMBRE[val.material].toUpperCase(), 256, 68); t.needsUpdate = true; };
  // tope de la meta con muelle y bandera a cuadros
  pon(caja(.12, .5, ANCHO + .1, .025), hierro, -DMETA + .36, .2, 0, rampa); pon(caja(.06, .34, ANCHO - .3, .02), negroG, -DMETA + .27, .22, 0, rampa);
  const cuadros = lienzo(64, 256, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f1e8'; g.fillRect(i * 16, j * 16, 16, 16); } });
  const linea = pon(new THREE.PlaneGeometry(.16, ANCHO - .05), std(0xffffff, { map: cuadros, roughness: .5 }), -DMETA + .1, .005, 0, rampa); linea.rotation.x = -PI / 2; linea.castShadow = false;

  // ——— Fotoceldas en la salida y en la meta ———
  const xSalidaFrente = -DMETA - M.RECORRIDO * ESC;    // cara delantera del bloque al salir (coordenada local)
  const leds = [];
  function fotocelda(x) {
    const g = grupo(x, 0, 0, rampa); for (const z of [-1, 1]) { pon(caja(.11, .62, .09, .02), hierro, 0, .16, z * (ANCHO / 2 + .15), g); pon(caja(.15, .13, .13, .02), pint(0x20262e), 0, .44, z * (ANCHO / 2 + .15), g); }
    const led = pon(new THREE.SphereGeometry(.035, 12, 8), std(0x401008, { emissive: 0xff3a20, emissiveIntensity: .4 }), 0, .54, ANCHO / 2 + .16, g); leds.push(led);
    const rayo = pon(new THREE.CylinderGeometry(.006, .006, ANCHO + .2, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .4, .2), transparent: true, opacity: .75, depthWrite: false }), 0, .44, 0, g); rayo.castShadow = rayo.receiveShadow = false; return { g, rayo };
  }
  const fSal = fotocelda(xSalidaFrente + .03), fMeta = fotocelda(-DMETA);

  // ——— Base, bisagra, transportador y gato que levanta la rampa ———
  for (const z of [-1, 1]) { pon(caja(.5, YB - .06, .12, .03), hierro, XB + .12, (YB - .06) / 2, z * (ANCHO / 2 + .2)); }
  barra(V(XB, YB - .12, -ANCHO / 2 - .3), V(XB, YB - .12, ANCHO / 2 + .3), .075, acero);
  for (const z of [-1, 1]) pon(new THREE.CylinderGeometry(.13, .13, .07, 24).rotateX(PI / 2), laton, XB, YB - .12, z * (ANCHO / 2 + .31));
  pon(caja(1.2, .1, ANCHO + .7, .03), hierro, XB + .1, .05, 0);
  // riel y carro deslizante del gato
  for (const z of [-.5, .5]) pon(caja(4.6, .07, .1, .015), acero, XB - 2.9, .05, z);
  for (const x of [XB - 5.2, XB - .6]) pon(caja(.16, .13, 1.3, .03), hierro, x, .07, 0);
  const carro = grupo(); pon(caja(.5, .14, 1.2, .04), pint(0x2d6f74), 0, .17, 0, carro);
  const camisa = pon(new THREE.CylinderGeometry(.1, .1, 1, 18), pint(0x2d6f74), 0, 0, 0, carro), vastago = pon(new THREE.CylinderGeometry(.058, .058, 1, 16), acero, 0, 0, 0, carro), rotula = pon(new THREE.CylinderGeometry(.09, .09, .6, 20).rotateX(PI / 2), laton, 0, 0, 0, carro);
  const volante = grupo(0, .3, .66, carro); pon(new THREE.TorusGeometry(.16, .028, 10, 30), pint(0xc23b2a), 0, 0, 0, volante); for (let i = 0; i < 3; i++) { const b = pon(new THREE.BoxGeometry(.3, .025, .025), acero, 0, 0, 0, volante); b.rotation.z = i * PI / 3; }
  // transportador graduado con aguja
  const RT = 2.35, transp = placa(1024, 1024, RT * 2.24, () => { }, escena, .28);
  { const t = transp.userData.t, g = t.userData.g, c = 512, k = 512 / (RT * 1.12); g.clearRect(0, 0, 1024, 1024); g.translate(c, c);
    const p = (a, r) => [-Math.cos(a * RAD) * r * k, -Math.sin(a * RAD) * r * k];
    g.fillStyle = 'rgba(232,244,250,.17)'; g.beginPath(); g.moveTo(...p(0, RT)); for (let a = 0; a <= 60; a += 2) g.lineTo(...p(a, RT)); for (let a = 60; a >= 0; a -= 2) g.lineTo(...p(a, RT - .52)); g.fill();
    g.strokeStyle = g.fillStyle = '#f2f7fa'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px Figtree,sans-serif';
    for (let a = 0; a <= 60; a++) { g.lineWidth = a % 5 ? 2 : 4; g.beginPath(); g.moveTo(...p(a, RT)); g.lineTo(...p(a, RT - (a % 10 === 0 ? .17 : a % 5 === 0 ? .12 : .07))); g.stroke(); if (a % 10 === 0) g.fillText(`${a}°`, ...p(a === 0 ? 1.8 : a, RT - .34)); }
    g.setTransform(1, 0, 0, 1, 0, 0); t.needsUpdate = true; }
  transp.material = new THREE.MeshBasicMaterial({ map: transp.userData.t, transparent: true, depthWrite: false }); transp.position.set(XB, YB - .12, ANCHO / 2 + .42); transp.receiveShadow = false;
  const aguja = grupo(XB, YB - .12, ANCHO / 2 + .43); const ag = pon(new THREE.BoxGeometry(RT - .1, .022, .01), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .55, .2) }), -(RT - .1) / 2, 0, 0, aguja); ag.castShadow = false;
  const eAng = etiqueta(.34, 320);

  // ——— Bloque ———
  const madB = detallar(std(0xb9834a, { roughness: .52 }), { escala: 3, estirar: [.6, 5, 4], color2: 0x80512a, contraste: 1.2, relieve: .004 });
  const bloque = grupo(0, 0, 0, rampa), cuerpoB = grupo(0, 0, 0, bloque);
  pon(caja(.94, .94, .94, .035), madB, 0, .5, 0, cuerpoB);
  for (const x of [-.445, .445]) for (const z of [-.445, .445]) pon(caja(.12, 1, .12, .022), laton, x, .5, z, cuerpoB);
  for (const y of [.06, .94]) { for (const z of [-.455, .455]) pon(caja(.8, .11, .07, .018), hierro, 0, y, z, cuerpoB); for (const x of [-.455, .455]) pon(caja(.07, .11, .8, .018), hierro, x, y, 0, cuerpoB); }
  for (const x of [-.445, .445]) for (const y of [.06, .94]) pon(new THREE.SphereGeometry(.035, 12, 8), acero, x, y, .51, cuerpoB);
  const argolla = pon(new THREE.TorusGeometry(.11, .022, 10, 28), acero, -.52, .52, 0, cuerpoB); argolla.rotation.y = PI / 2.4;
  const rotM = placa(256, 128, .58, () => { }, cuerpoB, .1); rotM.position.set(0, .5, .478);
  const pintarMasa = () => { const t = rotM.userData.t, g = t.userData.g; g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#3a2a14'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116); g.fillStyle = '#241806'; g.font = '800 66px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${fmt(val.masa, 1)} kg`, 128, 68, 220); t.needsUpdate = true; };
  const lado = m => mez(.72, 1.2, (Math.cbrt(m) - Math.cbrt(.5)) / (Math.cbrt(20) - Math.cbrt(.5)));
  // pasador que lo retiene hasta soltar
  const pasador = grupo(0, 0, 0, rampa); pon(new THREE.CylinderGeometry(.045, .045, .42, 14), acero, 0, .16, 0, pasador); pon(new THREE.SphereGeometry(.07, 16, 12), pint(0xc23b2a), 0, .4, 0, pasador); pasador.position.z = .3;
  // huellas estroboscópicas: una cada décima de segundo
  const huellaM = new THREE.LineBasicMaterial({ color: new THREE.Color(.7, 1.5, 2.2), transparent: true, opacity: .24, depthWrite: false }), marcaM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 3.4) });
  const marco = new THREE.BufferGeometry().setFromPoints([V(-.5, -.5, .5), V(.5, -.5, .5), V(.5, .5, .5), V(-.5, .5, .5)]), marcaG = new THREE.ConeGeometry(.05, .13, 12).rotateX(-PI / 2);
  // cada huella: el contorno de la cara del bloque y una punta en el borde, donde estaba su frente
  const huellas = Array.from({ length: 22 }, () => { const g = new THREE.Group(), borde = new THREE.LineLoop(marco, huellaM), punta = new THREE.Mesh(marcaG, marcaM); g.add(borde, punta); g.userData = { borde, punta }; g.visible = false; rampa.add(g); return g; });

  // ——— Partículas de rozamiento ———
  const NP = 90, pP = new Float32Array(NP * 3), pV = Array.from({ length: NP }, () => ({ v: V(), vida: 0 })), pG = new THREE.BufferGeometry(); pG.setAttribute('position', new THREE.BufferAttribute(pP, 3)); pP.fill(-99);
  const chispas = new THREE.Points(pG, new THREE.PointsMaterial({ map: texturaPunto(), color: 0xffffff, size: .09, transparent: true, opacity: .75, depthWrite: false })); chispas.frustumCulled = false; escena.add(chispas); let iP = 0;
  const vaho = polvo(50, [6, .7, 1.4], 0xdff4ff, .16, .11); escena.add(vaho);
  const mot = polvo(140, [14, 7, 5], 0xffe6b8, .02, .35); escena.add(mot);

  // ——— Cronómetro digital de las fotoceldas ———
  const reloj = grupo(1.7, 0, 2.75); reloj.rotation.y = -.08;
  pon(caja(1.9, .85, .55, .06), pint(0x2a3440), 0, .45, 0, reloj); for (const x of [-.75, .75]) pon(caja(.2, .08, .6, .02), negroG, x, .03, 0, reloj);
  const pant = placa(512, 200, 1.68, () => { }, reloj, .85); pant.position.set(0, .47, .279); let claveReloj = '';
  const pintarReloj = () => {
    const a = fmt(s.t, 2), b = s.llego ? fmt(s.vf, 2) : '—', clave = a + b; if (clave === claveReloj) return; claveReloj = clave;
    const t = pant.userData.t, g = t.userData.g; g.fillStyle = '#06110e'; g.fillRect(0, 0, 512, 200); g.textBaseline = 'middle';
    g.fillStyle = '#7fa89c'; g.font = '700 30px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText('TIEMPO', 24, 34); g.fillText('RAPIDEZ EN LA META', 24, 124);
    g.fillStyle = '#5dffb0'; g.textAlign = 'right'; g.font = '800 78px Figtree,sans-serif'; g.fillText(`${a} s`, 488, 64); g.font = '800 56px Figtree,sans-serif'; g.fillStyle = '#ffd45e'; g.fillText(`${b} m/s`, 488, 172); t.needsUpdate = true;
  };
  barra(V(2.65, .1, 2.55), V(XB - DMETA * .8, .15, ANCHO / 2 + .45), .018, negroG, escena);
  // muestras de las tres superficies y juego de pesas, al fondo
  ['hielo', 'madera', 'goma'].forEach((k, i) => { const g = grupo(-6.3 + i * 1.15, 0, 1.6 + (i % 2) * .15); g.rotation.y = .25; pon(caja(.95, .12, .7, .02), k === 'goma' ? cantos.goma : nogal, 0, .06, 0, g); const p = pon(new THREE.PlaneGeometry(.91, .66), superficies[k], 0, .124, 0, g); p.rotation.x = -PI / 2; p.castShadow = false; });
  [[.2, -5.9], [.26, -5.25], [.32, -4.45]].forEach(([r, x]) => { pon(torno([[0, 0], [r, 0], [r + .012, .02], [r + .012, r * 1.7], [r * .9, r * 1.8], [r * .22, r * 1.82], [r * .18, r * 2.05], [r * .34, r * 2.2], [r * .3, r * 2.38], [0, r * 2.4]], 32), laton, x, 0, -1.7); });

  // ——— Vectores ———
  const nombres = ['peso', 'normal', 'friccion', 'neta'], flechas = {}, rotulos = {};
  for (const k of nombres) { const f = flecha(COL[k], .038); f.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; o.material.emissiveIntensity = .55; o.renderOrder = 6; } }); escena.add(f); flechas[k] = f; rotulos[k] = etiqueta(.25, 620); }
  const lineaD = color => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineDashedMaterial({ color, dashSize: .09, gapSize: .07, transparent: true, opacity: .8, depthTest: false })); l.frustumCulled = false; l.renderOrder = 5; escena.add(l); l.entre = (a, b) => { const p = l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; l.computeLineDistances(); }; return l; };
  const comp1 = lineaD(COL.peso), comp2 = lineaD(COL.peso), comp3 = lineaD(COL.peso), comp4 = lineaD(COL.peso);

  // ——— Estado ———
  // ——— Pizarra al fondo: el esquema de las fuerzas en tiza ———
  const pizarra = lienzo(1600, 820, (g, w, h) => {
    g.fillStyle = '#1d3a34'; g.fillRect(0, 0, w, h); const r = azar(19);
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, t = 60 + r() * 220, m = g.createRadialGradient(x, y, 0, x, y, t); m.addColorStop(0, 'rgba(210,230,220,.05)'); m.addColorStop(1, 'rgba(210,230,220,0)'); g.fillStyle = m; g.fillRect(x - t, y - t, t * 2, t * 2); }
    g.lineCap = 'round'; const linea = (pts, c = 'rgba(232,240,232,.62)', a = 5) => { g.strokeStyle = c; g.lineWidth = a; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    const punta = (a, b, c) => { linea([a, b], c); const th = Math.atan2(b[1] - a[1], b[0] - a[0]); linea([[b[0] - Math.cos(th - .45) * 26, b[1] - Math.sin(th - .45) * 26], b, [b[0] - Math.cos(th + .45) * 26, b[1] - Math.sin(th + .45) * 26]], c); };
    const tiza = (t, x, y, tam = 46, c = 'rgba(232,240,232,.7)') => { g.fillStyle = c; g.font = `600 ${tam}px Figtree,sans-serif`; g.textAlign = 'left'; g.fillText(t, x, y); };
    linea([[90, 370], [560, 370], [90, 160], [90, 370]]); linea([[470, 370], [478, 340], [490, 328]], undefined, 3); tiza('θ', 428, 358);
    g.save(); g.translate(262, 237); g.rotate(Math.atan(210 / 470)); g.strokeStyle = 'rgba(232,240,232,.62)'; g.lineWidth = 5; g.strokeRect(-48, -76, 96, 70); g.restore();
    punta([280, 198], [280, 336], 'rgba(255,212,90,.75)'); tiza('m·g', 292, 332, 38, 'rgba(255,212,90,.8)'); punta([280, 198], [338, 70], 'rgba(120,200,255,.75)'); tiza('N', 350, 90, 40, 'rgba(120,200,255,.85)'); punta([262, 226], [150, 176], 'rgba(255,130,110,.75)'); tiza('f', 140, 152, 42, 'rgba(255,130,110,.85)');
    tiza('se desliza si  tan θ > μₑ', 1010, 110, 48); tiza('a = g (sen θ − μc cos θ)', 1010, 196, 48); tiza('N = m g cos θ', 1010, 282, 48); linea([[1000, 322], [1540, 316]], 'rgba(232,240,232,.3)', 3);
  });
  pon(caja(13.4, 6.9, .16, .03), nogal, 0, 3.7, -5.75); pon(new THREE.PlaneGeometry(13.05, 6.55), std(0xffffff, { map: pizarra, roughness: .92 }), 0, 3.7, -5.66).castShadow = false;
  pon(caja(13.4, .12, .35, .03), nogal, 0, .3, -5.55);

  const val = { angulo: 20, masa: 5, material: 'madera', vectores: true };
  let q = M.fuerzas(val), corridas = 0, angVis = val.angulo, ladoVis = lado(val.masa), aviso = 0, avisoLim = false, sig = 0;
  const s = { suelto: false, llego: false, quieto: false, t: 0, x: 0, v: 0, vf: 0, golpe: 9, espera: 0 };
  const reponer = () => { q = M.fuerzas(val); Object.assign(s, { suelto: false, llego: false, quieto: false, t: 0, x: 0, v: 0, vf: 0, golpe: 9, espera: 0 }); sig = 0; for (const h of huellas) h.visible = false; };
  const ponerMaterial = () => { const k = val.material; cara.material = superficies[k]; losa.material = cantos[k]; escarcha.visible = k === 'hielo'; vaho.visible = k === 'hielo'; pintarChapa(); };

  function soltar() {
    reponer(); s.suelto = true; audio.efecto('clic');
    if (q.desliza) audio.tono?.(val.material === 'hielo' ? 900 : val.material === 'madera' ? 180 : 90, { d: .6, v: .035, hasta: val.material === 'hielo' ? 1500 : 320, tipo: val.material === 'hielo' ? 'sine' : 'sawtooth' });
  }
  function poner(id, v) {
    if (id === 'soltar') { soltar(); return true; }
    if (id === 'reiniciar') { Object.assign(val, { angulo: 20, masa: 5, material: 'madera', vectores: true }); corridas = 0; reponer(); ponerMaterial(); pintarMasa(); audio.efecto('toque'); return true; }
    if (id === 'vectores') { val.vectores = !!v; audio.efecto('toque'); return true; }
    if (id === 'material') { if (!M.MATERIALES[v]) return; val.material = v; reponer(); ponerMaterial(); audio.efecto('toque'); return true; }
    if (id === 'angulo' || id === 'masa') { const n = lim(+v, ...M.LIM[id]); if (!Number.isFinite(n)) return; val[id] = n; reponer(); if (id === 'masa') pintarMasa(); }
  }

  // ——— Colocación ———
  const pC = V(), pBase = V(), u = V(), n = V(), tmp = V(), pAbajo = V(), pFric = V(), pNormal = V(), pPeso = V(), zFrente = V(0, 0, 1);
  function colocar(dt, t) {
    const th = angVis * RAD; rampa.rotation.z = -th; aguja.rotation.z = -th;
    u.set(Math.cos(th), -Math.sin(th), 0); n.set(Math.sin(th), Math.cos(th), 0);   // cuesta abajo y normal
    // gato: sube desde el carro hasta un punto fijo de la viga
    const dE = 3.5, ax = XB - dE * Math.cos(th) - .28 * Math.sin(th), ay = YB + dE * Math.sin(th) - .28 * Math.cos(th), alto = Math.max(ay - .24, .05);
    carro.position.x = ax; const hc = Math.min(alto, Math.max(.18, alto * .55)); camisa.scale.y = hc; camisa.position.y = .24 + hc / 2; vastago.scale.y = alto; vastago.position.y = .24 + alto / 2; camisa.visible = alto > .12; rotula.position.y = .24 + alto; volante.rotation.z = angVis * .35;
    transp.material.opacity = esc.toma === camaras.meta ? .45 : .85;
    eAng.escribe(`${fmt(val.angulo, val.angulo % 1 ? 1 : 0)}°`, '#ffb38a'); eAng.position.set(XB - (RT + .42) * Math.cos(th * .5), YB - .12 + (RT + .42) * Math.sin(th * .5) + .05, ANCHO / 2 + .45);
    // bloque
    const L = ladoVis, x = xSalidaFrente - L / 2 + s.x * ESC;
    bloque.position.set(x, 0, 0); cuerpoB.scale.setScalar(L);
    let temblor = 0; if (s.suelto && s.quieto && s.golpe < .5) temblor = Math.sin(s.golpe * 60) * .016 * (1 - s.golpe * 2);
    if (s.golpe < .45 && s.llego) temblor = -Math.abs(Math.sin(s.golpe * 22)) * .09 * Math.exp(-s.golpe * 9);
    bloque.position.x += temblor;
    pasador.position.x = x + L / 2 + .07; const fuera = s.suelto ? lim(s.golpe2 ?? 1, 0, 1) : 0; pasador.position.y = -fuera * .5; pasador.visible = fuera < .98;
    // posiciones en el mundo
    rampa.updateMatrixWorld(); pBase.set(x + temblor, 0, 0).applyMatrix4(rampa.matrixWorld); pC.copy(pBase).addScaledVector(n, L / 2);
    const hz = L / 2 + .04; pC.z = hz; pBase.z = hz;
    // vectores: el mismo factor para todos (a escala entre sí)
    const largoP = mez(1.35, 2.5, Math.sqrt((val.masa - .5) / 19.5)), k = largoP / q.peso, ver = val.vectores;
    pPeso.set(0, -largoP, 0).add(pC); flechas.peso.poner(pC, tmp.set(0, -1, 0), q.peso * k);
    pNormal.copy(pC).addScaledVector(n, q.normal * k); flechas.normal.poner(pC, n, q.normal * k);
    pAbajo.copy(pBase).addScaledVector(n, .05).addScaledVector(u, -L * .5);
    flechas.friccion.poner(pAbajo, tmp.copy(u).negate(), q.friccion * k); pFric.copy(pAbajo).addScaledVector(u, -q.friccion * k);
    const pN = V().copy(pC).addScaledVector(u, L * .52).addScaledVector(n, .08); flechas.neta.poner(pN, u, q.neta * k);
    for (const key of nombres) flechas[key].visible &&= ver;
    // componentes del peso (paralela y perpendicular a la rampa)
    const pPerp = V().copy(pC).addScaledVector(n, -q.normal * k), pPar = V().copy(pC).addScaledVector(u, q.paralela * k);
    comp1.entre(pC, pPerp); comp2.entre(pPerp, pPeso); comp3.entre(pC, pPar); comp4.entre(pPar, pPeso); for (const c of [comp1, comp2, comp3, comp4]) c.visible = ver && val.angulo > .4;
    const cerca = esc.toma === camaras.bloque || esc.toma === camaras.vectores, alto2 = cerca ? .17 : .25;
    const poneRot = (key, txt, p) => { const r = rotulos[key]; r.visible = ver && flechas[key].visible; if (!r.visible) return; r.escribe(txt, COL[key]); r.alto(alto2); r.position.copy(p); };
    poneRot('peso', `peso ${fmt(q.peso, 1)} N`, tmp.copy(pPeso).add(V(0, -alto2 * .6, 0)));
    poneRot('normal', `normal ${fmt(q.normal, 1)} N`, tmp.copy(pNormal).addScaledVector(n, alto2 * .65));
    poneRot('friccion', `fricción ${fmt(q.friccion, 1)} N`, tmp.copy(pFric).addScaledVector(u, -alto2 * 1.6).addScaledVector(n, alto2 * .5));
    poneRot('neta', `neta ${fmt(q.neta, 1)} N`, tmp.copy(pN).addScaledVector(u, q.neta * k + alto2 * 1.6).addScaledVector(n, alto2 * .5));
    pintarReloj();
    vaho.position.set(XB - 3.2 * Math.cos(th), YB + 3.2 * Math.sin(th) - .1, 0); vaho.rotation.z = -th;
    leds[0].material.emissiveIntensity = s.suelto && s.x < .04 ? 4 : .4; leds[1].material.emissiveIntensity = s.llego ? 4 : .4;
  }

  // ——— Cámaras ———
  const camaras = {
    inicio: { pos: [-.45, 5.5, 9.1], mira: [.15, 1.6, .2], fov: 39, ampMax: 2.25 },
    bloque: { pos: [1.8, 3, 6], mira: [0, 0, 0], fov: 38, ampMax: 1.5 },
    vectores: { pos: [0, 1.1, 7], mira: [0, 0, 0], fov: 40, ampMax: 1.7 },
    meta: { pos: [4.6, 3.8, 8.4], mira: [2.8, .9, .8], fov: 35, ampMax: 1.7 }
  };
  const seguida = { bloque: [1.8, 3, 6], vectores: [0, 1.1, 7] };
  const centroBloque = out => { const th = angVis * RAD, x = xSalidaFrente - ladoVis / 2 + s.x * ESC; return out.set(XB + x * Math.cos(th) + ladoVis / 2 * Math.sin(th), YB - x * Math.sin(th) + ladoVis / 2 * Math.cos(th), 0); };
  const acomodar = () => { centroBloque(tmp); for (const k in seguida) { const c = camaras[k], o = seguida[k], dy = k === 'vectores' ? -.25 : 0; c.mira[0] = tmp.x; c.mira[1] = tmp.y + dy; c.mira[2] = 0; c.pos[0] = tmp.x + o[0]; c.pos[1] = tmp.y + dy + o[1]; c.pos[2] = o[2]; } };
  acomodar();

  ponerMaterial(); pintarMasa(); colocar(0, 0);

  // arrastrar la rampa cambia el ángulo
  let arrastra = false; const plano = new THREE.Plane(zFrente, -ANCHO / 2), golpeR = V();
  const toca = ray => ray.intersectObjects([cara, losa], false).length > 0;

  return {
    ambiente: 'laboratorio', valores: val, camaras, poner,
    alIr() { acomodar(); },
    controles: [
      { id: 'angulo', t: 'r', n: 'Ángulo de la rampa', min: 0, max: 60, paso: .5, u: '°', d: 1 },
      { id: 'masa', t: 'r', n: 'Masa del bloque', min: .5, max: 20, paso: .5, u: 'kg', d: 1 },
      { id: 'material', t: 'o', n: 'Superficie', op: [['hielo', 'Hielo'], ['madera', 'Madera'], ['goma', 'Goma']] },
      { id: 'soltar', t: 'b', n: 'Soltar', pri: true },
      { id: 'vectores', t: 's', n: 'Ver las fuerzas' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: true }],
    puntos: [
      { id: 'peso', n: 'Peso', p: () => [pPeso.x, pPeso.y + .25, pPeso.z], cam: 'vectores' },
      { id: 'normal', n: 'Fuerza normal', p: () => [pNormal.x, pNormal.y - .15, pNormal.z], cam: 'vectores' },
      { id: 'friccion', n: 'Fricción', p: () => [pFric.x, pFric.y, pFric.z], cam: 'vectores' },
      { id: 'bloque', n: 'Bloque', p: () => [pC.x, pC.y, pC.z], cam: 'bloque' }],
    estado: () => ({ ...val, muE: q.muE, muC: q.muC, peso: q.peso, normal: q.normal, friccion: q.friccion, neta: q.neta, a: q.a, desliza: q.desliza, limite: q.limite, tiempo: s.t, vFinal: s.vf, suelto: s.suelto, corridas, llego: s.llego, quieto: s.quieto }),
    lecturas() {
      return [['Peso · normal', `${fmt(q.peso, 1)} N · ${fmt(q.normal, 1)} N`], ['Fricción', s.suelto ? `${fmt(q.friccion, 1)} N (${q.desliza ? 'cinética' : 'estática'})` : `${fmt(q.friccion, 1)} N`],
        ['Fuerza neta', `${fmt(q.neta, 1)} N`], ['Aceleración', `${fmt(q.a, 2)} m/s²`], ['μ estático · cinético', `${fmt(q.muE, 2)} · ${fmt(q.muC, 2)}`],
        ['Resultado', !s.suelto ? 'pulsa «Soltar»' : s.llego ? `llegó en ${fmt(s.t, 2)} s a ${fmt(s.vf, 2)} m/s` : s.quieto ? 'no se mueve' : q.desliza ? `deslizando: ${fmt(s.v, 2)} m/s` : '…']];
    },
    grafica: {
      titulo: 'Rapidez del bloque después de soltarlo', leyenda: [['rapidez (m/s)', '#63f09a']],
      dibujar(g, w, h) {
        const x0 = 28, yb = h - 16, tm = Math.max(q.a > 0 ? Math.sqrt(2 * M.RECORRIDO / q.a) * 1.15 : 2, .8), vm = Math.max(Math.sqrt(2 * q.a * M.RECORRIDO) * 1.15, 1);
        g.font = '600 10px Figtree,sans-serif'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(fmt(vm, 1), 2, 8); g.fillText('0', 8, yb); g.fillText(`${fmt(tm, 1)} s`, w - 30, h - 6);
        g.strokeStyle = 'rgba(170,190,220,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 4); g.lineTo(x0, yb); g.lineTo(w, yb); g.stroke();
        if (!s.suelto) return; const t = s.t, X = a => x0 + a / tm * (w - x0 - 4), Y = v => yb - v / vm * (yb - 8);
        g.strokeStyle = '#63f09a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(Math.min(t, tm)), Y(q.a * t)); g.stroke(); g.fillStyle = '#63f09a'; g.beginPath(); g.arc(X(Math.min(t, tm)), Y(q.a * t), 3.5, 0, 7); g.fill();
      }
    },
    foco: () => esc.orb.d,
    presionar(ray) {
      if (!toca(ray)) return false; const h = ray.intersectObjects([cara, losa], false)[0].point; if (h.x > XB - 1) return false;
      arrastra = true; return true;
    },
    mover(ray) {
      if (!arrastra || !ray.ray.intersectPlane(plano, golpeR)) return;
      const a = lim(Math.round(Math.atan2(golpeR.y - YB, XB - golpeR.x) / RAD * 2) / 2, 0, 60); if (a !== val.angulo) { poner('angulo', a); angVis = a; refrescar(); }
    },
    soltar() { arrastra = false; },
    sobre: toca,
    tocar(ray) {
      if (ray.intersectObject(cuerpoB, true).length) { audio.efecto('toque'); return 'bloque'; }
      for (const k of ['peso', 'normal', 'friccion']) if (val.vectores && rotulos[k].visible && ray.ray.distanceSqToPoint(rotulos[k].position) < .06) { audio.efecto('toque'); return k; }
    },
    sueloCamara: () => .25,
    camaraPropia(cam) {
      // las cámaras cercanas acompañan al bloque
      if (esc.toma !== camaras.bloque && esc.toma !== camaras.vectores) return;
      centroBloque(tmp); const dy = esc.toma === camaras.vectores ? -.25 : 0; tmp.y += dy; esc.obj.m.copy(tmp); if (esc.vuelo >= 1) { cam.position.add(tmp.clone().sub(esc.orb.m)); esc.orb.m.copy(tmp); cam.lookAt(tmp); }
    },
    tick(dt, t) {
      mot.userData.u.t.value = t; vaho.userData.u.t.value = t;
      angVis += (val.angulo - angVis) * (1 - Math.exp(-dt * 12)); if (Math.abs(angVis - val.angulo) < .02) angVis = val.angulo;
      const l = lado(val.masa); ladoVis += (l - ladoVis) * (1 - Math.exp(-dt * 10));
      if (s.suelto) {
        s.golpe2 = (s.golpe2 ?? 0) + dt * 6;
        if (q.desliza && !s.llego) {
          const antes = s.t, m = M.movimiento(q.a, s.t + dt); s.t = m.t; s.x = m.s; s.v = m.v;
          // huella estroboscópica cada décima de segundo
          const i = Math.floor(antes / .1); if (Math.floor(s.t / .1) > i || antes === 0) { const j = antes === 0 ? 0 : i + 1, h = huellas[j % huellas.length], tj = j * .1, xj = q.a * tj * tj / 2; if (xj <= M.RECORRIDO) { h.visible = true; h.position.set(xSalidaFrente + xj * ESC, 0, 0); const { borde, punta } = h.userData; borde.scale.setScalar(ladoVis); borde.position.set(-ladoVis / 2, ladoVis / 2, 0); punta.position.set(0, .03, ANCHO / 2 + .16); } }
          if (val.material !== 'goma' || R() < .7) for (let c = 0; c < (s.v > 1 ? 3 : 1); c++) { const p = pV[iP % NP], j = (iP++ % NP) * 3; tmp.set(bloque.position.x - ladoVis / 2, .02, (R() - .5) * ladoVis).applyMatrix4(rampa.matrixWorld); pP.set([tmp.x, tmp.y, tmp.z], j); p.v.set(-u.x * (.3 + R() * s.v * .4), .2 + R() * .7, (R() - .5) * 1.2); p.vida = .3 + R() * .35; }
          chispas.material.color.set({ hielo: 0xeaf8ff, madera: 0xd9a66a, goma: 0x55585e }[val.material]);
          if (m.llego) { s.llego = true; s.vf = s.v; s.v = 0; s.golpe = 0; corridas++; audio.efecto('rebote', lim(s.vf / 2.5, .3, 1)); audio.efecto('poste'); avisar(`Llegó a la meta en ${fmt(s.t, 2)} s, a ${fmt(s.vf, 2)} m/s. Las huellas, una cada 0.1 s, se separan: va acelerando.`, 6); refrescar(); }
        } else if (!q.desliza && !s.quieto) {
          if (s.espera === 0) { s.golpe = 0; audio.efecto('toque'); }
          s.espera += dt; if (s.espera >= 1) { s.quieto = true; s.golpe = .5; corridas++; avisar(val.angulo < 1 ? 'No se mueve: sin inclinación no hay fuerza que lo empuje cuesta abajo.' : 'No se mueve: la fricción estática iguala al peso cuesta abajo. Prueba con más ángulo u otra superficie.', 6); refrescar(); }
        }
        if (!s.quieto) s.golpe += dt; else if (s.golpe < .5) s.golpe += dt;
      } else s.golpe2 = 0;
      for (let i = 0; i < NP; i++) { const p = pV[i]; if (p.vida <= 0) continue; p.vida -= dt; p.v.y -= 3.5 * dt; pP[i * 3] += p.v.x * dt; pP[i * 3 + 1] += p.v.y * dt; pP[i * 3 + 2] += p.v.z * dt; if (p.vida <= 0) pP[i * 3 + 1] = -99; }
      pG.attributes.position.needsUpdate = true;
      colocar(dt, t);
    }
  };
}
