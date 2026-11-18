import assert from "node:assert/strict";
import { test } from "node:test";
import { formatUsd, totalsAddUp } from "./money.ts";

test("formats cents as US dollars", () => {
  assert.equal(formatUsd(0), "$0.00");
  assert.equal(formatUsd(5), "$0.05");
  assert.equal(formatUsd(1234), "$12.34");
  assert.equal(formatUsd(123456789), "$1,234,567.89");
});

test("totals add up when subtotal + tax + tip equals total", () => {
  assert.equal(
    totalsAddUp({ subtotalCents: 4210, taxCents: 347, tipCents: 800, totalCents: 5357 }),
    true,
  );
});

test("totals don't add up when off by even one cent", () => {
  assert.equal(
    totalsAddUp({ subtotalCents: 4210, taxCents: 347, tipCents: 800, totalCents: 5358 }),
    false,
  );
});

test("cents avoid the classic 0.1 + 0.2 floating-point bug", () => {
  assert.equal(
    totalsAddUp({ subtotalCents: 10, taxCents: 20, tipCents: 0, totalCents: 30 }),
    true,
  );
});
