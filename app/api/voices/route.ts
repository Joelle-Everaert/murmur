import { VOICES } from "@/lib/voices";

export function GET() {
  return Response.json(VOICES);
}
