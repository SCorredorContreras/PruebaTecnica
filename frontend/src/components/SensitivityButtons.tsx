import { SENSITIVITIES, TEXTS } from "../constants";
import { formatPercent } from "../lib/format";

type Props = { dropPct: number; onChange: (dropPct: number) => void; describedBy: string };

export function SensitivityButtons({ dropPct, onChange, describedBy }: Props) {
  return (
    <div className="toggles" role="group" aria-label={TEXTS.sensitivity} aria-describedby={describedBy}>
      {SENSITIVITIES.map((level) => (
        <button
          key={level.dropPct}
          type="button"
          aria-pressed={level.dropPct === dropPct}
          onClick={() => onChange(level.dropPct)}
        >
          {level.label} · {formatPercent(level.dropPct)}
        </button>
      ))}
    </div>
  );
}
