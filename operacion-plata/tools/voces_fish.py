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
  'valdivia': ['0ba9195336324500a8626e473dae1877', 1, 1], 'mella': ['e3c04210c98a419890a7ca178a32759e', 1, 1], 'quirogaR': ['8ab09ce58d2f47bebea3f4a2934354d9', 1, 1.03], 'arancibia': ['d0bb431d7e064e01b3d6458e90d393f3', .97, 1.03], 'huenchumil': ['170c0525573749bd8ff7c923a695c1c4', 1, 1], 'pardo': ['95673f23c32349e6b92a9a23fd13b9fc', 1, .95],
  'otero': ['8782741702f24e89875ba134142bb420', .95, 1], 'mellaR': ['e3c04210c98a419890a7ca178a32759e', 1, 1],
  # Los hombres del fin del mundo
  'rios': ['dc8fa9b3b05d43028e8a4699389ccaa5', 1, 1.06], 'elena': ['db7db8ac290d4b3d8936127e632dbb7d', 1, 1.02], 'anselmo': ['170c0525573749bd8ff7c923a695c1c4', .97, .98], 'barria': ['2d177c284e074f768acbe350f6da809a', .92, .95], 'carcamo': ['8782741702f24e89875ba134142bb420', 1.03, 1.04], 'quirogaJ': ['8ab09ce58d2f47bebea3f4a2934354d9', 1, 1.03],
  'luque': ['e2c99cee8c294d228aea96d8fc97128c', 1, 1],
  'barrientos': ['4baaa0cb25de4fe2b5ad3c3a1d43f842', 1.04, 1.03], 'rosario': ['dc8fa9b3b05d43028e8a4699389ccaa5', .92, .95],   # Punta Arenas
  # Chillán
  'eulogio': ['95673f23c32349e6b92a9a23fd13b9fc', .95, .94], 'hortensia': ['dc8fa9b3b05d43028e8a4699389ccaa5', .9, .97], 'inostroza': ['e3c04210c98a419890a7ca178a32759e', .96, 1.03], 'peralta': ['32e871d6f0294c809419fa049f4806c6', 1, .97], 'perdido': ['9402c5fc35e7485988ce0aafa28d02c6', 1.05, 1.1],
  # Caballería blindada (Plata VI)
  'baigorria': ['8ab09ce58d2f47bebea3f4a2934354d9', .98, 1.05], 'vera': ['b21ae6bad5bc448982953847338db8bf', 1.02, 1.05], 'ojeda': ['4baaa0cb25de4fe2b5ad3c3a1d43f842', .97, 1.05], 'duarte': ['2538193f105e44e6adaeca5f5904cbad', 1, 1.05], 'bateria': ['51c155adf9284ef395af2164adb8baf2', .97, 1.05],
  # Pathfinder, Colonia
  'delara': ['2480ac96e4254720b79b088db3419b53', .97, 1.02], 'barrionuevo': ['32e871d6f0294c809419fa049f4806c6', .97, 1.02], 'nievas': ['a3310e8f0b0b47ceafc1a450c11e79aa', 1.03, 1.05], 'cufre': ['4baaa0cb25de4fe2b5ad3c3a1d43f842', 1, 1.02],
  'olivera': ['9402c5fc35e7485988ce0aafa28d02c6', .97, 1.02], 'piriz': ['b21ae6bad5bc448982953847338db8bf', 1.03, 1.03], 'bentancor': ['e3c04210c98a419890a7ca178a32759e', .97, 1], 'elvira': ['db7db8ac290d4b3d8936127e632dbb7d', 1.01, 1.03], 'ciriaco': ['95673f23c32349e6b92a9a23fd13b9fc', .95, .95], 'anselmoU': ['170c0525573749bd8ff7c923a695c1c4', .95, .97],
  # Los fantasmas del Miriñay. Los tres últimos hablan portugués de Brasil
  'fogM': ['a010ed18889c479998743f5145e9c18d', 1, 1.03], 'henM': ['53ac6dc4ad314fed88aa28732ad9c87d', .97, 1.02], 'benM': ['80dcdf21f4d04cbb8d6699afa66bbc6d', 1, 1], 'ledM': ['b21ae6bad5bc448982953847338db8bf', 1.04, 1.05], 'acoM': ['9402c5fc35e7485988ce0aafa28d02c6', 1.02, 1], 'sosM': ['583ef31df7be440582a44c21432b79c8', 1, 1.03],
  'isiM': ['95673f23c32349e6b92a9a23fd13b9fc', .94, .95], 'narM': ['2d177c284e074f768acbe350f6da809a', .95, .96], 'ofiM': ['5e297d1ba2134ed8a33daa3c80b7eee8', 1, 1.03], 'solM': ['e2c99cee8c294d228aea96d8fc97128c', 1.02, 1.03], 'radM': ['51c155adf9284ef395af2164adb8baf2', 1, 1.05], 'menM': ['2538193f105e44e6adaeca5f5904cbad', 1.04, 1.06],
  'br1M': ['b5f8214552da406f801acf049ef1def4', 1, 1], 'br2M': ['91fe8de7c1184912b15ff4fb8eafa366', 1, 1.04], 'nogM': ['d0e8a87bcf674fa092d458f2af4f4900', 1, 1.02],
  # Operación Plata
  'molina': ['34eb9fada5c04d70a7ea76774b40ab99', 1, 1.03], 'cabo': ['8782741702f24e89875ba134142bb420', 1, 1.03], 'ferreyra': ['288cae61bf294cb8a3f165676e51470a', 1, 1.05], 'acosta': ['32e871d6f0294c809419fa049f4806c6', .95, 1.05], 'benitez': ['80dcdf21f4d04cbb8d6699afa66bbc6d', 1.03, 1.06],
  'radista': ['aff6cbb6bddc4fb88e5330e9ce7692ab', 1, 1.08], 'roldan': ['583ef31df7be440582a44c21432b79c8', 1, 1.04], 'teniente': ['53ac6dc4ad314fed88aa28732ad9c87d', 1, 1.06], 'blanco': ['50430162ac80444da1bba4f9c4f0a75f', 1, 1], 'agente': ['a010ed18889c479998743f5145e9c18d', 1, 1.06], 'artillero': ['b161eed6702940ab91c1bd9d5347aaf4', 1, 1.06],
  'conductor': ['b21ae6bad5bc448982953847338db8bf', .97, 1.04], 'radio': ['51c155adf9284ef395af2164adb8baf2', 1, 1.08], 'jinete': ['e2c99cee8c294d228aea96d8fc97128c', 1.04, 1.03], 'capitan': ['5e297d1ba2134ed8a33daa3c80b7eee8', .97, 1.03], 'mando': ['6814c8516d6f4add850b72f4db6e537e', .97, 1.03], 'uruguayo': ['84be9f9abb3c4c21ac1b9a3678da2d2d', 1, 1] }
