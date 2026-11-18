type CurrencyWarningProps = {
  currency: string;
};

/** Shown when a receipt isn't in USD. Renders nothing for USD receipts. */
export function CurrencyWarning({ currency }: CurrencyWarningProps) {
  if (currency === "USD") return null;

  return (
    <div
      role="alert"
      className="mt-4 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral"
    >
      <p className="font-semibold">This receipt is in {currency}, not USD</p>
      <p className="mt-0.5">
        Amounts are shown as printed, not converted, and are left out of your USD totals.
      </p>
    </div>
  );
}
