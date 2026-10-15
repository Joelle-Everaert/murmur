"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ApiError } from "@/components/stage-error";
import type { AudioEffects } from "@/lib/effects";
import { addToHistory, measurePeaks, type HistoryItem } from "@/lib/history";
import type { Voice } from "@/lib/voices";

type SpeechRequest = { text: string; voice: Voice; effects: AudioEffects; signal: AbortSignal };

class SpeechError extends Error {
  constructor(readonly code: ApiError["code"]) {
    super(code);
  }
}

async function requestSpeech({ text, voice, effects, signal }: SpeechRequest): Promise<HistoryItem> {
  const response = await fetch("/api/tts", {
    method: "POST",
    body: JSON.stringify({ text, voice_id: voice.voice_id, audio_effects: effects }),
    signal,
  });
  if (!response.ok) {
    const { code } = await response.json().catch(() => ({}));
    throw new SpeechError(code === "network" ? "network" : "unknown");
  }
  const blob = await response.blob();
  // An offline context decodes without the user gesture a live AudioContext needs in Safari.
  const audio = await new OfflineAudioContext(1, 1, 44_100)
    .decodeAudioData(await blob.arrayBuffer())
    .catch(() => {
      throw new SpeechError("unknown");
    });
  // The signal stops the fetch but not the decode, so a cancel landing during it would still save the take.
  signal.throwIfAborted();
  return {
    text,
    voice,
    effects,
    createdAt: Date.now(),
    durationMs: audio.duration * 1000,
    // TODO: object URLs are never revoked; fine for a session's takes, revoke them if the history gets a delete.
    url: URL.createObjectURL(blob),
    peaks: measurePeaks(audio.getChannelData(0)),
  };
}

export function useGenerateSpeech() {
  // Kept apart from the mutation's data, which a failed generation would clear: the last speech stays playable.
  const [speech, setSpeech] = useState<HistoryItem | null>(null);
  const mutation = useMutation({
    mutationFn: requestSpeech,
    onSuccess: (generated) => {
      setSpeech(generated);
      addToHistory(generated);
    },
  });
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
