import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Incident, SeriesPoint } from "../api/types";
import { COLORS, TEXTS } from "../constants";
import { dayTicks, formatTime, fromEpoch, hourTicks, listMidnights, toEpoch } from "../lib/dates";
import { formatMillions } from "../lib/format";
import { ChartTooltip } from "./ChartTooltip";
import { DayTick } from "./DayTick";

const CHART_HEIGHT = 360;
const X_AXIS_HEIGHT = 40; // caben etiquetas de dos líneas
const Y_AXIS_WIDTH = 48;
const ACTUAL_FILL_OPACITY = 0.05;
const ONE_MINUTE = 60_000;
const AXIS_TEXT = { fill: COLORS.axis, fontSize: 12 };
const MARGIN = { top: 8, right: 16, bottom: 0, left: 0 };

type Props = { points: SeriesPoint[]; incidents: Incident[] };

export function AvailabilityChart({ points, incidents }: Props) {
  if (points.every((point) => point.value === null)) {
    return (
      <div className="notice chart-empty">
        <p>{TEXTS.noMonitoring} en este rango.</p>
        <p className="muted">Elige otras fechas o pulsa «{TEXTS.allDays}».</p>
      </div>
    );
  }

  const data = points.map((point) => ({ ...point, epoch: toEpoch(point.timestamp) }));
  const first = data[0].epoch;
  const last = data[data.length - 1].epoch;
  const midnights = listMidnights(first, last);
  const hasManyDays = midnights.length > 0;
  const ticks = hasManyDays ? dayTicks(first, last) : hourTicks(first, last);

  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <ComposedChart data={data} margin={MARGIN}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis
          dataKey="epoch"
          type="number"
          domain={["dataMin", "dataMax"]}
          ticks={ticks}
          interval={hasManyDays ? 0 : "preserveEnd"}
          height={X_AXIS_HEIGHT}
          tickFormatter={(epoch: number) => formatTime(fromEpoch(epoch))}
          tick={hasManyDays ? <DayTick dayCount={ticks.length} fill={COLORS.axis} /> : AXIS_TEXT}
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
        {midnights.map((midnight) => (
          <ReferenceLine key={midnight} x={midnight} stroke={COLORS.grid} />
        ))}
        {incidents.map((incident) => (
          <ReferenceArea
            key={incident.start}
            x1={toEpoch(incident.start)}
            x2={toEpoch(incident.end) + ONE_MINUTE}
            ifOverflow="hidden"
            fill={COLORS.incidentFill}
            fillOpacity={1}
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
        <Area
          dataKey="value"
          stroke={COLORS.actual}
          fill={COLORS.actual}
          fillOpacity={ACTUAL_FILL_OPACITY}
          strokeWidth={2}
          dot={points.length === 1}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
