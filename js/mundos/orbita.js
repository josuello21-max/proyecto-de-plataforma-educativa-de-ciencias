// Órbitas: el cañón de Newton. Un satélite sale en horizontal y la gravedad decide si cae, gira o escapa.
// Forma y tamaño de las trayectorias van a escala con el astro; el satélite, las flechas y el tiempo no.
import { azar, lim, mez, fmt, lienzo, matriz, detallar, instancias, flecha, rotulo, texturaPunto, GLSL_RUIDO } from '../motor/util.js';
import * as M from '../modelos/orbita.js';

export async function precargar(base) { const r = await fetch(base + 'tierra-110m.json'); if (!r.ok) throw new Error('tierra-110m ' + r.status); return r.json(); }

const PI = Math.PI, RAD = PI / 180, RD = 2, NMAX = 2400;
const NOMBRE = { cae: 'Cae', elipse: 'Órbita elíptica', circular: 'Órbita circular', escapa: 'Escapa' };
const TONO = { cae: [1, .38, .22], elipse: [1, .72, .24], circular: [.3, 1, .62], escapa: [.75, .5, 1], vuelo: [.35, .75, 1] };
// ciudades grandes (latitud, longitud, brillo): de ellas salen las luces nocturnas
const CIUDADES = [[40.7, -74, 3], [34, -118, 3], [41.9, -87.6, 2.5], [29.8, -95.4, 2], [32.8, -97, 2], [33.7, -84.4, 2], [25.8, -80.2, 1.8], [38.9, -77, 2], [42.4, -71, 1.6], [39.9, -75, 1.6], [43.7, -79.4, 1.8], [45.5, -73.6, 1.4], [49.3, -123, 1.2], [47.6, -122, 1.5], [37.8, -122.3, 2], [36.2, -115, 1], [33.4, -112, 1.3], [39.7, -105, 1.1], [19.4, -99.1, 3], [20.7, -103.3, 1.3], [25.7, -100.3, 1.4], [14.6, -90.5, 1], [13.7, -89.2, .8], [14.1, -87.2, .6], [12.1, -86.3, .6], [9.93, -84.1, 1], [8.98, -79.52, 1.6], [9.36, -79.9, .5], [8.43, -82.43, .4], [23.1, -82.4, .8], [18.5, -69.9, 1], [18.4, -66.1, 1], [10.5, -66.9, 1.3], [10.6, -71.6, .9], [4.7, -74.1, 1.8], [6.25, -75.6, 1.2], [3.45, -76.5, 1], [11, -74.8, .8], [-.2, -78.5, .8], [-2.2, -79.9, 1], [-12, -77, 2], [-16.5, -68.1, .7], [-17.8, -63.2, .6], [-33.4, -70.7, 1.8], [-34.6, -58.4, 2.6], [-31.4, -64.2, .9], [-34.9, -56.2, .9], [-25.3, -57.6, .8], [-23.5, -46.6, 3], [-22.9, -43.2, 2.2], [-19.9, -43.9, 1.4], [-30, -51.2, 1.1], [-25.4, -49.3, 1.1], [-15.8, -47.9, 1.1], [-12.9, -38.5, 1], [-8, -34.9, 1], [-3.7, -38.5, 1], [-1.4, -48.5, .7], [-3.1, -60, .6], [51.5, -.1, 3], [48.9, 2.35, 2.7], [40.4, -3.7, 2], [41.4, 2.2, 1.6], [38.7, -9.1, 1.2], [52.5, 13.4, 1.8], [50.9, 6.9, 2.4], [52.4, 4.9, 2], [50.85, 4.35, 1.5], [45.5, 9.2, 2], [41.9, 12.5, 1.7], [40.85, 14.3, 1.2], [48.2, 16.4, 1.2], [52.2, 21, 1.2], [50.1, 14.4, 1], [47.5, 19, 1], [44.4, 26.1, 1], [38, 23.7, 1.2], [41, 29, 2.4], [55.75, 37.6, 2.8], [59.9, 30.3, 1.5], [50.45, 30.5, 1.3], [59.3, 18, .9], [60, 10.7, .7], [55.7, 12.6, .9], [53.3, -6.3, .8], [33.6, -7.6, 1], [36.8, 3, 1], [36.8, 10.2, .7], [30, 31.2, 2.6], [31.2, 29.9, 1.2], [15.6, 32.5, .7], [9, 38.7, .7], [6.5, 3.4, 1.6], [5.6, -.2, .8], [14.7, -17.4, .6], [-4.3, 15.3, .8], [-26.2, 28, 1.6], [-33.9, 18.4, 1], [-29.9, 31, .8], [-1.3, 36.8, .8], [24.7, 46.7, 1.5], [21.5, 39.2, 1.2], [25.2, 55.3, 1.8], [29.4, 48, 1], [33.3, 44.4, 1.3], [35.7, 51.4, 2], [32.1, 34.8, 1.4], [24.9, 67, 1.8], [31.5, 74.3, 1.8], [28.6, 77.2, 3], [19.1, 72.9, 2.6], [13, 77.6, 1.8], [13.1, 80.3, 1.5], [17.4, 78.5, 1.5], [22.6, 88.4, 2], [23, 72.6, 1.4], [23.8, 90.4, 1.8], [13.75, 100.5, 2], [21, 105.8, 1.2], [10.8, 106.7, 1.6], [3.1, 101.7, 1.5], [1.35, 103.8, 1.8], [-6.2, 106.8, 2.4], [-7.25, 112.75, 1.3], [14.6, 121, 2], [22.3, 114.2, 2.5], [23.1, 113.3, 2.8], [31.2, 121.5, 3], [30.3, 120.2, 2], [39.9, 116.4, 3], [39.1, 117.2, 1.8], [30.6, 104, 1.8], [29.6, 106.5, 1.5], [34.3, 108.9, 1.4], [30.6, 114.3, 1.8], [36.1, 120.4, 1.4], [41.8, 123.4, 1.3], [45.8, 126.5, 1], [25, 121.5, 1.8], [37.5, 127, 2.8], [35.1, 129, 1.4], [35.7, 139.7, 3], [34.7, 135.5, 2.6], [35.2, 136.9, 1.8], [33.6, 130.4, 1.2], [43.1, 141.35, 1], [-33.9, 151.2, 1.7], [-37.8, 145, 1.6], [-27.5, 153, 1], [-31.95, 115.9, .9], [-34.9, 138.6, .7], [-36.85, 174.8, .7], [56.8, 60.6, .8], [55, 82.9, .8], [43.2, 76.9, .7], [41.3, 69.25, .9], [34.5, 69.2, .6], [21.3, -157.9, .6], [64.1, -21.9, .3]];

/** Mapa equirrectangular (R tierra firme, G mar somero, B desierto) y textura de luces de las ciudades. */
function mapas(topo) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
  const arcos = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const geos = topo.objects.land.geometries ?? [topo.objects.land];
  const W = 2048, H = 1024, px = lon => (lon + 180) / 360 * W, py = lat => (90 - lat) / 180 * H;
  const nuevo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [tierra, t] = nuevo(); t.fillStyle = '#fff'; t.beginPath();
  for (const pol of geos.flatMap(g => g.type === 'MultiPolygon' ? g.arcs : [g.arcs])) for (const anillo of pol) {
    const pts = anillo.flatMap(i => i < 0 ? arcos[~i].slice().reverse() : arcos[i]);
    // los contornos que cruzan el meridiano 180 se despliegan (si no, pintan franjas alrededor del globo)
    const cruza = pts.every(q => q[1] > -60) && pts.some((q, i) => i && Math.abs(q[0] - pts[i - 1][0]) > 180);
    let previo = pts[0][0]; const u = pts.map(([lon, lat]) => { if (cruza) { while (lon - previo > 180) lon -= 360; while (previo - lon > 180) lon += 360; previo = lon; } return [lon, lat]; });
    for (const off of cruza ? [-360, 0, 360] : [0]) { u.forEach(([lon, lat], i) => i ? t.lineTo(px(lon + off), py(lat)) : t.moveTo(px(lon + off), py(lat))); t.closePath(); }
  }
  t.fill('evenodd');
  const canal = dibujar => { const [, g] = nuevo(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); dibujar(g); return g.getImageData(0, 0, W, H).data; };
  const R = canal(g => g.drawImage(tierra, 0, 0)), G = canal(g => { g.filter = 'blur(9px)'; g.drawImage(tierra, 0, 0); });
  const B = canal(g => { g.filter = 'blur(20px)'; g.fillStyle = '#fff'; for (const [lon, lat, rx, ry] of [[10, 23, 24, 9], [-5, 21, 12, 8], [47, 22, 11, 9], [60, 33, 12, 6], [88, 42, 20, 6], [133, -25, 17, 9], [-69, -23, 3, 9], [-68, -44, 5, 8], [20, -23, 7, 7], [-110, 32, 8, 7], [70, 27, 5, 4], [65, 45, 14, 5], [45, 8, 6, 5]]) { g.beginPath(); g.ellipse(px(lon), py(lat), rx / 360 * W, ry / 180 * H, 0, 0, 7); g.fill(); } });
  const mapa = lienzo(W, H, g => { const im = g.createImageData(W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = R[i]; d[i + 1] = G[i]; d[i + 2] = B[i]; d[i + 3] = 255; } g.putImageData(im, 0, 0); }, { color: false });
  const az = azar(77), enTierra = (x, y) => R[(lim(y | 0, 0, H - 1) * W + ((x | 0) + W) % W) * 4] > 127;
  const luces = lienzo(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const punto = (x, y, r, a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, r / Math.max(.35, Math.cos((90 - y / H * 180) * RAD)), r, 0, 0, 7); g.fill(); };
    for (const [lat, lon, k] of CIUDADES) {
      const x = px(lon), y = py(lat);
      const halo = g.createRadialGradient(x, y, 0, x, y, 5 * k); halo.addColorStop(0, `rgba(255,255,255,${.28 + .1 * k})`); halo.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = halo; g.fillRect(x - 5 * k, y - 5 * k, 10 * k, 10 * k);
      punto(x, y, .7 + .45 * k, .95);
      for (let i = 0; i < 34 * k; i++) { const a = az() * 2 * PI, d = (az() ** 1.6) * 13 * k, u = x + Math.cos(a) * d * 1.3, v = y + Math.sin(a) * d * .75; if (enTierra(u, v)) punto(u, v, .45 + az() * .6, .3 + az() * .55); }
    }
    // caminos y pueblos: salpicado tenue en tierra habitada
    for (let i = 0, n = 0; i < 60000 && n < 5200; i++) { const x = az() * W, y = py(mez(-42, 62, az())); if (!enTierra(x, y) || B[((y | 0) * W + (x | 0)) * 4] > 90) continue; n++; punto(x, y, .35 + az() * .45, .1 + az() * .25); }
  }, { color: false });
  return { mapa, luces };
}

