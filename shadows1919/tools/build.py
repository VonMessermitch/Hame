#!/usr/bin/env python3
"""Arma Aethrion_Shadows_of_1919.html (un solo archivo, sin red) desde los kits del repo + shadows1919/src."""
import pathlib, base64, json, subprocess
R = pathlib.Path(__file__).resolve().parents[2]; S = R / 'shadows1919'
LIB = ['vendor/three.r128.min.js', 'vendor/GLTFLoader.r128.js', 'shadows1919/src/embebidos.js', 'shadows1919/vendor/yuka.min.js', 'recursos/uniformes/uniformes_aethrion.js', 'recursos/armas/armas_3p.js', 'recursos/cascos/cascos_gw.js',
       'recursos/personajes/soldados_fpsc.js', 'recursos/personajes/soldado_proc.js', 'recursos/personajes/anim_soldado.js', 'recursos/fortificaciones/fort_kit.js', 'recursos/flora/flora_aethrion.js', 'recursos/posters/posters_data.js']
W = 'assets/models/weapons/3p/'; A = 'assets/audio/processed/'
DATOS = [W + f + '_3p.glb' for f in ('veyrn_v98', 'veyrn_vmg19', 'eisenmark_c10_22', 'sable_caballeria', 't_gewehr')] + ['assets/models/helmets/great_war_helmets.glb'] \
    + ['shadows1919/modelos/' + f + '.glb' for f in ('fusil_m95', 'fusil_berthier', 'pistola_m12', 'granada', 'via')] + [A + 'doors/door_steel_open.ogg'] \
    + [A + 'frente/' + f + '.ogg' for f in ('rifle_lebel_near_01', 'pistol_near_01', 'ricochet_01', 'cracks_overhead_01', 'impact_sandbag_01', 'bullet_on_armour_01', 'shell_heavy_near_01', 'shell_small_near_01',
                                            'building_collapse_near_01', 'debris_falling_01', 'gas_alarm_gong_01', 'field_telephone_alert', 'barbed_wire_01', 'flare_launch_01')]
# 16 s del ambiente de trinchera, en mono; se recorta acá para no guardar otra copia suelta de la muestra
campamento = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(R / A / 'frente/trench_life_loop.ogg'), '-t', '16', '-af', 'afade=in:d=1,afade=out:st=15:d=1', '-ac', '1', '-c:a', 'libvorbis', '-q:a', '1', '-f', 'ogg', '-'], check=True, capture_output=True).stdout
esc = lambda t: t.replace('</script', '<\\/script')
g = '<script>window.S19_DATOS=' + json.dumps({**{p: base64.b64encode((R / p).read_bytes()).decode() for p in DATOS}, 'campamento.ogg': base64.b64encode(campamento).decode()}) + '</script>\n'
g += ''.join(f'<script>/* {p} */\n{esc((R / p).read_text("utf8"))}\n</script>\n' for p in LIB)
g += '<script>(async function(){"use strict";\n' + esc('\n'.join((S / 'src' / f).read_text('utf8') for f in ('mundo.js', 'assets.js', 'ia.js', 'juego.js'))) + '\n})();</script>\n'
out = R / 'Aethrion_Shadows_of_1919.html'; out.write_text((S / 'src/pagina.html').read_text('utf8').replace('<!--GUIONES-->', g), 'utf8'); print(out, out.stat().st_size // 1024, 'KB')
