/**
 * Worker nativo multihilo (ESM Web Worker con Transferable ArrayBuffers)
 * Ejecuta cálculos intensivos de reconstrucción y malla fuera del hilo UI
 * con copia cero (zero-copy) de memoria RAM para hardware heredado y móviles.
 */

export type WorkerTaskType =
  | 'DISTANCE_AND_RELIEF'
  | 'TAUBIN_SMOOTH'
  | 'PROCEDURAL_REFINE';

export interface DistanceReliefInput {
  width: number;
  height: number;
  maskBuffer: ArrayBuffer;
  pixelsBuffer: ArrayBuffer;
  edgeStrengthBuffer?: ArrayBuffer;
  smoothReliefBuffer?: ArrayBuffer;
  aiDepthBuffer?: ArrayBuffer;
  style: string;
  edgeWeight: number;
  depthGamma: number;
}

export interface DistanceReliefOutput {
  distBuffer: ArrayBuffer;
  reliefBuffer: ArrayBuffer;
}

export interface TaubinSmoothInput {
  verticesBuffer: ArrayBuffer;
  facesBuffer: ArrayBuffer;
  iterations: number;
  lambda: number;
  mu: number;
  preserveBoundary?: boolean;
}

export interface TaubinSmoothOutput {
  verticesBuffer: ArrayBuffer;
}

export interface ProceduralRefineInput {
  verticesBuffer: ArrayBuffer;
  facesBuffer: ArrayBuffer;
  iterations: number;
  edgeSharpnessBoost: number;
}

export interface ProceduralRefineOutput {
  verticesBuffer: ArrayBuffer;
}

