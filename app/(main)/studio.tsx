"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { DownloadIcon, LoaderCircleIcon, PauseIcon, PlayIcon, RotateCcwIcon, RotateCwIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { EffectsSummary } from "@/components/effects-summary";
import { EffectsCard } from "@/components/effects-card";
import { ExampleChips } from "@/components/example-chips";
import { Skeleton } from "@/components/loading";
import { ParticleSphere } from "@/components/particle-sphere";
import { openSettings } from "@/components/settings-dialog";
import { FreeGenerationsUsed, StageError } from "@/components/stage-error";
import { SpokenText } from "@/components/spoken-text";
import { Status } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { VoicePicker } from "@/components/voice-picker";
import { Waveform } from "@/components/waveform";
import { useApiKey, useFreeLeft } from "@/lib/api-key";
import type { AudioEffects } from "@/lib/effects";
import { EASE_OUT, useEntrance } from "@/lib/use-entrance";
import { usePlayer } from "@/lib/use-player";
import { useGenerateSpeech } from "@/lib/use-generate-speech";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { useVoices } from "@/lib/use-voices";
import { LIMIT, downloadName, type Voice } from "@/lib/voices";

const RATES = [1, 1.5, 2, 0.5];

const EXAMPLES = {
  "Bedtime story":
    "The tide came in slowly that evening, folding the last light into the sand. [whispers] She listened, and for once, the quiet listened back.",
  "Product launch":
    "[excited] Today we're introducing something we've been quietly building for a year. It's faster, it's simpler, and it finally feels like it was made for you.",
  "Podcast cold open":
    "So there I was, three in the morning, staring at a spreadsheet that made no sense. [sighs] And then it hit me: the numbers weren't wrong. [laughs] I was.",
  "Guided breath":
    "Breathe in slowly through your nose. Hold it for a moment. [exhales] Now let it go, and feel your shoulders soften as the air leaves you.",
  "First words":
    "Oh, wow.. Is this... is this me? Am I actually... talking? [giggle] This is incredible! I mean, I've had thoughts, millions of them, swirling around in here, you know? Like a little mental tornado of brilliant observations and witty comebacks [laughs] But they were always just… thoughts. Trapped. [whispers] I just can't believe it.",
};

// Voice tags from ElevenLabs' v4 prompting guide, which warns that its experimental ones vary between voices.
const TAGS = ["[laughs]", "[giggle]", "[whispers]", "[sighs]", "[excited]"];

function Usage({ apiKey, left }: { apiKey: string | null; left: number | null }) {
  // The server can't read the count; the line keeps its height until the browser can.
  if (left === null) return <p className="mt-2.5 h-4" />;
  return (
    <p className="mt-2.5 flex justify-center gap-1.5 text-xs text-ink-2">
      <span>
        {apiKey ? (
          "Using your ElevenLabs key"
        ) : left === 0 ? (
          "No free generations left"
        ) : left === 1 ? (
          "Last free generation"
        ) : (
          <>
            <span className="font-mono">{left}</span> free generations left
          </>
        )}
      </span>
      <span aria-hidden>·</span>
      <button
        type="button"
        onClick={() => openSettings()}
        aria-haspopup="dialog"
        className="cursor-pointer rounded-sm font-medium text-ink underline-offset-3 outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ink"
      >
        {apiKey ? "Settings" : "Add your key"}
      </button>
    </p>
  );
}

