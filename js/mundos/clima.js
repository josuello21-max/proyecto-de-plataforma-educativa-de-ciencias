// Clima: la Tierra con su atmósfera en corte (luz que entra, calor que sale) y una costa del Caribe donde sube el mar.
import { azar, ruido, fbm, lim, mez, suave, fmt, lienzo, rotulo, tubo, unir, matriz, instancias, detallar, texturaPunto, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js';
import { concentracion, objetivo, flujos, forzamiento, latitudHielo, serie, BASE, ALBEDO0, NUBES0 } from '../modelos/clima.js';

export async function precargar(base) { const r = await fetch(base + 'tierra-110m.json'); if (!r.ok) throw new Error('tierra-110m ' + r.status); return r.json(); }

const RAD = Math.PI / 180, RT = 3, RA = 4.3, ESC_MAR = .015, PEND = .16, MOL = 120, FOT = 90, COLA = 16;

/** Mapa equirrectangular: R = tierra firme, G = costas (difuso), B = desiertos. */
function mapaTierra(topo) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform, arcos = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const W = 1024, H = 512, px = l => (l + 180) / 360 * W, py = l => (90 - l) / 180 * H, lz = (f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); f(g); return [c, g.getImageData(0, 0, W, H).data]; };
  const [tierra, R] = lz(g => {
    g.fillStyle = '#fff'; g.beginPath();
    for (const geo of topo.objects.land.geometries ?? [topo.objects.land]) for (const pol of geo.type === 'MultiPolygon' ? geo.arcs : [geo.arcs]) for (const anillo of pol) { let primero = true; for (const i of anillo) for (const [lon, lat] of i < 0 ? arcos[~i].slice().reverse() : arcos[i]) { primero ? g.moveTo(px(lon), py(lat)) : g.lineTo(px(lon), py(lat)); primero = false; } g.closePath(); }
    g.fill('evenodd');
  });
  const [, G] = lz(g => { g.filter = 'blur(5px)'; g.drawImage(tierra, 0, 0); });
  const [, B] = lz(g => { g.filter = 'blur(11px)'; g.fillStyle = '#fff'; for (const [lon, lat, rx, ry] of [[10, 23, 24, 9], [-5, 21, 12, 8], [47, 22, 11, 9], [60, 33, 12, 6], [88, 42, 20, 6], [133, -25, 17, 9], [-69, -23, 3, 9], [-68, -44, 5, 8], [20, -23, 7, 7], [-110, 32, 8, 7]]) { g.beginPath(); g.ellipse(px(lon), py(lat), rx / 360 * W, ry / 180 * H, 0, 0, 7); g.fill(); } });
  return lienzo(W, H, g => { const im = g.createImageData(W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = R[i]; d[i + 1] = G[i]; d[i + 2] = B[i]; d[i + 3] = 255; } g.putImageData(im, 0, 0); }, { color: false });
}

const costaX = z => Math.sin(z * .19) * 1.5 + Math.sin(z * .07 + 1) * 2.2;
const perfil = d => d < 0 ? -PEND * d + Math.max(0, -d - 9) * .12 : d < 7 ? -PEND * d : -PEND * 7 - .3 * (d - 7);
const ISLA = [12.5, -9, 4.2], altIsla = (x, z) => { const r = Math.hypot((x - ISLA[0]) * .8, z - ISLA[1]) / ISLA[2]; return .62 - 2.6 * r ** 4 - .15 * r; };
const suelo = (x, z) => Math.max(Math.max(perfil(x - costaX(z)), -3.5) + ruido(x * .45, z * .45) * .1 + ruido(x * 2.2, z * 2.2) * .02 + suave(-9, -22, x) * (1.2 + fbm(x * .12, z * .12, 0, 3) * 3), altIsla(x, z) + ruido(x * 2, z * 2) * .03);

