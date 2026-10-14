"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ApiError } from "@/components/stage-error";
import type { AudioEffects } from "@/lib/effects";
import type { Voice } from "@/lib/voices";

export type Speech = { url: string; voice: Voice };

type SpeechRequest = { text: string; voice: Voice; effects: AudioEffects; signal: AbortSignal };

class SpeechError extends Error {
  constructor(readonly code: ApiError["code"]) {
    super(code);
  }
}

async function requestSpeech({ text, voice, effects, signal }: SpeechRequest): Promise<Speech> {
  const response = await fetch("/api/tts", {
    method: "POST",
    body: JSON.stringify({ text, voice_id: voice.voice_id, audio_effects: effects }),
    signal,
  });
  if (!response.ok) {
    const { code } = await response.json().catch(() => ({}));
    throw new SpeechError(code === "network" ? "network" : "unknown");
  }
  // TODO: object URLs are never revoked; fine for a session's takes, revoke them if the history gets a delete.
  return { url: URL.createObjectURL(await response.blob()), voice };
}

export function useGenerateSpeech() {
  // Kept apart from the mutation's data, which a failed generation would clear: the last speech stays playable.
  const [speech, setSpeech] = useState<Speech | null>(null);
  const mutation = useMutation({ mutationFn: requestSpeech, onSuccess: setSpeech });
  const controllerRef = useRef<AbortController>(null);
  // A fetch that never reached the server rejects with a plain TypeError, not a SpeechError.
  const error: ApiError | null = mutation.error && {
    code: mutation.error instanceof SpeechError ? mutation.error.code : "network",
  };

  // Resolves to the new speech, or to null when it failed and `error` says why.
  function generate(text: string, voice: Voice, effects: AudioEffects) {
    controllerRef.current = new AbortController();
    return mutation.mutateAsync({ text, voice, effects, signal: controllerRef.current.signal }).catch(() => null);
  }

  // The reset detaches the aborted mutation, so its AbortError never shows up as `error`.
  function cancel() {
    controllerRef.current?.abort();
    mutation.reset();
  }

  return { speech, generating: mutation.isPending, error, generate, cancel };
}
