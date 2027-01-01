// Blanqueamiento de coral. Estrés térmico en semanas-grado (DHW) según NOAA Coral Reef Watch:
// solo cuentan los días con agua al menos 1 °C sobre el máximo mensual habitual, en una ventana de 12 semanas.
// La luz, el sedimento y los peces herbívoros son ajustes escolares simplificados, no parte del índice NOAA.
export const MMM = 29.5;               // máximo mensual habitual (supuesto para el Caribe panameño)
export const UMBRAL_T = MMM + 1;       // desde aquí se acumula estrés
export const DHW_BLANQUEO = 4, DHW_MUERTE = 8, VENTANA = 84;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const inicial = () => ({ hist: [], estres: 0, salud: 1, color: 1, algas: .08, vivo: true, huboBlanqueo: false });
export const puntoCaliente = T => T >= UMBRAL_T - 1e-9 ? T - MMM : 0;
/** Con mucha luz el mismo calor daña más; con el agua turbia, algo menos. Luz 0.7 y sedimento bajo ≈ NOAA tal cual. */
export const factorLuz = (luzSol, sedimento = 0) => .58 + .6 * luzSol * (1 - .25 * sedimento) + .015 * (luzSol > 0 ? 1 : 0);

/** Avanza un día. Devuelve un estado nuevo (no modifica el anterior). */
export function dia(s, { T, luzSol = .7, sedimento = .1, peces = .6 }) {
  const hist = [...s.hist, puntoCaliente(T)].slice(-VENTANA), estres = hist.reduce((a, b) => a + b, 0) / 7;
  let { salud, color, algas, vivo, huboBlanqueo } = s;
  const caliente = puntoCaliente(T) > 0, ef = estres * factorLuz(luzSol, sedimento);
  if (vivo) {
    if (caliente && ef >= DHW_BLANQUEO) { color -= .07 * (1 + (ef - DHW_BLANQUEO) / 4); salud -= .002; if (ef >= DHW_MUERTE) salud -= .012 * (1 + (ef - DHW_MUERTE) / 3); }
    else if (!caliente) {
      // Recuperación lenta: las zooxantelas vuelven; las macroalgas y el sedimento la frenan.
      color += .022 * (.35 + .65 * peces) * (1 - .6 * sedimento) * (1 - .8 * algas) * (.35 + .65 * lim(luzSol / .5));
      if (color > .6) salud += .004;
    }
    if (color < .3) salud -= .0015 * (1.6 - peces);
    salud -= Math.max(0, sedimento - .6) * .006 + Math.max(0, algas - .6) * .006;
    color = lim(color); salud = lim(salud);
    if (salud <= .15) { vivo = false; salud = 0; color = 0; }
    else if (color < .5) huboBlanqueo = true;
  }
  // Macroalgas: crecen solas (más con sedimento y sobre coral muerto); los herbívoros las pastan.
  algas = lim(algas + .045 * (algas + .02) * (1 - algas) * (1 + sedimento) * (vivo ? 1 : 1.5) - .065 * peces * algas);
  return { hist, estres, salud, color, algas, vivo, huboBlanqueo };
}
export function simular(s, cond, dias) { for (let i = 0; i < Math.round(dias); i++) s = dia(s, cond); return s; }
export const blanqueado = s => s.vivo && s.color < .5;
export const recuperado = s => s.vivo && s.huboBlanqueo && s.color > .8;
