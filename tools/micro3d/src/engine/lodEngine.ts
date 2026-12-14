import JSZip from 'jszip';
import type {
  BoneWeight,
  EditableMesh,
  HardwareProfile,
  LodDisplayMode,
  LodLevelKey,
  MeshLodData,
  TriFace,
  Vec2,
  Vec3,
  XAnimClip,
} from '../types/studio';
import {exportToXModelExportV5} from './codFormats';
import {computeBounds} from './meshEngine';
import {exportToGLB} from './meshExporters';

interface ClusterStats {
  sumPos: Vec3;
  sumRest: Vec3;
  sumUv: Vec2;
  weightPosSum: number;
  count: number;
  boneAccum: Map<number, number>;
}

function buildLodClusterMesh(
  mesh: EditableMesh,
  divisions: number,
  isBoundary: Uint8Array,
): {
  vertices: Vec3[];
  uvs: Vec2[];
  faces: TriFace[];
  restVertices?: Vec3[];
  skinWeights?: BoneWeight[][];
} {
  const bounds = computeBounds(mesh);
  const maxDim = Math.max(bounds.size[0], bounds.size[1], bounds.size[2], 1e-4);
  const cellSize = maxDim / Math.max(3, divisions);
  const hasSkin = Boolean(mesh.bones && mesh.bones.length > 0 && mesh.skinWeights && mesh.skinWeights.length === mesh.vertices.length);
  const srcRest = mesh.restVertices && mesh.restVertices.length === mesh.vertices.length ? mesh.restVertices : mesh.vertices;

  const cellMap = new Map<string, number>();
  const clusters: ClusterStats[] = [];
  const remap = new Int32Array(mesh.vertices.length);

  for (let i = 0; i < mesh.vertices.length; i++) {
    const [x, y, z] = mesh.vertices[i];
    const [rx, ry, rz] = srcRest[i];
    const [u, v] = mesh.uvs[i] ?? [0, 0];

    const gx = Math.floor((x - bounds.min[0]) / cellSize);
    const gy = Math.floor((y - bounds.min[1]) / cellSize);
    const gz = Math.floor((z - bounds.min[2]) / cellSize);
    // Preservar costuras entre cuadrantes UV (ej. atlas de 4 caras)
    const uvBx = Math.max(0, Math.min(3, Math.floor(u * 4)));
    const uvBy = Math.max(0, Math.min(3, Math.floor(v * 4)));
    const key = `${gx}:${gy}:${gz}:${uvBx}:${uvBy}`;

    const w = isBoundary[i] ? 2.25 : 1.0;
    let cIdx = cellMap.get(key);
    if (cIdx === undefined) {
      cIdx = clusters.length;
      cellMap.set(key, cIdx);
      const boneAccum = new Map<number, number>();
      if (hasSkin && mesh.skinWeights![i]) {
        for (const bw of mesh.skinWeights![i]) {
          boneAccum.set(bw.boneIndex, (boneAccum.get(bw.boneIndex) ?? 0) + bw.weight);
        }
      }
      clusters.push({
        sumPos: [x * w, y * w, z * w],
        sumRest: [rx * w, ry * w, rz * w],
        sumUv: [u, v],
        weightPosSum: w,
        count: 1,
        boneAccum,
      });
    } else {
      const cl = clusters[cIdx];
      cl.sumPos[0] += x * w;
      cl.sumPos[1] += y * w;
      cl.sumPos[2] += z * w;
      cl.sumRest[0] += rx * w;
      cl.sumRest[1] += ry * w;
      cl.sumRest[2] += rz * w;
      cl.sumUv[0] += u;
      cl.sumUv[1] += v;
      cl.weightPosSum += w;
      cl.count += 1;
      if (hasSkin && mesh.skinWeights![i]) {
        for (const bw of mesh.skinWeights![i]) {
          cl.boneAccum.set(bw.boneIndex, (cl.boneAccum.get(bw.boneIndex) ?? 0) + bw.weight);
        }
      }
    }
    remap[i] = cIdx;
  }

  const rawVerts: Vec3[] = clusters.map((c) => [
    c.sumPos[0] / c.weightPosSum,
    c.sumPos[1] / c.weightPosSum,
    c.sumPos[2] / c.weightPosSum,
  ]);
  const rawRest: Vec3[] | undefined = hasSkin
    ? clusters.map((c) => [
        c.sumRest[0] / c.weightPosSum,
        c.sumRest[1] / c.weightPosSum,
        c.sumRest[2] / c.weightPosSum,
      ])
    : undefined;
  const rawUvs: Vec2[] = clusters.map((c) => [
    c.sumUv[0] / c.count,
    c.sumUv[1] / c.count,
  ]);
  const rawWeights: BoneWeight[][] | undefined = hasSkin
    ? clusters.map((c) => {
        const sorted = Array.from(c.boneAccum.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4);
        const total = sorted.reduce((acc, item) => acc + item[1], 0);
        if (total <= 1e-6) return [{boneIndex: 0, weight: 1}];
        return sorted.map(([boneIndex, val]) => ({
          boneIndex,
          weight: val / total,
        }));
      })
    : undefined;

  // Compactar caras eliminando triángulos degenerados y duplicados (orientación coherente)
  const seenFaces = new Set<string>();
  const rawFaces: TriFace[] = [];
  for (const [a, b, c] of mesh.faces) {
    const ra = remap[a];
    const rb = remap[b];
    const rc = remap[c];
    if (ra === rb || rb === rc || ra === rc) continue;
    const min = Math.min(ra, rb, rc);
    const max = Math.max(ra, rb, rc);
    const mid = ra + rb + rc - min - max;
    const key = `${min}-${mid}-${max}`;
    if (!seenFaces.has(key)) {
      seenFaces.add(key);
      rawFaces.push([ra, rb, rc]);
    }
  }

  // Reindexar solo vértices referenciados para ahorrar memoria VRAM/RAM en OpenGL 1.1
  const usedMap = new Int32Array(rawVerts.length).fill(-1);
  const vertices: Vec3[] = [];
  const uvs: Vec2[] = [];
  const restVertices: Vec3[] | undefined = rawRest ? [] : undefined;
  const skinWeights: BoneWeight[][] | undefined = rawWeights ? [] : undefined;
  const faces: TriFace[] = [];

  const getCompactIdx = (oldIdx: number): number => {
    let idx = usedMap[oldIdx];
    if (idx >= 0) return idx;
    idx = vertices.length;
    usedMap[oldIdx] = idx;
    vertices.push(rawVerts[oldIdx]);
    uvs.push(rawUvs[oldIdx]);
    if (restVertices && rawRest) restVertices.push(rawRest[oldIdx]);
    if (skinWeights && rawWeights) skinWeights.push(rawWeights[oldIdx]);
    return idx;
  };

  for (const [a, b, c] of rawFaces) {
    faces.push([getCompactIdx(a), getCompactIdx(b), getCompactIdx(c)]);
  }

  return {vertices, uvs, faces, restVertices, skinWeights};
}

