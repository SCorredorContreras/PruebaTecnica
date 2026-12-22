import { useRef, useState } from "react";
import type { TimeRange } from "../api/types";
import { dayRange, findRangeError } from "../lib/dates";

/** Rango de los filtros, compartido por el dashboard y el chat. */
export function useChartRange() {
  // draft es lo escrito en los filtros; range, el último rango válido. null = todo el rango.
  const [draft, setDraft] = useState<TimeRange | null>(null);
  const [range, setRange] = useState<TimeRange | null>(null);
  const chartRef = useRef<HTMLElement>(null);

  function changeRange(next: TimeRange | null) {
    setDraft(next);
    if (!next || !findRangeError(next)) setRange(next);
  }

  function showInChart(next: TimeRange) {
    changeRange(next);
    chartRef.current?.scrollIntoView({ block: "nearest" });
  }

  const showDay = (timestamp: string) => showInChart(dayRange(timestamp));

  return { draft, range, chartRef, changeRange, showInChart, showDay };
}

export type ChartRange = ReturnType<typeof useChartRange>;