export function computeDistanceAndReliefTask(
  input: DistanceReliefInput,
): DistanceReliefOutput {
  const {width, height, style, edgeWeight, depthGamma} = input;
  const total = width * height;
  const mask = new Uint8Array(input.maskBuffer);
  const pixels = new Uint8ClampedArray(input.pixelsBuffer);
  const gpuEdge = input.edgeStrengthBuffer
    ? new Float32Array(input.edgeStrengthBuffer)
    : null;
  const gpuSmooth = input.smoothReliefBuffer
    ? new Float32Array(input.smoothReliefBuffer)
    : null;
  const aiDepth = input.aiDepthBuffer ? new Float32Array(input.aiDepthBuffer) : null;

  const dist = new Float32Array(total);
  const INF = 1e6;
  for (let i = 0; i < total; i++) {
    dist[i] = mask[i] === 1 ? INF : 0;
  }

  // Transformada de distancia Chamfer en píxeles reales
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const i = row + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - width] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - width - 1] + 1.414);
      if (x + 1 < width && y > 0) d = Math.min(d, dist[i - width + 1] + 1.414);
      dist[i] = d;
    }
  }

  let maxDist = 1;
  for (let y = height - 1; y >= 0; y--) {
    const row = y * width;
    for (let x = width - 1; x >= 0; x--) {
      const i = row + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x + 1 < width) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < height) d = Math.min(d, dist[i + width] + 1);
      if (x + 1 < width && y + 1 < height) d = Math.min(d, dist[i + width + 1] + 1.414);
      if (x > 0 && y + 1 < height) d = Math.min(d, dist[i + width - 1] + 1.414);
      dist[i] = d;
      if (d > maxDist) maxDist = d;
    }
  }

  // Grosor local O(W*H) por longitud de tramos horizontales y verticales (evita extremidades planas)
  const localRadius = new Float32Array(total);
  const runBuf = new Int32Array(Math.max(width, height));

  for (let y = 0; y < height; y++) {
    const row = y * width;
    let x = 0;
    while (x < width) {
      if (mask[row + x] === 0) {
        x++;
        continue;
      }
      const start = x;
      while (x < width && mask[row + x] === 1) x++;
      const halfLen = Math.max(1.5, (x - start) * 0.5);
      for (let k = start; k < x; k++) {
        localRadius[row + k] = halfLen;
      }
    }
  }

  for (let x = 0; x < width; x++) {
    let y = 0;
    while (y < height) {
      if (mask[y * width + x] === 0) {
        y++;
        continue;
      }
      const start = y;
      while (y < height && mask[y * width + x] === 1) {
        runBuf[y] = y;
        y++;
      }
      const halfV = Math.max(1.5, (y - start) * 0.5);
      for (let k = start; k < y; k++) {
        const idx = k * width + x;
        // Combinar radio horizontal y vertical suavemente
        localRadius[idx] = Math.min(localRadius[idx], halfV * 1.25);
      }
    }
  }

  // Luminancia suave (solo para micro-oclusión muy sutil en estilo duro, nunca cráteres por color)
  const lumaArr = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lumaArr[i] = gpuSmooth
      ? gpuSmooth[i]
      : (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
  }

  // Normalizar dist[] preservando dPx local para perfil tubular
  const distNorm = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    distNorm[i] = dist[i] / maxDist;
  }

  const rawRelief = new Float32Array(total);
  const clampedGamma = Math.max(0.3, Math.min(1.4, depthGamma));

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const i = row + x;
      const dPx = dist[i];
      const d = distNorm[i];
      if (mask[i] === 0 || dPx <= 0) {
        rawRelief[i] = 0;
        continue;
      }

      // Perfil cilíndrico/elíptico limpio proporcional al grosor local de cada parte
      const rLocal = Math.max(2.5, localRadius[i]);
      const dLocal = Math.min(1.0, dPx / rLocal);
      const localTube = Math.sqrt(Math.max(0, 2 * dLocal - dLocal * dLocal));
      const globalTube = Math.sqrt(Math.max(0, 2 * d - d * d));
      const thicknessScale = Math.pow(Math.min(1.0, rLocal / Math.max(4.0, maxDist)), 0.44);
      const anatomicalTube = localTube * thicknessScale * 0.72 + globalTube * 0.28;

      // Mantener borde con grosor mínimo redondeado (evita pellizcos de almeja en z=0)
      const rimFloor = 0.16 * thicknessScale + 0.08;
      const edge = gpuEdge ? gpuEdge[i] : 0;
      const lumaHint = (lumaArr[i] - 0.5) * 0.03;

      let baseShape = 0;
      if (style === 'cod1_hard') {
        const bevelCurve = Math.min(1.0, Math.pow(anatomicalTube, 0.76));
        baseShape = Math.max(rimFloor, bevelCurve * 0.94 + edge * Math.min(0.06, edgeWeight * 0.25));
      } else if (style === 'dao_organic') {
        const exp = Math.max(0.55, 0.85 + (clampedGamma - 0.58) * 0.22);
        baseShape = Math.max(rimFloor, Math.pow(anatomicalTube, exp) * 0.92 + lumaHint);
      } else if (style === 'trellis_ovoxel') {
        const continuous = Math.max(rimFloor, anatomicalTube * 0.92 + edge * 0.03);
        const voxelTier = Math.round(continuous * 16) / 16;
        baseShape = continuous * 0.86 + voxelTier * 0.14;
      } else {
        // coh1_prop (equilibrado AAA clásico sin ruido de textura en la geometría)
        const exp = Math.max(0.55, 0.88 + (clampedGamma - 0.58) * 0.25);
        baseShape = Math.max(rimFloor, Math.pow(anatomicalTube, exp) * 0.94 + lumaHint);
      }

      if (aiDepth) {
        const aiVal = Math.max(0, Math.min(1, aiDepth[i]));
        baseShape = baseShape * 0.42 + (aiVal * 0.68 + anatomicalTube * 0.32) * 0.58;
      }

      rawRelief[i] = Math.max(0.08, Math.min(1.18, baseShape));
    }
  }

  // Suavizado Gaussiano enmascarado (3 pasadas): elimina picos entre tronco, brazos y casco sin sangrar fondo
  let relief = rawRelief;
  let scratch = new Float32Array(total);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const i = row + x;
        if (mask[i] === 0) {
          scratch[i] = 0;
          continue;
        }
        let sum = relief[i] * 4;
        let wSum = 4;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= height) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const xx = x + dx;
            if (xx < 0 || xx >= width) continue;
            const ni = yy * width + xx;
            if (mask[ni] === 1) {
              const kw = dx === 0 || dy === 0 ? 2 : 1;
              sum += relief[ni] * kw;
              wSum += kw;
            }
          }
        }
        scratch[i] = sum / wSum;
      }
    }
    const tmp = relief;
    relief = scratch;
    scratch = tmp;
  }

  return {
    distBuffer: distNorm.buffer,
    reliefBuffer: relief.buffer,
  };
}

