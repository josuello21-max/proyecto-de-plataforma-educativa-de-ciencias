// Circuito sobre la mesa del laboratorio: tres bombillas en serie o en paralelo, con los electrones a la vista.
import { detallar, lienzo, texturaPunto, tubo, lim, mez, fmt, matriz } from '../motor/util.js'; import { polvo } from '../motor/cielo.js'; import { laboratorio, vidrio, torno } from '../motor/laboratorio.js'; import { resolverCircuito } from '../modelos/fisica.js';

const BX = [-1.55, .75, 3.05], BZ = -.55, COL = ['#ffb03a', '#59d0ff', '#9be36b'];

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L } = laboratorio(esc, escena); L.intensity = 2.5; escena.environmentIntensity = .62; esc.bloom.strength = .5; esc.bloom.radius = .55; esc.bloom.threshold = .95; esc.dof.uniforms.uAp.value = .55;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const laton = std(0xc9a14e, { metalness: 1, roughness: .28 }), acero = std(0xc8ccd0, { metalness: 1, roughness: .25 }), negro = std(0x141416, { roughness: .45 }), loza = new THREE.MeshPhysicalMaterial({ color: 0xece6da, roughness: .28, clearcoat: .8 });
  const madera = detallar(std(0x9a6532, { roughness: .4 }), { escala: 2, estirar: [.6, 3, 4], color2: 0x5a3416, contraste: 1.6, relieve: .02, extra: 'diffuseColor.rgb*=.85+.15*sin((vObj.z*14.+fbm(vObj*vec3(1.,1.,4.))*9.)*3.);' });
  const pon = (geo, mat, x, y, z, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const caja = (w, h, d, r = .05) => { const s = new THREE.Shape(), a = w / 2 - r * 1.6, b = d / 2 - r * 1.6; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); return new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelSize: r * .6, bevelThickness: r, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, -h / 2 + r, 0); };
  const tarjeta = (w, h, pw, ph) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, roughness: .65, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, transparent: true })); return { t, m, pintar(f) { const g = t.userData.g; g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; } }; };
  const texto = (g, s, x, y, px, color, peso = 700) => { g.fillStyle = color; g.font = `${peso} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

  const val = { V: 9, montaje: 'serie', R1: 20, R2: 30, R3: 50, sw: true }, puesta = [true, true, true]; let sol = { I: 0, Ib: [0, 0, 0], Vb: [0, 0, 0], Req: 100, P: 0 }, explicado = false;

  // ——— Batería de 9 V ———
  const bat = new THREE.Group(); bat.position.set(-4.15, 0, .75); bat.rotation.y = .22; escena.add(bat);
  pon(caja(1.5, 1.9, .9, .1), std(0x17181b, { roughness: .3, metalness: .5 }), 0, .95, 0, bat);
  const et = tarjeta(512, 640, 1.34, 1.68); et.m.position.set(0, .93, .462); bat.add(et.m);
  pon(caja(1.46, .08, .86, .03), acero, 0, 1.93, 0, bat);
  pon(torno([[0, 0], [.2, 0], [.2, .06], [.13, .08], [.13, .2], [.17, .23], [0, .24]], 28), laton, .36, 1.96, 0, bat);
  pon(torno([[0, 0], [.27, 0], [.27, .16], [.2, .17], [.2, .05], [0, .05]], 6), acero, -.36, 1.96, 0, bat);
  const signo = (s, x) => { const q = tarjeta(96, 96, .24, .24); q.pintar(g => texto(g, s, 48, 50, 90, s === '+' ? '#ff6a55' : '#dfe6ee')); q.m.position.set(x, 1.72, .475); bat.add(q.m); }; signo('+', .42); signo('−', -.42);
  bat.updateMatrixWorld(); const POS = bat.localToWorld(V3(.36, 2.2, 0)), NEG = bat.localToWorld(V3(-.36, 2.14, 0));

  // ——— Interruptor de cuchilla ———
  const SX = -2.05, SZ = 1.95;
  pon(caja(1.5, .16, .72, .06), loza, SX, .09, SZ);
  for (const s of [-.5, .5]) { pon(caja(.2, .12, .26, .02), laton, SX + s, .23, SZ); pon(torno([[0, 0], [.07, 0], [.07, .12], [0, .14]], 16), laton, SX + s, .2, SZ + .2); }
  for (const z of [-.09, .09]) pon(caja(.14, .26, .04, .012), laton, SX + .5, .36, SZ + z);
  const palanca = new THREE.Group(); palanca.position.set(SX - .5, .36, SZ); escena.add(palanca);
  pon(caja(1.1, .07, .1, .02), laton, .5, 0, 0, palanca); pon(new THREE.CylinderGeometry(.04, .04, .34, 14).rotateX(Math.PI / 2), acero, 0, 0, 0, palanca);
  pon(new THREE.CapsuleGeometry(.12, .34, 6, 20).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xc2271b, roughness: .25, clearcoat: 1 }), 1.24, .02, 0, palanca);

  // ——— Amperímetro de aguja ———
  const AX = 5.05, AZ = .9, amp = new THREE.Group(); amp.position.set(AX, 0, AZ); amp.rotation.y = -.3; escena.add(amp);
  pon(caja(1.7, 1.35, .7, .12), madera, 0, .68, 0, amp); const dial = tarjeta(512, 384, 1.44, 1.08); dial.m.position.set(0, .73, .365); amp.add(dial.m);
  const aguja = new THREE.Group(); aguja.position.set(0, .37, .4); amp.add(aguja); pon(new THREE.BoxGeometry(.018, .62, .012).translate(0, .31, 0), std(0xb01d10, { emissive: 0x701008 }), 0, 0, 0, aguja); pon(new THREE.CylinderGeometry(.07, .07, .05, 20).rotateX(Math.PI / 2), negro, 0, 0, 0, aguja);
  pon(new THREE.PlaneGeometry(1.5, 1.14), vidrio(0xffffff, .03), 0, .73, .45, amp).castShadow = false;
  let escalaA = .1;
  const pintarDial = () => dial.pintar((g, w, h) => { g.fillStyle = '#efe7d2'; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); const cx = w / 2, cy = h - 62; g.strokeStyle = '#1d1b16'; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20 - .5) * 1.8, r = i % 10 ? 232 : 214; g.lineWidth = i % 10 ? 2 : 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * 250, cy + Math.sin(a) * 250); g.stroke(); if (!(i % 10)) texto(g, fmt(escalaA * i / 20, escalaA < .3 ? 2 : 1), cx + Math.cos(a) * 180, cy + Math.sin(a) * 180, 38, '#1d1b16', 600); } texto(g, 'A', cx, cy - 86, 62, '#1d1b16', 800); texto(g, 'AMPERÍMETRO', cx, h - 24, 28, '#6a5f48'); });

  // ——— Bombillas ———
  const resortes = (x0) => { const p = []; for (let i = 0; i <= 140; i++) { const u = i / 140, a = u * Math.PI * 22; p.push([x0 - .2 + u * .4, .98 + Math.sin(a) * .045 + Math.sin(u * Math.PI) * .07, Math.cos(a) * .045]); } return tubo(p, .011, 300, 6); };
  const halo = texturaPunto(), bombillas = BX.map((x, i) => {
    pon(caja(1.25, .2, 1.05, .06), madera, x, .11, BZ);
    pon(torno([[0, 0], [.44, 0], [.44, .06], [.36, .1], [.34, .34], [.27, .36], [.25, .25], [0, .25]], 40), loza, x, .2, BZ);
    for (const s of [-1, 1]) { pon(torno([[0, 0], [.075, 0], [.075, .08], [.04, .09], [.04, .15], [0, .16]], 16), laton, x + s * .5, .2, BZ); pon(caja(.18, .03, .09, .01), laton, x + s * .42, .24, BZ); }
    const g = new THREE.Group(); g.position.set(x, .42, BZ); escena.add(g);
    const rosca = [[0, 0], [.16, 0], [.19, .03]]; for (let k = 0; k < 5; k++) rosca.push([.26, .07 + k * .065], [.232, .1 + k * .065]); rosca.push([.25, .42], [.2, .44], [0, .44]);
    pon(torno(rosca, 40), laton, 0, 0, 0, g);
    const vg = pon(torno([[.22, .42], [.23, .56], [.34, .74], [.52, .99], [.6, 1.26], [.57, 1.53], [.43, 1.75], [.22, 1.87], [0, 1.9]], 56), vidrio(0xfff6e8, .07), 0, 0, 0, g); vg.castShadow = false; vg.renderOrder = 3;
    pon(torno([[0, .42], [.13, .44], [.05, .62], [.035, .82], [0, .84]], 20), vidrio(0xddeeff, .25), 0, 0, 0, g).castShadow = false;
    for (const s of [-1, 1]) pon(tubo([[s * .03, .5, 0], [s * .07, .8, 0], [s * .2, .98, 0]], .012, 20, 6), acero, 0, 0, 0, g);
    const fm = std(0x2a2420, { metalness: .6, roughness: .4, emissive: 0xff7a18, emissiveIntensity: 0 }); pon(resortes(0), fm, 0, 0, 0, g);
    const sm = new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffa040, opacity: 0 }), s = new THREE.Sprite(sm); s.position.set(0, 1.08, 0); s.renderOrder = 4; g.add(s);
    const luz = new THREE.PointLight(0xffa04a, 0, 7, 1.7); luz.position.set(x, 1.5, BZ + .15); escena.add(luz);
    const rot = tarjeta(384, 176, .98, .45); rot.m.position.set(x, .25, BZ + .86); rot.m.rotation.x = -.55; escena.add(rot.m);
    const toque = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 2.3, 12), new THREE.MeshBasicMaterial({ visible: false })); toque.position.set(x, 1.3, BZ); toque.userData.i = i; escena.add(toque);
    return { g, fm, sm, s, luz, rot, toque, brillo: 0, flojo: 0 };
  });

  // ——— Cables: cada tramo sabe qué corriente lleva ———
  const goma = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .6, clearcoatRoughness: .3 }), rojo = goma(0x9c1c14), azul = goma(0x16171b), verde = goma(0x1c4f86);
  const redes = { serie: new THREE.Group(), paralelo: new THREE.Group() }, tramos = { serie: [], paralelo: [] };
  const cable = (red, pts, corriente, mat) => { const c = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V3(...p) : p.clone()), false, 'centripetal'); pon(new THREE.TubeGeometry(c, 90, .042, 10), mat, 0, 0, 0, redes[red]); for (const t of [0, 1]) pon(new THREE.SphereGeometry(.068, 14, 10), laton, ...c.getPoint(t).toArray(), redes[red]); const largo = c.getLength(), n = Math.round(largo / .36), pre = Array.from({ length: 161 }, (_, i) => c.getPointAt(i / 160)); tramos[red].push({ pre, n, largo, corriente, fase: 0 }); };
  const term = (i, s) => [BX[i] + s * .5, .33, BZ], entra = [SX - .5, .3, SZ + .2], sale = [SX + .5, .3, SZ + .2], A1 = [AX - .75, .14, AZ + .55], A2 = [AX + .35, .14, AZ + .78];
  const vuelta = [A2, [4.2, .06, 3.15], [1.5, .06, 2.95], [-1, .06, 3.2], [-3.4, .06, 2.7], [-5.1, .06, 1.9], [-5.45, .3, .5], [-5.05, 1.6, .5], [NEG.x - .15, 2.4, NEG.z], NEG];
  const ida = [POS, [POS.x + .1, 2.55, POS.z], [POS.x + .75, 1.7, POS.z + .3], [-3.1, .25, 1.75], [-3, .1, 2.15], entra];
  for (const r of ['serie', 'paralelo']) { escena.add(redes[r]); cable(r, ida, s => s.I, rojo); cable(r, vuelta, s => s.I, azul); }
  cable('serie', [sale, [-1.2, .06, 1.75], [-2.3, .06, 1], [-2.6, .07, .1], term(0, -1)], s => s.I, rojo);
  for (const i of [0, 1]) cable('serie', [term(i, 1), [BX[i] + .85, .07, BZ - .1], [BX[i] + 1.15, .06, BZ - .65], [BX[i + 1] - .85, .07, BZ - .15], term(i + 1, -1)], s => s.I, verde);
  cable('serie', [term(2, 1), [BX[2] + .95, .07, BZ], [BX[2] + 1.1, .06, .65], A1], s => s.I, verde);
  const J = BX.map(x => [x - .82, .09, -1.75]), K = BX.map(x => [x + .82, .09, 1]);
  cable('paralelo', [sale, [-1.45, .06, 1.6], [-2.55, .06, .8], [-2.75, .07, -1.1], J[0]], s => s.I, rojo);
  cable('paralelo', [J[0], [mez(J[0][0], J[1][0], .5), .08, -1.9], J[1]], s => s.Ib[1] + s.Ib[2], rojo);
  cable('paralelo', [J[1], [mez(J[1][0], J[2][0], .5), .08, -1.9], J[2]], s => s.Ib[2], rojo);
  for (let i = 0; i < 3; i++) { cable('paralelo', [J[i], [BX[i] - .85, .1, BZ - .55], term(i, -1)], s => s.Ib[i], verde); cable('paralelo', [term(i, 1), [BX[i] + .85, .1, BZ + .45], K[i]], s => s.Ib[i], verde); }
  cable('paralelo', [K[0], [mez(K[0][0], K[1][0], .5), .08, 1.15], K[1]], s => s.Ib[0], azul);
  cable('paralelo', [K[1], [mez(K[1][0], K[2][0], .5), .08, 1.15], K[2]], s => s.Ib[0] + s.Ib[1], azul);
  cable('paralelo', [K[2], [4.1, .07, 1.2], A1], s => s.I, azul);

  const NE = 260, elec = new THREE.InstancedMesh(new THREE.SphereGeometry(.054, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.05, 2.1) }), NE); elec.frustumCulled = false; escena.add(elec);
  const chispas = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(180), 3)), new THREE.PointsMaterial({ size: .1, map: halo, color: new THREE.Color(5, 3.5, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); chispas.frustumCulled = false; chispas.visible = false; escena.add(chispas); let tc = 0; const vc = Array.from({ length: 60 }, () => V3());

  // Útiles de la mesa: cuaderno con la ley de Ohm y bombillas de repuesto
  const cuad = tarjeta(384, 512, 1.5, 2); cuad.pintar((g, w, h) => { g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c2d8'; g.lineWidth = 2; for (let y = 60; y < h; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } texto(g, 'Ley de Ohm', w / 2, 70, 52, '#1c3f6e'); texto(g, 'V = I · R', w / 2, 170, 70, '#1d1b16'); texto(g, 'P = V · I', w / 2, 270, 56, '#1d1b16'); texto(g, 'serie: R₁+R₂+R₃', w / 2, 370, 36, '#8a3a1c'); texto(g, 'paralelo: 1/R = Σ 1/Rᵢ', w / 2, 425, 34, '#8a3a1c'); });
  cuad.m.rotation.set(-Math.PI / 2, 0, -.18); cuad.m.position.set(3.2, .012, 2.6); cuad.m.scale.setScalar(.72); cuad.m.receiveShadow = true; escena.add(cuad.m);
  const lapiz = pon(new THREE.CylinderGeometry(.05, .05, 1.5, 6).rotateZ(Math.PI / 2), std(0xe5a91f), 2.4, .07, 2.45); lapiz.rotation.y = .9;
  const mot = polvo(180, [13, 6, 7], 0xffe6b8, .025, .45); escena.add(mot);

  const resolver = () => {
    const R = [val.R1, val.R2, val.R3].map((r, i) => puesta[i] ? r : 1e12), sw = { a: 1, b: 2, R: val.sw ? 1e-6 : 1e12 }, f = { a: 1, b: 0, V: val.V }, serie = val.montaje === 'serie';
    const el = serie ? [f, sw, { a: 2, b: 3, R: R[0] }, { a: 3, b: 4, R: R[1] }, { a: 4, b: 0, R: R[2] }] : [f, sw, ...R.map(r => ({ a: 2, b: 0, R: r }))], r = resolverCircuito(serie ? 5 : 3, el);
    const limpio = x => Math.abs(x) < 1e-7 ? 0 : x, Ib = [0, 1, 2].map(i => limpio(r.I[2 + i])), I = limpio(serie ? r.I[2] : Ib[0] + Ib[1] + Ib[2]), on = [0, 1, 2].filter(i => puesta[i]);
    const Req = serie ? (on.length === 3 ? val.R1 + val.R2 + val.R3 : Infinity) : (on.length ? 1 / on.reduce((s, i) => s + 1 / R[i], 0) : Infinity);
    sol = { I, Ib, Vb: Ib.map((x, i) => puesta[i] ? x * R[i] : 0), Req, P: val.V * I };
    redes.serie.visible = serie; redes.paralelo.visible = !serie;
    bombillas.forEach((b, i) => b.rot.pintar((g, w, h) => { g.fillStyle = '#f3eddd'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 22); g.fill(); g.fillStyle = COL[i]; g.fillRect(4, 4, 18, h - 8); texto(g, `R${i + 1} = ${val['R' + (i + 1)]} Ω`, w / 2 + 8, 52, 50, '#1b1a17'); texto(g, puesta[i] ? `${fmt(Ib[i], 3)} A · ${fmt(sol.Vb[i], 1)} V` : 'floja', w / 2 + 8, 118, 40, puesta[i] ? '#47412f' : '#a1261a', 600); }));
    const e = [.1, .3, 1, 2, 5].find(m => I <= m) ?? 10; if (e !== escalaA) { escalaA = e; pintarDial(); }
  };
  const pintarBat = () => et.pintar((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9891c'); gr.addColorStop(.42, '#b4640f'); gr.addColorStop(.43, '#15161a'); gr.addColorStop(1, '#15161a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); texto(g, 'ISTMO', w / 2, 92, 92, '#141416', 800); texto(g, 'ALCALINA', w / 2, 180, 44, '#2a1804'); texto(g, `${fmt(val.V, val.V % 1 ? 1 : 0)} V`, w / 2, 420, 200, '#ffd36a', 800); texto(g, 'corriente continua', w / 2, 560, 40, '#b9bcc4', 500); });
  pintarDial(); pintarBat(); resolver();

  const cambiarSw = v => { if (val.sw === v) return; val.sw = v; resolver(); audio.efecto('clic'); if (v && sol.I > 0) { audio.efecto('chispa'); tc = .5; vc.forEach((p, i) => { chispas.geometry.attributes.position.setXYZ(i, SX + .5, .42, SZ); p.set(Math.random() - .5, Math.random(), Math.random() - .5).multiplyScalar(2.6); }); } };
  const aflojar = i => { puesta[i] = !puesta[i]; audio.efecto('clic'); resolver(); refrescar(); avisar(puesta[i] ? `Bombilla ${i + 1} otra vez en su sitio.` : val.montaje === 'serie' ? `Aflojaste la bombilla ${i + 1}: en serie hay un solo camino, así que se apagan todas.` : `Aflojaste la bombilla ${i + 1}: en paralelo las demás siguen encendidas, cada una tiene su camino.`, 6); };
  const tocables = [...bombillas.map(b => b.toque)], ray2 = ray => { const b = ray.intersectObjects(tocables)[0]; if (b) return { bomb: b.object.userData.i }; if (ray.intersectObject(palanca, true)[0]) return { sw: 1 }; if (ray.intersectObject(bat, true)[0]) return { id: 'bateria' }; };

  return {
    ambiente: 'electrico', valores: val,
    camaras: { inicio: { pos: [.2, 5.1, 9.1], mira: [.15, .9, .4], fov: 43, ampMax: 1.9 }, bateria: { pos: [-3.1, 3.8, 6.4], mira: [-3, .95, 1.1], fov: 40 }, bombillas: { pos: [.9, 3, 5.4], mira: [.75, 1.15, -.5], fov: 44 } },
    puntos: [{ id: 'bateria', n: 'Batería', p: [-4.15, 2.75, .75], cam: 'bateria' }, { id: 'interruptor', n: 'Interruptor', p: [SX, 1, SZ], cam: 'bateria' }, { id: 'bombilla', n: 'Bombilla', p: [BX[1], 2.65, BZ], cam: 'bombillas' }, { id: 'cable', n: 'Cable', p: [2.2, .3, 3], cam: 'bombillas' }],
    controles: [{ id: 'V', t: 'r', n: 'Voltaje de la fuente', min: 0, max: 12, paso: .5, u: 'V', d: 1 }, { id: 'montaje', t: 'o', n: 'Montaje', op: [['serie', 'Serie'], ['paralelo', 'Paralelo']] }, { id: 'R1', t: 'r', n: 'Resistencia 1', min: 5, max: 100, paso: 1, u: 'Ω', d: 0 }, { id: 'R2', t: 'r', n: 'Resistencia 2', min: 5, max: 100, paso: 1, u: 'Ω', d: 0 }, { id: 'R3', t: 'r', n: 'Resistencia 3', min: 5, max: 100, paso: 1, u: 'Ω', d: 0 }, { id: 'sw', t: 's', n: 'Interruptor cerrado' }],
    poner(id, v) { if (id === 'sw') { cambiarSw(!!v); return; } if (id === 'montaje') { val.montaje = v; audio.efecto('clic'); resolver(); return true; } val[id] = +v; if (id === 'V') pintarBat(); resolver(); },
    estado: () => ({ ...val, I: sol.I, Req: sol.Req, P: sol.P, b1: puesta[0], b2: puesta[1], b3: puesta[2], I1: sol.Ib[0], I2: sol.Ib[1], I3: sol.Ib[2] }),
    lecturas: () => [['Corriente total', fmt(sol.I, 3) + ' A'], ['Resistencia equivalente', Number.isFinite(sol.Req) ? fmt(sol.Req, 1) + ' Ω' : 'circuito abierto (∞)'], ['Potencia total', fmt(sol.P, 2) + ' W'], ['I₁ · I₂ · I₃', sol.Ib.map(x => fmt(x, 3)).join(' · ') + ' A'], ['V₁ · V₂ · V₃', sol.Vb.map(x => fmt(x, 1)).join(' · ') + ' V']],
    grafica: { titulo: 'Potencia de cada bombilla (W): más potencia, más brillo', leyenda: COL.map((c, i) => [`Bombilla ${i + 1}`, c]), dibujar(g, w, h) { const P = sol.Ib.map((x, i) => x * sol.Vb[i]), mx = Math.max(.5, ...P) * 1.18; g.font = '600 12px Figtree, sans-serif'; g.textAlign = 'center'; P.forEach((p, i) => { const x = w * (i + .5) / 3, a = (h - 22) * p / mx; g.fillStyle = COL[i]; g.fillRect(x - w * .09, h - 4 - a, w * .18, Math.max(a, 1)); g.fillStyle = '#fff'; g.fillText(fmt(p, 2) + ' W', x, h - 9 - a); }); } },
    tocar(ray) { const h = ray2(ray); if (!h) return; if (h.bomb !== undefined) return aflojar(h.bomb); if (h.sw) { cambiarSw(!val.sw); refrescar(); return; } return h.id; },
    sobre: ray => !!ray2(ray),
    tick(dt, t) {
      mot.userData.u.t.value = t;
      palanca.rotation.z += ((val.sw ? 0 : .95) - palanca.rotation.z) * (1 - Math.exp(-dt * 14));
      aguja.rotation.z += ((.9 - 1.8 * lim(sol.I / escalaA, 0, 1)) - aguja.rotation.z) * (1 - Math.exp(-dt * 7));
      bombillas.forEach((b, i) => {
        const P = sol.Ib[i] * sol.Vb[i], meta = puesta[i] ? Math.pow(lim(P / 4, 0, 1.5), .42) : 0; b.brillo += (meta - b.brillo) * (1 - Math.exp(-dt * 8)); b.flojo += ((puesta[i] ? 0 : 1) - b.flojo) * (1 - Math.exp(-dt * 7));
        b.g.position.y = .42 + b.flojo * .42; b.g.rotation.set(0, b.flojo * 5, b.flojo * .14);
        const k = b.brillo * (1 + .012 * Math.sin(t * 40 + i * 2)), c = b.fm.emissive; c.setRGB(1, mez(.09, .62, lim(k, 0, 1)), mez(.01, .3, lim(k * k, 0, 1))); b.fm.emissiveIntensity = k > .01 ? .4 + k * k * 11 : 0;
        b.sm.color.copy(c); b.sm.opacity = lim(k * .55, 0, .62); b.s.scale.setScalar(.6 + k * 2.1); b.luz.color.copy(c); b.luz.intensity = k * k * 11;
      });
      // Los electrones van del polo negativo al positivo: al revés que la corriente convencional.
      let n = 0; const red = tramos[val.montaje];
      for (const tr of red) { const I = tr.corriente(sol); tr.fase = (tr.fase - dt * (I > 0 ? .18 + 2.6 * Math.sqrt(I) : 0) / tr.largo + 1) % 1; for (let i = 0; i < tr.n && n < NE; i++) { const u = ((i / tr.n + tr.fase) % 1) * 160, j = Math.min(159, Math.floor(u)), a = tr.pre[j], b = tr.pre[j + 1], f = u - j; elec.setMatrixAt(n++, matriz(mez(a.x, b.x, f), mez(a.y, b.y, f) + .012, mez(a.z, b.z, f), 0, 0, 0, I > 0 ? 1 : .74)); } }
      elec.count = n; elec.instanceMatrix.needsUpdate = true; elec.material.color.setRGB(...(sol.I > 0 ? [.3, 1.05, 2.1] : [.13, .28, .42]));
      if (tc > 0) { tc -= dt; const p = chispas.geometry.attributes.position; vc.forEach((v, i) => { v.y -= 8 * dt; p.setXYZ(i, p.getX(i) + v.x * dt, Math.max(.05, p.getY(i) + v.y * dt), p.getZ(i) + v.z * dt); }); p.needsUpdate = true; chispas.material.opacity = tc * 2; } chispas.visible = tc > 0;
      if (!explicado && sol.I > 0 && t > 2.5) { explicado = true; avisar('Los puntos azules son electrones: van del polo − al +. Su velocidad está muy exagerada para que puedas verla. Toca una bombilla para aflojarla.', 8); }
    }
  };
}