function detectBoundaryVertices(mesh: EditableMesh): Uint8Array {
  const edgeCount = new Map<string, number>();
  for (const [a, b, c] of mesh.faces) {
    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of pairs) {
      const k = u < v ? `${u}:${v}` : `${v}:${u}`;
      edgeCount.set(k, (edgeCount.get(k) ?? 0) + 1);
    }
  }
  const isBoundary = new Uint8Array(mesh.vertices.length);
  edgeCount.forEach((cnt, key) => {
    if (cnt === 1) {
      const sep = key.indexOf(':');
      const u = Number(key.slice(0, sep));
      const v = Number(key.slice(sep + 1));
      if (u < isBoundary.length) isBoundary[u] = 1;
      if (v < isBoundary.length) isBoundary[v] = 1;
    }
  });
  return isBoundary;
}

function buildTargetedLod(
  mesh: EditableMesh,
  level: 'LOD1' | 'LOD2',
  targetFaces: number,
  distanceThreshold: number,
  isBoundary: Uint8Array,
): MeshLodData {
  const origFaces = mesh.faces.length;
  if (origFaces <= 24 || targetFaces >= origFaces) {
    return {
      level,
      vertices: mesh.vertices.map((v) => [...v] as Vec3),
      uvs: mesh.uvs.map((u) => [...u] as Vec2),
      faces: mesh.faces.map((f) => [...f] as TriFace),
      restVertices: mesh.restVertices?.map((v) => [...v] as Vec3),
      skinWeights: mesh.skinWeights?.map((list) => list.map((w) => ({...w}))),
      triangleCount: origFaces,
      vertexCount: mesh.vertices.length,
      reductionPct: 0,
      distanceThreshold,
    };
  }

  // Búsqueda binaria rápida (5 pasos) sobre divisiones espaciales para alcanzar el presupuesto objetivo
  let low = 4;
  let high = Math.max(8, Math.round(Math.cbrt(mesh.vertices.length) * 3.2));
  let bestResult = buildLodClusterMesh(mesh, Math.round((low + high) * 0.5), isBoundary);
  let bestDiff = Math.abs(bestResult.faces.length - targetFaces);

  for (let step = 0; step < 6 && low <= high; step++) {
    const mid = Math.round((low + high) * 0.5);
    const candidate = buildLodClusterMesh(mesh, mid, isBoundary);
    if (candidate.faces.length >= 8) {
      const diff = Math.abs(candidate.faces.length - targetFaces);
      if (diff < bestDiff || bestResult.faces.length < 8) {
        bestResult = candidate;
        bestDiff = diff;
      }
    }
    if (candidate.faces.length > targetFaces) {
      high = mid - 1;
    } else if (candidate.faces.length < targetFaces) {
      low = mid + 1;
    } else {
      break;
    }
  }

  if (bestResult.faces.length === 0) {
    return {
      level,
      vertices: mesh.vertices.map((v) => [...v] as Vec3),
      uvs: mesh.uvs.map((u) => [...u] as Vec2),
      faces: mesh.faces.map((f) => [...f] as TriFace),
      restVertices: mesh.restVertices?.map((v) => [...v] as Vec3),
      skinWeights: mesh.skinWeights?.map((list) => list.map((w) => ({...w}))),
      triangleCount: origFaces,
      vertexCount: mesh.vertices.length,
      reductionPct: 0,
      distanceThreshold,
    };
  }

  const reductionPct = Math.max(
    0,
    Math.min(99, Math.round((1 - bestResult.faces.length / Math.max(1, origFaces)) * 100)),
  );

  return {
    level,
    vertices: bestResult.vertices,
    uvs: bestResult.uvs,
    faces: bestResult.faces,
    restVertices: bestResult.restVertices,
    skinWeights: bestResult.skinWeights,
    triangleCount: bestResult.faces.length,
    vertexCount: bestResult.vertices.length,
    reductionPct,
    distanceThreshold,
  };
}

