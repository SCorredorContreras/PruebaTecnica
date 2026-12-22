import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dayRange,
  dayTicks,
  formatDateTime,
  fromEpoch,
  hourTicks,
  listDays,
  listMidnights,
  overlaps,
  toEpoch,
} from "./dates.ts";

const inRange = (list: (first: number, last: number) => number[], first: string, last: string) =>
  list(toEpoch(first), toEpoch(last)).map((epoch) => fromEpoch(epoch).slice(5, 16));

test("las fechas no se desplazan por la zona horaria", () => {
  assert.equal(formatDateTime("2026-02-10T00:05:00"), "10 feb, 00:05");
  assert.equal(fromEpoch(toEpoch("2026-02-10T23:59:00")), "2026-02-10T23:59:00");
});

test("un incidente cuenta si toca el rango, bordes incluidos", () => {
  const incident = { start: "2026-02-08T18:32:00", end: "2026-02-08T18:39:00" };
  assert.equal(overlaps(incident, dayRange(incident.start)), true);
  assert.equal(overlaps(incident, { start: "2026-02-08T18:39", end: "2026-02-08T20:00" }), true);
  assert.equal(overlaps(incident, { start: "2026-02-08T10:00", end: "2026-02-08T18:32" }), true);
  assert.equal(overlaps(incident, { start: "2026-02-08T18:40", end: "2026-02-08T20:00" }), false);
});

test("con un solo día, el eje marca horas redondas", () => {
  const day = ["2026-02-08T00:00:00", "2026-02-08T23:59:00"] as const;
  assert.deepEqual(inRange(hourTicks, ...day).map((tick) => tick.slice(6)), [
    "00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00",
  ]);
  assert.deepEqual(inRange(listMidnights, ...day), []);
});

test("con varios días, cada marca va al mediodía de su día", () => {
  const range = ["2026-02-09T06:00:00", "2026-02-11T15:00:00"] as const;
  assert.deepEqual(inRange(dayTicks, ...range), ["02-09T12:00", "02-10T12:00", "02-11T12:00"]);
  assert.deepEqual(inRange(listMidnights, ...range), ["02-10T00:00", "02-11T00:00"]);
});

test("un día sin mediodía visible se marca en el centro de lo que se ve", () => {
  assert.deepEqual(inRange(dayTicks, "2026-02-08T20:00:00", "2026-02-09T04:00:00"), ["02-08T22:00", "02-09T02:00"]);
});

test("los días salen de la cobertura, con el último aunque esté incompleto", () => {
  const days = listDays("2026-02-01T06:11:20", "2026-02-11T15:00:00");
  assert.equal(days.length, 11);
  assert.deepEqual([days[0], days[10]], ["2026-02-01", "2026-02-11"]);
});
