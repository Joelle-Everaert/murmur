import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StateMessageProps = {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  alert?: boolean;
  className?: string;
};

export function StateMessage({ title, children, actions, alert = false, className }: StateMessageProps) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center px-6 py-10 text-center", className)}>
      <div role={alert ? "alert" : undefined}>
        <h2 className="text-lg">{title}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-2">{children}</p>
      </div>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
