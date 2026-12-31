// Balance de energía de la Tierra, simplificado y declarado: sirve para entender, no para predecir.
export const S = 1361, SIGMA = 5.670374e-8, C0 = 280, T0 = 13.7, SENS = 3, ALBEDO0 = .3, NUBES0 = .5;
export const LAMBDA = SENS / (5.35 * Math.LN2); // K por W/m² (incluye retroalimentaciones)
export const forzamiento = co2 => 5.35 * Math.log(co2 / C0);

/** Temperatura de equilibrio (°C): S(1−α)/4 = ε σ T⁴, con ε ajustada al CO₂; las nubes enfrían en neto. */
export function temperaturaEq(co2, albedo = ALBEDO0, nubes = NUBES0) {
  const TK = T0 + 273.15 + SENS * Math.log2(co2 / C0), eps = S * (1 - ALBEDO0) / 4 / (SIGMA * TK ** 4);
  return (S * (1 - albedo) / 4 / (eps * SIGMA)) ** .25 - 273.15 - LAMBDA * 20 * (nubes - NUBES0);
}

// Concentración (ppm) aproximada: datos históricos y tres futuros ilustrativos.
const HIST = [[1850, 285], [1900, 296], [1950, 311], [1980, 339], [2000, 370], [2020, 414]];
const FUT = {
  bajo: [[2020, 414], [2040, 455], [2060, 470], [2080, 460], [2100, 440]],
  medio: [[2020, 414], [2040, 470], [2060, 530], [2080, 575], [2100, 600]],
  alto: [[2020, 414], [2040, 490], [2060, 620], [2080, 830], [2100, 1130]]
};
const interp = (tabla, x) => { let i = 1; while (i < tabla.length - 1 && x > tabla[i][0]) i++; const [a, u] = tabla[i - 1], [b, v] = tabla[i]; return u + (v - u) * Math.min(1, Math.max(0, (x - a) / (b - a))); };
export const concentracion = (anio, escenario = 'medio') => interp(anio <= 2020 ? HIST : FUT[escenario] ?? FUT.medio, anio);

// Serie año a año con inercia térmica (el océano tarda en calentarse) y nivel del mar semiempírico.
export const TAU = 22, K_MAR = .32; // años; cm por año y por °C
const cache = {};
export function serie(escenario = 'medio') {
  if (cache[escenario]) return cache[escenario];
  const T = [], mar = []; let t = temperaturaEq(concentracion(1850, escenario)), h = 0, base = 0;
  for (let a = 1850; a <= 2100; a++) {
    if (a > 1850) t += (temperaturaEq(concentracion(a, escenario)) - t) / TAU;
    T.push(t); if (a <= 1900) base += t / 51;
  }
  for (let i = 0; i < T.length; i++) { h += K_MAR * Math.max(0, T[i] - base); mar.push(h); }
  return cache[escenario] = { T, mar, base };
}
export const enSerie = (arr, anio) => { const u = Math.min(250, Math.max(0, anio - 1850)), i = Math.floor(u); return arr[i] + (arr[Math.min(250, i + 1)] - arr[i]) * (u - i); };
/** Referencia 1850–1900. */
export const BASE = serie('medio').base;
export const T2020 = enSerie(serie('medio').T, 2020), MAR2020 = enSerie(serie('medio').mar, 2020);

/**
 * Estado de destino. Con histórico: temperatura del año (con inercia) más el efecto de albedo y nubes.
 * Sin histórico: equilibrio del CO₂ elegido.
 */
export function objetivo({ co2, albedo, nubes, anio, escenario, historico }) {
  const c = historico ? concentracion(anio, escenario) : co2, Teq = temperaturaEq(c, albedo, nubes);
  const ajuste = Teq - temperaturaEq(c);
  const T = historico ? enSerie(serie(escenario).T, anio) + ajuste : Teq;
  // Sin histórico: nivel al que llegaría el mar en cerca de un siglo (unos 30 cm por °C).
  const mar = historico ? enSerie(serie(escenario).mar, anio) + 30 * ajuste : MAR2020 + 30 * (Teq - T2020);
  // El nivel se limita a lo que la costa del modelo puede mostrar.
  return { co2: c, T, Teq, mar: Math.min(200, Math.max(-120, mar)) };
}
/** Flujos (W/m²): la diferencia entre lo que entra y lo que sale calienta o enfría. */
export function flujos(T, Teq, albedo, nubes) {
  const entra = S * (1 - albedo) / 4 - 50 * (nubes - NUBES0);
  return { entra, sale: entra - (Teq - T) / LAMBDA };
}
/** Latitud (grados) donde empieza el hielo, a modo ilustrativo. */
export const latitudHielo = (T, albedo = ALBEDO0) => Math.min(88, Math.max(4, 68 + (T - T0) * (T > T0 ? 3 : 2.3) - (albedo - ALBEDO0) * 20));
