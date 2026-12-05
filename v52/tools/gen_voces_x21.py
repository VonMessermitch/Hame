#!/usr/bin/env python3
"""v52 · voces Kokoro del nivel XXI «Las Dos Lunas» (Hallmann, escuadra, radio y barks).
Extrae las líneas de vGAI/src/varesk_two_moons_vgai.js (saySq / radio21 / BARK21), las sintetiza en local con
Kokoro (tools/voz/.venv + tools/voz/modelo), las pasa a MP3 de 32 kbps en assets/voz/x21/ y empaqueta
v52/data/voces_x21_v52.js con el formato de v50/data/voces_v50.js (VOZ40.datos / VOZ40.texto por texto exacto).
Uso: tools/voz/.venv/bin/python v52/tools/gen_voces_x21.py [--solo-empaquetar]"""
import base64, json, os, re, subprocess, sys, unicodedata
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = R + '/vGAI/src/varesk_two_moons_vgai.js'
OUT = R + '/assets/voz/x21'
PACK = R + '/v52/data/voces_x21_v52.js'
RADIO = 'highpass=f=450,lowpass=f=3000,acompressor=threshold=0.1:ratio=6'
# hablante: (mezcla de voces, velocidad, semitonos, filtro)
P = {
 'Sargento Hallmann': ({'em_alex': 1}, 0.90, -2.5, 'lowshelf=g=3:f=200'),          # frío y cansado
 'Cabo Stein': ({'em_santa': .8, 'em_alex': .2}, 1.00, -0.5, ''),
 'Soldado Vogt': ({'em_santa': 1}, 1.14, 2.0, ''),                                   # joven nervioso
 'Ametrallador Brauer': ({'em_alex': .7, 'em_santa': .3}, 1.04, -1.0, ''),
 'Sanitario Lenk': ({'em_santa': .6, 'em_alex': .4}, 0.96, -1.5, ''),
 'Radiotelegrafista Merten': ({'ef_dora': 1}, 1.05, 0, ''),
 'RADIO': ({'ef_dora': 1}, 1.02, 0, RADIO),
}
RADIO_BARKS = 'Radiotelegrafista Merten'
def norm(t):
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    for ch in '«»¡!¿?.,;:"\'()[]—–-': t = t.replace(ch, ' ')
    return ' '.join(t.lower().split())
def lineas():
    s = open(SRC, encoding='utf-8').read()
    out, seen = [], set()
    def add(who, txt):
        txt = txt.replace("\\'", "'")
        if '\' + ' in txt or not txt.strip(): return
        k = norm(txt)
        if k in seen: return
        seen.add(k); out.append((who, txt))
    for m in re.finditer(r"saySq\('([^']+)',\s*'((?:[^'\\]|\\.)*)'", s): add(m.group(1), m.group(2))
    for m in re.finditer(r"talk\(\[\['([^']+)', '((?:[^'\\]|\\.)*)'", s): add(m.group(1), m.group(2))
    for m in re.finditer(r"\['(Cabo Stein|Soldado Vogt|Ametrallador Brauer)', '(¡Granada[^']*)'\]", s): add(m.group(1), m.group(2))
    for m in re.finditer(r"radio21\('((?:[^'\\]|\\.)*)'", s): add('RADIO', m.group(1))
    b = s[s.index('/*BARKS21*/'):s.index('/*FIN-BARKS21*/')]
    for m in re.finditer(r"\['([^']+)', \[((?:'(?:[^'\\]|\\.)*'(?:, )?)+)\]\]", b):
        for t in re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(2)): add(m.group(1), t)
    return out
def sintetizar(L):
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(R + '/tools/voz/modelo/kokoro-v1.0.onnx', R + '/tools/voz/modelo/voices-v1.0.bin')
    wav = '/tmp/x21_wav'; os.makedirs(wav, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    man = {}
    for i, (who, txt) in enumerate(L):
        mix, sp, st, flt = P[who]
        if who == RADIO_BARKS and re.search(r'Cuervo|frecuencia|Línea|Canal|batería|Sin respuesta', txt): flt = RADIO
        style = sum(k.get_voice_style(n) * w for n, w in mix.items())
        a, sr = k.create(txt, voice=style, speed=sp, lang='es')
        w = f'{wav}/x21_{i:03d}.wav'; sf.write(w, a, sr)
        f = 2 ** (st / 12); chain = []
        if st: chain += [f'asetrate={int(sr * f)}', 'aresample=24000', f'atempo={1 / f:.5f}']
        if flt: chain.append(flt)
        chain += ['loudnorm=I=-16:TP=-1.5:LRA=7', 'aresample=24000']
        mp3 = f'{OUT}/x21_{i:03d}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', ','.join(chain), '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', mp3], check=True)
        dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]))
        man[f'x21_{i:03d}'] = {'archivo': f'x21_{i:03d}.mp3', 'texto': txt, 'hablante': who, 'voz': '+'.join(mix), 'idioma': 'es', 'segundos': round(dur, 3), 'kb': round(os.path.getsize(mp3) / 1024, 1)}
        print(i, who, round(dur, 1), flush=True)
    json.dump(man, open(OUT + '/manifest.json', 'w'), ensure_ascii=False, indent=1)
def empaquetar():
    man = json.load(open(OUT + '/manifest.json', encoding='utf-8'))
    datos, tx = {}, {}
    for i, m in man.items():
        datos[i] = base64.b64encode(open(f"{OUT}/{m['archivo']}", 'rb').read()).decode()
        tx[norm(m['texto'])] = i
    j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    out = '/* v52 · voces Kokoro del nivel XXI «Las Dos Lunas» (Hallmann, escuadra de Veyrn, radio filtrada y barks). Se suman a VOZ40. */\n'
    out += '(function(){var V=window.VOZ40=window.VOZ40||{};V.formato=V.formato||"mp3";V.datos=Object.assign(V.datos||{},%s);V.texto=Object.assign(V.texto||{},%s);})();\n' % (j(datos), j(tx))
    open(PACK, 'w', encoding='utf-8').write(out)
    print('paquete', len(out) // 1024, 'KB;', len(man), 'líneas;', sum(os.path.getsize(f"{OUT}/{m['archivo']}") for m in man.values()) // 1024, 'KB de mp3')
if __name__ == '__main__':
    L = lineas()
    if '--lista' in sys.argv:
        for w, t in L: print(w, '|', t)
        print(len(L)); sys.exit()
    if '--solo-empaquetar' not in sys.argv: sintetizar(L)
    empaquetar()
