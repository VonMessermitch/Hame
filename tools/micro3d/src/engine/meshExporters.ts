import * as THREE from 'three';
import type {EditableMesh, TriFace, Vec2, Vec3, XAnimClip} from '../types/studio';
import {parseXModelExport} from './codFormats';
import {
  applyUVProjection,
  computeVertexNormals,
  createId,
  defaultMaterial,
  expandMeshWithCreaseNormals,
} from './meshEngine';

function getTransformedVertices(mesh: EditableMesh): Vec3[] {
  const [px, py, pz] = mesh.position;
  const [rx, ry, rz] = mesh.rotation;
  const [sx, sy, sz] = mesh.scale;

  const cx = Math.cos(rx);
  const sinX = Math.sin(rx);
  const cy = Math.cos(ry);
  const sinY = Math.sin(ry);
  const cz = Math.cos(rz);
  const sinZ = Math.sin(rz);

  return mesh.vertices.map(([vx, vy, vz]) => {
    let x = vx * sx;
    let y = vy * sy;
    let z = vz * sz;

    // Rx
    const y1 = y * cx - z * sinX;
    const z1 = y * sinX + z * cx;
    y = y1;
    z = z1;

    // Ry
    const x2 = x * cy + z * sinY;
    const z2 = -x * sinY + z * cy;
    x = x2;
    z = z2;

    // Rz
    const x3 = x * cz - y * sinZ;
    const y3 = x * sinZ + y * cz;

    return [x3 + px, y3 + py, z + pz];
  });
}

export function exportToOBJ(
  meshes: EditableMesh[],
  projectName: string,
): {objText: string; mtlText: string} {
  const safeName = projectName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'micro3d_modelo';
  const objLines: string[] = [
    `# Exportado por MICRO3D STUDIO`,
    `# Formato de intercambio principal OBJ`,
    `mtllib ${safeName}.mtl`,
    '',
  ];
  const mtlLines: string[] = [`# Materiales MICRO3D STUDIO`, ''];

  let vOffset = 1;
  let vtOffset = 1;
  let vnOffset = 1;

  for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
    const mesh = meshes[mIdx];
    if (!mesh.visible) continue;

    const matName = `mat_${mIdx}_${mesh.name.replace(/[^a-zA-Z0-9_]/g, '_')}`;
    const hex = mesh.material.color.replace('#', '');
    const r = (parseInt(hex.slice(0, 2) || '80', 16) / 255).toFixed(4);
    const g = (parseInt(hex.slice(2, 4) || '80', 16) / 255).toFixed(4);
    const b = (parseInt(hex.slice(4, 6) || '80', 16) / 255).toFixed(4);

    mtlLines.push(`newmtl ${matName}`);
    mtlLines.push(`Kd ${r} ${g} ${b}`);
    mtlLines.push(`Ka 0.1200 0.1200 0.1200`);
    mtlLines.push(`Ks 0.2500 0.2500 0.2500`);
    mtlLines.push(`Ns ${Math.round((1 - mesh.material.roughness) * 120)}`);
    if (mesh.material.textureDataUrl) {
      mtlLines.push(`map_Kd ${safeName}_tex_${mIdx}.png`);
    }
    mtlLines.push('');

    objLines.push(`o ${mesh.name.replace(/\s+/g, '_')}`);
    objLines.push(`usemtl ${matName}`);

    const worldVerts = getTransformedVertices(mesh);
    const {mesh: exportMesh, normals} = expandMeshWithCreaseNormals(
      {...mesh, vertices: worldVerts},
      mesh.creaseAngleDeg ?? 180,
    );
    const verts = exportMesh.vertices;

    for (const [x, y, z] of verts) {
      objLines.push(`v ${x.toFixed(6)} ${y.toFixed(6)} ${z.toFixed(6)}`);
    }
    for (let i = 0; i < verts.length; i++) {
      const uv = exportMesh.uvs[i] ?? [0, 0];
      objLines.push(`vt ${uv[0].toFixed(6)} ${uv[1].toFixed(6)}`);
    }
    for (const [nx, ny, nz] of normals) {
      objLines.push(`vn ${nx.toFixed(6)} ${ny.toFixed(6)} ${nz.toFixed(6)}`);
    }
    for (const [a, bIdx, c] of exportMesh.faces) {
      const va = vOffset + a;
      const vb = vOffset + bIdx;
      const vc = vOffset + c;
      const ta = vtOffset + a;
      const tb = vtOffset + bIdx;
      const tc = vtOffset + c;
      const na = vnOffset + a;
      const nb = vnOffset + bIdx;
      const nc = vnOffset + c;
      objLines.push(`f ${va}/${ta}/${na} ${vb}/${tb}/${nb} ${vc}/${tc}/${nc}`);
    }
    objLines.push('');

    vOffset += verts.length;
    vtOffset += verts.length;
    vnOffset += normals.length;
  }

  return {
    objText: objLines.join('\n'),
    mtlText: mtlLines.join('\n'),
  };
}

