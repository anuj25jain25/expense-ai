/** All amounts are whole cents, so the math never has floating-point errors. */

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** 1234 -> "$12.34" */
export function formatUsd(cents: number): string {
  return usdFormatter.format(cents / 100);
}

/**
 * Formats an amount in its own currency, without converting it.
 * 1469 + "CAD" -> "CA$14.69".
 */
export function formatMoney(cents: number, currency: string): string {
  if (currency === "USD") return formatUsd(cents);
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

/** 1234 -> "12.34", for pre-filling an amount input. */
export function centsToDollarInput(cents: number): string {
  const dollars = Math.floor(cents / 100);
  const remainder = String(cents % 100).padStart(2, "0");
  return `${dollars}.${remainder}`;
}

const DOLLAR_INPUT = /^(\d{1,8})?(?:\.(\d{1,2}))?$/;

/**
 * Parses what a person types into an amount field, without floating-point math.
 * "12.34", "$1,234.5", ".99" and "7" work. Returns null for anything else,
 * including negatives and more than two decimal places.
 */
export function parseDollarsToCents(input: string): number | null {
  const cleaned = input.trim().replace(/^\$/, "").replaceAll(",", "");
  const match = DOLLAR_INPUT.exec(cleaned);
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;
  const dollars = Number(match[1] ?? "0");
  const cents = Number((match[2] ?? "0").padEnd(2, "0"));
  return dollars * 100 + cents;
}

export type ReceiptAmounts = {
  subtotalCents: number;
  taxCents: number;
  tipCents: number;
  totalCents: number;
};

/** True when subtotal + tax + tip equals the total, to the cent. */
export function totalsAddUp(amounts: ReceiptAmounts): boolean {
  return (
    amounts.subtotalCents + amounts.taxCents + amounts.tipCents ===
    amounts.totalCents
  );
}
