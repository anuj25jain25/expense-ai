import { formatUsd } from "../lib/money";
import type { CategoryTotal } from "../lib/month-summary";

type CategoryBarProps = {
  entry: CategoryTotal;
  /** Largest category total this month; bars are drawn relative to it. */
  maxCents: number;
  isSelected: boolean;
  /** True when some other category is selected, so this bar steps back. */
  isDimmed: boolean;
  onToggle: () => void;
};

/** One row of the chart. The whole row is a button that filters the list. */
export function CategoryBar({ entry, maxCents, isSelected, isDimmed, onToggle }: CategoryBarProps) {
  // Never thinner than 2% so a tiny amount is still visible.
  const widthPercent = Math.max(2, Math.round((entry.totalCents / maxCents) * 100));
  const receiptWord = entry.count === 1 ? "receipt" : "receipts";

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isSelected}
        aria-label={`${entry.category}: ${formatUsd(entry.totalCents)} across ${entry.count} ${receiptWord}. ${
          isSelected ? "Showing only these. Tap to show all." : "Tap to show only these."
        }`}
        className={`block w-full rounded-lg px-3 py-2.5 text-left hover:bg-navy-800 ${
          isSelected ? "bg-navy-800 ring-1 ring-accent/50" : ""
        }`}
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className={isSelected ? "font-semibold text-ink" : "text-ink"}>
            {entry.category}
          </span>
          <span className="tabular-nums text-mist">{formatUsd(entry.totalCents)}</span>
        </span>
        <span className="mt-1.5 block h-2" aria-hidden="true">
          <span
            className={`block h-full rounded-r-[4px] transition-colors ${
              isDimmed ? "bg-navy-600" : "bg-chart"
            }`}
            style={{ width: `${widthPercent}%` }}
          />
        </span>
      </button>
    </li>
  );
}
