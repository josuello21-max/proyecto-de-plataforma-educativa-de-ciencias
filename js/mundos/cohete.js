// Cohete escolar en una playa del Canal al amanecer: las tres leyes de Newton en un lanzamiento.
// El vuelo sale de js/modelos/cohete.js. El cohete se dibuja más grande de lo real y el tiempo se acelera en la subida libre y la bajada.
import { azar, fbm, detallar, instancias, colorear, matriz, lienzo, unir, lim, mez, suave, fmt, flecha, rotulo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { torno } from '../motor/laboratorio.js';
import * as C from '../modelos/cohete.js';

const BASE = .44, NOMBRE = { tierra: 'Tierra', luna: 'Luna', marte: 'Marte' };
const alturaVista = h => h <= 1500 ? h : 1500 * (1 + Math.log(h / 1500)); // lo muy alto se comprime al dibujar
const AMB = {
  tierra: { cenit: 0x2b5590, horizonte: 0xf6b978, colSol: 0xffb070, nubes: .75, estrellas: 0, niebla: 0xd8a27e, densidad: .0016, suelo: 0xffffff, sol: 0xffc48a, fuerza: 3.4, hemiA: 0x9fb8e0, hemiB: 0x9a6a48, monte: 0x35503f },
  luna: { cenit: 0x000103, horizonte: 0x05070d, colSol: 0x888888, nubes: 0, estrellas: 1, niebla: 0x000000, densidad: 0, suelo: 0xffffff, sol: 0xfff6ea, fuerza: 3.6, hemiA: 0x445066, hemiB: 0x303030, monte: 0x6a6a6e },
  marte: { cenit: 0x8a6a5a, horizonte: 0xd9a678, colSol: 0xd6e6ff, nubes: .15, estrellas: 0, niebla: 0xc8906a, densidad: .0022, suelo: 0xffffff, sol: 0xffe0bc, fuerza: 3, hemiA: 0xd8a888, hemiB: 0x70402a, monte: 0x8a4a30 }
};

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { masa: 2, empuje: 50, combustible: .5, planeta: 'tierra', aire: true };
  const SOL = V(-.52, .2, -.83).normalize(), SOLL = V(-.75, .42, .45).normalize();
  esc.camara.far = 12000; esc.camara.near = .15; esc.bloom.strength = .42; esc.bloom.threshold = 1.05; esc.bloom.radius = .7; esc.dof.uniforms.uAp.value = .16;
  esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uVin.value = .5; esc.lims = { phMax: 1.62, dMax: 40 };
  escena.fog = new THREE.FogExp2(AMB.tierra.niebla, .0016);
  escena.environment = esc.entorno({ arriba: 0x6f90c4, abajo: 0x8a5a3c, luces: [[-18, 6, -20, 14, 5, 0xffa860, 9], [-14, 9, 10, 8, 8, 0xffd9b0, 4], [16, 8, 6, 5, 9, 0xbcd4ff, 2]], fuerza: .9 }); escena.environmentIntensity = .8;
  const domo = cielo({ cenit: AMB.tierra.cenit, horizonte: AMB.tierra.horizonte, sol: SOL.toArray(), colSol: 0xffb070, nubes: .75, radio: 5000 }); escena.add(domo);
  const L = new THREE.DirectionalLight(0xffc48a, 3.4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 60 }); L.shadow.bias = -.0004; L.shadow.normalBias = .025;
  const hemi = new THREE.HemisphereLight(0x9fb8e0, 0x9a6a48, 1); escena.add(L, L.target, hemi);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (padre = escena, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tiempo = { value: 0 }, uPlan = { value: 0 };

  // ——— Suelo: arena y hierba en la Tierra, regolito con cráteres en la Luna, polvo rojo en Marte ———
  const sueloM = std(0xffffff, { roughness: .96 });
  sueloM.onBeforeCompile = s => {
    s.uniforms.uPlan = uPlan;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uPlan;\n${GLSL_RUIDO}
      float crater(vec2 p){vec2 i=floor(p),f=fract(p);float h=h31(vec3(i,2.)),r=.1+.3*h31(vec3(i,5.));vec2 c=vec2(.5)+(vec2(h31(vec3(i,7.)),h31(vec3(i,9.)))-.5)*(1.-2.*r);float d=length(f-c)/r;return h<.45?0.:(smoothstep(1.35,1.,d)*smoothstep(.75,1.,d))-.7*smoothstep(1.,.2,d);}
      float relSuelo(vec2 p){float g=fbm(vec3(p*1.7,0.))*.06+vnoise(vec3(p*14.,1.))*.012;if(uPlan>.5&&uPlan<1.5)g+=crater(p*.22)*.35+crater(p*.9)*.07;return g;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vW.xz;float n=fbm(vec3(p*.09,3.)),f=fbm(vec3(p*1.3,1.)),g=vnoise(vec3(p*28.,0.));vec3 c;
      if(uPlan<.5){float pl=length(p);vec3 arena=mix(vec3(.42,.27,.135),vec3(.62,.43,.24),f)*(.82+.36*g);vec3 hierba=mix(vec3(.035,.1,.022),vec3(.14,.2,.045),f)*(.7+.6*g);
        float veg=smoothstep(.43,.58,n+ (f-.5)*.35)*smoothstep(7.,16.,pl);c=mix(arena,hierba,veg);
        float lejos=smoothstep(45.,130.,pl),bq=fbm(vec3(p*.014,9.));c=mix(c,mix(vec3(.022,.07,.022),vec3(.11,.17,.04),smoothstep(.4,.6,fbm(vec3(p*.05,4.))))*(.75+.5*f),lejos*smoothstep(.36,.5,bq));
        float orilla=-27.+fbm(vec3(p.x*.05,2.,0.))*14.-7.;c=mix(c,arena*.55,smoothstep(orilla+5.,orilla,p.y));}
      else if(uPlan<1.5){c=vec3(.23,.23,.235)*(.7+.6*f)*(.85+.3*g);c*=1.+crater(p*.22)*.55+crater(p*.9)*.35+crater(p*.03+7.)*.6+crater(p*.008+3.)*.5;}
      else{c=mix(vec3(.27,.085,.035),vec3(.5,.2,.085),f)*(.75+.5*g);c=mix(c,vec3(.16,.06,.04),smoothstep(.55,.7,n));}
      float pisada=smoothstep(3.6,1.8,length(p));c*=1.-.35*pisada*vnoise(vec3(p*5.,4.));diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.06,h=relSuelo(q),k=1./(1.+length(vViewPosition)*.02);vec3 nn=normalize(vec3((h-relSuelo(q+vec2(e,0.)))*k/e,1.,(h-relSuelo(q+vec2(0.,e)))*k/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`);
  };
  sueloM.customProgramCacheKey = () => 'suelo-cohete';
  pon(new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), sueloM, 0, 0, 0, escena, false);

  const tierraSolo = grupo();
  // ——— Mar y bahía ———
  const marM = std(0x14495c, { roughness: .22, metalness: .35, envMapIntensity: 1.3 });
  marM.onBeforeCompile = s => { s.uniforms.t = tiempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*.28+vec2(t*.2,t*.12),t*.15))+.5*vnoise(vec3(p*.95-vec2(t*.3,t*.1),t*.3))+.2*vnoise(vec3(p*3.+vec2(0.,t*.6),t*.5));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat borde=-27.+fbm(vec3(vW.x*.05,2.,0.))*14.-7.;if(vW.z>borde)discard;float esp=smoothstep(2.6,0.,borde-vW.z)*smoothstep(.4,.7,vnoise(vec3(vW.x*1.5,vW.z*2.+t*1.3,t*.4)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.86,.76),esp);`)
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.22,h=ola(q),a=.55/(1.+length(vViewPosition)*.012);vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`); };
  marM.customProgramCacheKey = () => 'mar-cohete';
  pon(new THREE.PlaneGeometry(14000, 5000).rotateX(-Math.PI / 2), marM, 0, .12, -2518, tierraSolo, false);

  // ——— Montes lejanos (cambian de color en cada mundo) ———
  const monteM = detallar(std(0x35503f, { roughness: 1 }), { escala: .06, color2: 0x2b2d2c, contraste: 1.5, relieve: 2 });
  const sierra = (z, x0, x1, alto, sem) => { const g = new THREE.PlaneGeometry(x1 - x0, 1, 180, 16).translate((x0 + x1) / 2, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = p.getY(i) * 2, borde = suave(x0, x0 + 80, x) * suave(x1, x1 - 80, x), h = Math.max(.01, (.5 + fbm(x * .011 + sem, sem, 0, 5) * 1.6)) * alto * borde; p.setXYZ(i, x, -.5 + h * Math.sin(k * Math.PI / 2), z + (1 - k) * 40 + fbm(x * .04, k * 5, sem) * 14 * Math.min(k, 2 - k)); } g.computeVertexNormals(); return pon(g, monteM, 0, 0, 0, escena, false); };
  sierra(-420, -720, 80, 46, 2); sierra(-520, -100, 800, 60, 9);

  // ——— Palmeras, matas y un barco en el Canal ———
  const frondaGeo = (() => { const pos = [], idx = []; const N = 26; for (let i = 0; i <= N; i++) { const u = i / N, x = u * 2.4, y = Math.sin(u * 2.2) * .55 - u * u * .75, w = Math.sin(Math.min(1, u * 1.15 + .05) * Math.PI) * .5 * (i % 2 ? 1 : .4); pos.push(x, y, 0, x + .22, y - w * .4, w, x + .22, y - w * .4, -w); } for (let i = 0; i < N; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const hojaP = std(0x3c6b24, { side: THREE.DoubleSide, roughness: .6 }), tronco = detallar(std(0x8a7358), { escala: 2, estirar: [1, 6, 1], color2: 0x453628, contraste: 1.6, relieve: .06 }), copas = [];
  const palma = (x, z, alto, caida) => { const c = new THREE.CatmullRomCurve3([V(x, 0, z), V(x + caida * .25, alto * .5, z), V(x + caida, alto, z)]); pon(new THREE.TubeGeometry(c, 20, .16, 8), tronco, 0, 0, 0, tierraSolo); const g = grupo(tierraSolo); g.position.copy(c.getPoint(1)); for (let i = 0; i < 11; i++) { const f = pon(frondaGeo, hojaP, 0, 0, 0, g); f.rotation.set((R() - .5) * .3, i / 11 * 6.28 + R() * .3, (i % 3) * .28 - .1); f.scale.setScalar(.8 + R() * .35); } for (let i = 0; i < 4; i++) pon(new THREE.SphereGeometry(.13, 8, 6), std(0x5f4a1a), Math.cos(i * 1.7) * .16, -.18, Math.sin(i * 1.7) * .16, g); copas.push(g); };
  palma(-8.6, -7, 5.6, -1.1); palma(-11, -4, 4.4, -.6); palma(9.6, -11, 6, 1.4); palma(12.6, -8, 4.6, 1); palma(-17, -18, 6.5, 1); palma(20, -20, 6, -1.3); palma(-26, -6, 5, .8); palma(28, -4, 5.5, -.9);
  const brizna = new THREE.BufferGeometry(); brizna.setAttribute('position', new THREE.Float32BufferAttribute([-.018, 0, 0, .018, 0, 0, 0, .34, .08], 3)); brizna.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, .3, 0, 1, .3, 0, 1, .3], 3));
  const matas = instancias(brizna, std(0xffffff, { side: THREE.DoubleSide, roughness: .8 }), 4200, (i, m) => { const c = i / 21 | 0, a = azar(c + 9), ang = a() * 6.283, r = 5.2 + a() ** 1.4 * 24, x = Math.cos(ang) * r, z = Math.sin(ang) * r; if (z < -22) return false; return matriz(x + (R() - .5) * .45, 0, z + (R() - .5) * .45, (R() - .5) * .9, R() * 6.3, (R() - .5) * .9, .6 + R() * .8); }, { sombra: false });
  colorear(matas, (i, c) => c.setHSL(.17 + R() * .1, .45, .18 + R() * .2)); tierraSolo.add(matas);
  const barco = grupo(tierraSolo, 62, 0, -170);
  pon(caja(34, 3.2, 6), std(0x2a2e38), 0, 1.4, 0, barco, false); pon(caja(34.2, .9, 6.2), std(0x8a2c22), 0, .4, 0, barco, false); pon(caja(4, 7, 5), std(0xd8d2c6), 13, 6, 0, barco, false); pon(caja(1.4, 2, 1.4), std(0xb8462c), 13.6, 10.4, 0, barco, false);
  { const cols = [0xb04a2e, 0x2e5c86, 0xc89a36, 0x3a6e52, 0x8a8f96]; const cont = instancias(caja(3, 1.5, 5.4), std(0xffffff), 20, (i, m) => matriz(-14 + (i % 8) * 3.2, 3.8 + (i / 8 | 0) * 1.55 * (i < 20 ? 1 : 0), 0), { sombra: false }); colorear(cont, (i, c) => c.set(cols[i * 7 % 5])); barco.add(cont); }

  // ——— Rocas sueltas (en los tres mundos) ———
  const rocaG = new THREE.IcosahedronGeometry(1, 2); { const p = rocaG.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 1.7, v.y * 1.7, v.z * 1.7, 3) * .7); p.setXYZ(i, v.x, v.y, v.z); } rocaG.computeVertexNormals(); }
  const rocas = instancias(rocaG, detallar(std(0xffffff, { roughness: .95, flatShading: true }), { escala: 3, relieve: .04 }), 150, (i, m) => { const a = R() * 6.283, r = 3.4 + R() ** 1.5 * 34, e = .03 + R() ** 3 * .45; return matriz(Math.cos(a) * r, e * .25, Math.sin(a) * r, R() * 3, R() * 3, R() * 3, e, e * .65, e); }); escena.add(rocas);

  // ——— Plataforma de lanzamiento ———
  const concreto = detallar(std(0x9b958a, { roughness: .9 }), { escala: 2.4, relieve: .03, color2: 0x6e6a62, contraste: 1.3, extra: 'float q=smoothstep(1.1,.2,length(vObj.xz));diffuseColor.rgb*=1.-.75*q*(.5+fbm(vObj*6.));' });
  pon(new THREE.CylinderGeometry(1.75, 1.9, .22, 8), concreto, 0, .11, 0);
  const rayas = lienzo(1024, 64, (g, w, h) => { g.fillStyle = '#e9b21c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1a16'; for (let x = -64; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); } });
  pon(new THREE.CylinderGeometry(1.765, 1.815, .09, 8, 1, true), std(0xffffff, { map: rayas, roughness: .7 }), 0, .165, 0);
  const acero = std(0x8b9097, { metalness: .85, roughness: .38 }), pintura = std(0xc8402a, { metalness: .3, roughness: .5 }), blanco = std(0xe8e4da, { roughness: .55 });
  for (const [x, z] of [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]]) pon(new THREE.CylinderGeometry(.028, .034, .22, 10), acero, x, .33, z);
  pon(new THREE.TorusGeometry(.33, .025, 8, 32).rotateX(Math.PI / 2), acero, 0, .42, 0);
  { // torre de celosía pintada en franjas
    const tramo = (k) => { const l = [], y = .22 + k * .6, e = .3, barra = (a, b, r) => { const d = V(...b).sub(V(...a)), m = new THREE.Matrix4().compose(V(...a).addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1)); l.push({ geo: new THREE.CylinderGeometry(r, r, d.length(), 6), m }); };
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) barra([sx * e, y, sz * e], [sx * e, y + .6, sz * e], .032);
      const q = [[-e, -e], [e, -e], [e, e], [-e, e]];
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; barra([a[0], y + .6, a[1]], [b[0], y + .6, b[1]], .018); barra(k % 2 ? [a[0], y, a[1]] : [b[0], y, b[1]], k % 2 ? [b[0], y + .6, b[1]] : [a[0], y + .6, a[1]], .014); }
      return unir(l); };
    for (let k = 0; k < 6; k++) pon(tramo(k), k % 2 ? blanco : pintura, -1.12, 0, -.18);
    pon(caja(.9, .07, .9), acero, -1.12, 3.86, -.18); pon(new THREE.CylinderGeometry(.012, .012, 1.1, 6), acero, -1.12, 4.45, -.18);
  }
  const baliza = pon(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .5, .2) }), -1.12, 5.02, -.18, escena, false);
  const brazos = [.95, 1.9].map(y => { const g = grupo(escena, -.84, y, -.12); pon(caja(.62, .05, .07), acero, .31, 0, 0, g); pon(new THREE.TorusGeometry(.19, .022, 8, 24, Math.PI * 1.2).rotateX(Math.PI / 2).rotateY(Math.PI * .6), pintura, .84, 0, .12, g); return g; });
  // cono de seguridad, cuerda y letrero
  const postes = instancias(new THREE.CylinderGeometry(.035, .045, .7, 8).translate(0, .35, 0), pintura, 16, i => { const a = i / 16 * 6.283 + .2; return matriz(Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4); }); escena.add(postes);
  { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.283 + .2, k = (i % 10) / 10; pts.push(V(Math.cos(a) * 4.4, .64 - Math.sin(k * Math.PI) * .13, Math.sin(a) * 4.4)); } pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, .011, 5), std(0xe6dcc0), 0, 0, 0, escena, false); }
  const letrero = lienzo(512, 300, (g, w, h) => { g.fillStyle = '#5b3b20'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(0,0,0,${.05 + (y * 7 % 13) / 90})`; g.fillRect(0, y, w, 2); } g.fillStyle = '#f4e6c4'; g.textAlign = 'center'; g.font = '800 76px Figtree,sans-serif'; g.fillText('ISTMO', w / 2, 92); g.font = '700 46px Figtree,sans-serif'; g.fillText('ZONA DE LANZAMIENTO', w / 2, 170, w - 30); g.fillStyle = '#ffc94a'; g.fillText('Espera detrás de la cuerda', w / 2, 244, w - 30); });
  { const g = grupo(escena, -3.15, 0, 2.05); g.rotation.y = .45; for (const x of [-.4, .4]) pon(caja(.07, .8, .07), tronco, x, .4, -.04, g); pon(caja(1.15, .68, .06), std(0xffffff, { map: letrero }), 0, .78, 0, g); }

  // ——— Estación de datos: pantalla con las gráficas en vivo ———
  const panta = lienzo(768, 512, () => { });
  const est = grupo(escena, 2.75, 0, .35); est.rotation.y = -.42;
  for (const [x, z, rz, rx] of [[-.45, .1, -.18, .12], [.45, .1, .18, .12], [0, -.35, 0, -.28]]) { const p = pon(new THREE.CylinderGeometry(.03, .04, 1.15, 8), acero, x, .55, z, est); p.rotation.set(-rx, 0, -rz * -1); }
  pon(caja(1.64, 1.12, .12), std(0x222831, { metalness: .5, roughness: .4 }), 0, 1.5, 0, est);
  pon(new THREE.PlaneGeometry(1.52, 1.013), new THREE.MeshBasicMaterial({ map: panta, color: new THREE.Color(.82, .82, .82) }), 0, 1.5, .064, est, false);

  // ——— La Tierra vista desde la Luna ———
  const globoT = lienzo(512, 256, (g, w, h) => { g.fillStyle = '#1e5aa8'; g.fillRect(0, 0, w, h); const a = azar(4); for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#3f7a3c' : '#a8905a'; g.beginPath(); g.ellipse(a() * w, 40 + a() * (h - 80), 6 + a() * 34, 5 + a() * 18, a() * 3, 0, 7); g.fill(); } for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(a() * w, a() * h, 8 + a() * 40, 2 + a() * 7, 0, 0, 7); g.fill(); } g.fillStyle = '#eef6fa'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); });
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.MeshStandardMaterial({ map: globoT, roughness: .8, fog: false })); escena.add(tierra); tierra.visible = false;

  // ——— Cohete de aluminio ———
  const cohete = grupo(escena, 0, BASE, 0), cuerpo = grupo(cohete);
  const alu = detallar(std(0xd9dde2, { metalness: .92, roughness: .3, envMapIntensity: 1.25 }), { escala: 3, estirar: [12, .4, 12], color2: 0xc2c7ce, contraste: .8 });
  const rojo = new THREE.MeshPhysicalMaterial({ color: 0xc62a1c, roughness: .3, metalness: .25, clearcoat: 1, clearcoatRoughness: .15 }), oscuro = std(0x2b2d31, { metalness: .8, roughness: .35 });
  pon(new THREE.CylinderGeometry(.16, .16, 1.32, 48), alu, 0, .86, 0, cuerpo);
  for (const y of [.21, .62, 1.1, 1.51]) pon(new THREE.TorusGeometry(.161, .0045, 6, 48).rotateX(Math.PI / 2), oscuro, 0, y, 0, cuerpo);
  const remaches = instancias(new THREE.SphereGeometry(.0065, 6, 4), acero, 96, i => { const a = (i % 24) / 24 * 6.283, y = [.24, .59, 1.13, 1.48][i / 24 | 0]; return matriz(Math.cos(a) * .161, y, Math.sin(a) * .161); }, { sombra: false }); cuerpo.add(remaches);
  pon(new THREE.CylinderGeometry(.163, .163, .2, 48, 1, true), rojo, 0, 1.38, 0, cuerpo);
  const deca = lienzo(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.save(); g.translate(w * .5, h / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#10234a'; g.font = '900 104px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ISTMO-1', 0, 0); g.restore(); const bx = w * .5 - 190; g.fillStyle = '#fff'; g.fillRect(bx, h / 2 - 60, 90, 120); g.fillStyle = '#d21034'; g.fillRect(bx + 45, h / 2 - 60, 45, 60); g.fillStyle = '#005aa7'; g.fillRect(bx, h / 2, 45, 60); });
  pon(new THREE.CylinderGeometry(.1615, .1615, .78, 48, 1, true, -Math.PI, Math.PI * 2), new THREE.MeshStandardMaterial({ map: deca, transparent: true, roughness: .4 }), 0, .83, 0, cuerpo, false);
  const ojiva = []; for (let i = 0; i <= 20; i++) { const u = i / 20; ojiva.push([.16 * Math.pow(1 - u * u, .72) + (i === 20 ? 0 : .004), u * .58]); }
  const nariz = grupo(cohete, 0, 1.52, 0); pon(torno(ojiva, 48), rojo, 0, 0, 0, nariz); pon(new THREE.SphereGeometry(.022, 12, 8), acero, 0, .575, 0, nariz);
  const aleta = new THREE.Shape(); aleta.moveTo(0, 0); aleta.lineTo(0, .52); aleta.bezierCurveTo(.1, .42, .26, .18, .3, .04); aleta.lineTo(.3, -.14); aleta.lineTo(.2, -.14); aleta.lineTo(0, 0);
  const aletaG = new THREE.ExtrudeGeometry(aleta, { depth: .016, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 2 }).translate(.155, .14, -.008);
  for (let i = 0; i < 4; i++) pon(aletaG, rojo, 0, 0, 0, cuerpo).rotation.y = i * Math.PI / 2 + .62;
  pon(torno([[.07, .2], [.06, .14], [.075, .08], [.11, 0], [.098, 0], [.06, .09], [.045, .17]], 36), std(0x55504c, { metalness: .9, roughness: .34, side: THREE.DoubleSide }), 0, 0, 0, cuerpo);
  const brasa = pon(new THREE.CircleGeometry(.06, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4, 1) }), 0, .1, 0, cuerpo, false); brasa.visible = false;

  // ——— Llama ———
  const uF = { t: tiempo, k: { value: 0 } };
  const llamaM = (c1, c2, op) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...uF, a: { value: new THREE.Color(...c1) }, b: { value: new THREE.Color(...c2) }, op: { value: op } },
    vertexShader: `uniform float t,k;varying vec2 u;varying vec3 n,w;${GLSL_RUIDO}void main(){u=uv;vec3 p=position;float d=clamp(-p.y,0.,1.);p.xz*=1.+(vnoise(vec3(p.y*9.+t*38.,p.x*20.,p.z*20.))-.5)*.9*d;p.x+=(vnoise(vec3(t*17.,p.y*3.,0.))-.5)*.06*d;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform float t,op,k;uniform vec3 a,b;varying vec2 u;varying vec3 n,w;${GLSL_RUIDO}void main(){float d=1.-u.y;float r=vnoise(vec3(u.x*18.,u.y*7.+t*26.,t*3.));float f=pow(abs(dot(normalize(n),normalize(w))),1.6);float al=f*(1.-smoothstep(.35,1.,d+(r-.5)*.5))*op*k;gl_FragColor=vec4(mix(a,b,smoothstep(0.,.75,d))*al,al);}` });
  const llama = grupo(cohete, 0, .04, 0);
  const cono = (r, l) => new THREE.CylinderGeometry(r, r * .15, l, 32, 24, true).translate(0, -l / 2, 0);
  llama.add(new THREE.Mesh(cono(.12, .85), llamaM([7, 6, 4.5], [5, 1.8, .3], 1)), new THREE.Mesh(cono(.24, 1.8), llamaM([3.4, 1.5, .35], [1.2, .18, .02], .8)));
  llama.children.forEach(o => o.frustumCulled = false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: new THREE.Color(1.8, .8, .25), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = -.15; llama.add(halo);
  const luz = new THREE.PointLight(0xff9a40, 0, 16, 1.6); escena.add(luz); llama.visible = false;

  // ——— Humo volumétrico (cuadros orientados a la cámara con ruido y luz del sol) ———
  const NH = 1500, hg = new THREE.InstancedBufferGeometry(); hg.index = new THREE.PlaneGeometry(2, 2).index; const pl = new THREE.PlaneGeometry(2, 2); hg.setAttribute('position', pl.attributes.position); hg.setAttribute('uv', pl.attributes.uv); hg.instanceCount = NH;
  const aP = new Float32Array(NH * 3), aD = new Float32Array(NH * 4);
  hg.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 3).setUsage(THREE.DynamicDrawUsage)); hg.setAttribute('aD', new THREE.InstancedBufferAttribute(aD, 4).setUsage(THREE.DynamicDrawUsage));
  const uH = { luz: { value: new THREE.Color(1.3, 1.08, .95) }, sombra: { value: new THREE.Color(.27, .25, .34) } };
  const humo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uH,
    vertexShader: 'attribute vec3 aP;attribute vec4 aD;varying vec2 u;varying vec4 d;void main(){u=position.xy;d=aD;float c=cos(aD.z),s=sin(aD.z);vec4 q=modelViewMatrix*vec4(aP,1.);q.xy+=mat2(c,s,-s,c)*position.xy*aD.x;q.z+=aD.x*.25;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform vec3 luz,sombra;varying vec2 u;varying vec4 d;${GLSL_RUIDO}void main(){float r=length(u);if(r>1.||d.y<.002)discard;float n=fbm(vec3(u*2.4+d.w*13.,d.w*5.));float a=d.y*smoothstep(1.,.25,r+(n-.47)*1.5);vec3 no=normalize(vec3(u,sqrt(max(0.,1.-r*r))));float l=clamp(dot(no,vec3(-.62,.55,.55))*.75+.3+(n-.5)*1.4,0.,1.);gl_FragColor=vec4(mix(sombra,luz,l),a);}` }));
  humo.frustumCulled = false; humo.renderOrder = 3; escena.add(humo);
  const part = Array.from({ length: NH }, () => ({ vida: 0, dura: 1, p: V(), v: V(), r0: .1, r1: 1, a: .8, rot: 0, sem: 0 })); let sig = 0;
  function emitir(x, y, z, vx, vy, vz, r0, r1, dura, a) { const q = part[sig]; sig = (sig + 1) % NH; if (val.planeta === 'luna') { a *= .55; dura *= .5; } /* sin aire no se forman nubes duraderas */ q.vida = 1e-4; q.dura = dura; q.p.set(x, y, z); q.v.set(vx, vy, vz); q.r0 = r0; q.r1 = r1; q.a = a; q.rot = Math.random() * 6.3; q.sem = Math.random(); }
  const limpiarHumo = () => { part.forEach(q => q.vida = 0); aD.fill(0); hg.attributes.aD.needsUpdate = true; };
  function moverHumo(dt) {
    part.forEach((q, i) => {
      if (!q.vida) { aD[i * 4 + 1] = 0; return; }
      q.vida += dt; const k = q.vida / q.dura; if (k >= 1) { q.vida = 0; aD[i * 4 + 1] = 0; return; }
      const f = Math.exp(-dt * 1.7); q.v.multiplyScalar(f); if (val.planeta === 'luna') q.v.y -= 1.62 * dt; else q.v.y += .14 * dt; q.p.addScaledVector(q.v, dt); if (val.planeta !== 'luna') q.p.x += .22 * dt * k;
      const rad = q.r0 + (q.r1 - q.r0) * Math.sqrt(k); if (q.p.y < rad * .35) { q.p.y = rad * .35; if (q.v.y < 0) q.v.y *= -.2; }
      aP[i * 3] = q.p.x; aP[i * 3 + 1] = q.p.y; aP[i * 3 + 2] = q.p.z; aD[i * 4] = rad; aD[i * 4 + 1] = q.a * suave(0, .05, q.vida) * (1 - k) ** 1.2; aD[i * 4 + 2] = q.rot + k * (q.sem - .5) * 2; aD[i * 4 + 3] = q.sem;
    });
    hg.attributes.aP.needsUpdate = hg.attributes.aD.needsUpdate = true;
  }

  // ——— Paracaídas ———
  const para = grupo(); para.visible = false;
  const capa = new THREE.SphereGeometry(.85, 48, 14, 0, Math.PI * 2, 0, 1.18).toNonIndexed(); { const p = capa.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, g = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 6)); c.set(g % 2 ? 0xe8381f : 0xf4f0e6); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3); } for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), pli = 1 + Math.abs(Math.sin(a * 6)) * .07 * Math.hypot(x, z) / .8; p.setXYZ(i, x * pli, y * .72, z * pli); } capa.setAttribute('color', new THREE.BufferAttribute(col, 3)); capa.computeVertexNormals(); }
  const velamen = grupo(para, 0, 1.25, 0); let cuerdasP; pon(capa, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .65, emissive: 0x2a0a04 }), 0, -.35, 0, velamen);
  { const pts = []; const borde = .85 * Math.sin(1.18), y = .85 * Math.cos(1.18) * .72 - .35; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pts.push(Math.cos(a) * borde, 1.25 + y, Math.sin(a) * borde, 0, 0, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); para.add(cuerdasP = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xf2ead8 }))); }

  // ——— Flechas de fuerza ———
  const vector = color => { const f = flecha(color, .022); f.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; o.renderOrder = 11; } }); escena.add(f); return f; };
  const fE = vector(0xff6a2a), fP = vector(0x3a9bff), fR = vector(0xe8e8e8);
  const etiqueta = color => { const t = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.renderOrder = 12; escena.add(s); let antes = ''; s.escribe = txt => { if (txt === antes) return; antes = txt; const { g } = t.userData; g.clearRect(0, 0, 512, 112); g.font = '800 60px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width + 50; g.fillStyle = 'rgba(12,16,30,.82)'; g.beginPath(); g.roundRect(256 - w / 2, 10, w, 92, 46); g.fill(); g.fillStyle = color; g.fillText(txt, 256, 60); t.needsUpdate = true; }; return s; };
  const eE = etiqueta('#ffb080'), eP = etiqueta('#9fd0ff');
  const mot = polvo(220, [14, 5, 10], 0xffd9a8, .016, .35); escena.add(mot);

  // ————————————————— Estado y vuelo —————————————————
  let sim = null, t = 0, idx = 0, volando = false, lanzado = false, lanzamientos = 0, cam = 'inicio', siga = 0, real = 0, sono = 0, avisado = false, dijoApogeo = false, emis = 0, hmaxF = 0, vmaxF = 0, apogeoF = false, ultPint = 0, rastro = null, estrellado = false, tFin = 0;
  const ahora = { t: 0, h: 0, v: 0, a: 0, fuel: val.combustible, chute: 0, empuje: false };
  const quieto = () => Object.assign(ahora, { t: 0, h: 0, v: 0, a: 0, fuel: val.combustible, chute: 0, empuje: false });

  function ambiente() {
    const a = AMB[val.planeta], u = domo.material.uniforms; u.b.value.set(a.horizonte); u.cs.value.set(a.colSol); u.n.value = a.nubes;
    escena.fog.color.set(a.niebla); L.color.set(a.sol); L.intensity = a.fuerza; hemi.color.set(a.hemiA); hemi.groundColor.set(a.hemiB); monteM.color.set(a.monte);
    uPlan.value = val.planeta === 'tierra' ? 0 : val.planeta === 'luna' ? 1 : 2; tierraSolo.visible = val.planeta === 'tierra'; tierra.visible = val.planeta === 'luna';
    colorear(rocas, (i, c) => c.set(val.planeta === 'tierra' ? 0x8c7a66 : val.planeta === 'luna' ? 0x8c8c90 : 0x9a4a2c).multiplyScalar(.6 + (i % 7) / 12));
    uH.luz.value.setRGB(...(val.planeta === 'luna' ? [.85, .85, .88] : val.planeta === 'marte' ? [1.05, .68, .5] : [1.3, 1.08, .95])); uH.sombra.value.setRGB(...(val.planeta === 'marte' ? [.25, .12, .09] : [.22, .2, .3]));
    escena.environmentIntensity = val.planeta === 'luna' ? .55 : .8;
  }

  function reiniciar() { sim = null; volando = false; lanzado = false; t = 0; real = 0; idx = 0; hmaxF = vmaxF = 0; apogeoF = false; dijoApogeo = false; estrellado = false; rastro = null; quieto(); limpiarHumo(); para.visible = false; nariz.position.set(0, 1.52, 0); nariz.rotation.set(0, 0, 0); cohete.position.set(0, BASE, 0); cohete.rotation.set(0, 0, 0); pintar(); }

  function lanzar() {
    reiniciar(); sim = C.simular(val); lanzado = true; volando = true; lanzamientos++; audio.efecto('explosion', .8); audio.efecto('clic');
    for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283 + Math.random() * .3, v = 2 + Math.random() * 3.4; emitir(Math.cos(a) * .25, .3 + Math.random() * .2, Math.sin(a) * .25, Math.cos(a) * v, Math.random() * .3, Math.sin(a) * v, .12, .7 + Math.random() * .6, 3.5 + Math.random() * 3, .75); }
    if (!sim.volo) avisar(`El empuje (${fmt(val.empuje, 0)} N) no supera al peso (${fmt(C.peso(val), 0)} N): el suelo todavía lo sostiene. Sube el empuje o quítale masa.`, 7);
    else if (!C.despega(val)) avisar('Al principio pesa más que el empuje. Al gastar combustible pesa menos y por fin despega.', 7);
    else if (!avisado) { avisado = true; avisar('3.ª ley: el motor empuja gas hacia abajo y el gas empuja al cohete hacia arriba. El cohete se dibuja grande y parte del vuelo va en cámara rápida.', 8); }
    else avisar(`Fuerza neta = ${fmt(val.empuje, 0)} N − ${fmt(C.peso(val), 0)} N: a = F / m.`, 5);
    refrescar();
  }

  function ritmo() { // cámara rápida para que ningún tramo se haga eterno
    if (!sim) return 1; const tm = C.duracionMotor(val), ta = sim.tApogeo ?? sim.tFin;
    if (t < tm) return Math.max(1, tm / 9);
    if (t < ta) return mez(1, Math.max(1, (ta - tm) / 6), suave(0, 1.5, t - tm) * suave(0, Math.min(3, (ta - tm) * .3), ta - t));
    return mez(1, Math.max(1, (sim.tFin - ta) / 11), suave(0, 2.5, t - ta) * suave(0, 12, sim.tFin - t));
  }
  function muestrear() {
    const m = sim.muestras; while (idx < m.length - 2 && m[idx + 1].t <= t) idx++; while (idx > 0 && m[idx].t > t) idx--;
    const a = m[idx], b = m[idx + 1] ?? a, k = b.t > a.t ? lim((t - a.t) / (b.t - a.t), 0, 1) : 0;
    ahora.t = t; for (const c of ['h', 'v', 'fuel', 'chute']) ahora[c] = mez(a[c], b[c], k); ahora.a = b.a; ahora.empuje = b.empuje && t < C.duracionMotor(val);
  }
  function avanzar(dt) {
    if (!volando) return;
    const yAnt = cohete.position.y;
    t = Math.min(sim.tFin, t + dt * ritmo()); real += dt; muestrear();
    hmaxF = Math.max(hmaxF, ahora.h); vmaxF = Math.max(vmaxF, ahora.v);
    if (sim.tApogeo !== null && t >= sim.tApogeo && !apogeoF) { apogeoF = true; hmaxF = sim.hmax; vmaxF = sim.vmax; audio.efecto('logro'); audio.golpe?.({ f: 900, d: .35, v: .4, hasta: 150 }); avisar(C.rho(val) && val.planeta === 'marte' ? `Apogeo: ${fmt(sim.hmax, 0)} m. El aire de Marte es muy delgado: el paracaídas frena poco.` : C.rho(val) ? `Apogeo: ${fmt(sim.hmax, 0)} m. Se abre el paracaídas y el aire frena la caída.` : `Apogeo: ${fmt(sim.hmax, 0)} m. Sin aire, el paracaídas no sirve: el cohete cae cada vez más rápido.`, 6); refrescar(); }
    cohete.position.y = BASE + alturaVista(ahora.h);
    // humo a lo largo del camino recorrido en este cuadro
    if (ahora.empuje) {
      const y1 = cohete.position.y, salto = Math.abs(y1 - yAnt), n = Math.min(22, Math.max(2, Math.ceil(salto / .28))), cerca = y1 < 3.5;
      for (let i = 0; i < n; i++) { const y = mez(yAnt, y1, i / n) - .35 - Math.random() * .3, j = () => (Math.random() - .5);
        if (cerca && !sim.volo && real > 1.5 && Math.random() > .14) continue; // pegado al suelo, sin tapar el cohete
        if (cerca && Math.random() < .65) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 3.2; emitir(j() * .25, .28 + Math.random() * .2, j() * .25, Math.cos(a) * v, Math.random() * .5, Math.sin(a) * v, .14, .6 + Math.random() * .8, 3 + Math.random() * 3.5, .65); }
        else emitir(j() * .14, y - .1, j() * .14, j() * 1.1, -1.2 - Math.random(), j() * 1.1, .42, 1.3 + Math.random() * .9, 5 + Math.random() * 4, .95); }
      if ((sono -= dt) <= 0) { sono = .11; audio.golpe?.({ f: 500 + Math.random() * 300, d: .3, v: .16 + val.empuje / 700, hasta: 120 }); }
    }
    if (t >= sim.tFin - 1e-9) {
      volando = false; audio.efecto('rebote', 1.5);
      if (sim.volo) {
        if (sim.impacto > C.SUAVE) { estrellado = true; audio.efecto('explosion', .6); avisar(`Golpe contra el suelo a ${fmt(sim.impacto, 0)} m/s. ${C.rho(val) ? 'El aire es demasiado delgado para frenarlo' : 'Sin aire que frene, hace falta otra forma de aterrizar'}.`, 6); }
        else avisar(`Aterrizó suave, a ${fmt(sim.impacto, 1)} m/s. Subió ${fmt(sim.hmax, 0)} m.`, 6);
        for (let i = 0; i < 45; i++) { const a = Math.random() * 6.283, v = (estrellado ? 4 : 1.5) * (.4 + Math.random()); emitir(0, .2, 0, Math.cos(a) * v, Math.random() * (estrellado ? 2.5 : .5), Math.sin(a) * v, .1, .6 + Math.random() * .6, 2 + Math.random() * 2, .6); }
      }
      tFin = 0; refrescar();
    }
  }

  // Posición del cohete, paracaídas, brazos y flechas según el estado
  function colocar(tt, dt) {
    const chute = ahora.chute, conAire = C.rho(val) > 0;
    para.visible = apogeoF && (volando ? chute > .01 : conAire);
    if (estrellado) { cohete.position.set(0, .62, .9); cohete.rotation.set(0, 0, 1.45); }
    else if (apogeoF && volando) { const s = conAire ? Math.sin(tt * 2.1) * .13 : 0; cohete.rotation.set(0, 0, conAire ? s : (t - sim.tApogeo > 0 ? lim((t - sim.tApogeo) / (sim.tFin - sim.tApogeo) * 9, 0, 2.6) : 0)); cohete.position.x = conAire ? -Math.sin(s) * 1 : 0; }
    else { cohete.rotation.set(0, 0, 0); cohete.position.x = 0; }
    const suelto = apogeoF && volando;
    nariz.position.set(suelto ? .34 : 0, suelto ? 1.75 : 1.52, 0); nariz.rotation.z = suelto ? -1.9 : 0;
    if (estrellado) nariz.position.set(.35, 1.7, 0), nariz.rotation.z = -1.1;
    else if (apogeoF && !volando) nariz.position.set(.72, -.17, .3), nariz.rotation.z = -1.75; // en el suelo, unida por su cordón
    if (para.visible) {
      const up = V(-Math.sin(cohete.rotation.z), Math.cos(cohete.rotation.z), 0);
      para.position.copy(cohete.position).addScaledVector(up, 1.55);
      cuerdasP.visible = volando; velamen.position.y = volando ? 1.25 : 0;
      if (!volando) { para.position.set(1.25, .32, 1.05); para.rotation.z = -.16; velamen.scale.set(.85, .3, .75); }
      else { para.rotation.z = conAire ? Math.sin(tt * 2.1 + .6) * .1 : 2.7; const k = suave(0, 1, chute); velamen.scale.set(conAire ? .15 + .85 * k : .22, conAire ? .5 + .5 * k : .9, conAire ? .15 + .85 * k : .22); }
    }
    // brazos de la torre: se abren al despegar
    const abre = lanzado && sim?.volo && t > 0 ? suave(0, .35, real) : 0; brazos.forEach(b => b.rotation.y = abre * 1.6);
    const motor = volando && ahora.empuje; llama.visible = motor; brasa.visible = motor; uF.k.value = motor ? 1 : 0;
    if (motor) { const k = .55 + Math.sqrt(val.empuje / 80) * .6 + Math.sin(tt * 47) * .05; llama.scale.set(k * .9, k, k * .9); halo.scale.setScalar(1 + Math.sin(tt * 31) * .12); }
    luz.intensity = motor ? 5 + val.empuje * .12 + Math.sin(tt * 53) * 2 : 0; luz.position.set(0, cohete.position.y - .25, .15);
    // flechas a la misma escala: 1 N = 1.5 cm
    const g = C.G[val.planeta], m = val.masa + (lanzado ? ahora.fuel : val.combustible), P = m * g, E = lanzado ? (motor ? val.empuje : 0) : val.empuje, k = .014;
    const ver = !apogeoF && !estrellado && (volando || !lanzado || !sim?.volo), base = V(cohete.position.x, cohete.position.y + .85, 0);
    const oE = base.clone().add(V(.52, 0, 0)), oP = base.clone().add(V(.52, -.06, 0));
    fE.poner(oE, V(0, E * k, 0)); fP.poner(oP, V(0, -P * k, 0)); fR.visible = false; fE.visible = ver && E > 0; fP.visible = ver;
    eE.visible = fE.visible; eP.visible = fP.visible;
    if (ver) {
      eE.escribe(`Empuje ${fmt(E, 0)} N`); eP.escribe(`Peso ${fmt(P, 0)} N`);
      const d = esc.camara.position.distanceTo(base), h = lim(d * .022, .08, .24);
      eE.scale.set(h * 4.57, h, 1); eP.scale.set(h * 4.57, h, 1);
      eE.position.set(oE.x + h * 2.1, oE.y + Math.min(E * k, 2.2) * .75, 0); eP.position.set(oP.x + h * 2.1, Math.max(.18, oP.y - Math.min(P * k, 2) * .7), 0);
    }
  }

  function pintar() {
    const { g } = panta.userData, w = 768, h = 512; g.fillStyle = '#081222'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9f1ff'; g.font = '800 38px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText('DATOS DE VUELO', 24, 48);
    g.textAlign = 'right'; g.fillStyle = '#ffd45e'; g.fillText(lanzado ? `h = ${fmt(ahora.h, 0)} m` : 'pulsa Lanzar', w - 24, 48);
    curvas(g, 24, 70, w - 48, 200, 'h', '#ffd45e', 'altura (m)', 30, 4); curvas(g, 24, 292, w - 48, 200, 'v', '#7de8ff', 'velocidad (m/s)', 30, 4);
    panta.needsUpdate = true;
  }
  function curvas(g, x, y, w, h, clave, color, nombre, letra, grosor) {
    g.strokeStyle = 'rgba(160,190,255,.3)'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
    const m = sim?.muestras, dur = Math.max(1, sim?.tFin ?? 20), max = Math.max(1, sim ? (clave === 'h' ? sim.hmax : Math.max(sim.vmax, sim.impacto)) : 100), min = clave === 'v' && sim ? Math.min(0, -max, 0) : 0;
    let bajo = 0; if (clave === 'v' && m) for (let i = 0; i < m.length; i += 10) bajo = Math.min(bajo, m[i].v);
    const lo = clave === 'v' ? Math.min(bajo, 0) : 0, hi = clave === 'v' && sim ? Math.max(sim.vmax, 1) : max, Y = v => y + h - 6 - (v - lo) / (hi - lo) * (h - letra - 14);
    g.beginPath(); g.moveTo(x, Y(0)); g.lineTo(x + w, Y(0)); g.stroke();
    g.fillStyle = color; g.font = `700 ${letra}px Figtree,sans-serif`; g.textAlign = 'left'; g.fillText(nombre, x + 8, y + letra + 2);
    g.textAlign = 'right'; g.fillStyle = 'rgba(210,225,255,.75)'; g.fillText(sim ? `máx ${fmt(hi, 0)} · ${fmt(dur, 0)} s` : '', x + w - 8, y + letra + 2); g.textAlign = 'left';
    if (!m || !lanzado) return;
    g.strokeStyle = color; g.lineWidth = grosor; g.beginPath(); const paso = Math.max(1, Math.floor(m.length / 300));
    for (let i = 0; i < m.length && m[i].t <= t; i += paso) { const px = x + m[i].t / dur * w, py = Y(m[i][clave]); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.lineTo(x + Math.min(1, t / dur) * w, Y(ahora[clave])); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + Math.min(1, t / dur) * w, Y(ahora[clave]), grosor * 1.4, 0, 7); g.fill();
  }

  ambiente(); reiniciar(); moverHumo(0);

  const camaras = {
    inicio: { pos: [2.3, 1.75, 7], mira: [.45, 1.9, 0], fov: 39, ampMax: 1.6 },
    cohete: { pos: [1.5, 1.7, 3.9], mira: [.3, 1.45, 0], fov: 38, ampMax: 1.5 },
    torre: { pos: [-5.2, 3.6, 7], mira: [-.5, 2.5, 0], fov: 42 },
    seguir: { pos: [5.4, 1.1, 8.6], mira: [0, 2, 0], fov: 46 }
  };
  const mira = V(), q = V(), seg = V();

  return {
    ambiente: 'canal', valores: val, camaras,
    puntos: [
      { id: 'cohete', n: 'Cohete', p: () => [cohete.position.x - .25, cohete.position.y + 1.75, .05], cam: 'cohete' },
      { id: 'tobera', n: 'Tobera (3.ª ley)', p: () => [cohete.position.x - .25, cohete.position.y + .02, .1], cam: 'cohete' },
      { id: 'grafica', n: 'Datos de vuelo', p: [2.75, 2.25, .35], cam: 'inicio' },
      { id: 'paracaidas', n: 'Paracaídas', p: () => para.visible ? [para.position.x, para.position.y + 1.6, para.position.z] : [cohete.position.x - .15, cohete.position.y + 2.35, 0], cam: 'seguir' }],
    get controles() {
      return [
        { id: 'masa', t: 'r', n: 'Masa sin combustible', min: 1, max: 5, paso: .1, u: 'kg', d: 1 },
        { id: 'empuje', t: 'r', n: 'Empuje del motor', min: 10, max: 120, paso: 1, u: 'N', d: 0 },
        { id: 'combustible', t: 'r', n: 'Combustible', min: .1, max: 2, paso: .1, u: 'kg', d: 1 },
        { id: 'planeta', t: 'o', n: 'Lanzar en', op: Object.entries(NOMBRE) },
        { id: 'aire', t: 's', n: 'Con aire' },
        { id: 'lanzar', t: 'b', n: 'Lanzar', pri: true }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }];
    },
    poner(id, v) {
      if (id === 'lanzar') { lanzar(); return true; }
      if (id === 'reiniciar') { reiniciar(); audio.efecto('toque'); return true; }
      if (id === 'planeta') { if (!C.G[v]) return; val.planeta = v; ambiente(); reiniciar(); audio.efecto('enlace'); if (v === 'luna') avisar('En la Luna no hay aire: nada frena al cohete y el paracaídas no funciona.', 6); return true; }
      if (id === 'aire') { val.aire = !!v; reiniciar(); audio.efecto('toque'); if (val.planeta === 'luna') avisar('La Luna no tiene aire, así que este interruptor no cambia nada aquí.', 4); return; }
      const l = { masa: [1, 5], empuje: [10, 120], combustible: [.1, 2] }[id]; if (!l) return; val[id] = lim(+v, ...l); reiniciar();
    },
    estado: () => ({ ...val, a: volando ? ahora.a : 0, v: ahora.v, h: ahora.h, hmax: hmaxF, vmax: vmaxF, enVuelo: volando && !!sim?.volo && t >= (sim.tDespegue ?? Infinity), despega: C.despega(val), lanzamientos, t, apogeo: apogeoF }),
    lecturas() {
      const m = val.masa + (lanzado ? ahora.fuel : val.combustible), P = m * C.G[val.planeta], E = lanzado ? (ahora.empuje && volando ? val.empuje : 0) : val.empuje;
      return [['Masa total', `${fmt(m, 2)} kg`], ['Empuje − peso', `${fmt(E, 0)} − ${fmt(P, 0)} = ${fmt(E - P, 0)} N`], ['Aceleración', `${fmt(volando ? ahora.a : 0, 1)} m/s²`], ['Velocidad', `${fmt(ahora.v, 1)} m/s (máx ${fmt(vmaxF, 0)})`], ['Altura', `${fmt(ahora.h, 0)} m (máx ${fmt(hmaxF, 0)})`],
        ['Vuelo', !lanzado ? (C.despega(val) ? 'Listo: empuje > peso' : 'Empuje menor que el peso') : volando ? `t = ${fmt(t, 1)} s${ritmo() > 1.3 ? ` · ×${fmt(ritmo(), 0)}` : ''}` : !sim.volo ? 'No despegó' : estrellado ? 'Aterrizaje brusco' : 'Aterrizó suave']];
    },
    grafica: { titulo: 'Altura y velocidad en el tiempo', leyenda: [['altura h–t', '#ffd45e'], ['velocidad v–t', '#7de8ff']], dibujar(g, w, h) { curvas(g, 2, 2, w - 4, h / 2 - 4, 'h', '#ffd45e', 'h (m)', 10, 2); curvas(g, 2, h / 2 + 2, w - 4, h / 2 - 4, 'v', '#7de8ff', 'v (m/s)', 10, 2); } },
    alIr(k) { cam = k; },
    sueloCamara: () => .3,
    sobre: ray => !!ray.intersectObject(cuerpo, true)[0],
    tocar(ray) { if (ray.intersectObject(para, true)[0] && para.visible) return 'paracaidas'; const h = ray.intersectObject(cohete, true).find(x => x.object.isMesh && x.object.material.side !== THREE.DoubleSide); if (h) return h.point.y - cohete.position.y < .22 ? 'tobera' : 'cohete'; if (ray.intersectObject(est, true)[0]) return 'grafica'; },
    tick(dt, tt) {
      tiempo.value = tt; mot.userData.u.t.value = tt; domo.material.uniforms.t.value = tt;
      avanzar(dt); colocar(tt, dt); moverHumo(dt);
      copas.forEach((c, i) => c.rotation.z = Math.sin(tt * .9 + i * 2) * .03);
      baliza.visible = (tt % 1.6) < .8;
      // el cielo se oscurece al subir y la niebla se aclara
      const a = AMB[val.planeta], alto = suave(60, 2500, ahora.h), u = domo.material.uniforms;
      u.a.value.set(a.cenit).lerp(new THREE.Color(0x03050f), alto); u.b.value.set(a.horizonte).lerp(new THREE.Color(0x2a4a80), val.planeta === 'luna' ? 0 : alto * .8); u.e.value = Math.max(a.estrellas, val.planeta === 'luna' ? 1 : suave(.5, 1, alto)) * .9;
      escena.fog.density = a.densidad * (1 - .9 * suave(10, 300, ahora.h));
      if ((ultPint += dt) > .12) { ultPint = 0; if (lanzado && (volando || (tFin += 1) < 4)) pintar(); }
      L.position.copy(cohete.position).addScaledVector(SOLL, 25); L.target.position.set(0, ahora.h > 4 ? cohete.position.y : 1, 0);
    },
    camaraPropia(camara, dt) {
      domo.position.copy(camara.position);
      const meta = lanzado && (volando || apogeoF && !estrellado) && sim?.volo ? 1 : 0;
      siga += (meta - siga) * (1 - Math.exp(-dt * (meta ? 2.4 : .9))); if (!lanzado) siga = 0;
      q.set(cohete.position.x * .4, cohete.position.y + (apogeoF ? 1.4 : .9), 0);
      if (siga > .002) {
        const k = siga * suave(0, 1.6, real + (volando ? 0 : 9));
        if (cam === 'torre') { mira.copy(esc.orb.m).lerp(q, k); camara.lookAt(mira); camara.fov = mez(42, lim(2 * Math.atan(9 / camara.position.distanceTo(q)) * 180 / Math.PI, 2.5, 42), k); }
        else {
          const th = esc.orb.th, sube = suave(2, 25, ahora.h), D = cam === 'cohete' ? 4.6 : apogeoF ? 8 : mez(6.4, 7.4, sube), dy = apogeoF ? 1.4 : cam === 'cohete' ? -.6 : val.planeta === 'luna' ? mez(-.4, 3.4, sube) : mez(-.6, -2.8, sube); if (!apogeoF) q.y -= cam === 'cohete' ? .1 : mez(.2, 1.7, sube);
          seg.set(q.x + Math.sin(th) * D, Math.max(.9, q.y + dy), q.z + Math.cos(th) * D); camara.position.lerp(seg, k); mira.copy(esc.orb.m).lerp(q, suave(0, .5, k)); camara.lookAt(mira);
        }
        // vibración leve mientras el motor empuja
        if (volando && ahora.empuje && !esc.quieto) { camara.position.x += Math.sin(real * 61) * .012; camara.position.y += Math.sin(real * 47) * .012; }
      }
      domo.position.copy(camara.position);
      tierra.position.set(camara.position.x + 560, camara.position.y + 560, camara.position.z - 2400);
    },
    foco: () => esc.camara.position.distanceTo(siga > .5 ? q : esc.orb.m)
  };
}
