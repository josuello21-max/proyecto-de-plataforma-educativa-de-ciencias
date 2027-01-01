// Gases: un globo aerostático sobre un valle panameño y un cilindro con pistón lleno de moléculas. PV = nRT.
import { azar, ruido, fbm, instancias, colorear, matriz, unir, lienzo, detallar, tubo, lim, mez, suave, fmt, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import { R as CTE, T_AMB, CARGA, RANGO, vrms, densidadAire, sustentacion, flota, subir, inicial, cambiar, volumen } from '../modelos/globo.js';

const NOM = { T: 'la temperatura', P: 'la presión', V: 'el volumen' };
const PX = 46, PZ = 14, HC = 4.4, RC = 1.6, NMOL = 180; // puesto del pistón; alto útil y radio del cilindro

export function crear({ THREE, escena, esc, audio, avisar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { ...inicial(), modo: 'globo', fijar: 'nada' };
  let altura = 0, quemadas = 0, fuego = 0, avisado = {};

  // ——— Luz de mañana ———
  const SOL = V(-.55, .52, .42).normalize();
  escena.fog = new THREE.FogExp2(0xb9d3e4, .0042);
  const domo = cielo({ cenit: 0x2a6cc4, horizonte: 0xd3e6ee, sol: SOL.toArray(), colSol: 0xffe2ae, nubes: .75, radio: 330 }); escena.add(domo); esc.camara.far = 800;
  escena.environment = esc.entorno({ arriba: 0x9cc4ee, abajo: 0x4a5a2c, luces: [[-12, 12, 9, 6, 6, 0xffe6bc, 7], [10, 5, -6, 5, 8, 0xbcd8ff, 1.5]], fuerza: .8 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xffe0ae, 3.4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -15, right: 15, top: 18, bottom: -12, near: 5, far: 90 }); L.shadow.bias = -.0005; L.shadow.normalBias = .04;
  escena.add(L, L.target, new THREE.HemisphereLight(0xcfe6ff, 0x566a30, .85));
  esc.bloom.strength = .3; esc.dof.uniforms.uAp.value = .22; esc.fin.uniforms.uVin.value = .45; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(1.03, 1, .96);

  const put = (g, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc6ccd3, metalness: 1, roughness: .28 }), negro = std(0x24262a, { roughness: .55, metalness: .4 }), laton = std(0xc9a45c, { metalness: 1, roughness: .3 });
  const maderaM = detallar(std(0x8a5c34, { roughness: .65 }), { escala: 1.2, estirar: [.4, 3, 3], color2: 0x563418, contraste: 1.5, relieve: .02 });

  // ═════ Valle ═════
  const rio = x => -30 + Math.sin(x * .05) * 11 + Math.sin(x * .13 + 2) * 4;
  const llano = (x, z) => 1 - suave(16, 30, Math.hypot(x, z)) * 1;
  const alt = (x, z) => {
    const r = Math.hypot(x * .85, z + 10), borde = suave(62, 125, r);
    let h = fbm(x * .035, z * .035) * 3.2 * (1 - llano(x, z)) + borde * (14 + 20 * Math.max(0, fbm(x * .018 + 4, z * .018) + .35)) + borde * Math.abs(fbm(x * .06, z * .06)) * 9;
    // cerro con perfil de montaña dormida, al fondo
    h += 20 * Math.exp(-(((x + 38) / 26) ** 2 + ((z + 88) / 14) ** 2)) + 12 * Math.exp(-(((x + 8) / 13) ** 2 + ((z + 92) / 12) ** 2));
    h -= 1.6 * Math.exp(-(((z - rio(x)) / 3) ** 2)) * (1 - borde);
    const dm = Math.hypot(x - PX, z - PZ); h = mez(h, .4, 1 - suave(7, 15, dm));
    return h;
  };
  const suelo = new THREE.PlaneGeometry(330, 330, 220, 220).rotateX(-Math.PI / 2);
  { const p = suelo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), pasto = C(0x5d8c2a), seco = C(0x97a03c), selva = C(0x24521f), tierra = C(0x8c6a42), arroz = C(0x9cba3e);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = alt(x, z); p.setY(i, h);
      c.copy(pasto).lerp(seco, suave(-.1, .35, fbm(x * .09, z * .09)));
      const parcela = ruido(Math.floor((x + z * .2) / 9) * 3.7, Math.floor(z / 7) * 5.1); if (Math.hypot(x, z) > 20 && h < 4) { if (parcela > .25) c.lerp(arroz, .8); else if (parcela < -.35) c.lerp(tierra, .75); }
      c.lerp(selva, suave(3, 11, h + fbm(x * .15, z * .15) * 4));
      c.lerp(tierra, Math.exp(-((Math.hypot(x, z) / 3.6) ** 4)) * .7);
      c.multiplyScalar(.86 + fbm(x * .5, z * .5) * .35); col.set([c.r, c.g, c.b], i * 3); }
    suelo.setAttribute('color', new THREE.BufferAttribute(col, 3)); suelo.computeVertexNormals(); }
  put(escena, suelo, detallar(std(0xffffff, { vertexColors: true, roughness: .96 }), { escala: 2.2, relieve: .06, extra: 'diffuseColor.rgb*=.78+.44*nD;' }), 0, 0, 0, false);
  // río
  { const P = [], I = [], n = 140; for (let i = 0; i <= n; i++) { const x = -75 + i / n * 150, z = rio(x); for (const s of [-1, 1]) P.push(x, -.55, z + s * 2.3); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); put(escena, g, new THREE.MeshPhysicalMaterial({ color: 0x3f8f9c, roughness: .08, metalness: .25, envMapIntensity: 1.6, side: THREE.DoubleSide }), 0, 0, 0, false); }
  const libre = (x, z, m = 0) => Math.hypot(x, z) > 13 + m && Math.hypot(x - PX, z - PZ) > 11 && Math.abs(z - rio(x)) > 3.5 && !(x > -8 && x < 24 && z > 0 && z < 40);
  // árboles
  const copa = (() => { const g = new THREE.SphereGeometry(1, 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + ruido(x * 2.5, y * 2.5, z * 2.5) * .45; p.setXYZ(i, x * k, y * k * .85, z * k); } g.computeVertexNormals(); return g; })();
  { const pos = []; let intento = 0; while (pos.length < 1500 && intento++ < 20000) { const a = R() * 6.283, r = 14 + Math.pow(R(), .8) * 100, x = Math.cos(a) * r, z = Math.sin(a) * r - 8; if (!libre(x, z)) continue; const h = alt(x, z); if (h < 2 && fbm(x * .07, z * .07) < .02 && R() < .93) continue; pos.push([x, h, z, .55 + R() * .75]); }
    const m = detallar(std(0xffffff, { roughness: .9 }), { escala: 2.4, relieve: .12, extra: 'diffuseColor.rgb*=.6+.8*nD;' });
    const im = instancias(copa, m, pos.length, i => { const [x, y, z, s] = pos[i]; return matriz(x, y + s * 1.05, z, 0, R() * 6, 0, s, s * (.85 + R() * .4), s); }, { sombra: false });
    colorear(im, (i, c) => c.set([0x2f6a25, 0x3f7f2c, 0x275a26, 0x588c2e, 0x1f4d24][Math.floor(R() * 5)]).multiplyScalar(.8 + R() * .45)); escena.add(im);
    // guayacanes en flor, salpicados
    const fl = instancias(copa, std(0xf4c61c, { roughness: .8, emissive: 0x2a1e00 }), 26, () => { let x, z; do { x = (R() - .5) * 90; z = -10 - R() * 55; } while (!libre(x, z)); return matriz(x, alt(x, z) + 1.3, z, 0, R() * 6, 0, .75 + R() * .4); }, { sombra: false }); escena.add(fl);
    const tr = instancias(new THREE.CylinderGeometry(.08, .14, 1, 5).translate(0, .5, 0), std(0x5a4028), 400, i => { const [x, y, z, s] = pos[i * 3]; return matriz(x, y - .1, z, 0, 0, 0, s, s * .8, s); }, { sombra: false }); escena.add(tr); }
  // palmas
  { const tronco = [], hojas = []; const penca = (() => { const P = [], I = [], n = 10; for (let i = 0; i <= n; i++) { const u = i / n, x = u * 2, y = Math.sin(u * 2.2) * .55 - u * u * .75, w = .34 * Math.sin(Math.PI * Math.min(.97, u * .9 + .06)) * (i % 2 ? 1 : .45); P.push(x, y - w * .35, -w, x, y, 0, x, y - w * .35, w); if (i < n) { const a = i * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
    for (const [x, z, h, inc] of [[-13, 3, 6.5, .5], [-15.5, 7, 5, -.4], [16, -8, 7, .6], [-19, -16, 6, .3], [22, -20, 5.5, -.5], [38, 8, 6.5, .45], [55, 6, 5, -.4], [35, -6, 5.8, .2], [-9, -19, 5, -.3]]) {
      const y = alt(x, z), top = [x + inc, y + h, z]; tronco.push({ geo: tubo([[x, y - .2, z], [x + inc * .2, y + h * .4, z], [x + inc * .6, y + h * .75, z], top], .17, 10, 7), color: 0x7b6444 });
      for (let i = 0; i < 9; i++) hojas.push({ geo: penca, m: new THREE.Matrix4().compose(V(...top), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * .7 + R() * .3, (i % 3) * .22 - .1, 'YZX')), V(1.35, 1.35, 1.35)), color: i % 2 ? 0x4c8a2a : 0x3b7426 }); }
    put(escena, unir(tronco), std(0xffffff, { vertexColors: true, roughness: .9 }), 0, 0, 0); put(escena, unir(hojas), std(0xffffff, { vertexColors: true, roughness: .6, side: THREE.DoubleSide }), 0, 0, 0); }
  // casas de techo rojo
  { const muros = [], techos = [], caja = new THREE.BoxGeometry(1, 1, 1), pir = new THREE.ConeGeometry(.82, .6, 4).rotateY(Math.PI / 4);
    for (const [x, z] of [[-22, -8], [-26, -13], [-19, -15], [24, -11], [28, -17], [-34, -40], [-30, -44], [16, -45], [21, -48], [12, -50], [38, -38], [-52, -12], [-46, -5]]) { const y = alt(x, z), w = 2 + R() * 1.4, ry = R() * 3;
      muros.push({ geo: caja, m: matriz(x, y + .7, z, 0, ry, 0, w, 1.4, w * .7), color: [0xf2e8d0, 0xe8f0f2, 0xf0d8b0][Math.floor(R() * 3)] }); techos.push({ geo: pir, m: matriz(x, y + 1.85, z, 0, ry, 0, w * 1.05, 1.5, w * .78), color: R() < .8 ? 0xb4432c : 0x8c6a50 }); }
    for (const l of [muros, techos]) put(escena, unir(l), std(0xffffff, { vertexColors: true, roughness: .75 }), 0, 0, 0, false); }
  // pasto cercano y flores
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.035, 0, 0, .035, 0, 0, 0, .34, .05], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, .2, 0, 1, .2, 0, 1, .2], 3));
    const im = instancias(g, std(0xffffff, { side: THREE.DoubleSide, roughness: .85 }), 16000, i => { const a = R() * 6.283, r = 2.6 + Math.pow(R(), .7) * 19, x = Math.cos(a) * r + 2, z = Math.sin(a) * r + 3; return matriz(x, alt(x, z), z, (R() - .5) * .6, R() * 6, (R() - .5) * .6, 1, .5 + R(), 1); }, { sombra: false }); colorear(im, (i, c) => c.set([0x6a9a2c, 0x82aa34, 0x527c24, 0xa8ac48][Math.floor(R() * 4)])); escena.add(im);
    const fl = instancias(new THREE.SphereGeometry(.06, 5, 4), std(0xffffff, { roughness: .6 }), 260, () => { const a = R() * 6.283, r = 3.5 + R() * 15, x = Math.cos(a) * r, z = Math.sin(a) * r + 3; return matriz(x, alt(x, z) + .22, z); }, { sombra: false }); colorear(fl, (i, c) => c.set([0xffffff, 0xf6d02c, 0xe8506a][i % 3])); escena.add(fl); }
  // cerca de madera
  { const l = [], post = new THREE.CylinderGeometry(.07, .09, 1, 6), riel = new THREE.BoxGeometry(1, .08, .05); for (let i = 0; i < 22; i++) { const a = 2.5 + i * .085, x = Math.cos(a) * 14, z = Math.sin(a) * -14, x2 = Math.cos(a + .085) * 14, z2 = Math.sin(a + .085) * -14, y = alt(x, z); l.push({ geo: post, m: matriz(x, y + .45, z), color: 0x8a6a44 }); for (const h of [.4, .75]) l.push({ geo: riel, m: matriz((x + x2) / 2, y + h, (z + z2) / 2, 0, Math.atan2(-(z2 - z), x2 - x), 0, Math.hypot(x2 - x, z2 - z), 1, 1), color: 0x9a7a50 }); } put(escena, unir(l), std(0xffffff, { vertexColors: true }), 0, 0, 0); }

  // ═════ Globo ═════
  const globo = new THREE.Group(); escena.add(globo);
  const NU = 128, NV = 56, GAJOS = 16, RM = 4.4, BOCA = 3.1, ALTO = 9.6;
  // perfil (radio, altura) desde la boca hasta la corona
  const perfil = new THREE.SplineCurve([[.85, 0], [1.6, 1], [2.9, 2.5], [4, 4.2], [4.4, 5.9], [4.15, 7.4], [3.3, 8.6], [1.9, 9.35], [.02, ALTO]].map(p => new THREE.Vector2(...p))).getPoints(NV);
  const envG = new THREE.BufferGeometry(); const envP = new Float32Array((NU + 1) * (NV + 1) * 3), envC = new Float32Array((NU + 1) * (NV + 1) * 3), envI = [];
  { const c = new THREE.Color(), colores = [0xd8271c, 0xfff2d6, 0xf2a80c, 0x14589c];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const gajo = Math.floor((i % NU) / NU * GAJOS), v = j / NV; c.set(colores[gajo % 4]);
      if (v > .33 && v < .43) c.set((Math.floor(i * 4 / NU * GAJOS / 2) + (v > .38 ? 1 : 0)) % 2 ? 0x178a5c : 0xfff2d6); if (v > .91) c.set(0xd8271c); if (v < .06) c.set(0x14589c);
      envC.set([c.r, c.g, c.b], (i * (NV + 1) + j) * 3); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; envI.push(a, b, a + 1, b, b + 1, a + 1); } }
  envG.setAttribute('position', new THREE.BufferAttribute(envP, 3)); envG.setAttribute('color', new THREE.BufferAttribute(envC, 3)); envG.setIndex(envI);
  const uLuz = { value: 0 };
  const telaM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, sheen: .5, sheenColor: C(0xffffff), clearcoat: .25, side: THREE.DoubleSide, envMapIntensity: .6 });
  telaM.onBeforeCompile = sh => { sh.uniforms.uLuz = uLuz; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vT;uniform float uLuz;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      float an=atan(vT.x,vT.z)/6.28318*${GAJOS}.;float cost=smoothstep(.028,0.,abs(fract(an+.5)-.5))+smoothstep(.05,0.,abs(fract(vT.y*1.15)-.5)*.87);diffuseColor.rgb*=(1.-.22*min(cost,1.))*(.93+.14*fbm(vT*5.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.55,.2)*uLuz*exp(-vT.y*.32)*1.3+(gl_FrontFacing?.07:.22));`); };
  const tela = put(globo, envG, telaM, 0, BOCA, 0); tela.frustumCulled = false;
  let forma = -1, ancho = 1;
  const inflar = (k, t = 0) => { // k: 0 flácido … 1 lleno (puede pasar un poco de 1)
    forma = k; const f = Math.min(1, k), ex = Math.max(0, k - 1); ancho = (.52 + .48 * f) * (1 + ex * .22);
    for (let i = 0; i <= NU; i++) { const a = i / NU * Math.PI * 2, lob = Math.abs(Math.sin(a * GAJOS / 2));
      for (let j = 0; j <= NV; j++) { const p = perfil[j], v = j / NV, fl = (1 - f) * Math.sin(Math.PI * Math.min(1, v * 1.05)), arruga = fl * (.13 * Math.sin(a * 9 + 2.2 * Math.sin(v * 7)) + .06 * Math.sin(a * 17 - v * 6) + .035 * Math.sin(v * 26 + a * 3) - .18);
        const r = p.x * mez(1, ancho, suave(0, .25, v)) * (1 + .055 * lob * suave(0, .15, v) * (1 - suave(.9, 1, v))) * (1 + arruga), y = p.y * (1 - (1 - f) * .16 * v) * (1 + ex * .06);
        envP.set([Math.sin(a) * r, y, Math.cos(a) * r], (i * (NV + 1) + j) * 3); } }
    envG.attributes.position.needsUpdate = true; envG.computeVertexNormals();
    // cose la junta del primer y último meridiano
    const n = envG.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j, b = NU * (NV + 1) + j, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } n.needsUpdate = true; };
  // canasta de mimbre, quemador y cuerdas
  const mimbre = lienzo(512, 256, (g, w, h) => { g.fillStyle = '#6d4620'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 16 - 16; x < w; x += 32) { const gr = g.createLinearGradient(x, y, x, y + 13); gr.addColorStop(0, '#d8a860'); gr.addColorStop(1, '#8a5a28'); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1, y + 1, 29, 12, 6); g.fill(); } });
  mimbre.wrapS = mimbre.wrapT = THREE.RepeatWrapping;
  const canastaM = std(0xffffff, { map: mimbre, roughness: .85, side: THREE.DoubleSide });
  put(globo, new THREE.CylinderGeometry(.95, .8, 1.05, 4, 1, true).rotateY(Math.PI / 4), canastaM, 0, .65, 0).scale.set(1.15, 1, 1.15);
  put(globo, new THREE.BoxGeometry(1.25, .08, 1.25), maderaM, 0, .14, 0);
  for (const [y, e] of [[1.2, .77], [.16, .65]]) put(globo, new THREE.TorusGeometry(e * 1.414, .07, 8, 4).rotateZ(Math.PI / 4).rotateX(Math.PI / 2), std(0x5a3418, { roughness: .6 }), 0, y, 0);
  // tripulantes
  for (const [x, z, camisa, gorra] of [[-.28, .1, 0xd83a2a, 0x202428], [.3, -.15, 0x2460b8, 0xe8e0d0]]) { put(globo, new THREE.CapsuleGeometry(.17, .45, 6, 14), std(camisa), x, 1.2, z); put(globo, new THREE.SphereGeometry(.15, 20, 14), std(0x9a6440), x, 1.72, z); put(globo, new THREE.SphereGeometry(.157, 20, 10, 0, 6.3, 0, 1.25), std(gorra), x, 1.745, z); }
  { const p = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { p.push({ geo: tubo([[x * .68, 1.2, z * .68], [x * .36, 2.35, z * .36]], .028, 1, 6), color: 0x30343a }); }
    for (let i = 0; i < GAJOS; i++) { const a = (i / GAJOS) * 6.283, q = Math.PI / 4 + Math.round((a - Math.PI / 4) / (Math.PI / 2)) * Math.PI / 2; p.push({ geo: tubo([[Math.sin(q) * .96, 1.22, Math.cos(q) * .96], [Math.sin(a) * .85, BOCA + .02, Math.cos(a) * .85]], .012, 1, 4), color: 0xd8ccb0 }); }
    put(globo, unir(p), std(0xffffff, { vertexColors: true })); }
  for (const x of [-.22, .22]) { put(globo, new THREE.CylinderGeometry(.14, .11, .24, 20), acero, x, 2.42, 0); put(globo, new THREE.TorusGeometry(.14, .02, 8, 24), laton, x, 2.55, 0).rotation.x = Math.PI / 2; }
  put(globo, new THREE.BoxGeometry(.85, .06, .1), negro, 0, 2.3, 0);
  for (const x of [-.75, .75]) put(globo, new THREE.CapsuleGeometry(.11, .5, 6, 14), std(0xb8c0c8, { metalness: .8, roughness: .35 }), x * .92, .75, .0);
  // sacos de lastre colgando
  for (const [x, z] of [[-.85, .45], [-.85, -.45], [.85, .45], [.85, -.45]]) { const s = put(globo, new THREE.SphereGeometry(.17, 14, 10), std(0xc2aa7c, { roughness: .95 }), x, .55, z); s.scale.y = 1.35; put(globo, new THREE.CylinderGeometry(.012, .012, .5, 5), negro, x, .97, z); }
  // llama
  const llamaU = { t: { value: 0 }, k: { value: 0 } };
  const llamaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: llamaU, vertexShader: `uniform float t,k;varying vec2 u;varying vec3 n,e;void main(){u=uv;vec3 p=position;float h=uv.y;p.x+=sin(t*23.+h*9.)*.05*h;p.z+=cos(t*19.+h*11.)*.05*h;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(p,1.);e=q.xyz;gl_Position=projectionMatrix*q;}`, fragmentShader: `uniform float t,k;varying vec2 u;varying vec3 n,e;${GLSL_RUIDO}
    void main(){float h=u.y,f=pow(abs(dot(normalize(n),normalize(e))),1.4),r=vnoise(vec3(u.x*14.,h*5.-t*9.,0.));vec3 c=mix(vec3(.3,.5,1.4),vec3(2.6,1.1,.18),smoothstep(0.,.3,h));c=mix(c,vec3(1.4,.3,.04),smoothstep(.55,1.,h));gl_FragColor=vec4(c,f*(1.-smoothstep(.35+r*.5,1.,h))*k);}` });
  const llamaG = torno([[.09, 0], [.17, .18], [.2, .45], [.14, .85], [.06, 1.2], [.001, 1.5]], 24);
  const llamas = [-.22, .22].map(x => { const m = put(globo, llamaG, llamaM, x, 2.55, 0, false); m.renderOrder = 6; return m; });
  const luzF = new THREE.PointLight(0xff8a30, 0, 16, 1.5); luzF.position.set(0, 3.1, 0); globo.add(luzF);
  // aire caliente que sube hacia la boca
  const chispa = (n, color, tam) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texturaPunto(), color, size: tam, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; return p; };
  const aire = chispa(90, 0xffa040, .2); globo.add(aire);
  // estacas y amarras
  const amarras = new THREE.Group(); escena.add(amarras);
  for (const [x, z] of [[-6.5, 3], [6.5, 3], [-5, -5], [5, -5]]) { put(amarras, tubo([[x, alt(x, z) + .3, z], [x * .52, 1.4, z * .52], [Math.sign(x) * .7, 1.2, Math.sign(z) * .7]], .02, 12, 5), std(0xd8ccb0), 0, 0, 0, false); put(amarras, new THREE.CylinderGeometry(.06, .03, .6, 6), maderaM, x, alt(x, z) + .2, z); }
  // furgoneta y personas mirando desde el campo
  { const van = new THREE.Group(); van.position.set(-9, alt(-9, -6), -6); van.rotation.y = .6; escena.add(van); put(van, new THREE.BoxGeometry(2.6, .9, 1.3), std(0x2f8f9a, { roughness: .35, metalness: .3 }), 0, .8, 0); put(van, new THREE.BoxGeometry(1.5, .65, 1.22), std(0xf2ece0, { roughness: .35 }), -.35, 1.55, 0); put(van, new THREE.BoxGeometry(1.2, .38, 1.25), std(0x1c3242, { roughness: .08, metalness: .6 }), -.35, 1.58, 0);
    for (const x of [-.85, .85]) for (const z of [-.66, .66]) put(van, new THREE.CylinderGeometry(.34, .34, .22, 18), negro, x, .34, z).rotation.x = Math.PI / 2;
    for (const [x, z, col] of [[6.5, -2, 0xf0b020], [7.4, -1.4, 0x8a3ab0], [-7, 1, 0x28904a]]) { const y = alt(x, z); put(escena, new THREE.CapsuleGeometry(.2, .65, 6, 12), std(col), x, y + .85, z); put(escena, new THREE.SphereGeometry(.17, 16, 12), std(0x8d5a3c), x, y + 1.5, z); put(escena, new THREE.CapsuleGeometry(.12, .4, 4, 8), std(0x2a3240), x, y + .25, z); } }
  // bandada
  const ave = new THREE.BufferGeometry(); ave.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .12, 0, 0, -.12, .8, .1, -.1, 0, 0, -.12, 0, 0, .12, -.8, .1, -.1], 3)); ave.computeVertexNormals();
  const aves = instancias(ave, std(0x202830, { side: THREE.DoubleSide }), 9, () => matriz(), { sombra: false }); aves.frustumCulled = false; escena.add(aves);
  const mot = polvo(140, [24, 14, 18], 0xfff0d0, .04, .35); escena.add(mot);

  // ═════ Mirador con cilindro y pistón ═════
  const puesto = new THREE.Group(); const PY = alt(PX, PZ); puesto.position.set(PX, PY, PZ); escena.add(puesto);
  for (let i = -5; i <= 5; i++) put(puesto, new THREE.BoxGeometry(.956, .18, 7), maderaM, i * .96, .12, 0);
  for (let i = -5; i <= 5; i += 2) { if (i === 0) continue; put(puesto, new THREE.BoxGeometry(.14, 1.1, .14), maderaM, i * .96, .75, -3.35); }
  put(puesto, new THREE.BoxGeometry(10.6, .12, .16), maderaM, 0, 1.3, -3.35);
  const Y0 = 1.75; // fondo del cilindro sobre las tablas
  // trípode y mechero
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52; put(puesto, tubo([[Math.cos(a) * 2.05, .2, Math.sin(a) * 2.05], [Math.cos(a) * 1.65, Y0 - .15, Math.sin(a) * 1.65]], .07, 1, 8), negro, 0, 0, 0); }
  put(puesto, new THREE.TorusGeometry(1.7, .07, 10, 64), negro, 0, Y0 - .16, 0).rotation.x = Math.PI / 2;
  const placa = std(0x55585e, { metalness: .85, roughness: .4, emissive: 0 }); put(puesto, new THREE.CylinderGeometry(RC + .16, RC + .16, .16, 64), placa, 0, Y0 - .09, 0);
  put(puesto, torno([[0, 0], [.55, 0], [.5, .14], [.16, .24], [.13, .75], [.2, .82], [.2, .95], [0, .95]], 32), laton, 0, .21, 0);
  const llamaP = put(puesto, llamaG, llamaM, 0, 1.12, 0, false); llamaP.scale.set(1.3, .42, 1.3); llamaP.renderOrder = 6;
  const luzP = new THREE.PointLight(0xff8a30, 0, 7, 1.5); luzP.position.set(0, 1.35, .3); puesto.add(luzP);
  // cilindro de vidrio
  const vm = vidrio(0xe6f6ff, .05);
  const cil = put(puesto, new THREE.CylinderGeometry(RC, RC, HC + .4, 72, 1, true), vm, 0, Y0 + (HC + .4) / 2, 0, false); cil.renderOrder = 8;
  for (const y of [0, HC + .4]) put(puesto, new THREE.TorusGeometry(RC + .02, .07, 10, 72), acero, 0, Y0 + y, 0).rotation.x = Math.PI / 2;
  // pistón con pesas
  const piston = new THREE.Group(); puesto.add(piston);
  put(piston, new THREE.CylinderGeometry(RC - .04, RC - .04, .22, 64), acero, 0, .11, 0); put(piston, new THREE.TorusGeometry(RC - .05, .035, 8, 72), negro, 0, .11, 0).rotation.x = Math.PI / 2;
  put(piston, new THREE.CylinderGeometry(.1, .1, 1.5, 20), acero, 0, .95, 0); put(piston, new THREE.CylinderGeometry(.75, .75, .08, 40), acero, 0, .28, 0);
  const pesas = Array.from({ length: 6 }, (_, i) => put(piston, new THREE.CylinderGeometry(.62 - i * .02, .62 - i * .02, .16, 40), i % 2 ? negro : laton, 0, .4 + i * .17, 0));
  put(piston, new THREE.SphereGeometry(.17, 24, 16), std(0xc23b2a, { roughness: .3 }), 0, 1.75, 0);
  const pernos = new THREE.Group(); puesto.add(pernos);
  for (const s of [-1, 1]) { const p = put(pernos, new THREE.CylinderGeometry(.08, .08, .6, 12), std(0xe8b020, { metalness: .7, roughness: .35, emissive: 0x3a2a00 }), s * (RC + .12), 0, 0); p.rotation.z = Math.PI / 2; put(pernos, new THREE.SphereGeometry(.15, 16, 12), std(0xd0342a), s * (RC + .45), 0, 0); }
  // regla de volumen
  let escalaV = 60, dibujada = 0;
  const reglaT = lienzo(192, 1024, () => { });
  const pintarRegla = () => { if (dibujada === escalaV) return; dibujada = escalaV; const { g, c } = reglaT.userData, w = c.width, h = c.height; g.fillStyle = '#f2ecda'; g.fillRect(0, 0, w, h); g.fillStyle = '#23211d'; g.textBaseline = 'middle'; g.font = '800 52px Figtree, sans-serif';
    const paso = escalaV / 6; for (let k = 0; k <= 12; k++) { const y = h - 20 - k / 12 * (h - 110); g.fillRect(0, y - 3, k % 2 ? 36 : 62, 6); if (k % 2 === 0) g.fillText(Math.round(k / 2 * paso), 72, y); } g.fillText('litros', 24, 38); reglaT.needsUpdate = true; };
  { const m = put(puesto, new THREE.PlaneGeometry(.56, HC * 1024 / (1024 - 110)), std(0xffffff, { map: reglaT, roughness: .7 }), -RC - .45, 0, .2); m.position.y = Y0 - HC * 20 / 914 + HC * 1024 / 914 / 2; m.rotation.y = .12; }
  // manómetro y termómetro
  const PMAX = 3.5, gauge = new THREE.Group(); gauge.position.set(RC + 1.55, 2.5, .5); gauge.rotation.y = -.2; puesto.add(gauge);
  const dialT = lienzo(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#f4eedc'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#1d1b17'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k <= 35; k++) { const a = Math.PI * (.75 + 1.5 * k / 35), big = k % 5 === 0; g.lineWidth = big ? 8 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 232, c + Math.sin(a) * 232); g.lineTo(c + Math.cos(a) * (big ? 188 : 210), c + Math.sin(a) * (big ? 188 : 210)); g.stroke(); if (k % 10 === 0) { g.font = '700 52px Figtree,sans-serif'; g.fillText(k / 10, c + Math.cos(a) * 146, c + Math.sin(a) * 146); } } g.font = '800 58px Figtree,sans-serif'; g.fillText('atm', c, c + 140); g.font = '600 34px Figtree,sans-serif'; g.fillText('PRESIÓN', c, c - 70); });
  put(gauge, new THREE.CircleGeometry(.72, 64), std(0xffffff, { map: dialT, roughness: .5 }), 0, 0, .14, false);
  put(gauge, new THREE.CylinderGeometry(.8, .8, .26, 64), laton).rotation.x = Math.PI / 2; put(gauge, new THREE.TorusGeometry(.76, .06, 16, 72), laton, 0, 0, .14);
  const aguja = new THREE.Group(); aguja.position.z = .17; gauge.add(aguja); put(aguja, new THREE.ConeGeometry(.04, .7, 8).translate(0, .25, 0), std(0xc0281c), 0, 0, 0, false); put(gauge, new THREE.SphereGeometry(.07, 20, 12), negro, 0, 0, .18);
  put(puesto, new THREE.CylinderGeometry(.08, .08, 1.5, 16), laton, RC + 1.55, .95, .5); put(puesto, tubo([[RC + .05, Y0 + .12, .3], [RC + .6, Y0 - .3, .7], [RC + 1.55, 1.5, .5]], .06, 30, 8), negro, 0, 0, 0);
  const termo = new THREE.Group(); termo.position.set(-RC - 1.75, .2, .6); puesto.add(termo);
  put(termo, new THREE.BoxGeometry(.68, 3.7, .1), std(0xf2ecda, { roughness: .7 }), 0, 1.85, -.08);
  const merc = put(termo, new THREE.CylinderGeometry(.07, .07, 1, 16).translate(0, .5, 0), std(0xe02818, { emissive: 0x50100a, roughness: .3 }), 0, .5, .05, false);
  put(termo, new THREE.SphereGeometry(.17, 24, 16), merc.material, 0, .45, .05);
  put(termo, new THREE.CapsuleGeometry(.12, 2.9, 6, 16), vm, 0, 2.03, .05, false).renderOrder = 7;
  { const t = lienzo(96, 768, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#2a2018'; g.font = '800 44px Figtree,sans-serif'; g.textBaseline = 'middle'; for (let K = 250; K <= 450; K += 25) { const y = h - 24 - (K - 250) / 200 * (h - 48); g.fillRect(0, y - 2, K % 50 ? 14 : 26, 5); if (K % 50 === 0) g.fillText(K, 30, y, 60); } }); const p = put(termo, new THREE.PlaneGeometry(.34, 2.72), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), .36, .5 + 1.3, .02, false); p.renderOrder = 9; }

  // moléculas
  const molM = new THREE.MeshPhysicalMaterial({ roughness: .25, clearcoat: 1, envMapIntensity: 1 }); molM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.35;'); };
  const RM_ = .095, mols = new THREE.InstancedMesh(new THREE.SphereGeometry(RM_, 16, 12), molM, NMOL); mols.frustumCulled = false; puesto.add(mols);
  const X = new Float32Array(NMOL * 3), W = new Float32Array(NMOL * 3), rad = RC - RM_ - .03;
  { for (let i = 0; i < NMOL; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * rad; X.set([Math.cos(a) * r, R() * 1.4 + RM_, Math.sin(a) * r], i * 3); const u = R() * 2 - 1, f = R() * 6.283, q = Math.sqrt(1 - u * u), m = .55 + R() * .9; W.set([q * Math.cos(f) * m, u * m, q * Math.sin(f) * m], i * 3); mols.setColorAt(i, C(0xffffff)); } }
  const destellos = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xbfeaff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.scale.setScalar(.38); puesto.add(s); return { s, v: 0 }; });
  let idest = 0, tSon = 0;
  const destello = (x, y, z) => { const d = destellos[idest = (idest + 1) % destellos.length]; d.s.position.set(x, y, z); d.v = .8; };
  const etiq = lienzo(512, 96, () => { }), rot = new THREE.Sprite(new THREE.SpriteMaterial({ map: etiq, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); rot.scale.set(3.2, .6, 1); rot.position.set(0, Y0 + HC + 1.15, 0); rot.renderOrder = 30; puesto.add(rot); let texto = '';
  const pintarRot = txt => { if (txt === texto) return; texto = txt; const { g, c } = etiq.userData; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(10,24,36,.84)'; g.beginPath(); g.roundRect(4, 8, 504, 80, 38); g.fill(); g.fillStyle = '#ffe9b8'; g.font = '800 46px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 50, 480); etiq.needsUpdate = true; };

  // ═════ Cámaras, controles, lógica ═════
  const vistaGlobo = () => ({ pos: [8, 6.6, 27], mira: [0, 7, 0], fov: 40, ampMax: 1.6 });
  const vistaPiston = () => ({ pos: [PX + 3.4, PY + 6.4, PZ + 14], mira: [PX, PY + 3.5, PZ], fov: 40, ampMax: 1.65 });
  const camaras = {
    inicio: vistaGlobo(),
    globo: { pos: [3.5, 3, 20], mira: [0, 6.2, 0], fov: 42 },
    piston: { pos: [PX + 1.2, PY + 4.8, PZ + 12], mira: [PX, PY + 3.4, PZ], fov: 40 },
    moleculas: { pos: [PX + .3, PY + 4.9, PZ + 8.6], mira: [PX, PY + 3.35, PZ], fov: 40 }
  };
  let vista = 'inicio', segY = 0;
  const enGlobo = () => vista === 'globo' || vista === 'inicio' && val.modo === 'globo';
  const alturaY = h => 30 * (1 - Math.exp(-h / 2600));
  const alturaPiston = () => HC * Math.min(1, val.V / escalaV);
  const ajustarEscala = () => { for (const e of [60, 120, 240, 600]) if (val.V <= e * (e === escalaV ? 1.001 : .85)) { escalaV = e; return; } escalaV = 600; };

  const aplicar = (id, v) => {
    const r = cambiar(val, id, +v, val.fijar);
    if (r.motivo === 'fijo') { audio.efecto('error'); avisar(`Ahora ${NOM[id]} está fija. Cambia «Dejar fijo» para moverla.`, 4); return false; }
    Object.assign(val, r.gas); ajustarEscala();
    if (r.motivo === 'limite') { audio.efecto('error'); avisar('Con el volumen fijo, el recipiente llegó al límite de presión o temperatura.', 4); }
    return true;
  };
  function quemar() {
    if (val.fijar === 'T') { audio.efecto('error'); return avisar('La temperatura está fija: el baño térmico se lleva el calor. Cambia «Dejar fijo».', 4); }
    if (val.T >= RANGO.T[1]) { audio.efecto('error'); return avisar('Ya está a la temperatura máxima de la tela: 450 K.', 3); }
    const antes = val.T; aplicar('T', val.T + 25); if (val.T > antes + .1) { quemadas++; fuego = 2.2; audio.efecto('chispa'); audio.efecto('compuerta'); }
  }
  const lecturasBase = () => [['Temperatura', `${fmt(val.T, 0)} K (${fmt(val.T - 273.15, 0)} °C)`], ['Presión', `${fmt(val.P, 2)} atm`], ['Volumen (muestra)', `${fmt(val.V, 1)} L · n = ${fmt(val.n, 1)} mol`]];
  inflar(lim(val.V / 40, 0, 1.25));
  let infl = val.V / 40, vT = val.T, hP = 0;
  ajustarEscala(); pintarRegla(); hP = alturaPiston();

  const m4 = new THREE.Matrix4(), col = new THREE.Color(), tono = new THREE.Color(), frio = C(0x2a6cf0), tibio = C(0x58e0b0), calido = C(0xffc030), caliente = C(0xff3418);

  return {
    ambiente: 'bosque', valores: val, camaras,
    puntos: [
      { id: 'quemador', n: 'Quemador', p: () => [.4, alturaY(altura) + 2.6, .4], cam: 'globo' },
      { id: 'aire', n: 'Aire caliente', p: () => [-2.6 * ancho, alturaY(altura) + BOCA + 5.4, 3.2 * ancho], cam: 'globo' },
      { id: 'molecula', n: 'Moléculas', p: () => [PX - .6, PY + Y0 + hP * .5, PZ + RC], cam: 'moleculas' },
      { id: 'manometro', n: 'Manómetro', p: [PX + RC + 1.55, PY + 3.4, PZ + .65], cam: 'piston' }
    ],
    controles: [
      { id: 'modo', t: 'o', n: 'Montaje', op: [['globo', 'Globo'], ['pistón', 'Pistón']] },
      { id: 'fijar', t: 'o', n: 'Dejar fijo', op: [['nada', 'Nada'], ['T', 'T'], ['P', 'P'], ['V', 'V']] },
      { id: 'T', t: 'r', n: 'Temperatura', min: 250, max: 450, paso: 1, u: 'K', d: 0 },
      { id: 'P', t: 'r', n: 'Presión', min: .2, max: 3, paso: .05, u: 'atm', d: 2 },
      { id: 'n', t: 'r', n: 'Cantidad de gas', min: .5, max: 3, paso: .1, u: 'mol', d: 1 },
      { id: 'quemar', t: 'b', n: 'Encender quemador', pri: 1 },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }
    ],
    poner(id, v) {
      if (id === 'reiniciar') { const cambia = val.modo !== 'globo'; Object.assign(val, inicial(), { modo: 'globo', fijar: 'nada' }); altura = 0; quemadas = 0; fuego = 0; avisado = {}; ajustarEscala(); audio.efecto('toque'); if (cambia) { camaras.inicio = vistaGlobo(); esc.ir(camaras.inicio); } return true; }
      if (id === 'quemar') return quemar();
      if (id === 'modo') { const m = v === 'pistón' ? 'pistón' : 'globo'; if (m === val.modo) return; val.modo = m; camaras.inicio = m === 'globo' ? vistaGlobo() : vistaPiston(); audio.efecto('toque'); esc.ir(camaras.inicio); return; }
      if (id === 'fijar') { val.fijar = ['T', 'P', 'V'].includes(v) ? v : 'nada'; audio.efecto('clic'); if (val.fijar !== 'nada' && !avisado[val.fijar]) { avisado[val.fijar] = true; avisar({ T: 'Temperatura fija: mueve la presión y mira el volumen (Boyle).', P: 'Presión fija: calienta el gas y mira el volumen (Charles).', V: 'Volumen fijo: los pernos traban el pistón. Calienta y mira la presión (Gay-Lussac).' }[val.fijar], 6); } return; }
      if (id === 'T' || id === 'P' || id === 'n') { if (+v === val[id]) return; if (aplicar(id, v) && id === 'P' && !avisado.p && val.modo === 'globo') { avisado.p = true; avisar('En el globo abierto, P es la presión del aire de dentro y de fuera.', 5); } }
    },
    estado: () => ({ T: val.T, P: val.P, V: val.V, n: val.n, modo: val.modo, fijar: val.fijar, pv: val.P * val.V, vrms: vrms(val.T), flota: flota(val.T, val.P), altura, quemadas }),
    lecturas() {
      if (val.modo === 'globo') { const s = sustentacion(val.T, val.P); return [...lecturasBase().slice(0, 2), ['Aire dentro / fuera', `${fmt(densidadAire(val.T, val.P), 2)} / ${fmt(densidadAire(T_AMB, val.P), 2)} kg/m³`], ['Puede levantar', `${fmt(Math.max(0, s), 0)} kg de ${CARGA} kg`], ['Altura', `${fmt(altura, 0)} m${altura > 1 ? '' : flota(val.T, val.P) ? ' · despegando' : ' · en el suelo'}`], ['Volumen (muestra)', `${fmt(val.V, 1)} L`]]; }
      return [...lecturasBase(), ['P · V', `${fmt(val.P * val.V, 1)} L·atm`], ['n · R · T', `${fmt(val.n * CTE * val.T, 1)} L·atm`], ['Rapidez molecular (rms)', `${fmt(vrms(val.T), 0)} m/s`]];
    },
    grafica: {
      get titulo() { return val.fijar === 'T' ? 'Boyle: volumen según la presión' : val.fijar === 'V' ? 'Gay-Lussac: presión según la temperatura' : 'Charles: volumen según la temperatura'; },
      leyenda: [['#ffc040', 'PV = nRT'], ['#ffffff', 'ahora']],
      dibujar(g, w, h) {
        const boyle = val.fijar === 'T', gay = val.fijar === 'V', [a, b] = boyle ? [.2, 3] : [250, 450], f = x => boyle ? volumen(val.n, val.T, x) : gay ? val.n * CTE * x / val.V : volumen(val.n, x, val.P);
        const top = (boyle ? f(.2) : gay ? Math.max(3, f(450)) : f(450)) * 1.06, px = x => 34 + (x - a) / (b - a) * (w - 44), py = y => h - 16 - lim(y / top, 0, 1) * (h - 28);
        g.strokeStyle = '#ffffff28'; g.lineWidth = 1; g.font = '10px Figtree, sans-serif'; g.fillStyle = '#ffffffaa'; for (const k of [0, .5, 1]) { g.beginPath(); g.moveTo(34, py(top * k)); g.lineTo(w - 10, py(top * k)); g.stroke(); g.fillText(fmt(top * k, gay ? 1 : 0), 2, py(top * k) + 3); }
        g.strokeStyle = '#ffc040'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 60; i++) { const x = a + (b - a) * i / 60; g[i ? 'lineTo' : 'moveTo'](px(x), py(f(x))); } g.stroke();
        const x = boyle ? val.P : val.T, y = boyle ? val.V : gay ? val.P : val.V; g.fillStyle = '#fff'; g.beginPath(); g.arc(px(x), py(y), 4.5, 0, 7); g.fill();
        g.fillText(boyle ? '0.2 atm' : '250 K', 34, h - 3); g.textAlign = 'right'; g.fillText(boyle ? '3 atm' : '450 K', w - 8, h - 3); g.textAlign = 'center'; g.fillText(gay ? 'P (atm)' : 'V (L)', w / 2, 10); g.textAlign = 'left';
      }
    },
    alIr(c) { vista = c; },
    tocar(ray) {
      if (ray.intersectObject(gauge, true)[0]) return 'manometro';
      if (ray.intersectObjects([cil, mols, piston], true)[0]) return 'molecula';
      const h = ray.intersectObjects(globo.children.filter(o => o.isMesh), false)[0]; if (h) { if (h.object === tela) return 'aire'; quemar(); return 'quemador'; }
    },
    sobre(ray) { return !!(ray.intersectObject(gauge, true)[0] || ray.intersectObjects([cil, ...globo.children.filter(o => o.isMesh)], false)[0]); },
    camaraPropia(cam, dt) { const meta = enGlobo() ? alturaY(altura) : 0; segY += (meta - segY) * (dt ? 1 - Math.exp(-dt * 4) : 1); cam.position.y += segY; domo.position.copy(cam.position); cam.updateMatrixWorld(); },
    foco: () => esc.orb.d,
    tick(dt, t) {
      domo.userData.u.t.value = t; mot.userData.u.t.value = t; llamaU.t.value = t;
      altura = subir(altura, val.T, val.P, dt);
      if (altura > 5 && !avisado.vuela) { avisado.vuela = true; audio.efecto('logro'); avisar('¡Despega! El aire de dentro es menos denso que el de fuera. La subida está acelerada.', 6); }
      vT += (val.T - vT) * (1 - Math.exp(-dt * 2.5));
      // forma de la tela: según el volumen que pide el gas
      infl += (lim(val.V / 36, 0, 1.25) - infl) * (1 - Math.exp(-dt * 1.4)); if (Math.abs(infl - forma) > .004) inflar(infl);
      const quieto = esc.quieto, gy = alturaY(altura), mece = quieto ? 0 : 1;
      globo.position.set(mece * Math.sin(t * .35) * .25 * Math.min(1, altura / 100), gy, 0); globo.rotation.z = mece * Math.sin(t * .6) * .012; amarras.visible = altura < 3;
      // quemador
      fuego = Math.max(0, fuego - dt);
      const calor = suave(300, 450, vT), llama = Math.max(suave(0, .35, fuego), .12 + calor * .2), vibra = quieto ? 1 : .92 + .08 * Math.sin(t * 31) * Math.sin(t * 17);
      llamaU.k.value = .55 + .45 * suave(0, .35, fuego); llamas.forEach((m, i) => m.scale.set(.7 + llama * .45, (.25 + llama * 1.25) * (i ? vibra : 2 - vibra), .7 + llama * .45));
      luzF.intensity = llama * 26 * vibra; uLuz.value = suave(0, .6, fuego) * .55 + calor * .06;
      const ap = aire.geometry.attributes.position; for (let i = 0; i < 90; i++) { const u = (t * (.35 + (i % 7) * .05) + i * .618) % 1, a = i * 2.4, r = .15 + u * (.35 + (i % 5) * .08); ap.setXYZ(i, Math.cos(a) * r, 2.9 + u * 2.6, Math.sin(a) * r); } ap.needsUpdate = true; aire.material.opacity = lim(calor * .5 + fuego * .5, 0, .8);
      for (let i = 0; i < 9; i++) { const a = t * (.07 + (i % 3) * .01) + i * .22; aves.setMatrixAt(i, matriz(Math.cos(a) * 34 + (i % 3) * 2, 16 + (i % 4) * .8 + Math.sin(a * 5) * .6, Math.sin(a) * 22 - 22 - (i % 3) * 1.5, 0, -a, Math.sin(t * 6 + i) * .18, 1.1)); } aves.instanceMatrix.needsUpdate = true;

      // ——— Pistón y moléculas ———
      pintarRegla(); const meta = alturaPiston(); hP += (meta - hP) * (1 - Math.exp(-dt * 3));
      piston.position.y = Y0 + hP; pernos.position.y = Y0 + meta + .38; pernos.visible = val.fijar === 'V';
      const npesas = val.fijar === 'V' ? 0 : lim(Math.round(val.P * 2), 1, 6); pesas.forEach((p, i) => p.visible = i < npesas); 
      merc.scale.y = (vT - 250) / 200 * 2.72 + .001; // de y = .5 hacia arriba, como la escala
      aguja.rotation.z += ((.75 - 1.5 * lim(val.P / PMAX, 0, 1)) * Math.PI - aguja.rotation.z) * (1 - Math.exp(-dt * 6));
      pintarRot(val.fijar === 'nada' ? `${fmt(val.V, 1)} L · ${fmt(val.T, 0)} K` : { T: 'T fija · baño térmico', P: 'P fija · pistón libre', V: 'V fijo · pistón trabado' }[val.fijar]);
      placa.emissive.setRGB(suave(300, 450, vT) * .9 + fuego * .35, suave(330, 450, vT) * .18, 0); llamaP.visible = val.modo === 'pistón'; llamaP.scale.y = .25 + .3 * suave(0, .35, fuego) + calor * .12; luzP.intensity = val.modo === 'pistón' ? 2 + fuego * 4 : 0;

      const n = Math.round(lim(val.n, .5, 3) * 60); mols.count = n;
      const rapidez = vrms(vT) * .0048, techo = Math.max(2 * RM_ + .05, hP) - RM_, u = lim((vT - 250) / 200, 0, 1);
      if (u < .33) col.lerpColors(frio, tibio, u * 3); else if (u < .66) col.lerpColors(tibio, calido, u * 3 - 1); else col.lerpColors(calido, caliente, u * 3 - 2);
      // energía media fijada por la temperatura (rms = 1 en unidades internas)
      let s2 = 0; for (let i = 0; i < n * 3; i++) s2 += W[i] * W[i]; const k = Math.sqrt(n / (s2 || 1)); for (let i = 0; i < n * 3; i++) W[i] *= k;
      for (let paso = 0; paso < 3; paso++) {
        const h = Math.min(dt, .05) / 3 * rapidez;
        for (let i = 0; i < n; i++) { const j = i * 3; X[j] += W[j] * h; X[j + 1] += W[j + 1] * h; X[j + 2] += W[j + 2] * h;
          const r = Math.hypot(X[j], X[j + 2]); if (r > rad) { const nx = X[j] / r, nz = X[j + 2] / r, vn = W[j] * nx + W[j + 2] * nz; if (vn > 0) { W[j] -= 2 * vn * nx; W[j + 2] -= 2 * vn * nz; if (nz > -.2 && R() < .25) destello(nx * RC, Y0 + X[j + 1], nz * RC); } X[j] = nx * rad; X[j + 2] = nz * rad; }
          if (X[j + 1] < RM_) { X[j + 1] = RM_; W[j + 1] = Math.abs(W[j + 1]); } if (X[j + 1] > techo) { X[j + 1] = techo; if (W[j + 1] > 0) { W[j + 1] = -W[j + 1]; if (R() < .3) destello(X[j], Y0 + hP, X[j + 2]); } } }
        // choques entre pares (masas iguales: intercambian la componente normal)
        const d2 = 4 * RM_ * RM_; for (let i = 0; i < n; i++) for (let m = i + 1; m < n; m++) { const a = i * 3, b = m * 3, dx = X[b] - X[a]; if (dx > 2 * RM_ || dx < -2 * RM_) continue; const dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], q = dx * dx + dy * dy + dz * dz; if (q > d2 || q < 1e-8) continue; const p = ((W[b] - W[a]) * dx + (W[b + 1] - W[a + 1]) * dy + (W[b + 2] - W[a + 2]) * dz) / q; if (p < 0) { W[a] += p * dx; W[a + 1] += p * dy; W[a + 2] += p * dz; W[b] -= p * dx; W[b + 1] -= p * dy; W[b + 2] -= p * dz; } }
      }
      for (let i = 0; i < n; i++) { const j = i * 3; mols.setMatrixAt(i, m4.makeTranslation(X[j], Y0 + X[j + 1], X[j + 2])); const q = lim(Math.hypot(W[j], W[j + 1], W[j + 2]), 0, 2); mols.setColorAt(i, tono.copy(col).offsetHSL(0, 0, (q - 1) * .14)); }
      mols.instanceMatrix.needsUpdate = true; mols.instanceColor.needsUpdate = true; mols.boundingSphere = null;
      for (const d of destellos) { d.v = Math.max(0, d.v - dt * 3.5); d.s.material.opacity = d.v; }
      if (val.modo === 'pistón' && (tSon -= dt) < 0) { tSon = .35 * 120 / n * 300 / vT + Math.random() * .2; audio.efecto('clic'); }
    }
  };
}
