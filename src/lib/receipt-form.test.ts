import assert from "node:assert/strict";
import { test } from "node:test";
import { centsToDollarInput, parseDollarsToCents } from "./money.ts";
import { parseReceiptForm, toFormValues, type ReceiptFormValues } from "./receipt-form.ts";
import type { Receipt } from "./receipt.ts";

test("parses typed dollar amounts into cents", () => {
  assert.equal(parseDollarsToCents("12.34"), 1234);
  assert.equal(parseDollarsToCents("$1,234.5"), 123450);
  assert.equal(parseDollarsToCents(" 7 "), 700);
  assert.equal(parseDollarsToCents(".99"), 99);
  assert.equal(parseDollarsToCents("0.1"), 10);
});

test("rejects amounts that aren't plain dollars and cents", () => {
  for (const input of ["", ".", "-5", "12.345", "abc", "1e3", "12.3.4"]) {
    assert.equal(parseDollarsToCents(input), null, `"${input}" should be rejected`);
  }
});

test("cents round-trip through the input format", () => {
  for (const cents of [0, 5, 99, 100, 1234, 123456]) {
    assert.equal(parseDollarsToCents(centsToDollarInput(cents)), cents);
  }
  assert.equal(centsToDollarInput(1205), "12.05");
});

const receipt: Receipt = {
  merchant: "Shell",
  date: "2026-11-03",
  currency: "USD",
  subtotalCents: 4500,
  taxCents: 0,
  tipCents: 0,
  totalCents: 4500,
  category: "Gas",
  totalsAddUp: true,
};

test("an unchanged form gives back the same receipt", () => {
  assert.deepEqual(parseReceiptForm(toFormValues(receipt)), { ok: true, receipt });
});

test("edits are applied and the totals check is recalculated", () => {
  const values: ReceiptFormValues = { ...toFormValues(receipt), tip: "2.00" };
  const result = parseReceiptForm(values);
  assert.equal(result.ok && result.receipt.tipCents, 200);
  assert.equal(result.ok && result.receipt.totalsAddUp, false);
});

test("a blank date is allowed and saved as no date", () => {
  const result = parseReceiptForm({ ...toFormValues(receipt), date: "" });
  assert.equal(result.ok && result.receipt.date, null);
});

test("reports a clear message for each bad field", () => {
  const result = parseReceiptForm({
    ...toFormValues(receipt),
    merchant: "  ",
    date: "2026-02-30",
    category: "Pets",
    total: "abc",
  });
  assert.deepEqual(result, {
    ok: false,
    errors: {
      merchant: "Enter the store name.",
      date: "Enter a real date.",
      category: "Pick a category.",
      total: "Enter an amount like 12.34.",
    },
  });
});

test("a blank currency in the form means USD", () => {
  const result = parseReceiptForm({ ...toFormValues(receipt), currency: "  " });
  assert.equal(result.ok && result.receipt.currency, "USD");
});

test("a mistyped currency is an error, not quietly USD", () => {
  const result = parseReceiptForm({ ...toFormValues(receipt), currency: "CA" });
  assert.deepEqual(result, {
    ok: false,
    errors: { currency: "Enter a 3-letter currency code like USD or CAD." },
  });
});

test("setting the currency in the form uppercases it and keeps amounts as typed", () => {
  const result = parseReceiptForm({ ...toFormValues(receipt), currency: "cad", total: "14.69" });
  assert.equal(result.ok && result.receipt.currency, "CAD");
  assert.equal(result.ok && result.receipt.totalCents, 1469);
});
