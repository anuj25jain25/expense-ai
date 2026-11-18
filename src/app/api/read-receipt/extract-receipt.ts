import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { extractionSchema, type Extraction } from "../../../lib/receipt";
import type { ReceiptMimeType } from "../../../lib/receipt-file";

// Server only. The SDK reads ANTHROPIC_API_KEY from the environment.
const client = new Anthropic();

const SYSTEM_PROMPT = `You read purchase receipts and pull out the key numbers.

One photo or PDF can hold several receipts (for example a parking stub next to a restaurant bill).
Return one entry for every separate receipt you can see, in reading order. Never merge two
receipts into one, and never skip one. If there is no purchase receipt at all (a menu, price list,
quote, flyer, order screen, or an unrelated photo), return an empty list. Never invent or estimate
numbers: only report a receipt whose amounts are printed on it.

Currency: report its ISO 4217 code. Use USD unless the receipt shows a different currency.
Signs of a different currency: a printed code or symbol (CAD, C$, CA$, MXN, €, £), a store address
outside the US, or non-US tax names (GST, HST, PST or QST mean CAD; VAT means GBP or EUR).
A bare "$" with none of those signs means USD.

Amounts: report each one as the printed number times 100, as a whole number (12.34 becomes 1234),
in the receipt's own currency. Never convert between currencies.
If a value is missing from the receipt, use 0 for tax or tip, and null for the date.
If the subtotal isn't printed, use the total minus tax and tip.
Copy the numbers exactly as printed, even if they don't add up.`;

export type ExtractResult =
  | { kind: "ok"; extraction: Extraction }
  | { kind: "refused" }
  | { kind: "unreadable" };

/** Sends one receipt to Claude and returns the structured reply. */
export async function extractReceipt(
  fileBase64: string,
  mimeType: ReceiptMimeType,
): Promise<ExtractResult> {
  const fileBlock: Anthropic.Beta.BetaContentBlockParam =
    mimeType === "application/pdf"
      ? {
          type: "document",
          source: { type: "base64", media_type: mimeType, data: fileBase64 },
        }
      : {
          type: "image",
          source: { type: "base64", media_type: mimeType, data: fileBase64 },
        };

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: {
      effort: "medium",
      format: betaZodOutputFormat(extractionSchema),
    },
    // If the model declines, the API retries on a fallback model for us.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [fileBlock, { type: "text", text: "Read this receipt." }],
      },
    ],
  });

  if (response.stop_reason === "refusal") return { kind: "refused" };
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    return { kind: "unreadable" };
  }
  return { kind: "ok", extraction: response.parsed_output };
}
