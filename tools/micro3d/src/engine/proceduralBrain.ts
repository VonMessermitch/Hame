/**
 * Cerebro Procedural Auto-Evolutivo 100 % Offline (persistente en localStorage).
 * Extrae firmas visuales de cada imagen, mide la calidad geométrica objetiva
 * de las mallas generadas/refinadas/exportadas y calibra progresivamente los parámetros
 * de umbral, curvatura de relieve, suavizado Taubin y contraste de oclusión.
 */

import type {EditableMesh} from '../types/studio';
import type {TexturedGenerationStyle} from './imageReconstruction';

const BRAIN_STORAGE_KEY = 'micro3d_procedural_brain_v1';

export interface ImageVisualSignature {
  contrast: number;
  edgeDensity: number;
  fillRatio: number;
}

export interface SignatureHistoryEntry {
  signature: ImageVisualSignature;
  style: TexturedGenerationStyle;
  thresholdUsed: number;
  qualityScore: number;
  timestamp: string;
}

export interface ProceduralBrainState {
  generation: number;
  modelsGenerated: number;
  refinementsApplied: number;
  exportsCount: number;
  avgQualityScore: number;
  lastQualityScore: number;
  thresholdBias: number;
  depthGammaBias: number;
  edgeWeight: number;
  aoContrast: number;
  taubinPasses: number;
  recentHistory: SignatureHistoryEntry[];
  updatedAt: string;
}

export interface AdaptiveGenerationParams {
  threshold: number;
  depthGamma: number;
  edgeWeight: number;
  aoContrast: number;
  taubinPasses: number;
  calibrationNote: string;
}

