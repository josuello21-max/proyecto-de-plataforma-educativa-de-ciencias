// Un ciclón tropical visto desde el espacio sobre el Atlántico y cortado por la mitad para ver cómo respira.
// Tamaño, altura de las nubes y velocidad de giro están exagerados; los números salen de js/modelos/huracan.js.
import { azar, lim, mez, suave, fmt, lienzo, tubo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { cielo } from '../motor/cielo.js';
import { inicial, ciclon, etapa, TMAR_MIN, LAT_MIN, CIZALLA_MAX, INICIAL } from '../modelos/huracan.js';

export async function precargar(base) { const r = await fetch(base + 'tierra-110m.json'); if (!r.ok) throw new Error('tierra-110m ' + r.status); return r.json(); }

const RAD = Math.PI / 180, R = 10, LON = -57, AMAX = .68;

/** Mapa equirrectangular: R = tierra firme, G = aguas someras junto a la costa. */
function mapaTierra(topo) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform, arcos = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const W = 2048, H = 1024, lz = f => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); f(g); return [c, g.getImageData(0, 0, W, H).data]; };
  const [tierra, T] = lz(g => { g.fillStyle = '#fff'; g.beginPath(); for (const geo of topo.objects.land.geometries ?? [topo.objects.land]) for (const pol of geo.type === 'MultiPolygon' ? geo.arcs : [geo.arcs]) for (const anillo of pol) { let primero = true, antes = 0; for (const i of anillo) for (let [lon, lat] of i < 0 ? arcos[~i].slice().reverse() : arcos[i]) { if (!primero && lat > -60) while (Math.abs(lon - antes) > 180) lon += lon < antes ? 360 : -360; antes = lon; const x = (lon + 180) / 360 * W, y = (90 - lat) / 180 * H; primero ? g.moveTo(x, y) : g.lineTo(x, y); primero = false; } g.closePath(); } g.fill('evenodd'); });
  const [, G] = lz(g => { g.filter = 'blur(6px)'; g.drawImage(tierra, 0, 0); });
  return lienzo(W, H, g => { const im = g.createImageData(W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = T[i]; d[i + 1] = G[i]; d[i + 3] = 255; } g.putImageData(im, 0, 0); }, { color: false });
}

