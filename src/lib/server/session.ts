import { cookies } from "next/headers";
import {
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "./session-token";

// Server only: reads APP_PASSCODE and the httpOnly session cookie.

const COOKIE_NAME = "expense_ai_session";

/** The passcode from the environment, or null if it isn't set (then everything stays locked). */
export function getAppPasscode(): string | null {
  const passcode = process.env.APP_PASSCODE?.trim();
  return passcode ? passcode : null;
}

/** True when this request carries a valid, unexpired session cookie. */
export async function hasValidSession(): Promise<boolean> {
  const passcode = getAppPasscode();
  if (!passcode) return false;
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifySessionToken(token, passcode, Date.now());
}

export async function startSession(passcode: string): Promise<void> {
  (await cookies()).set(COOKIE_NAME, createSessionToken(passcode, Date.now()), {
    httpOnly: true, // page scripts can't read it
    secure: process.env.NODE_ENV === "production", // https only once deployed
    sameSite: "strict", // other sites can't send it
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}
