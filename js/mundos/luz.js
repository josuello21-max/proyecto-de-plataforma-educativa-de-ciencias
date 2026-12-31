// Cuarto oscuro de óptica: disco con transportador, banco con vela y lente, y prisma que abre el espectro.
import { lim, mez, fmt, lienzo, detallar, texturaPunto, azar, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import * as O from '../modelos/luz.js';

const R = O.RAD, YD = 1.5, SX = .09, SY = .2, AY = 2.95, HV = 5, FIN = 65, APER = 1.35, EXAG = 4, YP = 1.5, DP = 4.2;
const FI = -47 * R, cf = Math.cos(FI), sf = Math.sin(FI); // giro del montaje del prisma
const NOMBRES = { espejo: 'Espejo plano', refraccion: 'Refracción', lente: 'Lente convergente', prisma: 'Prisma' };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const laton = std(0xd1a957, { metalness: 1, roughness: .26 }), latonM = std(0x9c7a3a, { metalness: 1, roughness: .45 }), acero = std(0xcfd4da, { metalness: 1, roughness: .2 }), negro = new THREE.MeshPhysicalMaterial({ color: 0x17181c, roughness: .38, metalness: .5, clearcoat: .6 });
  const madera = detallar(std(0x3b2214, { roughness: .36 }), { escala: 1, estirar: [.5, 3, 5], relieve: .02, color2: 0x1c0f08, contraste: 1.6, extra: 'diffuseColor.rgb*=.8+.2*sin((vObj.z*9.+fbm(vObj*vec3(.6,1.,3.))*9.)*3.);' });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const grupo = (padre = escena) => { const g = new THREE.Group(); padre.add(g); return g; };
  const invisible = new THREE.MeshBasicMaterial({ visible: false });

  // ——— Cuarto oscuro ———
  escena.background = new THREE.Color(0x07080c);
  escena.environment = esc.entorno({ arriba: 0x2a3550, abajo: 0x140d09, luces: [[-12, 9, 6, 6, 7, 0xffe3b8, 7], [13, 6, 2, 3, 9, 0x9fc4ff, 5], [2, 14, -2, 10, 3, 0xffffff, 3], [3, 4, 14, 12, 1.2, 0xfff2dd, 2]], fuerza: .8 });
  escena.environmentIntensity = .7;
  esc.bloom.strength = .45; esc.bloom.radius = .5; esc.bloom.threshold = .95; esc.dof.uniforms.uAp.value = .22;
  const sol = new THREE.DirectionalLight(0xffdcae, 1.5); sol.position.set(-6, 11, 6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 30 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0x7fa8ff, .7); contra.position.set(8, 5, -7);
  escena.add(sol, contra, new THREE.HemisphereLight(0x42557a, 0x1a1008, .55));
  const mesa = pon(new THREE.BoxGeometry(22, .4, 11), madera, 0, -.2, -.5); mesa.castShadow = false;
  const muro = pon(new THREE.PlaneGeometry(60, 30), detallar(std(0x131a22, { roughness: .95 }), { escala: .5, relieve: .05, color2: 0x0b0f15, contraste: 1 }), 0, 6, -10); muro.castShadow = false;
  // pizarra con el dibujo de Snell y repisa con frascos, apenas visibles
  const pizarra = lienzo(1024, 640, (g, w, h) => {
    g.fillStyle = '#101c18'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = 'rgba(225,235,225,.75)'; g.lineWidth = 4; g.font = '600 52px Figtree,sans-serif';
    g.fillText('n₁ · sen θ₁ = n₂ · sen θ₂', 60, 90); g.fillText('1/f = 1/d + 1/dᵢ', 60, 180);
    const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    L(520, 430, 960, 430); g.setLineDash([14, 12]); L(740, 230, 740, 620); g.setLineDash([]); L(590, 260, 740, 430); L(740, 430, 820, 600); L(90, 440, 460, 440); g.beginPath(); g.ellipse(270, 440, 22, 130, 0, 0, 7); g.stroke(); L(120, 360, 270, 360); L(270, 360, 440, 560);
  });
  const pz = pon(new THREE.PlaneGeometry(7, 4.4), std(0xffffff, { map: pizarra, roughness: .9 }), -6.5, 5.4, -9.9);
  for (const [w, h, x, y] of [[7.4, .18, -6.5, 7.7], [7.4, .18, -6.5, 3.1], [.18, 4.8, -10.1, 5.4], [.18, 4.8, -2.9, 5.4]]) pon(new THREE.BoxGeometry(w, h, .15), madera, x, y, -9.85);
  pon(new THREE.BoxGeometry(8, .16, 1.2), madera, 6, 4.2, -9.4);
  const Ra = azar(3); for (let x = 2.6; x < 9.8; x += .8 + Ra() * .5) { const h = .5 + Ra() * .9, r = .2 + Ra() * .18; pon(torno([[0, 0], [r, 0], [r, h * .7], [r * .4, h * .9], [r * .4, h], [r * .52, h + .1], [0, h + .1]], 24), new THREE.MeshPhysicalMaterial({ color: [0x1f5f85, 0x8a3a1c, 0x2f6b45, 0x8d6a15, 0x4a2f66][Math.floor(Ra() * 5)], roughness: .15, clearcoat: 1, transparent: true, opacity: .85 }), x, 4.28, -9.4); }

  // ——— Humo ———
  const reloj = { value: 0 };
  const manchaHumo = lienzo(256, 256, (g) => { const r = azar(11); for (let i = 0; i < 90; i++) { const x = 128 + (r() - .5) * 150, y = 128 + (r() - .5) * 110, rr = 14 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.11)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } });
  const volutas = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: manchaHumo, color: 0x8ea0c0, transparent: true, depthWrite: false, opacity: .06, rotation: i })); s.scale.setScalar(2.4 + (i % 5) * .5); s.userData.b = [(Ra() - .5) * 10, 1 + Ra() * 2, (Ra() - .5) * 5 - .5]; escena.add(s); return s; });
  const motas = polvo(420, [11, 4, 6], 0xbfd0ff, .016, .5); escena.add(motas);

  // ——— Haces de luz visibles en el humo ———
  const plano = new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0);
  const materialHaz = (trazos) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { A: { value: V() }, B: { value: V() }, c: { value: new THREE.Color() }, k: { value: 1 }, w: { value: .2 }, t: reloj, tr: { value: trazos ? 1 : 0 } },
    vertexShader: 'uniform vec3 A,B;uniform float w;varying vec3 q;varying float s,u;void main(){vec3 p=mix(A,B,uv.x);vec3 l=cross(B-A,cameraPosition-p);l/=max(length(l),1e-5);p+=l*position.y*w;q=p;s=position.y*2.;u=uv.x*length(B-A);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform vec3 c;uniform float k,t,tr;varying vec3 q;varying float s,u;${GLSL_RUIDO}
      void main(){float h=fbm(q*2.4+vec3(t*.13,-t*.22,t*.08));float nu=exp(-s*s*38.),al=exp(-s*s*4.5)*.2;float v=nu*(.75+.5*h)+al*smoothstep(.2,.8,h)*2.;
      if(tr>0.)v*=step(.45,fract(u*4.));gl_FragColor=vec4(c*v*k,1.);}`
  });
  const bolsa = (padre, trazos) => {
    const l = []; let n = 0;
    return {
      limpiar() { n = 0; l.forEach(m => m.visible = false); },
      poner(a, b, color, k = 1, w = .2) {
        let m = l[n]; if (!m) { m = new THREE.Mesh(plano, materialHaz(trazos)); m.frustumCulled = false; m.renderOrder = 6; padre.add(m); l.push(m); }
        n++; const u = m.material.uniforms; u.A.value.copy(a); u.B.value.copy(b); u.c.value.set(color); u.k.value = k; u.w.value = w; m.visible = k > .004;
      }
    };
  };
  const chispa = (padre, color, tam) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); s.renderOrder = 7; padre.add(s); return s; };
  const etiqueta = (padre, color = '#fff', tam = .34) => {
    const t = lienzo(768, 128, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(tam * 6, tam, 1); s.renderOrder = 9; padre.add(s); let antes;
    s.texto = (x) => { if (x === antes) return; antes = x; const { g } = t.userData; g.clearRect(0, 0, 768, 128); g.font = '700 70px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(x, 384, 66, 750); g.fillStyle = color; g.fillText(x, 384, 66, 750); t.needsUpdate = true; };
    return s;
  };

  // ——— Fuente: láser de latón ———
  function laser() {
    const g = new THREE.Group(), x = (m) => m.rotateZ(-Math.PI / 2);
    pon(x(torno([[0, -.62], [.14, -.62], [.17, -.58], [.17, -.5], [.2, -.48], [.2, .3], [.23, .32], [.23, .5], [.17, .52], [.13, .6], [.06, .6], [.06, .55], [0, .55]], 36)), laton, 0, 0, 0, g);
    for (let i = 0; i < 6; i++) pon(new THREE.TorusGeometry(.203, .018, 8, 36).rotateY(Math.PI / 2), negro, -.34 + i * .085, 0, 0, g);
    pon(new THREE.CylinderGeometry(.05, .05, .02, 20).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .5, .3) }), .556, 0, 0, g);
    pon(new THREE.CylinderGeometry(.05, .05, .1, 12), negro, -.1, .22, 0, g);
    const z = new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, .7), invisible); g.add(z); g.userData.zona = z; return g;
  }

  // ——— Estación del disco óptico ———
  const disco = grupo();
  pon(torno([[0, 0], [1.7, 0], [1.75, .12], [1.2, .22], [.5, .3], [.34, .42], [.3, .8], [.55, .88], [0, .9]], 64), negro, 0, 0, 0, disco);
  pon(new THREE.TorusGeometry(1.5, .045, 12, 80).rotateX(Math.PI / 2), laton, 0, .17, 0, disco);
  const cara = lienzo(2048, 2048, (g, w) => {
    const c = w / 2, r = w / 2; g.fillStyle = '#1b2029'; g.fillRect(0, 0, w, w); g.translate(c, c);
    g.strokeStyle = 'rgba(232,205,140,.95)'; g.fillStyle = '#f3dfae'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const rr of [.97, .86, .72]) { g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r * rr, 0, 7); g.stroke(); }
    for (let a = 0; a < 360; a++) { const t = a * R, l = a % 10 === 0 ? .08 : a % 5 === 0 ? .06 : .032; g.lineWidth = a % 10 === 0 ? 6 : 3; g.beginPath(); g.moveTo(Math.cos(t) * r * .97, Math.sin(t) * r * .97); g.lineTo(Math.cos(t) * r * (.97 - l), Math.sin(t) * r * (.97 - l)); g.stroke(); }
    g.font = '700 54px Figtree,sans-serif';
    for (let a = 0; a < 360; a += 10) { const t = a * R, m = a % 180; g.save(); g.translate(Math.cos(t) * r * .815, Math.sin(t) * r * .815); g.rotate(t + Math.PI / 2); g.fillText(m <= 90 ? m : 180 - m, 0, 0); g.restore(); }
    g.setLineDash([26, 18]); g.lineWidth = 5; g.strokeStyle = 'rgba(220,230,255,.75)'; g.beginPath(); g.moveTo(-r * .72, 0); g.lineTo(r * .72, 0); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(220,230,255,.35)'; g.beginPath(); g.moveTo(0, -r * .72); g.lineTo(0, r * .72); g.stroke();
    g.fillStyle = 'rgba(220,230,255,.8)'; g.font = '600 46px Figtree,sans-serif'; g.fillText('NORMAL', -r * .55, 40);
  });
  pon(new THREE.CylinderGeometry(3, 2.95, .26, 96), latonM, 0, 1.05, 0, disco);
  const tapa = pon(new THREE.CircleGeometry(2.94, 96).rotateX(-Math.PI / 2), std(0xffffff, { map: cara, roughness: .55, metalness: .15, emissive: 0xffffff, emissiveMap: cara, emissiveIntensity: .1 }), 0, 1.182, 0, disco); tapa.castShadow = false;
  pon(new THREE.TorusGeometry(2.98, .075, 16, 128).rotateX(Math.PI / 2), laton, 0, 1.18, 0, disco);
  for (let i = 0; i < 120; i++) { const a = i / 120 * 6.2832; pon(new THREE.BoxGeometry(.05, .2, .03), laton, Math.sin(a) * 3.01, 1.02, Math.cos(a) * 3.01, disco).rotation.y = a; }
  // brazo giratorio del láser
  const brazo = grupo(disco), las = laser(); disco.add(las);
  pon(new THREE.BoxGeometry(3.75, .13, .3), negro, 1.87, .72, 0, brazo); pon(new THREE.CylinderGeometry(.085, .085, .9, 16), acero, 3.6, 1.1, 0, brazo);
  pon(torno([[0, 0], [.16, 0], [.16, .08], [.08, .14], [0, .14]], 24), laton, 3.6, .52, 0, brazo);
  // semicírculo de vidrio
  const semi = grupo(disco), forma = new THREE.Shape(); forma.moveTo(0, -1.3); forma.absarc(0, 0, 1.3, -Math.PI / 2, Math.PI / 2); forma.lineTo(0, -1.3);
  const gs = new THREE.ExtrudeGeometry(forma, { depth: .46, bevelEnabled: false, curveSegments: 72 }).rotateX(-Math.PI / 2).translate(0, 1.19, 0);
  const vs = vidrio(0x9fe0ff, .16); const bloque = pon(gs, vs, 0, 0, 0, semi); bloque.castShadow = false; bloque.renderOrder = 4;
  const filo = new THREE.LineBasicMaterial({ color: new THREE.Color(.35, .75, 1), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }); const lf = new THREE.LineSegments(new THREE.EdgesGeometry(gs, 25), filo); semi.add(lf);
  const tinte = new THREE.MeshBasicMaterial({ color: 0x2a86b8, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false });
  const tapaV = pon(new THREE.ShapeGeometry(forma, 72).rotateX(-Math.PI / 2), tinte, 0, 1.652, 0, semi); tapaV.castShadow = tapaV.receiveShadow = false;
  // espejo plano sobre soporte de latón
  const espejo = grupo(disco);
  pon(new THREE.BoxGeometry(.04, .52, 2.5), std(0xf4f8ff, { metalness: 1, roughness: .05, emissive: 0x5a6a80, envMapIntensity: 3 }), .03, 1.46, 0, espejo);
  pon(new THREE.BoxGeometry(.14, .62, 2.62), laton, .12, 1.48, 0, espejo); pon(new THREE.BoxGeometry(.34, .1, 2.7), negro, .12, 1.23, 0, espejo);
  for (const z of [-1.34, 1.34]) pon(torno([[0, 0], [.1, 0], [.1, .62], [.05, .72], [0, .74]], 20), laton, .12, 1.18, z, espejo);
  const zonaMedio = new THREE.Mesh(new THREE.BoxGeometry(1.4, .7, 2.6), invisible); zonaMedio.position.set(.6, 1.45, 0); disco.add(zonaMedio);
  const hz = bolsa(disco), golpe = chispa(disco, 0xff5030, .5), golpe2 = chispa(disco, 0xff5030, .35);
  const arco = (color) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color })); disco.add(m); m.poner = (a0, a1, r) => { m.geometry.dispose(); m.visible = Math.abs(a1 - a0) > .01; if (!m.visible) return; m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = mez(a0, a1, i / 23); return V(Math.cos(a) * r, 1.2, Math.sin(a) * r); })), 40, .022, 6); }; return m; };
  const arcoI = arco(0xffc83a), arcoR = arco(0x55ddff), arcoL = arco(0xff4a30), etI = etiqueta(disco, '#ffd45e'), etR = etiqueta(disco, '#7de8ff'), etL = etiqueta(disco, '#ffae96'), etTot = etiqueta(disco, '#ff8a6a', .42), etMedio = etiqueta(disco, '#bfe6ff', .36);

  // ——— Banco óptico con vela y lente ———
  const banco = grupo(), X0 = -5.9, X1 = 6.3;
  for (const z of [-.3, .3]) pon(new THREE.CylinderGeometry(.075, .075, X1 - X0, 20).rotateZ(Math.PI / 2), acero, (X0 + X1) / 2, .62, z, banco);
  for (const x of [X0, X1]) { pon(new THREE.BoxGeometry(.4, .62, 1.3), negro, x, .31, 0, banco); pon(new THREE.BoxGeometry(.44, .12, .9), laton, x, .66, 0, banco); }
  const reg = lienzo(4096, 112, (g, w, h) => { g.fillStyle = '#b99449'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1307'; g.font = '700 46px Figtree,sans-serif'; g.textAlign = 'center'; const px = x => (x - X0) / (X1 - X0) * w; for (let c = -65; c <= 70; c++) { const x = px(c * SX); if (x < 0 || x > w) continue; g.fillRect(x - 2, 0, 4, c % 10 === 0 ? 52 : c % 5 === 0 ? 38 : 22); if (c % 10 === 0) g.fillText(Math.abs(c), x, 96); } });
  const regla = pon(new THREE.PlaneGeometry(X1 - X0, .34), std(0xffffff, { map: reg, metalness: .55, roughness: .38, emissive: 0xffffff, emissiveMap: reg, emissiveIntensity: .06 }), (X0 + X1) / 2, .36, .68, banco); regla.rotation.x = -.5;
  const carro = () => { const g = grupo(banco); pon(new THREE.BoxGeometry(.5, .24, .98), negro, 0, .72, 0, g); pon(new THREE.CylinderGeometry(.09, .09, .14, 16).rotateX(Math.PI / 2), laton, 0, .72, .55, g); pon(new THREE.BoxGeometry(.035, .26, .02), std(0xff5a3a, { emissive: 0xff3010, emissiveIntensity: 1.2 }), 0, .57, .62, g); return g; };
  const poste = (g, y1) => { const h = y1 - .82; pon(new THREE.CylinderGeometry(.065, .065, h, 14), acero, 0, .82 + h / 2, 0, g); pon(new THREE.CylinderGeometry(.11, .11, .12, 16), laton, 0, .9, 0, g); };
  // vela: de la altura del eje (base) a la punta de la llama = altura del objeto
  const cVela = carro(); poste(cVela, AY);
  pon(torno([[0, -.14], [.1, -.13], [.34, -.03], [.36, .01], [.3, .01], [.12, -.04], [0, -.04]], 40), laton, 0, AY, 0, cVela);
  const cera = new THREE.MeshPhysicalMaterial({ color: 0xe9dcc0, roughness: .45, clearcoat: .4, emissive: 0x6a3a10, emissiveIntensity: .35 });
  pon(torno([[0, -.04], [.15, -.04], [.145, .5], [.15, .54], [.12, .56], [.04, .535], [0, .53]], 32), cera, 0, AY, 0, cVela);
  for (const [a, l] of [[.4, .2], [2.1, .32], [4.4, .14]]) pon(new THREE.CapsuleGeometry(.028, l, 4, 8), cera, Math.sin(a) * .145, AY + .53 - l / 2, Math.cos(a) * .145, cVela);
  pon(new THREE.CylinderGeometry(.012, .012, .1, 8), std(0x151008), 0, AY + .59, 0, cVela);
  const llama = pon(torno([[0, 0], [.055, .02], [.095, .09], [.085, .17], [.05, .28], [.015, .39], [0, .43]], 28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: reloj }, vertexShader: 'uniform float t;varying float y;varying vec3 n,v;void main(){vec3 p=position;y=p.y/.43;p.x+=sin(t*9.+p.y*14.)*.014*y+sin(t*4.3)*.012*y*y;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(p,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float y;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));vec3 c=mix(vec3(.15,.3,1.),mix(vec3(4.2,2.7,1.),vec3(2.8,.95,.12),smoothstep(.35,.95,y)),smoothstep(.02,.25,y));gl_FragColor=vec4(c,pow(f,1.3)*(1.-smoothstep(.85,1.,y)));}' }), 0, AY + .57, 0, cVela); llama.castShadow = false;
  const haloV = chispa(cVela, 0xff9a30, 1.5); haloV.position.set(0, AY + .75, 0); haloV.material.opacity = .28;
  const luzV = new THREE.PointLight(0xffa550, 9, 9, 1.8); luzV.position.set(0, AY + .8, .25); cVela.add(luzV);
  const zonaVela = new THREE.Mesh(new THREE.BoxGeometry(.9, 2.4, .9), invisible); zonaVela.position.y = AY - .1; cVela.add(zonaVela);
  // lente biconvexa en aro de latón
  const cLente = carro(); poste(cLente, AY - APER - .05);
  const lente = new THREE.Mesh(new THREE.BufferGeometry(), vidrio(0x8fd8ff, .3)); lente.position.y = AY; lente.renderOrder = 5; cLente.add(lente);
  pon(new THREE.TorusGeometry(APER + .07, .08, 18, 90).rotateY(Math.PI / 2), laton, 0, AY, 0, cLente);
  const filoL = new THREE.Line(new THREE.BufferGeometry(), filo); filoL.position.y = AY; cLente.add(filoL);
  function formarLente(f) {
    const t = mez(.36, .1, (f - 5) / 15), rc = (APER * APER + t * t) / (2 * t), perfil = []; // dos casquetes esféricos
    for (let i = 0; i <= 24; i++) { const r = APER * i / 24; perfil.push([r, -(Math.sqrt(rc * rc - r * r) - (rc - t))]); }
    for (let i = 23; i >= 0; i--) { const r = APER * i / 24; perfil.push([r, Math.sqrt(rc * rc - r * r) - (rc - t)]); }
    lente.geometry.dispose(); lente.geometry = torno(perfil, 72).rotateZ(-Math.PI / 2);
    filoL.geometry.setFromPoints(perfil.map(([r, x]) => V(x, r, 0)).concat(perfil.map(([r, x]) => V(-x, -r, 0)).reverse()));
  }
  // pantalla con marco de latón, algo girada hacia quien mira
  const cPan = carro(); poste(cPan, AY - 2.05);
  const giro = grupo(cPan); giro.position.y = AY; giro.rotation.y = .7;
  const uImg = { tex: { value: null }, m: { value: -1 }, b: { value: 0 }, k: { value: 1 }, t: reloj };
  uImg.tex.value = lienzo(256, 384, (g, w, h) => {
    const r = g.createRadialGradient(128, 70, 4, 128, 70, 100); r.addColorStop(0, 'rgba(255,170,60,.55)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    const c = g.createLinearGradient(70, 0, 186, 0); c.addColorStop(0, '#8d7a58'); c.addColorStop(.45, '#f1e3c2'); c.addColorStop(1, '#85704c'); g.fillStyle = c; g.beginPath(); g.roundRect(86, 180, 84, 188, 14); g.fill(); g.beginPath(); g.roundRect(100, 184, 14, 58, 7); g.fill();
    g.fillStyle = '#b99449'; g.beginPath(); g.ellipse(128, 368, 92, 15, 0, 0, 7); g.fill(); g.strokeStyle = '#2a1a08'; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 182); g.lineTo(128, 150); g.stroke();
    g.fillStyle = '#ffb030'; g.beginPath(); g.moveTo(128, 4); g.bezierCurveTo(146, 60, 185, 90, 170, 130); g.bezierCurveTo(158, 166, 98, 166, 86, 130); g.bezierCurveTo(72, 92, 116, 62, 128, 4); g.fill();
    g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(128, 122, 22, 36, 0, 0, 7); g.fill(); g.fillStyle = '#6a8cff'; g.beginPath(); g.ellipse(128, 152, 20, 9, 0, 0, 7); g.fill();
  });
  pon(new THREE.BoxGeometry(.06, 4.1, 2.7), std(0xd8d6cf, { roughness: .9, color: 0x45443f }), .05, 0, 0, giro);
  for (const [h, w, y, z] of [[.1, 2.86, 2.07, 0], [.1, 2.86, -2.07, 0], [4.2, .1, 0, 1.39], [4.2, .1, 0, -1.39]]) pon(new THREE.BoxGeometry(.12, h, w), laton, .05, y, z, giro);
  const imagen = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 4).rotateY(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uImg, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 p;void main(){p=vec2(position.z,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tex;uniform float m,b,k,t;varying vec2 p;
    void main(){vec3 s=vec3(0.);for(int i=0;i<32;i++){float f=float(i),r=sqrt((f+.5)/32.)*b,a=f*2.39996;vec2 q=p+vec2(cos(a),sin(a))*r;
      vec2 u=vec2(q.x/(m*.667)+.5,q.y/m);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 c=texture2D(tex,u);s+=c.rgb*c.a;}}
      gl_FragColor=vec4(s/32.*k*(1.+.05*sin(t*11.)),1.);}`
  })); imagen.position.x = 0; imagen.renderOrder = 6; giro.add(imagen);
  const etFoco = ['2F', 'F', 'F′', '2F′'].map(n => { const e = etiqueta(banco, '#ffd98a', .34); e.texto(n); const p = pon(torno([[0, 0], [.05, 0], [.05, .03], [.02, .06], [.02, .34], [.05, .38], [0, .42]], 16), laton, 0, .7, .0, banco); const c = chispa(banco, 0xffc860, .22); return { e, p, c }; });
  const ejeG = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(X0, AY, 0), V(X1, AY, 0)]), new THREE.LineDashedMaterial({ color: 0x8fa4c8, dashSize: .2, gapSize: .14, transparent: true, opacity: .55 })); ejeG.computeLineDistances(); banco.add(ejeG);
  const hl = bolsa(banco), hv = bolsa(banco, true);
  const fantasma = new THREE.Mesh(new THREE.PlaneGeometry(.667, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ map: uImg.tex.value, color: 0x8fb8ff, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); banco.add(fantasma);
  const etImg = etiqueta(banco, '#ffffff', .4), etD = etiqueta(banco, '#ffd45e', .36), etDi = etiqueta(banco, '#7de8ff', .36);

  // ——— Prisma, fuente de luz blanca y pantalla ———
  const mesaP = grupo(), W = (mx, my, y = YP) => V(cf * mx - sf * my, y, sf * mx + cf * my);
  pon(torno([[0, 0], [1.5, 0], [1.55, .14], [.55, .3], [.28, .45], [.25, .62], [1.5, .68], [1.52, .84], [0, .84]], 72), negro, 0, 0, 0, mesaP);
  const grad = lienzo(1024, 1024, (g, w) => { g.translate(512, 512); g.fillStyle = '#1b2029'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill(); g.strokeStyle = '#e8cd8c'; for (let a = 0; a < 360; a += 2) { g.lineWidth = a % 10 ? 2 : 5; g.beginPath(); const t = a * R; g.moveTo(Math.cos(t) * 500, Math.sin(t) * 500); g.lineTo(Math.cos(t) * (a % 10 ? 470 : 440), Math.sin(t) * (a % 10 ? 470 : 440)); g.stroke(); } });
  pon(new THREE.CircleGeometry(1.46, 72).rotateX(-Math.PI / 2), std(0xffffff, { map: grad, roughness: .5, metalness: .2 }), 0, .842, 0, mesaP).castShadow = false;
  pon(new THREE.TorusGeometry(1.5, .05, 12, 90).rotateX(Math.PI / 2), laton, 0, .84, 0, mesaP);
  const P = O.prisma(1), fp = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(cf * x - sf * y, -(sf * x + cf * y))));
  const gp = new THREE.ExtrudeGeometry(fp, { depth: 1.25, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .85, 0);
  const prismaM = pon(gp, vidrio(0x8fd4ff, .28), 0, 0, 0, mesaP); prismaM.castShadow = false; prismaM.renderOrder = 4;
  const tinteP = new THREE.MeshBasicMaterial({ color: 0x2a86b8, transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  pon(new THREE.ShapeGeometry(fp).rotateX(-Math.PI / 2), tinteP, 0, 2.102, 0, mesaP).castShadow = false; const lp = new THREE.LineSegments(new THREE.EdgesGeometry(gp, 20), filo); mesaP.add(lp);
  const lampara = grupo(mesaP);
  pon(new THREE.CylinderGeometry(.34, .34, .9, 40).rotateZ(Math.PI / 2), laton, -.4, 0, 0, lampara);
  for (let i = 0; i < 5; i++) pon(new THREE.TorusGeometry(.345, .025, 8, 40).rotateY(Math.PI / 2), negro, -.72 + i * .1, 0, 0, lampara);
  pon(new THREE.CylinderGeometry(.22, .34, .22, 40).rotateZ(Math.PI / 2), negro, .16, 0, 0, lampara);
  pon(new THREE.BoxGeometry(.06, .62, .62), negro, .32, 0, 0, lampara);
  pon(new THREE.BoxGeometry(.02, .42, .045), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.4) }), .355, 0, 0, lampara);
  pon(new THREE.SphereGeometry(.34, 32, 16, 0, 6.3, 0, Math.PI / 2).rotateZ(Math.PI / 2), laton, -.85, 0, 0, lampara);
  const zonaLamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, .9, .9), invisible); zonaLamp.position.x = -.3; lampara.add(zonaLamp);
  const pie = grupo(mesaP); pon(new THREE.CylinderGeometry(.08, .08, 1.1, 14), acero, 0, .62, 0, pie); pon(torno([[0, 0], [.5, 0], [.52, .1], [.14, .2], [0, .2]], 32), negro, 0, 0, 0, pie);
  const lienzoE = lienzo(1024, 1, () => { });
  const pantallaP = grupo(mesaP);
  pon(new THREE.BoxGeometry(4.2, 2.3, .08), std(0x3d3e42, { roughness: .95 }), 0, 0, -.06, pantallaP);
  for (const [w, h, x, y] of [[4.36, .1, 0, 1.18], [4.36, .1, 0, -1.18], [.1, 2.4, 2.14, 0], [.1, 2.4, -2.14, 0]]) pon(new THREE.BoxGeometry(w, h, .14), laton, x, y, -.04, pantallaP);
  for (const x of [-1.7, 1.7]) { pon(new THREE.CylinderGeometry(.07, .07, .6, 12), acero, x, -1.4, -.06, pantallaP); pon(new THREE.BoxGeometry(.6, .12, .8), negro, x, -1.44, -.06, pantallaP); }
  const espectro = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tex: { value: lienzoE } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tex;varying vec2 u;void main(){float a=smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y);float l=smoothstep(.34,.0,abs(u.y-.5))*.5+.75;gl_FragColor=vec4(texture2D(tex,vec2(u.x,.5)).rgb*a*l*1.5,1.);}' })); espectro.renderOrder = 6; pantallaP.add(espectro);
  const hp = bolsa(mesaP), brillos = [chispa(mesaP, 0xffffff, .45), chispa(mesaP, 0xffffff, .4)];
  const etP = etiqueta(mesaP, '#ffd45e', .36), etRojo = etiqueta(pantallaP, '#ff8070', .3), etViol = etiqueta(pantallaP, '#c09aff', .3);

  // ——— Estado ———
  const val = { modo: 'espejo', ang: 35, n: 1.5, f: 10, d: 25, desdeDentro: false };
  const ANG = { espejo: 35, refraccion: 45, lente: 45, prisma: 50 };
  const critico = () => O.anguloCritico(val.n);
  let calc = {}, t0 = null, dichos = new Set(), sucio = true;
  const nAire = () => val.desdeDentro ? [val.n, 1] : [1, val.n];
  function calcular() {
    const lt = O.lente(val.f, val.d); let angR, total = false, desv = null;
    if (val.modo === 'espejo') angR = val.ang;
    else if (val.modo === 'prisma') { const t = O.rayoPrisma(val.ang, val.n); angR = t.salida ? t.emergencia : null; total = t.reflexiones > 0; desv = O.desviacion(val.ang, val.n); }
    else { angR = O.anguloRefraccion(val.ang, ...nAire()); total = angR === null; }
    calc = { angR, total, desv, critico: critico(), ...lt };
  }
  const col = new THREE.Color(), ROJO = new THREE.Color(3.4, .2, .12);

  function formarDisco() {
    const esp = val.modo === 'espejo', s = !esp && val.desdeDentro ? 1 : -1, a = val.ang * R, c = Math.cos(a), sn = Math.sin(a);
    semi.visible = !esp; tinte.opacity = .34 * lim((val.n - 1) / .9, 0, 1); espejo.visible = esp; vs.opacity = .05 + .26 * lim((val.n - 1) / .7, 0, 1); vs.color.setRGB(.05, .16, .24); filo.opacity = .75;
    const dir = V(s * c, 0, -sn), O0 = V(0, YD, 0); // hacia la fuente
    las.position.copy(dir).multiplyScalar(3.6).setY(YD); las.rotation.y = Math.atan2(-las.position.z, las.position.x) + Math.PI; brazo.rotation.y = Math.atan2(sn, s * c);
    hz.limpiar(); hz.poner(dir.clone().multiplyScalar(3.04).setY(YD), O0, ROJO, 1, .24);
    const [n1, n2] = esp ? [1, 1] : nAire(), Rf = esp ? 1 : O.fresnel(val.ang, n1, n2), ref = V(s * c, YD, sn);
    hz.poner(O0, ref.clone().multiplyScalar(2.9).setY(YD), ROJO, val.n === 1 && !esp ? 0 : Math.max(Math.pow(Rf, .6), .1), .24);
    golpe.position.copy(O0); golpe2.visible = false;
    let tr = null;
    if (!esp && calc.angR !== null) { const b = calc.angR * R; tr = V(-s * Math.cos(b), 0, Math.sin(b)); hz.poner(O0, tr.clone().multiplyScalar(2.9).setY(YD), ROJO, Math.pow(1 - Rf, .6), .24); golpe2.visible = true; golpe2.position.copy(tr).multiplyScalar(1.3).setY(YD); }
    // arcos y ángulos medidos desde la normal
    const lado = s < 0 ? Math.PI : 0, haciaZ = (base, sig, g) => base + (base === 0 ? sig : -sig) * g * R;
    arcoI.poner(lado, haciaZ(lado, -1, val.ang), 1.7); arcoL.poner(lado, haciaZ(lado, 1, val.ang), 1.7);
    const med = (base, sig, g, r) => { const an = haciaZ(base, sig, g / 2); return [Math.cos(an) * r, 1.95, Math.sin(an) * r]; };
    etI.position.set(...med(lado, -1, Math.max(val.ang, 16), 2.15)); etI.texto(`θᵢ ${fmt(val.ang)}°`);
    etL.visible = esp || calc.total || Rf > .02; etL.position.set(...med(lado, 1, Math.max(val.ang, 16), 2.15)); etL.texto(`${esp || calc.total ? 'θᵣ' : 'reflejado'} ${esp || calc.total ? fmt(val.ang) + '°' : fmt(100 * Rf, 0) + ' %'}`);
    const lt = s < 0 ? 0 : Math.PI; arcoR.visible = !!tr; if (tr) arcoR.poner(lt, haciaZ(lt, 1, calc.angR), 1.55);
    etR.visible = !!tr; if (tr) { etR.position.set(...med(lt, 1, Math.max(calc.angR, 16), 2.15)); etR.texto(`θₜ ${fmt(calc.angR)}°`); }
    etTot.visible = !esp && calc.total; etTot.texto('Reflexión total'); etTot.position.set(-1.6, 2.1, .2);
    etMedio.visible = !esp; etMedio.texto(`n = ${fmt(val.n, 2)}`); etMedio.position.set(.75, 2.05, -.55);
  }

  function formarBanco() {
    const { f, d } = val, { di, aumento, real } = calc, X = c => c * SX, P2 = (x, y) => V(X(x), AY + y * SY, 0);
    const sp = real ? Math.min(di, FIN) : 45, h = HV, enBanco = real && di <= FIN;
    cVela.position.x = X(-d); cPan.position.x = X(sp); formarLente(f);
    [-2 * f, -f, f, 2 * f].forEach((x, i) => { const q = etFoco[i]; q.p.position.set(X(x), .7, 0); q.c.position.set(X(x), AY, 0); q.e.position.set(X(x), AY - .32, .1); });
    hl.limpiar(); hv.limpiar();
    const T = P2(-d, h), cols = [new THREE.Color(2.6, 1.7, .25), new THREE.Color(.2, 1.9, 2.6), new THREE.Color(2.4, .4, 1.7)];
    const rayos = [[h, -h / f], [0, -h / d]]; if (Math.abs(d - f) > .05) rayos.push([-h * f / (d - f), 0]); // [altura en la lente, pendiente de salida]
    const tope = (APER + .15) / SY;
    rayos.forEach(([y0, m], i) => {
      if (Math.abs(y0) > tope) return;
      const q = P2(0, y0); let xf = sp; if (Math.abs(y0 + m * xf) > 10.5 && m) xf = (Math.sign(m) * 10.5 - y0) / m;
      hl.poner(T, q, cols[i], .5, .16); if (xf > 0) hl.poner(q, P2(xf, y0 + m * xf), cols[i], .5, .16);
      if (!real && Number.isFinite(di)) { const xv = Math.max(di, -68), yv = y0 + m * xv; if (Math.abs(yv) < 17) hv.poner(q, P2(xv, yv), cols[i], .4, .09); }
    });
    const hi = h * aumento; // imagen en la pantalla
    imagen.visible = real;
    if (real) { const s = enBanco ? 1 : sp / di; uImg.m.value = aumento * s * HV * SY; uImg.b.value = enBanco ? .006 : Math.min(.8, APER * Math.abs(1 - s)); uImg.k.value = lim(1.5 / Math.max(.6, Math.sqrt(Math.abs(aumento))), .35, 1.7); }
    const veV = !real && Number.isFinite(di) && di > -68 && hi * SY < 3.6; fantasma.visible = veV;
    if (veV) { fantasma.position.set(X(di), AY, -.02); fantasma.scale.setScalar(aumento * HV * SY); }
    etImg.visible = true; etImg.texto(!Number.isFinite(di) ? 'Imagen en el infinito' : !real ? 'Imagen virtual' : enBanco ? 'Imagen real' : 'La imagen cae fuera del banco');
    etImg.position.set(real || !Number.isFinite(di) ? X(sp) : lim(X(di), -5.2, -.5), AY + (real || !Number.isFinite(di) ? 2.4 : lim(hi * SY + .35, 1.5, 3)), .1);
    etD.position.set(X(-d / 2), 1.1, .75); etD.texto(`d = ${fmt(d)} cm`); etDi.visible = enBanco; etDi.position.set(X(sp / 2), 1.1, .75); etDi.texto(`dᵢ = ${fmt(di)} cm`);
  }

  let pantallaPos = V(), dirSal = V(1, 0, 0);
  function formarPrisma() {
    tinteP.opacity = .16 * lim((val.n - 1) / .9, 0, 1);
    const t = O.rayoPrisma(val.ang, val.n, { largo: 4.3 }), ini = W(...t.puntos[0]), ent = W(...(t.entrada ?? [0, 0]));
    lampara.position.copy(ini); const d0 = ent.clone().sub(ini).normalize(); lampara.rotation.y = Math.atan2(-d0.z, d0.x); pie.position.set(ini.x, 0, ini.z); pie.position.x -= d0.x * .4; pie.position.z -= d0.z * .4;
    // pantalla frente a la salida del amarillo
    const sale = t.salida ?? t.puntos.at(-1), dv = W(t.dir[0], t.dir[1], 0), q0 = W(...sale);
    dirSal.copy(dv); pantallaPos.copy(q0).addScaledVector(dv, DP); pantallaPos.y = YP;
    pantallaP.position.copy(pantallaPos); pantallaP.rotation.y = Math.atan2(-dv.x, -dv.z);
    const eje = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), pantallaP.rotation.y);
    hp.limpiar();
    hp.poner(ini.clone().addScaledVector(d0, .4), ent, col.setRGB(2.4, 2.35, 2.2), .65, .24);
    const Rf = O.fresnel(t.incidencia ?? 0, 1, val.n);
    if (t.reflejado && val.n > 1) { const r = W(t.reflejado[0], t.reflejado[1], 0); hp.poner(ent, ent.clone().addScaledVector(r, 3), col.setRGB(2.4, 2.35, 2.2), Math.pow(Rf, .7), .22); }
    const impacto = (q, v) => { const den = v.dot(dv); if (den < .25) return null; const s = pantallaPos.clone().sub(q).dot(dv) / den; if (s < 0) return null; const h = q.clone().addScaledVector(v, s), u = h.clone().sub(pantallaPos).dot(eje); return Math.abs(u) < 2.05 ? { h, u } : null; };
    const NL = 30, comun = val.n === 1;
    for (let i = 0; i < NL; i++) {
      const nm = 410 + (680 - 410) * i / (NL - 1), tr = O.rayoPrisma(val.ang, O.indice(val.n, nm, EXAG), { largo: 4.3 }), c = O.colorOnda(nm), mx = Math.max(...c, .001);
      col.setRGB(c[0] / mx, c[1] / mx, c[2] / mx);
      for (let k = 1; k < tr.puntos.length - 1; k++) hp.poner(W(...tr.puntos[k]), W(...tr.puntos[k + 1]), col, .34, .14);
      const q = W(...(tr.salida ?? tr.puntos.at(-1))), v = W(tr.dir[0], tr.dir[1], 0);
      if (tr.salida) { const hit = impacto(q, v); hp.poner(q, hit ? hit.h : q.clone().addScaledVector(v, 4), col, comun ? .2 : .55, .17); }
    }
    // espectro continuo sobre la pantalla
    const { g, c: lz } = lienzoE.userData, N = lz.width, buf = new Float32Array(N * 3), S = .045 / 4.1 * N;
    const us = [];
    for (let i = 0; i < 140; i++) {
      const nm = 390 + 330 * i / 139, tr = O.rayoPrisma(val.ang, O.indice(val.n, nm, EXAG), { largo: 4.3 }); if (!tr.salida) continue;
      const hit = impacto(W(...tr.salida), W(tr.dir[0], tr.dir[1], 0)); if (!hit) continue;
      const x = (hit.u / 4.1 + .5) * N, c = O.colorOnda(nm); us.push([nm, hit.u]);
      for (let j = Math.max(0, Math.floor(x - 3 * S)); j < Math.min(N, x + 3 * S); j++) { const e = Math.exp(-.5 * ((j - x) / S) ** 2); for (let k = 0; k < 3; k++) buf[j * 3 + k] += c[k] * e; }
    }
    let max = 1e-6; for (const v of buf) if (v > max) max = v;
    const im = g.createImageData(N, 1), gam = x => 255 * Math.pow(Math.min(1, x / max * 1.15), 1 / 1.6);
    for (let j = 0; j < N; j++) { for (let k = 0; k < 3; k++) im.data[j * 4 + k] = gam(buf[j * 3 + k]); im.data[j * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); lienzoE.needsUpdate = true;
    const rojo = us.find(u => u[0] >= 660), viol = us.find(u => u[0] >= 425), sep = rojo && viol && Math.abs(rojo[1] - viol[1]) > .25;
    etRojo.visible = etViol.visible = !!sep; if (sep) { etRojo.position.set(rojo[1], .92, .1); etRojo.texto('rojo'); etViol.position.set(viol[1], .92, .1); etViol.texto('violeta'); }
    brillos[0].position.copy(ent); brillos[1].visible = !!t.salida; brillos[1].position.copy(q0); brillos.forEach(b => b.material.opacity = .6);
    etP.position.copy(ent).setY(2.55); etP.texto(`θᵢ ${fmt(val.ang)}°`);
    camaras.pantalla.mira = [pantallaPos.x, YP, pantallaPos.z]; camaras.pantalla.pos = [pantallaPos.x - dv.x * 3.9 - dv.z * 1.2, 4.1, pantallaPos.z - dv.z * 3.9 + dv.x * 1.2];
  }

  // ——— Cámaras ———
  const camaras = { inicio: {}, banco: {}, medio: {}, pantalla: {} };
  const VISTAS = {
    disco: { inicio: [[0, 8.2, 7.4], [0, .95, .1], 42], banco: [[-7, 5.5, 8.5], [0, 1, 0], 44], medio: [[0, 6.2, 3.3], [0, 1.3, .15], 40], pantalla: [[0, 10.5, .5], [0, 1.2, .05], 40] },
    lente: { inicio: [[-2.6, 5.4, 12.8], [.1, 2.55, 0], 38], banco: [[-9, 7.2, 10.5], [0, 2.3, 0], 42], medio: [[-4.4, 4.6, 7.2], [0, 2.95, 0], 40], pantalla: [[-3, 4.2, 6], [1.8, 2.95, 0], 40] },
    prisma: { inicio: [[-.2, 7.4, 8.3], [.1, .9, -.8], 43], banco: [[-6.5, 6.5, 8], [.3, 1, -1], 44], medio: [[-.6, 4.3, 4.4], [0, 1.25, 0], 40], pantalla: [[0, 3, 3], [2, 1.5, -4], 40] }
  };
  const ponerVistas = () => { const v = VISTAS[val.modo === 'lente' ? 'lente' : val.modo === 'prisma' ? 'prisma' : 'disco']; for (const k in v) Object.assign(camaras[k], { pos: [...v[k][0]], mira: [...v[k][1]], fov: v[k][2], ampMax: 1.6 }); };
  ponerVistas();

  function formar() {
    calcular(); disco.visible = val.modo === 'espejo' || val.modo === 'refraccion'; banco.visible = val.modo === 'lente'; mesaP.visible = val.modo === 'prisma';
    if (disco.visible) formarDisco(); else if (banco.visible) { formarBanco(); camaras.pantalla.mira = [cPan.position.x, AY - .1, 0]; camaras.pantalla.pos = [cPan.position.x - 5.2, AY + 1.3, 6.2]; } else formarPrisma();
    sucio = false;
  }
  formar();

  const poner = (k, v) => {
    if (k === 'modo') { if (!NOMBRES[v] || v === val.modo) return; ANG[val.modo] = val.ang; val.modo = v; val.ang = ANG[v]; ponerVistas(); formar(); esc.ir(camaras.inicio); audio.efecto('clic'); explicar(); return true; }
    if (k === 'desdeDentro') { val.desdeDentro = !!v; audio.efecto('clic'); formar(); return true; }
    const lims = { ang: [0, 85], n: [1, 2.42], f: [5, 20], d: [4, 60] }[k]; if (!lims) return;
    const antes = calc.total; val[k] = lim(+v, ...lims); if (k === 'ang') ANG[val.modo] = val.ang; formar();
    if (calc.total && !antes && val.modo === 'refraccion') { audio.efecto('enlace'); explicar('total'); }
  };
  function explicar(cual = val.modo) {
    if (dichos.has(cual)) return; dichos.add(cual);
    const m = { espejo: 'Arrastra el láser alrededor del disco. Los ángulos se miden desde la normal, la línea punteada.', refraccion: 'La luz cambia de dirección al entrar al vidrio. El brillo de cada rayo sigue la fracción de luz que se refleja (algo realzada).', total: 'Reflexión total: desde dentro y pasado el ángulo crítico, ya no sale luz.', lente: 'Arrastra la vela. Los tres rayos de colores son los rayos principales, y la altura está ampliada respecto al largo del banco.', prisma: `Luz blanca: cada color tiene un índice distinto. La separación de colores está exagerada ×${EXAG} para que se vea.` }[cual];
    if (m) avisar(m, 7);
  }

  // ——— Toques y arrastre ———
  const plan = new THREE.Plane(), hit = V(); let agarrado = null;
  const zonas = () => disco.visible ? [[las.userData.zona, 'laser'], [zonaMedio, 'medio']] : banco.visible ? [[zonaVela, 'laser'], [lente, 'medio'], [giro.children[0], 'imagen']] : [[zonaLamp, 'laser'], [prismaM, 'medio'], [pantallaP.children[0], 'imagen']];
  const cual = ray => { const z = zonas(); const h = ray.intersectObjects(z.map(q => q[0]), false)[0]; return h && z.find(q => q[0] === h.object)[1]; };

  const api = {
    ambiente: 'laboratorio', valores: val, camaras,
    puntos: [
      { id: 'laser', get n() { return val.modo === 'lente' ? 'Vela (objeto)' : val.modo === 'prisma' ? 'Fuente de luz blanca' : 'Láser'; }, p: () => val.modo === 'lente' ? [cVela.position.x, AY + 1.35, 0] : val.modo === 'prisma' ? [lampara.position.x, 2.2, lampara.position.z] : [las.position.x, 2.05, las.position.z], cam: 'banco' },
      { id: 'medio', get n() { return val.modo === 'espejo' ? 'Espejo' : val.modo === 'refraccion' ? 'Bloque de vidrio' : val.modo === 'lente' ? 'Lente' : 'Prisma'; }, p: () => val.modo === 'lente' ? [0, AY + 1.75, 0] : val.modo === 'prisma' ? [0, 2.3, 0] : [.3, 1.9, .9], cam: 'medio' },
      { id: 'imagen', get n() { return val.modo === 'lente' ? 'Pantalla' : val.modo === 'prisma' ? 'Espectro' : 'Transportador'; }, p: () => val.modo === 'lente' ? [cPan.position.x, AY - 2.3, .5] : val.modo === 'prisma' ? [pantallaPos.x, .5, pantallaPos.z] : [0, 1.25, 2.6], cam: 'pantalla' }],
    get controles() {
      const m = { id: 'modo', t: 'o', n: 'Experimento', op: Object.entries(NOMBRES) }, ang = { id: 'ang', t: 'r', n: 'Ángulo de incidencia', min: 0, max: 85, paso: .5, u: '°', d: 1 }, n = { id: 'n', t: 'r', n: 'Índice de refracción n', min: 1, max: 2.42, paso: .01, u: '', d: 2 };
      if (val.modo === 'espejo') return [m, ang];
      if (val.modo === 'refraccion') return [m, ang, n, { id: 'desdeDentro', t: 's', n: 'El rayo sale del vidrio al aire' }];
      if (val.modo === 'prisma') return [m, ang, n];
      return [m, { id: 'f', t: 'r', n: 'Distancia focal f', min: 5, max: 20, paso: .5, u: 'cm', d: 1 }, { id: 'd', t: 'r', n: 'Distancia del objeto d', min: 4, max: 60, paso: .5, u: 'cm', d: 1 }];
    },
    poner,
    estado: () => ({ ...val, angR: calc.angR, total: calc.total, critico: calc.critico, di: calc.di, aumento: calc.aumento, real: calc.real, desviacion: calc.desv }),
    lecturas() {
      const g = x => x === null ? 'no sale' : fmt(x) + '°';
      if (val.modo === 'espejo') return [['Ángulo de incidencia', g(val.ang)], ['Ángulo de reflexión', g(calc.angR)], ['Ley', 'θᵢ = θᵣ']];
      if (val.modo === 'refraccion') { const [a, b] = nAire(); return [['Incidencia', g(val.ang)], ['Refracción', calc.total ? 'reflexión total' : g(calc.angR)], ['n₁ → n₂', `${fmt(a, 2)} → ${fmt(b, 2)}`], ['Ángulo crítico', fmt(calc.critico) + '°'], ['Luz reflejada', fmt(100 * O.fresnel(val.ang, a, b)) + ' %']]; }
      if (val.modo === 'lente') { const { di, aumento, real } = calc; return [['Objeto (d)', fmt(val.d) + ' cm'], ['Imagen (dᵢ)', Number.isFinite(di) ? fmt(di) + ' cm' : '∞'], ['Aumento', Number.isFinite(aumento) ? fmt(aumento, 2) + '×' : '∞'], ['Imagen', !Number.isFinite(di) ? 'no se forma' : real ? 'real e invertida' : 'virtual y derecha'], ['Lente', `f = ${fmt(val.f)} cm`]]; }
      return [['Incidencia', g(val.ang)], ['Salida (amarillo)', g(calc.angR)], ['Desviación', g(calc.desv)], ['n violeta / rojo', `${fmt(O.indice(val.n, 410), 3)} / ${fmt(O.indice(val.n, 680), 3)}`], ['Reflexión interna', calc.total ? 'sí' : 'no']];
    },
    grafica: {
      get titulo() { return val.modo === 'lente' ? 'Distancia de la imagen según la del objeto (cm)' : val.modo === 'prisma' ? 'Desviación según el ángulo de incidencia' : 'Ángulo de salida según el de incidencia'; },
      get leyenda() { return val.modo === 'lente' ? [['dᵢ', '#7de8ff'], ['d = f', '#ffd45e']] : val.modo === 'prisma' ? [['violeta', '#b58cff'], ['rojo', '#ff7060']] : [['salida', '#7de8ff'], ['ángulo crítico', '#ff8a6a']]; },
      dibujar(g, w, h) {
        const lente = val.modo === 'lente', x1 = lente ? 60 : 90, y0 = lente ? -60 : 0, y1 = lente ? 80 : val.modo === 'prisma' ? 90 : 90;
        const X = x => 26 + x / x1 * (w - 30), Y = y => h - 14 - (y - y0) / (y1 - y0) * (h - 20);
        g.font = '10px Figtree,sans-serif'; g.fillStyle = 'rgba(210,225,255,.75)'; g.strokeStyle = 'rgba(160,190,255,.2)'; g.lineWidth = 1;
        for (let y = y0; y <= y1; y += lente ? 40 : 30) { g.beginPath(); g.moveTo(26, Y(y)); g.lineTo(w - 4, Y(y)); g.stroke(); g.fillText(y, 2, Y(y) + 3); } for (let x = 0; x <= x1; x += lente ? 10 : 15) g.fillText(x, X(x) - 5, h - 2);
        const curva = (f, color, a = 0) => { g.strokeStyle = color; g.lineWidth = 2.2; g.beginPath(); let prev = null; for (let x = a; x <= x1; x += .5) { const y = f(x); if (y === null || !Number.isFinite(y) || y < y0 - 20 || y > y1 + 20) { prev = null; continue; } if (prev === null || Math.abs(y - prev) > 60) g.moveTo(X(x), Y(y)); else g.lineTo(X(x), Y(y)); prev = y; } g.stroke(); };
        const vert = (x, color) => { g.setLineDash([4, 4]); g.strokeStyle = color; g.beginPath(); g.moveTo(X(x), 2); g.lineTo(X(x), h - 14); g.stroke(); g.setLineDash([]); };
        let p;
        if (lente) { vert(val.f, '#ffd45e'); curva(d => O.lente(val.f, d).di, '#7de8ff', 4); p = [val.d, calc.di]; }
        else if (val.modo === 'prisma') { curva(a => O.desviacion(a, O.indice(val.n, 410, EXAG)), '#b58cff'); curva(a => O.desviacion(a, O.indice(val.n, 680, EXAG)), '#ff7060'); p = [val.ang, calc.desv]; }
        else { if (val.modo === 'refraccion' && val.desdeDentro) vert(calc.critico, '#ff8a6a'); curva(a => val.modo === 'espejo' ? a : O.anguloRefraccion(a, ...nAire()), '#7de8ff'); p = [val.ang, calc.angR]; }
        if (p[1] !== null && Number.isFinite(p[1])) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(p[0]), Y(lim(p[1], y0, y1)), 4, 0, 7); g.fill(); }
      }
    },
    presionar(ray) {
      const c = cual(ray); if (c !== 'laser') return false; agarrado = true;
      plan.set(V(0, 1, 0), -YD); if (banco.visible) plan.set(V(0, 0, 1), 0); return true;
    },
    mover(ray) {
      if (!agarrado || !ray.ray.intersectPlane(plan, hit)) return; let k = 'ang', v;
      if (banco.visible) { k = 'd'; v = -hit.x / SX; }
      else if (disco.visible) v = Math.atan2(-hit.z, (val.modo === 'refraccion' && val.desdeDentro ? 1 : -1) * hit.x) / R;
      else { const mx = cf * hit.x + sf * hit.z, my = -sf * hit.x + cf * hit.z, [ex, ey] = O.blanco(1); v = Math.atan2(ey - my, ex - mx) / R + 30; }
      v = Math.round(v * 2) / 2; if (v !== val[k]) { poner(k, v); refrescar(); }
    },
    soltar() { if (agarrado) audio.efecto('clic'); agarrado = null; },
    sobre: ray => !!cual(ray),
    tocar(ray) { return cual(ray) || undefined; },
    tick(dt, t) {
      reloj.value = esc.quieto ? 0 : t; motas.userData.u.t.value = t; t0 ??= t; if (t - t0 > 2.2) explicar();
      volutas.forEach((s, i) => { const b = s.userData.b; s.position.set(b[0] + Math.sin(t * .11 + i) * .7, b[1] + Math.sin(t * .17 + i * 2) * .25, b[2] + Math.cos(t * .09 + i) * .5); s.material.rotation = i + t * .02 * (i % 2 ? 1 : -1); });
      const pul = 1 + .08 * Math.sin(t * 13) * Math.sin(t * 7.3); luzV.intensity = 9 * pul; llama.scale.set(1, pul, 1); haloV.scale.setScalar(1.5 * pul);
      golpe.material.opacity = .8; golpe.scale.setScalar(.42 + .03 * Math.sin(t * 20));
    },
    destruir() { }
  };
  return api;
}
