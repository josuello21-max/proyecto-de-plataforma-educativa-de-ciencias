// Cubeta de ondas: la ecuación de onda se resuelve en la GPU y el agua enseña interferencia y difracción.
import { detallar, matriz, lim, mez, fmt, lienzo, tubo, GLSL_RUIDO } from '../motor/util.js'; import { polvo } from '../motor/cielo.js'; import { laboratorio, vidrio } from '../motor/laboratorio.js';

// Medidas en cm; en la escena 1 unidad = 10 cm.
const NX = 512, NZ = 384, AN = 72, LA = 54, DX = AN / NX, VEL = 24, CFL = .45, DT = CFL * DX / VEL, ESPONJA = 40;
const AGUA = .66, FONDO = .14, XP = 14, XB = -12, XL = -28, XF = -14, XPARED = 12, RENDIJA = 2.2;

const GEOMETRIA = /* glsl */`
uniform float uModo,uSep;
// Celdas sólidas (coordenadas en cm): barrera con dos rendijas o pared reflectora.
bool solido(vec2 p){
 if(uModo>1.5&&uModo<2.5) return abs(p.x-(${XB}.))<.45 && abs(abs(p.y)-uSep*.5)>${(RENDIJA / 2).toFixed(2)};
 if(uModo>2.5) return abs(p.x-${XPARED}.)<.45 && abs(p.y)<19.;
 return false;}`;

const FS_PASO = /* glsl */`
precision highp float;varying vec2 vUv;uniform sampler2D tE;uniform float uFase,uAmp,uAlfa;uniform vec3 uGota;
${GEOMETRIA}
void main(){
 ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(${NX - 1},${NZ - 1});vec2 p=(gl_FragCoord.xy/vec2(${NX}.,${NZ}.)-.5)*vec2(${AN}.,${LA}.);
 vec4 e=texelFetch(tE,i,0);if(solido(p)){gl_FragColor=vec4(0.);return;}
 float lap=-4.*e.r;ivec2 d[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
 for(int k=0;k<4;k++){vec2 q=p+vec2(d[k])*${DX.toFixed(6)};lap+=solido(q)?e.r:texelFetch(tE,clamp(i+d[k],ivec2(0),m),0).r;}
 // Esponja en los bordes para que las ondas no reboten en las paredes de la cubeta.
 float borde=min(min(gl_FragCoord.x,${NX}.-gl_FragCoord.x),min(gl_FragCoord.y,${NZ}.-gl_FragCoord.y)),s=pow(max(1.-borde/${ESPONJA}.,0.),2.)*.14+.00018;
 float u=(2.*e.r-(1.-s)*e.g+${(CFL * CFL).toFixed(6)}*lap)/(1.+s);
 float f=uAmp*sin(uFase);
 if(uAmp>0.){
  if(uModo<.5){if(length(p)<1.)u=f;}
  else if(uModo<1.5){if(length(p-vec2(${XF}.,uSep*.5))<1.||length(p-vec2(${XF}.,-uSep*.5))<1.)u=f;}
  else if(uModo<2.5){if(abs(p.x-(${XL}.))<.2&&abs(p.y)<22.)u=f*.75;}
  else{if(length(p-vec2(-8.,7.))<1.)u=f;}
 }
 if(uGota.z!=0.){float r=length(p-uGota.xy);u+=uGota.z*exp(-r*r/.9);}
 gl_FragColor=vec4(u,e.r,mix(e.b,u*u,uAlfa),1.);}`;

