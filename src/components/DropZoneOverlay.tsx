import { UploadCloud } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

export function DropZoneOverlay() {
  const isDraggingFile = useLabStore((s) => s.isDraggingFile);

  if (!isDraggingFile) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/80 p-8">
      <div className="flex max-w-md flex-col items-center rounded-2xl border-2 border-dashed border-[#e8b0a3] bg-[#1a1d24] px-10 py-12 text-center">
        <UploadCloud className="mb-4 h-10 w-10 text-[#e8b0a3]" />
        <p className="font-display text-lg font-semibold text-white">
          Suelta el archivo de Sofía aquí
        </p>
        <p className="mt-2 text-sm text-slate-300">
          Modelos compatibles: <span className="font-mono text-[#e8b0a3]">.glb</span>,{' '}
          <span className="font-mono text-[#e8b0a3]">.gltf</span>,{' '}
          <span className="font-mono text-[#e8b0a3]">.vrm</span> o animaciones{' '}
          <span className="font-mono text-[#e8b0a3]">.vrma</span>
        </p>
      </div>
    </div>
  );
}
