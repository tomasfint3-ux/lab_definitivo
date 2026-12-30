import { useEffect, useRef } from 'react';
import { Leva, useControls } from 'leva';
import { useLabStore } from '../store/useLabStore';

/**
 * Live collapsible Leva inspector for precision PBR material overrides and
 * three-point lighting. Rendered only when toggled open so the 3D viewport
 * remains unobstructed.
 */
function LevaBindings() {
  const materialOverrides = useLabStore((s) => s.materialOverrides);
  const lighting = useLabStore((s) => s.lighting);
  const syncingFromStoreRef = useRef(false);

  const [, setSkin] = useControls(
    'Piel',
    () => ({
      skinEnabled: {
        label: 'Activar override',
        value: useLabStore.getState().materialOverrides.skin.enabled,
        onChange: (v: boolean) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('skin', { enabled: v });
          }
        },
      },
      skinRoughness: {
        label: 'Rugosidad',
        value: useLabStore.getState().materialOverrides.skin.roughness,
        min: 0.2,
        max: 1.0,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('skin', { roughness: v });
          }
        },
      },
      skinSheen: {
        label: 'Suavidad (Sheen)',
        value: useLabStore.getState().materialOverrides.skin.sheen,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('skin', { sheen: v });
          }
        },
      },
      skinSpecular: {
        label: 'Especular',
        value: useLabStore.getState().materialOverrides.skin.specularIntensity,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('skin', { specularIntensity: v });
          }
        },
      },
    }),
    { collapsed: false },
  );

  const [, setHair] = useControls(
    'Cabello',
    () => ({
      hairEnabled: {
        label: 'Activar override',
        value: useLabStore.getState().materialOverrides.hair.enabled,
        onChange: (v: boolean) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('hair', { enabled: v });
          }
        },
      },
      hairLiftColor: {
        label: 'Base (sin #000)',
        value: useLabStore.getState().materialOverrides.hair.hairLiftColor,
        onChange: (v: string) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('hair', { hairLiftColor: v });
          }
        },
      },
      hairRoughness: {
        label: 'Rugosidad',
        value: useLabStore.getState().materialOverrides.hair.roughness,
        min: 0.15,
        max: 0.9,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('hair', { roughness: v });
          }
        },
      },
      hairAnisotropy: {
        label: 'Anisotropía',
        value: useLabStore.getState().materialOverrides.hair.anisotropy,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('hair', { anisotropy: v });
          }
        },
      },
      hairSpecular: {
        label: 'Brillo especular',
        value: useLabStore.getState().materialOverrides.hair.specularIntensity,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('hair', { specularIntensity: v });
          }
        },
      },
    }),
    { collapsed: true },
  );

  const [, setCloth] = useControls(
    'Ropa',
    () => ({
      clothEnabled: {
        label: 'Activar override',
        value: useLabStore.getState().materialOverrides.clothing.enabled,
        onChange: (v: boolean) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('clothing', { enabled: v });
          }
        },
      },
      clothRoughness: {
        label: 'Rugosidad mate',
        value: useLabStore.getState().materialOverrides.clothing.roughness,
        min: 0.4,
        max: 1.0,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('clothing', { roughness: v });
          }
        },
      },
      clothSheen: {
        label: 'Algodón (Sheen)',
        value: useLabStore.getState().materialOverrides.clothing.sheen,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('clothing', { sheen: v });
          }
        },
      },
    }),
    { collapsed: true },
  );

  const [, setGlasses] = useControls(
    'Gafas',
    () => ({
      glassesEnabled: {
        label: 'Activar override',
        value: useLabStore.getState().materialOverrides.glasses.enabled,
        onChange: (v: boolean) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('glasses', { enabled: v });
          }
        },
      },
      glassesTransmission: {
        label: 'Transmisión',
        value: useLabStore.getState().materialOverrides.glasses.transmission,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('glasses', { transmission: v });
          }
        },
      },
      glassesIor: {
        label: 'Refracción (IOR)',
        value: useLabStore.getState().materialOverrides.glasses.ior,
        min: 1.0,
        max: 2.0,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('glasses', { ior: v });
          }
        },
      },
      glassesClearcoat: {
        label: 'Clearcoat',
        value: useLabStore.getState().materialOverrides.glasses.clearcoat,
        min: 0,
        max: 1,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateMaterialOverride('glasses', { clearcoat: v });
          }
        },
      },
    }),
    { collapsed: true },
  );

  const [, setLights] = useControls(
    'Iluminación 3 Puntos',
    () => ({
      keyIntensity: {
        label: 'Key',
        value: useLabStore.getState().lighting.keyIntensity,
        min: 0,
        max: 5,
        step: 0.05,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ keyIntensity: v });
          }
        },
      },
      keyColor: {
        label: 'Color Key',
        value: useLabStore.getState().lighting.keyColor,
        onChange: (v: string) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ keyColor: v });
          }
        },
      },
      fillIntensity: {
        label: 'Fill',
        value: useLabStore.getState().lighting.fillIntensity,
        min: 0,
        max: 3,
        step: 0.05,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ fillIntensity: v });
          }
        },
      },
      rimIntensity: {
        label: 'Rim (Cabello)',
        value: useLabStore.getState().lighting.rimIntensity,
        min: 0,
        max: 5,
        step: 0.05,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ rimIntensity: v });
          }
        },
      },
      rimColor: {
        label: 'Color Rim',
        value: useLabStore.getState().lighting.rimColor,
        onChange: (v: string) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ rimColor: v });
          }
        },
      },
      exposure: {
        label: 'Exposición',
        value: useLabStore.getState().lighting.exposure,
        min: 0.5,
        max: 1.8,
        step: 0.02,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ exposure: v });
          }
        },
      },
      bloomIntensity: {
        label: 'Bloom sutil',
        value: useLabStore.getState().lighting.bloomIntensity,
        min: 0,
        max: 0.8,
        step: 0.01,
        onChange: (v: number) => {
          if (!syncingFromStoreRef.current) {
            useLabStore.getState().updateLighting({ bloomIntensity: v });
          }
        },
      },
    }),
    { collapsed: true },
  );

  // Sync back when user clicks preset buttons in BottomDock
  useEffect(() => {
    syncingFromStoreRef.current = true;
    setSkin({
      skinEnabled: materialOverrides.skin.enabled,
      skinRoughness: materialOverrides.skin.roughness,
      skinSheen: materialOverrides.skin.sheen,
      skinSpecular: materialOverrides.skin.specularIntensity,
    });
    setHair({
      hairEnabled: materialOverrides.hair.enabled,
      hairLiftColor: materialOverrides.hair.hairLiftColor,
      hairRoughness: materialOverrides.hair.roughness,
      hairAnisotropy: materialOverrides.hair.anisotropy,
      hairSpecular: materialOverrides.hair.specularIntensity,
    });
    setCloth({
      clothEnabled: materialOverrides.clothing.enabled,
      clothRoughness: materialOverrides.clothing.roughness,
      clothSheen: materialOverrides.clothing.sheen,
    });
    setGlasses({
      glassesEnabled: materialOverrides.glasses.enabled,
      glassesTransmission: materialOverrides.glasses.transmission,
      glassesIor: materialOverrides.glasses.ior,
      glassesClearcoat: materialOverrides.glasses.clearcoat,
    });
    setLights({
      keyIntensity: lighting.keyIntensity,
      keyColor: lighting.keyColor,
      fillIntensity: lighting.fillIntensity,
      rimIntensity: lighting.rimIntensity,
      rimColor: lighting.rimColor,
      exposure: lighting.exposure,
      bloomIntensity: lighting.bloomIntensity,
    });
    syncingFromStoreRef.current = false;
  }, [
    materialOverrides,
    lighting.keyIntensity,
    lighting.keyColor,
    lighting.fillIntensity,
    lighting.rimIntensity,
    lighting.rimColor,
    lighting.exposure,
    lighting.bloomIntensity,
    setSkin,
    setHair,
    setCloth,
    setGlasses,
    setLights,
  ]);

  return null;
}

export function LevaPanel() {
  const levaOpen = useLabStore((s) => s.levaOpen);

  if (!levaOpen) {
    return <Leva hidden />;
  }

  return (
    <div className="leva-panel-wrapper">
      <Leva
        fill
        flat={false}
        titleBar={{ title: 'Inspector PBR y Luces' }}
        theme={{
          colors: {
            elevation1: '#161920',
            elevation2: '#1d212a',
            elevation3: '#262b36',
            accent1: '#e8b0a3',
            accent2: '#d89b8d',
            accent3: '#f0c4b9',
            highlight1: '#8b95a7',
            highlight2: '#cfd5df',
            highlight3: '#ffffff',
          },
          radii: {
            xs: '4px',
            sm: '6px',
            lg: '10px',
          },
          fonts: {
            mono: '"IBM Plex Mono", monospace',
            sans: '"DM Sans", sans-serif',
          },
        }}
      />
      <LevaBindings />
    </div>
  );
}
