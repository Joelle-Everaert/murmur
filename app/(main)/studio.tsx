"use client";

import { useEffect, useState } from "react";
import { DownloadIcon, PauseIcon, PlayIcon } from "lucide-react";
import { ParticleSphere } from "@/components/particle-sphere";
import { StageError, type ApiError } from "@/components/stage-error";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { VoicePicker } from "@/components/voice-picker";
import {
  DEFAULT_SETTINGS,
  VoiceSettingsCard,
} from "@/components/voice-settings";
import { usePlayer } from "@/lib/use-player";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { LIMIT, VOICES, type Voice } from "@/lib/voices";

const RATES = [1, 1.5, 2, 0.5];

type Take = { url: string; voice: Voice };

const EXAMPLES = {
  "Bedtime story":
    "The tide came in slowly that evening, folding the last light into the sand. She listened, and for once, the quiet listened back.",
  "Product launch":
    "Today we're introducing something we've been quietly building for a year. It's faster, it's simpler, and it finally feels like it was made for you.",
  "Podcast cold open":
    "So there I was, three in the morning, staring at a spreadsheet that made no sense. And then it hit me: the numbers weren't wrong. I was.",
  "Guided breath":
    "Breathe in slowly through your nose. Hold it for a moment. Now let it go, and feel your shoulders soften as the air leaves you.",
};

