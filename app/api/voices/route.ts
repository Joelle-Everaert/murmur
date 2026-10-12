import { connection } from "next/server";
import { errorResponse, listVoices } from "@/lib/elevenlabs";

export async function GET() {
  // Request time only: a build-time prerender would need the key and could freeze an error into the static output.
  await connection();
  try {
    return Response.json(await listVoices());
  } catch (error) {
    return errorResponse(error);
  }
}
