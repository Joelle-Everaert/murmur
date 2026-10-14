import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Select } from "radix-ui";
import { cn } from "@/lib/utils";

export type FilterOption = { value: string; label?: string; count?: number };

type FilterSelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  disabled?: boolean;
  className?: string;
};

// Not a native select: the iOS menu has a fixed width and wraps the longer options, pushing the count under the label.
export function FilterSelect({ label, value, onChange, options, disabled, className }: FilterSelectProps) {
  return (
    <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger
        aria-label={label}
        className={cn(
          "flex h-10 cursor-pointer items-center justify-between gap-2 rounded-full border border-line-2 bg-surface pr-3.5 pl-4 text-sm whitespace-nowrap outline-none transition focus-visible:border-ink disabled:pointer-events-none data-open:border-ink pointer-coarse:h-11",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          <Select.Value />
        </span>
        <Select.Icon>
          <ChevronDownIcon className="size-4 text-ink-2" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          align="start"
          sideOffset={6}
          className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border bg-surface shadow-soft"
        >
          <Select.Viewport className="p-1.5">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="relative flex cursor-pointer items-center rounded-sm py-2 pr-3 pl-8 text-sm whitespace-nowrap outline-none data-highlighted:bg-paper pointer-coarse:min-h-11"
              >
                <Select.ItemIndicator className="absolute left-2.5">
                  <CheckIcon className="size-3.5" />
                </Select.ItemIndicator>
                <Select.ItemText>
                  {option.label ?? option.value}
                  {option.count !== undefined && (
                    <span className="font-mono text-xs text-ink-2"> ({option.count})</span>
                  )}
                </Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
