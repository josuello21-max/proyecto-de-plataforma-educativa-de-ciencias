// Mesa de laboratorio escolar con luz de ventana. La comparten los mundos de química y electricidad.
import * as THREE from 'three'; import { azar, detallar, unir, matriz, lienzo, instancias } from './util.js';
export const vidrio = (tinte = 0xdff2f5, op = .1) => { const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(tinte).multiplyScalar(.12), roughness: .03, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.4 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fg=pow(max(1.-abs(dot(normalize(vViewPosition),normal)),0.),2.6);diffuseColor.a=clamp(diffuseColor.a+fg*.6+smoothstep(.9,3.5,max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b))*.6,0.,.92);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'vidrio'; return m; };
export function torno(perfil, seg = 64) { return new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(...p)), seg); }

// Siluetas de frascos reales, de alto 1 y radio 1 (se escalan al colocarlos): cuerpo y nivel del líquido.
const FRASCOS = [
  { n: 'reactivo', v: [[0, 0], [.96, 0], [1, .03], [1, .6], [.9, .68], [.46, .76], [.42, .9], [.54, .91], [.54, .95], [.42, .95]], l: [[0, .02], [.93, .02], [.94, .5], [0, .5]], tapa: [.5, .94, .1, 0x2b2b2e] },
  { n: 'matraz', v: [[0, 0], [.95, 0], [1, .05], [.96, .12], [.34, .74], [.33, .96], [.42, .97], [.42, 1], [.33, 1]], l: [[0, .02], [.9, .02], [.94, .07], [.9, .13], [.63, .42], [0, .42]], tapa: null },
  { n: 'boticario', v: [[0, 0], [.9, 0], [1, .05], [1, .56], [.94, .66], [.62, .74], [.6, .8], [.72, .81], [.72, .84], [.6, .84]], l: [[0, .02], [.88, .02], [.94, .07], [.94, .6], [0, .6]], tapa: [.66, .84, .16, 0x9a7048] },
  { n: 'probeta', v: [[0, 0], [1, 0], [1, .03], [.52, .05], [.52, .96], [.6, .98], [.6, 1], [.5, 1]], l: [[0, .06], [.47, .06], [.47, .66], [0, .66]], tapa: null }
];

/** Lámina de pared: tabla periódica con su forma real. */
function lamina() {
  return lienzo(1024, 640, (g, w, h) => {
    g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); g.fillStyle = '#31463f'; g.font = '600 40px Georgia, serif'; g.textAlign = 'center'; g.fillText('TABLA PERIÓDICA DE LOS ELEMENTOS', w / 2, 62);
    const S = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn'.split(' ');
    const pos = []; pos.push([0, 0], [17, 0]); for (const f of [1, 2]) for (const c of [0, 1, 12, 13, 14, 15, 16, 17]) pos.push([c, f]); for (const f of [3, 4, 5]) for (let c = 0; c < 18; c++) pos.push([c, f]);
    const tono = c => c === 0 ? '#d9694f' : c === 1 ? '#e0a04a' : c < 12 ? '#7fa7bf' : c < 16 ? '#8dbb7c' : c === 16 ? '#d8c552' : '#a58cc0', k = 52, x0 = (w - 18 * k) / 2, y0 = 110;
    pos.forEach(([c, f], i) => { const x = x0 + c * k, y = y0 + f * (k + 14); g.fillStyle = tono(c); g.fillRect(x + 2, y + 2, k - 4, k + 9); g.fillStyle = '#1d2624'; g.font = '700 24px Helvetica, Arial, sans-serif'; g.fillText(S[i] ?? '', x + k / 2, y + 42); });
    g.fillStyle = 'rgba(90,70,30,.06)'; for (let i = 0; i < 40; i++) g.fillRect((i * 137) % w, 0, 2, h);
  });
}