/**
 * Genera automáticamente LOD0 (100%), LOD1 (~45% / <=3,200 tri) y LOD2 (~18% / <=950 tri)
 * preservando costuras UV, silueta y pesos esqueléticos para OpenGL 1.1 antiguo.
 */
export function generateMeshLods(mesh: EditableMesh): EditableMesh {
  const origFaces = mesh.faces.length;
  if (origFaces < 16) {
    return mesh;
  }

  const isBoundary = detectBoundaryVertices(mesh);
  const targetLod1 = Math.max(16, Math.min(3200, Math.round(origFaces * 0.45)));
  const targetLod2 = Math.max(12, Math.min(950, Math.round(origFaces * 0.18)));

  const lod1 = buildTargetedLod(mesh, 'LOD1', targetLod1, 3.2, isBoundary);
  const lod2 = buildTargetedLod(mesh, 'LOD2', Math.min(targetLod2, Math.max(12, Math.round(lod1.triangleCount * 0.55))), 5.6, isBoundary);

  return {
    ...mesh,
    lods: {
      LOD1: lod1,
      LOD2: lod2,
    },
  };
}

export function resolveMeshForLod(mesh: EditableMesh, level: LodLevelKey): EditableMesh {
  if (level === 'LOD0' || !mesh.lods) return mesh;
  const data = level === 'LOD1' ? mesh.lods.LOD1 : mesh.lods.LOD2;
  if (!data || data.faces.length === 0) return mesh;

  return {
    ...mesh,
    vertices: data.vertices,
    uvs: data.uvs,
    faces: data.faces,
    restVertices: data.restVertices ?? data.vertices,
    skinWeights: data.skinWeights ?? mesh.skinWeights,
  };
}

