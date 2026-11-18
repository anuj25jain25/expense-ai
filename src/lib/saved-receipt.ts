import { z } from "zod";
import { DEFAULT_CURRENCY, currencyCodeSchema } from "./currency.ts";
import { receiptSchema, type Receipt } from "./receipt.ts";

/** A receipt as stored in the browser: the read result plus an id and save time. */
export const savedReceiptSchema = receiptSchema.extend({
  id: z.string().min(1),
  savedAt: z.iso.datetime(),
  // Older saved receipts have no currency, or null ("unknown"). Neither states
  // a currency, so both load as USD.
  currency: z.preprocess(
    (value) => (value === undefined || value === null ? DEFAULT_CURRENCY : value),
    currencyCodeSchema,
  ),
});

export type SavedReceipt = z.infer<typeof savedReceiptSchema>;

export type StoredReceipts = {
  receipts: SavedReceipt[];
  /** How many stored entries were invalid and skipped. */
  skipped: number;
};

/**
 * Turns the raw localStorage string into receipts, newest first.
 * localStorage can hold anything (old versions, hand edits), so every entry
 * is validated and bad ones are skipped instead of crashing the page.
 */
export function parseStoredReceipts(raw: string | null): StoredReceipts {
  if (raw === null) return { receipts: [], skipped: 0 };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { receipts: [], skipped: 1 };
  }
  if (!Array.isArray(data)) return { receipts: [], skipped: 1 };

  const receipts: SavedReceipt[] = [];
  for (const entry of data) {
    const result = savedReceiptSchema.safeParse(entry);
    if (result.success) receipts.push(result.data);
  }
  return {
    receipts: sortNewestFirst(receipts),
    skipped: data.length - receipts.length,
  };
}

/** Most recently saved first. ISO timestamps sort correctly as text. */
export function sortNewestFirst(receipts: SavedReceipt[]): SavedReceipt[] {
  return [...receipts].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/**
 * Prepares receipts read together (e.g. two in one photo) for saving.
 * Each gets its own id, and save times 1 ms apart so that, newest first,
 * they still appear in the order they were on the receipt photo.
 */
export function makeSavedReceipts(receipts: Receipt[], now: Date): SavedReceipt[] {
  return receipts.map((receipt, index) => ({
    ...receipt,
    id: makeReceiptId(),
    savedAt: new Date(now.getTime() - index).toISOString(),
  }));
}

/**
 * A unique id. `crypto.randomUUID` only exists on https or localhost,
 * so testing on a phone over the local network needs the fallback.
 */
export function makeReceiptId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
