import type { Metadata } from "next";
import { ThemeToggle } from "@/components/theme-toggle";
import { Playground } from "./playground";

export const metadata: Metadata = { title: "Visualizer · Murmur" };

export default function PlaygroundPage() {
  return (
    <main className="page-container px-4 py-8 sm:px-8">
      <header className="flex items-start gap-3">
        <div>
          <h1 className="text-3xl">Visualizer playground</h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-ink-2">
            Particle sphere on its own: state, voice and a fake amplitude envelope.
          </p>
        </div>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <Playground />
    </main>
  );
}
