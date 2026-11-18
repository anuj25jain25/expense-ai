import { isUsd } from "./currency.ts";
import type { Category } from "./receipt.ts";
import type { SavedReceipt } from "./saved-receipt.ts";

export type CategoryTotal = {
  category: Category;
  /** USD only. */
  totalCents: number;
  /** Number of USD receipts in this category. */
  count: number;
};

export type MonthSummary = {
  /** "2026-11" */
  monthKey: string;
  /** Total spent in USD. Other currencies are never added in. */
  totalCents: number;
  /** How many USD receipts make up the total. */
  usdCount: number;
  /** Receipts this month in another currency, left out of the totals. */
  excludedCount: number;
  /** USD spending per category, biggest first. Only categories with spending. */
  byCategory: CategoryTotal[];
  /** All of this month's receipts (any currency), in the order they came in. */
  receipts: SavedReceipt[];
};

/** "2026-11" for a date, in the viewer's local time zone. */
export function localMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Which month a receipt belongs to: its purchase date if it has one,
 * otherwise the day it was saved.
 */
export function receiptMonthKey(receipt: SavedReceipt): string {
  return receipt.date ? receipt.date.slice(0, 7) : localMonthKey(new Date(receipt.savedAt));
}

/** USD totals for the month containing `now`, all in integer cents. */
export function summarizeMonth(receipts: SavedReceipt[], now: Date): MonthSummary {
  const monthKey = localMonthKey(now);
  const inMonth = receipts.filter((receipt) => receiptMonthKey(receipt) === monthKey);
  const usdReceipts = inMonth.filter(isUsd);

  const totals = new Map<Category, CategoryTotal>();
  for (const receipt of usdReceipts) {
    const entry = totals.get(receipt.category) ?? {
      category: receipt.category,
      totalCents: 0,
      count: 0,
    };
    entry.totalCents += receipt.totalCents;
    entry.count += 1;
    totals.set(receipt.category, entry);
  }

  const byCategory = [...totals.values()]
    .filter((entry) => entry.totalCents > 0)
    .sort((a, b) => b.totalCents - a.totalCents || a.category.localeCompare(b.category));

  return {
    monthKey,
    totalCents: usdReceipts.reduce((sum, receipt) => sum + receipt.totalCents, 0),
    usdCount: usdReceipts.length,
    excludedCount: inMonth.length - usdReceipts.length,
    byCategory,
    receipts: inMonth,
  };
}

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "long" });

/** "November" */
export function formatMonthName(date: Date): string {
  return monthFormatter.format(date);
}
