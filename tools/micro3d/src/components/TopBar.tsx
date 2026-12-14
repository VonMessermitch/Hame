import {useEffect, useRef, useState} from 'react';
import {
  Code2,
  Cpu,
  Download,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  PackageOpen,
  Save,
  Smartphone,
} from 'lucide-react';
import {
  HARDWARE_PROFILES,
  type HardwareProfile,
} from '../types/studio';

interface TopBarProps {
  projectName: string;
  profile: HardwareProfile;
  lastSavedText: string;
  hasTextures: boolean;
  onProjectNameChange: (name: string) => void;
  onNewProject: () => void;
  onOpenProjectFile: (file: File) => void;
  onSaveProjectFile: () => void;
  onImportImages: (files: FileList) => void;
  onImportMesh: (file: File) => void;
  onExportModel: (
    format: 'glb' | 'lod_pack_zip' | 'obj' | 'ply' | 'stl' | 'xmodel_v5' | 'bmp' | 'png',
  ) => void;
  onChangeProfile: (profile: HardwareProfile) => void;
  onOpenPluginsModal: () => void;
  onOpenMotoModal: () => void;
  onDownloadAppZip?: () => void;
}

export function TopBar({
  projectName,
  profile,
  lastSavedText,
  hasTextures,
  onProjectNameChange,
  onNewProject,
  onOpenProjectFile,
  onSaveProjectFile,
  onImportImages,
  onImportMesh,
  onExportModel,
  onChangeProfile,
  onOpenPluginsModal,
  onOpenMotoModal,
  onDownloadAppZip,
}: TopBarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const openProjInputRef = useRef<HTMLInputElement | null>(null);
  const importImgInputRef = useRef<HTMLInputElement | null>(null);
  const importMeshInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="h-12 bg-[#15181C] border-b border-[#2A2F38] px-3 flex items-center justify-between gap-4 shrink-0 z-30">
      {/* Zona 1: Marca y nombre del proyecto */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="font-display font-bold text-sm tracking-tight text-[#E6E9EF] whitespace-nowrap shrink-0">
          MICRO3D STUDIO
        </span>
        <span className="text-[#2A2F38]" aria-hidden="true">
          |
        </span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          aria-label="Nombre del proyecto"
          className="bg-[#1A1D22] border border-[#2A2F38] focus:border-[#3B82F6] focus:outline-none rounded px-2 py-1 text-xs text-[#E6E9EF] w-40 truncate"
        />
        <span className="hidden 2xl:inline text-[11px] text-[#949CAE] whitespace-nowrap shrink-0">
          {lastSavedText}
        </span>
      </div>

      {/* Zona 2: Acciones principales de archivo, importación y exportación */}
      <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
        <button
          type="button"
          onClick={onNewProject}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] hover:bg-[#22262E] rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-[#949CAE]" />
          Nuevo
        </button>

        <button
          type="button"
          onClick={() => openProjInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] hover:bg-[#22262E] rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#949CAE]" />
          Abrir
        </button>
        <input
          ref={openProjInputRef}
          type="file"
          accept=".m3d,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onOpenProjectFile(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={onSaveProjectFile}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] hover:bg-[#22262E] rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <Save className="w-3.5 h-3.5 text-[#949CAE]" />
          Guardar
        </button>

        <span className="text-[#2A2F38] mx-0.5" aria-hidden="true">
          |
        </span>

        <button
          type="button"
          onClick={() => importImgInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] bg-[#1A1D22] border border-[#2A2F38] hover:border-[#3B82F6]/60 rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#3B82F6]" />
          Importar Imágenes
        </button>
        <input
          ref={importImgInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/bmp,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportImages(e.target.files);
            }
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => importMeshInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] bg-[#1A1D22] border border-[#2A2F38] hover:border-[#3B82F6]/60 rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <PackageOpen className="w-3.5 h-3.5 text-[#949CAE]" />
          Importar 3D
        </button>
        <input
          ref={importMeshInputRef}
          type="file"
          accept=".glb,.xmodel_export,.xmodel,.xanim_export,.xanim,.obj,.ply,.stl,.dds,.tga"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportMesh(file);
            e.target.value = '';
          }}
        />

        {/* Menú desplegable de exportación */}
        <div className="relative" ref={exportRef}>
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Modelo
          </button>

          {exportOpen && (
            <div className="absolute right-0 mt-1.5 w-72 bg-[#1A1D22] border border-[#2A2F38] rounded shadow-xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('glb');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between gap-2"
              >
                <span>Exportar GLB Completo (XModel + XAnim)</span>
                <span className="font-mono-tabular text-[11px] text-[#93C5FD]">.glb</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('lod_pack_zip');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between gap-2"
              >
                <span>Exportar Pack LOD0 / LOD1 / LOD2 (OpenGL 1.1)</span>
                <span className="font-mono-tabular text-[11px] text-[#93C5FD]">.zip</span>
              </button>
              {onDownloadAppZip && (
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    onDownloadAppZip();
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between gap-2 border-t border-[#2A2F38]"
                >
                  <span className="font-medium text-[#FCD34D]">Descargar Código Fuente de la App</span>
                  <span className="font-mono-tabular text-[11px] text-[#FCD34D]">.zip</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('obj');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between"
              >
                <span>Exportar OBJ + MTL (Principal)</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.obj</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('ply');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between"
              >
                <span>Exportar PLY (Nube / Malla)</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.ply</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('stl');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between"
              >
                <span>Exportar STL Binario</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.stl</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('xmodel_v5');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] flex items-center justify-between"
              >
                <span>Exportar XModel v5 (CoD1)</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.xmodel_export</span>
              </button>
              <div className="my-1 border-t border-[#2A2F38]" />
              <button
                type="button"
                disabled={!hasTextures}
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('bmp');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] disabled:opacity-40 flex items-center justify-between"
              >
                <span>Exportar Textura BMP</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.bmp</span>
              </button>
              <button
                type="button"
                disabled={!hasTextures}
                onClick={() => {
                  setExportOpen(false);
                  onExportModel('png');
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-[#22262E] text-[#E6E9EF] disabled:opacity-40 flex items-center justify-between"
              >
                <span>Exportar Textura PNG</span>
                <span className="font-mono-tabular text-[11px] text-[#949CAE]">.png</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Zona 3: Perfil de hardware */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden lg:flex items-center bg-[#121417] border border-[#2A2F38] rounded p-0.5">
          {(['ULTRALIGERO', 'EQUILIBRADO', 'DETALLADO'] as HardwareProfile[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChangeProfile(p)}
              title={HARDWARE_PROFILES[p].description}
              className={`px-2 py-1 text-[11px] rounded whitespace-nowrap shrink-0 transition-colors ${
                profile === p
                  ? p === 'DETALLADO'
                    ? 'bg-[#D97706] text-white font-medium'
                    : 'bg-[#22262E] text-[#E6E9EF] font-medium'
                  : 'text-[#949CAE] hover:text-[#E6E9EF]'
              }`}
            >
              {HARDWARE_PROFILES[p].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenPluginsModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] bg-[#1A1D22] border border-[#2A2F38] hover:border-[#3B82F6] rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <Cpu className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span className="hidden sm:inline">Motor / Plugins</span>
        </button>

        <button
          type="button"
          onClick={onOpenMotoModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#E6E9EF] bg-[#1A1D22] border border-[#2A2F38] hover:border-[#3B82F6] rounded whitespace-nowrap shrink-0 transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span className="hidden md:inline">Moto G84</span>
        </button>


        {onDownloadAppZip && (
          <button
            type="button"
            onClick={onDownloadAppZip}
            title="Descargar código fuente completo de MICRO3D STUDIO (.zip)"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#FCD34D] bg-[#1A1D22] border border-[#F59E0B]/40 hover:border-[#F59E0B] rounded whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#FCD34D]" />
            <span>ZIP App</span>
          </button>
        )}
      </div>
    </header>
  );
}
