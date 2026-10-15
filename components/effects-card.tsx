// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useState } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { FilterSelect } from "@/components/filter-select";
import { EFFECTS, SCENES, effectNames, sameEffects, type AudioEffects } from "@/lib/effects";
import { cn } from "@/lib/utils";

type EffectsCardProps = {
  value: AudioEffects;
  onChange: (value: AudioEffects) => void;
  disabled?: boolean;
};

export function EffectsCard({ value, onChange, disabled }: EffectsCardProps) {
  // Only read below lg: on desktop the card is always open.
  const [open, setOpen] = useState(false);
  const scene = SCENES.find(({ effects }) => sameEffects(effects, value));

  return (
    <div className={cn("mt-4 rounded-lg border bg-surface px-[18px] py-4 max-lg:py-1", disabled && "opacity-50")}>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls="effects"
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-sm text-sm font-medium outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:pointer-events-none lg:hidden"
      >
        Scene
        <span className="ml-auto truncate font-mono text-xs font-normal text-ink-2">{scene?.name ?? "Custom"}</span>
        <ChevronDownIcon className={cn("size-4 shrink-0 text-ink-2 transition-transform", open && "rotate-180")} />
      </button>

      <div id="effects" className={cn("flex flex-col", !open && "max-lg:hidden")}>
        {/* Below lg the toggle already shows the title, so Reset drops under the card. */}
        <div className="flex items-center justify-between max-lg:order-last max-lg:mt-1">
          <h2 className="text-sm font-medium max-lg:hidden">Scene</h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({})}
            className="cursor-pointer rounded-sm text-xs text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink disabled:pointer-events-none max-lg:ml-auto max-lg:min-h-11"
          >
            Reset
          </button>
        </div>

        <div role="group" aria-label="Scene" className="mt-3.5 grid grid-cols-2 gap-2">
          {SCENES.map(({ name, effects }) => {
            const selected = scene?.name === name;
            return (
              <button
                key={name}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChange(effects)}
                className={cn(
                  "relative min-w-0 cursor-pointer rounded-md border bg-surface px-3 py-2.5 text-left transition-shadow duration-200 outline-none hover:shadow-around focus-visible:ring-1 focus-visible:ring-ink disabled:pointer-events-none",
                  selected && "border-ink disabled:border-ink-3",
                )}
              >
                <span className="block pr-5 text-sm font-medium">{name}</span>
                <span className="block truncate font-mono text-xs text-ink-2">
                  {effectNames(effects).join(" · ").toLowerCase() || "no effect"}
                </span>
                {selected && (
                  <span className="absolute top-2 right-2 grid size-[18px] place-items-center rounded-full bg-cobalt text-paper">
                    <CheckIcon className="size-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <details className="group mt-3 border-t pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-sm text-xs text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink max-lg:min-h-11 [&::-webkit-details-marker]:hidden">
            <span className={cn("shrink-0", !scene && "font-medium text-ink")}>Customize</span>
            {/* A mix matching no scene leaves every scene unchecked, so the selection shows here, even folded. */}
            {!scene && (
              <>
                <span className="ml-auto truncate font-mono text-ink-2">{effectNames(value).join(" + ").toLowerCase()}</span>
                <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-cobalt text-paper">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
              </>
            )}
            <ChevronDownIcon className={cn("size-4 shrink-0 transition-transform group-open:rotate-180", scene && "ml-auto")} />
          </summary>
          <div className="mt-3 grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3">
            {EFFECTS.map(({ kind, label, options }) => (
              <div key={kind} className="contents">
                <span className="text-sm">{label}</span>
                <FilterSelect
                  label={label}
                  value={value[kind] ?? "none"}
                  onChange={(id) => onChange({ ...value, [kind]: id === "none" ? undefined : id })}
                  options={[
                    { value: "none", label: "None" },
                    ...options.map(({ id, name }) => ({ value: id, label: name })),
                  ]}
                  disabled={disabled}
                />
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
