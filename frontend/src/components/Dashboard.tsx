import { useCallback, useMemo } from "react";
import { getCoverage, getIncidents, getSeries, getSummary } from "../api/client";
import type { Incident, TimeRange } from "../api/types";
import { TEXTS } from "../constants";
import type { ChartRange } from "../hooks/useChartRange";
import { type RequestState, useRequest } from "../hooks/useRequest";
import { findRangeError, listDays, overlaps, toInputValue } from "../lib/dates";
import { AvailabilityChart } from "./AvailabilityChart";
import { ChartLegend } from "./ChartLegend";
import { CoverageNote } from "./CoverageNote";
import { DayButtons } from "./DayButtons";
import { IncidentTable } from "./IncidentTable";
import { Indicators } from "./Indicators";
import { RangeFilters } from "./RangeFilters";
import { RequestBlock } from "./RequestBlock";
import { SensitivityButtons } from "./SensitivityButtons";

function filterIncidents(request: RequestState<Incident[]>, range: TimeRange | null): RequestState<Incident[]> {
  if (request.kind !== "ok" || !range) return request;
  return { kind: "ok", data: request.data.filter((incident) => overlaps(incident, range)) };
}

type Props = { chartRange: ChartRange; dropPct: number; onDropPctChange: (dropPct: number) => void };

export function Dashboard({ chartRange, dropPct, onDropPctChange }: Props) {
  const { draft, range, chartRef, changeRange, showDay } = chartRange;

  const coverage = useRequest(getCoverage);
  const allIncidents = useRequest(
    useCallback((signal: AbortSignal) => getIncidents(dropPct, signal), [dropPct]),
    true,
  );
  const summary = useRequest(useCallback((signal: AbortSignal) => getSummary(range, signal), [range]));
  const series = useRequest(useCallback((signal: AbortSignal) => getSeries(range, signal), [range]));
  const incidents = useMemo(() => filterIncidents(allIncidents, range), [allIncidents, range]);

  // Sin mediciones no se puede afirmar que hubo 0 incidentes.
  const isMonitored = summary.kind !== "ok" || summary.data.count > 0;

  const limits =
    coverage.kind === "ok"
      ? { start: toInputValue(coverage.data.first), end: toInputValue(coverage.data.last) }
      : { start: "", end: "" };

  return (
    <main className="dashboard">
      <CoverageNote coverage={coverage} />
      <RangeFilters
        value={draft ?? limits}
        limits={limits}
        error={draft && findRangeError(draft)}
        onChange={changeRange}
      />
      <DayButtons
        days={coverage.kind === "ok" ? listDays(coverage.data.first, coverage.data.last) : []}
        range={range}
        onShowAll={() => changeRange(null)}
        onShowDay={showDay}
      />
      <Indicators summary={summary} incidents={incidents} isMonitored={isMonitored} />
      <section ref={chartRef} className="card" aria-labelledby="chart-title">
        <div className="section-heading">
          <div className="chart-title">
            <h2 id="chart-title">Tiendas visibles</h2>
            <SensitivityButtons dropPct={dropPct} onChange={onDropPctChange} describedBy="sensitivity-hint" />
          </div>
          <ChartLegend />
          <p id="sensitivity-hint" className="muted sensitivity-hint">{TEXTS.sensitivityHint}</p>
        </div>
        <div className="chart">
          <RequestBlock request={series}>
            {(points) => (
              <AvailabilityChart points={points} incidents={incidents.kind === "ok" ? incidents.data : []} />
            )}
          </RequestBlock>
        </div>
      </section>
      <section className="card" aria-labelledby="incidents-title">
        <div className="section-heading">
          <h2 id="incidents-title">Incidentes</h2>
          <p className="muted">Haz clic en uno para ver su día en la gráfica.</p>
        </div>
        <RequestBlock request={incidents}>
          {(data) => <IncidentTable incidents={data} isMonitored={isMonitored} onSelect={({ start }) => showDay(start)} />}
        </RequestBlock>
      </section>
      <footer className="muted">{TEXTS.footnote}</footer>
    </main>
  );
}
