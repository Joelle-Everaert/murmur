import { SlidersHorizontalIcon } from "lucide-react";
import { SCENES, effectNames, effectsLabel, sameEffects, type AudioEffects } from "@/lib/effects";
import { cn } from "@/lib/utils";

type EffectsSummaryProps = {
  effects: AudioEffects;
  // Shown for a take without effects; nothing by default.
  fallback?: string;
  className?: string;
};

export function EffectsSummary({ effects, fallback, className }: EffectsSummaryProps) {
  if (effectNames(effects).length === 0) {
    return fallback ? <span className={cn("text-xs text-ink-2", className)}>{fallback}</span> : null;
  }
  const scene = SCENES.find((candidate) => sameEffects(candidate.effects, effects));
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-xs text-ink-2", className)}>
      <SlidersHorizontalIcon className="size-3 shrink-0" />
      <span className="sr-only">Effects: </span>
      <span className="shrink-0 font-sans font-medium">{scene?.name ?? "Custom"}</span>
      <span className="truncate font-mono text-[11px]">{effectsLabel(effects)}</span>
    </span>
  );
}
