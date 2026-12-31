// Todo el sonido ambiente y los efectos se sintetizan en vivo; la narración son archivos MP3 propios.
import { VOCES } from '../datos/voces.js';

export class Audio3 {
  constructor() { this.activo = true; this.cache = new Map(); }
  iniciar() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.sal = c.createDynamicsCompressor(); this.gen = c.createGain(); this.gen.gain.value = this.activo ? 1 : 0; this.sal.connect(this.gen).connect(c.destination);
    this.amb = c.createGain(); this.amb.gain.value = .8; this.fx = c.createGain(); this.fx.gain.value = .8; this.voz = c.createGain(); this.voz.gain.value = 1.15;
    const n = c.sampleRate * 2.6, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .22; this.rev.connect(rg).connect(this.sal);
    for (const g of [this.amb, this.fx]) { g.connect(this.sal); g.connect(this.rev); } this.voz.connect(this.sal);
    const m = c.sampleRate * 4; this.blanco = c.createBuffer(1, m, c.sampleRate); const d = this.blanco.getChannelData(0); let b = 0; for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
    this.rosa = c.createBuffer(1, m, c.sampleRate); const p = this.rosa.getChannelData(0); for (let i = 0; i < m; i++) { b = .985 * b + .12 * d[i]; p[i] = b; } if (this.pend) this.ambiente(this.pend);
  }
  silenciar(si) { this.activo = !si; if (this.gen) this.gen.gain.setTargetAtTime(si ? 0 : 1, this.c.currentTime, .05); }
  ruido({ tipo = 'lowpass', f = 600, q = .7, v = .1, buf = 'rosa', dest = this.amb }) { const c = this.c, s = c.createBufferSource(); s.buffer = this[buf]; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = v; s.connect(fl).connect(g).connect(dest); s.start(0, Math.random() * 3); return { s, fl, g, parar: () => s.stop() }; }
  tono(f, { d = .3, v = .12, tipo = 'sine', a = .008, hasta = f, cuando = 0, pan = 0, dest = this.fx } = {}) { if (!this.c) return; const c = this.c, t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(hasta, 1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(p).connect(dest); o.start(t); o.stop(t + d + .05); }
  golpe({ f = 800, tipo = 'lowpass', d = .2, v = .3, q = .7, hasta = f, cuando = 0, dest = this.fx } = {}) { if (!this.c) return; const c = this.c, t = c.currentTime + cuando, s = c.createBufferSource(); s.buffer = this.blanco; const fl = c.createBiquadFilter(); fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, hasta), t + d); const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl).connect(g).connect(dest); s.start(t, Math.random() * 3, d + .1); }
  // Efectos con nombre
  efecto(n, k = 1) {
    if (!this.c) return; const r = Math.random();
    ({
      toque: () => this.tono(520, { d: .12, v: .06, hasta: 700 }), logro: () => [523, 659, 784, 1047].forEach((f, i) => this.tono(f, { d: .7, v: .09, cuando: i * .09, tipo: 'triangle' })), error: () => this.tono(220, { d: .3, v: .09, hasta: 160, tipo: 'triangle' }),
      gota: () => this.tono(500 + r * 500, { d: .13, v: .13, hasta: 1500 + r * 500 }), burbuja: () => this.tono(200 + r * 200, { d: .12, v: .08, hasta: 700 + r * 300 }),
      enlace: () => { this.tono(300 + r * 60, { d: .5, v: .12, hasta: 620, tipo: 'triangle' }); this.golpe({ f: 3000, d: .08, v: .08 }); }, chispa: () => { this.golpe({ f: 6000, tipo: 'highpass', d: .12, v: .35 }); this.golpe({ f: 2500, d: .3, v: .2, hasta: 200 }); },
      explosion: () => { this.golpe({ f: 1200, d: 1.3 * k, v: .7, hasta: 40 }); this.tono(90, { d: .8, v: .4, hasta: 28 }); }, patada: () => { this.tono(170, { d: .16, v: .55 * k, hasta: 55 }); this.golpe({ f: 1500, d: .07, v: .4 * k }); }, rebote: () => this.tono(140, { d: .12, v: .25 * k, hasta: 80 }), poste: () => [430, 1013, 1720].forEach(f => this.tono(f, { d: 1.1, v: .1 })),
      red: () => this.golpe({ f: 2600, tipo: 'bandpass', d: .35, v: .3, hasta: 900 }), publico: () => { const x = this.ruido({ tipo: 'bandpass', f: 900, q: .6, v: 0, buf: 'blanco' }), t = this.c.currentTime; x.g.gain.linearRampToValueAtTime(.3 * k, t + .4); x.g.gain.exponentialRampToValueAtTime(.001, t + 3.6); x.s.stop(t + 3.7); }, silbato: () => { for (let i = 0; i < 2; i++) this.tono(2850, { d: .22, v: .07, cuando: i * .26, tipo: 'square', hasta: 2900 }); },
      s1: () => this.tono(62, { d: .16, v: .55 * k, hasta: 40, a: .012 }), s2: () => this.tono(95, { d: .1, v: .34 * k, hasta: 60 }), temblor: () => { this.golpe({ f: 120, d: 3, v: 1, hasta: 30 }); this.tono(38, { d: 2.6, v: .5, hasta: 26 }); }, compuerta: () => { this.golpe({ f: 200, d: 1.6, v: .4, hasta: 60 }); this.tono(70, { d: 1.6, v: .15, tipo: 'sawtooth', hasta: 55 }); }, bocina: () => [110, 138, 165].forEach(f => this.tono(f, { d: 2, v: .09, a: .15, tipo: 'sawtooth' })),
      clic: () => this.golpe({ f: 3500, tipo: 'bandpass', d: .04, v: .4, q: 3 })
    })[n]?.();
  }
  ambiente(n) {
    this.pend = n; if (!this.c) return; this.pararAmb?.(); const c = this.c, g = c.createGain(); g.gain.value = 0; g.connect(this.amb); g.gain.linearRampToValueAtTime(1, c.currentTime + 2.5); const vivos = [], tm = new Set(); let on = true;
    const R = o => { const x = this.ruido({ ...o, dest: g }); vivos.push(x); return x; }, rep = (f, a, b) => { const k = () => { if (!on) return; if (!document.hidden) f(); const id = setTimeout(k, a + Math.random() * (b - a)); tm.add(id); }; tm.add(setTimeout(k, 300 + Math.random() * a)); };
    const pad = (fs, v = .022, tipo = 'sine') => fs.forEach((f, i) => { const o = c.createOscillator(), k = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = tipo; o.frequency.value = f; o.detune.value = (i % 2 ? 5 : -5); k.gain.value = v; l.frequency.value = .05 + i * .023; lg.gain.value = v * .6; l.connect(lg).connect(k.gain); o.connect(k).connect(g); o.start(); l.start(); vivos.push({ parar: () => { o.stop(); l.stop(); } }); });
    const ave = () => { const b = 1400 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 5), p = Math.random() * 1.6 - .8, s = Math.random() > .5 ? 1.25 : .8; for (let i = 0; i < n; i++) this.tono(b, { d: .09 + Math.random() * .1, v: .025, hasta: b * s, cuando: i * .16, pan: p, dest: g }); };
    ({
      bosque: () => { R({ f: 420, v: .16 }); R({ tipo: 'bandpass', f: 5200, q: 9, v: .035, buf: 'blanco' }); R({ tipo: 'bandpass', f: 6900, q: 14, v: .028, buf: 'blanco' }); rep(ave, 900, 3600); rep(() => { for (let i = 0; i < 4; i++) this.tono(880, { d: .05, v: .012, cuando: i * .09, hasta: 940, tipo: 'triangle', dest: g, pan: .5 }); }, 2500, 6000); },
      fluido: () => { R({ f: 260, v: .2 }); pad([55, 82.4, 110, 164.8]); rep(() => this.tono(180 + Math.random() * 260, { d: .16, v: .03, hasta: 700, dest: g, pan: Math.random() * 2 - 1 }), 500, 2400); },
      molecular: () => { pad([98, 146.8, 220, 293.7], .02); rep(() => this.tono([587, 740, 880, 1175][Math.floor(Math.random() * 4)], { d: 1.6, v: .018, dest: g, a: .05, pan: Math.random() * 2 - 1 }), 900, 2600); },
      corazon: () => { R({ f: 180, v: .16 }); pad([55, 65.4], .025); }, espacio: () => { R({ f: 120, v: .22 }); pad([41.2, 61.7, 92.5, 138.6, 185], .024); },
      laboratorio: () => { R({ f: 240, v: .07 }); pad([110, 165, 247], .01); }, estadio: () => { const x = R({ tipo: 'bandpass', f: 620, q: .5, v: .11, buf: 'blanco' }); rep(() => x.g.gain.setTargetAtTime(.07 + Math.random() * .08, c.currentTime, 1.2), 1500, 3500); rep(() => { for (let i = 0; i < 5; i++) this.tono(105, { d: .16, v: .05, hasta: 62, cuando: [0, .3, .6, .75, .9][i], dest: g }); }, 2600, 2700); },
      agua: () => { R({ f: 700, v: .15 }); R({ tipo: 'bandpass', f: 1500, q: .8, v: .025, buf: 'blanco' }); }, canal: () => { R({ f: 480, v: .2 }); R({ tipo: 'bandpass', f: 1300, q: .6, v: .02, buf: 'blanco' }); rep(() => { const p = Math.random() - .5; for (let i = 0; i < 3; i++) this.tono(1500, { d: .22, v: .016, hasta: 950, cuando: i * .3, pan: p, dest: g }); }, 3500, 9000); },
      electrico: () => { pad([60, 120, 180], .012, 'triangle'); pad([220, 330], .008); }, volcan: () => { R({ f: 90, v: .5 }); R({ f: 520, v: .12 }); pad([49, 73.4], .02); }
    })[n]?.();
    this.pararAmb = () => { on = false; tm.forEach(clearTimeout); g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .5); setTimeout(() => { vivos.forEach(v => { try { v.parar(); } catch { } }); g.disconnect(); }, 2500); this.pararAmb = null; };
  }
  callar() { this.turno = (this.turno ?? 0) + 1; try { this.fv?.stop(); } catch { } this.fv = null; if (window.speechSynthesis) speechSynthesis.cancel(); if (this.c) this.amb.gain.setTargetAtTime(.8, this.c.currentTime, .4); this.hablando = false; }
  /** Los clips de un mundo viajan juntos en voz/<mundo>.mp3; se descargan una vez y se recortan por bytes. */
  async clip(id) {
    const i = id.indexOf('-'), m = id.slice(0, i), v = VOCES[m]?.[id.slice(i + 1)]; if (!v) throw new Error('sin voz ' + id);
    if (this.paq?.m !== m) this.paq = { m, b: fetch(`voz/${m}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }) };
    const paq = this.paq; try { return (await paq.b).slice(v[0], v[0] + v[1]); } catch (e) { if (this.paq === paq) this.paq = null; throw e; }
  }
  /** Reproduce la narración; devuelve la duración y avisa al terminar. */
  async narrar(id, texto, { alEmpezar, alTerminar } = {}) {
    this.callar(); const yo = this.turno; if (!this.c || !this.activo) return alEmpezar?.(0);
    try {
      let b = this.cache.get(id); if (!b) { b = await this.c.decodeAudioData(await this.clip(id)); this.cache.set(id, b); if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value); }
      if (yo !== this.turno) return; const s = this.fv = this.c.createBufferSource(); s.buffer = b; s.connect(this.voz); this.amb.gain.setTargetAtTime(.32, this.c.currentTime, .3); this.hablando = true; s.onended = () => { if (yo !== this.turno) return; this.hablando = false; this.amb.gain.setTargetAtTime(.8, this.c.currentTime, .8); alTerminar?.(); }; s.start(this.c.currentTime + .15); alEmpezar?.(b.duration);
    } catch { if (yo !== this.turno || !window.speechSynthesis) return alEmpezar?.(0); const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-419'; u.onend = () => yo === this.turno && alTerminar?.(); speechSynthesis.speak(u); alEmpezar?.(texto.length / 14); }
  }
}
