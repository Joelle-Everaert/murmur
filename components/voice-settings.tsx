// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export type VoiceSettings = { stability: number; similarity_boost: number };

export const DEFAULT_SETTINGS: VoiceSettings = { stability: 0.45, similarity_boost: 0.75 };

const FIELDS = [
  {
    key: "stability",
    label: "Stability",
    helper: "Lower is more expressive. Higher keeps every take consistent.",
  },
  {
    key: "similarity_boost",
    label: "Similarity",
    helper: "How closely the output sticks to the original voice.",
  },
] as const;

export function VoiceSettingsCard({ value, onChange }: { value: VoiceSettings; onChange: (value: VoiceSettings) => void }) {
  // Only read below lg: on desktop the sliders are always shown.
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-4 rounded-lg border bg-surface px-[18px] py-4 max-lg:py-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="voice-settings"
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-sm text-sm font-medium outline-none focus-visible:ring-1 focus-visible:ring-ink lg:hidden"
      >
        Voice settings
        <span className="ml-auto font-mono text-xs font-normal text-ink-2">
          {value.stability.toFixed(2)} · {value.similarity_boost.toFixed(2)}
        </span>
        <ChevronDownIcon className={cn("size-4 text-ink-2 transition-transform", open && "rotate-180")} />
      </button>

      <div id="voice-settings" className={cn("flex flex-col", !open && "max-lg:hidden")}>
        {/* Below lg the toggle already shows the title, so Reset drops under the sliders. */}
        <div className="flex items-center justify-between max-lg:order-last max-lg:mt-1">
          <h2 className="text-sm font-medium max-lg:hidden">Voice settings</h2>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_SETTINGS)}
            className="cursor-pointer rounded-sm text-xs text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink max-lg:ml-auto max-lg:min-h-11"
          >
            Reset
          </button>
        </div>
        {FIELDS.map(({ key, label, helper }) => (
          <div key={key} className="mt-4">
            <div className="flex items-center justify-between text-sm">
              <span>{label}</span>
              <span className="font-mono text-xs text-ink-2">{value[key].toFixed(2)}</span>
            </div>
            <Slider
              aria-label={label}
              min={0}
              max={1}
              step={0.05}
              value={[value[key]]}
              onValueChange={([next]) => onChange({ ...value, [key]: next })}
              className="mt-3"
            />
            <p className="mt-3 text-xs text-ink-2">{helper}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
