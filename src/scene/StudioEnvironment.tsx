import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ContactShadows, Environment, Grid, Lightformer } from '@react-three/drei';
import { LIGHTING_PRESETS } from '../utils/constants';
import { useLabStore } from '../store/useLabStore';
import { detectSoftwareGl } from '../utils/softwareGl';

interface StudioEnvironmentProps {
  helpersGroupRef: React.RefObject<THREE.Group | null>;
}

export function StudioEnvironment({ helpersGroupRef }: StudioEnvironmentProps) {
  const { gl } = useThree();
  const lighting = useLabStore((s) => s.lighting);
  const preset = LIGHTING_PRESETS[lighting.presetId];
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    gl.toneMappingExposure = lighting.exposure;
  }, [gl, lighting.exposure]);

  useEffect(() => {
    const key = keyLightRef.current;
    if (!key) return;
    key.target.position.set(0, 0.72, 0);
    key.target.updateMatrixWorld();
  }, [lighting.presetId]);

  return (
    <>
      <color attach="background" args={[preset.background]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* Warm/cool hemisphere fill so dark hair & fair skin retain natural depth */}
      <hemisphereLight
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
        position={[0, 6, 0]}
      />

      {/* Three-Point Lighting Rig: Key (casts shadows), Fill, Rim */}
      <directionalLight
        ref={keyLightRef}
        color={lighting.keyColor}
        intensity={lighting.keyIntensity}
        position={preset.keyPosition}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={2.2}
        shadow-camera-bottom={-0.3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
        shadow-radius={3}
      />

      <directionalLight
        color={lighting.fillColor}
        intensity={lighting.fillIntensity}
        position={preset.fillPosition}
      />

      {/* Rim / Backlight crucial to separate Sofia's dark hair from studio backdrop */}
      <directionalLight
        color={lighting.rimColor}
        intensity={lighting.rimIntensity}
        position={preset.rimPosition}
      />

      {/* Procedural studio softbox environment map (PMREM, zero external HDR files) */}
      <Environment
        resolution={256}
        frames={1}
        environmentIntensity={lighting.envIntensity}
      >
        {/* Overhead diffuser softbox */}
        <Lightformer
          form="rect"
          intensity={1.7}
          color={preset.keyColor}
          scale={[6, 4, 1]}
          position={[0, 4.5, 0.5]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Side warm key strip */}
        <Lightformer
          form="rect"
          intensity={2.1}
          color={lighting.keyColor}
          scale={[1.8, 3.8, 1]}
          position={[4, 2.0, 2.2]}
          rotation={[0, -Math.PI / 3, 0]}
        />
        {/* Cool fill bounce */}
        <Lightformer
          form="rect"
          intensity={1.15}
          color={lighting.fillColor}
          scale={[3.2, 3.2, 1]}
          position={[-4, 1.8, 1.6]}
          rotation={[0, Math.PI / 2.6, 0]}
        />
        {/* Crisp rear rim strip for glasses reflections & anisotropic hair highlight */}
        <Lightformer
          form="rect"
          intensity={2.8}
          color={lighting.rimColor}
          scale={[4.5, 1.6, 1]}
          position={[0, 2.4, -4]}
          rotation={[0, 0, 0]}
        />
        {/* Subtle floor bounce */}
        <Lightformer
          form="ring"
          intensity={0.55}
          color={preset.hemiGround}
          scale={[6, 6, 1]}
          position={[0, -2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Studio floor & grounding helpers (hidden automatically on transparent PNG export) */}
      <group ref={helpersGroupRef} name="studio_helpers">
        {/* Matte studio floor flush at y = -0.002 to avoid Z-fighting with ContactShadows & feet */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.002, 0]}
          receiveShadow
        >
          <circleGeometry args={[9, 72]} />
          <meshStandardMaterial
            color={preset.floorColor}
            roughness={0.92}
            metalness={0.04}
          />
        </mesh>

        {/* Grounded contact shadows strictly anchored at y = 0 */}
        {lighting.showContactShadows && (
          <ContactShadows
            position={[0, 0.0005, 0]}
            opacity={0.52}
            scale={3.6}
            blur={2.1}
            far={2.0}
            resolution={isSoftwareGl ? 256 : 512}
            frames={isSoftwareGl ? 1 : Infinity}
            color="#0b0c10"
          />
        )}

        {/* Metric studio grid (cellSize = 0.25m, sectionSize = 1.0m) */}
        {lighting.showGrid && (
          <Grid
            position={[0, 0.0008, 0]}
            args={[10, 10]}
            cellSize={0.25}
            cellThickness={0.5}
            cellColor="#383f4d"
            sectionSize={1.0}
            sectionThickness={1.0}
            sectionColor="#545e72"
            fadeDistance={9}
            fadeStrength={1.6}
            infiniteGrid={false}
          />
        )}
      </group>
    </>
  );
}
