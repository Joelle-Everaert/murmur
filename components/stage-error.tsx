// No "use client": it takes function props, so it is always rendered from a client component.
import { useEffect, useEffectEvent } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { openSettings } from "@/components/settings-dialog";
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { FREE_GENERATIONS, type KeyError } from "@/lib/api-key";

// What the visitor sees, not what the routes return: they forward ElevenLabs' own codes. A bad key or missing credits
// on the site's key is the owner's problem, so it surfaces as `unknown`; on the visitor's own key it is theirs to fix.
export type ApiError = { code: "network" } | { code: KeyError } | { code: "unknown"; message?: string };

const RETRY_MS = 8000;

const KEY_MESSAGES: Record<KeyError, { title: string; body: string }> = {
  invalid_api_key: {
    title: "Your key was rejected",
    body: "ElevenLabs doesn’t recognise it anymore. It may have been deleted, so check it or add another.",
  },
  insufficient_credits: {
    title: "Your key is out of credits",
    body: "There aren’t enough characters left on your ElevenLabs plan for this text. Top up, or use another key.",
  },
  insufficient_permissions: {
    title: "Your key can’t generate speech",
    body: "Give it Text to Speech access in your ElevenLabs settings, or use another key.",
  },
};

// Not an error from the API: Generate stops calling it once the free generations on the site's key are used.
export function FreeGenerationsUsed({ onAddKey }: { onAddKey: () => void }) {
  return (
    <StateMessage
      title={`You’ve used your ${FREE_GENERATIONS} free generations`}
      actions={
        <>
          <Button onClick={onAddKey}>Add your key</Button>
          <Button asChild variant="outline">
            <a href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noreferrer">
              Get a free key
              <ArrowUpRightIcon />
            </a>
          </Button>
        </>
      }
    >
      Add your own ElevenLabs key to keep going. Your text, settings and history are still here.
    </StateMessage>
  );
}

function KeyErrorMessage({ code, onRetry }: { code: KeyError; onRetry: () => void }) {
  const { title, body } = KEY_MESSAGES[code];
  return (
    <StateMessage
      alert
      title={title}
      actions={
        <>
          <Button onClick={() => openSettings()}>Update your key</Button>
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </>
      }
    >
      {body} Your text and settings are still here.
    </StateMessage>
  );
}

export function StageError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  if (error.code === "network") return <NetworkError onRetry={onRetry} />;
  if (error.code !== "unknown") return <KeyErrorMessage code={error.code} onRetry={onRetry} />;
  return (
    <StateMessage
      alert
      title="Something went wrong"
      actions={
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {error.message ?? "The voice service returned an error. Your text and settings are still here, so you can try again."}
    </StateMessage>
  );
}

function NetworkError({ onRetry }: { onRetry: () => void }) {
  // An effect event, so re-renders from typing in the editor don't restart the timer.
  const retry = useEffectEvent(onRetry);
  useEffect(() => {
    const timer = setTimeout(retry, RETRY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <StateMessage
      alert
      title="Can’t reach the server"
      actions={
        <Button variant="outline" onClick={onRetry}>
          Try again now
        </Button>
      }
    >
      Looks like the connection dropped. Your text and settings are still here, so you can try again.
    </StateMessage>
  );
}
