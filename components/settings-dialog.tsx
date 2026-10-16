"use client";

import { useState, useSyncExternalStore, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import {
  ArrowUpRightIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LoaderCircleIcon,
  LockIcon,
  Settings2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FREE_GENERATIONS,
  forgetApiKey,
  KEY_ERRORS,
  keyHeaders,
  type KeyError,
  saveApiKey,
  useApiKey,
  useFreeLeft,
} from "@/lib/api-key";
import { cn } from "@/lib/utils";

const KEYS_URL = "https://elevenlabs.io/app/settings/api-keys";

// Open state shared by the header button, the studio's messages and the dialog in the layout.
let open = false;
// The focus goes back to the opener on close, or to the fallback when the opener is gone, like "Add your key" once a
// key is saved.
let opener: Element | null = null;
let fallback: HTMLElement | null = null;
const listeners = new Set<() => void>();

function setOpen(next: boolean) {
  open = next;
  listeners.forEach((listener) => listener());
}

export function openSettings(fallbackFocus: HTMLElement | null = null) {
  opener = document.activeElement;
  fallback = fallbackFocus;
  setOpen(true);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const CHECK_ERRORS: Partial<Record<KeyError, string>> = {
  invalid_api_key: "ElevenLabs doesn’t recognise this key. Check that it was copied whole.",
  insufficient_permissions: "This key can’t read voices. Give it Voices read access, along with Text to Speech.",
};

// Listing the voices costs nothing, so it checks the key before it is saved. Resolves to an error message, or null.
async function checkKey(key: string) {
  const response = await fetch("/api/voices", { headers: keyHeaders(key) }).catch(() => null);
  if (!response) return "Can’t reach the server. Check your connection, then try again.";
  if (response.ok) return null;
  const error = KEY_ERRORS[response.status];
  return (error && CHECK_ERRORS[error]) ?? "ElevenLabs couldn’t check this key right now. Try again in a moment.";
}

// On the bottom sheet the buttons sit side by side, clear of the home indicator.
const SHEET_FOOTER = "max-sm:flex-row max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]";

const mask = (key: string) => `${key.slice(0, 3)}••••••${key.slice(-4)}`;

function Privacy() {
  return (
    <p className="flex gap-2 text-xs leading-relaxed text-ink-2">
      <LockIcon className="mt-0.5 size-3.5 shrink-0" />
      Your key stays in this browser and is only forwarded to ElevenLabs. Murmur never stores or logs it.
    </p>
  );
}

function FreeGenerations({ left }: { left: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-xs text-ink-2">
        <span>Free generations</span>
        <span className="font-mono">
          {left} of {FREE_GENERATIONS} left
        </span>
      </div>
      <div aria-hidden className="mt-2 flex gap-1">
        {Array.from({ length: FREE_GENERATIONS }, (_, i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i < left ? "bg-ink" : "bg-line")} />
        ))}
      </div>
    </div>
  );
}

function SavedKey({ apiKey }: { apiKey: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-paper py-3 pr-3 pl-4">
      <KeyRoundIcon className="size-4 shrink-0 text-ink-2" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Using your key</p>
        <p className="truncate font-mono text-xs text-ink-2">{mask(apiKey)}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          // The button unmounts with the key; the field that replaces it takes the focus.
          flushSync(forgetApiKey);
          document.getElementById("api-key")?.focus();
        }}
      >
        Forget key
      </Button>
    </div>
  );
}

