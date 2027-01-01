// Efectos de imagen compartidos por todos los mundos: oclusión ambiental, sombras con penumbra y acabado de bordes.
import * as THREE from 'three';

/** Oclusión en el espacio de la pantalla (media resolución): cuánto cielo «ve» cada punto a partir de la profundidad. */
export const FS_AO = /* glsl */`
varying vec2 vUv;uniform sampler2D tD;uniform mat4 uInv;uniform vec2 uPx,uTam;uniform float uR,uEsc;
vec3 P(vec2 u){u=(floor(u*uTam)+.5)/uTam;vec4 p=uInv*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec2 U=vUv+.5*uPx;float d=texture2D(tD,U).x;if(d>=.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=P(U),l=P(U-vec2(uPx.x,0.)),r=P(U+vec2(uPx.x,0.)),b=P(U-vec2(0.,uPx.y)),a=P(U+vec2(0.,uPx.y));
 vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(a.z-p.z)?p-b:a-p,n=normalize(cross(dx,dy));
 float rp=min(uR*uEsc/-p.z,.2),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318,s=0.,r2=uR*uR;
 if(rp<uPx.y*1.5){gl_FragColor=vec4(1.);return;}
 for(int i=0;i<MUESTRAS;i++){float f=(float(i)+.5)/float(MUESTRAS),t=f*6.28318*3.+g;vec2 o=vec2(cos(t)*uPx.x/uPx.y,sin(t))*f*rp;vec3 v=P(U+o)-p;float vv=dot(v,v),vn=dot(v,n)+.0025*p.z;
  float k=max(r2-vv,0.)/r2;s+=k*k*max(vn/(sqrt(vv)+.02*uR),0.);}
 gl_FragColor=vec4(pow(clamp(1.-s*7.5/float(MUESTRAS),0.,1.),1.2),0.,0.,1.);}`;

/** Une la oclusión con la imagen: la suaviza sin cruzar siluetas y respeta lo que emite luz. */
export const FS_UNIR = /* glsl */`
varying vec2 vUv;uniform sampler2D tC,tD,tA;uniform vec2 uPx;uniform float uNear,uFar,uFuerza;
float z(vec2 u){float d=texture2D(tD,u).x;return uNear*uFar/(uFar-d*(uFar-uNear));}
void main(){vec3 c=texture2D(tC,vUv).rgb;float d=z(vUv),s=0.,w=0.;
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vUv+(vec2(x,y)+.01)*uPx;float k=exp(-abs(z(u)-d)/d*60.)+1e-4;s+=texture2D(tA,u).r*k;w+=k;}
 float a=mix(1.,s/w,uFuerza*(1.-smoothstep(1.,3.,dot(c,vec3(.2126,.7152,.0722)))));
 vec3 t=c/(max(c.r,max(c.g,c.b))+1e-4);gl_FragColor=vec4(c*mix(vec3(a),vec3(1.),t*.28*(1.-a)),1.);}`;

