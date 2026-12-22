import type { Incident, Summary } from "../api/types";
import { TEXTS } from "../constants";
import type { RequestState } from "../hooks/useRequest";
import { formatDateTime, formatDateTimeWithSeconds } from "../lib/dates";
import { formatCount, formatPercent, NO_VALUE } from "../lib/format";
import { RequestBlock } from "./RequestBlock";

type IndicatorProps = { label: string; value: string; detail?: string; highlighted?: boolean };

function Indicator({ label, value, detail, highlighted = false }: IndicatorProps) {
  return (
    <div className="indicator">
      <dt>{label}</dt>
      <dd>
        <strong className={highlighted ? "highlighted" : undefined}>{value}</strong>
        {detail && <span className="muted">{detail}</span>}
      </dd>
    </div>
  );
}

function SummaryIndicators({ summary }: { summary: Summary }) {
  return (
    <>
      <Indicator label="Promedio" value={formatCount(summary.mean)} />
      <Indicator
        label="Máximo"
        value={formatCount(summary.maximum)}
        detail={summary.maximum_at ? formatDateTimeWithSeconds(summary.maximum_at) : undefined}
      />
    </>
  );
}

type IncidentIndicatorsProps = { incidents: Incident[]; isMonitored: boolean };

function IncidentIndicators({ incidents, isMonitored }: IncidentIndicatorsProps) {
  const worst = incidents.reduce<Incident | null>(
    (current, incident) => (current && current.drop_pct >= incident.drop_pct ? current : incident),
    null,
  );
  return (
    <>
      <Indicator label="Incidentes" value={isMonitored ? String(incidents.length) : NO_VALUE} />
      <Indicator
        label={TEXTS.worstDrop}
        value={worst ? `−${formatPercent(worst.drop_pct)}` : isMonitored ? "Ninguna" : NO_VALUE}
        detail={worst ? `bajo lo esperado, ${formatDateTime(worst.worst_at)}` : undefined}
        highlighted={worst !== null}
      />
    </>
  );
}

type Props = { summary: RequestState<Summary>; incidents: RequestState<Incident[]>; isMonitored: boolean };

export function Indicators({ summary, incidents, isMonitored }: Props) {
  return (
    <section className="indicators" aria-label="Indicadores">
      <dl><RequestBlock request={summary}>{(data) => <SummaryIndicators summary={data} />}</RequestBlock></dl>
      <dl>
        <RequestBlock request={incidents}>
          {(data) => <IncidentIndicators incidents={data} isMonitored={isMonitored} />}
        </RequestBlock>
      </dl>
    </section>
  );
}
