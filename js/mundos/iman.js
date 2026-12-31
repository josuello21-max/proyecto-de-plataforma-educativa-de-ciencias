// Imanes, electroimanes y generador sobre la mesa del laboratorio: limaduras vivas, brújula, bobina de cobre, clavos y turbina.
import { lim, mez, suave, fmt, lienzo, matriz, unir, azar, detallar, texturaPunto, tubo } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as M from '../modelos/iman.js';

const U = 30;                        // unidades de escena por metro (1 cm = 0.3)
const CX = -1.8, H = M.LARGO * U / 2, YE = 1.45, YI = .27; // centro, media longitud, altura del eje (electroimán, imán)
const FUENTES = { manual: 'A mano', agua: 'Agua', viento: 'Viento' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L } = laboratorio(esc, escena); L.intensity = 2.3; L.position.set(-3.5, 11, 6); escena.traverse(o => { if (o.material?.color?.getHex() === 0xe9e4d6) o.castShadow = false; }); escena.environmentIntensity = .7; esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .3; esc.bloom.threshold = .95; esc.fin.uniforms.uVin.value = .5;
  const val = { modo: 'iman', I: 1, vueltas: 100, nucleo: true, vel: 1, d: 8, fuente: 'manual' };
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(21);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .7, ...o });
  const cobre = std(0xc4561a, { metalness: 1, roughness: .26, envMapIntensity: 1.25 }), laton = std(0xd1a957, { metalness: 1, roughness: .26 }), acero = std(0xc4c9d0, { metalness: 1, roughness: .28 }), hierro = fis(0x9298a2, { metalness: .9, roughness: .4, clearcoat: .2 }), negro = fis(0x15161a, { roughness: .4 }), rojoG = fis(0xb21f14), azulG = fis(0x1b3f86), blanco = fis(0xe9e5da, { roughness: .45 });
  const madera = detallar(std(0x8a5a2e, { roughness: .42 }), { escala: 2, estirar: [.6, 3, 4], color2: 0x4e2c12, contraste: 1.6, relieve: .02 });
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (padre = escena, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const texto = (g, s, x, y, px, color, peso = 700) => { g.fillStyle = color; g.font = `${peso} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const tarjeta = (w, h, pw, ph, o = {}) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, roughness: .65, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, transparent: true, ...o })); return { t, m, pintar(f) { const g = t.userData.g; g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; } }; };

  // ——— Imán de barra ———
  function barra(padre) {
    const g = grupo(padre);
    for (const s of [1, -1]) {
      pon(new THREE.BoxGeometry(H - .004, .48, .5), fis(s > 0 ? 0xb8241a : 0x23539c, { roughness: .28, clearcoat: 1 }), s * H / 2, 0, 0, g);
      const letra = tarjeta(128, 128, .42, .42); letra.pintar(c => texto(c, s > 0 ? 'N' : 'S', 64, 68, 104, '#fff', 800));
      const l1 = letra.m; l1.position.set(s * H * .62, 0, .252); g.add(l1); const l2 = l1.clone(); l2.position.set(s * H * .62, .242, 0); l2.rotation.x = -Math.PI / 2; g.add(l2);
    }
    return g;
  }
  const imanFijo = barra(escena); imanFijo.position.set(CX, YI, 0);

  // ——— Cartulina y limaduras ———
  const carta = grupo();
  const papel = pon(new THREE.BoxGeometry(7.4, .016, 5), detallar(std(0xbdb7a6, { roughness: .9 }), { escala: 14, color2: 0xa9a292, contraste: .7, relieve: .004 }), CX, .008, 0, carta); papel.castShadow = false;
  const NL = 5200, limas = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1).scale(.062, .014, .014), std(0x34363c, { metalness: .85, roughness: .45 }), NL); limas.receiveShadow = true; limas.frustumCulled = false; carta.add(limas);
  const lm = [];
  for (let i = 0; lm.length < NL && i < 40000; i++) {
    const col = 92, x = (lm.length % col + R()) / col * 7.1 - 3.55, z = (Math.floor(lm.length / col) + R()) / Math.ceil(NL / col) * 4.75 - 2.375;
    // destino: la cadena de la línea de campo más cercana (función de corriente constante)
    let px = x, pz = z; const rho = Math.abs(z), paso = .15, meta = Math.round(M.corriente(x, rho, H) / paso) * paso; let pr = rho;
    for (let k = 0; k < 3; k++) { const e = 1e-4, f = M.corriente(px, pr, H) - meta, gx = (M.corriente(px + e, pr, H) - M.corriente(px - e, pr, H)) / (2 * e), gr = (M.corriente(px, pr + e, H) - M.corriente(px, pr - e, H)) / (2 * e), g2 = gx * gx + gr * gr; if (g2 < 1e-6) break; let dx = -f * gx / g2, dr = -f * gr / g2; const l = Math.hypot(dx, dr); if (l > .09) { dx *= .09 / l; dr *= .09 / l; } px += dx; pr = Math.max(0, pr + dr); }
    pz = pr * (z < 0 ? -1 : 1); px += (R() - .5) * .06; pz += (R() - .5) * .06;
    lm.push({ x, z, px, pz, cx: x, cz: z, a: R() * 6.283, a0: R() * 6.283, s: .65 + R() * 1.0, m: R(), alza: R() });
  }
  let campoVisible = 1, agitar = 0, limasVivas = 3;
  const bUnidad = () => val.modo === 'iman' ? 200 : Math.abs(bActual());
  function moverLimas(dt) {
    if (limasVivas <= 0) return; limasVivas -= dt; const k = 1 - Math.exp(-dt * 7), B = bUnidad();
    for (let i = 0; i < NL; i++) {
      const p = lm[i], [bx, bz] = M.campoPolos(p.cx, p.cz, H), f = Math.hypot(bx, bz), fuerza = B > .01 ? lim((Math.log10(B * f) + .15 + p.m * .35 - .17) / 1.1, 0, 1) : 0;
      const tx = mez(p.x, p.px, suave(.15, .8, fuerza)), tz = mez(p.z, p.pz, suave(.15, .8, fuerza));
      p.cx += (tx - p.cx) * k * .6; p.cz += (tz - p.cz) * k * .6;
      let obj = fuerza > 0 ? Math.atan2(bz, bx) : p.a0; let dif = obj - p.a0; dif = Math.atan2(Math.sin(2 * dif), Math.cos(2 * dif)) / 2; obj = p.a0 + dif * suave(0, .55, fuerza);
      let d = obj - p.a; d = Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2; p.a += d * k * (.4 + fuerza);
      const bajo = Math.abs(p.cx) < H + .06 && Math.abs(p.cz) < .3 && val.modo === 'iman', polo = suave(1.5, 6, f) * fuerza;
      limas.setMatrixAt(i, matriz(CX + p.cx, bajo ? -.2 : .03 + polo * p.alza * .05 + (agitar > 0 ? Math.abs(Math.sin(i + agitar * 30)) * agitar * .25 : 0), p.cz, 0, -p.a - (p.m - .5) * .3, polo * p.alza * 1.1, p.s * (1 + polo * .3), p.s, p.s));
    }
    limas.instanceMatrix.needsUpdate = true;
  }
  const zCarta = pon(new THREE.BoxGeometry(7.4, .05, 5), invisible, CX, .02, 0, carta); zCarta.castShadow = false;

  // ——— Líneas de campo en 3D ———
  const uL = { t: { value: 0 }, op: { value: 1 }, dir: { value: 1 } };
  const matLinea = new THREE.ShaderMaterial({ defines: {}, transparent: true, depthWrite: false, uniforms: { ...uL, c: { value: new THREE.Color(.02, .55, 1.1) } }, vertexShader: 'attribute float largo;varying float s;varying vec3 w;void main(){s=uv.x*largo;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,op,dir;uniform vec3 c;varying float s;varying vec3 w;void main(){float f=fract(s*1.7-t*dir*.8);float d=smoothstep(.0,.55,f)*smoothstep(.75,.65,f);float lej=1.-smoothstep(2.2,3.9,length(vec3((w.x+1.8)*.8,w.y-.6,w.z)));gl_FragColor=vec4(c*(.75+d*1.3),op*(.28+.62*d)*lej);}' });
  const perfiles = [];
  for (const grado of [24, 48, 72, 98, 128]) {
    let x = H + Math.cos(grado * Math.PI / 180) * .12, r = Math.sin(grado * Math.PI / 180) * .12; const p = [[H, 0], [x, r]];
    for (let i = 0; i < 700; i++) {
      const [ax, ar] = M.campoPolos(x, r, H), al = Math.hypot(ax, ar), [bx, br] = M.campoPolos(x + ax / al * .025, r + ar / al * .025, H), bl = Math.hypot(bx, br);
      x += bx / bl * .05; r += br / bl * .05; p.push([x, r]); if (Math.hypot(x + H, r) < .1) { p.push([-H, 0]); break; } if (Math.abs(x) > 3.9 || r > 2.35) break;
    }
    const llego = p.at(-1)[0] === -H && p.at(-1)[1] === 0; perfiles.push(p); if (!llego) perfiles.push(p.map(([a, b]) => [-a, b]).reverse());
  }
  function lineas(azimuts) {
    const g = grupo();
    for (const p of perfiles) for (const az of azimuts) {
      const c = Math.cos(az * Math.PI / 180), s = Math.sin(az * Math.PI / 180), pts = []; for (let i = 0; i < p.length; i += 3) pts.push(V(p[i][0], p[i][1] * s, p[i][1] * c)); pts.push(V(p.at(-1)[0], p.at(-1)[1] * s, p.at(-1)[1] * c));
      const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, Math.min(160, pts.length * 2), .011, 5), l = curva.getLength(); geo.setAttribute('largo', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(l), 1));
      const m = new THREE.Mesh(geo, matLinea); m.renderOrder = 2; g.add(m);
    }
    return g;
  }
  const lineasI = lineas([4, 40, 90, 140, 176]), lineasE = lineas([0, 60, 120, 180, 240, 300]);

  // ——— Brújula ———
  const bru = grupo(), bloque = pon(new THREE.BoxGeometry(.95, 1, .95), madera, 0, .5, 0, bru), caja = grupo(bru);
  pon(torno([[0, 0], [.6, 0], [.62, .04], [.62, .2], [.56, .22], [.55, .09], [0, .09]], 56), laton, 0, 0, 0, caja);
  const rosa = lienzo(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#f4efdd'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.strokeStyle = '#2a261d'; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, r = i % 9 ? 228 : 205; g.lineWidth = i % 9 ? 3 : 7; g.beginPath(); g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); g.lineTo(c + Math.cos(a) * 248, c + Math.sin(a) * 248); g.stroke(); } texto(g, 'N', c, 80, 78, '#b01e12', 800); texto(g, 'S', c, w - 80, 62, '#1d1b16', 800); texto(g, 'E', w - 80, c, 62, '#1d1b16', 800); texto(g, 'O', 80, c, 62, '#1d1b16', 800); });
  const dial = pon(new THREE.CircleGeometry(.55, 56), std(0xffffff, { map: rosa, roughness: .7 }), 0, .095, 0, caja); dial.rotation.x = -Math.PI / 2;
  const aguja = grupo(caja, 0, .15, 0);
  for (const s of [1, -1]) { const m = pon(new THREE.ConeGeometry(.075, .5, 4).rotateZ(-Math.PI / 2).translate(.25, 0, 0).scale(1, .3, 1), s > 0 ? fis(0xd8261a, { emissive: 0x5a0a04 }) : fis(0x2d3a55, { metalness: .5 }), 0, 0, 0, aguja); m.rotation.y = s > 0 ? 0 : Math.PI; }
  pon(new THREE.SphereGeometry(.045, 14, 10), laton, 0, .02, 0, aguja);
  pon(new THREE.SphereGeometry(.575, 40, 12, 0, 6.29, 0, .55).translate(0, -.49, 0).scale(1, .9, 1), vidrio(0xffffff, .04), 0, .22, 0, caja).castShadow = false;
  const zBru = pon(new THREE.CylinderGeometry(.75, .75, .6, 16), invisible, 0, .2, 0, caja); zBru.castShadow = false;
  let ang = Math.PI / 2, vang = 0, yBru = 0;
  const xBru = () => CX + H + val.d * U / 100 + .0;

  // ——— Bobina ———
  const bobina = grupo(escena, CX, YE, 0);
  const carrete = grupo(bobina); const pvc = fis(0x2b2e36, { transparent: true, opacity: .55, roughness: .3, depthWrite: false, side: THREE.DoubleSide });
  const tc = new THREE.Mesh(new THREE.CylinderGeometry(.53, .53, 2 * H + .12, 48, 1, true).rotateZ(Math.PI / 2), pvc); tc.renderOrder = 1; carrete.add(tc);
  for (const s of [-1, 1]) pon(new THREE.LatheGeometry([[.53, -.05], [.92, -.05], [.95, 0], [.92, .05], [.53, .05]].map(p => new THREE.Vector2(...p)), 56).rotateZ(Math.PI / 2), negro, s * (H + .08), 0, 0, carrete);
  const hilo = new THREE.Mesh(new THREE.BufferGeometry(), cobre); hilo.castShadow = hilo.receiveShadow = true; bobina.add(hilo);
  let curvaHilo = null, vueltasDib = 0;
  function enrollar() {
    const hueco = val.modo === 'generador' && val.fuente === 'manual', n = Math.round(hueco ? 9 + 12 * lim((val.vueltas - 10) / 490, 0, 1) : 12 + 34 * lim((val.vueltas - 10) / 490, 0, 1)), clave = hueco ? -n : n; carrete.children[0].visible = !hueco; if (clave === vueltasDib) return; vueltasDib = clave;
    const capas = n > 30 ? 2 : 1, porCapa = Math.ceil(n / capas), largo = 2 * H - .1;
    class Helice extends THREE.Curve { getPoint(u, o = V()) { const v = u * capas, c = Math.min(capas - 1, Math.floor(v)), f = v - c, x = (c % 2 ? .5 - f : f - .5) * largo, a = u * porCapa * capas * 2 * Math.PI, r = .59 + c * .085; return o.set(x, Math.cos(a) * r, Math.sin(a) * r); } }
    curvaHilo = new Helice(); curvaHilo.arcLengthDivisions = 1; hilo.geometry.dispose();
    const seg = porCapa * capas * 30, lados = 8, rad = hueco ? .034 : Math.min(.058, largo / porCapa * .49), P = [], N = [], I = [], a = V(), t = V(), n1 = V(), n2 = V(), rd = V();
    for (let i = 0; i <= seg; i++) { const u = i / seg; curvaHilo.getPoint(u, a); curvaHilo.getPoint(Math.min(1, u + .2 / seg), t).sub(curvaHilo.getPoint(Math.max(0, u - .2 / seg), rd)).normalize(); rd.set(0, a.y, a.z).normalize(); n1.copy(rd).addScaledVector(t, -rd.dot(t)).normalize(); n2.crossVectors(t, n1); for (let j = 0; j <= lados; j++) { const g = j / lados * 6.2832, c = Math.cos(g), s = Math.sin(g), x = n1.x * c + n2.x * s, y = n1.y * c + n2.y * s, z = n1.z * c + n2.z * s; N.push(x, y, z); P.push(a.x + x * rad, a.y + y * rad, a.z + z * rad); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const p = i * (lados + 1) + j, q = p + lados + 1; I.push(p, q, p + 1, q, q + 1, p + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); hilo.geometry = g;
  }
  const cuentas = new THREE.InstancedMesh(new THREE.SphereGeometry(.043, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1, 2) }), 36); cuentas.frustumCulled = false; bobina.add(cuentas);
  // soportes
  const soportes = grupo(escena, CX, 0, 0);
  for (const s of [-1, 1]) { pon(new THREE.BoxGeometry(.2, .12, 1.5), madera, s * (H + .08), .09, 0, soportes); pon(new THREE.BoxGeometry(.14, YE - .9, .5), madera, s * (H + .08), (YE - .9) / 2 + .1, 0, soportes); }
  // núcleo de hierro
  const nucleo = grupo();
  pon(new THREE.CylinderGeometry(.4, .4, 2 * H + 1.2, 40).rotateZ(Math.PI / 2), hierro, 0, 0, 0, nucleo);
  for (const s of [-1, 1]) pon(new THREE.CylinderGeometry(.34, .4, .05, 40).rotateZ(-s * Math.PI / 2), acero, s * (H + .625), 0, 0, nucleo);
  let tNuc = 1;
  const marcaPolo = [1, -1].map(s => { const t = tarjeta(128, 128, .5, .5, { emissiveIntensity: .2, depthWrite: false }); t.m.position.set(CX + s * (H + .5), YE + 1.2, 0); escena.add(t.m); return { ...t, s }; });
  let poloPintado = '?';
  const pintarPolos = () => { const p = val.modo === 'electroiman' ? M.polo(val.I) : ''; if (p === poloPintado) return; poloPintado = p; for (const q of marcaPolo) { const l = !p ? '' : q.s > 0 ? p : p === 'N' ? 'S' : 'N'; q.m.visible = !!l; q.pintar(g => { g.fillStyle = l === 'N' ? '#c0281c' : '#22589f'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); texto(g, l, 64, 69, 78, '#fff', 800); }); } };

  // ——— Fuente de alimentación ———
  const FX = CX + 3.3, FZ = -2.3, fuente = grupo(escena, FX, 0, FZ); fuente.rotation.y = -.15;
  pon(new THREE.BoxGeometry(2.5, 1.25, .9), fis(0x39414d, { metalness: .5, roughness: .4 }), 0, .66, 0, fuente); pon(new THREE.BoxGeometry(2.4, 1.15, .04), blanco, 0, .66, .46, fuente);
  const lcd = tarjeta(512, 192, 1.5, .56, { emissiveIntensity: 1, color: 0x000000 }); lcd.m.position.set(-.35, .91, .485); fuente.add(lcd.m);
  const perilla = grupo(fuente, .84, .9, .5); pon(new THREE.CylinderGeometry(.22, .24, .18, 32).rotateX(Math.PI / 2), negro, 0, 0, .08, perilla); pon(new THREE.BoxGeometry(.035, .18, .02), blanco, 0, .1, .18, perilla);
  for (const [x, m] of [[-.55, rojoG], [.2, negro]]) pon(new THREE.CylinderGeometry(.1, .1, .14, 24).rotateX(Math.PI / 2), m, x, .35, .53, fuente);
  const cables = (padre, pts, mat, r = .045) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'); pon(new THREE.TubeGeometry(c, 80, r, 10), mat, 0, 0, 0, padre); return c; };
  const redE = grupo(); fuente.updateMatrixWorld(); const borne = x => fuente.localToWorld(V(x, .35, .62)).toArray(), bR = borne(-.55), bN = borne(.2);
  const cr = cables(redE, [bR, [bR[0] - .4, .07, bR[2] + .55], [CX + .9, .06, -1.55], [CX - 1, .07, -1.35], [CX - H - .25, .5, -.55], [CX - H + .06, YE - .6, -.02]], rojoG);
  const cn = cables(redE, [[CX + H - .06, YE - .6, -.02], [CX + H + .3, .5, -.55], [CX + H + .6, .07, -.95], [bN[0] - .25, .06, bN[2] + .6], bN], negro);
  const bolas = new THREE.InstancedMesh(new THREE.SphereGeometry(.062, 10, 8), cuentas.material, 40); bolas.frustumCulled = false; redE.add(bolas);

  // ——— Clavos ———
  const geoClavo = unir([{ geo: new THREE.CylinderGeometry(.022, .022, .44, 10), m: matriz(0, .06, 0) }, { geo: new THREE.ConeGeometry(.022, .08, 10).rotateX(Math.PI), m: matriz(0, -.2, 0) }, { geo: new THREE.CylinderGeometry(.06, .06, .025, 14), m: matriz(0, .29, 0) }]);
  const clav = new THREE.InstancedMesh(geoClavo, std(0xaeb4bc, { metalness: 1, roughness: .34 }), 40); clav.castShadow = clav.receiveShadow = true; clav.frustumCulled = false; escena.add(clav);
  const bandeja = grupo(escena, CX - 2.45, 0, .75); pon(torno([[0, 0], [.86, 0], [.96, .14], [.92, .15], [.84, .04], [0, .04]], 48), fis(0x2f5d8a, { metalness: .4 }), 0, 0, 0, bandeja);
  const cl = Array.from({ length: 40 }, (_, i) => { const a = R() * 6.283, r = Math.sqrt(R()) * .6; return { t: 0, p: V(CX - 2.45 + Math.cos(a) * r, .1 + (i % 4) * .025, .75 + Math.sin(a) * r), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, R() * 6.283, 'XYZ')), f: R() * 6.28 }; });
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = V(), uno = V(1, 1, 1), ARR = V(0, 1, 0), dir = V();
  function moverClavos(dt, t) {
    const electro = val.modo === 'electroiman', n = electro ? M.clavos(Math.abs(bActual())) : 0, cara = CX - H - (val.nucleo ? .66 : .1);
    let cayo = 0, subio = 0;
    for (let i = 0; i < 40; i++) {
      const c = cl[i], meta = i < n ? 1 : 0, antes = c.t; c.t = lim(c.t + (meta ? 1 : -1) * dt * (meta ? 2.6 : 2) * (.7 + (i % 5) * .15), 0, 1); if (antes < 1 && c.t === 1) subio++; if (antes > 0 && c.t === 0) cayo++;
      const nivel = Math.floor(i / 15), a = i * 2.39996, r = .34 * Math.sqrt(((i % 15) + .5) / 15) + nivel * .04;
      // cada clavo cuelga de la cara del polo siguiendo el campo y un poco vencido por su peso
      dir.set(-.65, -.85 - nivel * .4 + Math.sin(a) * .45, Math.cos(a) * .55).normalize();
      pp.set(cara - nivel * .24, YE - .06 + Math.sin(a) * r - nivel * .2, Math.cos(a) * r).addScaledVector(dir, .34);
      const k = suave(0, 1, c.t); qq.setFromUnitVectors(ARR, dir.negate()); qq.slerp(c.q, 1 - k); pp.lerp(c.p, 1 - k); pp.y += Math.sin(Math.PI * k) * .35;
      clav.setMatrixAt(i, mm.compose(pp, qq, uno.set(1.7, 1.4, 1.7)));
    }
    clav.instanceMatrix.needsUpdate = true; if (subio) audio.efecto('clic'); if (cayo > 2) audio.efecto('toque');
  }

  // ——— Generador: imán a mano ———
  const movil = grupo(); const imanM = barra(movil);
  pon(new THREE.CylinderGeometry(.075, .075, 1.2, 16).rotateZ(Math.PI / 2), acero, -H - .6, 0, 0, movil); pon(new THREE.CapsuleGeometry(.17, .4, 8, 20), rojoG, -H - 1.3, 0, 0, movil);
  // ——— Turbina (agua o viento) con disco de imanes ———
  const turb = grupo(escena, CX, YE, 0); turb.rotation.y = .78;
  const eje = pon(new THREE.CylinderGeometry(.07, .07, 2.05, 16).rotateZ(Math.PI / 2), acero, -2.35, 0, 0, turb); eje.userData.id = 'generador';
  const rotor = grupo(turb, -1.55, 0, 0); pon(new THREE.CylinderGeometry(.86, .86, .1, 48).rotateZ(Math.PI / 2), acero, 0, 0, 0, rotor);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; pon(new THREE.CylinderGeometry(.19, .19, .14, 28).rotateZ(Math.PI / 2), i % 2 ? azulG : rojoG, .11, Math.cos(a) * .6, Math.sin(a) * .6, rotor); }
  for (const x of [-2.35]) { pon(new THREE.CylinderGeometry(.17, .17, .26, 24).rotateZ(Math.PI / 2), negro, x, 0, 0, turb); pon(new THREE.BoxGeometry(.22, YE, .22), madera, x, -YE / 2, 0, turb); pon(new THREE.BoxGeometry(.6, .12, 1), madera, x, -YE + .06, 0, turb); }
  const rueda = grupo(turb, -3.1, 0, 0), paletas = grupo(rueda), aspas = grupo(rueda);
  for (const x of [-.22, .22]) pon(new THREE.TorusGeometry(1.02, .05, 10, 64).rotateY(Math.PI / 2), madera, x, 0, 0, paletas);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = grupo(paletas); b.rotation.x = a; pon(new THREE.BoxGeometry(.46, .42, .045), cobre, 0, 1.04, 0, b); pon(new THREE.BoxGeometry(.05, 1, .06), madera, -.22, .5, 0, b); pon(new THREE.BoxGeometry(.05, 1, .06), madera, .22, .5, 0, b); }
  pon(new THREE.CylinderGeometry(.2, .2, .56, 24).rotateZ(Math.PI / 2), laton, 0, 0, 0, rueda);
  const forma = new THREE.Shape(); forma.moveTo(-.07, .15); forma.bezierCurveTo(-.36, .55, -.24, 1.05, -.05, 1.32); forma.bezierCurveTo(.08, 1.36, .14, 1.2, .14, 1); forma.lineTo(.08, .15);
  const geoAspa = new THREE.ExtrudeGeometry(forma, { depth: .03, bevelEnabled: true, bevelSize: .015, bevelThickness: .012, bevelSegments: 2 }).rotateY(Math.PI / 2);
  for (let i = 0; i < 3; i++) { const b = grupo(aspas); b.rotation.x = i * 2.0944; pon(geoAspa, blanco, 0, 0, 0, b).rotation.y = .35; }
  // canal y caño de agua
  const hidro = grupo(turb);
  const pileta = fis(0x6a6f76, { metalness: .6, roughness: .45 });
  pon(new THREE.BoxGeometry(1, .06, 3), pileta, -3.1, -YE + .04, 0, hidro); for (const z of [-1.5, 1.5]) pon(new THREE.BoxGeometry(1, .26, .06), pileta, -3.1, -YE + .14, z, hidro); for (const x of [-3.6, -2.6]) pon(new THREE.BoxGeometry(.06, .26, 3), pileta, x, -YE + .14, 0, hidro);
  const aguaMat = fis(0x3d9be0, { transparent: true, opacity: .62, roughness: .04, emissive: 0x0c3a66, emissiveIntensity: .6, depthWrite: false });
  pon(new THREE.BoxGeometry(.9, .09, 2.9), aguaMat, -3.1, -YE + .12, 0, hidro).castShadow = false;
  cables(hidro, [[-3.1, 2.15, -2.3], [-3.1, 2.15, -1.45], [-3.1, 1.95, -.95], [-3.1, 1.7, -.82]], acero, .13);
  pon(new THREE.CylinderGeometry(.09, .09, 2.15 + YE, 14), acero, -3.1, (2.15 - YE) / 2, -2.3, hidro);
  const chorro = new THREE.Mesh(new THREE.CylinderGeometry(.09, .06, 1, 16, 1, true).translate(0, -.5, 0), aguaMat); chorro.position.set(-3.1, 1.66, -.8); hidro.add(chorro);
  const NG = 260, gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(.062, 8, 6), aguaMat, NG); gotas.frustumCulled = false; hidro.add(gotas);
  const gs = Array.from({ length: NG }, () => ({ u: R(), x: R() - .5, z: R() - .5, v: R() }));
  const NV = 90, soplo = new THREE.InstancedMesh(new THREE.BoxGeometry(.55, .012, .012), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.3, 1.5), transparent: true, opacity: .45, depthWrite: false }), NV); soplo.frustumCulled = false; turb.add(soplo);
  const vs = Array.from({ length: NV }, () => ({ u: R(), r: Math.sqrt(R()) * 1.35, a: R() * 6.28, v: .7 + R() * .6 }));

  // ——— Bombillo y galvanómetro ———
  const gen = grupo();
  const bom = grupo(gen, CX + 2.75, 0, -1.6);
  pon(new THREE.BoxGeometry(1, .2, .9), madera, 0, .1, 0, bom); pon(torno([[0, 0], [.34, 0], [.34, .08], [.24, .12], [.24, .3], [0, .3]], 32), blanco, 0, .2, 0, bom);
  const rosca = [[0, 0], [.14, 0]]; for (let k = 0; k < 4; k++) rosca.push([.22, .05 + k * .07], [.19, .085 + k * .07]); rosca.push([.2, .34], [0, .35]);
  pon(torno(rosca, 32), laton, 0, .45, 0, bom);
  const vg = pon(torno([[.18, .34], [.2, .46], [.34, .66], [.5, .93], [.52, 1.18], [.43, 1.42], [.22, 1.55], [0, 1.57]], 48), vidrio(0xfff6e8, .08), 0, .45, 0, bom); vg.castShadow = false; vg.renderOrder = 3;
  for (const s of [-1, 1]) pon(tubo([[s * .03, .8, 0], [s * .07, 1.1, 0], [s * .16, 1.3, 0]], .012, 16, 6), acero, 0, 0, 0, bom);
  const fm = std(0x2a2420, { metalness: .6, roughness: .4, emissive: 0xff7a18, emissiveIntensity: 0 }), res = []; for (let i = 0; i <= 120; i++) { const u = i / 120, a = u * Math.PI * 18; res.push([-.16 + u * .32, 1.3 + Math.sin(a) * .04 + Math.sin(u * Math.PI) * .05, Math.cos(a) * .04]); } pon(tubo(res, .011, 240, 6), fm, 0, 0, 0, bom);
  const haloM = new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffa040, opacity: 0 }), halo = new THREE.Sprite(haloM); halo.position.y = 1.35; halo.renderOrder = 4; bom.add(halo);
  const luzB = new THREE.PointLight(0xffa850, 0, 8, 1.6); luzB.position.set(CX + 2.75, 1.5, -1.2); escena.add(luzB);
  const galv = grupo(gen, CX - 2.5, 0, -2.3); galv.rotation.y = .2;
  pon(new THREE.BoxGeometry(2, 1.6, .5), madera, 0, .8, 0, galv); const dg = tarjeta(512, 384, 1.72, 1.29); dg.m.position.set(0, .86, .256); galv.add(dg.m);
  dg.pintar((g, w, h) => { g.fillStyle = '#efe7d2'; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); const cx = w / 2, cy = h - 70; g.strokeStyle = '#1d1b16'; for (let i = -10; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * .9, r = i % 5 ? 232 : 212; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * 252, cy + Math.sin(a) * 252); g.stroke(); if (!(i % 5)) texto(g, String(i), cx + Math.cos(a) * 180, cy + Math.sin(a) * 180, 34, '#1d1b16', 600); } texto(g, 'voltios', cx, cy - 80, 40, '#1d1b16', 800); texto(g, 'GALVANÓMETRO', cx, h - 28, 28, '#6a5f48'); });
  const ag = grupo(galv, 0, .44, .29); pon(new THREE.BoxGeometry(.022, .8, .012).translate(0, .4, 0), std(0xb01d10, { emissive: 0x701008 }), 0, 0, 0, ag); pon(new THREE.CylinderGeometry(.09, .09, .06, 20).rotateX(Math.PI / 2), negro, 0, 0, 0, ag);
  // dos juegos de cables: con la bobina de frente (a mano) o girada junto a la turbina
  const redM = grupo(gen), redT = grupo(gen), extremo = x => turb.localToWorld(V(x, -.62, 0)).toArray(); turb.updateMatrixWorld();
  for (const [red, a, b] of [[redM, [CX - H + .06, YE - .6, -.02], [CX + H - .06, YE - .6, -.02]], [redT, extremo(-H + .1), extremo(H - .1)]]) {
    cables(red, [a, [a[0] + .2, .4, a[2] - .7], [CX - .1, .07, -1.55], [CX + 1.4, .06, -1.9], [CX + 2.35, .25, -1.6]], rojoG, .04);
    cables(red, [b, [b[0] + .25, .45, b[2] - .3], [CX + 1.9, .06, -.95], [CX + 2.75, .25, -1.2]], negro, .04);
  }

  const mot = polvo(150, [13, 6, 7], 0xffe6b8, .024, .4); escena.add(mot);

  // ——— Estado y cálculo ———
  const bActual = () => val.modo === 'iman' ? M.MU0 * M.QM / (Math.PI * M.RADIO ** 2) * 1000 : val.modo === 'electroiman' ? M.bCentro(val.vueltas, val.I, val.nucleo) * 1000 : M.MU0 * M.MOMENTO / (2 * Math.PI * M.A_BOB ** 3) * 1000 * (val.nucleo ? M.MU_GEN : 1);
  const qmAhora = () => val.modo === 'iman' ? M.QM : val.modo === 'electroiman' ? M.qmDe(bActual() / 1000) : val.fuente === 'manual' ? M.MOMENTO / M.LARGO : 0;
  let fase = 0, femAhora = 0, femCache = 0, brillo = 0, hist = [], tH = 0;
  const femPico = () => val.modo === 'generador' ? femCache : 0;
  const recalcular = () => { femCache = M.picoFem(val.vueltas, val.vel, val.fuente, val.nucleo); limasVivas = 3.5; };
  const bBrujula = () => { const x = val.d / 100 + M.LARGO / 2 - (val.modo === 'generador' && val.fuente === 'manual' ? M.vaiven(fase, val.vel).x : 0); if (val.modo === 'generador' && val.fuente !== 'manual') return 0; return Math.abs(x) <= M.LARGO / 2 + .005 ? M.B_TIERRA * 100 : M.bEje(x, qmAhora()); };

  const pintarLcd = () => lcd.pintar((g, w, h) => { g.fillStyle = '#06130d'; g.fillRect(0, 0, w, h); texto(g, `${val.I > 0 ? '+' : ''}${fmt(val.I, 1)} A`, w / 2, h / 2 - 8, 110, '#6dffb0', 700); texto(g, 'corriente continua', w / 2, h - 24, 30, '#3d9b70', 500); });
  function montar() {
    const im = val.modo === 'iman', el = val.modo === 'electroiman', ge = val.modo === 'generador', man = val.fuente === 'manual';
    imanFijo.visible = im; redM.visible = man; redT.visible = !man; carta.visible = im || el; bobina.visible = el || ge; soportes.visible = el || (ge && man); fuente.visible = redE.visible = el; bandeja.visible = clav.visible = el; gen.visible = ge; movil.visible = ge && man; turb.visible = ge && !man; hidro.visible = val.fuente === 'agua'; paletas.visible = val.fuente === 'agua'; aspas.visible = val.fuente === 'viento'; soplo.visible = val.fuente === 'viento';
    lineasI.visible = im; lineasE.visible = el || (ge && man); nucleo.visible = !im && (el || (ge && !man) || val.nucleo === true); if (ge && man) nucleo.visible = false;
    bobina.rotation.y = ge && !man ? turb.rotation.y : 0; turb.updateMatrixWorld();
    carrete.visible = true; marcaPolo.forEach(m => m.m.visible = false); poloPintado = '?'; pintarPolos(); enrollar(); pintarLcd(); recalcular(); hist = [];
  }
  // núcleo de generador a mano: camisa de hierro alrededor de la bobina (el imán necesita pasar por dentro)
  const camisa = grupo(escena, CX, YE, 0); for (const s of [-1, 1]) pon(new THREE.TorusGeometry(.86, .085, 14, 56).rotateY(Math.PI / 2), hierro, s * (H - .02), 0, 0, camisa); for (let i = 0; i < 1; i++) { const a = -Math.PI / 2; pon(new THREE.BoxGeometry(2 * H, .06, .2), hierro, 0, Math.sin(a) * .9, Math.cos(a) * .9, camisa).rotation.x = -a + Math.PI / 2; }

  const avisos = new Set(), unaVez = (k, t, s = 8) => { if (!avisos.has(k)) { avisos.add(k); avisar(t, s); } };
  const explicar = () => {
    if (val.modo === 'iman') unaVez('iman', 'Cada limadura de hierro se imanta y gira como una brújula diminuta. Las líneas azules dibujan el campo: salen del polo N y entran al S. Arrastra la brújula o toca la cartulina.', 9);
    else if (val.modo === 'electroiman') unaVez('electro', 'La corriente en la bobina crea un imán que se puede apagar. Las esferas azules muestran el sentido de la corriente, mucho más lentas y grandes que en la realidad.', 9);
    else unaVez('gen', 'Mover un imán cerca de una bobina produce voltaje: es la inducción de Faraday. El movimiento se muestra 4 veces más lento para que puedas seguirlo.', 9);
  };
  function cambiarModo(m) { if (m === val.modo) return; val.modo = m; montar(); if (m !== 'generador') agitar = .4; audio.efecto('clic'); explicar(); }

  function poner(id, v) {
    if (id === 'modo') { cambiarModo(v); return true; }
    if (id === 'I') { const antes = M.polo(val.I); val.I = lim(+v, -5, 5); if (val.modo === 'electroiman' && antes && M.polo(val.I) && M.polo(val.I) !== antes) audio.efecto('chispa'); pintarLcd(); pintarPolos(); recalcular(); return; }
    if (id === 'vueltas') { val.vueltas = lim(Math.round(+v), 10, 500); enrollar(); recalcular(); return; }
    if (id === 'nucleo') { val.nucleo = !!v; audio.efecto('clic'); recalcular(); return true; }
    if (id === 'vel') { val.vel = lim(+v, 0, 3); recalcular(); return; }
    if (id === 'd') { val.d = lim(+v, 2, 20); return; }
    if (id === 'fuente') { val.fuente = v; fase = 0; montar(); audio.efecto(v === 'agua' ? 'burbuja' : 'clic'); return true; }
  }

  const plano = new THREE.Plane(), golpe = V(); let agarrado = false;
  const visibles = () => [zBru, ...(carta.visible ? [zCarta] : []), ...(imanFijo.visible ? [imanFijo] : []), ...(bobina.visible ? [hilo] : []), ...(gen.visible ? [bom, galv] : []), ...(turb.visible ? [rueda, rotor] : []), ...(movil.visible ? [movil] : []), ...(fuente.visible ? [fuente, clav] : [])];
  const cual = ray => { const h = ray.intersectObjects(visibles(), true).find(h => h.object.visible); if (!h) return; let o = h.object; for (; o; o = o.parent) { if (o === caja) return 'brujula'; if (o === imanFijo || o === movil) return 'iman'; if (o === bobina) return 'bobina'; if (o === gen || o === turb) return 'generador'; if (o === clav || o === fuente) return 'bobina'; } return h.object === zCarta ? 'carta' : undefined; };

  const camB = { pos: [0, 0, 0], mira: [0, 0, 0], fov: 40 };
  const seguirBrujula = () => { const x = xBru(), y = val.modo === 'iman' ? .2 : YE; camB.pos.splice(0, 3, x + 1.1, y + 4.6, 4.6); camB.mira.splice(0, 3, x - .7, y - .1, 0); };
  seguirBrujula(); montar();

  return {
    ambiente: 'electrico', valores: val,
    camaras: { inicio: { pos: [-.7, 5.7, 7.6], mira: [-.95, .55, 0], fov: 42, ampMax: 2.15 }, brujula: camB, bobina: { pos: [CX - 1.2, 3.7, 5.4], mira: [CX - .45, 1.15, 0], fov: 42 }, generador: { pos: [CX - .3, 4.6, 8.3], mira: [CX - .15, 1.15, -.3], fov: 43, ampMax: 2.15 } },
    puntos: [
      { id: 'iman', n: 'Imán', p: () => val.modo === 'iman' ? [CX - H * .5, .75, 0] : val.modo === 'electroiman' ? [CX - H - .5, YE + .55, 0] : val.fuente === 'manual' ? [movil.position.x - H, YE + .6, 0] : [CX - 1.1, YE + 1, 1.1], cam: 'inicio' },
      { id: 'brujula', n: 'Brújula', p: () => [xBru(), yBru + .7, 0], cam: 'brujula' },
      { id: 'bobina', n: 'Bobina', p: () => val.modo === 'iman' ? [CX, .9, -.3] : [CX + .2, YE + .95, 0], cam: 'bobina' },
      { id: 'lineas', n: 'Líneas de campo', p: () => [CX + .3, val.modo === 'iman' ? 1.55 : YE + 1.75, -.2], cam: 'inicio' },
      { id: 'generador', n: 'Generador', p: () => val.modo === 'generador' ? [CX + 2.75, 2.3, -1.6] : [CX + 3.3, .5, -2.1], cam: 'generador' }],
    get controles() {
      const c = [{ id: 'modo', t: 'o', n: 'Qué quieres explorar', op: [['iman', 'Imán'], ['electroiman', 'Electroimán'], ['generador', 'Generador']] }];
      const I = { id: 'I', t: 'r', n: 'Corriente (el signo es el sentido)', min: -5, max: 5, paso: .1, u: 'A', d: 1 }, N = { id: 'vueltas', t: 'r', n: 'Vueltas de la bobina', min: 10, max: 500, paso: 10, d: 0 }, nu = { id: 'nucleo', t: 's', n: 'Núcleo de hierro' }, d = { id: 'd', t: 'r', n: 'Distancia de la brújula', min: 2, max: 20, paso: .5, u: 'cm', d: 1 };
      if (val.modo === 'iman') c.push(d);
      else if (val.modo === 'electroiman') c.push(I, N, nu, d);
      else c.push({ id: 'fuente', t: 'o', n: 'Qué mueve el imán', op: Object.entries(FUENTES) }, { id: 'vel', t: 'r', n: val.fuente === 'manual' ? 'Rapidez del imán' : val.fuente === 'agua' ? 'Rapidez del agua' : 'Rapidez del viento', min: 0, max: 3, paso: .1, u: 'm/s', d: 1 }, N, nu);
      return c;
    },
    poner,
    estado: () => ({ ...val, B: Math.abs(bActual()), polo: val.modo === 'iman' ? 'N' : val.modo === 'electroiman' ? M.polo(val.I) : '', clavos: val.modo === 'electroiman' ? M.clavos(bActual()) : 0, fem: femPico(), encendido: val.modo === 'generador' && M.encendido(femCache), angulo: M.anguloBrujula(bBrujula()), femAhora }),
    lecturas() {
      const bb = bBrujula(), a = M.anguloBrujula(bb), brj = ['Brújula', Math.abs(a) < 1 ? 'señala al norte' : `${fmt(Math.abs(a), 0)}° desviada del norte`];
      if (val.modo === 'iman') return [['Campo en el centro del imán', fmt(bActual(), 0) + ' mT'], ['Campo del imán en la brújula', `${fmt(Math.abs(bb) * 1e6, 0)} µT`], ['Campo de la Tierra', '≈ 40 µT'], brj];
      if (val.modo === 'electroiman') { const B = Math.abs(bActual()), n = M.clavos(B); return [['Campo en el centro', `${fmt(B, B < 10 ? 2 : 0)} mT`], ['Polo del lado de la brújula', M.polo(val.I) || 'apagado'], ['Vueltas × corriente', `${fmt(val.vueltas * Math.abs(val.I), 0)} A·vuelta`], ['Clavos que sostiene', n >= 40 ? '40 (todos)' : String(n)], brj, ...(val.nucleo && B > 1350 ? [['Núcleo', 'saturado: casi no sube más']] : [])]; }
      return [['Voltaje máximo (fem)', fmt(femCache, 2) + ' V'], ['Voltaje en este instante', `${femAhora >= 0 ? '+' : ''}${fmt(femAhora, 2)} V`], ['Bombillo (necesita ≈ 1.5 V)', M.encendido(femCache) ? 'encendido' : femCache > .05 ? 'no alcanza' : 'apagado'], ['Vueltas', String(val.vueltas)], ['Frecuencia', val.fuente === 'manual' ? `${fmt(val.vel / M.A_MANO / (2 * Math.PI), 1)} Hz` : `${fmt(M.giroTurbina(val.vel, val.fuente) * M.TURBINA.pares / (2 * Math.PI), 1)} Hz`]];
    },
    grafica: {
      get titulo() { return val.modo === 'iman' ? 'Campo del imán según la distancia (µT)' : val.modo === 'electroiman' ? 'Campo en el centro según la corriente (mT)' : 'Voltaje que sale de la bobina (V)'; },
      get leyenda() { return val.modo === 'iman' ? [['imán', '#7de8ff'], ['Tierra (40 µT)', '#ffd45e']] : val.modo === 'electroiman' ? [['con núcleo', '#ffb37a'], ['sin núcleo', '#7de8ff']] : [['fem', '#8dffb8'], ['bombillo enciende', '#ffd45e']]; },
      dibujar(g, w, h) {
        g.font = '10px Figtree,sans-serif'; g.fillStyle = 'rgba(210,225,255,.75)'; g.strokeStyle = 'rgba(160,190,255,.2)'; g.lineWidth = 1;
        const ejes = (x0, x1, y0, y1, px, py) => { const X = x => 34 + (x - x0) / (x1 - x0) * (w - 40), Y = y => h - 14 - (y - y0) / (y1 - y0) * (h - 20); for (const y of py) { g.beginPath(); g.moveTo(34, Y(y)); g.lineTo(w - 4, Y(y)); g.stroke(); g.fillText(fmt(y, 0), 2, Y(y) + 3); } for (const x of px) g.fillText(fmt(x, 0), X(x) - 5, h - 2); return [X, Y]; };
        const curva = (X, Y, a, b, f, c) => { g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i <= 90; i++) { const x = a + (b - a) * i / 90; i ? g.lineTo(X(x), Y(f(x))) : g.moveTo(X(x), Y(f(x))); } g.stroke(); };
        const punto = (X, Y, x, y) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(x), Y(y), 4, 0, 7); g.fill(); };
        if (val.modo === 'iman') { const f = d => Math.min(400, M.bEje(M.LARGO / 2 + d / 100) * 1e6), [X, Y] = ejes(2, 20, 0, 400, [2, 5, 10, 15, 20], [0, 200, 400]); g.setLineDash([4, 4]); curva(X, Y, 2, 20, () => 40, '#ffd45e'); g.setLineDash([]); curva(X, Y, 2, 20, f, '#7de8ff'); punto(X, Y, val.d, f(val.d)); }
        else if (val.modo === 'electroiman') { const [X, Y] = ejes(0, 5, 0, 1600, [0, 1, 2, 3, 4, 5], [0, 500, 1000, 1500]); curva(X, Y, 0, 5, I => M.bCentro(val.vueltas, I, true) * 1000, '#ffb37a'); curva(X, Y, 0, 5, I => M.bCentro(val.vueltas, I, false) * 1000, '#7de8ff'); punto(X, Y, Math.abs(val.I), Math.abs(bActual())); }
        else { const m = Math.max(2, Math.ceil(femCache * 1.15)), [X, Y] = ejes(0, 4, -m, m, [], [-m, 0, m]); g.setLineDash([4, 4]); for (const s of [-1, 1]) curva(X, Y, 0, 4, () => s * M.UMBRAL_BOMBILLO, '#ffd45e'); g.setLineDash([]); g.strokeStyle = '#8dffb8'; g.lineWidth = 2; g.beginPath(); hist.forEach(([t, v], i) => { const x = X(4 - (tH - t)); i ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); }); g.stroke(); }
      }
    },
    visto(id) { if (id === 'generador') { cambiarModo('generador'); refrescar(); } else if (id === 'bobina' && val.modo === 'iman') { cambiarModo('electroiman'); refrescar(); } else if (id === 'iman' && val.modo !== 'iman') { cambiarModo('iman'); refrescar(); } },
    alIr(k) { if (k === 'generador' && val.modo !== 'generador') cambiarModo('generador'); if (k === 'bobina' && val.modo === 'iman') cambiarModo('electroiman'); },
    presionar(ray) { if (cual(ray) !== 'brujula') return false; agarrado = true; plano.set(V(0, 1, 0), -(yBru + .2)); return true; },
    mover(ray) { if (!agarrado || !ray.ray.intersectPlane(plano, golpe)) return; const v = Math.round(lim((golpe.x - CX - H) / U * 100, 2, 20) * 2) / 2; if (v !== val.d) { val.d = v; refrescar(); } },
    soltar() { if (agarrado) audio.efecto('clic'); agarrado = false; },
    sobre: ray => !!cual(ray),
    tocar(ray) { const c = cual(ray); if (c === 'carta') { agitar = .6; limasVivas = 4; lm.forEach(p => { p.a = Math.random() * 6.283; p.cx = p.x + (Math.random() - .5) * .25; p.cz = p.z + (Math.random() - .5) * .25; }); audio.efecto('toque'); return; } return c; },
    tick(dt, t) {
      mot.userData.u.t.value = t; uL.t.value = esc.quieto ? 0 : t; const el = val.modo === 'electroiman', ge = val.modo === 'generador', man = val.fuente === 'manual';
      if (t > 2) explicar();
      agitar = Math.max(0, agitar - dt); moverLimas(dt);
      // líneas de campo: se intensifican con B y cambian de sentido con la corriente
      const B = Math.abs(bActual()); uL.op.value = val.modo === 'iman' ? 1 : el ? lim(.25 + Math.log10(B + .05) * .38, 0, 1) : .5; uL.dir.value = el && val.I < 0 ? -1 : 1;
      lineasI.position.set(CX, YI, 0); lineasE.position.set(ge && man ? movil.position.x : CX, YE, 0);
      // núcleo: entra y sale de la bobina
      tNuc = lim(tNuc + (val.nucleo ? 1 : -1) * dt * 1.6, 0, 1); const k = suave(0, 1, tNuc);
      if (el) { nucleo.visible = true; nucleo.position.set(mez(CX + .2, CX, k), mez(.42, YE, suave(0, .7, k)) + Math.sin(Math.PI * k) * .9, mez(2.1, 0, suave(.25, 1, k))); nucleo.rotation.set(0, 0, 0); }
      else if (ge && !man) { nucleo.visible = val.nucleo; turb.updateMatrixWorld(); nucleo.position.set(CX, YE, 0); nucleo.rotation.y = turb.rotation.y; }
      else nucleo.visible = false;
      nucleo.scale.set(ge && !man ? .84 : 1, 1, 1); camisa.visible = ge && man && val.nucleo;
      // corriente visible en bobina y cables
      let n = 0; const I = el ? val.I : ge ? femAhora * .6 : 0;
      if (Math.abs(I) > .05) {
        for (const q of this.__f) q.f = (q.f + dt * I * q.k + 10) % 1;
        const [fc, f1] = this.__f;
        for (let i = 0; i < 36; i++) { curvaHilo.getPoint((i / 36 + fc.f) % 1, pp); pp.y *= 1.065; pp.z *= 1.065; cuentas.setMatrixAt(i, matriz(pp.x, pp.y, pp.z)); }
        if (el) for (const c of [cr, cn]) for (let i = 0; i < 12; i++) { c.getPointAt((i / 12 + f1.f) % 1, pp); bolas.setMatrixAt(n++, matriz(pp.x, pp.y + .015, pp.z)); }
        cuentas.visible = true;
      } else cuentas.visible = false;
      bolas.count = n; bolas.instanceMatrix.needsUpdate = cuentas.instanceMatrix.needsUpdate = true;
      perilla.rotation.z = -val.I / 5 * 2.3;
      cobre.emissive.setRGB(1, .2, .03); cobre.emissiveIntensity = el ? Math.pow(Math.abs(val.I) / 5, 2) * (val.vueltas / 500) * .35 : 0;
      marcaPolo.forEach(m => { if (m.m.visible) m.m.lookAt(esc.camara.position); });
      moverClavos(dt, t);
      // generador
      if (ge) {
        if (man) { const s = M.vaiven(fase, val.vel); fase = (fase + dt * s.w * .25) % (Math.PI * 2); const q = M.vaiven(fase, val.vel); movil.position.set(CX + q.x * U, YE, 0); femAhora = M.femImán(val.vueltas, q.x, q.v, val.nucleo); }
        else {
          const racha = val.fuente === 'viento' ? 1 + .12 * Math.sin(t * 1.3) * Math.sin(t * .57 + 1) : 1, w = M.giroTurbina(val.vel, val.fuente) * racha;
          fase = (fase + dt * w * .22) % (Math.PI * 2); femAhora = M.picoTurbina(val.vueltas, val.vel, val.fuente, val.nucleo) * racha * Math.sin(M.TURBINA.pares * fase);
          rueda.rotation.x = rotor.rotation.x = -fase; eje.rotation.x = -fase;
          if (val.fuente === 'agua') {
            const q = val.vel / 3; chorro.visible = val.vel > 0; chorro.scale.set(.5 + q, 1.05, .5 + q);
            gs.forEach((p, i) => { p.u = (p.u + dt * (.35 + q) * (.7 + p.v * .6)) % 1; const u = p.u, x = -3.1 + p.x * (.15 + u * .6), y = .65 - u * u * (YE + .5), z = -.82 + p.z * .2 - u * (.1 + p.v * .7) + Math.sin(u * 3) * p.z * .5; gotas.setMatrixAt(i, matriz(x, Math.max(-YE + .2, y), z, 0, 0, 0, val.vel > 0 && i < NG * (.3 + .7 * q) ? 1 : 0, val.vel > 0 && i < NG * (.3 + .7 * q) ? 1.6 : 0, val.vel > 0 && i < NG * (.3 + .7 * q) ? 1 : 0)); });
            gotas.instanceMatrix.needsUpdate = true;
          } else { vs.forEach((p, i) => { p.u = (p.u + dt * val.vel * .35 * p.v * racha) % 1; const e = val.vel > 0 ? Math.sin(Math.PI * p.u) : 0; soplo.setMatrixAt(i, matriz(-5.4 + p.u * 2.6, Math.cos(p.a) * p.r, Math.sin(p.a) * p.r, 0, 0, 0, e * (.4 + val.vel / 3), e, e)); }); soplo.instanceMatrix.needsUpdate = true; }
        }
        ag.rotation.z += (-lim(femAhora / Math.max(10, femCache), -1, 1) * .9 - ag.rotation.z) * (1 - Math.exp(-dt * 20));
        tH += dt; hist.push([tH, femAhora]); while (hist.length && tH - hist[0][0] > 4) hist.shift();
      } else femAhora = 0;
      const meta = ge && M.encendido(femCache) ? Math.pow(Math.abs(femAhora) / femCache, .6) * lim(Math.pow(femCache / 6, .35), .45, 1.2) : 0; brillo += (meta - brillo) * (1 - Math.exp(-dt * 12));
      fm.emissive.setRGB(1, mez(.1, .6, lim(brillo, 0, 1)), mez(.01, .28, lim(brillo * brillo, 0, 1))); fm.emissiveIntensity = brillo > .02 ? .5 + brillo * brillo * 10 : 0; haloM.color.copy(fm.emissive); haloM.opacity = lim(brillo * .55, 0, .6); halo.scale.setScalar(.5 + brillo * 2.2); luzB.intensity = brillo * brillo * 12;
      // brújula: aguja con inercia y amortiguamiento
      const altura = val.modo === 'iman' ? 0 : YE - .15; yBru += (altura - yBru) * (1 - Math.exp(-dt * 6)); bloque.visible = yBru > .05; bloque.scale.y = Math.max(.01, yBru); bloque.position.y = yBru / 2; caja.position.y = yBru + (val.modo === 'iman' ? .015 : 0);
      bru.position.x += (xBru() - bru.position.x) * (1 - Math.exp(-dt * 10));
      const bb = bBrujula(), obj = Math.atan2(M.B_TIERRA, bb); // ángulo en el plano: x = este, −z = norte
      const paso = Math.min(dt, .05) / 3; for (let i = 0; i < 3; i++) { const dif = Math.atan2(Math.sin(obj - ang), Math.cos(obj - ang)); vang += (dif * 60 - vang * 7) * paso; ang += vang * paso; } aguja.rotation.y = ang;
      seguirBrujula();
    },
    __f: [{ f: 0, k: .02 }, { f: 0, k: .09 }],
  };
}
