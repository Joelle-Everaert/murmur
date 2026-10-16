import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { SettingsButton, SettingsDialog } from "@/components/settings-dialog";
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
            {/* Below 420px the wordmark would push the header's buttons off the screen; the logo alone stays. */}
            <span className="text-lg font-medium tracking-tight max-[420px]:sr-only">Murmur</span>
          </Link>

          <Nav />

          <div className="ml-auto flex gap-2">
            <SettingsButton />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {children}
      <SettingsDialog />
    </>
  );
}
