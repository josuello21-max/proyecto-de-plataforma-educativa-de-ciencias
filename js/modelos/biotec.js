// ADN recombinante a nivel conceptual: insulina humana producida por E. coli.
// Plásmido (con el sitio de EcoRI) + gen de la insulina con extremos EcoRI → ligasa → bacteria → biorreactor.
// Simplificaciones: plásmido corto, un solo gen (cadenas B y A unidas), sin promotor ni plegado de la proteína.
import { COMP, traducir } from './vida.js';

export const ENZIMAS = {
  correcta: { n: 'EcoRI', sitio: 'GAATTC', corte: 1, saliente: 'AATT', origen: 'Escherichia coli RY13' },
  otra: { n: 'HindIII', sitio: 'AAGCTT', corte: 1, saliente: 'AGCT', origen: 'Haemophilus influenzae Rd' }
};
export const revcomp = s => [...s].reverse().map(b => COMP[b]).join('');
/** Dos extremos cohesivos 5′ se pegan si uno es el complemento inverso del otro. */
export const encajan = (a, b) => !!a && !!b && a === revcomp(b);

// Insulina humana: cadena B (30 aa) y cadena A (21 aa). Codones frecuentes en E. coli.
export const CADENA_B = 'FVNQHLCGSHLVEALYLVCGERGFFYTPKT', CADENA_A = 'GIVEQCCTSICSLYQLENYCN';
const COD = { A: 'GCG', R: 'CGT', N: 'AAC', D: 'GAT', C: 'TGC', Q: 'CAG', E: 'GAA', G: 'GGC', H: 'CAT', I: 'ATT', L: 'CTG', K: 'AAA', M: 'ATG', F: 'TTT', P: 'CCG', S: 'AGC', T: 'ACC', W: 'TGG', Y: 'TAT', V: 'GTG' };
export const retro = prot => [...prot].map(a => COD[a]).join('');
export const CODIFICANTE = 'ATG' + retro(CADENA_B + CADENA_A) + 'TAA';
export const GEN = 'GAATTC' + CODIFICANTE + 'GAATTC';   // el gen con un sitio EcoRI en cada extremo
// Plásmido: esqueleto sin sitios de EcoRI ni HindIII + sitio múltiple de clonación (pUC19), con EcoRI y HindIII.
const MCS = 'GAATTCGAGCTCGGTACCCGGGGATCCTCTAGAGTCGACCTGCAGGCATGCAAGCTT';
const esqueleto = (n, sem) => { let a = sem >>> 0, s = ''; while (s.length < n) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; const b = 'ACGT'[a >>> 28 & 3]; s += b; if (/GAATTC|AAGCTT/.test(s.slice(-6))) s = s.slice(0, -1); } return s; };
export const PLASMIDO = esqueleto(120, 7) + MCS + esqueleto(120, 19);

export const sitios = (seq, enz, circular = false) => { const s = circular ? seq + seq.slice(0, enz.sitio.length - 1) : seq, r = []; for (let i = s.indexOf(enz.sitio); i >= 0 && i < seq.length; i = s.indexOf(enz.sitio, i + 1)) r.push(i); return r; };
/** Corta y devuelve los fragmentos (hebra superior, 5′→3′). Lineal: n sitios → n+1 fragmentos; circular: n sitios → n fragmentos. */
export function cortar(seq, enz, circular = false) {
  const cs = sitios(seq, enz, circular).map(i => i + enz.corte); if (!cs.length) return [seq];
  if (!circular) { const f = []; let a = 0; for (const c of cs) { f.push(seq.slice(a, c)); a = c; } f.push(seq.slice(a)); return f; }
  const d = seq + seq; return cs.map((c, k) => { const e = cs[(k + 1) % cs.length], fin = e > c ? e : e + seq.length; return d.slice(c, fin); });
}
/** Extremos que quedan al abrir el plásmido y el gen con una enzima. */
export function preparar(clave) {
  const e = ENZIMAS[clave], fp = cortar(PLASMIDO, e, true), fg = cortar(GEN, e, false), inserto = fg.length === 3 ? fg[1] : null;
  const abierto = fp.length === 1 && sitios(PLASMIDO, e, true).length === 1;
  const saliP = abierto ? e.saliente : null, saliG = inserto ? e.saliente : null;
  return { enzima: e, plasmidoAbierto: abierto, plasmido: abierto ? fp[0] : PLASMIDO, inserto, saliP, saliG, compatibles: abierto && !!inserto && encajan(saliP, saliG), cortesPlasmido: sitios(PLASMIDO, e, true).length, cortesGen: sitios(GEN, e).length };
}
/** Ligasa: une plásmido abierto e inserto. Devuelve el plásmido recombinante (circular) o null. */
export function ligar(clave) { const p = preparar(clave); return p.compatibles ? p.plasmido + p.inserto : null; }

