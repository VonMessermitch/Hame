# -*- coding: utf-8 -*-
"""Graba los diálogos con Fish Audio (modelo s2.1-pro-free) en voz/. Reemplaza a tools/voces.py donde hace falta actuación.
Uso: python3 tools/voces_fish.py PREFIJO [--rehacer]   (PREFIJO: x = campaña de los Andes, x4, k…)
La clave no va en el código: la pone el entorno (secreto de red de api.fish.audio) o, fuera de él, la variable FISH_API_KEY.
Solo se usan voces publicadas con derechos («licensed»); ninguna imita a una persona conocida."""
import sys, os, re, json, subprocess, tempfile, time
from concurrent.futures import ThreadPoolExecutor
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# personaje: [voz, tono final (1 = como viene), velocidad]
ELENCO = {
  'soria': ['2d177c284e074f768acbe350f6da809a', 1, 1], 'ferreyraJ': ['a3310e8f0b0b47ceafc1a450c11e79aa', 1, 1.05], 'mateo': ['2480ac96e4254720b79b088db3419b53', 1.03, 1], 'britos': ['4baaa0cb25de4fe2b5ad3c3a1d43f842', 1, 1],
  'bazan': ['b21ae6bad5bc448982953847338db8bf', 1.04, 1], 'lezica': ['912e9b37ec5b43ae8361fd56154f7881', .96, 1.08], 'guardia': ['9402c5fc35e7485988ce0aafa28d02c6', 1, 1.05], 'vigia': ['2538193f105e44e6adaeca5f5904cbad', 1.04, 1.08], 'megaf': ['c9315f56af144285b3847bdd4695d9ce', 1, 1.05],
  'valdivia': ['0ba9195336324500a8626e473dae1877', 1, 1], 'mella': ['e3c04210c98a419890a7ca178a32759e', 1, 1], 'quirogaR': ['8ab09ce58d2f47bebea3f4a2934354d9', 1, 1.03], 'arancibia': ['d0bb431d7e064e01b3d6458e90d393f3', .97, 1.03], 'huenchumil': ['170c0525573749bd8ff7c923a695c1c4', 1, 1], 'pardo': ['95673f23c32349e6b92a9a23fd13b9fc', 1, .95] }
TONO = {  # indicaciones para las líneas viejas, que no las traen en los datos
  'x1a': '[whispering]', 'x1b': '[quiet, intimate]', 'x1c': '[quiet, warm]', 'x1d': '[calm, fatherly]', 'x1e': '[nauseous, weak]', 'x1f': '[tired]', 'x1g': '[polite]', 'x1h': '[shouting orders]', 'x1i': '[determined]', 'x1j': '[shouting over the storm]', 'x1k': '[shouting, warning]', 'x1k2': '[shouting, warning]', 'x1l': '[shouting over the storm]', 'x1m': '[shouting, urgent]', 'x1n': '[shouting over the storm]', 'x1o': '[shouting, alarmed]', 'x1q': '[shouting, desperate]', 'x1p': '[screaming, terrified]', 'x1r': '[screaming]', 'x1s': '[defeated, quiet]', 'x1t': '[urgent]', 'x1u': '[grave, pained]', 'x1v': '[shouting, alarmed]', 'x1w': '[shouting orders]', 'x1x': '[grave]', 'x1y': '[grave, quiet]',
  'x2a': '[quiet, respectful]', 'x2b': '[tender, reading a letter]', 'x2c': '[quiet, sad]', 'x2d': '[quiet, sad]', 'x2e': '[quiet]', 'x2f': '[shouting, alarmed]', 'x2g': '[tense, commanding]', 'x2h': '[serious]', 'x2i': '[tense]', 'x2j': '[whispering, tense]', 'x2k': '[grave]', 'x2l': '[firm, low voice]', 'x2m': '[whispering]', 'x2n': '[quiet]', 'x2o': '[quiet]', 'x2p': '[curious]', 'x2q': '[quiet, grave]', 'x2r': '[quiet, moved]', 'x2s': '[quiet]', 'x2t': '[thoughtful, quiet]' }
def datos():
    js = "const f=require('fs'),s=['10_datos','12_formosa_datos','13_andes_datos'].map(k=>f.readFileSync('%s/src/'+k+'.js','utf8')).join('\\n');console.log(JSON.stringify(new Function(s+';return {V:VOCES,Q:QUIEN}')()))" % A
    return json.loads(subprocess.check_output(['node', '-e', js]))
def pide(voz, texto, vel, sal, temp=.7):
    q = json.dumps({'text': texto, 'reference_id': voz, 'format': 'mp3', 'sample_rate': 44100, 'mp3_bitrate': 128, 'temperature': temp, 'top_p': .7, 'language': 'es', 'prosody': {'speed': vel, 'volume': 0, 'normalize_loudness': True}})
    h = ['-H', 'Content-Type: application/json', '-H', 'model: s2.1-pro-free']; env = dict(os.environ)
    if os.environ.get('FISH_API_KEY'): h += ['-H', 'Authorization: Bearer ' + os.environ['FISH_API_KEY']]
    for i in range(4):
        r = subprocess.run(['curl', '-sS', '-m', '60', '-o', sal, '-w', '%{http_code}', 'https://api.fish.audio/v1/tts', *h, '-d', q], capture_output=True, text=True)
        if r.stdout == '200' and os.path.getsize(sal) > 4000: return 1
        time.sleep(3 * (i + 1))
    print('  falla', r.stdout, r.stderr[:80]); return 0
def graba(i, q, t, to, Q, rehacer):
    o = '%s/voz/%s.mp3' % (A, i)
    if os.path.exists(o) and not rehacer: return i, 'ya estaba'
    if q not in ELENCO: return i, 'sin elenco: ' + q
    v, tono, vel = ELENCO[q]; tmp = tempfile.mktemp('.mp3')
    if not pide(v, (to + ' ' if to else '') + t, vel, tmp): return i, 'SIN VOZ'
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
    if tono != 1: f += ',asetrate=%d,aresample=44100,atempo=%.4f' % (int(44100 * tono), 1 / tono)
    f += ',highpass=f=420,lowpass=f=2700,volume=1.5,acrusher=bits=9:mix=0.25' if len(Q) > 4 else ',highpass=f=70'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f + ',loudnorm=I=-17:TP=-1.5:LRA=9', '-ac', '1', '-ar', '24000', '-b:a', '40k', o], check=True); os.remove(tmp)
    return i, round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o])), 1)
if __name__ == '__main__':
    d = datos(); L = [(i, *(v + [''])[:3]) for i, v in d['V'].items() if re.match(sys.argv[1], i)]; re_ = '--rehacer' in sys.argv
    with ThreadPoolExecutor(4) as p:
        for i, r in p.map(lambda a: graba(a[0], a[1], a[2], a[3] or TONO.get(a[0], ''), d['Q'][a[1]], re_), L): print(i, r, flush=True)
