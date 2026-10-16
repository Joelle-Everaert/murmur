export type Voice = {
  voice_id: string;
  name: string;
  labels: string[];
  // The voice's use case from ElevenLabs, e.g. "Narrative story"; null when it has none.
  category: string | null;
  gender: string | null;
  preview_url: string | null;
};

// ElevenLabs names read "River - Relaxed, Neutral, Informative"; the labels already say the second half.
export function shortName(voice: Voice) {
  return voice.name.split(" - ")[0];
}

export function downloadName(voice: Voice) {
  return `murmur-${shortName(voice).toLowerCase()}.mp3`;
}

// Max characters per generation, checked by the editor and by /api/tts/timestamps.
export const LIMIT = 500;

// Fake speech: ~3 syllables a second, stress drifting slowly.
export function fakeEnvelope() {
  const time = performance.now() / 1000;
  const syllable = Math.max(0, Math.sin(time * Math.PI * 3.2)) ** 2;
  return syllable * (0.35 + 0.65 * Math.abs(Math.sin(time * 0.9)));
}
