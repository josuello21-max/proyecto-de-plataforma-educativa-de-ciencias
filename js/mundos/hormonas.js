// Sistema endocrino en una silueta de cristal vestida: las glándulas liberan mensajeros que viajan por la sangre
// y, muy ampliados, encajan como llaves en los receptores de una célula.
import { azar, ruido, fbm, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, fmt, suave, organico, texturaPunto, instancias, lienzo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { PAR, PUBERTAD, estatura, etapaDe, crearHormonas, ponerEdad, comer, ejercitar, asustar, pasoHormonas } from '../modelos/hormonas.js';

const MIN_POR_S = 3;                       // minutos simulados por segundo de pantalla
const PISO = -5, ALTO_ADULTO = 10, CM = 171;
const COL = { insulina: 0x35e0c8, glucagon: 0xff9a2e, adrenalina: 0xff3d5a, melatonina: 0x9a72ff, crecimiento: 0x7dee55, sexuales: 0xff77d0, glucosa: 0xfff6d8 };

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(61), Y = V(0, 1, 0);
  escena.background = C(0x06101c); escena.add(fondo(0x050b16, 0x14324e, 0x321a48, .9));
  escena.environment = esc.entorno({ arriba: 0xa8c4dc, abajo: 0x2a1418, luces: [[5, 7, 9, 6, 5, 0xfff1e6, 15], [-9, 3, 3, 3, 8, 0x6ac8ff, 8], [8, -2, -5, 6, 3, 0xc07aff, 6]], fuerza: .5 }); escena.environmentIntensity = .75;
  const L = new THREE.DirectionalLight(0xfff0e2, 2.4); L.position.set(3.5, 7, 9); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -6, right: 6, top: 8, bottom: -7, near: 2, far: 28 }); L.shadow.bias = -.0008; L.shadow.normalBias = .04;
  const contra = new THREE.DirectionalLight(0x5ab8ff, 1.5); contra.position.set(-6, 4, -6); const hemi = new THREE.HemisphereLight(0xbfdcff, 0x3a1a18, .4); escena.add(L, contra, hemi);
  esc.bloom.strength = .34; esc.bloom.threshold = 1.02; esc.fin.uniforms.uVin.value = .68; esc.dof.uniforms.uAp.value = .2;

  const cuerpo = new THREE.Group(), celula = new THREE.Group(); celula.position.x = 40; escena.add(cuerpo, celula);
  const figura = new THREE.Group(); cuerpo.add(figura);
  const uT = { value: 0 }, uLegK = { value: 1 }, uHeadK = { value: 1 };
  const curva = p => new THREE.CatmullRomCurve3(p.map(q => q.isVector3 ? q : V(...q)), false, 'centripetal');

  // ═════ Proporciones por edad (en coordenadas de la figura adulta: pies en 0, coronilla en 10) ═════
  let legK = 1, headK = 1, escala = 1, piso = 0;
  const NUCA = 8.35;
  /** Punto del adulto llevado a las proporciones de la edad. */
  function loc(p, o = V()) {
    o.set(p[0], p[1], p[2]);
    if (o.y < 5) o.y = 5 - (5 - o.y) * legK;
    else if (o.y > NUCA) { const k = mez(1, headK, suave(NUCA, NUCA + .3, o.y)); o.x *= k; o.z *= k; o.y = NUCA + (o.y - NUCA) * k; }
    return o;
  }
  const mundo = (p, o = V()) => loc(p, o).multiplyScalar(escala).add(figura.position);

  // ═════ Silueta de cristal con camiseta y pantaloneta ═════
  const figF = (x, y, z) => {
    const ax = Math.abs(x);
    let d = elip(x, y, z, 0, 9.33, -.02, .56, .68, .6);                              // cráneo
    d = smin(d, elip(x, y, z, 0, 8.97, .13, .42, .4, .42), .24);                     // mandíbula
    d = smin(d, elip(x, y, z, 0, 9.16, .57, .07, .12, .1), .07);                     // nariz
    d = smin(d, elip(ax, y, z, .56, 9.2, -.06, .08, .17, .12), .05);
    d = smin(d, caps(x, y, z, [0, 8.85, -.08], [0, 7.9, -.08], .29, .34), .16);      // cuello
    let t = elip(x, y, z, 0, 7.15, -.05, 1.08, .92, .62);                            // tórax
    t = smin(t, elip(x, y, z, 0, 6.05, -.04, .84, .92, .54), .45);                   // abdomen
    t = smin(t, elip(x, y, z, 0, 5.2, -.06, .98, .72, .6), .4);                      // cadera
    t = smin(t, caps(ax, y, z, [.1, 7.9, -.1], [1.16, 7.7, -.1], .3, .34), .3);      // hombros
    d = smin(d, t, .22);
    d = smin(d, caps(ax, y, z, [1.28, 7.62, -.1], [1.62, 6.25, -.08], .31, .23), .14);
    d = smin(d, caps(ax, y, z, [1.62, 6.25, -.08], [1.93, 4.88, .06], .22, .14), .08);
    d = smin(d, elip(ax, y, z, 2.01, 4.5, .1, .15, .34, .1), .12);                   // manos
    d = smin(d, caps(ax, y, z, [2.0, 4.72, .14], [2.13, 4.42, .28], .06, .045), .06);
    let pierna = caps(ax, y, z, [.47, 5.0, -.06], [.56, 2.72, -.02], .48, .29);
    pierna = smin(pierna, caps(ax, y, z, [.56, 2.72, -.02], [.6, .38, -.1], .29, .16), .12);
    pierna = smin(pierna, elip(ax, y, z, .56, 1.95, -.17, .26, .55, .25), .18);
    pierna = smin(pierna, caps(ax, y, z, [.6, .19, -.16], [.66, .16, .38], .19, .16), .14);
    return smin(d, pierna, .17);
  };
  const piel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLegK, uHeadK, uT },
    vertexShader: `varying vec3 n,v,p;uniform float uLegK,uHeadK;void main(){p=position;vec3 q=position;
      if(q.y<5.)q.y=5.-(5.-q.y)*uLegK;else if(q.y>${NUCA}){float k=mix(1.,uHeadK,smoothstep(${NUCA},${NUCA + .3},q.y));q.xz*=k;q.y=${NUCA}+(q.y-${NUCA})*k;}
      vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 n,v,p;uniform float uT;
    void main(){vec3 N=normalize(n),E=normalize(v);if(!gl_FrontFacing)discard;float f=1.-abs(dot(N,E));float b=pow(f,2.4);float ax=abs(p.x);
      float brazo=step(1.22+max(0.,7.-p.y)*.16,ax)*step(4.,p.y);
      float cuello=length(vec2(p.x,(p.y-8.42)*1.6));
      float camisa=(1.-brazo)*step(5.12,p.y)*step(p.y,8.2)*step(.42,cuello)+brazo*step(6.75,p.y)*step(p.y,8.1);
      float short_=(1.-brazo)*step(3.45,p.y)*step(p.y,5.12);
      float zap=step(p.y,.42);
      vec3 c=mix(vec3(.12,.4,.6),vec3(.6,1.,1.2),b);float a=.07+b*.66;
      vec3 tela=vec3(0.);float k=0.;
      if(camisa>.5){tela=vec3(.26,.24,.74);k=1.;}if(short_>.5){tela=vec3(.07,.46,.5);k=1.;}if(zap>.5){tela=vec3(.5,.2,.5);k=1.;}
      if(k>0.){float pl=.85+.3*sin(p.x*9.+sin(p.y*3.)*2.)*sin(p.y*2.3);c=mix(tela*pl,mix(tela,vec3(.75,.85,1.2),.65),b);a=.13+b*.6;}
      float h=min(abs(p.y-5.12),abs(p.y-3.45))*(1.-brazo)+brazo*9.;h=min(h,mix(9.,abs(p.y-6.75),brazo));h=min(h,mix(abs(cuello-.42)*.7+step(p.y,7.9)*9.,9.,brazo));h=min(h,abs(p.y-.42));
      float dob=smoothstep(.04,.012,h);c+=vec3(.35,.6,.9)*dob;a=max(a,dob*.55);
      gl_FragColor=vec4(c,a);}` });
  const silueta = new THREE.Mesh(mallaSDF(figF, [-2.35, -.1, -.85], [2.35, 10.15, .85], .062), piel); silueta.renderOrder = 8; silueta.frustumCulled = false; figura.add(silueta);

  // ═════ Órganos ═════
  const organos = [];   // {g, base, cabeza}
  function grupo(id, base, cabeza = false) { const g = new THREE.Group(); g.userData = { id }; figura.add(g); organos.push({ g, base, cabeza }); return g; }
  function malla(g, f, min, max, paso, mat, id = g.userData.id) { const c = organos.find(o => o.g === g).base; const m = new THREE.Mesh(mallaSDF(f, min, max, paso), mat); m.userData.id = id; m.castShadow = true; g.add(m); return m; }

  // Encéfalo translúcido, hipotálamo, hipófisis y pineal
  const cerebro = grupo(null, [0, 9.38, -.08], true);
  const surcos = (x, y, z) => { const n = Math.abs(ruido(x * 7.5, y * 7.5, z * 7.5) + .5 * ruido(x * 13, y * 13, z * 13)); return suave(0, .28, n) * .035; };
  const encF = (x, y, z) => { let d = elip(x, y, z, 0, .04, -.02, .46, .38, .5); d = smax(d, -elip(x, y, z, 0, -.34, .14, .5, .25, .4), .1); d = smin(d, elip(x, y, z, 0, -.24, -.28, .25, .15, .19), .06); d = smin(d, caps(x, y, z, [0, -.05, -.06], [0, -.6, -.14], .11, .08), .08); return d - surcos(x, y, z) + .02 + Math.max(0, .02 - Math.abs(x)) * 2 * (y > .1 ? 1 : 0); };
  malla(cerebro, encF, [-.55, -.72, -.62], [.55, .5, .56], .024, organico(0xb97a9a, { borde: 0xffd0e8, fb: .65, opaco: .24, rug: .35 }), null);
  const hipo = grupo('hipofisis', [0, 9.16, .1], true);
  const hipM = organico(0xffb347, { borde: 0xfff0b0, fb: .8, brillo: .35, rug: .3 });
  for (const [x, r] of [[-.042, .075], [.05, .062]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), hipM); m.position.set(x, x < 0 ? 0 : -.008, 0); m.userData.id = 'hipofisis'; hipo.add(m); }
  { const t = new THREE.Mesh(new THREE.TubeGeometry(curva([[0, .04, 0], [0, .11, -.04], [0, .17, -.07]]), 16, .022, 8), hipM); t.userData.id = 'hipofisis'; hipo.add(t); }
  const pineal = grupo('hipofisis', [0, 9.3, -.18], true);
  const pinM = organico(0x9a72ff, { borde: 0xe0d0ff, fb: .8, brillo: .25 }); { const m = new THREE.Mesh(new THREE.SphereGeometry(.052, 16, 12).scale(1, .8, 1.3), pinM); pineal.add(m); }

  // Tiroides en forma de mariposa, delante de la tráquea
  const tiro = grupo('tiroides', [0, 8.28, .17]);
  const tiroF = (x, y, z) => { const ax = Math.abs(x), zc = z + x * x * 1.6; let d = caps(ax, y, zc, [.16, -.1, 0], [.21, .17, -.03], .115, .06); d = smin(d, caps(x, y, zc, [-.12, -.07, .02], [.12, -.07, .02], .045), .07); return d - ruido(x * 22, y * 22, z * 22) * .012; };
  malla(tiro, tiroF, [-.4, -.28, -.35], [.4, .3, .16], .016, organico(0xd2453a, { borde: 0xffb090, fb: .55, brillo: .14, relieve: .01, escala: 30 }));
  const traquea = new THREE.Group(); tiro.add(traquea);
  { const tm = organico(0x9ab8c8, { borde: 0xe8ffff, fb: .6, opaco: .35 }); for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 8, 24, 5).rotateX(Math.PI / 2).rotateY(2.2), tm); t.position.set(0, .22 - i * .1, -.14); traquea.add(t); } }

  // Corazón que late
  const cora = grupo(null, [.12, 7.0, .02]);
  const corF = (x, y, z) => {
    let d = caps(x, y, z, [.12, -.25, .05], [-.04, .06, 0], .09, .25);          // ventrículos, con la punta hacia la izquierda del cuerpo
    d = smin(d, elip(x, y, z, -.14, .15, -.02, .17, .16, .16), .07); d = smin(d, elip(x, y, z, .13, .17, -.07, .13, .13, .13), .07);
    d += .018 * suave(.035, 0, Math.abs(x - .045 + (y + .03) * .45)) * suave(.14, .06, y);   // surco entre ventrículos
    return d;
  };
  const corM = organico(0xb8242c, { borde: 0xff9080, fb: .5, brillo: .08, rug: .3, relieve: .012, escala: 16 }); const corazon = malla(cora, corF, [-.4, -.4, -.3], [.4, .4, .3], .018, corM, null);
  { const t = (pts, r, m) => cora.add(new THREE.Mesh(new THREE.TubeGeometry(curva(pts), 30, r, 10), m));
    t([[-.04, .15, -.04], [.0, .36, -.03], [-.06, .44, -.09], [-.13, .34, -.17]], .06, corM);                 // aorta
    t([[.02, .08, .14], [.08, .27, .11], [.17, .34, .0]], .055, organico(0x4660b8, { borde: 0xa8c0ff, fb: .5 }));  // tronco pulmonar
    t([[-.19, .18, -.04], [-.21, .42, -.08]], .048, organico(0x4660b8, { borde: 0xa8c0ff, fb: .5 }));          // vena cava
    const am = organico(0xffb070, { borde: 0xffe0b0, fb: .4 }); t([[-.02, .14, .2], [.04, .02, .235], [.09, -.12, .19], [.12, -.23, .12]], .011, am); t([[.0, .11, .21], [-.1, .06, .2], [-.18, .05, .12]], .01, am); }

  // Hígado (almacén de glucosa), estómago tenue, páncreas
  const higG = grupo('pancreas', [-.28, 6.28, .02]);
  const higF = (x, y, z) => { let d = elip(x, y, z, -.22, .02, 0, .46, .37, .33); d = smin(d, caps(x, y, z, [-.15, .14, .04], [.54, .16, .08], .2, .045), .2); d = smax(d, -(x * .52 + y + .2) / 1.13, .06); return d + Math.max(0, .02 - Math.abs(x - .02 + y * .15)) * (z > .1 ? 1 : 0); };
  const higM = organico(0x8a2e26, { borde: 0xe8806a, fb: .5, opaco: .6, brillo: .05 }); malla(higG, higF, [-.75, -.42, -.4], [.8, .45, .4], .03, higM, null);
  const panc = grupo('pancreas', [.12, 5.86, .06]);
  const panF = (x, y, z) => { let d = elip(x, y, z, -.3, -.07, .02, .17, .18, .11); d = smin(d, caps(x, y, z, [-.24, .0, 0], [.08, .03, -.03], .11, .095), .1); d = smin(d, caps(x, y, z, [.08, .03, -.03], [.52, .2, -.1], .095, .045), .07); return d - ruido(x * 17, y * 17, z * 17) * .022; };
  const panM = organico(0xeeb54e, { borde: 0xfff0a8, fb: .55, brillo: .16, rug: .45, relieve: .012, escala: 24 }); malla(panc, panF, [-.55, -.34, -.24], [.65, .34, .2], .017, panM);

  // Riñones (tenues) con las suprarrenales encima
  const rinM = organico(0x8a3a4a, { borde: 0xffa0a8, fb: .55, opaco: .38 }), supM = organico(0xf0c030, { borde: 0xfff8b0, fb: .65, brillo: .3, relieve: .012, escala: 22 });
  const supF = s => (x, y, z) => { const c = Math.cos(s * .45), sn = Math.sin(s * .45), u = x * c - y * sn, w = x * sn + y * c; let d = elip(u, w, z, 0, .03, 0, .18, .12, .09); d = smax(d, -elip(u, w, z, 0, -.13, 0, .19, .13, .2), .04); return d - ruido(x * 25, y * 25, z * 25) * .012; };
  const supras = [-1, 1].map(s => {
    const r = grupo(null, [s * .56, 5.67, -.2]);
    const rf = (x, y, z) => smax(elip(x, y, z, 0, 0, 0, .2, .32, .14), -elip(x, y, z, -s * .22, 0, 0, .13, .13, .2), .08);
    const m = malla(r, rf, [-.25, -.36, -.18], [.25, .36, .18], .022, rinM, null); m.rotation.z = s * .18;
    const g = grupo('suprarrenal', [s * .52, 6.03, -.17]); malla(g, supF(s), [-.26, -.2, -.14], [.26, .22, .14], .013, supM);
    return g;
  });

  // ═════ Vasos sanguíneos (árbol arterial simplificado) ═════
  const VASOS = {
    aorta: [[.12, 7.25, -.05], [.1, 7.55, -.1], [-.03, 7.62, -.22], [-.1, 7.3, -.3], [-.04, 6.4, -.25], [0, 5.5, -.15], [0, 5.25, -.1]],
    cabeza: [[.1, 7.5, -.1], [.14, 7.95, -.08], [.17, 8.5, .0], [.15, 8.9, .04], [.06, 9.12, .1], [.16, 9.5, .05], [0, 9.7, 0]],
    cabeza2: [[.05, 7.55, -.15], [-.14, 7.95, -.1], [-.17, 8.5, .0], [-.15, 8.9, .0], [-.17, 9.3, -.15], [0, 9.3, -.22]],
    brazoD: [[.08, 7.55, -.15], [.6, 7.72, -.12], [1.2, 7.6, -.1], [1.46, 6.9, -.07], [1.64, 6.2, -.04], [1.93, 5.0, .08], [2.02, 4.5, .12]],
    brazoI: [[-.05, 7.55, -.2], [-.6, 7.72, -.12], [-1.2, 7.6, -.1], [-1.46, 6.9, -.07], [-1.64, 6.2, -.04], [-1.93, 5.0, .08], [-2.02, 4.5, .12]],
    piernaD: [[0, 5.25, -.1], [.3, 4.95, -.02], [.47, 4.3, .04], [.55, 2.72, .02], [.57, 1.6, -.02], [.6, .45, -.05], [.65, .16, .25]],
    piernaI: [[0, 5.25, -.1], [-.3, 4.95, -.02], [-.47, 4.3, .04], [-.55, 2.72, .02], [-.57, 1.6, -.02], [-.6, .45, -.05], [-.65, .16, .25]]
  };
  const vasoM = organico(0xc22636, { borde: 0xff8a80, fb: .55, opaco: .5, brillo: .1 });
  let vasos = [];
  function formarVasos() {
    for (const m of vasos) { figura.remove(m); m.geometry.dispose(); }
    vasos = Object.entries(VASOS).map(([k, pts]) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curva(pts.map(p => loc(p))), 70, k === 'aorta' ? .055 : .027, 7), vasoM); m.renderOrder = 2; figura.add(m); return m; });
  }

  // ═════ Mensajeros viajando: formas propias para cada hormona ═════
  const poli = (pts, prof, bisel = .06) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * .6, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, -prof / 2); return g; };
  const estrella = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, r = i % 2 ? r2 : r1; return [Math.sin(a) * r, Math.cos(a) * r]; });
  const FORMAS = {
    insulina: poli([[-1, 0], [0, -1], [1, 0], [0, .6]], .6, .12), glucagon: poli([[-.8, -.75], [.8, -.75], [.8, .7], [-.8, .7]], .6, .12),
    adrenalina: poli(estrella(5, 1.15, .5), .6, .1), melatonina: poli([...Array.from({ length: 13 }, (_, i) => { const a = .6 + i / 12 * 5.1; return [Math.cos(a), Math.sin(a)]; }), ...Array.from({ length: 9 }, (_, i) => { const a = 5.2 - i / 8 * 4.1; return [.42 + Math.cos(a) * .68, Math.sin(a) * .68]; })], .5, .08),
    crecimiento: new THREE.DodecahedronGeometry(1), sexuales: new THREE.TorusGeometry(.72, .34, 10, 18), glucosa: poli(estrella(6, 1, 1).filter((_, i) => i % 2 === 0), .55, .1)
  };
  const matM = k => { const c = C(COL[k]); return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k === 'glucosa' ? .45 : .8, roughness: .3 }); };
  const RUTAS = {   // [desde la glándula, por la sangre, hasta el tejido diana]
    insulina: [[[.15, 5.86, .15], [0, 6.1, -.1], [-.3, 6.28, .2]], [[.15, 5.86, .15], [0, 5.5, -.1], [.3, 4.95, 0], [.47, 4.3, .05], [.55, 3.2, .1]], [[.15, 5.86, .15], [0, 6.5, -.22], [.05, 7.55, -.15], [.6, 7.72, -.1], [1.3, 7.4, -.05], [1.5, 6.8, .1]], [[.15, 5.86, .15], [0, 5.5, -.1], [-.3, 4.95, 0], [-.48, 4.1, .1]]],
    glucagon: [[[.12, 5.86, .15], [-.1, 6.0, .25], [-.45, 6.25, .25]], [[.0, 5.86, .15], [-.2, 6.25, .3], [-.62, 6.35, .2]]],
    adrenalina: [-1, 1].flatMap(s => [[[s * .52, 6.03, -.05], [s * .1, 6.4, -.2], [0, 7.2, -.25], [.12, 7.0, .2]], [[s * .52, 6.03, -.05], [0, 6.6, -.22], [0, 7.6, -.2], [s * .6, 7.72, -.1], [s * 1.4, 7, -.05], [s * 1.75, 5.7, .05]], [[s * .52, 6.03, -.05], [0, 5.5, -.12], [s * .4, 4.6, 0], [s * .55, 2.72, .05]], [[s * .52, 6.03, -.05], [0, 7, -.25], [s * .16, 8.4, 0], [s * .12, 9.0, .05], [0, 9.5, .1]]]),
    melatonina: [[[0, 9.3, -.18], [.15, 9.05, -.1], [.17, 8.4, 0], [.12, 7.6, -.1], [.12, 7.05, .15]], [[0, 9.3, -.18], [-.15, 9.5, 0], [0, 9.65, .1], [.28, 9.42, .15]], [[0, 9.3, -.18], [-.16, 8.6, 0], [-.05, 7.55, -.2], [-.04, 6.2, -.2], [-.4, 6.28, .2]]],
    crecimiento: [1, -1].flatMap(s => [[[0, 9.16, .1], [s * .15, 8.6, .02], [s * .06, 7.55, -.15], [0, 6, -.2], [s * .3, 4.95, 0], [s * .55, 2.72, .05], [s * .58, 1.3, 0]], [[0, 9.16, .1], [s * .15, 8.6, .02], [s * .6, 7.72, -.1], [s * 1.46, 6.9, -.05], [s * 1.93, 5, .08]]]),
    sexuales: [[[0, 9.16, .1], [.15, 8.7, .02], [.1, 7.55, -.15], [-.04, 6.4, -.22], [0, 5.25, -.05]], [[0, 5.25, -.05], [-.1, 6, -.2], [-.05, 7.55, -.2], [-.16, 8.5, 0], [0, 9.3, -.1]]],
    glucosa: [[[.25, 6.05, .25], [0, 5.9, .1], [-.2, 6.25, .15], [-.1, 6.9, -.1], [.12, 7.05, .1]], [[.12, 7.05, .1], [.16, 8.5, 0], [.15, 8.9, .04], [.05, 9.45, .1]], [[.12, 7.05, .1], [0, 6.2, -.22], [.3, 4.95, 0], [.47, 4.3, .05], [.55, 2.4, .05]], [[.12, 7.05, .1], [0, 6.2, -.22], [-.3, 4.95, 0], [-.47, 4.3, .05], [-.55, 2.4, .05]], [[.12, 7.05, .1], [.6, 7.72, -.1], [1.46, 6.9, -.05], [1.93, 5, .08]], [[.12, 7.05, .1], [-.6, 7.72, -.1], [-1.46, 6.9, -.05], [-1.93, 5, .08]]]
  };
  const NM = { insulina: 44, glucagon: 30, adrenalina: 56, melatonina: 36, crecimiento: 36, sexuales: 44, glucosa: 110 };
  const TAM = { insulina: .075, glucagon: .072, adrenalina: .078, melatonina: .06, crecimiento: .062, sexuales: .068, glucosa: .042 };
  const mens = Object.fromEntries(Object.keys(RUTAS).map(k => {
    const im = new THREE.InstancedMesh(FORMAS[k], matM(k), NM[k]); im.frustumCulled = false; im.renderOrder = 5; figura.add(im);
    return [k, { im, curvas: [], d: Array.from({ length: NM[k] }, (_, i) => ({ u: R(), v: .8 + R() * .4, o: [R() - .5, R() - .5, R() - .5], g: R() * 6 })) }];
  }));
  const formarRutas = () => { for (const k in RUTAS) mens[k].curvas = RUTAS[k].map(p => curva(p.map(q => loc(q)))); };

  // Resplandores de cada glándula
  const resplandor = (color, tam) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); s.renderOrder = 9; figura.add(s); return { s, tam }; };
  const GLOW = { hipo: [resplandor(0xffb347, .8), [0, 9.16, .15]], pineal: [resplandor(COL.melatonina, .8), [0, 9.3, -.15]], tiro: [resplandor(0xff6a50, .9), [0, 8.28, .25]], panc: [resplandor(0xffc860, 1.5), [.12, 5.88, .15]], supD: [resplandor(0xffe050, .8), [.52, 6.05, -.05]], supI: [resplandor(0xffe050, .8), [-.52, 6.05, -.05]], cora: [resplandor(0xff3040, 1.3), [.12, 7.0, .2]], mus: [resplandor(0x60c8ff, 1.1), [1.5, 6.75, .15]] };
  const glow = (k, a) => { GLOW[k][0].s.material.opacity = lim(a, 0, .8); };
  // Marca del receptor (un músculo del brazo)
  const marca = new THREE.Mesh(new THREE.TorusGeometry(.3, .018, 8, 48), new THREE.MeshBasicMaterial({ color: 0x8adfff, transparent: true, opacity: .8 })); marca.userData.id = 'receptor'; figura.add(marca);
  const tocaMusculo = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); tocaMusculo.userData.id = 'receptor'; figura.add(tocaMusculo);

  // ═════ Plataforma y tallímetro ═════
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, .3, 80), new THREE.MeshPhysicalMaterial({ color: 0x14243c, roughness: .22, metalness: .5, clearcoat: 1 })); plat.position.y = PISO - .16; plat.receiveShadow = true; cuerpo.add(plat);
  for (const [r, g, o] of [[2.68, .025, 1], [1.9, .01, .5], [1.1, .008, .3]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, g, 8, 120).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ab8e8).multiplyScalar(o) })); t.position.y = PISO + .005; cuerpo.add(t); }
  const u = ALTO_ADULTO / CM;   // unidades de escena por centímetro
  const regla = new THREE.Group(); regla.position.set(-3.1, PISO, -.3); cuerpo.add(regla);
  const marcoM = new THREE.MeshStandardMaterial({ color: 0x9fd8f0, emissive: 0x2a6a90, emissiveIntensity: .8, roughness: .4 });
  { const barra = new THREE.Mesh(new THREE.BoxGeometry(.035, 180 * u, .035), marcoM); barra.position.y = 90 * u; regla.add(barra);
    regla.add(instancias(new THREE.BoxGeometry(1, .018, .02), marcoM, 19, i => { const w = i % 5 === 0 ? .3 : .16; return matriz(w / 2, i * 10 * u, 0, 0, 0, 0, w, 1, 1); }, { sombra: false }));
    for (const cm of [50, 100, 150]) { const s = cartel(`${cm}`, 44); s.position.set(-.55, cm * u, 0); s.scale.set(1.5, .375, 1); regla.add(s); } }
  function cartel(txt, px = 52, color = '#bfe8ff', contorno = false) { const t = lienzo(256, 64, g => { g.font = `700 ${px}px Figtree, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(4,10,20,.85)'; if (contorno) g.strokeText(txt, 128, 34); g.fillStyle = color; g.fillText(txt, 128, 34); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.userData.t = t; return s; }
  const tope = new THREE.Mesh(new THREE.BoxGeometry(1, .022, .022), new THREE.MeshBasicMaterial({ color: 0xffd080 })); cuerpo.add(tope);
  const rotEst = cartel('138 cm', 50, '#ffe0a8'); rotEst.scale.set(1.5, .375, 1); cuerpo.add(rotEst);
  let textoEst = '';
  const motas = polvo(260, [14, 12, 8], 0x9fd8ff, .028, .35); motas.position.y = -6; cuerpo.add(motas);

  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0x2a78b8, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); aura.position.set(0, -.6, -5); aura.scale.set(11, 17, 1); cuerpo.add(aura);

  // ═════ Célula: membrana, receptores con forma de cerradura y transportador de glucosa ═════
  const fosfo = organico(0x5a86c8, { borde: 0xc8e0ff, fb: .5, rug: .35 }), colaM = organico(0xd8b878, { borde: 0xfff0c0, fb: .3, rug: .6 });
  const HUECOS = [[-3.1, .8], [0, .8], [3.1, .8], [-1.55, .55]];
  const libre = (x, z) => !(z > -1.2 && HUECOS.some(([hx, w]) => Math.abs(x - hx) < w));
  { const cab = [], col = [];
    for (let i = 0; i < 82; i++) for (let j = 0; j < 17; j++) { const x = -10 + i * .246 + (j % 2) * .12 + (R() - .5) * .05, z = .35 - j * .3 + (R() - .5) * .08, o = Math.sin(x * .6 + z * .5) * .1; if (!libre(x, z)) continue; for (const s of [1, -1]) { cab.push([x, o + s * .52, z]); col.push([x - .045, o + s * .25, z], [x + .045, o + s * .25, z]); } }
    celula.add(instancias(new THREE.IcosahedronGeometry(.134, 1), fosfo, cab.length, i => matriz(...cab[i]), { sombra: false }));
    celula.add(instancias(new THREE.CylinderGeometry(.027, .027, .42, 5), colaM, col.length, i => matriz(...col[i], 0, 0, Math.sin(i * 3.7) * .14), { sombra: false })); }
  const citoplasma = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float a=smoothstep(1.,.75,u.y)*.55*smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);gl_FragColor=vec4(mix(vec3(.05,.015,.03),vec3(.26,.09,.1),u.y),a*smoothstep(0.,.5,u.y));}' })); citoplasma.position.set(0, -9.6, -7); celula.add(citoplasma);
  // organelos del interior, desenfocados
  { const om = organico(0xb85a48, { borde: 0xffb890, fb: .8, opaco: .34 }), cr = organico(0xe09060, { borde: 0xffd8a8, fb: .5 });
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(.36, .9, 8, 20), om); m.rotation.z = Math.PI / 2; g.add(m); const pts = []; for (let k = 0; k <= 40; k++) { const q = k / 40; pts.push(V(-.65 + q * 1.3, Math.sin(q * 34) * .23, Math.cos(q * 17) * .05)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(curva(pts), 160, .04, 6), cr)); g.position.set((i - 4) * 1.9 + R(), -2.7 - (i % 3) * .8, -1.6 - R() * 3); g.rotation.set(R() - .5, R() - .5, R() - .5); celula.add(g); } }
  // Perfil de cada cerradura (de izquierda a derecha, por debajo). La llave es ese perfil más su tapa.
  const R0 = .42;
  const LLAVES = {
    insulina: { abajo: [[-1, 0], [0, -1], [1, 0]], arriba: [[.6, .3], [-.6, .3]] },
    glucagon: { abajo: [[-.82, 0], [-.82, -.8], [.82, -.8], [.82, 0]], arriba: [[.82, .62], [-.82, .62]] },
    adrenalina: { abajo: Array.from({ length: 15 }, (_, i) => { const a = Math.PI + i / 14 * Math.PI; return [Math.cos(a) * .95, Math.sin(a) * .95]; }), arriba: [[.62, .22], [.72, .85], [.24, .38], [0, 1], [-.24, .38], [-.72, .85], [-.62, .22]] }
  };
  const formaLlave = k => poli([...LLAVES[k].abajo, ...LLAVES[k].arriba].map(([x, y]) => [x * R0 * .93, y * R0 * .93]), .34, .04);
  const llaveG = Object.fromEntries(Object.keys(LLAVES).map(k => [k, formaLlave(k)]));
  const NOMBRE = { insulina: 'insulina', glucagon: 'glucagón', adrenalina: 'adrenalina' };
  const receptores = ['insulina', 'glucagon', 'adrenalina'].map((k, i) => {
    const x = [-3.1, 0, 3.1][i], g = new THREE.Group(); g.position.set(x, 0, -.05); g.userData.id = 'receptor'; celula.add(g);
    const m = organico(COL[k], { borde: 0xffffff, fb: .45, rug: .32, brillo: .03, relieve: .02, escala: 7 }); m.color.multiplyScalar(.5); m.emissive.multiplyScalar(.5);
    const abajo = LLAVES[k].abajo.map(([a, b]) => [a * R0, b * R0]);
    const copa = new THREE.Mesh(poli([[-.72, 0], ...abajo, [.72, 0], [.66, -.5], [.3, -.74], [-.3, -.74], [-.66, -.5]], .55, .05), m); copa.position.y = 1.15; copa.castShadow = true; g.add(copa);
    // hélices que atraviesan la membrana y cola dentro de la célula
    const hel = organico(COL[k], { borde: 0xffffff, fb: .35, rug: .4 }); hel.color.multiplyScalar(.38); hel.emissive.multiplyScalar(.38);
    const nh = k === 'insulina' ? 2 : 7;
    for (let h = 0; h < nh; h++) { const hx = nh === 2 ? (h ? .26 : -.26) : -.42 + h * .14, hz = nh === 2 ? 0 : (h % 2 ? .18 : -.18); const pts = []; for (let s = 0; s <= 60; s++) { const q = s / 60, a = q * 34 + h; pts.push(V(hx + Math.cos(a) * .055, .55 - q * 1.35, hz + Math.sin(a) * .055)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(curva(pts), 120, .038, 6), hel)); }
    if (k === 'insulina') for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CapsuleGeometry(.18, .35, 6, 12), hel); d.position.set(s * .3, -1.15, 0); d.rotation.z = s * .25; g.add(d); }
    else { const d = new THREE.Mesh(new THREE.SphereGeometry(.26, 20, 14).scale(1.5, .8, 1), hel); d.position.set(.15, -1.05, 0); g.add(d); }
    g.traverse(o => { o.userData.id = 'receptor'; });
    const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: COL[k], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); luz.position.set(0, 1, .45); luz.scale.setScalar(2.6); g.add(luz);
    const ondas = [0, 1, 2].map(() => { const t = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 6, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL[k], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(t); return t; });
    const llave = new THREE.Mesh(llaveG[k], matM(k)); llave.material.emissiveIntensity = .55; llave.castShadow = true; g.add(llave);
    const et = cartel(NOMBRE[k], 42, '#ffffff', true); et.position.set(0, .74, .8); et.scale.set(1.7, .425, 1); et.material.depthTest = false; et.renderOrder = 6; g.add(et);
    return { k, x, g, luz, ondas, llave, fase: i * .33, ocup: 0, sonar: false };
  });
  // Transportador de glucosa: se abre cuando la insulina está unida a su receptor
  const glutM = organico(0x5ac878, { borde: 0xd0ffd8, fb: .5, rug: .35 });
  const glut = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.2, 1.0, 8, 18), glutM); m.position.set(-1.55 + s * .22, 0, .05); m.castShadow = true; m.userData.id = 'receptor'; celula.add(m); return m; });
  // Flotantes en el líquido: llaves libres (según su nivel) y glucosas
  const flot = ['insulina', 'glucagon', 'adrenalina'].map(k => { const im = new THREE.InstancedMesh(llaveG[k], matM(k), 16); im.material.emissiveIntensity = .45; im.frustumCulled = false; celula.add(im); return { k, im, d: Array.from({ length: 16 }, () => ({ x: (R() - .5) * 13, y: 2.1 + R() * 3, z: .3 - R() * 4, f: R() * 6, t: .42 + R() * .16 })) }; });
  const glucC = new THREE.InstancedMesh(FORMAS.glucosa, matM('glucosa'), 90); glucC.frustumCulled = false; celula.add(glucC);
  const gc = Array.from({ length: 90 }, (_, i) => ({ x: (R() - .5) * 14, y: 1.9 + R() * 3.4, z: .5 - R() * 4.5, f: R() * 6, u: R() }));
  const dentro = new THREE.InstancedMesh(FORMAS.glucosa, glucC.material, 14); dentro.frustumCulled = false; celula.add(dentro);
  const pared = new THREE.Mesh(new THREE.TubeGeometry(curva([[-12, 6.2, -5], [-4, 5.6, -4.5], [4, 6, -4.8], [12, 5.5, -5]]), 60, .8, 16), organico(0x9a2438, { borde: 0xff9a90, fb: .6, opaco: .55 })); celula.add(pared);
  { const g = new THREE.SphereGeometry(.42, 24, 16).scale(1, .42, 1), m = organico(0xc82428, { borde: 0xff8a70, fb: .4 }); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(g, m); o.position.set(-9 + i * 2.25 + R(), 5.9 + (R() - .5) * .5, -4 + R() * .4); o.rotation.set(R(), R(), R() - .5); celula.add(o); } }
  const motasC = polvo(240, [20, 10, 8], 0xbfe0ff, .025, .4); motasC.position.y = -4; celula.add(motasC);
  const luzC = new THREE.DirectionalLight(0xffe8d8, 1.0); luzC.position.set(-4, 6, 8); luzC.target = celula; celula.add(luzC);

  // ═════ Estado ═════
  const val = { dormir: false, edad: 10 };
  let s = crearHormonas(10), hist = [], enCamara = 'inicio', edadVis = 0, noche = 0, golpe = { comer: 0, ejercicio: 0, susto: 0 }, faseC = 0, abierto = 0, dicho = {};
  const anotar = () => { const u = hist[hist.length - 1]; if (!u || s.minutos - u.m >= 2) { hist.push({ m: s.minutos, glucosa: s.glucosa, insulina: s.insulina, glucagon: s.glucagon, adrenalina: s.adrenalina }); if (hist.length > 130) hist.shift(); } };
  anotar();

  // Cámaras que siguen a cada glándula según la estatura
  const camaras = { inicio: { pos: [1, .6, 21.2], mira: [0, .05, 0], fov: 30 }, hipofisis: { pos: [0, 0, 0], mira: [0, 0, 0], fov: 32 }, pancreas: { pos: [0, 0, 0], mira: [0, 0, 0], fov: 34 }, suprarrenal: { pos: [0, 0, 0], mira: [0, 0, 0], fov: 34 }, tiroides: { pos: [0, 0, 0], mira: [0, 0, 0], fov: 32 }, receptor: { pos: [40.6, 2.6, 12.4], mira: [40, .35, 0], fov: 40 } };
  const MIRAS = { hipofisis: [[0, 9.24, 0], [1.1, .25, 4.4]], tiroides: [[0, 8.2, .1], [.7, .15, 3.9]], pancreas: [[0, 6.02, 0], [.7, .45, 5]], suprarrenal: [[-.34, 6.0, -.15], [-1, 1, 3.1]] };
  function formar(edad) {
    const k = lim((edad - 6) / 12, 0, 1); legK = mez(.86, 1, k); headK = mez(1.24, 1, k); uLegK.value = legK; uHeadK.value = headK;
    const pie = 5 - 5 * legK, cima = NUCA + (10 - NUCA) * headK; escala = estatura(edad) * u / (cima - pie); figura.scale.setScalar(escala); figura.position.y = PISO - pie * escala;
    for (const o of organos) { loc(o.base, o.g.position); o.g.scale.setScalar(o.cabeza ? headK : 1); }
    formarVasos(); formarRutas();
    for (const k2 in GLOW) loc(GLOW[k2][1], GLOW[k2][0].s.position);
    loc([1.5, 6.75, .2], marca.position); tocaMusculo.position.copy(marca.position);
    const alto = estatura(edad) * u; tope.position.set(-2.25, PISO + alto, -.3); tope.scale.x = 1.7; rotEst.position.set(-2.1, PISO + alto + .28, -.3);
    const txt = `${fmt(estatura(edad), 0)} cm`; if (txt !== textoEst) { textoEst = txt; const t = rotEst.userData.t, { g, c } = t.userData; g.clearRect(0, 0, c.width, c.height); g.fillText(txt, 128, 34); t.needsUpdate = true; }
    const v = V();
    for (const [c, [m, d]] of Object.entries(MIRAS)) { mundo(m, v); camaras[c].mira = [v.x, v.y, v.z]; camaras[c].pos = [v.x + d[0] * escala, v.y + d[1] * escala, v.z + d[2] * escala]; }
  }
  formar(10); edadVis = 10;

  const enMundo = p => () => { const v = mundo(p); return [v.x, v.y, v.z]; };
  const P_T = [{ id: 'hipofisis', n: 'Hipófisis', p: enMundo([.25, 9.2, .6]), cam: 'hipofisis' }, { id: 'tiroides', n: 'Tiroides', p: enMundo([-.42, 8.28, .5]), cam: 'tiroides' }, { id: 'pancreas', n: 'Páncreas', p: enMundo([.75, 5.8, .6]), cam: 'pancreas' }, { id: 'suprarrenal', n: 'Suprarrenales', p: enMundo([-.85, 6.15, .5]), cam: 'suprarrenal' }, { id: 'receptor', n: 'Receptor', p: enMundo([1.75, 6.75, .3]), cam: 'receptor' }];
  const P_C = [{ id: 'receptor', n: 'Receptor de insulina', p: [36.9, 2.25, .4], cam: 'receptor' }, { id: 'pancreas', n: 'Volver al cuerpo', p: [44.6, -1.7, .5], cam: 'inicio' }];

  const reiniciar = () => { s = crearHormonas(val.edad); s.dormir = val.dormir = false; hist = []; anotar(); golpe = { comer: 0, ejercicio: 0, susto: 0 }; };

  function dibujarMensajeros(k, nivel, dt, t, vel) {
    const m = mens[k], n = Math.round(NM[k] * lim(nivel, 0, 1)), a = V(), q = new THREE.Quaternion(), eu = new THREE.Euler(), e = V(), M = matriz(), cab = V();
    m.im.count = n; if (!n) return;
    for (let i = 0; i < n; i++) {
      const d = m.d[i], c = m.curvas[i % m.curvas.length]; d.u = (d.u + dt * vel * d.v / (1 + c.points.length * .35)) % 1;
      c.getPoint(d.u, a); const ab = Math.sin(d.u * Math.PI); a.x += d.o[0] * .16 * ab + Math.sin(t * 1.7 + d.g) * .012; a.y += d.o[1] * .16 * ab; a.z += d.o[2] * .16 + .04;
      const tam = TAM[k] * suave(0, .08, d.u) * suave(1, .9, d.u);
      m.im.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(Math.sin(t + d.g) * .6, t * 1.2 + d.g, Math.sin(t * .7 + d.g) * .5)), e.setScalar(tam)));
    }
    m.im.instanceMatrix.needsUpdate = true;
  }

  function ponerCelula(dt, t) {
    const a = V(), M = matriz(), q = new THREE.Quaternion(), eu = new THREE.Euler(), e = V();
    const NIVEL = { insulina: s.insulina, glucagon: s.glucagon, adrenalina: s.adrenalina };
    for (const r of receptores) {
      const n = NIVEL[r.k], activo = suave(.12, .45, n);
      r.fase = (r.fase + dt * (.08 + .09 * n)) % 1; const f = r.fase, largo = .3 + .42 * activo;
      // llega, encaja, se queda (más tiempo si hay mucha hormona) y se suelta
      let y, x = 0, giro = 0, unida = 0;
      if (activo < .02) { y = 2.55 + Math.sin(t * .8 + r.x) * .15; x = Math.sin(t * .4 + r.x) * .5; giro = t * .6; }
      else if (f < .22) { const k = suave(0, .22, f); y = mez(3.4, 1.15, k); x = (1 - k) * .9 * Math.sin(r.x + 1); giro = (1 - k) * 3; }
      else if (f < .22 + largo) { y = 1.15; unida = 1; }
      else { const k = suave(.22 + largo, 1, f); y = mez(1.15, 3.4, k); x = -k * .8; giro = k * 2.2; }
      r.llave.position.set(x, y, 0); r.llave.rotation.set(0, giro, giro * .4);
      if (unida && !r.sonar && enCamara === 'receptor') audio.efecto('toque'); r.sonar = !!unida;
      r.ocup += (unida - r.ocup) * Math.min(1, dt * 5);
      r.luz.material.opacity = r.ocup * .42;
      r.ondas.forEach((o, i) => { const k = (t * .55 + i / 3) % 1; o.position.y = -1.3 - k * 1.5; o.scale.setScalar(.25 + k * .9); o.material.opacity = r.ocup * (1 - k) * .7; });
    }
    abierto += (receptores[0].ocup - abierto) * Math.min(1, dt * 2.5);
    glut.forEach((g, i) => { const d = i ? 1 : -1; g.position.x = -1.55 + d * (.19 + abierto * .13); g.rotation.z = d * abierto * .13; });
    for (const fl of flot) {
      const n = Math.round(lim(NIVEL[fl.k] * 16, 1, 16)); fl.im.count = n;
      for (let i = 0; i < n; i++) { const d = fl.d[i]; a.set(((d.x + t * d.t * .6 + 13) % 13) - 6.5, d.y + Math.sin(t * .7 + d.f) * .3, d.z); fl.im.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(Math.sin(t * .5 + d.f) * .3, Math.sin(t * d.t + d.f) * .5, Math.sin(t * .3 + d.f * 2) * .6)), e.setScalar(.66))); }
      fl.im.instanceMatrix.needsUpdate = true;
    }
    const ng = Math.round(lim((s.glucosa - 55) * .9, 8, 90)); glucC.count = ng;
    for (let i = 0; i < ng; i++) { const d = gc[i]; a.set(((d.x + t * .35 + 14) % 14) - 7, d.y + Math.sin(t * .9 + d.f) * .2, d.z); glucC.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(d.f + t * .4, d.f * 2 + t * .3, 0)), e.setScalar(.12))); }
    glucC.instanceMatrix.needsUpdate = true;
    // glucosa que atraviesa el transportador: entra con insulina; sale del hígado con glucagón
    const sale = receptores[1].ocup > abierto;
    for (let i = 0; i < 14; i++) {
      const u2 = (t * .33 + i / 14) % 1, k = sale ? 1 - u2 : u2, ancho = Math.max(0, Math.abs(k - .45) - .25);
      a.set(-1.55 + Math.sin(i * 7.3) * ancho * 2.4, mez(2.4, -2.9, k), .2 + Math.cos(i * 4.1) * ancho);
      e.setScalar(Math.max(abierto, sale ? receptores[1].ocup * .8 : 0) > .25 ? .13 * suave(0, .1, u2) * suave(1, .85, u2) : 0);
      dentro.setMatrixAt(i, M.compose(a, q.setFromEuler(eu.set(t + i, t * .7, 0)), e));
    }
    dentro.instanceMatrix.needsUpdate = true;
  }

  const pct = x => fmt(x * 100, 0) + ' %';
  return {
    ambiente: 'fluido', valores: val, camaras,
    get puntos() { return enCamara === 'receptor' ? P_C : P_T; },
    controles: [{ id: 'comer', t: 'b', n: 'Comer', pri: 1 }, { id: 'ejercicio', t: 'b', n: 'Hacer ejercicio' }, { id: 'susto', t: 'b', n: 'Un susto' }, { id: 'dormir', t: 's', n: 'Dormir' }, { id: 'edad', t: 'r', n: 'Edad', min: 6, max: 20, paso: 1, u: 'años' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar', chico: 1 }],
    poner(k, v) {
      if (k === 'comer') { comer(s); golpe.comer = 1; if (val.dormir) { s.dormir = val.dormir = false; } audio.efecto('burbuja'); if (!dicho.comer) { dicho.comer = true; avisar('El reloj va rápido: cada segundo son unos 3 minutos. Mira cómo sube la glucosa y responde el páncreas.', 6); } return true; }
      if (k === 'ejercicio') { ejercitar(s); golpe.ejercicio = 1; if (val.dormir) { s.dormir = val.dormir = false; } audio.efecto('burbuja'); avisar('Los músculos gastan glucosa y el hígado repone la que falta. El corazón late más rápido.', 4); return true; }
      if (k === 'susto') { asustar(s); golpe.susto = 1; if (val.dormir) { s.dormir = val.dormir = false; } audio.efecto('error'); avisar('¡Susto! Las suprarrenales liberan adrenalina en segundos.', 3); return true; }
      if (k === 'dormir') { s.dormir = val.dormir = !!v; audio.efecto('toque'); if (v) avisar('De noche la pineal libera melatonina; en el sueño profundo la hipófisis libera más hormona de crecimiento.', 5); return true; }
      if (k === 'edad') { const e = Math.round(lim(+v, 6, 20)); val.edad = e; ponerEdad(s, e); audio.efecto('toque'); if (!dicho.edad) { dicho.edad = true; avisar(`La pubertad suele empezar entre los ${PUBERTAD.ninas[0]} y ${PUBERTAD.ninas[1]} años en las niñas y entre los ${PUBERTAD.ninos[0]} y ${PUBERTAD.ninos[1]} en los niños. Cada cuerpo tiene su ritmo.`, 7); } return; }
      if (k === 'reiniciar') { reiniciar(); audio.efecto('toque'); return true; }
    },
    estado() { return { glucosa: s.glucosa, insulina: s.insulina, glucagon: s.glucagon, adrenalina: s.adrenalina, melatonina: s.melatonina, crecimiento: s.crecimiento, sexuales: s.sexuales, edad: s.edad, pulso: s.pulso, etapa: etapaDe(s.edad), minutos: s.minutos, comidas: s.comidas, sustos: s.sustos, dormir: val.dormir }; },
    lecturas() {
      const m = Math.round(s.minutos);
      return [['Glucosa en sangre', `${fmt(s.glucosa, 0)} mg/dL`], ['Insulina · glucagón', `${pct(s.insulina)} · ${pct(s.glucagon)}`], ['Adrenalina · pulso', `${pct(s.adrenalina)} · ${fmt(s.pulso, 0)} lat/min`], ['Melatonina · crecimiento', `${pct(s.melatonina)} · ${pct(s.crecimiento)}`], ['Edad y etapa', `${s.edad} años · ${etapaDe(s.edad)} · h. sexuales ${pct(s.sexuales)}`], ['Tiempo simulado', m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`]];
    },
    grafica: {
      titulo: 'Glucosa y hormonas en el tiempo', leyenda: [['Glucosa (mg/dL)', '#fff2c8'], ['Insulina', '#35e0c8'], ['Glucagón', '#ff9a2e'], ['Adrenalina', '#ff3d5a']],
      dibujar(g, w, h) {
        const t1 = Math.max(180, s.minutos), t0 = t1 - 180, X = m => 22 + (m - t0) / 180 * (w - 26), Yg = v => h - 13 - (v - 50) / 110 * (h - 18), Yh = v => h - 13 - v * (h - 18);
        g.font = '9px Figtree,sans-serif'; g.lineWidth = 1;
        for (const v of [90, 140]) { g.strokeStyle = v === 90 ? 'rgba(160,230,190,.5)' : 'rgba(160,200,230,.2)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(22, Yg(v)); g.lineTo(w, Yg(v)); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(215,230,255,.7)'; g.fillText(v, 2, Yg(v) + 3); }
        g.fillStyle = 'rgba(215,230,255,.6)'; g.fillText('últimas 3 h', 24, h - 2);
        const pts = [...hist, s].map(q => q === s ? { ...s, m: s.minutos } : q);
        for (const [k, c, f, gr] of [['adrenalina', '#ff3d5a', Yh, 1.2], ['glucagon', '#ff9a2e', Yh, 1.4], ['insulina', '#35e0c8', Yh, 1.4], ['glucosa', '#fff2c8', Yg, 2.4]]) { g.strokeStyle = c; g.lineWidth = gr; g.beginPath(); let ini = true; for (const q of pts) { if (q.m < t0) continue; ini ? g.moveTo(X(q.m), f(q[k])) : g.lineTo(X(q.m), f(q[k])); ini = false; } g.stroke(); }
      }
    },
    alIr(c) {
      enCamara = c;
      if (c === 'receptor' && !dicho.rec) { dicho.rec = true; avisar('Vista muy ampliada y simplificada: cada hormona solo encaja en su receptor, como una llave en su cerradura. Las formas y colores son un dibujo.', 7); }
      if (c === 'hipofisis' && !dicho.hip) { dicho.hip = true; avisar('Los órganos se ven de colores y un poco agrandados para distinguirlos.', 5); }
    },
    tocar(ray) {
      if (ray.ray.origin.x > 20) { const h = ray.intersectObjects(celula.children, true).find(h => h.object.userData.id); if (h) { audio.efecto('burbuja'); return 'receptor'; } return; }
      const h = ray.intersectObjects(figura.children, true).find(h => h.object !== silueta && h.object.userData.id); if (h) { audio.efecto('burbuja'); return h.object.userData.id; }
    },
    sobre(ray) { return !!ray.intersectObjects(ray.ray.origin.x > 20 ? celula.children : figura.children, true).find(h => h.object !== silueta && h.object.userData.id); },
    foco: () => esc.orb.d - (enCamara === 'receptor' ? 0 : .2),
    tick(dt, t) {
      uT.value = t;
      pasoHormonas(s, dt * MIN_POR_S); anotar();
      const enCel = camara.position.x > 20; regla.visible = tope.visible = rotEst.visible = enCamara === 'inicio'; cuerpo.visible = camara.position.x < 30; celula.visible = enCel;
      if (s.edad !== edadVis) { edadVis += lim(s.edad - edadVis, -dt * 9, dt * 9); if (Math.abs(s.edad - edadVis) < .05) edadVis = s.edad; formar(edadVis); if (MIRAS[enCamara]) esc.ir(camaras[enCamara], true); }
      noche += ((val.dormir ? 1 : 0) - noche) * Math.min(1, dt * 1.5);
      hemi.intensity = .4 - noche * .2; L.intensity = 2.4 - noche * 1.6; contra.color.set(0x5ab8ff).lerp(C(0x6a5aff), noche); contra.intensity = 1.5 + noche;
      for (const k in golpe) golpe[k] = Math.max(0, golpe[k] - dt * .35);
      faseC = (faseC + dt * s.pulso / 60) % 1; const lat = Math.exp(-((faseC - .08) ** 2) * 220) + .5 * Math.exp(-((faseC - .3) ** 2) * 300);
      cora.scale.setScalar(1 + lat * .1);
      glow('cora', lat * (.12 + s.adrenalina * .5)); glow('panc', Math.max(0, s.insulina - .15) * .6 + Math.max(0, s.glucagon - .3) * .5 + .08);
      glow('supD', .08 + s.adrenalina * .65); glow('supI', .08 + s.adrenalina * .65); glow('pineal', s.melatonina * .55); glow('hipo', .1 + s.crecimiento * .3); glow('tiro', .16 + .04 * Math.sin(t)); glow('mus', golpe.ejercicio * .5 + Math.min(1, s.ejercicio / 10) * .3);
      marca.scale.setScalar(1 + .08 * Math.sin(t * 2.5)); marca.visible = enCamara === 'inicio';
      higM.emissiveIntensity = .05 + Math.max(0, s.glucagon - .3) * .8 + Math.max(0, s.insulina - .15) * .25;
      if (cuerpo.visible) {
        dibujarMensajeros('insulina', Math.max(0, s.insulina - .05) * 1.1, dt, t, .55 + s.pulso / 400);
        dibujarMensajeros('glucagon', Math.max(0, s.glucagon - .12) * 1.4, dt, t, .6);
        dibujarMensajeros('adrenalina', Math.max(0, s.adrenalina - .07) * 1.1, dt, t, 1.1);
        dibujarMensajeros('melatonina', Math.max(0, s.melatonina - .08), dt, t, .4);
        dibujarMensajeros('crecimiento', Math.max(0, s.crecimiento - .18) * 1.1, dt, t, .42);
        dibujarMensajeros('sexuales', s.sexuales * .9, dt, t, .42);
        dibujarMensajeros('glucosa', lim((s.glucosa - 60) / 85, .05, 1), dt, t, .35 + s.pulso / 300);
        motas.userData.u.t.value = t;
      }
      if (enCel) { ponerCelula(dt, t); motasC.userData.u.t.value = t; }
    }
  };
}
