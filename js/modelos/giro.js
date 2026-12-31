// Rotación: momento de inercia, momento angular y cuerpos que ruedan sin resbalar.
export const G = 9.81;
export const I0 = 1.5;          // kg·m²: persona sentada, banco y plataforma (incluye los brazos, simplificado)
export const R_MIN = .25, R_MAX = .75; // m: distancia de cada pesa al eje con los brazos cerrados y abiertos
export const EMPUJE = 6;        // kg·m²/s que aporta cada empujón
export const L_MAX = 24;
export const LARGO = 2;         // m que recorren los cuerpos sobre la rampa
/** β = I/(m·r²): la parte de la inercia que se gasta en girar. */
export const BETA = { esfera: 2 / 5, cilindro: 1 / 2, aro: 1 };

export const radio = brazos => R_MIN + (R_MAX - R_MIN) * brazos;
/** I = I₀ + 2·m·r² */
export const inercia = (brazos, m) => I0 + 2 * m * radio(brazos) ** 2;
export const velAngular = (L, I) => L / I;
export const rpm = w => w * 30 / Math.PI;
/** Energía de rotación: L²/(2I). Al cerrar los brazos aumenta; ese trabajo lo hacen los músculos. */
export const energia = (L, I) => L * L / (2 * I);
export const empujar = L => Math.min(L_MAX, L + EMPUJE);
/** a = g·senθ/(1+β). No depende de la masa ni del tamaño. */
export const aceleracion = (beta, grados) => G * Math.sin(grados * Math.PI / 180) / (1 + beta);
export const tiempoBajada = (beta, grados, d = LARGO) => Math.sqrt(2 * d / aceleracion(beta, grados));
export const distancia = (beta, grados, t, d = LARGO) => Math.min(d, .5 * aceleracion(beta, grados) * t * t);
