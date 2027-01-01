// Ciclos de vida de cuatro animales de Panamá. Duraciones aproximadas y redondeadas para la clase.
const lim = (x, a, b) => Math.min(b, Math.max(a, x));

export const PIVOTE = 30.5, ANCHO = .6, T_MIN = 24, T_MAX = 34;
/** Fracción de crías hembra de la tortuga según la temperatura de la arena (logística). */
export const fraccionHembras = T => 1 / (1 + Math.exp(-(T - PIVOTE) / ANCHO));
/** Días de incubación: la arena más tibia acelera el desarrollo (≈50 días cerca de 30 °C). */
export const diasIncubacion = T => Math.round(lim(50 - (T - 30) * 2.5, 44, 66));

/** Fracción de crías que llega al mar. Valores ilustrativos, no de un estudio en particular. */
export const AL_MAR_OSCURO = .9, AL_MAR_LUCES = .35;
export const fraccionAlMar = luces => luces ? AL_MAR_LUCES : AL_MAR_OSCURO;

/** Cada etapa ocupa un tramo [desde, siguiente) del control `tiempo` (0–1), que no es proporcional al calendario. */
export const ANIMALES = {
  tortuga: { nombre: 'Tortuga lora', modo: 'ovíparo', metamorfosis: false, crias: 'unos 100 huevos por nidada', cuidado: 'No cuida a sus crías: entierra los huevos y vuelve al mar.',
    etapas: [[0, 'desove', 'la madre entierra los huevos', '1 noche'], [.12, 'huevo en el nido', 'incubación bajo la arena', '≈ 50 días'], [.4, 'cría', 'corre hacia el mar', 'minutos'], [.72, 'juvenil', 'crece en el océano', 'años'], [.86, 'adulta', 'regresa a la playa', 'desde ≈ 10 a 18 años']] },
  mariposa: { nombre: 'Mariposa morfo', modo: 'ovíparo', metamorfosis: true, crias: 'huevos sueltos sobre hojas', cuidado: 'No cuida a sus crías: pone el huevo en la planta que la oruga va a comer.',
    etapas: [[0, 'huevo', 'pegado a una hoja', '≈ 10 días'], [.14, 'oruga', 'come y muda la piel', '≈ 2 meses'], [.52, 'crisálida', 'se transforma por dentro', '≈ 2 semanas'], [.76, 'adulta', 'alas azules', '≈ 1 mes']] },
  rana: { nombre: 'Rana de ojos rojos', modo: 'ovíparo', metamorfosis: true, crias: 'decenas de huevos por puesta', cuidado: 'Deja los huevos en una hoja sobre el agua; los renacuajos caen solos.',
    etapas: [[0, 'huevo', 'puesta gelatinosa en una hoja', '≈ 1 semana'], [.18, 'renacuajo', 'nada y respira con branquias', '≈ 2 meses'], [.52, 'con patas', 'le salen las patas y se acorta la cola', '≈ 2 semanas'], [.74, 'adulta', 'respira aire y vive en las ramas', 'varios años']] },
  mono: { nombre: 'Mono aullador', modo: 'vivíparo', metamorfosis: false, crias: '1 cría por parto', cuidado: 'La madre lo amamanta y lo carga durante meses.',
    etapas: [[0, 'embrión en el vientre', 'se forma dentro de la madre', '≈ 6 meses'], [.3, 'cría recién nacida', 'abrazada al vientre de la madre', 'primeras semanas'], [.56, 'juvenil', 'viaja en la espalda de la madre', '≈ 1 año'], [.8, 'adulto', 'se mueve solo por las copas', 'desde ≈ 4 años']] }
};
export const FIN = .98;

/** Índice de la etapa, su avance 0–1 y sus textos. */
export function etapaDe(animal, tiempo) {
  const E = ANIMALES[animal].etapas, t = lim(tiempo, 0, 1); let i = 0; while (i + 1 < E.length && t >= E[i + 1][0] - 1e-9) i++;
  const [desde, etapa, detalle, dura] = E[i], hasta = E[i + 1]?.[0] ?? 1;
  return { i, etapa, detalle, dura, avance: lim((t - desde) / (hasta - desde), 0, 1) };
}
