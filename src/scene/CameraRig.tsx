import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { CAMERA_PRESETS, SOFIA_HEIGHT_M } from '../utils/constants';
import { useLabStore } from '../store/useLabStore';
import { exportTransparentPng } from '../utils/exportSnapshot';

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _projBottom = new THREE.Vector3();
const _projTop = new THREE.Vector3();

interface CameraRigProps {
  helpersGroupRef: React.RefObject<THREE.Group | null>;
  guidesGroupRef: React.RefObject<THREE.Group | null>;
}

export function CameraRig({ helpersGroupRef, guidesGroupRef }: CameraRigProps) {
  const { gl, scene, size, set } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const perspRef = useRef<THREE.PerspectiveCamera>(null);
  const orthoRef = useRef<THREE.OrthographicCamera>(null);

  const cameraMode = useLabStore((s) => s.cameraMode);
  const cameraPreset = useLabStore((s) => s.cameraPreset);
  const cameraRequestId = useLabStore((s) => s.cameraRequestId);
  const exportRequestId = useLabStore((s) => s.exportTransparentRequestId);
  const exportWithOverlay = useLabStore((s) => s.exportWithOverlay);
  const modelFileName = useLabStore((s) => s.modelFileName);
  const setRulerProjection = useLabStore((s) => s.setRulerProjection);
  const showToast = useLabStore((s) => s.showToast);

  const isTransitioningRef = useRef(false);
  const desiredOrthoZoomRef = useRef(320);
  const lastExportIdRef = useRef(exportRequestId);
  const lastProjHashRef = useRef('');

  // Keep active R3F default camera synced when toggling perspective/orthographic
  useEffect(() => {
    const activeCam = cameraMode === 'orthographic' ? orthoRef.current : perspRef.current;
    if (!activeCam) return;
    set({ camera: activeCam });

    // Preserve viewing angle smoothly on mode switch
    const preset = CAMERA_PRESETS[cameraPreset];
    _desiredPos.set(...preset.position);
    _desiredTarget.set(...preset.target);

    if (cameraMode === 'orthographic' && orthoRef.current) {
      const baseZoom = (size.height * 0.62) / SOFIA_HEIGHT_M;
      const factor = preset.orthoZoomFactor ?? 0.92;
      desiredOrthoZoomRef.current = baseZoom * factor;
      orthoRef.current.zoom = desiredOrthoZoomRef.current;
      orthoRef.current.position.copy(_desiredPos);
      orthoRef.current.updateProjectionMatrix();
    } else if (perspRef.current) {
      perspRef.current.position.copy(_desiredPos);
      perspRef.current.updateProjectionMatrix();
    }

    if (controlsRef.current) {
      controlsRef.current.target.copy(_desiredTarget);
      controlsRef.current.update();
    }
    isTransitioningRef.current = true;
  }, [cameraMode, set, size.height, cameraPreset]);

  // Trigger smooth damped transition when user selects a preset
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    _desiredPos.set(...preset.position);
    _desiredTarget.set(...preset.target);
    const baseZoom = (size.height * 0.62) / SOFIA_HEIGHT_M;
    desiredOrthoZoomRef.current = baseZoom * (preset.orthoZoomFactor ?? 0.92);
    isTransitioningRef.current = true;
  }, [cameraPreset, cameraRequestId, size.height]);

  // Handle transparent PNG snapshot export
  useEffect(() => {
    if (exportRequestId === lastExportIdRef.current) return;
    lastExportIdRef.current = exportRequestId;

    const activeCam = cameraMode === 'orthographic' ? orthoRef.current : perspRef.current;
    if (!activeCam) return;

    const cleanName = modelFileName
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .toLowerCase();
    const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
    const modeTag = cameraMode === 'orthographic' ? 'ortho' : 'persp';
    const outName = `sofia_${cleanName}_${cameraPreset}_${modeTag}_${stamp}.png`;

    exportTransparentPng({
      gl,
      scene,
      camera: activeCam,
      fileName: outName,
      hideObjects: [helpersGroupRef.current, guidesGroupRef.current],
      withOverlay: exportWithOverlay,
      bottomAnchorY: 0,
      topHeadY: SOFIA_HEIGHT_M,
    });

    showToast(
      `Captura PNG transparente exportada (${modeTag === 'ortho' ? 'ortográfica' : 'perspectiva'})`,
      'success',
    );
  }, [
    exportRequestId,
    exportWithOverlay,
    cameraMode,
    cameraPreset,
    gl,
    scene,
    modelFileName,
    helpersGroupRef,
    guidesGroupRef,
    showToast,
  ]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const activeCam = cameraMode === 'orthographic' ? orthoRef.current : perspRef.current;
    const controls = controlsRef.current;
    if (!activeCam || !controls) return;

    if (isTransitioningRef.current) {
      const lambda = 7.5;
      activeCam.position.x = THREE.MathUtils.damp(activeCam.position.x, _desiredPos.x, lambda, delta);
      activeCam.position.y = THREE.MathUtils.damp(activeCam.position.y, _desiredPos.y, lambda, delta);
      activeCam.position.z = THREE.MathUtils.damp(activeCam.position.z, _desiredPos.z, lambda, delta);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, lambda, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, lambda, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, lambda, delta);

      if (cameraMode === 'orthographic' && orthoRef.current) {
        const nextZoom = THREE.MathUtils.damp(
          orthoRef.current.zoom,
          desiredOrthoZoomRef.current,
          lambda,
          delta,
        );
        if (Math.abs(nextZoom - orthoRef.current.zoom) > 0.01) {
          orthoRef.current.zoom = nextZoom;
          orthoRef.current.updateProjectionMatrix();
        }
      }

      controls.update();

      const posDist = activeCam.position.distanceTo(_desiredPos);
      const tgtDist = controls.target.distanceTo(_desiredTarget);
      if (posDist < 0.004 && tgtDist < 0.004) {
        isTransitioningRef.current = false;
      }
    }

    // Project real 3D height [0,0,0] -> [0,1.45,0] to screen space for the metric ruler & Phaser overlay
    _projBottom.set(0, 0, 0).project(activeCam);
    _projTop.set(0, SOFIA_HEIGHT_M, 0).project(activeCam);

    const bottomY = (-_projBottom.y * 0.5 + 0.5) * size.height;
    const topY = (-_projTop.y * 0.5 + 0.5) * size.height;
    const centerX = (_projBottom.x * 0.5 + 0.5) * size.width;
    const heightPx = Math.abs(bottomY - topY);
    const visible =
      _projBottom.z >= -1 &&
      _projBottom.z <= 1 &&
      _projTop.z >= -1 &&
      _projTop.z <= 1 &&
      heightPx > 24;

    const hash = `${Math.round(topY)}_${Math.round(bottomY)}_${Math.round(centerX)}_${visible}`;
    if (hash !== lastProjHashRef.current) {
      lastProjHashRef.current = hash;
      setRulerProjection({
        topY,
        bottomY,
        centerX,
        visible,
        heightPx,
        pixelRatio: gl.getPixelRatio(),
      });
    }
  });

  const initialOrthoZoom = (size.height * 0.62) / SOFIA_HEIGHT_M;

  return (
    <>
      <PerspectiveCamera
        ref={perspRef}
        makeDefault={cameraMode === 'perspective'}
        fov={34}
        near={0.05}
        far={60}
        position={[1.65, 1.0, 2.55]}
      />
      <OrthographicCamera
        ref={orthoRef}
        makeDefault={cameraMode === 'orthographic'}
        near={0.05}
        far={60}
        zoom={initialOrthoZoom * 0.92}
        position={[0, 0.84, 3.05]}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.35}
        maxDistance={9}
        maxPolarAngle={Math.PI * 0.495}
        target={[0, 0.73, 0]}
        onStart={() => {
          // Immediately cancel scripted preset transition when user manually orbits
          isTransitioningRef.current = false;
        }}
      />
    </>
  );
}
