// No "use client": it takes function props, so it is always rendered from a client component.
import { useEffect, useEffectEvent } from "react";
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";

// What the visitor sees, not what the routes return: they forward ElevenLabs' own codes. A bad key or
// missing credits is the site owner's problem, not the visitor's, so everything but `network` surfaces as `unknown`.
export type ApiError = { code: "network" } | { code: "unknown"; message?: string };

const RETRY_MS = 8000;

export function StageError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  if (error.code === "network") return <NetworkError onRetry={onRetry} />;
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
