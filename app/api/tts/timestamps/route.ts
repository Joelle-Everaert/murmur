import { errorResponse, readSpeechRequest, speakWithTimestamps } from "@/lib/elevenlabs";

export async function POST(request: Request) {
  try {
    return Response.json(await speakWithTimestamps(await readSpeechRequest(request)));
  } catch (error) {
    return errorResponse(error);
  }
}
