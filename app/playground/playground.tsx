"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ParticleSphere, type SphereMode } from "@/components/particle-sphere";
import { useTheme } from "@/lib/use-theme";
import { fakeEnvelope } from "@/lib/voices";

const MODES: SphereMode[] = ["loading", "idle", "generating", "playing"];
const VOICES = ["Ada", "Bram", "Cleo", "Dov", "Esme"];

function Toggle<T extends string>({ options, value, onChange }: { options: T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((option) => (
        <Button
          key={option}
          size="sm"
          variant={option === value ? "default" : "outline"}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="capitalize"
        >
          {option}
        </Button>
      ))}
    </div>
  );
}

export function Playground() {
  const [mode, setMode] = useState<SphereMode>("idle");
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0]);
  const [reduced, setReduced] = useState(false);
  const theme = useTheme();

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
        <Toggle options={MODES} value={mode} onChange={setMode} />
        <Toggle options={VOICES} value={selectedVoice} onChange={setSelectedVoice} />
        <Toggle options={["motion", "reduced"]} value={reduced ? "reduced" : "motion"} onChange={(option) => setReduced(option === "reduced")} />
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border bg-surface">
        <div className="aspect-square max-h-[70vh] w-full sm:aspect-[4/3]">
          <ParticleSphere mode={mode} voiceId={selectedVoice} theme={theme} getAmplitude={fakeEnvelope} reduced={reduced} />
        </div>
        <ul className="flex flex-wrap gap-4 border-t p-4 text-ink-3">
          {VOICES.map((voice) => (
            <li key={voice} className="flex items-center gap-2 font-mono text-xs">
              <ParticleSphere voiceId={voice} theme={theme} live={false} className="size-10" />
              {voice}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
