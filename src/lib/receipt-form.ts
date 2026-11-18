import { DEFAULT_CURRENCY, currencyCodeSchema } from "./currency.ts";
import { centsToDollarInput, parseDollarsToCents, totalsAddUp } from "./money.ts";
import { CATEGORIES, type Category, type Receipt } from "./receipt.ts";
import { isValidIsoDate } from "./receipt-date.ts";

/** What the edit form holds: plain strings, exactly as typed. */
export type ReceiptFormValues = {
  merchant: string;
  date: string;
  category: string;
  currency: string;
  subtotal: string;
  tax: string;
  tip: string;
  total: string;
};

export type ReceiptFormField = keyof ReceiptFormValues;
export type ReceiptFormErrors = Partial<Record<ReceiptFormField, string>>;

export type ReceiptFormResult =
  | { ok: true; receipt: Receipt }
  | { ok: false; errors: ReceiptFormErrors };

export function toFormValues(receipt: Receipt): ReceiptFormValues {
  return {
    merchant: receipt.merchant,
    date: receipt.date ?? "",
    category: receipt.category,
    currency: receipt.currency,
    subtotal: centsToDollarInput(receipt.subtotalCents),
    tax: centsToDollarInput(receipt.taxCents),
    tip: centsToDollarInput(receipt.tipCents),
    total: centsToDollarInput(receipt.totalCents),
  };
}

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

const AMOUNT_ERROR = "Enter an amount like 12.34.";

/** Validates the edit form. Returns a clean receipt or a message per bad field. */
export function parseReceiptForm(values: ReceiptFormValues): ReceiptFormResult {
  const errors: ReceiptFormErrors = {};

  const merchant = values.merchant.trim();
  if (!merchant) errors.merchant = "Enter the store name.";

  const date = values.date.trim();
  if (date && !isValidIsoDate(date)) errors.date = "Enter a real date.";

  if (!isCategory(values.category)) errors.category = "Pick a category.";

  // Blank means USD (the app's rule). A typo like "CA" is an error, not quietly USD.
  const typedCurrency = values.currency.trim().toUpperCase();
  const currency = typedCurrency === "" ? DEFAULT_CURRENCY : typedCurrency;
  if (!currencyCodeSchema.safeParse(currency).success) {
    errors.currency = "Enter a 3-letter currency code like USD or CAD.";
  }

  const subtotalCents = parseDollarsToCents(values.subtotal);
  const taxCents = parseDollarsToCents(values.tax);
  const tipCents = parseDollarsToCents(values.tip);
  const totalCents = parseDollarsToCents(values.total);
  if (subtotalCents === null) errors.subtotal = AMOUNT_ERROR;
  if (taxCents === null) errors.tax = AMOUNT_ERROR;
  if (tipCents === null) errors.tip = AMOUNT_ERROR;
  if (totalCents === null) errors.total = AMOUNT_ERROR;

  if (
    Object.keys(errors).length > 0 ||
    subtotalCents === null ||
    taxCents === null ||
    tipCents === null ||
    totalCents === null ||
    !isCategory(values.category)
  ) {
    return { ok: false, errors };
  }

  const amounts = { subtotalCents, taxCents, tipCents, totalCents };
  return {
    ok: true,
    receipt: {
      merchant,
      date: date || null,
      category: values.category,
      currency,
      ...amounts,
      totalsAddUp: totalsAddUp(amounts),
    },
  };
}
