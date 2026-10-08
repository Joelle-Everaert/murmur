"use client";

import { useState } from "react";
import { History } from "@/components/history";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { MOCK_HISTORY } from "@/lib/history";
import { cn } from "@/lib/utils";
import { Studio } from "./studio";

const NAV = ["Studio", "History"] as const;

export default function Home() {
  const [view, setView] = useState<(typeof NAV)[number]>("Studio");
  const [history, setHistory] = useState(MOCK_HISTORY);

  return (
    <>
      <header className="h-16 border-b">
        <div className="page-container flex h-full items-center gap-4 px-4 sm:gap-8 sm:px-7">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7" />
            <span className="text-lg font-medium tracking-tight">Murmur</span>
          </div>

          <nav className="flex gap-1">
            {NAV.map((item) => (
              <button
                key={item}
                onClick={() => setView(item)}
                aria-current={item === view ? "page" : undefined}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-sm text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink pointer-coarse:min-h-11",
                  item === view && "bg-line text-ink",
                )}
              >
                {item}
              </button>
            ))}
          </nav>

          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hidden rather than unmounted, so the text and settings survive a trip to History. */}
      <div hidden={view !== "Studio"} className="flex flex-1 flex-col">
        <Studio
          // ponytail: mock generation without audio until the generate flow calls /api/tts; duration guessed at ~15 characters a second.
          onGenerate={(text, voice) =>
            setHistory((items) => [
              { text, voice, createdAt: Date.now(), durationMs: Math.max(1, Math.round(text.length / 15)) * 1000, url: null },
              ...items,
            ])
          }
        />
      </div>
      {view === "History" && <History items={history} onGoToStudio={() => setView("Studio")} />}
    </>
  );
}
