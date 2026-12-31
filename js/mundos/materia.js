// Estados de la materia: dinámica molecular real de argón en una caja de vidrio con pistón, placa térmica y manómetro.
import { lim, mez, fmt, suave, lienzo, detallar, matriz } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { Moleculas, ARGON } from '../modelos/quimica.js';

const N = 200, LADO = 11.2, S = .36, BASE = .62, H0 = 11; // S: unidades de escena por σ

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .8; esc.bloom.strength = .32;
  const val = { T: 40, L: H0, ver: 'velocidad' }, mol = new Moleculas(N, LADO, H0); mol.gr = .25; mol.T = val.T / ARGON.eps;
  // el cristal nace apoyado en el piso y sin movimiento de conjunto
  const centrar = f => { const v = mol.v, m = [0, 0, 0]; for (let i = 0; i < N * 3; i++) m[i % 3] += v[i] / N; if (m[1] < 0) m[1] *= .1; // la caída por gravedad casi no se frena
    for (let i = 0; i < N * 3; i++) v[i] -= m[i % 3] * f; };
  for (let i = 0; i < N; i++) mol.x[i * 3 + 1] -= .35; mol.fuerzas(); centrar(1);
  for (let i = 0; i < 500; i++) { mol.paso(.005); if (i % 6 === 0) centrar(.05); }
  const W = LADO * S, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 1, roughness: .3 }), oscuro = new THREE.MeshPhysicalMaterial({ color: 0x23262b, metalness: .7, roughness: .45 }), laton = new THREE.MeshStandardMaterial({ color: 0xc9a45c, metalness: 1, roughness: .28 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };

  // ——— Placa térmica ———
  pon(new THREE.BoxGeometry(W + .9, .46, W + .5), oscuro, 0, .23);
  const calor = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: .8, roughness: .4, emissive: 0x000000 });
  pon(new THREE.BoxGeometry(W + .24, .16, W + .14), calor, 0, BASE - .08);
  const lcdT = lienzo(256, 96, () => { }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .34), new THREE.MeshBasicMaterial({ map: lcdT, toneMapped: false })); lcd.position.set(-.6, .23, (W + .5) / 2 + .006); escena.add(lcd);
  for (const x of [.55, 1.05]) { const p = pon(new THREE.CylinderGeometry(.13, .15, .14, 24), acero, x, .23, (W + .5) / 2 + .05); p.rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.03, .11, .02), oscuro, x, .28, (W + .5) / 2 + .13); }
  const luzPlaca = new THREE.PointLight(0xff6a20, 0, 5, 1.6); luzPlaca.position.set(0, BASE + .25, 0); escena.add(luzPlaca);

  // ——— Caja de vidrio y marco ———
  const ALTO = 14 * S + .25, mv = vidrio(0xe6f6ff, .045);
  for (const [x, z, ry] of [[0, W / 2, 0], [0, -W / 2, Math.PI], [W / 2, 0, Math.PI / 2], [-W / 2, 0, -Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, ALTO), mv); p.position.set(x, BASE + ALTO / 2, z); p.rotation.y = ry; escena.add(p); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) pon(new THREE.CylinderGeometry(.045, .045, ALTO, 14), acero, x * W / 2, BASE + ALTO / 2, z * W / 2);
  for (const y of [BASE + .02, BASE + ALTO]) for (const s of [-1, 1]) { pon(new THREE.BoxGeometry(W + .09, .07, .07), acero, 0, y, s * W / 2); pon(new THREE.BoxGeometry(.07, .07, W + .09), acero, s * W / 2, y, 0); }
  // escala de altura sobre una columna
  const reglaT = lienzo(96, 1024, (g, w, h) => { g.fillStyle = '#e9e3d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#23211d'; g.font = '700 28px Figtree,sans-serif'; g.textBaseline = 'middle'; for (let k = 0; k <= 14; k++) { const y = h - k / 14 * h; g.fillRect(0, y - 2, k % 2 ? 26 : 42, 4); if (k && k % 2 === 0 && k < 14) g.fillText(k + 'σ', 45, y, 48); } });
  const regla = new THREE.Mesh(new THREE.PlaneGeometry(.3, 14 * S), new THREE.MeshStandardMaterial({ map: reglaT, roughness: .6 })); regla.position.set(-W / 2 - .2, BASE + 7 * S, W / 2); escena.add(regla);

  // ——— Pistón ———
  const piston = new THREE.Group(); escena.add(piston);
  pon(new THREE.BoxGeometry(W - .1, .2, W - .1), acero, 0, .1, 0, piston); pon(new THREE.BoxGeometry(W - .06, .05, W - .06), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .9 }), 0, .1, 0, piston);
  pon(torno([[0, 0], [.42, 0], [.42, .1], [.2, .18], [0, .18]], 32), oscuro, 0, .2, 0, piston); pon(new THREE.CylinderGeometry(.11, .11, 1.2, 24), acero, 0, .9, 0, piston);
  const mango = pon(new THREE.CapsuleGeometry(.14, 1.1, 8, 24), new THREE.MeshPhysicalMaterial({ color: 0xc23b2a, roughness: .3, clearcoat: 1 }), 0, 1.62, 0, piston); mango.rotation.z = Math.PI / 2;
  const asa = new THREE.Mesh(new THREE.BoxGeometry(W, 2, W), new THREE.MeshBasicMaterial({ visible: false })); asa.position.y = .9; piston.add(asa);

  // ——— Manómetro ———
  const PMAX = 100, gauge = new THREE.Group(); gauge.position.set(W / 2 + 1.45, 1.35, .9); gauge.rotation.y = -.28; escena.add(gauge);
  const dialT = lienzo(512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#f2ecda'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#1d1b17'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k <= 50; k++) { const a = Math.PI * (.75 + 1.5 * k / 50), big = k % 10 === 0; g.lineWidth = big ? 8 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 232, c + Math.sin(a) * 232); g.lineTo(c + Math.cos(a) * (big ? 190 : 210), c + Math.sin(a) * (big ? 190 : 210)); g.stroke(); if (big) { g.font = '700 46px Figtree,sans-serif'; g.fillText(k / 50 * PMAX, c + Math.cos(a) * 148, c + Math.sin(a) * 148); } } g.font = '800 54px Figtree,sans-serif'; g.fillText('MPa', c, c + 140); g.font = '600 30px Figtree,sans-serif'; g.fillText('PRESIÓN', c, c - 80); });
  const caraG = new THREE.Mesh(new THREE.CircleGeometry(.72, 64), new THREE.MeshStandardMaterial({ map: dialT, roughness: .5 })); caraG.position.z = .14; gauge.add(caraG);
  const cuerpo = pon(new THREE.CylinderGeometry(.8, .8, .26, 64), laton, 0, 0, 0, gauge); cuerpo.rotation.x = Math.PI / 2; pon(new THREE.TorusGeometry(.76, .06, 16, 72), laton, 0, 0, .14, gauge);
  const aguja = new THREE.Group(); aguja.position.z = .17; gauge.add(aguja); const ag = new THREE.Mesh(new THREE.ConeGeometry(.035, .72, 8).translate(0, .26, 0), new THREE.MeshStandardMaterial({ color: 0xc0281c, roughness: .4 })); aguja.add(ag); pon(new THREE.SphereGeometry(.07, 20, 12), oscuro, 0, 0, .18, gauge);
  const domo = new THREE.Mesh(new THREE.CircleGeometry(.74, 48), vidrio(0xffffff, .03)); domo.position.z = .23; gauge.add(domo);
  pon(new THREE.CylinderGeometry(.09, .09, .6, 16), laton, gauge.position.x, .5, .9); pon(new THREE.CylinderGeometry(.4, .46, .2, 32), oscuro, gauge.position.x, .1, .9);
  const manguera = new THREE.CatmullRomCurve3([V(W / 2 + .3, .28, .5), V(W / 2 + .7, .16, 1.15), V(W / 2 + 1.1, .2, 1.2), V(gauge.position.x, .45, .9)]); pon(new THREE.TubeGeometry(manguera, 40, .06, 10), new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .5 }), 0, 0, 0);

  // ——— Partículas ———
  const geo = new THREE.SphereGeometry(.47 * S, 24, 16), pm = new THREE.MeshPhysicalMaterial({ roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2 });
  // el brillo propio sigue el color de cada átomo
  pm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;'); };
  const at = new THREE.InstancedMesh(geo, pm, N); at.castShadow = at.receiveShadow = true; at.frustumCulled = false; escena.add(at);
  const paleta = [[0, 0x2346c8], [.25, 0x17a7e0], [.5, 0x8fe3c0], [.72, 0xffd24a], [1, 0xff3b24]].map(([k, c]) => [k, new THREE.Color(c)]), col = new THREE.Color(), argon = new THREE.Color(0x9a7cf0), M = new THREE.Matrix4();
  function color(u) { let i = 0; while (i < paleta.length - 2 && u > paleta[i + 1][0]) i++; return col.lerpColors(paleta[i][1], paleta[i + 1][1], lim((u - paleta[i][0]) / (paleta[i + 1][0] - paleta[i][0]), 0, 1)); }
  for (let i = 0; i < N; i++) at.setColorAt(i, argon);
  const mot = polvo(220, [14, 8, 8], 0xffe6b8, .026, .5); escena.add(mot);

  let U = mol.U, Tm = mol.Tm, P = mol.P, fase = 'sólido', arr = null, tLcd = 0, tUI = 0, tSon = 0;
  const hist = new Float32Array(24);
  const volumen = () => mol.volumen / ((LADO - .6) ** 2 * (H0 - .6));
  const hallarFase = () => Tm * ARGON.eps < 84 ? 'sólido' : Tm * ARGON.eps > 151 ? 'gas' : U < (fase === 'líquido' ? -2.8 : -3) ? 'líquido' : U < (fase === 'gas' ? -1.02 : -.9) ? 'mezcla' : 'gas'; // margen para que no parpadee; sobre 151 K (punto crítico del argón) ya no puede haber líquido
  const pintarLcd = () => { const { g, c } = lcdT.userData; g.fillStyle = '#0a140f'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#8dffb8'; g.font = '700 58px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(Tm * ARGON.eps)} K`, c.width / 2, c.height / 2 + 2); lcdT.needsUpdate = true; };
  const plano = new THREE.Plane(), pt = V(), dir = V();
  const enPlano = (ray, cam) => { cam.getWorldDirection(dir); dir.y = 0; dir.normalize(); plano.setFromNormalAndCoplanarPoint(dir, V(0, 0, 0)); return ray.ray.intersectPlane(plano, pt); };
  const agarre = ray => ray.intersectObject(asa)[0];
  piston.position.y = BASE + mol.H * S;

  return {
    ambiente: 'laboratorio', valores: val,
    camaras: { inicio: { pos: [2.4, 4.7, 12.2], mira: [.5, 2.65, 0], fov: 41, ampMax: 1.55 }, cerca: { pos: [.6, 2.2, 5.4], mira: [0, 1.55, 0], fov: 40 }, piston: { pos: [5.2, 5.6, 8.6], mira: [0, 3, 0], fov: 40 } },
    puntos: [{ id: 'particulas', n: 'Átomos de argón', p: [-1.25, BASE + 1.35, W / 2], cam: 'cerca' }, { id: 'piston', n: 'Pistón', p: () => [1.5, piston.position.y + .25, W / 2], cam: 'piston' }, { id: 'placa', n: 'Placa térmica', p: [1.7, .3, W / 2 + .35], cam: 'inicio' }],
    controles: [{ id: 'T', t: 'r', n: 'Temperatura de la placa', min: 20, max: 400, paso: 1, u: 'K', d: 0 }, { id: 'L', t: 'r', n: 'Altura del pistón (volumen)', min: 5, max: 14, paso: .1, u: 'σ', d: 1 }, { id: 'ver', t: 'o', n: 'Color de las partículas', op: [['velocidad', 'Según rapidez'], ['argon', 'Argón']] }],
    poner(k, v) { if (k === 'ver') val.ver = v; else if (k === 'T') val.T = lim(+v, 20, 400); else if (k === 'L') val.L = lim(+v, 5, 14); },
    estado: () => ({ ...val, Tm: Tm * ARGON.eps, fase, P: P * ARGON.P0 / 1e6, V: volumen() }),
    lecturas() {
      const v = mol.volumen, ideal = N * Tm / v * ARGON.P0 / 1e6, real = P * ARGON.P0 / 1e6;
      return [['Estado', fase === 'gas' && Tm * ARGON.eps > 151 && real > 4.9 ? 'gas muy denso (supercrítico)' : fase === 'mezcla' ? 'líquido y gas a la vez' : fase], ['Temperatura medida', `${fmt(Tm * ARGON.eps, 0)} K (${fmt(Tm * ARGON.eps - 273.15, 0)} °C)`], ['Presión medida', fmt(real, 1) + ' MPa'], ['Gas ideal (P = NkT/V)', fmt(ideal, 1) + ' MPa'], ['Volumen', `${fmt(v * ARGON.sigma ** 3 * 1e27, 0)} nm³ (${fmt(volumen(), 2)}×)`], ['Energía potencial', fmt(U * ARGON.eps * 1.380649e-23 * 1e21, 2) + ' ×10⁻²¹ J/átomo']];
    },
    grafica: {
      titulo: 'Rapidez de los átomos (m/s)', leyenda: [['Simulación', '#5fd0ff'], ['Maxwell-Boltzmann', '#ffd24a']],
      dibujar(g, w, h) {
        // Maxwell-Boltzmann 3D: cuántos átomos se esperan en cada barra
        const VM = 800, ancho = VM / hist.length, curva = v => { const a = 6.6335e-26 / (1.380649e-23 * Math.max(Tm * ARGON.eps, 1)); return 4 * Math.PI * (a / (2 * Math.PI)) ** 1.5 * v * v * Math.exp(-a * v * v / 2) * N * ancho; };
        const max = Math.max(...hist, curva(Math.sqrt(2 * 1.380649e-23 * Tm * ARGON.eps / 6.6335e-26)), 1) * 1.1, y = n => h - 14 - n / max * (h - 18);
        g.fillStyle = 'rgba(95,208,255,.55)'; hist.forEach((n, i) => g.fillRect(i / hist.length * w + 1, y(n), w / hist.length - 2, h - 14 - y(n)));
        g.strokeStyle = '#ffd24a'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, y(curva(x / w * VM))); g.stroke();
        g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; for (let v = 0; v < VM; v += 200) g.fillText(v, v / VM * w + 1, h - 2);
      }
    },
    presionar(ray) { if (!agarre(ray)) return false; if (!enPlano(ray, esc.camara)) return false; arr = { dy: piston.position.y - pt.y }; audio.efecto('clic'); return true; },
    mover(ray) { if (!arr || !enPlano(ray, esc.camara)) return; val.L = Math.round(lim((pt.y + arr.dy - BASE) / S, 5, 14) * 10) / 10; if (performance.now() - tUI > 120) { tUI = performance.now(); refrescar(); } },
    soltar() { if (!arr) return; arr = null; refrescar(); },
    sobre: ray => !!agarre(ray),
    tocar(ray) { if (agarre(ray)) return 'piston'; const h = ray.intersectObjects([at, lcd])[0]; if (h) return h.object === lcd ? 'placa' : 'particulas'; },
    tick(dt, t) {
      mot.userData.u.t.value = t; if (dt <= 0) return;
      mol.T = val.T / ARGON.eps; const pasos = lim(Math.round(dt * 300), 4, 6);
      for (let k = 0; k < pasos; k++) { mol.H += lim(val.L - mol.H, -.012, .012); mol.paso(.005); U += (mol.U - U) * .006; Tm += (mol.Tm - Tm) * .02; P += (mol.P - P) * .02; }
      if (fase === 'sólido' || fase === 'líquido') centrar(.025); // evita que el termostato haga volar el bloque entero
      const nueva = hallarFase(); if (nueva !== fase) { fase = nueva; if (t - tSon > 2) { tSon = t; audio.efecto('toque'); } }
      piston.position.y = BASE + mol.H * S;
      const vel = val.ver === 'velocidad'; hist.fill(0); const uv = Math.sqrt(ARGON.eps * 1.380649e-23 / 6.6335e-26);
      for (let i = 0; i < N; i++) {
        const j = i * 3, x = mol.x[j] * S, y = BASE + mol.x[j + 1] * S, z = mol.x[j + 2] * S; at.setMatrixAt(i, M.makeTranslation(x, y, z));
        const v = Math.hypot(mol.v[j], mol.v[j + 1], mol.v[j + 2]) * uv, b = Math.floor(v / 800 * hist.length); if (b < hist.length) hist[b]++;
        at.setColorAt(i, vel ? color(v / 650) : argon);
      }
      at.instanceMatrix.needsUpdate = true; at.instanceColor.needsUpdate = true; at.boundingSphere = null;
      // placa: escarcha azul en frío, incandescencia en caliente
      const caliente = suave(120, 400, val.T), frio = 1 - suave(20, 110, val.T);
      calor.emissive.setRGB(caliente * 2.2 + .01, caliente * caliente * .55 + frio * .05, frio * .2); luzPlaca.color.setRGB(mez(.2, 1, caliente > 0 ? 1 : 0), .35, mez(.1, 1, frio)); luzPlaca.intensity = caliente * 9 + frio * 1.2;
      const pr = lim(P * ARGON.P0 / 1e6 / PMAX, 0, 1.04); aguja.rotation.z += (mez(.75, -.75, pr) * Math.PI - aguja.rotation.z) * (1 - Math.exp(-dt * 8));
      tLcd -= dt; if (tLcd <= 0) { tLcd = .2; pintarLcd(); }
    }
  };
}
