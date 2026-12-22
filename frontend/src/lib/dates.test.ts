import assert from "node:assert/strict";
import { test } from "node:test";
import { dayRange, formatDateTime, formatTick, fromEpoch, overlaps, timeTicks, toEpoch } from "./dates.ts";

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

test("las marcas del eje caen en horas redondas", () => {
  const ticks = timeTicks(toEpoch("2026-02-08T00:00:00"), toEpoch("2026-02-08T23:59:00")).map(formatTick);
  assert.deepEqual(ticks, ["8 feb", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"]);
});
