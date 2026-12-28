#!/usr/bin/env python3
"""Arma la APK de Operación Plata sin Gradle: aapt2, javac, d8, zipalign y apksigner del SDK.
   ANDROID_HOME=/ruta/sdk python3 apk/arma_apk.py CONTENIDO SALIDA.apk
   CONTENIDO: carpeta con index.html, datos.bin, voces.bin, movs/, musica/, sonidos/ y modelos/ (tools/index_chico.py arma los tres primeros).
   VERSION=n fija el número de versión: dos APK del mismo juego (completa y liviana) deben llevar el mismo para poder instalarse una sobre la otra.
   Los modelos entran comprimidos sin pérdida; audio e imágenes, tal cual. ATENCIÓN: si el contenido lleva voz_privada o LAFAN1, esa APK es de uso personal y no va al repositorio ni a una página pública."""
import glob, os, shutil, subprocess, sys, tempfile, time, zipfile
A = os.path.dirname(os.path.abspath(__file__)); SDK = os.environ['ANDROID_HOME']; B = sorted(glob.glob(SDK + '/build-tools/*'))[-1]; J = sorted(glob.glob(SDK + '/platforms/*/android.jar'))[-1]
con, sal = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); W = tempfile.mkdtemp(dir=os.path.dirname(sal)); X = lambda *a: subprocess.run(a, check=True, cwd=W, stdout=subprocess.DEVNULL)
MF = W + '/AndroidManifest.xml'; m_ = open(A + '/AndroidManifest.xml', encoding='utf-8').read()   # PAQUETE y NOMBRE: una app aparte (por ejemplo, una sola campaña) que se instala al lado de la otra sin pisarla
open(MF, 'w', encoding='utf-8').write(m_.replace('android:label="Operación Plata"', 'android:label="%s"' % os.environ.get('NOMBRE', 'Operación Plata')).replace('".MainActivity"', '"ar.hame.operacionplata.MainActivity"'))
try:
    X(B + '/aapt2', 'compile', '--dir', A + '/res', '-o', 'res.zip'); X(B + '/aapt2', 'link', '-o', 'a.apk', '-I', J, '--manifest', MF, *(['--rename-manifest-package', os.environ['PAQUETE']] if os.environ.get('PAQUETE') else []), '--version-code', os.environ.get('VERSION') or str(int(time.time()) // 60), '--version-name', time.strftime('%Y.%m.%d'), 'res.zip')
    X('javac', '-nowarn', '-parameters', '-source', '11', '-target', '11', '-cp', J, '-d', 'c', *glob.glob(A + '/java/**/*.java', recursive=True)); X(B + '/d8', '--release', '--min-api', '26', '--lib', J, '--output', '.', *glob.glob(W + '/c/**/*.class', recursive=True))
    n = 0
    with zipfile.ZipFile(W + '/a.apk', 'a', allowZip64=False) as z:
        z.write(W + '/classes.dex', 'classes.dex', zipfile.ZIP_DEFLATED)
        for d, _, F in os.walk(con, followlinks=True):
            for f in sorted(F): p = os.path.join(d, f); z.write(p, 'assets/' + os.path.relpath(p, con), zipfile.ZIP_DEFLATED if f.endswith(('.glb', '.json', '.html')) else zipfile.ZIP_STORED, compresslevel=5); n += 1
    X(B + '/zipalign', '-f', '4', 'a.apk', 'b.apk'); os.remove(W + '/a.apk')
    # clave de depuración, no es secreta: sirve para que una versión nueva se instale encima de la anterior
    X(B + '/apksigner', 'sign', '--ks', A + '/plata_debug.keystore', '--ks-pass', 'pass:android', '--key-pass', 'pass:android', '--v1-signing-enabled', 'false', '--v2-signing-enabled', 'true', '--v4-signing-enabled', 'false', '--out', sal, 'b.apk'); os.remove(W + '/b.apk'); X(B + '/apksigner', 'verify', sal)
    print(n, 'archivos', round(os.path.getsize(sal) / 1e6), 'MB', sal)
finally: shutil.rmtree(W)
