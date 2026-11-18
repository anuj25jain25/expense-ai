import assert from "node:assert/strict";
import { test } from "node:test";
import {
  makeSavedReceipts,
  parseStoredReceipts,
  sortNewestFirst,
  type SavedReceipt,
} from "./saved-receipt.ts";

function makeSaved(id: string, savedAt: string): SavedReceipt {
  return {
    id,
    savedAt,
    merchant: "Target",
    date: "2026-11-10",
    currency: "USD",
    subtotalCents: 1000,
    taxCents: 83,
    tipCents: 0,
    totalCents: 1083,
    category: "Shopping",
    totalsAddUp: true,
  };
}

test("nothing stored means an empty list", () => {
  assert.deepEqual(parseStoredReceipts(null), { receipts: [], skipped: 0 });
});

test("returns receipts newest saved first", () => {
  const older = makeSaved("a", "2026-11-01T10:00:00.000Z");
  const newer = makeSaved("b", "2026-11-15T10:00:00.000Z");
  const { receipts } = parseStoredReceipts(JSON.stringify([older, newer]));
  assert.deepEqual(
    receipts.map((receipt) => receipt.id),
    ["b", "a"],
  );
});

test("skips invalid entries but keeps the good ones", () => {
  const good = makeSaved("a", "2026-11-01T10:00:00.000Z");
  const raw = JSON.stringify([
    good,
    { ...good, id: "b", totalCents: -5 },
    { ...good, id: "c", category: "Pets" },
    "not a receipt",
  ]);
  const result = parseStoredReceipts(raw);
  assert.deepEqual(result.receipts, [good]);
  assert.equal(result.skipped, 3);
});

test("survives corrupted storage", () => {
  assert.deepEqual(parseStoredReceipts("{not json"), { receipts: [], skipped: 1 });
  assert.deepEqual(parseStoredReceipts('{"a":1}'), { receipts: [], skipped: 1 });
});

test("receipts saved before currency existed load as USD", () => {
  const legacy: Record<string, unknown> = { ...makeSaved("old", "2026-11-01T10:00:00.000Z") };
  delete legacy.currency;
  const result = parseStoredReceipts(JSON.stringify([legacy]));
  assert.equal(result.skipped, 0);
  assert.equal(result.receipts[0]?.currency, "USD");
});

test("receipts saved as currency unknown (null) load as USD", () => {
  const stored = { ...makeSaved("unknown", "2026-11-01T10:00:00.000Z"), currency: null };
  const result = parseStoredReceipts(JSON.stringify([stored]));
  assert.equal(result.skipped, 0);
  assert.equal(result.receipts[0]?.currency, "USD");
});

test("a saved CAD receipt stays CAD", () => {
  const stored = { ...makeSaved("cad", "2026-11-01T10:00:00.000Z"), currency: "CAD" };
  assert.equal(parseStoredReceipts(JSON.stringify([stored])).receipts[0]?.currency, "CAD");
});

test("skips a stored receipt with a malformed currency", () => {
  const bad = { ...makeSaved("x", "2026-11-01T10:00:00.000Z"), currency: "dollars" };
  assert.equal(parseStoredReceipts(JSON.stringify([bad])).skipped, 1);
});

test("receipts read together get their own ids and keep photo order, newest first", () => {
  const base = makeSaved("unused", "2026-11-01T10:00:00.000Z");
  const parking = { ...base, merchant: "City Parking", totalCents: 1800 };
  const pizza = { ...base, merchant: "Pizza Corner", totalCents: 1574 };
  const saved = makeSavedReceipts([parking, pizza], new Date("2026-11-17T09:00:00.000Z"));

  assert.equal(saved.length, 2);
  assert.notEqual(saved[0]?.id, saved[1]?.id);
  // Both are newer than an older receipt, and parking stays above pizza.
  const older = makeSaved("older", "2026-11-10T10:00:00.000Z");
  assert.deepEqual(
    sortNewestFirst([older, ...saved]).map((receipt) => receipt.merchant),
    ["City Parking", "Pizza Corner", "Target"],
  );
});
