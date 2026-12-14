import type {
  EditableMesh,
  MaterialSettings,
  PrimitiveType,
  ReferenceImage,
  TriFace,
  UVProjectionType,
  Vec2,
  Vec3,
} from '../types/studio';

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultMaterial(color = '#7C8798'): MaterialSettings {
  return {
    color,
    roughness: 0.65,
    metalness: 0.12,
    uvProjection: 'cubic',
  };
}

export function computeBounds(mesh: EditableMesh): {
  min: Vec3;
  max: Vec3;
  size: Vec3;
  center: Vec3;
} {
  if (mesh.vertices.length === 0) {
    return {min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0], center: [0, 0, 0]};
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const [x, y, z] of mesh.vertices) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
    center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
  };
}

export function computeVertexNormals(mesh: EditableMesh): Vec3[] {
  const normals: Vec3[] = mesh.vertices.map(() => [0, 0, 0]);
  for (const [a, b, c] of mesh.faces) {
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    const vc = mesh.vertices[c];
    if (!va || !vb || !vc) continue;

    const abx = vb[0] - va[0];
    const aby = vb[1] - va[1];
    const abz = vb[2] - va[2];
    const acx = vc[0] - va[0];
    const acy = vc[1] - va[1];
    const acz = vc[2] - va[2];

    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;

    normals[a][0] += nx;
    normals[a][1] += ny;
    normals[a][2] += nz;
    normals[b][0] += nx;
    normals[b][1] += ny;
    normals[b][2] += nz;
    normals[c][0] += nx;
    normals[c][1] += ny;
    normals[c][2] += nz;
  }

  for (let i = 0; i < normals.length; i++) {
    const [x, y, z] = normals[i];
    const len = Math.hypot(x, y, z);
    if (len > 1e-8) {
      normals[i] = [x / len, y / len, z / len];
    } else {
      normals[i] = [0, 1, 0];
    }
  }
  return normals;
}

export function applyUVProjection(mesh: EditableMesh, projection: UVProjectionType): EditableMesh {
  const bounds = computeBounds(mesh);
  const sx = Math.max(bounds.size[0], 1e-4);
  const sy = Math.max(bounds.size[1], 1e-4);
  const sz = Math.max(bounds.size[2], 1e-4);

  const uvs: Vec2[] = mesh.vertices.map(([x, y, z]) => {
    const nx = (x - bounds.min[0]) / sx;
    const ny = (y - bounds.min[1]) / sy;
    const nz = (z - bounds.min[2]) / sz;

    if (projection === 'planar') {
      return [nx, ny];
    }
    if (projection === 'cylindrical') {
      const cx = x - bounds.center[0];
      const cz = z - bounds.center[2];
      const angle = Math.atan2(cz, cx);
      const u = (angle + Math.PI) / (2 * Math.PI);
      return [u, ny];
    }
    // cubic box mapping
    const dx = Math.abs(x - bounds.center[0]) / sx;
    const dy = Math.abs(y - bounds.center[1]) / sy;
    const dz = Math.abs(z - bounds.center[2]) / sz;
    if (dx >= dy && dx >= dz) {
      return [nz, ny];
    }
    if (dy >= dx && dy >= dz) {
      return [nx, nz];
    }
    return [nx, ny];
  });

  return {
    ...mesh,
    uvs,
    material: {
      ...mesh.material,
      uvProjection: projection,
    },
  };
}