export function crear({ THREE, escena, camara, esc, audio, datos, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = azar(23);
  const SOL = V(-.78, .26, .5).normalize(), tiempo = { value: 0 }, sol = { value: SOL };
  escena.background = new THREE.Color(0x01030a); esc.bloom.strength = .6; esc.bloom.radius = .55; esc.bloom.threshold = 1.05; esc.fin.uniforms.uVin.value = .4; esc.fin.uniforms.uSat.value = 1.1; camara.near = .01; camara.far = 3000;
  const VS = 'varying vec3 vO,vN,vW;varying vec2 vU;void main(){vO=position;vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const sh = (fs, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec3 vO,vN,vW;varying vec2 vU;\n${GLSL_RUIDO}\n${fs}`, uniforms, ...extra });

  // ——— Estrellas, Vía Láctea y el Sol ———
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), sh(`
    vec3 capa(vec3 d,float n,float u,float s){vec3 g=d*n,i=floor(g),f=fract(g);float r=h31(i);if(r<u)return vec3(0.);vec3 c=vec3(h31(i+7.),h31(i+19.),h31(i+31.))*.5+.25;return mix(vec3(1.,.82,.62),vec3(.7,.82,1.),h31(i+3.))*smoothstep(s,0.,length(f-c))*pow((r-u)/(1.-u),3.)*5.;}
    void main(){vec3 d=normalize(vO);float b=dot(d,normalize(vec3(.4,.7,.6)));float banda=exp(-b*b*12.);float n=fbm(d*4.5),m=fbm(d*11.+3.),o=fbm(d*8.+9.);
      vec3 c=mix(vec3(.002,.004,.012),vec3(.008,.006,.02),fbm(d*1.6));c+=banda*(vec3(.032,.036,.062)*smoothstep(.3,.8,n)+vec3(.065,.046,.038)*smoothstep(.55,.82,m)*banda);c*=1.-.7*banda*banda*smoothstep(.48,.68,o);
      c+=capa(d,80.,.93,.22)+capa(d,170.,.965-banda*.05,.3)*.5+capa(d,320.,.95-banda*.12,.38)*.22;gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; escena.add(cielo);
  const brillo = (color, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(s); return m; };
  const astroSol = new THREE.Group(); astroSol.add(brillo(new THREE.Color(9, 7.5, 5), 45), brillo(new THREE.Color(.5, .32, .17), 170)); escena.add(astroSol);

  // ——— Texturas: mapa, luces y nubes horneadas en la GPU una sola vez ———
  const { mapa, luces } = mapas(datos);
  const rtN = new THREE.WebGLRenderTarget(2048, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }); rtN.texture.anisotropy = 8;
  {
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${GLSL_RUIDO}
      float f7(vec3 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*vnoise(p);p=p*2.07+vec3(7.1,3.7,1.3);a*=.53;}return s;}
      vec3 remolino(vec3 p,vec3 c,float k,float r){c=normalize(c);float d=length(p-c),a=k*exp(-d*d/(r*r));float s=sin(a),co=cos(a);return p*co+cross(c,p)*s+c*dot(c,p)*(1.-co);}
      void main(){float phi=u.x*6.2831853,th=(1.-u.y)*3.14159265;vec3 p=vec3(-cos(phi)*sin(th),cos(th),sin(phi)*sin(th));vec3 q=p;
        q=remolino(q,vec3(-.62,.66,.42),2.6,.2);q=remolino(q,vec3(-.72,-.66,.2),-3.4,.34);q=remolino(q,vec3(.75,.55,-.38),3.,.28);q=remolino(q,vec3(.1,-.74,.66),-3.,.3);q=remolino(q,vec3(-.5,.26,-.83),4.5,.16);q=remolino(q,vec3(.82,-.5,.28),-2.8,.3);
        vec3 w=vec3(f7(q*3.2),f7(q*3.2+11.),f7(q*3.2+23.))-.5;vec3 s=q*vec3(3.6,6.2,3.6)+w*3.2;
        float base=f7(s),fino=f7(q*15.+w*6.),hilo=f7(q*vec3(6.,22.,6.)+w*4.+31.);
        float lat=asin(clamp(p.y,-1.,1.))*57.2958;float banda=.45*exp(-pow((lat-7.)/9.,2.))+.75*exp(-pow((abs(lat)-50.)/16.,2.))+.12-.2*exp(-pow((abs(lat)-24.)/9.,2.));
        float c=smoothstep(.5,.74,base+(banda-.35)*.2)*(.55+.9*fino);c+=smoothstep(.54,.8,hilo)*.35*(.4+banda);c+=smoothstep(.6,.75,fino)*.22*smoothstep(.4,.6,base);c*=.9-.45*smoothstep(62.,80.,abs(lat));
        gl_FragColor=vec4(clamp(c,0.,1.),0.,0.,1.);}` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), e = new THREE.Scene(); q.frustumCulled = false; e.add(q);
    const previo = esc.r.getRenderTarget(); esc.r.setRenderTarget(rtN); esc.r.render(e, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); esc.r.setRenderTarget(previo); mat.dispose(); q.geometry.dispose();
  }

  // ——— Astros ———
  const esfera = new THREE.SphereGeometry(RD, 192, 128), uT = { mapa: { value: mapa }, luces: { value: luces }, nubes: { value: rtN.texture }, sol, deriva: { value: 0 } };
  const astros = { Tierra: new THREE.Group(), Luna: new THREE.Group(), Marte: new THREE.Group() };
  for (const g of Object.values(astros)) { g.userData.giro = new THREE.Group(); g.add(g.userData.giro); escena.add(g); }
  astros.Tierra.userData.giro.add(new THREE.Mesh(esfera, sh(`
    uniform sampler2D mapa,luces,nubes;uniform vec3 sol;uniform float deriva;
    void main(){vec3 n=normalize(vN),l=sol,v=normalize(cameraPosition-vW),p=normalize(vO);vec3 m=texture2D(mapa,vU).rgb;
      float lat=abs(p.y),r=fbm(p*11.),r2=fbm(p*37.+4.),r3=fbm(p*140.+2.),tf=smoothstep(.42,.58,m.r+(r2-.5)*.3+(r3-.5)*.18);
      float tundra=smoothstep(.8,.9,lat+(r2-.5)*.1);vec3 verde=mix(vec3(.012,.062,.015),vec3(.06,.145,.03),smoothstep(.3,.68,r2));verde=mix(verde,vec3(.105,.115,.05),smoothstep(.5,.78,lat));verde=mix(verde,vec3(.16,.15,.12),tundra);verde=mix(verde,vec3(.13,.095,.045),smoothstep(.5,.72,fbm(p*23.+8.))*.8);
      vec3 arena=mix(vec3(.42,.24,.09),vec3(.66,.47,.22),r3);arena*=.8+.4*fbm(p*vec3(60.,200.,60.));
      vec3 suelo=mix(verde,arena,smoothstep(.2,.62,m.b+(r-.5)*.55));
      float sierra=pow(1.-abs(2.*fbm(p*26.+vec3(r*3.))-1.),5.)*smoothstep(.45,.62,fbm(p*6.+3.));suelo=mix(suelo,vec3(.2,.15,.1),sierra*.65);suelo*=.72+.56*r3;
      float hielo=smoothstep(.88,.94,lat+(r-.5)*.14+(r2-.5)*.08);hielo=max(hielo,step(p.y,-.9)*tf);float groen=smoothstep(.27,.2,length(p-vec3(.23,.945,.22))+(r2-.5)*.08)*tf;suelo=mix(suelo,vec3(.74,.78,.85),max(max(hielo,groen*.92),sierra*smoothstep(.55,.8,lat)));
      vec3 mar=mix(vec3(.0025,.016,.068),vec3(.005,.052,.125),smoothstep(.02,.4,m.g));mar=mix(mar,vec3(.012,.15,.19),smoothstep(.35,.72,m.g)*.8);mar*=.82+.36*fbm(p*5.+7.);mar=mix(mar,vec3(.45,.54,.66)*(.75+.5*fbm(p*55.)),smoothstep(.93,1.,lat+(r-.5)*.22+(r2-.5)*.16));
      vec3 c=mix(mar,suelo,tf);
      float nl=dot(n,l),dia=smoothstep(-.1,.2,nl);vec2 uvn=vU+vec2(deriva,0.);
      vec3 e=normalize(cross(vec3(0.,1.,0.),n)+1e-4),no=cross(n,e);float nube=texture2D(nubes,uvn).r;
      float somb=texture2D(nubes,uvn+vec2(dot(l,e),dot(l,no))*vec2(.0022,.0044)).r;
      vec3 luz=c*(max(nl,0.)*2.25+.05*dia)*vec3(1.05,1.,.94)*(1.-.5*somb*dia);
      vec3 h=normalize(l+v);float nh=max(dot(n,h),0.);float ola=.7+.6*fbm(p*320.);luz+=(1.-tf)*(pow(nh,260.)*.9*ola+pow(nh,30.)*.09)*vec3(1.5,1.15,.75)*dia*(1.-nube);
      float lc=texture2D(luces,vU).r;float grano=.35+1.3*smoothstep(.35,.75,vnoise(p*620.));
      float noche=1.-smoothstep(-.12,.08,nl);luz+=mix(vec3(1.,.5,.12),vec3(1.,.82,.5),smoothstep(.4,.9,lc))*(lc*lc*5.+lc*.9)*grano*noche*(1.-.75*nube)*tf;
      luz+=mix(c*vec3(.13,.2,.38),vec3(.004,.01,.026),.35)*(1.-dia)+nube*vec3(.006,.01,.022)*(1.-dia);
      luz+=vec3(.55,.17,.04)*exp(-pow((nl-.03)*10.,2.))*.045;
      float mu=max(dot(n,v),0.);float borde=pow(1.-mu,2.4);vec3 aire=vec3(.09,.29,.85)*(borde*1.15+.028)*smoothstep(-.18,.45,nl);luz=luz*(1.-borde*.45)+aire;
      gl_FragColor=vec4(luz,1.);}`, uT)));
  const capaNubes = new THREE.Mesh(esfera, sh(`
    uniform sampler2D nubes;uniform vec3 sol;uniform float deriva;
    void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),p=normalize(vO);vec2 uv=vU+vec2(deriva,0.);
      float d=texture2D(nubes,uv).r,det=fbm(p*150.);float a=clamp(d*(.62+.76*det)*1.12,0.,1.);
      vec3 e=normalize(cross(vec3(0.,1.,0.),n)+1e-4),no=cross(n,e);float hacia=texture2D(nubes,uv+vec2(dot(sol,e),dot(sol,no))*vec2(.0016,.0032)).r;
      float nl=dot(n,sol);vec3 c=mix(vec3(1.),vec3(1.,.52,.28),exp(-pow((nl-.06)*6.,2.)))*(max(nl,0.)*1.22+.014)*(1.-.42*clamp(hacia-d+.35,0.,1.)+.15);
      float borde=pow(1.-max(dot(n,v),0.),2.4);c=c*(1.-borde*.35)+vec3(.09,.29,.85)*borde*smoothstep(-.18,.45,nl);
      gl_FragColor=vec4(c,a*(.94-.25*borde));}`, uT, { transparent: true, depthWrite: false }));
  capaNubes.scale.setScalar(1.005); capaNubes.renderOrder = 1; astros.Tierra.userData.giro.add(capaNubes);

  const GLSL_CRATER = `vec2 crat(vec3 p,float n){vec3 g=p*n,i=floor(g),f=fract(g);float r=h31(i);if(r<.45)return vec2(0.);vec3 q=f-(.36+.28*vec3(h31(i+1.),h31(i+2.),h31(i+3.)));float d=length(q)/(.1+.17*fract(r*9.1));return d<1.3?vec2(smoothstep(.65,1.,d)*smoothstep(1.3,1.,d),1.-smoothstep(.35,.95,d)):vec2(0.);}`;
  const rocoso = cuerpoM => sh(`uniform vec3 sol;${GLSL_CRATER}
    float alt(vec3 p){vec2 a=crat(p,4.),b=crat(p+2.,9.),c=crat(p+5.,21.),d=crat(p+8.,55.);return ((a.x-a.y*.8)*.04+(b.x-b.y*.8)*.019+(c.x-c.y*.7)*.008+(d.x-d.y*.7)*.003)*${cuerpoM ? '.5' : '1.'}+fbm(p*8.)*.035+fbm(p*40.)*.006;}
    void main(){vec3 p=normalize(vO),n=normalize(vN),v=normalize(cameraPosition-vW);float e=.003,h=alt(p);vec3 g=vec3(alt(p+vec3(e,0,0))-h,alt(p+vec3(0,e,0))-h,alt(p+vec3(0,0,e))-h)/e;g-=p*dot(g,p);
      vec3 nn=normalize(n-g*.5);float nl=dot(nn,sol),dia=smoothstep(-.04,.1,dot(n,sol));vec3 c;
      ${cuerpoM ? `float r=fbm(p*3.+1.),r2=fbm(p*13.);c=mix(vec3(.44,.13,.04),vec3(.68,.31,.11),smoothstep(.3,.72,r2));
        c=mix(c,vec3(.15,.062,.04),smoothstep(.5,.66,fbm(p*2.4+vec3(8.,1.,3.)+fbm(p*7.)*.7)));c=mix(c,vec3(.72,.42,.2),smoothstep(.56,.72,fbm(p*3.7+20.))*.6);
        float canon=abs(p.y+.12+(fbm(p*9.)-.5)*.13+(fbm(p*34.)-.5)*.03);float tramo=smoothstep(.55,.85,dot(p,normalize(vec3(.25,-.12,.96))));c=mix(c,vec3(.13,.04,.02),smoothstep(.028,.004,canon)*tramo);
        c*=(.82+.36*fbm(p*60.))*(1.+crat(p,9.).x*.3-crat(p+5.,21.).y*.18);
        float casq=smoothstep(.915,.935,abs(p.y)+(fbm(p*25.)-.5)*.09);c=mix(c,vec3(.88,.85,.82),casq);
        vec3 o=c*(max(nl,0.)*dia*2.1+.012);float borde=pow(1.-max(dot(n,v),0.),2.6);o+=vec3(.75,.36,.19)*borde*smoothstep(-.2,.5,dot(n,sol))*.75;gl_FragColor=vec4(o,1.);`
      : `float mar=smoothstep(.5,.6,fbm(p*2.1+vec3(1.3,4.,2.))+.08*smoothstep(-.3,.5,p.z));c=mix(vec3(.47,.45,.42),vec3(.17,.17,.18),mar);c*=.68+.64*fbm(p*13.);c*=1.+crat(p,9.).x*.3-crat(p+5.,21.).y*.14+crat(p+8.,55.).x*.2;
        vec3 t=normalize(vec3(-.15,-.68,.72));float d=length(p-t);c+=vec3(.17)*smoothstep(.75,0.,d)*smoothstep(.45,.75,vnoise(normalize(p-t*dot(p,t))*11.))+vec3(.25)*smoothstep(.09,.02,d);
        gl_FragColor=vec4(c*(pow(max(nl,0.),.6)*dia*1.9+.007)+c*vec3(.018,.032,.065),1.);`}}`, { sol });
  // la iluminación se calcula en coordenadas del mundo: el relieve se gira junto con el astro
  const rocaM = m => { const mat = rocoso(m); mat.onBeforeCompile = () => { }; mat.vertexShader = 'varying vec3 vO,vN,vW;varying vec2 vU;uniform vec3 sol;varying vec3 vL,vV;void main(){vO=position;vU=uv;vN=normal;vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;mat3 i=transpose(mat3(modelMatrix));vL=normalize(i*sol);vV=normalize(i*(cameraPosition-q.xyz));gl_Position=projectionMatrix*viewMatrix*q;}'; mat.fragmentShader = mat.fragmentShader.replace('uniform vec3 sol;', 'varying vec3 vL,vV;\n#define sol vL\n').replace('v=normalize(cameraPosition-vW)', 'v=normalize(vV)'); return mat; };
  astros.Luna.userData.giro.add(new THREE.Mesh(esfera, rocaM(false)));
  astros.Marte.userData.giro.add(new THREE.Mesh(esfera, rocaM(true)));
  const halo = (color, fuerza) => { const m = new THREE.Mesh(esfera, sh(`uniform vec3 sol,col;uniform float k;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float a=max(-dot(n,v),0.);float h=pow(smoothstep(0.,.36,a),2.4);float nl=dot(n,sol);
      vec3 c=mix(vec3(1.,.4,.14),col,smoothstep(-.1,.32,nl));gl_FragColor=vec4(c*h*smoothstep(-.35,.3,nl)*k,1.);}`, { sol, col: { value: new THREE.Color(color) }, k: { value: fuerza } }, { side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(1.06); return m; };
  astros.Tierra.add(halo(0x2f86ff, 1.7)); astros.Marte.add(halo(0xd98a5a, .6));

  // ——— Luces para el satélite y la estación ———
  const relleno = new THREE.DirectionalLight(0xdfe8ff, .3); escena.add(relleno, relleno.target);
  const luz = new THREE.DirectionalLight(0xfff2e0, 3.6); luz.position.copy(SOL).multiplyScalar(10); const reflejo = new THREE.DirectionalLight(0x5c8fe0, 1); escena.add(luz, reflejo, reflejo.target, new THREE.AmbientLight(0x223048, .8));
  escena.environment = esc.entorno({ arriba: 0x05070d, abajo: 0x20427a, luces: [[-9, 3, 6, 5, 5, 0xfff0d8, 9], [6, -8, 2, 12, 12, 0x2a5fa8, 1.2], [4, 6, -8, 3, 8, 0x8899bb, 1.5]], fuerza: .8 });

  // ——— Satélite ———
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: .6, ...o });
  const oro = detallar(std(0xd9a13c, { metalness: 1, roughness: .3, emissive: 0x2a1a04 }), { escala: 9, relieve: .02, color2: 0x9a6a1c, contraste: 1.1 });
  const blanco = std(0xe6e9ee, { metalness: .2, roughness: .5 }), gris = std(0x8a929c, { metalness: .85, roughness: .35 }), negro = std(0x14171c, { metalness: .5, roughness: .25 });
  const celdas = lienzo(512, 256, (g, w, h) => { g.fillStyle = '#c9ced6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = 5 + i * (w - 6) / 8, y = 5 + j * (h - 6) / 4, cw = (w - 6) / 8 - 5, ch = (h - 6) / 4 - 5; const gr = g.createLinearGradient(x, y, x + cw, y + ch); gr.addColorStop(0, '#2347a8'); gr.addColorStop(.5, '#132a6e'); gr.addColorStop(1, '#0b1a48'); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, cw, ch, 5); g.fill(); g.fillStyle = 'rgba(200,215,255,.35)'; for (let k = 1; k < 3; k++) g.fillRect(x, y + k * ch / 3, cw, 1.2); } });
  const panelM = new THREE.MeshPhysicalMaterial({ map: celdas, metalness: .55, roughness: .22, clearcoat: 1, clearcoatRoughness: .1, emissive: 0xffffff, emissiveMap: celdas, emissiveIntensity: .07, envMapIntensity: 1.6 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m; };
  const barra = (a, b, r, mat, padre) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 8), mat, 0, 0, 0, padre); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const torno = (p, s = 32) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), s);
  // ejes locales: x avance, y normal a la órbita, z hacia fuera del astro
  const sat = new THREE.Group(); escena.add(sat);
  pon(new THREE.BoxGeometry(.62, .46, .46), oro, 0, 0, 0, sat);
  for (const x of [-.33, .33]) pon(new THREE.BoxGeometry(.04, .5, .5), gris, x, 0, 0, sat);
  pon(new THREE.BoxGeometry(.34, .3, .02), blanco, -.06, 0, .24, sat); for (let i = 0; i < 6; i++) pon(new THREE.BoxGeometry(.3, .012, .012), negro, -.06, -.11 + i * .045, .255, sat);
  pon(new THREE.BoxGeometry(.16, .16, .1), negro, .17, .08, .27, sat);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = pon(torno([[.025, 0], [.03, .02], [.055, .09], [.048, .09], [.02, .02]], 16), gris, -.37, a * .15, b * .15, sat); t.rotation.z = PI / 2; }
  // antena parabólica hacia el astro
  const plato = new THREE.Group(); plato.position.set(.05, 0, -.3); plato.rotation.x = -PI / 2; sat.add(plato);
  const pm = blanco.clone(); pm.side = THREE.DoubleSide; pon(torno([[0, 0], [.07, .008], [.14, .035], [.2, .075], [.235, .115]], 40), pm, 0, .02, 0, plato);
  pon(new THREE.TorusGeometry(.235, .008, 8, 48).rotateX(PI / 2), gris, 0, .135, 0, plato); pon(new THREE.CylinderGeometry(.03, .04, .07, 12), gris, 0, -.01, 0, plato);
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; barra(V(Math.cos(a) * .2, .1, Math.sin(a) * .2), V(0, .22, 0), .005, gris, plato); } pon(new THREE.SphereGeometry(.028, 12, 8), negro, 0, .23, 0, plato);
  barra(V(.22, -.12, .23), V(.36, -.26, .55), .006, gris, sat); barra(V(.22, .12, .23), V(.34, .24, .5), .006, gris, sat);
  pon(new THREE.CylinderGeometry(.075, .075, .09, 24).rotateZ(-PI / 2), gris, .37, -.08, -.05, sat); pon(new THREE.CircleGeometry(.055, 24).rotateY(PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x102040, roughness: .02, clearcoat: 1, metalness: .8 }), .417, -.08, -.05, sat);
  const baliza = brillo(new THREE.Color(5, .5, .3), .09); baliza.position.set(-.28, .18, .28); sat.add(baliza);
  // alas: giran sobre su eje para mirar al Sol
  const alas = [];
  for (const s of [-1, 1]) {
    const ala = new THREE.Group(); sat.add(ala); alas.push(ala);
    barra(V(0, s * .23, 0), V(0, s * .45, 0), .022, gris, ala); barra(V(0, s * .36, 0), V(.17, s * .47, 0), .008, gris, ala); barra(V(0, s * .36, 0), V(-.17, s * .47, 0), .008, gris, ala);
    for (let k = 0; k < 3; k++) {
      const y = s * (.47 + .18 + k * .385);
      pon(new THREE.BoxGeometry(.52, .36, .016), gris, 0, y, 0, ala);
      for (const z of [-1, 1]) { const p = pon(new THREE.PlaneGeometry(.5, .34), panelM, 0, y, z * .0095, ala); p.geometry.rotateZ(PI / 2); p.geometry.dispose(); p.geometry = new THREE.PlaneGeometry(.5, .34); if (z < 0) p.rotation.y = PI; }
      if (k < 2) for (const x of [-.18, .18]) pon(new THREE.CylinderGeometry(.009, .009, .05, 8), gris, x, y + s * .19, 0, ala);
    }
  }
  const faro = brillo(new THREE.Color(1.6, 2.3, 3.5), .2); escena.add(faro);

  // ——— Estación espacial de referencia (órbita de 420 km) ———
  const estacion = new THREE.Group(); escena.add(estacion);
  for (let i = -2; i <= 2; i++) pon(new THREE.CylinderGeometry(.09, .09, .26, 20).rotateZ(PI / 2), i % 2 ? blanco : gris, i * .27, 0, 0, estacion);
  pon(new THREE.CylinderGeometry(.075, .075, .42, 20), blanco, .27, 0, 0, estacion); pon(new THREE.SphereGeometry(.085, 16, 12), gris, -.68, 0, 0, estacion);
  barra(V(0, -1.05, .11), V(0, 1.05, .11), .025, gris, estacion);
  const panelE = panelM.clone(); panelE.color.set(0xffc890);
  for (const y of [-.98, -.72, -.46, .46, .72, .98]) for (const x of [-.33, .33]) { pon(new THREE.BoxGeometry(.56, .2, .008), panelE, x, y, .11, estacion); }
  for (const y of [-.22, .22]) pon(new THREE.BoxGeometry(.2, .26, .012), blanco, -.2, y, .13, estacion);

  // ——— Cañón de Newton: el punto de lanzamiento ———
  const canon = new THREE.Group(); escena.add(canon);
  const bronce = std(0x9a6a34, { metalness: 1, roughness: .32 }), madera = std(0x6a4224, { metalness: 0, roughness: .7 });
  const tubo = new THREE.Group(); canon.add(tubo); tubo.position.set(-.15, 0, -.3);
  pon(torno([[0, -.62], [.07, -.6], [.1, -.55], [.2, -.5], [.22, -.4], [.17, .22], [.19, .24], [.19, .3], [.14, .31], [.11, .3]], 28).rotateZ(-PI / 2), bronce, 0, 0, 0, tubo);
  for (const x of [-.32, -.02]) pon(new THREE.TorusGeometry(x < -.2 ? .212 : .19, .018, 8, 32).rotateY(PI / 2), gris, x, 0, 0, tubo);
  for (const y of [-.2, .2]) { const r = pon(new THREE.TorusGeometry(.17, .028, 8, 28), madera, -.22, y, -.16, tubo); r.rotation.x = PI / 2; for (let i = 0; i < 4; i++) { const a = i * PI / 4; barra(V(-.22 - Math.cos(a) * .16, y, -.16 - Math.sin(a) * .16), V(-.22 + Math.cos(a) * .16, y, -.16 + Math.sin(a) * .16), .014, madera, tubo); } }
  pon(new THREE.BoxGeometry(.9, .5, .07), gris, -.4, 0, -.66, canon);
  // mástil hasta el suelo
  const mastil = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineDashedMaterial({ color: 0xffd28a, dashSize: .06, gapSize: .045, transparent: true, opacity: .8 })); mastil.frustumCulled = false; escena.add(mastil);
  const fogonazo = brillo(new THREE.Color(6, 3.4, 1.2), .1); fogonazo.visible = false; escena.add(fogonazo);

  // ——— Trayectorias luminosas ———
  const resol = { value: new THREE.Vector2(960, 540) };
  function estela(ancho, alfa) {
    const pos = new Float32Array(NMAX * 6), otro = new Float32Array(NMAX * 6), lado = new Float32Array(NMAX * 2), s = new Float32Array(NMAX * 2), idx = new Uint16Array((NMAX - 1) * 6);
    for (let i = 0; i < NMAX; i++) { lado[i * 2] = -1; lado[i * 2 + 1] = 1; if (i < NMAX - 1) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6); }
    const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['otro', otro, 3], ['lado', lado, 1], ['s', s, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    const u = { col: { value: new THREE.Color() }, a: { value: alfa }, w: { value: ancho }, res: resol, fin: { value: 1 }, t: tiempo, vivo: { value: 0 } };
    const mat = (prof, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: prof, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u,
      vertexShader: `attribute vec3 otro;attribute float lado,s;uniform vec2 res;uniform float w;varying float v,q;void main(){v=lado;q=s;mat4 m=projectionMatrix*modelViewMatrix;vec4 a=m*vec4(position,1.),b=m*vec4(otro,1.);vec2 d=(b.xy/b.w-a.xy/a.w)*res;d=length(d)>1e-4?normalize(d):vec2(1.,0.);a.xy+=vec2(-d.y,d.x)*lado*w*(res.y/720.)/res*2.*a.w;gl_Position=a;}`,
      fragmentShader: `uniform vec3 col;uniform float a,fin,t,vivo;varying float v,q;void main(){float e=abs(v);float nucleo=smoothstep(.3,.05,e),glow=pow(max(1.-e,0.),2.);float cola=mix(.5,1.,smoothstep(fin-220.,fin,q));float onda=1.+vivo*.35*smoothstep(.6,1.,sin(q*.17-t*6.));gl_FragColor=vec4((col*(glow*.85+nucleo*1.5)+nucleo*.35)*cola*onda*a*${k.toFixed(2)},1.);}` });
    const grupo = new THREE.Group(), delante = new THREE.Mesh(g, mat(true, 1)), detras = new THREE.Mesh(g, mat(false, .16)); for (const m of [delante, detras]) { m.frustumCulled = false; m.renderOrder = 6; grupo.add(m); } escena.add(grupo);
    let n = 0; const ult = V();
    const E = { grupo, u, get n() { return n; },
      limpiar() { n = 0; g.setDrawRange(0, 0); },
      agregar(p) {
        if (n > 1 && ult.distanceToSquared(p) < E.paso2) { E.punta(p); return; }
        if (n >= NMAX) return; E.escribir(n, p); n++; ult.copy(p); g.setDrawRange(0, Math.max(0, n - 1) * 6);
      },
      punta(p) { E.escribir(n - 1, p); },
      escribir(i, p) {
        for (let k = 0; k < 2; k++) { const j = i * 2 + k; pos.set([p.x, p.y, p.z], j * 3); s[j] = i; }
        if (i > 0) { for (let k = 0; k < 2; k++) { const j = (i - 1) * 2 + k; otro.set([p.x, p.y, p.z], j * 3); } const a = (i - 1) * 6, dx = p.x - pos[a], dy = p.y - pos[a + 1], dz = p.z - pos[a + 2]; for (let k = 0; k < 2; k++) otro.set([p.x + dx, p.y + dy, p.z + dz], (i * 2 + k) * 3); }
        u.fin.value = i; for (const a of ['position', 'otro', 's']) g.attributes[a].needsUpdate = true;
      }, paso2: 1e-4 };
    return E;
  }
  const actual = estela(11, 1), fantasmas = Array.from({ length: 4 }, () => estela(6, .3)); let sigF = 0;

  // ——— Órbita geoestacionaria de referencia y marcas ———
  const etiqueta = (txt, color, alto, fondo = 'rgba(6,14,32,.72)', ancho = 512) => { const t = lienzo(ancho, 96, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 12; escena.add(s); let prev;
    s.alto = k => s.scale.set(k * ancho / 96, k, 1); s.alto(alto);
    s.escribe = x => { if (x === prev) return s; prev = x; const g = t.userData.g; g.clearRect(0, 0, ancho, 96); g.font = '700 54px Figtree,sans-serif'; const w = Math.min(ancho, g.measureText(x).width + 56); if (fondo) { g.fillStyle = fondo; g.beginPath(); g.roundRect((ancho - w) / 2, 8, w, 80, 40); g.fill(); } g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(x, ancho / 2, 51, ancho - 30); t.needsUpdate = true; return s; }; return s.escribe(txt); };
  const circulo = (r, color, op, guion) => { const p = []; for (let i = 0; i <= 360; i++) { const a = i * RAD; p.push(V(Math.cos(a) * r, 0, -Math.sin(a) * r)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineDashedMaterial({ color, dashSize: guion, gapSize: guion * .8, transparent: true, opacity: op, depthWrite: false })); l.computeLineDistances(); escena.add(l); return l; };
  const rGeo = (M.CUERPOS.Tierra.R + M.H_GEO) * RD / M.CUERPOS.Tierra.R, anilloGeo = circulo(rGeo, 0x9fb8e8, .42, .35), textoGeo = etiqueta('geoestacionaria · 35 786 km', '#c4d6ff', .5, 'rgba(6,14,32,.6)', 768);
  const nadir = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: 0x8fffc8, transparent: true, opacity: .55, depthWrite: false })); nadir.frustumCulled = false; escena.add(nadir);
  const marca = new THREE.Group(); astros.Tierra.userData.giro.add(marca);
  const puntoM = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 3.2, 1.8) })), aroM = new THREE.Mesh(new THREE.RingGeometry(.07, .09, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 3, 1.7), side: THREE.DoubleSide, transparent: true, depthWrite: false })); marca.add(puntoM, aroM);

  // ——— Vectores ———
  const fV = flecha(0x35d6ff, .02), fG = flecha(0xffc53d, .02); escena.add(fV, fG);
  const eV = etiqueta('v', '#8fe8ff', .1), eG = etiqueta('gravedad', '#ffd873', .1);

  // ——— Impacto ———
  const explosion = brillo(new THREE.Color(8, 3.5, 1), .1), onda = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.8, .5), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  explosion.visible = onda.visible = false; escena.add(explosion, onda);
  const brasa = brillo(new THREE.Color(5, 1.4, .3), .3); brasa.visible = false; brasa.material.depthTest = false; explosion.material.depthTest = false; explosion.renderOrder = brasa.renderOrder = 8; escena.add(brasa);
  const NE = 160, eP = new Float32Array(NE * 3), eVel = Array.from({ length: NE }, () => V()), eG2 = new THREE.BufferGeometry(); eG2.setAttribute('position', new THREE.BufferAttribute(eP, 3));
  const escombros = new THREE.Points(eG2, new THREE.PointsMaterial({ map: texturaPunto(), color: new THREE.Color(3, 1.4, .45), size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); escombros.frustumCulled = false; escombros.visible = false; escena.add(escombros);
  let tImpacto = -1; const pImpacto = V();

  // ——— Estado ———
  const val = { v: 6, h: 1000, cuerpo: 'Tierra', estela: true };
  let el = M.elementos(val), s = M.salida(val), vuelo = false, lanzado = false, visto = false, impacto = false, lanzamientos = 0, angulo = 0, tFogonazo = 9, explicoTiempo = false, explicoV = false;
  const hist = []; let cadaH = 0;
  const S = () => RD / M.CUERPOS[val.cuerpo].R, mundoPos = (x, y, out) => out.set(-y * S(), 0, -x * S());
  const pSat = V(), pPrev = V(), radial = V(), tang = V(), Y = V(0, 1, 0), tmp = V(), tmp2 = V(), base = new THREE.Matrix4();

  // ——— Cámaras ———
  const ELEV = 52 * RAD, FOV = 42, tanF = Math.tan(FOV / 2 * RAD);
  const camaras = {
    inicio: { pos: [0, 5, 4], mira: [0, 0, 0], fov: FOV, ampMax: 2.1 },
    satelite: { pos: [0, .16, .52], mira: [0, 0, 0], fov: 44, ampMax: 1.4 },
    planeta: { pos: [3.7, 2.2, 5.2], mira: [0, 0, 0], fov: 40, ampMax: 1.9 },
    lejos: { pos: [0, 24, 40], mira: [0, 0, 0], fov: 44, ampMax: 1.9 }
  };
  let marcoFirma = '';
  function encuadre() {
    const k = S(), r0 = el.r * k; let cx = 0, hw, hh;
    if (!lanzado) { hw = Math.max(r0 * 1.16, RD * 1.25); hh = hw; }
    else if (el.tipo === 'escapa') { const r = lim(Math.hypot(s.x, s.y) * k, r0 * 2.2, r0 * 5); hw = hh = r; }
    else { const ra = el.ra * k, b = Math.sqrt(el.rp * el.ra) * k; cx = (ra - r0) / 2; if (el.tipo === 'cae') cx = 0; hw = el.tipo === 'cae' ? Math.max(r0, RD) * 1.2 : Math.max((r0 + ra) / 2, RD) * 1.12; hh = Math.max(b, RD, r0 * .8) * 1.08; }
    const d = Math.max(hh * Math.sin(ELEV) * 1.12 + hh * .12, hw / 1.45) / tanF * 1.04;
    return { cx, d };
  }
  function fijarCamaras(mover) {
    const { cx, d } = encuadre(), pos = [cx, d * Math.sin(ELEV), d * Math.cos(ELEV)];
    camaras.inicio.mira = [cx, 0, 0]; camaras.inicio.pos = pos;
    const dl = Math.max(val.cuerpo === 'Tierra' ? rGeo * 2.9 : 16, d * 1.25); camaras.lejos.mira = [cx, -1, 0]; camaras.lejos.pos = [cx, -1 + dl * Math.sin(36 * RAD), dl * Math.cos(36 * RAD)];
    const firma = `${cx.toFixed(1)}|${d.toFixed(1)}`;
    if (mover && firma !== marcoFirma && (esc.toma === camaras.inicio || esc.toma === camaras.lejos)) {
      const c = esc.toma, m = V(...c.mira), dist = V(...c.pos).sub(m).length(); esc.obj.m = m; esc.obj.d = esc.dObj = dist * (esc.amp ?? 1);
    }
    marcoFirma = firma;
  }
  function alIr(k) {
    fijarCamaras(false);
    esc.lims.phMin = .06; esc.lims.phMax = 2.6;
    esc.lims.dMin = k === 'satelite' ? .22 : k === 'planeta' ? 2.7 : 2.8; esc.lims.dMax = k === 'satelite' ? 1.6 : k === 'planeta' ? 14 : 150;
  }

  // ——— Lanzamiento ———
  function reposo() {
    el = M.elementos(val); s = M.salida(val); vuelo = false; lanzado = false; visto = false; impacto = false; angulo = 0; tImpacto = -1; tFogonazo = 9; hist.length = 0; cadaH = 0;
    explosion.visible = onda.visible = escombros.visible = fogonazo.visible = brasa.visible = false; actual.limpiar(); marca.visible = false;
  }
  function archivar() {
    if (actual.n < 3) return; const f = fantasmas[sigF++ % fantasmas.length], a = actual.grupo.children[0].geometry.attributes.position; f.limpiar(); f.paso2 = 0;
    for (let i = 0; i < actual.n; i++) f.escribir(i, tmp.fromBufferAttribute(a, i * 2));
    f.grupo.children[0].geometry.setDrawRange(0, (actual.n - 1) * 6); f.u.col.value.copy(actual.u.col.value);
  }
  const pasoEstela = () => { const k = S(), r = el.tipo === 'cae' || el.tipo === 'escapa' ? el.r : Math.max(el.ra, el.r); return (Math.min(r, el.r * 6) * k * 2 * PI / (NMAX * .7)) ** 2; };
  function lanzar() {
    archivar(); reposo(); vuelo = true; lanzado = true; lanzamientos++; tFogonazo = 0; actual.paso2 = pasoEstela(); actual.u.col.value.setRGB(...TONO[el.tipo]);
    mundoPos(s.x, s.y, pSat); actual.agregar(pSat);
    audio.efecto('chispa'); audio.efecto('rebote'); audio.tono?.(90, { d: .7, v: .07, hasta: 40, tipo: 'sawtooth' });
    // punto del suelo que queda justo debajo al lanzar
    const g = astros[val.cuerpo].userData.giro; if (val.cuerpo === 'Tierra') { const a = g.rotation.y; radial.copy(pSat).normalize().applyAxisAngle(Y, -a); marca.position.copy(radial).multiplyScalar(RD * 1.012); marca.quaternion.setFromUnitVectors(V(0, 0, 1), radial); marca.visible = el.geo; }
    if (!explicoTiempo) { explicoTiempo = true; avisar('El tiempo va muy acelerado y el satélite se dibuja enorme para que se vea.', 5); }
  }
  const periodoLanz = () => 2 * PI * Math.sqrt(el.r ** 3 / M.CUERPOS[val.cuerpo].mu);
  /** Segundos de vuelo por segundo de pantalla. */
  function ritmo() { const Tc = periodoLanz(); return el.tipo === 'cae' ? Tc / 13 : el.tipo === 'escapa' ? Tc / 7 : Math.min(el.T * 60 / 12, Tc * .8); }

  function resultado() {
    visto = true;
    if (el.tipo === 'cae') avisar(el.rp < M.CUERPOS[val.cuerpo].R ? 'Cayó: iba demasiado despacio. La gravedad lo dobló más de lo que se curva el suelo.' : 'Rozó la atmósfera: el aire lo frena y se quema al reentrar.', 7);
    else if (el.tipo === 'circular') avisar(el.geo ? '¡Geoestacionaria! Da una vuelta al día y se queda siempre sobre el mismo lugar.' : 'Órbita circular: sigue cayendo, pero el suelo se curva igual y nunca llega.', 7);
    else if (el.tipo === 'elipse') avisar('Órbita elíptica: va más rápido cerca del astro y más lento cuando está lejos.', 7);
    else avisar('¡Escapa! Superó la velocidad de escape: se aleja y no vuelve.', 7);
    audio.efecto(el.tipo === 'cae' ? 'rebote' : 'toque'); refrescar();
  }
  function estrellarse() {
    vuelo = false; impacto = true; tImpacto = 0; pImpacto.copy(pSat); audio.efecto('poste'); audio.tono?.(60, { d: .9, v: .09, hasta: 30, tipo: 'square' });
    const n = tmp.copy(pImpacto).normalize();
    for (let i = 0; i < NE; i++) { eP.set([pImpacto.x, pImpacto.y, pImpacto.z], i * 3); eVel[i].set(R() - .5, R() - .5, R() - .5).multiplyScalar(.7).addScaledVector(n, .15 + R() * .5); }
    resultado();
  }

  function avanzarVuelo(dt) {
    if (!vuelo) return; const mu = M.CUERPOS[val.cuerpo].mu, dur = dt * ritmo(); const g = astros[val.cuerpo].userData.giro;
    let tPrev = s.t;
    const choca = M.avanzar(s, mu, dur, el.rFin, q => {
      mundoPos(q.x, q.y, pPrev); actual.agregar(pPrev); angulo += Math.abs(q.x * q.vy - q.y * q.vx) / (q.x * q.x + q.y * q.y) * (q.t - tPrev); tPrev = q.t;
    });
    mundoPos(s.x, s.y, pSat); actual.punta(pSat); g.rotation.y += 2 * PI * dur / M.CUERPOS[val.cuerpo].rot;
    if ((cadaH += dt) > .06) { cadaH = 0; hist.push([s.t, Math.hypot(s.vx, s.vy), Math.hypot(s.x, s.y) - M.CUERPOS[val.cuerpo].R]); if (hist.length > 420) hist.splice(0, hist.length, ...hist.filter((_, i) => i % 2 === 0)); }
    if (choca) return estrellarse();
    const r = Math.hypot(s.x, s.y);
    if (!visto && ((el.tipo === 'circular' && angulo >= 2 * PI) || (el.tipo === 'elipse' && angulo >= PI) || (el.tipo === 'escapa' && r > Math.max(el.r * 3, M.CUERPOS[val.cuerpo].R * 3)))) resultado();
    if (r > Math.max(el.r * 14, M.CUERPOS[val.cuerpo].R * 30)) vuelo = false;
  }

  function poner(id, v) {
    if (id === 'lanzar') { lanzar(); fijarCamaras(true); return true; }
    if (id === 'reiniciar') { Object.assign(val, { v: 6, h: 1000, cuerpo: 'Tierra', estela: true }); lanzamientos = 0; sigF = 0; fantasmas.forEach(f => f.limpiar()); reposo(); visibles(); fijarCamaras(true); audio.efecto('toque'); return true; }
    if (id === 'estela') { val.estela = !!v; audio.efecto('toque'); return true; }
    if (id === 'cuerpo') { if (!M.CUERPOS[v]) return; val.cuerpo = v; fantasmas.forEach(f => f.limpiar()); reposo(); visibles(); fijarCamaras(true); audio.efecto('toque'); return true; }
    if (id === 'v' || id === 'h') {
      val[id] = lim(+v, ...M.LIM[id]); archivar(); reposo(); fijarCamaras(true);
      if (id === 'v' && !explicoV) { explicoV = true; avisar('Se lanza en horizontal, sin motor ni aire: después solo actúa la gravedad.', 5); }
    }
  }
  const visibles = () => { for (const k in astros) astros[k].visible = k === val.cuerpo; };
  visibles(); astros.Tierra.userData.giro.rotation.y = -6 * RAD; astros.Marte.userData.giro.rotation.y = 1.2; fijarCamaras(false); actual.u.col.value.setRGB(...TONO.vuelo);

  // ——— Posiciones en pantalla ———
  let faseE = -1.15;
  const pEst = V(), pOrb = V(), pGrav = V();
  function colocar(dt, t) {
    const k = S(), C = M.CUERPOS[val.cuerpo], d = esc.orb.d;
    mundoPos(s.x, s.y, pSat); radial.copy(pSat).normalize(); tang.crossVectors(Y, radial).normalize();
    base.makeBasis(tang, Y, radial);
    const cerca = esc.toma === camaras.satelite, dist = camara.position.distanceTo(pSat);
    const tam = cerca ? .098 : Math.min(dist * .036, 1.1);
    esc.fin.uniforms.uExp.value = cerca ? .82 : 1; esc.bloom.strength = cerca ? .3 : .6;
    sat.visible = !impacto; sat.position.copy(pSat); sat.quaternion.setFromRotationMatrix(base); sat.scale.setScalar(tam);
    if (!lanzado) sat.position.addScaledVector(tang, tam * 1.5);
    if (!cerca) sat.position.addScaledVector(radial, Math.max(0, tam * 1.3 - (pSat.length() - RD)));   // que no se entierre en órbitas bajas
    const sx = SOL.dot(tang), sz = SOL.dot(radial); for (const a of alas) a.rotation.y = cerca ? -.62 : Math.atan2(sx, sz);
    relleno.position.copy(camara.position).sub(pSat).normalize().add(radial); relleno.target.position.set(0, 0, 0); relleno.intensity = cerca ? 1.3 : esc.toma === camaras.planeta ? 1.4 : .25;
    const enSombra = SOL.dot(pSat) < 0 && tmp.copy(pSat).addScaledVector(SOL, -pSat.dot(SOL)).length() < RD; luz.intensity += ((enSombra ? .35 : 3.6) - luz.intensity) * Math.min(1, dt * 3 + .02);
    reflejo.position.copy(pSat).addScaledVector(radial, -2); reflejo.target.position.copy(pSat); reflejo.intensity = lim(1.4 * (radial.dot(SOL) + .3), .1, 1.6);
    baliza.visible = (t * 1.1) % 1 < .18;
    faro.visible = !impacto && !cerca && lanzado; faro.position.copy(pSat); faro.scale.setScalar(dist * .03); faro.material.opacity = .5 + .2 * Math.sin(t * 4);
    // cañón en el punto de salida
    const p0 = mundoPos(0, el.r, tmp2), tc = Math.min(camara.position.distanceTo(p0) * .055, 1.3);
    canon.visible = !cerca; canon.position.copy(p0); canon.scale.setScalar(tc); base.makeBasis(V(0, 0, 1), Y, V(-1, 0, 0)); canon.quaternion.setFromRotationMatrix(base); canon.position.x -= tc * .06;
    const q = mastil.geometry.attributes.position, pie = RD * (p0.length() > RD ? 1 : 0); q.setXYZ(0, -pie, 0, 0); q.setXYZ(1, p0.x + tc * .7, 0, 0); q.needsUpdate = true; mastil.computeLineDistances(); mastil.material.dashSize = tc * .16; mastil.material.gapSize = tc * .11; mastil.visible = !cerca;
    // fogonazo
    tFogonazo += dt; fogonazo.visible = tFogonazo < .5; if (fogonazo.visible) { fogonazo.position.copy(p0).add(tmp.set(0, 0, tc * .35)); fogonazo.scale.setScalar(tc * (.6 + tFogonazo * 5)); fogonazo.material.opacity = 1 - tFogonazo * 2; }
    tubo.position.x = -.15 - (tFogonazo < .4 ? Math.sin(tFogonazo / .4 * PI) * .18 : 0);
    // vectores: velocidad y gravedad
    const r = Math.hypot(s.x, s.y), vel = Math.hypot(s.vx, s.vy), esca = cerca ? .11 : d * .036, g = (C.R / r) ** 2;
    const ver = !impacto;
    const vx = tmp.set(-s.vy, 0, -s.vx).normalize(), largoV = (cerca ? .016 : d * .017) * vel;
    fV.scale.setScalar(esca); fV.poner(sat.position, vx, largoV / esca); fV.visible = ver && vel > .05;
    eV.position.copy(sat.position).addScaledVector(vx, largoV + (cerca ? .018 : d * .024)); eV.escribe(`v = ${fmt(vel, 2)} km/s`); eV.alto(cerca ? .016 : d * .027); eV.visible = fV.visible;
    const largoG = (cerca ? .17 : d * .17) * (.22 + .78 * g);
    fG.scale.setScalar(esca); fG.poner(sat.position, tmp.copy(radial).negate(), largoG / esca); fG.visible = ver;
    pGrav.copy(sat.position).addScaledVector(radial, -largoG * .6);
    eG.position.copy(sat.position).addScaledVector(radial, -largoG - (cerca ? .015 : d * .02)); eG.escribe(`gravedad ${fmt(C.mu / (r * r) * 1000, 2)} m/s²`); eG.alto(cerca ? .016 : d * .027); eG.visible = ver && (cerca || r > C.R * 1.35 || !lanzado) && el.r > C.R * 1.3;
    // trayectorias
    actual.grupo.visible = val.estela; for (const f of fantasmas) f.grupo.visible = val.estela; actual.u.vivo.value = vuelo || visto ? 1 : 0; actual.u.w.value = cerca ? 7 : 11;
    // geoestacionaria y punto bajo el satélite
    const tierra = val.cuerpo === 'Tierra';
    anilloGeo.visible = tierra && (esc.toma === camaras.lejos || el.r * k > rGeo * .55); textoGeo.visible = anilloGeo.visible; textoGeo.position.set(0, 0, rGeo + .7); textoGeo.alto(d * .026);
    nadir.visible = tierra && lanzado && !impacto && !cerca && el.geo; if (nadir.visible) { const a = nadir.geometry.attributes.position; a.setXYZ(0, pSat.x, 0, pSat.z); a.setXYZ(1, radial.x * RD, 0, radial.z * RD); a.needsUpdate = true; }
    marca.visible = tierra && lanzado && el.geo; if (marca.visible) { const f = (t * .8) % 1; aroM.scale.setScalar(1 + f * 2); aroM.material.opacity = 1 - f; }
    // estación
    // ante la cámara «planeta» se queda del lado visible, avanzando despacio
    if (esc.toma === camaras.planeta) faseE += Math.atan2(Math.sin(-1.15 + .25 * Math.sin(t * .2) - faseE), Math.cos(-1.15 + .25 * Math.sin(t * .2) - faseE)) * Math.min(1, dt * 2); else faseE += dt * .12; const rE = RD * (1 + 420 / C.R);
    estacion.visible = tierra; estacion.position.set(Math.cos(faseE) * rE * .985, rE * .17, -Math.sin(faseE) * rE * .985); estacion.position.setLength(rE);
    tmp.copy(estacion.position).normalize(); const te = V(-Math.sin(faseE), 0, -Math.cos(faseE)); base.makeBasis(te, V().crossVectors(tmp, te), tmp); estacion.quaternion.setFromRotationMatrix(base); estacion.scale.setScalar(esc.toma === camaras.planeta ? .22 : Math.min(camara.position.distanceTo(estacion.position) * .017, .3));
    pEst.copy(estacion.position);
    // punto «órbita»
    if (actual.n > 20) { const a = actual.grupo.children[0].geometry.attributes.position; pOrb.fromBufferAttribute(a, Math.floor(actual.n * .55) * 2); } else pOrb.set(el.r * k * .72, 0, el.r * k * .69);
  }

  // ——— Cámara que acompaña al satélite ———
  let mezSat = 0; const camO = V(), miraO = V();
  function camaraPropia(cam, dt) {
    const meta = esc.toma === camaras.satelite ? 1 : 0;
    mezSat = meta ? Math.min(1, mezSat + Math.max(dt, .001) * .8) : 0; if (!meta) return;
    if (esc.vuelo >= 1 && dt >= .04) mezSat = Math.min(1, mezSat + .1);
    const p = impacto ? pImpacto : mundoPos(s.x, s.y, pSat);
    radial.copy(p).normalize(); tang.crossVectors(Y, radial).normalize();
    const az = esc.orb.th, el2 = lim(esc.orb.ph - Math.acos(.16 / Math.hypot(.16, .52)), -1.1, 1.1), d = impacto ? Math.max(esc.orb.d, .8) : esc.orb.d;
    // detrás y por encima; arrastrar gira alrededor
    const atras = -Math.cos(az) * .82, lado = Math.sin(az) * .82 + .3;
    camO.copy(tang).multiplyScalar(atras).addScaledVector(Y, lado).addScaledVector(radial, .5 - el2).normalize().multiplyScalar(d).add(p);
    if (camO.length() < RD * 1.02) camO.setLength(RD * 1.02);
    miraO.copy(p).addScaledVector(radial, -d * .08).addScaledVector(tang, d * .08);
    const k = mezSat * mezSat * (3 - 2 * mezSat);
    cam.position.lerp(camO, k); tmp.copy(esc.orb.m).lerp(miraO, k);
    cam.up.copy(Y).lerp(radial, k).normalize(); cam.lookAt(tmp);
  }

  const puntos = [
    { id: 'satelite', n: 'Satélite', p: () => [sat.position.x, sat.position.y + sat.scale.x * .6, sat.position.z], cam: 'satelite' },
    { id: 'gravedad', n: 'Gravedad', p: () => [pGrav.x, pGrav.y, pGrav.z], cam: 'satelite' },
    { id: 'orbita', get n() { return lanzado ? 'Trayectoria' : 'Órbita'; }, p: () => [pOrb.x, pOrb.y, pOrb.z], cam: 'inicio' },
    { id: 'estacion', n: 'Estación espacial', p: () => [pEst.x, pEst.y, pEst.z], cam: 'planeta' }];

  colocar(0, 0);
  const km = x => x >= 10000 ? Math.round(x).toLocaleString('es-PA') : fmt(x, 0);
  const tiempoTxt = min => min < 120 ? `${fmt(min, 0)} min` : min < 2880 ? `${fmt(min / 60, 1)} h` : `${fmt(min / 1440, 1)} días`;

  return {
    ambiente: 'espacio', valores: val, camaras, alIr, camaraPropia, poner,
    get puntos() { return val.cuerpo === 'Tierra' ? puntos : puntos.slice(0, 3); },
    controles: [
      { id: 'cuerpo', t: 'o', n: 'Alrededor de', op: [['Tierra', 'Tierra'], ['Luna', 'Luna'], ['Marte', 'Marte']] },
      { id: 'v', t: 'r', n: 'Velocidad de lanzamiento', min: 0, max: 12, paso: .01, u: 'km/s', d: 2 },
      { id: 'h', t: 'r', n: 'Altura de lanzamiento', min: 200, max: 36000, paso: 50, u: 'km', d: 0 },
      { id: 'lanzar', t: 'b', n: 'Lanzar', pri: true },
      { id: 'estela', t: 's', n: 'Dibujar la trayectoria' },
      { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: true }],
    estado: () => ({ ...val, vCirc: el.vCirc, vEsc: el.vEsc, tipo: el.tipo, T: el.T, exc: el.exc, peri: el.peri, apo: el.apo, geo: el.geo, lanzado, lanzamientos, visto, impacto, vueltas: Math.floor(angulo / (2 * PI)) }),
    lecturas() {
      const filas = [['Para órbita circular aquí', `${fmt(el.vCirc, 2)} km/s`], ['Para escapar desde aquí', `${fmt(el.vEsc, 2)} km/s`]];
      if (!lanzado) return [['Lanzamiento', `${fmt(val.v, 2)} km/s a ${km(val.h)} km`], ...filas, ['Resultado', 'pulsa «Lanzar»']];
      const r = Math.hypot(s.x, s.y);
      return [['Trayectoria', el.geo ? 'Geoestacionaria' : NOMBRE[el.tipo]], ['Velocidad ahora', impacto ? 'se estrelló' : `${fmt(Math.hypot(s.vx, s.vy), 2)} km/s`], ['Altura ahora', `${km(Math.max(0, r - M.CUERPOS[val.cuerpo].R))} km`],
        ...(el.tipo === 'circular' || el.tipo === 'elipse' ? [['Una vuelta tarda', tiempoTxt(el.T)], ['Más cerca · más lejos', `${km(el.peri)} · ${km(el.apo)} km`]] : [['Tiempo de vuelo', tiempoTxt(s.t / 60)]]), filas[0]];
    },
    grafica: {
      titulo: 'Velocidad del satélite durante el vuelo', get leyenda() { return [['velocidad', '#5bd8ff'], ['circular', '#5dffa8'], ['escape', '#c79bff']]; },
      dibujar(g, w, h) {
        const max = Math.max(el.vEsc, val.v, ...hist.map(p => p[1])) * 1.12, x0 = 30, yb = h - 14, Yg = v => yb - v / max * (yb - 6), tf = Math.max(hist.at(-1)?.[0] ?? 0, el.T ? el.T * 60 : periodoLanz());
        g.font = '600 10px Figtree,sans-serif'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(`${fmt(max, 1)}`, 2, 8); g.fillText('0', 2, yb); g.fillText('km/s', 2, h / 2); g.fillText(`tiempo: ${tiempoTxt(tf / 60)}`, w - 100, h - 6);
        g.strokeStyle = 'rgba(170,190,220,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 4); g.lineTo(x0, yb); g.lineTo(w, yb); g.stroke();
        for (const [v, c] of [[el.vCirc, '#5dffa8'], [el.vEsc, '#c79bff']]) { g.strokeStyle = c; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x0, Yg(v)); g.lineTo(w, Yg(v)); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = '#5bd8ff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, Yg(val.v)); for (const [t, v] of hist) g.lineTo(x0 + t / tf * (w - x0 - 4), Yg(v)); g.stroke();
        g.fillStyle = '#5bd8ff'; g.beginPath(); const u = hist.at(-1); g.arc(u ? x0 + u[0] / tf * (w - x0 - 4) : x0, Yg(u ? u[1] : val.v), 3.5, 0, 7); g.fill();
      }
    },
    tocar(ray) {
      if (ray.ray.distanceSqToPoint(sat.position) < (sat.scale.x * 1.4) ** 2) { audio.efecto('toque'); return 'satelite'; }
      if (estacion.visible && ray.ray.distanceSqToPoint(pEst) < (estacion.scale.x * 1.2) ** 2) { audio.efecto('toque'); return 'estacion'; }
    },
    foco: () => esc.orb.d,
    destruir() { rtN.dispose(); camara.up.set(0, 1, 0); camara.near = .1; },
    tick(dt, t) {
      tiempo.value = t; cielo.position.copy(camara.position); astroSol.position.copy(SOL).multiplyScalar(800).add(camara.position); resol.value.copy(esc.fin.uniforms.uRes.value);
      if (esc.toma !== camaras.satelite && camara.up.y !== 1) camara.up.set(0, 1, 0);
      uT.deriva.value = t * .00045;
      if (vuelo) avanzarVuelo(dt); else if (!lanzado) astros[val.cuerpo].userData.giro.rotation.y += dt * .012; else if (!impacto) astros[val.cuerpo].userData.giro.rotation.y += dt * .012;
      if (lanzado && el.tipo === 'escapa' && vuelo) fijarCamaras(true);
      colocar(dt, t);
      if (tImpacto >= 0) {
        tImpacto += dt; const n = tmp.copy(pImpacto).normalize(), f = tImpacto;
        const delante = tmp2.copy(camara.position).sub(pImpacto).dot(n) > 0; brasa.visible = delante; brasa.position.copy(pImpacto); brasa.scale.setScalar(esc.orb.d * (.035 + .006 * Math.sin(f * 9)));
        explosion.visible = f < 1.2 && delante; explosion.position.copy(pImpacto).addScaledVector(n, .05); explosion.scale.setScalar(.2 + f * 1.1); explosion.material.opacity = lim(1.2 - f, 0, 1);
        const c = (f % 1.4) / 1.4; onda.visible = !brasa.material.depthTest; onda.position.copy(n).multiplyScalar(RD * 1.012); onda.quaternion.setFromUnitVectors(V(0, 0, 1), n); onda.scale.setScalar(.05 + c * esc.orb.d * .09); onda.material.opacity = (1 - c) * (f < 7 ? 1 : .35);
        escombros.visible = f < 2.2; if (escombros.visible) { for (let i = 0; i < NE; i++) { eVel[i].addScaledVector(n, -dt * .55); eP[i * 3] += eVel[i].x * dt; eP[i * 3 + 1] += eVel[i].y * dt; eP[i * 3 + 2] += eVel[i].z * dt; } eG2.attributes.position.needsUpdate = true; escombros.material.opacity = lim(1 - f / 2.2, 0, 1); }
      }
    }
  };
}
