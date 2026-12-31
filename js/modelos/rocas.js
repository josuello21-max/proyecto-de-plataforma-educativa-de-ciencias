// Ciclo de las rocas como máquina de estados, y tamaño de cristal según la rapidez de enfriamiento.
export const PROCESOS = ['fundir', 'enfriar', 'erosionar', 'compactar', 'presion'];
export const TIPOS = ['magma', 'ignea', 'sedimento', 'sedimentaria', 'metamorfica'];
const lim = x => Math.min(1, Math.max(0, x));

/** lento: 0 = enfriamiento muy rápido, 1 = muy lento. */
export const ignea = lento => lento < .25 ? 'obsidiana' : lento < .66 ? 'basalto' : 'granito';
/** Tamaño típico de los cristales en milímetros (0 = vidrio, sin cristales visibles). */
export function cristalIgneo(lento) {
  lento = lim(lento); if (lento < .25) return 0;
  return lento < .66 ? .1 + (lento - .25) / .41 * .8 : 2 + (lento - .66) / .34 * 8;
}
// granito → gneis; el basalto, pobre en sílice, da anfibolita; la arenisca de cuarzo da cuarcita
const META = { granito: 'gneis', obsidiana: 'gneis', basalto: 'anfibolita', arenisca: 'cuarcita' };
const GRANO = { sedimento: .5, arenisca: .5, cuarcita: 1.5, gneis: 4, anfibolita: 1.5 };

export const inicial = () => ({ tipo: 'magma', nombre: 'magma', cristal: 0, vistos: ['magma'], vueltas: 0 });

const NO = {
  fundir: { magma: 'Ya es magma: está fundido.' },
  enfriar: { _: 'Solo el magma puede enfriarse para volverse roca ígnea. Primero fúndela.' },
  erosionar: { magma: 'El magma está fundido y bajo tierra: el agua y el viento no pueden desgastarlo. Enfríalo primero.', sedimento: 'Ya son granos sueltos. Ahora toca compactarlos.' },
  compactar: { magma: 'El magma es líquido: no hay granos que apretar.', _: 'Solo se compactan sedimentos sueltos. Primero erosiona la roca.' },
  presion: { magma: 'El magma ya está fundido: el metamorfismo ocurre en roca sólida.', sedimento: 'Los granos sueltos primero deben compactarse y volverse roca.' }
};
/** Aplica un proceso. Si no es posible devuelve { ok:false, motivo } y el estado no cambia. */
export function aplicar(e, proceso, lento = .5) {
  const t = e.tipo, n = NO[proceso], solida = t === 'ignea' || t === 'sedimentaria' || t === 'metamorfica';
  const posible = { fundir: t !== 'magma', enfriar: t === 'magma', erosionar: solida, compactar: t === 'sedimento', presion: solida }[proceso];
  if (!posible) return { ok: false, motivo: n[t] ?? n._ };
  if (proceso === 'fundir') { e.tipo = e.nombre = 'magma'; e.cristal = 0; e.vueltas++; }
  else if (proceso === 'enfriar') { e.tipo = 'ignea'; e.nombre = ignea(lento); e.cristal = cristalIgneo(lento); }
  else {
    e.tipo = { erosionar: 'sedimento', compactar: 'sedimentaria', presion: 'metamorfica' }[proceso];
    // una roca que ya es metamórfica conserva su nombre al sufrir más presión
    e.nombre = proceso === 'erosionar' ? 'sedimento' : proceso === 'compactar' ? 'arenisca' : META[e.nombre] ?? e.nombre;
    e.cristal = GRANO[e.nombre];
  }
  if (!e.vistos.includes(e.tipo)) e.vistos.push(e.tipo);
  return { ok: true };
}