export function createPrimitive(type: PrimitiveType, name?: string): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: TriFace[] = [];

  if (type === 'box') {
    const h = 0.6;
    vertices.push(
      [-h, 0, h],
      [h, 0, h],
      [h, h * 2, h],
      [-h, h * 2, h],
      [-h, 0, -h],
      [h, 0, -h],
      [h, h * 2, -h],
      [-h, h * 2, -h],
    );
    faces.push(
      [0, 1, 2],
      [0, 2, 3], // front
      [5, 4, 7],
      [5, 7, 6], // back
      [4, 0, 3],
      [4, 3, 7], // left
      [1, 5, 6],
      [1, 6, 2], // right
      [3, 2, 6],
      [3, 6, 7], // top
      [4, 5, 1],
      [4, 1, 0], // bottom
    );
  } else if (type === 'plane') {
    const s = 1.0;
    vertices.push([-s, 0.01, s], [s, 0.01, s], [s, 0.01, -s], [-s, 0.01, -s]);
    faces.push([0, 1, 2], [0, 2, 3]);
  } else if (type === 'cylinder') {
    const segs = 16;
    const r = 0.55;
    const h = 1.3;
    const bottomCenter = 0;
    const topCenter = 1;
    vertices.push([0, 0, 0], [0, h, 0]);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      vertices.push([x, 0, z]);
      vertices.push([x, h, z]);
    }
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const b0 = 2 + i * 2;
      const t0 = b0 + 1;
      const b1 = 2 + next * 2;
      const t1 = b1 + 1;
      faces.push([b0, b1, t1], [b0, t1, t0]);
      faces.push([bottomCenter, b1, b0]);
      faces.push([topCenter, t0, t1]);
    }
  } else if (type === 'cone') {
    const segs = 16;
    const r = 0.65;
    const h = 1.35;
    vertices.push([0, 0, 0], [0, h, 0]);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      vertices.push([Math.cos(a) * r, 0, Math.sin(a) * r]);
    }
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const c0 = 2 + i;
      const c1 = 2 + next;
      faces.push([c0, c1, 1]);
      faces.push([0, c1, c0]);
    }
  } else if (type === 'sphere') {
    const latSegs = 10;
    const lonSegs = 14;
    const r = 0.65;
    for (let lat = 0; lat <= latSegs; lat++) {
      const theta = (lat * Math.PI) / latSegs;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let lon = 0; lon <= lonSegs; lon++) {
        const phi = (lon * 2 * Math.PI) / lonSegs;
        vertices.push([r * sinT * Math.cos(phi), r + r * cosT, r * sinT * Math.sin(phi)]);
      }
    }
    for (let lat = 0; lat < latSegs; lat++) {
      for (let lon = 0; lon < lonSegs; lon++) {
        const first = lat * (lonSegs + 1) + lon;
        const second = first + lonSegs + 1;
        faces.push([first, second, first + 1], [second, second + 1, first + 1]);
      }
    }
  } else if (type === 'torus') {
    const radial = 14;
    const tubular = 10;
    const R = 0.65;
    const r = 0.24;
    for (let j = 0; j < radial; j++) {
      const u = (j / radial) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      for (let i = 0; i < tubular; i++) {
        const v = (i / tubular) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        vertices.push([(R + r * cv) * cu, 0.75 + r * sv, (R + r * cv) * su]);
      }
    }
    for (let j = 0; j < radial; j++) {
      const jn = (j + 1) % radial;
      for (let i = 0; i < tubular; i++) {
        const inx = (i + 1) % tubular;
        const a = j * tubular + i;
        const b = jn * tubular + i;
        const c = jn * tubular + inx;
        const d = j * tubular + inx;
        faces.push([a, b, c], [a, c, d]);
      }
    }
  }

  const labelMap: Record<PrimitiveType, string> = {
    box: 'Cubo base',
    cylinder: 'Cilindro',
    sphere: 'Esfera low-poly',
    cone: 'Cono',
    torus: 'Toroide',
    plane: 'Plano',
  };

  const base: EditableMesh = {
    id: createId('mesh'),
    name: name ?? labelMap[type],
    vertices,
    uvs: vertices.map(() => [0, 0]),
    faces,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: defaultMaterial(),
  };

  return applyUVProjection(base, 'cubic');
}

export function laplacianSmooth(mesh: EditableMesh, iterations = 1, lambda = 0.35): EditableMesh {
  let verts = mesh.vertices.map((v): Vec3 => [...v]);
  const neighbors: Set<number>[] = verts.map(() => new Set<number>());

  for (const [a, b, c] of mesh.faces) {
    neighbors[a]?.add(b);
    neighbors[a]?.add(c);
    neighbors[b]?.add(a);
    neighbors[b]?.add(c);
    neighbors[c]?.add(a);
    neighbors[c]?.add(b);
  }

  for (let it = 0; it < iterations; it++) {
    const next: Vec3[] = verts.map((v, idx) => {
      const nb = neighbors[idx];
      if (!nb || nb.size === 0) return [...v];
      let ax = 0;
      let ay = 0;
      let az = 0;
      nb.forEach((nIdx) => {
        ax += verts[nIdx][0];
        ay += verts[nIdx][1];
        az += verts[nIdx][2];
      });
      const inv = 1 / nb.size;
      return [
        v[0] + lambda * (ax * inv - v[0]),
        v[1] + lambda * (ay * inv - v[1]),
        v[2] + lambda * (az * inv - v[2]),
      ];
    });
    verts = next;
  }

  const keepExplicitUvs =
    mesh.uvs.length === verts.length &&
    Boolean(mesh.material.textureDataUrl || mesh.sourceFormat || mesh.reconstructionRecipe);

  if (keepExplicitUvs) {
    return {
      ...mesh,
      vertices: verts,
      restVertices: mesh.bones?.length ? mesh.restVertices : verts.map((v) => [...v] as Vec3),
    };
  }
  return applyUVProjection({...mesh, vertices: verts}, mesh.material.uvProjection);
}

/**
 * Simplificación rápida por agrupamiento espacial en grilla (O(V + F))
 * ideal para hardware antiguo con memoria limitada.
 */
