// Sistema solar: órbitas de Kepler, estaciones (luz en Panamá) y fases de la Luna.
import { azar, lim, mez, suave, fmt, lienzo, instancias, colorear, matriz, flecha, GLSL_RUIDO, trazarTierra } from '../motor/util.js';
import { kepler, periodo, horasLuz } from '../modelos/fisica.js';

export async function precargar(base) { const r = await fetch(base + 'tierra-110m.json'); if (!r.ok) throw new Error('tierra-110m ' + r.status); return r.json(); }

const PI = Math.PI, RAD = PI / 180, LAT = 9, LON = -80, LUNA_SIN = 29.530589;
// id, nombre, a (ua), e, longitud del perihelio, longitud media J2000, radio dibujado, radio real (Tierra = 1), inclinación del eje
const PLANETAS = [
  ['mercurio', 'Mercurio', .3871, .2056, 77.46, 252.25, .23, .383, 0],
  ['venus', 'Venus', .7233, .0068, 131.6, 181.98, .36, .949, 3],
  ['tierra', 'Tierra', 1, .0167, 102.94, 100.46, .39, 1, 23.44],
  ['marte', 'Marte', 1.5237, .0934, 336.06, 355.45, .3, .532, 25],
  ['jupiter', 'Júpiter', 5.2028, .0484, 14.73, 34.4, 1.05, 11.21, 3],
  ['saturno', 'Saturno', 9.537, .0539, 92.6, 49.94, .88, 9.45, 27],
  ['urano', 'Urano', 19.19, .0473, 170.95, 313.23, .6, 4.01, 98],
  ['neptuno', 'Neptuno', 30.07, .0086, 44.96, 304.88, .58, 3.88, 28]
];
const radioOrbita = a => 1.3 + 3.9 * Math.pow(a, .45);
const MESES = [['ene', 31], ['feb', 28], ['mar', 31], ['abr', 30], ['may', 31], ['jun', 30], ['jul', 31], ['ago', 31], ['sep', 30], ['oct', 31], ['nov', 30], ['dic', 31]];
const fecha = d => { let n = Math.floor(d); for (const [m, l] of MESES) { if (n <= l) return `${n} de ${m}`; n -= l; } return '31 de dic'; };
const nombreFase = f => f < .033 || f > .967 ? 'Luna nueva' : f < .217 ? 'Luna creciente' : f < .283 ? 'Cuarto creciente' : f < .467 ? 'Gibosa creciente' : f < .533 ? 'Luna llena' : f < .717 ? 'Gibosa menguante' : f < .783 ? 'Cuarto menguante' : 'Luna menguante';
/** Fracción del ciclo lunar (0 = nueva) para los días transcurridos desde el 1 de enero de 2027. */
const cicloLunar = d => ((((d + 9861.5 - 5.26) / LUNA_SIN) % 1) + 1) % 1;

/** Mapa equirrectangular: R = tierra firme, G = plataforma (mar somero), B = desiertos. */
function mapaTierra(topo) {
  const W = 2048, H = 1024, px = lon => (lon + 180) / 360 * W, py = lat => (90 - lat) / 180 * H;
  const tierra = document.createElement('canvas'); tierra.width = W; tierra.height = H; const t = tierra.getContext('2d'); t.fillStyle = '#fff'; trazarTierra(t, topo, W, H);
  const canal = (dibujar) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); dibujar(g); return g.getImageData(0, 0, W, H).data; };
  const R = canal(g => g.drawImage(tierra, 0, 0)), G = canal(g => { g.filter = 'blur(9px)'; g.drawImage(tierra, 0, 0); });
  const B = canal(g => { g.filter = 'blur(22px)'; g.fillStyle = '#fff'; for (const [lon, lat, rx, ry] of [[10, 23, 24, 9], [-5, 21, 12, 8], [47, 22, 11, 9], [60, 33, 12, 6], [88, 42, 20, 6], [133, -25, 17, 9], [-69, -23, 3, 9], [-68, -44, 5, 8], [20, -23, 7, 7], [-110, 32, 8, 7], [70, 27, 5, 4], [65, 45, 14, 5], [45, 8, 6, 5]]) { g.beginPath(); g.ellipse(px(lon), py(lat), rx / 360 * W, ry / 180 * H, 0, 0, 7); g.fill(); } });
  const tex = lienzo(W, H, g => { const im = g.createImageData(W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = R[i]; d[i + 1] = G[i]; d[i + 2] = B[i]; d[i + 3] = 255; } g.putImageData(im, 0, 0); }, { color: false });
  tex.userData.esTierra = (lat, lon) => R[(Math.floor(py(lat)) * W + Math.floor(px(lon))) * 4] > 127;
  return tex;
}