/** Último paso: alisa bordes dentados y realza el detalle fino. Solo alisa donde hay un salto de profundidad: los textos no se tocan. */
export const FS_ACABADO = /* glsl */`
varying vec2 vUv;uniform sampler2D tC,tD;uniform vec2 uPx;uniform float uT,uGrano,uNitidez,uNear,uFar;
float Z(vec2 u){return 1./(uFar-texture2D(tD,u).x*(uFar-uNear));}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453);}
void main(){vec3 m=texture2D(tC,vUv).rgb,n=texture2D(tC,vUv+vec2(0.,uPx.y)).rgb,s=texture2D(tC,vUv-vec2(0.,uPx.y)).rgb,e=texture2D(tC,vUv+vec2(uPx.x,0.)).rgb,o=texture2D(tC,vUv-vec2(uPx.x,0.)).rgb;
 float lm=L(m),ln=L(n),ls=L(s),le=L(e),lo=L(o),a=min(lm,min(min(ln,ls),min(le,lo))),b=max(lm,max(max(ln,ls),max(le,lo))),r=b-a;vec3 c;
 float z=Z(vUv);z=max(max(abs(Z(vUv+vec2(uPx.x,0.))-z),abs(Z(vUv-vec2(uPx.x,0.))-z)),max(abs(Z(vUv+vec2(0.,uPx.y))-z),abs(Z(vUv-vec2(0.,uPx.y))-z)))/z;
 if(r>max(.06,b*.16)&&z>.02){vec2 q=uPx*.5;float nw=L(texture2D(tC,vUv+vec2(-q.x,q.y)).rgb),ne=L(texture2D(tC,vUv+q).rgb),sw=L(texture2D(tC,vUv-q).rgb),se=L(texture2D(tC,vUv+vec2(q.x,-q.y)).rgb);
  vec2 d=vec2((nw+ne)-(sw+se),(nw+sw)-(ne+se));d/=min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.03125,.0078);d=clamp(d,-6.,6.)*uPx;
  vec3 A=.5*(texture2D(tC,vUv-d/6.).rgb+texture2D(tC,vUv+d/6.).rgb),B=A*.5+.25*(texture2D(tC,vUv-d*.5).rgb+texture2D(tC,vUv+d*.5).rgb);float lb=L(B);c=lb<a||lb>b?A:B;}
 else{vec3 mn=min(m,min(min(n,s),min(e,o))),mx=max(m,max(max(n,s),max(e,o))),k=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-3)),0.,1.))*-uNitidez;c=clamp((m+(n+s+e+o)*k)/(1.+4.*k),0.,1.);}
 gl_FragColor=vec4(c+(h(gl_FragCoord.xy*.71)-.5)*uGrano,1.);}`;

/**
 * Sombras con penumbra: nítidas donde el objeto toca y difusas lejos de él.
 * Seis muestras amplias resuelven casi toda la imagen; solo el borde de la sombra paga las otras dieciocho.
 */
export function suavizarSombras() {
  const t = THREE.ShaderChunk.shadowmap_pars_fragment, ini = t.indexOf('shadow = ('), fin = t.indexOf(') * 0.2;', ini);
  if (ini < 0 || fin < 0 || t.includes('borde6')) return false; // otra versión de three.js: se quedan las sombras normales
  const nuevo = /* glsl */`
				vec2 tx = texelSize * clamp( shadowRadius, 1.0, 1.6 ) * 2.3; float borde6 = 0.0;
				for ( int i = 0; i < 6; i ++ ) borde6 += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 6, phi ) * tx, shadowCoord.z ) );
				shadow = borde6 / 6.0;
				if ( borde6 > 0.01 && borde6 < 5.99 ) {
					float lejos = 0.0;
					#ifdef USE_REVERSED_DEPTH_BUFFER
						float salto = 0.018;
					#else
						float salto = - 0.018;
					#endif
					for ( int i = 0; i < 6; i ++ ) lejos += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 6, phi ) * tx, shadowCoord.z + salto ) );
					vec2 rs = tx * mix( 0.45, 1.0, clamp( ( 6.0 - lejos ) / ( 6.0 - borde6 ), 0.0, 1.0 ) );
					shadow = 0.0;
					for ( int i = 0; i < 12; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 12, phi ) * rs, shadowCoord.z ) );
					shadow /= 12.0;
				}`;
  THREE.ShaderChunk.shadowmap_pars_fragment = t.slice(0, ini) + nuevo + t.slice(fin + ') * 0.2;'.length);
  return true;
}

/** Perfiles de calidad. `pr`: densidad de píxeles máxima; `min`: hasta dónde puede bajar la resolución sola. */
export const CALIDADES = {
  auto: { n: 'Automática', pr: 2, sobre: 1, min: .45, ao: true, acabado: true, dof: true },
  alta: { n: 'Alta', pr: 2, sobre: 1.5, min: .75, ao: true, acabado: true, dof: true },
  ligera: { n: 'Ligera', pr: 1, sobre: 1, min: .45, ao: false, acabado: false, dof: false }
};
