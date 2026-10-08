"use client";

// ponytail: temporary review page for the JO-53 states, delete once generation and history raise them for real.
import type { ReactNode } from "react";
import Link from "next/link";
import { NotFoundMessage } from "@/components/not-found-message";
import { StageError, type ApiError } from "@/components/stage-error";
import { StateMessage } from "@/components/state-message";
import { ThemeToggle } from "@/components/theme-toggle";
import { VoiceCardsLoading } from "@/components/voice-picker";
import { Button } from "@/components/ui/button";

const ERRORS: ApiError[] = [{ code: "network" }, { code: "unknown" }];

function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure>
      <figcaption className="mb-2 font-mono text-xs text-ink-2">{label}</figcaption>
      <div className="flex h-[460px] flex-col overflow-hidden rounded-lg border bg-surface">{children}</div>
    </figure>
  );
}

export default function StatesPage() {
  return (
    <main className="page-container px-4 py-8 sm:px-8">
      <header className="flex items-start gap-3">
        <div>
          <h1 className="text-3xl">Empty, loading and error states</h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-ink-2">Errors replace the stage content; the text stays where it is.</p>
        </div>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Card label="empty history">
          <StateMessage
            title="No history yet"
            actions={
              <Button asChild variant="outline">
                <Link href="/">Go to Studio</Link>
              </Button>
            }
          >
            Everything you generate lands here, ready to replay or download.
          </StateMessage>
        </Card>

        <Card label="loading voices">
          <div className="grid gap-3 overflow-hidden p-4">
            <VoiceCardsLoading />
          </div>
        </Card>

        <Card label="404">
          <NotFoundMessage />
        </Card>

        {ERRORS.map((error) => (
          <Card key={error.code} label={error.code}>
            <StageError error={error} onRetry={() => {}} />
          </Card>
        ))}
      </div>
    </main>
  );
}
