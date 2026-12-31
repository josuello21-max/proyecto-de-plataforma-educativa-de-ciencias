// ——— Elementos 1–20: símbolo, nombre, masa, isótopos estables o de vida muy larga (nº de neutrones) ———
export const ELEM = [null, ['H', 'Hidrógeno', 1.008, [0, 1]], ['He', 'Helio', 4.0026, [1, 2]], ['Li', 'Litio', 6.94, [3, 4]], ['Be', 'Berilio', 9.0122, [5]], ['B', 'Boro', 10.81, [5, 6]], ['C', 'Carbono', 12.011, [6, 7]], ['N', 'Nitrógeno', 14.007, [7, 8]], ['O', 'Oxígeno', 15.999, [8, 9, 10]], ['F', 'Flúor', 18.998, [10]], ['Ne', 'Neón', 20.18, [10, 11, 12]], ['Na', 'Sodio', 22.99, [12]], ['Mg', 'Magnesio', 24.305, [12, 13, 14]], ['Al', 'Aluminio', 26.982, [14]], ['Si', 'Silicio', 28.085, [14, 15, 16]], ['P', 'Fósforo', 30.974, [16]], ['S', 'Azufre', 32.06, [16, 17, 18, 20]], ['Cl', 'Cloro', 35.45, [18, 20]], ['Ar', 'Argón', 39.95, [18, 20, 22]], ['K', 'Potasio', 39.098, [20, 21, 22]], ['Ca', 'Calcio', 40.078, [20, 22, 23, 24, 26, 28]]];
export const ORB = [['1s', 1, 0, 2], ['2s', 2, 0, 2], ['2p', 2, 1, 6], ['3s', 3, 0, 2], ['3p', 3, 1, 6], ['4s', 4, 0, 2]];
export function configuracion(e) { const r = []; for (const [n, N, l, c] of ORB) { if (e <= 0) break; const k = Math.min(c, e); r.push({ n, N, l, k }); e -= k; } return r; }
export const capas = e => { const s = [0, 0, 0, 0]; for (const o of configuracion(e)) s[o.N - 1] += o.k; return s.filter(Boolean); };
/** Carga nuclear efectiva (reglas de Slater). */
export function zef(Z, cfg, o) { let s = 0; for (const p of cfg) { const mismo = p.N === o.N; if (mismo) s += (p.k - (p.n === o.n ? 1 : 0)) * (o.N === 1 ? .3 : .35); else if (p.N === o.N - 1) s += p.k * .85; else if (p.N < o.N - 1) s += p.k; } return Math.max(Z - s, .3); }

