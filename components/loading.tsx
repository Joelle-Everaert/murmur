import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-skeleton rounded-sm bg-line motion-reduce:animate-none", className)} />;
}

// `display: contents`, so the skeletons lay out in the parent's grid or flex as the real items would.
export function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" className="contents">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
