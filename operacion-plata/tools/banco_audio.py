#!/usr/bin/env python3
"""Variantes y detalles en banco/*.mp3, casi todo con sonidos del repositorio (lo que no: banco/fuentes/armas, ver tools/fuentes.py), cada uno a la sonoridad de la muestra
de snd/ a la que acompaña. Sin picos sobre -1 dBTP: lo que falte de sonoridad lo suma el juego al decodificar (src/69d_sonidos_nivel.js).   python3 tools/banco_audio.py"""
import os, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nivel import carga, guarda, sono, pico, SR
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.dirname(A); g = np.random.default_rng(23)
T = lambda n: carga(H + '/trailer/cine_aethrion/aud/sfx/%s.mp3' % n)
W = lambda n: carga(H + '/assets/voz/subfusiles/%s.wav' % n)
I = lambda n: carga(H + '/assets/voz/items/%s' % n)
R_ = lambda n: carga(H + '/assets/%s' % n)
F = lambda n: carga(A + '/banco/fuentes/armas/%s.mp3' % n)
def tr(x, a, d, ent=.003, sal=None):
    y = x[int(a * SR):int((a + d) * SR)].copy(); n = min(len(y), int(SR * ent)); m = min(len(y), int(SR * (min(d * .3, .4) if sal is None else sal)))
    y[:n] *= np.linspace(0, 1, n)
    if m: y[-m:] *= np.linspace(1, 0, m) ** 1.5
    return y
def corta(x, d): return tr(x, 0, min(d, len(x) / SR), .001)
def filt(x, tipo, f, o=2): return sosfilt(butter(o, f, tipo, fs=SR, output='sos'), x)
def vel(x, v): return resample_poly(x, 100, int(round(100 * v)))   # v<1: más grave y largo
def mez(d, *L):
    y = np.zeros(int(d * SR))
    for s, t, v in L:
        i = int(t * SR); s = s[:len(y) - i] / (np.abs(s).max() + 1e-9) * v; y[i:i + len(s)] += s
    m = int(SR * .08); y[-m:] *= np.linspace(1, 0, m); return y
def lejos(x, d, lp=1300, cola=1.6):   # de lejos: sin agudos ni ataque, rebotes sueltos y una cola que se apaga
    y = filt(filt(x, 'lowpass', lp), 'highpass', 70); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 1.8)
    n = int(cola * SR); ir = g.normal(size=n) * np.exp(-np.arange(n) / SR * 5 / cola) * .012; ir[0] = 1
    for s, v in ((.11, .5), (.23, .33), (.41, .22)): ir[int(s * SR)] += v
    z = fftconvolve(y, filt(ir, 'lowpass', lp * 1.4)); a = int(.012 * SR); z[:a] *= np.linspace(0, 1, a)
    return tr(np.r_[z, np.zeros(int(d * SR))], 0, d, .001)
