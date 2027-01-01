// Relatividad: una nave cerca de la luz (aberración, Doppler, relojes que discrepan) y un agujero negro
// cuya lente gravitatoria se calcula en el sombreador siguiendo los rayos de luz. La física está en js/modelos/relatividad.js.
import * as THREE3 from 'three';
import { azar, lim, mez, suave, fmt, lienzo, matriz, texturaPunto, rotulo, detallar, GLSL_RUIDO } from '../motor/util.js';
import * as M from '../modelos/relatividad.js';

const TAU = Math.PI * 2;
const YAW = .58, EJE = [Math.cos(YAW), 0, -Math.sin(YAW)]; // rumbo de la nave: hacia el fondo a la derecha
const ESTRELLA_DEST = { 'Alfa Centauri': [1, .86, .55], 'Sirio': [.75, .85, 1], 'Vega': [.65, .78, 1] };

// Cielo procedural compartido por la cúpula de la nave y por la lente del agujero negro.
export const GLSL_CIELO = /* glsl */`
vec3 capaEstrellas(vec3 d,float n,float u,float s){vec3 g=d*n,i=floor(g),f=fract(g);float r=h31(i);if(r<u)return vec3(0.);
  vec3 c=vec3(h31(i+7.),h31(i+19.),h31(i+31.))*.5+.25;float k=(r-u)/(1.-u);
  return mix(vec3(1.,.78,.58),vec3(.66,.8,1.),h31(i+3.))*smoothstep(s,0.,length(f-c))*k*k*6.;}
vec3 nebulosas(vec3 d){vec3 e=normalize(vec3(.12,1.,.34));float b=dot(d,e),banda=exp(-b*b*14.);float n=fbm(d*3.4),m=fbm(d*8.+3.),o=fbm(d*6.+9.);
  vec3 c=mix(vec3(.002,.004,.012),vec3(.009,.005,.02),fbm(d*1.7));
  c+=vec3(.05,.012,.06)*smoothstep(.48,.85,fbm(d*2.3+4.))+vec3(.004,.035,.055)*smoothstep(.52,.86,fbm(d*2.9+11.));
  c+=banda*(vec3(.07,.065,.11)*smoothstep(.3,.8,n)+vec3(.22,.13,.07)*smoothstep(.5,.85,m)*banda);return c*(1.-.75*banda*banda*smoothstep(.45,.66,o));}
`;

/**
 * Agujero negro de Schwarzschild: un plano de pantalla completa que integra cada rayo de luz hacia atrás
 * (la misma ecuación de M.trazar), con disco de acreción en el plano y=centro. rs = radio en unidades de escena.
 */
