"use client";

import { useState } from "react";
import { formatMoney } from "../lib/money";
import type { Receipt } from "../lib/receipt";
import { formatReceiptDate } from "../lib/receipt-date";
import type { SavedReceipt } from "../lib/saved-receipt";
import { ReceiptEditForm } from "./ReceiptEditForm";

type Mode = "view" | "edit" | "confirm-delete";

type SavedReceiptItemProps = {
  receipt: SavedReceipt;
  onUpdate: (id: string, receipt: Receipt) => boolean;
  onDelete: (id: string) => boolean;
};

/** One row in the saved list: view it, edit it in place, or delete it. */
export function SavedReceiptItem({ receipt, onUpdate, onDelete }: SavedReceiptItemProps) {
  const [mode, setMode] = useState<Mode>("view");

  function handleSave(updated: Receipt) {
    if (onUpdate(receipt.id, updated)) setMode("view");
  }

  return (
    <li className="px-5 py-4">
      {mode === "edit" ? (
        <ReceiptEditForm
          receipt={receipt}
          onSave={handleSave}
          onCancel={() => setMode("view")}
        />
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate font-medium text-ink" title={receipt.merchant}>
              {receipt.merchant}
            </p>
            <p className="shrink-0 font-display text-lg font-semibold tabular-nums text-ink">
              {formatMoney(receipt.totalCents, receipt.currency)}
            </p>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mist">
            <span>{receipt.date ? formatReceiptDate(receipt.date) : "No date"}</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-accent">
              {receipt.category}
            </span>
            {receipt.currency !== "USD" && (
              <span className="text-coral">In {receipt.currency}, not USD. Not in totals</span>
            )}
            {!receipt.totalsAddUp && <span className="text-coral">Totals don&apos;t add up</span>}
          </div>

          {mode === "confirm-delete" ? (
            <div className="mt-3 flex flex-wrap items-center gap-3" role="group" aria-label="Confirm delete">
              <p className="w-full text-sm text-ink">Delete this receipt? This can&apos;t be undone.</p>
              <button
                type="button"
                autoFocus
                onClick={() => onDelete(receipt.id)}
                className="min-h-11 rounded-lg bg-coral px-4 font-semibold text-navy-950"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setMode("view")}
                className="min-h-11 rounded-lg border border-navy-600 px-4 font-semibold text-ink hover:bg-navy-800"
              >
                Keep it
              </button>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setMode("edit")}
                className="-ml-2 min-h-11 rounded-lg px-2 text-sm font-semibold text-accent hover:bg-accent/10"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setMode("confirm-delete")}
                className="min-h-11 rounded-lg px-2 text-sm font-semibold text-mist hover:bg-navy-800 hover:text-coral"
              >
                Delete
              </button>
            </div>
          )}
        </>
      )}
    </li>
  );
}
