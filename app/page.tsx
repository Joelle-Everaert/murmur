import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { Studio } from "./studio";

const NAV = ["Studio", "Voices", "History"];

export default function Home() {
  return (
    <>
      <header className="h-16 border-b">
        <div className="page-container flex h-full items-center gap-8 px-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-7" />
            <span className="text-lg font-medium tracking-tight">Murmur</span>
          </div>

          <nav className="flex gap-1">
            {NAV.map((item) => (
              <span
                key={item}
                aria-current={item === "Studio" ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm text-ink-2",
                  item === "Studio" && "bg-line text-ink",
                )}
              >
                {item}
              </span>
            ))}
          </nav>

          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <Studio />
    </>
  );
}