export function crearLente(THREE, { rs = 1, centro = [0, 0, 0], brillo = 1 } = {}) {
  const u = { uInvP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uOjo: { value: new THREE.Vector3() }, uT: { value: 0 }, uBrillo: { value: brillo }, uPasos: { value: 120 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: /* glsl */`
      varying vec2 vP;uniform mat4 uInvP,uCam;uniform vec3 uOjo;uniform float uT,uBrillo;uniform int uPasos;
      ${GLSL_RUIDO}${GLSL_CIELO}
      vec4 disco(vec3 q,vec3 v){float r=length(q.xz);if(r<3.||r>12.5)return vec4(0.);
        float beta=sqrt(.5/(r-1.));vec3 t=normalize(vec3(-q.z,0.,q.x));float D=sqrt(1.-beta*beta)/(1.-beta*dot(t,-normalize(v)));float g=D*sqrt(1.-1./r);
        float a=atan(q.z,q.x),w=2.6*pow(r,-1.5),T=9.,n=0.;
        for(int k=0;k<2;k++){float f=fract(uT/T+float(k)*.5),aa=a-w*(f-.5)*T*2.-float(k)*2.1;vec3 c=vec3(cos(aa)*2.4,sin(aa)*2.4,r*2.3);
          n+=(vnoise(c)*.6+vnoise(c*2.7+5.)*.4)*(1.-abs(2.*f-1.));}
        float anillos=.62+.38*sin(r*5.3+vnoise(vec3(r*3.1))*6.);
        float dens=smoothstep(.22,.78,n)*anillos*smoothstep(3.,3.5,r)*smoothstep(12.5,7.5,r)+.1*smoothstep(3.,3.4,r)*smoothstep(10.,6.,r);
        float temp=pow(3./r,.75)*g;
        vec3 col=mix(vec3(.45,.05,.01),vec3(1.,.34,.05),smoothstep(.16,.45,temp));col=mix(col,vec3(1.,.72,.34),smoothstep(.45,.75,temp));col=mix(col,vec3(.95,.97,1.15),smoothstep(.75,1.25,temp));
        float I=pow(g,2.5)*pow(3./r,1.7)*5.2*uBrillo;
        return vec4(col*I*dens,clamp(dens*1.25,0.,.93));}
      void main(){vec4 qq=uInvP*vec4(vP,1.,1.);vec3 v=normalize(mat3(uCam)*(qq.xyz/qq.w)),p=uOjo;
        vec3 L=cross(p,v);float h2=dot(L,L),b=sqrt(h2);vec3 acc=vec3(0.);float al=0.;bool cae=false;
        if(b>14.){float pv=dot(p,v);vec3 hacia=-(p-pv*v)/b;v=normalize(v+hacia*(1.-pv/length(p))/b);}
        else{ for(int i=0;i<200;i++){if(i>=uPasos){cae=dot(p,v)<0.||length(p)<3.;break;}
            float r=length(p);if(r<1.03){cae=true;break;}if(r>26.&&dot(p,v)>0.)break;
            float ds=clamp((r-.8)*.16,.035,3.);if(abs(p.y)<.6&&r<13.)ds=min(ds,.9);
            float r2=r*r;v+=-.75*h2*p/(r2*r2*r)*ds;vec3 n=p+v*ds;float rn2=dot(n,n);v+=-.75*h2*n/(rn2*rn2*sqrt(rn2))*ds;
            if(p.y*n.y<0.){vec4 d=disco(mix(p,n,p.y/(p.y-n.y)),v);acc+=(1.-al)*d.rgb;al+=(1.-al)*d.a;if(al>.97)break;}
            p=n;}}
        if(!cae){vec3 d=normalize(v);vec3 c=nebulosas(d)*1.25+capaEstrellas(d,55.,.93,.22)+capaEstrellas(d,130.,.955,.3)*.55+capaEstrellas(d,260.,.95,.4)*.25;acc+=(1.-al)*c;}
        gl_FragColor=vec4(acc,1.);}`
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; m.renderOrder = -9;
  const c = new THREE.Vector3(...centro);
  /** Llamar cada cuadro: los pasos se ajustan a la resolución que aguanta el equipo. */
  m.userData.actualizar = (camara, t, escala) => { u.uInvP.value.copy(camara.projectionMatrixInverse); u.uCam.value.copy(camara.matrixWorld); u.uOjo.value.copy(camara.position).sub(c).divideScalar(rs); u.uT.value = t; u.uPasos.value = Math.round(lim(150 * escala, 80, 150)); };
  m.onBeforeRender = (r, s, cam) => { u.uInvP.value.copy(cam.projectionMatrixInverse); u.uCam.value.copy(cam.matrixWorld); };
  return m;
}

export function crear({ THREE = THREE3, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(31), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  escena.background = new THREE.Color(0x01020a);
  escena.environment = esc.entorno({ arriba: 0x33507e, abajo: 0x100a18, luces: [[8, 6, 6, 5, 3, 0xffe6c4, 12], [-9, 1, 2, 2, 7, 0x4d8dff, 9], [1, -5, -7, 9, 2, 0xff5ab0, 5]], fuerza: .6 });
  const luz = new THREE.DirectionalLight(0xffeedd, 2.4); luz.position.set(5, 6, 5); const borde = new THREE.DirectionalLight(0x6aa8ff, 2.2); borde.position.set(-6, 1, -5);
  escena.add(luz, borde, new THREE.HemisphereLight(0x7d9cd8, 0x140c1c, .5));
  esc.bloom.strength = .55; esc.bloom.radius = .65; esc.bloom.threshold = .95; esc.fin.uniforms.uVin.value = .5; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uGrano.value = .016;
  esc.lims = { phMin: .35, phMax: 2.3, dMin: 4, dMax: 34 };
  const val = { modo: 'viaje', v: .8, destino: 'Alfa Centauri', masa: 10, dist: 4 };

  const viaje = new THREE.Group(), agujero = new THREE.Group(); agujero.visible = false; escena.add(viaje, agujero);

  // ——— Cielo visto desde la nave: aberración y Doppler ———
  const uC = { uV: { value: val.v }, uT: { value: 0 }, uEje: { value: V(...EJE) } };
  const DOPPLER = /* glsl */`
    vec3 tinte(float D){return D>1.?mix(vec3(1.),vec3(.45,.68,1.5),clamp((D-1.)*.7,0.,1.)):mix(vec3(1.),vec3(1.5,.45,.2),clamp((1.-D)*1.5,0.,1.));}`;
  const domo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uC,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*190.,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 d;uniform float uV;uniform vec3 uEje;${GLSL_RUIDO}${GLSL_CIELO}${DOPPLER}
      void main(){vec3 n=normalize(d);float cp=dot(n,uEje),c=(cp-uV)/(1.-uV*cp);vec3 per=n-cp*uEje;per/=max(length(per),1e-5);vec3 r=c*uEje+per*sqrt(max(0.,1.-c*c));
        float D=sqrt(1.-uV*uV)/(1.-uV*cp);vec3 col=nebulosas(r)*tinte(D)*clamp(D*D,.12,2.2)*1.35;
        col+=vec3(.25,.4,1.)*.05*smoothstep(1.6,6.,D);gl_FragColor=vec4(col,1.);}` }));
  domo.frustumCulled = false; domo.renderOrder = -10; viaje.add(domo);
  const NE = 8000, pe = new Float32Array(NE * 3), ce = new Float32Array(NE * 3), se = new Float32Array(NE);
  for (let i = 0; i < NE; i++) { const z = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - z * z); pe.set([s * Math.cos(a), z, s * Math.sin(a)], i * 3); const k = R(); ce.set(k < .3 ? [1, .74, .52] : k < .75 ? [1, .97, .94] : [.68, .8, 1], i * 3); se[i] = .7 + R() ** 5 * 5.5; }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pe, 3)); ge.setAttribute('aC', new THREE.BufferAttribute(ce, 3)); ge.setAttribute('aS', new THREE.BufferAttribute(se, 1));
  const uE = { ...uC, uPx: { value: 1 } };
  const estrellas = new THREE.Points(ge, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uE,
    vertexShader: `attribute vec3 aC;attribute float aS;uniform float uV,uPx;uniform vec3 uEje;varying vec3 vC;${DOPPLER}
      void main(){vec3 r=position;float q=dot(r,uEje),c=(q+uV)/(1.+uV*q);vec3 per=r-q*uEje;per/=max(length(per),1e-5);vec3 o=c*uEje+per*sqrt(max(0.,1.-c*c));
        float D=(1.+uV*q)/sqrt(1.-uV*uV);vC=aC*tinte(D)*clamp(D*D,.16,1.7)*(.4+aS*.22);gl_PointSize=(1.2+aS*.65)*uPx*clamp(sqrt(D),.65,1.25);
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+o*150.,1.);}`,
    fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.08,d),1.);}' }));
  estrellas.frustumCulled = false; estrellas.renderOrder = -9; viaje.add(estrellas);

  // ——— Nave ———
  const rumbo = new THREE.Group(); rumbo.rotation.y = YAW; viaje.add(rumbo);
  const nave = new THREE.Group(), casco = new THREE.Group(); nave.add(casco); nave.scale.setScalar(1.22); rumbo.add(nave);
  const metal = (c, rug = .38, esc2 = 2.4) => detallar(new THREE.MeshStandardMaterial({ color: c, metalness: .75, roughness: rug }), { escala: esc2, color2: new THREE.Color(c).multiplyScalar(.6).getHex(), relieve: .006, contraste: .8,
    extra: 'vec3 pl=abs(fract(vObj*vec3(2.6,5.,5.))-.5);diffuseColor.rgb*=1.-.35*smoothstep(.47,.495,max(pl.x,max(pl.y,pl.z)));' });
  const blanco = metal(0x98a4ba), oscuro = metal(0x39435a, .5), naranja = metal(0xd9762e, .42);
  const perfil = [[0, -2.25], [.3, -2.25], [.42, -2.05], [.4, -1.75], [.56, -1.4], [.58, -.2], [.52, .7], [.44, 1.4], [.3, 2], [.14, 2.42], [.04, 2.62], [0, 2.66]].map(p => new THREE.Vector2(...p));
  const fus = new THREE.Mesh(new THREE.LatheGeometry(perfil, 48).rotateZ(-Math.PI / 2), blanco); casco.add(fus);
  const pieza = (geo, mat, x = 0, y = 0, z = 0, padre = casco) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m; };
  for (const [x, r, mt] of [[-1.36, .575, naranja], [.72, .525, oscuro], [1.9, .33, naranja], [-1.9, .45, oscuro]]) pieza(new THREE.TorusGeometry(r, .035, 8, 48).rotateY(Math.PI / 2), mt, x);
  const cabina = pieza(new THREE.SphereGeometry(.3, 32, 20).scale(2, .7, 1), new THREE.MeshPhysicalMaterial({ color: 0x07121f, metalness: .9, roughness: .06, clearcoat: 1, emissive: 0x1b6f9e, emissiveIntensity: .35 }), 1.25, .3, 0);
  cabina.rotation.z = -.2;
  const ventana = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, .65) });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) pieza(new THREE.SphereGeometry(.028, 8, 6).scale(1.8, 1, .5), ventana, -1.05 + i * .2, .06, s * .578);
  // anillo habitable que gira
  const anillo = new THREE.Group(); anillo.position.x = -.35; casco.add(anillo);
  anillo.add(new THREE.Mesh(new THREE.TorusGeometry(1.16, .11, 16, 72).rotateY(Math.PI / 2), blanco));
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 2.2, 10), oscuro); b.rotation.x = i * Math.PI / 4; anillo.add(b); }
  const luces = new THREE.InstancedMesh(new THREE.SphereGeometry(.024, 8, 6), ventana, 72);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; luces.setMatrixAt(i, matriz((i % 2 ? .105 : -.105), Math.cos(a) * 1.19, Math.sin(a) * 1.19)); } anillo.add(luces);
  // alas radiadoras y motores
  const ala = new THREE.Shape(); ala.moveTo(-.2, 0); ala.lineTo(.55, 0); ala.lineTo(-.5, 1.05); ala.lineTo(-.95, 1.05); ala.closePath();
  const geoAla = new THREE.ExtrudeGeometry(ala, { depth: .04, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 });
  for (const s of [-1, 1]) { const w = pieza(geoAla, oscuro, -1.25, 0, s * .35); w.rotation.x = s * Math.PI / 2; pieza(new THREE.BoxGeometry(.5, .012, .03), ventana, -1.95, 0, s * 1.38); }
  const uJ = { uT: { value: 0 }, uF: { value: 1 } };
  const llama = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: uJ,
    vertexShader: 'varying vec3 o;varying vec3 n,vw;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vw=q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 o,n,vw;uniform float uT,uF;${GLSL_RUIDO}
      void main(){float k=clamp(-o.x,0.,1.);float f=abs(dot(normalize(n),normalize(-vw)));float r=vnoise(vec3(o.x*7.+uT*9.,o.y*14.,o.z*14.));
        vec3 c=mix(vec3(1.4,2.2,3.),vec3(.2,.35,1.6),k);gl_FragColor=vec4(c*.4*pow(1.-k,1.6)*pow(f,1.5)*(.65+.5*r)*uF,1.);}` });
  const geoLlama = new THREE.CylinderGeometry(.22, .03, 1, 32, 10, true).translate(0, -.5, 0).rotateZ(-Math.PI / 2);
  const chorros = [];
  for (const [y, z, e] of [[0, 0, 1.25], [.52, .62, .7], [.52, -.62, .7], [-.52, .62, .7], [-.52, -.62, .7]]) {
    const g = new THREE.Group(); g.position.set(-2.22, y, z); casco.add(g);
    if (y || z) { pieza(new THREE.CylinderGeometry(.16, .2, .75, 24).rotateZ(-Math.PI / 2), blanco, .38, 0, 0, g); pieza(new THREE.ConeGeometry(.16, .3, 24).rotateZ(-Math.PI / 2), naranja, .9, 0, 0, g); pieza(new THREE.BoxGeometry(.3, .05, .5), oscuro, .45, -y * .45, -z * .45, g).lookAt(V(-1.8, 0, 0)); }
    pieza(new THREE.CylinderGeometry(.17 * e, .12 * e, .2, 24, 1, true).rotateZ(Math.PI / 2), oscuro, -.06, 0, 0, g);
    pieza(new THREE.CircleGeometry(.14 * e, 24).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, 1.3, 2), side: THREE.DoubleSide }), -.08, 0, 0, g);
    const f = new THREE.Mesh(geoLlama, llama); f.position.x = -.1; f.userData.e = e; g.add(f); chorros.push(f);
  }

  // Estelas de polvo que pasan junto a la nave
  const NS = 90, ps = new Float32Array(NS * 6), base = Array.from({ length: NS }, () => { const a = R() * TAU, r = 1.9 + R() * 5; return [R() * 24 - 12, Math.sin(a) * r * .7, Math.cos(a) * r - 1.5, .5 + R()]; }), cs = new Float32Array(NS * 6);
  for (let i = 0; i < NS; i++) cs.set([.4, .62, 1, 0, 0, 0], i * 6);
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(ps, 3)); gs.setAttribute('color', new THREE.BufferAttribute(cs, 3));
  const estelas = new THREE.LineSegments(gs, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); estelas.frustumCulled = false; rumbo.add(estelas);

  // Largo en reposo (contorno) y largo que mide la Tierra (la nave)
  const LARGO = 100, X0 = -3, X1 = 3.24;
  const linea = (pts, color, op = .8) => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map(p => V(...p))), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); return l; };
  const barra = (x0, x1, y, z) => [[x0, y, z], [x1, y, z], [x0, y - .09, z], [x0, y + .09, z], [x1, y - .09, z], [x1, y + .09, z]];
  rumbo.add(linea(barra(X0, X1, -1.5, .3), 0x8090b8, .55));
  const medida = linea(barra(X0, X1, -1.72, .3), new THREE.Color(1.2, 2, 2.4), 1); rumbo.add(medida);

  // Texto en un plano que mira al frente
  const cartel = (w, h, pw = 512, ph = 96) => { const t = lienzo(pw, ph, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); let ult; m.userData.poner = (txt, color = '#dfe9ff') => { if (txt === ult) return; ult = txt; const g = t.userData.g; g.clearRect(0, 0, pw, ph); g.font = `700 ${Math.round(ph * .5)}px Figtree,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 10; g.fillStyle = color; g.fillText(txt, pw / 2, ph / 2, pw - 12); t.needsUpdate = true; }; return m; };
  const cLargo = cartel(4.9, .4, 1100, 90); cLargo.position.set(0, -2.05, 1.4); cLargo.rotation.y = -.38; viaje.add(cLargo);

  // Ruta: Tierra — estrella de destino
  const RX = 4.1, RY = -2.85, ruta = new THREE.Group(); ruta.position.set(0, RY, .3); ruta.rotation.y = -.38; viaje.add(ruta);
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(.24, 48, 32), detallar(new THREE.MeshStandardMaterial({ color: 0x1c5fb0, roughness: .6, emissive: 0x0a2250 }), { escala: 9, extra: 'float ct=smoothstep(.5,.56,fbm(vObj*11.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.42,.14),ct);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(.6,.75,fbm(vObj*8.+4.)));' }));
  tierra.position.x = -RX; ruta.add(tierra);
  const destello = (color, t) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(t); return s; };
  const meta = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 20), new THREE.MeshBasicMaterial()); meta.position.x = RX; const haloMeta = destello(0xffffff, 1.1); meta.add(haloMeta); ruta.add(meta);
  ruta.add(linea([[-RX, 0, 0], [RX, 0, 0]], 0x6f86c0, .6));
  const recorrido = linea([[0, 0, 0], [1, 0, 0]], new THREE.Color(2.4, 1.5, .5), 1); recorrido.position.set(-RX, .002, 0); ruta.add(recorrido);
  const marca = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 16).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1) })); ruta.add(marca);
  const contra = linea(barra(-RX, RX, -.36, 0), new THREE.Color(1.2, 2, 2.4), .9); ruta.add(contra);
  const cDest = cartel(2, .36, 512, 92); cDest.position.set(RX, .46, 0); ruta.add(cDest);
  const cTierra = cartel(1.2, .36, 300, 90); cTierra.position.set(-RX, .46, 0); ruta.add(cTierra); cTierra.userData.poner('Tierra');
  const cRuta = cartel(5.4, .38, 1200, 84); cRuta.position.set(0, -.66, 0); ruta.add(cRuta);

  // ——— Relojes ———
  function reloj(titulo, color) {
    const t = lienzo(384, 448, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.45), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); let ult = '';
    m.userData.poner = (vueltas, txt, nombre = titulo, sub = '') => {
      const clave = `${txt}|${nombre}|${sub}|${Math.round(vueltas * 120) % 120}`; if (clave === ult) return; ult = clave;
      const g = t.userData.g, cx = 192, cy = 190, a = (vueltas % 1) * TAU - Math.PI / 2; g.clearRect(0, 0, 384, 448);
      const gr = g.createRadialGradient(cx, cy, 20, cx, cy, 168); gr.addColorStop(0, 'rgba(24,40,74,.92)'); gr.addColorStop(1, 'rgba(6,10,24,.92)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 168, 0, TAU); g.fill();
      g.lineWidth = 7; g.strokeStyle = color; g.beginPath(); g.arc(cx, cy, 168, 0, TAU); g.stroke();
      g.globalAlpha = .28; g.fillStyle = color; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 150, -Math.PI / 2, a); g.fill(); g.globalAlpha = 1;
      for (let i = 0; i < 60; i++) { const b = i / 60 * TAU, r = i % 5 ? 152 : 138; g.strokeStyle = 'rgba(220,235,255,.8)'; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); g.lineTo(cx + Math.cos(b) * 162, cy + Math.sin(b) * 162); g.stroke(); }
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128); g.stroke(); g.fillStyle = color; g.beginPath(); g.arc(cx, cy, 13, 0, TAU); g.fill();
      g.textAlign = 'center'; g.fillStyle = '#eef4ff'; g.font = '800 44px Figtree,sans-serif'; g.fillText(txt, cx, cy + 82, 250); g.font = '700 36px Figtree,sans-serif'; g.fillStyle = color; g.fillText(nombre, cx, 402, 370); g.font = '600 31px Figtree,sans-serif'; g.fillStyle = '#d5e2ff'; g.fillText(sub, cx, 440, 370); t.needsUpdate = true;
    };
    return m;
  }
  const rTierra = reloj('En la Tierra', '#ffb65c'), rNave = reloj('En la nave', '#64dcff');
  rTierra.position.set(-3.55, 2.35, -.4); rNave.position.set(3.55, 2.35, -.4); viaje.add(rTierra, rNave);

  // Agujero negro lejano (miniatura): invita a cambiar de modo
  const mini = new THREE.Group(); mini.position.set(0, 2.55, -3); viaje.add(mini);
  mini.add(new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })));
  const aroM = new THREE.Mesh(new THREE.RingGeometry(.4, .92, 64, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uC,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float uT;${GLSL_RUIDO}void main(){float r=length(p),a=atan(p.y,p.x)-uT*.7;float n=vnoise(vec3(cos(a)*3.,sin(a)*3.,r*14.));float k=smoothstep(.92,.5,r)*smoothstep(.4,.45,r);gl_FragColor=vec4(mix(vec3(1.,.3,.05),vec3(2.4,1.8,1.1),smoothstep(.7,.42,r))*k*(.35+n)*(1.-.5*p.x),1.);}` }));
  aroM.rotation.x = -1.32; mini.add(aroM);
  const foton = new THREE.Mesh(new THREE.TorusGeometry(.33, .012, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, .8) })); mini.add(foton);

  // ——— Agujero negro ———
  const lente = crearLente(THREE, { rs: 1 }); agujero.add(lente);
  // sonda quieta junto al agujero
  const DIRS = V(-.86, .44, .26).normalize(), radioDib = r => r <= 6 ? r : 6 + (r - 6) * .45;
  const sonda = new THREE.Group(); agujero.add(sonda);
  const sondaC = new THREE.Group(); sonda.add(sondaC); sondaC.scale.setScalar(1.5);
  sondaC.add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, .42, 20), blanco), new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14).translate(0, .22, 0), naranja));
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.62, .025, .26), new THREE.MeshStandardMaterial({ color: 0x1b3b8a, metalness: .6, roughness: .3, emissive: 0x0a1850 })); p.position.x = s * .52; sondaC.add(p); }
  const propulsor = destello(new THREE.Color(1.2, 2.4, 4), .7); sonda.add(propulsor);
  const balizaS = destello(new THREE.Color(.5, 2, 2.4), .5); sonda.add(balizaS);
  const NR = 40, radial = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NR * 3), 3)), new THREE.PointsMaterial({ color: 0x8fe6ff, size: .11, map: texturaPunto(), transparent: true, depthWrite: false, opacity: .8 })); radial.frustumCulled = false; agujero.add(radial);
  const cDist = cartel(5, .68, 680, 92); agujero.add(cDist);
  const rLejos = reloj('Muy lejos', '#ffb65c'), rCerca = reloj('En la sonda', '#64dcff'); rLejos.position.set(-6.2, 6.6, 0); rCerca.position.set(6.2, 6.6, 0); rLejos.scale.setScalar(1.75); rCerca.scale.setScalar(1.75); agujero.add(rLejos, rCerca);

  // ——— Estado y animación ———
  let progreso = 0, enViaje = false, viajes = 0, vis = val.v, tAg = 0, tNaveAg = 0, distVis = val.dist, reloj0 = 0, avisos = { nave: false, agujero: false };
  const DUR = 8;
  const dest = () => M.DESTINOS[val.destino];
  const datos = () => {
    const V_ = M.viaje(dest(), val.v), tT = val.v > 0 ? progreso * V_.tTierra : 0, tN = tT / V_.gamma;
    return { gamma: V_.gamma, tTierra: tT, tNave: tN, L: V_.L, diferencia: tT - tN, total: V_ };
  };
  const anios = (x, d = 2) => !Number.isFinite(x) ? '∞' : x >= 1000 ? fmt(x, 0) : fmt(x, x >= 100 ? 1 : d);
  function pintarRuta() {
    const d = datos(), col = ESTRELLA_DEST[val.destino]; meta.material.color.setRGB(col[0] * 2.2, col[1] * 2.2, col[2] * 2.2); haloMeta.material.color.setRGB(...col);
    cDest.userData.poner(val.destino); const x = -RX + 2 * RX * progreso; marca.position.set(x, 0, 0); recorrido.scale.x = Math.max(.001, 2 * RX * progreso);
    const p = contra.geometry.attributes.position, xf = -RX + 2 * RX / d.gamma; [[-RX, -.36], [xf, -.36], [-RX, -.45], [-RX, -.27], [xf, -.45], [xf, -.27]].forEach((q, i) => p.setXY(i, q[0], q[1])); p.needsUpdate = true;
    cRuta.userData.poner(`${fmt(dest(), 2)} años luz desde la Tierra · ${fmt(d.L, 2)} para la nave`, '#bfe6ff');
  }
  function pintarRelojes() {
    const d = datos();
    rTierra.userData.poner(d.tTierra, `${anios(d.tTierra)} a`, 'En la Tierra', progreso >= 1 ? 'llegada' : enViaje ? 'viajando…' : 'pulsa «Viajar»');
    rNave.userData.poner(d.tNave, `${anios(d.tNave)} a`, 'En la nave', `γ = ${fmt(d.gamma, 3)}`);
  }
  function reiniciarViaje() { progreso = 0; enViaje = false; }

  const camaras = {
    inicio: { pos: [-4.6, 2.1, 11.6], mira: [.25, -.1, 0], fov: 44 },
    nave: { pos: [3.2, 1.5, 6.4], mira: [0, 0, 0], fov: 40 },
    reloj: { pos: [0, 2.3, 10], mira: [0, 2.2, -.4], fov: 44 },
    agujero: { pos: [0, 3.4, 24], mira: [0, .6, 0], fov: 45 }
  };
  const inicioViaje = { ...camaras.inicio }, relojViaje = { ...camaras.reloj }, relojAg = { pos: [0, 5, 25], mira: [0, 4, 0], fov: 45 };
  function ponerModo(m) {
    if (val.modo === m) return false; val.modo = m; viaje.visible = m === 'viaje'; agujero.visible = m === 'agujero';
    Object.assign(camaras.inicio, m === 'agujero' ? camaras.agujero : inicioViaje);
    esc.bloom.strength = m === 'agujero' ? .24 : .55; esc.bloom.radius = m === 'agujero' ? .45 : .65; esc.bloom.threshold = m === 'agujero' ? 1.3 : .95;
    Object.assign(camaras.reloj, m === 'agujero' ? relojAg : relojViaje); luz.intensity = m === 'agujero' ? 1.2 : 2.4; tAg = tNaveAg = 0;
    if (m === 'agujero' && !avisos.agujero) { avisos.agujero = true; avisar('Cada punto de la imagen sigue el camino curvo de la luz. El tamaño del dibujo no cambia con la masa: está medido en radios de Schwarzschild. La sonda se dibuja sin efecto de lente.', 8); }
    return true;
  }
  pintarRuta(); pintarRelojes();

  const esf = new THREE.Sphere(), pt = V(), plano = new THREE.Plane(V(0, 1, 0), 0);
  function cual(ray) {
    const r = ray.ray;
    if (val.modo === 'viaje') {
      if (ray.intersectObjects([rTierra, rNave]).length) return 'reloj';
      if (r.intersectSphere(esf.set(mini.position, .9), pt)) return 'horizonte';
      if (r.intersectSphere(esf.set(V(), 2), pt)) return 'nave';
    } else {
      if (ray.intersectObjects([rLejos, rCerca]).length) return 'reloj';
      if (r.intersectSphere(esf.set(V(), 2.6), pt)) return 'horizonte';
      if (r.intersectPlane(plano, pt) && pt.length() > 3 && pt.length() < 12) return 'disco';
    }
  }

  const fSonda = () => sonda.position;
  return {
    ambiente: 'espacio', valores: val, camaras,
    puntos: [
      { id: 'nave', n: 'Nave', p: () => val.modo === 'viaje' ? [1.8 / M.gamma(val.v) * EJE[0], .65, 1.8 / M.gamma(val.v) * EJE[2]] : [fSonda().x, fSonda().y - .45, fSonda().z], cam: 'nave' },
      { id: 'reloj', n: 'Relojes', p: () => val.modo === 'viaje' ? [-3.55, 1.25, -.4] : [6.2, 4.8, 0], cam: 'reloj' },
      { id: 'horizonte', n: 'Horizonte de sucesos', p: () => val.modo === 'viaje' ? [-.3, 2.75, -3] : [0, -1.6, 2], cam: 'agujero' },
      { id: 'disco', n: 'Disco de acreción', p: () => val.modo === 'viaje' ? [.8, 2.45, -3] : [6.5, 0, 4.5], cam: 'agujero' }
    ],
    get controles() {
      const m = { id: 'modo', t: 'o', n: 'Explorar', op: [['viaje', 'Viaje veloz'], ['agujero', 'Agujero negro']] };
      return val.modo === 'viaje' ? [m, { id: 'v', t: 'r', n: 'Velocidad (fracción de c)', min: 0, max: .999, paso: .001, u: 'c' }, { id: 'destino', t: 'o', n: 'Destino', op: Object.keys(M.DESTINOS).map(k => [k, k]) }, { id: 'viajar', t: 'b', n: 'Viajar', pri: 1 }]
        : [m, { id: 'masa', t: 'r', n: 'Masa del agujero negro', min: 1, max: 50, paso: 1, u: 'soles' }, { id: 'dist', t: 'r', n: 'Distancia de la sonda', min: 1.5, max: 20, paso: .1, u: 'rs' }];
    },
    poner(k, v) {
      if (k === 'reiniciar') { ponerModo('viaje'); Object.assign(val, { v: .8, destino: 'Alfa Centauri', masa: 10, dist: 4 }); viajes = 0; reiniciarViaje(); tAg = tNaveAg = 0; pintarRuta(); pintarRelojes(); return true; } // lo usan las lecciones
      if (k === 'modo') { if (!ponerModo(v === 'agujero' ? 'agujero' : 'viaje')) return; audio.efecto('toque'); esc.ir(camaras.inicio); return true; }
      if (k === 'viajar') {
        if (val.v < .01) { audio.efecto('error'); avisar('Casi sin velocidad no llegas nunca. Sube la velocidad y vuelve a intentarlo.', 5); return; }
        progreso = 0; enViaje = true; audio.efecto('enlace'); pintarRelojes(); pintarRuta();
        if (!avisos.nave) { avisos.nave = true; avisar('El viaje se muestra acelerado (8 segundos) y sin contar el arranque ni el frenado. Los colores Doppler están suavizados.', 7); }
        return;
      }
      if (k === 'destino') { if (!M.DESTINOS[v]) return; val.destino = v; reiniciarViaje(); audio.efecto('toque'); }
      else if (k === 'v') { val.v = lim(Math.round(+v * 1000) / 1000, 0, .999); reiniciarViaje(); audio.efecto('clic'); }
      else if (k === 'masa') { val.masa = lim(Math.round(+v), 1, 50); audio.efecto('clic'); }
      else if (k === 'dist') { val.dist = lim(Math.round(+v * 10) / 10, 1.5, 20); tAg = tNaveAg = 0; audio.efecto('clic'); }
      else return;
      pintarRuta(); pintarRelojes();
    },
    estado() {
      const d = datos();
      return { ...val, gamma: d.gamma, tTierra: d.tTierra, tNave: d.tNave, L: d.L, viajes, diferencia: d.diferencia, rs: M.radioSchwarzschild(val.masa), factor: M.factorGravitatorio(val.dist), progreso, enViaje, largo: LARGO / d.gamma };
    },
    lecturas() {
      const d = datos();
      if (val.modo === 'agujero') {
        const rs = M.radioSchwarzschild(val.masa), f = M.factorGravitatorio(val.dist);
        return [['Radio de Schwarzschild', `${fmt(rs, 1)} km (${val.masa} soles)`], ['Distancia de la sonda', `${fmt(val.dist, 1)} rs = ${fmt(val.dist * rs, 0)} km`], ['Ritmo del reloj de la sonda', `${fmt(f, 3)} × el lejano`], ['1 hora en la sonda', `${fmt(1 / f, 2)} horas lejos`], ['Órbitas estables', val.dist >= M.R_ISCO ? 'posibles a esta distancia' : 'no: dentro de 3 rs se cae']];
      }
      return [['Velocidad', `${fmt(val.v, 3)} c = ${fmt(val.v * M.C / 1000, 0)} km/s`], ['Factor γ', fmt(d.gamma, 3)], ['Largo de la nave (100 m)', `${fmt(LARGO / d.gamma, 1)} m`], ['Viaje según la Tierra', val.v > 0 ? `${anios(d.total.tTierra)} años` : 'nunca llega'], ['Viaje según la nave', val.v > 0 ? `${anios(d.total.tNave)} años` : 'nunca llega'], ['Diferencia de relojes', `${anios(d.diferencia)} años`]];
    },
    grafica: {
      get titulo() { return val.modo === 'viaje' ? 'Factor γ según la velocidad' : 'Ritmo del reloj según la distancia'; },
      get leyenda() { return val.modo === 'viaje' ? [['γ', '#64dcff']] : [['ritmo del reloj', '#64dcff'], ['3 rs: última órbita estable', '#ffb65c']]; },
      dibujar(g, w, h) {
        const ag = val.modo === 'agujero', x0 = ag ? 1 : 0, x1 = ag ? 20 : 1, y1 = ag ? 1 : 8, X = x => 8 + (x - x0) / (x1 - x0) * (w - 16), Y = y => h - 14 - Math.min(y, y1) / y1 * (h - 22);
        const f = ag ? M.factorGravitatorio : v => M.gamma(Math.min(v, .9999));
        g.font = '10px Figtree,sans-serif'; g.strokeStyle = 'rgba(160,190,255,.2)'; g.lineWidth = 1; g.fillStyle = 'rgba(200,215,255,.75)';
        for (const x of ag ? [1, 5, 10, 15, 20] : [0, .25, .5, .75, 1]) { g.beginPath(); g.moveTo(X(x), 4); g.lineTo(X(x), h - 14); g.stroke(); g.fillText(ag ? `${x} rs` : `${fmt(x, 2)} c`, Math.min(X(x) - 6, w - 32), h - 3); }
        for (const y of ag ? [.5, 1] : [1, 4, 8]) { g.beginPath(); g.moveTo(8, Y(y)); g.lineTo(w - 8, Y(y)); g.stroke(); g.fillText(fmt(y, ag ? 1 : 0), 10, Y(y) + 10); }
        if (ag) { g.strokeStyle = '#ffb65c'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(3), 4); g.lineTo(X(3), h - 14); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = '#64dcff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 200; i++) { const x = x0 + (x1 - x0) * (ag ? (i / 200) ** 2 : 1 - (1 - i / 200) ** 2); g.lineTo(X(x), Y(f(x))); } g.stroke();
        const xv = ag ? val.dist : val.v; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(xv), Y(f(xv)), 4.5, 0, TAU); g.fill();
      }
    },
    alIr(c) { if (c === 'agujero') { if (ponerModo('agujero')) refrescar(); } else if (c === 'nave' && ponerModo('viaje')) refrescar(); },
    sobre: ray => !!cual(ray),
    tocar: cual,
    foco: () => esc.orb.d,
    tick(dt, t) {
      const g = M.gamma(val.v), k = 1 - Math.exp(-dt * 4);
      if (enViaje) {
        progreso = Math.min(1, progreso + dt / DUR); if (progreso >= 1) { enViaje = false; viajes++; audio.efecto('logro'); const d = datos(); avisar(`Llegaste a ${val.destino}. En la Tierra pasaron ${anios(d.tTierra)} años; en la nave, ${anios(d.tNave)}.`, 6); }
        pintarRuta(); pintarRelojes();
      }
      if (val.modo === 'viaje') {
        vis += (val.v - vis) * k; uC.uV.value = vis; uC.uT.value = t; uJ.uT.value = t; uE.uPx.value = esc.h * esc.r.getPixelRatio() / 720;
        const gv = M.gamma(vis); casco.scale.x = 1 / gv; anillo.rotation.x = t * .5;
        const p = medida.geometry.attributes.position, a = X0 / gv, b = X1 / gv;
        [[a, -1.72], [b, -1.72], [a, -1.81], [a, -1.63], [b, -1.81], [b, -1.63]].forEach((q, i) => p.setXY(i, q[0], q[1])); p.needsUpdate = true;
        cLargo.userData.poner(`Largo medido desde la Tierra: ${fmt(LARGO / g, 1)} m (en reposo ${LARGO} m)`, '#bfe6ff');
        const empuje = enViaje ? 1 : .4; uJ.uF.value += (empuje - uJ.uF.value) * k;
        for (const f of chorros) f.scale.set((.5 + uJ.uF.value * 2) * f.userData.e, f.userData.e, f.userData.e);
        nave.position.y = Math.sin(t * .8) * .05; nave.rotation.x = Math.sin(t * .35) * .06;
        reloj0 = (reloj0 + dt * (.5 + vis * 9)) % 2400;
        const largo = .05 + vis ** 3 * (enViaje ? 3 : .7);
        base.forEach((b_, i) => { const x = ((b_[0] - reloj0 * b_[3] + 12) % 24 + 24) % 24 - 12; ps.set([x, b_[1], b_[2], x + largo, b_[1], b_[2]], i * 6); }); gs.attributes.position.needsUpdate = true; estelas.material.opacity = enViaje ? .2 + vis * .6 : vis * .22;
        aroM.rotation.z = Math.sin(t * .2) * .1; foton.quaternion.copy(camara.quaternion);
        const lejos = camara.position.length() > 8.5; ruta.visible = cLargo.visible = lejos;
        for (const o of [rTierra, rNave]) { o.quaternion.copy(camara.quaternion); o.visible = lejos; }
      } else {
        const f = M.factorGravitatorio(val.dist); tAg += dt; tNaveAg += dt * f; distVis += (val.dist - distVis) * k;
        const r = radioDib(distVis); sonda.position.copy(DIRS).multiplyScalar(r); sonda.position.y += Math.sin(t * .9) * .05;
        sondaC.quaternion.setFromUnitVectors(V(0, 1, 0), DIRS); propulsor.position.copy(DIRS).multiplyScalar(-.45);
        // el empuje necesario para quedarse quieto crece al acercarse al horizonte
        const empuje = lim(1 / (distVis * distVis * Math.max(.3, M.factorGravitatorio(distVis))), 0, 1); propulsor.scale.setScalar(.4 + empuje * 1.1 + Math.sin(t * 5) * .03); propulsor.material.opacity = .8;
        balizaS.position.set(0, .35, 0); balizaS.material.opacity = .55 + .45 * Math.sin(tNaveAg * 4);
        const p = radial.geometry.attributes.position; for (let i = 0; i < NR; i++) { const q = 1 + (r - .45 - 1) * i / (NR - 1); p.setXYZ(i, DIRS.x * q, DIRS.y * q, DIRS.z * q); } p.needsUpdate = true;
        cDist.position.copy(sonda.position); cDist.position.y += 1.05; cDist.userData.poner(`a ${fmt(val.dist, 1)} radios de Schwarzschild`, '#bfeaff'); cDist.quaternion.copy(camara.quaternion);
        rLejos.userData.poner(tAg / 10, `${fmt(tAg, 1)} s`, 'Muy lejos', 'reloj de referencia');
        rCerca.userData.poner(tNaveAg / 10, `${fmt(tNaveAg, 1)} s`, 'En la sonda', `marcha a ${fmt(f * 100, 1)} %`);
        for (const o of [rLejos, rCerca]) o.quaternion.copy(camara.quaternion);
        lente.userData.actualizar(camara, t, esc.escala);
      }
    }
  };
}
