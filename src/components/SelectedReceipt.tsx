import { formatFileSize } from "../lib/receipt-file";

type SelectedReceiptProps = {
  file: File;
  previewUrl: string | null;
  isReading: boolean;
  onRead: () => void;
  onRemove: () => void;
};

/** Ready state: shows the receipt the user picked, with the button to read it. */
export function SelectedReceipt({
  file,
  previewUrl,
  isReading,
  onRead,
  onRemove,
}: SelectedReceiptProps) {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-ink">
        {isReading ? "Reading receipt…" : "Receipt added"}
      </h2>
      <p role="status" className="mt-1 text-sm text-mist">
        {isReading
          ? "This usually takes a few seconds."
          : "Check it's the right one and easy to read."}
      </p>

      <div className="mt-5 flex items-center gap-4 border-t border-dashed border-navy-600 pt-5">
        {previewUrl ? (
          // A plain <img> is right here: the photo is a local blob URL,
          // so there is nothing for next/image to optimize.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Your receipt"
            className={`h-24 w-20 shrink-0 rounded-lg border border-navy-600 object-cover ${
              isReading ? "motion-safe:animate-pulse" : ""
            }`}
          />
        ) : (
          <div
            className={`flex h-24 w-20 shrink-0 items-center justify-center rounded-lg border border-navy-600 bg-navy-800 font-display text-lg font-semibold text-accent ${
              isReading ? "motion-safe:animate-pulse" : ""
            }`}
          >
            PDF
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink" title={file.name}>
            {file.name}
          </p>
          <p className="text-sm text-mist">{formatFileSize(file.size)}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          onClick={onRead}
          disabled={isReading}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-navy-950 hover:bg-accent-strong disabled:cursor-wait disabled:opacity-60"
        >
          {isReading ? "Reading…" : "Read receipt"}
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={isReading}
          className="flex min-h-12 w-full items-center justify-center rounded-xl border border-navy-600 px-4 font-semibold text-ink hover:bg-navy-800 disabled:opacity-60"
        >
          Remove receipt
        </button>
      </div>
    </div>
  );
}
