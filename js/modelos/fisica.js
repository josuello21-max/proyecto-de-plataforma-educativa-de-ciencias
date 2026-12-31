// ——— Balón en vuelo: gravedad + arrastre + Magnus (RK4) ———
export const BALON = { m: .43, r: .11, g: 9.81, rho: 1.2 };
/** Coeficiente de arrastre con caída brusca cerca de 12 m/s (transición a capa límite turbulenta). */
export const cd = v => .18 + .29 / (1 + Math.exp((v - 12.2) / 1.1));
/** Coeficiente de sustentación por giro según el parámetro S = ωr/v. */
export const cl = S => S <= 0 ? 0 : 1 / (2 + 1 / S);
export function aceleracion(v, w, { aire = true, g = BALON.g } = {}) {
  const V = Math.hypot(...v); if (!aire || V < 1e-6) return [0, -g, 0]; const A = Math.PI * BALON.r ** 2, k = .5 * BALON.rho * A / BALON.m;
  const x = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]], W = Math.hypot(...x), L = k * cl(Math.hypot(...w) * BALON.r / V) * V * V, D = k * cd(V) * V;
  return v.map((c, i) => -D * c + (W > 1e-9 ? L * x[i] / W : 0) - (i === 1 ? g : 0));
}
export function pasoBalon(e, dt, o) {
  const f = (p, v) => [v, aceleracion(v, e.w, o)], s = (a, b, k) => a.map((c, i) => c + b[i] * k);
  const [a1, b1] = f(e.p, e.v), [a2, b2] = f(s(e.p, a1, dt / 2), s(e.v, b1, dt / 2)), [a3, b3] = f(s(e.p, a2, dt / 2), s(e.v, b2, dt / 2)), [a4, b4] = f(s(e.p, a3, dt), s(e.v, b3, dt));
  e.p = e.p.map((c, i) => c + dt / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i])); e.v = e.v.map((c, i) => c + dt / 6 * (b1[i] + 2 * b2[i] + 2 * b3[i] + b4[i]));
  if (o?.aire !== false) e.w = e.w.map(c => c * Math.exp(-dt * .12)); return e;
}
/** Patada (solo ~21 % del impulso tangencial máximo se vuelve giro, por el deslizamiento; da hasta ~1000 rpm): impulso J = F·Δt aplicado fuera del centro → velocidad y giro (esfera hueca, I = ⅔ m r²). h y k van de −1 a 1 (en radios). */
export function patada({ F, dt = .01, h = 0, k = 0, az = 0, el = .3 }) {
  const J = F * dt, { m, r } = BALON, off = Math.min(1, Math.hypot(h, k)), v = J / m * (1 - .35 * off * off), w = J * r * .21 / (2 / 3 * m * r * r);
  return { v: [v * Math.cos(el) * Math.sin(az), v * Math.sin(el), -v * Math.cos(el) * Math.cos(az)], w: [-k * w, h * w, 0], J, rapidez: v };
}

// ——— Circuito resistivo: análisis nodal ———
export function resolverCircuito(n, elems) { // nodo 0 = tierra; {a,b,R} o {a,b,V} (a = +)
  const fs = elems.filter(e => e.V !== undefined), N = n - 1 + fs.length, A = Array.from({ length: N }, () => new Float64Array(N + 1)), q = (i, j, x) => { if (i > 0 && j > 0) A[i - 1][j - 1] += x; };
  for (let i = 0; i < n - 1; i++) A[i][i] += 1e-12;
  for (const e of elems) if (e.R !== undefined && e.R < 1e9) { const g = 1 / e.R; q(e.a, e.a, g); q(e.b, e.b, g); q(e.a, e.b, -g); q(e.b, e.a, -g); }
  fs.forEach((e, k) => { const r = n - 1 + k; if (e.a) { A[r][e.a - 1] = 1; A[e.a - 1][r] = 1; } if (e.b) { A[r][e.b - 1] = -1; A[e.b - 1][r] = -1; } A[r][N] = e.V; });
  for (let c = 0; c < N; c++) { let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c] || 1e-18; for (let r = 0; r < N; r++) if (r !== c) { const k = A[r][c] / d; if (k) for (let j = c; j <= N; j++) A[r][j] -= k * A[c][j]; } }
  const x = A.map((r, i) => r[N] / (r[i] || 1e-18)), V = [0, ...x.slice(0, n - 1)]; return { V, I: elems.map(e => e.V !== undefined ? -x[n - 1 + fs.indexOf(e)] : e.R < 1e9 ? (V[e.a] - V[e.b]) / e.R : 0) };
}

// ——— Esclusas y flotación ———
export const ESCLUSA = { largo: 304.8, ancho: 33.53, g: 9.81, rho: 1000 };
/** Vaciado por gravedad entre dos cámaras (Torricelli). Devuelve los nuevos niveles. */
export function igualar(h1, h2, A1, A2, area, dt, C = .7) { const d = h1 - h2, s = Math.sign(d), Q = C * area * Math.sqrt(2 * ESCLUSA.g * Math.abs(d)); let V = Q * dt, eq = Math.abs(d) * (A1 === Infinity ? A2 : A2 === Infinity ? A1 : A1 * A2 / (A1 + A2)); V = Math.min(V, eq); return [A1 === Infinity ? h1 : h1 - s * V / A1, A2 === Infinity ? h2 : h2 + s * V / A2, V]; }
/** Calado de un casco de bloque: el peso iguala al empuje (Arquímedes). */
export const calado = (masa, L, B, Cb = .8, rho = 1000) => masa / (rho * L * B * Cb);
/** Fuerza hidrostática neta sobre una compuerta de ancho b con profundidades h1 y h2. */
export const fuerzaCompuerta = (h1, h2, b, rho = 1000) => .5 * rho * 9.81 * b * (h1 * h1 - h2 * h2);

// ——— Órbitas ———
export function kepler(M, e) { M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; let E = e < .8 ? M : Math.PI; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }
export const periodo = a => Math.sqrt(a ** 3); // años, a en ua
/** Horas de luz por latitud y día del año, para una inclinación axial dada (sin refracción). */
export function horasLuz(lat, dia, incl = 23.44) { const d = Math.asin(Math.sin(incl * Math.PI / 180) * Math.sin(2 * Math.PI * (dia - 80) / 365.25)), x = -Math.tan(lat * Math.PI / 180) * Math.tan(d); return x >= 1 ? 0 : x <= -1 ? 24 : 24 / Math.PI * Math.acos(x); }
