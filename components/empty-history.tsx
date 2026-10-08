// No "use client": it takes a function prop, so it is always rendered from a client component.
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";

export function EmptyHistory({ onGoToStudio }: { onGoToStudio: () => void }) {
  return (
    <StateMessage
      title="No history yet"
      actions={
        <Button variant="outline" onClick={onGoToStudio}>
          Go to Studio
        </Button>
      }
    >
      Everything you generate this session lands here, ready to replay or download.
    </StateMessage>
  );
}
