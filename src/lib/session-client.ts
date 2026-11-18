import { z } from "zod";
import { errorReplySchema } from "./receipt";

const sessionReplySchema = z.object({ unlocked: z.boolean() });

/** Asks the server whether this browser is unlocked. Network trouble counts as locked. */
export async function checkSession(): Promise<boolean> {
  try {
    const response = await fetch("/api/session", { cache: "no-store" });
    const reply = sessionReplySchema.safeParse(await response.json());
    return reply.success && reply.data.unlocked;
  } catch (error) {
    console.error("Could not check the session", error);
    return false;
  }
}

export type UnlockResult = { ok: true } | { ok: false; message: string };

/** Sends the passcode. The server sets an httpOnly cookie if it's right. */
export async function unlock(passcode: string): Promise<UnlockResult> {
  let response: Response;
  try {
    response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
  } catch (error) {
    console.error("Unlock request failed", error);
    return { ok: false, message: "Couldn't reach the server. Check your connection and try again." };
  }
  if (response.ok) return { ok: true };

  const reply = errorReplySchema.safeParse(await response.json().catch(() => null));
  return {
    ok: false,
    message: reply.success ? reply.data.error : `Unlock failed (error ${response.status}).`,
  };
}

/** Locks this browser again. */
export async function lock(): Promise<void> {
  try {
    await fetch("/api/session", { method: "DELETE" });
  } catch (error) {
    console.error("Lock request failed", error);
  }
}