export function exportToPLY(meshes: EditableMesh[]): string {
  const allVerts: {v: Vec3; n: Vec3; uv: Vec2; rgb: [number, number, number]}[] = [];
  const allFaces: TriFace[] = [];

  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    const base = allVerts.length;
    const verts = getTransformedVertices(mesh);
    const norms = computeVertexNormals(mesh);
    const hex = mesh.material.color.replace('#', '');
    const cr = parseInt(hex.slice(0, 2) || '80', 16);
    const cg = parseInt(hex.slice(2, 4) || '80', 16);
    const cb = parseInt(hex.slice(4, 6) || '80', 16);

    for (let i = 0; i < verts.length; i++) {
      allVerts.push({
        v: verts[i],
        n: norms[i] ?? [0, 1, 0],
        uv: mesh.uvs[i] ?? [0, 0],
        rgb: [cr, cg, cb],
      });
    }
    for (const [a, b, c] of mesh.faces) {
      allFaces.push([base + a, base + b, base + c]);
    }
  }

  const lines: string[] = [
    'ply',
    'format ascii 1.0',
    'comment Generado por MICRO3D STUDIO',
    `element vertex ${allVerts.length}`,
    'property float x',
    'property float y',
    'property float z',
    'property float nx',
    'property float ny',
    'property float nz',
    'property float s',
    'property float t',
    'property uchar red',
    'property uchar green',
    'property uchar blue',
    `element face ${allFaces.length}`,
    'property list uchar int vertex_indices',
    'end_header',
  ];

  for (const item of allVerts) {
    lines.push(
      `${item.v[0].toFixed(6)} ${item.v[1].toFixed(6)} ${item.v[2].toFixed(6)} ` +
        `${item.n[0].toFixed(6)} ${item.n[1].toFixed(6)} ${item.n[2].toFixed(6)} ` +
        `${item.uv[0].toFixed(6)} ${item.uv[1].toFixed(6)} ${item.rgb[0]} ${item.rgb[1]} ${item.rgb[2]}`,
    );
  }
  for (const [a, b, c] of allFaces) {
    lines.push(`3 ${a} ${b} ${c}`);
  }
  return lines.join('\n');
}

export function exportToSTL(meshes: EditableMesh[]): Uint8Array {
  let triCount = 0;
  for (const m of meshes) {
    if (m.visible) triCount += m.faces.length;
  }

  const buffer = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buffer);
  const headerText = 'MICRO3D STUDIO Binary STL';
  for (let i = 0; i < headerText.length && i < 80; i++) {
    view.setUint8(i, headerText.charCodeAt(i));
  }
  view.setUint32(80, triCount, true);

  let offset = 84;
  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    const verts = getTransformedVertices(mesh);
    for (const [a, b, c] of mesh.faces) {
      const va = verts[a];
      const vb = verts[b];
      const vc = verts[c];
      if (!va || !vb || !vc) continue;

      const abx = vb[0] - va[0];
      const aby = vb[1] - va[1];
      const abz = vb[2] - va[2];
      const acx = vc[0] - va[0];
      const acy = vc[1] - va[1];
      const acz = vc[2] - va[2];
      let nx = aby * acz - abz * acy;
      let ny = abz * acx - abx * acz;
      let nz = abx * acy - aby * acx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      view.setFloat32(offset, nx, true);
      view.setFloat32(offset + 4, ny, true);
      view.setFloat32(offset + 8, nz, true);

      view.setFloat32(offset + 12, va[0], true);
      view.setFloat32(offset + 16, va[1], true);
      view.setFloat32(offset + 20, va[2], true);

      view.setFloat32(offset + 24, vb[0], true);
      view.setFloat32(offset + 28, vb[1], true);
      view.setFloat32(offset + 32, vb[2], true);

      view.setFloat32(offset + 36, vc[0], true);
      view.setFloat32(offset + 40, vc[1], true);
      view.setFloat32(offset + 44, vc[2], true);

      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
  }
  return new Uint8Array(buffer);
}

