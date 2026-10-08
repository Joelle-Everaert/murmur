import Link from "next/link";
import { StateMessage } from "@/components/state-message";
import { Button } from "@/components/ui/button";

export function NotFoundMessage() {
  return (
    <StateMessage
      title="Page not found"
      actions={
        <Button asChild variant="outline">
          <Link href="/">Go to Studio</Link>
        </Button>
      }
    >
      This page doesn’t exist. The link may be broken or mistyped.
    </StateMessage>
  );
}