TONO = {  # indicaciones para las líneas viejas, que no las traen en los datos
  'g13': '[calm, grave]', 'g14': '[firm, explaining orders]', 'g15': '[grim, tired, firm]', 'g16': '[calm, resolute]', 'g17': '[shouting, defiant, furious]', 'p1': '[quiet, gruff, fatherly]', 'p2': '[quiet, curious]', 'p3': '[quiet, sad]', 'p4': '[nervous, whispering]', 'p5': '[shouting orders]', 'b1': '[shouting, alarmed]', 'b2': '[awed, low voice]', 'b3': '[firm, loud over the engine]', 'b4': '[screaming, horrified]', 'b5': '[shouting orders]', 'c1': '[shouting, urgent]', 'c2': '[shouting, urgent]', 'c3': '[shouting orders]', 'c4': '[shouting orders]', 'c5': '[shouting]', 'c6': '[shouting orders]', 'c7': '[shouting, desperate]', 'c8': '[shouting, straining]', 'c9': '[shouting orders]', 'c10': '[out of breath, firm]', 'c11': '[shouting]', 'c12': '[screaming in pain]', 'r1': '[shouting, urgent]', 'r2': '[calm, military]', 'r3': '[shouting, alarmed]', 'r4': '[shouting, warning]', 'r5': '[tense, embarrassed]', 'r6': '[angry, sarcastic]', 'r7': '[shouting, relieved]', 'g1': '[shouting, alarmed]', 'g2': '[serious, controlled]', 'g3': '[worried]', 'g4': '[determined]', 'g5': '[doubtful, nervous]', 'g6': '[resigned, quiet]', 'g7': '[confident]', 'g8': '[calm, military]', 'g9': '[serious]', 'g10': '[firm, calm]', 'g11': '[shouting, excited]', 'g12': '[relieved]', 'd1': '[grave, firm]', 'd2': '[shouting, terrified]', 'd3': '[shouting, urgent]', 'd4': '[shouting, desperate]', 'd5': '[shouting, desperate]', 'd6': '[tired, grave]', 'e1': '[low voice, firm]', 'e2': '[low voice, tense]', 'e3': '[shouting, straining]', 'e4': '[shouting, warning]', 'e5': '[shouting orders]', 'e6': '[shouting, pleading]', 'e7': '[exhausted, relieved]', 'f1': '[curious]', 'f2': '[grave, tired]', 'f3': '[calm, military]', 'f4': '[shouting, alarmed]', 'f5': '[shouting, excited]', 'f6': '[exhausted, firm]', 'h1': '[defeated, anxious]', 'h2': '[calm, determined]', 'h3': '[grave, tired]', 'h4': '[tense, out of breath]', 'h5': '[resigned, calm]', 'i1': '[grave, low voice]', 'i2': '[shouting orders]', 'i3': '[in pain, gritting teeth]', 'i4': '[out of breath, tense]', 'i5': '[tired, solemn]', 'i6': '[dignified, quiet]', 'i7': '[calm, military]', 'i8': '[exhausted, quiet]', 'i9': '[quiet, lost]', 'i10': '[whispering, praying, moved]', 'i11': '[sighing, relieved, half laughing]', 'i12': '[sad, quiet, bitter]', 'i13': '[resigned, quiet]', 'i14': '[whispering, shocked]', 'i15': '[warm, tired, friendly]', 'i16': '[chuckling, tired, incredulous]',
  'x1a': '[whispering]', 'x1b': '[quiet, intimate]', 'x1c': '[quiet, warm]', 'x1d': '[calm, fatherly]', 'x1e': '[nauseous, weak]', 'x1f': '[tired]', 'x1g': '[polite]', 'x1h': '[shouting orders]', 'x1i': '[determined]', 'x1j': '[shouting over the storm]', 'x1k': '[shouting, warning]', 'x1k2': '[shouting, warning]', 'x1l': '[shouting over the storm]', 'x1m': '[shouting, urgent]', 'x1n': '[shouting over the storm]', 'x1o': '[shouting, alarmed]', 'x1q': '[shouting, desperate]', 'x1p': '[screaming, terrified]', 'x1r': '[screaming]', 'x1s': '[defeated, quiet]', 'x1t': '[urgent]', 'x1u': '[grave, pained]', 'x1v': '[shouting, alarmed]', 'x1w': '[shouting orders]', 'x1x': '[grave]', 'x1y': '[grave, quiet]',
  'x2a': '[quiet, respectful]', 'x2b': '[tender, reading a letter]', 'x2c': '[quiet, sad]', 'x2d': '[quiet, sad]', 'x2e': '[quiet]', 'x2f': '[shouting, alarmed]', 'x2g': '[tense, commanding]', 'x2h': '[serious]', 'x2i': '[tense]', 'x2j': '[whispering, tense]', 'x2k': '[grave]', 'x2l': '[firm, low voice]', 'x2m': '[whispering]', 'x2n': '[quiet]', 'x2o': '[quiet]', 'x2p': '[curious]', 'x2q': '[quiet, grave]', 'x2r': '[quiet, moved]', 'x2s': '[quiet]', 'x2t': '[thoughtful, quiet]' }
