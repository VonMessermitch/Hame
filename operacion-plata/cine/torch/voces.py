# -*- coding: utf-8 -*-
"""Graba los diálogos de «El último hombre de Torch» en voz/ con Fish Audio (modelo gratuito) y voces con licencia; ninguna imita a una persona conocida.
Uso: python3 voces.py [id…]   sin ids hace las que faltan"""
import sys, os, json, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D + '/../../tools'); from voces_fish import pide
d = json.load(open(D + '/voces.json')); os.makedirs(D + '/voz', exist_ok=True)
def graba(i, voz=None, sal=None):
    q, t, to = d['lineas'][i]; _, v, tono, vel = d['elenco'][q]; tmp = tempfile.mktemp('.mp3'); sal = sal or f'{D}/voz/{i}.mp3'
    if not pide(voz or v, to + ' ' + t, vel, tmp): return i, 'SIN VOZ'
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
    if tono != 1: f += ',asetrate=%d,aresample=44100,atempo=%.4f' % (int(44100 * tono), 1 / tono)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f + ',highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9', '-ac', '1', '-ar', '44100', '-b:a', '96k', sal], check=True); os.remove(tmp)
    return i, float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sal]))
if __name__ == '__main__':
    L = sys.argv[1:] or [i for i in d['lineas'] if not os.path.exists(f'{D}/voz/{i}.mp3')]
    with ThreadPoolExecutor(4) as p:
        for r in p.map(graba, L): print(*r, flush=True)
