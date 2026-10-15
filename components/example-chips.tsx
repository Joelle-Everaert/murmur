// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useEffect, useRef, useState } from "react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";

const GAP = 6;

type ExampleChipsProps = {
  examples: Record<string, string>;
  disabled: boolean;
  onPick: (text: string) => void;
};

// One line at every width: the chips that don't fit fold into a "+N" menu that follows the last one shown.
export function ExampleChips({ examples, disabled, onPick }: ExampleChipsProps) {
  const measureRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const entries = Object.entries(examples);
  const [fitting, setFitting] = useState(entries.length);

  // An invisible copy of every chip, laid out on one line at the full width, says how many fit; when some don't, the
  // "+N" chip takes room from the end.
  useEffect(() => {
    const row = measureRef.current;
    const more = moreRef.current;
    if (!row || !more) return;
    const measure = () => {
      const chips = [...row.querySelectorAll<HTMLElement>("[data-chip]")];
      const right = (chip: HTMLElement) => chip.offsetLeft + chip.offsetWidth;
      const width = row.clientWidth;
      if (right(chips[chips.length - 1]) <= width) return setFitting(chips.length);
      const limit = width - more.offsetWidth - GAP;
      setFitting(chips.filter((chip) => right(chip) <= limit).length);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    // Sora landing late changes the chip widths without resizing the row.
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, []);

  const hidden = entries.slice(fitting);
  return (
    <div className="relative mt-4 flex gap-1.5">
      <div ref={measureRef} aria-hidden inert className="invisible absolute inset-x-0 top-0 flex gap-1.5 overflow-hidden">
        {entries.map(([label]) => (
          <Button key={label} data-chip variant="outline" size="sm" className="px-2.5 text-xs font-normal">
            {label}
          </Button>
        ))}
        <Button ref={moreRef} variant="outline" size="sm" className="absolute px-2.5 font-mono text-xs font-normal">
          +{entries.length}
        </Button>
      </div>

      {entries.slice(0, fitting).map(([label, text]) => (
        <Button
          key={label}
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onPick(text)}
          className="px-2.5 text-xs font-normal"
        >
          {label}
        </Button>
      ))}
      {hidden.length > 0 && (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-label={`${hidden.length} more ${hidden.length === 1 ? "example" : "examples"}`}
              className="px-2.5 font-mono text-xs font-normal text-ink-2"
            >
              +{hidden.length}
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-48 rounded-lg border bg-surface p-1.5 shadow-soft">
              {hidden.map(([label, text]) => (
                <DropdownMenu.Item
                  key={label}
                  onSelect={() => onPick(text)}
                  className="flex cursor-pointer items-center rounded-sm px-3 py-2 text-sm outline-none data-highlighted:bg-paper pointer-coarse:min-h-11"
                >
                  {label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  );
}
