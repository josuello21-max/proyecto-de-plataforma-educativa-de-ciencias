// Atajos para escribir lecciones: paso (P), pregunta (Q), fichas (F) y nivel (N).
export const P = (t, voz, cam, set, reto) => ({ t, voz, cam, ...(set && { set }), ...(reto && { reto: { t: reto[0], ok: reto[1], pista: reto[2] } }) });
export const Q = (p, ok, ...ops) => ({ p, ok, op: ops.map(o => o[0]), porque: ops.map(o => o[1]) });
export const F = o => Object.fromEntries(Object.entries(o).map(([k, [t, voz]]) => [k, { t, voz }]));
export const N = (id, grados, pasos, quiz) => ({ id, nombre: { primaria: 'Primaria', premedia: 'Premedia', media: 'Media' }[id], grados, pasos, quiz });
