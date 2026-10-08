// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useEffect, useState } from "react";
import { CheckIcon, PauseIcon, PlayIcon, SearchIcon } from "lucide-react";
import { Loading, Skeleton } from "@/components/loading";
import { ParticleSphere } from "@/components/particle-sphere";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { CATEGORIES, fakeEnvelope, type Voice } from "@/lib/voices";

// ponytail: preview is simulated with a timer until preview_url points at real audio.
const PREVIEW_MS = 6000;
const TICK_MS = 250;

type Preview = { voiceId: string; remaining: number };

function formatSeconds(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type PickerProps = {
  // null while /api/voices is loading.
  voices: Voice[] | null;
  current: Voice;
  onChoose: (voice: Voice) => void;
};

export function VoicePicker(props: PickerProps) {
  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-5 sm:max-w-[1040px]">
      <PickerBody {...props} />
    </DialogContent>
  );
}

// Mounts on open and unmounts on close, so selection and preview reset each time.
function PickerBody({ voices, current, onChoose }: PickerProps) {
  const [selected, setSelected] = useState(current);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [preview, setPreview] = useState<Preview | null>(null);
  const theme = useTheme();
  const previewId = preview?.voiceId;
  // The live tile fades its trails into the tile colour. Previews only start from a user action, so this never runs on the server.
  const paper = previewId ? getComputedStyle(document.documentElement).getPropertyValue("--paper") : undefined;
  useEffect(() => {
    if (!previewId) return;
    const tick = setInterval(
      () => setPreview((active) => (active && active.remaining > TICK_MS ? { ...active, remaining: active.remaining - TICK_MS } : null)),
      TICK_MS,
    );
    return () => clearInterval(tick);
  }, [previewId]);

  function togglePreview(voice: Voice) {
    if (!voice.preview_url) return;
    setPreview(previewId === voice.voice_id ? null : { voiceId: voice.voice_id, remaining: PREVIEW_MS });
  }

  const search = query.trim().toLowerCase();
  const shown = (voices ?? []).filter(
    (voice) =>
      (category === "All" || voice.category === category) &&
      [voice.name, ...voice.labels].some((text) => text.toLowerCase().includes(search)),
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-[30px] leading-tight">Choose a voice</DialogTitle>
        <DialogDescription>Preview any voice before you pick it. Each one draws its own contour.</DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 w-full items-center gap-2 rounded-full border border-line-2 bg-surface px-4 transition focus-within:border-ink sm:w-[350px]">
          <SearchIcon className="size-4 text-ink-2" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search voices"
            aria-label="Search voices"
            className="flex-1 bg-transparent outline-none placeholder:text-ink-3"
          />
        </label>
        {["All", ...CATEGORIES].map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === category ? "default" : "outline"}
            aria-pressed={option === category}
            onClick={() => setCategory(option)}
            className="font-normal"
          >
            {option}
          </Button>
        ))}
      </div>

      <div role="radiogroup" aria-label="Voices" className="-m-1 grid content-start gap-3 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((voice) => {
          const isSelected = voice.voice_id === selected.voice_id;
          const isPreviewing = voice.voice_id === previewId;
          return (
            <label
              key={voice.voice_id}
              className={cn(
                "relative cursor-pointer rounded-lg border bg-surface p-3 transition hover:-translate-y-0.5 hover:shadow-soft has-focus-visible:ring-2 has-focus-visible:ring-ink",
                isSelected && "border-ink",
              )}
            >
              <input
                type="radio"
                name="voice"
                checked={isSelected}
                onChange={() => setSelected(voice)}
                aria-label={voice.name}
                className="sr-only"
              />
              <div className="relative h-32 overflow-hidden rounded-sm bg-paper">
                <ParticleSphere
                  voiceId={voice.voice_id}
                  theme={theme}
                  live={isPreviewing}
                  mode={isPreviewing ? "playing" : "idle"}
                  getAmplitude={fakeEnvelope}
                  background={paper}
                />
                {isSelected && (
                  <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-cobalt text-paper">
                    <CheckIcon className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3 px-1">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{voice.name}</p>
                  <p className="truncate text-xs text-ink-2">{voice.labels.join(" · ")}</p>
                </div>
                {voice.preview_url && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => togglePreview(voice)}
                    aria-label={`${isPreviewing ? "Stop" : "Preview"} ${voice.name}`}
                    className={cn("font-normal", isPreviewing && "border-cobalt text-cobalt hover:text-cobalt")}
                  >
                    {isPreviewing ? (
                      <>
                        <PauseIcon className="fill-current" />
                        <span className="font-mono">{formatSeconds(preview?.remaining ?? 0)}</span>
                      </>
                    ) : (
                      <>
                        <PlayIcon className="fill-current" />
                        Preview
                      </>
                    )}
                  </Button>
                )}
              </div>
            </label>
          );
        })}
        {voices === null && <VoiceCardsLoading />}
        {voices && shown.length === 0 && <p className="text-ink-2">No voices match your search.</p>}
      </div>

      <DialogFooter className="bg-surface">
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button onClick={() => onChoose(selected)}>Use {selected.name}</Button>
      </DialogFooter>
    </>
  );
}

// Mirrors a voice card: tile, name, labels and the Preview pill.
export function VoiceCardsLoading() {
  return (
    <Loading label="Loading voices…">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="rounded-lg border bg-surface p-3">
          <Skeleton className="h-32" />
          <div className="mt-3 flex items-center gap-3 px-1">
            <div className="flex-1 space-y-2 py-1">
              <Skeleton className="h-3.5 w-1/3 rounded-full" />
              <Skeleton className="h-2.5 w-2/3 rounded-full" />
            </div>
            <Skeleton className="h-8 w-22 rounded-full" />
          </div>
        </div>
      ))}
    </Loading>
  );
}
