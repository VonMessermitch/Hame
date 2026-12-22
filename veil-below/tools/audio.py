#!/usr/bin/env python3
"""Genera veil-below/snd/*.mp3 a partir de las fuentes del repositorio. Uso: python3 veil-below/tools/audio.py
Necesita ffmpeg (con libmp3lame) y numpy. Es determinista: misma fuente, mismo resultado.
Fuentes (y ninguna otra): assets/audio/processed/frente (Turkraft Games, ver LICENCIA_WesternFront.txt),
assets/voz/subfusiles/sten (mod propio del creador del proyecto) y
assets/audio/original/doors (sintetizadas por vGAI/tools/process_audio.py). Detalle en veil-below/docs/SONIDO.md."""
import glob, os, subprocess
import numpy as np

SR = 44100
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.dirname(A); OUT = os.path.join(A, 'snd')
FR = os.path.join(H, 'assets/audio/processed/frente'); DO = os.path.join(H, 'assets/audio/original/doors')
RNG = np.random.default_rng(1889)
P = 0.25  # relleno periódico de los bucles (s); el juego usa loopStart=P, loopEnd=P+L


def leer(ruta):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)


def fr(n): return leer('%s/%s.ogg' % (FR, n))
def sten(n): return leer('%s/assets/voz/subfusiles/sten/%s.wav' % (H, n))
def puerta(n): return leer('%s/%s.wav' % (DO, n))
def seg(x, a, b): return x[int(a * SR):int(b * SR)].copy()


def fundir(x, ent=0.002, sal=0.02):
    x = x.copy(); a = min(len(x), int(ent * SR)); b = min(len(x), int(sal * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x


def tono(x, r):
    """cambia velocidad y altura (r<1 más grave y largo)"""
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)


def filtro(x, lo=0, hi=0):
    """paso banda suave por FFT (circular: conserva la periodicidad de los bucles)"""
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9; g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / f) ** 4)
    if hi: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(F * g, len(x))


def mezclar(*partes):
    """partes: (señal, inicio_s, ganancia)"""
    n = max(int(t * SR) + len(x) for x, t, g in partes); y = np.zeros(n)
    for x, t, g in partes:
        i = int(t * SR); y[i:i + len(x)] += x * g
    return y


def norm(x, pico=-1.5):
    return x * (10 ** (pico / 20) / (np.max(np.abs(x)) + 1e-12))


def rms(x, db):
    y = x * (10 ** (db / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-12)); m = np.max(np.abs(y))
    lim = 10 ** (-2 / 20)
    return np.tanh(y / lim) * lim if m > lim else y


def escribir(n, x, kb):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, '-map_metadata', '-1', '-id3v2_version', '0', '%s/%s.mp3' % (OUT, n)],
                   input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)


def uno(n, x, kb=64, pico=-1.5, ent=0.001, sal=0.03):
    escribir(n, norm(fundir(x, ent, sal), pico), kb)


def bucle(x, L, X=1.0):
    """de una fuente de al menos L+X s saca L s periódicos con fundido cruzado de potencia constante"""
    n, m = int(L * SR), int(X * SR)
    while len(x) < n + m: x = np.concatenate([x, x])
    y = x[:n].copy(); t = np.linspace(0, np.pi / 2, m)
    y[:m] = x[:m] * np.sin(t) + x[n:n + m] * np.cos(t)
    return y


def escribir_bucle(n, y, db, kb):
    y = rms(y, db); p = int(P * SR)
    escribir(n, np.concatenate([y[-p:], y, y[:p]]), kb)


def onda(L, ciclos, fase=0.0, base=0.6, amp=0.4):
    """modulación lenta con ciclos enteros: no rompe el bucle"""
    n = int(L * SR)
    return base + amp * np.sin(2 * np.pi * ciclos * np.arange(n) / n + fase)


