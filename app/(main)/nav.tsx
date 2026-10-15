"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Studio" },
  { href: "/history", label: "History" },
] as const;

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1">
      {NAV.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === pathname ? "page" : undefined}
          data-label={label}
          className={cn(
            // The invisible medium-weight copy reserves the active width, so switching pages doesn't nudge the other link.
            "flex flex-col justify-center rounded-full px-4 py-2 text-[15px] text-ink-2 outline-none before:invisible before:h-0 before:overflow-hidden before:font-medium before:content-[attr(data-label)] hover:text-ink focus-visible:ring-1 focus-visible:ring-ink pointer-coarse:min-h-11",
            href === pathname && "font-medium text-ink",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
