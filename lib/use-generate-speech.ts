"use client";

import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ApiError } from "@/components/stage-error";
import { countFreeGeneration, getApiKey, KEY_ERRORS, keyHeaders } from "@/lib/api-key";
import type { AudioEffects } from "@/lib/effects";
import { addToHistory, measurePeaks, useHistory, type HistoryItem } from "@/lib/history";
import type { Voice } from "@/lib/voices";
import type { Word } from "@/lib/words";

type SpeechRequest = { text: string; voice: Voice; effects: AudioEffects; signal: AbortSignal };

class SpeechError extends Error {
  constructor(readonly code: ApiError["code"]) {
    super(code);
  }
}

async function requestSpeech({ text, voice, effects, signal }: SpeechRequest): Promise<HistoryItem> {
  const ownKey = getApiKey();
  const response = await fetch("/api/tts/timestamps", {
    method: "POST",
    headers: keyHeaders(ownKey),
    body: JSON.stringify({ text, voice_id: voice.voice_id, audio_effects: effects }),
    signal,
  });
  if (!response.ok) {
    const keyError = ownKey && KEY_ERRORS[response.status];
    if (keyError) throw new SpeechError(keyError);
    const { code } = await response.json().catch(() => ({}));
    throw new SpeechError(code === "network" ? "network" : "unknown");
  }
  if (!ownKey) countFreeGeneration();
  const { audio: base64, words }: { audio: string; words: Word[] } = await response.json();
  const blob = await (await fetch(`data:audio/mpeg;base64,${base64}`)).blob();

  // Decoded only to measure the duration and the waveform. An offline context needs no user gesture, unlike a live
  // AudioContext in Safari. If decoding fails, the take is kept with a flat waveform: its characters are already paid for.
  const decoder = new OfflineAudioContext(1, 1, 44_100);
  const audio = await decoder.decodeAudioData(await blob.arrayBuffer()).catch(() => null);

  // Cancelling aborts the fetch, not the decode, so a cancel that lands during the decode is checked here.
  signal.throwIfAborted();

  const url = URL.createObjectURL(blob);
  return {
    text,
    voice,
    effects,
    createdAt: Date.now(),
    durationMs: (audio?.duration ?? (await mediaDuration(url))) * 1000,
    audio: blob,
    url,
    peaks: measurePeaks(audio?.getChannelData(0) ?? new Float32Array()),
    words,
  };
}

function mediaDuration(url: string) {
  return new Promise<number>((resolve) => {
    const media = new Audio(url);
    media.onloadedmetadata = () => resolve(media.duration);
    media.onerror = () => resolve(0);
  });
}

export function useGenerateSpeech() {
  // The newest take, read from the history rather than the mutation's data, which a failed generation would clear.
  const speech = useHistory()?.[0] ?? null;
  const mutation = useMutation({ mutationFn: requestSpeech, onSuccess: addToHistory });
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
