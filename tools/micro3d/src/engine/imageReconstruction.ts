import * as THREE from 'three';
import {
  HARDWARE_PROFILES,
  type AutoCalibrationInfo,
  type EditableMesh,
  type HardwareProfile,
  type PointCloudCameraPose,
  type PointCloudData,
  type ReferenceImage,
  type TargetDimensions,
  type TriFace,
  type Vec2,
  type Vec3,
  type ViewRole,
} from '../types/studio';
import {
  applyUVProjection,
  createId,
  defaultMaterial,
  laplacianSmooth,
  scaleMeshToDimensions,
} from './meshEngine';
import {generateMeshLods} from './lodEngine';
import {runGpuPreprocessOffline} from './gpuDepthEngine';
import type {
  DistanceReliefOutput,
  ProceduralRefineOutput,
  TaubinSmoothOutput,
} from './meshWorker';
import {meshWorkerPool} from './meshWorkerPool';
import {
  computeAdaptiveParams,
  computeMeshQualityScore,
  extractImageSignature,
  loadProceduralBrain,
  recordGenerationOutcome,
  recordRefinementOutcome,
  type ProceduralBrainState,
} from './proceduralBrain';

export type TexturedGenerationStyle =
  | 'coh1_prop'
  | 'cod1_hard'
  | 'cod1_parts'
  | 'dao_organic'
  | 'lathe_360'
  | 'trellis_ovoxel'
  | 'tripo_volumetric';

export interface GenerationEngineStats {
  usedGpu: boolean;
  gpuName: string;
  usedWorkers: boolean;
  workerThreads: number;
  usedAiDepth: boolean;
  qualityScore: number;
  proceduralLevel: number;
  calibrationNote: string;
}

function yieldBatch(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

async function decodeImagePixels(
  dataUrl: string,
  targetSize?: number,
): Promise<{width: number; height: number; data: Uint8ClampedArray}> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo decodificar la imagen de referencia.'));
    el.src = dataUrl;
  });

  let w = img.width;
  let h = img.height;
  if (targetSize && Math.max(w, h) > targetSize) {
    const ratio = targetSize / Math.max(w, h);
    w = Math.max(8, Math.round(w * ratio));
    h = Math.max(8, Math.round(h * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Contexto 2D no disponible.');
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  return {width: w, height: h, data: imageData.data};
}

export async function processUploadedReferenceImage(
  file: File,
  role: ViewRole,
  profile: HardwareProfile,
): Promise<ReferenceImage> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Error leyendo archivo de imagen.'));
    reader.readAsDataURL(file);
  });

  return createReferenceFromDataUrl(file.name, rawUrl, role, profile);
}

export async function createReferenceFromDataUrl(
  name: string,
  rawUrl: string,
  role: ViewRole,
  profile: HardwareProfile,
): Promise<ReferenceImage> {
  const cfg = HARDWARE_PROFILES[profile];
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
    el.src = rawUrl;
  });

  const origW = img.width;
  const origH = img.height;
  const scale = Math.min(1, cfg.maxImageDimension / Math.max(origW, origH, 1));
  const procW = Math.max(16, Math.round(origW * scale));
  const procH = Math.max(16, Math.round(origH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = procW;
  canvas.height = procH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear lienzo de procesamiento.');
  ctx.drawImage(img, 0, 0, procW, procH);
  const resizedDataUrl = canvas.toDataURL('image/png');

  const pixels = ctx.getImageData(0, 0, procW, procH).data;
  const kpCount = detectKeypointsFastCPU(pixels, procW, procH, 80).length;

  return {
    id: createId('ref'),
    name,
    role,
    originalWidth: origW,
    originalHeight: origH,
    processedWidth: procW,
    processedHeight: procH,
    dataUrl: resizedDataUrl,
    keypointsCount: kpCount,
  };
}

/**
 * Segmentación automática avanzada para fotos con fondo uniforme, degradado de estudio o sombra de suelo:
 * 1. Estima color de fondo por fila (bordes izq/der suavizados verticalmente).
 * 2. Calcula distancia perceptual RGB + cromaticidad (separa objetos de color sobre fondo gris neutro).
 * 3. Umbral automático Otsu combinado con sesgo del usuario.
 * 4. Flood-fill BFS desde los bordes de la imagen para rellenar huecos internos del objeto.
 * 5. Supresión de sombras proyectadas en el suelo inferior y limpieza morfológica 3×3.
 */
export function autoSegmentForegroundMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  thresholdBias = 42,
  invert = false,
  autoThreshold = true,
): Uint8Array {
  const total = w * h;
  if (total === 0) return new Uint8Array(0);

  // 1. Estimar perfil de fondo por fila desde franjas laterales (4 px a cada lado)
  const rawLeftR = new Float32Array(h);
  const rawLeftG = new Float32Array(h);
  const rawLeftB = new Float32Array(h);
  const rawRightR = new Float32Array(h);
  const rawRightG = new Float32Array(h);
  const rawRightB = new Float32Array(h);
  const strip = Math.min(4, Math.max(1, Math.floor(w * 0.03)));

  for (let y = 0; y < h; y++) {
    let lr = 0;
    let lg = 0;
    let lb = 0;
    let rr = 0;
    let rg = 0;
    let rb = 0;
    for (let dx = 0; dx < strip; dx++) {
      const li = (y * w + dx) * 4;
      const ri = (y * w + (w - 1 - dx)) * 4;
      lr += data[li];
      lg += data[li + 1];
      lb += data[li + 2];
      rr += data[ri];
      rg += data[ri + 1];
      rb += data[ri + 2];
    }
    rawLeftR[y] = lr / strip;
    rawLeftG[y] = lg / strip;
    rawLeftB[y] = lb / strip;
    rawRightR[y] = rr / strip;
    rawRightG[y] = rg / strip;
    rawRightB[y] = rb / strip;
  }

  // Suavizado vertical 5 filas para resistir pequeñas variaciones o viñeteado
  const bgLeftR = new Float32Array(h);
  const bgLeftG = new Float32Array(h);
  const bgLeftB = new Float32Array(h);
  const bgRightR = new Float32Array(h);
  const bgRightG = new Float32Array(h);
  const bgRightB = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    let lr = 0, lg = 0, lb = 0, rr = 0, rg = 0, rb = 0;
    for (let dy = -2; dy <= 2; dy++) {
      const yy = Math.min(h - 1, Math.max(0, y + dy));
      lr += rawLeftR[yy];
      lg += rawLeftG[yy];
      lb += rawLeftB[yy];
      rr += rawRightR[yy];
      rg += rawRightG[yy];
      rb += rawRightB[yy];
      cnt++;
    }
    bgLeftR[y] = lr / cnt;
    bgLeftG[y] = lg / cnt;
    bgLeftB[y] = lb / cnt;
    bgRightR[y] = rr / cnt;
    bgRightG[y] = rg / cnt;
    bgRightB[y] = rb / cnt;
  }

  // 2. Distancia perceptual + cromaticidad
  const scores = new Float32Array(total);
  const chromaDiffs = new Float32Array(total);
  const lumaDiffs = new Float32Array(total);
  const hist = new Uint32Array(256);

  for (let y = 0; y < h; y++) {
    const lr = bgLeftR[y], lg = bgLeftG[y], lb = bgLeftB[y];
    const rr = bgRightR[y], rg = bgRightG[y], rb = bgRightB[y];
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      if (data[p + 3] < 40) {
        scores[i] = 0;
        hist[0]++;
        continue;
      }
      const tx = w > 1 ? x / (w - 1) : 0;
      const bR = lr + (rr - lr) * tx;
      const bG = lg + (rg - lg) * tx;
      const bB = lb + (rb - lb) * tx;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const dr = r - bR;
      const dg = g - bG;
      const db = b - bB;

      const rgbDist = Math.sqrt(0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
      const cRg = (r - g) - (bR - bG);
      const cGb = (g - b) - (bG - bB);
      const chromaDist = Math.hypot(cRg, cGb);

      const score = rgbDist * 0.72 + chromaDist * 0.88;
      scores[i] = score;
      chromaDiffs[i] = chromaDist;
      lumaDiffs[i] = (0.299 * dr + 0.587 * dg + 0.114 * db);
      hist[Math.min(255, Math.max(0, Math.round(score)))]++;
    }
  }

  // 3. Umbral automático Otsu
  let effectiveThr = Math.max(14, Math.min(125, thresholdBias * 0.95));
  if (autoThreshold) {
    let sumAll = 0;
    for (let k = 0; k < 256; k++) sumAll += k * hist[k];
    let sumB = 0;
    let wB = 0;
    let maxVar = -1;
    let otsuThr = 28;

    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = total - wB;
      if (wF === 0) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sumAll - sumB) / wF;
      const betweenVar = wB * wF * (mB - mF) * (mB - mF);
      if (betweenVar > maxVar) {
        maxVar = betweenVar;
        otsuThr = t;
      }
    }

    const userOffset = (thresholdBias - 42) * 0.55;
    effectiveThr = Math.max(15, Math.min(96, otsuThr * 0.76 + userOffset));
  }

  // 4. Máscara candidata + supresión de sombras suaves de estudio en el suelo inferior
  const rawFg = new Uint8Array(total);
  const floorBandY = Math.floor(h * 0.84);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (data[i * 4 + 3] < 40) {
        rawFg[i] = 0;
        continue;
      }
      let fg = scores[i] > effectiveThr ? 1 : 0;

      // Suprimir sombra suave proyectada en el suelo (sin color, solo leve oscurecimiento gris)
      if (fg === 1 && y >= floorBandY) {
        const isShadow =
          chromaDiffs[i] < 15 &&
          lumaDiffs[i] < 0 &&
          scores[i] < effectiveThr * 1.85;
        if (isShadow) fg = 0;
      }
      rawFg[i] = fg;
    }
  }

  // 5. Flood-fill BFS conectado a los bordes para aislar el fondo real y cerrar huecos internos
  const visitedBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const tryPushBg = (idx: number) => {
    if (visitedBg[idx] === 0 && rawFg[idx] === 0) {
      visitedBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPushBg(x);
    tryPushBg((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    tryPushBg(y * w);
    tryPushBg(y * w + (w - 1));
  }

  while (qHead < qTail) {
    const curr = queue[qHead++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    if (cx > 0) tryPushBg(curr - 1);
    if (cx + 1 < w) tryPushBg(curr + 1);
    if (cy > 0) tryPushBg(curr - w);
    if (cy + 1 < h) tryPushBg(curr + w);
  }

  const filled = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    filled[i] = visitedBg[i] === 1 ? 0 : 1;
  }

  // 6. Limpieza morfológica 3×3 (elimina ruido de 1 px sin comer dedos ni correas)
  const clean = new Uint8Array(filled);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      let nSum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const row = (y + dy) * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          nSum += filled[row + x + dx];
        }
      }
      if (filled[idx] === 1 && nSum <= 2) clean[idx] = 0;
      else if (filled[idx] === 0 && nSum >= 6) clean[idx] = 1;
    }
  }

  if (invert) {
    for (let i = 0; i < total; i++) {
      clean[i] = clean[i] === 1 ? 0 : 1;
    }
  }

  return clean;
}

/**
 * Segmenta fondo vs objeto usando segmentación de estudio + umbral calibrado.
 */
function buildForegroundMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  threshold: number,
  invert: boolean,
  autoThreshold = true,
): Uint8Array {
  return autoSegmentForegroundMask(data, w, h, threshold, invert, autoThreshold);
}

/**
 * Calibración automática de Umbral, Volumen y Profundidad 3D a partir de píxeles:
 * analiza ruido de bordes, contraste sujeto/fondo, relación de aspecto y espesor local.
 */
export function autoAnalyzeSingleImagePixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): AutoCalibrationInfo {
  const total = Math.max(1, w * h);
  let borderMean = 0;
  let borderSq = 0;
  let borderCnt = 0;
  for (let y = 0; y < h; y += 2) {
    for (const x of [0, 1, w - 2, w - 1]) {
      if (x < 0 || x >= w) continue;
      const p = (y * w + x) * 4;
      const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      borderMean += l;
      borderSq += l * l;
      borderCnt++;
    }
  }
  borderMean /= Math.max(1, borderCnt);
  const borderStd = Math.sqrt(Math.max(0, borderSq / Math.max(1, borderCnt) - borderMean * borderMean));

  // Umbral óptimo calibrado al ruido de fondo
  const recommendedThreshold = Math.round(
    Math.max(24, Math.min(62, 30 + borderStd * 1.15)),
  );

  // autoSegmentForegroundMask usa distancia perceptual (funciona tanto en fondo oscuro como claro)
  const mask = autoSegmentForegroundMask(data, w, h, recommendedThreshold, false, true);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let fgCount = 0;
  let fgLumaSum = 0;
  let fgLumaSq = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (mask[idx] === 1) {
        fgCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        const p = idx * 4;
        const l = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
        fgLumaSum += l;
        fgLumaSq += l * l;
      }
    }
  }

  if (fgCount < Math.max(20, total * 0.01) || maxX <= minX || maxY <= minY) {
    return {
      threshold: recommendedThreshold,
      depthFactor: 0.62,
      invertMask: false,
      aspectRatio: w / Math.max(1, h),
      fillRatio: 0.35,
      profileSummary: `Auto: Umbral ${recommendedThreshold} · Prof. 0.62 (silueta estándar)`,
    };
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const aspectRatio = cropW / Math.max(1, cropH);
  const fillRatio = fgCount / Math.max(1, cropW * cropH);
  const meanFgLuma = fgLumaSum / fgCount;
  const shadingStd = Math.sqrt(Math.max(0, fgLumaSq / fgCount - meanFgLuma * meanFgLuma));

  // Medir grosor medio horizontal dentro del recorte (distingue torso/brazos vs bloques sólidos vs herramientas finas)
  let rowWidths = 0;
  let activeRows = 0;
  for (let y = minY; y <= maxY; y++) {
    let rowFg = 0;
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * w + x] === 1) rowFg++;
    }
    if (rowFg > 0) {
      rowWidths += rowFg / cropW;
      activeRows++;
    }
  }
  const avgRowFill = rowWidths / Math.max(1, activeRows);

  // Calcular profundidad volumétrica óptima según morfología detectada
  let depthFactor = 0.65;
  let shapeTag = 'Prop equilibrado';
  if (fillRatio >= 0.56 && aspectRatio >= 0.65 && aspectRatio <= 1.55) {
    // Objeto compacto / casco / recipiente / caja
    depthFactor = 0.88 + Math.min(0.22, shadingStd * 0.65);
    shapeTag = 'Volumen compacto';
  } else if (avgRowFill <= 0.44 && aspectRatio >= 0.5 && aspectRatio <= 1.25) {
    // Personaje / soldado con extremidades separadas (A-pose / T-pose)
    depthFactor = 0.72 + Math.min(0.16, shadingStd * 0.55);
    shapeTag = 'Anatomía / Pose A';
  } else if (fillRatio < 0.25 || aspectRatio > 2.2 || aspectRatio < 0.32) {
    // Herramienta / arma / pieza delgada
    depthFactor = 0.42 + Math.min(0.14, shadingStd * 0.4);
    shapeTag = 'Perfil alargado';
  } else {
    depthFactor = 0.64 + Math.min(0.22, fillRatio * 0.35 + shadingStd * 0.35);
  }

  depthFactor = Number(Math.max(0.32, Math.min(1.18, depthFactor)).toFixed(2));

  return {
    threshold: recommendedThreshold,
    depthFactor,
    invertMask: false,
    aspectRatio: Number(aspectRatio.toFixed(3)),
    fillRatio: Number(fillRatio.toFixed(3)),
    profileSummary: `Auto (${shapeTag}): Umbral ${recommendedThreshold} · Prof. ${depthFactor.toFixed(2)}`,
  };
}

