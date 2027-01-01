// Arrecife caribeño a unos 6 m: corales, pez loro y un pólipo ampliado con sus zooxantelas.
import { azar, ruido, fbm, instancias, colorear, matriz, unir, mallaSDF, lim, mez, suave, fmt, tubo, lienzo, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { inicial, simular, blanqueado, recuperado, DHW_BLANQUEO, DHW_MUERTE, UMBRAL_T } from '../modelos/arrecife.js';

const INICIO = { T: 28.5, dias: 0, luzSol: .7, sedimento: .1, peces: .6 };

export function crear({ THREE, escena, esc, audio, avisar }) {
  const R = azar(41), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { ...INICIO };
  let base = inicial(), S = base, est = 'arrecife', avisado = {};

  escena.fog = new THREE.FogExp2(0x0e6070, .036);
  escena.environment = esc.entorno({ arriba: 0x8fe4ea, abajo: 0x123a3c, luces: [[0, 14, 3, 12, 8, 0xdcffff, 5], [-10, 6, 6, 4, 6, 0xbff0ff, 3], [9, 2, -6, 3, 8, 0x2fa8c0, 3]], fuerza: .65 }); escena.environmentIntensity = .7;
  const L = new THREE.DirectionalLight(0xe4fbf2, 3); L.position.set(-4, 13, 7); L.target.position.set(0, 0, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -10, right: 10, top: 10, bottom: -8, near: 3, far: 32 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03;
  const hemi = new THREE.HemisphereLight(0xa8f0f2, 0x3a4a34, 1.05), contra = new THREE.DirectionalLight(0x58c8ff, 1.1); contra.position.set(6, 5, -8); escena.add(L, L.target, hemi, contra);
  esc.bloom.strength = .28; esc.dof.uniforms.uAp.value = .3; esc.fin.uniforms.uVin.value = .66; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(.98, 1.01, 1.03);

  // Agua: degradado azul con claridad arriba y siluetas lejanas
  const U = { t: { value: 0 }, turb: { value: 0 }, sol: { value: .7 }, color: { value: 1 }, muerto: { value: 0 } };
  const domo = new THREE.Mesh(new THREE.SphereGeometry(110, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}', fragmentShader: `varying vec3 p;uniform float t,turb,sol;${GLSL_RUIDO}
    void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(vec3(.004,.05,.075),vec3(.012,.14,.18),smoothstep(-.35,.02,y));c=mix(c,vec3(.03,.3,.36),smoothstep(0.,.35,y));c=mix(c,vec3(.25,.75,.76),smoothstep(.3,.95,y));
     float a=atan(d.x,-d.z);float r=fbm(vec3(a*7.,y*18.,1.));float m=smoothstep(.02,-.02,y-.01-.085*fbm(vec3(a*5.,2.,0.))-.03*r);c=mix(c,vec3(.006,.085,.11),m*smoothstep(-.3,-.04,y)*.75);
     float rayo=pow(vnoise(vec3(a*22.+sin(t*.2+a*3.)*.6,t*.12,0.))*vnoise(vec3(a*9.-t*.07,3.,0.)),2.);c+=vec3(.2,.6,.55)*rayo*smoothstep(-.1,.5,y)*.55*sol;
     c*=.55+.65*sol;c=mix(c,vec3(.1,.13,.08),turb*.7);gl_FragColor=vec4(c,1.);}` })); domo.renderOrder = -10; domo.frustumCulled = false; escena.add(domo);
  // Superficie vista desde abajo
  const sup = new THREE.Mesh(new THREE.PlaneGeometry(90, 70).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w;uniform float t,sol,turb;${GLSL_RUIDO}
    void main(){vec2 q=w.xz*.42;q+=vec2(vnoise(vec3(q*.7,t*.22)),vnoise(vec3(q*.7+5.,t*.2)))*1.8;float a=vnoise(vec3(q,t*.3)),b=vnoise(vec3(q*2.1+3.,t*.42));float r=pow(1.-abs(a-b),7.);
     float d=length(w.xz-vec2(-3.,-9.));vec3 c=vec3(.14,.55,.6)+vec3(.65,1.,.95)*r*.8+vec3(1.3,1.5,1.35)*exp(-d*d*.018)*(.5+r);
     float f=smoothstep(34.,6.,length(w.xz-vec2(0.,-5.)));gl_FragColor=vec4(c*(.4+.75*sol)*(1.-turb*.5),(.25+.65*r)*f);}` })); sup.position.set(0, 11.5, -6); escena.add(sup);

  // ——— Material marino: cáusticas, blanqueamiento y vaivén ———
  const caust = `float caus(vec3 w){vec2 q=w.xz*1.05+w.y*.35;q+=vec2(vnoise(vec3(q*.8,uT*.35)),vnoise(vec3(q*.8+7.,uT*.3)))*1.3;float a=vnoise(vec3(q*1.5,uT*.55)),b=vnoise(vec3(q*1.5+11.,uT*.47));return pow(1.-abs(a-b),9.);}`;
  const mar = (m, { coral = false, mece = 0, grano = 0, rayas = '', cadaUno = null } = {}) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: U.t, uSol: U.sol, uCol: U.color, uMu: U.muerto }, cadaUno ?? {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vO;uniform float uT;${cadaUno ? 'uniform float uFase,uAmp;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;${cadaUno ? 'float cola=smoothstep(.5,-1.25,position.x);transformed.z+=sin(uFase+position.x*3.2)*.2*uAmp*cola*cola+sin(uFase)*.015;' : ''}`)
        .replace('#include <project_vertex>', `vec4 mv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmv=instanceMatrix*mv;\n#endif\nvec4 wp=modelMatrix*mv;${mece ? `{float h=max(position.y,0.);float k=h*h*${mece.toFixed(4)};wp.x+=sin(uT*1.15+wp.z*.9+wp.x*.4)*k;wp.z+=cos(uT*.85+wp.x*.8)*k*.6;}` : ''}vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vO;uniform float uT,uSol,uCol,uMu;\n${GLSL_RUIDO}\n${caust}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${grano ? `{float g=fbm(vW*${grano.toFixed(1)});diffuseColor.rgb*=.72+.56*g;}` : ''}${rayas}
          ${coral ? `{float n=fbm(vW*3.1);float bl=clamp((1.-uCol)*1.5-.25+(n-.5)*.9,0.,1.)*clamp((1.-uCol)*4.,0.,1.);if(uCol<.02)bl=1.;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.55,.47)*(.74+.5*fbm(vW*17.))*(.65+.9*dot(diffuseColor.rgb,vec3(.3,.6,.1))),bl);
            float mu=uMu*smoothstep(.15,.5,fbm(vW*2.3+4.)+uMu*.35);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.07,.075,.03),vec3(.2,.16,.07),fbm(vW*9.))*(.6+fbm(vW*30.)),mu);}` : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{vec3 nw=inverseTransformDirection(normal,viewMatrix);float k=caus(vW)*smoothstep(-.1,.8,nw.y)*uSol;totalEmissiveRadiance+=(diffuseColor.rgb+.04)*vec3(.75,1.,.9)*k*1.35;
          float borde=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.9,1.)*borde*.35;}`);
    };
    m.customProgramCacheKey = () => ['mar', coral, mece, grano, rayas, !!cadaUno].join('|'); return m;
  };
  const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .55, ...o });

  const arr = new THREE.Group(), pol = new THREE.Group(); pol.visible = false; escena.add(arr, pol);
  const put = (g, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m; };

  // ——— Fondo de arena y roca ———
  const monte = (x, z) => 1.15 * Math.exp(-(((x - .3) / 4.2) ** 2 + ((z + .6) / 3) ** 2)) + 1.5 * Math.exp(-(((x + 5.5) / 3) ** 2 + ((z + 4) / 3) ** 2)) + 1.3 * Math.exp(-(((x - 6.5) / 2.8) ** 2 + ((z + 3) / 3.5) ** 2));
  const suelo = (x, z) => monte(x, z) + fbm(x * .35, z * .35) * .7 + fbm(x * 1.4, z * 1.4) * .14;
  { const g = new THREE.PlaneGeometry(70, 60, 150, 128).rotateX(-Math.PI / 2).translate(0, 0, -10), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), m = monte(x, z), roca = suave(.12, .5, m + fbm(x * .9, z * .9) * .5); p.setY(i, suelo(x, z) + roca * Math.abs(fbm(x * 2.6, z * 2.6)) * .35 + (1 - roca) * Math.sin(x * 4 + fbm(x * .6, z * .6) * 9) * .025);
      c.set(0xbfae80).multiplyScalar(.8 + fbm(x * 1.2, z * 1.2) * .35); c.lerp(C(0x5d5a3c).lerp(C(0x8a4e68), suave(.1, .35, fbm(x * 1.8 + 7, z * 1.8))).lerp(C(0x50702c), suave(.12, .35, fbm(x * 2.2, z * 2.2 + 9))), roca); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); put(arr, g, mar(std({ vertexColors: true, roughness: .95 }), { grano: 11 }), 0, 0, 0, false); }
  const rocaG = new THREE.SphereGeometry(1, 12, 9); { const p = rocaG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + fbm(x * 1.8, y * 1.8, z * 1.8) * .7 + fbm(x * 5, y * 5, z * 5) * .18; p.setXYZ(i, x * k, y * k, z * k); } rocaG.computeVertexNormals(); }
  const rocaM = mar(std({ roughness: .92 }), { coral: false, grano: 7 });
  { const im = instancias(rocaG, rocaM, 150, i => { const a = R() * 6.283, r = Math.sqrt(R()) * (i < 100 ? 5.5 : 14), x = Math.cos(a) * r + (i < 100 ? .3 : 0), z = Math.sin(a) * r * .65 - (i < 100 ? .6 : 3), e = (i < 100 ? .12 : .18) + R() * R() * .55; return matriz(x, suelo(x, z) + e * .05, z, R() * 3, R() * 6, R() * 3, e * 1.2, e * .7, e); }); im.castShadow = false; colorear(im, (i, c) => c.set([0x6a6444, 0x86506a, 0x5c7236, 0x9a8458, 0x55605a][i % 5]).multiplyScalar(.75 + R() * .45)); arr.add(im); }

  // ——— Coral cuerno de alce (Acropora palmata) ———
  const alce = (semilla, paso) => { const r = azar(semilla), segs = [];
    const rama = (a, ang, largo, ancho, sube, nivel) => { const b = [a[0] + Math.cos(ang) * largo, a[1] + sube, a[2] + Math.sin(ang) * largo]; segs.push({ a, b, r1: ancho * (nivel ? .9 : 1), r2: ancho * (nivel > 1 ? 1.15 : 1.3), k: nivel ? 3.2 : 2.3 });
      if (nivel < 2) for (const s of [-1, 1]) rama(b, ang + s * (.3 + r() * .25), largo * (.55 + r() * .25), ancho * .82, sube * (.5 + r() * .6), nivel + 1); };
    segs.push({ a: [0, -.2, 0], b: [0, .75, 0], r1: .46, r2: .34, k: 1 });
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + r() * .5; rama([0, .55 + r() * .3, 0], a, .75 + r() * .3, .34, .34 + r() * .35, 0); }
    const f = (x, y, z) => { let d = 9; for (const s of segs) { const bx = s.b[0] - s.a[0], by = s.b[1] - s.a[1], bz = s.b[2] - s.a[2], px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], h = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1), q = Math.hypot(px - bx * h, (py - by * h) * s.k, pz - bz * h) - mez(s.r1, s.r2, h), m = Math.max(.24 - Math.abs(d - q), 0) / .24; d = Math.min(d, q) - m * m * .06; } return d + ruido(x * 9, y * 9, z * 9) * .025; };
    let mx = 0, my = 0; for (const s of segs) { mx = Math.max(mx, Math.abs(s.b[0]) + s.r2, Math.abs(s.b[2]) + s.r2); my = Math.max(my, s.b[1] + .35); }
    const cBase = C(0x8a5a1c), cMed = C(0xd09028), cPun = C(0xffe6a8), c = new THREE.Color();
    return mallaSDF(f, [-mx - .1, -.3, -mx - .1], [mx + .1, my, mx + .1], paso, (x, y, z) => { const d = Math.hypot(x, z) / mx; return c.copy(cBase).lerp(cMed, suave(0, .45, d + y * .12)).lerp(cPun, suave(.66, .95, d + ruido(x * 5, y * 5, z * 5) * .08)); }); };
  const alceM = mar(std({ vertexColors: true, roughness: .62 }), { coral: true, grano: 24 });
  const alceG = alce(5, .07), alce2 = alce(12, .11);
  const corA = put(arr, alceG, alceM, -2.9, suelo(-2.9, -.2) - .05, -.2); corA.scale.setScalar(1.12); corA.rotation.y = .5;
  for (const [x, z, s, ry, g] of [[-6, -3.4, 1.35, 2, alce2], [5.6, -3.2, 1.2, 4, alce2], [2, -6.5, 1.5, 1, alce2], [-9, -8, 1.7, 3, alce2]]) { const m = put(arr, g, alceM, x, suelo(x, z) - .1, z); m.scale.setScalar(s); m.rotation.y = ry; }

  // ——— Coral cerebro (surcos sinuosos) ———
  const cerebro = (nu, nv, K) => { const g = new THREE.SphereGeometry(1, nu, nv, 0, Math.PI * 2, 0, Math.PI * .64), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), valle = C(0x3a3c14), cresta = C(0xc8963c), d = V();
    // campo de ondas de igual longitud y direcciones al azar: sus ceros forman un laberinto de surcos parejos
    const ondas = Array.from({ length: 16 }, (_, i) => { const y = 1 - (i + .5) / 16, r = Math.sqrt(1 - y * y), a = i * 2.4 + R() * .5; return [Math.cos(a) * r * K, y * K, Math.sin(a) * r * K, R() * 6.283]; });
    for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let f = 0; for (const [x, y, z, q] of ondas) f += Math.sin(d.x * x + d.y * y + d.z * z + q); const h = suave(.04, .36, Math.abs(f) / 2.83), k = 1 + h * .05 + fbm(d.x * 2, d.y * 2, d.z * 2, 2) * .1; p.setXYZ(i, d.x * k, d.y * k * .82, d.z * k); c.copy(valle).lerp(cresta, h * h); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const cerM = mar(std({ vertexColors: true, roughness: .6 }), { coral: true, grano: 30 });
  const CB = [1.25, suelo(1.25, 1.1) + .42, 1.1];
  const corB = put(arr, cerebro(220, 136, 22), cerM, ...CB); corB.scale.setScalar(1.25); corB.receiveShadow = false; corB.castShadow = false;
  put(arr, new THREE.SphereGeometry(.98, 20, 14), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), CB[0], CB[1] - .05, CB[2]).scale.set(1.25, 1.02, 1.25);
  const cer2 = cerebro(72, 46, 12); for (const [x, z, s, ry] of [[3.9, -1.1, .72, 2], [-1.1, -2.6, .9, 1], [-5, 1.5, .55, 4], [8, -5, 1.4, 3]]) { const m = put(arr, cer2, cerM, x, suelo(x, z) + s * .25, z); m.scale.setScalar(s); m.rotation.y = ry; }

  // ——— Cuerno de ciervo (ramas finas) ———
  { const seg = [], rama = (p, dir, l, r, n) => { const q = p.clone().addScaledVector(dir, l); seg.push([p, q, r]); if (n) for (let i = 0; i < 2; i++) rama(q, dir.clone().add(V((R() - .5) * 1.4, R() * .6, (R() - .5) * 1.4)).normalize(), l * .82, r * .72, n - 1); };
    for (const [x, z, s] of [[3.5, .9, 1], [4.1, .2, .8], [-1.4, 1.7, .6], [-4.2, -1.4, 1.1], [6.8, -1.6, 1.2]]) for (let i = 0; i < 5; i++) rama(V(x + (R() - .5) * .7, suelo(x, z), z + (R() - .5) * .7), V(R() - .5, .9, R() - .5).normalize(), .34 * s, .075 * s, 2);
    const g = new THREE.CylinderGeometry(.72, 1, 1, 7, 1).translate(0, .5, 0), q4 = new THREE.Quaternion(), Y = V(0, 1, 0), m = new THREE.Matrix4(), mat = mar(std({ roughness: .65 }), { coral: true, grano: 26 });
    const im = instancias(g, mat, seg.length, i => { const [a, b, r] = seg[i], d = b.clone().sub(a), l = d.length(); return m.compose(a, q4.setFromUnitVectors(Y, d.normalize()), V(r, l, r)); }); colorear(im, (i, c) => c.set(0xb8803a).multiplyScalar(.8 + R() * .4)); arr.add(im);
    const pu = instancias(new THREE.SphereGeometry(1, 7, 5), mat, seg.length, i => matriz(seg[i][1].x, seg[i][1].y, seg[i][1].z, 0, 0, 0, seg[i][2] * .82)); colorear(pu, (i, c) => c.set(i % 7 > 3 ? 0xf6dc9a : 0xc89048)); arr.add(pu); }

  // ——— Abanicos de mar (Gorgonia): red de ramitas en un plano ———
  const tAb = lienzo(1024, 1024, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineCap = 'round'; const r = azar(8);
    g.save(); g.beginPath(); g.moveTo(512, 1010); g.bezierCurveTo(80, 900, -40, 420, 190, 170); g.bezierCurveTo(360, -20, 690, 10, 850, 180); g.bezierCurveTo(1060, 420, 930, 900, 512, 1010); g.clip();
    g.lineWidth = 2.6; for (let a = -.9; a <= .9; a += .05) { g.beginPath(); for (let t = 0; t <= 1.02; t += .06) { const x = 512 + Math.sin(a * (.5 + t * .9)) * t * 1050 + (r() - .5) * 16, y = 1010 - Math.cos(a * (.4 + t * .8)) * t * 1050; g[t ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); }
    for (let rad = 60; rad < 1100; rad += 27) { g.beginPath(); for (let a = -1.6; a <= 1.6; a += .06) { const rr = rad + (r() - .5) * 20; g[a > -1.6 ? 'lineTo' : 'moveTo'](512 + Math.sin(a) * rr, 1010 - Math.cos(a) * rr); } g.stroke(); }
    const vena = (x, y, a, l, an) => { if (an < 2) return; const x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; g.lineWidth = an; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - .5) * 30, (y + y2) / 2, x2, y2); g.stroke(); vena(x2, y2, a - .25 - r() * .35, l * .82, an * .68); vena(x2, y2, a + .25 + r() * .35, l * .82, an * .68); };
    vena(512, 1010, 0, 230, 26); g.restore(); });
  const abG = new THREE.PlaneGeometry(2.4, 2.4, 20, 20).translate(0, 1.2, 0); { const p = abG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.2) * .1 + p.getX(i) ** 2 * .13); abG.computeVertexNormals(); }
  const abM = mar(std({ map: tAb, alphaTest: .35, side: THREE.DoubleSide, roughness: .7 }), { mece: .022 });
  for (const [x, z, s, ry, color] of [[4.9, 1.6, 1.15, -.45, 0xb050c8], [-4.4, .9, 1.25, .55, 0x9a48c0], [.1, -1.9, 1.35, .1, 0xd8682c], [-1.6, -4.6, 1.2, -.3, 0x9a48c0], [7.4, -3.4, 1.5, -.8, 0xc85890]]) { const m = abM.clone(); m.color.set(color); m.emissive.set(color).multiplyScalar(.12); m.emissiveMap = tAb; m.onBeforeCompile = abM.onBeforeCompile; m.customProgramCacheKey = abM.customProgramCacheKey; const o = put(arr, abG, m, x, suelo(x, z) - .08, z); o.scale.setScalar(s); o.rotation.y = ry; }

  // ——— Esponjas de tubo, varas de mar, anémonas, pasto marino ———
  { const g = new THREE.LatheGeometry([[.05, 0], [.14, .02], [.15, .3], [.12, .65], [.17, 1], [.145, 1.02], [.09, .95], [.07, .5], [.02, .4]].map(q => new THREE.Vector2(...q)), 20), mat = mar(std({ roughness: .75, side: THREE.DoubleSide }), { grano: 20 });
    const grupos = [[3, -.3, 0xa05ad0], [-1.9, .9, 0xf0b828], [6, .6, 0xd8583a], [-6.5, -.5, 0xa05ad0]], l = []; for (const [x, z, color] of grupos) for (let i = 0; i < 6; i++) { const dx = (R() - .5) * .6, dz = (R() - .5) * .45, s = .45 + R() * .65; l.push([matriz(x + dx, suelo(x + dx, z + dz) - .05, z + dz, dz * .5, 0, -dx * .6, s, s * (1 + R() * .4), s), color]); }
    const im = instancias(g, mat, l.length, i => l[i][0]); colorear(im, (i, c) => c.set(l[i][1])); arr.add(im); }
  { const l = []; for (const [x, z, color] of [[-5.4, -1.8, 0x8a5a8a], [2.7, -3, 0x9a7a3a], [5.9, -.6, 0x7a4a7a], [-2.4, -5.5, 0x9a7a3a], [9, -2, 0x8a5a8a]]) for (let i = 0; i < 9; i++) { const a = (i / 9 - .5) * 2, h = 1.2 + R() * 1.1; l.push({ geo: tubo([[x, suelo(x, z) - .1, z], [x + a * .35, suelo(x, z) + h * .4, z + (R() - .5) * .4], [x + a * .55 + (R() - .5) * .2, suelo(x, z) + h, z + (R() - .5) * .5]], .05, 14, 7), color }); }
    const g = unir(l); const m = mar(std({ vertexColors: true, roughness: .9 }), { grano: 34 }); const o = put(arr, g, m);
    m.userData.vara = true; const viejo = m.onBeforeCompile; m.onBeforeCompile = s => { viejo(s); s.vertexShader = s.vertexShader.replace('vW=wp.xyz;', '{float k=max(wp.y-1.,0.);k*=k*.03;wp.x+=sin(uT*1.1+wp.z)*k;wp.z+=cos(uT*.8+wp.x)*k*.6;}vW=wp.xyz;'); }; m.customProgramCacheKey = () => 'vara'; o.frustumCulled = false; }
  { const ten = tubo([[0, 0, 0], [.02, .22, 0], [.08, .42, .03], [.17, .55, .05]], .028, 7, 5), punta = new THREE.SphereGeometry(.04, 6, 5).translate(.17, .55, .05), g = unir([{ geo: ten, color: 0xe8d8b0 }, { geo: punta, color: 0xff70b0 }]), mat = mar(std({ vertexColors: true, roughness: .4, emissive: 0x281820 }), { mece: .22 });
    const sitios = [[2.9, 2.3], [-3.9, 2.4], [2.1, 3.5]], l = []; for (const [x, z] of sitios) { const y = suelo(x, z); for (let i = 0; i < 90; i++) { const r = Math.sqrt(i / 90) * .34, a = i * 2.4; l.push(matriz(x + Math.cos(a) * r, y + .18, z + Math.sin(a) * r, Math.sin(a) * r * 2.6, -a, -Math.cos(a) * r * 2.6, .75 + R() * .4)); } put(arr, new THREE.CylinderGeometry(.34, .26, .3, 24), mar(std({ color: 0x7a3a50 }), { grano: 15 }), x, y + .06, z); }
    const im = instancias(g, mat, l.length, i => l[i], { sombra: false }); im.frustumCulled = false; arr.add(im); }
  const hojaG = (w, h, n = 5) => { const v = [], ix = []; for (let j = 0; j <= n; j++) { const t = j / n, an = w * Math.sin(Math.PI * (.12 + t * .86)); v.push(-an, t * h, 0, 0, t * h, an * .3, an, t * h, 0); if (j) for (let i = 0; i < 2; i++) { const a = (j - 1) * 3 + i; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  { const im = instancias(hojaG(.035, .75), mar(std({ side: THREE.DoubleSide, roughness: .6, emissive: 0x10200a }), { mece: .3 }), 1100, i => { const g = Math.floor(i / 12), s = g % 2 ? 1 : -1, x = s * (2.2 + ((g * 7.31) % 1) * 9) + (R() - .5) * .4, z = 2.4 + ((g * 3.77) % 1) * 5 + (R() - .5) * .4; return matriz(x, suelo(x, z) - .03, z, (R() - .5) * .5, R() * 6, (R() - .5) * .5, .6 + R() * .7); }, { sombra: false }); colorear(im, (i, c) => c.set([0x4a8a2a, 0x6aa838, 0x8a9a38][i % 3]).multiplyScalar(.7 + R() * .5)); im.frustumCulled = false; arr.add(im); }

  // ——— Macroalgas: crecen si faltan herbívoros; cubren el coral muerto ———
  const NAL = 900;
  const algaG = (() => { const l = []; for (let k = 0; k < 7; k++) { const a = k * .9; l.push({ geo: hojaG(.055, .2 + (k % 3) * .07, 2), m: matriz(Math.cos(a) * .04, 0, Math.sin(a) * .04, Math.sin(a) * .65, a, -Math.cos(a) * .65, 1.2) }); } return unir(l); })();
  const algas = instancias(algaG, mar(std({ side: THREE.DoubleSide, roughness: .65 }), { mece: .45, grano: 18 }), NAL, i => matriz(0, -20, 0), { sombra: false });
  { const m = new THREE.Matrix4(), l = [], d = V(); for (let i = 0; i < NAL; i++) { let x, y, z; if (i % 5 === 0) { d.set(R() - .5, R() * .55, R() - .5).normalize(); const c = i % 10 ? [CB, 1.28] : [[-2.9, corA.position.y + .35, -.2], .55]; x = c[0][0] + d.x * c[1]; y = c[0][1] + d.y * c[1] * (i % 10 ? .82 : 1); z = c[0][2] + d.z * c[1]; } else { const a = R() * 6.283, r = Math.sqrt(R()) * 6.5; x = .2 + Math.cos(a) * r; z = Math.sin(a) * r * .6 - .2; y = suelo(x, z) - .02; } l.push(matriz(x, y, z, (R() - .5) * .4, R() * 6, (R() - .5) * .4, .6 + R() * .9)); }
    l.forEach((q, i) => algas.setMatrixAt(i, q)); colorear(algas, (i, c) => c.set([0x6a7a18, 0x8a7020, 0x4a7a22, 0x7a5a1c][i % 4]).multiplyScalar(.7 + R() * .6)); algas.frustumCulled = false; arr.add(algas); }

  // ——— Peces ———
  const malla = (xs, f, n = 20) => { const v = [], ix = []; for (let i = 0; i < xs; i++) { for (let j = 0; j <= n; j++) v.push(...f(i / (xs - 1), j / n * 6.283)); if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * (n + 1) + j; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const perfil = (t, tabla) => { const k = t * (tabla.length - 1), i = Math.min(tabla.length - 2, Math.floor(k)); return mez(tabla[i], tabla[i + 1], k - i); };
  // Pez loro (Sparisoma viride, fase terminal): cuerpo verde azulado, pico y mancha amarilla
  const loroG = (() => {
    const ARR = [.07, .13, .24, .34, .4, .42, .4, .33, .19, .04], ABA = [.07, .09, .17, .25, .32, .34, .33, .28, .2, .06], ANCHO = [.025, .05, .1, .15, .19, .2, .19, .16, .11, .02];
    const cuerpo = malla(48, (t, a) => { const x = -.95 + t * 1.95, s = Math.sin(a), h = s > 0 ? perfil(t, ARR) : perfil(t, ABA), c = Math.cos(a); return [x, s * h, Math.sign(c) * Math.abs(c) ** .85 * perfil(t, ANCHO)]; });
    const col = new Float32Array(cuerpo.attributes.position.count * 3), c = new THREE.Color(), p = cuerpo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); c.set(0x10968a).lerp(C(0x2fc8a8), suave(-.1, .25, y)).lerp(C(0x1a5a9a), suave(.22, .42, y)).lerp(C(0x66d8c0), suave(-.12, -.32, y));
      if (x > .5) { const raya = Math.exp(-(((y - .03 + (x - .7) * .18) / .035) ** 2)); c.lerp(C(0xff8a7a), raya); }
      c.lerp(C(0xffd820), Math.exp(-((x + .72) ** 2 + (y - .02) ** 2) / .008)); c.lerp(C(0xffcc30), Math.exp(-((x - .38) ** 2 + (y - .2) ** 2) / .0025));
      c.lerp(C(0x1a8a5a), suave(.84, .9, x) * .5); if (x > .9) c.lerp(C(0xeefad8), suave(.9, .94, x)); if (x > .88 && Math.abs(y + .002) < .012) c.set(0x14382c); col.set([c.r, c.g, c.b], i * 3); }
    cuerpo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const aleta = (pts, color, z = 0, m = null) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(...pts[i], ...pts[i + 1]); const g = new THREE.ShapeGeometry(s, 10); if (m) g.applyMatrix4(m); g.translate(0, 0, z); return { geo: g, color }; };
    const l = [{ geo: cuerpo, color: 0xffffff }];
    const u = unir([
      aleta([[.35, .36], [0, .58], [-.5, .42], [-.62, .33], [-.66, .24], [-.2, .35], [.35, .36]], 0x1878b0),
      aleta([[0, -.31], [-.3, -.52], [-.6, -.34], [-.65, -.24], [-.66, -.18], [-.3, -.28], [0, -.31]], 0xe87a78),
      aleta([[-.86, .07], [-1.1, .2], [-1.36, .38], [-1.22, .05], [-1.24, 0], [-1.22, -.05], [-1.36, -.34], [-1.1, -.18], [-.86, -.08]], 0x20a8b8),
      aleta([[-1.18, .12], [-1.25, 0], [-1.18, -.12], [-1.13, 0], [-1.18, .12]], 0xffc040, .006)]);
    const uc = unir(l); const cc = uc.attributes.color; cc.array.set(col);
    const ojo = []; for (const s of [-1, 1]) ojo.push({ geo: new THREE.SphereGeometry(.07, 16, 12), m: matriz(.68, .11, s * .125), color: 0xffb040 }, { geo: new THREE.SphereGeometry(.043, 14, 10), m: matriz(.695, .115, s * .165), color: 0x080808 }, { geo: new THREE.SphereGeometry(.012, 8, 6), m: matriz(.71, .135, s * .207), color: 0xffffff });
    const todo = unir([uc, u, unir(ojo)].map(g => ({ geo: g }))); todo.setAttribute('color', new THREE.Float32BufferAttribute([...uc.attributes.color.array, ...u.attributes.color.array, ...unir(ojo).attributes.color.array], 3)); return todo;
  })();
  const escamas = `{vec2 q=vec2(vO.x*13.,vO.y*15.);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=fract(q)-.5;float d=length(f+vec2(.12,0.));float cuerpo=step(-.9,vO.x)*step(vO.x,.42)*step(abs(vO.y),.39);diffuseColor.rgb*=mix(1.,.82+.32*smoothstep(.25,.5,d)+.1*fbm(vO*20.),cuerpo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.28,.3),cuerpo*smoothstep(.42,.52,d)*.35);}`;
  const NLORO = 5, loros = Array.from({ length: NLORO }, (_, i) => {
    const u = { uFase: { value: i * 2 }, uAmp: { value: 1 } }, mat = mar(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .6, side: THREE.DoubleSide, emissive: 0x031a18 }), { rayas: escamas, cadaUno: u });
    const g = new THREE.Group(), cuerpo = new THREE.Group(), m = new THREE.Mesh(loroG, mat); m.castShadow = true; m.frustumCulled = false; cuerpo.add(m);
    const aletas = [-1, 1].map(s => { const a = new THREE.Mesh(new THREE.CircleGeometry(.16, 14, 0, 6.283).scale(1.25, .62, 1).translate(-.17, 0, 0), new THREE.MeshStandardMaterial({ color: 0x70e0c8, transparent: true, opacity: .75, side: THREE.DoubleSide, emissive: 0x0a3a34 })); a.position.set(.36, -.08, s * .19); a.userData.s = s; cuerpo.add(a); return a; });
    g.add(cuerpo); arr.add(g); g.scale.setScalar(i ? .48 + R() * .22 : .85); return { g, cuerpo, aletas, u };
  });
  const PASTO = V(-.55, suelo(-.55, 2.5) + .3, 2.5);
  put(arr, rocaG, mar(std({ color: 0x6e6a44, roughness: .9 }), { grano: 9 }), PASTO.x + .35, PASTO.y - .34, PASTO.z - .1).scale.set(.72, .42, .55);
  { const im = instancias(hojaG(.018, .13, 3), mar(std({ side: THREE.DoubleSide }), { mece: 1.5 }), 260, () => { const a = R() * 6.283, b = R() * .9, x = Math.cos(a) * Math.sin(b), z = Math.sin(a) * Math.sin(b); return matriz(PASTO.x + .35 + x * .72, PASTO.y - .36 + Math.cos(b) * .42, PASTO.z - .1 + z * .55, z, R() * 6, -x, .6 + R() * .8); }, { sombra: false }); colorear(im, (i, c) => c.set(i % 3 ? 0x587a1c : 0x8a8a28)); im.frustumCulled = false; arr.add(im); }
  const migas = (() => { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.022, 0), new THREE.MeshStandardMaterial({ color: 0xf0e4bc, emissive: 0x403820 }), 26); im.frustumCulled = false; arr.add(im); return im; })();
  // Cardumen: cirujanos azules (herbívoros) y damiselas rayadas
  const chicoG = (() => { const c = malla(11, (t, a) => { const x = -.16 + t * .34, h = Math.sin(Math.PI * Math.min(.97, .08 + t * .92)) * .105; return [x, Math.sin(a) * h, Math.cos(a) * h * .28]; }, 10), cola = new THREE.Shape(); cola.moveTo(-.14, 0); cola.lineTo(-.26, .09); cola.lineTo(-.23, 0); cola.lineTo(-.26, -.09); return unir([{ geo: c }, { geo: new THREE.ShapeGeometry(cola) }, ...[-1, 1].map(s => ({ geo: new THREE.SphereGeometry(.016, 6, 4), m: matriz(.11, .025, s * .026), color: 0x101010 }))]); })();
  const banco = (color, n, rayas) => { const mat = mar(std({ vertexColors: true, side: THREE.DoubleSide, roughness: .4, emissive: C(color).multiplyScalar(.08) }), { rayas }), im = instancias(chicoG, mat, n, () => matriz(0, -20, 0), { sombra: false }); colorear(im, (i, c) => c.set(color).multiplyScalar(.85 + R() * .3)); im.frustumCulled = false; im.userData.d = Array.from({ length: n }, () => [R(), R(), R(), R()]); arr.add(im); return im; };
  const azules = banco(0x2a6ae0, 26, ''), rayados = banco(0xf0e040, 34, 'diffuseColor.rgb*=mix(1.,.08,step(.55,sin(vO.x*70.)));'), cromis = banco(0x50d0e8, 60, '');

  // ——— Rayos de sol ———
  const rayosM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { t: U.t, sol: U.sol }, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;f=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying float f;uniform float t,sol;${GLSL_RUIDO}void main(){float x=1.-abs(u.x*2.-1.);float n=vnoise(vec3(u.x*5.+f,t*.25,f))*vnoise(vec3(u.x*13.-t*.1,f,1.));float a=pow(x,2.)*n*smoothstep(0.,.45,u.y)*smoothstep(1.,.7,u.y);gl_FragColor=vec4(.45,.9,.82,a*.34*sol);}` });
  const rayos = []; for (let i = 0; i < 11; i++) { const m = put(arr, new THREE.PlaneGeometry(1 + R() * 1.8, 15), rayosM, -11 + i * 2.15 + R(), 5.5, -6 + R() * 8, false); m.rotation.z = .3; m.receiveShadow = false; m.renderOrder = 5; rayos.push(m); }
  const nieve = polvo(700, [26, 11, 18], 0xbff4e8, .022, .45); escena.add(nieve);

  // ═════════════ Pólipo ampliado ═════════════
  const tejU = { color: U.color };
  const tej = (color, op, borde = 0xffe8c0) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .7, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, emissive: C(color).multiplyScalar(.1) }), b = C(borde);
    m.onBeforeCompile = s => { s.uniforms.uCol = tejU.color; s.uniforms.uB = { value: b }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCol;uniform vec3 uB;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.75,.78,.76),diffuseColor.rgb,clamp(uCol*1.1,0.,1.));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.2);totalEmissiveRadiance+=mix(vec3(.6),uB,uCol)*fr*.5;diffuseColor.a=mix(diffuseColor.a,1.,fr*.6);'); }; m.customProgramCacheKey = () => 'tejido'; return m; };
  const esqM = mar(std({ color: 0xe8e0cc, roughness: .75, side: THREE.DoubleSide, emissive: 0x1c1a14 }), { grano: 13, coral: false });
  const verdin = std({ color: 0x4a5a1c, roughness: .95 });
  const Y0 = -.1, RP = 1.9;
  const torno = (pts, ini = Math.PI * .52, arco = Math.PI * .96, seg = 60) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg, ini, arco);
  // Colonia alrededor (esqueleto en corte con cálices vecinos)
  { const g = new THREE.BoxGeometry(11, 2.2, 3.4, 110, 22, 34), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z + .2); let yy = y; if (y > 1) yy = y - suave(RP + .25, RP - .15, d) * 1 + fbm(x * 1.5, z * 1.5) * .35; p.setXYZ(i, x + ruido(x * 2, y * 2, z * 2) * .08, yy, z + (z > 1.6 ? fbm(x * 2, y * 2) * .2 : 0)); } g.computeVertexNormals();
    put(pol, g, mar(std({ color: 0xcfc4a6, roughness: .85 }), { grano: 5, rayas: 'float po=smoothstep(.56,.72,vnoise(vO*7.));diffuseColor.rgb*=1.-.55*po;diffuseColor.rgb*=.82+.25*step(.5,fract(vO.y*3.5+fbm(vO*2.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.12,.1),smoothstep(-.6,-1.1,vO.y)*.6);' }), 0, Y0 - 1.4, -1.7); }
  // Cáliz con septos
  const septos = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * .5 + i / 12 * Math.PI, s = new THREE.Shape(); s.moveTo(.25, 0); s.lineTo(RP - .1, 0); s.lineTo(RP - .1, .95); s.quadraticCurveTo(1.2, 1.15, .75, .65); s.quadraticCurveTo(.45, .35, .25, .45); const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); const m = put(pol, g, esqM, 0, Y0 - .35, 0); m.rotation.y = a - Math.PI / 2 * 0 + Math.PI / 2; septos.push(m); }
  put(pol, torno([[RP, -.35], [RP + .15, .7], [RP + .02, .78], [RP - .12, .6], [RP - .15, -.3]]), esqM, 0, Y0, 0);
  put(pol, new THREE.CylinderGeometry(.18, .3, .75, 12), esqM, 0, Y0, -.05);
  // Tejido: capa externa, mesoglea y capa interna (aquí viven las zooxantelas)
  const vivo = new THREE.Group(); pol.add(vivo);
  const ext = [[RP - .12, .62], [1.86, 1.1], [1.74, 1.8], [1.62, 2.3], [1.35, 2.52], [.85, 2.6], [.42, 2.52], [.28, 2.3]], int_ = [[1.38, .75], [1.42, 1.1], [1.36, 1.75], [1.24, 2.1], [1, 2.2], [.65, 2.22], [.35, 2.1], [.2, 2.0]];
  const capaE = put(vivo, torno(ext), tej(0xe8925a, .42), 0, Y0, 0, false), capaI = put(vivo, torno(int_), tej(0xc8703a, .42), 0, Y0, 0, false); capaE.renderOrder = 4; capaI.renderOrder = 2;
  // Caras del corte: dos bandas que muestran el espesor
  for (const s of [-1, 1]) { const f = new THREE.Shape(ext.map(q => new THREE.Vector2(q[0] * s, q[1]))); for (let i = int_.length - 1; i >= 0; i--) f.lineTo(int_[i][0] * s, int_[i][1]); const m = put(vivo, new THREE.ShapeGeometry(f), tej(0xf0a060, .34), 0, Y0, .12, false); m.renderOrder = 5;
    for (const [pts, color] of [[ext, 0xff9a60], [int_, 0xe06a40]]) put(vivo, tubo(pts.map(q => [q[0] * s, q[1], .12]), .035, 40, 8), std({ color, emissive: C(color).multiplyScalar(.25), roughness: .4 }), 0, Y0, 0, false); }
  // Faringe y filamentos
  put(vivo, torno([[.28, 2.3], [.2, 1.9], [.3, 1.35], [.22, 1.2]], 0, Math.PI * 2, 30), tej(0xd86a58, .6), 0, Y0, -.05, false).renderOrder = 3;
  for (let i = 0; i < 7; i++) { const a = Math.PI * .65 + i / 6 * Math.PI * .7 + Math.PI / 2; const x = Math.cos(a) * .8, z = -Math.abs(Math.sin(a)) * .7; put(vivo, tubo([[x * .3, 1.3, z * .4], [x * .8, 1.1, z], [x * .55 + .18, .85, z * .8], [x * .9, .6, z * .9]], .05, 30, 7), std({ color: 0xf0b090, emissive: 0x402010, roughness: .4 }), 0, Y0, 0, false); }
  // Tentáculos con sus zooxantelas
  const zoo = [], tent = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .22, r = 1.22 + (i % 2) * .22, x = Math.cos(a), z = Math.sin(a); if (z > .55) continue;
    const g = new THREE.Group(); g.position.set(x * r, Y0 + 2.45, z * r); vivo.add(g); const l = .75 + (i % 2) * .25;
    const pts = [[0, -.1, 0], [x * .28, l * .5, z * .28], [x * .55, l * .9, z * .55], [x * .9, l * 1.02, z * .9]], c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
    const t = new THREE.TubeGeometry(c, 30, .15, 14), p = t.attributes.position, n = t.attributes.normal; for (let k = 0; k < p.count; k++) { const u = Math.floor(k / 15) / 30, d = -.07 * u + .012 * ruido(p.getX(k) * 25, p.getY(k) * 25, p.getZ(k) * 25) + (u > .9 ? .03 * Math.sin((u - .9) * 31) : 0); p.setXYZ(k, p.getX(k) + n.getX(k) * d, p.getY(k) + n.getY(k) * d, p.getZ(k) + n.getZ(k) * d); }
    const m = put(g, t, tej(0xf0a868, .5), 0, 0, 0, false); m.renderOrder = 4; put(g, new THREE.SphereGeometry(.105, 14, 10), tej(0xfff0d8, .7), ...pts[3], false).renderOrder = 4; tent.push({ g, a });
    for (let k = 0; k < 16; k++) { const u = .05 + R() * .85, q = c.getPoint(u), tg = c.getTangent(u), d = V(R() - .5, R() - .5, R() - .5).cross(tg).normalize().multiplyScalar((.15 - .07 * u) * .72); zoo.push({ p: q.add(d).add(g.position), s: .045, u: R() }); } }
  // Pólipos vecinos, más pequeños y retraídos
  for (const [x, z, s] of [[-4.1, -.9, .5], [3.9, -1.5, .55], [-3.2, -2.7, .42], [2.8, -2.9, .4], [4.5, .1, .33]]) { const g = new THREE.Group(); g.position.set(x, Y0 - .15, z); g.scale.setScalar(s); vivo.add(g); put(g, torno([[1.8, 0], [1.65, .7], [1.1, 1.05], [.45, 1], [.3, .8]], 0, Math.PI * 2, 30), tej(0xe8925a, .85), 0, 0, 0, false); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(g, tubo([[Math.cos(a) * .9, .9, Math.sin(a) * .9], [Math.cos(a) * 1.3, 1.6, Math.sin(a) * 1.3], [Math.cos(a) * 1.9, 1.75, Math.sin(a) * 1.9]], .16, 10, 8), tej(0xf0b070, .85), 0, 0, 0, false); } const e = put(pol, torno([[2.1, -.3], [1.95, .35], [1.7, .25]], 0, Math.PI * 2, 30), esqM, x, Y0 - .15, z); e.scale.setScalar(s); }
  for (let i = 0; i < 520; i++) { const j = i % 5 === 0, k = R() * (int_.length - 2), n = Math.floor(k), f = k - n, rr = mez(int_[n][0], int_[n + 1][0], f) + (j ? .22 : .06) + R() * .09, y = mez(int_[n][1], int_[n + 1][1], f) + R() * .08, a = Math.PI * .52 + R() * Math.PI * .96; zoo.push({ p: V(Math.sin(a) * rr, Y0 + y, Math.cos(a) * rr), s: .05, u: R() }); }
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const n = Math.floor(R() * 5), f = R(), m = .18 + R() * .68; zoo.push({ p: V(s * mez(mez(int_[n][0], int_[n + 1][0], f), mez(ext[n][0], ext[n + 1][0], f), m), Y0 + mez(mez(int_[n][1], int_[n + 1][1], f), mez(ext[n][1], ext[n + 1][1], f), m), .17), s: .058, u: R() }); }
  const zooG = unir([{ geo: new THREE.IcosahedronGeometry(1, 2), color: 0xd89018 }, { geo: new THREE.IcosahedronGeometry(.42, 1), m: matriz(.55, .45, .55), color: 0x6a3a08 }]);
  const zooM = std({ vertexColors: true, roughness: .35, emissive: 0x4a2a00 });
  const zooIM = new THREE.InstancedMesh(zooG, zooM, zoo.length); zooIM.frustumCulled = false; vivo.add(zooIM);
  const huyen = new THREE.InstancedMesh(zooG, zooM, 40); huyen.frustumCulled = false; vivo.add(huyen);
  // Lupa: una zooxantela por dentro
  const lupa = new THREE.Group(); lupa.position.set(3.45, 2.75, .5); pol.add(lupa);
  const dentro = new THREE.Group(); lupa.add(dentro);
  { const pared = put(dentro, new THREE.SphereGeometry(.88, 48, 32), tej(0xe8b040, .3, 0xffe080), 0, 0, 0, false); pared.renderOrder = 6;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + .5) / 4.5, r = Math.sqrt(1 - y * y); const m = put(dentro, new THREE.SphereGeometry(.22, 16, 12), std({ color: 0xa86a10, emissive: 0x3a2000, roughness: .45 }), Math.cos(a) * r * .58, y * .58, Math.sin(a) * r * .5, false); m.scale.set(1.35, .75, .6); m.lookAt(lupa.position); }
    put(dentro, new THREE.SphereGeometry(.24, 24, 18), std({ color: 0x7a4a90, emissive: 0x2a1038, roughness: .4 }), .05, -.05, .25, false);
    const aro = put(lupa, new THREE.TorusGeometry(1.08, .045, 12, 80), std({ color: 0xd8f8ff, emissive: 0x5aa8c0, roughness: .2 }), 0, 0, 0, false);
    put(pol, tubo([[1.45, 1.7, .25], [2.1, 2.05, .4], [2.5, 2.35, .45]], .018, 20, 6), std({ color: 0xd8f8ff, emissive: 0x5aa8c0 }), 0, 0, 0, false); }
  const musgoP = instancias(algaG, verdin, 240, () => { const a = R() * 6.283, r = .3 + Math.sqrt(R()) * 3.6; return matriz(Math.cos(a) * r, Y0 - .35 + (r > RP - .15 ? .8 : 0), Math.min(0, Math.sin(a) * r * .6) - .1, 0, a, 0, .7 + R()); }, { sombra: false }); pol.add(musgoP);
  const etiqueta = (g, txt, x, y, z, tam = .3) => { const w = Math.ceil(txt.length * 33 + 60), t = lienzo(w, 96, c => { c.fillStyle = 'rgba(4,28,34,.8)'; c.beginPath(); c.roundRect(3, 8, w - 6, 80, 40); c.fill(); c.font = '700 58px Figtree, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f2ffff'; c.fillText(txt, w / 2, 52, w - 24); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.scale.set(tam * w / 96, tam, 1); s.position.set(x, y, z); s.renderOrder = 20; g.add(s); return s; };
  etiqueta(pol, 'tentáculos', -2.55, 3.75, .3); etiqueta(pol, 'boca', 0, 3.35, .3); etiqueta(pol, 'cavidad digestiva', -.1, .95, .9, .27); etiqueta(pol, 'esqueleto de carbonato de calcio', -2.3, -1.15, 1); const etZ = etiqueta(pol, 'zooxantela (alga) ampliada', 3.45, 1.35, .6);

  // ═════════════ Cámaras, puntos y controles ═════════════
  const camaras = {
    inicio: { pos: [.4, 4.1, 10.9], mira: [-.1, 1.55, 0], fov: 45 },
    coral: { pos: [2.6, CB[1] + 1.9, CB[2] + 4.5], mira: [CB[0] - .15, CB[1] + .25, CB[2]], fov: 40 },
    polipo: { pos: [1.4, 3, 10.8], mira: [.35, 1.35, 0], fov: 42 },
    pez: { pos: [-.2, PASTO.y + .75, PASTO.z + 3.5], mira: [PASTO.x - .15, PASTO.y + .22, PASTO.z], fov: 38 }
  };
  const P = (id, n, p, cam) => ({ id, n, p, cam });
  const loroPos = () => { const p = loros[0].g.position; return [p.x, p.y + .45, p.z]; };
  const PUNTOS = {
    arrecife: [P('coral', 'Coral cerebro', [CB[0] + .6, CB[1] + 1, CB[2]], 'coral'), P('polipo', 'Pólipo', [-2.9, corA.position.y + 1.9, -.2], 'polipo'), P('zooxantela', 'Zooxantelas', [CB[0] - .9, CB[1] + .4, CB[2] + .8], 'polipo'), P('pezloro', 'Pez loro', loroPos, 'pez'), P('alga', 'Macroalgas', [-1.9, suelo(-1.9, 1.2) + .4, 1.2], 'coral')],
    polipo: [P('polipo', 'Pólipo', [-1.75, 1.7, .4], 'polipo'), P('zooxantela', 'Zooxantelas', [1.5, 1.2, .3], 'polipo'), P('coral', 'Volver al coral', [-4.2, -.4, 0], 'coral')]
  };

  const calcular = () => { S = simular(base, val, val.dias); };
  const nombreEstres = () => !S.vivo ? 'Coral muerto' : blanqueado(S) ? 'Blanqueado' : recuperado(S) ? 'Recuperado' : S.color < .97 ? 'Perdiendo color' : S.estres >= 1 ? 'En alerta' : 'Sano';

  // estado visual (se acerca suavemente al del modelo)
  const vis = { color: 1, muerto: 0, algas: .08, peces: .6 };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = V(), s3 = V(), e3 = new THREE.Euler(0, 0, 0, 'YZX');
  // ordenadas por el momento en que aparecen: así solo se dibujan las visibles
  const matAlga = []; for (let i = 0; i < NAL; i++) { const m = new THREE.Matrix4(); algas.getMatrixAt(i, m); const umbral = (i * .618034) % 1, encima = i % 5 === 0; matAlga.push({ m, umbral, encima, orden: umbral / (encima ? .8 : 1.15) }); } matAlga.sort((a, b) => a.orden - b.orden);
  let algaDib = -1, mordida = 0, tPez = 0, migaT = 9;
  const ponerAlgas = () => { const a = lim(vis.algas, 0, 1), cubre = vis.muerto > .5 ? 1.2 : .7; if (Math.abs(a + cubre - algaDib) < .004) return; algaDib = a + cubre; let n = 0; for (let i = 0; i < NAL; i++) { const q = matAlga[i], k = lim((a * (q.encima ? cubre : 1.15) - q.umbral) * 7 + (q.umbral < .05 ? .6 : 0), 0, 1) * (.65 + .8 * a); if (k > 0) n = i + 1; algas.setMatrixAt(i, m4.copy(q.m).scale(s3.set(k, k, k))); } algas.count = n; algas.instanceMatrix.needsUpdate = true; };

  const nadar = (g, x, y, z, yaw, pitch = 0) => { g.position.set(x, y, z); g.quaternion.setFromEuler(e3.set(0, yaw, pitch)); };

  return {
    ambiente: 'agua', valores: val, camaras,
    get puntos() { return PUNTOS[est]; },
    controles: [
      { id: 'T', t: 'r', n: 'Temperatura del agua', min: 24, max: 34, paso: .5, u: '°C', d: 1 },
      { id: 'dias', t: 'r', n: 'Días con estas condiciones', min: 0, max: 90, paso: 1, u: 'días', d: 0 },
      { id: 'luzSol', t: 'r', n: 'Luz del sol', min: 0, max: 1, paso: .05, pct: true },
      { id: 'sedimento', t: 'r', n: 'Sedimento en el agua', min: 0, max: 1, paso: .05, pct: true },
      { id: 'peces', t: 'r', n: 'Peces herbívoros', min: 0, max: 1, paso: .05, pct: true },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar arrecife' }
    ],
    poner(k, v) {
      if (k === 'reiniciar') { Object.assign(val, INICIO); base = S = inicial(); avisado = {}; audio.efecto('toque'); return true; }
      if (k === 'dias') { val.dias = lim(Math.round(v), 0, 90); calcular(); if (blanqueado(S) && !avisado.bl) { avisado.bl = true; avisar('El coral se blanqueó: expulsó sus zooxantelas. Todavía está vivo.', 5); } if (!S.vivo && !avisado.m) { avisado.m = true; avisar('El coral murió. Las algas cubren su esqueleto.', 5); } return; }
      if (v === val[k]) return;
      // condiciones nuevas: empieza otro periodo y el coral conserva su estado
      if (val.dias > 0) { base = S; if (!avisado.periodo) { avisado.periodo = true; avisar('Condiciones nuevas: el contador vuelve al día 0 y el coral sigue como estaba. Avanza los días.', 6); } }
      val[k] = v; val.dias = 0; S = base; if (k === 'T' && v >= UMBRAL_T && !avisado.t) { avisado.t = true; avisar('Agua muy caliente. Avanza los días para ver qué le pasa al coral.', 5); }
    },
    estado: () => ({ T: val.T, dias: val.dias, estres: S.estres, salud: S.salud, color: S.color, algas: S.algas, peces: val.peces, blanqueado: blanqueado(S), vivo: S.vivo, recuperado: recuperado(S), luzSol: val.luzSol, sedimento: val.sedimento }),
    lecturas: () => [['Estado', nombreEstres()], ['Estrés térmico', fmt(S.estres, 1) + ' semanas-grado'], ['Color (zooxantelas)', fmt(S.color * 100, 0) + ' %'], ['Salud', fmt(S.salud * 100, 0) + ' %'], ['Macroalgas', fmt(S.algas * 100, 0) + ' %']],
    grafica: {
      titulo: 'Próximos 90 días con estas condiciones', leyenda: [['#ffb040', 'color'], ['#ff6a8a', 'salud'], ['#8ac040', 'macroalgas'], ['#ffffff', 'hoy']],
      dibujar(g, w, h) {
        const x0 = 8, y0 = h - 16, W = w - 16, H = y0 - 16; let s = base; const serie = [s]; for (let d = 1; d <= 90; d++) serie.push(s = simular(s, val, 1));
        g.strokeStyle = '#ffffff28'; g.lineWidth = 1; for (const k of [0, .5, 1]) { g.beginPath(); g.moveTo(x0, y0 - k * H); g.lineTo(x0 + W, y0 - k * H); g.stroke(); }
        for (const [clave, color] of [['algas', '#8ac040'], ['salud', '#ff6a8a'], ['color', '#ffb040']]) { g.strokeStyle = color; g.lineWidth = 2.5; g.beginPath(); serie.forEach((q, d) => g[d ? 'lineTo' : 'moveTo'](x0 + d / 90 * W, y0 - q[clave] * H)); g.stroke(); }
        const x = x0 + val.dias / 90 * W; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 10); g.lineTo(x, y0); g.stroke();
        g.fillStyle = '#ffffffaa'; g.font = '11px Figtree, sans-serif'; g.fillText('0 días', x0, h - 3); g.fillText('90', x0 + W - 12, h - 3); g.fillText(`blanqueo: ${DHW_BLANQUEO} · muerte: ${DHW_MUERTE} semanas-grado`, x0, 10);
      }
    },
    alIr(nombre) {
      const e = nombre === 'polipo' ? 'polipo' : 'arrecife'; if (e === est) return; est = e; arr.visible = e === 'arrecife'; pol.visible = !arr.visible; sup.visible = arr.visible;
      esc.dof.uniforms.uAp.value = e === 'polipo' ? .16 : .3; escena.fog.density = e === 'polipo' ? .018 : .036;
      if (e === 'polipo' && !avisado.pol) { avisado.pol = true; avisar('Un pólipo mide pocos milímetros; aquí está muy ampliado, y sus algas todavía más.', 5); }
    },
    tocar(ray) {
      if (est === 'polipo') { if (ray.intersectObjects([zooIM, dentro], true).length) return 'zooxantela'; return ray.intersectObjects(vivo.children, true).length ? 'polipo' : undefined; }
      if (ray.intersectObjects(loros.filter(l => l.g.visible).map(l => l.cuerpo), true).length) return 'pezloro';
      const h = ray.intersectObjects([corB, corA, algas], false)[0]; if (h) return h.object === algas ? 'alga' : h.object === corA ? 'polipo' : 'coral';
    },
    tick(dt, t) {
      const k = Math.min(1, dt * 3);
      vis.color += (S.color - vis.color) * k; vis.muerto += ((S.vivo ? 0 : 1) - vis.muerto) * k; vis.algas += (S.algas - vis.algas) * k; vis.peces += (val.peces - vis.peces) * k;
      U.color.value = vis.color; U.muerto.value = vis.muerto; U.sol.value = val.luzSol * (1 - .6 * val.sedimento); U.turb.value = val.sedimento;
      U.t.value = esc.quieto ? 0 : t; nieve.userData.u.t.value = t; nieve.userData.u.a.value = .3 + val.sedimento * .6; nieve.userData.u.s.value = .018 + val.sedimento * .04;
      escena.fog.color.setHex(0x0e6070).lerp(C(0x56603a), val.sedimento * .8).multiplyScalar(.55 + .6 * val.luzSol); escena.fog.density = (est === 'polipo' ? .018 : .034) + val.sedimento * .045;
      L.intensity = .7 + 3.2 * U.sol.value; hemi.intensity = .55 + .65 * val.luzSol;

      if (est === 'arrecife') {
        ponerAlgas();
        const n = Math.round(vis.peces * NLORO);
        // El pez loro principal: llega a la roca, muerde (cabeza abajo) y da una vuelta corta
        tPez += dt; const ciclo = 13, u = tPez % ciclo, comer = u < 7.5;
        loros.forEach((o, i) => {
          o.g.visible = i < n; if (i >= n) return;
          o.aletas.forEach(a => a.rotation.set(0, a.userData.s * (-.35 - .35 * Math.sin(t * 7 + i)), -.25));
          if (i === 0) {
            if (comer) { const pica = Math.max(0, Math.sin(u * 5.2)) ** 3, ent = suave(0, .8, u), sal = suave(6.7, 7.5, u);
              nadar(o.g, PASTO.x - .55 - pica * -.07, PASTO.y + .35 - .1 * ent - pica * .09 + sal * .1, PASTO.z + .05, -.18, -.22 * ent * (1 - sal) - pica * .2); o.u.uAmp.value = .45;
              if (pica > .9 && mordida !== Math.floor(u * 5.2 / 6.283)) { mordida = Math.floor(u * 5.2 / 6.283); migaT = 0; audio.efecto('clic'); } }
            else { const a = (u - 7.5) / (ciclo - 7.5), f = a * 6.283; const x = PASTO.x - .55 + Math.sin(f) * 1.7, z = PASTO.z + .05 - (1 - Math.cos(f)) * 1.1, dx = Math.cos(f) * 1.7, dz = -Math.sin(f) * 1.1;
              nadar(o.g, x, PASTO.y + .35 + Math.sin(a * Math.PI) * .7, z, mez(Math.atan2(-dz, dx), -.18 , suave(.9, 1, a)) , .05); o.u.uAmp.value = 1; }
          } else {
            const w = .16 + i * .028, f = t * w + i * 2.1, rx = 3.2 + i * .9, rz = 1.6 + (i % 2) * 1.3, cx = [0, -2.5, 2.8, -.5, 1][i], x = cx + Math.cos(f) * rx, z = -.8 + Math.sin(f) * rz, dx = -Math.sin(f) * rx, dz = Math.cos(f) * rz;
            nadar(o.g, x, 2.2 + (i % 3) * .75 + Math.sin(t * .4 + i) * .3, z, Math.atan2(-dz, dx)); o.u.uAmp.value = 1;
          }
          o.u.uFase.value += dt * (i === 0 && comer ? 4 : 7);
        });
        migaT += dt; for (let i = 0; i < 26; i++) { const a = i * 2.4, k = migaT, vivoM = k < 1.2 && n > 0; m4.makeScale(1, 1, 1); if (!vivoM) m4.makeScale(0, 0, 0); m4.setPosition(PASTO.x + .05 + Math.cos(a) * k * (.15 + (i % 5) * .05), PASTO.y - .02 + Math.sin(i * 1.7) * .08 + k * .15 - k * k * .25, PASTO.z + Math.sin(a) * k * .25); migas.setMatrixAt(i, m4); } migas.instanceMatrix.needsUpdate = true;
        const mover = (im, cant, cx, cy, cz, rx, ry, rz, vel) => { const d = im.userData.d; im.count = Math.round(d.length * lim(cant, 0, 1)); for (let i = 0; i < im.count; i++) { const [a, b, c, e] = d[i], f = t * vel + a * 1.5, x = cx + Math.cos(f) * rx + (b - .5) * 2, z = cz + Math.sin(f) * rz + (c - .5) * 1.4, y = cy + (e - .5) * ry + Math.sin(t * 1.3 + a * 20) * .07; q4.setFromEuler(e3.set(0, Math.atan2(-Math.cos(f) * rz, -Math.sin(f) * rx) + Math.sin(t * 6 + i) * .09, 0)); m4.compose(p3.set(x, y, z), q4, s3.setScalar(.55 + b * .35)); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; };
        mover(azules, vis.peces, -1.6, 2.7, -1.2, 3.6, 1, 2, .22); mover(rayados, .25 + .75 * (S.vivo ? 1 : .2), 3.3, 2.5, -.4, 1.3, 1.4, 1, .35); mover(cromis, S.vivo ? .25 + .75 * S.salud : .1, -2.6, 3.4, -2, 1.7, 1.8, 1.4, -.28);
      } else {
        // Zooxantelas dentro del tejido: cada una está o no según el color que queda
        const frac = lim(vis.color, 0, 1); vivo.visible = vis.muerto < .5; musgoP.visible = !vivo.visible; dentro.visible = frac > .04 && vivo.visible; etZ.visible = dentro.visible;
        zooIM.count = zoo.length;
        for (let i = 0; i < zoo.length; i++) { const z = zoo[i], s = z.u <= frac ? z.s * (.85 + .3 * ((i * .37) % 1)) : 0; m4.compose(p3.copy(z.p), q4.setFromEuler(e3.set(i, i * 2, 0)), s3.setScalar(s)); zooIM.setMatrixAt(i, m4); }
        zooIM.instanceMatrix.needsUpdate = true;
        // Salen por la boca mientras el agua está caliente y el coral se decolora
        const expulsa = S.vivo && val.T >= UMBRAL_T && S.estres >= 3 && vis.color > .03; huyen.count = expulsa ? 40 : 0;
        if (expulsa) { for (let i = 0; i < 40; i++) { const u = (t * .16 + i / 40) % 1, a = i * 2.4, r = suave(.3, 1, u) * (1 + (i % 5) * .25); m4.compose(p3.set(Math.cos(a) * r * .9 + Math.sin(u * 9 + i) * .08, Y0 + 1.2 + u * 3.4, Math.sin(a) * r * .4 + .1), q4.setFromEuler(e3.set(t + i, i, 0)), s3.setScalar(.055 * Math.min(1, (1 - u) * 4))); huyen.setMatrixAt(i, m4); } huyen.instanceMatrix.needsUpdate = true; }
        tent.forEach((o, i) => { o.g.rotation.set(Math.sin(t * .9 + i) * .07, 0, Math.cos(t * .7 + i * 1.7) * .07); const s = blanqueado(S) ? .88 : 1; o.g.scale.setScalar(s); });
        dentro.rotation.y = Math.sin(t * .35) * .6;
      }
    }
  };
}
