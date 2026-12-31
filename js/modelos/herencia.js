// Herencia mendeliana (un gen, dos alelos), ligada al X, y conteo de cromosomas en mitosis y meiosis.
export const CARACTERES = {
  guisante: { madre: ['AA', 'Aa', 'aa'], padre: ['AA', 'Aa', 'aa'], inicio: ['Aa', 'Aa'] },
  daltonismo: { madre: ['XX', 'Xx', 'xx'], padre: ['XY', 'xY'], inicio: ['Xx', 'XY'] } // minúscula = alelo recesivo
};
export const gametos = g => [g[0], g[1]];

/** Une un gameto de la madre y uno del padre en un descendiente. */
export function unirGametos(gm, gp) {
  if (gp === 'Y') return { genotipo: gm + 'Y', sexo: 'hijo', afectado: gm === 'x', portador: false };
  const ligado = gm === 'x' || gm === 'X', genotipo = [gm, gp].sort().join(''); // las mayúsculas van primero
  const afectado = genotipo === (ligado ? 'xx' : 'aa');
  return { genotipo, sexo: ligado ? 'hija' : null, afectado, portador: !afectado && gm !== gp };
}
/** Las cuatro combinaciones igualmente probables: fila = gameto de la madre, columna = del padre. */
export const punnett = (madre, padre) => gametos(madre).map(gm => gametos(padre).map(gp => ({ gm, gp, ...unirGametos(gm, gp) })));
/** Probabilidad exacta del fenotipo recesivo entre los descendientes (o entre hijas / hijos). */
export function probabilidad(madre, padre, sexo = null) {
  const l = punnett(madre, padre).flat().filter(c => !sexo || c.sexo === sexo); return l.length ? l.filter(c => c.afectado).length / l.length : 0;
}
/** Un descendiente al azar: cada progenitor aporta uno de sus dos alelos con la misma probabilidad. */
export function cruzar(madre, padre, R) { const gm = gametos(madre)[R() < .5 ? 0 : 1], gp = gametos(padre)[R() < .5 ? 0 : 1]; return { gm, gp, ...unirGametos(gm, gp) }; }

// ——— División celular en una célula 2n = 4 ———
export const FASES = {
  mitosis: ['Interfase', 'Profase', 'Metafase', 'Anafase', 'Telofase', 'Citocinesis'],
  meiosis: ['Interfase', 'Profase I', 'Metafase I', 'Anafase I', 'Telofase I', 'Profase II', 'Metafase II', 'Anafase II', 'Telofase II']
};
export const indiceFase = (tipo, fase) => Math.min(FASES[tipo].length - 1, Math.max(0, Math.floor(fase * FASES[tipo].length)));
export const nombreFase = (tipo, fase) => FASES[tipo][indiceFase(tipo, fase)];
/** Cuántas células hay, cuántos cromosomas lleva cada una y cuántas cromátidas tiene cada cromosoma.
 *  En la anafase aún es una célula por separarse: se cuentan las que ya están divididas. */
export function conteo(tipo, fase) {
  const i = indiceFase(tipo, fase), c = (celulas, cromosomas, cromatidas, juego) => ({ celulas, cromosomas, cromatidas, juego });
  if (tipo === 'mitosis') return i < 3 ? c(1, 4, 2, '2n') : i === 3 ? c(1, 8, 1, '4n') : i === 4 ? c(1, 8, 1, '4n') : c(2, 4, 1, '2n');
  return i < 4 ? c(1, 4, 2, '2n') : i < 7 ? c(2, 2, 2, 'n') : i === 7 ? c(2, 4, 1, '2n') : c(4, 2, 1, 'n');
}
