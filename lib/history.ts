"use client";

import { useSyncExternalStore } from "react";
import type { AudioEffects } from "@/lib/effects";
import type { Voice } from "@/lib/voices";
import type { Word } from "@/lib/words";

export type HistoryItem = {
  text: string;
  voice: Voice;
  effects: AudioEffects;
  createdAt: number;
  durationMs: number;
  audio: Blob;
  // Object URL of `audio`, recreated when the take is read back after a reload.
  url: string;
  peaks: number[];
  // Empty when ElevenLabs sent no alignment: the text then stays plain while it plays.
  words: Word[];
};

export const PEAKS = 200;

const STORE = "takes";

function settle<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openDatabase() {
  const request = indexedDB.open("murmur", 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "createdAt" });
  return settle(request);
}

// Opened on the first query, then shared by every later one.
let database: Promise<IDBDatabase> | undefined;

async function query<T>(mode: IDBTransactionMode, run: (takes: IDBObjectStore) => IDBRequest<T>) {
  database ??= openDatabase();
  return settle(run((await database).transaction(STORE, mode).objectStore(STORE)));
}

// Newest first. Null until the stored takes are read back, so the empty state doesn't flash before them.
let items: HistoryItem[] | null = null;
let restoring = false;
const listeners = new Set<() => void>();

function update(next: HistoryItem[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

// The browser can refuse IndexedDB (storage blocked in its settings). Nothing is restored then, and the takes of the
// visit only stay in memory until the page reloads.
async function restore() {
  const stored = await query("readonly", (takes) => takes.getAll() as IDBRequest<HistoryItem[]>).catch(() => []);
  const restored = stored.reverse().map((take) => ({ ...take, url: URL.createObjectURL(take.audio) }));
  update([...(items ?? []), ...restored]);
}

export function addToHistory(item: HistoryItem) {
  update([item, ...(items ?? [])]);
  // A take that can't be saved (storage refused or full) still shows, until the page reloads.
  query("readwrite", (takes) => takes.put(item)).catch(() => {});
}

export function removeFromHistory(item: HistoryItem) {
  update((items ?? []).filter((other) => other !== item));
  URL.revokeObjectURL(item.url);
  query("readwrite", (takes) => takes.delete(item.createdAt)).catch(() => {});
}

// Restored on the first subscription, which only happens in the browser.
function subscribe(listener: () => void) {
  if (!restoring) {
    restoring = true;
    restore();
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHistory() {
  return useSyncExternalStore(subscribe, () => items, () => null);
}

// Loudness of each slice of the take, scaled so the loudest one fills the height.
export function measurePeaks(samples: Float32Array) {
  const size = Math.max(1, Math.floor(samples.length / PEAKS));
  const levels = Array.from({ length: PEAKS }, (_, peak) => {
    let sum = 0;
    for (let i = peak * size; i < (peak + 1) * size && i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / size);
  });
  const loudest = Math.max(...levels) || 1;
  return levels.map((level) => level / loudest);
}
