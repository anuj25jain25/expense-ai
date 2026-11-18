import { z } from "zod";
import { currencyCodeSchema, normalizeCurrency } from "./currency.ts";
import { totalsAddUp } from "./money.ts";
import { isValidIsoDate } from "./receipt-date.ts";

export const CATEGORIES = [
  "Dining",
  "Groceries",
  "Gas",
  "Utilities",
  "Shopping",
  "Subscriptions",
  "Travel",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

/**
 * One receipt as Claude reports it.
 * Amounts are the printed number x 100 as a whole number ($12.34 -> 1234),
 * in the receipt's own currency. We never convert between currencies.
 */
const extractedReceiptSchema = z.object({
  merchant: z.string().describe("Store or business name as printed."),
  date: z
    .string()
    .nullable()
    .describe("Purchase date as YYYY-MM-DD, or null if not printed."),
  currency: z
    .string()
    .nullable()
    .describe(
      "ISO 4217 code of the currency the receipt is in (e.g. USD, CAD, EUR). USD unless the receipt shows a different currency.",
    ),
  subtotal_cents: z.int().describe("Subtotal before tax and tip, x 100."),
  tax_cents: z.int().describe("Total tax x 100. 0 if none."),
  tip_cents: z.int().describe("Tip or gratuity x 100. 0 if none."),
  total_cents: z.int().describe("Final amount paid x 100."),
  category: z.enum(CATEGORIES).describe("Best-fitting spending category."),
});

/**
 * The shape Claude must reply with (structured outputs enforce it):
 * every separate receipt in the file. An empty list means "not a receipt".
 */
export const extractionSchema = z.object({
  receipts: z
    .array(extractedReceiptSchema)
    .describe(
      "One entry per separate purchase receipt in the file, in reading order. Empty if there are none.",
    ),
});

export type ExtractedReceipt = z.infer<typeof extractedReceiptSchema>;
export type Extraction = z.infer<typeof extractionSchema>;

/** What the server sends to the browser after a successful read. */
export const receiptSchema = z.object({
  merchant: z.string().min(1),
  date: z.string().refine(isValidIsoDate).nullable(),
  /** ISO code like "USD" or "CAD". USD when the receipt doesn't state one. */
  currency: currencyCodeSchema,
  /** Amounts are x 100, in `currency`. Not converted. */
  subtotalCents: z.int().nonnegative(),
  taxCents: z.int().nonnegative(),
  tipCents: z.int().nonnegative(),
  totalCents: z.int().nonnegative(),
  category: z.enum(CATEGORIES),
  /** False when subtotal + tax + tip doesn't equal the total. */
  totalsAddUp: z.boolean(),
});

export type Receipt = z.infer<typeof receiptSchema>;

/** What the server sends after a successful read: one or more receipts. */
export const readReplySchema = z.object({
  receipts: z.array(receiptSchema).min(1),
  /** Receipts Claude saw but that didn't pass our checks, so weren't returned. */
  unreadableCount: z.int().nonnegative(),
});

export type ReadReply = z.infer<typeof readReplySchema>;

export type ExtractionCheck =
  | { ok: true; reply: ReadReply }
  | { ok: false; message: string };

export const NOT_A_RECEIPT_MESSAGE =
  "This doesn't look like a receipt. Try a clear photo of the whole receipt.";

/**
 * Treats Claude's reply as untrusted: checks every receipt before we show it.
 * Receipts that fail are counted, never patched up with made-up numbers.
 * A total that doesn't add up is flagged for the user, not hidden.
 */
export function checkExtraction(extraction: Extraction): ExtractionCheck {
  if (extraction.receipts.length === 0) {
    return { ok: false, message: NOT_A_RECEIPT_MESSAGE };
  }

  const receipts: Receipt[] = [];
  for (const extracted of extraction.receipts) {
    const receipt = checkOneReceipt(extracted);
    if (receipt) receipts.push(receipt);
  }

  if (receipts.length === 0) {
    return {
      ok: false,
      message: "The receipt couldn't be read clearly. Try a sharper, well-lit photo.",
    };
  }
  return {
    ok: true,
    reply: { receipts, unreadableCount: extraction.receipts.length - receipts.length },
  };
}

/** Validates one receipt from Claude. Returns null if it doesn't make sense. */
function checkOneReceipt(extraction: ExtractedReceipt): Receipt | null {
  const result = receiptSchema.safeParse({
    merchant: extraction.merchant.trim(),
    // An unreadable or impossible date is dropped rather than shown wrong.
    date:
      extraction.date && isValidIsoDate(extraction.date)
        ? extraction.date
        : null,
    // No currency stated on the receipt means USD.
    currency: normalizeCurrency(extraction.currency),
    subtotalCents: extraction.subtotal_cents,
    taxCents: extraction.tax_cents,
    tipCents: extraction.tip_cents,
    totalCents: extraction.total_cents,
    category: extraction.category,
    totalsAddUp: totalsAddUp({
      subtotalCents: extraction.subtotal_cents,
      taxCents: extraction.tax_cents,
      tipCents: extraction.tip_cents,
      totalCents: extraction.total_cents,
    }),
  });

  return result.success ? result.data : null;
}

/** Heading for a read result: "I found 2 receipts in this photo" when there are several. */
export function foundReceiptsHeading(count: number, isPdf: boolean): string | null {
  if (count < 2) return null;
  return `I found ${count} receipts in this ${isPdf ? "PDF" : "photo"}`;
}

/** Error replies from the server always look like this. */
export const errorReplySchema = z.object({ error: z.string() });