export function computeTaubinSmoothTask(input: TaubinSmoothInput): TaubinSmoothOutput {
  const verts = new Float32Array(input.verticesBuffer);
  const faces = new Uint32Array(input.facesBuffer);
  const vCount = Math.floor(verts.length / 3);
  const fCount = Math.floor(faces.length / 3);

  if (vCount === 0 || fCount === 0 || input.iterations <= 0) {
    return {verticesBuffer: verts.buffer};
  }

  // Construir adyacencia y detectar vértices de borde usando aristas dirigidas
  const adj: number[][] = Array.from({length: vCount}, () => []);
  const edgeCounts = new Map<string, number>();

  const addNeighbor = (a: number, b: number) => {
    if (!adj[a].includes(b)) adj[a].push(b);
  };

  for (let i = 0; i < fCount; i++) {
    const a = faces[i * 3];
    const b = faces[i * 3 + 1];
    const c = faces[i * 3 + 2];
    if (a >= vCount || b >= vCount || c >= vCount) continue;

    addNeighbor(a, b);
    addNeighbor(a, c);
    addNeighbor(b, a);
    addNeighbor(b, c);
    addNeighbor(c, a);
    addNeighbor(c, b);

    const edges: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of edges) {
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      edgeCounts.set(k, (edgeCounts.get(k) ?? 0) + 1);
    }
  }

  const isBoundary = new Uint8Array(vCount);
  if (input.preserveBoundary !== false) {
    edgeCounts.forEach((cnt, key) => {
      if (cnt === 1) {
        const sep = key.indexOf('_');
        const u = Number(key.slice(0, sep));
        const v = Number(key.slice(sep + 1));
        isBoundary[u] = 1;
        isBoundary[v] = 1;
      }
    });
  }

  let curr = new Float32Array(verts);
  let next = new Float32Array(verts.length);

  const applyPass = (factor: number) => {
    for (let i = 0; i < vCount; i++) {
      const nbs = adj[i];
      const base = i * 3;
      if (nbs.length === 0) {
        next[base] = curr[base];
        next[base + 1] = curr[base + 1];
        next[base + 2] = curr[base + 2];
        continue;
      }
      let ax = 0;
      let ay = 0;
      let az = 0;
      for (let k = 0; k < nbs.length; k++) {
        const nbBase = nbs[k] * 3;
        ax += curr[nbBase];
        ay += curr[nbBase + 1];
        az += curr[nbBase + 2];
      }
      const inv = 1 / nbs.length;
      ax *= inv;
      ay *= inv;
      az *= inv;

      const localFactor = isBoundary[i] ? factor * 0.25 : factor;
      next[base] = curr[base] + (ax - curr[base]) * localFactor;
      next[base + 1] = curr[base + 1] + (ay - curr[base + 1]) * localFactor;
      next[base + 2] = curr[base + 2] + (az - curr[base + 2]) * localFactor;
    }
    const tmp = curr;
    curr = next;
    next = tmp;
  };

  for (let it = 0; it < input.iterations; it++) {
    applyPass(input.lambda);
    applyPass(input.mu);
  }

  return {verticesBuffer: curr.buffer};
}

