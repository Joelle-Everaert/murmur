"use client";

import { useState } from "react";
import { ChevronDownIcon, DownloadIcon, PlayIcon } from "lucide-react";
import { ParticleSphere } from "@/components/particle-sphere";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";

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

const VOICE = { id: "Ada", labels: ["British", "Warm", "Narration"] };

export function Studio() {
  const [text, setText] = useState("");
  const theme = useTheme();
  const tooLong = text.length > LIMIT;

  return (
    <main className="page-container grid flex-1 gap-7 px-4 py-7 sm:px-7 lg:grid-cols-[clamp(380px,36%,520px)_1fr]">
      <section className="flex flex-col">
        <p className="text-xs text-ink-2">New generation</p>
        <h1 className="mt-1 text-[32px] leading-tight">Write something worth hearing.</h1>

        <div className="mt-4 rounded-lg border bg-surface">
          <label htmlFor="text" className="block px-[18px] pt-4 text-xs text-ink-2">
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
              {text.length.toLocaleString("en-US")} / {LIMIT.toLocaleString("en-US")}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {Object.entries(EXAMPLES).map(([label, example]) => (
            <Button key={label} variant="outline" size="sm" onClick={() => setText(example)} className="px-2.5 text-xs font-normal">
              {label}
            </Button>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-lg border bg-surface p-2.5 pr-5">
          <div className="size-12 overflow-hidden rounded-sm bg-paper p-1">
            <ParticleSphere voiceId={VOICE.id} theme={theme} live={false} />
          </div>
          <div>
            <p className="text-sm font-medium">{VOICE.id}</p>
            <p className="text-xs text-ink-2">{VOICE.labels.join(" · ")}</p>
          </div>
          <button type="button" className="ml-auto flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
            Change
            <ChevronDownIcon className="size-4" />
          </button>
        </div>

        {/* No action yet: generation lands in a later ticket. */}
        <Button size="lg" disabled={!text.trim() || tooLong} className="mt-8 h-13 w-full text-base lg:mt-auto">
          Generate speech
          <kbd className="font-mono text-xs opacity-60">⌘ ↵</kbd>
        </Button>
      </section>

      <section className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border bg-surface">
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="text-sm text-ink-2">{VOICE.id}</span>
          <span className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs">
            <span className="size-1.5 rounded-full bg-ink-3" />
            Ready
          </span>
        </div>

        <div className="relative flex-1">
          <ParticleSphere voiceId={VOICE.id} theme={theme} className="absolute inset-0" />
        </div>

        <div className="flex items-center gap-4 border-t px-6 py-4 font-mono text-xs text-ink-2">
          <Button variant="outline" size="icon-lg" disabled aria-label="Play">
            <PlayIcon className="fill-current" />
          </Button>
          <span>0:00</span>
          <div className="h-0.5 flex-1 bg-line" />
          <span>-:--</span>
          <Button variant="outline" size="sm" disabled className="font-mono">
            1.0×
          </Button>
          <Button variant="outline" size="icon" disabled aria-label="Download">
            <DownloadIcon />
          </Button>
        </div>
      </section>
    </main>
  );
}
