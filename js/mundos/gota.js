// El ciclo del agua: un corte del Caribe panameño a la cordillera, con un lago tipo Gatún, y una gota a la que se puede seguir.
// Las distancias están muy comprimidas y las alturas exageradas; los números salen de js/modelos/gota.js.
import { azar, ruido, fbm, lim, mez, suave, fmt, matriz, unir, instancias, colorear, detallar, texturaPunto, flecha, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { inicial, paso, llover, gota, pasoGota, duracion, evaporacion, reparto, nivelLago, UMBRAL_LLUVIA, ACUIFERO_LLENO, DIAS_POR_SEGUNDO } from '../modelos/gota.js';

const X0 = -14, X1 = 14, Z0 = -8, BASE = -4.4, DIQUE = -3.9;
const PERFIL = [[-14, -2.5], [-9.5, -2], [-7, -1], [-6, -.05], [-5, .9], [-4.2, 1.45], [-3.5, 1.2], [-2.6, -.5], [-1, -1.05], [.6, -.6], [1.7, .85], [2.6, 1.25], [4, 1.75], [5.6, 2.8], [7.2, 4], [8.9, 5.2], [10.2, 4.5], [11.4, 3.9], [12.6, 4.5], [14, 3.7]];
const h0 = x => {
  let i = 0; while (i < PERFIL.length - 2 && x > PERFIL[i + 1][0]) i++;
  const [a, ya] = PERFIL[i], [b, yb] = PERFIL[i + 1], t = lim((x - a) / (b - a), 0, 1);
  const m = k => { const p = PERFIL[Math.max(0, k - 1)], q = PERFIL[Math.min(PERFIL.length - 1, k + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); };
  const t2 = t * t, t3 = t2 * t, d = b - a;
  return (2 * t3 - 3 * t2 + 1) * ya + (t3 - 2 * t2 + t) * d * m(i) + (-2 * t3 + 3 * t2) * yb + (t3 - t2) * d * m(i + 1);
};
const zRio = x => -1.15 + Math.sin(x * 1.5) * .45 + Math.sin(x * 3.1) * .1;
const enRio = x => suave(1.1, 1.9, x) * (1 - suave(8.1, 8.7, x));
function altura(x, z) {
  const atras = suave(-.6, -4, z);
  let h = h0(x) + atras * (suave(2, 7, x) * (.5 + fbm(x * .55, z * .55, 2, 4) * 2.4) + (1 - suave(-6, -4, x)) * 0 + fbm(x * .8, z * .8, 7, 3) * .7 * suave(-6, -4, x));
  h += fbm(x * 1.9, z * 1.9, 5, 3) * .22 * suave(-6.5, -4.5, x);
  if (x > -4.5 && x < -3.4) h = Math.max(h, 1.35 - Math.abs(x - DIQUE) * .3);
  h -= .26 * enRio(x) * Math.exp(-(((z - zRio(x)) / .45) ** 2));
  return h;
}

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(23), Rg = azar(8), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
  const SOL = V(-.5, .62, .6).normalize(), tiempo = { value: 0 };
  esc.bloom.strength = .32; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .22; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(1.02, 1, .97); esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.66 };
  escena.environment = esc.entorno({ arriba: 0x9cc8f0, abajo: 0x3d4a2c, luces: [[-14, 14, 10, 8, 6, 0xfff0d8, 7], [12, 5, 8, 3, 9, 0xdcebff, 3]], fuerza: .8 }); escena.environmentIntensity = .65;
  escena.fog = new THREE.Fog(0xbdd9ea, 45, 110);
  const dom = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: tiempo, osc: { value: 0 } }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;uniform float t,osc;${GLSL_RUIDO}void main(){vec3 d=normalize(vW-cameraPosition);float h=d.y;
      vec3 hz=vec3(.46,.68,.86);vec3 c=h>-.12?mix(hz,vec3(.035,.17,.48),smoothstep(-.12,.35,h)):mix(hz,vec3(.012,.05,.13),smoothstep(.12,.62,-h));
      vec2 q=d.xz/(abs(h+.12)+.25);float n=fbm(vec3(q*1.7+vec2(t*.008,0.),2.));c=mix(c,vec3(.92,.94,.97),smoothstep(.5,.82,n)*.65*exp(-abs(h+.08)*6.));
      c=mix(c,vec3(.2,.25,.34),osc*.45);gl_FragColor=vec4(c,1.);}` }));
  dom.frustumCulled = false; dom.renderOrder = -10; escena.add(dom);
  const luz = new THREE.DirectionalLight(0xffe6bd, 3.1); luz.position.copy(SOL).multiplyScalar(30); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -18, right: 18, top: 14, bottom: -10, near: 5, far: 65 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .04;
  const hemi = new THREE.HemisphereLight(0xc3e0ff, 0x55482c, .75); escena.add(luz, hemi);
  const std = o => new THREE.MeshStandardMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  const val = { calor: .6, viento: .6, bosque: .7, siguiendo: false };
  const S = inicial(), G = gota();
  const U = { bosque: { value: val.bosque }, llenado: { value: S.acuifero / ACUIFERO_LLENO }, mojado: { value: 0 }, turb: { value: S.turbidez }, lago: { value: .7 }, oscuro: { value: 0 } };

  // ═══════════ Terreno ═══════════
  const NX = 300, NZ = 90;
  const tg = new THREE.PlaneGeometry(X1 - X0, -Z0, NX, NZ).rotateX(-Math.PI / 2).translate(0, 0, Z0 / 2), tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, altura(tp.getX(i), tp.getZ(i)));
  tg.computeVertexNormals();
  const tm = std({ roughness: .93 });
  tm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uB: U.bosque, uM: U.mojado });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vPend;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vPend=1.-normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying float vPend;uniform float uB,uM;\n${GLSL_RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n=fbm(vW*1.1),n2=fbm(vW*4.3),n3=vnoise(vW*14.);
        vec3 pasto=mix(vec3(.045,.14,.022),vec3(.17,.27,.04),smoothstep(.3,.7,n));pasto*=.75+.5*n3;
        vec3 barro=mix(vec3(.30,.12,.045),vec3(.46,.27,.11),smoothstep(.35,.65,n2));barro*=.8+.4*n3;
        barro*=1.-.35*smoothstep(.56,.62,fbm(vec3(vW.x*9.,vW.y*1.2,vW.z*9.)));
        float calvo=smoothstep(uB-.12,uB+.12,fbm(vW*.75+3.)*1.9-.42)*step(-5.,vW.x);
        vec3 c=mix(pasto,barro,calvo);
        c=mix(c,vec3(.16,.14,.12)*(.7+.6*n2),smoothstep(.34,.55,vPend+(n2-.5)*.3)*(.35+.65*smoothstep(2.,3.5,vW.y)));
        c=mix(c,vec3(.72,.57,.33)*(.85+.3*n3),smoothstep(.36,.12,vW.y)*step(vW.x,-4.6));
        c=mix(c,vec3(.15,.16,.09),smoothstep(-.1,-.9,vW.y));
        c=mix(c,vec3(.33,.22,.12),smoothstep(1.35,.9,vW.y)*step(-3.8,vW.x)*step(vW.x,2.2)*.75);
        float zr=-1.15+sin(vW.x*1.5)*.45+sin(vW.x*3.1)*.1;float orilla=(1.-smoothstep(.25,.5,abs(vW.z-zr)))*step(1.4,vW.x)*step(vW.x,8.4);c=mix(c,vec3(.34,.29,.2)*(.7+.6*n3),orilla);
        diffuseColor.rgb=c*(1.-.28*uM*step(-5.,vW.x));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,uM*.7);')
      .replace('#include <normal_fragment_maps>', `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float b=fbm(vW*5.)*.09;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(b)*r1+dFdy(b)*r2));}`);
  };
  pon(tg, tm);

  // ——— Caras del corte: suelo, capa permeable con grietas (acuífero) y roca firme ———
  const corteM = new THREE.ShaderMaterial({ uniforms: { uLlen: U.llenado, t: tiempo, uB: U.bosque }, side: THREE.DoubleSide,
    vertexShader: 'attribute float aTop,aU,aL;varying float vTop,vU,vL;varying vec3 vW;void main(){vTop=aTop;vU=aU;vL=aL;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float vTop,vU,vL;varying vec3 vW;uniform float uLlen,t,uB;${GLSL_RUIDO}
    vec2 celda(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y);vec2 d=g+vec2(h31(vec3(i+g,1.)),h31(vec3(i+g,7.)))-f;float l=dot(d,d);if(l<a){b=a;a=l;}else b=min(b,l);}return vec2(sqrt(a),sqrt(b)-sqrt(a));}
    void main(){vec2 p=vec2(vU,vW.y);float d=vTop-vW.y;float n=fbm(vec3(p*1.3,2.)),fino=vnoise(vec3(p*16.,0.));
      float muro=-2.55+.35*sin(vU*.42+1.)+.25*n+.5*smoothstep(3.,10.,vU);
      vec3 suelo=mix(vec3(.11,.055,.025),vec3(.22,.11,.045),fbm(vec3(p*5.,1.)))*(.8+.4*fino);
      vec3 sub=mix(vec3(.36,.19,.08),vec3(.50,.31,.14),n)*(.85+.3*fino);
      vec2 g=celda(p*vec2(5.5,6.5));
      vec3 perm=mix(vec3(.55,.40,.22),vec3(.72,.58,.36),h31(vec3(floor(p*5.),3.)))*(.9+.2*fino);
      perm*=.62+.52*smoothstep(.02,.22,g.y);perm*=.82+.3*vnoise(vec3(vU*.5+n,vW.y*4.5+n*2.,0.));perm=mix(perm,vec3(.42,.24,.12),smoothstep(.55,.75,fbm(vec3(vU*.3,vW.y*1.7+sin(vU*.35)*.8,4.)))*.7);
      vec2 rc=celda(vec2(vU*.9+n*.8,vW.y*1.5+n));
      vec3 roca=mix(vec3(.075,.08,.095),vec3(.17,.165,.17),fbm(vec3(vU*.35,vW.y*3.2,0.)))*(.85+.3*fino);
      float grieta=smoothstep(.045,.008,rc.y);
      float nivel=max(mix(-3.4,vTop-.55,smoothstep(0.,1.,uLlen*.85+.1)),muro+.15);if(vL<.5)nivel=max(0.,nivel*0.);
      nivel+=.04*sin(vU*3.+t*.8);
      float mojado=1.-smoothstep(nivel-.02,nivel+.02,vW.y);
      vec3 c=d<.22?suelo:d<.75?sub:vW.y>muro?perm:roca;
      c=mix(c,suelo,smoothstep(.32,.2,d));
      float hueco=(1.-smoothstep(.05,.16,g.y))*step(.75,d)*step(muro,vW.y);
      float agua=max(hueco,grieta*step(vW.y,muro)*step(muro-1.1,vW.y))*mojado;
      if(d>.75&&vW.y>muro){c=mix(c,c*vec3(.45,.75,1.05),mojado);}
      c=mix(c,vec3(.04,.28,.55),agua*.9);
      c+=vec3(.15,.55,.9)*agua*(.25+.35*smoothstep(.55,.8,vnoise(vec3(p.x*4.+t*.9,p.y*4.,t*.3))));
      c=mix(c,c*.25,grieta*step(vW.y,muro)*(1.-mojado));
      c+=vec3(.3,.7,1.)*smoothstep(.035,0.,abs(vW.y-nivel))*step(.75,d)*step(muro,vW.y)*1.1;
      if(d<.5){float raiz=smoothstep(.035,.0,abs(fract(vU*3.3+sin(vW.y*9.+floor(vU*3.3))*.18)-.5)*.3)*smoothstep(.5,.05,d);c=mix(c,vec3(.48,.34,.18),raiz*uB);}
      c*=1.-.35*smoothstep(-2.5,-4.4,vW.y);c+=.05*smoothstep(.05,0.,abs(d-.02));
      gl_FragColor=vec4(c*1.15,1.);}` });
  const pared = (n, f) => {
    const P = [], T = [], Uu = [], L = [], I = [];
    for (let i = 0; i <= n; i++) { const { x, z, u } = f(i / n), top = altura(x, z); P.push(x, BASE, z, x, top, z); T.push(top, top); Uu.push(u, u); const l = x > -5.4 ? 1 : 0; L.push(l, l); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(Uu, 1)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1)); g.setIndex(I); const m = new THREE.Mesh(g, corteM); escena.add(m); return m;
  };
  pared(300, k => ({ x: mez(X0, X1, k), z: 0, u: mez(X0, X1, k) }));
  pared(80, k => ({ x: X0, z: mez(Z0, 0, k), u: X0 - mez(8, 0, k) }));
  pared(80, k => ({ x: X1, z: mez(0, Z0, k), u: X1 + mez(0, 8, k) }));
  pon(new THREE.BoxGeometry(X1 - X0 + .3, .35, -Z0 + .3), std({ color: 0x17202b, roughness: .5, metalness: .3 }), 0, BASE - .18, Z0 / 2);

  // ═══════════ Agua ═══════════
  const aguaM = (turbio, calma) => {
    const m = std({ color: 0x0f5e78, roughness: .1, metalness: .1, envMapIntensity: 1.3, transparent: true, opacity: .88 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { t: tiempo, uT: turbio, uC: { value: calma } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t,uT,uC;\n${GLSL_RUIDO}\nfloat ola(vec2 p){return vnoise(vec3(p*1.1+vec2(t*.35,t*.12),t*.25))+.5*vnoise(vec3(p*2.9-vec2(t*.5,t*.2),t*.4));}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.17,.055),smoothstep(.1,.9,uT)*(.5+.4*vnoise(vec3(vW.xz*.9-vec2(t*.2,0.),1.))));float es=uC<.5?smoothstep(.62,.9,vnoise(vec3(vW.x*5.-t*1.4,vW.z*2.,t*.5)))*smoothstep(-7.4,-6.1,vW.x):0.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9),es);diffuseColor.a=mix(diffuseColor.a,1.,max(es,uT*.3));')
        .replace('#include <normal_fragment_maps>', '{vec2 q=vW.xz;float e=.1,h=ola(q),a=(uC>.5?.05:.13);vec3 nn=normalize(vec3((h-ola(q+vec2(e,0.)))*a/e,1.,(h-ola(q+vec2(0.,e)))*a/e));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}');
    };
    m.customProgramCacheKey = () => 'gota-agua'; return m;
  };
  const sinTurbio = { value: 0 };
  const marS = new THREE.Mesh(new THREE.PlaneGeometry(8.35, -Z0, 1, 1).rotateX(-Math.PI / 2).translate(X0 + 4.175, 0, Z0 / 2), aguaM(sinTurbio, 0)); marS.receiveShadow = true; escena.add(marS);
  const lagoS = new THREE.Mesh(new THREE.PlaneGeometry(6.4, -Z0).rotateX(-Math.PI / 2).translate(-3.9 + 3.2, 0, Z0 / 2), aguaM(U.turb, 1)); lagoS.receiveShadow = true; escena.add(lagoS);
  // cara frontal del agua (en corte): más oscura con la profundidad
  const caraM = turbio => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: tiempo, uT: turbio, nivel: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;uniform float t,uT,nivel;${GLSL_RUIDO}void main(){float d=nivel-vW.y;if(d<0.)discard;vec3 c=mix(vec3(.05,.42,.5),vec3(.004,.06,.14),smoothstep(0.,2.2,d));c=mix(c,vec3(.25,.14,.05),uT*.7);
      c+=vec3(.25,.6,.65)*smoothstep(.6,.85,vnoise(vec3(vW.x*2.6+sin(vW.y*3.+t)*.4,vW.y*1.5-t*.3,t*.2)))*smoothstep(1.4,0.,d)*.28;c+=vec3(.7,.95,1.)*smoothstep(.06,0.,d);gl_FragColor=vec4(c,mix(.62,.86,smoothstep(0.,1.5,d))+uT*.1);}` });
  const cara = (xa, xb, turbio, nivel) => {
    const P = [], I = [], n = 80;
    for (let i = 0; i <= n; i++) { const x = mez(xa, xb, i / n), h = altura(x, 0); P.push(x, Math.min(h, nivel + .05), .012, x, Math.max(h, nivel + .05), .012); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, caraM(turbio)); m.renderOrder = 2; escena.add(m); return m;
  };
  const caraMar = cara(X0, -5.65, sinTurbio, 0), caraLago = cara(-3.55, 2.1, U.turb, 1.1);
  // pared lateral del mar
  { const P = [], I = [], n = 30; for (let i = 0; i <= n; i++) { const z = mez(Z0, 0, i / n); P.push(X0 - .012, altura(X0, z), z, X0 - .012, .05, z); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, caraM(sinTurbio)); escena.add(m); }

  // ——— Represa y vertedero (Gatún) ———
  const concreto = detallar(std({ color: 0xc9c3b4, roughness: .85 }), { escala: 2.2, relieve: .03, color2: 0x99948a });
  pon(new THREE.BoxGeometry(.34, .3, 5), concreto, DIQUE + .05, 1.5, -2.5);
  for (let i = 0; i < 9; i++) pon(new THREE.BoxGeometry(.5, .75, .14), concreto, DIQUE - .02, 1.25, -.25 - i * .55);
  pon(new THREE.BoxGeometry(.6, .38, 1.1), std({ color: 0xece6d8 }), DIQUE, 1.82, -3.6); pon(new THREE.ConeGeometry(.62, .34, 4).rotateY(Math.PI / 4), std({ color: 0xa8432b }), DIQUE, 2.18, -3.6).scale.z = 1.4;
  const chorro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 16, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: tiempo, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float t,k;${GLSL_RUIDO}void main(){float n=vnoise(vec3(v.x*9.,v.y*3.+t*3.,0.));gl_FragColor=vec4(vec3(.85,.95,1.),(.35+.5*n)*k*smoothstep(0.,.15,v.x)*smoothstep(1.,.85,v.x));}` }));
  { const p = chorro.geometry.attributes.position, uv = chorro.geometry.attributes.uv, camino = [[DIQUE - .1, 1.15], [-4.5, 1.12], [-5, .9], [-5.5, .45], [-6.1, .04]]; const g = new THREE.PlaneGeometry(1, 1, camino.length - 1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = i % camino.length, fila = Math.floor(i / camino.length), x = camino[k][0]; q.setXYZ(i, x, Math.max(camino[k][1], altura(x, -.6) + .06), fila ? -.9 : -.25); const u2 = g.attributes.uv; u2.setXY(i, fila, k / (camino.length - 1) * -1); } chorro.geometry.dispose(); chorro.geometry = g; }
  escena.add(chorro);

  // Un barco que cruza el lago, como en el Canal
  const barco = new THREE.Group(); escena.add(barco);
  pon(new THREE.BoxGeometry(.5, .2, 1.7), std({ color: 0x8e2419 }), 0, .08, 0, barco); pon(new THREE.ConeGeometry(.35, .45, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), std({ color: 0x8e2419 }), 0, .08, 1.07, barco).scale.y = .4;
  [0xb23a2a, 0x1f5f94, 0x2f7d55, 0xd08a1e, 0x7b8288].forEach((c, i) => pon(new THREE.BoxGeometry(.42, .16 + (i % 3) * .06, .22), std({ color: c }), 0, .27, .6 - i * .25, barco)); pon(new THREE.BoxGeometry(.42, .42, .22), std({ color: 0xeeeae0 }), 0, .38, -.68, barco);

  // ——— Río ———
  const rioPts = []; for (let i = 0; i <= 90; i++) { const x = mez(8.4, 1.1, i / 90); rioPts.push([x, zRio(x)]); }
  const rioG = new THREE.BufferGeometry();
  { const P = [], Uv = [], I = []; rioPts.forEach(([x, z], i) => { const k = i / 90, w = .16 + .3 * k, y = Math.max(altura(x, z) + .11, 1.05 * suave(2.4, 1.5, x)); for (const s of [-1, 1]) { P.push(x, Math.max(y, altura(x, z + s * w) + .05), z + s * w); Uv.push(s, k * 22); } if (i < 90) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }); rioG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rioG.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); rioG.setIndex(I); rioG.computeVertexNormals(); }
  const caudal = { value: .5 };
  const rio = new THREE.Mesh(rioG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: tiempo, uT: U.turb, k: caudal }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float t,uT,k;${GLSL_RUIDO}void main(){float w=.35+.65*k;float b=smoothstep(w,w-.25,abs(v.x));float n=vnoise(vec3(v.x*2.5,v.y*1.4-t*2.6,0.)),m=vnoise(vec3(v.x*6.,v.y*3.-t*4.5,3.));
      vec3 c=mix(vec3(.05,.45,.62),vec3(.42,.23,.07),smoothstep(.08,.85,uT));c+=.35*smoothstep(.62,.9,n*.6+m*.4);c+=vec3(.15,.2,.22)*(1.-uT);gl_FragColor=vec4(c,b*.93);}` }));
  rio.renderOrder = 1; escena.add(rio);

  // ═══════════ Selva ═══════════
  const copaG = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + fbm(v.x * 2.4, v.y * 2.4, v.z * 2.4, 3) * .8); p.setXYZ(i, v.x, v.y * .82, v.z); v.normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); } return g; })();
  const sitios = []; let n = 0;
  while (sitios.length < 1700 && n++ < 50000) {
    const x = -5 + R() * 18.9, z = Z0 + .2 + R() * (-Z0 - .25), y = altura(x, z), s = .1 + R() * R() * .16;
    if (x > -4.6 && x < -3.3) continue; if (x > -3.4 && x < 2 && y < 1.4) continue; if (z > zRio(x) - .5 && x > 1.2 && x < 8.5) continue; if (x < -4.6 && y < .55) continue; if (y > 4.9 && R() < .7) continue;
    sitios.push([x, y, z, z > -.5 ? s * .8 : s]);
  }
  sitios.sort(() => R() - .5);
  const copaM = detallar(std({ color: 0xffffff, roughness: .82 }), { escala: 14, relieve: .05, extra: 'diffuseColor.rgb*=.55+.9*fbm(vObj*11.);' });
  const selva = instancias(copaG, copaM, sitios.length, i => { const [x, y, z, s] = sitios[i]; return matriz(x, y + s * .85, z, 0, R() * 6, 0, s, s * (.85 + R() * .6), s); }); colorear(selva, (i, c) => c.set([0x2c6b23, 0x4a8c28, 0x215520, 0x66a032, 0x37782a, 0x7d9a2c][Math.floor(R() * 6)]).multiplyScalar(.8 + R() * .45)); selva.frustumCulled = false; escena.add(selva);
  const troncos = instancias(new THREE.CylinderGeometry(.018, .03, 1, 5).translate(0, .5, 0), std({ color: 0x5b4330 }), sitios.length, i => { const [x, y, z, s] = sitios[i]; return matriz(x, y - .03, z, 0, 0, 0, 1, s * .8, 1); }, { sombra: false }); troncos.frustumCulled = false; escena.add(troncos);
  const tocones = instancias(new THREE.CylinderGeometry(.045, .06, .09, 7).translate(0, .04, 0), std({ color: 0xb08050, roughness: .9 }), 360, i => { const [x, y, z] = sitios[sitios.length - 1 - i * 4] ?? sitios[i]; return matriz(x, y, z); }, { sombra: false }); tocones.frustumCulled = false; escena.add(tocones);
  const pintarBosque = () => { const k = Math.round(sitios.length * val.bosque); selva.count = k; troncos.count = k; tocones.count = Math.min(360, Math.floor((sitios.length - k) / 4)); U.bosque.value = val.bosque; };
  pintarBosque();

  // Palmeras de la costa y casitas junto al mar
  const hojas = []; for (let k = 0; k < 8; k++) { const q = new THREE.PlaneGeometry(.17, .75, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, .37), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / .75; p.setY(i, Math.sin(t * 2.4) * .2 - t * t * .18); p.setX(i, p.getX(i) * (1 - t * t * .8)); } q.computeVertexNormals(); hojas.push({ geo: q, m: matriz(0, 0, 0, 0, k * Math.PI / 4 + (k % 2) * .2, 0), color: k % 2 ? 0x3f8a2a : 0x5ba233 }); }
  const palmaG = unir(hojas), palmaM = std({ vertexColors: true, roughness: .6, side: THREE.DoubleSide });
  for (const [x, z, h] of [[-5.35, -.7, .9], [-5.1, -1.5, 1.15], [-5.45, -2.7, .8], [-4.95, -4.2, 1], [-5.25, -5.4, .9], [-4.8, -6.6, 1.1]]) { const y = altura(x, z); pon(new THREE.CylinderGeometry(.03, .05, h, 7), std({ color: 0x8a7458 }), x - .05, y + h / 2, z).rotation.z = .12; pon(palmaG, palmaM, x - .11, y + h, z); }
  for (const [x, z, col] of [[-4.75, -1.0, 0xe8d8a8], [-4.7, -2.1, 0x9ec9d8], [-4.65, -3.3, 0xe2a690]]) { const y = altura(x, z); pon(new THREE.BoxGeometry(.34, .24, .4), std({ color: col }), x, y + .14, z); pon(new THREE.ConeGeometry(.32, .2, 4).rotateY(Math.PI / 4), std({ color: 0xa8432b }), x, y + .36, z); }

  // ═══════════ Nubes (copos que miran a la cámara) ═══════════
  const nubeM = (u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec3 off;attribute vec2 s;uniform vec3 centro;uniform float k,t;varying vec2 q;varying float vS,vY;
      void main(){q=position.xy*2.;vS=s.y;vY=off.y;vec3 p=centro+off*(.45+.55*k)+vec3(sin(t*.25+s.y*30.),sin(t*.31+s.y*17.),0.)*.08;vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*s.x*(.35+.65*k);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 q;varying float vS,vY;uniform float t,osc,alfa;uniform vec3 solV;${GLSL_RUIDO}
      void main(){float r=length(q);float n=fbm(vec3(q*2.1+vS*40.,t*.06+vS*9.));float a=smoothstep(1.,.35,r+(n-.5)*.9);if(a<.01)discard;
        vec3 nn=normalize(vec3(q+(n-.5)*.8,sqrt(max(1.-r*r,.05))));float l=clamp(dot(nn,solV)*.65+.32+vY*.55+(n-.5)*.5,0.,1.);
        vec3 c=mix(vec3(.24,.34,.54),vec3(1.5,1.4,1.25),smoothstep(.12,1.,l));c=mix(c,mix(vec3(.07,.09,.13),vec3(.46,.5,.6),l),osc);gl_FragColor=vec4(c,a*alfa);}` });
  function nube(cuantos, ancho, alto, fondoZ, tam, semilla) {
    const r = azar(semilla), off = [], s = [];
    for (let i = 0; i < cuantos; i++) { const x = (r() - .5) * 2, lado = 1 - x * x, y = r() * r() * lado * 1.1 - .12 * r(); off.push([x * ancho, y * alto, (r() - .5) * fondoZ * (.4 + lado), tam * (.45 + r() * .7) * (1 - y * .3) * (.55 + lado * .6), r()]); }
    off.sort((a, b) => a[2] - b[2]);
    const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position);
    g.setAttribute('off', new THREE.InstancedBufferAttribute(new Float32Array(off.flatMap(o => o.slice(0, 3))), 3)); g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(off.flatMap(o => [o[3], o[4]])), 2)); g.instanceCount = cuantos;
    const u = { centro: { value: V() }, k: { value: 1 }, t: tiempo, osc: { value: 0 }, alfa: { value: .92 }, solV: { value: V() } };
    const m = new THREE.Mesh(g, nubeM(u)); m.frustumCulled = false; m.renderOrder = 6; escena.add(m); return { m, u, ancho, alto };
  }
  const grande = nube(150, 3.9, 2.4, 3.4, 2, 4), chica = nube(26, 1.5, .8, 1.6, .95, 9), chica2 = nube(20, 1.1, .55, 1.2, .8, 12);
  const centroNube = V(3, 7, -2.4);
  const xNube = () => lim(-1 + 8 * val.viento, -10, 7);

  // ——— Lluvia ———
  const NL = 850, lp = new Float32Array(NL * 6), la = new Float32Array(NL * 2), lh = new Float32Array(NL * 2), lf = new Float32Array(NL * 2), lfin = new Float32Array(NL * 2);
  { const r = azar(31); for (let i = 0; i < NL; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, f = r(), orden = r(); for (let j = 0; j < 2; j++) { lp.set([x, 0, z], (i * 2 + j) * 3); la[i * 2 + j] = f; lh[i * 2 + j] = j; lf[i * 2 + j] = orden; } } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('fase', new THREE.BufferAttribute(la, 1)); lg.setAttribute('punta', new THREE.BufferAttribute(lh, 1)); lg.setAttribute('orden', new THREE.BufferAttribute(lf, 1)); lg.setAttribute('suelo', new THREE.BufferAttribute(lfin, 1));
  const uL = { t: tiempo, centro: { value: V() }, k: { value: 0 }, v: { value: 0 } };
  const lluvia = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uL,
    vertexShader: 'attribute float fase,punta,orden,suelo;uniform float t,k,v;uniform vec3 centro;varying float a;void main(){float f=fract(t*1.25+fase);float alto=centro.y-suelo;vec3 p=vec3(centro.x+position.x*3.1,0.,centro.z+position.z*1.9);p.y=centro.y-f*alto+punta*.34;p.x+=(f-punta*.06)*v*alto*.22-v*alto*.11;a=step(orden,k)*(.22+.36*punta);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(.72,.86,1.,a);}' }));
  lluvia.frustumCulled = false; lluvia.renderOrder = 7; escena.add(lluvia);
  let cxSuelo = 99;
  const sueloLluvia = cx => {
    if (Math.abs(cx - cxSuelo) < .25) return; cxSuelo = cx;
    for (let i = 0; i < NL; i++) { const x = lim(cx + lp[i * 6] * 3.1, X0, X1), z = lim(-2.4 + lp[i * 6 + 2] * 1.9, Z0, 0); let h = altura(x, z); if (x < -5.7) h = 0; else if (x > -3.6 && x < 2.1) h = Math.max(h, .45 + .6 * U.lago.value); lfin[i * 2] = lfin[i * 2 + 1] = h; }
    lg.attributes.suelo.needsUpdate = true;
  };
  // Salpicaduras sobre el suelo
  const salp = instancias(new THREE.RingGeometry(.035, .055, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: .7, depthWrite: false }), 70, () => {}, { sombra: false, recibe: false }); salp.frustumCulled = false; salp.renderOrder = 7; escena.add(salp);

  // ——— Vapor que sube del mar (exagerado: en la realidad es invisible) ———
  const NV = 420, vp = new Float32Array(NV * 3), vf = new Float32Array(NV); { const r = azar(6); for (let i = 0; i < NV; i++) { vp.set([r(), r(), r()], i * 3); vf[i] = r(); } }
  const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.BufferAttribute(vp, 3)); vg.setAttribute('fase', new THREE.BufferAttribute(vf, 1));
  const uV = { t: tiempo, k: { value: .6 }, destino: { value: V() }, esc: { value: 600 } };
  const vapor = new THREE.Points(vg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uV,
    vertexShader: 'attribute float fase;uniform float t,k,esc;uniform vec3 destino;varying float a;void main(){float f=fract(t*.085*(.6+k*.7)+fase);vec3 o=vec3(-13.3+position.x*7.,.05,-6.5+position.z*6.4);vec3 p=mix(o,destino+vec3((position.x-.5)*3.,(position.y-.5)*.8,(position.z-.5)*2.),f*f*.9+f*.1);p.y=mix(o.y,destino.y,pow(f,.75))+(position.y-.5)*f;p.x+=sin(f*11.+fase*40.+t*.6)*.25;a=step(fract(fase*7.31),.15+k*.85)*smoothstep(0.,.12,f)*smoothstep(1.,.65,f);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=(.4+1.1*f)*esc/-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);float x=a*smoothstep(.5,0.,d);if(x<.01)discard;gl_FragColor=vec4(.75,.88,1.,x*.11);}' }));
  vapor.frustumCulled = false; vapor.renderOrder = 5; escena.add(vapor);

  // ——— Sol y viento ———
  const solG = new THREE.Group(); solG.position.set(-10.5, 9.2, -5); escena.add(solG);
  const brillo = (col, s, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: col, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); solG.add(m); return m; };
  const disco = new THREE.Mesh(new THREE.SphereGeometry(.55, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.6, 2.5, 1), fog: false })); solG.add(disco);
  const halo = brillo(0xffd27a, 4.5, .55), halo2 = brillo(0xff9a3a, 8, .22);
  const vientos = [[-8.6, 3.2, -1], [-6.8, 4.1, -3], [-9.8, 4.7, -2]].map(p => { const f = flecha(0xeef8ff, .07); escena.add(f); return { f, p: V(...p) }; });
  const aire = polvo(140, [26, 7, 7], 0xffffff, .03, .35); aire.position.set(0, 1.5, -3); escena.add(aire);

  // ═══════════ La gota protagonista ═══════════
  const gotaG = new THREE.Group(); gotaG.scale.setScalar(1.35); escena.add(gotaG);
  const perfilG = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI, s = Math.sin(a), y = -Math.cos(a); perfilG.push(new THREE.Vector2(s * (y > 0 ? 1 - .55 * y * y : 1) * .22, (y > 0 ? y * (1 + .85 * y * y) : y) * .22)); }
  const cuerpo = new THREE.Mesh(new THREE.LatheGeometry(perfilG, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: tiempo },
    vertexShader: 'varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v,o;uniform float t;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),1.6);vec3 c=mix(vec3(.05,.45,.9),vec3(.75,.97,1.),f);c+=vec3(2.6)*pow(max(dot(N,normalize(vec3(-.45,.6,.65))),0.),60.);c+=vec3(.5,.9,1.)*pow(max(dot(N,normalize(vec3(.4,-.7,.5))),0.),14.)*.7;gl_FragColor=vec4(c*1.05,.62+.38*f);}' }));
  cuerpo.renderOrder = 20; gotaG.add(cuerpo);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0x7fd8ff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); aura.scale.setScalar(1.3); aura.renderOrder = 19; gotaG.add(aura);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(.42, .46, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthTest: false, depthWrite: false })); anillo.renderOrder = 19; gotaG.add(anillo);
  const NE = 40, estela = instancias(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(.5, 1.4, 2), transparent: true, opacity: .7, depthWrite: false, depthTest: false }), NE, () => {}, { sombra: false, recibe: false }); estela.frustumCulled = false; estela.renderOrder = 18; escena.add(estela);
  const rastro = []; let tRastro = 0;

  // Trayectorias de la gota
  const posG = V(-9, .3, -.9), desde = V(-9, .3, -.9), caida = V(), tmp = V();
  const curva = pts => new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal');
  let ruta = null, destino = 'río';
  const camino = () => {
    if (G.etapa === 'río') { const pts = [desde.toArray()]; const xi = lim(desde.x, 2.2, 7.8); for (let x = xi; x > 1.2; x -= .6) pts.push([x, altura(x, zRio(x)) + .3, zRio(x)]); const yl = .65 + .6 * U.lago.value; pts.push([.2, yl, -1], [-2.2, yl, -.9], [DIQUE - .1, 1.55, -.7], [-5, 1.2, -.6], [-6.2, .3, -.6], [-8.6, .25, -.9]); ruta = curva(pts); }
    else if (G.etapa === 'subsuelo') { const x = lim(desde.x, 2.5, 11); ruta = curva([desde.toArray(), [x, altura(x, 0) - .25, .15], [x - .35, altura(x, 0) - 1.5, .2], [x - 1.8, -.35, .2], [1.6, -1.15, .2], [-1, -1.75, .2], [-3.9, -1.45, .2], [-6.3, -1.25, .2], [-8.6, .25, -.6]]); }
    else if (G.etapa === 'lluvia') { let x = lim(desde.x, X0 + 1, 10.5) + (Rg() - .5), z = -1.1; if (destino === 'mar') x = Math.min(x, -7.5); else { x = lim(x, 3, 7.6); z = zRio(x) + (destino === 'río' ? 0 : 1); z = Math.min(z, -.25); } caida.set(x, x < -5.7 ? .15 : altura(x, z) + .2, z); }
  };
  function moverGota(dt, t) {
    const k = lim(G.t / (duracion(G.etapa, val) || 1), 0, 1);
    if (G.etapa === 'mar') posG.set(-9 + Math.sin(t * .4) * .5, .25 + Math.sin(t * 2.1) * .05, -.9);
    else if (G.etapa === 'vapor') { const q = suave(0, 1, k); posG.lerpVectors(desde, tmp.set(centroNube.x - .5, centroNube.y - .3, -1), q); posG.y = mez(desde.y, centroNube.y - .3, Math.pow(k, .8)); posG.x += Math.sin(k * 14) * .3 * Math.sin(k * Math.PI); }
    else if (G.etapa === 'nube') posG.lerp(tmp.set(centroNube.x + Math.sin(t * .9) * .9, centroNube.y - .25 + Math.sin(t * 1.4) * .25, -1), 1 - Math.exp(-dt * 3));
    else if (G.etapa === 'lluvia') { posG.lerpVectors(desde, caida, k); posG.y = mez(desde.y, caida.y, k * k); }
    else if (ruta) { ruta.getPoint(suave(0, 1, k) * .35 + k * .65, posG); }
    gotaG.position.copy(posG);
    const gas = G.etapa === 'vapor' ? suave(0, .2, k) * suave(1, .85, k) : 0;
    cuerpo.scale.setScalar(1 - gas * .45 + Math.sin(t * 7) * .02); cuerpo.scale.y *= 1 + (G.etapa === 'lluvia' ? .25 : Math.sin(t * 3.3) * .05); aura.scale.setScalar(1.3 + gas * 1.2 + Math.sin(t * 4) * .08);
    anillo.quaternion.copy(camara.quaternion); const p = (t * .8) % 1; anillo.scale.setScalar(.75 + p * .7); anillo.material.opacity = .75 * (1 - p);
    tRastro -= dt; if (tRastro <= 0) { tRastro = .06; rastro.unshift(posG.clone()); if (rastro.length > NE) rastro.pop(); }
    for (let i = 0; i < NE; i++) { const q = rastro[i + 2]; estela.setMatrixAt(i, q ? matriz(q.x, q.y, q.z, 0, 0, 0, 1 - i / NE) : matriz(0, -99, 0)); } estela.instanceMatrix.needsUpdate = true;
  }
  const TEXTO = { mar: 'La gota está en el mar.', vapor: 'El sol la evaporó: sube como vapor (invisible en la realidad).', nube: 'Se condensó en gotitas diminutas: ahora es nube.', lluvia: 'Las gotitas se juntaron y pesan: ¡llueve!', 'río': 'Escurre por la superficie hasta el río, el lago y el mar.', subsuelo: 'Se infiltró: viaja despacio por el acuífero.' };
  function cambio() {
    desde.copy(posG);
    if (G.etapa === 'lluvia') { const r = reparto(val.bosque); destino = val.viento < -.08 ? 'mar' : 'tierra'; }
    camino();
    if (val.siguiendo) avisar(TEXTO[G.etapa], 3.5);
    audio.efecto(G.etapa === 'vapor' ? 'burbuja' : 'gota');
  }
  // El destino de la gota se decide en el modelo al caer: la trayectoria de lluvia termina donde corresponde.
  let siguiente = null;
  const azarGota = () => { const v = siguiente?.shift(); return v ?? Rg(); };
  const decidir = () => { siguiente = [Rg(), Rg()]; const r = reparto(val.bosque), s = Math.min(1, Math.max(0, .55 + .6 * val.viento)); destino = siguiente[0] >= s ? 'mar' : siguiente[1] < r.infiltracion / (r.infiltracion + r.escorrentia) ? 'subsuelo' : 'río'; };

  // ═══════════ Interfaz ═══════════
  const camaras = {
    inicio: { pos: [1.5, 13.5, 27], mira: [0, 2, -2.6], fov: 36, ampMax: 2.5 },
    mar: { pos: [-12.5, 4.2, 12.5], mira: [-8.2, 1.4, -1.5], fov: 40 },
    nube: { pos: [1, 7.5, 17], mira: [3, 5.4, -2], fov: 40 },
    cuenca: { pos: [10, 8.2, 12], mira: [3.6, 2, -2.4], fov: 40 },
    subsuelo: { pos: [2.6, .9, 14.5], mira: [1.5, -.7, -1], fov: 40 }
  };
  const grafica = {
    titulo: 'Dónde está el agua (sin contar el mar), en mm', leyenda: [['aire', '#9fd4ff'], ['nube', '#e8eef5'], ['río y lago', '#2f9bd8'], ['acuífero', '#1d6fa5']],
    dibujar(g, w, h) {
      const d = [['Vapor', S.vapor, '#9fd4ff'], ['Nube', S.nube, '#e8eef5'], ['Río', S.rio, '#5ec2e8'], ['Lago', S.lago, '#2f9bd8'], ['Acuífero', S.acuifero, '#1d6fa5']], max = Math.max(60, ...d.map(x => x[1]));
      g.font = '600 10px Figtree, system-ui, sans-serif'; g.textAlign = 'center';
      d.forEach(([n, v, c], i) => { const x = i * w / 5 + 6, b = w / 5 - 12, y = (h - 26) * v / max; g.fillStyle = c; g.beginPath(); g.roundRect(x, h - 13 - y, b, Math.max(1, y), 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(n, x + b / 2, h - 2); g.fillText(fmt(v, 0), x + b / 2, h - 17 - y); });
    }
  };
  let avisoEscala = false, llovia = false, reloj = 0, sonado = 0;
  const seguirA = p => { esc.obj.m.copy(p); };

  return {
    ambiente: 'bosque', valores: val, camaras, grafica,
    puntos: [
      { id: 'mar', n: 'Mar Caribe', p: [-10.5, .15, -.4], cam: 'mar' }, { id: 'nube', n: 'Nube', p: () => [centroNube.x - .6, centroNube.y + .9, -1.5], cam: 'nube' },
      { id: 'rio', n: 'Río', p: () => [3.5, altura(3.5, zRio(3.5)) + .2, zRio(3.5)], cam: 'cuenca' }, { id: 'acuifero', n: 'Acuífero', p: [3.6, -1, .1], cam: 'subsuelo' },
      { id: 'bosque', n: 'Bosque', p: () => [6.6, altura(6.6, -3.4) + .3, -3.4], cam: 'cuenca' }
    ],
    controles: [
      { id: 'calor', t: 'r', n: 'Calor del sol', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'viento', t: 'r', n: 'Viento (− hacia el mar, + hacia la montaña)', min: -1, max: 1, paso: .1, d: 1 },
      { id: 'bosque', t: 'r', n: 'Cobertura de bosque', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'llover', t: 'b', n: 'Hacer llover', pri: 1 }, { id: 'seguir', t: 'b', n: 'Seguir a la gota' }
    ],
    poner(k, v) {
      if (k === 'llover') { if (llover(S)) { audio.efecto('gota'); avisar('Aguacero: la nube descarga el agua que tenía.', 2.5); } else { audio.efecto('error'); avisar('Todavía no hay suficiente vapor condensado en la nube. Sube el calor del sol y espera.', 4); } return; }
      if (k === 'seguir') {
        val.siguiendo = !val.siguiendo; audio.efecto('toque');
        if (val.siguiendo) { const p = gotaG.position; esc.ir({ pos: [p.x + 1.5, p.y + 3.2, p.z + 14], mira: p.toArray(), fov: 38 }); avisar(TEXTO[G.etapa], 3.5); } else esc.ir(camaras.inicio);
        return;
      }
      val[k] = v;
      if (k === 'bosque') { pintarBosque(); if (!avisoEscala) { avisoEscala = true; avisar('El paisaje está comprimido y las alturas exageradas.', 4); } }
      if (performance.now() - sonado > 200) { sonado = performance.now(); audio.efecto(k === 'calor' ? 'burbuja' : 'toque'); }
    },
    estado() {
      const r = reparto(val.bosque);
      return {
        calor: val.calor, viento: val.viento, bosque: val.bosque, etapa: G.etapa,
        evaporacion: +evaporacion(val.calor, val.viento).toFixed(2), lluvia: +S.lluvia.toFixed(1), infiltracion: Math.round(r.infiltracion * 100), escorrentia: Math.round(r.escorrentia * 100),
        turbidez: +S.turbidez.toFixed(2), lago: +nivelLago(S).toFixed(2), vueltas: G.vueltas, lloviendo: S.lloviendo, siguiendo: val.siguiendo
      };
    },
    lecturas() {
      const r = reparto(val.bosque);
      return [['La gota está en', G.etapa], ['Evaporación del mar', `≈ ${fmt(evaporacion(val.calor, val.viento), 1)} mm/día`], [S.lloviendo ? 'Lluvia de este aguacero' : 'Último aguacero', `${fmt(S.lluvia, 1)} mm`],
        ['Infiltra', `${Math.round(r.infiltracion * 100)} %`], ['Escurre', `${Math.round(r.escorrentia * 100)} %`], ['Vuelve desde las hojas', `${Math.round(r.intercepcion * 100)} %`], ['Turbidez del río', S.turbidez < .25 ? 'agua clara' : S.turbidez < .55 ? 'algo turbia' : 'muy turbia'], ['Nivel del lago', `${Math.round(nivelLago(S) * 100)} %`], ['Vueltas de la gota', String(G.vueltas)]];
    },
    tocar(ray) { const h = ray.intersectObject(cuerpo, false); if (h.length) { audio.efecto('gota'); avisar(TEXTO[G.etapa], 3.5); } },
    alIr(c) { if (val.siguiendo && c !== undefined) { val.siguiendo = false; refrescar(); } },
    foco: () => esc.orb.d,
    sueloCamara: p => p.z < .6 && p.x > X0 && p.x < X1 ? altura(p.x, Math.max(Z0, p.z)) + .6 : BASE,
    tick(dt, t) {
      tiempo.value = t; reloj += dt;
      paso(S, val, dt * DIAS_POR_SEGUNDO);
      if (G.etapa === 'nube' && G.t + dt >= duracion('nube', val) && S.lloviendo) decidir();
      if (pasoGota(G, S, val, dt, azarGota)) cambio();
      // Nubes: el viento las lleva; crecen con el agua condensada y se oscurecen al llover
      const xn = xNube(); centroNube.x += (xn - centroNube.x) * (1 - Math.exp(-dt * .35)); centroNube.y = 7.2 + Math.max(0, h0(lim(centroNube.x, X0, X1)) - 3.6) * .35;
      const lleno = lim(S.nube / UMBRAL_LLUVIA, 0, 1), vista = V().copy(SOL).transformDirection(camara.matrixWorldInverse);
      U.oscuro.value += ((S.lloviendo ? .75 : suave(.65, 1, lleno) * .35) - U.oscuro.value) * (1 - Math.exp(-dt * 2));
      grande.u.centro.value.copy(centroNube); grande.u.k.value += (lim(.5 + lleno * .6, 0, 1) - grande.u.k.value) * (1 - Math.exp(-dt * 1.5)); grande.u.osc.value = U.oscuro.value; dom.material.uniforms.osc.value = U.oscuro.value;
      const deriva = (t * (.12 + Math.abs(val.viento) * .5)) % 9, s = val.viento >= 0 ? 1 : -1;
      chica.u.centro.value.set(-10.5 + s * deriva * .8 + (s < 0 ? 5 : 0), 6.4, -3); chica.u.k.value = .35 + .65 * lim(S.vapor / 8, 0, 1); chica.u.alfa.value = .9 * suave(0, 1.5, deriva) * suave(9, 7, deriva);
      const d2 = (deriva + 4.5) % 9; chica2.u.centro.value.set(-9 + s * d2 * .9 + (s < 0 ? 5 : 0), 7.6, -5.5); chica2.u.k.value = chica.u.k.value; chica2.u.alfa.value = .85 * suave(0, 1.5, d2) * suave(9, 7, d2);
      for (const nu of [grande, chica, chica2]) nu.u.solV.value.copy(vista);
      // Lluvia
      uL.centro.value.set(centroNube.x, centroNube.y - .35, -2.4); uL.v.value = val.viento; uL.k.value += ((S.lloviendo ? lim(.35 + S.nube / UMBRAL_LLUVIA, 0, 1) : 0) - uL.k.value) * (1 - Math.exp(-dt * 3)); sueloLluvia(centroNube.x);
      if (S.lloviendo !== llovia) { llovia = S.lloviendo; if (llovia) audio.efecto('temblor'); }
      U.mojado.value += ((S.lloviendo ? 1 : 0) - U.mojado.value) * (1 - Math.exp(-dt * (S.lloviendo ? 1.5 : .25)));
      for (let i = 0; i < salp.count; i++) { const j = (i * 13) % NL, f = (t * 2.3 + i * .137) % 1, x = centroNube.x + lp[j * 6] * 3.1, z = lim(-2.4 + lp[j * 6 + 2] * 1.9, Z0, 0); salp.setMatrixAt(i, uL.k.value > .1 ? matriz(x, lfin[j * 2] + .04, z, 0, 0, 0, .4 + f * 1.8, 1, .4 + f * 1.8) : matriz(0, -99, 0)); } salp.instanceMatrix.needsUpdate = true;
      // Vapor, sol, viento
      uV.k.value = lim((evaporacion(val.calor, val.viento) - 1.5) / 7, 0, 1); uV.destino.value.set(lim(centroNube.x, -11, -6) + (val.viento > 0 ? 1.5 : 0), 6.5, -3); uV.esc.value = esc.r.domElement.height * .9;
      disco.scale.setScalar(.7 + val.calor * .55); halo.scale.setScalar(2.4 + val.calor * 4 + Math.sin(t * 2) * .15); halo2.scale.setScalar(4 + val.calor * 8); halo.material.opacity = .25 + val.calor * .45; halo2.material.opacity = .06 + val.calor * .22;
      luz.intensity = (1.9 + val.calor * 1.9) * (1 - U.oscuro.value * .3); hemi.intensity = .75 - U.oscuro.value * .15; esc.fin.uniforms.uTinte.value.set(1 + val.calor * .05 - U.oscuro.value * .06, 1 - U.oscuro.value * .03, .98 - val.calor * .04);
      for (const [i, w] of vientos.entries()) { const m = val.viento; w.f.poner(tmp.set(w.p.x - m * 1 + Math.sin(t * 2 + i) * .12, w.p.y, w.p.z), V(m * 2.4, 0, 0), 1); }
      aire.userData.u.t.value = t; aire.position.x = ((t * val.viento) % 2);
      // Niveles
      U.lago.value += (nivelLago(S) - U.lago.value) * (1 - Math.exp(-dt)); const yl = .45 + .6 * U.lago.value; lagoS.position.y = yl; caraLago.material.uniforms.nivel.value = yl;
      U.llenado.value += (lim(S.acuifero / ACUIFERO_LLENO, 0, 1) - U.llenado.value) * (1 - Math.exp(-dt)); U.turb.value = S.turbidez; caudal.value = lim(.25 + S.rio / 5, 0, 1);
      chorro.material.uniforms.k.value = lim((yl - .75) * 3, .15, 1);
      barco.position.set(-1.15 + Math.sin(t * .11) * .2, yl + Math.sin(t * 1.3) * .015, -4.4 + Math.sin(t * .09) * 2.4); barco.rotation.y = Math.cos(t * .09) > 0 ? 0 : Math.PI;
      moverGota(dt, t);
      if (val.siguiendo) { tmp.copy(posG); esc.obj.m.lerp(tmp, 1 - Math.exp(-dt * 4)); }
    }
  };
}
