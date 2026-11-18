"use client";

import { useEffect, useState } from "react";
import { checkSession, lock } from "../lib/session-client";
import { ExpenseApp } from "./ExpenseApp";
import { PasscodeScreen } from "./PasscodeScreen";

type GateState =
  | { status: "checking" }
  | { status: "locked"; notice: string | null }
  | { status: "unlocked" };

/**
 * Shows the passcode screen until the server says this browser is unlocked.
 * This is only the screen: the real protection is the server check on every AI request.
 */
export function AppGate() {
  const [gate, setGate] = useState<GateState>({ status: "checking" });

  useEffect(() => {
    let isActive = true;
    void checkSession().then((unlocked) => {
      if (isActive) setGate(unlocked ? { status: "unlocked" } : { status: "locked", notice: null });
    });
    return () => {
      isActive = false;
    };
  }, []);

  async function handleLock() {
    await lock();
    setGate({ status: "locked", notice: "Locked. Enter the passcode to use the app again." });
  }

  if (gate.status === "checking") {
    return <p className="text-sm text-mist">Checking access…</p>;
  }
  if (gate.status === "locked") {
    return (
      <PasscodeScreen notice={gate.notice} onUnlocked={() => setGate({ status: "unlocked" })} />
    );
  }
  return (
    <ExpenseApp
      onLock={() => void handleLock()}
      onSessionExpired={() =>
        setGate({
          status: "locked",
          notice: "Your session ended. Enter the passcode again to keep reading receipts.",
        })
      }
    />
  );
}
