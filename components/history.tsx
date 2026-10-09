"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { ChevronDownIcon, DownloadIcon, PauseIcon, PlayIcon, SearchIcon } from "lucide-react";
import { EmptyHistory } from "@/components/empty-history";
import { ParticleSphere } from "@/components/particle-sphere";
import { Button } from "@/components/ui/button";
import type { HistoryItem } from "@/lib/history";
import { cn, formatSeconds } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { fakeEnvelope } from "@/lib/voices";

// ponytail: replay is simulated with a timer and stays in the row until rows carry audio for the studio player.
const TICK_MS = 100;

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

// Rows generated since the previous visit enter with the tint.
let lastVisit = Date.now();

type Playback = { createdAt: number; durationMs: number; elapsed: number };

const BARS = 32;

// ponytail: peaks hashed from the text until rows carry decoded audio to measure.
function fakePeaks(text: string) {
  let seed = 0;
  for (const char of text) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) | 0;
  return Array.from({ length: BARS }, (_, i) => {
    seed = (Math.imul(seed, 1103515245) + 12345) | 0;
    const noise = ((seed >>> 16) & 0x7fff) / 0x7fff;
    // Speech swells in the middle and trails off at both ends.
    const envelope = Math.sin((Math.PI * (i + 0.5)) / BARS) ** 0.6;
    return 0.14 + 0.86 * noise * envelope;
  });
}

function dayLabel(time: number) {
  const day = new Date(time).toDateString();
  const today = new Date();
  if (day === today.toDateString()) return "Today";
  today.setDate(today.getDate() - 1);
  if (day === today.toDateString()) return "Yesterday";
  return DAY.format(time);
}

