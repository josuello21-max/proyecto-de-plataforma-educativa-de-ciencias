// Sombras y mareas: Sol, Tierra y Luna con sus conos de sombra, y la costa donde la Luna mueve el mar.
// Tamaños y distancias NO están a escala; ángulos, fases, coberturas y mareas salen de js/modelos/sombras.js.
import { azar, fbm, lim, mez, suave, fmt, matriz, unir, lienzo, instancias, colorear, detallar, texturaPunto, GLSL_RUIDO, trazarTierra } from '../motor/util.js';
import { SINODICO, R_SOL, R_LUNA, R_UMBRA, R_PENUMBRA, PARALAJE, elongacion, latitud, nombreFase, eclipse, marea, amplitud, viva, tendencia, PUERTOS } from '../modelos/sombras.js';

export async function precargar(base) { const r = await fetch(base + 'tierra-110m.json'); if (!r.ok) throw new Error('tierra-110m ' + r.status); return r.json(); }

const PI = Math.PI, RAD = PI / 180;
const RT = 1.5, RL = .45, DL = 6.5;               // radios y distancia dibujados
/** Altura dibujada de la Luna según su latitud real: exagerada, pero las sombras se tocan justo cuando hay eclipse.
 * Curva monótona y suave (Hermite) que pasa exactamente por esos puntos: sin quiebres en la órbita dibujada. */
