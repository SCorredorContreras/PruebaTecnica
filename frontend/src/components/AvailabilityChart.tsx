import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Incident, SeriesPoint } from "../api/types";
import { COLORS, TEXTS } from "../constants";
import { formatTick, timeTicks, toEpoch } from "../lib/dates";
import { formatMillions } from "../lib/format";
import { ChartTooltip } from "./ChartTooltip";

const CHART_HEIGHT = 360;
const Y_AXIS_WIDTH = 48;
const INCIDENT_OPACITY = 0.16;
const ONE_MINUTE = 60_000;
const AXIS_TEXT = { fill: COLORS.axis, fontSize: 12 };
const MARGIN = { top: 8, right: 16, bottom: 0, left: 0 };

type Props = { points: SeriesPoint[]; incidents: Incident[] };

export function AvailabilityChart({ points, incidents }: Props) {
  if (points.every((point) => point.value === null)) {
    return (
      <div className="notice chart-empty">
        <p>{TEXTS.noMonitoring} en este rango.</p>
        <p className="muted">Elige otras fechas o vuelve a todo el rango.</p>
      </div>
    );
  }

  const data = points.map((point) => ({ ...point, epoch: toEpoch(point.timestamp) }));
  const ticks = timeTicks(data[0].epoch, data[data.length - 1].epoch);

  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <ComposedChart data={data} margin={MARGIN}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis
          dataKey="epoch"
          type="number"
          domain={["dataMin", "dataMax"]}
          ticks={ticks}
          tickFormatter={formatTick}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={{ stroke: COLORS.grid }}
        />
        <YAxis
          width={Y_AXIS_WIDTH}
          tickFormatter={formatMillions}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={false}
        />
        {incidents.map((incident) => (
          <ReferenceArea
            key={incident.start}
            x1={toEpoch(incident.start)}
            x2={toEpoch(incident.end) + ONE_MINUTE}
            ifOverflow="hidden"
            fill={COLORS.incident}
            fillOpacity={INCIDENT_OPACITY}
            stroke={COLORS.incident} // sin borde, 8 minutos no se verían en 11 días
          />
        ))}
        <Tooltip content={<ChartTooltip />} filterNull={false} isAnimationActive={false} />
        <Line
          dataKey="expected"
          stroke={COLORS.expected}
          strokeDasharray="4 4"
          dot={false}
          isAnimationActive={false}
        />
        <Line
          dataKey="value"
          stroke={COLORS.actual}
          strokeWidth={2}
          dot={points.length === 1}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
