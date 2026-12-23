#!/usr/bin/env python3
"""snd/*.mp3 a partir de los sonidos del repositorio (uso personal; no se suben sueltos). Uso: python3 operacion-plata/tools/audio.py · necesita ffmpeg"""
import os, subprocess, sys
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.dirname(A)
F = 'assets/audio/processed/frente/%s.ogg'; C = 'trailer/cine_aethrion/aud/sfx/%s.mp3'; V = 'assets/audio/processed/vehiculos/%s.ogg'; I = 'assets/voz/items/%s.wav'; W = 'assets/audio/processed/armas/%s.ogg'
# nombre: (ruta, inicio, duración, kb); en vez de una ruta puede ir una mezcla [(ruta, retraso en ms, volumen, velocidad)…]
# De Western Front salen acá las voces de fondo, la alarma, lluvia, trueno y grillos; las demás tomas del pack van a banco/_wf (tools/banco_audio.py)
# galope.mp3 y relincho.mp3 los escribe tools/animales_audio.py. Las variantes de banco/ se arman con tools/banco_audio.py
# los disparos de fusil, pistola y fusil ametrallador salen del banco del proyecto (v34/v35 y armas), no de Western Front
S = dict(fusil=(C % 'rifle', 0, 2, 64), fusil2=(C % 'nagant', 0, 2, 56), mann=(C % 'sniper', 0, 2.2, 64), mann2=(C % 'enfield', 0, 2, 64), steyr=(W % 'beretta_01', 0, 1.5, 64), t99=(C % 'mgduales', 0, .45, 64), fusiles=([(C % 'rifle', 0, .5, 1), (C % 'nagant', 260, .4, .94), (C % 'enfield', 700, .5, 1.05), (C % 'rifle', 980, .3, .9), (C % 'sniper', 1500, .5, 1), (C % 'nagant', 1720, .35, 1.08), (C % 'enfield', 2500, .4, .93), (C % 'rifle', 2690, .5, 1.06), (C % 'nagant', 3400, .4, 1)], 0, 6, 40), pistola=(C % 'pistola', 0, 1.5, 64), subfusil=(W % 'thompson_01', 0, .9, 64), mg=(C % 'ametralladora', 0, 3, 56), mg_p=(C % 'ametralladora', 0, .42, 64), mg_t=(C % 'mg15', 0, .57, 64), mg_l=(C % 'mg15', 0, .34, 56), mort=(C % 'mort_launch', 0, 1.3, 56), mort_c=(C % 'mort_load', 0, .6, 48), silbM=(C % 'inc_s2', 0, 1.6, 40), radio_c=(I % 'RadioBomb', 0, .9, 40), naval=([(C % 'Flak88Fire1', 0, 1, .5), (C % 'ex_big1', 40, .7, .55), (C % 'ex_far1', 260, .9, .75)], 0, 5, 56), tanque_tiro=(V % 'disparotanquemedio', 0, 3, 56),
  ex1=(C % 'ex_big1', 0, 4, 56), ex2=(C % 'ex_big2', 0, 4, 56), ex3=(C % 'ex_mort2', 0, 4, 56), exl1=(C % 'ex_far1', 0, 4, 40), exl2=(C % 'ex_far2', 0, 4, 40), exl3=(C % 'ex_far3', 0, 4, 40), exg1=(C % 'ex_gren1', 0, 3, 56), exg2=(C % 'ex_gren2', 0, 3, 56), exagua=(C % 'ex_water', 0, 3.5, 48), exbarco=(C % 'ex_boat', 0, 4, 48), exmetal=(C % 'ex_metal', 0, 3.5, 56),
  silbC=(C % 'inc_s1', 0, 3, 40), silbN=(C % 'inc_long2', 0, 3, 40),
  wz1=(C % 'wz1', 0, 1, 48), wz2=(C % 'wz2', 0, 1, 48), wz3=(C % 'wz3', 0, 1, 48), wz4=(C % 'wz4', 0, 1, 48), rebote=(C % 'wz6', 0, 1, 48), blind=([(C % 'ld_metal', 0, 1, 1.7), (C % 'gb_stone3', 0, .35, 1.3)], 0, .6, 48), piedra=(C % 'gb_stone1', 0, 1, 40),
  tierra1=(C % 'fs_dirt1', 0, 1, 40), tierra2=(C % 'fs_dirt2', 0, 1, 40), tierra3=(C % 'fs_dirt3', 0, 1, 40), piedra1=(C % 'fs_stone1', 0, 1, 40), piedra2=(C % 'fs_stone2', 0, 1, 40), piedra3=(C % 'fs_stone3', 0, 1, 40), madera1=(C % 'fs_wood1', 0, 1, 40), madera2=(C % 'fs_wood2', 0, 1, 40), madera3=(C % 'fs_wood3', 0, 1, 40), vadeo1=(C % 'fs_wade1', 0, 1.2, 40), vadeo2=(C % 'fs_wade2', 0, 1.2, 40), caida=(C % 'ld_dirt', 0, 1, 40), dano=(C % 'ld_hurt', 0, 1, 48),
  g_pin=(C % 'g_pin', 0, 1, 48), g_tira=(C % 'g_throw1', 0, 1, 40), g_piedra=(C % 'gb_stone2', 0, 1, 40), rec_a=(C % 'rel_start', 0, 1.2, 48), rec_b=(C % 'rel_loop', 0, 1, 48), rec_c=(C % 'rel_end', 0, 1.2, 48), rec_smg=(W % 'thompson_reload', 0, 4, 48), rec_pis=(W % 'mp40_reload_not_empty', 0, 3, 40),
  motor=([(V % 'movimientotanque', 0, 1, 1.4)], .3, 7.6, 40), tanque=(V % 'movimientotanque', 0, 8, 40), carga=('assets/voz/charge/carga de infanteria.wav', 0, 8, 40), avion=(V % 'flyby', 0, 12, 40), alarma=(F % 'gas_alarm_gong_01', 0, 5, 32), silbato=('assets/voz/charge/silbato.wav', 0, 3, 40), tropel=('assets/voz/charge/troops_running.mp3', 0, 10, 32),
  lluvia=(F % 'rain_loop', 2, 12, 32), trueno=(F % 'thunder_close_01', 0, 6, 40), metal1=(C % 'fs_metal1', 0, 1, 40), metal2=(C % 'fs_metal2', 0, 1, 40), metal3=(C % 'fs_metal3', 0, 1, 40), cruje1=([('veil-below/snd/puerta_acero.mp3', 0, 1, .42)], 0, 3.4, 40), cruje2=([('veil-below/snd/derrumbe.mp3', 0, .5, .4), ('veil-below/snd/puerta_acero.mp3', 300, .7, .33)], 0, 4, 40), sirena=('@aevalsrc=(sin(2*PI*117*t)+.7*sin(2*PI*176*t)+.4*sin(2*PI*234*t)+.25*sin(2*PI*353*t))*.3*min(1\\,t*4)*min(1\\,(3.4-t)*2):d=3.4', 0, 3.4, 40), timbre=('@aevalsrc=(sin(2*PI*1180*t)+.6*sin(2*PI*2790*t)+.3*sin(2*PI*4410*t))*.4*(exp(-9*mod(t\\,.34))):d=1.02', 0, 1, 48),
  olas=(C % 'amb_wave', 0, 14, 40), viento=(C % 'amb_wind', 0, 12, 32), fuego=(C % 'amb_fire', 0, 10, 32), voces=(F % 'trench_life_loop', 0, 12, 32), grillos=(F % 'night_crickets_loop', 0, 12, 32), papel=(I % 'Item_PaperPU_01', 0, 2, 40), botiquin=(I % 'Health_MedKit_01', 0, 2, 40), equipo=(I % 'Item_UniformPU_03', 0, 2, 40), dio=(I % 'hit_notify', 0, 1, 40), tecla=(I % 'Shell_TypeKey_01', 0, 1, 40), musica=('trailer/audio/music.wav', 0, 70, 48))