const BILINEAL = /* glsl */`
uniform sampler2D tE;
vec3 campo(vec2 uv){vec2 q=clamp(uv,0.,1.)*vec2(${NX}.,${NZ}.)-.5;ivec2 i=ivec2(floor(q)),m=ivec2(${NX - 1},${NZ - 1});vec2 f=fract(q);
 vec3 a=texelFetch(tE,clamp(i,ivec2(0),m),0).rgb,b=texelFetch(tE,clamp(i+ivec2(1,0),ivec2(0),m),0).rgb,c=texelFetch(tE,clamp(i+ivec2(0,1),ivec2(0),m),0).rgb,d=texelFetch(tE,clamp(i+ivec2(1,1),ivec2(0),m),0).rgb;
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
// uv de la simulación: v crece hacia +z de la escena.
vec2 uvDe(vec2 w){return w/vec2(${(AN / 10).toFixed(2)},${(LA / 10).toFixed(2)})+.5;}`;

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .25; esc.bloom.strength = .3; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uTinte.value.set(1, 1, 1);
  const val = { modo: 'dos', f: 4, amp: .8, sep: 12, sonido: false };
  const r = esc.r, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MODOS = { libre: 0, dos: 1, rendijas: 2, pared: 3 };

  // ——— Simulación ———
  const opciones = { type: r.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false };
  let A = new THREE.WebGLRenderTarget(NX, NZ, opciones), B = A.clone();
  const paso = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tE: { value: null }, uFase: { value: 0 }, uAmp: { value: 0 }, uAlfa: { value: DT / 1.2 }, uGota: { value: V() }, uModo: { value: 1 }, uSep: { value: val.sep } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS_PASO });
  const sEsc = new THREE.Scene(), sCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paso); quad.frustumCulled = false; sEsc.add(quad);
  const limpiar = () => { for (const t of [A, B]) { r.setRenderTarget(t); r.clear(); } r.setRenderTarget(null); };
  limpiar();
  let fase = 0, resto = 0, gotas = [], toques = 0, ciclo = 0, leido = 0;

  // ——— Agua ———
  const comun = { tE: { value: A.texture } }, agu = { ...comun, uModo: paso.uniforms.uModo, uSep: paso.uniforms.uSep, uT: { value: 0 } };
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(AN / 10, LA / 10, 320, 240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: agu,
    vertexShader: `${BILINEAL} varying vec3 vW;void main(){vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);w.y+=clamp(campo(uvDe(w.xz)).r,-1.5,1.5)*.055;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${BILINEAL} varying vec3 vW;uniform float uT;${GEOMETRIA}${GLSL_RUIDO}
    void main(){
     vec2 uv=uvDe(vW.xz),e=vec2(1./${NX}.,1./${NZ}.)*1.5;float u=campo(uv).r;
     float gx=campo(uv+vec2(e.x,0.)).r-campo(uv-vec2(e.x,0.)).r,gz=campo(uv+vec2(0.,e.y)).r-campo(uv-vec2(0.,e.y)).r;
     vec3 n=normalize(vec3(-gx*1.2,1.,-gz*1.2)),v=normalize(vW-cameraPosition),rf=refract(v,n,.75);
     float h=${(AGUA - FONDO).toFixed(2)};vec2 pf=vW.xz+rf.xz*h/max(-rf.y,.25);vec2 uf=uvDe(pf);
     // Cáusticas: la superficie curva concentra o dispersa la luz sobre el fondo.
     vec2 k=e*2.2;float lap=campo(uf+vec2(k.x,0.)).r+campo(uf-vec2(k.x,0.)).r+campo(uf+vec2(0.,k.y)).r+campo(uf-vec2(0.,k.y)).r-4.*campo(uf).r;
     float luz=clamp(1./max(1.+lap*2.6,.28),.35,3.2);
     vec2 g=abs(fract(pf*2.-.5)-.5)/max(fwidth(pf*2.),vec2(.001));float lin=1.-min(min(g.x,g.y),1.);
     vec3 piso=mix(vec3(.018,.1,.17),vec3(.035,.15,.23),vnoise(vec3(pf*26.,1.)));piso=mix(piso,vec3(.3,.55,.6),lin*.45);
     piso*=.45+.55*luz;piso+=vec3(.5,.85,.9)*pow(max(luz-1.05,0.),1.5)*.4;
     float b=min(min(uf.x,1.-uf.x)*${NX}.,min(uf.y,1.-uf.y)*${NZ}.);float esp=1.-smoothstep(${ESPONJA * .5}.,${ESPONJA}.,b);
     piso=mix(piso,vec3(.04,.05,.055)*(.5+vnoise(vec3(pf*38.,3.))),esp*.85);
     // Color por altura: crestas claras, valles oscuros.
     float c=clamp(u*2.6/(.45+abs(u)*1.4),-1.,1.);piso=mix(piso,vec3(.35,.9,1.05),max(c,0.)*.55);piso=mix(piso,vec3(.004,.02,.075),max(-c,0.)*.72);
     vec3 re=reflect(v,n);float fr=.02+.4*pow(1.-max(dot(-v,n),0.),4.);
     vec3 cielo=mix(vec3(.08,.07,.06),vec3(.45,.55,.62),smoothstep(-.1,.8,re.y));float vent=smoothstep(.988,.999,dot(re,normalize(vec3(-.62,.68,-.38))));
     vec3 col=mix(piso,cielo,fr)+vec3(1.,.93,.78)*(vent*1.2+pow(max(dot(re,normalize(vec3(-.3,.62,-.72))),0.),220.)*1.1);
     // Línea donde la pantalla mide la intensidad.
     float x=vW.x*10.;col=mix(col,vec3(1.2,.75,.15),(1.-smoothstep(.08,.22,abs(x-${XP}.)))*step(.5,fract(vW.z*4.))*.7);
     gl_FragColor=vec4(col,1.);}` }));
  agua.position.y = AGUA; agua.frustumCulled = false; escena.add(agua);

  // ——— Cubeta ———
  const alu = new THREE.MeshStandardMaterial({ color: 0xc8cdd2, metalness: 1, roughness: .32 }), oscuro = new THREE.MeshPhysicalMaterial({ color: 0x1c2025, roughness: .35, clearcoat: .7 }), goma = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: .8 });
  const caja = (w, h, d, m, x, y, z, p = escena) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const W = AN / 10, L = LA / 10, vid = vidrio(0xd5f4f8, .08);
  caja(W + .24, .1, L + .24, oscuro, 0, .07, 0);
  for (const s of [-1, 1]) { const a = caja(W + .16, .88, .06, vid, 0, .55, s * (L / 2 + .04)), b = caja(.06, .88, L + .04, vid, s * (W / 2 + .04), .55, 0); a.castShadow = b.castShadow = false; caja(W + .24, .06, .1, alu, 0, 1.0, s * (L / 2 + .05)); caja(.1, .06, L + .18, alu, s * (W / 2 + .05), 1.0, 0); caja(W + .24, .07, .1, alu, 0, .13, s * (L / 2 + .06)); for (const t of [-1, 1]) caja(.13, .94, .13, alu, s * (W / 2 + .055), .55, t * (L / 2 + .055)); }
  // Regla en centímetros al frente
  const regla = new THREE.Mesh(new THREE.BoxGeometry(W, .03, .34), [alu, alu, new THREE.MeshStandardMaterial({ roughness: .5, map: lienzo(2048, 96, (g, w, h) => { g.fillStyle = '#e8d9a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1a14'; g.font = '700 30px Figtree,sans-serif'; g.textAlign = 'center'; for (let c = 0; c <= AN; c++) { const x = c / AN * (w - 8) + 4; g.fillRect(x - 1, 0, 2, c % 10 ? c % 5 ? 18 : 28 : 40); if (c % 10 === 0 && c > 0 && c < AN) g.fillText(c + (c === 10 ? ' cm' : ''), x, 74); } }) }), alu, alu, alu]); regla.position.set(0, .016, L / 2 + .42); regla.receiveShadow = true; escena.add(regla);

  // ——— Fuentes y barreras ———
  const fuentes = new THREE.Group(), barras = new THREE.Group(); escena.add(fuentes, barras);
  const bola = new THREE.MeshPhysicalMaterial({ color: 0xe8432e, roughness: .2, clearcoat: 1, emissive: 0x551006 });
  const punta = () => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 16), bola); s.castShadow = true; const v = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .8, 10).translate(0, .45, 0), alu); v.castShadow = true; g.add(s, v); return g; };
  const puente = caja(.16, .09, L + .7, oscuro, XF / 10, 1.52, 0); for (const s of [-1, 1]) { caja(.12, 1.5, .12, alu, 0, -.75, s * (L / 2 + .3), puente); caja(.34, .06, .34, goma, 0, -1.49, s * (L / 2 + .3), puente); }
  const p1 = punta(), p2 = punta(), regleta = new THREE.Group(); fuentes.add(p1, p2, regleta);
  caja(.11, .11, 4.4, bola, 0, 0, 0, regleta); for (const z of [-1.4, 1.4]) caja(.05, .8, .05, alu, 0, .42, z, regleta);
  const motor = caja(.34, .24, .55, oscuro, XF / 10, 1.68, 0);
  const posFuentes = () => ({ libre: [[0, 0]], dos: [[XF, val.sep / 2], [XF, -val.sep / 2]], rendijas: [[XL, 0]], pared: [[-8, 7]] })[val.modo];
  function armar() {
    paso.uniforms.uModo.value = MODOS[val.modo]; paso.uniforms.uSep.value = val.sep;
    barras.traverse(o => o.geometry?.dispose()); barras.clear();
    const tramo = (x, z0, z1) => { const l = (z1 - z0) / 10; if (l <= 0) return; const b = caja(.09, .66, l, alu, x / 10, .52, (z0 + z1) / 20, barras); b.userData.id = 'rendijas'; caja(.14, .05, l, oscuro, x / 10, .87, (z0 + z1) / 20, barras); };
    if (val.modo === 'rendijas') { const a = val.sep / 2 - RENDIJA / 2, b = val.sep / 2 + RENDIJA / 2; tramo(XB, -LA / 2, -b); tramo(XB, -a, a); tramo(XB, b, LA / 2); }
    if (val.modo === 'pared') tramo(XPARED, -19, 19);
    const P = posFuentes(), x = P[0][0] / 10; puente.position.x = motor.position.x = x;
    p1.visible = val.modo !== 'rendijas'; p2.visible = val.modo === 'dos'; regleta.visible = val.modo === 'rendijas';
    p1.position.set(x, AGUA, P[0][1] / 10); if (P[1]) p2.position.set(x, AGUA, P[1][1] / 10); regleta.position.set(x, AGUA, 0);
  }

  // ——— Pantalla de intensidad ———
  const perfil = new Float32Array(NZ), crudo = new Float32Array(NZ * 4), texI = new THREE.DataTexture(new Uint8Array(NZ * 4), NZ, 1); texI.magFilter = texI.minFilter = THREE.LinearFilter; texI.needsUpdate = true;
  const marcas = new Float32Array(16).fill(9);
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(1.25, L).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { tI: { value: texI }, uM: { value: marcas } },
    vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec2 v;varying vec3 w;uniform sampler2D tI;uniform float uM[16];
     void main(){float t=w.z/${(LA / 10).toFixed(2)}+.5,i=texture2D(tI,vec2(t,.5)).r,x=v.x;
     vec3 c=vec3(.012,.02,.035);c+=vec3(.05,.09,.13)*(1.-smoothstep(.0,.012,abs(fract(x*4.)-.5)-.488));
     float barra=smoothstep(.012,-.012,x-(.04+i*.9));c=mix(c,mix(vec3(.02,.2,.55),vec3(1.5,1.05,.2),x),barra*.9);
     c+=vec3(2.6,2.1,.8)*smoothstep(.025,.004,abs(x-(.04+i*.9)));c+=vec3(1.,.8,.3)*i*i*(1.-x)*.25;
     for(int k=0;k<16;k++)c=mix(c,vec3(.5,2.4,1.6),(1.-smoothstep(.008,.02,abs(w.z-uM[k])))*step(.84,x));
     gl_FragColor=vec4(c,1.);}` }));
  pan.position.set(W / 2 + .9, .96, 0); escena.add(pan); caja(1.37, .08, L + .12, alu, W / 2 + .9, .91, 0); for (const z of [-2.2, 2.2]) caja(.12, .88, .12, alu, W / 2 + .9, .44, z);
  const cartel = (txt, w, h, fondo, tinta, tam) => { const t = lienzo(512, Math.round(512 * h / w), (g, a, b) => { if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, a, b); } g.fillStyle = tinta; g.font = `700 ${tam}px Figtree,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, a / 2, b / 2, a - 20); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); };
  const rot = cartel('INTENSIDAD MEDIA', 1.3, .22, '#0b1220', '#ffd873', 46); rot.rotation.x = -Math.PI / 2; rot.position.set(W / 2 + .9, .97, L / 2 + .18); escena.add(rot);

  // ——— Generador de funciones ———
  const gen = new THREE.Group(); gen.position.set(-4.95, 0, -.9); gen.rotation.y = .5; escena.add(gen);
  caja(1.7, .8, 1, new THREE.MeshPhysicalMaterial({ color: 0xd8d4c8, roughness: .4, clearcoat: .5 }), 0, .42, 0, gen);
  const lcd = lienzo(384, 160, () => { }), disp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .44), new THREE.MeshBasicMaterial({ map: lcd })); disp.position.set(-.22, .52, .505); gen.add(disp);
  for (const [x, y, rr] of [[.55, .6, .14], [.55, .28, .09]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.08, .12, 32), oscuro); k.rotation.x = Math.PI / 2; k.position.set(x, y, .54); k.castShadow = true; gen.add(k); caja(.02, rr * .8, .02, alu, x, y + rr * .45, .61, gen); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.2, 3, .6) })); led.position.set(-.6, .18, .51); gen.add(led);
  const cable = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: .5 })); escena.add(cable);
  const tender = () => { cable.geometry.dispose(); const x = puente.position.x; cable.geometry = tubo([[-4.6, .5, -1.5], [-4.3, .05, -2.6], [-3.9, .06, -3.4], [x - .2, .5, -3.3], [x, 1.6, -L / 2 - .2], [x, 1.66, -.3]], .03, 90, 8); cable.castShadow = true; };
  const pintarLCD = () => { const g = lcd.userData.g; g.fillStyle = '#0a1f1a'; g.fillRect(0, 0, 384, 160); g.fillStyle = '#6dffbf'; g.font = '700 58px ui-monospace,monospace'; g.textAlign = 'left'; g.fillText(`f ${fmt(val.f, 1)} Hz`, 22, 66); g.font = '600 44px ui-monospace,monospace'; g.fillText(`λ ${fmt(VEL / val.f, 1)} cm`, 22, 130); lcd.needsUpdate = true; };

  const mot = polvo(180, [14, 6, 8], 0xffe6b8, .024, .45); escena.add(mot);

  const maximos = () => (val.modo === 'dos' || val.modo === 'rendijas') ? 2 * Math.floor(val.sep / (VEL / val.f) - 1e-9) + 1 : 0;
  // Posiciones teóricas en la pantalla: diferencia de caminos = m·λ (hipérbolas exactas).
  function teoria() {
    const lista = []; if (!maximos()) return lista; const lam = VEL / val.f, d = val.sep, D = XP - (val.modo === 'dos' ? XF : XB);
    for (let m = -7; m <= 7; m++) { const a = m * lam / 2, c = d / 2; if (Math.abs(a) >= c) continue; const z = a * Math.sqrt(1 + D * D / (c * c - a * a)); if (Math.abs(z) < LA / 2 - 7) lista.push(z); }
    return lista;
  }
  const marcar = () => { marcas.fill(9); teoria().slice(0, 16).forEach((z, i) => marcas[i] = z / 10); };
  const redibujar = () => { armar(); tender(); marcar(); pintarLCD(); };
  redibujar();

  function correr(dt) {
    resto = Math.min(resto + dt, 30 * DT); const u = paso.uniforms; u.uAmp.value = val.amp;
    while (resto >= DT) {
      resto -= DT; fase = (fase + 2 * Math.PI * val.f * DT) % (2 * Math.PI); u.uFase.value = fase; u.tE.value = A.texture;
      const g = gotas.shift(); u.uGota.value.set(g?.[0] ?? 0, g?.[1] ?? 0, g?.[2] ?? 0);
      r.setRenderTarget(B); r.render(sEsc, sCam); [A, B] = [B, A];
    }
    r.setRenderTarget(null); comun.tE.value = A.texture;
  }
  function medirPantalla() {
    const i = Math.round((XP / AN + .5) * NX); r.readRenderTargetPixels(A, i, 0, 1, NZ, crudo);
    let max = 1e-4; for (let k = 0; k < NZ; k++) { perfil[k] = crudo[k * 4 + 2]; if (k > ESPONJA && k < NZ - ESPONJA) max = Math.max(max, perfil[k]); }
    const d = texI.image.data; for (let k = 0; k < NZ; k++) { perfil[k] = lim(perfil[k] / max, 0, 1) * lim(max * 400, 0, 1); d[k * 4] = perfil[k] * 255; } texI.needsUpdate = true;
  }
  const plano = new THREE.Plane(V(0, 1, 0), -AGUA), hit = V(); let ult = null;
  const enAgua = ray => ray.ray.intersectPlane(plano, hit) && Math.abs(hit.x) < W / 2 - .1 && Math.abs(hit.z) < L / 2 - .1;
  const objetos = () => [p1.children[0], ...(regleta.visible ? [regleta.children[0]] : []), ...barras.children, pan].filter(o => o.visible !== false && o.parent?.visible !== false);
  const soltarGota = (amp = .9) => { gotas.push([hit.x * 10, hit.z * 10, amp]); ult = hit.clone(); };
  const salpica = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xc9ecff, roughness: .05, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2.4 }), 8); salpica.frustumCulled = false; escena.add(salpica); const caen = Array.from({ length: 8 }, () => null); let nc = 0;
  for (let i = 0; i < 8; i++) salpica.setMatrixAt(i, matriz(0, -9, 0));

  return {
    ambiente: 'agua', valores: val,
    camaras: { inicio: { pos: [.3, 7.1, 8.4], mira: [.25, .1, .45], fov: 41, ampMax: 1.8 }, cenital: { pos: [.4, 11.6, .06], mira: [.4, .2, 0], fov: 37, ampMax: 1.8 }, ras: { pos: [-1.7, 2.85, 4.9], mira: [.1, .5, -.4], fov: 42 }, fuente: { pos: [-3.2, 3.2, 3.6], mira: [-1.3, .7, 0], fov: 40 }, pantalla: { pos: [3, 5.4, 4.4], mira: [3.1, .7, 0], fov: 40 } },
    get puntos() { const P = posFuentes()[0]; return [{ id: 'fuente', n: val.modo === 'rendijas' ? 'Regleta vibradora' : 'Fuente', p: [P[0] / 10, 1.95, P[1] / 10], cam: 'fuente' }, ...(val.modo === 'rendijas' ? [{ id: 'rendijas', n: 'Dos rendijas', p: [XB / 10, 1.15, -val.sep / 20], cam: 'cenital' }] : []), { id: 'pantalla', n: 'Pantalla', p: [W / 2 + .9, 1.3, -L / 2 + .4], cam: 'pantalla' }]; },
    controles: [{ id: 'modo', t: 'o', n: 'Experimento', op: [['libre', 'Una fuente'], ['dos', 'Dos fuentes'], ['rendijas', 'Rendijas'], ['pared', 'Pared']] }, { id: 'f', t: 'r', n: 'Frecuencia', min: 1, max: 6, paso: .1, u: 'Hz', d: 1 }, { id: 'amp', t: 'r', n: 'Amplitud', min: 0, max: 1, paso: .05, d: 2 }, { id: 'sep', t: 'r', n: 'Separación', min: 4, max: 20, paso: .5, u: 'cm', d: 1 }, { id: 'sonido', t: 's', n: 'Escuchar la frecuencia' }, { id: 'limpiar', t: 'b', n: 'Calmar el agua' }],
    poner(id, v) {
      if (id === 'limpiar') { gotas = []; limpiar(); perfil.fill(0); return; }
      val[id] = v;
      if (id === 'modo') limpiar();
      if (id === 'modo' || id === 'sep' || id === 'f') redibujar();
      if (id === 'modo' && v === 'rendijas') avisar('Una onda plana cruza dos rendijas: cada una se vuelve una nueva fuente (difracción) y las dos interfieren.', 6);
      return id === 'modo';
    },
    estado: () => ({ ...val, lambda: VEL / val.f, v: VEL, toques, maximos: maximos() }),
    lecturas: () => [['Frecuencia', `${fmt(val.f, 1)} Hz`], ['Longitud de onda λ = v/f', `${fmt(VEL / val.f, 2)} cm`], ['Rapidez v', `${fmt(VEL, 0)} cm/s`], ['Periodo T = 1/f', `${fmt(1 / val.f, 2)} s`], ...(maximos() ? [['Máximos teóricos', `${maximos()} (d/λ = ${fmt(val.sep * val.f / VEL, 2)})`]] : [['Gotas lanzadas', String(toques)]])],
    grafica: { titulo: 'Intensidad a lo largo de la pantalla', leyenda: [['Intensidad medida', '#ffd873'], ['Máximo teórico', '#6dffbf']], dibujar(g, w, h) {
      const X = z => (z / LA + .5) * w; g.strokeStyle = 'rgba(109,255,191,.7)'; g.setLineDash([3, 4]); for (const z of teoria()) { g.beginPath(); g.moveTo(X(z), 0); g.lineTo(X(z), h); g.stroke(); } g.setLineDash([]);
      g.beginPath(); g.moveTo(0, h); for (let k = 0; k < NZ; k += 2) g.lineTo(k / NZ * w, h - 4 - perfil[k] * (h - 10)); g.lineTo(w, h); g.fillStyle = 'rgba(255,216,115,.2)'; g.fill(); g.strokeStyle = '#ffd873'; g.lineWidth = 2; g.stroke();
    } },
    perfil, teoria,
    /** Fila o columna cruda del campo (para comprobar λ). */
    leer(x, z, an, al) { const a = new Float32Array(an * al * 4); r.readRenderTargetPixels(A, x, z, an, al, a); return a; },
    foco: () => esc.orb.d, sueloCamara: () => 1.3,
    sobre: ray => !!ray.intersectObjects(objetos())[0] || !!enAgua(ray),
    presionar(ray) { if (ray.intersectObjects(objetos())[0] || !enAgua(ray)) return false; toques++; const i = nc++ % 8; caen[i] = { x: hit.x, z: hit.z, y: AGUA + .55, v: 0, ox: hit.x * 10, oz: hit.z * 10 }; ult = hit.clone(); return true; },
    mover(ray) { if (ult && enAgua(ray) && hit.distanceTo(ult) > .12) soltarGota(.28); },
    soltar() { ult = null; refrescar(); },
    tocar(ray) { const h = ray.intersectObjects(objetos())[0]; if (!h) return; return h.object === pan ? 'pantalla' : h.object.userData.id === 'rendijas' ? 'rendijas' : h.object === p1.children[0] || h.object === regleta.children[0] ? 'fuente' : 'rendijas'; },
    tick(dt, t) {
      mot.userData.u.t.value = t; agu.uT.value = t;
      caen.forEach((c, i) => { if (!c) return; c.v += 9 * dt; c.y -= c.v * dt; if (c.y <= AGUA) { gotas.push([c.ox, c.oz, -1.3]); audio.efecto('gota'); caen[i] = null; salpica.setMatrixAt(i, matriz(0, -9, 0)); } else salpica.setMatrixAt(i, matriz(c.x, c.y, c.z, 0, 0, 0, 1, 1 + c.v * .2, 1)); }); salpica.instanceMatrix.needsUpdate = true;
      correr(dt);
      const y = AGUA + Math.sin(fase) * val.amp * .06; p1.position.y = p2.position.y = y; regleta.position.y = y; led.visible = Math.sin(fase) > 0;
      if (val.sonido && val.amp > 0 && (ciclo += dt * val.f) >= 1) { ciclo %= 1; audio.tono(150 + val.f * 70, { d: .11, v: .02 + val.amp * .06, tipo: 'triangle' }); }
      if ((leido += dt) > .15) { leido = 0; medirPantalla(); }
    },
    destruir() { A.dispose(); B.dispose(); paso.dispose(); quad.geometry.dispose(); texI.dispose(); }
  };
}
