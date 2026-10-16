import "server-only";
import { ElevenLabsError, listVoices, type SpeechRequest } from "@/lib/elevenlabs";
import { groupWords } from "@/lib/words";

// Long enough to watch the generating state.
const DELAY_MS = 3000;
// Roughly the pace of speech, so the word highlight runs through the preview without real timings.
const CHARS_PER_SECOND = 15;

// Dev only, behind MOCK_TTS: the voice's preview stands in for the speech, so the player, the sphere and the word
// highlight get real audio without spending characters.
export async function mockSpeech({ text, voice_id }: SpeechRequest, key: string | undefined) {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  const voice = (await listVoices(key)).find((voice) => voice.voice_id === voice_id);
  if (!voice?.preview_url) throw new ElevenLabsError("voice_not_found", 404);
  const response = await fetch(voice.preview_url).catch(() => {
    throw new ElevenLabsError("network", 502);
  });
  const characters = [...text];
  return {
    audio: Buffer.from(await response.arrayBuffer()).toString("base64"),
    words: groupWords({
      characters,
      character_start_times_seconds: characters.map((_, i) => i / CHARS_PER_SECOND),
      character_end_times_seconds: characters.map((_, i) => (i + 1) / CHARS_PER_SECOND),
    }),
  };
}
