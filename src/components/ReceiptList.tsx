"use client";

import type { Receipt } from "../lib/receipt";
import type { SavedReceipt } from "../lib/saved-receipt";
import { SavedReceiptItem } from "./SavedReceiptItem";

type ReceiptListProps = {
  /** null while the browser is still loading saved receipts. */
  receipts: SavedReceipt[] | null;
  /** Set when the list is filtered, e.g. "Dining in November". */
  filterLabel: string | null;
  onClearFilter: () => void;
  onUpdate: (id: string, receipt: Receipt) => boolean;
  onDelete: (id: string) => boolean;
};

/** Saved receipts, newest first, optionally filtered to one category. */
export function ReceiptList({
  receipts,
  filterLabel,
  onClearFilter,
  onUpdate,
  onDelete,
}: ReceiptListProps) {
  return (
    <section aria-labelledby="saved-receipts-heading" className="mt-12">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="saved-receipts-heading" className="font-display text-xl font-semibold text-ink">
          {filterLabel ?? "Your receipts"}
        </h2>
        {receipts && receipts.length > 0 && !filterLabel && (
          <p className="text-sm text-mist">{receipts.length} saved</p>
        )}
        {filterLabel && (
          <button
            type="button"
            onClick={onClearFilter}
            className="-mr-2 min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-accent hover:bg-accent/10"
          >
            Show all receipts
          </button>
        )}
      </div>

      {receipts === null ? (
        <p className="mt-3 text-sm text-mist">Loading saved receipts…</p>
      ) : receipts.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-navy-600 px-5 py-6 text-mist">
          No receipts yet. Read one above and it&apos;s saved here on this device.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-navy-800 rounded-2xl bg-navy-900">
          {receipts.map((receipt) => (
            <SavedReceiptItem
              key={receipt.id}
              receipt={receipt}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
