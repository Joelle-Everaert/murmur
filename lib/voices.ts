export type Voice = {
  voice_id: string;
  name: string;
  labels: string[];
  category: string;
  preview_url: string | null;
};

export const CATEGORIES = ["Narration", "Conversational", "Characters", "Calm"];

// ponytail: mock catalogue served by /api/voices, replaced by the real voices API later.
export const VOICES: Voice[] = [
  { voice_id: "ada", name: "Ada", labels: ["British", "Warm", "Narration"], category: "Narration", preview_url: "mock://ada" },
  { voice_id: "milo", name: "Milo", labels: ["American", "Deep", "Calm"], category: "Calm", preview_url: "mock://milo" },
  { voice_id: "noor", name: "Noor", labels: ["Australian", "Bright", "Chat"], category: "Conversational", preview_url: "mock://noor" },
  { voice_id: "theo", name: "Theo", labels: ["Irish", "Gravelly", "Characters"], category: "Characters", preview_url: "mock://theo" },
  { voice_id: "sana", name: "Sana", labels: ["Indian English", "Soft", "Calm"], category: "Calm", preview_url: "mock://sana" },
  { voice_id: "rune", name: "Rune", labels: ["Swedish", "Upbeat", "Ads"], category: "Conversational", preview_url: "mock://rune" },
];

// Fake speech: ~3 syllables a second, stress drifting slowly.
export function fakeEnvelope() {
  const time = performance.now() / 1000;
  const syllable = Math.max(0, Math.sin(time * Math.PI * 3.2)) ** 2;
  return syllable * (0.35 + 0.65 * Math.abs(Math.sin(time * 0.9)));
}
