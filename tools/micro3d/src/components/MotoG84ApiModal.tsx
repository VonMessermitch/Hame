import {Cpu, Smartphone, Sparkles, X} from 'lucide-react';

interface MotoG84ApiModalProps {
  open: boolean;
  onClose: () => void;
}

export function MotoG84ApiModal({open, onClose}: MotoG84ApiModalProps) {
  if (!open) return null;

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 'N/D' : 'N/D';
  const memGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? `${(navigator as Navigator & {deviceMemory?: number}).deviceMemory} GB (reportado)`
      : 'No expuesto por navegador';
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compatibilidad Moto G84 y APIs gratuitas"
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-[#1A1D22] border border-[#2A2F38] rounded-md flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-[#15181C] border-b border-[#2A2F38] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#3B82F6]" />
            <h2 className="font-display font-semibold text-sm text-[#E6E9EF]">
              Modelado desde Moto G84 y APIs Gratuitas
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

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs leading-relaxed">
          <div className="bg-[#121417] border border-[#2A2F38] rounded p-3 space-y-1.5">
            <div className="font-medium text-[#E6E9EF] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#3B82F6]" />
              Diagnóstico del dispositivo actual
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono-tabular pt-1">
              <div className="text-[#949CAE]">
                Núcleos CPU: <span className="text-[#E6E9EF]">{cores}</span>
              </div>
              <div className="text-[#949CAE]">
                Memoria: <span className="text-[#E6E9EF]">{memGb}</span>
              </div>
              <div className="text-[#949CAE]">
                Entrada táctil: <span className="text-[#E6E9EF]">{isTouch ? 'Sí (Móvil)' : 'Escritorio'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-semibold text-[#E6E9EF]">
              ¿Qué pasa si modelas con tu Moto G84 en esta app?
            </h3>
            <p className="text-[#949CAE]">
              El <strong className="text-[#E6E9EF]">Motorola Moto G84</strong> (Snapdragon 695, GPU Adreno 619, 8–12 GB de RAM y WebGL 2) supera ampliamente al Intel Atom N2600. Al abrir esta aplicación en Chrome desde tu teléfono:
            </p>
            <ul className="space-y-1.5 text-[#949CAE] list-disc pl-4">
              <li>
                <strong className="text-[#E6E9EF]">Generación local instantánea (0 créditos):</strong> Puedes usar el botón <em>Tomar Foto (Cámara)</em>, aislar el objeto en ~1 segundo, generar una malla low-poly (600–3,000 triángulos, nivel CoH1 / CoD1 / MoHAA / DAO) con textura difusa horneada de 512×512 y descargar el <code className="text-[#93C5FD]">.glb</code> directo al almacenamiento del celular.
              </li>
              <li>
                <strong className="text-[#E6E9EF]">TRELLIS (Hugging Face, opcional y con autorización):</strong> desde <em>Plugins</em> se puede enviar una foto a TRELLIS.1/TRELLIS.2 y recibir un <code>.glb</code> con textura; después conviene pasarlo por <code>npm run aethrion</code> para dejarlo dentro del presupuesto del juego.
              </li>
              <li>
                <strong className="text-[#E6E9EF]">APIs gratuitas externas estilo Tripo / Meshy:</strong> Si conectaras un servicio externo gratuito de malla neuronal (como espacios públicos en Hugging Face con TripoSR/InstantMesh o créditos gratuitos de Tripo/Meshy), tu Moto G84 solo subiría la foto (~200 KB) y descargaría el <code>.glb</code> generado en la nube; sin embargo, esas capas gratuitas tienen colas de espera, límites diarios estrictos y no funcionan sin internet.
              </li>
            </ul>
          </div>

          <div className="bg-[#15181C] border border-[#2A2F38] rounded p-3 space-y-1.5">
            <div className="font-medium text-[#E6E9EF] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
              Consejo para fotos con Moto G84 (calidad CoH1 / CoD1 / MoHAA / DAO)
            </div>
            <p className="text-[#949CAE]">
              Apoya el objeto sobre una hoja blanca o superficie lisa de color uniforme con buena luz difusa (sin sombras duras), toma la foto de frente (y opcionalmente de perfil/arriba para Modo Multivista) y pulsa <strong className="text-[#E6E9EF]">Generar Modelo con Textura</strong>. Luego exporta a <strong className="text-[#E6E9EF]">.GLB</strong> o <strong className="text-[#E6E9EF]">.OBJ</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
