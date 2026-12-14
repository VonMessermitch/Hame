import {useCallback, useEffect, useMemo, useState} from 'react';
import {LeftPanel} from './components/LeftPanel';
import {MotoG84ApiModal} from './components/MotoG84ApiModal';
import {PluginsEngineModal} from './components/PluginsEngineModal';
import {RightPanel} from './components/RightPanel';
import {TopBar} from './components/TopBar';
import {Viewport3D} from './components/Viewport3D';
import {
  autoRigHumanoidCoD1,
  exportToXModelExportV5,
  generateSampleCodXModelAndXAnim,
  generateSoldierIdleXAnim,
  parseXAnimExport,
} from './engine/codFormats';
import {
  generateTexturedModelFromImage,
  processUploadedReferenceImage,
  reconstructFourViewModel,
  reconstructLightweightPhotogrammetry,
  reconstructMultiviewVisualHull,
  reconstructSingleImageSilhouette,
  refineMeshProcedurally,
  type TexturedGenerationStyle,
} from './engine/imageReconstruction';
import {exportLodPackZip, generateMeshLods} from './engine/lodEngine';
import {
  loadProceduralBrain,
  recordExportReinforcement,
  resetProceduralBrain,
  type ProceduralBrainState,
} from './engine/proceduralBrain';
import {
  applyUVProjection,
  createId,
  createPrimitive,
  estimateMemoryMB,
  extrudeFacesOrTop,
  fillMeshHoles,
  laplacianSmooth,
  mirrorMesh,
  scaleMeshToDimensions,
  simplifyMeshDecimate,
  subdivideLoopMidpoint,
  weldVerticesByDistance,
} from './engine/meshEngine';
import {
  convertDataUrlToBMP,
  exportToGLB,
  exportToOBJ,
  exportToPLY,
  exportToSTL,
  parseGLBBuffer,
  parseImportedModel,
} from './engine/meshExporters';
import {generateSampleReferenceSet} from './engine/sampleGenerator';
import {loadTextureFileAsPngDataUrl} from './engine/textureDecoder';
import {
  HARDWARE_PROFILES,
  type CameraPreset,
  type EditableMesh,
  type HardwareProfile,
  type LodDisplayMode,
  type MeasurementUnit,
  type PrimitiveType,
  type ReconstructionMode,
  type ReconstructionRecipe,
  type ReferenceImage,
  type StudioProject,
  type TargetDimensions,
  type TransformTool,
  type Vec3,
  type ViewRole,
  type ViewportShading,
  type XAnimClip,
} from './types/studio';

const AUTOSAVE_KEY = 'micro3d_studio_autosave_v1';
const RECOVERY_KEY = 'micro3d_studio_recovery_v1';

function createDefaultProject(): StudioProject {
  const starter = createPrimitive('box', 'Bloque_Base');
  return {
    id: createId('proj'),
    name: 'Proyecto_01',
    updatedAt: new Date().toISOString(),
    profile: 'EQUILIBRADO',
    unit: 'cm',
    targetDimensions: {width: 18, height: 20, depth: 14},
    activeMode: 'single',
    meshes: [starter],
    references: [],
    animations: [],
    activeAnimId: null,
    geminiSessionCount: 0,
    geminiSessionLimit: 6,
  };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15000);
}

