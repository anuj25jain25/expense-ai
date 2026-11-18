import { z } from "zod";

/** An ISO 4217 currency code like "USD" or "CAD": exactly three capital letters. */
export const currencyCodeSchema = z.string().regex(/^[A-Z]{3}$/);

/** The app's rule: a receipt that doesn't state its currency is in USD. */
export const DEFAULT_CURRENCY = "USD";

/**
 * Cleans up a currency code from Claude: trims and uppercases it.
 * Anything that isn't a three-letter code (missing, blank, "$") means the
 * receipt didn't state a currency, so it becomes USD.
 */
export function normalizeCurrency(value: string | null): string {
  const code = (value ?? "").trim().toUpperCase();
  return currencyCodeSchema.safeParse(code).success ? code : DEFAULT_CURRENCY;
}

/** Only USD receipts count toward the USD totals. */
export function isUsd(receipt: { currency: string }): boolean {
  return receipt.currency === "USD";
}
