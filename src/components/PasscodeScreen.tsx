"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { unlock } from "../lib/session-client";
import { inputClassName } from "./FormField";

type PasscodeScreenProps = {
  /** Shown above the form, e.g. when a session ran out mid-use. */
  notice: string | null;
  onUnlocked: () => void;
};

/** Locked state: asks for the passcode before any AI request is allowed. */
export function PasscodeScreen({ notice, onUnlocked }: PasscodeScreenProps) {
  const inputId = useId();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passcode) {
      setError("Enter the passcode.");
      return;
    }
    setIsChecking(true);
    setError(null);
    const result = await unlock(passcode);
    setIsChecking(false);
    if (result.ok) {
      onUnlocked();
    } else {
      setError(result.message);
      setPasscode("");
    }
  }

  return (
    <section aria-labelledby="passcode-heading" className="receipt-slip rounded-t-2xl bg-navy-900 px-5 pt-6">
      <h2 id="passcode-heading" className="font-display text-2xl font-semibold text-ink">
        Enter the passcode
      </h2>
      <p className="mt-1 text-sm text-mist">
        {notice ?? "This app is private. Enter the passcode to start reading receipts."}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 border-t border-dashed border-navy-600 pt-5">
        <label htmlFor={inputId} className="block text-sm font-medium text-mist">
          Passcode
        </label>
        <input
          id={inputId}
          type="password"
          autoComplete="current-password"
          autoFocus
          value={passcode}
          onChange={(event) => setPasscode(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`${inputClassName} mt-1`}
        />
        {error && (
          <p id={`${inputId}-error`} role="alert" className="mt-2 text-sm text-coral">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isChecking}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-navy-950 hover:bg-accent-strong disabled:cursor-wait disabled:opacity-60"
        >
          {isChecking ? "Checking…" : "Unlock"}
        </button>
      </form>
    </section>
  );
}
