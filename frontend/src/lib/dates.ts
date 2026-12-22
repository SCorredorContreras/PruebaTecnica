// Las fechas llegan sin zona, en hora de Colombia, y se muestran tal cual.
// Solo el eje de la gráfica las pasa a número, leyéndolas como UTC para que nada se desplace.

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TICK_STEPS = [MINUTE, 5 * MINUTE, 15 * MINUTE, 30 * MINUTE, HOUR, 3 * HOUR];
const MAX_TICKS = 12;
const INPUT_LENGTH = "2026-02-10T15:27".length;

export const formatDay = (timestamp: string) =>
  `${Number(timestamp.slice(8, 10))} ${MONTHS[Number(timestamp.slice(5, 7)) - 1]}`;

export const formatTime = (timestamp: string) => timestamp.slice(11, 16);

export const formatDateTime = (timestamp: string) => `${formatDay(timestamp)}, ${formatTime(timestamp)}`;

export const formatDateTimeWithSeconds = (timestamp: string) =>
  `${formatDay(timestamp)}, ${timestamp.slice(11, 19)}`;

/** Valor para <input type="datetime-local">, con precisión de minutos. */
export const toInputValue = (timestamp: string) => timestamp.slice(0, INPUT_LENGTH);

export function dayRange(timestamp: string) {
  const day = timestamp.slice(0, 10);
  return { start: `${day}T00:00`, end: `${day}T23:59` };
}

export function overlaps(item: { start: string; end: string }, range: { start: string; end: string }): boolean {
  return toInputValue(item.start) <= toInputValue(range.end) && toInputValue(item.end) >= toInputValue(range.start);
}

export function findRangeError({ start, end }: { start: string; end: string }): string | null {
  if (!start || !end) return "Completa las dos fechas.";
  return start > end ? "«Desde» debe ser anterior a «Hasta»." : null;
}

export const toEpoch = (timestamp: string) => Date.parse(`${timestamp}Z`);

export const fromEpoch = (epoch: number) => new Date(epoch).toISOString().slice(0, 19);

/** Días "2026-02-01" entre dos fechas, ambos incluidos. */
export function listDays(first: string, last: string): string[] {
  const days = [];
  for (let day = startOfDay(toEpoch(first)); day <= toEpoch(last); day += DAY) days.push(fromEpoch(day).slice(0, 10));
  return days;
}

const startOfDay = (epoch: number) => Math.floor(epoch / DAY) * DAY;

/** Medianoches dentro del rango, sin contar los bordes. Vacío si el rango es de un solo día. */
export function listMidnights(first: number, last: number): number[] {
  const midnights = [];
  for (let midnight = startOfDay(first) + DAY; midnight < last; midnight += DAY) midnights.push(midnight);
  return midnights;
}

/** Una marca por día, a las 12:00; si el rango no llega al mediodía, en el centro de lo que se ve del día. */
export function dayTicks(first: number, last: number): number[] {
  const edges = [first, ...listMidnights(first, last), last];
  return edges.slice(1).map((end, index) => {
    const start = edges[index];
    const noon = startOfDay(start) + DAY / 2;
    return noon >= start && noon <= end ? noon : (start + end) / 2;
  });
}

/** Marcas en horas redondas, para rangos de un solo día. */
export function hourTicks(first: number, last: number): number[] {
  const step = TICK_STEPS.find((candidate) => (last - first) / candidate <= MAX_TICKS) ?? 3 * HOUR;
  const ticks = [];
  for (let tick = Math.ceil(first / step) * step; tick <= last; tick += step) ticks.push(tick);
  return ticks;
}
