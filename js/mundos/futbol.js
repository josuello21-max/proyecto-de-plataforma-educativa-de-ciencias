// Tiro libre nocturno: la fuerza lanza el balón y el giro lo curva (efecto Magnus).
import { azar, detallar, instancias, colorear, matriz, unir, lim, mez, fmt, suave, lienzo, texturaPunto, flecha, rotulo, GLSL_RUIDO } from '../motor/util.js'; import { cielo, polvo } from '../motor/cielo.js'; import { BALON, patada, pasoBalon, aceleracion } from '../modelos/fisica.js';

const R0 = BALON.r, GZ = -23, ANCHO = 7.32, ALTO = 2.44, BZ = -9.15, MUNECOS = [-1.62, -1.16, -.70, -.24, .22], ALTO_M = 1.85, KZ = -22.65, KX = 1.15, RAD = Math.PI / 180, DT = .002;

/** Calcula todo el tiro por adelantado (RK4 cada 2 ms), con barrera, portero (reacción 0,28 s), palos y red. */
export function simular({ F, h, k, az, el, aire }) {
  const q = patada({ F, h, k, az: az * RAD, el: el * RAD }), opt = { aire };
  let e = { p: [0, R0, 0], v: q.v.slice(), w: q.w.slice() }, resultado = '', desvio = 0, poste = false, enRed = false, atajo = false, choco = false;
  const m = [], ev = [], por = [{ x: KX, y: 1, hx: KX, hy: 1.2, s: 0 }];
  const port = { x: KX, y: 1, vx: 0, vy: 0, tx: KX, ty: 1.2, activo: false };
  const d0 = Math.hypot(q.v[0], q.v[2]) || 1, dx = q.v[0] / d0, dz = q.v[2] / d0;
  const marca = (t, tipo) => ev.push({ t, tipo, p: e.p.slice(), v: e.v.slice() });
  for (let i = 0; i <= 2000; i++) {
    const t = i * DT; m.push({ p: e.p.slice(), v: e.v.slice(), w: e.w.slice() });
    // Portero: ve el balón con 0,28 s de retraso y predice una trayectoria sin curva.
    if (t >= .28 && !atajo) {
      const o = m[i - 140]; if (o.v[2] < -1) {
        const tt = (KZ - o.p[2]) / o.v[2]; if (tt > 0 && tt < 3) { port.tx = lim(o.p[0] + o.v[0] * tt, -3.6, 3.6); port.ty = lim(o.p[1] + o.v[1] * tt - 4.905 * tt * tt, .15, 2.45); port.activo = true; }
      }
    }
    if (port.activo) {
      const s = Math.sign(port.tx - KX), cx = Math.abs(port.tx - port.x) < .75 ? port.x : port.tx - s * .75, cy = lim(port.ty, .55, 1.55);
      for (const [c, v, meta, max] of [['x', 'vx', cx, 4.1], ['y', 'vy', cy, 2.6]]) { const vd = lim((meta - port[c]) * 7, -max, max); port[v] += lim(vd - port[v], -13 * DT, 13 * DT); port[c] += port[v] * DT; }
    }
    const ux = port.tx - port.x, uy = port.ty - port.y, L = Math.hypot(ux, uy) || 1, al = Math.min(1.05, L);
    if (i % 5 === 0) por.push({ x: port.x, y: port.y, hx: port.x + ux / L * al, hy: port.y + uy / L * al, s: port.activo ? suave(.28, .7, t) : 0 });
    const zAnt = e.p[2]; pasoBalon(e, DT, opt);
    if (!choco && !enRed) desvio = Math.max(desvio, Math.abs((e.p[0]) * dz - (e.p[2]) * dx) * (e.p[2] > GZ - .3 ? 1 : 0));
    let [x, y, z] = e.p;
    if (y < R0 && e.v[1] < 0) { e.p[1] = R0; if (e.v[1] < -1.2) marca(t, 'rebote'); e.v = [e.v[0] * .86, -e.v[1] * .55, e.v[2] * .86]; e.w = e.w.map(c => c * .6); choco = true; }
    // Barrera
    if (e.v[2] < 0 && Math.abs(z - BZ) < R0 + .08 && y < ALTO_M + R0) for (const mx of MUNECOS) if (Math.abs(x - mx) < .2 + R0) { marca(t, 'barrera'); resultado ||= 'barrera'; e.v = [e.v[0] * .4 + (x - mx) * 6, Math.abs(e.v[1]) * .35 + 1, -e.v[2] * .22]; e.w = [0, 0, 0]; choco = true; break; }
    // Portero
    if (!atajo && e.v[2] < 0 && zAnt > KZ && e.p[2] <= KZ) {
      const seg = (ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, u = lim(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(x - ax - vx * u, y - ay - vy * u); };
      if (seg(port.x, port.y, port.x + ux / L * al, port.y + uy / L * al) < .2 + R0 || seg(port.x, port.y - .75, port.x, port.y + .75) < .26 + R0) { atajo = true; marca(t, 'atajada'); resultado ||= 'atajada'; e.v = [e.v[0] * .3 + (x - port.x) * 5, Math.abs(e.v[1]) * .3 + 2.2, -e.v[2] * .25]; e.w = [0, 0, 0]; choco = true; continue; }
    }
    // Palos y travesaño
    if (!enRed) for (const s of [-1, 1, 0]) {
      const px = s * (ANCHO / 2 + .06), a = s ? x - px : y - (ALTO + .06), b = e.p[2] - GZ, d = Math.hypot(a, b);
      if (d < R0 + .06 && (s ? y < ALTO + .1 : Math.abs(x) < ANCHO / 2 + .1)) {
        const na = a / d, nb = b / d, ia = s ? 0 : 1, vn = e.v[ia] * na + e.v[2] * nb;
        if (vn < 0) { e.v[ia] -= 1.7 * vn * na; e.v[2] -= 1.7 * vn * nb; poste = true; marca(t, 'poste'); choco = true; }
        const push = R0 + .06 - d; e.p[ia] += na * push; e.p[2] += nb * push;
      }
    }
    [x, y, z] = e.p;
    if (!enRed && zAnt >= GZ - R0 && z < GZ - R0) {
      if (Math.abs(x) < ANCHO / 2 && y < ALTO) { enRed = true; resultado = 'gol'; marca(t, 'gol'); }
      else resultado ||= poste ? 'poste' : 'fuera';
    }
    if (enRed) {
      const fondo = GZ - 1.9 + .25 * lim(y / ALTO, 0, 1);
      if (z < fondo + R0) { marca(t, 'red'); e.p[2] = fondo + R0; e.v = [e.v[0] * .2, e.v[1] * .3, -e.v[2] * .1]; e.w = [0, 0, 0]; }
      if (Math.abs(x) > ANCHO / 2 - R0) { e.p[0] = Math.sign(x) * (ANCHO / 2 - R0); e.v[0] *= -.2; }
      if (y > ALTO - R0) { e.p[1] = ALTO - R0; e.v[1] *= -.2; }
      if (e.p[2] > GZ - R0 - .02) { e.p[2] = GZ - R0 - .02; e.v[2] *= -.2; }
    } else if (z < GZ - 6) { e.v = e.v.map(c => c * .9); }
    if (t > 1 && Math.hypot(...e.v) < .35 && e.p[1] < R0 + .05) break;
  }
  resultado ||= poste ? 'poste' : 'fuera'; if (poste && resultado !== 'gol' && resultado === 'fuera') resultado = 'poste';
  return { m, ev, por, resultado, desvio, v0: q.rapidez, vmax: q.rapidez * 3.6, rpm: Math.hypot(...q.w) * 60 / (2 * Math.PI), w: q.w, dir: q.v };
}

export function crear({ THREE, escena, camara, esc, audio, avisar, refrescar }) {
  const R = azar(11), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { F: 900, h: 0, k: 0, az: 0, el: 12, aire: true, camara: 'tirador' };
  escena.fog = new THREE.FogExp2(0x0b1426, .0075); escena.background = new THREE.Color(0x04070f);
  escena.environment = esc.entorno({ arriba: 0x24385c, abajo: 0x12240f, luces: [[-12, 12, 6, 5, 3, 0xffffff, 14], [12, 12, 6, 5, 3, 0xdfeaff, 12], [-10, 10, -14, 5, 3, 0xffffff, 8], [10, 10, -14, 5, 3, 0xffffff, 8]], fuerza: .8 });
  escena.environmentIntensity = .75; esc.bloom.strength = .5; esc.bloom.radius = .55; esc.dof.uniforms.uAp.value = .12; esc.fin.uniforms.uVin.value = .65; esc.fin.uniforms.uSat.value = 1.12; esc.fin.uniforms.uExp.value = 1.05;
  escena.add(cielo({ cenit: 0x02040b, horizonte: 0x17294a, sol: [0, -1, 0], colSol: 0x000000, nubes: 0, estrellas: .7 }));
  const L = new THREE.DirectionalLight(0xfff4e0, 2.7); L.position.set(-14, 24, 10); L.target.position.set(0, 0, -9); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -17, right: 17, top: 20, bottom: -18, near: 5, far: 70 }); L.shadow.bias = -.0004; L.shadow.normalBias = .02;
  const L2 = new THREE.DirectionalLight(0xbcd4ff, 1.4); L2.position.set(18, 20, -30); L2.target.position.set(0, 0, -12);
  const L3 = new THREE.DirectionalLight(0xffffff, .7); L3.position.set(14, 16, 12); escena.add(L, L.target, L2, L2.target, L3, new THREE.HemisphereLight(0x6f8fc8, 0x1c3310, .7));

  // ——— Césped con franjas y líneas reglamentarias ———
  const cesped = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93, envMapIntensity: .35 });
  cesped.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${GLSL_RUIDO}
     float ln(float d){float w=fwidth(d)+.001;return 1.-smoothstep(.06-w,.06+w,abs(d));}
     float caja(vec2 p,vec2 c,vec2 b){vec2 q=abs(p-c)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}`).replace('#include <color_fragment>', `#include <color_fragment>
     vec2 p=vW.xz;float fr=step(.5,fract(p.y/11.));float n=fbm(vec3(p*.35,1.)),f=fbm(vec3(p*9.,2.)),g=vnoise(vec3(p.x*70.,p.y*22.,0.));
     vec3 c=mix(vec3(.028,.115,.018),vec3(.052,.19,.028),fr);c*=.72+.56*n;c*=.7+.6*f;c*=.82+.36*g;
     float d=ln(p.y+23.)*step(abs(p.x),34.);d=max(d,ln(caja(p,vec2(0.,-14.75),vec2(20.16,8.25))));d=max(d,ln(caja(p,vec2(0.,-20.25),vec2(9.16,2.75))));
     d=max(d,ln(length(p-vec2(0.,-12.))-9.15)*step(-6.5,p.y));d=max(d,1.-smoothstep(.1,.13,length(p-vec2(0.,-12.))));d=max(d,ln(abs(p.x)-34.)*step(-23.,p.y));d=max(d,ln(p.y-29.5));d=max(d,ln(length(p-vec2(0.,29.5))-9.15));
     d=max(d,(1.-smoothstep(.085,.1,length(p)))*.8);d=max(d,ln(p.y-.0-(-9.15))*step(abs(p.x+.7),1.5)*.5);
     diffuseColor.rgb=mix(c,vec3(.72,.76,.72)*(.8+.3*f),d);`); };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), cesped); suelo.receiveShadow = true; escena.add(suelo);
  const brizna = new THREE.BufferGeometry(); brizna.setAttribute('position', new THREE.Float32BufferAttribute([-.005, 0, 0, .005, 0, 0, 0, .038, .01], 3)); brizna.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, .2, 0, 1, .2, 0, 1, .2], 3));
  const NB = 70000, hierba = instancias(brizna, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, envMapIntensity: .3 }), NB, i => { const lejos = i > NB * .55, a = R() * 6.283, r = lejos ? 2 + R() * 9 : Math.pow(R(), .75) * 3.8, x = Math.cos(a) * r, z = Math.sin(a) * r + (lejos ? -1 : 0); if (Math.hypot(x, z) < .12) return matriz(0, -9, 0); return matriz(x, 0, z, (R() - .5) * .7, R() * 6.283, (R() - .5) * .7, 1, .55 + R() * .6, 1); }, { sombra: false });
  const Mt = new THREE.Matrix4(); colorear(hierba, (i, c) => { hierba.getMatrixAt(i, Mt); const z = Mt.elements[14], fr = ((z / 11) % 1 + 1) % 1 > .5; c.set(fr ? 0x4a8a2a : 0x34701f).multiplyScalar(.7 + R() * .7); }); escena.add(hierba);

  // ——— Portería y red deformable ———
  const blanco = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, roughness: .25, clearcoat: 1, emissive: 0x333333 }), poste = new THREE.CylinderGeometry(.062, .062, 1, 20);
  const barra = (a, b, r = 1, m = blanco) => { const o = new THREE.Mesh(poste, m), d = V(...b).sub(V(...a)); o.scale.set(r, d.length(), r); o.position.set(...a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; escena.add(o); return o; };
  const xp = ANCHO / 2 + .06; barra([-xp, 0, GZ], [-xp, ALTO + .06, GZ]); barra([xp, 0, GZ], [xp, ALTO + .06, GZ]); barra([-xp - .06, ALTO + .06, GZ], [xp + .06, ALTO + .06, GZ]);
  for (const s of [-1, 1]) { barra([s * xp, ALTO, GZ], [s * xp, ALTO - .2, GZ - 1.65], .4); barra([s * xp, ALTO - .2, GZ - 1.65], [s * xp, 0, GZ - 1.9], .4); }
  const redP = [], hilo = (f, nu, nv) => { for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) redP.push(...f(i / nu, j / nv), ...f(i / nu, (j + 1) / nv)); for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) redP.push(...f(i / nu, j / nv), ...f((i + 1) / nu, j / nv)); };
  const fondoZ = v => GZ - 1.9 + .25 * v;
  hilo((u, v) => [(u - .5) * ANCHO, v * (ALTO - .2), fondoZ(v * ALTO / ALTO)], 56, 17);
  hilo((u, v) => [(u - .5) * ANCHO, ALTO + .04 - .24 * v, GZ - 1.65 * v], 56, 12);
  for (const s of [-1, 1]) hilo((u, v) => [s * xp, v * (ALTO - .2 * u), GZ - u * (1.9 - .25 * v)], 14, 17);
  const redBase = new Float32Array(redP), redG = new THREE.BufferGeometry(); redG.setAttribute('position', new THREE.Float32BufferAttribute(redP, 3));
  const red = new THREE.LineSegments(redG, new THREE.LineBasicMaterial({ color: 0xdfe8f5, transparent: true, opacity: .5 })); red.frustumCulled = false; escena.add(red);
  let golpeRed = null;
  const deformar = () => { const P = redG.attributes.position, a = P.array, g = golpeRed, amp = g.f * Math.exp(-g.t * 2.6) * Math.cos(g.t * 13) * suave(0, .06, g.t); for (let i = 0; i < a.length; i += 3) { const dx = redBase[i] - g.p[0], dy = redBase[i + 1] - g.p[1], dz = redBase[i + 2] - g.p[2], w = Math.exp(-(dx * dx + dy * dy + dz * dz) / .9); const fijo = lim(redBase[i + 1] * 3, 0, 1) * lim((ALTO - redBase[i + 1] + .3) * 3, 0, 1); a[i + 2] = redBase[i + 2] - amp * w * fijo; a[i + 1] = redBase[i + 1] - Math.abs(amp) * w * .12; } P.needsUpdate = true; if (g.t > 2.5) { a.set(redBase); P.needsUpdate = true; golpeRed = null; } };

  // ——— Barrera de entrenamiento ———
  const sil = new THREE.Shape(); sil.moveTo(-.11, .28); sil.lineTo(-.15, .95); sil.bezierCurveTo(-.23, 1.2, -.22, 1.38, -.2, 1.45); sil.bezierCurveTo(-.18, 1.53, -.07, 1.52, -.06, 1.58); sil.bezierCurveTo(-.15, 1.64, -.14, 1.86, 0, 1.86); sil.bezierCurveTo(.14, 1.86, .15, 1.64, .06, 1.58); sil.bezierCurveTo(.07, 1.52, .18, 1.53, .2, 1.45); sil.bezierCurveTo(.22, 1.38, .23, 1.2, .15, .95); sil.lineTo(.11, .28); sil.closePath();
  const mg = new THREE.ExtrudeGeometry(sil, { depth: .07, bevelThickness: .035, bevelSize: .025, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -.035);
  const mm = new THREE.MeshPhysicalMaterial({ color: 0xf7b500, roughness: .38, clearcoat: .8, emissive: 0x3a2500 }), negro = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: .5 });
  const munecos = MUNECOS.map(x => { const g = new THREE.Group(); g.position.set(x, 0, BZ); const c = new THREE.Mesh(mg, mm); c.castShadow = true; g.add(c); for (const s of [-.06, .06]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .34, 8), negro); p.position.set(s, .16, 0); p.castShadow = true; g.add(p); } const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .23, .05, 24), negro); b.position.y = .025; b.castShadow = true; g.add(b); const franja = new THREE.Mesh(new THREE.BoxGeometry(.33, .09, .16), negro); franja.position.y = 1.15; g.add(franja); escena.add(g); return { g, x, v: 0, a: 0 }; });

  // ——— Jugadores articulados ———
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), piel = mat(0x8d5a3c, { roughness: .55 }), pelo = mat(0x14100d, { roughness: .9 });
  const hueso = (r1, r2, l, m, seg = 16) => { const pf = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pf.push(new THREE.Vector2(Math.cos(a) * r2, -l + Math.sin(a) * r2)); } pf.push(new THREE.Vector2((r1 + r2) / 2 * 1.08, -l * .55)); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pf.push(new THREE.Vector2(Math.cos(a) * r1, Math.sin(a) * r1)); } const o = new THREE.Mesh(new THREE.LatheGeometry(pf, seg), m); o.castShadow = true; return o; };
  const junta = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  function persona({ camisa, pantalon, medias, manga, mano, bota, numero }) {
    const raiz = new THREE.Group(), cadera = junta(raiz, 0, .96, 0), tronco = junta(cadera, 0, 0, 0); const mc = mat(camisa, { roughness: .7, emissive: camisa, emissiveIntensity: .06 }), mp = mat(pantalon), mmg = mat(manga ?? camisa), mmd = mat(medias), mb = mat(bota, { roughness: .25, emissive: bota, emissiveIntensity: .15 }), mma = mano ? mat(mano) : piel;
    const t = new THREE.Mesh(new THREE.LatheGeometry([[0, -.02], [.135, 0], [.128, .14], [.158, .34], [.19, .47], [.17, .55], [.07, .59], [0, .6]].map(p => new THREE.Vector2(...p)), 24), mc); t.scale.z = .66; t.castShadow = true; tronco.add(t);
    const s = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 14), mp); s.scale.set(1, .85, .75); s.castShadow = true; cadera.add(s);
    const cuello = hueso(.05, .05, .1, piel); cuello.position.y = .68; tronco.add(cuello);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(.108, 24, 18), piel); cab.position.y = .76; cab.scale.y = 1.12; cab.castShadow = true; tronco.add(cab); const cp = new THREE.Mesh(new THREE.SphereGeometry(.114, 24, 14, 0, 6.283, 0, 1.75), pelo); cp.position.set(0, .775, .008); cp.scale.y = 1.1; cp.rotation.x = .45; tronco.add(cp);
    if (numero) { const tx = lienzo(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 92px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(numero, w / 2, h / 2 + 6); }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(.21, .21), new THREE.MeshStandardMaterial({ map: tx, transparent: true, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .25 })); pl.position.set(0, .36, .122); tronco.add(pl); }
    const brazo = l => { const h = junta(tronco, l * .2, .5, 0); h.add(hueso(.062, .046, .28, mmg)); const c = junta(h, 0, -.28, 0); c.add(hueso(.043, .03, .26, mano ? mmg : piel)); const m = new THREE.Mesh(new THREE.SphereGeometry(mano ? .068 : .042, 14, 10), mma); m.position.y = -.3; m.scale.set(1, 1.3, .7); m.castShadow = true; c.add(m); return { h, c }; };
    const pierna = l => { const h = junta(cadera, l * .09, -.02, 0); h.add(hueso(.088, .056, .42, piel)); const sh = hueso(.098, .082, .22, mp); h.add(sh); const c = junta(h, 0, -.43, 0); c.add(hueso(.057, .04, .42, mmd)); const pie = junta(c, 0, -.44, 0); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .15, 6, 14).rotateX(Math.PI / 2), mb); b.position.set(0, -.015, -.065); b.scale.set(1, .8, 1); b.castShadow = true; pie.add(b); return { h, c, pie }; };
    const j = { raiz, cadera, tronco, bi: brazo(-1), bd: brazo(1), pi: pierna(-1), pd: pierna(1) }; escena.add(raiz); return j;
  }
  const tirador = persona({ camisa: 0xc8102e, pantalon: 0x0b2a6b, medias: 0xc8102e, bota: 0xf4f4f4, numero: '10' });
  const portero = persona({ camisa: 0x19d3a2, pantalon: 0x101820, medias: 0x19d3a2, mano: 0xf6f6f6, bota: 0x111111, numero: '1' });
  portero.raiz.rotation.y = Math.PI;
  const lerpPose = (j, a, b, c, d, e, f) => { j.pi.h.rotation.x = a; j.pi.c.rotation.x = b; j.pd.h.rotation.x = c; j.pd.c.rotation.x = d; j.bi.h.rotation.x = e; j.bd.h.rotation.x = f; };
  // fase: 0 quieto, (0..1) carrera, >1 tras el golpe
  function posarTirador(fase, t) {
    const j = tirador, u = lim(fase, 0, 1), post = fase > 1 ? fase - 1 : 0;
    // Con rotation.x positiva el pie avanza hacia la portería (−z).
    const ini = V(-1.5, 0, 1.9), golpe = V(-.31, 0, .43); j.raiz.position.lerpVectors(ini, golpe, suave(0, 1, u)); if (post) j.raiz.position.add(V(.08, 0, -.3).multiplyScalar(suave(0, .5, post)));
    j.raiz.rotation.y = mez(-.63, -.28, u); j.cadera.position.y = .96; j.tronco.rotation.set(0, 0, 0); j.bi.h.rotation.z = -.2; j.bd.h.rotation.z = .2; j.bi.c.rotation.x = j.bd.c.rotation.x = .35;
    if (fase <= 0) { lerpPose(j, .05, -.05, -.04, -.05, .05 + Math.sin(t * 1.4) * .03, .02); j.cadera.position.y = .955 + Math.sin(t * 1.8) * .006; return; }
    if (u < .7 && !post) { const c = u / .7 * Math.PI * 3, s = Math.sin(c); lerpPose(j, s * .75, -Math.max(0, -Math.cos(c)) * 1.3, -s * .75, -Math.max(0, Math.cos(c)) * 1.3, -s * .8, s * .8); j.tronco.rotation.x = -.14; j.cadera.position.y = .94 + Math.abs(Math.cos(c)) * .05; return; }
    const k = post ? 1 : (u - .7) / .3, atras = Math.sin(Math.min(k / .65, 1) * Math.PI / 2), sw = suave(.6, 1, k), sig = suave(0, .35, post), ba = suave(.7, 1.4, post);
    j.pd.h.rotation.x = (mez(mez(-.2, -.95, atras), .5, sw) + sig * .95) * (1 - ba); j.pd.c.rotation.x = (mez(mez(-.4, -1.9, atras), -.12, sw)) * (1 - ba) * (1 - sig * .5);
    j.pi.h.rotation.x = mez(.15, .28, k) * (1 - ba); j.pi.c.rotation.x = -.28 * (1 - ba); j.bi.h.rotation.x = .5 * (1 - ba); j.bi.h.rotation.z = mez(-.2, -1.35, k) * (1 - ba) - .2 * ba; j.bd.h.rotation.x = mez(.4, -.8, sw) * (1 - ba); j.bd.h.rotation.z = .55 * (1 - ba) + .2 * ba;
    j.tronco.rotation.x = mez(-.05, .08, sw) * (1 - ba) - sig * .15 * (1 - ba); j.tronco.rotation.z = .12 * (1 - ba); j.cadera.position.y = .92 + ba * .04;
  }
  function posarPortero(o, t) {
    const j = portero, s = o.s, dx = o.hx - o.x, dy = o.hy - o.y, L = Math.hypot(dx, dy) || 1;
    const ang = lim(Math.atan2(dx, dy), -1.5, 1.5) * s * lim(Math.abs(dx) * 1.3, 0, 1);
    j.raiz.position.set(o.x, o.y - 1, KZ); j.raiz.rotation.set(0, Math.PI, 0);
    // Giro del cuerpo alrededor de la cadera para volar hacia el balón
    j.cadera.rotation.z = ang; j.cadera.position.y = .96; const bal = Math.sin(t * 3) * .03 * (1 - s);
    const lado = Math.sign(dx);
    const br = (b, l) => { const reposo = l * .75; const haciaBalon = l < 0 ? -2.95 : 2.95; const activo = s * (lado === 0 || l === -lado ? 1 : .85); b.h.rotation.z = mez(reposo, haciaBalon, activo); b.h.rotation.x = mez(.45, .1, s); b.c.rotation.x = mez(.8, .05, s); };
    br(j.bi, -1); br(j.bd, 1);
    j.pi.h.rotation.set(mez(.5, .1, s), 0, -.2 - s * .1); j.pd.h.rotation.set(mez(.5, .25, s), 0, .2 + s * .1); j.pi.c.rotation.x = mez(-.85, -.2, s); j.pd.c.rotation.x = mez(-.85, -.6, s); j.tronco.rotation.x = mez(-.28, 0, s);
    j.cadera.position.y = .96 - (1 - s) * .12 + bal; j.cadera.position.x = 0;
    if (Math.abs(ang) > .9) j.raiz.position.y = Math.max(j.raiz.position.y, -.68);
    void L; void dy;
  }

  // ——— Balón de 32 paneles (icosaedro truncado exacto) ———
  const fi = 1.6180339887, cara = []; const nor = (x, y, z, d) => { const l = Math.hypot(x, y, z); cara.push(new THREE.Vector4(x / l, y / l, z / l, d)); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) { nor(0, a, b * fi, 2.327); nor(a, b * fi, 0, 2.327); nor(a * fi, 0, b, 2.327); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) nor(a, b, c, 2.267); nor(0, a / fi, b * fi, 2.267); nor(a / fi, b * fi, 0, 2.267); nor(a * fi, 0, b / fi, 2.267); }
  const cuero = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, clearcoat: .7, clearcoatRoughness: .25, envMapIntensity: 1.2 });
  cuero.onBeforeCompile = s => { s.uniforms.uC = { value: cara }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform vec4 uC[32];float sew;\n${GLSL_RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 d=normalize(vO);float a=-9.,b=-9.;int m=0;for(int i=0;i<32;i++){float v=dot(d,uC[i].xyz)/uC[i].w;if(v>a){b=a;a=v;m=i;}else if(v>b)b=v;}
      float e=(a-b)*2.3;sew=smoothstep(.0,.022,e);vec3 c=m<12?vec3(.012,.014,.022):vec3(.83,.84,.86);
      if(m<12)c=mix(c,vec3(.55,.03,.06),1.-smoothstep(.018,.026,e));
      c*=.93+.14*vnoise(d*60.);diffuseColor.rgb=mix(vec3(.1),c,smoothstep(.003,.012,e));}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float h=sew*.0045+vnoise(vO*220.)*.0004;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2));}`); };
  const balon = new THREE.Mesh(new THREE.SphereGeometry(R0, 64, 48), cuero); balon.castShadow = true; const aplasta = new THREE.Group(); aplasta.add(balon); aplasta.position.set(0, R0, 0); escena.add(aplasta); balon.rotation.set(.35, .2, .1);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: new THREE.Color(1.6, 1.5, 1.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); brillo.visible = false; escena.add(brillo);
  // Punto de impacto sobre el balón
  const mira = new THREE.Group(); const aro = new THREE.Mesh(new THREE.TorusGeometry(.022, .0035, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.4, .1) })), pt = new THREE.Mesh(new THREE.SphereGeometry(.007, 10, 8), aro.material); mira.add(aro, pt); escena.add(mira);
  const ponerMira = () => { const hx = val.h * .8, ky = val.k * .8, z = Math.sqrt(Math.max(.05, 1 - hx * hx - ky * ky)), n = V(hx, ky, z).normalize(); mira.position.set(0, R0, 0).addScaledVector(n, R0 * 1.03); mira.quaternion.setFromUnitVectors(V(0, 0, 1), n); };
  // Guía de salida (solo el primer tramo: la curva se descubre al patear)
  const NG = 14, guia = new THREE.InstancedMesh(new THREE.SphereGeometry(.02, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, .5), transparent: true, opacity: .85 }), NG); guia.frustumCulled = false; escena.add(guia);
  const ponerGuia = () => { const q = patada({ F: val.F, h: val.h, k: val.k, az: val.az * RAD, el: val.el * RAD }), u = V(...q.v).normalize(); for (let i = 0; i < NG; i++) guia.setMatrixAt(i, matriz(u.x * (.45 + i * .27), R0 + u.y * (.45 + i * .27), u.z * (.45 + i * .27), 0, 0, 0, 1 - i / NG * .7)); guia.instanceMatrix.needsUpdate = true; };

  // ——— Estelas, fuerzas ———
  const estela = (color, op, r, aditivo) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; m.visible = false; m.userData.r = r; escena.add(m); return m; };
  const real = estela(new THREE.Color(2.6, 1.5, .25), .9, .028, true), halo = estela(new THREE.Color(1, .35, .05), .22, .09, true), gris = estela(new THREE.Color(.75, .8, .9), .75, .04, false);
  const tender = (m, muestras) => { m.geometry.dispose(); const pts = []; for (let i = 0; i < muestras.length; i += 12) pts.push(V(...muestras[i].p)); if (pts.length < 2) return; m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, m.userData.r, 8); m.userData.n = muestras.length; const lg = m.userData.lg = new Float32Array(muestras.length); for (let i = 1; i < lg.length; i++) lg[i] = lg[i - 1] + Math.hypot(...muestras[i].p.map((c, j) => c - muestras[i - 1].p[j])); m.userData.idx = m.geometry.index.count; m.geometry.setDrawRange(0, 0); m.visible = true; };
  const revelar = (m, i) => m.visible && m.geometry.setDrawRange(0, Math.floor(lim(m.userData.lg[Math.min(i, m.userData.n - 1)] / (m.userData.lg[m.userData.n - 1] || 1), 0, 1) * m.userData.idx / 48) * 48);
  const vec = { peso: [flecha(0xffd23f, .022), 'Peso', '#ffd23f'], arrastre: [flecha(0xff4d5e, .022), 'Arrastre', '#ff7b86'], magnus: [flecha(0x35d7ff, .022), 'Magnus', '#6ae4ff'] };
  for (const v of Object.values(vec)) { v[3] = rotulo(v[1], { color: v[2], tam: .3, fondo: 'rgba(4,10,24,.75)' }); v[3].material.depthTest = false; v[0].traverse(o => { if (o.material) o.material.depthTest = false; o.renderOrder = 8; }); v[3].renderOrder = 9; escena.add(v[0], v[3]); v[0].visible = v[3].visible = false; }

  // ——— Gradas, público, vallas y torres ———
  const grada = [], pub = [], col = [], fase = [], C = new THREE.Color(), paleta = [0xc8102e, 0xc8102e, 0x1747b8, 0xffffff, 0xf2c14e, 0x2a2f3d, 0x8899aa];
  const tribuna = (cx, cz, largo, ry) => { const c = Math.cos(ry), s = Math.sin(ry); for (let f = 0; f < 15; f++) { const u = f * .85, y = 1.1 + f * .62; grada.push({ geo: new THREE.BoxGeometry(largo, .62, .85), m: matriz(cx - s * u, y - .31, cz - c * u, 0, ry, 0), color: f % 5 === 4 ? 0x1a2238 : 0x0e1424 }); for (let x = -largo / 2 + .3; x < largo / 2 - .3; x += .46) { if (R() < .1) continue; const lx = x + (R() - .5) * .2; pub.push(cx - s * u + c * lx, y + .3 + R() * .12, cz - c * u - s * lx); C.set(paleta[Math.floor(R() * paleta.length)]).multiplyScalar(.35 + R() * .55); col.push(C.r, C.g, C.b); fase.push(R()); } } const u = 15 * .85; grada.push({ geo: new THREE.BoxGeometry(largo, .25, 5), m: matriz(cx - s * (u - 1), 13, cz - c * (u - 1), 0, ry, 0), color: 0x1c2236 }); };
  tribuna(0, -31, 60, 0); tribuna(-37, -6, 52, Math.PI / 2); tribuna(37, -6, 52, -Math.PI / 2);
  const gm = new THREE.Mesh(unir(grada), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); escena.add(gm);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pub, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.setAttribute('f', new THREE.Float32BufferAttribute(fase, 1));
  const pu = { t: { value: 0 }, e: { value: 0 }, h: { value: 900 } };
  const publico = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pu, vertexColors: true, vertexShader: 'attribute float f;uniform float t,e,h;varying vec3 c;varying float fl;void main(){vec3 p=position;p.y+=e*abs(sin(t*7.+f*40.))*.35;fl=step(.9965,fract(f*91.7+floor(t*5.+f*31.)*.137));c=color;vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=(fl>.5?.6:.4)*h/-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 c;varying float fl;void main(){vec2 q=gl_PointCoord-.5;float cab=length((q-vec2(0.,-.17))*vec2(1.,1.)),tor=length((q-vec2(0.,.22))*vec2(.9,.8));if(fl>.5){float d=length(q);if(d>.5)discard;gl_FragColor=vec4(vec3(7.)*smoothstep(.5,0.,d),1.);return;}if(cab>.16&&tor>.3)discard;gl_FragColor=vec4(cab<.16?vec3(.22,.12,.08):c*.55,1.);}' })); publico.frustumCulled = false; escena.add(publico);
  const valla = (textos, ancho) => lienzo(2048, 96, (g, w, h) => { g.fillStyle = '#04102e'; g.fillRect(0, 0, w, h); g.font = '800 58px Figtree,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; textos.forEach((t, i) => { const x = (i + .5) * w / textos.length; g.fillStyle = ['#ffffff', '#ff4256', '#43d0ff', '#ffd23f'][i % 4]; g.fillText(t, x, h / 2 + 3, w / textos.length - 30); }); });
  const vt = valla(['ISTMO · CIENCIA', 'EFECTO MAGNUS', 'PANAMÁ', 'F = m · a', 'FÍSICA EN JUEGO']);
  for (const [x, z, l, ry] of [[0, -28.5, 56, 0], [-35.5, -6, 46, Math.PI / 2], [35.5, -6, 46, -Math.PI / 2]]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(l, 1.05), new THREE.MeshBasicMaterial({ map: vt, color: new THREE.Color(1.25, 1.25, 1.25) })); v.position.set(x, .55, z); v.rotation.y = ry; escena.add(v); }
  const haz = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float h;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),2.);gl_FragColor=vec4(vec3(.35,.5,.8),f*h*h*.09);}' });
  const focoG = new THREE.CircleGeometry(.27, 16), focoM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9.5, 11), fog: false }), gl = texturaPunto();
  for (const [x, z] of [[-25, -34], [25, -34], [-33, 4], [33, 4]]) { const g = new THREE.Group(); g.position.set(x, 0, z); const p = new THREE.Mesh(new THREE.CylinderGeometry(.18, .35, 18, 8), negro); p.position.y = 9; g.add(p); const cab = new THREE.Group(); cab.position.y = 18.4; const caja = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, .3), negro); cab.add(caja); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const f = new THREE.Mesh(focoG, focoM); f.position.set(-1.65 + i * .66, -.68 + j * .68, .17); cab.add(f); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, color: 0x9ab8ff, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.set(13, 9, 1); s.position.z = .5; cab.add(s); g.add(cab); escena.add(g); cab.lookAt(0, 0, -12);
    const o = V(x, 18.4, z), d = V(x * .12, 0, -11).sub(o), len = d.length(); const cono = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 8, len, 32, 1, true), haz); cono.position.copy(o).addScaledVector(d, .5); cono.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); escena.add(cono); }
  const mot = polvo(500, [30, 9, 34], 0xcfe0ff, .03, .35); mot.position.z = -10; escena.add(mot);

  // ——— Confeti ———
  const NC = 420, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xffffff }), NC); conf.frustumCulled = false; conf.visible = false; escena.add(conf); const cf = Array.from({ length: NC }, () => ({ p: V(), v: V(), r: V() })); colorear(conf, (i, c) => c.set([0xc8102e, 0xffffff, 0x1f5bd8, 0xffd23f][i % 4]).multiplyScalar(1.3)); let tConf = 0;
  const celebrar = () => { tConf = 4; conf.visible = true; cf.forEach((c, i) => { c.p.set((i % 2 ? 1 : -1) * (4 + Math.random()), .3, GZ - .6); c.v.set((Math.random() - .5) * 5 - (i % 2 ? 1.5 : -1.5), 4 + Math.random() * 6, Math.random() * 3); c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); }); };

  // ——— Estado del tiro ———
  let sim = null, fantasma = null, modo = 'listo', tc = 0, ts = 0, ie = 0, resultado = '', goles = 0, tiros = 0, desvio = 0, vmax = 0, rpm = 0, golCurvo = false, golSinAire = false, euforia = 0, marcador = null;
  const q = new THREE.Quaternion(), eje = V(), orig = V(), miraC = V(0, 1, -14), dirC = V(), tmp = V(), tmp2 = V();
  const cartel = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, map: lienzo(1024, 256, () => { }) })); cartel.renderOrder = 20; cartel.visible = false; escena.add(cartel); let tCartel = 0;
  const anunciar = (txt, color) => { const t = cartel.material.map, g = t.userData.g; g.clearRect(0, 0, 1024, 256); g.font = '900 170px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(3,8,22,.9)'; g.strokeText(txt, 512, 135); g.fillStyle = color; g.fillText(txt, 512, 135); t.needsUpdate = true; tCartel = 2.6; };
  const FINAL = { gol: ['¡GOL!', '#ffd23f'], atajada: ['¡ATAJADA!', '#5cf0c4'], barrera: ['BARRERA', '#ffb000'], fuera: ['FUERA', '#c9d6ee'], poste: ['¡AL PALO!', '#ffffff'] };

  function reiniciar() { modo = 'listo'; sim = null; resultado = ''; aplasta.position.set(0, R0, 0); aplasta.scale.setScalar(1); aplasta.quaternion.identity(); balon.quaternion.setFromEuler(new THREE.Euler(.35, .2, .1)); real.visible = halo.visible = gris.visible = false; mira.visible = guia.visible = true; for (const v of Object.values(vec)) v[0].visible = v[3].visible = false; cartel.visible = false; conf.visible = false; brillo.visible = false; tConf = 0; }
  const ajustar = () => { if (modo === 'fin') reiniciar(); ponerMira(); ponerGuia(); };
  function patear() {
    reiniciar(); sim = simular(val); fantasma = val.aire ? simular({ ...val, aire: false }) : null; modo = 'carrera'; tc = 0; ts = 0; ie = 0; tiros++; desvio = 0; vmax = sim.vmax; rpm = sim.rpm; guia.visible = false; audio.efecto('silbato'); refrescar();
  }
  function evento(e) {
    if (e.tipo === 'rebote') audio.efecto('rebote', .5);
    else if (e.tipo === 'poste') { audio.efecto('poste'); if (!resultado) terminarTiro('poste'); }
    else if (e.tipo === 'red') { audio.efecto('red'); golpeRed = { p: e.p, t: 0, f: lim(-e.v[2] * .045, .08, .9) }; }
    else if (e.tipo === 'gol') terminarTiro('gol');
    else if (e.tipo === 'barrera') { let m = munecos[0]; for (const n of munecos) if (Math.abs(n.x - e.p[0]) < Math.abs(m.x - e.p[0])) m = n; m.v = -5; audio.efecto('rebote', 1.4); terminarTiro('barrera'); }
    else if (e.tipo === 'atajada') { audio.efecto('rebote', 1.4); terminarTiro('atajada'); }
  }
  function terminarTiro(r) {
    if (resultado === 'gol' || resultado === r) return; if (resultado && r !== 'gol') return;
    resultado = r; desvio = sim.desvio; anunciar(...FINAL[r]);
    if (r === 'gol') { goles++; golCurvo = val.aire && sim.desvio >= 1; golSinAire = !val.aire; audio.efecto('publico'); euforia = 1; celebrar(); if (golCurvo) avisar(`¡Golazo con efecto! El balón se desvió ${fmt(sim.desvio)} m gracias a la fuerza de Magnus.`, 6); else if (golSinAire) avisar('¡Gol sin aire! Solo actuó el peso: la trayectoria es una parábola perfecta, sin curva lateral.', 6); }
    else if (r === 'atajada') avisar('El portero tardó 0,28 s en reaccionar y aun así llegó. Busca más velocidad, una esquina o más efecto.', 5);
    else if (r === 'barrera') avisar('Chocó con la barrera. Pasa por encima (más elevación) o rodéala con efecto (mueve h y el ángulo lateral).', 5);
    refrescar();
  }
  ajustar();

  const camaras = { inicio: { pos: [2.3, 2.2, 5.9], mira: [-.25, 1.05, -9], fov: 40, ampMax: 1.7 }, balon: { pos: [.3, .42, .92], mira: [-.02, .15, -.1], fov: 34 }, porteria: { pos: [2.6, 2.1, -15.2], mira: [-.4, 1.1, -23], fov: 44 }, lateral: { pos: [17, 14.5, 1.5], mira: [-.6, 0, -12.2], fov: 40, ampMax: 2.4 } };
  return {
    ambiente: 'estadio', valores: val, camaras,
    puntos: [{ id: 'balon', n: 'Balón', p: () => [aplasta.position.x, aplasta.position.y + .28, aplasta.position.z], cam: 'balon' }, { id: 'barrera', n: 'Barrera (9,15 m)', p: [-.7, 2.2, BZ], cam: 'inicio' }, { id: 'porteria', n: 'Portería', p: [0, 2.9, GZ], cam: 'porteria' }],
    controles: [{ id: 'F', t: 'r', n: 'Fuerza del golpe', min: 400, max: 1600, paso: 10, u: 'N', d: 0 }, { id: 'h', t: 'r', n: 'Impacto lateral (+ derecha)', min: -1, max: 1, paso: .05, d: 2 }, { id: 'k', t: 'r', n: 'Impacto vertical (+ arriba)', min: -1, max: 1, paso: .05, d: 2 }, { id: 'az', t: 'r', n: 'Ángulo lateral', min: -20, max: 20, paso: .5, u: '°', d: 1 }, { id: 'el', t: 'r', n: 'Elevación', min: 5, max: 40, paso: .5, u: '°', d: 1 }, { id: 'aire', t: 's', n: 'Con aire' }, { id: 'camara', t: 'o', n: 'Cámara', op: [['tirador', 'Tirador'], ['lateral', 'Lateral'], ['balon', 'Balón']] }, { id: 'patear', t: 'b', n: 'Patear', pri: 1 }],
    poner(id, v) {
      if (id === 'patear') return void patear();
      val[id] = v;
      if (id === 'camara') { esc.ir(v === 'tirador' ? camaras.inicio : camaras[v]); return; }
      ajustar();
    },
    estado: () => ({ ...val, resultado, goles, tiros, desvio, vmax, rpm, golCurvo, golSinAire }),
    lecturas: () => [['Rapidez de salida', sim ? `${fmt(vmax, 0)} km/h` : `${fmt(patada({ ...val, az: 0, el: 0 }).rapidez * 3.6, 0)} km/h`], ['Giro', `${fmt(sim ? rpm : Math.hypot(...patada({ ...val, az: 0, el: 0 }).w) * 60 / 6.2832, 0)} rpm`], ['Impulso (F · 0,01 s)', `${fmt(val.F * .01)} N·s`], ['Desvío por el giro', resultado ? `${fmt(desvio, 2)} m` : '—'], ['Resultado', resultado ? FINAL[resultado][0] : modo === 'listo' ? 'Listo para patear' : 'En juego…'], ['Goles / tiros', `${goles} / ${tiros}`]],
    grafica: { titulo: 'Dónde golpeas el balón', leyenda: [['Punto de impacto', '#ff8a2a'], ['Sentido del giro', '#6ae4ff']], dibujar(g, w, h) {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .4; const gr = g.createRadialGradient(cx - r * .4, cy - r * .4, r * .1, cx, cy, r); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#8b94a6'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      const pent = (x, y, s, a) => { g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x + Math.cos(a + i * 1.2566) * s, y + Math.sin(a + i * 1.2566) * s); g.fillStyle = '#1b1f2b'; g.fill(); }; pent(cx, cy, r * .27, -1.5708); for (let i = 0; i < 5; i++) { const a = -1.5708 + i * 1.2566; pent(cx + Math.cos(a) * r * .72, cy + Math.sin(a) * r * .72, r * .16, a + Math.PI); }
      const x = cx + val.h * r * .85, y = cy - val.k * r * .85; g.strokeStyle = '#ff8a2a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * .13, 0, 7); g.stroke(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
      g.strokeStyle = g.fillStyle = '#6ae4ff'; g.lineWidth = 2.5; const fl = (a0, a1, rx, ry) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, a0, a1, a1 < a0); g.stroke(); const px = cx + Math.cos(a1) * rx, py = cy + Math.sin(a1) * ry; let tx = -Math.sin(a1) * rx, ty = Math.cos(a1) * ry; const s = a1 < a0 ? -1 : 1, l = Math.hypot(tx, ty); tx *= s / l; ty *= s / l; g.beginPath(); g.moveTo(px + tx * 8, py + ty * 8); g.lineTo(px - ty * 5, py + tx * 5); g.lineTo(px + ty * 5, py - tx * 5); g.fill(); };
      // Visto desde atrás: golpear a la derecha hace girar el frente hacia la derecha-atrás (curva a la izquierda).
      if (Math.abs(val.h) > .02) fl(val.h > 0 ? 2.6 : .54, val.h > 0 ? .54 : 2.6, r * 1.18, r * .34);
      if (Math.abs(val.k) > .02) fl(val.k > 0 ? 2.2 : 4.08, val.k > 0 ? 4.08 : 2.2, r * 1.18, r * 1.18);
      g.fillStyle = '#cfd8ea'; g.font = '12px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText(Math.abs(val.h) < .03 ? 'Sin curva' : val.h > 0 ? 'Curva ←' : 'Curva →', 8, h - 22); g.fillText(Math.abs(val.k) < .03 ? 'Sin giro vertical' : val.k > 0 ? 'Cae antes' : 'Flota más', 8, h - 7);
    } },
    foco: () => camara.position.distanceTo(modo === 'listo' ? (esc.obj.m.z < -18 ? tmp2.set(0, 1, GZ) : aplasta.position) : aplasta.position),
    sueloCamara: () => .22,
    sobre: ray => modo !== 'vuelo' && !!ray.intersectObject(balon)[0],
    presionar(ray) { if (modo === 'vuelo' || modo === 'carrera') return false; const hit = ray.intersectObject(balon)[0]; if (!hit) return false; if (modo === 'fin') reiniciar(); this.mover(ray); audio.efecto('toque'); return true; },
    mover(ray) { if (modo !== 'listo') return; const c = V(0, R0, 0), n = V(0, 0, 1); const p = ray.ray.intersectPlane(new THREE.Plane(n, -R0 * .7), tmp); if (!p) return; val.h = Math.round(lim((p.x - c.x) / R0, -1, 1) * 20) / 20; val.k = Math.round(lim((p.y - c.y) / R0, -1, 1) * 20) / 20; ajustar(); refrescar(); },
    soltar() { },
    tocar(ray) { const h = ray.intersectObjects([balon, ...munecos.map(m => m.g.children[0])])[0]; if (h) return h.object === balon ? 'balon' : 'barrera'; },
    alIr(c) { if (modo === 'fin' && c === 'inicio') reiniciar(); },
    tick(dt, t) {
      mot.userData.u.t.value = t; pu.t.value = t; pu.h.value = esc.h * Math.min(devicePixelRatio || 1, 2) * esc.escala * 1.1; euforia = Math.max(0, euforia - dt * .25); pu.e.value = euforia;
      let pose = 0, po = null;
      if (modo === 'carrera') { tc += dt; pose = tc / .95; if (tc >= .95) { modo = 'vuelo'; tc = 0; audio.efecto('patada', lim(val.F / 1100, .6, 1.4)); tender(real, sim.m); tender(halo, sim.m); if (fantasma) tender(gris, fantasma.m); mira.visible = false; } }
      if (modo === 'vuelo' || modo === 'fin') {
        tc += dt; pose = 1 + ts * 2;
        const lento = ts < .045 ? .1 : ts < 1.6 ? .62 : 1; const fin = (sim.m.length - 1) * DT; ts = Math.min(fin, ts + dt * lento);
        const i = Math.floor(ts / DT), s = sim.m[i]; aplasta.position.set(...s.p);
        while (ie < sim.ev.length && sim.ev[ie].t <= ts) evento(sim.ev[ie++]);
        // Giro visual y deformación por el golpe
        const W = Math.hypot(...s.w); if (W > .1 && Math.hypot(...s.v) > .3) { q.setFromAxisAngle(eje.set(...s.w).divideScalar(W), W * dt * lento); balon.quaternion.premultiply(q); } else { const sp = Math.hypot(s.v[0], s.v[2]); if (sp > .2) { q.setFromAxisAngle(eje.set(s.v[2], 0, -s.v[0]).normalize(), sp / R0 * dt * lento); balon.quaternion.premultiply(q); } }
        const ap = ts < .05 ? Math.sin(ts / .05 * Math.PI) * .24 * lim(val.F / 1200, .5, 1.2) : 0; aplasta.quaternion.setFromUnitVectors(eje.set(0, 0, 1), tmp.set(...sim.dir).normalize()); aplasta.scale.set(1 + ap * .55, 1 + ap * .55, 1 - ap); balon.parent.updateMatrixWorld();
        revelar(real, i); revelar(halo, i); halo.visible = val.camara !== 'balon'; real.material.opacity = val.camara === 'balon' ? .12 + .25 * suave(.1, .6, ts) : .9; brillo.visible = val.camara !== 'balon' && ts > .06; brillo.position.copy(aplasta.position); brillo.scale.setScalar(lim(camara.position.distanceTo(aplasta.position) * .022, .2, .8)); if (fantasma) revelar(gris, i);
        // Vectores de fuerza
        const ver = !(resultado) && ts > .05 && ts < 1.8;
        if (ver) {
          const a = aceleracion(s.v, s.w, { aire: val.aire }), grav = aceleracion(s.v, [0, 0, 0], { aire: val.aire }); orig.set(...s.p); const k = val.camara === 'lateral' ? .34 : val.camara === 'balon' ? .1 : .19;
          const fz = { peso: tmp.set(0, -BALON.g * BALON.m, 0).clone(), arrastre: V(grav[0], grav[1] + BALON.g, grav[2]).multiplyScalar(BALON.m), magnus: V(a[0] - grav[0], a[1] - grav[1], a[2] - grav[2]).multiplyScalar(BALON.m) };
          const d = camara.position.distanceTo(orig), et = lim(d * .035, .08, .75);
          for (const [n, v] of Object.entries(vec)) { v[0].poner(orig, fz[n], k); v[3].visible = v[0].visible; v[3].position.copy(orig).addScaledVector(fz[n], k).addScaledVector(tmp2.copy(fz[n]).normalize(), et * .5); v[3].scale.set(et * 2, et, 1); }
        } else for (const v of Object.values(vec)) v[0].visible = v[3].visible = false;
        const k = Math.min(Math.floor(i / 5) + 1, sim.por.length - 1); po = sim.por[k];
        if (modo === 'vuelo' && ts >= fin - .001) { terminarTiro(sim.resultado); modo = 'fin'; }
        if (modo === 'vuelo' && !resultado && ts > 3) terminarTiro(sim.resultado);
      }
      posarTirador(pose, t); posarPortero(po ?? { x: KX + Math.sin(t * .9) * .06, y: 1, hx: KX, hy: 1.2, s: 0 }, t);
      for (const m of munecos) { if (!m.v && !m.a) continue; m.v += (-m.a * 90 - m.v * 6) * dt; m.a += m.v * dt; m.g.rotation.x = m.a; if (Math.abs(m.a) < .002 && Math.abs(m.v) < .02) m.a = m.v = 0; }
      if (golpeRed) { golpeRed.t += dt; deformar(); }
      if (tConf > 0) { tConf -= dt; cf.forEach((c, i) => { c.v.y -= 6 * dt; c.v.multiplyScalar(1 - dt * 1.4); c.p.addScaledVector(c.v, dt); if (c.p.y < .02) { c.p.y = .02; c.v.set(0, 0, 0); } else c.r.addScalar(dt * 5); conf.setMatrixAt(i, matriz(c.p.x, c.p.y, c.p.z, c.r.x, c.r.y, c.r.z, 1.4)); }); conf.instanceMatrix.needsUpdate = true; if (tConf <= 0) conf.visible = false; }
    },
    camaraPropia(cam, dt) {
      const vuela = modo === 'vuelo' || modo === 'fin';
      if (val.camara === 'balon' && modo !== 'listo') {
        // De perfil durante el golpe en cámara lenta; luego persigue al balón.
        const k = vuela ? suave(.06, .5, ts) : 0, d = dirC.set(...sim.dir).setY(0).normalize(); const atras = tmp2.copy(aplasta.position).addScaledVector(d, -2); atras.y = Math.max(atras.y + .65, 2.5 * (1 - suave(1.2, 3.5, Math.abs(atras.z - BZ)))); atras.x += mez(.5, -.5, suave(-.2, -1.6, aplasta.position.x) ** 1); if (atras.z < GZ + 3.2) atras.z = GZ + 3.2;
        cam.position.set(1.45, .5, .35).lerp(atras, k); miraC.set(-.08, .3, .02).lerp(tmp.copy(aplasta.position).addScaledVector(d, 2 * k), vuela ? suave(0, .12, ts) : 0); cam.lookAt(miraC);
      }
      else if (vuela && val.camara === 'tirador') { miraC.lerp(tmp.copy(aplasta.position).lerp(tmp2.set(0, 1, GZ), .45), 1 - Math.exp(-dt * 3)); cam.lookAt(tmp.copy(esc.orb.m).lerp(miraC, suave(.05, .8, ts) * .8)); }
      else miraC.copy(esc.orb.m);
      if (tCartel > 0) { tCartel -= dt; cartel.visible = tCartel > 0; const d = 6, alto = 2 * d * Math.tan(cam.fov * RAD / 2), an = Math.min(alto * cam.aspect * .5, alto * 1.3), k = 1 + Math.max(0, tCartel - 2.3) * 1.4; cam.updateMatrixWorld(); cartel.position.set(0, alto * .17, -d).applyMatrix4(cam.matrixWorld); cartel.scale.set(an * k, an * k / 4, 1); cartel.material.opacity = lim(tCartel * 2, 0, 1); }
    }
  };
}
