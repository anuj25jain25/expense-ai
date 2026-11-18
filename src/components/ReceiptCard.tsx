import { formatMoney } from "../lib/money";
import type { Receipt } from "../lib/receipt";
import { formatReceiptDate } from "../lib/receipt-date";
import { CurrencyWarning } from "./CurrencyWarning";

type ReceiptCardProps = {
  receipt: Receipt;
  /** h2 when it's the only receipt; h3 under an "I found 2 receipts" heading. */
  headingLevel: "h2" | "h3";
};

/** What Claude read from one receipt. */
export function ReceiptCard({ receipt, headingLevel: Heading }: ReceiptCardProps) {
  return (
    <article>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading className="font-display text-2xl font-semibold break-words text-ink">
            {receipt.merchant}
          </Heading>
          <p className="mt-1 text-sm text-mist">
            {receipt.date ? formatReceiptDate(receipt.date) : "No date on receipt"}
          </p>
        </div>
        <span className="mt-1 shrink-0 rounded-full bg-accent/15 px-3 py-1 text-sm font-medium text-accent">
          {receipt.category}
        </span>
      </div>

      <CurrencyWarning currency={receipt.currency} />

      <dl className="mt-5 space-y-2 border-t border-dashed border-navy-600 pt-5 text-mist">
        <AmountRow label="Subtotal" cents={receipt.subtotalCents} currency={receipt.currency} />
        <AmountRow label="Tax" cents={receipt.taxCents} currency={receipt.currency} />
        <AmountRow label="Tip" cents={receipt.tipCents} currency={receipt.currency} />
      </dl>

      <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-navy-600 pt-4">
        <span className="font-medium text-ink">Total</span>
        <span className="font-display text-3xl font-bold tabular-nums text-ink">
          {formatMoney(receipt.totalCents, receipt.currency)}
        </span>
      </div>

      {!receipt.totalsAddUp && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral"
        >
          Subtotal, tax, and tip don&apos;t add up to the total. Check these
          numbers against the paper receipt.
        </p>
      )}
    </article>
  );
}

type AmountRowProps = { label: string; cents: number; currency: string };

function AmountRow({ label, cents, currency }: AmountRowProps) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatMoney(cents, currency)}</dd>
    </div>
  );
}
