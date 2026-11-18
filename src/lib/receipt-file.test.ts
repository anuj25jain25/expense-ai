import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_RECEIPT_BYTES,
  checkReceiptFile,
  formatFileSize,
} from "./receipt-file.ts";

test("accepts photos and PDFs under the size limit", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp", "application/pdf"]) {
    assert.deepEqual(checkReceiptFile({ type, size: 250_000 }), {
      ok: true,
      mimeType: type,
    });
  }
});

test("accepts a file exactly at the size limit", () => {
  assert.deepEqual(
    checkReceiptFile({ type: "image/jpeg", size: MAX_RECEIPT_BYTES }),
    { ok: true, mimeType: "image/jpeg" },
  );
});

test("rejects unsupported file types with a helpful message", () => {
  for (const type of ["text/plain", "image/heic", "application/zip", ""]) {
    const result = checkReceiptFile({ type, size: 1000 });
    assert.equal(result.ok, false);
    assert.match(result.ok ? "" : result.message, /file type isn't supported/);
  }
});

test("rejects files over the size limit", () => {
  const result = checkReceiptFile({
    type: "application/pdf",
    size: MAX_RECEIPT_BYTES + 1,
  });
  assert.deepEqual(result, {
    ok: false,
    message: "That file is too big. The limit is 4 MB.",
  });
});

test("rejects empty files", () => {
  const result = checkReceiptFile({ type: "image/png", size: 0 });
  assert.deepEqual(result, {
    ok: false,
    message: "That file is empty. Try a different one.",
  });
});

test("formats file sizes for people", () => {
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(340 * 1024), "340 KB");
  assert.equal(formatFileSize(2.44 * 1024 * 1024), "2.4 MB");
  assert.equal(formatFileSize(10 * 1024 * 1024), "10 MB");
});
