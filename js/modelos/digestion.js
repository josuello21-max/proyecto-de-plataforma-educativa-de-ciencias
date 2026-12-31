// Digestión: cinética de primer orden por órgano y macronutriente. No depende de three.js.
/** Órganos: tránsito típico (h), pH y constantes de hidrólisis con enzimas (1/h). */
export const ORGANOS = [
  { id: 'boca', nombre: 'Boca', horas: 1 / 60, ph: 6.8, k: { almidon: 6, proteina: 0, grasa: 0 }, enz: 'Amilasa salival' },
  { id: 'esofago', nombre: 'Esófago', horas: 10 / 3600, ph: 6.8, k: { almidon: 6, proteina: 0, grasa: 0 }, enz: 'Ninguna nueva (sigue la saliva)' },
  { id: 'estomago', nombre: 'Estómago', horas: 3, ph: 2, k: { almidon: .03, proteina: .07, grasa: .04 }, enz: 'Pepsina (pH ≈ 2) y lipasa gástrica' },
  { id: 'delgado', nombre: 'Intestino delgado', horas: 4, ph: 7.5, k: { almidon: 1.6, proteina: 1.1, grasa: .9 }, enz: 'Amilasa, proteasas y lipasa pancreáticas + bilis' },
  { id: 'grueso', nombre: 'Intestino grueso', horas: 30, ph: 6.8, k: { almidon: 0, proteina: 0, grasa: 0 }, enz: 'Bacterias (fibra) y absorción de agua' }
];
export const FIN = ORGANOS.length;
/** Gramos por porción. Composición aproximada: es un supuesto didáctico. */
export const COMIDAS = {
  arroz: { nombre: 'Arroz (una taza cocida)', almidon: 45, proteina: 4, grasa: 1 },
  pollo: { nombre: 'Pollo guisado (una presa)', almidon: 2, proteina: 31, grasa: 7 },
  aguacate: { nombre: 'Aguacate (media unidad)', almidon: 1, proteina: 2, grasa: 15 }
};
export const NUTRIENTES = ['almidon', 'proteina', 'grasa'];
const K_ABS = { delgado: 1.8, grueso: .03 }; // absorción de los productos ya digeridos (1/h)
const SIN_ENZIMAS = { estomago: { proteina: .004 } }; // hidrólisis solo por el ácido: casi nada

export function crearDigestion(comida = 'arroz') {
  const c = COMIDAS[comida] ?? COMIDAS.arroz, cero = () => ({ almidon: 0, proteina: 0, grasa: 0 });
  return { comida, etapa: 0, t: 0, horas: 0, inicial: { almidon: c.almidon, proteina: c.proteina, grasa: c.grasa }, sin: { almidon: c.almidon, proteina: c.proteina, grasa: c.grasa }, libre: cero(), abs: cero() };
}
/** Avanza dentro del órgano actual hasta `dt` horas (sin pasarse de su tránsito). */
export function digerir(s, dt, enzimas = true) {
  const o = ORGANOS[s.etapa]; if (!o) return s;
  dt = Math.min(dt, o.horas - s.t); if (!(dt > 0)) return s;
  const n = Math.ceil(dt / .02), h = dt / n;
  for (let i = 0; i < n; i++) for (const m of NUTRIENTES) {
    const k = enzimas ? o.k[m] : SIN_ENZIMAS[o.id]?.[m] ?? 0, roto = s.sin[m] * (1 - Math.exp(-k * h));
    s.sin[m] -= roto; s.libre[m] += roto;
    const a = s.libre[m] * (1 - Math.exp(-(K_ABS[o.id] ?? 0) * h)); s.libre[m] -= a; s.abs[m] += a;
  }
  s.t += dt; s.horas += dt; return s;
}
/** Completa el órgano actual y pasa al siguiente. */
export function siguiente(s, enzimas = true) {
  if (s.etapa >= FIN) return s;
  digerir(s, ORGANOS[s.etapa].horas, enzimas); s.etapa++; s.t = 0; return s;
}
export const phDe = etapa => ORGANOS[Math.min(etapa, FIN - 1)].ph;
export function fracciones(s) {
  const f = {}; let a = 0, t = 0;
  for (const m of NUTRIENTES) { f[m] = s.sin[m] / s.inicial[m]; a += s.abs[m]; t += s.inicial[m]; }
  f.absorbido = a / t; return f;
}
