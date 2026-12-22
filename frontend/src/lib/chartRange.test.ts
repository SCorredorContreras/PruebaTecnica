import assert from "node:assert/strict";
import { test } from "node:test";
import type { ChatSource, JsonObject } from "../api/types";
import { findChartRange } from "./chartRange.ts";

const describe = (start: string, end: string, status = "ok"): ChatSource => ({
  tool: "describe_range",
  arguments: { start, end },
  result: { status },
});
const listIncidents = (...incidents: JsonObject[]): ChatSource => ({
  tool: "list_incidents",
  arguments: {},
  result: { status: "ok", incidents },
});
const FEB_8 = { start: "2026-02-08T18:32:00", drop_pct: 55.4 };
const FEB_10 = { start: "2026-02-10T15:27:00", drop_pct: 70.6 };
const FEB_10_DAY = { start: "2026-02-10T00:00", end: "2026-02-10T23:59" };

test("describe_range usa el rango consultado", () => {
  assert.deepEqual(findChartRange([describe("2026-02-05T08:00:00", "2026-02-06T23:59:59")]), {
    start: "2026-02-05T08:00",
    end: "2026-02-06T23:59",
  });
  assert.deepEqual(findChartRange([describe("2026-02-05", "2026-02-06 12:30:00")]), {
    start: "2026-02-05T00:00",
    end: "2026-02-06T12:30",
  });
});

test("un solo instante se amplía al día completo", () => {
  assert.deepEqual(findChartRange([describe("2026-02-10T16:00:00", "2026-02-10T16:00:00")]), FEB_10_DAY);
});

test("list_incidents usa el día del incidente con mayor caída, en cualquier orden", () => {
  assert.deepEqual(findChartRange([listIncidents(FEB_8, FEB_10)]), FEB_10_DAY);
  assert.deepEqual(findChartRange([listIncidents(FEB_10, FEB_8)]), FEB_10_DAY);
});

test("sin fuentes útiles no hay rango", () => {
  assert.equal(findChartRange([]), null);
  assert.equal(findChartRange([listIncidents()]), null);
  assert.equal(findChartRange([describe("2026-02-05T03:00:00", "2026-02-05T03:00:00", "no_data")]), null);
  assert.equal(findChartRange([{ tool: "rank_periods", arguments: { by: "day" }, result: { status: "ok" } }]), null);
});

test("con varias fuentes gana la última que sirva", () => {
  const sources = [
    describe("2026-02-05T08:00:00", "2026-02-05T09:00:00"),
    listIncidents(FEB_10),
    describe("2026-02-05T03:00:00", "2026-02-05T04:00:00", "no_data"),
  ];
  assert.deepEqual(findChartRange(sources), FEB_10_DAY);
});
