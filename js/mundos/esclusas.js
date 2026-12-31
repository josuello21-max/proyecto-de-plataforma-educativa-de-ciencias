// Esclusas de Gatún, Canal de Panamá: un portacontenedores sube 26 m desde el Caribe al lago Gatún solo con gravedad.
// Alturas exageradas y longitudes comprimidas para que se vean; los cálculos usan las medidas reales.
import { azar, fbm, detallar, instancias, colorear, matriz, lienzo, unir, lim, mez, suave, fmt, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js'; import { igualar, calado, fuerzaCompuerta, ESCLUSA } from '../modelos/fisica.js';

const KV = .3, PASO = 26 / 3, A = ESCLUSA.largo * ESCLUSA.ancho, PISO = 13, ANCHO = 4.25, PICO = 1.3;
const XG = [0, 30, 60, 90], XB = [-16, 15, 45, 75, 108], BASE = [0, 0, PASO, 2 * PASO, 26], INICIAL = [0, 0, 2 * PASO, 26, 26];
const CALADO_MAX = 12.04, LUGAR = ['Mar Caribe (entrada)', 'Cámara 1', 'Cámara 2', 'Cámara 3', 'Lago Gatún'];
const caladoDe = c => calado((20 + c) * 1e6, 290, 32.2, .65, ESCLUSA.rho); // 20 mil t del barco vacío + la carga

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(14), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), tiempo = { value: 0 }, SOL = V3(-.48, .62, .6).normalize();
  escena.fog = new THREE.FogExp2(0xbdd3dc, .0042); esc.camara.far = 900; esc.bloom.strength = .26; esc.dof.uniforms.uAp.value = .22; esc.fin.uniforms.uExp.value = .98; esc.fin.uniforms.uTinte.value.set(1.04, 1, .95); esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uVin.value = .42;
  escena.environment = esc.entorno({ arriba: 0x86b6e6, abajo: 0x47522f, luces: [[-18, 22, 22, 6, 6, 0xffefd0, 9], [20, 8, -20, 30, 6, 0xdcefff, 1.6]], fuerza: .9 }); escena.environmentIntensity = .7;
  const dom = cielo({ cenit: 0x2f74c2, horizonte: 0xd4e6ee, sol: SOL.toArray(), brillo: 1.08, nubes: .85, radio: 420 }); escena.add(dom);
  const L = new THREE.DirectionalLight(0xffe4b8, 3.7); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -48, right: 48, top: 36, bottom: -30, near: 10, far: 170 }); L.shadow.bias = -.0005; L.shadow.normalBias = .06; escena.add(L, L.target, new THREE.HemisphereLight(0xbfdcf2, 0x56512f, .7));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const concreto = detallar(std(0xbdb7a6, { roughness: .88 }), { escala: .8, relieve: .06, color2: 0x8f8b7d, contraste: 1.1, extra: 'diffuseColor.rgb*=.9+.18*fbm(vObj*vec3(3.,.25,3.));diffuseColor.rgb*=1.-.22*smoothstep(.035,.0,abs(fract(vObj.x/3.+.5)-.5)*3.);' });
  const acero = detallar(std(0x555d62, { metalness: .65, roughness: .48 }), { escala: 2.5, estirar: [2, .35, 2], color2: 0x4a3a2c, contraste: 1.2, relieve: .02 });
  const riel = std(0x6b6258, { metalness: .8, roughness: .4 }), amarillo = std(0xe8b21c, { roughness: .45 }), blanco = std(0xece9e0, { roughness: .55 }), teja = std(0xa8432b, { roughness: .7 }), oscuro = std(0x1b2126, { roughness: .25, metalness: .4 }), plata = std(0xc3c8cc, { metalness: .75, roughness: .32 }), negro = std(0x17191c, { roughness: .6 });

  // ——— Muros escalonados ———
  const cima = x => 3.5 + PASO * KV * (suave(27, 34, x) + suave(57, 64, x));
  const muro = (z0, z1) => { const s = new THREE.Shape(); s.moveTo(-6, -8); s.lineTo(96, -8); for (let x = 96; x >= -6; x -= 1) s.lineTo(x, cima(x)); s.closePath(); return pon(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), concreto, 0, 0, z0); };
  muro(ANCHO, 8.6); muro(-8.75, -ANCHO); muro(-21, -17.25);
  const linea = (z, dy, r, mat) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 103 }, (_, i) => V3(i - 6, cima(i - 6) + dy, z))); pon(new THREE.TubeGeometry(c, 204, r, 5), mat, 0, 0, 0, escena, false); };
  for (const z of [4.55, -4.55, -8.45, -16.95]) linea(z, .03, .07, amarillo);
  for (const z of [5.35, 6.05, -5.35, -6.05]) linea(z, .09, .065, riel);
  for (const z of [8.3, -20.7]) { linea(z, .75, .035, plata); const p = []; for (let x = -6; x <= 96; x += 1.5) p.push({ geo: caja(.07, .75, .07), m: matriz(x, cima(x) + .37, z) }); pon(unir(p), plata); }
  // Faroles
  const faroles = []; for (let x = -3; x <= 94; x += 9.7) for (const z of [7.6, -7.9]) { const y = cima(x); faroles.push({ geo: new THREE.CylinderGeometry(.05, .09, 3, 8), m: matriz(x, y + 1.5, z), color: 0x2c3a34 }, { geo: caja(.55, .08, .14), m: matriz(x, y + 3, z - Math.sign(z) * .2), color: 0x2c3a34 }, { geo: new THREE.SphereGeometry(.15, 10, 8), m: matriz(x, y + 2.9, z - Math.sign(z) * .45, 0, 0, 0, 1, .7, 1), color: 0xfff2c8 }); }
  pon(unir(faroles), std(0xffffff, { vertexColors: true, roughness: .4 }));
  // Defensas, escaleras y reglas de nivel en los muros de las cámaras
  const defensas = []; for (let k = 0; k < 3; k++) for (let x = XG[k] + 4; x < XG[k + 1] - 2; x += 5.5) for (const z of [ANCHO, -ANCHO]) { const y = BASE[k + 1] * KV, alto = cima(x) - y; defensas.push({ geo: caja(.3, alto + 1.5, .1), m: matriz(x, y + alto / 2 - .75, z - Math.sign(z) * .03), color: 0x2a2a28 }); for (let h = -1.2; h < alto; h += .3) defensas.push({ geo: caja(.5, .05, .1), m: matriz(x + .9, y + h, z - Math.sign(z) * .04), color: 0x6a5a45 }); }
  pon(unir(defensas), std(0xffffff, { vertexColors: true, roughness: .7 }));
  const letrero = (w, h, pw, ph, f, o = {}) => { const t = lienzo(w, h, f); return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, roughness: .7, ...o })); };
  const escribe = (g, s, x, y, px, c, p = 800) => { g.fillStyle = c; g.font = `${p} ${px}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  for (let k = 0; k < 3; k++) { const y0 = BASE[k + 1] - 2, y1 = BASE[k + 1] + PASO + .6, q = letrero(160, 512, 1.15, (y1 - y0) * KV, (g, w, h) => { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, w, h); for (let m = Math.ceil(y0); m <= y1; m++) { const y = h - (m - y0) / (y1 - y0) * h; g.fillStyle = m % 5 ? '#4a5560' : '#c0311f'; g.fillRect(0, y - 2, m % 5 ? 34 : 56, 4); if (!(m % 2)) escribe(g, m + ' m', 105, y, 34, m % 5 ? '#1d252c' : '#c0311f'); } }); q.position.set(XG[k] + 22, (y0 + y1) / 2 * KV, -ANCHO + .02); q.receiveShadow = true; escena.add(q); }
  const cartel = letrero(1024, 160, 14, 2.19, (g, w, h) => { g.fillStyle = '#123a5c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9d9a6'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); escribe(g, 'ESCLUSAS DE GATÚN · 1914', w / 2, h / 2 + 4, 66, '#f6ecd0'); }); cartel.position.set(45, 8, -7.2); escena.add(cartel);
  for (const x of [39, 51]) pon(caja(.2, 2.6, .2), acero, x, cima(x) + 1.1, -7.3);

  // ——— Casa de control y bandera de Panamá ———
  const casa = (x, z, w = 6, d = 2.6) => { const g = new THREE.Group(); g.position.set(x, cima(x), z); escena.add(g); pon(caja(w, 1.9, d), blanco, 0, .95, 0, g); for (const y of [.55, 1.35]) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) pon(caja(.38, .46, .06), oscuro, -w / 2 + .55 + i * (w - 1.1) / 6, y, s * d / 2, g, false); pon(caja(w + .5, .14, d + .5), blanco, 0, 1.98, 0, g); pon(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), teja, 0, 2.6, 0, g).scale.set((w + .5) * .71, 1.1, (d + .5) * .71); };
  casa(30, -6.6); casa(64, -6.6, 4);
  const bandera = letrero(384, 256, 3.6, 2.4, (g, w, h) => { const W = w / 2, H = h / 2; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d21034'; g.fillRect(W, 0, W, H); g.fillStyle = '#072357'; g.fillRect(0, H, W, H); const estrella = (x, y, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 38; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }; estrella(W / 2, H / 2, '#072357'); estrella(1.5 * W, 1.5 * H, '#d21034'); }, { side: THREE.DoubleSide, roughness: .8 });
  bandera.geometry = new THREE.PlaneGeometry(3.6, 2.4, 24, 12).translate(1.8, 0, 0); bandera.castShadow = true;
  bandera.material.onBeforeCompile = s => { s.uniforms.t = tiempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k=position.x/3.6;transformed.z+=sin(position.x*2.6-t*4.+position.y)*.28*k;transformed.y+=sin(position.x*1.9-t*3.)*.1*k-k*k*.25;'); }; bandera.material.customProgramCacheKey = () => 'bandera';
  const asta = (x, z, k = 1) => { const y = cima(x); pon(new THREE.CylinderGeometry(.08, .12, 8 * k, 10), plata, x, y + 4 * k, z); const b = k === 1 ? bandera : bandera.clone(); b.position.set(x + .08, y + 8 * k - 1.3 * k, z); b.scale.setScalar(k); b.rotation.y = -.25; escena.add(b); };
  asta(23, -6.6); asta(-4.5, 6.8, .72);

  // ——— Agua ———
  const aguaM = espuma => { const u = { t: tiempo, f: espuma }, m = std(0x1d5a58, { roughness: .09, metalness: .12, envMapIntensity: 1.5 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t,f;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*.55+vec2(t*.22,t*.1),t*.18))+.55*vnoise(vec3(p*1.6-vec2(t*.4,t*.15),t*.3))+.25*vnoise(vec3(p*4.2+vec2(0.,t*.7),t*.5));}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.8+.4*vnoise(vec3(vW.xz*.09,t*.05));float es=0.;if(f>0.){vec2 q=vW.xz;float n=vnoise(vec3(q*1.3,t*2.2))*.6+vnoise(vec3(q*3.7,t*3.5))*.4;es=smoothstep(.72-.3*f,.95-.2*f,n)*min(f*1.5,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.93,.9),es);}')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,es);')
    .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.12,h=ola(q),a=(.13+f*.3)/(1.+length(vViewPosition)*.012);vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`); }; m.customProgramCacheKey = () => 'canal'; return m; };
  const plano = pts => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); };
  const espumas = [0, 1, 2, 3, 4].map(() => ({ value: 0 })), quieta = { value: 0 }, W = ANCHO;
  const camaraAgua = (k, z0, f) => pon(plano([[XG[k], z0 - W], [XG[k] + PICO, z0], [XG[k], z0 + W], [XG[k + 1], z0 + W], [XG[k + 1] + PICO, z0], [XG[k + 1], z0 - W]]), aguaM(f), 0, 0, 0, escena, false);
  const aguas = [1, 2, 3].map(i => camaraAgua(i - 1, 0, espumas[i]));
  [1, 2, 3].forEach(i => camaraAgua(i - 1, -13, quieta).position.y = BASE[i] * KV);
  pon(plano([[-260, -120], [-260, 160], [0, 160], [0, W - 17.25 + W], [0, 4.25], [PICO, 0], [0, -4.25], [0, -8.75], [PICO, -13], [0, -17.25], [0, -120]]), aguaM(espumas[0]), 0, 0, 0, escena, false);
  pon(plano([[90, -130], [90, -17.25], [90 + PICO, -13], [90, -8.75], [90, -4.25], [90 + PICO, 0], [90, 4.25], [90, 130], [380, 130], [380, -130]]), aguaM(espumas[4]), 0, 26 * KV, 0, escena, false);
  for (let k = 0; k < 3; k++) for (const z of [0, -13]) pon(caja(30, .5, 8.6), std(0x14302c), XG[k] + 15, (BASE[k + 1] - PISO) * KV - .3, z, escena, false);
  // Presa que sostiene el lago a los lados de las esclusas
  for (const [z, d] of [[30, 43], [-42, 42]]) pon(caja(3, 16, d), concreto, 91.5, 1.2, z);

  // ——— Compuertas de inglete ———
  const largo = Math.hypot(ANCHO, PICO), cerr = Math.atan2(ANCHO, PICO), verde = () => std(0x222222, { emissive: 0xff2a1a, emissiveIntensity: 3 });
  const compuerta = (i, z0) => {
    const y0 = (BASE[i + 1] - PISO) * KV, y1 = BASE[i + 1 > 3 ? 4 : i + 2] * KV + .65, h = y1 - y0, hojas = [], lampara = verde(), toques = [];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(XG[i], 0, z0 + s * ANCHO); escena.add(g);
      const piezas = [{ geo: caja(largo, h, .38), m: matriz(largo / 2, y0 + h / 2, 0) }]; for (let y = y1 - .7; y > y0; y -= .85) piezas.push({ geo: caja(largo, .12, .5), m: matriz(largo / 2, y, 0) }); for (let x = .5; x < largo; x += 1.1) piezas.push({ geo: caja(.1, h, .46), m: matriz(x, y0 + h / 2, 0) });
      pon(unir(piezas), acero, 0, 0, 0, g);
      pon(caja(largo, .12, .62), negro, largo / 2, y1 + .06, 0, g); for (const q of [-.28, .28]) { pon(caja(largo, .05, .05), amarillo, largo / 2, y1 + .72, q, g, false); for (let x = .1; x < largo; x += .7) pon(caja(.05, .66, .05), amarillo, x, y1 + .42, q, g, false); }
      hojas.push({ g, s }); toques.push(g);
      const zl = z0 + s * (ANCHO + .55), yl = cima(XG[i]); pon(new THREE.CylinderGeometry(.07, .07, 1.4, 8), negro, XG[i] - .7, yl + .7, zl); pon(new THREE.SphereGeometry(.22, 16, 12), lampara, XG[i] - .7, yl + 1.55, zl);
    }
    return { hojas, lampara, toques, abre: 0, meta: 0, i };
  };
  const puertas = [0, 1, 2, 3].map(i => compuerta(i, 0)), puertas2 = [0, 1, 2, 3].map(i => compuerta(i, -13));
  const girar = p => { const k = suave(0, 1, p.abre); for (const { g, s } of p.hojas) g.rotation.y = s * mez(cerr, .015, k); }; puertas.concat(puertas2).forEach(girar);

  // ——— Volantes de las válvulas ———
  const volantes = [0, 1, 2, 3].map(i => { const x = XG[i] - 2.2, z = 4.9, y = cima(x); pon(new THREE.CylinderGeometry(.18, .28, .9, 12), std(0x2d5a46), x, y + .45, z); const g = new THREE.Group(); g.position.set(x, y + 1.15, z); escena.add(g); const rojo = std(0xc8321f, { roughness: .35 }); pon(new THREE.TorusGeometry(.6, .08, 10, 32).rotateX(Math.PI / 2), rojo, 0, 0, 0, g); for (let k = 0; k < 3; k++) pon(caja(1.2, .07, .07), rojo, 0, 0, 0, g).rotation.y = k * Math.PI / 3; pon(new THREE.CylinderGeometry(.05, .05, .4, 8), plata, 0, -.1, 0, g); return g; });

  // ——— El barco ———
  const barco = new THREE.Group(); escena.add(barco);
  const media = x => x > 5 ? 3.72 * Math.pow(Math.max(0, 1 - ((x - 5) / 8) ** 2), .62) : x < -9 ? mez(3.72, 3.05, (-9 - x) / 4) : 3.72, PROA = 13;
  const casco = () => {
    const xs = [-13, -12, -10.5, -9, -6, -3, 0, 3, 5, 6, 7, 8, 9, 10, 11, 11.7, 12.3, 12.7, 12.95, 13], rojo = new THREE.Color(0x8e2419), neg = new THREE.Color(0x1b2733), bl = new THREE.Color(0xdedbd2);
    const perfil = [[0, 0, rojo], [.0, .74, rojo], [.25, .93, rojo], [.7, 1, rojo], [2.75, 1, rojo], [2.75, 1, bl], [2.92, 1, bl], [2.92, 1, neg], [6.2, 1, neg]], n = perfil.length, P = [], C = [], I = [];
    for (const s of [1, -1]) { const b0 = P.length / 3; for (const x of xs) for (const [y, f, c] of perfil) { const proa = suave(8, 13, x); P.push(x + proa * (y / 6.2 - 1) * .5, y + (y < 1 ? suave(10, 13, x) * (1 - y) : 0), s * Math.max(.02, media(x)) * f * (1 - proa * (1 - y / 6.2) * .45)); C.push(c.r, c.g, c.b); } for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = b0 + i * n + j, b = a + n; s > 0 ? I.push(a, b, b + 1, a, b + 1, a + 1) : I.push(a, b + 1, b, a, a + 1, b + 1); } }
    for (let j = 0; j < n - 1; j++) { const b = P.length / 3; for (const [y, f, c] of [perfil[j], perfil[j + 1]]) for (const s of [1, -1]) { P.push(-13, y, s * media(-13) * f); C.push(c.r, c.g, c.b); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const pintura = std(0xffffff, { vertexColors: true, roughness: .42, metalness: .2, side: THREE.DoubleSide }); detallar(pintura, { escala: 1.4, estirar: [1, .2, 1], relieve: .012, extra: 'diffuseColor.rgb*=.82+.34*fbm(vObj*vec3(2.,.35,2.));' });
  pon(casco(), pintura, 0, 0, 0, barco);
  const cub = new THREE.Shape(); { const xs = [-13, -9, 0, 5, 7, 9, 11, 12.3, 13]; xs.forEach((x, i) => cub[i ? 'lineTo' : 'moveTo'](x, media(x))); [...xs].reverse().forEach(x => cub.lineTo(x, -media(x))); }
  pon(new THREE.ShapeGeometry(cub).rotateX(-Math.PI / 2), std(0x6e3b30, { roughness: .8 }), 0, 6.18, 0, barco);
  const nombre = (s) => { const q = letrero(1024, 128, 9, 1.12, g => escribe(g, 'ISTMO DE PANAMÁ', 512, 68, 92, '#f1ede2'), { transparent: true }); q.position.set(-2, 4.6, s * 3.76); q.rotation.y = s > 0 ? 0 : Math.PI; barco.add(q); }; nombre(1); nombre(-1);
  // Marcas de calado: se leen en el casco, a la altura real del agua
  const marcas = letrero(300, 768, 1.8, 14 * KV, (g, w, h) => { for (let m = 1; m <= 13; m++) { const y = h - m / 14 * h; g.fillStyle = '#f4f1e6'; g.fillRect(0, y - 3, 70, 6); escribe(g, m + ' m', 190, y, 54, '#f4f1e6'); } g.fillStyle = '#ffd21f'; g.fillRect(0, h - CALADO_MAX / 14 * h - 5, w, 10); }, { transparent: true }); marcas.position.set(-8.1, 7 * KV, 3.765); barco.add(marcas);
  // Puente de mando
  const P0 = -10.6; [[3.6, 1.1, 6.4], [3, 1, 5.6], [2.6, 1, 5], [2.4, .9, 4.6]].forEach(([w, h, d], k, l) => { const y = 6.2 + l.slice(0, k).reduce((s, q) => s + q[1], 0); pon(caja(w, h, d), blanco, P0, y + h / 2, 0, barco); pon(caja(w + .04, .3, d - .3), oscuro, P0, y + h * .58, 0, barco, false); pon(caja(w + .35, .07, d + .35), blanco, P0, y + h, 0, barco, false); });
  pon(caja(1.3, .55, 7.3), blanco, P0 + .4, 10.45, 0, barco); pon(caja(1.34, .24, 7.1), oscuro, P0 + .4, 10.5, 0, barco, false);
  pon(new THREE.CylinderGeometry(.62, .75, 2, 20), std(0x14487a, { roughness: .4 }), P0 - 1.55, 9.9, 0, barco); pon(new THREE.CylinderGeometry(.64, .66, .34, 20), teja, P0 - 1.55, 10.4, 0, barco); pon(new THREE.CylinderGeometry(.5, .5, .3, 20), negro, P0 - 1.55, 11, 0, barco);
  for (const [x, h] of [[P0, 2.8], [11.6, 2.4]]) { const y = x < 0 ? 10.7 : 6.2; pon(new THREE.CylinderGeometry(.05, .08, h, 8), blanco, x, y + h / 2, 0, barco); pon(caja(.08, .06, 1.3), blanco, x, y + h * .75, 0, barco); }
  const radar = pon(caja(1.3, .1, .16), plata, P0, 13.6, 0, barco);
  for (let x = -12.6; x < 12; x += .9) for (const s of [-1, 1]) pon(caja(.05, .45, .05), blanco, x, 6.4, s * (media(x) - .06), barco, false);
  // Contenedores: cuanta más carga, más pilas
  const COLC = [0xb23a2a, 0x1f5f94, 0x2f7d55, 0xd08a1e, 0x7b8288, 0x6a2f6b, 0xdad6cc, 0x14716e], huecos = [];
  for (let t = 0; t < 4; t++) for (let b = 0; b < 7; b++) { const x = -6.9 + b * 2.55, filas = x > 8 ? 4 : x > 6 ? 6 : 7; for (let f = 0; f < filas; f++) huecos.push({ x, y: 6.62 + t * .84, z: (f - (filas - 1) / 2) * 1.01, orden: t + R() * .9 }); } huecos.sort((a, b) => a.orden - b.orden);
  const cont = instancias(caja(2.4, .82, .97), detallar(std(0xffffff, { roughness: .55, metalness: .25 }), { escala: 2, relieve: .006, extra: 'diffuseColor.rgb*=.8+.2*smoothstep(-.3,.3,sin(vObj.x*24.));diffuseColor.rgb*=.86+.28*fbm(vObj*2.);' }), huecos.length, i => matriz(huecos[i].x, huecos[i].y, huecos[i].z)); colorear(cont, (i, c) => c.set(COLC[Math.floor(R() * 8)]).multiplyScalar(.75 + R() * .4)); barco.add(cont); cont.frustumCulled = false;
  // Barco del carril vecino y remolcador en el lago
  const otro = barco.clone(); otro.position.set(75, BASE[3] * KV - 8.5 * KV, -13); escena.add(otro); const cont2 = otro.children.find(c => c.isInstancedMesh); cont2.count = 118;
  const remol = new THREE.Group(); escena.add(remol); pon(caja(4, 1.1, 1.8), std(0xb23a2a), 0, .35, 0, remol); pon(new THREE.ConeGeometry(.9, 1.4, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4), std(0xb23a2a), 2.7, .35, 0, remol); pon(caja(1.5, 1, 1.3), blanco, -.2, 1.4, 0, remol); pon(caja(1.54, .3, 1.34), oscuro, -.2, 1.55, 0, remol); pon(new THREE.CylinderGeometry(.2, .25, .9, 10), negro, -1.2, 1.4, 0, remol); remol.position.set(132, 26 * KV - .1, 24); remol.rotation.y = 2.5;

  // ——— Locomotoras («mulas») con sus cables ———
  const mulaBase = (() => { const g = new THREE.Group(); pon(caja(2.3, .55, 1.15), plata, 0, .55, 0, g); for (const s of [-1, 1]) { pon(caja(.75, .7, 1.1), plata, s * .72, 1.15, 0, g); pon(caja(.77, .28, 1.12), oscuro, s * .72, 1.24, 0, g); pon(caja(.79, .09, 1.14), amarillo, s * .72, 1.54, 0, g); for (const z of [-.45, .45]) pon(new THREE.CylinderGeometry(.24, .24, .14, 14).rotateX(Math.PI / 2), negro, s * .75, .24, z, g); } pon(new THREE.CylinderGeometry(.3, .36, .4, 16), amarillo, 0, 1.03, 0, g); return g; })();
  const mulas = [[11, 1], [-11, 1], [11, -1], [-11, -1]].map(([dx, s]) => { const g = mulaBase.clone(); escena.add(g); const c = pon(new THREE.CylinderGeometry(.04, .04, 1, 5).translate(0, .5, 0), negro); c.frustumCulled = false; return { g, c, dx, s }; });
  const Y = V3(0, 1, 0), pa = V3(), pb = V3();

  // ——— Terreno, selva, faro y aves ———
  const enLago = (x, z) => x > 92 && Math.abs(z + 6) < 42 + fbm(x * .03, 2.2, 3) * 30 + (x - 92) * .25;
  const alt = (x, z) => {
    if (x > -1.5 && x < 92 && z > -20 && z < 8) return -9.5;
    const col = fbm(x * .028, z * .028, 5) * 9;
    if (x >= 92) { const isla = fbm(x * .045 + 9, z * .045, 1, 4); if (enLago(x, z)) return isla > .2 && !(x < 175 && Math.abs(z + 3) < 19) ? 26 * KV - 1 + (isla - .2) * 22 : 3; const d = Math.abs(z + 6) - 42; return 26 * KV + .6 + lim(d * .05, 0, 8) + Math.max(0, col + 2) * suave(0, 30, d) + suave(225, 270, x) * (1 - suave(275, 325, x)) * 14; }
    const lado = z > -6 ? z - 8.6 : -21 - z, ribera = x < -1.5 ? (z > -28 && z < 17 ? -3.5 : 1) : cima(x) - .25;
    if (x < -1.5) { const d = z > -6 ? z - 17 : -28 - z; return d < 0 ? -3.5 * suave(0, 3, -d) + .5 : .5 + suave(0, 45, d) * (7 + col) + fbm(x * .15, z * .15, 2, 3); }
    return ribera + suave(7, 45, lado) * (6 + col) + suave(3, 12, lado) * fbm(x * .15, z * .15, 2, 3) * 1.4;
  };
  const tg = new THREE.PlaneGeometry(520, 300, 260, 190).rotateX(-Math.PI / 2).translate(70, 0, -10), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, alt(tp.getX(i), tp.getZ(i))); tg.computeVertexNormals();
  pon(tg, detallar(std(0x4f7f2c, { roughness: .95 }), { escala: .22, relieve: .18, color2: 0x2e561f, contraste: 2, extra: 'diffuseColor.rgb*=.78+.45*fbm(vObj*2.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.27,.14),smoothstep(.66,.78,fbm(vObj*.11+5.))*.55);' }), 0, 0, 0, escena, false);
  const copaG = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 2.6, v.y * 2.6, v.z * 2.6, 3) * .85); p.setXYZ(i, v.x, v.y * .85, v.z); v.normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); } return g; })();
  const sitios = []; let intentos = 0; while (sitios.length < 1300 && intentos++ < 60000) { const x = -105 + R() * 330, z = -115 + R() * 200, y = alt(x, z); if (fbm(x * .055, 7.3, z * .055, 3) < -.04 && R() < .93) continue; if (x > -8 && x < 95 && z > -29 && z < 17) continue; if (y < (x >= 92 ? 26 * KV + .25 : .7)) continue; if (z > 17 && x < 40 && R() < .45) continue; sitios.push([x, y, z, .75 + R() * R() * 1.8]); }
  const selva = instancias(copaG, detallar(std(0xffffff, { roughness: .9 }), { escala: 3.2, relieve: .3, extra: 'diffuseColor.rgb*=.35+1.25*fbm(vObj*5.);diffuseColor.rgb*=.75+.55*smoothstep(.45,.75,vnoise(vObj*13.));' }), sitios.length, i => { const [x, y, z, s] = sitios[i]; return matriz(x, y + s * .55, z, 0, R() * 6, 0, s, s * (.8 + R() * .6), s); }, { sombra: false }); colorear(selva, (i, c) => c.set([0x2f6a25, 0x478a2a, 0x255a22, 0x5d9a32, 0x35752c][Math.floor(R() * 5)]).multiplyScalar(.75 + R() * .5)); selva.frustumCulled = false; escena.add(selva);
  // Palmeras reales
  const hojas = []; for (let k = 0; k < 9; k++) { const q = new THREE.PlaneGeometry(.6, 2.6, 2, 8).rotateX(-Math.PI / 2).translate(0, 0, 1.3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / 2.6; p.setY(i, Math.sin(t * 2.2) * .7 - t * t * .9 - Math.abs(p.getX(i)) * .5); p.setX(i, p.getX(i) * (Math.sin(Math.PI * lim(t * .9 + .08, 0, 1))) * (1 + .25 * Math.sin(t * 60))); } q.computeVertexNormals(); hojas.push({ geo: q, m: matriz(0, 3.6, 0, 0, k * .7, 0), color: k % 2 ? 0x4f8d2a : 0x3c7523 }); }
  hojas.push({ geo: new THREE.CylinderGeometry(.11, .2, 3.7, 8).translate(0, 1.8, 0), color: 0x9a907c });
  const palmas = [[-3, 12], [4, 11.5], [12, 11], [20, 12.5], [33, 11], [48, 12], [66, 11], [82, 12], [-9, 19], [-18, 18], [8, -24], [22, -25], [50, -24], [70, -25], [-12, -31], [95, 46], [102, -52], [-30, 20]];
  const palm = instancias(unir(hojas), std(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .7 }), palmas.length, i => matriz(palmas[i][0], alt(...palmas[i]) - .1, palmas[i][1], (R() - .5) * .1, R() * 6, (R() - .5) * .1, .85 + R() * .5)); palm.frustumCulled = false; escena.add(palm);
  // Mirador de visitantes: la gente da la escala
  const gente = []; for (const [geo, y, color] of [[new THREE.CapsuleGeometry(.13, .32, 3, 8), .32, 0xffffff], [new THREE.SphereGeometry(.11, 10, 8), .74, 0xc99a72]]) gente.push({ geo, m: matriz(0, y, 0), color });
  const publico = instancias(unir(gente), std(0xffffff, { vertexColors: true }), 46, i => { const px = 14 + R() * 26, pz = 9.5 + R() * 2.2; return matriz(px, cima(px) + .1, pz, 0, R() * 6, 0, .85 + R() * .35); }); colorear(publico, (i, c) => c.set([0xd8432f, 0x2a6fb0, 0xf0c23a, 0xf4f1ea, 0x3d8c5a, 0xe77f2f][i % 6])); publico.frustumCulled = false; escena.add(publico);
  pon(caja(29, .5, 3.4), concreto, 27, cima(27) - .18, 10.4); for (let px = 13; px <= 41; px += 1.4) pon(caja(.07, .6, .07), blanco, px, cima(px) + .35, 12, escena, false); pon(caja(28, .06, .06), blanco, 27, cima(27) + .66, 12, escena, false);
  casa(20, 14.6, 5, 2.4);
  // Faro
  const faro = (x, z) => { const y = Math.max(alt(x, z), .3), g = new THREE.Group(); g.position.set(x, y, z); escena.add(g); pon(new THREE.CylinderGeometry(.8, 1.25, 9, 24), blanco, 0, 4.5, 0, g); pon(new THREE.CylinderGeometry(1.15, 1.15, .25, 24), teja, 0, 9.1, 0, g); const luz = std(0xfff3c0, { emissive: 0xffd36a, emissiveIntensity: 2.2 }); pon(new THREE.CylinderGeometry(.6, .6, .9, 16), luz, 0, 9.7, 0, g, false); pon(new THREE.ConeGeometry(.85, .9, 20), teja, 0, 10.6, 0, g); return luz; };
  const faroL = faro(-14, -33); faro(98, -55);
  const ave = new THREE.BufferGeometry(); ave.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .12, 0, 0, -.12, .75, .1, -.1, 0, 0, -.12, 0, 0, .12, -.75, .1, -.1], 3)); ave.computeVertexNormals(); const aves = instancias(ave, std(0xf2f0ea, { side: THREE.DoubleSide }), 14, () => matriz(), { sombra: false }); aves.frustumCulled = false; escena.add(aves);
  const mot = polvo(160, [50, 16, 26], 0xfff0d0, .05, .3); escena.add(mot);

  // ——— Lógica del tránsito ———
  const val = { carga: 35, auto: false, valvula: .6 }, niv = [...INICIAL];
  let etapa = 0, pasos = 0, anim = null, igualando = null, agua = 0, cal = caladoDe(35), calVis = cal, x = XB[0], espera = 1, seg = 0, vista = 'inicio', burb = 0, saludo = false, flash = 0;
  const encallado = () => cal > CALADO_MAX, equilibrada = i => Math.abs(niv[i] - niv[i + 1]) < .01;
  const nivelBarco = () => anim?.tipo === 'mover' ? niv[anim.de] : niv[etapa];
  const miras = () => lim(etapa < 4 ? etapa : 3, 0, 3); // compuerta que interesa ahora
  const fuerza = i => { const bajo = niv[i], alto = niv[i + 1], piso = BASE[i] - PISO; return Math.abs(fuerzaCompuerta(alto - piso, bajo - piso, ESCLUSA.ancho, ESCLUSA.rho)); };
  const toneladas = N => N / 9.81 / 1000;
  const cargar = () => { cont.count = Math.round(mez(36, huecos.length, (val.carga - 10) / 55)); };
  cargar();

  const rechazo = i => { audio.efecto('error'); flash = 1.6; avisar(`No abre: el agua está a ${fmt(niv[i], 1)} m de un lado y a ${fmt(niv[i + 1], 1)} m del otro. La empuja una fuerza neta de unas ${fmt(toneladas(fuerza(i)), 0)} toneladas. Primero hay que igualar niveles.`, 7); return false; };
  const abrir = i => { if (anim || igualando) return false; if (!equilibrada(i)) return rechazo(i); if (i !== etapa) { avisar('Esa compuerta no es la que necesita el barco ahora.'); return false; } const p = puertas[i]; p.meta = 1; anim = { tipo: 'puerta', p }; pasos++; audio.efecto('compuerta'); avisar(`Niveles iguales (${fmt(niv[i], 1)} m): la compuerta abre sin esfuerzo.`); return true; };
  const cerrar = p => { p.meta = 0; if (etapa === 4) val.auto = false; anim = { tipo: 'puerta', p }; pasos++; audio.efecto('compuerta'); avisar(etapa === 4 ? `¡Llegamos! El barco está en el lago Gatún, ${fmt(26, 0)} m sobre el mar, sin usar una sola bomba.` : `Compuerta cerrada detrás del barco. ${LUGAR[etapa]} queda sellada.`, etapa === 4 ? 7 : 4); if (etapa === 4) { audio.efecto('bocina'); audio.efecto('logro'); } };
  /** Ejecuta el siguiente paso de la maniobra: cerrar, igualar, abrir o avanzar. */
  function paso() {
    if (anim || igualando) return avisar(igualando && val.valvula <= 0 ? 'La válvula está cerrada: ábrela para que el agua siga pasando.' : 'Espera a que termine la maniobra.', 3);
    const atras = puertas[etapa - 1];
    if (atras?.meta === 1) return cerrar(atras);
    if (etapa === 4) { etapa = 0; niv.splice(0, 5, ...INICIAL); x = XB[0]; agua = 0; pasos = 0; audio.efecto('clic'); return avisar('Un nuevo barco espera en el Caribe. Las cámaras vuelven a sus niveles iniciales.', 5); }
    const g = puertas[etapa];
    if (!equilibrada(etapa)) {
      if (val.valvula <= 0) { audio.efecto('error'); return avisar('La válvula está cerrada: el agua no puede pasar. Ábrela primero.'); }
      igualando = { i: etapa }; seg = 0; pasos++; audio.efecto('clic'); return avisar(etapa === 3 ? 'Se abre la válvula: el agua del lago baja por los túneles y llena la cámara 3 desde el fondo.' : `Se abre la válvula: el agua baja sola de la cámara ${etapa + 1} a ${etapa ? 'la ' + etapa : 'la entrada'}, por gravedad.`, 5);
    }
    if (g.meta === 0) return abrir(etapa);
    if (encallado()) { audio.efecto('bocina'); flash = 2; return avisar(`¡No puede pasar! El calado es ${fmt(cal, 2)} m y el máximo de estas esclusas es ${fmt(CALADO_MAX, 2)} m: tocaría fondo. Quita carga.`, 7); }
    anim = { tipo: 'mover', de: etapa, a: etapa + 1, t: 0 }; etapa++; pasos++; audio.efecto('bocina'); avisar(`Las mulas guían el barco hacia ${etapa === 4 ? 'el lago Gatún' : 'la ' + LUGAR[etapa].toLowerCase()}. Ellas no lo arrastran: lo mantienen centrado.`, 5);
  }

  const impacta = ray => { if (ray.intersectObjects(volantes, true)[0]) return { id: 'valvula' }; const p = puertas.find(p => ray.intersectObjects(p.toques, true)[0]); if (p) return { puerta: p.i }; if (ray.intersectObject(barco, true)[0]) return { id: 'barco' }; };

  const camaras = { inicio: { pos: [-38, 23, 33], mira: [2, 3.4, -5], fov: 40, ampMax: 1.5 }, barco: { pos: [0, 8.6, 18.5], mira: [-12.5, 3.6, 0], fov: 40 }, compuerta: { pos: [-13, 17, 19], mira: [2.5, 1.2, -1], fov: 40 }, lago: { pos: [74, 25, 40], mira: [112, 7, -6], fov: 46 } };
  const seguir = V3(), meta = V3();

  return {
    ambiente: 'canal', valores: val, camaras,
    puntos: [{ id: 'barco', n: 'Barco', p: () => [x + P0, nivelBarco() * KV - calVis * KV + 14.5, 0], cam: 'barco' }, { id: 'compuerta', n: 'Compuerta', p: () => [XG[miras()] + .6, Math.max(niv[miras()], niv[miras() + 1]) * KV + 2.6, 0], cam: 'compuerta' }, { id: 'valvula', n: 'Válvula', p: () => [XG[miras()] - 2.2, cima(XG[miras()]) + 2.1, 4.9], cam: 'compuerta' }, { id: 'lago', n: 'Lago Gatún', p: [112, 11, -10], cam: 'lago' }],
    controles: [{ id: 'carga', t: 'r', n: 'Carga del barco', min: 10, max: 65, paso: 1, u: 'mil t', d: 0 }, { id: 'subir', t: 'b', n: 'Siguiente paso', pri: 1 }, { id: 'auto', t: 's', n: 'Tránsito automático' }, { id: 'valvula', t: 'r', n: 'Apertura de la válvula', min: 0, max: 1, paso: .05, pct: 1 }],
    poner(id, v) {
      if (id === 'subir') { paso(); return; } if (id === 'auto') { val.auto = !!v; espera = 0; return; }
      if (id === 'carga') { const antes = encallado(); val.carga = +v; cal = caladoDe(val.carga); cargar(); if (encallado() && !antes) { audio.efecto('error'); avisar(`Con ${val.carga} mil toneladas el calado pasa de ${fmt(CALADO_MAX, 2)} m: este barco no cabe en las esclusas de 1914.`, 6); } return; }
      if (id === 'valvula') { val.valvula = lim(+v, 0, 1); }
    },
    estado: () => ({ ...val, etapa, altura: nivelBarco(), calado: cal, niveles: [...niv], igualando: !!igualando, pasos, encallado: encallado() }),
    probarCompuerta: abrir,
    lecturas: () => { const i = miras(); return [['Barco en', anim?.tipo === 'mover' ? 'movimiento…' : LUGAR[etapa]], ['Altura sobre el mar', fmt(nivelBarco(), 1) + ' m'], ['Calado (máx. 12,04 m)', fmt(cal, 2) + ' m' + (encallado() ? ' ⚠' : '')], [`Empuje neto, compuerta ${i + 1}`, fmt(toneladas(fuerza(i)), 0) + ' t'], ['Agua bajada del lago', fmt(agua, 0) + ' m³'], igualando ? ['Tiempo real de llenado', fmt(seg / 60, 1) + ' min'] : ['Niveles de las cámaras', niv.slice(1, 4).map(n => fmt(n, 1)).join(' · ') + ' m']]; },
    grafica: { titulo: 'Corte de las esclusas: niveles de agua (m)', leyenda: [['Agua', '#3fb8d6'], ['Compuertas', '#c9d1d6'], ['Barco', '#ff9b45']], dibujar(g, w, h) {
      const X = [0, .13, .36, .59, .82, 1].map((u, i) => u * w), Yg = m => h - 5 - (m + 15) / 46 * (h - 18); g.font = '600 11px Figtree, sans-serif'; g.textAlign = 'center';
      for (let i = 0; i < 5; i++) { const piso = BASE[i] - PISO; g.fillStyle = '#1f7f9c'; g.fillRect(X[i], Yg(niv[i]), X[i + 1] - X[i], Yg(piso) - Yg(niv[i])); g.fillStyle = '#3fb8d6'; g.fillRect(X[i], Yg(niv[i]), X[i + 1] - X[i], 2); g.fillStyle = '#6d675a'; g.fillRect(X[i], Yg(piso), X[i + 1] - X[i], h - Yg(piso)); g.fillStyle = '#fff'; g.fillText(fmt(niv[i], 1), (X[i] + X[i + 1]) / 2, Yg(niv[i]) - 4); }
      puertas.forEach((p, i) => { g.fillStyle = '#c9d1d6'; g.globalAlpha = 1 - p.abre * .8; const y = Yg(BASE[i + 2 > 4 ? 4 : i + 2] + 2); g.fillRect(X[i + 1] - 2, y, 4, Yg(BASE[i] - PISO) - y); g.globalAlpha = 1; });
      const u = anim?.tipo === 'mover' ? mez(anim.de, anim.a, suave(0, 1, anim.t)) : etapa, i = Math.floor(u), cx = mez((X[i] + X[i + 1]) / 2, (X[Math.min(5, i + 1)] + X[Math.min(5, i + 2)]) / 2, u - i), y = Yg(nivelBarco() - cal), bw = w * .15; g.fillStyle = encallado() ? '#ff4d3d' : '#ff9b45'; g.fillRect(cx - bw / 2, Yg(nivelBarco() + 6), bw, y - Yg(nivelBarco() + 6)); } },
    tocar(ray) { const h = impacta(ray); if (!h) return; if (h.puerta !== undefined) { const p = puertas[h.puerta]; if (p.meta === 1 && !anim) cerrar(p); else abrir(h.puerta); refrescar(); return 'compuerta'; } if (h.id === 'valvula') { val.valvula = val.valvula >= 1 ? 0 : Math.min(1, val.valvula + .25); audio.efecto('clic'); avisar(`Válvula al ${fmt(val.valvula * 100, 0)} %. Con más abertura, la cámara se llena más rápido.`); refrescar(); } return h.id; },
    sobre: ray => !!impacta(ray),
    alIr(c) { vista = c; },
    sueloCamara: p => p.x > -2 && p.x < 92 && p.z > -21 && p.z < 9 ? cima(p.x) + 2 : Math.max(1.5, alt(p.x, p.z) + 1.5),
    camaraPropia(cam, dt) {
      // La cámara acompaña al barco
      const sigue = vista === 'inicio' || vista === 'barco', i = miras();
      meta.set(sigue ? (x - XB[0]) * (vista === 'inicio' ? .93 : 1) : vista === 'compuerta' ? XG[i] : 0, sigue ? nivelBarco() * KV * (vista === 'barco' ? 1 : .8) : vista === 'compuerta' ? BASE[Math.max(1, i + 1)] * KV : 0, 0);
      seguir.lerp(meta, dt ? 1 - Math.exp(-dt * 2.2) : 1); cam.position.add(seguir); dom.position.copy(cam.position); cam.updateMatrixWorld();
    },
    foco: () => esc.orb.d,
    tick(dt, t) {
      tiempo.value = t; dom.userData.u.t.value = t; mot.userData.u.t.value = t; mot.position.set(x, 0, 0);
      if (!saludo && t > 1.5) { saludo = true; avisar('Gatún sube los barcos 26 m desde el Caribe hasta el lago. Pulsa «Siguiente paso». Las alturas están exageradas para verlas mejor.', 8); }
      if (igualando) {
        const i = igualando.i, A2 = i === 3 ? Infinity : A, abre = val.valvula * 55; let terminado = false;
        for (let k = 0; k < 8 && !terminado; k++) { const d = dt * 60 / 8; const lago = i === 3, r = lago ? igualar(niv[4], niv[3], Infinity, A, abre, d) : igualar(niv[i + 1], niv[i], A2, i === 0 ? Infinity : A, abre, d); if (lago) { niv[3] = r[1]; agua += Math.abs(r[2]); } else { niv[i + 1] = r[0]; if (i > 0) niv[i] = r[1]; } if (val.valvula > 0) seg += d; terminado = Math.abs(niv[i + 1] - niv[i]) < .015; }
        const caudal = val.valvula * Math.sqrt(Math.abs(niv[i + 1] - niv[i]) / PASO); espumas[i + 1].value = lim(caudal * .65, 0, 1); espumas[i === 0 ? 1 : i].value = lim(caudal * .8, 0, 1);
        if ((burb -= dt) < 0 && val.valvula > 0) { burb = .09 + Math.random() * .12; audio.efecto('burbuja'); }
        volantes[i].rotation.y += dt * 3 * val.valvula;
        if (terminado) { if (i < 3) niv[i] = niv[i + 1] = BASE[i + 1]; else niv[3] = 26; igualando = null; avisar(`Niveles iguales: ${fmt(niv[i + 1], 1)} m. En la realidad el agua tarda unos ${fmt(Math.max(1, seg / 60), 0)} minutos. Ya se puede abrir.`, 5); audio.efecto('logro'); refrescar(); }
      } else espumas.forEach(e => e.value = Math.max(0, e.value - dt * .7));
      if (anim?.tipo === 'puerta') { const p = anim.p; p.abre = lim(p.abre + (p.meta ? 1 : -1) * dt / 2.2, 0, 1); girar(p); if (p.abre === p.meta) { anim = null; espera = .5; refrescar(); } }
      else if (anim?.tipo === 'mover') { anim.t = Math.min(1, anim.t + dt / 5); x = mez(XB[anim.de], XB[anim.a], suave(0, 1, anim.t)); if (anim.t >= 1) { anim = null; espera = .5; refrescar(); } }
      if (val.auto && !anim && !igualando && (espera -= dt) < 0) { espera = .8; paso(); if (encallado() && puertas[etapa]?.meta === 1) val.auto = false; refrescar(); }
      // Agua, barco y mulas
      aguas.forEach((m, i) => m.position.y = niv[i + 1] * KV);
      calVis += (cal - calVis) * (1 - Math.exp(-dt * 2.5)); const na = nivelBarco() * KV, quilla = na - calVis * KV + Math.sin(t * 1.1) * .03;
      barco.position.set(x, quilla, 0); radar.rotation.y = t * 2.4;
      for (const m of mulas) { const mx = lim(x + m.dx, -4.5, 94), z = m.s * 5.7, y = cima(mx) + .1; m.g.position.set(mx, y, z); m.g.rotation.z = Math.atan((cima(mx + .5) - cima(mx - .5))); const bx = x + (m.dx > 0 ? 9 : -12), by = quilla + 6.3; pa.set(mx, y + 1.1, z - m.s * .2); pb.set(bx, by, m.s * (media(bx - x) - .15)).sub(pa); const l = pb.length(); m.c.position.copy(pa); m.c.scale.y = l; m.c.quaternion.setFromUnitVectors(Y, pb.divideScalar(l)); }
      // Semáforos: verde solo si la compuerta puede abrirse
      flash = Math.max(0, flash - dt); puertas.forEach((p, i) => { const ok = equilibrada(i) && !(flash > 0 && i === etapa); p.lampara.emissive.setHex(ok ? 0x22ff66 : 0xff2a1a); p.lampara.emissiveIntensity = flash > 0 && i === etapa ? 2 + 4 * Math.abs(Math.sin(t * 9)) : 2.6; }); puertas2.forEach(p => p.lampara.emissive.setHex(0xff2a1a));
      faroL.emissiveIntensity = 1.2 + 4 * Math.pow(Math.max(0, Math.sin(t * 1.4)), 8);
      L.target.position.set(x + 8, na, -4); L.position.copy(L.target.position).addScaledVector(SOL, 80); L.target.updateMatrixWorld();
      for (let i = 0; i < 14; i++) { const a = t * (.09 + (i % 4) * .012) + i * 1.9, r = 14 + (i * 7) % 19, cx = i < 8 ? x + 6 : 110; aves.setMatrixAt(i, matriz(cx + Math.cos(a) * r, 17 + (i % 5) * 1.6 + Math.sin(a * 2), -8 + Math.sin(a) * r * .8, 0, -a, Math.sin(t * 6 + i) * .15, 1, 1, 1)); } aves.instanceMatrix.needsUpdate = true;
    }
  };
}
