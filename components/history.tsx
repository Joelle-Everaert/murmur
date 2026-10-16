"use client";

import { startTransition, useEffect, useRef, useState, ViewTransition } from "react";
import { flushSync } from "react-dom";
import {
  ChevronDownIcon,
  DownloadIcon,
  HardDriveIcon,
  LayoutGridIcon,
  ListIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import { EffectsSummary } from "@/components/effects-summary";
import { EmptyHistory } from "@/components/empty-history";
import { FilterSelect } from "@/components/filter-select";
import { ParticleSphere } from "@/components/particle-sphere";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Waveform } from "@/components/waveform";
import { effectNames } from "@/lib/effects";
import { removeFromHistory, useHistory, type HistoryItem } from "@/lib/history";
import { EASE_OUT } from "@/lib/use-entrance";
import { usePlayer } from "@/lib/use-player";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { downloadName, shortName } from "@/lib/voices";

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

type Layout = "grid" | "list";

const LAYOUT_KEY = "history-layout";

// Throws on the server, where it falls back to the grid; the toggle only renders once rows exist, after hydration.
function storedLayout(): Layout {
  try {
    return localStorage.getItem(LAYOUT_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function dayLabel(time: number) {
  const day = new Date(time).toDateString();
  const today = new Date();
  if (day === today.toDateString()) return "Today";
  today.setDate(today.getDate() - 1);
  if (day === today.toDateString()) return "Yesterday";
  return DAY.format(time);
}

function TakeText({ text }: { text: string }) {
  // The capture group keeps the audio tags, at the odd indexes.
  return text.split(/(\[[^\]]+\])/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="font-mono text-[0.86em] text-ink-3">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// Four lines in the grid, two in the list; past that the text fades out and "Show more" unfolds the card in place.
function ClampedTake({ text, list }: { text: string; list: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const unfolding = useRef<ReturnType<typeof animate>>(null);
  const reduceMotion = useReducedMotion();

  // Measured only while clamped and at rest: unfolded, or mid-animation, the box is taller than the clamp. Switching
  // layout resizes the box, which re-measures.
  useEffect(() => {
    const element = ref.current;
    if (!element || expanded) return;
    const measure = () => {
      if (!element.style.maxHeight) setOverflows(element.scrollHeight > element.clientHeight + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    // Sora landing after mount can rewrap the text without resizing the clamped box, which the observer would miss.
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [expanded]);

  // The new state is laid out at once to read its height, then an inline max-height eases from the old height to it.
  function toggle() {
    const element = ref.current;
    if (!element) return;
    unfolding.current?.stop();
    const from = element.clientHeight;
    element.style.removeProperty("max-height");
    flushSync(() => setExpanded(!expanded));
    const to = element.clientHeight;
    element.style.maxHeight = `${from}px`;
    const controls = animate(
      element,
      { maxHeight: [`${from}px`, `${to}px`] },
      reduceMotion ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT },
    );
    unfolding.current = controls;
    controls.then(() => {
      if (unfolding.current === controls) element.style.removeProperty("max-height");
    });
  }

  const clamped = overflows && !expanded;
  return (
    <>
      <p
        ref={ref}
        className={cn(
          "min-h-[calc(1.65em*3)] overflow-hidden text-[15px] leading-[1.65] text-pretty",
          !expanded && "max-h-[calc(1.65em*4)]",
          list && "md:min-h-0 md:max-w-[72ch]",
          list && !expanded && "md:max-h-[calc(1.65em*2)]",
          clamped && "[mask-image:linear-gradient(#000_calc(100%-2.3em),transparent)]",
        )}
      >
        <TakeText text={text} />
      </p>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={toggle}
          className="mt-2 flex cursor-pointer items-center gap-1 rounded-sm text-[13px] font-medium text-ink outline-none focus-visible:ring-1 focus-visible:ring-ink"
        >
          {expanded ? "Show less" : "Show more"}
          <ChevronDownIcon className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      )}
    </>
  );
}

function DeleteTake({ label, onDelete }: { label: string; onDelete: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label={`Delete ${label}`}>
          <Trash2Icon />
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Delete this take?</DialogTitle>
          <DialogDescription>
            It will be removed from this browser for good. Download it first if you want to keep it.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={onDelete}>Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function History() {
  const restored = useHistory();
  const items = restored ?? [];
  const [query, setQuery] = useState("");
  const [voiceId, setVoiceId] = useState("all");
  const [layout, setLayout] = useState(storedLayout);
  const player = usePlayer();
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const theme = useTheme();

  const voices = Map.groupBy(items, (item) => item.voice.voice_id);
  const search = query.trim().toLowerCase();
  const shown = items.filter(
    (item) => (voiceId === "all" || item.voice.voice_id === voiceId) && item.text.toLowerCase().includes(search),
  );
  const days = Map.groupBy(shown, (item) => dayLabel(item.createdAt));
  const list = layout === "list";

  function chooseLayout(next: Layout) {
    // A transition, so each card's <ViewTransition> slides it to its new place.
    startTransition(() => setLayout(next));
    try {
      localStorage.setItem(LAYOUT_KEY, next);
    } catch {}
  }

  function toggle(url: string) {
    if (player.playing && url === currentUrl) return player.pause();
    setCurrentUrl(url);
    player.play(url);
  }

  // Seeking into another take starts it from there.
  function seek(url: string, ms: number) {
    if (url !== currentUrl) toggle(url);
    player.seek(ms);
  }

  function remove(item: HistoryItem) {
    if (item.url === currentUrl) {
      player.pause();
      setCurrentUrl(null);
    }
    removeFromHistory(item);
  }

  // A moment, while the stored takes are read back; rendering the empty state meanwhile would flash it.
  if (!restored) return null;

  if (items.length === 0) {
    return (
      <main className="page-container flex flex-1 flex-col px-4 py-7 sm:px-7">
        <EmptyHistory />
      </main>
    );
  }

  return (
    <main className="page-container flex-1 px-4 pt-10 pb-16 sm:px-7">
      <div className="flex flex-wrap items-end justify-between gap-x-7 gap-y-5">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-[32px] leading-tight">History</h1>
            <span className="font-mono text-xs text-ink-2">
              {items.length} {items.length === 1 ? "take" : "takes"} ·{" "}
              {formatSeconds(items.reduce((total, item) => total + item.durationMs, 0))}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-2">
            <HardDriveIcon className="size-3.5 shrink-0" />
            Saved in this browser only. Clearing its site data deletes it, so download anything you want to keep for good.
          </p>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-line-2 bg-surface px-4 transition focus-within:border-ink pointer-coarse:h-11 sm:w-[280px] sm:flex-none">
            <SearchIcon className="size-4 shrink-0 text-ink-2" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search text"
              aria-label="Search history"
              // iOS zooms into any field under 16px on focus.
              className="w-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3 pointer-coarse:text-base"
            />
          </label>
          <FilterSelect
            label="Voice"
            value={voiceId}
            onChange={setVoiceId}
            options={[
              { value: "all", label: "All voices", count: items.length },
              ...[...voices].map(([id, takes]) => ({
                value: id,
                label: shortName(takes[0].voice),
                count: takes.length,
              })),
            ]}
          />
          {/* Below md both layouts are the same stacked card. */}
          <div role="group" aria-label="Layout" className="flex rounded-full border border-line-2 bg-surface p-[3px] max-md:hidden">
            {(["grid", "list"] as const).map((option) => {
              const Icon = option === "grid" ? LayoutGridIcon : ListIcon;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={layout === option}
                  aria-label={option === "grid" ? "Grid" : "List"}
                  onClick={() => chooseLayout(option)}
                  className={cn(
                    "grid h-8 w-9 cursor-pointer place-items-center rounded-full text-ink-2 transition-colors outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink",
                    layout === option && "bg-ink text-paper hover:text-paper",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {shown.length === 0 && <p className="py-14 text-center text-sm text-ink-2">No generations match your search.</p>}

      {[...days].map(([day, rows]) => (
        <section key={day} className="mt-10">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-[15px] font-medium">{day}</h2>
            <p className="font-mono text-xs text-ink-2">
              {rows.length} {rows.length === 1 ? "take" : "takes"}
            </p>
            <span className="h-px flex-1 self-center bg-line" />
          </div>
          <ul
            className={cn(
              "mt-4 grid gap-4",
              // Cards share their row's height, except while one is unfolded: then it alone grows instead of stretching its neighbours.
              list ? "md:gap-2" : "grid-cols-[repeat(auto-fill,minmax(min(330px,100%),1fr))] has-[[aria-expanded=true]]:items-start",
            )}
          >
            {rows.map((item) => {
              const isPlaying = player.playing && item.url === currentUrl;
              const duration = formatSeconds(item.durationMs);
              const played = item.url === currentUrl ? player.time : 0;
              const time = Date.now() - item.createdAt < 60_000 ? "Just now" : TIME.format(item.createdAt);
              const hasEffects = effectNames(item.effects).length > 0;
              return (
                // Only the layout switch animates; navigation and filtering swap the cards instantly.
                <ViewTransition key={item.url} default="none" update="history-take">
                  <li
                    className={cn(
                      "flex flex-col rounded-lg border bg-surface p-[18px] pb-3.5 transition-[border-color,box-shadow] duration-200 hover:shadow-around",
                      list &&
                        "md:grid md:grid-cols-[170px_minmax(0,1fr)_auto] md:items-center md:has-[[aria-expanded=true]]:items-start md:gap-6 md:py-4 xl:grid-cols-[220px_minmax(0,1fr)_auto] xl:gap-8",
                      isPlaying && "border-ink shadow-around",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="size-11 shrink-0 rounded-sm bg-paper p-1">
                        <ParticleSphere
                          voiceId={item.voice.voice_id}
                          theme={theme}
                          live={isPlaying}
                          mode={isPlaying ? "playing" : "idle"}
                          panel="paper"
                          getAmplitude={player.getAmplitude}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{shortName(item.voice)}</p>
                        <p className="truncate text-xs text-ink-2">{item.voice.labels.join(" · ")}</p>
                      </div>
                      <span className={cn("ml-auto self-start font-mono text-xs whitespace-nowrap text-ink-2", list && "md:hidden")}>
                        {time}
                      </span>
                    </div>

                    <div className={cn("mt-[18px] flex-1", list && "md:mt-0")}>
                      <ClampedTake text={item.text} list={list} />
                      {/* The list moves the time from the card's corner into this line. */}
                      {(list || hasEffects) && (
                        <div className="mt-1.5 flex min-w-0 items-center gap-2 text-xs text-ink-2">
                          {list && <span className="font-mono max-md:hidden">{time}</span>}
                          {list && hasEffects && <span className="size-[3px] shrink-0 rounded-full bg-current max-md:hidden" />}
                          <EffectsSummary effects={item.effects} />
                        </div>
                      )}
                    </div>

                    <div className={cn("mt-[18px] flex items-center gap-3 border-t pt-3.5", list && "md:mt-0 md:gap-4 md:border-0 md:pt-0")}>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => toggle(item.url)}
                        aria-label={`${isPlaying ? "Pause" : "Play"} ${shortName(item.voice)}, ${duration}`}
                        className="cursor-pointer"
                      >
                        {isPlaying ? <PauseIcon className="size-3 fill-current" /> : <PlayIcon className="size-3 fill-current" />}
                      </Button>

                      <Waveform
                        peaks={item.peaks}
                        time={played}
                        duration={item.durationMs}
                        playing={isPlaying}
                        getTime={player.getTime}
                        onSeek={(ms) => seek(item.url, ms)}
                        label={`Position in ${shortName(item.voice)}`}
                        className={cn("flex-1", list && "md:w-28 md:flex-none xl:w-[168px]")}
                      />

                      <span className="w-9 text-right font-mono text-sm text-ink-2">{duration}</span>

                      <Button asChild variant="outline" size="icon">
                        <a
                          href={item.url}
                          download={downloadName(item.voice)}
                          aria-label={`Download ${shortName(item.voice)}, ${duration}`}
                        >
                          <DownloadIcon />
                        </a>
                      </Button>

                      <DeleteTake label={`${shortName(item.voice)}, ${duration}`} onDelete={() => remove(item)} />
                    </div>
                  </li>
                </ViewTransition>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
