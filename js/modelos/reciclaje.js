// Los tiempos de degradación son ESTIMACIONES con mucha incertidumbre: dependen del sol, el calor, el agua y los microbios,
// y nadie ha podido observar los más largos. Por eso cada material tiene un intervalo [mínimo, máximo] en años.
export const CONTENEDORES = ['papel', 'plástico', 'vidrio', 'orgánico', 'resto'];
export const OBJETOS = {
  periodico: { n: 'Periódico', va: 'papel', kg: .25, t: [.1, .5], dura: '≈ 1 a 6 meses' },
  carton: { n: 'Caja de cartón', va: 'papel', kg: .3, t: [.2, 1], dura: '≈ 2 meses a 1 año' },
  botella: { n: 'Botella de plástico', va: 'plástico', kg: .05, t: [100, 500], dura: '¿100 a 500 años o más?' },
  bolsa: { n: 'Bolsa plástica', va: 'plástico', kg: .01, t: [20, 500], dura: '¿20 a 500 años?' },
  vidrio: { n: 'Botella de vidrio', va: 'vidrio', kg: .35, t: [4000, 1e6], dura: 'miles de años o más' },
  frasco: { n: 'Frasco de vidrio', va: 'vidrio', kg: .25, t: [4000, 1e6], dura: 'miles de años o más' },
  banano: { n: 'Cáscara de banano', va: 'orgánico', kg: .1, t: [.05, .2], dura: '≈ 3 semanas a 2 meses' },
  manzana: { n: 'Corazón de manzana', va: 'orgánico', kg: .08, t: [.1, .3], dura: '≈ 1 a 4 meses' },
  panal: { n: 'Pañal usado', va: 'resto', kg: .2, t: [250, 500], dura: '¿250 a 500 años?' },
  envoltura: { n: 'Envoltura metalizada', va: 'resto', kg: .01, t: [50, 100], dura: '¿50 a 100 años o más?' }
};
/** Objetos olvidados en la playa; `degradado` sigue este orden. */
export const PLAYA = ['banano', 'periodico', 'bolsa', 'botella', 'vidrio', 'panal'];
/** Fracción estimada ya degradada (0–1) usando el centro geométrico del intervalo. El plástico se rompe en pedacitos: no desaparece limpio. */
export function degradacion(id, anios) { const [a, b] = OBJETOS[id].t; return Math.min(1, Math.max(0, anios / Math.sqrt(a * b))); }
/** 'entero' antes del mínimo, 'quizás' dentro del intervalo, 'degradado' pasado el máximo. */
export function certeza(id, anios) { const [a, b] = OBJETOS[id].t; return anios < a ? 'entero' : anios < b ? 'quizás' : 'degradado'; }

export function marcador() { return { aciertos: 0, errores: 0, racha: 0, mejor: 0, enRelleno: 0, recuperado: 0, organico: 0 }; }
const r3 = x => Math.round(x * 1000) / 1000;
/** Registra un lanzamiento. Lo mal separado se contamina y va al relleno; lo orgánico solo se recupera si hay compostera. */
export function tirar(m, id, contenedor, compost = false) {
  const o = OBJETOS[id], ok = o.va === contenedor;
  if (ok) { m.aciertos++; m.racha++; m.mejor = Math.max(m.mejor, m.racha); } else { m.errores++; m.racha = 0; }
  const recupera = ok && o.va !== 'resto' && (o.va !== 'orgánico' || compost);
  if (recupera) { m.recuperado = r3(m.recuperado + o.kg); if (o.va === 'orgánico') m.organico = r3(m.organico + o.kg); } else m.enRelleno = r3(m.enRelleno + o.kg);
  return { ok, recupera, va: o.va };
}
