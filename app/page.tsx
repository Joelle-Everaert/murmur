import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="page-container flex flex-1 flex-col px-4 py-8 sm:px-8">
      <header className="flex items-center gap-3">
        <LogoMark className="size-9" />
        <span className="font-heading text-2xl font-medium tracking-tight">Murmur</span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <div className="flex flex-1 flex-col items-start justify-center gap-6">
        <h1 className="text-5xl">Mini Voice Studio</h1>
        <Button asChild variant="outline">
          <Link href="/tokens">Design tokens</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/playground">Visualizer playground</Link>
        </Button>
      </div>
    </main>
  );
}