def datos():
    js = "const f=require('fs'),s=['10_datos','12_formosa_datos','13_andes_datos','14_colonia_datos','13e_rim22_datos','13f_mirinay_datos'].map(k=>f.readFileSync('%s/src/'+k+'.js','utf8')).join('\\n');console.log(JSON.stringify(new Function(s+';return {V:VOCES,Q:QUIEN}')()))" % A
    return json.loads(subprocess.check_output(['node', '-e', js]))
PT = {'br1M', 'br2M', 'nogM'}   # personajes que hablan portugués
def pide(voz, texto, vel, sal, temp=.7, len_='es'):
    q = json.dumps({'text': texto, 'reference_id': voz, 'format': 'mp3', 'sample_rate': 44100, 'mp3_bitrate': 128, 'temperature': temp, 'top_p': .7, 'language': len_, **({} if vel == 1 else {'prosody': {'speed': vel}})})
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
    rad = len(Q) > 4 or '[radio' in to; to = to.replace('[radio, ', '[')   # «radio» en el tono: esa línea sale por el transmisor
    v, tono, vel = ELENCO[q]; tmp = tempfile.mktemp('.mp3')
    if not pide(v, (to + ' ' if to else '') + t, 1, tmp, len_='pt' if q in PT else 'es'): return i, 'SIN VOZ'
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
    if tono != 1: f += ',asetrate=%d,aresample=44100,atempo=%.4f' % (int(44100 * tono), 1 / tono)
    if vel != 1: f += ',atempo=%.4f' % vel   # el modelo gratuito ya no acepta cambiar la velocidad: se hace acá
    f += ',highpass=f=420,lowpass=f=2700,volume=1.5,acrusher=bits=9:mix=0.25' if rad else ',highpass=f=70'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f + ',loudnorm=I=-17:TP=-1.5:LRA=9', '-ac', '1', '-ar', '24000', '-b:a', '40k', o], check=True); os.remove(tmp)
    return i, round(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o])), 1)
if __name__ == '__main__':
    d = datos(); L = [(i, *(v + [''])[:3]) for i, v in d['V'].items() if re.match(sys.argv[1], i)]; re_ = '--rehacer' in sys.argv
    with ThreadPoolExecutor(4) as p:
        for i, r in p.map(lambda a: graba(a[0], a[1], a[2], a[3] or TONO.get(a[0], ''), d['Q'][a[1]], re_), L): print(i, r, flush=True)