export function createDefaultBrain(): ProceduralBrainState {
  return {
    generation: 1,
    modelsGenerated: 0,
    refinementsApplied: 0,
    exportsCount: 0,
    avgQualityScore: 72,
    lastQualityScore: 0,
    thresholdBias: 0,
    depthGammaBias: 0,
    edgeWeight: 0.12,
    aoContrast: 0.16,
    taubinPasses: 1,
    recentHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadProceduralBrain(): ProceduralBrainState {
  try {
    const raw = localStorage.getItem(BRAIN_STORAGE_KEY);
    if (!raw) return createDefaultBrain();
    const parsed = JSON.parse(raw) as Partial<ProceduralBrainState>;
    return {
      ...createDefaultBrain(),
      ...parsed,
      recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory.slice(0, 12) : [],
    };
  } catch {
    return createDefaultBrain();
  }
}

export function saveProceduralBrain(state: ProceduralBrainState): void {
  try {
    localStorage.setItem(BRAIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar si almacenamiento local está lleno
  }
}

export function resetProceduralBrain(): ProceduralBrainState {
  const fresh = createDefaultBrain();
  saveProceduralBrain(fresh);
  return fresh;
}

export function extractImageSignature(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): ImageVisualSignature {
  const step = Math.max(1, Math.floor(Math.min(width, height) / 48));
  let sumL = 0;
  let sumL2 = 0;
  let edgeSum = 0;
  let fgGuess = 0;
  let count = 0;

  const bgR = pixels[0];
  const bgG = pixels[1];
  const bgB = pixels[2];

  for (let y = step; y < height - step; y += step) {
    for (let x = step; x < width - step; x += step) {
      const i = (y * width + x) * 4;
      const ir = (y * width + (x + step)) * 4;
      const ib = ((y + step) * width + x) * 4;

      const l = (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]) / 255;
      const lr = (0.299 * pixels[ir] + 0.587 * pixels[ir + 1] + 0.114 * pixels[ir + 2]) / 255;
      const lb = (0.299 * pixels[ib] + 0.587 * pixels[ib + 1] + 0.114 * pixels[ib + 2]) / 255;

      sumL += l;
      sumL2 += l * l;
      edgeSum += Math.abs(l - lr) + Math.abs(l - lb);

      const dBg = Math.hypot(pixels[i] - bgR, pixels[i + 1] - bgG, pixels[i + 2] - bgB);
      if (dBg > 36) fgGuess++;
      count++;
    }
  }

  const safeN = Math.max(1, count);
  const mean = sumL / safeN;
  const variance = Math.max(0, sumL2 / safeN - mean * mean);

  return {
    contrast: Math.min(1, Math.sqrt(variance) * 2.5),
    edgeDensity: Math.min(1, (edgeSum / safeN) * 2.2),
    fillRatio: fgGuess / safeN,
  };
}

export function computeAdaptiveParams(
  brain: ProceduralBrainState,
  baseThreshold: number,
  baseDepth: number,
  style: TexturedGenerationStyle,
  signature: ImageVisualSignature,
): AdaptiveGenerationParams {
  // Buscar firma visual previa similar para ajustar sesgo contextual
  let localThresholdNudge = 0;
  let bestMatchScore = 0;
  for (const h of brain.recentHistory) {
    const dist =
      Math.abs(h.signature.contrast - signature.contrast) +
      Math.abs(h.signature.edgeDensity - signature.edgeDensity);
    if (dist < 0.35 && h.qualityScore > bestMatchScore) {
      bestMatchScore = h.qualityScore;
      localThresholdNudge = (h.thresholdUsed - baseThreshold) * 0.25;
    }
  }

  // Compensación de bajo contraste para fotos de móvil con iluminación difusa
  const contrastCompensation = signature.contrast < 0.22 ? -4 : signature.contrast > 0.65 ? 3 : 0;

  const threshold = Math.round(
    Math.max(14, Math.min(125, baseThreshold + brain.thresholdBias + localThresholdNudge + contrastCompensation)),
  );

  const depthGamma = Math.max(
    0.35,
    Math.min(1.15, 0.58 + brain.depthGammaBias + (baseDepth - 0.55) * 0.25),
  );

  const edgeWeight = Math.max(
    0.05,
    Math.min(
      0.34,
      brain.edgeWeight +
        (signature.edgeDensity > 0.35 ? 0.04 : 0) +
        (style === 'cod1_hard' || style === 'cod1_parts' ? 0.05 : 0),
    ),
  );

  const aoContrast = Math.max(0.12, Math.min(0.28, brain.aoContrast));
  const taubinPasses = Math.max(
    1,
    Math.min(4, brain.taubinPasses + (style === 'dao_organic' ? 1 : 0)),
  );

  return {
    threshold,
    depthGamma,
    edgeWeight,
    aoContrast,
    taubinPasses,
    calibrationNote: `Gen #${brain.generation} · umbral ${threshold} · nitidez ${(edgeWeight * 100).toFixed(0)}% · Taubin x${taubinPasses}`,
  };
}

/**
 * Calcula una métrica geométrica objetiva 0..100 para evaluar topología,
 * proporción de triángulos frente al presupuesto y compacidad de caras.
 */
export function computeMeshQualityScore(
  mesh: EditableMesh,
  triangleBudget: number,
): number {
  const vCount = mesh.vertices.length;
  const fCount = mesh.faces.length;
  if (vCount < 4 || fCount < 4) return 20;

  const edgeUse = new Map<string, number>();
  let degenerate = 0;

  for (const [a, b, c] of mesh.faces) {
    if (a === b || b === c || a === c) {
      degenerate++;
      continue;
    }
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    const vc = mesh.vertices[c];
    if (!va || !vb || !vc) {
      degenerate++;
      continue;
    }

    const abx = vb[0] - va[0];
    const aby = vb[1] - va[1];
    const abz = vb[2] - va[2];
    const acx = vc[0] - va[0];
    const acy = vc[1] - va[1];
    const acz = vc[2] - va[2];
    const area2 = Math.hypot(
      aby * acz - abz * acy,
      abz * acx - abx * acz,
      abx * acy - aby * acx,
    );
    if (area2 < 1e-7) degenerate++;

    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of pairs) {
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      edgeUse.set(k, (edgeUse.get(k) ?? 0) + 1);
    }
  }

  let manifoldEdges = 0;
  edgeUse.forEach((cnt) => {
    if (cnt === 2) manifoldEdges++;
  });

  const manifoldRatio = edgeUse.size > 0 ? manifoldEdges / edgeUse.size : 0;
  const nonDegenerateRatio = 1 - degenerate / Math.max(1, fCount);

  // Calibración de presupuesto: óptimo entre 20% y 92% del límite del perfil
  const ratio = fCount / Math.max(100, triangleBudget);
  const budgetScore =
    ratio <= 1 ? 0.65 + 0.35 * Math.min(1, ratio / 0.35) : Math.max(0.3, 1 - (ratio - 1) * 0.5);

  const uvCoverage = mesh.uvs.length === vCount ? 1 : 0.7;

  const raw =
    (manifoldRatio * 0.42 +
      nonDegenerateRatio * 0.28 +
      budgetScore * 0.20 +
      uvCoverage * 0.10) *
    100;

  return Math.max(35, Math.min(99, Math.round(raw)));
}

function computeGenerationLevel(
  models: number,
  refinements: number,
  exports: number,
): number {
  return 1 + Math.floor((models + refinements * 1.5 + exports * 2) / 2);
}

export function recordGenerationOutcome(params: {
  signature: ImageVisualSignature;
  style: TexturedGenerationStyle;
  thresholdUsed: number;
  qualityScore: number;
  usedGpu: boolean;
  usedWorkers: boolean;
}): ProceduralBrainState {
  const prev = loadProceduralBrain();
  const modelsGenerated = prev.modelsGenerated + 1;
  const avgQualityScore = Math.round(
    (prev.avgQualityScore * prev.modelsGenerated + params.qualityScore) / modelsGenerated,
  );

  // Ajuste procedural gradual según la calidad obtenida
  const deltaFromAvg = params.qualityScore - prev.avgQualityScore;
  const nextEdgeWeight = Math.max(
    0.08,
    Math.min(0.28, prev.edgeWeight + (deltaFromAvg >= 0 ? 0.012 : -0.006)),
  );
  const nextAoContrast = Math.max(
    0.13,
    Math.min(0.26, prev.aoContrast + (params.usedGpu ? 0.008 : 0.004)),
  );
  const nextTaubin =
    params.qualityScore < 76 ? Math.min(3, prev.taubinPasses + 1) : prev.taubinPasses;

  const nextHistory: SignatureHistoryEntry[] = [
    {
      signature: params.signature,
      style: params.style,
      thresholdUsed: params.thresholdUsed,
      qualityScore: params.qualityScore,
      timestamp: new Date().toISOString(),
    },
    ...prev.recentHistory,
  ].slice(0, 12);

  const next: ProceduralBrainState = {
    ...prev,
    modelsGenerated,
    generation: computeGenerationLevel(modelsGenerated, prev.refinementsApplied, prev.exportsCount),
    avgQualityScore,
    lastQualityScore: params.qualityScore,
    edgeWeight: Number(nextEdgeWeight.toFixed(3)),
    aoContrast: Number(nextAoContrast.toFixed(3)),
    taubinPasses: nextTaubin,
    recentHistory: nextHistory,
    updatedAt: new Date().toISOString(),
  };

  saveProceduralBrain(next);
  return next;
}

export function recordRefinementOutcome(qualityScore: number): ProceduralBrainState {
  const prev = loadProceduralBrain();
  const refinementsApplied = prev.refinementsApplied + 1;
  const next: ProceduralBrainState = {
    ...prev,
    refinementsApplied,
    generation: computeGenerationLevel(
      prev.modelsGenerated,
      refinementsApplied,
      prev.exportsCount,
    ),
    lastQualityScore: qualityScore,
    avgQualityScore: Math.round((prev.avgQualityScore * 3 + qualityScore) / 4),
    edgeWeight: Number(Math.min(0.30, prev.edgeWeight + 0.01).toFixed(3)),
    taubinPasses: Math.min(4, Math.max(1, prev.taubinPasses)),
    updatedAt: new Date().toISOString(),
  };
  saveProceduralBrain(next);
  return next;
}

export function recordExportReinforcement(): ProceduralBrainState {
  const prev = loadProceduralBrain();
  const exportsCount = prev.exportsCount + 1;
  const next: ProceduralBrainState = {
    ...prev,
    exportsCount,
    generation: computeGenerationLevel(
      prev.modelsGenerated,
      prev.refinementsApplied,
      exportsCount,
    ),
    updatedAt: new Date().toISOString(),
  };
  saveProceduralBrain(next);
  return next;
}
