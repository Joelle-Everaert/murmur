"use client";

import { useQuery } from "@tanstack/react-query";
import type { Voice } from "@/lib/voices";

async function fetchVoices(): Promise<Voice[]> {
  const response = await fetch("/api/voices");
  if (!response.ok) throw new Error(`GET /api/voices ${response.status}`);
  return response.json();
}

export function useVoices() {
  // The list doesn't change during a visit, so it loads once and every caller shares it.
  return useQuery({ queryKey: ["voices"], queryFn: fetchVoices, staleTime: Infinity });
}
