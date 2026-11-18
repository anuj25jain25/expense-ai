import { z } from "zod";
import { createAttemptLimiter } from "../../../lib/server/attempt-limiter";
import {
  endSession,
  getAppPasscode,
  hasValidSession,
  startSession,
} from "../../../lib/server/session";
import { passcodeMatches } from "../../../lib/server/session-token";

const LOCKOUT_MINUTES = 15;
const limiter = createAttemptLimiter({
  maxFailures: 5,
  windowMs: LOCKOUT_MINUTES * 60 * 1000,
});

const unlockSchema = z.object({ passcode: z.string().min(1).max(200) });

function errorReply(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/** Who's asking, for the guess limit. Never logged. */
function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Is this browser unlocked? */
export async function GET() {
  return Response.json({ unlocked: await hasValidSession() });
}

/** Unlock with the passcode. */
export async function POST(request: Request) {
  const passcode = getAppPasscode();
  if (!passcode) {
    console.error("[session] APP_PASSCODE is not set, so the app stays locked");
    return errorReply("The app isn't set up yet. Add APP_PASSCODE on the server.", 500);
  }

  const key = clientKey(request);
  const now = Date.now();
  if (limiter.isBlocked(key, now)) {
    return errorReply(
      `Too many wrong tries. Wait ${LOCKOUT_MINUTES} minutes and try again.`,
      429,
    );
  }

  const body = unlockSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return errorReply("Enter the passcode.", 400);

  if (!passcodeMatches(body.data.passcode, passcode)) {
    limiter.recordFailure(key, now);
    console.warn("[session] Wrong passcode attempt");
    return errorReply("That passcode isn't right.", 401);
  }

  limiter.reset(key);
  await startSession(passcode);
  return Response.json({ unlocked: true });
}

/** Lock this browser again. */
export async function DELETE() {
  await endSession();
  return Response.json({ unlocked: false });
}
