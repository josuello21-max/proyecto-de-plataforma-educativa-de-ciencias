// Manglar en corte: raíces zancudas entre el aire y el agua, peces juveniles, cangrejos, una garza y olas de tormenta.
// Los animales se ven agrandados y las distancias comprimidas; los números salen de js/modelos/manglar.js.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, instancias, colorear, detallar, mallaSDF, smin, smax, elip, caps, tubo, texturaPunto, organico, GLSL_RUIDO } from '../motor/util.js';
import { cielo, polvo } from '../motor/cielo.js';
import { inicial, estado as estadoModelo, tormenta, altOla, crias, carbono, erosion, salud, co2Liberado, C_INTACTO, SAL_MAR } from '../modelos/manglar.js';

const X0 = -13, X1 = 12, Z0 = -8, ZF = 2, FONDO = -3.9;
const PERFIL = [[-13, -3.3], [-8, -2.9], [-5, -1.9], [-3, -1.2], [0, -.95], [2.5, -.7], [4.3, -.3], [5.6, .25], [7, .72], [9, .85], [12, 1.05]];
const base = x => { let i = 0; while (i < PERFIL.length - 2 && x > PERFIL[i + 1][0]) i++; const [a, ya] = PERFIL[i], [b, yb] = PERFIL[i + 1]; return mez(ya, yb, lim((x - a) / (b - a), 0, 1)); };
const nivelDe = marea => mez(-.35, .4, marea);
const DUR_T = 7;

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(11), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
  const E = inicial(), val = { marea: E.marea, sal: E.sal, tala: E.tala };
  const tiempo = { value: 0 }, SOL = V(-.45, .6, .65).normalize();
  const U = { nivel: { value: nivelDe(val.marea) }, xw: { value: -30 }, amp: { value: 0 }, alt: { value: altOla(E) }, osc: { value: 0 }, vivos: { value: 1 }, sal: { value: val.sal } };
  esc.bloom.strength = .28; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .18; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(1.02, 1, .96); esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.72 };
  escena.environment = esc.entorno({ arriba: 0x9cc8f0, abajo: 0x3a4a34, luces: [[-12, 10, 10, 8, 6, 0xfff0d2, 7], [12, 5, 7, 3, 9, 0xd8ecff, 3]], fuerza: .8 }); escena.environmentIntensity = .65;
  const niebla = new THREE.Fog(0xcfe3ea, 38, 100); escena.fog = niebla;
  const dom = cielo({ cenit: 0x2f74b8, horizonte: 0xd6e9ee, sol: [-.4, .3, -.85], colSol: 0xffe6bc, nubes: .7 }); escena.add(dom);
  const luz = new THREE.DirectionalLight(0xffe4b8, 3.2); luz.position.copy(SOL).multiplyScalar(30); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -15, right: 14, top: 11, bottom: -9, near: 6, far: 58 }); luz.shadow.bias = -.0005; luz.shadow.normalBias = .03;
  const hemi = new THREE.HemisphereLight(0xcbe6ff, 0x55502e, .8); escena.add(luz, hemi);
  const std = o => new THREE.MeshStandardMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  // ═══════════ Fondo y orilla (se rehace cuando cambia la erosión) ═══════════
  let ero = erosion(E);
  const H = (x, z) => base(x) - ero * .85 * suave(3.2, 4.8, x) * (1 - suave(7.2, 9.6, x)) * (.8 + .5 * ruido(x * 1.7, z * 1.3, 5)) + fbm(x * .9, z * .9, 2, 3) * .22 + fbm(x * 3.5, z * 3.5, 4, 2) * .05;
  const NX = 180, NZ = 60;
  const sg = new THREE.PlaneGeometry(X1 - X0, ZF - Z0, NX, NZ).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + ZF) / 2);
  const sm = std({ roughness: .9 });
  sm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: U.nivel, t: tiempo, uV: U.vivos });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uN,t,uV;\n${GLSL_RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {float n=fbm(vW*1.3),n2=fbm(vW*5.),gr=vnoise(vW*30.);
         vec3 arena=mix(vec3(.5,.37,.2),vec3(.66,.52,.3),n)*(.85+.3*gr);
         vec3 fango=mix(vec3(.075,.058,.036),vec3(.16,.12,.065),n2)*(.8+.4*gr);
         float zona=smoothstep(-5.6,-3.6,vW.x)*smoothstep(5.4,3.8,vW.x+(n-.5)*1.5);
         vec3 c=mix(arena,fango,zona*(.35+.65*uV));
         float hojas=step(.76,vnoise(vW*9.+4.))*zona*uV;c=mix(c,vec3(.33,.17,.04),hojas*.8);
         c=mix(c,mix(vec3(.07,.17,.035),vec3(.18,.28,.06),n2),smoothstep(6.4,7.4,vW.x+(n-.5)*1.6));
         c*=1.-.3*smoothstep(.14,.0,vW.y-uN)*step(uN,vW.y);
         if(vW.y<uN){float a=vnoise(vec3(vW.xz*2.6+t*.22,t*.35)),b=vnoise(vec3(vW.xz*2.9-t*.18,t*.3+5.));float cau=pow(max(1.-abs(a-b)*3.2,0.),5.);
           float prof=clamp((uN-vW.y)/2.6,0.,1.);c=mix(c,c*vec3(.55,.85,.9),.35+prof*.5);c+=vec3(.2,.35,.28)*cau*(1.-prof)*.55;}
         diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float b=fbm(vW*6.)*.06;vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(b)*r1+dFdy(b)*r2));}`);
  };
  const suelo = pon(sg, sm); suelo.castShadow = false;

  // ——— corte del sedimento: la turba guarda el carbono ———
  const corteM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: tiempo, uV: U.vivos },
    vertexShader: 'attribute float aTop,aU;varying float vTop,vU;varying vec3 vW;void main(){vTop=aTop;vU=aU;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float vTop,vU;varying vec3 vW;uniform float t,uV;${GLSL_RUIDO}
    void main(){vec2 p=vec2(vU,vW.y);float d=vTop-vW.y;float n=fbm(vec3(p*1.3,2.)),gr=vnoise(vec3(p*22.,0.)),n2=fbm(vec3(p*5.,7.));
      float zona=smoothstep(-5.6,-3.4,vU)*smoothstep(5.6,3.6,vU);
      float grueso=zona*(.45+1.5*uV)*(.85+.3*n);
      vec3 arena=mix(vec3(.5,.36,.19),vec3(.66,.52,.31),n)*(.8+.4*gr);
      vec3 turba=mix(vec3(.05,.028,.014),vec3(.135,.072,.028),n2)*(.85+.3*gr);
      float fibra=smoothstep(.06,.0,abs(fract(vU*1.3+sin(vW.y*5.+vU*2.)*.35+n*3.)-.5));turba=mix(turba,vec3(.3,.18,.07),fibra*.35*uV);
      vec3 roca=mix(vec3(.09,.095,.105),vec3(.22,.2,.17),fbm(vec3(vU*.5,vW.y*2.5,0.)))*(.85+.3*gr);
      float capa=(vW.y+(fbm(vec3(vU*.7,0.,4.))-.5)*.5)*3.2;arena*=.84+.3*h31(vec3(floor(capa),2.,0.));arena*=1.-.28*smoothstep(.09,.0,fract(capa));
      vec2 pq=vec2(vU*6.,vW.y*8.);vec2 pi=floor(pq);float ph=h31(vec3(pi,11.));float piedra=smoothstep(.34,.22,length((fract(pq)-.5)*vec2(1.,1.5)))*step(.86,ph);arena=mix(arena,ph>.93?vec3(.86,.8,.68):vec3(.33,.27,.2),piedra);
      vec3 c=d<grueso?turba:arena;c=mix(c,arena,smoothstep(.1,.0,d)*.4);
      float base=-3.35+.25*sin(vU*.4)+.3*n;c=mix(c,roca,smoothstep(base+.05,base-.05,vW.y));
      c*=1.-.3*smoothstep(.05,.0,abs(d-grueso))*zona;
      // puntitos de carbono guardado
      vec2 g=p*5.;vec2 i=floor(g),f=fract(g)-.5;float h=h31(vec3(i,3.));f+=vec2(h31(vec3(i,5.))-.5,h31(vec3(i,9.))-.5)*.5;
      float punto=smoothstep(.13,.02,length(f))*step(h,.38*uV)*step(d,grueso-.08)*step(.12,d);
      c+=vec3(.5,1.4,.7)*punto*(.35+.3*sin(t*1.7+h*40.));
      c*=1.-.3*smoothstep(-2.6,-4.4,vW.y);gl_FragColor=vec4(c*1.15,1.);}` });
  const pared = (n, f) => {
    const P = [], T = [], Uu = [], I = [];
    for (let i = 0; i <= n; i++) { const [x, z, u] = f(i / n); P.push(x, FONDO, z, x, 0, z); T.push(0, 0); Uu.push(u, u); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(Uu, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, corteM); m.frustumCulled = false; escena.add(m); return { g, n, f };
  };
  const paredes = [pared(NX, k => [mez(X0, X1, k), ZF, mez(X0, X1, k)]), pared(60, k => [X0, mez(Z0, ZF, k), -20 + k * 10]), pared(60, k => [X1, mez(ZF, Z0, k), 20 + k * 10]), pared(100, k => [mez(X1, X0, k), Z0, mez(X1, X0, k)])];
  pon(new THREE.BoxGeometry(X1 - X0 + .25, .3, ZF - Z0 + .25), std({ color: 0x141a20, roughness: .5, metalness: .4 }), (X0 + X1) / 2, FONDO - .15, (Z0 + ZF) / 2);
  function moldear() {
    const p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); p.needsUpdate = true; sg.computeVertexNormals(); sg.computeBoundingSphere();
    for (const { g, n, f } of paredes) { const q = g.attributes.position, T = g.attributes.aTop; for (let i = 0; i <= n; i++) { const [x, z] = f(i / n), h = H(x, z); q.setY(i * 2 + 1, h); T.setX(i * 2, h); T.setX(i * 2 + 1, h); } q.needsUpdate = T.needsUpdate = true; }
  }
  moldear();

  // ═══════════ Agua ═══════════
  const OLA = /* glsl */`uniform float t,nivel,xw,amp,alt;
    float paquete(float x){float a=mix(1.,alt,smoothstep(-4.5,4.5,x));float d=x-xw;float h=exp(-d*d/1.1)+.65*exp(-(d+3.4)*(d+3.4)/1.0)+.4*exp(-(d+6.4)*(d+6.4)/.9);return h*amp*a*1.25*(1.-smoothstep(6.,8.,x));}
    float ola(vec2 p){float a=mix(1.,.45,smoothstep(-5.,0.,p.x)*(1.-alt*.6));return nivel+a*(sin(p.x*2.1-t*2.+p.y*.6)*.035+sin(p.x*3.7-t*2.7-p.y*2.1)*.018+sin(p.y*2.9+t*1.4)*.014)+paquete(p.x);}`;
  const uAgua = { t: tiempo, nivel: U.nivel, xw: U.xw, amp: U.amp, alt: U.alt, osc: U.osc, uSal: U.sal, s: { value: SOL }, bajo: { value: 0 } };
  const aguaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uAgua,
    vertexShader: `${OLA} varying vec3 vW;varying vec3 vN;varying float vP;void main(){vec3 p=position;p.y=ola(p.xz);float e=.08;vN=normalize(vec3(ola(p.xz-vec2(e,0.))-ola(p.xz+vec2(e,0.)),2.*e,ola(p.xz-vec2(0.,e))-ola(p.xz+vec2(0.,e))));vP=paquete(p.x);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vW,vN;varying float vP;uniform float t,nivel,xw,amp,alt,osc,uSal,bajo;uniform vec3 s;${GLSL_RUIDO}
      void main(){vec2 p=vW.xz;float e=.06;float o=vnoise(vec3(p*3.+vec2(t*.5,t*.2),t*.2));vec3 n=normalize(vN+vec3(o-vnoise(vec3((p+vec2(e,0.))*3.+vec2(t*.5,t*.2),t*.2)),0.,o-vnoise(vec3((p+vec2(0.,e))*3.+vec2(t*.5,t*.2),t*.2)))*1.3);
       vec3 v=normalize(cameraPosition-vW);bool abajo=cameraPosition.y<vW.y;if(abajo)n=-n;
       float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.);
       vec3 dulce=vec3(.11,.17,.06),mar=vec3(.012,.2,.24);vec3 c=mix(dulce,mar,clamp(uSal/30.,0.,1.));c=mix(c,vec3(.005,.09,.19),smoothstep(-4.,-11.,vW.x));
       vec3 ref=mix(vec3(.6,.74,.82),vec3(.17,.2,.25),osc);c=mix(c,ref,fr*.75);
       c+=vec3(2.,1.7,1.1)*pow(max(dot(reflect(-v,n),s),0.),220.)*(1.-osc);
       float espuma=smoothstep(.45,1.,vP)*smoothstep(.4,.75,fbm(vec3(p*3.5-vec2(t*3.,0.),t))*1.2+vP*.15);c=mix(c,vec3(.86,.93,.95),espuma*.9);
       float a=mix(.4,.85,fr)+espuma*.5;if(abajo){c=mix(vec3(.04,.3,.32),vec3(.65,.9,.85),smoothstep(.1,.7,fr+o*.35));a=.75;}
       gl_FragColor=vec4(c,clamp(a,0.,.95));}` });
  const sup = new THREE.Mesh(new THREE.PlaneGeometry(9 - X0, ZF - Z0, 220, 44).rotateX(-Math.PI / 2).translate((X0 + 9) / 2, 0, (Z0 + ZF) / 2), aguaM); sup.frustumCulled = false; sup.renderOrder = 3; escena.add(sup);
  // cara frontal del agua (y costado del mar): sigue a las olas y deja ver bajo la superficie
  const caraM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uAgua,
    vertexShader: `${OLA} attribute float aV,aF;varying vec3 vW;varying float vS,vV;void main(){vec3 p=position;float y=ola(p.xz);vS=y;vV=aV;p.y=mix(min(aF,y),y,aV);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vW;varying float vS,vV;uniform float t,uSal,bajo;${GLSL_RUIDO}
      void main(){float d=vS-vW.y;vec3 c=mix(vec3(.1,.2,.07),vec3(.02,.3,.36),clamp(uSal/30.,0.,1.));c=mix(c,vec3(.004,.05,.13),smoothstep(.2,2.8,d));
       float rayo=pow(vnoise(vec3((vW.x+vW.y*.45)*2.2,t*.35,0.)),3.)*smoothstep(1.8,0.,d);c+=vec3(.16,.34,.3)*rayo;
       float linea=smoothstep(.07,.015,d);c=mix(c,vec3(.75,.93,.95),linea);
       gl_FragColor=vec4(c,clamp(.2+smoothstep(0.,2.6,d)*.34+linea*.6,0.,.92)*(1.-bajo));}` });
  const carasAgua = [];
  const cara = (n, f) => {
    const P = [], v = [], F = [], I = [];
    for (let i = 0; i <= n; i++) { const [x, z] = f(i / n); P.push(x, 0, z, x, 0, z); v.push(0, 1); F.push(0, 0); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(v, 1)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, caraM); m.frustumCulled = false; m.renderOrder = 4; escena.add(m); carasAgua.push({ g, n, f });
  };
  cara(220, k => [mez(X0, 9, k), ZF + .012]); cara(50, k => [X0 - .01, mez(Z0, ZF, k)]);
  const mojar = () => { for (const { g, n, f } of carasAgua) { const a = g.attributes.aF; for (let i = 0; i <= n; i++) { const [x, z] = f(i / n), h = H(x, z); a.setX(i * 2, h); a.setX(i * 2 + 1, h); } a.needsUpdate = true; } };
  mojar();

  // ═══════════ Mangle rojo ═══════════
  const cortezaM = detallar(std({ color: 0x8a5a3c, roughness: .82 }), { escala: 5, estirar: [1, .35, 1], relieve: .03, color2: 0x4e3122, contraste: 1.8, extra: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.5,.42),smoothstep(.66,.74,fbm(vObj*2.4+9.))*.7);' });
  const hojaG = (() => { const pos = [], ix = [], n = 3; for (let j = 0; j <= n; j++) { const t = j / n, an = .095 * Math.sin(Math.PI * Math.min(.96, t * .9 + .05)) ** .8; for (const s of [-1, 0, 1]) pos.push(s * an, Math.abs(s) * .025 - t * t * .03, t * .27); if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const hojaM = std({ color: 0xffffff, roughness: .38, side: THREE.DoubleSide, envMapIntensity: .8 });
  const uHoja = { t: tiempo, viento: { value: .35 }, mal: { value: 0 }, brillo: { value: 0 } };
  hojaM.onBeforeCompile = s => {
    Object.assign(s.uniforms, uHoja);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t,viento;varying vec3 vO;varying float vId;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;{vec3 o=instanceMatrix[3].xyz;vId=fract(sin(dot(o,vec3(12.9,78.2,37.7)))*4375.5);transformed.y+=sin(t*(2.+viento*5.)+o.x*4.+o.z*3.+o.y*5.)*.06*viento*position.z*4.;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float mal,brillo,t;varying vec3 vO;varying float vId;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=1.+.5*smoothstep(.007,.0,abs(vO.x));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.36,.03),step(vId,mal*.85));diffuseColor.rgb+=vec3(.9)*brillo*step(.86,fract(vO.z*61.+vId*7.))*step(.6,fract(vO.x*83.+vId*3.));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;');
  };
  const verdes = [0x2f6a1e, 0x3f8024, 0x559128, 0x24541c, 0x6aa030];
  function variante(semilla, grande) {
    const r = azar(semilla), l = [], raices = [];
    const t = (pts, rad, seg = 14, lados = 6) => l.push({ geo: tubo(pts, rad, seg, lados) });
    const y1 = 1, alto = grande ? 2.75 : 2.5;
    t([[0, y1 - .4, 0], [.05, y1 + .15, .02], [-.07, y1 + .75, -.02], [.03, alto, 0]], .11, 10, 7);
    const n = 13;
    for (let i = 0; i < n; i++) { // raíces zancudas: salen del tronco, arquean y se clavan en el fango
      const a = i / n * Math.PI * 2 + r() * .45, d = .45 + r() * .85, h = .55 + d * .45 + r() * .3, c = Math.cos(a), s = Math.sin(a);
      const pts = [[0, h + .18, 0], [c * d * .32, h + .24, s * d * .32], [c * d * .72, h * .7, s * d * .72], [c * d * .94, h * .25, s * d * .94], [c * d, -.3, s * d]];
      t(pts, .038 + r() * .022, 12, 5); raices.push([c * d, s * d]);
      if (r() < .5) t([[c * d * .72, h * .7, s * d * .72], [c * d * 1.05 - s * .2, h * .35, s * d * 1.05 + c * .2], [c * d * 1.18 - s * .26, -.3, s * d * 1.18 + c * .26]], .024, 7, 4);
    }
    for (let i = 0; i < 3; i++) { const x = (r() - .5) * .9, z = (r() - .5) * .9; t([[x, alto - .25, z], [x * 1.05, 1.2 + r() * .4, z * 1.05], [x * 1.12, .5 + r() * .5, z * 1.12]], .012, 5, 3); }
    const copas = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r(), d = i ? .55 + r() * .45 : 0, p = [Math.cos(a) * d, alto + .05 + r() * .5 + (i ? 0 : .45), Math.sin(a) * d * .85]; copas.push(p); t([[0, alto - .55 - r() * .25, 0], [p[0] * .5, p[1] - .45, p[2] * .5], p], .042, 7, 4); }
    const hojas = [], cols = [];
    for (let i = 0; i < 80; i++) { // rosetas de hojas brillantes
      const c = copas[i % copas.length], u = r() * 6.283, v = Math.acos(r() * 1.5 - .5), q = .5 + r() * .16, p = [c[0] + Math.sin(v) * Math.cos(u) * q, c[1] + Math.cos(v) * q * .62, c[2] + Math.sin(v) * Math.sin(u) * q];
      for (let k = 0; k < 5; k++) { const a = k * 1.256 + r() * .5, s = .85 + r() * .55; hojas.push(matriz(p[0], p[1], p[2], 0, 0, 0, 1).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.75 + r() * .8, a, (r() - .5) * .6, 'YXZ'))).scale(V(s, s, s))); cols.push(verdes[Math.floor(r() * 5)]); }
    }
    const vain = []; // propágulos colgantes
    for (let i = 0; i < 16; i++) { const c = copas[i % copas.length]; vain.push([c[0] + (r() - .5) * .8, c[1] - .34 - r() * .18, c[2] + (r() - .5) * .7, (r() - .5) * .25]); }
    const propG = new THREE.CylinderGeometry(.014, .026, .42, 4, 1); for (const [x, y, z, g] of vain) l.push({ geo: propG, m: matriz(x, y, z, g, 0, g), color: 0xffffff });
    return { madera: unir(l), hojas, cols, raices };
  }
  const VAR = [variante(3, true), variante(8, false), variante(15, false)];
  const POS = [[-2.9, .75, 1], [.15, .45, .93], [3, .6, .8], [-1.5, -1.25, 1], [1.7, -1.1, 1.05], [-3.9, -1.6, .92], [4.1, -1.7, .82], [0, -2.7, 1.1], [-2.6, -3.1, 1.05], [2.7, -3, 1], [-4.2, -3.9, .95], [4.4, -3.6, .85], [-1.3, -4.5, 1.15], [1.3, -4.7, 1.1], [3.4, -5.2, 1], [-3.2, -5.6, 1.05], [0, -6.4, 1.15], [-4.6, -6.5, 1], [2.2, -6.8, 1.05], [4.7, -6, .9], [-1.9, -7, 1], [4.6, -.35, .7]];
  const orden = [...POS.keys()].map(i => [i, R()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  const tocon = new THREE.CylinderGeometry(.1, .15, .55, 9).translate(0, .78, 0), corte = new THREE.CircleGeometry(.1, 12).rotateX(-Math.PI / 2).translate(0, 1.056, 0), corteM2 = std({ color: 0xe0955a, roughness: .7 });
  const arboles = POS.map(([x, z, s], i) => {
    const v = VAR[i % 3], g = new THREE.Group(), base0 = base(x); g.position.set(x, base0, z); g.scale.setScalar(s); g.rotation.y = i * 2.4; escena.add(g);
    const copa = new THREE.Group(); g.add(copa);
    pon(v.madera, cortezaM, 0, 0, 0, copa).castShadow = i < 12;
    const h = new THREE.InstancedMesh(hojaG, hojaM, v.hojas.length); v.hojas.forEach((m, k) => { h.setMatrixAt(k, m); h.setColorAt(k, C(v.cols[k]).multiplyScalar(.85 + (i % 4) * .09)); }); h.castShadow = i < 8; h.receiveShadow = true; h.frustumCulled = false; copa.add(h);
    const muñon = new THREE.Group(); g.add(muñon); pon(tocon, cortezaM, 0, 0, 0, muñon); pon(corte, corteM2, 0, 0, 0, muñon);
    for (let k = 0; k < 7; k++) { const a = k * .9, d = .45 + (k % 3) * .2; pon(tubo([[0, .75, 0], [Math.cos(a) * d * .6, .65, Math.sin(a) * d * .6], [Math.cos(a) * d, -.25, Math.sin(a) * d]], .035, 10, 5), cortezaM, 0, 0, 0, muñon); }
    muñon.visible = false;
    return { g, copa, muñon, x, z, s, base: base0, orden: orden.indexOf(i), caida: 0, v };
  });
  // brinzales y neumatóforos cerca de la orilla
  {
    const n = 260, palo = new THREE.ConeGeometry(.018, .3, 5).translate(0, .15, 0);
    const pn = instancias(palo, std({ color: 0x5a3f28, roughness: .9 }), n, i => { const x = mez(2, 5.2, R()), z = mez(Z0 + .3, ZF - .2, R()); return matriz(x, H(x, z) - .04, z, (R() - .5) * .3, 0, (R() - .5) * .3, .7 + R() * .7); }); escena.add(pn);
  }
  // ostras pegadas a las raíces
  const ostras = (() => {
    const g = new THREE.IcosahedronGeometry(1, 0), m = std({ color: 0xffffff, roughness: .6, flatShading: true }), lista = [];
    for (const a of arboles.slice(0, 7)) for (let k = 0; k < 40; k++) { const p = a.v.raices[k % a.v.raices.length], u = .88 + R() * .1, q = V(p[0] * u, .12 + R() * .5, p[1] * u).applyEuler(a.g.rotation).multiplyScalar(a.s).add(a.g.position); lista.push([q, a]); }
    const im = instancias(g, m, lista.length, i => matriz(lista[i][0].x, lista[i][0].y, lista[i][0].z, R() * 3, R() * 3, 0, .045 + R() * .03, .025, .04), { sombra: false }); colorear(im, (i, c) => c.set([0x9a948a, 0xb9ac96, 0x6f6a66][i % 3])); escena.add(im); return { im, lista };
  })();

  // ═══════════ Peces ═══════════
  const pezG = (() => {
    const l = [], cuerpo = new THREE.SphereGeometry(1, 12, 8); const p = cuerpo.attributes.position, col = new Float32Array(p.count * 3), c = C(0);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cola = 1 - .55 * suave(.1, -1, x); p.setXYZ(i, x * .16, y * .065 * cola, z * .03 * cola); c.set(y > .45 ? 0x6a8a3a : y < -.4 ? 0xf4f0da : 0xf2c522); if (Math.abs(Math.sin(x * 7.5 + .6)) > .86 && y > -.35) c.set(0x23303a); if (x > .52 && x < .82 && Math.abs(y - .2) < .3 && Math.abs(z) > .35) c.set(0x080808); col.set([c.r, c.g, c.b], i * 3); }
    cuerpo.computeVertexNormals(); cuerpo.setAttribute('color', new THREE.BufferAttribute(col, 3)); cuerpo.deleteAttribute('uv');
    const aleta = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); const k = C(0xf0a81c), cc = []; for (let i = 0; i < pts.length; i++) cc.push(k.r, k.g, k.b); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex([...Array(pts.length).keys()]); return g; };
    const partes = [cuerpo, aleta([[-.13, 0, 0], [-.23, .075, 0], [-.2, 0, 0], [-.13, 0, 0], [-.2, 0, 0], [-.23, -.075, 0]]), aleta([[.05, .055, 0], [-.07, .11, 0], [-.09, .04, 0]]), aleta([[-.02, -.05, 0], [-.09, -.09, 0], [-.09, -.035, 0]])];
    const P = [], N = [], K = [], I = []; let b = 0; for (const g of partes) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); K.push(...g.attributes.color.array); for (const i of g.index.array) I.push(i + b); b += g.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
  })();
  const pezM = std({ vertexColors: true, roughness: .3, metalness: .25, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .0 });
  pezM.onBeforeCompile = s => { s.uniforms.t = tiempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(t*11.+position.x*16.+instanceMatrix[3].x*9.)*.035*smoothstep(.08,-.22,position.x);'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*.12;'); };
  const NP = 120;
  const peces = instancias(pezG, pezM, NP, () => matriz(0, -99, 0), { sombra: false, recibe: false }); peces.frustumCulled = false; escena.add(peces);
  const nado = Array.from({ length: NP }, (_, i) => { // los primeros viven junto a los árboles del frente
    const a = arboles[i % 5 === 4 ? 3 + Math.floor(R() * 4) : i % 3];
    return { cx: a.x + (R() - .5) * 1.5, cz: i % 5 === 4 ? a.z + (R() - .5) : mez(-.4, 1.85, R()), h: R(), rx: .2 + R() * .55, rz: .06 + R() * .2, w: (.35 + R() * .6) * (R() < .5 ? -1 : 1), f: R() * 7, s: .65 + R() * .55 };
  });
  const grandes = [0, 1, 2].map(i => { const m = new THREE.InstancedMesh(pezG, pezM, 1); m.setColorAt(0, C([0x9fb8c8, 0x8aa6bd, 0xb0c4d0][i])); m.frustumCulled = false; escena.add(m); return { m, i }; });

  // ═══════════ Cangrejos ═══════════
  function cangrejo() {
    const g = new THREE.Group(), rojo = std({ color: 0xc93a1c, roughness: .32 }), azul = std({ color: 0x27406a, roughness: .3, metalness: .2 }), crema = std({ color: 0xf0d9a8, roughness: .4 });
    const cuerpo = pon(mallaSDF((x, y, z) => smin(elip(x, y, z, 0, 0, 0, .17, .08, .14), elip(x, y, z, .06, .015, 0, .11, .075, .17), .06), [-.22, -.11, -.2], [.22, .12, .2], .018), azul, 0, .13, 0, g);
    cuerpo.rotation.z = .12;
    const patas = [], pinzas = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(.06 - i * .065, .12, s * .12); g.add(p); const dx = .07 - i * .06; pon(tubo([[0, 0, 0], [dx * .6, .09, s * .13], [dx, -.02, s * .22], [dx * 1.15, -.13, s * .25]], .016, 10, 5), rojo, 0, 0, 0, p); patas.push(p); }
      const q = new THREE.Group(); q.position.set(.12, .12, s * .09); g.add(q); pon(tubo([[0, 0, 0], [.1, .03, s * .09], [.17, .02, s * .03]], .024, 8, 6), rojo, 0, 0, 0, q);
      pon(new THREE.SphereGeometry(1, 12, 8).scale(.075, .045, .035), rojo, .22, .025, s * .02, q); const d = pon(new THREE.ConeGeometry(.018, .09, 7).rotateZ(-Math.PI / 2), crema, .31, .042, s * .02, q); pon(new THREE.ConeGeometry(.018, .09, 7).rotateZ(-Math.PI / 2), crema, .31, .006, s * .02, q); pinzas.push({ q, d, s });
      pon(new THREE.CylinderGeometry(.008, .008, .07, 5), rojo, .14, .21, s * .045, g); pon(new THREE.SphereGeometry(.018, 8, 6), std({ color: 0x0a0a0a, roughness: .15 }), .14, .25, s * .045, g);
    }
    g.traverse(o => { o.castShadow = false; });
    escena.add(g); return { g, patas, pinzas };
  }
  // dos sobre las raíces del frente y el resto en el fango
  const raizDe = (a, k, y) => { const p = arboles[a].v.raices[k]; const q = V(p[0] * .9, y, p[1] * .9).applyEuler(arboles[a].g.rotation).multiplyScalar(arboles[a].s).add(arboles[a].g.position); return q; };
  const masAlFrente = a => { let m = 0, z = -99; arboles[a].v.raices.forEach((_, k) => { const q = raizDe(a, k, .5); if (q.z > z) { z = q.z; m = k; } }); return m; };
  const cangrejos = [
    { sobre: 0 }, { sobre: 1 }, { p: [-1.3, 1.55] }, { p: [1.6, 1.4] }, { p: [4.4, 1.2] }, { p: [5, -.4] }, { p: [4.8, -2.6] }
  ].map((d, i) => ({ ...cangrejo(), d, f: i * 2.1, k: d.sobre === undefined ? 0 : masAlFrente(d.sobre), esc: i < 2 ? 1.15 : .9 }));

  // ═══════════ Garza ═══════════
  const garza = new THREE.Group(); garza.position.set(4.75, 0, 1.25); garza.rotation.y = Math.PI - .25; escena.add(garza);
  let cuello;
  {
    const pluma = detallar(std({ color: 0xf6f7f4, roughness: .62, emissive: 0x404448, emissiveIntensity: .35 }), { escala: 6, estirar: [.5, 2, 2], relieve: .025, color2: 0xdce4e8, contraste: 1.6 });
    const cuerpo = mallaSDF((x, y, z) => { let d = elip(x - .0, y + x * .22, z, 0, 0, 0, .42, .2, .16); d = smin(d, caps(x, y, z, [-.22, .02, 0], [-.72, -.24, 0], .12, .018), .09); d = smin(d, elip(x, y, Math.abs(z), -.08, .01, .13, .34, .13, .05), .04); return smin(d, elip(x, y, z, .24, .03, 0, .19, .17, .13), .12); }, [-.78, -.32, -.24], [.5, .28, .24], .024);
    pon(cuerpo, pluma, 0, 1.08, 0, garza);
    cuello = new THREE.Group(); cuello.position.set(.32, 1.13, 0); garza.add(cuello);
    const pts = [[0, 0, 0], [.22, .14, 0], [.2, .36, 0], [.08, .54, 0], [.12, .74, 0], [.22, .8, 0]].map(p => V(...p)), curva = new THREE.CatmullRomCurve3(pts), l = [];
    for (let i = 0; i <= 44; i++) { const u = i / 44, q = curva.getPoint(u); l.push({ geo: new THREE.SphereGeometry(mez(.085, .038, Math.min(1, u * 2.2)), 8, 6), m: matriz(q.x, q.y, q.z) }); }
    pon(unir(l), pluma, 0, 0, 0, cuello);
    pon(new THREE.SphereGeometry(1, 16, 12).scale(.11, .065, .058), pluma, .27, .8, 0, cuello);
    pon(new THREE.ConeGeometry(.032, .34, 10).rotateZ(-Math.PI / 2), std({ color: 0xf2a81c, roughness: .35 }), .52, .785, 0, cuello).rotation.z = -.06;
    for (const s of [-1, 1]) { pon(new THREE.SphereGeometry(.016, 8, 6), std({ color: 0x141006, roughness: .15 }), .3, .815, s * .05, cuello); }
    pon(tubo([[.24, .84, 0], [.08, .88, 0], [-.14, .84, 0]], .008, 10, 4), pluma, 0, 0, 0, cuello);
    const pataM = std({ color: 0x2a2620, roughness: .5 });
    for (const s of [-1, 1]) { const dx = s * .09; pon(tubo([[.02 + dx, .98, s * .07], [-.07 + dx, .52, s * .08], [.04 + dx, 0, s * .09]], .019, 14, 6), pataM, 0, 0, 0, garza); for (const a of [-.5, 0, .5, Math.PI]) pon(tubo([[.04 + dx, .012, s * .09], [.04 + dx + Math.cos(a) * .14, .008, s * .09 + Math.sin(a) * .14]], .011, 2, 4), pataM, 0, 0, 0, garza); }
    garza.scale.setScalar(1.15);
  }

  // ═══════════ Costa: palafito, bote, palmas, cerro ═══════════
  const madera = detallar(std({ color: 0xa2743f, roughness: .75 }), { escala: 3, estirar: [4, .5, 4], relieve: .03, color2: 0x62421f, contraste: 1.5 });
  const casa = new THREE.Group(); casa.position.set(7.9, 0, -.9); casa.rotation.y = -.35; escena.add(casa);
  {
    for (const x of [-1, 1]) for (const z of [-.75, .75]) pon(new THREE.CylinderGeometry(.07, .08, 1.9, 7), madera, x, .55, z, casa);
    pon(new THREE.BoxGeometry(2.5, .12, 2), madera, 0, 1.35, 0, casa);
    const pared = detallar(std({ color: 0x2f9a98, roughness: .8 }), { escala: 2, estirar: [6, .2, 6], relieve: .06, color2: 0x1f7a7c, contraste: 2.5 });
    pon(new THREE.BoxGeometry(1.9, 1, 1.45), pared, 0, 1.9, -.1, casa);
    const oscuro = std({ color: 0x1a140e, roughness: .9 }), marco = std({ color: 0xf2e6c8, roughness: .7 });
    for (const [x, y, a, b] of [[-.5, 1.75, .42, .68], [.4, 1.98, .46, .38]]) { pon(new THREE.BoxGeometry(a + .1, b + .1, .03), marco, x, y, .63, casa); pon(new THREE.BoxGeometry(a, b, .03), oscuro, x, y, .645, casa); }
    const techo = new THREE.ConeGeometry(1.75, .85, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, .9); pon(techo, detallar(std({ color: 0xc9522e, roughness: .6, metalness: .2, flatShading: true }), { escala: 4, color2: 0x8a3418, contraste: 1.8 }), 0, 2.82, -.1, casa);
    for (const x of [-1.18, -.4, .4, 1.18]) pon(new THREE.CylinderGeometry(.025, .025, .45, 6), marco, x, 1.63, .95, casa); pon(new THREE.BoxGeometry(2.42, .05, .05), marco, 0, 1.86, .95, casa);
    // persona en el portal
    pon(new THREE.CylinderGeometry(.09, .12, .42, 10), std({ color: 0xe8b820 }), .75, 1.9, .78, casa); pon(new THREE.SphereGeometry(.11, 14, 10), std({ color: 0x8a5a3c }), .75, 2.23, .78, casa); for (const s of [-1, 1]) pon(new THREE.CylinderGeometry(.04, .04, .3, 6), std({ color: 0x2a3a55 }), .75 + s * .05, 1.55, .78, casa);
  }
  const bote = new THREE.Group(); bote.position.set(6.5, 0, 1.2); bote.rotation.y = 1.15; escena.add(bote);
  { const casco = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(.75, .3, .3); pon(casco, std({ color: 0xd9dde0, roughness: .4, side: THREE.DoubleSide }), 0, .22, 0, bote); pon(new THREE.TorusGeometry(1, .045, 6, 40).rotateX(Math.PI / 2).scale(.75, 1, .3), std({ color: 0xc23b2a, roughness: .4 }), 0, .22, 0, bote); for (const x of [-.25, .25]) pon(new THREE.BoxGeometry(.12, .04, .52), madera, x, .18, 0, bote); }
  {
    const hoja = (() => { const pos = [], ix = []; for (let j = 0; j <= 16; j++) { const t = j / 16, an = .3 * Math.sin(Math.PI * Math.min(t * .95 + .05, 1)) * (j % 2 ? .55 : 1); for (const s of [-1, 0, 1]) pos.push(s * an, -t * t * 1.05 - Math.abs(s) * .07 + t * .55, t * 1.8); if (j) { const a = (j - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setIndex(ix); h.computeVertexNormals(); return h; })();
    const verde = std({ color: 0x4f8a2a, roughness: .65, side: THREE.DoubleSide }), tronco = std({ color: 0x8a7050, roughness: .95 });
    for (const [x, z, h, i] of [[10.6, -2.6, 3.6, .7], [9.6, -5.4, 4.2, -.5], [11.2, 0, 2.7, .4], [7.5, -6.5, 3.2, .3]]) { pon(tubo([[x, .6, z], [x + i * .25, h * .6, z], [x + i, h, z]], .13, 18, 7), tronco); for (let k = 0; k < 9; k++) { const l = pon(hoja, verde, x + i, h, z); l.rotation.set(-.2 + (k % 3) * .22, k * .72 + x, 0, 'YXZ'); } }
    const mata = new THREE.ConeGeometry(.03, .35, 3, 1, true).translate(0, .17, 0);
    const im = instancias(mata, std({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide }), 500, i => { const x = mez(6.9, 11.9, R()), z = mez(Z0 + .2, ZF - .15, R()); return matriz(x, H(x, z) - .02, z, (R() - .5) * .9, R() * 6, (R() - .5) * .9, .6 + R() * .8); }, { sombra: false }); colorear(im, (i, c) => c.set([0x5d8a2c, 0x86a03a, 0x42701f][i % 3])); escena.add(im);
    // cerros lejanos
    const g = new THREE.PlaneGeometry(160, 50, 120, 36).rotateX(-Math.PI / 2).translate(0, 0, -44), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = suave(-24, -40, z); p.setY(i, -6 + d * (6.5 + fbm(x * .06, z * .06, 3, 4) * 9 + suave(-5, 30, x) * 4)); } g.computeVertexNormals();
    const m = pon(g, detallar(std({ color: 0x2f5a30, roughness: 1 }), { escala: .8, relieve: .6, color2: 0x47702c, contraste: 2.5 })); m.castShadow = m.receiveShadow = false;
    // mar abierto hasta el horizonte
    const marL = pon(new THREE.PlaneGeometry(200, 140).rotateX(-Math.PI / 2), detallar(std({ color: 0x1d5a6e, roughness: .25, metalness: .3 }), { escala: .55, estirar: [1, 1, 3], relieve: .35, color2: 0x2f7a88, contraste: 1.8 }), 0, -4.7, -26); marL.castShadow = marL.receiveShadow = false;
  }

  // ═══════════ Burbujas, CO₂, lluvia, salpicaduras ═══════════
  const puntos = (n, opciones) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, ...opciones })); p.frustumCulled = false; p.renderOrder = 6; escena.add(p); return p; };
  const burbujas = puntos(90, { size: .09, color: 0xd8f6ff, opacity: .6 });
  const gas = puntos(150, { size: .3, color: 0x8a5a48, opacity: 0 });
  const salpica = puntos(260, { size: .17, color: 0xffffff, opacity: 0 });
  const vs = Array.from({ length: 260 }, () => V());
  const NLL = 500, llg = new THREE.BufferGeometry(), llp = new Float32Array(NLL * 6); llg.setAttribute('position', new THREE.BufferAttribute(llp, 3));
  const lluvia = new THREE.LineSegments(llg, new THREE.LineBasicMaterial({ color: 0xcfe2f2, transparent: true, opacity: 0, depthWrite: false })); lluvia.frustumCulled = false; escena.add(lluvia);
  const gotas = Array.from({ length: NLL }, () => [mez(X0, X1, R()), R() * 9, mez(Z0, ZF + 2, R())]);
  const mot = polvo(220, [20, 5, 8], 0xfff0c0, .03, .45); mot.position.y = .4; escena.add(mot);

  // ═══════════ Estado y cámaras ═══════════
  let tT = -1, golpeado = false, vidaS = 0, vista = 'inicio', dicho = {}, criasVis = crias(E), vivosVis = 1, eroObj = ero;
  const camaras = {
    inicio: { pos: [-.5, 5.4, 16.6], mira: [.1, .35, -.9], fov: 39, ampMax: 2.2 },
    raices: { pos: [-.7, 1.35, 8.6], mira: [-1, .25, 0], fov: 37 },
    bajo: { pos: [-1.9, -.5, 7.4], mira: [-1.1, -.6, .4], fov: 35 },
    costa: { pos: [7.6, 3.2, 10.5], mira: [5.4, .65, -.4], fov: 38 }
  };
  const textoMarea = m => m < .34 ? 'baja' : m < .67 ? 'media' : 'alta';
  const decir = (id, txt, s = 6) => { if (dicho[id]) return; dicho[id] = 1; avisar(txt, s); };
  const sincronizar = () => { E.marea = val.marea; E.sal = val.sal; E.tala = val.tala; U.alt.value = altOla(E); eroObj = erosion(E); };

  function lanzarTormenta() {
    if (tT >= 0) { avisar('La tormenta todavía está pasando.'); return; }
    tT = 0; golpeado = false; audio.efecto('temblor', .5);
    avisar(val.tala > .6 ? 'Viene una marejada y casi no queda manglar que la frene.' : 'Viene una marejada. Mira cómo cambia la ola al cruzar las raíces.', 4);
    if (vista !== 'inicio' && vista !== 'costa') esc.ir(camaras.inicio);
  }

  const puntoToque = (ray) => {
    const h = ray.intersectObjects([garza, ...cangrejos.map(c => c.g), ...arboles.map(a => a.copa), suelo, casa], true)[0];
    // los peces son pequeños: se toca cerca de ellos
    let cerca = null, dm = .22; const m = new THREE.Matrix4(), q = V();
    for (let i = 0; i < NP; i++) { peces.getMatrixAt(i, m); q.setFromMatrixPosition(m); const d = ray.ray.distanceToPoint(q); if (d < dm) { dm = d; cerca = q.clone(); } }
    if (h) { for (let o = h.object; o; o = o.parent) { if (o === garza) return ['garza']; if (cangrejos.some(c => c.g === o)) return ['cangrejo', cangrejos.find(c => c.g === o)]; } }
    if (cerca && (!h || ray.ray.origin.distanceTo(cerca) < h.distance + .8)) return ['pez'];
    if (!h) return null;
    for (let o = h.object; o; o = o.parent) { const a = arboles.find(a => a.copa === o); if (a) return a.copa.visible ? [h.point.y < a.base + 1.5 ? 'raiz' : 'mangle'] : null; }
    return null;
  };

  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = V(), ss = V(), eu = new THREE.Euler();
  return {
    ambiente: 'agua', valores: val, camaras,
    puntos: [
      { id: 'mangle', n: 'Mangle rojo', p: () => arboles[1].copa.visible ? [.15, 2.95, .45] : [.15, .6, .45], cam: 'raices' },
      { id: 'raiz', n: 'Raíces zancudas', p: () => [-2.35, U.nivel.value + .4, 1.45], cam: 'raices' },
      { id: 'cangrejo', n: 'Cangrejo', p: () => [cangrejos[3].g.position.x, cangrejos[3].g.position.y + .45, cangrejos[3].g.position.z], cam: 'bajo' },
      { id: 'pez', n: 'Peces juveniles', p: () => [-1.2, U.nivel.value - .5, 1.7], cam: 'bajo' },
      { id: 'garza', n: 'Garza blanca', p: () => [4.75, garza.position.y + 2.5, 1.25], cam: 'costa' }
    ],
    controles: [
      { id: 'marea', t: 'r', n: 'Marea: baja ↔ alta', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'sal', t: 'r', n: 'Sal del agua', min: 0, max: 40, paso: 1, u: 'g/L', d: 0 },
      { id: 'tala', t: 'r', n: 'Manglar talado', min: 0, max: 1, paso: .05, pct: 1 }, { id: 'tormenta', t: 'b', n: 'Lanzar tormenta', pri: 1 }, { id: 'reiniciar', t: 'b', n: 'Restaurar todo', chico: 1 }
    ],
    poner(k, v) {
      if (k === 'tormenta') { lanzarTormenta(); return; }
      if (k === 'reiniciar') { Object.assign(E, inicial()); val.marea = E.marea; val.sal = E.sal; val.tala = 0; tT = -1; dicho = {}; sincronizar(); audio.efecto('toque'); return true; }
      if (!(k in val)) return;
      const antes = val[k]; val[k] = k === 'sal' ? lim(+v, 0, 40) : lim(+v, 0, 1); sincronizar();
      if (k === 'tala') {
        const n0 = Math.round(antes * arboles.length), n1 = Math.round(val.tala * arboles.length);
        if (n1 > n0) { audio.efecto('rebote', 1); decir('tala', 'Al talar se pierden las raíces: los peces quedan sin refugio, el suelo libera carbono y las olas pasan.', 7); } else if (n1 < n0) { audio.efecto('burbuja'); decir('siembra', 'Restaurar devuelve el refugio, pero un manglar real tarda muchos años en volver a crecer.', 6); }
      } else if (k === 'marea') { audio.efecto('gota'); decir('marea', 'Con la marea alta, más raíces quedan bajo el agua: hay más escondites para los peces.', 5); }
      else { audio.efecto('toque'); if (val.sal > 30) decir('sal', `El mangle rojo filtra sal en sus raíces, pero con más de ${SAL_MAR} g/L (como el mar o más) le cuesta crecer.`, 6); else if (val.sal < 5) decir('dulce', 'En agua casi dulce el mangle sobrevive, pero otras plantas le ganan el espacio.', 6); }
      decir('escala', 'Los animales se ven más grandes de lo real para que los encuentres.', 4);
    },
    estado: () => ({ ...val, ...estadoModelo(E) }),
    lecturas() {
      const lib = co2Liberado(E);
      return [['Marea', textoMarea(val.marea)], ['Sal del agua', `${fmt(val.sal, 0)} g/L${val.sal < 1 ? ' (dulce)' : val.sal >= 33 ? ' (como el mar)' : ' (salobre)'}`], ['Peces juveniles', `${fmt(crias(E) * 100, 0)} % del máximo`], ['Carbono guardado', `≈ ${fmt(carbono(E), 0)} t/ha${lib > 1 ? ` · ${fmt(lib, 0)} t de CO₂ al aire` : ''}`], ['Ola que llega a la costa', `≈ ${fmt(altOla(E) * 100, 0)} % de su altura`], ['Erosión de la orilla', `${fmt(erosion(E) * 100, 0)} %`]];
    },
    grafica: {
      titulo: 'Altura de la ola al cruzar el manglar', leyenda: [['Ahora', '#6fd6ff'], ['Sin manglar', '#ff8a60']],
      dibujar(g, w, h) {
        const X = u => 8 + u * (w - 16), Y = a => h - 16 - a * (h - 26);
        g.fillStyle = 'rgba(70,170,90,.22)'; g.fillRect(X(.25), 4, X(.75) - X(.25), h - 20);
        const linea = (alt, col) => { g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u < .25 ? 1 : u > .75 ? alt : Math.exp(Math.log(alt) * (u - .25) / .5); i ? g.lineTo(X(u), Y(a)) : g.moveTo(X(u), Y(a)); } g.stroke(); };
        linea(altOla({ marea: val.marea, tala: 1 }), '#ff8a60'); linea(altOla(E), '#6fd6ff');
        g.fillStyle = 'rgba(220,230,255,.85)'; g.font = '10px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('mar', X(.11), h - 4); g.fillText('manglar', X(.5), h - 4); g.fillText('costa', X(.89), h - 4);
        g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '700 12px Figtree,sans-serif'; g.fillText(`${Math.round(altOla(E) * 100)} %`, X(1), Y(altOla(E)) - 6);
      }
    },
    alIr(k) { vista = k; },
    foco: () => esc.orb.d,
    sobre: ray => !!puntoToque(ray),
    tocar(ray) {
      const h = puntoToque(ray); if (!h) return; const [id, c] = h;
      if (c) c.susto = 1.2; audio.efecto(id === 'pez' ? 'burbuja' : 'toque'); return id;
    },
    tick(dt, t) {
      tiempo.value = t; mot.userData.u.t.value = t;
      const k = 1 - Math.exp(-dt * 3);
      U.nivel.value = mez(U.nivel.value, nivelDe(val.marea), k); U.sal.value = mez(U.sal.value, val.sal, k); const nivel = U.nivel.value;
      if (Math.abs(ero - eroObj) > .004) { ero = Math.abs(ero - eroObj) < .008 ? eroObj : mez(ero, eroObj, 1 - Math.exp(-dt * 1.4)); moldear(); mojar(); }
      criasVis = mez(criasVis, crias(E), k);

      // ——— tala: los árboles caen uno a uno ———
      const talados = Math.round(val.tala * arboles.length); let enPie = 0;
      for (const a of arboles) {
        const cae = a.orden < talados; a.caida = lim(a.caida + (cae ? dt * 1.5 : -dt * 2), 0, 1); const u = a.caida;
        a.copa.visible = u < .999; a.muñon.visible = u > .25; a.copa.rotation.z = u * u * 1.35 * (a.orden % 2 ? 1 : -1) + Math.sin(t * (tT >= 0 ? 7 : 1.2) + a.x * 2) * (tT >= 0 ? .025 : .004) * (1 - u); a.copa.scale.setScalar(1 - suave(.7, 1, u) * .6);
        enPie += 1 - u;
      }
      vivosVis = enPie / arboles.length; U.vivos.value = vivosVis;
      uHoja.mal.value = mez(uHoja.mal.value, 1 - salud(val.sal), k); uHoja.brillo.value = suave(22, 40, val.sal) * .7;

      // ——— tormenta ———
      let osc = 0;
      if (tT >= 0) {
        tT += dt; osc = suave(0, 1.2, tT) * (1 - suave(DUR_T - 1.8, DUR_T, tT));
        U.xw.value = -15 + tT * 4.4; U.amp.value = suave(0, .8, tT) * (1 - suave(DUR_T - 1.5, DUR_T, tT));
        if (!golpeado && U.xw.value >= 5.2) {
          golpeado = true; const antes = erosion(E), g = tormenta(E); eroObj = erosion(E); vidaS = 1.7; audio.efecto('explosion', .35 + altOla(E) * .6);
          const a = altOla(E), pos = salpica.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) { const visible = i < pos.count * a * a * 1.2; pos.setXYZ(i, visible ? mez(4.6, 6.2, Math.random()) : -99, visible ? nivel + Math.random() * .3 : -99, mez(-5, ZF, Math.random())); vs[i].set(.3 + Math.random() * 2.2 * a, 1 + Math.random() * 4.2 * a, (Math.random() - .5) * .6); }
          avisar(`La ola llegó con el ${fmt(a * 100, 0)} % de su altura y la orilla perdió ${fmt((erosion(E) - antes) * 100, 0)} puntos de suelo.${g > .2 ? ' Sin raíces, la costa queda desprotegida.' : ''}`, 7); refrescar();
        }
        if (tT > DUR_T) { tT = -1; U.xw.value = -30; U.amp.value = 0; }
      }
      U.osc.value = osc; dom.userData.u.k.value = 1 - osc * .55; dom.userData.u.n.value = .7 + osc * .3; dom.userData.u.t.value = t * (1 + osc * 6);
      luz.intensity = 3.2 - osc * 2.1; hemi.intensity = .8 - osc * .25; niebla.color.set(0xcfe3ea).lerp(C(0x55636e), osc); uHoja.viento.value = .3 + osc * .9;
      lluvia.visible = osc > .02; if (lluvia.visible) { for (let i = 0; i < NLL; i++) { const g = gotas[i]; g[1] -= dt * 13; g[0] += dt * 3; if (g[1] < -.2) { g[1] += 9; g[0] = mez(X0, X1, Math.random()); } llp.set([g[0], g[1], g[2], g[0] - .1, g[1] + .42, g[2]], i * 6); } llg.attributes.position.needsUpdate = true; lluvia.material.opacity = osc * .45; }
      if (vidaS > 0) { vidaS -= dt; const pos = salpica.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { if (pos.getY(i) < -50) continue; vs[i].y -= 6 * dt; pos.setXYZ(i, pos.getX(i) + vs[i].x * dt, pos.getY(i) + vs[i].y * dt, pos.getZ(i) + vs[i].z * dt); } pos.needsUpdate = true; salpica.material.opacity = lim(vidaS, 0, .9); }
      salpica.visible = vidaS > 0;
      // la casa se ladea si la orilla se come sus pilotes
      casa.rotation.z = mez(casa.rotation.z, suave(.4, 1, ero) * .2, k); casa.position.y = mez(casa.position.y, -suave(.4, 1, ero) * .45, k);
      const alza = tT >= 0 ? Math.max(0, U.amp.value * altOla(E) * Math.exp(-((6.4 - U.xw.value) ** 2) / 2)) : 0;
      bote.position.y = Math.max(H(6.5, 1.2) + .02, nivel - .14 + Math.sin(t * 1.4) * .025) + alza; bote.rotation.z = Math.sin(t * 1.7) * .03 + alza * .5;

      // ——— peces ———
      const n = Math.round(criasVis * NP);
      for (let i = 0; i < NP; i++) {
        const p = nado[i], a = t * p.w + p.f; const x = p.cx + Math.cos(a) * p.rx, z = lim(p.cz + Math.sin(a) * p.rz, Z0 + .2, ZF - .1), fondo = base(x) + .24, techo = nivel - .12;
        const y = techo > fondo ? mez(fondo, techo, p.h) + Math.sin(t * 1.3 + p.f) * .04 : fondo;
        const vx = -Math.sin(a) * p.rx * p.w, vz = Math.cos(a) * p.rz * p.w; qq.setFromEuler(eu.set(0, Math.atan2(-vz, vx), 0));
        peces.setMatrixAt(i, m4.compose(pp.set(x, y, z), qq, ss.setScalar(i < n ? p.s : 0)));
      }
      peces.instanceMatrix.needsUpdate = true;
      for (const { m, i } of grandes) { const a = t * .22 + i * 2.1, x = -8.5 + i * 1.3 + Math.cos(a) * 2, y = -1.4 - i * .35 + Math.sin(a * 2) * .15; qq.setFromEuler(eu.set(0, Math.sin(a) > 0 ? Math.PI : 0, 0)); m.setMatrixAt(0, m4.compose(pp.set(x, y, 1.3 - i * .7), qq, ss.setScalar(3.4 - i * .5))); m.instanceMatrix.needsUpdate = true; }

      // ——— cangrejos y garza ———
      for (const c of cangrejos) {
        c.susto = Math.max(0, (c.susto ?? 0) - dt); const paso = Math.sin(t * .7 + c.f), corre = c.susto > 0;
        if (c.d.sobre !== undefined && arboles[c.d.sobre].copa.visible) { const q = raizDe(c.d.sobre, c.k, .52 + paso * .1 + (corre ? .25 : 0)); c.g.position.set(q.x, q.y - .05, q.z + .1); c.g.rotation.set(0, -Math.PI / 2 + .3, .25); }
        else { const [px, pz] = c.d.p ?? [arboles[c.d.sobre].x + .3, 1.5], x = px + paso * .25 + (corre ? Math.sin(c.susto * 3) * .5 : 0); c.g.position.set(x, H(x, pz) - .01, pz); c.g.rotation.set(0, -Math.PI / 2 + Math.sin(c.f) * .5, 0); }
        c.g.scale.setScalar(c.esc);
        c.patas.forEach((p, i) => { p.rotation.x = Math.sin(t * (corre ? 22 : 2.4) + i * 1.6) * (corre ? .25 : .06) * Math.max(.3, Math.abs(Math.cos(t * .7 + c.f))); });
        for (const q of c.pinzas) { q.q.rotation.z = corre ? .55 : Math.sin(t * 1.6 + c.f + q.s) * .14; q.d.rotation.z = .25 * Math.max(0, Math.sin(t * 3 + c.f + q.s)); }
      }
      const ciclo = (t % 7.5), pica = suave(5, 5.45, ciclo) * (1 - suave(5.9, 6.6, ciclo));
      cuello.rotation.z = -pica * 2.05 + Math.sin(t * .8) * .03;
      garza.position.y = H(4.75, 1.25) - .02;

      // ——— burbujas junto a las raíces y CO₂ que escapa ———
      const bp = burbujas.geometry.attributes.position;
      for (let i = 0; i < bp.count; i++) { const u = (t * (.14 + (i % 7) * .025) + i * .137) % 1, a = arboles[i % 3], x = a.x + Math.sin(i * 7.7) * 1.1 + Math.sin(t * 2 + i) * .03, y0 = base(x) + .1; bp.setXYZ(i, x, nivel > y0 ? mez(y0, nivel - .03, u) : -99, 1.2 + Math.cos(i * 3.1) * .65); }
      bp.needsUpdate = true;
      const gp = gas.geometry.attributes.position, fuga = 1 - vivosVis; gas.material.opacity = Math.min(.85, fuga * 1.8); gas.visible = fuga > .02;
      if (gas.visible) { for (let i = 0; i < gp.count; i++) { const u = (t * (.1 + (i % 5) * .018) + i * .0913) % 1, x = -4 + (i * 2.399) % 8.4, z = 1.9 - ((i * 1.618) % 3.6); gp.setXYZ(i, x + Math.sin(u * 9 + i) * .15, i < gp.count * fuga ? base(x) + u * 3.6 : -99, z); } gp.needsUpdate = true; }

      // ——— dentro del agua ———
      const bajo = esc.camara.position.y < nivel && esc.camara.position.z > ZF ? 1 : 0; uAgua.bajo.value = bajo * .55;
    }
  };
}