function dataUrlToUint8Array(dataUrl: string): {bytes: Uint8Array; mimeType: string} | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const bin = atob(match[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return {bytes, mimeType: match[1]};
}

/**
 * Serializador binario glTF 2.0 (.glb) puro sin dependencias externas.
 * Empaqueta vértices, normales, UVs, índices, materiales PBR, texturas incrustadas,
 * esqueletos (skins + JOINTS_0/WEIGHTS_0) y animaciones XAnim v3 completas.
 */
export function exportToGLB(
  meshes: EditableMesh[],
  projectName: string,
  animations: XAnimClip[] = [],
): Uint8Array {
  const visibleMeshes = meshes.filter((m) => m.visible && m.vertices.length > 0 && m.faces.length > 0);

  const binChunks: Uint8Array[] = [];
  let binLength = 0;

  const appendBin = (chunk: Uint8Array): {byteOffset: number; byteLength: number} => {
    const pad = (4 - (binLength % 4)) % 4;
    if (pad > 0) {
      binChunks.push(new Uint8Array(pad));
      binLength += pad;
    }
    const byteOffset = binLength;
    binChunks.push(chunk);
    binLength += chunk.byteLength;
    return {byteOffset, byteLength: chunk.byteLength};
  };

  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const gltfMeshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];
  const rootSceneNodes: number[] = [];
  const skins: Record<string, unknown>[] = [];
  const gltfAnimations: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const images: Record<string, unknown>[] = [];
  const textures: Record<string, unknown>[] = [];

  for (let mIdx = 0; mIdx < visibleMeshes.length; mIdx++) {
    const mesh = visibleMeshes[mIdx];
    const isRigged = Boolean(mesh.bones && mesh.bones.length > 0 && mesh.skinWeights && mesh.skinWeights.length > 0);

    const baseVerts = isRigged ? (mesh.restVertices ?? mesh.vertices) : getTransformedVertices(mesh);
    const {mesh: expMesh, normals: norms} = expandMeshWithCreaseNormals(
      {...mesh, vertices: baseVerts},
      mesh.creaseAngleDeg ?? 180,
    );
    const sourceVerts = expMesh.vertices;

    const posArray = new Float32Array(sourceVerts.length * 3);
    const normArray = new Float32Array(sourceVerts.length * 3);
    const uvArray = new Float32Array(sourceVerts.length * 2);

    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < sourceVerts.length; i++) {
      const [x, y, z] = sourceVerts[i];
      posArray[i * 3] = x;
      posArray[i * 3 + 1] = y;
      posArray[i * 3 + 2] = z;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;

      const [nx, ny, nz] = norms[i] ?? [0, 1, 0];
      normArray[i * 3] = nx;
      normArray[i * 3 + 1] = ny;
      normArray[i * 3 + 2] = nz;

      const [u, v] = expMesh.uvs[i] ?? [0, 0];
      uvArray[i * 2] = u;
      uvArray[i * 2 + 1] = 1 - v;
    }

    const idxArray = new Uint32Array(expMesh.faces.length * 3);
    for (let i = 0; i < expMesh.faces.length; i++) {
      idxArray[i * 3] = expMesh.faces[i][0];
      idxArray[i * 3 + 1] = expMesh.faces[i][1];
      idxArray[i * 3 + 2] = expMesh.faces[i][2];
    }

    const posView = appendBin(new Uint8Array(posArray.buffer));
    const posViewIdx = bufferViews.length;
    bufferViews.push({buffer: 0, byteOffset: posView.byteOffset, byteLength: posView.byteLength, target: 34962});
    const posAccIdx = accessors.length;
    accessors.push({
      bufferView: posViewIdx,
      componentType: 5126,
      count: sourceVerts.length,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });

    const normView = appendBin(new Uint8Array(normArray.buffer));
    const normViewIdx = bufferViews.length;
    bufferViews.push({buffer: 0, byteOffset: normView.byteOffset, byteLength: normView.byteLength, target: 34962});
    const normAccIdx = accessors.length;
    accessors.push({
      bufferView: normViewIdx,
      componentType: 5126,
      count: sourceVerts.length,
      type: 'VEC3',
    });

    const uvView = appendBin(new Uint8Array(uvArray.buffer));
    const uvViewIdx = bufferViews.length;
    bufferViews.push({buffer: 0, byteOffset: uvView.byteOffset, byteLength: uvView.byteLength, target: 34962});
    const uvAccIdx = accessors.length;
    accessors.push({
      bufferView: uvViewIdx,
      componentType: 5126,
      count: sourceVerts.length,
      type: 'VEC2',
    });

    const primitiveAttrs: Record<string, number> = {
      POSITION: posAccIdx,
      NORMAL: normAccIdx,
      TEXCOORD_0: uvAccIdx,
    };

    if (isRigged && expMesh.skinWeights) {
      const jointsArray = new Uint16Array(sourceVerts.length * 4);
      const weightsArray = new Float32Array(sourceVerts.length * 4);
      const maxBoneIdx = Math.max(0, (expMesh.bones?.length ?? 1) - 1);

      for (let i = 0; i < sourceVerts.length; i++) {
        const list = (expMesh.skinWeights[i] ?? [])
          .slice()
          .sort((a, b) => b.weight - a.weight)
          .slice(0, 4);
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          const item = list[k];
          if (item && item.weight > 0) {
            jointsArray[i * 4 + k] = Math.min(maxBoneIdx, Math.max(0, item.boneIndex));
            weightsArray[i * 4 + k] = item.weight;
            sum += item.weight;
          }
        }
        if (sum > 0) {
          for (let k = 0; k < 4; k++) weightsArray[i * 4 + k] /= sum;
        } else {
          jointsArray[i * 4] = 0;
          weightsArray[i * 4] = 1;
        }
      }

      const jView = appendBin(new Uint8Array(jointsArray.buffer));
      const jViewIdx = bufferViews.length;
      bufferViews.push({buffer: 0, byteOffset: jView.byteOffset, byteLength: jView.byteLength, target: 34962});
      const jAccIdx = accessors.length;
      accessors.push({
        bufferView: jViewIdx,
        componentType: 5123, // UNSIGNED_SHORT
        count: sourceVerts.length,
        type: 'VEC4',
      });

      const wView = appendBin(new Uint8Array(weightsArray.buffer));
      const wViewIdx = bufferViews.length;
      bufferViews.push({buffer: 0, byteOffset: wView.byteOffset, byteLength: wView.byteLength, target: 34962});
      const wAccIdx = accessors.length;
      accessors.push({
        bufferView: wViewIdx,
        componentType: 5126, // FLOAT
        count: sourceVerts.length,
        type: 'VEC4',
      });

      primitiveAttrs.JOINTS_0 = jAccIdx;
      primitiveAttrs.WEIGHTS_0 = wAccIdx;
    }

    const idxView = appendBin(new Uint8Array(idxArray.buffer));
    const idxViewIdx = bufferViews.length;
    bufferViews.push({buffer: 0, byteOffset: idxView.byteOffset, byteLength: idxView.byteLength, target: 34963});
    const idxAccIdx = accessors.length;
    accessors.push({
      bufferView: idxViewIdx,
      componentType: 5125,
      count: idxArray.length,
      type: 'SCALAR',
    });

    const hex = mesh.material.color.replace('#', '');
    const r = parseInt(hex.slice(0, 2) || '80', 16) / 255;
    const g = parseInt(hex.slice(2, 4) || '80', 16) / 255;
    const b = parseInt(hex.slice(4, 6) || '80', 16) / 255;

    const pbr: Record<string, unknown> = {
      baseColorFactor: [r, g, b, 1],
      roughnessFactor: mesh.material.roughness,
      metallicFactor: mesh.material.metalness,
    };

    if (mesh.material.textureDataUrl) {
      const texBin = dataUrlToUint8Array(mesh.material.textureDataUrl);
      if (texBin) {
        const imgSlice = appendBin(texBin.bytes);
        const imgViewIdx = bufferViews.length;
        bufferViews.push({buffer: 0, byteOffset: imgSlice.byteOffset, byteLength: imgSlice.byteLength});
        const imgIdx = images.length;
        images.push({
          bufferView: imgViewIdx,
          mimeType: texBin.mimeType,
        });
        const texIdx = textures.length;
        textures.push({source: imgIdx});
        pbr.baseColorTexture = {index: texIdx};
        pbr.baseColorFactor = [1, 1, 1, 1];
      }
    }

    const matDef: Record<string, unknown> = {
      name: `${mesh.name}_mat`,
      pbrMetallicRoughness: pbr,
      doubleSided: true,
    };

    if (mesh.material.normalTextureDataUrl) {
      const normBin = dataUrlToUint8Array(mesh.material.normalTextureDataUrl);
      if (normBin) {
        const imgSlice = appendBin(normBin.bytes);
        const imgViewIdx = bufferViews.length;
        bufferViews.push({buffer: 0, byteOffset: imgSlice.byteOffset, byteLength: imgSlice.byteLength});
        const imgIdx = images.length;
        images.push({
          bufferView: imgViewIdx,
          mimeType: normBin.mimeType,
        });
        const texIdx = textures.length;
        textures.push({source: imgIdx});
        matDef.normalTexture = {
          index: texIdx,
          scale: mesh.material.normalScale ?? 0.85,
        };
      }
    }

    const matIdx = materials.length;
    materials.push(matDef);

    const gltfMeshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: mesh.name,
      primitives: [
        {
          attributes: primitiveAttrs,
          indices: idxAccIdx,
          material: matIdx,
        },
      ],
    });

    if (isRigged && mesh.bones) {
      const bones = mesh.bones;
      const jointNodeIndices: number[] = [];
      const ibmArray = new Float32Array(bones.length * 16);
      const bindMats = bones.map((bone) => new THREE.Matrix4().fromArray(bone.bindMatrix));
      const invParentMat = new THREE.Matrix4();
      const localMat = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();

      // Pre-reservar índices de nodos para huesos
      const firstBoneNodeIdx = nodes.length;
      for (let bi = 0; bi < bones.length; bi++) {
        jointNodeIndices.push(firstBoneNodeIdx + bi);
        nodes.push({});
      }

      const rootBoneNodeIndices: number[] = [];
      const childrenByBone: number[][] = bones.map(() => []);
      bones.forEach((bone, bi) => {
        if (bone.parentIndex >= 0 && childrenByBone[bone.parentIndex]) {
          childrenByBone[bone.parentIndex].push(firstBoneNodeIdx + bi);
        } else {
          rootBoneNodeIndices.push(firstBoneNodeIdx + bi);
        }
      });

      for (let bi = 0; bi < bones.length; bi++) {
        const bone = bones[bi];
        const worldBind = bindMats[bi];
        const invBind = new THREE.Matrix4().copy(worldBind).invert();
        ibmArray.set(invBind.elements, bi * 16);

        if (bone.parentIndex >= 0 && bindMats[bone.parentIndex]) {
          invParentMat.copy(bindMats[bone.parentIndex]).invert();
          localMat.multiplyMatrices(invParentMat, worldBind);
        } else {
          localMat.copy(worldBind);
        }
        localMat.decompose(pos, quat, scl);

        const nodeObj: Record<string, unknown> = {
          name: bone.name,
          translation: [pos.x, pos.y, pos.z],
          rotation: [quat.x, quat.y, quat.z, quat.w],
          scale: [scl.x, scl.y, scl.z],
        };
        if (childrenByBone[bi].length > 0) {
          nodeObj.children = childrenByBone[bi];
        }
        nodes[firstBoneNodeIdx + bi] = nodeObj;
      }

      const ibmView = appendBin(new Uint8Array(ibmArray.buffer));
      const ibmViewIdx = bufferViews.length;
      bufferViews.push({buffer: 0, byteOffset: ibmView.byteOffset, byteLength: ibmView.byteLength});
      const ibmAccIdx = accessors.length;
      accessors.push({
        bufferView: ibmViewIdx,
        componentType: 5126, // FLOAT
        count: bones.length,
        type: 'MAT4',
      });

      const skinIdx = skins.length;
      skins.push({
        name: `${mesh.name}_skeleton`,
        joints: jointNodeIndices,
        inverseBindMatrices: ibmAccIdx,
        skeleton: rootBoneNodeIndices[0] ?? jointNodeIndices[0],
      });

      const meshNodeIdx = nodes.length;
      nodes.push({
        name: mesh.name,
        mesh: gltfMeshIdx,
        skin: skinIdx,
      });

      // Contenedor raíz para aplicar posición/escala del modelo al conjunto malla+esqueleto
      const wrapQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(mesh.rotation[0], mesh.rotation[1], mesh.rotation[2], 'XYZ'),
      );
      const wrapperNodeIdx = nodes.length;
      nodes.push({
        name: `${mesh.name}_rig_root`,
        translation: [...mesh.position],
        rotation: [wrapQuat.x, wrapQuat.y, wrapQuat.z, wrapQuat.w],
        scale: [...mesh.scale],
        children: [meshNodeIdx, ...rootBoneNodeIndices],
      });
      rootSceneNodes.push(wrapperNodeIdx);

      // Exportar clips XAnim v3 compatibles con los huesos de este XModel
      const coordScale = mesh.importScale ?? 1;
      const order = bones.map((_, i) => i).sort((a, b) => bones[a].parentIndex - bones[b].parentIndex);

      for (const clip of animations) {
        if (clip.frames.length === 0) continue;
        const partMap = new Map<string, number>();
        clip.parts.forEach((pName, idx) => {
          if (pName) partMap.set(pName.toLowerCase(), idx);
        });
        const anyMatched = bones.some((bn) => partMap.has(bn.name.toLowerCase()));
        if (!anyMatched) continue;

        const numFrames = clip.frames.length;
        const times = new Float32Array(numFrames);
        for (let f = 0; f < numFrames; f++) {
          times[f] = f / Math.max(1, clip.frameRate);
        }

        const timeView = appendBin(new Uint8Array(times.buffer));
        const timeViewIdx = bufferViews.length;
        bufferViews.push({buffer: 0, byteOffset: timeView.byteOffset, byteLength: timeView.byteLength});
        const timeAccIdx = accessors.length;
        accessors.push({
          bufferView: timeViewIdx,
          componentType: 5126,
          count: numFrames,
          type: 'SCALAR',
          min: [0],
          max: [times[numFrames - 1]],
        });

        const transPerBone = bones.map(() => new Float32Array(numFrames * 3));
        const rotPerBone = bones.map(() => new Float32Array(numFrames * 4));
        const sclPerBone = bones.map(() => new Float32Array(numFrames * 3));

        const animWorlds = bones.map(() => new THREE.Matrix4());
        const deltas = bones.map(() => new THREE.Matrix4());
        const tmpMat = new THREE.Matrix4();
        const tmpInv = new THREE.Matrix4();
        const tmpPos = new THREE.Vector3();
        const tmpQuat = new THREE.Quaternion();
        const tmpScl = new THREE.Vector3();

        for (let f = 0; f < numFrames; f++) {
          const frame = clip.frames[f];
          for (const bi of order) {
            const bone = bones[bi];
            const partIdx = partMap.get(bone.name.toLowerCase());
            const pose = partIdx !== undefined ? frame.parts[partIdx] : undefined;

            if (pose) {
              tmpMat.fromArray(pose.matrix);
              tmpMat.decompose(tmpPos, tmpQuat, tmpScl);
              tmpPos.multiplyScalar(coordScale);
              animWorlds[bi].compose(tmpPos, tmpQuat, tmpScl);
            } else if (bone.parentIndex >= 0 && deltas[bone.parentIndex]) {
              animWorlds[bi].multiplyMatrices(deltas[bone.parentIndex], bindMats[bi]);
            } else {
              animWorlds[bi].copy(bindMats[bi]);
            }

            tmpInv.copy(bindMats[bi]).invert();
            deltas[bi].multiplyMatrices(animWorlds[bi], tmpInv);

            if (bone.parentIndex >= 0 && animWorlds[bone.parentIndex]) {
              tmpInv.copy(animWorlds[bone.parentIndex]).invert();
              tmpMat.multiplyMatrices(tmpInv, animWorlds[bi]);
            } else {
              tmpMat.copy(animWorlds[bi]);
            }
            tmpMat.decompose(tmpPos, tmpQuat, tmpScl);

            // Continuidad de hemisferio para interpolación sin saltos
            if (f > 0) {
              const prevDot =
                rotPerBone[bi][(f - 1) * 4] * tmpQuat.x +
                rotPerBone[bi][(f - 1) * 4 + 1] * tmpQuat.y +
                rotPerBone[bi][(f - 1) * 4 + 2] * tmpQuat.z +
                rotPerBone[bi][(f - 1) * 4 + 3] * tmpQuat.w;
              if (prevDot < 0) {
                tmpQuat.x = -tmpQuat.x;
                tmpQuat.y = -tmpQuat.y;
                tmpQuat.z = -tmpQuat.z;
                tmpQuat.w = -tmpQuat.w;
              }
            }

            transPerBone[bi][f * 3] = tmpPos.x;
            transPerBone[bi][f * 3 + 1] = tmpPos.y;
            transPerBone[bi][f * 3 + 2] = tmpPos.z;

            rotPerBone[bi][f * 4] = tmpQuat.x;
            rotPerBone[bi][f * 4 + 1] = tmpQuat.y;
            rotPerBone[bi][f * 4 + 2] = tmpQuat.z;
            rotPerBone[bi][f * 4 + 3] = tmpQuat.w;

            sclPerBone[bi][f * 3] = tmpScl.x;
            sclPerBone[bi][f * 3 + 1] = tmpScl.y;
            sclPerBone[bi][f * 3 + 2] = tmpScl.z;
          }
        }

        const samplers: Record<string, unknown>[] = [];
        const channels: Record<string, unknown>[] = [];

        for (let bi = 0; bi < bones.length; bi++) {
          const targetNode = jointNodeIndices[bi];

          const tView = appendBin(new Uint8Array(transPerBone[bi].buffer));
          const tViewIdx = bufferViews.length;
          bufferViews.push({buffer: 0, byteOffset: tView.byteOffset, byteLength: tView.byteLength});
          const tAccIdx = accessors.length;
          accessors.push({
            bufferView: tViewIdx,
            componentType: 5126,
            count: numFrames,
            type: 'VEC3',
          });
          const tSamplerIdx = samplers.length;
          samplers.push({input: timeAccIdx, output: tAccIdx, interpolation: 'LINEAR'});
          channels.push({sampler: tSamplerIdx, target: {node: targetNode, path: 'translation'}});

          const rView = appendBin(new Uint8Array(rotPerBone[bi].buffer));
          const rViewIdx = bufferViews.length;
          bufferViews.push({buffer: 0, byteOffset: rView.byteOffset, byteLength: rView.byteLength});
          const rAccIdx = accessors.length;
          accessors.push({
            bufferView: rViewIdx,
            componentType: 5126,
            count: numFrames,
            type: 'VEC4',
          });
          const rSamplerIdx = samplers.length;
          samplers.push({input: timeAccIdx, output: rAccIdx, interpolation: 'LINEAR'});
          channels.push({sampler: rSamplerIdx, target: {node: targetNode, path: 'rotation'}});

          const sView = appendBin(new Uint8Array(sclPerBone[bi].buffer));
          const sViewIdx = bufferViews.length;
          bufferViews.push({buffer: 0, byteOffset: sView.byteOffset, byteLength: sView.byteLength});
          const sAccIdx = accessors.length;
          accessors.push({
            bufferView: sViewIdx,
            componentType: 5126,
            count: numFrames,
            type: 'VEC3',
          });
          const sSamplerIdx = samplers.length;
          samplers.push({input: timeAccIdx, output: sAccIdx, interpolation: 'LINEAR'});
          channels.push({sampler: sSamplerIdx, target: {node: targetNode, path: 'scale'}});
        }

        gltfAnimations.push({
          name: clip.name,
          samplers,
          channels,
        });
      }
    } else {
      const meshNodeIdx = nodes.length;
      nodes.push({
        name: mesh.name,
        mesh: gltfMeshIdx,
      });
      rootSceneNodes.push(meshNodeIdx);
    }
  }

  // Pad final bin chunk to 4 bytes
  const finalPad = (4 - (binLength % 4)) % 4;
  if (finalPad > 0) {
    binChunks.push(new Uint8Array(finalPad));
    binLength += finalPad;
  }

  const gltfJson: Record<string, unknown> = {
    asset: {
      version: '2.0',
      generator: `MICRO3D STUDIO (${projectName})`,
    },
    scene: 0,
    scenes: [{name: projectName, nodes: rootSceneNodes}],
    nodes,
    meshes: gltfMeshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{byteLength: binLength}],
  };

  if (skins.length > 0) gltfJson.skins = skins;
  if (gltfAnimations.length > 0) gltfJson.animations = gltfAnimations;
  if (images.length > 0) {
    gltfJson.images = images;
    gltfJson.textures = textures;
  }

  const encoder = new TextEncoder();
  const rawJsonBytes = encoder.encode(JSON.stringify(gltfJson));
  const jsonPad = (4 - (rawJsonBytes.length % 4)) % 4;
  const jsonChunkLen = rawJsonBytes.length + jsonPad;
  const jsonChunk = new Uint8Array(jsonChunkLen);
  jsonChunk.set(rawJsonBytes);
  for (let i = rawJsonBytes.length; i < jsonChunkLen; i++) {
    jsonChunk[i] = 0x20; // space padding required by glTF 2.0 spec
  }

  const totalLength = 12 + 8 + jsonChunkLen + 8 + binLength;
  const glb = new Uint8Array(totalLength);
  const view = new DataView(glb.buffer);

  // Header
  view.setUint32(0, 0x46546c67, true); // 'glTF'
  view.setUint32(4, 2, true); // version 2
  view.setUint32(8, totalLength, true);

  // JSON Chunk
  view.setUint32(12, jsonChunkLen, true);
  view.setUint32(16, 0x4e4f534a, true); // 'JSON'
  glb.set(jsonChunk, 20);

  // BIN Chunk
  const binHeaderOffset = 20 + jsonChunkLen;
  view.setUint32(binHeaderOffset, binLength, true);
  view.setUint32(binHeaderOffset + 4, 0x004e4942, true); // 'BIN\0'

  let writePtr = binHeaderOffset + 8;
  for (const chunk of binChunks) {
    glb.set(chunk, writePtr);
    writePtr += chunk.byteLength;
  }

  return glb;
}

