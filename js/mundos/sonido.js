// Taller de sonido: una guitarra, una flauta de bambú y un tambor panameño; el aire que se comprime, el oído y la campana de vacío.
// Frecuencias, notas y Doppler salen de js/modelos/sonido.js. La vibración y las ondas se dibujan en cámara lentísima y a escala aproximada.
import { azar, detallar, mallaSDF, instancias, matriz, lienzo, unir, tubo, lim, mez, suave, fmt, smin, smax, elip, caps, flecha, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as S from '../modelos/sonido.js';

const X_PUENTE = 2.7, X_CEJA = -2.7, Y_G = 2.35, ALFAS = [2.405, 3.832, 5.136, 5.52, 6.38], C_VIS = 2.3;
const NOM = { cuerda: 'Guitarra', flauta: 'Flauta', tambor: 'Tambor' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const { L: solL, pared } = laboratorio(esc, escena); solL.intensity = 2.9; pared.material.color.setRGB(.2, .24, .28);
  esc.dof.uniforms.uAp.value = .28; esc.bloom.strength = .34; escena.environmentIntensity = .85; esc.fin.uniforms.uSat.value = 1.1;
  // aquí no hacen falta los libros de la mesa: distraen detrás del oído
  escena.traverse(o => { const p = o.geometry?.parameters; if (p && p.height === .2 && p.depth === 1.15) o.visible = false; });
  const L2 = new THREE.DirectionalLight(0x9fc4ff, 1.1); L2.position.set(7, 6, 6); escena.add(L2);
  const val = { instrumento: 'cuerda', largo: .64, tension: 100, armonico: 1, vaso: false, vel: 0 };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (x = 0, y = 0, z = 0, padre = escena) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const barra = (a, b, r, mat, padre = escena, lados = 10) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), lados), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const acero = std(0xd5dae0, { metalness: 1, roughness: .25 }), laton = std(0xd6a94e, { metalness: 1, roughness: .26 }), negro = std(0x151518, { roughness: .45 }), cromo = std(0xeef2f6, { metalness: 1, roughness: .12 });

  // ——— Paneles acústicos de cuñas y marco de madera ———
  const cunaG = new THREE.CylinderGeometry(0, .34, .34, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
  const cunas = instancias(cunaG, std(0xffffff, { roughness: .97, flatShading: true, envMapIntensity: .3 }), 34 * 15, (i, m, c) => { const x = -7.85 + (i % 34) * .48, y = .38 + (i / 34 | 0) * .48, par = ((i % 34 >> 1) + (i / 34 / 2 | 0)) % 2; return matriz(x, y, -3.35, 0, 0, 0, 1, 1, par ? 1.25 : .85); }, { sombra: false });
  { const c = new THREE.Color(); for (let i = 0; i < cunas.count; i++) cunas.setColorAt(i, c.set((((i % 34) >> 2) + ((i / 34 | 0) >> 2)) % 2 ? 0x161b27 : 0x1b1824).multiplyScalar(.9 + R() * .2)); } escena.add(cunas);
  const marcoM = detallar(std(0x6d4022, { roughness: .45 }), { escala: 2, estirar: [1, 5, 3], color2: 0x3a200e, contraste: 1.4 });
  pon(caja(16.8, 7.3, .14), std(0x12151d), 0, 3.75, -3.62); for (const y of [.09, 7.42]) pon(caja(16.9, .18, .42), marcoM, 0, y, -3.35); for (const x of [-8.36, 8.36]) pon(caja(.18, 7.3, .42), marcoM, x, 3.75, -3.35);

  // ————————————————— Guitarra —————————————————
  const guitarra = grupo();
  const silueta = new THREE.Shape(); // caja en forma de ocho, mitad mayor a la derecha
  silueta.moveTo(.35, .22); silueta.bezierCurveTo(.36, .92, 1.5, 1.08, 1.75, .74); silueta.bezierCurveTo(1.98, .52, 2.12, .62, 2.32, .85); silueta.bezierCurveTo(2.9, 1.52, 4.2, 1.22, 4.2, 0);
  silueta.bezierCurveTo(4.2, -1.22, 2.9, -1.52, 2.32, -.85); silueta.bezierCurveTo(2.12, -.62, 1.98, -.52, 1.75, -.74); silueta.bezierCurveTo(1.5, -1.08, .36, -.92, .35, -.22); silueta.lineTo(.35, .22);
  const lado = detallar(new THREE.MeshPhysicalMaterial({ color: 0x7c3a17, roughness: .24, clearcoat: 1, clearcoatRoughness: .1 }), { escala: 2.2, estirar: [.4, 5, 3], color2: 0x3f1a08, contraste: 1.6 });
  pon(new THREE.ExtrudeGeometry(silueta, { depth: .6, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 3, curveSegments: 40 }).translate(0, 0, -.38), lado, 0, Y_G, 0, guitarra);
  const veta = lienzo(1024, 768, (g, w, h) => { const gr = g.createRadialGradient(w * .62, h / 2, 40, w * .62, h / 2, w * .55); gr.addColorStop(0, '#f0b861'); gr.addColorStop(.6, '#d98d34'); gr.addColorStop(1, '#6e2c0c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const a = azar(3); for (let y = 0; y < h; y += 3 + a() * 5) { g.strokeStyle = `rgba(90,40,8,${.08 + a() * .22})`; g.lineWidth = .8 + a() * 2; g.beginPath(); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * .006 + y) * 2); g.stroke(); } });
  veta.repeat.set(1 / 4.2, 1 / 2.9); veta.offset.set(-.1 / 4.2, .5);
  const tapa = new THREE.MeshPhysicalMaterial({ map: veta, roughness: .3, clearcoat: .9, clearcoatRoughness: .12, envMapIntensity: .6 });
  pon(new THREE.ShapeGeometry(silueta, 40), tapa, 0, Y_G, .264, guitarra, false);
  const filo = silueta.getSpacedPoints(160).map(p => [p.x, p.y + Y_G, .27]);
  pon(tubo(filo, .026, 400, 6, true), std(0xf3e6c8, { roughness: .35 }), 0, 0, 0, guitarra);
  // boca y roseta
  pon(new THREE.CircleGeometry(.43, 48), new THREE.MeshBasicMaterial({ color: 0x0a0503 }), 1.5, Y_G, .267, guitarra, false);
  for (const [r, g, c] of [[.46, .018, 0x1a0e06], [.52, .03, 0xf0e2bc], [.57, .012, 0x1a0e06], [.61, .012, 0x2c7a6a]]) pon(new THREE.TorusGeometry(r, g, 8, 64), std(c, { roughness: .3 }), 1.5, Y_G, .27, guitarra, false).scale.z = .3;
  // golpeador
  { const s = new THREE.Shape(); s.moveTo(1.2, -.5); s.bezierCurveTo(1.5, -1.05, 2.3, -.85, 2.35, -.55); s.bezierCurveTo(2.1, -.38, 1.9, -.62, 1.2, -.5); pon(new THREE.ShapeGeometry(s, 24), new THREE.MeshPhysicalMaterial({ color: 0x3a1206, roughness: .2, clearcoat: 1 }), 0, Y_G, .272, guitarra, false); }
  const ebano = detallar(std(0x2a1a10, { roughness: .35 }), { escala: 2, estirar: [.4, 6, 6], color2: 0x150b05, contraste: 1.5 });
  pon(caja(.16, 1.05, .1), ebano, X_PUENTE + .06, Y_G, .31, guitarra); pon(caja(.035, .72, .09), std(0xf4ead2), X_PUENTE, Y_G, .38, guitarra);
  for (let i = 0; i < 6; i++) pon(new THREE.SphereGeometry(.026, 10, 8), std(0xf4ead2), X_PUENTE + .12, Y_G - .275 + i * .11, .36, guitarra);
  // mástil, diapasón y trastes
  const cedro = detallar(std(0xa0602e, { roughness: .35 }), { escala: 2.4, estirar: [.35, 5, 5], color2: 0x6a3814, contraste: 1.4 });
  pon(caja(3.45, .6, .26), cedro, -1.17, Y_G, .14, guitarra);
  pon(caja(3.75, .64, .06), ebano, -.84, Y_G, .3, guitarra);
  for (let n = 1; n <= 15; n++) { const x = X_PUENTE - (X_PUENTE - X_CEJA) * 2 ** (-n / 12); if (x < 1.05) pon(caja(.022, .65, .035), cromo, x, Y_G, .335, guitarra); if ([3, 5, 7, 9].includes(n)) { const x0 = X_PUENTE - (X_PUENTE - X_CEJA) * 2 ** (-(n - .5) / 12); pon(new THREE.CircleGeometry(.045, 16), std(0xf6f0e0, { roughness: .2 }), x0, Y_G, .332, guitarra, false); } }
  pon(caja(.07, .64, .09), std(0xf4ead2), X_CEJA, Y_G, .34, guitarra);
  { const s = new THREE.Shape(); s.moveTo(X_CEJA, .31); s.lineTo(-3.85, .45); s.quadraticCurveTo(-4.05, 0, -3.85, -.45); s.lineTo(X_CEJA, -.31); pon(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), cedro, 0, Y_G, .1, guitarra); }
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, x = -3.05 - (i % 3) * .3; pon(new THREE.CylinderGeometry(.04, .04, .16, 12).rotateX(Math.PI / 2), cromo, x, Y_G + s * .25, .32, guitarra); barra(V(x, Y_G + s * .35, .16), V(x, Y_G + s * .62, .16), .025, cromo, guitarra); pon(new THREE.SphereGeometry(.085, 14, 10), std(0xf2e8d0, { roughness: .25 }), x, Y_G + s * .66, .16, guitarra).scale.set(.8, 1.25, .5); barra(V(x, Y_G + s * .25, .38), V(X_CEJA, Y_G - .275 + (s > 0 ? 5 - i : i - 3) * .11, .4), .006, acero, guitarra, 5); }
  // cinco cuerdas quietas (todas menos la que suena)
  for (let i = 0; i < 6; i++) if (i !== 3) barra(V(X_CEJA, Y_G - .275 + i * .11, .41), V(X_PUENTE, Y_G - .275 + i * .11, .43), .0045 + (5 - i) * .0009, i < 3 ? laton : acero, guitarra, 5);
  const Y_C = Y_G - .275 + 3 * .11;
  // cejilla móvil: acorta la parte que vibra
  const cejilla = grupo(0, Y_G, .4, guitarra); const rojo = new THREE.MeshPhysicalMaterial({ color: 0xc8321e, roughness: .25, clearcoat: 1, metalness: .3 });
  pon(caja(.14, .86, .09), rojo, -.05, 0, .06, cejilla); pon(caja(.1, .1, .5), rojo, -.05, .45, -.18, cejilla); pon(caja(.1, .1, .5), rojo, -.05, -.45, -.18, cejilla); pon(new THREE.CylinderGeometry(.08, .08, .12, 16).rotateX(Math.PI / 2), cromo, -.05, .46, .12, cejilla);
  // soportes
  const madera = detallar(std(0x8a5a30, { roughness: .5 }), { escala: 2, estirar: [4, .6, 4], color2: 0x56331a, contraste: 1.3 });
  for (const [x, y] of [[3.2, Y_G - 1.16], [-1.6, Y_G - .3]]) { pon(caja(.34, y - .1, .4), madera, x, (y - .1) / 2 + .08, -.08, guitarra); pon(caja(.6, .1, .8), negro, x, y - .02, .02, guitarra); pon(caja(1.1, .14, 1.1), madera, x, .07, 0, guitarra); }

  // ——— Cuerda que vibra (en un sombreador: onda estacionaria) ———
  const uC = { x0: { value: 0 }, x1: { value: X_PUENTE }, n: { value: 1 }, a: { value: 0 }, c: { value: 1 } };
  const cuerdaM = (c, fantasma, op) => new THREE.ShaderMaterial({ transparent: op < 1, depthWrite: op === 1, uniforms: { ...uC, col: { value: new THREE.Color(...c) }, op: { value: op }, f: { value: fantasma } },
    vertexShader: 'uniform float x0,x1,n,a,c,f;varying vec3 nn;void main(){nn=normalize(normalMatrix*normal);vec3 p=position;float u=p.x;p.x=mix(x0,x1,u);p.y+=a*sin(3.14159265*n*u)*(f==0.?c:f);p.z+=.02*sin(3.14159265*u);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform vec3 col;uniform float op;varying vec3 nn;void main(){gl_FragColor=vec4(col*(.55+.45*abs(nn.z)),op);}' });
  const hiloG = new THREE.CylinderGeometry(.018, .018, 1, 8, 220, true).rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  for (const [fan, c, op] of [[0, [3.2, 2.1, .7], 1], [1, [1.6, .9, .25], .35], [-1, [1.6, .9, .25], .35]]) { const m = pon(hiloG, cuerdaM(c, fan, op), 0, Y_C, .47, guitarra, false); m.frustumCulled = false; }
  const nodos = Array.from({ length: 6 }, () => pon(new THREE.SphereGeometry(.052, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.6, 3) }), 0, Y_C, .5, guitarra, false));

  // ————————————————— Flauta de bambú —————————————————
  const flauta = grupo(0, 2.55, 0); const RF = .44;
  const bambu = detallar(std(0xc9a457, { roughness: .34, side: THREE.DoubleSide }), { escala: 3, estirar: [.25, 7, 7], color2: 0x9a7a34, contraste: 1.4, relieve: .008 });
  const dentro = std(0x5a4118, { roughness: .8, side: THREE.BackSide });
  const cana = pon(new THREE.CylinderGeometry(RF, RF, 1, 48, 1, true, Math.PI * .5, Math.PI).rotateZ(Math.PI / 2), bambu, 0, 0, 0, flauta);
  const interior = pon(new THREE.CylinderGeometry(RF * .93, RF * .93, 1, 48, 1, true, Math.PI * .5, Math.PI).rotateZ(Math.PI / 2), dentro, 0, 0, 0, flauta, false);
  const frente = pon(new THREE.CylinderGeometry(RF, RF, 1, 48, 1, true, -Math.PI * .5, Math.PI).rotateZ(Math.PI / 2), vidrio(0xffe2a0, .045), 0, 0, 0, flauta, false);
  // en las puntas y arriba la caña queda entera: el resto se abre para ver el aire
  const mangas = [-1, 1].map(() => pon(new THREE.CylinderGeometry(RF, RF, 1, 48, 1, true, -Math.PI * .5, Math.PI).rotateZ(Math.PI / 2), bambu, 0, 0, 0, flauta));
  const lomo = pon(new THREE.CylinderGeometry(RF, RF, 1, 24, 1, true, Math.PI * .22, Math.PI * .28).rotateZ(Math.PI / 2), bambu, 0, 0, 0, flauta);
  const cantos = [-1, 1].map(s => pon(new THREE.CylinderGeometry(.022, .022, 1, 10).rotateZ(Math.PI / 2), std(0xf0d890, { roughness: .4 }), 0, s * RF * .97, 0, flauta));
  const anillo = (col, r, g) => pon(new THREE.TorusGeometry(r, g, 12, 48).rotateY(Math.PI / 2), std(col, { roughness: .5 }), 0, 0, 0, flauta);
  const bocaF = anillo(0x8a6a28, RF * .98, .05), finF = anillo(0x8a6a28, RF * .98, .05);
  const nudos = Array.from({ length: 2 }, () => anillo(0xa8843a, RF + .012, .038)), hilos = Array.from({ length: 6 }, (_, i) => anillo(i % 2 ? 0x8a2016 : 0x1c140c, RF + .012, .016));
  const agujeros = Array.from({ length: 6 }, () => { const g = grupo(0, RF * .88, RF * .47, flauta); g.rotation.x = .5; pon(new THREE.CircleGeometry(.085, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x120a03 }), 0, .018, 0, g, false); pon(new THREE.TorusGeometry(.088, .016, 8, 24).rotateX(Math.PI / 2), std(0x6a4a1a), 0, .018, 0, g, false); return g; });
  const embocadura = grupo(0, RF * .94, RF * .35, flauta); embocadura.rotation.x = .38; pon(new THREE.CylinderGeometry(.11, .13, .07, 24), std(0x8a6a28), 0, 0, 0, embocadura); pon(new THREE.CircleGeometry(.075, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e0702 }), 0, .037, 0, embocadura, false);
  const apoyosF = [-1, 1].map(() => { const g = grupo(0, -2.55, 0, flauta); pon(caja(.2, 2.15, .3), madera, 0, 1.15, -.1, g); pon(new THREE.TorusGeometry(RF + .05, .07, 10, 32, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), negro, 0, 2.55, 0, g); pon(caja(.9, .14, .9), madera, 0, .07, -.05, g); return g; });
  // aire dentro del tubo y curva de presión
  const uT = { n: { value: 1 }, L: { value: 3 }, a: { value: 0 }, s: { value: 0 }, c: { value: 0 }, px: { value: 600 } };
  { const N = 850, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const r = Math.sqrt(R()) * RF * .82, a = R() * 6.283; p[i * 3] = (i % 100) / 99 + (R() - .5) * .012; p[i * 3 + 1] = Math.sin(a) * r; p[i * 3 + 2] = Math.cos(a) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uT, vertexShader: 'uniform float n,L,a,s,c,px;varying float v;void main(){vec3 p=position;float u=p.x;p.x=(u-.5)*L+a*min(L/n*.16,.32)*cos(3.14159265*n*u)*s;v=a*sin(3.14159265*n*u)*s;vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=px*.042/-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float v;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;vec3 c=v>0.?mix(vec3(.28,.48,.8),vec3(1.9,.9,.2),clamp(v*1.4,0.,1.)):mix(vec3(.28,.48,.8),vec3(.08,.16,.5),clamp(-v*1.4,0.,1.));gl_FragColor=vec4(c,smoothstep(.5,.2,d)*.85);}' })); pts.frustumCulled = false; flauta.add(pts); }
  const NP = 120, curvaG = new THREE.BufferGeometry(); curvaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NP + 1) * 3), 3));
  const curva = new THREE.Line(curvaG, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 1.6, .4) })); curva.position.y = 1.05; curva.frustumCulled = false; flauta.add(curva);
  const ejeP = pon(caja(1, .008, .008), std(0x8899aa, { emissive: 0x556677 }), 0, 1.05, 0, flauta, false);
  const letreroP = (() => { const t = lienzo(512, 96, g => { g.fillStyle = '#ffcb70'; g.font = '700 50px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('presión del aire', 256, 62); }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(2.6, .49, 1); s.position.set(0, 1.75, 0); flauta.add(s); return s; })();

  // ————————————————— Tambor panameño: tronco de cedro, cuero, cuerdas y cuñas —————————————————
  const tambor = grupo(0, 0, 0);
  const cedroT = detallar(new THREE.MeshPhysicalMaterial({ color: 0x8c3f1a, roughness: .38, clearcoat: .7, clearcoatRoughness: .2 }), { escala: 2, estirar: [6, .35, 6], color2: 0x4a1d0a, contraste: 1.6, relieve: .015 });
  const soga = std(0xd8c191, { roughness: .9 });
  const cuerpoT = grupo(0, 0, 0, tambor);
  const ALT = 2.15; // el cuero queda a 2.4 de altura
  pon(torno([[0, -ALT], [.66, -ALT], [.7, -ALT + .12], [.76, -1.35], [.9, -.6], [1, -.16], [.99, 0], [.9, 0]], 56), cedroT, 0, 0, 0, cuerpoT);
  for (const [y, r] of [[-.04, 1.04], [-.16, 1.045], [-1.45, .785]]) pon(new THREE.TorusGeometry(r, .038, 10, 72).rotateX(Math.PI / 2), soga, 0, y, 0, cuerpoT);
  for (const y of [-2.05, -1.72]) pon(new THREE.TorusGeometry(y < -2 ? .71 : .73, .03, 8, 60).rotateX(Math.PI / 2), std(0x1e120a), 0, y, 0, cuerpoT);
  { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832 + .1; pts.push(V(Math.cos(a) * (i % 2 ? .81 : 1.06), i % 2 ? -1.45 : -.15, Math.sin(a) * (i % 2 ? .81 : 1.06))); } for (let i = 0; i < 16; i++) barra(pts[i], pts[i + 1], .024, soga, cuerpoT, 6);
    for (let i = 0; i < 8; i++) { const a = (i * 2 + 1) / 16 * 6.2832 + .1, g = grupo(Math.cos(a) * .83, -1.33, Math.sin(a) * .83, cuerpoT); g.rotation.y = -a; const c = pon(new THREE.CylinderGeometry(.11, .035, .5, 4).rotateY(Math.PI / 4), madera, .055, 0, 0, g); c.scale.z = 1.3; c.rotation.z = -.14; } }
  // cuero: malla polar que vibra con la forma de Bessel de cada modo
  const NR = 30, NA = 72, memG = new THREE.BufferGeometry(), memP = new Float32Array((NR + 1) * (NA + 1) * 3), memC = new Float32Array(memP.length), memU = new Float32Array((NR + 1) * (NA + 1) * 2), memI = [];
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const k = i * (NA + 1) + j, r = i / NR, a = j / NA * 6.2832; memP[k * 3] = Math.cos(a) * r; memP[k * 3 + 2] = Math.sin(a) * r; memU[k * 2] = .5 + Math.cos(a) * r * .5; memU[k * 2 + 1] = .5 + Math.sin(a) * r * .5; if (i < NR && j < NA) { const b = k + NA + 1; memI.push(k, k + 1, b, b, k + 1, b + 1); } }
  memG.setAttribute('position', new THREE.BufferAttribute(memP, 3)); memG.setAttribute('color', new THREE.BufferAttribute(memC, 3)); memG.setAttribute('uv', new THREE.BufferAttribute(memU, 2)); memG.setIndex(memI);
  const cueroTx = lienzo(512, 512, (g, w) => { g.fillStyle = '#dcc397'; g.fillRect(0, 0, w, w); const a = azar(9); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${a() < .5 ? '120,80,40' : '250,238,210'},${.04 + a() * .09})`; g.beginPath(); g.ellipse(a() * w, a() * w, 3 + a() * 22, 2 + a() * 14, a() * 3, 0, 7); g.fill(); } const gr = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2); gr.addColorStop(.25, 'rgba(110,70,35,.28)'); gr.addColorStop(.6, 'rgba(110,70,35,0)'); gr.addColorStop(1, 'rgba(90,50,20,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const cuero = pon(memG, new THREE.MeshStandardMaterial({ map: cueroTx, vertexColors: true, roughness: .62, side: THREE.DoubleSide }), 0, .035, 0, cuerpoT); cuero.scale.set(.99, 1, .99); cuero.frustumCulled = false;
  pon(new THREE.TorusGeometry(1.0, .05, 10, 80).rotateX(Math.PI / 2), std(0xcdb07c, { roughness: .7 }), 0, .02, 0, cuerpoT);
  const J = (m, x) => { let t = 1; for (let i = 1; i <= m; i++) t *= x / 2 / i; let s = t; for (let k = 1; k < 22; k++) { t *= -(x * x / 4) / (k * (k + m)); s += t; } return s; };
  let modoMalla = 0, forma = null;
  function prepararModo(n) { const [m] = S.FORMAS[n - 1], al = ALFAS[n - 1]; forma = new Float32Array((NR + 1) * (NA + 1)); let max = 0; for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const k = i * (NA + 1) + j; forma[k] = i === NR ? 0 : J(m, al * i / NR) * Math.cos(m * j / NA * 6.2832); max = Math.max(max, Math.abs(forma[k])); } for (let k = 0; k < forma.length; k++) forma[k] /= max; modoMalla = n; }
  function moverCuero(amp, c) { if (modoMalla !== val.armonico) prepararModo(val.armonico); for (let k = 0; k < forma.length; k++) { const f = forma[k], d = f * c; memP[k * 3 + 1] = d * amp * .26; const h = lim(d * amp * 1.5, -1, 1), nodo = (1 - suave(0, .09, Math.abs(f))) * amp; memC[k * 3] = 1 + Math.max(0, h) * .45 - Math.max(0, -h) * .35 - nodo * .6; memC[k * 3 + 1] = 1 - Math.abs(h) * .16 - nodo * .25; memC[k * 3 + 2] = 1 + Math.max(0, -h) * .5 - Math.max(0, h) * .45 + nodo * .35; } memG.attributes.position.needsUpdate = memG.attributes.color.needsUpdate = true; memG.computeVertexNormals(); }
  const pieT = Array.from({ length: 3 }, (_, i) => pon(caja(.4, .16, .3), madera, 0, .08, 0, tambor));
  // mazo para golpear
  const mazo = grupo(0, 0, 0, tambor); barra(V(0, 0, 0), V(1.35, .35, .1), .055, madera, mazo); pon(new THREE.SphereGeometry(.14, 20, 14), std(0x9a3020, { roughness: .8 }), 0, 0, 0, mazo);

  // ————————————————— Oído: pabellón, conducto, tímpano, huesecillos y cóclea —————————————————
  const oido = grupo(5.65, 2.35, 0);
  const piel = new THREE.MeshPhysicalMaterial({ color: 0xbd8062, roughness: .68, clearcoat: .06, sheen: .5, sheenColor: new THREE.Color(0xff9a80), envMapIntensity: .5 });
  {
    const borde = [[-.12, -.62], [.14, -.55], [.24, -.25], [.4, .12], [.42, .48], [.24, .75], [-.06, .82], [-.34, .66], [-.42, .32], [-.36, -.02]];
    const anti = [[.04, -.36], [.16, -.05], [.22, .28], [.1, .5], [-.12, .55]];
    const cad = (p, x, y, z, r, zz) => { let d = 9; for (let i = 0; i < p.length - 1; i++) d = Math.min(d, caps(x, y, z, [p[i][0], p[i][1], zz], [p[i + 1][0], p[i + 1][1], zz], r)); return d; };
    const f = (x, y, z) => { let d = elip(x, y, z, -.01, .14, -.04, .45, .7, .09); d = smin(d, elip(x, y, z, -.14, -.6, 0, .2, .24, .1), .14); d = smax(d, -elip(x, y, z, -.08, -.04, .12, .25, .36, .17), .08); d = smin(d, cad(borde, x, y, z, .085, .05), .09); d = smin(d, cad(anti, x, y, z, .065, .05), .1); d = smin(d, elip(x, y, z, -.37, -.16, .08, .11, .14, .09), .08); return smax(d, -elip(x, y, z, -.13, -.13, .04, .09, .11, .2), .04); };
    const pab = pon(mallaSDF(f, [-.6, -.95, -.28], [.6, 1, .3], .022), piel, -.45, .02, .18, oido); pab.rotation.y = -.3; pab.scale.setScalar(1.18);
  }
  const conducto = pon(tubo([[-.5, -.12, .05], [-.05, -.08, -.02], [.35, -.04, 0], [.72, 0, 0]], .22, 40, 28), new THREE.MeshStandardMaterial({ color: 0xe8958a, roughness: .4, transparent: true, opacity: .42, depthWrite: false, emissive: 0x4a1a14, side: THREE.DoubleSide }), 0, 0, 0, oido, false);
  const timpano = pon(new THREE.CircleGeometry(.235, 40), new THREE.MeshStandardMaterial({ color: 0xf2d8c8, roughness: .35, side: THREE.DoubleSide, emissive: 0x3a1e18 }), .73, 0, 0, oido, false); timpano.rotation.y = -1.05;
  pon(new THREE.TorusGeometry(.24, .022, 10, 40), std(0xd9776a), .73, 0, 0, oido, false).rotation.y = -1.05;
  const hueso = std(0xf4ead4, { roughness: .45, emissive: 0x2a2414 }), huesos = grupo(0, 0, 0, oido);
  barra(V(.75, -.06, 0), V(.9, .22, 0), .035, hueso, huesos); pon(new THREE.SphereGeometry(.07, 14, 10), hueso, .9, .23, 0, huesos); barra(V(.92, .23, 0), V(1.06, .02, 0), .032, hueso, huesos); pon(new THREE.SphereGeometry(.052, 12, 8), hueso, .99, .2, 0, huesos);
  pon(new THREE.TorusGeometry(.065, .022, 8, 20), hueso, 1.12, .01, 0, huesos).rotation.x = .3;
  const cocleaM = std(0xb890d8, { roughness: .35, emissive: 0x3a1a5a, emissiveIntensity: .6 });
  { const pts = []; for (let i = 0; i <= 150; i++) { const u = i / 150, a = Math.PI * .8 + u * Math.PI * 5.2, r = .34 * (1 - u * .82); pts.push([1.5 + Math.cos(a) * r, -.05 + Math.sin(a) * r, u * .14]); } pon(tubo([[1.19, .02, 0], ...pts], .065, 260, 14), cocleaM, 0, 0, 0, oido); }
  for (const [rx, ry] of [[0, 0], [1.57, 0], [0, 1.57]]) { const t = pon(new THREE.TorusGeometry(.17, .028, 8, 32, Math.PI * 1.5), cocleaM, 1.28, .3, -.06, oido); t.rotation.set(rx, ry, .4); }
  pon(caja(.14, 1.5, .14), madera, .55, -1.5, -.25, oido); pon(caja(1.4, .16, 1), madera, .55, -2.27, -.15, oido); barra(V(.55, -.8, -.25), V(.5, -.2, -.1), .05, acero, oido);

  // ————————————————— Campana de vacío con timbre y bomba —————————————————
  const camp = grupo(-5.7, 0, .25);
  pon(torno([[0, 0], [1.22, 0], [1.24, .1], [1.14, .2], [0, .2]], 64), std(0x2a2e34, { metalness: .6, roughness: .35 }), 0, 0, 0, camp);
  pon(new THREE.TorusGeometry(1.03, .055, 12, 72).rotateX(Math.PI / 2), std(0x16161a, { roughness: .6 }), 0, .22, 0, camp);
  const domo = pon(torno([[1.02, .22], [1.02, 2.1], [.95, 2.5], [.72, 2.85], [.4, 3.04], [.12, 3.1]], 64), vidrio(0xdff4ff, .06), 0, 0, 0, camp, false); domo.renderOrder = 4;
  pon(torno([[0, 3.08], [.14, 3.08], [.1, 3.16], [.07, 3.24], [.15, 3.34], [.1, 3.42], [0, 3.43]], 24), vidrio(0xdff4ff, .3), 0, 0, 0, camp, false);
  pon(caja(.8, .9, .16), madera, 0, .68, -.1, camp); pon(caja(.9, .1, .5), madera, 0, .25, -.05, camp);
  const campanilla = pon(new THREE.SphereGeometry(.4, 40, 24, 0, 6.2832, 0, 1.5), laton, 0, 1.4, .05, camp); campanilla.rotation.x = Math.PI / 2; campanilla.scale.set(1, .42, 1);
  pon(new THREE.TorusGeometry(.4, .03, 10, 48), laton, 0, 1.4, .06, camp); pon(new THREE.TorusGeometry(.26, .012, 8, 40), laton, 0, 1.4, .19, camp);
  pon(new THREE.SphereGeometry(.07, 16, 10), cromo, 0, 1.4, .32, camp);
  for (const x of [-.12, .12]) { pon(new THREE.CylinderGeometry(.09, .09, .32, 20), std(0xb85a28, { metalness: .7, roughness: .35 }), x, .66, .08, camp); pon(caja(.2, .04, .2), negro, x, .84, .08, camp); }
  const martillo = grupo(.3, .55, .16, camp); barra(V(0, 0, 0), V(.14, .62, 0), .018, acero, martillo); pon(new THREE.SphereGeometry(.07, 14, 10), acero, .14, .62, 0, martillo);
  for (const [a, b] of [[-.16, -.7], [.16, .7]]) pon(tubo([[a, .5, .1], [a * 2, .3, .35], [b, .22, .45]], .016, 24, 6), std(b < 0 ? 0xc02a20 : 0x222222), 0, 0, 0, camp);
  pon(tubo([[-1.15, .1, -.2], [-1.6, .12, -.5], [-1.75, .3, -1.1], [-1.4, .4, -1.5]], .09, 40, 12), std(0x8a3a28, { roughness: .6 }), 0, 0, 0, camp);
  pon(caja(1.3, .7, .8), std(0x2f6a70, { metalness: .4, roughness: .4 }), -.9, .35, -1.65, camp); pon(new THREE.CylinderGeometry(.26, .26, .55, 24).rotateZ(Math.PI / 2), acero, -.9, .9, -1.65, camp);
  const dial = lienzo(256, 256, () => { });
  pon(new THREE.CylinderGeometry(.36, .36, .14, 40).rotateX(Math.PI / 2), laton, .95, .55, 1.05, camp); pon(new THREE.CircleGeometry(.31, 40), std(0xffffff, { map: dial, roughness: .5, emissive: 0xffffff, emissiveMap: dial, emissiveIntensity: .25 }), .95, .55, 1.122, camp, false); pon(caja(.2, .26, .2), negro, .95, .13, 1.05, camp);
  let dialTxt = '';
  function pintarDial(a) { const t = Math.round(a * 100); if (String(t) === dialTxt) return; dialTxt = String(t); const { g } = dial.userData; g.fillStyle = '#f3eee0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = '#17130c'; g.textAlign = 'center'; for (let i = 0; i <= 20; i++) { const an = Math.PI * (.75 + i / 20 * 1.5); g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(128 + Math.cos(an) * 112, 128 + Math.sin(an) * 112); g.lineTo(128 + Math.cos(an) * (i % 5 ? 98 : 90), 128 + Math.sin(an) * (i % 5 ? 98 : 90)); g.stroke(); } g.font = '700 30px Figtree,sans-serif'; g.fillText('AIRE', 128, 92); g.font = '800 38px Figtree,sans-serif'; g.fillText(t + ' %', 128, 206); const an = Math.PI * (.75 + a * 1.5); g.strokeStyle = '#c8301c'; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(an) * 92, 128 + Math.sin(an) * 92); g.stroke(); g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill(); dial.needsUpdate = true; }
  // moléculas de aire dentro de la campana
  const uJ = { t: { value: 0 }, aire: { value: 1 }, px: { value: 600 }, f: { value: 0 }, k: { value: 6 }, a: { value: 0 } };
  { const N = 520, p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { const r = Math.sqrt(R()) * .95, a = R() * 6.283, y = .3 + R() * 2.5; const k = y > 2.1 ? Math.sqrt(Math.max(.05, 1 - ((y - 2.1) / .98) ** 2)) : 1; p[i * 3] = Math.cos(a) * r * k; p[i * 3 + 1] = y; p[i * 3 + 2] = Math.sin(a) * r * k; s[i] = R(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uJ, vertexShader: 'attribute float s;uniform float t,aire,px,f,k,a;varying float v,al;void main(){vec3 p=position;p+=.05*vec3(sin(t*3.+s*40.),cos(t*2.6+s*71.),sin(t*2.2+s*23.));vec3 d=p-vec3(0.,1.4,.05);float r=length(d),ph=k*r-f;p+=normalize(d)*sin(ph)*a*.55/k;v=-cos(ph)*a;al=step(s,aire);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=px*.06/-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float v,al;void main(){float d=length(gl_PointCoord-.5);if(d>.5||al<.5)discard;gl_FragColor=vec4(mix(vec3(.25,.5,.9),vec3(1.5,2.2,2.6),clamp(v,0.,1.))*(1.-.6*clamp(-v,0.,1.)),smoothstep(.5,.15,d)*.8);}' })); camp.add(m); }

  // ————————————————— El aire: miles de moléculas que se comprimen y se separan —————————————————
  const uA = { src: { value: V(1.5, Y_G, 0) }, k: { value: 3 }, f: { value: 0 }, a: { value: .6 }, beta: { value: 0 }, px: { value: 600 } };
  { const NX = 190, NY = 74, N = NX * NY, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = -7.6 + (i % NX + R() * .6) * (15.2 / NX); p[i * 3 + 1] = .25 + ((i / NX | 0) + R() * .6) * (6.5 / NY); p[i * 3 + 2] = -2.5 + R() * 1.3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uA, vertexShader: `uniform vec3 src;uniform float k,f,a,beta,px;varying float v,al;void main(){vec3 p=position;vec2 d=p.xy-src.xy;float r=length(d),b=1.-beta*beta;
      float ct=(beta*d.x+sqrt(beta*beta*d.x*d.x+b*r*r))/b,ph=k*ct-f,at=a/(1.+r*.13);p.xy+=d/max(r,.001)*sin(ph)*at*.75/k*smoothstep(0.,.8,r);v=-cos(ph)*at;al=smoothstep(.25,1.2,r);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.03+.045*clamp(v,0.,1.))/-q.z;gl_Position=projectionMatrix*q;}`, fragmentShader: 'varying float v,al;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float c=clamp(v*1.25,0.,1.),r=clamp(-v*1.25,0.,1.);vec3 col=mix(vec3(.12,.26,.58),vec3(.8,2.3,2.8),c*c)*(1.-.85*r);gl_FragColor=vec4(col,smoothstep(.5,.2,d)*(.38+.6*c*c)*al);}' })); m.frustumCulled = false; escena.add(m); }
  const mot = polvo(180, [14, 7, 6], 0xffe6b8, .018, .35); escena.add(mot);

  // ——— Rótulo de la nota y flecha del movimiento de la fuente ———
  const cartelT = lienzo(640, 200, () => { }), cartel = new THREE.Sprite(new THREE.SpriteMaterial({ map: cartelT, transparent: true, depthWrite: false })); cartel.position.set(0, 4.85, .2); cartel.scale.set(2.6, .81, 1); cartel.renderOrder = 8; escena.add(cartel);
  let cartelTxt = '';
  function pintarCartel() { const f = freq(), txt = `${S.nota(f)}|${fmt(f, f < 100 ? 1 : 0)} Hz`; if (txt === cartelTxt) return; cartelTxt = txt; const { g } = cartelT.userData, [n, h] = txt.split('|'); g.clearRect(0, 0, 640, 200); g.fillStyle = 'rgba(8,14,30,.86)'; g.beginPath(); g.roundRect(30, 12, 580, 176, 88); g.fill(); g.strokeStyle = 'rgba(255,205,110,.8)'; g.lineWidth = 5; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd27a'; g.font = '900 104px Figtree,sans-serif'; g.fillText(n, 210, 103); g.fillStyle = '#e8f2ff'; g.font = '700 62px Figtree,sans-serif'; g.fillText(h, 440, 104, 260); cartelT.needsUpdate = true; }
  const vec = flecha(0xffb347, .05); escena.add(vec);
  const rotT = lienzo(640, 96, () => { }), rotVel = new THREE.Sprite(new THREE.SpriteMaterial({ map: rotT, transparent: true, depthWrite: false })); rotVel.scale.set(3, .45, 1); escena.add(rotVel);
  let velTxt = '';

  // ————————————————— Estado, sonido y animación —————————————————
  let env = 1, fase = 0, aire = 1, tocadas = 0, golpeT = 9, ultTono = 0, timbreT = 0, avisoBajo = false, avisoDop = false;
  const notas = new Set();
  const freq = () => S.frecuencia(val);
  const fObs = () => S.doppler(freq(), val.vel);
  const lambda = () => S.V / freq();
  const lamVis = () => lim(1.2 * Math.sqrt(lambda()), .6, 3.2);
  const largoVis = () => 1.5 + (val.largo - .2) / .8 * 3.9;
  const radioT = () => 1.05 + (val.largo - .2) / .8 * .9;

  /** El tono suena de verdad en la frecuencia del modelo (con Doppler), más fuerte cuanto más aire haya. */
  function sonar(corto = false) {
    const f = lim(fObs(), 20, 12000), k = val.vaso ? aire : 1; if (k < .01) return;
    if (val.vaso) return audio.tono?.(f, { d: .45, v: .11 * k, tipo: 'triangle' });
    if (val.instrumento === 'cuerda') { audio.tono?.(f, { d: corto ? .5 : 2, v: .17 * k, tipo: 'triangle', a: .004 }); audio.tono?.(f * 2, { d: corto ? .3 : 1, v: .04 * k, a: .004 }); audio.tono?.(f * 3, { d: .35, v: .02 * k, a: .003 }); audio.golpe?.({ f: 2400, d: .03, v: .1 * k, tipo: 'bandpass' }); }
    else if (val.instrumento === 'flauta') { audio.tono?.(f, { d: corto ? .5 : 1.5, v: .15 * k, a: .07 }); audio.tono?.(f * 2, { d: corto ? .4 : 1.2, v: .018 * k, a: .09 }); audio.golpe?.({ f: Math.max(400, f * 2), d: .25, v: .06 * k, tipo: 'bandpass', q: 5 }); }
    else { audio.tono?.(f, { d: corto ? .25 : .7, v: .4 * k, hasta: f * .93, a: .002 }); audio.tono?.(f * 1.594, { d: .25, v: .09 * k, a: .002 }); audio.golpe?.({ f: 900, d: .07, v: .35 * k, hasta: 200 }); }
  }
  function golpe() {
    env = 1; golpeT = 0; fase = 0; tocadas++; notas.add(S.nota(freq())); sonar();
    if (val.vaso && aire < .05) avisar('Casi no queda aire en la campana: el timbre golpea, pero el sonido no tiene por dónde viajar.', 5);
    else if (freq() < 70 && !avisoBajo) { avisoBajo = true; avisar('Es un sonido muy grave: en parlantes pequeños casi no se oye. Usa audífonos.', 5); }
  }

  function colocar() {
    const i = val.instrumento;
    guitarra.visible = i === 'cuerda'; flauta.visible = i === 'flauta'; tambor.visible = i === 'tambor';
    const xc = X_PUENTE - largoVis(); uC.x0.value = xc; uC.n.value = val.armonico; cejilla.position.x = xc; cejilla.visible = val.largo < .995;
    nodos.forEach((n, k) => { n.visible = k <= val.armonico; n.position.x = xc + (X_PUENTE - xc) * k / val.armonico; });
    // flauta
    const Lf = 1.7 + (val.largo - .2) / .8 * 4.9;
    for (const m of [cana, interior, frente, lomo, ...cantos]) m.scale.x = Lf; mangas.forEach((m, k) => { m.scale.x = Lf * .17; m.position.x = (k ? .415 : -.415) * Lf; }); bocaF.position.x = -Lf / 2; finF.position.x = Lf / 2;
    nudos.forEach((n, k) => n.position.x = (k ? .36 : -.31) * Lf);
    hilos.forEach((n, k) => n.position.x = (k < 3 ? -Lf / 2 + .12 + k * .05 : Lf / 2 - .22 + (k - 3) * .05));
    agujeros.forEach((a, k) => a.position.x = Lf * (-.05 + k * .078)); embocadura.position.x = -Lf / 2 + Math.min(.42, Lf * .2);
    apoyosF.forEach((a, k) => a.position.x = (k ? .4 : -.4) * Lf); uT.L.value = Lf; uT.n.value = val.armonico; ejeP.scale.x = Lf;
    // tambor
    const r = radioT(); cuerpoT.scale.set(r, 1, r); cuerpoT.position.set(0, 2.38, 0); cuerpoT.rotation.x = .36;
    pieT.forEach((p, k) => p.position.set((k - 1) * r * .45, .08, k === 1 ? -.5 : .2));
    // el centro de las ondas
    uA.src.value.set(...(val.vaso ? [camp.position.x, 1.4, 0] : i === 'cuerda' ? [(xc + X_PUENTE) / 2, Y_G, 0] : i === 'flauta' ? [0, 2.55, 0] : [0, 2.5, 0]));
    const cx = i === 'cuerda' ? .1 : 0; 
    Object.assign(camaras.cuerda, i === 'cuerda' ? { pos: [-.2, 3.1, 7.6], mira: [.05, 2.4, 0], fov: 40 } : i === 'flauta' ? { pos: [0, 3.7, 6.9], mira: [0, 2.85, 0], fov: 40 } : { pos: [.3, 2.4 + r * 1.75, 2.6 + r * 3.1], mira: [0, 1.75, 0], fov: 38 });
    cartel.position.x = cx;
    pintarCartel();
  }

  const camaras = {
    inicio: { pos: [.2, 4.1, 12.6], mira: [0, 2.3, 0], fov: 39, ampMax: 2 },
    cuerda: {},
    oido: { pos: [6.75, 3, 4.7], mira: [6.05, 2.3, 0], fov: 36 },
    campana: { pos: [-4.5, 2.8, 5.9], mira: [-5.75, 1.6, 0], fov: 39 }
  };
  colocar(); pintarDial(1);

  const NOMBRE_PARTE = () => ({ cuerda: 'Cuerda que vibra', flauta: 'Columna de aire', tambor: 'Cuero del tambor' })[val.instrumento];
  function poner(id, v) {
    if (id === 'golpe') { golpe(); return; }
    if (id === 'instrumento') { if (!NOM[v]) return; val.instrumento = v; colocar(); if (!val.vaso) { env = 1; golpeT = 0; sonar(); } return true; }
    if (id === 'vaso') { val.vaso = !!v; colocar(); audio.efecto('clic'); if (val.vaso) { audio.golpe?.({ f: 300, d: 2.5, v: .18, hasta: 80 }); avisar('La bomba saca el aire de la campana. El timbre sigue golpeando, pero cada vez se oye menos.', 6); esc.ir(camaras.campana); } else { avisar('Entra el aire otra vez y el sonido vuelve a viajar.', 4); audio.golpe?.({ f: 3000, d: .8, v: .14, tipo: 'bandpass', hasta: 800 }); esc.ir(camaras.inicio); } return; }
    const l = { largo: [.2, 1], tension: [10, 150], armonico: [1, 5], vel: [-40, 40] }[id]; if (!l) return;
    val[id] = lim(+v, ...l); if (id === 'armonico') val.armonico = Math.round(val.armonico);
    if (id === 'vel' && val.vel && !avisoDop) { avisoDop = true; avisar('Efecto Doppler: delante de la fuente las compresiones se juntan (más agudo) y detrás se separan. En el dibujo se exagera.', 7); }
    colocar(); env = Math.max(env, .8);
    const ahora = performance.now(); if (ahora - ultTono > 180) { ultTono = ahora; sonar(true); }
  }

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'cuerda', get n() { return NOMBRE_PARTE(); }, p: () => val.instrumento === 'cuerda' ? [X_PUENTE - largoVis() + .5, Y_G + .75, .5] : val.instrumento === 'flauta' ? [-1.2, 2.05, .4] : [-radioT() * .8, 2.95, .4], cam: 'cuerda' },
      { id: 'aire', n: 'Ondas en el aire', p: () => val.vaso ? [-3.4, 3.2, -1.5] : [3.6, 4.35, -1.5], cam: 'inicio' },
      { id: 'oido', n: 'Oído', p: [5.5, 3.65, .2], cam: 'oido' },
      { id: 'campana', n: 'Campana de vacío', p: [-5.7, 3.75, .25], cam: 'campana' }],
    get controles() {
      const i = val.instrumento;
      return [{ id: 'instrumento', t: 'o', n: 'Instrumento', op: Object.entries(NOM) },
        { id: 'largo', t: 'r', n: i === 'cuerda' ? 'Largo de la cuerda' : i === 'flauta' ? 'Largo del tubo' : 'Diámetro del cuero', min: .2, max: 1, paso: .01, u: 'm', d: 2 },
        ...(i === 'flauta' ? [] : [{ id: 'tension', t: 'r', n: i === 'cuerda' ? 'Tensión de la cuerda' : 'Tensión del cuero', min: 10, max: 150, paso: 1, u: 'N', d: 0 }]),
        { id: 'armonico', t: 'r', n: i === 'tambor' ? 'Modo de vibración' : 'Armónico', min: 1, max: 5, paso: 1, d: 0 },
        { id: 'golpe', t: 'b', n: i === 'cuerda' ? 'Tocar la cuerda' : i === 'flauta' ? 'Soplar' : 'Golpear', pri: true },
        { id: 'vel', t: 'r', n: 'Velocidad de la fuente (+ se acerca)', min: -40, max: 40, paso: 1, u: 'm/s', d: 0 },
        { id: 'vaso', t: 's', n: 'Campana de vacío' }];
    },
    poner,
    estado: () => { const f = freq(); return { ...val, f, lambda: S.V / f, nota: S.nota(f), dB: S.nivel(val.vaso ? aire : 1, val.armonico), aire: val.vaso ? aire : 1, fobs: fObs(), tocadas, notas: notas.size }; },
    lecturas() {
      const f = freq(), c = Math.round(S.desafinacion(f));
      return [['Frecuencia', `${fmt(f, 1)} Hz`], ['Nota', `${S.nota(f)}${c ? ` (${c > 0 ? '+' : '−'}${Math.abs(c)} cents)` : ''}`], ['Onda en el aire λ = 343/f', `${fmt(lambda(), 2)} m`],
        ...(val.instrumento === 'cuerda' ? [['Rapidez en la cuerda √(T/μ)', `${fmt(S.rapidezCuerda(val.tension), 0)} m/s`]] : []),
        ['Se oye (Doppler)', `${fmt(fObs(), 1)} Hz`], ['Nivel relativo', `${fmt(S.nivel(val.vaso ? aire : 1, val.armonico), 0)} dB${val.vaso ? ` · aire ${fmt(aire * 100, 0)} %` : ''}`]];
    },
    grafica: {
      titulo: 'Cómo vibra y cómo llega al oído', leyenda: [['forma de la vibración', '#ffd45e'], ['presión en 20 ms', '#7de8ff']],
      dibujar(g, w, h) {
        const m = h * .25, n = val.armonico, i = val.instrumento; g.lineWidth = 1; g.strokeStyle = 'rgba(160,190,255,.25)'; for (const y of [m, h * .75]) { g.beginPath(); g.moveTo(6, y); g.lineTo(w - 6, y); g.stroke(); }
        g.strokeStyle = '#ffd45e'; g.lineWidth = 2;
        for (const s of [1, -1]) { g.beginPath(); for (let k = 0; k <= 120; k++) { const u = k / 120, y = i === 'tambor' ? J(S.FORMAS[n - 1][0], ALFAS[n - 1] * Math.abs(u * 2 - 1)) * (u < .5 && S.FORMAS[n - 1][0] % 2 ? -1 : 1) * (S.FORMAS[n - 1][0] ? 1.9 : 1) : i === 'flauta' ? Math.sin(Math.PI * n * u) : Math.sin(Math.PI * n * u); g.lineTo(6 + u * (w - 12), m - s * y * m * .8); } g.stroke(); }
        g.strokeStyle = '#7de8ff'; g.beginPath(); const A = (val.vaso ? aire : 1) * h * .2, fo = fObs(); for (let x = 0; x <= w - 12; x++) g.lineTo(6 + x, h * .75 - Math.sin(2 * Math.PI * fo * x / (w - 12) * .02) * A); g.stroke();
        g.fillStyle = 'rgba(215,228,255,.8)'; g.font = '10px Figtree,sans-serif'; g.fillText(`${fmt(fo * .02, 1)} vibraciones`, 8, h - 4);
      }
    },
    alIr() { },
    sobre: ray => !!ray.intersectObjects([val.instrumento === 'cuerda' ? guitarra : val.instrumento === 'flauta' ? flauta : cuerpoT, camp, oido], true).find(x => x.object.isMesh),
    tocar(ray) {
      const h = ray.intersectObjects([val.instrumento === 'cuerda' ? guitarra : val.instrumento === 'flauta' ? flauta : cuerpoT, camp, oido], true).find(x => x.object.isMesh); if (!h) return;
      let o = h.object; while (o.parent && o !== camp && o !== oido && o.parent !== escena) o = o.parent;
      if (o === camp) return 'campana'; if (o === oido) return 'oido'; golpe(); refrescar(); return;
    },
    tick(dt, t) {
      mot.userData.u.t.value = t; uJ.t.value = t;
      aire = S.bombear(aire, val.vaso, dt); pintarDial(aire);
      golpeT += dt; env = Math.max(.42, env * Math.exp(-dt / 2.2));
      const lv = lamVis(), om = 2 * Math.PI * C_VIS / lv; fase = (fase + om * dt) % (2 * Math.PI * 1000);
      const c = Math.cos(fase), amp = val.vaso ? 0 : env;
      uC.a.value = amp * .2; uC.c.value = c;
      uT.a.value = amp; uT.s.value = c;
      if (flauta.visible) { const p = curvaG.attributes.position.array, Lf = uT.L.value; for (let i = 0; i <= NP; i++) { const u = i / NP; p[i * 3] = (u - .5) * Lf; p[i * 3 + 1] = Math.sin(Math.PI * val.armonico * u) * c * amp * .45; } curvaG.attributes.position.needsUpdate = true; }
      if (tambor.visible) { moverCuero(amp, c); const g = golpeT < .45 ? golpeT / .45 : 1, sube = g < .12 ? 0 : Math.sin(Math.min(1, (g - .12) / .88) * Math.PI / 2); const r = radioT(); mazo.position.set(r * .35, 2.55 + sube * .85, r * .15 + .1); mazo.rotation.z = sube * .35; }
      // el aire: la misma rapidez para cualquier nota; cambia la separación entre compresiones
      uA.k.value = uJ.k.value = 2 * Math.PI / lv; if (val.vaso) uJ.k.value = 2 * Math.PI / Math.min(lv, 1.1); uA.f.value = uJ.f.value = fase;
      uA.a.value = val.vaso ? .9 * aire : env; uJ.a.value = val.vaso ? 1 : 0; uJ.aire.value = aire; uA.beta.value = val.vel / S.V * 3;
      const px = esc.h * esc.r.getPixelRatio() / (2 * Math.tan(esc.camara.fov * Math.PI / 360)); uA.px.value = uT.px.value = uJ.px.value = px;
      // timbre
      martillo.rotation.z = val.vaso ? Math.sin(t * 38) * .07 + .04 : .1;
      if (val.vaso && (timbreT -= dt) <= 0) { timbreT = .42; sonar(); }
      // tímpano y huesecillos vibran con lo que llega
      const llega = (val.vaso ? aire * .8 : env) * Math.sin(fase - 2.2); timpano.position.x = .73 + llega * .045; huesos.position.x = llega * .028;
      // fuente en movimiento
      vec.visible = rotVel.visible = val.vel !== 0 && !val.vaso;
      cartel.position.y = (val.instrumento === 'cuerda' ? 4.45 : 4.85) + (vec.visible ? .35 : 0);
      if (vec.visible) { const s = Math.sign(val.vel), y = 4.1; vec.poner(V(-s * Math.abs(val.vel) / 40 * .9, y, .3), V(s * Math.abs(val.vel) / 40 * 1.8, 0, 0)); rotVel.position.set(0, y - .32, .35);
        const txt = s > 0 ? 'la fuente se acerca al oído' : 'la fuente se aleja del oído'; if (txt !== velTxt) { velTxt = txt; const { g } = rotT.userData; g.clearRect(0, 0, 640, 96); g.font = '700 46px Figtree,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd9a0'; g.fillText(txt, 320, 62); rotT.needsUpdate = true; } }
    }
  };
}
