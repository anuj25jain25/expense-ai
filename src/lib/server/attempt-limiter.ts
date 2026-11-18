/**
 * Slows down passcode guessing: after `maxFailures` wrong tries from one
 * address, that address is blocked until the window passes.
 *
 * Kept in memory, so it's best effort: each server instance has its own count
 * and a restart clears it. A long passcode is still the real protection.
 */
export function createAttemptLimiter({
  maxFailures,
  windowMs,
}: {
  maxFailures: number;
  windowMs: number;
}) {
  const failures = new Map<string, { count: number; firstAt: number }>();

  function current(key: string, nowMs: number) {
    const entry = failures.get(key);
    if (entry && nowMs - entry.firstAt >= windowMs) {
      failures.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    isBlocked(key: string, nowMs: number): boolean {
      return (current(key, nowMs)?.count ?? 0) >= maxFailures;
    },
    recordFailure(key: string, nowMs: number): void {
      const entry = current(key, nowMs);
      if (entry) entry.count += 1;
      else failures.set(key, { count: 1, firstAt: nowMs });
    },
    reset(key: string): void {
      failures.delete(key);
    },
  };
}
