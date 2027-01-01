// Microbios: lavado de manos, cultivo en placa y selección de bacterias resistentes.
// Los microbios y las moléculas están enormemente ampliados; los números salen de js/modelos/microbios.js.
import { azar, ruido, lim, mez, fmt, suave, matriz, unir, lienzo, mallaSDF, smin, elip, caps, organico, texturaPunto } from '../motor/util.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { fondo } from '../motor/cielo.js';
import { TIPOS, lavado, cultivo, siembra, radio, colonias } from '../modelos/microbios.js';

export function crear({ THREE, escena, camara, esc, audio, avisar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = azar(23), Y = V(0, 1, 0);
  const { L } = laboratorio(esc, escena);
  esc.dof.uniforms.uAp.value = .3; esc.bloom.strength = .22; escena.add(fondo(0x061018, 0x11384a, 0x2a1c52, .8));
  Object.assign(L.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4 }); L.shadow.camera.updateProjectionMatrix(); L.intensity = 3.3;
  const M = matriz(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = V(), b = V(), tam = V(), EU = new THREE.Euler();
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .2, clearcoat: 1, ...o });
  const cromo = fis(0xd5dde4, { metalness: 1, roughness: .12 });
  const etiqueta = (alto, padre = escena, color = '#eaf6ff') => { const tex = lienzo(512, 112, () => { }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); s.scale.set(alto * 4.57, alto, 1); s.renderOrder = 12; padre.add(s); let antes = null; s.escribe = (txt, col = color) => { s.visible = !!txt; if (txt === antes || !txt) { antes = txt; return; } antes = txt; const { g } = tex.userData; g.clearRect(0, 0, 512, 112); g.font = '800 46px Figtree, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const f = Math.min(46, 46 * 450 / g.measureText(txt).width); g.font = `800 ${f}px Figtree, system-ui, sans-serif`; const w = Math.min(508, g.measureText(txt).width + 54); g.fillStyle = 'rgba(12,18,26,.84)'; g.beginPath(); g.roundRect(256 - w / 2, 14, w, 84, 42); g.fill(); g.fillStyle = col; g.fillText(txt, 256, 58, 486); tex.needsUpdate = true; }; return s; };

  // ——— Toalla, palangana, grifo y jabón ———
  const HX = -2.75, HZ = .45;
  pon(torno([[0, .04], [1.35, .06], [1.75, .2], [2.02, .52], [2.14, .56], [2.16, .5], [1.9, .14], [1.5, 0], [0, 0]], 72), fis(0xeef2f4, { roughness: .12, side: THREE.DoubleSide }), HX, 0, HZ);
  const aguaBase = pon(new THREE.CircleGeometry(1.72, 48).rotateX(-Math.PI / 2), fis(0x8fd0e6, { transparent: true, opacity: .45, roughness: .03 }), HX, .2, HZ, escena, false);
  { const tubo = new THREE.CatmullRomCurve3([V(HX, 0, -2.25), V(HX, 2.2, -2.25), V(HX, 3.05, -2.0), V(HX, 3.2, -1.35), V(HX, 2.85, -.85), V(HX, 2.6, -.8)]);
    pon(new THREE.TubeGeometry(tubo, 64, .14, 16), cromo); pon(torno([[0, 0], [.34, 0], [.3, .14], [.17, .2], [.16, .3]]), cromo, HX, 0, -2.25); pon(new THREE.CylinderGeometry(.17, .17, .16, 20), cromo, HX, 2.58, -.8);
    const manija = pon(new THREE.CapsuleGeometry(.07, .6, 4, 12), cromo, HX + .38, 2.0, -2.25); manija.rotation.z = -1.2; }
  const uT = { value: 0 };
  const chorroM = new THREE.ShaderMaterial({ uniforms: { t: uT, a: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'uniform float t;varying vec2 u;varying vec3 n;void main(){u=uv;vec3 p=position;p.xz*=1.+.18*sin(p.y*11.+t*22.)+(1.-uv.y)*.35;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float t,a;varying vec2 u;varying vec3 n;void main(){float s=.5+.5*sin(u.x*38.+sin(u.y*17.+t*15.)*2.);float f=pow(1.-abs(normalize(n).z),1.5);gl_FragColor=vec4(vec3(.55,.8,.95)+s*.3+f*.5,a*(.28+.4*f+.12*s));}' });
  const chorro = pon(new THREE.CylinderGeometry(.11, .11, 1.5, 20, 30, true), chorroM, HX, 1.75, -.8, escena, false);
  { const g = new THREE.Group(); g.position.set(-5.35, 0, .9); escena.add(g);
    pon(torno([[0, 0], [.48, 0], [.52, .1], [.52, 1.15], [.42, 1.35], [.16, 1.45], [.16, 1.6], [0, 1.6]]), fis(0x35b6c9, { transparent: true, opacity: .85, roughness: .1 }), 0, 0, 0, g);
    pon(new THREE.CylinderGeometry(.06, .06, .35, 12), cromo, 0, 1.75, 0, g); pon(new THREE.BoxGeometry(.55, .13, .2), std(0xf4f6f8), .17, 1.95, 0, g);
    const t = lienzo(256, 128, k => { k.fillStyle = '#f7fbfc'; k.beginPath(); k.roundRect(0, 0, 256, 128, 26); k.fill(); k.fillStyle = '#12606e'; k.font = '800 54px Figtree, sans-serif'; k.textAlign = 'center'; k.fillText('JABÓN', 128, 68); k.font = '600 24px Figtree, sans-serif'; k.fillText('20 segundos', 128, 104); });
    pon(new THREE.CylinderGeometry(.535, .535, .52, 32, 1, true, -.8, 1.6), std(0xffffff, { map: t }), 0, .68, 0, g, false); }

  // ——— La mano (superficie suave) ———
  const dedos = [[.6, .4, .95, .17], [.2, .5, 1.28, .19], [-.22, .5, 1.42, .195], [-.63, .42, 1.22, .185]]; // x, arranque, largo, radio
  const fMano = (x, y, z) => {
    let d = elip(x, y, z, 0, 0, .32, .86, .29, .82);
    d = smin(d, caps(x, y, z, [0, -.04, .7], [.04, -.14, 2.15], .55, .44), .4);
    let dd = 1e9; for (const [fx, z0, l, r] of dedos) { const k = fx * .2, m = [fx + k, .02, -z0 - l * .45]; dd = Math.min(dd, caps(x, y, z, [fx * .85, 0, -z0 + .5], m, r * 1.16, r), caps(x, y, z, m, [fx + k * 2, .17, -z0 - l * .98], r, r * .84)); }
    d = smin(d, dd, .11);
    d = smin(d, Math.min(caps(x, y, z, [.5, -.08, .8], [1.22, 0, .18], .33, .23), caps(x, y, z, [1.22, 0, .18], [1.45, .16, -.4], .23, .18)), .2);
    // hueco de la palma y pliegues
    d = Math.max(d, -elip(x, y, z, .04, .55, .12, .46, .36, .52));
    for (const [fx, z0, l] of dedos) for (const t of [.06, .46, .73]) { const zz = -z0 - l * t; if (Math.abs(x - fx - fx * .4 * t) < .2) d += .016 * Math.exp(-(((z - zz) / .028) ** 2)) * (y > 0 ? 1 : .2); }
    return d;
  };
  const linea = (x, z, pts) => { let m = 9; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, caps(x, 0, z, [pts[i][0], 0, pts[i][1]], [pts[i + 1][0], 0, pts[i + 1][1]], 0)); return m; };
  const piel = C(0xb97856), pliegue = C(0x8a4c38), rosa = C(0xc9806a), col = C(0);
  const lineas = [[[-.74, -.05], [-.3, .02], [.1, -.06], [.4, -.24]], [[-.7, .3], [-.2, .24], [.25, .34], [.55, .16]], [[.62, -.02], [.3, .22], [.18, .6], [.22, 1.0]], [[-.5, 1.02], [0, 1.08], [.45, 1.0]]];
  const manoG = mallaSDF(fMano, [-1.1, -.75, -2.0], [1.75, .6, 2.35], .038, (x, y, z, nx, ny) => {
    col.copy(piel).lerp(rosa, lim((-z - .7) * .5 + ruido(x * 3, y * 3, z * 3) * .35 + (Math.hypot(x, z - .3) > .55 ? .12 : -.1), 0, 1));
    if (ny > .2) { let m = 9; for (const l of lineas) m = Math.min(m, linea(x + ruido(z * 7) * .018, z, l)); col.lerp(pliegue, .55 * Math.exp(-((m / .022) ** 2))); for (const [fx, z0, l] of dedos) for (const t of [.06, .46, .73]) if (Math.abs(x - fx - fx * .4 * t) < .2) col.lerp(pliegue, .6 * Math.exp(-(((z + z0 + l * t) / .03) ** 2))); }
    return col.multiplyScalar(1 + ruido(x * 16, y * 16, z * 16) * .07);
  });
  const mano = new THREE.Group(); mano.position.set(HX - .1, 1.28, HZ + .05); mano.rotation.x = .5; escena.add(mano);
  pon(manoG, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, clearcoat: .22, clearcoatRoughness: .4, sheen: .4, sheenColor: C(0xffb0a0) }), 0, 0, 0, mano);
  pon(torno([[0, 0], [.5, 0], [.57, .1], [.57, .75], [0, .75]], 40), std(0x2f6f9f, { roughness: .85 }), .04, -.14, 1.88, mano).rotation.x = Math.PI / 2;

  // ——— Microbios sobre la mano ———
  const formaBact = () => { const l = [{ geo: new THREE.CapsuleGeometry(.34, .75, 5, 10), m: matriz(0, 0, 0, 0, 0, Math.PI / 2) }]; for (const s of [-.14, .14]) { const p = []; for (let i = 0; i <= 8; i++) p.push(V(-.7 - i * .16, Math.sin(i * 1.3) * .14 + s * i * .25, s * i * .3)); l.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 16, .045, 4) }); } return unir(l); };
  const formaVirus = () => { const l = [{ geo: new THREE.IcosahedronGeometry(.5, 1) }]; const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, vistos = []; for (let i = 0; i < ico.count; i++) { a.fromBufferAttribute(ico, i); if (vistos.some(v => v.distanceTo(a) < .1)) continue; vistos.push(a.clone()); q.setFromUnitVectors(Y, a.normalize()); l.push({ geo: new THREE.CylinderGeometry(.13, .04, .42, 5, 1, true), m: new THREE.Matrix4().compose(a.clone().multiplyScalar(.65), q, V(1, 1, 1)) }); } return unir(l); };
  const formaHongo = () => unir([{ geo: new THREE.SphereGeometry(.55, 14, 10), m: matriz(0, 0, 0, 0, 0, 0, 1.15, 1, 1) }, { geo: new THREE.SphereGeometry(.34, 12, 9), m: matriz(.68, .18, .1) }, { geo: new THREE.SphereGeometry(.2, 10, 8), m: matriz(1.06, .3, .16) }]);
  const NG = 240, colorT = { bacteria: 0x7ed321, virus: 0xd94cc8, hongo: 0xe8b52a };
  const matG = Object.fromEntries(Object.entries(colorT).map(([k, c]) => [k, organico(c, { borde: 0xffffd0, fb: .8, brillo: .5, rug: .3 })]));
  const formas = { bacteria: formaBact(), virus: formaVirus(), hongo: formaHongo() };
  const germenes = Object.fromEntries(Object.keys(formas).map(k => { const im = new THREE.InstancedMesh(formas[k], matG[k], NG); im.frustumCulled = false; mano.add(im); return [k, im]; }));
  const sitios = (() => {
    const p = manoG.attributes.position, n = manoG.attributes.normal, cand = []; for (let i = 0; i < p.count; i++) if (n.getY(i) > .45 && p.getZ(i) < 1.3) cand.push(i);
    return Array.from({ length: NG }, (_, k) => { const i = cand[Math.floor(R() * cand.length)], nor = V().fromBufferAttribute(n, i); return { p: V().fromBufferAttribute(p, i).addScaledVector(nor, .028), q: new THREE.Quaternion().setFromUnitVectors(Y, nor), giro: R() * 6.3, e: .75 + R() * .5, orden: ((k * .6180339) % 1), cae: 9 }; });
  })();

  // ——— Espuma ———
  const NE = 330, espuma = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .5, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.25, emissive: 0x4a5a66, depthWrite: false }), NE); espuma.frustumCulled = false; espuma.renderOrder = 5; mano.add(espuma);
  const burb = Array.from({ length: NE }, (_, k) => { const s = sitios[k % NG]; return { p: s.p.clone().add(V((R() - .5) * .16, .01 + R() * .07, (R() - .5) * .16)), r: .016 + R() ** 3 * .1, f: R() * 6 }; });
  const NGO = 80, gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 8, 6), fis(0xbfe8ff, { transparent: true, opacity: .7, emissive: 0x204050 }), NGO); gotas.frustumCulled = false; escena.add(gotas);

  // ——— Placa de cultivo ———
  const PX = 2.45, RP = 1.95, placa = new THREE.Group(); placa.position.set(PX, 1.05, .55); placa.rotation.x = .5; escena.add(placa);
  pon(torno([[0, 0], [1.1, 0], [1.1, .1], [.3, .2], [.26, .74], [0, .74]], 48), std(0x222a33, { metalness: .6, roughness: .4 }), PX, 0, .5);
  const agar = std(0xb9702a, { roughness: .22, emissive: 0x2a1202 }); pon(new THREE.CylinderGeometry(RP, RP, .14, 96), agar, 0, .07, 0, placa);
  pon(torno([[0, -.02], [RP + .08, -.02], [RP + .1, .42], [RP + .16, .42], [RP + .16, .38], [RP + .13, 0], [RP + .08, -.06], [0, -.06]], 96), vidrio(0xdff6ff, .14), 0, 0, 0, placa, false);
  pon(new THREE.TorusGeometry(RP + .13, .025, 8, 96).rotateX(Math.PI / 2), fis(0xcfeaf5, { transparent: true, opacity: .6 }), 0, .42, 0, placa, false);
  const NC = 175, domoG = new THREE.SphereGeometry(1, 16, 7, 0, 6.3, 0, Math.PI / 2); { const p = domoG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + ruido(x * 3, z * 3) * .16; p.setX(i, x * k); p.setZ(i, z * k); } domoG.computeVertexNormals(); }
  const colMat = fis(0xffffff, { roughness: .25, emissive: 0x181408 }), domos = new THREE.InstancedMesh(domoG, colMat, NC); domos.receiveShadow = true; domos.frustumCulled = false; placa.add(domos);
  const muertas = new THREE.InstancedMesh(new THREE.TorusGeometry(1, .14, 5, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: .22, depthWrite: false }), NC); muertas.frustumCulled = false; placa.add(muertas);
  const pelusaG = (() => { const l = [{ geo: new THREE.SphereGeometry(1, 10, 4, 0, 6.3, 0, Math.PI / 2), m: matriz(0, 0, 0, 0, 0, 0, .55, .4, .55) }], r = azar(9); for (let i = 0; i < 44; i++) { const an = r() * 6.3, d = .35 + r() * .65, h = (1 - d) * .45 + r() * .12; a.set(0, .05, 0); b.set(Math.cos(an) * d, h, Math.sin(an) * d); q.setFromUnitVectors(Y, b.clone().sub(a).normalize()); l.push({ geo: new THREE.CylinderGeometry(.008, .026, b.distanceTo(a), 3, 1, true), m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(1, 1, 1)) }); } return unir(l); })();
  const pelusa = new THREE.InstancedMesh(pelusaG, std(0xffffff, { roughness: .9, emissive: 0x1a2a22 }), NC); pelusa.frustumCulled = false; placa.add(pelusa);
  const halo = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaPunto(), transparent: true, depthWrite: false, opacity: .8 }), NC); halo.frustumCulled = false; placa.add(halo);
  const rotPlaca = etiqueta(.46); rotPlaca.position.set(PX, .36, 2.75);
  const rotVirus = etiqueta(.42, placa, '#ffd0f4'); rotVirus.position.set(0, .75, 0);
  // pipeta de antibiótico
  const pipeta = new THREE.Group(); escena.add(pipeta);
  pon(new THREE.CylinderGeometry(.13, .13, 1.4, 20, 1, true), vidrio(0xdff6ff, .2), 0, .9, 0, pipeta, false); pon(new THREE.CylinderGeometry(.11, .02, .35, 16), fis(0x3aa0ff, { transparent: true, opacity: .8, emissive: 0x0a3060 }), 0, .05, 0, pipeta, false);
  pon(new THREE.CylinderGeometry(.1, .1, .8, 16), fis(0x3aa0ff, { transparent: true, opacity: .75, emissive: 0x0a3060 }), 0, .65, 0, pipeta, false); pon(new THREE.SphereGeometry(.22, 20, 14), std(0xc0392b, { roughness: .6 }), 0, 1.72, 0, pipeta).scale.y = 1.3;
  { const g = new THREE.Group(); g.position.set(5.05, 0, 1.1); g.rotation.y = -.4; escena.add(g); pon(torno([[0, 0], [.34, 0], [.36, .08], [.36, .7], [.2, .82], [.2, .95], [0, .95]]), fis(0x8a4a14, { transparent: true, opacity: .85 }), 0, 0, 0, g); pon(new THREE.CylinderGeometry(.23, .23, .17, 20), std(0xf1f1ee), 0, 1.02, 0, g);
    const t = lienzo(256, 128, k => { k.fillStyle = '#f4f8ff'; k.fillRect(0, 0, 256, 128); k.fillStyle = '#17458c'; k.font = '800 30px Figtree, sans-serif'; k.textAlign = 'center'; k.fillText('ANTIBIÓTICO', 128, 56); k.font = '600 20px Figtree, sans-serif'; k.fillText('solo contra bacterias', 128, 98); }); pon(new THREE.CylinderGeometry(.368, .368, .4, 32, 1, true, -1.2, 2.4), std(0xffffff, { map: t }), 0, .38, 0, g, false); }

  // ——— Muestras ampliadas: bacteria, virus y hongo ———
  const muestras = {}; const MX = { bacteria: -.55, virus: 1.75, hongo: 4.05 };
  for (const k of Object.keys(MX)) {
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.position.set(MX[k], 3.75, -1.6); g.add(cuerpo); escena.add(g);
    pon(new THREE.SphereGeometry(.98, 48, 32), vidrio(0xcfefff, .07), 0, 0, 0, g, false).renderOrder = 6;
    const aro = pon(new THREE.TorusGeometry(1.02, .035, 10, 80), fis(0xc9a15a, { metalness: 1, roughness: .25 }), 0, 0, 0, g, false);
    const disco = pon(new THREE.CircleGeometry(.98, 48), new THREE.MeshBasicMaterial({ color: 0x07141c, transparent: true, opacity: .78 }), 0, 0, -.45, g, false);
    pon(new THREE.CylinderGeometry(.025, .025, 2.9, 8), fis(0xc9a15a, { metalness: 1, roughness: .3 }), 0, -2.4, -.35, g, false);
    const e = etiqueta(.38, g); e.position.set(0, -1.28, .2); e.escribe(`${k === 'hongo' ? 'Hongo' : TIPOS[k].n} · ${k === 'virus' ? '0.1' : TIPOS[k].tam} µm`);
    muestras[k] = { g, cuerpo, aro, disco, k: 0 };
  }
  { const c = muestras.bacteria.cuerpo, m = organico(0x6ec21a, { borde: 0xecff8a, fb: .75, relieve: .05, escala: 12, brillo: .1, opaco: .88 }); pon(new THREE.CapsuleGeometry(.25, .52, 12, 32).rotateZ(Math.PI / 2), m, 0, 0, 0, c);
    const adn = []; for (let i = 0; i <= 60; i++) adn.push(V(Math.sin(i * .9) * .2 + Math.cos(i * .37) * .1, Math.sin(i * 1.7) * .11, Math.cos(i * 1.3) * .22)); pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(adn), 200, .016, 5), std(0xfff3a0, { emissive: 0x807020 }), 0, 0, .12, c);
    for (let f = 0; f < 4; f++) { const p = []; for (let i = 0; i <= 12; i++) p.push(V(-.46 - i * .036, Math.sin(i * .8 + f) * .08 + (f - 1.5) * i * .022, Math.cos(i * .8 + f) * .08)); pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, .014, 5), m, 0, 0, 0, c, false); }
    for (let i = 0; i < 70; i++) { const u = R() * .52 - .26, an = R() * 6.3; a.set(0, Math.cos(an), Math.sin(an)); const s = pon(new THREE.CylinderGeometry(.005, .005, .11, 3), m, u, a.y * .29, a.z * .29, c, false); s.quaternion.setFromUnitVectors(Y, a); }
    c.rotation.z = .35; }
  { const c = muestras.virus.cuerpo, m = organico(0xc23aa8, { borde: 0xffc0f0, fb: .8, brillo: .08, relieve: .08, escala: 9 }), punta = organico(0xffb040, { borde: 0xfff0c0, fb: .7, brillo: .2 }); pon(new THREE.IcosahedronGeometry(.42, 5), m, 0, 0, 0, c);
    const tg = new THREE.CylinderGeometry(.022, .03, .16, 6), bg = new THREE.SphereGeometry(.052, 10, 8); for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 23, r = Math.sqrt(1 - y * y), f = i * 2.4; a.set(Math.cos(f) * r, y, Math.sin(f) * r); const s = pon(tg, punta, a.x * .49, a.y * .49, a.z * .49, c, false); s.quaternion.setFromUnitVectors(Y, a); pon(bg, punta, a.x * .58, a.y * .58, a.z * .58, c, false); } }
  { const c = muestras.hongo.cuerpo, hifa = organico(0xd8c890, { borde: 0xfff4c0, fb: .7, brillo: .06 }), espora = organico(0x5aa878, { borde: 0xd0ffe0, fb: .7, brillo: .1, relieve: .04, escala: 14 });
    for (let i = 0; i < 5; i++) { const p = [V(0, -.5, 0)]; for (let k = 1; k <= 4; k++) p.push(V((i - 2) * k * .13 + Math.sin(i + k * 2) * .06, -.5 - Math.sin(k * .7) * .08 + (R() - .5) * .08, (R() - .5) * .3)); pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, .035, 6), hifa, 0, 0, 0, c, false); }
    pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -.52, 0), V(.04, -.15, 0), V(0, .12, 0)]), 20, .055, 8), hifa, 0, 0, 0, c, false);
    const sg = new THREE.SphereGeometry(.065, 12, 9); for (const [dx, dz] of [[-.35, 0], [-.18, .12], [0, -.08], [.18, .1], [.35, 0]]) { pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .1, 0), V(dx * .6, .25, dz * .6), V(dx, .34, dz)]), 16, .028, 6), hifa, 0, 0, 0, c, false); for (let k = 0; k < 4; k++) pon(sg, espora, dx * (1 + k * .13), .41 + k * .11, dz, c, false); } }

  // ——— Vista del jabón: un virus con envoltura grasa ———
  const JY = -40, jab = new THREE.Group(); jab.position.set(0, JY, 0); escena.add(jab);
  const lj = new THREE.PointLight(0xfff0e0, 60, 20, 1.6); lj.position.set(3, 3, 5); jab.add(lj); const lj2 = new THREE.PointLight(0x60a0ff, 30, 16, 1.5); lj2.position.set(-4, -1, 2); jab.add(lj2);
  const RV = 1.7, virus = new THREE.Group(); jab.add(virus);
  pon(new THREE.IcosahedronGeometry(1.15, 8), organico(0x7a2a90, { borde: 0xe0a0ff, fb: .8, relieve: .1, escala: 4, opaco: .38 }), 0, 0, 0, virus).renderOrder = 3;
  { const p = []; for (let i = 0; i <= 90; i++) p.push(V(Math.sin(i * .41) * .55 + Math.sin(i * 1.3) * .2, Math.sin(i * .29 + 1) * .65 + Math.cos(i * 1.7) * .15, Math.cos(i * .53) * .55 + Math.sin(i * .97) * .2)); var arn = pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 300, .055, 8), std(0xfff08a, { emissive: 0xa08a20 }), 0, 0, 0, virus); }
  const NL = 760, cab = new THREE.SphereGeometry(.1, 10, 8), lip = new THREE.InstancedMesh(cab, organico(0xe86aa0, { borde: 0xffd8ec, fb: .6 }), NL), colas = new THREE.InstancedMesh(new THREE.CylinderGeometry(.022, .022, .34, 5).translate(0, -.22, 0), std(0xf0c060), NL); lip.frustumCulled = colas.frustumCulled = false; virus.add(lip, colas);
  const lips = Array.from({ length: NL }, (_, i) => { const y = 1 - (i + .5) * 2 / NL, r = Math.sqrt(1 - y * y), f = i * 2.39996, d = V(Math.cos(f) * r, y, Math.sin(f) * r); return { d, q: new THREE.Quaternion().setFromUnitVectors(Y, d), o: R(), fuga: V(R() - .5, R() - .5, R() - .5).multiplyScalar(2.2) }; });
  const espigas = Array.from({ length: 30 }, (_, i) => { const y = 1 - (i + .5) / 15, r = Math.sqrt(1 - y * y), f = i * 2.39996, d = V(Math.cos(f) * r, y, Math.sin(f) * r), g = new THREE.Group(), m = organico(0xffa030, { borde: 0xfff0b0, fb: .7, brillo: .15 }); pon(new THREE.CylinderGeometry(.04, .07, .45, 8), m, 0, .22, 0, g, false); pon(new THREE.SphereGeometry(.14, 12, 9), m, 0, .5, 0, g, false); g.position.copy(d).multiplyScalar(RV); g.quaternion.setFromUnitVectors(Y, d); virus.add(g); return { g, d, o: R() }; });
  const NJ = 260, jCab = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 14, 10), organico(0x40b8ff, { borde: 0xd8f4ff, fb: .8, brillo: .18 }), NJ), jCola = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .02, .5, 6).translate(0, -.32, 0), std(0xffe27a, { emissive: 0x403000 }), NJ); jCab.frustumCulled = jCola.frustumCulled = false; jab.add(jCab, jCola);
  const jabs = Array.from({ length: NJ }, (_, i) => { const y = 1 - (i + .5) * 2 / NJ, r = Math.sqrt(1 - y * y), f = i * 2.39996 + 1, d = V(Math.cos(f) * r, y, Math.sin(f) * r); return { d, libre: V((R() - .5) * 11, (R() - .5) * 6, (R() - .5) * 5 - 1), o: R(), fase: R() * 6.3, grupo: i % 9 }; });
  const centros = Array.from({ length: 9 }, (_, i) => V(Math.cos(i * .7 + .3) * (3.1 + (i % 3) * .6), Math.sin(i * .7 + .3) * (2 + (i % 2) * .4), (i % 3 - 1) * 1.1));
  const rotJab = etiqueta(.66, jab); rotJab.position.set(0, -2.9, 1);

  // ——— Estado ———
  const val = { jabon: false, segundos: 5, antibiotico: false, horas: 0, tipo: 'bacteria' };
  let quedan = 100, anim = null, qVis = 100, semillas = siembra(100), hVis = 0, sucioPlaca = true, jk = 0, espk = 0, tPipeta = 9, dicho = false, enCamara = 'inicio', rot = '';
  const primerAviso = () => { if (!dicho) { dicho = true; avisar('Los microbios están enormemente ampliados: de verdad son invisibles a simple vista. Los colores son para distinguirlos.', 7); } };

  const pintaPlaca = () => {
    sucioPlaca = false; const tipo = val.tipo, anti = val.antibiotico && tipo === 'bacteria', escala = (RP - .2), base = .1 * Math.min(1, Math.sqrt(90 / Math.max(semillas.length, 1))) + .045;
    for (let i = 0; i < NC; i++) {
      const c = semillas[i], r = c ? radio(c, hVis, val.antibiotico, tipo) : 0;
      let dom = 0, pel = 0, mu = 0;
      if (c) { a.set(c.x * escala, .14, c.y * escala); if (r > 0) { if (tipo === 'hongo') pel = r * (.2 + c.v * .12); else dom = r * base * (.75 + c.v * .5) * (anti ? 1.7 : 1); } else if (anti && !c.res && radio(c, hVis, false, tipo) > 0) mu = radio(c, hVis, false, tipo) * base * .8; }
      domos.setMatrixAt(i, M.compose(a, q.identity(), tam.set(dom, dom * .55, dom)));
      muertas.setMatrixAt(i, M.compose(a, q, tam.setScalar(mu)));
      pelusa.setMatrixAt(i, M.compose(a, q.setFromAxisAngle(Y, i), tam.set(pel, pel * .8, pel)));
      a.y = .145; halo.setMatrixAt(i, M.compose(a, q.identity(), tam.setScalar(dom * 1.9 + pel * 1.35)));
      if (c) { domos.setColorAt(i, col.setHex(c.res ? 0xff2f7a : 0xf7e7a8)); halo.setColorAt(i, col.setHex(tipo === 'hongo' ? 0x9fd8b8 : c.res ? 0xff6aa0 : 0xfff0b8)); pelusa.setColorAt(i, col.setHex(c.v > .5 ? 0x8fc9a0 : 0xd8e6d0)); }
    }
    domos.visible = tipo === 'bacteria'; muertas.visible = anti; pelusa.visible = tipo === 'hongo'; halo.visible = tipo !== 'virus';
    for (const m of [domos, muertas, pelusa, halo]) { m.count = semillas.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    const n = colonias(semillas, val.horas, val.antibiotico, tipo);
    rotPlaca.escribe(`${fmt(val.horas, 0)} h a 37 °C · ${n} colonia${n === 1 ? '' : 's'}`);
    rotVirus.escribe(tipo === 'virus' ? 'Los virus no crecen en agar: necesitan células' : '');
  };
  pintaPlaca();

  const lavar = () => {
    primerAviso(); const meta = lavado(val.segundos, val.jabon);
    anim = { t: 0, D: lim(1.4 + val.segundos * .11, 1.4, 5), seg: val.segundos, jabon: val.jabon, s: 0, q: 100 };
    quedan = meta; qVis = 100; semillas = siembra(meta); sucioPlaca = true; sitios.forEach(s => s.cae = 9); audio.efecto('gota');
  };

  const camaras = { inicio: { pos: [.1, 6.2, 12.4], mira: [-.1, 1.8, -.2], fov: 42, ampMax: 2 }, mano: { pos: [-2.3, 5.4, 6.4], mira: [-2.8, 1.15, .2], fov: 40 }, placa: { pos: [2.45, 5.9, 5.8], mira: [2.45, .95, .6], fov: 40 }, jabon: { pos: [0, JY + .8, 10.4], mira: [0, JY - .15, 0], fov: 40 } };
  if (esc.w < esc.h) camaras.inicio.fov = 48;

  return {
    ambiente: 'fluido', camaras, valores: val, sueloCamara: p => p.y > -20 ? .6 : -99,
    get puntos() {
      if (enCamara === 'jabon') return [{ id: 'jabon', n: 'Moléculas de jabón', p: [-2.6, JY + 1.7, .6], cam: 'jabon' }, { id: 'virus', n: 'Virus con envoltura', p: [0, JY + 2.15, 0], cam: 'jabon' }];
      return [{ id: 'bacteria', n: 'Bacteria', p: [MX.bacteria, 4.8, -1.6], cam: 'placa' }, { id: 'virus', n: 'Virus', p: [MX.virus, 4.8, -1.6], cam: 'jabon' }, { id: 'hongo', n: 'Hongo', p: [MX.hongo, 4.8, -1.6], cam: 'inicio' }, { id: 'jabon', n: 'Jabón', p: [-5.35, 2.35, .9], cam: 'jabon' }];
    },
    controles: [
      { id: 'jabon', t: 's', n: 'Usar jabón' }, { id: 'segundos', t: 'r', n: 'Tiempo frotando', min: 0, max: 40, paso: 1, u: 's', d: 0 }, { id: 'lavar', t: 'b', n: 'Lavar las manos', pri: 1 },
      { id: 'tipo', t: 'o', n: 'Microbio', op: [['bacteria', 'Bacteria'], ['virus', 'Virus'], ['hongo', 'Hongo']] },
      { id: 'horas', t: 'r', n: 'Horas de incubación', min: 0, max: 24, paso: 1, u: 'h', d: 0 }, { id: 'antibiotico', t: 's', n: 'Antibiótico en la placa' }
    ],
    poner(id, v) {
      if (id === 'lavar') { lavar(); return; }
      primerAviso();
      if (id === 'jabon') { val.jabon = !!v; audio.efecto('burbuja'); if (val.jabon && enCamara === 'jabon') audio.efecto('chispa', .3); }
      else if (id === 'segundos') val.segundos = lim(Math.round(+v || 0), 0, 40);
      else if (id === 'horas') { val.horas = lim(+v || 0, 0, 24); sucioPlaca = true; audio.efecto('toque'); }
      else if (id === 'antibiotico') {
        val.antibiotico = !!v; sucioPlaca = true; tPipeta = val.antibiotico ? 0 : 9; audio.efecto('gota');
        if (val.antibiotico) avisar(val.tipo === 'bacteria' ? 'Mueren las sensibles. Las pocas resistentes (rosadas, al inicio 4 %, cifra exagerada) quedan sin competencia y se multiplican. Sube las horas.' : `El antibiótico no hace nada contra ${val.tipo === 'virus' ? 'los virus' : 'los hongos'}: solo sirve contra bacterias, y lo receta un médico.`, 8);
      } else if (id === 'tipo') { if (!TIPOS[v]) return; val.tipo = v; sucioPlaca = true; sitios.forEach(s => s.cae = 9); audio.efecto('toque'); }
    },
    estado() {
      return { quedan, jabon: val.jabon, segundos: val.segundos, colonia: colonias(semillas, val.horas, val.antibiotico, val.tipo), resistentes: cultivo(val.horas, val.antibiotico, val.tipo).resistentes, tipo: val.tipo, tamano: TIPOS[val.tipo].tam, antibiotico: val.antibiotico, horas: val.horas };
    },
    lecturas() {
      const e = this.estado(), lavando = anim && anim.t < anim.D;
      return [
        [lavando ? 'Lavando…' : 'Quedan en la mano', lavando ? `${fmt(anim.s, 0)} s · ${fmt(anim.q, 0)} %` : `${fmt(quedan, quedan < 10 ? 1 : 0)} %`],
        ['Microbio', `${TIPOS[e.tipo].n.split(' (')[0]} ≈ ${e.tipo === 'virus' ? '0.1' : e.tamano} µm`],
        ['Colonias visibles', `${e.colonia}`],
        ['Resistentes al antibiótico', e.tipo === 'bacteria' ? `${fmt(e.resistentes, e.resistentes < 10 ? 1 : 0)} %` : 'no aplica'],
        ['Antibiótico', val.antibiotico ? (e.tipo === 'bacteria' ? 'actúa sobre bacterias' : 'no tiene efecto') : 'no']
      ];
    },
    grafica: {
      titulo: 'Crecimiento en la placa (escala logarítmica)', leyenda: [['Sensibles', '#f2dc8a'], ['Resistentes', '#ff5a96']],
      dibujar(g, w, h) {
        const X = t => 26 + t / 24 * (w - 32), Yl = v => h - 13 - lim((Math.log10(Math.max(v, .01)) + 2) / 8, 0, 1) * (h - 18);
        g.font = '9px Figtree,sans-serif'; g.lineWidth = 1; g.strokeStyle = 'rgba(200,230,255,.15)'; g.fillStyle = 'rgba(220,240,255,.75)';
        for (const [v, t] of [[.01, '0.01'], [1, '1'], [100, '100'], [1e4, '10⁴'], [1e6, '10⁶']]) { g.beginPath(); g.moveTo(26, Yl(v)); g.lineTo(w, Yl(v)); g.stroke(); g.fillText(t, 1, Yl(v) + 3); }
        for (let t = 0; t <= 24; t += 6) g.fillText(t + ' h', X(t) - 7, h - 2);
        if (val.tipo === 'virus') { g.textAlign = 'center'; g.fillText('Los virus no se multiplican fuera de una célula', w / 2 + 12, h / 2); g.textAlign = 'left'; return; }
        const pts = []; for (let t = 0; t <= 24; t++) pts.push(cultivo(t, val.antibiotico, val.tipo));
        for (const [k, c] of val.tipo === 'hongo' ? [['S', '#9fd8b8']] : [['S', '#f2dc8a'], ['R', '#ff5a96']]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); pts.forEach((p, t) => t ? g.lineTo(X(t), Yl(p[k])) : g.moveTo(X(t), Yl(p[k]))); g.stroke(); }
        g.strokeStyle = '#fff'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(val.horas), 2); g.lineTo(X(val.horas), h - 13); g.stroke(); g.setLineDash([]);
      }
    },
    alIr(c) { enCamara = c; esc.dof.uniforms.uAp.value = c === 'jabon' ? .08 : .3; if (c === 'jabon' && !val.jabon) avisar('Activa «Usar jabón» y mira qué le pasa a la envoltura grasa del virus.', 6); else if (c === 'jabon') jk = 0; primerAviso(); },
    tocar(ray) {
      const o = ray.ray.origin, cerca = (p, r) => ray.ray.distanceToPoint(p) < r;
      let id; if (o.y < -20) id = cerca(a.set(0, JY, 0), 2) ? 'virus' : cerca(a.set(0, JY, 0), 4.5) ? 'jabon' : undefined;
      else if (cerca(a.set(-5.35, 1, .9), .9)) id = 'jabon';
      else for (const k in MX) if (cerca(a.set(MX[k], 3.75, -1.6), 1)) id = k;
      if (id) audio.efecto('burbuja'); return id;
    },
    sobre(ray) { return ray.ray.origin.y > -20 && [...Object.values(MX).map(x => a.clone().set(x, 3.75, -1.6)), V(-5.35, 1, .9)].some(p => ray.ray.distanceToPoint(p) < .95); },
    tick(dt, t) {
      uT.value = t; tPipeta += dt;
      // lavado
      let lavando = false, frota = 0;
      if (anim) { anim.t += dt; const k = lim(anim.t / (anim.D * .9), 0, 1); anim.s = anim.seg * k; anim.q = lavado(anim.s, anim.jabon); qVis = anim.q; lavando = anim.t < anim.D; frota = lavando ? suave(0, .3, anim.t) * suave(anim.D, anim.D - .4, anim.t) : 0;
        if (anim.t >= anim.D && !anim.fin) { anim.fin = true; audio.efecto(quedan < 10 ? 'logro' : 'toque'); avisar(anim.seg < 20 || !anim.jabon ? `Quedan ≈ ${fmt(quedan, 0)} %. Prueba con jabón y al menos 20 segundos, sin olvidar dorso, dedos y uñas.` : `Buen lavado: quedan ≈ ${fmt(quedan, 1)} %. Ahora incuba la placa y compara.`, 6); } }
      else qVis = quedan;
      chorroM.uniforms.a.value += ((lavando ? 1 : 0) - chorroM.uniforms.a.value) * Math.min(1, dt * 8); chorro.visible = chorroM.uniforms.a.value > .02;
      mano.position.x = HX - .1 + Math.sin(t * 11) * .09 * frota; mano.position.z = HZ + .05 + Math.cos(t * 11) * .05 * frota; mano.rotation.z = Math.sin(t * 11) * .09 * frota;
      aguaBase.position.y = .2 + frota * .03 + Math.sin(t * 2) * .004;
      // gérmenes
      for (const k in germenes) germenes[k].visible = k === val.tipo;
      const gm = germenes[val.tipo], escG = val.tipo === 'virus' ? .055 : val.tipo === 'hongo' ? .055 : .048;
      sitios.forEach((s, i) => {
        const vivo = s.orden * 100 < qVis; if (vivo) s.cae = 9; else if (s.cae === 9 && lavando) s.cae = 0; else if (s.cae < 9) s.cae += dt;
        let e = vivo ? s.e : s.cae < .8 ? s.e * (1 - s.cae / .8) : 0;
        a.copy(s.p); if (!vivo && s.cae < .8) { a.y += .1 * s.cae - s.cae * s.cae * .5; a.z += s.cae * .7; } else a.y += Math.sin(t * 3 + s.giro) * .004;
        q.copy(s.q).multiply(q2.setFromAxisAngle(Y, s.giro + Math.sin(t * .7 + i) * .4));
        gm.setMatrixAt(i, M.compose(a, q, tam.setScalar(e * escG)));
      }); gm.instanceMatrix.needsUpdate = true;
      // espuma
      const metaE = anim?.jabon && anim.t < anim.D + .8 ? Math.min(1, anim.t * 1.6) * Math.min(1, .35 + anim.seg / 20) : 0; espk += (metaE - espk) * Math.min(1, dt * (metaE > espk ? 6 : 1.6));
      espuma.visible = espk > .02; if (espuma.visible) { burb.forEach((g, i) => { a.copy(g.p); a.y += Math.sin(t * 4 + g.f) * .012; a.x += Math.sin(t * 9 + g.f) * .03 * frota; espuma.setMatrixAt(i, M.compose(a, q.identity(), tam.setScalar(g.r * lim(espk * 2 - (i / NE), 0, 1) * (1 + .08 * Math.sin(t * 3 + g.f))))); }); espuma.instanceMatrix.needsUpdate = true; }
      gotas.visible = lavando; if (lavando) { for (let i = 0; i < NGO; i++) { const f = (t * (1.3 + (i % 5) * .12) + i * .137) % 1, an = i * 2.4; if (i < NGO / 2) { a.set(HX + Math.cos(an) * f * (.5 + (i % 7) * .15), 1.25 + f * .5 - f * f * 1.5, HZ - .5 + Math.sin(an) * f * .8); } else a.set(HX + Math.cos(an) * (.3 + (i % 9) * .1), 1.2 - f * f * 1.05, HZ - .2 + Math.sin(an) * .9); gotas.setMatrixAt(i, M.compose(a, q.identity(), tam.set(1, 1.5, 1).multiplyScalar(1 - f * .5))); } gotas.instanceMatrix.needsUpdate = true; }
      // placa
      if (hVis !== val.horas) { const d = val.horas - hVis; hVis += Math.sign(d) * Math.min(Math.abs(d), dt * (10 + Math.abs(d) * 2)); sucioPlaca = true; }
      if (sucioPlaca) pintaPlaca();
      agar.color.lerp(col.setHex(val.antibiotico ? 0x7a6a62 : 0xb9702a), Math.min(1, dt * 2));
      { const k = tPipeta < 2.4 ? suave(0, .7, tPipeta) - suave(1.6, 2.4, tPipeta) : 0; pipeta.visible = k > .02; pipeta.position.set(mez(4.9, PX + .3, k), mez(2.4, 1.9, k), mez(-.6, .4, k)); pipeta.rotation.z = mez(.25, -.1, k); }
      // muestras
      for (const k in muestras) { const m = muestras[k]; m.k += ((k === val.tipo ? 1 : 0) - m.k) * Math.min(1, dt * 5); m.g.scale.setScalar(.86 + .2 * m.k); m.g.position.y = 3.75 + Math.sin(t * .8 + MX[k]) * .05; m.cuerpo.rotation.y = Math.sin(t * .5 + MX[k]) * .5 + (k === 'virus' ? t * .25 : 0); m.aro.material.emissive?.setHex(0x000000); m.aro.scale.setScalar(1 + .015 * m.k * Math.sin(t * 3)); m.disco.material.color.setHex(0x07141c).lerp(col.setHex(0x0e4a58), m.k); }
      // vista del jabón
      jab.visible = camara.position.y < -6; if (jab.visible) {
        jk = val.jabon ? Math.min(1, jk + dt / 7) : Math.max(0, jk - dt / 1.5);
        virus.rotation.y = t * .18; virus.rotation.x = Math.sin(t * .23) * .15;
        const rompe = suave(.35, 1, jk);
        lips.forEach((l, i) => { const s = lim((rompe * 1.35 - l.o) * 3, 0, 1); a.copy(l.d).multiplyScalar(RV + Math.sin(t * 2 + i) * .012 + s * 2.2).addScaledVector(l.fuga, s); q.copy(l.q); const e = 1 - suave(.55, 1, s); lip.setMatrixAt(i, M.compose(a, q, tam.setScalar(e))); colas.setMatrixAt(i, M); });
        lip.instanceMatrix.needsUpdate = colas.instanceMatrix.needsUpdate = true;
        espigas.forEach(e => { const s = lim((rompe * 1.4 - e.o) * 2, 0, 1); e.g.position.copy(e.d).multiplyScalar(RV + s * 3); e.g.scale.setScalar(1 - suave(.5, 1, s)); });
        arn.scale.setScalar(.8 + rompe * .2); arn.rotation.z = rompe * t * .4;
        const llega = suave(0, .45, jk);
        virus.updateMatrix();
        jabs.forEach((j, i) => {
          a.copy(j.libre); a.x += Math.sin(t * .4 + j.fase) * .35; a.y += Math.cos(t * .33 + j.fase * 2) * .35;
          q.setFromEuler(EU.set(j.fase + t * .25, j.fase * 2, j.fase * 3 + t * .18));
          const k = lim(llega * 1.6 - j.o * .6, 0, 1);
          if (k > 0) { b.copy(j.d).applyQuaternion(virus.quaternion); q2.setFromUnitVectors(Y, b); b.multiplyScalar(RV + .28); a.lerp(b, k); q.slerp(q2, k);
            const s = lim((rompe * 1.25 - j.o) * 2.2, 0, 1); if (s > 0) { const c = centros[j.grupo]; b.copy(c).addScaledVector(j.d, .52); b.y += Math.sin(t * .7 + j.grupo) * .12; a.lerp(b, suave(0, 1, s)); q.slerp(q2.setFromUnitVectors(Y, j.d), s); } }
          M.compose(a, q, tam.setScalar(1)); jCab.setMatrixAt(i, M); jCola.setMatrixAt(i, M);
        });
        jCab.instanceMatrix.needsUpdate = jCola.instanceMatrix.needsUpdate = true;
        const r = !val.jabon ? 'Solo agua: sigue entero' : rompe > .9 ? 'Envoltura rota: el agua se la lleva' : llega > .6 ? 'Las colas se clavan en la grasa' : 'El jabón se acerca…';
        if (r !== rot) rotJab.escribe(rot = r);
      }
    }
  };
}
