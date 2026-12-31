// Balance diario de agua y solutos en el riñón (modelo didáctico). No depende de three.js.
export const PAR = {
  filtrado: 180,        // L/día de filtrado glomerular
  comida: 1,            // L/día de agua que aportan la comida y el metabolismo
  insensible: .9,       // L/día perdidos al respirar, por la piel y en las heces
  sudorMax: 3,          // L/día de sudor con calor = 1
  base: 500,            // mOsm/día de urea, potasio y otros desechos
  mosmSal: 2000 / 58.44,// mOsm por gramo de NaCl (dos iones)
  cMin: 50, cMax: 1200, // mOsm/L: lo más diluido y lo más concentrado que logra el riñón
  oMin: .5, oMax: 20,   // L/día
  vejiga: .5,           // L
  diaEnSeg: 60          // un día simulado dura un minuto en pantalla
};
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const sudor = calor => PAR.sudorMax * lim(calor, 0, 1);
export const solutos = sal => PAR.base + PAR.mosmSal * lim(sal, 0, 15);

/** Régimen diario para agua bebida (L), sal (g) y calor (0–1). */
export function diario(agua, sal, calor) {
  const s = sudor(calor), carga = solutos(sal);
  const libre = agua + PAR.comida - PAR.insensible - s;                  // lo que sobraría
  const orina = lim(libre, Math.max(PAR.oMin, carga / PAR.cMax), Math.min(PAR.oMax, carga / PAR.cMin));
  const concentracion = carga / orina;
  const balance = libre - orina;                                          // < 0: el cuerpo se deshidrata
  const adh = lim(Math.log(concentracion / PAR.cMin) / Math.log(PAR.cMax / PAR.cMin) + Math.max(0, -balance) * .1, 0, 1);
  return { filtrado: PAR.filtrado, sudor: s, carga, orina, concentracion, balance, adh, reabsorbido: PAR.filtrado - orina, color: colorOrina(concentracion) };
}
export const colorOrina = c => c < 280 ? 'clara' : c < 700 ? 'amarilla' : 'oscura';

export const crearRinon = () => ({ vejiga: .15, vaciados: 0, dia: 0, mezcla: 484, llena: false });
/** Llena la vejiga durante `dt` segundos de pantalla. */
export function pasoRinon(s, dt, orina, concentracion) {
  const d = dt / PAR.diaEnSeg, entra = orina * d / PAR.vejiga; s.dia += d;
  const nuevo = Math.min(1, s.vejiga + entra), a = nuevo - s.vejiga;
  if (nuevo > 0) s.mezcla = (s.mezcla * s.vejiga + concentracion * a) / nuevo;
  s.vejiga = nuevo; s.llena = nuevo >= 1; return s;
}
/** Vacía la vejiga; devuelve los litros que salieron. */
export function vaciar(s) { const v = s.vejiga * PAR.vejiga; if (s.vejiga > .1) s.vaciados++; s.vejiga = 0; s.llena = false; return v; }
