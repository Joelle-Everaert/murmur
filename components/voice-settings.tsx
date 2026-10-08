import { Slider } from "@/components/ui/slider";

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
  return (
    <div className="mt-4 rounded-lg border bg-surface px-[18px] py-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Voice settings</h2>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_SETTINGS)}
          className="cursor-pointer rounded-sm text-xs text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink"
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
  );
}