export function crear({ THREE, escena, camara, esc, audio, datos, avisar, refrescar }) {
  const R = azar(7), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  esc.bloom.strength = .5; esc.bloom.threshold = 1; esc.dof.uniforms.uAp.value = .2; esc.fin.uniforms.uVin.value = .4; esc.lims = { phMax: 1.54, dMax: 40 };
  escena.environment = esc.entorno({ arriba: 0x8fc0f0, abajo: 0x5a4a38, fuerza: .8 }); escena.environmentIntensity = .55;
  const luz = new THREE.DirectionalLight(0xfff0d8, 2.8); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 4, far: 70 }); luz.shadow.bias = -.0005; luz.shadow.normalBias = .04;
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a5030, .7); escena.add(luz, luz.target, hemi);

  const val = { co2: Math.round(concentracion(2020)), albedo: ALBEDO0, nubes: NUBES0, anio: 2020, escenario: 'medio', historico: true };
  let obj = objetivo(val), T = obj.T, mar = obj.mar, vista = 'tierra';
  const vT = new THREE.Group(), vC = new THREE.Group(); escena.add(vT, vC); vC.visible = false;

  // ═════ La Tierra ═════
  const domoT = cielo({ cenit: 0x02040c, horizonte: 0x0a1024, sol: [0, -1, -.2], colSol: 0x000000, nubes: 0, radio: 150, estrellas: 1.1 }); vT.add(domoT);
  const dirSol = V(-.78, .28, .56).normalize(), uT = { value: 0 }, uHielo = { value: latitudHielo(T) }, uNubes = { value: val.nubes }, uAlb = { value: val.albedo };
  const inclin = new THREE.Group(), gira = new THREE.Group(); inclin.rotation.x = .32; inclin.add(gira); gira.rotation.y = 80 * RAD; vT.add(inclin);
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(RT, 128, 96), new THREE.ShaderMaterial({
    uniforms: { mapa: { value: mapaTierra(datos) }, s: { value: dirSol }, hielo: uHielo, alb: uAlb },
    vertexShader: 'varying vec3 o,n,w;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform sampler2D mapa;uniform vec3 s;uniform float hielo,alb;varying vec3 o,n,w;${GLSL_RUIDO}
    void main(){vec2 uv=vec2(atan(o.x,o.z)/6.28318+.5,.5+asin(clamp(o.y,-1.,1.))/3.14159);vec3 m=texture2D(mapa,uv).rgb;float lat=degrees(asin(clamp(o.y,-1.,1.)));
    float tierra=smoothstep(.35,.65,m.r+(vnoise(o*60.)-.5)*.35),f=fbm(o*7.),f2=fbm(o*23.);
    vec3 mar=mix(vec3(.004,.03,.1),vec3(.01,.16,.22),smoothstep(.02,.45,m.g));
    vec3 suelo=mix(vec3(.02,.09,.02),vec3(.11,.16,.035),smoothstep(.35,.65,f));suelo=mix(suelo,vec3(.42,.27,.12),smoothstep(.2,.7,m.b+(f2-.5)*.4));suelo=mix(suelo,vec3(.13,.11,.07),smoothstep(40.,62.,abs(lat)));suelo*=.7+f2*.7;
    vec3 c=mix(mar,suelo,tierra);
    float borde=abs(lat)+(f-.5)*16.+(f2-.5)*7.;float h=smoothstep(hielo-2.,hielo+2.,borde-(tierra>.5&&lat>0.?3.:0.)+(tierra>.5?2.:-3.));
    if(lat<-62.&&tierra>.5)h=max(h,smoothstep(-55.,-30.,hielo-90.)*1.);if(lat<-70.&&tierra>.5)h=1.;
    c=mix(c,vec3(.28,.36,.5)*(.6+f2*.8),h);
    c*=1.+(alb-.3)*.5;vec3 N=normalize(n);float d=dot(N,s);float dia=smoothstep(-.18,.35,d);
    vec3 col=c*(dia*2.1*max(d,.12)+.09);vec3 v=normalize(cameraPosition-w);col+=vec3(1.,.85,.6)*pow(max(dot(reflect(-s,N),v),0.),50.)*(1.-tierra)*(1.-h)*.9*dia;
    float fr=pow(1.-max(dot(N,v),0.),2.5);col+=vec3(.15,.4,1.)*fr*(.25+dia*.9);gl_FragColor=vec4(col,1.);}`
  })); gira.add(tierra);
  const nubesM = new THREE.Mesh(new THREE.SphereGeometry(RT * 1.018, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: dirSol }, q: uNubes, t: uT },
    vertexShader: 'varying vec3 o,n;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 s;uniform float q,t;varying vec3 o,n;${GLSL_RUIDO}void main(){vec3 p=o*3.+vec3(t*.015,0.,0.);vec3 r=p+vec3(fbm(p*1.6),fbm(p*1.6+4.),fbm(p*1.6+9.))*1.2;float f=fbm(r*vec3(1.,2.2,1.));float a=smoothstep(.72-q*.34,.9-q*.3,f)*min(1.,q*2.)*.93;float d=max(dot(normalize(n),s),0.);gl_FragColor=vec4(vec3(.9,.93,1.)*(d*1.15+.1),a);}` })); gira.add(nubesM);

  // atmósfera en corte: la sección a la vista, con sus capas
  const uG = { value: 0 };
  const corte = new THREE.Mesh(new THREE.RingGeometry(RT * 1.004, RA + .5, 160, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uT, g: uG },
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float t,g;${GLSL_RUIDO}void main(){float r=length(p),h=(r-${RT.toFixed(1)})/${(RA - RT).toFixed(2)};float n=vnoise(vec3(p*3.,t*.1));
    vec3 c=mix(vec3(.45,.75,1.),vec3(.14,.34,.9),smoothstep(.1,.6,h));c=mix(c,vec3(.12,.09,.45),smoothstep(.6,1.,h));float a=(.34*exp(-h*1.9)+.09)*smoothstep(1.25,.8,h)*(.85+n*.3);
    c=mix(c,vec3(1.,.45,.2),g*.55*smoothstep(.55,.0,h));a+=g*.1*smoothstep(.5,.0,h);
    float l=smoothstep(.012,0.,abs(h-.36))+smoothstep(.012,0.,abs(h-.7))+smoothstep(.012,0.,abs(h-1.));a+=l*.22*step(.5,fract(atan(p.y,p.x)*30.));c=mix(c,vec3(.8,.9,1.),min(l,1.));
    gl_FragColor=vec4(c,a);}` })); vT.add(corte);
  for (const [txt, h, ang] of [['troposfera', .18, 16], ['estratosfera', .53, 33], ['mesosfera', .86, 50]]) {
    const t = lienzo(384, 80, g => { g.font = '600 46px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillStyle = '#eaf4ff'; g.fillText(txt, 192, 42); g.fillText(txt, 192, 42); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })), r = RT + h * (RA - RT); s.scale.set(1.5, .31, 1); s.position.set(Math.cos(ang * RAD) * r, Math.sin(ang * RAD) * r, .4); vT.add(s);
  }

  // el Sol
  const solP = V(-8.4, 2.6, -1.5);
  const sol = new THREE.Mesh(new THREE.SphereGeometry(.85, 48, 32), new THREE.ShaderMaterial({ uniforms: { t: uT }, vertexShader: 'varying vec3 o,n,v;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: `uniform float t;varying vec3 o,n,v;${GLSL_RUIDO}void main(){float g=fbm(o*5.+t*.12),m=max(dot(normalize(n),normalize(v)),0.);gl_FragColor=vec4(mix(vec3(1.6,.55,.08),vec3(3.2,2.2,.8),smoothstep(.3,.75,g))*(.55+m*.6),1.);}` })); sol.position.copy(solP); vT.add(sol);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: C(0xffb040), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.copy(solP); halo.scale.setScalar(5.5); vT.add(halo);

  // moléculas de CO₂ (una por cada 10 ppm)
  const esf = (r, x) => new THREE.SphereGeometry(r, 14, 10).translate(x, 0, 0);
  const molG = unir([{ geo: esf(.07, 0), color: 0x777f8c }, { geo: esf(.064, -.11), color: 0xff4a32 }, { geo: esf(.064, .11), color: 0xff4a32 }]);
  const molM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0x331008, emissiveIntensity: 1 });
  const mols = Array.from({ length: MOL }, (_, i) => { // reparto uniforme en el anillo (ángulo áureo)
    const a = i * 2.39996 + R() * .3, r = RT + .18 + (((i * .618034) % 1) ** 1.25) * (RA - RT - .25); return { a, r, giro: R() * 6, v: .4 + R(), f: 0, x: 0, y: 0 }; });
  const molIm = new THREE.InstancedMesh(molG, molM, MOL); molIm.frustumCulled = false; vT.add(molIm);
  const brilloMol = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ color: C(0xff7030).multiplyScalar(1.6), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }), MOL); brilloMol.frustumCulled = false; vT.add(brilloMol);
  const nMol = () => lim(Math.round(val.historico ? obj.co2 / 10 : val.co2 / 10), 12, MOL);

  // fotones: luz visible (amarilla) e infrarrojo (rojo, ondulado)
  const fGeo = new THREE.BufferGeometry(), fP = new Float32Array(FOT * COLA * 3), fC = new Float32Array(FOT * COLA * 3), fS = new Float32Array(FOT * COLA);
  fGeo.setAttribute('position', new THREE.BufferAttribute(fP, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fC, 3)); fGeo.setAttribute('s', new THREE.BufferAttribute(fS, 1));
  const uAlto = { value: 540 };
  const fPts = new THREE.Points(fGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { H: uAlto },
    vertexShader: 'attribute vec3 color;attribute float s;uniform float H;varying vec3 c;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=s*H/-q.z;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.08,d));}' })); fPts.frustumCulled = false; vT.add(fPts);
  const chispas = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; vT.add(s); chispas.push({ s, t: 0 }); } let iCh = 0;
  const chispa = (x, y, color) => { const c = chispas[iCh++ % chispas.length]; c.t = 1; c.s.position.set(x, y, .25); c.s.material.color.set(color); c.s.visible = true; };
  const fot = Array.from({ length: FOT }, () => ({ tipo: 0, x: 0, y: 0, dx: 0, dy: 0, d: 0, mol: -1, vida: 0, cola: new Float32Array(COLA * 2) }));
  const nace = (f, tipo, x, y, dx, dy) => { const l = Math.hypot(dx, dy) || 1; f.tipo = tipo; f.x = x; f.y = y; f.dx = dx / l; f.dy = dy / l; f.d = 0; f.mol = -1; f.vida = 1; for (let i = 0; i < COLA; i++) { f.cola[i * 2] = x; f.cola[i * 2 + 1] = y; } };
  let relojS = 0, relojI = 0, paso = 0;
  const emitirSol = () => { const f = fot.find(f => !f.vida); if (!f) return; const a = (105 + R() * 130) * RAD, tx = Math.cos(a) * RT, ty = Math.sin(a) * RT, x = -8 + R() * .6, y = mez(solP.y, ty, .55) + (R() - .5) * 1.2; nace(f, 1, x, y, tx - x, ty - y); };
  const emitirIR = () => {
    const f = fot.find(f => !f.vida); if (!f) return; const a = R() * Math.PI * 2, x = Math.cos(a) * (RT + .03), y = Math.sin(a) * (RT + .03);
    const p = lim(.12 + .66 * Math.log(obj.co2 / 150) / Math.log(8), 0, .85); let m = -1;
    if (R() < p) { let mejor = .72; const n = nMol(); for (let i = 0; i < n; i++) { const q = mols[i], dx = q.x - x, dy = q.y - y, l = Math.hypot(dx, dy), c = (dx * Math.cos(a) + dy * Math.sin(a)) / l; if (c > mejor && l < 1.6) { mejor = c; m = i; } } }
    if (m < 0) nace(f, 2, x, y, Math.cos(a + (R() - .5) * .4), Math.sin(a + (R() - .5) * .4)); else { nace(f, 2, x, y, mols[m].x - x, mols[m].y - y); f.mol = m; }
  };
  function fotones(dt) {
    if ((relojS += dt) > .12 * (1 + 0)) { relojS = 0; emitirSol(); }
    if ((relojI += dt) > mez(.19, .08, suave(-20, 25, T))) { relojI = 0; emitirIR(); }
    paso += dt; const guardar = paso > .022; if (guardar) paso = 0;
    fot.forEach((f, k) => {
      if (f.vida) {
        const v = f.tipo === 2 ? 1.5 : 3.6; f.x += f.dx * v * dt; f.y += f.dy * v * dt; f.d += v * dt; const r = Math.hypot(f.x, f.y);
        const onda = f.tipo === 2 ? Math.sin(f.d * 22) * .065 : 0, ox = f.x - f.dy * onda, oy = f.y + f.dx * onda;
        if (guardar) { f.cola.copyWithin(2, 0, COLA * 2 - 2); f.cola[0] = ox; f.cola[1] = oy; }
        if (f.mol >= 0) { const q = mols[f.mol]; if (Math.hypot(q.x - f.x, q.y - f.y) < .13) { q.f = 1; const a = R() * Math.PI * 2; nace(f, 2, q.x, q.y, Math.cos(a), Math.sin(a)); f.cola.fill(0); for (let i = 0; i < COLA; i++) { f.cola[i * 2] = q.x; f.cola[i * 2 + 1] = q.y; } } }
        if (r < RT && f.d > .12) { // llega al suelo
          const nx = f.x / r, ny = f.y / r;
          if (f.tipo === 1) { if (R() < val.albedo) { const dn = f.dx * nx + f.dy * ny; nace(f, 3, nx * (RT + .03), ny * (RT + .03), f.dx - 2 * dn * nx, f.dy - 2 * dn * ny); chispa(f.x, f.y, 0xfff4c0); } else { chispa(nx * RT, ny * RT, 0xff8030); f.vida = 0; } } else { chispa(nx * RT, ny * RT, 0xff3018); f.vida = 0; }
        }
        if (r > 6.4 && f.tipo !== 1 || Math.abs(f.x) > 9.5 || Math.abs(f.y) > 7) f.vida = 0;
      }
      const c = f.tipo === 2 ? [1.6, .2, .08] : f.tipo === 3 ? [1.3, 1.15, .8] : [1.7, 1.25, .25], s = f.tipo === 2 ? .12 : .14;
      for (let i = 0; i < COLA; i++) { const j = k * COLA + i, a = 1 - i / COLA, sal = f.tipo !== 1 ? 1 - suave(5.3, 6.4, Math.hypot(f.cola[i * 2], f.cola[i * 2 + 1])) : 1; fP[j * 3] = f.cola[i * 2]; fP[j * 3 + 1] = f.cola[i * 2 + 1]; fP[j * 3 + 2] = .22; const q = f.vida ? a * a * sal : 0; fC[j * 3] = c[0] * q; fC[j * 3 + 1] = c[1] * q; fC[j * 3 + 2] = c[2] * q; fS[j] = f.vida ? s * (.35 + .65 * a) : 0; }
    });
    fGeo.attributes.position.needsUpdate = fGeo.attributes.color.needsUpdate = fGeo.attributes.s.needsUpdate = true;
  }
  // carteles de energía
  const cartel = (x, y, w) => { const t = lienzo(512, 128, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.position.set(x, y, .5); s.scale.set(w, w / 4, 1); vT.add(s); let antes = ''; return (a, b, color) => { if (antes === a + b) return; antes = a + b; const g = t.userData.g; g.clearRect(0, 0, 512, 128); g.textAlign = 'center'; g.font = '700 52px Figtree, sans-serif'; g.fillStyle = color; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText(a, 256, 56, 500); g.font = '500 34px Figtree, sans-serif'; g.fillStyle = '#dde8f4'; g.fillText(b, 256, 104, 500); t.needsUpdate = true; }; };
  const cEntra = cartel(-6.6, -.2, 3.3), cSale = cartel(5, 3.45, 3), cTemp = cartel(0, -4.75, 4.6);

  // ═════ La costa del Caribe ═════
  const domoC = cielo({ cenit: 0x1f6fc0, horizonte: 0xbfe0ee, sol: [.55, .42, -.72], colSol: 0xfff0c8, nubes: .7, radio: 150 }); vC.add(domoC);
  const uMar = { value: mar * ESC_MAR };
  {
    const geo = new THREE.PlaneGeometry(90, 90, 300, 300).rotateX(-Math.PI / 2), p = geo.attributes.position, col = [], arena = C(0xe8cf98), seca = C(0xd8b878), monte = C(0x3f7a28), monte2 = C(0x2a5a20), fondo = C(0x7a9a70), c = C(0);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = suelo(x, z); p.setY(i, h); const n = fbm(x * .5, z * .5, 3, 4); c.copy(arena).lerp(seca, lim(n * 2, 0, 1)); c.lerp(fondo, suave(-.5, -1.6, h)); c.lerp(monte.clone().lerp(monte2, lim(.5 + n * 2, 0, 1)), suave(1.15, 1.6, h + n * .7)); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, detallar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { escala: 2.4, relieve: .025, extra: 'diffuseColor.rgb*=.82+.36*fbm(vObj*9.);diffuseColor.rgb*=1.-.3*step(.78,vnoise(vObj*31.));' })); m.receiveShadow = true; vC.add(m);
  }
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: uT, y: uMar, s: { value: V(.55, .42, -.72).normalize() } },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float t,y;uniform vec3 s;varying vec3 w;${GLSL_RUIDO}
    float ola(vec2 p){return vnoise(vec3(p*.9+vec2(-t*.35,t*.1),t*.25))*.6+vnoise(vec3(p*2.6+vec2(-t*.7,0.),t*.5))*.3+vnoise(vec3(p*7.,t))*.1;}
    void main(){float cx=sin(w.z*.19)*1.5+sin(w.z*.07+1.)*2.2,d=w.x-cx;float h=d<0.?-${PEND}*d+max(0.,-d-9.)*.12:d<7.?-${PEND}*d:-${(PEND * 7).toFixed(2)}-.3*(d-7.);h=max(h,-3.5)+smoothstep(-9.,-22.,w.x)*2.2;
    float ri=length(vec2((w.x-${ISLA[0].toFixed(1)})*.8,w.z-(${ISLA[1].toFixed(1)})))/${ISLA[2].toFixed(1)};h=max(h,.62-2.6*ri*ri*ri*ri-.15*ri);
    float prof=y-h;if(prof<-.04)discard;
    float e=.06,o=ola(w.xz);vec3 n=normalize(vec3(-(ola(w.xz+vec2(e,0.))-o)/e*.28,1.,-(ola(w.xz+vec2(0.,e))-o)/e*.28));vec3 v=normalize(cameraPosition-w);
    vec3 c=mix(vec3(.16,.62,.5),vec3(.005,.3,.42),smoothstep(.05,.9,prof));c=mix(c,vec3(.004,.07,.2),smoothstep(.9,3.2,prof));
    c+=vec3(.25,.45,.3)*pow(max(vnoise(vec3(w.xz*2.3+n.xz*2.,t*.6))-.45,0.)*2.,3.)*smoothstep(1.,.1,prof);
    float fr=pow(1.-max(dot(n,v),0.),3.);c=mix(c,vec3(.5,.75,.95),fr*.75);c+=vec3(1.,.85,.55)*pow(max(dot(reflect(-s,n),v),0.),140.)*5.;
    float esp=smoothstep(.16,.02,prof+(vnoise(vec3(w.xz*4.,t*.8))-.5)*.12)+smoothstep(.06,0.,abs(prof-.22-.08*sin(t*1.1+w.z*.5)))*smoothstep(.4,.7,vnoise(vec3(w.xz*3.,t*.4)));
    c=mix(c,vec3(1.05),min(esp,1.)*.9);float a=clamp(.45+prof*1.1+fr*.4+esp,0.,1.)*smoothstep(-.04,.0,prof);gl_FragColor=vec4(c,a);}` })); vC.add(agua);

  // línea de la costa de 1850
  { const p = []; for (let z = -30; z <= 14; z += .25) p.push(V(costaX(z) - .02, .07, z)); for (let i = 0; i < p.length - 2; i += 3) { const m = new THREE.Mesh(tubo([p[i].toArray(), p[i + 1].toArray(), p[i + 2].toArray()], .028, 4, 4), new THREE.MeshBasicMaterial({ color: 0xfff6a0 })); vC.add(m); } }
  const madera = detallar(new THREE.MeshStandardMaterial({ color: 0x8a5c36, roughness: .85 }), { escala: 5, relieve: .02, color2: 0x4a2e1a, estirar: [1, 4, 1] }), paja = detallar(new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: .95, side: THREE.DoubleSide }), { escala: 9, relieve: .05, color2: 0x7a5a28, estirar: [3, .5, 3] });
  const pieza = (g, m, x, y, z, ry = 0, padre = vC) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const casa = (x, z, ry, k, pintura) => {
    const g = new THREE.Group(), y = suelo(x, z); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(k); vC.add(g);
    for (const a of [-1, 0, 1]) for (const b of [-.7, .7]) pieza(new THREE.CylinderGeometry(.07, .08, .8, 8), madera, a, .3, b, 0, g);
    pieza(new THREE.BoxGeometry(2.4, .12, 1.8), madera, 0, .72, 0, 0, g); const pared = new THREE.MeshStandardMaterial({ color: pintura, roughness: .8 });
    pieza(new THREE.BoxGeometry(1.9, 1, 1.35), pared, 0, 1.28, 0, 0, g);
    for (let i = -9; i <= 9; i++) pieza(new THREE.BoxGeometry(.012, 1, 1.37), madera, i * .1, 1.28, 0, 0, g);
    const osc = new THREE.MeshStandardMaterial({ color: 0x20140c }); pieza(new THREE.BoxGeometry(.36, .66, .04), osc, -.3, 1.11, .69, 0, g); for (const a of [.42]) pieza(new THREE.BoxGeometry(.36, .32, .04), osc, a, 1.36, .69, 0, g);
    pieza(new THREE.ConeGeometry(1.75, 1.05, 4, 6, true).rotateY(Math.PI / 4).scale(1, 1, .8), paja, 0, 2.28, 0, 0, g);
    for (let i = 0; i < 4; i++) pieza(new THREE.BoxGeometry(.5, .08, .26), madera, -.3, .62 - i * .2, .98 + i * .2, 0, g);
  };
  casa(-4.6, 1.2, .55, .95, 0x3a9ab0); casa(-5.6, -5, .9, .85, 0xd87a48); casa(-9, 4, .3, .8, 0xc8c060); casa(12.4, -9.3, -.5, .55, 0xd86a50);
  const hojaG = (() => { const v = [], ix = [], n = 16; for (let i = 0; i <= n; i++) { const u = i / n, an = .34 * Math.sin(Math.PI * Math.min(1, u * .9 + .06)) * (i % 2 ? .5 : 1); v.push(u * 1.9, -u * u * .85 + u * .35, 0, u * 1.9 - .1, -u * u * .85 + u * .35 - an * .25, an, u * 1.9 - .1, -u * u * .85 + u * .35 - an * .25, -an); if (i) { const a = (i - 1) * 3; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a, a + 2, a + 3, a + 2, a + 5, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const palmaM = new THREE.MeshStandardMaterial({ color: 0x3c8a2a, side: THREE.DoubleSide, roughness: .6, emissive: 0x0c2206 }), copas = [];
  const palma = (x, z, h, inc) => {
    const y = suelo(x, z), top = [x + inc, y + h, z + inc * .3]; pieza(tubo([[x, y - .1, z], [x + inc * .25, y + h * .45, z + inc * .1], top], .1, 20, 8), madera, 0, 0, 0);
    const g = new THREE.Group(); g.position.set(...top); vC.add(g); copas.push(g);
    for (let i = 0; i < 10; i++) { const o = pieza(hojaG, palmaM, 0, 0, 0, 0, g); o.rotation.set((R() - .5) * .3, i / 10 * 6.28 + R() * .3, (R() - .3) * .5, 'YXZ'); o.scale.setScalar(.75 + R() * .3); }
    for (let i = 0; i < 4; i++) pieza(new THREE.SphereGeometry(.11, 10, 8), madera, Math.cos(i * 1.6) * .13, -.1, Math.sin(i * 1.6) * .13, 0, g);
  };
  for (const [x, z, h, i] of [[-2.6, 4.5, 3, .9], [-3.8, 6.2, 2.4, -.5], [-3.4, -2, 2.8, .8], [-7, -1.5, 3.4, .5], [-4, -10, 2.6, 1], [-8, -13, 3, .4], [-10, 9, 3.2, .7], [-11, -6, 2.5, -.3], [-3, -17, 2.4, .6], [10.8, -8.2, 1.9, -.5], [14, -10, 2.2, .7], [13.6, -8, 1.5, .4]]) palma(x, z, h, i);
  { // vegetación de monte
    const bola = new THREE.IcosahedronGeometry(1, 2), p = bola.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + ruido(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) * .4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } bola.computeVertexNormals();
    const im = instancias(bola, detallar(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), { escala: 4, relieve: .12, extra: 'diffuseColor.rgb*=.55+.9*fbm(vObj*5.);' }), 420, (i, m, c) => { const x = -9 - R() * 30, z = -38 + R() * 54, s = .35 + R() * .75; c.setHSL(.25 + R() * .1, .55, .14 + R() * .13); return m.copy(matriz(x, suelo(x, z) + s * .35, z, 0, R() * 6, 0, s, s * .8, s)); }); for (let i = 0; i < 420; i++) im.setColorAt(i, C().setHSL(.24 + R() * .12, .55, .13 + R() * .14)); vC.add(im);
    const piedra = new THREE.MeshStandardMaterial({ color: 0x8a8274, roughness: .9 }); vC.add(instancias(new THREE.IcosahedronGeometry(1, 0), piedra, 90, (i, m) => { const z = -28 + R() * 38, x = costaX(z) + (R() - .7) * 4, s = .03 + R() * R() * .22; return m.copy(matriz(x, suelo(x, z) + s * .2, z, R() * 6, R() * 6, 0, s, s * .6, s)); }));
  }
  // muelle y regla del nivel del mar
  for (let i = 0; i < 17; i++) pieza(new THREE.BoxGeometry(.28, .07, 1.3), madera, -1.4 + i * .33 + costaX(3), 1.1, 3 + (R() - .5) * .05);
  for (let i = 0; i < 4; i++) for (const s of [-.6, .6]) pieza(new THREE.CylinderGeometry(.08, .09, 3, 8), madera, costaX(3) - 1.2 + i * 1.65, -.3, 3 + s);
  const RX = costaX(6) + 1.1, RZ = 6.2;
  pieza(new THREE.BoxGeometry(.14, 3.4, .14), new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: .6 }), RX, .2, RZ);
  for (let cm = -40; cm <= 120; cm += 10) pieza(new THREE.BoxGeometry(cm % 50 ? .2 : .34, .022, .17), new THREE.MeshBasicMaterial({ color: cm === 0 ? 0xf0b000 : 0x202020 }), RX, cm * ESC_MAR, RZ);
  for (const [cm, t] of [[0, '1850'], [50, '+50 cm'], [100, '+100 cm']]) { const s = rotulo(t, { color: cm ? '#ffffff' : '#ffe680', tam: .34, fondo: 'rgba(8,30,44,.75)' }); s.position.set(RX + .7, cm * ESC_MAR + .06, RZ); s.material.depthTest = false; vC.add(s); }
  const marca = rotulo('', { tam: .4 }), marcaT = lienzo(256, 128, () => { }); marca.material.map = marcaT; marca.material.depthTest = false; marca.position.set(RX - .75, 0, RZ); vC.add(marca); let marcaAntes;
  { // cayuco en la arena
    const g = new THREE.Group(), x = -1.2 + costaX(-1), z = -1; g.position.set(x, suelo(x, z) + .22, z); g.rotation.set(0, 1.25, .12); vC.add(g);
    const casco = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5).scale(1.35, .34, .36); pieza(casco, detallar(new THREE.MeshStandardMaterial({ color: 0xc2552c, roughness: .7, side: THREE.DoubleSide }), { escala: 6, color2: 0x8a3418 }), 0, 0, 0, 0, g);
    pieza(new THREE.TorusGeometry(1, .04, 8, 48).rotateX(Math.PI / 2).scale(1.35, 1, .36), madera, 0, 0, 0, 0, g); for (const a of [-.4, .4]) pieza(new THREE.BoxGeometry(.16, .05, .64), madera, a, -.05, 0, 0, g);
  }
  const lejos = new THREE.MeshBasicMaterial({ color: 0x4a7a90, fog: false }); for (const [x, z, sx, sy] of [[25, -60, 14, 2.4], [50, -55, 11, 1.7], [2, -75, 18, 3]]) { const m = pieza(new THREE.SphereGeometry(1, 32, 12, 0, 7, 0, 1.6), lejos, x, -.3, z); m.scale.set(sx, sy, 4); m.castShadow = false; }

  // ═════ Vista, cámaras, puntos ═════
  const camaras = {
    inicio: { pos: [0, .5, 15.6], mira: [-.3, -.15, 0], get fov() { return esc.w < esc.h ? 52 : 40; } }, tierra: { pos: [1.6, 2.2, 13.2], mira: [-.6, .3, 0], fov: 40 }, atmosfera: { pos: [3, 2.8, 7.4], mira: [2.2, 2.1, 0], fov: 40 },
    costa: { pos: [3.5, 5.2, 16.5], mira: [-.8, .4, -1], fov: 44 }
  };
  const ver = c => {
    vista = c === 'costa' ? 'costa' : 'tierra'; const costa = vista === 'costa'; vT.visible = !costa; vC.visible = costa;
    luz.position.copy(costa ? V(16, 14, -8) : dirSol.clone().multiplyScalar(20)); luz.intensity = costa ? 3.1 : 2.6; luz.castShadow = costa; hemi.intensity = costa ? .9 : .5;
    escena.fog = costa ? new THREE.Fog(0xbfe0ee, 40, 110) : null; esc.fin.uniforms.uSat.value = costa ? 1.12 : 1.06; esc.bloom.strength = costa ? .28 : .5;
  };
  ver('inicio');
  const puntosT = [
    { id: 'sol', n: 'Sol', p: [solP.x, solP.y + 1, solP.z], cam: 'tierra' }, { id: 'atmosfera', n: 'Atmósfera', p: [-1.2, RT + .95, .2], cam: 'atmosfera' }, { id: 'hielo', n: 'Hielo polar', p: [.2, RT * .93, 1.35], cam: 'tierra' },
    { id: 'mar', n: 'Mar Caribe', p: [0, RT * .42, RT * .92], cam: 'costa' }, { id: 'carbono', n: 'CO₂', p: () => [mols[7].x, mols[7].y + .15, .1], cam: 'atmosfera' }
  ];
  const puntosC = [{ id: 'mar', n: 'Nivel del mar', p: [RX, 1.75, RZ], cam: 'costa' }, { id: 'sol', n: 'Volver a la Tierra', p: [-9, 5.5, -8], cam: 'inicio' }];

  const fl = () => flujos(T, obj.Teq, val.albedo, val.nubes);
  const enEquilibrio = () => Math.abs(obj.Teq - T) < .1;
  const cambiar = () => { obj = objetivo(val); if (val.historico) val.co2 = Math.round(obj.co2); iluminarCo2(); };
  const iluminarCo2 = () => { uG.value = lim(Math.log(obj.co2 / 180) / Math.log(1200 / 180), 0, 1); };
  iluminarCo2();
  const dummy = new THREE.Object3D();
  let avisado = 0;
  function cuadro(dt, t) {
    uT.value = t; const k = 1 - Math.exp(-dt / 1.6);
    T += (obj.T - T) * k; if (Math.abs(obj.T - T) < .02) T = obj.T; mar += (obj.mar - mar) * k; if (Math.abs(obj.mar - mar) < .2) mar = obj.mar;
    uHielo.value = latitudHielo(T, val.albedo); uNubes.value = val.nubes; uAlb.value = val.albedo; uMar.value = mar * ESC_MAR + Math.sin(t * .9) * .012; agua.position.y = uMar.value;
    if (vista === 'tierra') {
      gira.rotation.y = 80 * RAD + Math.sin(t * .09) * .3; nubesM.rotation.y = Math.sin(t * .05) * .15; sol.rotation.y = t * .05; halo.scale.setScalar(5.4 + Math.sin(t * 1.3) * .2);
      const n = nMol();
      mols.forEach((q, i) => {
        const a = q.a + Math.sin(t * .2 * q.v + q.giro) * .06; q.x = Math.cos(a) * q.r; q.y = Math.sin(a) * q.r; q.f = Math.max(0, q.f - dt * 2);
        dummy.position.set(q.x, q.y, .08); dummy.rotation.set(Math.sin(t * q.v + q.giro) * .5, t * .3 * q.v, q.giro + t * .4); dummy.scale.setScalar(i < n ? 1 + q.f * .35 : 0); dummy.updateMatrix(); molIm.setMatrixAt(i, dummy.matrix);
        dummy.scale.setScalar(i < n ? q.f : 0); dummy.updateMatrix(); brilloMol.setMatrixAt(i, dummy.matrix);
      });
      molIm.instanceMatrix.needsUpdate = brilloMol.instanceMatrix.needsUpdate = true;
      uAlto.value = (esc.lienzo?.height || 540) * 1.25; fotones(Math.min(dt, .05));
      for (const c of chispas) { if (!c.s.visible) continue; c.t -= dt * 2.5; c.s.scale.setScalar(.25 + (1 - c.t) * .35); c.s.material.opacity = Math.max(0, c.t); c.s.visible = c.t > 0; }
      const f = fl(); cEntra(`Entra ${fmt(f.entra, 1)} W/m²`, 'luz del Sol absorbida', '#ffd860'); cSale(`Sale ${fmt(f.sale, 1)} W/m²`, 'calor (infrarrojo) al espacio', '#ff8a70');
      cTemp(`${fmt(T, 1)} °C`, `temperatura media · ${val.historico ? 'año ' + Math.round(val.anio) : fmt(val.co2, 0) + ' ppm de CO₂'}`, T - BASE > 1.5 ? '#ff9a6a' : T < 12 ? '#9ad8ff' : '#ffffff');
    } else {
      copas.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.1 + i) * .04; g.rotation.x = Math.sin(t * .8 + i * 2) * .03; });
      marca.position.y = mar * ESC_MAR; const txt = `${mar >= 0 ? '+' : '−'}${fmt(Math.abs(mar), 0)} cm`;
      if (txt !== marcaAntes) { marcaAntes = txt; const g = marcaT.userData.g; g.clearRect(0, 0, 256, 128); g.fillStyle = '#0a6a9a'; g.beginPath(); g.roundRect(8, 30, 240, 68, 30); g.fill(); g.font = '700 46px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('mar ' + txt, 128, 66, 220); marcaT.needsUpdate = true; }
    }
  }
  cuadro(0, 0);
  // que la escena arranque con fotones en vuelo
  for (let i = 0; i < 110; i++) fotones(.04);

  const ayuda = () => { if (!avisado++) avisar('Modelo simplificado: el espesor de la atmósfera, las moléculas y los fotones están muy exagerados. Cada molécula dibujada representa 10 ppm de CO₂. En la costa, la altura del mar se ve 1.5 veces mayor.', 9); };
  return {
    ambiente: 'bosque', valores: val, camaras, alIr: ver,
    get puntos() { return vista === 'costa' ? puntosC : puntosT; },
    controles: [
      { id: 'co2', t: 'r', n: 'CO₂ en el aire', min: 180, max: 1200, paso: 1, u: 'ppm', d: 0 },
      { id: 'albedo', t: 'r', n: 'Albedo (luz que se refleja)', min: .1, max: .6, paso: .01, d: 2 },
      { id: 'nubes', t: 'r', n: 'Nubes', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'anio', t: 'r', n: 'Año', min: 1850, max: 2100, paso: 1, d: 0 },
      { id: 'escenario', t: 'o', n: 'Emisiones futuras (simplificadas)', op: [['bajo', 'Bajas'], ['medio', 'Medias'], ['alto', 'Altas']] },
      { id: 'historico', t: 's', n: 'Usar el CO₂ del año' }],
    poner(k, v) {
      let redibujar = false;
      if (k === 'co2') { val.co2 = lim(Math.round(+v), 180, 1200); if (val.historico) { val.historico = false; redibujar = true; } }
      else if (k === 'anio') { val.anio = lim(Math.round(+v), 1850, 2100); if (!val.historico) { val.historico = true; redibujar = true; } redibujar = true; }
      else if (k === 'albedo') val.albedo = lim(+v, .1, .6);
      else if (k === 'nubes') val.nubes = lim(+v, 0, 1);
      else if (k === 'escenario') { val.escenario = v; audio.efecto('toque'); redibujar = true; if (val.anio <= 2020) avisar('Los escenarios solo cambian lo que pasa después de 2020: mueve el año.', 5); }
      else if (k === 'historico') { val.historico = !!v; audio.efecto('toque'); redibujar = true; }
      cambiar(); ayuda(); return redibujar;
    },
    estado: () => { const f = fl(); return { ...val, T, dT: T - BASE, entra: f.entra, sale: f.sale, forzamiento: forzamiento(obj.co2), mar, equilibrio: enEquilibrio() }; },
    lecturas: () => { const f = fl(), d = T - BASE; return [['Temperatura media', `${fmt(T, 1)} °C`], ['Respecto a 1850–1900', `${d >= 0 ? '+' : '−'}${fmt(Math.abs(d), 1)} °C`], ['Entra / sale', `${fmt(f.entra, 1)} / ${fmt(f.sale, 1)} W/m²`], ['CO₂ · forzamiento', `${fmt(obj.co2, 0)} ppm · ${fmt(forzamiento(obj.co2), 1)} W/m²`], ['Nivel del mar', `${mar >= 0 ? '+' : '−'}${fmt(Math.abs(mar), 0)} cm`], ['Balance', enEquilibrio() ? 'en equilibrio' : obj.Teq > T ? 'aún se calienta' : 'aún se enfría']]; },
    grafica: {
      titulo: 'Temperatura media global (°C)', leyenda: [['#4fd08a', 'bajo'], ['#ffc53d', 'medio'], ['#ff6a50', 'alto']],
      dibujar(g, w, h) {
        g.clearRect(0, 0, w, h); const x = a => 28 + (a - 1850) / 250 * (w - 36), y = t => h - 16 - (t - 13) / 6 * (h - 24);
        g.font = '10px sans-serif'; g.fillStyle = '#9ab'; g.strokeStyle = 'rgba(255,255,255,.12)'; for (const t of [13, 15, 17, 19]) { g.beginPath(); g.moveTo(28, y(t)); g.lineTo(w - 8, y(t)); g.stroke(); g.fillText(t, 6, y(t) + 3); }
        for (const a of [1850, 1950, 2020, 2100]) g.fillText(a, x(a) - 11, h - 3);
        for (const [e, c] of [['alto', '#ff6a50'], ['medio', '#ffc53d'], ['bajo', '#4fd08a']]) { g.strokeStyle = c; g.lineWidth = e === val.escenario ? 2.4 : 1; g.beginPath(); serie(e).T.forEach((t, i) => i ? g.lineTo(x(1850 + i), y(t)) : g.moveTo(x(1850), y(t))); g.stroke(); }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(val.historico ? x(val.anio) : w - 8, y(lim(T, 13, 19)), 3.5, 0, 7); g.fill(); g.lineWidth = 1;
      }
    },
    tocar(ray) { if (vista === 'costa') return; if (ray.ray.distanceSqToPoint(solP) < 1) return 'sol'; for (const q of mols.slice(0, nMol())) if (ray.ray.distanceSqToPoint(dummy.position.set(q.x, q.y, .08)) < .03) return 'carbono'; const h = ray.intersectObject(tierra)[0]; if (h) return h.point.y > RT * .75 ? 'hielo' : 'mar'; },
    tick: cuadro,
    foco: () => esc.orb.d
  };
}
