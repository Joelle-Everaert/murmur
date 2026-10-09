import "server-only";
import { LIMIT, type Voice } from "@/lib/voices";
import { groupWords, type Alignment } from "@/lib/words";

const API = "https://api.elevenlabs.io";
const MODEL = "eleven_multilingual_v2";
// 192 kbps needs the Creator tier; the key is on the free plan.
const OUTPUT_FORMAT = "mp3_44100_128";

// Codes and statuses are ElevenLabs' own, forwarded unchanged: https://elevenlabs.io/docs/eleven-api/resources/errors
// Two exceptions have no ElevenLabs code to forward: `network` (they never answered) and `unknown` (an error body without `detail.code`).
export class ElevenLabsError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

export function errorResponse(error: unknown) {
  const { code, status } = error instanceof ElevenLabsError ? error : new ElevenLabsError("unknown", 500);
  return Response.json({ code }, { status });
}

async function request(path: string, init?: RequestInit) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new ElevenLabsError("missing_api_key", 401);

  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      ...init,
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
    });
  } catch {
    throw new ElevenLabsError("network", 502);
  }
  if (response.ok) return response;

  const { detail } = await response.json().catch(() => ({}));
  throw new ElevenLabsError(detail?.code ?? "unknown", response.status);
}

type ApiVoice = {
  voice_id: string;
  name: string;
  labels?: Record<string, string>;
  preview_url?: string | null;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Not "use cache": an error thrown across that boundary loses its class, so every failure would read as `unknown`.
export async function listVoices(): Promise<Voice[]> {
  const response = await request("/v2/voices?page_size=100&voice_type=default");
  const { voices }: { voices: ApiVoice[] } = await response.json();
  return voices.map(({ voice_id, name, labels = {}, preview_url }) => ({
    voice_id,
    name,
    labels: [labels.accent, labels.description, labels.gender].filter((label) => !!label).map(capitalize),
    category: labels.use_case ? capitalize(labels.use_case.replaceAll("_", " ")) : null,
    preview_url: preview_url ?? null,
  }));
}

export type SpeechRequest = {
  text: string;
  voice_id: string;
  stability: number;
  similarity_boost: number;
};

const unit = (value: unknown, fallback: number) =>
  value === undefined ? fallback : typeof value === "number" && value >= 0 && value <= 1 ? value : NaN;

// Validates a client body, rejecting it with the code ElevenLabs itself would use.
export async function readSpeechRequest(request: Request): Promise<SpeechRequest> {
  const body = await request.json().catch(() => {
    throw new ElevenLabsError("malformed_json", 400);
  });
  if (typeof body?.text !== "string" || typeof body.voice_id !== "string" || !body.voice_id) {
    throw new ElevenLabsError("missing_required_field", 400);
  }
  const { text, voice_id } = body;
  if (!text.trim()) throw new ElevenLabsError("empty_text", 400);
  if (text.length > LIMIT) throw new ElevenLabsError("text_too_long", 400);
  const stability = unit(body.stability, 0.5);
  const similarity_boost = unit(body.similarity_boost, 0.75);
  if (Number.isNaN(stability) || Number.isNaN(similarity_boost)) throw new ElevenLabsError("invalid_voice_settings", 400);
  return { text, voice_id, stability, similarity_boost };
}

function speechInit({ text, stability, similarity_boost }: SpeechRequest): RequestInit {
  return {
    method: "POST",
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability, similarity_boost } }),
  };
}

export async function speak(speech: SpeechRequest) {
  const response = await request(
    `/v1/text-to-speech/${encodeURIComponent(speech.voice_id)}?output_format=${OUTPUT_FORMAT}`,
    speechInit(speech),
  );
  return response.body;
}

export async function speakWithTimestamps(speech: SpeechRequest) {
  const response = await request(
    `/v1/text-to-speech/${encodeURIComponent(speech.voice_id)}/with-timestamps?output_format=${OUTPUT_FORMAT}`,
    speechInit(speech),
  );
  const { audio_base64, alignment }: { audio_base64: string; alignment: Alignment | null } = await response.json();
  return { audio: audio_base64, words: alignment ? groupWords(alignment) : [] };
}
