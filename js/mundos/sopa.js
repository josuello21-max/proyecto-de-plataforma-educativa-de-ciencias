// Origen de la vida: el aparato de Miller–Urey, una chimenea hidrotermal alcalina y vesículas que crecen y se dividen.
import { azar, ruido, fbm, lim, mez, suave, fmt, lienzo, matriz, unir, mallaSDF, smin, smax, instancias, texturaPunto, detallar, GLSL_RUIDO } from '../motor/util.js';
import { polvo, fondo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import * as M from '../modelos/sopa.js';

const FX = -2.5, FY = 2.15, FR = 1.08;          // matraz con agua («océano»)
const SX = 1.45, SY = 4.95, SR = 1.2;           // esfera de chispas («atmósfera»)
const RV = .82;                                 // radio de una vesícula de área 1
const CALDO = [[0, [150, 205, 235], .2], [.2, [255, 172, 160], .46], [.45, [232, 120, 48], .72], [.7, [150, 52, 16], .86], [1, [96, 34, 10], .92]];
const GASES = { CH4: [0x50555e, [[0, .1, 0], [.09, -.05, 0], [-.09, -.05, 0], [0, -.04, .1]]], NH3: [0x3f6bf0, [[.09, -.06, 0], [-.09, -.06, 0], [0, -.06, .09]]], H2: [0xeef2f6, [[.08, 0, 0]]], H2O: [0xe8382c, [[.085, -.06, 0], [-.085, -.06, 0]]] };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(41), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), Y = V(0, 1, 0);
  const val = { modo: 'miller', chispa: true, calor: .6, dias: 1, grasas: .4 };
  const P = M.protocelulas(); M.ajustar(P, val);
  const std = o => new THREE.MeshPhysicalMaterial(o);
  const pon = (geo, mat, x, y, z, padre, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra && !mat.transparent; m.receiveShadow = true; padre.add(m); return m; };
  const oculto = (r, x, y, z, id, padre) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.id = id; padre.add(m); return m; };
  const brillo = (color, tam, padre, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(tam); padre.add(s); return s; };
  const nube = (n, color, tam, padre, op = .8, mezcla = THREE.AdditiveBlending) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size: tam, map: texturaPunto(), transparent: true, opacity: op, depthWrite: false, blending: mezcla })); p.frustumCulled = false; padre.add(p); return p; };
  const grupo = () => { const g = new THREE.Group(); escena.add(g); return g; };
  const lab = grupo(), mar = grupo(), micro = grupo();

  // ═══════════ Entornos ═══════════
  const AMB = {
    miller: { env: esc.entorno({ arriba: 0x6a7f9c, abajo: 0x2a1a10, luces: [[-12, 6, 6, 5, 9, 0xfff0dc, 12], [12, 5, 2, 3, 9, 0x9fc4ff, 9], [0, 12, 4, 9, 3, 0xffffff, 5], [6, 2, -9, 8, 5, 0xff9a50, 3]], fuerza: .55 }), fondo: C(0x0b0a10), niebla: null, int: .8 },
    fuente: { env: esc.entorno({ arriba: 0x2f7fae, abajo: 0x04101a, luces: [[0, 12, 2, 9, 9, 0xbfe8ff, 5], [-10, 3, 6, 3, 6, 0x4fb8ff, 3]], fuerza: .6 }), fondo: C(0x020c14), niebla: new THREE.FogExp2(0x04202e, .03), int: .55 },
    protocelula: { env: esc.entorno({ arriba: 0x7fb6c9, abajo: 0x2a1330, luces: [[6, 9, 8, 7, 5, 0xfff1dd, 14], [-10, 3, 5, 3, 8, 0x66c8ff, 7], [4, -8, -6, 9, 3, 0xff6ba8, 4]], fuerza: .5 }), fondo: C(0x06141c), niebla: null, int: .8 }
  };

  // ═══════════ Modo «miller»: el aparato de vidrio ═══════════
  {
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;${GLSL_RUIDO}
      void main(){vec3 d=normalize(p);float a=atan(d.x,-d.z),y=d.y;
        vec3 c=mix(vec3(.075,.036,.03),vec3(.008,.011,.026),smoothstep(-.02,.32,y));
        float n=fbm(vec3(a*3.,y*8.,1.));c+=vec3(.05,.022,.02)*smoothstep(.45,.8,n)*smoothstep(.0,.15,y)*smoothstep(.55,.2,y);
        float m1=.018+.19*exp(-pow((a+.62)*5.,2.))+.025*fbm(vec3(a*9.,0.,0.)),m2=.012+.13*exp(-pow((a-.55)*6.,2.))+.03*fbm(vec3(a*7.,3.,0.));
        float m=max(m1,m2);c+=vec3(.5,.13,.02)*exp(-(pow((a+.62)*22.,2.)+pow((y-m1)*30.,2.)));
        if(y<m)c=mix(vec3(.018,.01,.014),vec3(.045,.022,.022),smoothstep(m-.06,m,y));
        gl_FragColor=vec4(c,1.);}` })); cielo.frustumCulled = false; cielo.renderOrder = -10; lab.add(cielo);
  }
  const L = new THREE.DirectionalLight(0xffdcb0, 2.6); L.position.set(-7, 10, 8); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 9, bottom: -5, near: 2, far: 32 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03;
  const L2 = new THREE.DirectionalLight(0x6f9cff, 1.4); L2.position.set(8, 5, -3); lab.add(L, L2, new THREE.HemisphereLight(0x9fb4d0, 0x3a2414, .55));
  const mesaM = detallar(new THREE.MeshStandardMaterial({ color: 0x4e2d18, roughness: .38 }), { escala: 1, estirar: [.4, 3, 5], relieve: .02, color2: 0x24130a, contraste: 1.5, extra: 'float vt=sin((vObj.z*7.+fbm(vObj*vec3(.6,1.,3.))*9.)*3.);diffuseColor.rgb*=.82+.14*vt+.25*fbm(vObj*vec3(3.,1.,60.));' });
  pon(new THREE.BoxGeometry(16, .4, 5.6), mesaM, 0, -.2, -.2, lab, false);
  const acero = std({ color: 0xb9c0c8, metalness: 1, roughness: .3 }), hierro = std({ color: 0x23272d, metalness: .65, roughness: .45, clearcoat: .3 }), laton = std({ color: 0xc9a45c, metalness: 1, roughness: .3 }), goma = std({ color: 0x8a3322, roughness: .6, clearcoat: .3 }), wolframio = std({ color: 0x9a9ca0, metalness: 1, roughness: .38 });
  const vf = vidrio(0xe4f4ff, .085), vt = vidrio(0xdaf0ff, .19);
  /** Camino de tramos rectos con codos redondeados. */
  const ruta = (pts, r = .35) => { const p = pts.map(q => V(q[0], q[1], q[2] ?? 0)), c = new THREE.CurvePath(); let a = p[0]; for (let i = 1; i < p.length - 1; i++) { const u = p[i].clone().sub(p[i - 1]), w = p[i + 1].clone().sub(p[i]), d = Math.min(r, u.length() / 2, w.length() / 2), e = p[i].clone().addScaledVector(u.normalize(), -d), s = p[i].clone().addScaledVector(w.normalize(), d); c.add(new THREE.LineCurve3(a, e)); c.add(new THREE.QuadraticBezierCurve3(e, p[i], s)); a = s; } c.add(new THREE.LineCurve3(a, p.at(-1))); return c; };
  const tuboV = (curva, r, mat = vt, orden = 5, seg = 160) => { const m = pon(new THREE.TubeGeometry(curva, seg, r, 28), mat, 0, 0, 0, lab, false); m.renderOrder = orden; return m; };
  const anillo = (x, y, z, r, g, mat = vt, rot = [Math.PI / 2, 0, 0]) => { const m = pon(new THREE.TorusGeometry(r, g, 12, 48), mat, x, y, z, lab, false); m.rotation.set(...rot); m.renderOrder = 6; return m; };

  // vapor: del cuello del matraz a la esfera
  const rVapor = ruta([[FX, FY + FR - .03], [FX, 5.75], [-.55, 5.75], [SX - SR + .08, SY + .3]], .55); tuboV(rVapor, .17);
  const cuello = pon(new THREE.CylinderGeometry(.26, .3, .5, 32, 1, true), vt, FX, FY + FR + .18, 0, lab, false); cuello.renderOrder = 5;
  anillo(FX, FY + FR + .44, 0, .27, .045); pon(new THREE.CylinderGeometry(.25, .22, .2, 24), goma, FX, FY + FR + .5, 0, lab);
  anillo(SX - SR + .1, SY + .29, 0, .22, .045, vt, [0, Math.PI / 2, -.3]);
  // matraz y esfera
  const matraz = pon(new THREE.SphereGeometry(FR, 72, 48), vf, FX, FY, 0, lab, false); matraz.renderOrder = 6;
  const esfera = pon(new THREE.SphereGeometry(SR, 72, 48), vf, SX, SY, 0, lab, false); esfera.renderOrder = 6;
  // llave de gases en lo alto de la esfera
  tuboV(ruta([[SX, SY + SR - .04], [SX, SY + SR + .45]]), .09); anillo(SX, SY + SR + .46, 0, .11, .03);
  pon(new THREE.CylinderGeometry(.075, .075, .42, 20), std({ color: 0xece9df, roughness: .35 }), SX, SY + SR + .25, 0, lab).rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.36, .09, .07), std({ color: 0xc23b28, roughness: .3, clearcoat: 1 }), SX, SY + SR + .25, .25, lab);
  // condensador: tubo interior y camisa de agua fría
  tuboV(ruta([[SX, SY - SR + .04], [SX, 1.5]]), .14);
  const camisa = pon(torno([[.16, 0], [.22, .06], [.38, .22], [.38, 1.5], [.22, 1.66], [.16, 1.72]], 48), vt, SX, 1.72, 0, lab, false); camisa.renderOrder = 7;
  const aguaF = std({ color: 0x4aa8e8, roughness: .1, transparent: true, opacity: .2, depthWrite: false, emissive: 0x0a4a80, emissiveIntensity: .6, side: THREE.DoubleSide });
  pon(new THREE.CylinderGeometry(.34, .34, 1.28, 40, 1, true), aguaF, SX, 2.58, 0, lab, false).renderOrder = 4;
  for (const y of [1.94, 3.22]) anillo(SX, y, 0, .385, .022);
  const manguera = std({ color: 0x2c5f94, roughness: .45, clearcoat: .6 });
  for (const [y, z] of [[2.05, .1], [3.1, -.25]]) { tuboV(ruta([[SX + .34, y], [SX + .68, y]]), .09, vt, 7, 12); pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(SX + .6, y, 0), V(SX + 1.15, y - .05, z), V(SX + 1.5, y - .8, z - .55), V(SX + 2.5, .12, -1.3), V(SX + 5.5, .1, -1.4)]), 60, .1, 12), manguera, 0, 0, 0, lab); anillo(SX + .68, y, 0, .105, .025, acero, [0, Math.PI / 2, 0]); }
  // trampa en U y brazo de retorno al matraz
  const xr = FX + Math.sqrt(FR * FR - .3 * .3) - .03;
  const rTrampa = ruta([[SX, 1.52], [SX, .72], [.25, .72], [.25, 1.85], [xr, 1.85]], .42); tuboV(rTrampa, .18);
  tuboV(ruta([[.88, .72], [.88, .42]]), .09, vt, 5, 10); anillo(.88, .42, 0, .1, .028);
  pon(new THREE.CylinderGeometry(.075, .075, .3, 16), std({ color: 0xece9df, roughness: .35 }), .88, .56, 0, lab).rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.3, .08, .06), std({ color: 0xc23b28, roughness: .3, clearcoat: 1 }), .88, .56, .19, lab);
  const vial = pon(torno([[0, .01], [.2, .01], [.23, .05], [.23, .34], [.17, .38], [.18, .42]], 32), vt, .88, 0, 0, lab, false); vial.renderOrder = 6;
  // soporte: varillas y pinzas
  for (const [x, h] of [[-.75, 6.2], [2.75, 5.4]]) { pon(new THREE.CylinderGeometry(.055, .055, h, 14), acero, x, h / 2, -.95, lab); pon(new THREE.CylinderGeometry(.34, .4, .1, 32), hierro, x, .05, -.95, lab); }
  const barra = (a, b, r, mat) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 10), mat, 0, 0, 0, lab); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m; };
  for (const [x0, y, x1, z, r] of [[-.75, 5.75, -.75, 0, .19], [2.75, 3.4, SX, 0, .4]]) { barra(V(x0, y, -.95), V(x1, y, -r), .04, acero); pon(new THREE.TorusGeometry(r, .035, 8, 32), hierro, x1, y, z, lab).rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.18, .2, .18), hierro, x0, y, -.95, lab); }
  // trípode, rejilla y mechero
  anillo(FX, 1.15, 0, .74, .045, hierro); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .52; barra(V(FX + Math.cos(a) * .74, 1.15, Math.sin(a) * .74), V(FX + Math.cos(a) * .98, 0, Math.sin(a) * .98), .04, hierro); }
  for (let i = -3; i <= 3; i++) { const w = Math.sqrt(.74 * .74 - (i * .18) ** 2) * 2; pon(new THREE.BoxGeometry(w, .012, .012), hierro, FX, 1.15, i * .18, lab, false); pon(new THREE.BoxGeometry(.012, .012, w), hierro, FX + i * .18, 1.15, 0, lab, false); }
  pon(torno([[0, 0], [.34, 0], [.36, .06], [.16, .12], [.1, .2], [.1, .62], [.13, .66], [.13, .72], [.09, .72], [0, .7]], 32), laton, FX, 0, 0, lab);
  pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(FX - .1, .18), V(FX - .7, .08, .2), V(FX - 1.6, .07, .9), V(FX - 4.5, .07, .6)]), 40, .065, 8), goma, 0, 0, 0, lab);
  const llama = pon(new THREE.ConeGeometry(.16, .62, 32, 20, true).translate(0, .31, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: 'uniform float t;varying float h;varying vec3 n,w;void main(){vec3 p=position;h=p.y/.62;p.x+=sin(t*11.+p.y*9.)*.03*h;p.xz*=.6+sin(h*3.14)*.8;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float a;varying float h;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(-w))),1.5);vec3 c=mix(vec3(.15,.45,2.6),vec3(.5,.9,2.4),h);c=mix(c,vec3(2.4,.8,.2),smoothstep(.6,1.,h)*.7);gl_FragColor=vec4(c,a*f*smoothstep(1.,.5,h));}' }), FX, .72, 0, lab, false);
  const luzF = new THREE.PointLight(0xff8a40, 0, 5, 1.8); luzF.position.set(FX, .95, .5); lab.add(luzF);

  // ——— caldo ———
  const caldoM = std({ color: 0x96cdeb, roughness: .06, transparent: true, opacity: .25, clearcoat: 1, depthWrite: false, emissive: 0x000000, envMapIntensity: 1.2, side: THREE.DoubleSide });
  caldoM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fg=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),3.);diffuseColor.a=clamp(diffuseColor.a+fg*.18,0.,.97);\n#include <opaque_fragment>'); }; caldoM.customProgramCacheKey = () => 'caldo';
  const NIV = -.02, rl = FR - .035, perfil = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * (Math.asin(NIV / rl) + Math.PI / 2); perfil.push([Math.max(.001, Math.cos(a) * rl), Math.sin(a) * rl]); }
  pon(torno(perfil, 64), caldoM, FX, FY, 0, lab, false).renderOrder = 1;
  const supG = new THREE.RingGeometry(.001, Math.sqrt(rl * rl - NIV * NIV), 56, 10).rotateX(-Math.PI / 2), sup = pon(supG, caldoM, FX, FY + NIV, 0, lab, false); sup.renderOrder = 2;
  const meniM = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: .7 }); anillo(FX, FY + NIV, 0, Math.sqrt(rl * rl - NIV * NIV), .014, meniM);
  const liqT = pon(new THREE.TubeGeometry(ruta([[SX, 1.2], [SX, .72], [.25, .72], [.25, 1.2]], .42), 80, .135, 20), caldoM, 0, 0, 0, lab, false); liqT.renderOrder = 1;
  for (const x of [SX, .25]) pon(new THREE.CircleGeometry(.135, 20).rotateX(-Math.PI / 2), caldoM, x, 1.2, 0, lab, false);
  const liqV = pon(new THREE.CylinderGeometry(.205, .19, .2, 28), caldoM, .88, .13, 0, lab, false); liqV.renderOrder = 1;
  const burbM = std({ color: 0xffffff, roughness: .03, transparent: true, opacity: .55, clearcoat: 1, emissive: 0x668899, emissiveIntensity: .6, depthWrite: false });
  const burb = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 12, 8), burbM, 80); burb.frustumCulled = false; burb.renderOrder = 3; lab.add(burb);
  const bs = Array.from({ length: 80 }, () => ({ u: R(), a: R() * 6.28, r: Math.sqrt(R()) * .68, v: .5 + R(), s: .35 + R() * R() }));
  const vapor = nube(150, 0xbfd8ff, .2, lab, .3); vapor.renderOrder = 4;
  const vs = Array.from({ length: 150 }, () => ({ u: R(), a: R() * 6.28, r: R() * .1 }));
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 14, 10), std({ color: 0xcfeeff, roughness: .02, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2.5, emissive: 0x224455 }), 16); gotas.frustumCulled = false; gotas.renderOrder = 4; lab.add(gotas);

  // ——— gases y productos ———
  const esferaG = new THREE.IcosahedronGeometry(1, 2);
  const molM = std({ vertexColors: true, roughness: .25, clearcoat: 1, emissive: 0x334455, emissiveIntensity: .5 });
  const gases = Object.values(GASES).map(([c, hs]) => { const g = unir([{ geo: esferaG, m: matriz(0, 0, 0, 0, 0, 0, .085), color: c }, ...hs.map(p => ({ geo: esferaG, m: matriz(p[0], p[1], p[2], 0, 0, 0, .052), color: 0xf2f4f8 }))]); const im = new THREE.InstancedMesh(g, molM, 5); im.frustumCulled = false; lab.add(im); return { im, d: Array.from({ length: 5 }, () => ({ a: R() * 6.28, b: Math.acos(R() * 2 - 1), r: .42 + R() * .46, w: (R() - .5) * .8, g: R() * 6 })) }; });
  const glic = unir([[0x50555e, 0, 0, 0, .075], [0x50555e, .13, .05, 0, .075], [0x3f6bf0, -.13, .06, 0, .07], [0xe8382c, .17, .18, 0, .07], [0xe8382c, .25, -.04, 0, .07], [0xf2f4f8, -.2, 0, .05, .045], [0xf2f4f8, .02, -.1, .04, .045]].map(([c, x, y, z, r]) => ({ geo: esferaG, m: matriz(x, y, z, 0, 0, 0, r), color: c })));
  const aa = new THREE.InstancedMesh(glic, std({ vertexColors: true, roughness: .2, clearcoat: 1, emissive: 0xffc860, emissiveIntensity: .35 }), 42); aa.frustumCulled = false; lab.add(aa);
  const as = Array.from({ length: 42 }, () => ({ a: R() * 6.28, r: Math.sqrt(R()) * .72, h: R(), w: R() - .5, g: R() * 6 }));

  // ——— electrodos, bobina de alto voltaje y chispa ———
  const GAP = .17, tips = [V(SX - GAP, SY + .02), V(SX + GAP, SY + .02)];
  const caja = pon(new THREE.BoxGeometry(1.35, .86, 1), hierro, 4.1, .43, -.5, lab);
  pon(new THREE.BoxGeometry(1.42, .08, 1.07), laton, 4.1, .9, -.5, lab); for (let i = 0; i < 12; i++) pon(new THREE.TorusGeometry(.2, .035, 8, 32), std({ color: 0xb8622a, metalness: .9, roughness: .3 }), 4.25, 1.0 + i * .052, -.5, lab).rotation.x = Math.PI / 2;
  pon(new THREE.SphereGeometry(.13, 20, 14), acero, 4.25, 1.72, -.5, lab); pon(new THREE.CylinderGeometry(.07, .09, .3, 16), std({ color: 0xece9df, roughness: .3 }), 3.72, 1.08, -.5, lab); pon(new THREE.SphereGeometry(.07, 14, 10), acero, 3.72, 1.26, -.5, lab);
  const placa = lienzo(512, 256, (g, w, h) => { g.fillStyle = '#e8dfc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#a52a1c'; g.fillRect(0, 0, w, 54); g.fillStyle = '#fff'; g.font = '800 38px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALTO VOLTAJE', w / 2, 30); g.fillStyle = '#1b1a17'; g.font = '800 88px Figtree,sans-serif'; g.fillText('⚡', w / 2, 150); });
  pon(new THREE.PlaneGeometry(.9, .45), std({ map: placa, roughness: .6 }), 4.0, .52, .006, lab, false);
  const piloto = pon(new THREE.SphereGeometry(.055, 12, 8), new THREE.MeshStandardMaterial({ color: 0x331008, emissive: 0xff5020, emissiveIntensity: 2.5 }), 4.6, .68, .02, lab, false);
  const cable = (pts, c) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 90, .04, 8), std({ color: c, roughness: .4, clearcoat: .8 }), 0, 0, 0, lab);
  const cabos = [-1, 1].map(s => { const t = tips[s < 0 ? 0 : 1], o = V(SX + s * 1.22, SY + 1.02), d = o.clone().sub(t).normalize(); barra(t, o, .036, wolframio); pon(new THREE.ConeGeometry(.036, .12, 10), wolframio, t.x, t.y, 0, lab).quaternion.setFromUnitVectors(Y, d.clone().negate()); const sello = t.clone().addScaledVector(d, SR * .99); const m = pon(new THREE.CylinderGeometry(.11, .13, .24, 20, 1, true), vt, sello.x, sello.y, 0, lab, false); m.quaternion.setFromUnitVectors(Y, d); m.renderOrder = 7; const tapa = pon(new THREE.CylinderGeometry(.085, .085, .17, 20), laton, o.x, o.y, 0, lab); tapa.quaternion.setFromUnitVectors(Y, d); return o; });
  cable([[cabos[0].x, cabos[0].y + .02, 0], [cabos[0].x - .1, 6.9, -.2], [SX + .6, 7.15, -.7], [3.6, 5.6, -.8], [3.72, 2.6, -.7], [3.72, 1.28, -.5]], 0x15171b);
  cable([[cabos[1].x, cabos[1].y + .02, 0], [3.25, 6.35, -.1], [4.35, 4.5, -.4], [4.4, 2.6, -.5], [4.25, 1.8, -.5]], 0xa8271c);
  const NS = 26, cil = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const capaR = (color, op) => { const im = new THREE.InstancedMesh(cil, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }), NS * 3); im.frustumCulled = false; im.renderOrder = 8; lab.add(im); return im; };
  const arcoN = capaR(new THREE.Color(3.2, 3.4, 5), 1), arcoA = capaR(new THREE.Color(.55, .35, 2.4), .35);
  const corona = [tips[0], tips[1], V(SX, SY + .02)].map((p, i) => { const s = brillo(C(i < 2 ? 0x8a6cff : 0x6a7cff), i < 2 ? .42 : 1.9, lab, .5); s.position.copy(p).z += .06; s.renderOrder = 8; return s; });
  const luzC = new THREE.PointLight(0x8f8cff, 0, 9, 1.6); luzC.position.set(SX, SY, .7); lab.add(luzC);
  const q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), va = V(), vb = V(), ve = V();
  function trazarArco() {
    let n = 0;
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let i = 0; i <= NS; i++) { const u = i / NS, s = Math.sin(u * Math.PI), am = k === 0 ? .1 : .22; const p = tips[0].clone().lerp(tips[1], u); p.y += s * (.05 + k * .06) + (Math.random() - .5) * am * s; p.z += (Math.random() - .5) * am * s; p.x += (Math.random() - .5) * .03 * s; pts.push(p); }
      for (let i = 0; i < NS; i++) { va.subVectors(pts[i + 1], pts[i]); const l = va.length(); q4.setFromUnitVectors(Y, va.divideScalar(l)); vb.addVectors(pts[i], pts[i + 1]).multiplyScalar(.5); const r = k ? .005 : .012; arcoN.setMatrixAt(n, m4.compose(vb, q4, ve.set(r, l * 1.1, r))); arcoA.setMatrixAt(n, m4.compose(vb, q4, ve.set(r * 4.5, l, r * 4.5))); n++; }
    }
    arcoN.instanceMatrix.needsUpdate = arcoA.instanceMatrix.needsUpdate = true;
  }
  trazarArco();

  // ——— tarjeta de cromatografía ———
  const croT = lienzo(640, 480, () => { }), cro = pon(new THREE.PlaneGeometry(1.9, 1.42), new THREE.MeshStandardMaterial({ map: croT, roughness: .8, emissive: 0xffffff, emissiveMap: croT, emissiveIntensity: .12 }), 3.05, .8, 1.35, lab);
  cro.rotation.set(-.22, -.16, 0, 'YXZ'); pon(new THREE.BoxGeometry(1.5, .07, .3), hierro, 3.05, .04, 1.49, lab).rotation.y = -.16;
  const MANCHAS = [[.2, .34, '#7a3f8f'], [.35, .5, '#8a4a9a'], [.5, .38, '#6a4690'], [.28, .68, '#3f6a9f'], [.62, .58, '#8a5a8a'], [.74, .3, '#7a3f8f'], [.45, .72, '#9a6a3a'], [.8, .62, '#6a4690'], [.66, .78, '#8a4a9a'], [.16, .54, '#5a5090'], [.55, .23, '#8a4a70'], [.86, .44, '#7a5a9a'], [.38, .2, '#6a3f80'], [.7, .45, '#8a4a9a']];
  function pintarCro() {
    const { g } = croT.userData, n = M.aminoacidos(val), v5 = M.vistos1953(val);
    g.fillStyle = '#f1ead7'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#1d1b17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px Figtree,sans-serif'; g.fillText(`Día ${fmt(val.dias, val.dias % 1 ? 1 : 0)} · ${n} aminoácido${n === 1 ? '' : 's'}`, 320, 42);
    g.strokeStyle = '#8a8270'; g.lineWidth = 3; g.strokeRect(30, 84, 580, 370); g.setLineDash([10, 8]); g.beginPath(); g.moveTo(40, 430); g.lineTo(600, 430); g.stroke(); g.setLineDash([]);
    MANCHAS.forEach(([x, y, c], i) => { const px = 40 + x * 560, py = 430 - y * 390; if (i >= n) return; const fuerte = i < v5 ? 1 : .55, r = i < 5 ? 30 : 20; const gr = g.createRadialGradient(px, py, 2, px, py, r); gr.addColorStop(0, c); gr.addColorStop(.6, c + 'bb'); gr.addColorStop(1, c + '00'); g.globalAlpha = fuerte; g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r, r * 1.25, 0, 0, 7); g.fill(); g.globalAlpha = 1; });
    g.fillStyle = '#5a5446'; g.beginPath(); g.arc(320, 430, 6, 0, 7); g.fill(); croT.needsUpdate = true;
  }
  pintarCro();
  const motas = polvo(160, [12, 8, 5], 0xffd8a8, .022, .35); lab.add(motas);
  const zonasM = [oculto(.34, SX, SY, .9, 'chispa', lab), oculto(SR, SX, SY, 0, 'gases', lab), oculto(FR, FX, FY, 0, 'caldo', lab)];

  // ═══════════ Modo «fuente»: chimenea hidrotermal alcalina ═══════════
  const marDomo = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float t;${GLSL_RUIDO}
    void main(){vec3 d=normalize(p);float h=d.y,a=atan(d.x,-d.z);vec3 c=mix(vec3(.004,.026,.042),vec3(.012,.09,.14),smoothstep(-.05,.6,h));c=mix(vec3(.002,.008,.012),c,smoothstep(-.25,.08,h));
      float r=fbm(vec3(a*6.+h*1.5,t*.05,0.));c+=vec3(.015,.09,.11)*smoothstep(.5,.75,r)*smoothstep(.0,.7,h);
      float m=.03+.16*fbm(vec3(a*4.,7.,0.))*fbm(vec3(a*11.,2.,0.))*2.;if(h<m)c=mix(c,vec3(.003,.018,.028),.75);gl_FragColor=vec4(c,1.);}` })); marDomo.frustumCulled = false; marDomo.renderOrder = -10; mar.add(marDomo);
  const Lm = new THREE.DirectionalLight(0xcdeeff, 2.5); Lm.position.set(-6, 12, 9); Lm.castShadow = true; Lm.shadow.mapSize.set(2048, 2048); Object.assign(Lm.shadow.camera, { left: -9, right: 9, top: 11, bottom: -6, near: 3, far: 34 }); Lm.shadow.bias = -.0008; Lm.shadow.normalBias = .04;
  const Lr = new THREE.DirectionalLight(0x2fa8d8, 2); Lr.position.set(8, 4, -7); mar.add(Lm, Lr, new THREE.HemisphereLight(0x4f9ac0, 0x100c0a, .6));
  // lecho marino
  const lecho = new THREE.PlaneGeometry(70, 60, 220, 190).rotateX(-Math.PI / 2); { const p = lecho.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, fbm(x * .22, z * .22, 1, 4) * 1.6 + fbm(x * 1.1, z * 1.1, 4, 3) * .28 + Math.max(0, 1 - r / 4.5) * .9 - .35); } lecho.computeVertexNormals(); }
  const rocaM = detallar(new THREE.MeshStandardMaterial({ color: 0x2a3438, roughness: .92 }), { escala: 1.4, relieve: .12, color2: 0x6a6a58, contraste: 1.3, extra: 'diffuseColor.rgb*=.6+.8*fbm(vObj*7.);' });
  pon(lecho, rocaM, 0, 0, 0, mar, false);
  const piedra = new THREE.IcosahedronGeometry(1, 4); { const p = piedra.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 1.7, v.y * 1.7, v.z * 1.7, 4) * .7); p.setXYZ(i, v.x, v.y, v.z); } piedra.computeVertexNormals(); }
  const piedras = instancias(piedra, rocaM, 90, i => { const a = R() * 6.28, r = 2 + R() * R() * 13, s = .12 + R() * R() * .8; return matriz(Math.cos(a) * r, Math.max(0, 1 - r / 4.5) * .7 - .15, Math.sin(a) * r * (Math.sin(a) > 0 ? .55 : 1), R() * 3, R() * 3, R() * 3, s, s * .7, s); }); mar.add(piedras);
  // chimenea principal: carbonato y brucita, con una ventana en corte que deja ver los poros
  const ZC = .42, perfilR = y => { const k = [[-.5, 2.5], [.6, 1.75], [1.6, 1.4], [3, 1.22], [4.4, .92], [5.6, .66], [6.6, .38], [7.2, .2]]; let i = 1; while (i < k.length - 1 && y > k[i][0]) i++; return mez(k[i - 1][1], k[i][1], lim((y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), 0, 1)); };
  const WX = .02, WY = 2.75, WA = 1.02, WB = 1.28;
  const poros = []; for (let y = WY - WB; y <= WY + WB; y += .33) for (let x = WX - WA; x <= WX + WA; x += .34) { const px = x + (R() - .5) * .2 + (Math.round((y - WY) / .33) & 1) * .16, py = y + (R() - .5) * .18; if (((px - WX) / WA) ** 2 + ((py - WY) / WB) ** 2 < .86) poros.push([px, py, ZC - .03 - R() * .05, .085 + R() * .085]); }
  const canales = []; poros.forEach((p, i) => { let mejor = null, d = .52; poros.forEach((q, j) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (j > i && l < d) { d = l; mejor = q; } }); if (mejor && R() < .75) canales.push([p, mejor]); });
  const vacio = (x, y, z) => { const wx = x + fbm(x * 7, y * 7, z * 7, 2) * .11, wy = y + fbm(x * 7 + 5, y * 7, z * 7, 2) * .11; let m = 9; for (const p of poros) { const q = Math.hypot(wx - p[0], wy - p[1], (z - p[2]) * .8) - p[3]; if (q < m) m = q; } for (const [a, b] of canales) { const bx = b[0] - a[0], by = b[1] - a[1], h = lim(((wx - a[0]) * bx + (wy - a[1]) * by) / (bx * bx + by * by), 0, 1), q = Math.hypot(wx - a[0] - bx * h, wy - a[1] - by * h, (z - ZC + .06) * .9) - .042; m = smin(m, q, .05); } return m; };
  const hueco = (x, y) => Math.hypot((x - WX) / WA, (y - WY) / WB) + fbm(x * 2.2, y * 2.2, 5, 3) * .24 - 1;
  const cuerpo = (x, y, z) => { const ex = x - ruido(0, y * .55, 2) * .35 * suave(3.5, 6.5, y), ez = z - ruido(5, y * .5, 0) * .22 * suave(3.5, 6.5, y), r = Math.hypot(ex, ez * 1.08), a = Math.atan2(ez, ex); const repisa = Math.max(0, Math.sin(y * 4.6 + fbm(x, y, z) * 3)) ** 6 * .2; return Math.max((r - perfilR(y) - fbm(x * 1.6, y * 1.1, z * 1.6, 4) * .55 - ruido(a * 3.5, y * .8, 3) * .14 - repisa) * .75, y - 7.1, -.6 - y); };
  const BROTES = [[[-.9, 2.7, 0], [-2.05, 3.9, .1], .45, .16], [[.7, 4.1, -.1], [1.55, 5.5, -.2], .34, .1], [[-.5, 4.6, 0], [-1.05, 5.9, .15], .26, .08]];
  const brote = (x, y, z, [a, b, r1, r2]) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = lim(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(x - a[0] - bx * h, y - a[1] - by * h, z - a[2] - bz * h) - mez(r1, r2, h); };
  // la malla porosa es lo más costoso: se levanta la primera vez que se visita la fuente
  let armada = false;
  function armarChimenea() {
  if (armada) return; armada = true;
  const chimG = mallaSDF((x, y, z) => {
    // atajo: lejos de la superficie no hace falta calcular el ruido
    const lejos = Math.hypot(x, z) - perfilR(y);
    if (lejos > 1.1 && BROTES.every(b => brote(x, y, z, b) > .4)) return .3;
    if (lejos < -.9 && y < 6.5 && y > -.4 && (z < ZC - .6 || hueco(x, y) > .2)) return -.3;
    let d = cuerpo(x, y, z);
    for (const br of BROTES) d = smin(d, brote(x, y, z, br) - fbm(x * 3, y * 3, z * 3, 3) * .16, .25);
    const w = hueco(x, y); d = smax(d, Math.min(-w * .6, z - ZC - fbm(x * 5, y * 5, 2, 3) * .05), .05);
    if (w < .1 && z < ZC + .15 && z > ZC - .45) d = smax(d, -vacio(x, y, z), .02);
    return d;
  }, [-2.5, -.7, -2.2], [2.5, 7.3, 2.2], .048, (x, y, z) => {
    const n = fbm(x * 2.4, y * 1.2, z * 2.4, 4), f = fbm(x * 7, y * 7, z * 7, 3), c = C(0xd9d2bc);
    c.lerp(C(0x8f8468), suave(-.15, .25, n)).lerp(C(0x4f5f48), suave(.12, .35, fbm(x * 1.1 + 9, y * .7, z * 1.1, 3)) * .7).lerp(C(0x36302a), suave(2, .3, y) * .6).lerp(C(0xf4f0e0), suave(.1, .3, f) * .6);
    if (hueco(x, y) < .02 && z < ZC + .06) { c.setHex(0xa88058).lerp(C(0xdcc79a), suave(-.1, .2, Math.sin(Math.hypot(x - WX, (y - WY) * .7) * 17 + n * 6) * .2)); c.lerp(C(0xf2e4c0), suave(.035, 0, vacio(x, y, ZC)) * suave(ZC - .03, ZC, z)); c.lerp(C(0x170b05), suave(ZC - .02, ZC - .09, z)); }
    return c;
  });
  const chimM = detallar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, emissive: 0x000000 }), { escala: 5, relieve: .06, extra: 'diffuseColor.rgb*=.68+.6*nD;diffuseColor.rgb*=1.-.45*smoothstep(.62,.75,vnoise(vObj*17.));' });
  pon(chimG, chimM, 0, 0, 0, mar);
  }
  // chimeneas menores
  const torre = (x, z, h, r, sem) => { const g = new THREE.CylinderGeometry(1, 1, 1, 40, 60, false).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), l = Math.hypot(p.getX(i), p.getZ(i)), k = r * (1 - .8 * u) * (1 + fbm(Math.cos(a) * 2 + sem, u * h * 1.3, Math.sin(a) * 2, 4) * .9 + Math.max(0, Math.sin(u * h * 5 + sem)) ** 6 * .25) * l; p.setXYZ(i, Math.cos(a) * k + ruido(sem, u * h * .6) * .3 * u, u * h, Math.sin(a) * k); } g.computeVertexNormals(); return pon(g, detallar(new THREE.MeshStandardMaterial({ color: 0xa8a088, roughness: .85 }), { escala: 2.5, relieve: .12, color2: 0x4c4a38, contraste: 1.6 }), x, -.1, z, mar); };
  [[-4.6, -2, 4.2, .75], [-6, .5, 2.2, .5], [4.4, -3.2, 5.2, .9], [5.6, -.8, 2.6, .55], [2.6, 1.2, 1.3, .35], [-3, 1.6, 1.1, .3], [-9, -8, 7, 1.2], [8.5, -10, 6, 1.1], [1, -12, 5, .9]].forEach(([x, z, h, r], i) => torre(x, z, h, r, i * 3.7));
  // moléculas atrapadas en los poros
  const NM = poros.length * 7, molP = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.017, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), NM); molP.frustumCulled = false; mar.add(molP);
  const mp = Array.from({ length: NM }, (_, i) => ({ p: poros[i % poros.length], a: R() * 6.28, b: R() * 6.28, r: Math.sqrt(R()), w: .5 + R(), orden: R() }));
  [C(0xffd060).multiplyScalar(2.4), C(0x60e8ff).multiplyScalar(2), C(0x9dff80).multiplyScalar(1.8)].forEach((c, k) => { for (let i = k; i < NM; i += 3) molP.setColorAt(i, c); });
  const halos = poros.map(p => { const s = brillo(C(0xffa040), p[3] * 2.4, mar, 0); s.position.set(p[0], p[1], ZC + .05); return s; });
  const marco = pon(new THREE.TorusGeometry(1, .006, 8, 120), new THREE.MeshBasicMaterial({ color: C(0x9fe8ff), transparent: true, opacity: .55 }), WX, WY, ZC + .3, mar, false); marco.scale.set(WA + .08, WB + .08, 1);
  // fluido caliente, burbujas de hidrógeno y nieve marina
  const pluma = nube(520, 0xbfe6e0, .36, mar, .15), chorro = nube(140, 0xffc080, .055, mar, .8), burbH = nube(90, 0xcff4ff, .09, mar, .65), nieve = polvo(900, [28, 14, 22], 0xbfe0ee, .02, .45); mar.add(nieve);
  const bocas = [[0, 7.05, 0, 1], [-2.08, 3.95, .1, .5], [1.57, 5.55, -.2, .4], [-1.07, 5.95, .15, .3]];
  const pl = Array.from({ length: 520 }, (_, i) => ({ u: R(), b: bocas[i < 340 ? 0 : 1 + i % 3], a: R() * 6.28, r: R(), v: .6 + R() * .7 }));
  const luzV = new THREE.PointLight(0xffb880, 0, 8, 1.6); luzV.position.set(WX, WY, 1.5); mar.add(luzV);
  const zonasF = [oculto(1.5, 0, 2.7, 0, 'chimenea', mar), oculto(1.2, 0, 5.4, 0, 'chimenea', mar)];

  // ═══════════ Modo «protocelula»: vesículas de membrana doble ═══════════
  micro.add(fondo(0x05141d, 0x0f3e52, 0x3a2052));
  const Lp = new THREE.DirectionalLight(0xffeeda, 2.6); Lp.position.set(6, 9, 12); const p1 = new THREE.PointLight(0x46b8ff, 70, 30, 1.8); p1.position.set(-8, 2, 4); const p2 = new THREE.PointLight(0xff6ba8, 45, 30, 1.8); p2.position.set(8, -4, 2); micro.add(Lp, p1, p2, new THREE.HemisphereLight(0x9fd0e0, 0x2a1030, .5));
  const DEF = 'vec3 deforma(vec3 n,float e,float p){float k=1.-p*exp(-pow(n.x*2.6,2.));return vec3(n.x*(1.+e),n.y*k*(1.-e*.16),n.z*k*(1.-e*.16));}';
  const deforma = (n, e, p, k, out) => { const q = 1 - p * Math.exp(-((n.x * 2.6) ** 2)); return out.set(n.x * (1 + e) * k, n.y * q * (1 - e * .16) * k, n.z * q * (1 - e * .16) * k); };
  const cascoM = (u, color, fuerza, orden) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, c: { value: C(color) }, f: { value: fuerza } }, vertexShader: `uniform float e,p,R,t,s;varying vec3 vn,vv,vo;${DEF}
    void main(){vec3 n=normalize(position);float o=1.+sin(n.x*4.+t*1.3+s)*sin(n.y*5.-t+s*2.)*.018+sin(n.z*6.+t*1.7)*.012;vec3 q=deforma(n,e,p)*R*o;vo=n;vn=normalize(normalMatrix*normalize(vec3(n.x/(1.+e),n.y,n.z)));vec4 w=modelViewMatrix*vec4(q,1.);vv=-w.xyz;gl_Position=projectionMatrix*w;}`, fragmentShader: `uniform vec3 c;uniform float f,t,s;varying vec3 vn,vv,vo;${GLSL_RUIDO}
    void main(){vec3 n=normalize(vn),v=normalize(vv);float d=abs(dot(n,v)),fr=pow(1.-d,2.2);float atras=gl_FrontFacing?0.:1.;
      vec3 iris=.5+.5*cos(6.283*(vec3(0.,.33,.67)+d*1.4+vnoise(vo*2.5+t*.12+s)*.8));
      vec3 col=mix(c,iris,.3)*(.35+fr*1.5)+vec3(1.)*pow(max(dot(reflect(-v,n),normalize(vec3(.4,.6,.7))),0.),40.)*.9*(1.-atras);
      float a=mix(.035+fr*.75,.2+fr*.5,atras)*f;gl_FragColor=vec4(col,a);}`, side: THREE.DoubleSide });
  const lipG = unir([{ geo: new THREE.SphereGeometry(.052, 9, 7), color: 0xffb45e }, { geo: new THREE.CylinderGeometry(.013, .01, .15, 5), m: matriz(0, -.105, 0, 0, 0, .05), color: 0xffe9b8 }]);
  const lipM = std({ vertexColors: true, roughness: .35, clearcoat: .6, emissive: 0x552a10, emissiveIntensity: .45 });
  const cabG = new THREE.IcosahedronGeometry(.044, 1), cabM = std({ color: 0xe89a55, roughness: .4, clearcoat: .6, emissive: 0x6a3418, emissiveIntensity: .5 });
  // hebras de ARN: eje azúcar-fosfato y bases de cuatro colores
  const hebra = sem => { const S = azar(sem), pts = []; for (let i = 0; i <= 6; i++) pts.push(V(-.42 + i * .14, Math.sin(i * 1.7 + sem) * .16 + (S() - .5) * .1, Math.cos(i * 1.3 + sem) * .12)); const c = new THREE.CatmullRomCurve3(pts), l = [{ geo: new THREE.TubeGeometry(c, 60, .022, 7), color: 0xd8f2ff }]; const COL = [0xff5f6a, 0x57e08a, 0x5aa8ff, 0xffd24a]; for (let i = 0; i < 22; i++) { const u = (i + .5) / 22, p = c.getPoint(u), a = i * .62, d = V(0, Math.cos(a), Math.sin(a)), q = new THREE.Quaternion().setFromUnitVectors(Y, d); l.push({ geo: new THREE.CylinderGeometry(.018, .018, .1, 6), m: new THREE.Matrix4().compose(p.clone().addScaledVector(d, .06), q, V(1, 1, 1)), color: COL[Math.floor(S() * 4)] }); l.push({ geo: new THREE.SphereGeometry(.028, 8, 6), m: matriz(...p.clone().addScaledVector(d, .115).toArray()), color: COL[Math.floor(S() * 4)] }); } return unir(l); };
  const hebras = [hebra(3), hebra(8), hebra(15)], arnM = std({ vertexColors: true, roughness: .3, clearcoat: 1, emissive: 0x88aacc, emissiveIntensity: .45 });
  const NR = 84, NB = 190, atras = Array.from({ length: NB }, (_, i) => { const z = -(i + .6) / (NB + 8), r = Math.sqrt(1 - z * z), a = i * 2.39996; return V(Math.cos(a) * r, Math.sin(a) * r, z); });
  const vis = [], enVis = new Map();
  function crearVisual(i) {
    const u = { e: { value: 0 }, p: { value: 0 }, R: { value: RV }, t: { value: 0 }, s: { value: i * 2.1 } }, g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 64, 48);
    const fuera = new THREE.Mesh(geo, cascoM(u, 0x49c8ff, 1, 2)), dentroU = { ...u, R: { value: RV - .19 } }, dentro = new THREE.Mesh(geo, cascoM(dentroU, 0xc58aff, .85, 1)); fuera.renderOrder = 3; dentro.renderOrder = 2; fuera.frustumCulled = dentro.frustumCulled = false;
    const lip = new THREE.InstancedMesh(lipG, lipM, NR * 4), cab = new THREE.InstancedMesh(cabG, cabM, NB); lip.frustumCulled = cab.frustumCulled = false;
    const arn = [0, 1].map(k => { const m = new THREE.Mesh(hebras[(i + k) % 3], arnM); g.add(m); return m; });
    g.add(fuera, dentro, lip, cab); micro.add(g); const z = oculto(RV * 1.05, 0, 0, 0, 'vesicula', g);
    return { g, u, dentroU, lip, cab, arn, z, e: -1, p: -1, pos: V(), vel: V(), giro: 0, nace: 0, id: -1 };
  }
  const nT = V(), a0 = V(), a1 = V(), a2 = V(), dir = V();
  function formar(w) {
    const e = w.u.e.value, p = w.u.p.value; let n = 0;
    for (const fuera of [1, 0]) for (let z = 0; z < 2; z++) for (let i = 0; i < NR; i++) {
      const t = (i + z * .5) / NR * 6.2832, d = .03;
      deforma(nT.set(Math.cos(t), Math.sin(t), 0), e, p, RV, a0); deforma(nT.set(Math.cos(t - d), Math.sin(t - d), 0), e, p, RV, a1); deforma(nT.set(Math.cos(t + d), Math.sin(t + d), 0), e, p, RV, a2);
      dir.set(a2.y - a1.y, a1.x - a2.x, 0).normalize(); if (!fuera) { const y = a0.y; a0.addScaledVector(dir, -.18); if (a0.y * y < 0 || Math.abs(y) < .18) a0.y = y * .15; dir.negate(); } q4.setFromUnitVectors(Y, dir); a0.z = (z - .5) * .1 + (fuera ? 0 : .02);
      w.lip.setMatrixAt(n++, m4.compose(a0, q4, ve.set(1, 1, 1)));
    }
    atras.forEach((q, i) => { deforma(q, e, p, RV, a0); w.cab.setMatrixAt(i, m4.makeTranslation(a0.x, a0.y, a0.z)); });
    w.lip.instanceMatrix.needsUpdate = w.cab.instanceMatrix.needsUpdate = true;
  }
  // ácidos grasos libres y micelas que alimentan a las vesículas
  const libres = new THREE.InstancedMesh(lipG, lipM, 300); libres.frustumCulled = false; micro.add(libres);
  const ls = Array.from({ length: 300 }, () => ({ x: (R() - .5) * 20, y: (R() - .5) * 11, z: -6 + R() * 7.5, r: V(R() - .5, R() - .5, R() - .5).normalize(), w: R() - .5, g: R() * 6 }));
  const micG = unir(Array.from({ length: 22 }, (_, i) => { const y = 1 - 2 * (i + .5) / 22, r = Math.sqrt(1 - y * y), d = V(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r), q = new THREE.Quaternion().setFromUnitVectors(Y, d), g = lipG.clone(); g.applyMatrix4(new THREE.Matrix4().compose(d.clone().multiplyScalar(.15), q, V(.8, .8, .8))); return { geo: g, color: 0xffc078 }; }));
  const mics = new THREE.InstancedMesh(micG, std({ color: 0xffb870, roughness: .35, clearcoat: .6, emissive: 0x7a4018, emissiveIntensity: .45 }), 22); mics.frustumCulled = false; micro.add(mics);
  const ms = Array.from({ length: 22 }, (_, i) => ({ u: R(), a: R() * 6.28, b: R() - .5, i }));
  const motas2 = polvo(320, [20, 13, 10], 0x9fe6ff, .03, .45); motas2.position.y = -6.5; micro.add(motas2);

  const HUECOS = [[0, 0], [-2.7, .9], [2.7, -.8], [.9, 2.3], [-1.2, -2.3], [-4.8, -1.2], [4.9, 1.3], [-3.2, 3], [2.8, 2.9], [1.9, -3], [-4.1, -3.2], [5, -2.3], [-6, 1.7], [0, -4], [-1, 3.7], [6.6, -.4]];
  function sincronizarVis(dt, t) {
    while (vis.length < P.ves.length) vis.push(crearVisual(vis.length));
    const vivos = new Set(P.ves.map(v => v.id)); for (const [id, w] of enVis) if (!vivos.has(id)) { enVis.delete(id); w.id = -1; }
    for (const v of P.ves) {
      let w = enVis.get(v.id);
      if (!w) {
        w = vis.find(x => x.id < 0); w.id = v.id; enVis.set(v.id, w); w.vel.set(0, 0, 0); w.e = -1;
        const m = v.madre != null && enVis.get(v.madre);
        if (m) { const c = Math.cos(m.giro), s = Math.sin(m.giro), d = RV * .95; w.pos.copy(m.pos).add(V(c * d, s * d, 0)); m.pos.add(V(-c * d, -s * d, 0)); w.giro = m.giro; w.vel.set(c * 1.3, s * 1.3, 0); m.vel.set(-c * 1.3, -s * 1.3, 0); w.nace = 1; m.nace = 1; if (micro.visible) audio.efecto('burbuja'); }
        else { const h = HUECOS[(enVis.size - 1) % 16]; w.pos.set(h[0], h[1], (enVis.size % 3 - 1) * .4 * (enVis.size > 1 ? 1 : 0)); w.giro = enVis.size * 1.1; w.nace = 0; }
      }
      w.a = v.a;
    }
    const act = [...enVis.values()];
    for (const w of act) {
      const heroe = w === act[0], obj = heroe ? a0.set(0, 0, 0) : a0.set(w.pos.x * .9, w.pos.y * .9, (w.id % 3 - 1) * .5);
      w.vel.addScaledVector(obj.sub(w.pos), dt * (heroe ? 2.4 : .2));
      for (const o of act) if (o !== w) { dir.subVectors(w.pos, o.pos); dir.z *= .3; const d = dir.length(), min = RV * (2.35 + ((w.a - 1) + (o.a - 1)) * .55); if (d < min) w.vel.addScaledVector(d > .01 ? dir.divideScalar(d) : dir.set(1, 0, 0), (min - d) * dt * (heroe ? 2 : 6)); }
      if (Math.abs(w.pos.x) > 5.4) w.vel.x -= Math.sign(w.pos.x) * dt * 4; if (Math.abs(w.pos.y) > 2.9) w.vel.y -= Math.sign(w.pos.y) * dt * 7;
    }
    for (const w of act) { w.vel.multiplyScalar(Math.exp(-dt * 2.2)); w.pos.addScaledVector(w.vel, dt); }
    for (const w of vis) {
      w.g.visible = w.id >= 0; if (!w.g.visible) continue;
      const e = (w.a - 1) * .9, pin = val.calor >= M.AGITA ? suave(1.45, 2, w.a) * .82 : 0, k = 1 - Math.exp(-dt * 10);
      w.u.e.value = mez(Math.max(w.e, 0), e, w.e < 0 ? 1 : k); w.u.p.value = mez(Math.max(w.p, 0), pin, w.p < 0 ? 1 : k); w.u.t.value = t;
      if (Math.abs(w.u.e.value - w.e) > .004 || Math.abs(w.u.p.value - w.p) > .004) { w.e = w.u.e.value; w.p = w.u.p.value; formar(w); }
      w.g.position.copy(w.pos); w.g.position.y += Math.sin(t * .6 + w.id) * .07; w.g.rotation.z = w.giro + Math.sin(t * .25 + w.id * 2) * .12;
      w.arn.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * (.1 + e * .5), s * .17 * (1 - e * .3) + Math.sin(t * .8 + w.id + i * 3) * .05, -.15 + i * .1); m.rotation.set(t * .25 * s + w.id, Math.sin(t * .3 + i) * .6, s * .5 + Math.sin(t * .2 + w.id) * .4); m.scale.setScalar(.82); });
    }
  }

  // ═══════════ Cámaras, modos y controles ═══════════
  const INI = { miller: { pos: [.75, 4.25, 12.3], mira: [.45, 3.15, 0], fov: 41, ampMax: 2.05 }, fuente: { pos: [1, 4.4, 11.6], mira: [0, 3.45, 0], fov: 41, ampMax: 1.5 }, protocelula: { pos: [.4, .6, 13.2], mira: [0, 0, 0], fov: 42, ampMax: 1.6 } };
  const camaras = {
    get inicio() { return INI[val.modo]; }, matraz: { pos: [FX + .6, 3, 5.4], mira: [FX, 2.05, 0], fov: 40 }, electrodos: { pos: [SX + .5, 5.5, 4.7], mira: [SX, 4.95, 0], fov: 40 },
    chimenea: { pos: [1.1, 3.4, 6], mira: [0, 2.8, .2], fov: 40 }, vesicula: { pos: [.5, .4, 5], mira: [0, 0, 0], fov: 40 }
  };
  const DE = { matraz: 'miller', electrodos: 'miller', chimenea: 'fuente', vesicula: 'protocelula' };
  const dicho = new Set(), AVISOS = { miller: 'Aparato de Miller–Urey (1953). Las moléculas se dibujan enormes y 14 días pasan con un control.', fuente: 'Escena iluminada con una lámpara: a cientos de metros no llega casi luz. Poros y moléculas, muy agrandados.', protocelula: 'Vesículas vistas en corte. El tamaño de las moléculas y la velocidad de crecimiento están muy exagerados.' };
  function ambientar() {
    const m = val.modo, a = AMB[m]; if (m === 'fuente') armarChimenea(); lab.visible = m === 'miller'; mar.visible = m === 'fuente'; micro.visible = m === 'protocelula';
    escena.environment = a.env; escena.environmentIntensity = a.int; escena.background = a.fondo; escena.fog = a.niebla;
    esc.bloom.strength = m === 'fuente' ? .45 : .34; esc.bloom.threshold = 1; esc.dof.uniforms.uAp.value = m === 'miller' ? .28 : .34; esc.fin.uniforms.uVin.value = m === 'fuente' ? .65 : .55; esc.fin.uniforms.uTinte.value.set(m === 'fuente' ? .93 : 1.02, 1, m === 'fuente' ? 1.06 : .98);
  }
  const avisa = () => { if (!dicho.has(val.modo)) { dicho.add(val.modo); avisar(AVISOS[val.modo], 7); } };
  function cambiar(m, mover) {
    if (m === val.modo || !INI[m]) return; val.modo = m; ambientar(); if (m === 'protocelula') sincronizarVis(.016, 0); avisa(); audio.efecto('burbuja');
    if (mover) esc.ir(INI[m], true);
    esc.fin.uniforms.uFade.value = .05;
    refrescar();
  }
  ambientar();

  const zonas = ray => { const l = val.modo === 'miller' ? zonasM : val.modo === 'fuente' ? zonasF : vis.filter(w => w.g.visible).map(w => w.z); return ray.intersectObjects(l, false)[0]?.object.userData.id; };
  const PUNTOS = {
    miller: [{ id: 'gases', n: 'Gases: CH₄, NH₃, H₂ y vapor', p: [SX - .75, SY + .7, .6], cam: 'electrodos' }, { id: 'chispa', n: 'Chispa eléctrica', p: [SX, SY - .04, .5], cam: 'electrodos' }, { id: 'caldo', n: 'Caldo', p: [FX - .45, FY - .5, .95], cam: 'matraz' }],
    fuente: [{ id: 'chimenea', n: 'Chimenea alcalina con poros', p: [WX - .85, WY + .95, .8], cam: 'chimenea' }],
    protocelula: [{ id: 'vesicula', n: 'Vesícula de membrana doble', p: () => { const w = enVis.values().next().value; return w ? [w.pos.x - .55, w.pos.y + .65, w.pos.z] : [0, -99, 0]; }, cam: 'vesicula' }]
  };

  // ═══════════ Estado y lecturas ═══════════
  const visibles = () => val.modo === 'protocelula' ? P.ves.length : 0;
  const estado = () => ({ ...val, aminoacidos: M.aminoacidos(val), concentracion: val.modo === 'fuente' ? M.concentracionPoros(val) : val.modo === 'protocelula' ? val.grasas : M.concentracion(val), color: M.color(val), vesiculas: visibles(), crecen: val.modo === 'protocelula' && M.creciendo(val.grasas, val.calor), dividen: P.divisiones, hierve: M.ebullicion(val.calor) > .5, vistos1953: M.vistos1953(val) });
  const pct = x => Math.round(x * 100) + ' %';
  function lecturas() {
    const s = estado();
    if (val.modo === 'miller') return [
      ['Agua del matraz', val.calor <= .15 ? 'no hierve: nada circula' : s.hierve ? 'hierve y el vapor circula' : 'apenas hierve'],
      ['Energía', val.chispa ? 'chispas encendidas' : 'sin chispas no hay reacción'],
      ['Con análisis de 2008', `${s.aminoacidos} tipos de aminoácidos`],
      ['Con papel, como en 1953', `${s.vistos1953} tipos`],
      ['Por ejemplo', s.vistos1953 ? M.NOMBRES.slice(0, s.vistos1953).join(', ') : 'ninguno todavía'],
      ['¿Es vida?', 'No: son piezas sueltas. El origen de la vida sigue abierto.']];
    if (val.modo === 'fuente') return [
      ['Agua de la chimenea', val.calor <= 0 ? 'sin flujo caliente' : val.calor < .4 ? 'tibia' : val.calor <= .8 ? 'caliente (como 40–90 °C)' : 'demasiado agitada'],
      ['Acumulación en los poros', pct(s.concentracion) + ' (ilustrativa)'],
      ['Por qué', 'Los poros retienen moléculas que en mar abierto se diluirían'],
      ['¿Nació aquí la vida?', 'Es una hipótesis; nadie lo ha demostrado']];
    return [
      ['Ácidos grasos', pct(val.grasas) + (val.grasas < M.UMBRAL ? ' · bajo el umbral' : s.crecen ? ' · sobran: crecen' : ' · forman vesículas')],
      ['Vesículas', val.calor > M.ROMPE ? '0: el calor las deshace' : String(s.vesiculas)],
      ['Corrientes del agua', val.calor < M.AGITA ? 'muy quietas: no se parten' : val.calor > M.ROMPE ? 'hirviendo' : 'suaves'],
      ['Divisiones', String(P.divisiones)],
      ['ARN de dentro', 'se reparte; aquí no se copia solo']];
  }
  function eje(g, w, h, xt, yt) { g.strokeStyle = 'rgba(160,190,255,.25)'; g.lineWidth = 1; g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; g.beginPath(); g.moveTo(24, 6); g.lineTo(24, h - 14); g.lineTo(w - 6, h - 14); g.stroke(); g.fillText(yt, 28, 12); g.fillText(xt, w - 8 - g.measureText(xt).width, h - 2); }
  const linea = (g, color, f, w, h) => { g.strokeStyle = color; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 100; i++) g[i ? 'lineTo' : 'moveTo'](24 + i / 100 * (w - 32), h - 14 - f(i / 100) * (h - 28)); g.stroke(); };
  const punto = (g, x, y, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(24 + x * (w - 32), h - 14 - y * (h - 28), 4, 0, 7); g.fill(); };
  const GRAF = {
    miller: { titulo: 'Tipos de aminoácidos según los días', leyenda: [['Análisis de 2008 (hasta 14)', '#ffb45a'], ['Papel de 1953 (hasta 5)', '#7de3ff']], dibujar(g, w, h) { eje(g, w, h, '14 días', '14 tipos'); const f = d => ({ ...val, dias: d * 14 }); linea(g, '#ffb45a', d => M.aminoacidos(f(d)) / 14, w, h); linea(g, '#7de3ff', d => M.vistos1953(f(d)) / 14, w, h); punto(g, val.dias / 14, M.aminoacidos(val) / 14, w, h); } },
    fuente: { titulo: 'Acumulación en los poros según el calor', leyenda: [['Con estos días (ilustrativa)', '#9dff80']], dibujar(g, w, h) { eje(g, w, h, 'calor →', 'acumulado'); linea(g, '#9dff80', k => M.concentracionPoros({ calor: k, dias: val.dias }), w, h); punto(g, val.calor, M.concentracionPoros(val), w, h); } },
    protocelula: { titulo: 'Vesículas según los ácidos grasos', leyenda: [['Al formarse', '#49c8ff'], ['Umbral', '#ffd24a']], dibujar(g, w, h) { eje(g, w, h, 'ácidos grasos →', '16 vesículas'); linea(g, '#49c8ff', x => M.inicial(x, val.calor) / 16, w, h); g.setLineDash([4, 4]); g.strokeStyle = '#ffd24a'; g.beginPath(); const x = 24 + M.UMBRAL * (w - 32); g.moveTo(x, 8); g.lineTo(x, h - 14); g.stroke(); g.setLineDash([]); punto(g, val.grasas, P.ves.length / 16, w, h); } }
  };

  let tArco = 0, fase = .1, nDiv = 0, tRefresco = 0, nivelPoro = M.concentracionPoros(val), colorK = M.color(val), sonado = -9, reloj = 0;
  const cc = C(0), c2 = C(0);
  function tono(k) { let i = 1; while (i < CALDO.length - 1 && k > CALDO[i][0]) i++; const [a, ca, oa] = CALDO[i - 1], [b, cb, ob] = CALDO[i], u = lim((k - a) / (b - a), 0, 1); cc.setRGB(...ca.map(x => x / 255), THREE.SRGBColorSpace); c2.setRGB(...cb.map(x => x / 255), THREE.SRGBColorSpace); cc.lerp(c2, u); caldoM.color.copy(cc); caldoM.emissive.copy(cc); caldoM.emissiveIntensity = .22; caldoM.opacity = mez(oa, ob, u); meniM.color.copy(cc).lerp(c2.set(0xffffff), .35); }
  tono(colorK);

  return {
    ambiente: 'volcan', valores: val, camaras,
    get puntos() { return PUNTOS[val.modo]; }, get grafica() { return GRAF[val.modo]; },
    controles: [{ id: 'modo', t: 'o', n: 'Escenario', op: [['miller', 'Miller–Urey'], ['fuente', 'Fuente hidrotermal'], ['protocelula', 'Protocélulas']] }, { id: 'chispa', t: 's', n: 'Chispas eléctricas' }, { id: 'calor', t: 'r', n: 'Calor', min: 0, max: 1, paso: .01, pct: 1 }, { id: 'dias', t: 'r', n: 'Días de experimento', min: 0, max: 14, paso: .5, u: 'días', d: 1 }, { id: 'grasas', t: 'r', n: 'Ácidos grasos en el agua', min: 0, max: 1, paso: .01, pct: 1 }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(k, v) {
      if (k === 'modo') { cambiar(v, true); return true; }
      if (k === 'reiniciar') { val.dias = 0; Object.assign(P, M.protocelulas()); M.ajustar(P, val); enVis.clear(); vis.forEach(w => w.id = -1); colorK = 0; nivelPoro = 0; pintarCro(); audio.efecto('burbuja'); return true; }
      if (k === 'chispa') { val.chispa = !!v; audio.efecto(val.chispa ? 'chispa' : 'clic'); fase = 0; if (val.chispa) trazarArco(); pintarCro(); return true; }
      if (k === 'calor') val.calor = lim(+v, 0, 1); else if (k === 'dias') val.dias = lim(+v, 0, 14); else if (k === 'grasas') val.grasas = lim(+v, 0, 1); else return;
      M.ajustar(P, val); if (k === 'dias' || k === 'calor') pintarCro();
      if (reloj - sonado > .18) { sonado = reloj; audio.efecto(k === 'calor' ? 'burbuja' : k === 'dias' ? 'gota' : 'toque'); }
      return true;
    },
    estado, lecturas,
    alIr(k) { if (DE[k]) cambiar(DE[k], false); },
    tocar(ray) { const id = zonas(ray); if (id) audio.efecto('burbuja'); return id; },
    sobre: ray => !!zonas(ray),
    tick(dt, t) {
      reloj = t; avisa();
      if (val.modo === 'miller') tickMiller(dt, t); else if (val.modo === 'fuente') tickFuente(dt, t); else {
        const nuevas = M.paso(P, dt, val); sincronizarVis(dt, t); nDiv += nuevas.length; motas2.userData.u.t.value = t; tickLibres(t);
        tRefresco -= dt; if (nDiv && tRefresco <= 0) { tRefresco = .4; nDiv = 0; refrescar(); }
      }
    }
  };

  function tickMiller(dt, t) {
    motas.userData.u.t.value = t; llama.material.uniforms.t.value = t;
    const k = val.calor, hv = M.ebullicion(k);
    llama.visible = k > .01; llama.scale.set(.6 + k * .7, .25 + k * .85, .6 + k * .7); llama.material.uniforms.a.value = .35 + k * .65; luzF.intensity = k * (7 + Math.sin(t * 13) * .6);
    colorK = mez(colorK, M.color(val), 1 - Math.exp(-dt * 3)); tono(colorK);
    const p = supG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), borde = 1 - Math.hypot(x, z) / rl; p.setY(i, (Math.sin(x * 11 + t * 9) * Math.cos(z * 13 - t * 7) * .035 + Math.sin(x * 23 - z * 19 + t * 15) * .015) * hv * lim(borde * 3, 0, 1)); } p.needsUpdate = true; supG.computeVertexNormals();
    const nb = Math.round(hv * (20 + k * 60));
    bs.forEach((b, i) => { b.u = (b.u + dt * b.v * (.4 + k * .9)) % 1; const yb = -rl * .88, y = yb + (NIV - yb) * b.u, w = Math.sqrt(Math.max(0, rl * rl - y * y)) * b.r; burb.setMatrixAt(i, matriz(FX + Math.cos(b.a) * w + Math.sin(t * 5 + i) * .02, FY + y, Math.sin(b.a) * w, 0, 0, 0, i < nb ? b.s * (.4 + b.u * .8) : 0)); }); burb.instanceMatrix.needsUpdate = true;
    const pv = vapor.geometry.attributes.position, nv = Math.round(hv * 150);
    vs.forEach((q, i) => { q.u = (q.u + dt * (.08 + k * .16)) % 1; if (i >= nv) return pv.setXYZ(i, 0, -99, 0); const c = rVapor.getPointAt(q.u); pv.setXYZ(i, c.x + Math.cos(q.a + t * 2) * q.r, c.y + Math.sin(q.a * 2 + t * 3) * q.r, c.z + Math.sin(q.a + t * 2) * q.r); }); pv.needsUpdate = true;
    for (let i = 0; i < 16; i++) { const u = (t * .35 + i / 16 + Math.sin(i * 7.3) * .02) % 1, y = SY - SR - .02 - u * u * (SY - SR - 1.25); gotas.setMatrixAt(i, matriz(SX + (i % 2 ? .05 : -.05) * (y < 3.6 ? 1 : 0), y, .02, 0, 0, 0, i < hv * 16 ? .5 : 0, i < hv * 16 ? .85 : 0, i < hv * 16 ? .5 : 0)); } gotas.instanceMatrix.needsUpdate = true;
    // gases en la esfera
    gases.forEach((gz, j) => { gz.d.forEach((q, i) => { const a = q.a + t * q.w * .35, b = q.b + Math.sin(t * .23 + q.g) * .4, r = q.r * SR * .94; gz.im.setMatrixAt(i, matriz(SX + Math.sin(b) * Math.cos(a) * r, SY + Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r, t * q.w + q.g, t * .7 * q.w, q.g, .78)); }); gz.im.instanceMatrix.needsUpdate = true; });
    // aminoácidos disueltos: aparecen en el matraz y en la trampa
    const na = Math.min(42, M.aminoacidos(val) * 3);
    as.forEach((q, i) => { let x, y, z, s = .52; if (i % 5 === 4) { x = .25 + (i % 2) * (SX - .25); y = .8 + q.h * .35; z = .05; s = .36; } else { y = FY - .82 + q.h * .7 + Math.sin(t * 1.2 + q.g) * .05; const w = Math.sqrt(Math.max(0, rl * rl - (y - FY) ** 2)) * .88, a = q.a + t * .25 * (.4 + hv) * (q.w > 0 ? 1 : -1); x = FX + Math.cos(a) * q.r * w; z = Math.sin(a) * q.r * w; } aa.setMatrixAt(i, matriz(x, y, z, t * q.w, t * .6 + q.g, q.g, i < na ? s : 0)); }); aa.instanceMatrix.needsUpdate = true;
    // chispa: descargas suaves, como mucho 1.7 por segundo
    let g = 0; if (val.chispa) { fase += dt; if (fase > .6) { fase = 0; if (!esc.quieto) trazarArco(); } g = esc.quieto ? .55 : fase < .06 ? fase / .06 : Math.exp(-(fase - .06) * 4.2); }
    arcoN.visible = arcoA.visible = val.chispa; arcoN.material.opacity = .45 + g * .55; arcoA.material.opacity = .14 + g * .22; piloto.material.emissiveIntensity = val.chispa ? 2.5 : 0;
    corona.forEach((s, i) => { s.visible = val.chispa; s.material.opacity = i < 2 ? .35 + g * .45 : .05 + g * .16; }); luzC.intensity = val.chispa ? 2 + g * 9 : 0;
      }

  function tickFuente(dt, t) {
    marDomo.material.uniforms.t.value = t; nieve.userData.u.t.value = t * .4;
    const k = val.calor; nivelPoro = mez(nivelPoro, M.concentracionPoros(val), 1 - Math.exp(-dt * 3)); const n = nivelPoro;
    mp.forEach((q, i) => { const p = q.p, r = p[3] * .55 * q.r, a = q.a + t * q.w * (.5 + k), s = q.orden < .06 + n * .94 ? (.55 + q.w * .55) * (1 + n * .3) : 0; molP.setMatrixAt(i, matriz(p[0] + Math.cos(a) * r, p[1] + Math.sin(a * 1.3 + q.b) * r, ZC - .025 + Math.sin(a + q.b) * .03, 0, 0, 0, s)); }); molP.instanceMatrix.needsUpdate = true;
    halos.forEach((s, i) => s.material.opacity = n * .07 * (1 + Math.sin(t * 1.6 + i) * .2)); luzV.intensity = 1 + k * 2 + n * 2.5;
    const pp = pluma.geometry.attributes.position;
    pl.forEach((q, i) => { q.u = (q.u + dt * q.v * (.04 + k * .14)) % 1; const [bx, by, bz, f] = q.b, h = q.u * 3.6 * f * (.4 + k), w = .08 + q.u * .9 * f; pp.setXYZ(i, bx + Math.cos(q.a + t * .7 + q.u * 5) * w * q.r + Math.sin(t * .5 + q.u * 7) * q.u * .3, by + h, bz + Math.sin(q.a + t * .6 + q.u * 4) * w * q.r); }); pp.needsUpdate = true; pluma.material.opacity = .02 + k * .17;
    const pc = chorro.geometry.attributes.position;
    for (let i = 0; i < 140; i++) { const u = (i / 140 * 9.7 + t * (.03 + k * .16)) % 1, col = i % 5, x = WX - .7 + col * .35 + Math.sin(u * 14 + col * 2) * .13, medio = Math.sqrt(Math.max(0, 1 - ((x - WX) / WA) ** 2)) * WB * .93; pc.setXYZ(i, x, WY - medio + u * medio * 2, ZC + .04); } pc.needsUpdate = true; chorro.material.opacity = k * .8;
    const pb = burbH.geometry.attributes.position;
    for (let i = 0; i < 90; i++) { const u = (i * .137 + t * (.07 + (i % 7) * .012)) % 1, b = bocas[i % 4]; pb.setXYZ(i, b[0] + Math.sin(i * 7 + u * 9) * .12 * (1 + u), i < k * 90 ? b[1] + u * 4 : -99, b[2] + Math.cos(i * 5 + u * 8) * .12); } pb.needsUpdate = true;
  }

  function tickLibres(t) {
    const n = Math.round(val.grasas * 300), hierve = val.calor > M.ROMPE;
    ls.forEach((q, i) => { const a = t * (.12 + val.calor * .5) * (q.w > 0 ? 1 : -1) + q.g; libres.setMatrixAt(i, m4.compose(a0.set(q.x + Math.sin(a) * .5, q.y + Math.cos(a * 1.3) * .4, q.z), q4.setFromAxisAngle(q.r, t * q.w * (1 + val.calor * 3) + q.g), ve.setScalar(i < (hierve ? 300 : n) ? 1 : 0))); }); libres.instanceMatrix.needsUpdate = true;
    const act = [...enVis.values()], nm = act.length && M.creciendo(val.grasas, val.calor) ? Math.round((val.grasas - M.CRECE) * 40) + 4 : 0;
    ms.forEach((q, i) => { const u = (q.u + t * .22) % 1, w = act[i % Math.max(1, act.length)]; if (i >= nm || !w) return mics.setMatrixAt(i, matriz(0, -99, 0)); const a = q.a + i, d = RV * (1.12 + Math.abs(Math.cos(a - w.giro)) * (w.a - 1) * .9 + (1 - u) * 1.9); mics.setMatrixAt(i, matriz(w.pos.x + Math.cos(a) * d, w.pos.y + Math.sin(a) * d, w.pos.z + q.b * (1 - u) * 2 + .1, t + i, t * .7, 0, suave(0, .25, u) * suave(1, .8, u))); }); mics.instanceMatrix.needsUpdate = true;
  }
}
