import { errorResponse, readSpeechRequest, speak } from "@/lib/elevenlabs";

export async function POST(request: Request) {
  try {
    const audio = await speak(await readSpeechRequest(request));
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg" } });
  } catch (error) {
    return errorResponse(error);
  }
}
