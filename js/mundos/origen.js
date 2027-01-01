// Origen del Sistema Solar: nube que colapsa, disco protoplanetario, planetesimales y la Luna.
// La física está en js/modelos/origen.js. Distancias, tamaños y tiempos de órbita van comprimidos para verlos.
import { azar, fbm, ruido, lim, mez, suave, fmt, lienzo, instancias, matriz, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import * as O from '../modelos/origen.js';

const TAU = Math.PI * 2;
/** Distancia dibujada (unidades de escena) para r en UA: comprimida para que quepa todo. */
const vis = a => a <= 0 ? 0 : 1.05 + 1.6 * Math.pow(a, .42) * Math.min(1, a * 3);
const NOMBRE_ETAPA = { nube: 'Nube que colapsa', disco: 'Disco protoplanetario', planetesimales: 'Planetesimales que chocan', planetas: 'Planetas formados' };

export function crear({ THREE, escena, camara, esc, audio, avisar }) {
  const R = azar(12), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x02030a); esc.bloom.strength = .62; esc.bloom.radius = .7; esc.bloom.threshold = .95; esc.fin.uniforms.uVin.value = .5; esc.fin.uniforms.uSat.value = 1.14; esc.fin.uniforms.uGrano.value = .016; esc.lims = { phMin: .15, phMax: 2.6, dMax: 48 };

  // Ruido 3D en textura: barato de muestrear en el volumen.
  const N = 48, datos = new Uint8Array(N * N * N);
  { const q = 6, val = new Float32Array(q * q * q * 8 * 8); const rr = azar(3);
    const capa = n => { const g = new Float32Array(n * n * n); for (let i = 0; i < g.length; i++) g[i] = rr(); return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const c = (i, j, k) => g[((X + i) % n) + n * (((Y + j) % n) + n * ((Z + k) % n))]; return mez(mez(mez(c(0, 0, 0), c(1, 0, 0), u), mez(c(0, 1, 0), c(1, 1, 0), u), v), mez(mez(c(0, 0, 1), c(1, 0, 1), u), mez(c(0, 1, 1), c(1, 1, 1), u), v), w); }; };
    const c = [capa(6), capa(12), capa(24)];
    for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let x = 0; x < N; x++, i++) datos[i] = lim((c[0](x / 8, j / 8, k / 8) * .57 + c[1](x / 4, j / 4, k / 4) * .29 + c[2](x / 2, j / 2, k / 2) * .14 - .5) * 1.5 + .5, 0, 1) * 255;
  }
  const tex3 = new THREE.Data3DTexture(datos, N, N, N); tex3.format = THREE.RedFormat; tex3.minFilter = tex3.magFilter = THREE.LinearFilter; tex3.wrapS = tex3.wrapT = tex3.wrapR = THREE.RepeatWrapping; tex3.unpackAlignment = 1; tex3.needsUpdate = true;

  // ——— Cielo ———
  const sh = (vs, fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, ...extra });
  const VS = 'varying vec3 vO,vN,vW;varying vec2 vU;void main(){vO=position;vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const CAB = `varying vec3 vO,vN,vW;varying vec2 vU;\n${GLSL_RUIDO}\n`;
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), sh(VS, CAB + `
    vec3 estrellas(vec3 d,float n,float u,float s){vec3 g=d*n,i=floor(g),f=fract(g);float r=h31(i);if(r<u)return vec3(0.);vec3 c=vec3(h31(i+7.),h31(i+19.),h31(i+31.))*.5+.25;
      return mix(vec3(1.,.8,.6),vec3(.68,.8,1.),h31(i+3.))*smoothstep(s,0.,length(f-c))*pow((r-u)/(1.-u),3.)*5.;}
    void main(){vec3 d=normalize(vO);vec3 e=normalize(vec3(-.3,.8,.5));float b=dot(d,e),banda=exp(-b*b*9.);float n=fbm(d*3.5),m=fbm(d*9.+3.),o=fbm(d*6.+9.);
      vec3 c=mix(vec3(.003,.005,.016),vec3(.01,.006,.022),fbm(d*1.7));
      c+=vec3(.035,.012,.045)*smoothstep(.45,.85,fbm(d*2.3+4.))+vec3(.004,.022,.034)*smoothstep(.5,.85,fbm(d*2.9+11.));
      c+=banda*(vec3(.05,.045,.075)*smoothstep(.3,.8,n)+vec3(.085,.05,.035)*smoothstep(.55,.85,m)*banda);c*=1.-.7*banda*banda*smoothstep(.46,.66,o);
      c+=estrellas(d,60.,.945,.22)+estrellas(d,140.,.965-banda*.05,.3)*.55+estrellas(d,270.,.95-banda*.1,.38)*.25;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; escena.add(cielo);

  // Uniformes compartidos por el disco, el volumen y las partículas
  const u = {
    uCol: { value: 0 }, uRd: { value: 8 }, uRc: { value: 10 }, uRh: { value: vis(2.7) }, uGas: { value: 1 }, uPolvo: { value: 1 }, uClar: { value: 0 },
    uReloj: { value: 0 }, uBrillo: { value: 1 }, uLuz: { value: new THREE.Color() }, uRuido: { value: tex3 }, uGap: { value: new Float32Array(8) }, uGapR: { value: O.ORBITAS.map(vis) }, uSpin: { value: 1 }, uPx: { value: 1 }
  };
  const DISCO_GLSL = /* glsl */`
    precision highp sampler3D;
    uniform float uCol,uRd,uRc,uRh,uGas,uPolvo,uClar,uReloj,uSpin;uniform vec3 uLuz;uniform sampler3D uRuido;uniform float uGap[8],uGapR[8];
    float huecos(float r){float g=1.;for(int i=0;i<8;i++){float d=(r-uGapR[i])/(.1+.022*uGapR[i]);g*=1.-.88*uGap[i]*exp(-d*d);}return g;}
    vec3 tono(float r){vec3 c=mix(vec3(1.9,1.35,.75),vec3(1.25,.55,.17),smoothstep(.9,2.6,r));c=mix(c,vec3(.5,.2,.09),smoothstep(2.2,max(3.,uRh),r));
      vec3 frio=mix(vec3(.46,.44,.52),vec3(.08,.14,.36),smoothstep(uRh,uRh+6.,r));return mix(c,frio,smoothstep(uRh-.25,uRh+.45,r));}`;

  // ——— Superficie del disco: surcos, anillos y brazos ———
  const disco = new THREE.Mesh(new THREE.RingGeometry(.55, 1, 192, 1).rotateX(-Math.PI / 2), sh(VS, CAB + DISCO_GLSL + `
    void main(){float r=length(vW.xz),a=atan(vW.z,vW.x);float borde=smoothstep(uRd*1.04,uRd*.66,r)*smoothstep(.62,1.15,r);if(borde<=0.)discard;
      float w=uReloj*2.4/pow(max(r,.6),1.5);vec3 p=vec3(cos(a+w)*r,sin(a+w)*r,0.);
      float an=texture(uRuido,vec3(r*.19,.13,.5)).r*.6+texture(uRuido,vec3(r*.57,.71,.2)).r*.4;
      float neb=texture(uRuido,p*.085).r*.62+texture(uRuido,p*.29+.3).r*.38;
      float espiral=sin(a*2.-log(r)*7.+uReloj*.5+neb*3.);
      float surco=smoothstep(.38,.62,an);float fino=texture(uRuido,vec3(r*1.55,.37,.81)).r;float d=(.16+.84*surco)*(.35+1.3*neb)*(.6+.8*fino)*(1.+.3*espiral*(1.-uClar));
      float h=huecos(r);d*=h;
      float luz=.34+1.05/(1.+r*r*.085)-.35*exp(-r*r*.3);vec3 c=tono(r)*luz*(.25+1.35*neb)*(.45+1.1*surco)*(.6+.8*fino);c=mix(c,c*vec3(.45,.3,.24),smoothstep(.5,.72,texture(uRuido,p*.21+.6).r)*.85);
      c+=vec3(.3,.55,1.)*exp(-pow((r-uRh)/.17,2.))*(.15+1.1*neb*neb);
      for(int i=0;i<8;i++){float e=(r-uGapR[i]-(.13+.02*uGapR[i]))/.05;c+=tono(r)*uGap[i]*exp(-e*e)*.7;}
      float alfa=clamp(d*borde*(.35+.65*max(uGas,uPolvo)),0.,.93)*uCol*mix(1.,.16,uClar)*(.3+.7*smoothstep(.8,4.5,distance(vW,cameraPosition)));gl_FragColor=vec4(c*mix(.4,1.,uLuz.r),alfa);}`, u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  disco.renderOrder = 1; escena.add(disco);

  // ——— Gas y polvo volumétrico ———
  const volumen = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sh('varying vec3 vW;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', `
    varying vec3 vW;uniform vec3 uCaja;${DISCO_GLSL}
    void main(){vec3 o=cameraPosition,d=normalize(vW-o),inv=1./d;vec3 t0=(-uCaja-o)*inv,t1=(uCaja-o)*inv,a=min(t0,t1),b=max(t0,t1);
      float ti=max(max(a.x,max(a.y,a.z)),0.),tf=min(b.x,min(b.y,b.z));if(tf<=ti)discard;
      const int P=44;float dt=(tf-ti)/float(P),t=ti+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 acum=vec3(0.);float T=1.;
      for(int i=0;i<P;i++,t+=dt){vec3 p=o+d*t;float r=length(p.xz),R=length(p),dens=0.;vec3 col=vec3(0.);
        if(uCol<.999){float giro=(1.-uCol)*0.+uReloj*.5*uSpin/(1.+R*.3);float c=cos(giro),s=sin(giro);vec3 q=vec3(c*p.x-s*p.z,p.y*(1.+uCol*3.),s*p.x+c*p.z);
          float n=texture(uRuido,q*.055+.1).r,m=texture(uRuido,q*.17+.4).r;float fil=smoothstep(.46,.76,n*.66+m*.34);
          float env=smoothstep(uRc*1.25,uRc*.25,length(q)*(1.+(n-.5)*.9));float k=fil*env*(1.-uCol)*.62;
          vec3 cn=mix(vec3(.05,.1,.3),vec3(.42,.11,.14),smoothstep(.38,.7,m));cn=mix(cn,vec3(.9,.5,.24),exp(-R*R/(uRc*uRc*.06)));
          col+=cn*k*(1.+2.2*exp(-R*.45));dens+=k*.6;}
        if(uCol>0.&&r<uRd*1.1){float H=.07+.055*r;float y=p.y/H;if(abs(y)<3.){float w=uReloj*2.4/pow(max(r,.6),1.5);float c=cos(w),s=sin(w);vec3 q=vec3(c*p.x-s*p.z,p.y*3.,s*p.x+c*p.z);
          float n=texture(uRuido,q*.13).r;float k=exp(-y*y)*smoothstep(uRd*1.1,uRd*.5,r)*smoothstep(.6,1.3,r)*huecos(r)*(.35+1.1*n)*uCol*max(uGas*.8,uPolvo*.2)*(1.-uClar*.85);
          col+=tono(r)*k*(.2+.9*smoothstep(.2,1.8,abs(y)))*(.35+1.6/(1.+r*r*.12))*uLuz.r*.62;dens+=k*.75;}}
        if(dens>.001){float al=1.-exp(-dens*dt*1.25);acum+=T*(col/max(dens,.001))*al*1.25;T*=1.-al;if(T<.04)break;}}
      gl_FragColor=vec4(acum,1.-T);}`, { ...u, uCaja: { value: V(14, 8, 14) } }, { side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  volumen.renderOrder = 3; volumen.frustumCulled = false; escena.add(volumen);

  // ——— Miles de granos de polvo y hielo (GPU) ———
  const NP = 42000, semilla = new Float32Array(NP * 4), pos0 = new Float32Array(NP * 3);
  for (let i = 0; i < NP * 4; i++) semilla[i] = R();
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos0, 3)); gp.setAttribute('s', new THREE.BufferAttribute(semilla, 4));
  const polvo = new THREE.Points(gp, sh(`attribute vec4 s;uniform float uPx,uBrillo;varying vec3 vC;varying float vA;${DISCO_GLSL}
    void main(){float ang=s.x*6.28318;
      // nube: esfera turbulenta que gira más rápido hacia el centro
      float cz=s.y*2.-1.,sn=sqrt(1.-cz*cz),rad=uRc*pow(s.z,.55);vec3 pn=vec3(cos(ang)*sn,cz*.75,sin(ang)*sn)*rad;
      vec3 q=pn*.11;pn+=(vec3(texture(uRuido,q).r,texture(uRuido,q+.37).r,texture(uRuido,q+.71).r)-.5)*uRc*.55;
      float rn=length(pn.xz),an=atan(pn.z,pn.x)+uReloj*uSpin*1.1/(1.+rn*.35);
      // disco: órbitas casi circulares, más rápidas cerca de la estrella
      float u=fract(s.z*7.31+s.y*3.17);float r=.75+(uRd-.75)*pow(u,.9);r+=(texture(uRuido,vec3(r*.19,.13,.5)).r-.5)*-.5+sin(r*6.)*.07;
      float h=(fract(s.y*13.7)+fract(s.w*7.9)-1.)*(.05+.045*r)*(s.w<.12?3.2:1.);
      float ad=ang+uReloj*2.4/pow(max(r,.6),1.5);
      float c=clamp(uCol*1.25-.25*fract(s.w*5.3),0.,1.);c=c*c*(3.-2.*c);
      float rr=mix(rn,r,c),aa=mix(an,ad+(1.-c)*5./(1.+rn*.2),c);vec3 p=vec3(cos(aa)*rr,mix(pn.y,h,c),sin(aa)*rr);
      float hielo=smoothstep(uRh-.2,uRh+.3,rr)*c;float g=huecos(rr);
      vec3 cd=tono(rr)*(.45+1.5/(1.+rr*rr*.1));cd=mix(cd,vec3(.55,.72,1.)*(.35+1./(1.+rr*.3)),hielo*step(.55,fract(s.w*11.)));
      vec3 cn=mix(mix(vec3(.3,.45,1.),vec3(1.,.38,.3),fract(s.w*3.3)),vec3(1.,.72,.42),exp(-rr*rr/6.))*.65;
      vC=mix(cn,cd*mix(.4,1.,uLuz.r),c);
      vA=mix(.34,.62*mix(1.,g,c),c)*mix(1.,uPolvo*(1.-uClar*.7),c)+(1.-uPolvo)*.035*c;
      vec4 mv=modelViewMatrix*vec4(p,1.);float tam=s.w<.015?.11:.018+.03*s.w*s.w;
      gl_PointSize=clamp(tam*uPx/-mv.z,1.,uPx*.011);vA*=(.15+.85*smoothstep(.8,4.,-mv.z))*min(1.,tam*uPx/-mv.z+.35)*(.35+.65*smoothstep(3.,16.,-mv.z))*(.4+.6*smoothstep(.9,3.2,rr));gl_Position=projectionMatrix*mv;}`,
    'varying vec3 vC;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float k=smoothstep(.5,.12,length(d));gl_FragColor=vec4(vC,vA*k);}', u, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  polvo.frustumCulled = false; polvo.renderOrder = 4; escena.add(polvo);

  // ——— Estrella ———
  const uS = { t: u.uReloj, on: { value: 0 }, k: { value: 1 } };
  const estrella = new THREE.Group(); escena.add(estrella);
  const esfera = new THREE.SphereGeometry(1, 64, 48);
  const nucleo = new THREE.Mesh(esfera, sh(VS, CAB + `uniform float t,on,k;
    void main(){vec3 p=normalize(vO),n=normalize(vN),v=normalize(cameraPosition-vW);vec3 w=vec3(fbm(p*5.+t*.25),fbm(p*5.+5.-t*.2),fbm(p*5.+9.));float g=fbm(p*13.+w*2.5+t*.2);float mu=max(dot(n,v),0.);
      vec3 frio=mix(vec3(.55,.07,.01),vec3(2.2,.65,.08),smoothstep(.3,.7,g));vec3 cal=mix(vec3(2.1,.85,.16),vec3(3.4,2.5,1.15),smoothstep(.32,.68,g));
      vec3 c=mix(frio,cal,on)*(.5+.6*pow(mu,.5))+mix(vec3(1.2,.25,.02),vec3(1.6,.75,.2),on)*pow(1.-mu,3.);gl_FragColor=vec4(c*k,1.);}`, uS));
  estrella.add(nucleo);
  const halo = lienzo(256, 256, g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.45, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const sprite = (color, op, map = halo) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.renderOrder = 6; return s; };
  const corona = sprite(0xffa040, .7), corona2 = sprite(0xff7020, .25), destello = sprite(0xfff2d8, 0); estrella.add(corona, corona2, destello);
  // chorros bipolares de la protoestrella
  const uJ = { t: u.uReloj, a: { value: 0 } };
  const jetM = sh(VS, CAB + `uniform float t,a;void main(){float y=vU.y;vec3 v=normalize(cameraPosition-vW);float mu=abs(dot(normalize(vN),v));
      float n=fbm(vec3(vU.x*9.,y*7.-t*4.,1.));float k=pow(mu,2.2)*(1.-y)*(1.-y*.4)*smoothstep(0.,.05,y)*(.35+1.3*smoothstep(.4,.7,n));gl_FragColor=vec4(mix(vec3(.9,.75,1.4),vec3(.25,.45,1.2),y)*k*a*1.25,1.);}`, uJ, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const jetG = new THREE.CylinderGeometry(.36, .04, 6.5, 32, 24, true).translate(0, 3.25, 0);
  const jets = [0, 1].map(i => { const m = new THREE.Mesh(jetG, jetM); m.rotation.x = i * Math.PI; m.renderOrder = 5; escena.add(m); return m; });
  const luz = new THREE.PointLight(0xffe0b8, 4, 0, 0); escena.add(luz, new THREE.AmbientLight(0x405080, .3));

  // ——— Línea de hielo: corona de cristales ———
  const hielo = new THREE.Group(); escena.add(hielo);
  { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * TAU, d = 1 + (R() - .5) * .05; p[i * 3] = Math.cos(a) * d; p[i * 3 + 1] = (R() - .5) * .025; p[i * 3 + 2] = Math.sin(a) * d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); hielo.add(new THREE.Points(g, new THREE.PointsMaterial({ map: texturaPunto(), color: 0x9fd4ff, size: .075, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1, .004, 6, 220).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, .85, 1.5), transparent: true, opacity: .75, depthWrite: false })); hielo.add(aro); }
  hielo.children.forEach(c => c.renderOrder = 5);

  // ——— Planetesimales ———
  const roca = new THREE.IcosahedronGeometry(1, 2); { const p = roca.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + ruido(v.x * 2.2 + 3, v.y * 2.2, v.z * 2.2) * .5); p.setXYZ(i, v.x, v.y * .75, v.z); } roca.computeVertexNormals(); }
  const NR = 560, rocas = instancias(roca, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), NR, () => null, { sombra: false, recibe: false }); escena.add(rocas); rocas.frustumCulled = false;
  const infoR = [], cr = new THREE.Color();
  for (let i = 0; i < NR; i++) { const k = R(), r = i < 300 ? vis(O.ORBITAS[1 + Math.floor(R() * 3)]) + (R() - .5) * .8 : 1.2 + Math.pow(k, .8) * 8; infoR.push({ r, a: R() * TAU, y: (R() - .5) * .22, s: .018 + Math.pow(R(), 4) * .09, g: R() * TAU, vida: R() }); rocas.setColorAt(i, cr.set(r > vis(2.7) ? 0x9fb4cc : 0x8a6650).multiplyScalar(.7 + R() * .6)); }
  const choques = Array.from({ length: 14 }, () => { const s = sprite(0xffb060, 0, texturaPunto()); escena.add(s); return { s, t: R() * 2, r: 2, a: 0, y: 0 }; });

  // ——— Planetas ———
  const matPlaneta = (tipo, c1, c2, c3) => sh(VS, CAB + `uniform vec3 c1,c2,c3;uniform float tipo,calor,t,seed;
    void main(){vec3 p=normalize(vO),n=normalize(vN),l=normalize(-vW),v=normalize(cameraPosition-vW);float nl=dot(n,l),dia=max(nl,0.);vec3 c,em=vec3(0.);
      if(tipo>.5){float w=fbm(p*3.+seed),b=sin(p.y*(tipo>1.5?9.:17.)+w*(tipo>1.5?2.:5.)+seed);c=mix(c1,c2,smoothstep(-.6,.6,b));c=mix(c,c3,smoothstep(.55,.8,fbm(p*vec3(4.,14.,4.)+seed))*.7);
        float m=smoothstep(.22,.05,length((p-normalize(vec3(.5,-.35,.8)))*vec3(1.,2.,1.)))*step(tipo,1.5);c=mix(c,vec3(.45,.12,.05),m);}
      else{float h=fbm(p*4.+seed),f=fbm(p*11.+seed*2.);c=mix(c1,c2,smoothstep(.35,.65,h))*(.7+.6*f);c=mix(c,c3,smoothstep(.62,.72,f)*.5);
        float g=1.-abs(fbm(p*5.+seed+t*.02)*2.-1.);float grieta=smoothstep(.86,.99,g),mares=smoothstep(.52,.34,h);
        c*=1.-.55*calor;em=(vec3(3.6,1.05,.12)*grieta+vec3(1.9,.35,.03)*mares*smoothstep(.4,.7,f))*calor*(.8+.2*sin(t*3.+h*20.));}
      vec3 luz=c*(dia*1.55+.045)*vec3(1.05,1.,.92);float borde=pow(max(1.-abs(dot(n,v)),0.),2.5);
      luz+=(tipo>.5?c1:mix(vec3(.2,.3,.5),vec3(1.4,.4,.08),calor))*borde*(.15+dia*.6);gl_FragColor=vec4(luz+em,1.);}`,
    { tipo: { value: tipo }, calor: { value: 0 }, t: u.uReloj, seed: { value: R() * 20 }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, c3: { value: new THREE.Color(c3) } });
  const PAL = [[0x8a7468, 0x4d3c34, 0xbba595], [0xc98f4a, 0x8a4f26, 0xf0cf90], [0x7a5138, 0x3e2b22, 0xa88a6c], [0xa84a28, 0x6a2c1c, 0xd98a5a], [0xc49a6c, 0xf0dcb4, 0x8a5434], [0xd8bc82, 0xf2e0ae, 0xa98350], [0x66c4d4, 0xa8e4ea, 0x4a9ab8], [0x2c58c8, 0x4a86e8, 0x9cc4ff]];
  const RADIOS = [.15, .22, .23, .18, .5, .43, .29, .28];
  const orbitas = [], planetas = O.ORBITAS.map((a, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(esfera, matPlaneta(i < 4 ? 0 : i < 6 ? 1 : 2, ...PAL[i])); g.add(m); escena.add(g);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(vis(a), .0055, 4, 260).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0, depthWrite: false })); aro.renderOrder = 2; escena.add(aro); orbitas.push(aro);
    if (i === 5) { const an = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.3, 128, 1), sh(VS, CAB + 'void main(){float r=length(vO.xy);float a=smoothstep(1.35,1.45,r)*smoothstep(2.3,2.2,r)*(.35+.6*fbm(vec3(r*16.,2.,1.)))*(1.-.85*smoothstep(.035,.01,abs(r-1.95)));gl_FragColor=vec4(vec3(.85,.72,.52),a);}', {}, { side: THREE.DoubleSide, transparent: true, depthWrite: false })); an.rotation.x = -1.25; m.add(an); }
    return { g, m, r: vis(a), a: [2.2, 3.9, .75, 5.3, 3.3, 5.8, 1.9, .2][i], k: 0, radio: RADIOS[i] };
  });
  const tierra = planetas[2];

  // Semilla de la Tierra: en su cámara, antes de que exista el planeta, se ven las rocas que lo irán formando
  const embrion = new THREE.Group(); escena.add(embrion); embrion.visible = false;
  { const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true, emissive: 0x4a2008 }), n = 90;
    const im = instancias(roca, mat, n, () => null, { sombra: false, recibe: false });
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * TAU, k = Math.sqrt(1 - u * u), d = i ? .05 + Math.pow(R(), 1.6) * .42 : 0; im.setMatrixAt(i, new THREE.Matrix4().compose(V(k * Math.cos(a) * d, u * d * .45, k * Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, 0)), V().setScalar(i ? .008 + Math.pow(R(), 3) * .045 : .09))); im.setColorAt(i, new THREE.Color(0xd0a890).multiplyScalar(.7 + R() * .8)); }
    embrion.add(im); const brillo = sprite(0xff8a3c, .3, texturaPunto()); brillo.scale.setScalar(.75); embrion.add(brillo); }

  // ——— Choque gigante y Luna ———
  const teia = new THREE.Mesh(esfera, matPlaneta(0, 0x6a5a50, 0x3a2c28, 0x9a7a60)); teia.material.uniforms.calor.value = .5; teia.visible = false; escena.add(teia);
  const lunaG = new THREE.Mesh(esfera, matPlaneta(0, 0x9a9a9c, 0x55565c, 0xd0cec8)); lunaG.visible = false; escena.add(lunaG);
  const NE = 1300, ej = instancias(roca, new THREE.MeshBasicMaterial({ color: 0xffffff }), NE, () => null, { sombra: false, recibe: false }); ej.frustumCulled = false; escena.add(ej);
  const infoE = Array.from({ length: NE }, () => ({ r: .27 + Math.pow(R(), 1.3) * .42, a: R() * TAU, y: (R() - .5), s: .003 + Math.pow(R(), 3) * .012, c: R() }));
  for (let i = 0; i < NE; i++) { const c = infoE[i].c; ej.setColorAt(i, cr.setRGB(1.7 - c, .55 - c * .42, .12)); }
  ej.visible = false;
  const fogonazo = sprite(0xffe2b0, 0); escena.add(fogonazo);

  // ——— Estado ———
  const val = { tiempo: 2.5, giro: .5, masa: 1 };
  let ver = { ...val }, luna = false, impacto = -1 /* segundos desde que se pulsó */, reloj = 0, camActual = 'inicio', avisado = false, etapaPrev = O.etapa(val.tiempo), encPrev = false, chispa = 0, quietoAng = 0;

  const camaras = {
    inicio: { pos: [2.5, 9.4, 17.6], mira: [0, -.5, 0], fov: 40, ampMax: 1.55 },
    disco: { pos: [0, 19.5, 6.5], mira: [0, 0, .3], fov: 40, ampMax: 1.55 },
    proto: { pos: [2.6, 1.7, 5.6], mira: [0, .35, 0], fov: 40 },
    tierra: { pos: [0, 0, 3], mira: [0, 0, 0], fov: 38 }
  };
  const posPlaneta = p => V(Math.cos(p.a) * p.r, 0, -Math.sin(p.a) * p.r);
  function vistaTierra() {
    const p = posPlaneta(tierra), fuera = p.clone().normalize(), lado = V(-fuera.z, 0, fuera.x);
    camaras.tierra.mira = p.toArray(); camaras.tierra.pos = p.clone().addScaledVector(lado, 1.45).addScaledVector(fuera, .55).add(V(0, .55, 0)).toArray();
  }
  vistaTierra();

  function chocar() {
    const no = O.porQueNoChoca(val.tiempo, val.giro, val.masa);
    if (no) { audio.efecto('error'); avisar({ tiempo: 'Todavía no hay un planeta Tierra formado: avanza el tiempo hasta 30 Ma o más.', giro: 'Con tan poco giro no hay disco donde se forme un planeta a la distancia de la Tierra.', masa: 'Con esta estrella, a 1 UA hace tanto frío que no se forma un planeta rocoso como la Tierra.' }[no], 6); return; }
    ver.tiempo = val.tiempo; luna = false; impacto = 0; audio.efecto('toque'); vistaTierra(); esc.ir(camaras.tierra);
    avisar('Un cuerpo del tamaño de Marte choca con la joven Tierra. Los escombros en órbita forman la Luna.', 7);
  }
  const poner = (k, v) => {
    if (k === 'choque') { chocar(); return true; }
    if (!(k in val)) return;
    val[k] = lim(+v, ...{ tiempo: [0, 100], giro: [0, 1], masa: [.5, 2] }[k]);
    if ((luna || impacto >= 0) && O.porQueNoChoca(val.tiempo, val.giro, val.masa)) { luna = false; impacto = -1; }
    const et = O.etapa(val.tiempo);
    if (et !== etapaPrev) { etapaPrev = et; audio.efecto('enlace'); avisar(NOMBRE_ETAPA[et], 2.5); }
    const en = O.encendida(val.tiempo, val.masa);
    if (en && !encPrev) { chispa = 1; audio.efecto('logro'); avisar('La fusión de hidrógeno comenzó: la estrella está encendida.', 5); }
    encPrev = en;
    if (k === 'giro' && val.giro < .06) avisar('Casi sin giro no se forma disco: todo cae al centro.', 5);
    audio.efecto('clic'); return true;
  };

  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = V(), p3 = V();
  const pon = (im, i, x, y, z, s, rx, ry) => im.setMatrixAt(i, tmp.compose(p3.set(x, y, z), q.setFromEuler(e.set(rx, ry, 0)), s3.setScalar(s)));

  function actualizar(dt) {
    const k = 1 - Math.exp(-dt * 3.2); for (const n in val) ver[n] = mez(ver[n], val[n], k);
    const t = ver.tiempo, gi = ver.giro, m = ver.masa;
    reloj += dt * (esc.quieto ? .25 : 1); u.uReloj.value = reloj;
    const rdAU = O.radioDisco(gi, m), rd = Math.min(11.5, vis(rdAU));
    const col = suave(.05, 1.8, t) * suave(0, .08, gi);
    u.uCol.value = col; u.uRd.value = Math.max(.8, rd); u.uRh.value = vis(O.lineaHielo(m));
    // sin giro la nube no se aplana: cae de forma redonda hacia el centro
    u.uRc.value = mez(10.5, Math.max(2.2, rd * .7), suave(0, 1.8, t));
    u.uSpin.value = gi * 2 * lim(Math.pow(10.5 / u.uRc.value, 1.2), 1, 3);
    u.uGas.value = 1 - suave(4, 14, t); u.uPolvo.value = 1 - suave(6, 36, t) * .9; u.uClar.value = suave(12, 45, t);
    const enc = suave(-1, 1.5, t - O.tEncendido(m));
    const proto = suave(.15, 1, t);
    u.uLuz.value.setScalar(lim(.25 + .75 * proto, 0, 1)); u.uBrillo.value = 1;
    const lum = Math.pow(m, .5);
    const rs = mez(.25, mez(.7, .48, enc) * (.55 + .45 * m), proto);
    nucleo.scale.setScalar(rs); nucleo.rotation.y = reloj * .06; uS.on.value = enc; uS.k.value = .35 + .65 * proto;
    const lat = 1 + Math.sin(reloj * 2.3) * .025;
    corona.material.color.setRGB(1, mez(.35, .68, enc), mez(.12, .3, enc)); const cz = .35 + .65 * suave(4, 18, camara.position.length()); corona.material.opacity = (.34 + .22 * enc) * proto * cz; corona.scale.setScalar(rs * (4.4 + enc) * lat * lum);
    corona2.material.color.setRGB(1, mez(.3, .55, enc), mez(.1, .25, enc)); corona2.material.opacity = (.16 * proto + .08 * enc) * cz; corona2.scale.setScalar(rs * 12 * lum);
    chispa = Math.max(0, chispa - dt * .45); destello.material.opacity = esc.quieto ? chispa * .3 : chispa; destello.scale.setScalar(2 + (1 - chispa) * 14);
    luz.intensity = 1.2 + 3 * proto * (.6 + .4 * enc);
    const ja = suave(.3, 1.2, t) * (1 - suave(3.5, 8, t)) * suave(0, .1, gi); uJ.a.value = ja; jets.forEach(j => j.visible = ja > .01);
    // disco y gas
    disco.scale.set(u.uRd.value * 1.05, 1, u.uRd.value * 1.05); disco.visible = col > .01;
    const vx = Math.max(u.uRc.value * 1.3 * (1 - suave(.9, 1, col)), u.uRd.value * 1.12), vy = Math.max(u.uRc.value * (1 - suave(.3, 1, col)), .4 + .14 * u.uRd.value);
    volumen.scale.set(vx * 2, vy * 2, vx * 2); volumen.material.uniforms.uCaja.value.set(vx, vy, vx); volumen.visible = u.uGas.value > .01 || col < .99;
    // línea de hielo
    const vh = col > .3 && u.uRh.value < u.uRd.value && t < 40; hielo.visible = vh; hielo.scale.set(u.uRh.value, 1, u.uRh.value); hielo.rotation.y = -reloj * .06;
    hielo.children[0].material.opacity = (1 - suave(20, 40, t)) * col; hielo.children[1].material.opacity = .28 * (1 - suave(20, 40, t)) * col;
    // planetesimales
    const hay = suave(2.5, 7, t) * (1 - suave(28, 70, t) * .88);
    let n = 0;
    for (let i = 0; i < NR; i++) {
      const p = infoR[i]; if (p.vida > hay || p.r > u.uRd.value * .95 || col < .5) continue;
      let cerca = 1; for (const o of planetas) if (o.k > .5 && Math.abs(p.r - o.r) < o.radio * 1.3 + .05) cerca = 0;
      if (!cerca) continue;
      const a = p.a + reloj * 1.5 / Math.pow(p.r, 1.5);
      pon(rocas, n, Math.cos(a) * p.r, p.y * (.3 + .12 * p.r), -Math.sin(a) * p.r, p.s * (.6 + suave(3, 18, t) * .6), p.g + reloj, p.g * 2 + reloj * .6);
      rocas.setColorAt(n, cr.set(p.r > u.uRh.value ? 0xa8c0dc : 0x97705a).multiplyScalar(.6 + (i % 7) * .09)); n++;
    }
    rocas.count = n; rocas.instanceMatrix.needsUpdate = true; if (rocas.instanceColor) rocas.instanceColor.needsUpdate = true;
    // destellos de choques
    const hayCh = t > 3.5 && t < 45 && col > .5;
    for (const c of choques) {
      c.t += dt * 1.3; if (c.t > 1.6) { c.t = -R() * 1.2; const p = infoR[Math.floor(R() * 300)]; c.r = Math.min(p.r, u.uRd.value * .8); c.a = p.a + reloj * 1.5 / Math.pow(c.r, 1.5) + R(); c.y = p.y * .3; }
      const a = c.a + c.t * 1.5 / Math.pow(c.r, 1.5); c.s.position.set(Math.cos(a) * c.r, c.y, -Math.sin(a) * c.r);
      const f = c.t > 0 ? Math.exp(-c.t * 4) * suave(0, .08, c.t) : 0; c.s.material.opacity = hayCh ? f * (esc.quieto ? .35 : 1) : 0; c.s.scale.setScalar(.15 + c.t * .5);
    }
    // planetas
    const lista = O.planetas(val.tiempo, val.giro, val.masa).map(p => p.i);
    const hi = O.lineaHielo(m);
    planetas.forEach((p, i) => {
      const a = O.ORBITAS[i], rocoso = a < hi, dentro = a <= rdAU * 1.02 && col > .5;
      const meta = !dentro ? 0 : rocoso ? suave(5, O.T_ROCOSOS, t) : suave(3.5, O.T_GIGANTES + 2, t);
      p.k = mez(p.k, meta, k);
      const orbitando = !(i === 2 && (camActual === 'tierra' || impacto >= 0));
      if (orbitando) p.a += dt * (esc.quieto ? .3 : 1) * .32 / Math.pow(p.r, 1.5);
      p.g.position.copy(posPlaneta(p)); p.g.visible = p.k > .03;
      u.uGap.value[i] = dentro ? Math.max(p.k, .8 * suave(1.1, 3, t) * (1 - suave(8, 30, t) * .5)) * (i < 2 ? .6 : 1) : 0;
      const tipo = rocoso ? 0 : (i === 4 || i === 5 ? 1 : 2); p.m.material.uniforms.tipo.value = tipo;
      const tam = rocoso ? (i < 4 ? p.radio : .2) : (i < 4 ? .3 : p.radio);
      p.m.scale.setScalar(tam * (.25 + .75 * p.k)); p.m.rotation.y += dt * .25;
      p.m.material.uniforms.calor.value = rocoso ? lim(1 - suave(25, 85, t) * (i === 1 ? .55 : .92), 0, 1) : 0;
      orbitas[i].material.opacity = .22 * suave(.7, 1, p.k) * u.uClar.value + (lista.includes(i) ? .05 : 0); orbitas[i].material.opacity *= camActual === 'tierra' ? .3 : 1; orbitas[i].visible = orbitas[i].material.opacity > .004;
    });
    // choque gigante y Luna
    const pt = tierra.g.position;
    const ke = (1 - suave(.25, .7, tierra.k)) * col;
    embrion.visible = camActual === 'tierra' && ke > .05 && impacto < 0; if (embrion.visible) { embrion.position.copy(pt); embrion.scale.setScalar(ke); embrion.rotation.y = reloj * .25; }
    const fuera = pt.clone().normalize(), lado = V(-fuera.z, 0, fuera.x), rt = tierra.radio * 1.0;
    teia.visible = false;
    if (impacto >= 0) {
      const antes = impacto; impacto += dt;
      const T = 2.4;
      if (impacto < T) {
        const f = impacto / T, d = 1.55 * (1 - f * f) + rt * 1.15;
        teia.visible = true; teia.position.copy(pt).addScaledVector(lado, -d * .8).addScaledVector(fuera, -d * .5 * (.4 + .6 * (1 - f))).add(p3.set(0, d * .3, 0));
        teia.scale.setScalar(rt * .55); teia.rotation.y += dt;
      } else {
        if (antes < T) { audio.efecto('explosion', .8); }
        luna = true; if (impacto > 14) impacto = -1;
      }
    }
    const golpe = impacto >= 0 ? impacto - 2.4 : luna ? 99 : -1;
    fogonazo.material.opacity = golpe >= 0 && golpe < 3 ? Math.exp(-golpe * 1.7) * (esc.quieto ? .35 : .95) : 0; fogonazo.position.copy(pt).addScaledVector(lado, -rt); fogonazo.scale.setScalar(.6 + Math.max(0, golpe) * 1.1);
    if (golpe >= 0 && golpe < 9) tierra.m.material.uniforms.calor.value = Math.max(tierra.m.material.uniforms.calor.value, 1 - suave(4, 9, golpe));
    // escombros en órbita: se juntan en la Luna
    ej.visible = golpe >= 0 && golpe < 12;
    const angLuna = reloj * .5 + 1.2, ORB = .56;
    if (ej.visible) {
      const abre = suave(0, 1.2, golpe), junta = suave(2.5, 9, golpe), queda = 1 - suave(5, 12, golpe);
      for (let i = 0; i < NE; i++) {
        const p = infoE[i], r = mez(rt * .9, p.r, abre), a = p.a * mez(.12, 1, abre) + reloj * .55 / Math.pow(p.r, 1.5);
        const rr = mez(r, ORB, junta * .9), da = Math.atan2(Math.sin(angLuna - a), Math.cos(angLuna - a)), aa = a + da * junta * p.c;
        const s = p.s * (p.c < queda ? 1 : .001) * (1 + (1 - abre) * 1.5);
        pon(ej, i, pt.x + Math.cos(aa) * rr, pt.y + p.y * .07 * (1 - junta * .7) + Math.sin(aa) * rr * .16, pt.z - Math.sin(aa) * rr, s, p.a * 3, p.c * 9);
      }
      ej.instanceMatrix.needsUpdate = true; ej.material.color.setScalar(1 - suave(3, 11, golpe) * .7);
    }
    lunaG.visible = luna && golpe >= 1.5 && tierra.g.visible;
    if (lunaG.visible) {
      lunaG.position.set(pt.x + Math.cos(angLuna) * ORB, pt.y + Math.sin(angLuna) * ORB * .16, pt.z - Math.sin(angLuna) * ORB);
      lunaG.scale.setScalar(rt * .29 * suave(1.5, 9, golpe)); lunaG.material.uniforms.calor.value = 1 - suave(5, 14, golpe);
    }
    if (camActual === 'tierra' && esc.vuelo >= 1) esc.obj.m.copy(pt);
  }

  // Zonas tocables
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const zEstrella = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), invisible), zTierra = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 8), invisible); escena.add(zEstrella, zTierra);
  const plano = new THREE.Plane(V(0, 1, 0), 0), hit = V();
  const cual = ray => {
    zTierra.position.copy(tierra.g.position); zTierra.updateMatrixWorld();
    if (ray.intersectObject(zEstrella, false)[0]) return 'estrella';
    if (tierra.g.visible && ray.intersectObject(zTierra, false)[0]) return 'tierra';
    if (!ray.ray.intersectPlane(plano, hit)) return;
    const r = Math.hypot(hit.x, hit.z); if (u.uCol.value < .3) return;
    return Math.abs(r - u.uRh.value) < .4 && val.tiempo < 40 ? 'hielo' : r < u.uRd.value ? 'disco' : undefined;
  };

  actualizar(3);
  for (const p of planetas) p.k = 0; actualizar(3); actualizar(3);

  const polar = (r, a, y = 0) => [Math.cos(a) * r, y, -Math.sin(a) * r];
  return {
    ambiente: 'espacio', valores: val, camaras,
    puntos: [
      { id: 'estrella', get n() { return O.encendida(val.tiempo, val.masa) ? 'Estrella encendida' : 'Protoestrella'; }, p: () => [0, 1.1, 0], cam: 'proto' },
      { id: 'disco', get n() { return O.etapa(val.tiempo) === 'nube' ? 'Nube de gas y polvo' : 'Disco de gas y polvo'; }, p: () => polar(Math.max(3, u.uRd.value * .78), 3.55), cam: 'disco' },
      { id: 'hielo', n: 'Línea de hielo', p: () => polar(Math.min(u.uRh.value, 10), 5.5, .15), cam: 'disco' },
      { id: 'tierra', get n() { return luna ? 'Tierra y Luna' : tierra.k > .6 ? 'Joven Tierra' : 'Aquí nacerá la Tierra'; }, p: () => { const p = tierra.g.position; return [p.x, p.y + .4, p.z]; }, cam: 'tierra' }],
    controles: [
      { id: 'tiempo', t: 'r', n: 'Tiempo desde el inicio', min: 0, max: 100, paso: .5, u: 'Ma', d: 1 },
      { id: 'giro', t: 'r', n: 'Giro inicial de la nube', min: 0, max: 1, paso: .05, u: '', d: 2 },
      { id: 'masa', t: 'r', n: 'Masa de la estrella', min: .5, max: 2, paso: .05, u: 'soles', d: 2 },
      { id: 'choque', t: 'b', n: 'Choque gigante', pri: true }],
    poner,
    estado() { return { tiempo: val.tiempo, giro: val.giro, masa: val.masa, etapa: O.etapa(val.tiempo), planetas: O.planetas(val.tiempo, val.giro, val.masa).length, estrella: O.encendida(val.tiempo, val.masa), lineaHielo: O.lineaHielo(val.masa), luna }; },
    lecturas() {
      const t = val.tiempo, r = O.radioNube(t, val.giro, val.masa), P = O.periodoGiro(r, val.giro, val.masa);
      const per = !Number.isFinite(P) ? 'no gira' : P >= 1 ? fmt(P, 1) + ' Ma' : P >= .001 ? fmt(P * 1000, 0) + ' mil años' : fmt(P * 1e6, 0) + ' años';
      return [['Etapa', NOMBRE_ETAPA[O.etapa(t)]], ['Tamaño (radio)', val.giro === 0 && t >= 1.5 ? 'sin disco' : `${fmt(r, 0)} UA`], ['Una vuelta en el borde', per],
        ['Línea de hielo', `${fmt(O.lineaHielo(val.masa), 1)} UA`], ['Estrella', O.encendida(t, val.masa) ? 'encendida (fusión)' : O.tEncendido(val.masa) > 100 ? `encendería a ${fmt(O.tEncendido(val.masa), 0)} Ma` : `enciende a ${fmt(O.tEncendido(val.masa), 0)} Ma`], ['Planetas', `${O.planetas(t, val.giro, val.masa).length}${luna ? ' y la Luna' : ''}`]];
    },
    grafica: {
      titulo: 'Al encogerse, la nube gira más rápido', leyenda: [['radio', '#7de8ff'], ['velocidad de giro', '#ffb05e']],
      dibujar(g, w, h) {
        const x = t => 6 + (t / 2.5) * (w - 12), Y = v => h - 14 - v * (h - 22);
        g.font = '10px Figtree,sans-serif'; g.lineWidth = 2;
        const r0 = O.radioNube(0, val.giro, val.masa), rf = O.radioNube(3, val.giro, val.masa), dec = Math.log10(r0 / rf) || 1;
        g.strokeStyle = '#7de8ff'; g.beginPath(); for (let t = 0; t <= 2.5; t += .05) g.lineTo(x(t), Y(Math.log10(O.radioNube(t, val.giro, val.masa) / rf) / dec)); g.stroke();
        if (val.giro > 0) { g.strokeStyle = '#ffb05e'; g.beginPath(); for (let t = 0; t <= 2.5; t += .05) g.lineTo(x(t), Y(Math.log10(r0 / O.radioNube(t, val.giro, val.masa)) / dec)); g.stroke(); }
        const xa = x(Math.min(val.tiempo, 2.5)); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xa, 4); g.lineTo(xa, h - 14); g.stroke();
        g.fillStyle = '#dfe8ff'; g.fillText('0', 4, h - 3); g.fillText('2.5 Ma  (escala logarítmica)', w - 140, h - 3);
      }
    },
    alIr(c) { camActual = c; if (c === 'tierra') vistaTierra(); },
    presionar: () => false,
    sobre: ray => !!cual(ray),
    tocar: cual,
    foco: () => esc.orb.d,
    tick(dt) {
      if (!avisado) { avisado = true; avisar('Modelo escolar: tamaños, distancias y velocidades de órbita están exagerados o comprimidos para poder verlos.', 7); }
      actualizar(dt); u.uPx.value = esc.h * esc.r.getPixelRatio() / (2 * Math.tan(esc.camara.fov * Math.PI / 360));
    },
    destruir() { tex3.dispose(); }
  };
}
