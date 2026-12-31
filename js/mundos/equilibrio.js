// N₂O₄ ⇌ 2 NO₂ en una jeringa de vidrio sellada sobre un baño térmico, con la vista de las moléculas y el registro en pantalla.
import { lim, mez, suave, fmt, lienzo, matriz, azar, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as E from '../modelos/equilibrio.js';

const X0 = -3.7, LV = 2.9, YJ = 2.15, RJ = .8, ESC = 600;           // inicio del gas, unidades por litro, altura, radio; moléculas por mol/L
const CAJA = { x: -1.7, y: 4.75, z: -.7, a: 3.9, h: 2.0, f: 1.1 };  // ventana ampliada
const MAXM = 260;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const { L } = laboratorio(esc, escena); L.intensity = 2.5; L.position.set(-3.5, 11, 6.5); escena.environmentIntensity = .72;
  escena.traverse(o => { if (o.material?.color?.getHex() === 0xe9e4d6) o.castShadow = false; });
  esc.dof.uniforms.uAp.value = .28; esc.bloom.strength = .28; esc.bloom.threshold = 1; esc.fin.uniforms.uVin.value = .5;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(9);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .7, ...o });
  const acero = std(0xc6cbd2, { metalness: 1, roughness: .28 }), oscuro = fis(0x23262c, { metalness: .6, roughness: .45 }), laton = std(0xcda453, { metalness: 1, roughness: .28 }), goma = fis(0x141416, { roughness: .55, clearcoat: .2 }), blanco = fis(0xeae7de, { roughness: .45 }), rojo = fis(0xb3251a);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (padre = escena, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const texto = (g, s, x, y, px, color, peso = 700, al = 'center') => { g.fillStyle = color; g.font = `${peso} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const tarjeta = (w, h, pw, ph, o = {}) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, roughness: .65, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, transparent: true, ...o })); return { t, m, pintar(f) { const g = t.userData.g; g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; } }; };
  const tubo = (pts, r, mat, padre = escena) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), 70, r, 10), mat, 0, 0, 0, padre);
  const invisible = new THREE.MeshBasicMaterial({ visible: false });

  const s = E.crear({ recien: true }), val = { T: 298, V: 1, catalizador: false };
  let tRe = 0, hist = [], tHist = 0, soplo = 0, cambio = 9;

  // ——— Baño térmico ———
  const BA = 6.7, BP = 2.1, BH = .92, bx = X0 + 2.95;
  pon(new THREE.BoxGeometry(BA + .25, .14, BP + .25), oscuro, bx, .07, 0);
  const vb = vidrio(0xdff2ff, .07);
  for (const [w, x, z, ry] of [[BA, 0, BP / 2, 0], [BA, 0, -BP / 2, Math.PI], [BP, BA / 2, 0, Math.PI / 2], [BP, -BA / 2, 0, -Math.PI / 2]]) { const p = pon(new THREE.PlaneGeometry(w, BH), vb, bx + x, .14 + BH / 2, z); p.rotation.y = ry; p.castShadow = false; p.renderOrder = 4; }
  for (const x of [-1, 1]) for (const z of [-1, 1]) pon(new THREE.CylinderGeometry(.04, .04, BH, 12), acero, bx + x * BA / 2, .14 + BH / 2, z * BP / 2);
  for (const z of [-1, 1]) pon(new THREE.BoxGeometry(BA + .08, .06, .08), acero, bx, .14 + BH, z * BP / 2);
  for (const x of [-1, 1]) pon(new THREE.BoxGeometry(.08, .06, BP + .08), acero, bx + x * BA / 2, .14 + BH, 0);
  const aguaMat = fis(0x3f96cf, { transparent: true, opacity: .3, roughness: .05, depthWrite: false, emissive: 0x10446a, emissiveIntensity: .35 });
  const agua = pon(new THREE.BoxGeometry(BA - .08, BH - .2, BP - .08), aguaMat, bx, .15 + (BH - .2) / 2, 0); agua.castShadow = false; agua.renderOrder = 2;
  const res = std(0x55585e, { metalness: 1, roughness: .35, emissive: 0xff3a08, emissiveIntensity: 0 });
  { const p = [[-BA / 2 + .25, .75, -.6], [-BA / 2 + .3, .26, -.6]]; for (let i = 0; i <= 8; i++) { const x = -BA / 2 + .4 + i * (BA - .8) / 8; p.push([x, .26, i % 2 ? .6 : -.6], [x + (BA - .8) / 16, .26, i % 2 ? .6 : -.6]); } p.push([BA / 2 - .2, .28, -.75], [BA / 2 - .2, .95, -.75]); tubo(p.map(([x, y, z]) => [x + bx, y, z]), .048, res); }
  const luzBano = new THREE.PointLight(0xff5a20, 0, 5, 1.6); luzBano.position.set(bx, .7, .2); escena.add(luzBano);
  const hielos = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .3, .34, 2, 2, 2), fis(0xeaf6ff, { transparent: true, opacity: .5, roughness: .06, clearcoat: 1, envMapIntensity: 2, emissive: 0x335566, emissiveIntensity: .2, depthWrite: false }), 44); hielos.renderOrder = 3; hielos.frustumCulled = false; escena.add(hielos);
  const hs = Array.from({ length: 44 }, (_, i) => ({ x: bx - BA / 2 + .35 + (i % 14) * (BA - .7) / 13 + (R() - .5) * .15, z: [-.6, .65, .05][i % 3] + (R() - .5) * .2, y: .82 + R() * .1, rx: R() * .7, ry: R() * 6, f: R() * 6.28, o: R() }));
  const NB = 90, burb = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 10, 8), fis(0xffffff, { transparent: true, opacity: .55, roughness: .02, envMapIntensity: 2.5 }), NB); burb.frustumCulled = false; escena.add(burb);
  const bs = Array.from({ length: NB }, () => ({ u: R(), x: (R() - .5) * (BA - .4), z: (R() - .5) * (BP - .4), v: .5 + R() }));
  const lcd = tarjeta(512, 160, 1.7, .53, { emissiveIntensity: 1, color: 0x000000 });
  pon(new THREE.BoxGeometry(1.86, .66, .14), oscuro, bx + 1.6, .5, BP / 2 + .1); lcd.m.position.set(bx + 1.6, .5, BP / 2 + .175); escena.add(lcd.m);

  // ——— Cartulina blanca para comparar el color ———
  const carta = pon(new THREE.BoxGeometry(6.6, 2.15, .06), detallar(std(0xece9e0, { roughness: .9 }), { escala: 12, color2: 0xe2ded2, contraste: .6 }), bx, 2.22, -1.02);
  for (const x of [-3.0, 3.0]) pon(new THREE.CylinderGeometry(.05, .05, 1.3, 12), acero, bx + x, .75, -1.08);
  carta.castShadow = false;

  // ——— Jeringa ———
  const LB = LV * 2 + .35, vj = vidrio(0xe8f6ff, .06);
  const barril = pon(new THREE.CylinderGeometry(RJ + .06, RJ + .06, LB, 64, 1, true).rotateZ(Math.PI / 2), vj, X0 + LB / 2, YJ, 0); barril.castShadow = false; barril.renderOrder = 5;
  const tapa = pon(new THREE.SphereGeometry(RJ + .06, 48, 16, 0, 6.2832, 0, Math.PI / 2).rotateZ(Math.PI / 2).scale(.22, 1, 1), vj, X0, YJ, 0); tapa.renderOrder = 5; tapa.castShadow = false;
  pon(new THREE.TorusGeometry(RJ + .06, .028, 10, 64).rotateY(Math.PI / 2), vj, X0, YJ, 0);
  pon(new THREE.TorusGeometry(RJ + .08, .07, 14, 64).rotateY(Math.PI / 2), laton, X0 + LB, YJ, 0);
  pon(new THREE.BoxGeometry(.12, 2.35, .5), laton, X0 + LB + .04, YJ, -.0).scale.set(1, 1, .2);
  pon(new THREE.CylinderGeometry(.09, .13, .42, 24).rotateZ(Math.PI / 2), vj, X0 - .38, YJ, 0);
  pon(new THREE.CylinderGeometry(.15, .15, .22, 6).rotateZ(Math.PI / 2), rojo, X0 - .62, YJ, 0);
  const grad = tarjeta(2048, 160, LV * 2, .42, { depthWrite: false, emissiveIntensity: .05 }); grad.pintar((g, w, h) => { for (let i = 0; i <= 20; i++) { const x = lim(i / 20 * w, 4, w - 4), m = i % 5 === 0; g.fillStyle = '#10151d'; g.fillRect(x - (m ? 3 : 2), 0, m ? 6 : 4, m ? 62 : 36); if (m && i) texto(g, fmt(i / 10, 1) + (i === 20 ? ' L' : ''), Math.min(x, w - 56), 108, 58, '#10151d', 700); } });
  grad.m.position.set(X0 + LV, YJ - .55, RJ * .76 + .02); grad.m.rotation.x = .75; grad.m.renderOrder = 6; escena.add(grad.m);
  // soportes
  for (const x of [X0 + .45, X0 + LB - .45]) { const a = pon(new THREE.TorusGeometry(RJ + .12, .06, 12, 48, Math.PI).rotateY(Math.PI / 2), oscuro, x, YJ, 0); a.rotation.x = Math.PI; pon(new THREE.BoxGeometry(.16, .5, .16), oscuro, x, YJ - RJ - .3, 0); pon(new THREE.BoxGeometry(.3, .12, BP + .2), oscuro, x, .14 + BH + .06, 0); pon(new THREE.BoxGeometry(.16, YJ - RJ - .5 - BH - .1, .16), oscuro, x, (YJ - RJ - .45 + BH + .2) / 2, 0); }
  // gas pardo: opacidad por la ley de Beer a lo largo de la mirada
  const ug = { c: { value: 0 }, largo: { value: LV }, cam: { value: V() }, t: { value: 0 }, turb: { value: 0 } };
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(RJ, RJ, 1, 56, 1, false).rotateZ(Math.PI / 2).translate(.5, 0, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: ug,
    vertexShader: 'varying vec3 p;uniform float largo;void main(){p=vec3(position.x*largo,position.yz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 cam;uniform float c,largo,t,turb;${GLSL_RUIDO}
      void main(){vec3 d=normalize(p-cam);float a=dot(d.yz,d.yz),b=dot(cam.yz,d.yz),k=dot(cam.yz,cam.yz)-${(RJ * RJ).toFixed(3)},q=sqrt(max(b*b-a*k,0.));
      float t0=(-b-q)/max(a,1e-5),t1=(-b+q)/max(a,1e-5);float ta=(-cam.x)/d.x,tb=(largo-cam.x)/d.x;t0=max(t0,min(ta,tb));t1=min(t1,max(ta,tb));float l=max(t1-t0,0.);
      vec3 m=cam+d*(t0+t1)*.5;float n=fbm(m*2.3+vec3(t*.22,-t*.11,t*.17));float od=c/.025*l/1.6*1.5*(1.+(n-.5)*(.35+turb*1.6));float al=1.-exp(-od);
      vec3 col=mix(vec3(.62,.2,.015),vec3(.13,.022,.002),clamp(od*.42,0.,1.));gl_FragColor=vec4(col,clamp(al*1.04,0.,.97));}` }));
  gas.position.set(X0, YJ, 0); gas.renderOrder = 3; gas.frustumCulled = false; escena.add(gas);
  // émbolo
  const embolo = grupo(escena, X0 + LV, YJ, 0);
  pon(new THREE.CylinderGeometry(RJ + .035, RJ + .035, .16, 56).rotateZ(Math.PI / 2), goma, .08, 0, 0, embolo); pon(new THREE.CylinderGeometry(RJ - .03, RJ - .03, .16, 56).rotateZ(Math.PI / 2), acero, .23, 0, 0, embolo);
  const LR = 2.55; for (const rx of [0, Math.PI / 2]) pon(new THREE.BoxGeometry(LR, .34, .07), fis(0xbfd3e6, { transparent: true, opacity: .8, roughness: .1 }), .3 + LR / 2, 0, 0, embolo).rotation.x = rx;
  pon(new THREE.CylinderGeometry(.62, .62, .2, 56).rotateZ(Math.PI / 2), fis(0x2a5d9c, { roughness: .25, clearcoat: 1 }), .3 + LR + .1, 0, 0, embolo);
  const zEmb = pon(new THREE.BoxGeometry(LR + .7, 1.5, 1.5), invisible, .3 + LR / 2 + .2, 0, 0, embolo); zEmb.castShadow = false;

  // ——— Cilindro de N₂O₄ ———
  const tanque = grupo(escena, X0 - 1.45, 0, -.25);
  pon(torno([[0, 0], [.5, 0], [.55, .06], [.55, 1.75], [.45, 2.02], [.2, 2.14], [.14, 2.3], [0, 2.3]], 48), fis(0x2f6e57, { metalness: .55, roughness: .32 }), 0, 0, 0, tanque);
  const et = tarjeta(384, 256, .8, .53); et.pintar((g, w, h) => { g.fillStyle = '#f2eee0'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); texto(g, 'N₂O₄', w / 2, 82, 104, '#1b1a17', 800); texto(g, 'gas sellado · tóxico', w / 2, 180, 36, '#a1261a', 700); }); et.m.position.set(0, 1.15, .562); tanque.add(et.m);
  const volante = grupo(tanque, 0, 2.46, 0); pon(new THREE.TorusGeometry(.2, .035, 10, 32).rotateX(Math.PI / 2), rojo, 0, 0, 0, volante); for (let i = 0; i < 2; i++) pon(new THREE.BoxGeometry(.4, .03, .04), rojo, 0, 0, 0, volante).rotation.y = i * Math.PI / 2; pon(new THREE.CylinderGeometry(.06, .06, .28, 12), laton, 0, -.1, 0, volante);
  tubo([[X0 - 1.3, 2.28, -.25], [X0 - 1.05, 2.32, -.15], [X0 - .9, 2.17, 0], [X0 - .7, YJ, 0]], .05, acero);
  const zTanque = pon(new THREE.CylinderGeometry(.65, .65, 2.7, 16), invisible, 0, 1.35, 0, tanque); zTanque.castShadow = false;

  // ——— Catalizador hipotético: malla metálica que entra en la jeringa ———
  const malla = grupo(); const platino = std(0xdfe3e8, { metalness: 1, roughness: .2, emissive: 0x99c4ff, emissiveIntensity: 0 });
  for (const r of [.2, .4, .6]) pon(new THREE.TorusGeometry(r, .018, 8, 48).rotateY(Math.PI / 2), platino, 0, 0, 0, malla);
  for (let i = 0; i < 6; i++) pon(new THREE.BoxGeometry(.02, 1.22, .02), platino, 0, 0, 0, malla).rotation.x = i * Math.PI / 6;
  const frasco = grupo(escena, X0 - .5, 0, 1.45); pon(torno([[0, 0], [.34, 0], [.36, .03], [.36, .14], [.3, .16], [0, .16]], 36), oscuro, 0, 0, 0, frasco);
  pon(new THREE.CylinderGeometry(.025, .025, .52, 8), acero, 0, .4, 0, frasco); const etc = tarjeta(384, 112, .92, .27); etc.pintar((g, w, h) => { g.fillStyle = '#f2eee0'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); texto(g, 'CATALIZADOR', w / 2, 40, 44, '#1b1a17', 800); texto(g, 'hipotético', w / 2, 86, 32, '#6a5f48', 600); }); etc.m.position.set(0, .16, .48); etc.m.rotation.x = -.6; frasco.add(etc.m);
  let kCat = 0;

  // ——— Ventana a las moléculas ———
  const caja = grupo(escena, CAJA.x, CAJA.y, CAJA.z), { a: A, h: H, f: F } = CAJA;
  const fondo = pon(new THREE.PlaneGeometry(A, H), new THREE.MeshStandardMaterial({ color: 0x0b111d, roughness: .9 }), 0, 0, -F / 2, caja); fondo.castShadow = false;
  for (const y of [-1, 1]) for (const z of [-1, 1]) pon(new THREE.CylinderGeometry(.028, .028, A, 10).rotateZ(Math.PI / 2), laton, 0, y * H / 2, z * F / 2, caja);
  for (const x of [-1, 1]) for (const z of [-1, 1]) pon(new THREE.CylinderGeometry(.028, .028, H, 10), laton, x * A / 2, 0, z * F / 2, caja);
  for (const x of [-1, 1]) for (const y of [-1, 1]) { pon(new THREE.CylinderGeometry(.028, .028, F, 10).rotateX(Math.PI / 2), laton, x * A / 2, y * H / 2, 0, caja); for (const z of [-1, 1]) pon(new THREE.SphereGeometry(.055, 14, 10), laton, x * A / 2, y * H / 2, z * F / 2, caja); }
  for (const z of [-1, 1]) caja.children.forEach(o => o.castShadow = false);
  const lente = pon(new THREE.TorusGeometry(.2, .025, 10, 40), laton, X0 + .9, YJ + .3, RJ + .02); lente.castShadow = false;
  const guia = new THREE.LineBasicMaterial({ color: 0xe8c677, transparent: true, opacity: .6 }); for (const x of [-1, 1]) escena.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0 + .9 + x * .2, YJ + .3, RJ + .02), V(CAJA.x + x * A / 2, CAJA.y - H / 2, CAJA.z + F / 2)]), guia));
  const rot = tarjeta(1024, 112, A, A * 112 / 1024, { emissiveIntensity: .25 }); rot.m.position.set(0, H / 2 + .26, 0); caja.add(rot.m);
  const pintarRot = (n4, n2) => rot.pintar((g, w, h) => { g.fillStyle = 'rgba(14,20,33,.92)'; g.beginPath(); g.roundRect(0, 0, w, h, 24); g.fill(); texto(g, `N₂O₄ incoloro: ${n4}`, w * .26, h / 2 + 3, 50, '#dce8f5'); texto(g, `NO₂ pardo: ${n2}`, w * .74, h / 2 + 3, 50, '#ffb46a'); });
  const atomo = (color, r, n) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 16, 12), fis(color, { roughness: .28, clearcoat: 1, emissive: color, emissiveIntensity: .18 }), n); im.frustumCulled = false; caja.add(im); return im; };
  const aN = atomo(0x2f63e0, .056, MAXM * 2), aO = atomo(0xe0392b, .05, MAXM * 4), aL = new THREE.InstancedMesh(new THREE.CylinderGeometry(.018, .018, 1, 8), std(0xd7dbe2, { roughness: .4 }), MAXM * 5); aL.frustumCulled = false; caja.add(aL);
  const halo = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, .28, .03), transparent: true, opacity: .2, depthWrite: false }), MAXM); halo.frustumCulled = false; caja.add(halo);
  const chispas = Array.from({ length: 14 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); caja.add(sp); return { sp, v: 0 }; }); let ic = 0;
  const destello = (p, color) => { const c = chispas[ic++ % chispas.length]; c.v = 1; c.sp.position.copy(p); c.sp.material.color.set(color); };
  const lado = [A / 2 - .2, H / 2 - .2, F / 2 - .16];
  const nueva = (tipo, p, v) => ({ tipo, p: p ?? V((R() - .5) * 2 * lado[0], (R() - .5) * 2 * lado[1], (R() - .5) * 2 * lado[2]), v: v ?? V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.4 + R() * .5), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), eje: V(R() - .5, R() - .5, R() - .5).normalize(), w: 1 + R() * 3 });
  const mols = [];
  const objetivo = () => { const c4 = s.N2O4 / s.V, ct = s.total / s.V, tot = lim(Math.round(ct * ESC), 1, MAXM / 2), n4 = lim(Math.round(c4 * ESC), 0, tot); return { n4, n2: 2 * (tot - n4), tot }; };
  const cuantas = () => { let n4 = 0, n2 = 0; for (const m of mols) m.tipo === 4 ? n4++ : n2++; return { n4, n2 }; };
  const romper = () => { const l = mols.filter(m => m.tipo === 4); if (!l.length) return false; const m = l[Math.floor(Math.random() * l.length)], d = V(1, 0, 0).applyQuaternion(m.q).multiplyScalar(.3); destello(m.p, 0xffc070); m.tipo = 2; mols.push(nueva(2, m.p.clone().addScaledVector(d, .4), m.v.clone().add(d))); m.p.addScaledVector(d, -.4); m.v.sub(d); return true; };
  const unir = () => { const l = mols.filter(m => m.tipo === 2); if (l.length < 2) return false; const a = l[Math.floor(Math.random() * l.length)]; let b, d = 1e9; for (const m of l) if (m !== a) { const q = m.p.distanceToSquared(a.p); if (q < d) { d = q; b = m; } } a.p.lerp(b.p, .5); a.v.add(b.v).multiplyScalar(.6); a.tipo = 4; mols.splice(mols.indexOf(b), 1); destello(a.p, 0x9fd4ff); return true; };
  function poblar() { mols.length = 0; const o = objetivo(); for (let i = 0; i < o.n4; i++) mols.push(nueva(4)); for (let i = 0; i < o.n2; i++) mols.push(nueva(2)); }
  poblar();
  let acumR = 0, acumI = 0;
  const M1 = new THREE.Matrix4(), PA = V(), PB = V(), D = V(), Q4 = new THREE.Quaternion(), ARR = V(0, 1, 0), uno = V(1, 1, 1);
  function moleculas(dt) {
    const o = objetivo(); acumR += dt * 40; let c = cuantas();
    while (acumR >= 1) { acumR--; const tot = c.n4 + c.n2 / 2; if (tot < o.tot) { mols.push(nueva(4)); c.n4++; } else if (tot > o.tot) { const i = mols.findIndex(m => m.tipo === 4); if (i >= 0) mols.splice(i, 1); else unir(); c = cuantas(); } else if (c.n4 > o.n4) { romper(); c.n4--; c.n2 += 2; } else if (c.n4 < o.n4 && c.n2 >= 2) { unir(); c.n4++; c.n2 -= 2; } else break; }
    // equilibrio dinámico: rupturas y uniones que se compensan
    const v = E.velocidades(s); acumI += dt * lim(Math.min(v.vf, v.vr) * 1500, 0, 5); if (acumI >= 1) { acumI %= 1; if (romper()) unir(); }
    const k = Math.sqrt(s.T / 298) * .75;
    let n = 0, no = 0, nl = 0, nh = 0;
    const enlace = (a, b) => { D.subVectors(b, a); const l = D.length(); Q4.setFromUnitVectors(ARR, D.divideScalar(l)); PB.addVectors(a, b).multiplyScalar(.5); aL.setMatrixAt(nl++, M1.compose(PB, Q4, D.set(1, l, 1))); };
    for (const m of mols) {
      m.p.addScaledVector(m.v, dt * k); for (let j = 0; j < 3; j++) { const x = m.p.getComponent(j); if (Math.abs(x) > lado[j]) { m.p.setComponent(j, Math.sign(x) * lado[j]); m.v.setComponent(j, -Math.sign(x) * Math.abs(m.v.getComponent(j))); } }
      m.q.premultiply(Q4.setFromAxisAngle(m.eje, m.w * dt * k));
      const local = (x, y, z) => V(x, y, z).applyQuaternion(m.q).add(m.p);
      const no2 = (N, cx, sent) => { aN.setMatrixAt(n++, M1.compose(N, m.q, uno)); for (const s2 of [-1, 1]) { const O = local(cx + sent * .052, s2 * .1, 0); aO.setMatrixAt(no++, M1.compose(O, m.q, uno)); enlace(N, O); } };
      if (m.tipo === 4) { const N1 = local(-.085, 0, 0), N2 = local(.085, 0, 0); no2(N1, -.085, -1); no2(N2, .085, 1); enlace(N1, N2); }
      else { const N = local(.028, 0, 0); no2(N, .028, -1); halo.setMatrixAt(nh++, M1.compose(m.p, m.q, uno)); }
    }
    aN.count = n; aO.count = no; aL.count = nl; halo.count = nh; for (const im of [aN, aO, aL, halo]) im.instanceMatrix.needsUpdate = true;
    for (const ch of chispas) { ch.v = Math.max(0, ch.v - dt * 2.6); ch.sp.material.opacity = ch.v * .85; ch.sp.scale.setScalar(.25 + (1 - ch.v) * .5); }
  }

  // ——— Monitor de registro ———
  const mon = grupo(escena, 5.25, 0, -1.85); mon.rotation.y = -.3;
  pon(new THREE.BoxGeometry(1.5, .12, .9), oscuro, 0, .06, 0, mon); pon(new THREE.CylinderGeometry(.09, .09, 1.9, 16), acero, 0, 1, -.1, mon);
  pon(new THREE.BoxGeometry(3.3, 2.25, .16), oscuro, 0, 2.95, 0, mon);
  const pant = tarjeta(768, 512, 3.1, 2.07, { color: 0x000000, emissiveIntensity: .95 }); pant.m.position.set(0, 2.95, .09); mon.add(pant.m);
  function trazar(g, x0, y0, w, h, grueso) {
    const mx = Math.max(.04, ...hist.map(p => Math.max(p[1], p[2]))) * 1.18, fin = Math.max(30, tHist), X = t => x0 + (t - (fin - 30)) / 30 * w, Y = c => y0 + h - c / mx * h;
    g.strokeStyle = 'rgba(160,190,255,.18)'; g.lineWidth = 1; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(x0, y0 + h * i / 4); g.lineTo(x0 + w, y0 + h * i / 4); g.stroke(); }
    for (const [i, c] of [[1, '#ffa04a'], [2, '#8fd0ff']]) { g.strokeStyle = c; g.lineWidth = grueso; g.lineJoin = 'round'; g.beginPath(); let primero = true; for (const p of hist) { if (p[0] < fin - 30) continue; primero ? g.moveTo(X(p[0]), Y(p[i])) : g.lineTo(X(p[0]), Y(p[i])); primero = false; } g.stroke(); }
    return mx;
  }
  const pintarMon = () => pant.pintar((g, w, h) => {
    g.fillStyle = '#081019'; g.fillRect(0, 0, w, h); texto(g, 'Concentración (mol/L) · últimos 30 s', 24, 32, 30, '#cfe0ff', 700, 'left');
    const mx = trazar(g, 72, 62, w - 96, 250, 6); for (let i = 0; i <= 2; i++) texto(g, fmt(mx * (2 - i) / 2, 3), 62, 62 + 125 * i, 22, '#8fa4c8', 500, 'right');
    texto(g, '● NO₂', 130, 344, 30, '#ffa04a'); texto(g, '● N₂O₄', 280, 344, 30, '#8fd0ff');
    const v = E.velocidades(s), m = Math.max(v.vf, v.vr, 1e-9);
    for (const [i, n, val2, c] of [[0, 'directa  N₂O₄ → 2 NO₂', v.vf, '#7dffb0'], [1, 'inversa  2 NO₂ → N₂O₄', v.vr, '#ff8d9d']]) { const y = 396 + i * 48; texto(g, n, 24, y, 25, '#dfe8fa', 600, 'left'); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(340, y - 13, 400, 26); g.fillStyle = c; g.fillRect(340, y - 13, 400 * val2 / m, 26); }
    const sen = E.sentido(s); texto(g, sen ? `Q ${sen === 'directa' ? '<' : '>'} Kc: avanza la reacción ${sen}` : 'Q = Kc: equilibrio dinámico', w / 2, 488, 30, sen ? '#ffd45e' : '#7dffb0', 800);
  });
  const pintarLcd = () => lcd.pintar((g, w, h) => { g.fillStyle = '#06130d'; g.fillRect(0, 0, w, h); const c = val.T > 310 ? '#ff9a6a' : val.T < 285 ? '#8fd8ff' : '#6dffb0'; texto(g, `${fmt(val.T, 0)} K`, 150, h / 2 + 4, 92, c, 700); texto(g, `${fmt(val.T - 273.15, 0)} °C`, 400, h / 2 + 4, 66, c, 500); });
  const mot = polvo(150, [13, 7, 7], 0xffe6b8, .024, .4); escena.add(mot);

  const muestra = () => { const c = E.concentraciones(s); hist.push([tHist, c.NO2, c.N2O4]); while (hist.length && tHist - hist[0][0] > 32) hist.shift(); };
  const sincronizar = () => { s.T = val.T; s.V = val.V; s.cat = val.catalizador; };
  const avisos = new Set(), unaVez = (k, t, seg = 8) => { if (!avisos.has(k)) { avisos.add(k); avisar(t, seg); } };
  function marcar() { sincronizar(); cambio = 0; muestra(); tPint = 0; }
  let tPint = 0;
  function poner(id, v) {
    if (id === 'reiniciar') { Object.assign(val, { T: 298, V: 1, catalizador: false }); Object.assign(s, E.crear({ recien: true })); hist = []; tHist = 0; tRe = 0; kCat = 0; poblar(); marcar(); audio.efecto('burbuja'); return true; }
    if (id === 'agregar') {
      if (!E.agregar(s)) { audio.efecto('error'); avisar('La jeringa ya tiene demasiado gas. Toca «Reiniciar» para vaciarla.', 4); return; }
      soplo = 1; marcar(); audio.efecto('burbuja'); unaVez('ag', 'El N₂O₄ que entra es incoloro. Mira cómo, poco a poco, una parte se rompe en NO₂ pardo.', 6); return true;
    }
    if (id === 'catalizador') { val.catalizador = !!v; marcar(); audio.efecto('clic'); if (val.catalizador) unaVez('cat', 'Este catalizador es imaginario (la reacción real ya es muy rápida). Acelera igual las dos direcciones: se llega antes al equilibrio, pero a la misma composición.', 9); return true; }
    if (id === 'T') { const antes = val.T; val.T = lim(+v, 250, 400); marcar(); pintarLcd(); if (Math.abs(val.T - antes) > 8) audio.efecto('toque'); return; }
    if (id === 'V') { val.V = lim(+v, .5, 2); marcar(); return; }
  }
  marcar(); pintarLcd(); pintarMon();

  const plano = new THREE.Plane(V(0, 0, 1), 0), golpe = V(); let agarrado = null;
  const cual = ray => { const h = ray.intersectObject(zEmb)[0] ?? ray.intersectObjects([zTanque, frasco, caja, barril, mon], true)[0]; if (!h) return; for (let o = h.object; o; o = o.parent) { if (o === embolo) return 'embolo'; if (o === tanque) return 'tanque'; if (o === frasco) return 'catalizador'; if (o === caja) return 'moleculas'; if (o === mon) return 'curva'; if (o === barril) return 'jeringa'; } };

  return {
    ambiente: 'laboratorio', valores: val,
    camaras: {
      inicio: { pos: [.6, 5.1, 11.4], mira: [.45, 2.8, -.2], fov: 43, ampMax: 2.15 },
      jeringa: { pos: [-.9, 3.4, 7.4], mira: [-.7, 2.05, 0], fov: 41 },
      moleculas: { pos: [CAJA.x, CAJA.y + .25, CAJA.z + 5.6], mira: [CAJA.x, CAJA.y + .1, CAJA.z], fov: 41 },
      curva: { pos: [3.9, 3.6, 3.7], mira: [5.25, 2.85, -1.85], fov: 41 }
    },
    puntos: [
      { id: 'jeringa', n: 'Jeringa sellada', p: [X0 + 2.3, YJ + 1.05, .3], cam: 'jeringa' },
      { id: 'no2', n: 'NO₂ (pardo)', p: [CAJA.x + 1.7, CAJA.y - .5, CAJA.z + .6], cam: 'moleculas' },
      { id: 'n2o4', n: 'N₂O₄ (incoloro)', p: [CAJA.x - 1.7, CAJA.y - .5, CAJA.z + .6], cam: 'moleculas' },
      { id: 'catalizador', n: 'Catalizador', p: () => val.catalizador ? [X0 + .25, YJ + .95, .4] : [X0 - .5, .75, 1.45], cam: 'jeringa' }],
    controles: [
      { id: 'T', t: 'r', n: 'Temperatura del baño', min: 250, max: 400, paso: 1, u: 'K', d: 0 },
      { id: 'V', t: 'r', n: 'Volumen de la jeringa', min: .5, max: 2, paso: .05, u: 'L', d: 2 },
      { id: 'agregar', t: 'b', pri: true, n: '+ N₂O₄' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' },
      { id: 'catalizador', t: 's', n: 'Catalizador (hipotético)' }],
    poner,
    estado: () => { const v = E.velocidades(s); return { ...val, N2O4: s.N2O4, NO2: s.NO2, Q: E.Q(s), Kc: E.Kc(s.T), enEquilibrio: E.enEquilibrio(s), sentido: E.sentido(s), vf: v.vf, vr: v.vr, color: E.color(s), t: tRe, total: s.total }; },
    lecturas() {
      const c = E.concentraciones(s), sen = E.sentido(s);
      return [['[NO₂] pardo', fmt(c.NO2, 4) + ' mol/L'], ['[N₂O₄] incoloro', fmt(c.N2O4, 4) + ' mol/L'], ['Q = [NO₂]²/[N₂O₄]', fmt(E.Q(s), E.Q(s) < .1 ? 4 : 2)], [`Kc a ${fmt(val.T, 0)} K`, E.Kc(val.T) < 1e-3 ? E.Kc(val.T).toExponential(1).replace('.', ',').replace(',', '.') : fmt(E.Kc(val.T), E.Kc(val.T) < .1 ? 4 : 2)], ['Reacción neta', sen ? `avanza la ${sen}` : 'ninguna: equilibrio dinámico'], ['Gas en la jeringa', `${fmt(s.NO2 * 1000, 1)} mmol NO₂ + ${fmt(s.N2O4 * 1000, 1)} mmol N₂O₄`]];
    },
    grafica: { titulo: 'Concentraciones en los últimos 30 s (mol/L)', leyenda: [['NO₂', '#ffa04a'], ['N₂O₄', '#8fd0ff']], dibujar(g, w, h) { const mx = trazar(g, 34, 6, w - 40, h - 18, 2.4); g.font = '10px Figtree,sans-serif'; g.fillStyle = 'rgba(210,225,255,.75)'; g.textAlign = 'left'; g.fillText(fmt(mx, 3), 1, 12); g.fillText('0', 22, h - 12); } },
    presionar(ray) { if (cual(ray) !== 'embolo') return false; agarrado = true; if (ray.ray.intersectPlane(plano, golpe)) agarrado = golpe.x - (X0 + LV * val.V); return true; },
    mover(ray) { if (agarrado === null || !ray.ray.intersectPlane(plano, golpe)) return; const v = Math.round(lim((golpe.x - agarrado - X0) / LV, .5, 2) * 20) / 20; if (v !== val.V) { poner('V', v); refrescar(); } },
    soltar() { if (agarrado !== null) audio.efecto('clic'); agarrado = null; },
    sobre: ray => !!cual(ray),
    tocar(ray) {
      const c = cual(ray); if (c === 'tanque') { poner('agregar'); refrescar(); return; }
      if (c === 'catalizador') { poner('catalizador', !val.catalizador); refrescar(); return 'catalizador'; }
      return c === 'jeringa' || c === 'embolo' ? 'jeringa' : undefined;
    },
    tick(dt, t) {
      mot.userData.u.t.value = t; ug.t.value = esc.quieto ? 0 : t; tRe += dt; tHist += dt; cambio += dt;
      sincronizar(); E.avanzar(s, dt);
      if (t > 1.5) unaVez('inicio', 'El NO₂ es tóxico: por eso la jeringa está sellada. Las moléculas están enormemente ampliadas y la reacción va muchísimo más lenta que la real. Prueba a calentar o a empujar el émbolo.', 10);
      // émbolo y gas
      embolo.position.x += (X0 + LV * val.V - embolo.position.x) * (1 - Math.exp(-dt * 14));
      const largo = embolo.position.x - X0; gas.scale.x = largo; ug.largo.value = largo; ug.c.value = s.NO2 / s.V; ug.cam.value.copy(esc.camara.position).sub(gas.position); soplo = Math.max(0, soplo - dt * .5); ug.turb.value = soplo;
      volante.rotation.y = soplo > 0 ? soplo * soplo * 9 : 0;
      kCat += ((val.catalizador ? 1 : 0) - kCat) * (1 - Math.exp(-dt * 3.5)); const k = suave(0, 1, kCat);
      malla.position.set(mez(X0 - .5, X0 + .28, k), mez(.72, YJ, k) + Math.sin(Math.PI * k) * 1.4, mez(1.45, 0, k)); malla.rotation.y = (1 - k) * Math.PI / 2; malla.scale.setScalar(mez(.55, 1, k)); platino.emissiveIntensity = k * .25 * (1 + .4 * Math.sin(t * 5));
      // baño
      const frio = lim((292 - val.T) / 42, 0, 1), calor = lim((val.T - 305) / 95, 0, 1);
      aguaMat.color.setRGB(.05, .3, .62).lerp(new THREE.Color(.75, .24, .04), calor); if (frio > 0) aguaMat.color.lerp(new THREE.Color(.35, .65, .85), frio * .6); aguaMat.emissive.copy(aguaMat.color).multiplyScalar(.35);
      res.emissiveIntensity = calor * 3.5; luzBano.intensity = calor * 7; luzBano.color.set(0xff5a20);
      const nh = Math.round(frio * 44); hs.forEach((h, i) => { const on = h.o < frio * 1.05 && nh > 0; hielos.setMatrixAt(i, matriz(h.x, on ? h.y + Math.sin(t * 1.3 + h.f) * .025 : -9, h.z, h.rx, h.ry + Math.sin(t * .3 + h.f) * .2, h.rx * .5)); }); hielos.instanceMatrix.needsUpdate = true;
      bs.forEach((b, i) => { const on = i < calor * NB; b.u = (b.u + dt * b.v * (.4 + calor)) % 1; burb.setMatrixAt(i, on ? matriz(bx + b.x + Math.sin(t * 6 + i) * .02, .22 + b.u * (BH - .32), b.z, 0, 0, 0, .5 + b.u) : matriz(0, -9, 0)); }); burb.instanceMatrix.needsUpdate = true;
      moleculas(dt);
      muestra();
      tPint -= dt; if (tPint <= 0) { tPint = .15; pintarMon(); const c = cuantas(); pintarRot(c.n4, c.n2); }
    }
  };
}
