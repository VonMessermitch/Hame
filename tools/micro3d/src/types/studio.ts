export type HardwareProfile = 'ULTRALIGERO' | 'EQUILIBRADO' | 'DETALLADO';

export interface ProfileSettings {
  id: HardwareProfile;
  label: string;
  description: string;
  maxImageDimension: number;
  silhouetteStep: number;
  extrudeDepthSteps: number;
  voxelResolution: number;
  photogrammetryMaxPoints: number;
  triangleBudget: number;
  memoryWarningMB: number;
}

export const HARDWARE_PROFILES: Record<HardwareProfile, ProfileSettings> = {
  ULTRALIGERO: {
    id: 'ULTRALIGERO',
    label: 'Ultraligero',
    description: 'Máxima compatibilidad para Atom N2600 y 2 GB RAM. Geometría compacta y texturas de 256 px.',
    maxImageDimension: 256,
    silhouetteStep: 4,
    extrudeDepthSteps: 1,
    voxelResolution: 20,
    photogrammetryMaxPoints: 180,
    triangleBudget: 2500,
    memoryWarningMB: 256,
  },
  EQUILIBRADO: {
    id: 'EQUILIBRADO',
    label: 'Equilibrado',
    description: 'Precisión media con procesamiento progresivo por lotes y texturas de 512 px.',
    maxImageDimension: 512,
    silhouetteStep: 2,
    extrudeDepthSteps: 2,
    voxelResolution: 30,
    photogrammetryMaxPoints: 420,
    triangleBudget: 8000,
    memoryWarningMB: 512,
  },
  DETALLADO: {
    id: 'DETALLADO',
    label: 'Detallado',
    description: 'Mayor densidad de malla y texturas de 1024 px. Consume más memoria RAM en equipos antiguos.',
    maxImageDimension: 1024,
    silhouetteStep: 1,
    extrudeDepthSteps: 3,
    voxelResolution: 42,
    photogrammetryMaxPoints: 900,
    triangleBudget: 24000,
    memoryWarningMB: 900,
  },
};

export type ReconstructionMode = 'single' | 'multiview' | 'photogrammetry' | 'assisted';

export type ViewRole =
  | 'unica'
  | 'frontal'
  | 'lateral'
  | 'trasera'
  | 'lateral_izq'
  | 'superior'
  | 'fotogrametria';

export type MeasurementUnit = 'mm' | 'cm' | 'm';

export type UVProjectionType = 'planar' | 'cubic' | 'cylindrical';

export type CameraPreset = 'perspective' | 'front' | 'side' | 'back' | 'top';

export type ViewportShading = 'solid' | 'wireframe' | 'textured' | 'vertices';

export type TransformTool = 'select' | 'translate' | 'rotate' | 'scale' | 'vertex';

export type PrimitiveType = 'box' | 'cylinder' | 'sphere' | 'cone' | 'torus' | 'plane';

export type TexturedGenerationStyle =
  | 'coh1_prop'
  | 'cod1_hard'
  | 'cod1_parts'
  | 'dao_organic'
  | 'lathe_360'
  | 'trellis_ovoxel'
  | 'tripo_volumetric';

export interface MaterialSettings {
  color: string;
  roughness: number;
  metalness: number;
  uvProjection: UVProjectionType;
  textureDataUrl?: string;
  textureName?: string;
  normalTextureDataUrl?: string;
  normalScale?: number;
  aoStrength?: number;
}

export interface ReconstructionRecipe {
  sourceMode: '1imagen' | '4caras';
  referenceIds: string[];
  style: TexturedGenerationStyle | '4caras';
  threshold: number;
  depthFactor: number;
  invertMask: boolean;
  autoSegment: boolean;
  autoParams: boolean;
  smoothIterations?: number;
  aoStrength?: number;
  normalStrength?: number;
  autoRigged?: boolean;
}

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];
export type TriFace = [number, number, number];

