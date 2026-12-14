import {useEffect, useState} from 'react';
import {
  Brain,
  Cpu,
  Globe,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {detectOfflineGpuCapability} from '../engine/gpuDepthEngine';
import {meshWorkerPool} from '../engine/meshWorkerPool';
import type {ProceduralBrainState} from '../engine/proceduralBrain';
import type {EditableMesh, ReferenceImage, ViewRole} from '../types/studio';

interface NativeRuntimeResponse {
  cpuCount: number;
  cpuModel: string;
  arch: string;
  platform: string;
  totalRamMB: number;
  freeRamMB: number;
  nodeWorkerThreadsSupported: boolean;
}

interface PolyHavenItem {
  id: string;
  name: string;
  categories: string[];
  tags: string[];
  downloads: number;
  thumbnailUrl: string;
}

interface PluginsEngineModalProps {
  open: boolean;
  onClose: () => void;
  useGpu: boolean;
  useWorkers: boolean;
  useProceduralLearning: boolean;
  onToggleGpu: (v: boolean) => void;
  onToggleWorkers: (v: boolean) => void;
  onToggleProceduralLearning: (v: boolean) => void;
  brain: ProceduralBrainState;
  selectedMesh: EditableMesh | null;
  selectedRef: ReferenceImage | null;
  references: ReferenceImage[];
  onRefineCurrentMesh: () => Promise<void>;
  onResetBrain: () => void;
  onApplyRemoteTexture: (dataUrl: string, fileName: string, attribution: string) => void;
  onGenerateWithExternalDepth: (depthDataUrl: string, sourceLabel: string) => Promise<void>;
  onGenerateFourViewWithExternalDepth: (
    depthByRole: Partial<Record<ViewRole, string>>,
    sourceLabel: string,
  ) => Promise<void>;
  onImportTrellisGlb: (params: {
    glbBase64: string;
    fileName: string;
    sourceSpace: string;
    adaptToBudget: boolean;
    license?: string;
  }) => void;
}

export function PluginsEngineModal({
  open,
  onClose,
  useGpu,
  useWorkers,
  useProceduralLearning,
  onToggleGpu,
  onToggleWorkers,
  onToggleProceduralLearning,
  brain,
  selectedMesh,
  selectedRef,
  references,
  onRefineCurrentMesh,
  onResetBrain,
  onApplyRemoteTexture,
  onGenerateWithExternalDepth,
  onGenerateFourViewWithExternalDepth,
  onImportTrellisGlb,
}: PluginsEngineModalProps) {
  const [activeTab, setActiveTab] = useState<'offline' | 'online'>('offline');
  const [runtime, setRuntime] = useState<NativeRuntimeResponse | null>(null);

  // Poly Haven estado
  const [phQuery, setPhQuery] = useState('wood');
  const [phItems, setPhItems] = useState<PolyHavenItem[]>([]);
  const [phLoading, setPhLoading] = useState(false);
  const [phApplyingId, setPhApplyingId] = useState<string | null>(null);
  const [phError, setPhError] = useState<string | null>(null);

  // Microsoft TRELLIS.1 / TRELLIS.2 (MIT Open Source) opt-in estado
  const [trellisVersion, setTrellisVersion] = useState<'trellis2' | 'trellis1'>('trellis2');
  const [trellisSpaceUrl, setTrellisSpaceUrl] = useState(
    'https://microsoft-trellis-2.hf.space',
  );
  const [trellisResolution, setTrellisResolution] = useState<'512' | '1024'>('512');
  const [trellisMeshSimplify, setTrellisMeshSimplify] = useState(0.95);
  const [trellisAdaptBudget, setTrellisAdaptBudget] = useState(true);
  const [trellisUseFourFaces, setTrellisUseFourFaces] = useState(true);
  const [trellisConsent, setTrellisConsent] = useState(false);
  const [trellisLoading, setTrellisLoading] = useState(false);
  const [trellisError, setTrellisError] = useState<string | null>(null);

  const [refining, setRefining] = useState(false);

  const cardinalRoles: ViewRole[] = ['frontal', 'lateral', 'trasera', 'lateral_izq'];
  const fourFaceRefs = cardinalRoles
    .map((role) => references.find((r) => r.role === role))
    .filter((r): r is ReferenceImage => Boolean(r));

  const gpuCap = detectOfflineGpuCapability();
  const workerStats = meshWorkerPool.getStats();

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/native/runtime')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setRuntime(data as NativeRuntimeResponse);
      })
      .catch(() => {
        // Ignorar si está sin backend
      });
    return () => {
      active = false;
    };
  }, [open]);

  const handleSearchPolyHaven = async (queryOverride?: string) => {
    const q = (queryOverride ?? phQuery).trim();
    setPhLoading(true);
    setPhError(null);
    try {
      const res = await fetch(`/api/plugins/polyhaven/textures?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
      setPhItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setPhError(err instanceof Error ? err.message : 'Error buscando en Poly Haven.');
    } finally {
      setPhLoading(false);
    }
  };

  useEffect(() => {
    if (open && activeTab === 'online' && phItems.length === 0 && !phLoading) {
      void handleSearchPolyHaven('wood');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeTab]);

  if (!open) return null;

  const handleApplyPolyHaven = async (item: PolyHavenItem) => {
    setPhApplyingId(item.id);
    setPhError(null);
    try {
      const res = await fetch(
        `/api/plugins/polyhaven/texture-data?id=${encodeURIComponent(item.id)}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
      onApplyRemoteTexture(
        data.dataUrl,
        `${item.id}_${data.mapName}.jpg`,
        data.attribution || 'Powered by Poly Haven (CC0)',
      );
      onClose();
    } catch (err) {
      setPhError(err instanceof Error ? err.message : 'No se pudo descargar la textura.');
    } finally {
      setPhApplyingId(null);
    }
  };

  const handleSwitchTrellisVersion = (ver: 'trellis2' | 'trellis1') => {
    setTrellisVersion(ver);
    setTrellisError(null);
    if (ver === 'trellis1') {
      if (
        !trellisSpaceUrl.trim() ||
        trellisSpaceUrl.includes('microsoft-trellis-2')
      ) {
        setTrellisSpaceUrl('https://trellis-community-trellis.hf.space');
      }
    } else if (
      !trellisSpaceUrl.trim() ||
      trellisSpaceUrl.includes('trellis-community-trellis')
    ) {
      setTrellisSpaceUrl('https://microsoft-trellis-2.hf.space');
    }
  };

  const handleRunTrellis = async () => {
    const primaryRef = (trellisVersion === 'trellis1' && trellisUseFourFaces && fourFaceRefs[0]) || selectedRef;
    if (!primaryRef || !trellisConsent) return;
    setTrellisLoading(true);
    setTrellisError(null);
    try {
      const endpoint =
        trellisVersion === 'trellis1'
          ? '/api/plugins/hf/trellis1'
          : '/api/plugins/hf/trellis2';
      const extraImageDataUrls =
        trellisVersion === 'trellis1' && trellisUseFourFaces && fourFaceRefs.length >= 2
          ? fourFaceRefs.filter((r) => r.id !== primaryRef.id).map((r) => r.dataUrl)
          : undefined;
      const bodyPayload =
        trellisVersion === 'trellis1'
          ? {
              imageDataUrl: primaryRef.dataUrl,
              extraImageDataUrls,
              userAuthorized: true,
              spaceUrl: trellisSpaceUrl,
              meshSimplify: trellisMeshSimplify,
              textureSize: 1024,
            }
          : {
              imageDataUrl: primaryRef.dataUrl,
              userAuthorized: true,
              spaceUrl: trellisSpaceUrl,
              resolution: trellisResolution,
              textureSize: 1024,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
      onImportTrellisGlb({
        glbBase64: data.glbBase64,
        fileName:
          data.fileName ||
          (trellisVersion === 'trellis1' ? 'trellis1_modelo.glb' : 'trellis2_modelo.glb'),
        sourceSpace:
          data.sourceSpace ||
          (trellisVersion === 'trellis1'
            ? 'trellis-community-trellis.hf.space'
            : 'microsoft-trellis-2.hf.space'),
        adaptToBudget: trellisAdaptBudget,
        license: data.license,
      });
      onClose();
    } catch (err) {
      setTrellisError(
        err instanceof Error
          ? err.message
          : `Error consultando plugin ${trellisVersion === 'trellis1' ? 'TRELLIS.1' : 'TRELLIS.2'} en Hugging Face.`,
      );
    } finally {
      setTrellisLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Motor Nativo, Aprendizaje Procedural y Plugins"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#1A1D22] border border-[#2A2F38] rounded-md flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-4 py-3 bg-[#15181C] border-b border-[#2A2F38] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="font-display font-semibold text-sm text-[#E6E9EF]">
              Motor Offline (GPU/RAM/Hilos), Auto-Mejora Procedural y Plugins Gratis
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#949CAE] hover:text-[#E6E9EF]"
            aria-label="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="px-4 py-2 bg-[#121417] border-b border-[#2A2F38] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('offline')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              activeTab === 'offline'
                ? 'bg-[#22262E] text-[#E6E9EF] border border-[#3B82F6]'
                : 'text-[#949CAE] hover:text-[#E6E9EF] border border-transparent'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-[#3B82F6]" />
            Motor Offline + Auto-Mejora
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('online')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              activeTab === 'online'
                ? 'bg-[#22262E] text-[#E6E9EF] border border-[#3B82F6]'
                : 'text-[#949CAE] hover:text-[#E6E9EF] border border-transparent'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
            Plugins Online Gratis (CC0 / IA)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {activeTab === 'offline' && (
            <>
              {/* Hardware + Hilos */}
              <div className="bg-[#121417] border border-[#2A2F38] rounded p-3 space-y-2.5">
                <div className="font-medium text-[#E6E9EF] flex items-center justify-between">
                  <span>Aceleración Nativa sin Internet (Zero-Copy RAM)</span>
                  <span className="font-mono-tabular text-[11px] text-[#949CAE]">
                    Pool: {workerStats.poolSize} hilos · Tareas: {workerStats.tasksCompleted}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 bg-[#15181C] border border-[#2A2F38] rounded space-y-1">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-medium text-[#E6E9EF]">GPU Shader WebGL2 Offscreen</span>
                      <input
                        type="checkbox"
                        checked={useGpu}
                        onChange={(e) => onToggleGpu(e.target.checked)}
                      />
                    </label>
                    <div className="text-[#949CAE] truncate" title={gpuCap.renderer}>
                      Detectado: <span className="text-[#E6E9EF]">{gpuCap.renderer}</span>
                    </div>
                    <div className="text-[10px] text-[#949CAE]">
                      {gpuCap.supported
                        ? 'Sobel + separación de fondo en 1 pasada VRAM y liberación inmediata.'
                        : 'Software GL detectado: cambia automáticamente a ruta rápida CPU/RAM.'}
                    </div>
                  </div>

                  <div className="p-2.5 bg-[#15181C] border border-[#2A2F38] rounded space-y-1">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-medium text-[#E6E9EF]">
                        Multihilo Nativo (Web Workers)
                      </span>
                      <input
                        type="checkbox"
                        checked={useWorkers}
                        onChange={(e) => onToggleWorkers(e.target.checked)}
                      />
                    </label>
                    <div className="text-[#949CAE] font-mono-tabular">
                      Núcleos navegador: <span className="text-[#E6E9EF]">{workerStats.threadsAvailable}</span>{' '}
                      · Última tarea: <span className="text-[#E6E9EF]">{workerStats.lastTaskMs} ms</span>
                    </div>
                    <div className="text-[10px] text-[#949CAE]">
                      Reemplazo nativo ESM de threads.js con Transferable ArrayBuffers (sin copia extra de RAM).
                    </div>
                  </div>
                </div>

                {runtime && (
                  <div className="pt-1 border-t border-[#2A2F38] text-[11px] font-mono-tabular text-[#949CAE] flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      Servidor Node: <strong className="text-[#E6E9EF]">{runtime.cpuCount} hilos</strong> ({runtime.arch})
                    </span>
                    <span>
                      RAM libre/total:{' '}
                      <strong className="text-[#E6E9EF]">
                        {runtime.freeRamMB} / {runtime.totalRamMB} MB
                      </strong>
                    </span>
                    <span>
                      node:worker_threads:{' '}
                      <strong className="text-[#E6E9EF]">
                        {runtime.nodeWorkerThreadsSupported ? 'Activo' : 'N/D'}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Cerebro Procedural Auto-Evolutivo */}
              <div className="bg-[#121417] border border-[#2A2F38] rounded p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-[#E6E9EF] flex items-center gap-1.5">
                      <Brain className="w-4 h-4 text-[#3B82F6]" />
                      <span>Motor Procedural Auto-Evolutivo (Nivel #{brain.generation})</span>
                    </div>
                    <p className="text-[11px] text-[#949CAE] mt-0.5">
                      Calibra umbral, relieve Sobel, suavizado Taubin sin contracción y oclusión ambiental con cada modelo que generas, refinas o exportas.
                    </p>
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#E6E9EF] shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useProceduralLearning}
                      onChange={(e) => onToggleProceduralLearning(e.target.checked)}
                    />
                    <span>Activo</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2 bg-[#15181C] border border-[#2A2F38] rounded">
                    <div className="text-[#949CAE]">Modelos aprendidos</div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#E6E9EF]">
                      {brain.modelsGenerated}
                    </div>
                  </div>
                  <div className="p-2 bg-[#15181C] border border-[#2A2F38] rounded">
                    <div className="text-[#949CAE]">Calidad media</div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#93C5FD]">
                      {brain.avgQualityScore}/100
                    </div>
                  </div>
                  <div className="p-2 bg-[#15181C] border border-[#2A2F38] rounded">
                    <div className="text-[#949CAE]">Refinamientos / Exports</div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#E6E9EF]">
                      {brain.refinementsApplied} / {brain.exportsCount}
                    </div>
                  </div>
                  <div className="p-2 bg-[#15181C] border border-[#2A2F38] rounded">
                    <div className="text-[#949CAE]">Nitidez / Taubin</div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#E6E9EF]">
                      {Math.round(brain.edgeWeight * 100)}% · x{brain.taubinPasses}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!selectedMesh || refining}
                    onClick={async () => {
                      setRefining(true);
                      try {
                        await onRefineCurrentMesh();
                      } finally {
                        setRefining(false);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white rounded text-xs font-medium"
                  >
                    {refining ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5" />
                    )}
                    Refinar Malla Activa (+1 Iteración Taubin + Aristas)
                  </button>

                  <button
                    type="button"
                    onClick={onResetBrain}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF] rounded text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reiniciar Memoria
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'online' && (
            <>
              {/* Plugin 1: Microsoft TRELLIS.1 & TRELLIS.2 (MIT Open Source) */}
              <div className="bg-[#121417] border border-[#3B82F6]/50 rounded p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-[#E6E9EF] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#3B82F6]" />
                    <span>Microsoft TRELLIS.1 / TRELLIS.2 (Código Abierto · MIT)</span>
                  </div>
                  <div className="flex items-center gap-1 bg-[#15181C] border border-[#2A2F38] rounded p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleSwitchTrellisVersion('trellis1')}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        trellisVersion === 'trellis1'
                          ? 'bg-[#3B82F6] text-white font-medium'
                          : 'text-[#949CAE] hover:text-[#E6E9EF]'
                      }`}
                    >
                      TRELLIS.1 (SLAT)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchTrellisVersion('trellis2')}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        trellisVersion === 'trellis2'
                          ? 'bg-[#3B82F6] text-white font-medium'
                          : 'text-[#949CAE] hover:text-[#E6E9EF]'
                      }`}
                    >
                      TRELLIS.2 (O-Voxel)
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-[#949CAE]">
                  {trellisVersion === 'trellis1'
                    ? 'TRELLIS.1-Large (microsoft/TRELLIS, MIT): genera mallas SLAT texturizadas con simplificación configurable vía Space público Gradio.'
                    : 'TRELLIS.2-4B (microsoft/TRELLIS.2, MIT): arquitectura O-Voxel con texturas PBR exportables a .glb vía Space público Gradio.'}{' '}
                  Sin internet usa el estilo local <strong className="text-[#E6E9EF]">TRELLIS SLAT / O-Voxel (Offline)</strong>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="sm:col-span-2 block text-[11px] text-[#949CAE]">
                    Endpoint {trellisVersion === 'trellis1' ? 'TRELLIS.1' : 'TRELLIS.2'} (*.hf.space, Colab *.gradio.live o GPU local)
                    <input
                      type="url"
                      value={trellisSpaceUrl}
                      onChange={(e) => setTrellisSpaceUrl(e.target.value)}
                      placeholder="https://microsoft-trellis-2.hf.space o http://127.0.0.1:7860"
                      className="mt-1 w-full bg-[#15181C] border border-[#2A2F38] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#E6E9EF]"
                    />
                  </label>

                  {trellisVersion === 'trellis2' ? (
                    <label className="block text-[11px] text-[#949CAE]">
                      Resolución O-Voxel
                      <select
                        value={trellisResolution}
                        onChange={(e) =>
                          setTrellisResolution(e.target.value as '512' | '1024')
                        }
                        className="mt-1 w-full bg-[#15181C] border border-[#2A2F38] rounded px-2 py-1.5 text-xs text-[#E6E9EF]"
                      >
                        <option value="512">512 (Rápido)</option>
                        <option value="1024">1024 (Alta calidad)</option>
                      </select>
                    </label>
                  ) : (
                    <label className="block text-[11px] text-[#949CAE]">
                      Simplificar malla ({Math.round(trellisMeshSimplify * 100)}%)
                      <input
                        type="range"
                        min={0.85}
                        max={0.98}
                        step={0.01}
                        value={trellisMeshSimplify}
                        onChange={(e) => setTrellisMeshSimplify(Number(e.target.value))}
                        className="mt-2.5 w-full"
                      />
                    </label>
                  )}
                </div>

                <div className="space-y-1.5">
                  {trellisVersion === 'trellis1' && fourFaceRefs.length >= 2 && (
                    <label className="flex items-center gap-2 text-[11px] text-[#93C5FD] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={trellisUseFourFaces}
                        onChange={(e) => setTrellisUseFourFaces(e.target.checked)}
                      />
                      <span>
                        Usar las {fourFaceRefs.length} caras cargadas en modo multivista (TRELLIS.1 multiimages)
                      </span>
                    </label>
                  )}

                  <label className="flex items-center gap-2 text-[11px] text-[#949CAE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trellisAdaptBudget}
                      onChange={(e) => setTrellisAdaptBudget(e.target.checked)}
                    />
                    <span>
                      Simplificar polígonos al presupuesto de RAM del perfil activo (recomendado para 2 GB RAM)
                    </span>
                  </label>

                  <label className="flex items-start gap-2 text-[11px] text-[#E6E9EF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trellisConsent}
                      onChange={(e) => setTrellisConsent(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      Autorizo enviar {trellisVersion === 'trellis1' && trellisUseFourFaces && fourFaceRefs.length >= 2
                        ? `las ${fourFaceRefs.length} vistas asignadas`
                        : `la imagen activa (${selectedRef ? selectedRef.name : 'ninguna'})`} al Space seleccionado para generar el GLB.
                    </span>
                  </label>
                </div>

                {trellisError && (
                  <div className="p-2 bg-red-950/60 border border-red-800 rounded text-[11px] text-red-200">
                    {trellisError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedRef || !trellisConsent || trellisLoading}
                  onClick={() => void handleRunTrellis()}
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white rounded text-xs font-medium"
                >
                  {trellisLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  {trellisLoading
                    ? `Generando GLB en ${trellisVersion === 'trellis1' ? 'TRELLIS.1' : 'TRELLIS.2'} (20–60 s)...`
                    : `Generar GLB Real con ${trellisVersion === 'trellis1' ? 'TRELLIS.1 (MIT)' : 'TRELLIS.2 (MIT)'}`}
                </button>
              </div>

              {/* Plugin 2: Poly Haven CC0 Textures */}
              <div className="bg-[#121417] border border-[#2A2F38] rounded p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-[#E6E9EF] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#3B82F6]" />
                      <span>Plugin Poly Haven — Texturas PBR CC0 Gratis (Sin Clave)</span>
                    </div>
                    <p className="text-[11px] text-[#949CAE]">
                      Busca texturas reales en vivo y aplícalas en 1 clic a tu malla o XModel.{' '}
                      <span className="text-[#93C5FD]">Powered by Poly Haven (CC0)</span>.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSearchPolyHaven();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={phQuery}
                    onChange={(e) => setPhQuery(e.target.value)}
                    placeholder="Buscar: wood, metal, brick, rust, stone, fabric..."
                    className="flex-1 bg-[#15181C] border border-[#2A2F38] focus:border-[#3B82F6] focus:outline-none rounded px-2.5 py-1.5 text-xs text-[#E6E9EF]"
                  />
                  <button
                    type="submit"
                    disabled={phLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white rounded text-xs font-medium"
                  >
                    {phLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    Buscar
                  </button>
                </form>

                <div className="flex flex-wrap gap-1.5">
                  {['wood', 'metal', 'rust', 'brick', 'concrete', 'fabric'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setPhQuery(tag);
                        void handleSearchPolyHaven(tag);
                      }}
                      className="px-2 py-0.5 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#949CAE] hover:text-[#E6E9EF]"
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                {phError && (
                  <div className="p-2 bg-red-950/60 border border-red-800 rounded text-[11px] text-red-200">
                    {phError}
                  </div>
                )}

                {!selectedMesh && (
                  <div className="text-[11px] text-[#D97706]">
                    Selecciona o crea primero una malla en la escena para aplicar la textura descargada.
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                  {phItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#15181C] border border-[#2A2F38] rounded overflow-hidden flex flex-col"
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-20 object-cover bg-[#121417]"
                      />
                      <div className="p-2 flex-1 flex flex-col justify-between gap-1.5">
                        <div className="text-[11px] font-medium text-[#E6E9EF] truncate" title={item.name}>
                          {item.name}
                        </div>
                        <button
                          type="button"
                          disabled={!selectedMesh || phApplyingId === item.id}
                          onClick={() => void handleApplyPolyHaven(item)}
                          className="w-full py-1 px-2 bg-[#22262E] hover:bg-[#3B82F6] disabled:opacity-40 text-[#E6E9EF] hover:text-white rounded text-[11px] transition-colors"
                        >
                          {phApplyingId === item.id ? 'Descargando...' : 'Aplicar 1K'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
