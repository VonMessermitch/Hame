import * as THREE from 'three';
import type {
  BoneWeight,
  EditableMesh,
  SkeletonBone,
  TriFace,
  Vec2,
  Vec3,
  XAnimBonePose,
  XAnimClip,
  XAnimFrame,
  XAnimNotetrack,
} from '../types/studio';
import {
  applyUVProjection,
  computeBounds,
  computeCornerNormalsWithCrease,
  createId,
  defaultMaterial,
} from './meshEngine';

interface Token {
  value: string;
  quoted: boolean;
}

/**
 * Tokenizador para formatos ASCII de Call of Duty (XMODEL_EXPORT / XANIM_EXPORT).
 * Ignora comentarios // y conserva literales entre comillas como un solo token.
 */
function tokenizeCodAscii(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = text.length;

  while (i < len) {
    const ch = text[i];

    // Espacios en blanco
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    // Comentarios // hasta fin de línea
    if (ch === '/' && i + 1 < len && text[i + 1] === '/') {
      i += 2;
      while (i < len && text[i] !== '\n') i++;
      continue;
    }

    // Cadena entre comillas
    if (ch === '"') {
      i++;
      let str = '';
      while (i < len && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < len) {
          str += text[i + 1];
          i += 2;
        } else {
          str += text[i];
          i++;
        }
      }
      if (i < len && text[i] === '"') i++;
      tokens.push({value: str, quoted: true});
      continue;
    }

    // Token normal
    let word = '';
    while (i < len) {
      const c = text[i];
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n' || c === '"') break;
      if (c === '/' && i + 1 < len && text[i + 1] === '/') break;
      word += c;
      i++;
    }
    if (word.length > 0) {
      tokens.push({value: word, quoted: false});
    }
  }

  return tokens;
}

function isBinaryBuffer(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer, 0, Math.min(512, buffer.byteLength));
  let nonPrintable = 0;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0) return true;
    if (b < 9 || (b > 13 && b < 32)) nonPrintable++;
  }
  return nonPrintable > 8;
}

/**
 * Convierte coordenadas de CoD/Maya (Z-up) a espacio del visor (Y-up).
 * (X, Y, Z)_cod -> (X, Z, -Y)_studio  [det = +1]
 */
function codVecToStudio(x: number, y: number, z: number, scale = 1): Vec3 {
  return [x * scale, z * scale, -y * scale];
}

/**
 * Convierte base ortogonal (X, Y, Z) y traslación OFFSET de CoD (Z-up) a matriz 4x4 column-major en Studio (Y-up).
 * M_studio = C * M_cod * C^T
 */
function codBasisToStudioMatrix4(
  offset: Vec3,
  xAxis: Vec3,
  yAxis: Vec3,
  zAxis: Vec3,
  coordScale: number,
): number[] {
  const [tx, ty, tz] = codVecToStudio(offset[0], offset[1], offset[2], coordScale);
  const cx = codVecToStudio(xAxis[0], xAxis[1], xAxis[2], 1);
  const cy = codVecToStudio(yAxis[0], yAxis[1], yAxis[2], 1);
  const cz = codVecToStudio(zAxis[0], zAxis[1], zAxis[2], 1);

  // Column 0 = C * X_cod
  // Column 1 = C * Z_cod
  // Column 2 = -C * Y_cod
  const m = new THREE.Matrix4();
  m.set(
    cx[0], cz[0], -cy[0], tx,
    cx[1], cz[1], -cy[1], ty,
    cx[2], cz[2], -cy[2], tz,
    0, 0, 0, 1,
  );
  return Array.from(m.elements);
}

/**
 * Parsea un archivo Call of Duty XMODEL_EXPORT (v5 de CoD1/UO y v6 compatible).
 */
