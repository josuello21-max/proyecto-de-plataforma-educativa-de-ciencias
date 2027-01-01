// Excavación paleontológica en el Istmo: estratos en corte, un gonfoterio que se arma hueso a hueso y el campamento.
// Los fósiles pequeños se ven agrandados y la columna de capas es un ejemplo simplificado.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, instancias, colorear, detallar, mallaSDF, smin, smax, elip, caps, tubo, lienzo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { CAPAS, TOTAL, HUESOS, OTROS, inicial, excavar, cavarHasta, armar, edad, epoca, indiceCapa, huesos, dano } from '../modelos/fosiles.js';

const LH = .8, PX0 = -4.5, PX1 = 3.5, PZ0 = -1, ZF = 4, X0 = -11, X1 = 10, Z0 = -8, FONDO = -4.7;
const PLAT = [-.4, .32, -4.1];
const COLCAPA = ['#5a3a22', '#b8622c', '#d4ab66', '#5d7378', '#8a4038'];
const NOTA_CAPA = ['hoy – 12 000 años', '12 000 años – 2.6 Ma', '2.6 – 5.3 Ma', '5.3 – 11.6 Ma', '11.6 – 21 Ma'];
const edadTxt = a => a < .001 ? 'hoy' : a < .1 ? `≈ ${Math.round(a * 1000)} mil años` : `≈ ${fmt(a, a < 10 ? 1 : 0)} millones de años`;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(41), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
  const tiempo = { value: 0 }, SOL = V(-.5, .62, .6).normalize();
  esc.bloom.strength = .26; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .22; esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uTinte.value.set(1.04, 1, .94); esc.fin.uniforms.uVin.value = .42; esc.lims = { phMax: 1.6 };
  escena.environment = esc.entorno({ arriba: 0x9ec3e8, abajo: 0x5a4028, luces: [[-12, 10, 9, 8, 6, 0xffe6bc, 7], [12, 5, 6, 3, 9, 0xcfe0ff, 3]], fuerza: .75 }); escena.environmentIntensity = .6;
  escena.fog = new THREE.Fog(0xe5d3b0, 34, 95);
  escena.add(cielo({ cenit: 0x4d86bd, horizonte: 0xf0d9ae, sol: [-.5, .35, -.8], colSol: 0xffd9a0, nubes: .55 }));
  const luz = new THREE.DirectionalLight(0xffdcaa, 3.3); luz.position.copy(SOL).multiplyScalar(28); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -13, right: 13, top: 11, bottom: -10, near: 6, far: 55 }); luz.shadow.bias = -.0005; luz.shadow.normalBias = .03;
  escena.add(luz, new THREE.HemisphereLight(0xcfe2ff, 0x7a5a3a, .75));
  const std = o => new THREE.MeshStandardMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  // ═══════════ Tierra: la capa se decide por la altura (o, en el piso, por la profundidad cavada) ═══════════
  const uSel = { value: -1 }, uPiso = { value: 0 };
  const tierraM = piso => {
    const m = std({ roughness: .95, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { t: tiempo, uSel, uPiso });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t,uSel,uPiso;float rel=0.;\n${GLSL_RUIDO}
        vec2 piedras(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 o=vec3(h31(i+g),h31(i+g+7.3),h31(i+g+13.1));vec3 d=g+o-f;float l=dot(d,d);if(l<a){a=l;id=h31(i+g+31.);}}return vec2(sqrt(a),id);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {vec3 p=vW;float n=fbm(p*1.7),n2=fbm(p*6.),gr=vnoise(p*38.);
         float q=${piso ? '0.' : `-p.y/${LH.toFixed(2)}+(fbm(vec3(p.x*.9,p.z*.9,4.))-.5)*.16`};
         int k=${piso ? 'int(uPiso+.5)' : 'int(clamp(floor(q),0.,4.))'};float f=${piso ? '.5' : 'fract(clamp(q,0.,4.999))'};vec3 c;
         if(k==0){c=mix(vec3(.075,.038,.02),vec3(.17,.095,.048),n)*(.7+.6*n2);vec2 g=piedras(p*7.);c=mix(c,vec3(.24,.19,.14),smoothstep(.22,.12,g.x)*step(.8,g.y));rel=n2*.05;
           ${piso ? '' : 'float raiz=smoothstep(.06,.0,abs(fract(p.x*2.3+p.z*2.3+sin(p.y*11.+p.x*4.)*.22+n*1.4)-.5))*smoothstep(.75,.1,f)*step(.45,vnoise(p*2.3));c=mix(c,vec3(.33,.22,.11),raiz*.8);'}}
         else if(k==1){c=mix(vec3(.36,.13,.045),vec3(.55,.27,.085),n)*(.75+.5*n2);vec2 g=piedras(p*5.);float pz=smoothstep(.36,.24,g.x)*step(.68,g.y);c=mix(c,mix(vec3(.32,.24,.18),vec3(.62,.5,.36),fract(g.y*7.))*(.8+.4*gr),pz);rel=pz*.06+n2*.04;}
         else if(k==2){float lam=sin((p.y+n*.22+p.x*.04)*46.);c=mix(vec3(.55,.36,.14),vec3(.72,.54,.27),smoothstep(-.3,.6,lam*.7+(n-.5)*3.))*(.82+.36*gr);rel=n2*.02+lam*.004;}
         else if(k==3){c=mix(vec3(.075,.115,.13),vec3(.18,.23,.23),n)*(.8+.4*n2);vec2 g=piedras(p*6.5);float co=smoothstep(.27,.2,g.x)*step(.78,g.y);c=mix(c,vec3(.72,.68,.55)*(.8+.3*sin(g.x*80.)),co);c*=1.-.25*step(.8,vnoise(p*vec3(3.,18.,3.)));rel=co*.04+n2*.025;}
         else{float b=sin((p.y+n*.28+p.x*.02)*17.);c=mix(vec3(.26,.068,.052),vec3(.105,.15,.085),smoothstep(-.1,.8,b+(n-.5)*1.4));c*=.75+.55*n2;float gri=smoothstep(.04,.0,abs(piedras(p*2.6).x-.55));c*=1.-.3*gri;rel=n2*.05;}
         ${piso ? 'c*=1.14;' : 'c*=1.-.5*smoothstep(.06,.0,f)*step(.5,q);c+=vec3(.1,.07,.04)*smoothstep(.11,.06,f)*step(.06,f)*step(.5,q);'}
         c*=.9+.2*gr;
         if(float(k)==uSel){c+=vec3(.5,.34,.08)*(.25+.2*sin(t*4.-p.x*1.5));}
         diffuseColor.rgb=c;}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float b=rel+fbm(vW*11.)*.018;vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(b)*r1+dFdy(b)*r2));}`);
    };
    m.customProgramCacheKey = () => 'tierra' + piso; return m;
  };
  const muroM = tierraM(false), pisoM = tierraM(true);
  const muro = (ancho, y0, y1, x, z, ry) => { const g = new THREE.PlaneGeometry(ancho, y1 - y0, Math.ceil(ancho * 6), Math.ceil((y1 - y0) * 8)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), w = p.getY(i), borde = Math.min(1, (ancho / 2 - Math.abs(u)) * 5, ((y1 - y0) / 2 - Math.abs(w)) * 5); p.setZ(i, fbm(u * 2.3 + x, w * 3.1 + z, 2, 3) * .12 * borde); } g.computeVertexNormals(); const m = pon(g, muroM, x, (y0 + y1) / 2, z); m.rotation.y = ry; m.castShadow = false; return m; };
  const W = PX1 - PX0, D = ZF - PZ0, XM = (PX0 + PX1) / 2, ZM = (PZ0 + ZF) / 2;
  const paredes = [muro(W, FONDO, 0, XM, PZ0, 0), muro(D, FONDO, 0, PX0, ZM, Math.PI / 2), muro(D, FONDO, 0, PX1, ZM, -Math.PI / 2), muro(PX0 - X0, FONDO, 0, (X0 + PX0) / 2, ZF, 0), muro(X1 - PX1, FONDO, 0, (X1 + PX1) / 2, ZF, 0), muro(ZF - Z0, FONDO, 0, X0, (Z0 + ZF) / 2, -Math.PI / 2), muro(ZF - Z0, FONDO, 0, X1, (Z0 + ZF) / 2, Math.PI / 2), muro(X1 - X0, FONDO, 0, (X0 + X1) / 2, Z0, Math.PI)];
  // el frente bajo el piso de la cuadrícula crece o se encoge con la excavación
  const frenteG = new THREE.PlaneGeometry(W, 1).translate(0, .5, 0), frente = pon(frenteG, muroM, XM, FONDO, ZF); frente.castShadow = false;
  const pisoG = new THREE.PlaneGeometry(W, D, 110, 70).rotateX(-Math.PI / 2); { const p = pisoG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), borde = Math.min(1, (D / 2 - z) * 4); p.setY(i, (fbm(x * 2.1, z * 2.1, 9, 3) * .07 + fbm(x * 7, z * 7, 2, 2) * .02) * borde); } pisoG.computeVertexNormals(); }
  const piso = pon(pisoG, pisoM, XM, 0, ZM);
  pon(new THREE.BoxGeometry(X1 - X0 + .25, .3, ZF - Z0 + .25), std({ color: 0x1d1610, roughness: .55, metalness: .3 }), (X0 + X1) / 2, FONDO - .15, (Z0 + ZF) / 2);

  // ——— superficie con hierba ———
  const sueloM = detallar(std({ color: 0x8a7440, roughness: .97 }), { escala: 1.3, relieve: .07, color2: 0x566b24, contraste: 2.6, extra: 'diffuseColor.rgb*=.72+.56*fbm(vObj*6.);' });
  for (const [a, b, c, d] of [[X0, PX0, Z0, ZF], [PX1, X1, Z0, ZF], [PX0, PX1, Z0, PZ0]]) { const g = new THREE.PlaneGeometry(b - a, d - c, Math.ceil((b - a) * 5), Math.ceil((d - c) * 5)).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2); const m = pon(g, sueloM); m.castShadow = false; }
  { // bordes de tierra removida alrededor de la cuadrícula
    const t = new THREE.DodecahedronGeometry(1, 0); const terr = instancias(t, std({ color: 0x6d4526, roughness: 1 }), 220, i => { const l = R(), lado = i % 3, x = lado === 0 ? PX0 - .08 - R() * .25 : lado === 1 ? PX1 + .08 + R() * .25 : mez(PX0, PX1, l), z = lado === 2 ? PZ0 - .08 - R() * .25 : mez(PZ0, ZF - .1, l), s = .025 + R() * R() * .09; return matriz(x, s * .4, z, R() * 3, R() * 3, 0, s, s * .7, s); }); escena.add(terr);
    const hoja = new THREE.ConeGeometry(.022, .3, 3, 1, true).translate(0, .15, 0), hm = std({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide });
    const matas = []; while (matas.length < 420) { const x = mez(X0 + .15, X1 - .15, R()), z = mez(Z0 + .2, ZF - .1, R()); if (x > PX0 - .5 && x < PX1 + .5 && z > PZ0 - .5) continue; if (x > -9.8 && x < -5.6 && z > -.2 && z < 3.2) continue; if (x > -3.9 && x < 3.2 && z > -5.5 && z < -2.9) continue; matas.push([x, z, .5 + R() * .9]); }
    const h = instancias(hoja, hm, matas.length * 5, (i) => { const [x, z, s] = matas[Math.floor(i / 5)]; return matriz(x + (R() - .5) * .18, 0, z + (R() - .5) * .18, (R() - .5) * .9, R() * 6, (R() - .5) * .9, s * (.7 + R() * .6)); }, { sombra: false }); colorear(h, (i, c) => c.set([0x8d9a3a, 0x6d8a2a, 0xb3a24c, 0x57742a][Math.floor(R() * 4)])); escena.add(h);
  }

  // ——— cuerdas de la cuadrícula, estacas, cinta métrica ———
  const madera = detallar(std({ color: 0x9a6a3a, roughness: .7 }), { escala: 3, estirar: [4, .4, 4], relieve: .02, color2: 0x5a3a1e, contraste: 1.4 });
  { const l = [], p = (a, b) => l.push({ geo: tubo([a, b], .011, 1, 4) });
    for (const z of [PZ0, ZM, ZF - .02]) p([PX0 - .2, .16, z], [PX1 + .2, .16, z]); for (let i = 0; i <= 4; i++) { const x = PX0 + W * i / 4; p([x, .16, PZ0 - .2], [x, .16, ZF - .02]); }
    const cu = pon(unir(l), std({ color: 0xf4eeda, roughness: .6 })); cu.castShadow = false;
    const e = []; for (let i = 0; i <= 4; i++) for (const z of [PZ0 - .2, ZF - .04]) e.push({ geo: new THREE.CylinderGeometry(.035, .03, .34, 7), m: matriz(PX0 + W * i / 4, .1, z) }); pon(unir(e), madera);
  }
  // jalón de medir: franjas rojas y blancas, una por capa
  for (let i = 0; i < TOTAL * 2; i++) pon(new THREE.BoxGeometry(.1, LH / 2, .06), std({ color: i % 2 ? 0xf2efe6 : 0xc93a2a, roughness: .5 }), PX0 + .13, -i * LH / 2 - LH / 4, PZ0 + .16);
  // letreros de cada capa sobre el corte
  const letrero = (txt, sub, col) => lienzo(512, 140, g => { g.fillStyle = 'rgba(20,14,8,.82)'; g.beginPath(); g.roundRect(4, 8, 504, 124, 22); g.fill(); g.fillStyle = col; g.fillRect(24, 30, 16, 80); g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 46px Figtree,sans-serif'; g.fillText(txt, 62, 54, 430); g.font = '500 32px Figtree,sans-serif'; g.fillStyle = '#ffd9a0'; g.fillText(sub, 62, 101, 430); });
  CAPAS.forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.75, .752), new THREE.MeshBasicMaterial({ map: letrero(c.n, NOTA_CAPA[i], COLCAPA[i]), transparent: true, depthWrite: false, toneMapped: false })); m.position.set(PX0 - 1.6, -(i + .5) * LH, ZF + .12); escena.add(m); });

  // ═══════════ Huesos ═══════════
  const huesoM = roto => { const m = detallar(std({ color: 0xeadbb5, roughness: .55, emissive: 0x2a1c08, emissiveIntensity: .35 }), { escala: 5, relieve: .03, color2: 0xab8652, contraste: 1.5, extra: roto ? 'float gr=abs(fbm(vObj*4.3+3.)-.5);diffuseColor.rgb*=mix(.12,1.,smoothstep(.006,.028,gr));diffuseColor.rgb*=vec3(1.,.88,.8);' : 'diffuseColor.rgb*=.85+.3*fbm(vObj*22.);' }); return m; };
  const sano = huesoM(false), quebrado = huesoM(true);
  const sdf = (f, a, b, paso = .034) => mallaSDF(f, a, b, paso);
  const craneoG = sdf((x, y, z) => {
    const s = Math.abs(z); let d = elip(x, y, z, .05, .14, 0, .43, .48, .35); d = smin(d, elip(x, y, z, -.26, -.1, 0, .3, .33, .27), .18);
    d = smin(d, caps(x, y, s, [-.28, -.24, .17], [-.52, -.52, .21], .15, .105), .1);
    d = smin(d, caps(x, y, s, [-.28, .02, .3], [.2, -.12, .34], .055), .06); // arco del pómulo
    d = smin(d, elip(x, y, s, .3, -.16, .19, .13, .17, .09), .08);
    d = smin(d, caps(x, y, s, [-.4, .16, .24], [-.1, .21, .31], .05), .03); d = smax(d, -(Math.hypot(x + .24, y - .04, s - .36) - .15), .025); d = smax(d, -elip(x, y, z, -.44, .17, 0, .12, .09, .14), .04);
    return smax(d, -(Math.hypot(x + .56, y + .57, s - .215) - .07), .02);
  }, [-.7, -.72, -.45], [.55, .68, .45], .03);
  const mandG = sdf((x, y, z) => { const s = Math.abs(z); let d = caps(x, y, s, [.3, .34, .25], [.2, 0, .24], .065, .11); d = smin(d, caps(x, y, s, [.2, 0, .24], [-.14, -.07, .14], .11, .08), .05); d = smin(d, caps(x, y, s, [-.14, -.07, .14], [-.46, -.2, .03], .08, .05), .04); d = smin(d, Math.hypot(x - .3, y - .37, s - .25) - .07, .03); for (const t of [-.02, .11]) d = smin(d, elip(x, y, s, t, .1, .22, .065, .06, .055), .015); return d; }, [-.56, -.3, -.36], [.44, .48, .36], .022);
  const colmillo = s => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [-.32, -.36, s * .06], [-.74, -.57, s * .15], [-1.18, -.48, s * .17], [-1.46, -.2, s * .09]].map(p => V(...p))), N = 56, L = 14, F = c.computeFrenetFrames(N), pos = [], ix = [], q = V();
    for (let i = 0; i <= N; i++) { const u = i / N; c.getPointAt(u, q); const r = mez(.105, .012, u ** 1.4); for (let j = 0; j <= L; j++) { const a = j / L * Math.PI * 2, k = r * (1 + .12 * Math.sin(a * 2 + u * 17 * s)); pos.push(q.x + (F.normals[i].x * Math.cos(a) + F.binormals[i].x * Math.sin(a)) * k, q.y + (F.normals[i].y * Math.cos(a) + F.binormals[i].y * Math.sin(a)) * k, q.z + (F.normals[i].z * Math.cos(a) + F.binormals[i].z * Math.sin(a)) * k); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < L; j++) { const a = i * (L + 1) + j, b = a + L + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const conNormal = g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; };
  const vertebraG = sdf((x, y, z) => { let d = elip(x, y, z, 0, 0, 0, .062, .09, .095); d = smin(d, caps(x, y, z, [0, .07, 0], [.07, .27, 0], .04, .022), .04); d = smin(d, caps(x, y, Math.abs(z), [0, .04, .06], [.01, .05, .17], .032, .02), .03); return d; }, [-.1, -.12, -.21], [.12, .32, .21], .023);
  const espina = new THREE.CatmullRomCurve3([[-1.38, 2.32], [-1, 2.52], [-.5, 2.6], [.15, 2.45], [.75, 2.38], [1.2, 2.34], [1.65, 2.05], [1.95, 1.55], [2.08, 1.05]].map(([x, y]) => V(x, y, 0)));
  const alturaEspina = x => { let y = 2.4; for (let i = 0; i <= 80; i++) { const p = espina.getPoint(i / 80); if (p.x >= x) { y = p.y; break; } } return y; };
  const centrar = (geo, c) => geo.translate(-c[0], -c[1], -c[2]);
  const columnaG = (() => { const l = [], n = 30; for (let i = 0; i < n; i++) { const u = (i + .3) / n, p = espina.getPointAt(u), t = espina.getTangentAt(u), s = u < .68 ? mez(.85, 1.05, Math.sin(u * 4.6)) : mez(.85, .35, (u - .68) / .32), alto = u < .68 ? 1 + 1.1 * Math.exp(-(((u - .2) / .14) ** 2)) : .45; l.push({ geo: vertebraG, m: matriz(p.x, p.y, p.z, 0, 0, Math.atan2(t.y, t.x), s * 1.45, s * alto, s) }); } l.push({ geo: tubo(espina.getPoints(30).map(q => [q.x, q.y, 0]), .035, 60, 7) }); return centrar(unir(l), [.3, 2.2, 0]); })();
  const costillasG = s => { const l = []; for (let i = 0; i < 11; i++) { const x = -.82 + i * .16, y = alturaEspina(x) - .07, k = .72 + .34 * Math.sin((i + 1.5) / 12 * Math.PI); l.push({ geo: tubo([[x, y, s * .05], [x + .03, y - .14 * k, s * .38 * k], [x + .11, y - .68 * k, s * .6 * k], [x + .2, y - 1.15 * k, s * .5 * k], [x + .24, y - 1.38 * k, s * .32 * k]], .033, 22, 7) }); } return centrar(unir(l), [0, 1.8, 0]); };
  const escapulaG = sdf((x, y, z) => { let d = caps(x, y, z * 2.6, [-.17, -.36, 0], [.02, .16, 0], .11, .2); d = smin(d, caps(x, y, z * 2.6, [.02, .16, 0], [.22, .3, 0], .2, .12), .1); d = d / 1.9; return smin(d, caps(x, y, z, [-.18, -.38, .03], [.08, .26, .05], .05, .025), .03); }, [-.35, -.52, -.16], [.4, .5, .18], .022);
  const pelvisG = sdf((x, y, z) => { const s = Math.abs(z); let d = caps(x, y, s, [-.2, .3, .52], [.02, .02, .38], .085, .075); d = smin(d, caps(x, y, s, [.04, .32, .1], [.02, .02, .38], .075), .06); d = smin(d, elip(x + (y - .2) * .25, y - .2, s - .32, 0, 0, 0, .07, .17, .24), .1);
    d = smin(d, caps(x, y, s, [.02, .02, .38], [.16, -.24, .27], .095, .07), .06); d = smin(d, caps(x, y, s, [.16, -.24, .27], [.3, -.3, 0], .065), .04); d = smin(d, caps(x, y, s, [.3, -.3, 0], [.18, -.02, .06], .045), .04); return smax(d, -(Math.hypot(x - .06, y + .06, s - .47) - .1), .02); }, [-.38, -.46, -.66], [.44, .52, .66], .03);
  const pata = (a, b, c, cen) => { // dos segmentos y dedos
    const f = (x, y, z) => { let d = Math.min(caps(x, y, z, a[0], a[1], a[2], a[2] * .72), Math.hypot(x - a[0][0], y - a[0][1], z) - a[2] * 1.25); d = smin(d, Math.hypot(x - a[1][0], y - a[1][1], z) - a[2] * 1.05, .06); let e = Math.min(caps(x, y, z, b[0], b[1], b[2], b[2] * .75), Math.hypot(x - b[0][0], y - b[0][1], z) - b[2] * 1.2); e = smin(e, Math.hypot(x - b[1][0], y - b[1][1], z) - b[2] * 1.15, .05); d = Math.min(d, e); for (const k of [-1, 0, 1]) d = Math.min(d, caps(x, y, z, [c[0], c[1] + .07, k * .06], [c[0] - .17 + Math.abs(k) * .04, .045, k * .13], .055, .042), Math.hypot(x - c[0] + .17 - Math.abs(k) * .04, y - .05, z - k * .13) - .052); return d; };
    return centrar(sdf(f, [Math.min(a[0][0], b[0][0], b[1][0], c[0]) - .35, -.03, -.25], [Math.max(a[0][0], a[1][0], b[1][0]) + .3, a[0][1] + .25, .25], .024), cen); };
  const delG = pata([[-.76, 1.7, 0], [-1, 1, 0], .115], [[-.98, .93, 0], [-.9, .33, 0], .09], [-.94, .16], [-.9, 1, 0]);
  const traG = pata([[1.12, 1.82, 0], [.93, 1.02, 0], .13], [[.96, .94, 0], [1.13, .35, 0], .092], [1.07, .17], [1.05, 1, 0]);

  // cada hueso: partes con su lugar armado (B), su lugar en el suelo (A) y en la mesa (M)
  const Q0 = new THREE.Quaternion(), ACOSTADO = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
  const enSuelo = (x, y, lejos) => V(x + .25 + (lejos ? .3 : 0), lejos ? .06 : .12, 1.6 - (y - 1.4) - (lejos ? .22 : 0));
  const partes = {};
  const parte = (id, geo, B, { lejos = false, aplasta = 1, A = null, qA = ACOSTADO, escMesa = .3 } = {}) => {
    const m = pon(conNormal(geo), sano); m.visible = false;
    const p = { m, B: V(PLAT[0] + B[0], PLAT[1] + B[1], PLAT[2] + B[2]), A: A ?? enSuelo(B[0], B[1], lejos), qA, aplasta, escMesa };
    const ghost = new THREE.Mesh(m.geometry, fantasmaM); ghost.position.copy(p.B); ghost.renderOrder = 4; escena.add(ghost); p.ghost = ghost;
    (partes[id] ??= []).push(p); return p;
  };
  const fantasmaM = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending });
  parte('craneo', craneoG, [-1.75, 2.38, 0], { escMesa: .45 });
  parte('colmilloI', colmillo(1), [-2.22, 1.92, .2], { escMesa: .34 }); parte('colmilloD', colmillo(-1), [-2.22, 1.92, -.2], { A: enSuelo(-2.16, 1.52, true), escMesa: .34 });
  parte('mandibula', mandG, [-1.72, 1.86, 0], { A: enSuelo(-1.72, 1.5, false), escMesa: .45 });
  parte('columna', columnaG, [.3, 2.2, 0], { escMesa: .2 });
  parte('costillas', costillasG(1), [0, 1.8, 0], { aplasta: .25, escMesa: .22 }); parte('costillas', costillasG(-1), [0, 1.8, 0], { lejos: true, aplasta: .25, escMesa: .22 });
  for (const s of [1, -1]) { parte('escapulas', escapulaG.clone(), [-.76, 1.98, s * .5], { lejos: s < 0 }); parte('delanteras', delG.clone(), [-.9, 1, s * .42], { lejos: s < 0 }); parte('traseras', traG.clone(), [1.05, 1, s * .4], { lejos: s < 0 }); }
  parte('pelvis', pelvisG, [1.16, 2.02, 0], { escMesa: .38 });
  // plataforma de montaje y varillas de soporte
  pon(new THREE.BoxGeometry(6.4, .2, 1.9), madera, PLAT[0] - .6, .1, PLAT[2]); pon(new THREE.BoxGeometry(6.6, .1, 2.1), std({ color: 0x3a2616, roughness: .6 }), PLAT[0] - .6, .02, PLAT[2]);
  const varillas = new THREE.Group(); const hierro = std({ color: 0x24252a, metalness: .8, roughness: .35 });
  for (const [x, y] of [[-.75, 2.5], [1.15, 2.28]]) pon(new THREE.CylinderGeometry(.028, .028, y, 8), hierro, PLAT[0] + x, PLAT[1] + y / 2 - .06, PLAT[2], varillas);
  pon(new THREE.CylinderGeometry(.022, .022, 2.2, 8), hierro, PLAT[0] - 1.75, PLAT[1] + 1.1, PLAT[2], varillas); varillas.visible = false; escena.add(varillas);
  const placa = pon(new THREE.PlaneGeometry(1.9, .48), new THREE.MeshBasicMaterial({ map: letrero('Gonfoterio', 'pariente de los elefantes', '#ffb060'), transparent: true, toneMapped: false }), PLAT[0] + 1.5, .38, PLAT[2] + 1.07); placa.castShadow = false; placa.visible = false;

  // ═══════════ Otros fósiles ═══════════
  const otroG = {
    garra: (() => { const g = sdf((x, y, z) => { const a = lim(Math.atan2(y + .05, x), .2, 2.5), d = Math.hypot(Math.hypot(x, y + .05) - .24, z * 1.9) - mez(.085, .008, (2.5 - a) / 2.3); const ext = Math.atan2(y + .05, x) < .2 ? Math.hypot(x - .235, y + .002, z) - .01 : d; return smin(ext, Math.hypot(x + .21, y - .08, z) - .1, .07); }, [-.36, -.1, -.13], [.34, .36, .13], .018); return g; })(),
    ostra: sdf((x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); const h = .09 * Math.max(0, 1 - (r / .27) ** 2) + .012 * Math.sin(a * 13) * suave(.05, .2, r) + .006 * Math.sin(r * 90); return Math.max(Math.abs(y - h) - .022, r - .26 - .03 * Math.sin(a * 2)); }, [-.32, -.06, -.32], [.32, .18, .32], .014),
    megalodon: (() => { const s = new THREE.Shape(); const borde = []; for (let i = 0; i <= 14; i++) { const u = i / 14; borde.push([mez(-.24, 0, u) - (i % 2 ? .012 : 0), mez(.02, .42, u)]); } s.moveTo(-.25, -.13); s.lineTo(-.24, .02); for (const p of borde) s.lineTo(...p); for (let i = 13; i >= 0; i--) s.lineTo(-borde[i][0], borde[i][1]); s.lineTo(.25, -.13); s.lineTo(.13, -.16); s.lineTo(0, -.07); s.lineTo(-.13, -.16); const g = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelSize: .016, bevelThickness: .025, bevelSegments: 2 }); g.translate(0, -.1, -.02); const p = g.attributes.position, col = new Float32Array(p.count * 3), c = C(0); for (let i = 0; i < p.count; i++) { c.set(p.getY(i) < -.1 ? 0x8a7252 : 0x2d3138); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })(),
    caracol: (() => { const pts = []; for (let i = 0; i <= 150; i++) { const u = i / 150, a = u * Math.PI * 14, r = .11 * (1 - u) + .004; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, u * .62 - .3)); } const c = new THREE.CatmullRomCurve3(pts), l = []; for (let i = 0; i < 150; i++) { const u = i / 150, p = c.getPoint(u); l.push({ geo: new THREE.SphereGeometry(.066 * (1 - u) + .01, 8, 6), m: matriz(p.x, p.y, p.z), color: i % 5 < 2 ? 0xc9a678 : 0xefe0c0 }); } return unir(l); })(),
    caballo: sdf((x, y, z) => { const q = Math.max(Math.abs(x) - .075, Math.abs(y) - .17, Math.abs(z) - .075) - .035; let d = q + .012 * Math.sin(x * 55) * Math.sin(z * 55); d = smax(d, -(Math.hypot(x, z) - .04 + (.18 - y) * .6), .02); for (const s of [-1, 1]) d = smin(d, caps(x, y, z, [s * .055, -.16, 0], [s * .09, -.32, 0], .045, .012), .04); return d; }, [-.2, -.36, -.15], [.2, .24, .15], .014),
    cocodrilo: sdf((x, y, z) => { const u = lim((y + .2) / .45, 0, 1); let d = caps(x - .09 * u * u, y, z, [0, -.18, 0], [0, .22, 0], .085, .008) + .007 * Math.sin(Math.atan2(z, x - .09 * u * u) * 14); return d; }, [-.13, -.3, -.13], [.2, .26, .13], .012)
  };
  const esmalte = std({ vertexColors: true, roughness: .25, metalness: .15 }), concha = detallar(std({ color: 0xe6d3b0, roughness: .5 }), { escala: 9, color2: 0x9a7a58, contraste: 1.6 }), diente = detallar(std({ color: 0xd8c08a, roughness: .3 }), { escala: 8, color2: 0x6a4a28, contraste: 1.8 }), una = detallar(std({ color: 0x8a6a48, roughness: .4 }), { escala: 8, color2: 0x3a2a1c, contraste: 1.6 });
  const LUGAR = { garra: [2.75, .3], ostra: [-2.7, 2.4], megalodon: [1.6, 2.5], caracol: [-1.8, .7], caballo: [-.4, 2.4], cocodrilo: [1.3, .6] };
  const otros = OTROS.map((f, i) => {
    const m = pon(conNormal(otroG[f.id]), f.id === 'megalodon' ? esmalte : f.id === 'caracol' ? std({ vertexColors: true, roughness: .45 }) : f.id === 'ostra' ? concha : f.id === 'garra' ? una : diente); m.visible = false;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(f.id === 'ostra' || f.id === 'caracol' ? 0 : -1.35, R() * 2 - 1, R() - .5, 'YXZ'));
    return { f, m, capa: Math.floor(f.umbral), A: V(LUGAR[f.id][0], .12, LUGAR[f.id][1]), q, M: V(-9.05 + i * .52, 1.06, 2.25) };
  });

  // ═══════════ Campamento ═══════════
  { // mesa de hallazgos
    pon(new THREE.BoxGeometry(3.8, .1, 1.9), madera, -7.7, .88, 1.45);
    for (const x of [-9.4, -6]) for (const z of [.65, 2.25]) pon(new THREE.BoxGeometry(.11, .86, .11), madera, x, .43, z);
    pon(new THREE.BoxGeometry(3.7, .012, 1.82), detallar(std({ color: 0x3f5a52, roughness: .95 }), { escala: 14, relieve: .01, color2: 0x324a44, contraste: 1.5 }), -7.7, .937, 1.45);
  }
  const amonite = new THREE.Group(); amonite.position.set(-6.35, 1.08, 2.02); amonite.rotation.set(-.85, .35, 0); escena.add(amonite);
  { const l = [], n = 230; for (let i = 0; i < n; i++) { const u = i / n, a = u * Math.PI * 5.6, r = .035 * Math.exp(.125 * a), s = r * .36, costilla = 1 + .16 * Math.max(0, Math.sin(a * 17)); l.push({ geo: new THREE.SphereGeometry(s * costilla, 9, 7), m: matriz(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a, 1, .62, .8), color: C(0xb78a52).lerp(C(0x6a4628), (Math.sin(a * 17) + 1) / 2) }); } pon(unir(l), std({ vertexColors: true, roughness: .35, metalness: .2 }), -.05, 0, 0, amonite); amonite.scale.setScalar(.9); }
  const rotAm = pon(new THREE.PlaneGeometry(1.15, .31), new THREE.MeshBasicMaterial({ map: letrero('Amonite', 'de colección, no es de aquí', '#c9a06a'), transparent: true, toneMapped: false }), -6.4, .72, 2.43); rotAm.castShadow = false;
  { // toldo, carpa, cajones y baldes
    const lona = detallar(std({ color: 0xd9c9a0, roughness: .9, side: THREE.DoubleSide }), { escala: 5, relieve: .03, color2: 0xbfae84 });
    const g = new THREE.BufferGeometry(), A = [-1.5, 0, 1.3], B = [1.5, 0, 1.3], Cc = [1.5, 0, -1.3], Dd = [-1.5, 0, -1.3], E = [-1.5, 1.7, 0], F = [1.5, 1.7, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute([A, B, F, A, F, E, Dd, E, F, Dd, F, Cc, Dd, A, E, B, Cc, F].flat(), 3)); g.computeVertexNormals(); const GIRO = 1.9, t = pon(g, lona, -8.4, 0, -3.8); t.rotation.y = GIRO;
    const p = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1.2)]); const boca = pon(new THREE.ShapeGeometry(p), std({ color: 0x2a2014, roughness: 1 }), -8.4 - Math.cos(GIRO) * 1.51, .01, -3.8 + Math.sin(GIRO) * 1.51); boca.rotation.y = GIRO - Math.PI / 2;
    for (const [x, z, s, r] of [[5.6, -.4, .8, .3], [6.5, .2, .62, -.2], [5.9, -.3, .5, .8]]) { const c = pon(new THREE.BoxGeometry(s, s * .7, s), madera, x, s === .5 ? .8 : s * .35, z); c.rotation.y = r; }
    const balde = new THREE.CylinderGeometry(.24, .18, .42, 20, 1, true), bm = std({ color: 0x2f6f9a, metalness: .5, roughness: .4, side: THREE.DoubleSide });
    for (const [x, z] of [[4.4, -.3], [4.9, 3.2]]) { pon(balde, bm, x, .21, z); pon(new THREE.CircleGeometry(.21, 16).rotateX(-Math.PI / 2), std({ color: 0x6d4526, roughness: 1 }), x, .33, z); }
    // criba para la tierra
    const criba = new THREE.Group(); criba.position.set(6.6, 0, 2.2); criba.rotation.y = -.5; escena.add(criba);
    for (const [x, z, a, b] of [[0, .45, 1.2, .08], [0, -.45, 1.2, .08], [.56, 0, .08, .9], [-.56, 0, .08, .9]]) pon(new THREE.BoxGeometry(a, .16, b), madera, x, .7, z, criba);
    for (let i = -5; i <= 5; i++) pon(new THREE.BoxGeometry(.012, .012, .86), hierro, i * .1, .65, 0, criba); for (const x of [-.5, .5]) for (const z of [-.4, .4]) pon(new THREE.CylinderGeometry(.03, .03, .66, 6), madera, x, .33, z, criba);
    // sombrilla
    pon(new THREE.CylinderGeometry(.045, .045, 2.9, 8), hierro, 7.3, 1.45, -1.9);
    const som = new THREE.ConeGeometry(1.9, .6, 12, 1, true); const cols = new Float32Array(som.attributes.position.count * 3), ng = som.toNonIndexed(), nc = new Float32Array(ng.attributes.position.count * 3), c = C(0); for (let i = 0; i < ng.attributes.position.count; i++) { c.set(Math.floor(i / 6) % 2 ? 0xf2ead8 : 0xd0603a); nc.set([c.r, c.g, c.b], i * 3); } ng.setAttribute('color', new THREE.BufferAttribute(nc, 3)); pon(ng, std({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), 7.3, 2.95, -1.9);
  }
  // ——— lomas, árboles y palmas al fondo ———
  {
    const g = new THREE.PlaneGeometry(150, 80, 150, 80).rotateX(-Math.PI / 2).translate(0, 0, -20), p = g.attributes.position;
    const alt = (x, z) => { const fuera = Math.max(suave(0, 6, Math.abs(x + .5) - 11), suave(0, 5, Z0 - z)); return FONDO - .4 + fuera * (3.2 + fbm(x * .07, z * .07, 1, 4) * 7 + Math.max(0, -z - 14) * .14); };
    for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = pon(g, detallar(std({ color: 0x566b2c, roughness: 1 }), { escala: .35, color2: 0x8f8440, contraste: 2, extra: 'diffuseColor.rgb*=.75+.5*fbm(vObj*2.);' })); m.castShadow = false;
    const copa = new THREE.IcosahedronGeometry(1, 2); { const q = copa.attributes.position, nq = copa.attributes.normal; for (let i = 0; i < q.count; i++) { const v = V().fromBufferAttribute(q, i); nq.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(1 + .55 * ruido(v.x * 2.2, v.y * 2.2, v.z * 2.2)); q.setXYZ(i, v.x, v.y, v.z); } }
    const arb = instancias(copa, detallar(std({ color: 0xffffff, roughness: .95 }), { escala: 5, relieve: .35, extra: 'diffuseColor.rgb*=.45+1.1*fbm(vObj*7.);' }), 380, () => { let x, z; do { x = (R() - .5) * 80; z = 4 - R() * 45; } while (Math.abs(x + .5) < 13 && z > Z0 - 3); const s = .55 + R() * 1.05; return matriz(x, alt(x, z) + s * .65, z, 0, R() * 6, 0, s, s * (.8 + R() * .7), s); }, { sombra: false, recibe: false }); colorear(arb, (i, c) => c.set([0x355a22, 0x4a6e28, 0x2b4a22, 0x66802f][Math.floor(R() * 4)])); escena.add(arb);
    // palmas cercanas
    const hojaP = (() => { const pos = [], ix = []; for (let j = 0; j <= 16; j++) { const t = j / 16, an = .28 * Math.sin(Math.PI * Math.min(t * .95 + .05, 1)) * (j % 2 ? .6 : 1); for (const s of [-1, 0, 1]) pos.push(s * an, -t * t * 1.1 + Math.abs(s) * -.06 + t * .5, t * 2.1); if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setIndex(ix); h.computeVertexNormals(); return h; })();
    const verde = std({ color: 0x4d7a2a, roughness: .7, side: THREE.DoubleSide }), tronco = std({ color: 0x7a6448, roughness: .95 });
    for (const [x, z, h, i] of [[-13.5, -6, 5.5, .6], [12.5, -8, 6.4, -.5], [9.5, -11, 4.6, -.3], [-10, -12, 4.8, .4]]) { pon(tubo([[x, -2, z], [x + i * .3, h * .5, z], [x + i, h, z]], .17, 20, 8), tronco); for (let k = 0; k < 9; k++) { const l = pon(hojaP, verde, x + i, h, z); l.rotation.set(-.15 + (k % 3) * .22, k * .72 + x, 0, 'YXZ'); } }
  }

  // ═══════════ Paleontóloga ═══════════
  const paleo = new THREE.Group(); escena.add(paleo);
  {
    const camisa = (x, y, z) => { let d = caps(x, y, z, [.08, .55, 0], [-.12, .98, 0], .17, .19); const s = Math.abs(z); return smin(d, caps(x, y, s, [-.1, .95, .17], [-.1, .93, .21], .1), .06); };
    const chaleco = (x, y, z) => caps(x, y, z, [.04, .62, 0], [-.09, .9, 0], .195, .2);
    const pantalon = (x, y, z) => { const s = Math.abs(z); let d = caps(x, y, s, [.14, .5, .11], [-.22, .13, .17], .14, .105); d = Math.min(d, caps(x, y, s, [-.22, .13, .17], [.24, .11, .17], .1, .08)); return smin(d, elip(x, y, z, .12, .5, 0, .18, .14, .2), .08); };
    const bota = (x, y, z) => elip(x, y, Math.abs(z), .31, .11, .17, .13, .1, .09);
    const piel = (x, y, z) => smin(elip(x, y, z, -.18, 1.24, 0, .13, .15, .13), caps(x, y, z, [-.13, 1.04, 0], [-.17, 1.17, 0], .06), .04);
    const pelo = (x, y, z) => smin(elip(x, y, z, -.14, 1.26, 0, .15, .15, .15), caps(x, y, z, [-.03, 1.26, 0], [.05, .98, 0], .09, .05), .08) + Math.max(0, -(x + .22)) * .9;
    const pz = [[camisa, 0x2f8f8a], [chaleco, 0xc98a3a], [pantalon, 0x6a5a3a], [bota, 0x4a3020], [piel, 0xb57a55], [pelo, 0x1d130d]], cols = pz.map(p => C(p[1]));
    const g = mallaSDF((x, y, z) => Math.min(...pz.map(p => p[0](x, y, z))), [-.5, -.02, -.4], [.55, 1.48, .4], .022, (x, y, z) => { let b = 9, k = 0; pz.forEach((p, i) => { const d = p[0](x, y, z); if (d < b) { b = d; k = i; } }); return cols[k]; });
    pon(g, std({ vertexColors: true, roughness: .8 }), 0, 0, 0, paleo);
    const sombrero = new THREE.LatheGeometry([[0, .16], [.09, .155], [.14, .1], [.15, .005], [.3, -.015], [.31, 0], [.16, .025]].map(p => new THREE.Vector2(...p)), 28); const sm = pon(sombrero, std({ color: 0xd8b878, roughness: .85, side: THREE.DoubleSide }), -.19, 1.36, 0, paleo); sm.rotation.z = .18;
    pon(new THREE.TorusGeometry(.148, .018, 6, 28).rotateX(Math.PI / 2), std({ color: 0x7a3020 }), -.19, 1.375, 0, paleo).rotation.z = .18;
    for (const s of [-1, 1]) pon(new THREE.SphereGeometry(.017, 8, 6), std({ color: 0x140c08, roughness: .2 }), -.3, 1.25, s * .05, paleo);
  }
  const brazos = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(-.1, .93, s * .22); paleo.add(g);
    pon(tubo([[0, 0, 0], [-.14, -.27, s * .03], [-.38, -.34, -s * .03]], .058, 12, 10), std({ color: 0x2f8f8a, roughness: .8 }), 0, 0, 0, g); pon(new THREE.SphereGeometry(.06, 12, 8), std({ color: 0xb57a55, roughness: .7 }), -.4, -.345, -s * .035, g); return g; });
  const brochita = new THREE.Group(); brochita.position.set(-.43, -.36, .03); brazos[0].add(brochita);
  pon(new THREE.CylinderGeometry(.022, .018, .22, 8), madera, 0, 0, 0, brochita).rotation.z = -1; pon(new THREE.ConeGeometry(.065, .14, 10).rotateZ(-1 + Math.PI), std({ color: 0xe8c890, roughness: .9 }), -.15, -.095, 0, brochita);
  paleo.scale.setScalar(1.15);

  // herramienta grande que actúa donde se excava
  const util = { pala: new THREE.Group(), brocha: new THREE.Group() };
  {
    const acero = std({ color: 0xaab0b8, metalness: .85, roughness: .32 }), pa = util.pala;
    const hoja = new THREE.SphereGeometry(.34, 20, 12, 0, Math.PI, .6, 1.9); const h = pon(hoja, std({ color: 0x8d949c, metalness: .8, roughness: .35, side: THREE.DoubleSide }), 0, .28, -.22, pa); h.scale.set(1, 1.2, .55);
    pon(new THREE.CylinderGeometry(.045, .045, 1.25, 10), madera, 0, 1.1, -.06, pa); pon(new THREE.TorusGeometry(.13, .03, 8, 20), madera, 0, 1.85, -.06, pa); pon(new THREE.CylinderGeometry(.07, .055, .2, 10), acero, 0, .54, -.06, pa);
    const br = util.brocha; pon(new THREE.CylinderGeometry(.06, .045, .6, 10), std({ color: 0xc94a30, roughness: .35 }), 0, .72, 0, br); pon(new THREE.BoxGeometry(.4, .13, .13), acero, 0, .37, 0, br);
    const pelos = instancias(new THREE.ConeGeometry(.012, .3, 4).rotateX(Math.PI).translate(0, -.15, 0), std({ color: 0xe8cf98, roughness: .8 }), 90, i => matriz(-.18 + (i % 30) * .0124, .32, -.04 + Math.floor(i / 30) * .04, (R() - .5) * .25, 0, (R() - .5) * .25)); br.add(pelos);
    for (const g of Object.values(util)) { g.visible = false; g.scale.setScalar(.95); escena.add(g); }
  }
  // terrones y polvo
  const NP = 320, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3).fill(-99), pv = Array.from({ length: NP }, () => V()); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.PointsMaterial({ size: .15, map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0 }), polvareda = new THREE.Points(pg, pm); polvareda.frustumCulled = false; escena.add(polvareda);
  const destello = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)), new THREE.PointsMaterial({ size: .3, map: texturaPunto(), color: 0xffd880, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); destello.frustumCulled = false; escena.add(destello);
  const mot = polvo(260, [18, 6, 10], 0xffe8b8, .03, .45); escena.add(mot);

  // ═══════════ Estado ═══════════
  const E = inicial(), val = { herramienta: 'pala', profundidad: 0, capa: 'holoceno' };
  let yPiso = 0, golpe = 9, vidaP = 0, vidaD = 0, tArmado = -1, ahora = 0, dicho = {}, ultimo = null, arrastre = null;
  const camaras = {
    inicio: { pos: [1.2, 7.6, 17], mira: [-1.2, -.6, -.2], fov: 40, ampMax: 2 },
    sitio: { pos: [8.5, 8.6, 12.5], mira: [-.8, -1, .3], fov: 40, ampMax: 1.9 },
    capas: { pos: [-2.4, .9, 14.5], mira: [-3.3, -1.8, 2], fov: 37, ampMax: 1.5 },
    esqueleto: { pos: [-1.4, 2.9, 3.9], mira: [PLAT[0] - .6, 1.6, PLAT[2]], fov: 38 },
    mesa: { pos: [-6.4, 4, 7.3], mira: [-7.5, .95, 1.6], fov: 36 }
  };
  const decir = (id, txt, s = 6) => { if (dicho[id]) return; dicho[id] = 1; avisar(txt, s); };

  // destino de cada pieza según el estado del modelo
  function destinos() {
    const rotos = new Set(E.rotos), p = E.profundidad; let orden = 0;
    HUESOS.forEach((h, i) => {
      const hay = E.hallados.includes(h.id), d = E.armado ? 'armado' : !hay ? 'oculto' : p <= 2 + 1e-9 && p >= h.umbral - 1e-9 ? 'suelo' : 'mesa';
      partes[h.id].forEach((q, j) => {
        q.m.material = rotos.has(h.id) ? quebrado : sano; q.ghost.visible = !E.armado && !hay; q.mesa = V(-9.15 + (i % 5) * .64, 1.03 + (j ? .04 : 0), .82 + Math.floor(i / 5) * .6 + j * .1);
        if (q.d !== d) { q.antes = q.d ?? 'oculto'; q.d = d; q.t = -(orden++) * (d === 'armado' ? .16 : .06); q.de = q.m.position.clone(); q.dq = q.m.quaternion.clone(); q.ds = q.m.scale.clone(); }
      });
    });
    for (const o of otros) { const hay = E.hallados.includes(o.f.id), d = !hay ? 'oculto' : p >= o.f.umbral - 1e-9 && p <= o.capa + 1 + 1e-9 ? 'suelo' : 'mesa'; if (o.d !== d) { o.antes = o.d ?? 'oculto'; o.d = d; o.t = 0; o.de = o.m.position.clone(); o.dq = o.m.quaternion.clone(); } }
    varillas.visible = placa.visible = E.armado;
  }
  const meta = V(), mq = new THREE.Quaternion(), ms = V(), Qm = new THREE.Quaternion();
  function mover(q, dt) { // hueso
    if (q.d === 'oculto') { q.m.visible = false; return; }
    if (q.d === 'suelo') { meta.set(q.A.x, yPiso + q.A.y, q.A.z); mq.copy(q.qA); ms.set(1, 1, q.aplasta); }
    else if (q.d === 'mesa') { meta.copy(q.mesa); mq.copy(q.qA); ms.setScalar(q.escMesa); ms.z *= q.aplasta; }
    else { meta.copy(q.B); mq.copy(Q0); ms.setScalar(1); }
    const antes = q.t; q.t += dt;
    if (q.t < 0) { if (q.antes === 'oculto') q.m.visible = false; return; }
    const deOculto = q.antes === 'oculto' && q.d !== 'armado';
    if (antes <= 0 || !q.m.visible) { q.de = deOculto ? V(q.A.x, yPiso - .35, q.A.z) : q.m.visible ? q.m.position.clone() : V(q.A.x, yPiso + q.A.y, q.A.z); q.dq = q.m.visible ? q.m.quaternion.clone() : q.qA.clone(); q.ds = q.m.visible ? q.m.scale.clone() : V(1, 1, q.aplasta); }
    q.m.visible = true;
    const dur = q.d === 'armado' ? 1.5 : .8, u = suave(0, dur, q.t);
    q.m.position.lerpVectors(q.de, meta, u); q.m.quaternion.slerpQuaternions(q.dq, mq, u); q.m.scale.lerpVectors(q.ds, ms, u);
    if (!deOculto || q.d === 'mesa') q.m.position.y += Math.sin(u * Math.PI) * (q.d === 'armado' ? 1.4 : .9);
  }

  function chispas(puntos) { const a = destello.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const c = puntos[i % puntos.length]; a.setXYZ(i, c.x + (Math.random() - .5) * .8, c.y + Math.random() * .6, c.z + (Math.random() - .5) * .8); } a.needsUpdate = true; vidaD = 1.4; }
  function polvazo(x, z, fuerte) {
    pm.color.set(COLCAPA[indiceCapa(Math.max(0, E.profundidad - .01))]).multiplyScalar(1.25); pm.size = fuerte ? .19 : .11; vidaP = 1.2;
    const y = -E.profundidad * LH; for (let i = 0; i < NP; i++) { const ancho = fuerte ? 1 : .35, px = fuerte ? mez(PX0 + .3, PX1 - .3, Math.random()) : x + (Math.random() - .5) * 1.4, pz = fuerte ? mez(PZ0 + .3, ZF - .3, Math.random()) : z + (Math.random() - .5) * .9; pp.set([px, y + .1, pz], i * 3); pv[i].set((Math.random() - .5) * 1.4 * ancho, Math.random() * (fuerte ? 2.4 : 1), (Math.random() - .5) * 1.4 * ancho); }
    pg.attributes.position.needsUpdate = true;
  }
  /** Todo cambio de profundidad pasa por aquí: sonido, herramienta, mensajes. */
  function despues(antes, r, x, z) {
    val.profundidad = E.profundidad; destinos();
    if (E.profundidad === antes) return;
    const baja = E.profundidad > antes, fuerte = E.herramienta === 'pala';
    if (!baja) { audio.efecto('toque'); return; }
    if (x === undefined) { const f = r.nuevos.map(id => partes[id]?.[0].A ?? otros.find(o => o.f.id === id)?.A).find(Boolean); x = f ? f.x : mez(-2.5, 2, Math.random()); z = f ? f.z + .15 : mez(.4, 2.8, Math.random()); }
    golpe = 0; ultimo = [x, z]; polvazo(x, z, fuerte); audio.efecto(fuerte ? 'rebote' : 'toque', 1); audio.efecto('burbuja', .3);
    if (r.nuevos.length) chispas(r.nuevos.map(id => { const p = partes[id]?.[0].A ?? otros.find(o => o.f.id === id).A; return V(p.x, -E.profundidad * LH + .2, p.z); }));
    const otro = r.nuevos.map(id => OTROS.find(o => o.id === id)).find(Boolean), n = huesos(E);
    if (r.rotos) { audio.efecto('error'); avisar(`¡Crac! La pala rompió ${r.rotos} ${r.rotos === 1 ? 'hallazgo' : 'hallazgos'}. Con fósiles se trabaja con la brocha. Puedes volver a empezar.`, 7); }
    else if (r.nuevos.length && n === 10 && r.nuevos.some(id => partes[id])) { audio.efecto('logro'); avisar('¡Ya tienes los 10 huesos! Pulsa «Armar esqueleto».', 7); }
    else if (otro) { audio.efecto('logro'); avisar(`Hallaste: ${otro.n}. ${otro.nota}`, 6); }
    else if (r.nuevos.length) { audio.efecto('enlace'); const nombres = r.nuevos.map(id => HUESOS.find(h => h.id === id).n).join(', '); avisar(`¡Hueso! ${nombres[0].toUpperCase() + nombres.slice(1)} (${n} de 10).`, 4); }
    else if (indiceCapa(E.profundidad) !== indiceCapa(antes)) { const c = CAPAS[indiceCapa(E.profundidad)]; avisar(`Llegaste al ${c.n}: ${c.que}. Lo que está más abajo es más antiguo.`, 6); }
    if (E.profundidad >= 1 && E.profundidad < 1.2 && !r.rotos) decir('ojo', '¡Alto! Justo debajo está la capa con huesos. Cambia a la brocha para no romperlos.', 7);
  }
  function cavar(x, z) {
    const antes = E.profundidad, r = excavar(E);
    if (r.fondo) { avisar('Llegaste al fondo de este sondeo: rocas de unos 21 millones de años.'); audio.efecto('error'); return; }
    despues(antes, r, x, z);
  }

  const rayoPiso = ray => ray.intersectObject(piso)[0];
  const centro = p => () => p;
  destinos();
  return {
    ambiente: 'volcan', valores: val, camaras,
    puntos: [
      { id: 'estrato', n: 'Estratos', p: [PX0 - .35, -2.1, ZF + .15], cam: 'capas' },
      { id: 'hueso', n: 'Hueso', p: () => E.armado ? [PLAT[0] - .7, 3.1, PLAT[2]] : E.profundidad > 1 && E.profundidad <= 2 ? [partes.craneo[0].A.x, yPiso + .5, partes.craneo[0].A.z] : [PLAT[0] - 1.7, 2.9, PLAT[2]], cam: 'esqueleto' },
      { id: 'amonite', n: 'Amonite', p: [-6.35, 1.5, 2.02], cam: 'mesa' },
      { id: 'paleontologa', n: 'Paleontóloga', p: () => [paleo.position.x - .2, paleo.position.y + 1.85, paleo.position.z], cam: 'sitio' }
    ],
    get controles() {
      return [{ id: 'excavar', t: 'b', n: E.herramienta === 'pala' ? 'Excavar con la pala' : 'Cepillar con la brocha', pri: 1 }, { id: 'herramienta', t: 'o', n: 'Herramienta', op: [['pala', 'Pala'], ['brocha', 'Brocha']] },
        { id: 'profundidad', t: 'r', n: 'Profundidad excavada', min: 0, max: TOTAL, paso: .25, d: 2, u: 'capas' }, { id: 'armar', t: 'b', n: 'Armar esqueleto' },
        { id: 'capa', t: 'o', n: 'Observar una capa', op: CAPAS.map(c => [c.id, c.n]) }, { id: 'reiniciar', t: 'b', n: 'Volver a empezar', chico: 1 }];
    },
    poner(k, v) {
      if (k === 'excavar') { cavar(); return; }
      if (k === 'herramienta') { if (v !== 'pala' && v !== 'brocha') return; E.herramienta = val.herramienta = v; audio.efecto('toque'); avisar(v === 'pala' ? 'Pala: quita una capa entera de un golpe. Rápida, pero rompe lo que encuentra.' : 'Brocha: quita de a poquito y no rompe nada.', 4); return true; }
      if (k === 'profundidad') { const antes = E.profundidad, r = cavarHasta(E, +v); despues(antes, r); return; }
      if (k === 'armar') {
        if (E.armado) { esc.ir(camaras.esqueleto); return; }
        const r = armar(E); if (!r.ok) { audio.efecto('error'); avisar(r.motivo, 5); return; }
        tArmado = 0; destinos(); esc.ir(camaras.esqueleto); audio.efecto('logro'); avisar(`¡Un gonfoterio! Pariente de los elefantes, vivió en el Istmo hace miles de años. No es un dinosaurio: en Panamá no se han hallado, y ellos desaparecieron 66 millones de años atrás.${dano(E) > 0 ? ' Quedó con grietas por la pala.' : ''}`, 10); return true;
      }
      if (k === 'capa') { const i = CAPAS.findIndex(c => c.id === v); if (i < 0) return; val.capa = v; uSel.value = i; audio.efecto('toque'); esc.ir(camaras.capas); avisar(`${CAPAS[i].n} (${NOTA_CAPA[i]}): ${CAPAS[i].que}. Era ${CAPAS[i].ambiente}.`, 6); return true; }
      if (k === 'reiniciar') { Object.assign(E, inicial(), { herramienta: E.herramienta }); val.profundidad = 0; val.capa = 'holoceno'; dicho = {}; tArmado = -1; uSel.value = -1; for (const l of Object.values(partes)) for (const q of l) { q.m.visible = false; q.d = null; } for (const o of otros) { o.m.visible = false; o.d = null; } destinos(); audio.efecto('toque'); esc.ir(camaras.inicio); return true; }
    },
    estado: () => ({ ...val, excavados: E.hallados.length, profundidad: E.profundidad, edad: edad(E.profundidad), dano: dano(E), armado: E.armado, huesos: huesos(E), epoca: epoca(E.profundidad) }),
    lecturas() {
      const c = CAPAS[indiceCapa(E.profundidad)], d = dano(E);
      return [['Capa en el piso', c.n], ['Edad', edadTxt(edad(E.profundidad))], ['Era', c.ambiente], ['Huesos', `${huesos(E)} de 10${E.armado ? ' · armado' : ''}`], ['Otros fósiles', `${E.hallados.length - huesos(E)} de ${OTROS.length}`], ['Daño a los fósiles', d ? `${fmt(d * 100, 0)} %` : 'ninguno']];
    },
    grafica: {
      titulo: 'Columna de estratos: abajo, lo más antiguo', leyenda: [['Tu excavación', '#ffffff'], ['Fósil hallado', '#ffe08a']],
      dibujar(g, w, h) {
        const alto = (h - 8) / TOTAL, x = 8, an = 70; g.textBaseline = 'middle';
        CAPAS.forEach((c, i) => { g.fillStyle = COLCAPA[i]; g.fillRect(x, 4 + i * alto, an, alto - 1); g.fillStyle = '#dfe6f5'; g.font = '11px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText(c.n, x + an + 8, 4 + (i + .5) * alto, w - an - 60); g.textAlign = 'right'; g.fillStyle = '#ffcf8a'; g.fillText(`${c.base < 1 ? fmt(c.base, 3) : fmt(c.base, 1)} Ma`, w - 4, 4 + (i + 1) * alto - 6); });
        for (const f of [...HUESOS, ...OTROS]) if (E.hallados.includes(f.id)) { const j = [...HUESOS, ...OTROS].indexOf(f); g.fillStyle = E.rotos.includes(f.id) ? '#ff6a50' : '#ffe08a'; g.beginPath(); g.arc(x + 8 + (j % 6) * 11, 4 + (f.umbral - .12) * alto, 3, 0, 7); g.fill(); }
        const y = 4 + E.profundidad * alto; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, y); g.lineTo(x + an + 4, y); g.stroke();
      }
    },
    sobre: ray => !!rayoPiso(ray),
    tocar(ray) {
      const h = ray.intersectObjects([piso, amonite, paleo, ...paredes, frente, ...Object.values(partes).flat().map(q => q.m).filter(m => m.visible), ...otros.filter(o => o.m.visible).map(o => o.m)], true)[0]; if (!h) return;
      const o = otros.find(o => o.m === h.object); if (o) { audio.efecto('toque'); avisar(`${o.f.n[0].toUpperCase() + o.f.n.slice(1)}. ${o.f.nota}`, 5); return; }
      if (h.object === piso) { cavar(h.point.x, h.point.z); return; }
      for (let q = h.object; q; q = q.parent) { if (q === amonite) { audio.efecto('toque'); avisar('Los amonites vivieron en la época de los dinosaurios. Este es una pieza de colección de otro lugar: en esta excavación no hay.', 7); return 'amonite'; } if (q === paleo) { audio.efecto('toque'); return 'paleontologa'; } }
      if (Object.values(partes).flat().some(q => q.m === h.object)) { audio.efecto('toque'); return 'hueso'; }
      audio.efecto('toque'); return 'estrato';
    },
    presionar(ray) { const h = E.herramienta === 'brocha' && rayoPiso(ray); if (!h) return false; arrastre = { p: h.point.clone(), s: 0 }; return true; },
    mover(ray) { const h = arrastre && rayoPiso(ray); if (!h) return; arrastre.s += h.point.distanceTo(arrastre.p); arrastre.p.copy(h.point); util.brocha.position.copy(h.point); golpe = Math.min(golpe, .15); ultimo = [h.point.x, h.point.z]; if (arrastre.s > 2.6) { arrastre.s = 0; cavar(h.point.x, h.point.z); golpe = .15; } },
    soltar() { arrastre = null; },
    foco: () => esc.orb.d,
    tick(dt, t) {
      ahora = t; tiempo.value = t; mot.userData.u.t.value = t;
      const y = -E.profundidad * LH; yPiso = mez(yPiso, y, 1 - Math.exp(-dt * 7)); if (Math.abs(yPiso - y) < .004) yPiso = y;
      piso.position.y = yPiso; uPiso.value = -yPiso / LH > 1.01 && -yPiso / LH <= 2.01 ? 1 : indiceCapa(-yPiso / LH); // los huesos descansan sobre su propia arcilla
      frente.scale.y = Math.max(.001, yPiso - FONDO);
      for (const l of Object.values(partes)) for (const q of l) mover(q, dt);
      for (const o of otros) {
        if (o.d === 'oculto') { o.m.visible = false; continue; }
        if (!o.m.visible) { o.de = V(o.A.x, yPiso - .3, o.A.z); o.dq = o.q.clone(); o.m.visible = true; o.t = 0; }
        o.t += dt; const u = suave(0, .8, o.t); if (o.d === 'suelo') meta.set(o.A.x, yPiso + o.A.y, o.A.z); else meta.copy(o.M);
        o.m.position.lerpVectors(o.de, meta, u); o.m.position.y += Math.sin(u * Math.PI) * (o.d === 'mesa' ? .9 : .35); o.m.quaternion.slerpQuaternions(o.dq, o.q, u); o.m.scale.setScalar(o.d === 'mesa' ? 1 : 1.25);
      }
      // la paleontóloga baja con la excavación y cepilla
      golpe += dt; const activa = golpe < .9;
      paleo.position.set(2.85, yPiso, 3.05); paleo.rotation.y = -.5;
      if (yPiso < -2.4) paleo.position.set(2.6, yPiso, 1.9);
      const vaiven = activa ? Math.sin(golpe * 22) * .28 : Math.sin(t * 2.2) * .05;
      brazos[0].rotation.set(vaiven * .5, vaiven, .05); brazos[1].rotation.set(0, Math.sin(t * .8) * .04, .08);
      for (const [k, g] of Object.entries(util)) g.visible = activa && ultimo && k === E.herramienta;
      if (activa && ultimo) {
        const g = util[E.herramienta], [x, z] = ultimo;
        if (E.herramienta === 'pala') { const u = golpe / .9; g.position.set(x, yPiso + .1 + Math.max(0, .35 - u) * 3 + suave(.5, .9, u) * 1.3, z + .3); g.rotation.set(-.5 + suave(.25, .6, u) * .95, .35, 0); }
        else { if (!arrastre) g.position.set(x + Math.sin(golpe * 17) * .38, yPiso + .03, z + Math.sin(golpe * 8.5) * .15); g.rotation.set(-.35, 0, Math.sin(golpe * 17) * .3); }
      }
      if (vidaP > 0) { vidaP -= dt; for (let i = 0; i < NP; i++) { pv[i].y -= 3.2 * dt; pv[i].multiplyScalar(1 - dt * 1.1); pp[i * 3] += pv[i].x * dt; pp[i * 3 + 1] += pv[i].y * dt; pp[i * 3 + 2] += pv[i].z * dt; } pg.attributes.position.needsUpdate = true; pm.opacity = lim(vidaP, 0, .85); }
      polvareda.visible = vidaP > 0;
      vidaD = Math.max(0, vidaD - dt); destello.visible = vidaD > 0; destello.material.opacity = Math.min(.9, vidaD) * (.6 + .4 * Math.sin(t * 14)); destello.material.size = .22 + .1 * Math.sin(t * 9);
      if (tArmado >= 0) { const antes = tArmado; tArmado += dt; if (antes < 3 && tArmado >= 3) { chispas([V(PLAT[0] - 1.8, 2.6, PLAT[2]), V(PLAT[0], 2.6, PLAT[2]), V(PLAT[0] + 1.2, 2.2, PLAT[2])]); audio.efecto('logro'); } }
      fantasmaM.opacity = .1 + .05 * Math.sin(t * 1.8);
    }
  };
}
