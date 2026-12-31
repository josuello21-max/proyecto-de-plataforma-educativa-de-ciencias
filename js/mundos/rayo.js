// Tormenta nocturna sobre la bahía de Panamá (ciudad genérica) y la ley de Coulomb.
// Las alturas y distancias de la escena están comprimidas; los números salen de js/modelos/rayo.js.
import { azar, fbm, mez, lim, suave, fmt, matriz, unir, lienzo, detallar, instancias, flecha, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { torno } from '../motor/laboratorio.js';
import { campoSuelo, umbral, cargaCritica, retardo, coulomb, campoEn, nube, cargar, K } from '../modelos/rayo.js';

const ZC = -32, TORRE = [3.2, -19.5], PUNTA = 12.9, OBS = [-6.4, 10.2], EM = 6; // EM: unidades de escena por metro en «cargas»
const MESA = [0, 3.9, 11];

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(41), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { modo: 'tormenta', carga: 3, altura: 2, dist: 2, pararrayos: false, q1: 2, q2: -2, r: .5 };
  const base = () => 10.5 + val.altura * 2.3;
  const U = { t: { value: 0 }, flash: { value: 0 }, fp: { value: V(0, 16, ZC + 8) }, q: { value: .1 }, base: { value: base() }, noche: { value: 1 } };
  esc.camara.far = 900; esc.bloom.strength = .62; esc.bloom.radius = .55; esc.bloom.threshold = .9; esc.dof.uniforms.uAp.value = .12; esc.fin.uniforms.uVin.value = .5; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uExp.value = 1.06; esc.fin.uniforms.uTinte.value.set(.97, 1, 1.06);
  esc.lims = { phMax: 1.95, phMin: .9 };
  escena.fog = new THREE.FogExp2(0x0c1324, .0075);
  escena.environment = esc.entorno({ arriba: 0x2a3a66, abajo: 0x241a18, luces: [[-10, 8, 14, 8, 4, 0x9fb8ff, 1.6], [14, 2, 6, 6, 3, 0xffb060, 2]], fuerza: .8 }); escena.environmentIntensity = .55;
  const luna = new THREE.DirectionalLight(0x8ea6e0, .75); luna.position.set(-14, 20, 18); const destello = new THREE.DirectionalLight(0xcfd8ff, 0); destello.position.set(2, 18, -8);
  luna.castShadow = true; luna.shadow.mapSize.set(1024, 1024); Object.assign(luna.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 5, far: 60 }); luna.target.position.set(0, 0, 8);
  escena.add(luna, luna.target, destello, new THREE.HemisphereLight(0x3d5288, 0x1d1612, .9));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = sombra; padre.add(m); return m; };
  const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const storm = new THREE.Group(); escena.add(storm); // efectos que solo existen en el modo tormenta

  // ——— Cielo ———
  const domo = pon(new THREE.SphereGeometry(420, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}', fragmentShader: `varying vec3 p;uniform float t,flash;${GLSL_RUIDO}
    void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.075,.085,.14),vec3(.008,.013,.036),pow(h,.45));c+=vec3(.19,.095,.04)*exp(-h*13.);
      vec2 q=d.xz/(h+.14);float n=fbm(vec3(q*1.4+t*.015,t*.01)),m=fbm(vec3(q*3.3-t*.02,4.));float w=smoothstep(.42,.75,n*.75+m*.35);
      c=mix(c,vec3(.022,.028,.05)+vec3(.07,.035,.015)*exp(-h*7.),w*.85);c+=vec3(.16,.19,.34)*flash*(.25+w*m*1.6)*exp(-h*1.4);gl_FragColor=vec4(c,1.);}` }));
  domo.renderOrder = -10; domo.frustumCulled = false;

  // ——— Nube cumulonimbo volumétrica ———
  const ruido3 = (() => {
    const N = 64, data = new Uint8Array(N * N * N), a = azar(9), capas = [4, 8, 16].map(f => { const g = new Float32Array(f * f * f); for (let i = 0; i < g.length; i++) g[i] = a(); return { f, g }; });
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, amp = .57;
      for (const { f, g } of capas) { const u = x / N * f, v = y / N * f, w = z / N * f, i = u | 0, j = v | 0, k = w | 0; let fx = u - i, fy = v - j, fz = w - k; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); const i1 = (i + 1) % f, j1 = (j + 1) % f, k1 = (k + 1) % f, G = (p, q, r) => g[p + f * (q + f * r)]; s += amp * mez(mez(mez(G(i, j, k), G(i1, j, k), fx), mez(G(i, j1, k), G(i1, j1, k), fx), fy), mez(mez(G(i, j, k1), G(i1, j, k1), fx), mez(G(i, j1, k1), G(i1, j1, k1), fx), fy), fz); amp *= .5; }
      data[x + N * (y + N * z)] = lim(s * 255, 0, 255);
    }
    const t = new THREE.Data3DTexture(data, N, N, N); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  })();
  (esc.basura ??= []).push(ruido3);
  const nubeM = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { ...U, ruido: { value: ruido3 } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp sampler3D;varying vec3 vW;uniform sampler3D ruido;uniform float t,flash,q,base;uniform vec3 fp;${GLSL_RUIDO}
    float bola(vec3 p,vec3 c,vec3 r){vec3 k=(p-c)/r;return (length(k)-1.)*min(r.x,min(r.y,r.z));}
    float dens(vec3 p,out vec3 l){l=p-vec3(0.,base,${ZC.toFixed(1)});
      if(l.y<-.8)return 0.;
      float s=bola(l,vec3(0.,3.4,0.),vec3(17.,5.,9.));s=min(s,bola(l,vec3(-13.,4.,1.),vec3(10.,4.2,7.)));s=min(s,bola(l,vec3(13.,3.6,-1.),vec3(11.,3.8,7.)));
      s=min(s,bola(l,vec3(2.,9.,-1.),vec3(9.,7.,7.)));s=min(s,bola(l,vec3(-5.,12.,0.),vec3(7.,5.5,6.)));s=min(s,bola(l,vec3(3.,16.6,0.),vec3(25.,2.9,10.)));
      vec3 w=vec3(t*.006,0.,t*.003);float n=texture(ruido,p*.04+w).r,m=texture(ruido,p*.15-w*2.).r;
      return clamp(-s*.34+(n-.5)*4.4+(m-.5)*2.,0.,1.)*smoothstep(-.6,.9,l.y+(m-.5)*1.6);}
    void main(){vec3 ro=cameraPosition,rd=normalize(vW-ro),inv=1./rd;vec3 mn=vec3(-32.,base-1.,${(ZC - 12).toFixed(1)}),mx=vec3(32.,base+21.,${(ZC + 12).toFixed(1)});
      vec3 a=(mn-ro)*inv,b=(mx-ro)*inv,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));if(t1<=t0)discard;
      float paso=max((t1-t0)/48.,.45),s=t0+paso*h31(vec3(gl_FragCoord.xy,1.));vec3 col=vec3(0.);float alfa=0.;
      for(int i=0;i<52;i++){if(s>t1||alfa>.97)break;vec3 p=ro+rd*s,l,l2;float d=dens(p,l);
        if(d>.01){float d2=dens(p+vec3(-1.3,2.1,1.2),l2);float luz=exp(-d2*2.4);
          vec3 c=mix(vec3(.007,.01,.022),vec3(.13,.16,.27),luz*luz*smoothstep(-1.,14.,l.y));
          c+=vec3(.085,.045,.022)*exp(-max(l.y,0.)*.55);
          vec3 v=p-fp;c+=vec3(.75,.72,1.1)*flash*(exp(-dot(v,v)*.022)*2.6+.07)*(.35+luz);
          c+=vec3(.01,.038,.16)*q*exp(-pow((l.y-1.8)/2.4,2.))+vec3(.13,.035,.028)*q*exp(-pow((l.y-15.)/3.2,2.));
          float k=(1.-exp(-d*paso*.75))*(1.-alfa);col+=c*k;alfa+=k;}
        s+=paso;}
      if(alfa<.004)discard;float borde=smoothstep(32.,24.,abs((ro+rd*t0).x));gl_FragColor=vec4(col/alfa,alfa*borde);}` });
  const nubeG = pon(caja(64, 22, 24), nubeM, 0, base() + 10, ZC, escena); nubeG.renderOrder = 1; nubeG.frustumCulled = false;

  // ——— Signos de carga ———
  const signo = (txt, color) => lienzo(64, 64, g => { g.fillStyle = color; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(14, 28, 36, 8); if (txt === '+') g.fillRect(28, 14, 8, 36); });
  const cargas = (tex, n, f, tam) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set(f(i), i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: tam, transparent: true, depthWrite: false, depthTest: false, opacity: .8, fog: false })); m.renderOrder = 5; m.frustumCulled = false; storm.add(m); return m; };
  const menosT = signo('-', 'rgba(50,110,255,.92)'), masT = signo('+', 'rgba(235,75,55,.92)');
  const negN = cargas(menosT, 60, i => [(R() - .5) * 26, .9 + R() * 2.6, ZC + 7 + R() * 3], 1.5);
  const posN = cargas(masT, 40, i => [(R() - .5) * 28 + 2, 14 + R() * 3.5, ZC + 8 + R() * 3], 1.5);

  // ——— Ciudad ———
  const edifM = new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: `varying vec3 vW,vN,vI;void main(){vec4 p=vec4(position,1.);vec3 n=normal;vI=vec3(0.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;n=mat3(instanceMatrix)*n;vI=instanceMatrix[3].xyz;
    #endif
    vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vW,vN,vI;uniform float flash,t,noche;${GLSL_RUIDO}
    void main(){vec3 n=normalize(vN);float sem=h31(floor(vI*3.1)+1.);vec3 c=mix(vec3(.012,.018,.034),vec3(.03,.032,.045),sem)*(.7+.6*max(dot(n,normalize(vec3(-.5,.6,.7))),0.));
      if(abs(n.y)<.5){float u=abs(n.x)>abs(n.z)?vW.z:vW.x;vec2 g=vec2(u*(3.4+sem*2.),vW.y*(3.6+fract(sem*7.)*1.5));vec2 id=floor(g),f=fract(g);
        float vid=step(.16,f.x)*step(f.x,.84)*step(.22,f.y)*step(f.y,.8);float r=h31(vec3(id,sem*91.)),piso=h31(vec3(id.y,sem*33.,2.));
        float on=step(.74-.3*step(.82,piso),r)*step(.2,vW.y);vec3 luz=mix(vec3(1.,.6,.24),vec3(.55,.75,1.),step(.72,h31(vec3(id.yx,sem*13.))));
        c+=vid*(on*luz*(.35+.9*h31(vec3(id,5.)))+vec3(.012,.018,.035));
        c+=vec3(.9,.5,.2)*exp(-vW.y*2.2)*.22;}
      c+=vec3(.3,.33,.55)*flash*(.15+.85*max(dot(n,normalize(vec3(.1,.8,.5))),0.))*.55;
      float niebla=1.-exp(-max(0.,-vW.z-16.)*.012);c=mix(c,vec3(.035,.042,.075)+vec3(.1,.11,.18)*flash,niebla);gl_FragColor=vec4(c*noche,1.);}` });
  const edificios = [], techos = [], PERF = new Float32Array(256);
  const cubrir = (x, w, h) => { for (let i = 0; i < 256; i++) { const u = i / 255 * 100 - 50; if (Math.abs(u - x) < w / 2) PERF[i] = Math.max(PERF[i], h); } };
  const edificio = (x, z, w, h, d) => { edificios.push([x, h / 2, z, w, h, d]); if (z > -28) cubrir(x, w, h); };
  for (let fila = 0; fila < 3; fila++) for (let x = -27 + fila * .8; x < 30;) {
    const w = .9 + R() * 1.3, z = -20.5 - fila * 4.6 - R() * 1.5, centro = Math.exp(-(((x - 6) / 17) ** 2)), h = .8 + R() * 2.2 + centro * (1.5 + R() * (fila ? 7 : 5.5));
    if (Math.abs(x + w / 2 - TORRE[0]) > 2 && Math.abs(x + w / 2 + 6.5) > 1.6) {
      const cx = x + w / 2; edificio(cx, z, w, h, w * (.7 + R() * .5)); let alto = h;
      if (h > 4 && R() < .55) { const h2 = .5 + R() * 1.2; edificios.push([cx, h + h2 / 2, z, w * .65, h2, w * .5]); alto += h2; }
      if (h > 5) techos.push([cx, alto, z]);
    }
    x += w + .12 + R() * .55;
  }
  // la torre del pararrayos, escalonada
  const [tx, tz] = TORRE; for (const [w, y0, y1] of [[2.5, 0, 5], [1.95, 5, 8.3], [1.35, 8.3, 10.4], [.7, 10.4, 11.2]]) edificios.push([tx, (y0 + y1) / 2, tz, w, y1 - y0, w * .85]); cubrir(tx, 2.2, 10);
  const cubo = caja(1, 1, 1), im = instancias(cubo, edifM, edificios.length, i => { const [x, y, z, w, h, d] = edificios[i]; return matriz(x, y, z, 0, 0, 0, w, h, d); }, { sombra: false }); im.frustumCulled = false; escena.add(im);
  // una torre helicoidal y una cilíndrica, genéricas
  const giro = new THREE.BoxGeometry(1.5, 9, 1.5, 2, 60, 2); { const p = giro.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = (y + 4.5) * .2; p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)); } giro.computeVertexNormals(); }
  pon(giro, edifM, -6.5, 4.5, -21); cubrir(-6.5, 1.7, 9); techos.push([-6.5, 9, -21]);
  pon(new THREE.CylinderGeometry(.55, .85, 10.2, 20), edifM, 10.4, 5.1, -24.5); pon(new THREE.SphereGeometry(.55, 20, 10, 0, 6.28, 0, 1.57), edifM, 10.4, 10.2, -24.5); cubrir(10.4, 1.5, 10); techos.push([10.4, 10.75, -24.5]);
  const balizas = techos.map(([x, y, z]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: C(0xff2a18).multiplyScalar(2.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(.32); s.position.set(x, y + .12, z); escena.add(s); return s; });

  // Malecón con faroles y palmeras
  pon(caja(58, .42, 2.6), std(0x1c1f26, { roughness: .8 }), 1, .02, -18.3);
  const bolaL = new THREE.SphereGeometry(.085, 8, 6), faroles = []; for (let x = -27; x < 30; x += 1.35) faroles.push({ geo: bolaL, m: matriz(x, .82, -17.2) }); pon(unir(faroles), new THREE.MeshBasicMaterial({ color: C(0xffa648).multiplyScalar(3.2), fog: false }));
  pon(unir(faroles.map((f, i) => ({ geo: caja(.03, .6, .03), m: matriz(-27 + i * 1.35, .52, -17.2) }))), std(0x111418));
  const hojaG = (() => { const pos = [], idx = []; for (let i = 0; i <= 14; i++) { const u = i / 14, x = u * .9, y = Math.sin(u * 2.3) * .25 - u * u * .3, w = Math.sin(Math.min(1, u * 1.1 + .06) * 3.14) * .16 * (i % 2 ? 1 : .4); pos.push(x, y, 0, x + .08, y - w * .4, w, x + .08, y - w * .4, -w); } for (let i = 0; i < 14; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const palmas = []; for (let x = -25; x < 29; x += 2.7 + R() * 2) { const h = 1.1 + R() * .7; palmas.push({ geo: new THREE.CylinderGeometry(.045, .07, h, 6), m: matriz(x, .2 + h / 2, -18.4), color: 0x2a2018 }); for (let k = 0; k < 7; k++) palmas.push({ geo: hojaG, m: matriz(x, .2 + h, -18.4, 0, k * .9 + R(), R() * .3), color: 0x14301c }); }
  pon(unir(palmas), std(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .7 }));
  // Autos sobre el malecón
  const autoG = new THREE.SphereGeometry(.05, 6, 4); const autos = Array.from({ length: 16 }, (_, i) => { const dir = i % 2 ? 1 : -1, m = pon(autoG, new THREE.MeshBasicMaterial({ color: C(dir > 0 ? 0xfff1d0 : 0xff3020).multiplyScalar(2.4) }), 0, .34, -18 + dir * .5); m.scale.x = 2.6; return { m, dir, x: R() * 56, v: 1.1 + R() }; });

  // Cerro a la izquierda y puente de arco a la derecha
  const cerro = new THREE.SphereGeometry(1, 64, 24, 0, 6.29, 0, 1.6); { const p = cerro.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + fbm(x * 2.2 + 2, y * 2.2, z * 2.2, 5) * .22 + Math.max(0, y) * .12 * Math.exp(-((x - .2) ** 2) * 9); p.setXYZ(i, x * k, y * k, z * k); } cerro.computeVertexNormals(); }
  pon(cerro, detallar(std(0x0e1c18, { roughness: 1 }), { escala: 14, color2: 0x04090a, contraste: 2 }), -38, -.6, -42).scale.set(19, 7.5, 10);
  const asta = []; for (let i = 0; i < 40; i++) { const a = R() * 2.4 - 1.2, h = R() * .5; asta.push({ geo: bolaL, m: matriz(-38 + Math.sin(a) * 19 * Math.cos(h), Math.sin(h) * 6.5, -42 + Math.cos(a) * 10.6 * Math.cos(h), 0, 0, 0, .7) }); } pon(unir(asta), new THREE.MeshBasicMaterial({ color: C(0xffb860).multiplyScalar(1.6) }));
  const acero = std(0x232c3c, { metalness: .7, roughness: .5, emissive: 0x0a1020 }), puente = [], luces = [];
  const tubo = (pts, r) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 5), acero);
  { const X0 = 24, X1 = 56, Z = -44, arco = u => 2 + Math.sin(u * Math.PI) * 6.5; for (const dz of [0, 1.2]) tubo(Array.from({ length: 21 }, (_, i) => V(mez(X0, X1, i / 20), arco(i / 20), Z + dz)), .17); tubo([V(19, 3.3, Z), V(61, 3.3, Z)], .2);
    for (let i = 1; i < 20; i++) { const u = i / 20, x = mez(X0, X1, u), y = arco(u); puente.push({ geo: caja(.08, Math.abs(y - 3.3) + .05, .08), m: matriz(x, (y + 3.3) / 2, Z) }); luces.push({ geo: bolaL, m: matriz(x, y + .2, Z + 1.3, 0, 0, 0, 1.2) }); }
    for (const x of [24, 30, 50, 56, 60]) puente.push({ geo: caja(.55, 3.4, 1.2), m: matriz(x, 1.6, Z) }); }
  pon(unir(puente), acero); pon(unir(luces), new THREE.MeshBasicMaterial({ color: C(0x9fd0ff).multiplyScalar(2) }));
  // Barcos fondeados
  const barcos = [[-16, -6, .2], [15, -3, -.15], [22, -11, .5]].map(([x, z, r], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; escena.add(g); const casco = new THREE.Shape(); casco.moveTo(-1.1, .34); casco.lineTo(-.9, 0); casco.lineTo(.7, 0); casco.lineTo(1.25, .34); casco.closePath(); pon(new THREE.ExtrudeGeometry(casco, { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .08 }).translate(0, 0, -.25), std(0x6c7684, { roughness: .4 }), 0, 0, 0, g); pon(caja(.6, .28, .34), std(0xb8bfca), -.4, .53, 0, g); pon(new THREE.CylinderGeometry(.015, .02, 1.3, 5), std(0x808896), .25, .95, 0, g); for (const [bx, by, c] of [[.25, 1.62, 0xffffff], [-.4, .72, 0xffc070], [1.2, .42, 0x40ff80]]) pon(bolaL, new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(2.5) }), bx, by, 0, g).scale.setScalar(.6); return g; });

  // ——— Bahía con reflejos ———
  const dat = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) dat[i * 4] = lim(PERF[i] / 14 * 255, 0, 255);
  const perfil = new THREE.DataTexture(dat, 256, 1); perfil.magFilter = THREE.LinearFilter; perfil.needsUpdate = true; (esc.basura ??= []).push(perfil);
  const aguaM = new THREE.ShaderMaterial({ uniforms: { ...U, perfil: { value: perfil } }, fog: false, depthWrite: false,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform float t,flash,base,noche;uniform vec3 fp;uniform sampler2D perfil;${GLSL_RUIDO}
    float ola(vec2 p){return vnoise(vec3(p*vec2(.55,1.1)+vec2(t*.25,t*.35),t*.2))+.5*vnoise(vec3(p*vec2(1.6,3.)-vec2(t*.4,-t*.5),t*.4))+.2*vnoise(vec3(p*7.,t*1.3));}
    void main(){vec3 v=normalize(vW-cameraPosition);float dist=length(vW-cameraPosition);vec2 q=vW.xz;float e=.09,h=ola(q),a=.11/(1.+dist*.018);
      vec3 n=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));vec3 r=reflect(v,n);r.y=abs(r.y);
      float f=.08+.92*pow(1.-max(dot(-v,n),0.),4.);
      vec3 cielo=mix(vec3(.075,.085,.14),vec3(.01,.016,.04),pow(r.y,.45))+vec3(.19,.095,.04)*exp(-r.y*13.)*.6+vec3(.16,.19,.34)*flash*exp(-r.y*1.4)*.6;
      cielo=mix(cielo,vec3(.02,.026,.05)+vec3(.45,.46,.8)*flash*.35,smoothstep(.2,.55,r.y)*.7);
      if(r.z<-.05){float s=(-20.-vW.z)/r.z;float x=vW.x+r.x*s,y=r.y*s;
        float alto=texture2D(perfil,vec2((x+50.)/100.,.5)).r*14.;
        if(s>0.&&y<alto){vec2 g=vec2(x*3.2,y*2.2);float lz=step(.66,h31(vec3(floor(g),4.)));cielo=vec3(.012,.017,.032)+lz*mix(vec3(1.,.55,.2),vec3(.5,.7,1.),step(.75,h31(vec3(floor(g),7.))))*.85+vec3(.3,.33,.55)*flash*.3;}
        if(s>0.){float farol=exp(-pow((y-.8)*2.6,2.))*pow(.5+.5*cos(x*4.654+.3),12.);cielo+=vec3(2.6,1.2,.35)*farol*step(abs(x-1.),29.);}
        vec3 d=fp-vW;float g=max(dot(r,normalize(d)),0.);cielo+=vec3(.7,.7,1.2)*flash*pow(g,60.)*1.6;}
      vec3 c=vec3(.004,.012,.022)*(1.-f)+cielo*min(f*1.9+.22,1.);
      c=mix(c,vec3(.035,.042,.075)+vec3(.1,.11,.18)*flash,1.-exp(-max(0.,dist-30.)*.008));gl_FragColor=vec4(c*noche,1.);}` });
  pon(new THREE.PlaneGeometry(700, 500).rotateX(-Math.PI / 2), aguaM, 0, 0, -200).renderOrder = -5;

  // ——— Muelle, farola y observador ———
  const tablaM = detallar(std(0x5a3e2a, { roughness: .42 }), { escala: 2, estirar: [3, 3, .4], color2: 0x2c1c10, contraste: 1.5, relieve: .03 });
  const muelle = []; for (let x = -9.4; x <= 9.4; x += .48) muelle.push({ geo: caja(.45, .14, 6.4), m: matriz(x, .5 + (R() - .5) * .015, 12.4 + (R() - .5) * .12) });
  const mm = pon(unir(muelle), tablaM, 0, 0, 0, escena, true);
  for (let x = -9.2; x <= 9.4; x += 3.1) for (const z of [9.3, 13]) pon(new THREE.CylinderGeometry(.16, .18, 1.5, 10), tablaM, x, -.05, z, escena, true);
  for (let x = -9.2; x <= 9.4; x += 3.1) pon(new THREE.CylinderGeometry(.07, .08, .75, 8), std(0x2a2f36, { metalness: .6 }), x, .92, 9.3, escena, true);
  pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => V(-9.2 + i * 1.55, 1.24 - (i % 2) * .13, 9.3))), 96, .022, 6), std(0x9a9486, { roughness: .8 }));
  pon(new THREE.CylinderGeometry(.045, .08, 2.5, 8), std(0x1d232b, { metalness: .7 }), -7.5, 1.8, 10, escena, true);
  pon(new THREE.SphereGeometry(.17, 16, 10), new THREE.MeshBasicMaterial({ color: C(0xffc070).multiplyScalar(3) }), -7.5, 3.13, 10); pon(new THREE.ConeGeometry(.28, .16, 12), std(0x1d232b), -7.5, 3.33, 10);
  const lampara = new THREE.PointLight(0xffae5c, 14, 9, 1.6); lampara.position.set(-7.4, 3, 10.2); escena.add(lampara);
  const obs = new THREE.Group(); obs.position.set(OBS[0], .57, OBS[1]); escena.add(obs);
  { const abrigo = std(0xd9a21f, { roughness: .45 }), osc = std(0x1a2030, { roughness: .7 }), piel = std(0x8a5a3c);
    for (const s of [-1, 1]) { pon(new THREE.CylinderGeometry(.07, .065, .6, 8), osc, s * .1, .3, 0, obs, true); pon(caja(.14, .08, .24), osc, s * .1, .04, -.04, obs, true); }
    pon(torno([[0, .5], [.27, .52], [.23, .8], [.2, 1.1], [.21, 1.25], [.14, 1.36], [.06, 1.4], [0, 1.4]], 20), abrigo, 0, 0, 0, obs, true);
    pon(new THREE.SphereGeometry(.13, 20, 14), piel, 0, 1.52, 0, obs, true); pon(new THREE.SphereGeometry(.17, 20, 12, 0, 6.28, 0, 1.9), abrigo, 0, 1.54, .03, obs, true).rotation.x = .55;
    for (const s of [-1, 1]) { const b = pon(new THREE.CylinderGeometry(.045, .06, .52, 8), abrigo, s * .25, s > 0 ? 1.12 : 1.02, s > 0 ? -.08 : 0, obs, true); b.rotation.set(s > 0 ? 1.2 : 0, 0, s > 0 ? .1 : -.14); }
    pon(new THREE.CylinderGeometry(.012, .012, 1.05, 6), std(0x999999, { metalness: .8 }), .24, 1.6, -.26, obs);
    const tela = new THREE.ConeGeometry(.72, .3, 10, 1, true); pon(tela, std(0xb8322a, { side: THREE.DoubleSide, roughness: .35 }), .2, 2.18, -.18, obs, true).rotation.z = .08; pon(new THREE.SphereGeometry(.03, 8, 6), osc, .19, 2.36, -.18, obs); }

  // ——— Rótulos en la escena ———
  const etiqueta = (color, alto = .5, padre = escena) => { const tex = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; padre.add(s); let antes = ''; s.escribe = txt => { if (txt === antes) return; antes = txt; const { g } = tex.userData; g.clearRect(0, 0, 512, 112); g.font = '800 46px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(508, g.measureText(txt).width + 52); g.fillStyle = 'rgba(8,12,26,.8)'; g.beginPath(); g.roundRect(256 - w / 2, 14, w, 84, 42); g.fill(); g.fillStyle = color; g.fillText(txt, 256, 58, 490); tex.needsUpdate = true; }; return s; };
  const eObs = etiqueta('#ffe2a8', .66, storm); eObs.position.set(OBS[0] + .3, 3.5, OBS[1]);

  // ——— Pararrayos ———
  const rod = new THREE.Group(); escena.add(rod);
  const cobre = std(0xd98a4a, { metalness: .9, roughness: .28, emissive: 0x6a3010 });
  pon(new THREE.CylinderGeometry(.035, .06, PUNTA - 11.2, 8), cobre, tx, (PUNTA + 11.2) / 2, tz, rod); pon(new THREE.SphereGeometry(.11, 12, 8), cobre, tx, PUNTA, tz, rod);
  pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(tx, 11.25, tz + .2), V(tx + .5, 11.15, tz + .45), V(tx + .68, 10.4, tz + .6), V(tx + .98, 8.3, tz + .86), V(tx + 1.27, 5, tz + 1.09), V(tx + 1.27, .2, tz + 1.09)], false, 'catmullrom', .05), 120, .05, 6), cobre, 0, 0, 0, rod);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: C(0x8fb0ff).multiplyScalar(1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.position.set(tx, PUNTA, tz); rod.add(halo);
  rod.visible = false;

  // ——— Rayos ———
  const NS = 420, cil = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
  const rayoM = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const capa = (mat, orden, padre = storm) => { const m = new THREE.InstancedMesh(cil, mat, NS); m.frustumCulled = false; m.renderOrder = orden; m.count = 0; padre.add(m); return m; };
  const nucleo = capa(rayoM(0xffffff, 1), 4), aura = capa(rayoM(0x7f6bff, .2), 4);
  const espejo = new THREE.Group(); espejo.scale.y = -1; storm.add(espejo); const refl = capa(rayoM(0x9a8cff, .2), 3, espejo); refl.instanceMatrix = aura.instanceMatrix; refl.material.side = THREE.DoubleSide;
  let bolt = null; const Yv = V(0, 1, 0), qa = new THREE.Quaternion(), m4 = new THREE.Matrix4(), va = V(), vb = V(), vs = V();
  const quebrar = (a, b, n, amp) => { let p = [a, b]; for (let k = 0; k < n; k++) { const s = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const m = p[i].clone().add(p[i + 1]).multiplyScalar(.5); m.x += (R() - .5) * amp; m.y += (R() - .5) * amp * .45; m.z += (R() - .5) * amp * .6; s.push(m, p[i + 1]); } p = s; amp *= .55; } return p; };
  const crearRayo = destino => {
    const ini = V(destino.x + (R() - .5) * 7, base() + 1.6, destino.z - 2 + (R() - .5) * 3), p = quebrar(ini, destino, 6, 4.4), seg = [];
    for (let i = 0; i < p.length - 1; i++) seg.push([p[i], p[i + 1], 1, i / (p.length - 1), true]);
    for (let k = 0; k < 9; k++) { const i = 4 + Math.floor(R() * 46), a = p[i], largo = (a.y - destino.y) * (.2 + R() * .35) + 1, b = a.clone().add(V((R() - .5) * largo * 1.8, -largo * (.55 + R() * .4), (R() - .5) * 2)), q = quebrar(a, b, 4, largo * .42); for (let j = 0; j < q.length - 1; j++) seg.push([q[j], q[j + 1], .42 * (1 - j / q.length) + .08, i / (p.length - 1) + j / (q.length - 1) * .25, false]); }
    seg.sort((a, b) => a[3] - b[3]);
    return { seg, t: 0, destino, ini, medio: p[p.length >> 1] };
  };
  const dibujarRayo = () => {
    if (!bolt) { nucleo.count = aura.count = refl.count = 0; return; }
    const lider = .55, prog = bolt.t / lider, vuelta = bolt.t - lider, golpe = vuelta < 0 ? 0 : Math.exp(-vuelta * 5) + (esc.quieto ? 0 : .5 * Math.exp(-(((vuelta - .36) / .05) ** 2)));
    let n = 0;
    for (const [a, b, w, o, principal] of bolt.seg) {
      if (vuelta < 0 && o > prog) continue;
      if (vuelta > .25 && !principal && golpe < .12) continue;
      va.subVectors(b, a); const l = va.length(); qa.setFromUnitVectors(Yv, va.multiplyScalar(1 / l)); vb.addVectors(a, b).multiplyScalar(.5);
      const punta = vuelta < 0 && prog - o < .06;
      const r = vuelta < 0 ? (punta ? .055 : .022) * Math.max(w, .4) : (.03 + .13 * golpe) * w;
      nucleo.setMatrixAt(n, m4.compose(vb, qa, vs.set(r, l * 1.05, r))); aura.setMatrixAt(n, m4.compose(vb, qa, vs.set(r * 4.2, l, r * 4.2))); n++;
    }
    nucleo.count = aura.count = refl.count = n; nucleo.instanceMatrix.needsUpdate = aura.instanceMatrix.needsUpdate = true;
    const k = vuelta < 0 ? (esc.quieto ? .5 : .9) : lim(golpe, 0, 1.3);
    nucleo.material.color.setRGB(3.2, 3.1, 4.4).multiplyScalar(vuelta < 0 ? .42 : k * (esc.quieto ? .7 : 1.6)); aura.material.opacity = vuelta < 0 ? .1 : .3 * Math.min(1, k); refl.material.opacity = aura.material.opacity * .6;
    U.flash.value = Math.max(U.flash.value, vuelta < 0 ? .03 * prog : golpe * (esc.quieto ? .25 : .95));
    U.fp.value.copy(vuelta < 0 ? bolt.ini : bolt.medio).y = base() + 2;
    if (bolt.t > 1.5) bolt = null;
  };

  // ——— Frente sonoro que viaja hasta el observador ———
  const ondas = [0, 1, 2].map(() => { const m = pon(new THREE.RingGeometry(.975, 1, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(0x9fd8ff).multiplyScalar(1.6), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, .66, 0, storm); m.visible = false; return { m, t: -1, T: 1, D: 1 }; });
  let truenos = [], bum = 0;

  // ——— Lluvia ———
  const NL = 1500, lp = new Float32Array(NL * 6), lf = new Float32Array(NL * 2);
  for (let i = 0; i < NL; i++) { const x = (R() - .5) * 46, y = R() * 18, z = -14 + R() * 34; for (let k = 0; k < 2; k++) { lp.set([x + k * .07, y + k * .55, z], i * 6 + k * 3); lf[i * 2 + k] = k; } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('cabeza', new THREE.BufferAttribute(lf, 1));
  const lluvia = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float cabeza;uniform float t;varying float k;void main(){vec3 p=position;float y0=p.y-cabeza*.55;float y=mod(y0-t*14.,18.);p.y=y+cabeza*.55;p.x+=(y-9.)*.13;k=cabeza;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float flash;varying float k;void main(){gl_FragColor=vec4(vec3(.45,.55,.8)*(1.+flash*1.5),.13*(1.-k*.8));}' }));
  lluvia.frustumCulled = false; lluvia.renderOrder = 6; storm.add(lluvia);
  // cargas inducidas (+) en los techos, bajo la nube
  const posS = cargas(masT, 26, i => { const t = techos[i % techos.length]; return i < techos.length ? [t[0], t[1] + .45, t[2] + .6] : [-20 + (i - techos.length) * 2.6, 1.25, -17]; }, .55);

  // ——— Modo «cargas»: dos esferas aisladas sobre una mesa ———
  const lab = new THREE.Group(); lab.visible = false; escena.add(lab);
  const [mx, my, mz] = MESA;
  pon(caja(7.6, .2, 1.7), tablaM, mx, 2.05, mz, lab, true); for (const s of [-1, 1]) for (const z of [-.6, .6]) pon(caja(.16, 1.45, .16), tablaM, s * 3.5, 1.28, mz + z, lab, true);
  const regla = lienzo(1024, 64, g => { g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#20180c'; g.font = '700 22px Figtree, sans-serif'; g.textAlign = 'center'; for (let i = 0; i <= 100; i += 2) { const x = 32 + i * 9.6; g.fillRect(x - 1, 0, 2, i % 10 ? 14 : 24); if (!(i % 10)) g.fillText((i / 100).toFixed(1), x, 50); } });
  pon(new THREE.PlaneGeometry(1024 / 960 * EM, .36), std(0xffffff, { map: regla, roughness: .5, emissive: 0x554f40, emissiveMap: regla }), mx, 2.3, mz + .87, lab);
  const luzL = new THREE.PointLight(0xfff0d8, 22, 14, 1.4); luzL.position.set(mx - 1, my + 2.2, mz + 3); lab.add(luzL);
  const vidrioM = new THREE.MeshPhysicalMaterial({ color: 0xbfd8e8, roughness: .08, transparent: true, opacity: .45, clearcoat: 1 });
  const signoPlano = [signo('+', 'rgba(255,255,255,0)'), signo('-', 'rgba(255,255,255,0)')];
  const esferas = [0, 1].map(i => { const g = new THREE.Group(); g.position.set(mx, my, mz); lab.add(g); const m = std(0x888888, { metalness: .65, roughness: .25 }); pon(new THREE.SphereGeometry(.26, 40, 28), m, 0, 0, 0, g, true); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: signoPlano[0], transparent: true, depthTest: false })); s.scale.setScalar(.46); s.renderOrder = 9; g.add(s); pon(new THREE.CylinderGeometry(.045, .045, my - 2.4, 12), vidrioM, 0, -(my - 2.4) / 2 - .22, 0, g); pon(new THREE.CylinderGeometry(.2, .25, .14, 24), std(0x22262c, { metalness: .6 }), 0, 2.22 - my, 0, g, true); const e = etiqueta(i ? '#d8e6ff' : '#ffe0d0', .44, g); e.position.set(0, -.6, .5); return { g, m, s, e }; });
  const MAXL = 5200, lineas = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), MAXL); lineas.frustumCulled = false; lab.add(lineas);
  const puntas = new THREE.InstancedMesh(new THREE.ConeGeometry(.04, .12, 8), new THREE.MeshBasicMaterial({ color: C(0xbfe4ff).multiplyScalar(1.3), fog: false }), 200); puntas.frustumCulled = false; lab.add(puntas);
  const fuerzas = [0, 1].map(() => { const f = flecha(0xffc22e, .04); f.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; o.renderOrder = 10; } }); lab.add(f); return f; });
  const eF = etiqueta('#ffd877', .5, lab), eR = etiqueta('#d0ffe0', .4, lab);
  let fases = [];
  const trazar = () => {
    const d = val.r * EM, q = [val.q1, val.q2], C2 = q.map((v, i) => ({ q: v * 1e-6, x: (i ? .5 : -.5) * d, y: 0 }));
    esferas.forEach((e, i) => { e.g.position.x = mx + C2[i].x; const v = q[i]; e.m.color.set(v > 0 ? 0xe0503a : v < 0 ? 0x3a78e0 : 0x8a9098); e.m.emissive.set(v > 0 ? 0x501208 : v < 0 ? 0x0a2050 : 0x000000); e.s.visible = v !== 0; e.s.material.map = signoPlano[v > 0 ? 0 : 1]; e.e.escribe(`q${i ? '₂' : '₁'} = ${v > 0 ? '+' : ''}${fmt(v, 1)} µC`); });
    const caminos = [], s = [0, 0];
    q.forEach((v, i) => {
      if (!v) return; const n = Math.round(3 + Math.abs(v)), sg = Math.sign(v);
      for (let k = 0; k < n; k++) {
        const th = (k + .5) / n * Math.PI; let x = C2[i].x + Math.cos(th) * .28, y = Math.sin(th) * .28; const pts = [[x, y]]; let fin = -1;
        for (let j = 0; j < 150; j++) { campoEn(C2, x, y, s); let m = Math.hypot(s[0], s[1]) || 1; const h = .09 + .02 * Math.hypot(x, y); const xm = x + sg * s[0] / m * h / 2, ym = y + sg * s[1] / m * h / 2; campoEn(C2, xm, ym, s); m = Math.hypot(s[0], s[1]) || 1; x += sg * s[0] / m * h; y += sg * s[1] / m * h; pts.push([x, y]); const o = C2[1 - i]; if (o.q && Math.hypot(x - o.x, y - o.y) < .27) { fin = 1 - i; break; } if (Math.hypot(x, y) > d / 2 + 2.6 || y > 2.4) break; }
        if (sg < 0 && fin >= 0 && q[fin] > 0) continue; // ya la dibujó la carga positiva
        if (sg < 0) pts.reverse();
        caminos.push(pts);
      }
    });
    let n = 0, np = 0; fases = [];
    for (const pts of caminos) for (let a = 0; a < 4; a++) {
      const phi = a * Math.PI / 2 + .35, cy = Math.cos(phi), cz = Math.sin(phi); let largo = 0;
      for (let i = 0; i < pts.length - 1 && n < MAXL; i++) {
        va.set(mx + pts[i][0], my + pts[i][1] * cy, mz + pts[i][1] * cz); vb.set(mx + pts[i + 1][0], my + pts[i + 1][1] * cy, mz + pts[i + 1][1] * cz);
        if (Math.min(va.y, vb.y) < 2.35) break;
        vs.subVectors(vb, va); const l = vs.length(); if (l < 1e-4) continue; qa.setFromUnitVectors(Yv, vs.multiplyScalar(1 / l)); largo += l;
        lineas.setMatrixAt(n, m4.compose(va.clone().add(vb).multiplyScalar(.5), qa, vs.set(.009, l * 1.1, .009))); fases[n] = largo; n++;
        if (i === Math.floor(pts.length * .4) && np < 200) puntas.setMatrixAt(np++, m4.compose(vb, qa, vs.set(1, 1, 1)));
      }
    }
    lineas.count = n; puntas.count = np; lineas.instanceMatrix.needsUpdate = puntas.instanceMatrix.needsUpdate = true;
    const F = coulomb(val.q1 * 1e-6, val.q2 * 1e-6, val.r), L = F ? lim(.42 * Math.log10(1 + Math.abs(F) * 150), .14, 1.7) : 0;
    fuerzas.forEach((f, i) => { const lado = i ? 1 : -1, dir = lado * (F > 0 ? 1 : -1); f.poner(va.set(mx + C2[i].x, my + .5, mz + .1), vb.set(dir * L, 0, 0), 1); });
    eF.position.set(mx, my + 1.35, mz); eF.escribe(F ? `F = ${fmtF(F)} · ${F < 0 ? 'se atraen' : 'se repelen'}` : 'F = 0 N');
    eR.position.set(mx, 2.62, mz + .9); eR.escribe(`r = ${fmt(val.r, 2)} m`);
    colorearLineas(0);
  };
  const colC = new THREE.Color();
  const colorearLineas = t => { for (let i = 0; i < lineas.count; i++) { const f = (fases[i] * 1.6 - t * 1.4) % 1, k = .28 + .9 * Math.max(0, 1 - ((f + 1) % 1) * 2.4); lineas.setColorAt(i, colC.setRGB(.3 * k, .72 * k, 1.1 * k)); } if (lineas.instanceColor) lineas.instanceColor.needsUpdate = true; };
  const fmtF = F => { const a = Math.abs(F); return a >= 1 ? `${fmt(a, 2)} N` : `${fmt(a * 1000, 2)} mN`; };

  // ——— Estado de la tormenta ———
  const sim = nube(); let ultimo = null, lamina = 4, lam = 0, explicado = false, avisoT = false, reloj = 0;
  const camaras = { inicio: { pos: [0, 5.2, 25], mira: [0, 9.8, -14], fov: 50, ampMax: 1.6 }, nube: { pos: [-9, 8, 12], mira: [0, base() + 5, ZC], fov: 50 }, ciudad: { pos: [10, 8.5, 1], mira: [2.4, 8.4, -20], fov: 46 }, cargas: { pos: [0, 4.9, 20.2], mira: [0, 3.55, 11], fov: 40 } };
  const encuadre = () => { camaras.inicio.mira[1] = 8.4 + val.altura * .8; camaras.nube.mira[1] = base() + 5; U.base.value = base(); nubeG.position.y = base() + 10; negN.position.y = posN.position.y = base(); };
  encuadre(); trazar();

  const destinos = () => val.pararrayos ? V(tx, PUNTA, tz) : (() => { const c = [...techos.filter(t => Math.abs(t[0] - 1) < 13 && t[2] > -30), [tx, 11.2, tz]]; const t = c[Math.floor(R() * c.length)]; return V(t[0], t[1], t[2]); })();
  const impactar = () => {
    bolt = crearRayo(destinos()); ultimo = { destino: bolt.destino.clone(), medio: bolt.medio.clone(), t: reloj };
    const T = retardo(val.dist * 1000); truenos.push({ falta: T + .55, T, dist: val.dist });
    const o = ondas.sort((a, b) => a.t < 0 ? -1 : b.t < 0 ? 1 : b.t / b.T - a.t / a.T)[0]; o.t = -.55; o.T = T; o.D = Math.hypot(OBS[0] - bolt.destino.x, OBS[1] - bolt.destino.z); o.m.position.set(bolt.destino.x, .66, bolt.destino.z); o.m.visible = false;
    audio.efecto('clic');
    if (!explicado) { explicado = true; avisar(`La luz llega al instante; el sonido tarda ${fmt(T, 1)} s en recorrer ${fmt(val.dist, 1)} km. El anillo azul muestra el trueno (distancias comprimidas en el dibujo).`, 8); }
    else if (val.pararrayos) avisar('Cayó en el pararrayos: la carga baja por el cable a tierra.', 3.5);
  };
  const brillos = []; escena.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.parent !== lab && o.material.color.r > 1) brillos.push([o.material, o.material.color.clone()]); });
  const modo = (m, mover = true) => {
    if (val.modo === m) return false; val.modo = m; const c = m === 'cargas';
    lab.visible = c; storm.visible = !c; bolt = null; truenos = []; ondas.forEach(o => { o.t = -1; o.m.visible = false; });
    escena.environmentIntensity = c ? 1.1 : .55; U.noche.value = c ? .32 : 1; esc.dof.uniforms.uAp.value = c ? .34 : .12;
    for (const [m2, col] of brillos) m2.color.copy(col).multiplyScalar(c ? .3 : 1); if (c) trazar(); if (mover) esc.ir(camaras[c ? 'cargas' : 'inicio']);
    return true;
  };
  const E_de = Q => campoSuelo(Q, val.altura * 1000) / 1000;

  return {
    ambiente: 'volcan', camaras, valores: val, sueloCamara: () => 1.2,
    get controles() {
      const m = [{ id: 'modo', t: 'o', n: 'Modo', op: [['tormenta', 'Tormenta'], ['cargas', 'Dos cargas']] }];
      return val.modo === 'tormenta'
        ? [...m, { id: 'carga', t: 'r', n: 'Carga de la nube', min: 0, max: 60, paso: 1, u: 'C', d: 0 }, { id: 'altura', t: 'r', n: 'Altura de la base de la nube', min: 1, max: 5, paso: .1, u: 'km', d: 1 }, { id: 'dist', t: 'r', n: 'Distancia al observador', min: .3, max: 12, paso: .1, u: 'km', d: 1 }, { id: 'pararrayos', t: 's', n: 'Pararrayos en la torre' }]
        : [...m, { id: 'q1', t: 'r', n: 'Carga 1', min: -5, max: 5, paso: .5, u: 'µC', d: 1 }, { id: 'q2', t: 'r', n: 'Carga 2', min: -5, max: 5, paso: .5, u: 'µC', d: 1 }, { id: 'r', t: 'r', n: 'Separación', min: .1, max: 1, paso: .05, u: 'm', d: 2 }];
    },
    poner(id, v) {
      if (id === 'modo') { if (v !== 'tormenta' && v !== 'cargas') return; modo(v); audio.efecto('toque'); return true; }
      if (id === 'pararrayos') { val.pararrayos = !!v; rod.visible = val.pararrayos; audio.efecto('clic'); if (val.pararrayos) avisar('Pararrayos instalado: la punta concentra el campo y ofrece un camino seguro a tierra.', 5); return; }
      val[id] = +v;
      if (id === 'q1' || id === 'q2' || id === 'r') { trazar(); if (id !== 'r') audio.efecto('chispa', .3); return; }
      if (id === 'altura') { encuadre(); if (esc.toma === camaras.inicio || esc.toma === camaras.nube) esc.ir(esc.toma); }
      if (id === 'carga' && !avisoT && val.carga >= cargaCritica(val.altura * 1000, val.pararrayos)) { avisoT = true; avisar('El campo ya supera el umbral: la nube se descargará en cuanto se acumule la carga.', 5); }
    },
    estado() {
      const F = coulomb(val.q1 * 1e-6, val.q2 * 1e-6, val.r);
      return { ...val, E: E_de(val.carga), rayos: sim.rayos, enPararrayos: sim.enPararrayos, retardo: retardo(val.dist * 1000), Fe: Math.abs(F), atrae: F < 0, umbral: umbral(val.pararrayos) / 1000, cargaNube: sim.Q, cargaCritica: cargaCritica(val.altura * 1000, val.pararrayos) };
    },
    lecturas() {
      if (val.modo === 'cargas') {
        const F = coulomb(val.q1 * 1e-6, val.q2 * 1e-6, val.r), E = campoEn([{ q: val.q1 * 1e-6, x: -val.r / 2, y: 0 }, { q: val.q2 * 1e-6, x: val.r / 2, y: 0 }], 0, 0);
        return [['Fuerza eléctrica', F ? fmtF(F) : '0 N'], ['Tipo', F < 0 ? 'atracción (signos opuestos)' : F > 0 ? 'repulsión (mismo signo)' : 'sin fuerza'], ['Ley de Coulomb', 'F = k·q₁·q₂/r²'], ['Separación', `${fmt(val.r, 2)} m`], ['Campo a mitad de camino', `${fmt(Math.abs(E[0]) / 1000, 1)} kV/m`]];
      }
      const t = truenos.length ? Math.min(...truenos.map(x => x.falta)) : 0;
      return [['Carga acumulada ahora', `${fmt(sim.Q, 1)} C`], ['Campo en el suelo (aprox.)', `${fmt(E_de(sim.Q), 1)} kV/m · salta a ${fmt(umbral(val.pararrayos) / 1000, 0)}`], ['Carga necesaria', `${fmt(cargaCritica(val.altura * 1000, val.pararrayos), 1)} C`], ['Trueno a ' + fmt(val.dist, 1) + ' km', `tarda ${fmt(retardo(val.dist * 1000), 1)} s`], ['Llega en', t > 0 ? `${fmt(t, 1)} s` : '—'], ['Rayos', `${sim.rayos} · al pararrayos ${sim.enPararrayos}`]];
    },
    puntos: [
      { id: 'nube', n: 'Cumulonimbo', p: () => [-5, base() + 5, ZC + 10], cam: 'nube' },
      { id: 'canal', n: 'Canal del rayo', p: () => ultimo ? ultimo.medio.toArray() : [-.8, base() * .72 + 2, -22], cam: 'inicio' },
      { id: 'pararrayos', n: 'Pararrayos', p: () => [tx, val.pararrayos ? PUNTA : 11.3, tz], cam: 'ciudad' },
      { id: 'suelo', n: 'Carga inducida en el suelo', p: () => [-11, 1.2, -17], cam: 'ciudad' },
      { id: 'cargas', n: 'Ley de Coulomb', p: () => val.modo === 'cargas' ? [mx, my + 1.9, mz] : [6.2, 1.1, 11], cam: 'cargas' }
    ],
    grafica: {
      get titulo() { return val.modo === 'cargas' ? 'Fuerza según la separación: 1/r²' : 'Campo en el suelo según la carga (kV/m)'; },
      get leyenda() { return val.modo === 'cargas' ? [['|F|', '#ffc22e']] : [['campo a esta altura', '#7fb8ff'], ['umbral de descarga', '#ff7a5a']]; },
      dibujar(g, w, h) {
        const X = 36, Y = h - 18, ax = w - X - 8, ay = Y - 10; g.font = '600 11px Figtree, sans-serif'; g.strokeStyle = '#8b97a5'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, 6); g.lineTo(X, Y); g.lineTo(w - 4, Y); g.stroke(); g.fillStyle = '#dfe7ef';
        const linea = (f, col) => { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 80; i++) { const [x, y] = f(i / 80); i ? g.lineTo(X + x * ax, Y - y * ay) : g.moveTo(X + x * ax, Y - y * ay); } g.stroke(); };
        const punto = (x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(X + x * ax, Y - y * ay, 4.5, 0, 7); g.fill(); g.fillStyle = '#dfe7ef'; };
        if (val.modo === 'cargas') {
          const F = r => Math.abs(coulomb(val.q1 * 1e-6, val.q2 * 1e-6, r)), mxF = F(.1) || 1;
          linea(u => { const r = .1 + .9 * u; return [u, F(r) / mxF]; }, '#ffc22e'); punto((val.r - .1) / .9, F(val.r) / mxF, '#fff');
          g.textAlign = 'left'; g.fillText(fmtF(mxF), X + 6, 14); g.fillText('0.1 m', X, h - 4); g.textAlign = 'right'; g.fillText('1.0 m', w - 4, h - 4);
        } else {
          const u = umbral(val.pararrayos) / 1000, mxE = u * 2.5;
          linea(x => [x, Math.min(1, E_de(x * 60) / mxE)], '#7fb8ff'); linea(x => [x, u / mxE], '#ff7a5a');
          punto(val.carga / 60, Math.min(1, E_de(val.carga) / mxE), '#fff'); punto(sim.Q / 60, Math.min(1, E_de(sim.Q) / mxE), '#7fb8ff');
          g.textAlign = 'right'; g.fillText(fmt(u, 0), X - 4, Y - u / mxE * ay + 4); g.fillText(fmt(mxE, 0), X - 4, 14); g.fillText('60 C', w - 4, h - 4); g.textAlign = 'left'; g.fillText('0', X, h - 4);
        }
      }
    },
    alIr(c) { const m = c === 'cargas' ? 'cargas' : 'tormenta'; if (modo(m, false)) refrescar(); },
    tocar(ray) {
      if (val.modo === 'cargas') return ray.intersectObjects(esferas.map(e => e.g), true).length ? 'cargas' : undefined;
      if (ray.intersectObject(obs, true).length) { audio.efecto('toque'); avisar(`El observador está a ${fmt(val.dist, 1)} km: oye el trueno ${fmt(retardo(val.dist * 1000), 1)} s después de ver el rayo. Cuenta los segundos y divide entre 3: salen los kilómetros.`, 7); return; }
      if (ray.intersectObject(nubeG).length) return 'nube';
    },
    tick(dt, t) {
      U.t.value = t; reloj += dt; dt = Math.min(dt, .1);
      U.flash.value *= Math.exp(-dt * 9);
      const tormenta = val.modo === 'tormenta';
      if (tormenta) {
        if (!bolt && cargar(sim, { meta: val.carga, h: val.altura * 1000, pararrayos: val.pararrayos }, dt)) impactar();
        // relámpagos suaves dentro de la nube (no llegan al suelo ni cuentan como rayos)
        lamina -= dt; if (lamina < 0) { lamina = 5 + R() * 6; lam = .001; U.fp.value.set((R() - .5) * 22, base() + 3 + R() * 8, ZC + 6); }
        if (lam > 0) { lam += dt; const k = Math.exp(-(((lam - .25) / .14) ** 2)) * (esc.quieto ? .12 : .32); U.flash.value = Math.max(U.flash.value, k); if (lam > .8) lam = 0; }
        if (bolt) bolt.t += dt;
      }
      dibujarRayo();
      U.q.value += ((tormenta ? lim(.06 + sim.Q / Math.max(12, cargaCritica(val.altura * 1000, val.pararrayos) * 1.15), 0, 1) : .03) - U.q.value) * (1 - Math.exp(-dt * 6));
      const q = U.q.value; negN.geometry.setDrawRange(0, Math.round(6 + q * 54)); posN.geometry.setDrawRange(0, Math.round(4 + q * 36)); posS.geometry.setDrawRange(0, Math.round(q * 26)); negN.material.opacity = posN.material.opacity = .45 + q * .45;
      destello.intensity = U.flash.value * 3.2; luna.intensity = tormenta ? .75 : 1.1;
      halo.scale.setScalar(.25 + q * 1.3 * (.85 + .15 * Math.sin(t * 17)));
      balizas.forEach((b, i) => b.material.opacity = Math.sin(t * 2.2 + i) > .2 ? 1 : .12);
      for (const a of autos) { a.x = (a.x + a.dir * a.v * dt + 56) % 56; a.m.position.x = -27 + a.x; }
      barcos.forEach((b, i) => { b.position.y = Math.sin(t * 1.1 + i * 2) * .05; b.rotation.z = Math.sin(t * .8 + i) * .035; });
      for (const x of truenos) { x.falta -= dt; if (x.falta <= 0) { bum = 1.8; audio.efecto('temblor'); if (x.dist < 2) audio.efecto('explosion', lim(2 - x.dist, .5, 1.5)); } }
      truenos = truenos.filter(x => x.falta > 0); bum = Math.max(0, bum - dt);
      for (const o of ondas) if (o.t !== -1) { o.t += dt; const k = o.t / o.T; o.m.visible = k > 0 && k < 1.12; if (o.m.visible) { o.m.scale.setScalar(Math.max(.05, k * o.D)); o.m.material.opacity = .75 * (1 - suave(1, 1.12, k)); } if (k > 1.12) o.t = -1; }
      eObs.escribe(bum > 0 ? '¡BRRUUM!' : truenos.length ? `trueno en ${fmt(Math.min(...truenos.map(x => x.falta)), 1)} s` : `observador a ${fmt(val.dist, 1)} km`);
      if (!tormenta) { colorearLineas(t); }
    }
  };
}
