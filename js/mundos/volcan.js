// Un volcán inspirado en el Barú: lava que corre o columna de ceniza que explota, y su cámara magmática en corte.
// Los tamaños y tiempos de la escena están comprimidos; los números salen de js/modelos/volcan.js.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, instancias, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo } from '../motor/cielo.js';
import { inicial, erupcion, erupcionar } from '../modelos/volcan.js';

const RMAX = 70, HC = 8.6, FONDO = -15;
const CAUCES = [[1.22, .3, .17], [2.25, 2.1, -.12], [.28, 4.2, -.1], [3.75, 1.3, .08]]; // [ángulo, fase, torsión]
const angCauce = (r, [a, f, k]) => a + .2 * Math.sin(r * .75 + f) + .07 * Math.sin(r * 2.1 + f * 2) + k * Math.sin(r * .23);
const anchoCauce = r => .15 + r * .036;

/** Altura del terreno (unidades de escena). */
export function altura(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), c = Math.cos(a), s = Math.sin(a);
  let y = HC * Math.exp(-((r / 6.6) ** 1.3)) - 2.1 * Math.exp(-((r / .95) ** 4));
  const borde = Math.exp(-(((r - 1.15) / .45) ** 2)); y += borde * (.28 * ruido(c * 5, s * 5, 2) + .12 * ruido(x * 3, z * 3));
  const barranco = (1 - Math.abs(ruido(c * 6.5 + ruido(x * .4, z * .4) * .7, s * 6.5, r * .12))) ** 3;
  y -= barranco * .75 * suave(1.4, 4.5, r) * Math.exp(-r / 13);
  y += fbm(x * .75, 3, z * .75, 4) * .45 * suave(.9, 3, r);
  y += Math.max(0, fbm(x * .11 + 4, 1, z * .11, 4) + .05) * 5 * suave(8, 20, r);
  y += suave(-16, -34, z) * (2.2 + fbm(x * .09, 7, z * .09, 4) * 9) * suave(14, 22, r); // cordillera al fondo
  if (r > 1.2 && r < 17) for (const q of CAUCES) { let d = a - angCauce(r, q); d = Math.atan2(Math.sin(d), Math.cos(d)) * r; const w = anchoCauce(r); if (Math.abs(d) < w * 4) y -= .22 * Math.exp(-((d / w) ** 2)) * suave(1.2, 2.4, r) - .07 * Math.exp(-(((Math.abs(d) - w * 1.7) / w) ** 2)); }
  return y;
}

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const e = inicial(), val = { gas: e.gas, silice: e.silice, presion: e.presion, corte: false };
  const FONDOY = altura(0, 0), CIMA = altura(1.2, 0);
  esc.camara.far = 600; esc.bloom.strength = .55; esc.bloom.radius = .55; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .16; esc.fin.uniforms.uVin.value = .48; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(1.03, .99, .97);
  esc.lims = { phMax: 1.66, phMin: .45, dMax: 70 };
  const HOR = 0x8a5a58;
  escena.fog = new THREE.Fog(HOR, 45, 130);
  escena.environment = esc.entorno({ arriba: 0x5570a8, abajo: 0x3a251c, luces: [[-14, 6, 8, 8, 5, 0xffb070, 4], [12, 8, -6, 6, 4, 0x88a8ff, 1.5]], fuerza: .8 }); escena.environmentIntensity = .5;
  const domo = cielo({ cenit: 0x0d1a3c, horizonte: HOR, sol: [-.8, .11, -.55], colSol: 0xffa060, nubes: .62, radio: 260, estrellas: .5 }); escena.add(domo);
  const dirSol = V(-.72, .46, .52).normalize();
  const sol = new THREE.DirectionalLight(0xffc090, 3.1); sol.position.copy(dirSol).multiplyScalar(45); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 18, bottom: -16, near: 15, far: 80 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06;
  escena.add(sol, new THREE.HemisphereLight(0x8098d0, 0x3a2416, .85));
  const fuego = new THREE.PointLight(0xff5a14, 6, 22, 1.5); fuego.position.set(0, FONDOY + 1.2, -.1); escena.add(fuego);
  const fuego2 = new THREE.PointLight(0xff5010, 0, 14, 1.6); fuego2.position.set(2.4, altura(2.4, 5) + 1.2, 5); escena.add(fuego2);

  const U = { t: { value: 0 }, L: { value: new THREE.Vector4() }, calor: { value: 0 }, corte: { value: 0 }, lago: { value: .4 }, ceniza: { value: 0 } };

  // ——— Terreno ———
  const NR = 150, NA = 180; // por cada mitad
  const mitad = (a0) => {
    const pos = new Float32Array((NR + 1) * (NA + 1) * 3), idx = [];
    for (let i = 0; i <= NR; i++) { const r = RMAX * (i / NR) ** 1.75; for (let j = 0; j <= NA; j++) { const a = a0 + Math.PI * j / NA, x = r * Math.cos(a), z = (j === 0 || j === NA) ? 0 : r * Math.sin(a), k = (i * (NA + 1) + j) * 3; pos[k] = x; pos[k + 1] = altura(x, z); pos[k + 2] = z; } }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const GLSL_CAUCE = `
    float cauce(float r,float a,vec3 q){float c=q.x+.2*sin(r*.75+q.y)+.07*sin(r*2.1+q.y*2.)+q.z*sin(r*.23);float d=a-c;return atan(sin(d),cos(d))*r;}`;
  const terrM = detallar(new THREE.MeshStandardMaterial({ color: 0x808080, roughness: .93, side: THREE.DoubleSide }), {
    escala: 1.6, relieve: .16, uniformes: U, decl: `uniform float t,calor,ceniza;uniform vec4 L;\n`, extra: `
    float r=length(vObj.xz),ang=atan(vObj.z,vObj.x);float n1=fbm(vObj*.55),n2=fbm(vObj*3.1),n3=vnoise(vObj*11.);
    vec3 selva=mix(vec3(.018,.055,.018),vec3(.07,.13,.028),smoothstep(.3,.7,n2));selva=mix(selva,vec3(.17,.14,.05),smoothstep(.55,.75,n1));
    vec3 roca=mix(vec3(.052,.04,.037),vec3(.16,.105,.075),smoothstep(.35,.7,n2));roca=mix(roca,vec3(.2,.085,.05),smoothstep(.55,.72,n1));
    float estr=smoothstep(.35,.65,vnoise(vec3(ang*38.,r*.7,0.)));roca*=.72+.6*estr;
    float veg=smoothstep(5.2,2.6,vObj.y+(n1-.5)*4.)*smoothstep(3.5,6.,r+(n2-.5)*3.);veg=max(veg,smoothstep(12.,16.,r)*smoothstep(9.,5.,vObj.y+(n2-.5)*3.));
    vec3 col=mix(roca,selva,veg)*(.8+.4*n3);
    col=mix(col,vec3(.17,.14,.12)*(.7+n2*.6),smoothstep(1.9,1.1,r));
    col=mix(col,vec3(.2,.19,.19)*(.75+n2*.5),ceniza*smoothstep(13.,3.,r+(n1-.5)*6.)*.75);
    vec3 em=vec3(0.);
    if(r>.9&&r<17.){
     for(int i=0;i<4;i++){vec3 q;float len;
      if(i==0){q=vec3(${CAUCES[0].join(',')});len=L.x;}else if(i==1){q=vec3(${CAUCES[1].join(',')});len=L.y;}else if(i==2){q=vec3(${CAUCES[2].join(',')});len=L.z;}else{q=vec3(${CAUCES[3].join(',')});len=L.w;}
      if(len<.05)continue;
      float d=cauce(r,ang,q);float front=len+.9+(vnoise(vec3(ang*9.,r*2.5-t*.4,float(i)))-.5)*.9;
      float lengua=smoothstep(front,front-.9,r);float w=(.15+r*.036)*(1.+.55*smoothstep(front-1.6,front-.3,r))*(.75+.55*vnoise(vec3(r*1.7,float(i)*3.,0.)));
      float k=smoothstep(w*1.35,w*.75,abs(d+(n2-.5)*.22))*lengua;
      if(k>0.){vec2 f=vec2(d/w,r*1.6-t*.75);float c1=vnoise(vec3(f*vec2(2.2,1.6),t*.12+float(i))),c2=vnoise(vec3(f*vec2(5.5,3.7),3.));
       float costra=smoothstep(.42,.62,c1*.65+c2*.35+abs(d)/w*.22+smoothstep(4.,13.,r)*.12+(1.-calor)*.75);
       vec3 inc=mix(vec3(2.4,.33,.015),vec3(4.4,1.55,.16),smoothstep(.5,.2,c1)*smoothstep(.9,.2,abs(d)/w));
       inc*=mix(1.,.55,smoothstep(3.,14.,r));
       em=mix(em,mix(inc,vec3(.28,.018,.0),costra)*calor+vec3(.02,0.,0.),k);col=mix(col,vec3(.018,.012,.011),k);}
      em+=vec3(.5,.07,.0)*calor*lengua*exp(-pow(d/(w*3.),2.))*(1.-k)*.35;}}
    diffuseColor.rgb=col;lavaE=em;` });
  { const antes = terrM.onBeforeCompile; terrM.onBeforeCompile = s => { antes(s); s.fragmentShader = s.fragmentShader.replace('uniform vec3 uC2;', `uniform vec3 uC2;vec3 lavaE=vec3(0.);`).replace('float cauce', 'float cauce_').replace('void main() {', `${GLSL_CAUCE}\nvoid main() {`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lavaE;'); }; }
  const terrenoF = new THREE.Mesh(mitad(0), terrM), terrenoT = new THREE.Mesh(mitad(Math.PI), terrM);
  for (const m of [terrenoF, terrenoT]) { m.castShadow = m.receiveShadow = true; escena.add(m); }

  // ——— Bosque del pie de monte ———
  const copa = new THREE.IcosahedronGeometry(1, 1); { const p = copa.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) * .45; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.15, p.getZ(i) * k); } copa.computeVertexNormals(); }
  const copaM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 });
  const bosque = signo => {
    const lista = [];
    for (let k = 0; k < 9000 && lista.length < 1000; k++) {
      const a = R() * Math.PI, r = 6.5 + R() ** 1.4 * 24, x = r * Math.cos(a), z = signo * r * Math.sin(a), y = altura(x, z), s = .08 + R() * .13;
      if (y > 4.3 + R() || fbm(x * .35, 2, z * .35, 3) < -.04) continue;
      if (CAUCES.some(q => { let d = Math.atan2(z, x) - angCauce(r, q); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)) * r) < anchoCauce(r) * 3; })) continue;
      if (Math.abs(z) < s * 1.3) continue; lista.push([x, y + s * .7, z, s]);
    }
    const im = instancias(copa, copaM, lista.length, (i, m) => { const [x, y, z, s] = lista[i]; return m.copy(matriz(x, y, z, 0, R() * 6, 0, s)); }, { sombra: false });
    const c = C(0); for (let i = 0; i < lista.length; i++) im.setColorAt(i, c.setHSL(.24 + R() * .1, .5, .045 + R() * .08)); im.frustumCulled = false; escena.add(im); return im;
  };
  const bosqueF = bosque(1), bosqueT = bosque(-1);

  // ——— Lago de lava del cráter ———
  const lago = new THREE.Mesh(new THREE.CircleGeometry(.86, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, fog: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float t,lago,corte;${GLSL_RUIDO}
    void main(){if(corte>.5&&p.z>0.)discard;float r=length(p.xz)/.86;vec2 q=p.xz*3.2+vec2(fbm(vec3(p.xz*2.,t*.25)),fbm(vec3(p.zx*2.,t*.2+4.)))*1.6;float n=vnoise(vec3(q*1.6,t*.35)),m=vnoise(vec3(q*4.,t*.7));
     float grieta=smoothstep(.16,.02,abs(n*.7+m*.3-.5));vec3 c=mix(vec3(.05,.012,.008),vec3(5.5,1.5,.12),clamp(grieta+smoothstep(.75,1.,r)*.5+lago*.7*smoothstep(.62,.3,n),0.,1.));
     gl_FragColor=vec4(c*(.25+lago),1.);}` }));
  lago.position.y = FONDOY + .16; escena.add(lago);

  // ——— Corte geológico ———
  const uC = { ...U, nivel: { value: 3 }, gas: { value: val.gas }, visc: { value: 0 }, pres: { value: val.presion }, erup: { value: 0 }, expl: { value: 0 }, sil: { value: 0 } };
  const corteM = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: uC, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float cima;varying vec2 p;varying float h;void main(){p=position.xy;h=cima;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;varying float h;uniform float t,nivel,gas,visc,pres,erup,expl,sil,calor;${GLSL_RUIDO}
    float camara(vec2 q){vec2 k=(q-vec2(0.,-7.1))/vec2(6.2,2.7);float n=fbm(vec3(q*.75,1.))-.5;return (length(k)-1.)*2.7+n*1.5;}
    float cond(vec2 q){float x=q.x-(sin(q.y*.9)*.16+sin(q.y*2.3+1.)*.07)*smoothstep(${FONDOY.toFixed(2)},3.,q.y);float w=.4+(vnoise(vec3(q.y*2.2,3.,0.))-.5)*.22+.5*smoothstep(-2.,-4.8,q.y)+.45*smoothstep(${(FONDOY - 1).toFixed(2)},${FONDOY.toFixed(2)},q.y);return abs(x)-w;}
    vec3 magmaC(vec2 q,float v){vec2 w=vec2(fbm(vec3(q*.55,t*v*.12)),fbm(vec3(q*.55+7.,t*v*.1)))-.5;float n=fbm(vec3(q*.9+w*4.5-vec2(0.,t*v*.35),t*v*.06));float f=smoothstep(.3,.72,n);
      vec3 c=mix(vec3(.13,.006,.0),vec3(1.05,.13,.004),smoothstep(0.,.6,f));return mix(c,vec3(2.6,1.,.07),smoothstep(.62,1.,f));}
    void main(){float prof=h-p.y;float n=fbm(vec3(p*.6,2.)),g=fbm(vec3(p*3.4,5.));
     // corteza: estratos; cono: capas de lava y ceniza paralelas a la ladera
     float yb=p.y+(n-.5)*1.4+sin(p.x*.13)*.8;float e=vnoise(vec3(yb*1.15,.5,0.));vec3 c=mix(vec3(.04,.024,.019),vec3(.15,.085,.048),e);c=mix(c,vec3(.052,.043,.048),smoothstep(-6.,-12.,yb));c*=.7+.55*smoothstep(.0,.25,abs(fract(yb*.9)-.5));
     float cono=smoothstep(-.4,.4,p.y-(.3+(n-.5)*.8))*smoothstep(12.,8.,abs(p.x));
     float capa=prof*1.45+(n-.5)*1.1;float k=vnoise(vec3(floor(capa)*7.3,1.,2.));vec3 cc=mix(vec3(.035,.024,.022),vec3(.19,.115,.072),k);cc=mix(cc,vec3(.16,.05,.028),step(.72,k));cc*=.62+.5*smoothstep(.0,.18,fract(capa))+step(.72,vnoise(vec3(p*9.,1.)))*.25;
     c=mix(c,cc,cono);c*=.72+.62*g;
     c=mix(c,c*.35,smoothstep(.14,.0,prof)); 
     float dc=camara(p),dk=cond(p);if(p.y<-5.||p.y>h-.02)dk=max(dk,(-5.-p.y));
     // halo de roca caliente
     c+=vec3(.42,.045,.002)*exp(-max(dc,0.)*1.5)*(.5+.5*pres)*(.4+1.1*g);c+=vec3(.45,.06,0.)*exp(-max(dk,0.)*4.)*step(p.y,nivel+.5)*.7;
     // diques laterales
     float d1=abs(p.y-(-1.6+p.x*.42+(n-.5)*.5))-.075;float m1=step(0.,p.x)*step(p.x,4.6)*smoothstep(.04,0.,d1);
     float d2=abs(p.x-(-2.4-(p.y+4.)*.35+(g-.5)*.3))-.06;float m2=smoothstep(.04,0.,d2)*step(-4.8,p.y)*step(p.y,-.8+pres);
     c=mix(c,magmaC(p,visc)*(.45+.3*pres),max(m1,m2));
     // cámara magmática
     float pulso=1.+pres*.35*(.5+.5*sin(t*(1.5+pres*2.5)));
     if(dc<0.){vec3 m=magmaC(p,visc)*(.6+.35*pres)*pulso;m=mix(m,vec3(.2,.022,.006)*(1.+g),smoothstep(-.55,0.,dc)*(.4+.4*vnoise(vec3(p*5.,0.))));
       // cristales en suspensión: más con más sílice
       vec2 cg=p*3.2+vec2(sin(t*.07*visc+p.y),t*.04*visc);vec2 ci=floor(cg),cf=fract(cg)-.5;float hh=h31(vec3(ci,3.));if(hh<.08+sil*.24)m=mix(m,vec3(.9,.55,.3)*(.4+sil*.4),smoothstep(.32,.2,length(cf*vec2(1.,1.6))));
       c=m;}
     c+=vec3(3.,.8,.04)*smoothstep(.12,0.,abs(dc))*.6*pulso;
     // chimenea
     if(dk<0.&&p.y>-4.9){
       if(p.y<nivel+(vnoise(vec3(p.x*5.,t*2.,0.))-.5)*.3){vec3 m=magmaC(p*vec2(1.6,.8)-vec2(0.,t*erup*2.4*visc),visc+erup)*(.75+.35*pres+erup*.25);
         float frag=expl*erup*smoothstep(2.2,4.8,p.y);
         if(frag>0.){float a=vnoise(vec3(p*7.-vec2(0.,t*16.),t));m=mix(m,mix(vec3(.16,.11,.1),vec3(3.5,1.1,.15),smoothstep(.55,.8,a)),frag);}
         c=m;}
       else c=vec3(.025,.012,.01)+vec3(.5,.1,.01)*exp(-(p.y-nivel)*.9)*(.5+g);
     }
     c+=vec3(2.2,.6,.03)*smoothstep(.06,0.,abs(dk))*step(-4.6,p.y)*step(p.y,nivel)*.4;
     // burbujas de gas: crecen al subir porque baja la presión
     float dentro=max(step(dk,-.08)*step(-5.,p.y)*step(p.y,nivel),step(dc,-.25));
     if(dentro>0.&&gas>0.){float sube=clamp((p.y+7.)/12.,0.,1.);for(int i=0;i<2;i++){float fi=float(i);vec2 q=p*(2.6+fi*1.9);q.y-=t*(.55+erup*2.2+fi*.25)/(1.+(1.-visc)*0.+visc*0.)*mix(.35,1.5,visc);q.x+=sin(q.y*1.3+fi*3.)*.22;vec2 id=floor(q),f=fract(q)-.5;float a=h31(vec3(id,fi+1.));
       if(a<gas*(.22+sube*.55)){float rad=(.08+.34*sube*sube)*(.6+a);vec2 o=(vec2(h31(vec3(id,7.)),h31(vec3(id,9.)))-.5)*.25;float d=length(f-o);float anillo=smoothstep(rad,rad-.07,d);c=mix(c,mix(vec3(.5,.09,.01),vec3(3.6,2.1,.8),smoothstep(rad*.45,rad*.95,d)),anillo*.9);}}}
     gl_FragColor=vec4(c,1.);}` }));
  corteM.visible = false; escena.add(corteM);
  { const xs = []; for (let i = -260; i <= 260; i++) { const u = i / 260; xs.push(Math.sign(u) * Math.abs(u) ** 1.7 * RMAX); }
    const pos = [], cima = [], idx = []; xs.forEach((x, i) => { const y = altura(x, 0); pos.push(x, y, 0, x, FONDO - 12, 0); cima.push(y, y); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = corteM.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('cima', new THREE.Float32BufferAttribute(cima, 1)); g.setIndex(idx); g.computeBoundingSphere(); }

  // ——— Columna volumétrica (vapor en reposo, ceniza al explotar) ———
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
  const BASE = FONDOY + .5;
  const uN = { t: U.t, ruido: { value: ruido3 }, H: { value: 1 }, sube: { value: 0 }, amt: { value: 0 }, vapor: { value: 1 }, flash: { value: 0 }, fp: { value: V(0, 15, 0) }, fuegoK: { value: 0 }, mn: { value: V() }, mx: { value: V() } };
  const nube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: uN,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp sampler3D;varying vec3 vW;uniform sampler3D ruido;uniform float t,H,sube,amt,vapor,flash,fuegoK;uniform vec3 fp,mn,mx;${GLSL_RUIDO}
    float dens(vec3 p,out float y){y=p.y-${BASE.toFixed(2)};if(y<0.)return 0.;float u=y/H;
      float rc=mix(.75+pow(u,1.1)*H*.22,.35+u*H*.16,vapor);vec2 c=vec2(u*u*H*mix(.16,.6,vapor),-u*u*H*.04);
      float tope=H*sube;float s=length(p.xz-c)-rc;s=max(s,(y-tope)*.8);
      s=min(s,(length(vec3(p.x-c.x,(y-tope)*1.15,p.z-c.y))-(.62+sube*H*mix(.17,.1,vapor))));
      float par=smoothstep(.55,1.,sube)*(1.-vapor);
      if(par>0.){vec3 k=vec3(p.x-H*.2,y-H*.93,p.z);vec3 rad=vec3(H*.64,H*.17,H*.42)*par+.01;float l=length(k/rad);s=min(s,(l-1.)*rad.y);}
      float v=mix(1.,.6,vapor);vec3 w=vec3(-t*.012,-t*.085*v,0.);
      float n=texture(ruido,p*.075+w).r,m=texture(ruido,p*.23+w*1.9).r,f=texture(ruido,p*.6+w*3.5).r;
      float ancho=.45+min(rc,2.5)*.35;
      float d=-s/ancho*.9+(n-.5)*3.4+(m-.5)*2.1+(f-.5)*.9;
      return clamp(d,0.,1.)*smoothstep(0.,.5,y)*mix(1.,(1.-smoothstep(.55,1.,u))*.9,vapor);}
    void main(){vec3 ro=cameraPosition,rd=normalize(vW-ro),inv=1./rd;vec3 a=(mn-ro)*inv,b=(mx-ro)*inv,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));if(t1<=t0||amt<.005)discard;
      float paso=max((t1-t0)/56.,.14),s=t0+paso*h31(vec3(gl_FragCoord.xy,1.));vec3 col=vec3(0.);float alfa=0.;vec3 L=vec3(-.62,.62,.48);
      for(int i=0;i<60;i++){if(s>t1||alfa>.97)break;vec3 p=ro+rd*s;float y,y2;float d=dens(p,y);
        if(d>.01){float d2=dens(p+L*.75,y2);float d3=dens(p+L*2.2,y2);float luz=exp(-d2*2.1-d3*1.6);
          vec3 c=mix(vec3(.014,.011,.012),vec3(.3,.215,.18),luz*luz*.4+luz*.6)+vec3(.012,.018,.035)*smoothstep(0.,H,y);
          c=mix(c,vec3(.22,.18,.2)+vec3(.75,.55,.45)*luz,vapor);
          c+=vec3(3.2,.62,.05)*fuegoK*exp(-y*mix(.55,1.8,vapor))*(.4+.9*(1.-d2));
          vec3 q=p-fp;c+=vec3(1.5,1.45,2.3)*flash*exp(-dot(q,q)*.12)*(.4+.9*d);
          float k=(1.-exp(-d*paso*mix(2.6,.9,vapor)))*(1.-alfa);col+=c*k;alfa+=k;}
        s+=paso;}
      if(alfa<.004)discard;gl_FragColor=vec4(col/alfa,alfa*amt);}` }));
  nube.frustumCulled = false; nube.renderOrder = 3; escena.add(nube);
  const cajaNube = () => { const H = uN.H.value, v = uN.vapor.value, ancho = 2.5 + H * mez(.75, .7, v); uN.mn.value.set(-ancho * .75, BASE, -ancho * .62); uN.mx.value.set(ancho * 1.15, BASE + H * 1.18 + 2, ancho * .62); nube.position.addVectors(uN.mn.value, uN.mx.value).multiplyScalar(.5); nube.scale.subVectors(uN.mx.value, uN.mn.value); };

  // ——— Rayos de la columna (suaves, separados más de 2.5 s) ———
  const NS = 60, cil = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), rayos = new THREE.InstancedMesh(cil, new THREE.MeshBasicMaterial({ color: C(0xd8d4ff).multiplyScalar(3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), NS);
  rayos.frustumCulled = false; rayos.renderOrder = 5; rayos.count = 0; escena.add(rayos);
  const Y1 = V(0, 1, 0), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), va = V(), vb = V(), vs = V();
  let esperaRayo = 3, tRayo = -1;
  const nuevoRayo = () => {
    const H = uN.H.value, y = BASE + H * (.35 + R() * .45), ini = V((R() - .5) * H * .2 + 1, y + 1 + R() * 2, H * .16 + .5), fin = V(ini.x + (R() - .5) * 5, y - 2 - R() * 3, ini.z + (R() - .5));
    let p = [ini, fin]; let amp = 2.2; for (let k = 0; k < 5; k++) { const s = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const m = p[i].clone().add(p[i + 1]).multiplyScalar(.5); m.x += (R() - .5) * amp; m.y += (R() - .5) * amp * .5; m.z += (R() - .5) * amp * .4; s.push(m, p[i + 1]); } p = s; amp *= .55; }
    let n = 0; for (let i = 0; i < p.length - 1 && n < NS; i++) { va.subVectors(p[i + 1], p[i]); const l = va.length(); q4.setFromUnitVectors(Y1, va.divideScalar(l)); rayos.setMatrixAt(n++, m4.compose(vb.addVectors(p[i], p[i + 1]).multiplyScalar(.5), q4, vs.set(.03, l * 1.05, .03))); }
    rayos.count = n; rayos.instanceMatrix.needsUpdate = true; uN.fp.value.copy(p[p.length >> 1]); tRayo = 0;
  };

  // ——— Fuente de lava, bombas y chispas ———
  const NP = 900, pP = new Float32Array(NP * 3), pC = new Float32Array(NP * 3), pS = new Float32Array(NP), part = Array.from({ length: NP }, () => ({ v: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s: 0, max: 1 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pP, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pC, 3)); pg.setAttribute('s', new THREE.BufferAttribute(pS, 1));
  const uAlto = { value: 540 };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { H: uAlto },
    vertexShader: 'attribute vec3 color;attribute float s;uniform float H;varying vec3 c;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*H/-q.z,40.);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.12,d));}' })); pts.frustumCulled = false; pts.renderOrder = 4; escena.add(pts);
  let resto = 0, iP = 0;
  const emitir = (bomba, k, alto) => {
    const p = part[iP++ % NP], a = R() * 6.283, vy = Math.sqrt(2 * 7 * alto) * (.5 + R() * .55), h = R() * (bomba ? 2.6 : .75);
    Object.assign(p, { x: (R() - .5) * .45, z: (R() - .5) * .45, y: FONDOY + .25, vx: Math.cos(a) * h * k, vz: Math.sin(a) * h * k, vy, s: bomba ? .09 + R() * R() * .2 : .045 + R() * .08, v: 1, max: bomba ? 7 : 3 + R(), t: 0 });
  };
  const particulas = dt => {
    for (let i = 0; i < NP; i++) {
      const p = part[i]; if (p.v) {
        p.t += dt; p.vy -= 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.vy < 0 && p.y < altura(p.x, p.z) + .05) { p.y = altura(p.x, p.z) + .05; p.vx = p.vy = p.vz = 0; p.max = Math.min(p.max, p.t + 1.2); }
        if (p.t > p.max) p.v = 0;
      }
      const vivo = p.v && !(val.corte && p.z > .05), f = vivo ? lim(1 - p.t / p.max, 0, 1) : 0;
      pP[i * 3] = p.x; pP[i * 3 + 1] = p.y; pP[i * 3 + 2] = p.z; pC[i * 3] = 5 * Math.min(1, f * 2); pC[i * 3 + 1] = 2.4 * f * f; pC[i * 3 + 2] = .35 * f * f * f; pS[i] = vivo ? p.s * (.5 + .5 * f) : 0;
    }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.s.needsUpdate = true;
  };
  const resplandor = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: C(0xff5a10), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); resplandor.position.set(0, CIMA + .3, 0); resplandor.renderOrder = 6; escena.add(resplandor);

  // ——— Estado de la animación ———
  let activa = null, tE = 0, fuerza = 0, explicado = false, calor = 0, cenizaSuelo = 0, sacude = 0;
  const L = [0, 0, 0, 0];
  const info = () => erupcion(val);
  const camaras = {
    inicio: { pos: [5, 10, 26.5], mira: [0, 5.6, 0], fov: 44, ampMax: 1.7 }, crater: { pos: [5.5, 13.6, 10.5], mira: [0, 7.4, 0], fov: 40 },
    camara: { pos: [0, 2.2, 34], mira: [0, -.4, 0], fov: 42, ampMax: 1.7 }, ladera: { pos: [12.5, 7.2, 15], mira: [1.5, 3.4, 3], fov: 44 }
  };
  const encuadre = (volar = true) => {
    const alta = activa?.tipo === 'explosiva', H = alta ? 3.5 + activa.altura * .52 : 0, c = camaras.inicio;
    c.mira[1] = alta ? 5.6 + H * .36 : 5.6; c.pos[1] = alta ? 8.5 : 10; c.pos[2] = alta ? 27 + H * 1.15 : 26.5;
    camaras.camara.mira[1] = alta ? -.4 + H * .36 : -.4; camaras.camara.pos[2] = alta ? 34 + H * 1.15 : 34;
    if (volar && (esc.toma === c || esc.toma === camaras.camara)) esc.ir(esc.toma);
  };
  const ponerCorte = v => {
    val.corte = !!v; corteM.visible = val.corte; terrenoF.visible = bosqueF.visible = !val.corte; U.corte.value = val.corte ? 1 : 0;
    fuego2.visible = !val.corte; escena.fog.near = val.corte ? 60 : 45;
  };
  const apagar = () => { if (activa) { activa = null; e.erupciono = false; encuadre(); } };
  const lanzar = () => {
    const r = erupcionar(Object.assign(e, { gas: val.gas, silice: val.silice, presion: val.presion }));
    if (!r.ok) { avisar(r.motivo, 5); audio.efecto('error'); sacude = .5; return false; }
    activa = r; tE = 0; audio.efecto(r.tipo === 'explosiva' ? 'explosion' : 'temblor', 1.4); if (r.tipo === 'explosiva') { L.fill(0); uN.H.value = 3.5 + r.altura * .52; uN.sube.value = .04; esperaRayo = 3.5; } else cenizaSuelo = 0;
    encuadre();
    if (!explicado) { explicado = true; avisar('Maqueta inspirada en el volcán Barú: tamaños y tiempos muy comprimidos; la columna no está a escala con la montaña.', 8); }
    else avisar(r.tipo === 'explosiva' ? `Erupción explosiva: el gas atrapado rompe el magma en ceniza. Columna de unos ${fmt(r.altura, 0)} km.` : 'Erupción efusiva: el gas escapa y el magma fluido corre como ríos de lava.', 5);
    return true;
  };

  const fmtV = v => v >= 1000 ? `≈ ${Math.round(v / 100) * 100 >= 10000 ? Math.round(v / 1000).toLocaleString('es-PA') + ' mil' : Math.round(v / 100) * 100}` : `≈ ${fmt(v, v < 10 ? 1 : 0)}`;

  return {
    ambiente: 'volcan', camaras, valores: val, sueloCamara: p => val.corte ? -2 : altura(p.x, p.z) + 1.2,
    controles: [
      { id: 'gas', t: 'r', n: 'Gas disuelto en el magma', min: 0, max: 1, paso: .05, d: 2 },
      { id: 'silice', t: 'r', n: 'Sílice del magma', min: 45, max: 75, paso: 1, u: '%', d: 0 },
      { id: 'presion', t: 'r', n: 'Presión en la cámara', min: 0, max: 1, paso: .05, d: 2 },
      { id: 'erupcionar', t: 'b', n: 'Erupcionar', pri: true },
      { id: 'corte', t: 's', n: 'Ver el volcán por dentro' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }
    ],
    poner(id, v) {
      if (id === 'erupcionar') return lanzar();
      if (id === 'corte') { ponerCorte(v); audio.efecto('toque'); esc.ir(val.corte ? camaras.camara : camaras.inicio); return; }
      if (id === 'reiniciar') {
        apagar(); Object.assign(e, inicial()); Object.assign(val, { gas: e.gas, silice: e.silice, presion: e.presion }); L.fill(0); calor = 0; cenizaSuelo = 0; tE = 0; uN.amt.value = 0; uN.sube.value = 0; part.forEach(p => p.v = 0);
        ponerCorte(false); encuadre(false); esc.ir(camaras.inicio); audio.efecto('toque'); refrescar(); return;
      }
      if (!(id in val)) return;
      if (+v === val[id]) return;
      val[id] = e[id] = +v; e.erupciono = false; apagar();
    },
    estado() { const r = info(); return { ...val, viscosidad: r.viscosidad, tipo: r.tipo, vei: r.vei, altura: r.altura, erupciones: e.erupciones, erupciono: e.erupciono, magma: r.magma }; },
    lecturas() {
      const r = info(), ex = r.tipo === 'explosiva';
      return [['Magma', `${r.magma} · ${fmt(val.silice, 0)} % de sílice`], ['Viscosidad', `${fmtV(r.viscosidad)} veces el basalto`], ['Si erupciona', r.puede ? (ex ? 'explosiva: ceniza' : 'efusiva: ríos de lava') : 'falta presión'],
        [ex ? 'Columna de ceniza' : 'Fuente de lava', ex ? `≈ ${fmt(r.altura, 0)} km` : `≈ ${fmt(r.altura * 1000, 0)} m`], ['Índice de explosividad (VEI)', `${r.vei} de 6 mostrados`], ['Erupciones', `${e.erupciones}`]];
    },
    puntos: [
      { id: 'camara', n: 'Cámara magmática', p: () => [-3.2, val.corte ? -6.6 : 1.4, val.corte ? .2 : 7.4], cam: 'camara' },
      { id: 'chimenea', n: 'Chimenea', p: () => val.corte ? [.35, 1.6, .2] : [-1.5, 6.2, 2.4], cam: 'camara' },
      { id: 'crater', n: 'Cráter', p: () => [-.9, CIMA + .35, -.5], cam: 'crater' },
      { id: 'lava', n: 'Colada de lava', p: () => { const r = 5.6, a = angCauce(r, CAUCES[val.corte ? 2 : 0]), x = r * Math.cos(a), z = val.corte ? -Math.abs(r * Math.sin(a)) : r * Math.sin(a); return [x, altura(x, z) + .35, z]; }, cam: 'ladera' },
      { id: 'ceniza', n: 'Columna de ceniza', p: () => [1.4, CIMA + 2.2 + (activa?.tipo === 'explosiva' ? activa.altura * .18 : 0), 0], cam: 'inicio' }
    ],
    grafica: {
      titulo: 'Gas atrapado: sílice frente a gas', leyenda: [['tu magma', '#ffffff'], ['explosiva', '#ff7a4a'], ['efusiva', '#ffc23a']],
      dibujar(g, w, h) {
        const X = 34, Y = h - 18, ax = w - X - 8, ay = Y - 8; const nx = 40, ny = 20;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const r = erupcion({ silice: 45 + 30 * (i + .5) / nx, gas: (j + .5) / ny, presion: val.presion }); g.fillStyle = r.tipo === 'explosiva' ? `rgba(255,${Math.round(150 - r.fuerza * 100)},74,${.35 + r.fuerza * .5})` : 'rgba(255,194,58,.22)'; g.fillRect(X + i / nx * ax, Y - (j + 1) / ny * ay, ax / nx + .6, ay / ny + .6); }
        g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(X + (val.silice - 45) / 30 * ax, Y - val.gas * ay, 5, 0, 7); g.stroke(); g.fill();
        g.fillStyle = '#dfe7ef'; g.font = '600 11px Figtree, sans-serif'; g.textAlign = 'left'; g.fillText('45 %', X, h - 4); g.textAlign = 'center'; g.fillText('sílice →', X + ax / 2, h - 4); g.textAlign = 'right'; g.fillText('75 %', w - 6, h - 4); g.fillText('gas 1', X - 4, 16); g.fillText('0', X - 4, Y);
      }
    },
    alIr(c) {
      if (c === 'camara' && !val.corte) { ponerCorte(true); refrescar(); }
      else if (c === 'ladera' && val.corte) { ponerCorte(false); refrescar(); }
    },
    tocar(ray) {
      const h = ray.intersectObjects([corteM.visible ? corteM : terrenoF, terrenoT])[0]; if (!h) return; const p = h.point;
      if (h.object === corteM) { if (p.y < -3.8 && Math.abs(p.x) < 6.5) return 'camara'; if (Math.abs(p.x) < 1.4 && p.y < CIMA) return 'chimenea'; return; }
      const r = Math.hypot(p.x, p.z); if (r < 2) return 'crater'; if (r < 10) return 'lava';
    },
    camaraPropia(cam) {
      const q = esc.quieto ? 0 : sacude + (activa?.tipo === 'explosiva' ? .16 * Math.exp(-tE * .5) + .012 : 0);
      if (q > .001) { cam.position.x += Math.sin(U.t.value * 47) * q * .35; cam.position.y += Math.sin(U.t.value * 59) * q * .25; }
    },
    tick(dt, t) {
      dt = Math.min(dt, .1); U.t.value = t; sacude = Math.max(0, sacude - dt);
      if (activa) tE += dt;
      const ex = activa?.tipo === 'explosiva', ef = activa?.tipo === 'efusiva', env = activa ? suave(0, 1.2, tE) * (1 - .6 * suave(45, 70, tE)) : 0;
      fuerza += (env - fuerza) * (1 - Math.exp(-dt * 3));
      const r = info(), k = 1 - Math.exp(-dt * 2);
      // lava: avanza según la viscosidad
      if (ef) { const vel = 2.3 / (1 + Math.max(0, Math.log10(activa.viscosidad + .2)) * 1.1) * (.55 + .6 * activa.fuerza), largo = lim(13.5 - Math.log10(1 + activa.viscosidad) * 3, 4, 13.5) * (.55 + .45 * Math.min(1, activa.fuerza * 1.6));
        [1, .85, .72, .9].forEach((m, i) => L[i] = Math.min(largo * m, L[i] + vel * [1, .9, .8, .95][i] * dt)); calor += (1 - calor) * k * 2; }
      else calor += ((L[0] > .1 ? .18 : 0) - calor) * (1 - Math.exp(-dt * .25));
      U.L.value.set(L[0], L[1], L[2], L[3]); U.calor.value = calor;
      cenizaSuelo += ((ex ? suave(3, 14, tE) : activa ? 0 : cenizaSuelo) - cenizaSuelo) * k; U.ceniza.value = cenizaSuelo;
      U.lago.value += ((ex ? 1.2 : ef ? 1 : val.presion * val.presion * .55) - U.lago.value) * k;
      // corte
      uC.gas.value = val.gas; uC.sil.value = (val.silice - 45) / 30; uC.visc.value = lim(1 - Math.log10(r.viscosidad + 1) / 6, .15, 1); uC.pres.value += (val.presion - uC.pres.value) * k; uC.erup.value = fuerza; uC.expl.value += ((ex ? 1 : 0) - uC.expl.value) * k;
      uC.nivel.value += ((activa ? FONDOY + .45 : mez(-2.5, FONDOY - 1.4, val.presion)) - uC.nivel.value) * k;
      // columna
      const vapor = ex ? 0 : 1, amt = ex ? suave(0, .8, tE) * (1 - .35 * suave(50, 75, tE)) : uN.vapor.value < .5 ? 0 : .25 + val.presion * .45 + (ef ? .2 : 0);
      if (!ex && uN.vapor.value < .5) { uN.amt.value = Math.max(0, uN.amt.value - dt * .6); if (uN.amt.value <= 0) { uN.vapor.value = 1; uN.H.value = 2; uN.sube.value = 1; } }
      else { uN.vapor.value = vapor; uN.amt.value += (amt - uN.amt.value) * (1 - Math.exp(-dt * 3)); if (ex) { uN.sube.value = Math.min(1, 1 - Math.pow(Math.max(0, 1 - tE / 8), 2.2) * .96); } else { uN.sube.value = 1; uN.H.value += ((2 + val.presion * 2.5 + (ef ? 3.5 : 0) + val.gas * 1.5) - uN.H.value) * k; } }
      cajaNube(); uN.fuegoK.value = ex ? fuerza : ef ? fuerza * .8 : val.presion * .25; nube.visible = uN.amt.value > .01;
      // rayos volcánicos
      uN.flash.value = 0;
      if (ex && tE > 3) { esperaRayo -= dt; if (esperaRayo <= 0 && tRayo < 0) { nuevoRayo(); esperaRayo = 2.6 + R() * 3; audio.efecto('chispa', .4); } }
      if (tRayo >= 0) { tRayo += dt; const f = Math.exp(-(((tRayo - .14) / .09) ** 2)); uN.flash.value = f * (esc.quieto ? .18 : .6); rayos.material.opacity = f * (esc.quieto ? .35 : 1); if (tRayo > .5 || !ex) { tRayo = -1; rayos.count = 0; uN.flash.value = 0; } }
      // partículas
      if (activa) { resto += dt * (ef ? 190 : 38) * fuerza; while (resto >= 1) { resto--; if (ef) emitir(false, 1, .5 + activa.fuerza * 3.4 * Math.max(.25, uC.visc.value)); else emitir(true, 1, 2 + R() * 4); } }
      uAlto.value = (esc.lienzo?.height || 540) * 1.2; particulas(dt);
      const tiembla = .85 + .1 * Math.sin(t * 13) + .05 * Math.sin(t * 29);
      fuego.intensity = (3 + val.presion * 7 + fuerza * 28) * tiembla; fuego.position.y = FONDOY + 1 + fuerza * 1.5;
      fuego2.intensity = calor * suave(2, 7, L[0]) * 22 * tiembla;
      resplandor.scale.setScalar(1.5 + val.presion * 1.2 + fuerza * 3.5); resplandor.material.opacity = (.08 + val.presion * .1 + fuerza * .14) * tiembla;
      domo.userData.u.t.value = t; esc.fin.uniforms.uExp.value += ((ex ? .94 : 1) - esc.fin.uniforms.uExp.value) * k;
    }
  };
}
