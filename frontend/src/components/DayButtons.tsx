import type { TimeRange } from "../api/types";
import { TEXTS } from "../constants";
import { dayRange, formatDay } from "../lib/dates";

type Props = { days: string[]; range: TimeRange | null; onShowAll: () => void; onShowDay: (day: string) => void };

function isShowing(day: string, range: TimeRange | null): boolean {
  const { start, end } = dayRange(day);
  return range?.start === start && range.end === end;
}

export function DayButtons({ days, range, onShowAll, onShowDay }: Props) {
  return (
    <div className="toggles day-buttons" role="group" aria-label="Días">
      <button type="button" aria-pressed={range === null} onClick={onShowAll}>{TEXTS.allDays}</button>
      {days.map((day) => (
        <button key={day} type="button" aria-pressed={isShowing(day, range)} onClick={() => onShowDay(day)}>
          {formatDay(day)}
        </button>
      ))}
    </div>
  );
}
