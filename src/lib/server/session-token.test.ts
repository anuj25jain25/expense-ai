import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  passcodeMatches,
  verifySessionToken,
} from "./session-token.ts";
import { createAttemptLimiter } from "./attempt-limiter.ts";

const SECRET = "correct-horse-battery";
const NOW = Date.UTC(2026, 10, 17, 12, 0, 0);

test("passcode must match exactly", () => {
  assert.equal(passcodeMatches("correct-horse-battery", SECRET), true);
  assert.equal(passcodeMatches("correct-horse-batter", SECRET), false);
  assert.equal(passcodeMatches("Correct-horse-battery", SECRET), false);
  assert.equal(passcodeMatches("", SECRET), false);
});

test("a fresh token is valid", () => {
  assert.equal(verifySessionToken(createSessionToken(SECRET, NOW), SECRET, NOW), true);
});

test("a token expires after 30 days", () => {
  const token = createSessionToken(SECRET, NOW);
  const almost = NOW + (SESSION_MAX_AGE_SECONDS - 60) * 1000;
  const after = NOW + (SESSION_MAX_AGE_SECONDS + 1) * 1000;
  assert.equal(verifySessionToken(token, SECRET, almost), true);
  assert.equal(verifySessionToken(token, SECRET, after), false);
});

test("changing APP_PASSCODE signs everyone out", () => {
  const token = createSessionToken(SECRET, NOW);
  assert.equal(verifySessionToken(token, "a-new-passcode", NOW), false);
});

test("forged, edited, or missing tokens are rejected", () => {
  const token = createSessionToken(SECRET, NOW);
  const [expiry, signature] = token.split(".");
  const furtherExpiry = String(Number(expiry) + 999_999);
  for (const bad of [
    undefined,
    "",
    "garbage",
    `${expiry}.`,
    `${furtherExpiry}.${signature}`, // pushed the expiry date
    `${expiry}.${signature}x`,
    `${expiry}.${"A".repeat(signature?.length ?? 10)}`,
  ]) {
    assert.equal(verifySessionToken(bad, SECRET, NOW), false, `"${bad}" should be rejected`);
  }
});

test("blocks an address after 5 wrong tries, then lets it try again later", () => {
  const limiter = createAttemptLimiter({ maxFailures: 5, windowMs: 15 * 60_000 });
  for (let i = 0; i < 4; i += 1) limiter.recordFailure("1.2.3.4", NOW);
  assert.equal(limiter.isBlocked("1.2.3.4", NOW), false);
  limiter.recordFailure("1.2.3.4", NOW);
  assert.equal(limiter.isBlocked("1.2.3.4", NOW), true);
  assert.equal(limiter.isBlocked("5.6.7.8", NOW), false, "other people aren't affected");
  assert.equal(limiter.isBlocked("1.2.3.4", NOW + 15 * 60_000), false, "unblocked after the window");
});

test("a correct passcode clears the wrong-try count", () => {
  const limiter = createAttemptLimiter({ maxFailures: 2, windowMs: 60_000 });
  limiter.recordFailure("ip", NOW);
  limiter.reset("ip");
  limiter.recordFailure("ip", NOW);
  assert.equal(limiter.isBlocked("ip", NOW), false);
});