// ——— Reacciones del laboratorio ———
export const MOL = {
  H2: { f: 'H₂', n: 'hidrógeno', a: [['H', -.37, 0, 0], ['H', .37, 0, 0]], b: [[0, 1, 1]] }, O2: { f: 'O₂', n: 'oxígeno', a: [['O', -.6, 0, 0], ['O', .6, 0, 0]], b: [[0, 1, 2]] }, N2: { f: 'N₂', n: 'nitrógeno', a: [['N', -.55, 0, 0], ['N', .55, 0, 0]], b: [[0, 1, 3]] }, Cl2: { f: 'Cl₂', n: 'cloro', a: [['Cl', -.99, 0, 0], ['Cl', .99, 0, 0]], b: [[0, 1, 1]] },
  C: { f: 'C', n: 'carbono', a: [['C', 0, 0, 0]], b: [] }, Na: { f: 'Na', n: 'sodio', a: [['Na', 0, 0, 0]], b: [] }, CH4: { f: 'CH₄', n: 'metano', a: [['C', 0, 0, 0], ['H', .63, .63, .63], ['H', -.63, -.63, .63], ['H', -.63, .63, -.63], ['H', .63, -.63, -.63]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  H2O: { f: 'H₂O', n: 'agua', a: [['O', 0, .2, 0], ['H', .757, -.387, 0], ['H', -.757, -.387, 0]], b: [[0, 1, 1], [0, 2, 1]] }, CO2: { f: 'CO₂', n: 'dióxido de carbono', a: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], b: [[0, 1, 2], [0, 2, 2]] }, NH3: { f: 'NH₃', n: 'amoníaco', a: [['N', 0, .2, 0], ['H', .94, -.18, 0], ['H', -.47, -.18, .81], ['H', -.47, -.18, -.81]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] }, HCl: { f: 'HCl', n: 'cloruro de hidrógeno', a: [['Cl', -.3, 0, 0], ['H', .97, 0, 0]], b: [[0, 1, 1]] }, NaCl: { f: 'NaCl', n: 'cloruro de sodio', a: [['Na', -1.18, 0, 0], ['Cl', 1.18, 0, 0]], b: [], ion: true }
};
export const REACC = [
  { id: 'agua', r: { H2: 2, O2: 1 }, p: { H2O: 2 }, dH: -571.7, ver: 'agua', nota: 'Al enfriarse, el vapor se condensa y aparece agua líquida.' }, { id: 'metano', r: { CH4: 1, O2: 2 }, p: { CO2: 1, H2O: 2 }, dH: -890.8, ver: 'llama', nota: 'Es la llama azul de una estufa de gas.' }, { id: 'co2', r: { C: 1, O2: 1 }, p: { CO2: 1 }, dH: -393.5, ver: 'gas', nota: 'Así arde el carbón. El gas formado es invisible.' },
  { id: 'amoniaco', r: { N2: 1, H2: 3 }, p: { NH3: 2 }, dH: -91.8, ver: 'gas', nota: 'En la industria necesita hierro como catalizador y alta presión. Es la base de los fertilizantes.' }, { id: 'hcl', r: { H2: 1, Cl2: 1 }, p: { HCl: 2 }, dH: -184.6, ver: 'gas', nota: 'Disuelto en agua se llama ácido clorhídrico.' }, { id: 'sal', r: { Na: 2, Cl2: 1 }, p: { NaCl: 2 }, dH: -822.3, ver: 'sal', nota: 'Un metal que reacciona con violencia y un gas tóxico forman la sal de mesa.' }];
export const contar = m => { const c = {}; for (const [id, n] of Object.entries(m)) for (const [e] of MOL[id].a) c[e] = (c[e] || 0) + n; return c; };
/** Busca la reacción posible, cuántas veces ocurre y qué sobra (reactivo limitante). */
export function reaccionar(mezcla) {
  const op = REACC.map(R => ({ R, veces: Math.min(...Object.entries(R.r).map(([k, n]) => Math.floor((mezcla[k] || 0) / n))) })).filter(x => x.veces > 0).sort((a, b) => Object.keys(b.R.r).reduce((s, k) => s + b.R.r[k], 0) * b.veces - Object.keys(a.R.r).reduce((s, k) => s + a.R.r[k], 0) * a.veces);
  if (!op.length) return null; const { R, veces } = op[0], sobra = {}; for (const [k, n] of Object.entries(mezcla)) { const q = n - (R.r[k] || 0) * veces; if (q > 0) sobra[k] = q; } return { R, veces, sobra };
}

// ——— Titulación con NaOH: balance de carga exacto ———
export function pH({ Ca = .1, Va = 25, Cb = .1, Vb = 0, Ka = Infinity }) {
  const V = Va + Vb, na = Ca * Va / V, nb = Cb * Vb / V, f = p => { const h = 10 ** -p; return h + nb - 1e-14 / h - (Ka === Infinity ? na : na * Ka / (Ka + h)); };
  let a = -1, b = 15; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; f(m) > 0 ? a = m : b = m; } return (a + b) / 2;
}
export const INDIC = {
  fenolftaleina: { n: 'Fenolftaleína', c: p => { const t = 1 / (1 + 10 ** (9.3 - p)); return [mezc(.93, .93, t), mezc(.96, .12, t), mezc(1, .55, t), .06 + .8 * t]; } },
  azul: { n: 'Azul de bromotimol', c: p => { const t = 1 / (1 + 10 ** (7.1 - p)), v = 4 * t * (1 - t); return [mezc(.98, .04, t) * (1 - .55 * v), mezc(.78, .25, t) + .12 * v, mezc(.05, .9, t) * (1 - .4 * v), .75]; } },
  repollo: { n: 'Repollo morado', c: p => { const P = [[0, .86, .05, .16], [3, .86, .16, .4], [5, .62, .22, .62], [7, .36, .24, .7], [8.5, .16, .36, .78], [10.5, .1, .6, .5], [12, .45, .72, .2], [14, .9, .82, .12]]; let i = 0; while (i < P.length - 2 && p > P[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (p - P[i][0]) / (P[i + 1][0] - P[i][0]))); return [1, 2, 3].map(k => mezc(P[i][k], P[i + 1][k], t)).concat(.75); } }
};
const mezc = (a, b, t) => a + (b - a) * t;

