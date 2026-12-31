// Laboratorio de rotación: una persona en una plataforma giratoria con pesas y una carrera de cuerpos que ruedan.
// La física está en js/modelos/giro.js. 1 unidad = 1 metro.
import { azar, lim, mez, suave, fmt, lienzo, detallar, mallaSDF, caps, elip, smin, smax, matriz, unir, flecha, rotulo } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { torno } from '../motor/laboratorio.js';
import * as P from '../modelos/giro.js';

const PI = Math.PI, RAD = PI / 180;
const CUERPOS = [['esfera', 'Esfera', 0xe0503a, .26], ['cilindro', 'Cilindro', 0x2f9c6a, 0], ['aro', 'Aro', 0xe8b12a, -.26]];

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(8), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  esc.camara.near = .05; esc.bloom.strength = .24; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .34; esc.fin.uniforms.uVin.value = .55; esc.fin.uniforms.uTinte.value.set(1.04, 1, .95); esc.fin.uniforms.uSat.value = 1.08; esc.lims = { phMax: 1.52, dMax: 7 };
  escena.background = new THREE.Color(0x20262a);
  escena.environment = esc.entorno({ arriba: 0xc4d6e0, abajo: 0x5b4330, luces: [[-14, 7, 6, 8, 8, 0xfff0d8, 8], [10, 9, 2, 6, 3, 0xdfeeff, 3], [0, 4, 14, 10, 3, 0xffffff, 1]], fuerza: .65 }); escena.environmentIntensity = .7;
  const sol = new THREE.DirectionalLight(0xffdfb0, 3.4); sol.position.set(-4.5, 5.5, 3.6); sol.target.position.set(1.2, .3, -.3); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3, near: 1, far: 16 }); sol.shadow.bias = -.0003; sol.shadow.normalBias = .012; sol.shadow.radius = 3;
  const contra = new THREE.DirectionalLight(0x9cc4ff, 1.5); contra.position.set(3, 3, -2.5);
  escena.add(sol, sol.target, contra, new THREE.HemisphereLight(0xcfe2ee, 0x6a4a30, .55));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .4, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const barra = (a, b, r, mat, padre = escena) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 16), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const caja = (w, h, d, r = .012) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, PI / 2); s.absarc(-a, b, r, PI / 2, PI); s.absarc(-a, -b, r, PI, 1.5 * PI); s.absarc(a, -b, r, 1.5 * PI, 2 * PI); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r * .9, bevelThickness: r, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2 + r); };

  const madera = (c, c2, o = {}) => detallar(std(c, { roughness: .45, ...o }), { escala: 2.4, estirar: [.5, 4, 4], relieve: .004, color2: c2, contraste: 1.5, extra: 'diffuseColor.rgb*=.86+.26*vnoise(vec3(vObj.x*3.,vObj.y*70.,vObj.z*70.));' });
  const acero = std(0xc8ced4, { metalness: 1, roughness: .26 }), hierro = fis(0x24282e, { metalness: .65, roughness: .42, clearcoat: .4 }), goma = std(0x1d1f23, { roughness: .85 }), laton = fis(0xd2a550, { metalness: 1, roughness: .24, clearcoat: .5 });
  const roble = madera(0xa77443, 0x6e4522);

  // ——— Aula: piso de parqué, pared, ventana, pizarra y estantes ———
  const piso = detallar(std(0x9c6b3f, { roughness: .42 }), { escala: 1, extra: `
    vec2 q=vec2(vObj.x*1.1,vObj.z*6.);q.x+=h31(vec3(floor(q.y),1.,2.))*3.;vec2 id=floor(q),f=fract(q);
    float veta=fbm(vec3(vObj.x*2.+id.y*7.,vObj.z*46.,id.x));diffuseColor.rgb*=(.62+.62*h31(vec3(id,5.)))*(.75+.5*veta);
    diffuseColor.rgb*=1.-.55*(1.-smoothstep(.0,.035,min(f.y,1.-f.y)));diffuseColor.rgb*=1.-.45*(1.-smoothstep(.0,.008,min(f.x,1.-f.x)));` });
  pon(new THREE.PlaneGeometry(16, 10).rotateX(-PI / 2), piso, 1, 0, 1, escena, false);
  const ZP = -2.3;
  const pintura = detallar(std(0x55807c, { roughness: .92 }), { escala: 3, relieve: .006, color2: 0x4a706c, contraste: .7 });
  pon(new THREE.PlaneGeometry(16, 5), pintura, 1, 2.5, ZP, escena, false);
  pon(new THREE.BoxGeometry(16, .95, .05), madera(0x8a5b33, 0x5a3819), 1, .475, ZP + .025, escena, false);
  pon(new THREE.BoxGeometry(16, .06, .09), roble, 1, .97, ZP + .045);
  pon(new THREE.BoxGeometry(16, .1, .08), hierro, 1, .05, ZP + .06);
  // pizarra
  const tiza = lienzo(1400, 800, (g, w, h) => {
    g.fillStyle = '#1b332c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(220,235,225,${.005 + (i % 5) * .002})`; g.beginPath(); g.ellipse((i * 733) % w, (i * 389) % h, 25 + i % 60, 6 + i % 19, i, 0, 7); g.fill(); }
    g.fillStyle = g.strokeStyle = 'rgba(236,242,230,.82)'; g.lineWidth = 6; g.lineCap = 'round'; g.font = '600 78px Figtree,sans-serif';
    g.fillText('L = I · ω', 90, 140); g.fillText('I = I₀ + 2·m·r²', 90, 270); g.font = '600 64px Figtree,sans-serif'; g.fillText('E = L² / 2I', 90, 380); g.fillText('a = g·senθ / (1+β)', 700, 720);
    g.beginPath(); g.ellipse(1060, 270, 250, 80, 0, .5, 6.1); g.stroke(); g.beginPath(); g.moveTo(1310, 270); g.lineTo(1280, 225); g.moveTo(1310, 270); g.lineTo(1335, 228); g.stroke();
    g.beginPath(); g.moveTo(1060, 350); g.lineTo(1060, 80); g.lineTo(1035, 130); g.moveTo(1060, 80); g.lineTo(1085, 130); g.stroke(); g.fillText('ω', 1100, 120);
    g.beginPath(); g.moveTo(90, 700); g.lineTo(560, 700); g.lineTo(90, 510); g.closePath(); g.stroke(); g.beginPath(); g.arc(270, 545, 42, 0, 7); g.stroke(); g.fillText('θ', 440, 685);
  });
  pon(new THREE.PlaneGeometry(2.45, 1.4), std(0xffffff, { map: tiza, roughness: .9 }), -.35, 1.8, ZP + .03, escena, false);
  for (const [w, h, x, y] of [[2.57, .06, -.35, 2.53], [2.57, .06, -.35, 1.07], [.06, 1.5, -1.61, 1.8], [.06, 1.5, .91, 1.8]]) pon(new THREE.BoxGeometry(w, h, .08), roble, x, y, ZP + .05);
  pon(new THREE.BoxGeometry(2.5, .03, .14), roble, -.35, 1.06, ZP + .1);
  // ventana luminosa a la izquierda
  const afuera = lienzo(512, 640, (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#9fd0f5'); c.addColorStop(.62, '#e9f4ec'); c.addColorStop(1, '#6f9a58'); g.fillStyle = c; g.fillRect(0, 0, w, h); const r = azar(4); for (let i = 0; i < 260; i++) { g.fillStyle = `hsla(${90 + r() * 45},${35 + r() * 25}%,${22 + r() * 30}%,.9)`; g.beginPath(); g.arc(r() * w, h * .72 + r() * h * .3 - Math.sin(i) * 50, 14 + r() * 42, 0, 7); g.fill(); } });
  pon(new THREE.PlaneGeometry(1.35, 1.6), new THREE.MeshBasicMaterial({ map: afuera, color: new THREE.Color(1.5, 1.5, 1.45) }), -2.75, 1.9, ZP + .02, escena, false);
  const blanco = std(0xeee9da, { roughness: .5 });
  for (const [w, h, x, y] of [[1.47, .07, 0, .83], [1.47, .07, 0, -.83], [.07, 1.66, -.7, 0], [.07, 1.66, .7, 0], [.04, 1.6, 0, 0], [1.4, .04, 0, .18]]) pon(new THREE.BoxGeometry(w, h, .08), blanco, -2.75 + x, 1.9 + y, ZP + .05);
  pon(new THREE.BoxGeometry(1.6, .05, .2), blanco, -2.75, 1.04, ZP + .1);
  // estantes con frascos, libros y un globo
  const cols = [0x2f7fb5, 0xc9552b, 0x3f9b63, 0xd9a11e, 0x7a4aa0, 0xb7322f, 0xe5dfcf, 0x27736f];
  for (const y of [1.55, 2.12]) {
    pon(new THREE.BoxGeometry(2.6, .045, .32), roble, 2.65, y, ZP + .17);
    for (let x = 1.45; x < 3.85;) {
      if (R() < .5) { const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const h = .24 + R() * .12; pon(new THREE.BoxGeometry(.05, h, .2), std(cols[Math.floor(R() * 8)], { roughness: .7 }), x, y + .022 + h / 2, ZP + .16); x += .056; } x += .1; }
      else { const h = .16 + R() * .18, r = .05 + R() * .05; pon(torno([[0, 0], [r, 0], [r, h * .7], [r * .45, h * .88], [r * .45, h], [r * .56, h + .01], [r * .56, h + .04], [0, h + .04]], 24), fis(cols[Math.floor(R() * 8)], { roughness: .12, clearcoat: 1, transparent: true, opacity: .88 }), x + r, y + .022, ZP + .17); x += 2 * r + .12; }
    }
  }
  // cartel
  const cartelT = lienzo(512, 640, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8432c'; g.fillRect(0, 0, w, 110); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 54px Figtree,sans-serif'; g.fillText('MOMENTO', 256, 55); g.fillText('ANGULAR', 256, 100); g.strokeStyle = '#2a3b55'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(256, 365, 70 + i * 55, 24 + i * 20, -.25, 0, 7); g.stroke(); } g.fillStyle = '#e8a02a'; g.beginPath(); g.arc(256, 365, 44, 0, 7); g.fill(); g.fillStyle = '#2a3b55'; g.font = '700 38px Figtree,sans-serif'; g.fillText('se conserva si nada', 256, 560); g.fillText('tuerce el giro', 256, 606); });
  pon(new THREE.PlaneGeometry(.56, .7), std(0xffffff, { map: cartelT, roughness: .8 }), 4.55, 1.85, ZP + .02, escena, false);

  // ——— Plataforma giratoria ———
  pon(torno([[0, 0], [.5, 0], [.52, .02], [.5, .045], [.2, .055], [0, .055]], 64), hierro, 0, 0, 0);
  const marcas = lienzo(1024, 1024, g => { g.translate(512, 512); g.strokeStyle = g.fillStyle = 'rgba(238,230,200,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px Figtree,sans-serif'; for (let a = 0; a < 360; a += 5) { g.save(); g.rotate(a * RAD); g.lineWidth = a % 30 ? 3 : 7; g.beginPath(); g.moveTo(0, -500); g.lineTo(0, a % 30 ? -482 : -462); g.stroke(); if (a % 30 === 0) g.fillText(a + '°', 0, -438); g.restore(); } });
  pon(new THREE.RingGeometry(.56, .8, 96).rotateX(-PI / 2), std(0xffffff, { map: (marcas.repeat.set(1, 1), marcas), transparent: true, roughness: .6 }), 0, .004, 0, escena, false);
  const gira = grupo();
  pon(torno([[0, .055], [.46, .055], [.5, .068], [.5, .112], [.47, .125], [0, .125]], 96), acero, 0, 0, 0, gira);
  const rayas = lienzo(1024, 1024, g => { g.translate(512, 512); g.fillStyle = '#23262c'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2c3037' : '#1d2025'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 505, i * PI / 4, (i + 1) * PI / 4); g.fill(); } g.strokeStyle = '#e8b12a'; g.lineWidth = 22; g.beginPath(); g.arc(0, 0, 470, 0, 7); g.stroke(); g.fillStyle = '#e0503a'; g.beginPath(); g.moveTo(330, -60); g.lineTo(465, 0); g.lineTo(330, 60); g.fill(); const r = azar(2); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${r() * .09})`; g.fillRect(r() * 900 - 450, r() * 900 - 450, 3, 3); } });
  pon(new THREE.CircleGeometry(.462, 96).rotateX(-PI / 2), std(0xffffff, { map: rayas, roughness: .8 }), 0, .127, 0, gira, false);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; pon(new THREE.SphereGeometry(.009, 8, 6), laton, Math.cos(a) * .501, .09, Math.sin(a) * .501, gira); }
  // banco
  pon(new THREE.CylinderGeometry(.042, .055, .42, 24), acero, 0, .33, -.03, gira);
  pon(torno([[0, 0], [.17, 0], [.16, .02], [.06, .05], [0, .05]], 32), hierro, 0, .128, -.03, gira);
  pon(torno([[0, 0], [.19, 0], [.205, .015], [.205, .055], [.185, .075], [0, .082]], 48), fis(0x2a3550, { roughness: .5, clearcoat: .3 }), 0, .53, -.03, gira);
  pon(new THREE.TorusGeometry(.19, .012, 10, 48).rotateX(PI / 2), laton, 0, .545, -.03, gira);
  pon(new THREE.BoxGeometry(.46, .025, .1), hierro, 0, .14, .33, gira); barra(V(0, .15, 0), V(0, .14, .33), .016, hierro, gira);

  // ——— Persona (vestida, sentada en el banco, mirando hacia +z) ———
  const persona = grupo(0, 0, 0, gira);
  const piel = fis(0xa9704c, { roughness: .55, sheen: .4, sheenColor: new THREE.Color(0xd89a78) }), labio = std(0x8a3f38, { roughness: .45 });
  const camisa = detallar(std(0xd9532f, { roughness: .82 }), { escala: 30, relieve: .004, color2: 0xc4461f, contraste: .5 });
  const jean = detallar(std(0x2d476d, { roughness: .85 }), { escala: 45, relieve: .002, color2: 0x4a6690, contraste: .7 });
  const pelo = detallar(std(0x1e130d, { roughness: .6 }), { escala: 45, estirar: [1, .4, 1], relieve: .008, color2: 0x3a271a, contraste: 1 });
  const zapato = fis(0xf0ece2, { roughness: .4, clearcoat: .3 });
  // tronco: camisa
  const fTorso = (x, y, z) => {
    let d = elip(x, y, z, 0, 1.02, -.012, .178, .2, .112);
    d = smin(d, elip(x, y, z, 0, .80, -.02, .14, .17, .095), .09);
    d = smin(d, caps(x, y, z, [-.15, 1.115, -.02], [.15, 1.115, -.02], .068), .07);
    d = smin(d, caps(x, y, z, [0, 1.12, -.015], [0, 1.2, -.01], .062, .052), .05);
    d += Math.sin(y * 85 + Math.sin(x * 30) * 2.) * .0022 * suave(.95, .78, y);
    return Math.max(d, .70 - y);
  };
  pon(mallaSDF(fTorso, [-.25, .68, -.17], [.25, 1.28, .15], .0085), camisa, 0, 0, 0, persona);
  pon(new THREE.TorusGeometry(.056, .009, 10, 40).rotateX(PI / 2 + .12), camisa, 0, 1.203, -.008, persona);
  // caderas y piernas: pantalón
  const fPiernas = (x, y, z) => {
    let d = elip(x, y, z, 0, .695, -.03, .158, .09, .125);
    for (const s of [-1, 1]) {
      d = smin(d, caps(x, y, z, [s * .08, .69, -.02], [s * .125, .665, .36], .083, .058), .045);
      d = smin(d, caps(x, y, z, [s * .125, .665, .36], [s * .13, .26, .34], .058, .043), .028);
    }
    return Math.max(d, .245 - y);
  };
  pon(mallaSDF(fPiernas, [-.24, .23, -.18], [.24, .8, .45], .009), jean, 0, 0, 0, persona);
  pon(new THREE.TorusGeometry(1, .09, 8, 48).rotateX(PI / 2), std(0x20160f, { roughness: .5 }), 0, .745, -.022, persona).scale.set(.142, .18, .1);
  pon(caja(.045, .032, .014, .004), laton, 0, .745, .078, persona);
  for (const s of [-1, 1]) {
    const fZ = (x, y, z) => { let d = caps(x, y, z, [0, .045, -.015], [0, .032, .1], .048, .044); d = smin(d, elip(x, y, z, 0, .08, -.01, .046, .045, .055), .03); return Math.max(d, .008 - y); };
    const z = grupo(s * .13, .153, .34, persona); z.rotation.y = s * .1; pon(mallaSDF(fZ, [-.07, 0, -.09], [.07, .15, .17], .006), zapato, 0, 0, 0, z);
    pon(caja(.098, .02, .19, .008), std(0xd9532f), 0, .012, .042, z);
    for (let i = 0; i < 3; i++) pon(new THREE.CylinderGeometry(.004, .004, .055, 6).rotateZ(PI / 2), hierro, 0, .083 - i * .011, .03 + i * .022, z);
    pon(new THREE.CylinderGeometry(.046, .05, .05, 20, 1, true), std(0xe9e4da, { side: THREE.DoubleSide }), s * .13, .265, .34, persona);
  }
  // cuello y cabeza
  const cabeza = grupo(0, 1.34, 0, persona);
  pon(new THREE.CylinderGeometry(.038, .044, .11, 24), piel, 0, -.115, -.008, cabeza);
  const fCab = (x, y, z) => {
    let d = elip(x, y, z, 0, .012, -.006, .091, .108, .1);
    d = smin(d, elip(x, y, z, 0, -.042, .022, .066, .062, .072), .04);
    for (const s of [-1, 1]) { d = smax(d, -elip(x, y, z, s * .034, .006, .098, .022, .015, .022), .016); d = smin(d, elip(x, y, z, s * .093, -.004, -.006, .012, .027, .019), .007); }
    d = smin(d, caps(x, y, z, [0, .008, .085], [0, -.023, .104], .006, .011), .012);
    return d;
  };
  pon(mallaSDF(fCab, [-.12, -.12, -.12], [.12, .13, .13], .0042), piel, 0, 0, 0, cabeza);
  for (const s of [-1, 1]) {
    pon(new THREE.SphereGeometry(.0125, 20, 14), fis(0xf4efe8, { roughness: .2 }), s * .033, .005, .0805, cabeza, false);
    pon(new THREE.SphereGeometry(.0062, 16, 12), fis(0x2a170c, { roughness: .08, clearcoat: 1 }), s * .032, .005, .0905, cabeza, false);
    pon(new THREE.TorusGeometry(.0135, .0022, 6, 20, PI * .9).rotateZ(PI * .05), pelo, s * .033, .0065, .09, cabeza, false);
    pon(new THREE.TorusGeometry(.028, .0036, 6, 24, PI * .5).rotateZ(PI * .25), pelo, s * .035, .002, .092, cabeza, false);
  }
  const boca = pon(new THREE.TorusGeometry(.028, .0038, 8, 32, PI * .56).rotateZ(PI * 1.22), labio, 0, -.028, .089, cabeza, false);
  const fPelo = (x, y, z) => {
    let d = elip(x, y, z, 0, .026, -.014, .103, .11, .111);
    d = smin(d, elip(x, y, z, .022, .098, .03, .07, .036, .062), .03);
    d = smin(d, elip(x, y, z, 0, .02, -.122, .048, .048, .046), .022);
    d += (Math.sin(x * 190 + Math.sin(y * 70) * 2) * Math.sin(y * 130 + z * 90)) * .0022;
    // recorte para la cara y las orejas
    d = smax(d, -elip(x, y, z, 0, -.04, .085, .088, .11, .085), .012);
    d = smax(d, -elip(x, y, z, 0, -.115, .0, .14, .075, .075), .01);
    for (const s of [-1, 1]) d = smax(d, -elip(x, y, z, s * .1, -.014, .004, .03, .034, .026), .006);
    return d;
  };
  pon(mallaSDF(fPelo, [-.125, -.09, -.19], [.125, .165, .13], .005), pelo, 0, 0, 0, cabeza);

  // brazos articulados
  const miembro = (r0, r1, L) => { const pts = [], n = 8; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI / 2; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); } for (let i = 1; i < 8; i++) { const t = i / 8; pts.push([mez(r0, r1, t) * (1 + .07 * Math.sin(PI * Math.min(1, t * 1.4))), t * L]); } for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; pts.push([Math.cos(a) * r1, L + Math.sin(a) * r1]); } return torno(pts, 28); };
  const LA = .29, LB = .27;
  const brazos = [-1, 1].map(s => {
    const alto = pon(miembro(.056, .038, LA), camisa, 0, 0, 0, persona), manga = pon(new THREE.TorusGeometry(.041, .007, 8, 32).rotateX(PI / 2), camisa, 0, 0, 0, persona), antebrazoInt = pon(miembro(.034, .023, LA * .34), piel, 0, 0, 0, persona), ante = pon(miembro(.036, .022, LB), piel, 0, 0, 0, persona);
    const mano = grupo(0, 0, 0, persona);
    // puño que rodea el mango (el mango corre a lo largo de z local)
    const fM = (x, y, z) => { let d = elip(x, y, z, -.004, .002, 0, .03, .034, .043); d = smax(d, -(Math.hypot(x, y) - .0165), .006); for (let i = 0; i < 4; i++) { const zz = -.028 + i * .019; d = smin(d, Math.hypot(Math.hypot(x, y) - .025, z - zz) - .0095 + Math.max(0, -x - .012) * .4, .004); } d = smin(d, caps(x, y, z, [-.02, .016, .03], [.014, .03, .036], .012, .01), .008); return d; };
    const malla = pon(mallaSDF(fM, [-.052, -.052, -.06], [.052, .052, .06], .0036), piel, 0, 0, 0, mano); malla.scale.x = s;
    // mancuerna
    const mancuerna = grupo(0, 0, 0, mano);
    pon(new THREE.CylinderGeometry(.0135, .0135, .25, 16).rotateX(PI / 2), acero, 0, 0, 0, mancuerna);
    const discos = [];
    for (const lado of [-1, 1]) {
      for (let i = 0; i < 5; i++) { const d = pon(torno([[.014, -.009], [.95, -.009], [1, -.005], [1, .005], [.95, .009], [.014, .009]], 32).rotateX(PI / 2), i % 2 ? fis(0x2f343c, { metalness: .7, roughness: .38 }) : hierro, 0, 0, lado * (.062 + i * .0205), mancuerna); d.userData.i = i; discos.push(d); }
    }
    const topes = [-1, 1].map(l => pon(new THREE.CylinderGeometry(.022, .022, .016, 16).rotateX(PI / 2), laton, 0, 0, l * .13, mancuerna));
    return { s, alto, manga, antebrazoInt, ante, mano, mancuerna, discos, topes, pos: V(), r: .5 };
  });
  const Y = V(0, 1, 0), X = V(1, 0, 0);
  const orientar = (m, a, b) => { m.position.copy(a); m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); };
  function posarBrazos(b) {
    for (const br of brazos) {
      const s = br.s, S = V(s * .178, 1.1, -.015), e = suave(0, 1, b) * .25 + b * .75;
      // trayectoria del puño: del pecho hasta los brazos extendidos
      const T = V(s * mez(.155, .73, e), mez(.93, 1.095, e) - Math.sin(PI * e) * .03, mez(.215, .02, e) + Math.sin(PI * e) * .13);
      const d = T.clone().sub(S); let l = d.length(); const u = d.clone().normalize(); l = lim(l, .08, LA + LB - .002); const H = S.clone().addScaledVector(u, l);
      const x = (LA * LA - LB * LB + l * l) / (2 * l), h = Math.sqrt(Math.max(0, LA * LA - x * x)), polo = V(s * .7, -1, -.25); polo.addScaledVector(u, -polo.dot(u)).normalize();
      const C = S.clone().addScaledVector(u, x).addScaledVector(polo, h);
      orientar(br.alto, S, C); br.alto.scale.y = 1;
      const du = C.clone().sub(S).normalize(); br.manga.position.copy(S).addScaledVector(du, LA * .96); br.manga.quaternion.setFromUnitVectors(Y, du); br.antebrazoInt.visible = false;
      const av = H.clone().sub(C).normalize(), muneca = H.clone().addScaledVector(av, -.03);
      orientar(br.ante, C, muneca);
      br.mano.position.copy(H);
      // el mango queda casi horizontal y atravesado respecto al antebrazo
      const z = V(-av.z, 0, av.x).multiplyScalar(s); if (z.lengthSq() < .01) z.set(0, 0, 1); z.normalize(); const y = av.clone().multiplyScalar(-s * 0).add(V(0, 1, 0)).addScaledVector(z, -z.y).normalize(), xx = y.clone().cross(z);
      br.mano.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, y, z));
      br.pos.copy(H); br.r = Math.hypot(H.x, H.z);
    }
  }
  function formarPesas(m) {
    const radioD = .045 + .032 * Math.cbrt(m), n = m <= 0 ? 0 : Math.min(5, Math.ceil(m - 1e-6));
    for (const br of brazos) { br.mancuerna.visible = m > 0; br.discos.forEach(d => { d.visible = d.userData.i < n; const k = radioD * (1 - d.userData.i * .06) * (m < 1 ? .7 + .3 * m : 1); d.scale.set(k, k, 1); }); br.topes.forEach((t, i) => t.position.z = (i ? 1 : -1) * (.062 + Math.max(0, n - 1) * .0205 + .02)); }
  }

  // ——— Estelas de las pesas y flecha del momento angular ———
  const NE = 70, estP = new Float32Array(NE * 6), estA = new Float32Array(NE * 2), geoE = new THREE.BufferGeometry(); geoE.setAttribute('position', new THREE.BufferAttribute(estP, 3)); geoE.setAttribute('a', new THREE.BufferAttribute(estA, 1));
  const uE = { k: { value: 1 } };
  const estela = new THREE.Points(geoE, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uE, vertexShader: 'attribute float a;uniform float k;varying float v;void main(){v=a;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=k*(.3+.7*a)*44./-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.3,.72,.2,v*v*.5*smoothstep(.5,.1,d));}' })); estela.frustumCulled = false; estela.renderOrder = 3; escena.add(estela);
  // trayectoria circular que describen las pesas
  const circulo = new THREE.Mesh(new THREE.TorusGeometry(1, .0035, 6, 160).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, .85, .3), transparent: true, opacity: .35, depthWrite: false })); escena.add(circulo);
  const radioL = flecha(0xffd46a, .004); escena.add(radioL);
  const rotR = rotulo('r', { color: '#ffd46a', tam: .08 }); escena.add(rotR);
  const fL = flecha(0x3fb8ff, .017); escena.add(fL);
  const rotL = rotulo('L', { color: '#8fd6ff', tam: .13 }); escena.add(rotL);
  // flechas curvas que giran (velocidad angular)
  const matW = new THREE.MeshStandardMaterial({ color: 0x35d08a, emissive: 0x1d9a60, emissiveIntensity: .8, roughness: .4 });
  const aroW = grupo(0, .165, 0), arcos = [0, 1].map(i => { const g = grupo(0, 0, 0, aroW); g.rotation.y = i * PI; const t = pon(new THREE.TorusGeometry(.62, .012, 10, 64, PI * .6).rotateX(PI / 2), matW, 0, 0, 0, g, false); const p = pon(new THREE.ConeGeometry(.038, .1, 16).rotateX(-PI / 2), matW, .62, 0, 0, g, false); return { g, t, p, largo: 0 }; });
  const rotW = rotulo('ω', { color: '#6ff0b4', tam: .12 }); escena.add(rotW);
  function formarArcos(w) {
    const largo = lim(.25 + w * .22, .25, PI * .88);
    for (const a of arcos) {
      a.g.visible = w > .02; if (Math.abs(a.largo - largo) < .03) continue; a.largo = largo;
      a.t.geometry.dispose(); a.t.geometry = new THREE.TorusGeometry(.62, .012, 10, 64, largo).rotateX(PI / 2);
      // gira en sentido antihorario visto desde arriba: la punta va en el extremo inicial del arco
      a.p.position.set(.62, 0, 0); a.p.rotation.set(0, 0, 0);
    }
  }

  // ——— Rampa: aro, cilindro y esfera ———
  const XF = 3.75, YF = .62, ZR = -.05, ramp = grupo(XF, YF, ZR); // XF,YF: pie de la rampa (meta)
  const mesaY = .5;
  pon(caja(2.75, .06, 1.0, .012), roble, XF - .94, mesaY - .03, ZR);
  for (const dx of [-2.24, .34]) for (const dz of [-.42, .42]) pon(new THREE.BoxGeometry(.07, mesaY - .06, .07), hierro, XF + dx, (mesaY - .06) / 2, ZR + dz);
  const tabla = grupo(0, 0, 0, ramp); // gira alrededor del pie; x local negativo = cuesta arriba
  pon(caja(2.16, .045, .84, .008), madera(0xc9995c, 0x8f6334), -1.04, -.023, 0, tabla);
  for (const z of [-.39, -.13, .13, .39]) pon(new THREE.BoxGeometry(2.14, z * z > .1 ? .05 : .014, .012), acero, -1.04, z * z > .1 ? .022 : .006, z, tabla);
  const regla = lienzo(2048, 96, (g, w, h) => { g.fillStyle = '#e4c587'; g.fillRect(0, 0, w, h); g.fillStyle = '#231608'; g.font = '700 42px Figtree,sans-serif'; g.textAlign = 'center'; for (let i = 0; i <= 40; i++) { const x = 8 + i / 40 * (w - 16); g.fillRect(x - 2, 0, i % 10 ? 3 : 6, i % 5 ? 20 : 36); if (i % 10 === 0) g.fillText((i / 20).toFixed(1) + ' m', lim(x, 40, w - 44), 80); } });
  pon(new THREE.PlaneGeometry(2.0, .085), std(0xffffff, { map: regla, roughness: .5 }), -1.0, -.022, .4285, tabla, false);
  const meta = lienzo(64, 512, g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f1e8'; g.fillRect(x * 32, y * 32, 32, 32); } });
  pon(new THREE.PlaneGeometry(.06, .78).rotateX(-PI / 2), std(0xffffff, { map: meta }), .0, .0015, 0, tabla, false);
  pon(caja(.05, .09, .84, .01), goma, .15, .03, 0, tabla);
  const compuerta = grupo(-2.0, .28, 0, tabla);
  pon(new THREE.CylinderGeometry(.013, .013, .86, 12).rotateX(PI / 2), laton, 0, 0, 0, compuerta); const listones = pon(new THREE.BoxGeometry(.016, .26, .76), fis(0xb8432c, { clearcoat: .6 }), .0, -.14, 0, compuerta);
  for (const z of [-.43, .43]) pon(new THREE.BoxGeometry(.03, .34, .016), hierro, -2.0, .14, z, tabla);
  const sosten = pon(new THREE.CylinderGeometry(.02, .02, 1, 16), acero, 0, 0, 0), collar = pon(new THREE.CylinderGeometry(.035, .035, .07, 16), laton, 0, 0, 0);
  pon(new THREE.CylinderGeometry(.025, .025, .86, 16).rotateX(PI / 2), acero, XF, YF - .045, ZR);
  for (const z of [-.4, .4]) pon(caja(.14, YF - mesaY, .05, .008), hierro, XF, (YF + mesaY) / 2 - .02, ZR + z);
  // cuerpos
  const RC = .1;
  const franjas = (base, raya) => lienzo(512, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = raya; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 40, h); g.fillRect(0, h / 2 - 9, w, 18); });
  const sector = (base, raya) => lienzo(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = raya; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 128, i * PI, i * PI + PI / 2); g.fill(); } g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); });
  const cuerpos = CUERPOS.map(([id, nombre, color, z]) => {
    const g = grupo(0, RC, z, tabla), rueda = grupo(0, 0, 0, g), css = '#' + color.toString(16).padStart(6, '0');
    if (id === 'esfera') pon(new THREE.SphereGeometry(RC, 48, 32), fis(0xffffff, { map: franjas(css, '#fbeedb'), roughness: .18, clearcoat: 1 }), 0, 0, 0, rueda);
    else if (id === 'cilindro') { const geo = new THREE.CylinderGeometry(RC, RC, .15, 56).rotateX(PI / 2); pon(geo, [fis(color, { roughness: .3, clearcoat: .7 }), fis(0xffffff, { map: sector(css, '#f4ecd8'), roughness: .3 }), fis(0xffffff, { map: sector(css, '#f4ecd8'), roughness: .3 })], 0, 0, 0, rueda); pon(new THREE.BoxGeometry(.03, .004, .152), std(0xf4ecd8), 0, RC, 0, rueda); }
    else { const m = fis(color, { metalness: .55, roughness: .25, clearcoat: .8 }); pon(new THREE.CylinderGeometry(RC, RC, .13, 64, 1, true), Object.assign(m.clone(), { side: THREE.DoubleSide }), 0, 0, 0, rueda).rotation.x = PI / 2; for (const l of [-.065, .065]) pon(new THREE.TorusGeometry(RC - .006, .007, 10, 64), m, 0, 0, l, rueda); for (const a of [0, PI]) pon(new THREE.BoxGeometry(.028, .016, .132), std(0x8a2a1c), Math.cos(a) * (RC - .004), Math.sin(a) * (RC - .004), 0, rueda).rotation.z = a + PI / 2; }
    return { id, nombre, g, rueda, z, s: 0, t: null, css };
  });
  // marcador de tiempos
  const tablero = lienzo(1024, 560, () => { }), tg = grupo(XF - .95, 1.93, -.75);
  pon(caja(1.34, .76, .06, .015), hierro, 0, 0, -.036, tg);
  pon(new THREE.PlaneGeometry(1.28, .7), std(0x222222, { map: tablero, roughness: .6, emissive: 0xffffff, emissiveMap: tablero, emissiveIntensity: .55 }), 0, 0, .004, tg, false);
  for (const x of [-.6, .6]) barra(V(XF - .95 + x, mesaY, -.62), V(XF - .95 + x, 1.6, -.8), .018, acero);
  function pintarTablero() {
    const { g } = tablero.userData; g.fillStyle = '#10161a'; g.fillRect(0, 0, 1024, 560); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#e8f1f4'; g.font = '800 62px Figtree,sans-serif'; g.fillText(`Carrera  ·  θ = ${fmt(val.angulo, 0)}°`, 40, 62); g.fillStyle = '#31434c'; g.fillRect(40, 112, 944, 4);
    cuerpos.forEach((c, i) => { const y = 195 + i * 118; g.fillStyle = c.css; g.beginPath(); g.arc(84, y, 34, 0, 7); g.fill(); if (c.id === 'aro') { g.fillStyle = '#10161a'; g.beginPath(); g.arc(84, y, 21, 0, 7); g.fill(); }
      g.fillStyle = '#e8f1f4'; g.font = '700 66px Figtree,sans-serif'; g.fillText(c.nombre, 150, y); g.textAlign = 'right'; g.fillStyle = c.t === null ? '#5d7480' : '#8dffb8'; g.font = '700 68px ui-monospace,monospace'; g.fillText(c.t === null ? '— s' : fmt(c.t, 2) + ' s', 850, y); if (c.t !== null) { g.fillStyle = '#ffd46a'; g.font = '800 62px Figtree,sans-serif'; g.fillText(`${i + 1}.º`, 978, y); } g.textAlign = 'left'; });
    tablero.needsUpdate = true;
  }

  const mot = polvo(130, [8, 2.6, 4], 0xffe6b8, .006, .4); escena.add(mot);

  // ——— Estado ———
  const val = { modo: 'plataforma', brazos: 1, masa: 2, angulo: 15 };
  let L = 0, empujes = 0, ang = .35, bVis = 1, mVis = 2, aVis = 15, carrera = -1, t = 0, ganador = '', empujando = 9, avisoE = false, avisoM = false, avisoMasa = false, wAntes = 0, fase = 0;
  const camaras = { inicio: {}, plataforma: { pos: [.02, 4.1, 2.05], mira: [0, .72, .02], fov: 40 }, manos: { pos: [1.55, 1.55, 1.5], mira: [.34, 1.02, .08], fov: 36 }, rampa: { pos: [XF - .5, 1.95, 3.05], mira: [XF - .92, 1.13, -.15], fov: 40, ampMax: 1.55 } };
  function vistas() { Object.assign(camaras.inicio, val.modo === 'rampa' ? { pos: [XF - 1.7, 2.1, 3.6], mira: [XF - 1.0, 1.05, -.2], fov: 40, ampMax: 1.6 } : { pos: [.55, 1.72, 3.25], mira: [0, .9, 0], fov: 40, ampMax: 1.75 }); }
  vistas();
  const I = () => P.inercia(val.brazos, val.masa), w = () => L / I();

  function reiniciarCarrera() { carrera = -1; ganador = ''; for (const c of cuerpos) { c.s = 0; c.t = null; } pintarTablero(); }
  function ponerModo(m) {
    if (m !== 'plataforma' && m !== 'rampa' || m === val.modo) return;
    val.modo = m; vistas(); reiniciarCarrera(); if (m === 'plataforma') { L = 0; estA.fill(0); } esc.ir(camaras.inicio);
  }
  const poner = (k, v) => {
    if (k === 'empujar') {
      ponerModo('plataforma'); if (L >= P.L_MAX) { audio.efecto('error'); avisar('Ya gira muy rápido. Para detenerla, toca la base de la plataforma.', 4); return true; }
      L = P.empujar(L); empujes++; empujando = 0; audio.efecto('patada', .35); audio.tono?.(160, { d: .5, v: .08, hasta: 320, tipo: 'triangle' });
      if (!avisoE) { avisoE = true; avisar('Modelo sin roce: el momento angular L se mantiene hasta que alguien empuje o frene.', 5); }
      return true;
    }
    if (k === 'rampa') { ponerModo('rampa'); reiniciarCarrera(); carrera = 0; audio.efecto('clic'); audio.tono?.(660, { d: .2, v: .07 }); return true; }
    if (k === 'modo') { ponerModo(v); audio.efecto('toque'); return true; }
    if (k === 'brazos') {
      const antes = val.brazos; val.brazos = lim(+v, 0, 1); ponerModo('plataforma');
      if (L > 0 && val.brazos < antes - .2 && val.masa > 0 && !avisoM) { avisoM = true; avisar('Al acercar las pesas gira más rápido y la energía sube: ese trabajo lo hacen los músculos.', 6); }
      if (val.masa === 0 && !avisoMasa) { avisoMasa = true; avisar('Sin pesas el modelo no cambia: la masa de los brazos ya va incluida, simplificada, en I₀.', 6); }
      return true;
    }
    if (k === 'masa') { val.masa = lim(+v, 0, 5); ponerModo('plataforma'); return true; }
    if (k === 'angulo') { val.angulo = lim(+v, 5, 30); ponerModo('rampa'); reiniciarCarrera(); return true; }
  };

  function frenar() { if (L <= 0) return; L = 0; audio.efecto('rebote', .8); avisar('Frenaste la plataforma: el momento angular pasó al piso y a la Tierra.', 4); refrescar(); }

  // ——— Zonas tocables ———
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const zPersona = pon(new THREE.CylinderGeometry(.3, .3, 1.3, 12), invisible, 0, .85, 0), zBase = pon(new THREE.CylinderGeometry(.58, .58, .14, 16), invisible, 0, .07, 0), zRampa = pon(new THREE.BoxGeometry(2.4, 1.1, .9), invisible, XF - 1, 1.0, ZR);
  zPersona.castShadow = zBase.castShadow = zRampa.castShadow = false;
  const cual = ray => { const h = ray.intersectObjects([zPersona, zBase, zRampa], false)[0]; return !h ? undefined : h.object === zPersona ? 'persona' : h.object === zBase ? 'eje' : 'rampa'; };
  let arrastre = null; const plano = new THREE.Plane(), hit = V();

  function actualizar(dt) {
    const k = 1 - Math.exp(-dt * 6); bVis = mez(bVis, val.brazos, k); mVis = mez(mVis, val.masa, k); aVis = mez(aVis, val.angulo, k);
    empujando += dt;
    const Ivis = P.inercia(bVis, val.masa), om = L / Ivis; ang += om * dt; gira.rotation.y = ang; t += dt;
    const antes = fase; fase += om * dt; if (Math.floor(fase / (2 * PI)) !== Math.floor(antes / (2 * PI)) && om > .3 && val.modo === 'plataforma') audio.tono?.(240 + om * 30, { d: .12, v: .025, hasta: 180 + om * 20 });
    posarBrazos(bVis); formarPesas(mVis < .03 ? 0 : mVis);
    // la cabeza acompaña y sonríe más con la velocidad
    cabeza.rotation.y = Math.sin(t * .6) * .06 * (om < .5 ? 1 : .2); cabeza.rotation.x = .02 + Math.sin(t * .9) * .012; boca.scale.set(1 + lim(om / 14, 0, .25), 1 + lim(om / 9, 0, .5), 1);
    persona.scale.y = 1 + Math.sin(t * 1.6) * .0022;
    // estelas
    gira.updateMatrixWorld(true);
    estP.copyWithin(6, 0, (NE - 1) * 6); estA.copyWithin(2, 0, (NE - 1) * 2);
    brazos.forEach((br, i) => { br.mano.getWorldPosition(hit); estP[i * 3] = hit.x; estP[i * 3 + 1] = hit.y; estP[i * 3 + 2] = hit.z; estA[i] = om > .15 && val.masa > 0 ? lim(om / 3, 0, 1) : 0; });
    for (let i = 2; i < NE * 2; i++) estA[i] *= Math.exp(-dt * 3.2);
    geoE.attributes.position.needsUpdate = geoE.attributes.a.needsUpdate = true; uE.k.value = esc.r.getPixelRatio() * esc.h / 80;
    // radio, círculo y flechas
    const plat = val.modo === 'plataforma', br = brazos[1]; br.mano.getWorldPosition(hit);
    circulo.visible = plat && val.masa > 0; circulo.position.set(0, hit.y, 0); circulo.scale.set(br.r, 1, br.r);
    radioL.poner(V(0, hit.y, 0), V(hit.x, 0, hit.z), 1); radioL.visible = circulo.visible && camActual !== 'inicio';
    rotR.visible = radioL.visible; rotR.position.set(hit.x * .55, hit.y + .06, hit.z * .55);
    const hl = L / P.L_MAX; fL.poner(V(0, 1.58, 0), V(0, L > 0 ? .1 + hl * .55 : 0, 0), 1); fL.visible = plat && L > 0;
    rotL.visible = fL.visible; rotL.position.set(.11, 1.62 + (.1 + hl * .55) * .7, 0);
    formarArcos(om); aroW.rotation.y = ang; if (!plat) arcos.forEach(a => a.g.visible = false); rotW.visible = plat && om > .02; rotW.position.set(.66, .3, .28);
    wAntes = om;
    // rampa
    const th = aVis * RAD; tabla.rotation.z = -th;
    const xs = -1.55 * Math.cos(th), ys = 1.55 * Math.sin(th) - .05; sosten.scale.y = Math.max(.02, YF + ys - mesaY); sosten.position.set(XF + xs, mesaY + sosten.scale.y / 2, ZR); collar.position.set(XF + xs, mesaY + .06, ZR);
    if (carrera >= 0) {
      carrera += dt; let cambio = false;
      for (const c of cuerpos) {
        const tt = P.tiempoBajada(P.BETA[c.id], val.angulo);
        c.s = P.distancia(P.BETA[c.id], val.angulo, carrera);
        if (c.t === null && carrera >= tt) { c.t = tt; cambio = true; audio.efecto('rebote', .6); if (!ganador) { ganador = c.id; audio.efecto('logro'); avisar(`Ganó la ${c.nombre.toLowerCase()}: gasta menos energía en girar y le queda más para avanzar.`, 6); } }
      }
      if (cambio) { pintarTablero(); refrescar(); }
    }
    for (const c of cuerpos) { c.g.position.x = -P.LARGO + c.s; c.rueda.rotation.z = -c.s / RC; }
    compuerta.rotation.z = mez(compuerta.rotation.z, carrera >= 0 ? -2.3 : 0, 1 - Math.exp(-dt * 16));
    compuerta.position.x = -P.LARGO + RC + .014;
  }
  let camActual = 'inicio';
  actualizar(.016); reiniciarCarrera(); estA.fill(0);

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'persona', n: 'Persona con pesas', p: () => [-.42, 1.42, 0], cam: 'plataforma' },
      { id: 'eje', n: 'Eje de giro', p: () => [-.55, .16, .3], cam: 'plataforma' },
      { id: 'rampa', n: 'Carrera en la rampa', p: () => [XF - 1.75, YF + Math.sin(val.angulo * RAD) * 2 + .12, ZR + .35], cam: 'rampa' }],
    controles: [
      { id: 'modo', t: 'o', n: 'Experimento', op: [['plataforma', 'Plataforma'], ['rampa', 'Rampa']] },
      { id: 'brazos', t: 'r', n: 'Brazos abiertos', min: 0, max: 1, paso: .05, u: '', d: 2 },
      { id: 'masa', t: 'r', n: 'Pesa en cada mano', min: 0, max: 5, paso: .5, u: 'kg', d: 1 },
      { id: 'empujar', t: 'b', n: 'Empujar', pri: true },
      { id: 'rampa', t: 'b', n: 'Soltar en la rampa' },
      { id: 'angulo', t: 'r', n: 'Inclinación de la rampa', min: 5, max: 30, paso: 1, u: '°', d: 0 }],
    poner,
    estado() {
      const i = I(), om = L / i, [e, c, a] = cuerpos.map(x => x.t);
      return { modo: val.modo, brazos: val.brazos, masa: val.masa, I: i, w: om, rpm: P.rpm(om), L, Er: P.energia(L, i), empujes, ganador, t1: e, t2: c, t3: a, angulo: val.angulo };
    },
    lecturas() {
      if (val.modo === 'rampa') return [['Inclinación', `${fmt(val.angulo, 0)}°`], ...cuerpos.map(c => [`${c.nombre} (β = ${c.id === 'esfera' ? '2/5' : c.id === 'cilindro' ? '1/2' : '1'})`, c.t === null ? `a = ${fmt(P.aceleracion(P.BETA[c.id], val.angulo), 2)} m/s²` : `${fmt(c.t, 2)} s`]), ['Ganador', ganador ? cuerpos.find(c => c.id === ganador).nombre : 'suéltalos']];
      const i = I(), om = L / i;
      return [['Momento de inercia I', `${fmt(i, 2)} kg·m²`], ['Velocidad angular ω', `${fmt(om, 2)} rad/s`], ['Vueltas por minuto', `${fmt(P.rpm(om), 1)} rpm`], ['Momento angular L', `${fmt(L, 1)} kg·m²/s`], ['Energía de giro', `${fmt(P.energia(L, i), 1)} J`], ['Pesas al eje r', `${fmt(P.radio(val.brazos), 2)} m`]];
    },
    grafica: {
      titulo: 'Abrir o cerrar los brazos cambia ω', leyenda: [['I (inercia)', '#ffb05e'], ['ω (giro)', '#35d08a'], ['L (se conserva)', '#3fb8ff']],
      dibujar(g, w_, h) {
        const x = b => 8 + b * (w_ - 16), Imax = P.inercia(1, Math.max(val.masa, .001)), Imin = P.inercia(0, val.masa), wmax = L > 0 ? L / Imin : 1, Y = v => h - 14 - v * (h - 22);
        g.lineWidth = 2; const curva = (c, f) => { g.strokeStyle = c; g.beginPath(); for (let b = 0; b <= 1.001; b += .04) g.lineTo(x(b), Y(f(b))); g.stroke(); };
        curva('#ffb05e', b => P.inercia(b, val.masa) / Imax); if (L > 0) { curva('#35d08a', b => L / P.inercia(b, val.masa) / wmax * .95); curva('#3fb8ff', () => .6); }
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x(val.brazos), 4); g.lineTo(x(val.brazos), h - 14); g.stroke();
        g.font = '10px Figtree,sans-serif'; g.fillStyle = '#dfe8ff'; g.textAlign = 'left'; g.fillText('cerrados', 4, h - 3); g.textAlign = 'right'; g.fillText('abiertos', w_ - 4, h - 3); g.textAlign = 'left';
      }
    },
    alIr(c) { camActual = c; },
    presionar(ray) {
      const h = ray.intersectObjects(brazos.map(b => b.mano), true)[0]; if (!h || val.modo !== 'plataforma') return false;
      arrastre = { x: h.point.x, y: h.point.y, b: val.brazos }; const n = camara.getWorldDirection(V()); plano.setFromNormalAndCoplanarPoint(n, h.point);
      brazos[0].mano.getWorldPosition(hit); const otro = hit.distanceTo(h.point); brazos[1].mano.getWorldPosition(hit);
      arrastre.mano = hit.distanceTo(h.point) < otro ? brazos[1] : brazos[0]; audio.efecto('toque'); return true;
    },
    mover(ray) {
      if (!arrastre || !ray.ray.intersectPlane(plano, hit)) return;
      // cuánto se aleja el puntero del eje de giro
      const d = Math.hypot(hit.x, hit.z), b = lim((d - P.R_MIN) / (P.R_MAX - P.R_MIN), 0, 1); val.brazos = Math.round(b * 20) / 20; refrescar();
    },
    soltar() { if (arrastre) { arrastre = null; refrescar(); } },
    sobre: ray => !!cual(ray),
    tocar(ray) { const c = cual(ray); if (c === 'eje') frenar(); return c; },
    tick(dt, tt) { mot.userData.u.t.value = tt; actualizar(dt); }
  };
}
