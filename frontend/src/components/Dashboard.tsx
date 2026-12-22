import { useCallback, useMemo, useRef, useState } from "react";
import { getCoverage, getIncidents, getSeries, getSummary } from "../api/client";
import type { Incident, TimeRange } from "../api/types";
import { TEXTS } from "../constants";
import { type RequestState, useRequest } from "../hooks/useRequest";
import { dayRange, overlaps, toInputValue } from "../lib/dates";
import { AvailabilityChart } from "./AvailabilityChart";
import { ChartLegend } from "./ChartLegend";
import { Header } from "./Header";
import { IncidentTable } from "./IncidentTable";
import { Indicators } from "./Indicators";
import { RangeFilters } from "./RangeFilters";
import { RequestBlock } from "./RequestBlock";

function findRangeError({ start, end }: TimeRange): string | null {
  if (!start || !end) return "Completa las dos fechas.";
  return start > end ? "«Desde» debe ser anterior a «Hasta»." : null;
}

function filterIncidents(request: RequestState<Incident[]>, range: TimeRange | null): RequestState<Incident[]> {
  if (request.kind !== "ok" || !range) return request;
  return { kind: "ok", data: request.data.filter((incident) => overlaps(incident, range)) };
}

export function Dashboard() {
  // draft es lo escrito en los filtros; range, el último rango válido. null = todo el rango.
  const [draft, setDraft] = useState<TimeRange | null>(null);
  const [range, setRange] = useState<TimeRange | null>(null);
  const chartRef = useRef<HTMLElement>(null);

  const coverage = useRequest(getCoverage);
  const allIncidents = useRequest(getIncidents);
  const summary = useRequest(useCallback((signal: AbortSignal) => getSummary(range, signal), [range]));
  const series = useRequest(useCallback((signal: AbortSignal) => getSeries(range, signal), [range]));
  const incidents = useMemo(() => filterIncidents(allIncidents, range), [allIncidents, range]);

  // Sin mediciones no se puede afirmar que hubo 0 incidentes.
  const isMonitored = summary.kind !== "ok" || summary.data.count > 0;

  function changeRange(next: TimeRange | null) {
    setDraft(next);
    if (!next || !findRangeError(next)) setRange(next);
  }

  function showDay(incident: Incident) {
    changeRange(dayRange(incident.start));
    chartRef.current?.scrollIntoView({ block: "nearest" });
  }

  const limits =
    coverage.kind === "ok"
      ? { start: toInputValue(coverage.data.first), end: toInputValue(coverage.data.last) }
      : { start: "", end: "" };

  return (
    <main className="dashboard">
      <Header coverage={coverage} />
      <RangeFilters
        value={draft ?? limits}
        limits={limits}
        error={draft && findRangeError(draft)}
        isFullRange={range === null}
        onChange={changeRange}
        onReset={() => changeRange(null)}
      />
      <Indicators summary={summary} incidents={incidents} isMonitored={isMonitored} />
      <section ref={chartRef} aria-labelledby="chart-title">
        <div className="section-heading">
          <h2 id="chart-title">Tiendas visibles</h2>
          <ChartLegend />
        </div>
        <div className="chart">
          <RequestBlock request={series}>
            {(points) => (
              <AvailabilityChart points={points} incidents={incidents.kind === "ok" ? incidents.data : []} />
            )}
          </RequestBlock>
        </div>
      </section>
      <section aria-labelledby="incidents-title">
        <div className="section-heading">
          <h2 id="incidents-title">Incidentes</h2>
          <p className="muted">Haz clic en uno para ver su día en la gráfica.</p>
        </div>
        <RequestBlock request={incidents}>
          {(data) => <IncidentTable incidents={data} isMonitored={isMonitored} onSelect={showDay} />}
        </RequestBlock>
      </section>
      <footer className="muted">{TEXTS.footnote}</footer>
    </main>
  );
}