export function History({ items }: { items: HistoryItem[] }) {
  const [query, setQuery] = useState("");
  const [voiceId, setVoiceId] = useState("all");
  const [playback, setPlayback] = useState<Playback | null>(null);
  // ponytail: read once per mount, but Cache Components keeps this page alive between visits, so it goes stale once generation adds rows; refresh it on show then.
  const [since] = useState(() => lastVisit);
  const theme = useTheme();

  // Runs when Cache Components hides the page: leaving History stops the replay instead of freezing it mid-way.
  useLayoutEffect(
    () => () => {
      lastVisit = Date.now();
      setPlayback(null);
    },
    [],
  );

  const playingAt = playback?.createdAt;
  useEffect(() => {
    if (playingAt === undefined) return;
    const tick = setInterval(
      () =>
        setPlayback((active) =>
          active && active.elapsed + TICK_MS < active.durationMs ? { ...active, elapsed: active.elapsed + TICK_MS } : null,
        ),
      TICK_MS,
    );
    return () => clearInterval(tick);
  }, [playingAt]);

  const voices = [...new Map(items.map((item) => [item.voice.voice_id, item.voice])).values()];
  const search = query.trim().toLowerCase();
  const shown = items.filter(
    (item) => (voiceId === "all" || item.voice.voice_id === voiceId) && item.text.toLowerCase().includes(search),
  );
  const days = Map.groupBy(shown, (item) => dayLabel(item.createdAt));

  return (
    <main className="page-container flex flex-1 flex-col px-4 py-7 sm:px-7">
      <div className="flex flex-1 flex-col rounded-lg border bg-surface p-2 sm:p-3">
        {items.length === 0 ? (
          <EmptyHistory />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-4 px-2 pt-3 sm:px-4 sm:pt-4">
              <div className="mr-auto max-sm:w-full">
                <div className="flex items-baseline gap-3">
                  <h1 className="text-[30px] leading-tight">History</h1>
                  <span className="font-mono text-xs text-ink-2">
                    {items.length} {items.length === 1 ? "take" : "takes"} ·{" "}
                    {formatSeconds(items.reduce((total, item) => total + item.durationMs, 0))}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-2">
                  Kept for this session only. Reloading the page clears it, so download anything you want to keep.
                </p>
              </div>
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-line-2 bg-surface px-4 transition focus-within:border-ink pointer-coarse:h-11 sm:w-[250px] sm:flex-none">
                <SearchIcon className="size-4 shrink-0 text-ink-2" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search text"
                  aria-label="Search history"
                  className="w-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3"
                />
              </label>
              <label className="relative flex h-10 items-center rounded-full border border-line-2 bg-surface transition focus-within:border-ink pointer-coarse:h-11">
                <select
                  value={voiceId}
                  onChange={(event) => setVoiceId(event.target.value)}
                  aria-label="Voice"
                  className="h-full appearance-none rounded-full bg-transparent pr-9 pl-4 text-sm outline-none"
                >
                  <option value="all">All voices</option>
                  {voices.map((voice) => (
                    <option key={voice.voice_id} value={voice.voice_id}>
                      {voice.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3.5 size-4 text-ink-2" />
              </label>
            </div>

            {shown.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-ink-2">No generations match your search.</p>
            )}

            {[...days].map(([day, rows]) => (
              <section
                key={day}
                className="mt-4 grid grid-cols-[minmax(0,1fr)] border-t px-1 pt-3 first-of-type:mt-6 sm:px-2 lg:grid-cols-[120px_minmax(0,1fr)] lg:gap-x-4"
              >
                {/* Desktop: a rail beside the takes, held in view while its day scrolls. */}
                <div className="flex items-baseline gap-2 px-2 pt-2 pb-1 lg:sticky lg:top-4 lg:block lg:self-start lg:px-2 lg:pt-4">
                  <h2 className="text-sm">{day}</h2>
                  <p className="font-mono text-xs text-ink-2">
                    {rows.length} {rows.length === 1 ? "take" : "takes"}
                  </p>
                </div>
                <ul>
                  {rows.map((item) => {
                    const isPlaying = item.createdAt === playingAt;
                    const duration = formatSeconds(item.durationMs);
                    const progress = isPlaying ? (playback?.elapsed ?? 0) / item.durationMs : 0;
                    return (
                      <li
                        key={item.createdAt}
                        className={cn(
                          "group relative flex items-center gap-4 rounded-lg px-3 py-3 transition-colors hover:bg-paper max-sm:gap-3 max-sm:px-2",
                          isPlaying && "bg-paper",
                          item.createdAt > since && "animate-enter-tint motion-reduce:animate-none",
                        )}
                      >
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setPlayback(isPlaying ? null : { createdAt: item.createdAt, durationMs: item.durationMs, elapsed: 0 })}
                          aria-label={`${isPlaying ? "Pause" : "Replay"} ${item.voice.name}, ${duration}`}
                          className={cn("cursor-pointer", isPlaying && "border-cobalt bg-cobalt text-paper hover:bg-cobalt hover:text-paper")}
                        >
                          {isPlaying ? <PauseIcon className="size-3 fill-current" /> : <PlayIcon className="size-3 fill-current" />}
                        </Button>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px]">{item.text}</p>
                          <p className="mt-0.5 text-xs text-ink-2">
                            {Date.now() - item.createdAt < 60_000 ? "Just now" : TIME.format(item.createdAt)}
                            <span className="sm:hidden"> · {item.voice.name}</span>
                          </p>
                        </div>

                        <div className="flex w-32 items-center gap-3 text-sm max-sm:hidden">
                          <span
                            className={cn(
                              "size-10 shrink-0 rounded-sm bg-paper p-1 transition-colors group-hover:bg-surface",
                              isPlaying && "bg-surface",
                            )}
                          >
                            <ParticleSphere
                              voiceId={item.voice.voice_id}
                              theme={theme}
                              live={isPlaying}
                              mode={isPlaying ? "playing" : "idle"}
                              getAmplitude={fakeEnvelope}
                            />
                          </span>
                          {item.voice.name}
                        </div>

                        <div aria-hidden className="flex h-7 w-36 items-center gap-0.5 max-md:hidden">
                          {fakePeaks(item.text).map((peak, i) => (
                            <span
                              key={i}
                              style={{ height: `${peak * 100}%` }}
                              className={cn(
                                "flex-1 rounded-full bg-line-2 transition-colors group-hover:bg-ink-3",
                                i / BARS < progress && "bg-cobalt group-hover:bg-cobalt",
                              )}
                            />
                          ))}
                        </div>

                        <span className={cn("w-9 text-right font-mono text-sm text-ink-2", isPlaying && "text-cobalt")}>
                          {duration}
                        </span>

                        {item.url ? (
                          <Button asChild variant="outline" size="icon">
                            <a href={item.url} download={`murmur-${item.voice.name.toLowerCase()}.mp3`} aria-label={`Download ${item.voice.name}, ${duration}`}>
                              <DownloadIcon />
                            </a>
                          </Button>
                        ) : (
                          <Button variant="outline" size="icon" disabled aria-label={`Download ${item.voice.name}, ${duration}`}>
                            <DownloadIcon />
                          </Button>
                        )}

                        {/* The waveform shows progress from md up; below, the thin line does. */}
                        {isPlaying && (
                          <div className="absolute right-3 bottom-1 left-16 h-0.5 bg-line max-sm:right-2 max-sm:left-14 md:hidden">
                            <div
                              className="h-full bg-cobalt transition-[width] duration-100 ease-linear"
                              style={{ width: `${progress * 100}%` }}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
