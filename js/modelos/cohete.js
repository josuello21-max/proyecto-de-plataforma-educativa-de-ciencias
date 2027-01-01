// Cohete escolar: F = m·a con masa variable, gravedad de cada planeta, arrastre cuadrático y paracaídas.
// Modelo educativo. La rapidez de salida del gas es un supuesto fijo; no describe ningún motor ni combustible real.
export const G = { tierra: 9.81, luna: 1.62, marte: 3.72 };
export const RHO = { tierra: 1.225, luna: 0, marte: .02 }; // densidad del aire cerca del suelo, kg/m³ (se toma constante)
export const VE = 800;        // m/s, rapidez de salida del gas (supuesta)
export const CDA = .0038;     // m², coeficiente de arrastre × área del cohete
export const CDA_P = .75;     // m², coeficiente de arrastre × área del paracaídas
export const DT = .005, SUAVE = 10; // paso (s) y rapidez máxima de un aterrizaje sin daño (m/s)

export const rho = p => p.aire === false ? 0 : RHO[p.planeta];
export const peso = p => (p.masa + p.combustible) * G[p.planeta];
export const despega = p => p.empuje > peso(p);
export const consumo = p => p.empuje / VE; // kg/s
export const duracionMotor = p => p.combustible / consumo(p);
/** Rapidez que ganaría el cohete sin gravedad ni aire (ecuación de Tsiolkovski). */
export const tsiolkovski = p => VE * Math.log((p.masa + p.combustible) / p.masa);

export const inicial = p => ({ t: 0, h: 0, v: 0, a: 0, fuel: p.combustible, volo: false, apogeo: false, tApogeo: 0, chute: 0, fin: false, empuje: false });

/** Avanza el estado `e` un intervalo dt. */
export function paso(e, dt, p) {
  if (e.fin) return e;
  const g = G[p.planeta], m = p.masa + e.fuel;
  const dm = Math.min(e.fuel, consumo(p) * dt), dtm = dm > 0 ? dm / consumo(p) : 0; // parte del paso con motor
  const T = dm > 0 ? p.empuje * dtm / dt : 0, r = rho(p);
  const arrastre = .5 * r * (CDA + CDA_P * e.chute) * e.v * Math.abs(e.v); // N, opuesto a la velocidad
  e.fuel -= dm; if (e.fuel < 1e-12) e.fuel = 0; e.empuje = dm > 0; e.t += dt;
  if (!e.volo && T <= m * g) { e.a = 0; e.v = 0; e.h = 0; if (!e.fuel) e.fin = true; return e; } // el suelo lo sostiene
  const v0 = e.v, impulso = dm > 0 ? VE * Math.log(m / (m - dm)) : 0; // solución exacta de la ecuación del cohete
  let dv = impulso - g * dt - arrastre / m * dt;
  // el arrastre nunca puede invertir el movimiento (paracaídas recién abierto)
  const sinAire = impulso - g * dt; if (r && Math.abs(arrastre / m * dt) > Math.abs(v0)) dv = sinAire - v0;
  e.v += dv; e.a = dv / dt; e.h += (v0 + e.v) / 2 * dt; e.volo = true;
  if (!e.apogeo && v0 > 0 && e.v <= 0) { e.apogeo = true; e.tApogeo = e.t; }
  if (e.apogeo) e.chute = Math.min(1, e.chute + dt / 1.2);
  if (e.h <= 0 && e.v <= 0) { e.impacto = -e.v; e.h = 0; e.v = 0; e.a = 0; e.fin = true; e.chute = 0; }
  return e;
}

/** Vuelo completo, calculado por adelantado, con muestras cada `cada` segundos. */
export function simular(p, cada = .02) {
  const e = inicial(p), m = [{ t: 0, h: 0, v: 0, a: 0, fuel: e.fuel, chute: 0, empuje: false }];
  let hmax = 0, vmax = 0, prox = cada, tDespegue = null;
  for (let i = 0; i < 1e6 && !e.fin; i++) {
    paso(e, DT, p);
    if (e.volo && tDespegue === null) tDespegue = e.t;
    hmax = Math.max(hmax, e.h); vmax = Math.max(vmax, e.v);
    if (e.t >= prox - 1e-9 || e.fin) { m.push({ t: e.t, h: e.h, v: e.v, a: e.a, fuel: e.fuel, chute: e.chute, empuje: e.empuje }); prox += cada; }
  }
  return { muestras: m, hmax, vmax, tDespegue, tApogeo: e.apogeo ? e.tApogeo : null, tFin: e.t, impacto: e.impacto ?? 0, volo: e.volo };
}
