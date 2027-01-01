// Pradera y borde de bosque: venados de cola blanca y pumas cuyo número sigue al modelo depredador–presa.
// Cada figura representa varios animales; no hay escenas de caza. Los números salen de js/modelos/poblaciones.js.
import { azar, ruido, fbm, lim, mez, suave, fmt, lienzo, matriz, unir, instancias, colorear, detallar, mallaSDF, smin, smax, elip, caps, tubo, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { simular, resumen, indice, INICIAL, ANIOS_MAX, DT } from '../modelos/poblaciones.js';

const POR_VENADO = 12, POR_PUMA = 3, NV = 55, NP = 20, CHARCA = [-8.2, -.6], TABLERO = [7.6, -4.6], ROCA = [6.4, .2];
const altBase = (x, z) => {
  let h = fbm(x * .12, z * .12, 3, 3) * .55 + suave(-8, -22, z) * (1.6 + fbm(x * .06, z * .06, 8, 4) * 7) + suave(15, 30, Math.abs(x)) * 2.2;
  h = mez(h, -.34, suave(2.6, 1.3, Math.hypot((x - CHARCA[0]) * .8, z - CHARCA[1])));
  return h;
};

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const SOL = V(-.6, .42, .52).normalize(), tiempo = { value: 0 };
  escena.fog = new THREE.Fog(0xcfd9c4, 26, 78); esc.camara.far = 500; esc.bloom.strength = .24; esc.dof.uniforms.uAp.value = .25; esc.fin.uniforms.uSat.value = 1.08; esc.fin.uniforms.uTinte.value.set(1.04, 1, .94); esc.fin.uniforms.uVin.value = .45; esc.lims = { phMax: 1.5, dMax: 34 };
  escena.environment = esc.entorno({ arriba: 0xa8cbe8, abajo: 0x4a4420, luces: [[-14, 9, 10, 6, 6, 0xffdca0, 6]], fuerza: .8 }); escena.environmentIntensity = .6;
  const dom = cielo({ cenit: 0x4a8ccc, horizonte: 0xeedfba, sol: [-.75, .3, -.6], colSol: 0xffe0a0, nubes: .65, radio: 200 }); escena.add(dom);
  const L = new THREE.DirectionalLight(0xffdfa6, 3.9); L.position.copy(SOL).multiplyScalar(30); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -17, right: 17, top: 14, bottom: -13, near: 8, far: 60 }); L.shadow.bias = -.0005; L.shadow.normalBias = .03;
  escena.add(L, new THREE.HemisphereLight(0xcfe4f4, 0x5c5228, .85));

  // ——— Altura rápida: tabla precalculada ———
  const GX = 280, GZ = 200, X0 = -35, Z0 = -30, PG = .25, tabla = new Float32Array(GX * GZ); for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) tabla[j * GX + i] = altBase(X0 + i * PG, Z0 + j * PG);
  const alt = (x, z) => { const u = lim((x - X0) / PG, 0, GX - 1.01), v = lim((z - Z0) / PG, 0, GZ - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GX + i; return mez(mez(tabla[k], tabla[k + 1], a), mez(tabla[k + GX], tabla[k + GX + 1], a), b); };

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; escena.add(m); return m; };

  // ——— Suelo ———
  const uSuelo = { seco: { value: 0 }, pelado: { value: 0 } };
  {
    const geo = new THREE.PlaneGeometry(2, 2, 150, 120), p = geo.attributes.position, col = [], c = C(0), verde = C(0x66892c), verde2 = C(0x8a9a38), monte = C(0x31551f), barro = C(0x6a5232), roca = C(0x7b766a);
    const warp = (u, k) => Math.sign(u) * Math.abs(u) ** 1.5 * k;
    for (let i = 0; i < p.count; i++) { const x = warp(p.getX(i), 55), z = warp(p.getY(i), 45) - 5, h = altBase(x, z); const n = fbm(x * .3, z * .3, 5, 4); c.copy(verde).lerp(verde2, lim(.5 + n * 2, 0, 1)); c.lerp(monte, suave(-6.5, -10, z)); c.lerp(barro, suave(-.02, -.16, h)); c.lerp(roca, suave(5, 8, h)); p.setXYZ(i, x, h, z); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const ix = geo.index.array; geo.computeVertexNormals(); if (geo.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } geo.computeVertexNormals(); }
    const m = detallar(std(0xffffff, { vertexColors: true, roughness: .96 }), { escala: 2.6, relieve: .035, uniformes: { uSeco: uSuelo.seco, uPel: uSuelo.pelado }, decl: 'uniform float uSeco,uPel;', extra: 'diffuseColor.rgb*=.72+.56*fbm(vObj*3.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.27,.1),uSeco*.55*step(-9.,-vObj.y*-1.)*smoothstep(.35,.65,fbm(vObj*.45)+.12));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.14,.075),uPel*smoothstep(.48,.66,fbm(vObj*.8+4.)));' });
    const s = new THREE.Mesh(geo, m); s.receiveShadow = true; escena.add(s);
  }
  // Charca
  {
    const m = std(0x2a6468, { roughness: .07, metalness: .2, envMapIntensity: 1.7 }); m.onBeforeCompile = s => { s.uniforms.t = tiempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*2.2+vec2(t*.15),t*.25))+.5*vnoise(vec3(p*6.,t*.4));}`).replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.08,h=ola(q),a=.035;normal=normalize((viewMatrix*vec4(normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e)),0.)).xyz);}`); }; m.customProgramCacheKey = () => 'charca';
    pon(new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2).scale(1.2, 1, 1), m, CHARCA[0], -.14, CHARCA[1], false);
  }

  // ——— Hierba, flores y piedras ———
  let rocaPuma;
  const uHierba = { alto: { value: 1 }, seco: { value: 0 } };
  const matHierba = (() => { const m = std(0xffffff, { roughness: .85, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.t = tiempo; s.uniforms.uA = uHierba.alto; s.uniforms.uS = uHierba.seco; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t,uA;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y/.4;transformed.y*=uA;{vec3 o=instanceMatrix[3].xyz;float f=sin(t*1.6+o.x*.7+o.z*.5)+.4*sin(t*3.7+o.x*2.1);transformed.x+=f*.05*vH*vH;}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uS;varying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.36,.1),uS*.75);diffuseColor.rgb*=.5+.9*vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,.25,0.)).xyz);'); }; m.customProgramCacheKey = () => 'hierba'; return m; })();
  const mata = (() => { const P = [], I = []; for (let k = 0; k < 11; k++) { const a = k * 2.4, d = .025 + (k % 4) * .028, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .13 + ((k * .618) % 1) * .17, dx = Math.cos(a) * h * .45, dz = Math.sin(a) * h * .45, ax = -Math.sin(a) * .014, az = Math.cos(a) * .014, b = P.length / 3; P.push(x - ax, 0, z - az, x + ax, 0, z + az, x + dx * .35 - ax * .7, h * .65, z + dz * .35 - az * .7, x + dx * .35 + ax * .7, h * .65, z + dz * .35 + az * .7, x + dx, h, z + dz); I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const NM = 2900, hierba = instancias(mata, matHierba, NM, (i, m) => { let x, z; do { x = (R() - .5) * 28; z = -8 + R() * 18; } while (Math.hypot((x - CHARCA[0]) * .8, z - CHARCA[1]) < 2.2); const s = .65 + R() * .75 + Math.max(0, ruido(x * .5, z * .5)) * .5; return m.copy(matriz(x, alt(x, z) - .01, z, 0, R() * 6, 0, s)); }, { sombra: false }); colorear(hierba, (i, c) => c.set([0x6f9a2e, 0x86a838, 0x5a8a28, 0x9aa83c][Math.floor(R() * 4)]).multiplyScalar(.75 + R() * .5)); hierba.frustumCulled = false; escena.add(hierba);
  {
    const flor = unir([{ geo: new THREE.CylinderGeometry(.007, .007, .13, 3), m: matriz(0, .065, 0), color: 0x7aa83a }, { geo: new THREE.OctahedronGeometry(.04), m: matriz(0, .14, 0, 0, 0, 0, 1, .45, 1), color: 0xffffff }]);
    const fl = instancias(flor, std(0xffffff, { vertexColors: true }), 240, (i, m) => { const cx = (R() - .5) * 20, cz = -5 + R() * 12, x = cx + (R() - .5), z = cz + (R() - .5); return m.copy(matriz(x, alt(x, z), z, 0, R() * 6, 0, .7 + R() * .7)); }, { sombra: false }); colorear(fl, (i, c) => c.set([0xffd23a, 0xfff4e0, 0xe86a9a, 0xff8a2a][Math.floor(R() * 4)])); escena.add(fl);
    const piedra = new THREE.IcosahedronGeometry(1, 2), p = piedra.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + ruido(v.x * 2, v.y * 2, v.z * 2) * .4); p.setXYZ(i, v.x, v.y, v.z); } piedra.computeVertexNormals();
    const pm = detallar(std(0x8d877a, { roughness: .92 }), { escala: 3, relieve: .12, color2: 0x5c5a4c, contraste: 1.6 });
    const sitios = [[ROCA[0], ROCA[1], 1.4, .55], [ROCA[0] + 1.75, ROCA[1] - .8, .6, .35], [ROCA[0] - 1.6, ROCA[1] + .3, .42, .26]]; for (let i = 0; i < 34; i++) { const a = R() * 6.3, r = 2.4 + R() * .6; sitios.push([CHARCA[0] + Math.cos(a) * r * 1.2, CHARCA[1] + Math.sin(a) * r, .08 + R() * .24, null]); }
    for (const [x, z, s, sy] of sitios) { const q = pon(piedra, pm, x, alt(x, z) + (sy ? sy * .2 : 0), z); q.scale.set(s, sy ?? s * .6, s * .8); q.rotation.y = R() * 6;
      if (x === ROCA[0] && z === ROCA[1]) { const g = piedra.clone(), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.min(a.getY(i), .72)); g.computeVertexNormals(); q.geometry = g; q.rotation.y = Math.PI + .37; q.updateMatrixWorld(); rocaPuma = q; } }
    // juncos de la orilla
    escena.add(instancias(unir([{ geo: new THREE.CylinderGeometry(.008, .014, .9, 4), m: matriz(0, .45, 0), color: 0x5d7f2a }, { geo: new THREE.CapsuleGeometry(.028, .13, 2, 6), m: matriz(0, .88, 0), color: 0x6a3f1e }]), std(0xffffff, { vertexColors: true }), 90, (i, m) => { const a = 1.6 + R() * 3.4, r = 2 + R() * .45, x = CHARCA[0] + Math.cos(a) * r * 1.2, z = CHARCA[1] + Math.sin(a) * r; return m.copy(matriz(x, alt(x, z) - .05, z, (R() - .5) * .25, 0, (R() - .5) * .25, .7 + R() * .6)); }));
  }

  // ——— Borde del bosque ———
  {
    const copa = new THREE.IcosahedronGeometry(1, 2), p = copa.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 2.4, v.y * 2.4, v.z * 2.4, 3) * .9); p.setXYZ(i, v.x, v.y * .8, v.z); v.normalize(); copa.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
    const hojaM = detallar(std(0xffffff, { roughness: .92 }), { escala: 1.4, relieve: .16, extra: 'diffuseColor.rgb*=.7+.6*fbm(vObj*2.6);' });
    const arboles = []; for (let i = 0; i < 95; i++) { const x = -24 + (i % 24) * 2.05 + (R() - .5) * 1.8, z = -8.6 - Math.floor(i / 24) * 2.1 - R() * 1.5 + Math.abs(x) * .06; arboles.push([x, z, 2.2 + R() * 2.2 + Math.floor(i / 24) * .3]); }
    for (const [x, z, h] of [[-13.5, -4.5, 3.6], [-12, -6.8, 4.2], [12.8, -6, 4], [14, -2.5, 3.3], [11, -7.6, 3.4], [-15, -1, 3]]) arboles.push([x, z, h]);
    const troncoG = new THREE.CylinderGeometry(.09, .17, 1, 7).translate(0, .5, 0), tm = detallar(std(0x6a5238), { escala: 5, estirar: [1, .25, 1], relieve: .1, color2: 0x3a2c1c });
    const tr = instancias(troncoG, tm, arboles.length, i => { const [x, z, h] = arboles[i]; return matriz(x, alt(x, z) - .1, z, (R() - .5) * .08, 0, (R() - .5) * .08, 1, h * .75, 1); }, { sombra: false }); tr.frustumCulled = false; escena.add(tr);
    const copas = []; for (const [x, z, h] of arboles) { const y = alt(x, z) + h * .78; for (let k = 0; k < 4; k++) copas.push([x + (R() - .5) * 1.5, y + (R() - .4) * 1.1, z + (R() - .5) * 1.1, .55 + R() * .6]); }
    const cm = instancias(copa, hojaM, copas.length, (i, m) => { const [x, y, z, s] = copas[i]; return m.copy(matriz(x, y, z, 0, R() * 6, 0, s)); }, { sombra: false }); colorear(cm, (i, c) => c.set([0x355f22, 0x4c7c2a, 0x2a5020, 0x628c2e, 0x3d6f2a][Math.floor(R() * 5)]).multiplyScalar(.75 + R() * .55)); cm.frustumCulled = false; escena.add(cm);
    const baja = new THREE.IcosahedronGeometry(1, 1); const arb = instancias(baja, hojaM, 170, (i, m) => { const x = (R() - .5) * 46, z = -7.6 - R() * 1.6 - (R() < .25 ? R() * 6 : 0) + Math.abs(x) * .05, s = .25 + R() * .45; return m.copy(matriz(x, alt(x, z) + s * .45, z, R(), R() * 6, 0, s, s * .8, s)); }, { sombra: false }); colorear(arb, (i, c) => c.set([0x3f6a24, 0x587f2c, 0x2e5522][i % 3]).multiplyScalar(.7 + R() * .6)); arb.frustumCulled = false; escena.add(arb);
    // cerros lejanos
    const lej = [C(0x5d7a62), C(0x7d9480)]; [[-30, -52, 24, 11, 0], [8, -60, 30, 14, 1], [36, -46, 20, 9, 0]].forEach(([x, z, sx, sy, k]) => { const m = pon(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: lej[k] }), x, -1, z, false); m.scale.set(sx, sy, 8); m.receiveShadow = false; });
  }
  const mot = polvo(160, [24, 4, 16], 0xfff0c0, .035, .45); escena.add(mot);

  // ═════ Los animales ═════
  const pelo = extra => detallar(std(0xffffff, { vertexColors: true, roughness: .78 }), { escala: 14, estirar: [1.4, 1.4, .5], relieve: .006, extra: 'diffuseColor.rgb*=.82+.36*fbm(vObj*vec3(40.,40.,14.));' + (extra ?? '') });
  const piel = pelo();
  // segmento de pata: cuelga de su articulación hacia -y
  const segmento = (largo, r0, r1, ancho, color, punta = null, lados = 7, redondo = false) => {
    const P = [], K = [], I = [], anillos = 6, c = C(0);
    for (let i = 0; i <= anillos; i++) { const u = i / anillos, r = mez(r0, r1, Math.pow(u, .8)) * (!redondo && (i === 0 || i === anillos) ? .75 : 1) + (punta && i === anillos ? r1 * .7 : 0), y = redondo ? -u * largo : .02 - u * (largo + .02); c.set(punta && i >= anillos - 0 ? punta : color); for (let k = 0; k < lados; k++) { const a = k / lados * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r * ancho); K.push(c.r, c.g, c.b); } if (i) for (let k = 0; k < lados; k++) { const a = (i - 1) * lados + k, b = (i - 1) * lados + (k + 1) % lados; I.push(a, b, a + lados, b, b + lados, a + lados); } }
    for (const [fila, y, inv] of [[0, redondo ? r0 * .85 : .02, false], [anillos, redondo ? -largo - r1 * .85 : -largo - .004, true]]) { const o = P.length / 3; c.set(fila && punta ? punta : color); P.push(0, y, 0); K.push(c.r, c.g, c.b); for (let k = 0; k < lados; k++) { const a = fila * lados + k, b = fila * lados + (k + 1) % lados; inv ? I.push(o, a, b) : I.push(o, b, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };

  // — Venado cola blanca —
  const cv = { lomo: C(0x8e4f22), flanco: C(0xa96a34), blanco: C(0xe9dfcc), negro: C(0x120b07), hocico: C(0x2a1a12) };
  const vTorso = mallaSDF((x, y, z) => { let d = elip(x, y, z, 0, .77, .2, .165, .225, .27); d = smin(d, elip(x, y, z, 0, .8, -.24, .17, .205, .25), .17); d = smin(d, elip(x, y, z, 0, .76, -.03, .15, .19, .28), .1); return smin(d, caps(x, y, z, [0, .82, .3], [0, .95, .45], .11, .075), .09); }, [-.24, .5, -.56], [.24, 1.09, .56], .043, (x, y, z) => { const n = ruido(x * 9, y * 9, z * 9) * .02; const c = cv.flanco.clone().lerp(cv.lomo, suave(.82, .96, y + n)); c.lerp(cv.blanco, suave(.68, .6, y + n)); c.lerp(cv.blanco, suave(-.4, -.46, z + n) * suave(.94, .86, y)); return c; });
  const vCabeza = mallaSDF((x, y, z) => { const X = Math.abs(x); let d = caps(x, y, z, [0, -.02, -.02], [0, .33, .17], .092, .052); d = smin(d, elip(x, y, z, 0, .39, .215, .07, .072, .095), .045); d = smin(d, caps(x, y, z, [0, .38, .26], [0, .33, .4], .048, .029), .03); const ex = .05, ey = .435, ez = .17, dx = .095, dy = .1, dz = -.045; d = smin(d, caps(X, y, z, [ex, ey, ez], [ex + dx * .55, ey + dy * .55, ez + dz * .55], .018, .036), .018); return smin(d, caps(X, y, z, [ex + dx * .55, ey + dy * .55, ez + dz * .55], [ex + dx, ey + dy, ez + dz], .036, .006), .008); }, [-.17, -.11, -.12], [.17, .56, .44], .0215, (x, y, z) => { const X = Math.abs(x); if (Math.hypot(X - .06, (y - .41) * 1.1, z - .25) < .021) return cv.negro.clone(); if (z > .39 && y > .305) return cv.negro.clone(); const c = cv.flanco.clone().lerp(cv.lomo, suave(.4, .5, y)); if (X > .08 && y > .43 && z > .14) c.set(0xd8bda4); if (X > .12 && y > .5) c.set(0x3a2616); c.lerp(cv.blanco, suave(.014, .006, Math.abs(Math.hypot(X - .06, y - .41, z - .25) - .027)) * .6); c.lerp(cv.blanco, suave(.012, .0, Math.abs(z - .365) - .012) * .95); if (z > .04 && y < .34 && y - z * 1.6 < -.06 + ruido(x * 20, y * 20) * .03 && z > .02 + y * .42) c.lerp(cv.blanco, .9); return c; });
  const astas = (() => { const l = []; for (const s of [-1, 1]) { const t = (pts, r) => l.push({ geo: tubo(pts.map(([x, y, z]) => [x * s, y, z]), r, 10, 5), color: 0xcdb894 }); t([[.035, .45, .2], [.09, .56, .15], [.14, .64, .19], [.13, .67, .29], [.08, .68, .35]], .013); t([[.1, .575, .16], [.1, .66, .16]], .008); t([[.14, .645, .21], [.17, .73, .21]], .008); t([[.125, .667, .29], [.14, .74, .3]], .007); } return unir(l); })();
  const vCola = mallaSDF((x, y, z) => caps(x * .7, y, z, [0, 0, 0], [0, -.2, -.07], .045, .016), [-.09, -.24, -.14], [.09, .06, .06], .022, (x, y, z, nx, ny, nz) => nz > .25 ? cv.blanco.clone() : (Math.abs(x) > .04 ? cv.blanco.clone() : cv.lomo.clone()));
  const VEN = {
    torso: vTorso, cabeza: vCabeza, extra: astas, paso: .62, duty: .64, escala: 1,
    cuello: [0, .86, .43], cola: [[0, .9, -.46]],
    del: { p: [.082, .69, .27], a: .33, b: .36, z: .02, codo: 1, g: [segmento(.33, .066, .03, 1.5, 0xa4662f), segmento(.36, .027, .017, 1.15, 0x8a5630, 0x1c120c)] },
    tra: { p: [.082, .77, -.28], a: .31, b: .33, m: .24, z: -.06, g: [segmento(.31, .095, .045, 1.6, 0xa4662f), segmento(.33, .045, .022, 1.3, 0x965a2a), segmento(.24, .024, .017, 1.15, 0x855230, 0x1c120c)] },
    pie: null
  };
  // — Puma —
  const cp = { lomo: C(0x9c6f3e), flanco: C(0xbd9260), crema: C(0xe8dcc0), negro: C(0x1a100a) };
  const colorPuma = (x, y, z) => { const n = ruido(x * 8, y * 8, z * 8) * .025; const c = cp.flanco.clone().lerp(cp.lomo, suave(.62, .76, y + n)); c.lerp(cp.crema, suave(.47, .39, y + n)); return c; };
  const pTorso = mallaSDF((x, y, z) => { let d = elip(x, y, z, 0, .565, .27, .16, .195, .25); d = smin(d, elip(x, y, z, 0, .575, -.31, .155, .18, .25), .2); d = smin(d, elip(x, y, z, 0, .55, -.03, .125, .15, .34), .12); d = smin(d, elip(Math.abs(x), y, z, .085, .66, .28, .06, .09, .11), .06); d = smin(d, elip(Math.abs(x), y, z, .085, .63, -.33, .065, .1, .13), .06); return smin(d, caps(x, y, z, [0, .61, .36], [0, .72, .54], .12, .083), .08); }, [-.24, .32, -.64], [.24, .84, .66], .043, colorPuma);
  // cabeza: hocico corto y ancho, orejas redondas, nariz y manchas oscuras a los lados del hocico
  const pCabeza = mallaSDF((x, y, z) => { const X = Math.abs(x); let d = caps(x, y, z, [0, -.02, -.04], [0, .05, .08], .086, .078); d = smin(d, elip(x, y, z, 0, .088, .12, .11, .092, .096), .04); d = smin(d, elip(X, y, z, .034, .05, .196, .05, .04, .042), .022); d = smin(d, elip(x, y, z, 0, .078, .2, .03, .03, .04), .025); d = smin(d, elip(x, y, z, 0, .018, .172, .046, .026, .044), .018); return smin(d, elip(X, y, z, .084, .166, .082, .042, .044, .022), .014); }, [-.15, -.11, -.14], [.15, .23, .27], .0105, (x, y, z) => {
    const X = Math.abs(x), ojo = Math.hypot(X - .046, (y - .112) * 1.15, z - .208);
    if (ojo < .017) return C(Math.hypot(X - .046, y - .112) < .0065 ? 0x0c0804 : 0xa8761e);
    const c = cp.flanco.clone().lerp(cp.lomo, suave(.085, .16, y));
    if (z > .15 && y < .072) c.lerp(cp.crema, suave(.085, .06, X) * suave(.072, .062, y));           // hocico y mentón claros
    c.lerp(cp.negro, suave(.044, .055, X) * suave(.09, .074, X) * suave(.028, .038, y) * suave(.082, .068, y) * suave(.15, .175, z)); // manchas junto al hocico
    if (z > .21 && y > .061 && y < .088 && X < .008 + (y - .061) * 1.05) c.set(0x5a2f28);           // nariz
    if (z > .2 && X < .005 && y > .034 && y <= .061) c.copy(cp.negro);                               // surco
    if (z > .17 && X < .042 && Math.abs(y - (.033 - X * .16)) < .0055) c.set(0x3a2016);             // boca
    if (ojo < .025) c.lerp(cp.negro, .75);
    if (Math.hypot(X - .044, y - .145, z - .2) < .017) c.lerp(cp.crema, .35);                          // ceja clara
    if (y > .145 && X > .05) { if (z < .083) c.copy(cp.negro); else if (Math.hypot(X - .084, y - .168) < .027) c.set(0xcdb090); }
    return c; });
  // cuerpo echado en una sola malla: pecho en el suelo, antebrazos del hombro a la garra y patas traseras recogidas
  const pEchado = mallaSDF((x, y, z) => { const X = Math.abs(x);
    let d = elip(x, y, z, 0, .2, .26, .165, .19, .24); d = smin(d, elip(x, y, z, 0, .2, -.3, .16, .18, .25), .2); d = smin(d, elip(x, y, z, 0, .19, -.03, .14, .165, .33), .12);
    d = smin(d, caps(x, y, z, [0, .24, .35], [0, .35, .53], .12, .082), .08);
    d = smin(d, caps(X, y, z, [.105, .25, .3], [.152, .072, .25], .085, .058), .05);   // brazo: hombro → codo
    d = smin(d, caps(X, y, z, [.152, .058, .25], [.13, .044, .68], .056, .04), .03);   // antebrazo sobre la roca
    d = smin(d, elip(X, y, z, .128, .042, .73, .056, .043, .075), .025);              // garra
    d = smin(d, elip(X, y, z, .118, .165, -.31, .092, .14, .17), .05);                // muslo
    d = smin(d, caps(X, y, z, [.14, .17, -.28], [.19, .065, -.1], .085, .05), .04);
    d = smin(d, caps(X, y, z, [.185, .045, -.37], [.2, .038, -.06], .045, .036), .03); // pie trasero
    return smin(d, elip(X, y, z, .2, .036, -.02, .048, .036, .062), .02); }, [-.28, -.015, -.62], [.28, .47, .83], .023, (x, y, z) => {
    const X = Math.abs(x), c = colorPuma(x, y + .37, z);
    if (y < .14 && (z > .42 || X > .16)) { c.copy(cp.flanco).lerp(cp.crema, suave(.66, .74, z) * .5); if (z > .755 && (Math.abs(X - .11) < .009 || Math.abs(X - .146) < .009)) c.lerp(cp.negro, .6); }
    return c; });
  const colaSeg = (r0, r1, largo, punta) => { const g = segmento(largo, r0, r1, 1, 0xae8250); if (punta) { const p = g.attributes.position, k = g.attributes.color, c = C(0x2a1a0e), d = C(0); for (let i = 0; i < p.count; i++) { d.setRGB(k.getX(i), k.getY(i), k.getZ(i)).lerp(c, suave(-largo * .35, -largo * .7, p.getY(i))); k.setXYZ(i, d.r, d.g, d.b); } } return g; };
  const PUM = {
    torso: pTorso, cabeza: pCabeza, echado: pEchado, extra: null, paso: .72, duty: .68, escala: 1.02,
    cuello: [0, .68, .5], cola: [[0, .62, -.53]], colas: [colaSeg(.05, .043, .3), colaSeg(.045, .04, .28), colaSeg(.042, .04, .27, true)],
    del: { p: [.082, .54, .3], a: .27, b: .3, z: .07, codo: -1, g: [segmento(.27, .072, .046, 1.3, 0xbd9260, null, 10, true), segmento(.3, .047, .034, 1.1, 0xbd9260, null, 10, true)] },
    tra: { p: [.085, .58, -.34], a: .29, b: .28, m: .18, z: -.04, g: [segmento(.29, .094, .054, 1.45, 0xbd9260, null, 10, true), segmento(.28, .054, .034, 1.2, 0xba8e5c, null, 10, true), segmento(.18, .034, .031, 1.1, 0xbd9260, null, 10, true)] },
    pie: (() => { const g = mallaSDF((x, y, z) => elip(x, y, z, 0, .028, .025, .047, .033, .064), [-.06, -.01, -.05], [.06, .075, .1], .0155, (x, y) => C(y < .012 ? 0x4a3828 : 0xbd9463)); return g; })()
  };

  // Manadas: una InstancedMesh por parte del cuerpo
  const im = (g, n, sombra = false) => { const m = new THREE.InstancedMesh(g, piel, n); m.castShadow = sombra; m.receiveShadow = false; m.frustumCulled = false; escena.add(m); return m; };
  const manada = (E, n) => ({ E, n, ech: E.echado ? im(E.echado, n, true) : null, nEch: 0, torso: im(E.torso, n, true), cabeza: im(E.cabeza, n, true), extra: E.extra ? im(E.extra, n) : null, cola: E.colas ? E.colas.map(g => im(g, n)) : [im(vCola, n)], del: E.del.g.map(g => im(g, n * 2)), tra: E.tra.g.map(g => im(g, n * 2)), pie: E.pie ? im(E.pie, n * 4) : null, todos: [] });
  const ven = manada(VEN, NV), pum = manada(PUM, NP);
  // sombras de contacto suaves bajo cada animal
  const sombraT = lienzo(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const contacto = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false }), NV + NP); contacto.frustumCulled = false; escena.add(contacto);

  const libre = (x, z) => Math.hypot((x - CHARCA[0]) * .8, z - CHARCA[1]) > 2.4 && Math.hypot(x - ROCA[0], z - ROCA[1]) > 1.9 && Math.hypot((x - TABLERO[0]) * .6, z - TABLERO[1]) > 2.2;
  const nuevo = (i, puma) => {
    let x, z, k = i * 7 + 1; // reparto en espiral áurea: llena la pradera por igual sin importar cuántos haya
    for (let n = 0; n < 30; n++, k++) { const a = i * 2.39996 + n, r = Math.sqrt(((i * .618034 + (puma ? .31 : .05) + n * .13) % 1)); x = (puma ? 1.5 : -.8) + Math.cos(a) * r * (puma ? 8 : 7.8); z = (puma ? -1.6 : .6) + Math.sin(a) * r * (puma ? 5.6 : 5); if (libre(x, z)) break; }
    return { x, z, hx: x, hz: z, a: R() * 6.283, v: 0, est: 'quieto', t: R() * 4, fase: R(), cab: 0, cabM: 0, pres: 0, echado: 0, cola: 0, esc: puma ? .93 + R() * .14 : .84 + R() * .26, macho: (i * .618) % 1 < .3, n: i, tx: x, tz: z };
  };
  for (let i = 0; i < NV; i++) ven.todos.push(nuevo(i, false));
  for (let i = 0; i < NP; i++) pum.todos.push(nuevo(i, true));
  // los primeros, bien visibles
  Object.assign(ven.todos[0], { x: -1.6, z: 3.4, hx: -1.6, hz: 3.4, a: 1.35, macho: true, esc: 1.08 }); Object.assign(ven.todos[1], { x: .5, z: 2.4, hx: .5, hz: 2.4, a: -.9, macho: false }); Object.assign(ven.todos[2], { x: -3.6, z: 1.2, hx: -3.6, hz: 1.2, a: .6 });
  Object.assign(pum.todos[0], { x: ROCA[0], z: ROCA[1], hx: ROCA[0], hz: ROCA[1], a: -1.2, sobre: .5, est: 'echado', t: 1e9, echado: 1, roca: true }); Object.assign(pum.todos[1], { x: 3.6, z: 2.6, hx: 3.6, hz: 2.6, a: -1.5, est: 'anda', t: 5, v: .35, tx: -.5, tz: 3 });

  const colaRoca = (() => {
    const q = pum.todos[0], k = q.esc * PUM.escala, ray = new THREE.Raycaster(), abajo = V(0, -1, 0), ca = Math.cos(q.a), sa = Math.sin(q.a);
    const mundo = (x, z) => [q.x + (x * ca + z * sa) * k, q.z + (-x * sa + z * ca) * k];
    const cima = (x, z) => { ray.set(V(x, 9, z), abajo); const h = ray.intersectObject(rocaPuma)[0]; return h ? Math.max(h.point.y, alt(x, z)) : alt(x, z); };
    q.sobre = cima(q.x, q.z) - alt(q.x, q.z) - .012;
    const y0 = alt(q.x, q.z) + q.sobre, pts = [V(...[mundo(0, -.44)].flatMap(([x, z]) => [x, y0 + .2 * k, z])), V(...[mundo(.05, -.62)].flatMap(([x, z]) => [x, y0 + .09, z]))];
    // avanza hacia el borde más cercano a la cámara y cae por la cara de la piedra
    for (let d = .12, y = y0 + .09; d < 1.8 && y > y0 - .42; d += .09) { const [x, z] = mundo(.05 + d * .93, -.62 - Math.sin(Math.min(d, 1) * Math.PI) * .14 + d * .16); y = Math.max(cima(x, z) + .046, y - .14); pts.push(V(x, y, z)); }
    const curva = new THREE.CatmullRomCurve3(pts), N = 64, L2 = 8, P = [], K = [], I = [], marco = curva.computeFrenetFrames(N, false), c = C(0), oscuro = C(0x2a1a0e);
    for (let i = 0; i <= N; i++) { const u = i / N, p = curva.getPointAt(u), rad = (u > .93 ? mez(.043, .012, (u - .93) / .07) : mez(.052, .041, u)) * k; c.set(0xae8250).lerp(oscuro, suave(.72, .84, u)); for (let j = 0; j < L2; j++) { const a = j / L2 * Math.PI * 2, n = marco.normals[i], b = marco.binormals[i], cx = Math.cos(a), cy = Math.sin(a); P.push(p.x + (n.x * cx + b.x * cy) * rad, p.y + (n.y * cx + b.y * cy) * rad, p.z + (n.z * cx + b.z * cy) * rad); K.push(c.r, c.g, c.b); } if (i) for (let j = 0; j < L2; j++) { const a = (i - 1) * L2 + j, b = (i - 1) * L2 + (j + 1) % L2; I.push(a, b, a + L2, b, b + L2, a + L2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return pon(g, piel);
  })();

  const giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function pensar(q, puma, dt, quietos) {
    q.t -= dt;
    if (q.roca) { q.cabM = Math.sin(tiempo.value * .25) > .6 ? .35 : 0; q.vM = 0; return; }
    if (q.t <= 0) {
      const r = Math.random();
      if (puma) { q.est = q.est !== 'anda' ? 'anda' : r < .5 ? 'echado' : 'quieto'; q.t = q.est === 'anda' ? 4 + r * 6 : 3 + r * 6; }
      else { q.est = q.est === 'anda' ? (r < .75 ? 'pasta' : 'alerta') : q.est === 'pasta' && r < .3 ? 'alerta' : r < .55 ? 'pasta' : 'anda'; q.t = q.est === 'pasta' ? 3 + r * 6 : q.est === 'alerta' ? 1.2 + r * 2 : 2 + r * 3; }
      if (q.est === 'anda') { q.tx = q.hx + (Math.random() - .5) * (puma ? 6 : 3); q.tz = q.hz + (Math.random() - .5) * (puma ? 4 : 2.5); }
    }
    let vM = q.est === 'anda' ? (puma ? .38 : .42) : 0, aM = q.a;
    if (vM) { const dx = q.tx - q.x, dz = q.tz - q.z; aM = Math.atan2(dx, dz); if (Math.hypot(dx, dz) < .35) { q.t = 0; vM = 0; } }
    // el venado se aparta si un puma se acerca (sin persecuciones)
    if (!puma) for (const p of pum.todos) { if (p.pres < .5) continue; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 < (p.v > .05 ? 6.5 : 3)) { aM = Math.atan2(dx, dz); vM = p.v > .05 ? 1.15 : .6; q.est = 'huye'; q.t = 1.4; break; } }
    // separación
    const otros = puma ? pum.todos : ven.todos, min = puma ? 1.5 : 1.05;
    for (const o of otros) { if (o === q || o.pres < .5) continue; const dx = q.x - o.x, dz = q.z - o.z, d2 = dx * dx + dz * dz; if (d2 < min * min) { const d = Math.sqrt(d2) || .01, k = (min - d) * dt * .9; q.x += dx / d * k; q.z += dz / d * k; } }
    const fx = q.x + Math.sin(q.a) * .9, fz = q.z + Math.cos(q.a) * .9;
    if (!libre(fx, fz) || Math.abs(fx) > 11.5 || fz > 7 || fz < -6.8) { aM = Math.atan2(-q.x, -q.z); if (vM) q.t = Math.max(q.t, 1); }
    q.vM = vM; const g = giro(q.a, aM); if (vM) q.a += lim(g, -dt * (q.est === 'huye' ? 3 : 1.4), dt * (q.est === 'huye' ? 3 : 1.4));
    q.cabM = puma ? (q.est === 'anda' ? .22 : 0) : q.est === 'pasta' ? 2.25 : q.est === 'anda' ? .32 : q.est === 'huye' ? .15 : -.06;
  }

  // ——— Cinemática ———
  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = V(), S1 = V();
  const nada = matriz(0, -99, 0);
  const local = (x, y, z, rx, ry = 0, rz = 0, s = 1) => M.multiplyMatrices(B, T.compose(P1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S1.set(s, s, s)));
  const ik = (hz, hy, tz, ty, a, b, lado) => { const dz = tz - hz, dy = ty - hy, d = lim(Math.hypot(dz, dy), Math.abs(a - b) + .01, a + b - .004), base = Math.atan2(dz, -dy), u = base + lado * Math.acos(lim((a * a + d * d - b * b) / (2 * a * d), -1, 1)), kz = hz + Math.sin(u) * a, ky = hy - Math.cos(u) * a, ez = hz + dz / Math.hypot(dz, dy) * d, ey = hy + dy / Math.hypot(dz, dy) * d; return [u, Math.atan2(ez - kz, -(ey - ky)), kz, ky]; };
  const FASES = [[.25, .75, 0, .5], [.5, 0, 0, .5]]; // [del izq, del der, tras izq, tras der]: paso y trote
  function pose(m, i, q, k, t) {
    const Es = m.E, s = q.esc * Es.escala * suave(0, 1, q.pres), puma = m === pum;
    const idx = [m.torso, m.cabeza, m.extra, ...m.cola];
    if (q.pres <= .001) { for (const o of idx) o?.setMatrixAt(i, nada); for (let l = 0; l < 2; l++) { m.del.forEach(o => o.setMatrixAt(i * 2 + l, nada)); m.tra.forEach(o => o.setMatrixAt(i * 2 + l, nada)); } if (m.pie) for (let l = 0; l < 4; l++) m.pie.setMatrixAt(i * 4 + l, nada); contacto.setMatrixAt(k, nada); return; }
    const corre = q.v > .8, fases = FASES[corre ? 1 : 0], duty = corre ? .48 : Es.duty, zancada = Es.paso * (corre ? 1.35 : 1), amp = lim(q.v / .2, 0, 1), ec = q.echado;
    const suelo = alt(q.x, q.z) + (q.roca ? q.sobre : 0), bob = Math.sin(q.fase * Math.PI * 4) * (corre ? .035 : .012) * amp + Math.sin(t * 1.7 + i) * .004, bajo = (puma ? -.36 : -.5) * ec;
    B.compose(P1.set(q.x, suelo, q.z), Q.setFromEuler(E.set(0, q.a, 0, 'YXZ')), S1.set(s, s, s));
    const tendido = !!m.ech && ec > .65; // echado: una sola malla continua en lugar de torso y patas
    if (tendido) m.ech.setMatrixAt(m.nEch++, local(0, (1 - ec) * .2 + Math.sin(t * 1.7 + i) * .004, 0, 0));
    m.torso.setMatrixAt(i, tendido ? nada : local(0, bajo + bob, 0, 0));
    // cabeza y cuello
    const mastica = !puma && q.cab > 1.8 ? Math.sin(t * 9 + i) * .03 : 0, mira = q.est === 'alerta' || (puma && q.v < .05) ? Math.sin(t * .6 + i * 2) * .5 : 0;
    const cab = local(Es.cuello[0], Es.cuello[1] + bajo + bob, Es.cuello[2], q.cab + mastica + (puma ? 0 : Math.sin(q.fase * Math.PI * 4) * .04 * amp), mira * .6);
    m.cabeza.setMatrixAt(i, cab); m.extra?.setMatrixAt(i, q.macho ? cab : nada);
    // cola
    if (puma) {
      // tres tramos encadenados: cae y se curva hacia arriba en la punta
      let y = Es.cola[0][1] + bajo + bob, z = Es.cola[0][2]; const largos = [.3, .28, .27], ondea = Math.sin(t * 1.3 + i) * .22;
      [mez(.62, .78, ec), mez(.4, 1.56, ec), mez(1.15, 1.66, ec)].forEach((ang, j) => { const a = ang + (j === 2 ? ondea : ondea * .2) * (1 - ec * .85); const xo = ec * j * j * .06; m.cola[j].setMatrixAt(i, q.roca ? nada : local(xo, y, z, a, ec * j * .35)); y -= Math.cos(a) * largos[j] * .96; z -= Math.sin(a) * largos[j] * .96; });
    } else m.cola[0].setMatrixAt(i, local(0, Es.cola[0][1] + bajo + bob, Es.cola[0][2], q.cola * 2.5 + Math.max(0, Math.sin(t * 2.3 + i * 5)) * .12, Math.sin(t * 7 + i) * .15 * (q.cola > .5 ? 1 : .3)));
    // patas
    for (let l = 0; l < 4; l++) {
      if (tendido) { const j = i * 2 + (l % 2); (l < 2 ? m.del : m.tra).forEach(o => o.setMatrixAt(j, nada)); m.pie.setMatrixAt(i * 4 + l, nada); continue; }
      const del = l < 2, lado = l % 2 ? -1 : 1, D = del ? Es.del : Es.tra, [hx, hy0, hz] = D.p, hy = hy0 + bajo + bob;
      const f = (q.fase + fases[l]) % 1, recorrido = zancada * duty; let fz = hz + D.z, fy = 0, vuelo = 0;
      if (f < duty) fz += recorrido * (.5 - f / duty) * amp;
      else { const u = (f - duty) / (1 - duty); vuelo = Math.sin(Math.PI * u) * amp; fz += recorrido * (suave(0, 1, u) - .5) * amp; fy = vuelo * (corre ? .17 : .075); }
      fy += alt(q.x + Math.sin(q.a) * fz * s, q.z + Math.cos(q.a) * fz * s) + (q.roca ? q.sobre : 0) - suelo;
      if (ec > 0) { fz = mez(fz, hz + (del ? .36 : .3), ec); fy = mez(fy, 0, ec); }
      const apoyo = fy / Math.max(s, .01), alza = Es.pie ? .03 : 0, x = hx * lado * (1 + ec * (del ? 0 : .5));
      const par = lado > 0 ? 0 : 1; let gz = fz, gy = apoyo;
      if (del) {
        const [u, v, kz, ky] = ik(hz, hy, fz, apoyo + alza, D.a, D.b, mez(D.codo, -1, ec));
        m.del[0].setMatrixAt(i * 2 + par, local(x, hy, hz, -u)); m.del[1].setMatrixAt(i * 2 + par, local(x, ky, kz, -v));
        gz = kz + Math.sin(v) * D.b; gy = ky - Math.cos(v) * D.b - alza;
      } else {
        const beta = mez(.3 + vuelo * .55, 1.45, ec), jz = fz - Math.sin(beta) * D.m, jy = apoyo + alza + Math.cos(beta) * D.m;
        const [u, v, kz, ky] = ik(hz, hy, jz, jy, D.a, D.b, 1);
        const a3 = Math.atan2(fz - jz, -(apoyo + alza - jy));
        m.tra[0].setMatrixAt(i * 2 + par, local(x, hy, hz, -u)); m.tra[1].setMatrixAt(i * 2 + par, local(x, ky, kz, -v));
        const ez = kz + Math.sin(v) * D.b, ey = ky - Math.cos(v) * D.b;
        m.tra[2].setMatrixAt(i * 2 + par, local(x, ey, ez, -a3));
        gz = ez + Math.sin(a3) * D.m; gy = ey - Math.cos(a3) * D.m - alza;
      }
      if (m.pie) m.pie.setMatrixAt(i * 4 + l, local(x, gy, gz + .012, vuelo * .7));
    }
    contacto.setMatrixAt(k, matriz(q.x, suelo + .035, q.z, 0, q.a, 0, .8 * s, 1, 1.5 * s));
  }

  // ═════ Modelo, tablero y vida ═════
  const val = { ...INICIAL, correr: false };
  let serie = simular(val), res = resumen(serie, val.anios), sucio = true;
  const calcular = () => { serie = simular(val); res = resumen(serie, val.anios); sucio = true; };
  const nV = () => res.presas > 0 ? lim(Math.ceil(res.presas / POR_VENADO), 1, NV) : 0, nP = () => res.depredadores > 0 ? lim(Math.ceil(res.depredadores / POR_PUMA), 1, NP) : 0;

  /** La gráfica, igual en el tablero del monte y en el panel: dos ejes, uno por especie. */
  function dibujarSerie(g, w, h, k = 1) {
    const n = indice(val.anios), mi = 30 * k, md = 24 * k, ms = 6 * k, mb = 15 * k;
    let mv = Math.max(200, res.maxPresas * 1.15), mp = 20; for (let i = 0; i <= n; i++) mp = Math.max(mp, serie.P[i] * 1.15); mv = Math.ceil(mv / 100) * 100; mp = Math.ceil(mp / 10) * 10;
    const X = i => mi + i / (ANIOS_MAX / DT) * (w - mi - md), Y = (v, m) => h - mb - v / m * (h - mb - ms);
    g.lineWidth = k; g.font = `${10 * k}px Figtree, sans-serif`; g.textAlign = 'left';
    for (let i = 0; i <= 2; i++) { const y = Y(i / 2, 1); g.strokeStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(mi, y); g.lineTo(w - md, y); g.stroke(); g.fillStyle = '#e8b27a'; g.fillText(Math.round(mv * i / 2), 3 * k, y + 4 * k); g.fillStyle = '#ff8a7a'; g.fillText(Math.round(mp * i / 2), w - md + 4 * k, y + 4 * k); }
    g.fillStyle = '#9fb4c2'; g.textAlign = 'center'; for (const a of [0, 10, 20, 30, 40, 50]) g.fillText(a === 50 ? '50 años' : a, Math.min(X(a / DT), w - md - 14 * k), h - 3 * k);
    // capacidad de carga
    if (val.capacidad <= mv) { g.strokeStyle = 'rgba(160,230,120,.7)'; g.setLineDash([5 * k, 4 * k]); g.beginPath(); g.moveTo(mi, Y(val.capacidad, mv)); g.lineTo(w - md, Y(val.capacidad, mv)); g.stroke(); g.setLineDash([]); g.fillStyle = '#a0e678'; g.textAlign = 'left'; g.fillText('capacidad', mi + 4 * k, Y(val.capacidad, mv) - 3 * k); }
    for (const [d, m, c] of [[serie.V, mv, '#e8a35c'], [serie.P, mp, '#ff6a5a']]) { g.strokeStyle = c; g.lineWidth = 2.4 * k; g.beginPath(); for (let i = 0; i <= n; i += 4) g.lineTo(X(i), Y(d[i], m)); g.lineTo(X(n), Y(d[n], m)); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(X(n), Y(d[n], m), 3.4 * k, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = k; g.beginPath(); g.moveTo(X(n), ms); g.lineTo(X(n), h - mb); g.stroke();
    if (val.anios < 4) { g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.font = `600 ${11 * k}px Figtree, sans-serif`; g.fillText('Pasa los años para dibujar las curvas', (mi + w - md) / 2, h * .42); }
  }
  const texto = lienzo(1024, 640, () => { });
  const situacion = () => res.extintoPresa && res.extintoDep ? 'las dos especies desaparecieron' : res.extintoPresa ? 'sin venados' : res.extintoDep ? 'sin pumas' : res.oscila ? 'suben y bajan en ciclos' : val.anios < .5 ? 'punto de partida' : 'siguen conviviendo';
  function pintarTablero() {
    const g = texto.userData.g; g.clearRect(0, 0, 1024, 640); g.fillStyle = '#10222c'; g.fillRect(0, 0, 1024, 640);
    g.textAlign = 'left'; g.font = '800 44px Figtree, sans-serif'; g.fillStyle = '#f4efe0'; g.fillText(`Año ${fmt(val.anios, val.anios % 1 ? 1 : 0)}`, 34, 60);
    g.font = '700 38px Figtree, sans-serif'; g.fillStyle = '#e8a35c'; g.fillText(`● ${fmt(res.presas, 0)} venados`, 270, 58); g.fillStyle = '#ff6a5a'; g.fillText(`● ${fmt(res.depredadores, 0)} pumas`, 640, 58);
    g.save(); g.translate(20, 88); dibujarSerie(g, 984, 500, 2.2); g.restore();
    g.textAlign = 'center'; g.font = '600 30px Figtree, sans-serif'; g.fillStyle = '#b8d4c0'; g.fillText(situacion(), 512, 624); texto.needsUpdate = true;
  }
  {
    const [x, z] = TABLERO, y = alt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -.38; escena.add(g);
    const madera = detallar(std(0x7a5230), { escala: 4, estirar: [1, 4, 1], relieve: .05, color2: 0x46301a });
    const pz = (geo, mat, px, py, pz2) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz2); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    for (const s of [-2.05, 2.05]) pz(new THREE.CylinderGeometry(.09, .11, 3.6, 8), madera, s, 1.7, -.08);
    pz(new THREE.BoxGeometry(4.24, 2.74, .12), madera, 0, 2.1, -.08);
    pz(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshBasicMaterial({ map: texto, fog: false, color: 0xdddddd }), 0, 2.1, -.01);
    pz(new THREE.BoxGeometry(4.6, .12, .6), madera, 0, 3.56, -.08).rotation.x = .2;
  }
  // Letrero de caza (solo cuando hay cazadores)
  const avisoT = lienzo(256, 160, () => { }), aviso = new THREE.Group(); {
    const x = -5, z = 2.8, y = alt(x, z); aviso.position.set(x, y, z); aviso.rotation.y = .3; escena.add(aviso);
    const m = std(0x7a5230); const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .9, 7), m); p.position.y = .45; const t = new THREE.Mesh(new THREE.BoxGeometry(.9, .56, .06), m); t.position.y = .95; const c = new THREE.Mesh(new THREE.PlaneGeometry(.84, .5), std(0xffffff, { map: avisoT })); c.position.set(0, .95, .032); for (const o of [p, t, c]) { o.castShadow = o.receiveShadow = true; aviso.add(o); }
  }
  function pintarAviso() { const g = avisoT.userData.g; g.fillStyle = '#e9d9ac'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#7a2414'; g.textAlign = 'center'; g.font = '800 40px Figtree, sans-serif'; g.fillText('ZONA DE', 128, 52); g.fillText('CAZA', 128, 96); g.font = '700 30px Figtree, sans-serif'; g.fillStyle = '#3a2a18'; g.fillText(`intensidad ${fmt(val.caza * 100, 0)} %`, 128, 142); avisoT.needsUpdate = true; aviso.visible = val.caza > 0; }

  const camaras = {
    inicio: { pos: [-.6, 5.1, 14.6], mira: [.5, .75, -1], fov: 42, ampMax: 1.6 }, pradera: { pos: [-1.5, 1.9, 8.4], mira: [-.4, .6, 1.4], fov: 40 },
    grafica: { pos: [TABLERO[0] - 2.2, 2.7, TABLERO[1] + 5.6], mira: [TABLERO[0], 2, TABLERO[1]], fov: 42 }, puma: { pos: [ROCA[0] - 2.9, 1.8, ROCA[1] + 2.7], mira: [ROCA[0], .9, ROCA[1]], fov: 36 }, venado: { pos: [-.9, 1.25, 6], mira: [-1.4, .7, 3.4], fov: 36 }
  };
  const visible = m => m.todos.find(q => q.pres > .6);
  const sobreDe = (m, h, def) => () => { const q = visible(m); return q ? [q.x, alt(q.x, q.z) + h + (q.roca ? q.sobre : 0), q.z] : def; };
  const puntos = [
    { id: 'venado', n: 'Venado cola blanca', p: sobreDe(ven, 1.5, [-1.6, 1.2, 3.4]), cam: 'venado' }, { id: 'puma', n: 'Puma', p: sobreDe(pum, 1.15, [ROCA[0], 1.4, ROCA[1]]), cam: 'puma' },
    { id: 'pasto', n: 'Pasto', p: [2.4, .6, 5], cam: 'pradera' }, { id: 'grafica', n: 'Gráfica de poblaciones', p: [TABLERO[0] - 1.2, 4.3, TABLERO[1]], cam: 'grafica' }
  ];

  let primero = true, saludo = false, relojG = 0, antes = '', hK = val.capacidad, hS = 0, hP = 0;
  function cuadro(dt, t) {
    tiempo.value = t; dom.userData.u.t.value = t; mot.userData.u.t.value = t;
    if (val.correr && dt) { val.anios = Math.min(ANIOS_MAX, val.anios + dt * 2); res = resumen(serie, val.anios); if (val.anios >= ANIOS_MAX) { val.correr = false; refrescar(); } }
    if ((relojG -= dt) <= 0 && (sucio || val.correr)) { relojG = .12; sucio = false; pintarTablero(); pintarAviso(); }
    // pasto: la capacidad fija cuánto hay; los venados lo van comiendo
    const carga = res.presas / val.capacidad, k = 1 - Math.exp(-dt * 2); hK += (val.capacidad - hK) * k; hS += (suave(.7, 1.15, carga) * .75 + suave(450, 100, val.capacidad) * .45 - hS) * k; hP += (suave(.75, 1.3, carga) - hP) * k;
    hierba.count = Math.round(NM * lim(.22 + .78 * (hK - 100) / 700, 0, 1)); uHierba.alto.value = mez(1.08, .45, suave(.35, 1.1, carga)) * mez(.75, 1.12, suave(100, 900, hK)); uHierba.seco.value = lim(hS, 0, 1); uSuelo.seco.value = lim(hS, 0, 1); uSuelo.pelado.value = lim(hP + suave(350, 100, hK) * .6, 0, 1);
    const quieto = [nV(), nP()];
    let ci = 0; pum.nEch = 0;
    for (const [m, cuantos, puma] of [[ven, quieto[0], false], [pum, quieto[1], true]]) {
      m.todos.forEach((q, i) => {
        const activo = i < cuantos; q.pres = primero ? +activo : lim(q.pres + (activo ? 1.4 : -1.1) * dt, 0, 1);
        if (q.pres > 0) {
          if (dt) pensar(q, puma, dt);
          const vM = q.vM ?? (q.roca ? 0 : q.v); q.v += lim(vM - q.v, -dt * 1.6, dt * 1.1); if (q.v < .01 && !vM) q.v = 0;
          q.x += Math.sin(q.a) * q.v * dt; q.z += Math.cos(q.a) * q.v * dt;
          q.fase = (q.fase + q.v * dt / ((puma ? PUM.paso : VEN.paso) * q.esc * (q.v > .8 ? 1.35 : 1))) % 1;
          q.cab += (q.cabM - q.cab) * (primero ? 1 : 1 - Math.exp(-dt * 3));
          q.echado += ((q.est === 'echado' ? 1 : 0) - q.echado) * (primero ? 1 : 1 - Math.exp(-dt * 2.2));
          q.cola += ((q.est === 'huye' ? 1 : 0) - q.cola) * (1 - Math.exp(-dt * 6));
        }
        pose(m, i, q, ci++, t);
      });
      if (m.ech) { m.ech.count = m.nEch; m.ech.instanceMatrix.needsUpdate = true; }
      for (const o of [m.torso, m.cabeza, m.extra, ...m.cola, ...m.del, ...m.tra, m.pie]) if (o) { o.instanceMatrix.needsUpdate = true; const por = o.instanceMatrix.count / m.n, ult = m.todos.reduce((a, q, i) => q.pres > 0 ? i + 1 : a, 0); o.count = ult * por; }
    }
    contacto.instanceMatrix.needsUpdate = true; primero = false; colaRoca.visible = pum.todos[0].pres > .6;
    const s = `${res.extintoPresa}${res.extintoDep}`; if (s !== antes) { if (antes && saludo) { if (res.extintoPresa || res.extintoDep) { audio.efecto('error'); avisar(res.extintoPresa ? 'Ya no quedan venados. Sin alimento, los pumas tampoco pueden quedarse.' : 'Desaparecieron los pumas. Sin depredador, los venados crecen hasta donde aguante el pasto.', 7); } } antes = s; }
    if (!saludo && t > 1) { saludo = true; avisar(`Cada venado dibujado representa unos ${POR_VENADO} venados y cada puma, unos ${POR_PUMA}. Es un modelo didáctico, no datos de un parque real. Mueve «Años» o activa «Pasar los años».`, 9); }
  }
  // unos segundos de vida antes del primer cuadro, para que arranquen en poses naturales
  ven.todos.forEach((q, i) => { q.est = ['pasta', 'anda', 'pasta', 'alerta'][i % 4]; q.t = 2 + (i % 5); q.v = q.est === 'anda' ? .4 : 0; q.vM = q.v; q.cab = q.cabM = q.est === 'pasta' ? 2.25 : q.est === 'anda' ? .32 : 0; });
  pum.todos.forEach((q, i) => { if (i > 1) { q.est = ['anda', 'quieto', 'echado'][i % 3]; q.t = 3 + (i % 4); q.echado = q.est === 'echado' ? 1 : 0; q.v = q.est === 'anda' ? .35 : 0; } q.vM = q.v; q.cabM = q.cab = 0; });
  cuadro(0, 0);

  const ray0 = V();
  const cercaDe = (ray, m, h) => m.todos.some(q => q.pres > .5 && ray.ray.distanceSqToPoint(ray0.set(q.x, alt(q.x, q.z) + h + (q.roca ? q.sobre : 0), q.z)) < .3);
  const tocado = ray => { if (cercaDe(ray, pum, .55)) return 'puma'; if (cercaDe(ray, ven, .75)) return 'venado'; if (ray.ray.distanceSqToPoint(ray0.set(TABLERO[0], alt(...TABLERO) + 2.1, TABLERO[1])) < 3.4) return 'grafica'; };

  return {
    ambiente: 'bosque', valores: val, camaras, puntos,
    controles: [
      { id: 'presas', t: 'r', n: 'Venados al inicio', min: 0, max: 400, paso: 5, d: 0 }, { id: 'depredadores', t: 'r', n: 'Pumas al inicio', min: 0, max: 60, paso: 1, d: 0 },
      { id: 'capacidad', t: 'r', n: 'Venados que aguanta el pasto', min: 100, max: 1000, paso: 10, d: 0 }, { id: 'caza', t: 'r', n: 'Caza (venados y pumas)', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'anios', t: 'r', n: 'Años transcurridos', min: 0, max: 50, paso: .5, d: 1 }, { id: 'correr', t: 's', n: 'Pasar los años' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(id, v) {
      if (id === 'reiniciar') { Object.assign(val, INICIAL, { correr: false }); calcular(); antes = ''; audio.efecto('toque'); return true; }
      if (id === 'correr') { val.correr = !!v; if (val.correr && val.anios >= ANIOS_MAX) val.anios = 0; res = resumen(serie, val.anios); sucio = true; audio.efecto('clic'); return true; }
      if (id === 'anios') { val.anios = lim(+v, 0, ANIOS_MAX); res = resumen(serie, val.anios); sucio = true; return; }
      const r = { presas: [0, 400], depredadores: [0, 60], capacidad: [100, 1000], caza: [0, 1] }[id]; if (!r) return;
      val[id] = lim(+v, ...r); calcular();
    },
    estado: () => ({ presasIni: val.presas, depredadoresIni: val.depredadores, presas: res.presas, depredadores: res.depredadores, capacidad: val.capacidad, caza: val.caza, anios: val.anios, extintoPresa: res.extintoPresa, extintoDep: res.extintoDep, oscila: res.oscila, maxPresas: res.maxPresas, correr: val.correr }),
    lecturas: () => [['Año', fmt(val.anios, 1)], ['Venados', fmt(res.presas, 0)], ['Pumas', fmt(res.depredadores, 0)], ['Máximo de venados', fmt(res.maxPresas, 0)], ['Capacidad del pasto', fmt(val.capacidad, 0) + ' venados'], ['Situación', situacion()]],
    grafica: { titulo: 'Venados (eje izq.) y pumas (eje der.)', leyenda: [['#e8a35c', 'venados'], ['#ff6a5a', 'pumas'], ['#a0e678', 'capacidad']], dibujar(g, w, h) { g.clearRect(0, 0, w, h); dibujarSerie(g, w, h, 1); } },
    tocar(ray) { const id = tocado(ray); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!tocado(ray),
    sueloCamara: p => alt(p.x, p.z) + .45,
    alIr(c) { if (c === 'venado') Object.assign(ven.todos[0], { x: -1.4, z: 3.4, a: 1.25, est: 'alerta', t: 8, v: 0, vM: 0, cabM: -.05 }); },
    foco: () => esc.orb.d, tick: cuadro
  };
}