P_ = lambda n: carga(H + '/assets/audio/processed/frente/%s.ogg' % n)
V_ = lambda n: carga(H + '/veil-below/snd/%s.mp3' % n)
S = {}; WF = set()   # nombre: (señal, muestra a la que acompaña, o la sonoridad si no acompaña a ninguna)
def pon(n, ref, x): S[n] = (x, ref)
# disparos
pon('mann_b', 'mann', F('fsl_mosin1')); pon('mann_c', 'mann2', F('fsl_enfield')); pon('fusil_b', 'fusil', F('fsl_mosin2'))
pon('fusil_lejos1', 'fusil', lejos(T('rifle'), 2.0)); pon('fusil_lejos2', 'fusil', lejos(T('nagant'), 2.2, 1000, 2.0)); pon('fusil_cola', 'fusil', lejos(T('enfield')[:int(.6 * SR)], 2.2, 800, 2.4))
pon('mg_b', 'mg_t', T('mg15')); pon('mg_c', 'mg_p', T('ametralladora')); pon('mg_d', 'mg_l', corta(T('mgduales'), .55))
am = T('ametralladora'); pon('mg_lejos', 'mg_t', lejos(mez(.9, *[(am, k * .112, .8 + .2 * g.random()) for k in range(7)]), 2.2, 1100, 1.6))
pon('subfusil_sten', 'subfusil', corta(W('sten/Sten_01'), .9)); pon('subfusil_mp40', 'subfusil', corta(W('mp40/MP40_01'), .9)); pon('subfusil_ppsh', 'subfusil', corta(W('ppsh/PPSH_01'), .8)); pon('subfusil_beretta', 'subfusil', corta(W('beretta/Beretta_01'), .9))
pon('subfusil_lejos', 'subfusil', lejos(W('sten/Sten_01')[:int(.35 * SR)], 1.1, 1500, 1.0))
pon('pistola_rev', 'pistola', T('revolver')); pon('pistola_b', 'pistola', F('fsl_1911')); pon('pistola_lejos', 'pistola', lejos(T('pistola')[:int(.4 * SR)], 1.2, 1600, 1.0))
# cañones, morteros, explosiones y proyectiles
pon('tanque_tiro_b', 'tanque_tiro', corta(T('at_gun'), 1.8)); pon('tanque_tiro_c', 'tanque_tiro', T('Flak88Fire1')); pon('tanque_tiro_d', 'tanque_tiro', corta(W('../antitankrifle/rat_01'), 1.8))
pon('naval_b', 'naval', mez(4.6, (vel(T('Flak88Fire1'), .55), 0, 1), (T('ex_far2'), .2, .7))); pon('naval_c', 'naval', mez(4.0, (vel(T('Flak_single'), .6), 0, 1), (T('ex_far3'), .3, .6)))
pon('mort_b', 'mort', mez(1.3, (T('mort_launch'), 0, 1), (T('panzerfaust'), 0, .45))); pon('mort_c_b', 'mort_c', tr(T('flak_reload'), 1.38, .9))
pon('ex4', 'ex1', T('ex_mort1')); pon('ex5', 'ex2', T('ex_mort3')); pon('exg3', 'exg1', T('ex_gren3'))
pon('silbN_b', 'silbN', T('inc_long1')); pon('silbC_b', 'silbC', T('inc_s3')); pon('wz5', 'wz1', T('wz5')); pon('wz6', 'wz2', T('wz6'))
# pasos, caídas e impactos por material
for k in (1, 2, 3):
    pon('pasto%d' % k, 'tierra%d' % k, T('fs_grass%d' % k)); pon('nieve%d' % (k + 3), 'nieve%d' % k, T('fs_snow%d' % k)); pon('imp_tierra%d' % k, 'piedra', T('gb_earth%d' % k)); pon('imp_piedra%d' % k, 'piedra', T('gb_stone%d' % k))
for k in (1, 2): pon('imp_madera%d' % k, 'piedra', T('gb_wood%d' % k))
pon('imp_metal1', 'blind', corta(vel(T('ld_metal'), 1.7), .37))
for n, f in (('pasto', 'grass'), ('nieve', 'snow'), ('piedra', 'stone'), ('madera', 'wood'), ('metal', 'metal')): pon('caida_' + n, 'caida', T('ld_' + f))
pon('g_tira_b', 'g_tira', T('g_throw2')); pon('g_tira_c', 'g_tira', T('g_throw3'))
# recargas, cerrojo y vainas
pon('rec_smg_b', 'rec_smg', W('mp40/mp40_reload')); pon('rec_smg_c', 'rec_smg', W('ppsh/ppsh_reload')); pon('rec_smg_d', 'rec_smg', W('sten/sten_reload'))
pon('rec_pis_b', 'rec_pis', W('ppsh/ppsh_reload_not_empty')); pon('rec_pis_c', 'rec_pis', W('thompson/thompson_reload_not_empty')); pon('rec_pis_d', 'rec_pis', W('sten/sten_reload_not_empty'))
pon('rec_a_v', 'rec_a', I('Shell_DrumApply_01.wav')); pon('rec_b_v', 'rec_b', I('Shell_DrumScroll_01.wav')); pon('rec_c_v', 'rec_c', I('Shell_DrumBack_01.wav'))
for k in (1, 2, 3): pon('cerrojo%d' % k, 'rec_a', F('cerrojo%d' % k)); pon('vaina%d' % k, -24.0, F('vaina%d' % k))
# cosas en las manos
pon('papel_b', 'papel', I('Item_PaperPU_02.wav')); pon('papel_c', 'papel', I('Item_PaperPU_03.wav')); pon('equipo_b', 'equipo', I('Item_BangalorePickup_01.wav')); pon('equipo_c', 'equipo', I('Health_Canteen_01.wav')); pon('tecla_b', 'tecla', I('mptypekey.wav'))
# detalles sueltos de cada misión
pon('d_herramientas', -22.0, I('Item_ToolBox_01.wav')); pon('d_alicate', -24.0, mez(1.2, *[(I('Item_WireCutter_0%d.wav' % (k + 1)), k * .28, 1) for k in range(4)]))
pon('d_pala', -22.0, mez(1.5, (I('Item_Bangaloredirt01.WAV'), 0, 1), (I('Item_Bangaloredirt02.WAV'), .75, .8))); pon('d_papeles', -24.0, I('Snd_Papers_show.wav')); pon('d_cantimplora', -22.0, I('Health_Canteen_01.wav'))
pon('d_fuego', -22.0, tr(W('../fire/Fire_Sm_loop01'), 0, 2.9, .3, .8)); pon('d_rio', -21.0, tr(T('amb_river'), 0, 6.0, 1.2, 1.8)); pon('d_agua', -22.0, tr(W('../agua/watersound'), 6, 3.0, .5, 1.0)); pon('d_gota', -24.0, tr(W('../agua/watersound'), 14.2, .7, .03, .4))
pon('d_vapor', -23.0, T('Flakpanzer_cooldown')); pon('d_puerta', -22.0, R_('audio/processed/doors/door_wood_close.mp3')); pon('d_escotilla', -20.0, R_('audio/processed/doors/door_steel_close.mp3'))
pon('rafaga_viento', -23.0, tr(T('amb_wind'), 2, 4.0, 1.2, 1.6))
pon('art_lejos1', -20.0, lejos(T('ex_far1'), 4.0, 380, 2.4)); pon('art_lejos2', -20.0, lejos(T('ex_far3'), 4.0, 420, 2.4))
for k in (1, 2, 3): pon('cr_chapa%d' % k, -21.0, F('cr_chapa%d' % k))
for k in (1, 2): pon('cr_madera%d' % k, -22.0, F('cr_madera%d' % k))
pon('campana_barco', -20.0, F('campana_barco')); pon('campana_lejos', -24.0, F('campana_lejos'))

