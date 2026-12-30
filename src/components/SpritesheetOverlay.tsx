import { useLabStore } from '../store/useLabStore';

/**
 * Phaser 3.90.0 alignment overlay for orthographic 4x4 spritesheet export:
 * - Vertical dashed center axis
 * - Yellow dashed headroom line at 145 cm
 * - Green feet / hitbox rectangle at y = 0
 * - Red bottom anchor / pivot dot at (0, 0)
 */
export function SpritesheetOverlay() {
  const show = useLabStore((s) => s.showSpritesheetOverlay);
  const proj = useLabStore((s) => s.rulerProjection);

  if (!show || !proj.visible) return null;

  const { centerX, topY, bottomY, heightPx } = proj;
  const halfSpanW = Math.max(90, heightPx * 0.42);
  const hitboxW = Math.max(46, heightPx * 0.3);
  const hitboxH = Math.max(20, heightPx * 0.085);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {/* Subtle 4x4 reference grid */}
      <div className="absolute inset-0 opacity-[0.07]">
        {[1, 2, 3].map((i) => (
          <div
            key={`v-${i}`}
            className="absolute top-0 bottom-0 w-px bg-white"
            style={{ left: `${i * 25}%` }}
          />
        ))}
        {[1, 2, 3].map((i) => (
          <div
            key={`h-${i}`}
            className="absolute left-0 right-0 h-px bg-white"
            style={{ top: `${i * 25}%` }}
          />
        ))}
      </div>

      {/* Central vertical dashed axis */}
      <div
        className="absolute border-l border-dashed border-white/70"
        style={{
          left: `${centerX}px`,
          top: `${Math.max(48, topY - 28)}px`,
          height: `${Math.max(60, bottomY - topY + 52)}px`,
        }}
      />

      {/* Yellow dashed top headroom line (145 cm) */}
      <div
        className="absolute border-t-2 border-dashed border-[#facc15]"
        style={{
          left: `${centerX - halfSpanW}px`,
          width: `${halfSpanW * 2}px`,
          top: `${topY}px`,
        }}
      >
        <span className="absolute right-0 -top-5 font-mono text-[10px] font-medium text-[#facc15] whitespace-nowrap">
          Tope 145 cm
        </span>
      </div>

      {/* Green feet / hitbox box at the base */}
      <div
        className="absolute border-2 border-[#4ade80] bg-[#4ade80]/10"
        style={{
          left: `${centerX - hitboxW / 2}px`,
          width: `${hitboxW}px`,
          top: `${bottomY - hitboxH * 0.6}px`,
          height: `${hitboxH}px`,
        }}
      >
        <span className="absolute -right-24 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#4ade80] whitespace-nowrap">
          Hitbox pies
        </span>
      </div>

      {/* Red bottom anchor / pivot point (Phaser origin 0.5, 1.0) */}
      <div
        className="absolute flex items-center"
        style={{
          left: `${centerX}px`,
          top: `${bottomY}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div className="h-3 w-3 rounded-full bg-[#ef4444] ring-2 ring-white/80" />
        <span className="absolute left-4 font-mono text-[10px] font-medium text-[#fca5a5] whitespace-nowrap">
          Pivote (0, 0) · Origin 0.5, 1.0
        </span>
      </div>

      {/* Discrete frame spec readout */}
      <div className="absolute right-4 top-16 font-mono text-[11px] text-slate-200/80 text-right">
        <div>Guía Spritesheet 4×4 · Phaser 3.90.0</div>
      </div>
    </div>
  );
}
