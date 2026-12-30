import * as THREE from 'three';

export interface ExportSnapshotOptions {
  gl: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  fileName: string;
  hideObjects?: (THREE.Object3D | null)[];
  withOverlay?: boolean;
  bottomAnchorY?: number;
  topHeadY?: number;
}

/**
 * Captures the current canvas with a genuinely transparent background and
 * triggers a browser PNG download. Optionally composites the Phaser 3.90.0
 * 4x4 alignment guides directly onto the exported PNG.
 */
export function exportTransparentPng({
  gl,
  scene,
  camera,
  fileName,
  hideObjects = [],
  withOverlay = false,
  bottomAnchorY = 0,
  topHeadY = 1.45,
}: ExportSnapshotOptions): void {
  const prevBackground = scene.background;
  const prevFog = scene.fog;
  const prevClearColor = gl.getClearColor(new THREE.Color());
  const prevClearAlpha = gl.getClearAlpha();
  const prevVisibility = hideObjects.map((obj) => (obj ? obj.visible : false));

  try {
    scene.background = null;
    scene.fog = null;
    hideObjects.forEach((obj) => {
      if (obj) obj.visible = false;
    });

    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    const srcCanvas = gl.domElement;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcCanvas.width;
    outCanvas.height = srcCanvas.height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, outCanvas.width, outCanvas.height);
    ctx.drawImage(srcCanvas, 0, 0);

    if (withOverlay) {
      const w = outCanvas.width;
      const h = outCanvas.height;

      const projectPoint = (y: number) => {
        const v = new THREE.Vector3(0, y, 0).project(camera);
        return {
          x: (v.x * 0.5 + 0.5) * w,
          y: (-v.y * 0.5 + 0.5) * h,
        };
      };

      const foot = projectPoint(bottomAnchorY);
      const head = projectPoint(topHeadY);
      const charHeightPx = Math.abs(foot.y - head.y);
      const boxHalfW = charHeightPx * 0.16;
      const boxH = Math.max(18, charHeightPx * 0.09);

      ctx.save();
      ctx.lineWidth = Math.max(1.5, w / 800);

      // Center vertical dashed line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(foot.x, head.y - 24);
      ctx.lineTo(foot.x, foot.y + 20);
      ctx.stroke();

      // Yellow top headroom dashed line (145 cm)
      ctx.strokeStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(foot.x - charHeightPx * 0.42, head.y);
      ctx.lineTo(foot.x + charHeightPx * 0.42, head.y);
      ctx.stroke();

      // Green feet/hitbox box at base
      ctx.setLineDash([]);
      ctx.strokeStyle = '#4ade80';
      ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.fillRect(foot.x - boxHalfW, foot.y - boxH * 0.55, boxHalfW * 2, boxH);
      ctx.strokeRect(foot.x - boxHalfW, foot.y - boxH * 0.55, boxHalfW * 2, boxH);

      // Red bottom anchor/pivot dot
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(foot.x, foot.y, Math.max(5, w / 260), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const link = document.createElement('a');
    link.download = fileName;
    link.href = outCanvas.toDataURL('image/png');
    link.click();
  } finally {
    scene.background = prevBackground;
    scene.fog = prevFog;
    gl.setClearColor(prevClearColor, prevClearAlpha);
    hideObjects.forEach((obj, idx) => {
      if (obj) obj.visible = prevVisibility[idx];
    });
    gl.render(scene, camera);
  }
}
