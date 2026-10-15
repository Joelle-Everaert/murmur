import { Suspense } from "react";
import type { Metadata } from "next";
import { History } from "@/components/history";

export const metadata: Metadata = { title: "History · Murmur" };

export default function HistoryPage() {
  return (
    // History reads the current time to label days, so it renders per visit rather than at build.
    <Suspense>
      <History />
    </Suspense>
  );
}
