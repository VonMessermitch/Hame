#!/usr/bin/env python3
"""Parte una APK grande en volúmenes NOMBRE.zip.001, .002… que ZArchiver (Android) y 7-Zip abren desde el .001. Al final los vuelve a leer unidos y compara.
   python3 apk/parte.py ENTRADA.apk CARPETA [MiB por parte]"""
import hashlib, io, os, sys, zipfile
e, d = sys.argv[1], sys.argv[2]; T = int(sys.argv[3] if len(sys.argv) > 3 else 480) << 20; os.makedirs(d, exist_ok=True); n = os.path.join(d, os.path.basename(e)[:-4] + '.zip.')
class Partes(io.RawIOBase):   # escritura corrida, sin volver atrás
    def __init__(s): s.k = 0; s.q = 0; s.f = None
    def writable(s): return True
    def write(s, b):
        b = memoryview(b).cast('B'); t = len(b)
        while len(b):
            if not s.q: s.f and s.f.close(); s.k += 1; s.f = open(n + '%03d' % s.k, 'wb'); s.q = T
            m = min(s.q, len(b)); s.f.write(b[:m]); s.q -= m; b = b[m:]
        return t
class Unidas(io.RawIOBase):
    def __init__(s, L): s.L = [open(p, 'rb') for p in L]; s.z = [os.path.getsize(p) for p in L]; s.p = 0
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = o + (0, s.p, sum(s.z))[w]; return s.p
    def readinto(s, b):
        a = 0
        for f, z in zip(s.L, s.z):
            if s.p < a + z: f.seek(s.p - a); r = f.read(min(len(b), a + z - s.p)); b[:len(r)] = r; s.p += len(r); return len(r)
            a += z
        return 0
def sha(f):
    h = hashlib.sha256()
    while c := f.read(1 << 22): h.update(c)
    return h.hexdigest()
P = Partes()
with zipfile.ZipFile(P, 'w', zipfile.ZIP_STORED) as z: z.write(e, os.path.basename(e))
P.f.close(); L = [n + '%03d' % (i + 1) for i in range(P.k)]
with zipfile.ZipFile(io.BufferedReader(Unidas(L), 1 << 20)) as z, z.open(os.path.basename(e)) as f, open(e, 'rb') as g: assert sha(f) == sha(g), 'no coincide'
print('unidas dan la misma APK:', *[(os.path.basename(p), os.path.getsize(p) >> 20) for p in L])
