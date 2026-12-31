// Exporta los guiones: node herramientas/guiones.mjs > guiones.json
import { MUNDOS } from '../js/datos/lecciones.js'; import { TERCERA } from '../js/datos/lecciones-3.js'; const r = {};
for (const m of new Set([...MUNDOS, ...TERCERA])) { for (const n of m.niveles) n.pasos.forEach((p, i) => r[`${m.id}-${n.id}-${i}`] = p.voz); for (const [k, f] of Object.entries(m.fichas)) r[`${m.id}-f-${k}`] = `${f.t}. ${f.voz}`; }
process.stdout.write(JSON.stringify(r));
