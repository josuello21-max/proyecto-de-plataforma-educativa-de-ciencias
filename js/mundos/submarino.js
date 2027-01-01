// Acuario de laboratorio: Arquímedes. Objetos que flotan o se hunden y un submarino en corte con tanques de lastre.
import { azar, fbm, detallar, instancias, colorear, matriz, lienzo, flecha, lim, mez, suave, fmt, tubo, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { G, FONDO, LIQUIDOS, OBJETOS, masa, densidad, nuevo, fuerzas, avanzar } from '../modelos/submarino.js';

const S = 8, PISO = .36, SURF = PISO + FONDO * S, W = 10.4, D = 3.6, TOPE = SURF + 1.05; // S: unidades de escena por metro
const INICIO = { objeto: 'submarino', lastre: 0, liquido: 'agua dulce' };
const R_SUB = .62, L_SUB = 1.9; // radio y medio largo del casco
const radioSub = x => R_SUB * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x / L_SUB), 3.2)));
const LIQ = { 'agua dulce': { c: 0x4fb4dc, a: .55, t: 0x8fd8ee }, 'agua de mar': { c: 0x1f8f92, a: .68, t: 0x5cc4b4 }, 'aceite': { c: 0xc89014, a: .74, t: 0xf2c445 } };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { ...INICIO };
  let s = nuevo(), pruebas = 0, ultima = '', avisado = {};
  const lab = laboratorio(esc, escena);
  // se despeja la repisa detrás del acuario: un pizarrón deja leer mejor el agua
  for (const o of escena.children) if (o !== lab.pared && o.position.z < -6) o.visible = false;
  esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .22; esc.fin.uniforms.uSat.value = 1.1;

  const put = (g, geo, mat, x = 0, y = 0, z = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc6ccd3, metalness: 1, roughness: .28 }), negro = std(0x1c1f24, { roughness: .6, metalness: .3 });

  // ——— Pizarrón ———
  { const t = lienzo(1536, 768, (g, w, h) => { g.fillStyle = '#1e3b34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${R() * .035})`; g.fillRect(R() * w, R() * h, 2 + R() * 30, 1 + R() * 3); }
      g.fillStyle = 'rgba(240,244,232,.88)'; g.strokeStyle = 'rgba(240,244,232,.7)'; g.lineWidth = 5; g.font = '600 60px Figtree, sans-serif'; g.fillText('Principio de Arquímedes', 70, 100); g.font = '500 48px Figtree, sans-serif'; g.fillText('E = ρ líquido · V sumergido · g', 70, 190); g.fillText('P = m · g', 70, 264);
      g.textAlign = 'right'; g.fillText('agua dulce  1000 kg/m³', w - 70, 100); g.fillText('agua de mar  1025 kg/m³', w - 70, 172); g.fillText('aceite  920 kg/m³', w - 70, 244); });
    const p = put(escena, new THREE.PlaneGeometry(14, 7), std(0xffffff, { map: t, roughness: .92 }), 0, 4.3, -7.2, false);
    const madera = std(0x7a5230, { roughness: .6 }); for (const y of [.75, 7.85]) put(escena, new THREE.BoxGeometry(14.3, .18, .2), madera, 0, y, -7.15); for (const x of [-7.07, 7.07]) put(escena, new THREE.BoxGeometry(.18, 7.2, .2), madera, x, 4.3, -7.15); }

  // ——— Líquido: tiñe lo sumergido y dibuja cáusticas ———
  const U = { t: { value: 0 }, tinte: { value: C(LIQ[val.liquido].t) }, liq: { value: C(LIQ[val.liquido].c) }, op: { value: LIQ[val.liquido].a }, onda: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -99, 0)) }, clar: { value: 1 } };
  const mojar = (m, { caus = .5 } = {}) => {
    const prev = m.onBeforeCompile, clave = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      prev.call(m, sh, r); Object.assign(sh.uniforms, { uT: U.t, uTinteL: U.tinte, uClar: U.clar });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMj;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvMj=(modelMatrix*q).xyz;}');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMj;uniform float uT,uClar;uniform vec3 uTinteL;\nfloat vnM(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 h=i.xy+i.z*vec2(37.,17.);float a=fract(sin(dot(h,vec2(12.99,78.23)))*43758.5),b=fract(sin(dot(h+vec2(1,0),vec2(12.99,78.23)))*43758.5),c=fract(sin(dot(h+vec2(0,1),vec2(12.99,78.23)))*43758.5),d=fract(sin(dot(h+vec2(1,1),vec2(12.99,78.23)))*43758.5);float k=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);h+=vec2(37.,17.);a=fract(sin(dot(h,vec2(12.99,78.23)))*43758.5);b=fract(sin(dot(h+vec2(1,0),vec2(12.99,78.23)))*43758.5);c=fract(sin(dot(h+vec2(0,1),vec2(12.99,78.23)))*43758.5);d=fract(sin(dot(h+vec2(1,1),vec2(12.99,78.23)))*43758.5);return mix(k,mix(mix(a,b,f.x),mix(c,d,f.x),f.y),f.z);}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float hd=${SURF.toFixed(3)}-vMj.y;float dentro=smoothstep(-.015,.015,hd)*step(abs(vMj.x),${(W / 2).toFixed(2)})*step(abs(vMj.z),${(D / 2).toFixed(2)});
         diffuseColor.rgb*=mix(vec3(1.),uTinteL,dentro*clamp(.25+hd*.07,0.,.7));
         vec2 q=vMj.xz*1.7+vMj.y*.4;q+=vec2(vnM(vec3(q*.8,uT*.4)),vnM(vec3(q*.8+7.,uT*.35)))*1.2;float k=pow(max(1.-abs(vnM(vec3(q*1.4,uT*.6))-vnM(vec3(q*1.4+11.,uT*.5))),0.),10.);
         totalEmissiveRadiance+=(diffuseColor.rgb+.03)*uTinteL*k*dentro*${caus.toFixed(2)}*uClar;
         totalEmissiveRadiance+=vec3(.5,.85,1.)*exp(-abs(hd)*45.)*.18*step(abs(vMj.x),${(W / 2).toFixed(2)})*step(abs(vMj.z),${(D / 2).toFixed(2)});}`);
    };
    m.customProgramCacheKey = () => clave + '|mojar' + caus; return m;
  };

  // ——— Acuario ———
  const tanque = new THREE.Group(); escena.add(tanque);
  put(tanque, new THREE.BoxGeometry(W + .34, .22, D + .34), negro, 0, .11, 0);
  const grava = mojar(detallar(std(0x8a7a62, { roughness: .95 }), { escala: 3, color2: 0x4f4334, contraste: 1.4, relieve: .02 }), { caus: 1.1 });
  put(tanque, new THREE.BoxGeometry(W - .06, .12, D - .06), grava, 0, .28, 0, false);
  { const g = new THREE.IcosahedronGeometry(1, 1), m = mojar(std(0xffffff, { roughness: .85 }), { caus: 1.1 }), im = instancias(g, m, 900, i => { const borde = i < 300, x = (R() - .5) * (W - .35), z = borde ? -D / 2 + .15 + R() * R() * 1.1 : (R() - .5) * (D - .3), e = .025 + R() * R() * (borde ? .14 : .06); return matriz(x, PISO - .03 + e * .25, z, R() * 3, R() * 6, R() * 3, e * 1.3, e * .65, e); }, { sombra: false });
    colorear(im, (i, c) => c.set([0xb9a78a, 0x8f8272, 0x6e675e, 0xcdbd9a, 0x93705a][Math.floor(R() * 5)])); tanque.add(im); }
  // Fondo y lados teñidos: dan profundidad al líquido
  const lado = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 w;varying vec3 n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w,n;uniform float t,op;uniform vec3 liq;${GLSL_RUIDO}
    void main(){float y=clamp((w.y-${PISO.toFixed(3)})/${(SURF - PISO).toFixed(3)},0.,1.);vec3 c=liq*(.08+.55*y*y);
     float r=pow(vnoise(vec3(w.x*2.3+w.y*.9+sin(t*.3),t*.15,w.z*2.))*vnoise(vec3(w.x*.9-w.y*.3-t*.08,3.,w.z)),2.);c+=liq*r*y*y*1.6;
     gl_FragColor=vec4(c,op*(1.-.18*y));}` });
  const alto = SURF - PISO;
  { const p = put(tanque, new THREE.PlaneGeometry(W - .04, alto), lado, 0, PISO + alto / 2, -D / 2 + .03, false); p.renderOrder = 1;
    for (const k of [-1, 1]) { const q = put(tanque, new THREE.PlaneGeometry(D - .06, alto), lado, k * (W / 2 - .02), PISO + alto / 2, 0, false); q.rotation.y = -k * Math.PI / 2; q.renderOrder = 1; } }
  // Cara frontal del líquido, casi transparente, y línea de agua
  const frente = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec2 u;varying vec3 w;uniform float t,op;uniform vec3 liq;
    void main(){float y=u.y;float lin=exp(-(1.-y)*${(alto * 38).toFixed(1)});float borde=exp(-min(u.x,1.-u.x)*90.);
     vec3 c=liq*(.35+.4*y)+vec3(.75,.95,1.)*(lin*1.1+borde*.25);float a=(.05+.1*(1.-y))*(.6+op)+lin*.65+borde*.12;gl_FragColor=vec4(c,a);}` });
  const caraF = put(tanque, new THREE.PlaneGeometry(W - .04, alto), frente, 0, PISO + alto / 2, D / 2 - .02, false); caraF.renderOrder = 8;
  // Superficie con ondas
  const sup = put(tanque, new THREE.PlaneGeometry(W - .04, D - .06, 150, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `uniform float t;uniform vec4 onda[4];varying vec3 w,n;
    float alt(vec2 p){float h=sin(p.x*3.1+t*1.6)*.006+sin(p.y*5.3-t*2.1+p.x)*.005;for(int i=0;i<4;i++){vec4 o=onda[i];float e=t-o.z;if(e>0.&&e<5.){float r=length(p-o.xy),f=r-e*2.1;h+=o.w*sin(f*11.)*exp(-f*f*2.2)*exp(-e*.9)/(1.+r*.6);}}return h;}
    void main(){vec3 p=position;float h=alt(p.xz),e=.04;n=normalize(vec3(h-alt(p.xz+vec2(e,0.)),e,h-alt(p.xz+vec2(0.,e))));p.y+=h;w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w,n;uniform vec3 liq;uniform float op;
    void main(){vec3 v=normalize(cameraPosition-w),nn=normalize(n);float fr=pow(1.-abs(dot(v,nn)),3.);vec3 r=reflect(-v,nn);
     float sol=pow(max(dot(r,normalize(vec3(-.65,.6,.35))),0.),60.)+pow(max(dot(r,normalize(vec3(.1,.5,-.85))),0.),90.)*.8;
     vec3 c=mix(liq*.8,vec3(.85,.95,1.),fr*.7)+vec3(2.2,2.,1.7)*sol+liq*(nn.x+nn.z)*1.5;gl_FragColor=vec4(c,clamp(.16+fr*.5+sol,0.,.9));}` }), 0, SURF, 0, false);
  sup.renderOrder = 7;
  // Cristal, cantos y marco
  const mv = vidrio(0xe8fbff, .025); mv.envMapIntensity = .9;
  { const h = TOPE - .22; for (const [x, z, ry, w] of [[0, D / 2, 0, W], [0, -D / 2, Math.PI, W], [W / 2, 0, Math.PI / 2, D], [-W / 2, 0, -Math.PI / 2, D]]) { const p = put(tanque, new THREE.PlaneGeometry(w, h), mv, x, .22 + h / 2, z, false); p.rotation.y = ry; p.renderOrder = 9; }
    const junta = std(0x9fd8d4, { transparent: true, opacity: .55, roughness: .15, emissive: 0x1a3a3a });
    for (const x of [-1, 1]) for (const z of [-1, 1]) put(tanque, new THREE.BoxGeometry(.07, h, .07), junta, x * W / 2, .22 + h / 2, z * D / 2, false);
    for (const z of [-1, 1]) put(tanque, new THREE.BoxGeometry(W + .16, .13, .13), negro, 0, TOPE, z * D / 2);
    for (const x of [-1, 1]) put(tanque, new THREE.BoxGeometry(.13, .13, D + .16), negro, x * W / 2, TOPE, 0); }
  // Regla de profundidad (cm)
  { const t = lienzo(128, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(245,250,252,.95)'; g.font = '700 34px Figtree, sans-serif'; g.textBaseline = 'middle'; for (let cm = 0; cm <= 65; cm += 5) { const y = 14 + cm / 65 * (h - 28), g10 = cm % 10 === 0; g.fillRect(0, y - 2, g10 ? 46 : 26, g10 ? 5 : 3); if (g10) g.fillText(cm, 54, y); } });
    const h = alto * 1024 / (1024 - 28), r = put(tanque, new THREE.PlaneGeometry(h / 8, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), -W / 2 + .42, PISO + alto / 2, D / 2 + .012, false); r.renderOrder = 10; }
  // Brazo que sostiene el objeto antes de soltarlo
  const YB = TOPE + 1.75;
  put(escena, new THREE.CylinderGeometry(.07, .07, YB, 16), acero, -W / 2 - .65, YB / 2, -D / 2 - .1); put(escena, new THREE.CylinderGeometry(.4, .46, .16, 32), negro, -W / 2 - .65, .08, -D / 2 - .1);
  { const a = V(-W / 2 - .65, YB, -D / 2 - .1), b = V(0, YB, 0); put(escena, tubo([a.toArray(), a.clone().lerp(b, .5).toArray(), b.toArray()], .05, 8, 10), acero, 0, 0, 0); put(escena, new THREE.SphereGeometry(.12, 20, 14), negro, ...a.toArray()); put(escena, new THREE.CylinderGeometry(.14, .14, .22, 20), negro, 0, YB, 0); }
  const hilo = put(escena, new THREE.CylinderGeometry(.012, .012, 1, 6).translate(0, -.5, 0), std(0xe8e0c8), 0, YB, 0, false);
  const pinza = new THREE.Group(); escena.add(pinza); put(pinza, new THREE.SphereGeometry(.09, 16, 12), acero, 0, .04, 0); put(pinza, new THREE.TorusGeometry(.08, .022, 8, 24, Math.PI * 1.4), acero, 0, -.09, 0).rotation.z = -.2;

  // ═════ Objetos (origen en el punto más bajo) ═════
  const objs = {}; const obj = id => { const g = new THREE.Group(); g.visible = id === val.objeto; escena.add(g); return (objs[id] = g); };
  const M = (color, o, d) => mojar(d ? detallar(std(color, o), d) : std(color, o));
  // Madera
  { const g = obj('madera'), m = M(0xb77c42, { roughness: .6 }, { escala: 1.4, estirar: [.35, 3.4, 3.4], color2: 0x6e401c, contraste: 1.6, relieve: .015, extra: 'float an=sin(length(vObj.yz-vec2(-.8,.35))*34.+fbm(vObj*2.)*7.);diffuseColor.rgb*=.86+.2*smoothstep(-.3,.6,an);' });
    const sh = new THREE.Shape(), w = .93, h = .58, r = .07; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
    put(g, new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelThickness: .03, bevelSize: .02, bevelSegments: 2 }).translate(0, .6, -.55), m);
    const anillos = lienzo(256, 160, (c, W2, H2) => { c.fillStyle = '#c59258'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#7b4a22'; for (let k = 8; k < 260; k += 13) { c.lineWidth = 2 + R() * 3; c.beginPath(); for (let a = 0; a <= 6.4; a += .2) { const rr = k * (1 + .04 * Math.sin(a * 5 + k)); c[a ? 'lineTo' : 'moveTo'](W2 * .35 + Math.cos(a) * rr, H2 * 1.05 + Math.sin(a) * rr); } c.stroke(); } });
    for (const k of [-1, 1]) { const t = put(g, new THREE.PlaneGeometry(1.04, 1.08), mojar(std(0xffffff, { map: anillos, roughness: .7 })), k * .952, .6, 0, false); t.rotation.y = k * Math.PI / 2; } }
  // Bola de hierro
  { const g = obj('hierro'); put(g, new THREE.SphereGeometry(.47, 64, 44), M(0x8b9099, { metalness: .92, roughness: .36 }, { escala: 5, color2: 0x4c3a30, contraste: 1.3, relieve: .008 }), 0, .47, 0); put(g, new THREE.TorusGeometry(.085, .028, 10, 24), M(0x8a8e96, { metalness: 1, roughness: .3 }), 0, .99, 0); put(g, new THREE.CylinderGeometry(.09, .12, .08, 20), M(0x73777f, { metalness: .9, roughness: .4 }), 0, .93, 0); }
  // Naranja
  { const g = obj('naranja'), gg = new THREE.SphereGeometry(.52, 72, 52), p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + fbm(x * 4, y * 4, z * 4, 2) * .025 - .06 * Math.exp(-((y - .52) ** 2 + x * x + z * z) * 40); p.setXYZ(i, x * k, y * k * .98, z * k); } gg.computeVertexNormals();
    put(g, gg, M(0xf58a10, { roughness: .42 }, { escala: 14, color2: 0xe56a00, contraste: 2, relieve: .02 }), 0, .52, 0);
    put(g, new THREE.CylinderGeometry(.03, .045, .09, 10), M(0x5a6b22, {}), 0, 1.02, 0); const hoja = new THREE.SphereGeometry(1, 20, 10); const h = put(g, hoja, M(0x2f7d2a, { roughness: .45 }), .2, 1.05, .02); h.scale.set(.24, .02, .11); h.rotation.set(.2, .25, .28); }
  // Barco de hierro: casco fino en corte, con el aire a la vista
  { const g = obj('barco'), chapa = M(0x8d3a28, { metalness: .65, roughness: .45, side: THREE.DoubleSide }, { escala: 4, color2: 0x6a2b1e, contraste: 1, relieve: .006 }), gris = M(0xb9c0c2, { metalness: .15, roughness: .7, side: THREE.DoubleSide });
    const nu = 60, nv = 14, casco = (esp, x0, x1, z0) => { const P = [], I = []; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, b = (.74 - esp) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.2 : 5)), .6), x = mez(x0, x1, i / nu), yq = .02 + esp + .42 * suave(.55, 1, u) + .08 * suave(.8, 1, -u);
        for (let j = 0; j <= nv; j++) { const a = Math.PI * (.5 + j / nv * .5), z = Math.cos(a) * b * (Math.PI / Math.PI), y = mez(yq, 1.08, 1 - Math.pow(Math.sin(a), .55)); P.push(x, j === 0 ? yq : y, z - z0); } }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    // mitad de atrás (z ≤ 0): la de delante está cortada para ver el aire
    const ext = casco(0, -1.65, 1.75, 0), int_ = casco(.06, -1.59, 1.66, 0); put(g, ext, chapa); put(g, int_, gris);
    const borde = (geo, j) => { const p = geo.attributes.position, pts = []; for (let i = 0; i <= nu; i += 2) pts.push([p.getX(i * (nv + 1) + j), p.getY(i * (nv + 1) + j), p.getZ(i * (nv + 1) + j)]); return pts; };
    for (const j of [0, nv]) put(g, tubo(borde(ext, j), .03, 80, 8), M(0xe8e4da, { metalness: .6, roughness: .35 }), 0, 0, 0, false);
    // canto cortado de la chapa de hierro
    { const a = borde(ext, 0), b = borde(int_, 0), sh = new THREE.Shape(a.map(q => new THREE.Vector2(q[0], q[1]))); sh.lineTo(a.at(-1)[0], 1.08); sh.lineTo(b.at(-1)[0] - .03, 1.08); for (const q of [...b].reverse()) sh.lineTo(q[0], q[1] + .025); sh.lineTo(b[0][0] + .03, 1.08); sh.lineTo(a[0][0], 1.08);
      put(g, new THREE.ShapeGeometry(sh), M(0xd8492c, { roughness: .45, emissive: 0x3a0e04, side: THREE.DoubleSide }), 0, 0, .004, false); }
    // cubierta, puente y chimenea
    put(g, new THREE.BoxGeometry(2.5, .05, .3), gris, -.1, 1.07, -.55);
    put(g, new THREE.BoxGeometry(.62, .42, .5), M(0xece6da, {}), -1, 1.3, -.34); put(g, new THREE.BoxGeometry(.7, .06, .58), M(0x34506a, {}), -1, 1.53, -.34);
    for (let i = 0; i < 4; i++) put(g, new THREE.BoxGeometry(.09, .1, .02), M(0x18313f, { roughness: .15, emissive: 0x153040 }), -1.22 + i * .15, 1.33, -.08, false);
    put(g, new THREE.CylinderGeometry(.1, .12, .38, 20), M(0xd9a11e, {}), -.5, 1.28, -.4); put(g, new THREE.CylinderGeometry(.105, .105, .08, 20), negro, -.5, 1.5, -.4);
    for (let i = 0; i < 5; i++) put(g, new THREE.BoxGeometry(.012, .26, .012), acero, .1 + i * .3, 1.22, -.45, false);
    put(g, new THREE.BoxGeometry(1.22, .012, .012), acero, .7, 1.34, -.45, false);
    // mamparos y cajas
    for (const [x, b] of [[-1.25, .6], [.9, .58]]) { const sh = new THREE.Shape(); sh.moveTo(0, .1); sh.quadraticCurveTo(-b, .15, -b, 1.05); sh.lineTo(0, 1.05); const m = put(g, new THREE.ShapeGeometry(sh), gris, x, 0, 0, false); m.rotation.y = -Math.PI / 2; }
    for (const [x, y, z, c] of [[-.75, .22, -.33, 0xc8903c], [-.42, .22, -.38, 0xa8742c], [-.6, .5, -.36, 0xc8903c]]) put(g, new THREE.BoxGeometry(.28, .26, .28), M(c, { roughness: .8 }), x, y, z); }
  // ——— Submarino en corte ———
  const sub = obj('submarino'), casco = new THREE.Group(); casco.position.y = R_SUB; sub.add(casco);
  const pintura = M(0xf0a818, { roughness: .32, metalness: .25 }, { escala: 3, color2: 0xd98c0c, contraste: .8, extra: 'float ju=smoothstep(.012,0.,abs(fract(vObj.x*2.4)-.5)*.42);diffuseColor.rgb*=1.-.28*ju;' });
  const interior = M(0x9fb2b4, { roughness: .7, side: THREE.BackSide, emissive: 0x11181a });
  const perfil = (k, x0 = -L_SUB, x1 = L_SUB, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = mez(x0, x1, -Math.cos(i / n * Math.PI) * .5 + .5); return [Math.max(.001, radioSub(x) - k), x]; });
  const mitad = (k, mat, sombra = true) => { const t = new THREE.LatheGeometry(perfil(k).map(p => new THREE.Vector2(...p)), 40, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2); return put(casco, t, mat, 0, 0, 0, sombra); };
  mitad(0, pintura); mitad(.07, interior, false);
  // canto del corte
  { const sh = new THREE.Shape(perfil(0).map(([r, x]) => new THREE.Vector2(x, r))); for (const [r, x] of perfil(0).reverse()) sh.lineTo(x, -r); const h = new THREE.Path(perfil(.07, -L_SUB + .12, L_SUB - .12).map(([r, x]) => new THREE.Vector2(x, r))); for (const [r, x] of perfil(.07, -L_SUB + .12, L_SUB - .12).reverse()) h.lineTo(x, -r); sh.holes.push(h);
    put(casco, new THREE.ShapeGeometry(sh), M(0xffd66a, { roughness: .4, emissive: 0x4a3200 }), 0, 0, .002, false); }
  // torre, periscopio, antena, timones y hélice
  const torre = (() => { const sh = new THREE.Shape(); sh.moveTo(-.42, 0); sh.lineTo(-.3, .38); sh.quadraticCurveTo(-.27, .44, -.18, .44); sh.lineTo(.22, .44); sh.quadraticCurveTo(.38, .42, .42, 0); return put(casco, new THREE.ExtrudeGeometry(sh, { depth: .26, bevelThickness: .05, bevelSize: .04, bevelSegments: 3 }).translate(0, 0, -.31), pintura, -.05, R_SUB - .05, 0); })();
  put(casco, new THREE.CylinderGeometry(.028, .028, .42, 10), M(0x6a7078, { metalness: .9, roughness: .3 }), .1, R_SUB + .58, -.15); put(casco, new THREE.CylinderGeometry(.04, .04, .16, 10), M(0x6a7078, { metalness: .9, roughness: .3 }), .16, R_SUB + .78, -.15).rotation.z = Math.PI / 2;
  put(casco, new THREE.SphereGeometry(.035, 10, 8), std(0xff4030, { emissive: 0xff2010, emissiveIntensity: 2 }), -.2, R_SUB + .45, -.15, false);
  const aleta = M(0xd9730c, { roughness: .35, metalness: .3 });
  for (const y of [1, -1]) { const a = put(casco, new THREE.BoxGeometry(.28, .36, .05), aleta, -1.72, y * .36, -.06); a.rotation.z = y * .35; }
  put(casco, new THREE.BoxGeometry(.3, .05, .55), aleta, -1.65, 0, -.35); put(casco, new THREE.BoxGeometry(.24, .05, .4), aleta, 1.35, .05, -.5);
  const helice = new THREE.Group(); helice.position.set(-L_SUB - .1, 0, 0); casco.add(helice);
  { const bronce = M(0xc59a48, { metalness: 1, roughness: .3 }); put(helice, new THREE.SphereGeometry(.085, 16, 12), bronce, 0, 0, 0); for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.x = i * Math.PI / 2; helice.add(p); const b = put(p, new THREE.SphereGeometry(1, 16, 10), bronce, 0, .21, 0); b.scale.set(.03, .19, .09); b.rotation.y = .6; }
    put(casco, new THREE.CylinderGeometry(.035, .035, .95, 10), acero, -1.5, 0, -.02).rotation.z = Math.PI / 2; }
  // ojos de buey
  for (const x of [-.45, .05, .55]) { put(casco, new THREE.TorusGeometry(.105, .026, 10, 28), acero, x, .14, -radioSub(x) + .085, false); put(casco, new THREE.CircleGeometry(.1, 24), std(0x9fdcff, { emissive: 0x2a86b0, emissiveIntensity: 1.2, roughness: .1 }), x, .14, -radioSub(x) + .083, false); }
  // cubierta interior, baterías, botellas de aire, tripulante
  put(casco, new THREE.BoxGeometry(1.42, .035, .82), M(0x5a6670, { metalness: .6, roughness: .5 }), 0, -.2, -.24);
  for (let i = 0; i < 9; i++) { put(casco, new THREE.BoxGeometry(.12, .2, .24), M(0x2c3f58, { roughness: .5 }), -.6 + i * .15, -.345, -.14); put(casco, new THREE.CylinderGeometry(.018, .018, .035, 8), M(0xd8a030, { metalness: 1, roughness: .3 }), -.6 + i * .15, -.23, -.07, false); }
  for (const z of [-.3, -.12]) { const b = put(casco, new THREE.CapsuleGeometry(.065, .55, 6, 16), M(z < -.2 ? 0x2f8f6a : 0x3aa878, { metalness: .5, roughness: .3 }), -.3, .42, z); b.rotation.z = Math.PI / 2; }
  { const piel = M(0x9a6440, {}), traje = M(0x2560a8, {}); put(casco, new THREE.CapsuleGeometry(.085, .14, 6, 14), traje, .35, .02, -.2); put(casco, new THREE.SphereGeometry(.082, 20, 14), piel, .36, .22, -.2); put(casco, new THREE.SphereGeometry(.088, 20, 10, 0, 6.3, 0, 1.4), M(0x181210, {}), .355, .235, -.205, false);
    for (const z of [-.25, -.15]) { put(casco, tubo([[.35, -.08, z], [.47, -.09, z], [.48, -.18, z]], .033, 10, 8), traje, 0, 0, 0); } put(casco, tubo([[.37, .07, -.14], [.46, -.01, -.11], [.56, .02, -.14]], .025, 10, 8), traje, 0, 0, 0);
    put(casco, new THREE.TorusGeometry(.08, .012, 8, 24), acero, .59, .04, -.16).rotation.y = Math.PI / 2 - .4; put(casco, new THREE.BoxGeometry(.06, .22, .3), M(0x39444c, {}), .68, -.07, -.28); put(casco, new THREE.PlaneGeometry(.22, .13), std(0x50ffa0, { emissive: 0x30d080, emissiveIntensity: 1.4 }), .645, -.01, -.27, false).rotation.y = -Math.PI / 2; }
  // Tanques de lastre: agua que sube según `lastre`
  const nivel = { value: -9 }, aguaT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, niv: nivel }, vertexShader: 'varying vec3 p;varying vec3 w;void main(){p=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 p,w;uniform float niv,t;uniform vec3 liq;
    void main(){float n=niv+sin(p.x*22.+t*3.)*.008;if(p.y>n)discard;float l=exp(-(n-p.y)*45.);gl_FragColor=vec4(liq*(.85+.5*smoothstep(-.6,.5,p.y))+vec3(.8,.95,1.)*l*.8,.88);}` });
  const tapas = [], TK = [[.74, 1.68], [-1.68, -.74]];
  for (const [x0, x1] of TK) {
    const pts = perfil(.08, x0, x1, 24), sh = new THREE.Shape(pts.map(([r, x]) => new THREE.Vector2(x, r))); for (const [r, x] of [...pts].reverse()) sh.lineTo(x, -r);
    const cara = put(casco, new THREE.ShapeGeometry(sh), aguaT, 0, 0, -.005, false); cara.renderOrder = 3;
    const cub = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 32, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2); put(casco, cub, aguaT, 0, 0, 0, false).renderOrder = 2;
    const tapa = put(casco, new THREE.PlaneGeometry(x1 - x0, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5), std(0xbfeaff, { transparent: true, opacity: .55, emissive: 0x1a4a60, roughness: .1, depthWrite: false }), (x0 + x1) / 2, 0, 0, false); tapa.renderOrder = 3; tapas.push({ m: tapa, r: radioSub((x0 + x1) / 2 * .98) - .09 });
    for (const x of [x0, x1]) { const r = radioSub(x) - .075; put(casco, new THREE.CircleGeometry(r, 32, Math.PI, Math.PI), M(0x44525c, { metalness: .7, roughness: .45, side: THREE.DoubleSide }), 0, 0, 0, false).visible = false;
      const d = put(casco, new THREE.TorusGeometry(r, .024, 8, 48, Math.PI * 2), acero, x, 0, 0, false); d.rotation.y = Math.PI / 2; }
  }
  const etiquetaT = (txt, ancho = 256) => lienzo(ancho, 64, (g, w, h) => { g.fillStyle = 'rgba(8,24,34,.82)'; g.beginPath(); g.roundRect(2, 4, w - 4, h - 8, 28); g.fill(); g.fillStyle = '#eaffff'; g.font = '700 34px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 20); });
  const cartel = (txt, h = .2, padre = escena) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: etiquetaT(txt), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); sp.scale.set(h * 4, h, 1); sp.renderOrder = 30; padre.add(sp); return sp; };
  const rotT = [cartel('tanque de lastre', .22, sub), cartel('tanque de lastre', .22, sub)]; rotT[0].position.set(1.3, -.07, .3); rotT[1].position.set(-1.3, -.07, .3);
  const rotAire = cartel('aire', .25, objs.barco); rotAire.position.set(.65, .66, .1);

  // ——— Flechas de fuerza ———
  const flechaF = color => { const f = flecha(color, .045); f.traverse(o => { if (o.isMesh) { o.material.depthTest = false; o.material.transparent = true; o.material.emissiveIntensity = .9; o.renderOrder = 20; } }); escena.add(f); return f; };
  const fE = flechaF(0x18b8ff), fP = flechaF(0xff7a18), fN = flechaF(0x58e060);
  const cifra = color => { const t = lienzo(384, 80, () => { }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); sp.scale.set(1.5, .3125, 1); sp.renderOrder = 31; escena.add(sp); let antes = ''; sp.poner = txt => { if (txt === antes) return; antes = txt; const { g, c } = t.userData; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(8,20,30,.85)'; g.beginPath(); g.roundRect(3, 5, 378, 70, 34); g.fill(); g.fillStyle = color; g.font = '800 44px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 192, 42, 360); t.needsUpdate = true; }; return sp; };
  const cE = cifra('#5fd4ff'), cP = cifra('#ffa04a'), cN = cifra('#86f08a');

  // ——— Burbujas y salpicaduras ———
  const gota = new THREE.SphereGeometry(1, 8, 6), burb = new THREE.InstancedMesh(gota, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: .05, emissive: 0x507080, depthWrite: false }), 120), salp = new THREE.InstancedMesh(gota, new THREE.MeshPhysicalMaterial({ color: 0xbfe8f8, transparent: true, opacity: .85, roughness: .05, emissive: 0x204050 }), 140);
  burb.frustumCulled = salp.frustumCulled = false; burb.renderOrder = 6; escena.add(burb, salp);
  const B = Array.from({ length: 120 }, () => ({ p: V(0, -9, 0), v: 0, r: 0, f: 0 })), Sp = Array.from({ length: 140 }, () => ({ p: V(0, -9, 0), v: V(), r: 0, vivo: false }));
  let ib = 0, is = 0, io = 0;
  const burbuja = (x, y, z, r) => { const b = B[ib = (ib + 1) % B.length]; b.p.set(x, y, z); b.r = r; b.v = .6 + R() * .7; b.f = R() * 6; };
  const chapuzon = (x, z, fuerza, ancho) => { const k = lim(fuerza, .1, 2); U.onda.value[io = (io + 1) % 4].set(x, z, U.t.value, .03 + .045 * k); const n = Math.round(30 + 40 * k); for (let i = 0; i < n; i++) { const q = Sp[is = (is + 1) % Sp.length], a = R() * 6.283, r = ancho * (.4 + R() * .6); q.p.set(x + Math.cos(a) * r, SURF + .02, z + Math.sin(a) * r * .6); q.v.set(Math.cos(a) * (.4 + R()) * k, (1.2 + R() * 2.6) * Math.sqrt(k), Math.sin(a) * (.3 + R() * .6) * k); q.r = .012 + R() * R() * .05; q.vivo = true; }
    for (let i = 0; i < 26; i++) burbuja(x + (R() - .5) * ancho * 2, SURF - .1 - R() * .7 * k, z + (R() - .5) * .8, .015 + R() * .04); audio.efecto('burbuja'); audio.efecto('gota'); audio.efecto('red', .6); };
  const mot = polvo(150, [16, 9, 8], 0xffe6b8, .022, .4); escena.add(mot);

  // ═════ Estado, cámaras, controles ═════
  const q = () => fuerzas(s, val.objeto, val.lastre, val.liquido);
  const centro = () => SURF + s.y * S + OBJETOS[val.objeto].H * S / 2;
  const REF = SURF - .55;
  const camaras = {
    inicio: { pos: [1.8, 8, 15.8], mira: [-.1, 3.5, 0], fov: 38, ampMax: 2.4 },
    tanque: { pos: [0, 4.4, 14], mira: [0, 3.5, 0], fov: 39, ampMax: 2.4 },
    corte: { pos: [.35, REF + .75, 7.2], mira: [0, REF + .1, 0], fov: 40 },
    fondo: { pos: [-3.1, 2.5, 7.4], mira: [0, 1.15, 0], fov: 40 }
  };
  let vista = 'inicio', segY = 0;
  const reiniciarPrueba = () => { s.asentado = false; s.quieto = 0; };
  const soltar = () => {
    if (s.suelto) s = nuevo(); s.suelto = true; ultima = ''; audio.efecto('clic');
    if (!avisado.tam) { avisado.tam = true; avisar('Los objetos están dibujados más grandes que en la realidad para verlos mejor. Las fuerzas son las de su tamaño real.', 7); }
  };
  const elegir = id => { if (id === val.objeto || !OBJETOS[id]) return; val.objeto = id; for (const k in objs) objs[k].visible = k === id; s = nuevo(); ultima = ''; audio.efecto('toque'); };
  const NOMBRE = { flota: 'Flota', suspendido: 'Queda suspendido', 'se hunde': 'Se hunde' };
  const impacta = ray => ray.intersectObject(objs[val.objeto], true)[0];

  const puntaE = () => { const f = q(); return [0, centro() + Math.max(.3, f.empuje * escalaF()), .9]; };
  const escalaF = () => 1.85 / Math.max(masa(val.objeto, val.lastre, val.liquido) * G, LIQUIDOS[val.liquido] * G * OBJETOS[val.objeto].V);
  let nivVis = val.lastre, esc1 = 0;

  return {
    ambiente: 'agua', valores: val, camaras,
    puntos: [
      { id: 'empuje', n: 'Empuje', p: () => [.75, centro() + .7, .9], cam: 'tanque' },
      { id: 'peso', n: 'Peso', p: () => [.75, Math.max(.55, centro() - .7), .9], cam: 'tanque' },
      { id: 'lastre', n: 'Tanques de lastre', p: () => val.objeto === 'submarino' ? [-1.35, centro() + .15, .35] : [-1.9, centro(), .4], cam: 'corte' },
      { id: 'superficie', n: 'Superficie', p: [3.9, SURF + .05, D / 2], cam: 'tanque' }
    ],
    controles: [
      { id: 'objeto', t: 'o', n: 'Objeto', op: [['madera', 'Madera'], ['hierro', 'Hierro'], ['naranja', 'Naranja'], ['barco', 'Barco'], ['submarino', 'Submarino']] },
      { id: 'lastre', t: 'r', n: 'Agua en los tanques (submarino)', min: 0, max: 1, paso: .01, pct: true },
      { id: 'liquido', t: 'o', n: 'Líquido del acuario', op: [['agua dulce', 'Agua dulce'], ['agua de mar', 'Agua de mar'], ['aceite', 'Aceite']] },
      { id: 'soltar', t: 'b', n: 'Soltar', pri: 1 },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }
    ],
    poner(id, v) {
      if (id === 'reiniciar') { elegir(INICIO.objeto); Object.assign(val, INICIO); nivVis = 0; s = nuevo(); pruebas = 0; ultima = ''; avisado = {}; audio.efecto('toque'); return true; }
      if (id === 'soltar') return soltar();
      if (id === 'objeto') return elegir(v);
      if (id === 'lastre') {
        const n = lim(Math.round(+v * 100) / 100, 0, 1); if (n === val.lastre) return; val.lastre = n; reiniciarPrueba();
        if (val.objeto !== 'submarino' && !avisado.lastre) { avisado.lastre = true; avisar('Los tanques de lastre solo cambian el submarino. Elígelo en «Objeto».', 5); }
        return;
      }
      if (id === 'liquido' && LIQUIDOS[v] && v !== val.liquido) { val.liquido = v; reiniciarPrueba(); audio.efecto('burbuja'); chapuzon(-3.6, 0, .5, .3); if (v === 'aceite' && !avisado.aceite) { avisado.aceite = true; avisar('El aceite es menos denso que el agua: empuja menos.', 4); } }
    },
    estado() { const f = q(); return { ...val, densidad: densidad(val.objeto, val.lastre, val.liquido), densidadLiquido: LIQUIDOS[val.liquido], empuje: f.empuje, peso: f.peso, estado: f.tipo, prof: Math.max(0, -s.y), sumergido: f.f, suelto: s.suelto, asentado: s.suelto && s.asentado, pruebas }; },
    lecturas() {
      const f = q(), rho = densidad(val.objeto, val.lastre, val.liquido);
      return [['Densidad media', `${fmt(rho, 0)} kg/m³`], [`Densidad del líquido`, `${fmt(LIQUIDOS[val.liquido], 0)} kg/m³`], ['Peso (hacia abajo)', `${fmt(f.peso, 2)} N`], ['Empuje (hacia arriba)', `${fmt(f.empuje, 2)} N`], ['Parte sumergida', `${fmt(f.f * 100, 0)} %`], [s.suelto ? 'Resultado' : 'Predicción', s.suelto && !s.asentado ? 'moviéndose…' : `${NOMBRE[f.tipo]}${s.suelto && s.y <= -FONDO + .001 ? ' (en el fondo)' : ''}`]];
    },
    grafica: {
      titulo: 'Densidad: tu objeto y el líquido (kg/m³)', leyenda: [['#ffa04a', 'objeto'], ['#5fd4ff', 'líquido']],
      dibujar(g, w, h) {
        const rho = densidad(val.objeto, val.lastre, val.liquido), rl = LIQUIDOS[val.liquido], max = 1300, x = v => 8 + Math.min(v, max) / max * (w - 16);
        g.font = '600 12px Figtree, sans-serif';
        for (const [v, c, y, n] of [[rho, '#ffa04a', h * .2, OBJETOS[val.objeto].n], [rl, '#5fd4ff', h * .58, val.liquido]]) { g.fillStyle = '#ffffffcc'; g.fillText(`${n}: ${fmt(v, 0)}${v > max ? ' →' : ''}`, 8, y - 4); g.fillStyle = c; g.fillRect(8, y, x(v) - 8, h * .16); }
        g.strokeStyle = '#ffffff'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x(rl), 6); g.lineTo(x(rl), h - 12); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#ffffffaa'; g.font = '10px Figtree, sans-serif'; g.fillText('0', 6, h - 2); g.textAlign = 'right'; g.fillText('menor: flota · mayor: se hunde', w - 6, h - 2); g.textAlign = 'left';
      }
    },
    alIr(c) {
      vista = c;
      if (c === 'corte' && val.objeto !== 'submarino') { elegir('submarino'); avisar('En el corte se ven los tanques del submarino.', 4); refrescar(); }
    },
    tocar(ray) { if (impacta(ray)) { if (!s.suelto) { soltar(); refrescar(); } return val.objeto === 'submarino' ? 'lastre' : 'peso'; } if (ray.intersectObject(sup)[0]) { const p = ray.intersectObject(sup)[0].point; U.onda.value[io = (io + 1) % 4].set(p.x, p.z, U.t.value, .04); audio.efecto('gota'); return 'superficie'; } },
    sobre: ray => !!impacta(ray),
    camaraPropia(cam, dt) { const meta = vista === 'corte' ? centro() - REF : 0; segY += (meta - segY) * (dt ? 1 - Math.exp(-dt * 3) : 1); cam.position.y += segY; cam.updateMatrixWorld(); },
    tick(dt, t) {
      U.t.value = esc.quieto ? t * .25 : t; mot.userData.u.t.value = t;
      const vy = s.y; const ch = avanzar(s, dt, val.objeto, val.lastre, val.liquido);
      if (ch > .25) chapuzon(0, 0, ch, val.objeto === 'submarino' || val.objeto === 'barco' ? 1.3 : .5);
      if (s.suelto && s.asentado) { const clave = val.objeto + val.liquido + val.lastre; if (clave !== ultima) { ultima = clave; pruebas++; audio.efecto('toque'); refrescar(); } }
      const o = objs[val.objeto], H = OBJETOS[val.objeto].H * S, base = SURF + s.y * S;
      const flotando = s.suelto && s.y > -OBJETOS[val.objeto].H && s.y < 0;
      o.position.set(0, base + (flotando && !esc.quieto ? Math.sin(t * 1.7) * .012 : 0), 0); o.rotation.z = flotando && !esc.quieto ? Math.sin(t * 1.1) * .012 : 0;
      // hilo y pinza
      const tope = s.suelto ? YB - .55 : base + H + .03; hilo.scale.y = YB - tope - .05; pinza.position.y = tope + .02;
      // colores del líquido
      const k = 1 - Math.exp(-dt * 3), L = LIQ[val.liquido]; U.liq.value.lerp(C(L.c), k); U.tinte.value.lerp(C(L.t), k); U.op.value += (L.a - U.op.value) * k;
      // tanques de lastre
      const antes = nivVis; nivVis += lim(val.lastre - nivVis, -dt * .55, dt * .55);
      const rT = .52; nivel.value = nivVis <= 0 ? -9 : -rT + nivVis * rT * 2.05;
      for (const q of tapas) { const y = lim(nivel.value, -q.r, q.r), z = Math.sqrt(Math.max(0, q.r * q.r - y * y)); q.m.visible = nivVis > .01 && nivVis < .98; q.m.position.y = y; q.m.scale.z = z; }
      if (val.objeto === 'submarino') {
        if (Math.abs(nivVis - antes) > 1e-5 && R() < dt * 30) { const x = (R() < .5 ? 1 : -1) * (.9 + R() * .5), yy = base + R_SUB + (nivVis > antes ? radioSub(x) + .02 : -radioSub(x) - .02); if (yy < SURF - .1) burbuja(x, yy, -.1 + R() * .3, .02 + R() * .04); }
        helice.rotation.x += dt * (s.suelto ? 3.5 : .6);
        if (s.suelto && s.y < -.2 && R() < dt * 4) burbuja(-L_SUB - .3, base + R_SUB + (R() - .5) * .3, (R() - .5) * .2, .012 + R() * .02);
      }
      if (R() < dt * 2.5) burbuja((R() < .5 ? -1 : 1) * (4 + R() * .6), PISO + .1, -1.1 - R() * .3, .012 + R() * .022);
      const m4 = new THREE.Matrix4();
      B.forEach((b, i) => { if (b.r) { b.p.y += b.v * dt; b.p.x += Math.sin(t * 6 + b.f) * dt * .15; if (b.p.y > SURF - .03) b.r = 0; } m4.makeScale(b.r, b.r, b.r).setPosition(b.p); burb.setMatrixAt(i, m4); });
      Sp.forEach((p, i) => { if (p.vivo) { p.v.y -= 11 * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < SURF && p.v.y < 0) p.vivo = false; if (Math.abs(p.p.x) > W / 2 - .1) p.v.x *= -1; if (Math.abs(p.p.z) > D / 2 - .1) p.v.z *= -1; } const r = p.vivo ? p.r : 0; m4.makeScale(r, r * (1 + Math.min(1.2, Math.abs(p.v.y) * .3)), r).setPosition(p.p); salp.setMatrixAt(i, m4); });
      burb.instanceMatrix.needsUpdate = salp.instanceMatrix.needsUpdate = true;
      // flechas: a escala entre sí para cada objeto
      const f = q(), c = centro(); esc1 = escalaF();
      const verE = f.empuje > .005, yE = c + f.empuje * esc1, yP = c - f.peso * esc1, z = 1.0;
      fE.poner(V(0, c, z), V(0, f.empuje * esc1, 0)); fP.poner(V(0, c, z), V(0, -f.peso * esc1, 0));
      const apoyo = s.suelto && s.y <= -FONDO + 1e-4 && Math.abs(s.v) < .02 ? Math.max(0, f.peso - f.empuje) : 0;
      fN.poner(V(-.6, base, z), V(0, apoyo * esc1, 0));
      cE.visible = verE; cE.position.set(1.0, Math.max(c + .22, yE - .12), z); cE.poner(`empuje ${fmt(f.empuje, 1)} N`);
      cP.position.set(1.0, Math.min(c - .22, Math.max(yP + .12, -.1)), z); cP.poner(`peso ${fmt(f.peso, 1)} N`);
      cN.visible = apoyo > .05; cN.position.set(val.objeto === 'submarino' ? -2.65 : -1.55, base + apoyo * esc1, z); cN.poner(`fondo ${fmt(apoyo, 1)} N`);
    }
  };
}