export type LodLevelKey = 'LOD0' | 'LOD1' | 'LOD2';
export type LodDisplayMode = 'AUTO' | LodLevelKey;

export interface MeshLodData {
  level: LodLevelKey;
  vertices: Vec3[];
  uvs: Vec2[];
  faces: TriFace[];
  restVertices?: Vec3[];
  skinWeights?: BoneWeight[][];
  triangleCount: number;
  vertexCount: number;
  reductionPct: number;
  distanceThreshold: number;
}

export interface AutoCalibrationInfo {
  threshold: number;
  depthFactor: number;
  invertMask: boolean;
  aspectRatio: number;
  fillRatio: number;
  profileSummary: string;
}

export interface BoneWeight {
  boneIndex: number;
  weight: number;
}

export interface SkeletonBone {
  index: number;
  parentIndex: number;
  name: string;
  bindPosition: Vec3;
  bindScale: Vec3;
  bindMatrix: number[]; // 16 floats column-major 4x4 in Studio Y-up space
}

export interface XAnimNotetrack {
  frame: number;
  name: string;
}

export interface XAnimBonePose {
  position: Vec3;
  scale: Vec3;
  matrix: number[]; // 16 floats column-major 4x4 in Studio Y-up space (unscaled coords)
}

export interface XAnimFrame {
  frameNumber: number;
  parts: Record<number, XAnimBonePose>;
}

export interface XAnimClip {
  id: string;
  name: string;
  version: number;
  frameRate: number;
  parts: string[];
  frames: XAnimFrame[];
  notetracks: XAnimNotetrack[];
}

export interface EditableMesh {
  id: string;
  name: string;
  vertices: Vec3[];
  uvs: Vec2[];
  faces: TriFace[];
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  visible: boolean;
  material: MaterialSettings;
  bones?: SkeletonBone[];
  skinWeights?: BoneWeight[][];
  restVertices?: Vec3[];
  importScale?: number;
  sourceFormat?: string;
  materialNames?: string[];
  lods?: Partial<Record<'LOD1' | 'LOD2', MeshLodData>>;
  autoCalibratedInfo?: AutoCalibrationInfo;
  creaseAngleDeg?: number;
  reconstructionRecipe?: ReconstructionRecipe;
}

export interface GeminiPartHint {
  name: string;
  approximateProportion: string;
  primitiveHint: string;
}

export interface GeminiImageAnalysis {
  objectName: string;
  symmetryAxis: string;
  recommendedMode: string;
  suggestedProportions: {
    widthRatio: number;
    heightRatio: number;
    depthRatio: number;
  };
  detectedParts: GeminiPartHint[];
  modelingSteps: string[];
  geometryNotes: string;
  analyzedAt: string;
  modelUsed: string;
}

export interface ReferenceImage {
  id: string;
  name: string;
  role: ViewRole;
  originalWidth: number;
  originalHeight: number;
  processedWidth: number;
  processedHeight: number;
  dataUrl: string;
  keypointsCount?: number;
  silhouettePointsCount?: number;
  geminiAnalysis?: GeminiImageAnalysis;
}

export interface PointCloudCameraPose {
  id: string;
  label: string;
  position: Vec3;
  lookAt: Vec3;
}

export interface PointCloudData {
  points: Vec3[];
  colors: Vec3[];
  matchesCount: number;
  cameras: PointCloudCameraPose[];
}

export interface TargetDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface StudioProject {
  id: string;
  name: string;
  updatedAt: string;
  profile: HardwareProfile;
  unit: MeasurementUnit;
  targetDimensions: TargetDimensions;
  activeMode: ReconstructionMode;
  meshes: EditableMesh[];
  references: ReferenceImage[];
  pointCloud?: PointCloudData;
  animations?: XAnimClip[];
  activeAnimId?: string | null;
  geminiSessionCount: number;
  geminiSessionLimit: number;
}
