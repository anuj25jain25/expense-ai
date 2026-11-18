import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMonthName, localMonthKey, summarizeMonth } from "./month-summary.ts";
import type { Category } from "./receipt.ts";
import type { SavedReceipt } from "./saved-receipt.ts";

let nextId = 0;
function makeReceipt(
  category: Category,
  totalCents: number,
  date: string | null,
  savedAt = "2026-11-15T12:00:00.000Z",
  currency = "USD",
): SavedReceipt {
  nextId += 1;
  return {
    id: String(nextId),
    savedAt,
    merchant: "Store",
    date,
    currency,
    subtotalCents: totalCents,
    taxCents: 0,
    tipCents: 0,
    totalCents,
    category,
    totalsAddUp: true,
  };
}

// Mid-month, mid-day: safe in any time zone.
const NOW = new Date(2026, 10, 17, 12, 0, 0);

test("totals only this month's receipts, by category, biggest first", () => {
  const receipts = [
    makeReceipt("Dining", 2550, "2026-11-02"),
    makeReceipt("Groceries", 8999, "2026-11-10"),
    makeReceipt("Dining", 1200, "2026-11-12"),
    makeReceipt("Gas", 4000, "2026-10-31"), // last month
    makeReceipt("Travel", 30000, "2025-11-05"), // same month, last year
  ];
  const summary = summarizeMonth(receipts, NOW);

  assert.equal(summary.monthKey, "2026-11");
  assert.equal(summary.totalCents, 2550 + 8999 + 1200);
  assert.deepEqual(summary.byCategory, [
    { category: "Groceries", totalCents: 8999, count: 1 },
    { category: "Dining", totalCents: 3750, count: 2 },
  ]);
  assert.equal(summary.receipts.length, 3);
});

test("an undated receipt counts in the month it was saved", () => {
  const receipts = [
    makeReceipt("Shopping", 1500, null, "2026-11-14T15:00:00.000Z"),
    makeReceipt("Shopping", 900, null, "2026-09-14T15:00:00.000Z"),
  ];
  const summary = summarizeMonth(receipts, NOW);
  assert.equal(summary.totalCents, 1500);
});

test("an empty month has a zero total and no bars", () => {
  const summary = summarizeMonth([makeReceipt("Gas", 4000, "2026-10-01")], NOW);
  assert.equal(summary.totalCents, 0);
  assert.deepEqual(summary.byCategory, []);
});

test("$0 receipts are listed but don't create an empty bar", () => {
  const summary = summarizeMonth([makeReceipt("Subscriptions", 0, "2026-11-01")], NOW);
  assert.equal(summary.receipts.length, 1);
  assert.deepEqual(summary.byCategory, []);
});

test("ties are ordered by name so bars don't jump around", () => {
  const summary = summarizeMonth(
    [makeReceipt("Utilities", 500, "2026-11-01"), makeReceipt("Gas", 500, "2026-11-01")],
    NOW,
  );
  assert.deepEqual(
    summary.byCategory.map((entry) => entry.category),
    ["Gas", "Utilities"],
  );
});

test("month helpers", () => {
  assert.equal(localMonthKey(new Date(2026, 0, 5)), "2026-01");
  assert.equal(formatMonthName(NOW), "November");
});

test("leaves non-USD receipts out of the USD totals", () => {
  const receipts = [
    makeReceipt("Dining", 2000, "2026-11-05"),
    makeReceipt("Dining", 1469, "2026-11-06", undefined, "CAD"),
    makeReceipt("Travel", 50000, "2026-11-07", undefined, "EUR"),
    makeReceipt("Gas", 3000, "2026-11-08", undefined, "MXN"),
  ];
  const summary = summarizeMonth(receipts, NOW);

  assert.equal(summary.totalCents, 2000);
  assert.equal(summary.usdCount, 1);
  assert.equal(summary.excludedCount, 3);
  // Only USD spending gets a bar: no Travel or Gas bar, and Dining is USD-only.
  assert.deepEqual(summary.byCategory, [{ category: "Dining", totalCents: 2000, count: 1 }]);
  // The list still shows every receipt from this month.
  assert.equal(summary.receipts.length, 4);
});

test("a month with only foreign receipts has a $0 USD total and no bars", () => {
  const summary = summarizeMonth(
    [makeReceipt("Dining", 1469, "2026-11-06", undefined, "CAD")],
    NOW,
  );
  assert.equal(summary.totalCents, 0);
  assert.equal(summary.excludedCount, 1);
  assert.deepEqual(summary.byCategory, []);
});
