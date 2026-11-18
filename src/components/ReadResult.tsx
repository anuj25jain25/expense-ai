import { foundReceiptsHeading, type ReadReply } from "../lib/receipt";
import { ReceiptCard } from "./ReceiptCard";

type ReadResultProps = {
  reply: ReadReply;
  isPdf: boolean;
  wasSaved: boolean;
  onReadAnother: () => void;
};

/** Result state: one card per receipt found in the photo or PDF. */
export function ReadResult({ reply, isPdf, wasSaved, onReadAnother }: ReadResultProps) {
  const { receipts, unreadableCount } = reply;
  const heading = foundReceiptsHeading(receipts.length, isPdf);
  const savedMessage =
    receipts.length === 1
      ? "Saved to your receipts below. You can edit it there."
      : `All ${receipts.length} saved to your receipts below. You can edit them there.`;

  return (
    <div>
      {heading && (
        <h2 className="mb-5 font-display text-lg font-semibold text-accent">{heading}</h2>
      )}

      <div className="space-y-8">
        {receipts.map((receipt, index) => (
          <div
            key={index}
            className={index > 0 ? "border-t-2 border-dashed border-navy-600 pt-8" : undefined}
          >
            <ReceiptCard receipt={receipt} headingLevel={heading ? "h3" : "h2"} />
          </div>
        ))}
      </div>

      {unreadableCount > 0 && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral"
        >
          {unreadableCount === 1
            ? "1 more receipt in this file couldn't be read clearly, so it wasn't saved."
            : `${unreadableCount} more receipts in this file couldn't be read clearly, so they weren't saved.`}{" "}
          Try a closer photo of just that receipt.
        </p>
      )}

      {wasSaved && (
        <p role="status" className="mt-4 text-sm text-accent">
          {savedMessage}
        </p>
      )}

      <button
        type="button"
        onClick={onReadAnother}
        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl border border-navy-600 px-4 font-semibold text-ink hover:bg-navy-800"
      >
        Read another receipt
      </button>
    </div>
  );
}
