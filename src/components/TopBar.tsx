import { useRef } from 'react';
import { Camera, Clapperboard, Download, SlidersHorizontal, Upload, RotateCcw } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { SOFIA_HEIGHT_M } from '../utils/constants';

interface TopBarProps {
  onSelectModelFile: (file: File) => void;
  onSelectVrmaFile: (file: File) => void;
  onResetMannequin: () => void;
}

export function TopBar({
  onSelectModelFile,
  onSelectVrmaFile,
  onResetMannequin,
}: TopBarProps) {
  const modelInputRef = useRef<HTMLInputElement>(null);
  const vrmaInputRef = useRef<HTMLInputElement>(null);

  const modelSource = useLabStore((s) => s.modelSource);
  const modelFileName = useLabStore((s) => s.modelFileName);
  const modelStats = useLabStore((s) => s.modelStats);
  const normalizedTo145 = useLabStore((s) => s.normalizedTo145);
  const levaOpen = useLabStore((s) => s.levaOpen);
  const setLevaOpen = useLabStore((s) => s.setLevaOpen);
  const showSpritesheetOverlay = useLabStore((s) => s.showSpritesheetOverlay);
  const requestExportPng = useLabStore((s) => s.requestExportPng);
  const enterComparisonMode = useLabStore((s) => s.enterComparisonMode);

  const displayHeight = normalizedTo145 ? SOFIA_HEIGHT_M : modelStats.heightM;

  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#13161c]/95 px-5">
      {/* Zone 1: Brand + Character title */}
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          Laboratorio 3D · Sofía
        </h1>
        <span className="hidden md:inline text-xs text-slate-500 shrink-0" aria-hidden="true">
          |
        </span>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 min-w-0 truncate">
          <span className="truncate max-w-[260px] text-slate-300">{modelFileName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#e8b0a3] shrink-0">
            {displayHeight.toFixed(2)} m
          </span>
          {modelStats.boneCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums shrink-0">
                {modelStats.boneCount} huesos
              </span>
            </>
          )}
        </div>
      </div>

      {/* Zone 2: Primary actions */}
      <div className="flex items-center gap-2 shrink-0">
        <input
          ref={modelInputRef}
          type="file"
          accept=".glb,.gltf,.vrm"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectModelFile(file);
            e.target.value = '';
          }}
        />
        <input
          ref={vrmaInputRef}
          type="file"
          accept=".vrma"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectVrmaFile(file);
            e.target.value = '';
          }}
        />

        {modelSource !== 'comparison' && (
          <button
            type="button"
            onClick={enterComparisonMode}
            title="Comparar cuerpo base adaptado con sofia_v21"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#e8b0a3]/35 bg-[#e8b0a3]/10 px-2.5 text-xs font-medium text-[#f4cfc6] transition-colors hover:bg-[#e8b0a3]/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Comparativa v21</span>
          </button>
        )}

        {modelSource !== 'mannequin' && modelSource !== 'comparison' && (
          <button
            type="button"
            onClick={onResetMannequin}
            title="Volver al maniquí de referencia (1.45 m)"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.09] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}

        <a
          href="/models/female_body_type_b_sofia.glb"
          download="female_body_type_b_sofia.glb"
          title="Descargar cuerpo base adaptado (muslos y pantorrillas -14%, busto, cadera y cola sutiles; esqueleto y UVs intactos)"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.06] px-2.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#e8b0a3]" />
          <span className="hidden lg:inline">GLB adaptado</span>
        </a>

        <button
          type="button"
          onClick={() => modelInputRef.current?.click()}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.06] px-3 text-xs font-medium text-white transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5 text-[#e8b0a3]" />
          <span>Cargar</span>
        </button>

        <button
          type="button"
          onClick={() => vrmaInputRef.current?.click()}
          title="Cargar animación externa .vrma"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.1] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Clapperboard className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">.vrma</span>
        </button>

        <button
          type="button"
          onClick={() => setLevaOpen(!levaOpen)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            levaOpen
              ? 'border-[#e8b0a3]/60 bg-[#e8b0a3]/18 text-[#f4cfc6]'
              : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.1]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Inspector</span>
        </button>

        <button
          type="button"
          onClick={() => requestExportPng(showSpritesheetOverlay)}
          title="Exportar captura PNG con fondo transparente"
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#e8b0a3] px-3 text-xs font-semibold text-[#18161a] transition-colors hover:bg-[#f0c2b7] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>PNG</span>
        </button>
      </div>
    </header>
  );
}