function traceLargestContour(mask: Uint8Array, w: number, h: number): Vec2[] {
  // Encontrar píxel inicial más alto-izquierdo dentro del objeto
  let startX = -1;
  let startY = -1;
  for (let y = 1; y < h - 1 && startX === -1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (mask[y * w + x] === 1) {
        startX = x;
        startY = y;
        break;
      }
    }
  }
  if (startX === -1) return [];

  // Moore-Neighbor contour tracing (8 vecinos en sentido horario)
  const dirs = [
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
  ];

  const contour: Vec2[] = [[startX, startY]];
  let cx = startX;
  let cy = startY;
  let backDir = 6; // oeste

  const maxSteps = w * h * 2;
  for (let step = 0; step < maxSteps; step++) {
    let found = false;
    for (let i = 0; i < 8; i++) {
      const dirIdx = (backDir + i) % 8;
      const nx = cx + dirs[dirIdx][0];
      const ny = cy + dirs[dirIdx][1];
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx] === 1) {
        if (nx === startX && ny === startY && contour.length > 4) {
          return contour;
        }
        contour.push([nx, ny]);
        cx = nx;
        cy = ny;
        backDir = (dirIdx + 5) % 8;
        found = true;
        break;
      }
    }
    if (!found) break;
  }

  return contour;
}

function simplifyDouglasPeucker(points: Vec2[], epsilon: number): Vec2[] {
  if (points.length <= 4) return points;
  let maxDist = 0;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    let dist = 0;
    if (lenSq < 1e-6) {
      dist = Math.hypot(p[0] - first[0], p[1] - first[1]);
    } else {
      const t = ((p[0] - first[0]) * dx + (p[1] - first[1]) * dy) / lenSq;
      const projX = first[0] + t * dx;
      const projY = first[1] + t * dy;
      dist = Math.hypot(p[0] - projX, p[1] - projY);
    }
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyDouglasPeucker(points.slice(0, index + 1), epsilon);
    const right = simplifyDouglasPeucker(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/**
 * MODO A: IMAGEN ÚNICA
 * Extrae contorno, limpia el fondo, simplifica la silueta y extruye en 3D con textura fotográfica.
 */
export async function reconstructSingleImageSilhouette(params: {
  reference: ReferenceImage;
  profile: HardwareProfile;
  threshold: number;
  depth: number;
  bevel: boolean;
  invertMask: boolean;
  applyPhotoTexture: boolean;
  targetDimensions: TargetDimensions;
  autoSegment?: boolean;
  preserveAspect?: boolean;
}): Promise<{mesh: EditableMesh; contourPoints: number}> {
  const {
    reference,
    profile,
    threshold,
    depth,
    bevel,
    invertMask,
    applyPhotoTexture,
    targetDimensions,
    autoSegment = true,
    preserveAspect = true,
  } = params;
  const cfg = HARDWARE_PROFILES[profile];
  const analyzeSize = Math.min(cfg.maxImageDimension, 256);
  const {width, height, data} = await decodeImagePixels(reference.dataUrl, analyzeSize);

  const mask = buildForegroundMask(data, width, height, threshold, invertMask, autoSegment);
  let contour = traceLargestContour(mask, width, height);

  // Respaldo: envolvente por filas si el contorno principal es muy pequeño
  if (contour.length < 8) {
    const leftPts: Vec2[] = [];
    const rightPts: Vec2[] = [];
    for (let y = 0; y < height; y += 2) {
      let minX = width;
      let maxX = -1;
      for (let x = 0; x < width; x++) {
        if (mask[y * width + x] === 1) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
      if (maxX > minX) {
        leftPts.push([minX, y]);
        rightPts.unshift([maxX, y]);
      }
    }
    contour = [...leftPts, ...rightPts];
  }

  if (contour.length < 3) {
    throw new Error(
      'No se detectó una silueta clara. Ajusta el umbral de fondo o activa "Invertir máscara".',
    );
  }

  const epsilon = cfg.silhouetteStep * 0.85;
  let simplified = simplifyDouglasPeucker(contour, epsilon);
  if (simplified.length > 72) {
    const stride = Math.ceil(simplified.length / 72);
    simplified = simplified.filter((_, idx) => idx % stride === 0);
  }
  if (simplified.length < 3) simplified = contour.slice(0, 12);

  // Normalizar contorno a coordenadas centradas (-0.7..0.7)
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of simplified) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(maxX - minX, maxY - minY, 1);

  const shapePts = simplified.map(
    ([x, y]) => new THREE.Vector2((x - (minX + maxX) / 2) / span, (maxY - y) / span),
  );

  const shape = new THREE.Shape(shapePts);
  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.08, depth),
    steps: cfg.extrudeDepthSteps,
    bevelEnabled: bevel,
    bevelThickness: bevel ? Math.min(0.05, depth * 0.15) : 0,
    bevelSize: bevel ? 0.025 : 0,
    bevelSegments: bevel ? 2 : 0,
    curveSegments: 4,
  });

  const pos = extrudeGeo.getAttribute('position');
  const rawVerts: Vec3[] = [];
  const rawUvs: Vec2[] = [];
  const vertMap = new Map<string, number>();
  const faces: TriFace[] = [];

  for (let i = 0; i < pos.count; i += 3) {
    const tri: number[] = [];
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const vx = pos.getX(idx);
      const vy = pos.getY(idx);
      const vz = pos.getZ(idx) - depth / 2;
      const key = `${vx.toFixed(4)}_${vy.toFixed(4)}_${vz.toFixed(4)}`;
      let vIndex = vertMap.get(key);
      if (vIndex === undefined) {
        vIndex = rawVerts.length;
        vertMap.set(key, vIndex);
        rawVerts.push([vx, vy, vz]);
        // Proyección UV alineada a la imagen original
        const imgU = (vx * span + (minX + maxX) / 2) / width;
        const imgV = 1 - (maxY - vy * span) / height;
        rawUvs.push([
          Math.max(0, Math.min(1, imgU)),
          Math.max(0, Math.min(1, imgV)),
        ]);
      }
      tri.push(vIndex);
    }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) {
      faces.push([tri[0], tri[1], tri[2]]);
    }
  }
  extrudeGeo.dispose();

  const rawMesh: EditableMesh = {
    id: createId('mesh'),
    name: `Silueta_${reference.name.replace(/\.[^/.]+$/, '')}`,
    vertices: rawVerts,
    uvs: rawUvs,
    faces,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    material: {
      ...defaultMaterial('#93A3B8'),
      uvProjection: 'planar',
      textureDataUrl: applyPhotoTexture ? reference.dataUrl : undefined,
      textureName: applyPhotoTexture ? reference.name : undefined,
    },
  };

  const cropAspect = (maxX - minX + 1) / Math.max(1, maxY - minY + 1);
  const finalW = preserveAspect
    ? Math.max(1, targetDimensions.height * cropAspect)
    : targetDimensions.width;

  const scaled = scaleMeshToDimensions(
    rawMesh,
    finalW,
    targetDimensions.height,
    Math.max(targetDimensions.depth * depth, finalW * 0.18),
  );

  // Preservar UV proyectado de la foto si el usuario lo activó
  if (applyPhotoTexture) {
    scaled.uvs = rawUvs;
  }

  return {mesh: generateMeshLods(scaled), contourPoints: simplified.length};
}

/**
 * MODO B: MULTIVISTA
 * Reconstrucción suave Surface Nets + atlas multiperspectiva compatible con Frontal, Lateral, Trasera, Lateral Izq. y Superior.
 */
export async function reconstructMultiviewVisualHull(params: {
  references: ReferenceImage[];
  profile: HardwareProfile;
  threshold: number;
  smoothIterations: number;
  targetDimensions: TargetDimensions;
  onProgress?: (pct: number, label: string) => void;
}): Promise<EditableMesh> {
  return reconstructFourViewModel({
    references: params.references,
    profile: params.profile,
    threshold: params.threshold,
    autoParams: false,
    smoothIterations: params.smoothIterations,
    targetDimensions: params.targetDimensions,
    useWorkers: true,
    onProgress: params.onProgress,
  });
}

interface CpuKeypoint {
  x: number;
  y: number;
  score: number;
  rgb: [number, number, number];
  descriptor: number[];
}

/**
 * Detector ligero de puntos característicos estilo FAST/gradiente para CPU sin SIMD/AVX.
 */
function detectKeypointsFastCPU(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  maxPoints: number,
): CpuKeypoint[] {
  const candidates: CpuKeypoint[] = [];
  const step = 3;

  const lumaAt = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };

  for (let y = 4; y < h - 4; y += step) {
    for (let x = 4; x < w - 4; x += step) {
      const c = lumaAt(x, y);
      const n = lumaAt(x, y - 3);
      const s = lumaAt(x, y + 3);
      const e = lumaAt(x + 3, y);
      const we = lumaAt(x - 3, y);

      const gx = Math.abs(e - we);
      const gy = Math.abs(s - n);
      const cornerScore = Math.min(gx, gy) + 0.25 * (Math.abs(c - n) + Math.abs(c - e));

      if (cornerScore > 18) {
        const desc: number[] = [];
        for (let dy = -2; dy <= 2; dy += 2) {
          for (let dx = -2; dx <= 2; dx += 2) {
            desc.push(lumaAt(x + dx, y + dy) - c);
          }
        }
        const p = (y * w + x) * 4;
        candidates.push({
          x: x / w,
          y: y / h,
          score: cornerScore,
          rgb: [data[p] / 255, data[p + 1] / 255, data[p + 2] / 255],
          descriptor: desc,
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, maxPoints);
}

/**
 * MODO C: FOTOGRAMETRÍA LIGERA
 * Detecta puntos característicos, encuentra correspondencias, estima cámaras,
 * construye nube de puntos dispersa y triangula una malla simplificada.
 */
export async function reconstructLightweightPhotogrammetry(params: {
  references: ReferenceImage[];
  profile: HardwareProfile;
  targetDimensions: TargetDimensions;
  onProgress?: (pct: number, label: string) => void;
}): Promise<{mesh: EditableMesh; pointCloud: PointCloudData; updatedReferences: ReferenceImage[]}> {
  const {references, profile, targetDimensions, onProgress} = params;
  if (references.length < 2) {
    throw new Error('Se necesitan al menos 2 fotografías para estimar correspondencias y profundidad.');
  }

  const cfg = HARDWARE_PROFILES[profile];
  const analyzeSize = Math.min(cfg.maxImageDimension, 220);

  onProgress?.(10, 'Detectando puntos característicos por CPU...');
  const perPhotoKps: CpuKeypoint[][] = [];
  const updatedReferences: ReferenceImage[] = [];

  for (let i = 0; i < references.length; i++) {
    const ref = references[i];
    const {width, height, data} = await decodeImagePixels(ref.dataUrl, analyzeSize);
    const kps = detectKeypointsFastCPU(
      data,
      width,
      height,
      Math.max(40, Math.round(cfg.photogrammetryMaxPoints / references.length) * 2),
    );
    perPhotoKps.push(kps);
    updatedReferences.push({...ref, keypointsCount: kps.length});
    onProgress?.(15 + Math.round(((i + 1) / references.length) * 25), `Puntos detectados en foto ${i + 1}/${references.length}`);
    await yieldBatch();
  }

  onProgress?.(45, 'Comparando descriptores y estimando poses de cámara...');
  const cameras: PointCloudCameraPose[] = [];
  const points: Vec3[] = [];
  const colors: Vec3[] = [];
  let matchesCount = 0;

  const numViews = references.length;
  for (let i = 0; i < numViews; i++) {
    const angle = (i / numViews) * Math.PI * 2;
    cameras.push({
      id: references[i].id,
      label: `Cámara ${i + 1}`,
      position: [Math.sin(angle) * 2.4, 0.9, Math.cos(angle) * 2.4],
      lookAt: [0, 0.65, 0],
    });
  }

  // Correspondencia entre pares adyacentes y triangulación dispersa acotada
  for (let i = 0; i < numViews; i++) {
    const nextIdx = (i + 1) % numViews;
    const kpsA = perPhotoKps[i];
    const kpsB = perPhotoKps[nextIdx];
    const angleA = (i / numViews) * Math.PI * 2;

    for (const kpA of kpsA) {
      let bestDist = Infinity;
      let bestKp: CpuKeypoint | null = null;
      for (const kpB of kpsB) {
        if (Math.abs(kpA.y - kpB.y) > 0.14) continue; // restricción epipolar horizontal aproximada
        let d = 0;
        for (let k = 0; k < kpA.descriptor.length; k++) {
          const diff = kpA.descriptor[k] - kpB.descriptor[k];
          d += diff * diff;
        }
        if (d < bestDist) {
          bestDist = d;
          bestKp = kpB;
        }
      }

      if (bestKp && bestDist < 3800) {
        matchesCount++;
        const u = kpA.x - 0.5;
        const v = 1 - kpA.y;
        const parallax = Math.abs(kpA.x - bestKp.x);
        const radius = Math.max(0.18, Math.min(0.68, 0.55 - parallax * 0.6));
        const localAngle = angleA + u * 1.1;

        points.push([
          Math.sin(localAngle) * radius,
          Math.max(0.05, Math.min(1.4, v * 1.35)),
          Math.cos(localAngle) * radius,
        ]);
        colors.push(kpA.rgb);
      }
    }
    await yieldBatch();
  }

  if (points.length < 12) {
    throw new Error(
      'No se hallaron suficientes correspondencias entre las fotos. Usa imágenes del mismo objeto con textura visible.',
    );
  }

  onProgress?.(75, 'Generando malla simplificada desde nube dispersa...');

  // Reconstruir malla cilíndrica radial adaptada a los puntos dispersos
  const rings = profile === 'ULTRALIGERO' ? 7 : profile === 'EQUILIBRADO' ? 10 : 14;
  const sectors = profile === 'ULTRALIGERO' ? 12 : profile === 'EQUILIBRADO' ? 18 : 24;

  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const heightSpan = Math.max(maxY - minY, 0.2);

  const vertices: Vec3[] = [];
  const faces: TriFace[] = [];

  // Centros tapa inferior y superior
  vertices.push([0, minY, 0], [0, maxY, 0]);

  for (let r = 0; r <= rings; r++) {
    const ty = r / rings;
    const y = minY + ty * heightSpan;
    for (let s = 0; s < sectors; s++) {
      const theta = (s / sectors) * Math.PI * 2;
      let weightedR = 0;
      let weightSum = 0;

      for (const p of points) {
        const pTheta = Math.atan2(p[0], p[2]);
        let dTheta = Math.abs(pTheta - theta);
        if (dTheta > Math.PI) dTheta = Math.PI * 2 - dTheta;
        const dy = Math.abs(p[1] - y) / heightSpan;
        const w = Math.exp(-(dTheta * dTheta * 3.5 + dy * dy * 14));
        const pr = Math.hypot(p[0], p[2]);
        weightedR += pr * w;
        weightSum += w;
      }

      const finalR = weightSum > 1e-4 ? weightedR / weightSum : 0.35;
      // Estrechamiento suave en extremos
      const capScale = r === 0 || r === rings ? 0.55 : 1.0;
      vertices.push([
        Math.sin(theta) * finalR * capScale,
        y,
        Math.cos(theta) * finalR * capScale,
      ]);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sectors; s++) {
      const sn = (s + 1) % sectors;
      const a = 2 + r * sectors + s;
      const b = 2 + r * sectors + sn;
      const c = 2 + (r + 1) * sectors + sn;
      const d = 2 + (r + 1) * sectors + s;
      faces.push([a, b, c], [a, c, d]);
    }
  }

  // Tapas
  for (let s = 0; s < sectors; s++) {
    const sn = (s + 1) % sectors;
    faces.push([0, 2 + sn, 2 + s]);
    const topBase = 2 + rings * sectors;
    faces.push([1, topBase + s, topBase + sn]);
  }

  let mesh: EditableMesh = applyUVProjection(
    {
      id: createId('mesh'),
      name: 'Fotogrametria_Malla',
      vertices,
      uvs: vertices.map(() => [0, 0]),
      faces,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      material: {
        ...defaultMaterial('#9AA7B8'),
        uvProjection: 'cylindrical',
        textureDataUrl: references[0].dataUrl,
        textureName: references[0].name,
      },
    },
    'cylindrical',
  );

  mesh = scaleMeshToDimensions(
    mesh,
    targetDimensions.width,
    targetDimensions.height,
    targetDimensions.depth,
  );
  mesh = generateMeshLods(mesh);

  onProgress?.(100, 'Reconstrucción por fotogrametría finalizada');

  return {
    mesh,
    pointCloud: {
      points: points.slice(0, cfg.photogrammetryMaxPoints),
      colors: colors.slice(0, cfg.photogrammetryMaxPoints),
      matchesCount,
      cameras,
    },
    updatedReferences,
  };
}

function computeDistanceField(mask: Uint8Array, w: number, h: number): Float32Array {
  const dist = new Float32Array(w * h);
  const INF = 1e6;
  for (let i = 0; i < w * h; i++) {
    dist[i] = mask[i] === 1 ? INF : 0;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - w] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - w - 1] + 1.414);
      if (x + 1 < w && y > 0) d = Math.min(d, dist[i - w + 1] + 1.414);
      dist[i] = d;
    }
  }

  let maxDist = 1;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x + 1 < w) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < h) d = Math.min(d, dist[i + w] + 1);
      if (x + 1 < w && y + 1 < h) d = Math.min(d, dist[i + w + 1] + 1.414);
      if (x > 0 && y + 1 < h) d = Math.min(d, dist[i + w - 1] + 1.414);
      dist[i] = d;
      if (d > maxDist) maxDist = d;
    }
  }

  for (let i = 0; i < dist.length; i++) {
    dist[i] /= maxDist;
  }
  return dist;
}

