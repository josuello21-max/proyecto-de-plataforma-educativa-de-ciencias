// Separación de mezclas: qué método sirve para qué, curva de calentamiento y Rf de tres colorantes.
export const T_AMB = 25, T_ETANOL = 78.4, T_AGUA = 100; // mesetas aproximadas a presión del nivel del mar
export const MEZCLAS = { 'arena-hierro': 'Arena y limaduras de hierro', 'arena-agua': 'Arena y agua', 'agua-sal': 'Agua con sal', tinta: 'Tinta negra', 'agua-alcohol': 'Agua y alcohol' };
export const METODOS = { 'imán': 'Imán', filtro: 'Filtración', 'evaporación': 'Evaporación', 'cromatografía': 'Cromatografía', 'destilación': 'Destilación' };
export const COLORANTES = [
  { n: 'colorante amarillo', rf: .82, color: [245, 190, 20] },
  { n: 'colorante rojo', rf: .55, color: [220, 40, 80] },
  { n: 'colorante azul', rf: .28, color: [30, 90, 210] }
];
/** Distancia que recorre cada colorante cuando el disolvente avanzó «frente»: Rf × frente. */
export const recorrido = (i, frente) => COLORANTES[i].rf * frente;

const DOS = (comps, pureza, porque, rinde = 1, correcto = true) => ({ comps, pureza, porque, rinde, correcto });
const NO = porque => ({ comps: [], pureza: 0, porque, rinde: 0, correcto: false });
const PARCIAL = (comps, pureza, porque) => DOS(comps, pureza, porque, .5, false);
const TABLA = {
  'arena-hierro': {
    'imán': DOS(['limaduras de hierro', 'arena'], .98, 'El imán atrae el hierro y deja la arena: se separan por magnetismo.'),
    filtro: NO('El filtro separa un sólido de un líquido: aquí hay dos sólidos y todo se queda en el papel.'),
    'evaporación': NO('No hay ningún líquido que evaporar: la arena y el hierro solo se calientan.'),
    'cromatografía': NO('Los granos no se disuelven, así que el agua no puede arrastrarlos por el papel.'),
    'destilación': NO('No hay líquidos que hervir: con este calor ni la arena ni el hierro se evaporan.')
  },
  'arena-agua': {
    'imán': NO('Ni la arena ni el agua son atraídas por el imán.'),
    filtro: DOS(['arena', 'agua'], .97, 'Los granos de arena no caben por los poros del papel; el agua sí.'),
    'evaporación': PARCIAL(['arena'], .99, 'Queda la arena, pero el agua se escapa como vapor: solo recuperas una parte.'),
    'cromatografía': NO('La arena no se disuelve: el agua sube por el papel y la arena se queda en el fondo.'),
    'destilación': DOS(['agua', 'arena'], .999, 'Sirve y recupera las dos cosas, aunque filtrar es mucho más fácil y gasta menos energía.')
  },
  'agua-sal': {
    'imán': NO('La sal disuelta no es magnética.'),
    filtro: NO('La sal está disuelta: sus iones son tan pequeños que pasan por el papel junto con el agua.'),
    'evaporación': DOS(['sal'], .99, 'El agua se va como vapor y la sal, que no se evapora, queda cristalizada.'),
    'cromatografía': NO('La sal sube disuelta con el agua y no se separa de ella.'),
    'destilación': DOS(['agua', 'sal'], .999, 'El agua hierve, se condensa pura al otro lado y la sal queda en el matraz.')
  },
  tinta: {
    'imán': NO('Los colorantes no son magnéticos.'),
    filtro: NO('Los colorantes están disueltos: pasan por el papel filtro sin separarse.'),
    'evaporación': NO('Se va el agua y queda una costra con los tres colorantes todavía mezclados.'),
    'cromatografía': DOS(['colorante amarillo', 'colorante rojo', 'colorante azul'], .9, 'Cada colorante se adhiere distinto al papel y avanza a su propio ritmo.'),
    'destilación': PARCIAL(['agua'], .99, 'Recuperas el agua, pero los tres colorantes siguen juntos en el matraz.')
  },
  'agua-alcohol': {
    'imán': NO('Ninguno de los dos líquidos es atraído por el imán.'),
    filtro: NO('Son dos líquidos mezclados molécula a molécula: los dos atraviesan el papel.'),
    'evaporación': PARCIAL(['agua'], .9, 'El alcohol hierve primero y se pierde en el aire: solo te queda agua.'),
    'cromatografía': NO('Los dos líquidos suben juntos por el papel y además se evaporan.'),
    'destilación': DOS(['alcohol', 'agua'], .92, 'El alcohol hierve cerca de 78.4 °C, antes que el agua, y se condensa aparte.')
  }
};
export const resultado = (mezcla, metodo) => TABLA[mezcla][metodo];
export const usaCalor = metodo => metodo === 'evaporación' || metodo === 'destilación';
const DURA = { 'imán': 6, filtro: 8, 'cromatografía': 14 };

