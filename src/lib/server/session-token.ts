import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** How long an unlocked browser stays unlocked. */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Compares a typed passcode to the real one in constant time, so the response
 * time doesn't leak how many characters were right. Hashing first makes both
 * sides the same length, which timingSafeEqual requires.
 */
export function passcodeMatches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function sign(expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`expense-ai-session:${expiresAt}`).digest("base64url");
}

/**
 * A session token is "<expiry>.<signature>". It's signed with the passcode,
 * so it can't be forged, and changing APP_PASSCODE signs everyone out.
 */
export function createSessionToken(secret: string, nowMs: number): string {
  const expiresAt = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS;
  return `${expiresAt}.${sign(expiresAt, secret)}`;
}

/** True only for an unexpired token signed with this secret. */
export function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowMs: number,
): boolean {
  if (!token) return false;
  const match = /^(\d{1,12})\.([A-Za-z0-9_-]+)$/.exec(token);
  if (!match) return false;

  const expiresAt = Number(match[1]);
  if (expiresAt * 1000 <= nowMs) return false;

  const given = Buffer.from(match[2] ?? "");
  const expected = Buffer.from(sign(expiresAt, secret));
  return given.length === expected.length && timingSafeEqual(given, expected);
}
