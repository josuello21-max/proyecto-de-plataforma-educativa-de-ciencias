// La flor del papo: polinización, fruto, semilla y planta nueva; y el esqueje, que la copia.
import { azar, ruido, fbm, detallar, instancias, colorear, matriz, unir, mallaSDF, smin, elip, caps, lim, mez, suave, fmt, tubo, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js';
import { estadoFlor, avances, colorHija, diaGerminacion, logistico, tasaCrecimiento, DIAS, DIA_FRUTO, DIA_SEMILLA, ALTURA_ADULTA, AGUA_MIN } from '../modelos/flor.js';

const ZC = 1.7, TONO = .985, HX = 2.45, HZ = ZC + .06;
const ETAPAS = { flor: 'Flor abierta', polinizada: 'Polinizada', fruto: 'Fruto', semilla: 'Semilla', plantula: 'Plántula', adulta: 'Planta adulta' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), Yv = V(0, 1, 0);
  const val = { dia: 0, agua: .6, luz: .8 };
  let polinizada = false, clones = 0, tonoHija = TONO, avisado = {};
  const SOL = V(-8, 12, 7), dirAtras = V(-.4, .55, -.72).normalize(), viento = { value: 0 }, solV = { value: V() };
  escena.fog = new THREE.FogExp2(0x4a6636, .04); escena.environment = esc.entorno({ arriba: 0xd4e8d0, abajo: 0x3a3020, luces: [[-7, 8, 7, 6, 5, 0xfff0d4, 7], [8, 3, 3, 3, 7, 0xffd8c0, 3], [2, 6, -8, 8, 3, 0xd8ff9a, 4]], fuerza: .7 }); escena.environmentIntensity = .6;
  esc.sol = dirAtras.clone().multiplyScalar(60); esc.rayos = .75; esc.bloom.strength = .24; esc.dof.uniforms.uAp.value = .34; esc.fin.uniforms.uTinte.value.set(1.04, 1, .94); esc.fin.uniforms.uSat.value = 1.08; esc.fin.uniforms.uVin.value = .62; esc.fin.uniforms.uColRayos.value.set(1, .9, .6);
  const dom = cielo({ cenit: 0x2f5a48, horizonte: 0x6f8c4c, sol: dirAtras.toArray(), brillo: .8, nubes: .2 }); escena.add(dom);
  const L = new THREE.DirectionalLight(0xffe6b8, 3.4); L.position.copy(SOL); L.target.position.set(0, 2, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -7, right: 7, top: 8, bottom: -6, near: 4, far: 32 }); L.shadow.bias = -.0005; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0xffd0b0, 1.5); contra.position.set(5, 5, -7); const hemi = new THREE.HemisphereLight(0xd6ead2, 0x4a3a20, .75); escena.add(L, L.target, contra, hemi);

  // ——— Hojas ———
  const hojaGeo = (w, l, ny = 16, diente = 0) => { const v = [], uv = [], ix = []; for (let j = 0; j <= ny; j++) { const t = j / ny, an = w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(t * 1.01, 1), .72)), .9) * (1 - .25 * t) * (1 + diente * ((j % 2) - .5)) + .004; for (const s of [-1, -.5, 0, .5, 1]) { v.push(s * an, -t * t * l * .25 + Math.abs(s) * an * .28 + Math.sin(t * 9 + s * 4) * w * .04 * Math.abs(s), t * l); uv.push(s, t); } if (j) for (let i = 0; i < 4; i++) { const a = (j - 1) * 5 + i; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  const hojaM = (color = 0xffffff, fuerza = 1, cc = .25) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: .5, clearcoat: cc, clearcoatRoughness: .3, side: THREE.DoubleSide }); m.defines = { USE_UV: '' }; m.onBeforeCompile = s => { s.uniforms.uS = solV; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uS;').replace('#include <color_fragment>', '#include <color_fragment>\n{float x=vUv.x,y=vUv.y;float nerv=smoothstep(.035,.0,abs(x));float lat=smoothstep(.09,.0,abs(fract((y-abs(x)*.28)*6.)-.5)-.0)*(1.-abs(x)*.7);diffuseColor.rgb*=.9+.22*lat;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+vec3(.04,.05,0.),nerv*.8+lat*.2);}').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{float b=pow(max(dot(normalize(-vViewPosition),uS),0.),2.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.2,.35)*(b*1.4+.08)*${fuerza.toFixed(2)};}`); }; m.customProgramCacheKey = () => 'hojaF' + fuerza; return m; };
  const verdes = [0x2f5a1c, 0x3f6c1e, 0x4f7a24, 0x274a1d, 0x5f8a2c], tono = (i, c) => c.set(verdes[Math.floor(R() * 5)]).multiplyScalar(.75 + R() * .6);

  // ——— Jardín de fondo ———
  const lejos = instancias(hojaGeo(.44, 1.2, 4, .2), hojaM(0xffffff, .55, 0), 3300, () => { const x = (R() - .5) * 40, z = -8 - R() * 14; return matriz(x, R() * R() * 12 + ruido(x, z), z, R() * .9 - .1, R() * 6.283, R() - .5, .7 + R() * 1.1); }, { sombra: false }); colorear(lejos, (i, c) => c.set(verdes[i % 5]).multiplyScalar(.25 + R() * R() * 1.3)); lejos.frustumCulled = false; escena.add(lejos);
  const matas = instancias(hojaGeo(.2, .85, 6, .2), hojaM(0xffffff, .5, 0), 1100, i => { const g = Math.floor(i / 16), x = ((g * 7.31) % 1 - .5) * 30, z = -2.2 - ((g * 3.77) % 1) * 5.5, a = i * 2.4; return matriz(x, .05 + (i % 16) * .09, z, -.7 + (i % 16) * .04 + R() * .3, a, 0, .8 + R() * .6); }); colorear(matas, (i, c) => c.set(verdes[i % 5]).multiplyScalar(.45 + R() * .7)); matas.frustumCulled = false; escena.add(matas);
  const borrosas = []; for (let i = 0; i < 9; i++) borrosas.push([(i - 4) * 3.3 + R() * 2, 1.2 + R() * 4.2, -7.5 - R() * 4]);
  { const g = new THREE.CircleGeometry(.42, 20, 0, 6.283), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = .72 + .28 * Math.abs(Math.cos(a * 2.5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, -.12); } escena.add(instancias(g, new THREE.MeshStandardMaterial({ color: 0xc81e46, emissive: 0x5a0a1a, roughness: .7, side: THREE.DoubleSide }), 9, i => matriz(...borrosas[i], R() * .6 - .3, R() - .5, R() * 6, .6 + R() * .4), { sombra: false })); }

  { const t = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.6, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(i % 7 ? 0xd8f08a : 0xffd0a0), transparent: true, opacity: .06 + R() * .16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set((R() - .5) * 30, 1.5 + R() * 8, -7 - R() * 3); sp.scale.setScalar(.35 + R() * .9); escena.add(sp); } }

  // ——— Suelo en corte: la cara de frente deja ver las raíces ———
  const humedo = { value: .6 };
  const tierraM = (cara) => { const m = new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: .4 }); m.onBeforeCompile = s => { s.uniforms.uH = humedo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uH;float rel;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
    {float a=fbm(vW*2.6),g=fbm(vW*14.),gr=fbm(vW*40.);float prof=-vW.y+fbm(vW*1.3)*.35;
     vec3 c=mix(vec3(.052,.03,.016),vec3(.17,.085,.032),smoothstep(.45,.75,prof)); c=mix(c,vec3(.3,.18,.075),smoothstep(1.15,1.5,prof));
     c*=.5+1.0*g; c*=.7+.6*gr; float pie=smoothstep(.6,.75,fbm(vW*5.5+7.)); c=mix(c,vec3(.2,.15,.09)*(.5+g),pie*.55*smoothstep(.25,.8,prof));
     float org=smoothstep(.62,.68,fbm(vW*vec3(9.,4.,9.)+3.)); c=mix(c,vec3(.22,.13,.04),org*(1.-smoothstep(.1,.5,prof)));
     c*=mix(1.35,.68,uH); rel=a*.09+g*.03+gr*.01+pie*.03; diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(rel)*r1+dFdy(rel)*r2));}`); }; m.customProgramCacheKey = () => 'tierraF'; return m; };
  const borde = x => ZC + (ruido(x * 1.7) * .05);
  { const g = new THREE.PlaneGeometry(50, 26, 200, 90).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 13 + ZC, atras = 1 - suave(ZC - 1.2, ZC, z); p.setXYZ(i, x, (fbm(x * .5, z * .5) * .35 + fbm(x * 3, z * 3) * .05) * atras, z > ZC - .01 ? borde(x) : z); } g.computeVertexNormals(); const suelo = new THREE.Mesh(g, tierraM()); suelo.receiveShadow = true; escena.add(suelo);
    const f = new THREE.PlaneGeometry(50, 3.4, 220, 26).translate(0, -1.7, 0), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, y > -.01 ? borde(x) : ZC - .05 + fbm(x * 2.2, y * 2.6) * .09); } f.computeVertexNormals(); const corte = new THREE.Mesh(f, tierraM(true)); corte.receiveShadow = true; escena.add(corte); }
  { const pg = new THREE.IcosahedronGeometry(1, 1), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + ruido(pp.getX(i) * 2, pp.getY(i) * 2, pp.getZ(i) * 2) * .5; pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k, pp.getZ(i) * k); } pg.computeVertexNormals();
    const piedras = instancias(pg, detallar(new THREE.MeshStandardMaterial({ roughness: .85 }), { escala: 9, relieve: .02, extra: 'diffuseColor.rgb*=.6+.8*fbm(vObj*14.);' }), 150, i => { let x = (R() - .5) * 20; const y = -.25 - Math.pow(R(), .7) * 1.9; if (Math.abs(x - HX) < .85 && y > -1.5) x += 1.8; const e = .025 + R() * R() * .11 * (.4 - y); return matriz(x, y, ZC - .03, R() * 6, R() * 6, R() * 6, e * 1.3, e, e * .8); }, { sombra: false }); colorear(piedras, (i, c) => c.set([0x8a7a60, 0x6a5238, 0x9a8a74, 0x54422c][i % 4]).multiplyScalar(.6 + R() * .5)); escena.add(piedras); }
  const cesped = instancias(hojaGeo(.024, .34, 2), hojaM(0xffffff, .6), 4200, () => { const x = (R() - .5) * 22, z = ZC - Math.pow(R(), 1.6) * 7; if (Math.abs(x - 2.45) < .9 && z > .2) return matriz(0, -9, 0); return matriz(x, -.02, z, -1.15 - R() * .5, R() * 6.283, 0, (.4 + R() * .9) * (z > ZC - .5 ? .5 : 1)); }, { sombra: false }); colorear(cesped, (i, c) => c.set(0x4a6a1e).multiplyScalar(.6 + R() * .7)); escena.add(cesped);
  const hojarasca = instancias(hojaGeo(.07, .2, 3), new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), 500, () => { const x = (R() - .5) * 18, z = ZC - .25 - R() * 6; return matriz(x, .03 + fbm(x * .5, z * .5) * .3, z, (R() - .5) * .4, R() * 6, (R() - .5) * .5, .6 + R() * .6); }, { sombra: false }); colorear(hojarasca, (i, c) => c.set([0x6e3f1b, 0x8a5a24, 0x4c2f18, 0x9a6a22][i % 4])); escena.add(hojarasca);

  // ——— Planta madre ———
  const K = 1.24, F = V(-.45, 3.45, .1), EJE = V(.12, .66, .74).normalize(), QF = new THREE.Quaternion().setFromUnitVectors(Yv, EJE);
  const OV = F.clone().add(V(-.02, -.56, -.14));
  const tallo = detallar(new THREE.MeshStandardMaterial({ color: 0x5c6a2c, roughness: .8 }), { escala: 7, estirar: [1, .3, 1], relieve: .03, color2: 0x6b4a28, contraste: 1.4 });
  const vara = (pts, r, m = tallo, seg = 40) => { const o = new THREE.Mesh(tubo(pts, r, seg, 9), m); o.castShadow = o.receiveShadow = true; escena.add(o); return o; };
  const base = [-1.5, -.05, -.6];
  vara([base, [-1.25, 1.1, -.55], [-.75, 2.15, -.3], [OV.x, OV.y - .46, OV.z - .02]], .11);
  const ramas = [[[-1.3, .9, -.55], [-2.3, 1.8, -.4], [-3, 2.9, -.2]], [[-1.0, 1.6, -.45], [-.1, 2.1, -1.1], [1.1, 3.1, -1.6]], [[-1.25, 1.2, -.55], [-2.1, 2.9, -1.2], [-2.2, 4.6, -1.5]], [[-.75, 2.15, -.3], [-1.3, 3.3, -1.2], [-.7, 4.5, -1.9]]];
  ramas.forEach(r => vara(r, .045));
  const hojas = []; for (const r of ramas) { const c = new THREE.CatmullRomCurve3(r.map(p => V(...p))); for (let i = 0; i < 17; i++) { const p = c.getPoint(.25 + i * .045), a = i * 2.4 + R(); hojas.push([p.x, p.y, p.z, R() * .7 - .15, a, R() * .6 - .3, .75 + R() * .55]); } }
  hojas.push([-.95, 1.85, -.4, .15, -1.3, .2, 1.25], [-1.2, 1.2, -.5, .25, 1.35, -.2, 1.15], [-.85, 2.0, -.5, -.1, 2.3, .1, 1]);
  const hm = instancias(hojaGeo(.33, .95, 22, .16), hojaM(), hojas.length, i => { const h = hojas[i]; return matriz(...h); }); colorear(hm, tono); hm.frustumCulled = false; escena.add(hm);
  { const br = []; for (const [p, s] of [[[-3, 2.95, -.2], 1], [[-.7, 4.55, -1.9], .85]]) { br.push({ geo: new THREE.SphereGeometry(1, 14, 12), m: matriz(p[0], p[1] + .2, p[2], 0, 0, 0, .1 * s, .24 * s, .1 * s), color: 0xc2224a }); for (let k = 0; k < 6; k++) br.push({ geo: new THREE.ConeGeometry(.045, .32, 5).translate(0, .16, 0), m: matriz(p[0] + Math.cos(k) * .06 * s, p[1], p[2] + Math.sin(k) * .06 * s, Math.sin(k) * .35, 0, -Math.cos(k) * .35, s), color: 0x4a7a22 }); } escena.add(new THREE.Mesh(unir(br), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }))); }

  // ——— La flor ———
  const petaloGeo = (L_ = 2.05, W = 1.12) => {
    const nu = 46, nv = 40, v = [], uv = [], ix = [], rad = [], alt = []; let r = .07, h = 0;
    for (let j = 0; j <= nu; j++) { const u = j / nu, th = .28 + 1.34 * Math.pow(u, 1.25); rad.push(r); alt.push(h); r += Math.sin(th) * L_ / nu; h += Math.cos(th) * L_ / nu; }
    for (let j = 0; j <= nu; j++) {
      const u = j / nu, punta = u > .68 ? Math.sqrt(Math.max(0, 1 - ((u - .68) / .32) ** 2 * .94)) : 1, w = W * (.09 + .91 * suave(0, .82, u)) * punta;
      for (let i = 0; i <= nv; i++) { const s = i / nv * 2 - 1, onda = Math.sin(s * 9 + u * 5) * .075 * u * u * u + Math.sin(s * 21) * .018 * suave(.5, 1, u) + Math.abs(Math.sin(s * 7.5)) * -.035 * suave(.1, .6, u);
        v.push(s * w, alt[j] + s * s * w * .16 * (1 - u * .4) + onda + s * .1 * u - (i === 0 || i === nv ? .01 : 0), rad[j] + onda * .35 + (j === nu ? Math.sin(s * 13) * .03 : 0)); uv.push(s, u); }
      if (j) for (let i = 0; i < nv; i++) { const a = (j - 1) * (nv + 1) + i; ix.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const petG = petaloGeo();
  const petaloM = (hue, marchito) => { const u = { uA: { value: new THREE.Color().setHSL(hue, .9, .4) }, uB: { value: new THREE.Color().setHSL((hue + .985) % 1, .9, .13) }, uM: marchito ?? { value: 0 }, uS: solV };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .52, side: THREE.DoubleSide, sheen: .25, sheenRoughness: .35, sheenColor: new THREE.Color(0xff5a6a), envMapIntensity: .3 }); m.defines = { USE_UV: '' };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uA,uB,uS;uniform float uM;float vena,rel;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      {float s=vUv.x,u=vUv.y;float n=fbm(vec3(s*6.,u*5.,1.));
       float ang=s*(1.+.18*u)+(n-.5)*.07;float v1=1.-smoothstep(.0,.16,abs(fract(ang*4.5)-.5)*(.6+u));float v2=1.-smoothstep(.0,.2,abs(fract(ang*13.+sin(u*11.+s*5.)*.12)-.5));
       vena=max(v1*(1.-u*.45),v2*.5*smoothstep(.15,.5,u)*(1.-smoothstep(.75,1.,u)));
       float centro=1.-smoothstep(.2,.42,u+v1*.13+(n-.5)*.12);vec3 c=uA*(.82+.36*n);c=mix(c,uA*vec3(1.2,1.9,1.8)+.06,smoothstep(.72,1.,u)*.35+smoothstep(.75,1.,abs(s))*.2);
       c=mix(c,uA*.45,vena*.75);c=mix(c,vec3(.9,.5,.55),(1.-smoothstep(.0,.05,abs(u-.34-v1*.14)))*v1*.5);c=mix(c,uB*(1.+vena*.8),centro);
       c=mix(c,vec3(.16,.06,.035)*(.5+n),uM);rel=vena*-.012+vnoise(vec3(s*60.,u*60.,0.))*.0025+n*.01;diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(rel)*r1+dFdy(rel)*r2));}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float b=pow(max(dot(normalize(-vViewPosition),uS),0.),2.);totalEmissiveRadiance+=diffuseColor.rgb*(.07+b*1.1)*(1.-uM*.8)*(.6+.5*smoothstep(.2,1.,vUv.y));}`); }; m.customProgramCacheKey = () => 'petalo'; return m; };

  /** Construye una flor con el eje en +Y; `angulos` son los pétalos presentes. */
  const crearPetalos = (mat, angulos) => angulos.map((a, i) => { const giro = new THREE.Group(), p = new THREE.Mesh(petG, mat); giro.rotation.y = a * Math.PI / 180; giro.position.y = i * .006; p.castShadow = true; p.receiveShadow = true; giro.add(p); return { giro, p, a }; });
  const marchito = { value: 0 }, flor = new THREE.Group(); flor.position.copy(F); flor.quaternion.copy(QF); flor.scale.setScalar(K); escena.add(flor);
  const petalos = crearPetalos(petaloM(TONO, marchito), [68, 137, 220, 292]); petalos.forEach(o => flor.add(o.giro));

  // Columna de estambres (translúcida: se ve pasar el tubo polínico) con anteras, y los cinco estigmas
  const colPts = [V(0, -.05, 0), V(0, .75, .02), V(.0, 1.6, .14), V(.01, 2.25, .42), V(.02, 2.55, .6)], colC = new THREE.CatmullRomCurve3(colPts);
  const columna = new THREE.Group(); flor.add(columna);
  const colM = new THREE.MeshPhysicalMaterial({ color: 0xff7d8c, emissive: 0x551018, roughness: .35, clearcoat: .6, transparent: true, opacity: .52, depthWrite: false });
  const colG = new THREE.TubeGeometry(colC, 60, .085, 14); { const p = colG.attributes.position, n = colG.attributes.normal; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 15) / 60, k = -.04 * t + .07 * Math.exp(-t * 9); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } }
  const colMesh = new THREE.Mesh(colG, colM); colMesh.renderOrder = 3; columna.add(colMesh);
  const NA = 90, fil = [], ant = [], polen = [];
  for (let i = 0; i < NA; i++) { const t = .55 + .34 * (i / NA) + (R() - .5) * .03, p = colC.getPoint(t), tg = colC.getTangent(t), a = i * 2.39996, d = V(Math.cos(a), 0, Math.sin(a)).addScaledVector(tg, -V(Math.cos(a), 0, Math.sin(a)).dot(tg)).normalize(), l = .14 + R() * .1, f = p.clone().addScaledVector(d, l).addScaledVector(tg, .06 + R() * .04);
    fil.push({ geo: tubo([p.clone().addScaledVector(d, .04).toArray(), p.clone().addScaledVector(d, l * .65).addScaledVector(tg, .012).toArray(), f.toArray()], .009, 6, 5), color: 0xff9a92 }); ant.push({ p: f, a: R() * 6, b: R() * 6 }); for (let k = 0; k < 9; k++) polen.push(f.clone().add(V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.042))); }
  columna.add(new THREE.Mesh(unir(fil), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, emissive: 0x3a0c10 })));
  const oro = new THREE.MeshPhysicalMaterial({ color: 0xffc21a, emissive: 0x6a3a00, roughness: .42, clearcoat: .5 });
  const anteras = instancias(new THREE.SphereGeometry(1, 10, 8), oro, NA, i => matriz(...ant[i].p.toArray(), ant[i].a, ant[i].b, 0, .026, .045, .03)); columna.add(anteras);
  columna.add(instancias(new THREE.IcosahedronGeometry(.012, 0), oro, polen.length, i => matriz(...polen[i].toArray()), { sombra: false }));
  const punta = colC.getPoint(1), estigmas = [], pelos = [];
  const estM = new THREE.MeshPhysicalMaterial({ color: 0xc4103a, roughness: .6, sheen: 1, sheenColor: new THREE.Color(0xff6a80), emissive: 0x2a0008 });
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3, q = punta.clone().add(V(Math.cos(a) * .19, .2, Math.sin(a) * .19)); estigmas.push(q); columna.add(new THREE.Mesh(tubo([punta.toArray(), punta.clone().lerp(q, .5).add(V(0, .05, 0)).toArray(), q.toArray()], .02, 10, 6), estM)); const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 18, 14), estM); b.position.copy(q); b.scale.y = .8; b.castShadow = true; columna.add(b); for (let i = 0; i < 60; i++) pelos.push(q.clone().add(V(R() - .5, R() - .3, R() - .5).normalize().multiply(V(.076, .064, .076)))); }
  columna.add(instancias(new THREE.IcosahedronGeometry(.009, 0), estM, pelos.length, i => matriz(...pelos[i].toArray()), { sombra: false }));
  const polenE = instancias(new THREE.IcosahedronGeometry(.02, 1), new THREE.MeshStandardMaterial({ color: 0xffd438, emissive: new THREE.Color(0x9a6000) }), 40, i => { const q = estigmas[i % 5]; return matriz(q.x + (R() - .5) * .08, q.y + .05 + R() * .025, q.z + (R() - .5) * .08); }, { sombra: false }); polenE.visible = false; columna.add(polenE);

  // Sépalos: solo los de atrás, para ver el ovario en corte
  const sepG = hojaGeo(.2, .95, 10), sepM = new THREE.MeshStandardMaterial({ color: 0x7aa630, roughness: .7, side: THREE.DoubleSide, emissive: 0x1c300c });
  const sepalos = new THREE.Group(); sepalos.position.copy(OV).add(V(0, -.3, -.05)); escena.add(sepalos);
  for (const a of [95, 140, 180, 220, 265]) { const g = new THREE.Group(); g.rotation.y = a * Math.PI / 180; const s = new THREE.Mesh(sepG, sepM); s.rotation.x = -1.2; s.position.z = .3; s.castShadow = true; g.add(s); sepalos.add(g); }

  // ——— Ovario en corte y óvulos ———
  const ov = new THREE.Group(); ov.position.copy(OV); ov.rotation.z = -.08; escena.add(ov);
  const RX = .4, RY = .52;
  const cascM = new THREE.MeshPhysicalMaterial({ color: 0x6fa02c, roughness: .55, clearcoat: .3, side: THREE.DoubleSide }), caraM = new THREE.MeshStandardMaterial({ color: 0xcfe08a, roughness: .75, side: THREE.DoubleSide, emissive: 0x23300a }), huecoM = new THREE.MeshStandardMaterial({ color: 0xaab85c, roughness: .8, side: THREE.BackSide, emissive: 0x20260a });
  detallar(cascM, { escala: 14, relieve: .012, extra: 'diffuseColor.rgb*=.75+.5*fbm(vObj*26.);' }); detallar(caraM, { escala: 22, relieve: .006, extra: 'diffuseColor.rgb*=.82+.36*fbm(vObj*30.);' });
  // La cápsula termina en punta: se estrecha y alarga la parte de arriba
  const fx = y => 1 - .45 * suave(.35, 1, y), fy = y => y * (1 + .2 * suave(.45, 1, y));
  const valvas = [-1, 1].map(s => { const g = new THREE.Group(); g.position.y = -RY * .9; const h = new THREE.Group(); h.position.y = RY * .9; g.add(h);
    const sg = new THREE.SphereGeometry(1, 30, 40, s < 0 ? Math.PI : Math.PI * 1.5, Math.PI / 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), gajo = 1 + .05 * Math.abs(Math.sin(Math.atan2(sp.getX(i), sp.getZ(i)) * 5)); sp.setXYZ(i, sp.getX(i) * fx(y) * gajo, fy(y), sp.getZ(i) * fx(y) * gajo); } sg.computeVertexNormals();
    const casco = new THREE.Mesh(sg, cascM); casco.scale.set(RX, RY, RX); casco.castShadow = true;
    const hueco = new THREE.Mesh(casco.geometry, huecoM); hueco.scale.set(RX * .8, RY * .84, RX * .8);
    const f = new THREE.Shape(), n = 30; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; f[i ? 'lineTo' : 'moveTo'](s * Math.cos(a) * RX * fx(Math.sin(a)), fy(Math.sin(a)) * RY); } for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + i / n * Math.PI; f.lineTo(s * Math.cos(a) * RX * fx(Math.sin(a)) * .76, fy(Math.sin(a)) * RY * .82); }
    h.add(casco, hueco, new THREE.Mesh(new THREE.ShapeGeometry(f), caraM)); ov.add(g); return g; });
  const placenta = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, RY * 1.6, 10), caraM); placenta.position.z = -.08; ov.add(placenta);
  const ovulos = []; for (let j = 0; j < 5; j++) for (const s of [-1, 1]) ovulos.push(V(s * .11, .26 - j * .13 + (s > 0 ? -.04 : 0), -.03 + (j % 2) * .02)); for (let j = 0; j < 4; j++) ovulos.push(V(0, .2 - j * .14, -.2));
  const semM = new THREE.MeshPhysicalMaterial({ color: 0xfff6dc, roughness: .3, clearcoat: .8, emissive: 0x3a3424 });
  const semG = new THREE.SphereGeometry(1, 16, 12); { const p = semG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, x * (1 - .25 * Math.max(0, x) * (1 - Math.abs(y)))); } semG.computeVertexNormals(); }
  const semillas = ovulos.map((p, i) => { const m = new THREE.Mesh(semG, semM); m.position.copy(p); m.castShadow = true; ov.add(m); return m; });
  const hilos = new THREE.Mesh(unir(ovulos.map(p => ({ geo: tubo([[0, p.y - .02, -.08], [p.x * .5, p.y, -.06], [p.x, p.y, p.z]], .008, 6, 5) }))), caraM); ov.add(hilos);
  const estilo = vara([OV.clone().add(V(0, RY * .85, -.03)).toArray(), OV.clone().lerp(F, .7).toArray(), F.toArray()], .075, new THREE.MeshPhysicalMaterial({ color: 0xc8d880, roughness: .4, transparent: true, opacity: .6, depthWrite: false }), 16); estilo.renderOrder = 2;
  const pedicelo = new THREE.Mesh(new THREE.LatheGeometry([[.001, -.34], [.1, -.3], [.11, -.16], [.17, -.04], [.21, .04], [.15, .1], [.001, .12]].map(q => new THREE.Vector2(...q)), 28), sepM); pedicelo.position.copy(OV).add(V(.035, -.54, -.24)); pedicelo.castShadow = true; escena.add(pedicelo);

  // Tubo polínico: del estigma a un óvulo
  const enMundo = p => p.clone().multiplyScalar(K).applyQuaternion(QF).add(F);
  const caminoT = new THREE.CatmullRomCurve3([enMundo(estigmas[1]), ...[1, .86, .68, .5, .3, .12].map(t => enMundo(colC.getPoint(t))), F.clone(), OV.clone().add(V(.02, RY * .6, 0)), OV.clone().add(ovulos[1]).add(V(0, .06, .05))]);
  const tuboP = new THREE.Mesh(new THREE.TubeGeometry(caminoT, 160, .022, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, .5) })); tuboP.visible = false; escena.add(tuboP);
  const chispa = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.5, 1.2) })); chispa.visible = false; escena.add(chispa);

  // ——— Semillas que caen y planta hija ———
  const NS = 7, caen = []; const semCae = new THREE.MeshPhysicalMaterial({ color: 0x5a3416, roughness: .45, clearcoat: .5 });
  for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(semG, semCae); m.scale.set(.075, .1, .07); m.castShadow = true; m.visible = false; escena.add(m); caen.push({ m, fin: i === 0 ? V(HX, -.3, HZ + .05) : V(-.2 + i * .36 + R() * .3, .1, .4 + R() * .9) }); }
  const hija = new THREE.Group(); escena.add(hija);
  const raizM = new THREE.MeshStandardMaterial({ color: 0xf0e6c4, roughness: .6, emissive: 0x3a3420 }), tallo2 = new THREE.MeshStandardMaterial({ color: 0x8ab040, roughness: .65, emissive: 0x16240a });
  const raiz = (pts, r) => { const m = new THREE.Mesh(tubo(pts.map(p => [p[0], p[1], p[2] ?? HZ + .05]), r, 40, 7), raizM); hija.add(m); m.userData.n = m.geometry.index.count; return m; };
  const crecerRaiz = (m, k) => { m.visible = k > .01; m.geometry.setDrawRange(0, Math.floor(lim(k, 0, 1) * 40) * 42); };
  const radicula = raiz([[HX, -.36], [HX - .02, -.52], [HX + .04, -.72], [HX - .03, -.95], [HX + .02, -1.2]], .028);
  const laterales = [[[HX, -.5], [HX - .25, -.58], [HX - .5, -.78]], [[HX + .02, -.62], [HX + .3, -.68], [HX + .55, -.92]], [[HX + .02, -.82], [HX - .2, -.95], [HX - .32, -1.18]], [[HX - .01, -.95], [HX + .18, -1.06], [HX + .26, -1.3]], [[HX, -.34], [HX - .3, -.3], [HX - .62, -.45]], [[HX, -.34], [HX + .34, -.32], [HX + .7, -.5]]].map(p => raiz(p, .014));
  const curvaR = new THREE.CatmullRomCurve3([[HX, -.36], [HX - .02, -.52], [HX + .04, -.72], [HX - .03, -.95], [HX + .02, -1.2]].map(q => V(q[0], q[1], HZ + .05)));
  const NPR = 260, pelosR = instancias(new THREE.CylinderGeometry(.0016, .003, 1, 3).translate(0, .5, 0), raizM, NPR, i => { const q = curvaR.getPoint(.18 + .68 * i / NPR), a = (i % 2 ? 1 : -1) * (1.35 + R() * .5); return matriz(q.x, q.y, q.z, R() * .4, 0, a, 1, .06 + R() * .09, 1); }, { sombra: false }); hija.add(pelosR);
  const cubierta = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, 6.283, 0, 2.1), new THREE.MeshPhysicalMaterial({ color: 0x5a3416, roughness: .5, side: THREE.DoubleSide })); cubierta.scale.set(.075, .1, .07); cubierta.position.set(HX + .075, -.34, HZ + .05); cubierta.rotation.z = -.9; hija.add(cubierta);
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(.03, .032, .34, 9), tallo2); cuello.position.set(HX, -.18, HZ); hija.add(cuello);
  const brote = new THREE.Group(); brote.position.set(HX, -.02, HZ - .04); hija.add(brote);
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1, 1, 10, 12).translate(0, .5, 0), tallo2); tb.castShadow = true; brote.add(tb); const lenoso = { value: 0 }; { const p = tb.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 7) * 1.5 * p.getY(i) * (1 - p.getY(i))); tb.geometry.computeVertexNormals(); }
  { const m = tallo2.clone(); m.onBeforeCompile = s => { s.uniforms.uL = lenoso; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform float uL;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.75+.5*fbm(vO*vec3(9.,40.,9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.065,.025)*(.5+fbm(vO*vec3(14.,60.,14.))),uL*(1.-smoothstep(.2,.75,vO.y)));'); }; tb.material = m; }
  const hg = hojaGeo(.3, .72, 20, .16), cg = hojaGeo(.2, .36, 8), hm2 = hojaM(0x5f9428);
  const coti = [-1, 1].map(s => { const m = new THREE.Mesh(cg, hm2); m.rotation.y = s * 1.45; m.castShadow = true; brote.add(m); return m; });
  const NH = 16, hh = Array.from({ length: NH }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(hg, hm2); g.rotation.y = i * 2.4 + 1.2; m.rotation.x = -.25 - R() * .35; m.castShadow = true; g.add(m); brote.add(g); return { g, m, u: .16 + .76 * i / NH }; });
  // Ramas laterales de la planta hija
  const ramasH = [[.22, -1], [.34, 1], [.5, -1], [.62, 1], [.74, -1]].map(([u, l], i) => { const g = new THREE.Group(); g.userData.u = u; const fin = V(l * (1.0 - u * .5), .5, (i % 3 - 1) * .3); const t = new THREE.Mesh(tubo([[0, 0, 0], [fin.x * .55, fin.y * .35, fin.z * .5], fin.toArray()], .022, 16, 6), tallo2); t.castShadow = true; g.add(t);
    for (let k = 0; k < 7; k++) { const q = k < 6 ? fin.clone().multiplyScalar(.3 + k * .13) : fin.clone(), h = new THREE.Group(), m = new THREE.Mesh(hg, hm2); h.position.copy(q); h.rotation.y = Math.atan2(fin.x, fin.z) + (k < 6 ? (k % 2 ? 1.2 : -1.2) : 0); m.rotation.x = -.15 - R() * .45; m.scale.setScalar(.42 + R() * .2); m.castShadow = true; h.add(m); g.add(h); }
    brote.add(g); return g; });
  const florMini = () => { const g = new THREE.Group(), mm = { value: 0 }, mat = petaloM(TONO, mm); const ps = crearPetalos(mat, [20, 92, 164, 236, 308]); ps.forEach(o => g.add(o.giro)); const c = new THREE.Mesh(tubo([[0, 0, 0], [0, 1.4, .1], [.02, 2.3, .5]], .07, 20, 8), new THREE.MeshStandardMaterial({ color: 0xff8a96, emissive: 0x551018 })); g.add(c); for (let i = 0; i < 36; i++) { const t = .55 + i / 36 * .4, a = i * 2.4, m = new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 1), oro); m.position.set(Math.cos(a) * .18, t * 2.3, .5 * t * t + Math.sin(a) * .18); g.add(m); } for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), estM); m.position.set(Math.cos(k * 1.26) * .2, 2.48, .55 + Math.sin(k * 1.26) * .2); g.add(m); } g.userData.ps = ps; return g; };
  const flHija = florMini(); flHija.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(Yv, V(.28, .7, .66).normalize())); brote.add(flHija);
  const colorearHija = () => { const m = petaloM(tonoHija, { value: 0 }); flHija.userData.ps.forEach(o => { o.p.material = m; }); };

  // ——— Esquejes: trozos de la madre que echan raíces ———
  const LUG = [[-2.35, HZ], [-3.35, HZ - .25], [.55, HZ]], esquejes = LUG.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.visible = false; escena.add(g);
    const palo = new THREE.Mesh(tubo([[0, -.42, .05], [.01, 0, 0], [.06, .5, 0], [0, 1, 0]], .035, 24, 8), tallo); palo.castShadow = true; g.add(palo);
    const raices = [[[-.0, -.4], [-.18, -.55], [-.3, -.8]], [[0, -.42], [.03, -.65], [-.04, -.95]], [[0, -.34], [.2, -.5], [.36, -.68]]].map(p => { const m = new THREE.Mesh(tubo(p.map(q => [q[0], q[1], .08]), .013, 30, 6), raizM); g.add(m); return m; });
    const hj = [[.3, 2.6], [.4, 5.6], [.45, .5], [.55, 4.3], [.65, 3.4], [.72, 1.1], [.8, 1.8], [.88, 4], [.95, 5], [1, .9]].map(([y, a]) => { const h = new THREE.Group(), m = new THREE.Mesh(hg, hm2); h.position.set(.04, y, 0); h.rotation.y = a; m.rotation.x = -.35; m.castShadow = true; h.add(m); g.add(h); return h; });
    const fl = florMini(); fl.position.set(0, 1.02, 0); fl.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(Yv, V(-.25, .72, .65).normalize())); g.add(fl);
    return { g, raices, hj, fl, t: 0 }; });
  const ponerEsqueje = (e, t) => { const a = suave(0, 1, t); e.g.scale.setScalar(.35 + .65 * a); e.raices.forEach((r, i) => { r.geometry.setDrawRange(0, Math.floor(lim((t - .6 - i * .25) / 1.8, 0, 1) * 30) * 36); }); e.hj.forEach((h, i) => h.scale.setScalar(.3 + .65 * suave(1 + i * .2, 3 + i * .2, t))); e.fl.scale.setScalar(Math.max(.001, .27 * suave(3.2, 5.5, t))); };

  // ——— Colibrí ———
  const coliG = mallaSDF((x, y, z) => { let d = smin(elip(x, y + z * .45, z, 0, 0, -.04, .15, .14, .27), elip(x, y, z, 0, .15, .2, .098, .1, .11), .1); return smin(d, caps(x, y, z, [0, -.06, -.18], [0, -.22, -.38], .075, .03), .07); }, [-.2, -.34, -.5], [.2, .3, .35], .012, (x, y, z) => {
    const X = Math.abs(x); if (y < .15 - z * .1 && z > .12 && y > .02) return C(0xd5124a); if (y - z * .4 < -.04 + ruido(x * 30, y * 30, z * 30) * .02) return C(0xd8d8cc).lerp(C(0x3f8a5a), suave(.04, .11, X)); if (z < -.3) return C(0x0f3a40); return C(0x0c9a62).lerp(C(0x0d7f9a), suave(.05, -.25, z)).lerp(C(0x2a9a30), suave(.12, .24, y)); });
  const irid = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .24, metalness: .45, iridescence: 1, iridescenceIOR: 1.7, clearcoat: .6, envMapIntensity: 1.6 });
  detallar(irid, { escala: 34, estirar: [1.2, 1.2, .6], relieve: .006, extra: 'diffuseColor.rgb*=.55+.9*fbm(vObj*vec3(55.,55.,28.));' });
  const coli = new THREE.Group(), ccu = new THREE.Mesh(coliG, irid); ccu.castShadow = true; coli.add(ccu); escena.add(coli);
  { const pico = new THREE.Mesh(tubo([[0, .158, .29], [0, .148, .47], [0, .12, .66]], .011, 16, 8), new THREE.MeshPhysicalMaterial({ color: 0x141014, roughness: .2, clearcoat: 1 })); coli.add(pico);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0x050303, roughness: .04, clearcoat: 1 })); o.position.set(s * .083, .172, .247); const b = new THREE.Mesh(new THREE.SphereGeometry(.0055, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) })); b.position.set(s * .104, .18, .253); coli.add(o, b); } }
  const plumaG = (() => { const v = [], ix = [], ny = 8; for (let j = 0; j <= ny; j++) { const t = j / ny, an = .5 * Math.pow(Math.sin(Math.PI * Math.min(t * .88 + .08, 1)), .6); for (const s of [-1, 0, 1]) v.push(s * an, (s ? 0 : .04), t); if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  { const p = coliG.attributes.position, n = coliG.attributes.normal, cc = coliG.attributes.color, NP = 1100, im = new THREE.InstancedMesh(plumaG, new THREE.MeshPhysicalMaterial({ roughness: .26, metalness: .5, iridescence: 1, iridescenceIOR: 1.8, side: THREE.DoubleSide, envMapIntensity: 1.7 }), NP), X_ = V(), Y_ = V(), Z_ = V(), m4 = new THREE.Matrix4(), col2 = new THREE.Color();
    for (let i = 0; i < NP; i++) { const k = Math.floor(R() * p.count); Y_.set(n.getX(k), n.getY(k), n.getZ(k)); Z_.set(0, -.25, -1).addScaledVector(Y_, -Z_.dot(Y_)).normalize(); X_.crossVectors(Y_, Z_); Z_.addScaledVector(Y_, .13).normalize(); Y_.crossVectors(Z_, X_); const l = (p.getZ(k) > .14 && p.getY(k) > .07 ? .026 : .05) * (.8 + R() * .5); m4.makeBasis(X_.multiplyScalar(l * .55), Y_.multiplyScalar(l * .55), Z_.multiplyScalar(l)).setPosition(p.getX(k) + n.getX(k) * .002, p.getY(k) + n.getY(k) * .002, p.getZ(k) + n.getZ(k) * .002); im.setMatrixAt(i, m4); im.setColorAt(i, col2.setRGB(cc.getX(k), cc.getY(k), cc.getZ(k)).multiplyScalar(.6 + R() * .9)); }
    coli.add(im); }
  const ala = (s, op) => { const g = new THREE.Group(); g.position.set(s * .1, .07, .03); const m = new THREE.MeshPhysicalMaterial({ color: 0x2a5a58, roughness: .35, iridescence: .9, metalness: .3, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: op > .8, emissive: 0x08201c });
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(plumaG, m); p.position.set(s * (.05 + i * .006), -i * .002, -.01 * i); p.rotation.y = s * (1.55 + i * .1); p.scale.set(.09, .09, .52 - i * .028); g.add(p); }
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(plumaG, m); p.position.set(s * .02, .008 - i * .001, .02 - i * .018); p.rotation.y = s * (1.65 + i * .14); p.scale.set(.08, .08, .24 - i * .012); g.add(p); } coli.add(g); return g; };
  const alas = [-1, 1].map(s => [ala(s, .92), ala(s, .28), ala(s, .16)]);
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(plumaG, new THREE.MeshPhysicalMaterial({ color: i % 2 ? 0x0f5a60 : 0x0d3f55, roughness: .3, iridescence: 1, metalness: .4, side: THREE.DoubleSide })); p.position.set((i - 3) * .016, -.18, -.33); p.rotation.set(-.55, Math.PI + (i - 3) * .13, 0); p.scale.set(.075, .075, .3 - Math.abs(i - 3) * .012); coli.add(p); }
  const carga = instancias(new THREE.IcosahedronGeometry(.013, 1), oro, 26, () => { const a = R() * 6.28, b = R(); return matriz(Math.cos(a) * .05 * b, .25 + R() * .02, .22 + Math.sin(a) * .06 * b); }, { sombra: false }); carga.visible = false; coli.add(carga);
  coli.scale.setScalar(1.55);
  const mundoEst = enMundo(estigmas[0].clone().lerp(estigmas[2], .5)), posPico = V(0, .12, .66).multiplyScalar(1.55);
  const REPOSO = mundoEst.clone().add(V(2.05, -.6, .2));
  let tPol = 99;
  const qv = new THREE.Quaternion(), V_Z = V(0, 0, 1);

  const mot = polvo(360, [14, 8, 8], 0xfff0b8, .032, .55); escena.add(mot);
  const polvoP = polvo(70, [.9, .9, .9], 0xffd540, .028, .9); polvoP.position.copy(mundoEst).add(V(0, -.7, 0)); escena.add(polvoP);

  // ——— Estado y escena según el día ———
  const modelo = () => estadoFlor({ dia: val.dia, agua: val.agua, luz: val.luz, polinizada });
  const semBase = C(0xfff6dc), semFin = C(0x6a3c18), verde = C(0x6fa02c), maduro = C(0x8a9a2a), secoC = C(0x8a5a2a), caraV = C(0xcfe08a), caraS = C(0x8a6234);
  function actualizar() {
    const m = modelo(), a = avances(m.dia), tubo_ = polinizada ? Math.max(lim((tPol - 2.4) / 2.6, 0, 1), a.tubo) : 0;
    tuboP.visible = tubo_ > .01 && a.marchita < .08; tuboP.geometry.setDrawRange(0, Math.floor(tubo_ * 160) * 48);
    chispa.visible = tubo_ > .01 && tubo_ < 1 && tuboP.visible; if (chispa.visible) caminoT.getPointAt(tubo_, chispa.position);
    polenE.visible = polinizada && (tPol > 2.3 || m.dia > 0) && a.marchita < 1;
    marchito.value = a.marchita;
    const caer = suave(.55, 1, a.marchita), cerrar = suave(0, .55, a.marchita);
    petalos.forEach((o, i) => { o.p.rotation.x = -cerrar * .55; o.p.scale.set(1 - cerrar * .5, 1, 1 - cerrar * .15); const g = o.giro; g.position.set(0, i * .006, 0); g.rotation.z = 0; if (caer > 0) { const d = V(.5 - i * .4 + (i > 1 ? .2 : 0), 0, .1 + .3 * (i % 2)); const suelo = V(F.x + d.x * 2.6, .12 + i * .02, .2 + d.z); const local = suelo.sub(F).applyQuaternion(QF.clone().invert()).divideScalar(K); g.position.lerp(local, caer * caer); g.rotation.z = caer * (1.5 + i * .3); o.p.scale.multiplyScalar(1 - caer * .45); } });
    columna.visible = a.marchita < .97; columna.scale.setScalar(1 - cerrar * .25 - caer * .6); estilo.visible = a.marchita < .9;
    const f = suave(0, 1, a.fruto); ov.scale.setScalar(1 + f * .75); ov.position.copy(OV).add(V(0, f * .22, f * .08));
    cascM.color.copy(verde).lerp(maduro, f).lerp(secoC, a.seco); sepM.color.set(0x7aa630).lerp(secoC, a.seco * .85); sepM.emissive.set(0x1c300c).multiplyScalar(1 - a.seco); caraM.color.copy(caraV).lerp(caraS, a.seco); huecoM.color.copy(caraM.color).multiplyScalar(.75);
    valvas.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * a.abre * .38; g.children[0].rotation.y = (i ? 1 : -1) * a.abre * .75; });
    const sal = a.caida;
    semM.color.copy(semBase).lerp(semFin, suave(.25, .9, a.fruto)); semM.emissive.set(0x3a3424).multiplyScalar(1 - a.fruto);
    semillas.forEach((s, i) => { const k = 1 + f * .35; s.scale.set(.052 * k, .06 * k, .048 * k); s.visible = !(m.dia >= DIA_SEMILLA && (i < NS || sal > .9)); });
    sepalos.rotation.y = 0; sepalos.scale.setScalar(1 + f * .3);
    const desde = i => OV.clone().add(V(0, .22, .08)).add(ovulos[i].clone().multiplyScalar(1.75));
    caen.forEach((c, i) => { c.m.visible = polinizada && m.dia >= DIA_SEMILLA && !(i === 0 && m.germinada); const u = lim(sal * 1.35 - i * .05, 0, 1); c.m.position.lerpVectors(desde(i), c.fin, u); c.m.position.y = mez(desde(i).y, c.fin.y, u * u) + Math.sin(u * Math.PI) * .35; c.m.rotation.set(u * 7 + i, u * 5, i); });
    // Hija
    const g = diaGerminacion(val.agua), tg = polinizada && m.germinada ? m.dia - g : -1;
    hija.visible = tg >= 0; if (tg >= 0) {
      pelosR.count = Math.floor(NPR * lim((tg - 2) / 8, 0, 1)); cubierta.visible = tg < 25;
      crecerRaiz(radicula, .12 + tg / 9); laterales.forEach((r, i) => crecerRaiz(r, (tg - 5 - i * 3) / 14 * (val.luz > 0 ? 1 : 0)));
      const sale = suave(1, 6, tg), alto = sale * (.14 + m.altura * .0215), ad = suave(ALTURA_ADULTA * .9, ALTURA_ADULTA * 1.5, m.altura);
      cuello.visible = tg > 1; cuello.material = tb.material; cuello.scale.x = cuello.scale.z = Math.max(1, (.028 + m.altura * .0009) / .033); tb.visible = sale > .01; const gr = .028 + m.altura * .0009; lenoso.value = suave(15, 70, m.altura); tb.material.color.copy(tallo2.color); tb.scale.set(gr, Math.max(alto, .001), gr); brote.visible = tg > 1;
      const luzV = val.luz <= 0; hm2.color.set(luzV ? 0xd8d070 : 0x5f9428); tallo2.color.set(luzV ? 0xe8e4a8 : 0x8ab040);
      coti.forEach((c, i) => { c.position.y = alto * (m.altura > 12 ? .16 : 1); c.scale.setScalar(sale * (1 - suave(20, 40, m.altura))); c.rotation.x = -.1 - (1 - sale) * 1.3; });
      hh.forEach((h, i) => { const k = suave(4 + i * 5, 16 + i * 6, m.altura); h.g.position.set(Math.sin(h.u * 5) * gr * .9 * h.u * (1 - h.u), alto * h.u, 0); h.m.scale.setScalar(Math.max(.001, k * (.6 + .55 * Math.min(1, m.altura / 70)) * (1.15 - h.u * .5))); });
      ramasH.forEach((b, i) => { const k = suave(18 + i * 6, 55 + i * 11, m.altura); b.visible = k > .01; b.position.set(0, alto * b.userData.u, 0); b.scale.setScalar(k * Math.min(1.25, .5 + m.altura / 130)); });
      flHija.visible = ad > .01; flHija.position.set(0, alto, 0); flHija.scale.setScalar(.37 * ad + .001);
    }
    humedo.value = lim(val.agua, 0, 1); L.intensity = 1.5 + val.luz * 2.4; hemi.intensity = .35 + val.luz * .5; esc.rayos = .2 + val.luz * .7;
    return m;
  }
  function moverColibri(dt, t) {
    if (tPol < 90) tPol += dt;
    const flota = V(Math.sin(t * 1.3) * .12 + Math.sin(t * 3.1) * .025, Math.sin(t * 2.2) * .07, Math.cos(t * .9) * .16);
    const p = REPOSO.clone().add(flota); let mira = mundoEst, con = false;
    if (tPol < 6) {
      const lejos = V(5.6, 5.3, -1), toca = mundoEst.clone().add(V(posPico.z * .93, -.06, .12));
      if (tPol < .8) p.lerpVectors(REPOSO, lejos, suave(0, .8, tPol));
      else if (tPol < 2.3) { p.lerpVectors(lejos, toca, suave(.8, 2.3, tPol)); p.y += Math.sin(suave(.8, 2.3, tPol) * Math.PI) * .5; con = true; }
      else if (tPol < 3.6) { p.copy(toca).add(V(Math.sin(tPol * 14) * .035, Math.sin(tPol * 9) * .025, 0)); con = true; }
      else { p.lerpVectors(toca, REPOSO.clone().add(flota), suave(3.6, 5, tPol)); con = tPol < 4.2; }
    }
    coli.position.copy(p); const d = mira.clone().sub(p); coli.rotation.set(-.3, Math.atan2(d.x, d.z), Math.sin(t * 2.2) * .05, 'YXZ'); carga.visible = con;
    const b = t * 58; alas.forEach((l, i) => { const s = i ? 1 : -1; l.forEach((g, k) => { g.rotation.set(Math.cos(b - k * .7) * .35, 0, s * (Math.sin(b - k * .85) * .95 + .12)); }); });
  }

  let m0 = actualizar(); moverColibri(0, 0);

  function contar(m) {
    const k = m.etapa; if (avisado[k]) return; avisado[k] = 1;
    if (k === 'fruto') avisar('El ovario crece y se convierte en fruto; cada óvulo fecundado será una semilla.', 6);
    if (k === 'semilla') avisar('El fruto seco se abre y deja caer las semillas. Mira el suelo.', 6);
    if (k === 'plantula') avisar('Primero sale la raíz, hacia abajo; después, el tallo.', 6);
    if (k === 'adulta') avisar('La planta nueva ya florece. Su color es parecido al de la madre, no idéntico.', 6);
  }
  const puntos = [
    { id: 'petalos', n: 'Pétalos', p: () => polinizada && val.dia > 8 ? [F.x + 1, .4, .6] : enMundo(V(1.4, 1.2, .55)).toArray(), cam: 'flor' },
    { id: 'estambre', n: 'Estambres', p: () => enMundo(colC.getPoint(.66).add(V(-.3, 0, 0))).toArray(), cam: 'flor' },
    { id: 'pistilo', n: 'Pistilo (estigma)', p: () => enMundo(punta.clone().add(V(0, .36, 0))).toArray(), cam: 'flor' },
    { id: 'ovario', n: 'Ovario y óvulos', p: () => [ov.position.x - .5, ov.position.y - .05, ov.position.z + .2], cam: 'ovario' },
    { id: 'semilla', n: 'Semilla', p: () => polinizada && val.dia >= DIA_SEMILLA ? [HX - .1, .05, HZ + .1] : [ov.position.x + .48, ov.position.y - .25, ov.position.z + .2], cam: 'suelo' },
    { id: 'polinizador', n: 'Colibrí', p: () => [coli.position.x, coli.position.y + .5, coli.position.z], cam: 'flor' }
  ];
  return {
    ambiente: 'bosque', puntos, valores: val,
    camaras: { inicio: { pos: [1.2, 4.1, 9.7], mira: [.15, 3.05, .3], fov: 40 }, flor: { pos: [.85, 5.5, 7.6], mira: [-.1, 4.45, .7], fov: 37 }, ovario: { pos: [.2, 3.35, 4.7], mira: [OV.x, OV.y + .15, OV.z], fov: 32 }, suelo: { pos: [HX + .35, .55, 6.3], mira: [HX - .15, -.2, ZC], fov: 33 }, planta: { pos: [HX + 1.1, 2.2, 9.3], mira: [HX - .2, 1.05, ZC], fov: 38 } },
    controles: [{ id: 'polinizar', t: 'b', n: 'Polinizar', pri: 1 }, { id: 'esqueje', t: 'b', n: 'Sembrar un esqueje' }, { id: 'dia', t: 'r', n: 'Días desde la polinización', min: 0, max: DIAS, paso: 1, u: 'd', d: 0 }, { id: 'agua', t: 'r', n: 'Agua', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'luz', t: 'r', n: 'Luz', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 }],
    poner(k, v) {
      if (k === 'polinizar') {
        if (polinizada) { avisar('Esta flor ya fue polinizada. Mueve los días para seguir su ciclo.'); audio.efecto('error'); return false; }
        polinizada = true; tPol = 0; val.dia = 0; tonoHija = colorHija(Math.random()); colorearHija(); avisar('El colibrí trae polen de otra flor al estigma. Del polen crece un tubo hasta un óvulo (tiempos acortados).', 7); audio.efecto('enlace'); actualizar(); refrescar(); return true;
      }
      if (k === 'esqueje') {
        if (clones >= LUG.length) { avisar('Ya no hay espacio para más esquejes. Reinicia para empezar de nuevo.'); audio.efecto('error'); return false; }
        const e = esquejes[clones++]; e.g.visible = true; e.t = 0; ponerEsqueje(e, 0); avisar('Reproducción asexual: un trozo de tallo echa raíces y crece un clon, con flores idénticas.', 6); audio.efecto('gota'); refrescar(); return false;
      }
      if (k === 'reiniciar') { polinizada = false; clones = 0; avisado = {}; tPol = 99; Object.assign(val, { dia: 0, agua: .6, luz: .8 }); esquejes.forEach(e => { e.g.visible = false; }); actualizar(); audio.efecto('toque'); refrescar(); return true; }
      if (k === 'dia' && !polinizada) { val.dia = 0; if (v > 0) { avisar('Sin polinización no hay fruto ni semillas. Toca «Polinizar».'); audio.efecto('error'); } return true; }
      val[k] = v; const m = actualizar(); if (polinizada) contar(m);
      if (k !== 'luz' && polinizada && val.agua < AGUA_MIN && val.dia >= DIA_SEMILLA && !avisado.seca) { avisado.seca = 1; avisar('Sin agua suficiente la semilla no germina.', 5); }
    },
    estado() { const m = modelo(); return { etapa: m.etapa, polinizada, dia: m.dia, altura: m.altura, germinada: m.germinada, clones, agua: val.agua, luz: val.luz }; },
    lecturas() { const m = modelo(); return [['Etapa', ETAPAS[m.etapa]], ['Día', fmt(m.dia, 0) + ' d'], ['Altura de la planta hija', fmt(m.altura, 0) + ' cm'], ['Germinó', m.germinada ? 'sí' : polinizada && val.agua < AGUA_MIN ? 'no: falta agua' : 'todavía no'], ['Clones por esqueje', fmt(clones, 0)]]; },
    grafica: {
      titulo: 'Altura de la planta hija según el día', leyenda: [['Con tu agua y luz', '#8bd867'], ['Con agua 60 % y luz 100 %', '#8a96a8']],
      dibujar(g, w, h) {
        const X = d => d / DIAS * (w - 8) + 4, Y = a => h - 14 - a / 125 * (h - 22); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(0, Y(ALTURA_ADULTA)); g.lineTo(w, Y(ALTURA_ADULTA)); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '10px Figtree, sans-serif'; g.fillText('adulta', 4, Y(ALTURA_ADULTA) - 3); g.fillText('día 0', 2, h - 3); g.fillText('día 120', w - 40, h - 3);
        for (const [agua, luz, c] of [[.6, 1, '#8a96a8'], [val.agua, val.luz, '#8bd867']]) { const gm = diaGerminacion(agua); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let d = 0; d <= DIAS; d++) g.lineTo(X(d), Y(d >= gm ? logistico(d - gm, tasaCrecimiento(agua, luz)) : 0)); g.stroke(); }
        g.strokeStyle = '#ffd45a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(val.dia), 4); g.lineTo(X(val.dia), h - 14); g.stroke();
      }
    },
    tocar(ray) {
      const h = ray.intersectObjects([coli, flor, ov], true).find(x => x.object.visible); if (!h) return; audio.efecto('toque');
      let o = h.object; while (o) { if (o === coli) return 'polinizador'; if (o === ov) return 'ovario'; if (o === columna) return h.point.distanceTo(mundoEst) < .35 ? 'pistilo' : 'estambre'; o = o.parent; } return 'petalos';
    },
    foco: () => Math.max(2, esc.orb.d - .3),
    sueloCamara: p => p.z < ZC ? .45 : -1,
    tick(dt, t) {
      viento.value = t; dom.userData.u.t.value = t; mot.userData.u.t.value = t; polvoP.userData.u.t.value = t * 2; polvoP.visible = columna.visible && val.dia < 2;
      solV.value.copy(dirAtras).transformDirection(esc.camara.matrixWorldInverse);
      const m = actualizar(); if (polinizada && val.dia > 0) contar(m);
      esquejes.forEach((e, i) => { if (i < clones) { e.t = Math.min(8, e.t + dt); ponerEsqueje(e, e.t); } });
      moverColibri(dt, t);
      flor.quaternion.copy(QF).multiply(qv.setFromAxisAngle(V_Z, Math.sin(t * .8) * .006));
    }
  };
}