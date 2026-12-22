const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });
const MILLION = 1_000_000;
const MINUTES_PER_HOUR = 60;

export const NO_VALUE = "Sin datos";

export const formatCount = (value: number | null) => (value === null ? NO_VALUE : integer.format(value));

const NO_BREAK_SPACE = "\u00a0";

/** Evita que el "%" quede solo en la línea siguiente. */
export const keepPercentTogether = (text: string) => text.replace(/(\d)\s+%/g, `$1${NO_BREAK_SPACE}%`);

export const formatPercent = (value: number) => keepPercentTogether(`${decimal.format(value)} %`);

export const formatMillions = (value: number) => (value === 0 ? "0" : `${decimal.format(value / MILLION)} M`);

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ") || "0 min";
}
