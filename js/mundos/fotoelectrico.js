// Efecto fotoeléctrico: tubo de vacío con placa metálica, haz de luz de color real, electrones que saltan, fuente de frenado y amperímetro.
import { azar, lim, mez, fmt, lienzo, matriz, unir, detallar, texturaPunto, tubo as tuboGeo } from '../motor/util.js';
import { fondo, polvo } from '../motor/cielo.js';
import { vidrio, torno } from '../motor/laboratorio.js';
import * as F from '../modelos/fotoelectrico.js';

const ASPECTO = { sodio: { c: 0xd9d6bd, r: .38, e: 9 }, zinc: { c: 0x8e9bb0, r: .48, e: 14 }, cobre: { c: 0xd9804a, r: .3, e: 7 }, platino: { c: 0xe8ecf2, r: .17, e: 4 } };

export function crear({ THREE, escena, esc, audio, avisar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { lambda: 400, intensidad: .6, metal: 'sodio', freno: 0 };
  const datos = [];
  escena.background = new THREE.Color(0x04060d);
  escena.add(fondo(0x04060d, 0x0d1830, 0x1a1236, .8));
  escena.environment = esc.entorno({ arriba: 0x6a7fa8, abajo: 0x181210, luces: [[-7, 8, 7, 7, 5, 0xfff0dc, 11], [10, 4, 2, 3, 8, 0x6fb4ff, 7], [0, 10, -8, 10, 2, 0xb0d4ff, 4], [4, 2, 9, 2, 6, 0xffffff, 2]], fuerza: .55 });
  const sol = new THREE.DirectionalLight(0xffeeda, 2.1); sol.position.set(-4, 9, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 26 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  const contra = new THREE.DirectionalLight(0x4f8cff, 1.4); contra.position.set(6, 4, -7); escena.add(sol, contra, new THREE.HemisphereLight(0x5f7fae, 0x1c120c, .55));
  esc.bloom.strength = .42; esc.bloom.radius = .55; esc.bloom.threshold = .95; esc.dof.uniforms.uAp.value = .25; esc.fin.uniforms.uVin.value = .65;

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const brillo = (color, tam, op = 1, padre = escena) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(tam); padre.add(s); return s; };
  const cartel = (w, h, ancho, dibujar, padre = escena) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.pintar = (...a) => { const { g } = t.userData; g.clearRect(0, 0, w, h); dibujar(g, w, h, ...a); t.needsUpdate = true; }; padre.add(m); return m; };
  const caja = (g, w, h, r, fondoC, borde) => { g.fillStyle = fondoC; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, r); g.fill(); if (borde) { g.strokeStyle = borde; g.lineWidth = 4; g.stroke(); } };

  const acero = std(0xb4bfcc, { metalness: 1, roughness: .26 }), aceroO = std(0x38404c, { metalness: .85, roughness: .4 }), laton = std(0xcfa452, { metalness: 1, roughness: .26 }), negro = std(0x14161b, { roughness: .42, metalness: .35 });
  const mesaM = detallar(std(0x1d232d, { roughness: .38, metalness: .5 }), { escala: 3, relieve: .01, color2: 0x10141b, contraste: 1.2 });
  pon(new THREE.BoxGeometry(12, .3, 5.6), mesaM, 0, -.15, 0).castShadow = false;
  pon(new THREE.BoxGeometry(12.1, .05, .05), laton, 0, 0, 2.8);

  // ═════ Tubo de vacío ═════
  const Y = 2, XP = -1.72, XC = 1.55, D = XC - XP, RT = 1.15;
  const vid = pon(new THREE.CylinderGeometry(RT, RT, 4.5, 64, 1, true).rotateZ(Math.PI / 2), vidrio(0xbfe4ff, .055), 0, Y, 0, escena, false); vid.renderOrder = 6;
  for (const s of [-1, 1]) {
    const c = pon(new THREE.SphereGeometry(RT, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .42, 1).rotateZ(-s * Math.PI / 2), vidrio(0xbfe4ff, .08), s * 2.25, Y, 0, escena, false); c.renderOrder = 6;
    pon(new THREE.TorusGeometry(RT + .02, .055, 12, 72).rotateY(Math.PI / 2), laton, s * 2.25, Y, 0);
    pon(new THREE.CylinderGeometry(.22, .22, .34, 32).rotateZ(Math.PI / 2), laton, s * 2.86, Y, 0);
    pon(new THREE.SphereGeometry(.11, 20, 12), acero, s * 3.08, Y, 0);
    // soportes
    pon(new THREE.BoxGeometry(.34, Y - RT, .9), aceroO, s * 1.95, (Y - RT) / 2, 0);
    pon(new THREE.TorusGeometry(RT + .05, .09, 12, 40, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), negro, s * 1.95, Y, 0);
    pon(new THREE.BoxGeometry(.8, .12, 1.4), negro, s * 1.95, .06, 0);
  }
  // placa emisora, girada un poco hacia el observador
  const placa = new THREE.Group(); placa.position.set(XP, Y, 0); placa.rotation.y = -.45; escena.add(placa);
  const matPlaca = detallar(new THREE.MeshStandardMaterial({ color: 0xd9d6bd, metalness: .92, roughness: .36, envMapIntensity: 1.3 }), { escala: 7, relieve: .02, extra: 'diffuseColor.rgb*=.86+.28*fbm(vObj*9.);' });
  pon(torno([[0, -.16], [.82, -.16], [.86, -.13], [.86, -.03], [.82, 0], [0, 0]], 72).rotateZ(-Math.PI / 2), matPlaca, 0, 0, 0, placa);
  pon(new THREE.TorusGeometry(.87, .03, 10, 72).rotateY(Math.PI / 2), laton, -.09, 0, 0, placa);
  pon(new THREE.CylinderGeometry(.07, .07, 1.0, 16).rotateZ(Math.PI / 2), acero, -.65, 0, 0, placa);
  // "mar de electrones" del metal
  const NM = 110, Rm = azar(9), mar = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.12, .38, .85) }), NM); placa.add(mar); mar.frustumCulled = false;
  const marP = Array.from({ length: NM }, (_, i) => { const r = .76 * Math.sqrt((i + .5) / NM), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Rm() * 6.28]; });
  // colector: aro con rejilla
  const col = new THREE.Group(); col.position.set(XC + .06, Y, 0); col.rotation.y = -.15; escena.add(col);
  pon(new THREE.TorusGeometry(.86, .055, 12, 72).rotateY(Math.PI / 2), acero, 0, 0, 0, col);
  { const l = [], c = new THREE.CylinderGeometry(.009, .009, 1, 6); for (let i = -4; i <= 4; i++) { const u = i * .18, h = 2 * Math.sqrt(.86 ** 2 - u * u); l.push({ geo: c, m: matriz(0, u, 0, Math.PI / 2, 0, 0, 1, h, 1) }, { geo: c, m: matriz(0, 0, u, 0, 0, 0, 1, h, 1) }); } pon(unir(l), std(0xaab6c6, { metalness: 1, roughness: .3 }), 0, 0, 0, col); }
  pon(new THREE.CylinderGeometry(.06, .06, 1.3, 16).rotateZ(Math.PI / 2), acero, .65, 0, 0, col);
  // signos de polaridad
  const signo = (txt, color) => cartel(128, 128, .36, g => { caja(g, 128, 128, 64, 'rgba(8,14,26,.9)', color); g.fillStyle = color; g.font = '800 96px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 68); });
  const sMas = signo('+', '#ff8a6a'), sMen = signo('−', '#6fc4ff'); sMas.position.set(-2.7, Y + .55, .5); sMen.position.set(2.7, Y + .55, .5); sMas.userData.pintar(); sMen.userData.pintar();
  for (const s of [sMas, sMen]) s.rotation.y = .35;

  // ═════ Fuente de luz y haz ═════
  const LAMP = V(1.15, 4.35, .95), BLANCO = V(XP + .02, Y - .02, 0), dir = BLANCO.clone().sub(LAMP), LH = dir.length(); dir.normalize();
  const Xe = V(1, 0, 0);
  const lamp = new THREE.Group(); lamp.position.copy(LAMP); lamp.quaternion.setFromUnitVectors(Xe, dir); escena.add(lamp);
  pon(torno([[0, -.95], [.34, -.95], [.44, -.82], [.44, -.08], [.36, 0], [.3, .04], [0, .04]], 40).rotateZ(-Math.PI / 2), std(0x222a36, { metalness: .7, roughness: .35 }), 0, 0, 0, lamp);
  for (let i = 0; i < 5; i++) pon(new THREE.TorusGeometry(.455, .022, 8, 40).rotateY(Math.PI / 2), aceroO, -.75 + i * .12, 0, 0, lamp);
  pon(new THREE.TorusGeometry(.36, .04, 12, 40).rotateY(Math.PI / 2), laton, .01, 0, 0, lamp);
  const lente = pon(new THREE.CircleGeometry(.31, 40).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8844ff }), .055, 0, 0, lamp, false);
  { const p = LAMP.clone().addScaledVector(dir, -.75), X = 3.0, Z = -1.45, H = p.y + .35; pon(new THREE.CylinderGeometry(.06, .06, H, 16), acero, X, H / 2, Z); pon(new THREE.CylinderGeometry(.34, .4, .1, 32), negro, X, .05, Z); pon(tuboGeo([[X, H, Z], [p.x + .5, H + .2, -.3], [p.x, p.y + .1, p.z]], .055, 32, 10), acero); }
  const etLamp = cartel(512, 128, 1.75, (g, w, h) => { const c = cssLuz(); caja(g, w, h, 56, 'rgba(6,12,24,.9)', c); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 58px Figtree,sans-serif'; g.fillText(fmt(val.lambda, 0) + ' nm', w / 2, 66); g.fillStyle = '#b9cfee'; g.font = '600 32px Figtree,sans-serif'; g.fillText('luz ' + F.banda(val.lambda), w / 2, 106, w - 40); });
  etLamp.position.set(2.65, 4.2, .6); etLamp.rotation.y = .3;
  const uHaz = { c: { value: new THREE.Color() }, a: { value: .5 }, t: { value: 0 } };
  const matHaz = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uHaz, vertexShader: 'varying vec3 n,v;varying float u;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;u=uv.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a,t;varying vec3 n,v;varying float u;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);float s=.88+.12*sin(u*46.+t*9.);gl_FragColor=vec4(c*f*a*s*smoothstep(0.,.05,u),1.);}' });
  const haz = pon(new THREE.CylinderGeometry(.5, .27, LH, 32, 1, true).translate(0, LH / 2, 0), matHaz, BLANCO.x, BLANCO.y, BLANCO.z, escena, false); haz.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); haz.renderOrder = 4;
  const nucleoHaz = pon(new THREE.CylinderGeometry(.16, .09, LH, 20, 1, true).translate(0, LH / 2, 0), matHaz, BLANCO.x, BLANCO.y, BLANCO.z, escena, false); nucleoHaz.quaternion.copy(haz.quaternion); nucleoHaz.renderOrder = 4;
  const mancha = brillo(0xffffff, 1.2, .4); mancha.position.copy(BLANCO).x += .06;
  const luzHaz = new THREE.PointLight(0xffffff, 3, 5, 1.8); luzHaz.position.set(XP + .8, Y + .4, .4); escena.add(luzHaz);
  // fotones: paquetes de onda (la longitud dibujada es proporcional a λ)
  const onda = (() => { const p = Array.from({ length: 60 }, (_, i) => { const u = i / 59 - .5; return V(u * .62, Math.sin(u * Math.PI * 2 * 3.5) * .085 * Math.cos(u * Math.PI), 0); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 100, .017, 5); })();
  const matFoton = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const Rf = azar(17), lateral = V().crossVectors(dir, V(0, 0, 1)).normalize(), lateral2 = V().crossVectors(dir, lateral);
  const fotones = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(onda, matFoton); m.quaternion.setFromUnitVectors(Xe, dir); m.renderOrder = 5; escena.add(m); return { m, u: i / 16, a: Rf() * 6.28, r: Math.sqrt(Rf()) }; });

  // ═════ Electrones ═════
  const NE = 160, geoE = new THREE.SphereGeometry(.045, 12, 9);
  const elec = new THREE.InstancedMesh(geoE, new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.5, 2.6) }), NE); elec.frustumCulled = false; escena.add(elec);
  const posH = new Float32Array(NE * 3), gH = new THREE.BufferGeometry(); gH.setAttribute('position', new THREE.BufferAttribute(posH, 3));
  const halos = new THREE.Points(gH, new THREE.PointsMaterial({ map: texturaPunto(), color: 0x2a9cff, size: .26, transparent: true, opacity: .38, depthWrite: false, blending: THREE.AdditiveBlending })); halos.frustumCulled = false; halos.renderOrder = 7; escena.add(halos);
  const es = Array.from({ length: NE }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0, vx: 0, vy: 0, vz: 0, a: 0, K: 0 }));
  const destellos = Array.from({ length: 10 }, () => { const s = brillo(0x9fd8ff, .5, 0); return { s, t: 9 }; }); let iD = 0;
  const Re = azar(31); let acum = 0, iE = 0;
  const C0 = 1.55; // unidades por segundo para 1 eV (cámara lenta)
  function nacer(adelanto = 0) {
    const K = F.kmax(val.lambda, val.metal) * (.04 + .96 * Re()), q = es[iE = (iE + 1) % NE];
    const r = .42 * Math.sqrt(Re()), a = Re() * 6.28; q.on = true; q.t = adelanto; q.K = K;
    q.y0 = Y + r * Math.sin(a); q.z0 = r * Math.cos(a) * .95; q.x0 = XP + .05 - q.z0 * Math.tan(.45);
    q.vx = Math.max(.42, C0 * Math.sqrt(K)); q.vy = (Re() - .5) * .28; q.vz = (Re() - .5) * .28;
    q.a = val.freno > 0 ? (q.vx * q.vx) * (val.freno / Math.max(K, .02)) / (2 * D) : 0; // se detiene en D·K/V
  }
  const mt = new THREE.Matrix4(), esc3 = V(), pos3 = V(), vel3 = V(), quat = new THREE.Quaternion();
  function moverElectrones(dt) {
    for (let i = 0; i < NE; i++) {
      const q = es[i]; let x = 0, y = -99, z = 0;
      if (q.on) {
        q.t += dt; const u = q.vx * q.t - .5 * q.a * q.t * q.t; x = q.x0 + u; y = q.y0 + q.vy * q.t; z = q.z0 + q.vz * q.t;
        if (u >= D) { q.on = false; const d = destellos[iD = (iD + 1) % destellos.length]; d.t = 0; d.s.position.set(XC, y, z); }
        else if (u < 0 && q.t > .05) q.on = false;
        if (!q.on) y = -99; else { const v = q.vx - q.a * q.t; vel3.set(v, q.vy, q.vz); const s = vel3.length(); quat.setFromUnitVectors(Xe, vel3.divideScalar(s || 1)); mt.compose(pos3.set(x, y, z), quat, esc3.set(1 + Math.min(1.6, s * .42), .9, .9)); }
      }
      if (!q.on) mt.makeTranslation(0, -99, 0);
      elec.setMatrixAt(i, mt); posH[i * 3] = x; posH[i * 3 + 1] = y; posH[i * 3 + 2] = z;
    }
    elec.instanceMatrix.needsUpdate = true; gH.attributes.position.needsUpdate = true;
    for (const d of destellos) { d.t += dt; d.s.material.opacity = Math.max(0, .55 - d.t * 2.2); d.s.scale.setScalar(.25 + d.t * .9); }
  }
  /** Llena el tubo como si la luz llevara rato encendida (tras cambiar un control). */
  function regimenEstable() {
    es.forEach(q => q.on = false);
    if (F.emite(val.lambda, val.metal, val.intensidad)) for (let i = 0, n = Math.round(val.intensidad * 60); i < n; i++) nacer(Re() * 1.9);
    moverElectrones(0);
  }

  // ═════ Circuito: fuente de frenado y microamperímetro ═════
  const cable = (pts, color) => pon(tuboGeo(pts, .045, 64, 8), std(color, { roughness: .5 }), 0, 0, 0);
  const cuerpo = (x, z, ry, w, h, d, color) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; escena.add(g); pon(new THREE.BoxGeometry(w, h, d), std(color, { roughness: .36, metalness: .3 }), 0, h / 2 + .06, 0, g); pon(new THREE.BoxGeometry(w + .08, .08, d + .08), negro, 0, .04, 0, g); return g; };
  const fuente = cuerpo(1.55, 1.85, -.05, 1.9, .95, .8, 0x2c4a6e);
  const visor = cartel(384, 192, 1.02, (g, w, h) => { caja(g, w, h, 18, '#06140c', '#1c3a2a'); g.textAlign = 'center'; g.fillStyle = '#6dffa8'; g.font = '800 82px ui-monospace,monospace'; g.fillText(fmt(val.freno, 2) + ' V', w / 2, 108); g.fillStyle = '#9fd0b4'; g.font = '700 30px Figtree,sans-serif'; g.fillText('VOLTAJE DE FRENADO', w / 2, 164); }, fuente); visor.position.set(-.34, .55, .405);
  const perilla = new THREE.Group(); perilla.position.set(.56, .55, .4); fuente.add(perilla);
  pon(new THREE.CylinderGeometry(.24, .26, .16, 32).rotateX(Math.PI / 2), acero, 0, 0, .06, perilla); pon(new THREE.BoxGeometry(.045, .2, .03), negro, 0, .11, .15, perilla);
  for (const [dx, c] of [[-.6, 0x1f6fd0], [.6, 0xd0402a]]) pon(new THREE.CylinderGeometry(.08, .08, .14, 16), std(c), dx, 1.07, 0, fuente);
  const amp = cuerpo(-1.35, 1.9, .1, 1.5, 1.05, .6, 0xd9a327);
  const dial = cartel(384, 256, 1.26, (g, w, h) => { caja(g, w, h, 20, '#f3ecd8'); g.strokeStyle = g.fillStyle = '#222'; g.lineWidth = 5; g.beginPath(); g.arc(192, 220, 158, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); g.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.17 + i * .066); g.beginPath(); g.moveTo(192 + Math.cos(a) * 158, 220 + Math.sin(a) * 158); g.lineTo(192 + Math.cos(a) * 178, 220 + Math.sin(a) * 178); g.stroke(); } g.font = '800 34px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('CORRIENTE', 192, 150); g.font = '700 26px Figtree,sans-serif'; g.fillText('0', 62, 148); g.fillText('máx', 322, 148); }, amp);
  dial.position.set(0, .6, .305); dial.userData.pintar();
  const aguja = new THREE.Group(); aguja.position.set(0, .31, .33); amp.add(aguja); pon(new THREE.BoxGeometry(.025, .58, .012), new THREE.MeshBasicMaterial({ color: 0xb0200f }), 0, .29, 0, aguja, false); pon(new THREE.SphereGeometry(.06, 12, 8), negro, 0, .31, .33, amp);
  cable([[-3.1, Y, 0], [-3.45, 1.6, .3], [-3.3, .15, 1.2], [-2.6, .08, 2], [-2.05, .35, 1.9]], 0xc7402c);
  cable([[-.66, .35, 1.98], [-.2, .06, 2.35], [.45, .1, 2.35], [.9, 1.06, 2.1], [.95, 1.14, 1.9]], 0xc7402c);
  cable([[2.15, 1.14, 1.82], [2.8, .9, 1.6], [3.5, .15, 1.1], [3.55, 1.3, .3], [3.1, Y, 0]], 0x2470c8);

  // ═════ Balanza de energía junto a la placa ═════
  const energias = cartel(384, 512, 1.5, (g, w, h) => {
    caja(g, w, h, 30, 'rgba(6,12,26,.92)', '#33507c'); const E = F.energia(val.lambda), W = F.trabajo(val.metal), base = 412, k = 300 / 6.4, y = e => base - e * k, si = E > W;
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 34px Figtree,sans-serif'; g.fillText('Energía (eV)', w / 2, 48);
    g.fillStyle = cssLuz(); g.fillRect(52, y(E), 76, E * k); g.fillStyle = '#c9a14e'; g.fillRect(160, y(W), 76, W * k); const K = Math.max(0, E - W); g.fillStyle = '#4fc3ff'; g.fillRect(268, y(K), 76, Math.max(4, K * k));
    g.strokeStyle = '#ffd97a'; g.setLineDash([12, 9]); g.lineWidth = 4; g.beginPath(); g.moveTo(34, y(W)); g.lineTo(350, y(W)); g.stroke(); g.setLineDash([]);
    g.font = '700 30px Figtree,sans-serif'; g.fillStyle = '#fff'; g.fillText(fmt(E, 2), 90, y(E) - 10); g.fillText(fmt(W, 2), 198, y(W) - 10); g.fillStyle = '#9fe0ff'; g.fillText(fmt(K, 2), 306, y(K) - 10);
    g.fillStyle = '#b9cfee'; g.font = '600 26px Figtree,sans-serif'; g.fillText('fotón', 90, 446); g.fillText('salida', 198, 446); g.fillText('sobra', 306, 446);
    g.fillStyle = si ? '#7dffa0' : '#ff9a6a'; g.font = '800 30px Figtree,sans-serif'; g.fillText(si ? '¡Sale el electrón!' : 'No alcanza', w / 2, 490);
  });
  energias.position.set(-3.95, 2.65, -.1); energias.rotation.y = .42;

  // ═════ Pantalla de la gráfica de Einstein ═════
  const PW = 5, PH = 2.75, PX = -2.5, PY = 4.95, PZ = -2.4;
  pon(new THREE.BoxGeometry(PW + .22, PH + .22, .12), negro, PX, PY, PZ - .08);
  pon(new THREE.CylinderGeometry(.09, .09, PY - PH / 2, 16), aceroO, PX - 1.8, (PY - PH / 2) / 2, PZ - .1); pon(new THREE.CylinderGeometry(.09, .09, PY - PH / 2, 16), aceroO, PX + 1.8, (PY - PH / 2) / 2, PZ - .1);
  const COLM = { sodio: '#ffe27a', zinc: '#9fb8ff', cobre: '#ff9a5a', platino: '#e8f0ff' };
  const pantalla = cartel(1200, 660, PW, (g, w, h) => {
    g.fillStyle = '#07101f'; g.fillRect(0, 0, w, h);
    const x0 = 100, x1 = w - 40, y0 = h - 90, y1 = 90, fMax = 15.5e14, vMax = 4.4, X = f => x0 + f / fMax * (x1 - x0), Yv = v => y0 - v / vMax * (y0 - y1);
    // espectro bajo el eje
    for (let i = 0; i < x1 - x0; i += 3) { const l = F.C / ((i / (x1 - x0)) * fMax || 1) * 1e9, c = F.colorLuz(l); if (l > 200 && l < 800) { g.fillStyle = `rgba(${c.r * 255},${c.g * 255},${c.b * 255},${c.visible ? .9 : .3})`; g.fillRect(x0 + i, y0 + 3, 3, 12); } }
    g.strokeStyle = 'rgba(160,190,235,.16)'; g.lineWidth = 2; g.fillStyle = '#b9cfee'; g.font = '600 30px Figtree,sans-serif'; g.textAlign = 'right';
    for (let v = 0; v <= 4; v++) { g.beginPath(); g.moveTo(x0, Yv(v)); g.lineTo(x1, Yv(v)); g.stroke(); g.fillText(v, x0 - 12, Yv(v) + 10); }
    g.textAlign = 'center'; for (let f = 3; f <= 15; f += 3) g.fillText(f, X(f * 1e14), y0 + 48);
    g.fillText('frecuencia (×10¹⁴ Hz)', (x0 + x1) / 2, h - 10);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '800 40px Figtree,sans-serif'; g.fillText('Voltaje de frenado (V)', 30, 52);
    for (const m in F.METALES) {
      const a = m === val.metal, fu = F.trabajo(m) * F.C / (F.HC * 1e-9), fin = Math.min(fMax, fu + vMax * F.C / (F.HC * 1e-9));
      g.strokeStyle = COLM[m]; g.globalAlpha = a ? 1 : .28; g.lineWidth = a ? 7 : 4; g.beginPath(); g.moveTo(X(fu), Yv(0)); g.lineTo(X(fin), Yv((fin - fu) * F.HC * 1e-9 / F.C)); g.stroke(); g.globalAlpha = 1;
    }
    let lx = w - 40; g.textAlign = 'right'; g.font = '700 28px Figtree,sans-serif'; for (const m of Object.keys(F.METALES).reverse()) { g.fillStyle = COLM[m]; g.globalAlpha = m === val.metal ? 1 : .45; g.fillText(F.METALES[m].n, lx, 50); lx -= g.measureText(F.METALES[m].n).width + 26; } g.globalAlpha = 1;
    const f = F.frecuencia(val.lambda), v = F.vFrenado(val.lambda, val.metal), c = cssLuz();
    g.strokeStyle = c; g.setLineDash([10, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(X(f), y0); g.lineTo(X(f), Yv(Math.min(v, vMax))); g.stroke(); g.setLineDash([]);
    g.fillStyle = c; g.beginPath(); g.arc(X(f), Yv(Math.min(v, vMax)), 15, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
    for (const d of datos) { g.strokeStyle = COLM[d.metal]; g.lineWidth = 6; const x = X(d.f), y = Yv(Math.min(d.V, vMax)); g.beginPath(); g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13); g.moveTo(x - 13, y + 13); g.lineTo(x + 13, y - 13); g.stroke(); }
    const hh = F.estimarH(datos); g.textAlign = 'left'; g.fillStyle = '#7dffa0'; g.font = '800 32px Figtree,sans-serif'; g.fillText(hh ? `✕ ${datos.length} medida${datos.length > 1 ? 's' : ''}  ·  h ≈ ${sci(hh)} J·s` : 'Frena hasta corriente cero para anotar ✕', x0 + 24, y1 + 34);
  });
  pantalla.position.set(PX, PY, PZ);

  const motas = polvo(120, [12, 7, 5], 0x9fc8ff, .016, .3); escena.add(motas);

  // ═════ Estado ═════
  const sci = h => fmt(h / 1e-34, 2) + '×10⁻³⁴';
  function cssLuz() { const c = F.colorLuz(val.lambda); return `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`; }
  const vistos = new Set(); const unaVez = (k, t, s = 5) => { if (!vistos.has(k)) { vistos.add(k); avisar(t, s); } };
  function aplicar() {
    const c = F.colorLuz(val.lambda), k = new THREE.Color().setRGB(c.r, c.g, c.b, THREE.SRGBColorSpace), I = val.intensidad, vis = c.visible ? 1 : .6;
    uHaz.c.value.copy(k); uHaz.a.value = I > 0 ? (.16 + .5 * I) * vis : 0; lente.material.color.copy(k).multiplyScalar(.15 + 2.6 * I); matFoton.color.copy(k).lerp(new THREE.Color(1, 1, 1), .3).multiplyScalar(c.visible ? 2.2 : 1.2);
    mancha.material.color.copy(k); mancha.material.opacity = .12 + .33 * I; mancha.visible = I > 0; luzHaz.color.copy(k); luzHaz.intensity = 7 * I * vis;
    fotones.forEach((f, i) => { f.m.visible = i < Math.round(I * fotones.length); f.m.scale.x = lim(val.lambda / 460, .45, 1.75); });
    const m = ASPECTO[val.metal]; matPlaca.color.set(m.c); matPlaca.roughness = m.r;
    perilla.rotation.z = 2.3 - val.freno / 5 * 4.6; sMas.visible = sMen.visible = val.freno > 0;
    visor.userData.pintar(); etLamp.userData.pintar(); energias.userData.pintar(); pantalla.userData.pintar();
  }
  function medir() {
    if (F.medible(val.lambda, val.metal, val.intensidad, val.freno)) {
      const antes = datos.length; F.anotar(datos, val.lambda, val.metal, val.freno);
      if (datos.length > antes) { audio.efecto('chispa'); avisar(`Medida anotada: con ${fmt(val.lambda, 0)} nm, la corriente se detiene a ${fmt(val.freno, 2)} V.`, 4); }
    }
  }
  function poner(k, v) {
    if (!(k in val)) return false;
    const antes = F.emite(val.lambda, val.metal, val.intensidad);
    if (k === 'lambda') val.lambda = lim(v, 200, 800); else if (k === 'intensidad') val.intensidad = lim(v, 0, 1); else if (k === 'freno') val.freno = lim(v, 0, 5); else if (k === 'metal') { if (!F.METALES[v]) return false; val.metal = v; audio.efecto('toque'); } else return false;
    const ahora = F.emite(val.lambda, val.metal, val.intensidad);
    if (antes !== ahora) audio.tono?.(ahora ? 520 : 300, { d: .25, v: .08, hasta: ahora ? 900 : 160 });
    if (k !== 'intensidad') medir();
    aplicar(); regimenEstable();
    if (k === 'lambda' && !F.colorLuz(val.lambda).visible) unaVez('uv', 'El ultravioleta y el infrarrojo no se ven: el haz se pinta con un color representativo.');
    if (k === 'intensidad' && !ahora && val.intensidad > .5) unaVez('int', 'Más luz del mismo color no saca electrones: cada fotón sigue sin energía suficiente.');
    return false;
  }

  const GI = { titulo: 'Corriente según el voltaje de frenado', leyenda: [['luz elegida', '#4fc3ff'], ['ahora', '#ffd45e']], dibujar(g, w, h) {
    const x = v => 30 + v / 5 * (w - 40), y = i => h - 20 - i * (h - 30);
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(30, 6); g.lineTo(30, h - 20); g.lineTo(w - 8, h - 20); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '10px Figtree,sans-serif'; g.textAlign = 'right'; g.fillText('máx', 27, 14); g.fillText('0', 27, h - 18); g.textAlign = 'center'; for (let v = 1; v <= 5; v++) g.fillText(v + ' V', x(v) - 6, h - 7);
    g.strokeStyle = '#4fc3ff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 200; i++) g.lineTo(x(i / 40), y(F.corriente(val.lambda, val.metal, val.intensidad, i / 40))); g.stroke();
    g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(x(val.freno), y(F.corriente(val.lambda, val.metal, val.intensidad, val.freno)), 4.5, 0, 7); g.fill();
  } };

  aplicar(); regimenEstable();
  const pant = V();
  const PUNTOS = [
    { id: 'foton', n: 'Fotones de luz', p: () => BLANCO.clone().addScaledVector(dir, -2.1).toArray(), cam: 'tubo' },
    { id: 'electron', n: 'Electrones', p: [.35, Y - .15, .35], cam: 'tubo' },
    { id: 'metal', n: 'Placa de metal', p: [XP, Y + .98, .1], cam: 'placa' },
    { id: 'bateria', n: 'Fuente de frenado', p: [1.55, 1.3, 2], cam: 'tubo' }
  ];
  let t0 = null;
  return {
    ambiente: 'electrico', valores: val, puntos: PUNTOS, grafica: GI,
    camaras: {
      inicio: { pos: [3.3, 4.3, 10.7], mira: [-.5, 2.75, -.4], fov: 40, ampMax: 2.2 },
      placa: { pos: [1.5, 3.2, 5.2], mira: [-1.85, 2.3, 0], fov: 38 },
      tubo: { pos: [1.1, 3.4, 8.2], mira: [0, 1.95, .2], fov: 40 },
      grafica: { pos: [PX + .35, PY - .1, 4.6], mira: [PX, PY, PZ], fov: 38 }
    },
    controles: [
      { id: 'lambda', t: 'r', n: 'Longitud de onda', min: 200, max: 800, paso: 1, u: 'nm', d: 0 },
      { id: 'intensidad', t: 'r', n: 'Intensidad de la luz', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'metal', t: 'o', n: 'Metal de la placa', op: Object.entries(F.METALES).map(([k, m]) => [k, m.n]) },
      { id: 'freno', t: 'r', n: 'Voltaje de frenado', min: 0, max: 5, paso: .01, u: 'V', d: 2 }
    ],
    poner,
    estado: () => ({ ...val, E: F.energia(val.lambda), W: F.trabajo(val.metal), emite: F.emite(val.lambda, val.metal, val.intensidad), Kmax: F.kmax(val.lambda, val.metal), corriente: F.corriente(val.lambda, val.metal, val.intensidad, val.freno), vFrenado: F.vFrenado(val.lambda, val.metal), h: F.estimarH(datos), medidas: datos.length, umbral: F.umbral(val.metal), f: F.frecuencia(val.lambda) }),
    lecturas() {
      const E = F.energia(val.lambda), h = F.estimarH(datos), si = F.emite(val.lambda, val.metal, val.intensidad);
      return [['Energía de cada fotón', fmt(E, 2) + ' eV'], ['Función trabajo', fmt(F.trabajo(val.metal), 2) + ' eV'], ['¿Salen electrones?', si ? 'Sí' : val.intensidad === 0 ? 'No hay luz' : 'No (hace falta λ < ' + fmt(F.umbral(val.metal), 0) + ' nm)'], ['K máxima', fmt(F.kmax(val.lambda, val.metal), 2) + ' eV'], ['Corriente', fmt(F.corriente(val.lambda, val.metal, val.intensidad, val.freno) * 100, 0) + ' %'], ['h con tus medidas', h ? sci(h) + ' J·s' : 'sin datos']];
    },
    tocar(r) {
      let m = .6, id; for (const q of PUNTOS) { const p = typeof q.p === 'function' ? q.p() : q.p, d = r.ray.distanceToPoint(pant.set(...p)); if (d < m) { m = d; id = q.id; } } return id;
    },
    tick(dt, t) {
      t0 ??= t; if (t - t0 > 1.5) unaVez('intro', 'Fotones y electrones están enormemente ampliados y en cámara lenta.', 5);
      motas.userData.u.t.value = t; uHaz.t.value = esc.quieto ? 0 : t;
      fotones.forEach((f, i) => { f.u = (f.u + dt * .33) % 1; f.m.position.copy(LAMP).addScaledVector(dir, .3 + f.u * (LH - .6)).addScaledVector(lateral, Math.cos(f.a) * f.r * .27).addScaledVector(lateral2, Math.sin(f.a) * f.r * .27); });
      if (F.emite(val.lambda, val.metal, val.intensidad)) { acum += dt * 32 * val.intensidad; while (acum >= 1) { acum -= 1; nacer(); } }
      moverElectrones(dt);
      const m = new THREE.Matrix4(); for (let i = 0; i < NM; i++) { const [z, y, a] = marP[i]; m.makeTranslation(.018, y + Math.sin(t * 5 + a) * .018, z + Math.cos(t * 4 + a * 2) * .018); mar.setMatrixAt(i, m); } mar.instanceMatrix.needsUpdate = true;
      const I = F.corriente(val.lambda, val.metal, val.intensidad, val.freno);
      aguja.rotation.z += (mez(.95, -.95, I) + (I > 0 && !esc.quieto ? Math.sin(t * 23) * .008 : 0) - aguja.rotation.z) * Math.min(1, dt * 7);
    }
  };
}
