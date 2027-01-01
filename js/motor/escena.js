// Escenario: render HDR con profundidad de campo, resplandor, rayos de luz y gradación de color.
import * as THREE from 'three';
import { UnrealBloomPass } from '../../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { lim, mez } from './util.js';
import { FS_AO, FS_UNIR, FS_ACABADO, CALIDADES, suavizarSombras } from './efectos.js';
import { viento } from './vegetacion.js';
suavizarSombras();

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS_DOF = /* glsl */`
varying vec2 vUv;uniform sampler2D tC,tD;uniform vec2 uPx;uniform float uFoco,uAp,uNear,uFar;
float z(vec2 u){float d=texture2D(tD,u).x;return uNear*uFar/(uFar-d*(uFar-uNear));}
float coc(float d){return clamp(abs(1./uFoco-1./d)*uFoco*uAp,0.,1.);}
void main(){vec4 c=texture2D(tC,vUv);float d=z(vUv),r0=coc(d);vec3 s=c.rgb;float w=1.;
 if(uAp>0.){float R=14.;for(int i=1;i<34;i++){float f=float(i),r=sqrt(f/34.),a=f*2.39996;vec2 u=vUv+vec2(cos(a),sin(a))*r*R*uPx;
  float di=z(u),ci=coc(di);if(di>d)ci=min(ci,r0*1.6);float k=smoothstep(r*1.-.12,r+.12,ci);vec3 q=texture2D(tC,u).rgb;s+=min(q,vec3(14.))*k;w+=k;}}
 gl_FragColor=vec4(min(s/w,vec3(9.)),1.);}`;
const FS_FIN = /* glsl */`
varying vec2 vUv;uniform sampler2D tC,tD;uniform float uT,uExp,uVin,uGrano,uGranoF,uRayos,uFade,uSat;uniform vec2 uSol,uRes;uniform vec3 uTinte,uColRayos;
vec3 aces(vec3 v){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(b*v,0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453);}
void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec2 ca=q*r2*.006;
 vec3 c=vec3(texture2D(tC,vUv+ca).r,texture2D(tC,vUv).g,texture2D(tC,vUv-ca).b);
 if(uRayos>0.){vec2 d=(uSol-vUv)/40.*.85,u=vUv+d*h(gl_FragCoord.xy);float s=0.,k=1.;for(int i=0;i<40;i++){float f=step(.99999,texture2D(tD,u).x);vec2 e=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(1.),vec2(.96),u);
   s+=f*k*e.x*e.y;k*=.965;u+=d;}float cerca=exp(-3.2*length((uSol-vUv)*vec2(uRes.x/uRes.y,1.)));c+=uColRayos*s/40.*uRayos*(.25+cerca*1.6);}
 c*=uExp*uTinte;c*=1.-uVin*smoothstep(.12,.75,r2*1.7);c=aces(c*1.35);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
 c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(h(gl_FragCoord.xy*.71)-.5)*uGrano*uGranoF;gl_FragColor=vec4(c*uFade,1.);}`;

