import { errorReplySchema, readReplySchema, type ReadReply } from "./receipt";

export type ReadReceiptResult =
  | { ok: true; reply: ReadReply }
  | { ok: false; message: string; needsPasscode?: boolean };

/** Uploads a receipt to our server route and validates what comes back. */
export async function readReceipt(file: File): Promise<ReadReceiptResult> {
  const body = new FormData();
  body.append("receipt", file);

  let response: Response;
  try {
    response = await fetch("/api/read-receipt", { method: "POST", body });
  } catch (error) {
    console.error("Upload failed", error);
    return {
      ok: false,
      message: "Couldn't reach the server. Check your connection and try again.",
    };
  }

  const json: unknown = await response.json().catch(() => null);

  if (response.status === 401) {
    return { ok: false, message: "Enter the passcode again to keep going.", needsPasscode: true };
  }

  if (!response.ok) {
    const reply = errorReplySchema.safeParse(json);
    return {
      ok: false,
      message: reply.success
        ? reply.data.error
        : `Reading the receipt failed (error ${response.status}). Try again.`,
    };
  }

  const reply = readReplySchema.safeParse(json);
  if (!reply.success) {
    console.error("Unexpected reply from /api/read-receipt", reply.error);
    return { ok: false, message: "The reply didn't look right. Try again." };
  }
  return { ok: true, reply: reply.data };
}
