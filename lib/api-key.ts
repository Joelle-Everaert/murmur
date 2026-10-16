"use client";

import { useSyncExternalStore } from "react";

// Generations on the site's key before the visitor needs their own. A UX limit, not a security one: clearing storage
// resets it. The real ceiling is the character cap on the site's key, set on ElevenLabs.
export const FREE_GENERATIONS = 5;
// The failures that are the visitor's to fix once the key is theirs, by HTTP status: a wrong key answers with the
// generic `code: "unauthorized"`, its precise reason only in a legacy `status` field.
export const KEY_ERRORS: Partial<Record<number, KeyError>> = {
  401: "invalid_api_key",
  402: "insufficient_credits",
  403: "insufficient_permissions",
};
export type KeyError = "invalid_api_key" | "insufficient_credits" | "insufficient_permissions";

const KEY = "elevenlabs-key";
const USED = "free-generations-used";

const listeners = new Set<() => void>();

// The storage event keeps other tabs in step.
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// Storage can be blocked: a key then can't be saved, and the counter never moves.
function read(name: string) {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

function write(name: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch {}
  listeners.forEach((listener) => listener());
}

export const getApiKey = () => read(KEY);
export const saveApiKey = (key: string) => write(KEY, key);
export const forgetApiKey = () => write(KEY, null);

export function useApiKey() {
  return useSyncExternalStore(subscribe, getApiKey, () => null);
}

const freeLeft = () => Math.max(0, FREE_GENERATIONS - (Number(read(USED)) || 0));

export function countFreeGeneration() {
  write(USED, String((Number(read(USED)) || 0) + 1));
}

// Null on the server, which can't know the count.
export function useFreeLeft() {
  return useSyncExternalStore(subscribe, freeLeft, () => null);
}

// Read by `apiKey()` in lib/elevenlabs.ts.
export function keyHeaders(key: string | null): HeadersInit {
  return key ? { "x-elevenlabs-key": key } : {};
}
