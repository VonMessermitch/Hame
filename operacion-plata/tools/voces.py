# -*- coding: utf-8 -*-
"""Graba VOCES (src/10_datos.js y src/12_formosa_datos.js y src/13_andes_datos.js) con Kokoro (Apache-2.0). Uso: python3 tools/voces.py CARPETA (model_fp16.onnx y voces.npz)"""
import sys, os, json, subprocess, tempfile, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]
d = json.loads(subprocess.check_output(['node', '-e', "const f=require('fs'),s=f.readFileSync('%s/src/10_datos.js','utf8')+f.readFileSync('%s/src/12_formosa_datos.js','utf8')+f.readFileSync('%s/src/13_andes_datos.js','utf8');console.log(JSON.stringify(new Function(s+';return {V:VOCES,Q:QUIEN}')()))" % (A, A, A)]))
DICE = {'kg1': '¡Yajá! ¡Yajá!', 'kg2': '¡Peyapí!', 'kg3': '¡Peñemí!', 'kg4': '¡Peyapí, peyapí!', 'kg5': '¡Peyú coápe!'}   # guaraní: cómo se le escribe a una voz castellana
k = Kokoro(D + '/model_fp16.onnx', D + '/voces.npz'); tmp = tempfile.mktemp('.wav'); os.makedirs(A + '/voz', exist_ok=True)
for i, (q, t, *_) in d['V'].items():
    o = '%s/voz/%s.mp3' % (A, i)
    if os.path.exists(o): continue
    Q = d['Q'][q]; to = Q[3]
    for v in (Q[2] / to, Q[2] / to + .04, Q[2] / to - .05, 1.0):
        a, sr = k.create(DICE.get(i, t), voice=Q[1], speed=float(np.clip(v, .7, 1.4)), lang='es-419')
        if np.isfinite(a).all() and len(a) and np.abs(a).max() > .02: break
    else: print('SIN VOZ', i); continue
    nz = np.nonzero(np.abs(a) > .01)[0]; a = a[max(0, nz[0] - 300):nz[-1] + 1200]; sf.write(tmp, a / np.abs(a).max() * .85, sr)
    f = 'asetrate=%d,aresample=24000' % int(sr * to) + (',highpass=f=420,lowpass=f=2700,volume=1.6,acrusher=bits=9:mix=0.25' if len(Q) > 4 else '')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f, '-ac', '1', '-ar', '24000', '-b:a', '36k', o], check=True)
print(len(os.listdir(A + '/voz')), 'voces')