export function simplifyMeshDecimate(mesh: EditableMesh, targetRatio = 0.6): EditableMesh {
  if (mesh.faces.length <= 12) return mesh;
  const bounds = computeBounds(mesh);
  const maxDim = Math.max(bounds.size[0], bounds.size[1], bounds.size[2], 1e-4);
  const divisions = Math.max(4, Math.round(Math.cbrt(mesh.vertices.length * targetRatio) * 1.45));
  const cellSize = maxDim / divisions;

  const cellMap = new Map<string, number>();
  const accum: {sum: Vec3; uv: Vec2; count: number}[] = [];
  const remap = new Int32Array(mesh.vertices.length);

  for (let i = 0; i < mesh.vertices.length; i++) {
    const [x, y, z] = mesh.vertices[i];
    const gx = Math.floor((x - bounds.min[0]) / cellSize);
    const gy = Math.floor((y - bounds.min[1]) / cellSize);
    const gz = Math.floor((z - bounds.min[2]) / cellSize);
    const key = `${gx}:${gy}:${gz}`;
    let clusterIdx = cellMap.get(key);
    if (clusterIdx === undefined) {
      clusterIdx = accum.length;
      cellMap.set(key, clusterIdx);
      const uv = mesh.uvs[i] ?? [0, 0];
      accum.push({sum: [x, y, z], uv: [uv[0], uv[1]], count: 1});
    } else {
      accum[clusterIdx].sum[0] += x;
      accum[clusterIdx].sum[1] += y;
      accum[clusterIdx].sum[2] += z;
      const uv = mesh.uvs[i] ?? [0, 0];
      accum[clusterIdx].uv[0] += uv[0];
      accum[clusterIdx].uv[1] += uv[1];
      accum[clusterIdx].count += 1;
    }
    remap[i] = clusterIdx;
  }

  const newVertices: Vec3[] = accum.map((c) => [
    c.sum[0] / c.count,
    c.sum[1] / c.count,
    c.sum[2] / c.count,
  ]);
  const newUvs: Vec2[] = accum.map((c) => [c.uv[0] / c.count, c.uv[1] / c.count]);

  const seenFaces = new Set<string>();
  const newFaces: TriFace[] = [];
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
      newFaces.push([ra, rb, rc]);
    }
  }

  if (newFaces.length === 0) return mesh;

  return {
    ...mesh,
    vertices: newVertices,
    uvs: newUvs,
    faces: newFaces,
  };
}

/**
 * Extruye un subconjunto de caras (o las caras superiores si no hay selección)
 * a lo largo de su normal promedio para agregar volumen progresivo.
 */
export function extrudeFacesOrTop(mesh: EditableMesh, distance = 0.25): EditableMesh {
  const bounds = computeBounds(mesh);
  const thresholdY = bounds.max[1] - Math.max(bounds.size[1] * 0.12, 0.05);

  const selectedFaceIndices: number[] = [];
  for (let i = 0; i < mesh.faces.length; i++) {
    const [a, b, c] = mesh.faces[i];
    const avgY = (mesh.vertices[a][1] + mesh.vertices[b][1] + mesh.vertices[c][1]) / 3;
    if (avgY >= thresholdY) {
      selectedFaceIndices.push(i);
    }
  }

  if (selectedFaceIndices.length === 0) {
    return mesh;
  }

  const vertices = mesh.vertices.map((v): Vec3 => [...v]);
  const uvs = mesh.uvs.map((uv): Vec2 => [...uv]);
  const faces = mesh.faces.map((f): TriFace => [...f]);

  const edgeCount = new Map<string, {a: number; b: number; count: number}>();
  const faceSet = new Set(selectedFaceIndices);
  const oldToNew = new Map<number, number>();

  for (const fIdx of selectedFaceIndices) {
    const [a, b, c] = faces[fIdx];
    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of pairs) {
      const key = u < v ? `${u}:${v}` : `${v}:${u}`;
      const existing = edgeCount.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        edgeCount.set(key, {a: u, b: v, count: 1});
      }
    }
    for (const vIdx of [a, b, c]) {
      if (!oldToNew.has(vIdx)) {
        const orig = vertices[vIdx];
        const newIdx = vertices.length;
        vertices.push([orig[0], orig[1] + distance, orig[2]]);
        uvs.push(uvs[vIdx] ? [...uvs[vIdx]] : [0, 0]);
        oldToNew.set(vIdx, newIdx);
      }
    }
  }

  // Reemplazar caras seleccionadas con las desplazadas
  for (const fIdx of faceSet) {
    const [a, b, c] = faces[fIdx];
    faces[fIdx] = [oldToNew.get(a)!, oldToNew.get(b)!, oldToNew.get(c)!];
  }

  // Crear paredes laterales en bordes frontera
  edgeCount.forEach((edge) => {
    if (edge.count === 1) {
      const a = edge.a;
      const b = edge.b;
      const na = oldToNew.get(a)!;
      const nb = oldToNew.get(b)!;
      faces.push([a, b, nb], [a, nb, na]);
    }
  });

  return applyUVProjection({...mesh, vertices, uvs, faces}, mesh.material.uvProjection);
}

