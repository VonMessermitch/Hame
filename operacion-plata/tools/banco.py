#!/usr/bin/env python3
"""Junta banco/*.mp3 (sonidos libres o propios) y banco/_wf/*.mp3 (Western Front: solo dentro del juego, no se versionan sueltos) en sonidos/banco.json, que el juego baja aparte.   python3 tools/banco.py"""
import base64, glob, json, os
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.makedirs(A + '/sonidos', exist_ok=True)
D = {os.path.basename(f)[:-4]: base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(A + '/banco/*.mp3') + glob.glob(A + '/banco/_wf/*.mp3'))}
json.dump(D, open(A + '/sonidos/banco.json', 'w'), separators=(',', ':')); print(len(D), 'sonidos,', round(os.path.getsize(A + '/sonidos/banco.json') / 1e6, 2), 'MB')