export function computeProceduralRefineTask(
  input: ProceduralRefineInput,
): ProceduralRefineOutput {
  const smoothed = computeTaubinSmoothTask({
    verticesBuffer: input.verticesBuffer,
    facesBuffer: input.facesBuffer,
    iterations: Math.max(1, input.iterations),
    lambda: 0.42,
    mu: -0.44,
    preserveBoundary: true,
  });

  const verts = new Float32Array(smoothed.verticesBuffer);
  const faces = new Uint32Array(input.facesBuffer);
  const vCount = Math.floor(verts.length / 3);
  const fCount = Math.floor(faces.length / 3);

  if (input.edgeSharpnessBoost > 0.01 && vCount > 0 && fCount > 0) {
    // Calcular normales por vértice y aplicar micro-acentuación de relieve
    const normals = new Float32Array(vCount * 3);
    for (let i = 0; i < fCount; i++) {
      const ia = faces[i * 3] * 3;
      const ib = faces[i * 3 + 1] * 3;
      const ic = faces[i * 3 + 2] * 3;

      const abx = verts[ib] - verts[ia];
      const aby = verts[ib + 1] - verts[ia + 1];
      const abz = verts[ib + 2] - verts[ia + 2];

      const acx = verts[ic] - verts[ia];
      const acy = verts[ic + 1] - verts[ia + 1];
      const acz = verts[ic + 2] - verts[ia + 2];

      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;

      normals[ia] += nx;
      normals[ia + 1] += ny;
      normals[ia + 2] += nz;
      normals[ib] += nx;
      normals[ib + 1] += ny;
      normals[ib + 2] += nz;
      normals[ic] += nx;
      normals[ic + 1] += ny;
      normals[ic + 2] += nz;
    }

    const boost = Math.min(0.018, input.edgeSharpnessBoost * 0.012);
    for (let i = 0; i < vCount; i++) {
      const b = i * 3;
      const len = Math.hypot(normals[b], normals[b + 1], normals[b + 2]);
      if (len > 1e-6) {
        verts[b] += (normals[b] / len) * boost;
        verts[b + 1] += (normals[b + 1] / len) * boost;
        verts[b + 2] += (normals[b + 2] / len) * boost;
      }
    }
  }

  return {verticesBuffer: verts.buffer};
}

// Listener de Worker cuando se ejecuta en hilo dedicado
if (
  typeof window === 'undefined' &&
  typeof self !== 'undefined' &&
  typeof (self as {postMessage?: unknown}).postMessage === 'function'
) {
  self.onmessage = (event: MessageEvent) => {
    const {id, type, payload} = event.data as {
      id: number;
      type: WorkerTaskType;
      payload: unknown;
    };

    try {
      if (type === 'DISTANCE_AND_RELIEF') {
        const result = computeDistanceAndReliefTask(payload as DistanceReliefInput);
        (self as unknown as Worker).postMessage(
          {id, ok: true, result},
          [result.distBuffer, result.reliefBuffer],
        );
      } else if (type === 'TAUBIN_SMOOTH') {
        const result = computeTaubinSmoothTask(payload as TaubinSmoothInput);
        (self as unknown as Worker).postMessage(
          {id, ok: true, result},
          [result.verticesBuffer],
        );
      } else if (type === 'PROCEDURAL_REFINE') {
        const result = computeProceduralRefineTask(payload as ProceduralRefineInput);
        (self as unknown as Worker).postMessage(
          {id, ok: true, result},
          [result.verticesBuffer],
        );
      } else {
        (self as unknown as Worker).postMessage({
          id,
          ok: false,
          error: `Tarea desconocida: ${String(type)}`,
        });
      }
    } catch (err) {
      (self as unknown as Worker).postMessage({
        id,
        ok: false,
        error: err instanceof Error ? err.message : 'Error interno en hilo Worker.',
      });
    }
  };
}
