// Selección natural: tú eres el ave. Escarabajos de color heredable sobre la corteza de un árbol enorme.
import { azar, ruido, fbm, instancias, colorear, matriz, unir, mallaSDF, smin, elip, caps, lim, mez, suave, fmt, tubo, detallar, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js';
import { N, MIN_VIVOS, dado, poblacionInicial, media, varianza, depredar, cria } from '../modelos/seleccion.js';

const RT = 3.05, ALTURA = 3.5, CICLO = 2.8;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { fondo: .2, presion: .6, mutacion: .04, auto: false };
  const SOL = V(-9, 13, 11), dirAtras = V(-.45, .55, -.7).normalize(), viento = { value: 0 }, solV = { value: V() };
  escena.fog = new THREE.FogExp2(0x8fab7e, .026); escena.environment = esc.entorno({ arriba: 0xcfe4cf, abajo: 0x3a321c, luces: [[-8, 9, 7, 6, 5, 0xfff0d0, 7], [9, 4, -4, 3, 8, 0xbfe59a, 3]], fuerza: .7 }); escena.environmentIntensity = .6;
  esc.sol = dirAtras.clone().multiplyScalar(60); esc.rayos = .8; esc.bloom.strength = .24; esc.dof.uniforms.uAp.value = .34; esc.fin.uniforms.uTinte.value.set(1.04, 1, .93); esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uVin.value = .62; esc.fin.uniforms.uColRayos.value.set(1, .9, .6);
  const dom = cielo({ cenit: 0x7fae86, horizonte: 0xd8e4ae, sol: dirAtras.toArray(), brillo: 1.05, nubes: .35 }); escena.add(dom);
  const L = new THREE.DirectionalLight(0xffe3ae, 3.9); L.position.copy(SOL); L.target.position.set(0, 3, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 6, far: 34 }); L.shadow.bias = -.0005; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0xd8f08a, 1.7); contra.position.set(9, 6, -5); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xd6ead2, 0x3d3318, .75));

  // ——— Corteza: placas alargadas (celdas de Voronoi) separadas por grietas ———
  const NC = 46, ancho = 2 * Math.PI / NC, hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const celda = (th, y) => {
    const u = (th + fbm(th * 5, y * 1.1, 2, 4) * .2 + fbm(th * 14, y * 3, 5, 3) * .035) / ancho, v = (y + fbm(th * 3, y * .7, 7, 3) * 1.1) / 2.1, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const ci = i + di, cj = j + dj, m = ((ci % NC) + NC) % NC, px = ci + .15 + .7 * hash(m, cj, 1), py = cj + .1 + .8 * hash(m, cj, 2) + (m % 2) * .5, d = Math.hypot((u - px) * .8, (v - py) * .9); if (d < a) { b = a; a = d; id = hash(m, cj, 3); } else if (d < b) b = d; }
    return [suave(0, .3, b - a), id];
  };
  const radio = (th, y, c = celda(th, y)) => RT * (1 + Math.exp(-Math.max(y, 0) / .85) * (.18 + .4 * Math.pow(Math.abs(Math.cos(th * 3 + 1)), 6))) - y * .012 + c[0] * .15 + fbm(Math.sin(th) * 3, y * .9, Math.cos(th) * 3 + 5, 3) * .12 + fbm(Math.sin(th) * 9, y * 2.6, Math.cos(th) * 9, 3) * .06;
  const ub = { value: new THREE.Color() }, uf = { value: val.fondo };
  const pal = c => { const a = new THREE.Color(0xcbc8ae), m = new THREE.Color(0x80694a), b = new THREE.Color(0x291d13); return c < .5 ? a.lerp(m, c * 2) : m.lerp(b, c * 2 - 1); };
  {
    const na = 340, ny = 165, y0 = -.3, y1 = 11, pos = [], h = [], id = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) { const th = -Math.PI + i / na * 2 * Math.PI, y = y0 + j / ny * (y1 - y0), c = celda(th, y), r = radio(th, y, c); pos.push(Math.sin(th) * r, y, Math.cos(th) * r); h.push(c[0]); id.push(c[1]); if (i < na && j < ny) { const a = j * (na + 1) + i; ix.push(a, a + 1, a + na + 2, a, a + na + 2, a + na + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(h, 1)); g.setAttribute('idp', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: .94, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      s.uniforms.uB = ub; s.uniforms.uf = uf;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float h,idp;varying float vh,vi;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvh=h;vi=idp;vO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vh,vi;varying vec3 vO;uniform vec3 uB;uniform float uf;float rel;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p=vO; float fino=fbm(p*vec3(14.,4.,14.)), gr=fbm(p*38.), veta=fbm(p*vec3(26.,2.2,26.));
          vec3 c=uB*(.86+.28*vi)*(.7+.62*fino)*(.82+.36*gr)*(.82+.36*veta);
          float liq=smoothstep(.52,.6,fbm(p*1.5+4.)+.12*gr-.06)*(1.-uf*.85);
          c=mix(c,mix(uB,vec3(.5,.58,.36),.45)*(.95+.5*gr),liq*.85);
          float liq2=smoothstep(.66,.7,fbm(p*3.7+11.)+.08*gr)*(1.-uf); c=mix(c,uB*vec3(1.25,1.24,1.1),liq2);
          float musgo=smoothstep(.55,.68,fbm(p*1.1+21.)+.1*gr-p.y*.025); c=mix(c,mix(vec3(.05,.1,.012),vec3(.012,.028,.006),uf)*(.6+1.3*gr),musgo*.75*(1.-smoothstep(1.,3.,p.y)*.8));
          float grieta=smoothstep(.0,.75,vh+(gr-.5)*.45); c*=mix(.3,1.,grieta);
          c*=1.-.35*smoothstep(.62,.75,fbm(p*vec3(5.,1.6,5.)+31.));
          rel=fbm(p*vec3(16.,5.,16.))*.035+gr*.008+liq*.006; diffuseColor.rgb=c; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(rel)*r1+dFdy(rel)*r2));}`);
    };
    const tronco = new THREE.Mesh(g, m); tronco.castShadow = tronco.receiveShadow = true; escena.add(tronco);
  }

  // ——— Selva: suelo, troncos lejanos, hojas que la luz atraviesa, lianas y helechos ———
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 90, 90).rotateX(-Math.PI / 2), detallar(new THREE.MeshStandardMaterial({ color: 0x3a2a17, roughness: .95 }), { escala: 1.4, relieve: .2, color2: 0x55611f, contraste: 1.8, extra: 'diffuseColor.rgb*=.55+.9*fbm(vObj*7.);' })); { const p = suelo.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fbm(p.getX(i) * .25, p.getZ(i) * .25) * .7 - .1); suelo.geometry.computeVertexNormals(); } suelo.receiveShadow = true; escena.add(suelo);
  const hojaGeo = (w, l, ny = 6) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) { const t = j / ny, an = w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(t * 1.02, 1), .8)), .95) * (1 - .3 * t) + .003; for (const s of [-1, 0, 1]) v.push(s * an, -t * t * l * .28 + Math.abs(s) * an * .35, t * l); if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  const follaje = () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uV = viento; s.uniforms.uS = solV; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uV;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;{vec3 o=instanceMatrix[3].xyz;float f=sin(uV*1.5+o.x*.9+o.z*.7)+.5*sin(uV*3.4+o.x*2.3+o.y);transformed.y+=f*.05*length(position.xz);}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uS;varying vec3 vO;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat nv=abs(fract(vO.z*9.-abs(vO.x)*9.)-.5);diffuseColor.rgb*=.86+.28*smoothstep(.0,.3,nv);diffuseColor.rgb*=1.+.35*smoothstep(.014,.0,abs(vO.x));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float b=pow(max(dot(normalize(-vViewPosition),uS),0.),2.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.25,.35)*(b*1.6+.12);}'); }; return m; };
  const verdes = [0x2f5a1c, 0x44701f, 0x5b8427, 0x274a1d, 0x7a9a33, 0x37632a], tono = (i, c) => c.set(verdes[Math.floor(R() * 6)]).multiplyScalar(.6 + R() * .8);
  const fm = follaje();
  const lejos = instancias(hojaGeo(.34, 1.1, 4), fm, 3200, () => { const a = Math.PI * (.55 + R() * .9), d = 11 + R() * 14, x = Math.sin(a) * d * 1.4, z = Math.cos(a) * d; return matriz(x, R() * R() * 13 + ruido(x, z), z, R() * .9 - .2, R() * 6.283, R() * .7 - .35, .8 + R() * 1.3); }, { sombra: false }); colorear(lejos, tono); lejos.frustumCulled = false; escena.add(lejos);
  const cortezaL = detallar(new THREE.MeshStandardMaterial({ color: 0x4a3c2a, roughness: .95 }), { escala: 2.4, estirar: [1, .25, 1], relieve: .15, color2: 0x55622f, contraste: 1.6 });
  for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, x = s * (5.5 + R() * 13), z = -5 - R() * 18, r = .25 + R() * .7; const t = new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r * 1.15, 24, 16, 1, true), cortezaL); t.position.set(x, 11, z); t.rotation.z = (R() - .5) * .08; escena.add(t); }
  const mata = []; while (mata.length < 120) { const x = (R() - .5) * 26, z = R() * 16 - 9; if (Math.hypot(x, z) < 4 || (Math.abs(x) < 4.5 && z > 1)) continue; mata.push([x, z, .7 + R() * .9]); }
  const soto = instancias(hojaGeo(.17, .9, 8), fm, mata.length * 11, i => { const [x, z, s] = mata[Math.floor(i / 11)], k = i % 11, a = k * 2.4 + x; return matriz(x, .05 + s * k * .07, z, -.75 + k * .05 + R() * .3, a, 0, s * (.9 + R() * .5)); }); colorear(soto, tono); soto.frustumCulled = false; escena.add(soto);
  const marco = instancias(hojaGeo(.26, 1.15, 8), fm, 70, i => { const s = i % 2 ? 1 : -1, arriba = i < 26; return matriz(s * (arriba ? 2.4 + R() * 5 : 6.3 + R() * 2.4), arriba ? 7.6 + R() * 1.4 : R() * 7, arriba ? 2 + R() * 3 : 1 + R() * 3, R() * .8 + .2, (arriba ? 0 : -s * 1.6) + R() * 1.4 - .7, R() - .5, .7 + R() * .7); }, { sombra: false }); colorear(marco, tono); marco.frustumCulled = false; escena.add(marco);
  for (const [a, b, c, r] of [[-4.6, -3.1, .6, .09], [5.2, 4.1, -1, .06]]) { const l = new THREE.Mesh(tubo([[a, 11, c], [a * .9, 7, c + 1], [b, 3.4, c + 1.4], [b * 1.12, -.2, c + 1]], r, 60, 8), cortezaL); l.castShadow = true; escena.add(l); }
  const rama = new THREE.Mesh(tubo([[2.2, 3.5, 1.6], [3.4, 3.62, 2.9], [4.3, 3.55, 3.5], [5.6, 3.8, 3.7], [7.6, 4.5, 3.6]], .12, 60, 10), cortezaL); rama.castShadow = true; escena.add(rama);
  const mot = polvo(420, [16, 9, 10], 0xfff0b8, .035, .55); escena.add(mot);

  // ——— Escarabajo: élitros, pronoto, cabeza, antenas y seis patas articuladas ———
  const escaraGeo = (() => {
    const l = [], gris = v => new THREE.Color(v, v, v);
    const esf = (rx, ry, rz, c, x, y, z, color, f, s = 28, t = 20) => { const g = new THREE.SphereGeometry(1, s, t); const p = g.attributes.position, cols = []; for (let i = 0; i < p.count; i++) { let [X, Y, Z] = [p.getX(i), p.getY(i), p.getZ(i)]; let k = 1, col = color; if (f) [X, Y, Z, col] = f(X, Y, Z, color); p.setXYZ(i, X * rx + x, Y * ry + y, Math.max(Z * rz + z, .02)); cols.push(col); } g.computeVertexNormals(); l.push({ g, cols }); };
    esf(.175, .245, .125, 0, 0, -.07, .06, 1, (X, Y, Z, c) => { const cintura = 1 - .3 * suave(-.15, -1, Y); X *= cintura; const costura = Z > 0 ? Math.exp(-X * X / .0016) : 0, estria = Z > 0 ? Math.pow(Math.abs(Math.sin(X * 17)), 6) : 0, k = 1 - costura * .09 - estria * .025; return [X * k, Y, Z * k, c * (1 - costura * .7 - estria * .16) * (Z < .08 ? .55 : 1)]; }, 30, 18);
    esf(.128, .082, .092, 0, 0, .19, .06, .82, null, 16, 10); esf(.072, .062, .055, 0, 0, .29, .055, .66, null, 12, 8);
    for (const s of [-1, 1]) esf(.024, .024, .024, 0, s * .062, .31, .075, .06, null, 8, 6);
    const palo = (pts, r, color, seg = 8) => { const g = tubo(pts, r, seg, 5); l.push({ g, cols: Array(g.attributes.position.count).fill(color) }); };
    for (const s of [-1, 1]) {
      palo([[s * .035, .33, .08], [s * .09, .41, .12], [s * .16, .43, .08]], .008, .42); esf(.019, .019, .019, 0, s * .165, .432, .08, .38, null, 8, 6);
      for (const [y, dy, k] of [[.15, .13, .9], [0, .0, 1], [-.14, -.17, 1.05]]) { palo([[s * .09, y, .05], [s * .2 * k, y + dy * .45, .1]], .022, .5, 3); palo([[s * .2 * k, y + dy * .45, .1], [s * .27 * k, y + dy * .9, .025]], .013, .4, 3); palo([[s * .27 * k, y + dy * .9, .025], [s * .31 * k, y + dy * 1.25, .012]], .008, .3, 2); }
    }
    const P = [], Nn = [], C = [], I = []; let base = 0; for (const { g, cols } of l) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(cols[i], cols[i], cols[i]); } for (const i of g.index.array) I.push(i + base); base += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  })();
  const elitro = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .5, clearcoatRoughness: .24, iridescence: .12, iridescenceIOR: 1.6, envMapIntensity: .45 });
  detallar(elitro, { escala: 13, relieve: .004, extra: 'float mt=fbm(vObj*24.+3.);diffuseColor.rgb*=.62+.76*fbm(vObj*11.);diffuseColor.rgb*=1.-.45*smoothstep(.6,.72,mt);diffuseColor.rgb*=1.+.3*smoothstep(.38,.28,mt);' });
  const CAP = 140, bichos = new THREE.InstancedMesh(escaraGeo, elitro, CAP); bichos.castShadow = bichos.receiveShadow = true; bichos.frustumCulled = false; bichos.instanceMatrix.setUsage(THREE.DynamicDrawUsage); escena.add(bichos);
  // Sombra de contacto para que se apoyen en la corteza
  const sombraT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  // Lugares sobre el frente del tronco (rejilla alternada con ruido)
  const lugares = [];
  for (let f = 0; f < 8; f++) for (let c = 0; c < 10; c++) {
    const th = ((c - 4.5 + (f % 2 ? .25 : -.25)) * .61 + (R() - .5) * .16) / RT, y = 1.25 + f * .65 + (R() - .5) * .2;
    let r = 0; for (const [dt, dy] of [[0, 0], [.05, 0], [-.05, 0], [0, .2], [0, -.22], [.07, .15], [-.07, -.15]]) r = Math.max(r, radio(th + dt, y + dy));
    const n = V(Math.sin(th), 0, Math.cos(th)), ar = V(0, 1, 0), lado = V().crossVectors(ar, n), giro = (R() - .5) * 1.5 + (R() < .1 ? Math.PI : 0);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lado, ar, n)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), giro));
    lugares.push({ p: V(n.x * (r - .005), y, n.z * (r - .005)), q, n, f: R() * 60, s: .82 + R() * .14 });
  }

  // ——— El momoto: ave insectívora que acecha desde la rama ———
  const C = h => new THREE.Color(h);
  const avG = mallaSDF((x, y, z) => { let d = smin(elip(x, y + z * .25, z, 0, .02, 0, .215, .21, .33), elip(x, y, z, 0, .25, .23, .145, .14, .16), .14); return smin(d, caps(x, y, z, [0, -.02, -.2], [0, -.1, -.42], .13, .05), .1); }, [-.3, -.3, -.55], [.3, .46, .45], .018, (x, y, z) => {
    const X = Math.abs(x), antifaz = Math.hypot((z - .29) * .75, (y - .272 + (z - .3) * .15) * 1.9);
    if (X > .05 && antifaz < .082) return C(0x08080a); if (X > .05 && antifaz < .1) return C(0x22c4dc);
    if (y > .322 && z < .34 && z > .08) return Math.hypot(X * 1.3, z - .21) < .062 ? C(0x0b0d12) : C(0x19b8d6).lerp(C(0x2a55c8), suave(.2, .1, z));
    if (z < -.3) return C(0x23835a).lerp(C(0x127c8c), suave(-.32, -.5, z)); return C(0x558a24).lerp(C(0xc06a1c), suave(.09, -.1, y - z * .3 + ruido(x * 20, y * 20, z * 20) * .03)); });
  const plumas = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, sheen: .6, sheenColor: new THREE.Color(0x2a9a8a), sheenRoughness: .4, iridescence: .25 });
  const ave = new THREE.Group(), avC = new THREE.Group(), cuerpo = new THREE.Mesh(avG, plumas); cuerpo.castShadow = true; avC.add(cuerpo); ave.add(avC);
  // Pluma: lámina puntiaguda con raquis, apuntando a +Z
  const plumaG = (() => { const v = [], c = [], ix = [], ny = 7; for (let j = 0; j <= ny; j++) { const t = j / ny, an = .5 * Math.pow(Math.sin(Math.PI * Math.min(t * .86 + .1, 1)), .7); for (const s of [-1, 0, 1]) { v.push(s * an, (s ? 0 : .09) - .12 * t * t, t); const k = s ? 1 - t * .35 : .55; c.push(k, k, k); } if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const plumaM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide, sheen: .5, sheenColor: new THREE.Color(0x3ab0a0), iridescence: .3 });
  {
    // Plumón del cuerpo sembrado sobre la superficie
    const p = avG.attributes.position, n = avG.attributes.normal, cc = avG.attributes.color, NPL = 1700, im = new THREE.InstancedMesh(plumaG, plumaM, NPL), X_ = V(), Y_ = V(), Z_ = V(), m4 = new THREE.Matrix4(), col2 = new THREE.Color();
    for (let i = 0; i < NPL; i++) { const k = Math.floor(R() * p.count); Y_.set(n.getX(k), n.getY(k), n.getZ(k)); Z_.set(0, -.15, -1).addScaledVector(Y_, -Z_.dot(Y_)).normalize(); X_.crossVectors(Y_, Z_); Z_.addScaledVector(Y_, .12).normalize(); Y_.crossVectors(Z_, X_); const cabeza = p.getZ(k) > .16 && p.getY(k) > .16, l = cabeza ? .032 : .065; m4.makeBasis(X_.multiplyScalar(l * .6), Y_.multiplyScalar(l * .6), Z_.multiplyScalar(l * (.8 + R() * .5))).setPosition(p.getX(k) + n.getX(k) * .003, p.getY(k) + n.getY(k) * .003, p.getZ(k) + n.getZ(k) * .003); im.setMatrixAt(i, m4); im.setColorAt(i, col2.setRGB(cc.getX(k), cc.getY(k), cc.getZ(k)).multiplyScalar(.8 + R() * .5)); }
    avC.add(im);
    // Alas plegadas y cola
    const l = [], pl = (px, py, pz, rx, ry, rz, an, la, color) => l.push({ m: matriz(px, py, pz, rx, ry, rz, an, an, la), color });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) pl(s * (.2 - i * .004), .06 - i * .022, -.05 - i * .012, -.12 - i * .025, Math.PI + s * .13, -s * 1.35, .085, .34 + i * .022, i < 3 ? 0x158aa8 : 0x0f5f8c);
      for (let i = 0; i < 6; i++) pl(s * .216, .1 - i * .024, .05 - i * .02, -.1 - i * .04, Math.PI + s * .1, -s * 1.35, .08, .2, i < 2 ? 0x4f8c2a : 0x1f9a78);
      for (let i = 0; i < 5; i++) pl(s * .205, .14 - i * .03, .1 - i * .02, -.15 - i * .05, Math.PI + s * .06, -s * 1.3, .055, .11, 0x5f9a28);
      for (let i = 0; i < 3; i++) pl(s * (.015 + i * .025), -.1 - i * .006, -.34, -.75 + i * .05, Math.PI + s * i * .09, 0, .06, .34 - i * .05, i ? 0x1d7a50 : 0x17807a);
    }
    const im2 = new THREE.InstancedMesh(plumaG, plumaM, l.length); l.forEach((q, i) => { im2.setMatrixAt(i, q.m); im2.setColorAt(i, col2.set(q.color)); }); im2.castShadow = true; avC.add(im2);
    for (const s of [-1, 1]) {
      const vara = new THREE.Mesh(tubo([[s * .015, -.1, -.4], [s * .035, -.33, -.62], [s * .05, -.62, -.74], [s * .058, -.82, -.77]], .006, 24, 5), new THREE.MeshStandardMaterial({ color: 0x122830 })); avC.add(vara);
      const raq = new THREE.Mesh(plumaG, new THREE.MeshPhysicalMaterial({ color: 0x1fb4d0, vertexColors: true, side: THREE.DoubleSide, roughness: .35, iridescence: .4 })); raq.position.set(s * .058, -.8, -.77); raq.rotation.set(1.45, 0, 0); raq.scale.set(.09, .09, .18); avC.add(raq); const punta = raq.clone(); punta.material = new THREE.MeshStandardMaterial({ color: 0x07161c, side: THREE.DoubleSide }); punta.position.set(s * .058, -.93, -.783); punta.scale.set(.06, .06, .06); avC.add(punta);
      const ojo = new THREE.Mesh(new THREE.SphereGeometry(.033, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xa8231a, roughness: .05, clearcoat: 1 })); ojo.position.set(s * .122, .282, .295); const pup = new THREE.Mesh(new THREE.SphereGeometry(.019, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0x050303, roughness: .05, clearcoat: 1 })); pup.position.set(s * .147, .283, .3); const luz = new THREE.Mesh(new THREE.SphereGeometry(.006, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) })); luz.position.set(s * .165, .293, .308); avC.add(ojo, pup, luz);
      const dedo = new THREE.Mesh(unir([{ geo: new THREE.CylinderGeometry(.016, .014, .17, 6), m: matriz(s * .07, -.21, .02) }, ...[-.5, 0, .5].map(a => ({ geo: tubo([[s * .07, -.29, .02], [s * .07 + Math.sin(a) * .06, -.29, .02 + Math.cos(a) * .07], [s * .07 + Math.sin(a) * .09, -.335, .02 + Math.cos(a) * .1]], .009, 8, 5) }))]), new THREE.MeshStandardMaterial({ color: 0x6b5a50, roughness: .6 })); ave.add(dedo);
    }
    const pico = new THREE.MeshPhysicalMaterial({ color: 0x17161a, roughness: .22, clearcoat: 1 });
    for (const [y, r, la, c] of [[.248, .042, .3, -.035], [.212, .028, .25, .006]]) { const g = new THREE.ConeGeometry(r, la, 12, 8).translate(0, la / 2, 0).rotateX(Math.PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getZ(i) / la; q.setY(i, q.getY(i) * .75 + c * u * u); } g.computeVertexNormals(); const m = new THREE.Mesh(g, pico); m.position.set(0, y, .355); avC.add(m); }
  }
  const alaF = new THREE.Shape(); alaF.moveTo(0, .12); alaF.bezierCurveTo(.3, .2, .62, .06, .72, -.14); alaF.bezierCurveTo(.5, -.1, .46, -.22, .34, -.18); alaF.bezierCurveTo(.26, -.28, .14, -.2, 0, -.16); const alaG = new THREE.ShapeGeometry(alaF, 10).rotateX(Math.PI / 2);
  const alas = [-1, 1].map(s => { const a = new THREE.Mesh(alaG, new THREE.MeshStandardMaterial({ color: 0x1f7f8c, roughness: .5, side: THREE.DoubleSide, emissive: 0x08242a })); a.position.set(s * .17, .09, .04); a.scale.x = s; a.visible = false; ave.add(a); return a; });
  const PERCHA = V(3.95, 4.08, 3.45), aveK = 1.5; ave.position.copy(PERCHA); ave.scale.setScalar(aveK); ave.rotation.y = -1.25; escena.add(ave);
  const vuelo = { t: 2, meta: V(), desde: V() };
  const virutas = Array.from({ length: 70 }, () => ({ p: V(0, -20, 0), v: V(), t: 0 })), vir = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.045), new THREE.MeshStandardMaterial({ color: 0xc9a870, roughness: .7 }), virutas.length); vir.frustumCulled = false; escena.add(vir); let iv = 0;
  const astillas = p => { for (let i = 0; i < 9; i++) { const q = virutas[iv++ % virutas.length]; q.p.copy(p); q.v.set(Math.random() - .5, Math.random() * .9, Math.random() * .9).multiplyScalar(2); q.t = 1; } };
  const aro = new THREE.Mesh(new THREE.RingGeometry(.3, .345, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, .7), transparent: true, depthWrite: false, side: THREE.DoubleSide })); aro.visible = false; escena.add(aro); let tAro = 0;

  // ——— Población ———
  let azarM, vivos, gen, cazados, historia, relojAuto = 0, muertos = [], anima = 9;
  const barajar = () => { const l = lugares.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const registro = () => { historia.push({ m: media(vivos.map(b => b.c)), f: val.fondo }); if (historia.length > 40) historia.shift(); };
  function reiniciar() {
    azarM = dado(1 + Math.floor(R() * 1e9)); const l = barajar(); vivos = poblacionInicial(azarM).map((c, i) => ({ c, l: l[i], desde: null })); gen = 0; cazados = 0; historia = []; muertos = []; anima = 9; registro();
  }
  function siguiente() {
    const colores = vivos.map(b => b.c), sobreviven = depredar(colores, val, azarM), si = new Set(sobreviven);
    muertos = vivos.filter((_, i) => !si.has(i)).map(b => ({ ...b, t: 0, caz: false }));
    const padres = sobreviven.map(i => vivos[i]), l = barajar();
    vivos = Array.from({ length: N }, (_, i) => { const p = padres[Math.floor(azarM() * padres.length)]; return { c: cria(p.c, val.mutacion, azarM), l: l[i], desde: p.l }; });
    muertos.push(...padres.map(b => ({ ...b, t: -.9, adios: true })));
    anima = 0; gen++; registro(); if (muertos.length && !muertos[0].adios) picar(lugares[muertos[0].l].p);
  }
  function picar(p) { vuelo.desde.copy(ave.position); vuelo.meta.copy(p); vuelo.t = 0; }
  reiniciar(); anima = 9;

  const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P3 = V(), S3 = V(), col = new THREE.Color(), Z = V(0, 0, 1);
  const poner1 = (k, p, q, s, c) => { bichos.setMatrixAt(k, M.compose(p, q, S3.setScalar(s))); bichos.setColorAt(k, col.copy(pal(c))); };
  let colorTmp = -1; const cache = new Map(), colorDe = c => { const k = Math.round(c * 200); let x = cache.get(k); if (!x) cache.set(k, x = pal(k / 200)); return x; };
  function dibujar(dt, t) {
    anima += dt; let k = 0;
    for (const b of vivos) {
      const L_ = lugares[b.l]; let s = L_.s; P3.copy(L_.p);
      if (anima < 2 && b.desde !== null) { const u = suave(.85 + (b.l % 7) * .05, 1.6 + (b.l % 7) * .05, anima); s *= u; P3.lerpVectors(lugares[b.desde].p, L_.p, u).addScaledVector(L_.n, Math.sin(u * Math.PI) * .35); }
      const q = t * .7 + L_.f, m = Math.max(0, Math.sin(q * .31) - .93) * 8; Q.copy(L_.q).multiply(qGiro.setFromAxisAngle(Z, Math.sin(q * 11) * .09 * m));
      if (s < .01) continue; bichos.setMatrixAt(k, M.compose(P3, Q, S3.setScalar(s))); bichos.setColorAt(k++, colorDe(b.c));
    }
    for (const b of muertos) {
      b.t += dt; if (b.t > 1.1 || k >= CAP) continue; const L_ = lugares[b.l]; let s = L_.s; P3.copy(L_.p); Q.copy(L_.q);
      if (b.adios) { s *= 1 - suave(0, .5, b.t); } else { const u = Math.max(0, b.t - (b.caz ? .3 : .12)); P3.addScaledVector(L_.n, u * 1.1); P3.y -= u * u * 5; Q.multiply(qGiro.setFromAxisAngle(V_X, u * 9)); s *= 1 - suave(.5, .9, b.t); }
      if (s < .01) continue; bichos.setMatrixAt(k, M.compose(P3, Q, S3.setScalar(s))); bichos.setColorAt(k++, colorDe(b.c));
    }
    bichos.count = k; bichos.instanceMatrix.needsUpdate = true; if (bichos.instanceColor) bichos.instanceColor.needsUpdate = true;
  }
  const qGiro = new THREE.Quaternion(), V_X = V(1, 0, 0);

  const aplicarFondo = f => { uf.value = f; ub.value.copy(pal(f)); colorTmp = f; };
  aplicarFondo(val.fondo); dibujar(0, 0);

  function cazar(i) {
    if (vivos.length <= MIN_VIVOS) { avisar('El ave ya está llena. Pasa a la siguiente generación.'); audio.efecto('error'); return false; }
    const b = vivos.splice(i, 1)[0], L_ = lugares[b.l]; muertos.push({ ...b, t: 0, caz: true }); cazados++; picar(L_.p); astillas(L_.p); audio.efecto('clic'); audio.tono?.(900, { d: .09, v: .08, hasta: 1600 });
    aro.position.copy(L_.p).addScaledVector(L_.n, .2); aro.quaternion.setFromUnitVectors(Z, L_.n); aro.visible = true; tAro = 0;
    if (cazados === 8) avisar('Fíjate: ¿cuáles encontraste primero? Los que contrastan con la corteza.', 6);
    return true;
  }
  const buscar = ray => { let mejor = -1, d = .085, cerca = 1e9; vivos.forEach((b, i) => { const p = lugares[b.l].p; if (lugares[b.l].n.dot(ray.ray.direction) > -.15) return; const q = ray.ray.distanceSqToPoint(P3.copy(p).addScaledVector(lugares[b.l].n, .08)); if (q < d) { d = q; mejor = i; } }); return mejor; };
  const central = () => { let m = null, d = 1e9; for (const b of vivos) { const p = lugares[b.l].p, q = Math.hypot(p.x + .5, p.y - 3.6); if (q < d) { d = q; m = p; } } return m ?? V(0, 3.5, 3.2); };

  const puntos = [
    { id: 'insecto', n: 'Escarabajo', p: () => { const p = central(); return [p.x, p.y + .15, p.z + .15]; }, cam: 'cerca' },
    { id: 'tronco', n: 'Corteza', p: [-2.45, 5.6, 2.2], cam: 'tronco' },
    { id: 'ave', n: 'Momoto', p: () => [ave.position.x, ave.position.y + .7, ave.position.z], cam: 'ave' }
  ];
  return {
    ambiente: 'bosque', puntos, valores: val,
    camaras: { inicio: { pos: [.6, 3.9, 13.6], mira: [.25, 3.4, 2], fov: 40 }, tronco: { pos: [-4.6, 4.8, 12], mira: [0, 3.5, 1], fov: 42 }, cerca: { pos: [-.4, 3.9, 7.4], mira: [-.4, 3.55, 3.1], fov: 36 }, ave: { pos: [2.3, 4.3, 8.4], mira: [3.95, 3.55, 3.4], fov: 36 } },
    controles: [{ id: 'fondo', t: 'r', n: 'Corteza (clara → oscura)', min: 0, max: 1, paso: .05, d: 2 }, { id: 'presion', t: 'r', n: 'Presión del ave', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'mutacion', t: 'r', n: 'Mutación', min: 0, max: .2, paso: .01, d: 2 }, { id: 'generacion', t: 'b', n: 'Siguiente generación', pri: 1 }, { id: 'auto', t: 's', n: 'Generaciones automáticas' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar población', chico: 1 }],
    poner(k, v) {
      if (k === 'generacion') { siguiente(); relojAuto = 0; audio.efecto('burbuja'); refrescar(); return false; }
      if (k === 'reiniciar') { reiniciar(); audio.efecto('toque'); refrescar(); return true; }
      val[k] = v; if (k === 'fondo') aplicarFondo(v);
      if (k === 'auto') { relojAuto = CICLO; audio.efecto('toque'); }
    },
    estado() { const c = vivos.map(b => b.c), m = media(c); return { ...val, gen, media: m, varianza: varianza(c), n: c.length, cazados, distancia: Math.abs(m - val.fondo) }; },
    lecturas() { const c = vivos.map(b => b.c), m = media(c); return [['Generación', fmt(gen, 0)], ['Color medio (0 claro, 1 oscuro)', fmt(m, 2)], ['Distancia al color de la corteza', fmt(Math.abs(m - val.fondo), 2)], ['Escarabajos vivos', fmt(c.length, 0)], ['Cazados por ti', fmt(cazados, 0)]]; },
    grafica: {
      titulo: 'Cuántos escarabajos hay de cada color', leyenda: [['Color de la corteza', '#ffd45a'], ['Color medio', '#7fe0ff']],
      dibujar(g, w, h) {
        const nb = 16, cont = Array(nb).fill(0); for (const b of vivos) cont[Math.min(nb - 1, Math.floor(b.c * nb))]++;
        const top = Math.max(14, ...cont), base = h - 12, bw = w / nb;
        cont.forEach((n, i) => { const c = pal((i + .5) / nb); g.fillStyle = '#' + c.getHexString(); const alto = n / top * (base - 8); g.fillRect(i * bw + 1, base - alto, bw - 2, alto); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; g.strokeRect(i * bw + 1, base - alto, bw - 2, alto); });
        for (let i = 0; i < w; i += 2) { g.fillStyle = '#' + pal(i / w).getHexString(); g.fillRect(i, h - 9, 2, 8); }
        const linea = (x, c, d) => { g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(d); g.beginPath(); g.moveTo(x * w, 2); g.lineTo(x * w, h - 1); g.stroke(); g.setLineDash([]); };
        linea(val.fondo, '#ffd45a', []); linea(media(vivos.map(b => b.c)), '#7fe0ff', [4, 3]);
      }
    },
    tocar(ray) {
      if (ray.intersectObject(ave, true).length) { audio.efecto('toque'); return 'ave'; }
      const i = buscar(ray); if (i >= 0) { cazar(i); refrescar(); }
    },
    sobre: ray => buscar(ray) >= 0,
    foco: () => Math.max(2, esc.orb.d - .9),
    sueloCamara: () => .5,
    tick(dt, t) {
      viento.value = t; dom.userData.u.t.value = t; mot.userData.u.t.value = t; solV.value.copy(dirAtras).transformDirection(esc.camara.matrixWorldInverse);
      if (colorTmp !== val.fondo) aplicarFondo(val.fondo);
      if (val.auto && (relojAuto += dt) >= CICLO) { relojAuto = 0; siguiente(); audio.efecto('burbuja'); refrescar(); }
      dibujar(dt, t);
      if (vuelo.t < 1.1) {
        vuelo.t += dt; const u = vuelo.t, ida = suave(0, .32, u), vuelta = suave(.55, 1.05, u), k = ida * (1 - vuelta);
        const n = P3.copy(vuelo.meta).setY(0).normalize(); const fin = S3.copy(vuelo.meta).addScaledVector(n, .85); fin.y -= .15;
        ave.position.lerpVectors(u < .55 ? vuelo.desde : PERCHA, fin, u < .55 ? ida : 1 - vuelta); ave.position.y += Math.sin(Math.PI * (u < .55 ? ida : vuelta)) * .55;
        const vx = vuelo.meta.x - ave.position.x, vz = vuelo.meta.z - ave.position.z; ave.rotation.y = mez(-1.25, Math.atan2(vx, vz), suave(0, .12, u) * (1 - suave(.8, 1.05, u)));
        const vol = k > .03 && k < .96; alas.forEach((a, i) => { a.visible = vol || (k >= .96); a.rotation.z = (i ? 1 : -1) * Math.sin(u * 55) * .9; }); avC.rotation.x = Math.max(0, Math.sin(lim((u - .32) / .23, 0, 1) * Math.PI * 2)) * .45;
      } else { ave.position.copy(PERCHA); ave.rotation.y = -1.25 + Math.sin(t * .7) * .12 + (Math.sin(t * .33) > .7 ? .4 : 0); avC.rotation.x = Math.max(0, Math.sin(t * .9) - .9) * 2; alas.forEach(a => a.visible = false); }
      if (aro.visible) { tAro += dt; aro.scale.setScalar(1 + tAro * 1.6); aro.material.opacity = Math.max(0, 1 - tAro * 2.2); aro.visible = tAro < .46; }
      virutas.forEach((q, i) => { if (q.t > 0) { q.t -= dt * 1.2; q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt); } vir.setMatrixAt(i, q.t > 0 ? matriz(q.p.x, q.p.y, q.p.z, q.t * 9, q.t * 7, 0, q.t) : matriz(0, -20, 0)); }); vir.instanceMatrix.needsUpdate = true;
    }
  };
}
