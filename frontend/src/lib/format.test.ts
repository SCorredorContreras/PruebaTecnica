import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPercent, keepPercentTogether } from "./format.ts";

test("el número y el % no se separan", () => {
  assert.equal(formatPercent(70.6), "70,6\u00a0%");
  assert.equal(keepPercentTogether("un 70,6 % por debajo y un 4,5 % más"), "un 70,6\u00a0% por debajo y un 4,5\u00a0% más");
  assert.equal(keepPercentTogether("un 70,6% menos"), "un 70,6% menos");
});
