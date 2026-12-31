// Brazo de anatomía sobre la mesa: huesos, bíceps y tríceps vivos; el sarcómero de cerca y las extremidades homólogas.
import { azar, matriz, mallaSDF, smin, smax, elip, caps, lim, mez, suave, fmt, organico, unir, lienzo, flecha, GLSL_RUIDO } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { laboratorio } from '../motor/laboratorio.js';
import { G, ANIMALES, sarcomero, crearBrazo, mover as moverBrazo, flexionar, paso, estadoBrazo, fuerzas } from '../modelos/movimiento.js';

const U = 12;                       // cm por unidad de la escena
const EY = 3.9;                     // altura del codo
const HOMOLOGOS = { humero: 0xee8a3a, radio: 0xf2d23c, cubito: 0x52b866, carpo: 0xe0527a, meta: 0x4a8fe0, falange: 0xa26ae0 };
const NOMBRE_ANIMAL = { humano: 'Persona', rana: 'Rana', ave: 'Ave' };

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(31);
  const antesLab = escena.children.length;
  const { L } = laboratorio(esc, escena);
  const sala = escena.children.slice(antesLab).filter(o => !o.isLight);
  escena.add(fondo(0x0b1218, 0x1d3440, 0x3a2632, .8));
  L.intensity = 3.1; const relleno = new THREE.DirectionalLight(0x9cc4ff, 1.0); relleno.position.set(6, 5, 8); const contra = new THREE.DirectionalLight(0xffb070, 1.4); contra.position.set(5, 6, -5); escena.add(relleno, contra);
  esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .25; esc.bloom.threshold = 1.05;

  // Pizarra con el esquema de la palanca: separa al modelo del fondo
  const tiza = lienzo(1024, 768, (g, w, h) => {
    g.fillStyle = '#16302b'; g.fillRect(0, 0, w, h); const r = azar(8);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(220,235,225,${r() * .022})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 4 + r() * 16, r() * .5 - .25, 0, 7); g.fill(); }
    g.translate(0, 105); g.strokeStyle = g.fillStyle = 'rgba(230,240,232,.3)'; g.lineWidth = 4; g.lineCap = 'round'; g.font = '600 32px Figtree, sans-serif';
    const trazo = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    trazo([680, 140], [950, 140]); trazo([680, 142], [657, 178], [703, 178], [680, 142]); trazo([740, 140], [740, 70]); trazo([727, 90], [740, 70], [753, 90]); trazo([940, 140], [940, 215]); trazo([927, 195], [940, 215], [953, 195]);
    g.fillText('apoyo', 640, 215); g.fillText('fuerza', 760, 85); g.fillText('carga', 850, 250); g.fillText('palanca de 3.er género', 655, 310);
  });
  const pizarra = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 9.3), new THREE.MeshStandardMaterial({ map: tiza, roughness: .92 })); pizarra.position.set(.2, 4.2, -2.9); escena.add(pizarra);
  const listones = [], listonM = new THREE.MeshPhysicalMaterial({ color: 0x5a371f, roughness: .4, clearcoat: .6 }); for (const [x, y, w, h] of [[0, 4.72, 12.8, .22], [0, -4.6, 12.8, .22], [-6.3, 0, .22, 9.5], [6.3, 0, .22, 9.5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .2), listonM); m.position.set(.2 + x, 4.2 + y, -2.85); m.castShadow = true; escena.add(m); listones.push(m); }

  const hueso = new THREE.MeshPhysicalMaterial({ color: 0xe9dcc0, roughness: .48, clearcoat: .35, clearcoatRoughness: .5 });
  hueso.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat nh=fbm(vObj*7.),ph=vnoise(vObj*38.);diffuseColor.rgb*=.84+.3*nh;diffuseColor.rgb*=1.-.28*smoothstep(.72,.9,ph);');
  };
  hueso.customProgramCacheKey = () => 'hueso';
  const cartilago = new THREE.MeshPhysicalMaterial({ color: 0xbcd4d2, roughness: .25, clearcoat: 1 });
  const sombra = m => { m.castShadow = m.receiveShadow = true; return m; };

  /** Hueso largo de revolución entre dos puntos, con epífisis ensanchadas. */
  function largo(a, b, r, mat, padre, ra = 1.7, rb = 1.55) {
    const d = V().subVectors(b, a), l = d.length(), pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, k = 1 + (ra - 1) * Math.exp(-((t - .06) ** 2) / .008) + (rb - 1) * Math.exp(-((t - .94) ** 2) / .008), e = Math.min(1, Math.sin(Math.PI * lim(t, .0, 1)) * 0 + Math.min(t, 1 - t) * 14 + .12); pts.push(new THREE.Vector2(r * k * Math.sqrt(e), t * l)); }
    pts.unshift(new THREE.Vector2(0, 0)); pts.push(new THREE.Vector2(0, l));
    const m = sombra(new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mat)); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); padre.add(m); return m;
  }
  const bola = (p, rx, ry, rz, mat, padre) => { const m = sombra(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3).scale(rx, ry, rz), mat)); m.position.copy(p); padre.add(m); return m; };

  // ——— Escena principal: el brazo derecho visto de lado, sostenido por un soporte ———
  const brazo = new THREE.Group(); escena.add(brazo);
  const codo = V(0, EY, 0);

  // Húmero: cabeza, tubérculos, diáfisis y tróclea
  const humF = (x, y, z) => {
    let d = elip(x, y, z, -.1, 6.42, -.04, .25, .26, .24);
    d = smin(d, elip(x, y, z, .06, 6.3, .08, .18, .24, .18), .12);
    d = smin(d, caps(x, y, z, [.0, 6.3, 0], [.03, 5.3, 0], .17, .12), .16);
    d = smin(d, caps(x, y, z, [.03, 5.3, 0], [-.02, 4.35, 0], .12, .118), .1);
    d = smin(d, caps(x, y, z, [-.02, 4.35, 0], [0, 4.05, 0], .118, .17), .2);
    d = smin(d, elip(x, y, z, 0, 4.0, 0, .15, .14, .29), .16);
    for (const s of [-1, 1]) d = smin(d, elip(x, y, z, -.02, 4.07, s * .25, .09, .11, .09), .1);
    return Math.min(d, caps(x, y, z, [.03, 3.93, -.18], [.03, 3.93, .18], .13));
  };
  const humero = sombra(new THREE.Mesh(mallaSDF(humF, [-.5, 3.7, -.45], [.45, 6.75, .45], .032), hueso)); humero.userData.id = 'humero'; brazo.add(humero);
  // Escápula (omóplato) con espina, acromion y coracoides; clavícula
  const ejeU = V(-.77, 0, -.64), normal = V(-.64, 0, .77);
  const escF = (x, y, z) => {
    const px = x + .38, py = y - 6.3, pz = z + .08, u = px * ejeU.x + pz * ejeU.z, v = py, w = px * normal.x + pz * normal.z;
    // lámina triangular: ángulo superior, cuello glenoideo y ángulo inferior
    let tri = -9; for (const [a, b] of [[[.02, .02], [.98, .46]], [[.98, .46], [.74, -1.62]], [[.74, -1.62], [.02, -.3]], [[.02, -.3], [.02, .02]]]) { const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); tri = smax(tri, ((u - a[0]) * ey - (v - a[1]) * ex) / l, .09); }
    let d = Math.max(tri, Math.abs(w + .09 * Math.sin(u * 3.2) * Math.sin(v * 1.6)) - .045) - .02;
    d = smin(d, caps(u, v, w, [.06, -.2, 0], [.72, -1.56, 0], .085, .055), .1);                       // borde lateral
    d = smin(d, caps(u, v, w, [.98, .42, 0], [.74, -1.56, 0], .06, .05), .08);
    d = smin(d, caps(u, v, w, [.92, .12, -.1], [.04, .28, -.24], .05, .095), .1);                     // espina
    d = smin(d, elip(x, y, z, -.36, 6.38, -.06, .1, .28, .2), .1);                                   // cavidad glenoidea
    d = smin(d, caps(x, y, z, [-.55, 6.62, -.3], [-.05, 6.82, -.02], .085, .1), .08);                // acromion
    d = smin(d, caps(x, y, z, [-.36, 6.56, -.04], [.14, 6.72, -.14], .09, .055), .08);               // coracoides
    return d;
  };
  const escapula = sombra(new THREE.Mesh(mallaSDF(escF, [-1.55, 4.3, -1.3], [.35, 7.05, .35], .034), hueso)); brazo.add(escapula);
  const clav = sombra(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.08, 6.86, -.04), V(-.06, 6.9, -.5), V(.22, 6.82, -1.0), V(.18, 6.86, -1.55)]), 40, .085, 12), hueso)); brazo.add(clav); bola(V(.18, 6.86, -1.55), .11, .12, .11, hueso, brazo);

  // Antebrazo y mano (giran alrededor del codo); palma al frente, pulgar hacia el observador
  const ante = new THREE.Group(); ante.position.copy(codo); brazo.add(ante);
  const cubF = (x, y, z) => {
    let d = elip(x, y, z, -.21, .12, -.08, .11, .2, .11);                                            // olécranon
    d = smin(d, caps(x, y, z, [-.2, .08, -.08], [-.1, -.24, -.1], .12, .11), .1);
    d = smin(d, caps(x, y, z, [-.1, -.2, -.1], [.04, -.12, -.09], .07, .045), .08);                  // coronoides
    d = smin(d, caps(x, y, z, [-.1, -.24, -.1], [-.06, -1.2, -.13], .1, .065), .12);
    d = smin(d, caps(x, y, z, [-.06, -1.2, -.13], [-.01, -2.02, -.14], .065, .055), .05);
    d = smin(d, elip(x, y, z, -.02, -2.06, -.15, .09, .08, .08), .06);
    return Math.max(d, -(Math.hypot(x - .03, y - .02) - .135));                                      // escotadura troclear
  };
  const cubito = sombra(new THREE.Mesh(mallaSDF(cubF, [-.42, -2.25, -.34], [.2, .4, .14], .026), hueso)); ante.add(cubito);
  const radF = (x, y, z) => {
    let d = caps(x, y, z, [.04, -.15, .11], [.04, -.27, .11], .12, .115);
    d = smin(d, caps(x, y, z, [.04, -.25, .11], [.05, -.52, .11], .07, .07), .05);
    d = smin(d, elip(x, y, z, .09, -.52, .08, .075, .12, .07), .06);                                 // tuberosidad: ancla del bíceps
    d = smin(d, caps(x, y, z, [.05, -.52, .11], [.08, -1.2, .16], .07, .075), .05);
    d = smin(d, caps(x, y, z, [.08, -1.2, .16], [.02, -1.95, .12], .075, .09), .08);
    return smin(d, elip(x, y, z, .02, -2.05, .08, .13, .12, .17), .12);
  };
  const radio = sombra(new THREE.Mesh(mallaSDF(radF, [-.18, -2.22, -.14], [.26, -.02, .32], .022), hueso)); ante.add(radio);

  // Carpo: ocho huesecillos en dos filas
  const carpoG = new THREE.Group(); ante.add(carpoG);
  [[-2.25, .17], [-2.25, .04], [-2.25, -.09], [-2.24, -.19], [-2.4, .2], [-2.41, .07], [-2.42, -.06], [-2.4, -.18]].forEach(([y, z], i) => bola(V(.02 + (i === 3 ? .09 : 0), y, z), .09, .08 + R() * .02, .068, hueso, carpoG));
  // Dedos: metacarpos y falanges; se cierran alrededor del mango cuando hay carga
  const dedos = [{ z: .17, l: [.56, .31, .2, .15], bz: .12 }, { z: .03, l: [.55, .34, .23, .16], bz: .035 }, { z: -.11, l: [.51, .31, .22, .155], bz: -.05 }, { z: -.24, l: [.48, .26, .17, .14], bz: -.14 }];
  const manos = {};
  for (const [nombre, ang] of [['abierta', [4, 8, 14]], ['cerrada', [58, 138, 205]]]) {
    const g = manos[nombre] = new THREE.Group(); ante.add(g); if (nombre === 'abierta') g.rotation.y = 1.25; // en reposo la palma mira hacia el cuerpo y se ven los cinco dedos
    for (const d of dedos) {
      const a = V(.02, -2.46, d.bz), b = V(.04, -2.46 - d.l[0], d.z * 1.15); largo(a, b, .042, hueso, g);
      let p = b.clone(); ang.forEach((t, k) => { const r = t * Math.PI / 180, ab = nombre === 'abierta' ? .03 * d.z * 5 : 0, q = p.clone().add(V(Math.sin(r) * d.l[k + 1], -Math.cos(r) * d.l[k + 1], ab * .5)); largo(p, q, .035 - k * .006, hueso, g, 1.45, 1.35); p = q; });
    }
    // pulgar: un metacarpo y dos falanges
    const t = nombre === 'abierta' ? [V(.04, -2.36, .2), V(.14, -2.68, .42), V(.19, -2.9, .53), V(.22, -3.06, .59)] : [V(.04, -2.36, .2), V(.2, -2.62, .38), V(.33, -2.83, .37), V(.36, -2.99, .27)];
    largo(t[0], t[1], .05, hueso, g); largo(t[1], t[2], .042, hueso, g, 1.4, 1.3); largo(t[2], t[3], .033, hueso, g, 1.4, 1.2);
  }
  // Mancuerna
  const mancuerna = new THREE.Group(); mancuerna.position.set(.2, -3.02, .0); ante.add(mancuerna);
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc8ced6, metalness: 1, roughness: .28 }), goma = new THREE.MeshPhysicalMaterial({ color: 0x20242b, roughness: .5, clearcoat: .6 }), aro = new THREE.MeshStandardMaterial({ color: 0xd8a03a, metalness: .9, roughness: .3 });
  const mango = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, 1.5, 24).rotateX(Math.PI / 2), acero)); mancuerna.add(mango);
  const discos = [-1, 1].map(s => { const g = new THREE.Group(); g.position.z = s * .68; const d = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .22, 6).rotateX(Math.PI / 2), goma)), an = new THREE.Mesh(new THREE.TorusGeometry(.13, .022, 10, 32), aro), tu = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .28, 24).rotateX(Math.PI / 2), acero)); an.position.z = s * .14; g.add(d, an, tu); mancuerna.add(g); return g; });

  // Soporte del modelo
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x5a626c, metalness: 1, roughness: .35 }), madera = new THREE.MeshPhysicalMaterial({ color: 0x3a2214, roughness: .35, clearcoat: .8 });
  const pie = (g, p, m) => { const x = sombra(new THREE.Mesh(g, m)); x.position.set(...p); brazo.add(x); return x; };
  pie(new THREE.CylinderGeometry(1.0, 1.08, .24, 48), [-1.55, .12, -.75], madera);
  pie(new THREE.CylinderGeometry(.075, .075, 6.0, 20), [-1.55, 3.1, -.75], metal);
  pie(new THREE.CylinderGeometry(.14, .14, .3, 20), [-1.55, 5.95, -.75], aro);
  const pinza = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.55, 5.95, -.75), V(-1.3, 5.95, -.62), V(-.95, 6.0, -.55)]), 16, .06, 10), metal); pinza.castShadow = true; brazo.add(pinza);

  // Silueta translúcida de la piel
  const piel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,p;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float b=pow(f,2.4);gl_FragColor=vec4(mix(vec3(.5,.28,.2),vec3(1.,.72,.55),b),b*.3+.012);}' });
  const perfilPiel = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48);
  const pielSup = new THREE.Mesh(perfilPiel([[0, 3.45], [.36, 3.65], [.46, 4.0], [.55, 4.5], [.72, 5.2], [.7, 5.7], [.62, 6.2], [.6, 6.6], [.42, 6.95], [0, 7.05]]), piel); pielSup.position.x = .08; pielSup.scale.z = .82; brazo.add(pielSup);
  const pielInf = new THREE.Mesh(perfilPiel([[0, -2.75], [.24, -2.55], [.22, -2.15], [.3, -1.6], [.46, -.8], [.45, -.2], [.36, .15], [0, .42]]), piel); pielInf.scale.z = .85; ante.add(pielInf);
  pielSup.renderOrder = pielInf.renderOrder = 6;

  // ——— Músculos deformables con sus tendones ———
  function musculo({ lados = 30, seg = 90, rojo = 0xa8322c, id }) {
    const n = (seg + 1) * lados, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * lados + j, b = i * lados + (j + 1) % lados, c = a + lados, d = b + lados; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(v, s)); g.setIndex(idx);
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .6, clearcoatRoughness: .3, emissive: 0xff3a20, emissiveIntensity: 0 }), u = { uAct: { value: 0 }, uT: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vU;uniform float uAct,uT;\n${GLSL_RUIDO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float car=smoothstep(.0,.16,vU.x)*smoothstep(1.,.8,vU.x);
          float fib=vnoise(vec3(vU.y*90.,vU.x*5.,1.)),fin=vnoise(vec3(vU.y*240.,vU.x*14.,3.));
          diffuseColor.rgb*=mix(.93+.12*fib,.62+.55*fib+.22*fin,car);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.56,.46),smoothstep(.72,.95,fib)*car*.35);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat cr=smoothstep(.16,.3,vU.x)*smoothstep(.8,.66,vU.x);totalEmissiveRadiance=vec3(1.,.22,.08)*uAct*cr*(.13+.07*sin(uT*7.-vU.x*16.));float bo=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),3.);totalEmissiveRadiance+=vec3(.6,.2,.16)*bo*.45;');
    };
    m.customProgramCacheKey = () => 'musculo';
    const malla = sombra(new THREE.Mesh(g, m)); malla.userData.id = id; malla.frustumCulled = false; brazo.add(malla);
    const carne = C(rojo), tendon = C(0xe8e0ce), c = C(0), p = V(), t = V(), nn = V(), bi = V();
    malla.poner = (curva, radio, aplana = .85) => {
      for (let i = 0; i <= seg; i++) {
        const s = i / seg; curva.getPoint(s, p); curva.getTangent(s, t); bi.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); nn.crossVectors(bi, t).normalize();
        const r = radio(s); c.copy(tendon).lerp(carne, suave(.07, .24, s) * suave(.9, .72, s));
        for (let j = 0; j < lados; j++) { const a = j / lados * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a) * aplana, k = (i * lados + j) * 3; const rr = r * (1 + .025 * Math.sin(a * 7 + s * 3) * suave(.15, .3, s) * suave(.85, .7, s));
          pos[k] = p.x + (nn.x * ca + bi.x * sa) * rr; pos[k + 1] = p.y + (nn.y * ca + bi.y * sa) * rr; pos[k + 2] = p.z + (nn.z * ca + bi.z * sa) * rr; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; uv[k / 3 * 2] = s; uv[k / 3 * 2 + 1] = j / lados; }
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.uv.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    };
    return { malla, u, mat: m };
  }
  const biL = musculo({ id: 'biceps' }), biC = musculo({ id: 'biceps', rojo: 0x9a2a2e }), tri = musculo({ id: 'triceps', rojo: 0x93302f }), tri2 = musculo({ id: 'triceps', rojo: 0x9c3430 });
  const local = (x, y, z, ang) => V(x * Math.cos(ang) - y * Math.sin(ang), EY + x * Math.sin(ang) + y * Math.cos(ang), z);
  const cr = p => new THREE.CatmullRomCurve3(p, false, 'centripetal');
  /** Radio a lo largo del músculo: tendón fino, vientre carnoso (s entre a y b), tendón fino. */
  const perfilM = (R0, a, b, fino = .038) => s => { const u = lim((s - a) / (b - a), 0, 1); return fino + R0 * Math.pow(Math.sin(Math.PI * Math.pow(u, .9)), 1.25) * (s > a && s < b ? 1 : 0); };
  let Q = 1;
  function formarMusculos(angulo, ins, tension) {
    const th = angulo * Math.PI / 180, iu = ins / U;
    const Pb = local(.1, -iu, .11, th);                       // tuberosidad del radio
    const corto = (angulo - 10) / 130;                        // 0 estirado … 1 flexionado
    const bulto = 1 + .42 * corto + .08 * tension;
    const fin = V(mez(.2, .5, corto), mez(4.2, 4.42, corto), .08);
    for (const [m, o, medio, rad, dz] of [[biL, V(-.3, 6.66, .06), [V(.04, 6.74, .12), V(.3, 6.4, .17)], .31, .17], [biC, V(.14, 6.72, -.14), [V(.3, 6.3, -.13)], .28, -.12]]) {
      const pts = [o, ...medio, V(.48 + .08 * corto, mez(5.45, 5.6, corto), dz), V(.5 + .14 * corto, mez(4.85, 5.1, corto), dz * .7), fin, Pb];
      m.malla.poner(cr(pts), perfilM(rad * bulto, .16, .83), .82);
    }
    const ole = local(-.29, .2, -.04, th), rodea = angulo > 60 ? V(-.3, EY + .02, -.04).lerp(V(-.27, EY - .12, -.04), lim((angulo - 60) / 80, 0, 1)) : null;
    const tb = 1.18 - .26 * corto;
    const fina = [V(-.42, 4.45, -.03), ...(rodea ? [V(-.34, 4.1, -.04), rodea] : []), ole];
    tri.malla.poner(cr([V(-.34, 6.05, -.04), V(-.5, 5.55, .04), V(-.6, 5.05, .06), ...fina]), perfilM(.3 * tb, .08, .72), .85);
    tri2.malla.poner(cr([V(-.14, 5.95, .06), V(-.3, 5.55, .2), V(-.42, 4.95, .2), ...fina]), perfilM(.23 * tb, .12, .68, .03), .8);
    Q = fin.y; return { Pb, fin };
  }

  // Flechas de fuerza, arco del ángulo y rótulos vivos
  const fB = flecha(0x39d98a, .045), fC = flecha(0xffb13a, .045); brazo.add(fB, fC);
  for (const f of [fB, fC]) f.traverse(o => { if (o.material) { o.material.depthTest = false; o.material.transparent = true; o.renderOrder = 9; } });
  function etiqueta(color, ancho = 2.1, padre = brazo) {
    const t = lienzo(512, 128, () => { }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set(ancho, ancho / 4, 1); s.renderOrder = 10; padre.add(s); let antes;
    s.texto = (txt, col = color, panel = true) => { if (txt === antes) return; antes = txt; const { g, c } = t.userData; g.clearRect(0, 0, c.width, c.height); g.font = '700 56px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (panel) { const w = Math.min(500, g.measureText(txt).width + 56); g.fillStyle = 'rgba(8,14,22,.78)'; g.beginPath(); g.roundRect(256 - w / 2, 18, w, 92, 30); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); } g.fillStyle = col; g.fillText(txt, 256, 66, 480); t.needsUpdate = true; };
    return s;
  }
  const eB = etiqueta('#6df0ae'), eC = etiqueta('#ffc562'), eA = etiqueta('#cfe8ff', 1.5);
  const arcoM = new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }), arco = new THREE.Mesh(new THREE.BufferGeometry(), arcoM); arco.position.set(0, EY, .42); brazo.add(arco);
  const linea = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, EY, .42), V(0, EY - 1.35, .42)]), new THREE.LineDashedMaterial({ color: 0x8fd0ff, dashSize: .1, gapSize: .08, transparent: true, opacity: .8 })); linea.computeLineDistances(); brazo.add(linea);
  bola(V(0, EY, .36), .045, .045, .045, new THREE.MeshBasicMaterial({ color: 0x9fdcff }), brazo);
  const motas = polvo(160, [10, 8, 5], 0xffe2bb, .022, .35); brazo.add(motas);

  // ——— Extremidades homólogas: lámina comparativa ———
  const lamina = new THREE.Group(); lamina.position.set(-40, 0, 0); escena.add(lamina);
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(11.4, 7.4, .2), new THREE.MeshStandardMaterial({ color: 0x14232c, roughness: .9 })); tabla.position.set(0, 3.55, -.75); tabla.receiveShadow = true; lamina.add(tabla);
  const marcoM = new THREE.MeshPhysicalMaterial({ color: 0x6a4326, roughness: .35, clearcoat: .7 }); for (const [x, y, w, h] of [[0, 7.34, 11.7, .18], [0, -.24, 11.7, .18], [-5.76, 3.55, .18, 7.6], [5.76, 3.55, .18, 7.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .36), marcoM); m.position.set(x, y, -.7); lamina.add(m); }
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2517, roughness: .5 })); suelo.position.y = -.4; suelo.receiveShadow = true; lamina.add(suelo);
  const luzL = new THREE.DirectionalLight(0xffe8cf, 1.2); luzL.position.set(-3, 5, 9); luzL.target = tabla; lamina.add(luzL);
  const matH = Object.fromEntries(Object.entries(HOMOLOGOS).map(([k, c]) => [k, new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .7, emissive: c, emissiveIntensity: .08 })]));
  const filas = {};
  const silueta = (pts, color, op, z = -.35) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.position.z = z; return m; };
  function fila(nombre, y) { const g = new THREE.Group(); g.position.y = y; lamina.add(g); const marco = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 1.86), new THREE.MeshBasicMaterial({ color: 0x3a6a82, transparent: true, opacity: .2, depthWrite: false })); marco.position.z = -.55; g.add(marco); const et = etiqueta('#eaf4ff', 2.0, g); et.position.set(-4.45, .62, .1); et.texto(NOMBRE_ANIMAL[nombre]); filas[nombre] = { g, marco }; return g; }
  const P = (x, y, z = 0) => V(x, y, z);
  // Persona
  { const g = fila('humano', 5.05); g.add(silueta([[-3.75, .5], [-2.4, .42], [-1.2, .34], [-.6, .46], [.9, .24], [1.55, .46], [2.3, .52], [3.35, .3], [3.0, -.05], [2.3, -.3], [1.7, -.72], [1.2, -.4], [.3, -.3], [-.9, -.44], [-2.4, -.46], [-3.7, -.42], [-3.75, .5]], 0xf0b595, .13));
    largo(P(-3.55, 0), P(-1.25, 0), .14, matH.humero, g, 2, 1.7); bola(P(-3.55, .02), .22, .22, .2, matH.humero, g);
    largo(P(-1.14, .14), P(.85, .17), .075, matH.radio, g); largo(P(-1.32, -.14), P(.85, -.15), .08, matH.cubito, g, 2.1, 1.3);
    [[1.0, .17], [1.0, .02], [1.0, -.14], [1.17, .2], [1.18, .05], [1.18, -.1], [1.16, -.23], [.99, -.26]].forEach(([x, y]) => bola(P(x, y), .08, .072, .07, matH.carpo, g));
    for (const [y0, y1, l] of [[.14, .27, [.3, .2, .16]], [.02, .05, [.34, .23, .17]], [-.1, -.17, [.3, .21, .16]], [-.2, -.38, [.24, .17, .14]]]) { const a = P(1.3, y0), b = P(1.95, y1); largo(a, b, .042, matH.meta, g); let x = b.x + .05, y = b.y; for (const k of l) { const q = P(x + k, y + (y1 - y0) * .12); largo(P(x, y), q, .036, matH.falange, g); x = q.x + .03; y = q.y; } }
    largo(P(1.14, -.3), P(1.55, -.52), .05, matH.meta, g); largo(P(1.58, -.54), P(1.86, -.64), .042, matH.falange, g); largo(P(1.89, -.65), P(2.1, -.7), .033, matH.falange, g); }
  // Rana: radio y cúbito fusionados (radiocúbito), cuatro dedos
  { const g = fila('rana', 2.95); g.add(silueta([[-3.3, .46], [-2.0, .34], [-.9, .42], [.5, .3], [1.3, .5], [2.75, .78], [2.3, .34], [2.95, .18], [2.2, .02], [2.7, -.34], [1.9, -.3], [2.05, -.74], [1.0, -.42], [-.2, -.34], [-1.5, -.45], [-3.3, -.5], [-3.3, .46]], 0x6fbf5a, .19));
    largo(P(-3.0, -.04), P(-1.2, 0), .17, matH.humero, g, 1.9, 1.8); bola(P(-3.05, -.02), .22, .2, .18, matH.humero, g);
    largo(P(-1.05, .085), P(.62, .12), .085, matH.radio, g, 1.5, 1.6); largo(P(-1.15, -.07), P(.62, -.1), .085, matH.cubito, g, 1.9, 1.5);
    [[.8, .14], [.8, -.03], [.79, -.19], [.98, .07], [.98, -.11]].forEach(([x, y]) => bola(P(x, y), .09, .085, .07, matH.carpo, g));
    for (const [y0, y1, n, k] of [[.14, .4, 2, .26], [.03, .1, 2, .32], [-.08, -.2, 3, .24], [-.18, -.44, 3, .22]]) { const b = P(1.65, y1); largo(P(1.12, y0), b, .048, matH.meta, g); let x = b.x + .05, y = b.y; for (let i = 0; i < n; i++) { const l = k * (1 - i * .18), q = P(x + l, y + (y1 - y0) * .35); largo(P(x, y), q, .034, matH.falange, g); x = q.x + .03; y = q.y; } } }
  // Ave: carpometacarpo y tres dedos, con plumas
  { const g = fila('ave', .85);
    const pluma = (x, y, len, ang, col) => { const s = silueta([[0, 0], [len * .25, .1], [len * .7, .1], [len, .0], [len * .7, -.09], [len * .2, -.08], [0, 0]], col, .26, -.3 - R() * .1); s.position.set(x, y, s.position.z); s.rotation.z = ang; g.add(s); };
    for (let i = 0; i < 15; i++) pluma(-.9 + i * .22, -.06, 1.05 + Math.sin(i / 14 * 2) * .2, -1.25 + i * .066, i % 2 ? 0x7ab0d8 : 0x9ac8e8); for (let i = 0; i < 8; i++) pluma(-3.0 + i * .28, -.08, .8, -1.45 + i * .02, 0x6a98c0);
    for (let i = 0; i < 4; i++) pluma(2.3 + i * .12, .02 - i * .03, 1.15 - i * .1, -.02 - i * .16, 0x8ac0e0);
    g.add(silueta([[-3.3, .35], [-1.6, .42], [-.7, .36], [.9, .42], [1.7, .34], [2.7, .12], [1.7, -.34], [.4, -.3], [-1.1, -.34], [-3.3, -.35], [-3.3, .35]], 0x8ac0e0, .2, -.28));
    largo(P(-3.0, -.06), P(-1.2, 0), .12, matH.humero, g, 2.3, 1.8); bola(P(-3.02, -.02), .2, .19, .17, matH.humero, g);
    largo(P(-1.05, .13), P(.65, .14), .055, matH.radio, g); const cu = new THREE.Mesh(new THREE.TubeGeometry(cr([P(-1.15, -.08), P(-.6, -.22), P(.1, -.2), P(.65, -.08)]), 30, .09, 12), matH.cubito); g.add(cu); bola(P(-1.15, -.07), .14, .13, .12, matH.cubito, g); bola(P(.65, -.08), .1, .1, .09, matH.cubito, g);
    bola(P(.83, .1), .11, .1, .09, matH.carpo, g); bola(P(.83, -.11), .1, .09, .09, matH.carpo, g);
    largo(P(.98, .09), P(2.05, .08), .065, matH.meta, g, 1.7, 1.4); g.add(new THREE.Mesh(new THREE.TubeGeometry(cr([P(1.0, -.08), P(1.45, -.19), P(2.05, -.03)]), 20, .042, 10), matH.meta)); bola(P(1.0, 0), .1, .17, .09, matH.meta, g);
    largo(P(1.1, .15), P(1.45, .36), .034, matH.falange, g); largo(P(2.1, .08), P(2.48, .08), .045, matH.falange, g); largo(P(2.52, .08), P(2.8, .07), .032, matH.falange, g); largo(P(2.1, -.05), P(2.4, -.11), .032, matH.falange, g); }
  // Leyenda de huesos homólogos (misma columna, mismo color)
  [['húmero', 'humero', -2.3], ['radio', 'radio', -.62], ['cúbito', 'cubito', .4], ['carpo', 'carpo', 1.42], ['metacarpo', 'meta', 2.8], ['falanges', 'falange', 4.4]].forEach(([n, k, x]) => { const e = etiqueta('#' + C(HOMOLOGOS[k]).getHexString(), n.length > 7 ? 2.0 : 1.6, lamina); e.position.set(x, 6.55, .1); e.texto(n); });

  // ——— Corte de fibra: sarcómeros con actina y miosina ———
  const fibra = new THREE.Group(); fibra.position.set(40, 2.5, 0); escena.add(fibra);
  const K = 2.3;                                     // unidades por µm
  const zM = organico(0xc8a8ff, { borde: 0xf0e0ff, fb: .5, rug: .4 }), actM = organico(0x3fb8e8, { borde: 0xc8f4ff, fb: .5, brillo: .1 }), mioM = organico(0xd0485a, { borde: 0xffb0b0, fb: .45, brillo: .06 }), cabM = organico(0xff8a62, { borde: 0xffe0c0, fb: .5, brillo: .14 }), lineaM = organico(0xe8b060, { borde: 0xffe8b0, fb: .5 });
  const REJ = [], MIO = []; for (let i = 0; i < 4; i++) for (const z of [-.45, .45]) REJ.push([(i - 1.5) * .72 + (z > 0 ? .1 : -.1), z]); for (let i = 0; i < 3; i++) for (const z of [-.45, .45]) MIO.push([(i - 1) * .72 + (z > 0 ? .1 : -.1), z]);
  const discosZ = [-1, 0, 1].map(k => { const g = new THREE.PlaneGeometry(2.9, 1.5, 36, 12).rotateY(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.abs(((p.getY(i) * 2.8 + 100) % 1) - .5) * .22 - .055); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xa888e8, roughness: .35, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false, emissive: 0x6a48b8, emissiveIntensity: .25 })); fibra.add(m); const malla = new THREE.Group(); for (const [y, z] of REJ) { const b = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), zM); b.position.set(0, y, z); malla.add(b); } for (const z of [-.45, .45]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 8), zM); t.position.z = z; malla.add(t); } const g2 = new THREE.Group(); g2.add(m, malla); g2.userData.k = k; fibra.add(g2); return g2; });
  const N_AC = 46, actinas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.052, 1), actM, REJ.length * 4 * N_AC); actinas.frustumCulled = false; fibra.add(actinas);
  const N_MI = 2 * MIO.length, ejes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .075, 1, 12).rotateZ(Math.PI / 2), mioM, N_MI); ejes.frustumCulled = false; fibra.add(ejes);
  const N_CAB = 22, cabezas = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.036, .09, 3, 8).translate(0, .15, 0), cabM, N_MI * N_CAB); cabezas.frustumCulled = false; fibra.add(cabezas);
  const lineasM = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 2.2, 8), lineaM); fibra.add(m); return m; });
  const funda = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 15, 48, 1, true).rotateZ(Math.PI / 2), organico(0x8a2430, { borde: 0xff8a7a, fb: .55, opaco: .07, lado: THREE.DoubleSide })); funda.renderOrder = 5; fibra.add(funda);
  // otras miofibrillas, desenfocadas, con sus bandas claras y oscuras
  const bandas = lienzo(16, 256, g => { for (let x = 0; x < 256; x++) { const u = x / 256, a = Math.abs(u - .5) < .31; g.fillStyle = u < .02 || u > .98 ? '#2a0810' : a ? (Math.abs(u - .5) < .07 ? '#8c2c34' : '#6e1c28') : '#c8606a'; g.fillRect(0, x, 16, 1); } }); bandas.wrapT = THREE.RepeatWrapping;
  const miofib = [[-4.4, -2.4, 1.0], [-1.6, -3.6, 1.15], [1.9, -3.4, 1.05], [4.5, -2.2, 1.0], [-3.4, -5, 1.2], [3.2, -5.4, 1.3], [0, -5.6, 1.1]].map(([y, z, r]) => { const t = bandas.clone(); t.needsUpdate = true; const g = new THREE.CylinderGeometry(r, r, 34, 32, 1).rotateZ(Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: t, color: 0x9a8890, roughness: .55, clearcoat: .4 })); m.position.set(0, y, z - .8); fibra.add(m); return t; });
  const luzF = new THREE.DirectionalLight(0xfff0e4, 1.3); luzF.position.set(-3, 5, 9); luzF.target = fibra; fibra.add(luzF);
  const motasF = polvo(200, [14, 6, 5], 0xffc0a0, .025, .45); motasF.position.y = -3; fibra.add(motasF);
  const rA = etiqueta('#7fdcff', 2.1, fibra), rM = etiqueta('#ff9a98', 2.3, fibra), rZ = etiqueta('#d8c0ff', 1.6, fibra), rS = etiqueta('#ffffff', 3.7, fibra);
  const regla = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)), new THREE.LineBasicMaterial({ color: 0xffffff })); regla.frustumCulled = false; fibra.add(regla);

  // ——— Estado ———
  const s = crearBrazo(), val = { angulo: s.angulo, carga: s.carga, insercion: s.insercion, animal: 'humano' };
  let vis = 90, visIns = 4, visCarga = 5, firma = '', enCamara = 'inicio', fase = 0, deslizando = 0, dicho = {}, repAntes = 0, tocando = false;
  const M = matriz(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V(1, 0, 0), tmp = V(), tmp2 = V(), uno = V(1, 1, 1);

  const M_SARC = () => sarcomero(vis, visIns);
  function ponerSarcomeros(t, contrae) {
    const SL = M_SARC() * K, LA = 1.0 * K, LM = 1.6 * K; let n = 0;
    for (const d of discosZ) d.position.x = d.userData.k * SL;
    for (const k of [-1, 0, 1]) for (const dir of [-1, 1]) {
      if ((k === -1 && dir === -1) || (k === 1 && dir === 1)) continue;
      for (const [y, z] of REJ) for (let i = 0; i < N_AC; i++) { const u = (i + .5) / N_AC, a = i * 1.25 + (i % 2) * Math.PI; actinas.setMatrixAt(n++, M.makeTranslation(k * SL + dir * u * LA, y + Math.cos(a) * .038, z + Math.sin(a) * .038)); }
    }
    actinas.count = n; actinas.instanceMatrix.needsUpdate = true;
    let e = 0, c = 0;
    for (const k of [-.5, .5]) for (const [y, z] of MIO) {
      const x0 = k * SL; ejes.setMatrixAt(e++, M.compose(tmp.set(x0, y, z), q.identity(), tmp2.set(LM, 1, 1)));
      for (let i = 0; i < N_CAB; i++) {
        const lado = i < N_CAB / 2 ? -1 : 1, j = i % (N_CAB / 2), x = x0 + lado * (.22 * K + j / (N_CAB / 2 - 1) * .55 * K), a = j * 2.3 + (i % 3) * .4;
        // ciclo del puente cruzado: la cabeza se engancha, tira hacia el centro y se suelta
        const f = (fase + j * .137 + y) % 1, tira = contrae ? (f < .6 ? mez(.55, -.45, f / .6) : mez(-.45, .55, (f - .6) / .4)) : .15, alza = contrae ? (f < .6 ? 1 : .75) : .72;
        q.setFromAxisAngle(X, a); q2.setFromAxisAngle(tmp2.set(0, 0, 1), -lado * tira); q.multiply(q2);
        cabezas.setMatrixAt(c++, M.compose(tmp.set(x, y, z), q, tmp2.set(1, alza, 1)));
      }
    }
    ejes.instanceMatrix.needsUpdate = cabezas.instanceMatrix.needsUpdate = true;
    lineasM.forEach((m, i) => m.position.x = (i ? .5 : -.5) * SL);
    const p = regla.geometry.attributes.position; p.array.set([-SL, -1.85, .5, 0, -1.85, .5, -SL, -1.65, .5, -SL, -2.05, .5, 0, -1.65, .5, 0, -2.05, .5]); p.needsUpdate = true;
    rS.position.set(-SL / 2, -2.45, .6); rS.texto(`1 sarcómero: ${fmt(SL / K, 2)} µm`);
    rA.position.set(.2 * SL, 2.0, .2); rA.texto('actina (fina)'); rM.position.set(SL * .72, -1.95, .6); rM.texto('miosina (gruesa)'); rZ.position.set(-SL, 1.95, .2); rZ.texto('disco Z');
    for (const tex of miofib) { tex.repeat.y = 34 / SL; }
  }

  function actualizar(t = 0) {
    const e = estadoBrazo(s), tension = e.activo === 'bíceps' ? lim(e.Fbiceps / 900, 0, 1) : 0;
    const th = vis * Math.PI / 180; ante.rotation.z = th;
    const clave = `${vis.toFixed(2)}|${visIns.toFixed(2)}|${tension.toFixed(2)}`;
    let pts; if (clave !== firma) { firma = clave; pts = formarMusculos(vis, visIns, tension); }
    const conCarga = s.carga > 0; manos.cerrada.visible = mancuerna.visible = conCarga; manos.abierta.visible = !conCarga;
    const k = .7 + Math.cbrt(visCarga / 20) * .65; for (const d of discos) d.scale.set(k, k, .5 + visCarga / 20 * .8);
    // Flechas: el bíceps tira de su inserción hacia el hombro; el peso tira hacia abajo
    const ins = local(.1, -visIns / U, .42, th), mano = local(.2, -35 / U, .72, th);
    const dir = tmp.set(.08, 6.55, .42).sub(ins).normalize(), Lb = e.Fbiceps > 0 ? lim(.45 + Math.sqrt(e.Fbiceps) * .058, .45, 3.2) : 0;
    fB.poner(ins, dir.multiplyScalar(Lb)); eB.visible = Lb > 0; eB.position.copy(ins).addScaledVector(dir.normalize(), Lb * .86).add(tmp2.set(1.12, 0, .1)); eB.texto(`bíceps ${fmt(e.Fbiceps, 0)} N`);
    const Lc = conCarga ? .45 + e.Fcarga / 196 * 1.35 : 0; fC.poner(mano, tmp2.set(0, -Lc, 0)); eC.visible = conCarga; eC.position.set(mano.x + 1.15, Math.max(.9, mano.y - Lc * .5), mano.z); eC.texto(`peso ${fmt(e.Fcarga, 0)} N`);
    arco.geometry.dispose(); arco.geometry = new THREE.RingGeometry(.72, 1.0, 48, 1, -Math.PI / 2, th);
    eA.position.set(Math.sin(th / 2) * 1.5 - .1, EY - Math.cos(th / 2) * 1.5, .8); eA.texto(`${fmt(vis, 0)}°`);
    const act = e.activo === 'bíceps' ? .35 + tension : 0, actT = e.activo === 'tríceps' ? 1 : 0;
    biL.u.uAct.value = biC.u.uAct.value = act; tri.u.uAct.value = tri2.u.uAct.value = actT;
    biL.u.uT.value = biC.u.uT.value = tri.u.uT.value = tri2.u.uT.value = t;
    return e;
  }

  function sync() { val.angulo = s.angulo; val.carga = s.carga; val.insercion = s.insercion; }
  function resaltar() { for (const k of ANIMALES) { const sel = k === val.animal; filas[k].marco.material.opacity = sel ? .42 : .1; filas[k].marco.material.color.set(sel ? 0x4aa0c8 : 0x3a6a82); } }
  resaltar(); actualizar(); ponerSarcomeros(0, false);

  const P_M = [{ id: 'biceps', n: 'Bíceps', p: [.95, 5.35, .1], cam: 'hombro' }, { id: 'triceps', n: 'Tríceps', p: [-.85, 5.0, .1], cam: 'hombro' }, { id: 'humero', n: 'Húmero', p: [-.05, 5.75, .35], cam: 'huesos' }, { id: 'codo', n: 'Codo', p: [-.5, 3.65, .35], cam: 'codo' }, { id: 'fibra', n: 'Fibra muscular', p: [.55, 4.75, .45], cam: 'musculo' }];
  const P_L = [{ id: 'humero', n: 'Ver el brazo entero', p: [-44.6, -.05, .2], cam: 'inicio' }];
  const P_F = [{ id: 'fibra', n: 'Miosina y actina', p: [40, 4.95, .6], cam: 'musculo' }, { id: 'biceps', n: 'Volver al bíceps', p: [35.2, .2, .6], cam: 'hombro' }];
  const camaras = { inicio: { pos: [5.0, 5.0, 10.6], mira: [.45, 3.75, 0], fov: 37 }, codo: { pos: [3.3, 4.8, 7.4], mira: [.55, 3.9, 0], fov: 38 }, hombro: { pos: [3.4, 6.2, 6.6], mira: [0, 5.4, 0], fov: 38 }, musculo: { pos: [42.4, 3.9, 11.4], mira: [40, 2.35, 0], fov: 40 }, huesos: { pos: [-40, 3.9, 12.6], mira: [-40, 3.55, -.2], fov: 40, ampMax: 2.3 } };

  return {
    ambiente: 'laboratorio', valores: val, camaras,
    get puntos() { return enCamara === 'huesos' ? P_L : enCamara === 'musculo' ? P_F : P_M; },
    controles: [{ id: 'angulo', t: 'r', n: 'Ángulo del codo', min: 10, max: 140, paso: 1, u: '°', d: 0 }, { id: 'carga', t: 'r', n: 'Carga en la mano', min: 0, max: 20, paso: .5, u: 'kg', d: 1 }, { id: 'insercion', t: 'r', n: 'Inserción del bíceps', min: 3, max: 7, paso: .1, u: 'cm', d: 1 }, { id: 'flexionar', t: 'b', n: 'Flexionar', pri: 1 }, { id: 'animal', t: 'o', n: 'Comparar huesos', op: ANIMALES.map(a => [a, NOMBRE_ANIMAL[a]]) }],
    poner(k, v) {
      if (k === 'flexionar') { if (flexionar(s)) audio.efecto('toque'); return true; }
      if (k === 'animal') { if (!ANIMALES.includes(v)) return; val.animal = v; resaltar(); audio.efecto('toque'); if (enCamara !== 'huesos') esc.ir?.(camaras.huesos); avisar(v === 'rana' ? 'Rana: en su pata delantera el radio y el cúbito están unidos, pero son los mismos huesos que los tuyos.' : v === 'ave' ? 'Ave: el carpo y el metacarpo se fusionan y quedan 3 dedos. El mismo plan, modificado para volar.' : 'Mismo color, mismo hueso: se llaman huesos homólogos porque vienen de un antepasado común.', 6); return true; }
      v = +v; if (!Number.isFinite(v)) return;
      if (enCamara === 'huesos') esc.ir?.(camaras.inicio);
      if (k === 'angulo') { s.anim = null; moverBrazo(s, v); if (s.carga <= 0 && s.tri > 0 && !dicho.tri) { dicho.tri = 1; avisar('Sin carga, estirar el brazo con decisión es trabajo del tríceps. Los músculos solo tiran: por eso trabajan en pareja.', 6); } }
      else if (k === 'carga') { s.carga = lim(v, 0, 20); if (s.carga > 0) s.tri = 0; }
      else if (k === 'insercion') { s.insercion = lim(v, 3, 7); if (!dicho.ins) { dicho.ins = 1; avisar('Experimento: en tu cuerpo la inserción no se mueve. Aquí la cambiamos para ver cómo influye en la fuerza.', 6); } }
      else return;
      sync(); actualizar();
    },
    estado() { return { ...estadoBrazo(s), animal: val.animal }; },
    lecturas() { const e = estadoBrazo(s); return [['Codo', `${fmt(e.angulo, 0)}° (0° = estirado)`], ['Peso de la carga', `${fmt(e.Fcarga, 0)} N (${fmt(e.carga, 1)} kg)`], ['Fuerza del bíceps', `${fmt(e.Fbiceps, 0)} N`], ['Bíceps ÷ peso', e.Fcarga > 0 ? `${fmt(e.razon, 1)} veces` : '—'], ['Trabaja', e.activo], ['Repeticiones', `${e.repeticiones}`]]; },
    grafica: {
      titulo: 'Fuerza del bíceps según dónde se inserta', leyenda: [['Con tu carga', '#6df0ae'], ['Peso de la carga', '#ffc562']],
      dibujar(g, w, h) {
        const top = Math.max(200, fuerzas(90, s.carga, 3).Fbiceps * 1.12), Xp = i => 26 + (i - 3) / 4 * (w - 34), Yp = f => h - 14 - f / top * (h - 22);
        g.font = '9px Figtree,sans-serif'; g.fillStyle = 'rgba(215,230,255,.75)'; for (const i of [3, 4, 5, 6, 7]) g.fillText(`${i} cm`, Xp(i) - 9, h - 2); g.fillText(`${fmt(top, 0)} N`, 0, 9); g.fillText('0', 16, h - 14);
        g.strokeStyle = 'rgba(160,200,230,.2)'; g.beginPath(); g.moveTo(26, Yp(0)); g.lineTo(w, Yp(0)); g.stroke();
        for (const [col, f] of [['#6df0ae', i => fuerzas(90, s.carga, i).Fbiceps], ['#ffc562', () => s.carga * G]]) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (let i = 3; i <= 7.001; i += .2) i === 3 ? g.moveTo(Xp(i), Yp(f(i))) : g.lineTo(Xp(i), Yp(f(i))); g.stroke(); }
        g.fillStyle = '#6df0ae'; g.beginPath(); g.arc(Xp(s.insercion), Yp(fuerzas(90, s.carga, s.insercion).Fbiceps), 3.5, 0, 7); g.fill(); g.fillStyle = 'rgba(215,230,255,.75)'; g.fillText('(codo a 90°)', w - 62, 9);
      }
    },
    alIr(c) {
      enCamara = c;
      if (c === 'musculo' && !dicho.fib) { dicho.fib = 1; avisar('Ampliado miles de veces: la actina y la miosina no se encogen, se deslizan unas entre otras. Los colores son para distinguirlas.', 7); }
    },
    tocar(ray) {
      if (ray.ray.origin.x > 20) return ray.intersectObjects(discosZ, true).length || ray.intersectObject(ejes).length || ray.intersectObject(funda).length ? 'fibra' : undefined;
      if (ray.ray.origin.x < -20) return ray.intersectObject(tabla).length ? 'humero' : undefined;
      const h = ray.intersectObjects([biL.malla, biC.malla, tri.malla, tri2.malla, humero, escapula, radio, cubito], false)[0]; if (!h) return; audio.efecto('toque'); return h.object.userData.id || (h.object === radio || h.object === cubito ? 'codo' : 'humero');
    },
    presionar(ray) { if (Math.abs(ray.ray.origin.x) > 20) return false; const h = ray.intersectObjects([mango, ...discos, radio, cubito], true)[0]; if (!h) return false; tocando = true; return true; },
    mover(ray) { // arrastrar la mano o la mancuerna cambia el ángulo
      const t = -ray.ray.origin.z / ray.ray.direction.z, x = ray.ray.origin.x + ray.ray.direction.x * t, y = ray.ray.origin.y + ray.ray.direction.y * t;
      let a = Math.atan2(x, -(y - EY)) * 180 / Math.PI; if (a < 0) a = x < 0 && y > EY ? 140 : 10; s.anim = null; moverBrazo(s, Math.round(lim(a, 10, 140))); sync(); refrescar();
    },
    soltar() { tocando = false; },
    sobre(ray) { return Math.abs(ray.ray.origin.x) < 20 && ray.intersectObjects([mango, ...discos, biL.malla, tri.malla, humero], true).length > 0; },
    foco: () => esc.orb.d,
    tick(dt, t) {
      const antes = s.angulo; paso(s, dt); if (s.anim) { sync(); deslizando += dt; if (deslizando > .12) { deslizando = 0; refrescar(); } }
      if (s.repeticiones > repAntes) { repAntes = s.repeticiones; audio.efecto('logro'); }
      const cambio = s.angulo - antes;
      const suav = 1 - Math.exp(-dt * 12), vAntes = vis; vis += (s.angulo - vis) * suav; if (Math.abs(vis - s.angulo) < .05) vis = s.angulo; visIns += (s.insercion - visIns) * suav; visCarga += (s.carga - visCarga) * suav;
      const enF = camara.position.x > 20, enL = camara.position.x < -20; brazo.visible = !enF && !enL; for (const o of sala) o.visible = brazo.visible; pizarra.visible = brazo.visible; for (const m of listones) m.visible = brazo.visible; fibra.visible = enF; lamina.visible = enL;
      const e = actualizar(t), moviendo = Math.abs(vis - vAntes) > .02 || Math.abs(cambio) > .01;
      if (fibra.visible) { const contrae = e.activo === 'bíceps'; fase = (fase + dt * (contrae ? (moviendo ? 1.6 : .45) : 0)) % 1; ponerSarcomeros(t, contrae); motasF.userData.u.t.value = t; }
      motas.userData.u.t.value = t;
    }
  };
}
