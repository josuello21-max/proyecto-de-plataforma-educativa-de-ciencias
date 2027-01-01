// Composición APROXIMADA por porción escolar (redondeada, a partir de tablas de alimentos). Solo para comparar, no es una dieta.
// kcal, proteína g, fibra g, azúcar g, sal g, espacio relativo que ocupa en el plato.
export const ALIMENTOS = {
  arroz: { n: 'Arroz', porcion: '1 taza', grupo: 'cereal', kcal: 205, proteina: 4.3, fibra: .6, azucar: 0, sal: .4, espacio: 1 },
  frijol: { n: 'Frijoles', porcion: '½ taza', grupo: 'proteina', kcal: 115, proteina: 7.5, fibra: 6, azucar: .3, sal: .3, espacio: .6 },
  pollo: { n: 'Pollo', porcion: '1 pieza', grupo: 'proteina', kcal: 165, proteina: 25, fibra: 0, azucar: 0, sal: .3, espacio: .8 },
  pescado: { n: 'Pescado', porcion: '1 filete o pargo chico', grupo: 'proteina', kcal: 140, proteina: 22, fibra: 0, azucar: 0, sal: .3, espacio: .8 },
  ensalada: { n: 'Ensalada', porcion: '1 taza', grupo: 'vegetal', kcal: 60, proteina: 2, fibra: 3, azucar: 3, sal: .1, espacio: 1.4 },
  fruta: { n: 'Fruta', porcion: '1 taza', grupo: 'fruta', kcal: 80, proteina: 1, fibra: 2.5, azucar: 13, sal: 0, espacio: .8 },
  agua: { n: 'Agua', porcion: '1 vaso', grupo: 'agua', kcal: 0, proteina: 0, fibra: 0, azucar: 0, sal: 0, espacio: 0 },
  soda: { n: 'Soda', porcion: '1 lata', grupo: 'extra', kcal: 145, proteina: 0, fibra: 0, azucar: 38, sal: .1, espacio: 0, anadida: 38 },
  frituras: { n: 'Frituras', porcion: '1 porción', grupo: 'extra', kcal: 320, proteina: 4, fibra: 2, azucar: 0, sal: 1.5, espacio: 0 }
};
export const MAXIMO = 3;
export const GRUPOS = ['cereal', 'proteina', 'vegetal', 'fruta'];
/** Guía del plato: mitad verduras y frutas, un cuarto cereal, un cuarto proteína. */
export const GUIA = { verde: .5, cereal: .25, proteina: .25 };
/** Energía orientativa de un almuerzo escolar según cuánto te mueves (0 tranquilo, 1 muy activo). Varía con la edad y la persona. */
export const metaEnergia = a => Math.round(450 + 350 * Math.min(1, Math.max(0, a)));

export function calcular(cuenta = {}) {
  const t = { items: 0, energia: 0, proteina: 0, fibra: 0, azucar: 0, azucarAnadida: 0, sal: 0, agua: 0 }, esp = { verde: 0, cereal: 0, proteina: 0 }, grupos = new Set();
  for (const [id, a] of Object.entries(ALIMENTOS)) {
    const n = cuenta[id] ?? 0; if (!n) continue; t.items += n; t.energia += a.kcal * n; for (const k of ['proteina', 'fibra', 'azucar', 'sal']) t[k] += a[k] * n; t.azucarAnadida += (a.anadida ?? 0) * n;
    if (GRUPOS.includes(a.grupo)) grupos.add(a.grupo);
    if (a.espacio) esp[a.grupo === 'vegetal' || a.grupo === 'fruta' ? 'verde' : a.grupo] += a.espacio * n;
  }
  t.agua = cuenta.agua ?? 0;
  for (const k of ['proteina', 'fibra', 'azucar', 'azucarAnadida', 'sal']) t[k] = Math.round(t[k] * 10) / 10;
  const total = esp.verde + esp.cereal + esp.proteina, partes = { verde: 0, cereal: 0, proteina: 0 }; if (total) for (const k in partes) partes[k] = esp[k] / total;
  // forma: qué tan parecido es a la guía; lleno: un bocado suelto no es un almuerzo completo
  const forma = total ? Math.max(0, 1 - (Math.abs(partes.verde - .5) + Math.abs(partes.cereal - .25) + Math.abs(partes.proteina - .25))) : 0, lleno = Math.min(1, total / 2.6);
  const bruto = .85 * forma * lleno + (t.agua ? .15 : 0) - .2 * (cuenta.soda ?? 0) - .15 * (cuenta.frituras ?? 0);
  return { ...t, equilibrio: Math.round(Math.min(1, Math.max(0, bruto)) * 100) / 100, variedad: grupos.size, grupos: [...grupos], partes };
}
