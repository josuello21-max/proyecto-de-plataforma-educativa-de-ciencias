// Polímeros: una cadena átomo por átomo que crece, una muestra ampliada donde las cadenas se enredan y entrecruzan, y un objeto cotidiano sobre una placa térmica.
import { azar, lim, mez, suave, fmt, lienzo, matriz, unir, detallar, texturaPunto } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import * as P from '../modelos/polimeros.js';

const TINTE = { 'etileno': 0x35c9d8, 'cloruro de vinilo': 0x52d977, 'estireno': 0xf2a93c, 'ácido láctico': 0xb58cff };
const ATOMO = { C: [.17, 0x4a5262], H: [.105, 0xf2f5fa], Cl: [.205, 0x3fd857], O: [.165, 0xe8443a] };

// Unidades repetitivas en coordenadas locales: el eslabón principal avanza en +x. [elemento, x, y, z] y enlaces [i, j, doble]
function unidad(m) {
  const a = [], e = [], A = (el, x, y, z = 0) => a.push([el, x, y, z]) - 1, E = (i, j, d) => e.push([i, j, d]);
  const hache = (c, x, y, z) => E(c, A('H', x, y, z));
  if (m === 'ácido láctico') {
    const o = A('O', 0, -.14), c = A('C', .48, .14), k = A('C', .96, -.14); E(o, c); E(c, k);
    const me = A('C', .48, .68, .12); E(c, me); hache(me, .22, .88, .2); hache(me, .74, .88, .2); hache(me, .48, .74, .5); hache(c, .48, .1, .45);
    E(k, A('O', .96, -.65, .1), true);
    return { a, e, largo: 1.44, alto: 1.85, cola: k, cabeza: o };
  }
  const b = m === 'estireno' ? .64 : .5, c0 = A('C', 0, .15), c1 = A('C', b, -.15); E(c0, c1);
  hache(c0, 0, .48, .3); hache(c0, 0, .48, -.3);
  if (m === 'etileno') { hache(c1, b, -.48, .3); hache(c1, b, -.48, -.3); }
  else if (m === 'cloruro de vinilo') { E(c1, A('Cl', .5, -.62, .22)); hache(c1, .5, -.42, -.36); }
  else {
    hache(c1, b, -.12, -.46); const r = [];
    for (let i = 0; i < 6; i++) { const t = Math.PI / 2 - i * Math.PI / 3; r.push(A('C', b + Math.cos(t) * .3, -.93 + Math.sin(t) * .3, .08)); }
    E(c1, r[0]); for (let i = 0; i < 6; i++) E(r[i], r[(i + 1) % 6], i % 2 === 0);
    for (let i = 1; i < 6; i++) { const t = Math.PI / 2 - i * Math.PI / 3; hache(r[i], b + Math.cos(t) * .49, -.93 + Math.sin(t) * .5, .08); }
  }
  return { a, e, largo: 2 * b, alto: m === 'estireno' ? 2.35 : 1.6, cola: c1, cabeza: c0 };
}
function monomeroMol(m) {
  const u = unidad(m);
  if (m === 'ácido láctico') {
    const a = u.a.map(q => [...q]), e = u.e.map(q => [...q]), A = (el, x, y, z = 0) => a.push([el, x, y, z]) - 1;
    const h = A('H', -.34, -.4), oh = A('O', 1.38, .14), h2 = A('H', 1.7, -.04); e.push([0, h], [u.cola, oh], [oh, h2]); return { a, e };
  }
  const e = u.e.map(([i, j, d]) => i === u.cabeza && j === u.cola ? [i, j, true] : [i, j, d]); return { a: u.a.map(q => [...q]), e };
}

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const val = { monomero: 'etileno', n: 20, entrecruzar: 0, T: 25, estirar: 0 };
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .28; esc.bloom.strength = .26; esc.fin.uniforms.uVin.value = .65;

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...o });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sombra; padre.add(m); return m; };
  const cartel = (w, h, ancho, dibujar, padre = escena, opts = {}) => { const t = lienzo(w, h, () => { }), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: !opts.sinZ })); m.userData.pintar = (...a) => { const { g } = t.userData; g.clearRect(0, 0, w, h); dibujar(g, w, h, ...a); t.needsUpdate = true; }; padre.add(m); return m; };
  const acero = std(0xb9c3cd, { metalness: 1, roughness: .26 }), aceroO = std(0x39414c, { metalness: .85, roughness: .4 }), laton = std(0xcda04e, { metalness: 1, roughness: .28 }), negro = std(0x17191e, { roughness: .45, metalness: .35 }), madera = std(0x5a3418, { roughness: .5 });
  const nombre = () => P.MONOMEROS[val.monomero];
  const estado = () => P.estadoFisico(val.monomero, val.n, val.entrecruzar, val.T);

  // ═════════════ Pizarra con la molécula ═════════════
  const BY = 4.3, BZ = -1.55;
  const pizarra = cartel(1600, 500, 8.8, (g, w, h) => {
    const M = nombre(); g.fillStyle = '#101b26'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,190,230,.07)'; g.lineWidth = 2; for (let x = 0; x < w; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#fff'; g.font = '800 46px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText(M.polimero, 30, 62);
    g.textAlign = 'right'; g.fillStyle = '#' + TINTE[val.monomero].toString(16); g.font = '700 38px Figtree,sans-serif'; g.fillText((M.adicion ? 'n ' + M.formula + '  →  [' + M.rep + ']ₙ' : 'n ácido láctico  →  [' + M.rep + ']ₙ + agua'), w - 30, 60);
    g.textAlign = 'center'; g.fillStyle = '#b9cfee'; g.font = '700 32px Figtree,sans-serif'; g.fillText('monómero', 170, h - 78); g.fillText(M.n.toLowerCase(), 170, h - 40);
    g.fillStyle = '#fff'; g.font = '800 40px Figtree,sans-serif'; g.fillText(`n = ${val.n}   ·   ${fmt(P.masa(val.monomero, val.n), 0)} g/mol`, 930, h - 30);
    let x = w - 310; g.textAlign = 'left'; g.font = '700 30px Figtree,sans-serif';
    for (const el of ['C', 'H', ...(val.monomero === 'cloruro de vinilo' ? ['Cl'] : []), ...(val.monomero === 'ácido láctico' ? ['O'] : [])]) { g.fillStyle = '#' + ATOMO[el][1].toString(16).padStart(6, '0'); g.beginPath(); g.arc(x, h - 42, 15, 0, 7); g.fill(); g.strokeStyle = '#8fa5c4'; g.stroke(); g.fillStyle = '#fff'; g.fillText(el, x + 22, h - 31); x += 78; }
    g.strokeStyle = '#6d88ad'; g.lineWidth = 7; g.beginPath(); g.moveTo(300, 250); g.lineTo(356, 250); g.moveTo(336, 232); g.lineTo(360, 250); g.lineTo(336, 268); g.stroke();
  });
  pizarra.position.set(0, BY, BZ);
  for (const [w, h, x, y] of [[9.05, .14, 0, 1.44], [9.05, .14, 0, -1.44], [.14, 3.02, -4.46, 0], [.14, 3.02, 4.46, 0]]) pon(new THREE.BoxGeometry(w, h, .16), madera, x, BY + y, BZ);
  for (const x of [-4.1, 4.1]) pon(new THREE.CylinderGeometry(.07, .07, BY - 1.4, 16), acero, x, (BY - 1.4) / 2, BZ - .12);

  // Átomos y enlaces (instancias)
  const MAXA = 1000, MAXE = 1100;
  const geoA = new THREE.SphereGeometry(1, 14, 10), geoE = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const matA = new THREE.MeshPhysicalMaterial({ roughness: .24, clearcoat: .8, emissive: 0x0b0d12 }), matE = std(0xaebbd0, { metalness: .5, roughness: .35 });
  const inst = (geo, mat, n, sombra = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = sombra; escena.add(m); return m; };
  const atomos = inst(geoA, matA, MAXA), enlaces = inst(geoE, matE, MAXE);
  const mAt = inst(geoA, matA, 24), mEn = inst(geoE, matE, 30);
  const colorA = new THREE.Color();
  const Y = V(0, 1, 0), q = new THREE.Quaternion(), mt = new THREE.Matrix4(), s3 = V(), d3 = V(), p3 = V();
  function barra(im, i, a, b, r) { d3.subVectors(b, a); const L = d3.length(); q.setFromUnitVectors(Y, d3.divideScalar(L || 1)); mt.compose(p3.addVectors(a, b).multiplyScalar(.5), q, s3.set(r, L, r)); im.setMatrixAt(i, mt); }

  let cad = null; // geometría de la cadena protagonista
  function armarCadena() {
    const u = unidad(val.monomero), X0 = -2.45, ANCHO = 6.4, ALTO = 1.88, YC = BY + .01;
    let s = .95, porFila = 1, filas = 1;
    for (; s > .2; s -= .01) { porFila = Math.max(1, Math.floor(ANCHO / (u.largo * s))); filas = Math.ceil(val.n / porFila); if (filas * u.alto * s <= ALTO) break; }
    porFila = Math.min(porFila, val.n); filas = Math.ceil(val.n / porFila);
    const ancho = porFila * u.largo * s, x0 = X0 + (ANCHO - ancho) / 2;
    const pos = [], els = [], uni = [], ens = []; let base = 0, previa = -1;
    for (let k = 0; k < val.n; k++) {
      const f = Math.floor(k / porFila), c = k % porFila, inv = f % 2 === 1;
      const ox = inv ? x0 + ancho - c * u.largo * s - .04 : x0 + c * u.largo * s + .04, oy = YC + ((filas - 1) / 2 - f) * u.alto * s + (u.alto > 1.9 ? .35 * s : 0) - (val.monomero === 'ácido láctico' ? .15 * s : 0);
      for (const [el, x, y, z] of u.a) { pos.push(V(ox + (inv ? -x : x) * s, oy + y * s, BZ + .55 + z * s)); els.push(el); uni.push(k); }
      for (const [i, j, d] of u.e) ens.push([base + i, base + j, d, k]);
      if (previa >= 0) ens.push([previa, base + u.cabeza, false, k]);
      previa = base + u.cola; base += u.a.length;
    }
    cad = { s, pos, els, uni, ens, na: u.a.length };
    atomos.count = pos.length; els.forEach((el, i) => atomos.setColorAt(i, colorA.set(ATOMO[el][1]))); atomos.instanceColor.needsUpdate = true;
    enlaces.count = ens.reduce((t, e) => t + (e[2] ? 2 : 1), 0);
  }
  let vuelo = 1; // 0 → 1: la última unidad llega volando
  const MONO = V(-3.5, BY + .08, BZ + .65);
  let mono = null;
  function armarMonomero() {
    mono = monomeroMol(val.monomero);
    const cx = mono.a.reduce((t, a) => t + a[1], 0) / mono.a.length, cy = mono.a.reduce((t, a) => t + a[2], 0) / mono.a.length;
    mono.a.forEach(a => { a[1] -= cx; a[2] -= cy; });
    mAt.count = mono.a.length; mono.a.forEach((a, i) => mAt.setColorAt(i, colorA.set(ATOMO[a[0]][1]))); mAt.instanceColor.needsUpdate = true;
    mEn.count = mono.e.reduce((t, e) => t + (e[2] ? 2 : 1), 0);
  }
  const Vv = []; for (let i = 0; i < MAXA; i++) Vv.push(V());
  const a2 = V(), b2 = V(), OFF = V();
  function pintarMoleculas(t) {
    const calor = lim((val.T - P.tg(val.monomero, val.n, val.entrecruzar)) / 200, 0, 1), agita = (esc.quieto ? 0 : 1) * (estado() === 'rígido' ? .004 : .012 + calor * .05);
    const s = cad.s, nuevo = val.n - 1, k = suave(0, 1, vuelo);
    for (let i = 0; i < cad.pos.length; i++) {
      const u = cad.uni[i], v = Vv[i].copy(cad.pos[i]);
      v.x += Math.sin(t * 3 + u * 1.7) * agita * .6; v.y += Math.sin(t * 2.3 + u * .9) * agita; v.z += Math.cos(t * 2.7 + u * 1.3) * agita;
      if (u === nuevo && k < 1) { const li = i - (cad.pos.length - cad.na); OFF.set(MONO.x + (mono.a[li]?.[1] ?? 0) * .6, MONO.y + (mono.a[li]?.[2] ?? 0) * .6 + Math.sin(k * Math.PI) * .5, MONO.z); v.lerpVectors(OFF, v, k); }
      mt.makeScale(1, 1, 1).setPosition(v); mt.scale(s3.setScalar(ATOMO[cad.els[i]][0] * s * 1.12)); mt.setPosition(v); atomos.setMatrixAt(i, mt);
    }
    let e = 0; const r = .05 * s;
    for (const [i, j, d, u] of cad.ens) {
      const oculto = u === nuevo && k < .9 && Vv[i].distanceTo(Vv[j]) > s * 1.2;
      if (d) for (const o of [-1, 1]) { a2.copy(Vv[i]); b2.copy(Vv[j]); a2.z += o * .075 * s; b2.z += o * .075 * s; barra(enlaces, e++, a2, b2, oculto ? 0 : r * .7); }
      else barra(enlaces, e++, Vv[i], Vv[j], oculto ? 0 : r);
    }
    atomos.instanceMatrix.needsUpdate = enlaces.instanceMatrix.needsUpdate = true;
    // monómero flotante
    const g = esc.quieto ? 0 : Math.sin(t * .7) * .45, cg = Math.cos(g), sg = Math.sin(g), sm = .62;
    const pm = mono.a.map(([, x, y, z], i) => Vv[MAXA - 30 + i].set(MONO.x + (x * cg + z * sg) * sm, MONO.y + y * sm + (esc.quieto ? 0 : Math.sin(t * 1.3) * .04), MONO.z + (z * cg - x * sg) * sm));
    pm.forEach((v, i) => { mt.makeScale(1, 1, 1).setPosition(v); mt.scale(s3.setScalar(ATOMO[mono.a[i][0]][0] * sm * 1.15)); mt.setPosition(v); mAt.setMatrixAt(i, mt); });
    let m = 0; for (const [i, j, d] of mono.e) { if (d) for (const o of [-1, 1]) { a2.copy(pm[i]); b2.copy(pm[j]); a2.y += o * .04; b2.y += o * .04; barra(mEn, m++, a2, b2, .022); } else barra(mEn, m++, pm[i], pm[j], .03); }
    mAt.instanceMatrix.needsUpdate = mEn.instanceMatrix.needsUpdate = true;
  }

  // ═════════════ Muestra del material ampliada ═════════════
  const MX = -2.15, MY = 1.42, MZ = .5, K = 1.04;
  const cubo = new THREE.Group(); cubo.position.set(MX, MY, MZ); cubo.rotation.y = .22; escena.add(cubo);
  pon(torno([[0, 0], [1.2, 0], [1.3, .06], [1.18, .2], [0, .2]], 64), negro, MX, 0, MZ); pon(new THREE.CylinderGeometry(.14, .2, .42, 24), laton, MX, .36, MZ);
  const pared = new THREE.Group(); cubo.add(pared);
  const cris = pon(new THREE.BoxGeometry(2.3, 1.86, 1.86), vidrio(0xcfeaff, .05), 0, 0, 0, pared, false); cris.renderOrder = 6;
  const fondoC = pon(new THREE.PlaneGeometry(2.3, 1.86), new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: .84 }), 0, 0, -.94, pared, false);
  const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.3, 1.86, 1.86)), new THREE.LineBasicMaterial({ color: 0xe8c673 })); pared.add(aristas);
  const etCubo = cartel(640, 120, 2.2, (g, w, h) => { g.fillStyle = 'rgba(8,16,28,.9)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 50); g.fill(); g.fillStyle = '#fff'; g.font = '700 42px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('Muestra ampliada', w / 2, 52); g.fillStyle = '#b9cfee'; g.font = '600 34px Figtree,sans-serif'; const m = red.moleculas; g.fillText(`${red.nCadenas} cadenas · ${m === 1 ? '1 sola molécula' : m + ' moléculas'}`, w / 2, 96, w - 30); });
  etCubo.position.set(MX + .2, .31, MZ + 1.35); etCubo.rotation.x = -.3;
  const NB = 260, cuentas = new THREE.InstancedMesh(new THREE.SphereGeometry(.052, 10, 8), new THREE.MeshStandardMaterial({ roughness: .3, emissive: 0xffffff, emissiveIntensity: .2 }), NB); cuentas.frustumCulled = false; cubo.add(cuentas);
  cuentas.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor.rgb;\n#elif defined(USE_INSTANCING_COLOR)\ntotalEmissiveRadiance*=vColor.rgb;\n#endif'); };
  const hilos = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshStandardMaterial({ roughness: .35, emissive: 0x111111 }), NB); hilos.frustumCulled = false; cubo.add(hilos);
  const oro = new THREE.MeshStandardMaterial({ color: 0xffd25a, metalness: .6, roughness: .3, emissive: 0xffa800, emissiveIntensity: .7 });
  const puentes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), oro, 130), nudos = new THREE.InstancedMesh(new THREE.SphereGeometry(.058, 10, 8), oro, 260); puentes.frustumCulled = nudos.frustumCulled = false; cubo.add(puentes, nudos);
  let red = null, cent = [];
  function armarRed() {
    red = P.muestra(val.n, val.entrecruzar);
    const base = new THREE.Color(TINTE[val.monomero]), tonos = Array.from({ length: red.nCadenas }, (_, i) => { const c = base.clone(), h = {}; c.getHSL(h); return c.setHSL((h.h + ((i * .618) % 1 - .5) * .16 + 1) % 1, h.s, lim(h.l + ((i * .377) % 1 - .5) * .42, .22, .82)); });
    cuentas.count = red.pos.length; red.pos.forEach((_, i) => cuentas.setColorAt(i, tonos[red.cadena[i]])); cuentas.instanceColor.needsUpdate = true;
    let h = 0; for (let i = 1; i < red.pos.length; i++) if (red.cadena[i] === red.cadena[i - 1]) hilos.setColorAt(h++, tonos[red.cadena[i]]); hilos.count = h; if (hilos.instanceColor) hilos.instanceColor.needsUpdate = true;
    puentes.count = red.enlaces.length; nudos.count = red.enlaces.length * 2;
    cent = Array.from({ length: red.nCadenas }, () => [0, 0, 0, 0]); red.pos.forEach((p, i) => { const c = cent[red.cadena[i]]; c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; c[3]++; }); cent.forEach(c => { c[0] /= c[3]; c[1] /= c[3]; c[2] /= c[3]; });
    etCubo.userData.pintar();
  }
  const bead = Array.from({ length: NB }, () => V()); let largoV = 0, mov = 0, deriva = 0;
  function pintarRed(t, dt) {
    const e = estado(), Tg = P.tg(val.monomero, val.n, val.entrecruzar), calor = lim((val.T - Tg) / 220, 0, 1);
    const amp = esc.quieto ? 0 : e === 'rígido' ? .004 : e === 'fundido' ? .06 : .018 + calor * .022;
    mov += dt * (e === 'rígido' ? .5 : e === 'fundido' ? 5 : 2 + calor * 3); deriva += ((e === 'fundido' ? 1 : 0) - deriva) * Math.min(1, dt * 1.2);
    const L = 1 + largoV * .55, T = 1 / Math.sqrt(L), alinea = lim(largoV, 0, 1) * (val.entrecruzar >= P.ENTRE_MIN ? .35 : .65);
    pared.scale.set(L, T, T); fondoC.position.z = -.94;
    for (let i = 0; i < red.pos.length; i++) {
      const p = red.pos[i], ci = red.cadena[i], c = cent[ci];
      const x = p[0] + alinea * (p[0] - c[0]) * .35, y = mez(p[1], c[1] + (p[1] - c[1]) * .25, alinea), z = mez(p[2], c[2] + (p[2] - c[2]) * .25, alinea);
      // al fundirse, cada cadena resbala por su cuenta
      const dx = deriva * Math.sin(mov * .11 + ci * 2.4) * .16, dy = deriva * (Math.sin(mov * .09 + ci * 1.3) * .14 - .16), dz = deriva * Math.cos(mov * .1 + ci) * .12;
      bead[i].set(lim(x + dx + Math.sin(mov + i * .8) * amp, -1.06, 1.06) * K * L, lim(y + dy + Math.cos(mov * 1.2 + i * .6) * amp, -.86, .86) * K * T, lim(z + dz + Math.sin(mov * .9 + i * 1.1) * amp, -.86, .86) * K * T);
      mt.makeTranslation(bead[i].x, bead[i].y, bead[i].z); cuentas.setMatrixAt(i, mt);
    }
    let h = 0; for (let i = 1; i < red.pos.length; i++) if (red.cadena[i] === red.cadena[i - 1]) barra(hilos, h++, bead[i - 1], bead[i], .027);
    red.enlaces.forEach(([i, j], k) => { barra(puentes, k, bead[i], bead[j], .029); mt.makeTranslation(bead[i].x, bead[i].y, bead[i].z); nudos.setMatrixAt(k * 2, mt); mt.makeTranslation(bead[j].x, bead[j].y, bead[j].z); nudos.setMatrixAt(k * 2 + 1, mt); });
    cuentas.instanceMatrix.needsUpdate = hilos.instanceMatrix.needsUpdate = puentes.instanceMatrix.needsUpdate = nudos.instanceMatrix.needsUpdate = true;
  }

  // ═════════════ Objeto cotidiano sobre la placa térmica ═════════════
  const OX = 2.2, OZ = .75, Y0 = .42;
  pon(new THREE.BoxGeometry(2.5, .3, 1.9), std(0xd8dde3, { metalness: .4, roughness: .35 }), OX, .17, OZ);
  const resist = std(0x2a2c30, { metalness: .8, roughness: .35, emissive: 0xff3a08, emissiveIntensity: 0 });
  pon(new THREE.CylinderGeometry(.86, .9, .08, 64), resist, OX, .36, OZ);
  for (const r of [.3, .52, .74]) pon(new THREE.TorusGeometry(r, .016, 8, 72).rotateX(Math.PI / 2), std(0x111214, { emissive: 0xff5a10, emissiveIntensity: 0 }), OX, .405, OZ).userData.anillo = 1;
  const anillos = escena.children.filter(o => o.userData.anillo);
  const visorT = cartel(384, 128, .92, (g, w, h) => { g.fillStyle = '#0b1218'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 20); g.fill(); g.fillStyle = val.T > 90 ? '#ff8a4a' : val.T < 0 ? '#7fd0ff' : '#7dffa8'; g.font = '800 70px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText(fmt(val.T, 0) + ' °C', w / 2, 88); });
  visorT.position.set(OX, .17, OZ + .956);
  const glowP = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xff6a20, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glowP.position.set(OX, .55, OZ); glowP.scale.set(2.8, 1.1, 1); escena.add(glowP);
  const escarcha = polvo(90, [2, 2.2, 1.6], 0xd8f2ff, .045, 0); escarcha.position.set(OX, .4, OZ); escena.add(escarcha);
  const humo = Array.from({ length: 10 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), color: 0xcfd6dc, transparent: true, opacity: 0, depthWrite: false })); escena.add(s); return s; });
  // pinzas que estiran
  pon(new THREE.CylinderGeometry(.06, .06, 3.1, 16), acero, OX + 1.15, 1.55, OZ - .55); pon(new THREE.CylinderGeometry(.18, .22, .1, 24), negro, OX + 1.15, .35, OZ - .55);
  const pinza = new THREE.Group(); escena.add(pinza);
  pon(new THREE.BoxGeometry(1.2, .09, .09), aceroO, .58, 0, -.55, pinza); pon(new THREE.BoxGeometry(.09, .09, .6), aceroO, 0, 0, -.28, pinza); pon(new THREE.BoxGeometry(.5, .14, .2), laton, 0, 0, .01, pinza);
  pon(new THREE.CylinderGeometry(.11, .11, .2, 20), negro, 1.15, 0, -.55, pinza);

  const PERFIL = {
    'etileno': [[0, 0], [.5, 0], [.57, .06], [.57, .36], [.54, .42], [.57, .48], [.57, 1.02], [.5, 1.2], [.22, 1.4], [.17, 1.46], [.17, 1.6], [.2, 1.61], [.2, 1.72], [0, 1.72]],
    'cloruro de vinilo': [[.34, 0], [.56, 0], [.56, .22], [.46, .25], [.46, 1.45], [.56, 1.48], [.56, 1.72], [.34, 1.72], [.34, 0]],
    'estireno': [[0, 0], [.38, 0], [.4, .05], [.55, 1.22], [.57, 1.25], [.55, 1.28], [.59, 1.55], [.66, 1.6], [.64, 1.66], [.57, 1.62], [.52, 1.56], [.37, .09], [0, .09]],
    'ácido láctico': [[0, 0], [.4, 0], [.42, .05], [.64, 1.52], [.69, 1.57], [.68, 1.64], [.62, 1.62], [.59, 1.55], [.38, .09], [0, .09]]
  };
  const matObj = {
    'etileno': new THREE.MeshPhysicalMaterial({ color: 0xd4ecf4, roughness: .38, clearcoat: .6, transparent: true, opacity: .8, side: THREE.DoubleSide, emissive: 0x18262c }),
    'cloruro de vinilo': new THREE.MeshPhysicalMaterial({ color: 0x8d99a6, roughness: .34, clearcoat: .5, side: THREE.DoubleSide }),
    'estireno': new THREE.MeshPhysicalMaterial({ color: 0xf6f4ee, roughness: .42, clearcoat: .3, side: THREE.DoubleSide, emissive: 0x161614 }),
    'ácido láctico': new THREE.MeshPhysicalMaterial({ color: 0xc9eac4, roughness: .12, clearcoat: 1, transparent: true, opacity: .68, side: THREE.DoubleSide, emissive: 0x0c1c0c })
  };
  const objeto = new THREE.Group(); objeto.position.set(OX, Y0, OZ); escena.add(objeto);
  let partes = [], alto = 1.7;
  const jag = a => .11 * Math.sin(a * 5) + .07 * Math.sin(a * 11 + 1);
  function armarObjeto() {
    for (const o of partes) { objeto.remove(o.m); o.m.geometry.dispose(); }
    const pts = PERFIL[val.monomero]; alto = Math.max(...pts.map(p => p[1])); const corte = alto * .55;
    // densificar el perfil y partirlo en dos mitades con borde irregular
    const fino = []; for (let i = 0; i < pts.length - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(r1 - r0, y1 - y0) / .05)); for (let k = 0; k < n; k++) fino.push([mez(r0, r1, k / n), mez(y0, y1, k / n)]); } fino.push(pts.at(-1));
    const geo = new THREE.LatheGeometry(fino.map(p => new THREE.Vector2(...p)), 72), idx = geo.index.array, pos = geo.attributes.position;
    const abajo = [], arriba = [];
    for (let i = 0; i < idx.length; i += 3) { let y = 0, a = 0; for (let k = 0; k < 3; k++) y += pos.getY(idx[i + k]) / 3; const j = idx[i]; a = Math.atan2(pos.getX(j), pos.getZ(j)); (y > corte + jag(a) ? arriba : abajo).push(idx[i], idx[i + 1], idx[i + 2]); }
    partes = [abajo, arriba].map((tri, k) => { const g = geo.clone(); g.setIndex(tri); const m = new THREE.Mesh(g, matObj[val.monomero]); m.castShadow = m.receiveShadow = true; m.renderOrder = 2; objeto.add(m); return { m, base: Float32Array.from(pos.array), k }; });
    // detalles propios
    if (val.monomero === 'etileno') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.215, .215, .14, 32, 6), std(0x1f7fd6, { roughness: .35 })); t.geometry.translate(0, 1.76, 0); partes.push({ m: t, base: Float32Array.from(t.geometry.attributes.position.array), k: 1 }); t.castShadow = true; objeto.add(t); }
    if (val.monomero !== 'cloruro de vinilo') {
      const y = { etileno: .74, estireno: .7, 'ácido láctico': .85 }[val.monomero], r = { etileno: .578, estireno: .485, 'ácido láctico': .541 }[val.monomero], dr = { etileno: 0, estireno: .023, 'ácido láctico': .027 }[val.monomero];
      const tx = lienzo(1024, 160, (g, w, h) => { g.fillStyle = { etileno: '#1f7fd6', estireno: '#d8453a', 'ácido láctico': '#2f9a4a' }[val.monomero]; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 54px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = { etileno: 'AGUA  ♺ 2 HDPE', estireno: '♺ 6 PS', 'ácido láctico': '❧ PLA ♺ 7' }[val.monomero]; g.fillText(t, w * .25, h / 2); g.fillText(t, w * .75, h / 2); });
      const e = new THREE.Mesh(new THREE.CylinderGeometry(r + dr + .006, r - dr + .006, .36, 72, 10, true, -Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: .5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .12 })); e.geometry.translate(0, y, 0); objeto.add(e); e.renderOrder = 3;
      partes.push({ m: e, base: Float32Array.from(e.geometry.attributes.position.array), k: 0 });
    }
    deforma = '';
  }
  let deforma = '', fund = 0, rotaV = 0, quedaV = 0;
  // lo que se funde o se rompe no se arregla solo: hace falta otra pieza (cambiar monómero, largo o entrecruces)
  let fundida = false, rota = false;
  function nuevaPieza() { quedaV = largoV = fund = rotaV = 0; fundida = rota = false; val.estirar = 0; deforma = ''; }
  function pintarObjeto(t, dt) {
    const est = P.estiramiento(val.monomero, val.n, val.entrecruzar, val.T, val.estirar), e = estado(), k = Math.min(1, dt * 3);
    // lo que ya se deformó no vuelve solo (salvo que sea elástico)
    if (e === 'fundido') quedaV = Math.max(quedaV, est.queda * .6); else if (est.queda > quedaV) quedaV = est.queda; else if (P.elastico(val.monomero, val.n, val.entrecruzar, val.T)) quedaV += -quedaV * k;
    if (val.estirar > .001 || e === 'fundido') largoV += (Math.max(est.largo, quedaV) - largoV) * k; else largoV += (quedaV - largoV) * Math.min(1, dt * 5);
    fund += ((e === 'fundido' || fundida ? 1 : 0) - fund) * Math.min(1, dt * 1.1); rotaV += ((rota ? 1 : 0) - rotaV) * Math.min(1, dt * 7);
    const blando = e === 'flexible' ? lim(1 - P.rigidez(val.monomero, val.n, val.entrecruzar, val.T) + (P.elastico(val.monomero, val.n, val.entrecruzar, val.T) ? .1 : -.15), 0, 1) : 0;
    const vaiven = esc.quieto ? 0 : Math.sin(t * 2.2) * .07 * blando * (1 - lim(val.estirar * 4, 0, 1));
    const largo = largoV * (1 - fund), clave = [fund.toFixed(3), largo.toFixed(3), rotaV.toFixed(3), vaiven.toFixed(3), blando.toFixed(2)].join();
    const H = alto * (1 + largo * .6) * (1 - fund * .84);
    pinza.visible = val.estirar > .001 && fund < .3; const alturaPinza = val.estirar > .001 && fund < .3 ? Y0 + H - .1 + rotaV * .25 : Y0 + alto + .55 + fund * .1;
    pinza.position.y += (alturaPinza - pinza.position.y) * Math.min(1, dt * 9); pinza.position.x = OX; pinza.position.z = OZ;
    const tc = matObj[val.monomero]; tc.emissive.setRGB(.05 * fund + lim((val.T - 120) / 200, 0, 1) * .12, .03 * fund, .02);
    if (clave === deforma) return; deforma = clave;
    for (const o of partes) {
      const p = o.m.geometry.attributes.position, b = o.base;
      for (let i = 0; i < p.count; i++) {
        let x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2]; const u = y / alto, a = Math.atan2(x, z);
        const cintura = 1 - largo * .34 * Math.sin(Math.PI * lim(u, 0, 1)), panza = 1 + blando * .07 * Math.sin(Math.PI * lim(u * 1.3, 0, 1));
        const charco = 1 + fund * (.82 * (1 - u) * (1 - u) + .22 + .22 * Math.sin(a * 3 + 1) + .12 * Math.sin(a * 7));
        x *= cintura * panza * charco; z *= cintura * panza * charco;
        x += vaiven * u * u + fund * .14 * u;
        y = y * (1 + largo * .6 - blando * .05 * (1 - largo)) * (1 - fund * (.84 + .07 * Math.sin(a * 2 + u * 9)));
        if (o.k === 1 && rotaV > .001) { const dx = x, dy = y - alto * .55; const c = Math.cos(-.22 * rotaV), s = Math.sin(-.22 * rotaV); x = dx * c - dy * s + .16 * rotaV; y = alto * .55 + dx * s + dy * c + .2 * rotaV; }
        p.setXYZ(i, x, Math.max(0, y), z);
      }
      p.needsUpdate = true; o.m.geometry.computeVertexNormals(); o.m.geometry.boundingSphere = null;
    }
  }

  // caja de datos junto al objeto
  const ficha = cartel(520, 300, 1.75, (g, w, h) => {
    const e = estado(), c = { 'rígido': '#8fc8ff', 'flexible': '#7dffa0', 'fundido': '#ff9a5a' }[e];
    g.fillStyle = 'rgba(8,16,28,.92)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); g.strokeStyle = c; g.lineWidth = 5; g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 42px Figtree,sans-serif'; g.fillText(nombre().objeto + ' de ' + nombre().sigla, w / 2, 62, w - 30);
    g.fillStyle = c; g.font = '800 66px Figtree,sans-serif'; g.fillText(e.toUpperCase(), w / 2, 142);
    g.fillStyle = '#cfe0f8'; g.font = '600 34px Figtree,sans-serif'; g.fillText(rota ? 'se rompió: es frágil' : fundida && e !== 'fundido' ? 'se enfrió con otra forma' : val.entrecruzar >= P.ENTRE_MIN ? (P.elastico(val.monomero, val.n, val.entrecruzar, val.T) ? 'elástico: recupera su forma' : 'entrecruzado: no se funde') : 'Tg ≈ ' + fmt(P.tg(val.monomero, val.n, val.entrecruzar), 0) + ' °C', w / 2, 204, w - 30);
    g.fillStyle = P.biodegradable(val.monomero, val.entrecruzar) ? '#7dffa0' : '#ffb59a'; g.fillText(P.biodegradable(val.monomero, val.entrecruzar) ? 'compostable en planta industrial' : 'no es biodegradable', w / 2, 260, w - 30);
  });
  ficha.position.set(3.95, 1.78, .45); ficha.rotation.y = -.3;

  const motas = polvo(100, [12, 6, 5], 0xffe9c0, .016, .35); escena.add(motas);

  // ═════════════ Estado, controles y cámaras ═════════════
  const vistos = new Set(); const unaVez = (k, t, s = 5) => { if (!vistos.has(k)) { vistos.add(k); avisar(t, s); } };
  function todoCadena() { armarCadena(); pizarra.userData.pintar(); }
  function todoTexto() { ficha.userData.pintar(); visorT.userData.pintar(); }
  let antes = estado();
  function avisaEstado() {
    const e = estado(); if (e === antes) return; antes = e;
    audio.tono?.(e === 'fundido' ? 220 : e === 'rígido' ? 880 : 520, { d: .3, v: .08, hasta: e === 'fundido' ? 130 : e === 'rígido' ? 990 : 620 });
  }
  function unirUno() {
    if (val.n >= P.N_MAX) { avisar('La cadena del modelo llega hasta 60 monómeros. Las reales tienen miles.'); audio.efecto('error'); return; }
    val.n++; nuevaPieza(); vuelo = esc.quieto ? 1 : 0; todoCadena(); armarRed(); todoTexto(); avisaEstado();
    audio.tono?.(300 + val.n * 9, { d: .16, v: .1, hasta: 460 + val.n * 9 }); audio.efecto('clic');
    unaVez('unir', val.monomero === 'ácido láctico' ? 'Cada unión suelta una molécula de agua: es una polimerización por condensación.' : 'El doble enlace del monómero se abre y forma dos enlaces sencillos con sus vecinos.', 5);
  }
  function poner(k, v) {
    if (k === 'unir') { unirUno(); refrescar(); return false; }
    if (!(k in val)) return false;
    if (k === 'monomero') { if (!P.MONOMEROS[v]) return false; val.monomero = v; nuevaPieza(); vuelo = 1; armarMonomero(); armarObjeto(); todoCadena(); armarRed(); audio.efecto('toque'); }
    else if (k === 'n') { val.n = lim(Math.round(v), P.N_MIN, P.N_MAX); nuevaPieza(); vuelo = 1; todoCadena(); armarRed(); }
    else if (k === 'entrecruzar') { const x = lim(v, 0, 1); if (x >= P.ENTRE_MIN && val.entrecruzar < P.ENTRE_MIN) { audio.efecto('chispa'); unaVez('x', 'Los puentes dorados atan unas cadenas con otras: ya no pueden resbalar ni fundirse.'); } val.entrecruzar = x; nuevaPieza(); armarRed(); }
    else if (k === 'T') {
      val.T = lim(v, -50, 200);
      if (estado() === 'fundido') fundida = true;
      else if (fundida) unaVez('frio', 'Se enfrió con la forma del charco: un termoplástico se puede volver a moldear. Elige el monómero para una pieza nueva.', 6);
    }
    else if (k === 'estirar') {
      const x = lim(v, 0, 1), est = P.estiramiento(val.monomero, val.n, val.entrecruzar, val.T, x);
      if (est.rota && !rota) { rota = true; audio.efecto('error'); audio.golpe?.({ f: 1500, d: .2, v: .4 }); avisar(estado() === 'rígido' ? '¡Se rompió! Por debajo de Tg el material es rígido y frágil.' : '¡Se rompió! Con tantos entrecruces el material ya no cede.'); }
      else if (x > val.estirar + .1) audio.efecto('compuerta');
      val.estirar = x; if (estado() === 'flexible') quedaV = Math.max(quedaV, est.queda);
    } else return false;
    todoTexto(); avisaEstado(); return false;
  }

  armarMonomero(); armarCadena(); armarRed(); armarObjeto(); pizarra.userData.pintar(); todoTexto();
  pinza.position.set(OX, Y0 + alto + .55, OZ); pintarMoleculas(0); pintarRed(0, 0); pintarObjeto(0, 1);

  const GR = { titulo: 'Rigidez según la temperatura', leyenda: [['sin entrecruzar', '#8fb4e8'], ['tu material', '#7dffa0']], dibujar(g, w, h) {
    const x = T => 26 + (T + 50) / 250 * (w - 34), y = r => h - 20 - r * (h - 32);
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(26, 6); g.lineTo(26, h - 20); g.lineTo(w - 8, h - 20); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '10px Figtree,sans-serif'; g.textAlign = 'center'; for (const T of [-50, 0, 50, 100, 150, 200]) g.fillText(T + '°', lim(x(T), 36, w - 14), h - 6);
    for (const [xx, col, an] of [[0, '#8fb4e8', 1.5], [val.entrecruzar, '#7dffa0', 2.5]]) { g.strokeStyle = col; g.lineWidth = an; g.beginPath(); for (let T = -50; T <= 200; T += 2) g.lineTo(x(T), y(P.rigidez(val.monomero, val.n, xx, T))); g.stroke(); }
    const Tg = P.tg(val.monomero, val.n, val.entrecruzar); if (Tg > -50) { g.setLineDash([4, 3]); g.strokeStyle = '#ffd45e'; g.lineWidth = 1; g.beginPath(); g.moveTo(x(Tg), 8); g.lineTo(x(Tg), h - 20); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd45e'; g.fillText('Tg', x(Tg) + 9, 14); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x(val.T), y(P.rigidez(val.monomero, val.n, val.entrecruzar, val.T)), 4.5, 0, 7); g.fill();
  } };
  const PUNTOS = [
    { id: 'monomero', n: 'Monómero', p: [MONO.x, MONO.y + .62, MONO.z], cam: 'molecula' }, { id: 'cadena', n: 'Cadena', p: [.75, BY + .95, BZ + .6], cam: 'molecula' },
    { id: 'entrecruce', n: 'Cadenas y entrecruces', p: [MX, MY + 1.1, MZ + .6], cam: 'material' }, { id: 'objeto', n: 'Objeto cotidiano', p: [OX - .55, 1.65, OZ + .5], cam: 'objeto' }
  ];
  const pant = V(); let t0 = null;
  return {
    ambiente: 'laboratorio', valores: val, puntos: PUNTOS, grafica: GR,
    camaras: {
      inicio: { pos: [.45, 4.1, 11.1], mira: [.25, 2.65, -.2], fov: 40, ampMax: 2.4 },
      molecula: { pos: [.1, BY + .15, 7.6], mira: [0, BY - .05, BZ], fov: 40, ampMax: 2.4 },
      material: { pos: [MX + .9, 2.6, 5.9], mira: [MX, 1.28, MZ], fov: 38 },
      objeto: { pos: [OX + .3, 2.5, 6.3], mira: [OX + .55, 1.35, OZ], fov: 40 }
    },
    controles: [
      { id: 'monomero', t: 'o', n: 'Monómero', op: Object.entries(P.MONOMEROS).map(([k, m]) => [k, m.n]) },
      { id: 'unir', t: 'b', n: 'Unir otro monómero', pri: true },
      { id: 'n', t: 'r', n: 'Monómeros por cadena', min: P.N_MIN, max: P.N_MAX, paso: 1, d: 0 },
      { id: 'entrecruzar', t: 'r', n: 'Entrecruzamiento', min: 0, max: 1, paso: .05, pct: 1 },
      { id: 'T', t: 'r', n: 'Temperatura', min: -50, max: 200, paso: 5, u: '°C', d: 0 },
      { id: 'estirar', t: 'r', n: 'Estirar', min: 0, max: 1, paso: .05, pct: 1 }
    ],
    poner,
    estado: () => {
      const e = estado(), est = P.estiramiento(val.monomero, val.n, val.entrecruzar, val.T, val.estirar);
      return { ...val, masa: P.masa(val.monomero, val.n), estado: e, Tg: P.tg(val.monomero, val.n, val.entrecruzar), Tf: P.tf(val.monomero, val.n), biodegradable: P.biodegradable(val.monomero, val.entrecruzar), elastico: P.elastico(val.monomero, val.n, val.entrecruzar, val.T), cadenas: red.moleculas, rota, fundida, deformacion: Math.max(est.queda, quedaV) };
    },
    lecturas() {
      return [['Polímero', nombre().sigla], ['Masa molar de la cadena', fmt(P.masa(val.monomero, val.n), 0) + ' g/mol'], ['Estado', estado()], ['Transición vítrea (Tg)', '≈ ' + fmt(P.tg(val.monomero, val.n, val.entrecruzar), 0) + ' °C'], ['Funde o fluye', val.entrecruzar >= P.ENTRE_MIN ? 'no se funde' : '≈ ' + fmt(P.tf(val.monomero, val.n), 0) + ' °C'], ['Moléculas en la muestra', String(red.moleculas)], ['Biodegradable', P.biodegradable(val.monomero, val.entrecruzar) ? 'sí (compostaje industrial)' : 'no']];
    },
    tocar(r) {
      let m = .7, id; for (const q of PUNTOS) { const d = r.ray.distanceToPoint(pant.set(...q.p)); if (d < m) { m = d; id = q.id; } }
      if (r.ray.distanceToPoint(pant.set(MONO.x, MONO.y, MONO.z)) < .8) { unirUno(); refrescar(); return 'monomero'; }
      if (r.ray.distanceToPoint(pant.set(MX, MY, MZ)) < 1.1) return 'entrecruce'; if (r.ray.distanceToPoint(pant.set(OX, 1.3, OZ)) < 1) return 'objeto';
      return id;
    },
    tick(dt, t) {
      t0 ??= t; if (t - t0 > 1.5) unaVez('intro', 'Átomos enormemente ampliados. En la muestra, cada bolita es un eslabón y las cadenas reales son miles de veces más largas.', 6);
      motas.userData.u.t.value = t; if (vuelo < 1) vuelo = Math.min(1, vuelo + dt * 1.3);
      // en pantallas verticales la ficha sube encima del objeto para no salirse
      if (esc.w < esc.h) { ficha.position.set(OX + .15, 2.5, .5); ficha.rotation.y = 0; } else { ficha.position.set(3.95, 1.78, .45); ficha.rotation.y = -.3; }
      pintarObjeto(t, dt); pintarMoleculas(t); pintarRed(t, dt);
      const caliente = lim((val.T - 40) / 160, 0, 1), frio = lim((10 - val.T) / 60, 0, 1);
      resist.emissiveIntensity = caliente * 1.5; anillos.forEach(a => a.material.emissiveIntensity = caliente * 3.2); glowP.material.opacity = caliente * .42;
      escarcha.userData.u.a.value = frio * .9; escarcha.userData.u.t.value = t * .6;
      const vapor = lim((val.T - 140) / 60, 0, 1) * (esc.quieto ? 0 : 1);
      humo.forEach((s, i) => { const u = (t * .25 + i / humo.length) % 1; s.position.set(OX + Math.sin(i * 7 + t) * .35 * u + Math.cos(i * 3) * .4, .6 + u * 1.7, OZ + Math.cos(i * 5) * .4); s.scale.setScalar(.25 + u * .8); s.material.opacity = vapor * .14 * Math.sin(u * Math.PI); });
    }
  };
}