export function Studio() {
  const [text, setText] = useState("");
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [voice, setVoice] = useState(VOICES[0]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState<ApiError | null>(null);
  const [generating, setGenerating] = useState(false);
  const [take, setTake] = useState<Take | null>(null);
  const player = usePlayer();
  const theme = useTheme();

  useEffect(() => {
    // ponytail: a failed load shows an empty picker; an error state for the voice list comes later.
    fetch("/api/voices")
      .then((response) => (response.ok ? response.json() : []))
      .catch(() => [])
      .then((list: Voice[]) => {
        setVoices(list);
        // Swap the mock placeholder for a real voice, but keep a voice the user already chose.
        if (list[0]) setVoice((current) => (current === VOICES[0] ? list[0] : current));
      });
  }, []);

  const tooLong = text.length > LIMIT;
  // The stage belongs to the take its player plays, so it keeps that take's voice until a new generation starts.
  const stageVoice = take && !generating ? take.voice : voice;
  const status = generating ? "generating" : player.playing ? "playing" : take ? "ready" : "empty";

  async function generate() {
    player.pause();
    setError(null);
    setGenerating(true);
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        body: JSON.stringify({ text, voice_id: voice.voice_id, ...settings }),
      });
      if (!response.ok) {
        const { code } = await response.json().catch(() => ({}));
        setError(code === "network" ? { code: "network" } : { code: "unknown" });
        return;
      }
      // ponytail: object URLs are never revoked; fine for a session's takes, revoke them if the history gets a delete.
      const url = URL.createObjectURL(await response.blob());
      setTake({ url, voice });
      player.load(url);
    } catch {
      setError({ code: "network" });
    } finally {
      setGenerating(false);
    }
  }

  return (
    <main className="page-container grid flex-1 gap-7 px-4 py-7 sm:px-7 lg:grid-cols-[clamp(380px,36%,520px)_1fr]">
      {/* min-w-0: otherwise the unwrapped chip row widens the grid column past the screen. */}
      <section className="flex min-w-0 flex-col">
        {/* Mobile opens on the stage, so the heading only stays for screen readers. */}
        <p className="text-xs text-ink-2 max-lg:hidden">New generation</p>
        <h1 className="mt-1 text-[32px] leading-tight max-lg:sr-only">
          Write something worth hearing.
        </h1>

        <div className="mt-4 rounded-lg border bg-surface transition focus-within:border-ink max-lg:mt-0">
          <label
            htmlFor="text"
            className="block px-[18px] pt-4 text-xs text-ink-2"
          >
            Text
          </label>
          <textarea
            id="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type your text with audio tags (like [laughs]) to turn into expressive speech…"
            rows={4}
            className="block w-full resize-none bg-transparent px-[18px] pt-2 pb-4 text-[17px] leading-[1.6] outline-none placeholder:text-ink-3"
          />
          <div className="flex justify-end border-t px-[18px] py-3 text-xs text-ink-2">
            <span className={cn("font-mono", tooLong && "text-destructive")}>
              {text.length.toLocaleString("en-US")} /{" "}
              {LIMIT.toLocaleString("en-US")}
            </span>
          </div>
        </div>

        {/* Mobile: one scrolling row, running to the screen edge so the last chip is cut. */}
        <div className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-7 sm:px-7 lg:mx-0 lg:flex-wrap lg:px-0">
          {Object.entries(EXAMPLES).map(([label, example]) => (
            <Button
              key={label}
              variant="outline"
              size="sm"
              onClick={() => setText(example)}
              className="px-2.5 text-xs font-normal"
            >
              {label}
            </Button>
          ))}
        </div>

        <Dialog
          open={pickerOpen}
          onOpenChange={(open) => {
            // Voice previews would talk over the take.
            if (open) player.pause();
            setPickerOpen(open);
          }}
        >
          <DialogTrigger
            aria-label={`Voice: ${voice.name}. Change voice`}
            className="group mt-4 flex cursor-pointer items-center gap-4 rounded-lg border bg-surface p-2.5 pr-3 text-left transition-shadow duration-200 outline-none hover:shadow-around focus-visible:ring-1 focus-visible:ring-ink"
          >
            <span className="size-12 overflow-hidden rounded-sm bg-paper p-1">
              <ParticleSphere
                voiceId={voice.voice_id}
                theme={theme}
                live={false}
              />
            </span>
            <span>
              <span className="block text-sm font-medium">{voice.name}</span>
              <span className="block text-xs text-ink-2">
                {voice.labels.join(" · ")}
              </span>
            </span>
            <span className="mr-2 ml-auto text-sm text-ink-2 group-hover:text-ink">
              Change
            </span>
          </DialogTrigger>
          <VoicePicker
            voices={voices}
            current={voice}
            onChoose={(chosen) => {
              setVoice(chosen);
              setPickerOpen(false);
            }}
          />
        </Dialog>

        <VoiceSettingsCard value={settings} onChange={setSettings} />

        {/* Mobile: pinned to the bottom of the screen while the column scrolls under it. */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-7 sm:px-7 lg:static lg:mx-0 lg:mt-auto lg:bg-transparent lg:p-0 lg:pt-8">
          <Button
            size="lg"
            disabled={!text.trim() || tooLong || generating}
            onClick={generate}
            className="h-13 w-full text-base"
          >
            {generating ? "Generating…" : "Generate speech"}
          </Button>
        </div>
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border bg-surface max-lg:order-first max-lg:min-h-0">
        {error ? (
          <StageError error={error} onRetry={generate} />
        ) : (
          <>
            <div className="flex items-center justify-between px-6 pt-5">
              <span className="text-sm text-ink-2">{stageVoice.name}</span>
              <span
                role="status"
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs",
                  status === "playing" && "border-cobalt text-cobalt",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    status === "empty" && "border border-ink-3",
                    status === "generating" && "animate-pulse bg-ink motion-reduce:animate-none",
                    status === "ready" && "bg-ink",
                    status === "playing" && "animate-pulse bg-cobalt motion-reduce:animate-none",
                  )}
                />
                {status === "empty" && "No take yet"}
                {status === "generating" && "Generating…"}
                {/* The times are hidden from screen readers so the live region doesn't announce every tick. */}
                {status === "ready" && (
                  <>
                    Ready
                    {player.duration > 0 && <span aria-hidden className="font-mono">· {formatSeconds(player.duration)}</span>}
                  </>
                )}
                {status === "playing" && (
                  <>
                    Playing <span aria-hidden className="font-mono">{formatSeconds(player.time)}</span>
                  </>
                )}
              </span>
            </div>

            <div className="relative flex-1 max-lg:h-60 max-lg:flex-none">
              <ParticleSphere
                voiceId={stageVoice.voice_id}
                theme={theme}
                mode={generating ? "generating" : player.playing ? "playing" : "idle"}
                getAmplitude={player.getAmplitude}
                className="absolute inset-0"
              />
            </div>

            <div className="flex items-center gap-4 border-t px-6 py-4 font-mono text-xs text-ink-2">
              <Button
                variant="outline"
                size="icon-lg"
                disabled={!take}
                onClick={() => (player.playing ? player.pause() : take && player.play(take.url))}
                aria-label={player.playing ? "Pause" : "Play"}
              >
                {player.playing ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
              </Button>
              <span>{formatSeconds(player.time)}</span>
              <div className="h-0.5 flex-1 bg-line">
                <div
                  className="h-full bg-cobalt transition-[width] duration-300 ease-linear"
                  style={{ width: `${player.duration ? (player.time / player.duration) * 100 : 0}%` }}
                />
              </div>
              <span>{take && player.duration ? formatSeconds(player.duration) : "-:--"}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!take}
                onClick={() => player.setRate(RATES[(RATES.indexOf(player.rate) + 1) % RATES.length])}
                aria-label={`Playback speed ${player.rate}×`}
                className="font-mono max-sm:hidden"
              >
                {player.rate.toFixed(1)}×
              </Button>
              {take ? (
                <Button asChild variant="outline" size="icon" className="max-sm:hidden">
                  <a href={take.url} download={`murmur-${take.voice.name.split(" ")[0].toLowerCase()}.mp3`} aria-label="Download">
                    <DownloadIcon />
                  </a>
                </Button>
              ) : (
                <Button variant="outline" size="icon" disabled aria-label="Download" className="max-sm:hidden">
                  <DownloadIcon />
                </Button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