function KeyForm({ onSaved }: { onSaved: () => void }) {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = value.trim();

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!key || checking) return;
    setChecking(true);
    setError(null);
    const failure = await checkKey(key);
    setChecking(false);
    if (failure) return setError(failure);
    saveApiKey(key);
    onSaved();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <div>
        <label htmlFor="api-key" className="text-xs text-ink-2">
          API key
        </label>
        <div
          className={cn(
            "mt-2 flex h-11 items-center gap-2 rounded-full border border-line-2 bg-surface pr-1 pl-4 transition focus-within:border-ink",
            error && "border-ink",
          )}
        >
          <KeyRoundIcon className="size-4 shrink-0 text-ink-2" />
          <input
            id="api-key"
            type={shown ? "text" : "password"}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="sk_…"
            aria-invalid={!!error}
            aria-describedby={error ? "api-key-error" : "api-key-hint"}
            // iOS zooms into any field under 16px on focus.
            className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-ink-3 pointer-coarse:text-base"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setShown(!shown)}
            aria-label="Show key"
            aria-pressed={shown}
          >
            {shown ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
        {error ? (
          <p id="api-key-error" role="alert" className="mt-2 flex gap-1.5 text-xs leading-relaxed text-ink">
            <CircleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            {error}
          </p>
        ) : (
          <p id="api-key-hint" className="mt-2 text-xs leading-relaxed text-ink-2">
            Create a restricted key with <span className="text-ink">Text to Speech</span> access and{" "}
            <span className="text-ink">Voices</span> read. Nothing else is needed.{" "}
            <a
              href={KEYS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 rounded-sm font-medium text-ink underline-offset-3 outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ink"
            >
              Create a key
              <ArrowUpRightIcon className="size-3" />
            </a>
          </p>
        )}
      </div>

      <Privacy />

      <DialogFooter className={cn("mt-2", SHEET_FOOTER)}>
        <DialogClose asChild>
          <Button variant="outline" className="max-sm:h-12 max-sm:px-5">
            Cancel
          </Button>
        </DialogClose>
        {/* aria-disabled rather than disabled while checking: a disabled button drops its focus to <body>. */}
        <Button
          type="submit"
          disabled={!key}
          aria-disabled={checking}
          aria-busy={checking}
          className={cn("max-sm:h-12 max-sm:flex-1", checking && "pointer-events-none bg-muted text-ink")}
        >
          {checking ? (
            <>
              <LoaderCircleIcon className="animate-spin text-ink-3 motion-reduce:animate-none" />
              Checking…
            </>
          ) : (
            "Save key"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SettingsButton() {
  return (
    <Button variant="outline" size="icon" onClick={() => openSettings()} aria-label="Settings" aria-haspopup="dialog">
      <Settings2Icon />
    </Button>
  );
}

// Rendered once in the layout and opened through `openSettings`, so the studio can open it over the text being written.
export function SettingsDialog() {
  const isOpen = useSyncExternalStore(subscribe, () => open, () => false);
  const apiKey = useApiKey();
  const left = useFreeLeft() ?? FREE_GENERATIONS;

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        // Radix only gives the focus back to a <DialogTrigger>, and this dialog is opened from several places.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          (opener?.isConnected && opener instanceof HTMLElement ? opener : fallback)?.focus();
        }}
        // Radix focuses the key field on open. On a phone that would pop the keyboard over the sheet before it is read.
        onOpenAutoFocus={(event) => {
          if (!matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        // Below sm: a bottom sheet sliding up, like the voice picker, sized to its content.
        className="gap-6 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-none max-sm:translate-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:duration-300 max-sm:data-open:zoom-in-100 max-sm:data-open:slide-in-from-bottom max-sm:data-closed:zoom-out-100 max-sm:data-closed:slide-out-to-bottom max-sm:motion-reduce:duration-[120ms] max-sm:motion-reduce:data-open:slide-in-from-bottom-0 max-sm:motion-reduce:data-closed:slide-out-to-bottom-0 sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription>
            Murmur speaks through ElevenLabs. Add your own key to keep generating once the free ones are used.
          </DialogDescription>
        </DialogHeader>

        <section className="grid gap-4">
          <h3 className="text-sm font-medium">ElevenLabs key</h3>
          {apiKey ? <SavedKey apiKey={apiKey} /> : <FreeGenerations left={left} />}
        </section>

        {apiKey ? (
          <>
            <Privacy />
            <DialogFooter className={SHEET_FOOTER}>
              <DialogClose asChild>
                <Button className="max-sm:h-12 max-sm:flex-1">Done</Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : (
          <KeyForm onSaved={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