export const nuevo = (mezcla = 'arena-hierro', metodo = 'imán') => ({ mezcla, metodo, calor: .5, activo: false, p: 0, agua: 0, T: T_AMB, t: 0, calorMedio: 0, curva: [[0, T_AMB]] });
export function reiniciar(e) { Object.assign(e, { activo: false, p: 0, agua: 0, T: T_AMB, t: 0, calorMedio: 0, curva: [[0, T_AMB]] }); return e; }
export const separar = e => { if (e.p >= 1) reiniciar(e); e.activo = true; return e; };

const liquido = e => e.mezcla !== 'arena-hierro';
/** Avanza dt segundos. El progreso p va de 0 a 1; en la destilación de agua y alcohol, «agua» sigue después. */
export function paso(e, dt) {
  if (!usaCalor(e.metodo)) { if (e.activo && e.p < 1) { e.p = Math.min(1, e.p + dt / DURA[e.metodo]); if (e.p >= 1) e.activo = false; } return e; }
  const q = e.activo ? e.calor : 0, mx = e.mezcla === 'agua-alcohol';
  if (q <= 0) { e.T += (T_AMB - e.T) * (1 - Math.exp(-dt * .1)); if (!e.activo) return e; }
  else if (!liquido(e)) { e.T = Math.min(T_AMB + 260 * q, e.T + 14 * q * dt); e.p = Math.min(1, e.p + q * dt / 20); }
  else if (mx && e.p < 1) {
    if (e.T < T_ETANOL) e.T = Math.min(T_ETANOL, e.T + 14 * q * dt);
    else { e.T = T_ETANOL; const d = Math.min(1 - e.p, q * dt / 7); e.p += d; e.calorMedio += q * d; if (1 - e.p < 1e-9) e.p = 1; }
  } else if (e.T < T_AGUA) e.T = Math.min(T_AGUA, e.T + 14 * q * dt);
  else if (mx) { e.agua = Math.min(1, e.agua + q * dt / 12); if (e.agua >= 1) e.activo = false; }
  else { e.p = Math.min(1, e.p + q * dt / 12); if (e.p >= 1) e.activo = false; }
  if (!liquido(e) && e.p >= 1) e.activo = false;
  e.t += dt; const u = e.curva[e.curva.length - 1]; if (e.t - u[0] >= .25 && e.curva.length < 600) e.curva.push([e.t, e.T]);
  return e;
}

export function medidas(e) {
  const r = resultado(e.mezcla, e.metodo), fin = e.p >= 1, mx = e.mezcla === 'agua-alcohol';
  let pureza = e.p > 0 && r.rinde > 0 ? r.pureza : 0;
  // calentar demasiado fuerte arrastra vapor de agua junto con el alcohol
  if (mx && e.metodo === 'destilación' && pureza) pureza -= .3 * Math.max(0, e.calorMedio / e.p - .5) / .5;
  return { separado: e.p * r.rinde, correcto: r.correcto, pureza, T: e.T, componentes: fin ? [...r.comps] : [], terminado: fin };
}