export function pickAutoLodForOpenGL11(
  mesh: EditableMesh,
  cameraDistance: number,
  profile: HardwareProfile,
  displayMode: LodDisplayMode,
): LodLevelKey {
  if (displayMode !== 'AUTO') {
    if (displayMode === 'LOD1' && !mesh.lods?.LOD1) return 'LOD0';
    if (displayMode === 'LOD2' && !mesh.lods?.LOD2) {
      return mesh.lods?.LOD1 ? 'LOD1' : 'LOD0';
    }
    return displayMode;
  }

  if (!mesh.lods?.LOD1 && !mesh.lods?.LOD2) return 'LOD0';

  const triCount = mesh.faces.length;
  if (profile === 'ULTRALIGERO') {
    if (mesh.lods.LOD2 && (cameraDistance >= 3.2 || triCount > 5200)) return 'LOD2';
    if (mesh.lods.LOD1 && (cameraDistance >= 1.7 || triCount > 2200)) return 'LOD1';
    return 'LOD0';
  }

  if (profile === 'EQUILIBRADO') {
    if (mesh.lods.LOD2 && cameraDistance >= 5.6) return 'LOD2';
    if (mesh.lods.LOD1 && cameraDistance >= 3.3) return 'LOD1';
    return 'LOD0';
  }

  // DETALLADO
  if (mesh.lods.LOD2 && cameraDistance >= 7.5) return 'LOD2';
  if (mesh.lods.LOD1 && cameraDistance >= 4.8) return 'LOD1';
  return 'LOD0';
}

export function getLodSummary(mesh: EditableMesh): {
  lod0: {tris: number; verts: number};
  lod1: {tris: number; verts: number; reductionPct: number} | null;
  lod2: {tris: number; verts: number; reductionPct: number} | null;
} {
  return {
    lod0: {tris: mesh.faces.length, verts: mesh.vertices.length},
    lod1: mesh.lods?.LOD1
      ? {
          tris: mesh.lods.LOD1.triangleCount,
          verts: mesh.lods.LOD1.vertexCount,
          reductionPct: mesh.lods.LOD1.reductionPct,
        }
      : null,
    lod2: mesh.lods?.LOD2
      ? {
          tris: mesh.lods.LOD2.triangleCount,
          verts: mesh.lods.LOD2.vertexCount,
          reductionPct: mesh.lods.LOD2.reductionPct,
        }
      : null,
  };
}

/**
 * Empaqueta LOD0, LOD1 y LOD2 en un ZIP listo para motores OpenGL 1.1 / CoD1
 * con .xmodel_export v5 y .glb por cada nivel de detalle.
 */
export async function exportLodPackZip(
  meshes: EditableMesh[],
  projectName: string,
  animations: XAnimClip[] = [],
): Promise<Uint8Array> {
  const safeName = projectName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'micro3d_modelo';
  const ensured = meshes.map((m) => (m.lods?.LOD1 && m.lods?.LOD2 ? m : generateMeshLods(m)));

  const zip = new JSZip();
  const levels: LodLevelKey[] = ['LOD0', 'LOD1', 'LOD2'];

  const summaryLines = [
    `MICRO3D STUDIO — Paquete LOD0 / LOD1 / LOD2 (Optimizado OpenGL 1.1 / Intel Atom N2600)`,
    `Proyecto: ${projectName}`,
    ``,
    `Distancias recomendadas para motor OpenGL 1.1:`,
    `  - LOD0 (100% detalle): 0.0 m a 3.2 m`,
    `  - LOD1 (~45% detalle): 3.2 m a 5.6 m`,
    `  - LOD2 (~18% detalle): > 5.6 m (máximo rendimiento CPU/GMA 3600)`,
    ``,
  ];

  for (const level of levels) {
    const levelMeshes = ensured.map((m) => resolveMeshForLod(m, level));
    const totalTri = levelMeshes.reduce((acc, m) => acc + (m.visible ? m.faces.length : 0), 0);
    const totalVert = levelMeshes.reduce((acc, m) => acc + (m.visible ? m.vertices.length : 0), 0);
    summaryLines.push(`${level}: ${totalTri} triángulos · ${totalVert} vértices`);

    const glbBytes = exportToGLB(levelMeshes, `${safeName}_${level}`, animations);
    zip.file(`${safeName}_${level}.glb`, glbBytes);

    const xmodelText = exportToXModelExportV5(levelMeshes, `${safeName}_${level}`);
    zip.file(`${safeName}_${level}.xmodel_export`, xmodelText);
  }

  zip.file('README_LOD_OPENGL11.txt', summaryLines.join('\n'));
  return zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
}