/** Crecimiento logístico (N en células por litro): duplicación ~20 min a 37 °C. */
export const CULTIVO = { N0: 1e6, K: 1e12, r: Math.LN2 / (20 / 60), qInsulina: 1e-6 /* µg por célula inducida y por litro */ };
export const crecimiento = (h, { N0, K, r } = CULTIVO) => K / (1 + (K / N0 - 1) * Math.exp(-r * Math.max(0, h)));
/** Insulina producida (µg por litro), proporcional a las células con el plásmido recombinante. */
export const insulina = N => N * CULTIVO.qInsulina;
/** Horas de cultivo para llegar a una fracción de K. */
export const horasHasta = f => Math.log((CULTIVO.K / CULTIVO.N0 - 1) * f / (1 - f)) / CULTIVO.r;

/** Insulina (µg/L) a partir de la cual el cultivo cuenta como éxito (≈ 100 mg/L). */
export const UMBRAL_INSULINA = 1e5, HORAS_MAX = 14;
/** Máquina de estados del experimento: paso 0 plásmido, 1 cortado, 2 pegado, 3 en la bacteria, 4 en cultivo. */
export const proceso = () => ({ enzima: 'correcta', paso: 0, cortado: false, pegado: false, introducido: false, cultivando: false, horas: 0 });
const MOTIVOS = {
  cortado: 'Ya cortaste. Sigue con «Pegar» o empieza de nuevo.', primero: 'Primero tienes que cortar el ADN.', pegar: 'Primero corta el plásmido y el gen.',
  introducir: 'Primero pega el gen en el plásmido con la ligasa.', cultivar: 'Primero introduce el plásmido en la bacteria.', yaPegado: 'El gen ya está pegado.', yaIntro: 'La bacteria ya tiene el plásmido.',
  noEncajan: 'Los extremos no encajan: esta enzima no dejó extremos cohesivos complementarios en el plásmido y en el gen. Con EcoRI sí encajan.'
};
export function accion(p, nombre) {
  const prep = preparar(p.enzima);
  switch (nombre) {
    case 'cortar': if (p.paso > 0) return { ok: false, motivo: MOTIVOS.cortado }; p.cortado = prep.plasmidoAbierto; p.paso = 1; return { ok: true, nota: prep.inserto ? null : `${prep.enzima.n} abrió el plásmido pero no reconoce ningún sitio en el gen: el gen queda sin cortar.` };
    case 'pegar': if (p.pegado) return { ok: false, motivo: MOTIVOS.yaPegado }; if (!p.cortado) return { ok: false, motivo: MOTIVOS.pegar }; if (!prep.compatibles) return { ok: false, motivo: MOTIVOS.noEncajan }; p.pegado = true; p.paso = 2; return { ok: true };
    case 'introducir': if (p.introducido) return { ok: false, motivo: MOTIVOS.yaIntro }; if (!p.pegado) return { ok: false, motivo: MOTIVOS.introducir }; p.introducido = true; p.paso = 3; return { ok: true };
    case 'cultivar': if (p.cultivando) return { ok: false, motivo: 'Ya está creciendo el cultivo.' }; if (!p.introducido) return { ok: false, motivo: MOTIVOS.cultivar }; p.cultivando = true; p.paso = 4; return { ok: true };
  }
  return { ok: false, motivo: 'Acción desconocida.' };
}
export function cambiarEnzima(p, clave) { if (!ENZIMAS[clave] || clave === p.enzima) return false; Object.assign(p, proceso(), { enzima: clave }); return true; }
export const avanzar = (p, dh) => { if (p.cultivando) p.horas = Math.min(HORAS_MAX, p.horas + dh); return p; };
export function medir(p) {
  const bacterias = p.introducido ? crecimiento(p.cultivando ? p.horas : 0) : 0, ins = p.cultivando ? insulina(bacterias) : 0;
  return { bacterias, insulina: ins, exito: p.cultivando && p.pegado && ins >= UMBRAL_INSULINA };
}
