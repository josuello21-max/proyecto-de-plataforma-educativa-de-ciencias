"""Genera la narración con Kokoro-82M (Apache-2.0).
Uso: node herramientas/guiones.mjs > g.json && python herramientas/voces.py g.json model.onnx voices.npz [parte total]
Requiere: pip install kokoro-onnx soundfile, y ffmpeg. Solo rehace los guiones cuyo texto cambió (voz/clips/indice/). Después: node herramientas/empaquetar.mjs."""
import sys, json, os, re, subprocess, hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
g = json.load(open(sys.argv[1])); parte, total = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 1)
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voz', 'clips'); os.makedirs(raiz + '/indice', exist_ok=True)
VOZ = {m: 'ef_dora' for m in 'bosque adn corazon reacciones ph ondas solar digestion defensa seleccion flor luz disolucion respirar movimiento arbol embrion iman carbono clima crias hormonas ciclo sopa fotosintesis gota sonido mezclas nucleo'.split()}
k = Kokoro(sys.argv[2], sys.argv[3])
for i, (id, t) in enumerate(g.items()):
    if i % total != parte: continue
    v = VOZ.get(id.split('-')[0], 'em_alex'); h = hashlib.sha1((v + t).encode()).hexdigest()[:12]; marca = f'{raiz}/indice/{id}'
    if os.path.exists(marca) and open(marca).read() == h and os.path.exists(f'{raiz}/{id}.mp3'): continue
    trozos = []
    for f in re.split(r'(?<=[.!?:])\s+', t):  # por frases: respiración natural entre ideas
        a, sr = k.create(f, voice=v, speed=.95, lang='es-419'); trozos += [a, np.zeros(int(sr * .22), a.dtype)]
    tmp = f'/tmp/voz{parte}.wav'; sf.write(tmp, np.concatenate(trozos), sr)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', 'loudnorm=I=-17:TP=-1.5:LRA=9', '-ar', '24000', '-ac', '1', '-b:a', '48k', f'{raiz}/{id}.mp3'], check=True)
    open(marca, 'w').write(h); print(id, flush=True)
