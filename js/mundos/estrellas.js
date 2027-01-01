// Vida de las estrellas: nebulosa, superficie viva, gigante, supernova y remanentes, con el diagrama H-R.
// La física está en js/modelos/estrellas.js. Tamaños, colores y tiempos van comprimidos para poder verlos.
import { azar, lim, mez, suave, fmt, lienzo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import * as E from '../modelos/estrellas.js';
import { crearLente, GLSL_CIELO } from './relatividad.js';

const TAU = Math.PI * 2, HRX = 16;
// Colores intensificados (la luz real del Sol es casi blanca)
const TONOS = [[2000, 1, .2, .03], [3400, 1, .27, .05], [4500, 1, .45, .1], [5800, 1, .58, .13], [7200, 1, .86, .6], [9500, .7, .82, 1], [20000, .42, .6, 1], [50000, .32, .48, 1]];
function tono(T) { let i = 1; while (i < TONOS.length - 1 && TONOS[i][0] < T) i++; const a = TONOS[i - 1], b = TONOS[i], k = lim((T - a[0]) / (b[0] - a[0]), 0, 1); return [mez(a[1], b[1], k), mez(a[2], b[2], k), mez(a[3], b[3], k)]; }
const css = c => `rgb(${c.map(x => Math.round(255 * x ** .6))})`;
const radioVis = R => lim(1.45 + .45 * Math.log10(R), .55, 2.75);
const cifra = x => x >= 1e9 ? `${fmt(x / 1e9, x < 1e10 ? 1 : 0)} mil millones` : x >= 1e6 ? `${fmt(x / 1e6, x < 1e7 ? 1 : 0)} millones` : fmt(x, x >= 100 ? 0 : x >= 1 ? 1 : 3);
const luz10 = L => L <= 0 ? '0' : L >= .01 ? cifra(L) : L.toExponential(1).replace('e', ' × 10^');

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(7), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x01020a);
  esc.bloom.strength = .45; esc.bloom.radius = .65; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .5; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uGrano.value = .015;
  esc.lims = { phMin: .25, phMax: 2.5, dMin: 3, dMax: 40 };
  const val = { masa: 1, tiempo: .45 };

  // Ruido 3D en textura: barato de muestrear dentro de los volúmenes de gas.
  const N = 48, datos = new Uint8Array(N * N * N);
  { const rr = azar(5), capa = n => { const g = new Float32Array(n * n * n); for (let i = 0; i < g.length; i++) g[i] = rr(); return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const c = (i, j, k) => g[((X + i) % n) + n * (((Y + j) % n) + n * ((Z + k) % n))]; return mez(mez(mez(c(0, 0, 0), c(1, 0, 0), u), mez(c(0, 1, 0), c(1, 1, 0), u), v), mez(mez(c(0, 0, 1), c(1, 0, 1), u), mez(c(0, 1, 1), c(1, 1, 1), u), v), w); }; };
    const c = [capa(6), capa(12), capa(24)];
    for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let x = 0; x < N; x++, i++) datos[i] = lim((c[0](x / 8, j / 8, k / 8) * .55 + c[1](x / 4, j / 4, k / 4) * .3 + c[2](x / 2, j / 2, k / 2) * .15 - .5) * 1.7 + .5, 0, 1) * 255;
  }
  const tex3 = new THREE.Data3DTexture(datos, N, N, N); tex3.format = THREE.RedFormat; tex3.minFilter = tex3.magFilter = THREE.LinearFilter; tex3.wrapS = tex3.wrapT = tex3.wrapR = THREE.RepeatWrapping; tex3.unpackAlignment = 1; tex3.needsUpdate = true;
  const sh = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...extra });
  const aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  // ——— Cielo ———
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), sh('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    `varying vec3 d;${GLSL_RUIDO}${GLSL_CIELO}void main(){vec3 n=normalize(d);vec3 c=nebulosas(n)*.55+capaEstrellas(n,60.,.945,.2)+capaEstrellas(n,140.,.965,.3)*.5+capaEstrellas(n,270.,.955,.4)*.22;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; escena.add(cielo);

  // ——— Superficie de la estrella ———
  const u = { uCol: { value: new THREE.Color(1, .66, .2) }, uT: { value: 0 }, uGran: { value: 13 }, uManchas: { value: 1 }, uBrillo: { value: 1.5 }, uCorte: { value: 0 } };
  const VS = 'varying vec3 vO,vN,vW;void main(){vO=position;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const CELDAS = /* glsl */`
    vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    // celdas de convección: distancia a los dos centros más cercanos
    vec2 celdas(vec3 p,float t){vec3 i=floor(p-.5);float a=9.,b=9.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=i+vec3(x,y,z),h=h33(g);
      vec3 c=g+.5+.34*sin(t*(.5+h)+6.28*h);float d=dot(c-p,c-p);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}`;
  const geoE = new THREE.SphereGeometry(1, 128, 96);
  const matE = sh(VS, /* glsl */`
    varying vec3 vO,vN,vW;uniform vec3 uCol;uniform float uT,uGran,uManchas,uBrillo,uCorte;${GLSL_RUIDO}${CELDAS}
    void main(){if(uCorte>.5&&vW.x>0.&&vW.z>0.)discard;
      float a=uT*.035;vec3 p=normalize(vO);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
      vec3 q=p+.05*vec3(fbm(p*6.+uT*.05),fbm(p*6.+7.),fbm(p*6.+13.-uT*.05));
      vec2 c=celdas(q*uGran,uT*.7),f=celdas(q*uGran*2.7,uT*1.3);
      float gr=smoothstep(0.,.45,c.y-c.x),grf=smoothstep(0.,.4,f.y-f.x),sg=fbm(p*3.2+vec3(uT*.03));
      float I=.6+.4*gr+.15*grf-.15*c.x+(sg-.5)*.85;
      float m=fbm(p*4.6+vec3(4.2,1.,uT*.006))+.14*fbm(p*16.);float lat=1.-smoothstep(.45,.75,abs(p.y));
      float pen=smoothstep(.665,.7,m)*lat*uManchas,umb=smoothstep(.705,.73,m)*lat*uManchas;
      float fac=smoothstep(.54,.6,m)*(1.-pen)*lat*uManchas;
      vec3 col=uCol*I;col=mix(col,col*(.45+.25*uCol),pen*.85);col=mix(col,col*uCol*.34,umb*.8);col+=uCol*fac*gr*.35;
      col+=mix(uCol,vec3(1.),.55)*pow(gr*clamp(sg*1.6,0.,1.),3.)*.22;
      float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);
      col*=(.3+.7*pow(mu,.55))*mix(uCol*.65+.35,vec3(1.),pow(mu,.4));
      col+=uCol*pow(1.-mu,4.)*.8;
      gl_FragColor=vec4(col*uBrillo,1.);}`, u);
  const estrella = new THREE.Mesh(geoE, matE); escena.add(estrella);

  // corona y lenguas de fuego
  const plano = new THREE.PlaneGeometry(2, 2);
  const uK = { uCol: u.uCol, uT: u.uT, uF: { value: 1 } };
  const corona = new THREE.Mesh(plano, sh('varying vec2 p;void main(){p=position.xy*3.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*3.*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
    `varying vec2 p;uniform vec3 uCol;uniform float uT,uF;${GLSL_RUIDO}void main(){float r=length(p);vec2 d=p/max(r,1e-4);float h=r-.985;if(h<0.||r>3.)discard;
      float n=fbm(vec3(d*3.2,r*1.4-uT*.14)),m=fbm(vec3(d*9.,r*3.-uT*.35));
      float g=exp(-h*9.)*(.8+m)+exp(-h*2.6)*.42*smoothstep(.3,.8,n)+pow(max(1.-abs(fbm(vec3(d*5.+m,uT*.05))-.5)*7.,0.),2.)*exp(-h*7.)*.9;
      gl_FragColor=vec4(uCol*uCol*g*uF*smoothstep(3.,1.8,r)*smoothstep(-.005,.02,h),1.);}`, uK, { ...aditivo }));
  corona.frustumCulled = false; escena.add(corona);
  const protus = new THREE.Group(); escena.add(protus);
  const matP = sh('varying vec2 vU;varying vec3 o;uniform float uT;void main(){vU=uv;o=position;vec3 q=position*(1.+.015*sin(uT*.9+uv.x*11.));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
    `varying vec2 vU;varying vec3 o;uniform vec3 uCol;uniform float uT,uF;${GLSL_RUIDO}void main(){float n=fbm(vec3(vU.x*14.-uT*.8,vU.y*3.,o.z*30.));float a=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);gl_FragColor=vec4(uCol*uCol*smoothstep(.34,.75,n)*a*2.4*uF,1.);}`, uK, { ...aditivo });
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), a = i / 6 * TAU + R() * .6, y = R() * 1.2 - .6, s = Math.sqrt(1 - y * y), dir = V(Math.cos(a) * s, y, Math.sin(a) * s), radio = .11 + R() * .17;
    const arco = new THREE.Mesh(new THREE.TorusGeometry(radio, .012 + R() * .012, 8, 60, Math.PI), matP); arco.position.y = .985; arco.rotation.y = R() * TAU; g.add(arco); g.quaternion.setFromUnitVectors(V(0, 1, 0), dir); protus.add(g);
  }

  // ——— Corte: el interior ———
  const corte = new THREE.Group(); corte.visible = false; escena.add(corte);
  const uI = { uT: u.uT, uCol: u.uCol, uG: { value: 0 } };
  const matI = sh('varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
    varying vec2 p;uniform vec3 uCol;uniform float uT,uG;${GLSL_RUIDO}
    void main(){float r=length(p),a=atan(p.y,p.x);vec3 c;float nuc=mix(.27,.13,uG);
      // zona convectiva: rollos que suben calientes y bajan fríos
      float rad=mix(.7,.34,uG);
      if(r>rad){float k=(r-rad)/(1.-rad);float rollo=sin(a*mix(20.,11.,uG)+fbm(vec3(p*7.,uT*.2))*5.+sin(k*3.14159-uT*1.4)*1.6);
        c=uCol*vec3(1.,.72,.55)*(.55+.34*rollo+.3*fbm(vec3(p*13.-normalize(p)*uT*.18,1.)))*mix(1.05,.55,k);}
      else if(r>nuc){float onda=pow(.5+.5*sin(r*70.-uT*5.+fbm(vec3(p*9.,0.))*7.),3.);c=mix(vec3(1.35,.62,.1),uCol*vec3(.62,.34,.25),(r-nuc)/(rad-nuc))*(.65+.6*onda)+.1*fbm(vec3(p*22.,uT*.4));}
      else{float n=fbm(vec3(p*26.,uT*1.1)),ch=pow(vnoise(vec3(p*55.,uT*2.2)),7.);c=mix(vec3(3.4,2.9,2.),vec3(2.2,1.3,.45),r/nuc)*(.7+.6*n)+ch*5.;}
      if(uG>.5&&r>nuc&&r<nuc+.05)c=vec3(2.6,1.5,.4)*(.8+.4*fbm(vec3(p*30.,uT)));
      c*=1.-.7*smoothstep(.012,0.,abs(r-rad))-.6*smoothstep(.009,0.,abs(r-nuc));c+=uCol*smoothstep(.975,1.,r)*1.2;
      gl_FragColor=vec4(c,1.);}`, uI, { side: THREE.DoubleSide });
  const media = new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI);
  const cara1 = new THREE.Mesh(media, matI), cara2 = new THREE.Mesh(media, matI); cara2.rotation.y = -Math.PI / 2; corte.add(cara1, cara2);

  // ——— Gas: nebulosa, nebulosa planetaria y resto de supernova (marcha de rayos) ———
  const uG = { uRuido: { value: tex3 }, uT: u.uT, uModo: { value: 0 }, uR: { value: 4 }, uOp: { value: 0 }, uSol: { value: 0 }, uPasos: { value: 40 }, uCalor: { value: 0 } };
  const RB = 7.5;
  const gas = new THREE.Mesh(new THREE.SphereGeometry(RB, 32, 24), sh('varying vec3 vW;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', /* glsl */`
    precision highp sampler3D;varying vec3 vW;uniform sampler3D uRuido;uniform float uT,uR,uOp,uSol,uCalor;uniform int uModo,uPasos;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float n(vec3 p){return texture(uRuido,p).r;}
    void main(){vec3 o=cameraPosition,d=normalize(vW-o);float b=dot(o,d);float lim=min(${RB.toFixed(1)},uR*1.5+.4);float k=b*b-dot(o,o)+lim*lim;if(k<0.)discard;k=sqrt(k);
      float t0=max(-b-k,0.),t1=-b+k;float ks=b*b-dot(o,o)+uSol*uSol;if(uSol>0.&&ks>0.){float ts=-b-sqrt(ks);if(ts>0.)t1=min(t1,ts);}
      float dt=(t1-t0)/float(uPasos),t=t0+dt*h(gl_FragCoord.xy);vec3 acc=vec3(0.);float tr=1.;
      for(int i=0;i<64;i++){if(i>=uPasos||tr<.03)break;vec3 p=o+d*t;float r=length(p);vec3 emi=vec3(0.);float ab=0.;
        if(uModo==0){vec3 q=p*.105+vec3(uT*.0022,0.,0.);float w=n(q*2.1+.3);vec3 qq=q+(w-.5)*.16;float a=n(qq),c=n(qq*2.7+.41),e=n(qq*6.3+.7);
          float forma=smoothstep(uR,uR*.25,r+(a-.5)*uR*1.7);float dens=forma*smoothstep(.4,.82,a*.55+c*.3+e*.15);
          float polvo=forma*smoothstep(.54,.68,n(q*1.9+.57)*.6+c*.4);float filo=pow(max(1.-abs(e-.5)*5.,0.),3.);
          vec3 col=mix(vec3(1.,.16,.28),vec3(.1,.55,.95),smoothstep(.38,.64,n(q*1.4+.8)));col=mix(col,vec3(1.,.62,.22),smoothstep(.55,.75,w));
          emi=col*dens*(.55+filo*1.5)+vec3(1.,.72,.45)*dens*.9/(.35+r*r*.5);ab=polvo*1.5+dens*.12;}
        else{vec3 q=p/uR;float rq=length(q);float a=n(q*.34+.2),c=n(q*.85+.63),e=n(q*2.1+.11);
          float fil=pow(max(1.-abs(c-.5)*4.,0.),3.)+.6*pow(max(1.-abs(e-.5)*4.5,0.),4.);
          if(uModo==1){float y=abs(q.y)/max(rq,1e-3);float rr=rq*(1.-.28*y*y)+(a-.5)*.3+(c-.5)*.14;float sa=exp(-pow((rr-.72)/.1,2.)),so=exp(-pow((rr-1.)/.07,2.));
            emi=(vec3(.05,.75,.62)*sa*(.15+fil*fil*1.6)+vec3(1.,.2,.08)*so*(.12+fil*1.5))*(1.-.75*y*y)*1.25/uR;emi+=vec3(.12,.25,.9)*exp(-rq*rq*7.)*.16;ab=so*.08;}
          else{float rr=rq+(a-.5)*.62+(c-.5)*.22;float cs=exp(-pow((rr-.93)/.11,2.)),ci=exp(-pow((rr-.62)/.22,2.));
            vec3 col=mix(vec3(1.,.22,.07),vec3(.15,.85,.6),smoothstep(.42,.6,n(q*.7+.37)));col=mix(col,vec3(1.,.72,.25),smoothstep(.55,.72,e));
            emi=(col*cs*(.02+fil*fil*1.9)+vec3(.1,.28,1.)*ci*(.015+fil*fil*.6))*1.5/uR;emi+=vec3(1.5,1.1,.7)*cs*fil*uCalor/uR;ab=cs*fil*.16/uR;}}
        emi*=uOp;ab*=uOp;acc+=tr*emi*dt;tr*=exp(-ab*dt*1.6);t+=dt;}
      gl_FragColor=vec4(acc,1.-tr);}`, uG, { side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  gas.renderOrder = 2; gas.frustumCulled = false; escena.add(gas);

  // Escombros de la explosión
  const ND = 1800, pd = new Float32Array(ND * 3), dirD = new Float32Array(ND * 3), cd = new Float32Array(ND * 3), vd = new Float32Array(ND);
  for (let i = 0; i < ND; i++) { const z = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - z * z); dirD.set([s * Math.cos(a), z, s * Math.sin(a)], i * 3); vd[i] = .45 + R() ** .5 * .75; cd.set(R() < .5 ? [1, .55, .2] : R() < .6 ? [.5, .75, 1] : [1, .9, .7], i * 3); }
  const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.BufferAttribute(pd, 3)); gd.setAttribute('color', new THREE.BufferAttribute(cd, 3));
  const escombros = new THREE.Points(gd, new THREE.PointsMaterial({ size: .07, map: texturaPunto(), vertexColors: true, ...aditivo })); escombros.frustumCulled = false; escombros.renderOrder = 3; escena.add(escombros);

  // Resplandor (también es el único destello de la supernova)
  const brillo = (color, t = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, depthTest: false, ...aditivo })); s.scale.setScalar(t); s.renderOrder = 4; return s; };
  const destello = brillo(new THREE.Color(1, 1, 1)); escena.add(destello);

  // ——— Remanentes ———
  const pulsar = new THREE.Group(); pulsar.visible = false; escena.add(pulsar);
  const eje = new THREE.Group(); pulsar.add(eje);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.22, 48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 2.6, 4) })); pulsar.add(bola);
  const matH = sh('varying vec2 vU;varying vec3 n,vw;void main(){vU=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vw=q.xyz;gl_Position=projectionMatrix*q;}',
    `varying vec2 vU;varying vec3 n,vw;uniform float uT;${GLSL_RUIDO}void main(){float f=abs(dot(normalize(n),normalize(-vw)));gl_FragColor=vec4(vec3(.35,.7,1.6)*pow(f,2.2)*pow(1.-vU.y,1.4)*(.7+.6*vnoise(vec3(vU.y*22.-uT*7.,vU.x*9.,0.))),1.);}`, { uT: u.uT }, { side: THREE.DoubleSide, ...aditivo });
  const haz = new THREE.CylinderGeometry(.55, .05, 4.5, 48, 20, true).translate(0, 2.45, 0);
  const h1 = new THREE.Mesh(haz, matH), h2 = new THREE.Mesh(haz, matH); h2.rotation.z = Math.PI; eje.add(h1, h2);
  const campo = new THREE.LineBasicMaterial({ color: 0x4f8fff, opacity: .5, ...aditivo });
  for (const L of [.65, 1.15, 1.8]) for (let k = 0; k < 8; k++) { const f = k / 8 * TAU, pts = []; for (let i = 0; i <= 50; i++) { const th = .35 + i / 50 * (Math.PI - .7), r = L * Math.sin(th) ** 2; pts.push(V(Math.sin(th) * Math.cos(f) * r, Math.cos(th) * r, Math.sin(th) * Math.sin(f) * r)); } eje.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), campo)); }
  eje.rotation.z = .6;
  const lente = crearLente(THREE, { rs: .23, brillo: .75 }); lente.visible = false; escena.add(lente);

  // Lugares lejanos: la cuna (nebulosa) y el futuro (remanente)
  const lejano = (pos, a, b, anillo) => { const m = new THREE.Mesh(plano, sh('varying vec2 p;void main(){p=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
    `varying vec2 p;uniform vec3 a,b;uniform float anillo;${GLSL_RUIDO}void main(){float n=fbm(vec3(p*3.,anillo)),m=fbm(vec3(p*6.+n*2.,4.));float r=length(p)+(n-.5)*.8;float d=anillo>.5?exp(-pow((r-.55)/.13,2.))*(.3+pow(max(1.-abs(m-.5)*4.,0.),3.)*2.):smoothstep(.85,.1,r)*smoothstep(.35,.75,m)*1.3;gl_FragColor=vec4(mix(a,b,smoothstep(.4,.65,m))*d*.34*smoothstep(1.,.5,length(p)),1.);}`,
    { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, anillo: { value: anillo } }, { ...aditivo }));
    m.position.set(...pos); m.scale.setScalar(2.2); m.frustumCulled = false; escena.add(m); return m; };
  const cuna = lejano([-9.5, 3.2, -8], 0xd0285a, 0x2a7fe0, 0), futuro = lejano([9.5, -3, -8], 0xff6a20, 0x2ad0b0, 1);

  // Círculo de referencia: tamaño dibujado del Sol
  const refSol = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 97 }, (_, i) => V(Math.cos(i / 96 * TAU) * radioVis(1), Math.sin(i / 96 * TAU) * radioVis(1), 0))), new THREE.LineDashedMaterial({ color: 0xbfd4ff, dashSize: .12, gapSize: .1, transparent: true, opacity: .6, depthTest: false }));
  refSol.computeLineDistances(); refSol.renderOrder = 5; escena.add(refSol);
  const cartel = (w, h, pw, ph) => { const t = lienzo(pw, ph, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); m.renderOrder = 6; let ult; m.userData.poner = (txt, color = '#dfe9ff') => { if (txt === ult) return; ult = txt; const g = t.userData.g; g.clearRect(0, 0, pw, ph); g.font = `700 ${Math.round(ph * .52)}px Figtree,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 12; g.fillStyle = color; g.fillText(txt, pw / 2, ph / 2, pw - 16); t.needsUpdate = true; }; return m; };
  const titulo = cartel(6, .55, 1000, 92); escena.add(titulo);

  // ——— Estado ———
  let sn = -1, pn = -1, sim = 0, ultimoDestello = -99, cortar = false, avisado = false, claveHR = '';
  const DUR_SN = 6.5;
  const etapa = () => sn >= 0 ? 'supernova' : E.etapa(val.masa, val.tiempo);
  const radioOnda = s => .25 + 4.3 * (1 - Math.exp(-Math.max(0, s - 1.6) / 2));
  function props() {
    const p = E.propiedades(val.masa, val.tiempo); if (sn < 0) return p;
    return { ...p, etapa: 'supernova', T: 12000, L: 1e9, R: E.radioMS(val.masa) * (1 + Math.max(0, sn - 1.6) * 400), color: 'blanco azulado' };
  }
  const esFinal = e => e === 'enana blanca' || e === 'estrella de neutrones' || e === 'agujero negro';
  function estallar() {
    if (sim - ultimoDestello < 4) return; ultimoDestello = sim; sn = 0; audio.efecto('burbuja');
  }

  // ——— Diagrama de Hertzsprung–Russell ———
  function hr(g, w, h, grande) {
    const k = w / 1200 * (grande ? 1 : 2.6), iz = grande ? 100 : 26, ab = grande ? 90 : 16, ar = grande ? 80 : 6, de = grande ? 30 : 6;
    const X = T => iz + (Math.log10(50000) - Math.log10(lim(T || 50000, 2000, 50000))) / Math.log10(25) * (w - iz - de);
    const Y = L => h - ab - lim((Math.log10(Math.max(L, 1e-5)) + 4.5) / 11.5, 0, 1) * (h - ab - ar);
    if (grande) { g.fillStyle = 'rgba(8,13,32,.94)'; g.beginPath(); g.roundRect(0, 0, w, h, 28); g.fill(); g.strokeStyle = 'rgba(130,170,255,.4)'; g.lineWidth = 3; g.stroke(); }
    const F = (px, peso = 600) => `${peso} ${Math.max(9, Math.round(px * k))}px Figtree,sans-serif`;
    const franja = g.createLinearGradient(iz, 0, w - de, 0); for (const T of [50000, 20000, 9500, 7200, 5800, 4500, 3400, 2000]) franja.addColorStop(lim((X(T) - iz) / (w - iz - de), 0, 1), css(tono(T)));
    g.fillStyle = franja; g.fillRect(iz, h - ab + 2, w - iz - de, grande ? 14 : 3);
    g.strokeStyle = 'rgba(160,190,255,.16)'; g.lineWidth = 1; g.fillStyle = 'rgba(205,220,255,.85)'; g.font = F(24, 500);
    g.textAlign = 'center'; for (const T of [30000, 10000, 5800, 3000]) { g.beginPath(); g.moveTo(X(T), ar); g.lineTo(X(T), h - ab); g.stroke(); g.fillText(grande ? `${fmt(T, 0)} K` : `${T / 1000}k`, X(T), h - (grande ? 44 : 3)); }
    g.textAlign = 'right'; for (const [L, t] of [[1e-4, '0.0001'], [.01, '0.01'], [1, '1'], [100, '100'], [1e4, '10⁴'], [1e6, '10⁶']]) { g.beginPath(); g.moveTo(iz, Y(L)); g.lineTo(w - de, Y(L)); g.stroke(); g.fillText(t, iz - 5, Y(L) + 4); }
    // secuencia principal
    g.lineCap = 'round'; for (let m = .1; m < 40; m *= 1.09) { const a = E.propiedades(m, .5), b = E.propiedades(Math.min(40, m * 1.09), .5); g.strokeStyle = css(tono(a.T)); g.lineWidth = (grande ? 34 : 8); g.globalAlpha = .38; g.beginPath(); g.moveTo(X(a.T), Y(a.L)); g.lineTo(X(b.T), Y(b.L)); g.stroke(); g.globalAlpha = 1; g.lineWidth = grande ? 5 : 1.5; g.stroke(); }
    const nube = (T, L, rx, ry, c, txt) => { g.fillStyle = c; g.globalAlpha = .34; g.beginPath(); g.ellipse(X(T), Y(L), rx * (w - iz - de), ry * (h - ab - ar), 0, 0, TAU); g.fill(); g.globalAlpha = 1; if (grande) { g.fillStyle = '#dbe6ff'; g.textAlign = 'center'; g.font = F(26); g.fillText(txt, X(T), Y(L) - ry * (h - ab - ar) - 8); } };
    nube(3700, 500, .1, .09, '#ff8a4a', 'Gigantes'); nube(4600, 3e5, .22, .06, '#ffb070', 'Supergigantes'); nube(16000, .012, .17, .06, '#9fc4ff', 'Enanas blancas');
    // camino de esta estrella
    g.setLineDash(grande ? [12, 10] : [4, 3]); g.strokeStyle = '#fff'; g.lineWidth = grande ? 4 : 1.5; g.beginPath(); for (let t = E.T_SECUENCIA; t < E.T_FINAL; t += .01) { const p = E.propiedades(val.masa, t); g.lineTo(X(p.T), Y(p.L)); } g.stroke(); g.setLineDash([]);
    const sol = E.propiedades(1, .5); g.strokeStyle = '#ffe27a'; g.lineWidth = grande ? 4 : 1.5; g.beginPath(); g.arc(X(sol.T), Y(sol.L), grande ? 11 : 3.5, 0, TAU); g.stroke();
    if (grande) { g.fillStyle = '#ffe27a'; g.textAlign = 'left'; g.font = F(24); g.fillText('Sol', X(sol.T) - 58, Y(sol.L) + 40); }
    const p = props(), px = X(p.etapa === 'agujero negro' ? 2000 : p.T), py = Y(p.L);
    if (p.etapa !== 'nebulosa' && p.etapa !== 'agujero negro') {
      const halo = g.createRadialGradient(px, py, 0, px, py, grande ? 46 : 13); halo.addColorStop(0, '#fff'); halo.addColorStop(.3, css(tono(p.T))); halo.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = halo; g.beginPath(); g.arc(px, py, grande ? 46 : 13, 0, TAU); g.fill();
    }
    if (grande) {
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = F(40, 800); g.fillText(`Diagrama H-R · tu estrella: ${fmt(val.masa, 1)} soles, ${etapa()}`, w / 2, 52, w - 40);
      g.font = F(24); g.fillStyle = '#aebfe8'; g.fillText('← más caliente          Temperatura          más fría →', w / 2, h - 10); g.save(); g.translate(28, h / 2); g.rotate(-Math.PI / 2); g.fillText('Luminosidad (soles)', 0, 0); g.restore();
      if (p.etapa === 'nebulosa' || p.etapa === 'agujero negro') { g.fillStyle = '#ffd7a0'; g.font = F(28); g.fillText(p.etapa === 'nebulosa' ? 'Todavía no es una estrella: no aparece en el diagrama' : 'Un agujero negro no brilla: sale del diagrama', w / 2 + 60, h - ab - 24); }
    }
  }
  const texHR = lienzo(1200, 900, () => { });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 7.2), new THREE.MeshBasicMaterial({ map: texHR, transparent: true, depthWrite: false, depthTest: false, color: new THREE.Color(.9, .9, .9) })); panel.position.set(HRX, 0, 0); panel.renderOrder = 6; escena.add(panel);
  function redibujar() { const clave = `${val.masa}|${val.tiempo}|${etapa()}`; if (clave === claveHR) return; claveHR = clave; const g = texHR.userData.g; g.clearRect(0, 0, 1200, 900); g.save(); hr(g, 1200, 900, true); g.restore(); texHR.needsUpdate = true; }

  const camaras = {
    inicio: { pos: [0, .9, 11.8], mira: [0, 0, 0], fov: 42 },
    estrella: { pos: [1.5, .8, 7.4], mira: [0, 0, 0], fov: 42 },
    nucleo: { pos: [4.6, 2.6, 5.6], mira: [0, 0, 0], fov: 42 },
    diagrama: { pos: [HRX, 0, 11.2], mira: [HRX, 0, 0], fov: 42 },
    final: { pos: [-4, 2.4, 13.5], mira: [0, 0, 0], fov: 44 }
  };
  const esf = new THREE.Sphere(V(), 1), pt = V();
  let rv = radioVis(1), rvObj = rv, corteOk = false;
  function cual(ray) {
    if (ray.intersectObject(panel).length) return;
    const e = etapa();
    if (ray.ray.intersectSphere(esf.set(V(), Math.max(.5, rv)), pt) && !esFinal(e) && e !== 'nebulosa') return corteOk ? 'nucleo' : 'superficie';
    if (ray.ray.intersectSphere(esf.set(cuna.position, 2), pt)) return 'nebulosa';
    if (ray.ray.intersectSphere(esf.set(futuro.position, 2), pt)) return 'remanente';
    if (e === 'nebulosa' && ray.ray.intersectSphere(esf.set(V(), 3), pt)) return 'nebulosa';
    if (esFinal(e) && ray.ray.intersectSphere(esf.set(V(), 3), pt)) return 'remanente';
  }

  redibujar();
  return {
    ambiente: 'espacio', valores: val, camaras,
    puntos: [
      { id: 'nucleo', n: 'Núcleo', p: () => corteOk ? [.05 * rv, .05 * rv, .05 * rv] : [rv * .35, -rv * .35, rv * .85], cam: 'nucleo' },
      { id: 'superficie', n: 'Superficie', p: () => [-rv * .62, rv * .62, rv * .42], cam: 'estrella' },
      { id: 'nebulosa', n: 'Nebulosa', p: () => etapa() === 'nebulosa' ? [-2.6, 1.7, .5] : [-9.5, 3.2, -8], cam: 'inicio' },
      { id: 'remanente', n: 'Remanente', p: () => esFinal(etapa()) ? [2.2, -1.8, .6] : [9.5, -3, -8], cam: 'final' }
    ],
    get controles() {
      return [{ id: 'masa', t: 'r', n: 'Masa de la estrella', min: .1, max: 40, paso: .1, u: 'soles' }, { id: 'tiempo', t: 'r', n: 'Momento de su vida', min: 0, max: 1, paso: .01, pct: true }, { id: 'explotar', t: 'b', n: E.explota(val.masa) ? '¡Explotar!' : 'Ver su final', pri: 1 }];
    },
    poner(k, v) {
      if (k === 'reiniciar') { val.masa = 1; val.tiempo = .45; sn = pn = -1; redibujar(); return true; } // lo usan las lecciones
      if (k === 'explotar') {
        if (sn >= 0) return;
        if (val.tiempo >= E.T_FINAL) { audio.efecto('error'); avisar('Esta estrella ya terminó su vida. Regresa el «Momento de su vida» para verla otra vez.', 5); return; }
        val.tiempo = 1; pn = -1;
        if (E.explota(val.masa)) { estallar(); avisar(`Se acabó el combustible del núcleo: colapsa y explota. Dejará ${val.masa < E.M_AGUJERO ? 'una estrella de neutrones' : 'un agujero negro'}.`, 6); }
        else { pn = 0; audio.efecto('enlace'); avisar('Con menos de 8 soles no hay supernova: expulsa sus capas suavemente y queda una enana blanca.', 7); }
        redibujar(); return true;
      }
      if (k === 'masa') {
        const antes = E.explota(val.masa), x = lim(Math.round(+v * 10) / 10, .1, 40); if (x === val.masa) return; val.masa = x; sn = pn = -1; audio.efecto('clic'); redibujar();
        if (x < E.M_ENANA_ROJA && val.tiempo >= E.T_GIGANTE) avisar('Una enana roja tan pequeña no se vuelve gigante, y vive más que la edad actual del universo.', 6);
        return antes !== E.explota(x) || undefined;
      }
      if (k === 'tiempo') {
        const x = lim(Math.round(+v * 100) / 100, 0, 1); if (x === val.tiempo) return; const antes = val.tiempo; val.tiempo = x; sn = pn = -1; audio.efecto('clic');
        if (antes < E.T_FINAL && x >= E.T_FINAL) { if (E.explota(val.masa)) estallar(); else if (antes >= E.T_SECUENCIA) pn = 0; }
        redibujar();
      }
    },
    estado() { const p = props(); return { ...val, etapa: etapa(), T: p.T, L: p.L, R: p.R, vida: p.vida, color: p.color }; },
    lecturas() {
      const p = props(), e = etapa();
      return [['Etapa', e], ['Temperatura', p.T > 0 ? `${fmt(p.T, 0)} K · ${p.color}` : 'no emite luz propia'], ['Luminosidad', `${luz10(p.L)} × Sol`], ['Radio', p.R < .001 ? `${fmt(p.R * E.R_SOL_KM, 0)} km` : `${cifra(p.R)} × Sol`], ['Vida en secuencia principal', `${cifra(p.vida)} de años`], ...(esFinal(e) ? [['Masa que queda', `${fmt(E.masaRemanente(val.masa), 1)} soles`]] : [])];
    },
    grafica: { titulo: 'Diagrama H-R: temperatura y luminosidad', leyenda: [['secuencia principal', '#ffd27a'], ['camino de tu estrella', '#ffffff'], ['Sol', '#ffe27a']], dibujar: (g, w, h) => hr(g, w, h, false) },
    alIr(c) { cortar = c === 'nucleo'; },
    sobre: ray => !!cual(ray),
    tocar: cual,
    foco: () => esc.orb.d,
    tick(dt, t) {
      if (!avisado) { avisado = true; avisar('Modelo escolar: los tamaños van comprimidos (el círculo punteado es el Sol), los colores intensificados y las etapas no duran en proporción.', 8); }
      sim += dt; const m = val.masa, e0 = etapa();
      if (sn >= 0) { const antes = sn; sn += dt; if (antes < 1.6 && sn >= 1.6) audio.efecto('explosion'); if (sn >= DUR_SN) sn = -1; }
      if (pn >= 0) { pn += dt; if (pn > 6) pn = -1; }
      const e = etapa(), p = E.propiedades(m, val.tiempo), k = 1 - Math.exp(-dt * 5);
      if (e !== e0) { redibujar(); refrescar(); }
      const colapso = sn >= 0 && sn < 1.6 ? sn / 1.6 : 0;
      let ver = !esFinal(e) && e !== 'supernova', T = p.T, glow = 1;
      if (e === 'nebulosa') { const s = lim(val.tiempo / E.T_SECUENCIA, 0, 1); rvObj = .06 + radioVis(E.radioMS(m)) * s ** 2.2; T = mez(2500, p.T, s * s); ver = s > .15; glow = s; }
      else if (e === 'supernova') { ver = sn < 1.6; rvObj = radioVis(E.propiedades(m, .96).R) * (1 - .88 * colapso * colapso); T = mez(3500, 30000, colapso); }
      else if (e === 'enana blanca') { ver = true; rvObj = .3; T = 22000; glow = .7; }
      else if (ver) rvObj = radioVis(p.R);
      rv = e === 'supernova' ? rvObj : rv + (rvObj - rv) * k;
      const col = tono(T || 5000); u.uCol.value.setRGB(...col); u.uT.value = t;
      u.uGran.value = e === 'gigante' ? 5.5 : mez(15, 8, lim((rv - 1) / 1.6, 0, 1)); u.uManchas.value = T < 7500 && e !== 'enana blanca' ? 1 : 0;
      u.uBrillo.value = (T > 9000 ? .85 : T < 4000 ? 1.25 : .98) + colapso * 2.5 + (e === 'enana blanca' ? .9 : 0);
      corteOk = cortar && ver && e !== 'enana blanca' && e !== 'nebulosa' && e !== 'supernova';
      u.uCorte.value = corteOk ? 1 : 0; corte.visible = corteOk; corte.scale.setScalar(rv); uI.uG.value = e === 'gigante' ? 1 : 0;
      estrella.visible = corona.visible = ver; estrella.scale.setScalar(rv); corona.scale.setScalar(rv); protus.visible = ver && !corteOk && e !== 'enana blanca' && e !== 'nebulosa' && T < 9000; protus.scale.setScalar(rv); protus.rotation.y = t * .035;
      uK.uF.value = (corteOk ? .35 : .8) * glow;
      // resplandor y destello único
      const f = sn >= 1.6 ? (1 - Math.exp(-(sn - 1.6) * 7)) * Math.exp(-(sn - 1.6) / 1.15) : 0, suaveza = esc.quieto ? .35 : 1;
      esc.fin.uniforms.uExp.value = 1 + f * .22 * suaveza;
      destello.material.color.setRGB(...col).multiplyScalar(ver ? .1 * glow : 0); destello.scale.setScalar(rv * 5.2);
      if (f > .003) { destello.material.color.setRGB(1, .93, .84).multiplyScalar(f * 1.25 * suaveza); destello.scale.setScalar(3 + radioOnda(sn) * 1.7); }
      if (e === 'estrella de neutrones') { destello.material.color.setRGB(.25, .5, 1); destello.scale.setScalar(1.8); }
      refSol.visible = ver && !corteOk && e !== 'nebulosa' && e !== 'enana blanca' && Math.abs(rv - radioVis(1)) > .16; refSol.quaternion.copy(camara.quaternion);
      // gas
      let modo = -1, rad = 4, op = 0, calor = 0;
      if (e === 'nebulosa') { const s = val.tiempo / E.T_SECUENCIA; modo = 0; rad = mez(5.4, 2.6, s); op = 1 - s * s * .75; }
      else if (e === 'supernova') { if (sn > 1.6) { modo = 2; rad = radioOnda(sn); op = suave(1.6, 2.1, sn); calor = Math.exp(-(sn - 1.6) / 1.1); } }
      else if (e === 'enana blanca') { modo = 1; const s = pn >= 0 ? suave(0, 6, pn) : 1; rad = mez(.6, 3.1, s); op = .85 * suave(0, .25, s); }
      else if (esFinal(e)) { modo = 2; rad = 4.25; op = e === 'agujero negro' ? .4 : .8; }
      gas.visible = modo >= 0 && op > .01; if (gas.visible) { uG.uModo.value = modo; uG.uR.value = rad; uG.uOp.value = op; uG.uCalor.value = calor; uG.uSol.value = ver ? rv : 0; uG.uPasos.value = Math.round(lim(46 * esc.escala, 22, 46)); }
      escombros.visible = e === 'supernova' && sn > 1.6;
      if (escombros.visible) { const r = radioOnda(sn) * 1.12; for (let i = 0; i < ND; i++) { const q = r * vd[i]; pd[i * 3] = dirD[i * 3] * q; pd[i * 3 + 1] = dirD[i * 3 + 1] * q; pd[i * 3 + 2] = dirD[i * 3 + 2] * q; } gd.attributes.position.needsUpdate = true; escombros.material.opacity = lim((DUR_SN - sn) / 3, 0, 1); }
      pulsar.visible = e === 'estrella de neutrones'; if (pulsar.visible) eje.rotation.y = t * (esc.quieto ? .4 : 1.6);
      lente.visible = e === 'agujero negro'; cielo.visible = !lente.visible; if (lente.visible) lente.userData.actualizar(camara, t, esc.escala);
      cuna.visible = e !== 'nebulosa'; futuro.visible = !esFinal(e) && e !== 'supernova';
      const nombre = { 'nebulosa': 'Nebulosa: la cuna', 'secuencia principal': 'Secuencia principal: fusiona hidrógeno', 'gigante': m >= E.M_SUPERNOVA ? 'Supergigante' : 'Gigante roja', 'supernova': 'Supernova', 'enana blanca': 'Enana blanca y nebulosa planetaria', 'estrella de neutrones': 'Estrella de neutrones (púlsar)', 'agujero negro': 'Agujero negro' }[e];
      titulo.userData.poner(!corteOk ? nombre : e === 'gigante' ? 'Núcleo de helio · capa de hidrógeno · convección' : 'Núcleo · zona radiativa · zona convectiva', '#e6eeff');
      if (corteOk) titulo.position.set(0, -.87 * Math.tan(camara.fov * Math.PI / 360) * camara.position.length(), 0).applyQuaternion(camara.quaternion); else titulo.position.set(0, -3.35, 1); titulo.scale.setScalar((corteOk ? .82 : 1) * Math.min(1, camara.aspect * .95)); titulo.quaternion.copy(camara.quaternion); titulo.visible = camara.position.x < HRX * .7 && (corteOk || camara.position.length() > 9);
      redibujar(); panel.visible = camara.position.x > HRX * .35;
    },
    destruir() { tex3.dispose(); esc.fin.uniforms.uExp.value = 1; }
  };
}
