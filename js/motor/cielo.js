import * as THREE from 'three'; import { GLSL_RUIDO } from './util.js';
/** Cúpula de cielo con sol, bruma y nubes en movimiento. */
export function cielo({ cenit = 0x2f6fb8, horizonte = 0xcfe3ee, sol = [.4, .6, .3], colSol = 0xfff0d0, brillo = 1, nubes = .5, radio = 180, estrellas = 0 }) {
  const u = { a: { value: new THREE.Color(cenit) }, b: { value: new THREE.Color(horizonte) }, s: { value: new THREE.Vector3(...sol).normalize() }, cs: { value: new THREE.Color(colSol) }, k: { value: brillo }, n: { value: nubes }, t: { value: 0 }, e: { value: estrellas } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(radio, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}', fragmentShader: `varying vec3 p;uniform vec3 a,b,s,cs;uniform float k,n,t,e;${GLSL_RUIDO}
   void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(b,a,pow(h,.55));float m=max(dot(d,s),0.);c+=cs*(pow(m,6.)*.18+pow(m,60.)*.6+smoothstep(.9994,.9998,m)*18.);
   if(n>0.&&d.y>.02){vec2 q=d.xz/(d.y+.12)*1.3+t*.006;float f=fbm(vec3(q,t*.004)),g=fbm(vec3(q*2.7,3.));float w=smoothstep(.52,.78,f*.75+g*.3)*n*smoothstep(.02,.22,d.y);c=mix(c,mix(vec3(.75,.8,.86),vec3(1.25),smoothstep(.4,.9,g))*(.7+pow(m,3.)*.8),w);}
   if(e>0.){vec3 g=floor(d*170.);float r=h31(g);if(r>.996){vec3 q=fract(d*170.)-.5;c+=e*smoothstep(.4,0.,length(q))*(r-.996)*700.*vec3(.9,.95,1.);}}
   gl_FragColor=vec4(c*k,1.);}` }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u; return m;
}
export function polvo(n, caja, color = 0xffe9c0, tam = .05, alfa = .6) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * caja[0]; p[i * 3 + 1] = Math.random() * caja[1]; p[i * 3 + 2] = (Math.random() - .5) * caja[2]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const u = { t: { value: 0 }, c: { value: new THREE.Color(color) }, s: { value: tam }, a: { value: alfa } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'uniform float t,s;varying float v;void main(){vec3 p=position;p+=vec3(sin(t*.3+p.y*3.+p.x),sin(t*.21+p.x*5.),cos(t*.27+p.y*2.))*.35;v=.5+.5*sin(t*1.3+p.x*40.);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=s*900./-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c;uniform float a;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*v*smoothstep(.5,0.,d));}' })); m.userData.u = u; m.frustumCulled = false; return m;
}
/** Fondo microscópico desenfocado: manchas suaves de color con profundidad. */
export function fondo(a, b, c, fuerza = 1) {
  const u = { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, c: { value: new THREE.Color(c) }, f: { value: fuerza } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}', fragmentShader: `varying vec3 p;uniform vec3 a,b,c;uniform float f;${GLSL_RUIDO}void main(){vec3 d=normalize(p);float n=fbm(d*2.2),q=fbm(d*3.1+7.);vec3 k=mix(a,b,smoothstep(.35,.75,n));k=mix(k,c,smoothstep(.45,.8,q)*.8);for(int i=0;i<16;i++){float s=float(i);vec3 e=normalize(vec3(sin(s*12.9),sin(s*7.7+1.)*.7,cos(s*5.3+s)));float r=.05+.07*fract(s*.37),l=length(d-e);k+=mix(b,c,fract(s*.61))*(smoothstep(r,r*.72,l)*.16+smoothstep(r*.1,0.,abs(l-r*.86))*.12);}gl_FragColor=vec4(k*f,1.);}` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
