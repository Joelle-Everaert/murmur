import { connection } from "next/server";
import { apiKey, errorResponse, listVoices } from "@/lib/elevenlabs";

// Settings also calls it with the visitor's key, to check that key before saving it: listing voices costs nothing.
export async function GET(request: Request) {
  // Request time only: a build-time prerender would need the key and could freeze an error into the static output.
  await connection();
  try {
    return Response.json(await listVoices(apiKey(request)));
  } catch (error) {
    return errorResponse(error);
  }
}