export class Escenario {
  constructor(lienzo, calidad = 'auto') {
    this.q = CALIDADES[calidad] ?? CALIDADES.auto; this.lienzo = lienzo; this.margen = [0, 0]; const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = true;
    THREE.Texture.DEFAULT_ANISOTROPY = Math.min(8, r.capabilities.getMaxAnisotropy()); // textos y suelos nítidos vistos de lado
    this.pmrem = new THREE.PMREMGenerator(r); this.camara = new THREE.PerspectiveCamera(45, 1, .1, 400);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rt2 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .4, .6, 1);
    const Q = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.dof = Q(FS_DOF, { tC: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() }, uFoco: { value: 10 }, uAp: { value: 0 }, uNear: { value: .1 }, uFar: { value: 400 } });
    this.fin = Q(FS_FIN, { tC: { value: null }, tD: { value: null }, uT: { value: 0 }, uExp: { value: 1 }, uVin: { value: .55 }, uGrano: { value: .022 }, uGranoF: { value: 1 }, uRayos: { value: 0 }, uFade: { value: 0 }, uSat: { value: 1.06 }, uSol: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uTinte: { value: new THREE.Color(1, 1, 1) }, uColRayos: { value: new THREE.Color(1, .85, .6) } });
    const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), blanco = { depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(4, 4, blanco); this.rtU = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.rtL = new THREE.WebGLRenderTarget(4, 4, blanco);
    this.ao = Q(FS_AO, { tD: T(), uTam: V2(), uInv: { value: new THREE.Matrix4() }, uPx: V2(), uR: { value: 1 }, uEsc: { value: 1 } }); this.ao.defines = { MUESTRAS: 14 };
    this.unir = Q(FS_UNIR, { tC: T(), tD: T(), tA: T(), uPx: V2(), uNear: { value: .1 }, uFar: { value: 400 }, uFuerza: { value: 1 } });
    this.acabado = Q(FS_ACABADO, { tC: T(), tD: T(), uNear: this.unir.uniforms.uNear, uFar: this.unir.uniforms.uFar, uPx: V2(), uT: this.fin.uniforms.uT, uGrano: this.fin.uniforms.uGrano, uNitidez: { value: .12 } });
    this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dof); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.escala = 1; this.lento = 0; this.t = 0; this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.orb = { th: 0, ph: 1.2, d: 10, m: new THREE.Vector3() }; this.obj = { th: 0, ph: 1.2, d: 10, m: new THREE.Vector3(), fov: 45 }; this.vuelo = 1; this.lims = {}; this.ocio = 0;
    this.escuchar(); this.medir(); new ResizeObserver(() => this.medir()).observe(lienzo.parentElement);
    this.ray = new THREE.Raycaster(); this.reloj = performance.now();
  }
  /** Cambia la calidad al vuelo: 'auto', 'alta' o 'ligera'. */
  calidad(k) { this.q = CALIDADES[k] ?? CALIDADES.auto; this.sinAO = false; this.escala = 1; this.tope = this.cuenta = 0; this.media = .016; this.medir(); }
  medir() {
    const w = this.lienzo.parentElement.clientWidth || 1, h = this.lienzo.parentElement.clientHeight || 1, pr = Math.min(Math.max(devicePixelRatio || 1, this.q.sobre), this.q.pr) * this.escala; this.w = w; this.h = h;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr));
    const W2 = W >> 1 || 1, H2 = H >> 1 || 1; this.rtA.setSize(W2, H2); this.rtU.setSize(W, H); this.rtL.setSize(W, H); this.ao.uniforms.uPx.value.set(1 / W, 1 / H); this.ao.uniforms.uTam.value.set(W, H); this.unir.uniforms.uPx.value.set(1 / W2, 1 / H2); this.acabado.uniforms.uPx.value.set(1 / W, 1 / H);
    this.rt.setSize(W, H); this.rt2.setSize(W, H); this.bloom.setSize(W, H); this.dof.uniforms.uPx.value.set(H / 900 / W, H / 900 / H); this.fin.uniforms.uRes.value.set(W, H); this.camara.aspect = w / h; this.desplazar();
  }
  /** Desplaza el centro óptico para que los paneles no tapen el sujeto. */
  desplazar(x = this.margen[0], y = this.margen[1]) { this.margen = [x, y]; if (this.obj && this.toma) { const a = this.alejar(this.toma), k = a / this.amp; if (Math.abs(k - 1) > .01) { this.amp = a; this.obj.d *= k; this.dObj *= k; } } this.camara.setViewOffset(this.w, this.h, x, y, this.w, this.h); this.camara.updateProjectionMatrix(); }
  entorno({ arriba = 0x8fb7e8, abajo = 0x403830, luces = [], fuerza = 1 }) {
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(arriba) }, b: { value: new THREE.Color(abajo) }, f: { value: fuerza } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;uniform float f;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.5,p.y))*f,1.);}' })));
    for (const [x, y, z, w, h, c, i] of luces) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const t = this.pmrem.fromScene(s, .02).texture; (this.basura ??= []).push(t); return t;
  }
  montar(crear, api) {
    this.desmontar(); const esc = this.escena = new THREE.Scene(); this.basura = [];
    Object.assign(this.fin.uniforms.uRayos, { value: 0 }); this.fin.uniforms.uExp.value = 1; this.fin.uniforms.uTinte.value.set(1, 1, 1); this.fin.uniforms.uSat.value = 1.06; this.fin.uniforms.uVin.value = .55; this.dof.uniforms.uAp.value = 0; this.bloom.strength = .35; this.bloom.radius = .6; this.bloom.threshold = 1; this.sol = null; this.oclusion = .9; this.radioAO = undefined; this.lims = {}; this.camara.near = .1; this.camara.far = 400;
    this.mundo = crear({ THREE, escena: esc, camara: this.camara, esc: this, ...api }); this.fin.uniforms.uFade.value = 0; this.ir(this.mundo.camaras?.inicio, true); return this.mundo;
  }
  desmontar() {
    if (!this.escena) return; this.mundo?.destruir?.();
    this.escena.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } o.dispose?.(); });
    this.basura?.forEach(t => t.dispose()); this.escena = this.mundo = this.toma = this.libre = null;
  }
  /** Cuánto retroceder para que la toma quepa en el espacio libre entre paneles. */
  alejar(c) { const v = this.w / this.h; return v < 1 ? lim(1.05 / v, 1, c.ampMax ?? 1.75) : lim(1.05 * this.h / Math.max(1, this.libre ?? this.w), 1, 1.35); }
  ir(c, ya = false) {
    if (!c) return; for (const k in this.mundo?.camaras) if (this.mundo.camaras[k] === c) this.mundo.alIr?.(k); const m = new THREE.Vector3(...c.mira), p = new THREE.Vector3(...c.pos).sub(m), d = p.length(); this.toma = c; const amp = this.amp = this.alejar(c);
    let th = Math.atan2(p.x, p.z); if (!ya) th += Math.round((this.orb.th - th) / (2 * Math.PI)) * 2 * Math.PI;
    this.desde = { th: this.orb.th, ph: this.orb.ph, d: this.orb.d, m: this.orb.m.clone(), fov: this.camara.fov };
    this.obj = { th, ph: Math.acos(lim(p.y / d, -1, 1)), d: d * amp, m, fov: c.fov ?? 45 }; this.vuelo = ya || this.quieto ? 1 : 0; if (this.vuelo === 1) { Object.assign(this.orb, { th, ph: this.obj.ph, d: this.obj.d }); this.orb.m.copy(m); this.camara.fov = this.obj.fov; } this.dObj = this.obj.d;
  }
  escuchar() {
    const el = this.lienzo, P = new Map(); let dist = 0, mov = 0, cap = false;
    const nd = e => { const b = el.getBoundingClientRect(); return new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
    const rayo = e => { this.ray.setFromCamera(nd(e), this.camara); return this.ray; };
    el.addEventListener('pointerdown', e => { if (this.bloqueado) return; try { el.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, [e.clientX, e.clientY]); mov = 0; this.ocio = 0; cap = P.size === 1 && !!this.mundo?.presionar?.(rayo(e)); });
    el.addEventListener('pointermove', e => {
      const a = P.get(e.pointerId); if (!a) { if (!this.bloqueado && this.mundo?.sobre) el.style.cursor = this.mundo.sobre(rayo(e)) ? 'pointer' : 'grab'; return; }
      const dx = e.clientX - a[0], dy = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); mov += Math.abs(dx) + Math.abs(dy); this.ocio = 0;
      if (cap) return this.mundo?.mover?.(rayo(e));
      if (P.size === 2) { const [p, q] = [...P.values()], n = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist) this.zoom(dist / n); dist = n; return; }
      if (mov > 5) { this.soltarVuelo(); this.obj.th -= dx * .0055; this.obj.ph -= dy * .0045; }
    });
    const toque = e => this.alTocar?.(this.mundo?.tocar?.(rayo(e)));
    const fin = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); dist = 0; if (cap) { cap = false; this.mundo?.soltar?.(rayo(e)); if (mov < 6) toque(e); else this.alTocar?.(); } else if (mov < 6 && e.type === 'pointerup') toque(e); };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('wheel', e => { if (this.bloqueado) return; e.preventDefault(); this.zoom(Math.exp(lim(e.deltaY, -80, 80) * .0018)); }, { passive: false });
    el.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.09], ArrowDown: [0, .09] }[e.key]; if (k) { this.soltarVuelo(); this.obj.th += k[0]; this.obj.ph += k[1]; e.preventDefault(); } if (e.key === '+') this.zoom(.88); if (e.key === '-') this.zoom(1.14); });
  }
  soltarVuelo() { if (this.vuelo < 1) { this.vuelo = 1; Object.assign(this.obj, { th: this.orb.th, ph: this.orb.ph, d: this.orb.d }); this.obj.m = this.orb.m.clone(); } }
  zoom(k) { this.soltarVuelo(); this.obj.d = lim(this.obj.d * k, this.lims.dMin ?? this.dObj * .35, this.lims.dMax ?? this.dObj * 2); this.ocio = 0; }
  camaraTick(dt) {
    const o = this.orb, b = this.obj; this.ocio += dt;
    if (this.vuelo < 1) { this.vuelo = Math.min(1, this.vuelo + dt / 2.4); const x = this.vuelo, k = x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, a = this.desde; o.th = mez(a.th, b.th, k); o.ph = mez(a.ph, b.ph, k); o.d = mez(a.d, b.d, k) * (1 + .12 * Math.sin(Math.PI * k)); o.m.lerpVectors(a.m, b.m, k); this.camara.fov = mez(a.fov, b.fov, k); }
    else { b.ph = lim(b.ph, this.lims.phMin ?? .12, this.lims.phMax ?? 1.54); const k = 1 - Math.exp(-dt * 9); o.th += (b.th - o.th) * k; o.ph += (b.ph - o.ph) * k; o.d += (b.d - o.d) * k; o.m.lerp(b.m, k); }
    const q = this.quieto ? 0 : 1, s = this.t, th = o.th + q * Math.sin(s * .13) * .035, ph = o.ph + q * Math.sin(s * .17 + 1) * .012;
    this.camara.position.set(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)).multiplyScalar(o.d).add(o.m);
    if (this.mundo?.sueloCamara) this.camara.position.y = Math.max(this.camara.position.y, this.mundo.sueloCamara(this.camara.position));
    this.camara.lookAt(o.m); this.mundo?.camaraPropia?.(this.camara, dt); this.camara.updateProjectionMatrix(); this.camara.updateMatrixWorld();
  }
  cuadro(dtFijo) {
    const n = performance.now(); let real = (n - this.reloj) / 1000; this.reloj = n; const dt = dtFijo ?? Math.min(real, .05); if (!this.escena) return; this.t += dt;
    this.camaraTick(dt); this.mundo.tick?.(dt, this.t); if (!this.quieto) viento.value = this.t; const f = this.fin.uniforms; f.uFade.value = Math.min(1, f.uFade.value + dt * 1.1); f.uT.value = this.quieto ? 0 : this.t % 10;
    this.pintar(); if (!dtFijo && !document.hidden) this.adaptar(real);
  }
  pintar() {
    const { r, camara: c } = this, D = this.dof.uniforms, F = this.fin.uniforms;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.escena, c);
    if (this.sol) { const v = this.sol.clone().project(c), d = c.getWorldDirection(new THREE.Vector3()).dot(this.sol.clone().sub(c.position).normalize()); F.uSol.value.set(v.x * .5 + .5, v.y * .5 + .5); F.uRayos.value = (this.rayos ?? .6) * lim(d * 2.2, 0, 1); }
    let lee = this.rt; const q = this.q, pase = (m, a) => { this.qm.material = m; r.setRenderTarget(a); r.render(this.qs, this.qc); };
    if (q.ao && !this.sinAO && this.oclusion > 0) {
      const A = this.ao.uniforms, U = this.unir.uniforms; A.tD.value = U.tD.value = this.rt.depthTexture; A.uInv.value.copy(c.projectionMatrixInverse); A.uR.value = (this.radioAO ?? .11) * this.orb.d; A.uEsc.value = c.projectionMatrix.elements[5] * .5; pase(this.ao, this.rtA);
      U.tC.value = this.rt.texture; U.tA.value = this.rtA.texture; U.uNear.value = c.near; U.uFar.value = c.far; U.uFuerza.value = this.oclusion; pase(this.unir, this.rtU); lee = this.rtU;
    }
    if (D.uAp.value > 0 && q.dof) { D.tC.value = lee.texture; D.tD.value = this.rt.depthTexture; D.uNear.value = c.near; D.uFar.value = c.far; D.uFoco.value = this.mundo.foco?.() ?? this.orb.d; this.qm.material = this.dof; r.setRenderTarget(this.rt2); r.render(this.qs, this.qc); lee = this.rt2; }
    if (this.bloom.strength > 0) this.bloom.render(r, null, lee, 0, false);
    F.tC.value = lee.texture; F.tD.value = this.rt.depthTexture; const fino = q.acabado && !this.sinAO; F.uGranoF.value = fino ? 0 : 1; pase(this.fin, fino ? this.rtL : null);
    if (fino) { const A = this.acabado.uniforms; A.tC.value = this.rtL.texture; A.tD.value = this.rt.depthTexture; A.uNear.value = c.near; A.uFar.value = c.far; pase(this.acabado, null); }
  }
  /** Ajusta la resolución al equipo: fluido en un celular, nítido en una estación de trabajo. */
  adaptar(real) {
    if (real > .5) return; this.media = mez(this.media ?? .016, real, .05); this.cuenta = (this.cuenta ?? 0) + 1; if (this.cuenta < 75) return;
    const v = this.media > .029 ? this.escala * .85 : this.media < .0175 && this.escala < 1 && (this.tope ?? 0) < 3 ? this.escala * 1.08 : this.escala, e = lim(v, this.q.min, 1);
    // en automático, lo primero que se sacrifica son los efectos, no la resolución
    if (v < this.escala && this.q === CALIDADES.auto && !this.sinAO) { this.sinAO = true; this.cuenta = 0; this.media = .016; return; }
    if (Math.abs(e - this.escala) > .01) { if (e > this.escala) this.tope = (this.tope ?? 0) + 1; this.escala = e; this.medir(); } this.cuenta = 0;
  }
}
