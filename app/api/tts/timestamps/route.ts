import { apiKey, errorResponse, readSpeechRequest, speakWithTimestamps } from "@/lib/elevenlabs";
import { mockSpeech } from "@/lib/mock-speech";

// `next dev` only: a MOCK_TTS left in a deployment's settings must never stand in for real speech.
const speak = process.env.NODE_ENV === "development" && process.env.MOCK_TTS ? mockSpeech : speakWithTimestamps;

export async function POST(request: Request) {
  try {
    return Response.json(await speak(await readSpeechRequest(request), apiKey(request)));
  } catch (error) {
    return errorResponse(error);
  }
}