export function mirrorMesh(mesh: EditableMesh, axis: 'X' | 'Y' | 'Z'): EditableMesh {
  const offset = mesh.vertices.length;
  const mirroredVerts: Vec3[] = mesh.vertices.map(([x, y, z]) => {
    if (axis === 'X') return [-x, y, z];
    if (axis === 'Y') return [x, -y, z];
    return [x, y, -z];
  });
  const mirroredFaces: TriFace[] = mesh.faces.map(([a, b, c]) => [
    offset + a,
    offset + c,
    offset + b,
  ]);
  const mirroredUvs: Vec2[] = mesh.uvs.map((uv) => [...uv]);

  return {
    ...mesh,
    vertices: [...mesh.vertices, ...mirroredVerts],
    uvs: [...mesh.uvs, ...mirroredUvs],
    faces: [...mesh.faces, ...mirroredFaces],
  };
}

export function scaleMeshToDimensions(
  mesh: EditableMesh,
  targetWidth: number,
  targetHeight: number,
  targetDepth: number,
): EditableMesh {
  const bounds = computeBounds(mesh);
  const sx = bounds.size[0] > 1e-5 ? targetWidth / bounds.size[0] : 1;
  const sy = bounds.size[1] > 1e-5 ? targetHeight / bounds.size[1] : 1;
  const sz = bounds.size[2] > 1e-5 ? targetDepth / bounds.size[2] : 1;

  // Normalizamos a escala de escena (~1.5 unidades de altura máxima para comodidad del visor)
  const maxTarget = Math.max(targetWidth, targetHeight, targetDepth, 1);
  const sceneFactor = 1.6 / maxTarget;

  const vertices: Vec3[] = mesh.vertices.map(([x, y, z]) => [
    (x - bounds.center[0]) * sx * sceneFactor,
    (y - bounds.min[1]) * sy * sceneFactor,
    (z - bounds.center[2]) * sz * sceneFactor,
  ]);

  const keepExplicitUvs =
    mesh.uvs.length === vertices.length &&
    Boolean(mesh.material.textureDataUrl || mesh.sourceFormat || mesh.reconstructionRecipe);

  if (keepExplicitUvs) {
    return {
      ...mesh,
      vertices,
      restVertices: vertices.map((v) => [...v] as Vec3),
    };
  }
  return applyUVProjection({...mesh, vertices}, mesh.material.uvProjection);
}

export function estimateMemoryMB(meshes: EditableMesh[], references: ReferenceImage[]): number {
  let bytes = 4 * 1024 * 1024; // base app overhead
  for (const m of meshes) {
    bytes += m.vertices.length * 24 + m.uvs.length * 16 + m.faces.length * 24;
    if (m.material.textureDataUrl) {
      bytes += Math.round(m.material.textureDataUrl.length * 0.75) * 4;
    }
    if (m.material.normalTextureDataUrl) {
      bytes += Math.round(m.material.normalTextureDataUrl.length * 0.75) * 4;
    }
  }
  for (const r of references) {
    bytes += r.processedWidth * r.processedHeight * 4;
    bytes += Math.round(r.dataUrl.length * 0.75);
  }
  return Number((bytes / (1024 * 1024)).toFixed(1));
}

/**
 * Estilo Autodesk Maya (Hard / Soft Edges):
 * Calcula normales por esquina de triángulo respetando el ángulo diedro máximo (creaseAngleDeg).
 * Caras con diferencia menor al ángulo se suavizan ponderadas por área; aristas mayores quedan nítidas.
 */
