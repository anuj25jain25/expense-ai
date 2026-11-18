"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { readReceipt } from "../lib/read-receipt-client";
import type { ReadReply, Receipt } from "../lib/receipt";
import { RECEIPT_ACCEPT, checkReceiptFile } from "../lib/receipt-file";
import { shrinkPhoto } from "../lib/shrink-photo";
import { ReadResult } from "./ReadResult";
import { ReceiptPicker } from "./ReceiptPicker";
import { SelectedReceipt } from "./SelectedReceipt";

type Selection = {
  file: File;
  /** Temporary browser URL for showing a photo. PDFs have none. */
  previewUrl: string | null;
};

type ReceiptUploadProps = {
  /** Called after a successful read. Returns true if every receipt was saved. */
  onReceiptsRead: (receipts: Receipt[]) => boolean;
  /** The server asked for the passcode again. */
  onSessionExpired: () => void;
};

export function ReceiptUpload({ onReceiptsRead, onSessionExpired }: ReceiptUploadProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [reply, setReply] = useState<ReadReply | null>(null);
  const [wasSaved, setWasSaved] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function selectFile(original: File) {
    setError(null);
    setReply(null);

    let file = original;
    try {
      file = await shrinkPhoto(original);
    } catch (shrinkError) {
      // Not fatal: fall back to the original and let the size check decide.
      console.warn("Could not shrink photo, using the original", shrinkError);
    }

    const check = checkReceiptFile(file);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    if (selection?.previewUrl) URL.revokeObjectURL(selection.previewUrl);
    setSelection({
      file,
      previewUrl: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null,
    });
  }

  async function handleRead() {
    if (!selection) return;
    setIsReading(true);
    setError(null);
    const result = await readReceipt(selection.file);
    setIsReading(false);
    if (result.ok) {
      setReply(result.reply);
      setWasSaved(onReceiptsRead(result.reply.receipts));
    } else if (result.needsPasscode) {
      onSessionExpired();
    } else {
      setError(result.message);
    }
  }

  function startOver() {
    if (selection?.previewUrl) URL.revokeObjectURL(selection.previewUrl);
    setSelection(null);
    setReply(null);
    setError(null);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear the input so picking the same file again still fires a change.
    event.target.value = "";
    if (file) void selectFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !isReading) void selectFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isReading) setIsDragging(true);
  }

  return (
    <section aria-label="Receipt upload">
      <div
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-busy={isReading}
        className={`receipt-slip rounded-t-2xl px-5 pt-6 transition-colors ${
          isDragging ? "bg-navy-800" : "bg-navy-900"
        }`}
      >
        {reply ? (
          <ReadResult
            reply={reply}
            isPdf={selection?.file.type === "application/pdf"}
            wasSaved={wasSaved}
            onReadAnother={startOver}
          />
        ) : selection ? (
          <SelectedReceipt
            file={selection.file}
            previewUrl={selection.previewUrl}
            isReading={isReading}
            onRead={() => void handleRead()}
            onRemove={startOver}
          />
        ) : (
          <ReceiptPicker
            isDragging={isDragging}
            onTakePhoto={() => cameraInput.current?.click()}
            onChooseFile={() => fileInput.current?.click()}
          />
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral"
          >
            {error}
          </p>
        )}
      </div>

      {/* On phones, `capture` opens the back camera straight away. */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <input
        ref={fileInput}
        type="file"
        accept={RECEIPT_ACCEPT}
        onChange={handleInputChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
    </section>
  );
}