/** Mesa de 18 × 8 con la superficie en y = 0, pared en z = −7.5 y luz de ventana desde la izquierda. */
export function laboratorio(esc, escena) {
  const R = azar(5), malla = (g, m, x = 0, y = 0, z = 0, sombra = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; escena.add(o); return o; }, std = (color, o) => new THREE.MeshStandardMaterial({ color, ...o });
  const L = new THREE.DirectionalLight(0xffe2b6, 3.9); L.position.set(-9, 8.5, 5.5); L.target.position.set(0, .5, 0); L.castShadow = true; L.shadow.mapSize.set(3072, 3072); Object.assign(L.shadow.camera, { left: -13, right: 13, top: 10, bottom: -8, near: 1, far: 38 }); L.shadow.bias = -.0005; L.shadow.normalBias = .025;
  const contra = new THREE.DirectionalLight(0xbcd8ff, .55); contra.position.set(8, 6, -5); escena.add(L, L.target, contra, new THREE.HemisphereLight(0xd3e4ee, 0x6a482c, .5));
  escena.environment = esc.entorno({ arriba: 0xbcd0da, abajo: 0x5b3d25, luces: [[-14, 7, 4.6, 2.6, 6, 0xfff4dd, 15], [-14, 7, 1.4, 2.6, 6, 0xfff4dd, 15], [-14, 5, -6, 4, 8, 0xeaf5ff, 6], [9, 8, 4, 5, 2, 0xffffff, 2.5], [6, 4, 13, 6, 3, 0xdfeaff, 1.6]], fuerza: .55 }); escena.environmentIntensity = .78; escena.background = new THREE.Color(0x2b2a26);

  // Mesa de tablones barnizados, con el canto redondeado
  const perfil = new THREE.Shape(); { const a = 4, b = .4, r = .09; perfil.moveTo(-a + r, 0); perfil.lineTo(a - r, 0); perfil.quadraticCurveTo(a, 0, a, -r); perfil.lineTo(a, -b); perfil.lineTo(-a, -b); perfil.lineTo(-a, -r); perfil.quadraticCurveTo(-a, 0, -a + r, 0); }
  const mesaG = new THREE.ExtrudeGeometry(perfil, { depth: 18, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -9).rotateY(-Math.PI / 2).translate(0, .2, 0);
  const mesa = malla(mesaG, detallar(new THREE.MeshPhysicalMaterial({ color: 0x8a5a31, roughness: .46, clearcoat: .45, clearcoatRoughness: .22 }), { escala: 1, estirar: [.35, 3, 4], relieve: .012, color2: 0x4d2b15, contraste: 1.05, extra: `
    float tb=floor(vObj.z/1.02+20.),tx=vObj.x+h31(vec3(tb,3.,1.))*17.;float un=floor(tx/5.6),id=h31(vec3(tb,un,7.));
    float ani=sin((vObj.z*5.+id*30.+fbm(vec3(tx*.32,id*9.,vObj.z*2.2))*7.)*4.);
    diffuseColor.rgb*=(.76+.42*id)*(.95+.07*ani)*(.86+.28*fbm(vec3(tx*2.2,id*5.,vObj.z*46.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,.96,.8),h31(vec3(id,2.,tb)));
    float ju=min(abs(fract(vObj.z/1.02+20.)-.5)*1.02,1.);ju=smoothstep(.498,.51,ju);ju=max(ju,smoothstep(.492,.5,abs(fract(tx/5.6)-.5))*.8);diffuseColor.rgb*=1.-.62*ju;` }), 0, -.2, 0, false);

  // Pared encalada con zócalo de azulejos
  const pared = malla(new THREE.PlaneGeometry(50, 22), detallar(std(0xe6dfcd, { roughness: .93 }), { escala: .6, relieve: .012, extra: `diffuseColor.rgb*=.9+.2*nD;
    if(vObj.y<-1.3){vec2 az=vec2(vObj.x,vObj.y+1.3)/.62;az.x+=.5*mod(floor(az.y),2.);vec2 ce=floor(az),fr=fract(az);float ta=h31(vec3(ce,4.)),bo=min(min(fr.x,1.-fr.x),min(fr.y,1.-fr.y));
      vec3 cz=mix(vec3(.12,.27,.24),vec3(.2,.37,.32),ta);cz*=.9+.2*fbm(vec3(az*1.7,ta*9.));cz+=.07*smoothstep(.16,.04,bo)*step(.5,fr.y);diffuseColor.rgb=mix(vec3(.4,.42,.38),cz,smoothstep(.025,.05,bo));}`}), 0, 4, -7.5, false);
  { const f = pared.material.onBeforeCompile; pared.material.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vObj.y<-1.3)roughnessFactor=.24;'); }; const k = pared.material.customProgramCacheKey(); pared.material.customProgramCacheKey = () => 'azulejo' + k; }
  const madera = detallar(std(0x6b4325, { roughness: .5 }), { escala: 1.4, estirar: [.4, 4, 4], relieve: .02, color2: 0x3c2110, contraste: 1.2 });
  malla(new THREE.BoxGeometry(50, .16, .12), madera, 0, 2.72, -7.42);

  // Ventana que recorta la luz
  const marco = [], w = (x, y, z, a, b, c) => marco.push({ geo: new THREE.BoxGeometry(a, b, c), m: matriz(x, y, z) }); for (let i = 0; i < 4; i++) w(-7.4, 5, 1.2 + i * 1.9 - 1, .14, 7, .16); for (let i = 0; i < 4; i++) w(-7.4, 2.4 + i * 1.7, 3, .14, .12, 7); malla(unir(marco), std(0xe9e4d6, { roughness: .5 }));

  // Repisas con soportes de hierro. Todo lo que va en la pared queda en `fondo`, por si un mundo quiere ocultarlo
  const antes = new Set(escena.children);
  const repG = new THREE.BoxGeometry(17, .16, 1.3); malla(repG, madera, 2, 2.95, -6.78); malla(repG, madera, 2, 5.25, -6.78);
  { const h = []; for (const y of [2.87, 5.17]) for (let x = -5; x < 10; x += 3.5) { h.push({ geo: new THREE.BoxGeometry(.07, .5, .05), m: matriz(x, y - .25, -7.4) }, { geo: new THREE.BoxGeometry(.07, .05, 1), m: matriz(x, y - .03, -6.95) }, { geo: new THREE.TorusGeometry(.36, .025, 6, 14, Math.PI / 2).rotateY(Math.PI / 2), m: matriz(x, y - .42, -7.38, 0, 0, 0) }); } malla(unir(h), std(0x24262a, { metalness: .7, roughness: .45 })); }

  // Frascos de vidrio con líquido, etiqueta y tapón
  const cols = [0x1f86c9, 0xd8571f, 0x2fa55c, 0xe8a914, 0x7d3fb0, 0xc42a28, 0x19938a, 0xd9cfa8], listas = FRASCOS.map(() => []);
  for (const y of [3.03, 5.33]) for (let x = -5.9; x < 10.1;) { const t = [0, 2, 1, 0, 2, 3, 0, 1][Math.floor(R() * 8)], h = [.95, 1.05, .85, 1.25][t] * (.72 + R() * .45), r = h * [.27, .42, .36, .17][t]; x += r; listas[t].push([x, y, -6.78 + (R() - .5) * .35, r, h, cols[Math.floor(R() * 8)], R() * .5 - .25]); x += r + .09 + R() * (R() < .2 ? .9 : .22); }
  const cristal = vidrio(0xe6f4f4, .14), liquido = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xffffff, emissiveIntensity: .1, vertexColors: false }), papel = std(0xf3ecd8, { roughness: .9 });
  liquido.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*.22;'); }; liquido.customProgramCacheKey = () => 'liquido';
  listas.forEach((lista, t) => {
    if (!lista.length) return; const f = FRASCOS[t], n = lista.length, poner = (g, m, sombra, k) => { const im = instancias(g, m, n, i => { const [x, y, z, r, h, , a] = lista[i]; return matriz(x, y, z, 0, a, 0, r, h, r); }, { sombra }); if (k) for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(k(lista[i], i))); im.frustumCulled = false; escena.add(im); return im; };
    poner(torno(f.l, 28), liquido, true, q => q[5]); poner(torno(f.v, 32), cristal, false).renderOrder = 1;
    if (f.tapa) { const [r, y, al, c] = f.tapa; poner(new THREE.CylinderGeometry(r * .92, r * .8, al, 20).translate(0, y + al / 2, 0), std(c, { roughness: .6 }), true); poner(new THREE.CylinderGeometry(1.012, 1.012, .26, 24, 1, true, -.95, 1.9).translate(0, .28, 0), papel, false); }
  });

  const fondo = escena.children.filter(o => !antes.has(o));

  // Libros con cubierta y hojas
  const libros = [[0xa33a2a, 1.6], [0x2a5a7a, 1.45], [0xd7b25a, 1.7], [0x3a6a45, 1.5]], hojas = detallar(std(0xe9dfc4, { roughness: .95 }), { escala: 1, extra: 'diffuseColor.rgb*=.8+.25*step(.5,fract(vObj.y*90.));' });
  libros.forEach(([c, a], i) => { const g = new THREE.Group(), tela = std(c, { roughness: .62 }), p = (x, y, z, u, v, q, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(u, v, q), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }; p(0, .088, 0, a, .022, 1.15, tela); p(0, -.088, 0, a, .022, 1.15, tela); p(0, 0, .565, a, .19, .024, tela); p(0, 0, -.02, a - .07, .155, 1.06, hojas); p(a * .2, 0, .579, a * .3, .05, .004, std(0xe8cf86, { metalness: .5, roughness: .4 })); g.position.set(6.4 + (i % 2) * .1, .1 + i * .2, -2.4); g.rotation.y = .2 + i * .09; escena.add(g); });

  // Lámina de la tabla periódica
  { const t = lamina(); malla(new THREE.BoxGeometry(4.3, 2.72, .06), madera, -9.1, 5.1, -7.44); malla(new THREE.PlaneGeometry(4.1, 2.56), std(0xffffff, { map: t, roughness: .7 }), -9.1, 5.1, -7.4, false); }

  esc.fin.uniforms.uTinte.value.set(1.03, 1, .965); esc.fin.uniforms.uVin.value = .5; esc.bloom.strength = .28; esc.dof.uniforms.uAp.value = 1; return { L, mesa, pared, fondo };
}
