import { useMemo } from 'react';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useLabStore } from '../store/useLabStore';
import { detectSoftwareGl } from '../utils/softwareGl';

export function PostProcessingRig() {
  const lighting = useLabStore((s) => s.lighting);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  // Skip heavy multi-pass composer on software WebGL so rendering stays responsive
  if (isSoftwareGl) return null;
  if (!lighting.bloomEnabled && !lighting.aoEnabled && !lighting.smaaEnabled) return null;

  return (
    <EffectComposer multisampling={0} frameBufferType={undefined}>
      {lighting.aoEnabled ? (
        <N8AO
          halfRes
          aoRadius={0.28}
          distanceFalloff={1.2}
          intensity={lighting.aoIntensity}
          color="#131117"
          quality="performance"
        />
      ) : (
        <></>
      )}
      {lighting.bloomEnabled ? (
        <Bloom
          mipmapBlur
          luminanceThreshold={lighting.bloomThreshold}
          intensity={lighting.bloomIntensity}
          radius={0.45}
        />
      ) : (
        <></>
      )}
      {lighting.smaaEnabled ? <SMAA /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