# lo que el juego ya traía y se renovó aparte: queda como variante de la muestra de siempre
pon('lluvia_b', 'lluvia', F('lluvia')); pon('trueno_b', 'trueno', F('trueno')); pon('alarma_b', 'alarma', F('alarma')); pon('voces_b', 'voces', F('voces'))
gr = T('amb_cricket'); paso_ = len(gr) / SR - .26; pon('grillos_b', 'grillos', tr(mez(13.0, *[(tr(gr, 0, len(gr) / SR, .25, .25), k * paso_, 1) for k in range(7)]), .5, 12.0, .05, .05))
# ---- Western Front y lo derivado de él (veil-below): a banco/_wf/, que no se versiona (la licencia no deja repartir los archivos sueltos) ----
def wf(n, ref, x): WF.add(n); pon(n, ref, x)
def p(n, ref, f): wf(n, ref, P_(f))
p('fusil_wf', 'fusil', 'rifle_lebel_near_01'); p('pistola_wf', 'pistola', 'pistol_near_01'); p('mg_wf', 'mg', 'lmg_burst_near_01'); p('mg_aire', 'mg', 'aircraft_mg_near_01')
wf('mg_lejos_wf', 'mg_t', lejos(P_('lmg_burst_near_01'), 2.2, 1100, 1.6)); p('fusiles_b', 'fusiles', 'massed_rifles_medium_01')
p('ex_wf', 'ex1', 'shell_heavy_near_01'); p('exg_wf', 'exg1', 'shell_small_near_01'); p('exl_flak', 'exl1', 'flak_burst_near_01'); wf('exl_obus', 'exl2', lejos(P_('howitzer_near_01'), 3.0, 700, 2.0)); p('exmetal_b', 'exmetal', 'building_collapse_near_01')
p('tanque_tiro_e', 'tanque_tiro', 'anti_tank_rifle_near_01'); p('tanque_tiro_f', 'tanque_tiro', 'field_gun_near_01'); p('naval_d', 'naval', 'howitzer_near_01'); p('naval_e', 'naval', 'field_gun_near_01'); p('mort_d', 'mort', 'trench_mortar_near_01')
p('silbN_c', 'silbN', 'heavy_shell_incoming_01'); p('silbC_c', 'silbC', 'shell_passing_overhead_01'); p('wz_wf', 'wz1', 'cracks_overhead_01'); p('rebote_b', 'rebote', 'ricochet_01'); p('blind_b', 'blind', 'bullet_on_armour_01')
p('imp_tierra4', 'piedra', 'impact_sandbag_01'); p('carga_b', 'carga', 'charge_cheer_crowd_01'); p('avion_b', 'avion', 'aircraft_flyby_01'); p('motor_b', 'motor', 'tank_engine_loop_01'); p('tanque_b', 'tanque', 'tank_tracks_loop_01')
p('escombro1', -20.0, 'debris_falling_01'); p('escombro2', -22.0, 'shrapnel_rain_01'); wf('escombro3', -22.0, V_('piedritas'))
p('d_alambre', -22.0, 'barbed_wire_01'); p('d_telefono', -22.0, 'field_telephone_alert'); p('d_bengala', -22.0, 'flare_launch_01'); p('d_alondra', -24.0, 'skylark_01'); wf('d_cadena', -22.0, V_('cadena')); wf('d_derrumbe', -22.0, lejos(P_('building_collapse_near_01'), 4.0, 900, 2.0))
wf('d_tiroteo', -21.0, lejos(P_('massed_rifles_medium_01'), 4.2, 1000, 2.0)); wf('d_rafaga_smg', -22.0, lejos(P_('smg_burst_near_01'), 2.4, 1100, 1.6)); wf('art_lejos3', -20.0, lejos(P_('echo_trench_field_gun_01'), 3.0, 500, 2.4))
wf('d_puerta2', -22.0, V_('puerta_madera')); wf('d_acero', -20.0, V_('puerta_acero_golpe'))
for k in range(3): wf('madera%d' % (k + 4), 'madera%d' % (k + 1), V_('paso_tabla_%d' % k)); wf('vadeo%d' % (k + 3), 'vadeo%d' % (k % 2 + 1), V_('paso_barro_%d' % k)); wf('blando%d' % (k + 1), 'tierra%d' % (k + 1), V_('paso_blando_%d' % k))
for k in range(4): wf('piedra%d' % (k + 4), 'piedra%d' % (k % 3 + 1), V_('paso_roca_%d' % k)); wf('tierra%d' % (k + 4), 'tierra%d' % (k % 3 + 1), V_('paso_grava_%d' % k))
wf('vaina4', -24.0, V_('casquillo')); wf('subfusil_sten2', 'subfusil', V_('sten_tiro')); wf('cerrojo_smg', 'rec_a', V_('sten_cerrojo'))
wf('a_bufa5', float(sono(carga(A + '/banco/a_bufa1.mp3'))), P_('horse_snort_01')); wf('galope_b', float(sono(carga(A + '/snd/galope.mp3'))), P_('hooves_gallop_01'))
pon('d_armado', -22.0, mez(2.0, (I('Item_BangaloreAssemble_01.wav'), 0, 1), (I('Item_BangaloreAssemble_02.wav'), .4, 1), (I('Item_BangaloreAssemble_03.wav'), .8, 1), (I('Item_DetonatorPlunger_01.wav'), 1.0, .8)))
wf('imp_carne', -20.0, V_('carne')); wf('imp_metal2', 'blind', V_('metal')); wf('escombro4', -22.0, V_('escombro')); wf('trueno_c', 'trueno', V_('trueno')); wf('alarma_c', 'alarma', V_('gong')); wf('silbM_b', 'silbM', V_('silbo'))
for k in range(3): wf('tecla_m%d' % k, 'tecla', V_('mec_%d' % k))
os.makedirs(A + '/banco/_wf', exist_ok=True); LAZOS = {'lluvia_b', 'voces_b', 'grillos_b', 'motor_b', 'tanque_b'}
refs = {}; DB = {}; tabla = []; total = 0
for n, (x, ref) in S.items():
    lz = n in LAZOS
    if isinstance(ref, str):
        if ref not in refs: r = carga(A + '/snd/%s.mp3' % ref); refs[ref] = (float(sono(r, ref + '_b' in LAZOS)), float(pico(r)))
        obj, tope = refs[ref]
    else: obj, tope = ref, -1.0
    o = A + '/banco/%s%s.mp3' % ('_wf/' if n in WF else '', n); k = 0
    while True:   # si el pico, ya sumado lo que pone el juego, supera al de la muestra que acompaña, se satura un poco más (como vienen los disparos del repositorio)
        y = x if not k else np.tanh(x / np.abs(x).max() * k); L, p, db = guarda(y, o, obj, lz, 32 if lz else 64); k = k * 1.5 or 1.5
        if p + db <= max(tope, -1.0) + 1.5 or k > 2.3: break   # nunca más de 2,3: con 40-70 el Mauser quedaba hecho una onda cuadrada; el pico que sobre lo toma el limitador de salida
    if isinstance(ref, str): db = round(min(db, max(tope, -1.0) + 3 - p), 1)   # tampoco se empuja contra el limitador: preferible un poco más bajo que aplastar toda la mezcla
    DB[n] = db; total += os.path.getsize(o); tabla.append((n, ref, round(obj, 1), L, db, round(L + db, 1), p, round(p + db, 1), round(tope, 1)))
open(A + '/src/69d_sonidos_nivel.js', 'w').write("/* dB que el juego suma al decodificar cada sonido de banco/ para igualar a la muestra que acompaña (lo escribe tools/banco_audio.py) */\n'use strict';\nconst SON_DB = {" + ', '.join('%s: %g' % (n, v) for n, v in DB.items() if abs(v) >= .5) + '};\n')
print('nombre | acompaña | objetivo | archivo | +juego | resultado | pico archivo | pico en juego | pico de la compañera')
for t in tabla: print(*t, sep=' | ')
print(len(S), 'sonidos', round(total / 1e6, 2), 'MB; mayor diferencia', max(abs(t[2] - t[5]) for t in tabla), 'dB; pico mayor', max(t[6] for t in tabla))