def circular(n, trozo, i, g):
    idx = (i + np.arange(len(trozo))) % len(n); np.add.at(n, idx, trozo * g)


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(OUT + '/*.mp3'): os.remove(f)

    # ---- armas ----
    uno('pistola', fr('pistol_near_01'))
    uno('fusil', fr('rifle_lebel_near_01'), sal=0.12)
    # Sten: grabaciones del mod propio del creador (assets/voz/subfusiles/sten)
    st = sten('Sten_01')
    uno('sten_tiro', seg(st, 0, 0.17), kb=64, sal=0.05)
    uno('sten_cola', seg(st, 0.11, 0.785), ent=0.02, sal=0.2, pico=-6)
    llena, vacia = sten('sten_reload_not_empty'), sten('sten_reload')
    uno('sten_saca', seg(llena, 0.47, 0.80), kb=56)          # sale el cargador con balas
    uno('sten_mete', seg(llena, 1.74, 2.30), kb=56)          # entra y traba
    uno('sten_saca_v', seg(vacia, 0.33, 0.68), kb=56)        # recarga en vacio
    uno('sten_mete_v', seg(vacia, 1.69, 2.16), kb=56)
    uno('sten_cerrojo', seg(vacia, 2.38, 3.17), kb=56)
    uno('eco', fr('echo_trench_field_gun_01'), kb=48, ent=0.01, sal=0.1)
    uno('fogonazo', seg(fr('flare_launch_01'), 0, 0.22), kb=48, sal=0.1)

    # ---- impactos, escombros y objetos ----
    bal = fr('bullet_on_armour_01'); saco = fr('impact_sandbag_01'); met = fr('shrapnel_rain_01'); esc = fr('debris_falling_01'); alam = fr('barbed_wire_01')
    uno('metal', bal, sal=0.05)
    uno('carne', saco, sal=0.05)
    uno('rebote', fr('ricochet_01'), kb=48)
    uno('piedritas', met, sal=0.08)
    uno('escombro', esc, sal=0.15)
    uno('derrumbe', fr('building_collapse_near_01'), kb=56, sal=0.4)
    uno('trueno', seg(fr('thunder_close_01'), 0, 4.2), kb=40, sal=1.2)
    uno('alambre', seg(alam, 0, 0.46), kb=48, sal=0.06)
    uno('cadena', seg(fr('tank_tracks_loop_01'), 0.85, 3.25), kb=48, ent=0.05, sal=0.35)
    uno('gong', fr('gas_alarm_gong_01'), kb=56, sal=0.4)
    uno('resoplido', fr('horse_snort_01'), kb=48, ent=0.01, sal=0.15)
    uno('silbo', seg(fr('shell_passing_overhead_01'), 0.2, 1.9), kb=40, ent=0.2, sal=0.4)
    uno('bengala', fr('flare_launch_01'), kb=48, sal=0.3)
    uno('alondra', fr('skylark_01'), kb=48, ent=0.05, sal=0.4, pico=-4)

    # ---- puertas (sintetizadas por el proyecto) ----
    uno('puerta_madera', puerta('door_wood_open'), kb=48)
    uno('puerta_madera_golpe', puerta('door_wood_close'), kb=48)
    uno('puerta_acero', puerta('door_steel_open'), kb=48)
    uno('puerta_acero_golpe', puerta('door_steel_close'), kb=48)

    # ---- pasos (derivados) ----
    cascos = fr('hooves_gallop_01')
    for k, t in enumerate((0.405, 0.610, 0.868, 1.188)):  # golpes de casco sueltos -> bota sobre roca
        h = fundir(seg(cascos, t - 0.006, t + 0.085), 0.002, 0.04)
        g = fundir(seg(met, 0.05 + k * 0.07, 0.15 + k * 0.07), 0.004, 0.06)
        uno('paso_roca_%d' % k, mezclar((norm(filtro(tono(h, 0.82), 60, 3200)), 0, 1), (norm(filtro(g, 1500, 7000)), 0.012, 0.22)), kb=56, pico=-3)
    for k in range(4):  # grava: granos de metralla y escombro sobre un golpe sordo
        a = fundir(seg(met, 0.06 + k * 0.08, 0.20 + k * 0.08), 0.006, 0.07)
        t0 = (0.03, 0.2, 0.4, 0.54)[k]; b = fundir(seg(esc, t0, t0 + 0.11), 0.004, 0.06)
        uno('paso_grava_%d' % k, mezclar((norm(filtro(tono(a, 0.62), 250, 5200)), 0.014, 0.6), (norm(filtro(b, 200, 4000)), 0.0, 0.45), (norm(filtro(tono(saco, 0.7), 40, 500)), 0, 0.8)), kb=56, pico=-3)
    madera = puerta('door_wood_close')
    for k, r in enumerate((1.25, 1.42, 1.1)):
        uno('paso_tabla_%d' % k, mezclar((norm(fundir(tono(madera, r)[:int(0.17 * SR)], 0.001, 0.09)), 0, 1), (norm(filtro(tono(saco, 0.9), 60, 1800)), 0.004, 0.45)), kb=48, pico=-3)
    for k, r in enumerate((0.72, 0.84, 0.95)):  # pie descalzo o blando
        uno('paso_blando_%d' % k, fundir(filtro(tono(saco, r), 45, 1400), 0.004, 0.08), kb=48, pico=-3)
    for k in range(3):  # suelo mojado: chapoteo de ruido filtrado con gotas, sobre golpe blando
        n = int(0.24 * SR); t = np.arange(n) / SR
        ch = filtro(RNG.standard_normal(n), 600, 3800) * np.minimum(1, t / 0.018) * np.exp(-t * (17 + 3 * k))
        for _ in range(4):
            i = int(RNG.uniform(0.03, 0.16) * SR); m = int(0.03 * SR); tt = np.arange(m) / SR; f0 = RNG.uniform(500, 1300)
            ch[i:i + m] += np.sin(2 * np.pi * (f0 * tt + 7000 * tt * tt)) * np.exp(-tt * 140) * 0.35
        uno('paso_barro_%d' % k, mezclar((norm(ch), 0.008, 0.75), (norm(filtro(tono(saco, 0.65), 40, 700)), 0, 0.8)), kb=48, pico=-3)

    # ---- mecánica de armas (chasquidos) y casquillos ----
    seco = puerta('door_steel_open')[:int(0.05 * SR)]
    uno('mec_0', mezclar((norm(fundir(seco, 0.001, 0.03)), 0, 0.7), (norm(filtro(seg(bal, 0, 0.04), 1800, 0)), 0, 0.6)), kb=64, sal=0.012)
    uno('mec_1', filtro(tono(seg(bal, 0.05, 0.13), 1.5), 1500, 9000), kb=64, sal=0.02)
    uno('mec_2', mezclar((norm(filtro(seg(alam, 0.44, 0.52), 900, 8000)), 0, 0.8), (norm(fundir(seco, 0.001, 0.03)), 0.01, 0.5)), kb=64, sal=0.02)
    uno('mec_corre', filtro(seg(alam, 0.09, 0.24), 700, 6500), kb=64, ent=0.02, sal=0.04)  # deslizamiento del cerrojo
    tin = fundir(tono(bal, 2.1)[:int(0.07 * SR)], 0.001, 0.05)
    uno('casquillo', mezclar((tin, 0, 1.0), (tono(tin, 1.12), 0.11, 0.55), (tono(tin, 1.2), 0.175, 0.3)), kb=64, pico=-4)

    # ---- bucles de ambiente ----
    lluvia = fr('rain_loop'); trueno = fr('thunder_close_01')
    L = 12  # galería de mina: aire que corre
    y = bucle(filtro(seg(lluvia, 1, 17), 70, 420), L) * onda(L, 2, 0.4) * onda(L, 3, 2.0, 0.8, 0.2)
    escribir_bucle('amb_galeria', filtro(y, 50, 600), -22, 32)
    L = 12  # abismo: fondo hondo
    g = bucle(filtro(tono(trueno, 0.42), 25, 260), L, 2.0); a = bucle(filtro(seg(lluvia, 18, 32), 180, 700), L)
    escribir_bucle('amb_abismo', norm(g) * onda(L, 1, 0, 0.75, 0.25) + norm(a) * onda(L, 2, 1.7, 0.3, 0.22), -20, 32)
    L = 12  # necrópolis: resonancia metálica hecha con granos de gong muy lentos
    gong = fr('gas_alarm_gong_01'); y = np.zeros(int(L * SR))
    for k in range(14):
        r = (0.25, 0.3, 0.375, 0.5)[k % 4]; a0 = 0.75 + (k * 0.173) % 0.7
        g = tono(seg(gong, a0, a0 + 0.55), r); g = g * np.hanning(len(g))
        circular(y, g, int(k * L / 14 * SR), 0.6 + 0.4 * RNG.random())
    escribir_bucle('amb_orun', filtro(y, 45, 900), -22, 32)
    L = 10  # chimenea: viento que silba arriba
    a = bucle(filtro(seg(lluvia, 8, 22), 280, 900), L); b = bucle(filtro(seg(lluvia, 24, 38), 900, 2000), L)
    escribir_bucle('amb_viento', norm(a) * onda(L, 2, 0, 0.55, 0.45) + norm(b) * onda(L, 3, 2.4, 0.25, 0.25), -21, 40)
    L = 6  # fuego: soplo grave del lanzallamas muy filtrado, más chasquidos
    y = bucle(filtro(fr('flamethrower_loop'), 60, 650), L, 0.5); y = norm(y) * 0.32
    for k in range(38):
        a0 = RNG.uniform(0.04, 0.34); g = fundir(filtro(seg(met, a0, a0 + RNG.uniform(0.006, 0.025)), 1200, 8000), 0.001, 0.006)
        circular(y, norm(g), int(RNG.uniform(0, L) * SR), RNG.random() ** 2.5 * 0.85 + 0.06)
    escribir_bucle('amb_fuego', y, -23, 48)
    L = 6  # agua que escurre
    y = bucle(filtro(seg(lluvia, 30, 38), 1300, 4800), L, 0.6) * onda(L, 7, 0, 0.6, 0.3) * onda(L, 17, 1.1, 0.75, 0.25)
    escribir_bucle('amb_agua', y, -25, 48)

    T = sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.mp3'))
    print('%d archivos, %.1f KB (%.1f KB en base64)' % (len(glob.glob(OUT + '/*.mp3')), T / 1024, T * 4 / 3 / 1024))


if __name__ == '__main__':
    main()
