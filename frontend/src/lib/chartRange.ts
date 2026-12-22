import type { ChatSource, Incident, JsonValue, TimeRange } from "../api/types";
import { dayRange } from "./dates.ts";
import { findWorstIncident } from "./incidents.ts";

// El modelo escribe las fechas: puede omitir la hora, que entonces es medianoche, como en el backend.
const DATE_AND_TIME = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/;

function toMinute(value: JsonValue | undefined): string | null {
  const match = typeof value === "string" ? DATE_AND_TIME.exec(value) : null;
  return match && `${match[1]}T${match[2] ?? "00:00"}`;
}

function sourceRange({ tool, arguments: query, result }: ChatSource): TimeRange | null {
  if (result.status !== "ok") return null;
  if (tool === "describe_range") {
    const start = toMinute(query.start);
    const end = toMinute(query.end);
    if (!start || !end) return null;
    return start === end ? dayRange(start) : { start, end };
  }
  if (tool === "list_incidents") {
    const worst = findWorstIncident(result.incidents as Incident[]);
    return worst && dayRange(worst.start);
  }
  return null;
}

/** Rango que muestra en la gráfica lo consultado por el chat, según la última fuente que sirva. */
export function findChartRange(sources: ChatSource[]): TimeRange | null {
  return sources.reduce<TimeRange | null>((latest, source) => sourceRange(source) ?? latest, null);
}
