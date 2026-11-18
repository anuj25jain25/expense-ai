import { z } from "zod";

/**
 * Largest receipt we accept: 4 MB. Vercel rejects request bodies over 4.5 MB
 * and Claude accepts images up to 5 MB, so this stays safely under both.
 * Photos are shrunk in the browser first, so they normally land well below it.
 */
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;

/** File types the AI can read: common photo formats and PDF. */
export const RECEIPT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type ReceiptMimeType = (typeof RECEIPT_MIME_TYPES)[number];

/** Value for the `accept` attribute of the file picker. */
export const RECEIPT_ACCEPT = RECEIPT_MIME_TYPES.join(",");

const receiptFileSchema = z.object({
  type: z.enum(RECEIPT_MIME_TYPES, {
    error: "That file type isn't supported. Use a JPG, PNG, or WebP photo, or a PDF.",
  }),
  size: z
    .number()
    .int()
    .positive({ error: "That file is empty. Try a different one." })
    .max(MAX_RECEIPT_BYTES, {
      error: `That file is too big. The limit is ${formatFileSize(MAX_RECEIPT_BYTES)}.`,
    }),
});

export type ReceiptFileCheck =
  | { ok: true; mimeType: ReceiptMimeType }
  | { ok: false; message: string };

/**
 * Checks a chosen file before we do anything with it. Used in the browser
 * and again on the server. Takes only `type` and `size` so it is easy to test.
 */
export function checkReceiptFile(file: {
  type: string;
  size: number;
}): ReceiptFileCheck {
  const result = receiptFileSchema.safeParse({
    type: file.type,
    size: file.size,
  });
  if (result.success) return { ok: true, mimeType: result.data.type };
  return {
    ok: false,
    message: result.error.issues[0]?.message ?? "That file can't be used.",
  };
}

/** Turns a byte count into a short label like "340 KB" or "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const megabytes = bytes / (1024 * 1024);
  return `${Number(megabytes.toFixed(1))} MB`;
}
