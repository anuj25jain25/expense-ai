"use client";

import { useSyncExternalStore } from "react";
import type { Receipt } from "./receipt";
import {
  makeSavedReceipts,
  parseStoredReceipts,
  sortNewestFirst,
  type SavedReceipt,
} from "./saved-receipt";

/** Versioned key, so a future data shape can migrate cleanly. */
const STORAGE_KEY = "expense-ai:receipts:v1";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedReceipts: SavedReceipt[] = [];

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    // Private mode or blocked storage: behave like an empty list.
    console.warn("localStorage is not available", error);
    return null;
  }
}

/** Re-parses only when the stored text changed, so React gets a stable array. */
function getSnapshot(): SavedReceipt[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    const { receipts, skipped } = parseStoredReceipts(raw);
    if (skipped > 0) console.warn(`Skipped ${skipped} invalid saved receipt(s)`);
    cachedReceipts = receipts;
  }
  return cachedReceipts;
}

/** On the server there is no localStorage yet: null means "still loading". */
function getServerSnapshot(): null {
  return null;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Keeps two open tabs in sync.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Writes the whole list. Returns false if the browser refused (full or blocked). */
function writeReceipts(receipts: SavedReceipt[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
  } catch (error) {
    console.error("Could not save receipts to localStorage", error);
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/** All saved receipts, newest first. `null` until the browser has loaded them. */
export function useSavedReceipts(): SavedReceipt[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Saves every receipt from one read in a single write: all of them or none. */
export function addSavedReceipts(receipts: Receipt[]): boolean {
  const saved = makeSavedReceipts(receipts, new Date());
  return writeReceipts(sortNewestFirst([...saved, ...getSnapshot()]));
}

export function updateSavedReceipt(id: string, receipt: Receipt): boolean {
  return writeReceipts(
    getSnapshot().map((saved) => (saved.id === id ? { ...saved, ...receipt } : saved)),
  );
}

export function deleteSavedReceipt(id: string): boolean {
  return writeReceipts(getSnapshot().filter((saved) => saved.id !== id));
}
