import { VOICES, type Voice } from "@/lib/voices";

export type HistoryItem = {
  text: string;
  voice: Voice;
  createdAt: number;
  durationMs: number;
  // Object URL of the mp3; null for mock rows, which have no audio.
  url: string | null;
};

const [ada, milo, noor, theo, sana, rune] = VOICES;
const HOUR = 3_600_000;
const now = Date.now();

// ponytail: mock rows until the generate flow pushes real ones.
export const MOCK_HISTORY: HistoryItem[] = [
  { text: "The tide came in slowly that evening, folding the last light into the sand.", voice: ada, createdAt: now - 20_000, durationMs: 10_000, url: null },
  { text: "Welcome back to Field Notes. This week, we're talking about the sound of empty rooms and why we fill them.", voice: noor, createdAt: now - 1.5 * HOUR, durationMs: 7_000, url: null },
  { text: "Breathe in for four. Hold for four. And slowly let it all go.", voice: sana, createdAt: now - 3 * HOUR, durationMs: 9_000, url: null },
  { text: "Meet Lumen, the desk lamp that learns when you like to work.", voice: rune, createdAt: now - 26 * HOUR, durationMs: 5_000, url: null },
  { text: "“You're late,” said the ferryman, without looking up from the water.", voice: theo, createdAt: now - 30 * HOUR, durationMs: 4_000, url: null },
  { text: "Chapter one. The house on Orchard Street had been empty for eleven years before the lights came back on.", voice: milo, createdAt: now - 9 * 24 * HOUR, durationMs: 6_000, url: null },
];
