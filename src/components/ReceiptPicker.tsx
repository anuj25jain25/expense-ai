import { MAX_RECEIPT_BYTES, formatFileSize } from "../lib/receipt-file";

type ReceiptPickerProps = {
  isDragging: boolean;
  onTakePhoto: () => void;
  onChooseFile: () => void;
};

/** Empty state: invites the user to add a receipt. */
export function ReceiptPicker({
  isDragging,
  onTakePhoto,
  onChooseFile,
}: ReceiptPickerProps) {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-ink">
        {isDragging ? "Drop it here" : "Add a receipt"}
      </h2>
      <p className="mt-1 text-sm text-mist">
        A photo or a PDF, up to {formatFileSize(MAX_RECEIPT_BYTES)}.
        <span className="hidden pointer-fine:inline">
          {" "}
          You can also drag one onto this slip.
        </span>
      </p>

      <div className="mt-5 border-t border-dashed border-navy-600 pt-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* Camera button only shows on touch devices, where a camera is likely. */}
          <button
            type="button"
            onClick={onTakePhoto}
            className="hidden min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 font-semibold text-navy-950 active:bg-accent-strong pointer-coarse:flex"
          >
            <CameraIcon />
            Take a photo
          </button>
          <button
            type="button"
            onClick={onChooseFile}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-accent/60 px-4 font-semibold text-accent hover:bg-accent/10 pointer-fine:border-transparent pointer-fine:bg-accent pointer-fine:text-navy-950 pointer-fine:hover:bg-accent-strong"
          >
            <FileIcon />
            Choose a file
          </button>
        </div>
      </div>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}