export async function convertDataUrlToBMP(dataUrl: string): Promise<Uint8Array> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo leer la textura para exportar a BMP.'));
    el.src = dataUrl;
  });

  const w = Math.min(img.width, 1024);
  const h = Math.min(img.height, 1024);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contexto 2D no disponible.');
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;

  const rowSize = Math.floor((24 * w + 31) / 32) * 4;
  const pixelArraySize = rowSize * h;
  const fileSize = 54 + pixelArraySize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // BITMAPFILEHEADER
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, w, true);
  view.setInt32(22, h, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelArraySize, true);

  for (let y = 0; y < h; y++) {
    const srcY = h - 1 - y; // BMP bottom-up
    const rowOffset = 54 + y * rowSize;
    for (let x = 0; x < w; x++) {
      const idx = (srcY * w + x) * 4;
      const pOffset = rowOffset + x * 3;
      view.setUint8(pOffset, pixels[idx + 2]); // B
      view.setUint8(pOffset + 1, pixels[idx + 1]); // G
      view.setUint8(pOffset + 2, pixels[idx]); // R
    }
  }

  return new Uint8Array(buffer);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

interface GltfJsonDoc {
  nodes?: Array<{
    mesh?: number;
    matrix?: number[];
    translation?: number[];
    rotation?: number[];
    scale?: number[];
  }>;
  meshes?: Array<{
    name?: string;
    primitives?: Array<{
      attributes?: Record<string, number>;
      indices?: number;
      material?: number;
    }>;
  }>;
  accessors?: Array<{
    bufferView?: number;
    byteOffset?: number;
    componentType: number;
    count: number;
    type: string;
  }>;
  bufferViews?: Array<{
    buffer?: number;
    byteOffset?: number;
    byteLength: number;
    byteStride?: number;
  }>;
  materials?: Array<{
    pbrMetallicRoughness?: {
      baseColorFactor?: number[];
      roughnessFactor?: number;
      metallicFactor?: number;
      baseColorTexture?: {index: number};
    };
  }>;
  textures?: Array<{source?: number}>;
  images?: Array<{bufferView?: number; mimeType?: string; uri?: string}>;
}

