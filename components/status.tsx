import { cn, formatSeconds } from "@/lib/utils";

type StatusProps = {
  status: "loading" | "empty" | "generating" | "ready" | "playing";
  time: number;
  duration: number;
};

export function Status({ status, time, duration }: StatusProps) {
  return (
    <span
      role="status"
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap",
        status === "playing" && "border-cobalt text-cobalt",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "loading" && "animate-pulse border border-ink-3 motion-reduce:animate-none",
          status === "empty" && "border border-ink-3",
          status === "generating" && "animate-pulse bg-ink motion-reduce:animate-none",
          status === "ready" && "bg-ink",
          status === "playing" && "animate-pulse bg-cobalt motion-reduce:animate-none",
        )}
      />
      {status === "loading" && "Loading voices…"}
      {status === "empty" && "No take yet"}
      {status === "generating" && "Generating"}
      {/* The times are hidden from screen readers so the live region doesn't announce every tick. */}
      {status === "ready" && (
        <>
          Ready
          {duration > 0 && <span aria-hidden className="font-mono">· {formatSeconds(duration)}</span>}
        </>
      )}
      {status === "playing" && (
        <>
          Playing <span aria-hidden className="font-mono">{formatSeconds(time)}</span>
        </>
      )}
    </span>
  );
}