export function crear({ THREE, escena, camara, esc, audio, datos, avisar, refrescar }) {
  const R = azar(5), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x030612); esc.bloom.strength = .55; esc.bloom.radius = .65; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .45; esc.fin.uniforms.uSat.value = 1.1; esc.lims = { phMax: 2.5 };
  const reloj = { value: 0 }, mapa = mapaTierra(datos);
  if (!mapa.userData.esTierra(LAT, LON)) console.warn('El mapa no marca tierra en Panamá');

  const VS = 'varying vec3 vO,vN,vW;varying vec2 vU;void main(){vO=position;vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const sh = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec3 vO,vN,vW;varying vec2 vU;\n${GLSL_RUIDO}\n${fs}`, uniforms, ...extra });

  // ——— Cielo: estrellas y Vía Láctea ———
  const cieloM = new THREE.Mesh(new THREE.SphereGeometry(220, 48, 32), sh(`
    vec3 estrellas(vec3 d,float n,float u,float s){vec3 g=d*n,i=floor(g),f=fract(g);float r=h31(i);if(r<u)return vec3(0.);vec3 c=vec3(h31(i+7.),h31(i+19.),h31(i+31.))*.5+.25;float l=smoothstep(s,0.,length(f-c));
      return mix(vec3(1.,.82,.62),vec3(.7,.82,1.),h31(i+3.))*l*pow((r-u)/(1.-u),3.)*5.;}
    void main(){vec3 d=normalize(vO);vec3 e=normalize(vec3(.35,.85,.4));float b=dot(d,e);float banda=exp(-b*b*14.);float n=fbm(d*4.5),m=fbm(d*11.+3.),o=fbm(d*7.+9.);
      vec3 c=mix(vec3(.004,.007,.018),vec3(.012,.009,.026),fbm(d*1.6));c+=banda*(vec3(.05,.052,.085)*smoothstep(.3,.8,n)+vec3(.09,.062,.05)*smoothstep(.55,.82,m)*banda);c*=1.-.75*banda*banda*smoothstep(.48,.68,o);
      c+=estrellas(d,70.,.93,.22)+estrellas(d,150.,.965-banda*.05,.3)*.5+estrellas(d,290.,.95-banda*.12,.38)*.22;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false }));
  cieloM.renderOrder = -10; cieloM.frustumCulled = false; escena.add(cieloM);

  // ——— Tierra con continentes reales ———
  const matTierra = (sol, brillo = 1) => sh(`
    uniform sampler2D mapa;uniform vec3 sol;uniform float k;
    void main(){vec3 n=normalize(vN),l=normalize(sol-vW),v=normalize(cameraPosition-vW),p=normalize(vO);vec3 m=texture2D(mapa,vU).rgb;
      float lat=abs(p.y),r=fbm(p*9.),r2=fbm(p*31.+4.),tf=smoothstep(.4,.6,m.r+(r2-.5)*.22);
      vec3 verde=mix(vec3(.018,.085,.02),vec3(.07,.17,.035),smoothstep(.35,.65,r2));verde=mix(verde,vec3(.09,.12,.05),smoothstep(.55,.8,lat));
      vec3 arena=mix(vec3(.45,.27,.1),vec3(.62,.44,.2),r2);vec3 suelo=mix(verde,arena,smoothstep(.22,.62,m.b+(r-.5)*.5));
      suelo=mix(suelo,vec3(.16,.11,.07),smoothstep(.56,.72,fbm(p*17.+11.))*.7);suelo*=.75+.5*r;
      float hielo=smoothstep(.9,.93,lat+(r-.5)*.12);hielo=max(hielo,step(p.y,-.905)*tf);float groen=step(.86,p.y)*tf;
      suelo=mix(suelo,vec3(.72,.76,.82),max(hielo,groen*.9));
      vec3 mar=mix(vec3(.004,.022,.085),vec3(.008,.085,.17),smoothstep(.05,.5,m.g));mar*=.85+.3*r;mar=mix(mar,vec3(.6,.68,.76),smoothstep(.93,.96,lat+(r2-.5)*.1));
      vec3 c=mix(mar,suelo,tf);float nl=dot(n,l),dia=smoothstep(-.09,.22,nl);
      vec3 luz=c*(max(nl,0.)*2.3+.1*dia)*vec3(1.05,1.,.93);
      vec3 h=normalize(l+v);luz+=(1.-tf)*pow(max(dot(n,h),0.),90.)*vec3(1.6,1.25,.8)*dia;
      float ciud=smoothstep(.72,.86,vnoise(p*150.))*smoothstep(.45,.65,fbm(p*14.+2.))*tf*(1.-hielo)*(1.-smoothstep(.3,.6,m.b));
      luz+=c*vec3(.05,.08,.16)*(1.-dia)+vec3(1.6,.95,.35)*ciud*(1.-dia)*1.4;
      luz+=vec3(.5,.16,.04)*exp(-pow((nl-.02)*11.,2.))*.12;
      float borde=pow(1.-max(dot(n,v),0.),2.6);luz+=vec3(.12,.34,.9)*borde*(.08+dia*1.1);gl_FragColor=vec4(luz*k,1.);}`, { mapa: { value: mapa }, sol: { value: sol }, k: { value: brillo } });
  const matNubes = sol => sh(`
    uniform vec3 sol;uniform float t;
    void main(){vec3 p=normalize(vO),n=normalize(vN),l=normalize(sol-vW);vec3 q=p*3.4;q+=.55*vec3(fbm(p*5.+t*.01),fbm(p*5.+7.),fbm(p*5.+13.));
      float c=smoothstep(.5,.78,fbm(q*vec3(1.,1.9,1.)))*.75+smoothstep(.55,.8,fbm(q*3.1))*.35;c=clamp(c,0.,.9);float nl=dot(n,l);
      gl_FragColor=vec4(vec3(1.)*(max(nl,0.)*1.7+.015),c*(.25+.6*smoothstep(-.1,.3,nl)));}`, { sol: { value: sol }, t: reloj }, { transparent: true, depthWrite: false });
  const matAire = (sol, color) => sh(`
    uniform vec3 sol,col;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),l=normalize(sol-vW);float a=max(-dot(n,v),0.);
      float halo=pow(smoothstep(0.,.5,a),2.2);gl_FragColor=vec4(col*halo*smoothstep(-.45,.5,dot(n,l))*1.5,1.);}`, { sol: { value: sol }, col: { value: new THREE.Color(color) } }, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const esferaG = new THREE.SphereGeometry(1, 128, 96), esferaM = new THREE.SphereGeometry(1, 64, 48);
  const globo = (sol, g = esferaG, nubes = true) => { const o = new THREE.Group(), suelo = new THREE.Mesh(g, matTierra(sol)); o.add(suelo); if (nubes) { const n = new THREE.Mesh(g, matNubes(sol)); n.scale.setScalar(1.012); o.add(n); o.userData.nubes = n; } const a = new THREE.Mesh(g, matAire(sol, 0x3d8dff)); a.scale.setScalar(1.075); o.add(a); o.userData.suelo = suelo; return o; };
  const enGlobo = (lat, lon, r = 1) => V(Math.cos(lat * RAD) * Math.cos(lon * RAD) * r, Math.sin(lat * RAD) * r, -Math.cos(lat * RAD) * Math.sin(lon * RAD) * r);

  // ——— Sol ———
  const SOL_ORIGEN = V(), sistema = new THREE.Group(), vTierra = new THREE.Group(), vLuna = new THREE.Group(); escena.add(sistema, vTierra, vLuna);
  const solK = { value: 1 }, sol = new THREE.Mesh(esferaG, sh(`
    uniform float t,k;void main(){vec3 p=normalize(vO),n=normalize(vN),v=normalize(cameraPosition-vW);vec3 w=vec3(fbm(p*6.+t*.05),fbm(p*6.+5.-t*.04),fbm(p*6.+9.));
      float g=fbm(p*19.+w*2.5+t*.07),fino=vnoise(p*70.+w*4.+t*.3),mancha=smoothstep(.66,.74,fbm(p*3.+vec3(t*.008,2.,0.)));
      float mu=max(dot(n,v),0.);float f=smoothstep(.25,.75,g)+.35*(fino-.5);
      vec3 c=mix(vec3(1.5,.28,.02),vec3(3.6,1.9,.45),f);c+=vec3(2.5,1.6,.6)*smoothstep(.62,.8,g);c=mix(c,vec3(.35,.06,.01),mancha*.85);
      c*=.42+.68*pow(mu,.55);c+=vec3(2.2,.55,.05)*pow(1.-mu,3.);gl_FragColor=vec4(c*k,1.);}`, { t: reloj, k: solK }));
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sh(`
    uniform float t,k;void main(){vec2 q=vU*2.-1.;float r=length(q)*3.2,a=atan(q.y,q.x);vec3 d=vec3(cos(a),sin(a),0.);
      float ray=fbm(d*5.+vec3(0.,0.,r*.9-t*.12)),ll=fbm(d*14.+vec3(0.,0.,r*2.-t*.3));float x=max(r-.97,0.);
      float g=exp(-x*3.2)*.75+exp(-x*13.)*.9+exp(-x*1.5)*smoothstep(.45,.8,ray)*.55*(.6+ll);g*=smoothstep(3.2,1.9,r)*smoothstep(.9,1.,r);
      gl_FragColor=vec4(mix(vec3(1.,.28,.05),vec3(1.,.72,.3),exp(-x*4.))*g*k,1.);}`, { t: reloj, k: solK }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sistema.add(sol, corona);
  const luzSol = new THREE.PointLight(0xfff0dd, 3, 0, 0); sistema.add(luzSol);

  // ——— Planetas ———
  const solPl = { value: V() };
  const matPlaneta = (tipo, anillo) => sh(`
    uniform vec3 sol,centro,eje;uniform float tipo,t,radio,conAnillo;
    float crater(vec3 p,float n){vec3 g=p*n,i=floor(g),f=fract(g);float r=h31(i);if(r<.55)return 0.;float d=length(f-.5)/(.18+.3*fract(r*7.3));return d<1.2?(smoothstep(.7,1.,d)*smoothstep(1.2,1.,d)*.7-(1.-smoothstep(.5,.85,d))*.45):0.;}
    void main(){vec3 p=normalize(vO),n=normalize(vN),l=normalize(sol-vW),v=normalize(cameraPosition-vW);vec3 c;float nl=dot(n,l),suave=0.;
      float r=fbm(p*5.),r2=fbm(p*17.+3.);
      if(tipo<.5){c=mix(vec3(.11,.095,.085),vec3(.34,.29,.24),smoothstep(.3,.7,r));c*=1.+crater(p,7.)+crater(p+3.,16.)*.6;c*=.8+.4*r2;}
      else if(tipo<1.5){vec3 q=p+.35*vec3(fbm(p*3.+t*.02),r,r2);float b=fbm(vec3(q.x*2.,q.y*9.,q.z*2.));c=mix(vec3(.5,.27,.08),vec3(.9,.68,.34),smoothstep(.3,.7,b));suave=1.;}
      else if(tipo<3.5){c=mix(vec3(.42,.11,.035),vec3(.62,.25,.08),smoothstep(.3,.7,r2));c=mix(c,vec3(.17,.06,.035),smoothstep(.5,.66,fbm(p*3.+8.)));c*=1.+crater(p,9.)*.5;c=mix(c,vec3(.85,.82,.8),smoothstep(.91,.93,abs(p.y)+(r2-.5)*.1));}
      else if(tipo<5.5){float w=fbm(p*vec3(3.,9.,3.)+t*.01);float y=p.y+(w-.5)*.13+(fbm(p*22.)-.5)*.025;float b=sin(y*21.)*.5+sin(y*9.+1.)*.3+sin(y*47.)*.2;
        if(tipo<4.5){c=mix(vec3(.3,.13,.06),vec3(.82,.66,.45),smoothstep(-.45,.5,b));c=mix(c,vec3(.55,.27,.1),smoothstep(.2,.5,sin(y*13.+2.))*.5);
          vec2 m=vec2(atan(p.z,p.x)-1.9,(p.y+.34)*2.3);float e=length(m*vec2(1.,1.6))/.36;float giro=sin(atan(m.y,m.x)*3.+e*9.-t*.5);c=mix(c,mix(vec3(.55,.13,.04),vec3(.78,.35,.17),giro*.5+.5),smoothstep(1.15,.8,e));c=mix(c,vec3(.85,.75,.6),exp(-pow((e-1.22)*6.,2.))*.6);}
        else{c=mix(vec3(.55,.37,.17),vec3(.88,.73,.45),smoothstep(-.5,.6,b));c=mix(c,vec3(.45,.4,.3),smoothstep(.7,.95,p.y));}suave=1.;}
      else if(tipo<6.5){c=mix(vec3(.2,.56,.62),vec3(.42,.75,.78),r*.5+.5*smoothstep(.2,.9,p.y));c*=1.+.05*sin(p.y*19.);suave=1.;}
      else{c=mix(vec3(.025,.09,.45),vec3(.09,.25,.75),smoothstep(.3,.7,fbm(p*vec3(2.,7.,2.))));c=mix(c,vec3(.75,.82,.9),smoothstep(.68,.8,fbm(p*vec3(4.,16.,4.)+t*.008))*.7);c=mix(c,vec3(.01,.03,.2),smoothstep(.3,.15,length(p-vec3(.3,-.36,.88))));suave=1.;}
      float d=max(nl,0.);if(suave>.5)d=pow(d,.8)*(.55+.45*max(dot(n,v),0.));
      float sombra=1.;if(conAnillo>.5){float den=dot(l,eje);float s=dot(centro-vW,eje)/den;if(s>0.){float q=length(vW+l*s-centro)/radio;sombra=1.-.65*smoothstep(1.25,1.4,q)*smoothstep(2.3,2.15,q);}}
      vec3 o=c*(d*2.1*sombra+.055);float borde=pow(1.-max(dot(n,v),0.),3.);o+=(tipo<.5?vec3(0.):c)*borde*smoothstep(-.2,.6,nl)*1.1;gl_FragColor=vec4(o,1.);}`,
    { sol: solPl, centro: { value: V() }, eje: { value: V(0, 1, 0) }, tipo: { value: tipo }, t: reloj, radio: { value: 1 }, conAnillo: { value: anillo ? 1 : 0 } });
  const matAnillo = (centro, eje, radio, alfa) => sh(`
    uniform vec3 sol,centro,eje;uniform float radio,alfa;
    void main(){float q=length(vO.xy);vec3 l=normalize(sol-vW);float a=smoothstep(1.24,1.34,q)*smoothstep(2.3,2.24,q);
      float n=fbm(vec3(q*34.,0.,0.)),m=vnoise(vec3(q*160.,1.,0.));float dens=(.45+.75*n)*(.8+.4*m);dens*=1.-.92*smoothstep(.025,.008,abs(q-1.96));dens*=mix(.45,1.,smoothstep(1.45,1.62,q));dens*=1.-.7*smoothstep(.012,.004,abs(q-2.17));
      vec3 c=mix(vec3(.38,.28,.18),vec3(.88,.76,.56),smoothstep(.3,.7,n));c=mix(c,vec3(.62,.58,.52),smoothstep(1.98,2.2,q));
      vec3 o=centro-vW;float s=dot(o,l);float h=length(o-l*s);float sombra=(s>0.&&h<radio)?.08:1.;
      float ld=abs(dot(l,eje));gl_FragColor=vec4(c*(.5+1.1*ld)*sombra,clamp(a*dens,0.,1.)*alfa);}`,
    { sol: solPl, centro: { value: centro }, eje: { value: eje }, radio: { value: radio }, alfa: { value: alfa } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const pl = PLANETAS.map((d, i) => {
    const [id, n, a, e, peri, L0, r, rr, inc] = d, g = new THREE.Group(); sistema.add(g);
    const eje = V(0, 1, 0).applyAxisAngle(V(.35, 0, 1).normalize(), inc * RAD);
    let m, anillo = null;
    if (id === 'tierra') { m = globo(solPl.value, esferaM); } else { m = new THREE.Mesh(esferaM, matPlaneta(i, id === 'saturno')); }
    m.quaternion.setFromUnitVectors(V(0, 1, 0), eje); g.add(m);
    if (id === 'saturno' || id === 'urano') { anillo = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.32, 160, 4), matAnillo(g.position, eje, 1, id === 'urano' ? .16 : 1)); anillo.quaternion.setFromUnitVectors(V(0, 0, 1), eje); g.add(anillo); }
    // órbita: estela brillante detrás del planeta
    const N = 480, pos = new Float32Array(N * 3), u = new Float32Array(N), Ro = radioOrbita(a);
    for (let k = 0; k < N; k++) { const E = k / N * 2 * PI, x = Math.cos(E) - e, y = Math.sqrt(1 - e * e) * Math.sin(E), c = Math.cos(peri * RAD), s = Math.sin(peri * RAD); pos.set([(x * c - y * s) * Ro, 0, -(x * s + y * c) * Ro], k * 3); u[k] = ((E - e * Math.sin(E)) / (2 * PI)); }
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(pos, 3)); og.setAttribute('u', new THREE.BufferAttribute(u, 1));
    const om = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { p: { value: 0 }, a: { value: 1 } }, vertexShader: 'attribute float u;varying float v;void main(){v=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float p,a;varying float v;void main(){float d=fract(p-v);gl_FragColor=vec4(mix(vec3(.16,.3,.6),vec3(.75,.85,1.),pow(1.-d,6.))*(.28+.95*pow(1.-d,3.))*a,1.);}' });
    const orbita = new THREE.LineLoop(og, om); orbita.frustumCulled = false; sistema.add(orbita);
    return { id, n, a, e, peri, L0, r, rr, g, m, anillo, eje, om, Ro, dist: a, radio: r };
  });
  const porId = Object.fromEntries(pl.map(p => [p.id, p]));
  // cinturón de asteroides: rocas irregulares, no poliedros; las grandes con más detalle
  const roca = det => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = V(), suma = new Map(), clave = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .42 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7 + 2) * Math.sin(v.z * 3.7 + .5) + .2 * Math.sin(v.x * 6.3 + v.y * 5.1) * Math.sin(v.z * 5.7 + v.x)); p.setXYZ(i, v.x, v.y * .82, v.z); }
    g.computeVertexNormals(); const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const k = clave(i); if (!suma.has(k)) suma.set(k, V()); suma.get(k).add(v.fromBufferAttribute(n, i)); }
    for (let i = 0; i < p.count; i++) { const m = suma.get(clave(i)).clone().normalize().lerp(v.fromBufferAttribute(n, i), .2).normalize(); n.setXYZ(i, m.x, m.y, m.z); } return g; };
  const rocaM = new THREE.MeshStandardMaterial({ roughness: .95, transparent: true }), lotes = [[], []];
  for (let i = 0; i < 2400; i++) { const a = R() * 2 * PI, d = 7.15 + (R() + R() + R() - 1.5) * .75, s = .012 + R() ** 4 * .07; lotes[+(s > .045)].push(matriz(Math.cos(a) * d, (R() - .5) * .35 * R(), Math.sin(a) * d, R() * 6, R() * 6, R() * 6, s, s * (.6 + R() * .6), s)); }
  const cint = new THREE.Group(); lotes.forEach((l, j) => { const im = instancias(roca(j), rocaM, l.length, i => l[i], { sombra: false, recibe: false }); colorear(im, (i, c) => c.setHSL(.07 + R() * .04, .2, .25 + R() * .3)); cint.add(im); }); cint.material = rocaM; sistema.add(cint);

  // ——— Vista Tierra: eje, terminador, paralelos y Panamá ———
  const RT = 3, solT = V(-1e4, 0, 0), tg = new THREE.Group(), giro = globo(solT); tg.scale.setScalar(RT); tg.add(giro); vTierra.add(tg);
  const ejeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.7) });
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 2.7, 10), ejeM); tg.add(palo);
  const etiqueta = (txt, color, tam, x, y, z, padre, fondo = 'rgba(6,14,30,.72)') => { // lienzo del ancho del texto: «Luz del Sol» ya no sale apretado
    const g0 = document.createElement('canvas').getContext('2d'); g0.font = '700 62px Figtree,sans-serif'; const w = Math.max(128, Math.ceil(g0.measureText(txt).width) + 56);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(w, 128, g => { g.fillStyle = fondo; g.beginPath(); g.roundRect(4, 24, w - 8, 80, 40); g.fill(); g.font = '700 62px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, w / 2, 67); }), transparent: true, depthWrite: false })); s.scale.set(tam * w / 128, tam, 1); s.position.set(x, y, z); padre.add(s); return s; };
  etiqueta('Polo N', '#dfe9ff', .15, 0, 1.45, 0, tg);
  const solDir = { value: V(-1, 0, 0) };
  const paralelo = (lat, grosor, dia, noche) => { const m = sh('uniform vec3 s,a,b;void main(){float d=dot(normalize(vW),s);gl_FragColor=vec4(mix(b,a,smoothstep(-.012,.012,d)),1.);}', { s: solDir, a: { value: V(...dia) }, b: { value: V(...noche) } }); const t = new THREE.Mesh(new THREE.TorusGeometry(Math.cos(lat * RAD) * 1.022, grosor, 8, 240), m); t.rotation.x = PI / 2; t.position.y = Math.sin(lat * RAD) * 1.022; tg.add(t); return t; };
  paralelo(LAT, .0065, [2.6, 1.6, .25], [.16, .22, .75]); paralelo(60, .0065, [2.6, .7, .9], [.35, .12, .55]); paralelo(0, .0022, [.8, .8, .7], [.12, .15, .25]);
  etiqueta('60° N', '#ffb3c8', .14, Math.cos(60 * RAD) * 1.22, Math.sin(60 * RAD) * 1.06, 0, tg);
  etiqueta('Ecuador', '#e8e8dc', .14, 1.24, 0, 0, tg);
  const pin = new THREE.Group(), pinM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .35, .18) }), pPan = enGlobo(LAT, LON, 1);
  pin.position.copy(pPan); pin.quaternion.setFromUnitVectors(V(0, 1, 0), pPan.clone().normalize());
  const punta = new THREE.Mesh(new THREE.ConeGeometry(.022, .09, 16).rotateX(PI), pinM); punta.position.y = .06; const bola = new THREE.Mesh(new THREE.SphereGeometry(.033, 20, 14), pinM); bola.position.y = .125;
  const onda = new THREE.Mesh(new THREE.RingGeometry(.035, .045, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .8, .3), transparent: true, side: THREE.DoubleSide, depthWrite: false })); onda.position.y = .018; pin.add(punta, bola, onda); giro.add(pin);
  etiqueta('Panamá', '#fff', .17, 0, .27, 0, pin, 'rgba(160,30,18,.85)');
  const terminador = new THREE.Mesh(new THREE.TorusGeometry(1.03, .0022, 6, 240), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .7, .25), transparent: true, opacity: .8 })); terminador.rotation.y = PI / 2; terminador.scale.setScalar(RT); vTierra.add(terminador);
  for (let i = -2; i <= 2; i++) { const f = flecha(0xffc53d, .028); f.poner(V(-6.6, i * 1.25, .3), V(1.7, 0, 0)); vTierra.add(f); }
  etiqueta('Luz del Sol', '#ffd873', .65, -5.6, 3.2, .3, vTierra);
  const horasT = lienzo(1024, 200, () => { }), horasS = new THREE.Sprite(new THREE.SpriteMaterial({ map: horasT, transparent: true, depthTest: false })); horasS.scale.set(6.4, 1.25, 1); horasS.position.set(0, -4.05, 1); vTierra.add(horasS);
  let textoHoras = '';
  const pintarHoras = () => {
    const a = fmt(horasLuz(LAT, val.dia, val.incl)), b = fmt(horasLuz(60, val.dia, val.incl)), txt = a + b; if (txt === textoHoras) return; textoHoras = txt;
    const g = horasT.userData.g; g.clearRect(0, 0, 1024, 200); g.fillStyle = 'rgba(6,14,30,.8)'; g.beginPath(); g.roundRect(20, 40, 984, 120, 60); g.fill(); g.font = '700 54px Figtree, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillStyle = '#ffcf5c'; g.fillText(`Panamá: ${a} h de luz`, 275, 102); g.fillStyle = '#ff9dbb'; g.fillText(`A 60° N: ${b} h`, 765, 102); horasT.needsUpdate = true;
  };

  // ——— Vista Luna ———
  const RL = 5, solL = V(-1e4, 0, 0), tL = globo(solL, esferaM, true); tL.scale.setScalar(1.15); vLuna.add(tL);
  const matLuna = luz => new THREE.ShaderMaterial({ uniforms: { luz: { value: luz } }, vertexShader: 'uniform vec3 luz;varying vec3 vO,lo;void main(){vO=position;lo=normalize(transpose(mat3(modelMatrix))*luz);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: `
    varying vec3 vO,lo;\n${GLSL_RUIDO}
    vec2 crat(vec3 p,float n){vec3 g=p*n,i=floor(g),f=fract(g);float r=h31(i);if(r<.45)return vec2(0.);vec3 q=f-(.36+.28*vec3(h31(i+1.),h31(i+2.),h31(i+3.)));float d=length(q)/(.1+.17*fract(r*9.1));return d<1.3?vec2(smoothstep(.65,1.,d)*smoothstep(1.3,1.,d),1.-smoothstep(.35,.95,d)):vec2(0.);}
    float alt(vec3 p){vec2 a=crat(p,4.),b=crat(p+2.,9.),c=crat(p+5.,21.);return (a.x-a.y*.8)*.045+(b.x-b.y*.8)*.02+(c.x-c.y*.7)*.008+fbm(p*8.)*.04;}
    void main(){vec3 p=normalize(vO);float e=.004,h=alt(p);vec3 g=vec3(alt(p+vec3(e,0,0))-h,alt(p+vec3(0,e,0))-h,alt(p+vec3(0,0,e))-h)/e;g-=p*dot(g,p);vec3 nn=normalize(p-g*.42);
      float mar=smoothstep(.5,.62,fbm(p*2.1+vec3(1.3,4.,2.))+.1*smoothstep(-.3,.3,p.z));vec3 c=mix(vec3(.46,.44,.41),vec3(.2,.2,.21),mar);c*=.75+.5*fbm(p*13.);c*=1.+crat(p,9.).x*.25-crat(p+5.,21.).y*.12;
      float rayo=smoothstep(.55,0.,length(p-normalize(vec3(-.15,-.68,.7))));c+=vec3(.2)*rayo*smoothstep(.45,.75,vnoise(vec3(atan(p.y+.68,p.x+.15)*9.,0.,0.)));
      float nl=dot(nn,lo),dia=smoothstep(-.03,.07,dot(p,lo));gl_FragColor=vec4(c*(pow(max(nl,0.),.35)*dia*1.75+.012)+c*vec3(.02,.035,.07),1.);}` });
  const luzOrbita = V(-1, 0, 0), luzInserto = V(0, 0, 1), matL = matLuna(luzOrbita), lunaO = new THREE.Mesh(esferaM, matL); lunaO.scale.setScalar(.58); vLuna.add(lunaO);
  const enOrbita = (f, r = RL) => V(Math.cos(PI + f * 2 * PI) * r, 0, -Math.sin(PI + f * 2 * PI) * r);
  ['Nueva', 'Creciente', 'C. creciente', 'Gibosa cr.', 'Llena', 'Gibosa meng.', 'C. menguante', 'Menguante'].forEach((n, i) => { const m = new THREE.Mesh(esferaM, matL); m.scale.setScalar(.27); m.position.copy(enOrbita(i / 8)); vLuna.add(m); const q = enOrbita(i / 8, RL + .25); etiqueta(n, '#cfd9ee', .48, q.x, -.68, q.z, vLuna); });
  const circulo = (r, color, op) => { const p = []; for (let i = 0; i < 200; i++) { const a = i / 200 * 2 * PI; p.push(V(Math.cos(a) * r, 0, Math.sin(a) * r)); } return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); };
  vLuna.add(circulo(RL, 0x6f8fd0, .55));
  for (let i = -2; i <= 2; i++) { const f = flecha(0xffc53d, .03); f.poner(V(-8.6, 0, i * 1.5), V(1.5, 0, 0)); vLuna.add(f); }
  etiqueta('Luz del Sol', '#ffd873', .75, -7.4, .1, -4.3, vLuna);
  const mirada = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineDashedMaterial({ color: 0x9fd8ff, dashSize: .18, gapSize: .14, transparent: true, opacity: .7 })); mirada.frustumCulled = false; vLuna.add(mirada);
  const inserto = new THREE.Group(), lunaG = new THREE.Mesh(esferaG, matLuna(luzInserto)); inserto.add(lunaG);
  const aro = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.165, 96), new THREE.MeshBasicMaterial({ color: 0x6f8fd0, transparent: true, opacity: .6 })); inserto.add(aro);
  const insertoT = lienzo(768, 192, () => { }), insertoS = new THREE.Sprite(new THREE.SpriteMaterial({ map: insertoT, transparent: true, depthWrite: false, depthTest: false })); insertoS.scale.set(3.6, .9, 1); insertoS.position.set(0, -1.68, 0); inserto.add(insertoS); vLuna.add(inserto);
  let textoInserto = '';
  const pintarInserto = f => { const n = nombreFase(f); if (n === textoInserto) return; textoInserto = n; const g = insertoT.userData.g; g.clearRect(0, 0, 768, 192); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 70px Figtree, sans-serif'; g.fillText(n, 384, 62); g.fillStyle = '#a9bde6'; g.font = '500 44px Figtree, sans-serif'; g.fillText('así se ve desde Panamá', 384, 138); insertoT.needsUpdate = true; };

  // ——— Estado y controles ———
  const val = { vista: 'sistema', dia: 80, incl: 23.44, ritmo: .12, real: false };
  let dTot = 79, angGiro = -44 * RAD, mezReal = 0, planeta = '', seguir = null, desdePoner = false, tRef = 0, diaRef = 80;
  const previo = V(), delta = V(), tmp = V(), ejeT = V(), Y = V(0, 1, 0);
  const cam = (pos, mira, fov) => ({ pos, mira, fov });
  const camaras = { inicio: cam([0, 13.5, 20], [0, -1.4, 0], 46), tierra: cam([-4.6, 2.3, 13.2], [-.4, -.2, 0], 40), luna: cam([1.6, 11.5, 11.5], [1.6, -.5, .3], 43), sol: cam([0, 2.2, 8], [0, 0, 0], 40) };
  camaras.luna.ampMax = 2.15;
  for (const p of pl) if (p.id !== 'tierra') camaras[p.id] = cam([0, 0, 0], [0, 0, 0], 36);
  // fila a escala: radios reales entre sí
  const U = .27, fila = []; { let x = -12.6; for (const p of pl) { const ancho = p.id === 'saturno' ? p.rr * U * 2.34 : p.rr * U; x += ancho; fila.push(x); x += ancho + .55; } }
  const solReal = 109.1 * U, camFila = cam([0, 1.2, 25], [-.6, 0, 0], 42);
  const vectorDe = (p, d, out) => { const n = 360 / (periodo(p.a) * 365.25), M = (p.L0 + n * d - p.peri) * RAD, E = kepler(M, p.e), x = Math.cos(E) - p.e, y = Math.sqrt(1 - p.e * p.e) * Math.sin(E), c = Math.cos(p.peri * RAD), s = Math.sin(p.peri * RAD); p.dist = p.a * (1 - p.e * Math.cos(E)); p.om.uniforms.p.value = ((M / (2 * PI)) % 1 + 1) % 1; return out.set((x * c - y * s) * p.Ro, 0, -(x * s + y * c) * p.Ro); };
  const colocar = () => {
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i]; vectorDe(p, dTot + 9861.5, p.g.position); if (mezReal > 0) p.g.position.lerp(tmp.set(fila[i], 0, 0), mezReal);
      p.radio = mez(p.r, p.rr * U, mezReal); p.m.scale.setScalar(p.radio); if (p.anillo) p.anillo.scale.setScalar(p.radio);
      const u = p.id === 'saturno' ? p.m.material.uniforms : null; if (u) { u.centro.value.copy(p.g.position); u.eje.value.copy(p.eje); u.radio.value = p.radio; } if (p.anillo) p.anillo.material.uniforms.radio.value = p.radio;
      p.om.uniforms.a.value = 1 - mezReal;
    }
  };
  const encuadrar = p => { const o = p.g.position, d = tmp.copy(o).multiplyScalar(-1).setY(0).normalize(), lado = p.radio * (p.anillo ? 8.2 : 5.6); const c = p.id !== 'tierra' && camaras[p.id]; if (!c) return; c.mira[0] = o.x; c.mira[1] = o.y; c.mira[2] = o.z; // de lado al Sol, para ver día y noche
    c.pos[0] = o.x + (d.x * .62 - d.z * .78) * lado; c.pos[1] = o.y + lado * .26; c.pos[2] = o.z + (d.z * .62 + d.x * .78) * lado; };
  colocar(); pl.forEach(encuadrar);

  const vistas = () => { sistema.visible = val.vista === 'sistema'; vTierra.visible = val.vista === 'tierra'; vLuna.visible = val.vista === 'luna'; };
  vistas();
  const alIr = c => {
    const v = c === 'tierra' ? 'tierra' : c === 'luna' ? 'luna' : 'sistema', cambio = v !== val.vista; val.vista = v; vistas();
    seguir = porId[c] && c !== 'tierra' ? porId[c] : null; if (seguir) { previo.copy(seguir.g.position); encuadrar(seguir); }
    if (!desdePoner && (c === 'sol' || porId[c])) planeta = c;
    esc.lims.dMin = v === 'tierra' ? 6.5 : undefined; esc.lims.dMax = v === 'sistema' ? 46 : 30;
    if (cambio) refrescar();
  };
  const tocarId = id => { planeta = id; audio.efecto('toque'); return id; };

  const puntosSis = [{ id: 'sol', n: 'Sol', p: () => [mezReal > .5 ? -13.6 : 0, mezReal > .5 ? 3 : 2.1, 0], cam: 'sol' }, ...pl.map(p => ({ id: p.id, n: p.n, p: () => [p.g.position.x, p.g.position.y + p.radio + .18, p.g.position.z], cam: p.id }))];
  const puntosT = [{ id: 'tierra', n: 'Tierra', p: [0, -3.15, 1.2], cam: 'tierra' }];

  const faseNum = () => cicloLunar(dTot);
  const lecturas = () => {
    const f = faseNum();
    if (val.vista === 'tierra') return [['Fecha', fecha(val.dia)], ['Inclinación del eje', fmt(val.incl, 1) + '°'], ['Luz en Panamá (9° N)', fmt(horasLuz(LAT, val.dia, val.incl)) + ' h'], ['Luz a 60° N', fmt(horasLuz(60, val.dia, val.incl)) + ' h'], ['El Sol cae vertical en', fmt(Math.abs(Math.asin(solDir.value.dot(ejeT) * 1) / RAD), 1) + (solDir.value.dot(ejeT) >= 0 ? '° N' : '° S')]];
    if (val.vista === 'luna') return [['Fecha', fecha(val.dia) + ' (2027)'], ['Fase', nombreFase(f)], ['Cara visible iluminada', fmt((1 - Math.cos(f * 2 * PI)) / 2 * 100, 0) + ' %'], ['Edad de la Luna', fmt(f * LUNA_SIN, 1) + ' días'], ['Distancia media', '384 400 km']];
    const p = porId[planeta] ?? porId.tierra;
    if (planeta === 'sol') return [['Fecha', fecha(val.dia) + ' (2027)'], ['Astro', 'Sol, una estrella'], ['Diámetro', '1 392 000 km'], ['Temperatura superficial', '5 772 K'], ['La luz llega a la Tierra en', '8 min 19 s']];
    const anios = periodo(p.a);
    return [['Fecha', fecha(val.dia) + ' (2027)'], ['Planeta', p.n], ['Distancia al Sol', fmt(p.dist * 149.6, 0) + ' millones km'], ['Una vuelta', anios < 2 ? fmt(anios * 365.25, 0) + ' días' : fmt(anios, 1) + ' años'], ['Diámetro', fmt(p.rr * 12742, 0) + ' km']];
  };

  return {
    ambiente: 'espacio', valores: val, camaras, alIr,
    get puntos() { return val.vista === 'sistema' ? puntosSis : puntosT; },
    get controles() {
      return [{ id: 'vista', t: 'o', n: 'Qué quieres ver', op: [['sistema', 'Sistema solar'], ['tierra', 'Estaciones'], ['luna', 'Fases de la Luna']] }, { id: 'dia', t: 'r', n: 'Día del año', min: 1, max: 365, paso: 1, d: 0 }, { id: 'incl', t: 'r', n: 'Inclinación del eje de la Tierra', min: 0, max: 45, paso: .01, u: '°', d: 1 }, { id: 'ritmo', t: 'r', n: 'Velocidad del tiempo', min: 0, max: 1, paso: .01, d: 2 }, { id: 'real', t: 's', n: 'Tamaños comparables' }];
    },
    poner(k, v) {
      if (k === 'vista') { val.vista = ''; desdePoner = true; const c = v === 'sistema' ? 'inicio' : v; alIr(c); esc.ir(v === 'sistema' && val.real ? camFila : camaras[c]); desdePoner = false; return true; }
      if (k === 'dia') { val.dia = lim(Math.round(+v), 1, 365); dTot = Math.floor(dTot / 365) * 365 + val.dia - 1; return; }
      if (k === 'real') { val.real = !!v; desdePoner = true; seguir = null; if (val.vista !== 'sistema') alIr('inicio'); esc.ir(val.real ? camFila : camaras.inicio); desdePoner = false; if (val.real) avisar('Los tamaños de los planetas guardan la proporción real entre sí. Las distancias no.', 6); return true; }
      val[k] = +v;
    },
    estado: () => ({ ...val, hPanama: horasLuz(LAT, val.dia, val.incl), h60: horasLuz(60, val.dia, val.incl), fase: nombreFase(faseNum()), planeta }),
    lecturas,
    grafica: {
      get titulo() { return val.vista === 'luna' ? 'Parte iluminada de la Luna en los próximos 30 días' : 'Horas de luz durante el año'; },
      get leyenda() { return val.vista === 'luna' ? [['Iluminada (%)', '#cfd9ee']] : [['Panamá, 9° N', '#ffcf5c'], ['60° N', '#ff9dbb']]; },
      dibujar(g, w, h) {
        g.font = '10px sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 1;
        const luna = val.vista === 'luna', max = luna ? 100 : 24, Yg = v => h - 6 - v / max * (h - 12), X = u => 24 + u * (w - 30);
        for (const v of luna ? [0, 50, 100] : [0, 6, 12, 18, 24]) { g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(24, Yg(v)); g.lineTo(w, Yg(v)); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(v, 4, Yg(v)); }
        const curva = (f, color) => { g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 120; i++) g.lineTo(X(i / 120), Yg(f(i / 120))); g.stroke(); };
        if (luna) curva(u => (1 - Math.cos(cicloLunar(dTot + u * 30) * 2 * PI)) / 2 * 100, '#cfd9ee');
        else { curva(u => horasLuz(LAT, 1 + u * 364, val.incl), '#ffcf5c'); curva(u => horasLuz(60, 1 + u * 364, val.incl), '#ff9dbb'); g.strokeStyle = '#fff'; g.lineWidth = 1; const x = X((val.dia - 1) / 364); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      }
    },
    foco: () => esc.orb.d,
    tocar(ray) {
      if (val.vista !== 'sistema') return;
      let mejor = null, dm = 1e9; const o = ray.ray.origin;
      for (const p of pl) if (ray.ray.distanceSqToPoint(p.g.position) < Math.max(p.radio * 1.5, .5) ** 2) { const d = o.distanceTo(p.g.position); if (d < dm) { dm = d; mejor = p.id; } }
      if (!mejor && ray.ray.distanceSqToPoint(mezReal > .5 ? sol.position : SOL_ORIGEN) < (sol.scale.x * 1.05) ** 2) mejor = 'sol';
      if (mejor) return tocarId(mejor);
    },
    tick(dt, t) {
      reloj.value = t; cieloM.position.copy(camara.position);
      // el tiempo avanza en el sistema (hasta 60 días/s) y en la Luna (hasta 5 días/s)
      const antes = val.dia;
      if (val.vista !== 'tierra' && !val.real) { dTot += dt * val.ritmo * (val.vista === 'luna' ? 5 : seguir ? 3 : 60); val.dia = Math.floor(((dTot % 365) + 365) % 365) + 1; }
      if (val.dia !== antes && (tRef += dt) > .5 && val.dia !== diaRef) { tRef = 0; diaRef = val.dia; refrescar(); }
      mezReal += ((val.real ? 1 : 0) - mezReal) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(mezReal - (val.real ? 1 : 0)) < .002) mezReal = val.real ? 1 : 0;
      if (val.vista === 'sistema') {
        colocar();
        const rs = mez(1.7, solReal, mezReal), xs = mez(0, -12.6 - .7 - solReal, mezReal); sol.scale.setScalar(rs); sol.position.set(xs, 0, 0); corona.position.copy(sol.position); corona.scale.setScalar(rs * 3.2 * mez(1, .42, mezReal)); corona.quaternion.copy(camara.quaternion); corona.visible = mezReal < .6; solK.value = mez(1, .5, mezReal); sol.rotation.y = t * .03;
        luzSol.position.copy(sol.position); solPl.value.set(mez(0, -60, mezReal), mez(0, 12, mezReal), mez(0, 45, mezReal));
        cint.rotation.y = dTot * .0016; cint.material.opacity = 1 - mezReal; cint.visible = mezReal < .9;
        const tr = porId.tierra.m.userData; tr.suelo.rotation.y += dt * .25; tr.nubes.rotation.y = tr.suelo.rotation.y + t * .02;
        for (const p of pl) if (p.id !== 'tierra') p.m.rotateY(dt * .12);
        for (const p of pl) if (p !== seguir) encuadrar(p);
        if (seguir) { delta.copy(seguir.g.position).sub(previo); previo.copy(seguir.g.position); esc.obj.m.add(delta); esc.orb.m.add(delta); encuadrar(seguir); }
      }
      // eje: su proyección hacia el Sol es el seno de la declinación
      const e = val.incl * RAD, lam = 2 * PI * (val.dia - 80) / 365.25; ejeT.set(-Math.sin(e) * Math.sin(lam), Math.cos(e), Math.sin(e) * Math.cos(lam)).normalize();
      if (val.vista === 'tierra') {
        tg.quaternion.setFromUnitVectors(Y, ejeT); angGiro += dt * val.ritmo * .9; giro.rotation.y = angGiro; giro.userData.nubes.rotation.y = t * .012;
        const k = (t * .8) % 1; onda.scale.setScalar(1 + k * 2.4); onda.material.opacity = 1 - k; pintarHoras();
      }
      if (val.vista === 'luna') {
        const f = faseNum(), a = f * 2 * PI; lunaO.position.copy(enOrbita(f)); lunaO.rotation.y = Math.atan2(-lunaO.position.x, -lunaO.position.z); tL.userData.suelo.rotation.y += dt * val.ritmo * 1.2; tL.userData.nubes.rotation.y = tL.userData.suelo.rotation.y;
        const p = mirada.geometry.attributes.position; p.setXYZ(1, lunaO.position.x, 0, lunaO.position.z); p.needsUpdate = true; mirada.computeLineDistances();
        const alto = Math.tan(camara.fov * RAD / 2) * 9, ancho = alto * camara.aspect, ap = camara.aspect < 1.1;
        inserto.position.set(ap ? 0 : ancho * .69, alto * (ap ? .63 : .34), -9).applyQuaternion(camara.quaternion).add(camara.position); inserto.quaternion.copy(camara.quaternion); inserto.lookAt(camara.position); inserto.scale.setScalar(alto * (ap ? .14 : .2));
        luzInserto.set(Math.sin(a), 0, -Math.cos(a)).applyQuaternion(inserto.quaternion); pintarInserto(f);
      }
    }
  };
}
