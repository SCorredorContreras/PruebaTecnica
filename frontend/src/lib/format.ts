const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
const MILLION = 1_000_000;
const MINUTES_PER_HOUR = 60;

export const NO_VALUE = "Sin datos";

export const formatCount = (value: number | null) => (value === null ? NO_VALUE : integer.format(value));

export const formatPercent = (value: number) => `${decimal.format(value)} %`;

export const formatMillions = (value: number) => (value === 0 ? "0" : `${decimal.format(value / MILLION)} M`);

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ") || "0 min";
}
