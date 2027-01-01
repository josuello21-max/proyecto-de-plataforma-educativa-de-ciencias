// Ciclos de vida: la tortuga lora en una playa del Pacífico de noche, la mariposa morfo, la rana de ojos rojos y el mono aullador.
// Los tamaños de huevos y crías están agrandados para que se vean.
import { ANIMALES, FIN, T_MIN, T_MAX, etapaDe, fraccionHembras, fraccionAlMar, diasIncubacion } from '../modelos/crias.js';
import { fmt, lim, mez, suave, azar } from '../motor/util.js';
import { diorama as playa } from './crias/tortuga.js';
import { diorama as mariposa } from './crias/mariposa.js';
import { diorama as rana } from './crias/rana.js';
import { diorama as mono } from './crias/mono.js';

export function crear({ THREE, escena, esc, audio, avisar, refrescar }) {
  const L = new THREE.DirectionalLight(0xffffff, 2), H = new THREE.HemisphereLight(0xffffff, 0x202020, .6);
  L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); L.shadow.bias = -.0005; L.shadow.normalBias = .03;
  escena.add(L, L.target, H);
  const ctx = { THREE, escena, esc };
  const D = { tortuga: playa(ctx), mariposa: mariposa(ctx), rana: rana(ctx), mono: mono(ctx) };
  for (const d of Object.values(D)) { d.grupo.visible = false; escena.add(d.grupo); d.env = esc.entorno(d.luz.entorno); }
  esc.dof.uniforms.uAp.value = .22; esc.bloom.strength = .4; esc.bloom.threshold = 1; esc.fin.uniforms.uVin.value = .55;

  const val = { animal: 'tortuga', tiempo: .08, temp: 30.5, luces: false };
  const vistos = new Set(); let avisoEscala = false;
  const camaras = { inicio: {}, huevo: {}, cria: {}, adulto: {} };
  const actual = () => D[val.animal];
  function vestir() {
    const d = actual(), l = d.luz;
    for (const k in D) D[k].grupo.visible = k === val.animal;
    L.color.set(l.sol); L.intensity = l.fuerza; L.position.set(...l.dir).multiplyScalar(14); H.color.set(l.cielo); H.groundColor.set(l.suelo); H.intensity = l.hemi;
    escena.environment = d.env; escena.environmentIntensity = l.envI; escena.background = new THREE.Color(l.fondo); escena.fog = l.niebla ? new THREE.Fog(...l.niebla) : null;
    esc.fin.uniforms.uTinte.value.setRGB(...l.tinte); esc.fin.uniforms.uExp.value = l.exp;
    for (const k in camaras) Object.assign(camaras[k], d.camaras[k]);
  }
  const aplicar = () => actual().actualizar(val);
  vestir(); aplicar();

  function completar() { if (val.tiempo >= FIN && !vistos.has(val.animal)) { vistos.add(val.animal); audio.efecto('logro'); avisar(`Completaste el ciclo de ${ANIMALES[val.animal].nombre.toLowerCase()}: ${vistos.size} de 4 animales.`); } }
  const punto = (id, n) => ({ id, n, p: () => actual().puntos[id](val), cam: id === 'cuidado' ? 'cria' : id });

  return {
    ambiente: 'agua', valores: val, camaras,
    puntos: [punto('huevo', 'Huevo o embrión'), punto('cria', 'Cría'), punto('adulto', 'Adulto'), punto('cuidado', 'Cuidado')],
    get controles() {
      const t = val.animal === 'tortuga';
      return [{ id: 'animal', t: 'o', n: 'Animal', op: [['tortuga', 'Tortuga'], ['mariposa', 'Mariposa'], ['rana', 'Rana'], ['mono', 'Mono']] }, { id: 'tiempo', t: 'r', n: 'Tiempo del ciclo de vida', min: 0, max: 1, paso: .01, pct: 1 },
        ...(t ? [{ id: 'temp', t: 'r', n: 'Temperatura de la arena', min: T_MIN, max: T_MAX, paso: .5, u: '°C', d: 1 }, { id: 'luces', t: 's', n: 'Luces en la playa' }] : []), { id: 'reiniciar', t: 'b', n: 'Volver al inicio del ciclo', chico: 1 }];
    },
    poner(k, v) {
      if (k === 'animal') { if (!D[v]) return; val.animal = v; vestir(); aplicar(); completar(); audio.efecto('toque'); esc.ir(camaras.inicio, true); esc.fin.uniforms.uFade.value = 0; return true; }
      if (k === 'reiniciar') { val.tiempo = 0; aplicar(); audio.efecto('toque'); refrescar(); return true; }
      const antes = etapaDe(val.animal, val.tiempo).i; val[k] = v; aplicar();
      if (k === 'tiempo') { const e = etapaDe(val.animal, v); if (e.i !== antes) { audio.efecto(e.etapa === 'cría' ? 'burbuja' : 'toque'); avisar(`${e.etapa[0].toUpperCase() + e.etapa.slice(1)}: ${e.detalle}.`, 3); if (!avisoEscala && e.i > 0) { avisoEscala = true; setTimeout(() => avisar('Los huevos y las crías se ven más grandes de lo real.', 4), 3200); } } completar(); }
      if (k === 'luces') { audio.efecto('clic'); avisar(v ? 'Con luces, muchas crías se confunden y van tierra adentro.' : 'Sin luces, las crías siguen el brillo del horizonte sobre el mar.', 5); }
      if (k === 'temp') audio.efecto('toque');
    },
    estado() {
      const a = ANIMALES[val.animal], e = etapaDe(val.animal, val.tiempo);
      return { ...val, etapa: e.etapa, modo: a.modo, metamorfosis: a.metamorfosis, hembras: Math.round(fraccionHembras(val.temp) * 100), alMar: Math.round(fraccionAlMar(val.luces) * 100), vistos: vistos.size };
    },
    lecturas() {
      const a = ANIMALES[val.animal], e = etapaDe(val.animal, val.tiempo), f = [['Etapa', e.etapa], ['Duración aproximada', e.dura], ['Nace de', a.modo === 'vivíparo' ? 'la madre (vivíparo)' : 'un huevo (ovíparo)']];
      if (val.animal === 'tortuga') f.push(['Crías hembra', fmt(fraccionHembras(val.temp) * 100, 0) + ' %'], ['Incubación', `≈ ${diasIncubacion(val.temp)} días`], ['Llegan al mar (ilustrativo)', fmt(fraccionAlMar(val.luces) * 100, 0) + ' %']);
      else f.push(['Metamorfosis', a.metamorfosis ? 'sí, cambia de forma' : 'no'], ['Crías', a.crias]);
      return f;
    },
    tocar(ray) { const id = actual().tocar(ray, val); if (id) audio.efecto('toque'); return id; },
    sobre: ray => !!actual().tocar(ray, val),
    alIr(c) {
      if (c === 'inicio' || etapaCamara(c)) return;
      const t = actual().tiempos[c]; if (t === undefined) return; val.tiempo = t; aplicar(); refrescar();
    },
    foco: () => esc.orb.d,
    sueloCamara: p => actual().suelo(p),
    tick(dt, t) { actual().tick(dt, t, val); }
  };
  // La cámara solo mueve el tiempo si la etapa que quiere mostrar no está en escena.
  function etapaCamara(c) { const i = etapaDe(val.animal, val.tiempo).i; return actual().visibles[c]?.includes(i); }
}
