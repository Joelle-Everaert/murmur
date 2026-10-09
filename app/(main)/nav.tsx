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
          className={cn(
            "flex items-center rounded-full px-3.5 py-1.5 text-sm text-ink-2 outline-none hover:text-ink focus-visible:ring-1 focus-visible:ring-ink pointer-coarse:min-h-11",
            href === pathname && "bg-line text-ink",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
