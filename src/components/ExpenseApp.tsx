"use client";

import { useState } from "react";
import { formatMonthName, summarizeMonth } from "../lib/month-summary";
import type { Category, Receipt } from "../lib/receipt";
import {
  addSavedReceipts,
  deleteSavedReceipt,
  updateSavedReceipt,
  useSavedReceipts,
} from "../lib/receipt-store";
import { MonthSummary } from "./MonthSummary";
import { ReceiptList } from "./ReceiptList";
import { ReceiptUpload } from "./ReceiptUpload";

const STORAGE_ERROR =
  "Couldn't save on this device. Your browser may be in private mode or out of space.";

type ExpenseAppProps = {
  onLock: () => void;
  /** The server rejected a request because the session is gone. */
  onSessionExpired: () => void;
};

/** Connects the upload flow, the monthly summary, and the saved list. */
export function ExpenseApp({ onLock, onSessionExpired }: ExpenseAppProps) {
  const receipts = useSavedReceipts();
  const [storageError, setStorageError] = useState<string | null>(null);
  const [chosenCategory, setChosenCategory] = useState<Category | null>(null);

  // receipts is only non-null in the browser, so `new Date()` is the viewer's "now".
  const now = receipts ? new Date() : null;
  const summary = receipts && now ? summarizeMonth(receipts, now) : null;

  // If the chosen category has no spending left (edited or deleted), drop the filter.
  const selectedCategory =
    chosenCategory && summary?.byCategory.some((entry) => entry.category === chosenCategory)
      ? chosenCategory
      : null;

  const visibleReceipts =
    selectedCategory && summary
      ? summary.receipts.filter((receipt) => receipt.category === selectedCategory)
      : receipts;

  /** Runs a storage write and shows a message if the browser refused it. */
  function attempt(write: () => boolean): boolean {
    const ok = write();
    setStorageError(ok ? null : STORAGE_ERROR);
    return ok;
  }

  return (
    <>
      <ReceiptUpload
        onReceiptsRead={(read: Receipt[]) => attempt(() => addSavedReceipts(read))}
        onSessionExpired={onSessionExpired}
      />

      {storageError && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral"
        >
          {storageError}
        </p>
      )}

      {summary && now && (
        <MonthSummary
          summary={summary}
          monthDate={now}
          selectedCategory={selectedCategory}
          onSelectCategory={setChosenCategory}
        />
      )}

      <ReceiptList
        receipts={visibleReceipts}
        filterLabel={
          selectedCategory && now ? `${selectedCategory} in ${formatMonthName(now)}` : null
        }
        onClearFilter={() => setChosenCategory(null)}
        onUpdate={(id, receipt) => attempt(() => updateSavedReceipt(id, receipt))}
        onDelete={(id) => attempt(() => deleteSavedReceipt(id))}
      />

      <button
        type="button"
        onClick={onLock}
        className="mt-10 min-h-11 self-start rounded-lg px-2 -ml-2 text-sm font-semibold text-mist hover:bg-navy-800 hover:text-ink"
      >
        Lock app
      </button>
    </>
  );
}
