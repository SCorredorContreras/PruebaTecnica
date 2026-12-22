import type { SeriesPoint } from "../api/types";
import { TEXTS } from "../constants";
import { formatDateTime } from "../lib/dates";
import { formatCount } from "../lib/format";

type Props = { active?: boolean; payload?: readonly { payload?: SeriesPoint }[] };

/** Recharts inyecta `active` y `payload`. */
export function ChartTooltip({ active, payload }: Props) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="tooltip">
      <strong>{formatDateTime(point.timestamp)}</strong>
      <span>{TEXTS.actual}: {point.value === null ? TEXTS.noMonitoring.toLowerCase() : formatCount(point.value)}</span>
      <span>{TEXTS.expected}: {formatCount(point.expected).toLowerCase()}</span>
    </div>
  );
}
