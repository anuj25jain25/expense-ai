import Anthropic from "@anthropic-ai/sdk";
import { checkExtraction } from "../../../lib/receipt";
import { checkReceiptFile } from "../../../lib/receipt-file";
import { hasValidSession } from "../../../lib/server/session";
import { extractReceipt } from "./extract-receipt";

// Reading a receipt can take a little while; give the function room.
export const maxDuration = 60;

function errorReply(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // 0. Passcode first: without a valid session, nothing is read and Claude is never called.
  if (!(await hasValidSession())) {
    return errorReply("Enter the passcode to read receipts.", 401);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("[read-receipt] ANTHROPIC_API_KEY is not set");
    return errorReply("The server isn't set up to read receipts yet.", 500);
  }

  // 1. Validate the upload again on the server. Never trust the browser.
  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("receipt");
  } catch {
    return errorReply("The upload didn't come through. Try again.", 400);
  }
  if (!(file instanceof File)) {
    return errorReply("No receipt was attached.", 400);
  }
  const fileCheck = checkReceiptFile(file);
  if (!fileCheck.ok) return errorReply(fileCheck.message, 400);

  // 2. Ask Claude to read it.
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const result = await extractReceipt(base64, fileCheck.mimeType);

    if (result.kind === "refused") {
      return errorReply("This file can't be read. Try a different receipt.", 422);
    }
    if (result.kind === "unreadable") {
      console.error("[read-receipt] Claude reply did not match the schema");
      return errorReply("The receipt couldn't be read. Try again.", 502);
    }

    // 3. Double-check every receipt in Claude's answer before showing it.
    const check = checkExtraction(result.extraction);
    if (!check.ok) return errorReply(check.message, 422);
    if (check.reply.unreadableCount > 0) {
      console.warn(`[read-receipt] ${check.reply.unreadableCount} receipt(s) failed validation`);
    }
    return Response.json(check.reply);
  } catch (error) {
    return handleClaudeError(error);
  }
}

/** Turns SDK errors into a friendly message. Logs status only, never receipt data. */
function handleClaudeError(error: unknown) {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("[read-receipt] Anthropic API key was rejected");
    return errorReply("The server isn't set up to read receipts yet.", 500);
  }
  if (error instanceof Anthropic.RateLimitError) {
    console.error("[read-receipt] Rate limited by the Anthropic API");
    return errorReply("Too many receipts at once. Wait a minute and try again.", 429);
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error(`[read-receipt] Bad request: ${error.message}`);
    return errorReply("This file can't be read. Try a different receipt.", 400);
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`[read-receipt] Anthropic API error ${error.status ?? "(no status)"}`);
    return errorReply("Reading the receipt failed. Try again in a moment.", 502);
  }
  console.error("[read-receipt] Unexpected error", error);
  return errorReply("Something went wrong. Try again.", 500);
}
