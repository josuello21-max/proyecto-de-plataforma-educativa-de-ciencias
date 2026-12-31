// Máquinas simples en el patio de un fuerte colonial del Caribe panameño, estilo Portobelo, con sol de tarde.
// Las fuerzas y trabajos salen de js/modelos/maquinas.js. El bloque se dibuja algo más grande de lo real.
import { azar, fbm, ruido, detallar, mallaSDF, instancias, colorear, matriz, lienzo, unir, lim, mez, suave, fmt, flecha, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { torno } from '../motor/laboratorio.js';
import { G, BRAZO_CARGA, ALTURA, calcular, velocidadMano, elevacion, avanzar, etaPolea } from '../modelos/maquinas.js';

const NOMBRE = { palanca: 'Palanca', polea: 'Polipasto', plano: 'Plano inclinado' };
const PY = 1, FX = -.55, YTOP = 3.08, XP = .9, ZT = -.0; // pivote de la palanca, borde de la plataforma, altura de la polea fija

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), tiempo = { value: 0 };
  const SOL = V(-.66, .5, .5).normalize();
  escena.fog = new THREE.FogExp2(0xd9cfc0, .0042); esc.camara.far = 900; esc.bloom.strength = .24; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .3;
  esc.fin.uniforms.uExp.value = .98; esc.fin.uniforms.uTinte.value.set(1.05, 1, .93); esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uVin.value = .46; esc.lims = { phMax: 1.53, dMax: 17 };
  escena.environment = esc.entorno({ arriba: 0x8fb4dc, abajo: 0x8a6c4c, luces: [[-20, 14, 14, 8, 8, 0xffd9a0, 8], [18, 6, -14, 26, 6, 0xcfe4ff, 1.4]], fuerza: .85 }); escena.environmentIntensity = .62;
  escena.add(cielo({ cenit: 0x3575bd, horizonte: 0xeedfc6, sol: SOL.toArray(), colSol: 0xffd9a0, brillo: 1.04, nubes: .9, radio: 500 }));
  const L = new THREE.DirectionalLight(0xffd29a, 3.9); L.position.copy(SOL).multiplyScalar(30); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -11, right: 11, top: 9, bottom: -7, near: 8, far: 60 }); L.shadow.bias = -.0004; L.shadow.normalBias = .03;
  escena.add(L, L.target, new THREE.HemisphereLight(0xbcd8f4, 0x8b6a48, .75));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .65, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const PORO = 'float po=smoothstep(.55,.78,vnoise(vObj*31.)*.6+vnoise(vObj*11.)*.4);diffuseColor.rgb*=1.-.42*po;diffuseColor.rgb*=.86+.28*fbm(vObj*2.7);';
  const piedra = detallar(std(0xffffff, { roughness: .93 }), { escala: 3.2, relieve: .045, extra: PORO });
  const madera = detallar(std(0x9a6a3c, { roughness: .62 }), { escala: 1.6, estirar: [.35, 4, 4], relieve: .02, color2: 0x55341b, contraste: 1.5, extra: 'diffuseColor.rgb*=.82+.3*vnoise(vec3(vObj.x*1.5,vObj.y*55.,vObj.z*55.));' });
  const hierro = std(0x2b2d2f, { metalness: .75, roughness: .46 }), bronce = std(0x9b7438, { metalness: .85, roughness: .38 });

  // ——— Patio de losas ———
  const suelo = detallar(std(0xbfa888, { roughness: .94 }), { escala: 1.4, relieve: .035, color2: 0x9c8a72, contraste: 1.2, extra: `
    vec2 q=vObj.xz*vec2(1.15,1.5);q.x+=.5*mod(floor(q.y),2.)+vnoise(vec3(vObj.xz*.8,1.))*.35;q.y+=vnoise(vec3(vObj.xz*.9,4.))*.25;
    vec2 f=fract(q),id=floor(q);float borde=min(min(f.x,1.-f.x)*.87,min(f.y,1.-f.y)*.67)+(vnoise(vec3(vObj.xz*14.,0.))-.5)*.05;
    float junta=1.-smoothstep(.012,.05,borde);diffuseColor.rgb*=.8+.42*h31(vec3(id,3.));
    float musgo=smoothstep(.45,.7,fbm(vec3(vObj.xz*.9,8.)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.11,.075,.045),vec3(.085,.11,.035),musgo*.7),junta);
    diffuseColor.rgb*=1.-.3*smoothstep(.6,.8,vnoise(vObj*26.));` });
  pon(new THREE.PlaneGeometry(44, 16, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 4.4), suelo);
  // Muralla exterior bajo el patio
  pon(caja(44, 6, .9), detallar(std(0x8d7a62, { roughness: .95 }), { escala: 1.3, relieve: .08, color2: 0x5d5344, contraste: 1.2 }), 0, -3.02, -3.95);

  // ——— Sillares de piedra coral ———
  const sillarGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 6, 4, 6), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = .07, c = V(lim(v.x, -.5 + r, .5 - r), lim(v.y, -.5 + r, .5 - r), lim(v.z, -.5 + r, .5 - r)), d = v.clone().sub(c); if (d.lengthSq() > 0) v.copy(c).add(d.setLength(r)); const n = fbm(v.x * 4 + 3, v.y * 4, v.z * 4, 3) * .07; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const sillares = [];
  const hilada = (x0, x1, y, z, alto, fondo, largo = .72, rot = 0, desfase = 0) => { const dx = Math.cos(rot), dz = -Math.sin(rot); for (let x = x0 - desfase; x < x1 - .05;) { let w = largo * (.7 + R() * .65); const a = Math.max(x, x0), b = Math.min(x + w, x1); if (b - a > .12) { const m = (a + b) / 2 - x0; sillares.push([x0 * dx + m * dx, y, z + m * dz, (b - a) * .975, alto * .95, fondo * (.93 + R() * .1), rot]); } x += w; } };
  // parapeto con troneras para los cañones
  const TRONERAS = [-2.9, 4.5, 9.3];
  for (let k = 0; k < 4; k++) { const y = .13 + k * .26; let x = -4.6; for (const t of [...TRONERAS, 15]) { const hueco = k >= 2 ? .62 + (k - 2) * .14 : 0; hilada(x, t - hueco, y, -3.5, .26, .72, .66, 0, (k % 2) * .3); x = t + hueco; } }
  for (let x = -4.1; x < 15; x += 1.02) if (TRONERAS.every(t => Math.abs(x - t) > 1.4)) sillares.push([x, 1.11, -3.5, 1, .12, .9, 0]); // albardilla
  // baluarte de la izquierda, más alto
  for (let k = 0; k < 9; k++) { const y = .15 + k * .3; hilada(-15, -4.6, y, -3.15, .3, .9, .8, 0, (k % 2) * .35); for (let z = -3.8; z < -3.2; z += .6) sillares.push([-4.75, y, z, .4, .285, .58, 0]); }
  for (let x = -14.6; x < -4.9; x += 1.25) sillares.push([x, 2.99, -3.15, .72, .46, .95, 0]);
  const tonos = [0xd8c29b, 0xc9ae86, 0xe3d2ae, 0xb99a74, 0xcdb795, 0xa98f70, 0xd2b48c];
  const sil = instancias(sillarGeo, piedra, sillares.length, (i, m) => { const [x, y, z, w, h, d, r] = sillares[i]; return matriz(x, y, z, (R() - .5) * .02, r + (R() - .5) * .03, (R() - .5) * .015, w, h, d); });
  colorear(sil, (i, c) => { c.set(tonos[R() * tonos.length | 0]); if (sillares[i][1] < .2) c.multiplyScalar(.75); if (R() < .08) c.lerp(C(0x6d7a48), .45); }); escena.add(sil);

  // ——— Garita ———
  const enlucido = detallar(std(0xd6c3a0, { roughness: .92 }), { escala: 2.6, relieve: .05, color2: 0x9a8566, contraste: 1.4, extra: PORO });
  const garita = new THREE.Group(); garita.position.set(-4.75, 2.05, -3.2); garita.scale.setScalar(.82); escena.add(garita);
  pon(torno([[0, -.8], [.12, -.7], [.3, -.35], [.62, .1], [.74, .2], [.74, .34], [.62, .4], [.62, 1.75], [.76, 1.85], [.76, 2], [.66, 2.06], [.6, 2.3], [.45, 2.55], [.22, 2.72], [.1, 2.76], [.1, 2.9], [.16, 3], [.1, 3.1], [.03, 3.14], [.02, 3.35], [0, 3.36]], 8), enlucido, 0, 0, 0, garita);
  for (const a of [-.4, .4, 1.18]) { const v = pon(caja(.11, .5, .06), std(0x1c140c), Math.sin(a) * .59, 1.15, Math.cos(a) * .59, garita, false); v.rotation.y = a; }

  // ——— Cañones ———
  const fierro = detallar(std(0x262a2b, { metalness: .7, roughness: .5 }), { escala: 6, color2: 0x54331f, contraste: 1.3, relieve: .01 });
  const rueda = r => unir([{ geo: new THREE.TorusGeometry(r, r * .17, 8, 28), color: 0x5a3b22 }, { geo: new THREE.TorusGeometry(r * 1.14, r * .05, 6, 28), color: 0x26211d }, { geo: new THREE.CylinderGeometry(r * .24, r * .24, .16, 10).rotateX(Math.PI / 2), color: 0x3a2a1c }, ...[0, 1, 2, 3].map(k => ({ geo: caja(r * 1.9, r * .13, .08), m: matriz(0, 0, 0, 0, 0, k * Math.PI / 4), color: 0x5a3b22 }))]);
  const ruedas = std(0xffffff, { vertexColors: true, roughness: .7 });
  for (const x of TRONERAS) {
    const g = new THREE.Group(); g.position.set(x, 0, -2.55); g.rotation.y = Math.PI / 2; escena.add(g);
    const tubo = pon(torno([[0, -.95], [.07, -.93], [.09, -.87], [.04, -.83], [.17, -.76], [.2, -.66], [.2, -.55], [.175, -.53], [.17, -.1], [.19, -.08], [.19, -.02], [.15, 0], [.12, .72], [.155, .78], [.15, .88], [.08, .9], [.07, .75], [0, .75]], 24), fierro, .28, .66, 0, g); tubo.rotation.z = -Math.PI / 2 + .04;
    for (const z of [.23, -.23]) { pon(caja(1.3, .2, .1), madera, -.05, .42, z, g); pon(caja(.55, .18, .1), madera, .25, .57, z, g); pon(rueda(.25), ruedas, .42, .29, z * 1.55, g); pon(rueda(.18), ruedas, -.52, .21, z * 1.55, g); }
  }
  const balas = []; for (const [bx, bz] of [[-4.2, -2.3], [5.9, -2.35]]) for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 4 - k; j++) balas.push({ geo: new THREE.SphereGeometry(.115, 14, 10), m: matriz(bx + (i + k / 2) * .22, .11 + k * .165, bz + (j + k / 2) * .22) });
  pon(unir(balas), fierro);

  // ——— Barriles, sogas enrolladas y bloques de reserva ———
  const duelas = detallar(std(0x8a5a30, { roughness: .66 }), { escala: 2, estirar: [5, .5, 5], color2: 0x4a2c16, contraste: 1.5, relieve: .02, extra: 'diffuseColor.rgb*=1.-.55*smoothstep(.06,.0,abs(fract(atan(vObj.z,vObj.x)*2.55)-.5)-.44);' });
  const barril = (x, z, k = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); escena.add(g); pon(torno([[0, 0], [.28, 0], [.34, .18], [.37, .42], [.34, .66], [.28, .85], [.25, .85], [.25, .81], [0, .81]], 28), duelas, 0, 0, 0, g); for (const [y, r] of [[.07, .3], [.24, .355], [.62, .352], [.78, .305]]) pon(new THREE.TorusGeometry(r, .014, 6, 32).rotateX(Math.PI / 2), hierro, 0, y, 0, g); };
  barril(-4.3, -1.3); barril(-4.9, -.8, .85); barril(6.6, -1.3, .95);
  const soga = std(0xc3a066, { roughness: .9 });
  const rollo = []; for (let i = 0; i < 6; i++) rollo.push({ geo: new THREE.TorusGeometry(.3 - (i % 2) * .05, .028, 6, 32), m: matriz((R() - .5) * .03, .03 + i * .033, (R() - .5) * .03, Math.PI / 2) });
  pon(unir(rollo), soga, 3.9, 0, -1.3);
  const suelto = instancias(sillarGeo, piedra, 9, i => { const P = [[-3.7, .2, -1.5], [-3.05, .19, -1.55], [-3.4, .56, -1.52], [5.2, .2, -.9], [-6.3, .24, -1.7], [7.6, .2, -2.2], [4.5, .13, 1.9], [-4.7, .1, 1.6], [3.4, .07, -2.2]][i]; const k = i > 5 ? .5 : 1; return matriz(P[0], P[1] * k, P[2], 0, R() * 1.5, 0, .6 * k, .38 * k, .45 * k); });
  colorear(suelto, (i, c) => c.set(tonos[i % 7])); escena.add(suelto);
  // hierbas entre las losas, junto a los muros
  const hoja = new THREE.PlaneGeometry(.035, .22, 1, 3).translate(0, .11, 0); { const p = hoja.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / .22; p.setX(i, p.getX(i) * (1 - k * .9)); p.setZ(i, k * k * .08); } hoja.computeVertexNormals(); }
  const mata = instancias(hoja, std(0xffffff, { side: THREE.DoubleSide, roughness: .8 }), 700, (i, m) => { const c = i / 14 | 0, a = azar(c + 5), x = (a() - .5) * 24, z = a() < .7 ? -2.95 + a() * .25 : 3 + a() * 2.4; return matriz(x + (R() - .5) * .22, 0, z + (R() - .5) * .14, (R() - .5) * .6, R() * 6.3, (R() - .5) * .6, .6 + R()); }, { sombra: false });
  colorear(mata, (i, c) => c.setHSL(.2 + R() * .08, .5, .2 + R() * .18)); escena.add(mata);

  // ——— Mar Caribe ———
  const marM = std(0x128a92, { roughness: .16, metalness: .12, envMapIntensity: 1.25 });
  marM.onBeforeCompile = s => { s.uniforms.t = tiempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*.35+vec2(t*.2,t*.12),t*.15))+.5*vnoise(vec3(p*1.1-vec2(t*.3,t*.1),t*.3))+.22*vnoise(vec3(p*3.3+vec2(0.,t*.6),t*.5));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat lej=smoothstep(8.,75.,-vW.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.09,.2),lej);float ar=fbm(vec3(vW.xz*.11,0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.45,.36),smoothstep(.52,.72,ar)*(1.-lej));
        float esp=smoothstep(2.2,0.,-vW.z-4.4)*smoothstep(.45,.75,vnoise(vec3(vW.x*1.7,vW.z*2.+t*1.4,t*.4)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.93,.9),esp);`)
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.2,h=ola(q),a=.5/(1.+length(vViewPosition)*.02);vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`); };
  marM.customProgramCacheKey = () => 'mar-fuerte';
  pon(new THREE.PlaneGeometry(1000, 500).rotateX(-Math.PI / 2), marM, 0, -4.2, -254, escena, false);

  // ——— Costa lejana ———
  const sierra = (z, x0, x1, alto, color, sem) => { const g = new THREE.PlaneGeometry(x1 - x0, 1, 160, 10).translate((x0 + x1) / 2, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = p.getY(i), borde = suave(x0, x0 + 40, x) * suave(x1, x1 - 40, x), h = Math.max(.02, (.45 + fbm(x * .022 + sem, sem, 0, 5) * 1.3)) * alto * borde; p.setXYZ(i, x, -4.3 + h * Math.sin(k * Math.PI / 2), z + (1 - k) * 14 + fbm(x * .09, k * 5, sem) * 5 * k); } g.computeVertexNormals(); pon(g, detallar(std(color, { roughness: 1 }), { escala: .22, color2: 0x1d3a22, contraste: 1.6, relieve: 1 }), 0, 0, 0, escena, false).receiveShadow = false; };
  sierra(-150, -240, -20, 17, 0x3e6636, 2); sierra(-230, -90, 230, 24, 0x527a58, 9); sierra(-120, 40, 170, 11, 0x355c2c, 5);

  // ——— Galeón fondeado ———
  const nao = new THREE.Group(); nao.position.set(9, -4.2, -36); nao.rotation.y = 1.02; nao.scale.setScalar(1.15); escena.add(nao);
  { const s = new THREE.Shape(); s.moveTo(-3.6, 2.4); s.quadraticCurveTo(-3.4, 0, -2.4, 0); s.lineTo(2, 0); s.quadraticCurveTo(3.3, .3, 4.3, 2); s.lineTo(1.8, 1.45); s.lineTo(-1.7, 1.45); s.lineTo(-1.9, 2.3); s.closePath();
    pon(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .28, bevelThickness: .28, bevelSegments: 3 }).translate(0, 0, -.75), detallar(std(0x55341f), { escala: 1.4, estirar: [.3, 4, 1], color2: 0x2d1b10, contraste: 1.5 }), 0, 0, 0, nao, false);
    const vela = std(0xf0e4c8, { side: THREE.DoubleSide, roughness: .9 });
    for (const [x, h, w] of [[-1.9, 4.6, 2.4], [.3, 6.2, 3.4], [2.4, 4.9, 2.6]]) { pon(new THREE.CylinderGeometry(.06, .11, h, 8), madera, x, 1.2 + h / 2, 0, nao, false); for (const [k, e] of [[.62, 1], [.9, .7]]) { const g = new THREE.PlaneGeometry(w * e, h * .24 * e, 10, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (1 - (p.getX(i) / (w * e / 2)) ** 2) * .3 + (1 - (p.getY(i) / (h * .12 * e)) ** 2) * .14); g.computeVertexNormals(); const q = pon(g, vela, x + .1, 1.2 + h * k, 0, nao, false); q.rotation.y = 1.45; } } }

  // ——— Palmeras fuera de la muralla ———
  const frondaGeo = (() => { const pos = [], idx = []; const N = 26; for (let i = 0; i <= N; i++) { const u = i / N, x = u * 2.4, y = Math.sin(u * 2.2) * .55 - u * u * .75, w = Math.sin(Math.min(1, u * 1.15 + .05) * Math.PI) * .52 * (i % 2 ? 1 : .42); pos.push(x, y, 0, x + .22, y - w * .4, w, x + .22, y - w * .4, -w); } for (let i = 0; i < N; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const hojaPalma = std(0x3f7d28, { side: THREE.DoubleSide, roughness: .6 }), tronco = detallar(std(0x8a735a), { escala: 2, estirar: [1, 6, 1], color2: 0x4c3d2c, contraste: 1.6, relieve: .06 }), copas = [];
  const palma = (x, z, alto, caida) => { const c = new THREE.CatmullRomCurve3([V(x, -4.3, z), V(x + caida * .25, -4.3 + alto * .5, z), V(x + caida, -4.3 + alto, z)]); pon(new THREE.TubeGeometry(c, 24, .17, 9), tronco); const g = new THREE.Group(); g.position.copy(c.getPoint(1)); escena.add(g); for (let i = 0; i < 11; i++) { const f = pon(frondaGeo, hojaPalma, 0, 0, 0, g); f.rotation.set((R() - .5) * .3, i / 11 * 6.28 + R() * .3, (i % 3) * .28 - .1); f.scale.setScalar(.8 + R() * .35); } for (let i = 0; i < 4; i++) pon(new THREE.SphereGeometry(.14, 10, 8), std(0x6b5a20), Math.cos(i * 1.7) * .17, -.18, Math.sin(i * 1.7) * .17, g); copas.push(g); };
  palma(-10.4, -6, 8.6, -1); palma(7.4, -6.2, 7, 1.3); palma(8.8, -7.4, 8.6, 2); palma(13, -6, 7.6, -1.2);

  // ——— Pelícanos ———
  const aves = [0, 1, 2].map(i => { const g = new THREE.Group(), m = std(0x3b342e, { side: THREE.DoubleSide }); pon(new THREE.SphereGeometry(.16, 8, 6), m, 0, 0, 0, g, false).scale.set(2.4, .8, .8); const alas = [-1, 1].map(s => { const a = new THREE.Group(), f = new THREE.Shape(); f.moveTo(.15, 0); f.quadraticCurveTo(.1, s * .7, -.25, s * 1.15); f.lineTo(-.3, s * .5); f.lineTo(-.2, 0); pon(new THREE.ShapeGeometry(f).rotateX(Math.PI / 2), m, 0, 0, 0, a, false); g.add(a); return [a, s]; }); escena.add(g); return { g, alas, i }; });
  const mot = polvo(260, [12, 4, 7], 0xffe2b0, .018, .3); escena.add(mot);

  // ————————————————— Cuerda, rótulos y flechas —————————————————
  const trenza = lienzo(64, 64, g => { g.fillStyle = '#c9a468'; g.fillRect(0, 0, 64, 64); g.lineWidth = 9; for (let i = -64; i < 128; i += 21) { g.strokeStyle = '#8a6a3a'; g.beginPath(); g.moveTo(0, i); g.lineTo(64, i + 40); g.stroke(); g.strokeStyle = '#e4c58c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, i + 9); g.lineTo(64, i + 49); g.stroke(); g.lineWidth = 9; } });
  trenza.wrapS = trenza.wrapT = THREE.RepeatWrapping;
  const cilU = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), Y = V(0, 1, 0), tmp = V();
  const cuerda = (padre, r = .017) => { const tx = trenza.clone(); tx.needsUpdate = true; const m = pon(cilU, std(0xffffff, { map: tx, roughness: .85 }), 0, 0, 0, padre); m.userData = { tx, r }; return m; };
  const tender = (m, a, b, corre = 0) => { tmp.subVectors(b, a); const l = tmp.length(); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(Y, tmp.normalize()); m.scale.set(m.userData.r, l, m.userData.r); m.userData.tx.repeat.set(1, l * 12); m.userData.tx.offset.y = -corre * 12; };
  const etiqueta = (color, alto = .2) => { const t = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; escena.add(s); let antes = ''; s.escribe = txt => { if (txt === antes) return; antes = txt; const { g } = t.userData; g.clearRect(0, 0, 512, 112); g.font = '800 58px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width + 56; g.fillStyle = 'rgba(22,16,10,.82)'; g.beginPath(); g.roundRect(256 - w / 2, 12, w, 88, 44); g.fill(); g.fillStyle = color; g.fillText(txt, 256, 60); t.needsUpdate = true; }; return s; };
  const vector = color => { const f = flecha(color, .028); f.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.emissiveIntensity = .9; o.material.transparent = true; o.renderOrder = 11; } }); escena.add(f); return f; };
  const fPeso = vector(0x2f8cff), fFuerza = vector(0xff5a2a), ePeso = etiqueta('#9fd0ff'), eFuerza = etiqueta('#ffc0a0'), KN = .00052;

  // ————————————————— Bloque de piedra coral —————————————————
  const coral = (() => {
    const caj = (x, y, z) => { const q = [Math.abs(x) - .43, Math.abs(y) - .43, Math.abs(z) - .43]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - .065; };
    const f = (x, y, z) => { let d = caj(x, y, z) + fbm(x * 3, y * 3, z * 3, 3) * .045; if (d > -.1 && d < .06) d += Math.max(0, ruido(x * 11 + 3, y * 11, z * 11) - .28) * .1; return d; };
    const base = C(0xe8d5ac), poro = C(0x8d7454), claro = C(0xf6ead0), q = new THREE.Color();
    return mallaSDF(f, [-.56, -.56, -.56], [.56, .56, .56], .0235, (x, y, z) => { const hondo = lim(-caj(x, y, z) * 22, 0, 1), n = fbm(x * 6, y * 6, z * 6, 4); q.copy(base).lerp(claro, lim(n * 2, 0, 1)).lerp(poro, lim(hondo + Math.max(0, -n - .1) * 1.6, 0, 1)); const veta = Math.abs(Math.sin(fbm(x * 2.5, y * 2.5, z * 2.5, 3) * 26)); if (veta > .93 && ruido(x * 3, y * 3, z * 3) > .1) q.lerp(poro, .5); return q; });
  })();
  const coralM = detallar(std(0xffffff, { vertexColors: true, roughness: .9 }), { escala: 9, relieve: .016, extra: 'diffuseColor.rgb*=.85+.3*fbm(vObj*24.);' });
  const bloque = pon(coral, coralM);
  const zuncho = [0, 1].map(() => cuerda(escena, .02)), colgante = [0, 1, 2, 3].map(() => cuerda(escena, .015));

  // ————————————————— Ayudante con sombrero pintao —————————————————
  const obrero = (() => {
    const g = new THREE.Group(); escena.add(g);
    const piel = std(0x9a6a48, { roughness: .62 }), camisa = detallar(std(0xf1e9d6, { roughness: .9 }), { escala: 14, relieve: .006 }), pantalon = detallar(std(0x6a4c30, { roughness: .9 }), { escala: 10, color2: 0x4d3721, contraste: 1.2 }), bota = std(0x2b1d12, { roughness: .6 });
    const esfera = new THREE.SphereGeometry(1, 16, 12);
    const hueso = (r1, r2, mat) => { const c = pon(new THREE.CylinderGeometry(r2, r1, 1, 14, 1, true), mat, 0, 0, 0, g), a = pon(esfera, mat, 0, 0, 0, g), b = pon(esfera, mat, 0, 0, 0, g); a.scale.setScalar(r1); b.scale.setScalar(r2); return (p, q) => { tmp.subVectors(q, p); const l = tmp.length(); c.position.addVectors(p, q).multiplyScalar(.5); c.quaternion.setFromUnitVectors(Y, tmp.normalize()); c.scale.set(1, l, 1); a.position.copy(p); b.position.copy(q); }; };
    const torso = hueso(.135, .17, camisa), cinto = pon(new THREE.TorusGeometry(.133, .028, 8, 24), std(0x8c2a1e), 0, 0, 0, g), cuello = hueso(.05, .045, piel);
    const brazos = [0, 1].map(() => ({ h: hueso(.085, .06, camisa), a: hueso(.052, .037, piel), m: pon(esfera, piel, 0, 0, 0, g) }));
    const piernas = [0, 1].map(() => ({ m: hueso(.105, .072, pantalon), t: hueso(.07, .056, pantalon), p: pon(esfera, bota, 0, 0, 0, g) }));
    brazos.forEach(b => b.m.scale.set(.046, .046, .046));
    const cabeza = new THREE.Group(); g.add(cabeza);
    pon(new THREE.SphereGeometry(.105, 24, 18), piel, 0, 0, 0, cabeza).scale.set(.95, 1.08, 1);
    pon(esfera, piel, 0, -.012, .102, cabeza).scale.set(.018, .025, .022);
    for (const s of [-1, 1]) { pon(esfera, bota, s * .038, .018, .095, cabeza, false).scale.setScalar(.011); pon(esfera, piel, s * .103, -.005, 0, cabeza).scale.set(.014, .028, .02); }
    pon(new THREE.SphereGeometry(.108, 20, 12, 0, 6.28, 0, 1.9), std(0x1d120b, { roughness: .8 }), 0, .012, -.012, cabeza).rotation.x = -.5;
    const paja = detallar(std(0xe9d9ac, { roughness: .85 }), { escala: 40, relieve: .004 }), negro = std(0x221a12, { roughness: .8 }), sombrero = new THREE.Group(); sombrero.position.y = .07; sombrero.rotation.x = -.12; cabeza.add(sombrero);
    pon(torno([[.1, 0], [.245, .004], [.265, .022], [.255, .028], [.235, .016], [.118, .016], [.112, .06], [.095, .11], [.06, .128], [0, .122]], 36), paja, 0, 0, 0, sombrero);
    for (const [r, y] of [[.255, .024], [.2, .017], [.116, .035], [.11, .07]]) pon(new THREE.TorusGeometry(r, .0055, 6, 40).rotateX(Math.PI / 2), negro, 0, y, 0, sombrero, false);
    const hombro = V(), codo = V(), dir = V(), polo = V(), lado = V(), frente = V(), cad = V(), pec = V(), mu = V(), ro = V(), pie = V(), ab = V(), cue = V();
    /** Cinemática inversa de dos huesos: devuelve la articulación entre a y b. */
    const ik = (a, b, l1, l2, haciaPolo, s) => { dir.subVectors(b, a); let d = dir.length(); dir.normalize(); d = lim(d, Math.abs(l1 - l2) + .01, l1 + l2 - .001); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); polo.copy(haciaPolo).addScaledVector(dir, -haciaPolo.dot(dir)).normalize(); s.copy(a).addScaledVector(dir, x).addScaledVector(polo, h); b.copy(a).addScaledVector(dir, d); return s; };
    /** base: punto del suelo entre los pies; f: hacia dónde mira; cadera y flexión; manos en el mundo. */
    return function posar(base, f, cadera, inclina, manos, paso = 0) {
      frente.set(f[0], 0, f[1]).normalize(); lado.set(frente.z, 0, -frente.x);
      cad.copy(base).addScaledVector(frente, -inclina * .2); cad.y += cadera;
      pec.copy(cad).addScaledVector(frente, Math.sin(inclina) * .48); pec.y += Math.cos(inclina) * .48;
      torso(cad, pec); cinto.position.copy(cad).addScaledVector(tmp.subVectors(pec, cad), .12); cinto.quaternion.setFromUnitVectors(V(0, 0, 1), tmp.normalize());
      cue.copy(pec).addScaledVector(tmp, .2); ab.copy(cue); ab.y += .1; ab.addScaledVector(frente, .025); cuello(pec, ab);
      cabeza.position.copy(cue); cabeza.position.y += .14; cabeza.position.addScaledVector(frente, .04); cabeza.rotation.set(inclina * .25, Math.atan2(frente.x, frente.z), 0, 'YXZ');
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, b = brazos[i];
        hombro.copy(pec).addScaledVector(lado, s * .2); hombro.y += .06; mu.copy(manos[i]); ro.copy(lado).multiplyScalar(s).addScaledVector(frente, -.6); ro.y -= .5;
        ik(hombro, mu, .33, .31, ro, codo); b.h(hombro, codo); b.a(codo, mu); b.m.position.copy(mu);
        const p = piernas[i]; pie.copy(base).addScaledVector(lado, s * .15).addScaledVector(frente, s * (.2 + paso)); pie.y += .07;
        ab.copy(cad).addScaledVector(lado, s * .09); ro.copy(frente); ik(ab, pie, .45, .44, ro, codo); p.m(ab, codo); p.t(codo, pie);
        p.p.position.copy(pie).addScaledVector(frente, .06); p.p.position.y -= .025; p.p.scale.set(.075, .058, .13); p.p.rotation.y = Math.atan2(frente.x, frente.z);
      }
    };
  })();

  // ————————————————— Palanca —————————————————
  const gPal = new THREE.Group(); escena.add(gPal);
  const viga = new THREE.Group(); viga.position.set(FX, PY, 0); gPal.add(viga);
  const tabla = pon(caja(1, .13, .24), madera, 0, 0, 0, viga);
  const zunchos = [0, 1, 2].map(() => pon(caja(.07, .15, .26), hierro, 0, 0, 0, viga));
  const marcas = Array.from({ length: 8 }, () => pon(caja(.022, .134, .244), std(0xf3e6c4), 0, 0, 0, viga));
  // apoyo: cuña de sillería con cumbrera de hierro
  { const s = new THREE.Shape(); s.moveTo(-.46, 0); s.lineTo(.46, 0); s.lineTo(.07, PY - .1); s.lineTo(-.07, PY - .1); s.closePath();
    pon(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }).translate(0, .02, -.25), enlucido, FX, 0, 0, gPal);
    pon(new THREE.CylinderGeometry(.045, .045, .62, 16).rotateX(Math.PI / 2), hierro, FX, PY - .1, 0, gPal);
    pon(caja(1.1, .08, .7), enlucido, FX, .04, 0, gPal); }
  const cotaL = etiqueta('#ffe7b0', .17), cotaB = etiqueta('#ffe7b0', .17); gPal.add(cotaL, cotaB);
  const gancho = pon(new THREE.TorusGeometry(.055, .014, 8, 20), hierro, 0, 0, 0, gPal);

  // ————————————————— Polipasto —————————————————
  const gPol = new THREE.Group(); escena.add(gPol);
  const palo = (a, b, r) => { const m = pon(new THREE.CylinderGeometry(r * .85, r, 1, 10), madera, 0, 0, 0, gPol); tmp.subVectors(b, a); const l = tmp.length(); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(Y, tmp.normalize()); m.scale.y = l; return m; };
  for (const s of [-1, 1]) { for (const z of [-.75, .75]) palo(V(s * 1.55, 0, z), V(s * 1.38, 3.6, z * .06), .085); palo(V(s * 1.47, 1.55, -.45), V(s * 1.47, 1.55, .45), .045); pon(new THREE.TorusGeometry(.13, .03, 8, 20), soga, s * 1.385, 3.44, 0, gPol).rotation.y = Math.PI / 2; }
  { const t = pon(new THREE.CylinderGeometry(.1, .1, 3.4, 12), madera, 0, 3.47, 0, gPol); t.rotation.z = Math.PI / 2; }
  const roldana = () => { const g = new THREE.Group(); gPol.add(g); const r = pon(unir([{ geo: new THREE.CylinderGeometry(1, 1, .5, 28).rotateX(Math.PI / 2), color: 0x8a5c33 }, { geo: new THREE.TorusGeometry(.98, .17, 8, 28), color: 0x6b4524 }, { geo: new THREE.CylinderGeometry(.24, .24, .7, 12).rotateX(Math.PI / 2), color: 0x2b2d2f }, ...[0, 1, 2, 3].map(k => ({ geo: new THREE.CylinderGeometry(.17, .17, .54, 10).rotateX(Math.PI / 2), m: matriz(Math.cos(k * 1.571) * .6, Math.sin(k * 1.571) * .6, 0), color: 0x3b2614 }))]), std(0xffffff, { vertexColors: true, roughness: .5 }), 0, 0, 0, g); g.userData.r = r; return g; };
  const roldanas = Array.from({ length: 8 }, roldana);
  const armaS = pon(caja(1, .1, .1), hierro, 0, 0, 0, gPol), armaI = pon(caja(1, .1, .11), hierro, 0, 0, 0, gPol), colgaS = pon(new THREE.CylinderGeometry(.022, .022, 1, 8), hierro, 0, 0, 0, gPol);
  const garfio = pon(new THREE.TorusGeometry(.07, .018, 8, 20, 5), hierro, 0, 0, 0, gPol);
  const tramos = Array.from({ length: 8 }, () => cuerda(gPol));
  const arcos = Array.from({ length: 8 }, () => pon(new THREE.TorusGeometry(1, .2, 8, 20, Math.PI), soga, 0, 0, 0, gPol));
  const colilla = cuerda(gPol);
  { const r2 = []; for (let i = 0; i < 4; i++) r2.push({ geo: new THREE.TorusGeometry(.19 - (i % 2) * .03, .018, 6, 28), m: matriz(0, .02 + i * .022, (R() - .5) * .03, Math.PI / 2) }); pon(unir(r2), soga, 1, 0, .25, gPol); }

  // ————————————————— Plano inclinado —————————————————
  const gPla = new THREE.Group(); escena.add(gPla);
  const plat = []; for (let k = 0; k < 3; k++) for (let x = XP + (k % 2) * .2; x < XP + 1.9; x += .5) for (let z = -.5; z <= .5; z += .5) plat.push([Math.min(x + .24, XP + 1.75), .133 + k * .266, z]);
  const platI = instancias(sillarGeo, piedra, plat.length, i => matriz(...plat[i], 0, (R() - .5) * .05, 0, .5, .262, .49)); colorear(platI, (i, c) => c.set(tonos[(i * 3) % 7])); gPla.add(platI);
  const rampa = new THREE.Group(); rampa.position.set(XP, ALTURA.plano, 0); gPla.add(rampa);
  const tablones = [-.3, 0, .3].map(z => pon(caja(1, .085, .29), madera, 0, -.043, z, rampa));
  const listones = Array.from({ length: 18 }, () => pon(caja(.05, .03, .92), hierro, 0, .012, 0, rampa));
  const puntales = [0, 1, 2, 3].map(() => pon(new THREE.CylinderGeometry(.06, .075, 1, 8), madera, 0, 0, 0, gPla));
  const rodillos = [0, 1, 2].map(() => { const g = new THREE.Group(); gPla.add(g); g.userData.r = pon(unir([{ geo: new THREE.CylinderGeometry(.06, .06, .98, 16).rotateX(Math.PI / 2), color: 0x8c6038 }, { geo: new THREE.BoxGeometry(.1, .014, .99), color: 0x3c2412 }, { geo: new THREE.BoxGeometry(.014, .1, .99), color: 0x3c2412 }]), std(0xffffff, { vertexColors: true, roughness: .55 }), 0, 0, 0, g); return g; });
  const tiro = cuerda(escena);
  const arcoAng = pon(new THREE.BufferGeometry(), std(0xffe2a0, { emissive: 0xffc860, emissiveIntensity: .7 }), 0, 0, 0, gPla, false), eAng = etiqueta('#ffe7b0', .18); gPla.add(eAng);

  // ————————————————— Estado —————————————————
  const val = { maquina: 'palanca', masa: 100, F: 200, brazo: 2, poleas: 2, angulo: 20, roce: .2 };
  let sube = elevacion(), bajando = false, temblor = 0, ciclo = 0, corre = 0, visto = 0, dicho = false, golpeT = 0;
  const calc = () => calcular(val);
  const lado = () => Math.cbrt(val.masa / 1800) * 1.38;
  const polvoG = new THREE.BufferGeometry(); polvoG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
  const polvoM = new THREE.PointsMaterial({ color: 0xd9c49c, size: .09, transparent: true, opacity: 0, depthWrite: false, map: lienzo(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }) });
  const nubeP = new THREE.Points(polvoG, polvoM); nubeP.frustumCulled = false; escena.add(nubeP);
  const levantar = p => { const a = polvoG.attributes.position; for (let i = 0; i < 90; i++) { const q = R() * 6.28, r = lado() * (.5 + R() * .5); a.setXYZ(i, p.x + Math.cos(q) * r, .04 + R() * .08, p.z + Math.sin(q) * r); } a.needsUpdate = true; golpeT = 1; };

  // ——— Cámaras ———
  const camaras = { inicio: { pos: [0, 2, 6], mira: [0, 1, 0], fov: 42 }, cerca: { pos: [0, 1.5, 3], mira: [0, 1, 0], fov: 40 }, carga: { pos: [-2.5, 1.5, 3], mira: [-1.3, .5, 0], fov: 38 } };
  const poscarga = V(), posfuerza = V(), posapoyo = V();
  const fijar = (c, pos, mira, fov) => { c.pos = pos; c.mira = mira; c.fov = fov; };
  const encuadre = () => {
    const m = val.maquina, s = lado();
    if (m === 'palanca') {
      const x0 = FX - .8 - s / 2, x1 = FX + val.brazo, c = (x0 + x1) / 2, d = Math.max(5.5, (x1 - x0) * 1.12 + 1.8);
      fijar(camaras.inicio, [c - d * .08, 1.3 + d * .21, d], [c, 1, 0], 40); fijar(camaras.cerca, [FX + 1.1, 1.55, 2.7], [FX, .85, 0], 40); fijar(camaras.carga, [FX - 2.5, 1.35, 2.5], [FX - .8, .55, 0], 38);
    } else if (m === 'polea') { fijar(camaras.inicio, [1.5, 2.3, 6.5], [.15, 1.65, 0], 42); fijar(camaras.cerca, [1.1, 2.55, 4.1], [.05, 2.1, 0], 42); fijar(camaras.carga, [-2.3, 1.5, 3], [-.1, .9, 0], 40); }
    else {
      const t = val.angulo * Math.PI / 180, ancho = ALTURA.plano / Math.tan(t), x0 = XP - ancho - s, c = (x0 + XP + 1.6) / 2, d = Math.max(5.7, (XP + 1.6 - x0) * 1.04 + .8);
      fijar(camaras.inicio, [c - d * .1, 1.2 + d * .2, d], [c, .8, 0], 40); const px = XP - ancho / 2; fijar(camaras.cerca, [px - 1.1, 1.6, 2.8], [px + .2, .65, 0], 40); fijar(camaras.carga, [XP - ancho - 2, 1.4, 2.6], [XP - ancho - .1, .4, 0], 38);
    }
    const t = esc.toma; if (t === camaras.inicio || t === camaras.cerca || t === camaras.carga) esc.ir(t);
  };

  const manos = [V(), V()], base = V(), va = V(), vb = V(), vc = V(), vd = V(), peso_ = V();
  /** Coloca todo según la máquina, la fracción subida u y el ciclo de brazos. */
  const colocar = (t) => {
    const s = lado(), u = sube.u, m = val.maquina, sac = temblor > 0 && !esc.quieto ? Math.sin(t * 55) * .012 * Math.min(1, temblor) : 0, c = calc();
    const activo = sube.activa ? 1 : 0, lucha = temblor > 0 ? 1 : 0;
    gPal.visible = m === 'palanca'; gPol.visible = m === 'polea'; gPla.visible = m === 'plano'; tiro.visible = m === 'plano';
    bloque.scale.setScalar(s); bloque.rotation.set(0, 0, 0);
    for (const q of colgante) q.visible = m !== 'plano'; for (const q of zuncho) q.visible = true;
    if (m === 'palanca') {
      const a0 = Math.asin(ALTURA.palanca / 2 / BRAZO_CARGA), a = Math.asin((1 - 2 * u) * ALTURA.palanca / 2 / BRAZO_CARGA), ang = a + sac * .5, ca = Math.cos(ang), sa = Math.sin(ang), B = val.brazo;
      viga.rotation.z = ang; tabla.scale.x = B + BRAZO_CARGA + .28; tabla.position.x = (B - BRAZO_CARGA) / 2;
      zunchos[0].position.x = -BRAZO_CARGA - .08; zunchos[1].position.x = 0; zunchos[2].position.x = B + .08;
      marcas.forEach((q, i) => { const x = (i + 1) * .5; q.visible = x <= B + .01; q.position.x = x; });
      const ex = FX - BRAZO_CARGA * ca, ey = PY - BRAZO_CARGA * sa;
      const yb = Math.max(0, ALTURA.palanca * u + sac); bloque.position.set(ex + sac, yb + s / 2, 0);
      gancho.position.set(ex, ey - .1, 0);
      for (let i = 0; i < 4; i++) tender(colgante[i], va.set(ex, ey - .15, 0), vb.set(bloque.position.x + (i < 2 ? -.42 : .42) * s, yb + s + .005, (i % 2 ? .42 : -.42) * s));
      // ayudante: aprieta hacia abajo en el extremo del brazo
      const fx = FX + B * ca, fy = PY + B * sa;
      manos[0].set(fx - .19, fy + .11, -.02); manos[1].set(fx + .05, fy + .11, -.02);
      const cad = lim(fy * .62 - .05, .4, .9), inc = lim(.18 + (1.15 - fy) * .55 + (activo + lucha) * .1, .02, .95);
      obrero(base.set(fx - .06, 0, -.45), [0, 1], cad, inc, manos);
      posfuerza.set(fx - .05, fy, 0); posapoyo.set(FX, PY - .25, .3);
      cotaL.position.set(FX - .42, PY + .42, .2); cotaL.escribe(`${fmt(BRAZO_CARGA, 1)} m`); cotaB.position.set(FX + Math.max(.45, B * .46), PY + .4 + B * .06 * Math.sign(sa), .2); cotaB.escribe(`brazo ${fmt(B, 1)} m`);
      fFuerza.poner(va.set(fx + .06, fy + .1 + val.F * KN, .2), vb.set(0, -val.F, 0), KN);
      eFuerza.position.set(va.x + .12, va.y + .16, va.z);
    } else if (m === 'polea') {
      const n = val.poleas, dx = .17, r = dx / 2, x0 = -.1 - (n - 1) * dx / 2, X = i => x0 + i * dx, xt = X(n);
      const yb = ALTURA.polea * u + sac * .5, ylow = yb + s + .4;
      bloque.position.set(-.1 + sac, yb + s / 2, 0);
      for (const q of tramos) q.visible = false; for (const q of arcos) q.visible = false; for (const q of roldanas) q.visible = false;
      let nr = 0, na = 0;
      // cada tramo i sube i+1 veces más rápido que la carga: así giran las roldanas
      const recorrido = ALTURA.polea * u;
      for (let i = 0; i < n; i++) { const abajoAncla = i === 0 && (n % 2 === 1), arribaAncla = i === 0 && !abajoAncla; tender(tramos[i], va.set(X(i), ylow - (abajoAncla ? .1 : 0), 0), vb.set(X(i), YTOP + (arribaAncla ? .08 : 0), 0), recorrido * (i + 1) * (((n - 1 - i) % 2) ? 1 : -1)); tramos[i].visible = true; }
      // arcos: arriba entre el cabo y el tramo n-1, luego abajo y arriba alternados
      for (let i = n - 1, arriba = true; i >= 0; i--, arriba = !arriba) { const xa = X(i), xb = X(i + 1), y = arriba ? YTOP : ylow, a = arcos[na++], w = roldanas[nr++]; a.visible = w.visible = true; a.position.set((xa + xb) / 2, y, 0); a.scale.setScalar(r); a.rotation.z = arriba ? 0 : Math.PI; w.position.set((xa + xb) / 2, y, -.002); w.scale.setScalar(r * .93); w.userData.r.rotation.z = (arriba ? -1 : 1) * recorrido * (i + 1) / r; }
      const bajoX = []; for (let i = 0; i < nr; i++) if (roldanas[i].position.y === ylow) bajoX.push(roldanas[i].position.x);
      const anchoS = Math.max(.14, n * dx), cS = (X(0) + xt) / 2;
      armaS.scale.x = anchoS + .06; armaS.position.set(cS, YTOP, -.09); colgaS.scale.y = 3.47 - YTOP; colgaS.position.set(cS, (3.47 + YTOP) / 2, -.09);
      armaI.scale.x = Math.max(.12, (n - 1) * dx); armaI.position.set(-.1, ylow, -.09); garfio.position.set(-.1, ylow - .14, 0); garfio.rotation.z = -1;
      for (let i = 0; i < 4; i++) tender(colgante[i], va.set(-.1, ylow - .18, 0), vb.set(bloque.position.x + (i < 2 ? -.42 : .42) * s, yb + s + .005, (i % 2 ? .42 : -.42) * s));
      // cabo libre hasta las manos del ayudante
      const k = (ciclo % 1), k2 = ((ciclo + .5) % 1), mano = q => 1.55 - .5 * (q < .7 ? q / .7 : 1 - (q - .7) / .3);
      const h0 = mano(k), h1 = mano(k2) + .0;
      const px = xt + .16; tender(tramos[7], va.set(xt, YTOP, 0), vb.set(px, mez(h0, h1, .5) + .25, .02), -recorrido * n); tramos[7].visible = true;
      tender(colilla, vb, va.set(px + .02, .03, .2), -recorrido * n);
      manos[0].set(px + .02, activo ? h0 : 1.5 - lucha * .15, .02); manos[1].set(px + .01, activo ? h1 : 1.2 - lucha * .1, .03);
      obrero(base.set(px + .45, 0, .02), [-1, 0], .9 - lucha * .12 - activo * .04, .1 + lucha * .25 + activo * .12, manos);
      posfuerza.set(px, 1.35, 0); posapoyo.set(cS, YTOP + .1, .15);
      fFuerza.poner(va.set(px - .02, 2.15, .12), vb.set(0, -val.F, 0), KN); eFuerza.position.set(px + .42, 2.2, .12);
    } else {
      const th = val.angulo * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th), H = ALTURA.plano, Lr = H / st, x0 = XP - Lr * ct;
      rampa.rotation.z = th; for (const q of tablones) { q.scale.x = Lr; q.position.x = -Lr / 2; }
      listones.forEach((q, i) => { const x = .22 + i * .42; q.visible = x < Lr; q.position.x = -x; });
      puntales.forEach((q, i) => { const k = (i + 1) / 5, x = XP - Lr * ct * k, h = H * (1 - k) - .09 / ct; q.visible = h > .08; q.scale.y = Math.max(h, .01); q.position.set(x, h / 2, i % 2 ? .28 : -.28); });
      // el bloque recorre la rampa (distancia a lo largo de la pendiente) y llega a la plataforma
      const a = u * (Lr + s * .85), alto = s / 2 + .12, gir = th * (1 - suave(Lr - s * .2, Lr + s * .45, a));
      const px = (a < Lr ? x0 + a * ct : XP + a - Lr) + sac, py = a < Lr ? a * st : H;
      bloque.rotation.z = gir; bloque.position.set(px - Math.sin(gir) * alto, py + Math.cos(gir) * alto, 0);
      rodillos.forEach((g, i) => { const d = (i - 1) * s * .42; g.position.set(px + d * Math.cos(gir) - Math.sin(gir) * .06, py + d * Math.sin(gir) + Math.cos(gir) * .06, 0); g.userData.r.rotation.z = -a / .06; });
      // cabo que baja desde las manos, en la plataforma
      const k = ciclo % 1, tir = activo ? (k < .7 ? k / .7 : 1 - (k - .7) / .3) : 0, hx = Math.max(px + s / 2 + .35, XP + .75), hy = H + 1.02 - lucha * .15;
      manos[0].set(hx + .02 + tir * .16, hy, .09); manos[1].set(hx + .24 + tir * .16, hy - .03, .06);
      obrero(base.set(hx + .5, H, .04), [-1, 0], .84 - lucha * .1 - activo * .06, -.14 - activo * .1 - lucha * .2, manos);
      va.set(bloque.position.x + Math.cos(gir) * s / 2, bloque.position.y + Math.sin(gir) * s / 2, 0);
      const bordeY = H + .06; vc.set(XP, bordeY, .04);
      tender(tiro, va, manos[0], -a);
      for (const q of zuncho) q.visible = true;
      posfuerza.copy(va).lerp(manos[0], .5); posapoyo.set(XP - Lr * ct * .45, H * .55 + .05, .45);
      vd.set(ct, st, 0); fFuerza.poner(vc.copy(va).addScaledVector(vd, .05).setZ(.25), vb.copy(vd).multiplyScalar(val.F), KN); eFuerza.position.copy(vc).addScaledVector(vd, val.F * KN + .22); eFuerza.position.y += .12;
      eAng.position.set(x0 - .3, .17, .62); eAng.escribe(`${val.angulo}°`);
      if (arcoAng.userData.a !== val.angulo) { arcoAng.userData.a = val.angulo; arcoAng.geometry.dispose(); arcoAng.geometry = new THREE.TorusGeometry(.42, .012, 6, 32, th); }
      arcoAng.position.set(x0, .01, .5);
    }
    // zunchos de cuerda alrededor del bloque
    const q = bloque.quaternion; bloque.updateMatrix();
    const e = (x, y, z, o) => o.set(x, y, z).applyMatrix4(bloque.matrix);
    tender(zuncho[0], e(-.2, .515, .515, va), e(-.2, -.515, .515, vb)); tender(zuncho[1], e(.2, .515, .515, va), e(.2, -.515, .515, vb));
    eFuerza.escribe(`F = ${fmt(val.F, 0)} N`); eFuerza.visible = val.F > 0;
    const P = c.peso; peso_.copy(bloque.position); peso_.z += s / 2 + .06;
    fPeso.poner(peso_, vd.set(0, -P, 0), KN); ePeso.position.set(peso_.x - .1, Math.max(peso_.y - P * KN - .14, -.3), peso_.z); ePeso.escribe(`peso = ${fmt(P, 0)} N`);
    poscarga.copy(bloque.position); poscarga.y += s / 2;
  };

  const reiniciar = () => { sube = elevacion(); bajando = false; temblor = 0; };
  const aplicar = () => {
    const c = calc(); bajando = false;
    if (sube.subio) { avisar('El bloque ya está arriba. Toca «Bajar» para repetir.'); audio.efecto('clic'); return; }
    if (val.F < c.Fnec) { temblor = 1.6; sube.activa = false; audio.efecto('error'); avisar(`No sube: aplicas ${fmt(val.F, 0)} N y hacen falta ${fmt(c.Fnec, 1)} N.`); return; }
    temblor = 0; sube.activa = true; audio.efecto('compuerta', .5); audio.efecto('toque');
    if (!dicho) { dicho = true; avisar('Flecha azul: peso. Flecha roja: la fuerza que aplicas. Las dos están a la misma escala. A velocidad constante solo gastas la fuerza necesaria.', 7); }
  };

  const limpiar = () => { if (sube.u > 0 || sube.activa) audio.efecto('clic'); reiniciar(); };
  encuadre(); colocar(0);

  return {
    ambiente: 'canal', camaras, valores: val,
    get controles() {
      const m = val.maquina, c = [{ id: 'maquina', t: 'o', n: 'Máquina', op: Object.entries(NOMBRE) }, { id: 'masa', t: 'r', n: 'Masa del bloque', min: 20, max: 300, paso: 5, u: 'kg', d: 0 }, { id: 'F', t: 'r', n: 'Fuerza que puedes hacer', min: 0, max: 2000, paso: 10, u: 'N', d: 0 }];
      if (m === 'palanca') c.push({ id: 'brazo', t: 'r', n: 'Brazo de tu fuerza', min: .5, max: 4, paso: .1, u: 'm', d: 1 });
      if (m === 'polea') c.push({ id: 'poleas', t: 'r', n: 'Tramos de cuerda que sostienen', min: 1, max: 6, paso: 1, d: 0 });
      if (m === 'plano') c.push({ id: 'angulo', t: 'r', n: 'Ángulo de la rampa', min: 5, max: 60, paso: 1, u: '°', d: 0 });
      if (m !== 'palanca') c.push({ id: 'roce', t: 'r', n: 'Roce', min: 0, max: .5, paso: .05, d: 2 });
      c.push({ id: 'aplicar', t: 'b', n: 'Aplicar la fuerza', pri: true }, { id: 'bajar', t: 'b', n: 'Bajar' });
      return c;
    },
    poner(id, v) {
      if (id === 'aplicar') { aplicar(); return; }
      if (id === 'bajar') { if (sube.u > 0) { bajando = true; sube.activa = false; sube.subio = false; audio.efecto('compuerta', .4); } else audio.efecto('clic'); temblor = 0; return; }
      if (id === 'maquina') { if (!NOMBRE[v]) return; val.maquina = v; reiniciar(); audio.efecto('toque'); encuadre(); colocar(0); return true; }
      val[id] = +v;
      if (id === 'F') { if (sube.activa && val.F < calc().Fnec) { sube.activa = false; temblor = 1; } }
      else { limpiar(); encuadre(); }
      colocar(0);
    },
    estado() {
      const c = calc();
      return { ...val, Fnec: c.Fnec, VM: c.VM, h: c.h * sube.u, We: sube.We, Ws: sube.Ws, eficiencia: c.eficiencia, potencia: sube.potencia, subio: sube.subio };
    },
    lecturas() {
      const c = calc();
      return [['Fuerza necesaria', `${fmt(c.Fnec, 1)} N`], ['Ventaja mecánica', `${fmt(c.VM, 2)} ×`], ['Altura subida', `${fmt(c.h * sube.u, 2)} de ${fmt(c.h, 2)} m`], ['Trabajo que haces', `${fmt(sube.We, 0)} J · tu mano recorre ${fmt(c.d * sube.u, 2)} m`], ['Trabajo útil (m·g·h)', `${fmt(sube.Ws, 0)} J · rinde ${fmt(c.eficiencia * 100, 0)} %`], ['Potencia', `${fmt(sube.potencia, 0)} W`]];
    },
    puntos: [
      { id: 'carga', n: 'Bloque de piedra coral', p: () => [poscarga.x, poscarga.y + .08, poscarga.z], cam: 'carga' },
      { id: 'apoyo', n: 'Apoyo de la máquina', p: () => posapoyo.toArray(), cam: 'cerca' },
      { id: 'fuerza', n: 'Aquí haces la fuerza', p: () => posfuerza.toArray(), cam: 'cerca' }
    ],
    grafica: {
      titulo: 'Trabajo = fuerza × distancia (área)', leyenda: [['lo que haces', '#ff7a45'], ['lo útil: peso × altura', '#4aa3ff']],
      dibujar(g, w, h) {
        const c = calc(), X = 40, Yb = h - 20, ax = w - X - 8, ay = Yb - 14, dm = Math.max(c.d, c.h) * 1.06, fm = Math.max(c.peso, c.Fnec) * 1.12;
        const rect = (f, d, col, borde) => { g.fillStyle = col; g.fillRect(X, Yb - f / fm * ay, d / dm * ax, f / fm * ay); g.strokeStyle = borde; g.lineWidth = 2; g.strokeRect(X, Yb - f / fm * ay, d / dm * ax, f / fm * ay); };
        rect(c.peso, c.h, 'rgba(74,163,255,.35)', '#4aa3ff'); rect(c.Fnec, c.d, 'rgba(255,122,69,.3)', '#ff7a45');
        if (sube.u > 0) { g.fillStyle = 'rgba(255,190,120,.55)'; g.fillRect(X, Yb - c.Fnec / fm * ay, c.d * sube.u / dm * ax, c.Fnec / fm * ay); }
        g.strokeStyle = '#8b97a5'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, 6); g.lineTo(X, Yb); g.lineTo(w - 4, Yb); g.stroke();
        g.fillStyle = '#dfe7ef'; g.font = '600 11px Figtree, sans-serif'; g.textAlign = 'left'; g.fillText('N', 4, 12); g.fillText(fmt(c.Fnec, 0), 4, lim(Yb - c.Fnec / fm * ay + 4, 22, Yb - 2)); g.fillText(fmt(c.peso, 0), 4, lim(Yb - c.peso / fm * ay - 4, 22, Yb - 14));
        g.textAlign = 'right'; g.fillText(`${fmt(c.d, 2)} m`, lim(X + c.d / dm * ax, X + 40, w - 2), h - 5); g.textAlign = 'left'; g.fillText(`${fmt(c.h, 2)} m`, X + 2, h - 5);
      }
    },
    presionar() { return false; },
    tocar(ray) {
      const hit = ray.intersectObjects([bloque, gPal, gPol, gPla].filter(o => o.visible), true)[0];
      if (hit) return hit.object === bloque ? 'carga' : 'apoyo';
    },
    sobre(ray) { return ray.intersectObject(bloque).length > 0; },
    tick(dt, t) {
      tiempo.value = t; mot.userData.u.t.value = t;
      if (sube.activa) { const antes = sube.u; avanzar(sube, val, val.F, dt); const v = velocidadMano(val.F, calc().Fnec); ciclo += dt * v / .55; visto += dt; if (visto > .5) { visto = 0; audio.efecto('clic'); } if (sube.subio && antes < 1) { audio.efecto('logro'); levantar(bloque.position); avisar(`¡Arriba! Trabajo hecho: ${fmt(sube.We, 0)} J. Trabajo útil: ${fmt(sube.Ws, 0)} J.`); } }
      else if (bajando) { const antes = sube.u; sube.u = Math.max(0, sube.u - dt * .8); ciclo -= dt; if (!sube.u && antes > 0) { bajando = false; reiniciar(); audio.efecto('rebote'); levantar(bloque.position); } }
      temblor = Math.max(0, temblor - dt);
      golpeT = Math.max(0, golpeT - dt * .8); polvoM.opacity = golpeT * .7; if (golpeT > 0) { const a = polvoG.attributes.position; for (let i = 0; i < 90; i++) a.setY(i, a.getY(i) + dt * .12 * (1 + i % 3)); a.needsUpdate = true; }
      colocar(t);
      nao.position.y = -4.2 + Math.sin(t * .7) * .08; nao.rotation.z = Math.sin(t * .5) * .02;
      copas.forEach((g, i) => { g.rotation.z = Math.sin(t * .9 + i * 2) * .03; g.rotation.x = Math.sin(t * .7 + i) * .025; });
      for (const a of aves) { const f = t * .11 + a.i * .22; a.g.position.set(-14 + ((f * 9) % 34), 2.6 + Math.sin(f * 2 + a.i) * .5 + a.i * .35, -17 - a.i * 1.5); const al = Math.sin(t * 5 + a.i * 1.3) * .5 * suave(.2, .7, Math.sin(t * .8 + a.i)); for (const [w, s] of a.alas) w.rotation.x = -s * al; }
    }
  };
}