function inferRoleFromName(name: string, activeMode: ReconstructionMode): ViewRole {
  const lower = name.toLowerCase();
  if (lower.includes('front') || lower.includes('frente')) return 'frontal';
  if (lower.includes('izq') || lower.includes('left')) return 'lateral_izq';
  if (lower.includes('side') || lower.includes('lat') || lower.includes('perfil') || lower.includes('der') || lower.includes('right')) {
    return 'lateral';
  }
  if (lower.includes('top') || lower.includes('sup') || lower.includes('planta')) return 'superior';
  if (lower.includes('back') || lower.includes('tras')) return 'trasera';
  if (activeMode === 'photogrammetry') return 'fotogrametria';
  if (activeMode === 'multiview') return 'frontal';
  return 'unica';
}

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => {
    try {
      const saved = localStorage.getItem(AUTOSAVE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StudioProject;
        if (parsed && Array.isArray(parsed.meshes)) return parsed;
      }
    } catch {
      // Ignorar datos corruptos y usar proyecto inicial limpio
    }
    return createDefaultProject();
  });

  const [hasRecoverySnapshot, setHasRecoverySnapshot] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(RECOVERY_KEY));
    } catch {
      return false;
    }
  });

  const [selectedMeshId, setSelectedMeshId] = useState<string | null>(
    () => project.meshes[0]?.id ?? null,
  );
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);
  const [selectedRefId, setSelectedRefId] = useState<string | null>(
    () => project.references[0]?.id ?? null,
  );

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [cameraRequestNonce, setCameraRequestNonce] = useState(0);
  const [shading, setShading] = useState<ViewportShading>('textured');
  const [turntable, setTurntable] = useState(false);
  const [tool, setTool] = useState<TransformTool>('select');

  const [animPlaying, setAnimPlaying] = useState(false);
  const [animFrame, setAnimFrame] = useState(0);
  const [animLoop, setAnimLoop] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);

  const [mobilePane, setMobilePane] = useState<'left' | 'viewport' | 'right'>('left');

  const [showReferencePlanes, setShowReferencePlanes] = useState(true);
  const [referenceOpacity, setReferenceOpacity] = useState(0.55);
  const [showPointCloud, setShowPointCloud] = useState(true);

  // Parámetros Modo A (Imagen -> 3D con Textura / 4 Caras / Silueta)
  const [singleInputMode, setSingleInputMode] = useState<'1imagen' | '4caras'>('1imagen');
  const [singleStyle, setSingleStyle] = useState<TexturedGenerationStyle>('tripo_volumetric');
  const [singleThreshold, setSingleThreshold] = useState(42);
  const [singleDepth, setSingleDepth] = useState(0.55);
  const [singleBevel, setSingleBevel] = useState(true);
  const [singleInvert, setSingleInvert] = useState(false);
  const [singleApplyTexture, setSingleApplyTexture] = useState(true);
  const [singleAutoSegment, setSingleAutoSegment] = useState(true);
  const [singleAutoParams, setSingleAutoParams] = useState(true);
  const [autoGenerateOnImport, setAutoGenerateOnImport] = useState(true);
  const [lodDisplayMode, setLodDisplayMode] = useState<LodDisplayMode>('AUTO');

  // Parámetros Modo B
  const [multiThreshold, setMultiThreshold] = useState(45);
  const [multiSmooth, setMultiSmooth] = useState(2);

  // Progreso en segundo plano / mensajes
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [processingPct, setProcessingPct] = useState(0);
  const [notice, setNotice] = useState<{type: 'info' | 'error'; text: string} | null>(null);
  const [lastSavedText, setLastSavedText] = useState('Autoguardado activo');

  // Motor offline GPU/RAM/Hilos y Cerebro Procedural
  const [useGpuOffline, setUseGpuOffline] = useState(true);
  const [useWorkers, setUseWorkers] = useState(true);
  const [useProceduralLearning, setUseProceduralLearning] = useState(true);
  const [brainState, setBrainState] = useState<ProceduralBrainState>(() => loadProceduralBrain());
  const [lastQualityScore, setLastQualityScore] = useState<number | null>(null);

  // Modales
  const [motoModalOpen, setMotoModalOpen] = useState(false);
  const [pluginsModalOpen, setPluginsModalOpen] = useState(false);
  const [appSourceModal, setAppSourceModal] = useState<{
    open: boolean;
    loading: boolean;
    blobUrl: string | null;
    blob: Blob | null;
    sizeKb: number;
    error: string | null;
  }>({
    open: false,
    loading: false,
    blobUrl: null,
    blob: null,
    sizeKb: 0,
    error: null,
  });

  const showNotice = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setNotice({text, type});
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // Autoguardado automático ligero con respaldo de recuperación
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const previous = localStorage.getItem(AUTOSAVE_KEY);
        if (previous) {
          localStorage.setItem(RECOVERY_KEY, previous);
          setHasRecoverySnapshot(true);
        }
        const payload: StudioProject = {
          ...project,
          updatedAt: new Date().toISOString(),
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
        const timeStr = new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastSavedText(`Autoguardado ${timeStr}`);
      } catch {
        setLastSavedText('Memoria local llena (usa Guardar archivo)');
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [project]);

  const selectedMesh = useMemo(
    () => project.meshes.find((m) => m.id === selectedMeshId) ?? null,
    [project.meshes, selectedMeshId],
  );

  const selectedRef = useMemo(
    () => project.references.find((r) => r.id === selectedRefId) ?? project.references[0] ?? null,
    [project.references, selectedRefId],
  );

  const estimatedRamMB = useMemo(
    () => estimateMemoryMB(project.meshes, project.references),
    [project.meshes, project.references],
  );

  const totalTriangles = useMemo(
    () => project.meshes.reduce((acc, m) => acc + (m.visible ? m.faces.length : 0), 0),
    [project.meshes],
  );

  const totalVertices = useMemo(
    () => project.meshes.reduce((acc, m) => acc + (m.visible ? m.vertices.length : 0), 0),
    [project.meshes],
  );

  const hasTextures = useMemo(
    () => project.meshes.some((m) => Boolean(m.material.textureDataUrl)),
    [project.meshes],
  );

  const animations = project.animations ?? [];

  const activeAnim = useMemo(
    () => animations.find((a) => a.id === project.activeAnimId) ?? null,
    [animations, project.activeAnimId],
  );

  const updateMeshById = useCallback(
    (meshId: string, updater: (m: EditableMesh) => EditableMesh) => {
      setProject((prev) => ({
        ...prev,
        meshes: prev.meshes.map((m) => (m.id === meshId ? updater(m) : m)),
      }));
    },
    [],
  );

  const handleNewProject = () => {
    const fresh = createDefaultProject();
    setProject(fresh);
    setSelectedMeshId(fresh.meshes[0].id);
    setSelectedVertexIndex(null);
    setSelectedRefId(null);
    setTurntable(false);
    setAnimPlaying(false);
    setAnimFrame(0);
    showNotice('Nuevo proyecto creado.');
  };

  const handleSaveProjectFile = () => {
    const json = JSON.stringify(project, null, 2);
    const safeName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'proyecto';
    triggerDownload(new Blob([json], {type: 'application/json'}), `${safeName}.m3d`);
    showNotice(`Proyecto guardado como ${safeName}.m3d`);
  };

  const handleOpenProjectFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (!parsed || !Array.isArray(parsed.meshes)) {
        throw new Error('Archivo .m3d inválido.');
      }
      setProject(parsed);
      setSelectedMeshId(parsed.meshes[0]?.id ?? null);
      setSelectedRefId(parsed.references[0]?.id ?? null);
      setSelectedVertexIndex(null);
      showNotice(`Proyecto "${parsed.name}" abierto correctamente.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'No se pudo abrir el proyecto.', 'error');
    }
  };

  const handleImportImages = async (files: FileList) => {
    try {
      setProcessingLabel('Redimensionando imágenes según perfil...');
      setProcessingPct(15);
      const list = Array.from(files);
      const imported: ReferenceImage[] = [];

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const role = inferRoleFromName(file.name, project.activeMode);
        const ref = await processUploadedReferenceImage(file, role, project.profile);
        imported.push(ref);
        setProcessingPct(20 + Math.round(((i + 1) / list.length) * 80));
      }

      setProject((prev) => ({
        ...prev,
        references: [...prev.references, ...imported],
      }));
      if (imported[0]) {
        setSelectedRefId(imported[0].id);
        if (project.activeMode === 'single' && singleInputMode === '1imagen' && autoGenerateOnImport) {
          await handleRunTexturedGeneration(undefined, undefined, imported[0]);
          return;
        }
      }
      showNotice(`${imported.length} imagen(es) lista(s). Pulsa "Generar Modelo con Textura".`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al importar imágenes.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleImportFaceImage = async (file: File, role: ViewRole) => {
    try {
      setProcessingLabel(`Procesando cara "${role}"...`);
      setProcessingPct(35);
      const ref = await processUploadedReferenceImage(file, role, project.profile);
      setProject((prev) => ({
        ...prev,
        references: [...prev.references.filter((r) => r.role !== role), ref],
      }));
      setSelectedRefId(ref.id);
      setSingleInputMode('4caras');
      showNotice(`Cara "${role}" cargada (${ref.processedWidth}×${ref.processedHeight} px).`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al cargar cara.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleImportXAnimFiles = async (files: FileList | File[]) => {
    try {
      const list = Array.from(files);
      const parsedClips: XAnimClip[] = [];
      for (const file of list) {
        const buffer = await file.arrayBuffer();
        const clip = parseXAnimExport(file.name, buffer);
        parsedClips.push(clip);
      }

      if (parsedClips.length > 0) {
        const last = parsedClips[parsedClips.length - 1];
        setProject((prev) => ({
          ...prev,
          animations: [...(prev.animations ?? []), ...parsedClips],
          activeAnimId: last.id,
        }));
        setAnimFrame(0);
        setAnimPlaying(true);
        setShowSkeleton(true);
        setMobilePane('viewport');

        const boneCount = selectedMesh?.bones?.length ?? 0;
        const matched = boneCount
          ? last.parts.filter((p) =>
              selectedMesh!.bones!.some((b) => b.name.toLowerCase() === p.toLowerCase()),
            ).length
          : 0;
        showNotice(
          boneCount > 0
            ? `XAnim v3 "${last.name}" agregada (${last.frames.length} frames, ${matched}/${boneCount} huesos vinculados).`
            : `XAnim v3 "${last.name}" cargada (${last.frames.length} frames @ ${last.frameRate} fps).`,
        );
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al leer XAnim v3.', 'error');
    }
  };

  const handleImportTextureFile = async (file: File) => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target) {
      showNotice('Primero importa un modelo XModel o crea una malla.', 'error');
      return;
    }
    try {
      const maxTex = project.profile === 'ULTRALIGERO' ? 512 : 1024;
      const {dataUrl, width, height, formatLabel} = await loadTextureFileAsPngDataUrl(
        file,
        maxTex,
      );
      updateMeshById(target.id, (m) => ({
        ...m,
        material: {
          ...m.material,
          textureDataUrl: dataUrl,
          textureName: file.name,
        },
      }));
      setShading('textured');
      showNotice(
        `Textura "${file.name}" (${formatLabel} ${width}×${height}) aplicada a "${target.name}".`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'No se pudo cargar la textura.', 'error');
    }
  };

  const handleImportMesh = async (file: File) => {
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.dds') || lower.endsWith('.tga')) {
        await handleImportTextureFile(file);
        return;
      }

      const buffer = await file.arrayBuffer();
      const head = new TextDecoder().decode(buffer.slice(0, Math.min(300, buffer.byteLength)));

      // Si el usuario selecciona un .xanim_export / .xanim desde "Importar 3D", enrutarlo automáticamente
      if (
        lower.endsWith('.xanim_export') ||
        lower.endsWith('.xanim') ||
        /(?:^|\s)(?:ANIMATION|XANIM_EXPORT)\s+(?:\/\/[^\n]*\s+)*VERSION\s+/i.test(head)
      ) {
        await handleImportXAnimFiles([file]);
        return;
      }

      let imported = parseImportedModel(file.name, buffer);
      if (imported.vertices.length === 0 || imported.faces.length === 0) {
        throw new Error('El archivo 3D no contiene vértices o caras válidas.');
      }
      imported = generateMeshLods(imported);
      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), imported],
      }));
      setSelectedMeshId(imported.id);
      setSelectedVertexIndex(null);
      setMobilePane('viewport');
      const boneNote =
        imported.bones && imported.bones.length > 0 ? ` · ${imported.bones.length} huesos` : '';
      showNotice(
        `Modelo ${imported.name} importado (${imported.faces.length} triángulos${boneNote} · LOD0/1/2).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al importar malla 3D.', 'error');
    }
  };

  const handleDropModelOrAnimFiles = async (files: FileList) => {
    const list = Array.from(files);
    const animFiles: File[] = [];
    const texFiles: File[] = [];
    for (const file of list) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xanim_export') || lower.endsWith('.xanim')) {
        animFiles.push(file);
      } else if (
        lower.endsWith('.dds') ||
        lower.endsWith('.tga') ||
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.bmp')
      ) {
        texFiles.push(file);
      } else {
        await handleImportMesh(file);
      }
    }
    if (animFiles.length > 0) {
      await handleImportXAnimFiles(animFiles);
    }
    for (const texFile of texFiles) {
      await handleImportTextureFile(texFile);
    }
  };

  const handleLoadSampleCodRig = () => {
    try {
      const {modelText, animText} = generateSampleCodXModelAndXAnim();
      const enc = new TextEncoder();
      const model = parseImportedModel('caja_municion_cod1.xmodel_export', enc.encode(modelText).buffer);
      const anim = parseXAnimExport('abrir_tapa_cod1.xanim_export', enc.encode(animText).buffer);

      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), model],
        animations: [...(prev.animations ?? []), anim],
        activeAnimId: anim.id,
      }));
      setSelectedMeshId(model.id);
      setSelectedVertexIndex(null);
      setShading('solid');
      setShowSkeleton(true);
      setAnimFrame(0);
      setAnimPlaying(true);
      setMobilePane('viewport');
      showNotice('Muestra CoD1 cargada: XMODEL_EXPORT v5 (4 huesos) + XANIM_EXPORT v3 (30 frames).');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error generando muestra CoD1.', 'error');
    }
  };

  const closeAppSourceModal = () => {
    setAppSourceModal((prev) => {
      if (prev.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return {open: false, loading: false, blobUrl: null, blob: null, sizeKb: 0, error: null};
    });
  };

  const handleDownloadAppSourceZip = async () => {
    setAppSourceModal((prev) => {
      if (prev.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return {open: true, loading: true, blobUrl: null, blob: null, sizeKb: 0, error: null};
    });
    try {
      const res = await fetch('/api/app-source-zip');
      if (!res.ok) {
        throw new Error(`No se pudo generar el ZIP del código fuente (${res.status}).`);
      }
      const rawBlob = await res.blob();
      const zipBlob = new Blob([rawBlob], {type: 'application/zip'});
      const blobUrl = URL.createObjectURL(zipBlob);
      setAppSourceModal({
        open: true,
        loading: false,
        blobUrl,
        blob: zipBlob,
        sizeKb: Math.max(1, Math.round(zipBlob.size / 1024)),
        error: null,
      });
      triggerDownload(zipBlob, 'micro3d_studio_app_source.zip');
      showNotice('ZIP del código fuente listo para guardar.');
    } catch (err) {
      setAppSourceModal({
        open: true,
        loading: false,
        blobUrl: null,
        blob: null,
        sizeKb: 0,
        error: err instanceof Error ? err.message : 'Error al empaquetar la aplicación.',
      });
    }
  };

  const handleExportModel = async (
    format: 'glb' | 'lod_pack_zip' | 'obj' | 'ply' | 'stl' | 'xmodel_v5' | 'bmp' | 'png',
  ) => {
    const safeName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'micro3d_modelo';
    try {
      if (format === 'lod_pack_zip') {
        setProcessingLabel('Generando paquete ZIP LOD0 / LOD1 / LOD2 (OpenGL 1.1)...');
        setProcessingPct(55);
        const zipBytes = await exportLodPackZip(project.meshes, project.name, animations);
        triggerDownload(
          new Blob([zipBytes.buffer as ArrayBuffer], {type: 'application/zip'}),
          `${safeName}_LOD0_1_2.zip`,
        );
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Paquete ${safeName}_LOD0_1_2.zip exportado (.glb + .xmodel_export v5 por LOD).`);
      } else if (format === 'glb') {
        const bytes = exportToGLB(project.meshes, project.name, animations);
        triggerDownload(
          new Blob([bytes.buffer as ArrayBuffer], {type: 'model/gltf-binary'}),
          `${safeName}.glb`,
        );
        const totalBones = project.meshes.reduce((acc, m) => acc + (m.bones?.length ?? 0), 0);
        const parts: string[] = [`${project.meshes.filter((m) => m.visible).length} malla(s)`];
        if (totalBones > 0) parts.push(`${totalBones} huesos`);
        if (animations.length > 0 && totalBones > 0) parts.push(`${animations.length} XAnim`);
        if (hasTextures) parts.push('textura PNG incrustada');
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Exportado ${safeName}.glb completo (${parts.join(' · ')}).`);
      } else if (format === 'obj') {
        const {objText, mtlText} = exportToOBJ(project.meshes, project.name);
        triggerDownload(new Blob([objText], {type: 'text/plain'}), `${safeName}.obj`);
        triggerDownload(new Blob([mtlText], {type: 'text/plain'}), `${safeName}.mtl`);
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Exportado ${safeName}.obj + ${safeName}.mtl.`);
      } else if (format === 'ply') {
        const plyText = exportToPLY(project.meshes);
        triggerDownload(new Blob([plyText], {type: 'text/plain'}), `${safeName}.ply`);
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Exportado ${safeName}.ply.`);
      } else if (format === 'stl') {
        const stlBytes = exportToSTL(project.meshes);
        triggerDownload(
          new Blob([stlBytes.buffer as ArrayBuffer], {type: 'application/octet-stream'}),
          `${safeName}.stl`,
        );
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Exportado ${safeName}.stl binario.`);
      } else if (format === 'xmodel_v5') {
        const xmodelText = exportToXModelExportV5(project.meshes, project.name);
        triggerDownload(new Blob([xmodelText], {type: 'text/plain'}), `${safeName}.xmodel_export`);
        if (useProceduralLearning) setBrainState(recordExportReinforcement());
        showNotice(`Exportado ${safeName}.xmodel_export (CoD1 VERSION 5).`);
      } else if (format === 'bmp' || format === 'png') {
        const texMesh =
          (selectedMesh?.material.textureDataUrl ? selectedMesh : null) ??
          project.meshes.find((m) => Boolean(m.material.textureDataUrl));
        if (!texMesh?.material.textureDataUrl) {
          throw new Error('No hay texturas aplicadas en las mallas activas.');
        }
        if (format === 'bmp') {
          const bmp = await convertDataUrlToBMP(texMesh.material.textureDataUrl);
          triggerDownload(
            new Blob([bmp.buffer as ArrayBuffer], {type: 'image/bmp'}),
            `${safeName}_textura.bmp`,
          );
          showNotice(`Textura exportada en formato BMP de 24 bits.`);
        } else {
          const res = await fetch(texMesh.material.textureDataUrl);
          const blob = await res.blob();
          triggerDownload(blob, `${safeName}_textura.png`);
          showNotice(`Textura exportada en formato PNG.`);
        }
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al exportar.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRegenerateLods = () => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target) {
      showNotice('No hay malla activa para recalcular LOD0/LOD1/LOD2.', 'error');
      return;
    }
    const updated = generateMeshLods(target);
    updateMeshById(target.id, () => updated);
    showNotice(
      `LODs recalculados: LOD0 ${updated.faces.length}t · LOD1 ${updated.lods?.LOD1?.triangleCount ?? '-'}t · LOD2 ${updated.lods?.LOD2?.triangleCount ?? '-'}t.`,
    );
  };

  const handleLoadSamplePreset = async (
    preset: 'taza' | 'herramienta' | 'jarron' | 'casco_coh' | 'soldado_cod1' | 'casco_4caras',
  ) => {
    try {
      setProcessingLabel('Cargando imagen de referencia...');
      setProcessingPct(45);
      const samples = await generateSampleReferenceSet(preset, project.profile);

      if (preset === 'casco_4caras') {
        const roles = new Set(samples.map((s) => s.role));
        const nextRefs = [...project.references.filter((r) => !roles.has(r.role)), ...samples];
        setProject((prev) => ({
          ...prev,
          activeMode: 'single',
          references: nextRefs,
        }));
        setSingleInputMode('4caras');
        if (samples[0]) setSelectedRefId(samples[0].id);
        if (autoGenerateOnImport) {
          await handleRunFourViewGeneration(undefined, undefined, nextRefs);
          return;
        }
        showNotice('4 caras de muestra cargadas. Pulsa "Generar Modelo 4 Caras".');
        return;
      }

      setProject((prev) => ({
        ...prev,
        activeMode:
          preset === 'herramienta' || preset === 'casco_coh' || preset === 'soldado_cod1'
            ? 'single'
            : preset === 'taza'
              ? 'multiview'
              : 'photogrammetry',
        references: [...prev.references, ...samples],
      }));
      if (samples[0]) {
        setSelectedRefId(samples[0].id);
        if (preset === 'soldado_cod1' || preset === 'casco_coh' || preset === 'herramienta') {
          setSingleInputMode('1imagen');
        }
        if (
          (preset === 'soldado_cod1' || preset === 'casco_coh' || preset === 'herramienta') &&
          autoGenerateOnImport
        ) {
          await handleRunTexturedGeneration(undefined, undefined, samples[0]);
          return;
        }
      }
      showNotice(`Muestra cargada. Pulsa "Generar Modelo con Textura".`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error cargando muestra.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  // Generación 1-clic estilo Tripo/Meshy con GPU WebGL2 + Hilos Worker + Auto-Mejora Procedural
  const handleRunTexturedGeneration = async (
    externalDepthDataUrl?: string,
    sourceLabel?: string,
    refOverride?: ReferenceImage,
  ) => {
    const targetRef = refOverride ?? selectedRef;
    if (!targetRef) {
      showNotice('Primero pon una imagen de referencia.', 'error');
      return;
    }
    try {
      setProcessingLabel(
        externalDepthDataUrl
          ? `Fusionando mapa de profundidad (${sourceLabel || 'IA'})...`
          : 'Iniciando generación 3D automática con textura...',
      );
      setProcessingPct(10);
      let engineInfo = '';
      const mesh = await generateTexturedModelFromImage({
        reference: targetRef,
        profile: project.profile,
        style: singleStyle,
        threshold: singleThreshold,
        depthFactor: singleDepth,
        invertMask: singleInvert,
        targetDimensions: project.targetDimensions,
        autoSegment: singleAutoSegment,
        autoParams: singleAutoParams,
        preserveAspect: true,
        useGpu: useGpuOffline,
        useWorkers,
        useProceduralLearning,
        externalDepthDataUrl,
        onProgress: (pct, label) => {
          setProcessingPct(pct);
          setProcessingLabel(label);
        },
        onStats: (stats) => {
          setLastQualityScore(stats.qualityScore);
          setBrainState(loadProceduralBrain());
          engineInfo = `${stats.usedGpu ? 'GPU' : 'CPU'} · ${stats.workerThreads}h · Nivel #${stats.proceduralLevel} (${stats.qualityScore}/100)`;
        },
      });

      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
      }));
      setSelectedMeshId(mesh.id);
      setSelectedVertexIndex(null);
      setShading('textured');
      setShowReferencePlanes(false);
      setTurntable(true);
      setMobilePane('viewport');
      showNotice(
        `Modelo generado (${mesh.faces.length} tri · LOD0/1/2 · ${engineInfo || 'listo'}).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al generar modelo.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRunFourViewGeneration = async (
    externalDepthByRole?: Partial<Record<ViewRole, string>>,
    sourceLabel?: string,
    refsOverride?: ReferenceImage[],
  ) => {
    const activeRefs = refsOverride ?? project.references;
    const faceCount = activeRefs.filter((r) =>
      r.role === 'frontal' ||
      r.role === 'lateral' ||
      r.role === 'trasera' ||
      r.role === 'lateral_izq' ||
      r.role === 'unica',
    ).length;
    if (faceCount === 0) {
      showNotice('Sube al menos la foto Frontal (y opcionalmente Lateral, Trasera e Izquierda).', 'error');
      return;
    }
    try {
      setProcessingLabel(
        externalDepthByRole
          ? `Fusionando 4 caras + profundidad (${sourceLabel || 'IA'})...`
          : 'Reconstruyendo volumen 3D suave Surface Nets desde 4 caras...',
      );
      setProcessingPct(12);
      const mesh = await reconstructFourViewModel({
        references: activeRefs,
        profile: project.profile,
        threshold: singleThreshold,
        autoParams: singleAutoParams,
        smoothIterations: multiSmooth,
        targetDimensions: project.targetDimensions,
        useWorkers,
        externalDepthByRole,
        onProgress: (pct, label) => {
          setProcessingPct(pct);
          setProcessingLabel(label);
        },
      });

      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
      }));
      setSelectedMeshId(mesh.id);
      setSelectedVertexIndex(null);
      setShading('textured');
      setShowReferencePlanes(false);
      setTurntable(true);
      setMobilePane('viewport');
      if (useProceduralLearning) setBrainState(recordExportReinforcement());
      showNotice(
        `Modelo 4 Caras generado (${mesh.faces.length} tri · Atlas 360° · LOD1 ${mesh.lods?.LOD1?.triangleCount ?? '-'}t · LOD2 ${mesh.lods?.LOD2?.triangleCount ?? '-'}t).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error generando modelo de 4 caras.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleAutoRigActiveMesh = () => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target) {
      showNotice('No hay malla activa para hacer Auto-Rig Bip01.', 'error');
      return;
    }
    const rigged = generateMeshLods(autoRigHumanoidCoD1(target));
    const idleClip = generateSoldierIdleXAnim(rigged);
    setProject((prev) => ({
      ...prev,
      meshes: prev.meshes.map((m) => (m.id === target.id ? rigged : m)),
      animations: [...(prev.animations ?? []), idleClip],
      activeAnimId: idleClip.id,
    }));
    setSelectedMeshId(rigged.id);
    setShowSkeleton(true);
    setShading('textured');
    setTurntable(false);
    setAnimFrame(0);
    setAnimPlaying(true);
    setMobilePane('viewport');
    showNotice(
      `Auto-Rig CoD1 aplicado a "${rigged.name}": 14 huesos Bip01 + animación "${idleClip.name}" (48 fr) + LOD0/1/2.`,
    );
  };

  const handleRunFullCod1Pipeline = async () => {
    try {
      let targetRef = selectedRef;
      if (!targetRef) {
        setProcessingLabel('Cargando referencia Soldado CoD1 A-Pose...');
        setProcessingPct(8);
        const samples = await generateSampleReferenceSet('soldado_cod1', project.profile);
        targetRef = samples[0];
        if (!targetRef) throw new Error('No se pudo cargar la referencia base.');
        setProject((prev) => ({
          ...prev,
          activeMode: 'single',
          references: [...prev.references, targetRef!],
        }));
        setSelectedRefId(targetRef.id);
      }

      setProcessingLabel('Paso 1/3: Segmentando estudio y generando malla volumétrica...');
      setProcessingPct(15);
      const baseMesh = await generateTexturedModelFromImage({
        reference: targetRef,
        profile: project.profile,
        style: singleStyle,
        threshold: singleThreshold,
        depthFactor: Math.max(0.65, singleDepth),
        invertMask: singleInvert,
        targetDimensions: project.targetDimensions,
        autoSegment: true,
        autoParams: singleAutoParams,
        preserveAspect: true,
        useGpu: useGpuOffline,
        useWorkers,
        useProceduralLearning,
        onProgress: (pct, label) => {
          setProcessingPct(Math.round(pct * 0.7));
          setProcessingLabel(`Paso 1/3: ${label}`);
        },
      });

      setProcessingLabel('Paso 2/3: Refinando topología Taubin + aristas procedurales...');
      setProcessingPct(78);
      const {
        mesh: refinedMesh,
        qualityScore,
        brain,
      } = await refineMeshProcedurally(baseMesh, project.profile, useWorkers);

      setProcessingLabel('Paso 3/3: Aplicando esqueleto CoD1 Bip01 (14 huesos) + LOD0/1/2...');
      setProcessingPct(92);
      const riggedMesh = generateMeshLods(autoRigHumanoidCoD1(refinedMesh));
      const idleClip = generateSoldierIdleXAnim(riggedMesh);

      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), riggedMesh],
        animations: [...(prev.animations ?? []), idleClip],
        activeAnimId: idleClip.id,
      }));
      setSelectedMeshId(riggedMesh.id);
      setSelectedVertexIndex(null);
      setLastQualityScore(qualityScore);
      setBrainState(brain);
      setShading('textured');
      setShowReferencePlanes(false);
      setShowSkeleton(true);
      setTurntable(false);
      setAnimFrame(0);
      setAnimPlaying(true);
      setMobilePane('viewport');
      showNotice(
        `Pipeline CoD1 completado: ${riggedMesh.faces.length} tri · LOD0/1/2 · 14 huesos Bip01 · Calidad ${qualityScore}/100.`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error en Pipeline CoD1.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRefineCurrentMesh = async () => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target) {
      showNotice('No hay malla activa para refinar.', 'error');
      return;
    }
    try {
      setProcessingLabel('Refinando malla con Taubin + aristas procedurales...');
      setProcessingPct(60);
      const {mesh, qualityScore, brain} = await refineMeshProcedurally(
        target,
        project.profile,
        useWorkers,
      );
      updateMeshById(target.id, () => mesh);
      setLastQualityScore(qualityScore);
      setBrainState(brain);
      showNotice(
        `Refinamiento procedural aplicado (${qualityScore}/100 · Motor Nivel #${brain.generation}).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error al refinar malla.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleApplyRemoteTexture = (
    dataUrl: string,
    fileName: string,
    attribution: string,
  ) => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target) {
      showNotice('Primero crea o importa una malla 3D.', 'error');
      return;
    }
    updateMeshById(target.id, (m) => ({
      ...m,
      material: {
        ...m.material,
        textureDataUrl: dataUrl,
        textureName: fileName,
      },
    }));
    setShading('textured');
    showNotice(`Textura "${fileName}" aplicada a "${target.name}" (${attribution}).`);
  };

  const handleRunModeA = async () => {
    if (!selectedRef) {
      showNotice('Selecciona o importa una imagen primero.', 'error');
      return;
    }
    try {
      setProcessingLabel('Extruyendo silueta 2D a volumen 3D...');
      setProcessingPct(45);
      const {mesh, contourPoints} = await reconstructSingleImageSilhouette({
        reference: selectedRef,
        profile: project.profile,
        threshold: singleThreshold,
        depth: singleDepth,
        bevel: singleBevel,
        invertMask: singleInvert,
        applyPhotoTexture: singleApplyTexture,
        targetDimensions: project.targetDimensions,
      });

      setProject((prev) => ({
        ...prev,
        references: prev.references.map((r) =>
          r.id === selectedRef.id ? {...r, silhouettePointsCount: contourPoints} : r,
        ),
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
      }));
      setSelectedMeshId(mesh.id);
      setSelectedVertexIndex(null);
      if (singleApplyTexture) setShading('textured');
      setMobilePane('viewport');
      showNotice(
        `Silueta generada (${contourPoints} puntos · ${mesh.faces.length} triángulos).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error en reconstrucción.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRunModeB = async () => {
    try {
      setProcessingLabel('Preparando vistas ortogonales...');
      setProcessingPct(10);
      const mesh = await reconstructMultiviewVisualHull({
        references: project.references,
        profile: project.profile,
        threshold: multiThreshold,
        smoothIterations: multiSmooth,
        targetDimensions: project.targetDimensions,
        onProgress: (pct, label) => {
          setProcessingPct(pct);
          setProcessingLabel(label);
        },
      });
      setProject((prev) => ({
        ...prev,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
      }));
      setSelectedMeshId(mesh.id);
      setSelectedVertexIndex(null);
      setMobilePane('viewport');
      showNotice(`Volumen multivista creado (${mesh.faces.length} triángulos).`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error en modo multivista.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRunModeC = async () => {
    try {
      setProcessingLabel('Iniciando fotogrametría ligera CPU...');
      setProcessingPct(8);
      const photoSet = project.references.filter((r) => r.role === 'fotogrametria');
      const inputRefs = photoSet.length >= 2 ? photoSet : project.references;

      const {mesh, pointCloud, updatedReferences} = await reconstructLightweightPhotogrammetry({
        references: inputRefs,
        profile: project.profile,
        targetDimensions: project.targetDimensions,
        onProgress: (pct, label) => {
          setProcessingPct(pct);
          setProcessingLabel(label);
        },
      });

      setProject((prev) => ({
        ...prev,
        references: prev.references.map(
          (r) => updatedReferences.find((u) => u.id === r.id) ?? r,
        ),
        pointCloud,
        meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
      }));
      setSelectedMeshId(mesh.id);
      setSelectedVertexIndex(null);
      setShowPointCloud(true);
      setShading('textured');
      setMobilePane('viewport');
      showNotice(
        `Fotogrametría completada: ${pointCloud.points.length} puntos 3D y ${mesh.faces.length} triángulos.`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error en fotogrametría.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleAddPrimitive = (type: PrimitiveType) => {
    const prim = createPrimitive(type);
    setProject((prev) => ({
      ...prev,
      meshes: [...prev.meshes, prim],
    }));
    setSelectedMeshId(prim.id);
    setSelectedVertexIndex(null);
  };

  const handleMeshOperation = (
    op:
      | 'extrude'
      | 'smooth'
      | 'decimate'
      | 'weld'
      | 'fillHoles'
      | 'subdivide'
      | 'mirrorX'
      | 'mirrorZ',
  ) => {
    if (!selectedMeshId) return;
    const target = project.meshes.find((m) => m.id === selectedMeshId);
    if (!target) return;

    let next: EditableMesh;
    let label = '';
    if (op === 'extrude') {
      next = extrudeFacesOrTop(target, 0.25);
      label = 'Extrusión superior';
    } else if (op === 'smooth') {
      next = laplacianSmooth(target, 1, 0.35);
      label = 'Suavizado laplaciano';
    } else if (op === 'decimate') {
      next = simplifyMeshDecimate(target, 0.55);
      label = 'Simplificación';
    } else if (op === 'weld') {
      next = weldVerticesByDistance(target, 0.008, true);
      label = 'Soldado BMesh';
    } else if (op === 'fillHoles') {
      next = fillMeshHoles(target, 64);
      label = 'Cierre de huecos BMesh';
    } else if (op === 'subdivide') {
      next = subdivideLoopMidpoint(target, 0.3);
      label = 'Subdivisión 1→4';
    } else if (op === 'mirrorX') {
      next = mirrorMesh(target, 'X');
      label = 'Simetría X';
    } else {
      next = mirrorMesh(target, 'Z');
      label = 'Simetría Z';
    }

    const withLods = generateMeshLods(next);
    updateMeshById(selectedMeshId, () => withLods);
    setSelectedVertexIndex(null);
    showNotice(
      `${label}: ${target.vertices.length}→${withLods.vertices.length} vért · ${target.faces.length}→${withLods.faces.length} tri.`,
    );
  };

  const handleUpdateCreaseAngle = (angleDeg: number) => {
    if (!selectedMeshId) return;
    const clamped = Math.max(0, Math.min(180, Math.round(angleDeg)));
    updateMeshById(selectedMeshId, (m) => ({
      ...m,
      creaseAngleDeg: clamped,
    }));
  };

  const handleRebuildFromRecipe = async (patch: Partial<ReconstructionRecipe>) => {
    const target = selectedMesh ?? project.meshes[0];
    if (!target?.reconstructionRecipe) {
      showNotice('Esta malla no tiene una pila de reconstrucción vinculada.', 'error');
      return;
    }

    const recipe: ReconstructionRecipe = {
      ...target.reconstructionRecipe,
      ...patch,
    };

    try {
      setProcessingLabel('Reconstruyendo malla desde pila no destructiva...');
      setProcessingPct(15);

      let rebuilt: EditableMesh;
      if (recipe.sourceMode === '4caras' || recipe.style === '4caras') {
        const refsByIds = project.references.filter((r) => recipe.referenceIds.includes(r.id));
        const activeRefs = refsByIds.length > 0 ? refsByIds : project.references;
        if (activeRefs.length === 0) {
          throw new Error('No quedan referencias de 4 caras disponibles en el proyecto.');
        }
        rebuilt = await reconstructFourViewModel({
          references: activeRefs,
          profile: project.profile,
          threshold: recipe.threshold,
          autoParams: recipe.autoParams,
          smoothIterations: recipe.smoothIterations ?? multiSmooth,
          aoStrength: recipe.aoStrength,
          normalStrength: recipe.normalStrength,
          targetDimensions: project.targetDimensions,
          useWorkers,
          onProgress: (pct, label) => {
            setProcessingPct(pct);
            setProcessingLabel(label);
          },
        });
      } else {
        const ref =
          project.references.find((r) => recipe.referenceIds.includes(r.id)) ?? selectedRef;
        if (!ref) {
          throw new Error('La imagen de referencia original ya no está cargada.');
        }
        rebuilt = await generateTexturedModelFromImage({
          reference: ref,
          profile: project.profile,
          style: recipe.style as TexturedGenerationStyle,
          threshold: recipe.threshold,
          depthFactor: recipe.depthFactor,
          invertMask: recipe.invertMask,
          targetDimensions: project.targetDimensions,
          autoSegment: recipe.autoSegment,
          autoParams: recipe.autoParams,
          aoStrength: recipe.aoStrength,
          normalStrength: recipe.normalStrength,
          preserveAspect: true,
          useGpu: useGpuOffline,
          useWorkers,
          useProceduralLearning,
          onProgress: (pct, label) => {
            setProcessingPct(pct);
            setProcessingLabel(label);
          },
        });
      }

      let finalMesh: EditableMesh = {
        ...rebuilt,
        id: target.id,
        name: target.name,
        position: target.position,
        rotation: target.rotation,
        scale: target.scale,
        creaseAngleDeg: target.creaseAngleDeg ?? rebuilt.creaseAngleDeg,
        reconstructionRecipe: recipe,
      };

      if (recipe.autoRigged) {
        finalMesh = autoRigHumanoidCoD1(finalMesh);
      }
      finalMesh = generateMeshLods(finalMesh);

      updateMeshById(target.id, () => finalMesh);
      setSelectedVertexIndex(null);
      showNotice(
        `Malla reconstruida (${finalMesh.faces.length} tri · ${recipe.autoRigged ? 'Rig Bip01 conservado · ' : ''}LOD0/1/2).`,
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Error reconstruyendo pila.', 'error');
    } finally {
      setProcessingLabel(null);
      setProcessingPct(0);
    }
  };

  const handleRestoreRecovery = () => {
    try {
      const raw = localStorage.getItem(RECOVERY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StudioProject;
      if (parsed && Array.isArray(parsed.meshes)) {
        setProject(parsed);
        setSelectedMeshId(parsed.meshes[0]?.id ?? null);
        setSelectedRefId(parsed.references[0]?.id ?? null);
        showNotice('Instantánea de recuperación restaurada.');
      }
    } catch {
      showNotice('No se pudo leer la instantánea de recuperación.', 'error');
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121417] text-[#E6E9EF] overflow-hidden">
      <TopBar
        projectName={project.name}
        profile={project.profile}
        lastSavedText={lastSavedText}
        hasTextures={hasTextures}
        onProjectNameChange={(name) => setProject((prev) => ({...prev, name}))}
        onNewProject={handleNewProject}
        onOpenProjectFile={handleOpenProjectFile}
        onSaveProjectFile={handleSaveProjectFile}
        onImportImages={handleImportImages}
        onImportMesh={handleImportMesh}
        onExportModel={handleExportModel}
        onChangeProfile={(profile: HardwareProfile) => {
          setProject((prev) => ({...prev, profile}));
          showNotice(`Perfil cambiado a ${HARDWARE_PROFILES[profile].label}.`);
        }}
        onOpenPluginsModal={() => setPluginsModalOpen(true)}
        onOpenMotoModal={() => setMotoModalOpen(true)}
        onDownloadAppZip={() => void handleDownloadAppSourceZip()}
      />

      <main className="flex-1 flex min-h-0 relative">
        {/* Panel Izquierdo (siempre visible en desktop; pestaña 'left' en móvil Moto G84) */}
        <div className={`${mobilePane === 'left' ? 'flex' : 'hidden'} lg:flex w-full lg:w-auto min-h-0`}>
          <LeftPanel
            activeMode={project.activeMode}
            references={project.references}
            meshes={project.meshes}
            selectedMeshId={selectedMeshId}
            selectedVertexIndex={selectedVertexIndex}
            tool={tool}
            showReferencePlanes={showReferencePlanes}
            showPointCloud={showPointCloud}
            referenceOpacity={referenceOpacity}
            pointCloud={project.pointCloud}
            processingLabel={processingLabel}
            processingPct={processingPct}
            singleInputMode={singleInputMode}
            onChangeSingleInputMode={setSingleInputMode}
            singleStyle={singleStyle}
            singleThreshold={singleThreshold}
            singleDepth={singleDepth}
            singleBevel={singleBevel}
            singleInvert={singleInvert}
            singleApplyTexture={singleApplyTexture}
            singleAutoSegment={singleAutoSegment}
            singleAutoParams={singleAutoParams}
            autoGenerateOnImport={autoGenerateOnImport}
            selectedRefId={selectedRef?.id ?? null}
            multiThreshold={multiThreshold}
            multiSmooth={multiSmooth}
            onChangeMode={(activeMode) => setProject((prev) => ({...prev, activeMode}))}
            onImportImages={handleImportImages}
            onImportFaceImage={(file, role) => void handleImportFaceImage(file, role)}
            onSelectRef={(id) => setSelectedRefId(id)}
            onChangeRefRole={(id, role) =>
              setProject((prev) => ({
                ...prev,
                references: prev.references.map((r) => (r.id === id ? {...r, role} : r)),
              }))
            }
            onRemoveRef={(id) =>
              setProject((prev) => ({
                ...prev,
                references: prev.references.filter((r) => r.id !== id),
              }))
            }
            onLoadSamplePreset={handleLoadSamplePreset}
            onChangeSingleParams={(patch) => {
              if (patch.style !== undefined) setSingleStyle(patch.style);
              if (patch.threshold !== undefined) setSingleThreshold(patch.threshold);
              if (patch.depth !== undefined) setSingleDepth(patch.depth);
              if (patch.bevel !== undefined) setSingleBevel(patch.bevel);
              if (patch.invert !== undefined) setSingleInvert(patch.invert);
              if (patch.applyTexture !== undefined) setSingleApplyTexture(patch.applyTexture);
              if (patch.autoSegment !== undefined) setSingleAutoSegment(patch.autoSegment);
              if (patch.autoParams !== undefined) setSingleAutoParams(patch.autoParams);
              if (patch.autoGenerate !== undefined) setAutoGenerateOnImport(patch.autoGenerate);
            }}
            onRunTexturedGeneration={() => void handleRunTexturedGeneration()}
            onRunFourViewGeneration={() => void handleRunFourViewGeneration()}
            onRunFullCod1Pipeline={() => void handleRunFullCod1Pipeline()}
            onAutoRigActiveMesh={handleAutoRigActiveMesh}
            onRunModeA={handleRunModeA}
            onChangeMultiParams={(patch) => {
              if (patch.threshold !== undefined) setMultiThreshold(patch.threshold);
              if (patch.smooth !== undefined) setMultiSmooth(patch.smooth);
            }}
            onRunModeB={handleRunModeB}
            onRunModeC={handleRunModeC}
            onToggleRefPlanes={setShowReferencePlanes}
            onChangeRefOpacity={setReferenceOpacity}
            onTogglePointCloud={setShowPointCloud}
            onAddPrimitive={handleAddPrimitive}
            onMeshOperation={handleMeshOperation}
            onSelectMesh={(id) => {
              setSelectedMeshId(id);
              setSelectedVertexIndex(null);
            }}
            onToggleMeshVisible={(id) =>
              updateMeshById(id, (m) => ({...m, visible: !m.visible}))
            }
            onDuplicateMesh={(id) => {
              const orig = project.meshes.find((m) => m.id === id);
              if (!orig) return;
              const copy: EditableMesh = {
                ...orig,
                id: createId('mesh'),
                name: `${orig.name}_copia`,
                position: [orig.position[0] + 0.5, orig.position[1], orig.position[2]],
                vertices: orig.vertices.map((v) => [...v]),
                uvs: orig.uvs.map((u) => [...u]),
                faces: orig.faces.map((f) => [...f]),
                material: {...orig.material},
              };
              setProject((prev) => ({...prev, meshes: [...prev.meshes, copy]}));
              setSelectedMeshId(copy.id);
            }}
            onDeleteMesh={(id) => {
              setProject((prev) => {
                const next = prev.meshes.filter((m) => m.id !== id);
                if (selectedMeshId === id) {
                  setSelectedMeshId(next[0]?.id ?? null);
                  setSelectedVertexIndex(null);
                }
                return {...prev, meshes: next};
              });
            }}
            onChangeTool={(nextTool) => {
              setTool(nextTool);
              if (nextTool === 'vertex') setShading('vertices');
            }}
            onVertexMove={(meshId, vertexIdx, nextPos) => {
              updateMeshById(meshId, (m) => {
                const nextVerts = [...m.vertices];
                nextVerts[vertexIdx] = nextPos;
                return {...m, vertices: nextVerts};
              });
            }}
            animations={animations}
            activeAnimId={project.activeAnimId ?? null}
            onImportMeshFile={handleImportMesh}
            onImportXAnimFiles={handleImportXAnimFiles}
            onSelectAnim={(animId) => {
              setProject((prev) => ({...prev, activeAnimId: animId}));
              setAnimFrame(0);
              setAnimPlaying(Boolean(animId));
            }}
            onDeleteAnim={(animId) => {
              setProject((prev) => {
                const next = (prev.animations ?? []).filter((a) => a.id !== animId);
                return {
                  ...prev,
                  animations: next,
                  activeAnimId:
                    prev.activeAnimId === animId ? (next[0]?.id ?? null) : prev.activeAnimId,
                };
              });
            }}
            onLoadSampleCodRig={handleLoadSampleCodRig}
            onImportTextureFile={handleImportTextureFile}
            onExportFullGLB={() => handleExportModel('glb')}
            proceduralLevel={brainState.generation}
            lastQualityScore={lastQualityScore}
            onRefineCurrentMesh={() => void handleRefineCurrentMesh()}
            onOpenPluginsModal={() => setPluginsModalOpen(true)}
          />
        </div>

        {/* Panel Central: Visor 3D */}
        <section
          className={`${mobilePane === 'viewport' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0 relative`}
        >
          <Viewport3D
            meshes={project.meshes}
            profile={project.profile}
            lodDisplayMode={lodDisplayMode}
            onChangeLodDisplayMode={setLodDisplayMode}
            selectedMeshId={selectedMeshId}
            selectedVertexIndex={selectedVertexIndex}
            references={project.references}
            pointCloud={project.pointCloud}
            showReferencePlanes={showReferencePlanes}
            showPointCloud={showPointCloud}
            referenceOpacity={referenceOpacity}
            shading={shading}
            tool={tool}
            cameraPreset={cameraPreset}
            cameraRequestNonce={cameraRequestNonce}
            turntable={turntable}
            onToggleTurntable={() => setTurntable((t) => !t)}
            onSelectMesh={(id) => {
              setSelectedMeshId(id);
              setSelectedVertexIndex(null);
            }}
            onSelectVertex={(vIdx) => setSelectedVertexIndex(vIdx)}
            onMeshTransformChange={(meshId, pos, rot, scl) => {
              updateMeshById(meshId, (m) => ({
                ...m,
                position: pos,
                rotation: rot,
                scale: scl,
              }));
            }}
            onVertexMove={(meshId, vertexIdx, nextPos) => {
              updateMeshById(meshId, (m) => {
                const nextVerts = [...m.vertices];
                nextVerts[vertexIdx] = nextPos;
                return {...m, vertices: nextVerts};
              });
            }}
            onChangePreset={(p) => {
              setCameraPreset(p);
              setCameraRequestNonce((n) => n + 1);
            }}
            onChangeShading={setShading}
            activeAnim={activeAnim}
            animPlaying={animPlaying}
            animFrame={animFrame}
            animLoop={animLoop}
            showSkeleton={showSkeleton}
            onToggleAnimPlay={() => setAnimPlaying((p) => !p)}
            onChangeAnimFrame={setAnimFrame}
            onToggleAnimLoop={() => setAnimLoop((l) => !l)}
            onToggleSkeleton={() => setShowSkeleton((s) => !s)}
            onDropModelOrAnimFiles={handleDropModelOrAnimFiles}
          />

          {notice && (
            <div
              className={`absolute bottom-12 lg:bottom-3 right-3 z-20 max-w-sm px-3 py-2 rounded border text-xs ${
                notice.type === 'error'
                  ? 'bg-red-950/95 border-red-700 text-red-100'
                  : 'bg-[#1A1D22] border-[#3B82F6]/60 text-[#E6E9EF]'
              }`}
            >
              {notice.text}
            </div>
          )}
        </section>

        {/* Panel Derecho */}
        <div className={`${mobilePane === 'right' ? 'flex' : 'hidden'} lg:flex w-full lg:w-auto min-h-0`}>
          <RightPanel
            profile={project.profile}
            unit={project.unit}
            targetDimensions={project.targetDimensions}
            selectedMesh={selectedMesh}
            references={project.references}
            selectedRef={selectedRef}
            estimatedRamMB={estimatedRamMB}
            totalTriangles={totalTriangles}
            totalVertices={totalVertices}
            hasRecoverySnapshot={hasRecoverySnapshot}
            onChangeUnit={(unit: MeasurementUnit) =>
              setProject((prev) => ({...prev, unit}))
            }
            onChangeDimensions={(targetDimensions) =>
              setProject((prev) => ({...prev, targetDimensions}))
            }
            onApplyDimensionsToMesh={() => {
              if (!selectedMeshId) return;
              updateMeshById(selectedMeshId, (m) =>
                generateMeshLods(
                  scaleMeshToDimensions(
                    m,
                    project.targetDimensions.width,
                    project.targetDimensions.height,
                    project.targetDimensions.depth,
                  ),
                ),
              );
              showNotice('Medidas físicas aplicadas al objeto.');
            }}
            onUpdateMeshTransform={(pos: Vec3, rot: Vec3, scl: Vec3) => {
              if (!selectedMeshId) return;
              updateMeshById(selectedMeshId, (m) => ({
                ...m,
                position: pos,
                rotation: rot,
                scale: scl,
              }));
            }}
            onUpdateMaterial={(patch) => {
              if (!selectedMeshId) return;
              updateMeshById(selectedMeshId, (m) => {
                const updated: EditableMesh = {
                  ...m,
                  material: {
                    ...m.material,
                    ...patch,
                  },
                };
                if (patch.uvProjection) {
                  return generateMeshLods(applyUVProjection(updated, patch.uvProjection));
                }
                return updated;
              });
              if (patch.textureDataUrl) {
                setShading('textured');
              }
            }}
            onUpdateCreaseAngle={handleUpdateCreaseAngle}
            onRebuildFromRecipe={(patch) => void handleRebuildFromRecipe(patch)}
            onRestoreRecovery={handleRestoreRecovery}
            onImportTextureFile={handleImportTextureFile}
            lodDisplayMode={lodDisplayMode}
            onChangeLodDisplayMode={setLodDisplayMode}
            onRegenerateLods={handleRegenerateLods}
            onExportLodPackZip={() => void handleExportModel('lod_pack_zip')}
          />
        </div>
      </main>

      {/* Navegación móvil para Moto G84 / pantallas estrechas */}
      <nav
        aria-label="Navegación móvil de estudio"
        className="lg:hidden h-12 bg-[#15181C] border-t border-[#2A2F38] grid grid-cols-3 shrink-0"
      >
        {(
          [
            {id: 'left', label: 'Poner Imagen'},
            {id: 'viewport', label: 'Visor 3D'},
            {id: 'right', label: 'Ajustes y IA'},
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMobilePane(item.id)}
            className={`text-xs font-medium transition-colors ${
              mobilePane === item.id
                ? 'bg-[#22262E] text-[#3B82F6] border-t-2 border-[#3B82F6]'
                : 'text-[#949CAE] hover:text-[#E6E9EF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <MotoG84ApiModal open={motoModalOpen} onClose={() => setMotoModalOpen(false)} />
      <PluginsEngineModal
        open={pluginsModalOpen}
        onClose={() => setPluginsModalOpen(false)}
        useGpu={useGpuOffline}
        useWorkers={useWorkers}
        useProceduralLearning={useProceduralLearning}
        onToggleGpu={setUseGpuOffline}
        onToggleWorkers={setUseWorkers}
        onToggleProceduralLearning={setUseProceduralLearning}
        brain={brainState}
        selectedMesh={selectedMesh}
        selectedRef={selectedRef}
        references={project.references}
        onRefineCurrentMesh={handleRefineCurrentMesh}
        onResetBrain={() => {
          setBrainState(resetProceduralBrain());
          setLastQualityScore(null);
          showNotice('Memoria procedural reiniciada al Nivel #1.');
        }}
        onApplyRemoteTexture={handleApplyRemoteTexture}
        onGenerateWithExternalDepth={async (depthDataUrl, sourceLabel) => {
          await handleRunTexturedGeneration(depthDataUrl, sourceLabel);
        }}
        onGenerateFourViewWithExternalDepth={async (depthByRole, sourceLabel) => {
          await handleRunFourViewGeneration(depthByRole, sourceLabel);
        }}
        onImportTrellisGlb={({glbBase64, fileName, sourceSpace, adaptToBudget, license}) => {
          try {
            const bin = atob(glbBase64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            let mesh = parseGLBBuffer(fileName, bytes.buffer);

            const budget = HARDWARE_PROFILES[project.profile].triangleBudget;
            if (adaptToBudget && mesh.faces.length > budget * 1.25) {
              const ratio = Math.max(0.08, Math.min(0.85, budget / mesh.faces.length));
              mesh = simplifyMeshDecimate(mesh, ratio);
            }

            // Centrar sobre el piso del visor preservando proporciones originales
            let minX = Infinity, maxX = -Infinity;
            let minY = Infinity, maxY = -Infinity;
            let minZ = Infinity, maxZ = -Infinity;
            for (const [x, y, z] of mesh.vertices) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              if (z < minZ) minZ = z;
              if (z > maxZ) maxZ = z;
            }
            const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-4);
            const cx = (minX + maxX) * 0.5;
            const cz = (minZ + maxZ) * 0.5;
            const targetScale = 1.6 / span;
            const prefix = fileName.includes('trellis1') ? 'TRELLIS1' : 'TRELLIS2';
            mesh = {
              ...mesh,
              name: `${prefix}_${selectedRef ? selectedRef.name.replace(/\.[^/.]+$/, '') : 'Modelo'}`,
              vertices: mesh.vertices.map(([x, y, z]) => [
                (x - cx) * targetScale,
                (y - minY) * targetScale,
                (z - cz) * targetScale,
              ]),
            };
            mesh = generateMeshLods(mesh);

            setProject((prev) => ({
              ...prev,
              meshes: [...prev.meshes.filter((m) => m.name !== 'Bloque_Base'), mesh],
            }));
            setSelectedMeshId(mesh.id);
            setSelectedVertexIndex(null);
            setShading('textured');
            setTurntable(true);
            setMobilePane('viewport');
            if (useProceduralLearning) setBrainState(recordExportReinforcement());
            showNotice(
              `Modelo ${prefix} (${license || 'MIT'} · ${sourceSpace}) cargado: ${mesh.faces.length} triángulos · LOD0/1/2.`,
            );
          } catch (err) {
            showNotice(
              err instanceof Error ? err.message : 'No se pudo cargar el GLB de TRELLIS.',
              'error',
            );
          }
        }}
      />
      {appSourceModal.open && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#15181C] border border-[#2A2F38] rounded-lg max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#E6E9EF]">
                Descargar Código Fuente (.zip)
              </h2>
              <button
                type="button"
                onClick={closeAppSourceModal}
                className="text-xs text-[#949CAE] hover:text-[#E6E9EF] px-2 py-1 rounded hover:bg-[#22262E]"
              >
                Cerrar
              </button>
            </div>
            {appSourceModal.loading ? (
              <p className="text-xs text-[#949CAE]">
                Empaquetando archivos fuente del servidor...
              </p>
            ) : appSourceModal.error ? (
              <p className="text-xs text-[#EF4444]">{appSourceModal.error}</p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#949CAE]">
                  Paquete <span className="text-[#E6E9EF] font-medium">micro3d_studio_app_source.zip</span> listo ({appSourceModal.sizeKb} KB). Si la descarga automática no inició, usa cualquiera de estas opciones directas:
                </p>
                <div className="flex flex-col gap-2">
                  {appSourceModal.blobUrl && (
                    <a
                      href={appSourceModal.blobUrl}
                      download="micro3d_studio_app_source.zip"
                      className="w-full text-center px-3 py-2 text-xs font-medium bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded transition-colors"
                    >
                      Guardar ZIP ahora ({appSourceModal.sizeKb} KB)
                    </a>
                  )}
                  <a
                    href="/api/app-source-zip"
                    download="micro3d_studio_app_source.zip"
                    className="w-full text-center px-3 py-2 text-xs font-medium bg-[#1A1D22] border border-[#2A2F38] hover:border-[#3B82F6] text-[#E6E9EF] rounded transition-colors"
                  >
                    Descarga directa desde servidor
                  </a>
                  {appSourceModal.blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!appSourceModal.blob) return;
                        const file = new File([appSourceModal.blob], 'micro3d_studio_app_source.zip', {
                          type: 'application/zip',
                        });
                        void navigator.share({
                          title: 'MICRO3D STUDIO - Código Fuente',
                          files: [file],
                        }).catch(() => {});
                      }}
                      className="w-full text-center px-3 py-2 text-xs font-medium bg-[#1A1D22] border border-[#F59E0B]/40 hover:border-[#F59E0B] text-[#FCD34D] rounded transition-colors"
                    >
                      Compartir / Guardar en dispositivo (Móvil)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
