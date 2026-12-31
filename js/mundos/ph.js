// Titulación ácido-base: bureta, gotas, agitador magnético, indicadores y la curva de pH que se dibuja sola.
import { lim, mez, fmt, lienzo, matriz, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { pH, INDIC } from '../modelos/quimica.js';

const KA = 1.75e-5, FIN = 50, BASE = .48, Y0 = 7.05, YF = 3.85; // Y0: marca 0 mL, YF: marca 50 mL
const nivelBureta = Vb => Y0 - (Y0 - YF) * Vb / FIN;
// Radio interior del erlenmeyer según la altura (unidades de escena)
const radio = y => y < .1 ? .94 + Math.sqrt(Math.max(0, y) / .1) * .08 : mez(1.02, .33, lim((y - .1) / 1.75, 0, 1));
const VOL = [0]; for (let i = 1; i <= 190; i++) VOL.push(VOL[i - 1] + Math.PI * radio((i - .5) * .01) ** 2 * .01);
const alturaDe = v => { let i = 1; while (i < VOL.length - 1 && VOL[i] < v) i++; return (i - 1 + (v - VOL[i - 1]) / (VOL[i] - VOL[i - 1])) * .01; };

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  laboratorio(esc, escena); esc.dof.uniforms.uAp.value = .85; esc.bloom.strength = .26;
  const val = { acido: 'fuerte', indicador: 'azul', caudal: .5, abrir: false };
  let Vb = 0;
  const calcular = v => pH({ Vb: v, Ka: val.acido === 'debil' ? KA : Infinity });
  let ph = calcular(0), cache = [];
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const acero = new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 1, roughness: .28 }), hierro = new THREE.MeshPhysicalMaterial({ color: 0x2a2e33, metalness: .6, roughness: .5, clearcoat: .3 }), blanco = new THREE.MeshPhysicalMaterial({ color: 0xece9df, roughness: .3, clearcoat: .7 }), ptfe = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, roughness: .4, clearcoat: .4 });
  const pon = (geo, mat, x = 0, y = 0, z = 0, padre = escena) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
  const barra = (a, b, r, mat) => { const d = b.clone().sub(a), m = pon(new THREE.CylinderGeometry(r, r, d.length(), 16), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const cable = (puntos, r, mat) => pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => V(...p))), 60, r, 8), mat);
  const panel = (w, h, ancho, alto, dibujar, luz = false) => { const t = lienzo(w, h, dibujar), m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), luz ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: .75 })); return { t, m, redibujar(f) { const { g, c } = t.userData; g.clearRect(0, 0, c.width, c.height); f(g, c.width, c.height); t.needsUpdate = true; } }; };

  // ——— Soporte universal ———
  pon(new THREE.BoxGeometry(1.5, .18, 1.9), hierro, -1.9, .09, -.6); pon(new THREE.CylinderGeometry(.075, .075, 7.7, 20), acero, -1.9, 3.95, -.9);
  for (const y of [4.25, 6.45]) { pon(new THREE.BoxGeometry(.3, .28, .3), hierro, -1.9, y, -.9); barra(V(-1.9, y, -.9), V(-.3, y, -.08), .055, acero); const p = pon(new THREE.TorusGeometry(.21, .045, 12, 32, Math.PI * 1.7), hierro, 0, y, 0); p.rotation.set(Math.PI / 2, 0, -Math.PI * .85 + Math.PI); const perilla = pon(new THREE.CylinderGeometry(.1, .1, .14, 10), hierro, -1.9, y, -.66); perilla.rotation.x = Math.PI / 2; }

  // ——— Bureta ———
  const vb = vidrio(0xeaf8ff, .17);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, 3.55, 40, 1, true), vb); tubo.position.y = 5.47; tubo.renderOrder = 3; escena.add(tubo);
  pon(new THREE.TorusGeometry(.175, .022, 10, 40), vb, 0, 7.25, 0).rotation.x = Math.PI / 2;
  const alto = 3.3, grad = lienzo(512, 2048, (g, w, h) => { const px = v => h * ((alto - (Y0 - YF)) / 2 + (Y0 - YF) * v / FIN) / alto; g.fillStyle = '#10141c'; g.font = '700 38px Figtree,sans-serif'; g.textBaseline = 'middle'; for (let v = 0; v <= FIN; v++) { const l = v % 5 === 0 ? 116 : 60; g.fillRect(256 - 70, px(v) - 2.5, l, 5); if (v % 5 === 0) g.fillText(v, 316, px(v)); } });
  const esca = new THREE.Mesh(new THREE.CylinderGeometry(.168, .168, alto, 48, 1, true, -Math.PI, Math.PI * 2), new THREE.MeshBasicMaterial({ map: grad, transparent: true, depthWrite: false })); esca.position.y = (Y0 + YF) / 2; esca.renderOrder = 4; escena.add(esca);
  const naoh = new THREE.MeshPhysicalMaterial({ color: 0x8fd0ee, roughness: .05, transparent: true, opacity: .72, clearcoat: 1, emissive: 0x2a6a80, emissiveIntensity: .5, depthWrite: false });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1, 32).translate(0, .5, 0), naoh); col.position.y = 3.68; col.renderOrder = 1; escena.add(col);
  const meni = pon(new THREE.TorusGeometry(.115, .016, 10, 40), new THREE.MeshStandardMaterial({ color: 0x2b5568, roughness: .3 })); meni.rotation.x = Math.PI / 2; meni.castShadow = false;
  // llave y punta
  pon(new THREE.CylinderGeometry(.16, .075, .2, 32), vb, 0, 3.62, 0); const cuerpoLlave = pon(new THREE.CylinderGeometry(.12, .12, .42, 24), ptfe, 0, 3.45, 0); cuerpoLlave.rotation.x = Math.PI / 2;
  const punta = new THREE.Mesh(torno([[.012, 0], [.03, .02], [.065, .22], [.07, .34]], 24), vb); punta.position.y = 3.05; escena.add(punta);
  const llave = new THREE.Group(); llave.position.set(0, 3.45, .27); escena.add(llave);
  const rojo = new THREE.MeshPhysicalMaterial({ color: 0xd13b28, roughness: .3, clearcoat: 1, emissive: 0x50100a, emissiveIntensity: .5 });
  pon(new THREE.CapsuleGeometry(.075, .5, 8, 20), rojo, 0, 0, .04, llave).rotation.z = Math.PI / 2; pon(new THREE.SphereGeometry(.1, 20, 12), rojo, 0, 0, .04, llave);
  const zLlave = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); zLlave.position.copy(llave.position); escena.add(zLlave);

  // ——— Agitador magnético ———
  pon(new THREE.BoxGeometry(2.45, .36, 2.3), blanco, 0, .18, 0); pon(new THREE.CylinderGeometry(1.12, 1.12, .12, 64), new THREE.MeshPhysicalMaterial({ color: 0xdcdedd, roughness: .22, metalness: .25, clearcoat: 1 }), 0, .42, 0);
  const perillaA = pon(new THREE.CylinderGeometry(.13, .14, .14, 24), hierro, .75, .18, 1.21); perillaA.rotation.x = Math.PI / 2; pon(new THREE.BoxGeometry(.03, .1, .02), blanco, .75, .24, 1.29);
  pon(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshStandardMaterial({ color: 0x55ff88, emissive: 0x22ff66, emissiveIntensity: 3 }), -.75, .2, 1.16);

  // ——— Erlenmeyer ———
  const matraz = new THREE.Group(); matraz.position.y = BASE; escena.add(matraz);
  const perfil = [[0, 0], [.95, 0], [1.04, .03], [1.06, .1], [.37, 1.86], [.36, 2.36], [.43, 2.44], [.4, 2.47], [.33, 2.38], [.33, 1.86], [1.025, .11], [.95, .035], [0, .03]];
  const vf = new THREE.Mesh(torno(perfil, 80), vidrio(0xeaf8ff, .11)); vf.renderOrder = 3; matraz.add(vf);
  // marcas de volumen impresas en el vidrio, a la altura que de verdad alcanza el líquido
  const impreso = lienzo(256, 1024, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '600 62px Figtree,sans-serif'; g.textBaseline = 'middle';
    for (const v of [25, 50, 75]) { const y = alturaDe(.95 * v / 25), py = h * (1 - (y - .1) / 1.75); g.save(); g.translate(24, py); g.scale(.8 / radio(y), 1); g.fillRect(0, -4, 76, 8); g.fillText(v === 75 ? '75 mL' : v, 90, 0); g.restore(); } });
  const marcas = new THREE.Mesh(new THREE.CylinderGeometry(radio(1.85) + .008, radio(.1) + .008, 1.75, 24, 1, true, -.72, .55), new THREE.MeshBasicMaterial({ map: impreso, transparent: true, depthWrite: false, opacity: .85 })); marcas.position.y = .975; marcas.renderOrder = 4; matraz.add(marcas);
  // Líquido: malla de revolución que se actualiza en el sitio (altura y remolino)
  const SEG = 72, pts = 30, gl = torno(Array.from({ length: pts }, (_, i) => [i / pts + .01, i * .01]), SEG);
  const manchas = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)), um = { uM: { value: manchas }, uMc: { value: new THREE.Color() }, uT: { value: 0 } };
  const lm = new THREE.MeshPhysicalMaterial({ roughness: .06, clearcoat: 1, transparent: true, depthWrite: false, envMapIntensity: 1.3 });
  lm.onBeforeCompile = s => { Object.assign(s.uniforms, um); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;uniform vec4 uM[6];uniform vec3 uMc;uniform float uT;${GLSL_RUIDO}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float kk=0.;for(int i=0;i<6;i++){vec4 m=uM[i];if(m.z>=1.)continue;float a=m.z*7.;vec2 c=mat2(cos(a),sin(a),-sin(a),cos(a))*m.xy;
      float r=.14+m.z*.65;float n=fbm(vec3(vL.xz*5.+m.z*3.,vL.y*6.+uT));float d=length(vL.xz-c)+(n-.5)*.55;kk=max(kk,smoothstep(r,r*.15,d)*(1.-m.z)*m.w);}
      diffuseColor.rgb=mix(diffuseColor.rgb,uMc,kk);diffuseColor.a=mix(diffuseColor.a,.93,kk);totalEmissiveRadiance+=diffuseColor.rgb*.22;`); };
  const liq = new THREE.Mesh(gl, lm); liq.renderOrder = 1; liq.frustumCulled = false; matraz.add(liq);
  let hLiq = alturaDe(.85), remolino = 0;
  function formar(h, t) {
    const p = gl.attributes.position, dep = .085 * remolino, R = radio(h) - .02;
    const punto = j => { // fondo → pared → superficie
      if (j < 4) { const k = j / 3; return [k * (radio(0) - .02), .04, 0]; }
      if (j < 16) { const y = .04 + (h - .04) * (j - 3) / 12; return [radio(y) - .02, y, 0]; }
      const k = 1 - (j - 16) / (pts - 17); return [R * k, h - dep * Math.exp(-k * k * 9), k];
    };
    for (let j = 0; j < pts; j++) { const [r, y, k] = punto(j); for (let i = 0; i <= SEG; i++) { const a = i / SEG * 6.2832, onda = k > 0 && k < .98 ? Math.sin(a * 3 - t * 9 + k * 9) * .008 * remolino : 0; p.setXYZ(i * pts + j, r * Math.sin(a), y + onda, r * Math.cos(a)); } }
    p.needsUpdate = true; gl.computeVertexNormals();
  }
  const imanG = new THREE.Group(); imanG.position.y = .1; matraz.add(imanG); pon(new THREE.CapsuleGeometry(.065, .55, 8, 16), ptfe, 0, 0, 0, imanG).rotation.z = Math.PI / 2; pon(new THREE.TorusGeometry(.068, .018, 8, 20), ptfe, 0, 0, 0, imanG).rotation.y = Math.PI / 2;

  // ——— Gotas ———
  const ng = 12, gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd4efff, roughness: .02, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2.5 }), ng); gotas.frustumCulled = false; escena.add(gotas);
  const gs = Array.from({ length: ng }, () => ({ y: -9, v: 0 })); let acum = 0, gi = 0, mi = 0;

  // ——— Medidor de pH con electrodo ———
  const medidor = new THREE.Group(); medidor.position.set(2.75, 0, .2); medidor.rotation.y = -.34; escena.add(medidor);
  pon(new THREE.BoxGeometry(1.75, .95, .7), hierro, 0, .48, 0, medidor);
  const lcd = panel(512, 224, 1.5, .66, () => { }, true); lcd.m.position.set(0, .54, .357); medidor.add(lcd.m);
  const electrodo = pon(new THREE.CylinderGeometry(.045, .045, 2.4, 20), vidrio(0xcfe8ff, .5), .22, BASE + 1.33, -.1); electrodo.castShadow = false;
  pon(new THREE.CylinderGeometry(.075, .075, .28, 20), hierro, .22, BASE + 2.62, -.1);
  cable([[.22, BASE + 2.74, -.1], [.55, BASE + 2.92, -.18], [1.35, 2.25, -.35], [2.1, 1.3, -.25], [2.6, .95, .05]], .028, new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: .5 }));

  // ——— Cartilla del indicador ———
  const carta = panel(768, 340, 2.2, .97, () => { }); carta.m.position.set(-2.55, .52, 1.55); carta.m.rotation.set(-.28, .2, 0, 'YXZ'); carta.m.castShadow = true; escena.add(carta.m);
  const css = (p, ind) => { const [r, g, b, a] = INDIC[ind].c(p), k = Math.min(1, a * 1.25), m = c => Math.round(lim(c * k + .96 * (1 - k), 0, 1) * 255); return `rgb(${m(r)},${m(g)},${m(b)})`; };
  const pintarCarta = () => carta.redibujar((g, w) => {
    g.fillStyle = '#f1ebdb'; g.beginPath(); g.roundRect(0, 0, w, 340, 22); g.fill(); g.fillStyle = '#1d1b17'; g.font = '800 50px Figtree,sans-serif'; g.textAlign = 'left'; g.fillText(INDIC[val.indicador].n, 36, 70);
    for (let i = 0; i < 700; i++) { g.fillStyle = css(i / 700 * 14, val.indicador); g.fillRect(34 + i, 110, 1.5, 100); }
    g.strokeStyle = '#1d1b17'; g.lineWidth = 3; g.strokeRect(34, 110, 700, 100); g.textAlign = 'center'; g.fillStyle = '#1d1b17'; g.font = '700 34px Figtree,sans-serif'; for (let p = 0; p <= 14; p += 2) g.fillText(p, 34 + p * 50, 252);
    const x = 34 + lim(ph, 0, 14) * 50; g.fillRect(x - 3, 98, 6, 124); g.beginPath(); g.moveTo(x, 112); g.lineTo(x - 17, 86); g.lineTo(x + 17, 86); g.fill();
    g.font = '600 32px Figtree,sans-serif'; g.fillText('ácido  ←  pH 7 neutro  →  básico', w / 2, 308);
  });

  // ——— Lupa del menisco ———
  const lupa = new THREE.Group(); lupa.scale.setScalar(1.45); escena.add(lupa);
  const ld = panel(384, 384, 1.25, 1.25, () => { }, true); ld.m.material.transparent = true; lupa.add(ld.m);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.625, .035, 12, 80), new THREE.MeshStandardMaterial({ color: 0xc9a45c, metalness: 1, roughness: .28 })); lupa.add(aro);
  const guia = new THREE.Mesh(new THREE.BoxGeometry(.62, .018, .018), aro.material); guia.position.x = -.82; guia.scale.x = .62; lupa.add(guia);
  const pintarLupa = () => ld.redibujar((g, w) => {
    g.save(); g.beginPath(); g.arc(192, 192, 190, 0, 7); g.clip(); g.fillStyle = '#eef4f2'; g.fillRect(0, 0, w, w);
    const px = v => 192 + (v - Vb) * 70;
    g.fillStyle = '#a8d8ee'; g.beginPath(); g.moveTo(52, 176); g.bezierCurveTo(100, 200, 140, 208, 182, 208); g.bezierCurveTo(230, 208, 270, 200, 318, 176); g.lineTo(318, 384); g.lineTo(52, 384); g.fill();
    g.strokeStyle = '#1f4e63'; g.lineWidth = 6; g.beginPath(); g.moveTo(52, 176); g.bezierCurveTo(100, 200, 140, 208, 182, 208); g.bezierCurveTo(230, 208, 270, 200, 318, 176); g.stroke();
    g.fillStyle = '#14181f'; g.font = '700 34px Figtree,sans-serif'; g.textBaseline = 'middle';
    // la escala crece hacia abajo; se lee en la parte baja del menisco (y = 208)
    for (let d = Math.floor(Vb * 10) - 35; d <= Vb * 10 + 30; d++) { if (d < 0 || d > 500) continue; const y = px(d / 10) + 16, l = d % 10 === 0 ? 120 : d % 5 === 0 ? 80 : 45; g.fillRect(52, y - 2, l, 4); if (d % 10 === 0) g.fillText(d / 10, 190, y); }
    g.fillStyle = '#10141c'; g.fillRect(0, 312, w, 72); g.fillStyle = '#8dffb8'; g.textAlign = 'center'; g.font = '700 38px ui-monospace,monospace'; g.fillText(fmt(Vb, 2) + ' mL', 192, 340); g.restore(); g.textAlign = 'left';
  });
  const mot = polvo(240, [14, 9, 8], 0xffe6b8, .026, .5); escena.add(mot);

  const color = new THREE.Color(), meta = new THREE.Color(); let alfa = .5, sucio = true, tPint = 0, camB;
  const objetivo = () => { const [r, g, b, a] = INDIC[val.indicador].c(ph); meta.setRGB(r, g, b, THREE.SRGBColorSpace); return Math.max(a, .3); };
  alfa = objetivo(); color.copy(meta);
  const tinte = () => { const c = INDIC[val.indicador].c(12.5); um.uMc.value.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); }; tinte();
  const vaciar = () => { Vb = 0; val.abrir = false; ph = calcular(0); cache = []; manchas.forEach(m => m.z = 1); gs.forEach(g => g.y = -9); sucio = true; };
  const abrir = v => { if (v && Vb >= FIN) { avisar('La bureta está vacía. Toca «Reiniciar» para llenarla otra vez.'); v = false; } val.abrir = v; audio.efecto('clic'); };
  const zonas = ray => ray.intersectObjects([zLlave, ld.m, vf, tubo])[0]?.object;
  const inicioY = nivelBureta(0);
  camB = { pos: [1.2, inicioY + .2, 5.6], mira: [.85, inicioY, 0], fov: 40 };

  return {
    ambiente: 'laboratorio', valores: val,
    camaras: { inicio: { pos: [1, 4.8, 12.6], mira: [0, 3.6, 0], fov: 41, ampMax: 1.6 }, matraz: { pos: [.9, 3.1, 5.4], mira: [.1, 1.35, 0], fov: 40 }, bureta: camB },
    puntos: [{ id: 'bureta', n: 'Bureta con NaOH', p: [-.15, 5.4, .2], cam: 'bureta' }, { id: 'matraz', n: 'Matraz con ácido', p: [-.85, BASE + .55, .5], cam: 'matraz' }, { id: 'menisco', n: 'Menisco', p: () => [1.62, nivelBureta(Vb) - 1.05, .1], cam: 'bureta' }],
    controles: [{ id: 'acido', t: 'o', n: 'Ácido en el matraz', op: [['fuerte', 'Fuerte (HCl)'], ['debil', 'Débil (vinagre)']] }, { id: 'indicador', t: 'o', n: 'Indicador', op: [['azul', 'Azul de bromotimol'], ['fenolftaleina', 'Fenolftaleína'], ['repollo', 'Repollo morado']] }, { id: 'caudal', t: 'r', n: 'Caudal de la bureta', min: 0, max: 1, paso: .01, u: 'mL/s', d: 2 }, { id: 'abrir', t: 's', n: 'Abrir la llave' }, { id: 'reiniciar', t: 'b', n: 'Reiniciar' }],
    poner(k, v) {
      if (k === 'reiniciar') { vaciar(); audio.efecto('burbuja'); return true; }
      if (k === 'acido') { if (v === val.acido) return; val.acido = v; vaciar(); avisar('Matraz nuevo: 25 mL de ácido 0.1 mol/L.', 3); return true; }
      if (k === 'indicador') { val.indicador = v; tinte(); sucio = true; audio.efecto('gota'); return true; }
      if (k === 'caudal') { val.caudal = lim(+v, 0, 1); return; }
      if (k === 'abrir') { abrir(!!v); return true; }
    },
    estado: () => ({ ...val, Vb, pH: ph, equivalencia: Math.abs(Vb - 25) <= .3, pasado: Vb > 25.3 }),
    lecturas: () => [['NaOH añadido (0.1 mol/L)', `${fmt(Vb, 2)} mL = ${fmt(Vb * .1, 3)} mmol`], ['pH', fmt(ph, 2)], ['En el matraz', `25 mL de ${val.acido === 'debil' ? 'CH₃COOH' : 'HCl'} 0,1 mol/L`], ['Volumen total', fmt(25 + Vb, 1) + ' mL'], ['Situación', Math.abs(Vb - 25) <= .3 ? 'punto de equivalencia' : Vb > 25 ? 'sobra base' : val.acido === 'debil' && Vb > 2 ? 'zona amortiguadora' : 'sobra ácido']],
    grafica: {
      titulo: 'Curva de titulación: pH según mL de NaOH', leyenda: [['pH', '#7de3ff'], ['Equivalencia (25 mL)', '#ffd24a']],
      dibujar(g, w, h) {
        const X = v => 20 + v / FIN * (w - 24), Y = p => h - 14 - p / 14 * (h - 18);
        const banda = { fenolftaleina: [8.2, 10], azul: [6, 7.6] }[val.indicador]; if (banda) { g.fillStyle = 'rgba(190,140,255,.2)'; g.fillRect(20, Y(banda[1]), w - 24, Y(banda[0]) - Y(banda[1])); }
        g.strokeStyle = 'rgba(160,190,255,.2)'; g.fillStyle = 'rgba(210,225,255,.75)'; g.font = '10px Figtree,sans-serif'; g.lineWidth = 1;
        for (let p = 0; p <= 14; p += 7) { g.beginPath(); g.moveTo(20, Y(p)); g.lineTo(w - 4, Y(p)); g.stroke(); g.fillText(p, 4, Y(p) + 3); } for (let v = 0; v <= FIN; v += 10) g.fillText(v, X(v) - 5, h - 2);
        g.setLineDash([4, 4]); g.strokeStyle = '#ffd24a'; g.beginPath(); g.moveTo(X(25), 4); g.lineTo(X(25), h - 14); g.stroke(); g.setLineDash([]);
        const n = Math.floor(Vb * 10); for (let i = cache.length; i <= n; i++) cache.push(calcular(i / 10));
        g.strokeStyle = '#7de3ff'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(X(i / 10), Y(cache[i])); g.lineTo(X(Vb), Y(ph)); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(X(Vb), Y(ph), 3.5, 0, 7); g.fill();
      }
    },
    tocar(ray) { const o = zonas(ray); if (o === zLlave) { abrir(!val.abrir); refrescar(); return; } return o === vf ? 'matraz' : o === ld.m ? 'menisco' : o === tubo ? 'bureta' : undefined; },
    sobre: ray => !!zonas(ray),
    tick(dt, t) {
      mot.userData.u.t.value = t; um.uT.value = t;
      if (val.abrir && val.caudal > 0) {
        Vb = Math.min(FIN, Vb + val.caudal * dt); ph = calcular(Vb); sucio = true;
        if (Vb >= FIN) { val.abrir = false; refrescar(); avisar('Se acabaron los 50 mL de la bureta.'); }
        acum += dt * Math.min(9, val.caudal * 18); if (acum >= 1) { acum %= 1; const g = gs[gi++ % ng]; g.y = 3.02; g.v = 0; }
      } else acum = .9;
      gs.forEach((g, i) => {
        if (g.y > 0) { g.v += 9 * dt; g.y -= g.v * dt; if (g.y <= BASE + hLiq) { g.y = -9; audio.efecto('gota'); const m = manchas[mi++ % 6]; m.set((Math.random() - .5) * .22, .1 + Math.random() * .16, 0, lim(1 - Math.abs(Vb - 25) / 40, .55, 1)); } }
        gotas.setMatrixAt(i, matriz(0, g.y, 0, 0, 0, 0, 1, 1 + g.v * .12, 1));
      }); gotas.instanceMatrix.needsUpdate = true;
      // cerca de la equivalencia el color de la mancha tarda más en desaparecer
      const vida = .7 + 2.6 * Math.exp(-Math.abs(Vb - 25) / 2.5); manchas.forEach(m => m.z = Math.min(1, m.z + dt / vida));
      remolino = mez(remolino, 1, 1 - Math.exp(-dt * .8)); if (t < 1.5) remolino = 1; imanG.rotation.y -= dt * 17;
      hLiq = mez(hLiq, alturaDe(.95 * (25 + Vb) / 25), 1 - Math.exp(-dt * 6)); formar(hLiq, t);
      const a = objetivo(), k = 1 - Math.exp(-dt * 3.5); color.lerp(meta, k); alfa = mez(alfa, a, k); lm.color.copy(color); lm.opacity = alfa;
      llave.rotation.z = mez(llave.rotation.z, val.abrir ? Math.PI / 2 : 0, 1 - Math.exp(-dt * 12));
      const y = nivelBureta(Vb); col.scale.y = Math.max(.001, y - col.position.y); meni.position.set(0, y, 0);
      lupa.position.set(1.62, y, .05); camB.pos[1] = y + .2; camB.mira[1] = y;
      tPint -= dt; if (sucio && tPint <= 0) { tPint = .1; sucio = false; pintarLupa(); pintarCarta(); lcd.redibujar((g, w, h) => { g.fillStyle = '#0a1612'; g.fillRect(0, 0, w, h); g.fillStyle = '#8dffb8'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '600 46px Figtree,sans-serif'; g.fillText('pH', 34, 66); g.font = '700 118px ui-monospace,monospace'; g.textAlign = 'right'; g.fillText(fmt(ph, 2), w - 30, 100); g.font = '600 40px Figtree,sans-serif'; g.fillText(`${fmt(Vb, 2)} mL NaOH`, w - 30, 188); }); }
    }
  };
}
