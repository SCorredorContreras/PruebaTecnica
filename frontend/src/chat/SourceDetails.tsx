import type { ChatSource, JsonObject, JsonValue } from "../api/types";
import { formatDateTimeWithSeconds, formatDay } from "../lib/dates";
import { formatCount, formatPercent, NO_VALUE } from "../lib/format";

const TOOL_LABELS: Record<string, string> = {
  describe_range: "Resumen de un rango",
  compare_days: "Comparación de dos días",
  list_incidents: "Lista de incidentes",
  rank_periods: "Ranking por día u hora",
  get_coverage: "Cobertura de los datos",
};

// Solo se muestran los campos de esta lista. Falta el mínimo a propósito: sus ceros son arranques del monitoreo.
const FIELD_LABELS: Record<string, string> = {
  by: "Agrupado por",
  day_a: "Primer día",
  day_b: "Segundo día",
  start: "Inicio",
  end: "Fin",
  gap: "Hueco sin monitoreo",
  available_from: "Hay datos desde",
  available_to: "Hay datos hasta",
  count: "Mediciones",
  mean: "Promedio",
  median: "Mediana",
  maximum: "Máximo",
  maximum_at: "Fecha del máximo",
  expected_mean: "Promedio esperado",
  difference_pct: "Diferencia",
  common_minutes: "Minutos comparados",
  mean_a: "Promedio del primer día",
  mean_b: "Promedio del segundo día",
  incidents: "Incidentes",
  worst_at: "Peor momento",
  drop_pct: "Caída frente a lo esperado",
  duration_minutes: "Minutos de duración",
  periods: "Periodos, de mayor a menor (incompletos al final)",
  period: "Periodo",
  measured_minutes: "Minutos medidos",
  incomplete: "Medición incompleta",
  first: "Primer dato",
  last: "Último dato",
  gaps: "Huecos sin monitoreo",
};
const VALUE_LABELS: Record<string, string> = { day: "día", hour: "hora del día" };
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function formatScalar(key: string, value: string | number | boolean | null): string {
  if (value === null) return NO_VALUE;
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") return key.endsWith("_pct") ? formatPercent(value) : formatCount(value);
  if (DATE_TIME.test(value)) return formatDateTimeWithSeconds(value);
  if (DATE.test(value)) return formatDay(value);
  return VALUE_LABELS[value] ?? value;
}

function FieldValue({ name, value }: { name: string; value: JsonValue }) {
  if (Array.isArray(value)) {
    return (
      <ol>
        {value.map((item, index) => (
          <li key={index}><FieldValue name={name} value={item} /></li>
        ))}
      </ol>
    );
  }
  if (value !== null && typeof value === "object") return <Fields fields={value} />;
  return formatScalar(name, value);
}

function Fields({ fields }: { fields: JsonObject }) {
  // incomplete es null cuando no aplica (promedios por hora).
  const visible = Object.entries(fields).filter(
    ([key, value]) => key in FIELD_LABELS && !(key === "incomplete" && value === null),
  );
  return (
    <dl className="fields">
      {visible.map(([key, value]) => (
        <div key={key} className={value !== null && typeof value === "object" ? "nested" : undefined}>
          <dt>{FIELD_LABELS[key]}</dt>
          <dd><FieldValue name={key} value={value} /></dd>
        </div>
      ))}
    </dl>
  );
}

export function SourceDetails({ sources }: { sources: ChatSource[] }) {
  if (sources.length === 0) return <p className="source-empty muted">Respuesta sin consulta de datos</p>;
  return sources.map((source, index) => (
    <details key={index} className="source">
      <summary>Dato consultado: {TOOL_LABELS[source.tool] ?? source.tool}</summary>
      {/* start y end de la consulta se repiten como resultado en las listas, por eso van aparte. */}
      <Fields fields={source.arguments} />
      <Fields fields={source.result} />
    </details>
  ));
}