function applyCavityMicroAoToRgba(
  rgba: Uint8ClampedArray,
  size: number,
  aoStrength = 0.16,
): void {
  if (aoStrength <= 0.005 || size < 4) return;
  const lum = new Float32Array(size * size);
  for (let i = 0; i < lum.length; i++) {
    const p = i * 4;
    lum[i] = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
  }
  const strength = Math.min(0.65, aoStrength * 2.4);
  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const idx = row + x;
      const localAvg =
        (lum[idx - size - 1] +
          lum[idx - size] +
          lum[idx - size + 1] +
          lum[idx - 1] +
          lum[idx + 1] +
          lum[idx + size - 1] +
          lum[idx + size] +
          lum[idx + size + 1]) *
        0.125;
      const cavity = Math.max(0, localAvg - lum[idx]);
      if (cavity > 0.01) {
        const factor = Math.max(0.58, 1 - cavity * strength * 3.2);
        const p = idx * 4;
        rgba[p] = Math.round(rgba[p] * factor);
        rgba[p + 1] = Math.round(rgba[p + 1] * factor);
        rgba[p + 2] = Math.round(rgba[p + 2] * factor);
      }
    }
  }
}

function bakeNormalMapFromRgba(
  rgba: Uint8ClampedArray,
  srcSize: number,
  normalStrength = 2.0,
): string | undefined {
  if (typeof document === 'undefined' || srcSize < 4 || normalStrength <= 0.01) {
    return undefined;
  }
  const outSize = Math.min(512, srcSize);
  const step = Math.max(1, Math.floor(srcSize / outSize));
  const lum = new Float32Array(outSize * outSize);
  for (let y = 0; y < outSize; y++) {
    const sy = Math.min(srcSize - 1, y * step);
    for (let x = 0; x < outSize; x++) {
      const sx = Math.min(srcSize - 1, x * step);
      const p = (sy * srcSize + sx) * 4;
      lum[y * outSize + x] =
        (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  const img = ctx.createImageData(outSize, outSize);
  const dst = img.data;
  const amp = normalStrength * 1.4;

  const sampleLum = (x: number, y: number) =>
    lum[Math.max(0, Math.min(outSize - 1, y)) * outSize + Math.max(0, Math.min(outSize - 1, x))];

  for (let y = 0; y < outSize; y++) {
    for (let x = 0; x < outSize; x++) {
      const tl = sampleLum(x - 1, y - 1);
      const t = sampleLum(x, y - 1);
      const tr = sampleLum(x + 1, y - 1);
      const l = sampleLum(x - 1, y);
      const r = sampleLum(x + 1, y);
      const bl = sampleLum(x - 1, y + 1);
      const b = sampleLum(x, y + 1);
      const br = sampleLum(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * amp;
      let ny = dY * amp;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const p = (y * outSize + x) * 4;
      dst[p] = Math.min(255, Math.max(0, Math.round((nx * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.min(255, Math.max(0, Math.round((ny * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.min(255, Math.max(0, Math.round((nz * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

function extractSurfaceNetsFromVolume(
  field: Float32Array,
  Nx: number,
  Ny: number,
  Nz: number,
  aspect = 1,
): {verts: Vec3[]; faces: TriFace[]} {
  const cellVertIdx = new Int32Array((Nx - 1) * (Ny - 1) * (Nz - 1)).fill(-1);
  const netVerts: Vec3[] = [];

  const getField = (x: number, y: number, z: number) => field[(z * Ny + y) * Nx + x];
  const cubeEdges: Array<[number, number]> = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  for (let z = 0; z < Nz - 1; z++) {
    for (let y = 0; y < Ny - 1; y++) {
      for (let x = 0; x < Nx - 1; x++) {
        const corners = [
          getField(x, y, z),
          getField(x + 1, y, z),
          getField(x, y + 1, z),
          getField(x + 1, y + 1, z),
          getField(x, y, z + 1),
          getField(x + 1, y, z + 1),
          getField(x, y + 1, z + 1),
          getField(x + 1, y + 1, z + 1),
        ];

        let maskBits = 0;
        for (let c = 0; c < 8; c++) {
          if (corners[c] >= 0) maskBits |= 1 << c;
        }
        if (maskBits === 0 || maskBits === 255) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let crossings = 0;

        for (const [a, b] of cubeEdges) {
          const va = corners[a];
          const vb = corners[b];
          if ((va >= 0) !== (vb >= 0)) {
            const denom = va - vb;
            const t = Math.abs(denom) > 1e-6 ? va / denom : 0.5;
            const ax = a & 1, ay = (a >> 1) & 1, az = (a >> 2) & 1;
            const bx = b & 1, by = (b >> 1) & 1, bz = (b >> 2) & 1;
            sx += ax + (bx - ax) * t;
            sy += ay + (by - ay) * t;
            sz += az + (bz - az) * t;
            crossings++;
          }
        }

        if (crossings > 0) {
          const cx = ((x + sx / crossings) / (Nx - 1) - 0.5) * aspect;
          const cy = (y + sy / crossings) / (Ny - 1);
          const cz = (z + sz / crossings) / (Nz - 1) - 0.5;
          const cIdx = (z * (Ny - 1) + y) * (Nx - 1) + x;
          cellVertIdx[cIdx] = netVerts.length;
          netVerts.push([cx, cy, cz]);
        }
      }
    }
  }

  const netFaces: TriFace[] = [];
  const getCellV = (cx: number, cy: number, cz: number) => {
    if (cx < 0 || cx >= Nx - 1 || cy < 0 || cy >= Ny - 1 || cz < 0 || cz >= Nz - 1) return -1;
    return cellVertIdx[(cz * (Ny - 1) + cy) * (Nx - 1) + cx];
  };

  const pushQuadOriented = (v0: number, v1: number, v2: number, v3: number, flip: boolean) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;
    if (flip) {
      netFaces.push([v0, v1, v2], [v0, v2, v3]);
    } else {
      netFaces.push([v0, v2, v1], [v0, v3, v2]);
    }
  };

  for (let z = 1; z < Nz - 1; z++) {
    for (let y = 1; y < Ny - 1; y++) {
      for (let x = 1; x < Nx - 1; x++) {
        const vBase = getField(x, y, z) >= 0;

        if (x < Nx - 1) {
          const vX = getField(x + 1, y, z) >= 0;
          if (vBase !== vX) {
            pushQuadOriented(
              getCellV(x, y - 1, z - 1),
              getCellV(x, y, z - 1),
              getCellV(x, y, z),
              getCellV(x, y - 1, z),
              vBase,
            );
          }
        }
        if (y < Ny - 1) {
          const vY = getField(x, y + 1, z) >= 0;
          if (vBase !== vY) {
            pushQuadOriented(
              getCellV(x - 1, y, z - 1),
              getCellV(x - 1, y, z),
              getCellV(x, y, z),
              getCellV(x, y, z - 1),
              vBase,
            );
          }
        }
        if (z < Nz - 1) {
          const vZ = getField(x, y, z + 1) >= 0;
          if (vBase !== vZ) {
            pushQuadOriented(
              getCellV(x - 1, y - 1, z),
              getCellV(x, y - 1, z),
              getCellV(x, y, z),
              getCellV(x - 1, y, z),
              vBase,
            );
          }
        }
      }
    }
  }

  return {verts: netVerts, faces: netFaces};
}

/**
 * Horneado de textura difusa bilineal de alta nitidez con dilatación de bordes (sin halos)
 * y síntesis limpia de espalda (evita clonar ojos/cara en la parte trasera del modelo).
 */
function bakeGameDiffuseTexture(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  mask: Uint8Array,
  distField: Float32Array,
  cropX: number,
  cropY: number,
  cropW: number,
  cropH: number,
  texSize: number,
  aoContrast = 0.16,
  dualBackAtlas = true,
  normalStrength = 2.0,
): {diffuseUrl: string; normalUrl?: string} {
  if (typeof document === 'undefined') {
    return {diffuseUrl: '', normalUrl: undefined};
  }
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(texSize, texSize);
  const dst = out.data;

  const aoBase = Math.max(0.76, 1 - aoContrast * 0.85);

  const sampleFrontBilinear = (fx: number, fy: number): [number, number, number, number, boolean] => {
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(srcW - 1, x0 + 1);
    const y1 = Math.min(srcH - 1, y0 + 1);
    const wx = fx - x0;
    const wy = fy - y0;

    const i00 = y0 * srcW + x0;
    const i10 = y0 * srcW + x1;
    const i01 = y1 * srcW + x0;
    const i11 = y1 * srcW + x1;

    const w00 = (1 - wx) * (1 - wy) * mask[i00];
    const w10 = wx * (1 - wy) * mask[i10];
    const w01 = (1 - wx) * wy * mask[i01];
    const w11 = wx * wy * mask[i11];
    const wSum = w00 + w10 + w01 + w11;
    const nearIdx = Math.round(fy) * srcW + Math.round(fx);

    if (!(wSum > 0.22 || mask[nearIdx] === 1)) {
      return [68, 74, 84, 0, false];
    }

    let r = 0;
    let g = 0;
    let b = 0;
    let df = 0;

    if (wSum > 0.05) {
      r =
        (srcData[i00 * 4] * w00 +
          srcData[i10 * 4] * w10 +
          srcData[i01 * 4] * w01 +
          srcData[i11 * 4] * w11) /
        wSum;
      g =
        (srcData[i00 * 4 + 1] * w00 +
          srcData[i10 * 4 + 1] * w10 +
          srcData[i01 * 4 + 1] * w01 +
          srcData[i11 * 4 + 1] * w11) /
        wSum;
      b =
        (srcData[i00 * 4 + 2] * w00 +
          srcData[i10 * 4 + 2] * w10 +
          srcData[i01 * 4 + 2] * w01 +
          srcData[i11 * 4 + 2] * w11) /
        wSum;
      df =
        (distField[i00] * w00 +
          distField[i10] * w10 +
          distField[i01] * w01 +
          distField[i11] * w11) /
        wSum;
    } else {
      const pIdx = nearIdx * 4;
      r = srcData[pIdx];
      g = srcData[pIdx + 1];
      b = srcData[pIdx + 2];
      df = distField[nearIdx];
    }

    const ao = aoBase + aoContrast * 0.85 * Math.min(1, df * 2.2);
    return [
      Math.min(255, Math.max(0, Math.round(r * ao))),
      Math.min(255, Math.max(0, Math.round(g * ao))),
      Math.min(255, Math.max(0, Math.round(b * ao))),
      df,
      true,
    ];
  };

  const dilateRegion = (valid: Uint8Array, startX: number, endX: number, passes: number) => {
    let currValid = valid;
    for (let pass = 0; pass < passes; pass++) {
      const nextValid = new Uint8Array(currValid);
      for (let y = 1; y < texSize - 1; y++) {
        for (let x = startX + 1; x < endX - 1; x++) {
          const idx = y * texSize + x;
          if (currValid[idx] === 1) continue;
          const nbs = [idx - 1, idx + 1, idx - texSize, idx + texSize];
          for (const nb of nbs) {
            if (currValid[nb] === 1) {
              const dP = idx * 4;
              const sP = nb * 4;
              dst[dP] = dst[sP];
              dst[dP + 1] = dst[sP + 1];
              dst[dP + 2] = dst[sP + 2];
              nextValid[idx] = 1;
              break;
            }
          }
        }
      }
      currValid = nextValid;
    }
  };

  if (!dualBackAtlas) {
    const valid = new Uint8Array(texSize * texSize);
    for (let ty = 0; ty < texSize; ty++) {
      const fy = Math.min(srcH - 1, Math.max(0, cropY + (ty / Math.max(1, texSize - 1)) * (cropH - 1)));
      for (let tx = 0; tx < texSize; tx++) {
        const fx = Math.min(srcW - 1, Math.max(0, cropX + (tx / Math.max(1, texSize - 1)) * (cropW - 1)));
        const [r, g, b, , ok] = sampleFrontBilinear(fx, fy);
        const dIdx = (ty * texSize + tx) * 4;
        if (ok) valid[ty * texSize + tx] = 1;
        dst[dIdx] = r;
        dst[dIdx + 1] = g;
        dst[dIdx + 2] = b;
        dst[dIdx + 3] = 255;
      }
    }
    dilateRegion(valid, 0, texSize, 8);
    applyCavityMicroAoToRgba(dst, texSize, aoContrast);
    ctx.putImageData(out, 0, 0);
    return {
      diffuseUrl: canvas.toDataURL('image/png'),
      normalUrl: bakeNormalMapFromRgba(dst, texSize, normalStrength),
    };
  }

  // Atlas 2 mitades: Izquierda [0..half] = Frente real; Derecha [half..texSize] = Espalda sintetizada por flancos
  const half = Math.floor(texSize / 2);
  const validLeft = new Uint8Array(texSize * texSize);
  const validRight = new Uint8Array(texSize * texSize);

  // Precalcular tramos horizontales de cada fila para muestrear colores de flanco (casco/uniforme/botas)
  const rowSpans: Array<Array<{left: number; right: number}>> = [];
  for (let y = 0; y < srcH; y++) {
    const spans: Array<{left: number; right: number}> = [];
    let x = 0;
    while (x < srcW) {
      if (mask[y * srcW + x] === 0) {
        x++;
        continue;
      }
      const s = x;
      while (x < srcW && mask[y * srcW + x] === 1) x++;
      spans.push({left: s, right: x - 1});
    }
    rowSpans.push(spans);
  }

  // Encontrar tono representativo de casco/cabeza en filas superiores (evitar piel en nuca)
  let topCrownColor: [number, number, number] | null = null;
  const crownEndY = Math.min(srcH - 1, Math.round(cropY + cropH * 0.09));
  let crSumR = 0, crSumG = 0, crSumB = 0, crCnt = 0;
  for (let y = cropY; y <= crownEndY; y++) {
    for (let x = cropX; x < cropX + cropW; x++) {
      if (mask[y * srcW + x] === 1) {
        const p = (y * srcW + x) * 4;
        crSumR += srcData[p];
        crSumG += srcData[p + 1];
        crSumB += srcData[p + 2];
        crCnt++;
      }
    }
  }
  if (crCnt > 12) {
    topCrownColor = [crSumR / crCnt, crSumG / crCnt, crSumB / crCnt];
  }

  for (let ty = 0; ty < texSize; ty++) {
    const fy = Math.min(srcH - 1, Math.max(0, cropY + (ty / Math.max(1, texSize - 1)) * (cropH - 1)));
    const sy = Math.round(fy);
    const spans = rowSpans[sy] ?? [];
    const relY = (fy - cropY) / Math.max(1, cropH - 1);

    for (let lx = 0; lx < half; lx++) {
      const fx = Math.min(srcW - 1, Math.max(0, cropX + (lx / Math.max(1, half - 1)) * (cropW - 1)));
      const [r, g, b, , ok] = sampleFrontBilinear(fx, fy);

      // Mitad izquierda: frente exacto
      const lIdx = ty * texSize + lx;
      if (ok) validLeft[lIdx] = 1;
      dst[lIdx * 4] = r;
      dst[lIdx * 4 + 1] = g;
      dst[lIdx * 4 + 2] = b;
      dst[lIdx * 4 + 3] = 255;

      // Mitad derecha: espalda limpia (espejada en X, muestreando flancos exteriores del uniforme/casco)
      const rx = half + (half - 1 - lx);
      const rIdx = ty * texSize + rx;
      if (ok) {
        validRight[rIdx] = 1;
        const sx = Math.round(fx);
        const span = spans.find((sp) => sx >= sp.left && sx <= sp.right) ?? spans[0];
        let br = r;
        let bg = g;
        let bb = b;
        let tSpan = 0.5;

        if (span && span.right - span.left >= 6) {
          const sw = span.right - span.left;
          tSpan = Math.max(0, Math.min(1, (fx - span.left) / sw));
          const leftFlankX = span.left + Math.max(1, sw * 0.14);
          const rightFlankX = span.right - Math.max(1, sw * 0.14);
          const [lr, lg, lb] = sampleFrontBilinear(leftFlankX, fy);
          const [rr, rg, rb] = sampleFrontBilinear(rightFlankX, fy);
          const flankMixR = lr * (1 - tSpan) + rr * tSpan;
          const flankMixG = lg * (1 - tSpan) + rg * tSpan;
          const flankMixB = lb * (1 - tSpan) + rb * tSpan;

          // En los flancos exteriores (0..22% y 78..100%) conserva borde real; en el centro usa flanco limpio
          const centerMask = Math.sin(Math.PI * tSpan);
          const flankWeight = Math.pow(centerMask, 0.72);
          br = r * (1 - flankWeight) + flankMixR * flankWeight;
          bg = g * (1 - flankWeight) + flankMixG * flankWeight;
          bb = b * (1 - flankWeight) + flankMixB * flankWeight;

          // Si en el cuarto superior aparece tono piel en nuca y existe color de casco/pelo superior, cubrir nuca
          const looksSkin = br > bg + 16 && br > bb + 26 && br > 110;
          if (relY < 0.24 && looksSkin && topCrownColor) {
            const headBlend = 0.85 * centerMask;
            br = br * (1 - headBlend) + topCrownColor[0] * headBlend;
            bg = bg * (1 - headBlend) + topCrownColor[1] * headBlend;
            bb = bb * (1 - headBlend) + topCrownColor[2] * headBlend;
          }
        }

        // Sombreado cilíndrico trasero y costura central sutil de uniforme
        const cylShade = 0.84 + 0.14 * Math.sin(Math.PI * tSpan);
        const centerSeam = 1 - 0.06 * Math.exp(-Math.pow((tSpan - 0.5) * 14, 2));
        const shade = cylShade * centerSeam;

        dst[rIdx * 4] = Math.min(255, Math.max(0, Math.round(br * shade)));
        dst[rIdx * 4 + 1] = Math.min(255, Math.max(0, Math.round(bg * shade)));
        dst[rIdx * 4 + 2] = Math.min(255, Math.max(0, Math.round(bb * shade)));
        dst[rIdx * 4 + 3] = 255;
      } else {
        dst[rIdx * 4] = 68;
        dst[rIdx * 4 + 1] = 74;
        dst[rIdx * 4 + 2] = 84;
        dst[rIdx * 4 + 3] = 255;
      }
    }
  }

  dilateRegion(validLeft, 0, half, 6);
  dilateRegion(validRight, half, texSize, 6);

  ctx.putImageData(out, 0, 0);
  return {
    diffuseUrl: canvas.toDataURL('image/png'),
    normalUrl: bakeNormalMapFromRgba(dst, texSize, normalStrength),
  };
}

async function decodeAiDepthArray(
  depthDataUrl: string,
  targetW: number,
  targetH: number,
): Promise<Float32Array | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer mapa de profundidad remoto.'));
      el.src = depthDataUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const px = ctx.getImageData(0, 0, targetW, targetH).data;
    const out = new Float32Array(targetW * targetH);
    for (let i = 0; i < out.length; i++) {
      const p = i * 4;
      out[i] = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Generador 1-clic estilo Tripo / Meshy con calibración automática de umbral/volumen/profundidad,
 * grosor cilíndrico por extremidad, ajuste sub-píxel de contorno, horneado bilineal,
 * multihilo nativo por Web Workers y generación automática de LOD0/LOD1/LOD2.
 */
export async function generateTexturedModelFromImage(params: {
  reference: ReferenceImage;
  profile: HardwareProfile;
  style: TexturedGenerationStyle;
  threshold: number;
  depthFactor: number;
  invertMask: boolean;
  targetDimensions: TargetDimensions;
  autoSegment?: boolean;
  autoParams?: boolean;
  autoGenerateLods?: boolean;
  preserveAspect?: boolean;
  useGpu?: boolean;
  useWorkers?: boolean;
  useProceduralLearning?: boolean;
  externalDepthDataUrl?: string;
  aoStrength?: number;
  normalStrength?: number;
  onProgress?: (pct: number, label: string) => void;
  onStats?: (stats: GenerationEngineStats) => void;
}): Promise<EditableMesh> {
  const {
    reference,
    profile,
    style,
    threshold,
    depthFactor,
    invertMask,
    targetDimensions,
    autoSegment = true,
    autoParams = true,
    autoGenerateLods = true,
    preserveAspect = true,
    useGpu = true,
    useWorkers = true,
    useProceduralLearning = true,
    externalDepthDataUrl,
    aoStrength,
    normalStrength = 2.0,
    onProgress,
    onStats,
  } = params;

  const cfg = HARDWARE_PROFILES[profile];
  const analyzeSize = Math.min(cfg.maxImageDimension, profile === 'DETALLADO' ? 460 : profile === 'EQUILIBRADO' ? 360 : 256);

  onProgress?.(8, 'Decodificando imagen y calibrando umbral/volumen...');
  const {width, height, data} = await decodeImagePixels(reference.dataUrl, analyzeSize);

  let calibratedInfo: AutoCalibrationInfo | undefined;
  let baseThreshold = threshold;
  let baseDepthFactor = depthFactor;
  let effectiveInvert = invertMask;

  if (autoParams) {
    calibratedInfo = autoAnalyzeSingleImagePixels(data, width, height);
    baseThreshold = calibratedInfo.threshold;
    baseDepthFactor = calibratedInfo.depthFactor;
    if (invertMask) effectiveInvert = true;
  }

  const signature = extractImageSignature(data, width, height);
  const brain = loadProceduralBrain();
  const adaptive = useProceduralLearning
    ? computeAdaptiveParams(brain, baseThreshold, baseDepthFactor, style, signature)
    : {
        threshold: baseThreshold,
        depthGamma: 0.58,
        edgeWeight: 0.14,
        aoContrast: 0.16,
        taubinPasses: 1,
        calibrationNote: calibratedInfo ? calibratedInfo.profileSummary : 'Calibración fija',
      };

  onProgress?.(
    18,
    useGpu
      ? 'Segmentando objeto y calculando bordes Sobel en GPU WebGL2...'
      : 'Segmentando objeto y sombras de estudio en CPU...',
  );
  const corners = [
    0,
    (width - 1) * 4,
    ((height - 1) * width) * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  const bgColor: [number, number, number] = [
    Math.round((data[corners[0]] + data[corners[1]] + data[corners[2]] + data[corners[3]]) / 4),
    Math.round((data[corners[0] + 1] + data[corners[1] + 1] + data[corners[2] + 1] + data[corners[3] + 1]) / 4),
    Math.round((data[corners[0] + 2] + data[corners[1] + 2] + data[corners[2] + 2] + data[corners[3] + 2]) / 4),
  ];

  const gpuRes = useGpu
    ? runGpuPreprocessOffline(data, width, height, bgColor, adaptive.threshold)
    : null;

  const mask = autoSegment
    ? autoSegmentForegroundMask(data, width, height, adaptive.threshold, effectiveInvert, true)
    : (() => {
        const out = new Uint8Array(width * height);
        if (gpuRes) {
          for (let i = 0; i < out.length; i++) {
            const fg = gpuRes.foregroundConfidence[i] >= 0.45;
            out[i] = effectiveInvert ? (fg ? 0 : 1) : fg ? 1 : 0;
          }
        } else {
          out.set(autoSegmentForegroundMask(data, width, height, adaptive.threshold, effectiveInvert, false));
        }
        return out;
      })();

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let fgCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] === 1) {
        fgCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (fgCount < 25 || maxX <= minX || maxY <= minY) {
    throw new Error(
      'No se pudo aislar el objeto en la foto. Ajusta el umbral de fondo o activa "Invertir máscara".',
    );
  }

  const pad = 3;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  onProgress?.(36, 'Calculando volumen anatómico por extremidad y relieve en Workers...');
  await yieldBatch();

  const aiDepth = externalDepthDataUrl
    ? await decodeAiDepthArray(externalDepthDataUrl, width, height)
    : null;

  const maskTransfer = mask.slice().buffer;
  const pixTransfer = new Uint8ClampedArray(data).buffer;
  const transferList: Transferable[] = [maskTransfer, pixTransfer];

  let edgeBuffer: ArrayBuffer | undefined;
  let smoothBuffer: ArrayBuffer | undefined;
  let aiBuffer: ArrayBuffer | undefined;
  if (gpuRes) {
    edgeBuffer = gpuRes.edgeStrength.slice().buffer;
    smoothBuffer = gpuRes.smoothRelief.slice().buffer;
    transferList.push(edgeBuffer, smoothBuffer);
  }
  if (aiDepth) {
    aiBuffer = aiDepth.slice().buffer;
    transferList.push(aiBuffer);
  }

  const workerRelief = await meshWorkerPool.runTask<DistanceReliefOutput>(
    'DISTANCE_AND_RELIEF',
    {
      width,
      height,
      maskBuffer: maskTransfer,
      pixelsBuffer: pixTransfer,
      edgeStrengthBuffer: edgeBuffer,
      smoothReliefBuffer: smoothBuffer,
      aiDepthBuffer: aiBuffer,
      style,
      edgeWeight: adaptive.edgeWeight,
      depthGamma: adaptive.depthGamma,
    },
    transferList,
    useWorkers,
  );

  const distField = new Float32Array(workerRelief.distBuffer);
  const reliefField = new Float32Array(workerRelief.reliefBuffer);

  onProgress?.(56, 'Horneando atlas difuso Frente + Espalda limpia...');
  await yieldBatch();
  const texSize = profile === 'ULTRALIGERO' ? 512 : 1024;
  const isDualBack = style !== 'lathe_360';
  const effectiveAo = aoStrength ?? adaptive.aoContrast;
  const {diffuseUrl: bakedTextureUrl, normalUrl: bakedNormalUrl} = bakeGameDiffuseTexture(
    data,
    width,
    height,
    mask,
    distField,
    minX,
    minY,
    cropW,
    cropH,
    texSize,
    effectiveAo,
    isDualBack,
    normalStrength,
  );

  onProgress?.(74, 'Construyendo malla 3D cerrada sin pellizcos...');
  await yieldBatch();

  let vertices: Vec3[] = [];
  let uvs: Vec2[] = [];
  let faces: TriFace[] = [];

  if (style === 'lathe_360') {
    const rings = profile === 'ULTRALIGERO' ? 16 : profile === 'EQUILIBRADO' ? 24 : 32;
    const sectors = profile === 'ULTRALIGERO' ? 16 : profile === 'EQUILIBRADO' ? 24 : 32;

    const radii: number[] = [];
    for (let r = 0; r <= rings; r++) {
      const sy = Math.min(height - 1, Math.round(minY + (1 - r / rings) * (cropH - 1)));
      let left = width;
      let right = -1;
      for (let x = minX; x <= maxX; x++) {
        if (mask[sy * width + x] === 1) {
          if (x < left) left = x;
          if (x > right) right = x;
        }
      }
      const span = right >= left ? (right - left + 1) / Math.max(cropW, cropH) : 0.08;
      radii.push(Math.max(0.04, span * 0.52));
    }

    vertices.push([0, 0, 0], [0, 1, 0]);
    uvs.push([0.5, 0.02], [0.5, 0.98]);

    for (let r = 0; r <= rings; r++) {
      const ny = r / rings;
      const rad = radii[r];
      for (let s = 0; s <= sectors; s++) {
        const u = s / sectors;
        const theta = u * Math.PI * 2;
        vertices.push([Math.sin(theta) * rad, ny, Math.cos(theta) * rad]);
        const imgU = u <= 0.5 ? u * 2 : (1 - u) * 2;
        uvs.push([Math.max(0.01, Math.min(0.99, imgU)), ny]);
      }
    }

    const rowStride = sectors + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sectors; s++) {
        const a = 2 + r * rowStride + s;
        const b = a + 1;
        const c = a + rowStride + 1;
        const d = a + rowStride;
        faces.push([a, b, c], [a, c, d]);
      }
    }
    for (let s = 0; s < sectors; s++) {
      faces.push([0, 2 + s + 1, 2 + s]);
      const topRow = 2 + rings * rowStride;
      faces.push([1, topRow + s, topRow + s + 1]);
    }
  } else if (style === 'tripo_volumetric') {
    const aspect = cropW / Math.max(cropH, 1);
    const sdf2d = computeSignedDistance2D(mask, width, height);
    const spanRadiusField = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      let x = 0;
      const row = y * width;
      while (x < width) {
        if (mask[row + x] === 0) {
          x++;
          continue;
        }
        const st = x;
        while (x < width && mask[row + x] === 1) x++;
        const halfW = (x - st) * 0.5 / Math.max(1, cropW);
        for (let k = st; k < x; k++) spanRadiusField[row + k] = halfW;
      }
    }

    const gridN = profile === 'ULTRALIGERO' ? 24 : profile === 'EQUILIBRADO' ? 34 : 44;
    const Nx = gridN;
    const Ny = gridN + 6;
    const Nz = Math.max(18, Math.round(gridN * 0.72));
    const field = new Float32Array(Nx * Ny * Nz);
    const halfDepthClamp = Math.max(0.18, Math.min(0.46, baseDepthFactor * 0.42));

    onProgress?.(72, 'Evaluando SDF volumétrico 3D estilo Tripo3D...');
    await yieldBatch();

    for (let z = 0; z < Nz; z++) {
      const nz = z / (Nz - 1);
      const padZ = z === 0 || z === Nz - 1;
      for (let y = 0; y < Ny; y++) {
        const ny = y / (Ny - 1);
        const padY = y === 0 || y === Ny - 1;
        for (let x = 0; x < Nx; x++) {
          const nx = x / (Nx - 1);
          const idx = (z * Ny + y) * Nx + x;
          if (padZ || padY || x === 0 || x === Nx - 1) {
            field[idx] = -0.6;
            continue;
          }
          const ux = (nx - 0.06) / 0.88;
          const vy = (ny - 0.05) / 0.9;
          const uz = (nz - 0.08) / 0.84;
          if (ux < -0.04 || ux > 1.04 || vy < -0.04 || vy > 1.04 || uz < 0 || uz > 1) {
            field[idx] = -0.5;
            continue;
          }

          const fx = Math.min(width - 1, Math.max(0, minX + ux * (cropW - 1)));
          const fy = Math.min(height - 1, Math.max(0, minY + (1 - vy) * (cropH - 1)));
          const x0 = Math.floor(fx), y0 = Math.floor(fy);
          const x1 = Math.min(width - 1, x0 + 1), y1 = Math.min(height - 1, y0 + 1);
          const wx = fx - x0, wy = fy - y0;

          const s00 = sdf2d[y0 * width + x0], s10 = sdf2d[y0 * width + x1];
          const s01 = sdf2d[y1 * width + x0], s11 = sdf2d[y1 * width + x1];
          const s2d =
            s00 * (1 - wx) * (1 - wy) +
            s10 * wx * (1 - wy) +
            s01 * (1 - wx) * wy +
            s11 * wx * wy +
            0.012;

          const nearIdx = Math.round(fy) * width + Math.round(fx);
          const relVal = reliefField[nearIdx];
          const localChord = spanRadiusField[nearIdx];
          const localThickness = Math.max(
            0.14,
            Math.min(
              0.46,
              halfDepthClamp * (0.48 + relVal * 0.56) + Math.min(0.18, localChord * 0.4),
            ),
          );
          const zNorm = Math.abs(uz - 0.5) / localThickness;
          const sdfZ = (1 - zNorm * zNorm) * localThickness * 2.15;
          const combined =
            s2d >= 0 && sdfZ >= 0
              ? Math.min(s2d, sdfZ) * (1 - 0.14 * zNorm * zNorm)
              : Math.min(s2d, sdfZ);
          field[idx] = combined;
        }
      }
    }

    // 2 pasadas de suavizado Gaussiano 3D sobre campo escalar
    let smoothField = new Float32Array(field);
    for (let pass = 0; pass < 2; pass++) {
      const nextField = new Float32Array(smoothField);
      for (let z = 1; z < Nz - 1; z++) {
        for (let y = 1; y < Ny - 1; y++) {
          for (let x = 1; x < Nx - 1; x++) {
            const c = (z * Ny + y) * Nx + x;
            const avg6 =
              (smoothField[c - 1] +
                smoothField[c + 1] +
                smoothField[c - Nx] +
                smoothField[c + Nx] +
                smoothField[c - Nx * Ny] +
                smoothField[c + Nx * Ny]) /
              6;
            nextField[c] = smoothField[c] * 0.55 + avg6 * 0.45;
          }
        }
      }
      smoothField = nextField;
    }

    onProgress?.(80, 'Extrayendo superficie Surface Nets 3D...');
    const {verts: netVerts, faces: netFaces} = extractSurfaceNetsFromVolume(
      smoothField,
      Nx,
      Ny,
      Nz,
      aspect,
    );

    if (netFaces.length >= 24) {
      let smoothedVerts = netVerts;
      const flatV = new Float32Array(netVerts.length * 3);
      for (let i = 0; i < netVerts.length; i++) {
        flatV[i * 3] = netVerts[i][0];
        flatV[i * 3 + 1] = netVerts[i][1];
        flatV[i * 3 + 2] = netVerts[i][2];
      }
      const flatF = new Uint32Array(netFaces.length * 3);
      for (let i = 0; i < netFaces.length; i++) {
        flatF[i * 3] = netFaces[i][0];
        flatF[i * 3 + 1] = netFaces[i][1];
        flatF[i * 3 + 2] = netFaces[i][2];
      }
      const vBuf = flatV.buffer;
      const fBuf = flatF.buffer;
      const res = await meshWorkerPool.runTask<TaubinSmoothOutput>(
        'TAUBIN_SMOOTH',
        {
          verticesBuffer: vBuf,
          facesBuffer: fBuf,
          iterations: Math.max(2, adaptive.taubinPasses + 1),
          lambda: 0.46,
          mu: -0.48,
          preserveBoundary: false,
        },
        [vBuf, fBuf],
        useWorkers,
      );
      const outArr = new Float32Array(res.verticesBuffer);
      smoothedVerts = [];
      for (let i = 0; i < netVerts.length; i++) {
        smoothedVerts.push([outArr[i * 3], outArr[i * 3 + 1], outArr[i * 3 + 2]]);
      }

      let bMinX = Infinity, bMaxX = -Infinity;
      let bMinY = Infinity, bMaxY = -Infinity;
      for (const [vx, vy] of smoothedVerts) {
        if (vx < bMinX) bMinX = vx;
        if (vx > bMaxX) bMaxX = vx;
        if (vy < bMinY) bMinY = vy;
        if (vy > bMaxY) bMaxY = vy;
      }
      const bSpanX = Math.max(1e-4, bMaxX - bMinX);
      const bSpanY = Math.max(1e-4, bMaxY - bMinY);

      const seamMap = new Map<string, number>();
      const getShellVert = (origIdx: number, side: 'front' | 'back'): number => {
        const key = `${origIdx}:${side}`;
        const existing = seamMap.get(key);
        if (existing !== undefined) return existing;
        const idx = vertices.length;
        seamMap.set(key, idx);
        const pt = smoothedVerts[origIdx];
        vertices.push([pt[0], pt[1], pt[2]]);
        const uX = Math.max(0, Math.min(1, (pt[0] - bMinX) / bSpanX));
        const uY = Math.max(0, Math.min(1, (pt[1] - bMinY) / bSpanY));
        uvs.push(
          side === 'back'
            ? [0.515 + (1 - uX) * 0.47, uY]
            : [0.015 + uX * 0.47, uY],
        );
        return idx;
      };

      for (const [ia, ib, ic] of netFaces) {
        const a = smoothedVerts[ia];
        const b = smoothedVerts[ib];
        const c = smoothedVerts[ic];
        const abx = b[0] - a[0], aby = b[1] - a[1];
        const acx = c[0] - a[0], acy = c[1] - a[1];
        const fnz = abx * acy - aby * acx;
        const shell: 'front' | 'back' = fnz >= 0 ? 'front' : 'back';
        faces.push([
          getShellVert(ia, shell),
          getShellVert(ib, shell),
          getShellVert(ic, shell),
        ]);
      }
    }
  } else {
    const aspect = cropW / Math.max(cropH, 1);
    const halfDepth = Math.max(0.12, baseDepthFactor * 0.44);
    let builtParts = false;

    // Modo CoD1 Cápsulas / Partes: construye tubos elípticos limpios por extremidad/tronco/cabeza
    if (style === 'cod1_parts') {
      const slices = profile === 'ULTRALIGERO' ? 24 : profile === 'EQUILIBRADO' ? 36 : 48;
      const halfSec = profile === 'ULTRALIGERO' ? 7 : profile === 'EQUILIBRADO' ? 10 : 12;
      interface SliceSpan {
        uL: number;
        uR: number;
        uY: number;
        frontRing: number[];
        backRing: number[];
      }

      const emitRing = (uL: number, uR: number, uY: number): {frontRing: number[]; backRing: number[]} => {
        const cx = (uL + uR) * 0.5;
        const rx = Math.max(0.012, (uR - uL) * 0.5);
        const rxWorld = rx * aspect;
        const rz = Math.max(0.025, Math.min(rxWorld * 1.15, halfDepth));
        const frontRing: number[] = [];
        const backRing: number[] = [];

        for (let s = 0; s <= halfSec; s++) {
          const theta = (s / halfSec) * Math.PI;
          const nx = cx + rx * Math.cos(theta);
          const vx = (nx - 0.5) * aspect;
          const vz = rz * Math.sin(theta);
          frontRing.push(vertices.length);
          vertices.push([vx, uY, vz]);
          uvs.push([0.015 + Math.max(0, Math.min(1, nx)) * 0.47, uY]);
        }
        for (let s = 0; s <= halfSec; s++) {
          const theta = Math.PI + (s / halfSec) * Math.PI;
          const nx = cx + rx * Math.cos(theta);
          const vx = (nx - 0.5) * aspect;
          const vz = rz * Math.sin(theta);
          backRing.push(vertices.length);
          vertices.push([vx, uY, vz]);
          uvs.push([0.515 + (1 - Math.max(0, Math.min(1, nx))) * 0.47, uY]);
        }
        return {frontRing, backRing};
      };

      const capRing = (ring: SliceSpan, top: boolean) => {
        const cx = ((ring.uL + ring.uR) * 0.5 - 0.5) * aspect;
        const centerU = (ring.uL + ring.uR) * 0.5;
        const fCenter = vertices.length;
        vertices.push([cx, ring.uY, 0]);
        uvs.push([0.015 + centerU * 0.47, ring.uY]);
        const bCenter = vertices.length;
        vertices.push([cx, ring.uY, 0]);
        uvs.push([0.515 + (1 - centerU) * 0.47, ring.uY]);

        for (let s = 0; s < halfSec; s++) {
          if (top) {
            faces.push([fCenter, ring.frontRing[s + 1], ring.frontRing[s]]);
            faces.push([bCenter, ring.backRing[s + 1], ring.backRing[s]]);
          } else {
            faces.push([fCenter, ring.frontRing[s], ring.frontRing[s + 1]]);
            faces.push([bCenter, ring.backRing[s], ring.backRing[s + 1]]);
          }
        }
      };

      const bridgeRings = (
        lowF: number[],
        lowB: number[],
        upF: number[],
        upB: number[],
      ) => {
        for (let s = 0; s < halfSec; s++) {
          faces.push([lowF[s], upF[s], lowF[s + 1]], [lowF[s + 1], upF[s], upF[s + 1]]);
          faces.push([lowB[s], upB[s], lowB[s + 1]], [lowB[s + 1], upB[s], upB[s + 1]]);
        }
      };

      const sliceRows: SliceSpan[][] = [];
      for (let r = 0; r <= slices; r++) {
        const uY = r / slices;
        const sy = Math.min(height - 1, Math.max(0, Math.round(minY + (1 - uY) * (cropH - 1))));
        const rawSpans: Array<[number, number]> = [];
        let x = minX;
        while (x <= maxX) {
          if (mask[sy * width + x] === 0) {
            x++;
            continue;
          }
          const st = x;
          while (x <= maxX && mask[sy * width + x] === 1) x++;
          const uL = Math.max(0, (st - minX) / Math.max(1, cropW - 1));
          const uR = Math.min(1, (x - 1 - minX) / Math.max(1, cropW - 1));
          if (uR - uL >= 0.015) {
            if (rawSpans.length > 0 && uL - rawSpans[rawSpans.length - 1][1] < 0.016) {
              rawSpans[rawSpans.length - 1][1] = uR;
            } else {
              rawSpans.push([uL, uR]);
            }
          }
        }
        const rowSpans: SliceSpan[] = rawSpans.map(([uL, uR]) => {
          const {frontRing, backRing} = emitRing(uL, uR, uY);
          return {uL, uR, uY, frontRing, backRing};
        });
        sliceRows.push(rowSpans);
      }

      for (let r = 0; r < sliceRows.length - 1; r++) {
        const prev = sliceRows[r];
        const next = sliceRows[r + 1];
        const prevMatched = new Uint8Array(prev.length);
        const nextMatched = new Uint8Array(next.length);

        for (let ni = 0; ni < next.length; ni++) {
          const c = next[ni];
          const overlappingPrev: number[] = [];
          for (let pi = 0; pi < prev.length; pi++) {
            const p = prev[pi];
            const ov = Math.min(p.uR, c.uR) - Math.max(p.uL, c.uL);
            if (ov > -0.012) overlappingPrev.push(pi);
          }
          if (overlappingPrev.length === 1) {
            const p = prev[overlappingPrev[0]];
            const childrenOfP = next.filter(
              (n) => Math.min(p.uR, n.uR) - Math.max(p.uL, n.uL) > -0.012,
            );
            if (childrenOfP.length === 1) {
              bridgeRings(p.frontRing, p.backRing, c.frontRing, c.backRing);
            } else {
              // Ramificación (cadera -> piernas o tronco -> brazos+cabeza): anclar al sub-intervalo en p
              const subL = Math.max(p.uL, c.uL);
              const subR = Math.min(p.uR, c.uR);
              const sub =
                subR - subL > 0.015
                  ? emitRing(subL, subR, p.uY)
                  : emitRing(c.uL, c.uR, p.uY);
              bridgeRings(sub.frontRing, sub.backRing, c.frontRing, c.backRing);
            }
            prevMatched[overlappingPrev[0]] = 1;
            nextMatched[ni] = 1;
          } else if (overlappingPrev.length > 1) {
            // Fusión (2 piernas -> cadera o brazos+torso -> hombros): unir cada padre al sub-intervalo en c
            for (const pi of overlappingPrev) {
              const p = prev[pi];
              const subL = Math.max(p.uL, c.uL);
              const subR = Math.min(p.uR, c.uR);
              const sub =
                subR - subL > 0.015
                  ? emitRing(subL, subR, c.uY)
                  : emitRing(p.uL, p.uR, c.uY);
              bridgeRings(p.frontRing, p.backRing, sub.frontRing, sub.backRing);
              prevMatched[pi] = 1;
            }
            nextMatched[ni] = 1;
          }
        }

        for (let pi = 0; pi < prev.length; pi++) {
          if (r === 0) capRing(prev[pi], false);
          if (!prevMatched[pi]) capRing(prev[pi], true);
        }
        for (let ni = 0; ni < next.length; ni++) {
          if (!nextMatched[ni]) capRing(next[ni], false);
          if (r === sliceRows.length - 2) capRing(next[ni], true);
        }
      }

      if (faces.length >= 48) {
        builtParts = true;
      } else {
        vertices = [];
        uvs = [];
        faces = [];
      }
    }

    if (!builtParts) {
      const gridRes = profile === 'ULTRALIGERO' ? 40 : profile === 'EQUILIBRADO' ? 68 : 108;
      const cols = Math.max(16, Math.round((cropW / Math.max(cropW, cropH)) * gridRes));
      const rows = Math.max(16, Math.round((cropH / Math.max(cropW, cropH)) * gridRes));

      // Campo suave 3x3 de ocupación para contorno limpio
      const softMask = new Float32Array(width * height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let sum = 0;
          let cnt = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const yy = Math.min(height - 1, Math.max(0, y + dy));
            for (let dx = -1; dx <= 1; dx++) {
              const xx = Math.min(width - 1, Math.max(0, x + dx));
              sum += mask[yy * width + xx];
              cnt++;
            }
          }
          softMask[y * width + x] = sum / cnt;
        }
      }

      const insideGrid = new Uint8Array((cols + 1) * (rows + 1));
      const frontIdx = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
      const backIdx = new Int32Array((cols + 1) * (rows + 1)).fill(-1);

      for (let gy = 0; gy <= rows; gy++) {
        for (let gx = 0; gx <= cols; gx++) {
          const fx = Math.min(width - 1, Math.max(0, minX + (gx / cols) * (cropW - 1)));
          const fy = Math.min(height - 1, Math.max(0, minY + (gy / rows) * (cropH - 1)));
          const sx = Math.round(fx);
          const sy = Math.round(fy);
          if (mask[sy * width + sx] === 1 || softMask[sy * width + sx] >= 0.44) {
            insideGrid[gy * (cols + 1) + gx] = 1;
          }
        }
      }

      const isBorderVertex = (gx: number, gy: number) => {
        if (gx === 0 || gx === cols || gy === 0 || gy === rows) return true;
        return (
          insideGrid[gy * (cols + 1) + (gx - 1)] === 0 ||
          insideGrid[gy * (cols + 1) + (gx + 1)] === 0 ||
          insideGrid[(gy - 1) * (cols + 1) + gx] === 0 ||
          insideGrid[(gy + 1) * (cols + 1) + gx] === 0
        );
      };

      const weldedVerts: Vec3[] = [];
      const weldedGridUV: Vec2[] = [];
      const backOfFront = new Map<number, number>();

      for (let gy = 0; gy <= rows; gy++) {
        for (let gx = 0; gx <= cols; gx++) {
          const gIdx = gy * (cols + 1) + gx;
          if (insideGrid[gIdx] === 0) continue;

          let uX = gx / cols;
          let uY = 1 - gy / rows;

          const border = isBorderVertex(gx, gy);
          if (border) {
            let shiftX = 0;
            let shiftY = 0;
            if (gx > 0 && insideGrid[gy * (cols + 1) + (gx - 1)] === 0) shiftX += 0.2;
            if (gx < cols && insideGrid[gy * (cols + 1) + (gx + 1)] === 0) shiftX -= 0.2;
            if (gy > 0 && insideGrid[(gy - 1) * (cols + 1) + gx] === 0) shiftY -= 0.2;
            if (gy < rows && insideGrid[(gy + 1) * (cols + 1) + gx] === 0) shiftY += 0.2;
            uX = Math.max(0, Math.min(1, uX + shiftX / cols));
            uY = Math.max(0, Math.min(1, uY + shiftY / rows));
          }

          const sx = Math.min(width - 1, Math.max(0, Math.round(minX + uX * (cropW - 1))));
          const sy = Math.min(height - 1, Math.max(0, Math.round(minY + (1 - uY) * (cropH - 1))));
          const shapeZ = reliefField[sy * width + sx];
          const vx = (uX - 0.5) * aspect;
          const vy = uY;
          // Mantener grosor biselado real en los bordes (cero pellizcos en z=0)
          const vz = Math.max(0.022, shapeZ * halfDepth);

          const fId = weldedVerts.length;
          weldedVerts.push([vx, vy, vz]);
          weldedGridUV.push([uX, uY]);
          frontIdx[gIdx] = fId;

          const bId = weldedVerts.length;
          weldedVerts.push([vx, vy, -vz]);
          weldedGridUV.push([uX, uY]);
          backIdx[gIdx] = bId;
          backOfFront.set(fId, bId);
        }
      }

      const frontTris: TriFace[] = [];
      const backTris: TriFace[] = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const i00 = gy * (cols + 1) + gx;
          const i10 = i00 + 1;
          const i01 = i00 + (cols + 1);
          const i11 = i01 + 1;

          const f00 = frontIdx[i00];
          const f10 = frontIdx[i10];
          const f01 = frontIdx[i01];
          const f11 = frontIdx[i11];

          const b00 = backIdx[i00];
          const b10 = backIdx[i10];
          const b01 = backIdx[i01];
          const b11 = backIdx[i11];

          const count =
            (f00 >= 0 ? 1 : 0) +
            (f10 >= 0 ? 1 : 0) +
            (f11 >= 0 ? 1 : 0) +
            (f01 >= 0 ? 1 : 0);

          if (count === 4) {
            frontTris.push([f00, f01, f11], [f00, f11, f10]);
            backTris.push([b00, b11, b01], [b00, b10, b11]);
          } else if (count === 3) {
            const fTri = [f00, f10, f11, f01].filter((v) => v >= 0);
            const bTri = [b00, b10, b11, b01].filter((v) => v >= 0);
            frontTris.push([fTri[0], fTri[2], fTri[1]]);
            backTris.push([bTri[0], bTri[1], bTri[2]]);
          }
        }
      }

      // Coser pared lateral biselada en TODO el contorno abierto (silueta externa + axilas/entrepierna)
      const directedFrontEdges = new Set<string>();
      const directedEdgeList: Array<[number, number]> = [];
      for (const [a, b, c] of frontTris) {
        const pairs: Array<[number, number]> = [[a, b], [b, c], [c, a]];
        for (const [u, v] of pairs) {
          directedFrontEdges.add(`${u}:${v}`);
          directedEdgeList.push([u, v]);
        }
      }
      const sideTris: TriFace[] = [];
      for (const [fU, fV] of directedEdgeList) {
        if (!directedFrontEdges.has(`${fV}:${fU}`)) {
          const bU = backOfFront.get(fU);
          const bV = backOfFront.get(fV);
          if (bU !== undefined && bV !== undefined) {
            sideTris.push([fU, bU, bV], [fU, bV, fV]);
          }
        }
      }

      // Suavizar la malla cerrada (incluyendo la pared lateral) sin perder volumen
      let smoothWelded = weldedVerts;
      const allWeldedFaces = [...frontTris, ...backTris, ...sideTris];
      if (allWeldedFaces.length > 0) {
        onProgress?.(84, 'Suavizando bordes y volumen cerrado (Taubin)...');
        const flatV = new Float32Array(weldedVerts.length * 3);
        for (let i = 0; i < weldedVerts.length; i++) {
          flatV[i * 3] = weldedVerts[i][0];
          flatV[i * 3 + 1] = weldedVerts[i][1];
          flatV[i * 3 + 2] = weldedVerts[i][2];
        }
        const flatF = new Uint32Array(allWeldedFaces.length * 3);
        for (let i = 0; i < allWeldedFaces.length; i++) {
          flatF[i * 3] = allWeldedFaces[i][0];
          flatF[i * 3 + 1] = allWeldedFaces[i][1];
          flatF[i * 3 + 2] = allWeldedFaces[i][2];
        }
        const vBuf = flatV.buffer;
        const fBuf = flatF.buffer;
        const smoothed = await meshWorkerPool.runTask<TaubinSmoothOutput>(
          'TAUBIN_SMOOTH',
          {
            verticesBuffer: vBuf,
            facesBuffer: fBuf,
            iterations: Math.max(2, adaptive.taubinPasses + 1),
            lambda: 0.45,
            mu: -0.47,
            preserveBoundary: false,
          },
          [vBuf, fBuf],
          useWorkers,
        );
        const outArr = new Float32Array(smoothed.verticesBuffer);
        smoothWelded = [];
        for (let i = 0; i < weldedVerts.length; i++) {
          smoothWelded.push([outArr[i * 3], outArr[i * 3 + 1], outArr[i * 3 + 2]]);
        }
      }

      // Separar costuras UV por grupo: Frente [0.015..0.485], Pared lateral (borde frontal) [0.015..0.485], Espalda [0.515..0.985]
      const uvGroupMap = new Map<string, number>();
      const getGroupVert = (origIdx: number, group: 'front' | 'back' | 'side'): number => {
        const key = `${origIdx}:${group}`;
        const existing = uvGroupMap.get(key);
        if (existing !== undefined) return existing;
        const idx = vertices.length;
        uvGroupMap.set(key, idx);
        const pt = smoothWelded[origIdx];
        const [uX, uY] = weldedGridUV[origIdx];
        vertices.push([pt[0], pt[1], pt[2]]);
        if (group === 'back') {
          uvs.push([0.515 + (1 - uX) * 0.47, uY]);
        } else {
          uvs.push([0.015 + uX * 0.47, uY]);
        }
        return idx;
      };

      for (const [a, b, c] of frontTris) {
        faces.push([getGroupVert(a, 'front'), getGroupVert(b, 'front'), getGroupVert(c, 'front')]);
      }
      for (const [a, b, c] of sideTris) {
        faces.push([getGroupVert(a, 'side'), getGroupVert(b, 'side'), getGroupVert(c, 'side')]);
      }
      for (const [a, b, c] of backTris) {
        faces.push([getGroupVert(a, 'back'), getGroupVert(b, 'back'), getGroupVert(c, 'back')]);
      }
    }
  }

  if (faces.length === 0) {
    throw new Error('No se pudieron triangular suficientes caras en la silueta.');
  }

  if (style === 'cod1_parts' && adaptive.taubinPasses > 0) {
    onProgress?.(86, 'Suavizando cápsulas anatómicas (Taubin)...');
    const flatVerts = new Float32Array(vertices.length * 3);
    for (let i = 0; i < vertices.length; i++) {
      flatVerts[i * 3] = vertices[i][0];
      flatVerts[i * 3 + 1] = vertices[i][1];
      flatVerts[i * 3 + 2] = vertices[i][2];
    }
    const flatFaces = new Uint32Array(faces.length * 3);
    for (let i = 0; i < faces.length; i++) {
      flatFaces[i * 3] = faces[i][0];
      flatFaces[i * 3 + 1] = faces[i][1];
      flatFaces[i * 3 + 2] = faces[i][2];
    }
    const vBuf = flatVerts.buffer;
    const fBuf = flatFaces.buffer;
    const smoothed = await meshWorkerPool.runTask<TaubinSmoothOutput>(
      'TAUBIN_SMOOTH',
      {
        verticesBuffer: vBuf,
        facesBuffer: fBuf,
        iterations: 2,
        lambda: 0.42,
        mu: -0.44,
        preserveBoundary: true,
      },
      [vBuf, fBuf],
      useWorkers,
    );
    const outArr = new Float32Array(smoothed.verticesBuffer);
    vertices = [];
    for (let i = 0; i < outArr.length / 3; i++) {
      vertices.push([outArr[i * 3], outArr[i * 3 + 1], outArr[i * 3 + 2]]);
    }
  }

  const defaultCreaseAngle =
    style === 'cod1_hard'
      ? 35
      : style === 'cod1_parts' || style === 'coh1_prop' || style === 'trellis_ovoxel'
        ? 68
        : 180;

  let mesh: EditableMesh = {
    id: createId('mesh'),
    name: `Modelo_${reference.name.replace(/\.[^/.]+$/, '')}`,
    vertices,
    uvs,
    faces,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    creaseAngleDeg: defaultCreaseAngle,
    reconstructionRecipe: {
      sourceMode: '1imagen',
      referenceIds: [reference.id],
      style,
      threshold: adaptive.threshold,
      depthFactor: baseDepthFactor,
      invertMask: effectiveInvert,
      autoSegment,
      autoParams,
      aoStrength: effectiveAo,
      normalStrength,
    },
    autoCalibratedInfo: calibratedInfo,
    material: {
      ...defaultMaterial('#CBD5E1'),
      roughness: style === 'cod1_hard' || style === 'cod1_parts' ? 0.52 : 0.68,
      metalness: style === 'cod1_hard' ? 0.22 : 0.08,
      uvProjection: style === 'lathe_360' ? 'cylindrical' : 'planar',
      textureDataUrl: bakedTextureUrl,
      textureName: `${reference.name}_baked.png`,
      normalTextureDataUrl: bakedNormalUrl,
      normalScale: bakedNormalUrl ? 0.85 : undefined,
      aoStrength: effectiveAo,
    },
  };

  const cropAspect = cropW / Math.max(1, cropH);
  const scaledWidth = preserveAspect
    ? Math.max(1, targetDimensions.height * cropAspect)
    : targetDimensions.width;
  const scaledDepth = Math.max(
    targetDimensions.depth * baseDepthFactor * 0.9,
    scaledWidth * 0.34,
  );

  mesh = scaleMeshToDimensions(
    mesh,
    scaledWidth,
    targetDimensions.height,
    scaledDepth,
  );
  mesh.uvs = uvs;
  mesh.restVertices = mesh.vertices.map((v) => [...v] as Vec3);

  if (autoGenerateLods) {
    onProgress?.(94, 'Generando niveles de detalle LOD0 / LOD1 / LOD2 (OpenGL 1.1)...');
    mesh = generateMeshLods(mesh);
  }

  const qualityScore = computeMeshQualityScore(mesh, cfg.triangleBudget);
  const workerStats = meshWorkerPool.getStats();
  const actuallyUsedWorkers = useWorkers && workerStats.workersSupported;
  let nextBrain = brain;
  if (useProceduralLearning) {
    nextBrain = recordGenerationOutcome({
      signature,
      style,
      thresholdUsed: adaptive.threshold,
      qualityScore,
      usedGpu: Boolean(gpuRes),
      usedWorkers: actuallyUsedWorkers,
    });
  }

  onStats?.({
    usedGpu: Boolean(gpuRes),
    gpuName: gpuRes?.gpuRendererName ?? 'CPU/RAM',
    usedWorkers: actuallyUsedWorkers,
    workerThreads: workerStats.poolSize,
    usedAiDepth: Boolean(aiDepth),
    qualityScore,
    proceduralLevel: nextBrain.generation,
    calibrationNote: adaptive.calibrationNote,
  });

  onProgress?.(100, 'Modelo 3D AAA con LOD0/1/2 generado');
  return mesh;
}

interface ProcessedViewFace {
  role: ViewRole;
  width: number;
  height: number;
  data: Uint8ClampedArray;
  mask: Uint8Array;
  sdf: Float32Array;
  minX: number;
  minY: number;
  cropW: number;
  cropH: number;
  aiDepth: Float32Array | null;
}

function computeSignedDistance2D(mask: Uint8Array, w: number, h: number): Float32Array {
  const total = w * h;
  const insideDist = new Float32Array(total);
  const outsideDist = new Float32Array(total);
  const INF = 1e6;

  for (let i = 0; i < total; i++) {
    insideDist[i] = mask[i] === 1 ? INF : 0;
    outsideDist[i] = mask[i] === 0 ? INF : 0;
  }

  const sweep = (arr: Float32Array) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (arr[i] === 0) continue;
        let d = arr[i];
        if (x > 0) d = Math.min(d, arr[i - 1] + 1);
        if (y > 0) d = Math.min(d, arr[i - w] + 1);
        if (x > 0 && y > 0) d = Math.min(d, arr[i - w - 1] + 1.414);
        if (x + 1 < w && y > 0) d = Math.min(d, arr[i - w + 1] + 1.414);
        arr[i] = d;
      }
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        if (arr[i] === 0) continue;
        let d = arr[i];
        if (x + 1 < w) d = Math.min(d, arr[i + 1] + 1);
        if (y + 1 < h) d = Math.min(d, arr[i + w] + 1);
        if (x + 1 < w && y + 1 < h) d = Math.min(d, arr[i + w + 1] + 1.414);
        if (x > 0 && y + 1 < h) d = Math.min(d, arr[i + w - 1] + 1.414);
        arr[i] = d;
      }
    }
  };

  sweep(insideDist);
  sweep(outsideDist);

  const sdf = new Float32Array(total);
  const norm = Math.max(8, Math.min(w, h) * 0.25);
  for (let i = 0; i < total; i++) {
    sdf[i] = mask[i] === 1 ? insideDist[i] / norm : -outsideDist[i] / norm;
  }
  return sdf;
}

function sampleFaceSdfNormalized(face: ProcessedViewFace, u: number, v: number): number {
  const clampedU = Math.max(-0.08, Math.min(1.08, u));
  const clampedV = Math.max(-0.08, Math.min(1.08, v));
  const fx = face.minX + clampedU * (face.cropW - 1);
  const fy = face.minY + (1 - clampedV) * (face.cropH - 1);

  if (fx < 0 || fx > face.width - 1 || fy < 0 || fy > face.height - 1) {
    return -0.8;
  }

  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(face.width - 1, x0 + 1);
  const y1 = Math.min(face.height - 1, y0 + 1);
  const wx = fx - x0;
  const wy = fy - y0;

  const s00 = face.sdf[y0 * face.width + x0];
  const s10 = face.sdf[y0 * face.width + x1];
  const s01 = face.sdf[y1 * face.width + x0];
  const s11 = face.sdf[y1 * face.width + x1];

  return (
    s00 * (1 - wx) * (1 - wy) +
    s10 * wx * (1 - wy) +
    s01 * (1 - wx) * wy +
    s11 * wx * wy
  );
}

function sampleFaceAiDepthNormalized(face: ProcessedViewFace | null, u: number, v: number): number {
  if (!face?.aiDepth) return 0.5;
  const fx = Math.max(0, Math.min(face.width - 1, face.minX + u * (face.cropW - 1)));
  const fy = Math.max(0, Math.min(face.height - 1, face.minY + (1 - v) * (face.cropH - 1)));
  const x = Math.round(fx);
  const y = Math.round(fy);
  return face.aiDepth[y * face.width + x];
}

/**
 * Horneado de Atlas 2x2 de las 4 caras (Frontal, Lateral Der., Trasera, Lateral Izq.)
 * estilo Meshy: muestreo bilineal + proyección cosenoidal multi-cámara por ángulo,
 * relleno de oclusiones, dilatación por cuadrante, cavidad micro-AO y Mapa Normal tangente.
 */
function bakeFourViewTextureAtlas(
  facesByQuad: [ProcessedViewFace, ProcessedViewFace, ProcessedViewFace, ProcessedViewFace],
  atlasSize: number,
  aoStrength = 0.16,
  normalStrength = 2.0,
): {diffuseUrl: string; normalUrl?: string} {
  if (typeof document === 'undefined') {
    return {diffuseUrl: '', normalUrl: undefined};
  }
  const half = Math.floor(atlasSize / 2);
  const canvas = document.createElement('canvas');
  canvas.width = atlasSize;
  canvas.height = atlasSize;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(atlasSize, atlasSize);
  const dst = out.data;

  // Cuadrantes de imagen (ty=0 arriba):
  // [0] Frontal -> top-left    (u in [0..0.5], v in [0.5..1])
  // [1] Lateral -> top-right   (u in [0.5..1], v in [0.5..1])
  // [2] Trasera -> bottom-left (u in [0..0.5], v in [0..0.5])
  // [3] Lat.Izq -> bottom-right(u in [0.5..1], v in [0..0.5])
  const offsets: Array<[number, number]> = [
    [0, 0],
    [half, 0],
    [0, half],
    [half, half],
  ];
  const adj: Array<[number, number]> = [
    [3, 1], // Frontal(0): izq=Lat.Izq(3), der=Lat.Der(1)
    [0, 2], // Lat.Der(1): izq=Frontal(0), der=Trasera(2)
    [1, 3], // Trasera(2): izq=Lat.Der(1), der=Lat.Izq(3)
    [2, 0], // Lat.Izq(3): izq=Trasera(2), der=Frontal(0)
  ];

  const sampleFaceBilinear = (
    face: ProcessedViewFace,
    uNorm: number,
    vTopDown: number,
  ): {r: number; g: number; b: number; ok: boolean; conf: number} => {
    const fx = Math.min(
      face.width - 1,
      Math.max(0, face.minX + Math.max(0, Math.min(1, uNorm)) * (face.cropW - 1)),
    );
    const fy = Math.min(
      face.height - 1,
      Math.max(0, face.minY + Math.max(0, Math.min(1, vTopDown)) * (face.cropH - 1)),
    );
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(face.width - 1, x0 + 1);
    const y1 = Math.min(face.height - 1, y0 + 1);
    const wx = fx - x0;
    const wy = fy - y0;

    const i00 = y0 * face.width + x0;
    const i10 = y0 * face.width + x1;
    const i01 = y1 * face.width + x0;
    const i11 = y1 * face.width + x1;

    const w00 = (1 - wx) * (1 - wy) * face.mask[i00];
    const w10 = wx * (1 - wy) * face.mask[i10];
    const w01 = (1 - wx) * wy * face.mask[i01];
    const w11 = wx * wy * face.mask[i11];
    const wSum = w00 + w10 + w01 + w11;
    const nearIdx = Math.round(fy) * face.width + Math.round(fx);

    if (!(wSum > 0.22 || face.mask[nearIdx] === 1)) {
      return {r: 68, g: 74, b: 84, ok: false, conf: 0};
    }

    if (wSum > 0.05) {
      const r =
        (face.data[i00 * 4] * w00 +
          face.data[i10 * 4] * w10 +
          face.data[i01 * 4] * w01 +
          face.data[i11 * 4] * w11) /
        wSum;
      const g =
        (face.data[i00 * 4 + 1] * w00 +
          face.data[i10 * 4 + 1] * w10 +
          face.data[i01 * 4 + 1] * w01 +
          face.data[i11 * 4 + 1] * w11) /
        wSum;
      const b =
        (face.data[i00 * 4 + 2] * w00 +
          face.data[i10 * 4 + 2] * w10 +
          face.data[i01 * 4 + 2] * w01 +
          face.data[i11 * 4 + 2] * w11) /
        wSum;
      return {r, g, b, ok: true, conf: Math.min(1, wSum)};
    }

    return {
      r: face.data[nearIdx * 4],
      g: face.data[nearIdx * 4 + 1],
      b: face.data[nearIdx * 4 + 2],
      ok: true,
      conf: 0.7,
    };
  };

  for (let q = 0; q < 4; q++) {
    const face = facesByQuad[q];
    const [leftQ, rightQ] = adj[q];
    const leftFace = facesByQuad[leftQ];
    const rightFace = facesByQuad[rightQ];
    const [ox, oy] = offsets[q];
    const valid = new Uint8Array(half * half);

    for (let ly = 0; ly < half; ly++) {
      const vTopDown = ly / Math.max(1, half - 1);
      for (let lx = 0; lx < half; lx++) {
        const uNorm = lx / Math.max(1, half - 1);
        const primary = sampleFaceBilinear(face, uNorm, vTopDown);

        // Ponderación cosenoidal de Meshy frente a cámara adyacente según ángulo superficial
        const sinAlpha = Math.max(-1, Math.min(1, 2 * uNorm - 1));
        const cosAlpha = Math.sqrt(Math.max(0, 1 - sinAlpha * sinAlpha));
        const useLeftNeighbor = uNorm < 0.5;
        const nbFace = useLeftNeighbor ? leftFace : rightFace;
        const nbUNorm = useLeftNeighbor ? 0.5 + 0.5 * cosAlpha : 0.5 - 0.5 * cosAlpha;

        let outR = primary.r;
        let outG = primary.g;
        let outB = primary.b;
        let hasValid = primary.ok;

        if (nbFace !== face && (Math.abs(sinAlpha) > 0.35 || !primary.ok)) {
          const nbSample = sampleFaceBilinear(nbFace, nbUNorm, vTopDown);
          if (nbSample.ok) {
            if (!primary.ok) {
              // Relleno de oclusión con vista vecina
              outR = nbSample.r;
              outG = nbSample.g;
              outB = nbSample.b;
              hasValid = true;
            } else {
              const wP = Math.pow(Math.max(0.08, cosAlpha), 1.35) * primary.conf;
              const wN = Math.pow(Math.max(0, (Math.abs(sinAlpha) - 0.35) / 0.65), 1.35) * nbSample.conf * 0.82;
              const wTot = wP + wN;
              if (wTot > 1e-4) {
                outR = (primary.r * wP + nbSample.r * wN) / wTot;
                outG = (primary.g * wP + nbSample.g * wN) / wTot;
                outB = (primary.b * wP + nbSample.b * wN) / wTot;
              }
            }
          }
        }

        const dIdx = ((oy + ly) * atlasSize + (ox + lx)) * 4;
        if (hasValid) {
          valid[ly * half + lx] = 1;
          dst[dIdx] = Math.min(255, Math.max(0, Math.round(outR)));
          dst[dIdx + 1] = Math.min(255, Math.max(0, Math.round(outG)));
          dst[dIdx + 2] = Math.min(255, Math.max(0, Math.round(outB)));
          dst[dIdx + 3] = 255;
        } else {
          dst[dIdx] = 68;
          dst[dIdx + 1] = 74;
          dst[dIdx + 2] = 84;
          dst[dIdx + 3] = 255;
        }
      }
    }

    // Dilatar bordes dentro del cuadrante sin invadir otros cuadrantes
    let currValid = valid;
    for (let pass = 0; pass < 6; pass++) {
      const nextValid = new Uint8Array(currValid);
      for (let ly = 1; ly < half - 1; ly++) {
        for (let lx = 1; lx < half - 1; lx++) {
          const lIdx = ly * half + lx;
          if (currValid[lIdx] === 1) continue;
          const nbs = [lIdx - 1, lIdx + 1, lIdx - half, lIdx + half];
          for (const nb of nbs) {
            if (currValid[nb] === 1) {
              const nbY = Math.floor(nb / half);
              const nbX = nb % half;
              const dP = ((oy + ly) * atlasSize + (ox + lx)) * 4;
              const sP = ((oy + nbY) * atlasSize + (ox + nbX)) * 4;
              dst[dP] = dst[sP];
              dst[dP + 1] = dst[sP + 1];
              dst[dP + 2] = dst[sP + 2];
              nextValid[lIdx] = 1;
              break;
            }
          }
        }
      }
      currValid = nextValid;
    }
  }

  applyCavityMicroAoToRgba(dst, atlasSize, aoStrength);
  ctx.putImageData(out, 0, 0);

  return {
    diffuseUrl: canvas.toDataURL('image/png'),
    normalUrl: bakeNormalMapFromRgba(dst, atlasSize, normalStrength),
  };
}

/**
 * Reconstrucción 3D AAA desde hasta 4 Caras (Frontal, Lateral Der., Trasera, Lateral Izq.)
 * usando campos de distancia firmados continuos (SDF), extracción Surface Nets suave,
 * suavizado Taubin, horneado de atlas de 4 caras 2x2 y generación automática LOD0/1/2.
 */
export async function reconstructFourViewModel(params: {
  references: ReferenceImage[];
  profile: HardwareProfile;
  threshold: number;
  autoParams?: boolean;
  smoothIterations?: number;
  aoStrength?: number;
  normalStrength?: number;
  targetDimensions: TargetDimensions;
  useWorkers?: boolean;
  externalDepthByRole?: Partial<Record<ViewRole, string>>;
  onProgress?: (pct: number, label: string) => void;
}): Promise<EditableMesh> {
  const {
    references,
    profile,
    threshold,
    autoParams = true,
    smoothIterations = 2,
    aoStrength = 0.16,
    normalStrength = 2.0,
    targetDimensions,
    useWorkers = true,
    externalDepthByRole,
    onProgress,
  } = params;

  const frontRef =
    references.find((r) => r.role === 'frontal') ??
    references.find((r) => r.role === 'unica') ??
    references[0];
  const rightRef = references.find((r) => r.role === 'lateral');
  const backRef = references.find((r) => r.role === 'trasera');
  const leftRef = references.find((r) => r.role === 'lateral_izq');
  const topRef = references.find((r) => r.role === 'superior');

  if (!frontRef) {
    throw new Error('Carga al menos la vista Frontal (y opcionalmente Lateral, Trasera e Izquierda).');
  }

  const analyzeRes = profile === 'ULTRALIGERO' ? 144 : profile === 'EQUILIBRADO' ? 192 : 240;
  onProgress?.(10, 'Segmentando y alineando las 4 caras por silueta...');

  const buildProcessedFace = async (
    ref: ReferenceImage | undefined,
    role: ViewRole,
  ): Promise<ProcessedViewFace | null> => {
    if (!ref) return null;
    const {width, height, data} = await decodeImagePixels(ref.dataUrl, analyzeRes);
    const localCalib = autoParams ? autoAnalyzeSingleImagePixels(data, width, height) : null;
    const thr = localCalib ? localCalib.threshold : threshold;
    const mask = autoSegmentForegroundMask(data, width, height, thr, false, true);

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let fg = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (mask[y * width + x] === 1) {
          fg++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (fg < 16 || maxX <= minX || maxY <= minY) {
      return null;
    }

    const pad = 2;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);

    const sdf = computeSignedDistance2D(mask, width, height);
    const aiUrl = externalDepthByRole?.[role];
    const aiDepth = aiUrl ? await decodeAiDepthArray(aiUrl, width, height) : null;

    return {
      role,
      width,
      height,
      data,
      mask,
      sdf,
      minX,
      minY,
      cropW: maxX - minX + 1,
      cropH: maxY - minY + 1,
      aiDepth,
    };
  };

  const [frontFace, rightFace, backFace, leftFace, topFace] = await Promise.all([
    buildProcessedFace(frontRef, 'frontal'),
    buildProcessedFace(rightRef, 'lateral'),
    buildProcessedFace(backRef, 'trasera'),
    buildProcessedFace(leftRef, 'lateral_izq'),
    buildProcessedFace(topRef, 'superior'),
  ]);

  if (!frontFace) {
    throw new Error('No se detectó un objeto claro en la foto Frontal. Ajusta el fondo o el umbral.');
  }

  onProgress?.(26, 'Construyendo campo implícito 3D continuo de 4 vistas...');
  const gridN = profile === 'ULTRALIGERO' ? 24 : profile === 'EQUILIBRADO' ? 34 : 44;
  const Nx = gridN;
  const Ny = gridN + 4;
  const Nz = gridN;

  const field = new Float32Array(Nx * Ny * Nz);

  const pairCombine = (a: number | null, b: number | null): number | null => {
    if (a !== null && b !== null) {
      return 0.6 * Math.min(a, b) + 0.4 * (0.5 * (a + b));
    }
    return a !== null ? a : b;
  };

  for (let z = 0; z < Nz; z++) {
    const nz = z / (Nz - 1);
    const padBorderZ = z === 0 || z === Nz - 1;
    for (let y = 0; y < Ny; y++) {
      const ny = y / (Ny - 1);
      const padBorderY = y === 0 || y === Ny - 1;
      for (let x = 0; x < Nx; x++) {
        const nx = x / (Nx - 1);
        const idx = (z * Ny + y) * Nx + x;
        if (padBorderZ || padBorderY || x === 0 || x === Nx - 1) {
          field[idx] = -0.6;
          continue;
        }

        // Mapear el interior [1..N-2] ligeramente con margen para superficie cerrada
        const ux = (nx - 0.06) / 0.88;
        const vy = (ny - 0.05) / 0.9;
        const uz = (nz - 0.06) / 0.88;

        if (ux < -0.02 || ux > 1.02 || vy < -0.02 || vy > 1.02 || uz < -0.02 || uz > 1.02) {
          field[idx] = -0.5;
          continue;
        }

        const fVal = sampleFaceSdfNormalized(frontFace, ux, vy);
        const bVal = backFace ? sampleFaceSdfNormalized(backFace, 1 - ux, vy) : null;
        let sdfFB = pairCombine(fVal, bVal) ?? fVal;

        // Modular con profundidad neuronal si existe en Frontal o Trasera
        if (frontFace.aiDepth || backFace?.aiDepth) {
          const dF = frontFace.aiDepth ? sampleFaceAiDepthNormalized(frontFace, ux, vy) : 0.5;
          const dB = backFace?.aiDepth ? sampleFaceAiDepthNormalized(backFace, 1 - ux, vy) : 0.5;
          const depthBias = uz > 0.5 ? dF - 0.45 : dB - 0.45;
          sdfFB += depthBias * 0.14;
        }

        const rVal = rightFace ? sampleFaceSdfNormalized(rightFace, 1 - uz, vy) : null;
        const lVal = leftFace ? sampleFaceSdfNormalized(leftFace, uz, vy) : null;
        let sdfLR = pairCombine(rVal, lVal);

        // Si no hay vistas laterales, estimar perfil lateral elíptico proporcional al SDF frontal
        if (sdfLR === null) {
          const localThickness = Math.max(0.14, Math.min(0.46, 0.18 + Math.max(0, sdfFB) * 0.45));
          sdfLR = (localThickness - Math.abs(uz - 0.5)) * 2.2;
        }

        let val = Math.min(sdfFB, sdfLR);
        if (topFace) {
          const tVal = sampleFaceSdfNormalized(topFace, ux, 1 - uz);
          val = Math.min(val, tVal);
        }

        field[idx] = val;
      }
    }
    if (z % 6 === 0) {
      onProgress?.(28 + Math.round((z / Nz) * 32), `Evaluando volumen 4 caras (${z}/${Nz})...`);
      await yieldBatch();
    }
  }

  // Suavizado Gaussiano 3D ligero sobre el campo implícito para eliminar escalones de perspectiva entre fotos
  let smoothField = new Float32Array(field);
  for (let pass = 0; pass < 2; pass++) {
    const nextField = new Float32Array(smoothField);
    for (let z = 1; z < Nz - 1; z++) {
      for (let y = 1; y < Ny - 1; y++) {
        for (let x = 1; x < Nx - 1; x++) {
          const c = (z * Ny + y) * Nx + x;
          const avg6 =
            (smoothField[c - 1] +
              smoothField[c + 1] +
              smoothField[c - Nx] +
              smoothField[c + Nx] +
              smoothField[c - Nx * Ny] +
              smoothField[c + Nx * Ny]) /
            6;
          nextField[c] = smoothField[c] * 0.55 + avg6 * 0.45;
        }
      }
    }
    smoothField = nextField;
  }
  field.set(smoothField);

  onProgress?.(64, 'Extrayendo superficie suave Surface Nets...');
  await yieldBatch();

  // Extracción Surface Nets compartida en CPU: 1 vértice en el promedio de cruces por celda activa
  const {verts: netVerts, faces: netFaces} = extractSurfaceNetsFromVolume(field, Nx, Ny, Nz, 1);

  if (netFaces.length === 0) {
    throw new Error('Las 4 vistas no produjeron un volumen sólido común. Verifica la alineación o reduce el umbral.');
  }

  // Suavizado Taubin sin contracción antes de separar costuras UV por cara
  let smoothedVerts = netVerts;
  const taubinPasses = Math.max(1, Math.min(4, smoothIterations));
  if (taubinPasses > 0) {
    onProgress?.(76, 'Suavizando geometría Surface Nets (Taubin)...');
    const flatVerts = new Float32Array(netVerts.length * 3);
    for (let i = 0; i < netVerts.length; i++) {
      flatVerts[i * 3] = netVerts[i][0];
      flatVerts[i * 3 + 1] = netVerts[i][1];
      flatVerts[i * 3 + 2] = netVerts[i][2];
    }
    const flatFaces = new Uint32Array(netFaces.length * 3);
    for (let i = 0; i < netFaces.length; i++) {
      flatFaces[i * 3] = netFaces[i][0];
      flatFaces[i * 3 + 1] = netFaces[i][1];
      flatFaces[i * 3 + 2] = netFaces[i][2];
    }
    const vBuf = flatVerts.buffer;
    const fBuf = flatFaces.buffer;
    const res = await meshWorkerPool.runTask<TaubinSmoothOutput>(
      'TAUBIN_SMOOTH',
      {
        verticesBuffer: vBuf,
        facesBuffer: fBuf,
        iterations: taubinPasses,
        lambda: 0.48,
        mu: -0.5,
        preserveBoundary: false,
      },
      [vBuf, fBuf],
      useWorkers,
    );
    const outArr = new Float32Array(res.verticesBuffer);
    smoothedVerts = [];
    for (let i = 0; i < netVerts.length; i++) {
      smoothedVerts.push([outArr[i * 3], outArr[i * 3 + 1], outArr[i * 3 + 2]]);
    }
  }

  onProgress?.(84, 'Horneando Atlas de Textura 4 Caras y asignando UVs...');
  await yieldBatch();

  // Respaldo elegante si falta alguna de las 4 caras
  const quadFaces: [ProcessedViewFace, ProcessedViewFace, ProcessedViewFace, ProcessedViewFace] = [
    frontFace,
    rightFace ?? leftFace ?? frontFace,
    backFace ?? frontFace,
    leftFace ?? rightFace ?? frontFace,
  ];

  const atlasSize = profile === 'ULTRALIGERO' ? 512 : 1024;
  const {diffuseUrl: atlasDataUrl, normalUrl: atlasNormalUrl} = bakeFourViewTextureAtlas(
    quadFaces,
    atlasSize,
    aoStrength,
    normalStrength,
  );

  // Calcular bounding box del resultado suavizado para mapear UV [0..1] por cara dominante
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const [vx, vy, vz] of smoothedVerts) {
    if (vx < minX) minX = vx;
    if (vx > maxX) maxX = vx;
    if (vy < minY) minY = vy;
    if (vy > maxY) maxY = vy;
    if (vz < minZ) minZ = vz;
    if (vz > maxZ) maxZ = vz;
  }
  const spanX = Math.max(1e-4, maxX - minX);
  const spanY = Math.max(1e-4, maxY - minY);
  const spanZ = Math.max(1e-4, maxZ - minZ);

  // Asignar cuadrante por triángulo (evita triángulos estirados cruzando costuras del atlas)
  // Cuadrante 0 (top-left UV: u [0..0.5], v [0.5..1]): Frontal (+Z)
  // Cuadrante 1 (top-right UV: u [0.5..1], v [0.5..1]): Lateral Der (+X)
  // Cuadrante 2 (bottom-left UV: u [0..0.5], v [0..0.5]): Trasera (-Z)
  // Cuadrante 3 (bottom-right UV: u [0.5..1], v [0..0.5]): Lateral Izq (-X)
  const finalVerts: Vec3[] = [];
  const finalUvs: Vec2[] = [];
  const finalFaces: TriFace[] = [];
  const vertQuadMap = new Map<string, number>();

  const quadUvBounds: Array<[number, number]> = [
    [0, 0.5],
    [0.5, 0.5],
    [0, 0],
    [0.5, 0],
  ];

  const projectIntoQuad = (p: Vec3, quad: number): Vec2 => {
    const nx = (p[0] - minX) / spanX;
    const ny = (p[1] - minY) / spanY;
    const nz = (p[2] - minZ) / spanZ;
    let lu = nx;
    if (quad === 1) lu = 1 - nz;
    else if (quad === 2) lu = 1 - nx;
    else if (quad === 3) lu = nz;

    const margin = 0.015;
    const safeU = margin + Math.max(0, Math.min(1, lu)) * (1 - 2 * margin);
    const safeV = margin + Math.max(0, Math.min(1, ny)) * (1 - 2 * margin);
    const [qU0, qV0] = quadUvBounds[quad];
    return [qU0 + safeU * 0.5, qV0 + safeV * 0.5];
  };

  for (const [ia, ib, ic] of netFaces) {
    const a = smoothedVerts[ia];
    const b = smoothedVerts[ib];
    const c = smoothedVerts[ic];

    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    const fnx = aby * acz - abz * acy;
    const fnz = abx * acy - aby * acx;

    let quad = 0;
    if (Math.abs(fnz) >= Math.abs(fnx)) {
      quad = fnz >= 0 ? 0 : 2;
    } else {
      quad = fnx >= 0 ? 1 : 3;
    }

    const triIndices: number[] = [];
    for (const origIdx of [ia, ib, ic]) {
      const key = `${origIdx}:${quad}`;
      let mapped = vertQuadMap.get(key);
      if (mapped === undefined) {
        mapped = finalVerts.length;
        vertQuadMap.set(key, mapped);
        const pt = smoothedVerts[origIdx];
        finalVerts.push([pt[0], pt[1], pt[2]]);
        finalUvs.push(projectIntoQuad(pt, quad));
      }
      triIndices.push(mapped);
    }
    finalFaces.push([triIndices[0], triIndices[1], triIndices[2]]);
  }

  const frontAspect = frontFace.cropW / Math.max(1, frontFace.cropH);
  const sideRefFace = rightFace ?? leftFace;
  const sideAspect = sideRefFace
    ? sideRefFace.cropW / Math.max(1, sideRefFace.cropH)
    : Math.max(0.35, frontAspect * 0.72);

  const physHeight = targetDimensions.height;
  const physWidth = Math.max(1, physHeight * frontAspect);
  const physDepth = Math.max(1, physHeight * sideAspect);

  let mesh: EditableMesh = {
    id: createId('mesh'),
    name: `Modelo_4Caras_${frontRef.name.replace(/\.[^/.]+$/, '')}`,
    vertices: finalVerts,
    uvs: finalUvs,
    faces: finalFaces,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    creaseAngleDeg: 180,
    reconstructionRecipe: {
      sourceMode: '4caras',
      referenceIds: [frontRef, rightRef, backRef, leftRef, topRef]
        .filter((r): r is ReferenceImage => Boolean(r))
        .map((r) => r.id),
      style: '4caras',
      threshold,
      depthFactor: Number((physDepth / Math.max(1, physHeight)).toFixed(2)),
      invertMask: false,
      autoSegment: true,
      autoParams,
      smoothIterations,
      aoStrength,
      normalStrength,
    },
    autoCalibratedInfo: {
      threshold,
      depthFactor: Number((physDepth / Math.max(1, physHeight)).toFixed(2)),
      invertMask: false,
      aspectRatio: Number(frontAspect.toFixed(3)),
      fillRatio: 0.5,
      profileSummary: `4 Caras Surface Nets (${[frontRef, rightRef, backRef, leftRef].filter(Boolean).length}/4 fotos · Atlas 2×2 + AO/Normal)`,
    },
    material: {
      ...defaultMaterial('#CBD5E1'),
      roughness: 0.62,
      metalness: 0.1,
      uvProjection: 'cubic',
      textureDataUrl: atlasDataUrl,
      textureName: 'atlas_4caras_baked.png',
      normalTextureDataUrl: atlasNormalUrl,
      normalScale: atlasNormalUrl ? 0.85 : undefined,
      aoStrength,
    },
  };

  mesh = scaleMeshToDimensions(mesh, physWidth, physHeight, physDepth);
  mesh.uvs = finalUvs;
  mesh.restVertices = mesh.vertices.map((v) => [...v] as Vec3);

  onProgress?.(94, 'Generando niveles de detalle LOD0 / LOD1 / LOD2 (OpenGL 1.1)...');
  mesh = generateMeshLods(mesh);

  onProgress?.(100, 'Modelo 4 Caras con Atlas 360° y LOD0/1/2 listo');
  return mesh;
}

/**
 * Refinamiento procedural 1-clic (+1 Iteración): ejecuta Taubin + realce de aristas en Web Worker,
 * regenera LOD0/LOD1/LOD2 y retroalimenta al cerebro procedural offline.
 */
export async function refineMeshProcedurally(
  mesh: EditableMesh,
  profile: HardwareProfile,
  useWorkers = true,
): Promise<{
  mesh: EditableMesh;
  qualityScore: number;
  brain: ProceduralBrainState;
}> {
  const cfg = HARDWARE_PROFILES[profile];
  const currBrain = loadProceduralBrain();

  const flatVerts = new Float32Array(mesh.vertices.length * 3);
  for (let i = 0; i < mesh.vertices.length; i++) {
    flatVerts[i * 3] = mesh.vertices[i][0];
    flatVerts[i * 3 + 1] = mesh.vertices[i][1];
    flatVerts[i * 3 + 2] = mesh.vertices[i][2];
  }

  const flatFaces = new Uint32Array(mesh.faces.length * 3);
  for (let i = 0; i < mesh.faces.length; i++) {
    flatFaces[i * 3] = mesh.faces[i][0];
    flatFaces[i * 3 + 1] = mesh.faces[i][1];
    flatFaces[i * 3 + 2] = mesh.faces[i][2];
  }

  const vBuf = flatVerts.buffer;
  const fBuf = flatFaces.buffer;

  const res = await meshWorkerPool.runTask<ProceduralRefineOutput>(
    'PROCEDURAL_REFINE',
    {
      verticesBuffer: vBuf,
      facesBuffer: fBuf,
      iterations: 1,
      edgeSharpnessBoost: currBrain.edgeWeight,
    },
    [vBuf, fBuf],
    useWorkers,
  );

  const outArr = new Float32Array(res.verticesBuffer);
  const nextVertices: Vec3[] = [];
  for (let i = 0; i < mesh.vertices.length; i++) {
    nextVertices.push([outArr[i * 3], outArr[i * 3 + 1], outArr[i * 3 + 2]]);
  }

  let refinedMesh: EditableMesh = {
    ...mesh,
    vertices: nextVertices,
    restVertices: nextVertices.map((v) => [...v] as Vec3),
  };
  refinedMesh = generateMeshLods(refinedMesh);

  const qualityScore = computeMeshQualityScore(refinedMesh, cfg.triangleBudget);
  const updatedBrain = recordRefinementOutcome(qualityScore);

  return {
    mesh: refinedMesh,
    qualityScore,
    brain: updatedBrain,
  };
}



