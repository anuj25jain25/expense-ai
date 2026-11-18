import { formatUsd } from "../lib/money";
import { formatMonthName, type MonthSummary as Summary } from "../lib/month-summary";
import type { Category } from "../lib/receipt";
import { CategoryBar } from "./CategoryBar";

type MonthSummaryProps = {
  summary: Summary;
  monthDate: Date;
  selectedCategory: Category | null;
  onSelectCategory: (category: Category | null) => void;
};

/** "This month": the total spent and a tappable bar per category. */
export function MonthSummary({
  summary,
  monthDate,
  selectedCategory,
  onSelectCategory,
}: MonthSummaryProps) {
  const monthName = formatMonthName(monthDate);
  const maxCents = summary.byCategory[0]?.totalCents ?? 0;

  return (
    <section aria-labelledby="this-month-heading" className="mt-12">
      <h2 id="this-month-heading" className="font-display text-xl font-semibold text-ink">
        This month
      </h2>

      <p className="mt-3 font-display text-5xl font-bold tracking-tight tabular-nums text-ink">
        {formatUsd(summary.totalCents)}
      </p>
      <p className="mt-1 text-mist">
        spent in {monthName} across {summary.usdCount} USD{" "}
        {summary.usdCount === 1 ? "receipt" : "receipts"}
      </p>
      {summary.excludedCount > 0 && (
        <p className="mt-2 text-sm text-coral">
          {summary.excludedCount === 1
            ? "1 receipt in another currency isn't included."
            : `${summary.excludedCount} receipts in other currencies aren't included.`}
        </p>
      )}

      {summary.byCategory.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-navy-600 px-5 py-6 text-mist">
          No USD spending in {monthName} yet. Read a receipt to see where the money goes.
        </p>
      ) : (
        <div className="mt-5 rounded-2xl bg-navy-900 p-2">
          <p className="px-3 pt-2 pb-1 text-sm text-mist">
            Spending by category. Tap one to see its receipts.
          </p>
          <ul>
            {summary.byCategory.map((entry) => (
              <CategoryBar
                key={entry.category}
                entry={entry}
                maxCents={maxCents}
                isSelected={selectedCategory === entry.category}
                isDimmed={selectedCategory !== null && selectedCategory !== entry.category}
                onToggle={() =>
                  onSelectCategory(selectedCategory === entry.category ? null : entry.category)
                }
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
