import { SlidersHorizontalIcon } from "lucide-react";
import { SCENES, effectNames, sameEffects, type AudioEffects } from "@/lib/effects";
import { cn } from "@/lib/utils";

type EffectsSummaryProps = {
  effects: AudioEffects;
  // Shown for a take without effects; nothing by default.
  fallback?: string;
  className?: string;
};

// The scene's name, or "Custom" for a mix that matches none, followed by its layers.
export function EffectsSummary({ effects, fallback, className }: EffectsSummaryProps) {
  const names = effectNames(effects);
  if (names.length === 0) return fallback ? <span className={cn("text-xs text-ink-3", className)}>{fallback}</span> : null;
  const scene = SCENES.find((candidate) => sameEffects(candidate.effects, effects));
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-xs text-ink-3", className)}>
      <SlidersHorizontalIcon className="size-3 shrink-0" />
      <span className="sr-only">Effects: </span>
      <span className="shrink-0 font-sans font-medium text-ink-2">{scene?.name ?? "Custom"}</span>
      <span className="truncate font-mono text-[11px]">{names.join(" + ").toLowerCase()}</span>
    </span>
  );
}