export function parseGLBBuffer(fileName: string, buffer: ArrayBuffer): EditableMesh {
  if (buffer.byteLength < 20) {
    throw new Error('Archivo GLB demasiado pequeño o corrupto.');
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Cabecera GLB inválida (no es glTF 2.0 binario).');
  }

  let ptr = 12;
  let gltf: GltfJsonDoc | null = null;
  let binBytes: Uint8Array | null = null;

  while (ptr + 8 <= buffer.byteLength) {
    const chunkLen = view.getUint32(ptr, true);
    const chunkType = view.getUint32(ptr + 4, true);
    const dataStart = ptr + 8;
    const dataEnd = Math.min(buffer.byteLength, dataStart + chunkLen);
    if (chunkType === 0x4e4f534a) {
      const jsonText = new TextDecoder().decode(new Uint8Array(buffer, dataStart, dataEnd - dataStart));
      gltf = JSON.parse(jsonText) as GltfJsonDoc;
    } else if (chunkType === 0x004e4942) {
      binBytes = new Uint8Array(buffer, dataStart, dataEnd - dataStart);
    }
    ptr = dataStart + chunkLen;
  }

  if (!gltf || !gltf.meshes || gltf.meshes.length === 0 || !binBytes) {
    throw new Error('El GLB no contiene geometría o bloque BIN válido.');
  }

  const binView = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);
  const accessors = gltf.accessors ?? [];
  const bufferViews = gltf.bufferViews ?? [];

  const readScalar = (accIdx: number): number[] => {
    const acc = accessors[accIdx];
    if (!acc || acc.bufferView === undefined) return [];
    const bv = bufferViews[acc.bufferView];
    if (!bv) return [];
    const baseOff = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const elemSize = acc.componentType === 5121 ? 1 : acc.componentType === 5123 ? 2 : 4;
    const stride = bv.byteStride || elemSize;
    const out: number[] = new Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      const off = baseOff + i * stride;
      if (acc.componentType === 5121) out[i] = binView.getUint8(off);
      else if (acc.componentType === 5123) out[i] = binView.getUint16(off, true);
      else out[i] = binView.getUint32(off, true);
    }
    return out;
  };

  const readVec = (accIdx: number, comps: number): number[][] => {
    const acc = accessors[accIdx];
    if (!acc || acc.bufferView === undefined) return [];
    const bv = bufferViews[acc.bufferView];
    if (!bv) return [];
    const baseOff = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const compSize = acc.componentType === 5126 ? 4 : acc.componentType === 5123 ? 2 : 1;
    const stride = bv.byteStride || comps * compSize;
    const out: number[][] = new Array(acc.count);
    for (let i = 0; i < acc.count; i++) {
      const off = baseOff + i * stride;
      const vec: number[] = new Array(comps);
      for (let c = 0; c < comps; c++) {
        const cOff = off + c * compSize;
        if (acc.componentType === 5126) vec[c] = binView.getFloat32(cOff, true);
        else if (acc.componentType === 5123) vec[c] = binView.getUint16(cOff, true) / 65535;
        else vec[c] = binView.getUint8(cOff) / 255;
      }
      out[i] = vec;
    }
    return out;
  };

  // Mapa opcional de transformaciones por índice de malla
  const nodeMatrixByMesh = new Map<number, THREE.Matrix4>();
  for (const node of gltf.nodes ?? []) {
    if (node.mesh === undefined) continue;
    const mat = new THREE.Matrix4();
    if (node.matrix && node.matrix.length === 16) {
      mat.fromArray(node.matrix);
    } else {
      const pos = new THREE.Vector3(...(node.translation ?? [0, 0, 0]));
      const quat = new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1]));
      const scl = new THREE.Vector3(...(node.scale ?? [1, 1, 1]));
      mat.compose(pos, quat, scl);
    }
    nodeMatrixByMesh.set(node.mesh, mat);
  }

  const vertices: Vec3[] = [];
  const uvs: Vec2[] = [];
  const faces: TriFace[] = [];
  let chosenMaterialIdx: number | undefined;

  for (let mIdx = 0; mIdx < gltf.meshes.length; mIdx++) {
    const gMesh = gltf.meshes[mIdx];
    const nodeMat = nodeMatrixByMesh.get(mIdx);
    for (const prim of gMesh.primitives ?? []) {
      const posAcc = prim.attributes?.POSITION;
      if (posAcc === undefined) continue;
      if (chosenMaterialIdx === undefined && prim.material !== undefined) {
        chosenMaterialIdx = prim.material;
      }

      const rawPos = readVec(posAcc, 3);
      const uvAcc = prim.attributes?.TEXCOORD_0;
      const rawUv = uvAcc !== undefined ? readVec(uvAcc, 2) : [];
      const baseVertex = vertices.length;

      const tmpV = new THREE.Vector3();
      for (let i = 0; i < rawPos.length; i++) {
        tmpV.set(rawPos[i][0], rawPos[i][1], rawPos[i][2]);
        if (nodeMat) tmpV.applyMatrix4(nodeMat);
        vertices.push([tmpV.x, tmpV.y, tmpV.z]);
        const uv = rawUv[i];
        uvs.push(uv ? [uv[0], 1 - uv[1]] : [0, 0]);
      }

      if (prim.indices !== undefined) {
        const idxList = readScalar(prim.indices);
        for (let i = 0; i + 2 < idxList.length; i += 3) {
          faces.push([
            baseVertex + idxList[i],
            baseVertex + idxList[i + 1],
            baseVertex + idxList[i + 2],
          ]);
        }
      } else {
        for (let i = 0; i + 2 < rawPos.length; i += 3) {
          faces.push([baseVertex + i, baseVertex + i + 1, baseVertex + i + 2]);
        }
      }
    }
  }

  let textureDataUrl: string | undefined;
  let textureName: string | undefined;
  let color = '#CBD5E1';
  let roughness = 0.65;
  let metalness = 0.12;

  if (chosenMaterialIdx !== undefined && gltf.materials?.[chosenMaterialIdx]) {
    const pbr = gltf.materials[chosenMaterialIdx].pbrMetallicRoughness;
    if (pbr?.baseColorFactor && pbr.baseColorFactor.length >= 3) {
      const toHex = (n: number) =>
        Math.max(0, Math.min(255, Math.round(n * 255)))
          .toString(16)
          .padStart(2, '0');
      color = `#${toHex(pbr.baseColorFactor[0])}${toHex(pbr.baseColorFactor[1])}${toHex(pbr.baseColorFactor[2])}`;
    }
    if (typeof pbr?.roughnessFactor === 'number') roughness = pbr.roughnessFactor;
    if (typeof pbr?.metallicFactor === 'number') metalness = pbr.metallicFactor;

    const texIdx = pbr?.baseColorTexture?.index;
    const imgIdx = texIdx !== undefined ? gltf.textures?.[texIdx]?.source : undefined;
    const imgDef = imgIdx !== undefined ? gltf.images?.[imgIdx] : undefined;
    if (imgDef) {
      if (imgDef.uri && imgDef.uri.startsWith('data:image/')) {
        textureDataUrl = imgDef.uri;
        textureName = `${fileName}_tex.png`;
      } else if (imgDef.bufferView !== undefined && bufferViews[imgDef.bufferView]) {
        const bv = bufferViews[imgDef.bufferView];
        const slice = binBytes.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
        const mime = imgDef.mimeType || 'image/png';
        textureDataUrl = `data:${mime};base64,${uint8ToBase64(slice)}`;
        textureName = `${fileName}_pbr.${mime.includes('jpeg') ? 'jpg' : 'png'}`;
      }
    }
  }

  const baseName = fileName.replace(/\.[^/.]+$/, '');
  const mesh: EditableMesh = {
    id: createId('mesh'),
    name: baseName,
    vertices,
    uvs,
    faces,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    sourceFormat: 'GLB (glTF 2.0)',
    material: {
      ...defaultMaterial(color),
      roughness,
      metalness,
      uvProjection: 'planar',
      textureDataUrl,
      textureName,
    },
  };

  return uvs.some((u) => u[0] !== 0 || u[1] !== 0) ? mesh : applyUVProjection(mesh, 'cubic');
}

