import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NOT_A_RECEIPT_MESSAGE,
  checkExtraction,
  foundReceiptsHeading,
  type ExtractedReceipt,
  type ExtractionCheck,
  type Receipt,
} from "./receipt.ts";
import { formatReceiptDate, isValidIsoDate } from "./receipt-date.ts";

const goodExtraction: ExtractedReceipt = {
  merchant: "  Joe's Diner ",
  date: "2026-11-12",
  currency: "USD",
  subtotal_cents: 4210,
  tax_cents: 347,
  tip_cents: 800,
  total_cents: 5357,
  category: "Dining",
};

/** Checks a reply from Claude that contains exactly one receipt. */
function checkOne(extracted: ExtractedReceipt): ExtractionCheck {
  return checkExtraction({ receipts: [extracted] });
}

/** The first receipt of a successful check, or fails the test. */
function firstReceipt(result: ExtractionCheck): Receipt {
  assert.equal(result.ok, true, "expected the check to pass");
  const receipt = result.ok ? result.reply.receipts[0] : undefined;
  assert.ok(receipt);
  return receipt;
}

test("accepts a clean receipt and trims the merchant name", () => {
  assert.deepEqual(checkOne(goodExtraction), {
    ok: true,
    reply: {
      receipts: [
        {
          merchant: "Joe's Diner",
          date: "2026-11-12",
          currency: "USD",
          subtotalCents: 4210,
          taxCents: 347,
          tipCents: 800,
          totalCents: 5357,
          category: "Dining",
          totalsAddUp: true,
        },
      ],
      unreadableCount: 0,
    },
  });
});

test("flags totals that don't add up instead of hiding them", () => {
  const receipt = firstReceipt(checkOne({ ...goodExtraction, total_cents: 6000 }));
  assert.equal(receipt.totalsAddUp, false);
});

test("rejects negative amounts", () => {
  assert.equal(checkOne({ ...goodExtraction, tax_cents: -5 }).ok, false);
});

test("rejects an empty merchant name", () => {
  assert.equal(checkOne({ ...goodExtraction, merchant: "   " }).ok, false);
});

test("drops an impossible date rather than showing it", () => {
  const receipt = firstReceipt(checkOne({ ...goodExtraction, date: "2026-02-30" }));
  assert.equal(receipt.date, null);
});

test("validates and formats dates the US way", () => {
  assert.equal(isValidIsoDate("2026-11-12"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("11/12/2026"), false);
  assert.equal(formatReceiptDate("2026-11-12"), "Nov 12, 2026");
  assert.equal(formatReceiptDate("2026-01-01"), "Jan 1, 2026");
});

// --- Currency: read from the receipt, never assumed ---

test("keeps a Canadian receipt in CAD without converting the amounts", () => {
  // The reported bug: CAD $14.69 with 13% HST.
  const receipt = firstReceipt(
    checkOne({
      ...goodExtraction,
      merchant: "Tim Hortons",
      currency: "CAD",
      subtotal_cents: 1300,
      tax_cents: 169,
      tip_cents: 0,
      total_cents: 1469,
      category: "Dining",
    }),
  );
  assert.equal(receipt.currency, "CAD");
  assert.equal(receipt.totalCents, 1469);
  assert.equal(receipt.totalsAddUp, true);
});

test("cleans up a lowercase or padded currency code", () => {
  assert.equal(firstReceipt(checkOne({ ...goodExtraction, currency: " cad " })).currency, "CAD");
});

test("a receipt that doesn't state its currency is treated as USD", () => {
  for (const currency of [null, "", "$"]) {
    const receipt = firstReceipt(checkOne({ ...goodExtraction, currency }));
    assert.equal(receipt.currency, "USD", `"${currency}" should become USD`);
  }
});



// --- Several receipts in one photo ---

const parking: ExtractedReceipt = {
  merchant: "City Parking",
  date: "2026-11-14",
  currency: "USD",
  subtotal_cents: 1800,
  tax_cents: 0,
  tip_cents: 0,
  total_cents: 1800,
  category: "Travel",
};

const pizza: ExtractedReceipt = {
  merchant: "Pizza Corner",
  date: "2026-11-14",
  currency: "USD",
  subtotal_cents: 1454,
  tax_cents: 120,
  tip_cents: 0,
  total_cents: 1574,
  category: "Dining",
};

test("keeps both receipts from one photo, in order (the reported bug)", () => {
  const result = checkExtraction({ receipts: [parking, pizza] });
  assert.equal(result.ok, true);
  const receipts = result.ok ? result.reply.receipts : [];
  assert.deepEqual(
    receipts.map((receipt) => [receipt.merchant, receipt.totalCents]),
    [
      ["City Parking", 1800],
      ["Pizza Corner", 1574],
    ],
  );
  assert.equal(result.ok && result.reply.unreadableCount, 0);
});

test("no receipts (like a menu) is 'not a receipt', with no invented numbers", () => {
  assert.deepEqual(checkExtraction({ receipts: [] }), {
    ok: false,
    message: NOT_A_RECEIPT_MESSAGE,
  });
  assert.match(NOT_A_RECEIPT_MESSAGE, /^This doesn't look like a receipt/);
});

test("keeps the good receipts and counts the one that failed checks", () => {
  const broken: ExtractedReceipt = { ...pizza, merchant: "", total_cents: -1 };
  const result = checkExtraction({ receipts: [parking, broken] });
  assert.equal(result.ok, true);
  assert.deepEqual(
    result.ok ? result.reply.receipts.map((receipt) => receipt.merchant) : [],
    ["City Parking"],
  );
  assert.equal(result.ok && result.reply.unreadableCount, 1);
});

test("fails clearly when every receipt in the file fails checks", () => {
  const result = checkExtraction({ receipts: [{ ...parking, merchant: " " }] });
  assert.equal(result.ok, false);
  assert.match(result.ok ? "" : result.message, /couldn't be read clearly/);
});

test("each receipt keeps its own currency", () => {
  const result = checkExtraction({ receipts: [parking, { ...pizza, currency: "CAD" }] });
  assert.deepEqual(
    result.ok ? result.reply.receipts.map((receipt) => receipt.currency) : [],
    ["USD", "CAD"],
  );
});

test("the 'I found N receipts' heading only shows for 2 or more", () => {
  assert.equal(foundReceiptsHeading(1, false), null);
  assert.equal(foundReceiptsHeading(2, false), "I found 2 receipts in this photo");
  assert.equal(foundReceiptsHeading(3, true), "I found 3 receipts in this PDF");
});

test("two receipts with no currency stated are both USD", () => {
  const result = checkExtraction({
    receipts: [
      { ...parking, currency: null },
      { ...pizza, currency: null },
    ],
  });
  assert.deepEqual(
    result.ok ? result.reply.receipts.map((receipt) => receipt.currency) : [],
    ["USD", "USD"],
  );
});
