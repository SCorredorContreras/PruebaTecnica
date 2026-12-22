import type { TimeRange } from "../api/types";

type Props = {
  value: TimeRange;
  limits: TimeRange;
  error: string | null;
  isFullRange: boolean;
  onChange: (range: TimeRange) => void;
  onReset: () => void;
};

const ERROR_ID = "range-error";

export function RangeFilters({ value, limits, error, isFullRange, onChange, onReset }: Props) {
  const field = (label: string, name: keyof TimeRange) => (
    <label>
      {label}
      <input
        type="datetime-local"
        value={value[name]}
        min={limits.start}
        max={limits.end}
        aria-invalid={error !== null}
        aria-describedby={error ? ERROR_ID : undefined}
        onChange={(event) => onChange({ ...value, [name]: event.target.value })}
      />
    </label>
  );

  return (
    <section className="filters" aria-label="Filtros">
      {field("Desde", "start")}
      {field("Hasta", "end")}
      <button type="button" onClick={onReset} disabled={isFullRange && !error}>Todo el rango</button>
      {error && <p id={ERROR_ID} className="filters-error" role="alert">{error}</p>}
    </section>
  );
}