export function computeCornerNormalsWithCrease(
  mesh: EditableMesh,
  creaseAngleDeg = mesh.creaseAngleDeg ?? 180,
): Array<[Vec3, Vec3, Vec3]> {
  const fCount = mesh.faces.length;
  if (fCount === 0) return [];

  if (creaseAngleDeg >= 179) {
    const smooth = computeVertexNormals(mesh);
    return mesh.faces.map(([a, b, c]) => [
      smooth[a] ?? [0, 1, 0],
      smooth[b] ?? [0, 1, 0],
      smooth[c] ?? [0, 1, 0],
    ]);
  }

  const faceCross: Vec3[] = new Array(fCount);
  const faceUnit: Vec3[] = new Array(fCount);
  const vertToFaces: number[][] = mesh.vertices.map(() => []);

  for (let f = 0; f < fCount; f++) {
    const [a, b, c] = mesh.faces[f];
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    const vc = mesh.vertices[c];
    if (!va || !vb || !vc) {
      faceCross[f] = [0, 1, 0];
      faceUnit[f] = [0, 1, 0];
      continue;
    }
    const abx = vb[0] - va[0];
    const aby = vb[1] - va[1];
    const abz = vb[2] - va[2];
    const acx = vc[0] - va[0];
    const acy = vc[1] - va[1];
    const acz = vc[2] - va[2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz);
    faceCross[f] = [nx, ny, nz];
    faceUnit[f] = len > 1e-8 ? [nx / len, ny / len, nz / len] : [0, 1, 0];
    vertToFaces[a]?.push(f);
    vertToFaces[b]?.push(f);
    vertToFaces[c]?.push(f);
  }

  if (creaseAngleDeg <= 1) {
    return faceUnit.map((n) => [n, n, n]);
  }

  const cosThreshold = Math.cos((Math.max(1, Math.min(179, creaseAngleDeg)) * Math.PI) / 180);
  const out: Array<[Vec3, Vec3, Vec3]> = new Array(fCount);

  for (let f = 0; f < fCount; f++) {
    const [a, b, c] = mesh.faces[f];
    const uf = faceUnit[f];

    const cornerNormal = (vIdx: number): Vec3 => {
      const adj = vertToFaces[vIdx];
      if (!adj || adj.length <= 1) return uf;
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (let i = 0; i < adj.length; i++) {
        const g = adj[i];
        const ug = faceUnit[g];
        const dot = uf[0] * ug[0] + uf[1] * ug[1] + uf[2] * ug[2];
        if (dot >= cosThreshold) {
          const cg = faceCross[g];
          sx += cg[0];
          sy += cg[1];
          sz += cg[2];
        }
      }
      const len = Math.hypot(sx, sy, sz);
      return len > 1e-8 ? [sx / len, sy / len, sz / len] : uf;
    };

    out[f] = [cornerNormal(a), cornerNormal(b), cornerNormal(c)];
  }

  return out;
}

/**
 * Expande vértices únicamente en las aristas duras detectadas por `creaseAngleDeg`,
 * conservando intactos UVs, restVertices y skinWeights para Visor 3D, GLB, OBJ y XModel v5.
 */
export function expandMeshWithCreaseNormals(
  mesh: EditableMesh,
  creaseAngleDeg = mesh.creaseAngleDeg ?? 180,
): {mesh: EditableMesh; normals: Vec3[]} {
  if (creaseAngleDeg >= 179 || mesh.faces.length === 0) {
    return {mesh, normals: computeVertexNormals(mesh)};
  }

  const cornerNormals = computeCornerNormalsWithCrease(mesh, creaseAngleDeg);
  const outVerts: Vec3[] = [];
  const outUvs: Vec2[] = [];
  const outNormals: Vec3[] = [];
  const hasRest = Boolean(mesh.restVertices && mesh.restVertices.length === mesh.vertices.length);
  const hasSkin = Boolean(mesh.skinWeights && mesh.skinWeights.length === mesh.vertices.length);
  const outRest: Vec3[] | undefined = hasRest ? [] : undefined;
  const outSkin: EditableMesh['skinWeights'] | undefined = hasSkin ? [] : undefined;
  const outFaces: TriFace[] = [];

  const keyToNew = new Map<string, number>();

  for (let f = 0; f < mesh.faces.length; f++) {
    const face = mesh.faces[f];
    const cNorms = cornerNormals[f];
    const mappedTri: [number, number, number] = [0, 0, 0];

    for (let k = 0; k < 3; k++) {
      const origV = face[k];
      const n = cNorms[k];
      const qnx = Math.round(n[0] * 500);
      const qny = Math.round(n[1] * 500);
      const qnz = Math.round(n[2] * 500);
      const key = `${origV}:${qnx}:${qny}:${qnz}`;
      let newIdx = keyToNew.get(key);
      if (newIdx === undefined) {
        newIdx = outVerts.length;
        keyToNew.set(key, newIdx);
        const p = mesh.vertices[origV] ?? [0, 0, 0];
        outVerts.push([p[0], p[1], p[2]]);
        const uv = mesh.uvs[origV] ?? [0, 0];
        outUvs.push([uv[0], uv[1]]);
        outNormals.push([n[0], n[1], n[2]]);
        if (outRest && mesh.restVertices) {
          const rp = mesh.restVertices[origV] ?? p;
          outRest.push([rp[0], rp[1], rp[2]]);
        }
        if (outSkin && mesh.skinWeights) {
          const sw = mesh.skinWeights[origV] ?? [{boneIndex: 0, weight: 1}];
          outSkin.push(sw.map((item) => ({...item})));
        }
      }
      mappedTri[k] = newIdx;
    }

    outFaces.push(mappedTri);
  }

  return {
    mesh: {
      ...mesh,
      vertices: outVerts,
      uvs: outUvs,
      faces: outFaces,
      restVertices: outRest,
      skinWeights: outSkin,
    },
    normals: outNormals,
  };
}

/**
 * Herramienta BMesh (estilo Blender Merge by Distance):
 * Suelda vértices duplicados o cercanos dentro de `epsilon`, respetando costuras UV de atlas.
 */