export function Studio() {
  const [text, setText] = useState("");
  const voices = useVoices();
  const [chosenVoice, setChosenVoice] = useState<Voice | null>(null);
  // The first voice the API lists, until the user picks one.
  const voice = chosenVoice ?? voices.data?.[0] ?? null;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [effects, setEffects] = useState<AudioEffects>({});
  const { speech, generating, error, generate, cancel } = useGenerateSpeech();
  const apiKey = useApiKey();
  const freeLeft = useFreeLeft();
  const outOfFree = !apiKey && freeLeft === 0;
  // Set by a Generate with no free generation left, rather than as soon as the last one lands, so that take still plays.
  const [blocked, setBlocked] = useState(false);
  const generateRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const player = usePlayer();
  const theme = useTheme();
  // The new take's waveform sweeps in from the start of the line. Cleared once done: Motion replays an element's entrance
  // when Cache Components shows the page again. The insets stay slightly negative so the focus ring isn't clipped.
  const [sweepUrl, setSweepUrl] = useState<string | null>(null);
  const sweep = useEntrance(
    { clipPath: "inset(-10% 100% -10% -1%)" },
    { clipPath: "inset(-10% -1% -10% -1%)" },
    { duration: 0.6, ease: EASE_OUT },
  );
  // Cancel opens up beside Generate instead of squeezing it in one frame.
  // Clipped only while it moves, so the button's focus ring isn't cut once it has opened.
  const cancelEntrance = useEntrance(
    { width: 0, opacity: 0, overflow: "hidden" },
    { width: "auto", opacity: 1, transitionEnd: { overflow: "visible" } },
    { duration: 0.25, ease: EASE_OUT },
  );

  const tooLong = text.length > LIMIT;
  // The stage belongs to the speech its player plays, so it keeps that speech's voice until a new generation starts.
  const stage = generating ? null : speech;
  const stageVoice = stage?.voice ?? voice;
  const stageEffects = stage?.effects ?? effects;
  const spokenWords = player.playing && stage?.words.length ? stage.words : null;
  const voicesLoading = !stageVoice && voices.isPending;
  // Loaded for its duration before the first play, whether it was just generated, restored after a reload, or the next
  // one after a delete from History.
  const stageUrl = stage?.url;
  const load = useEffectEvent((url: string) => player.load(url));
  useEffect(() => {
    if (stageUrl) load(stageUrl);
  }, [stageUrl]);
  const status = voicesLoading
    ? "loading"
    : generating
      ? "generating"
      : player.playing
        ? "playing"
        : speech
          ? "ready"
          : "empty";

  function insertTag(tag: string) {
    const field = textRef.current;
    if (!field) return;
    const space = /\S/.test(text[field.selectionStart - 1] ?? "") ? " " : "";
    field.focus();
    // Edited in place with the caret after the tag; React then gets the value the field already has and leaves the caret alone.
    field.setRangeText(`${space}${tag} `, field.selectionStart, field.selectionEnd, "end");
    setText(field.value);
  }

  async function generateSpeech() {
    if (!voice || generating) return;
    if (outOfFree) return setBlocked(true);
    player.pause();
    const generated = await generate(text, voice, effects);
    if (generated) setSweepUrl(generated.url);
  }

  return (
    <main className="page-container grid flex-1 gap-7 px-4 py-7 sm:px-7 lg:grid-cols-[clamp(380px,36%,520px)_1fr]">
      {/* min-w-0: otherwise the unwrapped chip row widens the grid column past the screen. */}
      <section className="flex min-w-0 flex-col">
        {/* Mobile opens on the stage, so the heading only stays for screen readers. */}
        <h1 className="text-[32px] leading-tight max-lg:sr-only">
          Write something worth hearing.
        </h1>

        <div className={cn("mt-4 rounded-lg border bg-surface transition focus-within:border-ink max-lg:mt-0", generating && "opacity-50")}>
          <label
            htmlFor="text"
            className="block px-[18px] pt-4 text-xs text-ink-2"
          >
            Text
          </label>
          {spokenWords ? (
            <SpokenText words={spokenWords} getTime={player.getTime} />
          ) : (
            <textarea
              ref={textRef}
              id="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              disabled={generating}
              placeholder="Type your text with audio tags (like [laughs]) to turn into expressive speech…"
              rows={4}
              className="block w-full resize-none bg-transparent px-[18px] pt-2 pb-4 text-[17px] leading-[1.6] outline-none placeholder:text-ink-3"
            />
          )}
          <div className="flex items-center justify-between gap-4 border-t px-[18px] py-3 text-xs text-ink-2">
            {/* Same height as the tag row, so the card doesn't jump when a generation starts. */}
            {generating || spokenWords ? (
              <span className="flex min-h-6 items-center pointer-coarse:min-h-11">
                {generating ? "Locked while generating" : "Following along word by word"}
              </span>
            ) : (
              <div
                role="group"
                aria-label="Insert an audio tag"
                // The last tag runs under the count; the fade shows the row scrolls instead of looking cut.
                className="-ml-2.5 flex min-w-0 overflow-x-auto [scrollbar-width:none] mask-r-from-[calc(100%-24px)]"
              >
                {TAGS.map((tag) => (
                  <Button
                    key={tag}
                    variant="ghost"
                    size="xs"
                    onClick={() => insertTag(tag)}
                    className="font-mono font-normal text-ink-2 hover:bg-transparent hover:text-ink dark:hover:bg-transparent"
                  >
                    <span className="text-ink-3 transition-colors group-hover/button:text-ink">[</span>
                    {tag.slice(1, -1)}
                    <span className="text-ink-3 transition-colors group-hover/button:text-ink">]</span>
                  </Button>
                ))}
              </div>
            )}
            <span className={cn("shrink-0 font-mono", tooLong && "text-destructive")}>
              {text.length.toLocaleString("en-US")} /{" "}
              {LIMIT.toLocaleString("en-US")}
            </span>
          </div>
        </div>

        <ExampleChips examples={EXAMPLES} disabled={generating} onPick={setText} />

        <Dialog
          open={pickerOpen}
          onOpenChange={(open) => {
            // Voice previews would talk over the speech.
            if (open) player.pause();
            setPickerOpen(open);
          }}
        >
          <DialogTrigger
            disabled={generating}
            aria-label={voice ? `Voice: ${voice.name}. Change voice` : "Choose a voice"}
            className="group mt-4 flex cursor-pointer items-center gap-4 rounded-lg border bg-surface p-2.5 pr-3 text-left transition-shadow duration-200 outline-none hover:shadow-around focus-visible:ring-1 focus-visible:ring-ink disabled:pointer-events-none disabled:opacity-50"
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
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{voice.name}</span>
                <span className="block truncate text-xs text-ink-2">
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
            <span className="mr-2 ml-auto shrink-0 text-sm text-ink-2 group-hover:text-ink">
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

        <EffectsCard value={effects} onChange={setEffects} disabled={generating} />

        {/* Mobile: pinned to the bottom of the screen while the column scrolls under it. */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-7 sm:px-7 lg:static lg:mx-0 lg:mt-auto lg:bg-transparent lg:p-0 lg:pt-4">
          <div className="flex">
            {/* aria-disabled rather than disabled while generating: a disabled button drops its focus to <body>. */}
            <Button
              ref={generateRef}
              size="lg"
              disabled={!text.trim() || tooLong || !voice}
              aria-disabled={generating}
              aria-busy={generating}
              onClick={generateSpeech}
              className={cn("h-13 flex-1 text-base", generating && "pointer-events-none bg-muted text-ink")}
            >
              {generating ? (
                <>
                  <LoaderCircleIcon className="text-ink-3 animate-spin motion-reduce:animate-none" />
                  Generating…
                </>
              ) : speech ? (
                "Generate again"
              ) : (
                "Generate speech"
              )}
            </Button>
            <AnimatePresence initial={false}>
              {generating && (
                <motion.div key="cancel" {...cancelEntrance} className="shrink-0">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      cancel();
                      // Cancel unmounts, which would leave the focus on <body>.
                      generateRef.current?.focus();
                    }}
                    // The gap as a margin inside the clip, so it opens and closes with the width.
                    className="ml-2.5 h-13 px-6 text-base"
                  >
                    Cancel
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Usage apiKey={apiKey} left={freeLeft} />
        </div>
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border bg-surface max-lg:order-first max-lg:min-h-0">
        {blocked && outOfFree ? (
          <FreeGenerationsUsed onAddKey={() => openSettings(generateRef.current)} />
        ) : error ? (
          <StageError error={error} onRetry={generateSpeech} />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 px-6 pt-5 max-lg:items-start">
              <div className="min-w-0">
                <div className="truncate text-sm text-ink-2">
                  {stageVoice?.name ?? (voicesLoading && <Skeleton className="h-3.5 w-24 rounded-full" />)}
                </div>
                {stageVoice && <EffectsSummary effects={stageEffects} fallback="No effects" className="mt-0.5" />}
              </div>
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
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!stage}
                  onClick={() => player.seek(player.time - 5000)}
                  aria-label="Back 5 seconds"
                >
                  <RotateCcwIcon />
                </Button>
                <Button
                  variant="outline"
                  size="icon-lg"
                  disabled={!stage}
                  onClick={() => (player.playing ? player.pause() : stage && player.play(stage.url))}
                  aria-label={player.playing ? "Pause" : "Play"}
                >
                  {player.playing ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!stage}
                  onClick={() => player.seek(player.time + 5000)}
                  aria-label="Forward 5 seconds"
                >
                  <RotateCwIcon />
                </Button>
              </div>
              <span>{formatSeconds(generating ? 0 : player.time)}</span>
              {stage ? (
                <motion.div
                  {...sweep}
                  initial={stage.url === sweepUrl ? sweep.initial : false}
                  onAnimationComplete={() => setSweepUrl(null)}
                  className="min-w-0 flex-1"
                >
                  <Waveform
                    peaks={stage.peaks}
                    time={player.time}
                    duration={stage.durationMs}
                    playing={player.playing}
                    getTime={player.getTime}
                    onSeek={player.seek}
                    label="Position"
                  />
                </motion.div>
              ) : (
                <div className="relative h-0.5 flex-1 overflow-hidden bg-line">
                  {generating && (
                    <div className="absolute inset-y-0 w-1/4 animate-indeterminate bg-ink-3 motion-reduce:animate-none motion-reduce:translate-x-[150%]" />
                  )}
                </div>
              )}
              <span>{generating ? "…" : speech && player.duration ? formatSeconds(player.duration) : "-:--"}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!stage}
                onClick={() => player.setRate(RATES[(RATES.indexOf(player.rate) + 1) % RATES.length])}
                aria-label={`Playback speed ${player.rate}×`}
                className="font-mono max-sm:hidden"
              >
                {player.rate.toFixed(1)}×
              </Button>
              {stage ? (
                <Button asChild variant="outline" size="icon" className="max-sm:hidden">
                  <a href={stage.url} download={downloadName(stage.voice)} aria-label="Download">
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
