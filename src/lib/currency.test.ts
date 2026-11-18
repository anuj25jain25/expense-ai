import assert from "node:assert/strict";
import { test } from "node:test";
import { isUsd, normalizeCurrency } from "./currency.ts";
import { formatMoney } from "./money.ts";

test("normalizes valid ISO codes", () => {
  assert.equal(normalizeCurrency("USD"), "USD");
  assert.equal(normalizeCurrency("cad"), "CAD");
  assert.equal(normalizeCurrency("  gbp "), "GBP");
});

test("no currency stated on the receipt means USD", () => {
  for (const value of [null, "", "   ", "$"]) {
    assert.equal(normalizeCurrency(value), "USD", `"${value}" should become USD`);
  }
});

test("only USD counts toward the USD totals", () => {
  assert.equal(isUsd({ currency: "USD" }), true);
  assert.equal(isUsd({ currency: "CAD" }), false);
});

test("formats amounts in their own currency, never converted", () => {
  assert.equal(formatMoney(1469, "USD"), "$14.69");
  assert.equal(formatMoney(1469, "CAD"), "CA$14.69");
  assert.equal(formatMoney(1469, "EUR"), "€14.69");
  assert.equal(formatMoney(123456, "GBP"), "£1,234.56");
});