/**
 * Importador de mallas GLB, XMODEL / XMODEL_EXPORT v5, OBJ, PLY (ASCII) y STL (ASCII / Binario) hacia EditableMesh.
 */
export function parseImportedModel(fileName: string, buffer: ArrayBuffer): EditableMesh {
  const lower = fileName.toLowerCase();
  const baseName = fileName.replace(/\.[^/.]+$/, '');

  if (lower.endsWith('.glb') || (buffer.byteLength >= 4 && new DataView(buffer).getUint32(0, true) === 0x46546c67)) {
    return parseGLBBuffer(fileName, buffer);
  }

  if (lower.endsWith('.xmodel_export') || lower.endsWith('.xmodel')) {
    return parseXModelExport(fileName, buffer);
  }

  const headPreview = new TextDecoder().decode(buffer.slice(0, Math.min(300, buffer.byteLength)));
  if (/(?:^|\s)(?:MODEL|XMODEL_EXPORT)\s+(?:\/\/[^\n]*\s+)*VERSION\s+[567]/i.test(headPreview)) {
    return parseXModelExport(fileName, buffer);
  }

  if (lower.endsWith('.obj')) {
    const text = new TextDecoder().decode(buffer);
    const vertices: Vec3[] = [];
    const uvs: Vec2[] = [];
    const faces: TriFace[] = [];

    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const parts = line.split(/\s+/);
      if (parts[0] === 'v' && parts.length >= 4) {
        vertices.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
      } else if (parts[0] === 'vt' && parts.length >= 3) {
        uvs.push([parseFloat(parts[1]), parseFloat(parts[2])]);
      } else if (parts[0] === 'f' && parts.length >= 4) {
        const indices = parts.slice(1).map((token) => {
          const vIdx = parseInt(token.split('/')[0], 10);
          return vIdx < 0 ? vertices.length + vIdx : vIdx - 1;
        });
        for (let i = 1; i + 1 < indices.length; i++) {
          faces.push([indices[0], indices[i], indices[i + 1]]);
        }
      }
    }

    const mesh: EditableMesh = {
      id: createId('mesh'),
      name: baseName,
      vertices,
      uvs: vertices.map((_, i) => uvs[i] ?? [0, 0]),
      faces,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      material: defaultMaterial(),
    };
    return uvs.length === vertices.length ? mesh : applyUVProjection(mesh, 'cubic');
  }

  if (lower.endsWith('.ply')) {
    const text = new TextDecoder().decode(buffer);
    const lines = text.split(/\r?\n/);
    let vertexCount = 0;
    let faceCount = 0;
    let headerEnd = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('element vertex ')) vertexCount = parseInt(line.split(/\s+/)[2], 10);
      if (line.startsWith('element face ')) faceCount = parseInt(line.split(/\s+/)[2], 10);
      if (line === 'end_header') {
        headerEnd = i + 1;
        break;
      }
    }

    const vertices: Vec3[] = [];
    const faces: TriFace[] = [];
    for (let i = 0; i < vertexCount && headerEnd + i < lines.length; i++) {
      const p = lines[headerEnd + i].trim().split(/\s+/);
      if (p.length >= 3) {
        vertices.push([parseFloat(p[0]), parseFloat(p[1]), parseFloat(p[2])]);
      }
    }
    for (let i = 0; i < faceCount && headerEnd + vertexCount + i < lines.length; i++) {
      const p = lines[headerEnd + vertexCount + i].trim().split(/\s+/);
      const count = parseInt(p[0], 10);
      if (count >= 3 && p.length >= count + 1) {
        const idx = p.slice(1, 1 + count).map((n) => parseInt(n, 10));
        for (let k = 1; k + 1 < idx.length; k++) {
          faces.push([idx[0], idx[k], idx[k + 1]]);
        }
      }
    }

    return applyUVProjection(
      {
        id: createId('mesh'),
        name: baseName,
        vertices,
        uvs: vertices.map(() => [0, 0]),
        faces,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        visible: true,
        material: defaultMaterial(),
      },
      'cubic',
    );
  }

  // STL (ASCII o Binario)
  const textHead = new TextDecoder().decode(buffer.slice(0, Math.min(256, buffer.byteLength)));
  const vertices: Vec3[] = [];
  const faces: TriFace[] = [];

  if (textHead.trimStart().startsWith('solid') && textHead.includes('facet')) {
    const text = new TextDecoder().decode(buffer);
    const matches = text.matchAll(/vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g);
    let idx = 0;
    for (const m of matches) {
      vertices.push([parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])]);
      idx++;
      if (idx % 3 === 0) {
        faces.push([idx - 3, idx - 2, idx - 1]);
      }
    }
  } else {
    const view = new DataView(buffer);
    const triCount = buffer.byteLength >= 84 ? view.getUint32(80, true) : 0;
    let offset = 84;
    for (let t = 0; t < triCount && offset + 50 <= buffer.byteLength; t++) {
      const base = vertices.length;
      vertices.push(
        [view.getFloat32(offset + 12, true), view.getFloat32(offset + 16, true), view.getFloat32(offset + 20, true)],
        [view.getFloat32(offset + 24, true), view.getFloat32(offset + 28, true), view.getFloat32(offset + 32, true)],
        [view.getFloat32(offset + 36, true), view.getFloat32(offset + 40, true), view.getFloat32(offset + 44, true)],
      );
      faces.push([base, base + 1, base + 2]);
      offset += 50;
    }
  }

  return applyUVProjection(
    {
      id: createId('mesh'),
      name: baseName,
      vertices,
      uvs: vertices.map(() => [0, 0]),
      faces,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      material: defaultMaterial(),
    },
    'cubic',
  );
}
