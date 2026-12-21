/* Simplifica una malla con meshoptimizer (lo usa tools/armas/convertir_t11.py).
   Entrada por stdin: JSON {pos:[x,y,z,...], idx:[...], ratio, error}. Salida por stdout: JSON con los índices nuevos.
   Necesita el paquete meshoptimizer (o la ruta de su index.js en MESHOPT). */
let s = ''; process.stdin.on('data', d => s += d); process.stdin.on('end', async () => {
  const {MeshoptSimplifier} = await import(process.env.MESHOPT || 'meshoptimizer'); await MeshoptSimplifier.ready; const q = JSON.parse(s);
  const pos = new Float32Array(q.pos), idx = new Uint32Array(q.idx);
  const target = Math.max(3, Math.floor(idx.length * q.ratio / 3) * 3);
  const [out] = MeshoptSimplifier.simplify(idx, pos, 3, target, q.error || .01, ['LockBorder']);
  process.stdout.write(JSON.stringify(Array.from(out)));
});
