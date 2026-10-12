"use client";

import { useState } from "react";
import { DownloadIcon, PauseIcon, PlayIcon } from "lucide-react";
import { Skeleton } from "@/components/loading";
import { ParticleSphere } from "@/components/particle-sphere";
import { StageError } from "@/components/stage-error";
import { Status } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { VoicePicker } from "@/components/voice-picker";
import {
  DEFAULT_SETTINGS,
  VoiceSettingsCard,
} from "@/components/voice-settings";
import { usePlayer } from "@/lib/use-player";
import { useGenerateSpeech } from "@/lib/use-generate-speech";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { useVoices } from "@/lib/use-voices";
import { LIMIT, type Voice } from "@/lib/voices";

const RATES = [1, 1.5, 2, 0.5];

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
  const voices = useVoices();
  const [chosenVoice, setChosenVoice] = useState<Voice | null>(null);
  // The first voice the API lists, until the user picks one.
  const voice = chosenVoice ?? voices.data?.[0] ?? null;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const { speech, generating, error, generate } = useGenerateSpeech();
  const player = usePlayer();
  const theme = useTheme();

  const tooLong = text.length > LIMIT;
  // The stage belongs to the speech its player plays, so it keeps that speech's voice until a new generation starts.
  const stageVoice = speech && !generating ? speech.voice : voice;
  const voicesLoading = !stageVoice && voices.isPending;
  const status = voicesLoading
    ? "loading"
    : generating
      ? "generating"
      : player.playing
        ? "playing"
        : speech
          ? "ready"
          : "empty";

  async function generateSpeech() {
    if (!voice) return;
    player.pause();
    const generated = await generate(text, voice, settings);
    if (generated) player.load(generated.url);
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
            // Voice previews would talk over the speech.
            if (open) player.pause();
            setPickerOpen(open);
          }}
        >
          <DialogTrigger
            aria-label={voice ? `Voice: ${voice.name}. Change voice` : "Choose a voice"}
            className="group mt-4 flex cursor-pointer items-center gap-4 rounded-lg border bg-surface p-2.5 pr-3 text-left transition-shadow duration-200 outline-none hover:shadow-around focus-visible:ring-1 focus-visible:ring-ink"
          >
            <span className="size-12 overflow-hidden rounded-sm bg-paper p-1">
              {voice && (
                <ParticleSphere
                  voiceId={voice.voice_id}
                  theme={theme}
                  live={false}
                />
              )}
            </span>
            {voice ? (
              <span>
                <span className="block text-sm font-medium">{voice.name}</span>
                <span className="block text-xs text-ink-2">
                  {voice.labels.join(" · ")}
                </span>
              </span>
            ) : voices.isError ? (
              <span className="text-sm text-ink-2">Voices didn’t load</span>
            ) : (
              <span className="space-y-2">
                <Skeleton className="h-3.5 w-24 rounded-full" />
                <Skeleton className="h-2.5 w-40 rounded-full" />
              </span>
            )}
            <span className="mr-2 ml-auto text-sm text-ink-2 group-hover:text-ink">
              Change
            </span>
          </DialogTrigger>
          <VoicePicker
            current={voice}
            onChoose={(chosen) => {
              setChosenVoice(chosen);
              setPickerOpen(false);
            }}
          />
        </Dialog>

        <VoiceSettingsCard value={settings} onChange={setSettings} />

        {/* Mobile: pinned to the bottom of the screen while the column scrolls under it. */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-7 sm:px-7 lg:static lg:mx-0 lg:mt-auto lg:bg-transparent lg:p-0 lg:pt-8">
          <Button
            size="lg"
            disabled={!text.trim() || tooLong || generating || !voice}
            onClick={generateSpeech}
            className="h-13 w-full text-base"
          >
            {generating ? "Generating…" : "Generate speech"}
          </Button>
        </div>
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border bg-surface max-lg:order-first max-lg:min-h-0">
        {error ? (
          <StageError error={error} onRetry={generateSpeech} />
        ) : (
          <>
            <div className="flex items-center justify-between px-6 pt-5">
              <span className="text-sm text-ink-2">
                {stageVoice?.name ?? (voicesLoading && <Skeleton className="h-3.5 w-24 rounded-full" />)}
              </span>
              <Status status={status} time={player.time} duration={player.duration} />
            </div>

            <div className="relative flex-1 max-lg:h-60 max-lg:flex-none">
              <ParticleSphere
                voiceId={stageVoice?.voice_id ?? ""}
                theme={theme}
                mode={voicesLoading ? "loading" : generating ? "generating" : player.playing ? "playing" : "idle"}
                getAmplitude={player.getAmplitude}
                className="absolute inset-0"
              />
            </div>

            <div className="flex items-center gap-4 border-t px-6 py-4 font-mono text-xs text-ink-2">
              <Button
                variant="outline"
                size="icon-lg"
                disabled={!speech}
                onClick={() => (player.playing ? player.pause() : speech && player.play(speech.url))}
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
              <span>{speech && player.duration ? formatSeconds(player.duration) : "-:--"}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!speech}
                onClick={() => player.setRate(RATES[(RATES.indexOf(player.rate) + 1) % RATES.length])}
                aria-label={`Playback speed ${player.rate}×`}
                className="font-mono max-sm:hidden"
              >
                {player.rate.toFixed(1)}×
              </Button>
              {speech ? (
                <Button asChild variant="outline" size="icon" className="max-sm:hidden">
                  <a href={speech.url} download={`murmur-${speech.voice.name.split(" ")[0].toLowerCase()}.mp3`} aria-label="Download">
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
