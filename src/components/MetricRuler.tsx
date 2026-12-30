import { useLabStore } from '../store/useLabStore';
import { SOFIA_HEIGHT_CM } from '../utils/constants';

const MAJOR_TICKS_CM = [0, 20, 40, 60, 80, 100, 120, 140, 145];
const LANDMARKS_CM = [
  { cm: 76, label: 'Cadera' },
  { cm: 89, label: 'Cintura' },
  { cm: 104, label: 'Busto' },
  { cm: 119, label: 'Hombros' },
  { cm: 145, label: 'Coronilla' },
];

export function MetricRuler() {
  const showRuler = useLabStore((s) => s.showRuler);
  const proj = useLabStore((s) => s.rulerProjection);

  if (!showRuler || !proj.visible) return null;

  const bottomY = proj.bottomY;
  const topY = proj.topY;
  const span = bottomY - topY;
  if (span < 40) return null;

  const cmToY = (cm: number) => bottomY - (cm / SOFIA_HEIGHT_CM) * span;

  // Minor ticks every 5 cm
  const minorTicks: number[] = [];
  for (let cm = 0; cm <= SOFIA_HEIGHT_CM; cm += 5) {
    if (!MAJOR_TICKS_CM.includes(cm)) minorTicks.push(cm);
  }

  return (
    <div
      className="pointer-events-none fixed left-4 top-0 bottom-0 z-20 w-32 select-none"
      aria-hidden="true"
    >
      {/* Vertical metric spine */}
      <div
        className="absolute left-9 w-px bg-[#e8b0a3]/60"
        style={{
          top: `${topY}px`,
          height: `${span}px`,
        }}
      />

      {/* Minor ticks (every 5 cm) */}
      {minorTicks.map((cm) => {
        const y = cmToY(cm);
        if (y < 52 || y > window.innerHeight - 24) return null;
        return (
          <div
            key={`m-${cm}`}
            className="absolute left-[31px] h-px w-[5px] bg-white/30"
            style={{ top: `${y}px` }}
          />
        );
      })}

      {/* Major ticks & cm labels */}
      {MAJOR_TICKS_CM.map((cm) => {
        const y = cmToY(cm);
        if (y < 52 || y > window.innerHeight - 24) return null;
        const isEdge = cm === 0 || cm === 145;
        return (
          <div
            key={`M-${cm}`}
            className="absolute left-0 flex items-center"
            style={{ top: `${y}px`, transform: 'translateY(-50%)' }}
          >
            <span
              className={`w-[26px] text-right font-mono text-[10px] tabular-nums ${
                isEdge ? 'font-medium text-[#e8b0a3]' : 'text-slate-300/80'
              }`}
            >
              {cm}
            </span>
            <div
              className={`ml-[3px] h-px ${
                isEdge ? 'w-3 bg-[#e8b0a3]' : 'w-2 bg-white/55'
              }`}
            />
          </div>
        );
      })}

      {/* Subtle landmark tags when ruler is zoomed comfortably */}
      {span >= 280 &&
        LANDMARKS_CM.map((lm) => {
          const y = cmToY(lm.cm);
          if (y < 56 || y > window.innerHeight - 30) return null;
          return (
            <div
              key={lm.label}
              className="absolute left-[46px] flex items-center gap-1 whitespace-nowrap"
              style={{ top: `${y}px`, transform: 'translateY(-50%)' }}
            >
              <span className="h-px w-2 bg-[#e8b0a3]/45" />
              <span className="font-mono text-[10px] text-slate-300/85">
                {lm.label}
              </span>
            </div>
          );
        })}

      {/* Unit header right above 145 cm */}
      {topY >= 72 && (
        <div
          className="absolute left-[26px] font-mono text-[10px] font-medium text-[#e8b0a3] whitespace-nowrap"
          style={{ top: `${topY - 22}px` }}
        >
          145 cm (1.45 m)
        </div>
      )}
    </div>
  );
}
