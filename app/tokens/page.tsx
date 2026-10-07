import type { Metadata } from "next";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";

export const metadata: Metadata = { title: "Tokens · Murmur" };

// Mirrors app/globals.css. Shown as fixed palettes, whatever the active theme.
const PALETTES = {
  Light: {
    Paper: "#F7F7F5",
    Surface: "#FFFFFF",
    Line: "#E5E5E1",
    "Line 2": "#D6D6D1",
    Ink: "#141414",
    "Ink 2": "#5F5F5B",
    "Ink 3": "#8A8A86",
    Cobalt: "#2F5BD3",
    "Word tint": "#EDF1FC",
  },
  Dark: {
    Paper: "#0C0C0C",
    Surface: "#151515",
    Line: "#2A2A28",
    "Line 2": "#3A3A37",
    Ink: "#F2F2EF",
    "Ink 2": "#A2A29E",
    "Ink 3": "#7A7A77",
    Cobalt: "#86A6FF",
    "Word tint": "#1B2440",
  },
};

export default function TokensPage() {
  return (
    <main className="page-container px-4 py-8 sm:px-8">
      <header className="flex items-center gap-3">
        <LogoMark className="size-9" />
        <span className="font-heading text-2xl font-medium tracking-tight">Murmur</span>
        <span className="rounded-md bg-ink px-1.5 py-0.5 font-mono text-xs text-paper">v1</span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <h1 className="mt-10 max-w-xl text-5xl leading-[1.05] sm:text-6xl">
        Mini Voice Studio: screens and visual direction
      </h1>
      <p className="mt-6 max-w-xl text-[15px] leading-[1.55] text-ink-2">
        Murmur is named after a murmuration, a flock of starlings moving as one body. The mark is a
        small sphere of dots, the same shape the visualizer draws at rest. Everything else stays
        monochrome so the voice is the only thing with colour.
      </p>

      <section className="mt-16 grid gap-3 md:grid-cols-2">
        {Object.entries(PALETTES).map(([mode, tokens]) => (
          <div
            key={mode}
            className="rounded-2xl border p-5"
            style={{ background: tokens.Surface, borderColor: tokens.Line, color: tokens["Ink 2"] }}
          >
            <h2 className="text-sm">{mode}</h2>
            <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4">
              {Object.entries(tokens).map(([name, hex]) => (
                <li key={name}>
                  <div
                    className="h-10 rounded-lg border"
                    style={{ background: hex, borderColor: tokens.Line }}
                  />
                  <p className="mt-1.5 font-mono text-[11px] leading-snug">
                    {name}
                    <br />
                    {hex}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-3 rounded-2xl border bg-surface p-6 shadow-soft">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <p className="font-heading text-4xl font-medium tracking-tight">Sora 500</p>
          <p className="text-[15px] leading-[1.55]">Sora 400 · body 15/1.55</p>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="font-mono text-xs text-ink-2">Geist Mono · values, time 00:42</p>
          <div className="flex gap-2">
            <Button>Pill</Button>
            <Button variant="outline">Pill</Button>
          </div>
        </div>
      </section>

      <section className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border bg-surface p-6 shadow-soft">
          <h2 className="text-sm text-ink-2">Slider</h2>
          <Slider className="mt-6" defaultValue={[60]} aria-label="Example" />
          <p className="mt-6 text-[15px] leading-[1.55]">
            The voice is the only thing with <span className="rounded bg-word-tint px-1 text-cobalt">colour</span>.
          </p>
        </div>
        <div className="flex flex-col items-start rounded-2xl border bg-surface p-6 shadow-soft">
          <h2 className="text-sm text-ink-2">Dialog</h2>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="mt-6">
                Open dialog
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename take</DialogTitle>
                <DialogDescription>Dialogs use the surface token, a 1px line and a soft shadow.</DialogDescription>
              </DialogHeader>
              <DialogFooter showCloseButton>
                <Button>Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>
    </main>
  );
}
