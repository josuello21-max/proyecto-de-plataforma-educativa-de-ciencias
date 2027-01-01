// Maqueta viva de un valle: presa, aerogeneradores, paneles, planta térmica y una ciudad que se enciende barrio por barrio.
// Tamaños y distancias comprimidos; las potencias son ilustrativas y salen de js/modelos/energia.js.
import { azar, ruido, fbm, lim, mez, suave, fmt, lienzo, unir, matriz, instancias, colorear, detallar, texturaPunto, tubo, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { balance, barriosEncendidos, curvaViento, INICIAL, MAX, BARRIOS, V_CORTE, V_MIN } from '../modelos/energia.js';

// ——— Disposición del valle ———
const EMB = [-11.5, -7], PRESA_Z = -2.6, SUB = [1.4, .2], SOLAR = [10.8, -1], TERM = [-14.6, 5.4], LOMA = [9.5, -10];
const NIVEL_RIO = .12;
const rioX = z => -10.9 + (z - PRESA_Z) * .34 + Math.sin((z - PRESA_Z) * .55) * 1.15;
const DIST = [[2.3, 5.2], [7, 5], [11.7, 5.4], [2, 9.4], [6.9, 9.2], [11.8, 9.6]];
const caja = (x, z, cx, cz, w, d, m = 1.6) => suave(w / 2 + m, w / 2, Math.abs(x - cx)) * suave(d / 2 + m, d / 2, Math.abs(z - cz));
function alt(x, z) {
  let h = .45 + fbm(x * .11, z * .11, 2, 4) * .9;
  // cerros del fondo y cordillera lejana
  const g = (cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
  h += 5.4 * g(-18.5, -9, 4.5, 6) + 4.6 * g(-5, -12.5, 3.6, 3.8) + 4 * g(-13, -14.5, 5, 3.5) + 3.3 * g(LOMA[0], LOMA[1] - .6, 7, 3) + 2.6 * g(19, -5, 5, 5);
  h += suave(-15, -34, z) * (3 + fbm(x * .07, z * .07, 5, 4) * 8) + suave(20, 38, Math.abs(x)) * (1.5 + fbm(x * .08, z * .08, 9, 4) * 5) * suave(16, -6, z);
  // zonas planas para obras
  const plano = Math.max(caja(x, z, 7, 7.4, 15, 9.4), caja(x, z, SOLAR[0], SOLAR[1], 8.4, 5), caja(x, z, TERM[0], TERM[1], 5.4, 4.6), caja(x, z, SUB[0], SUB[1], 2.6, 2.2));
  h = mez(h, .42, plano);
  // embalse y río
  const re = Math.hypot((x - EMB[0]) / 4.4, (z - EMB[1]) / (z > EMB[1] ? 6 : 4.4));
  if (z < PRESA_Z + .15) h = mez(h, -.9, suave(1.18, .8, re));
  if (z > PRESA_Z - .3) { const d = Math.abs(x - rioX(z)); h = mez(h, -.45, suave(1.35, .55, d)); }
  return h;
}

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { ...INICIAL }; let bal = balance(val);
  escena.fog = new THREE.Fog(0xbcd3e0, 48, 130); esc.camara.far = 600; esc.bloom.strength = .5; esc.bloom.threshold = 1; esc.bloom.radius = .45; esc.dof.uniforms.uAp.value = .16; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.36, dMax: 55 };
  escena.environment = esc.entorno({ arriba: 0x8fbbe8, abajo: 0x4a4a32, luces: [[-16, 14, 12, 6, 6, 0xffe6c0, 6]], fuerza: .85 });
  const dom = cielo({ cenit: 0x2f74c2, horizonte: 0xd4e6ee, sol: [-.5, .6, .4], nubes: .7, radio: 300, estrellas: 0 }); escena.add(dom); const uC = dom.userData.u;
  const L = new THREE.DirectionalLight(0xffe2b0, 3.4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -24, right: 24, top: 20, bottom: -18, near: 10, far: 90 }); L.shadow.bias = -.0005; L.shadow.normalBias = .05;
  const hemi = new THREE.HemisphereLight(0xbfdcf2, 0x56512f, .8); escena.add(L, L.target, hemi);
  const tiempo = { value: 0 };

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cil = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
  const grupos = {}; const grupo = (id, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); escena.add(g); if (id) (grupos[id] ??= []).push(g); return g; };
  const concreto = detallar(std(0xbfb8a8, { roughness: .88 }), { escala: 1.3, relieve: .04, color2: 0x8d887a, contraste: 1.1, extra: 'diffuseColor.rgb*=.9+.2*fbm(vObj*vec3(3.,.3,3.));' });
  const metal = std(0x8c969c, { metalness: .8, roughness: .36 }), blanco = std(0xe9e6de, { roughness: .45 }), rojo = std(0xb3361f, { roughness: .55 }), oscuro = std(0x2a3036, { roughness: .35, metalness: .5 }), amarillo = std(0xe5ae1f);

  // ——— Terreno ———
  {
    const geo = new THREE.PlaneGeometry(2, 2, 250, 220), p = geo.attributes.position, col = [], c = C(0);
    const pasto = C(0x5b8a2c), pasto2 = C(0x7d9c35), monte = C(0x2c5a22), tierra = C(0x9a7a4a), roca = C(0x79736a), arena = C(0xb6a274), ciudad = C(0x55585a), grava = C(0x8a8574), lecho = C(0x4d5a40);
    const warp = (u, k) => Math.sign(u) * Math.abs(u) ** 1.55 * k;
    for (let i = 0; i < p.count; i++) {
      const x = warp(p.getX(i), 75), z = warp(p.getY(i), 60) - 3, h = alt(x, z), n = fbm(x * .35, z * .35, 7, 4);
      const pend = Math.hypot(alt(x + .3, z) - alt(x - .3, z), alt(x, z + .3) - alt(x, z - .3)) / .6;
      c.copy(pasto).lerp(pasto2, lim(.5 + n * 2.2, 0, 1)); c.lerp(monte, lim(suave(1.5, 3, h) + suave(.1, .35, n), 0, .85)); c.lerp(roca, suave(.75, 1.3, pend + n * .4)); c.lerp(tierra, suave(.2, .42, fbm(x * .16, z * .16, 3, 3)) * .6);
      c.lerp(arena, suave(.34, .1, h) * suave(-.5, 0, h)); c.lerp(lecho, suave(.05, -.3, h));
      c.lerp(grava, Math.max(caja(x, z, SOLAR[0], SOLAR[1], 8.2, 4.8, .3), caja(x, z, TERM[0], TERM[1], 5.4, 4.6, .3), caja(x, z, SUB[0], SUB[1], 2.6, 2.2, .3))); c.lerp(ciudad, caja(x, z, 7, 7.4, 14.6, 9, .35));
      p.setXYZ(i, x, h, z); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    geo.computeVertexNormals(); if (geo.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } geo.computeVertexNormals(); }
    const m = new THREE.Mesh(geo, detallar(std(0xffffff, { vertexColors: true, roughness: .95 }), { escala: 1.7, relieve: .05, extra: 'diffuseColor.rgb*=.75+.5*fbm(vObj*4.);' })); m.receiveShadow = true; escena.add(m);
  }

  // ——— Bosque ———
  {
    const copa = new THREE.IcosahedronGeometry(1, 2), p = copa.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + ruido(v.x * 2.4, v.y * 2.4, v.z * 2.4) * .4); p.setXYZ(i, v.x, v.y * 1.05 + .6, v.z); v.normalize(); copa.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
    const hoja = detallar(std(0xffffff, { roughness: .92 }), { escala: 4.6, relieve: .14, extra: 'diffuseColor.rgb*=.62+.75*fbm(vObj*8.);' });
    const libre = (x, z) => alt(x, z) > .3 && Math.max(caja(x, z, 7, 7.4, 16, 10, .3), caja(x, z, SOLAR[0], SOLAR[1], 9.4, 6, .3), caja(x, z, TERM[0], TERM[1], 6.4, 5.6, .3), caja(x, z, SUB[0], SUB[1], 3.6, 3, .3)) < .05 && !(z > PRESA_Z - 1 && Math.abs(x - rioX(z)) < 1.5) && !(Math.abs(z - PRESA_Z) < 1.2 && x > -16.6 && x < -6) && !LOMAS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3);
    const sitios = (n, f) => { const s = []; let k = 0; while (s.length < n && k++ < 60000) { const q = f(); if (libre(q[0], q[1]) && (fbm(q[0] * .14, q[1] * .14, 11, 3) > -.06 || R() < .06)) s.push(q); } return s; };
    const plantar = (s, sombra, k, g = copa) => { const im = instancias(g, hoja, s.length, (i, m) => { const [x, z] = s[i], t = (.2 + R() * .24) * k * (1 - .4 * caja(x, z, LOMA[0], LOMA[1], 12, 3, 2)); return m.copy(matriz(x, alt(x, z) - t * .15, z, 0, R() * 6, 0, t, t * (.9 + R() * .6), t)); }, { sombra }); colorear(im, (i, c) => c.set([0x3a7426, 0x538f2e, 0x2a5c22, 0x6a9c34, 0x417f30][Math.floor(R() * 5)]).multiplyScalar(.7 + R() * .5)); im.frustumCulled = false; escena.add(im); return im; };
    plantar(sitios(420, () => [(R() - .5) * 44, -15 + R() * 30]), true, 1.15);
    plantar(sitios(1000, () => [(R() - .5) * 100, -38 + R() * 60]), false, 1.6, new THREE.IcosahedronGeometry(1, 1).translate(0, .6, 0));
  }

  // ——— Agua ———
  const uCorr = { value: 0 }, uSolA = { value: val.sol };
  const aguaM = (corriente) => { const m = std(0x1c5f72, { roughness: .08, metalness: .15, envMapIntensity: 1.6 }); m.onBeforeCompile = s => { s.uniforms.t = tiempo; s.uniforms.uC = uCorr; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vU=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec2 vU;uniform float t,uC;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*1.6+vec2(t*.25,t*.12),t*.2))+.5*vnoise(vec3(p*4.5-vec2(t*.3,t*.5),t*.3));}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${corriente ? 'float es=smoothstep(.62,.85,vnoise(vec3(vU.x*7.,vU.y*38.-uC*3.,t*.4)))*.5+smoothstep(.06,.0,vU.y)*.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.9,.95),es*.55);' : ''}`)
    .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.1,h=ola(q),a=.08;vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`); }; m.customProgramCacheKey = () => 'agua-e' + corriente; return m; };
  // río como cinta que sigue el cauce
  {
    const P = [], U = [], I = [], n = 140; for (let i = 0; i <= n; i++) { const z = mez(PRESA_Z + .2, 40, (i / n) ** 1.15), x = rioX(Math.min(z, 14)) + Math.max(0, z - 14) * .25; P.push(x - .95, NIVEL_RIO, z, x + .95, NIVEL_RIO, z); U.push(0, i / n, 1, i / n); if (i) { const a = (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); pon(g, aguaM(1), 0, 0, 0, escena, false);
  }
  const embalse = (() => { const s = new THREE.Shape(); const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = EMB[0] + Math.cos(a) * 4.9, z = Math.min(PRESA_Z - .2, EMB[1] + Math.sin(a) * (Math.sin(a) > 0 ? 6 : 4.9)); s[i ? 'lineTo' : 'moveTo'](x, -z); } return pon(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), aguaM(0), 0, 2, 0, escena, false); })();

  // ——— Presa ———
  const PX = rioX(PRESA_Z), ALTO = 3.15, chorros = [];
  {
    const g = grupo('presa');
    const perfil = new THREE.Shape([[-.55, -1.2], [1.35, -1.2], [.9, .6], [.5, 1.9], [.4, ALTO], [-.55, ALTO]].map(([a, b]) => new THREE.Vector2(a, b)));
    const x0 = PX - 5.2, x1 = PX + 4.6, muro = new THREE.ExtrudeGeometry(perfil, { depth: x1 - x0, bevelEnabled: false }).rotateY(-Math.PI / 2); pon(muro, concreto, x1, 0, PRESA_Z, g);
    pon(box(x1 - x0 + .2, .14, 1.2), concreto, (x0 + x1) / 2, ALTO + .07, PRESA_Z - .05, g);
    for (let x = x0; x <= x1; x += .42) for (const z of [-.6, .48]) pon(box(.05, .28, .05), blanco, x, ALTO + .28, PRESA_Z + z, g, false);
    for (const z of [-.6, .48]) pon(box(x1 - x0, .04, .05), blanco, (x0 + x1) / 2, ALTO + .43, PRESA_Z + z, g, false);
    for (let x = x0 + .6; x < x1; x += 1.4) if (Math.abs(x - PX) > 1.5) pon(box(.22, 3.6, .7), concreto, x, .7, PRESA_Z + .7, g).rotation.x = -.2;
    // aliviadero: tres vanos con compuertas y la lámina de agua
    const cortina = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: tiempo, q: { value: 0 }, f: uCorr, luz: uSolA }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,q,f,luz;varying vec2 u;${GLSL_RUIDO}void main(){float n=vnoise(vec3(u.x*9.,u.y*5.+f*2.2,0.)),m=vnoise(vec3(u.x*31.,u.y*13.+f*5.,1.));float borde=smoothstep(0.,.18+.3*(1.-q),u.x)*smoothstep(1.,.82-.3*(1.-q),u.x);float a=borde*smoothstep(.0,.05,q)*clamp(.35+q*.5+n*.5+m*.4-.35,0.,1.);vec3 c=mix(vec3(.25,.62,.72),vec3(1.1),clamp(n*.8+m*.7-.35+(1.-u.y)*.7,0.,1.));gl_FragColor=vec4(c*(.22+.78*luz),a*smoothstep(1.,.95,u.y));}` });
    chorros.push(cortina);
    const perfilAgua = [[-.5, ALTO - .35], [.2, ALTO - .3], [.62, 2.45], [.98, 1.6], [1.3, .75], [1.75, .14], [2.15, .13]];
    for (const dx of [-.85, 0, .85]) {
      pon(box(.66, .34, .2), oscuro, PX + dx, ALTO - .45, PRESA_Z + .44, g);
      for (const s of [-.4, .4]) pon(box(.12, 1, 1), concreto, PX + dx + s, ALTO - .25, PRESA_Z + .05, g);
      const P = [], U = [], I = []; perfilAgua.forEach(([z, y], i) => { P.push(PX + dx - .33, y, PRESA_Z + z + .06, PX + dx + .33, y, PRESA_Z + z + .06); U.push(0, 1 - i / (perfilAgua.length - 1), 1, 1 - i / (perfilAgua.length - 1)); if (i) { const a = (i - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); pon(q, cortina, 0, 0, 0, g, false);
    }
    // casa de máquinas
    const cm = [PX + 2.75, PRESA_Z + 1.75]; pon(box(1.9, 1.1, 1.1), blanco, cm[0], .75, cm[1], g); pon(box(2.05, .14, 1.25), rojo, cm[0], 1.37, cm[1], g);
    for (let i = 0; i < 5; i++) pon(box(.2, .42, .04), std(0x16242c, { emissive: 0xffd27a, emissiveIntensity: .5 }), cm[0] - .7 + i * .35, .75, cm[1] + .56, g, false);
    pon(box(1.9, .5, 1.5), concreto, cm[0], .1, cm[1], g);
  }
  const espuma = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), std(0xffffff, { roughness: .9, emissive: 0x334448, transparent: true, opacity: .75 }), 60); espuma.frustumCulled = false; grupos.presa[0].add(espuma);

  // ——— Aerogeneradores ———
  const turbinas = [];
  {
    const palaG = (() => { const P = [], I = [], n = 14, lados = 8; for (let i = 0; i <= n; i++) { const u = i / n, cuerda = .34 * Math.sin(Math.PI * Math.min(1, u * .72 + .16)) * (1 - u * .62) + .02, giro = (1 - u) * .6; for (let k = 0; k < lados; k++) { const a = k / lados * Math.PI * 2, x = Math.cos(a) * cuerda * .5 + cuerda * .18, z = Math.sin(a) * cuerda * .09; P.push(x * Math.cos(giro) + z * Math.sin(giro), .12 + u * 2.35, -x * Math.sin(giro) + z * Math.cos(giro)); } if (i) for (let k = 0; k < lados; k++) { const a = (i - 1) * lados + k, b = (i - 1) * lados + (k + 1) % lados; I.push(a, b, a + lados, b, b + lados, a + lados); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
    const pintura = std(0xf2f1ec, { roughness: .35 }), punta = std(0xc93a22, { roughness: .4 });
    LOMAS.forEach(([x, z], i) => {
      const y = alt(x, z), g = grupo('turbina', x, y, z), H = 4.6;
      pon(cil(.34, .42, .16, 14), std(0x8f8a7c), 0, .04, 0, g);
      const maq = new THREE.Group(); g.add(maq);
      pon(cil(.09, .2, H, 14), pintura, 0, H / 2, 0, maq); const gond = new THREE.Group(); gond.position.y = H; gond.rotation.y = .18; maq.add(gond);
      pon(new THREE.CapsuleGeometry(.17, .5, 4, 10).rotateX(Math.PI / 2), pintura, 0, 0, -.05, gond);
      const rotor = new THREE.Group(); rotor.position.z = .45; gond.add(rotor); pon(new THREE.ConeGeometry(.15, .3, 14).rotateX(Math.PI / 2), pintura, 0, 0, .06, rotor);
      const palas = []; for (let k = 0; k < 3; k++) { const brazo = new THREE.Group(); brazo.rotation.z = k * Math.PI * 2 / 3; rotor.add(brazo); const pala = new THREE.Group(); brazo.add(pala); pon(palaG, pintura, 0, 0, 0, pala); pon(cil(.022, .035, .25, 6), punta, .03, 2.38, 0, pala); palas.push(pala); }
      const foco = pon(new THREE.SphereGeometry(.07, 8, 6), std(0x330000, { emissive: 0xff2a1a, emissiveIntensity: 0 }), 0, .24, -.1, gond, false);
      rotor.rotation.z = i * 1.3; turbinas.push({ g, maq, rotor, palas, foco, w: 0, pluma: 0, fase: i * 1.3 });
    });
  }

  // ——— Paneles solares ———
  const uSol = { value: val.sol }, paneles = [];
  let panelIm, marcoIm, posteIm;
  {
    const tex = lienzo(256, 160, (g, w, h) => { g.fillStyle = '#c9d0d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = 6 + i * 41, y = 5 + j * 38; const gr = g.createLinearGradient(x, y, x + 39, y + 36); gr.addColorStop(0, '#12306b'); gr.addColorStop(1, '#1d4a94'); g.fillStyle = gr; g.fillRect(x, y, 39, 36); g.strokeStyle = 'rgba(200,220,255,.35)'; g.lineWidth = 1; for (const q of [13, 26]) { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + q, y + 36); g.stroke(); } } });
    const vid = std(0xffffff, { map: tex, roughness: .16, metalness: .4, envMapIntensity: 1.6, emissive: 0x2a63c8, emissiveIntensity: 0 });
    vid.onBeforeCompile = s => { s.uniforms.uSol = uSol; s.uniforms.t = tiempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uSol,t;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat br=pow(max(0.,sin((vW.x*.9+vW.z*.6)-t*1.3)),40.);totalEmissiveRadiance=diffuseColor.rgb*uSol*.28+vec3(.9,.95,1.)*br*uSol*uSol*1.6;'); };
    for (let f = 0; f < 5; f++) for (let c = 0; c < 8; c++) paneles.push([SOLAR[0] - 3.5 + c, SOLAR[1] - 1.9 + f * .98]);
    paneles.sort((a, b) => (a[0] + a[1] * 3) - (b[0] + b[1] * 3));
    const inc = matriz(0, .42, 0, .52, 0, 0);
    panelIm = instancias(new THREE.PlaneGeometry(.88, .6).rotateX(-Math.PI / 2), vid, 40, i => matriz(paneles[i][0], .42, paneles[i][1]).multiply(matriz(0, .42, 0, .52)), { sombra: false });
    marcoIm = instancias(box(.94, .045, .66), metal, 40, i => matriz(paneles[i][0], .42, paneles[i][1]).multiply(matriz(0, .39, 0, .52)));
    posteIm = instancias(unir([{ geo: box(.06, .4, .06), m: matriz(-.3, .2, 0) }, { geo: box(.06, .4, .06), m: matriz(.3, .2, 0) }]), metal, 40, i => matriz(paneles[i][0], .42, paneles[i][1]), { sombra: false });
    const g = grupo('panel'); g.add(panelIm, marcoIm, posteIm); panelIm.frustumCulled = marcoIm.frustumCulled = posteIm.frustumCulled = false;
    // bases vacías (lugar para instalar más) e inversor
    escena.add(instancias(box(.8, .03, .12), concreto, 40, i => matriz(paneles[i][0], .44, paneles[i][1]), { sombra: false }));
    pon(box(.7, .6, .5), blanco, SOLAR[0] - 4.3, .72, SOLAR[1] + 2.1, g);
    const cerca = []; for (let x = -4.3; x <= 4.3; x += .54) for (const z of [-2.65, 2.65]) cerca.push({ geo: box(.04, .36, .04), m: matriz(SOLAR[0] + x, .6, SOLAR[1] + z) }); for (const z of [-2.65, 2.65]) cerca.push({ geo: box(8.6, .03, .02), m: matriz(SOLAR[0], .72, SOLAR[1] + z) }); pon(unir(cerca), metal, 0, 0, 0, escena, false);
  }

  // ——— Planta térmica ———
  const horno = std(0x2a1408, { emissive: 0xff7a1a, emissiveIntensity: 0 }), bocas = [];
  {
    const g = grupo('termica', TERM[0], .42, TERM[1]);
    pon(box(2.4, 1.5, 1.8), std(0x9a9288, { roughness: .8 }), -.2, .75, 0, g); pon(box(2.55, .14, 1.95), oscuro, -.2, 1.55, 0, g); pon(box(1.3, .8, 1.3), std(0x8a8178), 1.6, .4, .2, g);
    for (let i = 0; i < 6; i++) pon(box(.24, .34, .04), horno, -1.15 + i * .38, .55, .91, g, false);
    const chim = (x, z, h) => { for (let k = 0; k < 6; k++) pon(cil(.22 - k * .012, .232 - k * .012, h / 6, 16), k % 2 ? blanco : rojo, x, h / 12 + k * h / 6, z, g); pon(new THREE.TorusGeometry(.17, .03, 6, 16).rotateX(Math.PI / 2), oscuro, x, h, z, g); bocas.push(V(TERM[0] + x, .42 + h, TERM[1] + z)); };
    chim(-.9, -.4, 3.6); chim(0, -.45, 3.1);
    for (const [x, z, r] of [[-2.1, .9, .55], [-2.15, -.6, .55], [1.6, -1.2, .45]]) { pon(cil(r, r, .9, 20), blanco, x, .45, z, g); pon(new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .35, 1), metal, x, .9, z, g); }
    pon(tubo([[-1.55, .35, .9], [-1.2, .35, 1.25], [.2, .35, 1.3], [.5, .35, .9]], .06, 24, 8), amarillo, 0, 0, 0, g);
  }
  const puffT = lienzo(128, 128, g => { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = (i / 26) * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 30 - d * .45, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
  const NH = 70, humo = Array.from({ length: NH }, () => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false })); escena.add(q); return q; });

  // ——— Subestación, torres y líneas con pulsos de energía ———
  const lineas = [];
  {
    const g = grupo(null, SUB[0], .42, SUB[1]);
    for (let i = 0; i < 3; i++) { pon(box(.5, .5, .4), metal, -.7 + i * .7, .25, .45, g); for (const s of [-.13, .13]) pon(cil(.05, .07, .35, 8), std(0x7a4030), -.7 + i * .7 + s, .65, .45, g); }
    for (const x of [-1, 1]) { pon(box(.08, 1.6, .08), metal, x, .8, -.5, g); } pon(box(2.1, .07, .07), metal, 0, 1.6, -.5, g);
    const torre = []; const barra = (a, b, r = .03) => { const d = V(...b).sub(V(...a)), l = d.length(), m = new THREE.Matrix4().compose(V(...a).addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)); torre.push({ geo: box(r, l, r), m }); };
    for (const s of [-1, 1]) for (const q of [-1, 1]) barra([s * .36, 0, q * .36], [s * .09, 2.1, q * .09], .04);
    for (let y = 0; y < 2; y += .5) { const a = .36 - y * .128, b = .36 - (y + .5) * .128; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) barra([p[0] * a, y, p[1] * a], [q[0] * b, y + .5, q[1] * b], .022); }
    barra([-.55, 2.1, 0], [.55, 2.1, 0], .045);
    const torreG = unir(torre), torres = [];
    const linea = (id, pts, col) => {
      const p = pts.map(([x, z, h = 2.1], i) => { const y = alt(x, z); if (i && i < pts.length - 1) torres.push([x, y, z, Math.atan2(pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1])]); return V(x, y + h, z); });
      const camino = new THREE.CurvePath(); for (let i = 0; i < p.length - 1; i++) { const m = p[i].clone().lerp(p[i + 1], .5); m.y -= .28; camino.add(new THREE.QuadraticBezierCurve3(p[i], m, p[i + 1])); }
      pon(new THREE.TubeGeometry(camino, p.length * 22, .018, 4), oscuro, 0, 0, 0, escena, false);
      const n = 26, im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(2.4) }), n); im.frustumCulled = false; escena.add(im);
      lineas.push({ id, camino, im, n, largo: camino.getLength(), f: 0 });
    };
    const s0 = [SUB[0], SUB[1] - .5, 1.6];
    linea('pHidro', [[PX + 2.75, PRESA_Z + 1.75, 1.4], [-5.6, -.2], [-2.6, 1], s0], 0x35a8ff);
    linea('pTermica', [[TERM[0] + 1.6, TERM[1] + .2, 1], [-10.6, 4], [-5, 3], [-2, 1.6], s0], 0xff6a2a);
    linea('pEolica', [[LOMAS[0][0], LOMAS[0][1], .6], [6.2, -5], [3.4, -2.4], s0], 0x7dffd0);
    linea('pSolar', [[SOLAR[0] - 4.3, SOLAR[1] + 2.1, 1], [4.4, 1.6], s0], 0xffd23a);
    DIST.forEach(([x, z], i) => linea('d' + i, [[SUB[0], SUB[1] - .5, 1.6], ...(i < 3 ? [[x - 1.6, 2.5, 1.5]] : [[x - 2.45, 3.1, 1.5], [x - 2.45, z - 1.8, 1.4]]), [x - .4, z - (i < 3 ? 1.5 : 1.7), 1.1]], 0xffe6a0));
    pon(unir(torres.map(([x, y, z, ry]) => ({ geo: torreG, m: matriz(x, y, z, 0, ry + 0, 0) }))), metal);
  }

  // ——— La ciudad, por barrios ———
  const uOn = { value: new Array(BARRIOS).fill(0) }, uDia = { value: .6 }, faroles = [], halos = [];
  {
    const edif = [], azoteas = [], calles = [];
    DIST.forEach(([cx, cz], d) => {
      calles.push({ geo: box(4.3, .05, 3.5), m: matriz(cx, .45, cz), color: 0x6d6a63 });
      const alto = d === 1 ? 2.6 : d === 2 ? 1.5 : d === 4 ? 1.5 : 1;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        if (R() < .06) continue; const w = .5 + R() * .34, prof = .5 + R() * .3, h = .35 + R() * R() * alto * 1.5 + (d === 1 && R() < .4 ? .8 : 0);
        const x = cx - 1.53 + i * 1.02 + (R() - .5) * .16, z = cz - 1.05 + j * 1.05 + (R() - .5) * .14;
        edif.push([x, z, w, h, prof, d]);
        if (h < .8) azoteas.push({ geo: new THREE.ConeGeometry(.72, .3, 4).rotateY(Math.PI / 4), m: matriz(x, .47 + h + .15, z, 0, 0, 0, w, 1, prof), color: [0xa8432b, 0x8a5a3a, 0x6d7a80][Math.floor(R() * 3)] });
        else { azoteas.push({ geo: box(1, 1, 1), m: matriz(x, .47 + h + .04, z, 0, 0, 0, w + .05, .08, prof + .05), color: 0x8f9296 }); if (R() < .6) azoteas.push({ geo: box(1, 1, 1), m: matriz(x + (R() - .5) * w * .4, .47 + h + .16, z, 0, 0, 0, .16, .18, .16), color: 0x5a6064 }); }
      }
      for (let i = -2; i <= 2; i++) for (const s of [-1.62, -.52, .52, 1.62]) faroles.push([cx + i * 1.02, .68, cz + s, d]);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaPunto(), color: 0xffaa44, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); halo.position.set(cx, .53, cz); halo.renderOrder = 2; escena.add(halo); halos.push(halo);
    });
    const g = grupo('ciudad');
    pon(unir(calles), std(0xffffff, { vertexColors: true, roughness: .9 }), 0, 0, 0, g);
    pon(unir(azoteas), std(0xffffff, { vertexColors: true, roughness: .6 }), 0, 0, 0, g);
    const bg = box(1, 1, 1).translate(0, .5, 0); bg.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(edif.map(e => e[5])), 1));
    const muro = std(0xffffff, { roughness: .55, metalness: .1 });
    muro.onBeforeCompile = s => {
      s.uniforms.uOn = uOn; s.uniforms.uDia = uDia;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aB;varying vec3 vP,vN;varying float vB;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vN=normal;vB=aB;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uOn[${BARRIOS}],uDia;varying vec3 vP,vN;varying float vB;float hz(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float on=uOn[int(vB+.5)];diffuseColor.rgb*=mix(.28,1.,clamp(on,0.,1.));
        if(abs(vN.y)<.5){vec2 q=vec2((abs(vN.x)>.5?vP.z:vP.x)*6.2,(vP.y-.52)*5.2);vec2 f=fract(q),c=floor(q);float v=step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.8);
        float r=hz(vec3(c,vB+floor(vP.x*1.3)));float luz=step(r,.86)*uOn[int(vB+.5)];
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.06,.1),v);vec3 w=mix(vec3(1.,.62,.24),vec3(1.,.86,.55),hz(vec3(c.yx,2.)));if(hz(vec3(c,7.))>.88)w=vec3(.6,.8,1.);
        totalEmissiveRadiance+=w*v*luz*(1.55-uDia*.65)*(.6+.6*hz(vec3(c,3.)));totalEmissiveRadiance+=vec3(.9,.55,.2)*on*.05*(1.-uDia*.6);}`);
    };
    const pal = [0xd8d0c0, 0xbfc8ce, 0xcfa58a, 0x9fb0b8, 0xe4ddd0, 0xb7a78e];
    const im = instancias(bg, muro, edif.length, i => { const [x, z, w, h, p] = edif[i]; return matriz(x, .47, z, 0, 0, 0, w, h, p); }); colorear(im, (i, c) => c.set(pal[Math.floor(R() * pal.length)]).multiplyScalar(.72 + R() * .25)); im.frustumCulled = false; g.add(im);
    // palmeras y parque
    const hoja = []; for (let k = 0; k < 7; k++) hoja.push({ geo: new THREE.ConeGeometry(.09, .55, 4).translate(0, .27, 0).scale(1, 1, .25), m: matriz(0, .72, 0, 0, k * .9, 1.75), color: 0x3f8a2a }); hoja.push({ geo: cil(.025, .045, .75, 6).translate(0, .37, 0), color: 0x8a7a5a });
    escena.add(instancias(unir(hoja), std(0xffffff, { vertexColors: true }), 26, i => matriz(-.5 + R() * 15, .45, i < 13 ? 2.55 + R() * .2 : 11.8 + R() * .5, 0, R() * 6, 0, .8 + R() * .5)));
  }
  const farolM = new THREE.MeshBasicMaterial({ color: 0xffffff }), farolIm = instancias(new THREE.SphereGeometry(.045, 6, 5), farolM, faroles.length, i => matriz(faroles[i][0], faroles[i][1], faroles[i][2]), { sombra: false }); farolIm.frustumCulled = false; colorear(farolIm, (i, c) => c.set(0x222222)); escena.add(farolIm);
  escena.add(instancias(cil(.012, .018, .22, 5), metal, faroles.length, i => matriz(faroles[i][0], faroles[i][1] - .12, faroles[i][2]), { sombra: false }));
  // autos en las avenidas
  const NA = 18, autos = new THREE.InstancedMesh(unir([{ geo: box(.3, .09, .15), m: matriz(0, .07, 0) }, { geo: box(.15, .08, .13), m: matriz(-.02, .15, 0), color: 0x9ab0c0 }]), std(0xffffff, { vertexColors: true, roughness: .3, metalness: .3 }), NA); autos.castShadow = true; autos.frustumCulled = false; colorear(autos, (i, c) => c.set([0xd84a34, 0x2a6fb0, 0xf0c23a, 0xe8e6e0, 0x3d8c5a][i % 5])); escena.add(autos);
  pon(box(15, .03, .45), std(0x33363a, { roughness: .8 }), 7, .47, 7.2); const raya = []; for (let x = 0; x < 14.4; x += .6) raya.push({ geo: box(.28, .01, .035), m: matriz(x, .495, 7.2), color: 0xf2d060 }); pon(unir(raya), std(0xffffff, { vertexColors: true }), 0, 0, 0, escena, false);

  // ——— Nubes, lluvia, viento y aves ———
  const nubeM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false, emissive: 0x404a55, transparent: true, opacity: .62, depthWrite: false });
  const bolas = []; for (let k = 0; k < 5; k++) { const cx = -17 + k * 3.1 + R() * 1.5, cz = -11 + R() * 5, cy = 7.4 + R() * 1.2; for (let i = 0; i < 26; i++) { const u = (R() - .5) * 2, q = 1 - u * u; bolas.push([cx + u * 1.9, cy + R() * q * .55, cz + (R() - .5) * 1.3, .18 + q * (.22 + R() * .34), k]); } }
  const nubes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), nubeM, bolas.length); nubes.frustumCulled = false; escena.add(nubes);
  const NG = 420, gotas = new Float32Array(NG * 6), gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.BufferAttribute(gotas, 3)); const gS = Array.from({ length: NG }, () => [-18 + R() * 15, R() * 6, -12 + R() * 8, 7 + R() * 3]);
  const lluviaL = new THREE.LineSegments(gG, new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: .42, depthWrite: false })); lluviaL.frustumCulled = false; escena.add(lluviaL);
  const NS = 60, estelas = new Float32Array(NS * 6), eC = new Float32Array(NS * 6), eG = new THREE.BufferGeometry(); eG.setAttribute('position', new THREE.BufferAttribute(estelas, 3)); eG.setAttribute('color', new THREE.BufferAttribute(eC, 3));
  const eS = Array.from({ length: NS }, () => [R() * 26 - 10, 3.5 + R() * 6, -14 + R() * 10, R()]);
  const viento = new THREE.LineSegments(eG, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); viento.frustumCulled = false; escena.add(viento);
  const ave = new THREE.BufferGeometry(); ave.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, 0, 0, -.06, .36, .05, -.05, 0, 0, -.06, 0, 0, .06, -.36, .05, -.05], 3)); ave.computeVertexNormals();
  const aves = instancias(ave, std(0xf2f0ea, { side: THREE.DoubleSide }), 9, () => matriz(), { sombra: false }); aves.frustumCulled = false; escena.add(aves);
  const mot = polvo(160, [34, 8, 22], 0xffe9c0, .04, .25); escena.add(mot);

  // ——— Rótulos de potencia ———
  const chips = {};
  const chip = (id, x, y, z, color) => { const t = lienzo(320, 128, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.position.set(x, y, z); s.scale.set(3, 1.2, 1); s.renderOrder = 10; escena.add(s); let antes; chips[id] = { s, poner(a, b, c = color) { if (antes === a + b + c) return; antes = a + b + c; const g = t.userData.g; g.clearRect(0, 0, 320, 128); g.fillStyle = 'rgba(10,22,34,.78)'; g.beginPath(); g.roundRect(6, 8, 308, 112, 28); g.fill(); g.fillStyle = c; g.fillRect(28, 108, 264, 6); g.textAlign = 'center'; g.font = '600 34px Figtree, sans-serif'; g.fillStyle = '#d5e3ee'; g.fillText(a, 160, 47, 290); g.font = '800 50px Figtree, sans-serif'; g.fillStyle = c; g.fillText(b, 160, 99, 290); t.needsUpdate = true; } }; };
  chip('hidro', -12.6, 5.4, -1.4, '#59c2ff'); chip('eolica', 14.6, 7.8, -8, '#7dffd0'); chip('solar', SOLAR[0] + 3.4, 2.6, SOLAR[1] - 1.6, '#ffd23a'); chip('termica', TERM[0] - 2.6, 3.3, TERM[1] + .6, '#ff8a55'); chip('ciudad', 7, 2.6, 13.4, '#ffe6a0');

  // ——— Cámaras, puntos e historia ———
  const camaras = {
    inicio: { get pos() { return esc.w < esc.h ? [-.6, 22, 22] : [-1.2, 17.5, 29]; }, mira: [-1, 1.2, -1.4], get fov() { return esc.w < esc.h ? 54 : 40; }, ampMax: 1.75 }, solar: { pos: [14.5, 6.2, 8.2], mira: [9.8, .7, -.6], fov: 40 }, eolica: { pos: [3.5, 7.6, 4.5], mira: [9.4, 6, -10], fov: 44 },
    presa: { pos: [-3.6, 6.4, 7.4], mira: [-10.6, 1.9, -3.4], fov: 42 }, ciudad: { pos: [13.5, 7.5, 19], mira: [6.4, 1.1, 7], fov: 40 }, termica: { pos: [-9, 5.4, 13.5], mira: [-14.4, 2.2, 5], fov: 40 }
  };
  const puntos = [
    { id: 'panel', n: 'Paneles solares', p: [SOLAR[0] - 2, 1.5, SOLAR[1] + 1], cam: 'solar' }, { id: 'turbina', n: 'Aerogeneradores', p: () => [LOMAS[1][0], alt(...LOMAS[1]) + 4.7, LOMAS[1][1] + .5], cam: 'eolica' },
    { id: 'presa', n: 'Presa hidroeléctrica', p: [PX - 2.4, 3.6, PRESA_Z + .6], cam: 'presa' }, { id: 'termica', n: 'Planta térmica', p: [TERM[0], 3.3, TERM[1] + 1], cam: 'termica' }, { id: 'ciudad', n: 'Ciudad', p: [3.2, 3, 10], cam: 'ciudad' }
  ];
  const hist = []; const muestra = () => ({ s: bal.pSolar, e: bal.pEolica, h: bal.pHidro, t: bal.pTermica, d: bal.demandaMW }); for (let i = 0; i < 90; i++) hist.push(muestra());

  // ——— Cielo según el Sol ———
  const LUZ = [ // noche, atardecer, día
    { a: 0x030917, b: 0x1c3054, cs: 0x334a80, k: 1, L: 0x8fa8e8, I: .75, h: .42, env: .16, fog: 0x1a2a48, y: .45, n: .25, e: .9 },
    { a: 0x28508c, b: 0xf2a066, cs: 0xff9a4a, k: 1, L: 0xffa860, I: 2.7, h: .6, env: .42, fog: 0xc79a86, y: .28, n: .65, e: 0 },
    { a: 0x2f74c2, b: 0xc9e2ee, cs: 0xfff0d0, k: 1.05, L: 0xfff0d6, I: 3.5, h: .95, env: .75, fog: 0xbdd6e4, y: .72, n: .7, e: 0 }];
  const ca = C(0), cb = C(0); let solV = val.sol, vientoV = val.viento, lluviaV = val.lluvia, hidroV = val.hidro, termV = val.termica;
  function luces() {
    const s = solV, i = s < .4 ? 0 : 1, k = s < .4 ? suave(0, .4, s) : suave(.4, 1, s), A = LUZ[i], B = LUZ[i + 1], m = (p) => mez(A[p], B[p], k), col = (p, dst) => dst.setHex(A[p]).lerp(cb.setHex(B[p]), k);
    col('a', uC.a.value); col('b', uC.b.value); col('cs', uC.cs.value); uC.k.value = m('k'); uC.e.value = m('e'); uC.n.value = mez(m('n'), 1, lluviaV * .7);
    const gris = lluviaV * .35; uC.a.value.lerp(ca.setHex(0x44505c).multiplyScalar(.2 + s), gris); uC.b.value.lerp(ca.setHex(0x8a98a4).multiplyScalar(.2 + s), gris);
    const y = m('y'), sol = V(-.62, y, .5).normalize(); uC.s.value.copy(V(s < .15 ? .35 : -.55, Math.max(.05, y - .2), -.75).normalize());
    L.position.copy(sol).multiplyScalar(40); col('L', L.color); L.intensity = m('I') * (1 - gris * .6); hemi.intensity = m('h'); escena.environmentIntensity = m('env'); col('fog', escena.fog.color);
    uDia.value = s; uSol.value = s; uSolA.value = s; lluviaL.material.opacity = .14 + .3 * s; nubeM.emissive.setHex(0x404a55).multiplyScalar(.15 + s); nubeM.color.setScalar((.95 - lluviaV * .45) * (.35 + .65 * s));
  }

  let encendidos = barriosEncendidos(bal), antesN = Math.floor(encendidos + .001), saludo = false, relojH = 0, antesVivo = bal.encendida, fAgua = 0;
  const actualizar = () => { bal = balance(val); };
  const NC = C(0);
  function escenaViva(dt, t) {
    tiempo.value = t; const k = 1 - Math.exp(-dt * 2.2);
    solV += (val.sol - solV) * k; vientoV += (val.viento - vientoV) * k; lluviaV += (val.lluvia - lluviaV) * k; hidroV += (val.hidro - hidroV) * k; termV += (val.termica - termV) * k;
    luces(); dom.userData.u.t.value = t * (1 + vientoV * .4); mot.userData.u.t.value = t;
    // barrios
    const meta = barriosEncendidos(bal); encendidos += lim(meta - encendidos, -dt * 3.5, dt * 2.2);
    for (let i = 0; i < BARRIOS; i++) { let f = lim(encendidos - i, 0, 1); const parcial = f > .02 && f < .98; const on = parcial ? f * (.35 + .25 * Math.sin(t * 13 + i) * Math.sin(t * 7.3)) : f > .5 ? 1 : 0; uOn.value[i] = on; halos[i].material.opacity = Math.max(0, on) * (.62 - .4 * solV); }
    faroles.forEach((q, i) => { const on = uOn.value[q[3]]; farolIm.setColorAt(i, on > .02 ? NC.set(0xffc060).multiplyScalar(.4 + on * 2.6) : NC.set(0x20252a)); }); farolIm.instanceColor.needsUpdate = true;
    const n = Math.floor(encendidos + .02); if (n !== antesN) { if (saludo) audio.efecto(n > antesN ? 'clic' : 'toque'); antesN = n; }
    // líneas
    for (const l of lineas) {
      const mw = l.id[0] === 'd' ? uOn.value[+l.id[1]] * 35 : bal[l.id]; const nv = mw < .5 ? 0 : Math.min(l.n, Math.max(2, Math.round(mw / (l.id[0] === 'd' ? 5 : 6))));
      l.f = (l.f + dt * 3.2 / l.largo) % 1;
      for (let i = 0; i < l.n; i++) { if (i >= nv) { l.im.setMatrixAt(i, matriz(0, -99, 0)); continue; } const u = (l.f + i / nv) % 1, p = l.camino.getPointAt(u); const r = l.id[0] === 'd' ? .045 : .07; l.im.setMatrixAt(i, matriz(p.x, p.y, p.z, 0, 0, 0, r)); } l.im.instanceMatrix.needsUpdate = true;
    }
    // presa y río
    const q = hidroV * (.25 + .75 * lluviaV); chorros[0].uniforms.q.value = q; uCorr.value = (fAgua += dt * (.15 + q * 1.4));
    embalse.position.y = 1.35 + lluviaV * 1.35 + Math.sin(t * .8) * .01;
    for (let i = 0; i < 60; i++) { const f = (t * 1.3 + i * .137) % 1, x = PX + ((i * .618) % 1 - .5) * 2.4, z = PRESA_Z + 1.85 + f * 1.1 * ((i * .33) % 1 + .4), r = q > .03 ? (.06 + (i % 5) * .02) * (1 - f) * (.4 + q * 1.4) : 0; espuma.setMatrixAt(i, matriz(x, NIVEL_RIO + Math.sin(Math.PI * f) * .3 * q, z, 0, 0, 0, r)); } espuma.instanceMatrix.needsUpdate = true;
    // aerogeneradores
    const nT = Math.round(val.eolica * turbinas.length), corte = vientoV >= V_CORTE - .2;
    turbinas.forEach((tb, i) => {
      const activo = i < nT; tb.maq.visible = activo; const wm = !activo || corte || vientoV < V_MIN ? 0 : .5 + Math.min(vientoV, 12) * .3;
      tb.w += (wm - tb.w) * (1 - Math.exp(-dt * (wm ? .9 : 1.6))); if (Math.abs(tb.w) < .01 && !wm) tb.w = 0; tb.rotor.rotation.z -= tb.w * dt * (1 + (i % 3) * .04);
      tb.pluma += ((corte ? 1 : 0) - tb.pluma) * k; tb.palas.forEach(p => p.rotation.y = tb.pluma * 1.45);
      tb.foco.material.emissiveIntensity = corte && activo ? (Math.sin(t * 6) > 0 ? 6 : .2) : Math.sin(t * 2.2 + i) > .93 ? 4 : 0;
    });
    // paneles
    const nP = Math.round(val.solar * 40); panelIm.count = marcoIm.count = posteIm.count = nP;
    // térmica
    horno.emissiveIntensity = termV * (2.4 + Math.sin(t * 11) * .3);
    const deriva = .25 + vientoV * .09, tono = .22 + .4 * solV;
    humo.forEach((q, i) => { const b = bocas[i % 2], f = (t * .14 + (i >> 1) / (NH / 2) + (i % 2) * .017) % 1, on = termV > .02 && ((i >> 1) * .618) % 1 < termV + .15; q.visible = on; if (!on) return; const d = (.45 + f * 1.9) * (.7 + termV * .45); q.position.set(b.x + f * f * deriva * 6 + Math.sin(i * 2.4 + t * .7) * f * .35, b.y + .15 + f * 3.4 / (1 + vientoV * .05), b.z + Math.cos(i * 1.7) * f * .4); q.scale.set(d, d, 1); q.material.rotation = i + t * .15; q.material.color.setRGB(tono, tono * .96, tono * .92); q.material.opacity = .85 * suave(0, .08, f) * suave(1, .45, f); });
    // nubes, lluvia y viento
    const dv = Math.sin(t * .05) * 1.2;
    bolas.forEach(([x, y, z, r, k2], i) => { const vis = k2 < 1 + Math.round(lluviaV * 4) ? 1 : 0; nubes.setMatrixAt(i, matriz(x + dv + Math.sin(t * .1 + k2) * .3, y, z, 0, 0, 0, r * vis * (1 + lluviaV * .35), r * .62 * vis, r * vis)); }); nubes.instanceMatrix.needsUpdate = true;
    const nG = Math.round(lluviaV > .05 ? lluviaV * NG : 0);
    for (let i = 0; i < nG; i++) { const s = gS[i]; const y = 7.2 - ((t * s[3] + s[1]) % 6.2), x = s[0] + (7.2 - y) * vientoV * .03; gotas.set([x, y, s[2], x - vientoV * .012, y + .34, s[2]], i * 6); } gG.setDrawRange(0, nG * 2); gG.attributes.position.needsUpdate = true;
    const nS = Math.round(lim(vientoV / 25, 0, 1) * NS);
    for (let i = 0; i < nS; i++) { const s = eS[i], x = ((s[0] + 12 + t * vientoV * .55 + s[3] * 30) % 32) - 10, y = s[1] + Math.sin(x * .6 + i) * .18, l = .3 + vientoV * .07, a = .28 * suave(-10, -6, x) * suave(22, 16, x); estelas.set([x - l, y - Math.sin(l) * .02, s[2], x, y, s[2]], i * 6); eC.set([0, 0, 0, a, a, a], i * 6); } eG.setDrawRange(0, nS * 2); eG.attributes.position.needsUpdate = eG.attributes.color.needsUpdate = true;
    for (let i = 0; i < 9; i++) { const a = t * (.12 + (i % 3) * .02) + i * 2.1, r = 3 + (i * 5) % 7; aves.setMatrixAt(i, matriz(-7 + Math.cos(a) * r, 5 + (i % 4) * .7 + Math.sin(a * 2) * .3, -3 + Math.sin(a) * r, 0, -a, Math.sin(t * 7 + i) * .2)); } aves.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NA; i++) { const dir = i % 2 ? 1 : -1, on = uOn.value[i % BARRIOS]; let x = ((i * 2.37 + dir * t * (.7 + (i % 4) * .15)) % 14.4 + 14.4) % 14.4; autos.setMatrixAt(i, matriz(x, .47, 7.2 + dir * .11, 0, dir > 0 ? 0 : Math.PI, 0)); } autos.instanceMatrix.needsUpdate = true;
    // rótulos
    chips.hidro.poner('Hidroeléctrica', `${fmt(bal.pHidro, 0)} MW`); chips.eolica.poner(val.viento >= V_CORTE ? 'Eólica: detenida' : val.viento < V_MIN ? 'Eólica: poco viento' : 'Eólica', `${fmt(bal.pEolica, 0)} MW`); chips.solar.poner(val.sol <= 0 ? 'Solar: es de noche' : 'Solar', `${fmt(bal.pSolar, 0)} MW`); chips.termica.poner('Térmica', `${fmt(bal.pTermica, 0)} MW`);
    chips.ciudad.poner(bal.encendida ? (bal.sobra > 5 ? `Sobran ${fmt(bal.sobra, 0)} MW` : 'Demanda cubierta') : `Faltan ${fmt(bal.falta, 0)} MW`, `${fmt(bal.generado, 0)} / ${fmt(bal.demandaMW, 0)} MW`, bal.encendida ? '#8dff9a' : '#ffb25a');
    for (const id in chips) { const q = chips[id].s, d = lim(q.position.distanceTo(esc.camara.position) * Math.tan(esc.camara.fov * Math.PI / 360) / 12.5, .3, 1.35); q.scale.set(3 * d, 1.2 * d, 1); }
    if ((relojH += dt) > .2) { relojH = 0; hist.push(muestra()); hist.shift(); }
    if (bal.encendida !== antesVivo) { antesVivo = bal.encendida; if (saludo) { audio.efecto(bal.encendida ? 'logro' : 'error'); avisar(bal.encendida ? '¡Toda la ciudad tiene luz! Ahora cuida que siga así cuando cambien el sol, el viento o la demanda.' : `Apagón parcial: faltan ${fmt(bal.falta, 0)} MW. La electricidad se produce en el mismo instante en que se usa.`, 5); } }
    if (!saludo && t > 1) { saludo = true; avisar('Cada barrio necesita su parte de la demanda. Los tamaños están comprimidos y las potencias son ilustrativas, no datos del sistema de Panamá.', 8); }
  }
  luces(); escenaViva(0, 0);
  const impacto = ray => { for (const id in grupos) for (const g of grupos[id]) if (ray.intersectObject(g, true)[0]) return id; };

  return {
    ambiente: 'canal', valores: val, camaras, puntos,
    controles: [
      { id: 'solar', t: 'r', n: 'Paneles solares instalados', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'eolica', t: 'r', n: 'Aerogeneradores instalados', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'hidro', t: 'r', n: 'Compuertas de la presa', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'termica', t: 'r', n: 'Planta térmica', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'sol', t: 'r', n: 'Sol (0 = noche)', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'viento', t: 'r', n: 'Viento', min: 0, max: 25, paso: .5, u: 'm/s', d: 1 },
      { id: 'lluvia', t: 'r', n: 'Lluvia', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'demanda', t: 'r', n: 'Demanda de la ciudad', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(id, v) {
      if (id === 'reiniciar') { Object.assign(val, INICIAL); audio.efecto('toque'); actualizar(); return true; }
      if (!(id in val)) return;
      val[id] = id === 'viento' ? lim(+v, 0, 25) : lim(+v, 0, 1); actualizar();
      if (id === 'viento' && val.viento >= V_CORTE) avisar('A 25 m/s los aerogeneradores se frenan y giran las palas para no romperse: producen 0.', 6);
    },
    estado: () => { const b = bal; return { ...val, pSolar: b.pSolar, pEolica: b.pEolica, pHidro: b.pHidro, pTermica: b.pTermica, generado: b.generado, demandaMW: b.demandaMW, cubierto: b.cubierto, renovable: b.renovable, co2: b.co2, encendida: b.encendida, sobra: b.sobra, falta: b.falta }; },
    lecturas: () => [['Generado / demanda', `${fmt(bal.generado, 0)} / ${fmt(bal.demandaMW, 0)} MW`], ['Demanda cubierta', `${fmt(Math.floor(bal.cubierto * 100 + .001), 0)} %` + (bal.sobra > 5 ? ` (sobran ${fmt(bal.sobra, 0)} MW)` : '')], ['Solar · Eólica', `${fmt(bal.pSolar, 0)} · ${fmt(bal.pEolica, 0)} MW`], ['Hidro · Térmica', `${fmt(bal.pHidro, 0)} · ${fmt(bal.pTermica, 0)} MW`], ['Renovable', `${fmt(bal.renovable, 0)} %`], ['CO₂ emitido', `${fmt(bal.co2, 0)} t/h`]],
    grafica: {
      titulo: 'Generación y demanda (MW)', leyenda: [['#59c2ff', 'hidro'], ['#7dffd0', 'eólica'], ['#ffd23a', 'solar'], ['#ff7a45', 'térmica'], ['#ffffff', 'demanda']],
      dibujar(g, w, h) {
        const tope = Math.max(400, ...hist.map(q => q.s + q.e + q.h + q.t)), X = i => 30 + i / (hist.length - 1) * (w - 36), Y = v => h - 8 - v / tope * (h - 16);
        g.clearRect(0, 0, w, h); g.font = '10px sans-serif'; g.fillStyle = '#9ab'; g.strokeStyle = 'rgba(255,255,255,.12)'; for (const v of [0, 200, 400]) { g.beginPath(); g.moveTo(30, Y(v)); g.lineTo(w - 6, Y(v)); g.stroke(); g.fillText(v, 5, Y(v) + 3); }
        const base = hist.map(() => 0);
        for (const [k, c] of [['h', '#59c2ff'], ['e', '#7dffd0'], ['s', '#ffd23a'], ['t', '#ff7a45']]) { g.fillStyle = c; g.globalAlpha = .82; g.beginPath(); hist.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(i), Y(base[i] + q[k]))); for (let i = hist.length - 1; i >= 0; i--) g.lineTo(X(i), Y(base[i])); g.fill(); hist.forEach((q, i) => base[i] += q[k]); }
        g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); hist.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(i), Y(q.d))); g.stroke(); g.lineWidth = 1;
      }
    },
    tocar(ray) { const id = impacto(ray); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!impacto(ray),
    sueloCamara: p => alt(p.x, p.z) + 1.2,
    foco: () => esc.orb.d, tick: escenaViva
  };
}
const LOMAS = [[5.6, -8.4], [7.7, -9.6], [9.9, -10.1], [12.1, -9.5], [14.2, -8.5], [16.2, -7.3]];
