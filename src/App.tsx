import { useCallback, useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { LabScene } from './scene/LabScene';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { BottomDock } from './components/BottomDock';
import { MetricRuler } from './components/MetricRuler';
import { SpritesheetOverlay } from './components/SpritesheetOverlay';
import { DropZoneOverlay } from './components/DropZoneOverlay';
import { LevaPanel } from './components/LevaPanel';
import { useLabStore } from './store/useLabStore';
import {
  disposeModelResources,
  loadCharacterModelFromFile,
  loadVrmaAnimationFromFile,
} from './utils/modelLoader';
import type * as THREE from 'three';

export default function App() {
  const previousObjectRef = useRef<THREE.Object3D | null>(null);

  const isLoading = useLabStore((s) => s.isLoading);
  const loadingMessage = useLabStore((s) => s.loadingMessage);
  const loadError = useLabStore((s) => s.loadError);
  const setLoadError = useLabStore((s) => s.setLoadError);
  const toast = useLabStore((s) => s.toast);
  const clearToast = useLabStore((s) => s.clearToast);

  // Auto-dismiss toasts after 3.8 s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clearToast(), 3800);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  // Global keyboard shortcuts: H toggles BottomDock, Space toggles Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'h' || e.key === 'H') {
        const s = useLabStore.getState();
        s.setDockCollapsed(!s.dockCollapsed);
      } else if (e.code === 'Space') {
        e.preventDefault();
        useLabStore.getState().togglePlaying();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Safely dispose previous GPU resources on unmount
  useEffect(() => {
    return () => {
      disposeModelResources(previousObjectRef.current);
      previousObjectRef.current = null;
    };
  }, []);

  const handleLoadVrma = useCallback(async (file: File) => {
    const store = useLabStore.getState();
    store.setLoading(true, `Cargando animación ${file.name}...`);
    try {
      const clips = await loadVrmaAnimationFromFile(file, store.loadedVrm);
      store.appendExternalClips(clips, 'vrma');
      store.setLoading(false);
      store.showToast(`Animación "${file.name}" añadida (${clips.length} clip)`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la animación .vrma.';
      store.setLoadError(msg);
      store.showToast(msg, 'error');
    }
  }, []);

  const handleLoadModel = useCallback(async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'vrma') {
      await handleLoadVrma(file);
      return;
    }

    const store = useLabStore.getState();
    store.setLoading(true, `Cargando ${file.name}...`);

    try {
      const result = await loadCharacterModelFromFile(file, 4);

      // Release previous uploaded model GPU memory
      if (previousObjectRef.current) {
        disposeModelResources(previousObjectRef.current);
      }
      previousObjectRef.current = result.object;

      store.setModelLoaded({
        source: result.source,
        fileName: result.fileName,
        object: result.object,
        vrm: result.vrm,
        animations: result.animations,
        stats: result.stats,
        materials: result.materials,
      });

      const hCm = Math.round(result.stats.heightM * 100);
      const scaleNote =
        Math.abs(hCm - 145) > 8
          ? ` (altura detectada: ${hCm} cm; puedes normalizar a 145 cm en Expresiones y Rig)`
          : ' · escala 1.45 m validada';
      store.showToast(`Modelo "${result.fileName}" listo${scaleNote}`, 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo cargar el modelo 3D seleccionado.';
      store.setLoadError(msg);
      store.showToast(msg, 'error');
    }
  }, [handleLoadVrma]);

  const handleResetMannequin = useCallback(() => {
    if (previousObjectRef.current) {
      disposeModelResources(previousObjectRef.current);
      previousObjectRef.current = null;
    }
    useLabStore.getState().resetToMannequin();
    useLabStore.getState().showToast('Maniquí de referencia Sofía (1.45 m) restaurado', 'info');
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#111318]">
      {/* Top Bar */}
      <TopBar
        onSelectModelFile={handleLoadModel}
        onSelectVrmaFile={handleLoadVrma}
        onResetMannequin={handleResetMannequin}
      />

      {/* Full-viewport 3D Canvas */}
      <main className="h-full w-full pt-14">
        <ErrorBoundary onReset={handleResetMannequin}>
          <LabScene onFileDrop={handleLoadModel} />
        </ErrorBoundary>
      </main>

      {/* Overlays */}
      <MetricRuler />
      <SpritesheetOverlay />
      <DropZoneOverlay />
      <LevaPanel />

      {/* Unified Collapsible Bottom Dock */}
      <BottomDock />

      {/* Loading Indicator */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/75">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#1a1d24] px-5 py-3.5 text-sm text-white shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-[#e8b0a3]" />
            <span>{loadingMessage || 'Procesando recurso 3D...'}</span>
          </div>
        </div>
      )}

      {/* Non-fatal Load Error Banner */}
      {loadError && !isLoading && (
        <div className="fixed top-18 left-1/2 z-40 flex max-w-lg -translate-x-1/2 items-start gap-2.5 rounded-lg border border-red-400/30 bg-[#2a191b] px-4 py-2.5 text-xs text-red-100 shadow-lg">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
          <span className="leading-relaxed">{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="ml-2 text-red-200/70 hover:text-white cursor-pointer"
            aria-label="Cerrar error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-18 right-5 z-40 flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs shadow-lg ${
            toast.kind === 'error'
              ? 'border-red-400/35 bg-[#29191b] text-red-100'
              : toast.kind === 'success'
                ? 'border-[#e8b0a3]/35 bg-[#1b1f27] text-slate-100'
                : 'border-white/12 bg-[#1b1f27] text-slate-200'
          }`}
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="h-3.5 w-3.5 text-red-300 shrink-0" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#e8b0a3] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
