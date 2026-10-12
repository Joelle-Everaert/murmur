// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useState } from "react";
import { CheckIcon, ChevronDownIcon, PauseIcon, PlayIcon, SearchIcon } from "lucide-react";
import { Loading, Skeleton } from "@/components/loading";
import { ParticleSphere } from "@/components/particle-sphere";
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePlayer } from "@/lib/use-player";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { useVoices } from "@/lib/use-voices";
import type { Voice } from "@/lib/voices";

// Mirrors a voice card: tile, name, labels and the Preview pill.
export function VoiceCardsLoading() {
  return (
    <Loading label="Loading voices…">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="rounded-lg border bg-surface p-3 max-sm:p-1.5">
          <Skeleton className="h-32 max-sm:h-28" />
          <div className="mt-3 flex items-center gap-3 px-1 max-sm:mt-2 max-sm:px-1.5 max-sm:pb-1">
            <div className="flex-1 space-y-2 py-1">
              <Skeleton className="h-3.5 w-1/3 rounded-full" />
              <Skeleton className="h-2.5 w-2/3 rounded-full" />
            </div>
            <Skeleton className="h-8 w-22 rounded-full max-sm:hidden" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

type PickerProps = {
  // null until the voice list has loaded.
  current: Voice | null;
  onChoose: (voice: Voice) => void;
};

// Mounts on open and unmounts on close, so selection and preview reset each time.
function PickerBody({ current, onChoose }: PickerProps) {
  const voices = useVoices();
  const [selected, setSelected] = useState(current);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
  const player = usePlayer();
  const theme = useTheme();
  const previewId = player.playing ? previewVoiceId : null;
  const remaining = player.duration - player.time;
  // The live tile fades its trails into the tile colour. Previews only start from a user action, so this never runs on the server.
  const paper = previewId ? getComputedStyle(document.documentElement).getPropertyValue("--paper") : undefined;

  function togglePreview(voice: Voice) {
    if (!voice.preview_url) return;
    if (previewId === voice.voice_id) return player.pause();
    setPreviewVoiceId(voice.voice_id);
    player.play(voice.preview_url);
  }

  const categories = [
    "All",
    ...new Set((voices.data ?? []).flatMap((voice) => voice.category ?? []).toSorted()),
  ];
  const search = query.trim().toLowerCase();
  const shown = (voices.data ?? []).filter(
    (voice) =>
      (category === "All" || voice.category === category) &&
      [voice.name, ...voice.labels].some((text) => text.toLowerCase().includes(search)),
  );

  return (
    <>
      <DialogHeader>
        <div aria-hidden className="mx-auto -mt-2 mb-2 h-1 w-10 rounded-full bg-line-2 sm:hidden" />
        <DialogTitle className="text-[30px] leading-tight max-sm:text-xl">Choose a voice</DialogTitle>
        {/* The sheet keeps the description for screen readers only, to leave room for the voices. */}
        <DialogDescription className="max-sm:sr-only">
          Preview any voice before you pick it. Each one draws its own contour.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-line-2 bg-surface px-4 transition focus-within:border-ink pointer-coarse:h-11 sm:w-[350px] sm:flex-none">
          <SearchIcon className="size-4 shrink-0 text-ink-2" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search voices"
            aria-label="Search voices"
            className="w-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-3"
          />
        </label>
        {/* Below sm the chips don't fit on one line, so the categories become a native menu beside the search. */}
        <label className="relative flex h-10 items-center rounded-full border border-line-2 bg-surface transition focus-within:border-ink pointer-coarse:h-11 sm:hidden">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Category"
            className="h-full appearance-none rounded-full bg-transparent pr-9 pl-4 text-sm outline-none"
          >
            {categories.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3.5 size-4 text-ink-2" />
        </label>
        {categories.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === category ? "default" : "outline"}
            aria-pressed={option === category}
            onClick={() => setCategory(option)}
            className="font-normal max-sm:hidden"
          >
            {option}
          </Button>
        ))}
      </div>

      <div
        role="radiogroup"
        aria-label="Voices"
        className="-m-1 grid content-start gap-3 overflow-y-auto p-1 max-sm:grid-cols-[repeat(2,minmax(0,1fr))] max-sm:gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {shown.map((voice) => {
          const isSelected = voice.voice_id === selected?.voice_id;
          const isPreviewing = voice.voice_id === previewId;
          return (
            <label
              key={voice.voice_id}
              className={cn(
                "relative cursor-pointer rounded-lg border bg-surface p-3 transition hover:-translate-y-0.5 hover:shadow-soft has-focus-visible:ring-2 has-focus-visible:ring-ink max-sm:p-1.5",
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
              <div className="relative h-32 overflow-hidden rounded-sm bg-paper max-sm:h-28">
                <ParticleSphere
                  voiceId={voice.voice_id}
                  theme={theme}
                  live={isPreviewing}
                  mode={isPreviewing ? "playing" : "idle"}
                  getAmplitude={player.getAmplitude}
                  background={paper}
                />
                {isSelected && (
                  <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-cobalt text-paper">
                    <CheckIcon className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3 px-1 max-sm:mt-2 max-sm:px-1.5 max-sm:pb-1">
                <div className="min-w-0 flex-1">
                  <p className="font-medium max-sm:text-sm">{voice.name}</p>
                  {isPreviewing && (
                    <p className="truncate font-mono text-xs text-cobalt sm:hidden">
                      Previewing · {formatSeconds(remaining)}
                    </p>
                  )}
                  <p className={cn("truncate text-xs text-ink-2", isPreviewing && "max-sm:hidden")}>
                    {voice.labels.join(" · ")}
                  </p>
                </div>
                {voice.preview_url && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => togglePreview(voice)}
                    aria-label={`${isPreviewing ? "Stop" : "Preview"} ${voice.name}`}
                    // Below sm: an icon-only button sitting on the bottom-right corner of the tile.
                    className={cn(
                      "font-normal max-sm:absolute max-sm:top-[68px] max-sm:right-3 max-sm:size-11 max-sm:p-0",
                      isPreviewing && "border-cobalt text-cobalt hover:text-cobalt",
                    )}
                  >
                    {isPreviewing ? (
                      <>
                        <PauseIcon className="fill-current" />
                        <span className="font-mono max-sm:hidden">{formatSeconds(remaining)}</span>
                      </>
                    ) : (
                      <>
                        <PlayIcon className="fill-current" />
                        <span className="max-sm:hidden">Preview</span>
                      </>
                    )}
                  </Button>
                )}
              </div>
            </label>
          );
        })}
        {/* A retry refetches while the query is still in error, so isFetching decides between the two. */}
        {!voices.data && voices.isFetching && <VoiceCardsLoading />}
        {voices.data && shown.length === 0 && <p className="text-ink-2">No voices match your search.</p>}
        {voices.isError && !voices.isFetching && (
          <StateMessage
            alert
            title="Can’t load the voices"
            actions={
              <Button variant="outline" onClick={() => voices.refetch()}>
                Try again
              </Button>
            }
            className="col-span-full"
          >
            The voice list didn’t come through. Check your connection, then try again.
          </StateMessage>
        )}
      </div>

      <DialogFooter className="bg-surface max-sm:flex-row max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <DialogClose asChild>
          <Button variant="outline" className="max-sm:h-12 max-sm:px-5">
            Cancel
          </Button>
        </DialogClose>
        <Button disabled={!selected} onClick={() => selected && onChoose(selected)} className="max-sm:h-12 max-sm:flex-1">
          {selected ? `Use ${selected.name}` : "Use voice"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function VoicePicker(props: PickerProps) {
  return (
    // Below sm: a bottom sheet sliding up instead of a centred dialog.
    <DialogContent
      // Focus the panel, not the search field, so opening it doesn't pop the keyboard on phones.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        (event.currentTarget as HTMLElement).focus();
      }}
      className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-5 max-sm:top-auto max-sm:gap-3 max-sm:bottom-0 max-sm:left-0 max-sm:h-[92dvh] max-sm:max-h-none max-sm:max-w-none max-sm:translate-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:duration-300 max-sm:data-open:zoom-in-100 max-sm:data-open:slide-in-from-bottom max-sm:data-closed:zoom-out-100 max-sm:data-closed:slide-out-to-bottom sm:max-w-[1040px]"
    >
      <PickerBody {...props} />
    </DialogContent>
  );
}
