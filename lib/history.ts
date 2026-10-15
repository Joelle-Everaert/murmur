"use client";

import { useSyncExternalStore } from "react";
import type { AudioEffects } from "@/lib/effects";
import type { Voice } from "@/lib/voices";

export type HistoryItem = {
  text: string;
  voice: Voice;
  effects: AudioEffects;
  createdAt: number;
  durationMs: number;
  // Object URL of the mp3.
  url: string;
  peaks: number[];
};

export const BARS = 32;

// Kept in memory only: the session's takes, newest first, gone on reload.
let items: HistoryItem[] = [];
const listeners = new Set<() => void>();
const NONE: HistoryItem[] = [];

export function addToHistory(item: HistoryItem) {
  items = [item, ...items];
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHistory() {
  return useSyncExternalStore(subscribe, () => items, () => NONE);
}

// Loudness of each slice of the take, scaled so the loudest bar fills the height.
export function measurePeaks(samples: Float32Array) {
  const size = Math.max(1, Math.floor(samples.length / BARS));
  const levels = Array.from({ length: BARS }, (_, bar) => {
    let sum = 0;
    for (let i = bar * size; i < (bar + 1) * size && i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / size);
  });
  const loudest = Math.max(...levels) || 1;
  return levels.map((level) => 0.14 + 0.86 * (level / loudest));
}