export function parseXModelExport(fileName: string, buffer: ArrayBuffer): EditableMesh {
  if (isBinaryBuffer(buffer)) {
    throw new Error(
      'Este archivo parece ser un XModel binario compilado (pak0/iwd). MICRO3D STUDIO lee archivos fuente ASCII XMODEL_EXPORT v5 (cabecera "MODEL / VERSION 5"). Puedes convertirlo con XModelExporter o cargar la muestra CoD1 integrada.',
    );
  }

  const text = new TextDecoder().decode(buffer);
  const tokens = tokenizeCodAscii(text);
  let cursor = 0;

  const peek = (offset = 0): Token | undefined => tokens[cursor + offset];
  const next = (): Token | undefined => tokens[cursor++];
  const nextNum = (): number => {
    const t = next();
    const v = t ? parseFloat(t.value) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  const nextInt = (): number => {
    const t = next();
    const v = t ? parseInt(t.value, 10) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  const upper = (t: Token | undefined): string => (t ? t.value.toUpperCase() : '');

  let version = 5;
  let hasModelKeyword = false;

  const bones: SkeletonBone[] = [];
  const rawVertices: Vec3[] = [];
  const rawWeights: BoneWeight[][] = [];
  const materialNames: string[] = [];
  let materialTint: string | null = null;

  interface CornerFaceData {
    verts: [number, number, number];
    uvs: [Vec2, Vec2, Vec2];
    hasUv: boolean;
  }
  const rawFaces: CornerFaceData[] = [];

  while (cursor < tokens.length) {
    const tok = next();
    if (!tok) break;
    const kw = tok.value.toUpperCase();

    if (kw === 'MODEL' || kw === 'XMODEL_EXPORT') {
      hasModelKeyword = true;
      continue;
    }

    if (kw === 'VERSION') {
      version = nextInt();
      if (version !== 5 && version !== 6 && version !== 7) {
        throw new Error(`Versión XMODEL_EXPORT v${version} no soportada (se esperaba VERSION 5 o 6).`);
      }
      continue;
    }

    if (kw === 'NUMBONES') {
      const numBones = nextInt();
      // 1) Tabla de jerarquía: BONE idx parent "name"
      for (let b = 0; b < numBones && cursor < tokens.length; b++) {
        if (upper(peek()) === 'BONE') {
          next();
          const idx = nextInt();
          const parentIdx = nextInt();
          const nameTok = next();
          bones[idx] = {
            index: idx,
            parentIndex: parentIdx,
            name: nameTok ? nameTok.value : `bone_${idx}`,
            bindPosition: [0, 0, 0],
            bindScale: [1, 1, 1],
            bindMatrix: Array.from(new THREE.Matrix4().identity().elements),
          };
        }
      }

      // 2) Matrices de pose base por hueso: BONE idx, OFFSET, [SCALE], X, Y, Z
      for (let b = 0; b < numBones && cursor < tokens.length; b++) {
        if (upper(peek()) !== 'BONE') break;
        next();
        const boneIdx = nextInt();
        let offset: Vec3 = [0, 0, 0];
        let scale: Vec3 = [1, 1, 1];
        let xAxis: Vec3 = [1, 0, 0];
        let yAxis: Vec3 = [0, 1, 0];
        let zAxis: Vec3 = [0, 0, 1];

        while (cursor < tokens.length) {
          const sub = upper(peek());
          if (
            sub === 'BONE' ||
            sub === 'NUMVERTS' ||
            sub === 'NUMVERTS32' ||
            sub === 'NUMFACES' ||
            sub === 'NUMOBJECTS'
          ) {
            break;
          }
          next();
          if (sub === 'OFFSET') {
            offset = [nextNum(), nextNum(), nextNum()];
          } else if (sub === 'SCALE') {
            scale = [nextNum(), nextNum(), nextNum()];
          } else if (sub === 'X') {
            xAxis = [nextNum(), nextNum(), nextNum()];
          } else if (sub === 'Y') {
            yAxis = [nextNum(), nextNum(), nextNum()];
          } else if (sub === 'Z') {
            zAxis = [nextNum(), nextNum(), nextNum()];
          }
        }

        if (!bones[boneIdx]) {
          bones[boneIdx] = {
            index: boneIdx,
            parentIndex: -1,
            name: `bone_${boneIdx}`,
            bindPosition: [0, 0, 0],
            bindScale: [1, 1, 1],
            bindMatrix: Array.from(new THREE.Matrix4().identity().elements),
          };
        }
        bones[boneIdx].bindPosition = offset; // sin escalar aún; se escala tras calcular coordScale
        bones[boneIdx].bindScale = scale;
        bones[boneIdx].bindMatrix = codBasisToStudioMatrix4(offset, xAxis, yAxis, zAxis, 1);
      }
      continue;
    }

    if (kw === 'NUMVERTS' || kw === 'NUMVERTS32') {
      const numVerts = nextInt();
      for (let v = 0; v < numVerts && cursor < tokens.length; v++) {
        if (upper(peek()) === 'VERT' || upper(peek()) === 'VERT32') {
          next();
          const vIdx = nextInt();
          let pos: Vec3 = [0, 0, 0];
          const weights: BoneWeight[] = [];

          while (cursor < tokens.length) {
            const sub = upper(peek());
            if (
              sub === 'VERT' ||
              sub === 'VERT32' ||
              sub === 'NUMFACES' ||
              sub === 'NUMOBJECTS' ||
              sub === 'NUMMATERIALS'
            ) {
              break;
            }
            next();
            if (sub === 'OFFSET') {
              pos = [nextNum(), nextNum(), nextNum()];
            } else if (sub === 'BONES') {
              const boneCount = nextInt();
              for (let k = 0; k < boneCount && cursor < tokens.length; k++) {
                if (upper(peek()) === 'BONE') {
                  next();
                  const bIdx = nextInt();
                  const w = nextNum();
                  if (w > 0) weights.push({boneIndex: bIdx, weight: w});
                }
              }
            }
          }

          // Normalizar pesos por seguridad
          const wSum = weights.reduce((acc, item) => acc + item.weight, 0);
          if (wSum > 0) {
            for (const item of weights) item.weight /= wSum;
          } else if (bones.length > 0) {
            weights.push({boneIndex: 0, weight: 1});
          }

          rawVertices[vIdx] = pos;
          rawWeights[vIdx] = weights;
        }
      }
      continue;
    }

    if (kw === 'NUMFACES') {
      const numFaces = nextInt();
      for (let f = 0; f < numFaces && cursor < tokens.length; f++) {
        if (upper(peek()) !== 'TRI') break;
        next();
        // Consumir argumentos de TRI (en v5 suele ser objIdx matIdx unk1 unk2)
        while (
          cursor < tokens.length &&
          upper(peek()) !== 'VERT' &&
          upper(peek()) !== 'VERT32' &&
          upper(peek()) !== 'TRI'
        ) {
          next();
        }

        const cornerVerts: number[] = [];
        const cornerUvs: Vec2[] = [];
        let faceHasUv = false;

        for (let c = 0; c < 3 && cursor < tokens.length; c++) {
          if (upper(peek()) !== 'VERT' && upper(peek()) !== 'VERT32') break;
          next();
          const vIdx = nextInt();
          let uv: Vec2 = [0, 0];

          while (cursor < tokens.length) {
            const sub = upper(peek());
            if (
              sub === 'VERT' ||
              sub === 'VERT32' ||
              sub === 'TRI' ||
              sub === 'NUMOBJECTS' ||
              sub === 'NUMMATERIALS'
            ) {
              break;
            }
            next();
            if (sub === 'NORMAL') {
              nextNum();
              nextNum();
              nextNum();
            } else if (sub === 'COLOR') {
              nextNum();
              nextNum();
              nextNum();
              nextNum();
            } else if (sub === 'UV') {
              const first = nextNum();
              const second = nextNum();
              const maybeThird = peek();
              // En XMODEL_EXPORT: "UV 1 u v" (3 números) o "UV u v" (2 números)
              if (maybeThird && !Number.isNaN(parseFloat(maybeThird.value)) && !maybeThird.quoted) {
                const third = nextNum();
                uv = [second, third];
                // Si hubiera más capas UV extra, consumirlas
                const uvLayers = Math.max(1, Math.round(first));
                for (let layer = 1; layer < uvLayers; layer++) {
                  nextNum();
                  nextNum();
                }
              } else {
                uv = [first, second];
              }
              faceHasUv = true;
            }
          }

          cornerVerts.push(vIdx);
          cornerUvs.push(uv);
        }

        if (cornerVerts.length === 3) {
          rawFaces.push({
            verts: [cornerVerts[0], cornerVerts[1], cornerVerts[2]],
            uvs: [cornerUvs[0], cornerUvs[1], cornerUvs[2]],
            hasUv: faceHasUv,
          });
        }
      }
      continue;
    }

    if (kw === 'NUMMATERIALS') {
      const numMats = nextInt();
      for (let m = 0; m < numMats && cursor < tokens.length; m++) {
        if (upper(peek()) !== 'MATERIAL') break;
        next();
        nextInt(); // material index
        const nameTok = next();
        if (nameTok) materialNames.push(nameTok.value);
        // Consumir shader/colormap y atributos hasta próximo MATERIAL o fin
        while (cursor < tokens.length) {
          const sub = upper(peek());
          if (sub === 'MATERIAL') break;
          next();
          if (sub === 'COLOR' && !materialTint) {
            const r = Math.min(255, Math.max(0, Math.round(nextNum() * 255)));
            const g = Math.min(255, Math.max(0, Math.round(nextNum() * 255)));
            const b = Math.min(255, Math.max(0, Math.round(nextNum() * 255)));
            nextNum(); // alpha
            // Evitar colores completamente negros por defecto
            if (r + g + b > 25) {
              materialTint = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            }
          }
        }
      }
      continue;
    }
  }

  if (!hasModelKeyword && rawVertices.length === 0) {
    throw new Error(
      'El archivo no contiene una cabecera válida XMODEL_EXPORT ("MODEL" / "VERSION 5").',
    );
  }

  // Calcular bounding box en espacio Studio para normalizar escala si viene en unidades CoD (pulgadas)
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const studioRawVerts = rawVertices.map((rv) => {
    const v = rv ? codVecToStudio(rv[0], rv[1], rv[2], 1) : ([0, 0, 0] as Vec3);
    if (v[0] < minX) minX = v[0];
    if (v[1] < minY) minY = v[1];
    if (v[2] < minZ) minZ = v[2];
    if (v[0] > maxX) maxX = v[0];
    if (v[1] > maxY) maxY = v[1];
    if (v[2] > maxZ) maxZ = v[2];
    return v;
  });

  const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001);
  const coordScale = maxSpan > 4.5 ? 1.9 / maxSpan : 1;

  // Escalar vértices base y huesos exactamente con el mismo coordScale
  const scaledStudioVerts: Vec3[] = studioRawVerts.map((v) => [
    v[0] * coordScale,
    v[1] * coordScale,
    v[2] * coordScale,
  ]);

  const scaledBones: SkeletonBone[] = bones.map((b) => {
    const bp = codVecToStudio(b.bindPosition[0], b.bindPosition[1], b.bindPosition[2], coordScale);
    const mat = [...b.bindMatrix];
    mat[12] *= coordScale;
    mat[13] *= coordScale;
    mat[14] *= coordScale;
    return {
      ...b,
      bindPosition: bp,
      bindMatrix: mat,
    };
  });

  // Dividir vértices en costuras UV conservando pesos esqueléticos intactos
  const outVertices: Vec3[] = [];
  const outUvs: Vec2[] = [];
  const outSkinWeights: BoneWeight[][] = [];
  const outFaces: TriFace[] = [];
  const cornerCache = new Map<string, number>();
  let anyUv = false;

  for (const face of rawFaces) {
    if (face.hasUv) anyUv = true;
    const triIdx: [number, number, number] = [0, 0, 0];

    for (let c = 0; c < 3; c++) {
      const srcV = face.verts[c];
      const [u, v] = face.uvs[c];
      const key = `${srcV}|${u.toFixed(4)}|${v.toFixed(4)}`;
      let mapped = cornerCache.get(key);
      if (mapped === undefined) {
        mapped = outVertices.length;
        const pos = scaledStudioVerts[srcV] ?? [0, 0, 0];
        outVertices.push([pos[0], pos[1], pos[2]]);
        outUvs.push([u, v]);
        outSkinWeights.push(
          (rawWeights[srcV] ?? []).map((bw) => ({boneIndex: bw.boneIndex, weight: bw.weight})),
        );
        cornerCache.set(key, mapped);
      }
      triIdx[c] = mapped;
    }

    outFaces.push(triIdx);
  }

  // Ajustar desplazamiento vertical del objeto (position.y) para apoyarlo sobre la grilla sin alterar vértices locales/huesos
  const minScaledY = Number.isFinite(minY) ? minY * coordScale : 0;
  const baseName = fileName.replace(/\.[^/.]+$/, '');
  const mat = defaultMaterial();
  if (materialTint) mat.color = materialTint;

  let mesh: EditableMesh = {
    id: createId('xmodel'),
    name: baseName,
    vertices: outVertices,
    restVertices: outVertices.map((v) => [...v] as Vec3),
    uvs: outUvs,
    faces: outFaces,
    position: [0, minScaledY < 0 ? -minScaledY : 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: mat,
    bones: scaledBones,
    skinWeights: outSkinWeights,
    importScale: coordScale,
    sourceFormat: `XMODEL_EXPORT v${version}`,
    materialNames,
  };

  if (!anyUv) {
    mesh = applyUVProjection(mesh, 'cubic');
  }

  return mesh;
}

/**
 * Parsea un archivo Call of Duty XANIM_EXPORT Version 3.
 */
export function parseXAnimExport(fileName: string, buffer: ArrayBuffer): XAnimClip {
  if (isBinaryBuffer(buffer)) {
    throw new Error(
      'Este archivo parece ser un XAnim binario compilado (pak0/iwd). MICRO3D STUDIO lee archivos fuente ASCII XANIM_EXPORT v3 (cabecera "ANIMATION / VERSION 3").',
    );
  }

  const text = new TextDecoder().decode(buffer);
  const tokens = tokenizeCodAscii(text);
  let cursor = 0;

  const peek = (offset = 0): Token | undefined => tokens[cursor + offset];
  const next = (): Token | undefined => tokens[cursor++];
  const nextNum = (): number => {
    const t = next();
    const v = t ? parseFloat(t.value) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  const nextInt = (): number => {
    const t = next();
    const v = t ? parseInt(t.value, 10) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  const upper = (t: Token | undefined): string => (t ? t.value.toUpperCase() : '');

  let hasAnimKeyword = false;
  let version = 3;
  let frameRate = 30;
  const parts: string[] = [];
  const frames: XAnimFrame[] = [];
  const notetracks: XAnimNotetrack[] = [];

  while (cursor < tokens.length) {
    const tok = next();
    if (!tok) break;
    const kw = tok.value.toUpperCase();

    if (kw === 'ANIMATION' || kw === 'XANIM_EXPORT') {
      hasAnimKeyword = true;
      continue;
    }

    if (kw === 'VERSION') {
      version = nextInt();
      if (version !== 3 && version !== 4) {
        throw new Error(`Versión XANIM_EXPORT v${version} no soportada (se esperaba VERSION 3).`);
      }
      continue;
    }

    if (kw === 'NUMPARTS') {
      const count = nextInt();
      for (let p = 0; p < count && cursor < tokens.length; p++) {
        if (upper(peek()) === 'PART') {
          next();
          const pIdx = nextInt();
          const nameTok = next();
          parts[pIdx] = nameTok ? nameTok.value : `part_${pIdx}`;
        }
      }
      continue;
    }

    if (kw === 'FRAMERATE') {
      frameRate = Math.max(1, nextNum());
      continue;
    }

    if (kw === 'NUMFRAMES') {
      nextInt();
      continue;
    }

    if (kw === 'FRAME') {
      const frameNumber = nextInt();
      const frameParts: Record<number, XAnimBonePose> = {};

      while (cursor < tokens.length) {
        const sub = upper(peek());
        if (sub === 'FRAME' || sub === 'NOTETRACKS') break;
        if (sub === 'PART') {
          next();
          const partIdx = nextInt();
          let offset: Vec3 = [0, 0, 0];
          let scale: Vec3 = [1, 1, 1];
          let xAxis: Vec3 = [1, 0, 0];
          let yAxis: Vec3 = [0, 1, 0];
          let zAxis: Vec3 = [0, 0, 1];

          while (cursor < tokens.length) {
            const pSub = upper(peek());
            if (pSub === 'PART' || pSub === 'FRAME' || pSub === 'NOTETRACKS') break;
            next();
            if (pSub === 'OFFSET') {
              offset = [nextNum(), nextNum(), nextNum()];
            } else if (pSub === 'SCALE') {
              scale = [nextNum(), nextNum(), nextNum()];
            } else if (pSub === 'X') {
              xAxis = [nextNum(), nextNum(), nextNum()];
            } else if (pSub === 'Y') {
              yAxis = [nextNum(), nextNum(), nextNum()];
            } else if (pSub === 'Z') {
              zAxis = [nextNum(), nextNum(), nextNum()];
            }
          }

          frameParts[partIdx] = {
            position: codVecToStudio(offset[0], offset[1], offset[2], 1),
            scale,
            matrix: codBasisToStudioMatrix4(offset, xAxis, yAxis, zAxis, 1),
          };
        } else {
          next();
        }
      }

      frames.push({frameNumber, parts: frameParts});
      continue;
    }

    if (kw === 'NOTETRACKS') {
      while (cursor < tokens.length) {
        const sub = upper(peek());
        if (sub === 'PART' || sub === 'NUMTRACKS') {
          next();
          nextInt();
          continue;
        }
        if (sub === 'NOTETRACK') {
          next();
          const fNum = nextInt();
          const labelTok = next();
          if (labelTok) notetracks.push({frame: fNum, name: labelTok.value});
          continue;
        }
        // Formato alternativo: <frame> "<nombre>"
        const maybeFrame = parseInt(peek()?.value ?? '', 10);
        if (!Number.isNaN(maybeFrame) && peek(1)?.quoted) {
          next();
          const labelTok = next();
          if (labelTok) notetracks.push({frame: maybeFrame, name: labelTok.value});
          continue;
        }
        next();
      }
      continue;
    }
  }

  if (!hasAnimKeyword || frames.length === 0) {
    throw new Error(
      'El archivo no contiene una animación válida XANIM_EXPORT v3 ("ANIMATION" / "VERSION 3" / "FRAME").',
    );
  }

  return {
    id: createId('xanim'),
    name: fileName.replace(/\.[^/.]+$/, ''),
    version,
    frameRate,
    parts,
    frames,
    notetracks,
  };
}

const _tmpMatA = new THREE.Matrix4();
const _tmpMatB = new THREE.Matrix4();
const _tmpBindMat = new THREE.Matrix4();
const _tmpMatInv = new THREE.Matrix4();
const _tmpPosA = new THREE.Vector3();
const _tmpPosB = new THREE.Vector3();
const _tmpScaleA = new THREE.Vector3();
const _tmpScaleB = new THREE.Vector3();
const _tmpQuatA = new THREE.Quaternion();
const _tmpQuatB = new THREE.Quaternion();

function sampleInterpolatedPartMatrix(
  frameA: XAnimFrame,
  frameB: XAnimFrame,
  partIdx: number,
  alpha: number,
  coordScale: number,
  outMat: THREE.Matrix4,
): boolean {
  const poseA = frameA.parts[partIdx];
  const poseB = frameB.parts[partIdx] ?? poseA;
  if (!poseA) return false;

  _tmpMatA.fromArray(poseA.matrix);
  _tmpMatA.decompose(_tmpPosA, _tmpQuatA, _tmpScaleA);
  _tmpPosA.multiplyScalar(coordScale);

  if (alpha <= 0.0001 || poseB === poseA) {
    outMat.compose(_tmpPosA, _tmpQuatA, _tmpScaleA);
    return true;
  }

  _tmpMatB.fromArray(poseB.matrix);
  _tmpMatB.decompose(_tmpPosB, _tmpQuatB, _tmpScaleB);
  _tmpPosB.multiplyScalar(coordScale);

  _tmpPosA.lerp(_tmpPosB, alpha);
  _tmpQuatA.slerp(_tmpQuatB, alpha);
  _tmpScaleA.lerp(_tmpScaleB, alpha);
  outMat.compose(_tmpPosA, _tmpQuatA, _tmpScaleA);
  return true;
}

/**
 * Evalúa la deformación por huesos (Linear Blend Skinning) de un XModel v5 usando un clip XAnim v3.
 * Escribe directamente sobre `outPositions` para evitar asignaciones de memoria por frame.
 */
export function evaluateSkinnedMeshAtFrame(
  mesh: EditableMesh,
  clip: XAnimClip | null,
  frameFloat: number,
  outPositions: Float32Array,
): {boneSegments: Float32Array; activeNotetracks: string[]} {
  const restVerts = mesh.restVertices ?? mesh.vertices;
  const bones = mesh.bones ?? [];
  const weights = mesh.skinWeights ?? [];
  const coordScale = mesh.importScale ?? 1;

  if (!clip || clip.frames.length === 0 || bones.length === 0) {
    for (let i = 0; i < restVerts.length; i++) {
      outPositions[i * 3] = restVerts[i][0];
      outPositions[i * 3 + 1] = restVerts[i][1];
      outPositions[i * 3 + 2] = restVerts[i][2];
    }

    const segs: number[] = [];
    for (const b of bones) {
      if (b.parentIndex >= 0 && bones[b.parentIndex]) {
        const p = bones[b.parentIndex].bindPosition;
        const c = b.bindPosition;
        segs.push(p[0], p[1], p[2], c[0], c[1], c[2]);
      }
    }
    return {boneSegments: new Float32Array(segs), activeNotetracks: []};
  }

  const totalFrames = clip.frames.length;
  const wrapped = ((frameFloat % totalFrames) + totalFrames) % totalFrames;
  const idxA = Math.floor(wrapped);
  const idxB = (idxA + 1) % totalFrames;
  const alpha = wrapped - idxA;

  const frameA = clip.frames[idxA];
  const frameB = clip.frames[idxB];

  // Mapear nombre de parte (case-insensitive) -> índice en XAnimClip
  const partMap = new Map<string, number>();
  clip.parts.forEach((pName, idx) => {
    if (pName) partMap.set(pName.toLowerCase(), idx);
  });

  // Calcular matrices globales animadas A_b y matrices de skinning S_b = A_b * B_b^-1
  const animWorldMats: THREE.Matrix4[] = bones.map((b) => new THREE.Matrix4().fromArray(b.bindMatrix));
  const skinMats: THREE.Matrix4[] = bones.map(() => new THREE.Matrix4());
  const deltaMats: THREE.Matrix4[] = bones.map(() => new THREE.Matrix4());

  // Ordenar por profundidad jerárquica (topológico)
  const order = bones.map((_, i) => i).sort((a, b) => bones[a].parentIndex - bones[b].parentIndex);

  for (const bIdx of order) {
    const bone = bones[bIdx];
    const partIdx = partMap.get(bone.name.toLowerCase());
    const bindMat = _tmpBindMat.fromArray(bone.bindMatrix);
    const animMat = animWorldMats[bIdx];

    if (partIdx !== undefined && sampleInterpolatedPartMatrix(frameA, frameB, partIdx, alpha, coordScale, animMat)) {
      // animMat ya está actualizado con el frame de XANIM
    } else if (bone.parentIndex >= 0 && deltaMats[bone.parentIndex]) {
      // Hueso hijo sin pista explícita hereda el delta de su padre
      animMat.multiplyMatrices(deltaMats[bone.parentIndex], bindMat);
    } else {
      animMat.copy(bindMat);
    }

    _tmpMatInv.copy(bindMat).invert();
    skinMats[bIdx].multiplyMatrices(animMat, _tmpMatInv);
    deltaMats[bIdx].copy(skinMats[bIdx]);
  }

  // Deformar cada vértice usando Linear Blend Skinning
  for (let vi = 0; vi < restVerts.length; vi++) {
    const [vx, vy, vz] = restVerts[vi];
    const wList = weights[vi];
    if (!wList || wList.length === 0) {
      outPositions[vi * 3] = vx;
      outPositions[vi * 3 + 1] = vy;
      outPositions[vi * 3 + 2] = vz;
      continue;
    }

    let ox = 0;
    let oy = 0;
    let oz = 0;
    for (let k = 0; k < wList.length; k++) {
      const {boneIndex, weight} = wList[k];
      const m = skinMats[boneIndex]?.elements;
      if (!m) {
        ox += vx * weight;
        oy += vy * weight;
        oz += vz * weight;
        continue;
      }
      ox += (m[0] * vx + m[4] * vy + m[8] * vz + m[12]) * weight;
      oy += (m[1] * vx + m[5] * vy + m[9] * vz + m[13]) * weight;
      oz += (m[2] * vx + m[6] * vy + m[10] * vz + m[14]) * weight;
    }

    outPositions[vi * 3] = ox;
    outPositions[vi * 3 + 1] = oy;
    outPositions[vi * 3 + 2] = oz;
  }

  // Construir segmentos del esqueleto animado
  const segs: number[] = [];
  for (let bIdx = 0; bIdx < bones.length; bIdx++) {
    const parent = bones[bIdx].parentIndex;
    if (parent >= 0 && animWorldMats[parent]) {
      const pm = animWorldMats[parent].elements;
      const cm = animWorldMats[bIdx].elements;
      segs.push(pm[12], pm[13], pm[14], cm[12], cm[13], cm[14]);
    }
  }

  const activeNotetracks = clip.notetracks
    .filter((nt) => nt.frame === frameA.frameNumber)
    .map((nt) => nt.name);

  return {
    boneSegments: new Float32Array(segs),
    activeNotetracks,
  };
}

/**
 * Evalúa segmentos de esqueleto puro cuando se carga un XANIM_EXPORT v3 sin un XModel vinculado.
 */
export function evaluateXAnimSkeletonOnly(
  clip: XAnimClip,
  frameFloat: number,
): {boneSegments: Float32Array; activeNotetracks: string[]} {
  if (clip.frames.length === 0) {
    return {boneSegments: new Float32Array(0), activeNotetracks: []};
  }
  const total = clip.frames.length;
  const wrapped = ((frameFloat % total) + total) % total;
  const idxA = Math.floor(wrapped);
  const idxB = (idxA + 1) % total;
  const alpha = wrapped - idxA;

  const frameA = clip.frames[idxA];
  const frameB = clip.frames[idxB];

  // Auto-normalizar rango para encuadre cómodo
  let maxDist = 0.001;
  for (const k of Object.keys(frameA.parts)) {
    const p = frameA.parts[Number(k)].position;
    maxDist = Math.max(maxDist, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]));
  }
  const scale = maxDist > 4.5 ? 1.6 / maxDist : 1;

  const joints: Vec3[] = [];
  for (let i = 0; i < clip.parts.length; i++) {
    const m = new THREE.Matrix4();
    if (sampleInterpolatedPartMatrix(frameA, frameB, i, alpha, scale, m)) {
      joints.push([m.elements[12], m.elements[13], m.elements[14]]);
    }
  }

  const segs: number[] = [];
  for (let i = 1; i < joints.length; i++) {
    segs.push(
      joints[i - 1][0],
      joints[i - 1][1],
      joints[i - 1][2],
      joints[i][0],
      joints[i][1],
      joints[i][2],
    );
  }

  const activeNotetracks = clip.notetracks
    .filter((nt) => nt.frame === frameA.frameNumber)
    .map((nt) => nt.name);

  return {
    boneSegments: new Float32Array(segs),
    activeNotetracks,
  };
}

/**
 * Exporta mallas de MICRO3D STUDIO al formato ASCII Call of Duty 1 XMODEL_EXPORT VERSION 5.
 * Si la malla principal posee esqueleto Bip01 / huesos y skinWeights, los exporta fielmente.
 */
export function exportToXModelExportV5(meshes: EditableMesh[], projectName: string): string {
  const visible = meshes.filter((m) => m.visible && m.vertices.length > 0 && m.faces.length > 0);
  const primaryRigMesh = visible.find((m) => m.bones && m.bones.length > 0);
  const exportBones: SkeletonBone[] =
    primaryRigMesh?.bones && primaryRigMesh.bones.length > 0
      ? primaryRigMesh.bones
      : [
          {
            index: 0,
            parentIndex: -1,
            name: 'TAG_ORIGIN',
            bindPosition: [0, 0, 0],
            bindScale: [1, 1, 1],
            bindMatrix: Array.from(new THREE.Matrix4().identity().elements),
          },
        ];

  const lines: string[] = [
    `// Exportado por MICRO3D STUDIO (${projectName})`,
    `MODEL`,
    `VERSION 5`,
    '',
    `NUMBONES ${exportBones.length}`,
  ];

  exportBones.forEach((b, i) => {
    lines.push(`BONE ${i} ${b.parentIndex} "${b.name}"`);
  });
  lines.push('');

  exportBones.forEach((b, i) => {
    const cx = b.bindPosition[0] * 24;
    const cy = -b.bindPosition[2] * 24;
    const cz = b.bindPosition[1] * 24;
    lines.push(`BONE ${i}`);
    lines.push(`OFFSET ${cx.toFixed(6)}, ${cy.toFixed(6)}, ${cz.toFixed(6)}`);
    lines.push(`SCALE ${b.bindScale[0].toFixed(6)}, ${b.bindScale[1].toFixed(6)}, ${b.bindScale[2].toFixed(6)}`);
    lines.push(`X 1.000000, 0.000000, 0.000000`);
    lines.push(`Y 0.000000, 1.000000, 0.000000`);
    lines.push(`Z 0.000000, 0.000000, 1.000000`);
  });
  lines.push('');

  const allVerts: Vec3[] = [];
  const allUvs: Vec2[] = [];
  const allWeights: BoneWeight[][] = [];
  const allFaces: Array<{objIdx: number; tri: TriFace; cornerNormals: [Vec3, Vec3, Vec3]}> = [];

  const rotEuler = new THREE.Euler();
  const rotMat = new THREE.Matrix4();
  const tmpNorm = new THREE.Vector3();

  for (let objIdx = 0; objIdx < visible.length; objIdx++) {
    const m = visible[objIdx];
    const base = allVerts.length;
    const useMeshBones = Boolean(primaryRigMesh && m.id === primaryRigMesh.id && m.skinWeights);

    rotEuler.set(m.rotation[0], m.rotation[1], m.rotation[2], 'XYZ');
    rotMat.makeRotationFromEuler(rotEuler);
    const cosX = Math.cos(m.rotation[0]), sinX = Math.sin(m.rotation[0]);
    const cosY = Math.cos(m.rotation[1]), sinY = Math.sin(m.rotation[1]);
    const cosZ = Math.cos(m.rotation[2]), sinZ = Math.sin(m.rotation[2]);

    const cornerNormalsStudio = computeCornerNormalsWithCrease(m, m.creaseAngleDeg ?? 65);
    const toCodNormal = (n: Vec3): Vec3 => {
      tmpNorm.set(n[0], n[1], n[2]).applyMatrix4(rotMat).normalize();
      // Studio (X, Y, Z) -> CoD (X, -Z, Y)
      const cx = tmpNorm.x;
      const cy = -tmpNorm.z;
      const cz = tmpNorm.y;
      const len = Math.hypot(cx, cy, cz);
      return len > 1e-6 ? [cx / len, cy / len, cz / len] : [0, 0, 1];
    };

    for (let i = 0; i < m.vertices.length; i++) {
      const [vx, vy, vz] = m.vertices[i];
      let x = vx * m.scale[0];
      let y = vy * m.scale[1];
      let z = vz * m.scale[2];
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      y = y1; z = z1;
      const x2 = x * cosY + z * sinY;
      const z2 = -x * sinY + z * cosY;
      x = x2; z = z2;
      const x3 = x * cosZ - y * sinZ;
      const y3 = x * sinZ + y * cosZ;
      x = x3 + m.position[0];
      y = y3 + m.position[1];
      z = z + m.position[2];

      // Studio (X, Y, Z) -> CoD (X, -Z, Y) en escala ×24 unidades CoD
      allVerts.push([x * 24, -z * 24, y * 24]);
      allUvs.push(m.uvs[i] ?? [0, 0]);
      const bw =
        useMeshBones && m.skinWeights?.[i] && m.skinWeights[i].length > 0
          ? m.skinWeights[i]
          : [{boneIndex: 0, weight: 1}];
      allWeights.push(bw);
    }
    for (let f = 0; f < m.faces.length; f++) {
      const tri = m.faces[f];
      const cn = cornerNormalsStudio[f] ?? [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
      allFaces.push({
        objIdx,
        tri: [base + tri[0], base + tri[1], base + tri[2]],
        cornerNormals: [toCodNormal(cn[0]), toCodNormal(cn[1]), toCodNormal(cn[2])],
      });
    }
  }

  lines.push(`NUMVERTS ${allVerts.length}`);
  for (let i = 0; i < allVerts.length; i++) {
    const [x, y, z] = allVerts[i];
    const wList = allWeights[i] ?? [{boneIndex: 0, weight: 1}];
    lines.push(`VERT ${i}`);
    lines.push(`OFFSET ${x.toFixed(6)}, ${y.toFixed(6)}, ${z.toFixed(6)}`);
    lines.push(`BONES ${wList.length}`);
    for (const item of wList) {
      lines.push(`BONE ${item.boneIndex} ${item.weight.toFixed(6)}`);
    }
  }
  lines.push('');

  lines.push(`NUMFACES ${allFaces.length}`);
  for (const {objIdx, tri, cornerNormals} of allFaces) {
    lines.push(`TRI ${objIdx} 0 0 0`);
    for (let c = 0; c < 3; c++) {
      const vi = tri[c];
      const uv = allUvs[vi] ?? [0, 0];
      const n = cornerNormals[c];
      lines.push(`VERT ${vi}`);
      lines.push(`NORMAL ${n[0].toFixed(6)} ${n[1].toFixed(6)} ${n[2].toFixed(6)}`);
      lines.push(`COLOR 1.000000 1.000000 1.000000 1.000000`);
      lines.push(`UV 1 ${uv[0].toFixed(6)} ${uv[1].toFixed(6)}`);
    }
  }
  lines.push('');

  lines.push(`NUMOBJECTS ${Math.max(1, visible.length)}`);
  visible.forEach((m, i) => {
    lines.push(`OBJECT ${i} "${m.name}"`);
  });
  lines.push('');
  lines.push(`NUMMATERIALS 1`);
  lines.push(`MATERIAL 0 "mtl_${projectName.replace(/[^a-zA-Z0-9_]/g, '_')}" "Lambert" ""`);
  lines.push(`COLOR 0.800000 0.800000 0.800000 1.000000`);

  return lines.join('\n');
}

/**
 * Genera una pareja válida real de XMODEL_EXPORT VERSION 5 y XANIM_EXPORT VERSION 3 (CoD1)
 * con 4 huesos articulados y notetracks para pruebas inmediatas.
 */
export function generateSampleCodXModelAndXAnim(): {modelText: string; animText: string} {
  const modelLines: string[] = [
    '// Muestra CoD1 XMODEL_EXPORT v5 generada por MICRO3D STUDIO',
    'MODEL',
    'VERSION 5',
    '',
    'NUMBONES 4',
    'BONE 0 -1 "TAG_ORIGIN"',
    'BONE 1 0 "j_base"',
    'BONE 2 1 "j_lid_hinge"',
    'BONE 3 2 "j_latch"',
    '',
    'BONE 0',
    'OFFSET 0.0 0.0 0.0',
    'SCALE 1 1 1',
    'X 1.0 0.0 0.0',
    'Y 0.0 1.0 0.0',
    'Z 0.0 0.0 1.0',
    'BONE 1',
    'OFFSET 0.0 0.0 10.0',
    'SCALE 1 1 1',
    'X 1.0 0.0 0.0',
    'Y 0.0 1.0 0.0',
    'Z 0.0 0.0 1.0',
    'BONE 2',
    'OFFSET 0.0 -10.0 18.0',
    'SCALE 1 1 1',
    'X 1.0 0.0 0.0',
    'Y 0.0 1.0 0.0',
    'Z 0.0 0.0 1.0',
    'BONE 3',
    'OFFSET 0.0 10.0 18.0',
    'SCALE 1 1 1',
    'X 1.0 0.0 0.0',
    'Y 0.0 1.0 0.0',
    'Z 0.0 0.0 1.0',
    '',
  ];

  // 2 cajas en espacio CoD (Z-up): cuerpo inferior (16 vértices) + tapa articulada (8 vértices) + antena/pestillo (8 vértices)
  const verts: Array<{pos: Vec3; bone: number; uv: Vec2}> = [
    // Caja inferior (hueso 1 j_base): x [-14..14], y [-10..10], z [0..18]
    {pos: [-14, -10, 0], bone: 1, uv: [0, 0]},
    {pos: [14, -10, 0], bone: 1, uv: [1, 0]},
    {pos: [14, 10, 0], bone: 1, uv: [1, 1]},
    {pos: [-14, 10, 0], bone: 1, uv: [0, 1]},
    {pos: [-14, -10, 18], bone: 1, uv: [0, 1]},
    {pos: [14, -10, 18], bone: 1, uv: [1, 1]},
    {pos: [14, 10, 18], bone: 1, uv: [1, 0]},
    {pos: [-14, 10, 18], bone: 1, uv: [0, 0]},

    // Tapa superior (hueso 2 j_lid_hinge): x [-14.5..14.5], y [-10..10], z [18..24]
    {pos: [-14.5, -10, 18], bone: 2, uv: [0, 0]},
    {pos: [14.5, -10, 18], bone: 2, uv: [1, 0]},
    {pos: [14.5, 10, 18], bone: 2, uv: [1, 1]},
    {pos: [-14.5, 10, 18], bone: 2, uv: [0, 1]},
    {pos: [-14.5, -10, 24], bone: 2, uv: [0, 1]},
    {pos: [14.5, -10, 24], bone: 2, uv: [1, 1]},
    {pos: [14.5, 10, 24], bone: 2, uv: [1, 0]},
    {pos: [-14.5, 10, 24], bone: 2, uv: [0, 0]},

    // Pestillo frontal (hueso 3 j_latch): x [-4..4], y [9.5..12], z [14..21]
    {pos: [-4, 9.5, 14], bone: 3, uv: [0.2, 0.2]},
    {pos: [4, 9.5, 14], bone: 3, uv: [0.8, 0.2]},
    {pos: [4, 12, 14], bone: 3, uv: [0.8, 0.8]},
    {pos: [-4, 12, 14], bone: 3, uv: [0.2, 0.8]},
    {pos: [-4, 9.5, 21], bone: 3, uv: [0.2, 0.8]},
    {pos: [4, 9.5, 21], bone: 3, uv: [0.8, 0.8]},
    {pos: [4, 12, 21], bone: 3, uv: [0.8, 0.2]},
    {pos: [-4, 12, 21], bone: 3, uv: [0.2, 0.2]},
  ];

  modelLines.push(`NUMVERTS ${verts.length}`);
  verts.forEach((v, i) => {
    modelLines.push(`VERT ${i}`);
    modelLines.push(`OFFSET ${v.pos[0].toFixed(6)} ${v.pos[1].toFixed(6)} ${v.pos[2].toFixed(6)}`);
    modelLines.push(`BONES 1`);
    modelLines.push(`BONE ${v.bone} 1.000000`);
  });
  modelLines.push('');

  const boxTris = (o: number): TriFace[] => [
    [o + 0, o + 2, o + 1], [o + 0, o + 3, o + 2],
    [o + 4, o + 5, o + 6], [o + 4, o + 6, o + 7],
    [o + 0, o + 1, o + 5], [o + 0, o + 5, o + 4],
    [o + 1, o + 2, o + 6], [o + 1, o + 6, o + 5],
    [o + 2, o + 3, o + 7], [o + 2, o + 7, o + 6],
    [o + 3, o + 0, o + 4], [o + 3, o + 4, o + 7],
  ];

  const allTris = [...boxTris(0), ...boxTris(8), ...boxTris(16)];
  modelLines.push(`NUMFACES ${allTris.length}`);
  for (const [a, b, c] of allTris) {
    modelLines.push(`TRI 0 0 0 0`);
    for (const idx of [a, b, c]) {
      const uv = verts[idx].uv;
      modelLines.push(
        `  VERT ${idx}  NORMAL 0.000000 0.000000 1.000000  COLOR 1.000000 1.000000 1.000000 1.000000  UV 1 ${uv[0].toFixed(6)} ${uv[1].toFixed(6)}`,
      );
    }
  }
  modelLines.push('');
  modelLines.push('NUMOBJECTS 1');
  modelLines.push('OBJECT 0 "caja_municion_cod1"');
  modelLines.push('NUMMATERIALS 1');
  modelLines.push('MATERIAL 0 "mtl_ammo_crate_olive" "Lambert" "ammo_olive.tga"');
  modelLines.push('COLOR 0.420000 0.470000 0.340000 1.000000');

  // Animación XANIM_EXPORT VERSION 3 (30 frames @ 24 fps): abre la tapa y oscila suavemente
  const numFrames = 30;
  const animLines: string[] = [
    '// Muestra CoD1 XANIM_EXPORT v3 generada por MICRO3D STUDIO',
    'ANIMATION',
    'VERSION 3',
    '',
    'NUMPARTS 4',
    'PART 0 "TAG_ORIGIN"',
    'PART 1 "j_base"',
    'PART 2 "j_lid_hinge"',
    'PART 3 "j_latch"',
    '',
    'FRAMERATE 24',
    `NUMFRAMES ${numFrames}`,
    '',
  ];

  for (let f = 0; f < numFrames; f++) {
    const phase = (f / (numFrames - 1)) * Math.PI * 2;
    const openAmount = 0.5 - 0.5 * Math.cos(phase); // 0 -> 1 -> 0
    const lidAngle = openAmount * 1.15; // rotar hacia arriba (+Z) sobre bisagra X trasera en y=-10, z=18
    const latchDrop = openAmount * 0.5;
    const baseHop = Math.sin(phase) * 0.7;

    const cL = Math.cos(lidAngle);
    const sL = Math.sin(lidAngle);

    animLines.push(`FRAME ${f}`);
    // PART 0 TAG_ORIGIN
    animLines.push('PART 0');
    animLines.push('OFFSET 0.000000 0.000000 0.000000');
    animLines.push('SCALE 1 1 1');
    animLines.push('X 1.000000 0.000000 0.000000');
    animLines.push('Y 0.000000 1.000000 0.000000');
    animLines.push('Z 0.000000 0.000000 1.000000');

    // PART 1 j_base
    animLines.push('PART 1');
    animLines.push(`OFFSET 0.000000 0.000000 ${(10 + baseHop).toFixed(6)}`);
    animLines.push('SCALE 1 1 1');
    animLines.push('X 1.000000 0.000000 0.000000');
    animLines.push('Y 0.000000 1.000000 0.000000');
    animLines.push('Z 0.000000 0.000000 1.000000');

    // PART 2 j_lid_hinge (bisagra en y=-10, z=18+baseHop, rotación alrededor eje X de CoD)
    animLines.push('PART 2');
    animLines.push(`OFFSET 0.000000 -10.000000 ${(18 + baseHop).toFixed(6)}`);
    animLines.push('SCALE 1 1 1');
    animLines.push('X 1.000000 0.000000 0.000000');
    animLines.push(`Y 0.000000 ${cL.toFixed(6)} ${sL.toFixed(6)}`);
    animLines.push(`Z 0.000000 ${(-sL).toFixed(6)} ${cL.toFixed(6)}`);

    // PART 3 j_latch (sigue la tapa)
    const latchPosY = -10 + 20 * cL;
    const latchPosZ = 18 + baseHop + 20 * sL - latchDrop;
    animLines.push('PART 3');
    animLines.push(`OFFSET 0.000000 ${latchPosY.toFixed(6)} ${latchPosZ.toFixed(6)}`);
    animLines.push('SCALE 1 1 1');
    animLines.push('X 1.000000 0.000000 0.000000');
    animLines.push(`Y 0.000000 ${cL.toFixed(6)} ${sL.toFixed(6)}`);
    animLines.push(`Z 0.000000 ${(-sL).toFixed(6)} ${cL.toFixed(6)}`);
  }

  animLines.push('');
  animLines.push('NOTETRACKS');
  animLines.push('PART 0');
  animLines.push('NUMTRACKS 3');
  animLines.push('NOTETRACK 2 "snd_latch_open"');
  animLines.push('NOTETRACK 15 "crate_full_open"');
  animLines.push('NOTETRACK 27 "snd_latch_close"');

  return {
    modelText: modelLines.join('\n'),
    animText: animLines.join('\n'),
  };
}

/**
 * Genera automáticamente un esqueleto humanoide estándar Call of Duty 1 (14 huesos Bip01)
 * con detección anatómica por silueta (cuello/hombros/pelvis/piernas) y difusión geodésica
 * de pesos ("Bone Heat" estilo Blender) sobre el grafo topológico de aristas.
 */
export function autoRigHumanoidCoD1(mesh: EditableMesh): EditableMesh {
  const sourceVerts =
    mesh.restVertices && mesh.restVertices.length === mesh.vertices.length
      ? mesh.restVertices
      : mesh.vertices;
  const bounds = computeBounds({...mesh, vertices: sourceVerts});
  const minX = bounds.min[0];
  const minY = bounds.min[1];
  const maxX = bounds.max[0];
  const w = Math.max(bounds.size[0], 0.25);
  const h = Math.max(bounds.size[1], 0.4);
  const cx = (minX + maxX) * 0.5;
  const cz = (bounds.min[2] + bounds.max[2]) * 0.5;

  // Análisis de rebanadas horizontales (24 bandas Y) para detectar cuello, hombros y cadera reales
  const numBins = 24;
  const binMinX = new Float32Array(numBins).fill(Infinity);
  const binMaxX = new Float32Array(numBins).fill(-Infinity);
  const binCount = new Int32Array(numBins);

  for (let i = 0; i < sourceVerts.length; i++) {
    const [vx, vy] = sourceVerts[i];
    const ny = Math.max(0, Math.min(0.999, (vy - minY) / h));
    const b = Math.floor(ny * numBins);
    binCount[b]++;
    if (vx < binMinX[b]) binMinX[b] = vx;
    if (vx > binMaxX[b]) binMaxX[b] = vx;
  }

  let shoulderFrac = 0.74;
  let maxShoulderW = 0;
  for (let b = Math.floor(numBins * 0.65); b <= Math.floor(numBins * 0.80); b++) {
    if (binCount[b] > 0) {
      const bw = binMaxX[b] - binMinX[b];
      if (bw > maxShoulderW) {
        maxShoulderW = bw;
        shoulderFrac = (b + 0.5) / numBins;
      }
    }
  }

  let neckFrac = 0.81;
  let minNeckW = Infinity;
  for (let b = Math.floor(numBins * 0.77); b <= Math.floor(numBins * 0.87); b++) {
    if (binCount[b] > 0) {
      const bw = binMaxX[b] - binMinX[b];
      if (bw < minNeckW) {
        minNeckW = bw;
        neckFrac = (b + 0.5) / numBins;
      }
    }
  }
  if (neckFrac <= shoulderFrac + 0.03) neckFrac = Math.min(0.85, shoulderFrac + 0.07);

  // Medir ancho real del torso alrededor del pecho/cintura [0.50..0.64]
  let torsoHalfW = w * 0.16;
  const waistBin = Math.floor(numBins * 0.56);
  if (binCount[waistBin] > 0) {
    torsoHalfW = Math.max(w * 0.10, Math.min(w * 0.24, (binMaxX[waistBin] - binMinX[waistBin]) * 0.42));
  }

  // Medir separación real de piernas en el tercio inferior [0.16..0.32]
  let legOffsetSum = 0;
  let legCount = 0;
  for (let i = 0; i < sourceVerts.length; i++) {
    const [vx, vy] = sourceVerts[i];
    const ny = (vy - minY) / h;
    if (ny >= 0.15 && ny <= 0.34) {
      const dx = Math.abs(vx - cx);
      if (dx > w * 0.02 && dx < w * 0.30) {
        legOffsetSum += dx;
        legCount++;
      }
    }
  }
  const hipX = legCount > 6 ? Math.max(w * 0.07, Math.min(w * 0.14, legOffsetSum / legCount)) : w * 0.09;
  const pelvisFrac = 0.45;

  const makeBone = (
    index: number,
    parentIndex: number,
    name: string,
    pos: Vec3,
  ): SkeletonBone => {
    const m = new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]);
    return {
      index,
      parentIndex,
      name,
      bindPosition: pos,
      bindScale: [1, 1, 1],
      bindMatrix: Array.from(m.elements),
    };
  };

  // Jerarquía Bip01 estándar de CoD1 adaptada a los hitos de silueta
  const bones: SkeletonBone[] = [
    makeBone(0, -1, 'TAG_ORIGIN', [cx, minY, cz]),
    makeBone(1, 0, 'Bip01 Pelvis', [cx, minY + h * pelvisFrac, cz]),
    makeBone(2, 1, 'Bip01 Spine', [cx, minY + h * ((pelvisFrac + shoulderFrac) * 0.48), cz]),
    makeBone(3, 2, 'Bip01 Spine1', [cx, minY + h * Math.max(0.62, shoulderFrac - 0.05), cz]),
    makeBone(4, 3, 'Bip01 Neck', [cx, minY + h * neckFrac, cz]),
    makeBone(5, 4, 'Bip01 Head', [cx, minY + h * Math.min(0.93, neckFrac + 0.09), cz]),
    makeBone(6, 3, 'Bip01 R UpperArm', [cx - torsoHalfW, minY + h * shoulderFrac, cz]),
    makeBone(7, 6, 'Bip01 R Forearm', [cx - Math.max(torsoHalfW * 1.9, w * 0.33), minY + h * (shoulderFrac - 0.13), cz]),
    makeBone(8, 3, 'Bip01 L UpperArm', [cx + torsoHalfW, minY + h * shoulderFrac, cz]),
    makeBone(9, 8, 'Bip01 L Forearm', [cx + Math.max(torsoHalfW * 1.9, w * 0.33), minY + h * (shoulderFrac - 0.13), cz]),
    makeBone(10, 1, 'Bip01 R Thigh', [cx - hipX, minY + h * (pelvisFrac - 0.06), cz]),
    makeBone(11, 10, 'Bip01 R Calf', [cx - hipX * 1.08, minY + h * 0.19, cz]),
    makeBone(12, 1, 'Bip01 L Thigh', [cx + hipX, minY + h * (pelvisFrac - 0.06), cz]),
    makeBone(13, 12, 'Bip01 L Calf', [cx + hipX * 1.08, minY + h * 0.19, cz]),
  ];

  // Grafo topológico de adyacencia por aristas con longitudes reales para Bone Heat geodésico
  const vCount = sourceVerts.length;
  const adj: Array<Array<{to: number; dist: number}>> = Array.from({length: vCount}, () => []);
  const edgeSeen = new Set<string>();
  const addEdge = (u: number, v: number) => {
    if (u === v || u < 0 || v < 0 || u >= vCount || v >= vCount) return;
    const key = u < v ? `${u}:${v}` : `${v}:${u}`;
    if (edgeSeen.has(key)) return;
    edgeSeen.add(key);
    const pu = sourceVerts[u];
    const pv = sourceVerts[v];
    const d = Math.hypot(pu[0] - pv[0], pu[1] - pv[1], pu[2] - pv[2]);
    adj[u].push({to: v, dist: d});
    adj[v].push({to: u, dist: d});
  };
  for (const [a, b, c] of mesh.faces) {
    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
  }

  const vertZoneAllowed = (boneIdx: number, vx: number, vy: number): boolean => {
    const ny = (vy - minY) / h;
    const dx = vx - cx;
    if (boneIdx === 4 || boneIdx === 5) return ny >= neckFrac - 0.07;
    if (boneIdx === 6 || boneIdx === 7) return ny >= pelvisFrac - 0.02 && dx < -torsoHalfW * 0.55;
    if (boneIdx === 8 || boneIdx === 9) return ny >= pelvisFrac - 0.02 && dx > torsoHalfW * 0.55;
    if (boneIdx === 10 || boneIdx === 11) return ny <= pelvisFrac + 0.05 && dx <= w * 0.04;
    if (boneIdx === 12 || boneIdx === 13) return ny <= pelvisFrac + 0.05 && dx >= -w * 0.04;
    if (boneIdx === 1 || boneIdx === 2 || boneIdx === 3) {
      return ny >= pelvisFrac - 0.08 && ny <= neckFrac + 0.04 && Math.abs(dx) <= torsoHalfW * 1.45;
    }
    return true;
  };

  // Semillas y Dijkstra geodésico por hueso (Bip01 1..13)
  const boneGeoDist: Float32Array[] = bones.map(() => new Float32Array(vCount).fill(1e6));
  const heapIdx = new Int32Array(vCount + 4);
  const heapDist = new Float32Array(vCount + 4);

  for (let bIdx = 1; bIdx < bones.length; bIdx++) {
    const bp = bones[bIdx].bindPosition;
    const distArr = boneGeoDist[bIdx];

    // Encontrar las 3 mejores semillas dentro de la zona anatómica (o global si no hay en zona)
    const candidates: Array<{v: number; d: number}> = [];
    for (let v = 0; v < vCount; v++) {
      const [vx, vy, vz] = sourceVerts[v];
      if (!vertZoneAllowed(bIdx, vx, vy)) continue;
      const d = Math.hypot(vx - bp[0], vy - bp[1], vz - bp[2]);
      candidates.push({v, d});
    }
    if (candidates.length === 0) {
      for (let v = 0; v < vCount; v++) {
        const [vx, vy, vz] = sourceVerts[v];
        candidates.push({v, d: Math.hypot(vx - bp[0], vy - bp[1], vz - bp[2])});
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    let heapLen = 0;
    const pushHeap = (v: number, d: number) => {
      let i = heapLen++;
      heapIdx[i] = v;
      heapDist[i] = d;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapDist[p] <= heapDist[i]) break;
        const tv = heapIdx[p]; const td = heapDist[p];
        heapIdx[p] = heapIdx[i]; heapDist[p] = heapDist[i];
        heapIdx[i] = tv; heapDist[i] = td;
        i = p;
      }
    };
    const popHeap = (): [number, number] => {
      const topV = heapIdx[0];
      const topD = heapDist[0];
      heapLen--;
      if (heapLen > 0) {
        heapIdx[0] = heapIdx[heapLen];
        heapDist[0] = heapDist[heapLen];
        let i = 0;
        while (true) {
          let smallest = i;
          const l = 2 * i + 1;
          const r = 2 * i + 2;
          if (l < heapLen && heapDist[l] < heapDist[smallest]) smallest = l;
          if (r < heapLen && heapDist[r] < heapDist[smallest]) smallest = r;
          if (smallest === i) break;
          const tv = heapIdx[i]; const td = heapDist[i];
          heapIdx[i] = heapIdx[smallest]; heapDist[i] = heapDist[smallest];
          heapIdx[smallest] = tv; heapDist[smallest] = td;
          i = smallest;
        }
      }
      return [topV, topD];
    };

    const seedCount = Math.min(3, candidates.length);
    for (let s = 0; s < seedCount; s++) {
      const sv = candidates[s].v;
      const sd = candidates[s].d * 0.25;
      distArr[sv] = sd;
      pushHeap(sv, sd);
    }

    const maxGeo = h * 1.35;
    while (heapLen > 0) {
      const [u, d] = popHeap();
      if (d > distArr[u] || d > maxGeo) continue;
      const nbs = adj[u];
      for (let k = 0; k < nbs.length; k++) {
        const {to, dist: eDist} = nbs[k];
        const [tx, ty] = sourceVerts[to];
        const penalty = vertZoneAllowed(bIdx, tx, ty) ? 1.0 : 2.6;
        const nd = d + eDist * penalty;
        if (nd < distArr[to]) {
          distArr[to] = nd;
          pushHeap(to, nd);
        }
      }
    }
  }

  const sigma2 = Math.pow(Math.max(0.035, h * 0.055), 2);
  const skinWeights: BoneWeight[][] = sourceVerts.map(([vx, vy, vz], vIdx) => {
    const scored: Array<{boneIndex: number; weight: number}> = [];
    for (let bIdx = 1; bIdx < bones.length; bIdx++) {
      const geoD = boneGeoDist[bIdx][vIdx];
      const bp = bones[bIdx].bindPosition;
      const euclid = Math.hypot(vx - bp[0], vy - bp[1], vz - bp[2]);
      const zonePenalty = vertZoneAllowed(bIdx, vx, vy) ? 1.0 : 2.8;
      // Si el vértice pertenece a una isla topológica desconectada, usar distancia euclídea penalizada
      const effD = geoD < 1e5 ? geoD : euclid * zonePenalty;
      const heat = 1 / (effD * effD + sigma2);
      if (heat > 1e-4) {
        scored.push({boneIndex: bIdx, weight: heat});
      }
    }

    scored.sort((a, b) => b.weight - a.weight);
    const top = scored.slice(0, 3);
    const maxW = top[0]?.weight ?? 0;
    const filtered = top.filter((t) => t.weight >= maxW * 0.06);
    const sum = filtered.reduce((acc, s) => acc + s.weight, 0);
    if (sum <= 1e-8) return [{boneIndex: 1, weight: 1}];

    let accum = 0;
    const out = filtered.map((s, idx) => {
      if (idx === filtered.length - 1) {
        return {boneIndex: s.boneIndex, weight: Number(Math.max(0, 1 - accum).toFixed(4))};
      }
      const wNorm = Number((s.weight / sum).toFixed(4));
      accum += wNorm;
      return {boneIndex: s.boneIndex, weight: wNorm};
    });
    return out;
  });

  return {
    ...mesh,
    restVertices: sourceVerts.map((v) => [...v] as Vec3),
    bones,
    skinWeights,
    importScale: 1,
    sourceFormat: mesh.sourceFormat || 'CoD1 Bip01 Geodesic Heat',
    reconstructionRecipe: mesh.reconstructionRecipe
      ? {...mesh.reconstructionRecipe, autoRigged: true}
      : undefined,
  };
}

/**
 * Genera una animación XANIM_EXPORT v3 de guardia/respiración táctica (48 frames @ 24 fps)
 * sincronizada con los huesos Bip01 de la malla activa mediante cinemática directa jerárquica.
 */
export function generateSoldierIdleXAnim(mesh?: EditableMesh): XAnimClip {
  const numFrames = 48;
  const frameRate = 24;
  const fallbackMesh: EditableMesh =
    mesh && mesh.bones && mesh.bones.length >= 14
      ? mesh
      : autoRigHumanoidCoD1({
          id: 'tmp',
          name: 'tmp',
          vertices: [
            [-0.4, 0, -0.1],
            [0.4, 1.6, 0.1],
          ],
          uvs: [
            [0, 0],
            [1, 1],
          ],
          faces: [[0, 1, 0]],
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          visible: true,
          material: defaultMaterial(),
        });

  const bones = fallbackMesh.bones!;
  const parts = bones.map((b) => b.name);
  const coordScale = fallbackMesh.importScale ?? 1;

  // Posiciones locales respecto al padre en bind pose
  const bindGlobal = bones.map((b) => new THREE.Matrix4().fromArray(b.bindMatrix));
  const localRest = bones.map((b, idx) => {
    if (b.parentIndex >= 0 && bindGlobal[b.parentIndex]) {
      const invParent = bindGlobal[b.parentIndex].clone().invert();
      return invParent.multiply(bindGlobal[idx]);
    }
    return bindGlobal[idx].clone();
  });

  const order = bones.map((_, i) => i).sort((a, b) => bones[a].parentIndex - bones[b].parentIndex);
  const frames: XAnimFrame[] = [];

  const rotEuler = new THREE.Euler();
  const rotQuat = new THREE.Quaternion();
  const localDelta = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();

  for (let f = 0; f < numFrames; f++) {
    const phase = (f / numFrames) * Math.PI * 2;
    const breath = Math.sin(phase);
    const scan = Math.sin(phase * 0.5);

    const worldMats: THREE.Matrix4[] = bones.map(() => new THREE.Matrix4());
    const frameParts: Record<number, XAnimBonePose> = {};

    for (const bi of order) {
      const b = bones[bi];
      const name = b.name;

      let dx = 0;
      let dy = 0;
      let dz = 0;
      let rx = 0;
      let ry = 0;
      let rz = 0;

      if (name === 'Bip01 Pelvis') {
        dy = breath * 0.007;
      } else if (name === 'Bip01 Spine') {
        rx = breath * 0.015;
      } else if (name === 'Bip01 Spine1') {
        rx = breath * 0.025;
      } else if (name === 'Bip01 Head') {
        ry = scan * 0.14;
        rx = Math.cos(phase) * 0.035;
      } else if (name === 'Bip01 R UpperArm') {
        rz = 0.025 * breath;
        rx = 0.03 * scan;
      } else if (name === 'Bip01 L UpperArm') {
        rz = -0.025 * breath;
        rx = -0.03 * scan;
      } else if (name === 'Bip01 R Forearm') {
        rx = -0.04 + 0.02 * breath;
      } else if (name === 'Bip01 L Forearm') {
        rx = -0.04 - 0.02 * breath;
      }

      rotEuler.set(rx, ry, rz, 'XYZ');
      rotQuat.setFromEuler(rotEuler);
      localDelta.makeRotationFromQuaternion(rotQuat);
      localDelta.setPosition(dx, dy, dz);

      const localMat = localRest[bi].clone().multiply(localDelta);
      if (b.parentIndex >= 0 && worldMats[b.parentIndex]) {
        worldMats[bi].multiplyMatrices(worldMats[b.parentIndex], localMat);
      } else {
        worldMats[bi].copy(localMat);
      }

      // Almacenar en escala sin normalizar si coordScale != 1 para compatibilidad directa con evaluateSkinnedMeshAtFrame
      const unscaledMat = worldMats[bi].clone();
      tmpPos.setFromMatrixPosition(unscaledMat).divideScalar(Math.max(coordScale, 1e-5));
      unscaledMat.setPosition(tmpPos);

      frameParts[bi] = {
        position: [tmpPos.x, tmpPos.y, tmpPos.z],
        scale: [1, 1, 1],
        matrix: Array.from(unscaledMat.elements),
      };
    }

    frames.push({frameNumber: f, parts: frameParts});
  }

  return {
    id: createId('xanim'),
    name: 'soldado_cod1_guardia_idle',
    version: 3,
    frameRate,
    parts,
    frames,
    notetracks: [
      {frame: 12, name: 'breath_in'},
      {frame: 36, name: 'guard_scan'},
    ],
  };
}
