import { Suspense, useCallback, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../store/useLabStore';
import { StudioEnvironment } from './StudioEnvironment';
import { ProportionGuides } from './ProportionGuides';
import { CameraRig } from './CameraRig';
import { PostProcessingRig } from './PostProcessingRig';
import { SofiaMannequin } from './SofiaMannequin';
import { LoadedModel } from './LoadedModel';
import { SofiaComparisonScene } from './SofiaComparisonScene';
import { detectSoftwareGl } from '../utils/softwareGl';

interface LabSceneProps {
  onFileDrop: (file: File) => void;
}

export function LabScene({ onFileDrop }: LabSceneProps) {
  const modelSource = useLabStore((s) => s.modelSource);
  const exposure = useLabStore((s) => s.lighting.exposure);
  const setIsDraggingFile = useLabStore((s) => s.setIsDraggingFile);
  const helpersGroupRef = useRef<THREE.Group | null>(null);
  const guidesGroupRef = useRef<THREE.Group | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const isSoftwareGl = detectSoftwareGl();

  const handleDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (!useLabStore.getState().isDraggingFile) {
        setIsDraggingFile(true);
      }
    },
    [setIsDraggingFile],
  );

  const handleDragLeave = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (e.currentTarget === e.target) {
        setIsDraggingFile(false);
      }
    },
    [setIsDraggingFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        onFileDrop(file);
      }
    },
    [onFileDrop, setIsDraggingFile],
  );

  return (
    <div
      className="relative w-full h-full"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <Canvas
        shadows={!isSoftwareGl ? 'percentage' : false}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: exposure,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = exposure;

          const canvas = gl.domElement;
          const onLost = (ev: Event) => {
            ev.preventDefault();
            setContextLost(true);
          };
          const onRestored = () => {
            setContextLost(false);
          };
          canvas.addEventListener('webglcontextlost', onLost, false);
          canvas.addEventListener('webglcontextrestored', onRestored, false);
        }}
      >
        <Suspense fallback={null}>
          <StudioEnvironment helpersGroupRef={helpersGroupRef} />
          <ProportionGuides groupRef={guidesGroupRef} />
          {modelSource === 'comparison' ? (
            <SofiaComparisonScene />
          ) : modelSource === 'mannequin' ? (
            <SofiaMannequin />
          ) : (
            <LoadedModel />
          )}
          <CameraRig helpersGroupRef={helpersGroupRef} guidesGroupRef={guidesGroupRef} />
          <PostProcessingRig />
        </Suspense>
      </Canvas>

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/90 text-center p-6">
          <div className="max-w-sm rounded-xl border border-white/10 bg-[#1a1d24] p-6">
            <h2 className="font-display text-base font-semibold text-white">
              Contexto WebGL restaurándose
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              El controlador gráfico pausó temporalmente la vista 3D. Espera un momento o recarga la pestaña si no vuelve automáticamente.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
