// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useEffect, useState } from "react";
import { DownloadIcon, PlayIcon } from "lucide-react";
import { ParticleSphere } from "@/components/particle-sphere";
import { StageError, type ApiError } from "@/components/stage-error";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { VoicePicker } from "@/components/voice-picker";
import {
  DEFAULT_SETTINGS,
  VoiceSettingsCard,
} from "@/components/voice-settings";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { VOICES, type Voice } from "@/lib/voices";

const LIMIT = 500;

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

export function Studio({ onGenerate }: { onGenerate: (text: string, voice: Voice) => void }) {
  const [text, setText] = useState("");
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [voice, setVoice] = useState(VOICES[0]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  // Set by the generate flow; until then nothing raises it.
  const [error, setError] = useState<ApiError | null>(null);
  const theme = useTheme();

  useEffect(() => {
    fetch("/api/voices")
      .then((response) => response.json())
      .then(setVoices);
  }, []);

  const tooLong = text.length > LIMIT;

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

        <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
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
            disabled={!text.trim() || tooLong}
            onClick={() => onGenerate(text, voice)}
            className="h-13 w-full text-base"
          >
            Generate speech
          </Button>
        </div>
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border bg-surface max-lg:order-first max-lg:min-h-0">
        {error ? (
          <StageError
            error={error}
            // ponytail: retry only clears the error until the generate flow can re-run the request.
            onRetry={() => setError(null)}
          />
        ) : (
          <>
            <div className="flex items-center justify-between px-6 pt-5">
              <span className="text-sm text-ink-2">{voice.name}</span>
              <span className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs">
                <span className="size-1.5 rounded-full bg-ink-3" />
                Ready
              </span>
            </div>

            <div className="relative flex-1 max-lg:h-60 max-lg:flex-none">
              <ParticleSphere
                voiceId={voice.voice_id}
                theme={theme}
                className="absolute inset-0"
              />
            </div>

            <div className="flex items-center gap-4 border-t px-6 py-4 font-mono text-xs text-ink-2">
              <Button
                variant="outline"
                size="icon-lg"
                disabled
                aria-label="Play"
              >
                <PlayIcon className="fill-current" />
              </Button>
              <span>0:00</span>
              <div className="h-0.5 flex-1 bg-line" />
              <span>-:--</span>
              <Button
                variant="outline"
                size="sm"
                disabled
                className="font-mono max-sm:hidden"
              >
                1.0×
              </Button>
              <Button
                variant="outline"
                size="icon"
                disabled
                aria-label="Download"
                className="max-sm:hidden"
              >
                <DownloadIcon />
              </Button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