export function crear({ THREE, escena, esc, audio, datos, avisar, refrescar }) {
  const A = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const val = { ...inicial(), corte: false };
  esc.camara.far = 600; esc.bloom.strength = .22; esc.bloom.radius = .6; esc.bloom.threshold = 1.15; esc.dof.uniforms.uAp.value = 0; esc.fin.uniforms.uVin.value = .42; esc.fin.uniforms.uSat.value = 1.1;
  const dirSol = V(-.62, .42, .66).normalize();
  const vG = new THREE.Group(), vC = new THREE.Group(); escena.add(vG, vC); vC.visible = false;

  // ——— Ruido en textura (repetible) ———
  const tex2 = (() => {
    const N = 256, d = new Uint8Array(N * N * 4), campo = () => { const capas = [8, 16, 32, 64].map(f => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = A(); return { f, g }; });
      return (x, y) => { let s = 0, a = .53; for (const { f, g } of capas) { const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0; let fx = u - i, fy = v - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const i1 = (i + 1) % f, j1 = (j + 1) % f; s += a * mez(mez(g[i + f * j], g[i1 + f * j], fx), mez(g[i + f * j1], g[i1 + f * j1], fx), fy); a *= .5; } return s; }; };
    const a = campo(), b = campo(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = lim(a(x, y) * 255, 0, 255); d[k + 1] = lim(b(x, y) * 255, 0, 255); d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  (esc.basura ??= []).push(tex2);

  // ═════ Vista desde el espacio ═════
  const U = { ruido: { value: tex2 }, t: { value: 0 }, fase: { value: 0 }, org: { value: 1 }, Rs: { value: .27 }, ojo: { value: .03 }, I: { value: .5 }, cizalla: { value: .2 }, frio: { value: 0 }, sol: { value: dirSol } };
  // densidad y altura de las nubes en coordenadas tangentes (radianes): x hacia el este, y hacia el norte
  const NUBES = /* glsl */`uniform sampler2D ruido;uniform float t,fase,org,Rs,ojo,I,cizalla,frio;
    float nubes(vec2 p,out float alt){
      float r=length(p),th=atan(p.y,p.x),lr=log(max(r,.006));
      // los brazos son espirales logarítmicas que giran en sentido antihorario (hemisferio norte)
      float psi=th+1.5*lr-fase,u=psi/6.2831853;
      float n1=textureLod(ruido,vec2(u*3.,lr*.42),LOD).r,n2=textureLod(ruido,vec2(u*9.,lr*1.35+.3),LOD).g,n4=textureLod(ruido,vec2(u*23.,lr*3.6),LOD).r;
      float ang=fase*1.25-min(r,.3)*3.;float ca=cos(ang),sa=sin(ang);vec2 q=mat2(ca,-sa,sa,ca)*p;
      float n3=textureLod(ruido,q*5.5,LOD).g,n5=textureLod(ruido,q*17.,LOD).r;
      float x=r/Rs;
      float nucleo=exp(-pow(x/(.34+.1*I),2.4));
      float brazo=.5+.5*cos(psi*2.+(n1-.5)*4.),brazo2=.5+.5*cos(psi*5.+(n2-.5)*5.+1.);
      float banda=smoothstep(1.3,.4,x)*smoothstep(.34,.86,brazo*.62+brazo2*.24+(n2-.5)*1.1+(n1-.5)*.5+(n4-.5)*.5);
      float d=nucleo*1.25+banda*(.9+(n5-.5)*1.3+(n3-.5)*.5)+((n3-.5)*.8+(n5-.5)*.5+(n4-.5)*.18)*smoothstep(1.45,.3,x)*(1.-nucleo*.7);
      d*=smoothstep(1.55,.85,x+(n3-.5)*.5);
      float hueco=smoothstep(ojo*.72,ojo*1.18,r+(n5-.5)*ojo*.5);
      float tieneOjo=step(.001,ojo);
      d*=mix(1.,hueco,tieneOjo);
      float pared=exp(-pow((r-ojo*1.75)/(ojo*.85+.001),2.))*tieneOjo;
      alt=(clamp(d,0.,1.2)*.09+nucleo*.16+pared*.135+banda*.07*n3+(n5-.5)*.022*clamp(d,0.,1.))*mix(1.,hueco,tieneOjo);
      // cúmulos sueltos cuando no hay organización
      vec2 s=p+vec2(t*.0016,0.);float m1=textureLod(ruido,s*2.6,LOD).r,m2=textureLod(ruido,s*8.+.4,LOD).g,m3=textureLod(ruido,s*14.,LOD).r;
      float grumo=smoothstep(.47,.72,m1*.5+m2*.3+m3*.2+exp(-r*r*45.)*.12)*smoothstep(.34,.1,r+(m2-.5)*.18)*(1.-.45*frio);
      float dd=mix(grumo,clamp(d,0.,1.2),org);alt=mix(grumo*.07*(.7+.6*m2)*(1.-.7*frio),alt,org);
      // alisios: nubes pequeñas alrededor
      float al=smoothstep(.6,.8,m1*.35+m2*.4+m3*.35)*smoothstep(Rs*.9,Rs*1.6,r)*.55;
      dd=max(dd,al);alt=max(alt,al*.025);
      return clamp(dd,0.,1.);}`;
  const ATM = /* glsl */`vec3 tangente(vec3 n){return normalize(cross(vec3(0.,1.,0.),n));}`;

  const globo = new THREE.Group(); globo.rotation.order = 'XYZ'; vG.add(globo);
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 120), new THREE.ShaderMaterial({
    uniforms: { ...U, mapa: { value: mapaTierra(datos) } },
    vertexShader: 'varying vec3 o,n,w;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `#define LOD 1.
uniform sampler2D mapa;uniform vec3 sol;varying vec3 o,n,w;${GLSL_RUIDO}${NUBES}${ATM}
    void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w),oo=normalize(o);
      vec2 uv=vec2(atan(oo.x,oo.z)/6.2831853+.5,.5+asin(clamp(oo.y,-1.,1.))/3.14159265);vec3 m=texture2D(mapa,uv).rgb;float lat=degrees(asin(clamp(oo.y,-1.,1.)));
      float f=fbm(oo*11.),f2=fbm(oo*43.),f3=vnoise(oo*170.);
      float tierra=smoothstep(.35,.65,m.r+(f3-.5)*.3+(f2-.5)*.2);
      vec3 mar=mix(vec3(.002,.016,.062),vec3(.004,.04,.11),smoothstep(.3,.7,f));mar=mix(mar,vec3(.008,.16,.2),smoothstep(.04,.5,m.g));
      vec3 suelo=mix(vec3(.012,.052,.014),vec3(.065,.11,.026),smoothstep(.35,.65,f));suelo=mix(suelo,vec3(.23,.16,.07),smoothstep(.55,.75,f2+f*.35-.2));suelo*=.65+f3*.7;
      suelo=mix(suelo,vec3(.16,.13,.09),smoothstep(30.,55.,abs(lat)));
      vec3 c=mix(mar,suelo,tierra);
      vec3 E=tangente(N),Nn=cross(N,E);vec2 st=vec2(dot(sol,E),dot(sol,Nn));
      float a0;float cerca=smoothstep(.55,.75,N.z);float sombra=cerca>0.?nubes(N.xy+st*.022,a0)*cerca:0.;
      float d=dot(N,sol);float dia=smoothstep(-.12,.3,d);
      vec3 col=c*(dia*2.4*max(d,.1)+.05)*(1.-.62*sombra);
      float br=max(dot(reflect(-sol,N),v),0.);col+=vec3(1.,.8,.55)*(pow(br,60.)*.55+pow(br,8.)*.05)*(1.-tierra)*(1.-sombra)*dia*(.7+f3*.6);
      // nubes lejanas, fuera de la tormenta
      vec3 p=oo*5.;float g=fbm(p+fbm(p*1.7)*1.6+vec3(t*.004,0.,0.));float lejos=smoothstep(.55,.82,g)*(1.-smoothstep(.72,.92,N.z))*.75;
      col=mix(col,vec3(.85,.89,.97)*(dia*max(d,.1)*1.5+.04),lejos);
      float fr=pow(1.-max(dot(N,v),0.),2.2);col=mix(col,vec3(.16,.42,1.)*(.08+dia*1.1),fr*.85);
      gl_FragColor=vec4(col,1.);}` }));
  globo.add(tierra);

  // manto de nubes con relieve sobre el casquete que mira a la cámara
  const casquete = (nr, nt) => { const pos = [], idx = []; for (let i = 0; i <= nr; i++) { const r = AMAX * (i / nr) ** 1.3; for (let j = 0; j <= nt; j++) { const a = j / nt * Math.PI * 2; pos.push(r * Math.cos(a), r * Math.sin(a), 0); } } for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const p = i * (nt + 1) + j, q = p + nt + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 0, R), R); return g; };
  const ESF = 'vec3 esf(vec2 p,float h){float r=length(p);vec2 d=r>1e-5?p/r:vec2(0.);return vec3(d*sin(r),cos(r))*(' + R.toFixed(1) + '+h);}';
  const manto = new THREE.Mesh(casquete(150, 220), new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: U,
    vertexShader: `#define LOD 2.6
${NUBES}${ESF}varying vec2 p;varying vec3 w;void main(){p=position.xy;float a;float d=nubes(p,a);w=esf(p,.03+a*1.65);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `#define LOD 0.
uniform vec3 sol;varying vec2 p;varying vec3 w;${NUBES}${ATM}
    void main(){float a,ax,ay,as_;float d=nubes(p,a);float alfa=smoothstep(.03,.62,d);alfa*=1.-smoothstep(AMX*.86,AMX,length(p));if(alfa<.004)discard;
      const float e=.0045;nubes(p+vec2(e,0.),ax);nubes(p+vec2(0.,e),ay);
      vec3 n=normalize(w),E=tangente(n),Nn=cross(n,E);
      vec3 N=normalize(n-(E*(ax-a)+Nn*(ay-a))*(1.9/(e*${R.toFixed(1)}))*.8);
      vec2 st=vec2(dot(sol,E),dot(sol,Nn));nubes(p+st*.012,as_);float sombra=clamp((as_-a)*13.,0.,1.);
      float luz=clamp(dot(N,sol)*.78+.22,0.,1.)*(1.-.65*sombra);
      vec3 c=mix(vec3(.085,.125,.23),vec3(1.22,1.17,1.1),pow(luz,1.35));
      c*=.72+.28*smoothstep(0.,.75,d)+a*.5;
      c*=smoothstep(-.15,.35,dot(n,sol))*.95+.05;
      c+=vec3(1.,.55,.3)*pow(clamp(1.-abs(dot(n,sol)),0.,1.),3.)*.15;
      float fr=pow(1.-max(dot(n,normalize(cameraPosition-w)),0.),2.5);c=mix(c,vec3(.25,.5,1.),fr*.6);
      gl_FragColor=vec4(c,alfa*.98);}`.replace(/AMX/g, AMAX.toFixed(2)) }));
  manto.frustumCulled = false; manto.renderOrder = 1; vG.add(manto);
  // velo de cirros de la salida en altura
  const velo = new THREE.Mesh(casquete(60, 160), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `${ESF}uniform float Rs,cizalla;varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(esf(p,.5*exp(-dot(p,p)/(Rs*Rs))+.16),1.);}`,
    fragmentShader: `uniform sampler2D ruido;uniform vec3 sol;uniform float fase,org,Rs,ojo,cizalla;varying vec2 p;
    void main(){vec2 q=p-vec2(cizalla*.13,cizalla*.03);q.x/=1.+cizalla*.9;float r=length(q),lr=log(max(r,.006)),psi=atan(q.y,q.x)+1.05*lr-fase*.7,u=psi/6.2831853;
      float n=texture2D(ruido,vec2(u*7.,lr*.55)).r,m=texture2D(ruido,vec2(u*19.,lr*1.4+.2)).g;float x=r/Rs;
      float a=smoothstep(.46,.8,n*.65+m*.45)*smoothstep(1.7,.75,x)*smoothstep(.22,.8,x)*org*.34;
      vec3 k=vec3(sin(p.x),sin(p.y),cos(length(p)));float l=clamp(dot(k,sol),0.,1.);gl_FragColor=vec4(vec3(.75,.84,1.)*(.25+l*1.05),a*smoothstep(.68,.55,length(p)));}` }));
  velo.frustumCulled = false; velo.renderOrder = 2; vG.add(velo);
  const aire = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 96, 64), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: 'uniform vec3 sol;varying vec3 n,w;void main(){vec3 v=normalize(w-cameraPosition);float k=clamp(dot(v,normalize(n))/.34,0.,1.);float d=smoothstep(-.35,.5,dot(normalize(n),sol));gl_FragColor=vec4(vec3(.2,.5,1.4)*pow(k,2.6)*(.1+d*1.25),1.);}' }));
  vG.add(aire);
  const estrellas = cielo({ cenit: 0x010208, horizonte: 0x02030a, sol: [0, -1, -.4], colSol: 0x000000, nubes: 0, radio: 300, estrellas: 1.2 }); vG.add(estrellas);

  // ═════ El corte ═════
  const domoC = cielo({ cenit: 0x0b2c5e, horizonte: 0x8fb8d8, sol: [-.6, .35, .35], colSol: 0xffe2b0, nubes: 0, radio: 300 }); vC.add(domoC);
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
  const uC = { ruido: { value: ruido3 }, fase: U.fase, t: U.t, org: U.org, I: U.I, re: { value: 1.4 }, ciz: U.cizalla, frio: U.frio, sst: { value: val.tmar } };
  const vol = new THREE.Mesh(new THREE.BoxGeometry(30, 7.6, 12).translate(0, 3.85, -6), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: uC,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp sampler3D;varying vec3 vW;uniform sampler3D ruido;uniform float fase,t,org,I,re,ciz,frio;${GLSL_RUIDO}
    float dens(vec3 p){float y=p.y;p.x-=ciz*max(y-2.,0.)*1.5*(.4+.6*(1.-org));float r=length(p.xz),th=atan(-p.z,p.x);
      // giro antihorario visto desde arriba
      float a=th-fase*1.1+min(r,8.)*.16;vec3 q=vec3(cos(a)*r,y,sin(a)*r);
      float n=texture(ruido,q*.115).r,m=texture(ruido,q*.37+.3).r,f=texture(ruido,q*.9).r;float rui=(n-.5)*2.4+(m-.5)*1.4+(f-.5)*.7;
      float d=0.;
      // pared del ojo: se inclina hacia fuera con la altura, como un estadio
      float ri=re*(.75+.11*y+.012*y*y),ancho=1.5+I*.7;
      float pared=min(min(r-ri,ri+ancho+y*.06-r)*2.2,(5.7+I*.9-y)*1.4);
      // bandas de lluvia en espiral
      float psi=th+1.7*log(max(r,.5))-fase;
      float anillo=max(1.-abs(r-re-4.4-sin(psi*2.)*.7)/1.05,1.-abs(r-re-8.6-sin(psi*2.+2.)*.8)/.95);
      float alto=3.9-smoothstep(4.,13.,r)*1.1+I;
      float banda=min(anillo*1.9,(alto-y+(n-.5)*3.)*.9);
      // techo de nubes altas que sale hacia fuera
      float yt=5.55+I*.7-smoothstep(re+2.,13.,r)*.35;float techo=min(1.-abs(y-yt)/(.62-smoothstep(6.,13.,r)*.3),min((r-ri-.5)*1.5,(13.2-r)*.4))*.95;
      // capa baja
      float baja=min(1.-abs(y-1.35)/.45,min(r-ri,(12.-r)*.4))*.55;
      float s=max(max(pared,banda),max(techo,baja));
      d=clamp(s*1.5+rui*(.75+.25*smoothstep(1.,4.,y)),0.,1.)*org;
      // sin organización: cúmulos dispersos
      float g=texture(ruido,q*.085+vec3(t*.004,0.,0.)).r*.7+m*.3;float alt2=mix(3.8,1.9,frio);
      float cu=clamp((g-.56)*9.,0.,1.)*clamp((alt2-y+(n-.5)*3.)*1.2,0.,1.)*smoothstep(11.,3.,r);
      d=mix(cu,d,smoothstep(0.,1.,org));
      return d*smoothstep(.95,1.5,y+(f-.5)*.35)*smoothstep(14.6,12.5,r);}
    void main(){vec3 ro=cameraPosition,rd=normalize(vW-ro),inv=1./rd;vec3 mn=vec3(-15.,.5,-12.),mx=vec3(15.,7.7,0.);
      vec3 a=(mn-ro)*inv,b=(mx-ro)*inv,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));if(t1<=t0)discard;
      // en la cara del corte se ve la sección exacta
      vec3 col=vec3(0.);float alfa=0.;
      if(ro.z>0.&&rd.z<0.){float tc=-ro.z/rd.z;vec3 p=ro+rd*tc;if(abs(tc-t0)<.01){float d=dens(p);if(d>.01){float d2=dens(p+vec3(-.35,.55,0.));vec3 c=mix(vec3(.16,.23,.38),vec3(.93,.95,1.),clamp(1.-d2*.8+p.y*.05,0.,1.));c*=.72+.28*smoothstep(1.,5.,p.y);alfa=smoothstep(.02,.5,d)*.93;col=c*alfa;}}}
      float paso=max((t1-t0)/60.,.14),s=t0+paso*h31(vec3(gl_FragCoord.xy,1.));
      for(int i=0;i<66;i++){if(s>t1||alfa>.97)break;vec3 p=ro+rd*s;float d=dens(p);
        if(d>.01){float d2=dens(p+vec3(-.5,.75,.35)),d3=dens(p+vec3(-1.3,1.9,.8));float luz=exp(-d2*1.7-d3*1.5);
          vec3 c=mix(vec3(.11,.16,.29),vec3(1.12,1.07,1.02),luz)*(.68+.32*smoothstep(1.,5.,p.y));
          c*=mix(1.,.72,smoothstep(0.,6.,-p.z));
          float k=(1.-exp(-d*paso*2.4))*(1.-alfa);col+=c*k;alfa+=k;}
        s+=paso;}
      if(alfa<.004)discard;gl_FragColor=vec4(col/alfa,alfa);}` }));
  vol.frustumCulled = false; vol.renderOrder = 2; vC.add(vol);

  // el océano: superficie rizada y su corte con la capa cálida
  const marM = new THREE.ShaderMaterial({ uniforms: uC,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float t,fase,I,org,sst;varying vec3 w;${GLSL_RUIDO}
    float ola(vec2 p){float r=length(p),a=atan(-p.y,p.x)-fase*.8+r*.12;vec2 q=vec2(cos(a),sin(a))*r;return vnoise(vec3(q*1.3,t*.8))*.6+vnoise(vec3(q*3.4,t*1.4))*.3+vnoise(vec3(p*8.,t*2.))*.1;}
    void main(){vec2 p=w.xz;float e=.08,o=ola(p),k=.08+I*.14;vec3 n=normalize(vec3(-(ola(p+vec2(e,0.))-o)/e*k,1.,-(ola(p+vec2(0.,e))-o)/e*k));vec3 v=normalize(cameraPosition-w),s=normalize(vec3(-.6,.5,.4));
      float fr=.04+.96*pow(1.-max(dot(n,v),0.),4.);float calor=smoothstep(23.,31.,sst);
      vec3 c=mix(vec3(.004,.045,.11),vec3(.008,.16,.18),calor);c=mix(c,vec3(.35,.55,.75),fr*.75);
      c+=vec3(1.,.8,.5)*pow(max(dot(reflect(-s,n),v),0.),90.)*1.6;
      float r=length(p);float sombra=smoothstep(13.,8.,r)*org*.55;c*=1.-sombra*(.6+.4*vnoise(vec3(p*.5,t*.1)));
      c=mix(c,vec3(.75,.85,.9),smoothstep(.62,.86,o)*I*org*smoothstep(11.,2.,r)*.75);
      c=mix(c,vec3(.27,.46,.65),smoothstep(18.,105.,length(w-cameraPosition)));gl_FragColor=vec4(c,1.);}` });
  const superficie = new THREE.Mesh(new THREE.PlaneGeometry(240, 120, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -60), marM); vC.add(superficie);
  const hondo = new THREE.Mesh(new THREE.PlaneGeometry(240, 30).translate(0, -15, 0), new THREE.ShaderMaterial({ uniforms: uC,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float t,sst;varying vec3 w;${GLSL_RUIDO}
    void main(){float prof=-w.y;float n=fbm(vec3(w.x*.35,w.y*1.4,t*.15));
      float capa=.35+max(sst-22.,0.)*.2;vec3 tibia=sst<${TMAR_MIN.toFixed(1)}?mix(vec3(.01,.12,.28),vec3(.02,.3,.35),smoothstep(22.,26.5,sst)):mix(vec3(.5,.2,.035),vec3(.75,.14,.025),smoothstep(26.5,31.,sst));
      vec3 frio=mix(vec3(.008,.07,.17),vec3(.001,.01,.035),smoothstep(1.,7.,prof));
      vec3 c=mix(tibia,frio,smoothstep(capa*.35,capa*1.3,prof+(n-.5)*.9));
      c+=vec3(.03,.1,.14)*smoothstep(.55,.8,fbm(vec3(w.x*1.4-w.y,w.y*.2,t*.25)))*exp(-prof*.5);
      c+=vec3(.5,.75,.85)*smoothstep(.07,0.,prof)*.8;gl_FragColor=vec4(c,1.);}` })); vC.add(hondo);

  // ——— Corrientes de aire dibujadas en el plano del corte ———
  const NP = 520, fP = new Float32Array(NP * 3), fC = new Float32Array(NP * 3), fS = new Float32Array(NP), parts = Array.from({ length: NP }, (_, i) => ({ s: A(), k: i % 10 < 6 ? 0 : i % 10 < 7 ? 1 : i % 10 < 9 ? 2 : 3, lado: A() < .5 ? -1 : 1, j: A() - .5 }));
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fP, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fC, 3)); fg.setAttribute('s', new THREE.BufferAttribute(fS, 1));
  const uAlto = { value: 540 };
  const flujo = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { H: uAlto },
    vertexShader: 'attribute vec3 color;attribute float s;uniform float H;varying vec3 c;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=s*H/-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*mix(1.,.28,smoothstep(.28,.4,d)),smoothstep(.5,.4,d));}' })); flujo.frustumCulled = false; flujo.renderOrder = 6; vC.add(flujo);
  // recorrido principal: entra junto al mar, sube por la pared y sale arriba
  const pared = (y, re) => re * (.75 + .11 * y + .012 * y * y) + .7;
  const camino = (u, re, techo) => { // u de 0 a 1 → [r, y]
    if (u < .45) { const k = u / .45; return [mez(13, pared(.55, re) + .6, k), .42 + .15 * suave(.8, 1, k)]; }
    if (u < .7) { const k = (u - .45) / .25, y = mez(.57, techo, k); return [pared(y, re) + .6 * (1 - suave(0, .3, k)), y]; }
    const k = (u - .7) / .3; return [mez(pared(techo, re), 13.4, k), techo + Math.sin(k * 2.4) * .45];
  };
  const banda = (u, re) => { const r0 = re + 4.4; return u < .35 ? [mez(r0 + 1.6, r0 + .2, u / .35), .6] : [r0 + .2 - suave(.75, 1, u) * .8 + (u - .35) * .6, mez(.6, 3.9, (u - .35) / .65)]; };
  const NF = 90, guias = [];
  for (const lado of [-1, 1]) for (const [tipo, col] of [['pared', 0xffb050], ['banda', 0xffd890], ['ojo', 0x8fd0ff]]) {
    const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthTest: false, depthWrite: false }), malla = new THREE.Mesh(new THREE.BufferGeometry(), m), punta = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 12), m);
    malla.renderOrder = punta.renderOrder = 5; vC.add(malla, punta); guias.push({ lado, tipo, malla, punta });
  }
  const trazarGuias = (re, techo) => {
    for (const g of guias) {
      const pts = []; for (let i = 0; i <= NF; i++) { const u = i / NF, [r, y] = g.tipo === 'pared' ? camino(u * .97, re, techo) : g.tipo === 'banda' ? banda(u, re) : [re * .3, mez(techo - .2, 1.2, u)]; pts.push([g.lado * r, y, .12]); }
      g.malla.geometry.dispose(); g.malla.geometry = tubo(pts, .045, 90, 6);
      const a = V(...pts[NF]), b = V(...pts[NF - 4]); g.punta.position.copy(a); g.punta.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize());
    }
  };
  // lluvia
  const NL = 700, lP = new Float32Array(NL * 6), lluviaD = Array.from({ length: NL }, () => ({ x: (A() - .5) * 2, y: A(), z: -A() * 1.5 + .05, k: A() < .6 ? 0 : 1, lado: A() < .5 ? -1 : 1 }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lP, 3));
  const lluvia = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xbcd8ff, transparent: true, opacity: .42, depthWrite: false })); lluvia.frustumCulled = false; lluvia.renderOrder = 4; vC.add(lluvia);

  // rótulos
  const etiqueta = (color, alto = .84) => { const tex = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; let antes = ''; s.escribe = txt => { if (txt === antes) return; antes = txt; const { g } = tex.userData; g.clearRect(0, 0, 512, 112); g.font = '800 46px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.min(508, g.measureText(txt).width + 52); g.fillStyle = 'rgba(6,18,36,.82)'; g.beginPath(); g.roundRect(256 - w / 2, 14, w, 84, 42); g.fill(); g.fillStyle = color; g.fillText(txt, 256, 58, 490); tex.needsUpdate = true; }; vC.add(s); return s; };
  const eOjo = etiqueta('#bfe4ff'), ePared = etiqueta('#ffffff'), eBanda = etiqueta('#ffffff'), eEntra = etiqueta('#ffc070'), eSale = etiqueta('#dceaff'), eMar = etiqueta('#ffd0a0'), eGiro = etiqueta('#c8f0d0', .9);
  eOjo.escribe('ojo: el aire baja'); ePared.escribe('pared del ojo'); eBanda.escribe('banda de lluvia'); eEntra.escribe('entra aire cálido y húmedo'); eSale.escribe('sale aire arriba');

  // ═════ Estado ═════
  let c = ciclon(val), vis = { org: 0, V: c.viento, Rs: .27, ojo: .03, ciz: val.cizalla, frio: 0, lat: val.lat, re: 1.4 }, fase = .6, antesEtapa = '', dibujadoRe = -1, dibujadoT = -1;
  const objetivos = () => { const I = lim((c.viento - 40) / 230, 0, 1); return { org: c.motivo ? 0 : suave(42, 115, c.viento), V: c.viento, Rs: .235 + .1 * I, ojo: c.ojo ? .017 + c.ojo * .00045 : 0, ciz: val.cizalla, frio: val.tmar < TMAR_MIN ? suave(TMAR_MIN, 23, val.tmar) * .6 + .4 : 0, lat: val.lat, re: .75 + (c.ojo || 45) * .016 }; };
  Object.assign(vis, objetivos());
  const camaras = {
    inicio: { pos: [0, -3.6, 20.4], mira: [0, -.15, 9.6], fov: 44, ampMax: 2.1 }, ojo: { pos: [.4, -1.75, 12.9], mira: [0, -.05, 10.1], fov: 40 },
    corte: { pos: [0, 6.8, 24.5], mira: [0, 2, 0], get fov() { return esc.w < esc.h ? 56 : 40; }, ampMax: 2.3 }, costa: { pos: [3.4, -9.5, 17.3], mira: [-.2, -.9, 8.8], fov: 44 }
  };
  const ver = corte => {
    val.corte = corte; vG.visible = !corte; vC.visible = corte;
    esc.lims = corte ? { phMin: .7, phMax: 1.62, dMax: 55 } : { phMin: .35, phMax: 2.75, dMin: 2.2, dMax: 34 };
    esc.fin.uniforms.uVin.value = corte ? .34 : .42; esc.bloom.strength = corte ? .16 : .22;
  };
  ver(false);

  const poneVisual = () => {
    const I = lim((vis.V - 40) / 230, 0, 1);
    U.org.value = vis.org; U.I.value = I; U.Rs.value = vis.Rs; U.ojo.value = vis.ojo * suave(.5, 1, vis.org); U.cizalla.value = vis.ciz; U.frio.value = vis.frio; uC.re.value = vis.re; uC.sst.value = val.tmar;
    globo.rotation.set(vis.lat * RAD, -LON * RAD, 0);
    return I;
  };
  poneVisual();

  const revisar = () => {
    c = ciclon(val); const et = c.motivo || etapa(c) + (c.categoria ? ' ' + c.categoria : '');
    if (antesEtapa && et !== antesEtapa) {
      if (c.motivo === 'agua fría') avisar(`Con el mar a ${fmt(val.tmar, 1)} °C no hay evaporación suficiente: hacen falta al menos ${fmt(TMAR_MIN, 1)} °C.`, 5);
      else if (c.motivo === 'sin giro') avisar('Casi en el ecuador la fuerza de Coriolis es muy débil: las nubes no logran girar.', 5);
      else if (c.motivo === 'cizalla') avisar('El viento cambia mucho con la altura (cizalla) y descabeza las nubes.', 5);
      else if (c.categoria) { avisar(`Huracán categoría ${c.categoria}: vientos de ${fmt(c.viento, 0)} km/h.`, 4); audio.efecto('logro'); }
    }
    antesEtapa = et;
  };
  revisar();
  let contado = false;
  const explicar = () => { if (!contado) { contado = true; avisar('Para verlo bien, el tamaño del ciclón, la altura de sus nubes y la velocidad de giro están exagerados.', 7); } };

  const dib = new THREE.Vector3();
  const animarCorte = (dt, I) => {
    const re = vis.re, techo = 5.5 + I * .7, activo = vis.org;
    if (Math.abs(re - dibujadoRe) > .03 || Math.abs(I - dibujadoT) > .03) { dibujadoRe = re; dibujadoT = I; trazarGuias(re, techo); }
    for (const g of guias) g.malla.visible = g.punta.visible = activo > .55 && (g.tipo !== 'ojo' || vis.ojo > 0);
    const vel = .045 + I * .075; uAlto.value = (esc.lienzo?.height || 540) * 1.25;
    parts.forEach((q, i) => {
      q.s = (q.s + dt * vel * (q.k === 2 ? 1.4 : q.k === 3 ? .6 : 1)) % 1; let x = 0, y = 0, col, tam = .15, vivo = activo > .3;
      if (q.k === 0) { const [r, yy] = camino(q.s, re, techo); x = q.lado * (r + q.j * .45); y = yy + q.j * .3; col = q.s < .45 ? [1.5, .5, .08] : q.s < .7 ? [1.5, .85, .3] : [.75, .95, 1.4]; tam = .17; }
      else if (q.k === 1) { x = q.lado * (re * .42 * (1 + q.j) * (.6 + .4 * q.s)); y = mez(techo, 1.1, q.s); col = [.35, .75, 1.4]; tam = .14; vivo = vis.ojo > 0 && activo > .6; }
      else if (q.k === 2) { const [r, yy] = banda(q.s, re); x = q.lado * (r + q.j * .5); y = yy + q.j * .25; col = q.s < .35 ? [1.5, .5, .08] : [1.4, 1., .5]; tam = .13; }
      else { x = q.j * 24 + Math.sin(q.s * 9 + i) * .15; y = .08 + q.s * (1.1 + (val.tmar - 22) * .06); col = [1.1, 1.25, 1.4]; tam = .09 * (1 - q.s); vivo = val.tmar >= TMAR_MIN; } // evaporación
      fP[i * 3] = x; fP[i * 3 + 1] = y; fP[i * 3 + 2] = .18; fC.set(col, i * 3); fS[i] = vivo ? tam : 0;
    });
    fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = fg.attributes.s.needsUpdate = true;
    lluviaD.forEach((d, i) => {
      d.y -= dt * 1.5; if (d.y < 0) d.y += 1;
      const r0 = d.k === 0 ? pared(1, re) + .35 : re + 4.4, x = d.lado * r0 + d.x * (d.k === 0 ? .65 : .8), y = d.y * 1.25, inc = d.lado * .1 * (.4 + I);
      lP.set(activo > .6 ? [x, y, d.z, x + inc, y + .22, d.z] : [0, -9, 0, 0, -9, 0], i * 6);
    });
    lg.attributes.position.needsUpdate = true;
    const t = techo, ver2 = activo > .55, estrecho = esc.w < esc.h;
    eOjo.visible = ver2 && vis.ojo > 0; eOjo.position.set(0, t + 1.45, .2); ePared.visible = ver2; ePared.position.set(-(pared(4, re) + 1.4), t + .75, .2); eBanda.visible = ver2; eBanda.position.set(re + 5.2, 4.65 + I, .2);
    eSale.visible = ver2 && !estrecho; eSale.position.set(-10.6, t + 1.35, .2); eEntra.visible = ver2; eEntra.position.set(-9.6, -.75, .3); eMar.position.set(estrecho ? 0 : 7.6, -.75, .3); eMar.escribe(`mar ${fmt(val.tmar, 1)} °C · ${val.tmar >= TMAR_MIN ? 'capa cálida' : 'demasiado frío'}`);
    eGiro.visible = !ver2; eGiro.position.set(0, 5.6, .2); eGiro.escribe(c.motivo ? `no se organiza: ${c.motivo}` : 'todavía sin organizar');
  };

  const pC = (r, y) => [r, y, .25];
  const enGlobo = (u, v, h = .25) => { const r = Math.hypot(u, v) || 1e-6; return [u / r * Math.sin(r) * (R + h), v / r * Math.sin(r) * (R + h), Math.cos(r) * (R + h)]; };

  return {
    ambiente: 'agua', camaras, valores: val,
    controles: [
      { id: 'tmar', t: 'r', n: 'Temperatura del mar', min: 22, max: 32, paso: .5, u: '°C', d: 1 },
      { id: 'lat', t: 'r', n: 'Latitud norte', min: 0, max: 40, paso: 1, u: '°', d: 0 },
      { id: 'cizalla', t: 'r', n: 'Cizalla del viento', min: 0, max: 1, paso: .05, d: 2 },
      { id: 'dias', t: 'r', n: 'Días de vida', min: 0, max: 10, paso: .5, d: 1 },
      { id: 'corte', t: 's', n: 'Cortarlo por la mitad' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar' }
    ],
    poner(id, v) {
      if (id === 'corte') { ver(!!v); audio.efecto('toque'); esc.ir(val.corte ? camaras.corte : camaras.inicio); return; }
      if (id === 'reiniciar') { Object.assign(val, INICIAL); ver(false); antesEtapa = ''; revisar(); Object.assign(vis, objetivos()); poneVisual(); esc.ir(camaras.inicio); audio.efecto('toque'); refrescar(); return; }
      if (!(id in val)) return; val[id] = +v; revisar(); if (id === 'dias') audio.efecto('burbuja'); explicar();
    },
    estado() { const k = ciclon(val); return { ...val, viento: k.viento, presion: k.presion, categoria: k.categoria, forma: k.forma, ojo: k.ojo, motivo: k.motivo }; },
    lecturas() {
      const si = (b, t) => `${b ? '✓' : '✗'} ${t}`;
      return [['Es', c.categoria ? `huracán categoría ${c.categoria}` : etapa(c)], ['Viento sostenido', `≈ ${fmt(c.viento, 0)} km/h`], ['Presión en el centro', `≈ ${fmt(c.presion, 0)} hPa`], ['Ojo', c.ojo ? `≈ ${c.ojo} km` : 'no tiene'],
        ['Requisitos', `${si(val.tmar >= TMAR_MIN, 'mar ≥ 26.5 °C')} · ${si(val.lat >= LAT_MIN, 'giro')} · ${si(val.cizalla <= CIZALLA_MAX, 'poca cizalla')}`], ['Giro (hemisferio norte)', val.lat >= LAT_MIN ? 'antihorario' : 'casi nulo']];
    },
    puntos: [
      { id: 'ojo', n: 'Ojo', p: () => val.corte ? pC(0, 2.6) : enGlobo(0, 0, .12), cam: 'ojo' },
      { id: 'pared', n: 'Pared del ojo', p: () => val.corte ? pC(pared(3.4, vis.re) + .2, 3.4) : enGlobo(vis.ojo * 1.9 + .012, .012, .55), cam: 'corte' },
      { id: 'banda', n: 'Banda de lluvia', p: () => val.corte ? pC(-(vis.re + 4.4), 2.8) : enGlobo(-vis.Rs * .55, -vis.Rs * .5, .3), cam: 'inicio' },
      { id: 'oceano', n: 'Océano cálido', p: () => val.corte ? pC(4.5, -.25) : enGlobo(vis.Rs * .95, -vis.Rs * .75, .05), cam: 'costa' }
    ],
    grafica: {
      titulo: 'Viento según los días (km/h)', leyenda: [['este ciclón', '#7fd0ff'], ['categorías 1–5', '#ffb050']],
      dibujar(g, w, h) {
        const X = 34, Y = h - 18, ax = w - X - 10, ay = Y - 8, M = 300; g.font = '600 10px Figtree, sans-serif'; g.textAlign = 'right';
        [119, 154, 178, 209, 252].forEach((v, i) => { const y = Y - v / M * ay; g.strokeStyle = 'rgba(255,176,80,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, y); g.lineTo(X + ax, y); g.stroke(); g.fillStyle = '#ffb050'; g.fillText('C' + (i + 1), X + ax + 10, y + 3); g.fillStyle = '#dfe7ef'; if (i % 2 === 0) g.fillText(v, X - 4, y + 3); });
        g.strokeStyle = '#7fd0ff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 60; i++) { const v = ciclon({ ...val, dias: i / 6 }).viento, x = X + i / 60 * ax, y = Y - v / M * ay; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(X + val.dias / 10 * ax, Y - c.viento / M * ay, 4.5, 0, 7); g.fill(); g.fillStyle = '#dfe7ef'; g.textAlign = 'left'; g.fillText('día 0', X, h - 5); g.textAlign = 'right'; g.fillText('día 10', X + ax, h - 5);
      }
    },
    alIr(n) { const k = n === 'corte'; if (k !== val.corte) { ver(k); refrescar(); } },
    tocar(ray) {
      if (val.corte) { const q = ray.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), 0), dib); if (!q) return; if (q.y < 0) return 'oceano'; const r = Math.abs(q.x); if (q.y > 7.5) return; return r < vis.re ? 'ojo' : r < vis.re + 3 ? 'pared' : 'banda'; }
      const h = ray.intersectObject(tierra)[0]; if (!h) return; const p = h.point.clone().normalize(), r = Math.acos(lim(p.z, -1, 1)); return r < vis.ojo * 1.4 + .015 ? 'ojo' : r < vis.ojo * 3 + .03 ? 'pared' : r < vis.Rs * 1.2 ? 'banda' : 'oceano';
    },
    tick(dt, t) {
      dt = Math.min(dt, .1); const o = objetivos(), k = 1 - Math.exp(-dt * 2.2); for (const n in vis) vis[n] += (o[n] - vis[n]) * k;
      const I = poneVisual();
      // el giro se acelera con el viento; sin Coriolis casi no gira
      fase += dt * (val.lat >= LAT_MIN ? .06 + .26 * I : .01 * val.lat / LAT_MIN) * (esc.quieto ? .4 : 1); U.fase.value = fase; U.t.value = t;
      if (val.corte) animarCorte(dt, I);
    }
  };
}
