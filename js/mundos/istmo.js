// El nacimiento del Istmo de Panamá: bloque de la Tierra en corte, de hace 20 millones de años a hoy.
import { azar, ruido, fbm, mallaSDF, smin, elip, caps, lim, mez, suave, fmt, lienzo, unir, matriz, flecha, GLSL_RUIDO } from '../motor/util.js';

const X0 = -20, X1 = 20, Z0 = -15, Z1 = 9, NX = 320, NZ = 200, FONDO = -13, FOSA = -9, VP = 4.5, VS = VP / 1.73;
const cx = z => 1.6 + 2.2 * Math.sin(z * .22 + .3);
const claves = k => ma => { let i = 1; while (i < k.length - 1 && ma > k[i][0]) i++; const [a, va] = k[i - 1], [b, vb] = k[i]; return mez(va, vb, lim((ma - a) / (b - a), 0, 1)); };
const altPaso = claves([[-20, -2.5], [-12, -1.9], [-7, -1.2], [-4, -.7], [-3.2, -.45], [-2.8, .07], [0, .7]]);
const altIsla = claves([[-20, .8], [-10, 1.15], [-3, 1.55], [0, 1.75]]);
const altVolcan = claves([[-20, .35], [-10, 1], [-4, 1.8], [0, 2.8]]);
const ISLAS = [[-13, 2.6], [-7, 1.7], [-.6, 2], [8.2, 3.1]], PASOS = [-10, -3.9, 3.3];

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(23), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const dirSol = V(-14, 17, 13).normalize();
  esc.bloom.strength = .38; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .35; esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uTinte.value.set(1.02, 1, .96); esc.fin.uniforms.uVin.value = .42; esc.lims = { phMax: 1.62, dMax: 60 };
  escena.environment = esc.entorno({ arriba: 0x9cc4ee, abajo: 0x3a2c22, fuerza: .8 }); escena.environmentIntensity = .5;
  const luz = new THREE.DirectionalLight(0xffdfb0, 3.6); luz.position.copy(dirSol).multiplyScalar(40); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 8, far: 80 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .05;
  escena.add(luz, new THREE.HemisphereLight(0xbfdcff, 0x4a3a28, .75));

  const tiempo = { value: 0 };
  const VS_ = 'varying vec3 vW;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const sh = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS_, fragmentShader: `varying vec3 vW;\n${GLSL_RUIDO}\n${fs}`, uniforms, ...extra });
  // cielo de atardecer, con mar de nubes bajo el bloque
  const domo = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), sh(`uniform float t;uniform vec3 s;
    void main(){vec3 d=normalize(vW-cameraPosition);float h=d.y;vec3 c=h>0.?mix(vec3(.82,.62,.46),vec3(.07,.2,.46),pow(h,.5)):mix(vec3(.82,.62,.46),vec3(.025,.06,.13),pow(min(-h*1.5,1.),.6));
      vec2 q=d.xz/(abs(h)+.16);float n=fbm(vec3(q*1.5+t*.008,h>0.?0.:5.));c=mix(c,h>0.?vec3(1.1,.9,.78):vec3(.3,.34,.45),smoothstep(.5,.8,n)*.55*smoothstep(.0,.1,abs(h))*smoothstep(.9,.3,abs(h)));
      c+=vec3(1.,.75,.45)*pow(max(dot(d,s),0.),8.)*.35;gl_FragColor=vec4(c,1.);}`, { t: tiempo, s: { value: dirSol } }, { side: THREE.BackSide, depthWrite: false }));
  domo.frustumCulled = false; domo.renderOrder = -10; escena.add(domo);

  // ——— Relieve ———
  const N = (NX + 1) * (NZ + 1), alt = new Float32Array(N), alt16 = new Uint16Array(N);
  const base = new Float32Array(N), dist = new Float32Array(N), rui = new Float32Array(N), cresta = new Float32Array(N), largo = new Float32Array(N);
  const XI = i => X0 + (X1 - X0) * i / NX, ZJ = j => Z0 + (Z1 - Z0) * j / NZ;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, x = XI(i), z = ZJ(j);
    base[k] = mez(-3.3, -2.5, suave(-6, 8, x)) - 2 * Math.exp(-(((x - FOSA) / 1.5) ** 2)) + fbm(x * .28, z * .28, 1, 4) * 1.1;
    dist[k] = x - cx(z) + fbm(x * .35 + 9, z * .35, 2, 3) * 1.6; rui[k] = fbm(x * .9, z * .9, 3, 4); cresta[k] = (1 - Math.abs(ruido(x * .7 + 4, z * .7))) ** 2 * .7 + (1 - Math.abs(ruido(x * 1.7, z * 1.7 + 2))) ** 2 * .3; largo[k] = fbm(x * .2, z * .5, 7, 3);
  }
  const tex = new THREE.DataTexture(alt16, NX + 1, NZ + 1, THREE.RedFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter;
  const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX, NZ).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2), pos = geo.attributes.position, nor = geo.attributes.normal;
  const altura = (x, z) => { const u = lim((x - X0) / (X1 - X0) * NX, 0, NX - .001), v = lim((z - Z0) / (Z1 - Z0) * NZ, 0, NZ - .001), i = u | 0, j = v | 0, a = j * (NX + 1) + i, b = a + NX + 1, fx = u - i, fz = v - j; return mez(mez(alt[a], alt[a + 1], fx), mez(alt[b], alt[b + 1], fx), fz); };
  const esculpir = ma => {
    const g = altPaso(ma), I = altIsla(ma), Hv = altVolcan(ma), p = lim((ma + 20) / 20, 0, 1), ancho = mez(2.1, 3.1, p), vx = cx(Z1);
    for (let j = 0; j <= NZ; j++) {
      const z = ZJ(j); let isla = 0; for (const [zi, wi] of ISLAS) isla = Math.max(isla, Math.exp(-(((z - zi) / (wi * mez(.72, 1.12, p))) ** 4)));
      const norte = suave(-8, -15, z), w = ancho * (1 + norte * 1.1) * mez(.55, 1, isla);
      for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i, x = XI(i), d = dist[k], m = Math.exp(-((d / w) ** 2)), H = mez(g, I + largo[k] * 1.1, isla);
        let y = mez(base[k], H, m) + rui[k] * mez(.3, 1, isla) * (m * .9 + .1) * (1 - .0) + (cresta[k] - .45) * 1.3 * m * m * isla;
        if (m > .9 && isla < .2) y = mez(y, g + rui[k] * .08, suave(.9, 1, m));
        const r = Math.hypot(x - vx, z - Z1); if (r < 6) y += Hv * Math.exp(-((r / 2) ** 1.35)) * (1 + .1 * cresta[k] * Math.min(1, r)) - Hv * .2 * Math.exp(-((r / .42) ** 2));
        alt[k] = y; alt16[k] = THREE.DataUtils.toHalfFloat(y); pos.array[k * 3 + 1] = y;
      }
    }
    const dx = (X1 - X0) / NX, dz = (Z1 - Z0) / NZ;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * (NX + 1) + i, a = alt[i ? k - 1 : k], b = alt[i < NX ? k + 1 : k], c = alt[j ? k - NX - 1 : k], d = alt[j < NZ ? k + NX + 1 : k], nx = (a - b) / (2 * dx), nz = (c - d) / (2 * dz), l = Math.hypot(nx, 1, nz);
      nor.array[k * 3] = nx / l; nor.array[k * 3 + 1] = 1 / l; nor.array[k * 3 + 2] = nz / l;
    }
    pos.needsUpdate = nor.needsUpdate = tex.needsUpdate = true; geo.computeBoundingSphere();
  };

  // ——— Terreno ———
  const HIPO = V(-2, -8.2, Z1), VOL = V(cx(Z1), 0, Z1);
  const uW = { hipo: { value: HIPO }, onda: { value: -1 }, lava: { value: 0 }, fuego: { value: 0 }, t: tiempo, vol: { value: VOL }, joven: { value: .5 } };
  const ONDAS = `uniform vec3 hipo;uniform float onda;
    vec3 sismicas(vec3 w){if(onda<0.)return vec3(0.);float d=distance(w,hipo),f=exp(-onda*.22);float p=d-onda*${VP.toFixed(2)},s=d-onda*${VS.toFixed(3)};
      return (vec3(.25,1.3,2.2)*exp(-p*p*14.)+vec3(.12,.5,.9)*exp(-pow((p+.75)*4.,2.))+vec3(2.4,.55,.15)*exp(-s*s*7.)*1.3+vec3(1.,.2,.05)*exp(-pow((s+1.)*3.,2.)))*f;}`;
  const sueloM = new THREE.MeshStandardMaterial({ roughness: .93 });
  sueloM.onBeforeCompile = s => {
    Object.assign(s.uniforms, uW);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw;uniform float lava,fuego,t;uniform vec3 vol;\n${GLSL_RUIDO}\n${ONDAS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float y=vW.y,n1=fbm(vW*.9),n2=fbm(vW*4.5),pend=1.-vNw.y;
        vec3 c=mix(vec3(.035,.05,.07),vec3(.2,.17,.12),smoothstep(-5.,-1.3,y+n1-.5));c=mix(c,vec3(.52,.42,.22),smoothstep(-.9,-.12,y));
        c=mix(c,vec3(.62,.5,.3),smoothstep(-.04,.04,y));
        vec3 selva=mix(vec3(.025,.11,.022),vec3(.14,.24,.045),smoothstep(.35,.68,n2));selva=mix(selva,vec3(.24,.25,.08),smoothstep(.55,.75,n1));
        c=mix(c,selva,smoothstep(.09,.24,y+(n2-.5)*.25));
        c=mix(c,mix(vec3(.2,.12,.07),vec3(.34,.24,.15),n2),smoothstep(.34,.58,pend+(n2-.5)*.2)*step(.05,y));
        float dv=length(vW.xz-vol.xz);float ceniza=smoothstep(2.,.7,dv+(n2-.5)*1.3)*smoothstep(.8,1.8,y);c=mix(c,mix(vec3(.075,.06,.055),vec3(.2,.13,.1),n2),ceniza);
        diffuseColor.rgb=c*(.7+.6*fbm(vW*11.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec2 q=vW.xz-vol.xz;float dv=length(q),a=atan(q.y,q.x);float surco=fbm(vec3(cos(a)*5.5,sin(a)*5.5,dv*.55));
          float rio=smoothstep(.56,.66,surco)*smoothstep(lava,lava*.6,dv+n2*.5)*step(.01,lava)*smoothstep(-.1,.1,vW.y);
          float costra=fbm(vec3(q*5.-normalize(q+.001)*t*.5,0.));totalEmissiveRadiance+=mix(vec3(1.3,.08,0.),vec3(4.5,1.5,.15),smoothstep(.4,.7,costra))*rio*(.35+fuego);
          totalEmissiveRadiance+=vec3(3.5,.8,.05)*exp(-dv*dv*9.)*(.12+fuego);
          totalEmissiveRadiance+=sismicas(vW);}`);
  };
  const suelo = new THREE.Mesh(geo, sueloM); suelo.receiveShadow = suelo.castShadow = true; suelo.frustumCulled = false; escena.add(suelo);

  // ——— Cara del corte y paredes ———
  const uC = { ...uW, mapa: { value: tex }, corte: { value: 1 } };
  const corteM = sh(`
    uniform sampler2D mapa;uniform float t,fuego,corte,joven;uniform vec3 vol;\n${ONDAS}
    float hsup(vec2 p){vec2 u=(p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)});return texture2D(mapa,u*vec2(${(NX / (NX + 1)).toFixed(6)},${(NZ / (NZ + 1)).toFixed(6)})+vec2(${(.5 / (NX + 1)).toFixed(6)},${(.5 / (NZ + 1)).toFixed(6)})).r;}
    float techo(float x){float d=max(x-(${FOSA.toFixed(1)}),0.);return -5.25-.34*d-.009*d*d;}
    void main(){float x=vW.x,y=vW.y,h=hsup(vW.xz);if(y>max(h,0.))discard;
      if(y>h){float prof=clamp(-y/4.,0.,1.);vec3 c=mix(vec3(.05,.42,.55),vec3(.004,.055,.16),prof);c+=vec3(.2,.5,.55)*pow(fbm(vec3(x*1.6+t*.25,y*3.5,t*.2)),3.)*(1.-prof);
        float linea=smoothstep(-.07,-.01,y);gl_FragColor=vec4(mix(c,vec3(.8,.95,1.),linea)+sismicas(vW)*.25,mix(.6,.93,prof)+linea);return;}
      float prof=h-y,u=abs(vW.z-(${Z1.toFixed(1)}))<.05?x:vW.z+x*.3;float n=fbm(vec3(u*1.1,y*1.1,2.)),g=fbm(vec3(u*7.,y*7.,4.)),onda=fbm(vec3(u*.35,y*.2,9.))-.5;
      vec3 c;float arco=corte*exp(-pow((x-vol.x)/4.5,2.));float grosor=1.5+2.4*arco+onda*1.2;
      float estrato=sin((y+onda*1.8+u*.04)*11.)*.5+.5;
      vec3 corteza=mix(vec3(.11,.058,.035),vec3(.25,.14,.075),smoothstep(.2,.8,n));corteza=mix(corteza,vec3(.34,.22,.13),smoothstep(.6,.95,estrato)*.6);
      vec3 manto=mix(vec3(.055,.045,.022),vec3(.13,.1,.035),n)+vec3(.09,.13,.02)*smoothstep(.66,.74,g);
      c=mix(corteza,manto,smoothstep(-.12,.12,prof-grosor));
      c=mix(c,vec3(.55,.4,.2)*(.8+.4*g),smoothstep(.3,.24,prof));
      vec3 flujo=vec3(fbm(vec3(u*.4-t*.04,y*.6,t*.02)),fbm(vec3(u*.4+3.,y*.6+t*.05,1.)),0.);float conv=fbm(vec3(u*.45,y*.7,0.)+flujo*2.2);
      float hondo=smoothstep(-6.6,-10.5,y+(n-.5)*1.6);c=mix(c,mix(vec3(.2,.045,.018),vec3(.5,.13,.03),smoothstep(.2,.85,conv))*(.75+.45*smoothstep(-8.,-13.,y))*(.8+.4*smoothstep(.35,.65,g)),hondo);
      c*=.78+.44*g;
      if(corte>.5&&vW.z>${(Z1 - .05).toFixed(2)}){
        float curva=smoothstep(${(FOSA - 2).toFixed(1)},${(FOSA + 1.2).toFixed(1)},x);
        float tope=mix(h-.28,min(techo(x),h-.05),curva);float d=tope-y;float esp=1.55;
        float pend=curva*(.34+.018*max(x-(${FOSA.toFixed(1)}),0.));d/=sqrt(1.+pend*pend);
        if(d>0.&&d<esp){float s=x+max(x-(${FOSA.toFixed(1)}),0.)*.15-t*.35;vec3 placa=mix(vec3(.055,.09,.14),vec3(.11,.17,.24),fbm(vec3(s*2.,d*3.,0.)));
          placa=mix(vec3(.02,.028,.04),placa,smoothstep(.34,.4,d));
          float galon=fract(s*.55+abs(d-.92)*.75);placa+=vec3(.3,.55,.8)*smoothstep(.76,.8,galon)*smoothstep(.96,.9,galon)*smoothstep(.52,.3,abs(d-.92));
          placa=mix(placa,placa+vec3(.5,.12,.01),smoothstep(-8.,-13.,y));c=placa*(.85+.3*g);}
        c+=vec3(.5,.75,1.)*smoothstep(.07,0.,abs(d))*.55+vec3(.02)*smoothstep(.09,0.,abs(d-esp));
        float vx=vol.x;vec2 p=vec2(x,y);
        vec2 f=vec2(vx-.9,techo(vx-.9)+.55);float cuna=exp(-dot((p-f)*vec2(.55,1.15),(p-f)*vec2(.55,1.15)));c+=vec3(2.,.42,.02)*cuna*(.55+.45*fbm(vec3(p*3.+vec2(0.,-t*.7),1.)))*joven;
        vec2 cam=vec2(vx,-3.3);
        for(int i=0;i<7;i++){float k=fract(t*.075+float(i)/7.);vec2 q=mix(f,cam,k)+vec2(sin(k*9.+float(i)*2.)*.35,0.);float r=(.14+.13*h31(vec3(float(i))))*(.5+.5*sin(k*3.14));
          float dq=length((p-q)*vec2(1.,.72));c=mix(c,vec3(3.4,1.,.08),smoothstep(r,r*.6,dq)*joven);c+=vec3(.6,.1,0.)*exp(-dq*dq*14.)*joven*.6;}
        float ruido_=fbm(vec3(p*2.2,t*.15));float e=length((p-cam)/vec2(1.55,.72))+(ruido_-.5)*.6;
        float magma=smoothstep(1.,.86,e)*joven;float ducto=smoothstep(.2,.11,abs(x-vx-sin(y*2.3)*.11)-.02*ruido_)*step(-3.,y)*joven;
        float rama=smoothstep(.09,.04,abs(x-vx-(y+1.6)*.85))*step(-1.6,y)*step(y,-.2)*joven;
        c=mix(c,mix(vec3(1.6,.2,.005),vec3(4.6,1.9,.18),smoothstep(.35,.7,fbm(vec3(p*3.-vec2(0.,t*.9),2.))))*(.85+fuego*.25),max(max(magma,ducto),rama*.7));
        c+=vec3(.8,.18,0.)*exp(-max(e-1.,0.)*5.)*.35*joven*(1.-magma);
      }
      c*=1.-.45*smoothstep(-11.2,-13.,y)*(1.-hondo);c+=vec3(.35,.3,.2)*smoothstep(.06,0.,prof)*.5;
      gl_FragColor=vec4(c*1.25+sismicas(vW),1.);}`, uC, { transparent: true, side: THREE.DoubleSide });
  const pared = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 7 - FONDO).translate(0, (7 + FONDO) / 2, 0), corteM); m.position.set(x, 0, z); m.rotation.y = ry; escena.add(m); return m; };
  pared(X1 - X0, 0, Z1, 0); pared(X1 - X0, 0, Z0, Math.PI); pared(Z1 - Z0, X0, (Z0 + Z1) / 2, -Math.PI / 2); pared(Z1 - Z0, X1, (Z0 + Z1) / 2, Math.PI / 2);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, .1, .01) })); piso.position.set(0, FONDO, (Z0 + Z1) / 2); escena.add(piso);

  // ——— Mar ———
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), sh(`
    uniform sampler2D mapa;uniform float t,fuego,corte,joven;uniform vec3 vol,s;\n${ONDAS}
    float ola(vec2 p){return vnoise(vec3(p*1.3+vec2(t*.3,t*.1),t*.15))*.6+vnoise(vec3(p*3.4-vec2(t*.2,t*.45),3.))*.28+vnoise(vec3(p*8.+t*.6,7.))*.1;}
    void main(){vec2 u=(vW.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)});float h=texture2D(mapa,u).r;if(h>0.)discard;float prof=-h;
      vec2 p=vW.xz;float e=.04,o=ola(p);vec3 n=normalize(vec3((o-ola(p+vec2(e,0.)))*1.8,1.,(o-ola(p+vec2(0.,e)))*1.8));vec3 v=normalize(cameraPosition-vW);
      float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.);vec3 c=mix(vec3(.05,.45,.5),vec3(.006,.085,.2),smoothstep(.1,2.6,prof));c=mix(c,vec3(.002,.03,.11),smoothstep(3.,5.,prof));
      c*=.75+.5*o;vec3 r=reflect(-v,n);vec3 cielo=mix(vec3(.75,.6,.5),vec3(.12,.3,.6),clamp(r.y*1.6,0.,1.));c=mix(c,cielo,fr);
      c+=vec3(2.,1.5,.9)*pow(max(dot(r,s),0.),500.);
      float orilla=smoothstep(.34,0.,prof);float espuma=smoothstep(.45,.75,vnoise(vec3(p*9.,t*.7))+.45*sin(prof*26.+t*2.2))*orilla+smoothstep(.06,0.,prof);c=mix(c,vec3(.95,.98,1.),clamp(espuma,0.,1.)*.75);
      float a=clamp(mix(.28,.9,smoothstep(0.,2.6,prof))+fr*.5+espuma*.5,0.,.96);gl_FragColor=vec4(c+sismicas(vW)*.6,a);}`, { ...uC, s: { value: dirSol } }, { transparent: true, depthWrite: false }));
  mar.position.set(0, 0, (Z0 + Z1) / 2); mar.renderOrder = 1; mar.frustumCulled = false; escena.add(mar);

  // ——— Selva ———
  const copaG = new THREE.IcosahedronGeometry(1, 0); { const p = copaG.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 2.3, p.getY(i) * 2.3, p.getZ(i) * 2.3) * .5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .85 + .6, p.getZ(i) * k); } copaG.computeVertexNormals(); }
  const NA = 6500, selva = new THREE.InstancedMesh(copaG, new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true }), NA); selva.castShadow = selva.receiveShadow = true; selva.frustumCulled = false; escena.add(selva);
  const arboles = []; { const c = new THREE.Color(); for (let i = 0; i < NA; i++) { const z = Z0 + .15 + R() * (Z1 - Z0 - .3), x = cx(z) + (R() + R() + R() - 1.5) * 3.2, s = .05 + R() * R() * .08; arboles.push({ x, z, s, a: R() * 6 }); selva.setColorAt(i, c.set([0x1f4d14, 0x2f6a1c, 0x42791f, 0x194016, 0x5c8a26][Math.floor(R() * 5)])); } }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), Y = V(0, 1, 0);
  const plantar = () => { for (let i = 0; i < NA; i++) { const a = arboles[i], y = altura(a.x, a.z), dv = Math.hypot(a.x - VOL.x, a.z - VOL.z), pasoX = Math.abs(a.x - cx(a.z)) < .42; const k = y > .14 && y < 2.7 && dv > 1.6 && !pasoX ? suave(.14, .45, y) : 0; M.compose(P.set(a.x, y - .03, a.z), Q.setFromAxisAngle(Y, a.a), S.setScalar(a.s * k)); selva.setMatrixAt(i, M); } selva.instanceMatrix.needsUpdate = true; };

  // ——— Animales del Gran Intercambio (no están a escala) ———
  const pelo = (color) => new THREE.MeshStandardMaterial({ color, roughness: .85 });
  const pata = (r1, r2, l, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 10).translate(0, -l / 2, 0), mat); m.castShadow = true; return m; };
  const gonfoG = mallaSDF((x, y, z) => { const X = Math.abs(x); let d = elip(x, y, z, 0, .62, -.08, .25, .29, .45); d = smin(d, elip(x, y, z, 0, .78, .38, .17, .2, .19), .12); d = smin(d, elip(X, y, z, .2, .77, .3, .04, .19, .15), .04); d = smin(d, caps(x, y, z, [0, .72, .52], [0, .46, .69], .085, .055), .05); d = smin(d, caps(x, y, z, [0, .46, .69], [0, .2, .73], .055, .033), .03); d = smin(d, caps(x, y, z, [0, .2, .73], [0, .15, .83], .033, .026), .02); return smin(d, caps(x, y, z, [0, .66, -.52], [0, .4, -.6], .035, .015), .04); }, [-.3, .08, -.68], [.3, 1.02, .9], .026);
  const colmillos = unir([-1, 1].map(s => ({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.09 * s, .66, .48), V(.13 * s, .47, .66), V(.15 * s, .4, .86), V(.13 * s, .45, 1.0)]), 16, .024, 7), color: 0xf3e9cf })));
  const perezG = mallaSDF((x, y, z) => { const X = Math.abs(x); let d = elip(x, y, z, 0, .5, -.16, .29, .31, .34); d = smin(d, elip(x, y, z, 0, .66, .15, .23, .26, .28), .18); d = smin(d, elip(x, y, z, 0, .86, .39, .12, .12, .15), .1); d = smin(d, elip(x, y, z, 0, .82, .52, .065, .065, .085), .05); d = smin(d, elip(X, y, z, .09, .96, .34, .03, .045, .025), .02); return smin(d, caps(x, y, z, [0, .42, -.4], [0, .12, -.68], .15, .05), .1); }, [-.34, .05, -.76], [.34, 1.04, .64], .026);
  const garras = unir([-.05, 0, .05].map(x => ({ geo: new THREE.ConeGeometry(.018, .14, 6).rotateX(Math.PI / 2).translate(x, 0, .1), color: 0x1d130c })));
  const fauna = [];
  const animal = (tipo, i) => {
    const g = new THREE.Group(), gon = tipo === 0, mat = pelo(gon ? 0x8a7868 : 0x8a5526), cuerpo = new THREE.Mesh(gon ? gonfoG : perezG, mat); cuerpo.castShadow = true; g.add(cuerpo);
    if (gon) g.add(new THREE.Mesh(colmillos, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 })));
    const patas = []; for (const [x, z, d] of [[-.14, .2, 0], [.14, .2, 1], [-.15, -.32, 1], [.15, -.32, 0]]) { const l = gon ? .46 : .4, p = pata(gon ? .09 : .1, gon ? .075 : .065, l, mat); p.position.set(x, l + .01, z); if (!gon && z > 0) { const gr = new THREE.Mesh(garras, new THREE.MeshStandardMaterial({ vertexColors: true })); gr.position.y = -l + .03; p.add(gr); } g.add(p); patas.push([p, d]); }
    const e = (gon ? 1.45 : 1.35) * (i === 2 ? .68 : 1); g.scale.setScalar(e); escena.add(g); fauna.push({ g, patas, tipo, i, u: i / 3 + tipo * .17 });
  };
  for (let t = 0; t < 2; t++) for (let i = 0; i < 3; i++) animal(t, i);

  // ——— Corrientes marinas ———
  const ruta = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), a = new Float32Array(402); c.getSpacedPoints(200).forEach((p, i) => { a[i * 2] = p.x; a[i * 2 + 1] = p.z; }); return a; };
  const abiertas = PASOS.map((z, k) => ruta([[-19.5, z + 3], [-10, z + 1.4], [cx(z) - 2.6, z + .1], [cx(z), z], [cx(z) + 2.8, z - .2], [11, z - 1.6], [19.5, z - 2.6 - k * .4]]));
  const cerradas = [0, 1, 2].flatMap(k => { const o = k * .85; return [
    ruta([[19.5, 7.5 - o], [13, 5.4 - o * .6], [cx(2) + 4 + o, 1.5], [cx(-4) + 4.2 + o, -4], [cx(-8) + 5 + o, -8], [12 + o, -11], [19.5, -13.6 + o]]),
    ruta([[-19.5, -12.5 + o], [-12, -8.6 + o * .5], [cx(-4) - 4.4 - o, -3.6], [cx(1) - 4.6 - o, 1.4], [cx(5) - 5.6 - o, 5.6], [-11 - o, 7.6], [-19.5, 8.4 - o * .4]])]; });
  const NC = 380, flechaG = new THREE.ConeGeometry(.15, .55, 3).rotateY(Math.PI / 3).rotateX(Math.PI / 2).scale(1, .2, 1), corr = new THREE.InstancedMesh(flechaG, new THREE.MeshBasicMaterial({ transparent: true, opacity: .82 }), NC); corr.frustumCulled = false; corr.renderOrder = 2; escena.add(corr);
  const gotas = Array.from({ length: NC }, (_, i) => ({ u: R(), a: i % 3, c: i % 6, j: (R() - .5) * 2.2, v: .7 + R() * .6 }));
  const colAbierta = new THREE.Color(1.25, 1.05, .4), colCar = new THREE.Color(2.1, .62, .18), colPac = new THREE.Color(.25, 1.25, 1.8), tono = new THREE.Color();
  const colorear = c => { for (let i = 0; i < NC; i++) corr.setColorAt(i, tono.copy(colAbierta).lerp(gotas[i].c % 2 ? colPac : colCar, c)); corr.instanceColor.needsUpdate = true; };

  // ——— Penacho y bombas volcánicas ———
  const particulas = (n, vs, fs, extra) => { const g = new THREE.BufferGeometry(), s = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) s[i] = R(); g.setAttribute('position', new THREE.BufferAttribute(s, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: tiempo, k: uW.fuego, boca: { value: VOL }, joven: uW.joven }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, ...extra })); m.frustumCulled = false; m.renderOrder = 3; escena.add(m); return m; };
  const humo = particulas(520, `uniform float t,k,joven;uniform vec3 boca;varying float v,a,s;
    void main(){float u=fract(t*(.055+.03*k)+position.x);vec3 p=boca+vec3(0.,-.1,-.12);float abre=.14+u*(1.1+1.5*k);
      p.y+=u*(2.4+4.2*k)+sin(u*9.+position.y*9.)*.1;p.x+=(position.y-.5)*abre+u*u*(2.6+k);p.z+=(position.z-.5)*abre*.8;
      v=u;s=position.z;a=smoothstep(0.,.05,u)*(1.-u)*(.1+.83*k)*smoothstep(.1,.5,joven);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=(.22+u*(1.1+1.5*k))*700./-q.z;gl_Position=projectionMatrix*q;}`,
    `uniform float k,t;varying float v,a,s;${GLSL_RUIDO}void main(){vec2 q=gl_PointCoord-.5;float n=fbm(vec3(q*4.+s*20.,t*.15));float d=smoothstep(.5,.12,length(q)+(n-.5)*.45);
      vec3 c=mix(vec3(.7,.66,.66),vec3(.11,.09,.085),k);c*=.65+1.1*(.5-q.y)*.6+n*.3;c+=vec3(2.8,.7,.05)*k*exp(-v*13.);gl_FragColor=vec4(c,d*a);}`);
  const bombas = particulas(260, `uniform float t,k;uniform vec3 boca;varying float a;
    void main(){float T=1.9,u=fract(t/T+position.x)*T;float ang=position.y*6.283,vh=.25+position.z*1.5;vec3 p=boca+vec3(cos(ang)*vh*u,-.15+(3.2+fract(position.z*7.)*2.6)*u-3.1*u*u,-abs(sin(ang))*vh*u*.6+.05);
      a=k*(1.-u/T);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=(.06+.08*fract(position.y*13.))*800./-q.z;gl_Position=projectionMatrix*q;}`,
    'varying float a;void main(){float d=smoothstep(.5,.1,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(6.,2.,.25),d*min(a*2.,1.));}', { blending: THREE.AdditiveBlending });
  const luzVolcan = new THREE.PointLight(0xff6a1a, 0, 14, 1.6); escena.add(luzVolcan);

  // ——— Rótulos ———
  const cartel = (txt, tam, x, y, z, color = '#fff', fondo = 'rgba(8,18,34,.74)', encima = false) => {
    const med = document.createElement('canvas').getContext('2d'); med.font = '700 60px Figtree, sans-serif'; const w = Math.ceil(med.measureText(txt).width) + 72;
    const t = lienzo(w, 100, g => { if (fondo) { g.fillStyle = fondo; g.beginPath(); g.roundRect(0, 4, w, 92, 46); g.fill(); } g.font = '700 60px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; if (!fondo) { g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 12; g.fillText(txt, w / 2, 53); } g.fillText(txt, w / 2, 53); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: !encima })); if (encima) tam *= 1.22; s.scale.set(tam * w / 100, tam, 1); s.position.set(x, y, z); s.renderOrder = 6; escena.add(s); return s;
  };
  cartel('Océano Pacífico', .95, -13.5, .9, 1); cartel('Mar Caribe', .95, 14, .9, -1);
  cartel('↑ Norteamérica', .85, cx(-14) - 1, 3.7, -14.4, '#ffe3a8'); cartel('Sudamérica ↓', .85, 11.3, 1.5, 8.6, '#ffe3a8');
  const carteles = [cartel('Placa oceánica que se hunde', .66, -10.4, -9.2, Z1 + .25, '#bfe0ff', undefined, true), cartel('Cámara magmática', .58, VOL.x + 4.4, -3.1, Z1 + .25, '#ffc48a', undefined, true), cartel('Manto', .66, 11, -10.4, Z1 + .25, '#fff0d0', undefined, true), cartel('Corteza', .58, 12.5, -4.2, Z1 + .25, '#ffe0c0', undefined, true), cartel('Roca que se funde', .5, VOL.x + 3.6, -9.6, Z1 + .25, '#ffd9a0', undefined, true)];
  const empuje = flecha(0x8fd0ff, .09); empuje.poner(V(-17.5, -5.4, Z1 + .2), V(3.6, -.25, 0)); escena.add(empuje);
  const foco = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, .4), depthTest: false, depthWrite: false, transparent: true })); foco.position.copy(HIPO); foco.position.z += .1; foco.renderOrder = 5; foco.visible = false; escena.add(foco);
  const focoT = cartel('Foco del sismo', .52, HIPO.x - 2.4, HIPO.y + .7, Z1 + .3, '#ffd27a', undefined, true); focoT.visible = false;

  // ——— Estado ———
  const val = { ma: -12, nivel: true, corte: true };
  let ma = val.ma, pintado = NaN, sismos = 0, erupciones = 0, tSismo = -99, tErup = -99, ahora = 0, cPintado = -1, avisado = false, espera = 1;
  const paso = V(), vx = VOL.x;
  const aplicar = () => {
    esculpir(ma); plantar(); pintado = ma; VOL.y = altura(vx, Z1 - .02) + .12; uW.joven.value = mez(.55, 1, lim((ma + 20) / 20, 0, 1)); luzVolcan.position.set(vx, VOL.y + .5, Z1 - .3);
    const c = suave(-3.2, -2.5, ma); if (Math.abs(c - cPintado) > .01) { colorear(c); cPintado = c; }
  };
  aplicar();

  const cerrado = () => val.ma > -2.8;
  const epoca = m => m > -.012 ? 'Holoceno (hoy)' : m > -2.58 ? 'Pleistoceno' : m > -5.33 ? 'Plioceno' : 'Mioceno';
  const cam = (p, m, fov) => ({ pos: p, mira: m, fov });
  const camaras = { inicio: cam([-9.5, 16, 40], [.2, -3, -.3], 43), volcan: cam([vx + 6.5, 8.5, 24], [vx + .4, 1.4, Z1 - 1.5], 40), placas: cam([-3.5, -3.2, 40], [-1.5, -5.2, Z1], 36), costa: cam([17, 10, 13], [1.5, -.5, -2.5], 44) };

  return {
    ambiente: 'volcan', valores: val, camaras,
    puntos: [{ id: 'subduccion', n: 'Zona de subducción', p: [-5.2, -7, Z1 + .2], cam: 'placas' }, { id: 'volcan', n: 'Volcán', p: () => [vx, VOL.y + 1.1, Z1 - .2], cam: 'volcan' }, { id: 'corrientes', n: 'Corrientes marinas', p: [-7.5, .5, -2.6], cam: 'costa' }, { id: 'puente', n: 'Puente de tierra', p: () => [cx(-3.9), Math.max(altura(cx(-3.9), -3.9), 0) + .9, -3.9], cam: 'costa' }],
    controles: [{ id: 'ma', t: 'r', n: 'Viaje en el tiempo', min: -20, max: 0, paso: .1, u: 'millones de años', d: 1 }, { id: 'nivel', t: 's', n: 'Mostrar corrientes' }, { id: 'corte', t: 's', n: 'Ver el corte por dentro' }, { id: 'sismo', t: 'b', n: 'Provocar un sismo' }, { id: 'erupcion', t: 'b', n: 'Erupción volcánica' }],
    poner(k, v) {
      if (k === 'sismo') { sismos++; tSismo = ahora; audio.efecto('temblor'); avisar('Primero llegan las ondas P (azules) y después las S (rojas), unas 1.7 veces más lentas.', 7); return true; }
      if (k === 'erupcion') { erupciones++; tErup = ahora; audio.efecto('explosion'); avisar('El magma sube porque es menos denso que la roca que lo rodea.', 6); return true; }
      if (k === 'ma') { const antes = cerrado(); val.ma = lim(+v, -20, 0); if (!antes && cerrado()) { audio.efecto('toque'); if (!avisado) { avisado = true; avisar('¡Se cerró el paso! Aquí usamos la fecha de unos 2.8 millones de años; algunos geólogos proponen que empezó a cerrarse antes.', 9); } } return; }
      val[k] = !!v; if (k === 'corte') { uC.corte.value = v ? 1 : 0; carteles.forEach(s => s.visible = !!v); empuje.visible = !!v; } if (k === 'nivel') corr.visible = !!v;
    },
    estado: () => ({ ...val, cerrado: cerrado(), sismos, erupciones }),
    lecturas() {
      const c = cerrado(), prof = -altPaso(val.ma), l = [['Hace', val.ma > -.05 ? 'hoy' : fmt(-val.ma, 1) + ' millones de años'], ['Época', epoca(val.ma)], ['Paso entre océanos', c ? 'Cerrado' : prof > 1.5 ? 'Abierto y profundo' : 'Abierto, cada vez más bajo'], ['Corrientes', c ? 'Desviadas por el istmo' : 'Cruzan del Pacífico al Caribe'], ['Fauna', c ? 'Cruza entre continentes' : 'Separada por el mar']];
      if (ahora - tSismo < 14) l.push(['Ondas P y S (corteza)', '≈ 6,0 y 3,5 km/s']); else if (sismos || erupciones) l.push(['Sismos y erupciones', `${sismos} y ${erupciones}`]);
      return l;
    },
    grafica: {
      titulo: 'Sismógrafo en Ciudad de Panamá', leyenda: [['Onda P', '#59c8ff'], ['Onda S', '#ff8a4c']],
      dibujar(g, w, h) {
        const D = 9.5, tp = D / VP, ts = D / VS, T = 9, t = ahora - tSismo, fin = t > T + 3 || t < 0 ? T : Math.min(t, T), activo = t >= 0 && t <= T + 3, m = h / 2;
        g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= T; i++) { g.moveTo(i / T * w, 0); g.lineTo(i / T * w, h); } g.stroke();
        g.lineWidth = 1.5; const tramo = (a, b, color) => { if (a >= b) return; g.strokeStyle = color; g.beginPath(); for (let s = a; s <= b; s += .02) { let y = ruido(s * 23 + (activo ? 0 : ahora * 3)) * 1.6; if (activo && s > tp) y += Math.sin(s * 34) * (8 + 4 * ruido(s * 9)) * Math.exp(-(s - tp) * .7); if (activo && s > ts) y += Math.sin(s * 19 + 1) * (h * .4) * (.75 + .25 * ruido(s * 7)) * Math.exp(-(s - ts) * .55) * Math.min(1, (s - ts) * 6); g.lineTo(s / T * w, m - y); } g.stroke(); };
        if (!activo) return tramo(0, T, '#9fe0a0'); tramo(0, Math.min(fin, tp), '#9fe0a0'); tramo(tp, Math.min(fin, ts), '#59c8ff'); tramo(ts, fin, '#ff8a4c');
        g.font = 'bold 11px sans-serif'; if (fin > tp) { g.fillStyle = '#59c8ff'; g.fillText('P', tp / T * w + 2, 11); } if (fin > ts) { g.fillStyle = '#ff8a4c'; g.fillText('S', ts / T * w + 2, 11); }
      }
    },
    foco: () => esc.orb.d,
    tocar(ray) {
      let id; const p = ray.ray.origin, d = ray.ray.direction, kf = (Z1 - p.z) / d.z, fx = p.x + d.x * kf, fy = p.y + d.y * kf;
      if (kf > 0 && fx > X0 && fx < X1 && fy > FONDO && fy < -.5) { if (val.corte) id = Math.hypot(fx - vx, fy + 3.3) < 1.8 ? 'volcan' : 'subduccion'; }
      else if (ray.intersectObject(suelo).length) { const q = ray.intersectObject(suelo)[0].point; id = Math.hypot(q.x - vx, q.z - Z1) < 3 ? 'volcan' : q.y < -.05 ? 'corrientes' : 'puente'; }
      if (id) audio.efecto('toque'); return id;
    },
    camaraPropia(c) {
      const s = ahora - tSismo - HIPO.distanceTo(VOL) / VP; if (s < 0 || s > 5 || esc.quieto) return;
      const a = (s < 3.6 ? .045 : .11) * Math.exp(-Math.max(0, s - 3.6) * 1.2) * Math.min(1, s * 5); c.position.x += Math.sin(ahora * 47) * a; c.position.y += Math.sin(ahora * 61 + 2) * a * .8;
    },
    tick(dt, t) {
      ahora = t; tiempo.value = t;
      if (ma !== val.ma) { ma += (val.ma - ma) * (1 - Math.exp(-dt * 7)); if (Math.abs(val.ma - ma) < .03) ma = val.ma; if ((espera += dt) > .045 && (Math.abs(ma - pintado) > .02 || ma === val.ma)) { aplicar(); espera = 0; } }
      const ts = t - tSismo; uW.onda.value = ts >= 0 && ts < 12 ? ts : -1; foco.visible = focoT.visible = ts >= 0 && ts < 7; if (foco.visible) foco.scale.setScalar(1 + .6 * Math.exp(-ts) * Math.abs(Math.sin(ts * 14)));
      const te = t - tErup, fuego = te >= 0 && te < 16 ? suave(0, .4, te) * (1 - suave(9, 16, te)) : 0; uW.fuego.value = fuego; bombas.visible = fuego > .01; luzVolcan.intensity = 2 + fuego * 50 * (.85 + .15 * Math.sin(t * 19));
      uW.lava.value = te >= 0 && te < 40 ? mez(0, 4.6, suave(0, 9, te)) * (1 - suave(22, 40, te)) : ma > -1 ? .9 : 0;
      empuje.position.x = -17.5 + (t * .35) % .8;
      // corrientes: antes cruzan por los pasos; después bordean el istmo
      if (val.nivel) {
        const c = suave(-3.2, -2.5, ma);
        for (let i = 0; i < NC; i++) {
          const q = gotas[i]; q.u = (q.u + dt * q.v * .045) % 1; const u = q.u * 199, k = u | 0, f = u - k, A = abiertas[q.a], B = cerradas[q.c];
          const ax = mez(A[k * 2], A[k * 2 + 2], f), az = mez(A[k * 2 + 1], A[k * 2 + 3], f), bx = mez(B[k * 2], B[k * 2 + 2], f), bz = mez(B[k * 2 + 1], B[k * 2 + 3], f);
          paso.set(mez(A[k * 2 + 2] - A[k * 2], B[k * 2 + 2] - B[k * 2], c), 0, mez(A[k * 2 + 3] - A[k * 2 + 1], B[k * 2 + 3] - B[k * 2 + 1], c)).normalize();
          const x = lim(mez(ax, bx, c) - paso.z * q.j, X0 + .3, X1 - .3), z = lim(mez(az, bz, c) + paso.x * q.j, Z0 + .3, Z1 - .3), y = altura(x, z);
          const e = y > .02 ? 0 : Math.min(1, Math.min(q.u, 1 - q.u) * 12);
          M.compose(P.set(x, .09, z), Q.setFromAxisAngle(Y, Math.atan2(paso.x, paso.z)), S.set(e, e, e * (.7 + q.v * .5))); corr.setMatrixAt(i, M);
        }
        corr.instanceMatrix.needsUpdate = true;
      }
      // fauna: con el puente cerrado caminan de un continente al otro
      const libre = ma > -2.8;
      for (const a of fauna) {
        const gon = a.tipo === 0, sentido = gon ? 1 : -1; let z, x, mira, anda = true;
        if (libre) { const u = ((a.u + t * (gon ? .024 : .019)) % 1); z = gon ? mez(-13.6, 5.8, u) : mez(5.8, -13.6, u); x = cx(z) + (a.i - 1) * .22 + (gon ? .2 : -.2); mira = Math.atan2(cx(z + sentido * .3) - cx(z), sentido * .3); }
        else { const f = Math.sin(t * .22 + a.i * 2.1); z = gon ? -12.8 + (a.i - 1) * 1.2 + f * .5 : 6.1 + (a.i - 1) * .55 + f * .2; x = cx(z) + (gon ? (a.i % 2 ? .8 : -.5) : -.9 + (a.i % 2) * .7); mira = gon ? .5 + f * .8 : Math.PI + .6 + f * .7; anda = Math.abs(f) < .8; }
        const y = altura(x, z); a.g.visible = y > 0; a.g.position.set(x, y - .04, z); a.g.rotation.y = mira;
        const w = anda ? Math.sin(t * 4.2 + a.i * 2) * .34 : 0; for (const [p, d] of a.patas) p.rotation.x = d ? w : -w;
        a.g.rotation.z = w * .06;
      }
    }
  };
}
