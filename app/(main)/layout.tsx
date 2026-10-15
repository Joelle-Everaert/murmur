import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Nav } from "./nav";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="h-16 border-b">
        <div className="page-container flex h-full items-center gap-4 px-4 sm:gap-8 sm:px-7">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-ink"
          >
            <LogoMark className="size-7" />
            <span className="text-lg font-medium tracking-tight">Murmur</span>
          </Link>

          <Nav />

          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {children}
    </>
  );
}