LAZO = {'lluvia', 'motor', 'tanque', 'galope', 'olas', 'viento', 'fuego', 'voces', 'tropel', 'grillos'}
os.makedirs(A + '/snd', exist_ok=True); t = 0; SOLO = set(sys.argv[1:])   # nombres sueltos: solo esos
for n, (p, a, d, kb) in S.items():
    if SOLO and n not in SOLO: continue
    L = p if isinstance(p, list) else [(p, 0, 1, 1)]
    if any(q[0][0] != '@' and not os.path.exists(H + '/' + q[0]) for q in L): print('FALTA', p); continue
    if isinstance(p, list):   # mezcla previa a un wav temporal
        fc = ';'.join('[%d]aresample=44100,aformat=channel_layouts=mono,asetrate=%d,aresample=44100,volume=%g,adelay=%d[a%d]' % (i, 44100 * v, g, r, i) for i, (_, r, g, v) in enumerate(L)) + ';' + ''.join('[a%d]' % i for i in range(len(L))) + 'amix=%d:dropout_transition=0,volume=%d,alimiter=limit=.95' % (len(L), len(L)); w = '%s/snd/%s.t.wav' % (A, n)
        subprocess.run(['ffmpeg', '-v', 'error', '-y'] + [x for q in L for x in ('-i', H + '/' + q[0])] + ['-filter_complex', fc, w], check=True)
    else: w = H + '/' + p
    ge = isinstance(p, str) and p[0] == '@'; en = ['-f', 'lavfi', '-i', p[1:]] if ge else ['-ss', str(a), '-t', str(d), '-i', w]   # @: sonido sintetizado
    af = 'loudnorm=I=-20:TP=-2' if n in LAZO or n in ('musica', 'fusiles') else 'silenceremove=start_periods=1:start_threshold=-46dB,volume=1'
    o = '%s/snd/%s.mp3' % (A, n); subprocess.run(['ffmpeg', '-v', 'error', '-y', *en, '-ac', '1', '-ar', '32000' if kb < 48 else '44100', '-af', af, '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, '-map_metadata', '-1', o], check=True)
    if isinstance(p, list): os.remove(w)
    if n not in LAZO and n != 'musica':   # igualar pico
        r = subprocess.run(['ffmpeg', '-i', o, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr; m = float(r.split('max_volume:')[1].split('dB')[0])
        if m < -4: q = o + '.t.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o, '-af', 'volume=%.1fdB' % (-2 - m), '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, q], check=True); os.replace(q, o)
    t += os.path.getsize(o)
print(len(S), 'sonidos', round(t / 1e6, 2), 'MB')