export function weldVerticesByDistance(
  mesh: EditableMesh,
  epsilon?: number,
  preserveUvSeams = true,
): EditableMesh {
  if (mesh.vertices.length < 3 || mesh.faces.length === 0) return mesh;
  const bounds = computeBounds(mesh);
  const maxDim = Math.max(bounds.size[0], bounds.size[1], bounds.size[2], 1e-4);
  const tol = Math.max(1e-5, epsilon ?? maxDim * 0.0025);
  const cell = tol * 2;

  const hasRest = Boolean(mesh.restVertices && mesh.restVertices.length === mesh.vertices.length);
  const hasSkin = Boolean(mesh.skinWeights && mesh.skinWeights.length === mesh.vertices.length);

  interface BucketGroup {
    members: number[];
    repPos: Vec3;
    repUv: Vec2;
  }

  const buckets = new Map<string, BucketGroup[]>();
  const remap = new Int32Array(mesh.vertices.length);
  const groups: BucketGroup[] = [];

  for (let i = 0; i < mesh.vertices.length; i++) {
    const p = mesh.vertices[i];
    const uv = mesh.uvs[i] ?? [0, 0];
    const gx = Math.floor(p[0] / cell);
    const gy = Math.floor(p[1] / cell);
    const gz = Math.floor(p[2] / cell);

    let matchedIdx = -1;
    for (let dz = -1; dz <= 1 && matchedIdx < 0; dz++) {
      for (let dy = -1; dy <= 1 && matchedIdx < 0; dy++) {
        for (let dx = -1; dx <= 1 && matchedIdx < 0; dx++) {
          const list = buckets.get(`${gx + dx}:${gy + dy}:${gz + dz}`);
          if (!list) continue;
          for (const g of list) {
            const dist = Math.hypot(p[0] - g.repPos[0], p[1] - g.repPos[1], p[2] - g.repPos[2]);
            if (dist <= tol) {
              if (preserveUvSeams) {
                const du = Math.abs(uv[0] - g.repUv[0]);
                const dv = Math.abs(uv[1] - g.repUv[1]);
                if (du > 0.06 || dv > 0.06) continue;
              }
              matchedIdx = g.members[0];
              const gIdx = remap[matchedIdx];
              groups[gIdx].members.push(i);
              remap[i] = gIdx;
              break;
            }
          }
        }
      }
    }

    if (matchedIdx < 0) {
      const gIdx = groups.length;
      const group: BucketGroup = {
        members: [i],
        repPos: [p[0], p[1], p[2]],
        repUv: [uv[0], uv[1]],
      };
      groups.push(group);
      remap[i] = gIdx;
      const key = `${gx}:${gy}:${gz}`;
      const list = buckets.get(key);
      if (list) list.push(group);
      else buckets.set(key, [group]);
    }
  }

  const rawVerts: Vec3[] = [];
  const rawUvs: Vec2[] = [];
  const rawRest: Vec3[] | undefined = hasRest ? [] : undefined;
  const rawSkin: EditableMesh['skinWeights'] | undefined = hasSkin ? [] : undefined;

  for (const g of groups) {
    let sx = 0, sy = 0, sz = 0;
    let su = 0, sv = 0;
    let rx = 0, ry = 0, rz = 0;
    const boneAccum = new Map<number, number>();
    const n = g.members.length;
    for (const idx of g.members) {
      const p = mesh.vertices[idx];
      sx += p[0]; sy += p[1]; sz += p[2];
      const uv = mesh.uvs[idx] ?? [0, 0];
      su += uv[0]; sv += uv[1];
      if (rawRest && mesh.restVertices) {
        const rp = mesh.restVertices[idx] ?? p;
        rx += rp[0]; ry += rp[1]; rz += rp[2];
      }
      if (rawSkin && mesh.skinWeights?.[idx]) {
        for (const bw of mesh.skinWeights[idx]) {
          boneAccum.set(bw.boneIndex, (boneAccum.get(bw.boneIndex) ?? 0) + bw.weight);
        }
      }
    }
    rawVerts.push([sx / n, sy / n, sz / n]);
    rawUvs.push([su / n, sv / n]);
    if (rawRest) rawRest.push([rx / n, ry / n, rz / n]);
    if (rawSkin) {
      const sorted = Array.from(boneAccum.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = sorted.reduce((acc, s) => acc + s[1], 0);
      rawSkin.push(
        sum > 1e-6
          ? sorted.map(([boneIndex, weight]) => ({boneIndex, weight: weight / sum}))
          : [{boneIndex: 0, weight: 1}],
      );
    }
  }

  const seenFaces = new Set<string>();
  const newFaces: TriFace[] = [];
  for (const [a, b, c] of mesh.faces) {
    const ra = remap[a];
    const rb = remap[b];
    const rc = remap[c];
    if (ra === rb || rb === rc || ra === rc) continue;
    const min = Math.min(ra, rb, rc);
    const max = Math.max(ra, rb, rc);
    const mid = ra + rb + rc - min - max;
    const key = `${min}:${mid}:${max}`;
    if (!seenFaces.has(key)) {
      seenFaces.add(key);
      newFaces.push([ra, rb, rc]);
    }
  }

  if (newFaces.length === 0) return mesh;

  // Compactar vértices huérfanos
  const used = new Int32Array(rawVerts.length).fill(-1);
  const vertices: Vec3[] = [];
  const uvs: Vec2[] = [];
  const restVertices: Vec3[] | undefined = rawRest ? [] : undefined;
  const skinWeights: EditableMesh['skinWeights'] | undefined = rawSkin ? [] : undefined;
  const faces: TriFace[] = [];

  const getCompact = (oldIdx: number): number => {
    let idx = used[oldIdx];
    if (idx >= 0) return idx;
    idx = vertices.length;
    used[oldIdx] = idx;
    vertices.push(rawVerts[oldIdx]);
    uvs.push(rawUvs[oldIdx]);
    if (restVertices && rawRest) restVertices.push(rawRest[oldIdx]);
    if (skinWeights && rawSkin) skinWeights.push(rawSkin[oldIdx]);
    return idx;
  };

  for (const [a, b, c] of newFaces) {
    faces.push([getCompact(a), getCompact(b), getCompact(c)]);
  }

  return {
    ...mesh,
    vertices,
    uvs,
    faces,
    restVertices,
    skinWeights,
  };
}

/**
 * Herramienta BMesh (estilo Blender Fill Holes):
 * Detecta lazos de aristas abiertas (frontera) y los cierra con triangulación hermética
 * manteniendo orientación consistente y propagando UVs y skinWeights.
 */
export function fillMeshHoles(mesh: EditableMesh, maxHoleEdges = 64): EditableMesh {
  if (mesh.vertices.length < 3 || mesh.faces.length === 0) return mesh;

  const directedEdges = new Set<string>();
  for (const [a, b, c] of mesh.faces) {
    directedEdges.add(`${a}:${b}`);
    directedEdges.add(`${b}:${c}`);
    directedEdges.add(`${c}:${a}`);
  }

  const nextMap = new Map<number, number[]>();
  const boundaryPairs: Array<[number, number]> = [];
  directedEdges.forEach((key) => {
    const sep = key.indexOf(':');
    const u = Number(key.slice(0, sep));
    const v = Number(key.slice(sep + 1));
    if (!directedEdges.has(`${v}:${u}`)) {
      boundaryPairs.push([u, v]);
      const list = nextMap.get(u);
      if (list) list.push(v);
      else nextMap.set(u, [v]);
    }
  });

  if (boundaryPairs.length === 0) return mesh;

  const vertices = mesh.vertices.map((v): Vec3 => [...v]);
  const uvs = mesh.uvs.map((u): Vec2 => [...u]);
  const faces = mesh.faces.map((f): TriFace => [...f]);
  const hasRest = Boolean(mesh.restVertices && mesh.restVertices.length === mesh.vertices.length);
  const hasSkin = Boolean(mesh.skinWeights && mesh.skinWeights.length === mesh.vertices.length);
  const restVertices: Vec3[] | undefined = hasRest
    ? mesh.restVertices!.map((v): Vec3 => [...v])
    : undefined;
  const skinWeights: EditableMesh['skinWeights'] | undefined = hasSkin
    ? mesh.skinWeights!.map((list) => list.map((w) => ({...w})))
    : undefined;

  const usedEdges = new Set<string>();
  for (const [startU, startV] of boundaryPairs) {
    const startKey = `${startU}:${startV}`;
    if (usedEdges.has(startKey)) continue;

    const loopEdges: Array<[number, number]> = [[startU, startV]];
    usedEdges.add(startKey);

    let curr = startV;
    let safety = 0;
    while (curr !== startU && safety < maxHoleEdges + 2) {
      safety++;
      const candidates = nextMap.get(curr);
      if (!candidates || candidates.length === 0) break;
      const nextV = candidates.find((cand) => !usedEdges.has(`${curr}:${cand}`));
      if (nextV === undefined) break;
      usedEdges.add(`${curr}:${nextV}`);
      loopEdges.push([curr, nextV]);
      curr = nextV;
    }

    if (curr !== startU || loopEdges.length < 3 || loopEdges.length > maxHoleEdges) {
      continue;
    }

    if (loopEdges.length === 3) {
      const [e0, e1, e2] = loopEdges;
      faces.push([e0[1], e0[0], e1[1] === e0[0] ? e2[0] : e1[1]]);
      continue;
    }

    // Triangulación en abanico alrededor del centroide del hueco
    let sx = 0, sy = 0, sz = 0;
    let su = 0, sv = 0;
    let rx = 0, ry = 0, rz = 0;
    const boneAccum = new Map<number, number>();
    const count = loopEdges.length;

    for (const [u] of loopEdges) {
      const p = vertices[u];
      sx += p[0]; sy += p[1]; sz += p[2];
      const uv = uvs[u] ?? [0, 0];
      su += uv[0]; sv += uv[1];
      if (restVertices) {
        const rp = restVertices[u] ?? p;
        rx += rp[0]; ry += rp[1]; rz += rp[2];
      }
      if (skinWeights?.[u]) {
        for (const bw of skinWeights[u]) {
          boneAccum.set(bw.boneIndex, (boneAccum.get(bw.boneIndex) ?? 0) + bw.weight);
        }
      }
    }

    const centerIdx = vertices.length;
    vertices.push([sx / count, sy / count, sz / count]);
    uvs.push([su / count, sv / count]);
    if (restVertices) restVertices.push([rx / count, ry / count, rz / count]);
    if (skinWeights) {
      const sorted = Array.from(boneAccum.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = sorted.reduce((acc, s) => acc + s[1], 0);
      skinWeights.push(
        sum > 1e-6
          ? sorted.map(([boneIndex, weight]) => ({boneIndex, weight: weight / sum}))
          : [{boneIndex: 0, weight: 1}],
      );
    }

    for (const [u, v] of loopEdges) {
      faces.push([v, u, centerIdx]);
    }
  }

  return {
    ...mesh,
    vertices,
    uvs,
    faces,
    restVertices,
    skinWeights,
  };
}

/**
 * Herramienta BMesh (estilo Blender Subdivide 1→4 sin grietas):
 * Divide cada triángulo en 4 sub-triángulos interpolando vértices, UVs y pesos de hueso,
 * con suavizado suave opcional en los puntos medios.
 */
export function subdivideLoopMidpoint(
  mesh: EditableMesh,
  smoothStrength = 0.2,
): EditableMesh {
  if (mesh.faces.length === 0 || mesh.faces.length * 4 > 48000) {
    return mesh;
  }

  const vertices = mesh.vertices.map((v): Vec3 => [...v]);
  const uvs = mesh.uvs.map((u): Vec2 => [...u]);
  const hasRest = Boolean(mesh.restVertices && mesh.restVertices.length === mesh.vertices.length);
  const hasSkin = Boolean(mesh.skinWeights && mesh.skinWeights.length === mesh.vertices.length);
  const restVertices: Vec3[] | undefined = hasRest
    ? mesh.restVertices!.map((v): Vec3 => [...v])
    : undefined;
  const skinWeights: EditableMesh['skinWeights'] | undefined = hasSkin
    ? mesh.skinWeights!.map((list) => list.map((w) => ({...w})))
    : undefined;

  const edgeMidCache = new Map<string, number>();

  const getMidpoint = (u: number, v: number): number => {
    const key = u < v ? `${u}:${v}` : `${v}:${u}`;
    const existing = edgeMidCache.get(key);
    if (existing !== undefined) return existing;

    const idx = vertices.length;
    edgeMidCache.set(key, idx);

    const pu = vertices[u];
    const pv = vertices[v];
    vertices.push([(pu[0] + pv[0]) * 0.5, (pu[1] + pv[1]) * 0.5, (pu[2] + pv[2]) * 0.5]);

    const uvu = uvs[u] ?? [0, 0];
    const uvv = uvs[v] ?? [0, 0];
    uvs.push([(uvu[0] + uvv[0]) * 0.5, (uvu[1] + uvv[1]) * 0.5]);

    if (restVertices) {
      const rpu = restVertices[u] ?? pu;
      const rpv = restVertices[v] ?? pv;
      restVertices.push([
        (rpu[0] + rpv[0]) * 0.5,
        (rpu[1] + rpv[1]) * 0.5,
        (rpu[2] + rpv[2]) * 0.5,
      ]);
    }

    if (skinWeights) {
      const boneAccum = new Map<number, number>();
      for (const bw of skinWeights[u] ?? []) {
        boneAccum.set(bw.boneIndex, (boneAccum.get(bw.boneIndex) ?? 0) + bw.weight * 0.5);
      }
      for (const bw of skinWeights[v] ?? []) {
        boneAccum.set(bw.boneIndex, (boneAccum.get(bw.boneIndex) ?? 0) + bw.weight * 0.5);
      }
      const sorted = Array.from(boneAccum.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = sorted.reduce((acc, s) => acc + s[1], 0);
      skinWeights.push(
        sum > 1e-6
          ? sorted.map(([boneIndex, weight]) => ({boneIndex, weight: weight / sum}))
          : [{boneIndex: 0, weight: 1}],
      );
    }

    return idx;
  };

  const faces: TriFace[] = [];
  for (const [a, b, c] of mesh.faces) {
    const ab = getMidpoint(a, b);
    const bc = getMidpoint(b, c);
    const ca = getMidpoint(c, a);
    faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }

  const outMesh: EditableMesh = {
    ...mesh,
    vertices,
    uvs,
    faces,
    restVertices,
    skinWeights,
  };

  if (smoothStrength > 0.01) {
    return laplacianSmooth(outMesh, 1, Math.min(0.45, smoothStrength));
  }
  return outMesh;
}