const alturaLuna = b => { const a = Math.min(Math.abs(b), 5.2), X = [0, .96, 1.47, 5.2], Y = [0, 1.12, 2.05, 3.5], M = [1.1, 1.42, .68, .12]; let i = 0; while (i < 2 && a > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (a - X[i]) / h, t2 = t * t, t3 = t2 * t; return Math.sign(b) * ((2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * M[i + 1]); };

/** Textura de tierra firme (R) y mar somero (G) a partir del TopoJSON. */
function mapaTierra(topo) {
  const W = 1536, H = 768;
  const t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#f00'; trazarTierra(g, topo, W, H);
  return lienzo(W, H, c => { c.drawImage(t, 0, 0); c.globalCompositeOperation = 'lighter'; c.filter = 'blur(7px) hue-rotate(120deg)'; c.drawImage(t, 0, 0); }, { color: false });
}

export function crear({ THREE, escena, camara, esc, audio, datos, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (r, g, b) => b === undefined ? new THREE.Color(r) : new THREE.Color().setRGB(r, g, b), tiempo = { value: 0 };
  const val = { vista: 'eclipses', dia: 3, nodo: .4, lugar: 'Balboa' };
  let hora = 9, E = eclipse(val.dia, val.nodo);
  esc.bloom.strength = .55; esc.bloom.radius = .6; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .42; esc.fin.uniforms.uSat.value = 1.1;
  const std = o => new THREE.MeshStandardMaterial(o);
  const VS = 'varying vec3 vO,vN,vW;varying vec2 vU;void main(){vO=position;vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const sh = (fs, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec3 vO,vN,vW;varying vec2 vU;\n${GLSL_RUIDO}\n${fs}`, uniforms, ...extra });
  const espacio = new THREE.Group(), costa = new THREE.Group(); escena.add(espacio, costa);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = costa, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre.add(m); return m; };
  const etiqueta = (txt, color, tam, padre) => { // lienzo del ancho del texto: las palabras largas ya no salen apretadas
    const g0 = document.createElement('canvas').getContext('2d'); g0.font = '700 62px Figtree,sans-serif'; const w = Math.ceil(g0.measureText(txt).width) + 24;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lienzo(w, 96, g => { g.font = '700 62px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,10,.75)'; g.strokeText(txt, w / 2, 51); g.fillStyle = color; g.fillText(txt, w / 2, 51); }), transparent: true, depthWrite: false })); s.scale.set(tam * .75 * w / 96, tam * .75, 1); s.material.depthTest = false; s.renderOrder = 30; padre.add(s); return s; };

  // ══════════════════════════ ESPACIO ══════════════════════════
  const estrellas = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), sh(`
    vec3 capa(vec3 d,float n,float u,float s){vec3 g=d*n,i=floor(g),f=fract(g);float r=h31(i);if(r<u)return vec3(0.);vec3 c=vec3(h31(i+7.),h31(i+19.),h31(i+31.))*.5+.25;return mix(vec3(1.,.82,.62),vec3(.7,.82,1.),h31(i+3.))*smoothstep(s,0.,length(f-c))*pow((r-u)/(1.-u),3.)*5.;}
    void main(){vec3 d=normalize(vO);float b=dot(d,normalize(vec3(.35,.85,.4)));float banda=exp(-b*b*13.);float n=fbm(d*4.5),m=fbm(d*11.+3.);
      vec3 c=mix(vec3(.003,.006,.016),vec3(.011,.008,.024),fbm(d*1.6));c+=banda*(vec3(.045,.048,.08)*smoothstep(.3,.8,n)+vec3(.085,.058,.048)*smoothstep(.55,.82,m)*banda);
      c+=capa(d,70.,.93,.22)+capa(d,150.,.965-banda*.05,.3)*.5+capa(d,290.,.95-banda*.12,.38)*.22;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false }));
  estrellas.renderOrder = -10; estrellas.frustumCulled = false; espacio.add(estrellas);

  const SOL_X = -15.5;
  const solM = sh(`uniform float t;void main(){vec3 p=normalize(vO),n=normalize(vN),v=normalize(cameraPosition-vW);vec3 w=vec3(fbm(p*6.+t*.05),fbm(p*6.+5.-t*.04),fbm(p*6.+9.));
      float g=fbm(p*19.+w*2.5+t*.07),fino=vnoise(p*70.+w*4.+t*.3),mancha=smoothstep(.66,.74,fbm(p*3.+vec3(t*.008,2.,0.)));float mu=max(dot(n,v),0.);
      vec3 c=mix(vec3(1.2,.22,.015),vec3(2.6,1.25,.28),smoothstep(.25,.75,g)+.35*(fino-.5));c+=vec3(1.6,1.,.4)*smoothstep(.62,.8,g);c=mix(c,vec3(.35,.06,.01),mancha*.85);
      c*=.42+.68*pow(mu,.55);c+=vec3(2.,.5,.05)*pow(1.-mu,3.);gl_FragColor=vec4(c,1.);}`, { t: tiempo });
  const sol = new THREE.Mesh(new THREE.SphereGeometry(2.7, 64, 48), solM); sol.position.x = SOL_X; espacio.add(sol);
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 17.5), sh(`uniform float t;void main(){vec2 q=vU*2.-1.;float r=length(q)*3.23,a=atan(q.y,q.x);vec3 d=vec3(cos(a),sin(a),0.);
      float ray=fbm(d*5.+vec3(0.,0.,r*.9-t*.12)),ll=fbm(d*14.+vec3(0.,0.,r*2.-t*.3));float x=max(r-.97,0.);float g=exp(-x*3.2)*.7+exp(-x*13.)*.9+exp(-x*1.4)*smoothstep(.45,.8,ray)*.55*(.6+ll);g*=smoothstep(3.2,1.9,r)*smoothstep(.9,1.,r);
      gl_FragColor=vec4(mix(vec3(1.,.3,.05),vec3(1.,.74,.32),exp(-x*4.))*g*.6,1.);}`, { t: tiempo }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  corona.position.x = SOL_X; espacio.add(corona);

  // ——— Tierra: continentes reales, noche con ciudades y la sombra de la Luna ———
  const uT = { mapa: { value: mapaTierra(datos) }, luna: { value: V() }, ecl: { value: 0 }, t: tiempo };
  const tierraG = new THREE.Group(); tierraG.rotation.order = 'ZYX'; espacio.add(tierraG);
  const giro = new THREE.Group(); tierraG.add(giro);
  const esfera = new THREE.SphereGeometry(RT, 128, 96);
  giro.add(new THREE.Mesh(esfera, sh(`uniform sampler2D mapa;uniform vec3 luna;uniform float t;
    void main(){vec3 n=normalize(vN),l=vec3(-1.,0.,0.),v=normalize(cameraPosition-vW),p=normalize(vO);vec3 m=texture2D(mapa,vU).rgb;
      float r=fbm(p*9.),r2=fbm(p*31.+4.),tf=smoothstep(.4,.6,m.r+(r2-.5)*.25),lat=abs(p.y);
      vec3 suelo=mix(vec3(.018,.09,.02),vec3(.09,.18,.04),smoothstep(.35,.65,r2));suelo=mix(suelo,vec3(.5,.33,.14),smoothstep(.52,.72,fbm(p*5.+2.))*smoothstep(.1,.35,lat)*smoothstep(.65,.45,lat));
      suelo=mix(suelo,vec3(.5,.54,.6),smoothstep(.9,.95,lat+(r-.5)*.12));
      vec3 mar=mix(vec3(.004,.024,.095),vec3(.008,.1,.2),smoothstep(.0,.6,m.g));vec3 c=mix(mar,suelo,tf);
      float nub=smoothstep(.52,.8,fbm(p*3.6+.6*vec3(fbm(p*6.+t*.01),fbm(p*6.+7.),0.)))*.75;
      float nl=dot(n,l),dia=smoothstep(-.09,.22,nl);vec3 h=normalize(l+v);
      vec3 luz=c*(max(nl,0.)*2.3+.08*dia);luz+=(1.-tf)*pow(max(dot(n,h),0.),80.)*vec3(.7,.55,.38)*dia*(1.-nub);
      luz=mix(luz,vec3(1.)*(max(nl,0.)*1.6+.012),nub);
      float ciud=smoothstep(.72,.86,vnoise(p*140.))*smoothstep(.45,.65,fbm(p*14.+2.))*tf*(1.-nub);
      luz+=vec3(.002,.006,.02)*(1.-dia)+vec3(1.6,.95,.35)*ciud*(1.-dia)*1.3;
      // sombra de la Luna: el eje es paralelo a los rayos del Sol
      float d=length(vW.yz-luna.yz),frente=step(vW.x,0.)*step(luna.x,0.);
      float pen=pow(1.-smoothstep(.04,.64,d),.75)*frente,umb=(1.-smoothstep(.07,.13,d))*frente;
      luz*=pow(1.-.93*pen,1.7);luz*=1.-.8*umb;
      float anillo=smoothstep(.022,0.,abs(d-.6))*frente*dia*step(abs(luna.y),1.9),aro=smoothstep(.016,0.,abs(d-.13))*frente*dia*step(abs(luna.y),1.6);
      luz+=vec3(1.,.72,.25)*anillo*.55+vec3(1.,.25,.2)*aro*.9;
      float borde=pow(1.-max(dot(n,v),0.),2.6);luz+=vec3(.12,.34,.9)*borde*(.07+dia*1.1);gl_FragColor=vec4(luz,1.);}`, uT)));
  const aire = new THREE.Mesh(esfera, sh(`void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float a=max(-dot(n,v),0.);gl_FragColor=vec4(vec3(.2,.5,1.)*pow(smoothstep(0.,.5,a),2.2)*smoothstep(-.45,.5,-n.x)*1.5,1.);}`, {}, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  aire.scale.setScalar(1.08); tierraG.add(aire);
  const enGlobo = (lat, lon, r) => V(Math.cos(lat * RAD) * Math.cos(lon * RAD) * r, Math.sin(lat * RAD) * r, -Math.cos(lat * RAD) * Math.sin(lon * RAD) * r);
  const marca = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: C(3, .5, .3) })); marca.position.copy(enGlobo(9, -80, RT * 1.01)); giro.add(marca);
  const eje = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, RT * 2.7, 6), new THREE.MeshBasicMaterial({ color: 0x8899bb, transparent: true, opacity: .5 })); tierraG.add(eje);
  tierraG.rotation.z = 23.4 * RAD;

  // ——— Luna ———
  const uL = { uDx: { value: 0 }, uDy: { value: 0 }, uLlena: { value: 0 } };
  const GLSL_LUNA = `float mares(vec3 p){return smoothstep(.46,.62,fbm(p*2.1+vec3(3.,1.,5.)));}
    float crater(vec3 p,float n){vec3 g=p*n,i=floor(g),f=fract(g);float r=h31(i);if(r<.6)return 0.;float d=length(f-.5)/(.18+.3*fract(r*7.3));return d<1.2?(smoothstep(.7,1.,d)*smoothstep(1.2,1.,d)*.7-(1.-smoothstep(.5,.85,d))*.35):0.;}
    vec3 colLuna(vec3 p){vec3 c=mix(vec3(.52,.5,.47),vec3(.16,.165,.18),mares(p));c*=.8+.4*fbm(p*9.);c*=1.+crater(p,6.)+crater(p+3.,14.)*.6+crater(p+7.,30.)*.35;
      float ray=length(p-normalize(vec3(-.3,-.75,.6)));c+=vec3(.35)*exp(-ray*9.)+vec3(.12)*smoothstep(.62,.8,vnoise(normalize(p-vec3(-.3,-.75,.6))*9.))*exp(-ray*2.);return c;}
    vec3 sombraLunar(vec2 a){float d=length(a);float pen=smoothstep(${R_PENUMBRA.toFixed(3)},${R_UMBRA.toFixed(3)},d);float um=smoothstep(${(R_UMBRA + .025).toFixed(3)},${(R_UMBRA - .025).toFixed(3)},d);
      vec3 rojo=mix(vec3(.62,.17,.05),vec3(.2,.035,.02),smoothstep(${R_UMBRA.toFixed(3)},.15,d));return mix(vec3(1.)*(1.-.55*pen*pen),rojo,um);}`;
  const luna = new THREE.Mesh(new THREE.SphereGeometry(RL, 64, 48), sh(`uniform float uDx,uDy,uLlena;${GLSL_LUNA}
    void main(){vec3 n=normalize(vN),p=normalize(vO);float nl=max(dot(n,vec3(-1.,0.,0.)),0.);vec3 c=colLuna(p)*(nl*2.6+.025);
      if(uLlena>.5){vec2 a=vec2(uDx,uDy)+vec2(n.z,n.y)*${R_LUNA.toFixed(3)};vec3 s=sombraLunar(a);c=colLuna(p)*(max(nl,.35*smoothstep(${R_UMBRA.toFixed(3)},.5,length(a)))*2.6+.025)*s;}
      gl_FragColor=vec4(c,1.);}`, uL));
  espacio.add(luna);

  // ——— Conos de sombra ———
  const conoM = (color, alfa) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(color) }, a: { value: alfa }, t: tiempo },
    vertexShader: 'varying vec3 n,v;varying vec2 u;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'uniform vec3 c;uniform float a,t;varying vec3 n,v;varying vec2 u;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float k=(.16+.84*pow(f,2.2))*a;k*=1.-.65*u.y;k*=.86+.14*smoothstep(.4,.6,fract(u.y*14.-t*.5));gl_FragColor=vec4(c,k);}' });
  /** Tronco de cono sobre el eje +x desde x=0. */
  const cono = (r0, r1, largo, mat, padre) => { const g = new THREE.CylinderGeometry(r1, r0, 1, 64, 1, true).translate(0, .5, 0).rotateZ(-PI / 2); const m = new THREE.Mesh(g, mat); m.scale.x = largo; m.renderOrder = 4; padre.add(m); return m; };
  const UMB = .69 / RT;  // radio de la umbra a la distancia de la Luna / radio terrestre dibujado
  const largoU = DL * 1.5, uTierra = cono(RT, RT * (1 - 1.5 * (1 - UMB)), largoU, conoM(0x6a4cff, .55), espacio), pTierra = cono(RT, RT + (2.75 - RT) * 1.5, largoU, conoM(0xff9a38, .3), espacio);
  const sombraLuna = new THREE.Group(); espacio.add(sombraLuna);
  const uMoon = cono(RL, .1, 1, conoM(0x8a6cff, .8), sombraLuna), pMoon = cono(RL, .62, 1, conoM(0xffa84a, .45), sombraLuna);
  const eU = etiqueta('umbra', '#d8ceff', .9, espacio); eU.position.set(DL * 1.02, 0, 0);
  const eP = etiqueta('penumbra', '#ffd29a', .95, espacio); eP.position.set(DL * 1.25, -2.15, 0);

  // ——— Órbitas: la eclíptica y la órbita inclinada de la Luna con sus nodos ———
  /** Línea de órbita como tubo delgado: con un píxel de grosor se veía dentada y quebrada. */
  const linea = (color, op, radio) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.frustumCulled = false; espacio.add(m); m.trazar = pts => { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, radio, 6, true); }; return m; };
  linea(0xffd27a, .4, .011).trazar(Array.from({ length: 96 }, (_, i) => V(Math.cos(i / 48 * PI) * DL, 0, Math.sin(i / 48 * PI) * DL)));
  const orbita = linea(0x9fc4ff, .85, .02);
  const plano = new THREE.Mesh(new THREE.RingGeometry(RT + .3, DL, 96).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc866, transparent: true, opacity: .045, side: THREE.DoubleSide, depthWrite: false })); espacio.add(plano);
  for (const z of [DL, -DL]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({ color: C(2.2, 1.6, .5) })); m.position.set(0, 0, z); espacio.add(m); etiqueta('nodo', '#ffe0a0', .7, espacio).position.set(0, -.44, z); }
  const posLuna = (dia, nodo, v) => { const e = elongacion(dia) * RAD; return v.set(-DL * Math.cos(e), alturaLuna(latitud(dia, nodo)), DL * Math.sin(e)); };
  const pintarOrbita = () => orbita.trazar(Array.from({ length: 180 }, (_, i) => posLuna(i / 180 * SINODICO, val.nodo, V())));
  const flechaSol = etiqueta('luz →', '#ffd98a', .95, espacio); flechaSol.position.set(-10.6, -2.6, 0);

  // ——— Lo que se ve desde la Tierra ———
  const uI = { tipo: { value: 0 }, dx: { value: 0 }, dy: { value: 0 }, cob: { value: 0 }, el: { value: 0 }, t: tiempo, borde: { value: 0 } };
  const inserto = new THREE.Group(); espacio.add(inserto);
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: uI, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float tipo,dx,dy,cob,el,t;${GLSL_RUIDO}${GLSL_LUNA}
    float estr(vec2 p){vec3 g=vec3(floor(p*34.),1.);float r=h31(g);return r>.965?smoothstep(.4,0.,length(fract(p*34.)-.5))*(r-.965)*30.:0.;}
    void main(){float R=length(u);if(R>1.)discard;vec3 c;
      if(tipo>.5&&tipo<1.5){float rs=.3,k=rs/${R_SOL.toFixed(3)};float ds=length(vec2(dx,dy));float sep=max(0.,ds-${PARALAJE.toFixed(3)});vec2 o=ds>1e-5?vec2(-dx,dy)/ds*sep*k:vec2(0.);float rm=${R_LUNA.toFixed(3)}*k;
        float total=smoothstep(.965,.9995,cob);vec3 cielo=mix(vec3(.09,.28,.62)+.12*(1.-u.y),vec3(.008,.014,.045),pow(cob,3.));c=cielo+estr(u)*total;
        float a=atan(u.y,u.x);vec3 d=vec3(cos(a),sin(a),0.);float x=max(R-rs,0.);
        float cor=exp(-x*5.5)*.9+exp(-x*2.2)*smoothstep(.35,.85,fbm(d*3.6+vec3(0.,0.,x*1.4-t*.06)))*.75*(.5+fbm(d*13.+vec3(0.,0.,x*3.)));
        c+=total*vec3(.8,.88,1.)*cor*1.25*smoothstep(1.,.75,R);
        c+=(1.-total)*vec3(1.,.75,.4)*exp(-x*7.)*.5*(1.-cob*.6);
        float disco=smoothstep(rs+.006,rs-.006,R);c=mix(c,vec3(3.4,2.5,1.1)*(.55+.45*sqrt(max(0.,1.-R*R/(rs*rs)))),disco);
        float dm=length(u-o);float m=smoothstep(rm+.005,rm-.005,dm);c=mix(c,mix(cielo*.9,vec3(.004,.005,.01),smoothstep(.3,.9,cob)),m);
        c+=total*vec3(1.6,.4,.5)*smoothstep(.02,0.,abs(R-rs-.012))*smoothstep(.55,.85,vnoise(d*7.));
      }else{float rm=.56;vec2 q=u/rm;float r=length(q);c=mix(vec3(.004,.008,.028),vec3(.018,.035,.09),smoothstep(.4,-1.,u.y))+estr(u*1.1);
        vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));float ancho=.012;float dentro=smoothstep(1.+ancho,1.-ancho,r);
        if(tipo>1.5){vec2 a=vec2(dx,dy)+vec2(-q.x,q.y)*${R_LUNA.toFixed(3)};vec3 s=sombraLunar(a);vec3 l=colLuna(n)*(1.5+.6*n.z)*s;c=mix(c,l,dentro);c+=exp(-max(R-rm,0.)*9.)*mix(vec3(.25,.07,.03),vec3(.15,.17,.2),1.-cob)*(1.-dentro);}
        else{vec3 L=vec3(sin(el),0.,-cos(el));float luz=smoothstep(-.04,.16,dot(n,L));vec3 l=colLuna(n)*(luz*1.9+.028*(1.+cos(el)));c=mix(c,l,dentro);c+=vec3(.18,.2,.26)*exp(-max(R-rm,0.)*9.)*(1.-dentro)*(1.-cos(el))*.4;}
      }
      c=mix(c,vec3(.55,.68,.95),smoothstep(.965,.975,R)*smoothstep(1.,.99,R));gl_FragColor=vec4(c,smoothstep(1.,.99,R));}` }));
  cuadro.renderOrder = 40; cuadro.frustumCulled = false; inserto.add(cuadro);
  const pie = lienzo(640, 128, () => {}), pieM = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .42), new THREE.MeshBasicMaterial({ map: pie, transparent: true, depthTest: false, depthWrite: false }));
  pieM.position.y = -1.22; pieM.renderOrder = 41; pieM.frustumCulled = false; inserto.add(pieM);
  let textoPie = '';
  const escribirPie = (a, b) => { const k = a + b; if (k === textoPie) return; textoPie = k; const { g, c } = pie.userData; g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 10; g.fillStyle = '#fff'; g.font = '800 52px Figtree, system-ui, sans-serif'; g.fillText(a, 320, 38, 630); g.fillStyle = '#b9ccee'; g.font = '600 34px Figtree, system-ui, sans-serif'; g.fillText(b, 320, 96, 630); pie.needsUpdate = true; };

  // ══════════════════════════ COSTA ══════════════════════════
  const GLSL_RIZO = 'float rizo(vec2 p){return .16*sin(p.x*.31+sin(p.y*.17)*2.)*sin(p.y*.23+p.x*.11)+.07*sin(p.x*.9+p.y*.6+sin(p.y*.4))+.035*sin(p.x*2.3-p.y*1.7);}';
  const rizo = (x, z) => .16 * Math.sin(x * .31 + Math.sin(z * .17) * 2) * Math.sin(z * .23 + x * .11) + .07 * Math.sin(x * .9 + z * .6 + Math.sin(z * .4)) + .035 * Math.sin(x * 2.3 - z * 1.7);
  const fondoP = z => 3.15 - .172 * Math.max(0, z) - Math.max(0, z - 42) * .1;                          // Balboa: planicie de lodo
  const fondoC = z => z < 9 ? 1.15 - .16 * Math.max(0, z) : -.29 - Math.min(4.5, (z - 9) * .32);        // Colón: playa corta y mar hondo
  const H = (x, z, l = val.lugar) => (l === 'Balboa' ? fondoP(z) : fondoC(z)) + rizo(x, z) * (l === 'Balboa' ? 1 : .35);
  const orilla = (nivel, l = val.lugar) => { let z = 0; while (z < 70 && (l === 'Balboa' ? fondoP(z) : fondoC(z)) > nivel) z += .25; return z; };

  const dirSol = V(0, 1, 0), dirLuna = V(0, 1, 0);
  const uC = { sol: { value: dirSol }, lun: { value: dirLuna }, dia: { value: 1 }, ocaso: { value: 0 }, t: tiempo, nivel: { value: 0 }, colon: { value: 0 }, fase: { value: 0 }, luz: { value: V(0, 1, 0) } };
  const GLSL_CIELO = `uniform vec3 sol,lun;uniform float dia,ocaso,t,fase;
    vec3 cielo(vec3 d){float h=max(d.y,0.);vec3 az=mix(vec3(.006,.012,.04),vec3(.07,.25,.62),dia),hz=mix(vec3(.022,.036,.085),vec3(.55,.74,.88),dia);hz=mix(hz,vec3(1.25,.5,.18),ocaso*(.35+.65*pow(max(dot(normalize(d.xz),normalize(sol.xz+vec2(1e-4))),0.),3.)));
      vec3 c=mix(hz,az,pow(h,.5));float m=max(dot(d,sol),0.);c+=vec3(1.,.72,.4)*(pow(m,8.)*.14+pow(m,90.)*.35)*max(dia,ocaso)+vec3(7.,5.,3.)*smoothstep(.9995,.9998,m)*step(-.02,sol.y);
      if(d.y>.005){vec2 q=d.xz/(d.y+.1);float n=fbm(vec3(q*1.1+vec2(t*.01,0.),t*.006)),n2=fbm(vec3(q*3.,4.));float w=smoothstep(.5,.78,n*.75+n2*.3)*smoothstep(.01,.1,d.y);vec3 cn=mix(vec3(.018,.026,.05),mix(vec3(.72,.78,.86),vec3(1.25),smoothstep(.4,.8,n2)),dia);cn=mix(cn,vec3(1.4,.55,.28),ocaso*.75);c=mix(c,cn,w*.85);
        if(dia<.6){vec3 g=floor(d*190.);float r=h31(g);if(r>.994)c+=(1.-dia/.6)*(1.-w)*smoothstep(.45,0.,length(fract(d*190.)-.5))*(r-.994)*420.;}}
      return c;}`;
  const domo = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uC, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;${GLSL_RUIDO}${GLSL_CIELO}
      void main(){vec3 d=normalize(vW-cameraPosition);vec3 c=cielo(d);
        vec3 r=normalize(cross(vec3(0.,1.,0.),lun)),u=cross(lun,r);vec2 q=vec2(dot(d,r),dot(d,u))/.032;float rr=length(q);
        if(dot(d,lun)>0.&&lun.y>-.05){if(rr<1.){vec3 n=vec3(q,sqrt(1.-rr*rr));float l=smoothstep(-.05,.2,dot(n,vec3(-sin(fase),0.,-cos(fase))));vec3 cl=mix(vec3(.75,.74,.7),vec3(.35,.36,.4),smoothstep(.45,.62,fbm(n*2.1+3.)));c=mix(c,c+cl*(l*mix(2.,1.,dia)+.012),smoothstep(1.,.94,rr));}c+=vec3(.25,.3,.45)*exp(-max(rr-1.,0.)*1.6)*.22*(1.-cos(fase))*(1.-dia*.8)*step(1.,rr);}
        gl_FragColor=vec4(c,1.);}` }));
  domo.frustumCulled = false; domo.renderOrder = -10; costa.add(domo);

  const luz = new THREE.DirectionalLight(0xffffff, 2); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 140 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .06; luz.target.position.set(0, 0, 14);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a4a38, .8); costa.add(luz, luz.target, hemi);
  const entorno = esc.entorno({ arriba: 0x8fb8e8, abajo: 0x54483a, luces: [[-14, 12, -8, 8, 6, 0xfff0d8, 5], [12, 5, 8, 3, 9, 0xdcebff, 2.5]], fuerza: .8 });

  // ——— Fondo marino: lodo en el Pacífico, arena y coral en el Caribe ———
  const sueloM = lodo => {
    const m = std({ roughness: .9 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uN: uC.nivel, uT: tiempo });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uN,uT;\n${GLSL_RUIDO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float n=fbm(vec3(vW.xz*.22,1.)),n2=fbm(vec3(vW.xz*1.3,4.)),n3=vnoise(vec3(vW.xz*9.,0.));
          float canal=smoothstep(.1,.0,abs(fbm(vec3(vW.x*.16,vW.z*.045,7.))-.5));
          vec3 c=${lodo ? 'mix(vec3(.115,.082,.055),vec3(.25,.18,.115),smoothstep(.3,.7,n))*(.75+.5*n2);c=mix(c,vec3(.085,.062,.045),canal*.8);c=mix(c,vec3(.1,.14,.06),smoothstep(.6,.72,fbm(vec3(vW.xz*.45,9.)))*.7)' : 'mix(vec3(.66,.5,.28),vec3(.84,.69,.43),n2);c=mix(c,vec3(.13,.18,.11),smoothstep(.5,.66,fbm(vec3(vW.xz*.4,2.)))*smoothstep(10.,15.,vW.z))'};
          c*=.88+.24*n3;
          float seco=smoothstep(uN+.05,uN+1.5,vW.y+(n2-.5)*.7);float charco=(1.-seco)*smoothstep(.52,.62,fbm(vec3(vW.x*.5,vW.z*1.1,3.))+canal*.2);
          c*=mix(.62,1.,seco);diffuseColor.rgb=mix(c,c*.55,charco);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(${lodo ? '.34' : '.6'},.95,seco),.04,charco);`)
        .replace('#include <normal_fragment_maps>', `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float b=(fbm(vec3(vW.xz*2.2,0.))*.14+sin(vW.z*7.+fbm(vec3(vW.xz*.8,2.))*9.)*.012)*(1.-charco);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(b)*r1+dFdy(b)*r2));}`);
    };
    m.customProgramCacheKey = () => 'sombras-suelo' + lodo; return m;
  };
  const suelos = {};
  for (const l of ['Balboa', 'Colón']) {
    const g = new THREE.PlaneGeometry(150, 80, 230, 190).rotateX(-PI / 2).translate(0, 0, 39.5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i), l));
    g.computeVertexNormals(); suelos[l] = pon(g, sueloM(l === 'Balboa'), 0, 0, 0, costa, false);
  }

  // ——— El mar ———
  const uA = { ...uC };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(700, 340, 1, 1).rotateX(-PI / 2).translate(0, 0, 170), new THREE.ShaderMaterial({ transparent: true, uniforms: uA,
    vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;uniform float nivel,colon;uniform vec3 luz;${GLSL_RUIDO}${GLSL_CIELO}${GLSL_RIZO}
      float ola(vec2 p){return vnoise(vec3(p*.45+vec2(t*.1,-t*.45),t*.25))+.45*vnoise(vec3(p*1.4+vec2(-t*.3,-t*.5),t*.4))+.2*vnoise(vec3(p*3.7+vec2(0.,t*.6),t*.6));}
      float fondo(vec2 p){float z=p.y;if(colon>.5)return (z<9.?1.15-.16*max(z,0.):-.29-min(4.5,(z-9.)*.32))+rizo(p)*.35;return 3.15-.172*max(z,0.)-max(z-42.,0.)*.1+rizo(p);}
      void main(){vec2 p=vW.xz;float lejos=length(vW-cameraPosition);float hondo=(abs(p.x)<75.&&p.y<79.)?nivel-fondo(p):8.;if(hondo<0.)discard;
        float e=.16,h=ola(p),a=.16/(1.+lejos*.03)*smoothstep(0.,.5,hondo+.1);vec3 n=normalize(vec3((h-ola(p+vec2(e,0.)))*a/e,1.,(h-ola(p+vec2(0.,e)))*a/e));
        vec3 v=normalize(cameraPosition-vW),rf=reflect(-v,n);rf.y=abs(rf.y);float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);
        vec3 agua=colon>.5?mix(vec3(.08,.5,.46),vec3(.008,.11,.22),smoothstep(.2,3.5,hondo)):mix(vec3(.16,.16,.1),vec3(.018,.09,.11),smoothstep(.1,2.8,hondo));agua*=mix(.1,1.,dia)+ocaso*.15;
        vec3 c=mix(agua,cielo(rf),clamp(fr*1.25+.04,0.,1.));
        vec3 L=sol.y>0.?sol:lun;c+=(sol.y>0.?vec3(7.,5.,3.):vec3(1.1,1.3,1.7)*(1.-cos(fase))*.5)*pow(max(dot(rf,L),0.),260.);
        float ondaE=sin(hondo*22.-t*2.4+vnoise(vec3(p*.7,t*.3))*5.);float espuma=(smoothstep(.07,0.,hondo)*.75+smoothstep(.85,1.,ondaE)*smoothstep(.3,.04,hondo)*.55)*smoothstep(.42,.72,vnoise(vec3(p*3.,t*.8)));
        c=mix(c,vec3(.9,.94,.96)*(mix(.12,1.,dia)+ocaso*.2),clamp(espuma,0.,1.));
        float al=clamp(smoothstep(0.,colon>.5?1.6:.85,hondo)*.93+fr+espuma,.0,1.);
        c=mix(c,cielo(normalize(vec3(-v.x,.012,-v.z))),smoothstep(70.,320.,lejos));gl_FragColor=vec4(c,al);}` }));
  mar.renderOrder = 1; mar.frustumCulled = false; costa.add(mar);

  // ——— Malecón con muro marcado por la marea ———
  const piedra = std({ color: 0x9c917e, roughness: .92 });
  piedra.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
    vec2 q=vec2(vW.x*.9+step(.5,fract(vW.y*1.6))*.5,vW.y*3.2);float junta=max(smoothstep(.43,.5,abs(fract(q.x)-.5)),smoothstep(.38,.5,abs(fract(q.y)-.5)));
    diffuseColor.rgb*=.75+.5*h31(vec3(floor(q),2.))+.2*(fbm(vW*3.)-.5);diffuseColor.rgb*=1.-.45*junta;
    float marca=smoothstep(3.25,2.85,vW.y+(fbm(vW*1.7)-.5)*.6);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.35,.45,.28),marca);`); };
  const losas = lienzo(256, 256, (g, w, h) => { const R = azar(4); g.fillStyle = '#b5a48a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const v = 150 + R() * 45 | 0; g.fillStyle = `rgb(${v + 18},${v},${v - 24})`; g.fillRect(x * 64 + (y % 2) * 32 - 32, y * 32, 62, 30); if (y % 2 && !x) g.fillRect(224, y * 32, 32, 30); } for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},.08)`; g.fillRect(R() * w, R() * h, 2, 2); } });
  losas.wrapS = losas.wrapT = THREE.RepeatWrapping; losas.repeat.set(38, 10);
  const losaM = std({ map: losas, roughness: .9 });
  pon(new THREE.BoxGeometry(150, 6.4, 1), piedra, 0, 1.0, -.55);
  pon(new THREE.BoxGeometry(150, .3, 1.5), std({ color: 0xd8cfba, roughness: .8 }), 0, 4.33, -.65);
  pon(new THREE.BoxGeometry(150, 1, 40), losaM, 0, 3.62, -21);
  { const p = []; for (let x = -74; x <= 74; x += 1.4) p.push({ geo: new THREE.CylinderGeometry(.045, .06, .85, 6), m: matriz(x, 4.9, -.35) }); p.push({ geo: new THREE.BoxGeometry(150, .07, .09), m: matriz(0, 5.32, -.35) }); pon(unir(p), std({ color: 0x2d3a36, metalness: .5, roughness: .45 })); }
  const focos = [];
  for (const x of [-22, -11, 0, 11, 22]) { pon(new THREE.CylinderGeometry(.06, .1, 3.4, 8), std({ color: 0x2d3a36 }), x, 6.1, -1.6); const f = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), new THREE.MeshBasicMaterial({ color: C(3, 2.2, 1.2) })); f.position.set(x, 7.9, -1.6); costa.add(f); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xffc878, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); h.position.copy(f.position); h.scale.setScalar(2.6); costa.add(h); focos.push(f, h); }

  // ——— Muelle de madera con postes y algas ———
  const madera = std({ color: 0x8a6a48, roughness: .85 }), maderaO = std({ color: 0x55402c, roughness: .9 });
  const MX = -9.5; { const tablas = [], R = azar(5); for (let z = 0; z < 25; z += .5) tablas.push({ geo: new THREE.BoxGeometry(2.7, .14, .43), m: matriz(MX, 4.02, z + .2), color: new THREE.Color(0x9a7650).multiplyScalar(.7 + R() * .55) }); pon(unir(tablas), std({ vertexColors: true, roughness: .85 })); }
  for (let z = 2; z <= 25; z += 3.8) for (const s of [-1.15, 1.15]) { pon(new THREE.CylinderGeometry(.17, .2, 10, 9), maderaO, MX + s, -.9, z); pon(new THREE.CylinderGeometry(.215, .23, 5.6, 9), std({ color: 0x314127, roughness: .6 }), MX + s, -2.8 + .2, z); pon(new THREE.CylinderGeometry(.08, .08, .6, 8), maderaO, MX + s, 4.4, z); }

  // ——— Regla de mareas ———
  const RX = 2.4, RZ = 19;
  const regla = lienzo(256, 2048, (g, w, h) => { g.fillStyle = '#f3efe0'; g.fillRect(0, 0, w, h); const Y = m => h - (m + 3.6) / 7.6 * h; for (let m = -3; m <= 3; m++) { g.fillStyle = m % 2 ? '#c0311f' : '#17375e'; g.fillRect(0, Y(m) - 6, 110, 12); g.font = '800 96px Figtree, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText((m > 0 ? '+' : '') + m, w - 8, Y(m) - 4); for (let k = 1; k < 4; k++) g.fillRect(0, Y(m + k / 4) - 3, k === 2 ? 76 : 46, 6); } g.font = '700 64px Figtree, system-ui, sans-serif'; g.fillStyle = '#17375e'; g.textAlign = 'center'; g.fillText('m', w / 2, Y(3.65)); });
  pon(new THREE.CylinderGeometry(.14, .17, 12, 10), maderaO, RX, -2, RZ + .18);
  const tabla = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 7.6), new THREE.MeshStandardMaterial({ map: regla, roughness: .6, emissiveMap: regla, emissive: 0xffffff, emissiveIntensity: .18 })); tabla.position.set(RX, .2, RZ); tabla.rotation.y = PI; costa.add(tabla);
  const flotador = new THREE.Mesh(new THREE.TorusGeometry(.75, .11, 10, 28).rotateX(PI / 2), std({ color: 0xff6a1c, roughness: .4, emissive: 0x662000 })); flotador.position.set(RX, 0, RZ); flotador.castShadow = true; costa.add(flotador);

  // ——— Pangas (botes de pescadores) ———
  const casco = color => {
    const P = [], Col = [], I = [], NU = 20, NV = 10, c = new THREE.Color(), base = new THREE.Color(color);
    for (let i = 0; i <= NU; i++) { const u = i / NU, x = (u - .5) * 3.6, w = .68 * Math.pow(Math.sin(PI * (.12 + u * .88)), .7) * (u > .97 ? .1 : 1); for (let j = 0; j <= NV; j++) { const a = j / NV * PI, y = -.55 * Math.pow(Math.sin(a), .8) + .25 * Math.pow(Math.max(0, u - .6) / .4, 2), z = Math.cos(a) * w; P.push(x, y, z); const alto = y > -.12; c.copy(alto ? new THREE.Color(0xf1ece0) : base); if (y < -.45) c.set(0x5a2418); Col.push(c.r, c.g, c.b); if (i < NU && j < NV) { const q = i * (NV + 1) + j; I.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Col, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const botes = [[-4, 12, .5, 0x1f6fb0], [7, 16, -.7, 0xc23a2a], [-2.5, 25, 2.2, 0x2f8a55], [12.5, 27, .2, 0xe0a21a], [-16, 20, -1.2, 0x7a3a8a], [6.5, 34, 1.4, 0x147a7a], [15, 11, 1.9, 0x2a4c9a], [-20, 33, .8, 0xc86a1c]].map(([x, z, rumbo, color], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); costa.add(g); const inc = new THREE.Group(); g.add(inc); g.rotation.y = rumbo;
    pon(casco(color), std({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }), 0, 0, 0, inc);
    for (const bx of [-.9, 0, .8]) pon(new THREE.BoxGeometry(.22, .07, 1.1), madera, bx, -.06, 0, inc);
    pon(new THREE.BoxGeometry(.3, .4, .26), std({ color: 0x30353b, metalness: .6 }), -1.85, .05, 0, inc);
    if (i % 3 === 0) { pon(new THREE.CylinderGeometry(.03, .04, 1.5, 6), maderaO, .3, .5, 0, inc); pon(new THREE.PlaneGeometry(.55, .32), std({ color: 0xd21034, side: THREE.DoubleSide }), .58, 1.1, 0, inc); }
    return { g, inc, x, z, f: i * 1.7 };
  });

  // ——— Personas ———
  const persona = (camisa, pant, sombrero) => {
    const g = new THREE.Group(), piel = std({ color: [0x8a5a3c, 0xb57e58, 0x6a422c][Math.abs(camisa) % 3], roughness: .7 }), torso = new THREE.Group(); torso.position.y = .86; g.add(torso);
    pon(new THREE.LatheGeometry([[0, -.03], [.135, 0], [.15, .1], [.128, .22], [.165, .4], [.2, .53], [.17, .62], [.075, .68], [0, .69]].map(([r, y]) => new THREE.Vector2(r, y)), 16), std({ color: camisa, roughness: .8 }), 0, 0, 0, torso).scale.z = .72; pon(new THREE.CylinderGeometry(.06, .07, .12, 8), piel, 0, .72, 0, torso); pon(new THREE.SphereGeometry(.16, 16, 12), piel, 0, .85, 0, torso);
    if (sombrero) { pon(new THREE.CylinderGeometry(.3, .3, .03, 18), std({ color: 0xe8d59a }), 0, .95, 0, torso); pon(new THREE.CylinderGeometry(.13, .16, .15, 14), std({ color: 0xe8d59a }), 0, 1.03, 0, torso); }
    else pon(new THREE.SphereGeometry(.17, 14, 10, 0, PI * 2, 0, PI * .55), std({ color: 0x1c140f }), 0, .88, -.01, torso);
    const brazos = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .25, .55, 0); torso.add(b); pon(new THREE.CapsuleGeometry(.05, .42, 3, 8), piel, 0, -.25, 0, b); pon(new THREE.CapsuleGeometry(.066, .12, 3, 8), std({ color: camisa, roughness: .8 }), 0, -.07, 0, b); pon(new THREE.SphereGeometry(.065, 10, 8), piel, 0, -.52, 0, b); return b; });
    const piernas = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .11, .86, 0); g.add(b); pon(new THREE.CapsuleGeometry(.085, .66, 3, 8), std({ color: pant, roughness: .85 }), 0, -.43, 0, b); pon(new THREE.SphereGeometry(.09, 10, 8), std({ color: 0x2a1e16, roughness: .8 }), 0, -.82, .05, b).scale.set(.95, .55, 1.6); return b; });
    g.userData = { torso, brazos, piernas }; return g;
  };
  const paseantes = [[-6, 0xd23c2c, 0x243a5c, 0, .7], [4, 0x2c8ad2, 0x3a3a3a, 1, -.55], [9, 0xf2c230, 0x5a4a38, 0, .45], [-16, 0x3ca05a, 0x22303c, 1, .6], [15, 0xe8e4da, 0x384a6a, 0, -.8]].map(([x, c, p, s, v], i) => { const g = persona(c, p, s); g.position.set(x, 4.12, -1.5 - (i % 2) * .9); costa.add(g); return { g, v, x0: x, f: i * 2 }; });
  const cubeta = std({ color: 0x2a78c8, roughness: .5 });
  const mariscadores = [[5.2, 1.5, 0xe8632a], [8.5, 4, 0x8ad0e0], [-5.5, 3, 0xd84c8a], [12, 7, 0xf2e06a]].map(([x, atras, c], i) => { const g = persona(c, 0x2a3440, 1); costa.add(g); pon(new THREE.CylinderGeometry(.17, .13, .3, 12), cubeta, .42, .15, .3, g); return { g, x, atras, z: 6 + i * 3, f: i * 2.3 }; });
  // Garzas en la orilla y pelícanos
  const garzaG = (() => { const p = [{ geo: new THREE.SphereGeometry(.2, 12, 8), m: matriz(0, .55, 0, 0, 0, 0, .8, .8, 1.5), color: 0xffffff }, { geo: new THREE.CylinderGeometry(.035, .045, .42, 6), m: matriz(0, .78, .26, .45), color: 0xffffff }, { geo: new THREE.SphereGeometry(.08, 10, 8), m: matriz(0, .98, .36), color: 0xffffff }, { geo: new THREE.ConeGeometry(.03, .22, 6), m: matriz(0, .97, .52, PI / 2), color: 0xe8a020 }]; for (const s of [-.07, .07]) p.push({ geo: new THREE.CylinderGeometry(.015, .015, .45, 5), m: matriz(s, .22, 0), color: 0x2a2a2a }); return unir(p); })();
  const garzas = instancias(garzaG, std({ vertexColors: true, roughness: .6 }), 16, () => {}); garzas.frustumCulled = false; costa.add(garzas);
  const alaG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .25, 0, 0, -.2, 1.5, 0, -.15, 0, 0, .25, 1.5, 0, -.15, .8, 0, .2], 3)); g.computeVertexNormals(); return g; })();
  const plumaM = std({ color: 0x6a5a4c, side: THREE.DoubleSide, roughness: .7 });
  const pelicanos = [0, 1, 2, 3, 4].map(i => { const g = new THREE.Group(); costa.add(g); pon(new THREE.SphereGeometry(.22, 10, 8), plumaM, 0, 0, 0, g, false).scale.set(.8, .8, 2); pon(new THREE.ConeGeometry(.07, .6, 7).rotateX(PI / 2), std({ color: 0xd8a83a }), 0, .02, .68, g, false); const alas = [1, -1].map(s => { const a = new THREE.Mesh(alaG, plumaM); a.scale.x = s; g.add(a); return a; }); return { g, alas, i }; });
  // Piedras junto al muro
  { const R = azar(12), roca = new THREE.DodecahedronGeometry(1, 0); const m = instancias(roca, std({ color: 0x5c564c, roughness: .9, flatShading: true }), 170, (i, mm) => { const x = (R() - .5) * 90, z = .2 + R() * R() * 3.5, s = .18 + R() * .5; return mm.copy(matriz(x, fondoP(z) - .1, z, R() * 3, R() * 3, R() * 3, s, s * .7, s)); }); costa.add(m); var piedras = m; }

  // Conchas y cangrejos en el lodo (o en la arena)
  const conchas = instancias(new THREE.SphereGeometry(1, 7, 5, 0, PI * 2, 0, PI / 2), std({ roughness: .55 }), 700, () => {}, { sombra: false }); const cangrejos = instancias((() => { const q = [{ geo: new THREE.SphereGeometry(.13, 10, 6), m: matriz(0, .07, 0, 0, 0, 0, 1.3, .6, 1), color: 0xd8521e }]; for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) q.push({ geo: new THREE.BoxGeometry(.16, .025, .025), m: matriz(s * .2, .04, -.07 + k * .07, 0, 0, -s * .5), color: 0xb03a10 }); q.push({ geo: new THREE.SphereGeometry(.06, 8, 6), m: matriz(s * .13, .1, .15), color: 0xff7a30 }); } return unir(q); })(), std({ vertexColors: true, roughness: .45 }), 40, () => {}); conchas.frustumCulled = cangrejos.frustumCulled = false; costa.add(conchas, cangrejos);
  const bichos = Array.from({ length: 40 }, (_, i) => { const R = azar(100 + i); return [(R() - .5) * 34, 3 + R() * 24, R() * 6.3]; });
  const sembrar = () => { const R = azar(44), c = new THREE.Color(); for (let i = 0; i < conchas.count; i++) { const x = (R() - .5) * 56, z = 2 + R() * 34, k = .04 + R() * R() * .13; conchas.setMatrixAt(i, matriz(x, H(x, z) - .005, z, (R() - .5) * .6, R() * 6, (R() - .5) * .6, k, k * .45, k * .75)); conchas.setColorAt(i, c.set([0xe8dcc8, 0xb09078, 0x8a7a6a, 0xd8c0a0, 0x5a5048][Math.floor(R() * 5)])); } conchas.instanceMatrix.needsUpdate = conchas.instanceColor.needsUpdate = true; };

  // ——— Horizonte ———
  const ciudad = new THREE.Group(), caribe = new THREE.Group(); costa.add(ciudad, caribe);
  const ventanas = lienzo(128, 256, (g, w, h) => { const R = azar(3); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 11) if (R() < .42) { g.fillStyle = R() < .8 ? '#ffd890' : '#bfe4ff'; g.fillRect(x, y, 6, 5); } });
  const fachada = lienzo(128, 256, (g, w, h) => { g.fillStyle = '#eef2f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#50708c'; for (let y = 4; y < h; y += 10) g.fillRect(0, y, w, 6); g.fillStyle = '#dfe6ea'; for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 4, h); });
  const torreM = [0x9fb4c4, 0xd8d2c4, 0x6f8ea6, 0xc4c9cc].map(c => std({ color: c, map: fachada, roughness: .35, metalness: .45, emissive: 0xffffff, emissiveMap: ventanas, emissiveIntensity: 0 }));
  { const R = azar(21); for (let i = 0; i < 38; i++) { const x = -112 + i * 2.2 + R() * 2, z = 92 + R() * 22 - Math.abs(i - 19) * .2, h = 7 + R() * R() * 24 * (1 - Math.abs(i - 19) / 24), w = 1.6 + R() * 1.4; const m = pon(new THREE.BoxGeometry(w, h, w), torreM[i % 4], x + 128, h / 2 - .5, z, ciudad, false); if (R() < .4) pon(new THREE.ConeGeometry(w * .6, 2.4, 4).rotateY(PI / 4), torreM[(i + 1) % 4], m.position.x, h + .7, z, ciudad, false); } }
  const verdeM = detallar(std({ color: 0x35622c, roughness: 1 }), { escala: 9, color2: 0x1c3a1c, contraste: 2.4, relieve: .06 });
  const loma = (x, z, rx, ry, rz, padre, mat = verdeM) => { const g = new THREE.SphereGeometry(1, 72, 40), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 2.2 + x, v.y * 2.2, v.z * 2.2, 4) * .5 + fbm(v.x * 9, v.y * 9 + x, v.z * 9, 3) * .14); // el pie baja recto hasta el fondo del mar: con marea baja la isla ya no flota
      if (v.y < 0) { const a = Math.min(1, -v.y * 6), h = Math.max(.35, Math.hypot(v.x, v.z)), k = 1 + (Math.max(1, .98 / h) - 1) * a; p.setXYZ(i, v.x * k, -a * 6 / ry, v.z * k); } else p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const m = pon(g, mat, x, -.6, z, padre, false); m.scale.set(rx, ry, rz); return m; };
  loma(-62, 78, 24, 10, 14, ciudad); loma(-88, 88, 24, 6, 12, ciudad); loma(74, 104, 60, 2.6, 14, ciudad);
  for (const [x, z, r, h] of [[-26, 190, 20, 9], [14, 240, 12, 5], [40, 210, 7, 3]]) loma(x, z, r, h, r * .6, costa, std({ color: 0x47686a, roughness: 1 }));
  pon(new THREE.CylinderGeometry(.12, .16, 8, 8), std({ color: 0xdddddd }), -62, 11.5, 78, ciudad, false);
  { const t = lienzo(96, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 64); g.fillStyle = '#d21034'; g.fillRect(48, 0, 48, 32); g.fillStyle = '#072357'; g.fillRect(0, 32, 48, 32); g.font = '26px serif'; g.textAlign = 'center'; g.fillText('★', 24, 25); g.fillStyle = '#d21034'; g.fillText('★', 72, 57); }); pon(new THREE.PlaneGeometry(3.6, 2.4), std({ map: t, side: THREE.DoubleSide }), -60.1, 13.7, 78, ciudad, false); }
  // Colón: puerto, grúas, faro y palmeras
  loma(-52, 70, 26, 8, 16, caribe); loma(66, 96, 44, 4, 16, caribe);
  const rojoG = std({ color: 0xd0521e, roughness: .6 });
  for (let i = 0; i < 4; i++) { const x = 30 + i * 11, z = 82; for (const s of [-2, 2]) pon(new THREE.BoxGeometry(.5, 12, .5), rojoG, x + s, 5.5, z, caribe, false); pon(new THREE.BoxGeometry(5, .7, .7), rojoG, x, 11.5, z, caribe, false); pon(new THREE.BoxGeometry(.6, .6, 13), rojoG, x, 12.2, z - 4, caribe, false); }
  { const R = azar(8), cols = [0xb23a2a, 0x1f5f94, 0x2f7d55, 0xd08a1e, 0x7b8288]; const m = instancias(new THREE.BoxGeometry(3, 1.2, 1.4), std({ roughness: .6 }), 90, (i, mm) => mm.copy(matriz(26 + (i % 15) * 3.1, .6 + Math.floor(i / 30) * 1.25, 86 + Math.floor(i / 15) % 2 * 1.6)), { sombra: false }); colorear(m, (i, c) => c.set(cols[Math.floor(R() * 5)])); caribe.add(m); }
  pon(new THREE.CylinderGeometry(.6, 1, 8, 12), std({ color: 0xf2efe6 }), -42, 8, 66, caribe, false); pon(new THREE.CylinderGeometry(.75, .75, 1.1, 12), std({ color: 0xb23a2a, emissive: 0xffc060, emissiveIntensity: .8 }), -42, 12.5, 66, caribe, false);
  { const hojas = []; for (let k = 0; k < 9; k++) { const q = new THREE.PlaneGeometry(.7, 3, 1, 7).rotateX(-PI / 2).translate(0, 0, 1.5), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / 3; p.setY(i, Math.sin(t * 2.4) * .8 - t * t * .75); p.setX(i, p.getX(i) * (1 - t * t * .8)); } q.computeVertexNormals(); hojas.push({ geo: q, m: matriz(0, 0, 0, 0, k * PI / 4.5 + (k % 2) * .2, 0), color: k % 2 ? 0x3f8a2a : 0x5ba233 }); }
    const g = unir(hojas), m = std({ vertexColors: true, roughness: .6, side: THREE.DoubleSide });
    for (const [x, z, h, i] of [[-17, -2.5, 5, .12], [-14, -4, 3.8, -.1], [18, -2, 5.4, -.12], [23, -4, 4.2, .08], [-26, -3, 4.6, .1], [29, -2.5, 4, .05]]) { const t = pon(new THREE.CylinderGeometry(.14, .22, h, 8), maderaO, x, 4.1 + h / 2, z); t.rotation.z = i; pon(g, m, x - Math.sin(i) * h / 2, 4.1 + h, z); } }

  // ══════════════════════════ Interfaz ══════════════════════════
  const CAM = {
    eclipses: { inicio: { pos: [-3, 8.5, 23], mira: [-3, -.2, 0], fov: 39, ampMax: 2.2 }, tierra: { pos: [-5.4, 2.4, 5], mira: [0, .2, 0], fov: 36 }, luna: { pos: [-9, 3, 12], mira: [0, 0, 0], fov: 40 }, costa: null },
    mareas: { inicio: { pos: [15, 14, -11], mira: [-1, -.5, 16], fov: 44, ampMax: 1.4 }, costa: { pos: [8.5, 7.5, 1.5], mira: [0, .3, 20], fov: 48 } }
  };
  const camaras = { inicio: {}, luna: {}, tierra: {}, costa: {} };
  const vestirCamaras = () => { const m = val.vista === 'mareas'; Object.assign(camaras.inicio, CAM[val.vista].inicio); Object.assign(camaras.luna, CAM.eclipses.luna); Object.assign(camaras.tierra, CAM.eclipses.tierra); Object.assign(camaras.costa, CAM.mareas.costa); camaras.inicio.ampMax = m ? 1.4 : 2.2; };
  let avisoSol = false, avisoEscala = false, sonado = 0, ubicar = true;
  function vestir() {
    const m = val.vista === 'mareas';
    espacio.visible = !m; costa.visible = m; vestirCamaras();
    escena.environment = m ? entorno : null; escena.fog = m ? new THREE.Fog(0xbdd6e4, 90, 330) : null;
    esc.camara.far = 700; esc.bloom.strength = m ? .3 : .55; esc.dof.uniforms.uAp.value = 0; esc.fin.uniforms.uExp.value = 1; esc.sol = null;
    esc.lims = m ? { phMax: 1.5, dMin: 8, dMax: 60 } : { phMax: 2.6, dMin: 5, dMax: 50 };
    const l = val.lugar === 'Balboa'; suelos.Balboa.visible = l; suelos['Colón'].visible = !l; ciudad.visible = l; caribe.visible = !l; piedras.visible = l; uC.colon.value = l ? 0 : 1; sembrar(); ubicar = true;
  }
  const eventos = () => {
    const antes = E; E = eclipse(val.dia, val.nodo);
    if (E.tipo !== antes.tipo) {
      if (E.tipo === 'solar') { audio.efecto('logro'); avisar(avisoSol ? 'Eclipse de Sol: la sombra de la Luna toca la Tierra.' : 'Eclipse de Sol. ¡Nunca mires al Sol directamente, ni con gafas oscuras! Solo con filtros certificados o proyectado.', 7); avisoSol = true; }
      else if (E.tipo === 'lunar') { audio.efecto('logro'); avisar('Eclipse de Luna: la Luna entra en la sombra de la Tierra y se ve rojiza.', 5); }
    }
  };
  vestir(); pintarOrbita();

  const grafica = {
    get titulo() { return val.vista === 'mareas' ? 'Marea durante el día (m)' : 'Altura de la Luna sobre la eclíptica (°)'; },
    get leyenda() { return val.vista === 'mareas' ? [['Balboa', '#ffb04a'], ['Colón', '#4ad0c0']] : [['Luna', '#9fc4ff'], ['zona de eclipse', '#6a4cff']]; },
    dibujar(g, w, h) {
      const x0 = 24, W = w - x0 - 6, cy = h / 2 - 4; g.font = '600 10px Figtree, system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.65)'; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1;
      const m = val.vista === 'mareas', max = m ? 3.4 : 5.6, Y = v => cy - v / max * (h / 2 - 12), ancho = m ? 24 : SINODICO;
      for (const v of m ? [-3, 0, 3] : [-5.1, 0, 5.1]) { g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(w - 6, Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(String(v), x0 - 4, Y(v) + 3); }
      const curva = (f, color, gr) => { g.strokeStyle = color; g.lineWidth = gr; g.beginPath(); for (let i = 0; i <= 120; i++) { const k = i / 120 * ancho; i ? g.lineTo(x0 + i / 120 * W, Y(f(k))) : g.moveTo(x0, Y(f(k))); } g.stroke(); };
      let px, py;
      if (m) { for (const [l, c] of [['Balboa', '#ffb04a'], ['Colón', '#4ad0c0']]) curva(k => marea(val.dia, k, l), c, l === val.lugar ? 2.4 : 1.2); px = x0 + hora / 24 * W; py = Y(marea(val.dia, hora, val.lugar)); for (const k of [0, 6, 12, 18, 24]) { g.textAlign = 'center'; g.fillText(k + ' h', lim(x0 + k / 24 * W, x0 + 6, w - 12), h - 2); } }
      else { g.fillStyle = 'rgba(106,76,255,.35)'; for (const c of [0, .5, 1]) { const xa = x0 + c * W - W * .025; g.fillRect(Math.max(x0, xa), Y(1.47), Math.min(xa + W * .05, w - 6) - Math.max(x0, xa), Y(-1.47) - Y(1.47)); } curva(k => latitud(k, val.nodo), '#9fc4ff', 2); px = x0 + val.dia / SINODICO * W; py = Y(latitud(val.dia, val.nodo)); g.fillStyle = 'rgba(255,255,255,.65)'; for (const [k, n] of [[0, 'nueva'], [.5, 'llena'], [1, 'nueva']]) { g.textAlign = 'center'; g.fillText(n, lim(x0 + k * W, x0 + 14, w - 20), h - 2); } }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill();
    }
  };
  const horaTxt = () => `${String(Math.floor(hora)).padStart(2, '0')}:${String(Math.floor(hora % 1 * 60 / 10) * 10).padStart(2, '0')}`;
  const textoEclipse = () => E.tipo === 'solar' ? (E.cobertura > .999 ? 'Eclipse total de Sol' : 'Eclipse parcial de Sol') : E.tipo === 'lunar' ? (E.cobertura > .999 ? 'Eclipse total de Luna' : 'Eclipse parcial de Luna') : E.penumbral ? 'Eclipse penumbral (apenas se nota)' : '';

  const mL = V(), tmp = V();
  let amp = 0;
  return {
    ambiente: 'molecular', valores: val, camaras, grafica,
    get puntos() {
      const costaP = { id: 'costa', n: 'Costa', cam: 'costa', p: () => val.vista === 'mareas' ? [RX, 3.7, RZ] : marca.getWorldPosition(V()).toArray() };
      if (val.vista === 'mareas') return [costaP, { id: 'luna', n: 'Luna', cam: 'costa', p: () => tmp.copy(dirLuna).multiplyScalar(60).add(camara.position).toArray() }, { id: 'sol', n: 'Sol', cam: 'inicio', p: () => tmp.copy(dirSol).multiplyScalar(60).add(camara.position).toArray() }];
      return [{ id: 'sol', n: 'Sol', cam: 'inicio', p: [-13, 2.2, 0] }, { id: 'luna', n: 'Luna', cam: 'luna', p: () => [luna.position.x, luna.position.y + RL + .15, luna.position.z] },
        { id: 'umbra', n: 'Umbra', cam: 'tierra', p: [4.2, .2, .6] }, { id: 'penumbra', n: 'Penumbra', cam: 'tierra', p: [4.2, -1.8, .6] }, costaP];
    },
    controles: [
      { id: 'vista', t: 'o', n: 'Vista', op: [['eclipses', 'Eclipses'], ['mareas', 'Mareas']] },
      { id: 'dia', t: 'r', n: 'Día de la lunación', min: 0, max: 29.5, paso: .05, d: 1 },
      { id: 'nodo', t: 'r', n: 'Alineación de la órbita (nodo)', min: 0, max: 1, paso: .01, pct: 1 },
      { id: 'lugar', t: 'o', n: 'Puerto (mareas)', op: [['Balboa', 'Balboa'], ['Colón', 'Colón']] }
    ],
    poner(k, v) {
      // imán suave en luna nueva y llena: la ventana real de un eclipse es de horas y el deslizador abarca un mes
      if (k === 'dia') for (const q of [0, 14.75, 29.5]) if (Math.abs(v - q) < .22) { v = q; break; }
      if (k === 'vista') { if (v !== 'eclipses' && v !== 'mareas') return; const cambia = val.vista !== v; val.vista = v; vestir(); audio.efecto('toque'); if (cambia) { esc.ir(camaras.inicio, true); esc.fin.uniforms.uFade.value = 0; } return true; }
      if (k === 'lugar') { if (!PUERTOS[v]) return; val.lugar = v; vestir(); audio.efecto('gota'); if (val.vista !== 'mareas') avisar('Cambia a la vista de mareas para ver la costa.', 3); return; }
      val[k] = v; eventos();
      if (k === 'nodo') pintarOrbita();
      if (!avisoEscala && val.vista === 'eclipses') { avisoEscala = true; if (!E.tipo) avisar('Los tamaños, las distancias y la inclinación no están a escala.', 4); }
      if (performance.now() - sonado > 180) { sonado = performance.now(); audio.efecto('toque'); }
    },
    estado() {
      return { vista: val.vista, dia: val.dia, nodo: val.nodo, fase: nombreFase(val.dia), eclipse: E.tipo, cobertura: +E.cobertura.toFixed(3), marea: +marea(val.dia, hora, val.lugar).toFixed(2), amplitud: +amplitud(val.dia, val.lugar).toFixed(2), viva: viva(val.dia), lugar: val.lugar, hora: +hora.toFixed(2) };
    },
    lecturas() {
      if (val.vista === 'mareas') { const m = marea(val.dia, hora, val.lugar); return [['Puerto', PUERTOS[val.lugar].n], ['Hora', horaTxt()], ['Nivel del agua', `${m >= 0 ? '+' : '−'}${fmt(Math.abs(m), 1)} m`], ['Ahora', tendencia(val.dia, hora, val.lugar) > 0 ? 'subiendo' : 'bajando'], ['Entre pleamar y bajamar', `≈ ${fmt(amplitud(val.dia, val.lugar), 1)} m`], ['Fase', nombreFase(val.dia)], ['Tipo de marea', viva(val.dia) ? 'viva (Sol y Luna alineados)' : Math.cos(2 * elongacion(val.dia) * RAD) < -.5 ? 'muerta (en ángulo recto)' : 'intermedia']]; }
      return [['Fase', nombreFase(val.dia)], ['Eclipse', textoEclipse() || 'no hay'], ['Cobertura', E.tipo ? `${Math.round(E.cobertura * 100)} % del ${E.tipo === 'solar' ? 'Sol' : 'disco lunar'}` : '—'], ['Luna sobre la eclíptica', `${fmt(latitud(val.dia, val.nodo), 1)}°`], ['Seguridad', 'nunca mires al Sol']];
    },
    tocar(ray) {
      if (val.vista !== 'eclipses') return;
      if (ray.intersectObject(luna).length) { audio.efecto('toque'); return 'luna'; } if (ray.intersectObject(sol).length) { audio.efecto('toque'); return 'sol'; }
    },
    alIr(c) {
      const v = c === 'costa' ? 'mareas' : c === 'luna' || c === 'tierra' ? 'eclipses' : null;
      if (v && v !== val.vista) { val.vista = v; vestir(); esc.fin.uniforms.uFade.value = 0; refrescar(); }
    },
    sueloCamara: p => val.vista === 'mareas' ? (p.z < 0 ? 5.5 : Math.max(H(lim(p.x, -74, 74), p.z), marea(val.dia, hora, val.lugar)) + 1.2) : -99,
    tick(dt, t) {
      tiempo.value = t; hora = (hora + dt * .8) % 24;
      if (val.vista === 'eclipses') {
        posLuna(val.dia, val.nodo, mL); luna.position.copy(mL); luna.lookAt(0, mL.y, 0);
        const el = elongacion(val.dia), llena = Math.abs(el - 180) < 90;
        uL.uDx.value = llena ? E.dx : 0; uL.uDy.value = latitud(val.dia, val.nodo); uL.uLlena.value = llena ? 1 : 0;
        uT.luna.value.copy(mL); giro.rotation.y = (hora - 12) * 15 * RAD + 80 * RAD + PI;
        sombraLuna.position.copy(mL); const L = mL.x < -1 ? -mL.x - .6 : 2.6; uMoon.scale.x = pMoon.scale.x = L;
        corona.quaternion.copy(camara.quaternion);
        // Vista desde la Tierra: pequeña en una esquina, grande en la cámara «luna»
        const grande = esc.toma === camaras.luna ? 1 : 0; amp += (grande - amp) * (1 - Math.exp(-dt * 4));
        const d = 4, alto = Math.tan(camara.fov * RAD / 2) * d, ancho = alto * camara.aspect, vertical = camara.aspect < 1.1;
        const r = mez(Math.min(alto * .3, ancho * .3), Math.min(alto * .68, ancho * .8), amp);
        inserto.position.set(vertical ? 0 : mez(Math.min(ancho - r * 1.12, alto * 1.15), 0, amp), mez(alto * (vertical ? .52 : .52), alto * .06, amp), -d).applyQuaternion(camara.quaternion).add(camara.position);
        inserto.quaternion.copy(camara.quaternion); inserto.scale.setScalar(r);
        const tipo = E.tipo === 'solar' || el < 14 || el > 346 ? 1 : E.tipo === 'lunar' || Math.abs(el - 180) < 14 ? 2 : 0;
        // lejos del eclipse se dibuja la fase; cerca de la luna nueva se ve el Sol con la Luna a su lado
        uI.tipo.value = tipo; uI.el.value = el * RAD; uI.cob.value = E.cobertura; uI.dx.value = tipo === 1 ? ((el + 180) % 360) - 180 : tipo === 2 ? el - 180 : 0; uI.dy.value = latitud(val.dia, val.nodo);
        escribirPie(textoEclipse() || nombreFase(val.dia), E.tipo === 'solar' ? 'Así se ve desde la Tierra (en la franja central)' : tipo === 1 ? 'El Sol, visto con filtro seguro' : 'Así se ve desde la Tierra');
      } else {
        const nivel = marea(val.dia, hora, val.lugar), el = elongacion(val.dia + hora / 24) * RAD;
        uC.nivel.value = nivel; mar.position.y = nivel; flotador.position.y = nivel + .03;
        // El Sol sale por la izquierda y se pone por la derecha; la Luna va detrás según su fase
        const aS = (hora - 6) / 12 * PI, aL = aS - el;
        dirSol.set(Math.cos(aS) * .85, Math.sin(aS) * .8, .5 + .1 * Math.sin(aS)).normalize(); dirLuna.set(Math.cos(aL) * .6, Math.sin(aL) * .42, .75).normalize(); uC.fase.value = el;
        const dia = suave(-.12, .22, dirSol.y), ocaso = Math.max(0, 1 - Math.abs(dirSol.y - .04) / .24);
        uC.dia.value = dia; uC.ocaso.value = ocaso;
        const deDia = dirSol.y > -.03, fuente = deDia ? dirSol : dirLuna;
        luz.position.set(fuente.x * 50, Math.max(.16, fuente.y) * 60, 14 + (fuente.z - .95) * 45);
        luz.color.setRGB(1, mez(1, .66, ocaso), mez(.94, .42, ocaso)); if (!deDia) luz.color.setRGB(.5, .64, 1);
        luz.intensity = deDia ? .35 + 2.5 * suave(0, .35, dirSol.y) : .75 * suave(-.1, .2, dirLuna.y) + .3; uC.luz.value.copy(fuente);
        hemi.intensity = .95 + ocaso * .35; hemi.color.setRGB(mez(.4, .75, dia), mez(.52, .85, dia), mez(.9, 1, dia)); hemi.groundColor.setRGB(mez(.14, .35, dia), mez(.15, .29, dia), mez(.22, .22, dia)); escena.environmentIntensity = .25 + .45 * dia; esc.fin.uniforms.uExp.value = 1 + .25 * (1 - dia) + ocaso * .12;
        escena.fog.color.setRGB(mez(.02, .5, dia) + ocaso * .35, mez(.035, .68, dia) + ocaso * .1, mez(.08, .8, dia));
        const noche = 1 - dia; for (const f of focos) f.visible = noche > .45; for (const m of torreM) m.emissiveIntensity = noche * 1.2;
        // Botes: flotan o quedan varados en el fondo
        for (const b of botes) { const f = H(b.x, b.z) + .45, flota = nivel - .02 > f, y = Math.max(nivel + .18 + Math.sin(t * 1.4 + b.f) * .05, f + .05); b.g.position.y = y; b.inc.rotation.x += ((flota ? Math.sin(t * 1.1 + b.f) * .06 : .3 * Math.sign(Math.sin(b.f + 1))) - b.inc.rotation.x) * (1 - Math.exp(-dt * 4)); b.inc.rotation.z = flota ? Math.sin(t * .9 + b.f) * .03 : 0; }
        const zo = orilla(nivel);
        bichos.forEach(([x, z, f], i) => { const px = x + Math.sin(t * .6 + f) * .5 + Math.sin(t * 2.1 + f * 3) * .07, y = H(px, z); cangrejos.setMatrixAt(i, y > nivel + .03 ? matriz(px, y, z, 0, f, 0) : matriz(0, -99, 0)); }); cangrejos.instanceMatrix.needsUpdate = true;
        paseantes.forEach(p => { const x = ((p.x0 + p.v * t + 30) % 60 + 60) % 60 - 30, k = Math.sin(t * 5 * Math.abs(p.v) + p.f) * .45; p.g.position.x = x; p.g.rotation.y = p.v > 0 ? PI / 2 : -PI / 2; p.g.userData.piernas.forEach((q, i) => q.rotation.x = i ? k : -k); p.g.userData.brazos.forEach((q, i) => q.rotation.x = i ? -k * .7 : k * .7); });
        // Los mariscadores trabajan en el lodo descubierto y se retiran cuando sube el agua
        mariscadores.forEach(m => { const meta = lim(Math.min(zo - 1 - m.atras * .4, 7 + m.atras * 3.4), 1.2, 32), antes = ubicar ? meta : m.z; m.z = antes + lim(meta - antes, -dt * 5, dt * 2.5); const anda = Math.abs(m.z - antes) / Math.max(dt, 1e-3) > .4, k = anda ? Math.sin(t * 6 + m.f) * .5 : 0; const agacha = anda ? 0 : suave(-.2, .7, Math.sin(t * .8 + m.f)); m.g.position.set(m.x, H(m.x, m.z), m.z); m.g.rotation.y = anda ? (meta < antes ? PI : 0) : m.f; m.g.userData.torso.rotation.x = agacha * 1.15; m.g.userData.brazos.forEach((q, i) => q.rotation.x = anda ? (i ? -k : k) : -agacha * .5); m.g.userData.piernas.forEach((q, i) => q.rotation.x = i ? k : -k); });
        ubicar = false;
        for (let i = 0; i < garzas.count; i++) { const x = -19 + i * 2.6 + Math.sin(i * 7.3) * 1.4, z = Math.max(1.5, zo - .6 - (i % 4) * .8 + Math.sin(i * 3.1) * .5), pica = Math.max(0, Math.sin(t * 1.7 + i * 2)) ** 6; garzas.setMatrixAt(i, matriz(x, Math.max(H(x, z), nivel - .18), z, pica * .7, (i % 2 ? 1 : -1) * PI / 2 + Math.sin(i * 5) * .7, 0, .85)); } garzas.instanceMatrix.needsUpdate = true;
        for (const p of pelicanos) { const a = t * .13 + p.i * .22; p.g.position.set(Math.cos(a) * 24 - 2 + p.i * .8, 8.5 + Math.sin(t * .5 + p.i) * .6 + p.i * .25, 30 + Math.sin(a) * 15); p.g.rotation.y = Math.atan2(-Math.sin(a) * 24, Math.cos(a) * 15); const f = Math.sin(t * 3.4 + p.i) * .35 * suave(-.2, .5, Math.sin(t * .7 + p.i)); p.alas[0].rotation.z = f; p.alas[1].rotation.z = -f; }
      }
    }
  };
}
