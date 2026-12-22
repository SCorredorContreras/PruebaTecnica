import { Text, usePlotArea } from "recharts";
import { formatDay, fromEpoch } from "../lib/dates";

type Props = { x?: number | string; y?: number | string; payload?: { value: number }; dayCount: number; fill: string };

/** Recharts inyecta la posición. Con días estrechos, el texto pasa a dos líneas en vez de ocultarse. */
export function DayTick({ x, y, payload, dayCount, fill }: Props) {
  const plotArea = usePlotArea();
  if (!payload || !plotArea) return null;
  return (
    <Text x={x} y={y} width={plotArea.width / dayCount} textAnchor="middle" verticalAnchor="start" fill={fill} fontSize={12}>
      {formatDay(fromEpoch(payload.value))}
    </Text>
  );
}
