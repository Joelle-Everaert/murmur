import Link from "next/link";
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";

export function EmptyHistory() {
  return (
    <StateMessage
      title="No history yet"
      actions={
        <Button asChild variant="outline">
          <Link href="/">Go to Studio</Link>
        </Button>
      }
    >
      Everything you generate this session lands here, ready to replay or download.
    </StateMessage>
  );
}