// ——— Dinámica molecular: argón con potencial de Lennard-Jones (unidades reducidas) ———
export const ARGON = { eps: 119.8, sigma: 3.405e-10, P0: 41.9e6 }; // K, m, Pa
export class Moleculas {
  constructor(n = 216, L = 7.2, H = 7.2) { this.n = n; this.L = L; this.H = H; this.T = .4; this.x = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.a = new Float64Array(n * 3); this.imp = 0; this.tP = 0; this.P = 0; this.solido(); }
  solido() { const s = 1.6, a = s / 2; let i = 0; const c = Math.ceil(Math.cbrt(this.n / 4)); for (let y = 0; y < 20 && i < this.n; y++) for (let x = 0; x < c && i < this.n; x++) for (let z = 0; z < c && i < this.n; z++) for (const [p, q, r] of [[0, 0, 0], [a, a, 0], [a, 0, a], [0, a, a]]) { if (i >= this.n) break; this.x.set([(x - c / 2) * s + p + .4, y * s + q + .9, (z - c / 2) * s + r + .4], i * 3); i++; } for (let k = 0; k < this.n * 3; k++) this.v[k] = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * Math.sqrt(this.T); this.fuerzas(); }
  fuerzas() {
    const { n, x, a, L, H } = this, h = L / 2; a.fill(0); let vir = 0, U = 0;
    for (let i = 0; i < n; i++) { const i3 = i * 3, X = x[i3], Y = x[i3 + 1], Z = x[i3 + 2]; let ax = 0, ay = 0, az = 0;
      for (let j = i + 1; j < n; j++) { const j3 = j * 3, dy = Y - x[j3 + 1]; if (dy > 2.5 || dy < -2.5) continue; const dx = X - x[j3], dz = Z - x[j3 + 2], r2 = dx * dx + dy * dy + dz * dz; if (r2 > 6.25) continue; const q = 1 / Math.max(r2, .64), s = q * q * q, f = Math.min(24 * q * s * (2 * s - 1), 400); U += 4 * s * (s - 1); vir += f * r2; ax += f * dx; ay += f * dy; az += f * dz; a[j3] -= f * dx; a[j3 + 1] -= f * dy; a[j3 + 2] -= f * dz; }
      const w = (p, m) => { const d = p < m ? m - p : 0; return d * 160; }, e = .5, fx = w(X, -h + e) - w(-X, -h + e), fz = w(Z, -h + e) - w(-Z, -h + e), fy = w(Y, e) - w(-Y, -H + e); this.imp += Math.abs(fx) + Math.abs(fz) + Math.abs(fy); a[i3] += ax + fx; a[i3 + 1] += ay + fy - (this.gr ?? .06); a[i3 + 2] += az + fz; }
    this.U = U / n; this.vir = vir;
  }
  paso(dt = .005) { const { n, x, v, a } = this; for (let i = 0; i < n * 3; i++) { v[i] += a[i] * dt / 2; x[i] += v[i] * dt; } this.imp = 0; this.fuerzas(); let K = 0; for (let i = 0; i < n * 3; i++) { v[i] += a[i] * dt / 2; K += v[i] * v[i]; } this.Tm = K / (3 * n); const l = this.termo === false ? 1 : Math.sqrt(Math.max(.8, 1 + dt / .25 * (this.T / Math.max(this.Tm, 1e-6) - 1))); if (l !== 1) for (let i = 0; i < n * 3; i++) v[i] *= l; const area = 2 * this.L * this.L + 4 * this.L * this.H; this.P += (this.imp / area - this.P) * .004; }
  get volumen() { return (this.L - .6) ** 2 * (this.H - .6); }
}
