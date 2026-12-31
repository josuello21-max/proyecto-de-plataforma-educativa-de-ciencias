// El ciclo de las rocas: un paisaje en corte y una muestra de mano que viaja y se transforma.
import { azar, ruido, fbm, lim, mez, suave, fmt, lienzo, matriz, unir, flecha, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { inicial, aplicar, ignea } from '../modelos/rocas.js';

const X0 = -13, X1 = 13, Z0 = -7, FONDO = -7.6, XV = -7.4;
const zRio = x => -1.9 + Math.sin(x * 1.15) * .75;
const NOMBRE = { magma: 'Magma', granito: 'Granito', basalto: 'Basalto', obsidiana: 'Obsidiana', sedimento: 'Sedimento', arenisca: 'Arenisca', cuarcita: 'Cuarcita', gneis: 'Gneis', anfibolita: 'Anfibolita' };
const TIPO = { magma: 'roca fundida', ignea: 'ígnea', sedimento: 'sedimento suelto', sedimentaria: 'sedimentaria', metamorfica: 'metamórfica' };
const DESC = { magma: 'roca fundida bajo tierra', granito: 'ígnea intrusiva: cuarzo, feldespatos y mica', basalto: 'ígnea volcánica de grano fino', obsidiana: 'vidrio volcánico sin cristales', sedimento: 'arena y cantos sueltos', arenisca: 'sedimentaria: arena cementada en capas', cuarcita: 'metamórfica: granos de cuarzo soldados', gneis: 'metamórfica con bandas claras y oscuras', anfibolita: 'metamórfica oscura de cristales alineados' };
const LUGAR = { magma: 'cámara magmática', granito: 'en profundidad, junto a la cámara', basalto: 'colada en la ladera del volcán', obsidiana: 'lava enfriada de golpe', sedimento: 'cauce del río', arenisca: 'fondo del mar', metamorfica: 'zona profunda' };
// dónde flota la muestra en cada caso, y la cámara que mira ese lugar
const SITIO = { magma: [[-3.5, -4, 3], 'magma'], granito: [[-3.6, -1.9, 3], 'magma'], basalto: [[-4.2, 2.7, 3], 'volcan'], obsidiana: [[-3.3, 2.2, 3], 'volcan'], sedimento: [[-.7, 1.5, 3], 'rio'], arenisca: [[5.6, -1.2, 3], 'mar'], metamorfica: [[4.3, -4.1, 3], 'profundo'] };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const R = azar(17), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
  const sol = V(-.45, .62, .65).normalize(), tiempo = { value: 0 };
  esc.bloom.strength = .34; esc.bloom.threshold = 1.05; esc.dof.uniforms.uAp.value = .3; esc.fin.uniforms.uSat.value = 1.1; esc.fin.uniforms.uTinte.value.set(1.03, 1, .96); esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.66 };
  escena.environment = esc.entorno({ arriba: 0x9cc4ee, abajo: 0x4a3828, luces: [[-12, 9, 10, 8, 6, 0xfff0d8, 7], [12, 4, 8, 3, 9, 0xdcebff, 3.5], [0, 14, 0, 12, 12, 0xffffff, 1.2]], fuerza: .7 }); escena.environmentIntensity = .7;
  const luz = new THREE.DirectionalLight(0xffdfb4, 3); luz.position.copy(sol).multiplyScalar(30); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -17, right: 17, top: 13, bottom: -12, near: 5, far: 60 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .04;
  escena.add(luz, new THREE.HemisphereLight(0xbfdcff, 0x5a4330, .7));
  const domo = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: tiempo }, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;uniform float t;${GLSL_RUIDO}void main(){vec3 d=normalize(vW-cameraPosition);float h=d.y;vec3 hz=vec3(.34,.55,.8);
      vec3 c=h>-.06?mix(hz,vec3(.05,.16,.4),pow(clamp((h+.06)*1.6,0.,1.),.6)):mix(hz,vec3(.012,.028,.06),pow(clamp((-h-.06)*2.4,0.,1.),.7));
      vec2 q=d.xz/(abs(h)+.22);float n=fbm(vec3(q*1.6+t*.006,h>-.06?0.:5.));c=mix(c,h>-.06?vec3(.95,.93,.9):vec3(.16,.22,.34),smoothstep(.52,.8,n)*.75*smoothstep(.0,.1,abs(h+.06)));
      c+=vec3(1.,.8,.55)*pow(max(dot(d,normalize(vec3(-.6,.3,-.75))),0.),9.)*.4;gl_FragColor=vec4(c,1.);}` }));
  domo.frustumCulled = false; domo.renderOrder = -10; escena.add(domo);
  const std = o => new THREE.MeshStandardMaterial(o);
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  // ═══════════ Paisaje ═══════════
  const sinRio = (x, z) => {
    const costa = mez(.75, -.04, suave(-3, 2, x)) + mez(0, -2.1, suave(1.8, 7.5, x)) - .45 * suave(7.5, 13, x);
    const r = Math.hypot(x - XV, (z + .25 * Math.sin(x)) * 1.15), cono = 4.3 * Math.exp(-((r / 2.7) ** 1.35)) - 1.15 * Math.exp(-((r / .55) ** 2));
    const lomas = fbm(x * .42 + 3, z * .42, 1, 4) * .9 * (1 - suave(-.5, 2.5, x)) + Math.max(0, -z - 2.5) * .16 * (1 - suave(-1, 2, x));
    const surco = (1 - Math.abs(ruido(Math.atan2(z, x - XV) * 6, r * .5, 4))) ** 3 * .22 * Math.min(1, r) * Math.exp(-((r / 3) ** 2));
    return costa + cono - surco + lomas + fbm(x * 1.8, z * 1.8, 3, 3) * .12;
  };
  const enRio = x => suave(-5, -4, x) * (1 - suave(2, 2.6, x));
  const H = (x, z) => sinRio(x, z) - .3 * enRio(x) * Math.exp(-(((z - zRio(x)) / .4) ** 2));
  const NX = 360, NZ = 110;
  const tierra = new THREE.PlaneGeometry(X1 - X0, -Z0, NX, NZ).rotateX(-Math.PI / 2).translate(0, 0, Z0 / 2);
  {
    const p = tierra.attributes.position, col = new Float32Array(p.count * 3), c = C(0), t = C(0);
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
    tierra.computeVertexNormals(); const n = tierra.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), pend = 1 - n.getY(i), r = Math.hypot(x - XV, z), q = fbm(x * 1.3, z * 1.3, 7, 4), q2 = ruido(x * 6, z * 6);
      c.set(0x3f6a2a).lerp(t.set(0x7a8a35), lim(q * 1.6 + .4, 0, 1));
      c.lerp(t.set(0x72604a), suave(.2, .42, pend + q2 * .06));
      c.lerp(t.set(0x4a3f3b).lerp(C(0x6b4a3a), lim(q * 2 + .3, 0, 1)), suave(1.9, 2.9, y + q));
      c.lerp(t.set(0x231f20), suave(1.3, .65, r + q * .5));
      c.lerp(t.set(0xd8bd85), suave(.34, .16, y + q * .12) * (x > -4 ? 1 : 0));
      c.lerp(t.set(0x6d6247), suave(-.3, -1.6, y));
      if (enRio(x) > .5 && Math.abs(z - zRio(x)) < .55) c.lerp(t.set(0x9a8a6c), .8);
      c.multiplyScalar(1 + q2 * .2); col.set([c.r, c.g, c.b], i * 3);
    }
    tierra.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const tm = std({ vertexColors: true, roughness: .94 });
  const ucolada = { value: 0 };
  tm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { t: tiempo, colada: ucolada });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float t,colada;\n${GLSL_RUIDO}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.72+.56*fbm(vW*7.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec2 q=vW.xz-vec2(${XV.toFixed(2)},0.);float d=length(q),a=atan(q.y,q.x);
         float rio=smoothstep(.2,.0,abs(a+.62+.22*sin(d*3.)+(fbm(vec3(d*2.,a*3.,0.))-.5)*.5))*smoothstep(3.6,1.6,d)+smoothstep(.55,.25,d);
         float costra=fbm(vec3(vW.xz*6.-vec2(t*.25,0.),t*.06));totalEmissiveRadiance+=mix(vec3(.5,.02,0.),vec3(3.6,1.,.08),smoothstep(.45,.72,costra))*rio*(.55+colada);}`);
  };
  const suelo = pon(tierra, tm);

  // ——— cara del corte y costados ———
  const corteM = std({ roughness: .9, metalness: 0, side: THREE.DoubleSide });
  corteM.onBeforeCompile = s => {
    s.uniforms.t = tiempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sup;varying vec3 vW;varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vS=sup;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying float vS;uniform float t;\n${GLSL_RUIDO}
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float x=vW.x,y=vW.y,d=vS-y,u=x+vW.z;vec3 p=vec3(u,y,0.);vec3 emi=vec3(0.);
        float n1=fbm(p*1.4),n2=fbm(p*5.),n3=vnoise(p*22.),gr=vnoise(p*48.);
        vec3 c=mix(vec3(.16,.105,.075),vec3(.27,.19,.13),n1)*(.75+.5*n2);
        // basamento: roca antigua
        // estratos marinos a la derecha
        float sed=smoothstep(-1.6,.4,x+(n1-.5)*1.5);float yy=y+.055*(x-4.)+sin(x*.5)*.14+(fbm(vec3(x*.8,0.,0.))-.5)*.35;
        float k=floor((yy+9.)*2.6),fk=fract((yy+9.)*2.6);float hk=h31(vec3(k,3.,1.));
        vec3 est=hk<.3?vec3(.55,.34,.17):hk<.55?vec3(.17,.17,.17):hk<.8?vec3(.66,.57,.41):vec3(.4,.2,.11);
        est*=.8+.4*n3;est*=1.-.3*step(.82,gr)*step(hk,.3);est*=1.-.45*smoothstep(.09,.0,fk);est*=.93+.12*smoothstep(.45,.55,fract(yy*19.+n1*2.));
        c=mix(c,est,sed*smoothstep(-3.5,-3.1,y+(n1-.5)*.7));
        // capas del volcán: coladas y cenizas paralelas a la ladera
        float vol=smoothstep(5.2,3.6,abs(x-(${XV.toFixed(2)})));float dv=d+(n2-.5)*.22+(n1-.5)*.25;float kv=floor(dv*2.3),hv=h31(vec3(kv,7.,2.));
        vec3 lava=hv<.4?vec3(.09,.085,.09):hv<.7?vec3(.3,.15,.1):vec3(.27,.24,.22);lava*=.75+.5*n3;lava*=1.-.5*smoothstep(.07,.0,fract(dv*2.3));lava*=1.-.5*step(.76,vnoise(p*14.))*step(hv,.4);
        c=mix(c,lava,vol*smoothstep(-1.9,-1.3,y+(n1-.5)*.8));
        // zona profunda: roca metamórfica plegada
        float pl=y*3.1+sin(x*1.5+n1*2.5)*.75+sin(x*3.7+y)*.22+(n2-.5)*.7;float banda=smoothstep(.42,.58,fbm(vec3(x*.35,pl*1.4,1.)))*.5+.5*smoothstep(.3,.7,sin(pl*4.2)*.5+.5);
        vec3 met=mix(vec3(.07,.065,.08),vec3(.45,.38,.37),banda)*(.7+.6*n3);met=mix(met,vec3(.13,.19,.15),smoothstep(.55,.7,n1)*.6);
        float prof=smoothstep(-3.1,-3.6,y+(n1-.5)*.7+sin(x*.7)*.25);c=mix(c,met,prof);c*=1.-.6*smoothstep(.07,.0,abs(prof-.5)*.5);
        // suelo y arena del lecho
        c=mix(c,mix(vec3(.55,.42,.22),vec3(.07,.045,.03),step(x,.8))*(.7+.6*n3),smoothstep(.2,.12,d+(n2-.5)*.14));
        // cuerpo de granito alrededor de la cámara
        vec2 cam=vec2(x-(${XV.toFixed(2)}),(y+4.9));float e=length(cam/vec2(3.3,1.65))+(n1-.5)*.35+(n2-.5)*.12;
        float granito=smoothstep(1.46,1.4,e)*step(.0,d);vec3 pg=p+vec3(n3,gr,0.)*.09;float g1=vnoise(pg*7.),g2=vnoise(pg*11.+31.),g3=vnoise(pg*15.+7.);vec3 gc=mix(vec3(.42,.37,.34),vec3(.48,.3,.23),smoothstep(.4,.6,g1));gc=mix(gc,vec3(.56,.53,.5),smoothstep(.5,.7,g2));gc=mix(gc,vec3(.09,.075,.065),smoothstep(.62,.75,g3));
        c=mix(c,gc*(.8+.4*n3),granito);c*=1.-.55*smoothstep(.05,.0,abs(e-1.43));
        emi+=vec3(.55,.1,.0)*exp(-max(e-1.,0.)*7.)*step(1.,e);
        // magma: cámara, chimenea y un dique
        vec2 q=vec2(x-(${XV.toFixed(2)}),y);float ancho=.2+.05*sin(y*4.)+(n2-.5)*.14;
        float ducto=smoothstep(ancho+.03,ancho-.03,abs(q.x-sin(y*1.8)*.12))*step(-3.8,y)*step(d,99.)*step(-.02,d);
        float dique=smoothstep(.09,.05,abs(q.x-(y+1.6)*.62+(n2-.5)*.1))*step(-1.7,y)*step(.06,d);
        float mag=max(max(smoothstep(1.02,.98,e),ducto),dique);
        float remol=fbm(p*1.7+vec3(sin(t*.11)*1.5,-t*.22,t*.05)+fbm(p*2.6-vec3(t*.12,0.,0.)));
        vec3 mc=mix(vec3(.45,.03,.0),vec3(2.1,.68,.04),smoothstep(.38,.66,remol));mc=mix(mc,vec3(.14,.02,.0),smoothstep(.62,.75,fbm(p*3.4+vec3(0.,-t*.3,0.)))*.8);
        emi=mix(emi,mc,mag);c=mix(c,vec3(.02),mag);
        // calor del fondo
        emi+=vec3(.5,.09,.0)*smoothstep(-6.4,${FONDO.toFixed(1)},y+(n1-.5)*.8);
        c*=.86+.28*gr;diffuseColor.rgb=c*.92;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emi+diffuseColor.rgb*.07;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float bb=(n2*.09+n3*.025);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bb)*r1+dFdy(bb)*r2));}');
  };
  const pared = (n, punto) => {
    const pos = [], nor = [], sup = [], idx = [];
    for (let i = 0; i <= n; i++) { const [x, z, nx, nz] = punto(i / n), h = H(x, z); pos.push(x, h, z, x, FONDO, z); nor.push(nx, 0, nz, nx, 0, nz); sup.push(h, h); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('sup', new THREE.Float32BufferAttribute(sup, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, corteM); m.receiveShadow = true; escena.add(m); return m;
  };
  const frente = pared(NX, u => [mez(X0, X1, u), 0, 0, 1]); pared(60, u => [X0, mez(Z0, 0, u), -1, 0]); pared(60, u => [X1, mez(0, Z0, u), 1, 0]); pared(90, u => [mez(X1, X0, u), Z0, 0, -1]);
  pon(new THREE.BoxGeometry(X1 - X0 + .16, .22, -Z0 + .16), std({ color: 0x1b1512, roughness: .5, metalness: .4 }), 0, FONDO - .11, Z0 / 2);

  // ——— mar y río ———
  const aguaS = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: tiempo, s: { value: sol }, rio: { value: 0 } },
    vertexShader: 'varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 vW;varying vec2 vU;uniform float t;uniform vec3 s;${GLSL_RUIDO}
      float ola(vec2 p){return vnoise(vec3(p*1.6+vec2(t*.4,t*.15),t*.15))*.65+vnoise(vec3(p*4.5-vec2(t*.25,t*.5),3.))*.35;}
      void main(){vec2 p=vW.xz;float e=.05,o=ola(p);vec3 n=normalize(vec3((o-ola(p+vec2(e,0.)))*1.6,1.,(o-ola(p+vec2(0.,e)))*1.6));vec3 v=normalize(cameraPosition-vW);
       float fr=.04+.96*pow(1.-max(dot(n,v),0.),4.);float prof=smoothstep(1.8,8.,vW.x);vec3 c=mix(vec3(.05,.42,.44),vec3(.008,.08,.2),prof)*(.75+.5*o);c=mix(c,vec3(.55,.65,.75),fr);
       c+=vec3(2.2,1.7,1.)*pow(max(dot(reflect(-v,n),s),0.),240.);float esp=smoothstep(2.7,1.7,vW.x)*smoothstep(.4,.7,vnoise(vec3(p*7.,t*.8))+.35*sin(vW.x*14.+t*2.4));
       c=mix(c,vec3(1.),esp*.7);gl_FragColor=vec4(c,clamp(mix(.45,.85,prof)+fr*.3+esp,0.,.95));}` });
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(X1 - 1.2, -Z0, 1, 1).rotateX(-Math.PI / 2).translate((X1 + 1.2) / 2, 0, Z0 / 2), aguaS); mar.renderOrder = 2; escena.add(mar);
  {
    const pos = [], col = [], idx = [], n = 120; let k = 0;
    for (let i = 0; i <= n; i++) { const x = mez(1.5, X1, i / n), h = Math.min(0, H(x, 0)), p = lim(-h / 2.6, 0, 1); pos.push(x, 0, .004, x, h, .004); col.push(.12, .55, .68, .42, .015, .1, .28, mez(.45, .74, p)); if (i < n) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); k++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 3; escena.add(m);
    const borde = new THREE.Mesh(new THREE.BoxGeometry(X1 - 1.9, .04, .03), new THREE.MeshBasicMaterial({ color: 0xd8f4ff })); borde.position.set((X1 + 1.9) / 2, 0, .02); escena.add(borde);
  }
  const rioM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: tiempo },
    vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;varying vec3 vW;uniform float t;${GLSL_RUIDO}void main(){float n=vnoise(vec3(vU.x*40.-t*3.,vU.y*5.,0.)),m=vnoise(vec3(vU.x*90.-t*5.,vU.y*9.,3.));
      vec3 c=mix(vec3(.04,.3,.42),vec3(.25,.6,.66),n);c=mix(c,vec3(.95,1.,1.),smoothstep(.68,.9,m)*.8);float b=smoothstep(0.,.2,vU.y)*smoothstep(1.,.8,vU.y);gl_FragColor=vec4(c*1.15,b*.93*smoothstep(0.,.08,vU.x));}` });
  {
    const pos = [], uv = [], idx = [], n = 140, m = 6;
    for (let i = 0; i <= n; i++) { const x = mez(-4.5, 2.5, i / n), z = zRio(x), dz = (zRio(x + .01) - zRio(x - .01)) / .02, l = Math.hypot(1, dz), y = Math.max(H(x, z) + .1, .015), w = .24 + .22 * suave(-2, 2.3, x); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1; pos.push(x - dz / l * v * w, y, z + v * w / l); uv.push(i / n, j / m); if (i < n && j < m) { const a = i * (m + 1) + j; idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const r = new THREE.Mesh(g, rioM); r.renderOrder = 2; escena.add(r);
  }
  // cantos del cauce y arena de la playa
  const cantoG = new THREE.IcosahedronGeometry(1, 1); { const p = cantoG.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2) * .35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .65, p.getZ(i) * k); } cantoG.computeVertexNormals(); }
  const cantos = new THREE.InstancedMesh(cantoG, std({ roughness: .75, flatShading: true }), 420); cantos.castShadow = cantos.receiveShadow = true; escena.add(cantos);
  for (let i = 0; i < 420; i++) { const x = mez(-4, 2.7, R()), z = zRio(x) + (R() < .5 ? -1 : 1) * (.28 + R() * R() * .4), s = .03 + R() * R() * .09; cantos.setMatrixAt(i, matriz(x, H(x, z) + s * .3, z, R(), R() * 6, R(), s)); cantos.setColorAt(i, C([0x8d857a, 0xb0a590, 0x5d5854, 0xa9745a, 0xcfc4ae][Math.floor(R() * 5)])); }
  // bosque
  const copa = new THREE.IcosahedronGeometry(1, 1); { const p = copa.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 2.6, p.getY(i) * 2.6, p.getZ(i) * 2.6) * .45; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.05 + .75, p.getZ(i) * k); } copa.computeVertexNormals(); }
  const NA = 1500, bosque = new THREE.InstancedMesh(copa, std({ roughness: .85, flatShading: true }), NA); bosque.castShadow = bosque.receiveShadow = true; escena.add(bosque);
  { let n = 0; for (let i = 0; i < 9000 && n < NA; i++) { const x = mez(X0 + .2, 1.6, R()), z = mez(Z0 + .2, -.2, R()), y = H(x, z); if (y < .32 || y > 2 || Math.abs(z - zRio(x)) < .75 && x > -5 || Math.hypot(x - XV, z) < 1.8 || fbm(x * .8, z * .8, 5, 3) < -.06 || (x > XV && x < XV + 3.4 && Math.abs(Math.atan2(z, x - XV) + .62) < .4)) continue; const s = .075 + R() * R() * .1; bosque.setMatrixAt(n, matriz(x, y - .04, z, 0, R() * 6, 0, s)); bosque.setColorAt(n, C([0x1f4a18, 0x2d6420, 0x3f7a26, 0x17401a, 0x54822a][Math.floor(R() * 5)])); n++; } bosque.count = n; }
  // palmeras en la playa
  const hoja = new THREE.PlaneGeometry(.75, .17, 6, 1).translate(.37, 0, 0).rotateX(-Math.PI / 2); { const p = hoja.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + Math.sin(x * 3.6) * .17 - x * x * .25); p.setZ(i, p.getZ(i) * (1 - x * 1.1)); } hoja.computeVertexNormals(); }
  const hojaM = std({ color: 0x3f8a2a, roughness: .7, side: THREE.DoubleSide }), troncoM = std({ color: 0x7a5a36, roughness: .9 });
  for (let i = 0; i < 9; i++) { const x = .3 + R() * 1.3, z = -.45 - R() * 5.5; if (Math.abs(z - zRio(x)) < .6) continue; const y = H(x, z), h = .7 + R() * .5, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = -.12 - R() * .15; escena.add(g); pon(new THREE.CylinderGeometry(.035, .06, h, 7).translate(0, h / 2, 0), troncoM, 0, 0, 0, g); for (let k = 0; k < 7; k++) pon(hoja, hojaM, 0, h, 0, g).rotation.y = k * .9 + R(); }
  // humo y nubes
  const nube = texturaPunto(), humo = Array.from({ length: 34 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nube, color: 0xb9b0ac, transparent: true, depthWrite: false, opacity: 0 })); escena.add(s); return { s, u: i / 34, a: R() * 6 }; });
  const mot = polvo(150, [24, 10, 8], 0xffe6b8, .025, .4); mot.position.set(0, -4, 3); escena.add(mot);

  // ═══════════ La muestra ═══════════
  // icosfera con vértices compartidos para deformar con normales suaves
  const esfera = (() => {
    const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => V(...p).normalize());
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < 6; s++) { const m = new Map(), medio = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = m.get(k); if (i === undefined) { i = v.length; v.push(v[a].clone().add(v[b]).normalize()); m.set(k, i); } return i; }; const g = []; for (const [a, b, c] of f) { const ab = medio(a, b), bc = medio(b, c), ca = medio(c, a); g.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } f = g; }
    return { v, f: f.flat() };
  })();
  const forma = (fn) => {
    const pos = new Float32Array(esfera.v.length * 3), hue = new Float32Array(esfera.v.length), p = V();
    esfera.v.forEach((d, i) => { p.copy(d); hue[i] = fn(d, p) || 0; pos.set([p.x, p.y, p.z], i * 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('hueco', new THREE.BufferAttribute(hue, 1)); g.setIndex(esfera.f); g.computeVertexNormals(); return g;
  };
  const planos = (semilla, n, d0, d1) => { const r = azar(semilla); return Array.from({ length: n }, () => ({ n: V(r() - .5, r() - .5, r() - .5).normalize(), d: mez(d0, d1, r()) })); };
  /** Recorta por planos (fracturas). */
  const fracturar = (p, pls) => { for (const q of pls) { const e = p.dot(q.n) - q.d; if (e > 0) p.addScaledVector(q.n, -e); } };
  // fractura concoidea: se le sacan "cucharadas" esféricas, que dejan conchas con ondas y filos
  const conchas = (() => { const r = azar(29); return Array.from({ length: 17 }, (_, i) => { const y = 1 - (i + .5) / 17 * 2, a = i * 2.4, c = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.5)).normalize().multiplyScalar(2.1), golpe = V(r() - .5, r() - .5, r() - .5).multiplyScalar(1.6); return { c, R: 2.1 - mez(.66, .9, r()), golpe }; }); })();
  const vesiculas = (() => { const r = azar(8); return Array.from({ length: 70 }, () => ({ c: V(r() - .5, r() - .5, r() - .5).normalize(), r: .045 + r() * r() * .11 })); })();
  const GEO = {
    granito: () => { const pl = planos(3, 11, .72, .95); return forma((d, p) => { p.multiplyScalar(1.05 + fbm(d.x * 1.7, d.y * 1.7, d.z * 1.7) * .4); fracturar(p, pl); p.multiplyScalar(1 + fbm(d.x * 9, d.y * 9, d.z * 9, 3) * .034); p.x *= 1.2; p.y *= .9; }); },
    basalto: () => { const pl = planos(12, 13, .68, .9); return forma((d, p) => { p.multiplyScalar(1.05 + fbm(d.x * 2 + 4, d.y * 2, d.z * 2) * .3); fracturar(p, pl); p.multiplyScalar(1 + fbm(d.x * 11, d.y * 11, d.z * 11, 3) * .045); let h = 0; for (const q of vesiculas) { const e = d.distanceTo(q.c) / q.r; if (e < 1) { const k = Math.sqrt(1 - e * e); p.addScaledVector(d, -q.r * .65 * k); h = Math.max(h, k); } } p.x *= 1.18; p.y *= .95; return h; }); },
    obsidiana: () => forma((d, p) => {
      const u = V(); p.multiplyScalar(1.15 + fbm(d.x * 1.3 + 2, d.y * 1.3, d.z * 1.3) * .45);
      for (const q of conchas) { const L = p.length(); u.copy(p).divideScalar(L); const b = u.dot(q.c), disc = b * b - q.c.lengthSq() + q.R * q.R; if (disc <= 0 || b <= 0) continue; const t = b - Math.sqrt(disc); if (t < L) { p.copy(u).multiplyScalar(t); const g = p.distanceTo(q.golpe); p.addScaledVector(u, Math.sin(g * 27) * .009 * Math.min(1, (L - t) * 8) * Math.exp(-g * .5)); } }
      p.x *= 1.3; p.y *= .94;
    }),
    arenisca: () => forma((d, p) => { const k = 1 / (d.x ** 4 + d.y ** 4 + d.z ** 4) ** .25; p.multiplyScalar(k * (.92 + fbm(d.x * 2.2, d.y * 2.2 + 9, d.z * 2.2) * .22)); const y = p.y + fbm(p.x * 1.2, p.z * 1.2, 3) * .08 + p.x * .06, capa = ruido(y * 9, 2) * .06 + ruido(y * 23, 5) * .025; p.x *= 1 + capa * 1.2; p.z *= 1 + capa * 1.2; p.multiplyScalar(1 + fbm(d.x * 14, d.y * 14, d.z * 14, 3) * .035); p.x *= 1.22; p.y *= .84; p.z *= .95; }),
    cuarcita: () => { const pl = planos(41, 15, .62, .9); return forma((d, p) => { p.multiplyScalar(1.1 + fbm(d.x * 2.3, d.y * 2.3 + 3, d.z * 2.3) * .35); fracturar(p, pl, .035); p.multiplyScalar(1 + fbm(d.x * 13, d.y * 13, d.z * 13, 2) * .03); p.x *= 1.18; p.y *= .9; }); },
    gneis: () => { const pl = planos(57, 10, .7, .93); return forma((d, p) => { p.multiplyScalar(1.08 + fbm(d.x * 1.8 + 7, d.y * 1.8, d.z * 1.8) * .24); fracturar(p, pl); p.multiplyScalar(1 + ruido((p.y + Math.sin(p.x * 3) * .1) * 11, 4) * .025 + fbm(d.x * 12, d.y * 12, d.z * 12, 2) * .03); p.x *= 1.25; p.y *= .86; }); },
    anfibolita: () => { const pl = planos(71, 13, .66, .9); return forma((d, p) => { p.multiplyScalar(1.1 + fbm(d.x * 2 + 1, d.y * 2, d.z * 2) * .3); fracturar(p, pl); p.multiplyScalar(1 + ruido(p.y * 17, p.x * 2, p.z * 2) * .045 + ruido(p.x * 4, p.y * 25, p.z * 4) * .02); p.x *= 1.28; p.y *= .8; }); },
    magma: () => forma((d, p) => { p.multiplyScalar(1 + fbm(d.x * 2, d.y * 2, d.z * 2) * .25); p.y *= .88; })
  };
  const VOR = `vec4 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;vec3 o=vec3(h31(c),h31(c+19.1),h31(c+41.7));float d=length(g+o-f);if(d<a){b=a;a=d;id=h31(c+7.3);}else if(d<b)b=d;}return vec4(a,b,id,h31(vec3(id*91.7,1.,2.)));}`;
  // cada roca define color (c), rugosidad (rug), metal (met), inclinación de la cara de cada cristal (til) y brillo propio (emi)
  const SHADER = {
    granito: `vec3 w=p+vec3(vnoise(p*9.),vnoise(p*9.+5.),vnoise(p*9.+9.))*.13;vec4 v=vor(w*uF);vec4 s=vor(w*uF*2.3+3.);
      float h=v.z;c=h<.38?mix(vec3(.66,.33,.23),vec3(.8,.52,.4),v.w):h<.7?mix(vec3(.75,.73,.68),vec3(.92,.9,.85),v.w):h<.92?mix(vec3(.3,.29,.29),vec3(.52,.51,.5),v.w):vec3(.025,.022,.02);
      rug=h<.7?.55:h<.92?.24:.2;met=h>.92?.45:0.;til=vec3(h31(vec3(h*77.)),v.w,fract(h*13.7))-.5;
      if(s.z>.9){c=vec3(.028,.025,.022);rug=.18;met=.45;}c*=.86+.28*vnoise(p*40.);c*=.72+.28*smoothstep(0.,.09,v.y-v.x);`,
    basalto: `vec4 v=vor(p*26.);c=mix(vec3(.038,.04,.045),vec3(.12,.12,.125),v.w)*(.7+.6*fbm(p*5.));rug=.72;met=0.;til=vec3(v.z,v.w,fract(v.z*7.))-.5;
      if(v.z>.9){c=vec3(.4,.41,.42);rug=.3;}vec4 o=vor(p*8.+2.);if(o.z>.9&&o.x<.3){c=mix(vec3(.075,.11,.02),vec3(.17,.19,.035),o.w);rug=.12;}c*=1.-.75*vH;rug=mix(rug,.95,vH);`,
    obsidiana: `float fl=fbm(vec3(p.x*1.4,p.y*7.+fbm(p*2.)*3.,p.z*1.4));c=mix(vec3(.004,.004,.006),vec3(.028,.022,.022),smoothstep(.45,.75,fl));c=mix(c,vec3(.09,.035,.012),smoothstep(.66,.8,fbm(p*1.9+8.))*.7);rug=.035+.05*smoothstep(.6,.8,fbm(p*3.));met=0.;`,
    arenisca: `float y=p.y+(fbm(vec3(p.x*1.2,0.,p.z*1.2))-.5)*.16+p.x*.05;float cruz=step(.05,y)*step(y,.34);y=mix(y,y+p.x*.22,cruz);
      float k=floor(y*9.),hk=h31(vec3(k,2.,5.));c=hk<.3?vec3(.62,.36,.17):hk<.62?vec3(.74,.55,.3):hk<.85?vec3(.82,.68,.45):vec3(.45,.2,.11);
      c*=.92+.16*smoothstep(.4,.6,fract(y*47.+vnoise(p*3.)));c*=1.-.25*smoothstep(.12,0.,fract(y*9.));
      vec4 v=vor(p*30.);c*=.74+.52*v.w;if(v.z>.92)c=vec3(.16,.09,.05);if(v.z<.07)c=vec3(.93,.86,.72);c*=.8+.2*smoothstep(0.,.18,v.y-v.x);rug=.93;met=0.;til=vec3(v.z,v.w,fract(v.z*9.))-.5;til*=.7;`,
    cuarcita: `vec4 v=vor(p*15.);vec4 s=vor(p*33.+4.);c=mix(vec3(.55,.47,.43),vec3(.76,.73,.69),v.w);c=mix(c,vec3(.55,.27,.23),smoothstep(.4,.68,fbm(vec3(p.x*1.2,p.y*4.5+fbm(p*1.5)*1.6,p.z*1.2)))*.75);
      c*=.88+.2*s.w;c*=.9+.1*smoothstep(0.,.07,v.y-v.x);if(s.z>.95)c=vec3(.3,.26,.24);rug=mix(.08,.34,v.z);met=0.;til=vec3(v.z,v.w,fract(v.z*9.))-.5;`,
    gneis: `float y=p.y*9.5+sin(p.x*2.6+p.z*1.4)*1.5+sin(p.x*5.3-p.z*3.)*.35+(fbm(p*3.)-.5)*2.2;
      float osc=smoothstep(.42,.58,sin(y)*.5+.5+(fbm(vec3(p.x*1.6,y*.55,p.z*1.6))-.5)*1.5+(vnoise(p*14.)-.5)*.25);vec4 v=vor(vec3(p.x*13.,p.y*24.,p.z*13.));
      vec3 clara=v.z<.3?vec3(.72,.46,.38):v.z<.7?vec3(.85,.83,.79):vec3(.55,.54,.53);vec3 osca=v.z<.72?vec3(.035,.032,.032):vec3(.2,.19,.18);
      c=mix(clara,osca,osc);c*=.84+.32*v.w;c*=.85+.15*smoothstep(0.,.1,v.y-v.x);rug=mix(.45,.2,osc);met=osc*.35;til=vec3(v.z,v.w,fract(v.z*9.))-.5;`,
    anfibolita: `vec4 v=vor(vec3(p.x*7.,p.y*34.,p.z*15.)+vec3(vnoise(p*4.))*1.2);c=v.z<.62?mix(vec3(.012,.022,.018),vec3(.06,.1,.075),v.w):v.z<.84?vec3(.11,.14,.11):vec3(.55,.57,.52);
      c=mix(c,vec3(.45,.47,.4),smoothstep(.62,.7,fbm(vec3(p.x*1.3,p.y*9.,p.z*1.3)))*.5);rug=v.z<.84?.22:.5;met=v.z<.62?.25:0.;til=vec3(v.z,v.w,fract(v.z*9.))-.5;`,
    magma: `float n=fbm(p*2.4+vec3(t*.12,-t*.22,t*.07)+fbm(p*3.-t*.1));vec4 v=vor(p*2.3+vec3(0.,-t*.12,0.)+fbm(p*3.)*.7);float grieta=smoothstep(.17,.02,v.y-v.x);
      float cal=clamp(grieta+smoothstep(.56,.76,n),0.,1.);c=vec3(.025,.012,.01);rug=.6;met=0.;emi=mix(vec3(.4,.025,0.),vec3(2.7,.92,.07),cal*cal)*(.5+.7*smoothstep(.3,.7,n))*(.07+.93*cal);`
  };
  const calor = { value: 0 };
  const matRoca = tipo => {
    const vidr = tipo === 'obsidiana', cuar = tipo === 'cuarcita';
    const m = new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: 0, clearcoat: vidr ? 1 : cuar ? .2 : 0, clearcoatRoughness: .03, envMapIntensity: vidr ? 2.6 : 1.1 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { t: tiempo, uCal: calor, uF: { value: 5.2 } }); m.userData.u = s.uniforms;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hueco;varying vec3 vP;varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=position;vH=hueco;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying float vH;uniform float t,uCal,uF;\n${GLSL_RUIDO}\n${VOR}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 p=vP,c=vec3(.5),til=vec3(0.),emi=vec3(0.);float rug=.6,met=0.;{${SHADER[tipo]}}diffuseColor.rgb=pow(max(c,vec3(0.)),vec3(${vidr ? '1.' : '1.25'}));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+til*${{ basalto: '.35', granito: '.3', arenisca: '.55' }[tipo] ?? '.5'});{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float bb=(${vidr ? '0.' : 'vnoise(p*30.)*.01+vnoise(p*9.)*.009'});vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bb)*r1+dFdy(bb)*r2));}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emi+uCal*mix(vec3(.7,.05,0.),vec3(3.5,1.1,.08),smoothstep(.35,.7,fbm(vP*2.5+t*.1)))*uCal;');
    };
    m.customProgramCacheKey = () => 'roca-' + tipo; return m;
  };
  // ancla (viaja), giro (rota lentamente) y una pieza por cada tipo de muestra
  const ancla = new THREE.Group(), giro = new THREE.Group(), prensa = new THREE.Group(); ancla.add(prensa); prensa.add(giro); escena.add(ancla); ancla.scale.setScalar(1.45);
  const piezas = {}, mats = {};
  function sedimento() {
    const g = new THREE.Group(), granoG = new THREE.IcosahedronGeometry(1, 0), n = 2600, r = azar(4);
    const im = new THREE.InstancedMesh(granoG, std({ roughness: .65, flatShading: true }), n); im.castShadow = true;
    for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()), alto = 1.25 * (1 - q) ** .85, y = -.62 + (i < 1500 ? alto * (.82 + r() * .2) : alto * r()), s = .028 + r() * r() * .034; im.setMatrixAt(i, matriz(Math.cos(a) * q * 1.45, y, Math.sin(a) * q * 1.2, r() * 6, r() * 6, r() * 6, s)); im.setColorAt(i, C([0xd9b77c, 0xc59a5e, 0xeadcb4, 0x8f6b47, 0xb8744a, 0xf3ead2, 0x5d4a38][Math.floor(r() ** 1.3 * 7)])); }
    g.add(im);
    const pm = std({ roughness: .55, flatShading: false }), bola = new THREE.IcosahedronGeometry(1, 3); { const p = bola.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 1.7, p.getY(i) * 1.7, p.getZ(i) * 1.7) * .22; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } bola.computeVertexNormals(); }
    const pie = new THREE.InstancedMesh(bola, pm, 22); pie.castShadow = true;
    for (let i = 0; i < 22; i++) { const a = i * 2.4 + r(), q = .25 + r() * .8, s = .07 + r() * r() * .16; pie.setMatrixAt(i, matriz(Math.cos(a) * q * 1.4, -.62 + 1.25 * Math.max(0, 1 - q) ** .85 + s * .25, Math.sin(a) * q * 1.15, r() * 3, r() * 6, r() * 3, s * 1.25, s * .7, s)); pie.setColorAt(i, C([0x9a9288, 0xb98a70, 0x62605f, 0xd8cdb8, 0x7a5c48][i % 5])); }
    g.add(pie); return g;
  }
  const pieza = n => { if (piezas[n]) return piezas[n]; let o; if (n === 'sedimento') o = sedimento(); else { o = new THREE.Mesh(GEO[n](), mats[n] = matRoca(n)); o.castShadow = o.receiveShadow = true; } o.visible = false; giro.add(o); return piezas[n] = o; };
  const zona = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), new THREE.MeshBasicMaterial({ visible: false })); ancla.add(zona);
  const lampara = new THREE.PointLight(0xfff0dc, 9, 6.5, 1.5); escena.add(lampara);
  // placa con el nombre
  const placaT = lienzo(640, 200, () => { }), placa = new THREE.Sprite(new THREE.SpriteMaterial({ map: placaT, transparent: true, depthWrite: false, depthTest: false })); placa.scale.set(2.05, .64, 1); placa.position.y = -1.5; placa.renderOrder = 7; ancla.add(placa);
  const pintarPlaca = () => {
    const { g } = placaT.userData; g.clearRect(0, 0, 640, 200); g.fillStyle = 'rgba(14,12,10,.8)'; g.beginPath(); g.roundRect(6, 8, 628, 184, 46); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e4'; g.font = '800 82px Figtree,sans-serif'; g.fillText(NOMBRE[E.nombre], 320, 74);
    g.font = '600 40px Figtree,sans-serif'; g.fillStyle = '#ffd39a'; g.fillText(E.nombre === 'magma' ? 'fundido: aún sin cristales' : E.nombre === 'obsidiana' ? 'vidrio: sin cristales' : `${E.tipo === 'sedimento' || E.nombre === 'arenisca' ? 'granos' : 'cristales'} ≈ ${fmt(E.cristal, 1)} mm`, 320, 148); placaT.needsUpdate = true;
  };
  // flechas de presión y partículas de cada proceso
  const flechas = [-1, 1].map(s => { const f = flecha(0xff7a30, .085); escena.add(f); f.visible = false; return { f, s }; });
  const NP = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pv = Array.from({ length: NP }, () => V()); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.PointsMaterial({ size: .16, map: texturaPunto(), transparent: true, depthWrite: false, opacity: 0 }), chispas = new THREE.Points(pg, pm); chispas.frustumCulled = false; chispas.renderOrder = 6; escena.add(chispas);
  let vidaP = 0, gravP = 0;
  function estallido(proc) {
    const [col, adit, tam, g] = { fundir: [0xff8a20, 1, .2, -.4], enfriar: [0xe8eef2, 0, .5, -1.1], erosionar: [0xc9a574, 0, .17, 2.6], compactar: [0x9fdcff, 0, .13, -1.3], presion: [0xffb060, 1, .16, .2] }[proc];
    pm.color.set(col); pm.blending = adit ? THREE.AdditiveBlending : THREE.NormalBlending; pm.size = tam; pm.needsUpdate = true; gravP = g; vidaP = 1.6;
    for (let i = 0; i < NP; i++) { const d = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); pp.set([ancla.position.x + d.x * 1.2, ancla.position.y + d.y * 1, ancla.position.z + d.z * 1.2], i * 3); pv[i].copy(d).multiplyScalar(.4 + Math.random() * 1.6); }
    pg.attributes.position.needsUpdate = true;
  }

  // ═══════════ Estado ═══════════
  const E = inicial(), val = { lento: .8 };
  let mostrada = 'magma', viaje = null, vista = 'inicio', avisoTiempo = false, ahora = 0, tPrensa = 9, colada = 0;
  const sitioDe = () => SITIO[E.tipo === 'metamorfica' ? 'metamorfica' : E.nombre];
  const cam = (pos, mira, fov = 40) => ({ pos, mira, fov, ampMax: 1.5 });
  const camaras = {
    inicio: { pos: [.4, 6.6, 23.5], mira: [-.1, -1.5, -.6], fov: 39, ampMax: 2.3 },
    magma: cam([-4.4, -1.6, 14], [-5.6, -3.6, 1]), volcan: cam([-3, 3.8, 14.5], [-5.4, 2, .5]), rio: cam([1, 5.2, 12], [-.8, .7, .3]), mar: cam([7.6, 2, 13], [5, -1.4, .8]), profundo: cam([6, -2.4, 13], [3.6, -4.6, 1]),
    muestra: cam([0, 0, 9], [0, 0, 0], 36)
  };
  const enfocar = p => { camaras.muestra.pos = [p[0] + .6, p[1] + 1, p[2] + 7.6]; camaras.muestra.mira = [p[0], p[1] - .3, p[2]]; };
  // en la toma general la muestra se adelanta hacia la cámara para verse grande sobre su lugar
  const CI = V(...camaras.inicio.pos); let general = 1;
  const colocar = (L, out) => out.copy(L).sub(CI).multiplyScalar(mez(1, .7, general)).add(CI);
  const base = V(), meta = V();
  const mostrar = n => { pieza(mostrada).visible = false; mostrada = n; pieza(n).visible = true; pintarPlaca(); };
  base.set(...sitioDe()[0]); colocar(base, ancla.position); enfocar(sitioDe()[0]); mostrar('magma');
  function procesar(proc) {
    const antes = E.nombre, r = aplicar(E, proc, val.lento);
    if (!r.ok) { audio.efecto('error'); avisar(r.motivo, 5); return; }
    const [destino, camD] = sitioDe();
    // si había un viaje a medias se completa de una vez
    if (viaje && !viaje.hecho) mostrar(viaje.nombre);
    viaje = { t: 0, de: base.clone(), a: V(...destino), proc, nombre: E.nombre, hecho: false };
    // en pantallas verticales el paisaje no cabe entero: la cámara sigue a la muestra
    enfocar(destino); if (vista !== 'inicio' || esc.w < esc.h) esc.ir(camaras[vista === 'muestra' ? 'muestra' : camD]);
    audio.efecto({ fundir: 'chispa', enfriar: 'burbuja', erosionar: 'gota', compactar: 'compuerta', presion: 'temblor' }[proc], .5);
    const texto = { fundir: 'La roca se hunde y se calienta hasta fundirse (unos 700 a 1200 °C).', enfriar: { granito: 'Se enfrió muy despacio bajo tierra: los cristales tuvieron tiempo de crecer. Es granito.', basalto: 'La lava se enfrió en la superficie: cristales diminutos. Es basalto.', obsidiana: 'Se enfrió tan rápido que no formó cristales: vidrio volcánico, obsidiana.' }[E.nombre], erosionar: 'Lluvia, ríos y viento la rompen en granos y los arrastran.', compactar: 'Capa sobre capa, el peso aprieta los granos y los minerales del agua los pegan: arenisca.', presion: E.nombre === antes ? 'Más presión y calor: sigue siendo la misma roca metamórfica, sin llegar a fundirse.' : `Presión y calor sin fundirse: los minerales se reacomodan. ${NOMBRE[antes]} se vuelve ${NOMBRE[E.nombre].toLowerCase()}.` }[proc];
    avisar(texto + (avisoTiempo ? '' : ' En la naturaleza cada paso tarda de miles a millones de años.'), avisoTiempo ? 6 : 9); avisoTiempo = true;
  }

  const punto = (id, n, p, camN) => ({ id, n, p, cam: camN });
  return {
    ambiente: 'volcan', valores: val, camaras,
    puntos: [punto('magma', 'Magma', [XV + 1.2, -5.1, .15], 'magma'), punto('ignea', 'Roca ígnea', [XV + 2.5, H(XV + 2.5, 0) - .2, .15], 'volcan'), punto('sedimento', 'Sedimentos', [1.4, H(1.4, zRio(1.4)) + .2, zRio(1.4)], 'rio'), punto('sedimentaria', 'Rocas sedimentarias', [8.8, -2.9, .15], 'mar'), punto('metamorfica', 'Rocas metamórficas', [1.6, -5.4, .15], 'profundo')],
    controles: [{ id: 'lento', t: 'r', n: 'Enfriamiento: rápido ↔ lento', min: 0, max: 1, paso: .01, pct: 1 }, { id: 'enfriar', t: 'b', n: 'Enfriar', pri: 1 }, { id: 'erosionar', t: 'b', n: 'Erosionar' }, { id: 'compactar', t: 'b', n: 'Compactar' }, { id: 'presion', t: 'b', n: 'Presión y calor' }, { id: 'fundir', t: 'b', n: 'Fundir' }],
    poner(k, v) {
      if (k === 'lento') { val.lento = lim(+v, 0, 1); return; }
      procesar(k); return true;
    },
    estado: () => ({ ...val, tipo: E.tipo, nombre: E.nombre, cristal: E.cristal, visitados: E.vistos.length, vueltas: E.vueltas }),
    lecturas: () => [['Muestra', `${NOMBRE[E.nombre]} (${TIPO[E.tipo]})`], ['Cómo es', DESC[E.nombre]], ['Dónde está', E.tipo === 'metamorfica' ? LUGAR.metamorfica : LUGAR[E.nombre]], [E.tipo === 'sedimento' || E.tipo === 'sedimentaria' ? 'Tamaño de grano' : 'Tamaño de cristal', E.cristal ? `≈ ${fmt(E.cristal, 1)} mm` : E.nombre === 'obsidiana' ? 'no tiene: es vidrio' : 'ninguno: está fundido'], ['Si enfrías ahora', `${val.lento < .25 ? 'muy rápido' : val.lento < .66 ? 'rápido, en superficie' : 'lento, en profundidad'} → ${NOMBRE[ignea(val.lento)].toLowerCase()}`], ['Recorrido', `${E.vistos.length} de 5 tipos · ${E.vueltas} ${E.vueltas === 1 ? 'vuelta' : 'vueltas'} a magma`]],
    grafica: {
      titulo: 'Tamaño de cristal según el enfriamiento', leyenda: [['Cristales (mm)', '#ffb060'], ['Tu elección', '#ffffff']],
      dibujar(g, w, h) {
        const X = l => 8 + l * (w - 16), Y = mm => h - 16 - mm / 10.5 * (h - 24), f = l => l < .25 ? 0 : l < .66 ? .1 + (l - .25) / .41 * .8 : 2 + (l - .66) / .34 * 8;
        g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X(.25), 4, X(.66) - X(.25), h - 20);
        g.strokeStyle = '#ffb060'; g.lineWidth = 2.4; for (const [a, b] of [[0, .2499], [.25, .6599], [.66, 1]]) { g.beginPath(); g.moveTo(X(a), Y(f(a))); g.lineTo(X(b), Y(f(b))); g.stroke(); }
        g.fillStyle = 'rgba(220,230,255,.8)'; g.font = '10px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('obsidiana', X(.125), h - 4); g.fillText('basalto', X(.455), h - 4); g.fillText('granito', X(.83), h - 4); g.textAlign = 'left'; g.fillText('10 mm', 8, Y(10) + 3);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(X(val.lento), Y(f(val.lento)), 4, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(val.lento), 4); g.lineTo(X(val.lento), h - 16); g.stroke();
      }
    },
    alIr(k) { vista = k; if (k === 'muestra') return; },
    foco: () => vista === 'inicio' || vista === 'muestra' ? esc.camara.position.distanceTo(ancla.position) : esc.orb.d,
    sobre: ray => !!ray.intersectObject(zona).length,
    tocar(ray) {
      if (ray.intersectObject(zona).length) { audio.efecto('toque'); enfocar(base.toArray()); esc.ir(camaras.muestra); return; }
      const h = ray.intersectObjects([frente, suelo])[0]; if (!h) return;
      const { x, y } = h.point, id = h.object === suelo ? (x < -4 ? 'ignea' : x < 2.8 ? 'sedimento' : 'sedimentaria') : Math.hypot((x - XV) / 3.3, (y + 4.9) / 1.65) < 1.05 ? 'magma' : x < -2.5 && y > -3 ? 'ignea' : y < -3.3 ? 'metamorfica' : x > .5 ? 'sedimentaria' : 'sedimento';
      audio.efecto('toque'); return id;
    },
    tick(dt, t) {
      ahora = t; tiempo.value = t; mot.userData.u.t.value = t;
      // ——— viaje y transformación ———
      let flot = 1;
      if (viaje) {
        viaje.t += dt; const u = suave(0, 1.5, viaje.t); base.lerpVectors(viaje.de, viaje.a, u); meta.set(0, Math.sin(u * Math.PI) * 1.1, 0); flot = u;
        if (!viaje.hecho && viaje.t >= 1.55) {
          viaje.hecho = true; const anterior = mostrada; mostrar(viaje.nombre); estallido(viaje.proc); tPrensa = 0;
          calor.value = viaje.proc === 'enfriar' ? 1 : viaje.proc === 'presion' ? .45 : 0;
          if (viaje.proc === 'enfriar' && viaje.nombre !== 'granito') colada = 1;
          if (anterior !== mostrada) audio.efecto(viaje.proc === 'enfriar' ? 'gota' : 'enlace');
        }
        // antes de cambiar: se va calentando, deshaciendo o apretando
        if (!viaje.hecho) { if (viaje.proc === 'fundir') calor.value = suave(.3, 1.5, viaje.t); if (viaje.proc === 'erosionar') giro.scale.setScalar(1 - .2 * suave(.9, 1.55, viaje.t)); if (viaje.proc === 'compactar') giro.scale.set(1, 1 - .35 * suave(1, 1.55, viaje.t), 1); }
        if (viaje.t > 3.4) viaje = null;
      }
      if (viaje?.hecho || !viaje) calor.value = Math.max(0, calor.value - dt * (mostrada === 'magma' ? 4 : .55));
      tPrensa += dt;
      if (viaje?.hecho || !viaje) { const k = suave(0, .5, tPrensa); giro.scale.setScalar(mez(.72, 1, k) + Math.sin(k * Math.PI) * .1); }
      // presión: dos flechas que aprietan
      const ap = viaje?.proc === 'presion' ? suave(.7, 1.4, viaje.t) * (1 - suave(2.3, 3, viaje.t)) : 0;
      prensa.scale.set(1 - ap * .06, 1 - ap * .26, 1 - ap * .06);
      for (const { f, s } of flechas) { if (ap > .02) { const y = ancla.position.y + s * (2.45 - ap * .55); f.poner(V(ancla.position.x, y, ancla.position.z), V(0, -s * .8, 0)); } else f.visible = false; }
      if (!viaje || viaje.hecho) { base.set(...sitioDe()[0]); meta.set(0, 0, 0); }
      general = mez(general, vista === 'inicio' ? 1 : 0, 1 - Math.exp(-dt * 2.5)); colocar(base, ancla.position).add(meta); ancla.position.y += Math.sin(t * 1.1) * .08 * flot;
      giro.rotation.y = Math.sin(t * .28) * .75 + .35; giro.rotation.x = .16 + Math.sin(t * .4) * .06;
      if (mostrada === 'magma') { const s = 1 + Math.sin(t * 2.1) * .025; piezas.magma.scale.set(s, 2 - s, s); }
      lampara.position.set(ancla.position.x - 1.6, ancla.position.y + 1.8, ancla.position.z + 2.4); lampara.color.set(mostrada === 'magma' ? 0xffa050 : 0xfff0dc); lampara.intensity = mostrada === 'magma' ? 3 : mostrada === 'obsidiana' ? 18 : mostrada === 'cuarcita' ? 4 : 7;
      if (vidaP > 0) { vidaP -= dt; for (let i = 0; i < NP; i++) { pv[i].y -= gravP * dt; pv[i].multiplyScalar(1 - dt * .9); pp[i * 3] += pv[i].x * dt; pp[i * 3 + 1] += pv[i].y * dt; pp[i * 3 + 2] += pv[i].z * dt; } pg.attributes.position.needsUpdate = true; pm.opacity = lim(vidaP, 0, .9); }
      chispas.visible = vidaP > 0;
      colada = Math.max(0, colada - dt * .12); ucolada.value = colada;
      for (const q of humo) { q.u = (q.u + dt * .055) % 1; const u = q.u; q.s.position.set(XV + u * u * 3.2 + Math.sin(q.a + u * 7) * .25 * u, H(XV, 0) + .5 + u * 3.3, -.15 - u * .9 + Math.cos(q.a) * .3 * u); q.s.scale.setScalar(.45 + u * 2.1); q.s.material.opacity = Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u) * (.4 + colada * .3); }
    }
  };
}
