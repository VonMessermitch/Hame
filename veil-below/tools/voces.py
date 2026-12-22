# -*- coding: utf-8 -*-
"""Graba las líneas de VOCES (src/10_datos.js) con Kokoro (Apache-2.0) en voz/<id>.mp3.
Uso: python3 tools/voces.py CARPETA   (con model_fp16.onnx y em_alex.bin, em_santa.bin de onnx-community/Kokoro-82M-v1.0-ONNX)"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]
d = json.loads(subprocess.check_output(['node', '-e', "const s=require('fs').readFileSync('%s/src/10_datos.js','utf8');console.log(JSON.stringify(new Function(s+';return {V:VOCES,C:Object.assign({otto:OTTO,capataz:{voz:\"em_santa\",vsp:.9}},COMPAS)}')()))" % A]))
np.savez(D + '/voces.npz', **{v: np.fromfile('%s/%s.bin' % (D, v), np.float32).reshape(-1, 1, 256) for v in ('em_alex', 'em_santa')})
k = Kokoro(D + '/model_fp16.onnx', D + '/voces.npz')
for i, t in d['V'].items():
    o = '%s/voz/%s.mp3' % (A, i)
    if os.path.exists(o): continue
    c = d['C'][i.split('_')[0]]; 
    for v in (c['vsp'], c['vsp'] + .04, c['vsp'] - .05, 1.0):   # fp16 a veces devuelve NaN con una velocidad puntual
        a, sr = k.create(t, voice=c['voz'], speed=v, lang='es')
        if np.isfinite(a).all() and len(a) and np.abs(a).max() > .02: break
    else: print('SIN VOZ', i, flush=True); continue
    nz = np.nonzero(np.abs(a) > .01)[0]; a = a[max(0, nz[0] - 300):nz[-1] + 1200]
    a = a / np.abs(a).max() * .85; sf.write('/tmp/_v.wav', a, sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/_v.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k', o], check=True); print(i, round(len(a) / sr, 1), flush=True)
